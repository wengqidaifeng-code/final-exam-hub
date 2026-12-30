# -*- coding: utf-8 -*-
"""
模拟电子技术（电信科 · analog-electronics.json）完整 8 章 32 讲零基础名师精讲。
融合童诗白/华成英《模拟电子技术基础》第五版 + B 站姬清影模电全程精讲与蓝圈习题全解脉络。
"""

from __future__ import annotations

from ._ae_ch1_2 import AE_CH0_SECTIONS, AE_CH1_SECTIONS
from ._ae_ch3_4 import AE_CH2_SECTIONS, AE_CH3_SECTIONS
from ._ae_ch5_6 import AE_CH4_SECTIONS, AE_CH5_SECTIONS
from ._ae_ch7_8 import AE_CH6_SECTIONS, AE_CH7_SECTIONS

STUDY_GUIDE_NOTICE = (
    "本精讲按【零基础直觉 → 底层物理机理与图解 → 公式一步步推导 → 期末/蓝圈例题逐行精讲 → 避坑与姬氏口诀】"
    "全链路编写，深度蒸馏自童诗白/华成英《模拟电子技术基础》（第5版）与 B 站姬清影模电全程班及课后习题精讲脉络。"
    "可点「例题藏解自练」先独立演练再核对步骤，或开「挖空」模式巩固核心公式与口诀。"
)

CHAPTER_SECTIONS = {
    0: AE_CH0_SECTIONS,
    1: AE_CH1_SECTIONS,
    2: AE_CH2_SECTIONS,
    3: AE_CH3_SECTIONS,
    4: AE_CH4_SECTIONS,
    5: AE_CH5_SECTIONS,
    6: AE_CH6_SECTIONS,
    7: AE_CH7_SECTIONS,
}
