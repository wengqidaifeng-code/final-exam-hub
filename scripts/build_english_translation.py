"""
Build the comprehensive `public/data/subjects/english-translation.json` dataset
strictly grounded in:
- 《大学英语实用翻译（第四版）》 Unit 1–5 & Unit 10–15 + 附录一参考译文
- 2026-2027-1《大学英语III（翻译）》期末题型及范围
- 课堂随机例题 5 道 + Unit 15 科技长句拆译课堂例题
- 压缩包《读写段落翻译.docx》4 篇高频汉译英
"""
import json
import os

OUT_JSON = os.path.join(
    os.path.dirname(__file__), "..", "public", "data", "subjects", "english-translation.json"
)

CHAPTERS = [
    {
        "ch": 0,
        "code": "Unit 1",
        "title": "翻译原则：忠实通顺",
        "summary": "掌握翻译界公认标准“忠实、通顺”（严复“信、达、雅”与教育部 2007《大学英语课程教学要求》三层次），深刻理解“没有语境就没有翻译”，并精读第 56 题必考热身篇目《达尔文的智力》。",
        "focus": [
            "严复《天演论》“信、达、雅”与译界公认标准“忠实、通顺（准确、流畅）”",
            "语境（上下文）的定义与一词多义/褒贬判定（如 finish、as luck would have it、fair、taste、energetically）",
            "热身练习《Darwin's Intellectual Power》核心句段与官方译文（第 56 题必考范围）"
        ],
        "difficult": [
            "区分 this very difficulty（正是这种困难，very 作形容词）与副词 very",
            "识别倒装与否定转移：did not accept as well founded the charge...",
            "英语“预指代词”（In his autobiography, Darwin...）译为汉语须先点名后用代词"
        ],
        "logic": "热身练习（达尔文的智力） → 翻译原则与三层次要求 → 语境分析 → 思考与练习"
    },
    {
        "ch": 1,
        "code": "Unit 2",
        "title": "分清主从：理顺关系",
        "summary": "掌握英语“形合”与汉语“意合”的根本差异，学会从复杂英语句中抓主谓结构、抓关键信息、抓表达方式（英语重心多在主句，汉语重心多在句末），并精读热身篇目《北美洲移民潮》。",
        "focus": [
            "英语是“形合”语言（严格遵守语法规则），汉语是“意合”语言（按时间/逻辑顺序推进）",
            "分清主从三个关键环节：抓主谓结构、抓关键信息（时间/地点/人物/事件）、抓表达方式（句式重心）",
            "热身练习《The Travelers to North America》及汉译英《汉朝》"
        ],
        "difficult": [
            "英语开门见山式句首重心（There is nothing more disappointing than...）转为汉语句末重心",
            "多修饰语与插入语（so...that...）剥离后理顺主干"
        ],
        "logic": "形合 vs 意合 → 抓主谓 + 抓关键信息 + 抓表达重心 → 思考与练习"
    },
    {
        "ch": 2,
        "code": "Unit 3",
        "title": "选词用字：三个依据",
        "summary": "理解英汉词字的三种对应关系（完全对应、部分对应、无对应词），掌握确定词义的三个依据（构词法、上下文语境或词语搭配、学科/专业类型），精读热身篇目《心理健康》。",
        "focus": [
            "英汉词字三种对应：完全对应、部分对应（最普遍，如 book）、无对应词（解释/音译/音译加解释）",
            "确定词义三依据：① 构词法 ② 上下文语境与词语搭配（tension、run） ③ 学科与专业类型（cell、base、set）",
            "热身练习《Mental Health》高频短语译法（birthright、see the bigger picture、work out 等）"
        ],
        "difficult": [
            "一词在多学科中的精准专业术语选择（如 base 在机械/化学/电子/数学/军事/体育中的不同译法）",
            "run / tension 随搭配变化时的灵活选词"
        ],
        "logic": "三种对应关系 → 三大选词依据（构词/语境搭配/专业学科） → 思考与练习"
    },
    {
        "ch": 3,
        "code": "Unit 4",
        "title": "直译意译：传神达意",
        "summary": "区分直译、意译与音译，明确直译不等于逐字死译、意译不等于随意杜撰，掌握两种译法的相对性与文体适用倾向，并精读热身篇目《大众媒介的作用》。",
        "focus": [
            "直译保留形式结构与比喻形象（armed to the teeth、crocodile tears、纸老虎）；死译/误译不是直译（white wine≠白酒，restroom≠休息室）",
            "意译摆脱字面形象传达真意（Adam's apple、rain cats and dogs、love me love my dog、Every life has its roses and thorns）",
            "音译及随时代演变的译法（yin/yang/kowtow、mantou/tofu/gongfu movies、德先生→民主）"
        ],
        "difficult": [
            "判断题高频陷阱：故意把“意译”表述成“直译”（如课堂原例第 5 题 roses and thorns）",
            "文体选择倾向：文献与新闻多直译求准，诗歌小说等以情动人作品多意译传神"
        ],
        "logic": "直译 vs 意译（相对性） → 防止死译与胡译 → 音译补充 → 思考与练习"
    },
    {
        "ch": 4,
        "code": "Unit 5",
        "title": "词类转换：流畅自然",
        "summary": "把握汉语“动词显著”的特点，系统掌握英译汉中各类词性向动词、名词、形容词、副词的转换，以及句子成分的灵活转换，并精读第 56 题必考终点篇目《人类学》。",
        "focus": [
            "汉语是动词显著的语言：名词/形容词/介词/副词转动词最为常见（如 suspicious→怀疑、off→断开、in search of→追求）",
            "各类词性转名词（vary→误差、good→有效期、that→电阻系数）、转形容词（in the depth of winter→酷寒的）、转副词（continuous→不断地）",
            "句子成分转换（主→宾、宾→主、主→谓、主→定、状→定、定→谓）及热身篇目《Anthropology》"
        ],
        "difficult": [
            "Unit 5 教材原例是单选题与判断题超级大户（课堂原例第 2 题 depth、第 4 题 suspicious 均出自本单元！）",
            "识别英语抽象名词化表达并将其动态化为汉语动宾结构"
        ],
        "logic": "词类转换（转动/转名/转形/转副） → 句子成分转换 → 思考与练习"
    },
    {
        "ch": 5,
        "code": "Unit 10",
        "title": "肯定否定：不拘一格",
        "summary": "了解英语四类否定（完全否定、半否定、部分否定、含蓄否定），熟练运用“正说反译”与“反说正译”，精准避开四大“否定的陷阱”。",
        "focus": [
            "英语否定四分类：完全否定（no/none）、半否定（hardly/scarcely）、部分否定（not all/not every）、含否定意义词（fail/without/beyond）",
            "正说反译（shaky→站不住脚、deny→没得到、beyond his power→无权、anything but）与反说正译（don't lose time→赶快、unsolved→仍然存在）",
            "四大否定陷阱：don't...because（否定转移）、cannot...too（越…越好）、all/every...not（部分否定）、both...not（并非两者都）"
        ],
        "difficult": [
            "混淆 all...not（并非都）与 none of（全都不），混淆 both...not（并非两者都）与 neither of（两者都不）",
            "识别双重否定（never rains but it pours、cannot be overemphasized）的强调语气"
        ],
        "logic": "四类否定 → 正说反译 / 反说正译 / 双重否定 → 四大否定陷阱"
    },
    {
        "ch": 6,
        "code": "Unit 11",
        "title": "语态转换：约定俗成",
        "summary": "认识英语（尤其科技英语）广泛使用被动语态与汉语惯用意念被动的特点，掌握英语被动语态的四种核心汉译方法。",
        "focus": [
            "方法一：转为主动（原主语不变、转系表“是…的”、宾语转主语、状语转主语、增添泛指主语、“把”字句、“据…”结构）",
            "方法二：转为汉语无主句（必须立即终止… / 已经注意到… / 要注意…）",
            "方法三：保持被动（用“被、给、遭、受、为…所”等）",
            "方法四：跳出结构用意译代替（be populated by→住着、be denuded of→落叶、be delivered of→生了、be wedded to→结下不解之缘）"
        ],
        "difficult": [
            "记住教材第 4 类意译特例动词（populate、denude、deliver、wed、ask out），极易考语境划线单选与判断"
        ],
        "logic": "英汉被动频率差异 → 被动转主动 / 转无主句 / 保留被动 / 意译替代"
    },
    {
        "ch": 7,
        "code": "Unit 12",
        "title": "名词从句：灵活处理",
        "summary": "掌握英语四大名词性从句（主语从句、宾语从句、表语从句、同位语从句）的常规顺译与灵活调整方法，重点攻克形式主语/宾语 it 与同位语从句四法。",
        "focus": [
            "四大名词性从句：主语从句、宾语从句、表语从句、同位语从句",
            "what/whatever/whoever 引导的主语从句多保持原序；以 it 作形式主语/形式宾语时语序往往需颠倒",
            "同位语从句四种译法：① 保持原序类宾语从句 ② 译为定语或独成一句 ③ 用“即/冒号/破折号”引导 ④ 改为汉语无主句或其他结构"
        ],
        "difficult": [
            "表语从句习语 This is where the shoe pinches（这就是问题的症结所在）",
            "识别分隔型同位语从句（如 An order has been given that...）"
        ],
        "logic": "主语从句（it 颠倒） → 宾语从句 → 表语从句 → 同位语从句四法"
    },
    {
        "ch": 8,
        "code": "Unit 13",
        "title": "定语从句：合分换替",
        "summary": "理解英语定语“右开放”与汉语定语“左封闭”的结构差异，系统掌握定语从句的合并法、分译法、替换法，以及兼有五大状语功能的定语从句转化法。",
        "focus": [
            "英语定语从句呈“右开放状”，汉语定语呈“左封闭状”（置于被修饰词之前）",
            "基本三法：合并法（短定语前置“…的”）、分译法（长/非限制性定语拆句）、替换法（打破定语结构，如 There is a man who...→楼下有人…）",
            "兼有状语功能的定语从句可转为：原因、结果、让步、条件、目的五类状语分句"
        ],
        "difficult": [
            "准确判断定语从句中隐含的因果/让步/条件/目的逻辑并选用恰当汉语关联词（因为/所以/虽然/只要/以便）"
        ],
        "logic": "右开放 vs 左封闭 → 合 / 分 / 替 → 兼状语功能（因/果/让/条/目）"
    },
    {
        "ch": 9,
        "code": "Unit 14",
        "title": "状语从句：上下连贯",
        "summary": "掌握时间、地点、原因、条件、让步、目的六大状语从句的位置调整与语义灵活转换，确保汉译文上下连贯自然。",
        "focus": [
            "时间状语从句：可顺译时间、可译并列句（as→一边…一边…，when→正想…就…）、也可转条件句（when/until→如果/若无）",
            "地点状语从句：除译地点外，where 也可转条件句（如果…/只要哪里…就在哪里…）",
            "原因状语从句可按“先因后果”译成汉语主句；让步状语从句含无条件句（whichever/whether/no matter what→不论/不管）",
            "目的状语从句（so that / for fear that）可前置（为了/以防）或后置（以便/以免）"
        ],
        "difficult": [
            "辨别 while 在不同语境中的译法：时间（当…时）vs 让步（虽然/就算）",
            "not...until 在翻译时常转为条件句“除非…否则不能…”或“如果没有…就不能…”"
        ],
        "logic": "六类状语从句（时/地/因/条/让/目） → 位置调整 + 逻辑显化"
    },
    {
        "ch": 10,
        "code": "Unit 15",
        "title": "科技翻译：技术词语",
        "summary": "掌握英语技术词语的五种构词方式与翻译对策，熟悉科技英语的六大句法特点及课堂重点强调的长句“结构拆译”方法。",
        "focus": [
            "英语技术词语五类构词：缀合法、复合法（注意例外如 bull's eye 靶心、doghouse 电源屏蔽罩）、缩合法（掐头去尾如 smog/motel/telex）、首字母缩略词（LASER/RAM/TCP）、专有名词（音译加注如 Xerox/Alfven wave）",
            "科技英语六大句法特点：大量使用长句、名词化结构、被动语态、非限定动词、过去时表不同时间顺序（需补“以前/原来”）、广泛使用后置定语",
            "课堂 PPT 重点：科技长句“结构拆译”法（Maglev 磁悬浮系统例句）"
        ],
        "difficult": [
            "警惕看似直白的科技复合词陷阱（cat-and-mouse 航向与指挥的、doghouse 高频高压电源屏蔽罩）",
            "将英语名词化结构（permit the passage of / by the use of / transmission and reception）转化为符合汉语习惯的动宾短句"
        ],
        "logic": "技术词语五构词法 → 科技英语六句法特点 → 长句结构拆译"
    }
]

