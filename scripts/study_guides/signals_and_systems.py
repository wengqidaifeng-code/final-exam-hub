# -*- coding: utf-8 -*-
"""Master study guide module for Signals & Systems (8 chapters, 26 sections)."""

from ._ss_ch0_1 import CH0_SECTIONS, CH1_SECTIONS
from ._ss_ch2_3 import CH2_SECTIONS, CH3_SECTIONS
from ._ss_ch4_5 import CH4_SECTIONS, CH5_SECTIONS
from ._ss_ch6_7 import CH6_SECTIONS, CH7_SECTIONS

STUDY_GUIDE_NOTICE = (
    "本精讲深度融合 MIT 6.003 奥本海姆（Oppenheim 第 2 版）经典讲义体系与西电卢朝阳/郭宝龙、郑君里名师精讲逻辑，"
    "按“零基础物理直觉 → 核心原理与对照表/示意图 → 一步步数学推导 → 作业原题/课件例题拆解 → 避坑与口诀”六段式打造，"
    "全 8 章（第 1–4、6–9 章）共 26 讲完整打通「时域 → 频域 → 复频域」三维直觉。"
    "例题支持点击折叠自练，点击底部「🙈 重点全隐」可开启关键词挖空背诵模式。"
)

CHAPTER_SECTIONS = {
    0: CH0_SECTIONS,
    1: CH1_SECTIONS,
    2: CH2_SECTIONS,
    3: CH3_SECTIONS,
    4: CH4_SECTIONS,
    5: CH5_SECTIONS,
    6: CH6_SECTIONS,
    7: CH7_SECTIONS,
}
