# -*- coding: utf-8 -*-
"""
《计算机网络（谢希仁第8版）》全 7 章零基础教科书级精讲汇总模块。
融合《湖科大教书匠·计算机网络微课堂》直觉类比 + 王道 408 计算推演 + 谢希仁第8版考纲原话。
完整保留原全部 46 个 section ID（7 个考纲总览 + 39 个核心考点精讲）。
"""

from __future__ import annotations

from ._cn_ch0 import CH0_SECTIONS
from ._cn_ch1 import CH1_SECTIONS
from ._cn_ch2 import CH2_SECTIONS
from ._cn_ch3a import CH3A_SECTIONS
from ._cn_ch3b import CH3B_SECTIONS
from ._cn_ch4 import CH4_SECTIONS
from ._cn_ch5 import CH5_SECTIONS
from ._cn_ch6 import CH6_SECTIONS

STUDY_GUIDE_NOTICE = (
    "<b>《计算机网络》零基础精讲讲义（谢希仁第8版全7章 · 46节全覆盖）：</b>"
    "融合湖科大教书匠生活类比、王道 408 公式推导与期末必考压轴计算（时延/奈氏香农/CDMA/CRC/CSMA-CD/交换机自学习/IP分片/子网与CIDR/RIP更新/UDP首部/TCP拥塞控制与握手挥手），每节均含直觉引入、原理图解、无跳步推导、经典例题与避坑口诀。"
)

CHAPTER_SECTIONS: dict[int, list[dict]] = {
    0: CH0_SECTIONS,
    1: CH1_SECTIONS,
    2: CH2_SECTIONS,
    3: CH3A_SECTIONS + CH3B_SECTIONS,
    4: CH4_SECTIONS,
    5: CH5_SECTIONS,
    6: CH6_SECTIONS,
}