# ---------- QUESTIONS ----------
# Carefully curated 100% from textbook Unit 1–5, Unit 10–15, classroom photos & zip docs
SINGLE_QS = [
    # === 课堂随机原例题（单选题）===
    {
        "id": "eng-s1", "ch": 1, "chCode": "Unit 2", "origType": "课堂原例", "t": "单选题", "n": 1,
        "ex": "课堂期末随机例题 #1",
        "q": "语言学家一般认为，英语是____的语言，句子严格地遵守语法规则，句子成分可通过句法结构进行层层分析；而汉语被认为是一种____的语言，不受严格的语法约束，也没有固定的句式结构。",
        "o": ["“意合”、“形合”", "“形合”、“意合”", "“逻辑”、“自由”", "“自由”、“逻辑”"],
        "a": ["B"], "pg": 22,
        "ans": "出自教材第二单元《翻译技巧：分清主从 理顺关系》（正文 P22）。英语重“形合”（依靠语法规则与显性连接手段），汉语重“意合”（依靠时间顺序与内在逻辑顺序推进）。",
        "key": "英语=形合，汉语=意合"
    },
    {
        "id": "eng-s2", "ch": 4, "chCode": "Unit 5", "origType": "课堂原例", "t": "单选题", "n": 2,
        "ex": "课堂期末随机例题 #2",
        "q": "In the ==depth== of winter, nothing but hope and virtue could survive.\n下列对句子划线部分最恰当的翻译是：",
        "o": ["深度", "深的", "酷寒的", "深沉"],
        "a": ["C"], "pg": 64,
        "ans": "出自教材第五单元《词类转换》例 20（正文 P64）：名词 depth 在此转换为形容词“酷寒的”。整句译为：“在那酷寒的冬季，万物萧疏，只有希望和美德尚存。”",
        "key": "in the depth of winter → 名词 depth 转形容词“酷寒的”"
    },
    # === Unit 1 翻译原则 & 语境 ===
    {
        "id": "eng-s3", "ch": 0, "chCode": "Unit 1", "origType": "课内理论", "t": "单选题", "n": 3,
        "q": "19 世纪末提出“信、达、雅”翻译原则、对我国译界影响极大的翻译家是（　）。",
        "o": ["傅雷", "严复", "钱钟书", "鲁迅"],
        "a": ["B"], "pg": 8,
        "ans": "教材第一单元指出，早在 19 世纪末，翻译家严复（1853–1921）就提出了“信、达、雅”的翻译原则；傅雷主张“形似与神似”，钱钟书提出“化境”。",
        "key": "严复=信达雅；傅雷=神似；钱钟书=化境"
    },
    {
        "id": "eng-s4", "ch": 0, "chCode": "Unit 1", "origType": "课内理论", "t": "单选题", "n": 4,
        "q": "尽管我国翻译界对“雅”字历来有不同看法，但译界公认的两条基本翻译标准是（　）。",
        "o": ["形似、神似", "忠实、通顺", "直译、意译", "增词、减字"],
        "a": ["B"], "pg": 8,
        "ans": "教材第一单元明确指出：尽管翻译界在翻译标准问题上很难达成共识，但有两条标准是大家所公认的，即“忠实、通顺”（或称“准确、流畅”），这也与 2007 年《大学英语课程教学要求》一致。",
        "key": "公认两标准：忠实、通顺（准确、流畅）"
    },
    {
        "id": "eng-s5", "ch": 0, "chCode": "Unit 1", "origType": "课内语境", "t": "单选题", "n": 5,
        "q": "He believes that ==this very difficulty== may have had the compensating advantage of forcing him to think long and intently about every sentence.\n下列对句子划线部分最恰当的翻译是（　）。",
        "o": ["这是非常困难的", "正是这种困难", "十分艰难地", "极其困难的程度"],
        "a": ["B"], "pg": 10,
        "ans": "出自 Unit 1 热身练习《达尔文的智力》及译例 2。此处的 very 是形容词而非副词，意为“正是那个、恰恰是”，因此 this very difficulty 应译为“正是这种（语言表达上的）困难”。",
        "key": "形容词 very + 名词 = “正是这个……”"
    },
    {
        "id": "eng-s6", "ch": 0, "chCode": "Unit 1", "origType": "课内语境", "t": "单选题", "n": 6,
        "q": "He believes that this very difficulty may have had ==the compensating advantage== of forcing him to think long and intently about every sentence.\n结合教材 Unit 1 订正译文，划线短语最通顺传神的意译是（　）。",
        "o": ["赔偿的好处", "扬长避短（补偿性优势）", "额外的报酬", "弥补亏损的利润"],
        "a": ["B"], "pg": 10,
        "ans": "出自 Unit 1 译例 2。直译“补偿性优势”在句中略显生硬，教材订正译文意译为“使他得以扬长避短”，与下文“促使他长时间专心思考”衔接自然。",
        "key": "the compensating advantage → 扬长避短"
    },
    {
        "id": "eng-s7", "ch": 0, "chCode": "Unit 1", "origType": "课内语境", "t": "单选题", "n": 7,
        "q": "He asserted, also, that his power to ==follow a long and purely abstract train of thought== was very limited.\n下列对句子划线部分最恰当的翻译是（　）。",
        "o": ["追随一列长而抽象的火车", "跟踪一条纯抽象的思想路线", "进行长时间的纯抽象思维", "效仿长篇抽象理论"],
        "a": ["C"], "pg": 12,
        "ans": "出自 Unit 1 译例 8。a train of thought 意为“思路”，follow 在此语境下不能死译为“追随”，应译作“进行（长时间的纯抽象思维）”。",
        "key": "follow a train of thought → 进行……思维"
    },
    {
        "id": "eng-s8", "ch": 0, "chCode": "Unit 1", "origType": "课内语境", "t": "单选题", "n": 8,
        "q": "He was willing to assert that “I have a ==fair== share of invention, and of common sense or judgment...”\n下列对句子划线词最恰当的翻译是（　）。",
        "o": ["公正的", "白皙的", "平常的 / 一般的", "极高的"],
        "a": ["C"], "pg": 12,
        "ans": "出自 Unit 1 译例 9。结合达尔文自谦的上下文，fair 此处意为“普通的、一般的、不好不坏的”，而非“公正的”。整句译为“我认为我的创造力、常识和判断力都很平常”。",
        "key": "fair 在自谦语境下 = 平常的、一般的"
    },
    {
        "id": "eng-s9", "ch": 0, "chCode": "Unit 1", "origType": "课内语境", "t": "单选题", "n": 9,
        "q": "I have also almost lost my ==taste== for pictures or music.\n下列对句子划线词最恰当的翻译是（　）。",
        "o": ["滋味", "味觉", "爱好 / 兴致", "品尝"],
        "a": ["C"], "pg": 12,
        "ans": "出自 Unit 1 译例 10。taste for sth. 在此语境中意为“对……的嗜好、爱好、兴致”，切忌望文生义译为“滋味”。",
        "key": "taste for = 对……的爱好/偏好"
    },
    {
        "id": "eng-s10", "ch": 0, "chCode": "Unit 1", "origType": "课内语境", "t": "单选题", "n": 10,
        "q": "==As luck would have it==, there was rain on the day of the picnic.\n根据上下文语境，划线短语最恰当的翻译是（　）。",
        "o": ["真幸运", "真不巧", "如果运气好", "正如命运注定般美好"],
        "a": ["B"], "pg": 11,
        "ans": "出自 Unit 1 译例 6–7。短语 as luck would have it 具双向感情色彩：爆炸时楼里没人译“真幸运”，野餐天下雨则应译“真不巧”。",
        "key": "as luck would have it：好事译“真幸运”，坏事译“真不巧”"
    },
    {
        "id": "eng-s11", "ch": 0, "chCode": "Unit 1", "origType": "课内语境", "t": "单选题", "n": 11,
        "q": "Music generally sets me thinking ==too energetically== of what I have been at work on, instead of giving me pleasure.\n结合上下文贬义/无奈色彩，划线部分在教材订正译文中译为（　）。",
        "o": ["精力充沛地思考", "积极向上地思考", "拼命思考（忙碌不休的工作）", "充满活力地回忆"],
        "a": ["C"], "pg": 12,
        "ans": "出自 Unit 1 译例 10。energetically 通常偏褒义，但与 too 连用且与 giving me pleasure 对照时已失去褒义，教材订正译为“促使我拼命思考忙碌不休的工作”。",
        "key": "too energetically 在对照语境中转中性/贬义 → 拼命思考"
    },
    # === Unit 2 分清主从 ===
    {
        "id": "eng-s12", "ch": 1, "chCode": "Unit 2", "origType": "课内理论", "t": "单选题", "n": 12,
        "q": "教材第二单元指出，在英汉句式重心安排上，英语的句式重心多在（　），而汉语的句式重心多在（　）。",
        "o": ["句末；句首", "主句（或在句首、或在句末）；句末", "从句；主语", "定语；状语"],
        "a": ["B"], "pg": 25,
        "ans": "出自 Unit 2《抓表达方式》（正文 P25）：英语的句式重心多在主句，或在句首，或在句末；而汉语的句式重心多在句末，习惯按时间或因果一层层交代清楚，最后亮出结论。",
        "key": "英语重心在主句（首/末），汉语重心多在句末"
    },
    {
        "id": "eng-s13", "ch": 1, "chCode": "Unit 2", "origType": "课内语境", "t": "单选题", "n": 13,
        "q": "The saga of the White Star Liner Titanic, which struck an iceberg and sank on its ==maiden voyage== in 1912...\n下列对划线短语最恰当的翻译是（　）。",
        "o": ["少女的旅行", "处女航（首航）", "女仆之旅", "最后一次航行"],
        "a": ["B"], "pg": 22,
        "ans": "出自 Unit 2 译例 1（正文 P22）。maiden voyage 是船舶/航空专用搭配，意为“处女航 / 首航”。",
        "key": "maiden voyage = 处女航"
    },
    {
        "id": "eng-s14", "ch": 1, "chCode": "Unit 2", "origType": "课内语境", "t": "单选题", "n": 14,
        "q": "Interest in historical methods has arisen ==less through== external doubts ==and more from== internal quarrels among historians themselves.\n根据教材 Unit 2，划线关联结构的地道汉译方式是（　）。",
        "o": ["既不通过……也更多来自……", "主要是由（后者）引起，其次是因为（前者） / 与其说是因为……不如说是因为……", "只通过前者而非后者", "少于外部而大于内部"],
        "a": ["B"], "pg": 25,
        "ans": "出自 Unit 2 译例 7（1999 考研真题）。less through... and more from... 可灵活译作“与其说是因为……不如说是因为……”或“主要是由于……，其次是由于……”。",
        "key": "less... and more... → 与其说……不如说…… / 主要是……其次是……"
    },
    {
        "id": "eng-s15", "ch": 1, "chCode": "Unit 2", "origType": "课内语境", "t": "单选题", "n": 15,
        "q": "Historians, especially those so blinded by their research interests that they have been accused of “tunnel method,” frequently ==fall victim to== the “technicist fallacy.”\n划线短语最恰当的译文是（　）。",
        "o": ["摔倒在受害者面前", "成为……的牺牲品", "向谬误投降", "遭到技术攻击"],
        "a": ["B"], "pg": 23,
        "ans": "出自 Unit 2 译例 3（1999 考研真题）。fall victim to 固定意为“成为……的牺牲品 / 深受……之害”。",
        "key": "fall victim to = 成为……的牺牲品"
    },
    {
        "id": "eng-s16", "ch": 1, "chCode": "Unit 2", "origType": "课内语境", "t": "单选题", "n": 16,
        "q": "The 500 scientists and engineers packed into the control room kept their eyes ==riveted on== a bank of computer monitors.\n划线短语最恰当的翻译是（　）。",
        "o": ["用铆钉钉在……上", "全神贯注于 / 把目光紧紧聚集到……上", "匆匆扫过", "反射在……上"],
        "a": ["B"], "pg": 24,
        "ans": "出自 Unit 2 译例 4。keep one's eyes riveted on 形象表达“把目光紧紧聚集/锁定在……上”。",
        "key": "eyes riveted on = 目光紧紧聚焦于"
    },
    # === Unit 3 选词用字：三个依据 ===
    {
        "id": "eng-s17", "ch": 2, "chCode": "Unit 3", "origType": "课内理论", "t": "单选题", "n": 17,
        "q": "根据教材第三单元，英汉词字对应关系中最普遍的是（　）。",
        "o": ["完全对应", "部分对应", "无对应词", "音译对应"],
        "a": ["B"], "pg": 35,
        "ans": "出自 Unit 3（正文 P35）。英汉词字对应分三种：完全对应（多见专有名词与技术词）、部分对应（最为普遍，如 book）、无对应词（较少，需解释或音译）。",
        "key": "部分对应最普遍"
    },
    {
        "id": "eng-s18", "ch": 2, "chCode": "Unit 3", "origType": "课内理论", "t": "单选题", "n": 18,
        "q": "教材第三单元指出，确定英语词义的“三个依据”不包括下列哪一项？（　）",
        "o": ["依据构词法确定词义", "依据上下文语境或词语搭配确定词义", "依据不同学科或专业类型确定词义", "一律以词典第一条释义为准"],
        "a": ["D"], "pg": 35,
        "ans": "Unit 3 明确给出确定词义的三个依据：1. 构词法；2. 上下文语境或词语搭配；3. 不同学科或专业类型。机械套用词典第一义项正是翻译大忌。",
        "key": "选词三依据：构词法 + 语境搭配 + 学科专业"
    },
    {
        "id": "eng-s19", "ch": 2, "chCode": "Unit 3", "origType": "课内语境", "t": "单选题", "n": 19,
        "q": "在下列含 book 的短语中，==to cook the books== 的准确汉译是（　）。",
        "o": ["烧书", "做菜谱", "做假账", "装订图书"],
        "a": ["C"], "pg": 35,
        "ans": "出自 Unit 3（正文 P35）部分对应例词：a book of matches（一盒火柴）、a book-keeper（簿记员）、to cook the books（做假账）。",
        "key": "cook the books = 做假账"
    },
    {
        "id": "eng-s20", "ch": 2, "chCode": "Unit 3", "origType": "课内语境", "t": "单选题", "n": 20,
        "q": "A transistor has three electrodes, the emitter, the ==base== and the collector.\n依据电子学科专业术语，划线词 base 应译为（　）。",
        "o": ["底座", "碱", "基极", "底边"],
        "a": ["C"], "pg": 38,
        "ans": "出自 Unit 3（正文 P38）学科选词例句：base 在机械中译“底座”，化学中译“碱”，电子中译“基极”，数学三角形中译“底边”，军事中译“基地”，棒球中译“垒”。",
        "key": "base 电子=基极；化学=碱；机械=底座；数学=底边"
    },
    {
        "id": "eng-s21", "ch": 2, "chCode": "Unit 3", "origType": "课内语境", "t": "单选题", "n": 21,
        "q": "As we all know, a ==base== reacts with an acid to form a salt.\n依据化学学科语境，划线词 base 应译为（　）。",
        "o": ["基础", "碱", "基极", "基地"],
        "a": ["B"], "pg": 38,
        "ans": "出自 Unit 3（正文 P38）：化学语境中 acid（酸）与 base（碱）反应生成 salt（盐）。",
        "key": "化学语境：base = 碱"
    },
    {
        "id": "eng-s22", "ch": 2, "chCode": "Unit 3", "origType": "课内语境", "t": "单选题", "n": 22,
        "q": "Thus, the anthropological concept of “culture,” like the concept of ==“set”== in mathematics, is an abstract concept...\n依据数学学科语境，划线词 set 应译为（　）。",
        "o": ["一套", "布景", "集（集合）", "规定"],
        "a": ["C"], "pg": 38,
        "ans": "出自 Unit 3 重点译例（2003 考研真题，亦为 Unit 5 热身结尾句）。在数学领域，set 为专业术语“集（集合）”。",
        "key": "数学术语：set = 集"
    },
    {
        "id": "eng-s23", "ch": 2, "chCode": "Unit 3", "origType": "课内语境", "t": "单选题", "n": 23,
        "q": "The butter will ==run== if you put it near the fire.\n根据上下文搭配，划线词 run 最恰当的翻译是（　）。",
        "o": ["奔跑", "运转", "融化", "竞选"],
        "a": ["C"], "pg": 37,
        "ans": "出自 Unit 3（正文 P37）run 的 15 种语境译例之⑫：黄油靠近火会“融化”（run）。同类高频例句还有 The river has run dry（干涸）、The insurance runs for another month（有效）。",
        "key": "butter + run = 融化；river + run dry = 干涸"
    },
    {
        "id": "eng-s24", "ch": 2, "chCode": "Unit 3", "origType": "课内语境", "t": "单选题", "n": 24,
        "q": "The coal industry is being ==run down==.\n根据教材 Unit 3 原例，划线短语最恰当的译文是（　）。",
        "o": ["向下奔跑", "逐步停产 / 缩减规模", "被汽车撞倒", "沿河延伸"],
        "a": ["B"], "pg": 37,
        "ans": "出自 Unit 3（正文 P37）run 译例最后一条：“煤矿工业正逐步停产。”",
        "key": "industry be run down = 逐步停产/缩减"
    },
    {
        "id": "eng-s25", "ch": 2, "chCode": "Unit 3", "origType": "课内语境", "t": "单选题", "n": 25,
        "q": "在计算机科学专业语境中，英语单词 ==cell== 通常应译为（　）。",
        "o": ["细胞", "电池", "基本存储单元", "单人牢房"],
        "a": ["C"], "pg": 37,
        "ans": "出自 Unit 3（正文 P37）：cell 在生物学中称“细胞”，电学中称“电池/电解槽”，计算机科学中称“基本存储单元”，植物学中称“子房室/花粉囊”。",
        "key": "cell：生物=细胞，电学=电池，计算机=基本存储单元"
    },
    # === Unit 4 直译意译与音译 ===
    {
        "id": "eng-s26", "ch": 3, "chCode": "Unit 4", "origType": "课内语境", "t": "单选题", "n": 26,
        "q": "教材第四单元将“white wine”译成“白酒”、将“restroom”译成“休息室”归类为（　）。",
        "o": ["忠实的直译", "灵活的意译", "荒唐的误译（死译）", "恰当的音译"],
        "a": ["C"], "pg": 47,
        "ans": "出自 Unit 4（正文 P47）：white wine 是“白葡萄酒”，restroom 是“洗手间/公用厕所”，译成“白酒”“休息室”属于典型的误译而非直译。",
        "key": "white wine=白葡萄酒，restroom=洗手间；错译不是直译"
    },
    {
        "id": "eng-s27", "ch": 3, "chCode": "Unit 4", "origType": "课内语境", "t": "单选题", "n": 27,
        "q": "==Do you see any green in my eye?==\n根据教材第四单元意译例 6，此句最恰当的汉译是（　）。",
        "o": ["你看见我眼睛里有绿色吗？", "你以为我是好欺骗的吗？", "你妒忌我吗？", "我看起来像生病了吗？"],
        "a": ["B"], "pg": 48,
        "ans": "出自 Unit 4 意译例 6（正文 P48）。green 在此隐喻“幼稚、没经验、好糊弄”，整句意译为“你以为我是好欺骗的吗？”。",
        "key": "green in one's eye → 好欺骗的/幼稚的"
    },
    {
        "id": "eng-s28", "ch": 3, "chCode": "Unit 4", "origType": "课内语境", "t": "单选题", "n": 28,
        "q": "关于 ==Kill two birds with one stone.== 的三种译法，下列对应关系正确的是（　）。",
        "o": ["“一石二鸟”是意译，“一举两得”是直译", "“一石二鸟”是直译，“一箭双雕”“一举两得”是意译", "三者全都是直译", "“一箭双雕”保留了原文字面形象属于直译"],
        "a": ["B"], "pg": 48,
        "ans": "出自 Unit 4（正文 P48–49）：译作“一石二鸟”保留了 stone 与 birds 形象，属于直译；换成“一箭双雕”或抛开形象译作“一举两得”，则属于意译。",
        "key": "一石二鸟=直译；一箭双雕/一举两得=意译"
    },
    {
        "id": "eng-s29", "ch": 3, "chCode": "Unit 4", "origType": "课内语境", "t": "单选题", "n": 29,
        "q": "对于英语短语 ==lying on one's back==，教材第四单元认为最恰当、不死译也不胡译的译法是（　）。",
        "o": ["躺在背上", "袒腹高卧", "仰卧", "俯卧"],
        "a": ["C"], "pg": 51,
        "ans": "出自 Unit 4（正文 P51）：译作“躺在背上”是不近情理的死译，译作“袒腹高卧”是无中生有的胡译，译为“仰卧”分寸恰当。",
        "key": "lying on one's back → 仰卧（不死译、不胡译）"
    },
    {
        "id": "eng-s30", "ch": 3, "chCode": "Unit 4", "origType": "课内语境", "t": "单选题", "n": 30,
        "q": "教材第四单元在探讨“直译、意译与文体”时指出，文献类和新闻报道的翻译多采用（　），而诗歌散文、戏剧小说等以情动人的作品应多采用（　）。",
        "o": ["意译；直译", "直译；意译", "音译；直译", "意译；音译"],
        "a": ["B"], "pg": 52,
        "ans": "出自 Unit 4 思考与练习《直译、意译与音译》（正文 P52）：文献与新闻重准确性，多用直译；文学艺术作品重再现意境情趣，多用意译。",
        "key": "文献新闻多直译，诗歌小说多意译"
    },
    {
        "id": "eng-s31", "ch": 3, "chCode": "Unit 4", "origType": "课内语境", "t": "单选题", "n": 31,
        "q": "英文标语 ==Wet paint== 在公共场所最符合汉语习惯的意译是（　）。",
        "o": ["湿油漆", "潮湿的颜料", "油漆未干（当心别碰）", "请刷油漆"],
        "a": ["C"], "pg": 48,
        "ans": "出自 Unit 4（正文 P48）：直译“湿油漆”不符合汉语习惯，意译为“油漆未干”或“当心别碰”才能达到交际目的。",
        "key": "Wet paint → 油漆未干"
    },
    # === Unit 5 词类转换 ===
    {
        "id": "eng-s32", "ch": 4, "chCode": "Unit 5", "origType": "课内理论", "t": "单选题", "n": 32,
        "q": "教材第五单元指出，汉语是一种（　）显著的语言，因此英译汉的词类转换最重要的一项就是将英语的各种词类转换成汉语的该词类。",
        "o": ["名词", "动词", "形容词", "介词"],
        "a": ["B"], "pg": 62,
        "ans": "出自 Unit 5（正文 P62）：汉语是动词显著的语言（如“你叫我来给你干活”八字三动词），因此英译汉最常见、最重要的是将英语各类词性转换为汉语动词。",
        "key": "汉语动词显著 → 英译汉最常见“转译为动词”"
    },
    {
        "id": "eng-s33", "ch": 4, "chCode": "Unit 5", "origType": "课内语境", "t": "单选题", "n": 33,
        "q": "This watch never ==varies== more than a second in a month.\n在教材 Unit 5 中，动词 varies 通过词类转换译为名词（　）。",
        "o": ["变化", "误差", "速度", "摆动"],
        "a": ["B"], "pg": 62,
        "ans": "出自 Unit 5 例 8（正文 P62）：动词 vary 转换为名词“误差”，整句译为“这块表一个月的误差从不超过一秒”。",
        "key": "watch varies → 动词转名词“误差”"
    },
    {
        "id": "eng-s34", "ch": 4, "chCode": "Unit 5", "origType": "课内语境", "t": "单选题", "n": 34,
        "q": "The new contract would be ==good== for ten years.\n在教材 Unit 5 例 17 中，形容词 good 转换为名词，最恰当的译文是（　）。",
        "o": ["善良", "好评", "有效期", "好处"],
        "a": ["C"], "pg": 63,
        "ans": "出自 Unit 5 例 17（正文 P63）：“新的合同有效期为 10 年。”形容词 good 转换为名词“有效期”。",
        "key": "be good for ten years → 有效期为十年"
    },
    {
        "id": "eng-s35", "ch": 4, "chCode": "Unit 5", "origType": "课内语境", "t": "单选题", "n": 35,
        "q": "When the switch is ==off==, the circuit is open and electricity doesn't go through.\n翻译该句时，副词 off 转换为动词（　）。",
        "o": ["离开", "断开", "关闭声音", "脱落"],
        "a": ["B"], "pg": 63,
        "ans": "出自 Unit 5 例 14（正文 P63）：副词 off 转换为动词“断开”，整句译为“当开关断开时，电路就形成开路，电流不能通过”。",
        "key": "switch is off → 副词 off 转动词“断开”"
    },
    {
        "id": "eng-s36", "ch": 4, "chCode": "Unit 5", "origType": "课内语境", "t": "单选题", "n": 36,
        "q": "Below 4℃, water is in ==continuous== expansion instead of continuous contraction.\n在教材 Unit 5 例 23 中，形容词 continuous 转换为副词（　）。",
        "o": ["连续的", "不断地", "持久地", "缓慢地"],
        "a": ["B"], "pg": 64,
        "ans": "出自 Unit 5 例 23（正文 P64）：因名词 expansion/contraction 转为动词“膨胀/收缩”，前面的形容词 continuous 相应转为副词“不断地”。",
        "key": "名词转动词后，修饰它的形容词相应转副词"
    },
    {
        "id": "eng-s37", "ch": 4, "chCode": "Unit 5", "origType": "课内语境", "t": "单选题", "n": 37,
        "q": "The specific resistance of iron is not so small as ==that== of copper.\n在教材 Unit 5 例 19 中，代词 that 应转换为名词（　）。",
        "o": ["那个", "铜的电阻系数", "铁的电阻", "电流"],
        "a": ["B"], "pg": 64,
        "ans": "出自 Unit 5 例 19（正文 P64）：英语用 that 避免重复，汉语习惯还原具体名词：“铁的电阻系数不如铜的电阻系数那样小。”",
        "key": "比较句代词 that → 还原为前面名词"
    },
    # === Unit 10 肯定否定 ===
    {
        "id": "eng-s38", "ch": 5, "chCode": "Unit 10", "origType": "课内语境", "t": "单选题", "n": 38,
        "q": "Scientists jumped to the rescue with some distinctly ==shaky== evidence to the effect that insects would eat us up if birds failed to control them.\n运用正说反译，划线词 shaky 最恰当的译法是（　）。",
        "o": ["摇晃的", "站不住脚的", "发抖的", "松动的"],
        "a": ["B"], "pg": 127,
        "ans": "出自 Unit 10 例 2（正文 P127）：将肯定形式的形容词 shaky（摇晃的）正说反译为“站不住脚的”。",
        "key": "shaky evidence → 站不住脚的证据（正说反译）"
    },
    {
        "id": "eng-s39", "ch": 5, "chCode": "Unit 10", "origType": "课内语境", "t": "单选题", "n": 39,
        "q": "It was ==beyond his power== to sign such a contract.\n下列对划线短语最恰当的译文（正说反译）是（　）。",
        "o": ["超越了他的力量", "他无权（签订这种合同）", "在他的权力之外非常强大", "超出电力负荷"],
        "a": ["B"], "pg": 129,
        "ans": "出自 Unit 10 例 12（正文 P129）：介词 beyond 表含蓄否定，整句正说反译为“他无权签订这种合同”。",
        "key": "beyond one's power → 无权 / 力所不及"
    },
    {
        "id": "eng-s40", "ch": 5, "chCode": "Unit 10", "origType": "课内语境", "t": "单选题", "n": 40,
        "q": "==The engine didn't stop because the fuel was finished.==\n避开“否定的陷阱”，此句最准确的汉译是（　）。",
        "o": ["因为燃料耗尽，所以引擎没有停下来。", "引擎并不是因为燃料耗尽而停止运转。", "引擎停下来了，但燃料没有用完，因此不是引擎的问题。", "燃料耗尽前引擎无法停止。"],
        "a": ["B"], "pg": 131,
        "ans": "出自 Unit 10 否定陷阱例 41（正文 P131）：not...because 为“否定转移”，否定的是后面的原因而非主句动作，即“引擎停了，但不是因为燃料耗尽”。",
        "key": "not...because = 并非因为……而……（否定转移）"
    },
    {
        "id": "eng-s41", "ch": 5, "chCode": "Unit 10", "origType": "课内语境", "t": "单选题", "n": 41,
        "q": "==Both the instruments are not precision ones.==\n避开“否定的陷阱”，此句最准确的汉译是（　）。",
        "o": ["这两件东西都不是精密仪器。", "这两件东西不都是精密仪器。", "这两件东西都是精密仪器。", "这两件精密仪器都坏了。"],
        "a": ["B"], "pg": 132,
        "ans": "出自 Unit 10 否定陷阱例 53（正文 P132）：both...not 是部分否定，意为“并非两者都……”，不要与 neither of（两者都不）混淆。",
        "key": "both...not = 并非两者都；neither = 两者都不"
    },
    {
        "id": "eng-s42", "ch": 5, "chCode": "Unit 10", "origType": "课内语境", "t": "单选题", "n": 42,
        "q": "==All that glitters is not gold.==\n此句属于英语中的部分否定结构，最准确的汉译是（　）。",
        "o": ["所有发光的东西都不是金子。", "发光的不一定都是金子。", "金子全都不会发光。", "凡是发光的都是金子。"],
        "a": ["B"], "pg": 132,
        "ans": "出自 Unit 10 否定陷阱例 47（正文 P132）：all/every...not 表部分否定“并非都……”，不能译成全盘否定的“都不是”。",
        "key": "all...not = 并非都……（部分否定）"
    },
    {
        "id": "eng-s43", "ch": 5, "chCode": "Unit 10", "origType": "课内语境", "t": "单选题", "n": 43,
        "q": "==You cannot be too careful in proofreading.==\n此句最恰当的汉译是（　）。",
        "o": ["校对时你不能太小心。", "校对时越仔细越好（怎么小心也不过分）。", "校对时不必过分仔细。", "你无法认真校对。"],
        "a": ["B"], "pg": 132,
        "ans": "出自 Unit 10 例 45（正文 P132）：cannot...too... 看似否定，实为强烈肯定语气，意为“怎么……也不过分 / 越……越好”。",
        "key": "cannot...too = 越……越好 / 怎么……也不过分"
    },
    {
        "id": "eng-s44", "ch": 5, "chCode": "Unit 10", "origType": "课内语境", "t": "单选题", "n": 44,
        "q": "The criminal is still ==at large==.\n根据教材 Unit 10 例 32，划线短语最恰当的译法是（　）。",
        "o": ["体型庞大", "逍遥法外（尚未捉拿归案）", "在大型监狱里", "总体而言"],
        "a": ["B"], "pg": 130,
        "ans": "出自 Unit 10 例 32（正文 P130）：肯否皆可译例——“罪犯仍逍遥法外（罪犯还未捉拿归案）”。",
        "key": "criminal at large = 逍遥法外"
    },
    # === Unit 11 语态转换 ===
    {
        "id": "eng-s45", "ch": 6, "chCode": "Unit 11", "origType": "课内语境", "t": "单选题", "n": 45,
        "q": "Most trees ==are denuded of== leaves in winter.\n根据教材 Unit 11 意译替代例 27，此句最符合汉语习惯的译文是（　）。",
        "o": ["大多数树木冬天被剥光了叶子。", "大多数树木冬天要落叶。", "大多数树木冬天被裸露叶子。", "冬天的叶子剥夺了大多数树木。"],
        "a": ["B"], "pg": 144,
        "ans": "出自 Unit 11 例 27（正文 P144）：英语被动语态用汉语其他手段（意译）替代，“大多数树木冬天要落叶”，自然流畅。",
        "key": "be denuded of leaves → 落叶（被动用意译代替）"
    },
    {
        "id": "eng-s46", "ch": 6, "chCode": "Unit 11", "origType": "课内语境", "t": "单选题", "n": 46,
        "q": "He ==has been wedded to== translation.\n根据教材 Unit 11 例 31，此句最传神的汉译是（　）。",
        "o": ["他被迫嫁给了翻译。", "他与翻译结下不解之缘。", "他结了婚后才做翻译。", "他的婚礼需要翻译。"],
        "a": ["B"], "pg": 144,
        "ans": "出自 Unit 11 例 31（正文 P144）：be wedded to 本义与“结婚”有关，在此引申意译为“与翻译结下不解之缘”。",
        "key": "be wedded to = 结下不解之缘 / 致力于"
    },
    {
        "id": "eng-s47", "ch": 6, "chCode": "Unit 11", "origType": "课内语境", "t": "单选题", "n": 47,
        "q": "She ==was delivered of== a boy.\n根据教材 Unit 11 例 29，此句正确的汉译是（　）。",
        "o": ["她被一个男孩送来了。", "她生了一个男孩。", "她把一个男孩递了出去。", "她从男孩手中获救。"],
        "a": ["B"], "pg": 144,
        "ans": "出自 Unit 11 例 29（正文 P144）：deliver 有“接生”义，be delivered of a boy 习惯意译为主动句“她生了一个男孩”。",
        "key": "be delivered of a child = 生了孩子"
    },
    {
        "id": "eng-s48", "ch": 6, "chCode": "Unit 11", "origType": "课内语境", "t": "单选题", "n": 48,
        "q": "Attention has been paid to the new measures to prevent corrosion.\n教材 Unit 11 例 18 将该被动句译为“已经注意到采取防腐新措施”，采用的是哪种语态转换方法？（　）",
        "o": ["保留被动语态", "转为汉语的无主句", "用“把”字结构", "宾语转换为主语"],
        "a": ["B"], "pg": 143,
        "ans": "出自 Unit 11 例 18（正文 P143）：汉语无须硬加主语，译作“已经注意到采取防腐新措施”，属于将英语被动语态转为汉语无主句。",
        "key": "“已经注意到…… / 必须立即……” = 汉语无主句"
    },
    # === Unit 12 名词从句 ===
    {
        "id": "eng-s49", "ch": 7, "chCode": "Unit 12", "origType": "课内语境", "t": "单选题", "n": 49,
        "q": "This is ==where the shoe pinches==.\n根据教材 Unit 12 表语从句例 15，此句最恰当的汉译是（　）。",
        "o": ["这就是鞋子夹脚的地方。", "这就是问题的症结所在了。", "这就是买鞋的地方。", "鞋子从这里开始破损。"],
        "a": ["B"], "pg": 155,
        "ans": "出自 Unit 12 例 15（正文 P155）：英语习语 where the shoe pinches 喻指“症结/痛处所在”，全句译为“这就是问题的症结所在了”。",
        "key": "where the shoe pinches = 问题的症结所在"
    },
    {
        "id": "eng-s50", "ch": 7, "chCode": "Unit 12", "origType": "课内理论", "t": "单选题", "n": 50,
        "q": "根据教材第十二单元，翻译以下哪类名词性从句时，汉译语序往往需要颠倒？（　）",
        "o": ["由 what / whoever 引导的主语从句", "以 it 为形式主语或形式宾语的主语/宾语从句", "一般表语从句", "所有宾语从句"],
        "a": ["B"], "pg": 154,
        "ans": "出自 Unit 12（正文 P154）：what/whatever/whoever 引导的主语从句多保持原序；而以 it 为形式主语/形式宾语的句子（如 It seemed inconceivable that...），汉译时通常把真正主语/宾语提前，语序颠倒。",
        "key": "形式主语/宾语 it → 汉译语序常颠倒"
    },
    # === Unit 13 定语从句 ===
    {
        "id": "eng-s51", "ch": 8, "chCode": "Unit 13", "origType": "课内理论", "t": "单选题", "n": 51,
        "q": "教材第十三单元指出，从语言结构上看，英语的定语从句呈（　）状，而汉语的定语习惯置于被修饰词之前，呈（　）状。",
        "o": ["左开放；右封闭", "右开放；左封闭", "左封闭；右开放", "双开放；双封闭"],
        "a": ["B"], "pg": 165,
        "ans": "出自 Unit 13（正文 P165–166）：英语定语从句可向右无限扩展，呈“右开放状”；汉语定语置于中心词左边且不能随意堆叠扩展，呈“左封闭状”。",
        "key": "英语定语=右开放，汉语定语=左封闭"
    },
    {
        "id": "eng-s52", "ch": 8, "chCode": "Unit 13", "origType": "课内语境", "t": "单选题", "n": 52,
        "q": "The scientist, ==who was dog-tired==, went on with the experiment.\n教材第十三单元将此定语从句译为“那位科学家虽已筋疲力尽，但还是继续进行实验”，体现了定语从句兼有哪种状语功能？（　）",
        "o": ["原因状语", "结果状语", "让步状语", "目的状语"],
        "a": ["C"], "pg": 169,
        "ans": "出自 Unit 13 例 37（正文 P169）：dog-tired（筋疲力尽）与 went on with the experiment（继续实验）构成明显转折让步关系，故转化为汉语让步句“虽已……，但还是……”。",
        "key": "虽已筋疲力尽，但仍继续 → 让步状语"
    },
    {
        "id": "eng-s53", "ch": 8, "chCode": "Unit 13", "origType": "课内语境", "t": "单选题", "n": 53,
        "q": "A solid fuel, like coal or wood, can only burn at the surface, ==where it comes into contact with the air==.\n该定语从句在教材第十三单元中被译为“因为表面接触空气”，说明它兼有（　）功能。",
        "o": ["目的状语", "条件状语", "原因状语", "让步状语"],
        "a": ["C"], "pg": 168,
        "ans": "出自 Unit 13 例 30（正文 P168）：表面接触空气是只能在表面燃烧的原因，因此用“因为……”显化因果逻辑。",
        "key": "where 引导定语从句隐含原因 → 译“因为……”"
    },
    {
        "id": "eng-s54", "ch": 8, "chCode": "Unit 13", "origType": "课内语境", "t": "单选题", "n": 54,
        "q": "We have to oil the moving parts of the machine, ==the friction of which may be greatly reduced==.\n教材第十三单元将该从句译为“以使摩擦大大减少”，体现了定语从句兼有（　）功能。",
        "o": ["目的状语", "让步状语", "原因状语", "时间状语"],
        "a": ["A"], "pg": 170,
        "ans": "出自 Unit 13 例 44（正文 P170）：给运动部件加润滑油是为了减少摩擦，故用“以使……”译为目的分句。",
        "key": "以使/以便…… → 目的状语"
    },
    # === Unit 14 状语从句 ===
    {
        "id": "eng-s55", "ch": 9, "chCode": "Unit 14", "origType": "课内语境", "t": "单选题", "n": 55,
        "q": "A body at rest will not move ==till== a force is exerted on it.\n教材第十四单元将此时间状语从句译为“若无外力的作用，静止的物体则不会移动”，这是将其转化为汉语的（　）。",
        "o": ["并列句", "条件句", "让步句", "目的句"],
        "a": ["B"], "pg": 180,
        "ans": "出自 Unit 14 例 13（正文 P180）：not...till/until 在很多科学表述中隐含条件关系，可译为汉语条件句“若无……则不会……”。",
        "key": "not...till/until → 可转译汉语条件句"
    },
    {
        "id": "eng-s56", "ch": 9, "chCode": "Unit 14", "origType": "课内语境", "t": "单选题", "n": 56,
        "q": "The materials are excellent for use ==where== the value of the workpieces is not high.\n根据教材 Unit 14 例 16，该地点状语从句最恰当的汉译处理是（　）。",
        "o": ["在工件价值不高的地点", "如果零件价值不高（转译为条件句）", "因为零件价值不高", "虽然零件价值不高"],
        "a": ["B"], "pg": 180,
        "ans": "出自 Unit 14 例 16（正文 P180）：地点状语从句有时可译作汉语条件句——“如果零件价值不高，使用这些材料是最好不过的了。”",
        "key": "地点状语从句 where → 有时可转译条件句“如果/只要”"
    },
    {
        "id": "eng-s57", "ch": 9, "chCode": "Unit 14", "origType": "课内语境", "t": "单选题", "n": 57,
        "q": "Steel parts are usually covered with grease ==for fear that== they should rust.\n下列对划线连词短语最恰当的翻译是（　）。",
        "o": ["因为害怕", "以防（以免）", "尽管担心", "只要"],
        "a": ["B"], "pg": 182,
        "ans": "出自 Unit 14 目的状语从句例 37（正文 P182）：“钢制零件通常涂上润滑脂，以防生锈。”",
        "key": "for fear that = 以防 / 以免（目的状语）"
    },
    # === Unit 15 科技翻译 ===
    {
        "id": "eng-s58", "ch": 10, "chCode": "Unit 15", "origType": "课内语境", "t": "单选题", "n": 58,
        "q": "在科技英语复合词中，==doghouse== 作为特殊专业术语应译为（　）。",
        "o": ["狗窝", "靶心", "高频高压电源屏蔽罩", "小型机房"],
        "a": ["C"], "pg": 193,
        "ans": "出自 Unit 15（正文 P193）复合技术词例外提醒：bull's eye（靶心）、cat-and-mouse（航向与指挥的）、doghouse（高频高压电源屏蔽罩），切忌望文生义！",
        "key": "科技复合词例外：doghouse=高频高压电源屏蔽罩，bull's eye=靶心"
    },
    {
        "id": "eng-s59", "ch": 10, "chCode": "Unit 15", "origType": "课内理论", "t": "单选题", "n": 59,
        "q": "教材第十五单元指出，smog（smoke+fog）、telex（teleprinter+exchange）、motel（motorist's+hotel）这类采用“掐头去尾”方式构成的技术词语属于（　）。",
        "o": ["缀合法", "缩合法", "首字母缩略法", "专有名词法"],
        "a": ["B"], "pg": 193,
        "ans": "出自 Unit 15（正文 P193–194）：掐掉后词之头、去掉前词之尾合并而成的新词称为“缩合法”（blending）。",
        "key": "掐头去尾 = 缩合法（smog, telex, motel, medicare）"
    },
    {
        "id": "eng-s60", "ch": 10, "chCode": "Unit 15", "origType": "课内语境", "t": "单选题", "n": 60,
        "q": "It ==was understood== that atoms were the smallest elements. It is known now that atoms are further divided into nuclei and electrons...\n根据教材 Unit 15 科技英语时态特点，划线部分汉译时应补充时间状语译为（　）。",
        "o": ["已经理解", "以前人们认为", "刚刚了解到", "将来会懂得"],
        "a": ["B"], "pg": 197,
        "ans": "出自 Unit 15 例 13（正文 P197）：科技英语中过去时常用来区分不同时间顺序，汉译时应补充“以前 / 原来”等时间状语，即“以前人们认为原子是最小的结构单元，现在才知道……”。",
        "key": "科技英语过去时表先后对比 → 汉译补“以前/原来”"
    },
]

