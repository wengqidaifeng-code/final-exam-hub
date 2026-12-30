# -*- coding: utf-8 -*-
"""
Master Study Guide module for《计算机系统基础（CSAPP）》(`public/data/subjects/csapp.json`).
融合 CMU 15-213 Randal Bryant 原版精讲与 B 站百万播放神课《九曲阑干 CSAPP》，
覆盖教材第 2、3、5、6、7、8、9 章共 17 讲（完整保留原有 12 个 section ID 并增补 5 个真题压轴专题）。
"""

from __future__ import annotations

from study_guides._csapp_part1 import CSAPP_CH0, CSAPP_CH1, CSAPP_CH2
from study_guides._csapp_part2 import CSAPP_CH3, CSAPP_CH4
from study_guides._csapp_part3 import CSAPP_CH5, CSAPP_CH6

STUDY_GUIDE_NOTICE = (
    "<b>名师精讲体系（CMU 15-213 × 九曲阑干零基础直觉）：</b>"
    "严格对齐《复习提纲（第 2–9 章）》与 2021–2024 四年华农期末真题，全 7 章 17 讲均配备"
    "【零基础直觉 → 底层机理与位域/内存图解 → 公式推演 → 真题级逐行/逐位演算 → 考场避坑 → 速记口诀】，"
    "重点打透汇编 20 分逆向填空、磁盘与 Cache 抖动、强弱符号重定位、fork 进程图及 13 分虚拟内存端到端地址翻译！"
)

CHAPTER_SECTIONS = {
    0: CSAPP_CH0,  # 第2章：信息的表示和处理 (2 讲: csapp-ch0-s1, csapp-ch0-s2)
    1: CSAPP_CH1,  # 第3章：程序的机器级表示 x86-64 汇编 (3 讲: csapp-ch1-s1, csapp-ch1-s2, csapp-ch1-s3)
    2: CSAPP_CH2,  # 第5章：优化程序性能 (2 讲: csapp-ch2-s1, csapp-ch2-s2)
    3: CSAPP_CH3,  # 第6章：存储器层次结构与高速缓存 (3 讲: csapp-ch3-s1, csapp-ch3-s2, csapp-ch3-s3)
    4: CSAPP_CH4,  # 第7章：链接（符号解析与重定位） (2 讲: csapp-ch4-s1, csapp-ch4-s2)
    5: CSAPP_CH5,  # 第8章：异常控制流（进程与信号） (2 讲: csapp-ch5-s1, csapp-ch5-s2)
    6: CSAPP_CH6,  # 第9章：虚拟内存与地址翻译 (3 讲: csapp-ch6-s1, csapp-ch6-s2, csapp-ch6-s3)
}
