# -*- coding: utf-8 -*-
"""《大学英语（翻译）》精讲模块：Unit 4–5（ch=3, 4，共 6 讲）"""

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

CHAPTERS_U4_5: dict[int, list[dict]] = {
    # =========================================================================
    # CH 3 · Unit 4 直译意译：传神达意
    # =========================================================================
    3: [
        section(
            "et-ch3-s1",
            "第一讲：直译 ≠ 逐字死译，意译 ≠ 随意胡译——边界辨析与音译演变",
            "概念辨析",
            intuition(
                "零基础直觉：把“直译、死译、意译、胡译”放进一把刻度尺里看！",
                [
                    "很多同学一直有个天大误会：以为“直译”就是把每个英语单词按顺序生硬翻译成汉字（比如把 <code>How old are you?</code> 翻成“怎么老是你”），把 <code>white wine</code> 翻成“白酒”，把 <code>restroom</code> 翻成“休息室”。错！教材 Unit 4 开宗明义怒批：<strong>那些根本不是直译，而是不近情理的死译与荒唐的误译！</strong>",
                    "真正健康的翻译都在一条“中间大道”上走：左边如果走过头，死抠字面不管意思，就掉进<strong>死译 / 误译</strong>的深沟；右边如果走过头，抛开原文胡乱添油加醋（比如把 <code>lying on one's back</code> 吹成“袒腹高卧”），就掉进<strong>胡译 / 杜撰</strong>的深沟！",
                    "只有在“准确忠实、汉语通顺”的大前提下：<strong>既保留原文内容，又保留原文形式结构与比喻形象的，才叫直译</strong>；<strong>因文化或表达差异必须舍弃字面形象、只传达核心真意的，才叫意译</strong>。",
                ],
            ),
            principle(
                "核心辨析：直译、死译/误译、意译、胡译与音译的动态演变",
                [
                    table(
                        ["翻译类别", "科学定义与特征", "教材 Unit 4 经典原例", "考场判定关键点"],
                        [
                            [
                                "<strong>直译</strong>（Literal Translation）",
                                "在汉语语法和习惯允许前提下，<strong>同时保留原文内容、形式与比喻形象</strong>。",
                                "<code>armed to the teeth</code>（武装到牙齿）、<code>crocodile tears</code>（鳄鱼的眼泪）、纸老虎（<code>paper tiger</code>）、丢脸（<code>lose face</code>）",
                                "保留原比喻意象（牙齿/鳄鱼/纸老虎）且译文通顺易懂。",
                            ],
                            [
                                "<strong>死译 / 误译</strong>（Word-for-word / Mistranslation）",
                                "望文生义、机械逐字对译，曲解原意或违背汉语逻辑。",
                                "<code>white wine</code>→白酒（正：<strong>白葡萄酒</strong>）；<code>restroom</code>→休息室（正：<strong>洗手间/公厕</strong>）；<code>lying on one's back</code>→躺在背上（正：<strong>仰卧</strong>）",
                                "单选原题（<code>eng-s26</code> / <code>s29</code>）！切勿把误译当成“直译”。",
                            ],
                            [
                                "<strong>意译</strong>（Free Translation）",
                                "因文化典故或习惯差异，<strong>摆脱原文字面形象与句式，传神传达核心意思</strong>。",
                                "<code>Adam's apple</code>（喉结）、<code>rain cats and dogs</code>（倾盆大雨）、<code>love me, love my dog</code>（爱屋及乌）、<code>Wet paint</code>（<strong>油漆未干</strong>）、<code>a white elephant</code>（<strong>大而无用的累赘</strong>）",
                                "字面形象（苹果/猫狗/白象/湿油漆）消失或替换，只传真意。",
                            ],
                            [
                                "<strong>胡译 / 随意杜撰</strong>",
                                "借“意译”之名无中生有、篡改增删原文事实。",
                                "<code>lying on one's back</code>→袒腹高卧（原文根本没说“袒腹”与“高卧”！）",
                                "教材 P51 经典反例：正译应为分寸恰当的<strong>仰卧</strong>。",
                            ],
                            [
                                "<strong>音译</strong>（Transliteration）",
                                "按原文读音转写，常用于文化专名、新外来词，但会<strong>随时代与文化影响力动态演变</strong>。",
                                "淘汰音译：德先生→<strong>民主</strong>、赛先生→<strong>科学</strong>、水门汀→<strong>水泥</strong>；新兴音译：<code>yin / yang / kowtow / mantou / tofu / gongfu movies</code>",
                                "判断原题（<code>eng-j13</code>）：音译<strong>并非</strong>一成不变！",
                            ],
                        ],
                    ),
                ],
            ),
            diagram(
                "翻译尺度光谱图：远离“死译”与“胡译”两端深渊",
                r"""
 [错误左深渊]            [合格双轨区：忠实且通顺]            [错误右深渊]
   死译/误译      ◀────  直译（保意象） ←→ 意译（传真意）  ────▶  胡译/乱译
  "躺在背上"              "一石二鸟"       "仰卧/一举两得"       "袒腹高卧"
  "白酒/休息室"           "武装到牙齿"     "油漆未干"            无中生有添情节
""",
                "口诀：直译意译都是好译法，死译胡译全是不及格！",
            ),
            derivation(
                "直译与意译的“三步决断流程”",
                [
                    "<strong>Step 1：能直译就先试直译（保留异域风情）</strong>。检查原文比喻（如 <code>crocodile tears</code>、<code>armed to the teeth</code>）直译过来后，中国读者能不能立刻秒懂？能懂且不拗口，优先直译！",
                    "<strong>Step 2：直译会引起误解或文化隔阂时，果断转意译</strong>。例如 <code>Do you see any green in my eye?</code> 直译“你看见我眼里有绿吗？”读者一头雾水（英语 <code>green</code> 喻指幼稚、没经验），必须意译为<strong>“你以为我是好欺骗的吗？”</strong>",
                    "<strong>Step 3：严守忠实底线，绝不添油加醋</strong>。意译不是写作文，比如 <code>lying on one's back</code> 改成“仰卧”恰到好处，绝不能脑补成“袒腹高卧”。",
                ],
            ),
            example(
                "教材 Unit 4 经典词句辩误四连击（<code>eng-s26</code> / <code>s27</code> / <code>s29</code> / <code>s31</code>）",
                p(
                    "请精准判断以下 4 处表达的恰当译法与陷阱类型：<br>"
                    "① <code>white wine</code> 与 <code>restroom</code><br>"
                    "② <code>Do you see any green in my eye?</code><br>"
                    "③ <code>lying on one's back</code><br>"
                    "④ <code>Wet paint</code>"
                ),
                "四道题全部来自期末单选题库！逐个区分“死译/误译”、“恰当意译”与“胡译”的边界。",
                [
                    "<strong>① 误译辨析</strong>：<code>white wine</code> 是<strong>白葡萄酒</strong>（中国白酒叫 <code>Chinese spirits / baijiu</code>），<code>restroom</code> 是<strong>洗手间 / 公共厕所</strong>（绝不是“休息室”）。把它们译成“白酒/休息室”属于典型的<strong>荒唐误译（死译）</strong>，绝不是“直译”。",
                    "<strong>② 习语意译</strong>：英语里 <code>green</code> 常隐喻“生嫩、幼稚、好糊弄”（如 <code>green hand</code>＝新手），故教材 Unit 4 意译例 6 将全句传神译作：<strong>“你以为我是好欺骗的吗？”</strong>",
                    "<strong>③ 分寸拿捏</strong>：<code>lying on one's back</code> 译“躺在背上”＝死译；译“袒腹高卧”＝胡译；最准确贴切的是<strong>仰卧</strong>（对比：俯卧是 <code>lying on one's stomach / face down</code>）。",
                    "<strong>④ 公共标语意译</strong>：<code>Wet paint</code> 直译“湿油漆”不符合中文告示交际习惯，必须意译为<strong>“油漆未干”</strong>（或“当心别碰”），才符合汉语公示语规范。",
                ],
                "扩展标语意译练习：<code>Keep off the grass</code>→请勿践踏草坪（不译“远离草”）；<code>Mind your head</code>→当心碰头（不译“在意你的头”）。",
                tag="教材原例·单选四连",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    "<strong>判断题原题（<code>eng-j11</code>）</strong>：“所谓‘直译’就是严格按照字对字、词对词的方式机械翻译原文”→ 果断判<strong>错（涂 B）</strong>！直译 ≠ 逐字死译。",
                    "<strong>判断题原题（<code>eng-j13</code>）</strong>：“音译一经确定就永远固定不变，例如 democracy 和 science 至今仍主要使用‘德先生’‘赛先生’”→ 果断判<strong>错（涂 B）</strong>！音译会随时代与文化影响力演变。",
                    "<strong><code>a white elephant</code> 勿望文生义</strong>：源自古代暹罗国王赏赐给不受宠大臣的白象（饲养费极高又不能干活），意译为<strong>大而无用的东西 / 昂贵的累赘</strong>，属于<strong>意译法</strong>（<code>eng-j32</code> 判对）。",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>直译保形象，绝非逐字死；意译传真意，绝非胡乱编；白葡非白酒，仰卧莫袒腹，音译随时代，德赛变民主！</strong>"),
            ),
        ),
        section(
            "et-ch3-s2",
            "第二讲：直译 vs. 意译的相对性、文体选择与“标签张冠李戴”排雷",
            "考场判断",
            intuition(
                "零基础直觉：期末判断题 90% 的“阴险大坑”长什么样？",
                [
                    "老师在课堂上专门放出过一道“期末随机真题示例 #5”，全班一半同学都中了招：<br><code>“Every life has its roses and thorns.” 直译为：生活总是有苦有乐，甘苦参半。</code>（判断对错）",
                    "很多同学一看：“哇，‘生活总是有苦有乐，甘苦参半’翻得太优美、太准确啦！打勾选对（A）！”——啪，1 分没了！为什么？<strong>译文确实是教材原版满分译文，但题干偷偷把【意译】两个字改成了【直译】！</strong>",
                    "记住一条铁律：做翻译判断题，<strong>既要查“译文对不对”，更要拿着放大镜死盯题干里的“技术标签词”</strong>——直译 vs 意译、正说反译 vs 反说正译、部分否定 vs 全部否定，出题人最爱搞“张冠李戴”！",
                ],
            ),
            principle(
                "教材 Unit 4 核心对照：直译/意译相对性全表 + 文体适用规律",
                [
                    "教材指出，直译和意译并不是绝对对立的，同一句话往往既有合格直译，也有传神意译，具体取舍取决于<strong>表达效果与文体类型</strong>：",
                    table(
                        ["教材原句 / 高频考例", "直译版本（保留原字面意象）", "意译版本（舍弃/替换原意象）", "考场标签雷区"],
                        [
                            [
                                "<code>Kill two birds with one stone.</code>（P48–49）",
                                "<strong>一石二鸟</strong>（保留 stone & birds）",
                                "<strong>一箭双雕</strong>（换了比喻） / <strong>一举两得</strong>（抛开比喻）",
                                "单选原题（<code>eng-s28</code>）：<strong>一箭双雕属于意译</strong>，不是直译！",
                            ],
                            [
                                "<code>Every life has its roses and thorns.</code>（例 11，<strong>课堂原例 #5！</strong>）",
                                "<strong>每个人的生活都既有玫瑰，又有荆棘。</strong>",
                                "<strong>生活总是有苦有乐，甘苦参半。</strong>",
                                "题干若说“直译为：甘苦参半”→ <strong>必判错（B）！</strong>",
                            ],
                            [
                                "<code>Valuables left in full view can be an open invitation to theft.</code>（例 10）",
                                "把贵重物品放在显眼处，等于是给小偷发请帖。",
                                "<strong>应妥善保管贵重物品，以防被盗。</strong>",
                                "判断原题（<code>eng-j12</code>）：题干说“意译为妥善保管……”→ <strong>判对（A）！</strong>",
                            ],
                            [
                                "<code>burn the midnight oil</code>（课外高频 <code>eng-j33</code>）",
                                "（字面：烧午夜的油——不通顺）",
                                "<strong>熬夜学习 / 挑灯夜战</strong>（舍弃了 midnight oil 原意象）",
                                "题干若说“直译为熬夜学习”→ <strong>必判错（B）！</strong>",
                            ],
                        ],
                    ),
                    "<strong>文体选择黄金法则（Unit 4 思考与练习 P52，单选 <code>eng-s30</code> 原题！）</strong>：<br>① <strong>文献类（法律/条约/科技文献）与新闻报道</strong>：重在准确传达事实、条款与客观信息，<strong>多采用直译</strong>；<br>② <strong>诗歌散文、戏剧电影、小说传记等以情动人的文学艺术作品</strong>：重在再现原文意境、韵味与审美情趣，<strong>多采用意译</strong>。",
                ],
            ),
            derivation(
                "3 秒识破“直译 / 意译张冠李戴”判断题（双核验法）",
                [
                    "<strong>第一核：查译文含义是否忠实</strong>。先看汉语译文有没有明显错义（如把“白葡萄酒”写成“白酒”），有错直接判错。",
                    "<strong>第二核：用“意象留存检测仪”核验标签</strong>。把原文的核心具体名词（<code>stone / birds</code>、<code>roses / thorns</code>、<code>open invitation</code>、<code>midnight oil</code>、<code>white elephant</code>）圈出来，再看中文译文里<strong>这些具体事物还在不在</strong>：",
                    "<strong>判定公式</strong>：原文意象<strong>原样保留</strong>（石→石，鸟→鸟，玫瑰→玫瑰）＝<strong>直译</strong>；原文意象<strong>消失或被换成了中国典故</strong>（石鸟→箭雕/两得，玫瑰荆棘→苦乐，发请帖→妥善保管，午夜油→熬夜）＝<strong>意译</strong>！只要译法与题干标签不符，立刻判<strong>错（涂 B）</strong>！",
                ],
            ),
            example(
                "课堂原例 #5 + 课内例 10 终极对比演练",
                p(
                    "请分别判断以下三道题的对错（对涂 A，错涂 B）并给出严格理由：<br>"
                    "① “<code>Every life has its roses and thorns.</code>” 直译为：生活总是有苦有乐，甘苦参半。<br>"
                    "② “<code>Valuables left in full view can be an open invitation to theft.</code>” 意译为：应妥善保管贵重物品，以防被盗。<br>"
                    "③ 将 “<code>Kill two birds with one stone.</code>” 译成“一箭双雕”属于直译。"
                ),
                "拿出“意象留存检测仪”逐一比对原文核心意象与中文译文，不被译文是否好听迷惑！",
                [
                    "<strong>第①题判【错（B）】</strong>：原文意象是 <code>roses</code>（玫瑰）和 <code>thorns</code>（荆棘）。译文“生活总是有苦有乐，甘苦参半”把玫瑰与荆棘全部抽象化了，因此它是<strong>意译</strong>而非题干宣称的“直译”！（若要直译，应为“每个人的生活都既有玫瑰，又有荆棘。”）",
                    "<strong>第②题判【对（A）】</strong>：原文意象是 <code>an open invitation</code>（公开的请帖）。译文舍弃了“发请帖”的比喻，直接转成汉语公共提醒语“应妥善保管贵重物品，以防被盗”，确属教材例 10 标准<strong>意译</strong>，标签完全吻合！",
                    "<strong>第③题判【错（B）】</strong>：原文是 <code>one stone</code>（一石）和 <code>two birds</code>（二鸟）。“一箭双雕”把石头换成了箭、把鸟换成了雕，借用了中国本土成语形象，在教材 P48–49 明确划归<strong>意译</strong>！只有“一石二鸟”才是直译！",
                ],
                "举一反三：<code>Love me, love my dog.</code> → 直译“爱我就爱我的狗”；意译“爱屋及乌”（狗换成了屋和乌鸦，属于用汉语典故替代的意译！）。",
                tag="课堂原例·防坑必杀",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    "<strong>最易误判的“套译中国成语”</strong>：把英语习语套用成换了动物/器物的中国成语（如 <code>one stone two birds</code> → 一箭双雕、<code>love my dog</code> → 爱屋及乌），一律算<strong>意译</strong>，绝不算直译！",
                    "<strong>文体选择切勿反选</strong>：记牢“<strong>文献新闻多直译，诗词小说多意译</strong>”，新闻报道最讲究忠实客观，不能随意意译发挥。",
                    "<strong>判断题别被“优美译文”催眠</strong>：译文越优美流畅，越要警惕题干是不是故意把“意译”写成了“直译”！",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>意象原留叫直译，意象替换/消失叫意译；玫瑰荆棘变甘苦，一石二鸟换箭雕，标签错贴立判 B；新闻文献偏直译，诗词小说重意译！</strong>"),
            ),
        ),
        section(
            "et-ch3-s3",
            "第三讲：第 56 题必考热身全文精讲——《The Role of the Mass Media》",
            "56题必考",
            intuition(
                "全文脉络鸟瞰：欧洲一体化浪潮下的电视媒体与“求同存异”",
                [
                    "《The Role of the Mass Media（大众媒介的作用）》是教材 Unit 4「翻译热身练习」原文，同样位于<strong>期末第 56 题（15 分）五大必考池</strong>中！",
                    "这篇文章是一篇非常典型的<strong>欧洲政经评论演讲稿</strong>，句式大气、修辞饱满：第一段谈电视在欧洲剧变中连接各民族的空前作用；第二段用“80 个电视网至少 50% 亏损”的硬数据说明电视市场竞争惨烈；第三段提出创造“欧洲品牌”的战略口号——“合则生，分则亡”与“求同存异的联合”。",
                ],
            ),
            principle(
                "全文核心难点与高频采分句型总表",
                [
                    "本篇最集中考查的是<strong>否定前置倒装</strong>、<strong>同位语引出数据</strong>、<strong>超长动名词主语拆译</strong>以及<strong>格言口号传神意译（四字格！）</strong>：",
                    table(
                        ["原文难点片段", "语法与修辞玄机", "官方满分采分译法"],
                        [
                            [
                                "<code>overwhelmingly significant phase in European history</code>",
                                "<code>overwhelmingly</code> 表程度极高，切勿直译“压倒性地”",
                                "<strong>在欧洲这一极为重要的历史阶段</strong>",
                            ],
                            [
                                "<code>History and news become confused, and one's impressions tend to be a mixture of skepticism and optimism.</code>",
                                "<code>History and news</code> 增词补全为“历史事件与新闻报道”",
                                "<strong>历史事件与新闻报道变得混淆不清，人们对这一阶段的印象往往是一种既疑虑又乐观的混杂的感觉。</strong>",
                            ],
                            [
                                "<code>Television is one of the means by which these feelings are created and conveyed—and perhaps never before has it served so much to connect different peoples and nations...</code>",
                                "被动 <code>are created and conveyed</code> 转主动；<code>never before</code> 否定前置部分倒装；<code>peoples</code> 复数＝各民族",
                                "<strong>电视是引发和传递这些感觉的手段之一——在欧洲近来发生的事件中，它沟通了世界各民族和国家，其作用之大，可谓前所未有。</strong>",
                            ],
                            [
                                "<code>cannot be anything other than its peoples, their cultures and national identities</code>",
                                "<code>cannot be anything other than</code>＝固定强调结构“无非就是、只能是”",
                                "<strong>目前正在形成的欧洲无非就是欧洲各国人民、各国文化和各民族特性。</strong>",
                            ],
                            [
                                "<code>such a rich and hotly-contested market</code>",
                                "<code>rich</code> 在商业语境下不是“有钱的”，而是“利润丰厚的”；<code>hotly-contested</code>＝拼抢激烈的",
                                "<strong>参与这场利润如此丰厚、拼抢如此激烈的市场竞争</strong>",
                            ],
                            [
                                "<code>a fact underlined by statistics that show that out of eighty European television networks no less than 50% took a loss in 1989</code>",
                                "同位语 <code>a fact...</code> 独立拆成新句；<code>no less than</code>＝不下于；<code>took a loss</code>＝出现亏损",
                                "<strong>统计数字尤其说明了这一事实：在 80 个欧洲电视网中，1989 年出现亏损的不下 50%。</strong>",
                            ],
                            [
                                "<code>Creating a \"European identity\" that respects the different cultures and traditions which go to make up the connecting fabric of the Old Continent is no easy task...</code>",
                                "<strong>全篇最难长主语！</strong>嵌套两层定语从句，官方译文把最深层定语从句提前独立成句，再顺译主语！<code>Old Continent</code>＝欧洲大陆",
                                "<strong>不同的文化和传统将欧洲大陆连成一体，要创造出一种尊重这些不同文化和传统的“欧洲品牌”绝非易事，需要有一种战略选择——需要立足欧洲，为欧洲制作电视节目。</strong>",
                            ],
                            [
                                "<code>\"Unity we stand, divided we fall\" ... \"Unity in our diversity.\"</code>",
                                "经典英语格言意译为铿锵汉语凝练句式",
                                "<strong>“合则生，分则亡。”……“求同存异的联合”</strong>",
                            ],
                        ],
                    ),
                ],
            ),
            diagram(
                "第三段超长嵌套主语“剥壳拆译”流程图",
                r"""
原句双层嵌套结构：
  [Creating a "European identity"
      (that respects the different cultures and traditions
          (which go to make up the connecting fabric of the Old Continent))]
  is no easy task and demands a strategic choice — that of producing programs in Europe for Europe.

                ▼ 拆最深层定语前置 → 再出主语核心 → 破折号顺译 ▼

  ① 最深层先独立：不同的文化和传统将欧洲大陆连成一体，
  ② 核心主干跟进：要创造出一种尊重这些不同文化和传统的“欧洲品牌”绝非易事，需要有一种战略选择
  ③ 破折号精简意译：——需要立足欧洲，为欧洲制作电视节目。
""",
                "长主语嵌套两层定语从句时，先把最内层定语拎出来当背景前句，主句瞬间豁然开朗！",
            ),
            derivation(
                "《The Role of the Mass Media》完整官方参考译文（熟读背诵）",
                [
                    "<strong>【第 1 段】</strong>在欧洲这一极为重要的历史阶段谈论大众媒介的作用并非易事。历史事件与新闻报道变得混淆不清，人们对这一阶段的印象往往是一种既疑虑又乐观的混杂的感觉。电视是引发和传递这些感觉的手段之一——在欧洲近来发生的事件中，它沟通了世界各民族和国家，其作用之大，可谓前所未有。目前正在形成的欧洲无非就是欧洲各国人民、各国文化和各民族特性。",
                    "<strong>【第 2 段】</strong>显然，只有最大最灵活的电视公司才将能够参与这场利润如此丰厚、拼抢如此激烈的市场竞争。仅仅这一点就足以证明，要在电视行业里生存下来并非易事。统计数字尤其说明了这一事实：在 80 个欧洲电视网中，1989 年出现亏损的不下 50%。",
                    "<strong>【第 3 段】</strong>不同的文化和传统将欧洲大陆连成一体，要创造出一种尊重这些不同文化和传统的“欧洲品牌”绝非易事，需要有一种战略选择——需要立足欧洲，为欧洲制作电视节目。应对如此大规模的挑战，我们可以毫不夸张地说：“合则生，分则亡。”如果我不得不选择一个口号，那就选择“求同存异的联合”。",
                ],
                ordered=False,
            ),
            example(
                "热身压轴长句 + 格言意译实战演练",
                p(
                    "① <code>This alone demonstrates that the television business is not an easy world to survive in, a fact underlined by statistics that show that out of eighty European television networks no less than 50% took a loss in 1989.</code><br>"
                    "② <code>In dealing with a challenge on such a scale, it is no exaggeration to say \"Unity we stand, divided we fall\" and if I had to choose a slogan it would be \"Unity in our diversity.\"</code>"
                ),
                "句①盯住逗号后同位语 <code>a fact underlined by statistics...</code>，果断用句号断开并加冒号展开数据；句②把握 <code>no exaggeration to say</code>（毫不夸张地说）以及两大口号的传神意译。",
                [
                    "<strong>句①反面病句</strong>：“仅仅这一点证明了电视业务不是一个容易生存的世界，一个被显示 80 个欧洲电视网中不少于 50% 在 1989 年拿了损失的统计数据所强调的事实。”——典型把同位语和定语硬粘在一起，彻底沦为翻译腔！",
                    "<strong>句①步步重构</strong>：前半句切分：“仅仅这一点就足以证明，要在电视行业里生存下来并非易事。”后半句把 <code>a fact underlined by statistics</code> 变为主动句：“统计数字尤其说明了这一事实：”，冒号后顺译数据：“在 80 个欧洲电视网中，1989 年出现亏损的不下 50%。”",
                    "<strong>句②步步重构</strong>：<code>In dealing with a challenge on such a scale</code> → 应对如此大规模的挑战；<code>it is no exaggeration to say</code> 增添泛指主语“我们”→ 我们可以毫不夸张地说；两句经典口号切忌死译成“团结我们站，分裂我们倒”和“在我们多样性中的团结”，应意译为凝练有力的<strong>“合则生，分则亡。”</strong>与<strong>“求同存异的联合”</strong>！",
                ],
                "联动 Unit 4 汉译英《中国四大名著》（<code>eng-ce2</code>）：注意英文高分短语 <code>be of supreme artistic standards</code>（具有很高艺术水平）、<code>exert profound influences on</code>（深深影响）、<code>precious cultural heritage/relics</code>（宝贵文化遗产）。",
                tag="第56题必考实战",
            ),
            warn(
                "本篇考场必防 4 处细节扣分点",
                [
                    "<strong><code>peoples</code> 复数千万别译“人们”</strong>：<code>people</code> 不加 s 指人们，加 s 的 <code>peoples</code> 指<strong>各民族 / 各国人民</strong>！",
                    "<strong><code>Old Continent</code> 是专称</strong>：欧美语境中指<strong>欧洲大陆</strong>（对应美洲的 New World / New Continent），绝不能译“老旧大陆”。",
                    "<strong><code>connecting fabric</code> 避免生硬死译</strong>：不要译“连接织物”，动词化意译为“将欧洲大陆连成一体”。",
                    "<strong><code>no less than</code> 别译成“少于”</strong>：<code>no less than 50%</code> 是<strong>不下 50%（多达 50% 以上）</strong>，带有强调数量惊人的语气。",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>大众媒介谈欧洲，<code>peoples</code> 民族 <code>rich</code> 利丰；<code>a fact</code> 同位冒号拆，嵌套长主最深提，口号压轴“合则生、分则亡，求同存异大联合”！</strong>"),
            ),
        ),
    ],

    # =========================================================================
    # CH 4 · Unit 5 词类转换：流畅自然
    # =========================================================================
    4: [
        section(
            "et-ch4-s1",
            "第一讲：汉语“动词显著”铁律——名词、形容词、副词、介词转动词全解",
            "英静汉动",
            intuition(
                "零基础直觉：为什么英语像“静态照片”，汉语像“动作电影”？",
                [
                    "你一定听说过一个绝妙的汉语例句：<strong>“你叫我来给你干活。”</strong>——短短 8 个汉字里，居然一口气连用了“叫、来、给、干”整整四个动词！汉语天生是一门<strong>动词显著</strong>的语言，讲究动作一个接一个往前推，极具画面感与流动感。",
                    "英语恰恰相反：一个简单句里只能有一个合法谓语动词，所以英语发明了海量<strong>抽象名词（<code>sight / sound / emphasis / resistance</code>）、状态形容词（<code>suspicious / aware / confident</code>）、方位副词（<code>off / on / out</code>）和动态介词（<code>in search of / against / across</code>）</strong>来代替动作——这就是翻译界著名的<strong>“英静汉动”</strong>！",
                    "因此教材 Unit 5（P62）一锤定音：<strong>英译汉的词类转换最重要、最常见的一项，就是将英语的各种词类转换成汉语的动词！</strong>而且本单元堪称期末客观题超级大户——老师课堂展示的 5 道随机真题里，<strong>第 2 题和第 4 题居然全都出自 Unit 5！</strong>",
                ],
            ),
            principle(
                "英译汉“四大词类转汉语动词”全图谱（课内单选/判断必背原例）",
                [
                    table(
                        ["转换方向", "教材 Unit 5 原例（直接出单选/判断！）", "死译翻译腔（错误）", "词类转换满分译文"],
                        [
                            [
                                "<strong>名词 → 动词</strong>（动作名词 / <code>-er/-or</code> 人称名词）",
                                "<code>The ==sight and sound== of our jet planes filled me with special longing.</code>（例 11，<code>eng-j14</code>）",
                                "我们喷气机的视觉和声音让我充满渴望。",
                                "<strong>看到</strong>我们的喷气式飞机，<strong>听见</strong>飞机轰鸣声，我感到心驰神往。",
                            ],
                            [
                                "<strong>名词（<code>-er</code>）→ 动词结构</strong>",
                                "<code>She is a good ==dancer==.</code>（课外原题 <code>eng-j34</code>）",
                                "她是一位好的跳舞者。（生硬）",
                                "她<strong>舞跳得</strong>很好。（同理：<code>a good speaker/swimmer</code>→讲得/游得很好）",
                            ],
                            [
                                "<strong>形容词 → 动词</strong>（<strong>课堂原例 #4！</strong>）",
                                "<code>I am ==suspicious== of that woman – I think she may have stolen something from our shop.</code>（例 13，<code>eng-j2</code>）",
                                "我对那位妇女是怀疑的。",
                                "我很<strong>怀疑</strong>那位妇女，我想她可能偷了我们商店的东西。",
                            ],
                            [
                                "<strong>副词 → 动词</strong>（单选原题！）",
                                "<code>When the switch is ==off==, the circuit is open and electricity doesn't go through.</code>（例 14，<code>eng-s35</code>）",
                                "当开关是关着/离开的时候……",
                                "当开关<strong>断开</strong>时，电路就形成开路，电流不能通过。",
                            ],
                            [
                                "<strong>介词 → 动词</strong>",
                                "<code>He went abroad ==in search of== a better life.</code> / <code>Are you ==for== or ==against== the plan?</code>",
                                "他在寻找一个更好生活中出国 / 你是为了还是对着计划？",
                                "他出国<strong>追求</strong>更美好的生活 / 你<strong>赞成</strong>还是<strong>反对</strong>这项计划？",
                            ],
                        ],
                    ),
                ],
            ),
            diagram(
                "“英静汉动”激活流程（四类静态词一键变动词）",
                r"""
  英语静态表达（靠系动词 be + 虚义动词 fill/have 撑骨架）
   ├─ 动作名词（sight, sound, emphasis, dancer）  ──┐
   ├─ 情感形容词（suspicious, confident, aware）  ──┼──▶ 去掉空壳 be/have
   ├─ 开关状态副词（on, off, up, over）           ──┤    直接激活为汉语动词！
   └─ 动态介词（in search of, against, across）   ──┘
  例：I [am] suspicious of her  ──▶  删掉 am，直接激活“怀疑”  ──▶  我很怀疑她！
""",
                "只要看到 be + 情感形容词 / 状态副词 / 介词短语，第一反应就是把 be 删掉、把后面的词变成动词！",
            ),
            derivation(
                "零基础“找动词信号词”三步法",
                [
                    "<strong>Step 1：扫描“空壳动词”</strong>。在英文句子里看到 <code>be / have / make / give / take / fill with</code> 时立刻警觉——真正表达动作含义的词一定藏在它后面的名词、形容词、副词或介词里！",
                    "<strong>Step 2：提取核心词根激活为汉语动词</strong>。看到 <code>suspicious</code> 提取“怀疑”，看到 <code>sight / sound</code> 提取“看到 / 听见”，看到 <code>switch is off</code> 提取电学专业动词“断开”，看到 <code>emphasis on</code> 提取“强调”。",
                    "<strong>Step 3：顺手理顺施事主语</strong>。例如 <code>The sight and sound of our jet planes filled me with...</code> 原句是无灵主语，把 <code>sight / sound</code> 转动词后，顺势把宾语 <code>me</code> 提到前面当隐含施事者：“看到……，听见……，我感到心驰神往。”句子瞬间有了人味儿！",
                ],
            ),
            example(
                "课堂原例 #4 + 课内高频单选双练（<code>eng-j2</code> / <code>eng-s35</code>）",
                p(
                    "① <code>I am ==suspicious== of that woman – I think she may have stolen something from our shop.</code><br>"
                    "② <code>When the switch is ==off==, the circuit is open and electricity doesn't go through.</code>"
                ),
                "两句都是极简的 <code>be + 非动词</code> 结构：句①是 <code>be + 形容词 + of</code>，句②是 <code>be + 副词 off</code>（电路语境）。",
                [
                    "<strong>句①拆解</strong>：不要把 <code>am suspicious of</code> 翻译成拗口的“是怀疑的”。删去系动词 <code>am</code>，直接将形容词 <code>suspicious</code> 转换为及物动词<strong>怀疑</strong>，<code>that woman</code> 直接作宾语。",
                    "<strong>句①满分译文</strong>：<strong>我很怀疑那位妇女，我想她可能偷了我们商店的东西。</strong>（判断题若问“形容词 <code>suspicious</code> 转换成动词‘怀疑’”，秒判<strong>对 / 涂 A</strong>！）",
                    "<strong>句②拆解</strong>：盯住电路语境暗号词 <code>switch / circuit / open / electricity</code>：<code>circuit is open</code>＝电路形成开路（注意电学里 <code>open circuit</code> 是开路/断路，不是“通路”！），所以 <code>switch is off</code> 不能译“开关离开”或“开关关着”，而应将副词 <code>off</code> 转换为电学动词<strong>断开</strong>！",
                    "<strong>句②满分译文</strong>：<strong>当开关断开时，电路就形成开路，电流不能通过。</strong>",
                ],
                "变式练习：<code>When the switch is on, the circuit is closed.</code> → 当开关<strong>闭合（接通）</strong>时，电路形成闭合回路（通路）。",
                tag="课堂原例·课内单选",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    "<strong>单选理论题（<code>eng-s32</code>）</strong>：“教材第五单元指出，汉语是一种（　）显著的语言？”→ 秒选<strong>动词</strong>！",
                    "<strong>电学术语 <code>off / open</code> 勿搞反</strong>：英语日常关门叫 <code>close</code>，但电路里 <code>switch is off</code>＝开关<strong>断开</strong>，<code>circuit is open</code>＝<strong>开路</strong>（电流不通）！",
                    "<strong>判断题原例（<code>eng-j14</code> / <code>eng-j34</code>）</strong>：<code>sight and sound</code> 转“看到、听见”（名→动）判<strong>对</strong>；<code>She is a good dancer</code> 译“她舞跳得很好”（名→动词结构）判<strong>对</strong>！",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>汉语天生动词旺，英语静态名形副；看见 <code>be</code> 词先拆壳，<code>suspicious</code> 怀疑 <code>off</code> 断开，<code>sight/sound</code> 变看听，<code>-er</code> 职业变“做得很棒”！</strong>"),
            ),
        ),
        section(
            "et-ch4-s2",
            "第二讲：多元词类转换（转名/形/副）+ 六大句子成分转换（客观题重灾区）",
            "多元转译",
            intuition(
                "零基础直觉：为什么 <code>depth</code> 变成“酷寒的”，<code>good</code> 变成“有效期”？",
                [
                    "除了最常见的“转动词”，英译汉还有一组<strong>反直觉但极其考人</strong>的变形魔术：有时候要把动词、形容词、代词转成<strong>名词</strong>，把名词转成<strong>形容词</strong>，把形容词转成<strong>副词</strong>，甚至把整个句子的主语、状语直接改造成汉语的定语！",
                    "最典型的例子就是老师课堂放出的<strong>期末随机真题 #2</strong>：<code>In the ==depth== of winter, nothing but hope and virtue could survive.</code> 你如果老老实实查字典 <code>depth = 深度</code>，写出“在冬天的深度里”，既别扭又丢分！汉语说冬天最深最冷的时候叫“<strong>酷寒的冬季 / 隆冬</strong>”——名词 <code>depth</code> 华丽变身形容词<strong>酷寒的</strong>！",
                ],
            ),
            principle(
                "Unit 5 多元词类转换 + 句子成分转换全考点清单（每条皆为单选/判断原题！）",
                [
                    table(
                        ["转换类型", "教材 Unit 5 必背原例", "转换前 → 转换后", "教材标准译文"],
                        [
                            [
                                "<strong>名词 → 形容词</strong>（<strong>课堂原例 #2！</strong>）",
                                "<code>In the ==depth== of winter, nothing but hope and virtue could survive.</code>（例 20，<code>eng-s2</code>）",
                                "名词 <code>depth</code> → 形容词<strong>酷寒的</strong>",
                                "在那<strong>酷寒的</strong>冬季，万物萧疏，只有希望和美德尚存。",
                            ],
                            [
                                "<strong>动词 → 名词</strong>",
                                "<code>This watch never ==varies== more than a second in a month.</code>（例 8，<code>eng-s33</code>）",
                                "动词 <code>varies</code> → 名词<strong>误差</strong>",
                                "这块表一个月的<strong>误差</strong>从不超过一秒。",
                            ],
                            [
                                "<strong>形容词 → 名词</strong>",
                                "<code>The new contract would be ==good== for ten years.</code>（例 17，<code>eng-s34</code>）",
                                "形容词 <code>good</code> → 名词<strong>有效期</strong>",
                                "新的合同<strong>有效期</strong>为 10 年。",
                            ],
                            [
                                "<strong>代词 → 名词</strong>",
                                "<code>The specific resistance of iron is not so small as ==that== of copper.</code>（例 19，<code>eng-s37</code>）",
                                "代词 <code>that</code> → 还原名词<strong>铜的电阻系数</strong>",
                                "铁的电阻系数不如<strong>铜的电阻系数</strong>那样小。",
                            ],
                            [
                                "<strong>形容词 → 副词</strong>（联动转换！）",
                                "<code>Below 4℃, water is in ==continuous== expansion instead of continuous contraction.</code>（例 23，<code>eng-s36</code>）",
                                "名词 <code>expansion</code> 转动词“膨胀”，修饰它的形容词 <code>continuous</code> 联动转副词<strong>不断地</strong>",
                                "在 4℃ 以下，水在<strong>不断地</strong>膨胀，而不是不断地收缩。",
                            ],
                            [
                                "<strong>句子成分：主语 → 定语</strong>",
                                "<code>==The baby== doubled its weight in a year.</code>（例 29，<code>eng-j15</code>）",
                                "原主语 <code>The baby</code> → 汉语定语<strong>婴儿的</strong>",
                                "<strong>婴儿的</strong>体重一年中增加了一倍。",
                            ],
                            [
                                "<strong>句子成分：状语 → 定语</strong>",
                                "<code>Mathematics is well taught ==at that school==.</code>（例 31，<code>eng-j16</code>）",
                                "原地点状语 <code>at that school</code> → 汉语定语<strong>那个学校的</strong>",
                                "<strong>那个学校的</strong>数学教得好。",
                            ],
                        ],
                    ),
                    "<strong>联动定律（极其好用！）</strong>：词类转换经常“买一送一”——当英语里的<strong>抽象名词</strong>（<code>expansion / contraction</code>）被激活成汉语<strong>动词</strong>（膨胀/收缩）时，原本修饰这个名词的<strong>形容词</strong>（<code>continuous</code>）也必须跟着升级成修饰动词的<strong>副词</strong>（不断地）！",
                ],
            ),
            derivation(
                "“词性 + 成分”联动改写三步法",
                [
                    "<strong>Step 1：先看原句直译哪里别扭</strong>。比如 <code>The watch varies</code> 直译“这块表变化不超过一秒”不像中文，手表走时偏差叫<strong>误差</strong>，顺手将动词变名词。",
                    "<strong>Step 2：遇比较代词 <code>that / those</code> 果断还原名词</strong>。英语怕重复爱用 <code>that of</code>，汉语不怕重复、反怕指代模糊，直接把前面提到的核心名词（如“电阻系数”）抄下来还原！",
                    "<strong>Step 3：打破“主语必须还是主语”的死规矩</strong>。遇到 <code>The baby doubled its weight</code>（婴儿使它的体重翻倍）或 <code>Mathematics is well taught at that school</code>（数学在那个学校被教得好），把真正发生变化的词（体重、数学）推上主语宝座，原来的主语或地点状语退一步当定语（婴儿的、那个学校的），立刻地地道道！",
                ],
            ),
            example(
                "Unit 5 高频单选四连杀（<code>eng-s2</code> / <code>s33</code> / <code>s34</code> / <code>s36</code>）",
                p(
                    "快速秒解以下四道课内必考划线题：<br>"
                    "① <code>In the ==depth== of winter, nothing but hope and virtue could survive.</code><br>"
                    "② <code>This watch never ==varies== more than a second in a month.</code><br>"
                    "③ <code>The new contract would be ==good== for ten years.</code><br>"
                    "④ <code>Below 4℃, water is in ==continuous== expansion instead of continuous contraction.</code>"
                ),
                "牢记老师提示：遇到划线单选，第一反应先定位“本题考的是哪种词类转换”，直接秒杀词典第一义项干扰选项！",
                [
                    "<strong>① 名词转形容词</strong>：<code>depth</code> 排除“深度/深的”，秒选<strong>酷寒的</strong>（“在那酷寒的冬季，万物萧疏，只有希望和美德尚存”）。",
                    "<strong>② 动词转名词</strong>：<code>varies</code> 修饰手表时间差，排除“变化/摆动”，秒选<strong>误差</strong>（“这块表一个月的误差从不超过一秒”）。",
                    "<strong>③ 形容词转名词</strong>：<code>be good for + 时间段</code> 表示“在某期限内有效”，排除“善良/好评/好处”，秒选<strong>有效期</strong>（“新的合同有效期为 10 年”）。",
                    "<strong>④ 形容词转副词</strong>：后面 <code>expansion / contraction</code> 转化为动词“膨胀 / 收缩”，前面的 <code>continuous</code> 顺势变为副词<strong>不断地</strong>（“在 4℃ 以下，水在不断地膨胀，而不是不断地收缩”）。",
                ],
                "核对两道课内判断题（<code>eng-j15</code> / <code>eng-j16</code>）：<code>The baby</code> → “婴儿的”（主语转定语）判<strong>对</strong>；<code>at that school</code> → “那个学校的”（状语转定语）判<strong>对</strong>！",
                tag="课堂原例·单选重灾区",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    "<strong><code>good for ten years</code> 别译“对十年有好处”</strong>：合同、车票、护照后接 <code>be good for + 时间</code>，固定意为<strong>有效期为……</strong>（例：<code>The ticket is good for three days.</code> 车票有效期三天）。",
                    "<strong><code>that of copper</code> 单选问“转换为名词什么”</strong>：要填全称<strong>铜的电阻系数</strong>（不能只选“铁的电阻”或“那个”）。",
                    "<strong>区分 <code>depth</code> 的词性陷阱</strong>：课堂原例 #2 四个选项给了“深度 / 深的 / 酷寒的 / 深沉”，哪怕知道是形容词也绝不能选“深的”，一定要选教材原词<strong>酷寒的</strong>！",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong><code>depth</code> 酷寒名转形，<code>varies</code> 误差动转名，<code>good</code> 合同有效期，<code>that</code> 还原电阻系；名转动时形转副，婴儿学校退定语！</strong>"),
            ),
        ),
        section(
            "et-ch4-s3",
            "第三讲：第 56 题必考热身全文精讲——《Anthropology》",
            "56题必考",
            intuition(
                "第 56 题必考池的压轴收官篇：学术定义文体如何用“词类转换”化板滞为流畅？",
                [
                    "《Anthropology（人类学）》是教材 Unit 5「翻译热身练习」原文，也是期末第 56 题 5 篇必考原文的<strong>最后一篇</strong>！",
                    "整篇文章充满社会科学学术风格，抽象名词满天飞：<code>thoughtful and creative</code>、<code>richness and diversity</code>、<code>with the hope that</code>、<code>emphasis on data</code>、<code>cross-cultural perspective</code>、<code>formulation</code>、<code>set</code>。如果你不懂 Unit 5 的词类转换，逐字翻译出来一定会像生硬的机翻论文；一旦把抽象名词和介词短语转成动词，整篇文章瞬间行云流水！",
                ],
            ),
            principle(
                "全文三段结构与 9 大核心词类转换采分点",
                [
                    "<strong>第一段</strong>：人类好奇、有创造力且能改造环境，因此需要系统冷静地研究人类多样性以促成和谐共处；<strong>第二段</strong>：人类学的学科方法论（实地研究 + 比较法 + 第一手资料 + 跨文化视角）；<strong>第三段</strong>：文化概念的核心地位（爱德华·泰勒爵士）及其与数学“集”概念的类比。",
                    table(
                        ["原文难点片段", "Unit 5 词类转换 / 句法玄机", "官方满分采分译法"],
                        [
                            [
                                "<code>think about their world and wonder at their place in it</code>",
                                "<code>wonder at</code>＝想知道/好奇；<code>place</code>＝所处位置",
                                "<strong>无论何时何地人类都在考虑他们所生活的世界，想知道自己在这个世界中处于什么位置。</strong>",
                            ],
                            [
                                "<code>Humans are thoughtful and creative, possessed of insatiable curiosity.</code>",
                                "形容词与过去分词短语转换为<strong>动宾四字排比</strong>！",
                                "<strong>人类善于思考，富于创造，充满求知欲。</strong>",
                            ],
                            [
                                "<code>modify the environment in which they live, thus subjecting all other life forms to their own peculiar ideas and fancies</code>",
                                "<code>subject A to B</code>＝使 A 服从于 B；<code>fancies</code>＝想象",
                                "<strong>而且，人类还有能力改变自己的生存环境，从而让所有其他形态的生命服从人类独特的想法和想象。</strong>",
                            ],
                            [
                                "<code>in all their richness and diversity in a calm and systematic manner, with the hope that...</code>",
                                "抽象名词 <code>richness and diversity</code> 具象化；介词短语 <code>with the hope</code> 转动词“<strong>以期</strong>”！",
                                "<strong>以平静的心态、系统的方式来研究人类的一切丰富内涵和差异，以期从中获得的知识能够使人类之间以及与地球上其他的生物和谐相处。</strong>",
                            ],
                            [
                                "<code>a field-study oriented discipline which makes extensive use of the comparative method in analysis</code>",
                                "复合形容词 <code>field-study oriented</code> 译“以实地研究为方向的”；<code>makes extensive use of</code> 虚义动词+名词转实义动词“广泛地使用”",
                                "<strong>人类学是一门以实地研究为方向的学科，在分析中广泛地使用比较的方法。</strong>",
                            ],
                            [
                                "<code>The emphasis on data gathered first-hand, combined with a cross-cultural perspective brought to the analysis of cultures past and present, makes this study...</code>",
                                "<strong>超级采分句！</strong>抽象名词主语 <code>The emphasis on</code> 转为动词短语“<strong>强调收集第一手资料</strong>”，<code>combined with</code> 译“加上”，<code>brought to</code> 转化为动词“采用”！",
                                "<strong>强调收集第一手资料，加上在分析过去和现在文化形态时采用跨文化视角，使得这一研究成为一门独特并且非常重要的社会科学。</strong>",
                            ],
                            [
                                "<code>Anthropological analyses rest heavily upon the concept of culture.</code>",
                                "<code>rest heavily upon</code>＝大量地依靠",
                                "<strong>人类学的分析大量地依靠文化的概念。</strong>",
                            ],
                            [
                                "<code>Sir Edward Tylor's formulation of the concept of culture was one of the great intellectual achievements...</code>",
                                "<code>Sir</code>＝爵士；<code>formulation</code>＝阐述；<code>intellectual achievements</code>＝知识成就",
                                "<strong>爱德华·泰勒爵士对文化概念的阐述是 19 世纪科学的伟大知识成就之一。</strong>",
                            ],
                            [
                                "<code>like the concept of \"set\" in mathematics, is an abstract concept which makes possible immense amounts of concrete research and understanding</code>",
                                "<strong>跨单元神联动（Unit 3 <code>eng-s22</code>！）</strong>：数学中 <code>set</code>＝<strong>集</strong>；宾补 <code>possible</code> 前置顺译",
                                "<strong>因此，人类学中的“文化”概念就像数学中“集”的概念一样，是一个抽象概念，它使大量的具体研究和认识成为可能。</strong>",
                            ],
                        ],
                    ),
                ],
            ),
            diagram(
                "第二段核心长句“抽象名词动态化”改造图",
                r"""
原句（双静态名词主语）：
  [The emphasis on data (gathered first-hand)],
      combined with [a cross-cultural perspective (brought to the analysis of cultures past and present)],
  makes this study a unique and distinctly important social science.

                ▼ 名词 emphasis/analysis 激活为动词，分词化短句 ▼

  ① 动宾短语1：强调收集第一手资料，
  ② 衔接连接：  加上
  ③ 动宾短语2：在分析过去和现在文化形态时采用跨文化视角，
  ④ 谓语结果：  使得这一研究成为一门独特并且非常重要的社会科学。
""",
                "遇到 The emphasis on A, combined with B, makes C...，把名词 emphasis 直接翻成“强调……”，全句立刻活了！",
            ),
            derivation(
                "《Anthropology》完整官方参考译文（第 56 题 5 篇收官默译）",
                [
                    "<strong>【第 1 段】</strong>无论何时何地人类都在考虑他们所生活的世界，想知道自己在这个世界中处于什么位置。人类善于思考，富于创造，充满求知欲。而且，人类还有能力改变自己的生存环境，从而让所有其他形态的生命服从人类独特的想法和想象。因此，最重要的是以平静的心态、系统的方式来研究人类的一切丰富内涵和差异，以期从中获得的知识能够使人类之间以及与地球上其他的生物和谐相处。",
                    "<strong>【第 2 段】</strong>人类学是一门以实地研究为方向的学科，在分析中广泛地使用比较的方法。强调收集第一手资料，加上在分析过去和现在文化形态时采用跨文化视角，使得这一研究成为一门独特并且非常重要的社会科学。",
                    "<strong>【第 3 段】</strong>人类学的分析大量地依靠文化的概念。爱德华·泰勒爵士对文化概念的阐述是 19 世纪科学的伟大知识成就之一。因此，人类学中的“文化”概念就像数学中“集”的概念一样，是一个抽象概念，它使大量的具体研究和认识成为可能。",
                ],
                ordered=False,
            ),
            example(
                "热身学术长句精析 + Unit 5 汉译英《消除极端贫困》联动演练",
                p(
                    "① 拆译热身第一段压轴长句：<code>Therefore, it is important to study humans in all their richness and diversity in a calm and systematic manner, with the hope that the knowledge resulting from such studies can lead humans to a more harmonious way of living with themselves and with all other life forms on this planet Earth.</code><br>"
                    "② 联动 Unit 5 汉译英关键句（2015.12 六级真题 <code>eng-ce6</code>）：“自 20 世纪 70 年代末实施改革开放以来，中国已使多达四亿人摆脱了贫困。”"
                ),
                "句①抓住形式主语 <code>it is important to...</code>、双状语排序以及 <code>with the hope that</code> 转动词“以期”；句②反向运用英语静态名词化 <code>implementation of reform and opening-up</code> 与动词搭配 <code>lift... out of poverty</code>！",
                [
                    "<strong>句①反面病句</strong>：“因此，用冷静和系统的方式研究人类在他们所有的丰富和多样性里是重要的，带着希望来自这些研究的知识能带领人类到一个更和谐的生活方式……”——完全照搬英文语序，支离破碎。",
                    "<strong>句①步步重构</strong>：形式主语顺译为“因此，最重要的是”；方式状语 <code>in a calm and systematic manner</code> 提前到动词“研究”之前 → “以平静的心态、系统的方式来研究人类的一切丰富内涵和差异”；<code>with the hope that</code> 动词化 → “以期从中获得的知识能够使人类之间以及与地球上其他的生物和谐相处”。",
                    "<strong>句②汉译英示范</strong>：时间状语用静态名词化表达更地道 → <code>Since the implementation of reform and opening-up in the late 1970s</code>；“使……摆脱贫困”用地道短语 <code>lift... out of poverty</code>；“多达四亿人”用 <code>as many as 400 million people</code>。",
                    "<strong>句②满分英文</strong>：<strong><code>Since the implementation of reform and opening-up in the late 1970s, China has lifted as many as 400 million people out of poverty.</code></strong>",
                ],
                "回顾 Unit 1–5 全部五篇第 56 题必考热身原文篇名：U1《达尔文的智力》、U2《北美洲移民潮》、U3《心理健康》、U4《大众媒介的作用》、U5《人类学》。考前务必把这 5 篇的英文原段与官方译文对照默译一遍，稳稳锁定 15 分大题！",
                tag="第56题收官+汉译英",
            ),
            warn(
                "本篇考场必防 4 处细节扣分点",
                [
                    "<strong><code>set</code> 绝不能译“一套/布景”</strong>：<code>the concept of \"set\" in mathematics</code> 必译数学专业词<strong>“集”</strong>（或“集合”）。",
                    "<strong><code>first-hand</code> 修饰 <code>data</code></strong>：译为<strong>第一手资料</strong>（不是“第一只手的数据”）。",
                    "<strong><code>insatiable curiosity</code> 词义拿捏</strong>：<code>insatiable</code> 本义“永不满足的”，此处褒义化为“<strong>充满求知欲</strong>”（或“永不满足的好奇心”）。",
                    "<strong><code>makes possible immense amounts of...</code> 别看漏动词</strong>：宾补 <code>possible</code> 提前，真正宾语是 <code>immense amounts of concrete research and understanding</code>，顺译为“使大量的具体研究和认识成为可能”。",
                ],
            ),
            tip(
                "名师口诀与速记闭环",
                p("<strong>人类学里抽象多，名形介词全激活：善思富创求知欲，<code>with the hope</code> 译“以期”，强调收集一手料，数学 <code>set</code> 必译“集”！</strong>"),
            ),
        ),
    ],
}
