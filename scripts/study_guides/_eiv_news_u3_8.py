# -*- coding: utf-8 -*-
"""《大英阅读》精讲模块：报刊英语 Unit 3 & Unit 8（ch=0, 1，共 6 讲）"""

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

CHAPTERS_NEWS_U3_8: dict[int, list[dict]] = {
    # =========================================================================
    # CH 0 · 报刊英语 Unit 3 · Immigration（硬新闻与评论）
    # =========================================================================
    0: [
        section(
            "eiv-ch0-s1",
            "第一讲：硬新闻倒金字塔、标题语法密码与 Unit 3 六大高频核心词精讲",
            "硬新闻解码",
            intuition(
                "零基础直觉：为什么外刊新闻标题永远用“一般现在时”，而且第一段就把结局剧透光了？",
                [
                    "写小说、讲故事喜欢藏着悬念，直到最后一行才揭晓凶手；但<strong>硬新闻（Hard News）</strong>恰恰相反——如果你在地铁上只有 15 秒扫一眼报纸，编辑必须把<strong>最爆炸的结论直接砸在标题和第一段（导语 Lead）</strong>！这就是新闻学经典的<strong>倒金字塔结构（Inverted Pyramid）</strong>：越往上越重要，越往下越细枝末节（官员引语、历史背景），哪怕编辑排版时一剪刀砍掉最后两段，核心新闻依然完整！",
                    "再看 Unit 3 Text A 标题原句：<code>Germany moves to make it easier to deport migrants who commit crimes.</code> 德国明明昨天已经宣布了提案，为什么标题不用过去式 <code>moved</code>，偏偏用一般现在时 <code>moves</code>？因为外刊标题有铁律：<strong>① 一般现在时表刚发生的过去事件（增强“正在发生”的现场时效感）；② 不定式 <code>to do</code> 表将来计划；③ 省冠词 <code>a/the</code> 与系动词 <code>be</code> 省版面；④ 多用主动语态增强冲击力！</strong>",
                ],
            ),
            principle(
                "硬新闻倒金字塔架构 + Unit 3 全部 6 个必背核心词汇全解析（词汇填空 10 分核心池！）",
                [
                    diagram(
                        "硬新闻（Hard News）倒金字塔结构图解",
                        r"""
  ╔══════════════════════════════════════════════════════════════╗
  ║  [Headline 主标题]  一般现在时 + 主动语态 + 抓最核心动作     ║
  ║   Germany moves to make it easier to deport migrants...      ║
  ╠══════════════════════════════════════════════════════════════╣
  ║    [Lead 导语·第1段]  5W1H（谁/何时/何地/何事/为何/如何）    ║
  ║     ★ 审题死盯：proposed（拟议提案） ≠ passed（已生效法律）！ ║
  ╠══════════════════════════════════════════════════════════════╣
  ║      [Body 主体中段]  官员引语（Quotes）+ 政党/各方立场      ║
  ╠══════════════════════════════════════════════════════════════╣
  ║        [Tail 背景尾段]  科隆跨年夜等导火索背景与历史数据     ║
  ╚══════════════════════════════════════════════════════════════╝
""",
                        "唐迟外刊速读法则：读硬新闻，前两段定 70% 主旨，中段圈引语人名与立场词！",
                    ),
                    table(
                        ["Unit 3 必背核心词", "精准中文释义", "词汇填空原句 / 语境搭配", "考场记忆与近义避坑"],
                        [
                            [
                                "<strong><code>deport</code></strong>",
                                "<strong>驱逐出境</strong>",
                                "<code>Germany moves to make it easier to ___ migrants who commit crimes.</code>（课件标题原句！）",
                                "词根 <code>de-</code>（离开）+ <code>port</code>（港口）＝送出港口＝驱逐出境。反义干扰项常给 <code>admit / welcome</code>。",
                            ],
                            [
                                "<strong><code>asylum</code></strong>",
                                "<strong>庇护</strong>（政治避难）",
                                "<code>People fleeing persecution may seek ___ in another country.</code>",
                                "固定搭配 <code>seek asylum</code>（寻求庇护）、<code>asylum seeker</code>（寻求庇护者）。注意熟词僻义还可指精神病院，但在移民新闻中必为“庇护”！",
                            ],
                            [
                                "<strong><code>proposals</code></strong>",
                                "<strong>提案</strong>（拟议方案）",
                                "<code>The cabinet outlined several ___ for lawmakers to consider.</code>",
                                "<strong>致命细节！</strong><code>proposals / proposed</code> 说明还在给立法者审议（<code>for lawmakers to consider</code>），<strong>绝对不等于已经生效的法律！</strong>",
                            ],
                            [
                                "<strong><code>allegations</code></strong>",
                                "<strong>尚未证实的指控</strong>",
                                "<code>The police investigated the ___ before deciding whether to charge anyone.</code>",
                                "核心限定词：<strong>尚未证实</strong>！警方要先调查 <code>allegations</code> 才决定是否正式起诉（<code>charge</code>），切忌当成已定罪铁证！",
                            ],
                            [
                                "<strong><code>stance</code></strong>",
                                "<strong>立场</strong>（态度）",
                                "<code>The minister refused to change her ___ on immigration.</code>",
                                "搭配 <code>stance on sth.</code>（对某事的立场），如 <code>take a tough stance on...</code>（采取强硬立场）。",
                            ],
                            [
                                "<strong><code>assailants</code></strong>",
                                "<strong>袭击者</strong>（攻击者）",
                                "<code>Witnesses said the two ___ attacked a passer-by and ran away.</code>",
                                "动词 <code>assail</code>（猛攻）+ <code>-ant</code>（人）＝袭击者。同义线索词 <code>attacked</code> 直接锁死答案！",
                            ],
                        ],
                    ),
                ],
            ),
            derivation(
                "硬新闻“30 秒定位 + 词汇填空秒杀”三步公式",
                [
                    "<strong>Step 1：先译标题 + 标出“状态词”</strong>。读硬新闻第一眼看主标题，立刻分辨动作处于哪个法律/政策阶段：<code>moves to / proposes / outlines proposals</code>＝正在推动/拟议；<code>passes / takes effect / becomes law</code>＝已通过生效！",
                    "<strong>Step 2：词汇填空抓“同义线索词”</strong>。期末词汇填空 10 题全部来自报刊 U3/8/10 核心词表！做题时根本不用慌，句子里一定藏着送分同义锚点：看到 <code>fleeing persecution + seek</code> 锁定 <code>asylum</code>；看到 <code>lawmakers to consider</code> 锁定 <code>proposals</code>；看到 <code>investigated... before deciding whether to charge</code> 锁定 <code>allegations</code>；看到 <code>attacked a passer-by</code> 锁定 <code>assailants</code>！",
                    "<strong>Step 3：用“引语归属线”区分不同声音</strong>。硬新闻为了客观平衡，常交替引用政府官员（支持收紧）、反对派/人权组织（质疑过度）的言论，阅读时用笔把 <code>said / argued / warned</code> 前面的主语圈出来，防止张冠李戴！",
                ],
            ),
            example(
                "Unit 3 核心词汇填空真题实战（<code>e4-v1</code> / <code>e4-v4</code> / <code>e4-v5</code>）",
                p(
                    "① <code>Germany moves to make it easier to ___ migrants who commit crimes.</code> (A. defend / B. deport / C. admit / D. welcome)<br>"
                    "② <code>The police investigated the ___ before deciding whether to charge anyone.</code> (A. captions / B. allegations / C. bylines / D. migrants' rights)<br>"
                    "③ <code>The minister refused to change her ___ on immigration.</code> (A. source / B. refugee / C. border / D. stance)"
                ),
                "利用“语境感情色彩 + 逻辑搭配词”三秒锁定答案，同时排查报刊干扰术语（如 <code>captions / bylines</code> 来自 Unit 8 版面词！）。",
                [
                    "<strong>① 选【B. deport】</strong>：句中 <code>migrants who commit crimes</code>（犯罪的移民）决定了德国政府要降低门槛采取惩罚性措施，排除褒义/接纳类的 <code>defend / admit / welcome</code>，且该句就是 Unit 3 Text A 标题原句，锁定 <strong>deport（驱逐出境）</strong>！",
                    "<strong>② 选【B. allegations】</strong>：线索词 <code>investigated... before deciding whether to charge anyone</code>（在决定是否起诉前先调查……）完美对应“尚未证实的指控”——<code>allegations</code>！A 项 <code>captions</code>（图注）和 C 项 <code>bylines</code>（署名行）是报刊版面术语，直接排除。",
                    "<strong>③ 选【D. stance】</strong>：<code>change her ___ on immigration</code> 中介词 <code>on</code> 表示“在移民问题上的……”，搭配固定词 <code>stance</code>（立场），排除 <code>source</code>（消息源）、<code>refugee</code>（难民）、<code>border</code>（边境）。",
                ],
                "自测补齐其余三词：<code>seek ___</code>（躲避迫害寻求庇护 → <strong>asylum</strong>）、<code>cabinet outlined several ___ for lawmakers</code>（内阁列出提案 → <strong>proposals</strong>）、<code>two ___ attacked a passer-by</code>（袭击者 → <strong>assailants</strong>）！",
                tag="期末词汇·原句演练",
            ),
            warn(
                "硬新闻考场高频 3 大避坑清单",
                [
                    "<strong>必防坑①：把 <code>proposed</code>（拟议提案）偷换成“已生效法律”</strong>！阅读选项若出现 <code>Germany has already passed a new law that...</code> 或 <code>The new rules took effect immediately</code>，立刻警觉——<code>moves to / proposals</code> 只表示“提议/推动”，尚未正式生效！",
                    "<strong>必防坑②：把 <code>allegations</code> 当成“法庭确凿罪证”</strong>！外刊出于防诽谤法律规范，在法院定罪前必须使用 <code>allegations</code>（尚未证实的指控）或 <code>allegedly</code>（据称，Unit 8 核心词！）。",
                    "<strong>必防坑③：区分 <code>migrants</code>（广义移民）与 <code>asylum seekers / refugees</code>（寻求庇护者/难民）</strong>：前者范围更大，后者专指因战乱或迫害逃离母国申请政治庇护的人群。",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>硬新闻倒金字塔，标题现在时抢鲜；<code>proposed</code> 未生效，<code>allegations</code> 待核查；三单元六词一口吞：<code>deport</code> 驱逐 <code>asylum</code> 庇，<code>proposals</code> 提案 <code>stance</code> 立，<code>assailants</code> 袭击莫混淆！</strong>"),
            ),
        ),
        section(
            "eiv-ch0-s2",
            "第二讲：《The Times》Text B 精读——看穿“喜欢具体移民却反对移民政策”的反差逻辑",
            "评论拆解",
            intuition(
                "零基础直觉：为什么同一群人会一边夸身边的移民邻居，一边在民调里反对移民？",
                [
                    "这正是英国《泰晤士报（The Times）》特约评论员 Peter Kellner 写下的爆款文章标题——<strong><code>Why we like migrants but not immigration</code></strong>（为什么我们喜欢具体移民，却不喜欢宏观移民现象？）。",
                    "想象一下你身边的生活场景：你非常喜欢楼下开拉面馆的外地大叔（人实在、手艺好、见面笑眯眯），也特别佩服医院里那位外籍骨科医生（医术高超、耐心负责）；但转头看到新闻说“今年涌入本地的外来人口暴增 50 万，地铁更挤、公立学校学位更紧张”，你心里立刻泛起焦虑——<strong>你喜欢的永远是“活生生、有温度的具体个人（migrants）”，你担忧的则是“抽象庞大、冲击公共资源的宏观现象与政策（immigration）”！</strong>",
                    "掌握了这一个核心心理反差，就等于直接拿到了期末 <strong>Text B 教师自编四选一（10 分）</strong>的透视眼镜！",
                ],
            ),
            principle(
                "唐迟《阅读的逻辑》外刊评论拆解模型 + Unit 3 Text B 结构透视图",
                [
                    "与 Text A 客观报道事实的“硬新闻”截然不同，Text B 是一篇典型的<strong>观点评论文章（Opinion / Commentary）</strong>。外刊评论 90% 的考题都围绕<strong>“核心反差（Contrast）”“转折拐点（Turning Point）”“作者真实立场（Author's Attitude）”</strong>三大轴心命题！",
                    diagram(
                        "Unit 3 Text B 评论结构与命题逻辑图",
                        r"""
  [标题定调] Why we like [migrants]  <── BUT ──>  not [immigration]
                          │                              │
                  具体的人（个体体验）             宏观现象/政策（群体焦虑）
                  情感色彩：正面、温暖、感激        情感色彩：担忧、不安、抵触
                          │                              │
                          ▼                              ▼
  [文章上半段] 从日常个人接触切入：       ──▶  [★ 转折拐点段：but / however / yet]
               具体移民朋友、医生、同事              由个人经历切入公共议题与民调反差
               赢得好感与尊重                        揭示政策治理与社会认同张力
                          │                              │
                          └──────────────┬───────────────┘
                                         ▼
  [评论结论段] 既非盲目排外，也非无视担忧 —— 理解公众情绪背后的结构性矛盾！
""",
                        "唐迟阅读铁律：标题里有 but，文章必有核心反差；正文里有 but/however，后面必藏出题答案！",
                    ),
                    table(
                        ["硬新闻（Text A）vs. 评论（Text B）", "Text A（德国移民遣返硬新闻）", "Text B（The Times 移民评论）"],
                        [
                            [
                                "体裁与目的",
                                "<strong>Hard News</strong>：客观通报最新事件（谁提案、怎么改、为何改）",
                                "<strong>Commentary / Opinion</strong>：剖析社会心理矛盾，提出独到观点",
                            ],
                            [
                                "文章结构",
                                "倒金字塔（结论在第一段，细节递减）",
                                "<strong>现象引入 → 转折深挖（个人→公共） → 辩证立论</strong>",
                            ],
                            [
                                "期末考法与分值",
                                "词汇填空原句来源 + 课内阅读理解（5×2=10分）",
                                "<strong>教师自编四选一（5×2=10分）</strong>：极爱考标题张力、转折逻辑与作者观点！",
                            ],
                            [
                                "阅读核心抓手",
                                "5W1H 事实核对、时态与法律阶段（proposed）",
                                "<strong>每段写 5 字主旨 + 圈转折词（but/however）+ 区分个体与宏观</strong>",
                            ],
                        ],
                    ),
                ],
            ),
            derivation(
                "攻克教师自编 Text B 阅读的“两遍精读出题视角法”",
                [
                    "<strong>第一遍（抓骨架：给每段贴 5 字标签）</strong>。不要一头扎进长难句里查词，先扫标题、副标题和每段首尾句，标出哪一段写“个人好感经历（migrants）”，哪一段出现“转折词进入公共讨论（immigration）”，哪一段亮出作者分析结论。",
                    "<strong>第二遍（标雷区：三圈定位出题点）</strong>。教师自编阅读题最喜欢在三个地方挖题：① <strong>标题/副标题的对比词</strong>（如 <code>migrants</code> vs <code>immigration</code>）；② <strong>强转折词后面的句子</strong>（<code>but / however / yet / while</code>）；③ <strong>作者引用数据/案例后的评价句</strong>。",
                    "<strong>第三步（判选项：排除三类经典假选项）</strong>。① 偷换概念（把“具体移民”说成“旅游者/留学生”）；② 抹平反差（选项只讲“喜欢”或只讲“讨厌”，漏掉 <code>but</code> 的双重张力）；③ 情绪极端化（把理性分析歪曲成“彻底仇外”或“完全无条件放开”）。",
                ],
            ),
            example(
                "Unit 3 Text B 教师自编风格双题精析（<code>e4-read-tb-1</code> / <code>e4-read-tb-2</code>）",
                p(
                    "【题 1】Which contrast is central to “Why we like migrants but not immigration”?<br>"
                    "A. Local news and international news<br>"
                    "B. Individual migrants and immigration as a wider issue<br>"
                    "C. Skilled workers and students<br>"
                    "D. New arrivals and tourists<br><br>"
                    "【题 2】Which statement best illustrates the tension in the headline?<br>"
                    "A. I like both of my new neighbors.<br>"
                    "B. I have never met anyone from abroad.<br>"
                    "C. I want to move to another country.<br>"
                    "D. I value my migrant neighbors but worry about immigration policy."
                ),
                "牢牢扣住标题里 <code>but</code> 连接的两个名词形态差异：可数复数名词 <code>migrants</code>（具体的移民个体）vs 抽象不可数名词 <code>immigration</code>（宏观移民现象/政策）！",
                [
                    "<strong>题 1 排雷</strong>：A 项（本地/国际新闻）无中生有；C 项（技术工人/学生）和 D 项（新来者/游客）都犯了“把宏观概念窄化成两类具体人群”的偷换错误；唯有 <strong>B 项（Individual migrants and immigration as a wider issue）</strong> 精准还原了“个体的人”与“宏观社会议题”的核心对立！",
                    "<strong>题 2 排雷</strong>：题干问哪句话最能体现标题里的 <code>tension</code>（张力/矛盾心理）——必须同时具备“对具体移民有好感”+“转折 <code>but</code>”+“对宏观移民政策有忧虑”三个要件！A 项只有单一好感（缺反差）；B 项毫无接触；C 项答非所问；唯有 <strong>D 项（I value my migrant neighbors but worry about immigration policy.）</strong> 严丝合缝重现了标题里的情感撕裂！",
                ],
                "考前通读教材 Unit 3 Text B 原文时，请顺手用荧光笔标出作者从身边具体移民故事转向全国移民民调/公共政策的那一个转折段——教师自编题极可能就这一段的衔接作用发问！",
                tag="Text B 模拟·核心逻辑",
            ),
            warn(
                "评论类阅读（Text B）高频避坑清单",
                [
                    "<strong>切勿把“驳论对象”当成“作者观点”</strong>：外刊评论常先抛出一句“很多人认为……（Many people assume / Critics argue...）”，紧接着下一句用 <code>Yet / However</code> 拍案反驳——后面那句才是作者的真实立场！",
                    "<strong>牢记同根词词义鸿沟</strong>：<code>migrant</code>（移民个体，中性具体）、<code>immigrant</code>（移入他国定居者）、<code>emigrant</code>（移出母国者）、<code>immigration</code>（宏观移入现象/制度）。",
                    "<strong>审清 <code>tension / paradox / irony</code> 题干词</strong>：外刊阅读高频抽象词——<code>tension</code>（张力/矛盾关系）、<code>paradox</code>（悖论/自相矛盾的现象）、<code>contrast</code>（鲜明对比），看到它们立刻去找文章里的 <code>but / yet / while</code>！",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>读懂评论先剖题，<code>migrants</code> 具体 <code>immigration</code> 宏；<code>but</code> 前赞邻居、<code>but</code> 后忧政策；段首贴签圈转折，张力反差一网中！</strong>"),
            ),
        ),
        section(
            "eiv-ch0-s3",
            "第三讲：Unit 3 词汇填空 + Text B 态度与反差题高分排雷实战",
            "真题实战",
            intuition(
                "把“词汇”和“阅读”打通成一套组合拳：外刊高分靠的不是死背，是语境推理！",
                [
                    "期末试卷里，报刊英语一共占了足足 <strong>50 分</strong>（词汇填空 10 分 + 阅读理解 40 分），其中 Unit 3、8、10 是全部课内核心考区。很多同学复习时犯了一个效率极低的错误：把词汇表当成孤立的“英文＝中文”死背，结果到了考场遇到教材原句挖空或同义替换阅读题，稍微换个语境就选错！",
                    "本讲带你做一次 Unit 3 闭环通关演练：把 6 个核心词汇放到真实外刊长句里练语境锁定，再手把手拆解外刊评论里最容易丢分的<strong>“作者态度题”与“细节推论题”</strong>！",
                ],
            ),
            principle(
                "外刊阅读干扰项“五大定番面具”与秒排清单（唐迟逻辑通用）",
                [
                    table(
                        ["干扰项面具", "出题人常用手脚", "Unit 3 移民主题典型坑例", "一秒拆穿术"],
                        [
                            [
                                "<strong>① 时态/状态偷换</strong>",
                                "把 <code>proposed / moving to</code> 偷换成 <code>already passed / enforced</code>",
                                "声称德国已正式生效新驱逐法案",
                                "回原文圈定法律阶段动词（<code>move to / propose / consider</code>）",
                            ],
                            [
                                "<strong>② 证据等级夸大</strong>",
                                "把 <code>allegations / claims</code> 夸大为 <code>proven facts / convictions</code>",
                                "把尚未证实的指控说成法院已定案犯罪",
                                "死盯媒体防诽谤词（<code>allegations / allegedly / reportedly</code>）",
                            ],
                            [
                                "<strong>③ 单边片面化</strong>",
                                "遇到含 <code>but / while</code> 的双面立场，选项只保留其中一边",
                                "说公众“完全喜欢”或“完全痛恨”移民",
                                "双面主旨必选含对比/张力的选项（如 <code>value... but worry...</code>）",
                            ],
                            [
                                "<strong>④ 对象张冠李戴</strong>",
                                "把具体 <code>migrants</code> 的特点安到宏观 <code>immigration</code> 或其他人群头上",
                                "把对移民政策担忧说成歧视身边邻居",
                                "核对主语是“个体人”还是“抽象政策/制度”",
                            ],
                            [
                                "<strong>⑤ 词汇表串门干扰</strong>",
                                "在 Unit 3 词汇填空里混入 Unit 8 / 10 的词（如 <code>bias / privacy / captions / bylines</code>）",
                                "<code>investigated the ___</code> 混入 <code>captions / bylines</code>",
                                "按“主题语义场”秒筛：犯罪司法选 <code>allegations/deport/assailants</code>，版面词直接踢出！",
                            ],
                        ],
                    ),
                ],
            ),
            derivation(
                "考场“1 分钟搞定 6 题词汇 + 3 分钟拿稳 Text B”实操流程",
                [
                    "<strong>第一环节：词汇填空“语义场秒杀法”</strong>。先不看四个选项，直接读挖空句并把空格翻译成中文词性（如“空格是复数名词，被警方调查以决定是否起诉 → 指控”），再扫 ABCD 一眼锁定 <code>allegations</code>，绝不被长相高大上的干扰词（如 <code>coverage / disclosures</code>）拐跑！",
                    "<strong>第二环节：Text B“题干关键词回文定位法”</strong>。先看 5 道题干，标出专名、引号词（如标题短语、人名、民调比例）、情感词；带着问题回文扫读，定位到该句后<strong>精读定位句的上一句 + 本句 + 下一句</strong>，再做同义改写配对！",
                    "<strong>第三环节：态度题排除极端词</strong>。外刊主流评论员（《泰晤士报》《经济学人》）极少用“彻底愤恨（furious/indignant）”或“盲目崇拜（worship）”，常考理性客观词：<code>analytical</code>（分析性的）、<code>nuanced</code>（细致入微的）、<code>critical yet measured</code>（批判而有分寸的）、<code>concerned</code>（关切的）。",
                ],
            ),
            example(
                "Unit 3 综合模拟长句拆译 + 语境推理双练",
                p(
                    "请阅读下面改编自 Unit 3 主题的外刊短段并完成两项任务：<br>"
                    "<em>\"Following a wave of New Year's Eve ==allegations== in Cologne, the German cabinet outlined strict ==proposals== to make it easier to ==deport== foreign ==assailants== who commit serious offenses, signaling a tougher official ==stance== even as critics warned against stigmatizing peaceful ==asylum== seekers.\"</em><br>"
                    "【任务 1】解释句中 6 个加标记核心词在语境中的精确逻辑链。<br>"
                    "【任务 2】判断正误：<em>According to the sentence, Germany's new deportation law has already stripped peaceful asylum seekers of protection.</em>"
                ),
                "把 Unit 3 全部 6 个核心词汇一口气串进一条真实的德国移民硬新闻导语长句里！既检验词汇语境，又检验硬新闻两大红线（<code>proposals</code> 状态 + <code>allegations</code> 性质 + <code>even as</code> 让步对比）。",
                [
                    "<strong>任务 1（六词串珠解剖）</strong>：<br>① <code>allegations</code>（尚未证实的指控，引发讨论的导火索）→ ② <code>proposals</code>（内阁拟议的严格提案）→ ③ <code>deport</code>（驱逐出境）→ ④ <code>assailants</code>（犯下重罪的外籍袭击者）→ ⑤ <code>stance</code>（释放出更强硬的官方立场）→ ⑥ <code>asylum</code>（批评者警告不要污名化和平的寻求庇护者，顺带预热 Unit 8 的 <code>stigmatize</code>！）。",
                    "<strong>全句流畅精译</strong>：在科隆跨年夜引发一系列尚待证实的指控之后，德国内阁提出严格提案，以更便利地驱逐犯下重罪的外籍袭击者；这释放出更强硬的官方立场，但同时批评者也警告切勿由此污名化和平的寻求庇护者。",
                    "<strong>任务 2 判【错（False）】</strong>：一箭双雕藏了两处硬新闻经典陷阱！① <code>outlined strict proposals</code> 只是<strong>拟议提案</strong>，并非 <code>has already... law</code>（已生效法律）；② 驱逐对象明确限定为 <code>assailants who commit serious offenses</code>（犯下重罪的袭击者），而批评者只是“警告不要污名化和平庇护者”，并未剥夺其保护！",
                ],
                "考前自测：闭眼把上面这条“一串六词”新闻导语回忆一遍，Unit 3 全部 6 个核心词的词性、拼写、搭配和阅读避坑点就全部锁死在大脑里了！",
                tag="六词串珠·综合排雷",
            ),
            warn(
                "Unit 3 考前最后检查 3 件事",
                [
                    "<strong>核对教材 Text A 课后原句</strong>：期末词汇填空直接取自教材 Unit 3/8/10 Text A 原句挖空，务必考前扫一遍课本原句，记住每个词前后的固定搭配介词！",
                    "<strong>切忌把 <code>asylum</code> 拼错或认错词义</strong>：读音 /əˈsaɪləm/，记住固定组 <code>seek asylum</code>（寻求庇护）。",
                    "<strong>Text B 重点留心作者从“身边例子”转向“宏观政策”的过渡段</strong>，遇到主旨或结构题稳选体现 <code>migrants vs. immigration</code> 对比的选项！",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>一串六词记全章，指控触发内阁案，驱逐袭击立场硬，和平庇护莫贴签；选项核查三步走：状态、证据、双面观！</strong>"),
            ),
        ),
    ],

    # =========================================================================
    # CH 1 · 报刊英语 Unit 8 · Misogyny & Media（解释性报道与观点）
    # =========================================================================
    1: [
        section(
            "eiv-ch1-s1",
            "第一讲：报刊版面四术语 + Unit 8 全部 14 个核心词汇分级记忆与语境辨析",
            "版面与词库",
            intuition(
                "零基础直觉：打开一张英文报纸，标题、署名、副标题、图注分别叫什么？为什么 Unit 8 词汇量占了全期一半？",
                [
                    "报刊英语总共 28 个期末核心词汇，<strong>Unit 8 一个单元就独占了整整 14 个（整整占了一半！）</strong>，而且本单元还收录了 <strong>5 道 Text A 雨课堂原题</strong>和 <strong>4 个必辨报刊版面术语</strong>，绝对是报刊部分的第一超级分仓！",
                    "更妙的是，外刊记者写凶案和社会热点报道时有一套极其严格的<strong>“新闻专业避险语言”</strong>：比如为什么记者绝不敢轻易直接写“嫌犯威胁了两个人”，非要在动词前面加一个 <strong><code>allegedly</code>（据称，尚待证实）</strong>或用动词 <strong><code>allege</code></strong>？因为只要法庭还没最终定罪，媒体直接下定论就会吃天价诽谤官司！懂了这个新闻行规，这批词你一辈子忘不掉！",
                ],
            ),
            principle(
                "报刊版面四术语图解 + Unit 8 全部 14 个核心词“三语义场”记忆总表",
                [
                    diagram(
                        "英文报刊版面四大必辨术语解剖图",
                        r"""
  ┌──────────────────────────────────────────────────────────┐
  │  [1. HEADLINE 主标题]  最大号黑体字，概括核心新闻/立场     │
  │   Elliot Rodger's California shooting spree: ...         │
  ├──────────────────────────────────────────────────────────┤
  │  [2. DECK 副标题/导语提要]  主标题下方的小标题，补充核心论点 │
  │   Dismissing the killer as a 'madman' ignores a stark... │
  ├──────────────────────────────────────────────────────────┤
  │  [3. BYLINE 署名行]  标明作者姓名与媒体机构               │
  │   By Jessica Valenti                                     │
  ├──────────────────────────────────────────────────────────┤
  │  ┌─────────────────────────┐                             │
  │  │      [新闻配图 PHOTO]    │   正文段落 Body Text ...    │
  │  └─────────────────────────┘                             │
  │  [4. CAPTION 图注] 图片正下方的说明文字（解释图中人物场景） │
  └──────────────────────────────────────────────────────────┘
""",
                        "速记：Head 顶头主标题，Deck 甲板承副题，Byline “By 某人”署名行，Caption 牢抓图下说明！",
                    ),
                    table(
                        ["语义场分组", "Unit 8 必背核心词（全 14 词）", "精准中文释义", "填空锚点与辨析要点"],
                        [
                            [
                                "<strong>组①：暴力犯罪现场线（4词）</strong>",
                                "<strong><code>a killing spree</code></strong><br><strong><code>perpetrator</code></strong><br><strong><code>retribution</code></strong><br><strong><code>foreseeable</code></strong>",
                                "• <strong>连续杀人暴行</strong><br>• <strong>作恶者，行凶者</strong><br>• <strong>惩罚，报复</strong><br>• <strong>可预见的</strong>",
                                "• <code>went on a killing spree</code>（大开杀戒）<br>• <code>identified the perpetrator who carried out the attack</code><br>• <code>afraid of retribution from the gang</code><br>• <code>Experts had predicted... so clearly foreseeable</code>",
                            ],
                            [
                                "<strong>组②：媒体审慎与态度线（5词）</strong>",
                                "<strong><code>allege</code></strong>（动）<br><strong><code>allegedly</code></strong>（副）<br><strong><code>opine</code></strong><br><strong><code>dismiss</code></strong><br><strong><code>apathy</code></strong>",
                                "• <strong>在无确证时声称</strong><br>• <strong>据称，尚待证实</strong><br>• <strong>发表意见</strong><br>• <strong>不予理会</strong>（轻视驳回）<br>• <strong>冷漠</strong>",
                                "• <code>plaintiffs allege..., a claim it denies</code><br>• <code>suspect allegedly threatened..., remains unproven</code><br>• <code>opine on the proposal</code>（词源 <code>opinion</code>！）<br>• <code>dismiss the warning as a joke</code><br>• <code>political apathy</code>（<code>a-</code> 无 + <code>pathy</code> 情感＝冷漠）",
                            ],
                            [
                                "<strong>组③：厌女议题与贬损修辞线（5词）</strong>",
                                "<strong><code>misogyny</code></strong><br><strong><code>stigmatize</code></strong><br><strong><code>alpha male</code></strong><br><strong><code>rot</code></strong><br><strong><code>scum</code></strong>",
                                "• <strong>厌女情绪</strong><br>• <strong>给……贴上负面标签</strong>（污名化）<br>• <strong>群体中居支配地位的雄性</strong><br>• <strong>腐烂，腐朽</strong><br>• <strong>浮渣，糟粕</strong>（人渣）",
                                "• <code>miso-</code>（恨）+ <code>gyn</code>（女性）＝厌女症<br>• <code>not to stigmatize survivors as a disgrace</code><br>• <code>dominant male in the group</code><br>• <code>Fruit left in the heat will soon rot</code><br>• <code>thin layer of green scum floated on the water</code>",
                            ],
                        ],
                    ),
                ],
            ),
            derivation(
                "14 个高难外刊词“词根 + 反义排除”秒记法",
                [
                    "<strong>词根一眼透视法</strong>：<code>misogyny</code>（miso-恨 + gyn-女，对比 <code>misanthropy</code> 厌世）；<code>apathy</code>（a-无 + pathy-感情，对比 <code>sympathy</code> 同情、<code>empathy</code> 共情）；<code>foreseeable</code>（fore-预先 + see-看见 + -able-能）；<code>opine</code>（就是 <code>opinion</code> 的动词原型！）；<code>stigmatize</code>（stigma 耻辱烙印 + -ize 动词化＝污名化）。",
                    "<strong>精准辨析“防诽谤双胞胎”</strong>：<code>allege</code>（动词，常接 <code>that</code> 从句，如 <code>plaintiffs allege that...</code>）vs <code>allegedly</code>（副词，修饰动词，如 <code>The suspect allegedly threatened...</code>）vs Unit 3 的 <code>allegations</code>（名词，如 <code>investigated the allegations</code>）——<strong>同一词族横跨 Unit 3 和 Unit 8，考场必考词性匹配！</strong>",
                    "<strong>警惕 <code>dismiss</code> 的外刊高频熟词僻义</strong>：课本里常见的是“解雇/解散”，但在报刊评论里 90% 考<strong>“不予理会、把……不当回事地轻率驳回”</strong>（如 <code>dismiss the warning as a joke</code>、<code>dismiss the killer as a madman</code>）！",
                ],
            ),
            example(
                "Unit 8 高频词汇填空五连真题演练（<code>e4-v8</code> / <code>v10</code> / <code>v11</code> / <code>v12</code> / <code>v18</code>）",
                p(
                    "① <code>The suspect ___ threatened two people, but the claim remains unproven.</code> (A. undoubtedly / B. certainly / C. allegedly / D. conclusively)<br>"
                    "② <code>Police said the attacker went on ___ that left six people dead.</code> (A. a killing spree / B. a hiring binge / C. a business trip / D. a hunger strike)<br>"
                    "③ <code>It would be dangerous to ___ the warning as a joke.</code> (A. dismiss / B. deport / C. reveal / D. portray)<br>"
                    "④ <code>The campaign urged people not to ___ survivors by treating them as a disgrace.</code> (A. praise / B. support / C. protect / D. stigmatize)<br>"
                    "⑤ <code>Invited to ___ on the proposal, the critic gave her personal view.</code> (A. opine / B. dismiss / C. leak / D. deport)"
                ),
                "每道题的句子里都藏着直给的“同义解码线索词”，圈出线索词 2 秒一道！",
                [
                    "<strong>① 选【C. allegedly】</strong>：线索词 <code>remains unproven</code>（尚未证实）直接踢掉三个表示“确凿无疑”的反义词 <code>undoubtedly / certainly / conclusively</code>！",
                    "<strong>② 选【A. a killing spree】</strong>：线索词 <code>attacker</code> + <code>left six people dead</code> 锁定连续杀人暴行；注意 B 项 <code>a hiring binge</code>（疯狂招聘潮）是 Unit 10 里的词汇干扰项！",
                    "<strong>③ 选【A. dismiss】</strong>：搭配 <code>dismiss... as...</code>（把……轻蔑地斥为/当成……而不予理会），整句意为“把警告当玩笑而不予理会是很危险的”。",
                    "<strong>④ 选【D. stigmatize】</strong>：线索词 <code>by treating them as a disgrace</code>（把幸存者当成耻辱对待）就是“污名化/贴负面标签”，秒杀三个褒义项 <code>praise / support / protect</code>！",
                    "<strong>⑤ 选【A. opine】</strong>：线索词 <code>gave her personal view</code>（发表个人看法）对应动词 <code>opine on</code>（发表意见）！",
                ],
                "自测其余易混词：<code>retribution</code>（害怕帮派报复证人拒作证）、<code>perpetrator</code>（警方锁定行凶者）、<code>apathy</code>（只有两人投票＝政治冷漠）、<code>alpha male</code>（群体中居支配地位的雄性）、<code>rot</code>（水果受热腐烂）、<code>scum</code>（水面绿色浮渣）。",
                tag="期末词汇·五连速刷",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    "<strong><code>allegedly</code> 绝对不是“确定无疑地”</strong>！恰恰相反，它是外刊用来与未经核实的指控保持距离的“尚待证实/据称”，遇到阅读推理题千万别把它当成记者认定的既成事实！",
                    "<strong>版面四词勿张冠李戴</strong>：<code>deck</code> 是副标题/提要（不是甲板！），<code>byline</code> 是署名行（作者是谁），<code>caption</code> 是图片下方说明文字（图注）。",
                    "<strong><code>a killing spree</code> vs <code>a hiring binge</code></strong>：<code>spree</code> 和 <code>binge</code> 都有“狂潮/无节制连续行为”的意思，前者在 Unit 8 指“连续杀人暴行”，后者在 Unit 10 指情报机构外包“疯狂招人潮”！",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>版面四件套：主标 <code>headline</code> 副标 <code>deck</code>，署名 <code>byline</code> 图注 <code>caption</code>；十四词分三组记，<code>allege</code> 据称防诽谤，<code>dismiss</code> 轻视不理会，<code>stigmatize</code> 贴负签，<code>opine</code> 发表个人见！</strong>"),
            ),
        ),
        section(
            "eiv-ch1-s2",
            "第二讲：Text A（Isla Vista 枪击案与 #YesAllWomen）与 Text B（批驳“madman”标签）双篇精读",
            "报道与观点",
            intuition(
                "零基础直觉：同一场校园枪击悲剧，为什么 Text A 写“社会讨论现场”，Text B 却痛批“别叫他疯子”？",
                [
                    "Unit 8 的 A、B 两篇文章围绕 2014 年美国加州 Isla Vista（加州大学圣巴巴拉分校附近）枪击案展开，极其精彩地展示了外刊中<strong>“解释性深度报道（Explanatory Feature，Text A）”</strong>与<strong>“锋利观点评论（Op-ed Commentary，Text B）”</strong>的写法差异：",
                    "<strong>Text A</strong> 像一台全景纪录片摄像机：先交代周五夜晚惨案（6 名受害者遇害），接着把镜头拉到校园里提心吊胆的女生们（结伴同行、在父母催促下离校、竭尽全力确保安全），再推向 Twitter 上爆发的 <code>#YesAllWomen</code> 与 <code>#NotAllMen</code> 舆论风暴，最后请学者 Richmond 给 <code>misogyny</code> 下专业定义。",
                    "<strong>Text B</strong>（作者 Jessica Valenti）则像一把手术刀直刺痛点：她在主标题亮出鲜明论断——<code>Elliot Rodger's California shooting spree: further proof that misogyny kills</code>（艾略特·罗杰的加州连环枪击：厌女致死的又一铁证），并在副标题（<code>deck</code>）里痛斥：如果媒体只轻飘飘地把凶手归结为一个“疯子（<code>madman</code>）”，就会<strong>掩盖我们社会中一个残酷的真相（<code>ignores a stark truth about our society</code>）</strong>——即潜藏在日常文化里的结构性厌女症！",
                ],
            ),
            principle(
                "Unit 8 Text A & Text B 双篇核心信息脉络与出题锚点表",
                [
                    table(
                        ["篇章与核心板块", "必须牢记的原文核心事实 / 观点", "期末直接对应题型与考点"],
                        [
                            [
                                "<strong>Text A · 案情数据</strong>",
                                "周五晚间暴行（Friday night rampage）共导致 <strong>6 名受害者（6 victims）</strong> 遇害（注意凶手自身身亡使总死亡人数为 7，但题干问的是 <strong>victims 受害者人数＝6！</strong>）",
                                "雨课堂原题 #1（<code>e4-read-u8-1</code>）超级易错数字陷阱！",
                            ],
                            [
                                "<strong>Text A · 校园女性反应</strong>",
                                "许多女大学生：① 出于恐惧或在父母催促下离开校园；② 结伴同行并非因为爱搞小圈子（<code>not because we like being in cliques</code>）；③ 竭尽全力保障自身安全。<strong>绝不是</strong>“像往常一样照旧独居生活（live on themselves as usual）”！",
                                "雨课堂原题 #2（<code>e4-read-u8-2</code>）否定选非题！",
                            ],
                            [
                                "<strong>Text A · 社交媒体讨论焦点</strong>",
                                "线上爆发的讨论围绕：① 针对女性的暴力；② 积压已久的深层愤怒；③ 对强加于女性的性期待与暴力的恐惧。<strong>绝不是</strong>“表达对凶手 Rodger 及其厌女情绪的支持”！",
                                "雨课堂原题 #3（<code>e4-read-u8-3</code>）否定选非题！",
                            ],
                            [
                                "<strong>Text A · <code>#YesAllWomen</code> 反弹原因</strong>",
                                "尽管 <code>#YesAllWomen</code> 登上推特热搜，仍引发强烈反弹（<code>considerable backlash</code>）：因为<strong>一些人认为该标签不公平地描绘了所有男性，呼吁更普世的信息（portrayed men unfairly and urging a more universal message）</strong>。",
                                "雨课堂原题 #4（<code>e4-read-u8-4</code>）因果细节题！",
                            ],
                            [
                                "<strong>Text A · 学者定义</strong>",
                                "Richmond 将 <strong><code>misogyny</code></strong>（厌女症）明确定义为：<strong><code>a hate crime directed against women</code>（针对女性的仇恨犯罪）</strong>！",
                                "雨课堂原题 #5（<code>e4-read-u8-5</code>）专家定义题！",
                            ],
                            [
                                "<strong>Text B · 主标题与副标题（Deck）立场</strong>",
                                "• 主标题 <strong><code>further proof</code></strong>（又一证据）：作者将此案视作支持其“厌女致死”论断的<strong>追加证据</strong>，而非孤立偶然事件。<br>• 副标题质疑 <strong><code>madman</code></strong> 标签：单把原因甩锅给个人精神失常，会<strong>掩盖更广泛的社会结构问题（obscure a wider social problem / ignores a stark truth about our society）</strong>。",
                                "Text B 教师自编题核心命题点（<code>e4-read-tb-3 / tb-4</code>）！",
                            ],
                        ],
                    ),
                ],
            ),
            diagram(
                "Text B 归因反驳逻辑链（个人疯子归因 vs. 社会厌女归因）",
                r"""
  [主流舆论的偷懒贴标签]
    把枪手简化为孤立的“madman（精神病疯子）”
                   │
                   ▼ 作者 Jessica Valenti 尖锐反驳（Deck 副标题核心）
    后果：ignores a stark truth about our society（掩盖了残酷的社会真相！）
                   │
                   ▼ 作者正面立论（Headline 主标题核心）
    将此案定位为“further proof that misogyny kills”（厌女致死的又一铁证）
    ──▶ 追问文化土壤、社会默许与性别暴力结构，而非止步于个案病理！
""",
                "外刊观点题金科玉律：凡作者批评某个“单一标签/简单解释”，其真正意图必是提醒读者看见背后“更广泛的社会/结构性原因”！",
            ),
            derivation(
                "双篇联读“3 步稳拿 Unit 8 阅读 10+ 分”心法",
                [
                    "<strong>Step 1：看清 Text A 中的 <code>NOT</code> 否定题干</strong>。Unit 8 雨课堂 5 道原题里有足足 <strong>2 道是 <code>NOT</code> 选非题</strong>（第 2 题“哪项不是校园女生做的”和第 3 题“哪项不是线上讨论内容”），考场紧张时最容易看漏 <code>NOT</code> 选成正面事实，必须先在题干上把 <code>NOT</code> 画大圈！",
                    "<strong>Step 2：死抠数字主体——<code>victims</code>（受害者）≠ 总死亡人数</strong>。凶手最后自杀身亡，总计 7 人死亡、13 人受伤，但题干问的是 <code>How many victims were killed</code>（多少名<strong>受害者</strong>遇害），精准锁定 <strong>6</strong>！",
                    "<strong>Step 3：读懂 Text B 标题的“观点信号词”</strong>。标题里出现 <code>further proof</code>（又一证据）、<code>stark truth</code>（残酷真相）、<code>dismissing... as...</code>（轻率斥为……），立刻判断这是一篇立场鲜明的<strong>观点评论（Opinion）</strong>，绝不是客观时间线报道（<code>presenting a timeline only</code> 直接排除！）。",
                ],
            ),
            example(
                "Text B 标题与副标题推理双题实战（<code>e4-read-tb-3</code> / <code>e4-read-tb-4</code>）",
                p(
                    "【题 1】Why does the writer question the label \"madman\" in the deck?<br>"
                    "A. It can obscure a wider social problem.<br>"
                    "B. It identifies the location incorrectly.<br>"
                    "C. It describes the reporting process.<br>"
                    "D. It gives too much attention to social attitudes.<br><br>"
                    "【题 2】What does \"further proof\" in the headline suggest?<br>"
                    "A. The writer doubts that the shooting took place.<br>"
                    "B. The writer is presenting a timeline only.<br>"
                    "C. The writer sees the event as additional evidence for a claim.<br>"
                    "D. The writer considers the case unrelated to misogyny."
                ),
                "牢记外刊同义改写神转换：副标题 <code>ignores a stark truth about our society</code> ＝ <code>obscure a wider social problem</code>；主标题 <code>further proof</code> ＝ <code>additional evidence for a claim</code>！",
                [
                    "<strong>题 1 选【A】</strong>：<code>ignores a stark truth about our society</code>（忽视关于我们社会的残酷真相）与 A 项 <code>obscure a wider social problem</code>（掩盖更广泛的社会问题）完美同义替换！D 项 <code>gives too much attention to social attitudes</code> 刚好把意思说反了（madman 标签是给社会态度关注太少，不是太多！）。",
                    "<strong>题 2 选【C】</strong>：<code>further</code> ＝ <code>additional</code>（进一步的/追加的），<code>proof</code> ＝ <code>evidence</code>（证据），合起来就是“作者将这一事件视作支持其论断（misogyny kills）的又一证据”！A（怀疑事件发生）、B（只列时间线）、D（认为与厌女无关）全与标题正面冲突，一秒全排！",
                ],
                "积累高频外刊替换词：<code>ignore</code> ↔ <code>obscure / overlook / dismiss</code>（忽视/掩盖）；<code>further proof</code> ↔ <code>additional evidence</code>（又一证据）；<code>stark truth</code> ↔ <code>harsh / unpleasant reality</code>（残酷现实）。",
                tag="Text B 模拟·同义改写",
            ),
            warn(
                "本讲三大高危失分陷阱",
                [
                    "<strong>人数混淆雷区（6 vs 7 vs 13）</strong>：雨课堂 #1 问 <code>How many victims were killed</code>，四个选项给了 7、13、6、5——选 <strong>6（C 项）</strong>！千万别把枪手本人算成受害者选了 7！",
                    "<strong>混淆 Richmond 的 <code>misogyny</code> 定义</strong>：日常语义里我们常说厌女是“骚扰/威胁”，但雨课堂 #5 专门考专家 <strong>Richmond</strong> 在文中的确切定义——务必锁定 <strong>B 项：<code>a hate crime directed against women</code></strong>（针对女性的仇恨犯罪），别误选 A 项 <code>harassment women face every day</code>！",
                    "<strong>警惕 <code>backlash</code>（强烈反弹）的触发主体</strong>：<code>#YesAllWomen</code> 遇阻的原因是有人觉得它“对男性不公、呼吁更普世的口号（<code>portrayed men unfairly and urging a more universal message</code>）”，而非女性在周末受骚扰！",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>八单元 A 篇五原题：六名受害非七人，两道 NOT 莫看漏，女生护安非照旧，网论反暴非挺凶，标签反弹因涉男，学者定性仇恨罪；B 篇批驳“疯子论”，又一铁证揭社真！</strong>"),
            ),
        ),
        section(
            "eiv-ch1-s3",
            "第三讲：Unit 8 Text A 雨课堂 5 道原题逐题全破 + 干扰项解剖",
            "原题全破",
            intuition(
                "零基础保分攻略：为什么这 5 道雨课堂原题必须刷到“闭眼秒选 100% 正确”？",
                [
                    "翻开期末考试结构：报刊阅读理解 40 分里，<strong>Text A 占 5 题 × 2 分 = 10 分</strong>，而 Unit 8 Text A 这 5 道题正是老师在雨课堂布置过的<strong>原汁原味课后测原题（<code>e4-read-u8-1</code> 至 <code>e4-read-u8-5</code>）</strong>！",
                    "很多同学平时刷题只记个字母“C、D、B、A、B”，一到期末考场选项顺序一打乱（或者换成同义改写句），立刻懵圈！今天我们用唐迟逻辑把这 5 道原题的<strong>每一条正确依据 + 每一个干扰项死因</strong>全部扒得清清楚楚，任它选项怎么打乱顺序，你照样 10 分全拿！",
                ],
            ),
            principle(
                "Unit 8 Text A 雨课堂 5 道原题全景复盘表",
                [
                    table(
                        ["题号与考点类型", "题干核心问题", "标准答案与核心英文锚点", "头号干扰项排雷"],
                        [
                            [
                                "<strong>#1 数字细节题</strong>",
                                "How many victims were killed in the Friday night rampage?",
                                "<strong>6</strong>（C 项）",
                                "排 A(7)：含枪手本人总死亡数；排 B(13)：受伤人数干扰！",
                            ],
                            [
                                "<strong>#2 否定选非题（NOT）</strong>",
                                "After the shooting, which is <strong>NOT</strong> what many women did on campus?",
                                "<strong>They live on themselves as usual.</strong>（D 项）",
                                "注意 B 项（不因爱搞小圈子而结伴＝实为安全才结伴）是原文真实原话，切勿误排除！",
                            ],
                            [
                                "<strong>#3 否定选非题（NOT）</strong>",
                                "Which is <strong>NOT</strong> the conversation that exploded in social media online about?",
                                "<strong>showing their support to Roger and his misogyny</strong>（B 项）",
                                "线上爆发的是愤怒、恐慌与反暴力讨论，绝不可能支持凶手罗杰及其厌女症！",
                            ],
                            [
                                "<strong>#4 因果细节题（Why）</strong>",
                                "Why was there considerable backlash even as <code>#yesallwomen #nallmen</code> trended?",
                                "<strong>Because some people think it portrayed men unfairly and urging a more universal message.</strong>（A 项）",
                                "排 B/C/D：这三项写的是女性发起讨论的背景与诉求，不是“引发反对反弹（backlash）”的原因！",
                            ],
                            [
                                "<strong>#5 人物定义题（Richmond）</strong>",
                                "How did Richmond define misogyny?",
                                "<strong>a hate crime directed against women</strong>（B 项）",
                                "排 A（日常骚扰）与 C（威胁）——都是现象描述，只有 B 是 Richmond 给出的法律/学术级定性定义！",
                            ],
                        ],
                    ),
                ],
            ),
            derivation(
                "应对“选非题（NOT）”与“因果错配题”的考场黄金 3 步法",
                [
                    "<strong>Step 1（选非题用“三真一假对冲法”）</strong>：看清 <code>NOT / EXCEPT</code> 后，先在四个选项旁标出 <code>✓</code>（符合常识/原文）和 <code>✗</code>（明显违背原文或情感极性相反）。比如 #2 中 A（恐惧离校）、B（结伴非为小圈子）、C（尽力保安全）全都指向<strong>“高度警觉、不再如常”</strong>，唯一格格不入的 D（像往常一样独自生活）直接跳出来！",
                    "<strong>Step 2（因果题必须核对“情感方向一致性”）</strong>：#4 问的是为什么出现 <code>backlash</code>（<strong>负面反弹/抵制</strong>），因此答案必须给出<strong>“反对者的批评理由”</strong>（觉得对男性不公平）！B/C/D 都在讲支持女性发声的理由，情感方向完全拧巴，根本不用背字母就能秒选 A！",
                    "<strong>Step 3（专家观点题拒绝“常识脑补”）</strong>：#5 问的是 <strong>Richmond</strong> 怎么定义 <code>misogyny</code>，哪怕 A、C 听起来也挺像厌女行为，也必须忠实于文中 Richmond 的专有定性 <code>a hate crime directed against women</code>！",
                ],
            ),
            example(
                "最易错两题深度逐项解剖（雨课堂原题 #2 与 #4）",
                p(
                    "【原题 #2】After the shooting, which of the following is not What many women did on campus?<br>"
                    "A. They left campus in fear or at the urging of their parents.<br>"
                    "B. They don't walk in groups because we like being in cliques.<br>"
                    "C. They're doing everything they can to be safe.<br>"
                    "D. They live on themselves as usual.<br><br>"
                    "【原题 #4】Why was there considerable backlash even as the hashtag, like #yesallwomen #nallmen, continued to be one of the top trends on Twitter?<br>"
                    "A. Because some people think it portrayed men unfairly and urging a more universal message.<br>"
                    "B. Because women had been repeatedly harassed online during the weekend.<br>"
                    "C. Because women spoke of law enforcement and school administrators ignoring pleas for help.<br>"
                    "D. Because women hoped the online discussions would help fuel a wider dialogue on campus."
                ),
                "重点化解 #2 的 B 项“否定转移语法坑”（很多同学看错 B 项以为“女生不结伴走”而误选 B！）以及 #4 的“因果主语错位坑”！",
                [
                    "<strong>原题 #2 深度排坑（核心难点在 B 项！）</strong>：请把 B 项和《翻译》Unit 10 刚学过的 <code>not... because</code> 否定转移打通！<code>They don't walk in groups because we like being in cliques</code> 意思是：<strong>“女生们结伴而行，并不是因为我们喜欢拉帮结派（而是为了安全）！”</strong>——这正是原文真实引语，说明女生确实在结伴防身！再看 A（恐惧离校）、C（全力保安全）全符合“枪案后高度恐慌戒备”，唯有 <strong>D 项（照旧独自生活）</strong> 与惨案后的恐慌氛围彻底矛盾，锁定 <strong>D</strong>！",
                    "<strong>原题 #4 深度排坑</strong>：先抓题干核心词 <code>considerable backlash</code>（强烈的反对反弹）。为什么一个讨论女性安全的标签会遭到反对？只能是<strong>质疑派认为它以偏概全、对男性不公</strong>（A 项：<code>portrayed men unfairly and urging a more universal message</code>）！而 B（遭网络骚扰）、C（控诉警方校方忽视求助）、D（希望推动更广泛对话）全部是女性发声的动因或遭遇，而非质疑者反弹的理由，果断锁定 <strong>A</strong>！",
                ],
                "惊艳跨科联动：你刚刚用《大学英语（翻译）》Unit 10 的 <code>not... because</code> 否定转移，瞬间秒破了《大英阅读》Unit 8 原题 #2 里最阴险的 B 项诱饵！英语阅读和翻译本来就是一家人！",
                tag="雨课堂原题·逐项排雷",
            ),
            warn(
                "考场防丢分终极提醒",
                [
                    "<strong>千万别死背字母“C-D-B-A-B”</strong>！期末机考或纸考极可能打乱 ABCD 选项顺序，务必记住每个答案的<strong>英文核心关键词</strong>：① <code>6</code> ② <code>as usual</code> ③ <code>support to Roger</code> ④ <code>portrayed men unfairly</code> ⑤ <code>a hate crime directed against women</code>！",
                    "<strong>认识 <code>clique</code> 和 <code>backlash</code> 两颗高频外刊词</strong>：<code>clique</code>＝小团体/小圈子；<code>backlash</code>＝（公众/舆论的）强烈抵制与反弹；<code>rampage</code>＝暴走/连环暴行。",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>不背字母背核心：六人受害、照旧错、支持罗杰荒谬错、不公描男惹反弹、仇恨犯罪里奇蒙！</strong>"),
            ),
        ),
    ],
}
