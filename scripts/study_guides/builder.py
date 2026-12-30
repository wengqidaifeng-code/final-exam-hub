# -*- coding: utf-8 -*-
"""
Shared semantic HTML builder & strict pedagogical quality auditor
for zero-to-mastery university study guides across all 13 subjects.

Every core lecture section is designed for a near-zero-background learner:
  1. intuition()   - 零基础直觉与生活类比 (why it exists & mental model)
  2. principle()   - 核心概念与底层原理 (mechanism, tables, diagrams)
  3. formula()     - 核心公式与物理/数学含义 (every symbol & unit explained)
  4. derivation()  - 一步步推导与逻辑推演 (never skipping steps)
  5. example()     - 经典例题逐行精讲 (problem + thinking trigger + collapsible steps + check/variants)
  6. warn()        - 细节注意事项与高频避坑 (exam traps, sign/unit/boundary pitfalls)
  7. tip()         - 名师口诀与速记闭环 (Bilibili top-instructor mnemonics & takeaway)
"""

from __future__ import annotations

import html as _html
import re
from typing import Iterable, Sequence


def esc_code(text: str) -> str:
    """Escape HTML special chars inside <pre>/<code> blocks."""
    return _html.escape(text, quote=False)


def _list_or_html(content: str | Sequence[str], ordered: bool = False) -> str:
    if isinstance(content, str):
        s = content.strip()
        if not s:
            return ""
        if re.match(r"^<(p|ul|ol|div|table|pre|dl|blockquote)\b", s, re.I):
            return s
        return f"<p>{s}</p>"
    tag = "ol" if ordered else "ul"
    items = "\n".join(f"<li>{item}</li>" for item in content if str(item).strip())
    return f"<{tag}>\n{items}\n</{tag}>"


def p(text: str) -> str:
    return f"<p>{text}</p>"


def ul(items: Sequence[str]) -> str:
    return _list_or_html(list(items), ordered=False)


def ol(items: Sequence[str]) -> str:
    return _list_or_html(list(items), ordered=True)


def intuition(title: str, body: str | Sequence[str]) -> str:
    inner = _list_or_html(body, ordered=False)
    return (
        f'<div class="sgIntuition">\n'
        f'<div class="sgBoxTitle">💡 {title}</div>\n'
        f"{inner}\n"
        f"</div>"
    )


def principle(title: str, body: str | Sequence[str], ordered: bool = False) -> str:
    inner = _list_or_html(body, ordered=ordered)
    return (
        f'<div class="sgPrinciple">\n'
        f'<div class="sgBoxTitle">📘 {title}</div>\n'
        f"{inner}\n"
        f"</div>"
    )


def formula(title: str, body: str | Sequence[str]) -> str:
    inner = _list_or_html(body, ordered=False)
    return (
        f'<div class="sgFormula">\n'
        f'<div class="sgBoxTitle">📐 {title}</div>\n'
        f"{inner}\n"
        f"</div>"
    )


def derivation(title: str, body: str | Sequence[str], ordered: bool = True) -> str:
    inner = _list_or_html(body, ordered=ordered)
    return (
        f'<div class="sgDerivation">\n'
        f'<div class="sgBoxTitle">🔬 {title}</div>\n'
        f"{inner}\n"
        f"</div>"
    )


def diagram(title: str, art: str, caption: str = "") -> str:
    clean_art = esc_code(art.strip("\n"))
    cap_html = f"\n<p>{caption}</p>" if caption.strip() else ""
    return (
        f'<div class="sgDiagramWrap">\n'
        f'<div class="sgBoxTitle">🧩 {title}</div>\n'
        f'<pre class="sgDiagram">{clean_art}</pre>{cap_html}\n'
        f"</div>"
    )


def code_block(code: str, title: str = "") -> str:
    escaped = esc_code(code.strip("\n"))
    if title:
        return (
            f'<div class="sgCodeWrap">\n'
            f'<div class="sgBoxTitle">💻 {title}</div>\n'
            f"<pre><code>{escaped}</code></pre>\n"
            f"</div>"
        )
    return f"<pre><code>{escaped}</code></pre>"


