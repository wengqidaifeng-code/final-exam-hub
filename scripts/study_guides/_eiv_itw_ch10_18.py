# -*- coding: utf-8 -*-
"""《大英阅读》精讲模块：《Into the Wild》Ch.10–13 & Ch.16–18（ch=6, 7，共 6 讲）"""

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

CHAPTERS_ITW_CH10_18: dict[int, list[dict]] = {
    # =========================================================================
    # CH 6 · Into the Wild · 第 10–13 章（身份确认、家庭冲突与双重标准）
    # =========================================================================
    6: [
        section(
            "eiv-ch6-s1",
            "第一讲：Ch.10–13 家庭人物谱系与 26 道雨课堂原题深度梳理",
            "身世揭秘",
            intuition(
                "零基础直觉：为什么一个从名校毕业、成绩优异的青年，会跟父母决裂到两年音讯全无？",
                [
                    "读完 Ch.1–7，很多读者以为克里斯只是个爱自由、读多了杰克·伦敦的文艺青年；直到 <strong>Ch.10–13</strong>，作者 Krakauer 顺着警方的身份调查走进弗吉尼亚州那个体面富足的中产之家，所有谜团瞬间炸开！",
                    "你会惊讶地发现：克里斯不仅继承了父亲的钢琴才华和倔强好胜，甚至从小极其会赚钱！真正撕裂父子关系的，是他在加州探亲时无意撞破了<strong>父亲 Walt 隐秘的“双家庭往事（a double life in two families）”</strong>——更致命的是，克里斯没有当面愤怒爆发，而是把怒火死死压进沉默与疏离里，最终在家庭裂痕与完美主义道德洁癖的共振中彻底出走！",
                ],
            ),
            principle(
                "McCandless 家族人物谱系图 + Ch.10–13 全部 26 道雨课堂原题考点全表",
                [
                    diagram(
                        "《Into the Wild》Ch.10–13 身份确认链与家族人物谱系图",
                        r"""
[Ch.10 身份确认链]
  路上朋友联系阿拉斯加州警（警方初因公众来电太多未轻信）
      ──▶ Wayne Westerberg 提供社保号（Social Security Number）锁定弗吉尼亚州男子
      ──▶ 父母已搬家到外州（Maryland），警方最先联系到同父异母哥哥【Sam】
      ──▶ Sam 确认身份后，亲自开车去马里兰州（drove to Maryland）告知父母噩耗！

[Ch.11–13 家族人物关系网]
  外祖父 Loren Johnson（林务员 + 兼职狩猎向导 ──▶ 启蒙 Chris 热爱户外！）
         │
  父亲 Walt McCandless（与 Chris 共同才艺：弹钢琴 piano；曾同时维系两个家庭 double life；
         │              Chris 死后焦虑暴食 strong appetite for food！）
  母亲 Billie McCandless（1992年7月半夜惊醒，恍惚听见 Chris 呼救！）
         ├── 同父异母哥哥 Sam（最先得知死讯；与 Carine 同飞阿拉斯加取遗物！）
         ├── 妹妹 Carine（法国号吹得比 Chris 好获第一席位→Chris 退出乐队；
         │                丈夫告知死讯后崩溃大哭数小时；与 Chris 唯一不共享“鄙视财富 Distaste for wealth”；
         │                后悔没让狗 Buckley 随行，因 Chris 绝不会让狗涉险！）
         └── 骨灰盒乌龙：印错中间名首字母 → Christopher R. McCandless（实为 J.！）
""",
                        "一张图串通 26 道雨课堂原题！人名绝不串台：Sam 报信+飞阿拉斯加，Loren 户外启蒙，Carine 法国号+不恨钱，Walt 弹琴+双家庭+焦虑暴食！",
                    ),
                    table(
                        ["章节", "雨课堂 26 道原题核心考点（精准扫雷！）", "超级易混 / 必防陷阱"],
                        [
                            [
                                "<strong>Ch.10</strong>（4 题）",
                                "• #1 哥哥 Sam 确认身份后做什么：<strong><code>Drove to Maryland to inform Chris's parents.</code></strong><br>• #2 路上朋友闻讯后反应：<strong>联系阿拉斯加州警，但警方因大众来电太多起初不信</strong><br>• #3 警方最终如何锁定身份：<strong>Wayne Westerberg 提供社保号（SSN），查出属弗吉尼亚州人</strong><br>• #4 最先接到死讯的家人：<strong><code>His brother, Sam</code></strong>",
                                "别把 #4 错选成父母或妹妹！父母搬了家（Ch.13 #7），最先被警方联系到的是同父异母哥哥 <strong>Sam</strong>！",
                            ],
                            [
                                "<strong>Ch.11</strong>（5 题）",
                                "• #1 与父亲共同的音乐技能：<strong><code>playing piano</code>（弹钢琴）</strong><br>• #2 林务员/兼职狩猎向导的亲戚：<strong><code>his grandfather, Loren</code>（外祖父）</strong><br>• #3 退出乐队原因：<strong>妹妹 Carine 吹法国号比他更好，获选第一席位（first chair）</strong><br>• #4 高中奇特爱好：<strong>去城里贫民区给流浪者/站街女送食物并聊天</strong><br>• #5 认为财富邪恶为何讽刺：<strong>因为从小就极会赚钱（very good and successful at making money）</strong>",
                                "Ch.11 #1 别选成法国号（French horn）！那是 Chris 自己吹的，与父亲共同会的是<strong>弹钢琴（playing piano）</strong>！",
                            ],
                            [
                                "<strong>Ch.12</strong>（9 题）",
                                "• #1 父亲问起他写的电脑程序时：<strong><code>He refused to talk about it.</code>（拒绝谈论）</strong><br>• #2 校报作文<strong>不含</strong>哪类话题：<strong><code>Expose affairs of famous stars</code>（揭明星绯闻）</strong>（实际写了讽刺卡特、警惕苏联、批日本捕鲸）<br>• #3 在加州发现父亲什么秘密：<strong><code>His father had a double life in two families.</code>（两家庭双面生活）</strong><br>• #4 发现秘密后<strong>不是</strong>他的反应：<strong><code>He confronted them with the discovery angrily.</code></strong>（他<strong>没有</strong>当面愤怒质问，而是沉默压抑疏离！）<br>• #5 埃默里大学（Emory）职务：<strong><code>Student newspaper assistant editor</code>（校报副主编）</strong><br>• #6 高中毕业派对对父亲态度：<strong>表达感激（grateful for all the things his dad had done）</strong><br>• #7 大二升大三暑假工作：<strong><code>pizza delivery guy</code>（披萨外送员）</strong><br>• #8 大三升大四暑假旅行地：<strong><code>Alaska</code>（阿拉斯加）</strong><br>• #9 1992 年 7 月母亲反常事件：<strong>半夜惊醒，以为听见 Chris 呼救（calling for help）</strong>",
                                "<strong>三颗高危雷！</strong><br>① #4 <strong>NOT</strong> 题：他<strong>绝没</strong>当面怒斥父母，而是压抑沉默！<br>② #5 Emory 职务是<strong>校报副主编</strong>（越野队长是高中！）<br>③ #8 大三升大四暑假就去过 <strong>Alaska</strong>！",
                            ],
                            [
                                "<strong>Ch.13</strong>（8 题）",
                                "• #1 Carine 后悔没让狗 Buckley 随行原因：<strong>Chris 绝不会做任何让狗身处险境的事（wouldn't have done anything to put the dog in danger）</strong><br>• #2 谁告诉 Carine 死讯：<strong><code>her husband</code>（她丈夫）</strong><br>• #3 Carine 得知死讯反应：<strong>歇斯底里尖叫痛哭数小时，拒绝安慰</strong><br>• #4 谁飞去阿拉斯加取遗骸遗物：<strong><code>Carine and her half-brother Sam</code></strong><br>• #5 骨灰盒上印的名字：<strong>中间名首字母印错为 <code>Christopher R. McCandless</code></strong><br>• #6 Carine 与 Chris <strong>不共享</strong>的特质：<strong><code>Distaste for wealth</code>（鄙视财富）</strong>（她和哥哥一样与父母关系差、高成就、性格强烈！）<br>• #7 警方为何未第一时间联系父母：<strong><code>They moved to another state.</code>（搬到外州）</strong><br>• #8 焦虑暴食的人：<strong><code>his father</code>（父亲 Walt）</strong>",
                                "<strong>三颗高危雷！</strong><br>① 告知 Carine 的是<strong>丈夫</strong>，同飞阿拉斯加的是<strong>哥哥 Sam</strong>！<br>② 焦虑暴食的是<strong>父亲</strong>，半夜听见呼救的是<strong>母亲</strong>！<br>③ 骨灰盒错印 <strong>R.</strong>！",
                            ],
                        ],
                    ),
                ],
            ),
            derivation(
                "Ch.10–13 人物张冠李戴“防混速检三步法”",
                [
                    "<strong>第一检（分清 4 位核心家人的专属事件）</strong>：<strong>Sam</strong>＝最先接通知 + 开车去马里兰报信 + 陪 Carine 飞阿拉斯加；<strong>Carine</strong>＝吹法国号夺第一席 + 丈夫告知死讯后崩溃痛哭 + 不鄙视财富 + 后悔没让狗 Buckley 去；<strong>Walt（父）</strong>＝弹钢琴 + 双家庭秘密 + 死后焦虑暴食；<strong>Billie（母）</strong>＝1992 年 7 月半夜惊醒听见呼救！",
                    "<strong>第二检（分清高中 vs. 大学时间点）</strong>：高中＝乐队法国号 / 越野队长 / 给贫民送食物 / 毕业派对感谢父亲；大二升大三暑假＝送披萨（<code>pizza delivery guy</code>）；大三升大四暑假＝初赴阿拉斯加（<code>Alaska</code>）；Emory 大学领导职＝校报副主编（<code>assistant editor</code>）！",
                    "<strong>第三检（牢记 Ch.12 #4 心理压抑规律）</strong>：克里斯得知父亲双家庭秘密后，<strong>并没有</strong>当面质问（NOT confronted angrily），而是把怨恨深藏心底、用沉默与疏离发泄（<code>silence and withdrawal</code>）——这直接解释了 Ch.12 #1 他为何拒绝和父亲聊电脑程序！",
                ],
            ),
            example(
                "Ch.10–13 考场最容易选错的三道冷门原题精析（Ch.12 #4 / Ch.13 #5 / Ch.13 #6）",
                p(
                    "①【Ch.12 #4】Which of the following is NOT McCandless's reaction towards this huge discovery of Walt's secret?<br>"
                    "A. He confronted them with the discovery angrily. / B. His relationship with his parents deteriorated. / C. He made it a secret and expressed his rage in silence and withdrawal. / D. He harbored his resentment, letting the bad feelings build and build.<br><br>"
                    "②【Ch.13 #5】What name was printed on the box of Chris' ashes?<br>"
                    "A. Alexander McCandless / B. Alexander Supertramp / C. Christopher J. McCandless / D. Christopher R. McCandless<br><br>"
                    "③【Ch.13 #6】What quality of Chris's does Carine not share?<br>"
                    "A. Having had a bad relationship with their parents / B. Distaste for wealth / C. High-achiever / D. Intensity"
                ),
                "三道题全靠细读原著防“凭常识猜错”——很多同学以为年轻人发现秘密会当场吵架、以为妹妹肯定讨厌金钱、以为骨灰盒会印真名 <code>J.</code>，结果连踩三坑！",
                [
                    "<strong>① 选【A】</strong>：B（关系恶化）、C（保密并以沉默疏离表达愤怒）、D（心怀怨恨越积越深）完全互为因果，唯独 <strong>A 项（当面愤怒质问）</strong> 与 C 项“保密和沉默”直接冲突！即使忘情节，用逻辑互斥也能秒杀 A！",
                    "<strong>② 选【D】</strong>：极其悲凉的细节讽刺——安克雷奇殡仪馆把 Chris 的中间名首字母 <code>J.</code>（Johnson）错印成了 <strong><code>R.</code>（Christopher R. McCandless）</strong>，Carine 把骨灰盒紧紧抱在怀里带回东海岸！",
                    "<strong>③ 选【B】</strong>：Carine 和哥哥极其相像——都曾与父母关系紧张（A）、都是高成就学霸/能人（C）、性格都强烈执拗（D），但 Carine 创办了成功的汽修生意、大方享受舒适物质生活，唯一与 Chris 不同的就是她<strong>没有对财富的厌恶（Distaste for wealth）</strong>！",
                ],
                "顺手核对 Ch.13 #8 心理反应题：焦虑导致胃口大增、拼命吃东西的是<strong>父亲 Walt（A 项）</strong>，不要因为母亲听见呼救就误选母亲！",
                tag="雨课堂原题·高危三连",
            ),
            warn(
                "Ch.10–13 五处高频易混明细",
                [
                    "<strong>狗名与作用</strong>：家里的狗叫 <strong>Buckley</strong>；Carine 遗憾的不是“狗能去找救援”，而是“Chris 极爱狗，带着狗就<strong>绝不会做让狗涉险的鲁莽决定</strong>（Ch.13 #1 选 C）！”",
                    "<strong>两个暑假去向</strong>：大二升大三（sophomore → junior）＝<strong>送披萨</strong>；大三升大四（junior → senior）＝<strong>去阿拉斯加</strong>。",
                    "<strong>父亲与外祖父分工</strong>：弹钢琴遗传自<strong>父亲 Walt</strong>；户外林野之爱受<strong>外祖父 Loren</strong> 影响。",
                    "<strong>报信链条</strong>：发现遗体→路上朋友报警方不信→Wayne 提供 SSN 锁定→警方通知哥哥 <strong>Sam</strong>→Sam 开车去马里兰通知父母→<strong>丈夫</strong>告知 Carine→<strong>Carine 与 Sam</strong> 飞赴阿拉斯加！",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>十章社保定身份，山姆报信马里兰；十一父琴爷猎户，妹夺首席恨钱讽；十二双家默积怨，副编披萨初探阿，母梦呼救；十三爱狗不涉险，骨灰错 R 父暴食，妹独不厌财！</strong>"),
            ),
        ),
        section(
            "eiv-ch6-s2",
            "第二讲：《Into the Wild》英译中必背第 8–9 段逐句语法解剖与采分精译",
            "英译中8–9",
            intuition(
                "两段全书灵魂剖析：从“严于律亲、宽于待友”的双重标准，到“地图上再无空白点”的时代悲歌！",
                [
                    "英译中第 8 段和第 9 段不仅在期末 10 选 3（15 分）里极其爱考，更是后面 8 分话题讨论 <strong>#6《双重标准》</strong> 和 <strong>#8《荒野动机》</strong> 的直接原文基石！",
                    "语法上，这两段各自埋了一颗翻译课级的黄金炸弹：<br>• <strong>第 8 段</strong>藏着一颗标准<strong>部分否定</strong> <code>Chris didn't hold everyone to the same exacting standards</code>（绝不能译成“他对所有人都没有严苛标准”！必须译成“<strong>并不是以同样的标准对待所有的人</strong>”！）<br>• <strong>第 9 段</strong>藏着经典比较句 <code>more... than...</code> 以及末尾震撼全场的<strong>双重递进否定</strong> <code>no more blank spots on the map—not in Alaska, not anywhere</code>！",
                ],
            ),
            principle(
                "必背第 8–9 段高危难词与语法采分点全表",
                [
                    table(
                        ["段落主题", "高危难词 / 句法机关", "语法拆解与易错坑", "官方满分采分译法"],
                        [
                            [
                                "<strong>第 8 段：道德双重标准</strong>（<code>e4-trans-8</code>）",
                                "• <code>harsh judges when it comes to their parents</code><br>• <code>disinclined to grant clemency</code><br>• <code>see things in black and white</code><br>• <code>impossibly rigorous moral code</code><br>• <strong><code>didn't hold everyone to the same exacting standards</code>（部分否定！）</strong><br>• <code>a heavy drinker and incorrigible philanderer</code>",
                                "• <code>grant clemency</code>＝给予宽恕/仁慈（法律/正式词！）<br>• <code>didn't... everyone</code> 是部分否定“<strong>并不是对所有人都……</strong>”<br>• <code>heavy drinker</code>（呼应翻译 Unit 3 <code>heavy smoker</code>！）＝酒徒/酗酒者；<code>incorrigible philanderer</code>＝积习难改的花花公子",
                                "• <strong>做孩子的对父母常常会很苛刻，对他们所犯的错误吝于仁慈</strong><br>• <strong>非黑即白</strong><br>• <strong>以极端苛刻的道德标准来要求自己和他身边的人</strong><br>• <strong>克里斯并不是以同样的标准对待所有的人</strong><br>• <strong>酒徒，还是个积习难改的花花公子，经常殴打女友</strong>",
                            ],
                            [
                                "<strong>第 9 段：地图上的空白</strong>（<code>e4-trans-9</code>）",
                                "• <code>cross-country team</code> / <code>mused</code><br>• <code>born into the wrong century</code><br>• <code>more adventure and freedom than today's society gives people</code><br>• <code>yearned to wander uncharted country</code><br>• <strong><code>no more blank spots on the map—not in Alaska, not anywhere</code></strong>",
                                "• <code>cross-country</code>＝越野赛跑；<code>mused</code>＝思忖着说<br>• <code>more... than...</code> 巧用汉语句式化为“……是当今社会无法给予人们的”<br>• 末尾两次 <code>not</code> 递进加强否定语气：“不但阿拉斯加没有，任何地方都没有”",
                                "• <strong>高中越野赛跑队的一位朋友曾思忖着说过</strong><br>• <strong>克里斯生错了时代</strong><br>• <strong>他所寻找的冒险和自由，是当今社会无法给予人们的</strong><br>• <strong>想在未知的蛮荒原野中流浪，想找一个地图上的空白处</strong><br>• <strong>但是在 1992 年，地图上已经没有任何空白点——不但阿拉斯加没有，任何地方都没有</strong>",
                            ],
                        ],
                    ),
                ],
            ),
            diagram(
                "第 8 段“部分否定”与第 9 段“破折号双重否定递进”剖析图",
                r"""
[第 8 段 · 部分否定防坑]
  Curiously, Chris [didn't] hold [everyone] to the same exacting standards.
                    └── not + everyone = 部分否定（并非对每个人都一样！）
  ❌ 错译：克里斯对所有人都不采用同样严苛的标准。（与前句矛盾！）
  ✅ 正译：让人不解的是，克里斯并不是以同样的标准对待所有的人。

[第 9 段 · 末尾递进否定强化悲剧感]
  In 1992, however, there were [no more blank spots] on the map
                                    —— [not in Alaska], [not anywhere].
  汉译递进强化：但是在 1992 年，地图上已经没有任何空白点——不但阿拉斯加没有，任何地方都没有。
""",
                "记死两个绝佳词义：grant clemency（宽恕/仁慈）与 uncharted country（未知的蛮荒原野，呼应翻译 Unit 2 的 uncharted continent！）",
            ),
            derivation(
                "必背第 8–9 段完整原文与官方参考译文对照精读",
                [
                    "<strong>【第 8 段原文】</strong><code>Children can be harsh judges when it comes to their parents, disinclined to grant clemency, and this was especially true in Chris's case. More even than most teens, he tended to see things in black and white. He measured himself and those around him by an impossibly rigorous moral code. Curiously, Chris didn't hold everyone to the same exacting standards. One of the individuals he professed to admire greatly over the last two years of his life was a heavy drinker and incorrigible philanderer who regularly beat up his girlfriends.</code><br><strong>【官方满分译文】</strong>做孩子的对父母常常会很苛刻，对他们所犯的错误吝于仁慈，克里斯更是如此。相比其他的同龄人，他更倾向于认为事情是非黑即白，以极端苛刻的道德标准来要求自己和他身边的人。让人不解的是，克里斯并不是以同样的标准对待所有的人。在他生命的最后两年中他所欣赏的人之中，有一个人是酒徒，还是个积习难改的花花公子，经常殴打女友。",
                    "<strong>【第 9 段原文】</strong><code>One of McCandless's friends on the high school cross-country team had mused that Chris \"was born into the wrong century. He was looking for more adventure and freedom than today's society gives people.\" In coming to Alaska, McCandless yearned to wander uncharted country, to find a blank spot on the map. In 1992, however, there were no more blank spots on the map—not in Alaska, not anywhere.</code><br><strong>【官方满分译文】</strong>麦坎德利斯高中越野赛跑队的一位朋友曾思忖着说过：“克里斯生错了时代。他所寻找的冒险和自由，是当今社会无法给予人们的。”麦坎德利斯来阿拉斯加，是想在未知的蛮荒原野中流浪，想找一个地图上的空白处。但是在 1992 年，地图上已经没有任何空白点——不但阿拉斯加没有，任何地方都没有。",
                ],
                ordered=False,
            ),
            example(
                "第 8–9 段最易丢分的两大硬核句子精拆演练",
                p(
                    "① <code>One of the individuals he professed to admire greatly over the last two years of his life was a heavy drinker and incorrigible philanderer who regularly beat up his girlfriends.</code><br>"
                    "② <code>He was looking for more adventure and freedom than today's society gives people.</code>"
                ),
                "句①破解长主语 <code>One of the individuals [he professed to admire...]</code> 以及三个冷门难词（<code>professed / incorrigible / philanderer</code>）；句②打破 <code>more... than...</code> 僵硬直译“比今天社会给人们的更多的冒险和自由”，转化为流畅汉语！",
                [
                    "<strong>句①拆解</strong>：主干 <code>One of the individuals ... was a heavy drinker and incorrigible philanderer</code>；省略了 <code>that/whom</code> 的定语从句 <code>he professed to admire greatly over the last two years of his life</code>（在他生命最后两年中他所宣称极为欣赏的人）；<code>heavy drinker</code>＝酒徒/嗜酒者；<code>incorrigible</code>＝不可救药的、积习难改的；<code>philanderer</code>＝玩弄女性者、花花公子；<code>beat up</code>＝殴打。",
                    "<strong>句①满分译文</strong>：<strong>在他生命的最后两年中他所欣赏的人之中，有一个人是酒徒，还是个积习难改的花花公子，经常殴打女友。</strong>",
                    "<strong>句②反面病句</strong>：“他正在寻找比当今社会给人们更多的冒险和自由。”——生硬拗口！",
                    "<strong>句②转化推演</strong>：将“比社会能给的还要多”自然意译为“是当今社会无法给予人们的”→ <strong>他所寻找的冒险和自由，是当今社会无法给予人们的。</strong>",
                ],
                "再次确认跨学科联动：第 8 段的 <code>a heavy drinker</code> 与《翻译》Unit 3 的 <code>a heavy smoker</code>、<code>didn't... everyone</code> 与《翻译》Unit 10 的部分否定、第 9 段的 <code>uncharted country</code> 与《翻译》Unit 2 的 <code>uncharted continent</code> 全部精准呼应！",
                tag="英译中·核心拆译",
            ),
            warn(
                "第 8–9 段考场必防 4 处冷门词汇失分坑",
                [
                    "<strong><code>grant clemency</code></strong>：<code>clemency</code>＝仁慈、宽大、宽恕（切勿瞎猜成“气候/清除”！），<code>disinclined to grant clemency</code>＝吝于仁慈、不愿宽恕。",
                    "<strong><code>incorrigible philanderer</code></strong>：这是全 10 段最生僻的一组词！考前务必多写三遍记住：<strong>积习难改的花花公子</strong>！",
                    "<strong><code>cross-country</code></strong>：指学校田径里的<strong>越野赛跑</strong>（不是“跨国公司”！）。",
                    "<strong><code>Curiously</code> 放句首</strong>：不是“他好奇地”，而是评注副词<strong>“让人不解的是 / 奇怪的是”</strong>！",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>八段评亲吝仁慈，非黑即白苛律己，部分否定莫全偏，酒徒花公竟欣赏；九段越野叹错世，未知荒原寻空白，九二天下无空白！</strong>"),
            ),
        ),
        section(
            "eiv-ch6-s3",
            "第三讲：家庭矛盾、完美主义与“双重标准”——把 Ch.10–13 转化为话题讨论高分弹药库",
            "深度人物",
            intuition(
                "为什么学完 Ch.10–13 之后，你的 8 分中文话题讨论突然能写出“大学生思辨深度”？",
                [
                    "很多同学写《Into the Wild》讨论题，不管问什么都只会干巴巴地说：“克里斯很叛逆、很倔强、不听父母话，结果饿死了，真可惜。”——这种浅层感想在阅卷老师眼里最多只值 4–5 分！",
                    "而 Ch.10–13 恰好给了你全书最深刻、最有血有肉的<strong>三大心理机制分析视角</strong>：① <strong>亲密关系中的高道德期待与“可退出性”差异</strong>（为什么他能容忍陌生人，却无法原谅父母？）；② <strong>非黑即白的青年道德洁癖与双重标准</strong>；③ <strong>好胜心（Competitiveness）作为双刃剑的矛盾作用</strong>！把这三组原著证据装进弹药库，话题讨论 #5、#6、#7 直接稳拿 7–8 分！",
                ],
            ),
            principle(
                "Ch.10–13 核心人物心理机制 → 话题讨论 #5 / #6 / #7 精准弹药映射表",
                [
                    table(
                        ["核心思辨命题", "浅层低分误区（必避！）", "Ch.10–13 深度心理剖析与铁证", "可引用的原著硬核情节"],
                        [
                            [
                                "<strong>话题 #5</strong>：为什么他能接受陌生人的建议，却抗拒父母？",
                                "简单贴标签“青春期叛逆、不懂感恩”",
                                "• <strong>经济依赖与家庭权威</strong>：父母提供的大学学费、新车与体面生活伴随着期待与掌控感，触发他的束缚焦虑；<br>• <strong>路上关系的“可退出性”</strong>：与 Wayne / Jan / Franz 的相处建立在平等自愿之上，随时可以抽身（<code>flit out</code>），没有血缘与权威压迫；<br>• <strong>信任崩塌的创伤根源</strong>：Ch.12 发现父亲隐秘双家庭往事，让他觉得父母的教诲“虚伪（hypocritical）”！",
                                "• Ch.12 发现父亲 <code>double life</code> 后选择沉默压抑（<code>silence and withdrawal</code>）<br>• Ch.5–6 拒绝父母买新车却接纳 Wayne 的粮仓工作与 Franz 的皮革指导",
                            ],
                            [
                                "<strong>话题 #6</strong>：他对家人和朋友是否使用了双重标准？",
                                "只骂他“虚伪双标”而不剖析背后的心理动因",
                                "• <strong>承认事实存在双标</strong>：对父亲过错零容忍（<code>disinclined to grant clemency</code>），却高度欣赏一位酗酒、积习难改且殴打女友的路上朋友（英译中第 8 段！）；<br>• <strong>剖析亲密期待落差</strong>：孩子往往将父母视为道德榜样，情感投入越深，理想破灭时的苛责就越严厉；而对萍水相逢的流浪朋友，他只需欣赏其局部真诚，无需承担家庭伦理期待；<br>• <strong>辩证评判公平性</strong>：这种心理落差可以理解，但以双重尺度苛责养育自己并愿改正的父母，确实显失公允且伤及亲人。",
                                "• Ch.12 英译中第 8 段：对父母吝于仁慈 vs 欣赏酗酒家暴的朋友<br>• Ch.12 高中毕业派对曾真诚感谢父亲（证明曾有深厚爱意与期待！）",
                            ],
                            [
                                "<strong>话题 #7</strong>：好胜心如何同时成为优势与弱点？",
                                "单向批评“好胜害死了他”或用性格解释所有意外",
                                "• <strong>优势面（毅力与卓越）</strong>：驱动他在学业、长跑、音乐与工作中全情投入，赢得雇主极高口碑；<br>• <strong>弱点面（把求助视为失败）</strong>：因妹妹法国号夺第一席位便直接退出乐队，进入荒野后拒收 Jan 的保暖物资、忽视 Gallien 警告、拒带详细地图，把接受帮助等同于妥协失败，大大压缩了容错空间；<br>• <strong>客观界限</strong>：不可把所有野外意外（如融雪暴涨、植物毒素）都简单归咎于性格！",
                                "• 正面：Ch.3 Wayne 赞其最勤奋、绝不半途而废；Ch.5 麦当劳副经理赞其可靠<br>• 反面：Ch.11 因妹妹坐第一席退出乐队；Ch.1/5 拒绝 Gallien 装备与 Jan 物资",
                            ],
                        ],
                    ),
                ],
            ),
            derivation(
                "把原著情节变成 8 分高级议论文论据的“三步转化公式”",
                [
                    "<strong>Step 1（精准定位章节 + 具名人物）</strong>：不要笼统写“他有一个朋友”“他家里出了事”，而要精准写出<strong>“在 Ch.12 中，克里斯得知父亲 Walt 曾同时维系两个家庭的往事”“在 Ch.11 中，他因妹妹 Carine 获得法国号第一席位而退出乐队”</strong>——细节精准度直接决定老师给 6 分还是 8 分！",
                    "<strong>Step 2（夹叙夹议：一句事实 + 一句抽象提炼）</strong>：叙述情节不超过 35 字，立刻紧跟一句抽象概念分析（如“经济依赖与家庭权威”“关系的可退出性”“亲密期待带来的道德苛责”“把求助等同于失败的完美主义”）！",
                    "<strong>Step 3（多视角平衡，不踩一捧一）</strong>：既看见他追求纯真独立、不甘虚伪的赤诚底色，也直指他沉默回避沟通、对亲人过于苛刻的局限性——有温度、有锋芒、有分寸！",
                ],
            ),
            example(
                "用 Ch.10–13 素材现场构建话题 #6《双重标准》高分 260 字示范",
                p(
                    "【话题讨论 #6（8 分 · 中文不少于 200 字）】他对家人和朋友是否使用了双重标准？"
                ),
                "遵循“明确立场（承认存在双标）+ 两处 Ch.12 原文铁证（严苛评父 vs 宽容酒徒朋友）+ 心理动因解释 + 辩证收束”四步法，一气呵成！",
                [
                    "<strong>【第 1 段 · 明确立场（45 字）】</strong>克里斯对家人和路上朋友确实使用了明显的双重标准，这种反差既源于亲密关系带来的超高道德期待，也暴露了他在家庭伦理上的偏执与失衡。",
                    "<strong>【第 2 段 · 双重原文铁证（125 字）】</strong>在书中第 12 章，克里斯发现父亲 Walt 过往曾隐瞒两个家庭的秘密后，便以近乎“非黑即白”的道德戒律彻底否定父母，甚至拒绝当面沟通，选择用长达两年的沉默和失联来惩罚家人。然而极具讽刺意味的是，正如第 12 章所揭示的，在他生命最后两年里极为欣赏的一位路上朋友，竟是一个酗酒成性、屡教不改且经常殴打女友的花花公子，克里斯却能对他表现出极大的宽容。",
                    "<strong>【第 3 段 · 动因辨析与辩证回扣（95 字）】</strong>有人认为这只是年轻人对父母期望更高所致——孩子往往把父母视为道德楷模，一旦幻灭便格外痛心；而萍水相逢的朋友无需承担家庭权威角色，更容易获得宽容。尽管这种心理落差可以理解，但对生养自己且竭力弥补的父母“吝于仁慈”，却对伤害他人的朋友网开一面，在道义上仍显失公允。",
                    "<strong>验收统计</strong>：全文共 <strong>265 字</strong>（稳超 200 字红线），紧扣 Ch.12 全部核心细节，既有同理心剖析又有客观价值判断，妥妥 <strong>8/8 满分</strong>！",
                ],
                "同一批 Ch.10–13 弹药稍作调整就能直接秒杀话题 #5（抗拒父母 vs 接受陌生人）和话题 #7（好胜心的优势与弱点）！",
                tag="素材转化·8分范文",
            ),
            warn(
                "引用 Ch.10–13 素材时 2 大事实避坑提醒",
                [
                    "<strong>切忌写成“克里斯和父亲大吵一架摔门离家”</strong>！原著明确交代他发现父亲双家庭秘密后是<strong>压抑沉默、暗生怨恨（silence and withdrawal）</strong>，大学毕业前甚至维持了表面平静（高中毕业派对还曾感谢父亲）！",
                    "<strong>切忌说“妹妹 Carine 也讨厌钱”</strong>！Carine 理解哥哥的执拗，但她本人并不鄙视财富，这一点在 Ch.13 雨课堂原题明确考过！",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>十至十三掘深根：双家秘史埋心结，权威依赖难退场，亲密期待生双标，好胜双刃莫极端，具名引章写思辨！</strong>"),
            ),
        ),
    ],

    # =========================================================================
    # CH 7 · Into the Wild · 第 16–18 章（荒野孤旅、渡河受阻与结局）
    # =========================================================================
    7: [
        section(
            "eiv-ch7-s1",
            "第一讲：Ch.16–18 阿拉斯加 113 天终局时间线、多重讽刺与 21 道雨课堂原题精析",
            "终局复盘",
            intuition(
                "零基础直觉：荒野里的克里斯，真的是因为“一意孤行、拒绝回归社会”才饿死的吗？",
                [
                    "这是整部《Into the Wild》最令人心碎的反转！很多没仔细读 Ch.16–18 的人以为克里斯是铁了心要老死荒野；其实，早在 1992 年 7 月初（进入荒野仅两个月出头），克里斯就已经<strong>收拾好行囊、决定离开荒野重返人类社会</strong>！",
                    "命运在这里抛出了全书最残酷的<strong>三重讽刺（Ironies）</strong>：① 4 月进山时他轻松蹚过的 Teklanika 河，到 7 月因冰川融雪化作咆哮洪流，硬生生把他逼回巴士；② 离他试图渡河处<strong>仅仅半英里外</strong>就有一座带<strong>钢缆与铝制吊篮（cable + aluminum tram）</strong>的水文测量站（<code>gauging station</code>），只要他随身带了一张<strong>详细地形图（detailed / topographic map）</strong>，10 分钟就能渡河获救！③ 最终夺去他生命的，据 Krakauer 推论竟是他为求生采食的野生马铃薯种子上的致命霉菌，使他虚弱到连行走（<code>walk</code>）都无法完成！",
                ],
            ),
            principle(
                "Ch.16–18 终局时间线图 + 全部 21 道雨课堂原题考点全表",
                [
                    diagram(
                        "《Into the Wild》Ch.16–18 阿拉斯加 113 天终局与重走讽刺图",
                        r"""
[Ch.16 · 进山与受困（1992.4 – 1992.7）]
  搭 Gaylord Stuckey 顺风车赴 Fairbanks（吐露父亲出轨往事 + 独居林间兴奋）
    ├─ Stuckey 警告：雪厚（snow still thick）+ 缺野果植物（few plants and berries）──▶ Both A and B！
    ├─ 入林前购书：《可食用植物指南》（A guide to edible plants）
    ├─ 5月向西探险折返原因：陷入解冻泥沼（bogged down by thawing muck）
    ├─ 6月猎杀驼鹿（moose）：先骄傲、后懊悔与创伤（All of the above）──▶ 一生最深悔恨：Killing the moose！
    └─ 7月首次试图离开荒野失败原因：Teklanika 河融雪暴涨无法跨越（water too high / uncrossable）！

[Ch.17 · Krakauer 实地重走揭开残酷讽刺]
  峡谷咽喉处有水文测量站（gauging station）+ 跨河钢缆（cable）+ 铝制吊篮（aluminum tram）
    ├─ 若 Chris 有一张详细地形图（detailed / topographic map），本可活下来！
    ├─ 作者联想到英国探险家 Sir John Franklin（严酷环境下傲慢致 140 人丧生）
    ├─ 同行者深夜畅谈却拒绝睡在巴士里（refuse to sleep in the bus）
    └─ 两位发现尸体的猎人认为他打死的其实不是驼鹿而是驯鹿（caribou）！

[Ch.18 · 死因揭秘与全书写作主旨]
  ├─ Krakauer 假设：他将野生马铃薯种子误当成甜豌豆（sweet pea plant）
  ├─ Krakauer 认为真正致死元凶：野生马铃薯种子上的霉菌（The mold on wild potato seeds）
  ├─ 临终惨状：虚弱到无法行走（unable to walk）
  └─ 全书写作目的：To wonder（探索追问/惊叹思索）；每章引语作用：定调、伏笔、喜爱引言、补充背景！
""",
                        "从 Ch.16 到 Ch.18 共 21 道雨课堂原题，全在这张终局时空图里严丝合缝！",
                    ),
                    table(
                        ["章节", "雨课堂 21 道原题高频易错细节精准核对", "绝不出错标准答案"],
                        [
                            [
                                "<strong>Ch.16</strong>（8 题）",
                                "• #1 搭 Gaylord Stuckey 车时吐露什么：<strong>父亲过去出轨 + 对独居林间的兴奋</strong>（C）<br>• #2 Stuckey 的警告：雪厚 + 缺野果植物 → <strong><code>Both A and B</code></strong>（C）<br>• #3 入林前购买物品：<strong><code>A guide to edible plants</code>（可食用植物指南）</strong>（D）<br>• #4 向西探索折返原因：<strong><code>bogged down by the terrain's thawing muck</code>（解冻泥沼）</strong>（B）<br>• #5 猎杀驼鹿感受：先骄傲、后懊悔、受创伤 → <strong><code>All of the above</code></strong>（D）<br>• #6 无法过 Teklanika 河原因：<strong><code>water is too high from melting snow</code>（融雪水位暴涨）</strong>（A）<br>• #7 后来深深后悔的事：<strong><code>Killing the moose</code>（猎杀驼鹿）</strong>（B）<br>• #8 阻止首次离开荒野原因：<strong><code>The Teklanika River is uncrossable</code></strong>（C）",
                                "• #3 别选求生指南或日记，选 <strong>可食用植物指南</strong>！<br>• #7 最深悔恨是<strong>猎杀驼鹿</strong>（因肉全腐烂浪费，视之为暴行）！",
                            ],
                            [
                                "<strong>Ch.17</strong>（8 题）",
                                "• #1 峡谷咽喉处有什么：<strong><code>A gauging station</code>（水文测量站）</strong>（D）<br>• #2 发现什么帮助渡河：<strong><code>cable</code>（钢缆）</strong>（C）<br>• #3 实际乘坐什么渡河：<strong><code>by aluminum tram</code>（铝制吊篮）</strong>（D）<br>• #4 若有____他本可能活：<strong><code>detailed map of the area</code>（详细地图）</strong>（A）<br>• #5 联想到 Sir John Franklin：<strong>面对严酷环境傲慢致 140 人丧生</strong>（B）<br>• #6 深夜畅谈但拒绝做什么：<strong><code>sleep in the bus</code>（睡在巴士里）</strong>（D）<br>• #7 作者有而 Chris 没有的渡河利器：<strong><code>a topographic map</code>（地形图）</strong>（A）<br>• #8 两位猎人认为打死的其实是：<strong><code>caribou</code>（驯鹿）</strong>（C）",
                                "<strong>区分 #2 和 #3！</strong><br>#2 <code>discover a ___</code> 填 <strong>cable（钢缆）</strong>；<br>#3 <code>crossed... by ___</code> 填 <strong>aluminum tram（铝制吊篮）</strong>！<br>#4/#7 两题全指向<strong>详细地形图</strong>！",
                            ],
                            [
                                "<strong>Ch.18</strong>（5 题）",
                                "• #1 假设马铃薯种子被误认为：<strong><code>a sweet pea plant</code>（甜豌豆）</strong>（C）<br>• #2 Krakauer 认为真正致命原因：<strong><code>The mold on wild potato seeds</code>（野生马铃薯种子上的霉菌）</strong>（A）<br>• #3 最后克里斯无法做什么：<strong><code>walk</code>（行走）</strong>（D）<br>• #4 故事的写作目的：<strong><code>To wonder</code></strong>（A）<br>• #5 每章开篇引语的作用：<strong>定调、伏笔、Chris 喜爱的引言、补充背景信息</strong>（B）",
                                "<strong>两颗爆冷神题！</strong><br>#4 写作目的别选 To inform / To entertain，雨课堂标准答案是 <strong>A. To wonder</strong>！<br>#3 临终无法 <strong>walk（行走）</strong>，非视听！",
                            ],
                        ],
                    ),
                ],
            ),
            derivation(
                "Ch.16–18 五组“极易混淆双胞胎题”秒分辨法",
                [
                    "<strong>双胞胎①：<code>cable</code>（#2） vs. <code>aluminum tram</code>（#3）</strong>。看到 <code>discover a ___</code>（发现一根……）填 <strong>cable</strong>（钢缆）；看到 <code>crossed the Teklanika River ___</code>（乘坐……渡河）填 <strong>by aluminum tram</strong>（铝制吊篮）！",
                    "<strong>双胞胎②：<code>detailed map</code>（#4） vs. <code>topographic map</code>（#7）</strong>。两道题都在考同一个残酷讽刺——Chris 故意不带地图想寻找“地图空白”，结果错过近在咫尺的吊篮！只要选项里出现 <strong>map</strong>（detailed map / topographic map），直接锁死！",
                    "<strong>双胞胎③：<code>moose</code>（驼鹿） vs. <code>caribou</code>（驯鹿）</strong>。克里斯自己日记里写打死的是 <strong>moose</strong>（Ch.16 #5 & #7）；但 Ch.17 #8 两位发现尸体的阿拉斯加猎人看残骸认为那其实是 <strong>caribou（驯鹿）</strong>！",
                    "<strong>双胞胎④：<code>Starvation</code>（Ch.2 #5） vs. <code>mold on wild potato seeds</code>（Ch.18 #2）</strong>。Ch.2 问官方/一般死因选 <strong>Starvation</strong>；Ch.18 问 <strong>Krakauer</strong> 深入调查后的个人推论，选 <strong>The mold on wild potato seeds</strong>！",
                    "<strong>双胞胎⑤：写作目的（Ch.18 #4）</strong>。四个选项 <code>To wonder / To entertain / To persuade / To inform</code>——牢记雨课堂原题答案唯一是 <strong>A. To wonder</strong>（引导读者去惊叹、思索与追问！）。",
                ],
            ),
            example(
                "Ch.16–18 高失分率三道雨课堂原题精析（Ch.17 #2–#3 / Ch.18 #1–#2 / Ch.18 #4）",
                p(
                    "①【Ch.17 #2】Krakauer and his two friends discover a _________ which helps them to cross the Teklanika river. (A. bridge / B. trail / C. cable / D. low point)<br>"
                    "②【Ch.18 #1】Krakauer assumes that the potato seeds were mistaken for _______. (A. hemlock / B. a poison berry / C. a sweet pea plant / D. none)<br>"
                    "③【Ch.18 #4】What is the purpose of the story? (A. To wonder / B. To entertain / C. To persuade / D. To inform)"
                ),
                "三道题精准打击“印象模糊派”——背牢原词 <code>cable</code>、<code>sweet pea plant</code>、<code>To wonder</code>，考场 1 秒得分！",
                [
                    "<strong>① 选【C. cable】</strong>：峡谷咽喉处的水文测量站（<code>gauging station</code>）在河面架设了一根跨河钢缆（<strong>cable</strong>），上面挂着铝制手摇吊篮（<code>aluminum tram</code>），绝不是普通桥梁（bridge）或浅滩（low point）！",
                    "<strong>② 选【C. a sweet pea plant】</strong>：克里斯携带的《可食用植物指南》里，野生马铃薯（<code>Hedysarum alpinum</code>）与有毒的野生甜豌豆（<strong>sweet pea</strong>，<code>Hedysarum mackenzii</code>）外形极其相似！早期版本 Krakauer 曾怀疑误食甜豌豆，后修订聚焦于野生马铃薯种子上的致命霉菌（Ch.18 #2 选 A），但 #1 专门考“误认成哪种植物”，锁死 <strong>C. a sweet pea plant</strong>！",
                    "<strong>③ 选【A. To wonder】</strong>：作者并不打算简单说教（persuade）或娱乐消遣（entertain），而是通过对克里斯充满矛盾与悲剧美的一生展开追寻，激发读者对人性、自由、自然与生命的深沉追问与惊叹——<strong>A. To wonder</strong>！",
                ],
                "附检 Ch.17 #5 历史人物类比：<code>Sir John Franklin</code>（约翰·富兰克林爵士）＝19 世纪因低估北极严酷环境、傲慢准备不足导致 <strong>140 人丧生</strong>的英国探险家，Krakauer 用他反衬克里斯并非历史上唯一轻视极地自然威力的理想主义者！",
                tag="雨课堂原题·终局扫雷",
            ),
            warn(
                "Ch.16–18 必防 3 处冷门拼写/词义雷",
                [
                    "<strong><code>thawing muck</code>（Ch.16 #4）</strong>：<code>thaw</code>＝解冻，<code>muck</code>＝泥沼烂泥；5 月阿拉斯加冻土化冻成沼泽，令他向西探路寸步难行而折返！",
                    "<strong><code>gauging station</code>（Ch.17 #1）</strong>：水文测量站（位于峡谷咽喉处 <code>in the throat of the canyon</code>），千万别误选成 <code>hut / cottage / tourist center</code>！",
                    "<strong><code>sleep in the bus</code>（Ch.17 #6）</strong>：Krakauer 和两位伙伴深夜聊了很久克里斯，但出于敬畏与心理冲击，他们<strong>拒绝睡在 142 号巴士里</strong>！",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>十六顺车斯塔基，雪厚缺果买植书，西陷泥沼悔杀鹿，七月河涨断归途；十七水文钢缆篮，缺图饮恨富兰克，拒睡巴士驯鹿疑；十八误认甜豌豆，霉菌夺命不能走，全书旨意 To wonder！</strong>"),
            ),
        ),
        section(
            "eiv-ch7-s2",
            "第二讲：《Into the Wild》英译中压轴第 10 段（托尔斯泰幸福观）精讲 + 10 段总复盘",
            "英译中10",
            intuition(
                "全书最温柔动人的一段话：克里斯在生命最后时刻划下的托尔斯泰名言，藏着怎样的语法架构？",
                [
                    "英译中压轴<strong>第 10 段（<code>e4-trans-10</code>）</strong>是俄国大文豪列夫·托尔斯泰《家庭幸福（Family Happiness）》中的传世名言，被克里斯在阿拉斯加荒野里郑重划线并批注——它直接映照出克里斯在孤寂荒野中的心灵觉醒：真正的幸福不是孤芳自赏，而是乡间宁静生活、行善助人、有意义的工作、自然音乐以及<strong>对邻人的爱</strong>！",
                    "别看它读起来温情脉脉，语法上其实暗藏一个超级长的<strong>“三层名词性排比 + 嵌套双重定语从句（<code>to whom... and who...</code>）+ 破折号 <code>such is</code> 倒装收束”</strong>大长句！吃透这一段，再加上下面的<strong>必背 10 段总复盘速查表</strong>，期末 15 分英译中直接稳拿 14+ 分！",
                ],
            ),
            principle(
                "压轴第 10 段语法解剖图 + 期末必背 10 段英译中“采分绝杀总表”",
                [
                    diagram(
                        "压轴第 10 段超级长句“三段排比 + 嵌套定语 + such is 收束”解剖图",
                        r"""
主句起笔：I have lived through much, and now I think I have found [what is needed for happiness].
          （我已经经历很多，现在我觉得我已经找到幸福所需要的东西。）

超级排比长句（三大并列生活画卷，最后由 —— such is my idea of happiness 倒装总收！）：
  [画卷① 隐居与行善] A quiet secluded life in the country,
                      with the possibility of being useful to [people]
                          ├─ (定从1) to whom it is easy to do good,
                          └─ (定从2) and who are not accustomed to have it done to them;
                      ──▶ 在乡间过着宁静的隐居生活，能够帮助那些你很容易就能对他们行善、
                          而他们又不习惯受人恩惠的人；
  [画卷② 有用的工作] then work [which one hopes may be of some use];
                      ──▶ 从事一份有望有所价值的工作；
  [画卷③ 自然与爱]   then rest, nature, books, music, love for one's neighbor
                      ──▶ 再有休息、自然、图书、音乐、对邻人的爱
  [破折号终极收束]   —— such is my idea of happiness.
                      ──▶ ——这就是我的幸福观。
""",
                        "核心突破口：it done to them 中的 it 回指前面的 good（行善/恩惠），合译为“不习惯受人恩惠”！",
                    ),
                    table(
                        ["段号", "主题标签", "1 秒识别首句锚点", "核心语法与必背采分关键词（10 选 3 通杀！）"],
                        [
                            ["<strong>段 1</strong>", "荒野与幻想", "<code>Gallien wondered...</code>", "<code>lower forty-eight</code>（南边48州）；<code>a magnet for</code>（对…有吸引力）；<code>the bush</code>（荒野）；<code>however</code> 隔定语"],
                            ["<strong>段 2</strong>", "毕业与自由", "<code>The trip was to be an odyssey...</code>", "<code>as he saw it</code>（插入语）；<code>unencumbered, emancipated</code>；三个 <code>a world</code> 回指同一窒息世界"],
                            ["<strong>段 3</strong>", "西行改名", "<code>Driving west out of Atlanta...</code>", "<code>one in which</code> 回指新生活；<code>unfiltered experience</code>；<strong><code>No longer would he answer to</code> 倒装</strong>"],
                            ["<strong>段 4</strong>", "Charlie 评价", "<code>\"Nice guy, yeah...\"</code>", "口语省略主语补全；<code>Temperamental / moody</code>；<code>complexes</code>（心结）；保留寻觅停顿反复"],
                            ["<strong>段 5</strong>", "伦敦影响", "<code>McCandless had been infatuated...</code>", "三并列归入 <code>all of it</code>；<code>the great unwashed</code>（下层民众）；三部书名号；<code>more to do with A than B</code>"],
                            ["<strong>段 6</strong>", "逃避亲密", "<code>McCandless was thrilled...</code>", "双 <code>relieved</code> 展开；<code>messy emotional baggage</code>；<strong><code>keep... at arm's length</code>（保持距离）</strong>；<code>flitting out</code>"],
                            ["<strong>段 7</strong>", "独处与社交", "<code>Even though McCandless rebuffed...</code>", "<code>advances</code>（追求）；<code>no recluse / hermit</code>（非隐士）；<strong><code>storing up company</code>（储备伙伴）</strong>"],
                            ["<strong>段 8</strong>", "道德双标", "<code>Children can be harsh judges...</code>", "<code>grant clemency</code>（宽恕仁慈）；<strong><code>didn't... everyone</code>（部分否定）</strong>；<code>incorrigible philanderer</code>"],
                            ["<strong>段 9</strong>", "地图空白", "<code>One of McCandless's friends...</code>", "<code>cross-country</code>（越野赛跑）；<code>more... than...</code> 意译；<code>uncharted country</code>；末尾双重否定加强"],
                            ["<strong>段 10</strong>", "托氏幸福观", "<code>I have lived through much...</code>", "<code>secluded life</code>（隐居）；<code>to whom... and who...</code>（行善与受恩）；<code>such is</code> 破折号总收束"],
                        ],
                    ),
                ],
            ),
            derivation(
                "压轴第 10 段完整原文与官方满分译文对照默译",
                [
                    "<strong>【第 10 段原文】</strong><code>I have lived through much, and now I think I have found what is needed for happiness. A quiet secluded life in the country, with the possibility of being useful to people to whom it is easy to do good, and who are not accustomed to have it done to them; then work which one hopes may be of some use; then rest, nature, books, music, love for one's neighbor—such is my idea of happiness.</code>",
                    "<strong>【官方参考译文】</strong>我已经经历很多，现在我觉得我已经找到幸福所需要的东西。在乡间过着宁静的隐居生活，能够帮助那些你很容易就能对他们行善、而他们又不习惯受人恩惠的人；从事一份有望有所价值的工作；再有休息、自然、图书、音乐、对邻人的爱——这就是我的幸福观。",
                ],
                ordered=False,
            ),
            example(
                "第 10 段核心嵌套定语从句病句急诊室（反面教材 → 满分译文）",
                p(
                    "原句难点片段：<code>A quiet secluded life in the country, with the possibility of being useful to people to whom it is easy to do good, and who are not accustomed to have it done to them; then work which one hopes may be of some use; ...—such is my idea of happiness.</code>"
                ),
                "重点消灭两大翻译腔炸弹：① <code>with the possibility of being useful to</code> 化静为动（绝不译“带着对人们有用的可能性”！）；② 还原 <code>have it done to them</code> 里的代词 <code>it</code>（指代 <code>good</code>＝恩惠/善举）！",
                [
                    "<strong>反面病句（直译惨案）</strong>：“一个安静偏僻的乡村生活，带着对那些做善事容易以及不习惯让它被做在他们身上的人们有用的可能性；然后一个人希望可能有点用的工作……”——彻底读不懂！",
                    "<strong>逐步改写推演</strong>：<br>① <code>A quiet secluded life in the country</code> 补动词化静为动 → “在乡间过着宁静的隐居生活”；<br>② <code>with the possibility of being useful to people</code> 动词化 → “能够帮助那些……的人”；<br>③ 并列双重定语 <code>to whom it is easy to do good, and who are not accustomed to have it done to them</code> → “你很容易就能对他们行善、而他们又不习惯受人恩惠（的人）”；<br>④ <code>then work which one hopes may be of some use</code> 补动词“从事”→ “从事一份有望有所价值的工作”；<br>⑤ <code>—such is my idea of happiness</code> → “——这就是我的幸福观。”",
                    "<strong>考场满分译文</strong>：<strong>在乡间过着宁静的隐居生活，能够帮助那些你很容易就能对他们行善、而他们又不习惯受人恩惠的人；从事一份有望有所价值的工作；再有休息、自然、图书、音乐、对邻人的爱——这就是我的幸福观。</strong>",
                ],
                "10 段终极自测法：遮住上面总表的第 4 列，对着 10 个首句锚点一口气说出每段的核心语法陷阱和 3 个必背难词，全部秒答即代表期末 15 分英译中已稳如磐石！",
                tag="压轴第10段·全10段闭环",
            ),
            warn(
                "第 10 段与英译中大题考场 3 大避坑提醒",
                [
                    "<strong><code>secluded</code> 别认错成 <code>excluded</code></strong>：<code>secluded</code>＝隐蔽的、隐居的、远离尘嚣的；官方译为<strong>宁静的隐居生活</strong>！",
                    "<strong><code>have it done to them</code> 切勿留着“它”字不翻译</strong>：这里的 <code>it</code> 指前面的 <code>good</code>（善行/恩惠），直接还原意译为<strong>受人恩惠</strong>才通顺自然！",
                    "<strong>标点与书名号采分细节</strong>：全 10 段里凡遇到书名（第 5 段《野性的呼唤》《白牙》《北方的奥德赛》）、破折号（第 2、5、6、9、10 段）与引语双引号（第 4、7、9 段），务必工整标出，卷面印象分瞬间拉满！",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>十段托氏幸福观，乡间隐居乐行善，不惯受恩方显贵，有价工作配自然，图书音乐邻人爱，<code>such is</code> 总收幸福篇！</strong>"),
            ),
        ),
        section(
            "eiv-ch7-s3",
            "第三讲：“Happiness only real when shared”与荒野巴士象征——终局情节如何扭转全书评价",
            "主题升华",
            intuition(
                "为什么全书最动人的一句话，是克里斯临终前在《日瓦戈医生》页边写下的 5 个英文单词？",
                [
                    "如果克里斯到死都沉浸在“独行荒野、厌弃人类”的执念里，《Into the Wild》只会是一个偏执狂的悲剧；真正让这部作品成为全球现象级经典、也让期末话题讨论充满辩证张力的，是克里斯在阿拉斯加最后几周里的<strong>思想转向（Mental Transformation）</strong>！",
                    "读完托尔斯泰《家庭幸福》（第 10 段！）和帕斯捷尔纳克《日瓦戈医生》后，曾经拼命逃离亲密关系的克里斯，在书页空白处用工整的大写字母写下了震动千万读者的领悟——<strong><code>HAPPINESS ONLY REAL WHEN SHARED</code>（唯有分享，幸福才真实！）</strong>，并随即在 7 月收拾行囊、动身重返人类社会！",
                ],
            ),
            principle(
                "终局三大思辨母题解析（直接赋能话题讨论 #8 / #9 / #10！）",
                [
                    table(
                        ["终局核心思辨命题", "前后对比 / 双重象征维度", "必须引用的原著硬核铁证"],
                        [
                            [
                                "<strong>① 荒野动机的演变（话题 #8）</strong>",
                                "• <strong>前期（逃离与浪漫幻想）</strong>：受杰克·伦敦文学浪漫影响（段 5）+ 渴望寻找“地图空白”（段 9）+ 逃离虚伪的家庭与物质过度世界（段 2）<br>• <strong>后期（孤独极限与觉醒回归）</strong>：1992 年 7 月亲身体验饥饿、猎杀驼鹿的愧疚（Ch.16）与极度孤独后，写下“唯有分享，幸福才真实”，<strong>主动收拾行囊试图重返社会</strong>（Ch.16）！",
                                "段 5（伦敦虚构浪漫）、段 9（地图空白）、段 10（托氏幸福观）、Ch.16 7 月返程受阻于 Teklanika 河",
                            ],
                            [
                                "<strong>② 废弃 142 号巴士的双重象征（话题 #9）</strong>",
                                "• <strong>第一重（自由与独处的避风港）</strong>：克里斯称它为“Magic Bus（神奇巴士）”，是远离消费主义与社会束缚的诗意精神家园；<br>• <strong>第二重（工业文明遗留物与命运囚笼）</strong>：极其讽刺的是，他标榜“彻底脱离文明”，赖以遮风挡雨的却正是<strong>建筑工人遗弃的工业铁壳</strong>（Ch.2）；更惨烈的是，7 月渡河失败被迫折返后，这辆曾象征绝对自由的巴士，彻底异化为困死他的<strong>孤绝囚笼</strong>！",
                                "Ch.2 巴士来历（建筑工人宿舍→猎人庇护所）、Ch.16 渡河失败折返巴士、Ch.17 距水文站吊篮仅咫尺之遥",
                            ],
                            [
                                "<strong>③ 英雄 vs. 鲁莽冒险者（压轴话题 #10）</strong>",
                                "• <strong>绝不搞“结果倒推论”</strong>：不能因为他最终不幸离世，就把他全部初衷与善意都贬成一无是处的蠢行；<br>• <strong>黄金拆解刀法：把“动机品格”与“风险准备”彻底拆开评价！</strong><br>  - 动机层面：捐出积蓄、勤恳自立、真诚待友、勇敢追寻本真，闪耀理想主义微光；<br>  - 方法层面：轻视 Gallien 劝阻、拒带地形图与充足装备、过度迷信少粮生存，暴露年轻人的傲慢与野外风险管理严重失当！",
                                "Ch.1 忽视 Gallien 警告、Ch.3/5 勤奋可靠、Ch.4 科罗拉多河轻敌、Ch.16–17 缺乏地形图致无法使用钢缆吊篮",
                            ],
                        ],
                    ),
                ],
            ),
            diagram(
                "Magic Bus 142 象征意义“自由 → 困境”悲剧转化轨迹",
                r"""
  [1992年4月 · 初抵巴士]                        [1992年7–8月 · 渡河受阻折返]
  "Magic Bus"（神奇巴士）                      冰冷铁壳（孤绝囚笼）
   ├─ 主观象征：逃离物质社会的理想家园          ├─ 现实讽刺：本身仍是人类工业文明的遗留庇护所
   └─ 精神意义：纯粹独处与自我证明的舞台        └─ 悲剧转化：自由的起点最终沦为饥饿失能的终点
                                                   ★ 但临终领悟 "Happiness only real when shared"
                                                     为悲剧赋予了超越死亡的精神成长弧光！
""",
                "写话题 #9（废弃巴士象征）只要把“文明遗留物讽刺 + 自由向困境转化”这两层写透，阅卷老师必定给高分！",
            ),
            derivation(
                "“动机与方法二分法”——攻克一切争议人物评价题的万能降维打击招",
                [
                    "<strong>第一招：破除二选一陷阱</strong>。遇到“他是英雄还是鲁莽的冒险者？”这类非黑即白提问，绝不傻傻地单边站队“他是大英雄”或“他就是个蠢蛋”，开篇亮出高阶辩证立场：<strong>“克里斯既非完美英雄，也非一无是处的莽夫，而是一位动机纯粹却严重低估自然风险的理想主义者。”</strong>",
                    "<strong>第二招：正反两段各甩 2 个铁证</strong>。肯定段用“捐款、粮仓与麦当劳踏实打工、临别弹琴、Ch.16 觉醒返程”；批判段用“忽视 Gallien 装备忠告、拒带地形图、因科罗拉多河侥幸产生过度自信”。",
                    "<strong>第三招：批判“结果论”升华格局</strong>。结尾亮出金句：“若仅凭悲剧结局便全盘否定其全部选择，会遮蔽他精神成长的真实价值；唯将高尚的探索动机与失当的风险管理拆开审视，方能得出公允而有警示意义的评价。”",
                ],
            ),
            example(
                "终局主题实战：话题 #9《废弃巴士象征什么？》260 字高分范文拆解",
                p("【话题讨论 #9（8 分 · 中文不少于 200 字）】废弃巴士（Magic Bus）在书中象征什么？"),
                "严格落实考纲给的核心破题线索：“一面是独处的家，一面是文明留下的庇护所；结合返程受阻，写出自由与困境之间的转化。”",
                [
                    "<strong>【第 1 段 · 明确双重象征立场（48 字）】</strong>阿拉斯加荒野中的 142 号废弃巴士并非单一的浪漫符号，它既象征着克里斯追求绝对自由的精神家园，又暗含着文明庇护与孤绝困境交织的深刻讽刺。",
                    "<strong>【第 2 段 · 双重含义与原著铁证（135 字）】</strong>一方面，初入荒野时，克里斯欣喜地称之为“神奇巴士”，这辆远离现代消费与家庭束缚的废弃车厢成为他实现独处理想的避风港。但另一方面，正如第 2 章交代的，这辆巴士本是修路工人遗留的工业产物；克里斯宣称彻底告别人类社会，却依然依靠文明留下的铁壳遮风挡雨。更富悲剧性的是，第 16 章他决定重返社会却因 Teklanika 河暴涨受阻，被迫退回巴士后，自由的港湾瞬间异化为困死他的绝境牢笼。",
                    "<strong>【第 3 段 · 回应反方与主题升华（80 字）】</strong>有人将巴士单纯视为荒野浪漫主义的丰碑，但这忽视了其背后“自由向困境转化”的残酷警示：人类终究难以彻底割裂与社会及自然的边界，唯有敬畏自然与珍视联结，自由才不致沦为自我放逐。",
                    "<strong>验收统计</strong>：全文 <strong>263 字</strong>，紧扣 Ch.2 + Ch.16 双情节，结构工整、思辨力拉满，稳拿 <strong>8 分</strong>！",
                ],
                "联动检查：本讲产出的三块终局论据（Ch.16 返程觉醒、巴士双重象征、动机与方法二分法）直接打通了 Ch.8 十大思辨话题的最后三道压轴大题（#8、#9、#10）！",
                tag="终局思辨·8分示范",
            ),
            warn(
                "谈论终局情节的 2 大审题避坑点",
                [
                    "<strong>切忌把克里斯描写成“求死/自杀”</strong>：Ch.16 他明确准备重返文明世界、贴出 S.O.S. 求救纸条求生，Ch.2 #5 排除了 Suicide，因此他不是自杀，而是低估环境风险与食物中毒/饥饿酿成的悲剧！",
                    "<strong>引用 Ch.16–17 讽刺细节要精准</strong>：阻断他返程的河流叫 <strong>Teklanika River</strong>，他缺的救命神器是<strong>详细地形图（topographic map）</strong>，河对岸不远处有水文测量站和钢缆吊篮。",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>荒野终局藏反转，七月欲归河阻断；巴士本是文明壳，自由异化变囚栏；分享方知幸福真，动机方法分两谈，莫以结局全盘判！</strong>"),
            ),
        ),
    ],
}
