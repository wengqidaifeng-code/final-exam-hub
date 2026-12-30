# -*- coding: utf-8 -*-
"""
《Linux 操作系统》零基础教科书级精讲主入口（全 10 章 · 64 节全量升级）
核心融合：韩顺平《一周学会 Linux》 + 《鸟哥的 Linux 私房菜》 + 华南农业大学三套期末真题考纲。

导出：
  - STUDY_GUIDE_NOTICE
  - CHAPTER_SECTIONS (ch 0..9 -> 64 sections, 100% 保留原有全部 64 个 section ID)
"""

from ._lnx_ch1_2 import CH0_SECTIONS, CH1_SECTIONS
from ._lnx_ch3_4 import CH2_SECTIONS, CH3_SECTIONS
from ._lnx_ch5_6 import CH4_SECTIONS, CH5_SECTIONS
from ._lnx_ch7_8 import CH6_SECTIONS, CH7_SECTIONS
from ._lnx_ch9_10 import CH8_SECTIONS, CH9_SECTIONS

STUDY_GUIDE_NOTICE = (
    "<b>零基础教科书级《Linux 操作系统》精讲（全 10 章 · 64 节全覆盖）：</b>"
    "融合韩顺平与鸟哥经典直觉类比及华南农大三套期末真题考纲，全量配备 ASCII 底层原理图、命令参数字典、"
    "权限/重定向/Shell/Makefile/crontab 规则推演与逐行真题实战精讲，可直接零基础自学直通期末高分。"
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
    8: CH8_SECTIONS,
    9: CH9_SECTIONS,
}
