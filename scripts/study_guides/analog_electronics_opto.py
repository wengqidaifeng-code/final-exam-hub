# -*- coding: utf-8 -*-
"""
模拟电子技术（光信 · analog-electronics-opto.json）完整 7 章 24 讲零基础名师精讲。
严格保留原有全部 24 个 section ID（aeo-ch0-s1 .. aeo-ch6-s4）。
融合童诗白/华成英第五版 + B 站姬清影全程精讲 + 光电信息科学与工程 1–7 章 19 份课件特色专题。
"""

from __future__ import annotations

from ._aeo_ch1_4 import (
    AEO_CH0_SECTIONS,
    AEO_CH1_SECTIONS,
    AEO_CH2_SECTIONS,
    AEO_CH3_SECTIONS,
)
from ._aeo_ch5_7 import (
    AEO_CH4_SECTIONS,
    AEO_CH5_SECTIONS,
    AEO_CH6_SECTIONS,
)

STUDY_GUIDE_NOTICE = (
    "本精讲专为光电信息科学与工程《模拟电子技术》1–7 章定制，深度融合童诗白/华成英第五版、B 站姬清影全程精讲"
    "及光信 19 份课件全部特色考点（光电三极管、八大指标、五大电流源与有源负载、对数/指数运算、模拟乘法器、精密整流、"
    "三相整流/倍压整流与稳压管限流电阻设计）。每讲含零基础直觉、公式推导、折叠自练例题与避坑口诀。"
)

CHAPTER_SECTIONS = {
    0: AEO_CH0_SECTIONS,
    1: AEO_CH1_SECTIONS,
    2: AEO_CH2_SECTIONS,
    3: AEO_CH3_SECTIONS,
    4: AEO_CH4_SECTIONS,
    5: AEO_CH5_SECTIONS,
    6: AEO_CH6_SECTIONS,
}
