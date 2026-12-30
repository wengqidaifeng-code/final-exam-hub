# -*- coding: utf-8 -*-
"""《大英阅读（报刊英语 + Into the Wild）》完整零基础名师精讲模块（9 章 × 3 讲 = 27 讲）"""

from study_guides._eiv_essays import CHAPTERS_ESSAYS
from study_guides._eiv_itw1 import CHAPTERS_ITW_1
from study_guides._eiv_itw_ch10_18 import CHAPTERS_ITW_CH10_18
from study_guides._eiv_news_u3_8 import CHAPTERS_NEWS_U3_8
from study_guides._eiv_news_u10_loc import CHAPTERS_NEWS_U10_LOC

STUDY_GUIDE_NOTICE = (
    "本精讲体系深度融合唐迟《阅读的逻辑》× 经济学人外刊精读法 ×《Into the Wild》全章节人物/情节/10 段英译中/10 大思辨话题精讲："
    "全 27 讲精准覆盖期末 100 分全部题型（28 个报刊核心词、Unit 8 雨课堂原题、Text B 教师自编反差与偏向、Locating 与课外新闻、"
    "ITW 95 道雨课堂原题与唯一多选 BC、必背 10 段英译中逐句拆解、Ch.3/5/6/7 英文简答 60 词范文及 200 字中文讨论 8 分模板）！"
)

CHAPTER_SECTIONS: dict[int, list[dict]] = {
    **CHAPTERS_NEWS_U3_8,
    **CHAPTERS_NEWS_U10_LOC,
    **CHAPTERS_ITW_1,
    **CHAPTERS_ITW_CH10_18,
    **CHAPTERS_ESSAYS,
}
