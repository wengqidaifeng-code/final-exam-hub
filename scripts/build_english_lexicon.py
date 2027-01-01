# -*- coding: utf-8 -*-
"""Build compact offline `public/data/english-lexicon.json` for English subjects.

Usage:
    python scripts/build_english_lexicon.py <path-to-ecdict.csv>

Sources:
- ECDICT (MIT License, https://github.com/skywind3000/ECDICT) for authoritative
  IPA phonetics, POS tags, Chinese meanings, exam tags, and lemma pointers.
- Hand-curated phrases, proper nouns, and course-specific contextual overrides
  grounded in `english-translation.json` and `english-iv.json`.
"""
import csv
import json
import os
import re
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
ET_JSON = os.path.join(ROOT, "public", "data", "subjects", "english-translation.json")
E4_JSON = os.path.join(ROOT, "public", "data", "subjects", "english-iv.json")
OUT_JSON = os.path.join(ROOT, "public", "data", "english-lexicon.json")

TAG_LABELS = {
    "cet4": "CET-4",
    "cet6": "CET-6",
    "ky": "考研",
    "toefl": "TOEFL",
    "ielts": "IELTS",
    "gre": "GRE",
    "gk": "高考",
}
TAG_PRIORITY = ["cet4", "cet6", "ky", "ielts", "toefl", "gre", "gk"]

FORM_LABELS = {
    "p": "过去式",
    "d": "过去分词",
    "i": "现在分词",
    "3": "第三人称单数",
    "r": "比较级",
    "t": "最高级",
    "s": "复数",
}

