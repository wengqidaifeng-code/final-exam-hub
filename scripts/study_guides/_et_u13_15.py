# -*- coding: utf-8 -*-
"""《大学英语（翻译）》精讲模块：Unit 13–15（ch=8, 9, 10，共 9 讲）"""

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

CHAPTERS_U13_15: dict[int, list[dict]] = {
    # =========================================================================
    # CH 8 · Unit 13 定语从句：合分换替
    # =========================================================================
    8: [
        section(
            "et-ch8-s1",
            "第一讲：英语“右开放” vs. 汉语“左封闭”——合并法、分译法与替换法",
            "空间架构",
            intuition(
                "零基础直觉：为什么把英语长定语全塞进“……的”里，读起来像被人掐住脖子？",
                [
                    "请你试着一口气念完这句病句：“他错过了使他面试迟到的早班火车。”——是不是瞬间缺氧想打人？明明是“他错过了早班火车，结果面试迟到了”这么简单的两件事，为什么初学者老爱把它们硬揉成一团？",
                    "教材 Unit 13（P165–166）给出了最一针见血的语言学解释：<strong>英语定语从句挂在中心词右边，像一列可以无限往右挂车厢的火车，呈“右开放状”；而汉语定语只能堵在中心词左边，空间极其有限、不能随意堆叠扩展，呈“左封闭状”！</strong>",
                    "所以处理英语定语从句，绝不能死脑筋全往前硬塞！必须掌握教材四字总纲——<strong>合、分、换、替</strong>！本讲先吃透“合（合并法）、分（分译法）、替（替换法）”三大基本结构手术！",
                ],
            ),
            principle(
                "核心理论：右开放 vs. 左封闭 & 定语从句“合、分、替”三大基本译法",
                [
                    "<strong>必背单选理论原话（<code>eng-s51</code>！）</strong>：从语言结构上看，英语的定语从句呈<strong>“右开放”</strong>状（可向右无限延伸扩展），而汉语的定语习惯置于被修饰词之前，呈<strong>“左封闭”</strong>状。",
                    table(
                        ["核心译法", "适用条件（一眼判断！）", "教材 Unit 13 经典原例", "满分地道汉译"],
                        [
                            [
                                "<strong>① 合并法（前置合译）</strong>",
                                "<strong>较短的限制性定语从句</strong>（译成中文不超过 10–12 字，信息与先行词紧不可分）",
                                "<code>The book that I bought yesterday is useful.</code>",
                                "我昨天买<strong>的</strong>那本书很有用。（合为“……的”前置定语）",
                            ],
                            [
                                "<strong>② 分译法（拆句后置）</strong>",
                                "<strong>较长的限制性定语从句</strong>，以及绝大多数<strong>非限制性定语从句</strong>（逗号隔开，尤指 <code>which</code> 指代前面整件事！）",
                                "<code>He missed the early train, ==which== made him late for the interview.</code>（<code>eng-j38</code>）",
                                "他错过了早班火车，<strong>结果面试迟到了</strong>。（严禁前置合并！）",
                            ],
                            [
                                "<strong>③ 替换法（破除定语结构）</strong>",
                                "<code>There be + n. + who/that...</code>、<code>It is + n. + who...</code> 等存在/强调句型，直接打破英文定语外壳！",
                                "<code>There is a man downstairs ==who wants to see you==.</code>（例 24，<strong>判断原题 <code>eng-j25</code>！</strong>）",
                                "<strong>楼下有人找你。</strong>（彻底破除“有一个想见你的男人”的洋泾浜定语！）",
                            ],
                        ],
                    ),
                    "<strong>判断原题原话（<code>eng-j24</code>！）</strong>：英语<strong>非限制性定语从句</strong>比限制性定语从句更频繁地使用<strong>分译法</strong>，常译成汉语的并列句、复合句或独立句。",
                ],
            ),
            diagram(
                "英语“右开放” vs. 汉语“左封闭”空间对照图",
                r"""
[英语：右开放状 — 中心词在左，车厢向右无限挂！]
  [中心词] ──▶ (定语从句 1) ──▶ (定语从句 2) ──▶ (介词短语修饰) ──▶ ... 无限延伸

[汉语：左封闭状 — 修饰语挤在中心词左边，超过 12 字就爆仓！]
  (短定语 ≤12字) + 的 + [中心词]   ◀── OK，用【合并法】！
  (超长定语 >15字 / 逗号非限制性)  ◀── 爆仓！立刻用【分译法】拆到右边独立成句！
""",
                "记死界线：短而紧→合并前置；长或带逗号→分译后置；There be... who→替换破壳！",
            ),
            derivation(
                "定语从句“合 / 分 / 替”三秒选法公式",
                [
                    "<strong>Step 1：先扫有没有 <code>There is/are... who/that</code></strong>。有的话直接用<strong>替换法</strong>破除定语外壳（例：<code>There are many people who believe...</code> → 许多人认为……，绝不写“有许多相信……的人”！）。",
                    "<strong>Step 2：再扫关系词前面有没有逗号（非限制性定语从句）</strong>。只要有逗号，90% 以上直接<strong>分译法</strong>，顺着原文顺序往后译成并列分句，必要时重复先行词或用“这/它”承接！",
                    "<strong>Step 3：无逗号的限制性定语从句看长度</strong>。译出来 ≤12 个字 → <strong>合并法</strong>放“……的”前面；超过 15 个字 → <strong>分译法</strong>先说出主句，再另起短句补充说明！",
                ],
            ),
            example(
                "Unit 13 “分译 vs. 替换”高频判断实战（<code>eng-j25</code> / <code>eng-j38</code>）",
                p(
                    "① 判断：将 “<code>There is a man downstairs who wants to see you.</code>” 译为“楼下有人找你”，打破了原文的定语结构，属于教材所说的“替换法”。<br>"
                    "② 判断：翻译 “<code>He missed the early train, which made him late for the interview.</code>” 时，由于非限制性定语从句较短，最地道的译法是将其前置合并为“使他面试迟到的早班火车被他错过了”。"
                ),
                "句①检验 <code>There is... who...</code> 的替换法定义；句②检验“指代整句的 <code>which</code> 非限制性定语从句绝不能前置”的红线！",
                [
                    "<strong>① 判【对（A）】</strong>：原文用 <code>who wants to see you</code> 作定语修饰 <code>a man</code>。译成“楼下有人找你”完全打破了“……的男人”这种英语定语框架，直接变为汉语连动存在句，正是教材 P168 例 24 定义的<strong>替换法</strong>！",
                    "<strong>② 判【错（B）】</strong>：这是一个极其阴险的课外拓展陷阱！句中逗号后的 <code>which</code> 指代的根本不是 <code>the early train</code>（火车本身不会让他迟到），而是前面<strong>“错过了早班火车”这整件事</strong>！因此无论从句长短，绝对禁止前置合并，必须采用<strong>分译法</strong>顺译结果：<strong>他错过了早班火车，结果面试迟到了。</strong>",
                ],
                "变式巩固：<code>She passed the bar exam on her first try, which surprised everyone.</code> → 她第一次参加司法考试就通过了，<strong>这让所有人都大吃一惊</strong>（<code>which</code> 指代整件事，译“这”顺接！）。",
                tag="课内+课外判断必杀",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    "<strong>单选 <code>eng-s51</code> 方向千万别反选</strong>：英语定语从句＝<strong>右开放</strong>，汉语定语＝<strong>左封闭</strong>！想象英语往右长尾巴，汉语往左戴帽子，永不记反！",
                    "<strong><code>which</code> 指代整句的铁律</strong>：逗号 + <code>which</code> 指代前文整件事时，永远不能前置作定语，必须后置分译！",
                    "<strong><code>There is/are... who/that</code> 拒绝“有……的……”翻译腔</strong>：如 <code>There are some students who never review notes.</code> → 有些学生从不复习笔记（替换法！）。",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>英右开放汉左闭，定语四招合分换替；短紧合并放“的”前，长非限制拆句走，<code>There is...who</code> 破壳替，整句 <code>which</code> 必后分！</strong>"),
            ),
        ),
        section(
            "et-ch8-s2",
            "第二讲：兼有五大状语功能的定语从句转化术（因、果、让、条、目）",
            "逻辑显化",
            intuition(
                "零基础直觉：英语定语从句常常“披着定语的外衣，干着状语的活”！",
                [
                    "看这句教材超级经典原例：<code>The scientist, who was dog-tired, went on with the experiment.</code>",
                    "如果你死板按定语来翻，写成“那位筋疲力尽的科学家继续做实验”，有没有觉得缺了点灵魂？为什么？因为“筋疲力尽”和“继续实验”之间明明有着强烈的<strong>转折让步关系</strong>！中国人一定会把这层隐藏逻辑挑明：<strong>“那位科学家虽已筋疲力尽，但还是继续进行实验。”</strong>",
                    "这就是教材 Unit 13 四字诀里最考验功力、也最爱考单选的一字——<strong>“换（转换法）”</strong>：英语习惯把逻辑关系悄悄藏在 <code>who / which / where</code> 定语从句里，汉语是“意合重逻辑”语言，翻译时必须把隐藏的<strong>原因、结果、让步、条件、目的</strong>五大状语关系翻出来！",
                ],
            ),
            principle(
                "定语从句兼有五大状语功能全景对照表（单选 <code>eng-s52/53/54</code> 原题全收！）",
                [
                    table(
                        ["隐藏状语功能", "常用汉语显化关联词", "教材 Unit 13 必背原例（直接考单选！）", "教材满分转化译文"],
                        [
                            [
                                "<strong>① 原因状语</strong>（<code>eng-s53</code> 原题！）",
                                "<strong>因为…… / 由于……</strong>",
                                "<code>A solid fuel, like coal or wood, can only burn at the surface, ==where it comes into contact with the air==.</code>（例 30，P168）",
                                "像煤或木材这样的固体燃料只能在表面燃烧，<strong>因为表面接触空气</strong>。",
                            ],
                            [
                                "<strong>② 结果状语</strong>",
                                "<strong>因此…… / 所以…… / 以致……</strong>",
                                "<code>He forgot to bring the key, which forced him to wait outside for two hours.</code>",
                                "他忘了带钥匙，<strong>结果/因此</strong>只好在门外等了两个小时。",
                            ],
                            [
                                "<strong>③ 让步状语</strong>（<code>eng-s52</code> 原题！）",
                                "<strong>虽然（虽已）……，但还是…… / 尽管……</strong>",
                                "<code>The scientist, ==who was dog-tired==, went on with the experiment.</code>（例 37，P169）",
                                "那位科学家<strong>虽已</strong>筋疲力尽，<strong>但还是</strong>继续进行实验。",
                            ],
                            [
                                "<strong>④ 条件状语</strong>",
                                "<strong>只要…… / 如果…… / 凡是……</strong>",
                                "<code>Any substance that is heated will expand.</code> / <code>A man who has no ambition achieves nothing.</code>",
                                "<strong>如果/只要</strong>把任何物质加热，它就会膨胀。/ 一个人<strong>如果</strong>没有志向，就会一事无成。",
                            ],
                            [
                                "<strong>⑤ 目的状语</strong>（<code>eng-s54</code> 原题！）",
                                "<strong>以使…… / 以便…… / 为了……</strong>",
                                "<code>We have to oil the moving parts of the machine, ==the friction of which may be greatly reduced==.</code>（例 44，P170）",
                                "我们必须给机器的运动部件加润滑油，<strong>以使摩擦大大减少</strong>。",
                            ],
                        ],
                    ),
                ],
            ),
            diagram(
                "定语从句隐含逻辑“五维探测仪”",
                r"""
把主句（A）与定语从句（B）并排摆在一起，问 1 个逻辑问题：
  ├── B 解释 A 为什么发生？       （表面接触空气 → 只能在表面烧）  ──▶ 原因（因为……）
  ├── B 是 A 引发的后果？         （忘带钥匙 → 只好门外等）        ──▶ 结果（因此/结果……）
  ├── B 与 A 形成反差矛盾？       （筋疲力尽 vs 继续实验）         ──▶ 让步（虽已……但还是……）
  ├── B 是 A 成立的前提/假设？    （含 any / a man / 科学规律）    ──▶ 条件（只要/如果……）
  └── B 是 A 动作追求的预期效果？ （含 may/can/will + 给机器加油） ──▶ 目的（以使/以便……）
""",
                "一句话诀窍：看“因为/因此/虽然/只要/以使”五个词，直接反推定语从句兼有何种状语功能！",
            ),
            derivation(
                "单选秒杀 + 翻译实战“逻辑显化三步法”",
                [
                    "<strong>Step 1：在单选题中倒看汉语译文标志词</strong>。题干给了英文原句和教材中文译文，问“体现了定语从句兼有哪种状语功能”——扫一眼中文里的关联词直接秒杀：“因为”→<strong>原因</strong>，“虽已……但还是……”→<strong>让步</strong>，“以使/以便”→<strong>目的</strong>，“只要/如果”→<strong>条件</strong>，“因此/结果”→<strong>结果</strong>！",
                    "<strong>Step 2：在主观英译汉中主动问“为什么/为了啥/矛盾吗”</strong>。遇到逗号后的 <code>who / which / where / the N of which</code>，别机械重复先行词，先测一遍五维探测仪，添上恰当汉语关联词，分数直接跃升一档！",
                    "<strong>Step 3：留意情态动词 <code>may / can / will</code> 暗藏目的</strong>。例 44 中 <code>the friction of which may be greatly reduced</code> 里的 <code>may</code> 正是“得以/以使”的目的暗示词！",
                ],
            ),
            example(
                "教材 Unit 13 五大状语转化三连真题实战（<code>eng-s52</code> / <code>s53</code> / <code>s54</code>）",
                p(
                    "请分别指出下列三道课内真题中定语从句兼有的状语功能，并核对精准译文：<br>"
                    "① <code>The scientist, ==who was dog-tired==, went on with the experiment.</code><br>"
                    "② <code>A solid fuel, like coal or wood, can only burn at the surface, ==where it comes into contact with the air==.</code><br>"
                    "③ <code>We have to oil the moving parts of the machine, ==the friction of which may be greatly reduced==.</code>"
                ),
                "三道题分别对应让步、原因、目的三大高频考点！先找主从逻辑关系，再配对汉语灵魂关联词。",
                [
                    "<strong>① 让步状语</strong>：<code>dog-tired</code>（像狗一样累→筋疲力尽）与 <code>went on with the experiment</code>（继续实验）形成鲜明反差！不可死译“那个筋疲力尽的科学家继续实验”，应显化让步：<strong>那位科学家虽已筋疲力尽，但还是继续进行实验。</strong>",
                    "<strong>② 原因状语</strong>：固体燃料为什么只能在表面燃烧？因为只有表面接触空气！<code>where</code> 虽表面是地点关系副词，实则交代科学原因，译为：<strong>像煤或木材这样的固体燃料只能在表面燃烧，因为表面接触空气。</strong>",
                    "<strong>③ 目的状语</strong>：为什么要给机器运动部件涂润滑油？为了大大减少摩擦！注意句中的 <code>the friction of which</code>（其摩擦）与情态动词 <code>may</code>，显化目的译为：<strong>我们必须给机器的运动部件加润滑油，以使摩擦大大减少。</strong>",
                ],
                "补齐第 4 类条件状语变式：<code>A teacher who does not love students cannot be a good educator.</code> → 教师<strong>如果</strong>不爱学生，就不可能成为优秀的教育工作者。",
                tag="课内真题·逻辑显化",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    "<strong><code>dog-tired</code> 勿望文生义</strong>：地道口语/书面语，意为<strong>筋疲力尽、累极了</strong>，绝不是“像狗一样困”。",
                    "<strong>别把 <code>where</code> 一律死译“在……的地方”</strong>：在科学解释句中，<code>where</code> 引导的定语从句极常兼有<strong>原因状语</strong>功能（如 <code>eng-s53</code> 例 30）或<strong>条件状语</strong>功能（见 Unit 14）！",
                    "<strong>五大状语功能清单别漏记</strong>：原因、结果、让步、条件、目的（注意没有“时间”或“方式”作为主要五类！）。",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>定语外壳状语心，因果让条目五宗亲：累极仍做是让步，表面触气是原因，涂油减摩为目的，显化关联最传神！</strong>"),
            ),
        ),
        section(
            "et-ch8-s3",
            "第三讲：多重嵌套定语从句（“大树剪枝”）拆译综合实战",
            "长句实战",
            intuition(
                "实战总攻：当一个英语句子里连续套了 3 个定语从句（<code>who... which... that...</code>），怎么下刀才不乱？",
                [
                    "在期末第 57 题课外英译汉和六级/考研长难句里，最让人头皮发麻的不是生词，而是<strong>“俄罗斯套娃式定语链”</strong>：主语后面跟一个 <code>which</code>，<code>which</code> 里面又挂一个 <code>who</code>，<code>who</code> 里面再挂一个过去分词或 <code>in which</code>！",
                    "其实只要记住武峰和唐静的<strong>“大树剪枝原则”</strong>：一棵大树不管挂了多少枝杈，<strong>从主干往后逐节切开，短的合并前置，长的分译独立，有逻辑的显化为状语</strong>，组合运用 Unit 13 的“合、分、换、替”，45 词的怪兽也能切得像切豆腐一样齐整！",
                ],
            ),
            principle(
                "多重定语从句“组合拳”拆解规则表",
                [
                    table(
                        ["定语链常见结构", "典型英文信号", "最佳“合分换替”组合拳"],
                        [
                            [
                                "<strong>并列双定语从句</strong>",
                                "<code>who A but who B</code> / <code>which A and which B</code>",
                                "第一个短可前置合并，第二个若长则后置分译，中间用“虽然……却……”显化转折！",
                            ],
                            [
                                "<strong>链式套娃定语从句</strong>",
                                "<code>N1 which... N2 that... N3 where...</code>",
                                "严禁从右往左倒着硬翻！按英文自然顺序<strong>层层顺译拆短句</strong>，用“它/这种/其中”衔接先行词。",
                            ],
                            [
                                "<strong>介词 + <code>which / whom</code></strong>",
                                "<code>by which / in which / of which / through which</code>",
                                "先找先行词还原介词短语（如 <code>by which</code>＝通过这种手段；<code>the friction of which</code>＝它的摩擦），再按顺译或目的/因果分译。",
                            ],
                            [
                                "<strong>先行词 + 分词 + 定语从句</strong>",
                                "<code>N + V-ed/V-ing + that/which...</code>",
                                "分词短语通常前置合并，长定语从句拆成后置分句，避免左右打架。",
                            ],
                        ],
                    ),
                ],
            ),
            diagram(
                "三层套娃定语从句“顺流拆节”实战图",
                r"""
原句（三层套娃 + 介词+which）：
  Modern cities depend heavily on [smart grids],
      ├─(层1·which) which rely on [real-time sensors]
      │                 └─(层2·that) that collect vast data from [households],
      └─(层3·by which) by which engineers can balance electricity supply and prevent blackouts.

                ▼ 严禁从后往前倒翻！按顺流拆成 3 个竹节短句 ▼

  [节1·主干]      现代城市高度依赖智能电网。
  [节2·层1+层2]   智能电网依靠实时传感器，从千家万户采集海量数据，
  [节3·层3转目的] 工程师借此便能平衡电力供应、防止停电事故。
""",
                "核心铁律：两层以上嵌套定语从句，一律“由左向右顺流拆节”，严禁倒翻成 40 字大长定语！",
            ),
            derivation(
                "多定语长难句“四刀流”考场拆译法",
                [
                    "<strong>第一刀（划界）</strong>：用斜杠 <code>/</code> 在每一个 <code>which / who / that / where / prep.+which</code> 前面画断句线，一眼看清有几层。",
                    "<strong>第二刀（定锚）</strong>：给每个关系词画箭头指回它真正的先行词（特别注意 <code>which</code> 是指代前一个名词还是前一整句话！）。",
                    "<strong>第三刀（配招）</strong>：给每一节贴上标签——【合】（短定语放“的”前）、【分】（长定语独成句）、【换】（显化因/果/让/条/目）、【替】（破除 <code>There is</code> 壳）。",
                    "<strong>第四刀（顺读润色）</strong>：通读中文全句，删除多余的“的”字（一条检验标准：一句中文里连续出现 3 个以上“的”字，一定需要再拆！）。",
                ],
            ),
            example(
                "多定语嵌套真题级长句综合实战（双例精拆）",
                p(
                    "① <code>The modern world is a world of highly-skilled \"experts\" who have had to devote the greater part of their lives to a very limited field of study in order to compete with their fellows.</code>（源自 Unit 2 练习 <code>eng-ec8</code>）<br>"
                    "② <code>We must design a curriculum that nurtures students' curiosity, which is often suppressed by rote learning, so that they become lifelong learners who dare to question authority.</code>"
                ),
                "句①演示长限制性定语从句如何用“重复先行词（这些专家）”分译法解套；句②演示“合 + 分 + 目的 + 合”四招联用！",
                [
                    "<strong>句①反面病句</strong>：“现代世界是一个为了和同行竞争而不得不把一生大部分时间奉献给一个非常有限研究领域的高技能‘专家’的世界。”——一口气 50 字大长定语，喘不过气！",
                    "<strong>句①四刀流重构</strong>：先用【合】译主干和短修饰 → “当今的世界是精通业务的‘专家’的世界”；再在 <code>who</code> 处下刀用【分】重复先行词“这些专家”起新句 → “<strong>这些专家</strong>都不得不用自己一生的大部分时间研究一个十分狭小的领域”；最后顺译目的状语 → “这样才能与同行竞争。”",
                    "<strong>句②四刀流重构</strong>：① <code>that nurtures students' curiosity</code> 短定语先【合】或顺译：“我们必须设计一套能够激发学生好奇心的课程体系”；② 逗号后 <code>which is often suppressed by rote learning</code> 非限制性定语用【分】+【换（转折）】+ 去被动：“然而，这种好奇心往往受到死记硬背的压抑”；③ <code>so that... who dare to question authority</code> 目的顺译+短定语【合】：“以便培养他们成为敢于质疑权威的终身学习者。”",
                    "<strong>句②满分译文</strong>：<strong>我们必须设计一套能够激发学生好奇心的课程体系——这种好奇心往往在死记硬背中遭到压抑——从而使他们成长为敢于质疑权威的终身学习者。</strong>",
                ],
                "检验“的”字密度：改写后的两句满分译文节奏舒展，毫无大长定语拥堵感，直接达到期末英译汉一类卷标准！",
                tag="多定语组合实战",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    "<strong>连续三个“的”字就是翻译腔警报</strong>：写完每句英译汉后扫一眼“的”字数量，一旦出现“……的……的……的……”，立刻拆成独立分句或把其中一个定语动态化！",
                    "<strong>重复先行词是最优雅的衔接术</strong>：拆分 <code>who / which</code> 从句时，不要只会写“它/他们”，像官方译文那样重复具体名词（“这些专家”“这种好奇心”“这一概念”），清晰度立刻倍增！",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>多定嵌套莫倒翻，斜杠划界找先行；短合长分顺流切，重复名词接后句，三“的”连珠必动刀！</strong>"),
            ),
        ),
    ],

    # =========================================================================
    # CH 9 · Unit 14 状语从句：上下连贯
    # =========================================================================
    9: [
        section(
            "et-ch9-s1",
            "第一讲：时间与地点状语从句灵活转译——并列平行结构与科学规律转条件句",
            "时地转化",
            intuition(
                "零基础直觉：为什么 <code>when / till / where</code> 明明表时间地点，教材却偏要译成“就”和“如果”？",
                [
                    "先读这句日常英语：<code>I was about to speak when Mr. Smith cut in.</code> 如果死板把 <code>when</code> 译成“当……的时候”，变成“当史密斯先生插嘴的时候，我正想讲”，不仅啰嗦，而且把突发打断的戏剧感全毁了！地道汉语用平行并列句一气呵成：<strong>“我正想讲，史密斯先生就插嘴了。”</strong>",
                    "再看物理定理：<code>A body at rest will not move till a force is exerted on it.</code> 这根本不是在讲“几点钟到几点钟”，而是在讲牛顿第一定律的<strong>客观前提条件</strong>！所以教材 Unit 14 把它精彩地转译成汉语条件句：<strong>“若无外力的作用，静止的物体则不会移动。”</strong>",
                    "甚至连地点词 <code>where</code> 也会“跨界变身”条件词！掌握了时间/地点状语从句的<strong>跨界转译</strong>，Unit 14 的核心单选题与判断题直接全盘拿下！",
                ],
            ),
            principle(
                "时间 & 地点状语从句灵活转译全表（教材 Unit 14 P180 核心考源！）",
                [
                    table(
                        ["英语状语从句", "灵活转译方向", "教材 Unit 14 必背原例", "满分地道汉译与考点标注"],
                        [
                            [
                                "<strong>时间状语从句</strong>（<code>be about to... when...</code> / <code>as</code>）",
                                "<strong>译为汉语并列 / 平行结构</strong>（正想…就… / 一边…一边…）",
                                "<code>I was about to speak ==when== Mr. Smith cut in.</code>（例 11，<strong>判断原题 <code>eng-j26</code>！</strong>）",
                                "<strong>我正想讲，史密斯先生就插嘴了。</strong>（<code>as</code> 例：一边唱一边走）",
                            ],
                            [
                                "<strong>时间状语从句</strong>（<code>not... till / until</code>）",
                                "<strong>转译为汉语条件句</strong>（若无……则不会…… / 除非……否则不能……）",
                                "<code>A body at rest will not move ==till== a force is exerted on it.</code>（例 13，<strong>单选原题 <code>eng-s55</code>！</strong>）",
                                "<strong>若无外力的作用，静止的物体则不会移动。</strong>（科学规律隐含条件！）",
                            ],
                            [
                                "<strong>地点状语从句</strong>（<code>where</code>）",
                                "<strong>转译为汉语条件句</strong>（如果…… / 只要哪里……就在哪里……）",
                                "<code>The materials are excellent for use ==where== the value of the workpieces is not high.</code>（例 16，<strong>单选原题 <code>eng-s56</code>！</strong>）",
                                "<strong>如果零件价值不高</strong>，使用这些材料是最好不过的了。",
                            ],
                            [
                                "<strong>多义连词 <code>while</code></strong>（<strong>判断原题 <code>eng-j39</code>！</strong>）",
                                "三大语义精准分流：<strong>时间 / 让步 / 对比</strong>",
                                "① <code>While I was reading...</code><br>② <code>While he was a good observer, he had no power of reasoning.</code>（U1 热身！）<br>③ <code>Some like tea, while others prefer coffee.</code>",
                                "① <strong>当……时</strong>（时间）<br>② <strong>虽然 / 尽管</strong>（让步）<br>③ <strong>而</strong>（对比）",
                            ],
                            [
                                "<strong>瞬间时间连词</strong>（<code>the instant / the moment / immediately</code>）",
                                "译为紧扣动作的“<strong>一……就……</strong>”",
                                "<code>Our genes \"program\" us ==the instant== the fertilized ovum is formed.</code>（Unit 15 练习 <code>eng-ec10</code>！）",
                                "受精卵<strong>一</strong>形成，基因<strong>就</strong>给我们编好了“程序”。",
                            ],
                        ],
                    ),
                ],
            ),
            diagram(
                "<code>when / till / where / while</code> 跨界转译决策雷达",
                r"""
  ├── be about to / was doing ... when ...  ──▶ 并列平行：正要/正在……，突然/就……
  ├── 客观定律 + not ... till / until ...    ──▶ 条件句：  若无……，则不会……（否则不能……）
  ├── 通用情境 + where（无具体物理地名）      ──▶ 条件句：  如果…… / 只要哪里……就在哪里……
  └── while                                 ──▶ 句首多“尽管(让步)”；句中对比译“而”；动作同时才译“当…时”！
""",
                "记死一句神规律：当 when / until / where 表达科学定理或普遍适用前提时，一律转译汉语条件句！",
            ),
            derivation(
                "破解“时间/地点转条件”的三步判断术",
                [
                    "<strong>Step 1：先判是“一次具体往事”还是“普遍客观规律”</strong>。具体往事（过去时 <code>Yesterday he didn't leave until 10 p.m.</code>）乖乖译时间：“直到晚上十点才离开”；普遍规律（一般现在时 / <code>will</code> 表达物理、工程、管理法则）优先考虑转译条件句！",
                    "<strong>Step 2：看 <code>where</code> 后面是不是具体地名</strong>。后面是具体的地点（<code>Put it back where you found it</code>）译地点“放回原处”；后面是抽象情形/工况（<code>where the value of the workpieces is not high</code>、<code>where there is a will</code>）果断转译条件“如果…… / 只要……就……”！",
                    "<strong>Step 3：检验 <code>while</code> 三义排位</strong>。看到 <code>while</code> 放在句首且前后一正一反，90% 是让步“<strong>虽然/尽管</strong>”；放在两句中间对比两群人/两件事，译“<strong>而</strong>”；只有两个持续动作同时发生才译“当……时”！",
                ],
            ),
            example(
                "教材 Unit 14 三大必考真题连破（<code>eng-s55</code> / <code>s56</code> / <code>j26</code>）",
                p(
                    "① <code>A body at rest will not move ==till== a force is exerted on it.</code>（例 13）<br>"
                    "② <code>The materials are excellent for use ==where== the value of the workpieces is not high.</code>（例 16）<br>"
                    "③ <code>I was about to speak ==when== Mr. Smith cut in.</code>（例 11）"
                ),
                "三句全部直接命中期末单选题与判断题库！精准匹配它们在汉语中转化后的句式名称。",
                [
                    "<strong>① 转为汉语条件句（<code>eng-s55</code>）</strong>：<code>a body at rest</code>＝静止的物体；<code>a force is exerted on it</code>＝施加外力（被动转名词短语“外力的作用”）。<code>not... till</code> 表达物理定律前提，转译为条件句：<strong>若无外力的作用，静止的物体则不会移动。</strong>",
                    "<strong>② 转为汉语条件句（<code>eng-s56</code>）</strong>：<code>workpieces</code>＝工件/零件；<code>where</code> 引导工况适用范围，而非物理地点，转译为条件句并前置：<strong>如果零件价值不高，使用这些材料是最好不过的了。</strong>",
                    "<strong>③ 转为汉语并列/平行结构（<code>eng-j26</code>）</strong>：<code>be about to... when...</code> 表达千钧一发的打断感，顺译为平行并列句：<strong>我正想讲，史密斯先生就插嘴了。</strong>（判断题若问“将时间状语从句译作了汉语的并列/平行结构”，秒判<strong>对 / 涂 A</strong>！）",
                ],
                "核对课外判断 <code>eng-j39</code>：“英语连词 <code>while</code> 既可引导时间状语从句（当……时），也可引导让步或对比状语从句（虽然/尽管、而）”→ 秒判<strong>对（涂 A）</strong>！",
                tag="教材原例·高频必考",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    "<strong>单选 <code>eng-s55</code> / <code>s56</code> 切勿按字面选“时间/地点”</strong>：题干明确问译成“若无外力作用……”和“如果零件价值不高”是转化成了哪种汉语复句，答案双双锁定<strong>条件句</strong>！",
                    "<strong><code>workpieces</code> 工程词别认错</strong>：<code>workpiece</code>＝工件 / 零件，不是“工作作品”。",
                    "<strong><code>not... until</code> 的两种正译</strong>：具体事件多译“直到……才……”；科学规律/普遍条件可译“若无……则不会…… / 除非……否则不能……”。",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong><code>be about to...when</code> 正想就，并列平行最顺口；科学规律 <code>not...till</code>、工况 <code>where</code> 皆转条件句；<code>while</code> 三身当、虽、而！</strong>"),
            ),
        ),
        section(
            "et-ch9-s2",
            "第二讲：原因、条件、让步（无条件句）与目的状语从句的语序调配",
            "因条让目",
            intuition(
                "零基础直觉：英语喜欢“先果后因、先做后目的”，汉语怎么挪位置才上下连贯？",
                [
                    "读一句英语常见语序：<code>We postponed the outdoor concert because a heavy storm was approaching.</code>（我们推迟了露天音乐会，因为暴风雨快来了。）——英语重结果，经常把 <code>because</code> 原因从句甩在主句后面。",
                    "但汉语讲究<strong>“先因后果、先让步后转折、先条件后结论”</strong>，我们更习惯说：“<strong>由于</strong>暴风雨即将来临，我们推迟了露天音乐会。”",
                    "不过要注意：<strong>目的状语从句（<code>so that / in order that / for fear that</code>）是个灵活的“双面派”</strong>——放在前面译“<strong>为了…… / 以防……</strong>”可以，放在后面译“<strong>以便…… / 以免……</strong>”也完全可以！期末判断题专门在这里埋了一颗雷，今天一举排掉！",
                ],
            ),
            principle(
                "原因、条件、让步（含无条件句）、目的四大状语从句语序与关联全表",
                [
                    table(
                        ["状语从句类别", "核心引导词", "汉译位置与转化技巧", "教材原例与满分译文"],
                        [
                            [
                                "<strong>原因状语从句</strong>",
                                "<code>because / since / as / for / now that</code>",
                                "英语常后置，汉译多按<strong>先因后果</strong>前置（有时甚至拆成前句主句，用“所以/因此”引出结果）；若需强调原因也可保留后置用“之所以……是因为……”。",
                                "<code>computers solve problems only because they are \"programmed\" to do so.</code>（U15 <code>eng-ec10</code>）→ 电脑<strong>之所以</strong>能解决问题，<strong>是因为</strong>人们给它们输入了“程序”。",
                            ],
                            [
                                "<strong>条件状语从句</strong>",
                                "<code>if / unless / provided that / as long as / in case</code>",
                                "汉语习惯<strong>先条件后结论</strong>（如果/只要/除非/万一……就……）；注意 <code>unless</code>＝除非……否则不……（或“如果不……”）。",
                                "<code>if a computer can be made complex enough, it can be as creative as we are.</code> → <strong>如果</strong>能把电脑造得足够复杂的话，那它一定能像人一样富于创造力。",
                            ],
                            [
                                "<strong>让步状语从句（含无条件句）</strong>",
                                "① 普通让步：<code>although / though / even if / while</code><br>② <strong>无条件句</strong>：<code>whichever / whatever / whether...or / no matter what</code>",
                                "一律前置，汉语成对呼应（<strong>虽然……但是……</strong>，注意英语不能连用 <code>although...but</code>，而汉语反而习惯成对出现！）；无条件句译<strong>不论……都…… / 不管……还是……</strong>。",
                                "<code>Whether you agree or not, the reform will go ahead.</code> → <strong>不论</strong>你同意与否，这项改革都将推进。",
                            ],
                            [
                                "<strong>目的状语从句</strong>（<strong>单选 <code>eng-s57</code> & 判断 <code>eng-j27</code>！</strong>）",
                                "① 肯定目的：<code>so that / in order that</code><br>② 否定目的：<code>for fear that / in case / lest</code>",
                                "<strong>极其灵活：可前置也可后置！</strong>前置译“<strong>为了…… / 以防……</strong>”；后置译“<strong>以便…… / 以防（以免）……</strong>”。",
                                "<code>Steel parts are usually covered with grease ==for fear that== they should rust.</code>（例 37，P182）→ 钢制零件通常涂上润滑脂，<strong>以防生锈</strong>。",
                            ],
                        ],
                    ),
                ],
            ),
            derivation(
                "状语从句“上下连贯四步调序术”",
                [
                    "<strong>Step 1：先判逻辑主次，定“前置”还是“后置”</strong>。原因、条件、让步从句若在英文句尾，十有八九往汉语<strong>句首</strong>搬，符合“先因后果、先条后结、先让后转”的中文思维流。",
                    "<strong>Step 2：遇到 <code>only because</code> 立刻激活“之所以……是因为……”</strong>。这四个字是处理英文强调型后置原因从句的绝杀神器，既忠实保留了原句重心，又极其符合汉语书面语韵律！",
                    "<strong>Step 3：精准区分“否定目的”连词</strong>。看到 <code>for fear that</code>、<code>lest</code>、<code>in case</code> 后接 <code>should + 动词原形</code>（虚拟语气），千万别死译“因为害怕……应该……”，全部干脆译为<strong>以防…… / 以免……</strong>！",
                    "<strong>Step 4：让步无条件句配齐“不论……都……”</strong>。凡见 <code>no matter wh- / whatever / whether...or</code>，前面用“不论/不管”，主句里一定要配上“都/总/依然”形成前后闭环！",
                ],
            ),
            example(
                "教材 Unit 14 目的状语从句单选 + 判断双杀（<code>eng-s57</code> / <code>eng-j27</code>）",
                p(
                    "① 单选：<code>Steel parts are usually covered with grease ==for fear that== they should rust.</code>（例 37，P182）划线连词短语最恰当的翻译是？<br>"
                    "② 判断：英语目的状语从句在译成汉语时，只能放在主句之后，绝不能提前放在句首。<br>"
                    "③ 实战转化：<code>He spoke slowly and clearly so that every student in the back row could follow him.</code>"
                ),
                "句①抓住 <code>for fear that</code> 引导否定目的状语从句（“以防/以免”，切勿选“因为害怕”！）；句②戳穿“只能/绝不能”绝对化表述；句③演示目的状语从句前移和后置两种都通顺的灵活译法。",
                [
                    "<strong>① 解析（<code>eng-s57</code>）</strong>：<code>grease</code>＝润滑脂；<code>rust</code>＝生锈；<code>for fear that... should...</code> 是经典否定目的连词，意为<strong>以防 / 以免</strong>（绝不是原因“因为害怕”！）。全句译为：<strong>钢制零件通常涂上润滑脂，以防生锈。</strong>",
                    "<strong>② 判【错（B）】（<code>eng-j27</code>）</strong>：教材 Unit 14 P182 明确指出，目的状语从句可根据情况和语气<strong>放在句首（为了……）</strong>，也可<strong>放在句末（以便…… / 以防……）</strong>！题干说“只能放主句之后，绝不能提前”，必错！",
                    "<strong>③ 双语序示范</strong>：<br>后置译法（突出动作再说明目的）：他讲得又慢又清晰，<strong>以便</strong>后排的每位同学都能听懂。<br>前置译法（突出目的再亮举措）：<strong>为了</strong>让后排的每位同学都能听懂，他讲得又慢又清晰。——两种都地道，视上下文衔接选最顺的一种！",
                ],
                "同类否定目的拓展：<code>Check every figure twice lest there (should) be any mistake.</code> → 每个数字都要核对两遍，<strong>以免</strong>出错。（<code>lest</code>＝<code>for fear that</code>＝以免/以防！）",
                tag="课内真题·语序灵活",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    "<strong><code>for fear that</code> 别错选“因为害怕”</strong>：单选 <code>eng-s57</code> 的头号干扰项就是“A. 因为害怕”！它是<strong>目的状语从句连词</strong>，不是原因，选<strong>以防（以免）</strong>！",
                    "<strong>警惕判断题里的“只能 / 绝不能 / 任何情况下都必须”</strong>：翻译讲究“忠实通顺、不拘一格”，凡出现过于僵硬绝对的规则断言（如目的从句绝不能放句首、被动任何情况必须用被字），99% 是错题！",
                    "<strong>汉译英切勿中式连用 <code>Although... but...</code> / <code>Because... so...</code></strong>：汉语允许“虽然……但是…… / 因为……所以……”成对出现，但英语是形合语言，每对只能留一个！",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>原因条件让步前，先因后果顺流走；<code>only because</code> 之所以，无条件句不论都；目的最灵活，前置“为了”后“以便”，<code>for fear that / lest</code> 译“以防”！</strong>"),
            ),
        ),
        section(
            "et-ch9-s3",
            "第三讲：复杂状语长句实战 + 汉译英《城乡一体化》与《中国城市化》",
            "双语实战",
            intuition(
                "把状语从句练到第 58 题 20 分作文级输出：<code>Only by... can we...</code> 与 <code>with + 宾语 + doing</code>！",
                [
                    "期末闭卷考试中，<strong>第 58 题汉译英（20 分，140–160 字）</strong>往往聚焦中国文化或社会发展热词——题库里 Unit 14 刚好收录了两篇顶级社会发展范文：压缩包原篇 #4<strong>《城乡一体化》（<code>eng-ce4</code>）</strong>和 2015.6 六级真题<strong>《中国的城市化》（<code>eng-ce9</code>）</strong>！",
                    "仔细看这两篇满分范文为什么让阅卷老师拍案叫绝：它们用活了三大状语高分杀器——<strong>① <code>Only by doing... can we...</code> 状语前置部分倒装</strong>、<strong>② <code>so that... enabling...</code> 目的状语+结果分词连击</strong>、<strong>③ <code>2011 witnessed..., with the urban population exceeding...</code> 无灵主语 + <code>with</code> 伴随状语</strong>！今天一网打尽！",
                ],
            ),
            principle(
                "《城乡一体化》&《中国城市化》核心高分词句与状语升格模板",
                [
                    table(
                        ["中文考点表达", "平庸低分直译", "期末 / 六级满分高阶表达"],
                        [
                            [
                                "只有大力推进城乡一体化……，才能确保我国实现全面建成小康社会的宏伟目标。",
                                "Only if we promote urban-rural integration..., we can guarantee...",
                                "<code><strong>Only by enhancing</strong> urban-rural integration, properly managing..., and narrowing the gap..., <strong>can we guarantee</strong> that our country realizes the grand goal of building a moderately prosperous society in all respects.</code>（<strong>部分倒装！</strong>）",
                            ],
                            [
                                "2011 年是中国城市化进程中的历史性时刻，其城市人口首次超过农村人口。",
                                "2011 was a historic moment, and its city people passed village people...",
                                "<code><strong>2011 witnessed</strong> a historic moment in China's urbanization, <strong>with the urban population exceeding</strong> the rural population for the first time.</code>（<strong>无灵主语 + with 复合结构！</strong>）",
                            ],
                            [
                                "在未来 20 年里，预计约有 3.5 亿农村人口将移居到城市。",
                                "People estimate 3.5 hundred million rural people will move...",
                                "<code><strong>It is estimated that</strong> in the next two decades, about <strong>350 million</strong> rural people will move to cities.</code>",
                            ],
                            [
                                "“以人为本”的发展理念 / “资源节约和环境友好型”社会",
                                "human-based idea / resource saving society",
                                "<code>a <strong>\"people-oriented\"</strong> development philosophy</code> / <code>a <strong>\"resource-saving and environment-friendly\"</strong> society</code>",
                            ],
                            [
                                "把大量投资转向安全、清洁和经济型交通系统的发展上",
                                "turn much money to safe, clean and cheap traffic",
                                "<code><strong>channel massive investment into</strong> safe, clean and economical transportation systems</code>",
                            ],
                            [
                                "破除城乡二元经济结构 / 全面、协调、可持续发展",
                                "break two-part structure / all-round good development",
                                "<code>break the urban and rural <strong>dual economic structure</strong></code> / <code><strong>comprehensive, coordinated and sustainable</strong> development</code>",
                            ],
                        ],
                    ),
                ],
            ),
            diagram(
                "汉译英压轴高分句型公式：<code>Only by... can we...</code> 倒装结构",
                r"""
中文触发信号：“只有通过 A、B 和 C，我们才能确保实现 D。”

英文倒装组装线：
  Only by [doing A], [doing B], and [doing C],   can   we   [verb D ...]
  └────────── 方式状语前置放句首 ──────────┘  └─助动词提前─┴─主语─┴─动词原形─┘

⚠️ 致命检查：主句必须是【can we guarantee】，千万别忘了倒装写成 we can guarantee！
""",
                "只要在汉译英 150 字段落里自然用对 1 句 Only by... can we... 或 with + n. + doing，直接跨入一类卷！",
            ),
            derivation(
                "多状语超长句“英汉互译双向拆组四步法”",
                [
                    "<strong>Step 1（定主谓骨架）</strong>：在中文长流水句里（如《城乡一体化》长达 95 字的第二句），先找出真正的主句核心：“它旨在破除城乡二元经济结构”（<code>It aims to break the urban and rural dual economic structure</code>）。",
                    "<strong>Step 2（手段装进 <code>through</code>）</strong>：“通过对城乡发展实行统筹规划，并通过体制改革和政策调整”→ 用两个平行 <code>through</code> 介词短语装进主句后面。",
                    "<strong>Step 3（目的装进 <code>so that</code>）</strong>：“实现城乡在政策上平等，在产业发展模式上互补”→ 用 <code>so that</code> 目的状语从句顺接。",
                    "<strong>Step 4（终极结果装进 <code>enabling...</code>）</strong>：“让农村居民享受到与城镇居民同样的文明和福利”→ 用逗号 + 现在分词 <code>enabling rural residents to enjoy...</code> 优雅收尾！",
                ],
            ),
            example(
                "《城乡一体化》&《中国城市化》两大压轴句现场精译",
                p(
                    "① 汉译英（<code>eng-ce4</code>）：“只有大力推进城乡一体化，妥善处理城乡关系，加强城乡合作，缩小城乡差距，才能确保我国实现全面建成小康社会的宏伟目标。”<br>"
                    "② 汉译英（<code>eng-ce9</code>）：“2011 年是中国城市化进程中的历史性时刻，其城市人口首次超过农村人口。中国政府一直提倡‘以人为本’的发展理念，强调人们坐公交而不是私家车出行。”"
                ),
                "句①祭出 <code>Only by + 并列动名词..., can we...</code> 部分倒装模板；句②祭出 <code>2011 witnessed..., with + n. + doing</code> 与 <code>has been promoting..., laying stress on... instead of...</code>！",
                [
                    "<strong>句①组装</strong>：四个动宾手段统一化为 <code>by</code> 后动名词并列：① <code>enhancing urban-rural integration</code> ② <code>properly managing urban-rural relationships</code> ③ <code>increasing urban-rural collaboration</code> ④ <code>narrowing the gap between urban and rural areas</code>；主句部分倒装：<code>can we guarantee that our country realizes the grand goal of building a moderately prosperous society in all respects.</code>",
                    "<strong>句①满分英文</strong>：<strong><code>Only by enhancing urban-rural integration, properly managing urban-rural relationships, increasing urban-rural collaboration, and narrowing the gap between urban and rural areas, can we guarantee that our country realizes the grand goal of building a moderately prosperous society in all respects.</code></strong>",
                    "<strong>句②组装</strong>：第一句用无灵主语 <code>2011 witnessed a historic moment in China's urbanization</code> + <code>with</code> 伴随状语 <code>with the urban population exceeding the rural population for the first time</code>；第二句“一直提倡”用现在完成进行时 <code>has been promoting</code>，“强调……”用现在分词伴随 <code>laying stress on taking public transport instead of driving private cars</code>。",
                    "<strong>句②满分英文</strong>：<strong><code>2011 witnessed a historic moment in China's urbanization, with the urban population exceeding the rural population for the first time. The Chinese government has been promoting a \"people-oriented\" development philosophy, laying stress on taking public transport instead of driving private cars.</code></strong>",
                ],
                "注意 <code>economical</code>（经济实惠的、节约的）vs <code>economic</code>（经济学的、经济的）：“经济型交通系统”必须写 <code>economical transportation systems</code>，千万别写成 <code>economic</code>！",
                tag="汉译英20分压轴",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    "<strong><code>Only + 状语</code> 前置必倒装</strong>：如果忘了把 <code>can</code> 提到 <code>we</code> 前面，不仅没加分反而成了语法错句！",
                    "<strong><code>economical</code> vs <code>economic</code> 词形辨析</strong>：<code>economic</code>＝经济上的（<code>dual economic structure</code> 二元经济结构）；<code>economical</code>＝经济型、省钱节俭的（<code>economical transportation</code>）。",
                    "<strong><code>with + 名词 + doing/done</code> 判主被动</strong>：城市人口“超过”农村人口是主动，用 <code>exceeding</code>；千万别乱用 <code>exceeded</code>！",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>汉译英里三法宝：年份 <code>witnessed</code> 无灵主，<code>with + 名词 + doing</code> 伴随飘，<code>Only by... can we...</code> 倒装压轴拿高分！</strong>"),
            ),
        ),
    ],

    # =========================================================================
    # CH 10 · Unit 15 科技翻译：技术词语
    # =========================================================================
    10: [
        section(
            "et-ch10-s1",
            "第一讲：英语技术词语五大构词法与“望文生义”复合词排雷清单",
            "科技词库",
            intuition(
                "零基础直觉：为什么在电子实验室里，<code>doghouse</code> 绝对不是“狗窝”，<code>bull's eye</code> 也不是“牛眼”？",
                [
                    "理工科同学读英文论文或科技报道时，常被两种词吓倒：一种是长得像火车一样长的科技词（比如 <code>teletypesetter</code> 电传排字机），其实只要按词根拆开瞬间秒懂；另一种恰恰相反——全是小学一年级词汇拼起来的复合词：<code>doghouse</code>（狗＋房子）、<code>bull's eye</code>（公牛＋眼睛）、<code>cat-and-mouse</code>（猫＋老鼠）！",
                    "千万别被它们人畜无害的外表骗了！在科技英语里，工程师们特别喜欢借日常动物名词给冰冷的仪器起绰号——比如那个扣在高频高压电源外面的金属壳子长得像小狗屋，工程师就叫它 <code>doghouse</code>，于是中文规范术语成了<strong>高频高压电源屏蔽罩</strong>！这正是教材 Unit 15 P193 专门敲黑板提醒的<strong>单选与判断必考陷阱</strong>！",
                ],
            ),
            principle(
                "英语技术词语五种构词方式全表（Unit 15 P193–194 核心考纲！）",
                [
                    table(
                        ["构词方式", "构成机理与辨识特征", "教材 Unit 15 经典原例", "考场必背译法与陷阱提醒"],
                        [
                            [
                                "<strong>① 缀合法</strong>（Affixation）",
                                "词根 + 前缀/后缀（<code>tele-</code> 远程、<code>micro-</code> 微、<code>semi-</code> 半、<code>-meter</code> 计、<code>-tron</code> 管/子）",
                                "<code>tele+type+setter</code>（电传排字机）、<code>semiconductor</code>（半导体）、<code>thermometer</code>（温度计）",
                                "利用词根词缀逐块拼义，生词也能猜出八九不离十！",
                            ],
                            [
                                "<strong>② 复合法</strong>（Compounding）",
                                "两个或多个独立单词直接拼合或连字符连接；<strong>多数词义相加，但有重要引申例外！</strong>",
                                "常规相加：<code>dew-point</code>（露点）、<code>fallout</code>（放射性尘埃）；<br><strong>三大必背例外陷阱（<code>eng-s58 / j29</code>！）</strong>：<br>• <code>bull's eye</code><br>• <code>cat-and-mouse</code><br>• <code>doghouse</code>",
                                "• <code>bull's eye</code> ＝ <strong>靶心</strong><br>• <code>cat-and-mouse</code> ＝ <strong>航向与指挥的</strong><br>• <code>doghouse</code> ＝ <strong>高频高压电源屏蔽罩</strong>",
                            ],
                            [
                                "<strong>③ 缩合法</strong>（Blending，<strong>单选 <code>eng-s59</code> 原题！</strong>）",
                                "<strong>“掐头去尾”</strong>——去掉前词之尾、掐掉后词之头合并成新词！",
                                "<code>smog</code>（smoke+fog 烟雾）、<code>telex</code>（teleprinter+exchange 电传）、<code>motel</code>（motorist's+hotel 汽车旅馆）、<code>medicare</code>（medical+care 医疗保险）",
                                "单选问“掐头去尾属于哪种构词法”，秒选<strong>缩合法</strong>！",
                            ],
                            [
                                "<strong>④ 首字母缩略法</strong>（Acronym / Initialism）",
                                "取词组各词首字母拼成缩写词",
                                "<code>LASER</code>（激光）、<code>RAM</code>（随机存取存储器）、<code>TCP</code>（传输控制协议）、<code>RADAR</code>（雷达）",
                                "已约定俗成者用意译/音译（激光、雷达），通用协议可保留缩写或加注（TCP）。",
                            ],
                            [
                                "<strong>⑤ 专有名词法</strong>（Eponym / Proper Noun）",
                                "用发明者人名、公司品牌或地名直接命名技术/器件/单位",
                                "<code>Xerox</code>（施乐/静电复印）、<code>Alfven wave</code>（阿尔芬波）、<code>watt</code>（瓦特）、<code>hertz</code>（赫兹）",
                                "常采用<strong>音译</strong>或<strong>音译加注</strong>（如阿尔芬波、施乐复印机）。",
                            ],
                        ],
                    ),
                ],
            ),
            diagram(
                "缩合法（Blending） vs. 首字母缩略法（Acronym）一眼区分图",
                r"""
[缩合法 Blending = 掐头去尾拼一半]
  smoke + fog            ──▶ sm + og      = smog（烟雾）
  motorist's + hotel     ──▶ mot + el     = motel（汽车旅馆）
  teleprinter + exchange ──▶ tel + ex     = telex（电传）
  medical + care         ──▶ medi + care  = medicare（医疗保险）

[首字母缩略法 = 只取每个单词的第一个字母]
  Light Amplification by Stimulated Emission of Radiation ──▶ LASER（激光）
  Random Access Memory                                    ──▶ RAM（随机存取存储器）
""",
                "记死四字特征：“掐头去尾”＝缩合法；“各取首字”＝首字母缩略法！",
            ),
            derivation(
                "科技新词闭卷破译三步法",
                [
                    "<strong>Step 1：先判五类归属</strong>。看见全是小写连拼像半截词（<code>smog / telex / motel / bionic</code>）→ 缩合法；全大写（<code>LASER / RAM / TCP</code>）→ 首字母缩略；含典型希腊/拉丁前后缀（<code>tele- / auto- / -logy</code>）→ 缀合法。",
                    "<strong>Step 2：遇“日常动物/生活词”进科技句立刻防诈</strong>。看到 <code>doghouse / bull's eye / cat-and-mouse / monkey wrench（活动扳手）/ mouse（鼠标）</code>，千万别按字面翻译动物，立刻检查是否为工程形象绰号！",
                    "<strong>Step 3：检验判断题绝对词</strong>。题干若说“所有由复合法构成的英语技术词语，其词义都严格等于各组成单词字面意义的简单相加，没有任何例外”（<code>eng-j29</code>）→ 脑中立刻蹦出 <code>doghouse / bull's eye</code>，果断判<strong>错（涂 B）</strong>！",
                ],
            ),
            example(
                "Unit 15 科技构词两大课内单选 + 判断连破（<code>eng-s58</code> / <code>s59</code> / <code>j29</code>）",
                p(
                    "① 单选：在科技英语复合词中，<code>==doghouse==</code> 作为特殊专业术语应译为？<br>"
                    "② 单选：教材第十五单元指出，<code>smog</code>（smoke+fog）、<code>telex</code>（teleprinter+exchange）、<code>motel</code>（motorist's+hotel）这类采用“掐头去尾”方式构成的技术词语属于？<br>"
                    "③ 判断：所有由复合法构成的英语技术词语，其词义都严格等于各个组成单词字面意义的简单相加，没有任何例外。"
                ),
                "三道题直接对应 Unit 15 P193–194 原文！精准核对三大复合词例外与“掐头去尾＝缩合法”。",
                [
                    "<strong>① 选【高频高压电源屏蔽罩】</strong>（<code>eng-s58</code>）：牢记教材 P193 三大复合词例外组合——<code>bull's eye</code>（靶心）、<code>cat-and-mouse</code>（航向与指挥的）、<code>doghouse</code>（高频高压电源屏蔽罩），绝不选“狗窝”或“小型机房”！",
                    "<strong>② 选【缩合法】</strong>（<code>eng-s59</code>）：看到“掐头去尾”四个字直接条件反射锁定<strong>缩合法（blending）</strong>，切勿和“首字母缩略法（LASER/RAM）”混淆！",
                    "<strong>③ 判【错（B）】</strong>（<code>eng-j29</code>）：复合技术词虽然多数是词义相加（如 <code>dew-point</code> 露点），但存在 <code>bull's eye / cat-and-mouse / doghouse</code> 等大量语义引申例外，故“没有任何例外”绝对错误！",
                ],
                "扩展联想：<code>bionic</code>（biology + electronic → 仿生学的）、<code>bit</code>（binary + digit → 比特/二进制位）、<code>transistor</code>（transfer + resistor → 晶体管）全都是缩合法（掐头去尾）经典科技词！",
                tag="课内真题·科技构词",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    "<strong>区分“缩合法”与“首字母缩略法”</strong>：<code>smog / motel / telex / medicare</code> 是掐头去尾拼单词碎片＝<strong>缩合法</strong>；<code>LASER / RAM / TCP</code> 是只抓每个词的首字母＝<strong>首字母缩略法</strong>！",
                    "<strong>三大复合例外词务必一对一默背</strong>：<code>bull's eye</code> → 靶心；<code>cat-and-mouse</code> → 航向与指挥的；<code>doghouse</code> → 高频高压电源屏蔽罩。",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>科技构词五兄弟：缀合、复合、缩、首、专；掐头去尾缩合法，<code>smog/telex/motel</code> 现；复合例外防三坑，牛眼靶心猫鼠导，狗窝实为屏蔽罩！</strong>"),
            ),
        ),
        section(
            "et-ch10-s2",
            "第二讲：科技英语六大句法特点——名词化“化静为动”、被动转主动与过去时补时间词",
            "科技句法",
            intuition(
                "零基础直觉：为什么科技英语读起来像“冷冰冰的学术石碑”，怎么把它译成通顺汉语？",
                [
                    "打开任何一篇英文科技论文或教材，你都会发现它有强烈的“去人味、重客观、高密度”气质：作者绝不说“我们用了耐火砖，这样就能大大减少热量损失”，而要冷冰冰地写成 <code>The heat loss can be considerably reduced by the use of firebricks...</code>——既用了<strong>被动语态</strong>，又把动词“使用”包装成了静态<strong>名词化结构</strong> <code>by the use of</code>！",
                    "还有更隐蔽的一招：科技英语里用一般过去时（<code>It was understood that...</code>）跟一般现在时（<code>It is known now that...</code>）打配合，根本不是在讲故事，而是用时态暗暗标出<strong>“过去旧认知 vs 现在新发现”</strong>的时间先后！汉语没有动词时态变化，如果不主动补上<strong>“以前 / 原来”</strong>两个字，这层对比就彻底消失了！",
                ],
            ),
            principle(
                "科技英语六大句法特点与汉译黄金对策全表（Unit 15 P195–197 必考！）",
                [
                    table(
                        ["科技英语六大句法特点", "为何使用（英文逻辑）", "汉译核心对策", "教材 Unit 15 必背原例"],
                        [
                            [
                                "<strong>① 大量使用长句</strong>",
                                "力求严密逻辑、把条件/限制/结果塞进一句",
                                "采用“结构拆译法”化整为零、切竹节短句",
                                "课堂 PPT Maglev 磁悬浮长句（见第三讲精拆！）",
                            ],
                            [
                                "<strong>② 大量使用名词化结构</strong>（<strong>判断 <code>eng-j30</code> 原题！</strong>）",
                                "行文紧凑、客观正式（如 <code>by the use of / permit the passage of / transmission and reception</code>）",
                                "<strong>化静为动</strong>：拒绝“通过使用……可以被降低”洋泾浜，转为地道汉语动宾结构！",
                                "<code>The heat loss can be considerably reduced by the use of firebricks...</code>（例 2）→ 正译：<strong>炉壁采用耐火砖可大大降低热耗</strong>（拒死译“通过使用耐火砖，热损失可以被降低”！）",
                            ],
                            [
                                "<strong>③ 广泛使用被动语态</strong>（<strong>判断 <code>eng-j28</code> 原题！</strong>）",
                                "突出实验对象与客观过程，弱化动作人",
                                "<strong>汉译多转为主动句或无主句</strong>（与 Unit 11 完全打通！）",
                                "<code>Attention has been paid to...</code> → 已经注意到……",
                            ],
                            [
                                "<strong>④ 大量使用非限定动词</strong>",
                                "分词/不定式/动名词替代繁琐从句，压缩篇幅",
                                "按其充当定语/状语/目的的逻辑还原为汉语动词短句",
                                "<code>placed in either the vehicle or the guideway</code> → 安装在列车车体或下方轨道中的……",
                            ],
                            [
                                "<strong>⑤ 过去时表先后时间顺序</strong>（<strong>单选 <code>eng-s60</code> 原题！</strong>）",
                                "英语靠动词时态本身区分“昔日认知”与“今日共识”",
                                "<strong>汉语无时态变化，必须增补“以前 / 原来”等时间状语！</strong>",
                                "<code>It ==was understood== that atoms were the smallest elements. It is known now that...</code>（例 13，P197）→ <strong>以前人们认为</strong>原子是最小的结构单元，现在才知道……",
                            ],
                            [
                                "<strong>⑥ 广泛使用后置定语</strong>",
                                "介词短语、分词、定语从句、形容词短语右挂修饰",
                                "短则前置合并，长则后置分译（与 Unit 13 完全打通！）",
                                "<code>forces of attraction or repulsion from powerful magnets...</code>",
                            ],
                        ],
                    ),
                ],
            ),
            derivation(
                "消灭“科技翻译腔”三步净身法",
                [
                    "<strong>第一净：见到 <code>by the use of / with the application of / in the production of</code> 立刻拆名词变动词</strong>。不要译“通过……的使用 / 在……的生产中”，直接干脆译“采用…… / 运用…… / 在生产……时”！",
                    "<strong>第二净：见到 <code>It was thought/believed/understood that...</code> 后接 <code>now</code> 立刻补“以前 / 原来”</strong>。帮汉语读者把动词时态差翻译成明明白白的时间副词！",
                    "<strong>第三净：双向互联——汉语无主句汉译英（判断原题 <code>eng-j40</code>！）</strong>。当汉译英题目出现汉语科技/政策无主句（如“必须采取有效措施保护环境”），立刻借助英语被动语态（<code>Effective measures must be taken to protect the environment</code>）或补泛指主语（<code>We must take effective measures...</code>）！",
                ],
            ),
            example(
                "Unit 15 科技句法三大课内真题连破（<code>eng-s60</code> / <code>j28</code> / <code>j30</code>）",
                p(
                    "① 单选：<code>It ==was understood== that atoms were the smallest elements. It is known now that atoms are further divided into nuclei and electrons...</code> 划线部分汉译时应补充时间状语译为？<br>"
                    "② 判断：翻译科技英语中的名词化结构（如 <code>The heat loss can be considerably reduced by the use of firebricks...</code>），照搬名词模式译作“通过使用耐火砖，热损失可以被降低”比动宾结构“炉壁采用耐火砖可大大降低热耗”更地道。<br>"
                    "③ 判断：科技英语广泛使用被动语态，主要目的是为了体现所表述内容的客观性；但在译成汉语时，最有效的方式往往是将其转换为汉语主动句或无主句。"
                ),
                "三道题精准命中科技英语最核心的三大句法特点：过去时补“以前/原来”、名词化结构化静为动、被动语态转主动/无主句！",
                [
                    "<strong>① 选【以前人们认为】</strong>（<code>eng-s60</code>）：前句 <code>was understood</code>（过去时）与后句 <code>is known now</code>（现在时+now）形成鲜明时间对照！若只译“人们理解”，时间层次全丢；补充时间状语后整句译为：<strong>以前人们认为原子是最小的结构单元，现在才知道原子还可进一步分为原子核和电子……</strong>",
                    "<strong>② 判【错（B）】</strong>（<code>eng-j30</code>）：教材 P196 例 2 明确将“通过使用耐火砖，热损失可以被降低”列为生硬套用英语模式的<strong>反面教材</strong>，推崇化静为动、主谓紧凑的<strong>“炉壁采用耐火砖可大大降低热耗”</strong>作为地道范译！",
                    "<strong>③ 判【对（A）】</strong>（<code>eng-j28</code>）：完全符合教材 P196《广泛使用被动语态》原话——英语用被动体现客观性，汉语用主动或无主句才最自然有效！",
                ],
                "同步核验判断原题 <code>eng-j40</code>：“在汉译英过程中，汉语常见‘无主句’（如‘必须采取有效措施保护环境’），译成英语时通常可以转换为被动语态或补出泛指主语 we/people”→ 秒判<strong>对（涂 A）</strong>！",
                tag="课内真题·科技句法",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    "<strong>科技英语六大句法特点务必背熟标题</strong>：长句、名词化结构、被动语态、非限定动词、过去时表先后时间顺序、后置定语。",
                    "<strong><code>nuclei</code> 不规则复数识别</strong>：<code>nucleus</code>（原子核/细胞核）的复数形式是 <code>nuclei</code>，翻译科技短文别看懵！",
                    "<strong>拒绝“通过使用……，……可以被……”双重翻译腔</strong>：英译汉大题里一旦自己写出了“通过……的使用”“可以被……”，立刻停笔改成“采用……可大大降低/提高……”！",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>科技六特点：长名被非过定后；名词结构化动宾，被动转主更自然，过去对比现在时，莫忘增补“以前/原来”！</strong>"),
            ),
        ),
        section(
            "et-ch10-s3",
            "第三讲：课堂 PPT 压轴科技长句“结构拆译”实战——Maglev 磁悬浮、电脑人脑与中科院年报",
            "压轴拆译",
            intuition(
                "全课压轴终极演练：遇到 43 词一气呵成的课堂 PPT 科技长句，如何优雅拆出满分译文？",
                [
                    "老师在课堂 PPT《二、翻译技巧：科技翻译 技术词语 · 结构拆译》中专门拿出了一句堪称教科书级的 43 词科技长句作为压轴示范——<strong>High-speed magnetic levitation (Maglev) systems...（高速磁悬浮系统）</strong>（已完整收录在题库 <code>eng-ec7</code> & <code>eng-ex4</code> 中！）。",
                    "很多同学第一眼看到这句话就晕菜了：又是括号缩写、又是双逗号 <code>with</code> 插入语、又是 <code>from... placed in either... or... beneath it</code> 两层后置定语、最后还挂着 <code>both to... and...</code> 双目的不定式！其实，只要拿出我们贯通 11 单元的<strong>“结构拆译四步剑法”</strong>，一刀切开，43 词瞬间乖乖听话！",
                ],
            ),
            principle(
                "课堂 PPT 核心原句（<code>eng-ec7</code>）四步结构拆译解剖图",
                [
                    p("<strong>【课堂 PPT 原句】</strong><code>High-speed magnetic levitation (Maglev) systems, with top speeds between 250 and 300 mph, use forces of attraction or repulsion from powerful magnets placed in either the vehicle or the guideway beneath it both to lift the vehicle above the guideway and propel it forward.</code>"),
                    diagram(
                        "Maglev 43 词科技长句“四步结构拆译”全透视",
                        r"""
[步骤① 砍掉双逗号插入语，独立成第一句！]
  插入语：with top speeds between 250 and 300 mph
  独立译：高速磁悬浮（Maglev）系统的最高时速可达 250 至 300 英里。

[步骤② 锁定全句核心主谓宾！]
  主语：High-speed magnetic levitation (Maglev) systems  ──▶ 用“该系统”回指衔接！
  谓语：use                                              ──▶ 利用
  宾语：forces of attraction or repulsion                ──▶ 吸引力或排斥力

[步骤③ 后置定语（介词+过去分词）逐层前置！]
  from powerful magnets
     └── placed in either the vehicle or the guideway beneath it
  前置重组：安装在列车车体或下方轨道中的强力磁铁所产生的（吸引力或排斥力），

[步骤④ 句尾并列目的不定式（both to A and B）译并列动宾句！]
  both to lift the vehicle above the guideway
   and [to] propel it forward
  并列顺译：既能将列车托起悬浮在轨道上方，又能推动列车向前行驶。
""",
                        "结构拆译黄金法则：插入语独成句 → 锁定主谓宾 → 后置定语层层前置 → 句尾目的顺译成并列分句！",
                    ),
                ],
            ),
            derivation(
                "期末考前 11 单元总闭环：英译汉（第 56/57 题）+ 汉译英（第 58 题）终极检查清单",
                [
                    "<strong>第一关（第 56 题 15 分保底）</strong>：教材 Unit 1–5 五篇热身原文（《达尔文的智力》《北美洲移民潮》《心理健康》《大众媒介的作用》《人类学》）逐篇过关，难词短语零失误。",
                    "<strong>第二关（第 57 题 10 分课外长难句）</strong>：先划斜杠拆主干、切插入语、拆长定语；再做四项去翻译腔精修：① 名词/介词激活为动词 ② 消除多余“被”字 ③ 检查四大否定陷阱 ④ 科技过去时补“以前/原来”。",
                    "<strong>第三关（第 58 题 20 分汉译英）</strong>：先定主句时态与骨架，善用无灵主语（<code>witnessed</code>）、被动与分词（<code>Initiated by / headquartered in / Stretching over</code>）、<code>It is... that...</code> 强调句、<code>Only by... can we...</code> 倒装句、<code>with + n. + doing</code> 伴随结构；数字换算核查两遍（10 亿＝<code>1 billion</code>）！",
                ],
            ),
            example(
                "终极双杀：Unit 15《电脑与人脑程序》（<code>eng-ec10</code>）+ 《中国科学院年度报告》（<code>eng-ce10</code>）",
                p(
                    "【英译汉（Unit 15 思考与练习 <code>eng-ec10</code> 节选）】<code>It is frequently said that computers solve problems only because they are \"programmed\" to do so. ... Our genes \"program\" us the instant the fertilized ovum is formed, and our potentialities are limited by that \"program.\" ... If it could be made as complex as a human brain, it could be the equivalent of a human brain and do whatever a human brain can do.</code><br>"
                    "【汉译英（2014.6 六级真题 <code>eng-ce10</code> 尾句）】“第三份报告呼吁加强顶层设计，以消除工业升级中的结构性障碍，并促进节能减排。”"
                ),
                "英译汉一网打尽前 11 单元全部绝技：<code>It is frequently said</code>（泛指主动“人们常说”）、<code>only because</code>（“之所以……是因为……”）、<code>the instant</code>（“一……就……”）、<code>equivalent of</code>（“与……不相上下”）；汉译英精准译出中国科技政策高频热词！",
                [
                    "<strong>英译汉逐句精拆</strong>：<br>① <code>It is frequently said that... only because they are \"programmed\" to do so</code> → <strong>人们常说，电脑之所以能解决问题，是因为人们给它们输入了解决问题的“程序”。</strong>（被动转主动＋之所以是因为！）<br>② <code>Our genes \"program\" us the instant the fertilized ovum is formed, and our potentialities are limited by that \"program.\"</code> → <code>fertilized ovum</code>＝受精卵；<code>the instant</code>＝一……就…… → <strong>受精卵一形成，基因就给我们编好了“程序”，我们的潜力也就要受到这个“程序”的限制。</strong><br>③ <code>If it could be made as complex as a human brain, it could be the equivalent of a human brain and do whatever a human brain can do.</code> → <code>be the equivalent of</code> 意译“与……不相上下” → <strong>倘若电脑能制造得像人脑那样复杂，它就可能会与人脑不相上下，完成人脑所能做的一切。</strong>",
                    "<strong>汉译英核心科技热词定位</strong>：呼吁＝<code>call for doing</code>；加强顶层设计＝<code>strengthening top-level design</code>；以消除结构性障碍＝<code>so as to remove structural obstacles</code>；工业升级＝<code>industrial upgrading</code>；促进节能减排＝<code>promote energy conservation and emissions reduction</code>。",
                    "<strong>汉译英满分英文</strong>：<strong><code>The third report calls for strengthening top-level design so as to remove structural obstacles in industrial upgrading and promote energy conservation and emissions reduction.</code></strong>",
                ],
                "回顾课堂 PPT Maglev 完整官方满分译文：<strong>高速磁悬浮（Maglev）系统的最高时速可达 250 至 300 英里。该系统利用安装在列车车体或下方轨道中的强力磁铁所产生的吸引力或排斥力，既能将列车托起悬浮在轨道上方，又能推动列车向前行驶。</strong>——合上书口译一遍，全课程大功告成！",
                tag="压轴全能演练",
            ),
            warn(
                "期末闭卷考场终极避坑清单（100 分冲刺红线）",
                [
                    "<strong><code>mph</code> 单位换算常识</strong>：<code>250 and 300 mph</code>＝时速 250 至 300 <strong>英里</strong>（miles per hour），千万别写成“公里”！",
                    "<strong><code>consist of</code> 绝不用被动（<code>eng-ce10</code>）</strong>：表示“由……组成”，要么写主动 <code>The series consists of three parts</code>，要么写被动 <code>is composed of / is made up of</code>，严禁写成 <code>is consisted of</code>！",
                    "<strong>客观题 55 分时间分配红线</strong>：35 单选 + 20 判断务必在 30–35 分钟内干脆完成（单选题 100% 课内，靠技巧标签秒杀），留足 55–60 分钟精雕细琢 2 篇英译汉与 1 篇汉译英！",
                ],
            ),
            tip(
                "名师口诀与全书速记闭环",
                p("<strong>科技长句莫发慌，四步拆译稳如钢：插入独立主谓立，后定前置目的并；单选课内抓技巧，判断盯紧标签坑，五篇热身默滚熟，翻译期末稳高分！</strong>"),
            ),
        ),
    ],
}
