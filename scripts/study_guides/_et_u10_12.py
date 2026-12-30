# -*- coding: utf-8 -*-
"""《大学英语（翻译）》精讲模块：Unit 10–12（ch=5, 6, 7，共 9 讲）"""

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

CHAPTERS_U10_12: dict[int, list[dict]] = {
    # =========================================================================
    # CH 5 · Unit 10 肯定否定：不拘一格
    # =========================================================================
    5: [
        section(
            "et-ch5-s1",
            "第一讲：英语四大否定分类 + “正说反译”与“反说正译”双向转化术",
            "体系分类",
            intuition(
                "零基础直觉：英语用正面词说负面事，汉语偏爱干脆说“不”！",
                [
                    "想想看：如果有人说 <code>It was beyond his power to sign such a contract.</code>，直译成“签订这种合同超越了他的权力”，是不是怪怪的？中国人只会干脆利落地说：<strong>“他无权签订这种合同。”</strong>——英语明明是肯定句（没有一个 <code>not</code>！），汉语却必须用否定词“无”才地道！这就叫<strong>正说反译</strong>。",
                    "反过来也一样！英语常说 <code>Don't lose time in posting this letter.</code>（别浪费时间寄信），中国人催人办事绝不会绕弯子，直接说：<strong>“赶快把这封信寄出去。”</strong>——英语是否定祈使句，汉语却翻成干脆利落的肯定词“赶快”！这就叫<strong>反说正译</strong>。",
                    "核心奥秘就一句话：<strong>翻译忠实的是“真实语义”，而不是死板保留 <code>not</code> 或“不”字外壳！</strong>英语里藏着大量“表面肯定、骨子否定”的伪装者（<code>fail / deny / beyond / shaky / anything but</code>），看穿它们就能横扫 Unit 10 全部单选与判断！",
                ],
            ),
            principle(
                "英语否定四大分类 + 正反译双向核心对照表（课内原例全覆盖）",
                [
                    "<strong>教材 Unit 10 P127 理论原话（判断原题 <code>eng-j17</code>！）</strong>：英语中的否定形式可分为<strong>完全否定</strong>（<code>no / none / nothing / neither / never</code>）、<strong>半否定</strong>（<code>hardly / scarcely / seldom / barely / little / few</code>）、<strong>部分否定</strong>（<code>not all / not every / not both</code>）以及<strong>带否定意义的词语</strong>（<code>fail / without / beyond / deny / free from / anything but</code>）四大类。",
                    table(
                        ["转化方向", "教材定义", "教材 Unit 10 必背原例", "满分汉译与考场陷阱"],
                        [
                            [
                                "<strong>正说反译</strong>（英肯 → 汉否）",
                                "英语形式为<strong>肯定</strong>，译为汉语<strong>否定</strong>表达。",
                                "<code>some distinctly ==shaky== evidence</code>（例 2，<code>eng-s38</code>）",
                                "<strong>站不住脚的</strong>证据（勿死译“摇晃的”）",
                            ],
                            [
                                "<strong>正说反译</strong>（含蓄否定介词）",
                                "介词 <code>beyond / past / above / free from / short of</code> 暗含否定。",
                                "<code>It was ==beyond his power== to sign such a contract.</code>（例 12，<code>eng-s39</code>）",
                                "<strong>他无权</strong>签订这种合同（勿死译“超越他的力量”）",
                            ],
                            [
                                "<strong>正说反译</strong>（含蓄否定动词）",
                                "动词 <code>fail / deny / miss / lack / escape</code> 形式肯定、语义否定。",
                                "<code>We ==failed to== reach an agreement.</code>（<code>eng-j36</code>） / <code>deny</code>",
                                "我们<strong>未能</strong>达成协议（判正说反译＝<strong>对</strong>！） / 没得到、否认",
                            ],
                            [
                                "<strong>正说反译</strong>（超级易混短语）",
                                "<code>anything but</code> 看似肯定，实为强否定“<strong>绝不是</strong>”！",
                                "<code>He is ==anything but== a scholar.</code>（<code>eng-j35</code>）",
                                "他<strong>绝不是</strong>个学者！（对比：<code>nothing but</code>＝仅仅是、只不过！）",
                            ],
                            [
                                "<strong>反说正译</strong>（英否 → 汉肯）",
                                "英语形式为<strong>否定</strong>，译为汉语<strong>肯定</strong>表达。",
                                "<code>==Don't lose time== in posting this letter.</code>（例 23，<code>eng-j18</code>）",
                                "<strong>赶快</strong>把这封信寄出去。（题干若标“正说反译”必判<strong>错</strong>！）",
                            ],
                            [
                                "<strong>反说正译</strong>（否定前缀词）",
                                "<code>unsolved / unchanged / never fail to</code> 化否为肯。",
                                "<code>The problem remains ==unsolved==.</code>",
                                "问题<strong>仍然存在</strong> / 悬而未决。",
                            ],
                            [
                                "<strong>肯否皆可译例</strong>",
                                "视语境可采用肯定成语或否定解释。",
                                "<code>The criminal is still ==at large==.</code>（例 32，<code>eng-s44</code>）",
                                "罪犯仍<strong>逍遥法外</strong>（或：尚未捉拿归案）。",
                            ],
                        ],
                    ),
                ],
            ),
            diagram(
                "正说反译 vs. 反说正译 极速判断方向标",
                r"""
  [口诀定位：永远以“英语原文”为起点，“汉语译文”为终点！]

  英语【肯定形态】(无 not/no)  ──────▶  汉语【否定表达】(不/未/无/没)  ==  正说反译
    例：shaky → 站不住脚 | beyond his power → 无权 | fail to → 未能

  英语【否定形态】(有 not/no/un-) ───▶  汉语【肯定表达】(赶快/仍然)    ==  反说正译
    例：Don't lose time → 赶快 | don't hesitate → 毫不犹豫/尽管
""",
                "记死方向标：前两字（正说/反说）看英语原文，后两字（反译/正译）看汉语译文！",
            ),
            derivation(
                "“识别含蓄否定 + 防范正反标签陷阱”三步公式",
                [
                    "<strong>Step 1：见隐性否定词自动亮红灯</strong>。遇到 <code>shaky</code>、<code>beyond</code>、<code>fail</code>、<code>anything but</code>、<code>far from</code>、<code>out of the question</code>（绝不可能）、<code>last person to</code>（最不可能……的人），立刻启用正说反译。",
                    "<strong>Step 2：死磕形近反义双胞胎</strong>。<code>anything but</code>＝绝不是（否定）；<code>nothing but</code>＝仅仅是（肯定）；<code>out of the question</code>＝绝不可能（否定）；<code>out of question</code>＝毫无疑问（肯定）！",
                    "<strong>Step 3：判断题核对四字标签</strong>。遇到判断题给出一句英汉译文并问“采用正说反译/反说正译”，第一步圈出英语原文有没有否定词（有 <code>Don't / not / un-</code> 就是“反说”，没有就是“正说”），第二步看中文有没有“不/无/未/没”，两步一比，1 秒锁定对错！",
                ],
            ),
            example(
                "Unit 10 高频单选与判断标签陷阱连击（<code>eng-s38</code> / <code>s39</code> / <code>j18</code> / <code>j35</code>）",
                p(
                    "① 单选：<code>Scientists jumped to the rescue with some distinctly ==shaky== evidence to the effect that insects would eat us up if birds failed to control them.</code><br>"
                    "② 判断：翻译 “<code>Don't lose time in posting this letter.</code>” 为“赶快把这封信寄出去”，采用的是“正说反译”法。<br>"
                    "③ 判断：句子 “<code>He is anything but a scholar.</code>” 应译为“除了学者之外，他什么都是”，实际上是在肯定他是一位学者。"
                ),
                "句①考察肯定形容词 <code>shaky</code> 正说反译；句②考察“正说反译 vs 反说正译”标签偷换；句③考察 <code>anything but</code> 含蓄否定陷阱。",
                [
                    "<strong>① 解析</strong>：<code>shaky</code> 字面是“摇晃的”，修饰 <code>evidence</code>（证据）时，英语肯定形态必须正说反译为<strong>站不住脚的（不可靠的）</strong>。顺带注意 <code>to the effect that</code>＝大意是说；整句译为：“科学家们急忙出来解围，却只拿出一些明显站不住脚的证据，大意是说如果鸟类不能控制昆虫，昆虫就会把我们吃光。”",
                    "<strong>② 判【错（B）】</strong>：原文 <code>Don't lose time</code> 是英语<strong>否定</strong>句（反说），译成汉语<strong>肯定</strong>词“赶快”（正译），所以标准名称是<strong>反说正译</strong>，绝不是正说反译！",
                    "<strong>③ 判【错（B）】</strong>：<code>anything but</code> 是铁杆含蓄否定短语，意思是“除了它之外什么都可以＝<strong>绝不是、根本不是</strong>”！因此全句意为“<strong>他绝不是个学者</strong>”，彻底否定他是学者！",
                ],
                "对比巩固：<code>He is nothing but a scholar.</code> → 他只不过是个书呆子/学者罢了（<code>nothing but</code>＝仅仅、只不过）。",
                tag="课内真题·标签排雷",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    "<strong><code>anything but</code> vs <code>nothing but</code></strong>：背口诀“<code>anything</code> 什么都行就是<strong>绝不是</strong>，<code>nothing</code> 啥也不是<strong>仅仅是</strong>”！",
                    "<strong><code>at large</code> 多义语境（<code>eng-s44</code>）</strong>：<code>criminal at large</code>＝罪犯<strong>逍遥法外</strong>（未捉拿归案）；<code>society at large</code> 才译“整个社会/总体而言”。",
                    "<strong>千万别被“正反译”中文名字绕晕</strong>：英肯汉否＝正说反译；英否汉肯＝反说正译。涂卡前在草稿纸上写“英？→汉？”核对一遍！",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>否定四类完半部含，英肯汉否正说反，英否汉肯反说正；<code>shaky</code> 站不住，<code>beyond</code> 无权力，<code>anything but</code> 绝不是，<code>at large</code> 罪犯逃法外！</strong>"),
            ),
        ),
        section(
            "et-ch5-s2",
            "第二讲：拆解四大“否定的陷阱”与双重否定强调语气（客观题必考点）",
            "四大陷阱",
            intuition(
                "零基础直觉：为什么 <code>All that glitters is not gold</code> 绝对不是“发光的都不是金子”？",
                [
                    "如果你按中式直觉把 <code>All that glitters is not gold</code> 翻译成“所有发光的东西都不是金子”，金子听见都要气哭了——金子明明也发光啊！",
                    "这是因为英语的否定词 <code>not</code> 有一个超级刁钻的脾气：<strong>它喜欢“躲在谓语动词前面”，实际上却只否定句中的某一个局部成分（如 <code>all / every / both / because</code>），而不是推翻全句！</strong>",
                    "教材 Unit 10（P131–132）专门用一整个重磅小节命名叫<strong>《否定的陷阱》</strong>，一口气列出四大高频杀手句型——这四个句型几乎每套期末试卷都要考 3–5 分的单选和判断，今天我们用一张表把它们彻底钉死！",
                ],
            ),
            principle(
                "教材 Unit 10 四大“否定的陷阱”终极对照表（100% 必考！）",
                [
                    table(
                        ["四大否定陷阱", "英语原句（教材 Unit 10 P131–132）", "致命误译（中式直觉坑）", "精准满分汉译与语法本质"],
                        [
                            [
                                "<strong>陷阱①：<code>not... because</code></strong>（否定转移）",
                                "<code>The engine didn't stop because the fuel was finished.</code>（例 41，<code>eng-s40</code>）",
                                "因为燃料耗尽，所以引擎没有停下来。（完全弄反事实！）",
                                "<strong>引擎并不是因为燃料耗尽而停止运转。</strong>（事实：引擎<strong>停了</strong>，<code>not</code> 否定的是后面 <code>because</code> 原因！）",
                            ],
                            [
                                "<strong>陷阱②：<code>cannot... too</code></strong>（否定表强肯定）",
                                "<code>You cannot be too careful in proofreading.</code>（例 45，<code>eng-s43</code>）",
                                "校对时你不能太小心。（彻底译反！）",
                                "<strong>校对时越仔细越好（怎么小心也不过分）。</strong>（同类：<code>cannot be overemphasized</code>＝再怎么强调也不过分）",
                            ],
                            [
                                "<strong>陷阱③：<code>all / every... not</code></strong>（部分否定）",
                                "<code>All that glitters is not gold.</code>（例 47，<code>eng-s42</code>）<br><code>All graduates... will not be appointed...</code>（例 50，<code>eng-j19</code>）",
                                "所有发光的都不是金子 / 毕业生全都不会被分配……",
                                "<strong>发光的不一定都是金子。</strong> / <strong>并非人人被分配去做翻译工作。</strong>（部分否定＝<strong>并非都</strong>；完全否定才用 <code>none / no</code>！）",
                            ],
                            [
                                "<strong>陷阱④：<code>both... not</code></strong>（部分否定）",
                                "<code>Both the instruments are not precision ones.</code>（例 53，<code>eng-s41</code>）",
                                "这两件东西都不是精密仪器。",
                                "<strong>这两件东西不都是精密仪器。</strong>（部分否定＝<strong>并非两者都</strong>；两者都不才用 <code>neither of</code>！）",
                            ],
                        ],
                    ),
                    "<strong>加餐：双重否定表强烈肯定 / 伴随强调</strong>——如 <code>It never rains but it pours.</code>（不雨则已，一雨倾盆／祸不单行，此处 <code>but</code>＝<code>without / that...not</code>）、<code>No one could have written it without possessing some power of reasoning.</code>（Unit 1 热身：没有推理能力绝不可能写出）、<code>You cannot be too careful</code>。",
                ],
            ),
            diagram(
                "部分否定 vs. 完全否定 一眼区分铁律图",
                r"""
  [部分否定 = 并非都……]                     [完全否定 = 全都不……]
   all / every / both / always + not         none / no / neither / never
   ├── All ... not  ──▶ 并非所有都            ├── None of ...    ──▶ 全都不
   ├── Every ... not ──▶ 并非每个都           ├── No one ...     ──▶ 没一个人
   ├── Both ... not ──▶ 并非两者都            ├── Neither of ... ──▶ 两者都不
   └── always ... not ──▶ 并非总是            └── never ...      ──▶ 从不
""",
                "只要句中出现【全体词 all/every/both】+【not】，99% 是部分否定“并非都”，绝不译“全都不”！",
            ),
            derivation(
                "避开四大否定陷阱的“考场 4 步核验法”",
                [
                    "<strong>核验 1（查 <code>not...because</code> 有没有逗号）</strong>：无逗号的 <code>A didn't happen because B</code> 通常是<strong>否定转移</strong>（A 发生了，但不是因为 B）；只有在 <code>because</code> 前带逗号停顿且结合常识时才可能否定主句。考试遇到 <code>The engine didn't stop because...</code>，无条件译“<strong>并不是因为……而停止</strong>”！",
                    "<strong>核验 2（见 <code>cannot + ... + too / enough / over-</code> 立刻转强肯定）</strong>：把 <code>cannot... too...</code> 直接替换成“<strong>越……越好 / 再怎么……也不过分</strong>”。",
                    "<strong>核验 3（见 <code>all / every / both</code> 与 <code>not</code> 同框，嘴里默念“并非都”）</strong>：不管 <code>not</code> 在前面（<code>Not all...</code>）还是在后面（<code>All... not...</code>），一律译<strong>“并非都 / 不都是 / 不一定都”</strong>。",
                    "<strong>核验 4（复查逻辑常识）</strong>：译完后问自己一句常识问题——“闪光的东西真的全都不是金子吗？”“校对真的不能太小心吗？”只要常识打架，立刻发现踩了否定陷阱！",
                ],
            ),
            example(
                "教材 Unit 10 四大否定陷阱真题四连杀（<code>eng-s40</code> / <code>s41</code> / <code>s42</code> / <code>s43</code>）",
                p(
                    "请精准选译以下四句课内真题：<br>"
                    "① <code>The engine didn't stop because the fuel was finished.</code><br>"
                    "② <code>Both the instruments are not precision ones.</code><br>"
                    "③ <code>All that glitters is not gold.</code><br>"
                    "④ <code>You cannot be too careful in proofreading.</code>"
                ),
                "四句话刚好一一对应 Unit 10 四大否定陷阱！逐个套用核验公式，彻底排除中式直译干扰项。",
                [
                    "<strong>① 否定转移</strong>：排除“因为燃料耗尽，所以引擎没有停下来”，精准译为：<strong>引擎并不是因为燃料耗尽而停止运转。</strong>（引擎停了，另有原因！）",
                    "<strong>② <code>both...not</code> 部分否定</strong>：排除“这两件东西都不是精密仪器”（那是 <code>Neither of the instruments is a precision one</code>），精准译为：<strong>这两件东西不都是精密仪器。</strong>（至少一件不是，可能另一件是！）",
                    "<strong>③ <code>all...not</code> 部分否定</strong>：排除“所有发光的东西都不是金子”，精准译为：<strong>发光的不一定都是金子。</strong>",
                    "<strong>④ <code>cannot...too</code> 强肯定</strong>：排除“校对时你不能太小心”，精准译为：<strong>校对时越仔细越好（怎么小心也不过分）。</strong>",
                ],
                "同步核验课内判断原题 <code>eng-j19</code>：<code>All graduates from the Foreign Languages Institute will not be appointed to do translation work.</code> 题干若译“外语院校的毕业生<strong>全都不会</strong>被分配去做翻译工作”→ 秒判<strong>错（涂 B）</strong>！正译：“并非人人被分配去做翻译工作”。",
                tag="课内真题·四大陷阱",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    "<strong><code>didn't... because</code> 别乱加戏</strong>：单选 <code>eng-s40</code> 有个迷惑选项说“引擎停下来了，但燃料没有用完，因此不是引擎的问题”——前半句对，后半句“不是引擎的问题”是无中生有！选最贴合原意的“<strong>引擎并不是因为燃料耗尽而停止运转</strong>”。",
                    "<strong><code>all/every/both + not</code> 位置无关论</strong>：无论 <code>not</code> 贴在 <code>all</code> 左边（<code>Not all birds can fly</code>）还是贴在动词左边（<code>All birds cannot fly</code>），都是<strong>部分否定</strong>！",
                    "<strong><code>cannot... too</code> 变体识破</strong>：除了 <code>cannot... too</code>，还要认出 <code>can never... too</code>、<code>cannot... enough</code>、<code>can hardly... too</code>、<code>cannot be overemphasized</code>，全部表达“越……越好 / 再……也不为过”！",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong><code>not...because</code> 否原因，<code>cannot...too</code> 越越好；<code>all/every/both</code> 遇上 <code>not</code>，千万别译“全都不”，张口就说“并非都”！</strong>"),
            ),
        ),
        section(
            "et-ch5-s3",
            "第三讲：含蓄否定长难句实战 + 汉译英《污染治理》高分句型精练",
            "长句实战",
            intuition(
                "实战升级：当“含蓄否定 + 否定转移 + 汉译英环保真题”一起袭来怎么破？",
                [
                    "前两讲我们单点突破了正反译和四大否定陷阱，但在期末第 57 题（课外英译汉 10 分）和第 58 题（课外汉译英 20 分）里，否定技巧往往藏在 30 词以上的长难句和六级段落翻译里。",
                    "本讲带你打通<strong>双向实战</strong>：先拆解高频含蓄否定/双重否定长难句，再精讲 Unit 10 课后收录的 2014.6 六级真题<strong>《污染治理（北京投资 7600 亿元治理 PM2.5）》</strong>，教你如何把汉语的政经数字段译成高分地道英文！",
                ],
            ),
            principle(
                "英译汉高频隐性否定词库 & 汉译英《污染治理》核心表达矩阵",
                [
                    table(
                        ["英译汉隐性否定高危词", "字面伪装", "地道正说反译法", "实战微例"],
                        [
                            [
                                "<code>far from (doing)</code>",
                                "离……很远",
                                "<strong>非但不…… / 远非……</strong>",
                                "<code>far from being admired</code> → 非但不受人钦佩",
                            ],
                            [
                                "<code>not... without...</code>",
                                "没有……就不……",
                                "<strong>必须付出……才 / 无不……</strong>",
                                "<code>has not been achieved without considerable cost</code> → 付出了相当大的代价才换来",
                            ],
                            [
                                "<code>short of</code> / <code>free from</code>",
                                "短于 / 自由脱离",
                                "<strong>缺乏、不足 / 免于、不含</strong>",
                                "<code>free from pollution</code> → 无污染的",
                            ],
                            [
                                "<code>the last + n. + to do</code>",
                                "最后一个做……的",
                                "<strong>最不可能 / 绝不会</strong>",
                                "<code>He is the last person to tell a lie.</code> → 他绝不会说谎。",
                            ],
                            [
                                "<code>before</code>（时间转否定）",
                                "在……之前",
                                "<strong>还没来得及……就……</strong>",
                                "<code>He hung up before I could explain.</code> → 我还没来得及解释，他就挂了电话。",
                            ],
                        ],
                    ),
                    "<strong>Unit 10 思考与练习·汉译英《污染治理》（2014.6 六级真题）必背高分表达</strong>：① 治理污染：<code>curb / tackle environmental pollution</code>；② 减少 PM2.5 排放：<code>cut down / reduce the emission of PM2.5</code>；③ 旨在：<code>aim at doing / be aimed at</code>；④ 机动车尾气排放：<code>exhaust from motor vehicles</code>；⑤ 污水处理设施：<code>facilities used to process sewage</code>；⑥ 植树造林：<code>afforestation program</code>；⑦ 严厉处罚违规行为：<code>inflict tougher punishments on those who violate the emission reduction regulations</code>。",
                ],
            ),
            derivation(
                "汉译英“数字 + 政策举措”段落四步高分法（冲击第 58 题 18+/20 分）",
                [
                    "<strong>Step 1：先算准中英大数字换算（致命细节！）</strong>。汉语以“万/亿”进位，英语以“thousand / million / billion”三位一节：<strong>1 亿＝100 million＝0.1 billion</strong>；所以 <strong>7600 亿元＝<code>760 billion yuan</code></strong>，<strong>850 亿元＝<code>85 billion yuan</code></strong>，<strong>300 亿元＝<code>30 billion yuan</code></strong>，<strong>500 万辆＝<code>5 million</code></strong>！写错一个零直接扣分！",
                    "<strong>Step 2：主谓定骨架，伴随/目的作非谓语</strong>。“北京计划未来三年投资 7600 亿元治理污染，从减少 PM2.5 排放入手”→ 主句 <code>Beijing plans to invest 760 billion yuan to curb environmental pollution</code> + 现在分词伴随 <code>starting with cutting down the emission of PM2.5</code>。",
                    "<strong>Step 3：汉语无主句或“用于……”巧转被动</strong>。“另外 850 亿元用于新建或升级……”→ <code>another 85 billion yuan will be used to establish or upgrade...</code>。",
                    "<strong>Step 4：并列列举注意词性齐整</strong>。四种污染源统一用名词短语并列：<code>exhaust from 5 million motor vehicles, coal burning in surrounding areas, sandstorms from the north, and local construction dust</code>。",
                ],
            ),
            example(
                "双向实战：长句隐性否定拆译 + 《污染治理》核心段精译",
                p(
                    "【英译汉】<code>The significance of curbing air pollution cannot be overemphasized, for the public is far from satisfied with shaky promises that fail to cut down emissions.</code><br>"
                    "【汉译英（Unit 10 真题 <code>eng-ce7</code>）】“北京计划未来三年投资 7600 亿元治理污染，从减少 PM2.5 排放入手。另外，北京还将更严厉地处罚违反减排规定的行为。”"
                ),
                "英译汉一口气连破 4 处否定机关（<code>cannot be overemphasized</code>、<code>far from</code>、<code>shaky</code>、<code>fail to</code>）；汉译英精准换算 <code>760 billion yuan</code> 并运用定语从句 <code>those who violate...</code> 翻译“违反减排规定的行为/人”。",
                [
                    "<strong>英译汉逐层破译</strong>：① <code>cannot be overemphasized</code>（否定表强肯定）→ 再怎么强调也不过分；② <code>for</code>（因果）→ 因为；③ <code>far from satisfied with</code>（含蓄否定）→ 远不满意 / 极不满意；④ <code>shaky promises</code>（正说反译）→ 站不住脚的（空头）承诺；⑤ <code>that fail to cut down emissions</code>（正说反译）→ 未能减少排放。",
                    "<strong>英译汉满分译文</strong>：<strong>治理空气污染的重要性再怎么强调也不过分，因为公众对那些未能切实减排、站不住脚的空头承诺远不满意。</strong>",
                    "<strong>汉译英第一句</strong>：<code>In the next three years, Beijing plans to invest 760 billion yuan to curb environmental pollution, starting with cutting down the emission of PM2.5.</code>",
                    "<strong>汉译英第二句</strong>：<code>Besides, Beijing will inflict tougher punishments on those who violate the emission reduction regulations.</code>（也可用 <code>impose stricter penalties on...</code>，同样高分！）",
                ],
                "数字速测自检：3.5 亿农村人口（Unit 14《中国城市化》）＝<code>350 million</code>；4 亿人脱贫（Unit 5《消除极端贫困》）＝<code>400 million</code>；7600 亿＝<code>760 billion</code>。考前默写一遍，杜绝数字惨案！",
                tag="双向实战·六级真题",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    "<strong>汉译英数字换算雷区</strong>：千万别把“7600 亿”写成 <code>7,600 billion</code>（那是 7.6 万亿！）或 <code>760 million</code>（那是 7.6 亿！）。记住锚点：<strong>10 亿＝1 billion</strong>，去掉 9 个零就是 billion 数！",
                    "<strong><code>far from</code> 后接名词或动名词</strong>：<code>far from easy</code>＝绝非易事；<code>far from being solved</code>＝远未解决。",
                    "<strong>避免中式“很严厉地处罚”</strong>：不要写 <code>very strictly punish</code>，改用动词+名词高阶搭配 <code>inflict tougher punishments on / impose stricter penalties on</code>，阅卷老师一眼给高分！",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>隐性否定眼要尖，<code>far from</code> 远非 <code>last</code> 绝不；汉译英里算准零，十亿等于一 <code>billion</code>，政策举措多用被动与分词！</strong>"),
            ),
        ),
    ],

    # =========================================================================
    # CH 6 · Unit 11 语态转换：约定俗成
    # =========================================================================
    6: [
        section(
            "et-ch6-s1",
            "第一讲：英语“客观被动” vs. 汉语“意念被动”——被动转主动六路径与无主句",
            "语态思维",
            intuition(
                "零基础直觉：为什么满篇“被”字句读起来像外星语？",
                [
                    "请你大声朗读下面这句话：“一份新报告被专家发表了，一种新的显示时间的方法已经被电子技术提供了，防腐新措施已经被注意到了。”——听完是不是起了一身鸡皮疙瘩？",
                    "为什么英语超级热爱被动语态（尤其科技英语与新闻里高达 30%–50%），而汉语一看见“被”字就浑身不自在？底层原因有两个：① 在传统汉语里，“被、遭、受、挨”往往带有<strong>不如意、受损害</strong>的感情色彩（被骗、遭殃、挨打）；② 汉语天生擅长<strong>意念被动</strong>（形式上主动，意思上被动）——我们直接说“饭做好了”“书出版了”“问题解决了”，根本不需要说“饭被做好了”！",
                    "所以教材 Unit 11 的灵魂法则只有一句话：<strong>绝不要逢 passive 必用“被”！英译汉时，能转主动先转主动，能转无主句就转无主句！</strong>",
                ],
            ),
            principle(
                "英语被动语态汉译前两大核心方法（转主动六路径 + 转为汉语无主句）",
                [
                    "教材 Unit 11 将英语被动语态的一般汉译法归纳为四大类，本讲先彻底攻克考场用得最多的前两类（占全部实战的 85% 以上）：",
                    table(
                        ["方法类别", "细分操作路径", "教材 Unit 11 经典原例", "地道满分汉译"],
                        [
                            [
                                "<strong>方法一：转为主动句</strong>",
                                "① 原主语不变（汉语意念被动）",
                                "<code>The book has been published.</code> / <code>The origin has not been verified.</code>",
                                "这本书已经出版了。/ 其起源尚未得到证实。",
                            ],
                            [
                                "<strong>方法一：转为主动句</strong>",
                                "② 转为系表结构“是……的”",
                                "<code>The bridge was built in 1998.</code>",
                                "这座桥<strong>是</strong> 1998 年建造<strong>的</strong>。",
                            ],
                            [
                                "<strong>方法一：转为主动句</strong>",
                                "③ <code>by</code> 后施事宾语转为主语（<strong>判断原题 <code>eng-j21</code>！</strong>）",
                                "<code>A new way of displaying time has been given ==by electronics==.</code>（例 10）",
                                "<strong>电子技术</strong>提供了一种新的显示时间的方法。",
                            ],
                            [
                                "<strong>方法一：转为主动句</strong>",
                                "④ 原句地点/方式状语转为主语",
                                "<code>A lot of new factories have been built in this city.</code>",
                                "<strong>这座城市</strong>兴建了许多新工厂。",
                            ],
                            [
                                "<strong>方法一：转为主动句</strong>",
                                "⑤ 增添泛指主语“人们/大家”或“据……”（<strong>判断原题 <code>eng-j37</code>！</strong>）",
                                "<code>==It is widely believed that== regular exercise benefits mental health.</code>",
                                "<strong>人们普遍认为</strong>，规律锻炼有益于心理健康。（同理：<code>It is reported/said that</code>→据报道/据说）",
                            ],
                            [
                                "<strong>方法一：转为主动句</strong>",
                                "⑥ 改用汉语“把”字句",
                                "<code>The goods must be packed carefully.</code>",
                                "必须<strong>把</strong>货物仔细打包。",
                            ],
                            [
                                "<strong>方法二：转为汉语无主句</strong>",
                                "省去主语，以动词短语起句（<strong>单选原题 <code>eng-s48</code>！</strong>）",
                                "<code>==Attention has been paid to== the new measures to prevent corrosion.</code>（例 18）",
                                "<strong>已经注意到采取防腐新措施。</strong>（同类：必须立即终止…… / 要注意……）",
                            ],
                        ],
                    ),
                ],
            ),
            diagram(
                "英语被动语态汉译“自动分流决策树”",
                r"""
遇到英语被动句（be + V-ed）
  ├── 句末有 by + 施事者？ ──▶ 把 by 后宾语请到句首当主语！（电子技术提供了……）
  ├── 句首是 It is said/believed/reported that？ ──▶ 译“人们普遍认为 / 据说 / 据报道”！
  ├── 动作发出者不重要（如提醒/要求/注意）？ ──▶ 转为汉语无主句！（已经注意到…… / 必须采取……）
  ├── 主语是物且动作自然完成？ ──▶ 原主语不变，用汉语意念被动！（这本书出版了 / 门开了）
  └── 必须强调遭受/不如意，或属 4 大意译特例？ ──▶ 见第二讲（保留被动 / 意译替代）！
""",
                "按这棵决策树走一遍，90% 的“翻译腔被字句”直接被消灭！",
            ),
            derivation(
                "去“被”字化三步手术法",
                [
                    "<strong>Step 1：先审问“谁干的？”</strong>。如果句中有 <code>by + X</code>，优先把 X 扶正为主语；如果没有 <code>by</code>，看主语能不能直接当“话题”（如“这项措施已实施”）。",
                    "<strong>Step 2：识别 <code>It is + V-ed + that</code> 固定外壳</strong>。这是英语最典型的“客观免责包装”，汉译一律拆壳：<code>It is said/believed/estimated/understood/hoped that</code> → 据说 / 人们普遍认为 / 据估计 / 以前人们认为 / 希望……。",
                    "<strong>Step 3：朗读检查“被”字密度</strong>。一个 150 字的中文译文段落里，“被”字最好不超过 1–2 个；凡是去掉“被”字意思一点不变的句子，统统删掉“被”字！",
                ],
            ),
            example(
                "Unit 11 语态转换三大课内真题精析（<code>eng-s48</code> / <code>eng-j21</code> / <code>eng-j37</code>）",
                p(
                    "① <code>Attention has been paid to the new measures to prevent corrosion.</code>（例 18）<br>"
                    "② <code>A new way of displaying time has been given by electronics.</code>（例 10）<br>"
                    "③ <code>It is widely believed that regular exercise benefits mental health.</code>"
                ),
                "三道题分别考教材 Unit 11 最核心的三种去“被”路径：无主句、介词宾语转主语、增添泛指主语。",
                [
                    "<strong>① 转为汉语无主句</strong>：若死译“注意力已经被给到防止腐蚀的新措施上了”堪称灾难！删掉空洞主语 <code>Attention</code>，直接以动作开头译为：<strong>已经注意到采取防腐新措施。</strong>（单选 <code>eng-s48</code> 问采用了哪种方法，秒选<strong>转为汉语的无主句</strong>！）",
                    "<strong>② <code>by</code> 后介词宾语转主语</strong>：找出真正发出动作的施事者 <code>electronics</code>（电子技术）放到句首当主语，原主语退为宾语，译为：<strong>电子技术提供了一种新的显示时间的方法。</strong>（判断 <code>eng-j21</code> 问“采用了将原文介词宾语转换为汉语主语的主动译法”→ 判<strong>对 / 涂 A</strong>！）",
                    "<strong>③ 增添泛指主语“人们”</strong>：把形式主语被动结构 <code>It is widely believed that</code> 转换为：<strong>人们普遍认为，规律锻炼有益于心理健康。</strong>（判断 <code>eng-j37</code> → 判<strong>对 / 涂 A</strong>！）",
                ],
                "核验判断原题 <code>eng-j20</code>：“在英译汉时，为了忠实原文，英语中的被动语态在任何情况下都必须译成汉语的‘被’字句”→ 明显绝对化且违背原则，秒判<strong>错（涂 B）</strong>！",
                tag="课内真题·三法辨析",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    "<strong>区分“无主句”与“增添泛指主语”</strong>：“已经注意到…… / 必须立即停止……”句首没有主语名词＝<strong>无主句</strong>；“人们普遍认为……”补出了“人们”＝<strong>增添泛指主语转主动</strong>。单选判断别选混！",
                    "<strong>反过来（汉译英）正好倒着来！（<code>eng-j40</code>）</strong>：汉语无主句（如“必须采取有效措施保护环境”）译成英语时，因为英语是“形合”语言必须有主语，通常转换为<strong>英语被动语态</strong>（<code>Effective measures must be taken...</code>）或补泛指主语 <code>We must take...</code>！",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>英语爱被动，汉语重意念；莫逢 passive 必用“被”！有 <code>by</code> 宾转主，<code>It is</code> 添人们，动作开头无主句，意念顺滑无痕迹！</strong>"),
            ),
        ),
        section(
            "et-ch6-s2",
            "第二讲：保留被动的适用边界 + 教材四大“被动意译替代”必背特例",
            "意译特例",
            intuition(
                "零基础直觉：为什么 <code>She was delivered of a boy</code> 绝不能译“她被一个男孩送来了”？",
                [
                    "讲完“转主动”和“无主句”，还有两类必须单拎出来背的考场大招：第一，什么时候<strong>确实应该保留被动</strong>？第二，英语里有一小撮长得像被动语态、但你一旦按字面直译就会闹出惊天笑话的<strong>“意译替代特例”</strong>！",
                    "比如 <code>She was delivered of a boy.</code>，如果把 <code>deliver</code> 按快递员“递送”去理解，译成“她被一个男孩递送了”简直荒谬绝伦——<code>deliver</code> 在医学产科里叫“接生”，被动 <code>be delivered of a boy</code> 用英语讲是“被接生出一个男孩”，用汉语的习惯一句话就够：<strong>“她生了一个男孩。”</strong>",
                    "教材 Unit 11 P144 列出的<strong>四个经典“被动用意译替代”特例</strong>，几乎全被搬进了期末单选题库（<code>eng-s45</code> / <code>s46</code> / <code>s47</code>），背下它们直接白捡 3–4 分！",
                ],
            ),
            principle(
                "方法三（保留被动）& 方法四（跳出结构用意译替代四大必背特例）",
                [
                    "<strong>方法三：保留被动语态</strong>——当原文确实需要<strong>强调受事者</strong>、表达<strong>遭受不如意或损害</strong>、或者<strong>施事者明确且需突出被动关系</strong>时，可用汉语的<strong>“被、给、遭、受、为……所、由……来、得到、加以”</strong>等多元被动标志词（不要只盯着干巴巴的“被”字！）。例如：<code>His arguments have convinced many able men</code> 在 Unit 1 官方译文中反过来用文雅被动译作“他的论述已<strong>为</strong>很多能人志士<strong>所</strong>信服”。",
                    "<strong>方法四：用汉语其他手段（意译）代替——Unit 11 P144 必背特例总表</strong>：",
                    table(
                        ["教材 Unit 11 特例短语", "教材原句（单选高频！）", "荒唐死译（避雷！）", "教材满分意译替代"],
                        [
                            [
                                "<strong><code>be populated by</code></strong>",
                                "<code>The island is populated by fishermen.</code>",
                                "这个岛被渔民人口化了。",
                                "岛上<strong>住着</strong>渔民。（彻底跳出被动结构！）",
                            ],
                            [
                                "<strong><code>be denuded of</code></strong>（单选 <code>eng-s45</code>！）",
                                "<code>Most trees ==are denuded of== leaves in winter.</code>（例 27）",
                                "大多数树木冬天被剥光了叶子。",
                                "大多数树木冬天<strong>要落叶</strong>。（最地道自然！）",
                            ],
                            [
                                "<strong><code>be delivered of</code></strong>（单选 <code>eng-s47</code>！）",
                                "<code>She ==was delivered of== a boy.</code>（例 29）",
                                "她被一个男孩送来了。",
                                "她<strong>生了一个男孩</strong>。",
                            ],
                            [
                                "<strong><code>be wedded to</code></strong>（单选 <code>eng-s46</code>！）",
                                "<code>He ==has been wedded to== translation.</code>（例 31）",
                                "他被迫嫁给了翻译。",
                                "他<strong>与翻译结下不解之缘</strong>。（或：毕生致力于翻译）",
                            ],
                            [
                                "<strong><code>be asked out</code></strong>",
                                "<code>She was asked out to dinner.</code>",
                                "她被问出去吃晚饭。",
                                "有人请她出去吃饭 / 她应邀外出赴宴。",
                            ],
                        ],
                    ),
                ],
            ),
            derivation(
                "英语被动语态四大译法全景复盘公式",
                [
                    "<strong>法一（转为主动）</strong>：原主语不变 / 系表“是…的” / <code>by</code> 宾转主 / 状语转主 / 添泛指主语 / “把”字句 / “据…”结构。",
                    "<strong>法二（转为汉语无主句）</strong>：适用于通知、规程、科技步骤与“已经注意到 / 必须采取”类句型。",
                    "<strong>法三（保留被动）</strong>：善用丰富替代词——表受害用“遭、受、挨”，书面典雅用“为……所”，客观安排用“由……（负责/构成）”，少用干瘪的“被”。",
                    "<strong>法四（意译替代）</strong>：遇到 <code>populated by</code>、<code>denuded of</code>、<code>delivered of</code>、<code>wedded to</code> 等习惯表达，彻底拆掉被动语法外壳，直取汉语最自然的生活化说法！",
                ],
            ),
            example(
                "Unit 11 意译特例三连单选实战（<code>eng-s45</code> / <code>s46</code> / <code>s47</code>）",
                p(
                    "请为以下三句教材 Unit 11 原例选出最地道传神的译文：<br>"
                    "① <code>Most trees ==are denuded of== leaves in winter.</code><br>"
                    "② <code>He ==has been wedded to== translation.</code><br>"
                    "③ <code>She ==was delivered of== a boy.</code>"
                ),
                "三句全部出自教材 P144“用汉语其他手段（意译）代替”专节！切记不要被 <code>are / has been / was + V-ed</code> 的外形骗去选含“被”字的选项！",
                [
                    "<strong>① 剖析</strong>：<code>denude A of B</code> 本义是“剥去 A 上的 B、使 A 裸露”。如果直译“大多数树木冬天被剥光了叶子”，仿佛有人拿着剪刀去扒树叶，违背自然常识！汉语表达季节自然现象只说：<strong>大多数树木冬天要落叶。</strong>",
                    "<strong>② 剖析</strong>：<code>wed</code> 原意“结婚”，<code>be wedded to sth.</code> 喻指像婚姻般与某项事业/观念紧紧绑在一起，教材 P144 给出极优雅的意译：<strong>他与翻译结下不解之缘。</strong>",
                    "<strong>③ 剖析</strong>：<code>be delivered of a child</code> 是传统正式英语中描述产妇分娩的固定被动表达，绝非“快递送货”，必须意译为主动句：<strong>她生了一个男孩。</strong>",
                ],
                "同类拓展：<code>He is seized with a sudden panic.</code>（不要译“他被突然的恐慌抓住了”→ 意译“他突然一阵惊慌”）；<code>The valley is dotted with cottages.</code>（山谷里点缀着农舍）。",
                tag="教材原例·高频三连",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    "<strong>四朵金花必须条件反射背熟</strong>：<code>populated by</code>→住着；<code>denuded of leaves</code>→落叶；<code>delivered of a boy</code>→生了个男孩；<code>wedded to translation</code>→与翻译结下不解之缘。",
                    "<strong>别把“意译替代”错认成“直译”</strong>：这四个例子在教材里明确归类于“用汉语其他手段（意译）代替英语被动语态”。",
                    "<strong>灵活使用“为……所”提档次</strong>：在英译汉大题中，遇到正式学术句的被动语态，若需要保留被动感，用“为……所信服 / 受……所制约”比口语化的“被……信服”书面感强十倍！",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>被动四法记心间：转主、无主、留、意替；岛上 <code>populated</code> 住着人，寒冬 <code>denuded</code> 树落叶，产房 <code>delivered</code> 生男孩，<code>wedded</code> 翻译不解缘！</strong>"),
            ),
        ),
        section(
            "et-ch6-s3",
            "第三讲：多重被动长难句实战——《黑马 (Dark Horse)》与汉译英《博鳌亚洲论坛》",
            "语篇实战",
            intuition(
                "实战验兵：3 句话里连藏 7 个被动语态，怎么翻出“零被字翻译腔”？",
                [
                    "期末第 57 题（课外英译汉 10 分）最喜欢考科普/人文词源小短文——比如教材 Unit 11 思考与练习收录的<strong>《Dark Horse（黑马的由来）》（<code>eng-ec9</code>）</strong>。短短 3 个英文句子里，一口气藏了 <strong>7 个被动语态</strong>（<code>is called</code>、<code>has not been verified</code>、<code>was known</code>、<code>was extended</code>、<code>is used</code>、<code>had not even been mentioned</code>、<code>has been applied</code>、<code>have been deliberately kept secret</code>）！",
                    "如果你一个一个用“被”字硬扛，译文会变成一场惨案；但只要综合运用本单元的<strong>意念被动 + 拆译定语从句 + 四字格意译</strong>，就能翻出播音稿级别的丝滑中文！同时，我们再反向操练一篇汉译英《博鳌亚洲论坛》（<code>eng-ce3</code>），体验如何主动把汉语转化成高大上的英语被动表达！",
                ],
            ),
            principle(
                "《Dark Horse》7 大被动语态拆解对照表 + 《博鳌亚洲论坛》被动升格技",
                [
                    table(
                        ["《黑马》原文被动结构", "处理策略（Unit 11 四法）", "满分流畅汉译"],
                        [
                            [
                                "<code>a horse is called \"dark\"</code>",
                                "保留客观被动标志“被称为”",
                                "来历不明的马<strong>被称为</strong>“黑马”",
                            ],
                            [
                                "<code>The origin has not been verified</code>",
                                "转为“尚未得到证实”（比“还没被证实”更书面）",
                                "尽管其起源<strong>尚未得到证实</strong>",
                            ],
                            [
                                "<code>was known ... and then was extended ... where it is also still used</code>",
                                "“为人所知” + 意念主动“至今仍用于……并拓展到了……”",
                                "在 19 世纪早期便已<strong>为人所知</strong>，至今仍<strong>用于</strong>赛马界，并<strong>拓展到了</strong>政治领域",
                            ],
                            [
                                "<code>who had not even been mentioned ... until the eighth ballot</code>",
                                "转为无主/泛指主动“甚至无人提及”",
                                "直到第八轮投票前<strong>甚至无人提及</strong>",
                            ],
                            [
                                "<code>the term has been applied to...</code>",
                                "汉语意念被动“用来指……”",
                                "从此，“黑马”就<strong>用来指</strong>……",
                            ],
                            [
                                "<code>owing to excellent qualities that have been deliberately kept secret</code>",
                                "跳出被动意译四字格！",
                                "却可能因<strong>故意深藏不露（韬光养晦）</strong>",
                            ],
                        ],
                    ),
                    "<strong>反向汉译英高分密码（压缩包原篇 #3《博鳌亚洲论坛》<code>eng-ce3</code>）</strong>：汉语习惯说“它是由 25 个亚洲国家和澳大利亚发起的，于 2001 年正式成立，总部位于海南省博鳌镇，致力于推动……”，在英语里正好用<strong>三大被动/分词高分句型</strong>撑起官方公文质感：<br>① <code>Initiated by 25 Asian countries and Australia, it was officially founded in 2001.</code>（过去分词作状语 + 被动）<br>② <code>The organization is headquartered in Boao Town...</code>（名词 <code>headquarter</code> 活用作被动动词！）<br>③ <code>BFA is devoted to promoting economic exchanges...</code>（固定被动短语表致力于）。",
                ],
            ),
            diagram(
                "《黑马》超长复合句（65 词！）分节拆译流",
                r"""
原句（第 2 句，一口气塞进 4 个从句+4 个被动）：
  The origin has not been verified,
    but the expression dark horse was known in the early 19th century
    and then was extended from racing (where it is also still used) to politics
      when James Polk (who had not even been mentioned at the Democratic Convention in 1844 until the eighth ballot)
      won the election and became the eleventh President of the United States.

                ▼ 断句切竹节：先背景让步 → 再词源拓展 → 冒号切出历史典故！ ▼

  [节1] 尽管其起源尚未得到证实，但“黑马”一词在 19 世纪早期便已为人所知，至今仍用于赛马界，并拓展到了政治领域。
  [节2] 这最初源于 1844 年的民主党大会：詹姆斯·波尔克直到第八轮投票前甚至无人提及，最终却赢得提名并当选美国第 11 届总统。
""",
                "遇到 when 引导超长历史典故时间从句，直接用句号断开，增补过渡词“这最初源于……：”，瞬间化解 65 词巨兽！",
            ),
            derivation(
                "“英译汉去被动 + 汉译英添被动”双向实战心法",
                [
                    "<strong>英译汉检查清单</strong>：看到 <code>be kept secret</code> 变“深藏不露”，看到 <code>not been mentioned</code> 变“无人提及”，看到 <code>been verified</code> 变“得到证实”，让被动痕迹隐身于地道汉语动词之中。",
                    "<strong>汉译英升级清单</strong>：汉语里凡是出现“由……发起”“位于……”“建于……年”“致力于……”“由……组成”，第一时间启动英语被动模板：<code>be initiated by / be located(headquartered) in / be founded in / be devoted to doing / be composed of</code>！",
                ],
            ),
            example(
                "综合实战：《Dark Horse》压轴句英译汉 + 《博鳌亚洲论坛》核心句汉译英",
                p(
                    "【英译汉（<code>eng-ec9</code> 尾句）】<code>Ever since, the term has been applied to a political candidate or other contender who is little known but who, possibly owing to excellent qualities that have been deliberately kept secret, has a good chance of winning.</code><br>"
                    "【汉译英（<code>eng-ce3</code> 核心句）】“它是由 25 个亚洲国家和澳大利亚发起的，于 2001 年正式成立，总部位于中国的海南省博鳌镇。”"
                ),
                "英译汉先剥离 <code>who</code> 从句中的夹心插入语 <code>possibly owing to...</code>，再将 <code>been applied to</code> 与 <code>been deliberately kept secret</code> 去“被”化；汉译英用过去分词短语 <code>Initiated by...</code> 合并两个短句，避免连写三个 <code>It is...</code>！",
                [
                    "<strong>英译汉拆解</strong>：主干 <code>Ever since, the term has been applied to a political candidate or other contender</code>（从此，“黑马”就用来指……政党候选人或竞争者）；两个并列定语从句 <code>who is little known</code>（虽名不见经传）<code>but who... has a good chance of winning</code>（却极有希望在竞争中胜出）；中间原因插入语 <code>possibly owing to excellent qualities that have been deliberately kept secret</code>（却可能因故意深藏不露/韬光养晦）。",
                    "<strong>英译汉满分译文</strong>：<strong>从此，“黑马”就用来指那些虽名不见经传，却可能因故意深藏不露（韬光养晦）而极有希望在竞争中胜出的政党候选人或竞争者。</strong>",
                    "<strong>汉译英拆解</strong>：“由……发起”压缩为句首过去分词短语 <code>Initiated by 25 Asian countries and Australia</code>；主句“于 2001 年正式成立”用一般过去时被动 <code>it was officially founded in 2001</code>；下一句用高阶动词 <code>The organization is headquartered in Boao Town in China's Hainan Province.</code>",
                    "<strong>汉译英满分英文</strong>：<strong><code>Initiated by 25 Asian countries and Australia, it was officially founded in 2001. The organization is headquartered in Boao Town in China's Hainan Province.</code></strong>",
                ],
                "对比自检：如果把“由 25 国发起，于 2001 年成立”写成 <code>It was initiated by... and it was founded in...</code> 语法虽对，但句式单调；把前一个改为过去分词 <code>Initiated by..., it was officially founded...</code> 瞬间达到 18+ 分水准！",
                tag="语篇双向实战",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    "<strong><code>ballot</code> 政治选举专词</strong>：<code>until the eighth ballot</code> 指“直到第八轮投票”，切勿译成“芭蕾舞（ballet）”！",
                    "<strong><code>be devoted to</code> 后接 <code>doing</code></strong>：<code>to</code> 是介词！切忌写成 <code>be devoted to promote</code>，必须写 <code>be devoted to promoting</code>！",
                    "<strong><code>little known</code> 半否定修饰</strong>：译作“名不见经传 / 鲜为人知”，不要译成“小小地知道”。",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>英译汉拆长被动，巧用“无人/用于/深藏不露”；汉译英借被动分词，<code>Initiated by / headquartered in / devoted to doing</code> 高分稳拿！</strong>"),
            ),
        ),
    ],

    # =========================================================================
    # CH 7 · Unit 12 名词从句：灵活处理
    # =========================================================================
    7: [
        section(
            "et-ch7-s1",
            "第一讲：主语、宾语、表语从句译法——顺译规律与形式主/宾语 <code>it</code> 的语序倒置",
            "顺译颠倒",
            intuition(
                "零基础直觉：为什么 <code>what</code> 引导的主语从句能顺着翻，而 <code>It is... that...</code> 偏偏要倒过来？",
                [
                    "先看两句话的对比：<br>句 A：<code>What he said is true.</code>（他所说的是真的。）——原汁原味从左到右<strong>顺译</strong>，顺滑得像德芙巧克力！<br>句 B：<code>It seemed inconceivable that the pilot could have survived the crash.</code>——如果你从左往右直译“它似乎难以想象，那就是飞行员能在坠机中幸存”，是不是一股浓烈的翻译腔？顺口的中式说法必须把语序<strong>倒过来</strong>：“飞行员居然能在坠机中幸存，这似乎令人难以想象。”",
                    "为什么？因为英语有<strong>“尾重原则（End-Weight）”</strong>——英语讨厌头重脚轻，所以发明了一个假替身 <strong><code>it</code>（形式主语 / 形式宾语）</strong>占在句首或动词后，把真正的长从句甩到句尾；而汉语喜欢<strong>先交代具体事件、最后亮评价（句末重心）</strong>！因此遇到 <code>it</code> 作形式主/宾语，汉译语序往往就要<strong>颠倒</strong>！",
                ],
            ),
            principle(
                "英语四大名词性从句分类 + 顺译与倒置黄金规律（单选/判断必考！）",
                [
                    "<strong>教材 Unit 12 P153 基础概念（判断原题 <code>eng-j22</code>！）</strong>：英语名词性从句包括<strong>主语从句、宾语从句、表语从句和同位语从句</strong>四大类（因为它们在句中分别充当主、宾、表、同位四种名词成分）。",
                    table(
                        ["名词性从句类型", "典型引导词 / 句型", "汉译语序规律（必考！）", "教材经典例句与满分译文"],
                        [
                            [
                                "<strong>常规主语从句</strong>",
                                "<code>what / whatever / whoever / that</code> 放句首",
                                "<strong>多保持原语序顺译</strong>（判断原题 <code>eng-j23</code>！）",
                                "<code>What we need most is time.</code> → 我们最需要的是时间。",
                            ],
                            [
                                "<strong>形式主语 <code>it</code> 主语从句</strong>",
                                "<code>It is + adj./n./V-ed + that...</code>",
                                "<strong>语序往往需要颠倒</strong>（把真正主语提前，评价压轴）或转无主句（单选 <code>eng-s50</code>！）",
                                "<code>It seemed inconceivable that...</code> → ……这似乎令人难以想象。（或 <code>It is known that</code> 顺译“众所周知……”）",
                            ],
                            [
                                "<strong>一般宾语从句</strong>",
                                "<code>V. + that / what / whether / wh-</code>",
                                "<strong>多保持原语序顺译</strong>",
                                "<code>He realized that he had made a mistake.</code> → 他意识到自己犯了错。",
                            ],
                            [
                                "<strong>形式宾语 <code>it</code> 宾语从句</strong>",
                                "<code>make / find / consider + it + adj. + that...</code>",
                                "<strong>语序往往需要颠倒</strong>（把 <code>that</code> 真正宾语内容调到评价前或拆句）",
                                "<code>We think it necessary that every student master a foreign language.</code> → 我们认为，每个学生掌握一门外语是很有必要的。",
                            ],
                            [
                                "<strong>表语从句</strong>",
                                "<code>be + that / what / why / where / because</code>",
                                "<strong>多保持原语序顺译</strong>（留意习语意译！）",
                                "<code>This is ==where the shoe pinches==.</code>（例 15，<strong>单选原题 <code>eng-s49</code>！</strong>）→ <strong>这就是问题的症结所在了。</strong>",
                            ],
                        ],
                    ),
                ],
            ),
            diagram(
                "形式主/宾语 <code>it</code> 语序颠倒重构图",
                r"""
[英语：假替身 it 占前位，真主语/真宾语甩句尾]
  It  seemed inconceivable  [that the project could be completed in a week].
  └─形式主语──┴───评价压前───┴───────────────── 真正主语在句尾 ─────────────────┘

                    ▼ 汉语“先事实、后评价”倒置重组 ▼

[汉语：真事实前提，评价落句末]
  [这项工程竟然能在一周内完工]，  这  似乎令人难以想象。
  └─────── 真正主语提前 ────────┘ └─回指─┴─── 评价压轴 ───┘
""",
                "一句话秒判单选 eng-s50：哪类名词性从句汉译语序往往需颠倒？——以 it 作形式主语或形式宾语的从句！",
            ),
            derivation(
                "名词性从句“三看定语序”实操心法",
                [
                    "<strong>一看句首是不是 <code>what / whoever</code></strong>：如果是，直接从左向右顺译，不要画蛇添足乱倒腾！",
                    "<strong>二看句中有没有假替身 <code>it</code></strong>：如果 <code>It is + 形容词/名词 + that...</code> 的评价很重（如 <code>inconceivable / surprising / a pity / regrettable</code>），把 <code>that</code> 从句里的具体事件搬到前面，最后用“这真是令人遗憾 / 这似乎难以想象”收尾；如果是 <code>It is reported / believed / well known that</code> 这种信息来源外壳，则顺译成“据报道 / 人们普遍认为 / 众所周知”。",
                    "<strong>三看表语从句有没有形象习语</strong>：如 <code>This is where the shoe pinches</code>（字面：这就是鞋子夹脚的地方），按文化喻义传神意译为<strong>“这就是问题的症结所在了”</strong>！",
                ],
            ),
            example(
                "教材 Unit 12 必考单选 & 判断连击（<code>eng-s49</code> / <code>s50</code> / <code>j23</code>）",
                p(
                    "① 单选：<code>This is ==where the shoe pinches==.</code> 最恰当的汉译是？<br>"
                    "② 单选：翻译以下哪类名词性从句时，汉译语序往往需要颠倒？<br>"
                    "③ 实战句：<code>We consider it essential that theory be combined with practice.</code>"
                ),
                "句①抓住习语“鞋子夹脚处＝痛处/症结”；句②锁定形式主/宾语 <code>it</code>；句③把形式宾语 <code>it</code> 后的真正内容提前到“是至关重要的”之前！",
                [
                    "<strong>① 剖析</strong>：英语谚语 <code>Only the wearer knows where the shoe pinches</code>（如人饮水，冷暖自知 / 只有穿鞋的人才知道哪儿夹脚）。在教材 Unit 12 表语从句例 15 中，<code>This is where the shoe pinches.</code> 标准译文为：<strong>这就是问题的症结所在了。</strong>（切勿选死译“这就是鞋子夹脚的地方”！）",
                    "<strong>② 剖析</strong>：秒选<strong>以 <code>it</code> 为形式主语或形式宾语的主语/宾语从句</strong>！顺带秒杀判断原题 <code>eng-j23</code>（“翻译表语从句和由 <code>what</code> 引导的主语从句时，一般必须把整个句子的语序完全颠倒”→ 判<strong>错 / 涂 B</strong>！）。",
                    "<strong>③ 实战推演</strong>：反面死译：“我们认为它是必要的，理论与实践相结合。”——生硬！倒置重组：把真正宾语 <code>theory be combined with practice</code>（理论联系实际）放到 <code>essential</code> 之前 → <strong>我们认为，理论联系实际是至关重要的。</strong>",
                ],
                "变式举一反三：<code>It is a great pity that he missed such a rare chance.</code> → 他错过了如此难得的机会，实在太可惜了。（把 <code>that</code> 事实前置，评价“实在太可惜了”落句末！）",
                tag="课内真题·顺译vs倒置",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    "<strong>切勿把 <code>what</code> 主语从句与 <code>it</code> 形式主语搞反</strong>：<code>what / whatever / whoever</code> 引导的主语从句及一般表语从句<strong>多顺译</strong>；需要颠倒语序的是<strong><code>it</code> 作形式主语/形式宾语</strong>的从句！",
                    "<strong><code>where the shoe pinches</code> 别选字面义</strong>：这是 Unit 12 最著名的划线单选原题，记住四个关键字——<strong>症结所在</strong>！",
                    "<strong>虚拟语气在名词性从句中的隐形信号</strong>：像 <code>essential / necessary / order / suggest</code> 后的 <code>that</code> 从句常省去 <code>should</code> 直接用动词原形（如 <code>theory be combined</code>），翻译时要翻出“应该/必须/要”的语气。",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>名词从句主宾表同，<code>what</code> 顺译最轻松；遇上替身形式 <code>it</code>，事实前提评落终；鞋子夹脚非鞋店，问题“症结所在”中！</strong>"),
            ),
        ),
        section(
            "et-ch7-s2",
            "第二讲：同位语从句四大核心译法与“分隔型同位语”识别术",
            "同位语四法",
            intuition(
                "零基础直觉：怎么 1 秒分清同位语从句和定语从句？它为什么老爱跟名词“闹分居”？",
                [
                    "很多同学看见 <code>the fact that...</code>、<code>the news that...</code>、<code>the order that...</code>，总搞不清后面的 <code>that</code> 从句到底是定语从句还是同位语从句。教你一个 1 秒鉴真术——<strong>划掉前面名词，看 <code>that</code> 后面的句子缺不缺成分！</strong>",
                    "比如：① <code>the news that he told me</code>（<code>told me</code> 缺宾语，<code>that</code> 充当宾语＝<strong>定语从句</strong>，译“他告诉我的那个消息”）；② <code>the news that our team won</code>（<code>our team won</code> 主谓齐全什么都不缺，<code>that</code> 只是引出“消息的具体内容”＝<strong>同位语从句</strong>，译“我们队获胜的消息”）。",
                    "更狡猾的是<strong>分隔型同位语从句</strong>：英语嫌主语带个 20 词的同位语太沉重，索性把谓语插到中间，让名词和它的同位语“分居两地”——例如 <code>An order has been given that all lights be turned off.</code>！不懂这招，考场上直接抓瞎！",
                ],
            ),
            principle(
                "同位语从句四大核心译法全表 + 分隔型同位语透视",
                [
                    "教材 Unit 12 系统总结了同位语从句的<strong>四种经典汉译方法</strong>（核心闪卡与理论考点！）：",
                    table(
                        ["同位语从句四大译法", "适用情形与特征", "英文原例", "满分地道汉译"],
                        [
                            [
                                "<strong>① 保持原序（类宾语从句）</strong>",
                                "抽象名词动名词化（<code>belief / hope / fact / news / fear</code>）顺译其内容",
                                "<code>He expressed the hope that he would visit China again.</code>",
                                "他表示，<strong>希望</strong>能再次访问中国。（把 <code>expressed the hope</code> 转为动词，后面顺译如宾语从句！）",
                            ],
                            [
                                "<strong>② 译为定语，或独立成句</strong>",
                                "同位语较短时前移作“……的”定语；较长时拆成独立后句",
                                "<code>The news that our team won cheered us up.</code>",
                                "<strong>我们队获胜的</strong>消息令大家欢欣鼓舞。",
                            ],
                            [
                                "<strong>③ 用“即 / 冒号 / 破折号”引导</strong>",
                                "内容较长、正式严谨，需清晰解释抽象名词内涵（超级实用！）",
                                "<code>We must never lose sight of the fact that man must work in harmony with nature.</code>",
                                "我们绝不能忽视这样一个事实<strong>：</strong>人类必须与自然和谐共处。（或用“即……”）",
                            ],
                            [
                                "<strong>④ 改为汉语无主句或其他结构</strong>",
                                "常用于<strong>分隔型同位语从句</strong>（如 <code>Word came that...</code> / <code>An order has been given that...</code>）",
                                "<code>An order has been given that the work be completed before Friday.</code>",
                                "<strong>已经下令，这项工作必须在周五前完成。</strong>（被动+分隔同位语→无主句顺译！）",
                            ],
                        ],
                    ),
                    "<strong>高频召唤同位语从句的“12 大抽象名词雷达词”</strong>：<code>fact</code>（事实）、<code>news / word</code>（消息）、<code>idea / belief / view</code>（观点/信念）、<code>hope</code>（希望）、<code>doubt</code>（怀疑）、<code>order</code>（命令）、<code>evidence / proof</code>（证据）、<code>charge</code>（指责，参见 Unit 1 热身！）、<code>possibility / probability</code>（可能性）。",
                ],
            ),
            diagram(
                "分隔型同位语从句“千里牵线”识别图",
                r"""
原句（谓语插在中间，拆散了名词和同位语！）：
  [An order]   has been given   [that all vehicles must slow down in the zone].
   └── 抽象名词 ──┘ └── 被动谓语 ──┘ └─────────── 真正解释 order 内容的同位语从句 ───────────┘
         ▲                                         │
         └─────────────── 语义上紧贴一体 ───────────┘

汉译妙法（方法④：无主句/顺译冒号，根本不用倒回去拼！）：
  已经下达命令：所有车辆在该区域内必须减速行驶。
""",
                "遇到“抽象名词 + 短谓语 + that 完整句”，别怀疑人生，立刻用冒号或逗号顺译成无主句/动宾句！",
            ),
            derivation(
                "同位语从句“四法选一”极速决策流程",
                [
                    "<strong>Step 1：先判“短还是长”</strong>。如果同位语从句不到 10 个汉字（如 <code>that our team won</code>），直接用<strong>方法②前置定语</strong>（“我们队获胜的消息”）。",
                    "<strong>Step 2：如果前面是“动词 + 抽象名词”（如 <code>express the hope / hold the belief / make the charge</code>）</strong>。直接用<strong>方法①合体变动词</strong>（“表示希望…… / 坚信…… / 指责说……”），后面全顺译！",
                    "<strong>Step 3：如果抽象名词带较长同位语（超过 15 字）</strong>。果断祭出考场万能神技——<strong>方法③冒号 / 破折号 / “即”字法</strong>！（如“……这一事实：……”），绝不写成 30 字大长定语！",
                    "<strong>Step 4：如果是被动分隔型（<code>An order has been given that...</code> / <code>Word came that...</code>）</strong>。直接用<strong>方法④无主句/顺译</strong>：“已经下令…… / 传来消息说……”！",
                ],
            ),
            example(
                "同位语从句双难句实战（含分隔型 + 跨单元联动）",
                p(
                    "① <code>Word came from the front line that the rescue team had successfully reached the trapped miners.</code><br>"
                    "② <code>This alone demonstrates that the television business is not an easy world to survive in, a fact underlined by statistics that show that out of eighty European television networks no less than 50% took a loss in 1989.</code>（联动 Unit 4 热身！）"
                ),
                "句①是经典分隔型同位语从句（<code>Word</code> 与 <code>that</code> 被 <code>came from the front line</code> 隔开）；句②演示如何用“冒号法”完美拆开同位语与多层 <code>that</code> 嵌套。",
                [
                    "<strong>句①拆解</strong>：主语 <code>Word</code> 在此不加冠词也不加 s，专指“消息”（<code>Word came that...</code> 是超级高频分隔型同位语句型！）。按方法④直接顺译，把 <code>came from the front line</code> 变成无主句开头“前线传来消息说”或“从前线传来消息：”。",
                    "<strong>句①满分译文</strong>：<strong>前线传来消息，救援队已成功抵达被困矿工所在地。</strong>",
                    "<strong>句②拆解</strong>：前半句是宾语从句，后半句 <code>a fact underlined by statistics...</code> 是对整件事的同位语补充，再接两层 <code>that</code> 从句。按方法③用句号切开、再加冒号引出具体数字！",
                    "<strong>句②满分译文</strong>：<strong>仅仅这一点就足以证明，要在电视行业里生存下来并非易事。统计数字尤其说明了这一事实：在 80 个欧洲电视网中，1989 年出现亏损的不下 50%。</strong>",
                ],
                "回顾 Unit 1 热身句 <code>the charge made by some of his critics that, while he was a good observer, he had no power of reasoning</code>——同样是 <code>charge</code> 被过去分词隔开的分隔型同位语从句！方法③/①顺译成“某些人指责他说，尽管……但却……”瞬间迎刃而解！",
                tag="同位语四法·综合实战",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    "<strong>别把 <code>Word came that...</code> 译成“单词来了”</strong>：无冠词单数 <code>Word</code> 作主语接 <code>came / reached us / got around that...</code>，固定意为<strong>传来消息说……</strong>！",
                    "<strong>避免 25 字以上“……的事实”大长定语</strong>：英译汉大题遇到长同位语从句，千万别硬前置，一定要用“<strong>这一事实：……</strong>”或“<strong>……，即……</strong>”向后顺译！",
                    "<strong>熟记同位语从句四法名称</strong>：① 顺译类宾语从句 ② 译定语或独成一句 ③ 用“即/冒号/破折号” ④ 改无主句或其他结构。",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>同位语从句不缺件，解释抽象名词义；短作定语长冒号，动名合体顺宾译，遇上分隔无主句，<code>Word came</code> 传来好消息！</strong>"),
            ),
        ),
        section(
            "et-ch7-s3",
            "第三讲：名词性从句嵌套拆译 + 汉译英《丝绸之路》强调句实战",
            "长句实战",
            intuition(
                "把名词性从句与汉译英高频文化题打通：怎么用 <code>It is... that...</code> 写出考官眼前一亮的满分句？",
                [
                    "英译汉中，名词性从句经常“套娃”出现——比如一个形式主语 <code>it</code> 里套着 <code>what</code> 宾语从句，再挂着一个同位语从句。只要沿着“先剥 <code>it</code> 壳 → 再顺 <code>what</code> 链 → 冒号拆同位语”的路线，再长的套娃也能一刀解开。",
                    "而在期末第 58 题（汉译英 20 分）里，教材 Unit 12 思考与练习精选的<strong>2013.12 六级真题《丝绸之路》（<code>eng-ce8</code>）</strong>更是绝佳范本：其中一句“<strong>正是通过丝绸之路，中国的造纸术、火药、指南针、印刷术这四大发明才被引介到世界各地</strong>”，完美演示了如何用 <code>It was through... that...</code> 强调句型 + 破折号同位语惊艳阅卷老师！",
                ],
            ),
            principle(
                "《丝绸之路》（<code>eng-ce8</code>）高分英文句型与文化专词全清单",
                [
                    table(
                        ["中文考场高频表达", "普通平庸译法", "六级/期末满分升格表达"],
                        [
                            [
                                "闻名于世的丝绸之路是一系列连接东西方的路线。",
                                "The famous Silk Road is many roads connecting East and West.",
                                "<code>The world-famous Silk Road is <strong>a network of routes linking</strong> the East and the West.</code>",
                            ],
                            [
                                "丝绸之路延伸 6000 多公里，得名于古代中国的丝绸贸易。",
                                "It is over 6,000 km long and got its name from...",
                                "<code><strong>Stretching over 6,000 kilometers</strong>, the Silk Road got its name from the ancient Chinese silk trade.</code>（现在分词作状语！）",
                            ],
                            [
                                "正是通过丝绸之路，中国的造纸术、火药、指南针、印刷术这四大发明才被引介到世界各地。",
                                "Through the Silk Road, the Four Great Inventions were introduced...",
                                "<code><strong>It was through the Silk Road that</strong> China's Four Great Inventions—papermaking, gunpowder, the compass and printing—were introduced to the rest of the world.</code>（<strong>强调句 + 破折号同位语！</strong>）",
                            ],
                            [
                                "中国的丝绸、茶叶和瓷器也传遍全球。",
                                "Chinese silk, tea and china also went around the world.",
                                "<code>Likewise, Chinese silk, tea and <strong>porcelain</strong> spread across the globe.</code>",
                            ],
                            [
                                "物质文化的交流是双向的……满足中国市场的需要。",
                                "The exchange was two directions... satisfy Chinese market.",
                                "<code>Material and cultural exchanges were <strong>two-way</strong>: ... to <strong>meet the demands of</strong> the Chinese market.</code>",
                            ],
                        ],
                    ),
                ],
            ),
            derivation(
                "辨别“形式主语 <code>it</code> 从句” vs. “<code>It is... that...</code> 强调句”一秒鉴真法",
                [
                    "<strong>鉴真口诀：把 <code>It is/was</code> 和 <code>that</code> 一起用手盖住！</strong>",
                    "<strong>情况 A（强调句）</strong>：盖住 <code>It was</code> 和 <code>that</code> 后，剩下的词拼起来<strong>依然是一个语法完整的英语句子</strong>！例：<code>It was [through the Silk Road] that [China's Four Great Inventions were introduced...]</code> → 去掉框架后 <code>Through the Silk Road China's Four Great Inventions were introduced...</code> 完全通顺！汉译加“<strong>正是……才……</strong>”，汉译英见“正是……才……”也立刻用这个强调句！",
                    "<strong>情况 B（形式主语从句）</strong>：盖住 <code>It is</code> 和 <code>that</code> 后，句子<strong>残缺不成立</strong>！例：<code>It is true that he won.</code> → 去掉后 <code>true he won</code> 不通顺，这就是主语从句！",
                ],
            ),
            example(
                "套娃名词从句英译汉 + 《丝绸之路》文化名句汉译英实战",
                p(
                    "【英译汉】<code>It is widely acknowledged that what determines the success of a scientific theory is not merely how elegant it looks, but the fact that its predictions can withstand rigorous experiments.</code><br>"
                    "【汉译英】“正是通过丝绸之路，中国的造纸术、火药、指南针、印刷术这四大发明才被引介到世界各地。同样，中国的丝绸、茶叶和瓷器也传遍全球。”"
                ),
                "英译汉一口气拆解 4 层结构：形式主语 <code>It is widely acknowledged that</code> + <code>what</code> 主语从句 + <code>not merely... but...</code> 并列表语 + <code>the fact that</code> 同位语从句！汉译英精准拼写四大发明与瓷器 <code>porcelain</code>，套用强调句！",
                [
                    "<strong>英译汉拆解</strong>：① 外壳顺译：<code>It is widely acknowledged that</code> → 人们普遍公认；② <code>what</code> 主语从句顺译：<code>what determines the success of a scientific theory</code> → 决定一项科学理论成败的；③ <code>not merely... but...</code> 表语框架：不仅在于它看上去多么精妙（<code>how elegant it looks</code>），更在于；④ 同位语 <code>the fact that...</code> 化繁为简顺译：它的预测能否经受住严格实验的检验（<code>withstand rigorous experiments</code>）。",
                    "<strong>英译汉满分译文</strong>：<strong>人们普遍公认，决定一项科学理论成败的，不仅在于它看上去多么精妙，更在于它的预测能够经受住严格实验的检验。</strong>",
                    "<strong>汉译英核心拼写核对</strong>：造纸术＝<code>papermaking</code>、火药＝<code>gunpowder</code>、指南针＝<code>the compass</code>、印刷术＝<code>printing</code>、瓷器＝<code>porcelain</code>、同样＝<code>Likewise</code>。",
                    "<strong>汉译英满分英文</strong>：<strong><code>It was through the Silk Road that China's Four Great Inventions—papermaking, gunpowder, the compass and printing—were introduced to the rest of the world. Likewise, Chinese silk, tea and porcelain spread across the globe.</code></strong>",
                ],
                "文化类汉译英高频加分词串联：<code>Confucianism</code>（儒家思想，U1）、<code>the Doctrine of the Mean</code>（中庸思想，U1）、<code>the Silk Road</code>（丝绸之路，U2/U12）、<code>papermaking / gunpowder / the compass / printing</code>（四大发明，U12）！",
                tag="套娃拆译+文化汉译英",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    "<strong>四大发明英文拼写别掉链子</strong>：<code>compass</code> 双 s，<code>porcelain</code>（瓷器）别错拼成 <code>china</code>（虽然小写 <code>china</code> 也指瓷器，但在 <code>Chinese silk, tea and ...</code> 后面写 <code>porcelain</code> 更避免与 <code>Chinese</code> 重复！）。",
                    "<strong>强调句时态一致性</strong>：讲述古代丝绸之路历史用过去时 <code>It was... that... were introduced</code>，不要错写成 <code>It is...</code>！",
                    "<strong>英译汉套娃句勿漏掉 <code>not merely... but...</code> 递进关系</strong>：务必译出“不仅在于……，更在于……”。",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>去壳完句强调句，去壳残缺主语从；套娃剥壳三步走，先外壳、再顺 <code>what</code>、同位拆；汉译英遇“正是……才”，<code>It was... that...</code> 亮招牌！</strong>"),
            ),
        ),
    ],
}