PROPER_NOUNS = {
    "mccandless": {
        "display": "McCandless",
        "ipa": "/məˈkændləs/",
        "pos": "n. (人名)",
        "zh": "麦坎德利斯（《Into the Wild》主角克里斯·麦坎德利斯，化名 Alexander Supertramp）",
    },
    "gallien": {
        "display": "Gallien",
        "ipa": "/ˈɡæliən/",
        "pos": "n. (人名)",
        "zh": "吉姆·加利恩（电工，最后一位捎克里斯去 Stampede Trail 并劝他带好装备的人）",
    },
    "krakauer": {
        "display": "Krakauer",
        "ipa": "/ˈkrækaʊər/",
        "pos": "n. (人名)",
        "zh": "乔恩·克拉考尔（《Into the Wild》作者，曾随杂志记者线重返阿拉斯加调查）",
    },
    "burres": {
        "display": "Burres",
        "ipa": "/ˈbʊrɪs/",
        "pos": "n. (人名)",
        "zh": "简·伯雷斯（Jan Burres，克里斯在 Slabs 营地结识的流浪朋友，常收寄明信片）",
    },
    "carine": {
        "display": "Carine",
        "ipa": "/kəˈriːn/",
        "pos": "n. (人名)",
        "zh": "卡琳（克里斯的亲妹妹，感情极深，圆号吹得比克里斯更好，后赴阿拉斯加迎回骨灰）",
    },
    "dreeszen": {
        "display": "Dreeszen",
        "ipa": "/ˈdriːzən/",
        "pos": "n. (人名)",
        "zh": "乔治·德里森（Bullhead City 麦当劳副经理，评价克里斯非常可靠 dependable）",
    },
    "westerberg": {
        "display": "Westerberg",
        "ipa": "/ˈwɛstərbɜːrɡ/",
        "pos": "n. (人名)",
        "zh": "韦恩·韦斯特贝格（南达科他州 Carthage 粮仓老板，盛赞克里斯是最勤奋的工人）",
    },
    "franz": {
        "display": "Franz",
        "ipa": "/frænts/",
        "pos": "n. (人名)",
        "zh": "罗纳德·弗朗兹（Salton City 丧妻丧子的 81 岁老人，教克里斯做皮带并想收养他为孙）",
    },
    "stuckey": {
        "display": "Stuckey",
        "ipa": "/ˈstʌki/",
        "pos": "n. (人名)",
        "zh": "盖洛德·斯塔基（搭克里斯北上至费尔班克斯的房车司机，提醒他雪厚少食）",
    },
    "supertramp": {
        "display": "Supertramp",
        "ipa": "/ˈsuːpərtræmp/",
        "pos": "n. (化名)",
        "zh": "超级流浪汉（克里斯自取化名 Alexander Supertramp，象征与旧生活彻底决裂）",
    },
    "teklanika": {
        "display": "Teklanika",
        "ipa": "/ˌtɛkləˈniːkə/",
        "pos": "n. (地名)",
        "zh": "特克拉尼卡河（阿拉斯加荒野冰川河，融雪涨水后阻断克里斯的返程之路）",
    },
    "anza-borrego": {
        "display": "Anza-Borrego",
        "ipa": "/ˌænzə bəˈreɪɡoʊ/",
        "pos": "n. (地名)",
        "zh": "安扎-博雷戈沙漠州立公园（位于南加州，克里斯曾在 Oh-My-God 温泉附近露营）",
    },
    "oh-my-god": {
        "display": "Oh-My-God",
        "pos": "n. (地名)",
        "zh": "“天哪”温泉（Oh-My-God Hot Springs，加州沙漠边缘破败的嬉皮士露营地）",
    },
    "carthage": {
        "display": "Carthage",
        "ipa": "/ˈkɑːrθɪdʒ/",
        "pos": "n. (地名)",
        "zh": "迦太基镇（南达科他州小镇；Ch.3 初次粮仓打工，Ch.7 北上前最后一晚弹琴告别）",
    },
    "denali": {
        "display": "Denali",
        "ipa": "/dəˈnɑːli/",
        "pos": "n. (地名)",
        "zh": "德纳利国家公园（阿拉斯加荒野巴士所在地区附近）",
    },
    "boao": {
        "display": "Boao",
        "ipa": "/boʊˈaʊ/",
        "pos": "n. (地名)",
        "zh": "博鳌（中国海南省琼海市博鳌镇，博鳌亚洲论坛总部所在地）",
    },
    "darwin": {
        "display": "Darwin",
        "ipa": "/ˈdɑːrwɪn/",
        "pos": "n. (人名)",
        "zh": "查尔斯·达尔文（《物种起源》作者，Unit 1 必考热身篇《达尔文的智力》主人公）",
    },
    "huxley": {
        "display": "Huxley",
        "ipa": "/ˈhʌksli/",
        "pos": "n. (人名)",
        "zh": "托马斯·赫胥黎（英国生物学家，达尔文称其拥有敏锐领悟力与机智）",
    },
    "tylor": {
        "display": "Tylor",
        "ipa": "/ˈtaɪlər/",
        "pos": "n. (人名)",
        "zh": "爱德华·泰勒爵士（英国人类学家，对“文化”概念的经典阐述被誉为 19 世纪科学成就）",
    },
    "snowden": {
        "display": "Snowden",
        "ipa": "/ˈsnoʊdən/",
        "pos": "n. (人名)",
        "zh": "爱德华·斯诺登（美国前国安局雇员，2013 年披露大规模电子监听计划）",
    },
    "rodger": {
        "display": "Rodger",
        "ipa": "/ˈrɒdʒər/",
        "pos": "n. (人名)",
        "zh": "艾略特·罗杰（2014 年加州 Isla Vista 枪击案凶手，Unit 8 报道事件核心人物）",
    },
    "snapchat": {
        "display": "Snapchat",
        "pos": "n. (应用名)",
        "zh": "阅后即焚社交应用（ITW Ch.7 题干扰项，1992 年并不存在）",
    },
    "yesallwomen": {
        "display": "#YesAllWomen",
        "pos": "话题标签",
        "zh": "“是的，所有女性”话题标签（2014 年枪击案后在 Twitter 爆发，反击厌女暴力与骚扰）",
    },
    "notallmen": {
        "display": "#NotAllMen",
        "pos": "话题标签",
        "zh": "“并非所有男性”话题标签（反对将个别男性暴力泛化到全体男性的反向声浪）",
    },
    "gongfu": {
        "display": "gongfu",
        "pos": "n. (音译词)",
        "zh": "功夫（汉语文化负载词音译，Unit 4 讲音译随文化影响力演变时提及 gongfu movies）",
    },
    "mantou": {
        "display": "mantou",
        "pos": "n. (音译词)",
        "zh": "馒头（汉语特色食品音译，Unit 4 提及英语直接借用中文音译）",
    },
    "maglev": {
        "display": "Maglev",
        "ipa": "/ˈmæɡlɛv/",
        "pos": "n. (缩略词)",
        "zh": "磁悬浮列车/系统（Magnetic Levitation 缩合词，Unit 15 课堂长句拆译核心词）",
    },
}

