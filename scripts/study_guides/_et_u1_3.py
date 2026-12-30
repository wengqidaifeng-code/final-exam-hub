# -*- coding: utf-8 -*-
"""《大学英语（翻译）》精讲模块：Unit 1–3（ch=0, 1, 2，共 9 讲）"""

from study_guides.builder import (
    derivation,
    diagram,
    example,
    intuition,
    p,
    principle,
    section,
    table,
    tip,
    warn,
)

CHAPTERS_U1_3: dict[int, list[dict]] = {
    # =========================================================================
    # CH 0 · Unit 1 翻译原则：忠实通顺
    # =========================================================================
    0: [
        section(
            "et-ch0-s1",
            "第一讲：翻译标准演进与译界公认底线——从“信达雅”到“忠实通顺”",
            "基础必考",
            intuition(
                "零基础直觉：为什么翻译不是“查字典换汉字”？",
                [
                    "很多初学翻译的同学以为：把英语单词一个个换成汉语词典里的第一个意思，再拼在一起，就是“忠实原文”。结果写出来的句子像机器坏掉一样生硬，人称乱飞、修饰挤成一团——这就是老师最头疼的<strong>翻译腔</strong>。",
                    "举个生活类比：你请一位外国朋友来中国吃饭，他指着菜单说想要“一碗清淡的汤”。翻译就像是做菜的厨师，原材料（原文意思）绝不能偷工减料或胡乱篡改，这叫<strong>忠实</strong>；但你也不能把生菜叶和冷水直接端上桌，必须按中国食客的胃口烹饪得顺口好咽，这叫<strong>通顺</strong>。",
                    "所以，好的英汉翻译永远在走一条双轨钢丝：一只脚踩稳<strong>英文原意</strong>（不漏译、不曲解、不杜撰），另一只脚踩稳<strong>汉语习惯</strong>（语序自然、搭配地道、读者看得懂）。",
                ],
            ),
            principle(
                "核心理论体系：中国译论三大家与教材公认两标准",
                [
                    "教材 Unit 1 开篇系统梳理了中国近现代最具影响力的三位翻译大家及其核心主张，以及国家课程标准与译界公认的底线原则，这是期末闭卷单选题（100% 课内）最稳送分点：",
                    table(
                        ["提出者 / 文献", "核心翻译原则", "核心含义与辨析", "期末高频考法"],
                        [
                            [
                                "<strong>严复</strong>（1853–1921，《天演论》译例言）",
                                "<strong>信、达、雅</strong>",
                                "信＝忠实准确；达＝通顺流畅；雅＝文雅得体（严复原指用汉以前古文字法）。",
                                "单选必考：19 世纪末提出“信、达、雅”的是谁？",
                            ],
                            [
                                "<strong>傅雷</strong>（《高老头》重译本序）",
                                "<strong>形似与神似（重神似）</strong>",
                                "以效果而论，翻译应当像临画一样，所求不在形似而在神似。",
                                "干扰项与辨析：区分严复、傅雷、钱钟书。",
                            ],
                            [
                                "<strong>钱钟书</strong>（《林纾的翻译》）",
                                "<strong>化境</strong>",
                                "文学翻译最高标准是“化”，把作品从一国文字转成另一国文字，既不因语文习惯差异露出生硬牵强痕迹，又能完全保存原作风味。",
                                "干扰项与辨析：常与“信达雅”同框命题。",
                            ],
                            [
                                "<strong>翻译界公认两条基本标准</strong>",
                                "<strong>忠实、通顺</strong>（准确、流畅）",
                                "尽管译界对“雅”字历来争论不休，但“忠实、通顺”是各方毫无异议的公认底线。",
                                "单选原题：译界公认的两条基本翻译标准是什么？",
                            ],
                            [
                                "教育部 2007《大学英语课程教学要求》",
                                "一般 / 较高 / 更高要求三层次",
                                "核心要求均落脚于“译文<strong>准确、流畅</strong>，无重大语言错误，能借助词典或独立完成专业文献与报刊段落翻译”。",
                                "与“忠实、通顺”相互印证。",
                            ],
                        ],
                    ),
                    "除翻译标准外，Unit 1 例 1 还揭示了一个极易被零基础忽略的英汉指代规则——<strong>英语“预指代词”</strong>：英语允许在句首状语先出现代词 <code>his / her / its</code>，再在主句点出人名（如 <code>In his autobiography, Darwin...</code>）；而汉语习惯<strong>先名后代</strong>，必须把人名挪到前面，代词留在后面！",
                ],
            ),
            diagram(
                "英汉指代方向对照图（预指代词调序）",
                r"""
[英语：预指代词 Cataphora]
  In [his] autobiography,  [Darwin] himself speaks of [his] intellectual power...
      └──── 先出代词 ───────┘  └── 后出真名

                ▼ 按汉语“先名后代”重组 ▼

[汉语：回指习惯 Anaphora]
  [达尔文] 在 [他的] 自传中，极其谦逊地谈到 [自己的] 智力状况……
  └─ 先点人名 ─┘   └── 后用代词/反身代词
""",
                "口诀：英语状语先代词，汉译务必先点名！",
            ),
            derivation(
                "武峰 + 唐静零基础通用翻译四步法（贯穿全部 11 单元）",
                [
                    "<strong>第一步：读懂主干，锁定原意（求“信”）</strong>。划出主语、谓语、宾语，先把“谁做了什么”抓牢，防止把修饰语错当主语。",
                    "<strong>第二步：识别英汉差异点（抓考点）</strong>。扫一遍句子有没有预指代词、长定语、被动语态、特殊否定或词类转换信号。",
                    "<strong>第三步：按汉语语序重组（求“达”）</strong>。调整时间/地点状语位置、把预指人名提前、长句切短句，让译文读出声来不拗口。",
                    "<strong>第四步：对照原文核查（防漏防增）</strong>。逐词核对副词程度（如 <code>extraordinary</code>、<code>almost</code>）、情态动词语气（如 <code>may have had</code>）有没有丢失或过度发挥。",
                ],
            ),
            example(
                "教材 Unit 1 例 1 · 预指代词与状语前置综合实战",
                p("请将下句译为忠实通顺的汉语：<code>In his autobiography, Darwin himself speaks of his intellectual power, with extraordinary modesty.</code>"),
                "第一眼抓出句首预指代词 <code>his</code> 与主语 <code>Darwin</code>，同时注意句尾方式状语 <code>with extraordinary modesty</code> 在汉语中要提前到动词“谈到”之前。",
                [
                    "<strong>结构拆解</strong>：地点/范围状语 <code>In his autobiography</code> + 主语 <code>Darwin himself</code> + 谓语 <code>speaks of</code> + 宾语 <code>his intellectual power</code> + 方式状语 <code>with extraordinary modesty</code>。",
                    "<strong>反面病句（死译翻译腔）</strong>：“在他的自传里，达尔文本人谈到了他的智力力量，带着非同寻常的谦虚。”——毛病有三：① 先“他”后“达尔文”违背汉语指代习惯；② “智力力量”生硬；③ “带着……谦虚”拖在句尾像洋泾浜。",
                    "<strong>逐步改写</strong>：① 先名后代 → “达尔文在他的自传中”；② 方式状语前置并副词化 → “极其谦逊地谈到”；③ <code>his intellectual power</code> 补词顺译 → “自己的智力状况”。",
                    "<strong>考场满分译文</strong>：<strong>达尔文在他的自传中极其谦逊地谈到自己的智力状况。</strong>",
                ],
                "变式练习：<code>Before she left the laboratory, Professor Lin checked every valve carefully.</code> → 不要译“在她离开实验室前，林教授……”，应先点名译为“林教授离开实验室前，仔细检查了每一个阀门。”",
                tag="教材原例·判断高频",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    "<strong>三大家张冠李戴陷阱</strong>：单选常把“傅雷（神似）”“钱钟书（化境）”“严复（信达雅）”混排。记住时间锚点：19 世纪末清末启蒙思想家＝严复《天演论》＝信、达、雅。",
                    "<strong>“雅”字不是译界唯一公认底线</strong>：如果题目问“尽管对‘雅’字有不同看法，译界公认的两条基本标准是？”，秒选<strong>忠实、通顺</strong>（切勿错选“形似、神似”或“直译、意译”）。",
                    "<strong>判断题预指规则</strong>：看到 <code>In his autobiography, Darwin...</code> 问“按汉语习惯应先点出达尔文再出现代词他的”，果断判<strong>对（涂 A）</strong>。",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>严信傅神钱化境，公认底线忠与顺；英语预指先代词，汉译务必先点名！</strong>先定主干保忠实，再调状语求通顺。"),
            ),
        ),
        section(
            "et-ch0-s2",
            "第二讲：“没有语境就没有翻译”——一词多义、褒贬逆转与上下文定调",
            "核心心法",
            intuition(
                "零基础直觉：为什么同一个单词，换一句话就完全变脸？",
                [
                    "很多同学背单词只背一个中文意思：<code>finish = 完成</code>、<code>fair = 公平</code>、<code>taste = 味道</code>、<code>very = 非常</code>。一旦进了考场，遇到 <code>I have a fair share of invention</code> 就硬译成“我有一份公平的发明份额”，瞬间丢分。",
                    "其实汉语里也一样！单说一个“打”字，你知道什么意思吗？“打水”是舀水、“打伞”是撑伞、“打车”是乘车、“打酱油”是买酱油。<strong>词语离开上下文，只是一个没有灵魂的空壳</strong>；只有放进具体语境里，词义和感情色彩才真正活过来。",
                    "英语还有一个令中国学生极易踩坑的特点：<strong>英语词义的褒贬不像汉语那样截然分明</strong>。汉语里“成果”是褒义、“后果”是贬义，一眼分明；而英语里一个 <code>result</code>、<code>ambition</code>、<code>pride</code> 既能夸人也能骂人，全靠上下文定生死！",
                ],
            ),
            principle(
                "教材 Unit 1 核心定义与高频语境选词全表（100% 课内单选/判断源头）",
                [
                    "<strong>必背原话（课堂期末随机例题 #3 判断题原句！）</strong>：所谓<strong>语境</strong>，顾名思义，也就是产生语言活动的环境，包括<strong>时间、空间、语言交际参与者及语言活动的目的</strong>等，反映在文字材料中亦称<strong>上下文</strong>。",
                    table(
                        ["课内原词 / 短语", "常见误译（死套首义）", "语境精准汉译", "触发判定线索与出处"],
                        [
                            [
                                "<code>finish the book</code>",
                                "只能译为“读完这本书”",
                                "<strong>读完 / 写完 / 审完</strong>（视说话人身份）",
                                "Unit 1 例 5：不知说话人是读者、作者还是编辑时无法唯一确定。",
                            ],
                            [
                                "<code>ambition / pride / luxury</code>",
                                "一律作贬义（野心/骄傲/奢侈）",
                                "<strong>抱负 vs 野心；自豪 vs 骄傲；舒适环境 vs 奢侈豪华</strong>",
                                "Unit 1 P11：英语词义褒贬常具两面性，依语境定褒贬。",
                            ],
                            [
                                "<code>as luck would have it</code>",
                                "死译“正如运气想要的那样”",
                                "好事译<strong>真幸运</strong>；坏事译<strong>真不巧</strong>",
                                "Unit 1 例 6–7：爆炸时楼里没人→真幸运；野餐天下雨→真不巧。",
                            ],
                            [
                                "<code>this very difficulty</code>",
                                "这是非常困难的",
                                "<strong>正是这种（语言表达上的）困难</strong>",
                                "Unit 1 例 2：<code>very</code> 作<strong>形容词</strong>修饰名词，意为“正是那个、恰恰是”。",
                            ],
                            [
                                "<code>the compensating advantage</code>",
                                "赔偿的好处 / 补偿性优势",
                                "<strong>使他得以扬长避短</strong>",
                                "Unit 1 例 2 订正译文：结合后文“促使他专心思考”，意译更传神。",
                            ],
                            [
                                "<code>follow a train of thought</code>",
                                "追随一列思想火车",
                                "<strong>进行（长时间的纯抽象）思维</strong>",
                                "Unit 1 例 8：<code>a train of thought</code>＝思路，<code>follow</code> 动态化为“进行”。",
                            ],
                            [
                                "<code>a fair share of...</code>",
                                "公正的份额",
                                "<strong>平常的、一般的</strong>（创造力、常识和判断力都很平常）",
                                "Unit 1 例 9：达尔文自谦语境，<code>fair</code>＝不好不坏的、普通的。",
                            ],
                            [
                                "<code>taste for pictures or music</code>",
                                "对画或音乐的滋味/味觉",
                                "<strong>对绘画、音乐的爱好 / 兴致</strong>",
                                "Unit 1 例 10：<code>taste for sth.</code> 固定表兴趣、嗜好。",
                            ],
                            [
                                "<code>thinking too energetically</code>",
                                "精力充沛地思考（错用褒义）",
                                "<strong>促使我拼命思考（忙碌不休的工作）</strong>",
                                "Unit 1 例 10：与 <code>too</code> 连用且与 <code>giving me pleasure</code> 对比，褒义逆转为无奈/贬义！",
                            ],
                        ],
                    ),
                ],
            ),
            derivation(
                "上下文定词义与定褒贬“三步诊断法”",
                [
                    "<strong>第一诊：查词性（打破惯性）</strong>。看到熟词 <code>very / fair / taste</code>，先看它站在句子什么位置。<code>this + very + 名词</code> 里 <code>very</code> 修饰名词，铁定不是副词“非常”，而是形容词“正是这个”。",
                    "<strong>第二诊：看搭配（找动宾/介词伙伴）</strong>。<code>taste</code> 后面跟 <code>of</code> 多指味道，跟 <code>for</code> 则指“对……的爱好”；<code>follow</code> 搭配 <code>a train of thought</code> 就不能译“跟随”，而要搭配汉语习惯译“进行思维 / 顺着思路想下去”。",
                    "<strong>第三诊：判情感（找对比词与程度副词）</strong>。遇到 <code>too</code>（过度）、<code>instead of giving me pleasure</code>（反义对比）、<code>rain on the day of the picnic</code>（坏事场景），哪怕原词平时是褒义词（<code>energetically</code>、<code>luck</code>），也必须果断切到中性或贬义译法！",
                ],
            ),
            example(
                "课内高频单选双杀：<code>as luck would have it</code> 与 <code>too energetically</code>",
                p(
                    "【句 A】<code>As luck would have it, there was rain on the day of the picnic.</code><br>"
                    "【句 B】<code>Music generally sets me thinking too energetically of what I have been at work on, instead of giving me pleasure.</code>"
                ),
                "两句共同考察“情感色彩随语境翻转”：句 A 盯住后果 <code>rain on the day of the picnic</code>（野餐下雨＝倒霉事）；句 B 盯住否定对照 <code>instead of giving me pleasure</code>（没带来快乐，反而停不下来想工作＝痛苦无奈）。",
                [
                    "<strong>句 A 拆解</strong>：<code>As luck would have it</code> 本身是中性习语“碰巧，命运使然”。如果后文是 <code>nobody was in the building when the explosion occurred</code>（爆炸时楼里没人），就译“<strong>真幸运</strong>”；而本题后文是“野餐那天下雨了”，属于坏事，必须译作“<strong>真不巧，野餐那天下雨了</strong>”。",
                    "<strong>句 B 拆解</strong>：主干 <code>Music sets me thinking of [what I have been at work on]</code>（音乐使我思考我一直在忙的工作）+ 方式状语 <code>too energetically</code> + 对照 <code>instead of giving me pleasure</code>。",
                    "<strong>句 B 反面病句</strong>：“音乐通常让我精力充沛地思考我一直在工作的事情，而不是给我快乐。”——“精力充沛地”是强烈褒义，与“而不是给我快乐”情绪打架！",
                    "<strong>句 B 教材订正满分译文</strong>：<strong>音乐通常不是给我带来快乐，而是促使我拼命思考忙碌不休的工作。</strong>（巧妙运用“不是……而是……”调序，并把 <code>too energetically</code> 译成带疲惫感的“拼命思考”！）",
                ],
                "考场举一反三：遇到判断题说“英语词义的褒贬像汉语一样截然分明，例如 ambition、pride、luxury 只能译为贬义词”，立刻识破这是 Unit 1 P11 原文反改，果断选<strong>错（涂 B）</strong>！",
                tag="课内真题·情感逆转",
            ),
            warn(
                "本讲四大易丢分陷阱",
                [
                    "<strong>陷阱一：把形容词 <code>very</code> 当副词</strong>。<code>this very difficulty</code>、<code>the very next day</code>（就在第二天）、<code>at the very beginning</code>（就在最开始）中的 <code>very</code> 均表强调“正是、恰恰”。",
                    "<strong>陷阱二：孤立看 <code>finish the book</code></strong>。判断题若声称“脱离上下文也能唯一确定 <code>finish</code> 必须译为‘读完’”，必判<strong>错（涂 B）</strong>！",
                    "<strong>陷阱三：忽略 <code>fair</code> 的低估/谦逊义</strong>。<code>a fair share</code> 不是“公平分享”，而是“相当普通/一般般的一份”。",
                    "<strong>陷阱四：混淆 <code>instead of</code> 的译法语序</strong>。英语常把 <code>instead of...</code> 放句末，汉语则习惯前置为“不是……而是……”或“非但没有……反而……”，逻辑立刻通畅。",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>一词多义看伙伴，褒贬反转看对比；<code>very</code> 加名译“正是”，<code>luck</code> 遇雨译“不巧”；<code>fair</code> 自谦是“平常”，<code>too energetically</code> 变“拼命”！</strong>"),
            ),
        ),
        section(
            "et-ch0-s3",
            "第三讲：第 56 题必考热身全文精讲——《Darwin's Intellectual Power》",
            "56题必考",
            intuition(
                "为什么这篇必须逐句啃透？（期末 15 分保底战略）",
                [
                    "考纲明确规定：期末英译汉<strong>第 56 题（15 分，150–180 词）100% 直接选自教材 Unit 1–5 的「翻译热身练习」</strong>！全册只有 5 篇，抽中率高达 1/5，而且 Unit 1 里的 <code>this very difficulty</code>、<code>compensating advantage</code>、<code>follow a train of thought</code>、<code>fair</code>、<code>taste</code>、<code>too energetically</code> 更是<strong>单选题的直接题源</strong>。",
                    "这篇文章节选自达尔文晚年自传，语言风格典雅严谨，充满了维多利亚时代的<strong>长修饰、插入语、宾补前置倒装与双重自谦</strong>。只要把这上下两段彻底吃透，你不仅能稳拿第 56 题 15 分，还能连带拿下 Unit 1 全部单选与判断题！",
                ],
            ),
            principle(
                "全文核心结构与高频采分短语总览",
                [
                    "全文分两大部分：<strong>上半段（Part 1）</strong>写达尔文自谦表达能力、领悟力、纯抽象思维、数学与记忆力的不足；<strong>下半段（Part 2）</strong>以 <code>On the other hand</code> 转折，反驳批评者说他“没有推理能力”，并以《物种起源》为证，最后慨叹晚年丧失艺术爱好对幸福、智力与道德的损害。",
                    table(
                        ["原文难点片段", "语法拆解与玄机", "官方满分采分译法"],
                        [
                            [
                                "<code>experienced much difficulty in expressing himself clearly and concisely</code>",
                                "抽象名词 <code>difficulty</code> 转动词结构，避免“经历了许多困难”",
                                "<strong>总是感到很难清晰扼要地表达自己的意思</strong>",
                            ],
                            [
                                "<code>disclaimed the possession of any great quickness of apprehension or wit, such as distinguished Huxley</code>",
                                "<code>disclaim</code>＝否认；<code>distinguish</code>＝使卓越、使出众",
                                "<strong>否认自己具有像赫胥黎那样卓越的敏锐领悟力和智慧</strong>",
                            ],
                            [
                                "<code>for which reason he felt certain that he never could have succeeded with mathematics</code>",
                                "非限制性定语从句顺译转因果",
                                "<strong>由于这一原因，他认定自己在数学方面根本不可能有什么作为</strong>",
                            ],
                            [
                                "<code>So poor in one sense was it that...</code>",
                                "<code>So + adj.</code> 前置引发部分倒装，<code>it</code> 指代前句 <code>his memory</code>",
                                "<strong>从某种程度上可以说记忆力很差，差得连一个日期、一行诗句也从来记不住几天</strong>",
                            ],
                            [
                                "<code>did not accept as well founded the charge made by some of his critics that, while he was a good observer, he had no power of reasoning</code>",
                                "<strong>超级难句！</strong><code>accept [the charge] as well founded</code> 因宾语过长而将宾补 <code>as well founded</code> 前置；<code>while</code> 表让步“尽管”；<code>that</code> 引导同位语从句解释 <code>the charge</code>",
                                "<strong>某些人指责他说，尽管他善于观察，但却没有推理能力。而他却不接受这种说法，认为它没有根据。</strong>",
                            ],
                            [
                                "<code>one long argument from the beginning to the end, and has convinced many able men</code>",
                                "<code>argument</code> 在此不是“争吵”，而是“论证/论著”；<code>able men</code>＝能人志士",
                                "<strong>是一部长篇大论，他的论述已为很多能人志士所信服</strong>",
                            ],
                            [
                                "<code>No one, he submits, could have written it without possessing some power of reasoning.</code>",
                                "<code>he submits</code> 插入语提前作主句；<code>No one... without...</code> 双重否定",
                                "<strong>他认为，任何一个没有推理能力的人是绝不可能写出这样的著作的。</strong>",
                            ],
                            [
                                "<code>injurious to the intellect, and more probably to the moral character</code>",
                                "递进对比：<code>might possibly... and more probably...</code>",
                                "<strong>不仅会丧失快乐，而且还可能会伤及智力，甚至还可能会危及道德品质</strong>",
                            ],
                        ],
                    ),
                ],
            ),
            diagram(
                "Part 2 压轴长难句拆解图（did not accept as well founded the charge...）",
                r"""
主干倒装还原：
  he did not accept [the charge (...)] [as well founded]
  └── 宾语太长，英语为了头轻脚重，把宾补 as well founded 提前到 the charge 前面！

同位语从句拆解：
  the charge (made by some of his critics)
       └─ that [while he was a good observer, he had no power of reasoning]
                └─ while = 尽管（让步，不是“当……时”！）

汉译“先事后评”重组：
  ① 先交代批评内容：某些人指责他说，尽管他善于观察，但却没有推理能力。
  ② 再亮达尔文态度（拆译宾补）：而他却不接受这种说法，认为它没有根据。
""",
                "遇到 accept / consider / regard + as + 形容词 + 超长宾语，立即识破“宾补前置”！",
            ),
            derivation(
                "《Darwin's Intellectual Power》两段完整官方参考译文对照背诵",
                [
                    "<strong>【上半段 Part 1 官方译文】</strong>达尔文在他的自传中极其谦逊地谈到自己的智力状况。他指出他总是感到很难清晰扼要地表达自己的意思。但他相信，或许正是这种语言表达上的困难使他得以扬长避短，促使他长时间专心地思考要说的每一句话，从而能察觉到在推理过程中、在自己亲眼观察中的某些失误。他否认自己具有像赫胥黎那样卓越的敏锐领悟力和智慧。他还坚称，自己的能力十分有限，难以进行长时间的纯抽象思维。由于这一原因，他认定自己在数学方面根本不可能有什么作为。他的记忆力也被形容为“广泛但很模糊”。从某种程度上可以说记忆力很差，差得连一个日期、一行诗句也从来记不住几天。",
                    "<strong>【下半段 Part 2 官方译文】</strong>另一方面，某些人指责他说，尽管他善于观察，但却没有推理能力。而他却不接受这种说法，认为它没有根据。他认为这样的指责是不符合事实的，因为《物种起源》是一部长篇大论，他的论述已为很多能人志士所信服。他认为，任何一个没有推理能力的人是绝不可能写出这样的著作的。他更愿意这样说：“我认为我的创造力、常识和判断力都很平常，与一般成功的律师或医生相差无几，但绝无任何过人之处。”在生命的最后一年里他说：“我对绘画、音乐的爱好也几乎丧失殆尽。音乐通常不是给我带来快乐，而是促使我拼命思考忙碌不休的工作。”达尔文深信，失去这些爱好不仅会丧失快乐，而且还可能会伤及智力，甚至还可能会危及道德品质。",
                ],
                ordered=False,
            ),
            example(
                "热身全文两大高危长句现场拆译演练",
                p(
                    "请独立拆译以下两句（Unit 1 热身最易扣分句）：<br>"
                    "① <code>He believes that this very difficulty may have had the compensating advantage of forcing him to think long and intently about every sentence, and thus enabling him to detect errors in reasoning and in his own observations.</code><br>"
                    "② <code>On the other hand, he did not accept as well founded the charge made by some of his critics that, while he was a good observer, he had no power of reasoning.</code>"
                ),
                "句①抓住 <code>of</code> 后两个并列动名词（<code>forcing... and thus enabling...</code>）拆成流水短句；句②先还原 <code>accept [the charge] as well founded</code> 并先译出 <code>the charge</code> 的具体内容，避免汉语宾语长达 30 字。",
                [
                    "<strong>句①反面病句</strong>：“他相信这个非常困难可能拥有强迫他长时间专注思考每句话从而使他能够发现推理和自己观察中错误的补偿优势。”——典型“大长定语压顶”，一口气念不完！",
                    "<strong>句①步步重组</strong>：<code>this very difficulty</code>→或许正是这种语言表达上的困难；<code>may have had the compensating advantage</code>→使他得以扬长避短；<code>of forcing...</code> 化静为动顺译→促使他长时间专心地思考要说的每一句话；<code>and thus enabling...</code>→从而能察觉到在推理过程中、在自己亲眼观察中的某些失误。",
                    "<strong>句②反面病句</strong>：“另一方面，他没有接受作为良好基础的一些批评家提出的当他是一个好观察者时他没有推理能力的指控。”——错把 <code>while</code> 译成时间，错把 <code>as well founded</code> 死译成“良好基础”。",
                    "<strong>句②步步重组</strong>：先把 <code>the charge</code> 展开成独立前句“另一方面，某些人指责他说，尽管他善于观察，但却没有推理能力”；再承接主句+宾补拆译“而他却不接受这种说法，认为它没有根据”。",
                ],
                "自测验收：遮住参考译文，口译 <code>extensive, but hazy</code>（广泛但很模糊）、<code>he submits</code>（他认为）、<code>not... in any higher degree</code>（绝无任何过人之处），全部顺畅即算过关！",
                tag="第56题必考实战",
            ),
            warn(
                "本篇考场必防 4 处细节扣分点",
                [
                    "<strong><code>argument</code> 误译“争吵”</strong>：此处指《物种起源》整本书是“一部长篇大论 / 严谨的论证”。",
                    "<strong><code>submit</code> 误译“提交”</strong>：<code>he submits</code> 在正式英语中作插入语意为“他认为、他主张”。",
                    "<strong><code>Huxley</code> 专名与《物种起源》书名号</strong>：<code>Huxley</code> 译<strong>赫胥黎</strong>，<code>Origin of Species</code> 必须加书名号译作<strong>《物种起源》</strong>。",
                    "<strong><code>for more than a few days</code> 漏掉否定范围</strong>：与前面 <code>never</code> 呼应，译“从来记不住几天”，不要译成“能记住超过几天”。",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>达尔文自传两大段，前半自谦后反驳；<code>very</code> 正是、<code>fair</code> 平常，<code>accept as well founded</code> 倒装拆两句，<code>while</code> 译“尽管”别出错！</strong>"),
            ),
        ),
    ],

    # =========================================================================
    # CH 1 · Unit 2 分清主从：理顺关系
    # =========================================================================
    1: [
        section(
            "et-ch1-s1",
            "第一讲：英语“形合”大树 vs. 汉语“意合”竹节——长难句破局总纲",
            "底层思维",
            intuition(
                "零基础直觉：为什么看英语长句像走迷宫，写汉语却像竹子一节节推？",
                [
                    "想象一下两种完全不同的建筑方式：<strong>英语句子像一棵枝繁叶茂的参天大树</strong>，有一根笔直粗壮的主干（主语 + 谓语），然后通过各种螺丝钉——连词（<code>which / that / because / although</code>）、介词（<code>with / of / in</code>）、分词（<code>doing / done</code>）——把大大小小的枝杈一层层挂在主干的右边。",
                    "而<strong>汉语句子像一根顺水漂流的竹竿</strong>，一节推着一节，很少用密密麻麻的连接词，而是靠天然的<strong>时间顺序（先发生先说）</strong>和<strong>逻辑顺序（先因后果、先条件后结论）</strong>把短句自然排开。",
                    "理解了这个最底层的语言基因差异，你就懂了为什么教材 Unit 2 的标题叫<strong>“分清主从，理顺关系”</strong>：拿到一个 40 词的英文长句，绝对不能从左到右逐词硬翻，必须先“砍枝找树干”，再“拆树变竹节”！",
                ],
            ),
            principle(
                "核心理论：形合 vs. 意合 & 分清主从三个关键环节（课堂原例 #1 源头）",
                [
                    "<strong>必背课内原话（课堂期末随机例题 #1 单选原句！）</strong>：语言学家一般认为，英语是<strong>“形合”</strong>（hypotaxis）的语言，句子严格地遵守语法规则，句子成分可通过句法结构进行层层分析；而汉语被认为是一种<strong>“意合”</strong>（parataxis）的语言，不受严格的语法约束，也没有固定的句式结构，一般按<strong>时间顺序</strong>或<strong>逻辑顺序</strong>展开。",
                    table(
                        ["对比维度", "英语：形合（Hypotaxis）", "汉语：意合（Parataxis）", "英译汉转换动作"],
                        [
                            [
                                "连接手段",
                                "高度依赖显性语法黏合剂（关系词、连词、介词、非谓语）",
                                "较少用显性连词，依靠语意连贯与流水短句自然衔接",
                                "适当省略多余连接词，或改用汉语四字格、短分句衔接",
                            ],
                            [
                                "展开顺序",
                                "常先抛核心结论（主句），再在后面补充原因、时间、条件与修饰",
                                "严格按<strong>先时后事、先因后果、先条件后结论</strong>推进",
                                "把后置的时间/原因/条件移到前面，结论压轴",
                            ],
                            [
                                "句子形态",
                                "主从分明、一个主句统领多个从句的“大树长句”",
                                "平行并列、节奏轻快的“竹节流水短句”",
                                "化整为零：一个英文长复句常拆成 2–4 个汉语短句",
                            ],
                            [
                                "动词数量",
                                "一个简单句<strong>严格只能有一个谓语动词</strong>，其余动作变非谓语或名词",
                                "允许多个动词连用（连动式），如“买票进站上车找座”",
                                "把英语介词短语、分词、抽象名词重新激活为汉语动词",
                            ],
                        ],
                    ),
                    "教材 Unit 2 提炼出“分清主从”的<strong>三个关键环节</strong>：① <strong>抓主谓结构</strong>（定主干）；② <strong>抓关键信息</strong>（理清时间、地点、人物、事件四大要素）；③ <strong>抓表达方式</strong>（把握句式重心与句间逻辑层次）。",
                ],
            ),
            diagram(
                "形合大树 → 意合竹节 转换示意图",
                r"""
[英语形合大树]
  主干：The saga [of Titanic] (which struck an iceberg and sank in 1912) still fascinates people.
         └─ 主语 ──┴── 介词定语 ──┴────────── 非限制性定语从句 ──────────┘ └─── 谓语+宾语 ───┘

                ▼ ① 抓主谓  ② 抽时间事件  ③ 按时间流水拆竹节 ▼

[汉语意合竹节]
  [节1·时间事件] 1912 年，白星邮轮公司的“泰坦尼克”号在处女航中撞上冰山沉没，
  [节2·核心结论] 这段悲壮传奇至今仍令世人唏嘘不已。
""",
                "先把从句里的早期事件放前面交代，再让主句结论自然落地！",
            ),
            derivation(
                "唐静“拆分与组合”+ 教材三环节标准操作流程",
                [
                    "<strong>Step 1：标出所有“断句信号词”</strong>。一眼圈出 <code>which / who / that</code>、<code>when / because / although</code>、破折号、逗号插入语、分词（<code>packed into...</code>、<code>driven by...</code>）。",
                    "<strong>Step 2：剥离枝叶，锁定主句主谓宾</strong>。把插入语和从句先用括号括起来，剩下那个带核心谓语动词的骨架就是全句灵魂。",
                    "<strong>Step 3：提取四要素（时间/地点/人物/事件）排时间线</strong>。检查修饰语里有没有“先发生”的动作或背景，按汉语习惯往前排。",
                    "<strong>Step 4：化长修饰为独立短句并润色</strong>。不要把 20 字的定语硬塞进“……的”里面，果断拆成两个呼吸顺畅的汉语分句。",
                ],
            ),
            example(
                "教材 Unit 2 译例 1 & 4 · 主谓剥离与分词拆译实战",
                p(
                    "请翻译以下两句教材原例：<br>"
                    "① <code>The saga of the White Star Liner Titanic, which struck an iceberg and sank on its maiden voyage in 1912, continues to fascinate people today.</code><br>"
                    "② <code>The 500 scientists and engineers packed into the control room kept their eyes riveted on a bank of computer monitors.</code>"
                ),
                "句①盯住非限制性定语从句里的 <code>maiden voyage</code>（处女航/首航）与 1912 年事件；句②盯住过去分词短语 <code>packed into the control room</code> 和固定短语 <code>kept their eyes riveted on</code>。",
                [
                    "<strong>句①拆解</strong>：主干是 <code>The saga ... continues to fascinate people today</code>；中间插入的 <code>which</code> 从句交代了 1912 年沉船事件。关键词 <code>maiden voyage</code> 是船舶/航空专词，绝不能死译为“少女的旅行”，必须译为<strong>处女航（首航）</strong>。",
                    "<strong>句①满分译文</strong>：<strong>1912 年，白星邮轮公司的“泰坦尼克”号在处女航中撞上冰山沉没，有关这段经历的传奇故事至今仍令人们着迷。</strong>",
                    "<strong>句②拆解</strong>：主语 <code>The 500 scientists and engineers</code> + 过去分词后置定语 <code>packed into the control room</code>（挤在控制室里）+ 谓语结构 <code>kept their eyes riveted on</code>（把目光紧紧聚集/锁定在……上，<code>rivet</code> 原意“铆钉”，喻目光如铆钉般钉死在屏幕上）+ 宾语 <code>a bank of computer monitors</code>（一排计算机监视器）。",
                    "<strong>句②反面病句</strong>：“被塞进控制室的 500 名科学家和工程师让他们的眼睛用铆钉钉在一银行电脑显示器上。”——死译 <code>riveted</code> 和 <code>bank</code> 闹出大笑话！",
                    "<strong>句②满分译文</strong>：<strong>挤在控制室里的 500 名科学家和工程师把目光紧紧聚集在一排计算机监视器上。</strong>",
                ],
                "注意 <code>a bank of</code> 在科技与工程语境中指“一排、一组（仪表、监视器、电池）”，千万别望文生义译成“银行”！",
                tag="教材原例·高频单选",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    "<strong>课堂原例 #1 切勿倒置</strong>：英语＝<strong>形合</strong>，汉语＝<strong>意合</strong>。单选干扰项常把顺序颠倒成“意合、形合”，涂卡前务必再瞄一眼空格顺序！",
                    "<strong><code>maiden voyage</code> 固定搭配</strong>：单选原题直接挖空划线，记住＝<strong>处女航 / 首航</strong>，同理 <code>maiden speech</code>＝首次演说。",
                    "<strong>判断题原话辨析</strong>：“汉语作为‘意合’语言，一般按时间顺序或逻辑顺序展开，如先发生的事先说、先因后果、先条件后结论”→ 教材 P22 原话，果断判<strong>对（涂 A）</strong>。",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>英语形合像大树，连词分词满枝挂；汉语意合如竹节，先时先因后结果；破题先砍修饰枝，抓准主谓再分节！</strong>"),
            ),
        ),
        section(
            "et-ch1-s2",
            "第二讲：英语“主句重心”转汉语“句末重心”与考研级真题结构拆译",
            "句法重构",
            intuition(
                "零基础直觉：英语爱“开门见山”，汉语爱“画龙点睛”",
                [
                    "听外国人说话和听中国人说话，最大的节奏反差在<strong>结论放在哪</strong>。老外习惯一上来就把最核心的评价甩出来：“没有什么比这更令人失望的了——就是你拼命努力了半天，结果方案因为预算不够被砍掉了。”结论在<strong>句首</strong>！",
                    "中国人说话习惯层层铺垫：“你辛辛苦苦忙活了大半年，方案却因为预算不足被毙掉了，<strong>还有什么比这更让人失望的呢？</strong>”结论压轴在<strong>句末</strong>！",
                    "这就是教材 Unit 2《抓表达方式》（P25）的精华所在：<strong>英语的句式重心多在主句（或在句首、或在句末），而汉语的句式重心多在句末</strong>。读懂重心移位，长难句瞬间变得服服帖帖。",
                ],
            ),
            principle(
                "核心规则：句式重心转移 + Unit 2 必考考研真题高分结构",
                [
                    "教材 Unit 2 精选了多道 1999 年考研英语翻译经典真题作为核心例句，并且直接进入了期末单选题库，必须逐条吃透：",
                    table(
                        ["核心句型 / 短语（教材出处）", "结构与重心特点", "反面死译陷阱", "地道满分汉译法"],
                        [
                            [
                                "<code>There is nothing more disappointing than...</code>（P25 句式重心）",
                                "英语句首重心（先抛“没有更失望的”）",
                                "没有什么比……更令人失望（头重脚轻）",
                                "<strong>把 <code>than</code> 后具体事件提前交代，句末用“……再没有什么比这更令人失望的了”压轴</strong>",
                            ],
                            [
                                "<code>less through A and more from B</code>（Unit 2 例 7，1999 考研真题）",
                                "英语前轻后重比较结构",
                                "较少通过 A 且更多来自 B（翻译腔）",
                                "<strong>与其说是因为 A，不如说是因为 B</strong> / <strong>主要是由 B 引起，其次是因为 A</strong>",
                            ],
                            [
                                "<code>so blinded by... that they have been accused of...</code>（Unit 2 例 3，1999 考研真题）",
                                "<code>especially those + 分词 + that 从句</code> 夹心插入语",
                                "把 25 个字硬塞在“历史学家”前面作定语",
                                "<strong>独立拆译</strong>：尤其是那些受研究兴趣蒙蔽太深、以致被指责为采用“隧道法”的历史学家",
                            ],
                            [
                                "<code>fall victim to...</code>（Unit 2 例 3）",
                                "固定动宾短语",
                                "摔倒在受害者面前 / 跌落成受害者",
                                "<strong>成为……的牺牲品 / 深受……之害</strong>",
                            ],
                            [
                                "<code>rarely, if ever</code>（Unit 2 练习 <code>eng-ec8</code>）",
                                "让步插入强化否定语气",
                                "很少，如果曾经的话",
                                "<strong>极其难得 / 几乎从未</strong>",
                            ],
                            [
                                "<code>far from being admired</code>（Unit 2 练习 <code>eng-ec8</code>）",
                                "含蓄否定比较",
                                "远离被钦佩",
                                "<strong>非但不受人钦佩，反而……</strong>",
                            ],
                        ],
                    ),
                ],
            ),
            derivation(
                "夹心长难句“剥洋葱三步手术法”（专克考研/六级级长句）",
                [
                    "<strong>第一刀：剥离双逗号“夹心层”</strong>。遇到 <code>主语, especially those ..., 谓语</code>，先跳过双逗号直接把主语和谓语连起来读通核心意思。",
                    "<strong>第二刀：单独解剖“夹心层”内部逻辑</strong>。夹心层里常嵌套 <code>so...that...</code>（如此……以致……）或非谓语短语，先把它翻译成通顺的独立短语或分句。",
                    "<strong>第三刀：决定“前置”还是“后置承接”</strong>。如果夹心层较短（≤12 字），可放主语前；如果超过 15 字，先说出大主语（如“历史学家”），再用逗号引出“尤其是那些……的人，常常……”，既保留原句层次，又不喘不过气！",
                ],
            ),
            example(
                "1999 考研真题双响炮（教材 Unit 2 例 3 & 例 7 完整剖析）",
                p(
                    "请将下面两道教材 Unit 2 重点真题例句译为地道汉语：<br>"
                    "① <code>Interest in historical methods has arisen less through external doubts and more from internal quarrels among historians themselves.</code><br>"
                    "② <code>Historians, especially those so blinded by their research interests that they have been accused of \"tunnel method,\" frequently fall victim to the \"technicist fallacy.\"</code>"
                ),
                "句①锁定 <code>less through... and more from...</code> 的“与其说……不如说……”关联框架；句②先抓主干 <code>Historians frequently fall victim to the \"technicist fallacy\"</code>，再处理中间的 <code>especially those so...that...</code> 夹心层。",
                [
                    "<strong>句①主干</strong>：<code>Interest in historical methods has arisen</code>（人们对历史研究方法产生兴趣）。",
                    "<strong>句①原因关联转化</strong>：<code>less through external doubts</code>（外界的怀疑）+ <code>and more from internal quarrels among historians themselves</code>（历史学家内部的争论）。套用关联模板“与其说……不如说……”或“主要是由于……，其次是因为……”。",
                    "<strong>句①满分译文</strong>：<strong>人们对历史研究方法产生了兴趣，与其说是因为外界的怀疑，不如说是因为历史学家内部的争论。</strong>（或：……主要是由历史学家内部的争论引起的，其次才是由于外界的怀疑。）",
                    "<strong>句②主干</strong>：<code>Historians ... frequently fall victim to the \"technicist fallacy.\"</code>（历史学家常常成为“唯技术论谬误”的牺牲品）。",
                    "<strong>句②夹心层剥离</strong>：<code>especially those so blinded by their research interests that they have been accused of \"tunnel method\"</code> → 尤其是那些被自身研究兴趣蒙蔽太深、甚至被指责为采用“管窥法（隧道法）”的人。注意 <code>fall victim to</code> 译“成为……的牺牲品”。",
                    "<strong>句②满分译文</strong>：<strong>历史学家，尤其是那些因沉溺于自身研究兴趣而视野受限、甚至被指责为采用“隧道法”的人，常常会成为“唯技术论谬误”的牺牲品。</strong>",
                ],
                "联动检查 Unit 2 汉译英《汉朝》（2015.6 六级真题）：汉语习惯按时间流水写“公元 100 年，中国第一部字典编撰完成”，英译时反向运用英语重心与无灵主语：<code>100 A.D. witnessed the completion of the first Chinese dictionary...</code>，瞬间拉高作文与翻译档次！",
                tag="考研真题·课内单选",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    "<strong>判断题必防重心颠倒</strong>：“英语和汉语的句式重心完全一致，通常都习惯把最重要的结论放在句首开门见山”→ <strong>错（涂 B）</strong>！正确原话：英语重心多在<strong>主句（或在句首、或在句末）</strong>，汉语重心多在<strong>句末</strong>。",
                    "<strong><code>less A and more B</code> 切勿漏掉轻重关系</strong>：不要译成“没有 A 只有 B”，两者都存在，只是 B 比 A 更主要！",
                    "<strong><code>tunnel method</code> / <code>technicist fallacy</code> 带引号专词</strong>：保留双引号，直译加意领即可，重点采分点在前面的 <code>so blinded by</code> 与谓语 <code>fall victim to</code>。",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>英语重心在主句，首尾皆可放重点；汉语重心落句末，层层铺垫后点题；<code>less... more...</code> 与其不如，<code>fall victim to</code> 牺牲品！</strong>"),
            ),
        ),
        section(
            "et-ch1-s3",
            "第三讲：第 56 题必考热身全文精讲——《The Travelers to North America》",
            "56题必考",
            intuition(
                "全文脉络鸟瞰：一部三段式“美国诞生微缩史”",
                [
                    "《The Travelers to North America（北美洲移民潮）》是教材 Unit 2「翻译热身练习」原文，属于<strong>期末第 56 题（15 分）五大必考候选篇目之一</strong>！",
                    "文章结构极其工整，完美示范了 Unit 2“分清主从、理顺关系”的精髓：<strong>第一段</strong>写 17–18 世纪欧洲移民潮席卷美洲、从荒野开国；<strong>第二段</strong>写催生美国的两股力量与各国移民越过大西洋移植传统；<strong>第三段</strong>以 <code>But</code> 转折，写美洲本土条件与民族融合最终塑造出崭新的美国社会模式。",
                ],
            ),
            principle(
                "全文核心长难句与高频采分短语全解析",
                [
                    "本篇最大难度在于<strong>破折号同位插入语</strong>、<strong>地点状语前置全倒装</strong>以及<strong>三个超长并列主语</strong>，考前必须把下表 8 处硬骨头逐个啃掉：",
                    table(
                        ["原文难点片段", "语法拆解与难点", "官方满分采分译法"],
                        [
                            [
                                "<code>Within the span of a hundred years, in the seventeenth and early eighteenth centuries, a tide of emigration—one of the great folk wanderings of history—swept from Europe to America.</code>",
                                "破折号插入语太长，硬塞在“移民潮”前会堵车，官方译文<strong>拆成独立第二句</strong>！",
                                "<strong>17 世纪及 18 世纪初的一百年的跨度中，移民潮从欧洲席卷美洲。这是历史上的一次大规模民众迁移。</strong>",
                            ],
                            [
                                "<code>driven by powerful and diverse motivation, built a nation out of a wilderness and, by its nature, shaped the character and destiny of an uncharted continent</code>",
                                "过去分词短语前置表原因；<code>uncharted</code>＝地图上未标明的→未知的",
                                "<strong>在各种不同动机的强力驱使下，这场运动从荒野中开创出一个国家，并且从本质上塑造了这一未知大陆的特质和命运。</strong>",
                            ],
                            [
                                "<code>The United States is the product of two principal forces—... and ...</code>",
                                "静态系表 <code>is the product of</code> 化静为动转为“催生”，再用“一是……二是……”展开",
                                "<strong>有两股主要力量催生了美国的诞生：一是欧洲各国移民及其各种思想、风俗和民族特性；二是这一新国家对改变上述各种特性所产生的影响。</strong>",
                            ],
                            [
                                "<code>Of necessity, colonial America was a projection of Europe.</code>",
                                "<code>Of necessity</code>＝必然地；<code>projection</code> 原意“投影”，语境引申“缩影”",
                                "<strong>殖民时期的美洲必然就成了欧洲的缩影。</strong>",
                            ],
                            [
                                "<code>Across the Atlantic came successive groups of Englishmen... who attempted to transplant their habits and traditions to the new world.</code>",
                                "地点状语前置引起<strong>完全倒装</strong>（主语 <code>successive groups...</code> 极长被推到后面）；<code>transplant</code>＝移植",
                                "<strong>成群结队的英国人、法国人、德国人、苏格兰人、爱尔兰人、荷兰人、瑞典人，以及许多其他各国移民，陆续越过大西洋来到美洲，试图将他们的各种各样的习惯和传统移植到新大陆。</strong>",
                            ],
                            [
                                "<code>the force of geographic conditions peculiar to America, the interplay of..., and the sheer difficulty of maintaining old-world ways in a raw, new continent caused significant changes</code>",
                                "三大并列名词主语＋后置形容词 <code>peculiar to</code>（特有的）；<code>raw, new continent</code>＝原生状新大陆；结尾用“等诸多因素”收拢",
                                "<strong>但是，美国特有的地理条件的影响力、不同民族间的相互作用，以及在这片原生状新大陆上维持旧秩序的异常艰难等诸多因素引起了显著的变化。</strong>",
                            ],
                            [
                                "<code>gradual and at first scarcely visible</code>",
                                "<code>scarcely</code> 半否定词＝几乎不",
                                "<strong>这些变化是渐进的，起初几乎看不见。</strong>",
                            ],
                            [
                                "<code>a new social pattern which, although it resembled European society in many ways, had a character that was distinctly American</code>",
                                "定语从句内嵌套 <code>although</code> 让步从句，拆成两句更流畅",
                                "<strong>但结果却形成了一个新的社会模式。虽然它在许多方面很像欧洲社会，但却具有一种明显的美国特性。</strong>",
                            ],
                        ],
                    ),
                ],
            ),
            diagram(
                "第二段完全倒装句 + 第三段三并列主语拆解图",
                r"""
[倒装还原]
  Across the Atlantic   came   [successive groups of 7+ nationalities]  (who attempted to transplant...)
  └── 状语前置 ────────┴─ 谓语 ─┴────────────── 超长主语 ───────────────┴──────── 定语从句顺译 ────────┘
  汉译顺序：主语（成群结队的英、法、德……移民） → 谓语+状语（陆续越过大西洋来到美洲） → 目的动作（试图移植……）

[三主语收束]
  主语1：the force of geographic conditions peculiar to America
  主语2：the interplay of the varied national groups upon one another
  主语3：the sheer difficulty of maintaining old-world ways in a raw, new continent
                └── 加收束词“等诸多因素” ──▶ 谓语：caused significant changes（引起了显著的变化）
""",
                "英语多并列长主语译成汉语时，在谓语前补上“等诸多因素”，句子立刻稳如泰山！",
            ),
            derivation(
                "《The Travelers to North America》完整官方参考译文（熟读默写）",
                [
                    "<strong>【第 1 段】</strong>17 世纪及 18 世纪初的一百年的跨度中，移民潮从欧洲席卷美洲。这是历史上的一次大规模民众迁移。在各种不同动机的强力驱使下，这场运动从荒野中开创出一个国家，并且从本质上塑造了这一未知大陆的特质和命运。",
                    "<strong>【第 2 段】</strong>有两股主要力量催生了美国的诞生：一是欧洲各国移民及其各种思想、风俗和民族特性；二是这一新国家对改变上述各种特性所产生的影响。殖民时期的美洲必然就成了欧洲的缩影。成群结队的英国人、法国人、德国人、苏格兰人、爱尔兰人、荷兰人、瑞典人，以及许多其他各国移民，陆续越过大西洋来到美洲，试图将他们的各种各样的习惯和传统移植到新大陆。",
                    "<strong>【第 3 段】</strong>但是，美国特有的地理条件的影响力、不同民族间的相互作用，以及在这片原生状新大陆上维持旧秩序的异常艰难等诸多因素引起了显著的变化。这些变化是渐进的，起初几乎看不见。但结果却形成了一个新的社会模式。虽然它在许多方面很像欧洲社会，但却具有一种明显的美国特性。",
                ],
                ordered=False,
            ),
            example(
                "热身长句 + Unit 2 课外第 57 题联动演练",
                p(
                    "① 拆译热身压轴句：<code>But the result was a new social pattern which, although it resembled European society in many ways, had a character that was distinctly American.</code><br>"
                    "② 联动 Unit 2 练习句（<code>eng-ec8</code>）：<code>The specialist is venerated; the versatile person, far from being admired, is more often regarded with suspicion.</code>"
                ),
                "句①破解“定语从句包让步从句”的嵌套迷宫，果断切两句；句②抓分号前后对比（专家 vs 多面手）及 <code>far from being admired</code> 含蓄否定。",
                [
                    "<strong>句①反面病句</strong>：“但结果是一个虽然在许多方面像欧洲社会但有一个明显美国特征的新社会模式。”——长达 27 字的前置定语把“新社会模式”压得喘不过气！",
                    "<strong>句①拆句推演</strong>：第一句先落核心结论 <code>But the result was a new social pattern</code> → “但结果却形成了一个新的社会模式。”第二句用代词“它”接住 <code>which</code>，顺译让步与转折 → “虽然它在许多方面很像欧洲社会，但却具有一种明显的美国特性。”",
                    "<strong>句②拆解</strong>：<code>venerated</code>＝受人崇敬；<code>versatile person</code>＝多面手/通才；<code>far from being admired</code>＝非但不受人钦佩；<code>regarded with suspicion</code>＝常常不为人所信服（被怀疑）。",
                    "<strong>句②满分译文</strong>：<strong>受人崇敬的是专家；而多面手非但不受人钦佩，反而常常不为人所信服。</strong>",
                ],
                "回查 <code>eng-ec8</code> 结尾句：<code>But this has not been achieved without considerable cost.</code> 双重否定（<code>not... without</code>）不要死译“没有巨大代价没实现”，而要化作强肯定：“但这是付出了相当大的代价才换来的。”",
                tag="第56/57题双练",
            ),
            warn(
                "本篇考场必防 4 处细节扣分点",
                [
                    "<strong><code>projection</code> 误译“项目/投射”</strong>：结合“殖民时期的美洲”与“欧洲”的关系，应译作<strong>欧洲的缩影</strong>。",
                    "<strong><code>raw, new continent</code> 误译“生的新大陆”</strong>：<code>raw</code> 指未经开发雕琢的原始状态，官方译文作<strong>原生状新大陆</strong>（译“未开发的荒蛮新大陆”也可得高分，但切忌译“生的”）。",
                    "<strong>民族名词切勿漏译或拼混</strong>：<code>Scots</code>（苏格兰人）、<code>Irishmen</code>（爱尔兰人）、<code>Dutchmen</code>（荷兰人，注意不是德国人！德国人是 <code>Germans</code>）、<code>Swedes</code>（瑞典人）。",
                    "<strong><code>Of necessity</code> 勿漏译</strong>：等同于 <code>necessarily</code>，译作<strong>必然</strong>。",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>北美移民三段论：破折插入拆独句，越洋倒装复正序，三主并列补“诸因”，<code>projection</code> 缩影 <code>raw</code> 原生！</strong>"),
            ),
        ),
    ],

    # =========================================================================
    # CH 2 · Unit 3 选词用字：三个依据
    # =========================================================================
    2: [
        section(
            "et-ch2-s1",
            "第一讲：英汉词字三种对应关系与“构词法 + 语境搭配”选词术",
            "词汇系统",
            intuition(
                "零基础直觉：为什么背了四六级词汇书，还是翻不对 <code>run</code> 和 <code>book</code>？",
                [
                    "如果把英语词汇库和汉语词汇库画成两个圆圈，绝大多数同学误以为它们是“一对一贴纸”——<code>book</code> 贴“书”，<code>run</code> 贴“跑”。实际上，英汉词汇更像<strong>两张网眼大小不同的渔网</strong>：有的词刚好严丝合缝（比如 <code>oxygen = 氧</code>），但 90% 的常用词只重合了一小块，其余部分各管各的！",
                    "比如 <code>book</code>：看书时是“书”，但 <code>a book of matches</code> 是一盒火柴（因为火柴本像小书一样翻开），<code>to cook the books</code> 竟然是“做假账”（<code>books</code> 指账簿，把账簿“炒熟篡改”就是做假账）！",
                    "所以 Unit 3 直接交给你一把万能选词三棱镜：<strong>确定英语词义的三个依据——① 构词法、② 上下文语境或词语搭配、③ 不同学科或专业类型</strong>。死套词典第一条释义，是翻译最大忌讳！",
                ],
            ),
            principle(
                "核心理论：英汉词字三种对应关系 & 选词前两大依据（单选判断必考）",
                [
                    table(
                        ["对应类型", "普及程度与范围", "教材经典原例", "翻译处理对策"],
                        [
                            [
                                "<strong>完全对应</strong>",
                                "较少，多见于专有名词、自然事物与科技术语",
                                "<code>Beijing</code>（北京）、<code>hydrogen</code>（氢）、<code>January</code>（一月）",
                                "直接对等直译即可。",
                            ],
                            [
                                "<strong>部分对应</strong>",
                                "<strong>最为普遍！</strong>（单选必考题）",
                                "<code>book</code>：a book of matches（<strong>一盒火柴</strong>）、a book-keeper（<strong>簿记员</strong>）、to cook the books（<strong>做假账</strong>）",
                                "必须结合搭配与上下文，在词义网中锁定精准义项。",
                            ],
                            [
                                "<strong>无对应词</strong>",
                                "较少，多为文化特有概念或年龄称谓",
                                "<code>teenager</code>（13–19 岁青少年）、<code>yin / yang</code>（阴/阳）、<code>kowtow</code>（磕头）",
                                "采用<strong>解释</strong>、<strong>音译</strong>或<strong>音译加解释</strong>三种方法。",
                            ],
                        ],
                    ),
                    "<strong>依据一：构词法</strong>——利用词根词缀（如 <code>tele-</code> 远程、<code>-able</code> 可……的、<code>un-</code> 否定）与合成结构推敲生词本义；<strong>依据二：上下文语境或词语搭配</strong>——同一核心动词/名词遇上不同搭配，中文必须彻底换字！教材 P36–37 重点给出 <code>tension</code> 与 <code>run</code> 两大超级例词：",
                    table(
                        ["教材核心多义词", "英文原例（Unit 3 P36–37）", "精准搭配汉译", "易错死译提醒"],
                        [
                            [
                                "<code>tension</code>",
                                "<code>Tension is building up.</code>（4 种不同语境）",
                                "国际政治→<strong>形势紧张起来</strong>；力学→<strong>张力在增大</strong>；电学→<strong>电压在增加</strong>；医学→<strong>血压在增高</strong>",
                                "判断题原题（<code>eng-j10</code>）！牢记 4 种译法全对。",
                            ],
                            [
                                "<code>run</code>（例⑫）",
                                "<code>The butter will run if you put it near the fire.</code>",
                                "把黄油放在火旁，它会<strong>融化</strong>。",
                                "单选原题（<code>eng-s23</code>）！切勿选“奔跑/运转”。",
                            ],
                            [
                                "<code>run dry</code>",
                                "<code>The river has run dry.</code>",
                                "这条河已经<strong>干涸</strong>了。",
                                "<code>run + 形容词</code> 表变成某种状态。",
                            ],
                            [
                                "<code>run for</code>",
                                "<code>The insurance runs for another month.</code>",
                                "这份保险还有一个月<strong>有效</strong>。",
                                "表示合同、法律、票据持续有效。",
                            ],
                            [
                                "<code>be run down</code>",
                                "<code>The coal industry is being run down.</code>",
                                "煤矿工业正<strong>逐步停产 / 缩减规模</strong>。",
                                "单选原题（<code>eng-s24</code>）！不是“向下跑”或“被车撞倒”。",
                            ],
                            [
                                "<code>heavy</code>（课外高频）",
                                "<code>a heavy smoker / heavy rain / heavy traffic</code>",
                                "<strong>烟瘾很大的人（老烟枪）</strong> / 大雨 / 交通拥挤",
                                "判断题原题（<code>eng-j31</code>）！切勿译“体重很重的吸烟者”。",
                            ],
                        ],
                    ),
                ],
            ),
            derivation(
                "面对熟词怪义时的“搭配解锁三步法”",
                [
                    "<strong>Step 1：看主语的物理/社会属性</strong>。主语是 <code>butter</code>（黄油）且条件是 <code>near the fire</code>（靠近火），黄油遇火不会“跑步”，只能<strong>融化</strong>；主语是 <code>coal industry</code>（煤矿工业），<code>run down</code> 只能是<strong>逐步停产/萎缩</strong>。",
                    "<strong>Step 2：看动宾或形名组合习惯</strong>。英语用 <code>heavy</code> 泛表“程度重、量大”，而汉语要按名词分家：修饰雨译“倾盆/大”，修饰烟民译“烟瘾大”，修饰课业译“繁重”，修饰睡眠译“沉”。",
                    "<strong>Step 3：遇文化空缺果断三选一</strong>。碰到英汉“无对应词”（如 <code>teenager</code>、<code>yin</code>），按“能意释先解释，文化专名用音译，怕读者不懂用音译加解释（如 <code>tofu</code> 豆腐、<code>kungfu</code> 中国功夫）”处理。",
                ],
            ),
            example(
                "课内高频单选连击：<code>book</code>、<code>run</code> 与 <code>heavy</code> 语境选词",
                p(
                    "请判断并翻译以下三句中的划线表达：<br>"
                    "① <code>The accountant was arrested for ==cooking the books==.</code><br>"
                    "② <code>The butter will ==run== if you put it near the fire.</code><br>"
                    "③ <code>The coal industry is being ==run down==.</code>"
                ),
                "立刻激活 Unit 3“部分对应”与“上下文搭配”思维：问自己“会计对账簿做什么会被捕？”“黄油靠近火会发生什么物理变化？”“煤矿行业被 run down 是什么经济状态？”",
                [
                    "<strong>句①剖析</strong>：<code>accountant</code>（会计）+ <code>arrested</code>（被捕）锁定财务犯罪语境，<code>books</code> 指账簿，<code>cook the books</code> 固定意译为<strong>做假账</strong>（整句：这名会计因做假账被捕）。",
                    "<strong>句②剖析</strong>：主语 <code>butter</code>（黄油）遇热呈流动态，<code>run</code> 从“流动”引申为<strong>融化</strong>（整句：如果把黄油放在火旁，它就会融化）。",
                    "<strong>句③剖析</strong>：<code>run down</code> 修饰发条是“停摆”，修饰人健康是“精力耗竭”，修饰 <code>coal industry</code>（工业部门）在教材 Unit 3 P37 明确译作<strong>逐步停产 / 缩减规模</strong>（整句：煤矿工业正逐步停产）。",
                ],
                "自测变式：<code>The colors in this shirt ran in the wash.</code> → 结合“衬衫在洗的时候”，<code>ran</code> 意为“<strong>褪色 / 串色</strong>”！",
                tag="教材原例·高频单选",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    "<strong>单选必考：哪种对应最普遍？</strong> 答案唯一为<strong>部分对应</strong>（不要误选完全对应）。",
                    "<strong>单选必考：“三个依据”不包括哪项？</strong> 教材三依据是①构词法、②上下文语境或词语搭配、③不同学科或专业类型；凡出现“一律以词典第一条释义为准”即为错误选项。",
                    "<strong>判断题原例核对</strong>：“<code>teenager</code> 和‘阴（yin）’‘阳（yang）’属于无对应词，常采用解释、音译或音译加解释”→ <strong>对（涂 A）</strong>；“<code>a heavy smoker</code> 译为‘体重很重的吸烟者’符合搭配原则”→ <strong>错（涂 B）</strong>。",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>词字对应三兄弟，部分对应最普遍；构词搭配加学科，莫背词典第一条；黄油遇火 <code>run</code> 融化，煤业 <code>run down</code> 渐停产，会计 <code>cook books</code> 做假账！</strong>"),
            ),
        ),
        section(
            "et-ch2-s2",
            "第二讲：跨学科精准定译——<code>base</code>、<code>cell</code>、<code>set</code> 变色龙全解析",
            "学科术语",
            intuition(
                "零基础直觉：同一个词进不同专业教室，名字就全换了！",
                [
                    "理工科同学对这一点最有体会：你在模电课上听到 <code>base</code>，老师讲的是三极管的<strong>基极</strong>；转头走进化学实验室，<code>acid + base → salt</code>，它成了<strong>碱</strong>；上数学几何课，三角形的 <code>base</code> 是<strong>底边</strong>；玩军事游戏时它又是<strong>基地</strong>。",
                    "为什么英语老喜欢拿一个日常小词去当十几门学科的专业术语？因为英语构词崇尚<strong>旧词赋新义（语义专业化）</strong>。在闭卷不让查词典的期末考场上，<strong>识别句子里的“学科暗号词”</strong>（比如看到 <code>transistor / emitter / collector</code> 就知道是电子学，看到 <code>acid / salt</code> 就知道是化学），就能 100% 精准命中专业术语！",
                ],
            ),
            principle(
                "Unit 3 依据三（学科与专业类型）：四大必背“跨学科变色龙”总表",
                [
                    "下面这张表囊括了 Unit 3 P37–38 全部学科选词核心考点，直接对应期末题库中的 <code>eng-s20</code>、<code>eng-s21</code>、<code>eng-s22</code>、<code>eng-s25</code> 四道高频单选！",
                    table(
                        ["英语单词", "所属学科 / 领域", "句中“学科暗号词”", "精准专业汉译"],
                        [
                            [
                                "<strong><code>base</code></strong>",
                                "<strong>电子学</strong>",
                                "<code>transistor, emitter, collector, electrode</code>",
                                "<strong>基极</strong>（发射极、基极、集电极）",
                            ],
                            [
                                "<strong><code>base</code></strong>",
                                "<strong>化学</strong>",
                                "<code>react with an acid, form a salt</code>",
                                "<strong>碱</strong>（酸碱中和生成盐）",
                            ],
                            [
                                "<strong><code>base</code></strong>",
                                "<strong>机械工程</strong>",
                                "<code>machine, engine, mount, frame</code>",
                                "<strong>底座 / 机座</strong>",
                            ],
                            [
                                "<strong><code>base</code></strong>",
                                "<strong>数学（几何/对数）</strong>",
                                "<code>triangle, altitude, logarithm</code>",
                                "<strong>底边 / 底数</strong>",
                            ],
                            [
                                "<strong><code>base</code></strong>",
                                "<strong>军事 / 棒球</strong>",
                                "<code>military, air force</code> / <code>baseball, home</code>",
                                "<strong>基地</strong> / <strong>垒</strong>",
                            ],
                            [
                                "<strong><code>cell</code></strong>",
                                "<strong>计算机科学</strong>",
                                "<code>memory, bit, address, storage</code>",
                                "<strong>基本存储单元</strong>（单选原题！）",
                            ],
                            [
                                "<strong><code>cell</code></strong>",
                                "<strong>生物学</strong>",
                                "<code>organism, tissue, nucleus, membrane</code>",
                                "<strong>细胞</strong>",
                            ],
                            [
                                "<strong><code>cell</code></strong>",
                                "<strong>电学 / 电化学</strong>",
                                "<code>battery, voltage, solar, electrolysis</code>",
                                "<strong>电池 / 电解槽</strong>",
                            ],
                            [
                                "<strong><code>cell</code></strong>",
                                "<strong>植物学 / 监狱</strong>",
                                "<code>pollen, ovary</code> / <code>prison, inmate</code>",
                                "<strong>子房室、花粉囊</strong> / <strong>单人牢房</strong>",
                            ],
                            [
                                "<strong><code>set</code></strong>",
                                "<strong>数学</strong>",
                                "<code>in mathematics, element, subset, abstract</code>",
                                "<strong>集（集合）</strong>（2003 考研 & Unit 5 热身压轴句！）",
                            ],
                            [
                                "<strong><code>power</code></strong>",
                                "<strong>物理 / 数学 / 政治 / 光学</strong>",
                                "<code>watt</code> / <code>exponent</code> / <code>state</code> / <code>lens</code>",
                                "<strong>功率 / 乘方（幂） / 政权（强国） / 放大倍数</strong>",
                            ],
                        ],
                    ),
                ],
            ),
            diagram(
                "“学科暗号词”秒杀专业术语流程图",
                r"""
遇到熟词划线（如 base / cell / set / power / tension）
         │
         ▼
扫描全句抓取【学科暗号词】
  ├── 看见 transistor / emitter / collector ──▶ 电子学 ──▶ base = 基极
  ├── 看见 acid / salt / react              ──▶ 化学   ──▶ base = 碱
  ├── 看见 computer / memory / storage      ──▶ 计算机 ──▶ cell = 基本存储单元
  ├── 看见 mathematics / abstract concept   ──▶ 数学   ──▶ set  = 集（集合）
  └── 看见 politics / diplomacy             ──▶ 政治   ──▶ tension = 紧张局势
""",
                "闭卷考场上不要凭感觉猜，先找句中的专业同伴词锁定学科！",
            ),
            derivation(
                "学科选词“三步定位公式”",
                [
                    "<strong>Step 1：先判文体与主题域</strong>。读完题干第一句话，立刻给句子贴一个“学院标签”（电子/化学/计算机/数学/人类学/经济学）。",
                    "<strong>Step 2：唤醒并列术语族</strong>。同一句中并列的词一定属于同一学科体系——例如 <code>the emitter, the base and the collector</code> 三个电极并列，发射极、集电极一出来，中间必然是<strong>基极</strong>；<code>acid</code>（酸）和 <code>salt</code>（盐）一出现，<code>base</code> 必然是<strong>碱</strong>。",
                    "<strong>Step 3：检验中文行话是否地道</strong>。专业翻译忌讳“外行大白话”，比如计算机内存里不能译“电脑细胞”，必须用规范国标术语<strong>基本存储单元</strong>；数学里不能译“一套”，必须用<strong>集（集合）</strong>。",
                ],
            ),
            example(
                "教材 Unit 3 学科选词三连真题实战（<code>eng-s20</code> / <code>s21</code> / <code>s22</code>）",
                p(
                    "请精准翻译以下三句并说明划线词的学科判定依据：<br>"
                    "① <code>A transistor has three electrodes, the emitter, the ==base== and the collector.</code><br>"
                    "② <code>As we all know, a ==base== reacts with an acid to form a salt.</code><br>"
                    "③ <code>Thus, the anthropological concept of \"culture,\" like the concept of ==\"set\"== in mathematics, is an abstract concept which makes possible immense amounts of concrete research and understanding.</code>"
                ),
                "三句全部出现直白的学科暗号词：句① <code>transistor / electrodes</code>（晶体管/电极）、句② <code>acid / salt</code>（酸/盐）、句③ <code>in mathematics</code>（在数学中）。",
                [
                    "<strong>句①推演</strong>：锁定<strong>电子学科</strong>。<code>transistor</code>＝晶体管，<code>electrodes</code>＝电极，<code>emitter</code>＝发射极，<code>collector</code>＝集电极，故 <code>base</code> 译<strong>基极</strong>。全句译为：<strong>晶体管有三个电极：发射极、基极和集电极。</strong>",
                    "<strong>句②推演</strong>：锁定<strong>化学学科</strong>。<code>reacts with an acid to form a salt</code> 是经典酸碱中和反应，故 <code>base</code> 译<strong>碱</strong>。全句译为：<strong>众所周知，碱与酸反应生成盐。</strong>",
                    "<strong>句③推演</strong>：锁定<strong>数学学科</strong>。该句同时是 2003 年考研英语翻译真题与教材 Unit 5 热身练习《人类学》的最后一句！<code>set</code> 紧跟 <code>in mathematics</code>，必须译为数学术语<strong>集（集合）</strong>；另外注意 <code>makes possible immense amounts of...</code> 属于“宾语过长后置、宾补 <code>possible</code> 前置”，顺译为“使大量的具体研究和认识成为可能”。",
                    "<strong>句③满分译文</strong>：<strong>因此，人类学中的“文化”概念就像数学中“集”的概念一样，是一个抽象概念，它使大量的具体研究和认识成为可能。</strong>",
                ],
                "联动检查：若题目直接问“在计算机科学专业语境中，英语单词 <code>cell</code> 通常应译为？”，四个选项给“细胞 / 电池 / 基本存储单元 / 单人牢房”，直接秒选<strong>基本存储单元</strong>！",
                tag="课内真题·跨学科",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    "<strong><code>base</code> 六义切勿串台</strong>：机械＝底座、化学＝碱、电子＝基极、数学＝底边、军事＝基地、棒球＝垒。选项里一定会把另外三个学科义混进来当干扰项！",
                    "<strong><code>cell</code> 计算机义勿与电学义混淆</strong>：电学是“电池 / 电解槽”，计算机科学是<strong>基本存储单元</strong>，生物才是“细胞”。",
                    "<strong>跨单元联动彩蛋</strong>：Unit 3 里的 <code>set</code>（集）正是 Unit 5 热身原文的压轴句，背熟这一句，既赚 Unit 3 单选 1 分，又赚第 56 题采分点！",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong><code>base</code> 电子译基极，化学遇酸变成碱，机械底座几何底；<code>cell</code> 生物是细胞，电学电池计存元；数学 <code>set</code> 必译“集”！</strong>"),
            ),
        ),
        section(
            "et-ch2-s3",
            "第三讲：第 56 题必考热身全文精讲——《Mental Health》",
            "56题必考",
            intuition(
                "为什么《Mental Health》是 5 篇热身里“最容易写顺、也最容易翻出翻译腔”的一篇？",
                [
                    "单看生词，《Mental Health（心理健康）》不像《达尔文的智力》那样古雅难啃，几乎都是四级熟词：<code>birthright</code>、<code>built into</code>、<code>go anywhere</code>、<code>take ourselves too seriously</code>、<code>bigger picture</code>、<code>work out</code>。",
                    "但恰恰因为全是熟词组成的<strong>英语地道习语与比喻句</strong>，零基础同学最容易一脚踩进“逐字直译”的泥坑——比如把 <code>doesn't go anywhere</code> 翻成“哪儿也不去”，把 <code>see the bigger picture</code> 翻成“看更大的图片”，把 <code>things will work out</code> 翻成“事情会锻炼/工作出来”，瞬间把一篇温暖优美的散文翻成笑话！",
                ],
            ),
            principle(
                "全文两大段落主线与 10 大必背采分习语表",
                [
                    "<strong>第一段</strong>用两个精妙比喻（身体免疫系统 + 乌云后的太阳）阐明“心理健康不是学来的，而是与生俱来、随时可以唤醒复原的”；<strong>第二段</strong>界定心理健康的本质（自尊、自信、信任常识、透视生活、天生乐观）。",
                    table(
                        ["原文高频习语 / 难点句", "直译病句（千万别写！）", "官方满分采分译法"],
                        [
                            [
                                "<code>Mental health is our birthright.</code>",
                                "心理健康是我们的出生权。",
                                "<strong>心理健康是我们与生俱来的权利。</strong>",
                            ],
                            [
                                "<code>it is built into us in the same way that our bodies know how to heal a cut or mend a broken bone</code>",
                                "它被建在我们里面就像身体修补切口或修理坏骨头。",
                                "<strong>因为它与生俱来，正如我们的身体知道如何愈合伤口、修复骨折那样。</strong>",
                            ],
                            [
                                "<code>can't be learned, only reawakened</code>",
                                "不能被学习，只能被重新醒来。",
                                "<strong>心理健康不是学到的，只能重新唤醒。</strong>（被动转主动/“是……的”）",
                            ],
                            [
                                "<code>gain access to it ... remain hidden from us</code>",
                                "获得通向它的入口……保持向我们隐藏。",
                                "<strong>不知道如何获得它，心理健康就会一直隐藏不露。</strong>",
                            ],
                            [
                                "<code>Our mental health doesn't go anywhere</code>",
                                "我们的心理健康哪儿也不去。",
                                "<strong>健康的心理其实一直都没离开我们</strong>（反说正译/语境引申！）",
                            ],
                            [
                                "<code>fully capable of being restored in an instant</code>",
                                "完全有能力在一个瞬间被恢复。",
                                "<strong>完全能够在一瞬间复原如初。</strong>（四字格极佳！）",
                            ],
                            [
                                "<code>have perspective on our lives</code>",
                                "对我们的生活有透视法/视角。",
                                "<strong>它使我们能透视自己的生活</strong>",
                            ],
                            [
                                "<code>not take ourselves too seriously</code>",
                                "不要太认真地拿自己。",
                                "<strong>不把自己太当回事</strong>",
                            ],
                            [
                                "<code>laugh at ourselves</code>",
                                "嘲笑我们自己（偏贬义）。",
                                "<strong>自嘲自乐</strong>（语境偏褒义乐观！）",
                            ],
                            [
                                "<code>see the bigger picture, and to see that things will work out</code>",
                                "看见更大的图画，并且看见事情会工作出来。",
                                "<strong>着眼大局，并相信问题终会迎刃而解。</strong>",
                            ],
                        ],
                    ),
                ],
            ),
            diagram(
                "第二段并列不定式“排比化四字格”升级路线图",
                r"""
原句骨架：
  It allows us to have perspective on our lives
     —— the ability
         ├─ (1) to not take ourselves too seriously  ──▶ 不把自己太当回事
         ├─ (2) to laugh at ourselves                ──▶ 自嘲自乐
         ├─ (3) to see the bigger picture            ──▶ 着眼大局
         └─ (4) to see that things will work out     ──▶ 并相信问题终会迎刃而解

关键技巧：
  英语用一个抽象名词 the ability 统领 4 个 to do 后置定语；
  汉译化静为动：将 the ability 转为“使我们可以……”，让 4 个动宾短语形成铿锵有力的排比！
""",
                "遇到 the ability to A, to B, to C, and to D，把名词 ability 拆成“使我们可以 + 动词排比”！",
            ),
            derivation(
                "《Mental Health》完整官方参考译文（第 56 题 15 分逐字核对）",
                [
                    "<strong>【第 1 段】</strong>心理健康是我们与生俱来的权利。我们不必学习如何保持健康的心理，因为它与生俱来，正如我们的身体知道如何愈合伤口、修复骨折那样。心理健康不是学到的，只能重新唤醒。它就像身体免疫系统，在压力下或缺乏营养或锻炼时可能会削弱，但从未离开我们。要是我们不明白心理健康的价值，不知道如何获得它，心理健康就会一直隐藏不露。健康的心理其实一直都没离开我们，就像乌云后面的太阳，有时会看不见它，但完全能够在一瞬间复原如初。",
                    "<strong>【第 2 段】</strong>心理健康是一颗包含自尊的种子——也是一种自信以及信任自己常识的能力。它使我们能透视自己的生活——使我们可以不把自己太当回事、自嘲自乐、着眼大局，并相信问题终会迎刃而解。这是一种天生的乐观精神，不学就会。",
                ],
                ordered=False,
            ),
            example(
                "热身全文两大高危比喻句实战拆译",
                p(
                    "① <code>Our mental health doesn't go anywhere; like the sun behind a cloud, it can be temporarily hidden from view, but it is fully capable of being restored in an instant.</code><br>"
                    "② <code>It allows us to have perspective on our lives—the ability to not take ourselves too seriously, to laugh at ourselves, to see the bigger picture, and to see that things will work out. It's a form of innate or unlearned optimism.</code>"
                ),
                "句①抓住“乌云蔽日”的画面感，处理 <code>doesn't go anywhere</code> 的语境意译和 <code>being restored</code> 的主动化四字格；句②处理四个并列不定式的连贯节奏以及收尾 <code>innate or unlearned</code> 的同义顺译。",
                [
                    "<strong>句①拆解</strong>：分号前 <code>doesn't go anywhere</code> 结合上句 <code>never leaves us</code>，表达的是“从未消失、一直陪伴”，故译“健康的心理其实一直都没离开我们”；<code>temporarily hidden from view</code> 被动转无主句“有时会看不见它”；<code>capable of being restored in an instant</code> 化繁为简为“完全能够在一瞬间复原如初”。",
                    "<strong>句①满分译文</strong>：<strong>健康的心理其实一直都没离开我们，就像乌云后面的太阳，有时会看不见它，但完全能够在一瞬间复原如初。</strong>",
                    "<strong>句②拆解</strong>：破折号后的 <code>the ability</code> 不硬译“……的能力”，而顺承前面的 <code>allows us to</code> 转为“使我们可以……”；<code>see</code> 出现两次，前者搭配 <code>bigger picture</code> 译“着眼（大局）”，后者接 <code>that</code> 宾语从句译“相信（问题终会迎刃而解）”；尾句 <code>innate or unlearned optimism</code> 若直译“天生的或未学过的乐观”略显冗余，官方译文拆成短句“<strong>这是一种天生的乐观精神，不学就会</strong>”，极其传神！",
                    "<strong>句②满分译文</strong>：<strong>它使我们能透视自己的生活——使我们可以不把自己太当回事、自嘲自乐、着眼大局，并相信问题终会迎刃而解。这是一种天生的乐观精神，不学就会。</strong>",
                ],
                "自测口诀检查：<code>heal a cut</code>（愈合伤口）、<code>mend a broken bone</code>（修复骨折）、<code>immune system</code>（免疫系统）、<code>self-esteem</code>（自尊）、<code>common sense</code>（常识），五个核心搭配一字不错！",
                tag="第56题必考实战",
            ),
            warn(
                "本篇考场必防 4 处细节扣分点",
                [
                    "<strong><code>doesn't go anywhere</code> 死译“哪儿也不去”</strong>：英文口语中 <code>It's not going anywhere</code> 表示“它一直在那儿、不会跑掉/没离开”。",
                    "<strong><code>laugh at ourselves</code> 误译贬义</strong>：在心理健康语境下不是自我羞辱，而是豁达的<strong>自嘲自乐</strong>。",
                    "<strong><code>see</code> 一词两用切勿重复</strong>：<code>see the bigger picture</code>（着眼大局）与 <code>see that things will work out</code>（相信问题终会迎刃而解），两个 <code>see</code> 必须按宾语选不同汉语动词！",
                    "<strong><code>unlearned</code> 误译“没有学问的/无知的”</strong>：此处与 <code>innate</code>（天生的）并列，呼应第一段 <code>can't be learned</code>，意为<strong>不学就会的 / 非后天习得的</strong>！",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>心理健康生来权，伤口骨折自会愈；乌云蔽日复原初，莫太当真笑自己，着眼大局终解难，天生乐观不学成！</strong>"),
            ),
        ),
    ],
}
