# -*- coding: utf-8 -*-
"""《概率论与数理统计（48学时）》全 7 章 28 讲零基础深度精讲模块（对应 public/data/subjects/probability-statistics.json）。"""

from __future__ import annotations

from study_guides._prob_ch1 import build_ch1
from study_guides._prob_ch2 import build_ch2
from study_guides._prob_ch3 import build_ch3
from study_guides._prob_ch4 import build_ch4
from study_guides._ps_ch6 import build_ps_ch6
from study_guides._ps_ch7 import build_ps_ch7
from study_guides._ps_ch8 import build_ps_ch8

STUDY_GUIDE_NOTICE = (
    "本精讲面向《概率论与数理统计（48学时）》全 7 章考纲（第 1–4 章概率论 + 第 6–8 章数理统计，共 28 讲、56 道母题逐行精解），"
    "深度融合宋浩名师讲授、余丙森母题框架与浙大盛骤版教材逻辑，精准对齐本校 18–19 / 22–23 等真题及教材习题。"
    "特别标注 48 学时考纲边界（聚焦单个正态总体四大抽样定理、矩/MLE 点估计、单正态 4 种置信区间与 U/T/χ² 假设检验及对偶互验，"
    "不超纲发散双总体区间/检验与拟合优度），配合「挖空自测」与「例题折叠自练」高效冲刺高分。"
)

CHAPTER_SECTIONS: dict[int, list[dict]] = {
    0: build_ch1("ps"),
    1: build_ch2("ps"),
    2: build_ch3("ps"),
    3: build_ch4("ps"),
    4: build_ps_ch6(),
    5: build_ps_ch7(),
    6: build_ps_ch8(),
}