MANUAL_WORDS = {
    "dew-point": {"ipa": "/ˈdjuː pɔɪnt/", "pos": "n.", "zh": "露点（空气冷却至水蒸气开始凝结的温度）", "tags": ["科技"]},
    "field-study": {"ipa": "/ˈfiːld ˌstʌdi/", "pos": "n./adj.", "zh": "实地研究（的）；田野调查（的）", "tags": ["学术"]},
    "french-horn": {"ipa": "/ˌfrɛntʃ ˈhɔːrn/", "pos": "n.", "zh": "圆号（法国号，克里斯高中乐队乐器）", "tags": []},
    "highly-skilled": {"pos": "adj.", "zh": "技能高超的；精通业务的", "tags": []},
    "hotly-contested": {"pos": "adj.", "zh": "竞争激烈的；激烈争夺的", "tags": []},
    "just-right": {"pos": "adj.", "zh": "恰到好处的；恰如其分的", "tags": []},
    "narrowly-defined": {"pos": "adj.", "zh": "定义狭窄的；界定狭隘的", "tags": []},
    "non-governmental": {"pos": "adj.", "zh": "非政府的（如 NGO）", "tags": ["CET-6"]},
    "post-apocalypse": {"pos": "n./adj.", "zh": "后启示录（风格）的；末日劫后般的", "tags": []},
    "resource-saving": {"pos": "adj.", "zh": "资源节约型的", "tags": ["CET-6"]},
    "three-month": {"pos": "adj.", "zh": "为期三个月的", "tags": []},
    "uncrossable": {"pos": "adj.", "zh": "无法横渡的；不可逾越的（un- + cross + -able）", "tags": []},
    "urban-rural": {"pos": "adj.", "zh": "城乡的（如 urban-rural integration 城乡一体化）", "tags": ["考研"]},
    "allegedly": {"ipa": "/əˈledʒɪdli/", "pos": "adv.", "zh": "据称；据说；尚待证实地", "tags": ["报刊核心词"]},
    "misogyny": {"ipa": "/mɪˈsɒdʒəni/", "pos": "n.", "zh": "厌女症；厌女情绪；对女性的仇视", "tags": ["报刊核心词"]},
    "whistleblower": {"ipa": "/ˈwɪsəlˌbləʊə/", "pos": "n.", "zh": "揭弊者；吹哨人（揭露内部违法违规者）", "tags": ["报刊核心词"]},
    "stigmatize": {"ipa": "/ˈstɪɡmətaɪz/", "pos": "vt.", "zh": "给……贴上负面标签；污名化", "tags": ["GRE", "报刊核心词"]},
    "infatuated": {"ipa": "/ɪnˈfætʃueɪtɪd/", "pos": "adj.", "zh": "迷恋的；痴迷的（be infatuated with）", "tags": ["GRE"], "lemma": "infatuate", "form": "过去分词/形容词"},
    "denuded": {"ipa": "/dɪˈnjuːdɪd/", "pos": "v./adj.", "zh": "剥光；使裸露（Unit 11：be denuded of leaves = 落叶）", "tags": ["GRE"], "lemma": "denude", "form": "过去式/过去分词"},
    "opine": {"ipa": "/əʊˈpaɪn/", "pos": "v.", "zh": "发表意见；认为；提出看法", "tags": ["报刊核心词"]},
    "scum": {"ipa": "/skʌm/", "pos": "n.", "zh": "浮渣；糟粕；败类", "tags": ["报刊核心词"]},
    "retribution": {"ipa": "/ˌretrɪˈbjuːʃən/", "pos": "n.", "zh": "惩罚；报应；报复", "tags": ["GRE", "报刊核心词"]},
    "derogatory": {"ipa": "/dɪˈrɒɡətəri/", "pos": "adj.", "zh": "贬损的；贬义的；轻蔑的", "tags": ["GRE", "报刊核心词"]},
    "clandestine": {"ipa": "/klænˈdestɪn/", "pos": "adj.", "zh": "秘密进行的；暗中的；鬼鬼祟祟的", "tags": ["TOEFL", "GRE", "报刊核心词"]},
}