def table(headers: Sequence[str], rows: Sequence[Sequence[str]]) -> str:
    ths = "".join(f"<th>{h}</th>" for h in headers)
    trs = []
    for r in rows:
        tds = "".join(f"<td>{cell}</td>" for cell in r)
        trs.append(f"<tr>{tds}</tr>")
    body = "\n".join(trs)
    return (
        '<div class="sgTableWrap"><table>\n'
        f"<thead><tr>{ths}</tr></thead>\n"
        f"<tbody>\n{body}\n</tbody>\n"
        "</table></div>"
    )


def example(
    title: str,
    problem: str,
    think: str,
    solution: str | Sequence[str],
    check: str = "",
    tag: str = "经典例题",
    open_default: bool = True,
) -> str:
    prob_html = _list_or_html(problem, ordered=False)
    sol_html = _list_or_html(solution, ordered=True)
    check_html = (
        f'\n<div class="sgExCheck"><strong>核验与变式举一反三：</strong>{check}</div>'
        if check.strip()
        else ""
    )
    open_attr = " open" if open_default else ""
    return (
        f'<div class="sgExample">\n'
        f'<div class="sgExHead"><div class="sgBoxTitle">✏️ {title}</div><span class="sgExTag">{tag}</span></div>\n'
        f'<div class="sgExProblem">{prob_html}</div>\n'
        f'<div class="sgExThink"><strong>破题抓手：</strong>{think}</div>\n'
        f'<details class="sgExStep"{open_attr}>\n'
        f"<summary>分步详解（点击折叠可自练）</summary>\n"
        f'<div class="sgExSolution">\n{sol_html}{check_html}\n</div>\n'
        f"</details>\n"
        f"</div>"
    )


def warn(title: str, items: str | Sequence[str]) -> str:
    inner = _list_or_html(items, ordered=False)
    return (
        f'<div class="sgWarn">\n'
        f'<div class="sgBoxTitle">⚠️ {title}</div>\n'
        f"{inner}\n"
        f"</div>"
    )


def tip(title: str, body: str | Sequence[str]) -> str:
    inner = _list_or_html(body, ordered=False)
    return (
        f'<div class="sgTip">\n'
        f'<div class="sgBoxTitle">🎯 {title}</div>\n'
        f"{inner}\n"
        f"</div>"
    )


def callout(title: str, body: str | Sequence[str]) -> str:
    inner = _list_or_html(body, ordered=False)
    return (
        f'<div class="sgCallout">\n'
        f'<div class="sgBoxTitle">📌 {title}</div>\n'
        f"{inner}\n"
        f"</div>"
    )


def lecture(*blocks: str) -> str:
    return "\n".join(b.strip() for b in blocks if b and b.strip())


def section(sec_id: str, title: str, badge: str, *blocks: str) -> dict:
    return {
        "id": sec_id,
        "title": title,
        "badge": badge,
        "html": lecture(*blocks),
    }