JUDGE_QS = [
    # === 课堂随机原例题（判断题 #3, #4, #5）===
    {
        "id": "eng-j1", "ch": 0, "chCode": "Unit 1", "origType": "课堂原例", "t": "判断题", "n": 1,
        "ex": "课堂期末随机例题 #3", "pg": 11,
        "q": "所谓语境，顾名思义，也就是产生语言活动的环境，包括时间、空间、语言交际参与者及语言活动的目的等，反映在文字材料中亦称上下文。",
        "o": [], "a": ["对"],
        "ans": "正确。该句一字不差出自教材第一单元正文 P11《（三）忠实通顺与上下文语境》原话。",
        "key": "语境 = 语言活动环境，文字材料中称上下文"
    },
    {
        "id": "eng-j2", "ch": 4, "chCode": "Unit 5", "origType": "课堂原例", "t": "判断题", "n": 2,
        "ex": "课堂期末随机例题 #4", "pg": 63,
        "q": "“I am suspicious of that woman – I think she may have stolen something from our shop.” 翻译该句时，形容词 suspicious 转换成动词“怀疑”。",
        "o": [], "a": ["对"],
        "ans": "正确。出自教材第五单元例 13（正文 P63）：“我很怀疑那位妇女，我想她可能偷了我们商店的东西。（形容词 suspicious 转换为动词‘怀疑’）。”",
        "key": "suspicious（形）→ 怀疑（动）"
    },
    {
        "id": "eng-j3", "ch": 3, "chCode": "Unit 4", "origType": "课堂原例", "t": "判断题", "n": 3,
        "ex": "课堂期末随机例题 #5", "pg": 49,
        "q": "“Every life has its roses and thorns.” 直译为：生活总是有苦有乐，甘苦参半。",
        "o": [], "a": ["错"],
        "ans": "错误！出自教材第四单元例 11（正文 P49）。“生活总是有苦有乐，甘苦参半”舍弃了玫瑰与荆棘的字面形象，属于【意译】而非直译；其【直译】应为“每个人的生活都既有玫瑰，又有荆棘”。",
        "key": "经典陷阱：意译被故意写成“直译”"
    },
    # === 课内各单元判断 ===
    {
        "id": "eng-j4", "ch": 0, "chCode": "Unit 1", "origType": "课内判断", "t": "判断题", "n": 4, "pg": 9,
        "q": "在翻译“In his autobiography, Darwin himself speaks of his intellectual power, with extraordinary modesty.”时，按照汉语表达习惯，应当先点出“达尔文”，再出现代词“他的”。",
        "o": [], "a": ["对"],
        "ans": "正确。教材 Unit 1 例 1 指出：英语中代词 his 为“预指”，指代后面的 Darwin；而汉语习惯先说人名再用代词，即“达尔文在他的自传中极其谦逊地谈到自己的智力状况”。",
        "key": "英语可预指，汉语先名后代"
    },
    {
        "id": "eng-j5", "ch": 0, "chCode": "Unit 1", "origType": "课内判断", "t": "判断题", "n": 5, "pg": 11,
        "q": "英语词义的褒贬像汉语一样截然分明，例如 ambition、pride、luxury 在任何语境下都只能译为贬义词。",
        "o": [], "a": ["错"],
        "ans": "错误。教材 Unit 1（正文 P11）明确指出：英语词义的褒贬不像汉语那样截然分明，同一个词常具褒贬两义，如 ambition（抱负/野心）、pride（自豪/骄傲）、luxury（舒适环境/奢侈豪华），需依语境判断。",
        "key": "英语词义褒贬常随语境而定"
    },
    {
        "id": "eng-j6", "ch": 0, "chCode": "Unit 1", "origType": "课内判断", "t": "判断题", "n": 6, "pg": 11,
        "q": "句子 “I'll finish the book next week.” 脱离上下文也能唯一确定 finish 必须译为“读完”。",
        "o": [], "a": ["错"],
        "ans": "错误。教材 Unit 1 例 5 指出：不知说话人 I 是读者、作者还是编辑时，finish 可能是“看完”“写完”或“审完”，必须依赖上下文语境才能确定。",
        "key": "没有语境就没有准确选词"
    },
    {
        "id": "eng-j7", "ch": 1, "chCode": "Unit 2", "origType": "课内判断", "t": "判断题", "n": 7, "pg": 22,
        "q": "汉语作为“意合”语言，其表达方式一般按时间顺序或逻辑顺序展开，如先发生的事先说、先因后果、先条件后结论。",
        "o": [], "a": ["对"],
        "ans": "正确。出自教材第二单元正文 P22 对汉语“意合”特征的原话概括。",
        "key": "汉语意合：先时后事、先因后果、先条件后结论"
    },
    {
        "id": "eng-j8", "ch": 1, "chCode": "Unit 2", "origType": "课内判断", "t": "判断题", "n": 8, "pg": 25,
        "q": "英语和汉语的句式重心完全一致，通常都习惯把最重要的结论放在句首开门见山。",
        "o": [], "a": ["错"],
        "ans": "错误。教材第二单元正文 P25 指出：英语的句式重心多在主句（或在句首、或在句末），而汉语的句式重心多在句末。",
        "key": "汉语重心多在句末"
    },
    {
        "id": "eng-j9", "ch": 2, "chCode": "Unit 3", "origType": "课内判断", "t": "判断题", "n": 9, "pg": 35,
        "q": "“teenager”和“阴（yin）”“阳（yang）”属于英汉词汇之间的“无对应词”，翻译时常采用解释、音译或音译加解释的方法。",
        "o": [], "a": ["对"],
        "ans": "正确。出自教材第三单元正文 P36 原例。",
        "key": "无对应词：解释 / 音译 / 音译+解释"
    },
    {
        "id": "eng-j10", "ch": 2, "chCode": "Unit 3", "origType": "课内判断", "t": "判断题", "n": 10, "pg": 36,
        "q": "句子 “Tension is building up.” 在不同上下文中可分别译作“形势紧张起来”“张力在增大”“电压在增加”“血压在增高”等。",
        "o": [], "a": ["对"],
        "ans": "正确。出自教材第三单元正文 P36–37 依据上下文确定词义的典型例句。",
        "key": "tension 随上下文多译"
    },
    {
        "id": "eng-j11", "ch": 3, "chCode": "Unit 4", "origType": "课内判断", "t": "判断题", "n": 11, "pg": 47,
        "q": "所谓“直译”（literal translation）就是严格按照字对字、词对词的方式机械翻译原文。",
        "o": [], "a": ["错"],
        "ans": "错误。教材第四单元正文 P47 明确强调：直译绝不能简单理解为字对字、词对词的死译，否则会闹出“How old are you = 怎么老是你”的笑话。",
        "key": "直译 ≠ 逐字死译"
    },
    {
        "id": "eng-j12", "ch": 3, "chCode": "Unit 4", "origType": "课内判断", "t": "判断题", "n": 12, "pg": 49,
        "q": "“Valuables left in full view can be an open invitation to theft.” 意译为“应妥善保管贵重物品，以防被盗”。",
        "o": [], "a": ["对"],
        "ans": "正确。出自教材第四单元例 10（正文 P49）：直译是“把贵重物品放在显眼处，等于是给小偷发请帖”；意译是“应妥善保管贵重物品，以防被盗”。",
        "key": "区分例 10 的直译（发请帖）与意译（妥善保管）"
    },
    {
        "id": "eng-j13", "ch": 3, "chCode": "Unit 4", "origType": "课内判断", "t": "判断题", "n": 13, "pg": 51,
        "q": "音译一经确定就永远固定不变，例如 democracy 和 science 至今在汉语中仍主要使用音译“德先生”“赛先生”。",
        "o": [], "a": ["错"],
        "ans": "错误。教材第四单元正文 P51 指出：“音译”可能会随时代变化而变化，如德先生/赛先生/水门汀已演变为“民主/科学/水泥”，而馒头/豆腐/功夫片反而逐渐流行音译 mantou/tofu/gongfu movies。",
        "key": "音译会随时代与文化影响力变化"
    },
    {
        "id": "eng-j14", "ch": 4, "chCode": "Unit 5", "origType": "课内判断", "t": "判断题", "n": 14, "pg": 63,
        "q": "翻译 “The sight and sound of our jet planes filled me with special longing.” 时，可将名词 sight 和 sound 转换为汉语动词“看到”和“听见”。",
        "o": [], "a": ["对"],
        "ans": "正确。出自教材第五单元例 11（正文 P63）：“看到我们的喷气式飞机，听见飞机轰鸣声，我感到心驰神往。”",
        "key": "sight and sound（名）→ 看到、听见（动）"
    },
    {
        "id": "eng-j15", "ch": 4, "chCode": "Unit 5", "origType": "课内判断", "t": "判断题", "n": 15, "pg": 64,
        "q": "在 “The baby doubled its weight in a year.” 译为“婴儿的体重一年中增加了一倍”时，原句主语 The baby 转换成了汉语中的定语“婴儿的”。",
        "o": [], "a": ["对"],
        "ans": "正确。出自教材第五单元句子成分转换例 29（正文 P64）。",
        "key": "主语转定语：The baby → 婴儿的（体重）"
    },
    {
        "id": "eng-j16", "ch": 4, "chCode": "Unit 5", "origType": "课内判断", "t": "判断题", "n": 16, "pg": 65,
        "q": "在 “Mathematics is well taught at that school.” 译为“那个学校的数学教得好”时，英语中的地点状语 at that school 转换成了汉语定语“那个学校的”。",
        "o": [], "a": ["对"],
        "ans": "正确。出自教材第五单元例 31（正文 P65）。",
        "key": "状语转定语：at that school → 那个学校的"
    },
    {
        "id": "eng-j17", "ch": 5, "chCode": "Unit 10", "origType": "课内判断", "t": "判断题", "n": 17, "pg": 127,
        "q": "英语中的否定形式可分为完全否定、半否定、部分否定以及带否定意义的词语四大类。",
        "o": [], "a": ["对"],
        "ans": "正确。出自教材第十单元正文 P127 开头分类。",
        "key": "英语四类否定：完全、半、部分、含否定意义词"
    },
    {
        "id": "eng-j18", "ch": 5, "chCode": "Unit 10", "origType": "课内判断", "t": "判断题", "n": 18, "pg": 130,
        "q": "翻译 “Don't lose time in posting this letter.” 为“赶快把这封信寄出去”，采用的是“正说反译”法。",
        "o": [], "a": ["错"],
        "ans": "错误！原文 Don't lose time 是英语【否定】形式，译成汉语【肯定】表达“赶快”，属于“反说正译”（英语否定→汉语肯定），而非正说反译。出自 Unit 10 例 23。",
        "key": "英否汉肯 = 反说正译；英肯汉否 = 正说反译"
    },
    {
        "id": "eng-j19", "ch": 5, "chCode": "Unit 10", "origType": "课内判断", "t": "判断题", "n": 19, "pg": 132,
        "q": "句子 “All graduates from the Foreign Languages Institute will not be appointed to do translation work.” 应译为“外语院校的毕业生全都不会被分配去做翻译工作”。",
        "o": [], "a": ["错"],
        "ans": "错误！出自教材第十单元例 50（正文 P132）。all...not 表部分否定，正确译文为“外语院校的毕业生并非人人被分配去做翻译工作”。",
        "key": "all...not 是部分否定“并非都”，不是“全都不”"
    },
    {
        "id": "eng-j20", "ch": 6, "chCode": "Unit 11", "origType": "课内判断", "t": "判断题", "n": 20, "pg": 141,
        "q": "在英译汉时，为了忠实原文，英语中的被动语态在任何情况下都必须译成汉语的“被”字句。",
        "o": [], "a": ["错"],
        "ans": "错误。教材第十一单元指出：汉语“被/遭/受/挨”常带不如意色彩，英译汉时应尽量将被动语态化为主动句、无主句或意译，仅在确需强调被动时保留。",
        "key": "被动多转主动/无主句，切忌逢 passive 必用“被”"
    },
    {
        "id": "eng-j21", "ch": 6, "chCode": "Unit 11", "origType": "课内判断", "t": "判断题", "n": 21, "pg": 142,
        "q": "将 “A new way of displaying time has been given by electronics.” 译作“电子技术提供了一种新的显示时间的方法”，采用了将原文介词宾语转换为汉语主语的主动译法。",
        "o": [], "a": ["对"],
        "ans": "正确。出自教材第十一单元例 10（正文 P142–143）。",
        "key": "by 后的施事宾语转为主语"
    },
    {
        "id": "eng-j22", "ch": 7, "chCode": "Unit 12", "origType": "课内判断", "t": "判断题", "n": 22, "pg": 153,
        "q": "英语名词性从句包括主语从句、宾语从句、表语从句和同位语从句四大类。",
        "o": [], "a": ["对"],
        "ans": "正确。出自教材第十二单元正文 P153。",
        "key": "名词性从句四大类：主、宾、表、同位语"
    },
    {
        "id": "eng-j23", "ch": 7, "chCode": "Unit 12", "origType": "课内判断", "t": "判断题", "n": 23, "pg": 155,
        "q": "翻译英语表语从句和由 what 引导的主语从句时，一般必须把整个句子的语序完全颠倒。",
        "o": [], "a": ["错"],
        "ans": "错误。教材第十二单元指出：what/whatever/whoever 引导的主语从句与一般表语从句多保持原语序顺译；往往需要颠倒语序的是以 it 为形式主语或形式宾语的从句。",
        "key": "what 主语从句/表语从句多顺译；it 形式主语/宾语才常颠倒"
    },
    {
        "id": "eng-j24", "ch": 8, "chCode": "Unit 13", "origType": "课内判断", "t": "判断题", "n": 24, "pg": 166,
        "q": "英语非限制性定语从句比限制性定语从句更频繁地使用分译法，常译成汉语的并列句、复合句或独立句。",
        "o": [], "a": ["对"],
        "ans": "正确。出自教材第十三单元正文 P166 原话。",
        "key": "非限制性定语从句多用分译法"
    },
    {
        "id": "eng-j25", "ch": 8, "chCode": "Unit 13", "origType": "课内判断", "t": "判断题", "n": 25, "pg": 168,
        "q": "将 “There is a man downstairs who wants to see you.” 译为“楼下有人找你”，打破了原文的定语结构，属于教材所说的“替换法”。",
        "o": [], "a": ["对"],
        "ans": "正确。出自教材第十三单元替换法例 24（正文 P168）。",
        "key": "There is...who... → 破除定语结构（替换法）"
    },
    {
        "id": "eng-j26", "ch": 9, "chCode": "Unit 14", "origType": "课内判断", "t": "判断题", "n": 26, "pg": 180,
        "q": "翻译 “I was about to speak when Mr. Smith cut in.” 为“我正想讲，史密斯先生就插嘴了”，是将时间状语从句译作了汉语的并列/平行结构。",
        "o": [], "a": ["对"],
        "ans": "正确。出自教材第十四单元例 11（正文 P180）。",
        "key": "be about to...when... → 正想……就……（并列结构）"
    },
    {
        "id": "eng-j27", "ch": 9, "chCode": "Unit 14", "origType": "课内判断", "t": "判断题", "n": 27, "pg": 182,
        "q": "英语目的状语从句在译成汉语时，只能放在主句之后，绝不能提前放在句首。",
        "o": [], "a": ["错"],
        "ans": "错误。教材第十四单元正文 P182 指出：目的状语从句可根据情况和语气放在句首（为了……），也可放在句末（以便……/以防……）。",
        "key": "目的状语从句可前置（为了）也可后置（以便）"
    },
    {
        "id": "eng-j28", "ch": 10, "chCode": "Unit 15", "origType": "课内判断", "t": "判断题", "n": 28, "pg": 195,
        "q": "科技英语广泛使用被动语态，主要目的是为了体现所表述内容的客观性；但在译成汉语时，最有效的方式往往是将其转换为汉语主动句或无主句。",
        "o": [], "a": ["对"],
        "ans": "正确。出自教材第十五单元正文 P196《广泛使用被动语态》。",
        "key": "科技英语多被动求客观，汉译常转主动求自然"
    },
    {
        "id": "eng-j29", "ch": 10, "chCode": "Unit 15", "origType": "课内判断", "t": "判断题", "n": 29, "pg": 193,
        "q": "所有由复合法构成的英语技术词语，其词义都严格等于各个组成单词字面意义的简单相加，没有任何例外。",
        "o": [], "a": ["错"],
        "ans": "错误。教材第十五单元正文 P193 提醒：复合技术词虽多数为词义相加，但也有不少例外，如 bull's eye（靶心）、cat-and-mouse（航向与指挥的）、doghouse（高频高压电源屏蔽罩）。",
        "key": "复合技术词存在语义引申例外"
    },
    {
        "id": "eng-j30", "ch": 10, "chCode": "Unit 15", "origType": "课内判断", "t": "判断题", "n": 30, "pg": 195,
        "q": "翻译科技英语中的名词化结构（如 “The heat loss can be considerably reduced by the use of firebricks...”），照搬名词模式译作“通过使用耐火砖，热损失可以被降低”比动宾结构“炉壁采用耐火砖可大大降低热耗”更地道。",
        "o": [], "a": ["错"],
        "ans": "错误。教材第十五单元例 2（正文 P196）明确把前者列为生硬的“套用英语模式”，推荐后者“炉壁采用耐火砖可大大降低热耗”作为汉语习惯表达。",
        "key": "科技名词化结构应化静为动、转为汉语习惯表达"
    },
    # === 课外拓展判断（模拟期末约10分课外判断题）===
    {
        "id": "eng-j31", "ch": 2, "chCode": "Unit 3", "origType": "课外拓展", "t": "判断题", "n": 31,
        "q": "将 “a heavy smoker” 译为“一位体重很重的吸烟者”符合上下文搭配原则。",
        "o": [], "a": ["错"],
        "ans": "错误。heavy 修饰 smoker/drinker/rain/traffic 时表程度深，应译为“烟瘾很大的人 / 老烟枪”。",
        "key": "heavy smoker = 烟瘾很大的人"
    },
    {
        "id": "eng-j32", "ch": 3, "chCode": "Unit 4", "origType": "课外拓展", "t": "判断题", "n": 32,
        "q": "将英语习语 “a white elephant” 译作“大而无用的东西（累赘）”运用了意译法。",
        "o": [], "a": ["对"],
        "ans": "正确。white elephant 源于文化典故，字面直译“白象”难以传达“耗资巨大却毫无用处”的含义，译作“大而无用的累赘”属于意译。",
        "key": "a white elephant = 昂贵而无用的累赘（意译）"
    },
    {
        "id": "eng-j33", "ch": 3, "chCode": "Unit 4", "origType": "课外拓展", "t": "判断题", "n": 33,
        "q": "将 “burn the midnight oil” 直译为“熬夜学习/挑灯夜战”，体现了直译法。",
        "o": [], "a": ["错"],
        "ans": "错误！“熬夜学习”舍弃了 midnight oil 的字面意象，属于意译；而“焚膏继晷 / 挑灯夜战”保留或借用了点灯意象，更偏意译/套译，并非字面直译“烧午夜的油”。",
        "key": "警惕把意译说成直译"
    },
    {
        "id": "eng-j34", "ch": 4, "chCode": "Unit 5", "origType": "课外拓展", "t": "判断题", "n": 34,
        "q": "翻译 “She is a good dancer.” 为“她舞跳得很好”时，英语名词 dancer 转换成了汉语中的动词结构。",
        "o": [], "a": ["对"],
        "ans": "正确。英语中常用 -er/-or 职业/动作名词（be a good speaker/dancer/swimmer），汉译时常转换为动词短语（讲得好/跳得好/游得好），符合汉语动词显著的习惯。",
        "key": "be a good -er → 动词+得很好"
    },
    {
        "id": "eng-j35", "ch": 5, "chCode": "Unit 10", "origType": "课外拓展", "t": "判断题", "n": 35,
        "q": "句子 “He is anything but a scholar.” 应译为“除了学者之外，他什么都是”，实际上是在肯定他是一位学者。",
        "o": [], "a": ["错"],
        "ans": "错误！anything but 属于典型的含蓄否定短语，意为“决不是、根本不是”，该句意为“他绝不是个学者”。（注：nothing but 才是“仅仅、只不过”。）",
        "key": "anything but = 绝不是；nothing but = 仅仅是"
    },
    {
        "id": "eng-j36", "ch": 5, "chCode": "Unit 10", "origType": "课外拓展", "t": "判断题", "n": 36,
        "q": "将 “We failed to reach an agreement.” 译为“我们未能达成协议”，属于“正说反译”的翻译技巧。",
        "o": [], "a": ["对"],
        "ans": "正确。fail 在形式上为肯定动词，但语义含否定，汉译为否定结构“未能……”，属于典型的正说反译。",
        "key": "fail to do → 未能……（正说反译）"
    },
    {
        "id": "eng-j37", "ch": 6, "chCode": "Unit 11", "origType": "课外拓展", "t": "判断题", "n": 37,
        "q": "翻译 “It is widely believed that regular exercise benefits mental health.” 为“人们普遍认为，规律锻炼有益于心理健康”，采用了增添泛指主语“人们”将英语被动转为主动的方法。",
        "o": [], "a": ["对"],
        "ans": "正确。It is said/believed/reported that... 汉译时常添主语“人们/大家”或译作“据说/据报道”，化被动为主动。",
        "key": "It is believed that → 人们普遍认为"
    },
    {
        "id": "eng-j38", "ch": 8, "chCode": "Unit 13", "origType": "课外拓展", "t": "判断题", "n": 38,
        "q": "翻译 “He missed the early train, which made him late for the interview.” 时，由于非限制性定语从句较短，最地道的译法是将其前置合并为“使他面试迟到的早班火车被他错过了”。",
        "o": [], "a": ["错"],
        "ans": "错误！此处 which 指代前面整件事（错过早班车），而非仅修饰 train，必须采用分译法顺译结果：“他错过了早班火车，结果面试迟到了。”",
        "key": "指代整句的 which 非限制性定语从句必须后置分译"
    },
    {
        "id": "eng-j39", "ch": 9, "chCode": "Unit 14", "origType": "课外拓展", "t": "判断题", "n": 39,
        "q": "英语连词 while 既可引导时间状语从句（当……时），也可引导让步或对比状语从句（虽然/尽管、而）。",
        "o": [], "a": ["对"],
        "ans": "正确。翻译 while 时务必结合句意区分“当……时”“虽然/尽管”和“而（对比）”，切忌一律死译成“当……时”。",
        "key": "while 三义：当…时 / 尽管 / 而"
    },
    {
        "id": "eng-j40", "ch": 10, "chCode": "Unit 15", "origType": "课外拓展", "t": "判断题", "n": 40,
        "q": "在汉译英过程中，汉语常见“无主句”（如“必须采取有效措施保护环境”），译成英语时通常可以转换为被动语态或补出泛指主语 we/people。",
        "o": [], "a": ["对"],
        "ans": "正确。英语受严格主谓语法约束（形合），汉语无主句译成英语时常用 Effective measures must be taken...（被动）或 We must take effective measures...（补主语）。",
        "key": "汉语无主句汉译英 → 英语被动句或补泛指主语"
    },
]