PHRASES = {
    "this very difficulty": {"zh": "正是这种困难", "ctx": "Unit 1 必考：very 作形容词修饰名词时意为“正是那个、恰恰是”，切忌译作“非常”。"},
    "compensating advantage": {"zh": "扬长避短；补偿性优势", "ctx": "Unit 1 订正译文：直译“补偿性优势”略生硬，意译为“使他得以扬长避短”更通顺。"},
    "train of thought": {"zh": "思路；思想过程", "ctx": "Unit 1 译例 8：follow a train of thought 应译“进行……思维”，勿死译“追随火车”。"},
    "fair share": {"zh": "平常的份额；还算过得去的一份", "ctx": "Unit 1 译例 9：达尔文自谦语境中，a fair share of 译“……都很平常”。"},
    "taste for": {"zh": "对……的爱好/兴致", "ctx": "Unit 1 译例 10：切忌望文生义译为“味道/滋味”。"},
    "as luck would have it": {"zh": "真幸运 / 真不巧（视语境）", "ctx": "Unit 1 双向色彩短语：好事译“真幸运”，坏事译“真不巧”。"},
    "too energetically": {"zh": "拼命地；过度费神地", "ctx": "Unit 1 译例 10：与 too 连用且与 pleasure 对照时失去褒义，转为无奈/贬义。"},
    "maiden voyage": {"zh": "处女航；首航", "ctx": "Unit 2 航运固定搭配，指船只或飞机的首次航行。"},
    "less through": {"zh": "与其说是因为……（不如说……）", "ctx": "Unit 2 译例 7：less A and more B 汉译为“与其说 A 不如说 B”或“主要是 B，其次是 A”。"},
    "and more from": {"zh": "不如说是因为……；主要是由于……", "ctx": "Unit 2 译例 7：与 less through 呼应，强调后者为主要原因。"},
    "fall victim to": {"zh": "成为……的牺牲品；深受……之害", "ctx": "Unit 2 固定搭配，常见于论证与新闻报道。"},
    "riveted on": {"zh": "紧紧盯着；全神贯注于", "ctx": "Unit 2 译例 4：keep eyes riveted on 形象表达“把目光紧紧锁定在……”。"},
    "cook the books": {"zh": "做假账；篡改账目", "ctx": "Unit 3 部分对应经典例词：book 在会计语境中指“账簿”。"},
    "run down": {"zh": "（企业/行业）逐步停产、缩减规模", "ctx": "Unit 3 原例：The coal industry is being run down.（煤矿工业正逐步停产。）"},
    "green in my eye": {"zh": "好欺骗的；幼稚无知的", "ctx": "Unit 4 意译例 6：Do you see any green in my eye? = 你以为我是好欺骗的吗？"},
    "two birds with one stone": {"zh": "一石二鸟（直译）/ 一箭双雕、一举两得（意译）", "ctx": "Unit 4 经典对比：保留石头与鸟意象为直译，舍弃/替换意象为意译。"},
    "lying on one's back": {"zh": "仰卧", "ctx": "Unit 4 译例：避免死译“躺在背上”或胡译“袒腹高卧”。"},
    "wet paint": {"zh": "油漆未干", "ctx": "Unit 4 公共标语意译经典例。"},
    "in the depth of winter": {"zh": "在酷寒的冬季", "ctx": "课堂例题 #2（Unit 5 例 20）：名词 depth 转换为形容词“酷寒的”。"},
    "good for": {"zh": "有效期为；适用于", "ctx": "Unit 5 例 17：形容词 good 转换为名词“有效期”。"},
    "beyond his power": {"zh": "他无权；力所不及", "ctx": "Unit 10 例 12：介词 beyond 表含蓄否定，正说反译为“无权”。"},
    "at large": {"zh": "逍遥法外；尚未捉拿归案", "ctx": "Unit 10 例 32：The criminal is still at large.（另有“总体而言”义。）"},
    "are denuded of": {"zh": "被剥光；落（叶）", "ctx": "Unit 11 例 27：被动用意译代替，译为“大多数树木冬天要落叶”。"},
    "has been wedded to": {"zh": "与……结下不解之缘；倾心致力于", "ctx": "Unit 11 例 31：被动用意译代替。"},
    "was delivered of": {"zh": "生下（孩子）", "ctx": "Unit 11 例 29：deliver 有“接生”义，习惯转为主动“她生了一个男孩”。"},
    "where the shoe pinches": {"zh": "问题的症结/痛处所在", "ctx": "Unit 12 例 15 表语从句习语。"},
    "dog-tired": {"zh": "筋疲力尽的", "ctx": "Unit 13 例 37：who was dog-tired 在句中兼表让步状语“虽已筋疲力尽”。"},
    "for fear that": {"zh": "以防；以免", "ctx": "Unit 14 例 37 目的状语从句连词。"},
    "work out": {"zh": "迎刃而解；顺利解决", "ctx": "Unit 3 热身《心理健康》高频短语。"},
    "see the bigger picture": {"zh": "着眼大局；从长远看", "ctx": "Unit 3 热身《心理健康》高频短语。"},
    "self-esteem": {"zh": "自尊；自尊心", "ctx": "Unit 3 热身核心名词。"},
    "dark horse": {"zh": "黑马（出人意料的获胜者）", "ctx": "Unit 11 课后短段主题词，源于赛马术语。"},
    "far from": {"zh": "远非；非但没有；决不", "ctx": "含蓄否定高频短语：far from being admired = 非但不受钦佩。"},
    "anything but": {"zh": "决不是；根本不是", "ctx": "Unit 10 含蓄否定高频陷阱（对比 nothing but = 仅仅是）。"},
    "nothing but": {"zh": "仅仅；只不过；只有", "ctx": "对比 anything but（决不是），勿混淆。"},
    "a magnet for": {"zh": "对……有巨大吸引力的人/地方", "ctx": "ITW 英译中第 1 段核心采分短语。"},
    "live out": {"zh": "付诸实践；亲身体验（幻想/梦想）", "ctx": "ITW 第 1 段：live out ill-considered Jack London fantasies。"},
    "lower forty-eight": {"zh": "美国本土 48 个州（不含阿拉斯加和夏威夷）", "ctx": "ITW 第 1 段：阿拉斯加当地人对美国本土的习惯称呼。"},
    "last frontier": {"zh": "最后一片边疆（阿拉斯加别称）", "ctx": "ITW 第 1 段专指阿拉斯加。"},
    "as he saw it": {"zh": "在他看来；用他的话来说", "ctx": "ITW 第 2 段插入语，译时可灵活前置或置于破折号内。"},
    "at long last": {"zh": "终于；最终", "ctx": "ITW 第 2 段，表达解脱后的如释重负。"},
    "cut off from": {"zh": "与……断绝；与……隔绝", "ctx": "ITW 第 2 段：grievously cut off from the raw throb of existence。"},
    "no longer": {"zh": "不再（置于句首引起部分倒装）", "ctx": "ITW 第 3 段：No longer would he answer to Chris McCandless。"},
    "answer to": {"zh": "对（某名字）回应；答应", "ctx": "ITW 第 3 段：不再承认/回应旧名字克里斯·麦坎德利斯。"},
    "great unwashed": {"zh": "社会底层民众；普通平民（常带讥讽/同情）", "ctx": "ITW 第 5 段：杰克·伦敦支持下层民众。"},
    "more to do with": {"zh": "与……关系更大（more to do with A than B）", "ctx": "ITW 第 5 段对比结构：与 A 关系更密切，而与 B 相去甚远。"},
    "at arm's length": {"zh": "保持一定距离；避免过于亲近", "ctx": "ITW 第 6 段核心习语：keep sb. at arm's length。"},
    "emotional baggage": {"zh": "情感包袱；情感负担", "ctx": "ITW 第 6 段核心表达。"},
    "when it comes to": {"zh": "谈到；涉及……时", "ctx": "ITW 第 8 段高频句型。"},
    "in black and white": {"zh": "非黑即白；绝对化地", "ctx": "ITW 第 8 段：see things in black and white。"},
    "beat up": {"zh": "殴打；痛打", "ctx": "ITW 第 8 段：regularly beat up his girlfriends。"},
    "blank spot": {"zh": "（地图上的）空白处；未被探索之地", "ctx": "ITW 第 9 段核心意象。"},
    "born into the wrong century": {"zh": "生错了时代", "ctx": "ITW 第 9 段朋友对克里斯的经典评价。"},
    "killing spree": {"zh": "连续杀人暴行", "ctx": "报刊英语 Unit 8 核心短语（e4-v10）。"},
    "alpha male": {"zh": "群体中居支配地位的雄性", "ctx": "报刊英语 Unit 8 核心短语（e4-v17）。"},
    "white elephant": {"zh": "昂贵而无用的东西；累赘", "ctx": "Unit 4 意译法典型习语（eng-j32）。"},
    "midnight oil": {"zh": "burn the midnight oil 熬夜工作/学习", "ctx": "Unit 4 辨析习语（eng-j33）。"},
    "unity in our diversity": {"zh": "求同存异的联合", "ctx": "Unit 4 热身压轴口号。"},
    "unity we stand": {"zh": "Unity we stand, divided we fall. 合则生，分则亡。", "ctx": "Unit 4 热身经典格言。"},
    "in an instant": {"zh": "一瞬间；立刻", "ctx": "Unit 3 热身《心理健康》。"},
    "take ourselves too seriously": {"zh": "把自己太当回事", "ctx": "Unit 3 热身：not take ourselves too seriously。"},
    "the instant": {"zh": "一……就……（引导时间状语从句）", "ctx": "Unit 15 短段：the instant the fertilized ovum is formed。"},
    "equivalent of": {"zh": "与……相当/不相上下；等效于", "ctx": "Unit 15 短段高频搭配。"},
    "no less than": {"zh": "不下于；多达（强调数量多）", "ctx": "Unit 4 热身：no less than 50% took a loss。"},
    "took a loss": {"zh": "出现亏损", "ctx": "Unit 4 热身财经表达。"},
    "on such a scale": {"zh": "如此大规模的", "ctx": "Unit 4 热身 & Unit 14 汉译英高频表达。"},
    "first-hand": {"zh": "第一手的；直接获得的", "ctx": "Unit 5 热身：data gathered first-hand。"},
    "cross-cultural": {"zh": "跨文化的", "ctx": "Unit 5 热身核心学术词。"},
    "magnetic levitation": {"zh": "磁悬浮（缩写 Maglev）", "ctx": "Unit 15 课堂长句拆译核心术语。"},
}

