# -*- coding: utf-8 -*-
"""《大英阅读》精讲模块：《Into the Wild》Ch.1–4 & Ch.5–7（ch=4, 5，共 6 讲）"""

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

CHAPTERS_ITW_1: dict[int, list[dict]] = {
    # =========================================================================
    # CH 4 · Into the Wild · 第 1–4 章（启程、阿拉斯加与流浪）
    # =========================================================================
    4: [
        section(
            "eiv-ch4-s1",
            "第一讲：非虚构双线倒叙架构解析 + Ch.1–4 时间线图谱与雨课堂 18 题高频考点",
            "叙事与情节",
            intuition(
                "零基础直觉：为什么作者 Jon Krakauer 在第 2 章就把主角死在荒野的结局直接剧透了？",
                [
                    "初读《Into the Wild（荒野生存）》的同学常常一脸懵：怎么刚翻到第 1 章主角才搭顺风车进阿拉斯加，第 2 章居然就已经找到他腐烂的尸体了？第 3 章又突然跳回两年前的南达科他州粮仓打工？",
                    "这正是顶级非虚构文学大师 Jon Krakauer 精心设计的<strong>双线倒叙架构（Non-linear Flashback Structure）</strong>！他在开篇直接抛下死亡结局，立刻为全书定下沉重、不祥的<strong><code>Ominous</code>（不祥的、充满厄运预感的）</strong>基调（雨课堂 Ch.2 第 1 题原题！）。他不想让你猜“克里斯最后活下来了吗”，而是把悬念彻底扭转成更深刻的人性拷问——<strong>“一个出身优渥的名校高材生，究竟为什么要烧掉钞票、抛弃身份，一步步走向冰冷的阿拉斯加荒野？”</strong>",
                ],
            ),
            principle(
                "Ch.1–4 双线叙事地图 + 雨课堂 18 道原题全考点速查表（含唯一多选题！）",
                [
                    diagram(
                        "《Into the Wild》Ch.1–4 双线倒叙时空坐标图",
                        r"""
[现在线 · 阿拉斯加终局开篇（Ch.1–Ch.2）]
  1992年4月（春季 Spring）                 1992年9月6日（死后数月）
  Ch.1：搭 Jim Gallien 顺风车（hitchhiking） ──▶ Ch.2：6人（3拨人）在 Stampede Trail 附近
       直奔 Stampede Trail 荒野入口                 废弃 142 号巴士（Magic Bus）发现腐烂遗体
                                                    （死因：饥饿 Starvation；首对夫妇因 SOS 纸条+恶臭未入内）

               ▼ Ch.3 起时空倒回 1990–1991 年（流浪溯源线）▼

[过去线 · 离家出走与改名重塑（Ch.3–Ch.4）]
  Ch.3：南达科他州 Carthage 粮仓（grain elevator）      Ch.4：Lake Mead 附近 Detrital Wash
       化名 Alexander Supertramp；雇主 Wayne Westerberg       违章开车进干河床遇山洪熄火
       赞其最勤奋、绝不半途而废（★唯一多选 BC！）             ──▶ 弃车 + 烧掉所有纸币（觉得梭罗/托尔斯泰会骄傲）
       临别赠书《战争与和平》（War and Peace）               ──▶ 划独木舟（Canoe）沿科罗拉多河抵墨西哥（Mexico）
                                                               （深信靠极少口粮就能存活，为阿拉斯加埋下伏笔！）
""",
                        "理清“先给阿拉斯加结局，再倒叙流浪前传”的两条时间线，Ch.1–4 全部 18 道雨课堂题一眼串珠成链！",
                    ),
                    table(
                        ["章节", "雨课堂 18 道原题核心考点（100% 精准对应！）", "绝对高频易错提醒"],
                        [
                            [
                                "<strong>Ch.1</strong>（3 题）",
                                "• 到达 Stampede Trail 方式：<strong><code>hitchhiked</code>（搭顺风车）</strong><br>• 首次出场动作：<strong><code>Hitchhiking</code>（路边拦顺风车）</strong><br>• 进入荒野季节：<strong><code>Spring</code>（春季，4 月）</strong>",
                                "别被电影里的雪景骗选 Winter！他进山是 <strong>Spring（春季）</strong>，只是阿拉斯加四月积雪仍厚！",
                            ],
                            [
                                "<strong>Ch.2</strong>（6 题）",
                                "• 开篇宣布死讯营造基调：<strong><code>Ominous</code>（不祥的）</strong><br>• 巴士为何在荒野：<strong>建筑工人宿舍，后留作猎人庇护所</strong>（shelter for construction workers → hunters）<br>• 1992.9.6 六人发现巴士为何令人惊讶：<strong><code>All of the answers</code></strong>（难到达＋两周半没人去过＋6人分属3拨）<br>• 首对夫妇不敢进车<strong>不是</strong>原因：<strong><code>animals scavenging around</code></strong>（实际原因是 S.O.S. 纸条 + 恶臭 foul odor！）<br>• 死因：<strong><code>Starvation</code>（饥饿）</strong>；所住交通工具：<strong><code>A bus</code></strong>",
                                "盯紧 <strong>NOT</strong> 题（Ch.2 #4）：没有食腐动物在周围徘徊！死因在 Ch.2 选 <strong>Starvation</strong>（Ch.18 Krakauer 推论才考野生马铃薯种子霉菌！）",
                            ],
                            [
                                "<strong>Ch.3</strong>（5 题）",
                                "• 改名：<strong><code>Alexander Supertramp</code></strong><br>• 在南达科他州 Carthage 工作：<strong><code>working in a grain elevator</code>（粮仓）</strong><br>• 临别赠雇主礼物：<strong><code>A copy of War and Peace</code>（《战争与和平》）</strong><br>• <strong>★ 全题库唯一多选题（Ch.3 #4）</strong>：雇主评价他为 <strong>B（最勤奋工人之一）+ C（绝不半途而废）</strong>！<br>• 为何喜欢 Carthage：<strong><code>Life was simple</code>（生活简朴纯粹）</strong>",
                                "<strong>警报！</strong>Ch.3 第 4 题是全 95 道雨课堂原题里<strong>唯一一道多选题（答案 BC）</strong>，考场遇到务必双选！",
                            ],
                            [
                                "<strong>Ch.4</strong>（4 题）",
                                "• 觉得梭罗与托尔斯泰会引以为傲之举：<strong><code>Burned all his paper currency</code>（烧光所有纸币）</strong><br>• 到科罗拉多河后如何去墨西哥：<strong><code>Canoe</code>（划独木舟）</strong><br>• 独木舟终点：<strong><code>Mexico</code>（墨西哥）</strong><br>• 此行对后续阿拉斯加探险的影响：<strong><code>Alex was convinced that he could survive on meager rations of food.</code>（深信靠极少口粮也能存活！）</strong>",
                                "Ch.4 #1 别误选“弃车”！让他自豪觉得梭罗和托尔斯泰会点赞的是<strong>烧光纸币</strong>（反物质主义仪式）！",
                            ],
                        ],
                    ),
                ],
            ),
            derivation(
                "ITW Facts Check（20 分雨课堂原题）“零失误三步刷题法”",
                [
                    "<strong>Step 1（按章节画“人—地—物—事”四象限锚点）</strong>：比如 Ch.3 永远绑定四个关键词：<code>Wayne Westerberg</code> + <code>Carthage grain elevator</code> + <code>War and Peace</code> + <code>hardest working & never quit (BC)</code>！",
                    "<strong>Step 2（严防 Ch.2 vs. Ch.18 死因提问错位）</strong>：Ch.2 #5 问 <code>How does Christopher McCandless die in the wild?</code>（选项含 Starvation / Food poisoning / Suicide / Hypothermia）——法医报告与 Ch.2 答案锁定 <strong>A. Starvation（饥饿）</strong>；而 Ch.18 #2 专门问 <code>What does Krakauer think actually killed Chris?</code>（作者本人的深入推论），才选 <strong>A. The mold on wild potato seeds</strong>！",
                    "<strong>Step 3（把“唯一多选 BC”刻进肌肉记忆）</strong>：看到 <code>McCandless's employer in Carthage characterized McCandless as</code>，立刻停顿选全 <strong>B（one of the hardest working people he hired）</strong> 和 <strong>C（one who never quit in the middle of something）</strong>！",
                ],
            ),
            example(
                "Ch.1–4 最高危两道雨课堂原题精析（Ch.2 #4 & Ch.3 #4 唯一多选）",
                p(
                    "【Ch.2 #4】Which of the following is NOT a reason why the couple that first came upon the bus in Into the Wild did not want to look inside?<br>"
                    "A. They found McCandless's S.O.S. note.<br>"
                    "B. They could smell a foul odor coming from the bus.<br>"
                    "C. There were animals scavenging around the site.<br>"
                    "D. None of the answers are correct.<br><br>"
                    "【Ch.3 #4（全书唯一多选题！）】McCandless's employer in Carthage characterized McCandless as ______.<br>"
                    "A. one of the laziest people he hired<br>"
                    "B. one of the hardest working people he hired<br>"
                    "C. one who never quit in the middle of something<br>"
                    "D. one who slept in late and complained while he worked"
                ),
                "第一题盯死 <code>NOT</code> 并回忆发现尸体的现场细节（纸条+恶臭）；第二题切记是全 95 题唯一多选，不要只勾 B 忘了 C！",
                [
                    "<strong>Ch.2 #4 选【C】</strong>：那对最先到达巴士的阿拉斯加夫妇（Ken Thompson 之前到达的另一组猎人/夫妇）先是在车门看到了触目惊心的 <strong>S.O.S. 求救纸条</strong>（A 项为真），接着闻到了从巴士里飘出的浓烈腐败<strong>恶臭（foul odor）</strong>（B 项为真），瞬间猜到车里有人死了而不敢往里看！现场并没有食腐动物围着转，因此“不是原因”的选 <strong>C</strong>！",
                    "<strong>Ch.3 #4 选【BC】</strong>：Carthage 粮仓老板 Wayne Westerberg 对 Alex 的职业道德赞不绝口——原文明确提到两点：① 他雇过最勤奋努力的员工之一（<strong>B</strong>）；② 只要接了活，哪怕又脏又累也绝不半途而废（<strong>C</strong>）。A（最懒）和 D（睡懒觉爱抱怨）正好相反，故必须全选 <strong>BC</strong>！",
                ],
                "连锁加分：Ch.3 #4 的两个正确选项（<code>hardest working</code> + <code>never quit in the middle of a task</code>）直接就是你写 Ch.3 英文简答 60 词范文的黄金核心句！",
                tag="雨课堂原题·唯一多选",
            ),
            warn(
                "Ch.1–4 雨课堂高频 3 大易错坑",
                [
                    "<strong>坑①：进山季节选成 Winter</strong>——Chris 是在 1992 年 4 月底（<strong>Spring</strong>）走进 Stampede Trail 的！",
                    "<strong>坑②：赠书与皮带混章</strong>——Ch.3 临别送给 Wayne Westerberg 的是<strong>《战争与和平》（War and Peace）</strong>；制作皮带是 Ch.6 在 Ronald Franz 家里做的！",
                    "<strong>坑③：烧钱（Ch.4）与弃车混选</strong>——让他觉得梭罗（Thoreau）和托尔斯泰（Tolstoy）都会感到骄傲的是<strong>烧掉所有纸币（Burned all his paper currency）</strong>！",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>一章春搭加利恩，二章不祥饿死车，SOS 恶臭无野兽；三章迦太基粮仓，战和赠主选 BC；四章烧钱傲梭托，独木舟下墨西哥，少粮生存埋伏笔！</strong>"),
            ),
        ),
        section(
            "eiv-ch4-s2",
            "第二讲：《Into the Wild》英译中必背第 1–3 段逐句语法解剖与采分精译",
            "英译中1–3",
            intuition(
                "零基础保分必杀：期末英译中（15 分）100% 从这 10 段原文里抽 3 段！",
                [
                    "《大英阅读》期末考试里，性价比最高、最可控的 15 分，就是<strong>英译中（ITW 10 选 3，每段 5 分）</strong>！10 段原文范围完全公开，只要把每一段的<strong>生词词义、长句主干、插入语与倒装结构</strong>全部解剖透彻，在考场上就能稳稳写出 4.5–5 分/段的完美译文，直接拉开 10 分差距！",
                    "本讲一次性吃透前 3 段：<strong>第 1 段（加利恩的怀疑与无情荒野）</strong>、<strong>第 2 段（大学毕业与逃离窒息的物质世界）</strong>、<strong>第 3 段（西行改名亚历山大超级流浪汉）</strong>！",
                ],
            ),
            principle(
                "必背第 1–3 段核心难点词句与语法采分点总表",
                [
                    table(
                        ["段落主题", "高危难词 / 句法机关", "语法拆解与易错坑", "官方满分采分译法"],
                        [
                            [
                                "<strong>第 1 段：荒野与幻想</strong>（<code>e4-trans-1</code>）",
                                "• <code>crackpots from the lower forty-eight</code><br>• <code>live out ill-considered Jack London fantasies</code><br>• <code>a magnet for dreamers and misfits</code><br>• <code>unsullied enormity of the Last Frontier</code><br>• <code>The bush is an unforgiving place, however, that...</code>",
                                "• <code>lower forty-eight</code>＝美国本土南边 48 州（除阿拉斯加和夏威夷）<br>• <code>however</code> 插入转折，引出全段点睛之笔<br>• <code>that</code> 引导定语从句被 <code>however</code> 分隔，修饰 <code>place</code>",
                                "• <strong>从南边 48 州来的狂热分子</strong><br>• <strong>体验不切实际的杰克·伦敦式幻想生活</strong><br>• <strong>对梦想者、与社会格格不入者有着巨大的吸引力</strong><br>• <strong>未被开垦的广袤边疆之地</strong><br>• <strong>但事实上这片荒野是无情之地，它才不在乎人们的希望或是憧憬之类的东西</strong>",
                            ],
                            [
                                "<strong>第 2 段：毕业与自由</strong>（<code>e4-trans-2</code>）",
                                "• <code>an odyssey in the fullest sense of the word</code><br>• <code>, as he saw it,</code>（<strong>插入语！</strong>）<br>• <code>absurd and onerous duty</code><br>• <code>unencumbered, emancipated from the stifling world</code><br>• <strong>三个 <code>a world</code> 排比同位语</strong><br>• <code>raw throb of existence</code>",
                                "• <code>as he saw it</code> 破折号插入译“用他的话来说 / 在他看来”<br>• 三个 <code>a world</code> 全部回指同一个“父母与同辈的令人窒息的世界”，绝不能译成三个不同的世界！",
                                "• <strong>从任何意义上来说，这次旅行都可说是一次冒险之旅，一场改变一切的史诗之旅</strong><br>• <strong>履行一项荒谬而艰巨的任务</strong><br>• <strong>不再受束缚，可以从……令人窒息的世界中解脱</strong><br>• <strong>原始悸动的存在</strong>",
                            ],
                            [
                                "<strong>第 3 段：西行改名</strong>（<code>e4-trans-3</code>）",
                                "• <code>Driving west out of Atlanta</code><br>• <code>, one in which he would be free to wallow in unfiltered experience</code><br>• <code>complete severance from</code><br>• <strong><code>No longer would he answer to...</code>（否定前置部分倒装！）</strong>",
                                "• <code>one</code> 同位回指前面 <code>an utterly new life</code><br>• <code>No longer</code> 放句首引发助动词 <code>would</code> 提前倒装；<code>answer to + 人名</code>＝应答/回应某个名字（绝不是“回答问题”！）",
                                "• <strong>在向西驶离亚特兰大时</strong><br>• <strong>一种让自己能够自由自在沉浸在原汁原味的本真体验的生活</strong><br>• <strong>和以前的生活完全一刀两断</strong><br>• <strong>他将不再答应克里斯·麦坎德利斯这个名字；现在，他是“亚历山大超级流浪汉”，是自己命运的主人</strong>",
                            ],
                        ],
                    ),
                ],
            ),
            diagram(
                "第 2 段“三层 a world 同位语” & 第 3 段“No longer 部分倒装”结构解剖",
                r"""
[第 2 段末句：三个 a world 叠层放大同一个压抑世界]
  emancipated from [① the stifling world of his parents and peers],
                   [② a world of abstraction and security and material excess],
                   [③ a world in which he felt grievously cut off from the raw throb of existence].
  汉译技巧：破折号顺承！“从父母和同辈那个令人窒息的世界中解脱——那个抽象的、安全的、物质过度的世界，
            让他感到自己和原始悸动的存在完全断绝的世界。”

[第 3 段末句：No longer 否定副词前置倒装]
  No longer   would   he   answer to   Chris McCandless;
  └─否定前置──┴─助动词─┴─主语─┴── 应答(名字) ──┘
  还原正常序：He would no longer answer to Chris McCandless.
  汉译顺译：  他将不再答应克里斯·麦坎德利斯这个名字；
""",
                "记住这 3 个黄金机关：段 1 的 a magnet for + however 分隔定语；段 2 的 as he saw it 插入语 + 三个 a world；段 3 的 one in which + No longer 倒装！",
            ),
            derivation(
                "必背第 1–3 段完整原文与官方参考译文对照精读",
                [
                    "<strong>【第 1 段原文】</strong><code>Gallien wondered whether he'd picked up one of those crackpots from the lower forty-eight who come north to live out ill-considered Jack London fantasies. Alaska has long been a magnet for dreamers and misfits, people who think the unsullied enormity of the Last Frontier will patch all the holes in their lives. The bush is an unforgiving place, however, that cares nothing for hope or longing.</code><br><strong>【官方满分译文】</strong>加利恩怀疑自己捎上的这人，跟那些从南边 48 州来的狂热分子一样，到北方来体验不切实际的杰克·伦敦式幻想生活。阿拉斯加向来都对梦想者、与社会格格不入者有着巨大的吸引力，那些人总认为这块未被开垦的广袤边疆之地能够弥补他们生命中所有的缺憾。但事实上这片荒野是无情之地，它才不在乎人们的希望或是憧憬之类的东西。",
                    "<strong>【第 2 段原文】</strong><code>The trip was to be an odyssey in the fullest sense of the word, an epic journey that would change everything. He had spent the previous four years, as he saw it, preparing to fulfill an absurd and onerous duty: to graduate from college. At long last he was unencumbered, emancipated from the stifling world of his parents and peers, a world of abstraction and security and material excess, a world in which he felt grievously cut off from the raw throb of existence.</code><br><strong>【官方满分译文】</strong>从任何意义上来说，这次旅行都可说是一次冒险之旅，一场改变一切的史诗之旅。他觉得自己之前已经花了四年时间——用他的话来说——履行一项荒谬而艰巨的任务：完成大学学业。终于，他不再受束缚，可以从父母和同辈那个令人窒息的世界中解脱——那个抽象的、安全的、物质过度的世界，让他感到自己和原始悸动的存在完全断绝的世界。",
                    "<strong>【第 3 段原文】</strong><code>Driving west out of Atlanta, he intended to invent an utterly new life for himself, one in which he would be free to wallow in unfiltered experience. To symbolize the complete severance from his previous life, he even adopted a new name. No longer would he answer to Chris McCandless; he was now Alexander Supertramp, master of his own destiny.</code><br><strong>【官方满分译文】</strong>在向西驶离亚特兰大时，他决心为自己创造一种全新的生活，一种让自己能够自由自在沉浸在原汁原味的本真体验的生活。为了表示和以前的生活完全一刀两断，他甚至取了个新名字。他将不再答应克里斯·麦坎德利斯这个名字；现在，他是“亚历山大超级流浪汉”，是自己命运的主人。",
                ],
                ordered=False,
            ),
            example(
                "第 1–3 段最易扣分病句急诊室（反面教材 → 满分润色）",
                p(
                    "请诊断并改写下面两句最常见的考场病句译文：<br>"
                    "① 原句：<code>The bush is an unforgiving place, however, that cares nothing for hope or longing.</code><br>"
                    "病句：“灌木丛是一个不原谅的地方，然而，那不在乎希望或长。”<br><br>"
                    "② 原句：<code>No longer would he answer to Chris McCandless; he was now Alexander Supertramp, master of his own destiny.</code><br>"
                    "病句：“不再他会回答克里斯·麦坎德利斯；他现在是亚历山大超级流浪汉，自己命运的硕士。”"
                ),
                "每一处错译都是踩了熟词僻义坑：<code>bush</code>（阿拉斯加荒野，非灌木丛）、<code>longing</code>（名词憧憬，非“长”）、<code>answer to</code>（答应某名字，非回答）、<code>master</code>（主人/主宰，非硕士）！",
                [
                    "<strong>① 急诊改造</strong>：<code>The bush</code> 在阿拉斯加和澳大利亚语境中专指<strong>荒野 / 莽原</strong>；<code>unforgiving</code> 意为<strong>无情的、毫不留情的</strong>；<code>however</code> 前置为“但事实上”；<code>longing</code> 作名词意为<strong>憧憬 / 渴望</strong>；分隔定语从句顺译拆句 → <strong>但事实上这片荒野是无情之地，它才不在乎人们的希望或是憧憬之类的东西。</strong>",
                    "<strong>② 急诊改造</strong>：<code>No longer would he...</code> 还原倒装译“他将不再……”；<code>answer to + 名字</code> 意为“答应（别人叫的）……这个名字 / 沿用……名字”；<code>master of his own destiny</code> 译“自己命运的主人” → <strong>他将不再答应克里斯·麦坎德利斯这个名字；现在，他是“亚历山大超级流浪汉”，是自己命运的主人。</strong>",
                ],
                "顺手把第 1–3 段另外 4 个生僻高危词背死：<code>misfits</code>（与社会格格不入者）、<code>patch all the holes</code>（弥补所有缺憾）、<code>wallow in unfiltered experience</code>（沉浸在原汁原味的本真体验中）、<code>severance</code>（决裂/一刀两断）！",
                tag="英译中·病句急诊",
            ),
            warn(
                "第 1–3 段考场必防 4 大熟词僻义雷",
                [
                    "<strong><code>the lower forty-eight</code></strong>：不是“低矮的 48”，指美国本土南方的 48 个州！",
                    "<strong><code>the bush</code></strong>：不是“灌木丛”，指阿拉斯加<strong>荒野</strong>！",
                    "<strong><code>unfiltered experience</code></strong>：<code>filter</code>＝过滤，<code>unfiltered</code> 意为“未经滤镜粉饰的 → <strong>原汁原味的本真体验</strong>”！",
                    "<strong><code>answer to [name]</code></strong>：不是“向某人负责/回答某人”，意为<strong>答应……这个名字</strong>！",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>一译荒野磁吸梦，无情莽原莫念愿；二译毕业脱窒息，插入三界断悸动；三译西行一刀断，<code>No longer</code> 倒装不答旧名，自命主人超流浪！</strong>"),
            ),
        ),
        section(
            "eiv-ch4-s3",
            "第三讲：英文简答（7分）拿满分公式——Ch.4 官方范文拆解 + Ch.3 Wayne Westerberg 默写训练",
            "英文简答",
            intuition(
                "零基础保分必杀：7 分英文简答考什么？怎么用最简单的初中/四级句型稳拿 7 分满分？",
                [
                    "很多同学一听“英文写 60 词以上简答”就腿软，其实这 7 分是全卷最送分的题！考纲已经把格式和范围明明白白告诉你了：<br>① <strong>第 1 步（Match 连线 · 2 分）</strong>：从 <strong>Chapters 3、5、6、7</strong> 中给出 4 组打乱顺序的“人物 — 地点 — 事件”，在答题纸上填对应编号（例如 <code>1 — B — IV</code>）；<br>② <strong>第 2 步（Details 细节 · 5 分）</strong>：从这 4 组里<strong>任选一组</strong>，用<strong>不少于 60 个英文单词</strong>陈述客观事实（what happened / fact）！",
                    "阅卷老师根本不要求你写雅思 8 分的华丽辞藻，只看三件事：<strong>① 事实准确（起因 → 经过 → 结果完整）；② 语法通顺无低级时态错（全篇统一用一般过去时！）；③ 词数稳超 60 词（推荐写 68–80 词安全区！）</strong>！",
                ],
            ),
            principle(
                "官方示例（Ch.4 Detrital Wash）& 必考 Ch.3（Wayne Westerberg）精准配对与结构拆解",
                [
                    table(
                        ["章节", "人物（Person）", "地点（Location）", "核心事件（Event）", "特别防混提示"],
                        [
                            [
                                "<strong>Ch.4（官方示例母题）</strong>",
                                "<strong>Chris McCandless</strong>",
                                "<strong>Detrital Wash (Lake Mead)</strong>",
                                "<strong>abandoned car and burned his cash</strong>",
                                "官方范文用来演示标准写法，期末实考重点在 <strong>Ch.3 / 5 / 6 / 7</strong> 四组！",
                            ],
                            [
                                "<strong>Ch.3（必考四组之一！）</strong>",
                                "<strong>Wayne Westerberg</strong>",
                                "<strong>Carthage · grain elevator</strong>",
                                "<strong>hired Alex and praised his work ethic</strong>",
                                "<strong>超级易混警报！</strong>Ch.3 与 Ch.7 都在 <strong>Carthage</strong>：Ch.3 是初次粮仓打工+赠《战争与和平》；Ch.7 是北上阿拉斯加前重返弹琴告别！",
                            ],
                        ],
                    ),
                ],
            ),
            diagram(
                "英文简答 60+ 词“四步黄金事实链”写作模板（人人能默写！）",
                r"""
  [句1 · 时空定位（约 12–15 词）]   Where & Who：交代地点、人物与核心事件起点
  [句2 · 起因/工作情境（约 15–18 词）] Background/Cause：发生了什么困难或环境特点
  [句3 · 核心经过/态度（约 18–22 词）] Core Fact/Reaction：Alex 的具体表现 + 对方的评价/反应
  [句4 · 结局收尾（约 15–20 词）]    Outcome：临别赠礼、离开或下一步去向
  ──────────────────────────────────────────────────────────────────────────────
  合计：65–75 词（稳超 60 词红线！） · 全篇统一一般过去时 · 零废话全事实！
""",
                "记死写作铁律：英文简答只写客观事实（what happened），不要在这里发议论写感悟（议论留给 8 分中文话题讨论）！",
            ),
            derivation(
                "官方示范范文（Ch.4）与 Ch.3 满分范文逐句拆解背诵",
                [
                    "<strong>【官方示范 · Ch.4 Detrital Wash（76 词）】</strong><br>① <code>When Alex arrived at Detrital Wash shortly after his wandering, he ignored posted warnings and drove off-road to pitch his tent there.</code>（起因：忽略警示牌开车进干河床扎营）<br>② <code>A sudden flash flood got the engine of his car wet.</code>（突发意外：山洪浸湿发动机）<br>③ <code>Alex tried to start the car soon thereafter, but ended up draining the battery.</code>（尝试失败：耗光电瓶）<br>④ <code>Afraid of troublesome questions from park rangers, he abandoned his car and burned all his cash. Then he resumed his odyssey on foot.</code>（结局：怕公园管理员盘问，弃车烧钱徒步继续旅程）",
                    "<strong>【必背满分范文 · Ch.3 Wayne Westerberg（67 词，<code>e4-short-1</code>）】</strong><br>① <code>In Carthage, South Dakota, Wayne Westerberg gave Alex a job at his grain elevator.</code>（时空+雇佣）<br>② <code>The work was dirty and physically demanding, but Alex did not stop in the middle of a task.</code>（工作艰苦+绝不半途而废，呼应雨课堂多选 C！）<br>③ <code>Westerberg considered him one of the hardest workers he had ever hired.</code>（雇主高度评价，呼应雨课堂多选 B！）<br>④ <code>Alex liked the simplicity of life in the town. Before leaving, he gave Westerberg a copy of War and Peace.</code>（喜欢小镇简朴+临别赠书《战争与和平》，呼应雨课堂 Ch.3 #3 & #5！）",
                ],
                ordered=False,
            ),
            example(
                "Ch.3 英文简答全流程考场实作演练（连线 + 默写 + 自检）",
                p(
                    "【考题】人物：<code>Wayne Westerberg</code>。请写出完整配对（Location + Event），并写出不少于 60 词的英文事实细节。"
                ),
                "直接调用 Ch.3 雨课堂 4 个高频事实拼装成 5 个短小精悍的过去时句子——既零语法错误，又天然覆盖全部得分事实点！",
                [
                    "<strong>Step 1 精准配对（2 分）</strong>：<code>Wayne Westerberg — Carthage · grain elevator — hired Alex and praised his work ethic</code>",
                    "<strong>Step 2 写出 5 句事实链（5 分，共 67 词）</strong>：<br><code>In Carthage, South Dakota, Wayne Westerberg gave Alex a job at his grain elevator. The work was dirty and physically demanding, but Alex did not stop in the middle of a task. Westerberg considered him one of the hardest workers he had ever hired. Alex liked the simplicity of life in the town. Before leaving, he gave Westerberg a copy of War and Peace.</code>",
                    "<strong>Step 3 考场 15 秒自检三项</strong>：① 词数统计：67 词 ≥ 60 词（安全！）；② 时态核查：<code>gave / was / did not stop / considered / had ever hired / liked / gave</code> 全部严格一般过去时/过去完成时，零时态混杂；③ 专有名词大写与拼写：<code>Carthage</code>、<code>South Dakota</code>、<code>Wayne Westerberg</code>、<code>War and Peace</code>（书名号或斜体/大写无误）！",
                ],
                "备选万能替换词：若考场忘写 <code>physically demanding</code>（耗体力的），可用简单正确的 <code>hard and tiring</code> 替代；忘写 <code>simplicity</code> 可写 <code>simple life</code>——<strong>宁用简单正确词，绝不乱拼生僻词扣分！</strong>",
                tag="7分简答·满分示范",
            ),
            warn(
                "英文简答 4 大低级扣分禁区",
                [
                    "<strong>禁区一：词数凑不够 60 词！</strong> 务必在草稿纸或行末默数词数，写到 68–75 词最稳妥，58 词会被直接降档！",
                    "<strong>禁区二：写着写着突然切回一般现在时</strong>（一会儿 <code>gave</code>，一会儿 <code>likes</code>）！叙述小说已发生情节，<strong>通篇死守一般过去时</strong>！",
                    "<strong>禁区三：把 Ch.3 与 Ch.7 两个 Carthage 连线连反！</strong> 看见 <code>Wayne Westerberg</code> 必须连 <code>Carthage · grain elevator — hired Alex and praised his work ethic</code>；看见 <code>Alex on his final evening in town</code> 才连 <code>Carthage · farewell before Alaska — surprised his friends by playing the piano</code>！",
                    "<strong>禁区四：在英文简答里空发议论</strong>（如大谈“我认为他很勇敢”），本题明确要求写 <strong>facts / what happened</strong>！",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>简答七分极好拿，配对二分防两迦；三章韦恩粮仓雇，脏累不弃最勤奋，简朴临别赠战和；过去时态写四步，七十词数稳满分！</strong>"),
            ),
        ),
    ],

    # =========================================================================
    # CH 5 · Into the Wild · 第 5–7 章（布海德城、弗朗兹与迦太基）
    # =========================================================================
    5: [
        section(
            "eiv-ch5-s1",
            "第一讲：Ch.5–7 人物关系网与 30 道雨课堂原题全考点扫描（超级高分密集区！）",
            "高分密集",
            intuition(
                "为什么 Ch.5–7 是全书含金量最高的一块“超级富矿”？",
                [
                    "算一笔账你就吓一跳：全书 95 道雨课堂原题里，<strong>Ch.5（12 题）+ Ch.6（12 题）+ Ch.7（6 题）一共独占了整整 30 题（接近全书三分之一！）</strong>；全书 10 段必背英译中里，<strong>第 4、5、6、7 四段全出自这三章</strong>；全书 4 组英文简答配对里，<strong>Ch.5、Ch.6、Ch.7 一口气占了整整 3 组</strong>！",
                    "而且从人物塑造来看，这三章正是解开克里斯内心矛盾的钥匙——他在这三章里先后遇到四批极温暖的人（麦当劳副经理 George Dreeszen、流浪汉伴侣 Jan Burres & Bob、81 岁丧子老人 Ronald Franz、Carthage 老朋友），既能真诚打成一片，又在情感即将变深时迅速抽身逃离！吃透这三章，期末直接多拿 20+ 分！",
                ],
            ),
            principle(
                "Ch.5–7 人物地点事件图谱 + 30 道雨课堂原题核心考点全扫描",
                [
                    diagram(
                        "Ch.5–7 克里斯北上阿拉斯加前的最后三站（人物与关系地图）",
                        r"""
[Ch.5 · Bullhead City（亚利桑那州布海德城 · 停留约 2 个月）]
  ├─ 最初住处：睡沙漠里（in the desert） → 麦当劳用真名打工，副经理 George Dreeszen 赞其可靠（dependable）
  ├─ 房东 Charlie：称他心结很重（a lot of complexes），爱读 Jack London
  ├─ 精神偶像：最爱 Jack London（《野性的呼唤》《白牙》《北方的奥德赛》，不含《哈克贝利·费恩》！）
  │            也喜 Dickens / H. G. Wells，但不喜欢 T. S. Eliot
  └─ Slabs 营地：结识 Jan Burres & Bob；婉拒 17 岁女孩 Tracy 示好；离开 Slabs 只收了 Jan 几把刀（some knives）

[Ch.6 · Salton City & Anza-Borrego 沙漠（加州索尔顿城）]
  ├─ 扎营于 Anza-Borrego 沙漠公园；Oh-My-God 温泉像“末日后的美国（post-apocalypse America）”
  ├─ 返回冲积扇（bajada）途中偶遇 81 岁老人 Ronald Franz（妻儿被醉驾撞死，曾资助 14 名冲绳儿童）
  ├─ Franz 教做皮带（刻满流浪轨迹）；为筹阿拉斯加路费去 San Diego 找工作
  ├─ Franz 提出收养他为孙子（grandson）→ Alex 深感不安（uncomfortable）而回避
  └─ 来信劝 Franz 放弃财产活出极致；Franz 得知死讯后：放弃信仰 + 退出教会 + 成为无神论者（All of the Above！）

[Ch.7 · 重返 Carthage（南达科他州迦太基 · 临行告别）]
  ├─ 靠书信和明信片（Letters and postcards）与 Jan/Bob 联系；心中父母除了 conservative 外几乎全占（irrational/oppressive/hypocritical）
  ├─ 极具音乐天赋（钢琴、唱歌、电子琴），唯独不擅长跳舞（dancing）！
  └─ 临行最后一晚弹钢琴（piano playing）惊艳众人，离开 Carthage 时深感伤感（sad）！
""",
                        "一口气背下这张三站地图，Ch.5–7 全部 30 道雨课堂原题 100% 囊括无遗！",
                    ),
                    table(
                        ["章节", "最易踩坑的“EXCEPT 选非题 / 细节冷门题”专项排雷", "铁板正确答案"],
                        [
                            [
                                "<strong>Ch.5</strong>（5 道 EXCEPT 选非雷！）",
                                "• #6 喜爱作家 <strong>except</strong>：Dickens / H.G. Wells / Jack London / <strong>T.S. Eliot</strong><br>• #7 触发梦想的杰克·伦敦作品 <strong>except</strong>：Call of the Wild / White Fang / Odyssey of the North / <strong>The Adventures of Huckleberry Finn</strong>（那是马克·吐温的！）<br>• #8 与人聊天话题 <strong>except</strong>：books / Alaskan odyssey / nature / <strong>his family</strong>（绝口不提家人！）<br>• #9 阿拉斯加准备 <strong>except</strong>：健身操 / 学野外求生 / 攒钱 / <strong>taking all that Burres offered</strong>（他拒绝了 Jan 给的大部分御寒物资！）<br>• #11 对 Jan 做的事 <strong>except</strong>：逗她 / 争论 / 惹生气 / <strong>helping her with housework</strong>（没帮做家务！）<br>• #12 离开 Slabs 唯一收下 Jan 的礼物：<strong><code>some knives</code></strong>（几把刀，不要误选长内衣或钱！）",
                                "• #6：<strong>T.S. Eliot</strong><br>• #7：<strong>Huckleberry Finn</strong><br>• #8：<strong>his family</strong><br>• #9：<strong>taking all that Burres offered</strong><br>• #11：<strong>helping her with housework</strong><br>• #12：<strong>some knives</strong>",
                            ],
                            [
                                "<strong>Ch.6</strong>（数字与冷门细节雷！）",
                                "• #4 Franz 给 <code>Outside</code> 杂志写信目的：<strong>想要一期登载克里斯故事的杂志（a copy of the magazine）</strong><br>• #5 收留 Alex 原因：<strong>让他想起已故的儿子（reminds him of his own son, who is dead）</strong><br>• #8 相遇地点：<strong>回冲积扇营地路上（going back to the bajada）</strong><br>• #10 Franz 曾照顾的冲绳儿童总数：<strong><code>14</code></strong>（数字题！）<br>• #12 得知克里斯死讯后的反应：放弃主 + 退出教会 + 变无神论者 → <strong><code>All of the Above</code></strong>",
                                "• #4：<strong>a copy of the magazine</strong><br>• #5：<strong>reminds of dead son</strong><br>• #8：<strong>bajada</strong><br>• #10：<strong>14</strong><br>• #12：<strong>All of the Above</strong>",
                            ],
                            [
                                "<strong>Ch.7</strong>（反直觉高危题！）",
                                "• #3 在 Alex 心中父母近乎一切，<strong>all but ______</strong>（除了……以外）：选项 irrational / oppressive / hypocritical / <strong>conservative</strong><br>• #4 离开 Carthage 的心情：<strong><code>sad</code>（伤感！）</strong>（别凭直觉选 excited！）<br>• #5 TRUE 题：<strong><code>Alex was sexual innocent as a monk.</code></strong>（像僧侣般纯洁禁欲）<br>• #6 音乐才华 <strong>except</strong>：piano / singing / electric organ / <strong><code>dancing</code>（不会跳舞！）</strong>",
                                "• #3：<strong>conservative</strong><br>• #4：<strong>sad</strong><br>• #5：<strong>innocent as a monk</strong><br>• #6：<strong>dancing</strong>",
                            ],
                        ],
                    ),
                ],
            ),
            derivation(
                "30 道题防翻车“三大记忆钉子”",
                [
                    "<strong>钉子一（Ch.5 的 5 个 EXCEPT 一串记）</strong>：不爱 <strong>T.S. Eliot</strong>、不算《<strong>哈克贝利·费恩</strong>》（马克·吐温写的）、不聊<strong>自己家人</strong>、不全拿 <strong>Jan 给的东西</strong>（只收几把刀 <code>some knives</code>）、没帮 Jan <strong>做家务</strong>！",
                    "<strong>钉子二（Ch.6 的 3 个数字+冷词）</strong>：81 岁老人照顾过 <strong>14</strong> 个冲绳娃（<code>Okinawan children</code>），在回 <strong><code>bajada</code></strong>（冲积扇营地）路上相遇，去 <strong>San Diego</strong> 是为了给阿拉斯加攒路费（<code>earn money</code>），听闻死讯 <strong>All of the Above</strong>（彻头彻尾崩塌弃教）！",
                    "<strong>钉子三（Ch.7 的 2 个超级反直觉答案）</strong>：离开 Carthage 赴梦想之旅，他不是兴奋，而是<strong><code>sad</code>（难过不舍）</strong>！他极富音乐细胞，能弹钢琴、电子琴和唱歌，但唯独不擅长<strong><code>dancing</code>（跳舞）</strong>！",
                ],
            ),
            example(
                "Ch.5–7 考场翻车率最高三题实战演练（Ch.5 #12 / Ch.6 #10 / Ch.7 #4）",
                p(
                    "①【Ch.5 #12】McCandless accepted ______ from Jan when he left Slabs.<br>A. long underwear / B. warm clothing / C. some knives / D. a little money<br>"
                    "②【Ch.6 #10】How many Okinawan children did Franz take under his wing in total?<br>A. 2 / B. 5 / C. 14 / D. 15<br>"
                    "③【Ch.7 #4】Alex felt _____ when he left Carthage?<br>A. sad / B. excited / C. eager / D. light-hearted"
                ),
                "三道题精准考验你有没有被“常识脑补”骗到——按常识去阿拉斯加应该拿保暖内衣、离开小城去圆梦应该很兴奋，但原著事实恰恰相反！",
                [
                    "<strong>① 选【C. some knives】</strong>：Jan Burres 像母亲一样拼命往他背包里塞长内衣、保暖衣物和现金，但倔强追求极简独立的 Alex 统统婉拒（这也呼应了 Ch.5 #9），最后只收下了几把小刀（<strong>some knives</strong>）！",
                    "<strong>② 选【C. 14】</strong>：Ronald Franz 年轻时驻军冲绳，充满爱心的他陆续资助抚养了多达 <strong>14</strong> 名冲绳孤儿/儿童（<code>take under his wing</code>＝庇护照顾），这也解释了为什么孤身一人的他后来对 Alex 产生如此深沉的祖孙情！",
                    "<strong>③ 选【A. sad】</strong>：尽管此前一直憧憬北上阿拉斯加，但在 Carthage 与 Wayne 及朋友们弹琴度过温馨最后一晚后，真正告别上路时 Alex 却感到<strong>sad（依依不舍、伤感）</strong>——这更是后面 8 分话题讨论“他是否真的厌恶人群？”的绝杀论据！",
                ],
                "核查 Ch.5 #3 易混词：麦当劳副经理 George Dreeszen 评价 Alex 用的是原词 <strong><code>dependable</code>（可靠的）</strong>，不是 D 项 <code>diligent</code>！牢记原词 <code>dependable</code>，连 Ch.5 英文简答配对也用它！",
                tag="雨课堂原题·防翻车",
            ),
            warn(
                "Ch.5–7 必须盯死的 3 组干扰项",
                [
                    "<strong><code>dependable</code> vs <code>diligent</code>（Ch.5 #3）</strong>：副经理 George Dreeszen 评价词必须选 <strong>B. dependable</strong>！",
                    "<strong><code>complexes</code> vs <code>anxieties/worries</code>（Ch.5 #5）</strong>：房东 Charlie 的原话是 <code>he had a lot of complexes</code>（心结很重），选 <strong>B. complexes</strong>（与英译中第 4 段完全联动！）！",
                    "<strong><code>all but conservative</code>（Ch.7 #3）</strong>：在 Alex 眼中父母是 <code>irrational / oppressive / hypocritical</code>（非理性、压迫、虚伪），唯独没用 <strong>D. conservative</strong> 来概括，选 D！",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>五章布城住沙漠，可靠副理心结多，五项排除只收刀；六章冲积遇弗朗，十四冲绳制皮带，收养不安死弃教；七章返迦弹钢琴，不擅跳舞临别伤！</strong>"),
            ),
        ),
        section(
            "eiv-ch5-s2",
            "第二讲：《Into the Wild》英译中必背第 4–7 段逐句语法解剖与采分精译",
            "英译中4–7",
            intuition(
                "四段不同文风一次拿捏：从流浪汉的碎片口语，到文学评论长句，再到细腻心理剖析！",
                [
                    "英译中第 4–7 段占了必背 10 段的 <strong>40%（抽中概率极大！）</strong>，而且风格迥异、各有绝招：<br>• <strong>第 4 段</strong>是房东 Charlie 的大白话口语（到处省主语、碎句停顿，千万别译成文绉绉书面语！）；<br>• <strong>第 5 段</strong>是高难度文学评论句（三个长名词并列归入 <code>all of it</code> + 书名号 + <code>more to do with A than B</code>）；<br>• <strong>第 6 段</strong>是核心心理剖析（逃避亲密关系：双 <code>relieved</code> + <code>keep... at arm's length</code>）；<br>• <strong>第 7 段</strong>是 Jan Burres 的辩护证言（<code>no recluse / hermit</code> + 神来之笔 <code>storing up company</code> 储备陪伴）！",
                ],
            ),
            principle(
                "必背第 4–7 段核心采分难词与句法机关全表",
                [
                    table(
                        ["段落主题", "核心难词 / 句法机关", "翻译处理绝招", "官方满分采分译法"],
                        [
                            [
                                "<strong>第 4 段：Charlie 口语评价</strong>（<code>e4-trans-4</code>）",
                                "• <code>Temperamental</code> / <code>moody</code><br>• <code>had a lot of complexes</code><br>• <code>looking for something, looking for something</code>",
                                "保留口语断续、重复与语气停顿，适当补出被省略的主语“他”",
                                "• <strong>很情绪化 / 有些喜怒无常</strong><br>• <strong>心结很重</strong><br>• <strong>就像在寻找着什么似的，不停地寻觅，只是不知道究竟在找什么</strong>",
                            ],
                            [
                                "<strong>第 5 段：伦敦文学影响</strong>（<code>e4-trans-5</code>）",
                                "• <code>infatuated with / Mesmerized by / enthralled by</code><br>• <code>fervent condemnation... glorification... championing of the great unwashed—all of it</code><br>• <code>turgid portrayal</code><br>• <code>had more to do with A than with B</code>",
                                "三名词并列用破折号收归“全都”；三部书名必须加书名号！<code>more to do with A than B</code> 译出“与 A 有关，却与 B 有别”",
                                "• <strong>自幼着迷 / 深深着迷 / 深深吸引</strong><br>• <strong>对资本主义社会的强烈谴责、对原始世界的赞颂、对下层民众的支持——全都正合麦坎德利斯的爱好</strong><br>• <strong>夸张描写</strong>；《野性的呼唤》《白牙》《北方的奥德赛》<br>• <strong>与杰克·伦敦的浪漫感性有关系，却和亚北极荒野的真实生活有别</strong>",
                            ],
                            [
                                "<strong>第 6 段：逃避亲密</strong>（<code>e4-trans-6</code>）",
                                "• <code>relieved as well—relieved that...</code><br>• <code>messy emotional baggage</code><br>• <code>claustrophobic confines</code><br>• <code>kept... at arm's length, flitting out of their lives</code>",
                                "破折号后重复 <code>relieved</code> 展开解释原因；<code>keep... at arm's length</code> 固定习语＝保持适当距离",
                                "• <strong>同时松了一口气——他又一次避开……挣脱了随之迫近的麻烦情感包袱</strong><br>• <strong>幽闭和约束</strong><br>• <strong>保持适当距离，在他们对他有所期待之前抽身离去</strong>",
                            ],
                            [
                                "<strong>第 7 段：独处与社交</strong>（<code>e4-trans-7</code>）",
                                "• <code>rebuffed Tracy's advances</code><br>• <code>no recluse / wasn't a hermit</code><br>• <code>storing up company</code>",
                                "<code>Even though</code> 引让步；<code>company</code> 绝不是“公司”，而是<strong>伙伴 / 陪伴</strong>！",
                                "• <strong>尽管麦坎德利斯婉拒了特蕾西的追求</strong><br>• <strong>并非隐士</strong><br>• <strong>就像在储备伙伴，好为无人陪伴的日子作准备</strong>",
                            ],
                        ],
                    ),
                ],
            ),
            diagram(
                "第 5 段（最难文学长句）三层拆译架构图",
                r"""
原句骨架：
  [并列1: London's fervent condemnation of capitalist society],
  [并列2: his glorification of the primordial world],
  [并列3: his championing of the great unwashed]
     —— [总括代词: all of it]  mirrored  McCandless's passions.
  译法：后者对资本主义社会的强烈谴责、对原始世界的赞颂、对下层民众的支持——全都正合麦坎德利斯的爱好。

末句对比拆解：
  constructions of the imagination
     that had [more to do with London's romantic sensibilities]
              [than with the actualities of life in the subarctic wilderness].
  译法：它们是虚构的作品，与杰克·伦敦的浪漫感性有关系，却和亚北极荒野的真实生活有别。
""",
                "记死两个绝世熟词僻义：the great unwashed（字面“没洗过澡的大众”＝下层民众/普罗大众）；company（第 7 段＝陪伴/伙伴，绝不是“公司”！）",
            ),
            derivation(
                "必背第 4–7 段完整原文与官方参考译文对照精读",
                [
                    "<strong>【第 4 段】</strong><code>\"Nice guy, yeah, a pretty nice guy,\" Charlie reports. \"Didn't like to be around too many people, though. Temperamental. He meant good, but I think he had a lot of complexes—know what I'm saying? Liked to read books by that Alaska guy, Jack London. Never said much. He'd get moody, wouldn't like to be bothered. Seemed like a kid who was looking for something, looking for something, just didn't know what it was.</code><br><strong>【官方译文】</strong>“好人，是的，一个相当好的人，”查利说，“不过，他不喜欢身边有太多的人，很情绪化。人倒是挺好。要说有什么不好的话，我觉得就是心结很重……你懂我的意思吗？他喜欢读那个阿拉斯加人——杰克·伦敦写的书。从不多话。有些喜怒无常，不喜欢受打扰，就像在寻找着什么似的，不停地寻觅，只是不知道究竟在找什么。",
                    "<strong>【第 5 段】</strong><code>McCandless had been infatuated with London since childhood. London's fervent condemnation of capitalist society, his glorification of the primordial world, his championing of the great unwashed—all of it mirrored McCandless's passions. Mesmerized by London's turgid portrayal of life in Alaska and the Yukon, McCandless read and reread The Call of the Wild, White Fang, An Odyssey of the North. He was so enthralled by these tales, however, that he seemed to forget they were works of fiction, constructions of the imagination that had more to do with London's romantic sensibilities than with the actualities of life in the subarctic wilderness.</code><br><strong>【官方译文】</strong>麦坎德利斯自幼就对杰克·伦敦着迷，后者对资本主义社会的强烈谴责、对原始世界的赞颂、对下层民众的支持——全都正合麦坎德利斯的爱好。他深深着迷于杰克·伦敦对阿拉斯加和育空地区生活的夸张描写，一遍又一遍地读《野性的呼唤》、《白牙》、《北方的奥德赛》。他被这些故事深深吸引，却忘了它们是虚构的作品，与杰克·伦敦的浪漫感性有关系，却和亚北极荒野的真实生活有别。",
                    "<strong>【第 6 段】</strong><code>McCandless was thrilled to be on his way north, and he was relieved as well—relieved that he had again evaded the impending threat of human intimacy, of friendship, and all the messy emotional baggage that comes with it. He had fled the claustrophobic confines of his family. He'd successfully kept Jan Burres and Wayne Westerberg at arm's length, flitting out of their lives before anything was expected of him. And now he'd slipped painlessly out of Ron Franz's life as well.</code><br><strong>【官方译文】</strong>麦坎德利斯对自己能够继续北上兴奋不已，同时松了一口气——他又一次避开亲密人际关系和友情的威胁，挣脱了随之迫近的麻烦情感包袱。他已经脱离自己家庭的幽闭和约束，也成功地和简伯雷斯及韦斯特贝格保持适当距离，在他们对他有所期待之前抽身离去，如今他也毫无痛苦地脱离罗法兰兹的生活。",
                    "<strong>【第 7 段】</strong><code>Even though McCandless rebuffed Tracy's advances, Burres makes it clear that he was no recluse: \"He had a good time when he was around people, a real good time. He needed his solitude at times, but he wasn't a hermit. He did a lot of socializing. Sometimes I think it was like he was storing up company for the times when he knew nobody would be around.\"</code><br><strong>【官方译文】</strong>尽管麦坎德利斯婉拒了特蕾西的追求，但伯雷斯解释说他并非隐士：“他和大家在一起时很愉快，真的非常愉快。偶尔他也需要独处一下，但他并不是隐士，他挺能社交的。有时候我觉得他就像在储备伙伴，好为无人陪伴的日子作准备。”",
                ],
                ordered=False,
            ),
            example(
                "第 5–7 段高危短语考场拆译演练",
                p(
                    "请精准译出下面三句最易失分的高频名句：<br>"
                    "① <code>his championing of the great unwashed—all of it mirrored McCandless's passions.</code><br>"
                    "② <code>He'd successfully kept Jan Burres and Wayne Westerberg at arm's length, flitting out of their lives before anything was expected of him.</code><br>"
                    "③ <code>Sometimes I think it was like he was storing up company for the times when he knew nobody would be around.</code>"
                ),
                "三句各自暗藏一颗必考点词：<code>the great unwashed</code>、<code>keep... at arm's length</code>、<code>storing up company</code>！",
                [
                    "<strong>句①精译</strong>：<code>champion</code> 作动词＝支持、捍卫；<code>the great unwashed</code>＝下层民众/普罗大众；<code>mirror one's passions</code>＝正合某人爱好/呼应某人的热情 → <strong>对下层民众的支持——全都正合麦坎德利斯的爱好。</strong>",
                    "<strong>句②精译</strong>：<code>keep sb. at arm's length</code>＝保持一臂之距→保持适当距离；<code>flit out of</code>＝轻巧抽身离去；<code>before anything was expected of him</code>（被动转主动！）＝在他们对他有所期待之前 → <strong>他也成功地和简·伯雷斯及韦斯特贝格保持适当距离，在他们对他有所期待之前抽身离去。</strong>",
                    "<strong>句③精译</strong>：<code>store up</code>＝储备、储存；<code>company</code>＝陪伴/伙伴；<code>when he knew nobody would be around</code>＝无人陪伴的日子 → <strong>有时候我觉得他就像在储备伙伴，好为无人陪伴的日子作准备。</strong>",
                ],
                "注意跨题型复用：第 6 段（逃避亲密、避免期待）与第 7 段（并非隐士、储备伙伴）放在一起，直接构成 8 分话题讨论 #3《他是否真的厌恶人群？》的顶级双向神论据！",
                tag="英译中·核心采分",
            ),
            warn(
                "第 4–7 段考场必防 4 处细节扣分点",
                [
                    "<strong><code>the great unwashed</code> 绝不能死译“伟大的没洗过澡的人”</strong>：英语新闻文学常用习语，固定指<strong>下层民众 / 普通底层群众</strong>！",
                    "<strong><code>turgid portrayal</code> 切勿译错</strong>：<code>turgid</code>＝浮夸的、夸张渲染的，官方译为<strong>夸张描写</strong>。",
                    "<strong><code>keep... at arm's length</code> 勿死译“保持手臂长度”</strong>：固定习语＝<strong>保持适当距离（不让关系太亲密）</strong>。",
                    "<strong><code>company</code> 与 <code>advances</code> 熟词僻义</strong>：第 7 段 <code>rebuffed Tracy's advances</code> 中 <code>advances</code> 指<strong>（爱情上的）追求/示好</strong>（不是“进步”！）；<code>company</code> 指<strong>伙伴/陪伴</strong>（不是“公司”！）。",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>四段口语留停顿，心结寻觅不言明；五段伦敦三名著，下层民众夸张景；六段一臂距抽身，挣脱亲密免期待；七段婉拒非隐士，储备伙伴备独行！</strong>"),
            ),
        ),
        section(
            "eiv-ch5-s3",
            "第三讲：Ch.5 / Ch.6 / Ch.7 三大英文简答核心配对与 60 词高分范文对比默写",
            "三大简答",
            intuition(
                "考场 7 分封神策略：背透这 4 组配对 + 任选 2 篇 65 词范文默写滚熟，进考场直接秒杀！",
                [
                    "回顾一下期末英文简答（7 分）规则：考试会把 <strong>Ch.3、Ch.5、Ch.6、Ch.7 四组人物—地点—事件</strong>全部端上来让你连线（2 分），然后让你从中<strong>任选一组</strong>写 60+ 词英文事实细节（5 分）！",
                    "也就是说：① <strong>4 组配对必须 100% 全部背死</strong>（尤其绝对不能把 Ch.3 的 Carthage 和 Ch.7 的 Carthage 搞反！）；② <strong>60 词英文细节只需精通其中最顺手的 2 组</strong>就能以不变应万变！本讲把 Ch.5、Ch.6、Ch.7 三组范文和四组总防混表一次性打包给你！",
                ],
            ),
            principle(
                "全书 Ch.3 / 5 / 6 / 7 四组英文简答终极对照总表（防两处 Carthage 混淆！）",
                [
                    table(
                        ["章节", "人物（Person）", "地点（Location）", "核心事件（Event）", "防混独有密码"],
                        [
                            [
                                "<strong>Ch.3</strong>",
                                "<strong>Wayne Westerberg</strong>",
                                "<strong>Carthage · grain elevator</strong>",
                                "<strong>hired Alex and praised his work ethic</strong>",
                                "关键词：<strong>粮仓（grain elevator）</strong> + 初次打工 + 赠《战争与和平》",
                            ],
                            [
                                "<strong>Ch.5</strong>",
                                "<strong>George Dreeszen</strong>",
                                "<strong>Bullhead City · McDonald's</strong>",
                                "<strong>described Alex as a dependable employee</strong>",
                                "关键词：<strong>麦当劳（McDonald's）</strong> + 用真名打工 + <code>dependable</code>",
                            ],
                            [
                                "<strong>Ch.6</strong>",
                                "<strong>Ronald Franz</strong>",
                                "<strong>Salton City · near the desert camp</strong>",
                                "<strong>taught Alex leatherwork and offered to adopt him</strong>",
                                "关键词：<strong>81 岁老人 + 制皮带（leatherwork）+ 提出收养（adopt）</strong>",
                            ],
                            [
                                "<strong>Ch.7</strong>",
                                "<strong>Alex on his final evening in town</strong>",
                                "<strong>Carthage · farewell before Alaska</strong>",
                                "<strong>surprised his friends by playing the piano</strong>",
                                "关键词：<strong>临行告别（farewell before Alaska）+ 弹钢琴（piano）</strong>",
                            ],
                        ],
                    ),
                ],
            ),
            diagram(
                "两处 Carthage 绝不混淆一眼区分图（2 分连线生死线！）",
                r"""
  Carthage 出现两次，怎么 1 秒分清谁配谁？
    ├── 人物写的是【Wayne Westerberg】（雇主名字）
    │       └──▶ 必配：Carthage · grain elevator  ──▶  hired Alex and praised his work ethic（Ch.3 初次打工）
    └── 人物写的是【Alex on his final evening in town】（临行最后一晚的 Alex）
            └──▶ 必配：Carthage · farewell before Alaska  ──▶  surprised his friends by playing the piano（Ch.7 临别弹琴）
""",
                "只要盯死“Wayne Westerberg 配粮仓打工，Alex 最后一晚配告别弹琴”，连线 2 分 100% 不会丢！",
            ),
            derivation(
                "Ch.5 / Ch.6 / Ch.7 三大 60+ 词满分英文范文逐句精讲（任选 2 篇默熟即稳拿 7 分！）",
                [
                    "<strong>【Ch.5 · George Dreeszen（68 词，最简单好背！）】</strong><br><code>Alex stayed in Bullhead City for about two months. During his first few weeks there, he camped in the desert. He found a job at a local McDonald's, where he used his real name. Although some of his habits seemed unusual to his coworkers, the assistant manager, George Dreeszen, found him dependable. Alex could follow a regular work schedule even though he preferred life on the road.</code><br>（四步链：住两月睡沙漠 → 麦当劳用真名打工 → 同事觉得怪但副经理赞其可靠 → 虽爱流浪仍遵守班表！）",
                    "<strong>【Ch.6 · Ronald Franz（74 词，情节最丰富深刻！）】</strong><br><code>Ronald Franz met Alex when the young traveler was returning to his desert camp. Franz had lost his wife and son in a car accident, and Alex reminded him of his son. He taught Alex how to work with leather. Alex made a belt showing the story of his travels. When Franz asked if he could adopt him as his grandson, Alex felt uncomfortable and put off answering.</code><br>（四步链：回沙漠营地相遇 → 老人丧妻丧子视如己出 → 教皮革手工制旅行皮带 → 提议收养为孙子、Alex 不安拖延回应！）",
                    "<strong>【Ch.7 · Alex on his final evening in town（66 词，情感最动人！）】</strong><br><code>Before leaving for Alaska, Alex returned to Carthage and spent time with Wayne Westerberg and his friends. On his last night in town, he surprised them by sitting down at the piano and playing well. His friends saw a talent that he had rarely shown them. Although he had been looking forward to the journey north, he was sad when the time came to leave Carthage.</code><br>（四步链：北上前重返迦太基聚友 → 最后一晚坐下弹钢琴惊艳众人 → 展现罕见才华 → 虽盼北上但临别深感伤感！）",
                ],
                ordered=False,
            ),
            example(
                "考场“任选一组 60 词”实战对比：如何用 Ch.6 Ronald Franz 写出一篇满分且零拼写错误的答案？",
                p(
                    "假如考卷给出 Ch.3 / 5 / 6 / 7 四组配对，你选择写 <strong>Ch.6（Ronald Franz）</strong> 的 60+ 词细节，怎么保证写满 70 词、零语法错误、且 100% 踩中所有事实得分点？"
                ),
                "把 Ch.6 拆成 5 个极其工整的初中难度“主谓宾”简单句＋1 个 <code>When...</code> 复合句，只用高频简单词（<code>met / lost / reminded / taught / made / asked / felt</code>），根本不怕拼错单词！",
                [
                    "<strong>句 1（相遇场景，14 词）</strong>：<code>Ronald Franz met Alex when the young traveler was returning to his desert camp.</code>（若忘 <code>desert camp</code>，可写 <code>camp in the desert</code>！）",
                    "<strong>句 2（老人身世与情感投射，19 词）</strong>：<code>Franz had lost his wife and son in a car accident, and Alex reminded him of his son.</code>（过去完成时 <code>had lost</code> 精准交代先发生车祸！）",
                    "<strong>句 3–4（核心互动：皮革与皮带，19 词）</strong>：<code>He taught Alex how to work with leather. Alex made a belt showing the story of his travels.</code>",
                    "<strong>句 5（冲突高潮与结局，18 词）</strong>：<code>When Franz asked if he could adopt him as his grandson, Alex felt uncomfortable and put off answering.</code>",
                    "<strong>考场验收</strong>：总词数 <strong>70 词</strong>（稳稳超出 60 词底线！），精准覆盖“相遇—背景—制皮带—提收养—不安回避”五重核心事实，阅卷老师 3 秒给 <strong>5/5 满分</strong>！",
                ],
                "备选组合建议：最推荐考前背熟 <strong>Ch.5（George Dreeszen）+ Ch.6（Ronald Franz）</strong> 或 <strong>Ch.3（Wayne Westerberg）+ Ch.7（Carthage 弹琴）</strong>，万一试卷指定其中某两组任选其一，你也手到擒来！",
                tag="7分简答·双保险模板",
            ),
            warn(
                "英文简答考前必防 3 处拼写小雷",
                [
                    "<strong>人名地名拼写别出错</strong>：<code>Carthage</code>（迦太基）、<code>Bullhead City</code>（布海德城）、<code>Salton City</code>（索尔顿城）、<code>Wayne Westerberg</code>、<code>George Dreeszen</code>、<code>Ronald Franz</code>——其实连线题题干里已经印出了这些名字，写作时<strong>直接照抄题干拼写</strong>，一字母都不会错！",
                    "<strong><code>adopt</code>（收养）≠ <code>adapt</code>（适应）</strong>：Ch.6 一定要写 <code>adopt him as his grandson</code>，写错一个元音意思全变！",
                    "<strong><code>dependable</code>（可靠的）与 <code>leatherwork</code>（皮革工艺）</strong>：如果不确定 <code>leatherwork</code> 拼写，拆写 <code>work with leather</code> 完全正确！",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>四组连线记死心：三章韦恩迦粮仓，五章乔治布麦当，六章弗朗索皮带，七章告别迦弹琴；照抄题干人地名，过去时态七十词，七分简答全囊中！</strong>"),
            ),
        ),
    ],
}
