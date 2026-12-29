#!/usr/bin/env python3
"""
Merge distilled local Ji Qingying lecture notes (`video.notes` + complete
`video` Bilibili mapping) into `public/data/subjects/analog-electronics.json`.
Idempotent: re-running cleanly updates all 66 HW-BLUE + 7 2022-REVIEW questions.
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
AE_PATH = ROOT / "public" / "data" / "subjects" / "analog-electronics.json"

sys.path.insert(0, str(Path(__file__).resolve().parent))
from ji_notes.ch1_4 import NOTES_CH1_4
from ji_notes.ch5_6 import NOTES_CH5_6
from ji_notes.ch7_8 import NOTES_CH7_8


def check_math_balance(qid: str, field: str, text: str) -> None:
    stripped = re.sub(r"\$\$[\s\S]+?\$\$", "", text)
    singles = re.findall(r"(?<!\\)\$", stripped)
    if len(singles) % 2 != 0:
        raise ValueError(f"[{qid}] Unbalanced '$' in {field}: {text[:120]}")


def main() -> None:
    all_notes = {}
    for chunk in (NOTES_CH1_4, NOTES_CH5_6, NOTES_CH7_8):
        for qid, payload in chunk.items():
            if qid in all_notes:
                raise ValueError(f"Duplicate qid in notes: {qid}")
            all_notes[qid] = payload

    data = json.loads(AE_PATH.read_text(encoding="utf-8"))
    qs = data["questions"]
    by_id = {q["id"]: q for q in qs}

    missing_ids = [qid for qid in all_notes if qid not in by_id]
    if missing_ids:
        raise KeyError(f"Note qids not found in analog-electronics.json: {missing_ids}")

    updated = 0
    for q in qs:
        qid = q["id"]
        if qid not in all_notes:
            continue
        payload = all_notes[qid]
        v_meta = dict(payload["video"])
        notes = payload["notes"]

        # Validate KaTeX balance across all rich text fields
        check_math_balance(qid, "tip", v_meta.get("tip", ""))
        check_math_balance(qid, "notes.concept", notes.get("concept", ""))
        check_math_balance(qid, "notes.takeaway", notes.get("takeaway", ""))
        for idx, s in enumerate(notes.get("steps", [])):
            check_math_balance(qid, f"notes.steps[{idx}]", s)
        for idx, p in enumerate(notes.get("pitfalls", [])):
            check_math_balance(qid, f"notes.pitfalls[{idx}]", p)

        v_meta["notes"] = notes
        q["video"] = v_meta
        updated += 1

    hw_total = sum(1 for q in qs if q.get("paper") == "HW-BLUE")
    hw_with_notes = sum(
        1 for q in qs if q.get("paper") == "HW-BLUE" and (q.get("video") or {}).get("notes")
    )
    r22_total = sum(1 for q in qs if q.get("paper") == "2022-REVIEW")
    r22_with_notes = sum(
        1 for q in qs if q.get("paper") == "2022-REVIEW" and (q.get("video") or {}).get("notes")
    )

    AE_PATH.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Updated {updated} questions in {AE_PATH.name}")
    print(f"HW-BLUE local notes coverage: {hw_with_notes}/{hw_total}")
    print(f"2022-REVIEW local notes coverage: {r22_with_notes}/{r22_total}")


if __name__ == "__main__":
    main()