CONTEXT_OVERRIDES = {
    "eng-ec1": {
        "very": {"phrase": "this very difficulty", "zh": "正是这个；恰恰是", "ctx": "Unit 1 必考：形容词 very + 名词意为“正是……”，切勿译作副词“非常”。"},
        "compensating": {"phrase": "compensating advantage", "zh": "补偿性的；扬长避短的", "ctx": "Unit 1 译例 2：订正译文意译为“使他得以扬长避短”。"},
        "train": {"phrase": "train of thought", "zh": "思路（非“火车”）", "ctx": "Unit 1 译例 8：follow a train of thought = 进行……思维。"},
        "follow": {"phrase": "follow a train of thought", "zh": "进行（思维）", "ctx": "Unit 1 译例 8：勿死译为“追随”。"},
    },
    "eng-ec2": {
        "fair": {"phrase": "a fair share of", "zh": "平常的；一般的", "ctx": "Unit 1 译例 9：达尔文自谦语境，非“公正的/白皙的”。"},
        "taste": {"phrase": "taste for pictures or music", "zh": "爱好；兴致", "ctx": "Unit 1 译例 10：非“滋味/味觉”。"},
        "energetically": {"phrase": "thinking too energetically", "zh": "拼命地（含无奈色彩）", "ctx": "Unit 1 译例 10：与 too 连用且对比 pleasure，丧失褒义。"},
        "while": {"zh": "尽管（表让步）", "ctx": "此处引导让步状语从句，非“当……时”。"},
        "submits": {"zh": "认为；主张；提出", "ctx": "学术/正式语境动词 submit 意为“陈说、认为”，非“屈服/提交”。"},
    },
    "eng-ec6": {
        "set": {"phrase": 'the concept of "set"', "zh": "集；集合（数学术语）", "ctx": "Unit 3 / Unit 5 重点考点：依据数学学科语境定译。"},
        "subjecting": {"zh": "使服从；使受支配", "ctx": "subject A to B = 让 A 服从/遭受 B。"},
    },
    "eng-s2": {
        "depth": {"phrase": "in the depth of winter", "zh": "酷寒的（名→形）", "ctx": "课堂原例 #2（Unit 5 例 20）：名词 depth 转换为形容词“酷寒的”。"},
    },
    "eng-s20": {
        "base": {"zh": "基极（电子学术语）", "ctx": "Unit 3 学科选词：电子管/三极管中有 emitter（发射极）、base（基极）、collector（集电极）。"},
    },
    "eng-s21": {
        "base": {"zh": "碱（化学术语）", "ctx": "Unit 3 学科选词：acid（酸）+ base（碱）→ salt（盐）。"},
    },
    "eng-s22": {
        "set": {"zh": "集；集合（数学术语）", "ctx": "Unit 3 学科选词（2003 考研真题）：数学领域专业术语。"},
    },
    "eng-s23": {
        "run": {"zh": "融化", "ctx": "Unit 3 搭配选词：黄油靠近火会融化（run）。"},
    },
    "eng-s25": {
        "cell": {"zh": "基本存储单元（计算机术语）", "ctx": "Unit 3 学科选词：生物=细胞，电学=电池，计算机=基本存储单元。"},
    },
    "eng-s33": {
        "varies": {"zh": "误差（动→名）", "ctx": "Unit 5 例 8：动词 vary 转名词“误差”。"},
    },
    "eng-s34": {
        "good": {"zh": "有效期（形→名）", "ctx": "Unit 5 例 17：be good for ten years = 有效期为 10 年。"},
    },
    "eng-s35": {
        "off": {"zh": "断开（副→动）", "ctx": "Unit 5 例 14：switch is off = 开关断开。"},
    },
    "eng-s38": {
        "shaky": {"zh": "站不住脚的（正说反译）", "ctx": "Unit 10 例 2：肯定形容词正说反译为否定表达。"},
    },
    "eng-s58": {
        "doghouse": {"zh": "高频高压电源屏蔽罩（非“狗窝”）", "ctx": "Unit 15 P193 复合技术词例外，切忌望文生义！"},
    },
    "e4-v22": {
        "classified": {"zh": "机密的（非“已分类的”）", "ctx": "Unit 10 情报/政治高频熟词僻义：classified documents = 机密文件。"},
    },
}