def strip_html(html_text: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", html_text or "")).strip()


def audit_section(subject_id: str, ch_idx: int, sec: dict, is_overview: bool = False) -> tuple[list[str], list[str], dict]:
    """
    Strictly validate HTML safety, KaTeX delimiters, and zero-to-mastery pedagogical depth.
    Returns (errors, warnings, stats).
    """
    errors: list[str] = []
    warnings: list[str] = []
    sid = sec.get("id", "missing")
    scope = f"{subject_id}:ch{ch_idx}:{sid}"
    html_text = sec.get("html", "")

    if not sid or not sec.get("title") or not html_text:
        errors.append(f"[{scope}] Missing id, title, or html")
        return errors, warnings, {}

    if re.search(r"<script\b|\son[a-z]+\s*=", html_text, re.I):
        errors.append(f"[{scope}] Forbidden <script> or inline event handler")

    # Strip <pre> and <code> exactly like renderGuideHtml
    no_code = re.sub(r"<pre\b[\s\S]*?</pre>", "", html_text, flags=re.I)
    no_code = re.sub(r"<code\b[\s\S]*?</code>", "", no_code, flags=re.I)

    # Check $$ balance
    dd_count = len(re.findall(r"\$\$", no_code))
    if dd_count % 2 != 0:
        errors.append(f"[{scope}] Unbalanced '$$' display math ({dd_count})")

    without_dd = re.sub(r"\$\$[\s\S]+?\$\$", "", no_code)
    single_dollars = re.findall(r"(?<!\\)\$", without_dd)
    if len(single_dollars) % 2 != 0:
        errors.append(f"[{scope}] Unbalanced inline '$' ({len(single_dollars)})")

    # Check raw < or > or accidental Python escape chars (\t, \f, \b, \a, \r) outside <pre>/<code>
    if re.search(r"[\x07\x08\x0b\x0c\r]|\$\t|\t\$", no_code):
        m_ctrl = re.search(r"[\x07\x08\x0b\x0c\r]|\$\t|\t\$", no_code)
        s_pos = max(0, m_ctrl.start() - 20)
        errors.append(f"[{scope}] Control char (missing Python raw string r'...'?): {repr(no_code[s_pos:s_pos+60])}")
    for m in re.finditer(r"\$\$[\s\S]+?\$\$|(?<!\\)\$(?!\s)([^$\n]+?)(?<!\s)(?<!\\)\$", no_code):
        raw_math = m.group(0)
        if re.search(r"[\x07\x08\x0b\x0c\r\t]", raw_math):
            errors.append(f"[{scope}] Control char (missing Python raw string r'...'?) in math: {repr(raw_math[:60])}")
            break
    for m in re.finditer(r"(?<!\\)\$(?!\s)([^$\n]+?)(?<!\s)(?<!\\)\$", without_dd):
        inner = m.group(1)
        if "<" in inner or ">" in inner:
            errors.append(f"[{scope}] Raw '<' or '>' inside inline math (use \\lt / \\gt): ${inner[:60]}$")
            break
    # Also check title for accidental control chars
    if re.search(r"[\x07\x08\x0b\x0c\r\t]", sec.get("title", "")):
        errors.append(f"[{scope}] Control char in section title (missing r'...'?): {repr(sec.get('title'))}")

    # Check balanced structural tags
    for tag in ("div", "table", "details", "ul", "ol", "pre"):
        opens = len(re.findall(rf"<{tag}\b", html_text, re.I))
        closes = len(re.findall(rf"</{tag}>", html_text, re.I))
        if opens != closes:
            errors.append(f"[{scope}] Unbalanced <{tag}> tags (open={opens}, close={closes})")

    plain = strip_html(html_text)
    strong_count = len(re.findall(r"<strong>[^<]+</strong>", html_text))
    ex_count = len(re.findall(r'class="[^"]*\bsgExample\b', html_text))
    has_intuition = "sgIntuition" in html_text
    has_warn = "sgWarn" in html_text
    has_tip = "sgTip" in html_text
    has_deriv_or_princ = ("sgDerivation" in html_text) or ("sgPrinciple" in html_text) or ("sgFormula" in html_text)

    if not is_overview:
        if len(plain) < 700:
            warnings.append(f"[{scope}] Plain text is short ({len(plain)} chars < 700)")
        if not has_intuition:
            warnings.append(f"[{scope}] Missing .sgIntuition (零基础直觉)")
        if not has_deriv_or_princ:
            warnings.append(f"[{scope}] Missing .sgPrinciple/.sgDerivation/.sgFormula")
        if ex_count < 1:
            warnings.append(f"[{scope}] Missing .sgExample (经典例题精讲)")
        if not (has_warn or has_tip):
            warnings.append(f"[{scope}] Missing .sgWarn or .sgTip (细节避坑/口诀)")
        if strong_count < 3:
            warnings.append(f"[{scope}] Few <strong> terms ({strong_count}) for cloze recall")

    stats = {
        "chars": len(html_text),
        "plain": len(plain),
        "examples": ex_count,
        "strongs": strong_count,
        "has_intuition": has_intuition,
        "has_warn": has_warn,
    }
    return errors, warnings, stats
