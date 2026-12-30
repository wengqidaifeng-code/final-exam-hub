# -*- coding: utf-8 -*-
"""《概率论》全 5 章 20 讲零基础深度精讲模块（对应 public/data/subjects/probability.json）。"""

from __future__ import annotations

from study_guides._prob_ch1 import build_ch1
from study_guides._prob_ch2 import build_ch2
from study_guides._prob_ch3 import build_ch3
from study_guides._prob_ch4 import build_ch4
from study_guides._prob_ch5 import build_ch5

STUDY_GUIDE_NOTICE = (
    "本精讲深度融合宋浩《概率论与数理统计》、余丙森母题精讲与浙大盛骤版教材体系，"
    "全面对齐本校 2016–2026 历年期末真题与课后作业（第 1–5 章共 20 讲、40 道母题逐行精解）。"
    "每讲配备「零基础直觉 → 底层原理与图谱 → 公式手推 → 真题例题折叠自练 → 避坑清单 → 速记口诀」，"
    "建议结合顶部「挖空自测」与「折叠例题解析」先学后练，再刷本章真题闭环巩固。"
)

CHAPTER_SECTIONS: dict[int, list[dict]] = {
    0: build_ch1("prob"),
    1: build_ch2("prob"),
    2: build_ch3("prob"),
    3: build_ch4("prob"),
    4: build_ch5("prob"),
}