def clean_ipa(raw: str) -> str:
    s = (raw or "").strip()
    if not s:
        return ""
    s = (
        s.replace("ә", "ə")
        .replace("є", "e")
        .replace("'", "ˈ")
        .replace(",", "ˌ")
        .replace(".", "ˌ")
        .replace("ˌˈ", "ˌ")
        .replace("jj", "j")
    )
    if not (s.startswith("/") and s.endswith("/")):
        s = f"/{s}/"
    return s


def clean_translation(raw: str) -> tuple[str, str]:
    """Return (pos, concise_zh) from ECDICT translation field."""
    if not raw:
        return "", ""
    text = raw.replace("\\n", "\n").replace("\r", "").strip()
    lines = [ln.strip() for ln in text.split("\n") if ln.strip()]
    # Prefer general meanings over rare bracketed domain lines like [医]/[法]/[电]
    general = [ln for ln in lines if not re.match(r"^\[[^\]]+\]", ln)]
    chosen = general[:3] if general else lines[:2]
    # Filter out bare redundant inflection lines if we have richer lines
    rich = [ln for ln in chosen if not re.match(r"^[a-z]+\.\s+.+的(?:过去式|过去分词|现在分词|复数|第三人称单数)\s*\)?$", ln)]
    use = rich if rich else chosen

    pos_list = []
    zh_parts = []
    for ln in use:
        m = re.match(r"^([a-z]{1,6}(?:&[a-z]{1,6})?\.)\s*(.+)$", ln)
        if m:
            p = m.group(1)
            if p not in pos_list:
                pos_list.append(p)
            zh_parts.append(f"{p} {m.group(2)}")
        else:
            zh_parts.append(ln)
    zh = "；".join(zh_parts)
    if len(zh) > 120:
        zh = zh[:117].rstrip("；;,， ") + "…"
    pos = "/".join(pos_list[:2])
    return pos, zh


