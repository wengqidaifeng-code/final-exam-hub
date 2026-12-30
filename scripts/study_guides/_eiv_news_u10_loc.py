# -*- coding: utf-8 -*-
"""《大英阅读》精讲模块：报刊英语 Unit 10 & Locating/课外新闻阅读（ch=2, 3，共 6 讲）"""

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

CHAPTERS_NEWS_U10_LOC: dict[int, list[dict]] = {
    # =========================================================================
    # CH 2 · 报刊英语 Unit 10 · Snowden & Surveillance（媒体偏向与消息源）
    # =========================================================================
    2: [
        section(
            "eiv-ch2-s1",
            "第一讲：棱镜门背景与 Unit 10 八大核心词汇——从“揭弊者”到“媒体偏向”",
            "情报词汇",
            intuition(
                "零基础直觉：同一个人，为什么有人叫他“叛国泄密犯”，有人却称他为“吹哨揭弊英雄”？",
                [
                    "2013 年震惊世界的“棱镜门（PRISM）”事件中，美国国安局（NSA）前外包雇员 <strong>Edward Snowden（爱德华·斯诺登）</strong>向《卫报》《华盛顿邮报》披露了美英情报机构对全球数百万民众电话与网络通信实施秘密大规模电子监听的绝密文件。",
                    "这件事瞬间把西方媒体撕成两半，围绕着现代社会最核心的一组永恒张力展开激辩：<strong>国家安全（national security） vs. 个人隐私（individual privacy）</strong>！",
                    "有趣的是，你甚至不需要读完整篇文章，只要扫一眼记者用来称呼斯诺登的那个单词，就能猜出这家媒体的立场：叫他 <code>leaker / traitor</code>（泄密者/叛徒）的偏官方质疑，叫他 <strong><code>whistleblower</code>（揭弊者/吹哨人）</strong>的则偏同情赞许！这正是 Unit 10 全部 8 个核心词的灵魂主线！",
                ],
            ),
            principle(
                "Unit 10 全部 8 个必背核心词汇深度解析与反义辨析表",
                [
                    table(
                        ["Unit 10 核心词（全 8 词）", "精准中文释义", "词汇填空原句 / 语境搭配", "熟词僻义 & 反义排除锚点"],
                        [
                            [
                                "<strong><code>whistleblower</code></strong>",
                                "<strong>揭弊者</strong>（吹哨人）",
                                "<code>A ___ exposed wrongdoing inside the agency.</code>",
                                "<code>whistle</code>（哨子）+ <code>blower</code>（吹响者）＝揭发内部黑幕的人。同义线索词 <code>exposed wrongdoing inside</code>！",
                            ],
                            [
                                "<strong><code>classified</code></strong>",
                                "<strong>机密的</strong>（保密级的）",
                                "<code>Only authorized officials could read the ___ documents.</code>",
                                "<strong>超级高频熟词僻义！</strong>日常义是“分类的”，但在政治/情报外刊中 100% 意为<strong>机密的</strong>（反义词 <code>declassified</code>＝解密的，排除 <code>publicly available / published / unrestricted</code>）！",
                            ],
                            [
                                "<strong><code>surveillance</code></strong>",
                                "<strong>监视</strong>（监控）",
                                "<code>The program placed millions of phone users under electronic ___.</code>",
                                "固定搭配 <code>under electronic/mass surveillance</code>（处于电子/大规模监视之下）。",
                            ],
                            [
                                "<strong><code>clandestine</code></strong>",
                                "<strong>秘密进行的</strong>（暗中的）",
                                "<code>The operation was ___ and hidden from public view.</code>",
                                "同义锚点 <code>hidden from public view</code> 直接秒杀三个反义词 <code>open / transparent / public</code>！",
                            ],
                            [
                                "<strong><code>bias</code></strong>",
                                "<strong>偏向</strong>（偏见）",
                                "<code>Giving only one side a voice can reveal media ___.</code>",
                                "固定搭配 <code>media bias</code>（媒体偏向）。线索词 <code>Giving only one side a voice</code>（只给一方发声）！",
                            ],
                            [
                                "<strong><code>derogatory</code></strong>",
                                "<strong>贬损的</strong>（贬义的）",
                                "<code>Calling the source a fool is an example of ___ language.</code>",
                                "线索词 <code>Calling... a fool</code>（骂人蠢货）秒杀 <code>objective / neutral / complimentary</code>！",
                            ],
                            [
                                "<strong><code>disclosures</code></strong>",
                                "<strong>披露的内容</strong>（揭露的秘密）",
                                "<code>The documents made public by Snowden contained startling ___ about monitoring.</code>",
                                "动词 <code>disclose</code>（公开揭露）的名词复数形式。线索词 <code>made public... startling... about monitoring</code>！",
                            ],
                            [
                                "<strong><code>privacy</code></strong>",
                                "<strong>隐私</strong>",
                                "<code>The debate concerned national security and individual ___.</code>",
                                "黄金对立搭配：<code>national security and individual privacy</code>（国家安全与个人隐私）！",
                            ],
                        ],
                    ),
                ],
            ),
            derivation(
                "30 秒打通 Unit 10 词汇填空“反义三杀法”",
                [
                    "<strong>规律一（三正一负 / 三公开一秘密秒杀）</strong>：仔细看 Unit 10 题库选项设计——<code>e4-v22</code>（<code>classified</code>）的三个干扰项全是“公开的”（<code>publicly available / published / unrestricted</code>）；<code>e4-v24</code>（<code>clandestine</code>）的三个干扰项也全是“公开透明”（<code>open / transparent / public</code>）；<code>e4-v26</code>（<code>derogatory</code>）的三个干扰项全是“客观/赞美”（<code>objective / neutral / complimentary</code>）！",
                    "<strong>规律二（看句内限定词锁唯一）</strong>：遇到 <code>Only authorized officials</code>（仅限授权官员）锁定 <strong>classified</strong>；遇到 <code>hidden from public view</code> 锁定 <strong>clandestine</strong>；遇到 <code>Calling... a fool</code> 锁定 <strong>derogatory</strong>；遇到 <code>one side a voice</code> 锁定 <strong>bias</strong>！",
                    "<strong>规律三（区分 <code>whistleblower</code>（人）与 <code>disclosure</code>（物））</strong>：<code>e4-v21</code> 四个选项同时放了 <code>whistleblower</code> 和 <code>disclosure</code>！看谓语主语——“谁”揭发了机构内部不端行为（<code>A ___ exposed wrongdoing</code>）？必须选表人的 <strong>whistleblower</strong>，不能选表物的 <code>disclosure</code>！",
                ],
            ),
            example(
                "Unit 10 核心词汇填空四连真题演练（<code>e4-v21</code> / <code>v22</code> / <code>v24</code> / <code>v26</code>）",
                p(
                    "① <code>A ___ exposed wrongdoing inside the agency.</code> (A. quotation / B. whistleblower / C. caption / D. disclosure)<br>"
                    "② <code>Only authorized officials could read the ___ documents.</code> (A. publicly available / B. published / C. classified / D. unrestricted)<br>"
                    "③ <code>The operation was ___ and hidden from public view.</code> (A. clandestine / B. open / C. transparent / D. public)<br>"
                    "④ <code>Calling the source a fool is an example of ___ language.</code> (A. objective / B. neutral / C. derogatory / D. complimentary)"
                ),
                "四道题完美示范“词性/主体锁定 + 三反一正秒排”，每题不超过 5 秒！",
                [
                    "<strong>① 选【B. whistleblower】</strong>：主语必须是能做出 <code>exposed wrongdoing</code>（揭露不端行为）动作的<strong>人</strong>！A（引语）、C（图注）、D（披露内容）全是无生命名词，秒选 B！",
                    "<strong>② 选【C. classified】</strong>：前面限定 <code>Only authorized officials</code>（只有获授权官员才能阅读），说明文件高度保密，三个公开义干扰项 A/B/D 自动抱团淘汰，锁定 <strong>classified（机密的）</strong>！",
                    "<strong>③ 选【A. clandestine】</strong>：并列线索词 <code>and hidden from public view</code>（隐匿于公众视野之外）直接指明选“秘密进行的”，B/C/D 三个公开透明词全部出局！",
                    "<strong>④ 选【C. derogatory】</strong>：<code>Calling the source a fool</code>（把消息来源骂作蠢货）显然属于人身贬损语言，排除中性的 A/B 与赞美的 D（<code>complimentary</code>＝赞美的），锁定 <strong>derogatory（贬损的）</strong>！",
                ],
                "补齐其余四词：<code>under electronic ___</code>（<strong>surveillance</strong> 监视）、<code>Giving only one side a voice reveals media ___</code>（<strong>bias</strong> 偏向）、<code>startling ___ about monitoring</code>（<strong>disclosures</strong> 披露内容）、<code>national security and individual ___</code>（<strong>privacy</strong> 隐私）！",
                tag="期末词汇·四连秒杀",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    "<strong>绝不要把 <code>classified</code> 误译“已分类的”</strong>：在情报、政府与军事新闻中，<code>classified documents / information</code> 铁定指<strong>机密文件 / 保密信息</strong>！",
                    "<strong>看清 <code>complimentary</code> vs <code>complementary</code></strong>：干扰项里出现的 <code>complimentary</code>（带 i）＝赞美的/免费的，与 <code>derogatory</code>（贬损的）恰好是一对标准反义词！",
                    "<strong><code>disclosures</code>（复数）与 <code>whistleblower</code>（单数人）别选混</strong>：前者是“被披露出来的情报内容”，后者是“吹哨揭秘的人”。",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>棱镜八词安全隐私战：<code>whistleblower</code> 吹哨揭黑幕，<code>classified</code> 机密 <code>clandestine</code> 暗，<code>surveillance</code> 监视 <code>disclosures</code> 曝，只听一面露 <code>bias</code>，骂人蠢货 <code>derogatory</code>！</strong>"),
            ),
        ),
        section(
            "eiv-ch2-s2",
            "第二讲：经济学人级外刊精读法——从“选词色彩”与“引语消息源”一眼识破媒体偏向",
            "偏向侦测",
            intuition(
                "零基础直觉：同样讲“新闻客观中立”，为什么 A 报让你觉得斯诺登很危险，B 报却让你觉得他很温和可敬？",
                [
                    "顶级外刊记者从不会粗暴地在文章里写“我认为斯诺登是个坏蛋！”或“我觉得斯诺登是个大英雄！”——那样太不专业了！真正的<strong>媒体偏向（Media Bias）</strong>都是隐形的，藏在两把极其隐蔽的“剪辑剪刀”里：",
                    "<strong>第一把剪刀叫“负载词选择（Loaded Diction）”</strong>：同样是身份曝光，用 <code>unmask</code>（撕下面具）就带着抓贼的负面警报感；同样是大量招人，用 <code>hiring binge</code>（疯狂招人狂潮）就带着失控讽刺感；而反过来，一连串抛出 <code>quiet, smart, easy-going and self-effacing</code>（安静、聪明、随和、谦逊不张扬），瞬间把人物塑造成温和理性的邻家精英！",
                    "<strong>第二把剪刀叫“消息源挑选（Source Selection）”</strong>：记者决定把麦克风递给谁说话！如果整篇报道 80% 的引语都来自<strong>情报机构与前 CIA 官员</strong>（Text A），读者自然满脑子都是“泄密危害与刑事起诉风险”；如果大篇幅引用<strong>近距离采访者的正面人格素描</strong>（Text B），读者自然会对斯诺登生出同情与理解！",
                ],
            ),
            principle(
                "Unit 10 Text A vs. Text B 媒体偏向对比矩阵（期末态度题核心考源！）",
                [
                    table(
                        ["媒体偏向侦测维度", "Unit 10 Text A（偏向官方 / 安全视角）", "Unit 10 Text B（偏向同情 / 人物视角）"],
                        [
                            [
                                "<strong>叙事焦点</strong>",
                                "侧重泄密对情报体系的<strong>损害、安全漏洞与法律起诉风险</strong>（prosecution / legal charges）",
                                "侧重呈现斯诺登作为个体的<strong>理性动机、平和性格与良知抉择</strong>",
                            ],
                            [
                                "<strong>代表负载词（选词色彩）</strong>",
                                "<strong><code>unmask</code></strong>（揭露/撕下面具）、<strong><code>hiring binge</code></strong>（疯狂招人潮）等偏负面/警示色彩词",
                                "<strong><code>quiet, smart, easy-going and self-effacing</code></strong>（安静、聪明、随和、谦逊低调）等正面褒义形容词串",
                            ],
                            [
                                "<strong>核心引语消息源（Sources）</strong>",
                                "较多引用<strong>情报部门与前 CIA 官员</strong>等官方体制内声音",
                                "重点引用近距离接触斯诺登的<strong>采访者（interviewers）</strong>的正面评价",
                            ],
                            [
                                "<strong>整体报道倾向</strong>",
                                "偏审慎质疑、批判安全隐患",
                                "<strong>更同情斯诺登（encourages a sympathetic view of him）</strong>",
                            ],
                        ],
                    ),
                    "<strong>期末态度题最核心区分（难点必背！）</strong>：作答媒体偏向与引语作用题时，一定要分清两个层次——<br>① <strong>第一层（采访者的直接评价）</strong>：<code>quiet, smart, easy-going and self-effacing</code> 是受访者/采访者嘴里说出的直接评语；<br>② <strong>第二层（记者筛选引语所体现的报道倾向）</strong>：记者明明可以挑一句批评斯诺登的话，却偏偏把这四个正面词放进正文里，这<strong>促使读者对斯诺登产生同情视角（encourages a sympathetic view of him）</strong>！",
                ],
            ),
            diagram(
                "外刊“媒体偏向（Media Bias）”四维显微镜",
                r"""
                  ┌───────────────────────────────────────┐
                  │   如何侦测一篇英文报道的隐形偏向？      │
                  └───────────────────┬───────────────────┘
          ┌───────────────────────────┼───────────────────────────┐
          ▼                           ▼                           ▼
  [1. 标题与导语定调]         [2. 负载词感情色彩]          [3. 消息源配比失衡]
  强调“泄密危害/起诉”         unmask / hiring binge        只引 CIA / 政府官员
       vs.                        vs.                          vs.
  强调“良知/吹哨人”           quiet / smart / self-effacing 只引采访者 / 律师 / 民权派
          └───────────────────────────┼───────────────────────────┘
                                      ▼
                     [4. 结论：区分“谁说的话”与“记者为何选这话”！]
""",
                "记牢经济学人精读法：报道本身哪怕没出现一个 I think，选词和引语配比已经把立场写在了脸上！",
            ),
            derivation(
                "解答外刊“引语作用题（How does quoting... affect...）”三步公式",
                [
                    "<strong>Step 1：先判断引语本身的感情极性</strong>。把引号里的核心形容词/动词划出来，标上 <code>+</code>（正面：<code>quiet, smart, easy-going, self-effacing</code>）或 <code>-</code>（负面：<code>arrogant, reckless, traitor</code>）。",
                    "<strong>Step 2：对照题干问的是“谁”的效应</strong>。题干问 <code>How does quoting interviewers who call Snowden \"...\" affect the portrayal?</code>（引用采访者称其安静、聪明、随和、谦逊的话，对人物刻画产生什么影响？）——正向形容词连珠炮，必然是<strong>引导读者形成同情/正面印象（encourages a sympathetic view）</strong>！",
                    "<strong>Step 3：三杀无关功能项</strong>。外刊人物描写引语只服务于“塑造人物形象/情感倾向”，凡是选项说“强调法律指控（legal charges）”“解释监听程序如何运作（how the program operates）”或者方向相反（<code>arrogant</code> 傲慢），一秒全排！",
                ],
            ),
            example(
                "Unit 10 Text B 态度与引语作用真题模拟精讲（<code>e4-read-tb-5</code>）",
                p(
                    "【Text B 模拟 · Unit 10】How does quoting interviewers who call Snowden \"quiet, smart, easy-going and self-effacing\" affect the portrayal?<br>"
                    "A. It emphasizes the legal charges.<br>"
                    "B. It encourages a sympathetic view of him.<br>"
                    "C. It explains how the program operates.<br>"
                    "D. It presents him as arrogant."
                ),
                "抓牢引号里的四个高纯度正面形容词——尤其认识难词 <strong><code>self-effacing</code>（谦逊低调的、不爱出风头的）</strong>，它正是 <code>arrogant</code>（傲慢自大）的绝对反义词！",
                [
                    "<strong>逐词解码</strong>：<code>quiet</code>（沉静温和）、<code>smart</code>（聪慧敏锐）、<code>easy-going</code>（随和好相处）、<code>self-effacing</code>（谦逊低调、不居功自傲）——清一色 4 个 <code>+</code> 号正面人格标签！",
                    "<strong>逐项排雷</strong>：<br>• A 项（强调法律指控）：那是 Text A 引用情报官的侧重点，与人格赞美完全无关，排！<br>• C 项（解释项目运作原理）：四个词全是描写性格，没提一个技术细节，排！<br>• D 项（把他描绘成傲慢的人）：与 <code>self-effacing</code>（谦逊不张扬）<strong>完全反义</strong>，秒排！<br>• <strong>B 项（It encourages a sympathetic view of him.）</strong>：精准点明记者挑选这段正面引语的效果是“引导读者对他抱持同情与善意的视角”，锁定 <strong>B</strong>！",
                ],
                "积累外刊态度题超级高频褒贬词对：<code>sympathetic</code>（同情的）vs <code>critical / skeptical</code>（批判/怀疑的）；<code>self-effacing</code>（谦逊低调）vs <code>arrogant</code>（傲慢自大）；<code>objective / balanced</code>（客观平衡）vs <code>biased / one-sided</code>（偏颇片面）。",
                tag="Text B 模拟·偏向侦测",
            ),
            warn(
                "媒体偏向阅读高频避坑清单",
                [
                    "<strong>认识 <code>self-effacing</code> 别猜反意思</strong>：<code>efface</code>＝抹去，<code>self-effacing</code> 字面“把自己抹淡”＝<strong>谦逊低调、不爱出风头</strong>，绝不是贬义的“自我毁灭”！",
                    "<strong>切忌把“单边引语”直接等同于“记者亲口断言”</strong>：正确说法是“记者选用该引语<strong>引导/促使</strong>读者产生某种倾向（<code>encourages a sympathetic view</code>）”，而直接做出人格评价的主体是采访者（<code>interviewers</code>）！",
                    "<strong>留意 Text A 特有词汇 <code>unmask</code> 与 <code>hiring binge</code></strong>：前者指“揭穿/曝光（特工/泄密者真实身份）”，后者指情报外包机构“疯狂扩招潮”，均带有对安全管控松懈的批判色彩！",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>看穿外刊偏向术，一查负载二查源：A 篇官源谈起诉，<code>unmask</code> 扩招带警示；B 篇访者赞温和，安静聪慧谦逊随，引语选材促同情！</strong>"),
            ),
        ),
        section(
            "eiv-ch2-s3",
            "第三讲：报刊英语 U3 / U8 / U10 全三单元跨章串讲与态度题终极矩阵",
            "实战演练",
            intuition(
                "考前全局视角：把报刊英语 U3、U8、U10 三大单元放在一张棋盘上看，你会发现惊人的命题对称美！",
                [
                    "现在我们已经学完了期末考试的全部三个课内报刊单元——<strong>Unit 3（移民）、Unit 8（厌女与媒体）、Unit 10（斯诺登与监控）</strong>。为什么老师偏偏挑这三个单元进期末考？因为它们恰好组成了外刊精读的<strong>“铁三角能力模型”</strong>：",
                    "① <strong>Unit 3</strong> 教你读懂<strong>硬新闻（倒金字塔 + 提案状态）与双面反差评论</strong>；<br>② <strong>Unit 8</strong> 教你读懂<strong>报刊版面术语 + 社会热点解释性报道 + 归因批判评论</strong>；<br>③ <strong>Unit 10</strong> 教你读懂<strong>同一事件的 A/B 双篇媒体偏向对比与消息源剖析</strong>！",
                    "把这三个单元的 28 个核心词、3 篇 Text B 标题立意和外刊通用态度词放在一起打通，期末报刊 50 分稳拿 42+ 分！",
                ],
            ),
            principle(
                "报刊英语三单元 Text B 核心立意速查总表（冲刺 10 分教师自编阅读！）",
                [
                    table(
                        ["单元与文章标题 / 关键词", "作者 / 出处", "核心逻辑与反差张力", "最可能的教师自编题考向"],
                        [
                            [
                                "<strong>Unit 3 Text B</strong><br><em>Why we like migrants but not immigration</em>",
                                "Peter Kellner<br><em>The Times</em>",
                                "对身边具体移民个体（<code>migrants</code>）抱好感 <strong>vs.</strong> 对宏观移民现象/政策（<code>immigration</code>）心存忧虑",
                                "① 标题反差内涵<br>② 个人经历转向公共议题的转折段作用<br>③ 公众矛盾心态归因",
                            ],
                            [
                                "<strong>Unit 8 Text B</strong><br><em>Elliot Rodger's California shooting spree: further proof that misogyny kills</em>",
                                "Jessica Valenti",
                                "仅贴“<code>madman</code>”个人疯子标签会 <strong><code>ignores a stark truth about our society</code></strong>（掩盖社会厌女真相）",
                                "① 标题 <code>further proof</code> 态度推断<br>② 副标题（deck）反驳 <code>madman</code> 的深意<br>③ 版面术语 <code>headline/deck/byline/caption</code>",
                            ],
                            [
                                "<strong>Unit 10 Text B</strong><br><em>quiet, smart, easy-going and self-effacing</em>（Snowden 报道）",
                                "对比 Text A 官方消息源",
                                "通过选用采访者正面人格引语，呈现更具同情心的 <strong><code>sympathetic view</code></strong>",
                                "① 引语如何影响人物刻画<br>② 对比 A/B 篇消息源与用词偏向<br>③ 区分采访者评价与记者选材倾向",
                            ],
                        ],
                    ),
                ],
            ),
            derivation(
                "报刊阅读“40 分高分时间与精准度双控策略”",
                [
                    "<strong>策略一（词汇 10 分：5 分钟全对保底）</strong>：考前把 28 个核心词（U3 的 6 个 + U8 的 14 个 + U10 的 8 个）按“词性 + 中文 + 同义触发词”过三遍，考场遇到 Text A 原句挖空直接 3 秒一题，给后面的阅读和主观题省出宝贵时间！",
                    "<strong>策略二（Text A 10 分：用熟题优势稳拿）</strong>：Unit 8 Text A 五道雨课堂原题已烂熟于胸；若考到 U3/U10 Text A，先看导语 5W1H 与各方引语主语，防 <code>proposed</code>、<code>allegedly</code>、<code>NOT</code> 三大雷！",
                    "<strong>策略三（Text B 10 分：先看标题与副标题再做题）</strong>：因为 Text B 是教师自编新题，题目必然高度紧扣每篇的核心思辨主线（U3 个人 vs 宏观、U8 疯子 vs 社会厌女、U10 同情引语 vs 媒体偏向）！选答案时，<strong>凡是与主线核心反差高度一致的选项，正确率高达 90%！</strong>",
                ],
            ),
            example(
                "三单元跨章“混合词池 + 态度辨析”综合模拟实战",
                p(
                    "【综合题 1（跨章词汇混战）】<code>Only authorized officials could access the ___ files, yet a ___ inside the agency exposed the ___ surveillance program to the press.</code><br>"
                    "请从 U3/U8/U10 词库中填入最精准的三词组合。<br><br>"
                    "【综合题 2（跨章立场配对）】以下三句分别最契合哪一篇 Text B 的核心立意？<br>"
                    "① Attributing mass violence solely to individual insanity obscures deeper cultural hostility.<br>"
                    "② Selecting favorable descriptions from interviewers nudges readers toward a more sympathetic stance.<br>"
                    "③ People's warmth toward newcomers they know personally often coexists with anxiety over national policy."
                ),
                "把三单元的词汇和 Text B 核心思想全部打散重组，用同义改写做终极体检！",
                [
                    "<strong>综合题 1 答案</strong>：依次填入 <strong><code>classified</code></strong>（机密文件）→ <strong><code>whistleblower</code></strong>（机构内部吹哨人/揭弊者）→ <strong><code>clandestine</code></strong>（秘密进行的监控项目）！（全句：只有获授权官员才能查阅这些机密文件，但机构内部的一名揭弊者向媒体曝光了这项秘密监控计划。）",
                    "<strong>综合题 2 精准配对</strong>：<br>• ① 对应 <strong>Unit 8 Text B</strong>（<code>individual insanity</code>＝<code>madman</code>；<code>obscures deeper cultural hostility</code>＝<code>ignores a stark truth about our society</code> 掩盖社会厌女敌意！）。<br>• ② 对应 <strong>Unit 10 Text B</strong>（<code>favorable descriptions from interviewers</code>＝<code>quiet, smart, easy-going and self-effacing</code>；<code>nudges readers toward a more sympathetic stance</code>＝促使读者形成同情视角！）。<br>• ③ 对应 <strong>Unit 3 Text B</strong>（<code>warmth toward newcomers they know personally</code>＝<code>like migrants</code>；<code>anxiety over national policy</code>＝<code>not immigration</code>！）。",
                ],
                "看到这三句学术级英文同义改写，是不是瞬间有一种“任凭教师怎么改写 Text B 选项，我都能一眼认出原话”的通透感？这就是外刊精读的真正内功！",
                tag="三单元总检·同义改写",
            ),
            warn(
                "跨单元复习最易忽视的 2 处细节",
                [
                    "<strong>考前务必核对教材 U3 / U8 / U10 Text A 课本原句</strong>：词汇填空题库是模拟语境句，期末原卷大概率直接挖空教材 Text A 原句，重点记住那 28 个词在课文原句里的前后搭配！",
                    "<strong>警惕 <code>allegations</code>（U3 名词）/ <code>allege</code>（U8 动词）/ <code>allegedly</code>（U8 副词）三兄弟词性混淆</strong>：空前有 <code>the</code> 选名词 <code>allegations</code>，空缺谓语选动词 <code>allege</code>，空在主谓之间修饰动词选副词 <code>allegedly</code>！",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>报刊三章铁三角：三单元反差个体与宏观，八单元批驳疯子揭厌女，十单元选词引语识偏向；二十八词分清词性稳拿十，三篇 B 篇扣住主旨必高分！</strong>"),
            ),
        ),
    ],

    # =========================================================================
    # CH 3 · 段落信息匹配（Locating）与课外新闻阅读
    # =========================================================================
    3: [
        section(
            "eiv-ch3-s1",
            "第一讲：四级段落信息匹配（Locating · 10×1分）——唐迟“三层定位词 + 双线索核验”速解术",
            "Locating心法",
            intuition(
                "零基础直觉：为什么 1,000 词的 Locating 长篇匹配，有人做 25 分钟错一半，学霸却 10 分钟全对？",
                [
                    "很多同学拿到四级型段落信息匹配（期末阅读 Section A，10 题 × 1 分 = 10 分），习惯像读小说一样从 A 段第一个单词死啃到 N 段最后一个单词，结果读到第 5 段早就忘了第 1 段写了啥，回头看题又得重读一遍，时间彻底崩盘！",
                    "唐迟《阅读的逻辑》把长篇匹配一语道破：<strong>Locating 根本不是“文学鉴赏”，而是“在超市货架上拿着购物清单扫码找货”！</strong>你绝不能进超市把一万件商品说明书全读一遍再买菜，而是必须<strong>先看题干划出独一无二的“条形码（定位词）”</strong>，再快速扫读各段首尾句与醒目词，一旦扫到匹配区，立刻用<strong>“同义改写 + 第二线索”</strong>双保险锁死答案！",
                ],
            ),
            principle(
                "唐迟“三层定位词筛选法” + 高频同义改写映射总表",
                [
                    table(
                        ["定位词优先级", "具体词类特征（最不易被改写！）", "为什么好用？", "实战示例"],
                        [
                            [
                                "<strong>第一层：黄金定位词</strong>（首选！）",
                                "<strong>人名、地名、机构名、年份、数字、百分比、专有名词、引号词</strong>",
                                "在文章里几乎 <strong>100% 原样照抄</strong>，眼球扫过一眼发光！",
                                "<code>1992</code>、<code>Monday</code>、<code>two branches</code>、<code>9 p.m.</code>、<code>The Times</code>",
                            ],
                            [
                                "<strong>第二层：白银定位词</strong>（次选）",
                                "<strong>具体低频名词、带连字符复合词、专业概念词</strong>",
                                "很难用普通词完全替代，即使改写也高度集中在同一语义场",
                                "<code>shift workers</code>、<code>operating costs</code>、<code>library access</code>、<code>grant</code>",
                            ],
                            [
                                "<strong>第三层：青铜核验词</strong>（用来复核，不单作初定位！）",
                                "<strong>动词、程度副词、否定词、比较级、因果词</strong>",
                                "出题人最爱做<strong>同义改写（Paraphrase）</strong>的地方——决定你能不能防住假匹配！",
                                "<code>barely changed ↔ little effect</code>；<code>extended ↔ staying open until nine</code>",
                            ],
                        ],
                    ),
                    "<strong>绝不可用来定位的“废柴词”</strong>：文章大标题主题词（比如整篇文章都在讲 library / climate change，你拿 <code>library</code> 去定位，全篇 12 段每段都有，等于白找！）。",
                ],
            ),
            diagram(
                "Locating 段落信息匹配 10 分钟满分 SOP 流程图",
                r"""
  [Step 1 · 1.5 分钟] 先读全部 10 道题干（严禁先读全文！）
       └─ 每题圈出 2 个关键词：[1个黄金/白银定位词] + [1个青铜动作/态度核验词]
       └─ ★ 抬头扫一眼指令：是否写着 "NB: You may choose any paragraph more than once"！

  [Step 2 · 6.5 分钟] 顺着 A → B → C ... 逐段扫读原文（读一段，清该段命中的所有题！）
       └─ 重点扫：段首句 + 段尾句 + 转折句(but/however) + 大写/数字
       └─ 发现某题定位词 → 停下来精读该句 → 启动【双线索核对】！

  [Step 3 · 2.0 分钟] 核验“同义改写 + 因果/否定”并补漏剩余 1-2 题
       ├─ 线索 1 命中（如 weekend = Saturday or Sunday）
       └─ 线索 2 命中（如 barely changed = little effect，无否定反转）──▶ 铁定锁死！
""",
                "为什么“逐段清题”比“逐题翻全文”快 3 倍？因为逐题翻全文你要把文章读 10 遍，逐段扫读全文只需要读 1 遍！",
            ),
            derivation(
                "“双线索同义改写核验”核心心法（绝不靠“长得像原词”盲选！）",
                [
                    "<strong>铁律一：警惕“单原词诱饵”</strong>。四级型 Locating 最阴险的套路，是把 B 段里的两个熟词抄进题干，但偷偷改动了动作或否定关系（比如原文说“周末访问量几乎没变”，干扰段可能也提到了“周末”，却说“周末举办了儿童活动”）！只对上 1 个原词绝不能选！",
                    "<strong>铁律二：双线索吻合＝100% 稳对</strong>。真正正确的匹配段，必然同时命中<strong>至少两处语义对应（哪怕全都是同义替换，一个原词都没有！）</strong>——例如题干说 <code>The change had little effect on Saturday or Sunday visits.</code>，原文说 <code>weekend attendance barely changed</code>：线索① <code>Saturday or Sunday visits</code> ＝ <code>weekend attendance</code>；线索② <code>had little effect</code> ＝ <code>barely changed</code>——零原词重合，却是 100% 铁板钉钉的正确答案！",
                    "<strong>铁律三：必看 <code>NB</code> 可重复使用提示</strong>。很多同学看到 C 段已经被第 1 题选过了，就把 C 段划掉不再看，结果后面有一题恰好也选 C！只要考卷印了 <code>NB: You may choose any paragraph more than once</code>，一般会有 1–2 个段落被选两次！",
                ],
            ),
            example(
                "校内考纲官方 Locating 三段示范逐句拆解（<code>e4-ex3</code>）",
                p(
                    "【原文三段】<br>"
                    "<strong>A</strong> A city survey found that many residents finished work after the library closed.<br>"
                    "<strong>B</strong> In response, two branches began staying open until nine on weekdays.<br>"
                    "<strong>C</strong> After a month, evening visits had doubled, though weekend attendance barely changed.<br><br>"
                    "【待匹配句子】<br>"
                    "① The change had little effect on Saturday or Sunday visits.<br>"
                    "② A mismatch between working hours and library access was identified.<br>"
                    "③ A pair of sites extended their schedules."
                ),
                "注意看！这三道官方示范题里<strong>几乎没有任何一个实词是原词照抄的</strong>，100% 靠“双线索同义改写”命中！",
                [
                    "<strong>① → 匹配【C 段】</strong>：<br>• 线索 1（时间主体同义替换）：<code>Saturday or Sunday visits</code>（周六日访问）↔ C 段 <code>weekend attendance</code>（周末到馆人数）；<br>• 线索 2（效果程度同义替换）：<code>had little effect</code>（几乎没影响）↔ C 段 <code>barely changed</code>（几乎没变化）！双线索严丝合缝！",
                    "<strong>② → 匹配【A 段】</strong>：<br>• 线索 1（冲突事实抽象概括）：<code>A mismatch between working hours and library access</code>（工作时间与图书馆开放时间不匹配）↔ A 段 <code>finished work after the library closed</code>（居民下班时图书馆已经关门）；<br>• 线索 2（动作同义替换）：<code>was identified</code>（被发现/查明）↔ A 段 <code>A city survey found</code>（一项城市调查发现）！",
                    "<strong>③ → 匹配【B 段】</strong>：<br>• 线索 1（数量主体同义替换）：<code>A pair of sites</code>（两个地点）↔ B 段 <code>two branches</code>（两家分馆）；<br>• 线索 2（措施同义替换）：<code>extended their schedules</code>（延长了开放时间表）↔ B 段 <code>began staying open until nine on weekdays</code>（工作日开始营业至晚九点）！",
                ],
                "总结这组黄金同义替换词对：<code>two branches = a pair of sites</code>；<code>staying open until nine = extended schedules</code>；<code>barely changed = little effect</code>；<code>weekend = Saturday or Sunday</code>；<code>survey found = was identified</code>！",
                tag="官方示范·同义替换",
            ),
            warn(
                "Locating 考场 3 大高频失分坑",
                [
                    "<strong>盲目划掉已选段落</strong>：忘记检查 <code>NB: You may choose any paragraph more than once</code>，导致漏掉重复段落的送分题！",
                    "<strong>只见树木不见森林（原词陷阱）</strong>：看见某段和题干撞了一个大词就直接写字母，没核对否定词（<code>barely / rarely / fail to</code>）与因果方向！",
                    "<strong>逐题回读浪费 20 分钟</strong>：一定坚持“先划 10 题关键词 → 顺着 A 到末段扫一遍文章 → 读一段清一段”的高效流水线！",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>Locating 莫通读，先划十题双锚点；人名数字黄金钥，同义改写双核验；顺段清题快三倍，牢记 NB 可重选！</strong>"),
            ),
        ),
        section(
            "eiv-ch3-s2",
            "第二讲：课外新闻阅读（5×2分）——五大高频出题点与干扰项七大雷区",
            "新闻四选一",
            intuition(
                "零基础直觉：课外新闻文章我们考前没见过，凭什么照样稳拿 8–10 分？",
                [
                    "期末阅读第 4 部分是<strong>课外新闻四选一（5 题 × 2 分 = 10 分，四级难度）</strong>。虽然文章是全新的，但英语硬新闻的写作套路和老师出题的“五个固定靶心”几十年从来没变过！",
                    "想象一份城市政策新闻：周一政府宣布下个月试行两家图书馆延长开放三个月，由现有拨款支付，期满看人数和成本决定是否继续。如果是你当出题老师，你会怎么挖坑考学生？——你肯定会问：① 周一发生了什么？（坑：故意把“<strong>宣布</strong>试点”写成“试点开始/永久批准”）；② 谁提的需求？（坑：原文两类人，选项偷偷加 <code>Only</code> 砍掉一类）；③ 钱从哪来？（坑：把“现有拨款 <code>existing grant</code>”改成“新税/涨价”）；④ 续期看什么？（坑：原文 <code>both A and B</code>，选项只给 <code>Only A</code>）；⑤ 最佳标题？（坑：把“三个月试点 <code>trial</code>”夸大成“永久改革 <code>permanent change</code>”）！",
                ],
            ),
            principle(
                "课外新闻阅读“五大黄金靶心 + 干扰项七大雷区”全图谱",
                [
                    table(
                        ["新闻五大必考靶心", "原文高频锚点词", "出题人惯用干扰项雷区", "唐迟一秒排雷铁律"],
                        [
                            [
                                "<strong>① 时间轴分离陷阱</strong>（宣布 vs. 实施）",
                                "<code>announced on Monday... starting next month</code>",
                                "把“周一宣布计划”偷换成“周一正式开始/调查结束/永久拨款获批”",
                                "<strong>划时间线！</strong>区分 <code>announced</code>（宣布日）与 <code>starting</code>（生效日）！",
                            ],
                            [
                                "<strong>② 群体范围偷换</strong>（两者兼有 vs. 唯一）",
                                "<code>Students and shift workers had requested...</code>",
                                "加入绝对限定词：<code>Only library staff / Only retired readers</code>",
                                "<strong>见 <code>Only / All / Never / Alone</code> 亮红灯！</strong>原文说两类人群时，<code>Only</code> 几乎必错！",
                            ],
                            [
                                "<strong>③ 资金与来源辨析</strong>（存量 vs. 新增）",
                                "<code>An existing grant will cover the trial.</code>",
                                "杜撰新增筹资渠道：<code>A new tax / Higher fees / Private donations</code>",
                                "盯死修饰词 <strong><code>existing</code>（现有的）</strong>，一刀排除所有带 <code>new / higher</code> 的假选项！",
                            ],
                            [
                                "<strong>④ 并列条件完整度</strong>（缺一不可）",
                                "<code>review both attendance and operating costs</code>",
                                "只提一半并加绝对词：<code>Only the number of books / cost alone / grant alone</code>",
                                "见 <strong><code>both A and B</code></strong>，选项必须同时包含 A 和 B，单提一项直接毙掉！",
                            ],
                            [
                                "<strong>⑤ 最佳新闻标题题</strong>（试点 vs. 永久）",
                                "<code>a three-month trial</code>（三个月试行）",
                                "过度夸大性质：<code>Libraries announce permanent change</code>；或无中生有：<code>New fees fund...</code>",
                                "<strong>精准对标新闻导语！</strong><code>trial</code>（试行） ↔ <code>tests</code>（测试/试点），绝不选 <code>permanent</code>（永久）！",
                            ],
                        ],
                    ),
                ],
            ),
            diagram(
                "新闻时间轴与条件完整性双轨校验模型",
                r"""
  [时间轴分离]
     过去(had requested)      周一(on Monday)          下个月(next month)        三个月后(after trial)
    学生与倒班工人提诉求 ──▶ 市政府【宣布】试点 ──▶ 试点【正式开始】 ──▶ 评估[人数 + 成本]决定去留
                               ▲                       ▲
                          问 Monday 选 announced！   别把下月的事提前到周一！

  [性质边界]
     three-month trial（三个月试行） ==  tests later hours（测试延迟闭馆）
                                    ≠   permanent change（永久改革！）
""",
                "做完新闻细节题，顺手画一条“过去—宣布—开始—评估”四点时间线，100% 免疫时间偷换坑！",
            ),
            derivation(
                "课外新闻四选一“先题后文 4 步拿满分法”",
                [
                    "<strong>Step 1（题文同序铁律）</strong>：英语四级及大学期末新闻阅读的 4 道细节题基本严格遵循<strong>“题文同序”</strong>（第 1 题在第一句/第一段，第 2 题在第二句，以此类推），最后第 5 题通常是主旨/最佳标题题！",
                    "<strong>Step 2（先圈题干疑问词）</strong>：<code>What happened on Monday</code>（问周一动作）、<code>Who asked for</code>（问诉求人）、<code>How... paid for</code>（问资金）、<code>What will determine</code>（问决定因素）、<code>Which headline</code>（问标题概括）。",
                    "<strong>Step 3（排除绝对词与未提及项）</strong>：选项中出现 <code>only / alone / permanent / reject / never</code> 时，必须回原文找到一模一样的极端限定词才能选，否则直接打叉！",
                    "<strong>Step 4（最佳标题三要素检验）</strong>：一个合格的英文新闻标题必须满足：① <strong>用一般现在时</strong>（如 <code>City tests later library hours</code>）；② <strong>紧扣导语核心主体与动作</strong>；③ <strong>不夸大（试点≠永久）、不缩水、不编造新信息</strong>！",
                ],
            ),
            example(
                "课外新闻干扰项“精准排雷”示范（聚焦时间、资金与标题三雷）",
                p(
                    "【新闻原文片段】<em>\"The city announced on Monday that two libraries would stay open until 9 p.m. on weekdays for a three-month trial starting next month. ... An existing grant will cover the trial. Officials said they would review both attendance and operating costs before deciding whether to continue.\"</em><br>"
                    "请快速戳穿下面三个看似合理的假选项的死因：<br>"
                    "• 假选项 1（对应 What happened on Monday?）：<code>Permanent funding was approved.</code><br>"
                    "• 假选项 2（对应 What will determine whether the program continues?）：<code>The size of the grant alone.</code><br>"
                    "• 假选项 3（对应 Which headline best fits?）：<code>Libraries announce permanent change.</code>"
                ),
                "每条假选项都精准踩中我们上面的“七大雷区”之一：性质偷换、残缺绝对词、夸大试点！",
                [
                    "<strong>假选项 1 死因</strong>：两重硬伤！原文周一只是 <code>announced</code>（宣布）了一项三个月试行，且资金来自原本已有的 <code>existing grant</code>，既非“永久资金（Permanent funding）”，也非“周一刚批准（was approved）”！",
                    "<strong>假选项 2 死因</strong>：偷换条件 + 绝对词 <code>alone</code>！原文说要同时评估 <code>both attendance and operating costs</code>（到馆人数与运营成本），根本不是单靠拨款规模（<code>the size of the grant alone</code>）决定！",
                    "<strong>假选项 3 死因</strong>：把暂时性 <code>three-month trial</code>（三个月试行）夸大为 <code>permanent change</code>（永久变革），而且宣布主体是 <code>The city</code>（市政府）而非图书馆自行宣布！正确标题是 <strong><code>City tests later library hours</code></strong>（<code>tests</code> 完美对应 <code>trial</code>！）。",
                ],
                "积累新闻标题高频压缩动词：<code>test / trial</code>（试行）、<code>move to / plan to</code>（推进/计划）、<code>vow to</code>（誓言）、<code>curb / slash</code>（削减/遏制）、<code>spark / fuel</code>（引发/助推）！",
                tag="新闻四选一·排雷示范",
            ),
            warn(
                "课外新闻阅读 3 大考场禁区",
                [
                    "<strong>禁区一：用常识替原文做决定</strong>。比如看到“延长营业时间”就凭直觉猜“肯定要涨费用（Higher fees）或收新税（A new tax）”——新闻阅读一切以白纸黑字为准，原文写了 <code>An existing grant</code> 就只能选 <code>An existing grant</code>！",
                    "<strong>禁区二：忽略“<code>both A and B</code>”里的第二个并列项</strong>。如果三个选项里都有 <code>Only / alone</code>，直接重点核查唯一包含两项并列的选项！",
                    "<strong>禁区三：被长标题迷惑</strong>。外刊好标题讲究简明精准（5–7 个词，一般现在时），如 <code>City tests later library hours</code>，精准涵盖“主语 City + 试行性质 tests + 核心事件 later library hours”！",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>课外新闻五靶心：宣布实施分清时，群体资金防 Only，<code>existing</code> 排新税，<code>both...and...</code> 莫缺半，<code>trial</code> 试行 <code>tests</code> 标题，绝不夸成永久改！</strong>"),
            ),
        ),
        section(
            "eiv-ch3-s3",
            "第三讲：课外新闻五连题全流程拆解（<code>e4-read-news-1</code> 至 <code>e4-read-news-5</code>）",
            "双题实战",
            intuition(
                "全流程考场实演：用 2 分钟把整组 5 道课外新闻题一气呵成全对！",
                [
                    "光讲理论不练真题等于纸上谈兵！本讲直接拿出题库收录的完整 5 题组<strong>《城市图书馆延迟闭馆试点报道》（<code>e4-read-news-1</code> 至 <code>e4-read-news-5</code>）</strong>，带你完整体验一遍“从划题干 → 定位原文每句话 → 逐项击毙干扰项 → 30 秒复查收官”的考场实战节奏！",
                ],
            ),
            principle(
                "全文逐句解剖与 5 题“一对一精准映射表”",
                [
                    p("<strong>【完整新闻短文】</strong><br><strong>[S1]</strong> The city announced on Monday that two libraries would stay open until 9 p.m. on weekdays for a three-month trial starting next month. <strong>[S2]</strong> Students and shift workers had requested longer hours in a survey. <strong>[S3]</strong> An existing grant will cover the trial. <strong>[S4]</strong> Officials said they would review both attendance and operating costs before deciding whether to continue."),
                    table(
                        ["题号与题干", "精准定位句", "正确答案与同义对应", "全部干扰项死因速览"],
                        [
                            [
                                "<strong>#1</strong> What happened on Monday?",
                                "<strong>[S1]</strong> <code>announced on Monday... for a three-month trial</code>",
                                "<strong>A. The city announced a trial.</strong>",
                                "B(关门)反义；C(调查结束)时间错位；D(永久资金获批)无中生有",
                            ],
                            [
                                "<strong>#2</strong> Who asked for longer opening hours?",
                                "<strong>[S2]</strong> <code>Students and shift workers had requested longer hours</code>",
                                "<strong>B. Students and shift workers</strong>（<code>asked for</code> ↔ <code>requested</code>）",
                                "A(Only staff)绝对+错对象；C(官员)错对象；D(Only retired)无中生有",
                            ],
                            [
                                "<strong>#3</strong> How will the trial be paid for?",
                                "<strong>[S3]</strong> <code>An existing grant will cover the trial.</code>",
                                "<strong>C. An existing grant</strong>（<code>paid for</code> ↔ <code>cover</code>）",
                                "A(新税)/B(涨费)/D(私人捐赠)全被 <code>existing</code> 排除！",
                            ],
                            [
                                "<strong>#4</strong> What will determine whether the program continues?",
                                "<strong>[S4]</strong> <code>review both attendance and operating costs before deciding</code>",
                                "<strong>D. Attendance and operating costs</strong>",
                                "A/B/C 全含 <code>Only / alone</code> 且偷换条件！",
                            ],
                            [
                                "<strong>#5</strong> Which headline best fits the report?",
                                "<strong>[S1] 导语全景</strong>",
                                "<strong>A. City tests later library hours</strong>（<code>tests</code> ↔ <code>trial</code>）",
                                "B(permanent)夸大；C(reject)反义；D(New fees)违背 S3！",
                            ],
                        ],
                    ),
                ],
            ),
            derivation(
                "期末阅读理解 40 分（四大板块）全局时间分配与冲刺公式",
                [
                    "<strong>板块 1：Locating 段落匹配（10×1=10 分）→ 限时 10–12 分钟</strong>。先划 10 题双锚点 → 从 A 段顺扫清题 → 留心 <code>NB</code> 可重选。",
                    "<strong>板块 2：报刊 Text A（5×2=10 分）→ 限时 7–8 分钟</strong>。遇 Unit 8 熟题秒杀并二次核对 <code>NOT</code>；遇 U3/U10 盯紧 <code>proposed / allegedly / bias</code>。",
                    "<strong>板块 3：报刊 Text B 教师自编（5×2=10 分）→ 限时 9–10 分钟</strong>。紧扣三篇核心反差（U3 个体 vs 宏观、U8 疯子 vs 社会厌女、U10 引语倾向），优先精读转折句与引语前后句。",
                    "<strong>板块 4：课外新闻阅读（5×2=10 分）→ 限时 7–8 分钟</strong>。利用“题文同序”逐句定位，严杀 <code>Only / permanent / new tax</code> 等过度推理干扰项！",
                    "<strong>总计 35 分钟稳拿 40 分阅读理解</strong>，给后面的 ITW 英译中（15 分）、英文简答（7 分）和 200 字中文讨论（8 分）留出充裕的 40+ 分钟精雕时间！",
                ],
            ),
            example(
                "全 5 题逐题实战演练（体验“题文同序 + 同义映射”丝滑节奏）",
                p(
                    "结合上方 [S1]–[S4] 新闻短文，完成下面两组高阶拓展检验：<br>"
                    "① 为什么 [S3] 里的动词 <strong><code>cover</code></strong> 能直接匹配 #3 题干里的 <strong><code>be paid for</code></strong>？请再举出 2 个外刊表示“支付/资助”的常见同义替换词。<br>"
                    "② 如果把 #5 标题改成 <code>City extends all library hours permanently</code>，它同时犯了哪 <strong>3 个</strong>致命新闻阅读错误？"
                ),
                "训练你像命题老师一样拆解外刊同义改写与“多重偷换干扰项”！",
                [
                    "<strong>① 外刊“经费支付”高频同义族</strong>：<code>cover the cost/trial</code>（承担费用）＝ <code>pay for</code> ＝ <code>fund / finance</code>（资助）＝ <code>foot the bill for</code>（买单）！看到 #3 问 <code>How will the trial be paid for?</code>，一眼定位到 [S3] 的 <code>cover</code>，主语 <code>An existing grant</code> 直接送分！",
                    "<strong>② <code>City extends all library hours permanently</code> 三重硬伤全揭秘</strong>：<br>• 错一（范围夸大）：原文 [S1] 是 <code>two libraries</code>（两家分馆），绝不是 <code>all library</code>（全部图书馆）！<br>• 错二（时间遗漏）：原文只延长了 <code>on weekdays</code>（工作日），不包括周末！<br>• 错三（性质篡改）：原文是 <code>a three-month trial</code>（三个月试行），绝不是 <code>permanently</code>（永久）！<br>对比正确标题 <code>City tests later library hours</code>：主体准确（City）、性质准确（tests＝试行）、内容准确（later library hours＝延长闭馆时间），无懈可击！",
                ],
                "掌握这种“显微镜查错法”，无论期末课外新闻考环保、医疗、科技还是市政，你都能像做小学数学一样一眼锁定唯一真选项！",
                tag="五连实战·命题视角",
            ),
            warn(
                "阅读理解涂卡与复查 2 大血泪教训",
                [
                    "<strong>别把 2 分题的时间全耗在 1 分题上</strong>：Locating 每题只有 1 分，卡壳 1 道题超过 90 秒立刻先做标记跳过，先把后面每题 2 分的 Text A/B 与课外新闻稳稳拿住，最后再回头用排除法秒杀！",
                    "<strong>审清 <code>NOT / EXCEPT / LEAST</code> 反向提问词</strong>：只要题干出现否定提问词，立刻在旁边画一个醒目的 <code>✗</code>，提醒自己“找错的，别选对的”！",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>一题一句顺序找，<code>cover</code> 支付 <code>request</code> 求；<code>existing</code> 存量排新费，<code>both</code> 兼顾杀 <code>alone</code>；试行 <code>trial</code> 对 <code>tests</code> 标，三十五分稳四十分！</strong>"),
            ),
        ),
    ],
}