# === 英译汉（全部 Unit 1–5 必考热身练习原段 + 课堂 Unit 15 科技长句 + 思考练习精选）===
EC_QS = [
    {
        "id": "eng-ec1", "ch": 0, "chCode": "Unit 1", "origType": "热身练习（第56题必考）", "t": "英译汉", "n": 1,
        "ex": "第56题必考范围 · Unit 1 热身（第1段）", "pg": 2,
        "q": "【教材 Unit 1 翻译热身练习 · 上半段】请将下列英文选段译为忠实通顺的汉语（期末第 56 题 15 分必考范围）：",
        "mat": "Darwin's Intellectual Power (Part 1)\nIn his autobiography, Darwin himself speaks of his intellectual power with extraordinary modesty. He points out that he always experienced much difficulty in expressing himself clearly and concisely, but he believes that this very difficulty may have had the compensating advantage of forcing him to think long and intently about every sentence, and thus enabling him to detect errors in reasoning and in his own observations. He disclaimed the possession of any great quickness of apprehension or wit, such as distinguished Huxley. He asserted, also, that his power to follow a long and purely abstract train of thought was very limited, for which reason he felt certain that he never could have succeeded with mathematics. His memory, too, he described as extensive, but hazy. So poor in one sense was it that he never could remember for more than a few days a single date or a line of poetry.",
        "o": [], "a": [],
        "ans": "达尔文的智力（节选一）\n达尔文在他的自传中极其谦逊地谈到自己的智力状况。他指出他总是感到很难清晰扼要地表达自己的意思。但他相信，或许正是这种语言表达上的困难使他得以扬长避短，促使他长时间专心地思考要说的每一句话，从而能察觉到在推理过程中、在自己亲眼观察中的某些失误。他否认自己具有像赫胥黎那样卓越的敏锐领悟力和智慧。他还坚称，自己的能力十分有限，难以进行长时间的纯抽象思维。由于这一原因，他认定自己在数学方面根本不可能有什么作为。他的记忆力也被形容为“广泛但很模糊”。从某种程度上可以说记忆力很差，差得连一个日期、一行诗句也从来记不住几天。",
        "key": "预指代词先点名（达尔文在他的自传中） · this very difficulty（正是这种困难） · compensating advantage（扬长避短） · follow a train of thought（进行抽象思维）",
        "walk": {
            "title": "Unit 1 热身必考段逐句拆解",
            "lines": [
                ["In his autobiography, Darwin himself speaks of his intellectual power with extraordinary modesty.", "先人名后代词 + 状语前置：达尔文在他的自传中极其谦逊地谈到自己的智力状况。"],
                ["this very difficulty may have had the compensating advantage of forcing him to...", "very 作形容词译“正是”；compensating advantage 意译“扬长避短”，后面长修饰分译。"],
                ["follow a long and purely abstract train of thought", "train of thought = 思路，整组译“进行长时间的纯抽象思维”。"],
                ["So poor in one sense was it that...", "倒装强调句，汉语顺译：从某种程度上可以说记忆力很差，差得连……也记不住几天。"]
            ]
        }
    },
    {
        "id": "eng-ec2", "ch": 0, "chCode": "Unit 1", "origType": "热身练习（第56题必考）", "t": "英译汉", "n": 2,
        "ex": "第56题必考范围 · Unit 1 热身（第2段）", "pg": 2,
        "q": "【教材 Unit 1 翻译热身练习 · 下半段】请将下列英文选段译为忠实通顺的汉语（期末第 56 题 15 分必考范围）：",
        "mat": "Darwin's Intellectual Power (Part 2)\nOn the other hand, he did not accept as well founded the charge made by some of his critics that, while he was a good observer, he had no power of reasoning. This, he thought, could not be true, because the Origin of Species is one long argument from the beginning to the end, and has convinced many able men. No one, he submits, could have written it without possessing some power of reasoning. He was willing to assert that \"I have a fair share of invention, and of common sense or judgment, such as every fairly successful lawyer or doctor must have, but not, I believe, in any higher degree.\" Writing in the last year of his life, he said: \"I have also almost lost my taste for pictures or music. Music generally sets me thinking too energetically of what I have been at work on, instead of giving me pleasure.\" Darwin was convinced that the loss of these tastes was not only a loss of happiness, but might possibly be injurious to the intellect, and more probably to the moral character.",
        "o": [], "a": [],
        "ans": "达尔文的智力（节选二）\n另一方面，某些人指责他说，尽管他善于观察，但却没有推理能力。而他却不接受这种说法，认为它没有根据。他认为这样的指责是不符合事实的，因为《物种起源》是一部长篇大论，他的论述已为很多能人志士所信服。他认为，任何一个没有推理能力的人是绝不可能写出这样的著作的。他更愿意这样说：“我认为我的创造力、常识和判断力都很平常，与一般成功的律师或医生相差无几，但绝无任何过人之处。”在生命的最后一年里他说：“我对绘画、音乐的爱好也几乎丧失殆尽。音乐通常不是给我带来快乐，而是促使我拼命思考忙碌不休的工作。”达尔文深信，失去这些爱好不仅会丧失快乐，而且还可能会伤及智力，甚至还可能会危及道德品质。",
        "key": "accept as well founded the charge（倒装+否定转移） · while（尽管） · fair share（都很平常） · taste for（爱好） · too energetically（拼命思考）"
    },
    {
        "id": "eng-ec3", "ch": 1, "chCode": "Unit 2", "origType": "热身练习（第56题必考）", "t": "英译汉", "n": 3,
        "ex": "第56题必考范围 · Unit 2 热身", "pg": 16,
        "q": "【教材 Unit 2 翻译热身练习】请将下列英文选段译为忠实通顺的汉语（期末第 56 题 15 分必考范围）：",
        "mat": "The Travelers to North America\nWithin the span of a hundred years, in the seventeenth and early eighteenth centuries, a tide of emigration—one of the great folk wanderings of history—swept from Europe to America. This movement, driven by powerful and diverse motivation, built a nation out of a wilderness and, by its nature, shaped the character and destiny of an uncharted continent.\nThe United States is the product of two principal forces—the immigration of European peoples with their varied ideas, customs, and national characteristics and the impact of a new country which modified these traits. Of necessity, colonial America was a projection of Europe. Across the Atlantic came successive groups of Englishmen, Frenchmen, Germans, Scots, Irishmen, Dutchmen, Swedes, and many others who attempted to transplant their habits and traditions to the new world.\nBut the force of geographic conditions peculiar to America, the interplay of the varied national groups upon one another, and the sheer difficulty of maintaining old-world ways in a raw, new continent caused significant changes. These changes were gradual and at first scarcely visible. But the result was a new social pattern which, although it resembled European society in many ways, had a character that was distinctly American.",
        "o": [], "a": [],
        "ans": "北美洲移民潮\n17 世纪及 18 世纪初的一百年的跨度中，移民潮从欧洲席卷美洲。这是历史上的一次大规模民众迁移。在各种不同动机的强力驱使下，这场运动从荒野中开创出一个国家，并且从本质上塑造了这一未知大陆的特质和命运。\n有两股主要力量催生了美国的诞生：一是欧洲各国移民及其各种思想、风俗和民族特性；二是这一新国家对改变上述各种特性所产生的影响。殖民时期的美洲必然就成了欧洲的缩影。成群结队的英国人、法国人、德国人、苏格兰人、爱尔兰人、荷兰人、瑞典人，以及许多其他各国移民，陆续越过大西洋来到美洲，试图将他们的各种各样的习惯和传统移植到新大陆。\n但是，美国特有的地理条件的影响力、不同民族间的相互作用，以及在这片原生状新大陆上维持旧秩序的异常艰难等诸多因素引起了显著的变化。这些变化是渐进的，起初几乎看不见。但结果却形成了一个新的社会模式。虽然它在许多方面很像欧洲社会，但却具有一种明显的美国特性。",
        "key": "a tide of emigration（移民潮） · uncharted continent（未知大陆） · projection of Europe（欧洲的缩影） · transplant（移植） · raw, new continent（原生状新大陆）"
    },
    {
        "id": "eng-ec4", "ch": 2, "chCode": "Unit 3", "origType": "热身练习（第56题必考）", "t": "英译汉", "n": 4,
        "ex": "第56题必考范围 · Unit 3 热身", "pg": 30,
        "q": "【教材 Unit 3 翻译热身练习】请将下列英文选段译为忠实通顺的汉语（期末第 56 题 15 分必考范围）：",
        "mat": "Mental Health\nMental health is our birthright. We don't have to learn how to be mentally healthy; it is built into us in the same way that our bodies know how to heal a cut or mend a broken bone. Mental health can't be learned, only reawakened. It is like immune system of the body, which under stress or through lack of nutrition or exercise can be weakened, but which never leaves us. When we don't understand the value of mental health and we don't know how to gain access to it, mental health will remain hidden from us. Our mental health doesn't go anywhere; like the sun behind a cloud, it can be temporarily hidden from view, but it is fully capable of being restored in an instant.\nMental health is the seed that contains self-esteem—confidence in ourselves and an ability to trust in our common sense. It allows us to have perspective on our lives—the ability to not take ourselves too seriously, to laugh at ourselves, to see the bigger picture, and to see that things will work out. It's a form of innate or unlearned optimism.",
        "o": [], "a": [],
        "ans": "心理健康\n心理健康是我们与生俱来的权利。我们不必学习如何保持健康的心理，因为它与生俱来，正如我们的身体知道如何愈合伤口、修复骨折那样。心理健康不是学到的，只能重新唤醒。它就像身体免疫系统，在压力下或缺乏营养或锻炼时可能会削弱，但从未离开我们。要是我们不明白心理健康的价值，不知道如何获得它，心理健康就会一直隐藏不露。健康的心理其实一直都没离开我们，就像乌云后面的太阳，有时会看不见它，但完全能够在一瞬间复原如初。\n心理健康是一颗包含自尊的种子——也是一种自信以及信任自己常识的能力。它使我们能透视自己的生活——使我们可以不把自己太当回事、自嘲自乐、着眼大局，并相信问题终会迎刃而解。这是一种天生的乐观精神，不学就会。",
        "key": "birthright（与生俱来的权利） · doesn't go anywhere（反说正译：一直没离开） · not take ourselves too seriously（不把自己太当回事） · see the bigger picture（着眼大局） · work out（迎刃而解）"
    },
    {
        "id": "eng-ec5", "ch": 3, "chCode": "Unit 4", "origType": "热身练习（第56题必考）", "t": "英译汉", "n": 5,
        "ex": "第56题必考范围 · Unit 4 热身", "pg": 42,
        "q": "【教材 Unit 4 翻译热身练习】请将下列英文选段译为忠实通顺的汉语（期末第 56 题 15 分必考范围）：",
        "mat": "The Role of the Mass Media\nIt is not easy to talk about the role of the mass media in this overwhelmingly significant phase in European history. History and news become confused, and one's impressions tend to be a mixture of skepticism and optimism. Television is one of the means by which these feelings are created and conveyed—and perhaps never before has it served so much to connect different peoples and nations as in the recent events in Europe. The Europe that is now forming cannot be anything other than its peoples, their cultures and national identities.\nClearly, only the biggest and most flexible television companies are going to be able to compete in such a rich and hotly-contested market. This alone demonstrates that the television business is not an easy world to survive in, a fact underlined by statistics that show that out of eighty European television networks no less than 50% took a loss in 1989.\nCreating a \"European identity\" that respects the different cultures and traditions which go to make up the connecting fabric of the Old Continent is no easy task and demands a strategic choice—that of producing programs in Europe for Europe. In dealing with a challenge on such a scale, it is no exaggeration to say \"Unity we stand, divided we fall\" and if I had to choose a slogan it would be \"Unity in our diversity.\"",
        "o": [], "a": [],
        "ans": "大众媒介的作用\n在欧洲这一极为重要的历史阶段谈论大众媒介的作用并非易事。历史事件与新闻报道变得混淆不清，人们对这一阶段的印象往往是一种既疑虑又乐观的混杂的感觉。电视是引发和传递这些感觉的手段之一——在欧洲近来发生的事件中，它沟通了世界各民族和国家，其作用之大，可谓前所未有。目前正在形成的欧洲无非就是欧洲各国人民、各国文化和各民族特性。\n显然，只有最大最灵活的电视公司才将能够参与这场利润如此丰厚、拼抢如此激烈的市场竞争。仅仅这一点就足以证明，要在电视行业里生存下来并非易事。统计数字尤其说明了这一事实：在 80 个欧洲电视网中，1989 年出现亏损的不下 50%。\n不同的文化和传统将欧洲大陆连成一体，要创造出一种尊重这些不同文化和传统的“欧洲品牌”绝非易事，需要有一种战略选择——需要立足欧洲，为欧洲制作电视节目。应对如此大规模的挑战，我们可以毫不夸张地说：“合则生，分则亡。”如果我不得不选择一个口号，那就选择“求同存异的联合”。",
        "key": "are created and conveyed（被动转主动：引发和传递） · cannot be anything other than（无非就是） · hotly-contested（拼抢激烈） · Unity we stand, divided we fall（合则生，分则亡） · Unity in our diversity（求同存异的联合）"
    },
    {
        "id": "eng-ec6", "ch": 4, "chCode": "Unit 5", "origType": "热身练习（第56题必考）", "t": "英译汉", "n": 6,
        "ex": "第56题必考范围 · Unit 5 热身", "pg": 56,
        "q": "【教材 Unit 5 翻译热身练习】请将下列英文选段译为忠实通顺的汉语（期末第 56 题 15 分必考范围）：",
        "mat": "Anthropology\nHuman beings in all times and places think about their world and wonder at their place in it. Humans are thoughtful and creative, possessed of insatiable curiosity. Furthermore, humans have the ability to modify the environment in which they live, thus subjecting all other life forms to their own peculiar ideas and fancies. Therefore, it is important to study humans in all their richness and diversity in a calm and systematic manner, with the hope that the knowledge resulting from such studies can lead humans to a more harmonious way of living with themselves and with all other life forms on this planet Earth.\nAnthropology is a field-study oriented discipline which makes extensive use of the comparative method in analysis. The emphasis on data gathered first-hand, combined with a cross-cultural perspective brought to the analysis of cultures past and present, makes this study a unique and distinctly important social science.\nAnthropological analyses rest heavily upon the concept of culture. Sir Edward Tylor's formulation of the concept of culture was one of the great intellectual achievements of 19th century science. Thus, the anthropological concept of \"culture,\" like the concept of \"set\" in mathematics, is an abstract concept which makes possible immense amounts of concrete research and understanding.",
        "o": [], "a": [],
        "ans": "人类学\n无论何时何地人类都在考虑他们所生活的世界，想知道自己在这个世界中处于什么位置。人类善于思考，富于创造，充满求知欲。而且，人类还有能力改变自己的生存环境，从而让所有其他形态的生命服从人类独特的想法和想象。因此，最重要的是以平静的心态、系统的方式来研究人类的一切丰富内涵和差异，以期从中获得的知识能够使人类之间以及与地球上其他的生物和谐相处。\n人类学是一门以实地研究为方向的学科，在分析中广泛地使用比较的方法。强调收集第一手资料，加上在分析过去和现在文化形态时采用跨文化视角，使得这一研究成为一门独特并且非常重要的社会科学。\n人类学的分析大量地依靠文化的概念。爱德华·泰勒爵士对文化概念的阐述是 19 世纪科学的伟大知识成就之一。因此，人类学中的“文化”概念就像数学中“集”的概念一样，是一个抽象概念，它使大量的具体研究和认识成为可能。",
        "key": "thoughtful and creative（词类转换：善于思考，富于创造） · with the hope（转动词：以期） · emphasis on（强调） · cross-cultural perspective（跨文化视角） · set（数学术语：集）"
    },
    # === 课堂 PPT 科技长句 & 思考练习英译汉（模拟第 57 题 10 分课外短段）===
    {
        "id": "eng-ec7", "ch": 10, "chCode": "Unit 15", "origType": "课堂PPT例句", "t": "英译汉", "n": 7,
        "ex": "课堂 PPT 重点 · 结构拆译",
        "q": "【课堂 PPT · Unit 15 科技翻译长句结构拆译】请将下列科技英语长句译为准确流畅的汉语：",
        "mat": "High-speed magnetic levitation (Maglev) systems, with top speeds between 250 and 300 mph, use forces of attraction or repulsion from powerful magnets placed in either the vehicle or the guideway beneath it both to lift the vehicle above the guideway and propel it forward.",
        "o": [], "a": [],
        "ans": "高速磁悬浮（Maglev）系统的最高时速可达 250 至 300 英里。该系统利用安装在列车车体或下方轨道中的强力磁铁所产生的吸引力或排斥力，既能将列车托起悬浮在轨道上方，又能推动列车向前行驶。",
        "key": "结构拆译：最高时速单独成句 + 主谓（利用……产生的吸力或斥力） + both to... and...（既能……又能……）",
        "walk": {
            "title": "科技长句四步结构拆译",
            "lines": [
                ["主干：High-speed magnetic levitation (Maglev) systems ... use forces of attraction or repulsion ...", "先抓住核心：高速磁悬浮系统利用吸引力或排斥力。"],
                ["插入语拆译：with top speeds between 250 and 300 mph", "单独成句放在开头：高速磁悬浮系统的最高时速可达 250 至 300 英里。"],
                ["后置定语前置：from powerful magnets placed in either the vehicle or the guideway beneath it", "译为：安装在车体或下方轨道中的强力磁铁所产生的……。"],
                ["目的状语并列：both to lift the vehicle above the guideway and propel it forward", "译为并列动宾句：既能将列车托起悬浮于轨道上方，又能推动其向前行驶。"]
            ]
        }
    },
    {
        "id": "eng-ec8", "ch": 1, "chCode": "Unit 2", "origType": "思考与练习", "t": "英译汉", "n": 8, "pg": 26,
        "q": "【Unit 2 思考与练习节选 · 第 57 题训练】请将下列英文段落译为通顺的汉语：",
        "mat": "Today, we rarely, if ever, hear that a musician has just invented a new type of submarine. Knowledge has become divided and sub-divided into countless, narrowly-defined compartments. The specialist is venerated; the versatile person, far from being admired, is more often regarded with suspicion. The modern world is a world of highly-skilled \"experts\" who have had to devote the greater part of their lives to a very limited field of study in order to compete with their fellows. With this high degree of specialization, the frontiers of knowledge are steadily being pushed back more rapidly than ever before. But this has not been achieved without considerable cost.",
        "o": [], "a": [],
        "ans": "今天，我们极其难得会听说一个音乐家刚刚发明了一种新型潜水艇。知识领域被分了又分，分成无数个定义狭窄的部分。受人崇敬的是专家；而多面手非但不受人钦佩，反而常常不为人所信服。当今的世界是精通业务的“专家”的世界，这些专家都不得不用自己一生的大部分时间研究一个十分狭小的领域，这样才能与同行竞争。随着专业化程度的提高，知识的边界正以前所未有的速度稳步向外拓展。但这是付出了相当大的代价才换来的。",
        "key": "rarely, if ever（极难得） · far from being admired（非但不受钦佩） · without considerable cost（双重否定→付出相当大代价）"
    },
    {
        "id": "eng-ec9", "ch": 6, "chCode": "Unit 11", "origType": "思考与练习", "t": "英译汉", "n": 9, "pg": 145,
        "q": "【Unit 11 思考与练习节选 · 第 57 题训练】请将下列英文段落译为通顺的汉语：",
        "mat": "In racing terminology a horse is called \"dark\" when its history is unknown. The origin has not been verified, but the expression dark horse was known in the early 19th century and then was extended from racing, where it is also still used, to politics when James Polk, who had not even been mentioned at the Democratic Convention in 1844 until the eighth ballot, won the election and became the eleventh President of the United States. Ever since, the term has been applied to a political candidate or other contender who is little known but who, possibly owing to excellent qualities that have been deliberately kept secret, has a good chance of winning.",
        "o": [], "a": [],
        "ans": "在赛马术语中，来历不明的马被称为“黑马”。尽管其起源尚未得到证实，但“黑马”一词在 19 世纪早期便已为人所知，至今仍用于赛马界，并拓展到了政治领域。这最初源于 1844 年的民主党大会：詹姆斯·波尔克直到第八轮投票前甚至无人提及，最终却赢得提名并当选美国第 11 届总统。从此，“黑马”就用来指那些虽名不见经传，却可能因故意深藏不露（韬光养晦）而极有希望在竞争中胜出的政党候选人或竞争者。",
        "key": "被动语态多转主动/无主句 + 拆译长定语从句（who had not even been mentioned...）"
    },
    {
        "id": "eng-ec10", "ch": 10, "chCode": "Unit 15", "origType": "思考与练习", "t": "英译汉", "n": 10, "pg": 198,
        "q": "【Unit 15 思考与练习节选 · 第 57 题训练】请将下列英文段落译为通顺的汉语：",
        "mat": "It is frequently said that computers solve problems only because they are \"programmed\" to do so. They can only do what men have them do. One must remember that human beings also can only do what they are \"programmed\" to do. Our genes \"program\" us the instant the fertilized ovum is formed, and our potentialities are limited by that \"program.\" Surely, though, if a computer can be made complex enough, it can be as creative as we are. If it could be made as complex as a human brain, it could be the equivalent of a human brain and do whatever a human brain can do.",
        "o": [], "a": [],
        "ans": "人们常说，电脑之所以能解决问题，是因为人们给它们输入了解决问题的“程序”。它们只能做人让它们做的事。我们应该记住，人类同样也只能按“程序”办事。受精卵一形成，基因就给我们编好了“程序”，我们的潜力也就要受到这个“程序”的限制。可是，如果能把电脑造得足够复杂的话，那它一定能像人一样富于创造力。倘若电脑能制造得像人脑那样复杂，它就可能会与人脑不相上下，完成人脑所能做的一切。",
        "key": "It is frequently said（人们常说） · the instant（一……就……） · equivalent of（与……不相上下）"
    },
]