def parse_tags(raw: str) -> list[str]:
    if not raw:
        return []
    tokens = set(raw.lower().split())
    out = []
    for t in TAG_PRIORITY:
        if t in tokens:
            out.append(TAG_LABELS[t])
        if len(out) >= 3:
            break
    return out


def parse_exchange_lemma(raw: str) -> tuple[str, str]:
    """Extract (lemma, form_label) from ECDICT exchange column like '0:claim/1:p'."""
    if not raw:
        return "", ""
    lemma = ""
    form = ""
    for part in raw.split("/"):
        if ":" not in part:
            continue
        k, v = part.split(":", 1)
        if k == "0" and v.strip():
            lemma = v.strip().lower()
        elif k == "1" and v.strip():
            labels = [FORM_LABELS[ch] for ch in v.strip() if ch in FORM_LABELS]
            if labels:
                form = "/".join(labels[:2])
    return lemma, form


def collect_tokens() -> set[str]:
    tokens: set[str] = set()
    for path in (ET_JSON, E4_JSON):
        with open(path, "r", encoding="utf-8") as f:
            d = json.load(f)
        for q in d.get("questions") or []:
            for txt in [q.get("mat", ""), q.get("q", ""), *(q.get("o") or []), q.get("ans", ""), q.get("key", "")]:
                for w in re.findall(r"[A-Za-z]{2,}(?:['’-][A-Za-z]+)*", str(txt)):
                    tokens.add(w.lower().replace("’", "'"))
            for p in q.get("pairs") or []:
                for w in re.findall(r"[A-Za-z]{2,}(?:['’-][A-Za-z]+)*", f"{p.get('src','')} {p.get('tgt','')}"):
                    tokens.add(w.lower().replace("’", "'"))
        for c in d.get("cards") or []:
            for txt in [c.get("ask", ""), c.get("back", ""), c.get("tip", "")]:
                for w in re.findall(r"[A-Za-z]{2,}(?:['’-][A-Za-z]+)*", str(txt)):
                    tokens.add(w.lower().replace("’", "'"))
        for ex in d.get("examples") or []:
            for txt in [ex.get("title", ""), ex.get("material", ""), ex.get("subQ", ""), ex.get("fullAns", ""), ex.get("teacherKeys", ""), ex.get("tips", "")]:
                for w in re.findall(r"[A-Za-z]{2,}(?:['’-][A-Za-z]+)*", str(txt)):
                    tokens.add(w.lower().replace("’", "'"))
    return tokens


