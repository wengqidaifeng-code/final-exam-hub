# -*- coding: utf-8 -*-
"""
Master Study Guide module for《面向对象程序设计（Java）》(`public/data/subjects/oop-java.json`).
融合 B 站千万播放尚硅谷（宋红康）+ 黑马程序员 Java 零基础精讲与 JVM 内存三区图解教学法，
覆盖全 9 章（第 1–8 章 + 第 10 章）全部 21 讲（100% 完整保留原 21 个 section ID）。
"""

from __future__ import annotations

from study_guides._java_part1 import JAVA_CH0, JAVA_CH1, JAVA_CH2
from study_guides._java_part2 import JAVA_CH3, JAVA_CH4
from study_guides._java_part3 import JAVA_CH5, JAVA_CH6
from study_guides._java_part4 import JAVA_CH7, JAVA_CH8

STUDY_GUIDE_NOTICE = (
    "<b>名师精讲体系（尚硅谷宋红康 × 黑马程序员 × JVM 三区内存图解法）：</b>"
    "完整覆盖华农 2023 &amp; 2024 两套完整期末 A 卷与 2025 考纲全部 9 章 21 讲，"
    "每讲均配备【零基础直觉 → JVM 栈/堆/方法区内存图解与核心对比表 → 底层推演 → 真题级可运行代码逐行追踪 → 考场避坑 → 速记口诀】，"
    "直击构造方法/重载覆盖、接口 static 陷阱、多态动态绑定、try-catch-finally、泛型 PECS、10 分标准类模板与 I/O 集合全家桶！"
)

CHAPTER_SECTIONS = {
    0: JAVA_CH0,  # 第1章：Java 语言概述 (2 讲: java-ch0-s1, java-ch0-s2)
    1: JAVA_CH1,  # 第2章：Java 语言基础 (3 讲: java-ch1-s1, java-ch1-s2, java-ch1-s3)
    2: JAVA_CH2,  # 第3章：流程控制与数组 (2 讲: java-ch2-s1, java-ch2-s2)
    3: JAVA_CH3,  # 第4章：对象和类 (3 讲: java-ch3-s1, java-ch3-s2, java-ch3-s3)
    4: JAVA_CH4,  # 第5章：继承、多态与抽象类 (3 讲: java-ch4-s1, java-ch4-s2, java-ch4-s3)
    5: JAVA_CH5,  # 第6章：接口、内部类和 Lambda 表达式 (2 讲: java-ch5-s1, java-ch5-s2)
    6: JAVA_CH6,  # 第7章：异常、断言和日志 (2 讲: java-ch6-s1, java-ch6-s2)
    7: JAVA_CH7,  # 第8章：泛型程序设计 (2 讲: java-ch7-s1, java-ch7-s2)
    8: JAVA_CH8,  # 第10章：输入输出（I/O 流）与集合框架 (2 讲: java-ch8-s1, java-ch8-s2)
}
