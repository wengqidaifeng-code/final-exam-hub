# -*- coding: utf-8 -*-
"""
数据库原理（database-principles.json）完整 9 章 36 讲零基础名师精讲。
严格保留原有全部 36 个 section ID（db-ch0-s1 .. db-ch8-s4）。
深度融合王珊/萨师煊《数据库系统概论》+ 哈工大战德臣《数据库系统》MOOC + 期末历年真题考纲。
"""

from __future__ import annotations

from ._db_ch0 import DB_CH0_SECTIONS
from ._db_ch1 import DB_CH1_SECTIONS
from ._db_ch2_3 import DB_CH2_SECTIONS, DB_CH3_SECTIONS
from ._db_ch4_5 import DB_CH4_SECTIONS, DB_CH5_SECTIONS
from ._db_ch6 import DB_CH6_SECTIONS
from ._db_ch7 import DB_CH7_SECTIONS
from ._db_ch8 import DB_CH8_SECTIONS

STUDY_GUIDE_NOTICE = (
    "本精讲按【零基础直觉 → 核心概念与原理图解 → 公式/算法一步步推导 → 期末真题例题逐行精讲 → 避坑与口诀】全链路重编，"
    "融合王珊/萨师煊《数据库系统概论》与哈工大战德臣 MOOC 精讲体系，完整覆盖第 1–8、11 章四大压轴大题"
    "（关系代数与 SQL、E-R 图与数据库设计、规范化与模式分解、并发控制前趋图/2PL 与日志恢复）。"
    "可点「例题藏解自练」先独立演练再核对步骤，或开「挖空」模式巩固核心概念。"
)

CHAPTER_SECTIONS = {
    0: DB_CH0_SECTIONS,
    1: DB_CH1_SECTIONS,
    2: DB_CH2_SECTIONS,
    3: DB_CH3_SECTIONS,
    4: DB_CH4_SECTIONS,
    5: DB_CH5_SECTIONS,
    6: DB_CH6_SECTIONS,
    7: DB_CH7_SECTIONS,
    8: DB_CH8_SECTIONS,
}