# === 汉译英（4 篇压缩包《读写段落翻译》+ 教材经典六级真题 140–190 字）===
CE_QS = [
    {
        "id": "eng-ce1", "ch": 0, "chCode": "Unit 1", "origType": "压缩包专项", "t": "汉译英", "n": 1,
        "ex": "高频文化主题 · 压缩包原篇 #1",
        "q": "【汉译英 · 150–180 字考场仿真】请将下列中文段落译为地道流畅的英文：",
        "mat": "中庸思想（Doctrine of the Mean）是儒家思想的核心内容。孔子所谓的“中”不是指“折中”，而是指在认识和处理客观事物时的一种“适度”和“恰如其分”的方法。孔子主张不仅要把这种思想作为一种认识和处理事物的方法来看待，而且还应该通过自身修养和锻炼，把它融入自己的日常行为当中，使之成为一种美德。中庸思想是儒家思想的核心，也是中国传统文化的重要组成部分。从它形成到现在，一直为民族精神的构建、民族智慧的传播、民族文化的发展发挥着不可估量的作用。",
        "o": [], "a": [],
        "ans": "The Doctrine of the Mean is the core of Confucianism. The so-called \"mean\" by Confucius doesn't mean \"compromise\" but a \"moderate\" and \"just-right\" way when understanding and handling objective things. Confucius advocated that this thought should not only be treated as a way to understand and deal with things but also be integrated into one's daily conduct to make it a virtue through self-cultivation and training. The Doctrine of the Mean is not only the core of Confucianism but also an important component of traditional Chinese culture. From the time it came into being to the present, it has played an invaluable role in the construction of national spirit, the transmission of national wisdom, and the development of national culture.",
        "key": "Confucianism（儒家思想） · not...but...（不是指…而是指…） · be integrated into（融入） · play an invaluable role in（发挥不可估量的作用）"
    },
    {
        "id": "eng-ce2", "ch": 3, "chCode": "Unit 4", "origType": "压缩包专项", "t": "汉译英", "n": 2,
        "ex": "高频文化主题 · 压缩包原篇 #2",
        "q": "【汉译英 · 考场仿真】请将下列中文段落译为地道流畅的英文：",
        "mat": "中国的四大名著是指《三国演义》(Romance of the Three Kingdoms)、《水浒传》(Outlaws of the Marsh)、《西游记》(Journey to the West)和《红楼梦》(A Dream of Red Mansions)四部著名小说。它们的创作时间均处于元末明初至清代期间，其内容反映了中国古代的政治和军事斗争、社会矛盾、文化信仰等各个方面。四大名著具有很高的艺术水平，代表了中国古典小说的高峰。书中的许多人物和场景在中国家喻户晓，并且已经深深地影响了整个民族的思想观念和价值取向。四本著作在中国古代民俗、封建制度、社会生活等多个领域皆有巨大的研究价值，是中国乃至全人类的宝贵文化遗产。",
        "o": [], "a": [],
        "ans": "The four great classic Chinese novels are Romance of the Three Kingdoms, Outlaws of the Marsh, Journey to the West and A Dream of Red Mansions. All the four novels were written during the period from the late Yuan and early Ming dynasties to the Qing Dynasty. They all reflect various aspects of ancient China, including political and military strife, social conflicts and cultural beliefs. The four novels are of supreme artistic standards, representing the peak of China's classic novels. Lots of the characters and scenes in the books are well-known in China and have exerted profound influences on the ideology and values of the entire nation. Highly valuable for the research of China's ancient customs, feudal system, and social life, the four classic novels are precious cultural relics of China as well as the human society as a whole.",
        "key": "of supreme artistic standards（具有很高艺术水平） · exert profound influences on（深深影响） · precious cultural heritage/relics（宝贵文化遗产）"
    },
    {
        "id": "eng-ce3", "ch": 6, "chCode": "Unit 11", "origType": "压缩包专项", "t": "汉译英", "n": 3,
        "ex": "国际交流主题 · 压缩包原篇 #3",
        "q": "【汉译英 · 考场仿真】请将下列中文段落译为地道流畅的英文：",
        "mat": "博鳌亚洲论坛（Boao Forum for Asia）是一个非政府/非营利性的国际组织。它是由 25 个亚洲国家和澳大利亚发起的，于 2001 年正式成立，总部位于中国的海南省博鳌镇。博鳌亚洲论坛以平等、互惠、合作和共赢为主旨，致力于推动亚洲各国之间的经济交流、协调与合作，并增强亚洲与世界其他地区的对话和联系。它为有关国家的政府、企业及专家学者提供了一个共商亚洲以及全球事务的高层次平台。通过区域经济的进一步合作，博鳌亚洲论坛将推进亚洲国家实现发展目标，为建设一个更加繁荣、稳定、和平的新亚洲做出重要贡献。",
        "o": [], "a": [],
        "ans": "Boao Forum for Asia (BFA) is a non-governmental, non-profit international organization. Initiated by 25 Asian countries and Australia, it was officially founded in 2001. The organization is headquartered in Boao Town in China's Hainan Province. With equality, mutual benefit, cooperation and win-win as its objectives, BFA is devoted to promoting economic exchanges, coordination and cooperation between Asian countries as well as enhancing dialogues and ties between Asia and other parts of the world. The forum provides a high-level platform where governments, businesses and scholars from relevant countries discuss Asian and global affairs. Through further regional economic cooperation, BFA will facilitate the realization of Asian countries' goals and contribute to a new Asia that boasts greater prosperity, stability and peace.",
        "key": "Initiated by...（过去分词作状语） · be headquartered in（总部位于） · be devoted to doing（致力于） · high-level platform where...（定语从句）"
    },
    {
        "id": "eng-ce4", "ch": 9, "chCode": "Unit 14", "origType": "压缩包专项", "t": "汉译英", "n": 4,
        "ex": "社会发展主题 · 压缩包原篇 #4",
        "q": "【汉译英 · 考场仿真】请将下列中文段落译为地道流畅的英文：",
        "mat": "城乡一体化是我国现代化和城市化发展的一个新阶段，是要通过对城乡发展实行统筹规划，并通过体制改革和政策调整，破除城乡二元经济结构，实现城乡在政策上平等，在产业发展模式上互补，让农村居民享受到与城镇居民同样的文明和福利。城乡一体化是一项重大而深刻的社会变革。它使整个城乡经济能够全面、协调、可持续地发展。只有大力推进城乡一体化，妥善处理城乡关系，加强城乡合作，缩小城乡差距，才能确保我国实现全面建成小康社会的宏伟目标。",
        "o": [], "a": [],
        "ans": "Urban-rural integration is a new stage of China's modernization and urbanization process. It aims to break the urban and rural dual economic structure through making integrated plans for urban and rural development and through system reform and policy adjustment, so that the urban and rural areas will finally achieve equal policies and realize complementary developing patterns, enabling rural residents to enjoy the same level of civilization and equal benefits as urban residents. Urban-rural integration is a significant and profound social reform which enables comprehensive, coordinated and sustainable development of the entire urban-rural economy. Only by enhancing urban-rural integration, properly managing urban-rural relationships, increasing urban-rural collaboration, and narrowing the gap between urban and rural areas, can we guarantee that our country realizes the grand goal of building a moderately prosperous society in all respects.",
        "key": "urban-rural integration（城乡一体化） · dual economic structure（二元经济结构） · Only by... can we...（部分倒装高分句型）"
    },
    {
        "id": "eng-ce5", "ch": 1, "chCode": "Unit 2", "origType": "思考与练习", "t": "汉译英", "n": 5, "pg": 27,
        "q": "【Unit 2 思考与练习 · 汉朝（2015.6 六级真题）】请将下列中文段落译为英文：",
        "mat": "汉朝是中国历史上最重要的朝代之一。汉朝统治期间有很多显著的成就。它最先向其他文化敞开大门，对外贸易兴旺。汉朝开拓的丝绸之路通向了中西亚乃至罗马。各类艺术一派繁荣，涌现了很多文学、历史、哲学巨著。公元 100 年，中国第一部字典编撰完成，收入 9000 个字，提供释义并列举不同的写法。其间，科技方面也取得了很大进步，发明了纸张、水钟、日晷（sundials）以及测量地震的仪器。汉朝历经 400 年，但统治者的腐败最终导致了它的灭亡。",
        "o": [], "a": [],
        "ans": "The Han Dynasty, one of the most important dynasties in Chinese history, made remarkable achievements during its reign. It was the first to open its doors to other cultures, and foreign trade flourished during this period. The Silk Road initiated by the Han Dynasty led all the way to Central and West Asia and even to Rome. Various forms of art prospered, with the emergence of a lot of literature, history and philosophy masterpieces. 100 A.D. witnessed the completion of the first Chinese dictionary, which included 9,000 characters, providing interpretations and illustrations of various writing styles. Meanwhile, great progress was made in science and technology. Paper, water clocks, sundials and earthquake detectors were invented. The Han Dynasty lasted for 400 years; however, the corruption of the rulers eventually led to its downfall.",
        "key": "同位语（one of the most...） · 100 A.D. witnessed...（无灵主语句） · lead to its downfall（导致灭亡）"
    },
    {
        "id": "eng-ce6", "ch": 4, "chCode": "Unit 5", "origType": "思考与练习", "t": "汉译英", "n": 6, "pg": 66,
        "q": "【Unit 5 思考与练习 · 消除极端贫困（2015.12 六级真题）】请将下列中文段落译为英文：",
        "mat": "在帮助国际社会于 2030 年前消除极端贫困过程中，中国正扮演着越来越重要的角色。自 20 世纪 70 年代末实施改革开放以来，中国已使多达四亿人摆脱了贫困。在未来五年中，中国将向其他发展中国家在减少贫困、发展教育、农业现代化、环境保护和医疗保健等方面提供援助。\n中国在减少贫困方面取得了显著进步，并在促进经济增长方面做出了不懈努力，这将鼓励其他贫困国家应对自身发展中的挑战。在寻找具有自身特色的发展道路时，这些国家可以借鉴中国的经验。",
        "o": [], "a": [],
        "ans": "China is playing an increasingly important role in helping the international community eradicate extreme poverty by 2030. Since the implementation of reform and opening-up in the late 1970s, China has lifted as many as 400 million people out of poverty. In the next five years, China will provide assistance to other developing countries in various aspects such as poverty reduction, education development, agricultural modernization, environmental protection, and health care.\nChina has made remarkable progress in poverty alleviation, and it has made unremitting efforts in promoting economic growth. This will encourage other poor countries to cope with their own development challenges. These countries can learn from China's experience in seeking a path of development with their own characteristics.",
        "key": "eradicate extreme poverty（消除极端贫困） · lift...out of poverty（脱贫） · make unremitting efforts（做出不懈努力）"
    },
    {
        "id": "eng-ce7", "ch": 5, "chCode": "Unit 10", "origType": "思考与练习", "t": "汉译英", "n": 7, "pg": 134,
        "q": "【Unit 10 思考与练习 · 污染治理（2014.6 六级真题）】请将下列中文段落译为英文：",
        "mat": "北京计划未来三年投资 7600 亿元治理污染，从减少 PM2.5 排放入手。这一新公布的计划旨在减少四种主要污染源，包括 500 万辆机动车的尾气排放、周边地区燃煤、来自北方的沙尘暴和本地的建筑灰尘。另外 850 亿元用于新建或升级城市垃圾处理和污水处理设施，加上 300 亿元投资未来三年的植树造林。\n市政府还计划建造一批水循环利用工厂，并制止违章建筑，以改善环境。另外，北京还将更严厉地处罚违反减排规定的行为。",
        "o": [], "a": [],
        "ans": "In the next three years, Beijing plans to invest 760 billion yuan to curb environmental pollution, starting with cutting down the emission of PM2.5. This newly announced project aims at reducing four main pollutants, including exhaust from 5 million motor vehicles, coal burning in surrounding areas, sandstorms from the north, and local construction dust. In addition, another 85 billion yuan will be used to establish or upgrade facilities used to process garbage and sewage of the city. Moreover, 30 billion yuan will be invested in the afforestation program in the next three years.\nTo improve the environment, the municipal government also plans to construct some plants for water recycling, and ban illegal constructions as well. Besides, Beijing will inflict tougher punishments on those who violate the emission reduction regulations.",
        "key": "curb pollution（治理污染） · cut down the emission（减少排放） · afforestation（植树造林） · violate regulations（违反规定）"
    },
    {
        "id": "eng-ce8", "ch": 7, "chCode": "Unit 12", "origType": "思考与练习", "t": "汉译英", "n": 8, "pg": 158,
        "q": "【Unit 12 思考与练习 · 丝绸之路（2013.12 六级真题）】请将下列中文段落译为英文：",
        "mat": "闻名于世的丝绸之路是一系列连接东西方的路线。丝绸之路延伸 6000 多公里，得名于古代中国的丝绸贸易。丝绸之路上的贸易在中国、南亚、欧洲和中东文明发展中发挥了重要作用。正是通过丝绸之路，中国的造纸术、火药、指南针、印刷术这四大发明才被引介到世界各地。同样，中国的丝绸、茶叶和瓷器也传遍全球。物质文化的交流是双向的，欧洲也通过丝绸之路出口各种商品和植物，满足中国市场的需要。",
        "o": [], "a": [],
        "ans": "The world-famous Silk Road is a network of routes linking the East and the West. Stretching over 6,000 kilometers, the Silk Road got its name from the ancient Chinese silk trade. Trade along the Silk Road played a vital role in the development of civilizations in China, South Asia, Europe and the Middle East. It was through the Silk Road that China's Four Great Inventions—papermaking, gunpowder, the compass and printing—were introduced to the rest of the world. Likewise, Chinese silk, tea and porcelain spread across the globe. Material and cultural exchanges were two-way: Europe also exported various goods and plants to China via the Silk Road to meet the demands of the Chinese market.",
        "key": "It was through... that...（强调句） · Four Great Inventions（四大发明） · meet the demands of（满足……需要）"
    },
    {
        "id": "eng-ce9", "ch": 9, "chCode": "Unit 14", "origType": "思考与练习", "t": "汉译英", "n": 9, "pg": 184,
        "q": "【Unit 14 思考与练习 · 中国的城市化（2015.6 六级真题）】请将下列中文段落译为英文：",
        "mat": "2011 年是中国城市化进程中的历史性时刻，其城市人口首次超过农村人口。在未来 20 年里，预计约有 3.5 亿农村人口将移居到城市。如此规模的城市发展对城市交通来说既是挑战，也是机遇。中国政府一直提倡“以人为本”的发展理念，强调人们坐公交而不是私家车出行。它还号召建设“资源节约和环境友好型”社会。有了这个明确的目标，中国城市就可以更好地规划其发展，并把大量投资转向安全、清洁和经济型交通系统的发展上。",
        "o": [], "a": [],
        "ans": "2011 witnessed a historic moment in China's urbanization, with the urban population exceeding the rural population for the first time. It is estimated that in the next two decades, about 350 million rural people will move to cities. Urban development on such a scale is both a challenge and an opportunity for urban transportation. The Chinese government has been promoting a \"people-oriented\" development philosophy, laying stress on taking public transport instead of driving private cars. It also calls for building a \"resource-saving and environment-friendly\" society. With this clear objective, Chinese cities will be able to better plan their development and channel massive investment into safe, clean and economical transportation systems.",
        "key": "with + 宾语 + doing（伴随状语） · people-oriented（以人为本） · resource-saving and environment-friendly（资源节约和环境友好型）"
    },
    {
        "id": "eng-ce10", "ch": 10, "chCode": "Unit 15", "origType": "思考与练习", "t": "汉译英", "n": 10, "pg": 199,
        "q": "【Unit 15 思考与练习 · 中国科学院年度报告（2014.6 六级真题）】请将下列中文段落译为英文：",
        "mat": "最近中国科学院出版了关于其最新科学发现与未来一年展望的年度系列报告。系列报告包括三部分：科学发展报告、高技术发展报告、中国可持续发展战略报告。第一份报告包含中国科学家的最新发现，诸如新粒子研究与 H7N9 病毒研究的突破。该报告还突出强调了未来几年需要关注的问题。第二份报告公布了一些应用科学研究的热门领域，如 3D 打印和人造器官研究。第三份报告呼吁加强顶层设计，以消除工业升级中的结构性障碍，并促进节能减排。",
        "o": [], "a": [],
        "ans": "The Chinese Academy of Sciences recently published a series of annual reports on its latest scientific discoveries and prospects for the coming year. The series consists of three parts: a report on science development, a report on high-tech development, and a report on China's sustainable development strategy. The first report includes the latest discoveries by Chinese scientists, such as breakthroughs in new particle research and the probe into the H7N9 virus. Furthermore, it highlights issues calling for attention in the next few years. The second one announces some hot fields in applied science research, such as 3D printing and artificial organ research. The third report calls for strengthening top-level design so as to remove structural obstacles in industrial upgrading and promote energy conservation and emissions reduction.",
        "key": "consist of（由…组成） · top-level design（顶层设计） · energy conservation and emissions reduction（节能减排）"
    },
]

