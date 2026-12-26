"""
Extract structured JSON for Maogai (2023) from a local self-study HTML module.
Usage:
    python scripts/extract_maogai.py <path-to-source.html>
    # or set MAOGAI_SRC_HTML environment variable
Outputs: public/data/subjects/maogai.json
"""
import json
import os
import re
import sys

OUT_JSON = os.path.join(os.path.dirname(__file__), "..", "public", "data", "subjects", "maogai.json")


def extract_const(text: str, name: str):
    m = re.search(rf"const\s+{name}\s*=\s*(\[[\s\S]*?\]);\s*$", text, re.MULTILINE)
    if not m:
        raise RuntimeError(f"Could not find `const {name} = [...]`")
    return json.loads(m.group(1))


def main():
    src = sys.argv[1] if len(sys.argv) > 1 else os.environ.get("MAOGAI_SRC_HTML", "")
    if not src:
        sys.exit(
            "Error: missing source HTML path.\n"
            "Usage: python scripts/extract_maogai.py <path-to-source.html>\n"
            "   or: set MAOGAI_SRC_HTML=<path-to-source.html>"
        )
    if not os.path.isfile(src):
        sys.exit(f"Error: source HTML file not found: {src}")
    with open(src, "r", encoding="utf-8") as f:
        html = f.read()

    chapters = extract_const(html, "CHAPTERS")
    questions = extract_const(html, "Q")
    examples = extract_const(html, "EXAMPLES")
    cards = extract_const(html, "CARDS")

    by_type = {}
    for q in questions:
        by_type[q["t"]] = by_type.get(q["t"], 0) + 1

    payload = {
        "id": "maogai",
        "version": 1,
        "meta": {
            "title": "毛概（2023版）",
            "subtitle": "《毛泽东思想和中国特色社会主义理论体系概论学习指导（2023年版）》全书汇总",
            "heroTitle": "毛概期末 · 分题型精准复习",
            "examNotice": (
                "<b>闭卷考试提醒：开考 50 分钟后收回答题卡！</b>　"
                "客观题共 60 题（单选 30 + 多选 15 + 判断 15，每题 1 分，共 60 分），务必在 50 分钟内完成并涂卡；"
                "交卡后专心攻克论述题（20 分）与材料分析题（20 分）。"
            ),
            "examStrategyHtml": (
                "<b>关键规则：闭卷考，开考 50 分钟后收回答题卡！</b><br>"
                "1. 单选题：30 题 × 1 分 = 30 分（建议 16 分钟）<br>"
                "2. 多选题：15 题 × 1 分 = 15 分（建议 15 分钟，审清“全选/排除项”）<br>"
                "3. 判断题：15 题 × 1 分 = 15 分（建议 10 分钟，对应学习指导各章“辨析题”）<br>"
                "→ 前 60 题客观题务必留出 <b>8~9 分钟涂卡与复核</b>，确保 50 分钟收卡前稳拿高分！<br>"
                "4. 论述题：1 题 × 20 分 = 20 分（交卡后充裕作答，分点总分总展开）<br>"
                "5. 材料分析题：1 题 × 20 分 = 20 分（先看设问再读材料，原理+材料双结合）"
            ),
            "examSummaryLine": "单选 30（30分）+ 多选 15（15分）+ 判断 15（15分）+ 论述 1（20分）+ 材料分析 1（20分）= 100分",
            "types": ["单选题", "多选题", "判断题", "论述题", "简答题", "材料分析题"],
            "typeMeta": {
                "单选题": {"exam": "30题 × 1分 = 30分", "desc": "含全书常规单选与考研真题单选"},
                "多选题": {"exam": "15题 × 1分 = 15分", "desc": "全选对得分，多选漏选错选均不得分"},
                "判断题": {"exam": "15题 × 1分 = 15分", "desc": "对应学习指导各章“辨析题”，附完整辨析理由"},
                "论述题": {"exam": "1题 × 20分 = 20分", "desc": "大题核心库，建议结合重点简答题一并背诵"},
                "简答题": {"exam": "可转化为论述题考查", "desc": "如课堂例题 1“活的灵魂”即源自第一章简答题第 3 题"},
                "材料分析题": {"exam": "1题 × 20分 = 20分", "desc": "含学习指导各章材料题与考研材料真题（含 P168 例题）"},
            },
            "examOverview": [
                {"type": "单选题", "countText": str(by_type.get("单选题", 0)), "exam": "考试：30题 · 30分"},
                {"type": "多选题", "countText": str(by_type.get("多选题", 0)), "exam": "考试：15题 · 15分"},
                {"type": "判断题", "countText": str(by_type.get("判断题", 0)), "exam": "考试：15题 · 15分"},
                {
                    "type": "论述题",
                    "countText": f"{by_type.get('论述题', 0)} + 简答{by_type.get('简答题', 0)}",
                    "exam": "考试：1题 · 20分",
                },
                {"type": "材料分析题", "countText": str(by_type.get("材料分析题", 0)), "exam": "考试：1题 · 20分"},
            ],
            "sourceFilters": [
                {"id": "all", "label": "全部来源"},
                {"id": "normal", "label": "仅常规习题"},
                {"id": "kaoyan", "label": "仅考研真题"},
                {"id": "example", "label": "仅课堂例题"},
                {"id": "wrong", "label": "仅待巩固错题"},
            ],
            "examTemplates": [
                {
                    "id": "standard",
                    "badge": "推荐 · 完全仿真",
                    "title": "标准闭卷仿真卷（100分）",
                    "desc": f"严格按考试比例从全书 {len(questions)} 题随机组卷，附 50 分钟收答题卡倒计时与客观题自动判分。",
                    "cardMin": 50,
                    "rules": [
                        {"type": "单选题", "count": 30, "weight": 1},
                        {"type": "多选题", "count": 15, "weight": 1},
                        {"type": "判断题", "count": 15, "weight": 1},
                        {"type": "论述题", "count": 1, "weight": 20},
                        {"type": "材料分析题", "count": 1, "weight": 20},
                    ],
                },
                {
                    "id": "standard_sa",
                    "badge": "拓展仿真",
                    "title": "闭卷仿真全卷（含简答转论述）",
                    "desc": "论述题从「论述题 + 简答题」联合池抽取，覆盖“简答题转考论述题”场景。",
                    "cardMin": 50,
                    "rules": [
                        {"type": "单选题", "count": 30, "weight": 1},
                        {"type": "多选题", "count": 15, "weight": 1},
                        {"type": "判断题", "count": 15, "weight": 1},
                        {"types": ["论述题", "简答题"], "count": 1, "weight": 20},
                        {"type": "材料分析题", "count": 1, "weight": 20},
                    ],
                },
                {
                    "id": "obj60",
                    "badge": "限速冲刺",
                    "title": "50 分钟客观题涂卡冲刺卷（60分）",
                    "desc": "专练单选 30 + 多选 15 + 判断 15，训练在收卡前稳准拿满客观题高分。",
                    "cardMin": 50,
                    "rules": [
                        {"type": "单选题", "count": 30, "weight": 1},
                        {"type": "多选题", "count": 15, "weight": 1},
                        {"type": "判断题", "count": 15, "weight": 1},
                    ],
                },
                {
                    "id": "kaoyan",
                    "badge": "真题精选",
                    "title": "全书考研真题专项卷（48题）",
                    "desc": "集中攻克全书收录的 48 道历年考研政治真题，检验高频难点掌握度。",
                    "cardMin": 60,
                    "rules": [{"onlyKaoyan": True, "weight": 1}],
                },
            ],
            "cardCategories": ["核心论断", "会议文献", "易错辨析", "大题口诀"],
            "tabLabels": {
                "types": "分题型汇总",
                "examples": "课堂例题",
                "subjective": "大题背诵",
                "cards": "速记闪卡",
                "chapters": "章节要点",
            },
        },
        "chapters": chapters,
        "questions": questions,
        "examples": examples,
        "cards": cards,
    }

    os.makedirs(os.path.dirname(OUT_JSON), exist_ok=True)
    with open(OUT_JSON, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))

    print(
        f"Extracted Maogai successfully: {len(chapters)} chapters, "
        f"{len(questions)} questions, {len(examples)} examples, {len(cards)} cards -> {OUT_JSON}"
    )


if __name__ == "__main__":
    main()
