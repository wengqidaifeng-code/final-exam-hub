# -*- coding: utf-8 -*-
"""《大学英语（翻译）》完整零基础名师精讲模块（Unit 1–5 & Unit 10–15，11 章 × 3 讲 = 33 讲）"""

from study_guides._et_u1_3 import CHAPTERS_U1_3
from study_guides._et_u4_5 import CHAPTERS_U4_5
from study_guides._et_u10_12 import CHAPTERS_U10_12
from study_guides._et_u13_15 import CHAPTERS_U13_15

STUDY_GUIDE_NOTICE = (
    "本精讲体系深度融合武峰《十二天突破英汉翻译》× 唐静《拆分与组合翻译法》× 本校教材《大学英语实用翻译（第四版）》"
    "Unit 1–5 & Unit 10–15 全部 11 单元考纲与课堂原例：全 33 讲覆盖单选（100% 课内）、判断避坑、第 56 题必考 5 篇热身全文逐句拆译、"
    "科技长句结构拆译及六级/压缩包汉译英高分模板，零基础亦可系统自学直冲高分！"
)

CHAPTER_SECTIONS: dict[int, list[dict]] = {
    **CHAPTERS_U1_3,
    **CHAPTERS_U4_5,
    **CHAPTERS_U10_12,
    **CHAPTERS_U13_15,
}