EXAMPLES = [
    {
        "id": "eng-ex1",
        "kind": "课堂原例 1–2（单选题）",
        "score": "考试 35 题 × 1 分",
        "source": "老师课堂展示《期末考试第“一、二”题随机例子五个》",
        "linkId": "eng-s1",
        "title": "单选题两大命题套路：翻译理论填空 + 语境划线词精准选译",
        "teacherKeys": "套路① 教材原文理论（形合/意合、翻译家、词义依据） · 套路② 教材例句划线词选译（depth → 酷寒的）",
        "material": "例 1：语言学家一般认为，英语是____的语言……而汉语被认为是一种____的语言……\n例 2：In the ==depth== of winter, nothing but hope and virtue could survive.",
        "subQ": "单选题全部来自课内（Unit 1–5 & Unit 10–15）！重点复盘教材《二、翻译技巧》的每一条加编号例句与理论原话。",
        "fullAns": "例 1 选 B（“形合”、“意合”），出自 Unit 2 P22。\n例 2 选 C（酷寒的），出自 Unit 5《词类转换》例 20 P64：名词 depth 转换为形容词“酷寒的”，切勿选字面义“深度”或“深的”。",
        "tips": "遇到划线词单选题，第一反应不是回忆词典第一义项，而是判断该词在本单元属于哪种技巧（选词搭配？专业学科？词类转换？正说反译？），往往一眼锁定答案！"
    },
    {
        "id": "eng-ex2",
        "kind": "课堂原例 3–5（判断题）",
        "score": "考试 20 题 × 1 分",
        "source": "老师课堂展示《期末考试第“一、二”题随机例子五个》",
        "linkId": "eng-j3",
        "title": "判断题三大高频陷阱：原话核对 + 词类转换 + “直译/意译张冠李戴”",
        "teacherKeys": "判断为正确涂 A、错误涂 B · 严防“意译写成直译”“反说正译写成正说反译”“部分否定写成全部否定”",
        "material": "例 3：所谓语境，顾名思义，也就是产生语言活动的环境……反映在文字材料中亦称上下文。（对）\n例 4：I am suspicious of that woman... 形容词 suspicious 转换成动词“怀疑”。（对）\n例 5：Every life has its roses and thorns. 直译为：生活总是有苦有乐，甘苦参半。（错！）",
        "subQ": "为什么例 5 判错？",
        "fullAns": "例 5 译文“生活总是有苦有乐，甘苦参半”本身是教材 Unit 4 例 11 的好译文，但它是【意译】而非题干所说的【直译】！直译保留了“玫瑰”与“荆棘”两个比喻形象。",
        "tips": "做判断题时，一定要圈出题干中的技术标签词（直译/意译、正说反译/反说正译、名词转动词/动词转名词、全部否定/部分否定），90% 的错题都把坑埋在标签词上！"
    },
    {
        "id": "eng-ex3",
        "kind": "第 56 题必考（英译汉 15 分）",
        "score": "15 分（100% 课内原段）",
        "source": "教材 Unit 1–5「一、翻译热身练习」5 篇全覆盖",
        "linkId": "eng-ec1",
        "title": "稳拿第 56 题 15 分：Unit 1–5 热身练习必背五篇总览",
        "teacherKeys": "U1 达尔文的智力 · U2 北美洲移民潮 · U3 心理健康 · U4 大众媒介的作用 · U5 人类学",
        "subQ": "考纲明示第 56 题英文选段（150–180 词）直接来自教材第 1–5 单元「翻译热身练习」，如何最高效拿满分？",
        "fullAns": "本站「英汉/汉英默译」页已完整收录 Unit 1–5 全部 5 篇热身练习核心段落及附录一官方参考译文：\n1. Unit 1：Darwin's Intellectual Power（达尔文的智力）\n2. Unit 2：The Travelers to North America（北美洲移民潮）\n3. Unit 3：Mental Health（心理健康）\n4. Unit 4：The Role of the Mass Media（大众媒介的作用）\n5. Unit 5：Anthropology（人类学）\n建议考前把这 5 篇的难词短语和主干译法至少默写一遍，考场上直接秒杀这 15 分！",
        "tips": "点击下方按钮进入 Unit 1 热身练习交互默译，或切到「英汉/汉英默译」页勾选“遮住正文背诵”逐篇过关。"
    },
    {
        "id": "eng-ex4",
        "kind": "课堂 PPT 重点（Unit 15 科技长句）",
        "score": "英译汉长难句拆译示范",
        "source": "课堂 PPT《二、翻译技巧：科技翻译 技术词语 · 结构拆译》",
        "linkId": "eng-ec7",
        "title": "科技长句“结构拆译”法：Maglev 磁悬浮系统原句精讲",
        "teacherKeys": "先找主谓（systems use forces） · 拆分插入语（最高时速） · 后置定语前置 · both...and... 译并列句",
        "material": "High-speed magnetic levitation (Maglev) systems, with top speeds between 250 and 300 mph, use forces of attraction or repulsion from powerful magnets placed in either the vehicle or the guideway beneath it both to lift the vehicle above the guideway and propel it forward.",
        "subQ": "在复句较多、信息密集的科技长句里，如何按汉语逻辑顺序重新整合？",
        "fullAns": "高速磁悬浮（Maglev）系统的最高时速可达 250 至 300 英里。该系统利用安装在列车车体或下方轨道中的强力磁铁所产生的吸引力或排斥力，既能将列车托起悬浮在轨道上方，又能推动列车向前行驶。",
        "tips": "遇到 40 词以上英文长句不要从头硬啃：先划掉两逗号间的 with 插入语单独成句，再定主谓宾，最后把分词/介词后置定语按汉语习惯前置。"
    },
]

CARDS = [
    # 1. 翻译原则与英汉差异
    {"id": "fc1", "cat": "翻译原则与英汉差异", "ask": "严复在《天演论》中提出的翻译三原则是什么？", "back": "信（忠实准确）、达（通顺流畅）、雅（文雅得体）。", "tip": "译界公认的两条基本标准是“忠实、通顺”"},
    {"id": "fc2", "cat": "翻译原则与英汉差异", "ask": "“重神似不重形似”与“化境”分别由哪位翻译家提出？", "back": "傅雷：形似与神似（重神似）；\n钱钟书：化境。", "tip": "Unit 1 翻译标准高频单选考点"},
    {"id": "fc3", "cat": "翻译原则与英汉差异", "ask": "什么是“语境”？（教材 Unit 1 原话）", "back": "产生语言活动的环境，包括时间、空间、语言交际参与者及语言活动的目的等，反映在文字材料中亦称上下文。", "tip": "课堂原例第 3 题判断题原话！"},
    {"id": "fc4", "cat": "翻译原则与英汉差异", "ask": "英语“形合”与汉语“意合”的区别？", "back": "英语=形合：严格遵守语法规则，句子成分可按句法结构层层分析；\n汉语=意合：不受严格语法约束，按时间顺序或逻辑顺序展开。", "tip": "课堂原例第 1 题单选题原话！"},
    {"id": "fc5", "cat": "翻译原则与英汉差异", "ask": "英语与汉语在“句式重心”上有何差异？", "back": "英语的句式重心多在主句（或在句首、或在句末）；\n汉语的句式重心多在句末（先交代背景因果，最后点题）。", "tip": "Unit 2《抓表达方式》"},
    {"id": "fc6", "cat": "翻译原则与英汉差异", "ask": "分清主从的三个关键环节（Unit 2）？", "back": "1. 抓主谓结构；\n2. 抓关键信息（时间、地点、人物、事件）；\n3. 抓表达方式（句式重心与句间层次）。", "tip": "长难句拆解三步法"},
    {"id": "fc7", "cat": "翻译原则与英汉差异", "ask": "英语“预指代词”（如 In his autobiography, Darwin...）汉译如何处理？", "back": "按汉语习惯先说人名再说代词：达尔文在他的自传中……", "tip": "Unit 1 例 1"},
    {"id": "fc8", "cat": "翻译原则与英汉差异", "ask": "短语 as luck would have it 怎么译？", "back": "视上下文褒贬而定：好事译“真幸运”，坏事译“真不巧”。", "tip": "Unit 1 例 6–7"},

    # 2. 选词、直意译与词类转换
    {"id": "fc9", "cat": "选词直意译与词类转换", "ask": "英汉词字的三种对应关系及最普遍的一种？", "back": "1. 完全对应（专有名词/技术词）；\n2. 部分对应（最为普遍，如 book）；\n3. 无对应词（解释、音译或音译加解释）。", "tip": "Unit 3 核心理论"},
    {"id": "fc10", "cat": "选词直意译与词类转换", "ask": "确定词义的“三个依据”（Unit 3）？", "back": "1. 依据构词法；\n2. 依据上下文语境或词语搭配；\n3. 依据不同学科或专业类型。", "tip": "对应 Unit 3 标题“选词用字 三个依据”"},
    {"id": "fc11", "cat": "选词直意译与词类转换", "ask": "单词 base 在机械、化学、电子、数学、军事中分别译什么？", "back": "机械=底座；化学=碱；电子=基极；数学=底边；军事=基地。", "tip": "Unit 3 学科选词必背例词"},
    {"id": "fc12", "cat": "选词直意译与词类转换", "ask": "单词 cell 在生物、电学、计算机科学中分别译什么？", "back": "生物=细胞；电学=电池/电解槽；计算机科学=基本存储单元。", "tip": "Unit 3 P37"},
    {"id": "fc13", "cat": "选词直意译与词类转换", "ask": "to cook the books 与 a book of matches 分别怎么译？", "back": "to cook the books = 做假账；\na book of matches = 一盒火柴。", "tip": "Unit 3 部分对应经典例词"},
    {"id": "fc14", "cat": "选词直意译与词类转换", "ask": "Every life has its roses and thorns. 的直译与意译分别是什么？", "back": "直译：每个人的生活都既有玫瑰，又有荆棘。\n意译：生活总是有苦有乐，甘苦参半。", "tip": "课堂原例第 5 题陷阱！千万分清直译 vs 意译"},
    {"id": "fc15", "cat": "选词直意译与词类转换", "ask": "Kill two birds with one stone. 的直译与意译？", "back": "直译：一石二鸟；\n意译：一箭双雕 / 一举两得。", "tip": "Unit 4 直译意译相对性"},
    {"id": "fc16", "cat": "选词直意译与词类转换", "ask": "white wine、restroom、lying on one's back 的准确译法？", "back": "white wine = 白葡萄酒（非白酒）；\nrestroom = 洗手间（非休息室）；\nlying on one's back = 仰卧（不死译“躺在背上”，不胡译“袒腹高卧”）。", "tip": "Unit 4 误译/死译/胡译反例"},
    {"id": "fc17", "cat": "选词直意译与词类转换", "ask": "不同文体在直译与意译上的选择倾向？", "back": "文献与新闻报道重准确性 → 多用直译；\n诗歌散文、戏剧电影、小说传记重意境情趣 → 多用意译。", "tip": "Unit 4 思考与练习"},
    {"id": "fc18", "cat": "选词直意译与词类转换", "ask": "Unit 5 五大必背词类转换原例（含 2 道课堂原题！）", "back": "1. in the depth of winter → 酷寒的（名→形，课堂例2）；\n2. suspicious → 怀疑（形→动，课堂例4）；\n3. watch varies → 误差（动→名）；\n4. good for ten years → 有效期（形→名）；\n5. switch is off → 断开（副→动）。", "tip": "Unit 5 绝对是客观题超级重灾区"},
    {"id": "fc19", "cat": "选词直意译与词类转换", "ask": "汉语在词类使用上最显著的特点是什么？", "back": "汉语是“动词显著”的语言，英译汉最常见的是把名词、形容词、介词、副词转换为汉语动词。", "tip": "英静汉动"},

    # 3. 肯定否定与语态转换
    {"id": "fc20", "cat": "肯定否定与语态转换", "ask": "英语否定的四大分类（Unit 10）？", "back": "1. 完全否定（no/nothing/none）；\n2. 半否定（hardly/scarcely）；\n3. 部分否定（not all/not every）；\n4. 带否定意义的词语（fail/without/beyond）。", "tip": "Unit 10 P127"},
    {"id": "fc21", "cat": "肯定否定与语态转换", "ask": "什么是“正说反译”与“反说正译”？", "back": "正说反译：英语肯定形式 → 汉语否定形式（如 beyond his power → 无权，shaky → 站不住脚）；\n反说正译：英语否定形式 → 汉语肯定形式（如 don't lose time → 赶快）。", "tip": "判断题常互换二者概念挖坑"},
    {"id": "fc22", "cat": "肯定否定与语态转换", "ask": "四大“否定的陷阱”核心口诀（Unit 10）", "back": "1. not...because → 并非因为……而（否定转移）；\n2. cannot...too → 越……越好 / 怎么也不过分；\n3. all/every...not → 并非都（部分否定）；\n4. both...not → 并非两者都（部分否定）。", "tip": "单选与判断必考！"},
    {"id": "fc23", "cat": "肯定否定与语态转换", "ask": "anything but 与 nothing but 的区别？", "back": "anything but = 绝不是、根本不是（含蓄否定）；\nnothing but = 仅仅、只不过。", "tip": "形近义反，极易混淆"},
    {"id": "fc24", "cat": "肯定否定与语态转换", "ask": "英语被动语态的四种一般汉译方法（Unit 11）？", "back": "1. 转为主动（保持原主语/转系表/宾转主/状转主/添主语/“把”字句）；\n2. 转为汉语无主句；\n3. 保留被动（被/给/遭/受/为…所）；\n4. 用汉语其他手段（意译）代替。", "tip": "Unit 11 核心框架"},
    {"id": "fc25", "cat": "肯定否定与语态转换", "ask": "Unit 11 四个高频“被动用意译替代”特例", "back": "be populated by → 住着；\nbe denuded of leaves → 落叶；\nbe delivered of a boy → 生了个男孩；\nbe wedded to translation → 与翻译结下不解之缘。", "tip": "课内划线选译高频题源"},

    # 4. 三大从句与科技翻译
    {"id": "fc26", "cat": "三大从句与科技翻译", "ask": "英语四大名词性从句及同位语从句的四类译法（Unit 12）？", "back": "四大类：主语、宾语、表语、同位语从句。\n同位语四法：① 顺译如宾语从句 ② 译定语或独成一句 ③ 用“即/冒号/破折号” ④ 改无主句或其他结构。", "tip": "it 作形式主/宾语时语序常颠倒"},
    {"id": "fc27", "cat": "三大从句与科技翻译", "ask": "This is where the shoe pinches. 怎么译？", "back": "这就是问题的症结所在了。", "tip": "Unit 12 表语从句名句"},
    {"id": "fc28", "cat": "三大从句与科技翻译", "ask": "英语定语从句与汉语定语的方向结构差异（Unit 13）？", "back": "英语定语从句呈“右开放状”（可向右无限扩展）；\n汉语定语呈“左封闭状”（置于中心词之前，不能随意堆叠）。", "tip": "Unit 13 核心理论题"},
    {"id": "fc29", "cat": "三大从句与科技翻译", "ask": "定语从句兼有哪五种状语功能？", "back": "原因（因为）、结果（因此/所以）、让步（虽然/即使）、条件（只要/如果）、目的（以便/以使）。", "tip": "合、分、换、替中的“换”"},
    {"id": "fc30", "cat": "三大从句与科技翻译", "ask": "时间与地点状语从句（when / until / where）何时转译为条件句？", "back": "当表达客观规律或普遍前提时，如：\nnot...till/until → 若无……则不会……；\nwhere → 如果…… / 只要哪里……就在哪里……。", "tip": "Unit 14 核心转化技巧"},
    {"id": "fc31", "cat": "三大从句与科技翻译", "ask": "英语技术词语的五种构词方式（Unit 15）？", "back": "1. 缀合法（tele+type+setter）；\n2. 复合法（dew-point、fallout）；\n3. 缩合法（掐头去尾：smog, telex, motel）；\n4. 首字母缩略法（LASER, RAM, TCP）；\n5. 专有名词法（Xerox, Alfven wave）。", "tip": "Unit 15 词汇考点"},
    {"id": "fc32", "cat": "三大从句与科技翻译", "ask": "三个最易望文生义的科技复合词（Unit 15 P193）", "back": "bull's eye = 靶心；\ncat-and-mouse = 航向与指挥的；\ndoghouse = 高频高压电源屏蔽罩。", "tip": "切忌按字面直译"},
    {"id": "fc33", "cat": "三大从句与科技翻译", "ask": "科技英语的六大句法特点（Unit 15）？", "back": "1. 大量使用长句；\n2. 大量使用名词化结构；\n3. 广泛使用被动语态；\n4. 大量使用非限定动词；\n5. 过去时可表先后时间顺序（汉译补“以前/原来”）；\n6. 广泛使用后置定语。", "tip": "Unit 15 理论大纲"},
    {"id": "fc34", "cat": "三大从句与科技翻译", "ask": "Unit 1–5 热身练习（第 56 题 15 分必考范围）五篇篇名速记", "back": "U1 达尔文的智力 (Darwin's Intellectual Power)\nU2 北美洲移民潮 (The Travelers to North America)\nU3 心理健康 (Mental Health)\nU4 大众媒介的作用 (The Role of the Mass Media)\nU5 人类学 (Anthropology)", "tip": "考前务必逐篇默译至少一遍！"},
]


