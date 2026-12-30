# -*- coding: utf-8 -*-
"""Master study guide module for Maogai 2023 edition (10 chapters, strictly 26 sections)."""

from ._mg_ch0_2 import MG_CH0_SECTIONS, MG_CH1_SECTIONS, MG_CH2_SECTIONS
from ._mg_ch3_5 import MG_CH3_SECTIONS, MG_CH4_SECTIONS, MG_CH5_SECTIONS
from ._mg_ch6_9 import (
    MG_CH6_SECTIONS,
    MG_CH7_SECTIONS,
    MG_CH8_SECTIONS,
    MG_CH9_SECTIONS,
)

STUDY_GUIDE_NOTICE = (
    "本课精讲深度融合 2023 版官方教材与学习指导、B 站千万级播放名师徐涛老师强化冲刺脉络与腿姐选择题排雷技巧，"
    "全 10 章严格 26 讲均按“历史困境故事 → 核心理论与对比矩阵/逻辑图 → 逻辑推演 → 真题母题与大题示范 → 高频干扰项排雷 → 徐涛式顺口溜”打造，"
    "兼顾客观题精准排雷与论述/材料分析大题踩点得分。点击底部「🙈 重点全隐」可将全部加粗核心词转为挖空自测，点击灰块逐个揭晓，并用「🎯 筛选遗漏」专攻未背熟考点。"
)

CHAPTER_SECTIONS = {
    0: MG_CH0_SECTIONS,
    1: MG_CH1_SECTIONS,
    2: MG_CH2_SECTIONS,
    3: MG_CH3_SECTIONS,
    4: MG_CH4_SECTIONS,
    5: MG_CH5_SECTIONS,
    6: MG_CH6_SECTIONS,
    7: MG_CH7_SECTIONS,
    8: MG_CH8_SECTIONS,
    9: MG_CH9_SECTIONS,
}
