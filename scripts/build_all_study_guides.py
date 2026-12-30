#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Master idempotent Study Guide merger & strict pedagogical auditor across all 13 subjects.

Usage:
  python scripts/build_all_study_guides.py               # Merge all available subject modules + audit
  python scripts/build_all_study_guides.py --only analog-electronics probability
  python scripts/build_all_study_guides.py --audit-only  # Audit current public/data/subjects/*.json
"""

from __future__ import annotations

import argparse
import importlib
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SUBJECTS_DIR = ROOT / "public" / "data" / "subjects"
sys.path.insert(0, str(ROOT / "scripts"))

from study_guides.builder import audit_section  # noqa: E402

SUBJECT_MODULES = {
    "analog-electronics": "study_guides.analog_electronics",
    "analog-electronics-opto": "study_guides.analog_electronics_opto",
    "probability": "study_guides.probability",
    "probability-statistics": "study_guides.probability_statistics",
    "signals-and-systems": "study_guides.signals_and_systems",
    "maogai": "study_guides.maogai",
    "english-translation": "study_guides.english_translation",
    "english-iv": "study_guides.english_iv",
    "csapp": "study_guides.csapp",
    "oop-java": "study_guides.oop_java",
    "computer-networks": "study_guides.computer_networks",
    "database-principles": "study_guides.database_principles",
    "linux-os": "study_guides.linux_os",
}

OVERVIEW_ID_MARKERS = ("-syl", "-ov1", "考纲", "考情定位", "考试地位")


def is_overview_section(sec: dict) -> bool:
    sid = str(sec.get("id", ""))
    title = str(sec.get("title", ""))
    if any(sid.endswith(m) for m in ("-syl", "-ov1")):
        return True
    if re_match_overview(sid, title):
        return True
    return False


def re_match_overview(sid: str, title: str) -> bool:
    if sid.startswith("lnx-") and sid.endswith("-s1"):
        return True
    if sid.startswith("db-") and sid.endswith("-s1") and ("考" in title or "地位" in title):
        return True
    if sid.startswith("db-") and ("考纲" in title or "考法" in title) and "知识点" not in title:
        return True
    return False


def apply_module(subject_id: str, mod_name: str, dry_run: bool = False) -> tuple[int, int]:
    path = SUBJECTS_DIR / f"{subject_id}.json"
    data = json.loads(path.read_text(encoding="utf-8"))
    mod = importlib.import_module(mod_name)

    notice = getattr(mod, "STUDY_GUIDE_NOTICE", None)
    if notice:
        data.setdefault("meta", {})["studyGuideNotice"] = notice

    # Mode A: full chapters dict {ch_idx: [section, ...]}
    if hasattr(mod, "CHAPTER_SECTIONS"):
        ch_map = mod.CHAPTER_SECTIONS
        for ch in data["chapters"]:
            idx = ch["ch"]
            if idx in ch_map:
                ch["studySections"] = ch_map[idx]
    # Mode B: transform function build_for_subject(data) -> None (mutates studySections in place, preserving handbook data)
    elif hasattr(mod, "apply_to_subject"):
        mod.apply_to_subject(data)
    else:
        raise RuntimeError(f"Module {mod_name} must define CHAPTER_SECTIONS or apply_to_subject(data)")

    # Validate before writing
    errors = []
    warnings = []
    total_sec = 0
    total_chars = 0
    for ch in data["chapters"]:
        for sec in ch.get("studySections", []):
            total_sec += 1
            e, w, st = audit_section(subject_id, ch["ch"], sec, is_overview=is_overview_section(sec))
            errors.extend(e)
            warnings.extend(w)
            total_chars += st.get("chars", 0)

    if errors:
        print(f"FAIL [{subject_id}] {len(errors)} errors:")
        for e in errors[:20]:
            print("  ERROR:", e)
        return len(errors), len(warnings)

    if not dry_run:
        path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    avg = total_chars // max(1, total_sec)
    print(
        f"OK   [{subject_id:24s}] chapters={len(data['chapters']):2d} sections={total_sec:2d} "
        f"total={total_chars/1024:6.1f}KB avg={avg:4d}B warnings={len(warnings)}"
    )
    for w in warnings[:10]:
        print("  WARN:", w)
    return 0, len(warnings)


def audit_all(only: list[str] | None = None) -> int:
    total_errors = 0
    total_warnings = 0
    targets = only or list(SUBJECT_MODULES.keys())
    for sid in targets:
        path = SUBJECTS_DIR / f"{sid}.json"
        data = json.loads(path.read_text(encoding="utf-8"))
        errs = []
        warns = []
        secs = 0
        chars = 0
        ex_total = 0
        for ch in data["chapters"]:
            for sec in ch.get("studySections", []):
                secs += 1
                e, w, st = audit_section(sid, ch["ch"], sec, is_overview=is_overview_section(sec))
                errs.extend(e)
                warns.extend(w)
                chars += st.get("chars", 0)
                ex_total += st.get("examples", 0)
        total_errors += len(errs)
        total_warnings += len(warns)
        avg = chars // max(1, secs) if secs else 0
        print(
            f"{sid:26s} | ch={len(data['chapters']):2d} | sec={secs:2d} | ex={ex_total:2d} "
            f"| {chars/1024:6.1f}KB | avg={avg:4d}B | err={len(errs):2d} | warn={len(warns):2d}"
        )
        for e in errs[:5]:
            print("  ERROR:", e)
    print(f"\nAudit summary: {total_errors} errors, {total_warnings} warnings.")
    return 1 if total_errors else 0


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--only", nargs="*", help="Only build specified subject IDs")
    parser.add_argument("--audit-only", action="store_true", help="Only audit current JSONs")
    parser.add_argument("--dry-run", action="store_true", help="Validate without writing JSONs")
    args = parser.parse_args()

    if args.audit_only:
        return audit_all(args.only)

    targets = args.only or list(SUBJECT_MODULES.keys())
    total_err = 0
    for sid in targets:
        mod_name = SUBJECT_MODULES.get(sid)
        if not mod_name:
            print(f"Unknown subject id: {sid}")
            return 1
        try:
            importlib.import_module(mod_name)
        except ModuleNotFoundError as exc:
            if exc.name == mod_name:
                print(f"SKIP [{sid:24s}] module {mod_name} not created yet")
                continue
            raise
        err, _ = apply_module(sid, mod_name, dry_run=args.dry_run)
        total_err += err

    return 1 if total_err else 0


if __name__ == "__main__":
    raise SystemExit(main())