TRANS_PAIRS = {
    "eng-ec1": [
        {
            "src": "Darwin's Intellectual Power (Part 1)",
            "tgt": "达尔文的智力（节选一）"
        },
        {
            "src": "In his autobiography, Darwin himself speaks of his intellectual power with extraordinary modesty.",
            "tgt": "达尔文在他的自传中极其谦逊地谈到自己的智力状况。"
        },
        {
            "src": "He points out that he always experienced much difficulty in expressing himself clearly and concisely, but he believes that this very difficulty may have had the compensating advantage of forcing him to think long and intently about every sentence, and thus enabling him to detect errors in reasoning and in his own observations.",
            "tgt": "他指出他总是感到很难清晰扼要地表达自己的意思。但他相信，或许正是这种语言表达上的困难使他得以扬长避短，促使他长时间专心地思考要说的每一句话，从而能察觉到在推理过程中、在自己亲眼观察中的某些失误。"
        },
        {
            "src": "He disclaimed the possession of any great quickness of apprehension or wit, such as distinguished Huxley.",
            "tgt": "他否认自己具有像赫胥黎那样卓越的敏锐领悟力和智慧。"
        },
        {
            "src": "He asserted, also, that his power to follow a long and purely abstract train of thought was very limited, for which reason he felt certain that he never could have succeeded with mathematics.",
            "tgt": "他还坚称，自己的能力十分有限，难以进行长时间的纯抽象思维。由于这一原因，他认定自己在数学方面根本不可能有什么作为。"
        },
        {
            "src": "His memory, too, he described as extensive, but hazy.",
            "tgt": "他的记忆力也被形容为“广泛但很模糊”。"
        },
        {
            "src": "So poor in one sense was it that he never could remember for more than a few days a single date or a line of poetry.",
            "tgt": "从某种程度上可以说记忆力很差，差得连一个日期、一行诗句也从来记不住几天。"
        }
    ],
    "eng-ec2": [
        {
            "src": "Darwin's Intellectual Power (Part 2)",
            "tgt": "达尔文的智力（节选二）"
        },
        {
            "src": "On the other hand, he did not accept as well founded the charge made by some of his critics that, while he was a good observer, he had no power of reasoning.",
            "tgt": "另一方面，某些人指责他说，尽管他善于观察，但却没有推理能力。而他却不接受这种说法，认为它没有根据。"
        },
        {
            "src": "This, he thought, could not be true, because the Origin of Species is one long argument from the beginning to the end, and has convinced many able men.",
            "tgt": "他认为这样的指责是不符合事实的，因为《物种起源》是一部长篇大论，他的论述已为很多能人志士所信服。"
        },
        {
            "src": "No one, he submits, could have written it without possessing some power of reasoning.",
            "tgt": "他认为，任何一个没有推理能力的人是绝不可能写出这样的著作的。"
        },
        {
            "src": "He was willing to assert that \"I have a fair share of invention, and of common sense or judgment, such as every fairly successful lawyer or doctor must have, but not, I believe, in any higher degree.\"",
            "tgt": "他更愿意这样说：“我认为我的创造力、常识和判断力都很平常，与一般成功的律师或医生相差无几，但绝无任何过人之处。”"
        },
        {
            "src": "Writing in the last year of his life, he said: \"I have also almost lost my taste for pictures or music. Music generally sets me thinking too energetically of what I have been at work on, instead of giving me pleasure.\"",
            "tgt": "在生命的最后一年里他说：“我对绘画、音乐的爱好也几乎丧失殆尽。音乐通常不是给我带来快乐，而是促使我拼命思考忙碌不休的工作。”"
        },
        {
            "src": "Darwin was convinced that the loss of these tastes was not only a loss of happiness, but might possibly be injurious to the intellect, and more probably to the moral character.",
            "tgt": "达尔文深信，失去这些爱好不仅会丧失快乐，而且还可能会伤及智力，甚至还可能会危及道德品质。"
        }
    ],
    "eng-ec3": [
        {
            "src": "The Travelers to North America",
            "tgt": "北美洲移民潮"
        },
        {
            "src": "Within the span of a hundred years, in the seventeenth and early eighteenth centuries, a tide of emigration—one of the great folk wanderings of history—swept from Europe to America.",
            "tgt": "17 世纪及 18 世纪初的一百年的跨度中，移民潮从欧洲席卷美洲。这是历史上的一次大规模民众迁移。"
        },
        {
            "src": "This movement, driven by powerful and diverse motivation, built a nation out of a wilderness and, by its nature, shaped the character and destiny of an uncharted continent.",
            "tgt": "在各种不同动机的强力驱使下，这场运动从荒野中开创出一个国家，并且从本质上塑造了这一未知大陆的特质和命运。"
        },
        {
            "src": "The United States is the product of two principal forces—the immigration of European peoples with their varied ideas, customs, and national characteristics and the impact of a new country which modified these traits.",
            "tgt": "有两股主要力量催生了美国的诞生：一是欧洲各国移民及其各种思想、风俗和民族特性；二是这一新国家对改变上述各种特性所产生的影响。"
        },
        {
            "src": "Of necessity, colonial America was a projection of Europe.",
            "tgt": "殖民时期的美洲必然就成了欧洲的缩影。"
        },
        {
            "src": "Across the Atlantic came successive groups of Englishmen, Frenchmen, Germans, Scots, Irishmen, Dutchmen, Swedes, and many others who attempted to transplant their habits and traditions to the new world.",
            "tgt": "成群结队的英国人、法国人、德国人、苏格兰人、爱尔兰人、荷兰人、瑞典人，以及许多其他各国移民，陆续越过大西洋来到美洲，试图将他们的各种各样的习惯和传统移植到新大陆。"
        },
        {
            "src": "But the force of geographic conditions peculiar to America, the interplay of the varied national groups upon one another, and the sheer difficulty of maintaining old-world ways in a raw, new continent caused significant changes.",
            "tgt": "但是，美国特有的地理条件的影响力、不同民族间的相互作用，以及在这片原生状新大陆上维持旧秩序的异常艰难等诸多因素引起了显著的变化。"
        },
        {
            "src": "These changes were gradual and at first scarcely visible.",
            "tgt": "这些变化是渐进的，起初几乎看不见。"
        },
        {
            "src": "But the result was a new social pattern which, although it resembled European society in many ways, had a character that was distinctly American.",
            "tgt": "但结果却形成了一个新的社会模式。虽然它在许多方面很像欧洲社会，但却具有一种明显的美国特性。"
        }
    ],
    "eng-ec4": [
        {
            "src": "Mental Health",
            "tgt": "心理健康"
        },
        {
            "src": "Mental health is our birthright.",
            "tgt": "心理健康是我们与生俱来的权利。"
        },
        {
            "src": "We don't have to learn how to be mentally healthy; it is built into us in the same way that our bodies know how to heal a cut or mend a broken bone.",
            "tgt": "我们不必学习如何保持健康的心理，因为它与生俱来，正如我们的身体知道如何愈合伤口、修复骨折那样。"
        },
        {
            "src": "Mental health can't be learned, only reawakened.",
            "tgt": "心理健康不是学到的，只能重新唤醒。"
        },
        {
            "src": "It is like immune system of the body, which under stress or through lack of nutrition or exercise can be weakened, but which never leaves us.",
            "tgt": "它就像身体免疫系统，在压力下或缺乏营养或锻炼时可能会削弱，但从未离开我们。"
        },
        {
            "src": "When we don't understand the value of mental health and we don't know how to gain access to it, mental health will remain hidden from us.",
            "tgt": "要是我们不明白心理健康的价值，不知道如何获得它，心理健康就会一直隐藏不露。"
        },
        {
            "src": "Our mental health doesn't go anywhere; like the sun behind a cloud, it can be temporarily hidden from view, but it is fully capable of being restored in an instant.",
            "tgt": "健康的心理其实一直都没离开我们，就像乌云后面的太阳，有时会看不见它，但完全能够在一瞬间复原如初。"
        },
        {
            "src": "Mental health is the seed that contains self-esteem—confidence in ourselves and an ability to trust in our common sense.",
            "tgt": "心理健康是一颗包含自尊的种子——也是一种自信以及信任自己常识的能力。"
        },
        {
            "src": "It allows us to have perspective on our lives—the ability to not take ourselves too seriously, to laugh at ourselves, to see the bigger picture, and to see that things will work out.",
            "tgt": "它使我们能透视自己的生活——使我们可以不把自己太当回事、自嘲自乐、着眼大局，并相信问题终会迎刃而解。"
        },
        {
            "src": "It's a form of innate or unlearned optimism.",
            "tgt": "这是一种天生的乐观精神，不学就会。"
        }
    ],
    "eng-ec5": [
        {
            "src": "The Role of the Mass Media",
            "tgt": "大众媒介的作用"
        },
        {
            "src": "It is not easy to talk about the role of the mass media in this overwhelmingly significant phase in European history.",
            "tgt": "在欧洲这一极为重要的历史阶段谈论大众媒介的作用并非易事。"
        },
        {
            "src": "History and news become confused, and one's impressions tend to be a mixture of skepticism and optimism.",
            "tgt": "历史事件与新闻报道变得混淆不清，人们对这一阶段的印象往往是一种既疑虑又乐观的混杂的感觉。"
        },
        {
            "src": "Television is one of the means by which these feelings are created and conveyed—and perhaps never before has it served so much to connect different peoples and nations as in the recent events in Europe.",
            "tgt": "电视是引发和传递这些感觉的手段之一——在欧洲近来发生的事件中，它沟通了世界各民族和国家，其作用之大，可谓前所未有。"
        },
        {
            "src": "The Europe that is now forming cannot be anything other than its peoples, their cultures and national identities.",
            "tgt": "目前正在形成的欧洲无非就是欧洲各国人民、各国文化和各民族特性。"
        },
        {
            "src": "Clearly, only the biggest and most flexible television companies are going to be able to compete in such a rich and hotly-contested market.",
            "tgt": "显然，只有最大最灵活的电视公司才将能够参与这场利润如此丰厚、拼抢如此激烈的市场竞争。"
        },
        {
            "src": "This alone demonstrates that the television business is not an easy world to survive in, a fact underlined by statistics that show that out of eighty European television networks no less than 50% took a loss in 1989.",
            "tgt": "仅仅这一点就足以证明，要在电视行业里生存下来并非易事。统计数字尤其说明了这一事实：在 80 个欧洲电视网中，1989 年出现亏损的不下 50%。"
        },
        {
            "src": "Creating a \"European identity\" that respects the different cultures and traditions which go to make up the connecting fabric of the Old Continent is no easy task and demands a strategic choice—that of producing programs in Europe for Europe.",
            "tgt": "不同的文化和传统将欧洲大陆连成一体，要创造出一种尊重这些不同文化和传统的“欧洲品牌”绝非易事，需要有一种战略选择——需要立足欧洲，为欧洲制作电视节目。"
        },
        {
            "src": "In dealing with a challenge on such a scale, it is no exaggeration to say \"Unity we stand, divided we fall\" and if I had to choose a slogan it would be \"Unity in our diversity.\"",
            "tgt": "应对如此大规模的挑战，我们可以毫不夸张地说：“合则生，分则亡。”如果我不得不选择一个口号，那就选择“求同存异的联合”。"
        }
    ],
    "eng-ec6": [
        {
            "src": "Anthropology",
            "tgt": "人类学"
        },
        {
            "src": "Human beings in all times and places think about their world and wonder at their place in it.",
            "tgt": "无论何时何地人类都在考虑他们所生活的世界，想知道自己在这个世界中处于什么位置。"
        },
        {
            "src": "Humans are thoughtful and creative, possessed of insatiable curiosity.",
            "tgt": "人类善于思考，富于创造，充满求知欲。"
        },
        {
            "src": "Furthermore, humans have the ability to modify the environment in which they live, thus subjecting all other life forms to their own peculiar ideas and fancies.",
            "tgt": "而且，人类还有能力改变自己的生存环境，从而让所有其他形态的生命服从人类独特的想法和想象。"
        },
        {
            "src": "Therefore, it is important to study humans in all their richness and diversity in a calm and systematic manner, with the hope that the knowledge resulting from such studies can lead humans to a more harmonious way of living with themselves and with all other life forms on this planet Earth.",
            "tgt": "因此，最重要的是以平静的心态、系统的方式来研究人类的一切丰富内涵和差异，以期从中获得的知识能够使人类之间以及与地球上其他的生物和谐相处。"
        },
        {
            "src": "Anthropology is a field-study oriented discipline which makes extensive use of the comparative method in analysis.",
            "tgt": "人类学是一门以实地研究为方向的学科，在分析中广泛地使用比较的方法。"
        },
        {
            "src": "The emphasis on data gathered first-hand, combined with a cross-cultural perspective brought to the analysis of cultures past and present, makes this study a unique and distinctly important social science.",
            "tgt": "强调收集第一手资料，加上在分析过去和现在文化形态时采用跨文化视角，使得这一研究成为一门独特并且非常重要的社会科学。"
        },
        {
            "src": "Anthropological analyses rest heavily upon the concept of culture.",
            "tgt": "人类学的分析大量地依靠文化的概念。"
        },
        {
            "src": "Sir Edward Tylor's formulation of the concept of culture was one of the great intellectual achievements of 19th century science.",
            "tgt": "爱德华·泰勒爵士对文化概念的阐述是 19 世纪科学的伟大知识成就之一。"
        },
        {
            "src": "Thus, the anthropological concept of \"culture,\" like the concept of \"set\" in mathematics, is an abstract concept which makes possible immense amounts of concrete research and understanding.",
            "tgt": "因此，人类学中的“文化”概念就像数学中“集”的概念一样，是一个抽象概念，它使大量的具体研究和认识成为可能。"
        }
    ],
    "eng-ec7": [
        {
            "src": "High-speed magnetic levitation (Maglev) systems, with top speeds between 250 and 300 mph, use forces of attraction or repulsion from powerful magnets placed in either the vehicle or the guideway beneath it both to lift the vehicle above the guideway and propel it forward.",
            "tgt": "高速磁悬浮（Maglev）系统的最高时速可达 250 至 300 英里。该系统利用安装在列车车体或下方轨道中的强力磁铁所产生的吸引力或排斥力，既能将列车托起悬浮在轨道上方，又能推动列车向前行驶。"
        }
    ],
    "eng-ec8": [
        {
            "src": "Today, we rarely, if ever, hear that a musician has just invented a new type of submarine.",
            "tgt": "今天，我们极其难得会听说一个音乐家刚刚发明了一种新型潜水艇。"
        },
        {
            "src": "Knowledge has become divided and sub-divided into countless, narrowly-defined compartments.",
            "tgt": "知识领域被分了又分，分成无数个定义狭窄的部分。"
        },
        {
            "src": "The specialist is venerated; the versatile person, far from being admired, is more often regarded with suspicion.",
            "tgt": "受人崇敬的是专家；而多面手非但不受人钦佩，反而常常不为人所信服。"
        },
        {
            "src": "The modern world is a world of highly-skilled \"experts\" who have had to devote the greater part of their lives to a very limited field of study in order to compete with their fellows.",
            "tgt": "当今的世界是精通业务的“专家”的世界，这些专家都不得不用自己一生的大部分时间研究一个十分狭小的领域，这样才能与同行竞争。"
        },
        {
            "src": "With this high degree of specialization, the frontiers of knowledge are steadily being pushed back more rapidly than ever before.",
            "tgt": "随着专业化程度的提高，知识的边界正以前所未有的速度稳步向外拓展。"
        },
        {
            "src": "But this has not been achieved without considerable cost.",
            "tgt": "但这是付出了相当大的代价才换来的。"
        }
    ],
    "eng-ec9": [
        {
            "src": "In racing terminology a horse is called \"dark\" when its history is unknown.",
            "tgt": "在赛马术语中，来历不明的马被称为“黑马”。"
        },
        {
            "src": "The origin has not been verified, but the expression dark horse was known in the early 19th century and then was extended from racing, where it is also still used, to politics when James Polk, who had not even been mentioned at the Democratic Convention in 1844 until the eighth ballot, won the election and became the eleventh President of the United States.",
            "tgt": "尽管其起源尚未得到证实，但“黑马”一词在 19 世纪早期便已为人所知，至今仍用于赛马界，并拓展到了政治领域。这最初源于 1844 年的民主党大会：詹姆斯·波尔克直到第八轮投票前甚至无人提及，最终却赢得提名并当选美国第 11 届总统。"
        },
        {
            "src": "Ever since, the term has been applied to a political candidate or other contender who is little known but who, possibly owing to excellent qualities that have been deliberately kept secret, has a good chance of winning.",
            "tgt": "从此，“黑马”就用来指那些虽名不见经传，却可能因故意深藏不露（韬光养晦）而极有希望在竞争中胜出的政党候选人或竞争者。"
        }
    ],
    "eng-ec10": [
        {
            "src": "It is frequently said that computers solve problems only because they are \"programmed\" to do so.",
            "tgt": "人们常说，电脑之所以能解决问题，是因为人们给它们输入了解决问题的“程序”。"
        },
        {
            "src": "They can only do what men have them do.",
            "tgt": "它们只能做人让它们做的事。"
        },
        {
            "src": "One must remember that human beings also can only do what they are \"programmed\" to do.",
            "tgt": "我们应该记住，人类同样也只能按“程序”办事。"
        },
        {
            "src": "Our genes \"program\" us the instant the fertilized ovum is formed, and our potentialities are limited by that \"program.\"",
            "tgt": "受精卵一形成，基因就给我们编好了“程序”，我们的潜力也就要受到这个“程序”的限制。"
        },
        {
            "src": "Surely, though, if a computer can be made complex enough, it can be as creative as we are.",
            "tgt": "可是，如果能把电脑造得足够复杂的话，那它一定能像人一样富于创造力。"
        },
        {
            "src": "If it could be made as complex as a human brain, it could be the equivalent of a human brain and do whatever a human brain can do.",
            "tgt": "倘若电脑能制造得像人脑那样复杂，它就可能会与人脑不相上下，完成人脑所能做的一切。"
        }
    ],
    "eng-ce1": [
        {
            "src": "中庸思想（Doctrine of the Mean）是儒家思想的核心内容。",
            "tgt": "The Doctrine of the Mean is the core of Confucianism."
        },
        {
            "src": "孔子所谓的“中”不是指“折中”，而是指在认识和处理客观事物时的一种“适度”和“恰如其分”的方法。",
            "tgt": "The so-called \"mean\" by Confucius doesn't mean \"compromise\" but a \"moderate\" and \"just-right\" way when understanding and handling objective things."
        },
        {
            "src": "孔子主张不仅要把这种思想作为一种认识和处理事物的方法来看待，而且还应该通过自身修养和锻炼，把它融入自己的日常行为当中，使之成为一种美德。",
            "tgt": "Confucius advocated that this thought should not only be treated as a way to understand and deal with things but also be integrated into one's daily conduct to make it a virtue through self-cultivation and training."
        },
        {
            "src": "中庸思想是儒家思想的核心，也是中国传统文化的重要组成部分。",
            "tgt": "The Doctrine of the Mean is not only the core of Confucianism but also an important component of traditional Chinese culture."
        },
        {
            "src": "从它形成到现在，一直为民族精神的构建、民族智慧的传播、民族文化的发展发挥着不可估量的作用。",
            "tgt": "From the time it came into being to the present, it has played an invaluable role in the construction of national spirit, the transmission of national wisdom, and the development of national culture."
        }
    ],
    "eng-ce2": [
        {
            "src": "中国的四大名著是指《三国演义》(Romance of the Three Kingdoms)、《水浒传》(Outlaws of the Marsh)、《西游记》(Journey to the West)和《红楼梦》(A Dream of Red Mansions)四部著名小说。",
            "tgt": "The four great classic Chinese novels are Romance of the Three Kingdoms, Outlaws of the Marsh, Journey to the West and A Dream of Red Mansions."
        },
        {
            "src": "它们的创作时间均处于元末明初至清代期间，其内容反映了中国古代的政治和军事斗争、社会矛盾、文化信仰等各个方面。",
            "tgt": "All the four novels were written during the period from the late Yuan and early Ming dynasties to the Qing Dynasty. They all reflect various aspects of ancient China, including political and military strife, social conflicts and cultural beliefs."
        },
        {
            "src": "四大名著具有很高的艺术水平，代表了中国古典小说的高峰。",
            "tgt": "The four novels are of supreme artistic standards, representing the peak of China's classic novels."
        },
        {
            "src": "书中的许多人物和场景在中国家喻户晓，并且已经深深地影响了整个民族的思想观念和价值取向。",
            "tgt": "Lots of the characters and scenes in the books are well-known in China and have exerted profound influences on the ideology and values of the entire nation."
        },
        {
            "src": "四本著作在中国古代民俗、封建制度、社会生活等多个领域皆有巨大的研究价值，是中国乃至全人类的宝贵文化遗产。",
            "tgt": "Highly valuable for the research of China's ancient customs, feudal system, and social life, the four classic novels are precious cultural relics of China as well as the human society as a whole."
        }
    ],
    "eng-ce3": [
        {
            "src": "博鳌亚洲论坛（Boao Forum for Asia）是一个非政府/非营利性的国际组织。",
            "tgt": "Boao Forum for Asia (BFA) is a non-governmental, non-profit international organization."
        },
        {
            "src": "它是由 25 个亚洲国家和澳大利亚发起的，于 2001 年正式成立，总部位于中国的海南省博鳌镇。",
            "tgt": "Initiated by 25 Asian countries and Australia, it was officially founded in 2001. The organization is headquartered in Boao Town in China's Hainan Province."
        },
        {
            "src": "博鳌亚洲论坛以平等、互惠、合作和共赢为主旨，致力于推动亚洲各国之间的经济交流、协调与合作，并增强亚洲与世界其他地区的对话和联系。",
            "tgt": "With equality, mutual benefit, cooperation and win-win as its objectives, BFA is devoted to promoting economic exchanges, coordination and cooperation between Asian countries as well as enhancing dialogues and ties between Asia and other parts of the world."
        },
        {
            "src": "它为有关国家的政府、企业及专家学者提供了一个共商亚洲以及全球事务的高层次平台。",
            "tgt": "The forum provides a high-level platform where governments, businesses and scholars from relevant countries discuss Asian and global affairs."
        },
        {
            "src": "通过区域经济的进一步合作，博鳌亚洲论坛将推进亚洲国家实现发展目标，为建设一个更加繁荣、稳定、和平的新亚洲做出重要贡献。",
            "tgt": "Through further regional economic cooperation, BFA will facilitate the realization of Asian countries' goals and contribute to a new Asia that boasts greater prosperity, stability and peace."
        }
    ],
    "eng-ce4": [
        {
            "src": "城乡一体化是我国现代化和城市化发展的一个新阶段，是要通过对城乡发展实行统筹规划，并通过体制改革和政策调整，破除城乡二元经济结构，实现城乡在政策上平等，在产业发展模式上互补，让农村居民享受到与城镇居民同样的文明和福利。",
            "tgt": "Urban-rural integration is a new stage of China's modernization and urbanization process. It aims to break the urban and rural dual economic structure through making integrated plans for urban and rural development and through system reform and policy adjustment, so that the urban and rural areas will finally achieve equal policies and realize complementary developing patterns, enabling rural residents to enjoy the same level of civilization and equal benefits as urban residents."
        },
        {
            "src": "城乡一体化是一项重大而深刻的社会变革。它使整个城乡经济能够全面、协调、可持续地发展。",
            "tgt": "Urban-rural integration is a significant and profound social reform which enables comprehensive, coordinated and sustainable development of the entire urban-rural economy."
        },
        {
            "src": "只有大力推进城乡一体化，妥善处理城乡关系，加强城乡合作，缩小城乡差距，才能确保我国实现全面建成小康社会的宏伟目标。",
            "tgt": "Only by enhancing urban-rural integration, properly managing urban-rural relationships, increasing urban-rural collaboration, and narrowing the gap between urban and rural areas, can we guarantee that our country realizes the grand goal of building a moderately prosperous society in all respects."
        }
    ],
    "eng-ce5": [
        {
            "src": "汉朝是中国历史上最重要的朝代之一。汉朝统治期间有很多显著的成就。",
            "tgt": "The Han Dynasty, one of the most important dynasties in Chinese history, made remarkable achievements during its reign."
        },
        {
            "src": "它最先向其他文化敞开大门，对外贸易兴旺。",
            "tgt": "It was the first to open its doors to other cultures, and foreign trade flourished during this period."
        },
        {
            "src": "汉朝开拓的丝绸之路通向了中西亚乃至罗马。",
            "tgt": "The Silk Road initiated by the Han Dynasty led all the way to Central and West Asia and even to Rome."
        },
        {
            "src": "各类艺术一派繁荣，涌现了很多文学、历史、哲学巨著。",
            "tgt": "Various forms of art prospered, with the emergence of a lot of literature, history and philosophy masterpieces."
        },
        {
            "src": "公元 100 年，中国第一部字典编撰完成，收入 9000 个字，提供释义并列举不同的写法。",
            "tgt": "100 A.D. witnessed the completion of the first Chinese dictionary, which included 9,000 characters, providing interpretations and illustrations of various writing styles."
        },
        {
            "src": "其间，科技方面也取得了很大进步，发明了纸张、水钟、日晷（sundials）以及测量地震的仪器。",
            "tgt": "Meanwhile, great progress was made in science and technology. Paper, water clocks, sundials and earthquake detectors were invented."
        },
        {
            "src": "汉朝历经 400 年，但统治者的腐败最终导致了它的灭亡。",
            "tgt": "The Han Dynasty lasted for 400 years; however, the corruption of the rulers eventually led to its downfall."
        }
    ],
    "eng-ce6": [
        {
            "src": "在帮助国际社会于 2030 年前消除极端贫困过程中，中国正扮演着越来越重要的角色。",
            "tgt": "China is playing an increasingly important role in helping the international community eradicate extreme poverty by 2030."
        },
        {
            "src": "自 20 世纪 70 年代末实施改革开放以来，中国已使多达四亿人摆脱了贫困。",
            "tgt": "Since the implementation of reform and opening-up in the late 1970s, China has lifted as many as 400 million people out of poverty."
        },
        {
            "src": "在未来五年中，中国将向其他发展中国家在减少贫困、发展教育、农业现代化、环境保护和医疗保健等方面提供援助。",
            "tgt": "In the next five years, China will provide assistance to other developing countries in various aspects such as poverty reduction, education development, agricultural modernization, environmental protection, and health care."
        },
        {
            "src": "中国在减少贫困方面取得了显著进步，并在促进经济增长方面做出了不懈努力，这将鼓励其他贫困国家应对自身发展中的挑战。",
            "tgt": "China has made remarkable progress in poverty alleviation, and it has made unremitting efforts in promoting economic growth. This will encourage other poor countries to cope with their own development challenges."
        },
        {
            "src": "在寻找具有自身特色的发展道路时，这些国家可以借鉴中国的经验。",
            "tgt": "These countries can learn from China's experience in seeking a path of development with their own characteristics."
        }
    ],
    "eng-ce7": [
        {
            "src": "北京计划未来三年投资 7600 亿元治理污染，从减少 PM2.5 排放入手。",
            "tgt": "In the next three years, Beijing plans to invest 760 billion yuan to curb environmental pollution, starting with cutting down the emission of PM2.5."
        },
        {
            "src": "这一新公布的计划旨在减少四种主要污染源，包括 500 万辆机动车的尾气排放、周边地区燃煤、来自北方的沙尘暴和本地的建筑灰尘。",
            "tgt": "This newly announced project aims at reducing four main pollutants, including exhaust from 5 million motor vehicles, coal burning in surrounding areas, sandstorms from the north, and local construction dust."
        },
        {
            "src": "另外 850 亿元用于新建或升级城市垃圾处理和污水处理设施，加上 300 亿元投资未来三年的植树造林。",
            "tgt": "In addition, another 85 billion yuan will be used to establish or upgrade facilities used to process garbage and sewage of the city. Moreover, 30 billion yuan will be invested in the afforestation program in the next three years."
        },
        {
            "src": "市政府还计划建造一批水循环利用工厂，并制止违章建筑，以改善环境。",
            "tgt": "To improve the environment, the municipal government also plans to construct some plants for water recycling, and ban illegal constructions as well."
        },
        {
            "src": "另外，北京还将更严厉地处罚违反减排规定的行为。",
            "tgt": "Besides, Beijing will inflict tougher punishments on those who violate the emission reduction regulations."
        }
    ],
    "eng-ce8": [
        {
            "src": "闻名于世的丝绸之路是一系列连接东西方的路线。",
            "tgt": "The world-famous Silk Road is a network of routes linking the East and the West."
        },
        {
            "src": "丝绸之路延伸 6000 多公里，得名于古代中国的丝绸贸易。",
            "tgt": "Stretching over 6,000 kilometers, the Silk Road got its name from the ancient Chinese silk trade."
        },
        {
            "src": "丝绸之路上的贸易在中国、南亚、欧洲和中东文明发展中发挥了重要作用。",
            "tgt": "Trade along the Silk Road played a vital role in the development of civilizations in China, South Asia, Europe and the Middle East."
        },
        {
            "src": "正是通过丝绸之路，中国的造纸术、火药、指南针、印刷术这四大发明才被引介到世界各地。",
            "tgt": "It was through the Silk Road that China's Four Great Inventions—papermaking, gunpowder, the compass and printing—were introduced to the rest of the world."
        },
        {
            "src": "同样，中国的丝绸、茶叶和瓷器也传遍全球。",
            "tgt": "Likewise, Chinese silk, tea and porcelain spread across the globe."
        },
        {
            "src": "物质文化的交流是双向的，欧洲也通过丝绸之路出口各种商品和植物，满足中国市场的需要。",
            "tgt": "Material and cultural exchanges were two-way: Europe also exported various goods and plants to China via the Silk Road to meet the demands of the Chinese market."
        }
    ],
    "eng-ce9": [
        {
            "src": "2011 年是中国城市化进程中的历史性时刻，其城市人口首次超过农村人口。",
            "tgt": "2011 witnessed a historic moment in China's urbanization, with the urban population exceeding the rural population for the first time."
        },
        {
            "src": "在未来 20 年里，预计约有 3.5 亿农村人口将移居到城市。",
            "tgt": "It is estimated that in the next two decades, about 350 million rural people will move to cities."
        },
        {
            "src": "如此规模的城市发展对城市交通来说既是挑战，也是机遇。",
            "tgt": "Urban development on such a scale is both a challenge and an opportunity for urban transportation."
        },
        {
            "src": "中国政府一直提倡“以人为本”的发展理念，强调人们坐公交而不是私家车出行。",
            "tgt": "The Chinese government has been promoting a \"people-oriented\" development philosophy, laying stress on taking public transport instead of driving private cars."
        },
        {
            "src": "它还号召建设“资源节约和环境友好型”社会。",
            "tgt": "It also calls for building a \"resource-saving and environment-friendly\" society."
        },
        {
            "src": "有了这个明确的目标，中国城市就可以更好地规划其发展，并把大量投资转向安全、清洁和经济型交通系统的发展上。",
            "tgt": "With this clear objective, Chinese cities will be able to better plan their development and channel massive investment into safe, clean and economical transportation systems."
        }
    ],
    "eng-ce10": [
        {
            "src": "最近中国科学院出版了关于其最新科学发现与未来一年展望的年度系列报告。",
            "tgt": "The Chinese Academy of Sciences recently published a series of annual reports on its latest scientific discoveries and prospects for the coming year."
        },
        {
            "src": "系列报告包括三部分：科学发展报告、高技术发展报告、中国可持续发展战略报告。",
            "tgt": "The series consists of three parts: a report on science development, a report on high-tech development, and a report on China's sustainable development strategy."
        },
        {
            "src": "第一份报告包含中国科学家的最新发现，诸如新粒子研究与 H7N9 病毒研究的突破。",
            "tgt": "The first report includes the latest discoveries by Chinese scientists, such as breakthroughs in new particle research and the probe into the H7N9 virus."
        },
        {
            "src": "该报告还突出强调了未来几年需要关注的问题。",
            "tgt": "Furthermore, it highlights issues calling for attention in the next few years."
        },
        {
            "src": "第二份报告公布了一些应用科学研究的热门领域，如 3D 打印和人造器官研究。",
            "tgt": "The second one announces some hot fields in applied science research, such as 3D printing and artificial organ research."
        },
        {
            "src": "第三份报告呼吁加强顶层设计，以消除工业升级中的结构性障碍，并促进节能减排。",
            "tgt": "The third report calls for strengthening top-level design so as to remove structural obstacles in industrial upgrading and promote energy conservation and emissions reduction."
        }
    ]
}