def main():
    if len(sys.argv) < 2:
        print("Usage: python scripts/build_english_lexicon.py <path-to-ecdict.csv>")
        sys.exit(1)
    ec_path = sys.argv[1]
    tokens = collect_tokens()
    print(f"Collected {len(tokens)} unique English tokens from both subjects.")

    # Load ECDICT once
    ec: dict[str, dict] = {}
    with open(ec_path, "r", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            w = row["word"].strip().lower()
            if w and (row["translation"] or row["phonetic"]):
                ec[w] = row

    words: dict[str, dict] = {}
    needed_lemmas: set[str] = set()

    def add_ec_entry(key: str):
        row = ec.get(key)
        if not row:
            return False
        pos, zh = clean_translation(row["translation"])
        if not zh:
            return False
        entry: dict = {"zh": zh}
        ipa = clean_ipa(row["phonetic"])
        if ipa:
            entry["ipa"] = ipa
        if pos:
            entry["pos"] = pos
        tags = parse_tags(row["tag"])
        if tags:
            entry["tags"] = tags
        lemma, form = parse_exchange_lemma(row["exchange"])
        if lemma and lemma != key and lemma in ec:
            entry["lemma"] = lemma
            needed_lemmas.add(lemma)
            if form:
                entry["form"] = form
        words[key] = entry
        return True

    missing = []
    for tok in sorted(tokens):
        if tok in PROPER_NOUNS:
            continue
        if tok in MANUAL_WORDS:
            words[tok] = MANUAL_WORDS[tok]
            continue
        if add_ec_entry(tok):
            continue
        # Try stripping possessive 's
        if tok.endswith("'s") and len(tok) > 3:
            base = tok[:-2]
            if base in PROPER_NOUNS or add_ec_entry(base):
                continue
        missing.append(tok)

    # Ensure every referenced lemma also exists in words (or properNouns)
    for lm in sorted(needed_lemmas):
        if lm not in words and lm not in PROPER_NOUNS:
            add_ec_entry(lm)

    # Deduplicate inherited IPA/tags/zh against lemma to keep lexicon compact (runtime follows lemma)
    orig_zh = {k: v.get("zh", "") for k, v in words.items()}
    orig_ipa = {k: v.get("ipa", "") for k, v in words.items()}
    orig_tags = {k: v.get("tags") for k, v in words.items()}
    for k, entry in list(words.items()):
        if k in MANUAL_WORDS:
            continue
        lm = entry.get("lemma")
        if not lm or lm not in words:
            continue
        b_zh = orig_zh.get(lm, "")
        if not b_zh:
            continue
        if entry.get("ipa") and entry.get("ipa") == orig_ipa.get(lm):
            entry.pop("ipa", None)
        if entry.get("tags") and entry.get("tags") == orig_tags.get(lm):
            entry.pop("tags", None)
        cur_zh = entry.get("zh", "")
        if re.search(r"的(?:过去式|过去分词|现在分词|复数|第三人称单数)", cur_zh) and len(cur_zh) < 42:
            cur_zh = b_zh
        if cur_zh == b_zh:
            entry.pop("zh", None)
            if entry.get("pos") == words[lm].get("pos"):
                entry.pop("pos", None)

    payload = {
        "version": 1,
        "words": words,
        "properNouns": PROPER_NOUNS,
        "phrases": PHRASES,
        "contextOverrides": CONTEXT_OVERRIDES,
    }

    with open(OUT_JSON, "w", encoding="utf-8", newline="\n") as f:
        json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))

    size_kb = os.path.getsize(OUT_JSON) / 1024
    print(f"Wrote {OUT_JSON}")
    print(f"  words: {len(words)}, properNouns: {len(PROPER_NOUNS)}, phrases: {len(PHRASES)}, overrides: {len(CONTEXT_OVERRIDES)}")
    print(f"  size: {size_kb:.1f} KB")
    print(f"  unresolved tokens ({len(missing)}): {missing}")


if __name__ == "__main__":
    main()