def main():
    questions = SINGLE_QS + JUDGE_QS + EC_QS + CE_QS
    for q in questions:
        if q['id'] in TRANS_PAIRS:
            q['pairs'] = TRANS_PAIRS[q['id']]

    # Integrity checks
    seen_ids = set()
    for q in questions:
        assert q["id"] not in seen_ids, f"Duplicate ID: {q['id']}"
        seen_ids.add(q["id"])
        assert 0 <= q["ch"] < len(CHAPTERS), f"Invalid ch in {q['id']}"
        if q["t"] == "单选题":
            assert len(q["o"]) == 4 and q["a"][0] in "ABCD", f"Bad single Q {q['id']}"
        elif q["t"] == "判断题":
            assert q["a"] in (["对"], ["错"]), f"Bad judge Q {q['id']}"

    payload = {
        "id": "english-translation",
        "version": 1,
        "meta": {
            "title": "大学英语（翻译）",
            "subtitle": "《大学英语实用翻译（第四版）》期末闭卷复习 · 60% 课内（Unit 1–5 & 10–15）+ 40% 课外",
            "heroTitle": "大学英语（翻译）· 期末全题型自习室",
            "examNotice": (
                "<b>闭卷机读卡考试（禁止带任何词典）：</b>"
                "单选 35 题（35分，<b>全部来自课内</b>）+ 判断 20 题（20分，对选 A / 错选 B，约 10 分课外）"
                "+ 英译汉 2 篇（25分，<b>第 56 题 15 分直接选自教材 Unit 1–5 翻译热身练习</b>）+ 汉译英 1 篇（20分，课外 140–160 字）。"
            ),
            "examStrategyHtml": (
                "<b>2026-2027-1《大学英语III（翻译）》期末题型与高分攻略：</b><br>"
                "1. <b>单选题（1–35，35 分，100% 课内）</b>：以教材 Unit 1–5 & Unit 10–15 句子划线词/短语语境选译为主，兼考翻译家与理论。<br>"
                "2. <b>判断题（36–55，20 分，对涂 A / 错涂 B）</b>：约 10 分课内原话/例句 + 10 分课外辨析，严防“直译/意译互换”“正反译互换”“部分/全部否定混淆”。<br>"
                "3. <b>英译汉（56–57，25 分）</b>：第 56 题（15 分，150–180 词）<b>必出自教材 Unit 1–5「翻译热身练习」</b>（本站已 5 篇全收录+官方参考译文！）；第 57 题（10 分，120–150 词）来自课外。<br>"
                "4. <b>汉译英（58，20 分）</b>：课外 140–160 字段落（本站已收录压缩包 4 篇 + 教材 6 篇高频六级真题对照默译）。"
            ),
            "examSummaryLine": "单选 35（35分）+ 判断 20（20分）+ 英译汉 2（25分）+ 汉译英 1（20分）= 100分",
            "types": ["单选题", "判断题", "英译汉", "汉译英"],
            "typeMeta": {
                "单选题": {"exam": "35题 × 1分 = 35分（全部课内）", "desc": "含课堂原例、教材 11 单元翻译理论与语境划线词精准选译"},
                "判断题": {"exam": "20题 × 1分 = 20分（对选A，错选B）", "desc": "含课堂原例 3 题 + 课内 27 题 + 课外辨析 10 题"},
                "英译汉": {"exam": "2篇共 25分（第56题15分必考课内U1–5）", "desc": "完整收录 Unit 1–5 全部 5 篇热身练习及附录一官方译文 + 课堂科技长句"},
                "汉译英": {"exam": "1篇 × 20分 = 20分（140–160字）", "desc": "收录压缩包《读写段落翻译》4 篇 + 教材 6 篇六级真题范文"}
            },
            "examOverview": [
                {"type": "单选题", "countText": str(len(SINGLE_QS)), "exam": "考试：35题 · 35分（课内）"},
                {"type": "判断题", "countText": str(len(JUDGE_QS)), "exam": "考试：20题 · 20分"},
                {"type": "英译汉", "countText": str(len(EC_QS)), "exam": "考试：2篇 · 25分（含U1–5）"},
                {"type": "汉译英", "countText": str(len(CE_QS)), "exam": "考试：1篇 · 20分"}
            ],
            "sourceFilters": [
                {"id": "all", "label": "全部来源"},
                {"id": "example", "label": "仅课堂原例 & U1–5 必考"},
                {"id": "wrong", "label": "仅待巩固错题"}
            ],
            "examTemplates": [
                {
                    "id": "eng-standard",
                    "badge": "推荐 · 1:1 期末仿真",
                    "title": "标准闭卷期末仿真卷（100分）",
                    "desc": "严格按 35 单选（35分）+ 20 判断（20分）+ 2 英译汉（25分）+ 1 汉译英（20分）随机组卷，客观题自动判分。",
                    "cardMin": 90,
                    "rules": [
                        {"type": "单选题", "count": 35, "weight": 1},
                        {"type": "判断题", "count": 20, "weight": 1},
                        {"type": "英译汉", "count": 1, "weight": 15, "onlyHighlight": True},
                        {"type": "英译汉", "count": 1, "weight": 10, "excludeHighlight": True},
                        {"type": "汉译英", "count": 1, "weight": 20}
                    ]
                },
                {
                    "id": "eng-obj55",
                    "badge": "机读卡冲刺",
                    "title": "客观题 55 题机读卡专练（55分）",
                    "desc": "35 道课内单选 + 20 道判断，限时 35 分钟强化语境选词与标签陷阱识别。",
                    "cardMin": 35,
                    "rules": [
                        {"type": "单选题", "count": 35, "weight": 1},
                        {"type": "判断题", "count": 20, "weight": 1}
                    ]
                },
                {
                    "id": "eng-warmup",
                    "badge": "第 56 题稳拿",
                    "title": "英译汉 + 汉译英主观大题专练（45分）",
                    "desc": "抽取 2 篇英译汉与 1 篇汉译英，专注练习长难句拆译与汉译英高分句型。",
                    "cardMin": 45,
                    "rules": [
                        {"type": "英译汉", "count": 1, "weight": 15, "onlyHighlight": True},
                        {"type": "英译汉", "count": 1, "weight": 10, "excludeHighlight": True},
                        {"type": "汉译英", "count": 1, "weight": 20}
                    ]
                }
            ],
            "cardCategories": [
                "翻译原则与英汉差异",
                "选词直意译与词类转换",
                "肯定否定与语态转换",
                "三大从句与科技翻译"
            ],
            "tabLabels": {
                "types": "分题型汇总",
                "examples": "课堂例题",
                "subjective": "英汉/汉英默译",
                "cards": "技巧闪卡",
                "chapters": "11单元要点"
            }
        },
        "wiki": {
            "teacher": "",
            "major": "",
            "studyDuration": "",
            "difficulty": "",
            "examFormat": "闭卷机读卡考试，禁止携带任何词典（含电子词典与纸质词典）。单选 35 题（35分，100% 课内）+ 判断 20 题（20分，对选A/错选B，约 10 分课外）+ 英译汉 2 篇（25分，第 56 题 15 分必考教材 Unit 1–5 热身练习）+ 汉译英 1 篇（20分，课外 140–160 字）。",
            "scopeSummary": "60% 来自课内教材《大学英语实用翻译（第四版）》Unit 1–5、Unit 10–15 的“翻译热身练习”与“思考与练习”，40% 来自课外。",
            "tips": [],
            "contributors": [],
            "updatedAt": "2026-12-26"
        },
        "chapters": CHAPTERS,
        "questions": questions,
        "examples": EXAMPLES,
        "cards": CARDS
    }

    os.makedirs(os.path.dirname(OUT_JSON), exist_ok=True)
    with open(OUT_JSON, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))

    print(
        f"Built english-translation.json successfully: "
        f"{len(CHAPTERS)} chapters, {len(questions)} questions "
        f"(单选 {len(SINGLE_QS)} / 判断 {len(JUDGE_QS)} / 英译汉 {len(EC_QS)} / 汉译英 {len(CE_QS)}), "
        f"{len(EXAMPLES)} examples, {len(CARDS)} cards"
    )


if __name__ == "__main__":
    main()
