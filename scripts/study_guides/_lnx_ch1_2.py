# -*- coding: utf-8 -*-
"""
《Linux 操作系统》零基础教科书级精讲：第 1 章（软件类型与基础概念）& 第 2 章（体系结构、常见目录与开关机）
对应 linux-os.json 中的 ch=0（6 节）与 ch=1（6 节），共 12 节。
"""

from .builder import (
    callout,
    code_block,
    derivation,
    diagram,
    example,
    formula,
    intuition,
    ol,
    p,
    principle,
    section,
    table,
    tip,
    ul,
    warn,
)

# ============================================================================
# 第 1 章（ch=0）：软件类型与基础概念（6 节）
# ============================================================================

CH0_SECTIONS = [
    section(
        "lnx-ch0-syl",
        "本章考纲范围与高频焦点",
        "考纲定位",
        callout(
            "考试大纲原话（第 1 讲）",
            [
                "Linux 的起源、历史、特点、定义",
                "GNU GPL",
                "常见的发行版本",
                "商业、共享、自由和免费软件的区别和联系",
            ],
        ),
        diagram(
            "第 1 章零基础学习地图与知识全景图",
            r"""
            [第 1 章：推开 Linux 大门]
                       │
      ┌────────────────┼────────────────┬────────────────┐
      ▼                ▼                ▼                ▼
  ① 四类软件        ② 历史与定义      ③ GNU / GPL      ④ 主流发行版
  (最高频必背)      (人物+8大特点)    (3条核心原则)    (避坑 FreeBSD)
      │                │                │                │
  商业/共享         UNIX→GNU→Minix   必公开源码        Red Hat / CentOS
  自由/免费         →Linux(1991)     衍生续用 GPL      Ubuntu / Debian
  2×2 判定矩阵      内核/系统/发行版   允许商业销售      ≠ FreeBSD(类UNIX)
            """,
            "零基础读懂本章只需抓住一条主线：<strong>软件版权怎么分（四类软件 + GPL）</strong>、<strong>Linux 怎么来的（四位关键人物）</strong>、<strong>市面上各种版本怎么辨认（发行版 vs 类 UNIX）</strong>。",
        ),
    ),
    section(
        "lnx-ch0-s1",
        "本章考情定位（怎么考）",
        "考情定位",
        table(
            ["考情维度", "华农三套真题规律与复习策略"],
            [
                [
                    "<strong>题型与分值</strong>",
                    "<strong>仅在单选题中出现</strong>（4 选 1，判断表述正误），每套卷约占 <strong>1–2 题（1–2 分）</strong>，属于“看一眼就秒杀”的送分题。",
                ],
                [
                    "<strong>高频必背</strong>",
                    "商业、共享、自由、免费<strong>四类软件的区别与联系</strong>（三套真题高频反复考，几乎年年有一道）。",
                ],
                [
                    "<strong>高频陷阱</strong>",
                    "① <strong>FreeBSD 不是 Linux 发行版</strong>；② <strong>GPL 允许商业公司销售自由软件</strong>；③ Linux 是<strong>多用户</strong>而非单用户。",
                ],
                [
                    "<strong>低频送分</strong>",
                    "Linux / UNIX <strong>关联人物</strong>（Ken Thompson、Dennis Ritchie、Richard Stallman、Linus Torvalds）与 8 大特点关键词。",
                ],
                [
                    "<strong>极低频 / 不必深背</strong>",
                    "具体发展年份细节、GPL 与 Apache/MIT/BSD 协议的条款细节对比、各发行版的桌面环境与安装史。",
                ],
            ],
        ),
        tip(
            "3 分钟通关策略",
            "本章绝不花大块时间死背编年史。先把<strong>四类软件 2×2 矩阵</strong>、<strong>GPL 三原则</strong>和<strong>FreeBSD 陷阱</strong>记死，再顺一眼四位大佬和 Linux 八大特点，本章分数 100% 稳拿！",
        ),
    ),
    section(
        "lnx-ch0-s2-1",
        "1. 商业、共享、自由和免费软件的区别与联系",
        "★ 最高频核心",
        intuition(
            "菜谱与成品菜的比喻：把“花不花钱”和“给不给配方”彻底分开！",
            [
                "新手最容易犯的思维定式，是把英文 <strong>Free Software（自由软件）</strong> 里的 Free 翻译成“免费”，于是误以为自由软件一定不花钱。鸟哥和韩顺平老师在第一堂课都会反复强调：这里的 <strong>Free 是“自由（Free as in free speech）”而不是“免费啤酒（Free beer）”</strong>！",
                "想象你去一家餐厅吃饭：<strong>“吃饭要不要给钱”</strong>（是否收费）和<strong>“厨师愿不愿意把独门菜谱公开给你抄、给你改、给你去开分店”</strong>（是否提供源代码）其实是两件完全独立的事！",
                "<strong>商业软件</strong>就像米其林黑珍珠餐厅：不仅菜卖得贵，配方还死死保密，你买了菜只能自己吃（只有使用权），绝不许打包倒卖；<strong>共享软件</strong>就像“免费试吃 7 天，7 天后想继续吃必须办会员卡”，同样不给菜谱；<strong>免费软件</strong>就像街头免费派发的试饮饮料，不花一分钱，但人家通常不会把配方表印给你；而<strong>自由软件</strong>是“菜谱 100% 公开在墙上，谁都可以抄回家改良再送人”，至于厨师收不收你一笔加工费或包装费，法律完全允许！",
            ],
        ),
        principle(
            "四类软件核心特征全维度拆解（华农考纲核心表）",
            p("考试的所有选择题选项，全部围绕<strong>是否收费</strong>、<strong>是否公开源代码</strong>、<strong>用户拥有哪些权利</strong>三个维度做排列组合：")
            + table(
                ["软件类型", "典型代表", "是否收费", "是否公开源代码", "用户权限与核心特征"],
                [
                    [
                        "<strong>商业软件</strong><br>Commercial Software",
                        "Windows、Microsoft Office、Photoshop",
                        "<strong>收费</strong>",
                        "<strong>不提供（闭源）</strong>",
                        "开发者出售拷贝并提供技术服务；用户<strong>只有使用权</strong>，不得非法复制、扩散、修改或转售。",
                    ],
                    [
                        "<strong>共享软件</strong><br>Shareware",
                        "VMware Workstation、WinRAR（试用模式）",
                        "<strong>先试用后收费</strong>",
                        "<strong>不提供（闭源）</strong>",
                        "提供带时间或功能限制的试用授权，试用期满后<strong>必须向开发者缴纳使用费用</strong>才能合法继续使用。",
                    ],
                    [
                        "<strong>自由软件</strong><br>Free Software",
                        "GCC、GNU Make、Linux 内核、Bash",
                        "<strong>不一定免费</strong><br>（可收费也可免费）",
                        "<strong>必须全部公开（开源）</strong>",
                        "用户享有完整自由：有权<strong>使用、复制、研究、修改源代码并再发布</strong>；可合法收取介质费、打包费与技术服务费。",
                    ],
                    [
                        "<strong>免费软件</strong><br>Freeware",
                        "QQ、微信、免费版 Acrobat Reader",
                        "<strong>一定免费</strong><br>（不收使用费）",
                        "<strong>不一定提供</strong><br>（可闭源也可开源）",
                        "零元下载使用，但版权仍归作者；通常只发布二进制安装包，<strong>并不保证公开源代码</strong>。",
                    ],
                ],
            ),
        ),
        diagram(
            "四类软件 2×2 正交判定矩阵（一眼看穿联系与交集）",
            r"""
                        是否必须公开源代码？
                   必须公开（开源）          不强制公开（通常闭源）
                ┌─────────────────────────┬─────────────────────────┐
  必须收费 /    │  收费的自由软件         │  商业软件 (Windows)     │
  先试用后收费  │  (如企业付费版 RHEL     │  共享软件 (VMware 试用) │
                │   的源码与支持服务)     │                         │
                ├─────────────────────────┼─────────────────────────┤
  一定不收费    │  ★ 交集区 ★            │  闭源的免费软件         │
  （零元使用）  │  免费 + 开源            │  (QQ、微信等常见软件)   │
                │  (此时自由软件 = 免费软件)│                         │
                └─────────────────────────┴─────────────────────────┘
            """,
            "注意右下与左下的交集：<strong>只有当“自由软件选择免费”或“免费软件选择公开源代码”时，两者才是一致的</strong>；绝大多数情况下它们是两个交叉而非包含的概念！",
        ),
        derivation(
            "选择题“三步秒判法”逻辑推演",
            [
                "<strong>第一步：锁死“自由软件”的硬约束</strong>。见到“自由软件”四个字，脑中立刻弹出两个标签：<strong>源码 = 100% 必须公开</strong>；<strong>价格 = 可收可不收</strong>。因此，凡是说“自由软件一定免费”或“自由软件可以不提供源码”的选项，<strong>直接判错</strong>！",
                "<strong>第二步：锁死“免费软件”的硬约束</strong>。见到“免费软件”四个字，立刻弹出：<strong>价格 = 100% 不收钱</strong>；<strong>源码 = 可给可不给</strong>。因此，“免费软件可以提供源码也可以不提供源码”<strong>完全正确</strong>！",
                "<strong>第三步：核对商业软件与共享软件的权限边界</strong>。商业软件用户买到的是<strong>使用许可权（License）</strong>，绝不是著作权或复制销售权；共享软件（Shareware）切勿望文生义成“大家免费共享开源”，它的本质是<strong>先尝后买、闭源收费</strong>。",
            ],
        ),
        example(
            "例题 1：四类软件正误辨析（华农真题 2017-2018 B 卷 / 2020-2021 B 卷双题合练）",
            r"""<p>下列关于软件分类的说法中，<strong>正确</strong>的是（&nbsp;&nbsp;&nbsp;&nbsp;）。</p>
            <ul>
            <li>A. 自由软件一定是不收费的</li>
            <li>B. 用户购买商业软件后拥有其复制销售权</li>
            <li>C. 自由软件可以提供源代码也可以不提供源代码</li>
            <li>D. 免费软件可以提供源代码也可以不提供源代码</li>
            </ul>""",
            "用“自由看源码、免费看价钱”的 2×2 矩阵逐项核对，把“绝对化”的错误约束全部抓出来。",
            [
                "分析选项 A：自由软件的“自由”指源码使用与修改自由，并不禁止收费（例如企业收取介质费、打包服务费），因此“一定不收费”错误。",
                "分析选项 B：购买商业软件（如 Windows、Office）仅获得合法<strong>使用权</strong>，软件版权仍在开发商手中，擅自复制销售属于侵权盗版，错误。",
                "分析选项 C：自由软件的核心底线就是<strong>必须全部公开源代码</strong>，若不公开源码则根本不是自由软件，错误。",
                "分析选项 D：免费软件（Freeware）只承诺<strong>免费使用</strong>，法律并未规定它必须公开或必须隐藏源码（如 QQ 闭源免费，某些工具开源免费），因此“可提供也可不提供”完全正确。故本题选 <strong>D</strong>。",
            ],
            "【真题变式（2020-2021 B 卷第 28 题）】如果题干改成选<strong>不正确</strong>的一项，选项给出：A. 自由软件可收费也可不收费（对）；B. 免费软件一定不收费（对）；C. 自由软件可以提供源码也可以不提供源码（<strong>错，选 C！</strong>）；D. 免费软件可以提供源码也可以不提供源码（对）。",
            tag="华农真题",
        ),
        example(
            "例题 2：生活场景归类判断（巩固共享软件 vs 免费软件 vs 自由软件）",
            r"""<p>某同学电脑上安装了 4 款软件：① 付费买正版激活码的 Microsoft Office；② 官网免费试用 30 天、到期需付费激活的 VMware Workstation；③ 永久免费下载但不公开源码的微信 PC 版；④ 开源发布、任何人可修改源码但官网对企业技术支持收费的 GCC / RHEL。请指出它们分别属于哪类软件？</p>""",
            "依次检查每款软件的两个维度：是否收钱（或到期收钱）？是否公开源码？",
            [
                "① Microsoft Office：直接收费 + 闭源 + 仅授予使用权 → <strong>商业软件（Commercial Software）</strong>。",
                "② VMware Workstation（试用模式）：先免费试用，到期必须交费 + 闭源 → <strong>共享软件（Shareware）</strong>。",
                "③ 微信 PC 版：不收使用费 + 不公开源码 → <strong>免费软件（Freeware）</strong>。",
                "④ GCC / RHEL 源码生态：必须公开全部源码，允许复制修改与再发布，同时允许商业化支持收费 → <strong>自由软件（Free Software）</strong>。",
            ],
            "遇到“共享软件”千万别被中文“共享”二字骗了！它不是“共享源码”，而是早期互联网允许用户互相拷试用版传播（Share），用得好再付注册费。",
            tag="概念强化",
        ),
        warn(
            "考场三大高频失分陷阱",
            [
                "<strong>陷阱 1：把“自由软件”等同于“免费软件”</strong>。看到“开源/自由软件一定是免费的”立刻画叉！",
                "<strong>陷阱 2：望文生义误判“共享软件（Shareware）”</strong>。共享软件<strong>不公开源码</strong>，且试用结束后<strong>必须付费</strong>，不要把它和开源软件混为一谈。",
                "<strong>陷阱 3：混淆商业软件的“使用权”与“所有权/销售权”</strong>。花钱买了正版光盘或序列号，买到的只是许可使用权，不能二次复制售卖。",
            ],
        ),
        tip(
            "名师一句话速记口诀",
            "<strong>“自由看源码（必开源，可收费），免费看价钱（必免费，可闭源），共享先尝后买不开源，商业付钱只买使用权！”</strong>背熟这 36 个字，第 1 章最高频题型 100% 拿满分。",
        ),
    ),
    section(
        "lnx-ch0-s2-2",
        "2. Linux 的起源、历史、特点与定义",
        "★ 关联人物送分，其余了解",
        intuition(
            "一部计算机史上的“开源接力赛”：从贝尔实验室到赫尔辛基宿舍",
            [
                "为什么 Linux 会被称为“类 UNIX（UNIX-like）操作系统”？这就得从 1969 年说起：当时美国贝尔实验室的两位天才程序员为了在废弃的小型机上玩一款太空旅行游戏，顺手写出了简洁优雅的 <strong>UNIX</strong>，后来还专门发明了 <strong>C 语言</strong>把它重写了一遍，从此操作系统不再被某一种硬件绑死。",
                "可惜后来商业公司把 UNIX 越卖越贵、代码越来越封闭。1983 年，MIT 的极客大师 <strong>Richard Stallman</strong> 拍案而起，发起 <strong>GNU 计划</strong>，立志打造一套人人都能免费修改源码的类 UNIX 系统。他带着社区写好了编译器（GCC）、编辑器（Emacs）、外壳（Bash）等几乎全套“零件”，唯独最核心的“发动机”——操作系统内核（Hurd）一直难产。",
                "转机出现在 1991 年：芬兰赫尔辛基大学 21 岁的大学生 <strong>Linus Torvalds</strong> 买了台 386 电脑，觉得教学用的 <strong>Minix</strong> 功能太受限，干脆在宿舍自己从零写了一个兼容 UNIX 的内核 <strong>Linux</strong> 并贴到网上开源！于是，<strong>GNU 的全套零件 + Linux 的强劲发动机</strong>完美合体，引爆了整个互联网服务器世界。",
            ],
        ),
        diagram(
            "Linux 诞生时间轴与四位核心人物接力图",
            r"""
  1969 / 1972–1973         1983 / 1985              1984                    1991
  ┌──────────────┐       ┌──────────────┐       ┌──────────────┐       ┌──────────────┐
  │ Ken Thompson │       │   Richard    │       │  Andrew S.   │       │    Linus     │
  │ Dennis Ritchie│      │   Stallman   │       │  Tanenbaum   │       │   Torvalds   │
  └──────┬───────┘       └──────┬───────┘       └──────┬───────┘       └──────┬───────┘
         │                      │                      │                      │
  贝尔实验室发明 UNIX     发起 GNU 计划          仿照 UNIX 写出         仿照 Minix 写出
  发明 C 语言并重写 UNIX  创办自由软件基金会 FSF  教学用 Minix 系统       Linux 内核 (0.01)
         │                      │                      │                      │
         └────────── 精神源头 ──┴────── 工具零件 ──────┴────── 启蒙灵感 ──────▼
                                                                 [GNU/Linux 操作系统]
            """,
            "四位大佬记人名与头衔即可：<strong>Ken Thompson（UNIX 之父）</strong>、<strong>Dennis Ritchie（C 语言之父）</strong>、<strong>Richard Stallman（GNU/FSF 之父）</strong>、<strong>Linus Torvalds（Linux 之父）</strong>。",
        ),
        principle(
            "Linux 的三个定义层次 & 八大核心特点",
            p("考试和教材经常区分 Linux 的三层含义，千万不要把“Linux 内核”和“Ubuntu/CentOS 发行版”混为一谈：")
            + table(
                ["定义层次", "组成公式", "通俗类比", "核心定位"],
                [
                    [
                        "<strong>狭义 Linux</strong>",
                        "类 UNIX <strong>内核（Kernel）</strong>",
                        "汽车的发动机",
                        "Linus 团队维护的核心代码，直接调度 CPU、内存、磁盘与外设。",
                    ],
                    [
                        "<strong>Linux 系统</strong>",
                        "<strong>内核</strong> + 实用工具 + 配套软件",
                        "发动机 + 底盘 + 方向盘",
                        "具备完整命令行与运行环境的可用操作系统（又称 GNU/Linux）。",
                    ],
                    [
                        "<strong>Linux 发行版</strong>",
                        "<strong>内核</strong> + 配套软件 + 图形界面 + 包管理器与安装工具",
                        "不同品牌的整车（丰田/大众/比亚迪）",
                        "由商业公司或社区打包好，直接面向个人与企业用户安装使用（如 CentOS、Ubuntu）。",
                    ],
                ],
            )
            + p("<strong>Linux 的 8 大核心特点（选择题直接考正误）：</strong>")
            + ul(
                [
                    "<strong>开放性</strong>：遵循 POSIX、OSI 等国际开放标准，软硬件兼容性极强。",
                    "<strong>多用户</strong>：允许多个用户同时登录同一台主机，各自拥有独立的权限与私有空间（<strong>真题常把“单用户”设为错误项！</strong>）。",
                    "<strong>多任务</strong>：同一时刻可以并发调度运行成百上千个进程，互不卡死。",
                    "<strong>良好的用户界面</strong>：同时提供高效的命令行界面（Shell）和友好的图形用户界面（GUI / X Window）。",
                    "<strong>设备独立性</strong>：核心设计哲学<strong>“一切皆文件”</strong>——键盘、鼠标、硬盘、网卡等外部设备全部抽象为 <code>/dev</code> 下的文件，程序用统一的读写接口就能操作硬件。",
                    "<strong>完善的网络功能</strong>：天生为网络而生，内置完整的 TCP/IP 协议栈与丰富的网络服务器软件。",
                    "<strong>可靠的系统安全</strong>：严格的权限控制（r/w/x）、用户隔离与审计机制，极少中病毒。",
                    "<strong>良好的可移植性</strong>：绝大部分内核用 <strong>C 语言</strong>编写，可轻松移植到 x86、ARM（手机安卓/树莓派）、超级计算机与嵌入式设备。",
                ]
            ),
        ),
        derivation(
            "为什么“C 语言重写 UNIX”带来“良好可移植性”？",
            [
                "早期 1969 年第一版 UNIX 是用特定小型机的汇编语言写的，换一台不同 CPU 的机器就得全部推倒重写。",
                "1972 年 Dennis Ritchie 发明了接近硬件又具备高级抽象能力的 <strong>C 语言</strong>，并在 1973 年用 C 语言重写了 UNIX V3。",
                "Linux 继承了这一基因：只要给新架构的芯片提供一个 C 编译器，再改写极少量的底层体系结构相关代码（<code>arch/</code> 目录），整套操作系统就能跑在新硬件上，这就是<strong>可移植性</strong>的根源。",
            ],
        ),
        example(
            "例题：Linux 特点与人物认知真题演练（华农 2020-2021 B 卷第 10 题）",
            r"""<p>下列选项中，<strong>不属于</strong> Linux 特点的是（&nbsp;&nbsp;&nbsp;&nbsp;）。</p>
            <ul>
            <li>A. 单用户</li>
            <li>B. 设备独立性</li>
            <li>C. 可移植性</li>
            <li>D. 多任务</li>
            </ul>""",
            "牢记 Linux 是面向服务器与多终端协作的“多用户、多任务”操作系统，反义词一秒锁定。",
            [
                "逐项核对 Linux 八大特点：B（设备独立性，外设统一当作文件处理）、C（良好可移植性，C 语言编写）、D（多任务并发）全部属于 Linux 的典型特点。",
                "A 项“单用户”是早期 DOS 等简易系统的特征，与 Linux 的<strong>多用户</strong>特性完全相反！",
                "因此不属于 Linux 特点的是 <strong>A</strong>。",
            ],
            "【举一反三】若题目问“Linux 之父是谁？”选 <strong>Linus Torvalds</strong>；问“C 语言之父？”选 <strong>Dennis Ritchie</strong>；问“UNIX 之父？”选 <strong>Ken Thompson</strong>；问“GNU 计划与 FSF 创始人？”选 <strong>Richard Stallman</strong>。",
            tag="华农真题",
        ),
        warn(
            "考场易混点提醒",
            [
                "<strong>易混 1：Linux 内核 ≠ 完整发行版</strong>。狭义的 Linux 仅指内核，我们平时装在虚拟机里的 CentOS 7 或 Ubuntu 是 <strong>Linux 发行版</strong>。",
                "<strong>易混 2：多用户 vs 单用户</strong>。选择题中经常用“单用户”“不支持网络”“不可移植”作为干扰项，读题务必看清是选“属于”还是“不属于”。",
                "<strong>易混 3：Minix 与 Linux 的关系</strong>。Minix 是 Tanenbaum 教授写的教学操作系统，Linus 是<strong>仿照 Minix 的思路独立从零开发</strong>了 Linux，并非直接抄袭 Minix 源码。",
            ],
        ),
        tip(
            "名师速记口诀",
            "<strong>“肯汤造 UNIX，丹尼斯写 C，斯托曼搞 GNU，林纳斯立 Linux；多用户多任务，外设皆文件，开放安全可移植！”</strong>",
        ),
    ),
    section(
        "lnx-ch0-s2-3",
        "3. GNU 与 GPL 协议",
        "★ 低频，记 3 条核心原则",
        intuition(
            "Copyleft（著佐权）的巧妙魔法：用版权法反过来保护“永久开源”",
            [
                "Richard Stallman 在创建 GNU 计划时遇到了一个头疼的现实问题：如果我辛辛苦苦写出自由软件，仅仅声明“随便大家用”，那某家大公司完全可以把我的代码拿回去改两行，然后闭源加密卖天价，社区反而再也看不到改进后的代码了！",
                "为了防止自由软件被“白嫖后圈地闭源”，Stallman 发明了一个天才的法律工具——<strong>GNU GPL（General Public License，通用公共许可证）</strong>，并戏称其理念为 <strong>Copyleft（著佐权）</strong>，与传统保护私有的 Copyright（著作权）针锋相对。",
                "通俗地说，GPL 就像一份带“善意传染基因”的契约：<strong>你可以免费拿走我的源码，甚至可以把它包装好拿去卖钱；但只要你修改并发布了基于它的衍生软件，就必须把你的修改源码也按 GPL 敞开还给全人类！</strong>",
            ],
        ),
        principle(
            "GNU 计划、核心软件家族与 GPL 三大核心原则",
            ul(
                [
                    "<strong>GNU 计划含义</strong>：递归缩写 <strong>GNU's Not UNIX</strong>（GNU 不是 UNIX），1983 年由 Richard Stallman 发起，1985 年成立 <strong>FSF（自由软件基金会）</strong>支撑该计划，目标是打造一套完全自由的类 UNIX 操作系统生态。",
                    "<strong>常见采用 GPL 协议的王牌工具（考试常客）</strong>：<code>GCC</code>（C 编译器）、<code>G++</code>（C++ 编译器）、<code>GDB</code>（调试器）、<code>GNU Make</code>（自动化构建工具）、<code>GNU Emacs</code>（编辑器）、<code>bash</code>（默认 Shell）以及 <strong>Linux 内核</strong>本身。",
                ]
            )
            + table(
                ["GPL 核心原则", "官方约束内容", "考场高频正误辨析"],
                [
                    [
                        "<strong>原则 1：源码开放义务</strong>",
                        "任何人都有权使用、复制、修改并向公众发布软件，但发布时<strong>必须无条件开放源代码</strong>。",
                        "若只发布编译后的二进制包而拒绝提供源码，属于严重违反 GPL。",
                    ],
                    [
                        "<strong>原则 2：传染性 / 持续性（Copyleft）</strong>",
                        "基于 GPL 自由软件修改产生的<strong>衍生软件必须继续以 GPL 协议发布</strong>，确保自由生态代代延续。",
                        "防止商业巨头把开源代码拿去二次包装后变成闭源私有软件。",
                    ],
                    [
                        "<strong>原则 3：允许商业销售</strong>",
                        "<strong>允许商业公司合法销售自由软件</strong>（收取光盘介质费、发行版打包费、企业运维与售后技术支持费）。",
                        "<strong>头号真题陷阱！</strong>凡是写“GPL 不允许公司销售自由软件”的选项<strong>一定错误</strong>！",
                    ],
                ],
            ),
        ),
        diagram(
            "GPL 著佐权（Copyleft）生态循环机制图",
            r"""
  [开源作者发布 GPL 源码]
            │
            ▼  允许：学习 / 修改 / 商业售卖服务与副本
  [个人或商业公司二次开发]
            │
            ├─ 仅内部自己用不对外发布 ──▶ 无需公开修改
            │
            └─ 向公众发布衍生软件 ──────▶ 必须同时公开衍生源码 + 继续采用 GPL！
                                                  │
                                                  ▼
                                      [回流社区，所有人共同受益]
            """,
            "红帽（Red Hat）正是靠遵循 GPL——代码完全开源，同时向企业出售高可靠测试版发行包与 7×24 小时专业技术支持——做成了百亿美元商业帝国！",
        ),
        derivation(
            "为什么 GPL 允许商业公司卖钱却不会破坏自由？",
            [
                "假设 A 公司把 Linux 和 GNU 工具打包、测试、写好中文手册并刻录成企业安装盘，定价 5000 元卖给银行，GPL <strong>完全允许</strong>这笔交易。",
                "因为 A 公司必须同时公开源码，银行买到后如果想自己改代码、或者把源码分享给别人，A 公司无权阻止。",
                "于是商业公司赚的不是“垄断源码的黑箱钱”，而是<strong>省心打包、安全补丁认证、故障兜底服务</strong>的钱。开源社区获得资金与工程师反哺，用户获得高质量服务，实现双赢。",
            ],
        ),
        example(
            "例题：GPL 协议正误判断（华农最新版 A 卷第 9 题拆解）",
            r"""<p>判断下列说法的正误，并指出正确的一项：</p>
            <ul>
            <li>A. 开源软件一定是免费的，同时可以获取源代码</li>
            <li>B. GPL 协议不允许公司销售自由软件</li>
            <li>C. FreeBSD 是众多 Linux 发行版本中的其中一个</li>
            <li>D. 系统管理员常用指令一般保存在 <code>/sbin</code> 和 <code>/usr/sbin</code> 目录</li>
            </ul>""",
            "本题一题连考第 1、2 章四个最高频陷阱！用排除法逐项戳破。",
            [
                "A 项错：开源/自由软件强调的是源码开放自由，<strong>不一定免费</strong>，允许合法商业收费。",
                "B 项错：GPL 原则 3 明确<strong>允许商业公司销售自由软件</strong>（如 Red Hat 企业版），不能把 GPL 理解成禁止赚钱。",
                "C 项错：FreeBSD 是独立于 Linux 的<strong>类 UNIX 操作系统</strong>，不是 Linux 发行版。",
                "D 项对：<code>/sbin</code> 与 <code>/usr/sbin</code> 中的 <code>s</code> 代表 superuser/system，专门存放管理员常用指令（如 <code>fdisk</code>、<code>shutdown</code>）。故本题选 <strong>D</strong>。",
            ],
            "【延伸记忆】本题的 B、C 两项在期末卷里反复变形出现，只要记住“<strong>GPL 允许卖，FreeBSD 不姓林（Linux）</strong>”，一秒排掉两个强干扰项！",
            tag="华农真题",
        ),
        warn(
            "关于 GPL 的两个常见误区",
            [
                "<strong>误区 1：以为用了 GPL 代码就绝对不能做商业产品</strong>。错！GPL 限制的是“不得闭源垄断”，而不是“不得收费”。",
                "<strong>误区 2：以为需要背诵 Apache / MIT / BSD / LGPL 条款差异</strong>。华农大纲与课堂明确说明：<strong>不考 GPL 与其他开源协议的条款细节对比</strong>，把精力聚焦在 GPL 三条原则即可。",
            ],
        ),
        tip(
            "名师速记口诀",
            "<strong>“GPL 三条铁律：一要全开源，二要传后代（衍生续 GPL），三可合法卖（允许商售服务）！”</strong>",
        ),
    ),
    section(
        "lnx-ch0-s2-4",
        "4. 常见的 Linux 发行版本",
        "★ 不考细节，但有真题陷阱",
        intuition(
            "“同一个发动机，装出不同品牌整车”：一分钟搞懂发行版和 UNIX 家族",
            [
                "很多初学者刚接触 Linux 时一脸懵：一会儿老师教 <strong>CentOS</strong>，一会儿网上教程用 <strong>Ubuntu</strong>，企业招聘又写 <strong>Red Hat（RHEL）</strong>，还有 <strong>Debian、Fedora、SUSE</strong>……它们难道是不同的操作系统吗？",
                "完全不是！韩顺平老师常用“汽车”来打比方：<strong>Linux 内核就像是统一的发动机</strong>，每家公司或开源社区拿去这个发动机，各自配上自己设计的车身（桌面环境）、仪表盘（管理工具）和配件商城（软件包管理器，如 <code>yum/rpm</code> 或 <code>apt/dpkg</code>），就组成了不同的 <strong>Linux 发行版（Distribution）</strong>，底层命令和核心哲学 95% 以上都是相通的！",
                "而考试最爱挖的坑，是把<strong>“表亲”当“亲儿子”</strong>：比如 <strong>FreeBSD、OpenBSD、Solaris、AIX、HP-UX</strong>，它们虽然和 Linux 一样长得像 UNIX（都是 UNIX 大家族的血脉），但它们压根<strong>没用 Linux 内核</strong>，所以<strong>绝不是 Linux 发行版</strong>！",
            ],
        ),
        diagram(
            "UNIX 家族与 Linux 三大主流发行版谱系图",
            r"""
                            [1969 UNIX 精神与标准源头]
                                        │
              ┌─────────────────────────┴─────────────────────────┐
              ▼                                                   ▼
     [传统 UNIX / 类 UNIX 阵营]                          [Linux 内核阵营 (1991)]
     (★ 绝不是 Linux 发行版！)                           (全部共享 Linux 内核)
     ├─ FreeBSD / OpenBSD / NetBSD                                │
     ├─ IBM AIX                                  ┌────────────────┼────────────────┐
     ├─ HP-UX                                    ▼                ▼                ▼
     └─ Oracle Solaris                     [Red Hat 派系]    [Debian 派系]     [SUSE 派系]
                                           (rpm / yum / dnf) (deb / apt)       (rpm / zypper)
                                           ├─ Red Hat (RHEL) ├─ Debian         ├─ SUSE (SLES)
                                           ├─ CentOS (教学首选)├─ Ubuntu        └─ openSUSE
                                           ├─ Fedora         └─ Kali / Mint
                                           └─ Mandrake
            """,
            "记住分界线：左边（FreeBSD/AIX/HP-UX/Solaris）与 Linux 是<strong>平级表亲</strong>；右边（Red Hat/CentOS/Fedora/Ubuntu/Debian/SUSE/Mandrake）才是真正的 <strong>Linux 发行版</strong>。",
        ),
        principle(
            "大纲点名的 7 大常见 Linux 发行版速览",
            table(
                ["发行版名称", "所属阵营", "软件包管理", "核心定位与应用场景"],
                [
                    ["<strong>Red Hat（RHEL）</strong>", "Red Hat 系", "<code>rpm</code> / <code>yum</code>", "全球最知名的商业企业级 Linux，收费提供官方支持与稳定补丁。"],
                    ["<strong>CentOS</strong>", "Red Hat 系", "<code>rpm</code> / <code>yum</code>", "RHEL 的免费社区重建版，国内高校教学（含华农实验环境）与企业服务器最常用。"],
                    ["<strong>Fedora</strong>", "Red Hat 系", "<code>rpm</code> / <code>dnf</code>", "Red Hat 赞助的社区先锋版，新技术（新内核/新特性）试验田。"],
                    ["<strong>Debian</strong>", "Debian 系", "<code>dpkg</code> / <code>apt</code>", "纯粹的非商业开源社区发行版，以极高稳定性和庞大软件库闻名。"],
                    ["<strong>Ubuntu</strong>", "Debian 系", "<code>dpkg</code> / <code>apt</code>", "基于 Debian，界面友好、社区活跃，最受个人开发者、AI 训练与桌面新手欢迎。"],
                    ["<strong>SUSE</strong>", "SUSE 系", "<code>rpm</code> / <code>zypper</code>", "欧洲极其流行的高稳定商业/社区发行版，配备强大的 YaST 管理工具。"],
                    ["<strong>Mandrake</strong>", "Red Hat 衍生", "<code>rpm</code>", "大纲提及的经典桌面友好型发行版（后更名为 Mandriva）。"],
                ],
            ),
        ),
        derivation(
            "考场辨别“是不是 Linux 发行版”的排除法",
            [
                "第一步：先扫一眼选项里有没有出现 <strong>FreeBSD / OpenBSD / NetBSD / Solaris / AIX / HP-UX / macOS</strong>。只要出现，立刻锁定它们属于<strong>传统 UNIX / BSD 类 UNIX 系统</strong>，不是 Linux 发行版！",
                "第二步：确认常见真发行版名单：<strong>Red Hat、CentOS、Fedora、Ubuntu、Debian、SUSE、Mandrake</strong>（外加国产常见发行版如麒麟 Kylin、统信 UOS、openEuler 等，底层均为 Linux 内核）。",
            ],
        ),
        example(
            "例题：真题陷阱精准排雷（发行版 vs 类 UNIX）",
            r"""<p>下列操作系统中，<strong>不属于</strong> Linux 发行版本的是（&nbsp;&nbsp;&nbsp;&nbsp;）。</p>
            <ul>
            <li>A. CentOS</li>
            <li>B. Fedora</li>
            <li>C. Ubuntu</li>
            <li>D. FreeBSD</li>
            </ul>""",
            "迅速用谱系图扫描四个名字：谁没有使用 Linux 内核？",
            [
                "A. CentOS、B. Fedora 属于 Red Hat 派系的 Linux 发行版；",
                "C. Ubuntu 属于 Debian 派系的 Linux 发行版；",
                "D. <strong>FreeBSD</strong> 源自加州大学伯克利分校的 BSD UNIX 分支，拥有独立的 BSD 内核，与 Linux 是同源并列的类 UNIX 系统，<strong>不是 Linux 发行版</strong>！",
                "因此本题选 <strong>D</strong>。",
            ],
            "【真题提示】在华农最新版 A 卷第 9 题中，原卷甚至将 FreeBSD 误印为“FressBSD”来当错误干扰项，考场上见到带 <strong>BSD</strong> 字样的选项，直接判定它不是 Linux 发行版！",
            tag="真题避坑",
        ),
        warn(
            "本章最后一颗“隐形地雷”",
            [
                "<strong>不要把 FreeBSD 当 Linux！</strong>不仅 FreeBSD 不是，<code>OpenBSD</code>、<code>AIX</code>（IBM）、<code>HP-UX</code>（惠普）、<code>Solaris</code>（Sun/Oracle）全都是传统 UNIX / 类 UNIX，和 Linux 平起平坐。",
                "<strong>不要在冷门发行版历史上浪费时间</strong>。大纲只要求认识主流名字、避开 FreeBSD 陷阱，不需要背每个版本的发布年代或桌面管理器。",
            ],
        ),
        tip(
            "名师速记口诀",
            "<strong>“红帽双雄（RHEL/CentOS）加联邦（Fedora），德比乌班图（Debian/Ubuntu）配苏塞（SUSE）；见了 BSD 立刻躲，它是类 UNIX 不姓林！”</strong>",
        ),
    ),
]

# ============================================================================
# 第 2 章（ch=1）：体系结构、常见目录与开关机（6 节）
# ============================================================================

CH1_SECTIONS = [
    section(
        "lnx-ch1-syl",
        "本章考纲范围与高频焦点",
        "考纲定位",
        callout(
            "考试大纲原话（第 2 讲）",
            [
                "Linux 的安装方式（区别和联系，如何选择）、安装过程、远程连接方式",
                "Linux 内核版本号",
                "Linux 目录结构、常见目录的作用和存放内容",
                "Linux 系统结构图、主要组件构成",
                "关机、重启命令",
                "说明文档查看",
            ],
        ),
        diagram(
            "第 2 章零基础学习地图与知识全景图",
            r"""
            [第 2 章：看懂 Linux 的“骨架、房间与电源开关”]
                                  │
       ┌──────────────────────────┼──────────────────────────┬───────────────────┐
       ▼                          ▼                          ▼                   ▼
  ① 系统体系结构              ② FHS 根目录树            ③ 开关机与运行级别    ④ 低频了解项
  (10分简答 + 选择必考)       (选择题超高频)             (选择题必考)         (快速扫一眼)
       │                          │                          │                   │
  用户空间：应用 + glibc      /sbin /bin /home /root    关机: init 0 / -h   安装与远程连接
  ── 系统调用接口(SCI) ──     /etc /dev /var /boot      重启: init 6 / -r   内核版本号规则
  内核空间：内核 + BSP        /proc /lib /mnt /tmp      字符: 3  图形: 5    man / info 帮助
            """,
            "本章是整门课从“概念”过渡到“系统架构”的第一步：<strong>背下 1 张体系结构框图 + 1 张常用目录表 + 开关机与 0/3/5/6 运行级别</strong>，即可稳吃 10–15 分！",
        ),
    ),
    section(
        "lnx-ch1-s1",
        "本章考情定位（怎么考）",
        "考情定位",
        table(
            ["考情维度", "华农三套真题规律与复习策略"],
            [
                [
                    "<strong>简答题（10 分大题）</strong>",
                    "<strong>画出 Linux 系统体系结构图，并说明各模块的功能与联系</strong>（2020-2021 B 卷原题 10 分！务必能徒手默画用户空间/内核空间分层框图）。",
                ],
                [
                    "<strong>选择题高频必考</strong>",
                    "每套卷出 <strong>3–5 道单选题</strong>：① 常见目录作用（<code>/sbin</code>、<code>/home</code>、<code>/etc</code>、<code>/dev</code>）；② <code>glibc</code> 归属用户空间；③ 内核模块不含“IO 管理”；④ 关机/重启命令陷阱（<code>shutdown -r</code>、<code>halt -f</code>）；⑤ 运行级别 <code>0/3/5/6</code>。",
                ],
                [
                    "<strong>极低频 / 了解即可</strong>",
                    "Linux 安装方式与过程、远程连接方式、内核版本号奇偶规则（2020 卷考过一次 <code>2.6.4</code>，近年录音称几乎不考）、<code>man</code> / <code>info</code> 帮助命令。",
                ],
            ],
        ),
        tip(
            "本章拿满分抓手",
            "把 <strong>2.1 体系结构框图</strong>默画 2 遍，把 <strong>2.2 标星目录</strong>与 <strong>2.3 开关机和运行级别</strong>做完配套选择，就能轻松拿下本章全部高分点。",
        ),
    ),
    section(
        "lnx-ch1-s2-1",
        "1. Linux 系统结构图与主要组件构成",
        "★ 简答题高频 · 选择题必考",
        intuition(
            "“顾客大厅 + 窗口柜台 + 银行金库”：为什么 Linux 要把用户空间和内核空间死死隔开？",
            [
                "想象一家大型银行：普通客户（<strong>应用程序</strong>）想存钱、取钱，能不能直接翻过栏杆冲进金库（<strong>物理硬件</strong>）自己拿钞票？绝对不行！只要有一个客户捣乱，整家银行就垮了。",
                "Linux 的设计者采用了完全相同的隔离哲学——把整台电脑划成上下两大禁区：楼上是<strong>用户空间（User Space）</strong>，所有普通程序都在这里各自隔离运行，哪怕某个程序崩溃了，也不会拖垮整个系统；楼下是<strong>内核空间（Kernel Space）</strong>，拥有最高硬件特权，只有操作系统核心能待在这里。",
                "客户怎么办事？必须走到中间的防弹玻璃窗口——<strong>系统调用接口（SCI，System Call Interface）</strong>递交申请单！有的老练客户会直接填原始表格递给窗口（<strong>应用程序直接调用 SCI</strong>），但大多数客户嫌麻烦，会先找大厅里的“填表代办专员”——<strong>GNU C 函数库（glibc）</strong>（比如 C 语言里的 <code>printf()</code>），由它帮你打包好再去对接窗口。<strong>切记：代办专员站在顾客大厅里，所以 GNU C 函数库属于用户空间，绝不属于内核空间！</strong>",
            ],
        ),
        diagram(
            "Linux 操作系统体系结构标准框图（10 分简答题照此默画！）",
            r"""
 ┌─────────────────────────────────────────────────────────────────────────┐
 │                           用 户 空 间 (User Space)                       │
 │  ┌───────────────────────────────────────────────────────────────────┐  │
 │  │              用 户 应 用 程 序 (Applications / Shell)              │  │
 │  └──────────────────┬─────────────────────────────┬──────────────────┘  │
 │                     │ (直接系统调用)               │ (调用标准库函数)     │
 │                     │                 ┌───────────▼──────────────┐      │
 │                     │                 │  GNU C 函数库 (glibc)     │      │
 │                     │                 └───────────┬──────────────┘      │
 ╞═════════════════════╪═════════════════════════════╪═════════════════════╡
 │ ╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌ │ ╌╌ 用户态 / 内核态隔离边界 ╌ │ ╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌ │
 │                     ▼                             ▼                     │
 │  ┌───────────────────────────────────────────────────────────────────┐  │
 │  │            ① 系统调用接口 (SCI: read / write / open...)           │  │
 │  ├───────────────────────────────────────────────────────────────────┤  │
 │  │            ② 独 立 于 体 系 结 构 的 内 核 代 码 (Kernel)          │  │
 │  │   [进程管理 PM] [内存管理 MM] [虚拟文件系统 VFS] [网络堆栈 NS]     │  │
 │  │                      [设备驱动 DD]                                │  │
 │  ├───────────────────────────────────────────────────────────────────┤  │
 │  │            ③ 依 赖 于 体 系 结 构 的 内 核 代 码 (BSP / arch/)     │  │
 │  └────────────────────────────────┬──────────────────────────────────┘  │
 │                           内 核 空 间 (Kernel Space)                     │
 └───────────────────────────────────┼─────────────────────────────────────┘
                                     ▼
 ┌─────────────────────────────────────────────────────────────────────────┐
 │                    底 层 物 理 硬 件 平 台 (CPU / 内存 / 磁盘 / 网卡)    │
 └─────────────────────────────────────────────────────────────────────────┘
            """,
            "简答题拿满分的灵魂就在那条<strong>双通道箭头</strong>：应用程序既可以<strong>经 GNU C 函数库</strong>调用 SCI，也可以<strong>绕过 glibc 直接</strong>调用 SCI！",
        ),
        principle(
            "用户空间、内核空间三层结构与内核 7 大主要组件",
            table(
                ["所属空间", "层级 / 模块名", "核心职责与考场必背要点"],
                [
                    [
                        "<strong>用户空间</strong><br>（两层，隔离保护）",
                        "<strong>应用程序</strong>",
                        "运行用户编写的软件、Shell 等，每个进程拥有独立的虚拟地址空间，受硬件特权级保护。",
                    ],
                    [
                        "<strong>用户空间</strong><br>（★ 高频陷阱！）",
                        "<strong>GNU C 函数库（glibc）</strong>",
                        "为上层应用封装 <code>printf</code>、<code>malloc</code> 等标准接口；<strong>它属于用户空间，不属于内核空间！</strong>",
                    ],
                    [
                        "<strong>内核空间 · 第 1 层</strong>",
                        "<strong>系统调用接口（SCI）</strong>",
                        "连接用户空间与内核的唯一受控大门，提供 <code>read</code>、<code>write</code> 等基础调用及多路复用/多路分解服务。",
                    ],
                    [
                        "<strong>内核空间 · 第 2 层</strong>",
                        "<strong>内核（独立于体系结构）</strong>",
                        "核心资源大管家，对所有 CPU 平台通用，包含 <strong>进程管理（PM）、内存管理（MM）、虚拟文件系统（VFS）、网络堆栈（NS）、设备驱动（DD）</strong>。",
                    ],
                    [
                        "<strong>内核空间 · 第 3 层</strong>",
                        "<strong>依赖于体系结构的内核代码（BSP）</strong>",
                        "位于 Linux 源码的 <code>arch/</code> 子目录，针对 x86、ARM、RISC-V 等具体芯片的汇编与底层硬件适配代码。",
                    ],
                ],
            )
            + p("<strong>Linux 内核 7 大标准组件（选择题常考“以下哪个不属于内核模块”）：</strong>")
            + ul(
                [
                    "① <strong>系统调用接口（SCI）</strong>；② <strong>进程管理（PM）</strong>；③ <strong>虚拟文件系统（VFS）</strong>；④ <strong>内存管理（MM）</strong>；⑤ <strong>网络堆栈（NS）</strong>；⑥ <strong>设备驱动（DD / 设备管理）</strong>；⑦ <strong>依赖于体系结构的内核代码</strong>。",
                    "<strong>高频干扰项排雷：</strong>华农教材和真题标准组件列表中<strong>没有“IO 管理”</strong>这一项！（因为 I/O 操作已分散由 VFS 与设备驱动协同完成）。",
                ]
            ),
        ),
        derivation(
            "跟踪一次 <code>printf(\"Hello\")</code> 如何穿越整张体系结构图",
            [
                "用户自己写的 C 程序在<strong>用户空间</strong>调用标准库函数 <code>printf(\"Hello\")</code>；",
                "<strong>GNU C 函数库（glibc）</strong>（仍在用户空间！）把格式化字符串拼好，触发软中断调用底层的 <code>write()</code> 系统调用；",
                "CPU 切换至特权态进入<strong>内核空间</strong>，第一站命中<strong>系统调用接口（SCI）</strong>；",
                "SCI 将请求分派给<strong>独立于体系结构的内核代码</strong>（经 VFS 定位标准输出设备文件，交给终端设备驱动 DD）；",
                "最后通过<strong>依赖于体系结构的内核代码（BSP）</strong>操作显卡/串口寄存器，把字符显示到你的屏幕上，随后切换回用户态继续执行下一行代码。",
            ],
        ),
        example(
            "例题 1：内核空间归属与组件判断（华农两套真题连击）",
            r"""<p>（1）以下<strong>不属于</strong>内核空间的内容的是（&nbsp;&nbsp;&nbsp;&nbsp;）。<br>
            A. GNU C 函数库 &nbsp;&nbsp; B. 系统调用接口 &nbsp;&nbsp; C. 内核 &nbsp;&nbsp; D. 依赖于体系结构的内核代码</p>
            <p>（2）下列选项<strong>不属于</strong> Linux 内核模块的是（&nbsp;&nbsp;&nbsp;&nbsp;）。<br>
            A. 内存管理 &nbsp;&nbsp; B. 进程管理 &nbsp;&nbsp; C. IO 管理 &nbsp;&nbsp; D. 设备管理</p>""",
            "脑中调出体系结构分层图：用户空间 2 件套（应用 + glibc），内核空间 3 层楼；内核模块牢记“无 IO 管理”。",
            [
                "第（1）题：内核空间自上而下是“系统调用接口 SCI → 内核 → 依赖于体系结构的内核代码”，而 <strong>GNU C 函数库（glibc）</strong> 位于虚线上方的<strong>用户空间</strong>！故选 <strong>A</strong>。",
                "第（2）题：标准内核模块包括进程管理、内存管理、VFS、网络堆栈、设备驱动（设备管理）等，<strong>不包含“IO 管理”</strong>。故选 <strong>C</strong>。",
            ],
            "【审题提醒】试卷 3 第 5 题原卷曾把 GNU 印刷成“GNC C 函数库”，遇到这种印刷笔误不要犹豫，指的就是 GNU C 函数库！",
            tag="华农真题",
        ),
        example(
            "例题 2：简答题 10 分满分答题模板（2020-2021 B 卷简答第 1 题）",
            r"""<p>画出 Linux 操作系统的体系结构图，并说明每个模块的功能与联系。（10 分）</p>""",
            "简答题拿满 10 分必须“图 + 分层功能 + 调用联系”三要素齐全，切忌只画图不写字！",
            [
                "<strong>第一步：画出标准分层框图</strong>（按上方 ASCII 框图画出用户空间 [应用程序 + GNU C 函数库] — 虚线隔离 — 内核空间 [系统调用接口 SCI / 独立于体系结构的内核 / 依赖于体系结构的内核代码 BSP] — 底层硬件平台，且画清应用到 SCI 的直接和间接两条连线）。",
                "<strong>第二步：分点简述各模块功能</strong>：① 应用程序：运行用户任务，各自拥有隔离的虚拟地址空间；② GNU C 函数库：向应用提供标准库封装，简化系统调用；③ 系统调用接口（SCI）：沟通用户空间与内核空间的桥梁，实现 <code>read</code>/<code>write</code> 等调用与多路复用分解；④ 独立于体系结构的内核代码：跨硬件通用的核心资源管理（PM/MM/VFS/NS/DD）；⑤ 依赖于体系结构的内核代码（BSP）：位于 <code>arch/</code> 目录，专门适配具体 CPU 与硬件平台。",
                "<strong>第三步：一句话点明联系</strong>：应用程序既可直接调用 SCI，也可经由 GNU C 函数库调用 SCI；SCI 调度通用内核代码管理资源，最终通过体系结构相关代码（BSP）驱动底层硬件，且用户空间与内核空间相互隔离以保障系统安全。",
            ],
            "画图时务必标出<strong>虚线分界线</strong>（左侧写“用户空间”和“内核空间”），这是老师阅卷一眼给高分的采分点！",
            tag="10 分简答模板",
        ),
        warn(
            "考场最容易栽跟头的两个坑",
            [
                "<strong>坑 1：把 GNU C 函数库画进内核空间</strong>。只要你把 glibc 画到虚线下面，选择题必丢分、简答题直接扣 3 分！",
                "<strong>坑 2：少画“应用程序直接对接 SCI”的箭头</strong>。应用程序并非必须经过 glibc，也可以用汇编/直调方式直接访问系统调用接口。",
                "<strong>坑 3：凭感觉把“IO 管理”当成内核模块</strong>。在操作系统的通论教材里有 I/O 管理，但华农 Linux 课程的标准 7 组件图里明确没有“IO 管理”，选择题考到直接选它！",
            ],
        ),
        tip(
            "名师速记口诀",
            "<strong>“楼上应用和 C 库，虚线隔离保安全；楼下三层进硬件：接口（SCI）→ 通用内核 → 硬件码（BSP）；内核组件七兄弟，记住没有 IO 管！”</strong>",
        ),
    ),
    section(
        "lnx-ch1-s2-2",
        "2. Linux 目录结构、常见目录的作用和存放内容",
        "★ 选择题高频",
        intuition(
            "为什么 Linux 没有 C 盘、D 盘、E 盘？——“一栋大房子按房间功能分类”",
            [
                "用惯 Windows 的同学刚进 Linux 一定会发蒙：“我的 C 盘和 D 盘去哪儿了？新插的 U 盘怎么没弹出 F 盘？”",
                "韩顺平老师打过一个绝妙的比喻：Windows 是<strong>按物理存储划分仓库</strong>，每多一块硬盘就多一个独立的字母院子（C 盘、D 盘、E 盘），互不隶属；而 Linux 遵循 FHS（文件系统层次结构标准），把整台电脑看作<strong>一棵倒置的单一目录树</strong>，唯一的大门就是<strong>根目录 <code>/</code></strong>！",
                "不管你插了 1 块硬盘还是 10 块硬盘、U 盘、光驱，全都要“接枝”到这棵树的某个房间（目录）里。而根目录下面的一级目录，就像一栋精装别墅的各个功能房间：客厅放普通工具（<code>/bin</code>）、管理员工具房（<code>/sbin</code>）、业主卧室区（<code>/home</code>）、房东主卧（<code>/root</code>）、配电箱与总控图纸（<code>/etc</code>）、电器插座面板（<code>/dev</code>）、日记本与快递堆放间（<code>/var</code>）……理解了房间功能，14 个目录看一遍就能记一辈子！",
            ],
        ),
        diagram(
            "Linux FHS 根目录树全景图（标 ★ 为华农真题超高频）",
            r"""
                                    / (根目录：万物的起点)
    ┌────────┬────────┬────────┬────┴───┬────────┬────────┬────────┬────────┬────────┐
    ▼        ▼        ▼        ▼        ▼        ▼        ▼        ▼        ▼        ▼
  /bin     /sbin★   /home★   /root    /etc★    /dev★    /var     /boot    /proc    /mnt
 普通命令  管理员命令 普通用户  root     系统配置  硬件设备  日志/变动 内核引导  内存虚拟  临时挂载
 (ls/cp)  (fdisk)   主目录区  主目录   (passwd) (sda/tty) (/var/log)(vmlinuz) (实时状态)(U盘/光盘)
                                         │
                                    /etc/rc.d/init.d (开机服务脚本)

  其余常见房间：
  ├─ /usr      : 系统软件与只读资源宝库（含 /usr/bin、/usr/sbin★、/usr/include）
  ├─ /lib      : 系统执行与编译程序所需的动态/静态函数库（类似 Windows 的 .dll）
  ├─ /tmp      : 公共临时文件草稿纸（所有人可写，系统重启可能清理）
  └─ /lost+found: 意外断电或文件系统损坏时，fsck 捡回来的“失物招领处”
            """,
            "记目录切忌死背字母：<strong>bin = binary（二进制程序）</strong>，<strong>s = superuser（超级管理员）</strong>，<strong>etc = et cetera（配置杂项）</strong>，<strong>dev = device（设备）</strong>，<strong>var = variable（不断变化的数据）</strong>，<strong>proc = process（进程内存信息）</strong>，<strong>mnt = mount（挂载）</strong>。",
        ),
        principle(
            "大纲 14 个核心目录功能与考频全解表",
            table(
                ["目录路径", "英文词根记忆", "存放内容与核心作用", "真题考频"],
                [
                    ["<code>/sbin</code><br><code>/usr/sbin</code>", "super binary", "存放<strong>系统管理员常用指令集</strong>（如 <code>shutdown</code>、<code>fdisk</code>、<code>ifconfig</code>）。", "<strong>★★★ 必考</strong><br>（试卷 1、3 均考）"],
                    ["<code>/bin</code><br><code>/usr/bin</code>", "binary", "存放<strong>一般用户和管理员都常用的可执行命令</strong>（如 <code>ls</code>、<code>cp</code>、<code>cat</code>）。", "★★☆ 高频对比项"],
                    ["<code>/home</code>", "home", "<strong>普通用户的默认主目录所在位置</strong>；新建用户 <code>tom</code> 默认生成 <code>/home/tom</code>。", "<strong>★★★ 必考</strong><br>（试卷 3 第 4 题）"],
                    ["<code>/root</code>", "root", "<strong>系统管理员（root）的专属主目录</strong>（绝不在 <code>/home/root</code> 下！）。", "★★☆ 经典干扰项"],
                    ["<code>/etc</code>", "et cetera", "<strong>系统配置文件目录</strong>（如 <code>/etc/passwd</code>、<code>/etc/shadow</code>、<code>/etc/hosts</code>）。", "<strong>★★★ 必考</strong><br>（试卷 2 第 7 题）"],
                    ["<code>/etc/rc.d/init.d</code>", "init daemon", "存放传统 SysV 系统开机时载入服务的启动脚本。", "★☆☆ 了解定位"],
                    ["<code>/dev</code>", "device", "存放<strong>系统外部设备装置文件</strong>（如硬盘 <code>/dev/sda</code>、黑洞 <code>/dev/null</code>）。", "<strong>★★★ 必考</strong><br>（试卷 2 第 16 题）"],
                    ["<code>/boot</code>", "boot", "开机启动引导目录，存放 Linux 内核文件 <code>vmlinuz</code> 与引导器 <code>grub</code> 配置。", "★☆☆ 常见干扰项"],
                    ["<code>/var</code>", "variable", "存放<strong>不断变化的文件</strong>，尤其是<strong>系统日志文件</strong>（<code>/var/log</code>）、邮件队列、缓存等。", "★★☆ 常配大题"],
                    ["<code>/proc</code>", "process", "<strong>虚拟内存文件系统</strong>（不占硬盘！），实时映射内核与运行中进程的信息（如 <code>/proc/cpuinfo</code>）。", "★☆☆ 概念高频"],
                    ["<code>/lib</code>", "library", "存放 Linux 执行与编译程序必需的<strong>共享函数库</strong>与内核模块。", "★☆☆ 了解定位"],
                    ["<code>/mnt</code>", "mount", "传统的<strong>临时挂载点目录</strong>（供光驱、U 盘接入挂载；注意外设并非只能挂在这里）。", "★★☆ 第 10 章联动"],
                    ["<code>/tmp</code>", "temporary", "<strong>临时文件目录</strong>（所有用户可读写的公共中转站，写命令大题最爱拿 <code>/tmp/a.txt</code> 出题）。", "★☆☆ 大题常客"],
                    ["<code>/lost+found</code>", "lost + found", "存放系统异常断电或文件系统修复时找回的碎片文件。", "★☆☆ 了解定位"],
                ],
            ),
        ),
        derivation(
            "四大高频易混目录对比辨析",
            [
                "<strong><code>/bin</code> vs <code>/sbin</code></strong>：带 <code>s</code> 的是给 <strong>Superuser（root 管理员）</strong>维护系统用的（如分区、开关机、启停服务）；不带 <code>s</code> 的是普通用户每天敲的基础命令（如 <code>ls</code>、<code>mkdir</code>）。",
                "<strong><code>/home</code> vs <code>/root</code></strong>：新建普通用户 <code>alice</code>，家在 <code>/home/alice</code>；唯有超级管理员 <code>root</code> 住独立豪宅 <code>/root</code>，不住在 <code>/home</code> 小区里！",
                "<strong><code>/dev</code> vs <code>/mnt</code></strong>：<code>/dev</code> 里放的是<strong>硬件的“身份证接口文件”</strong>（如 <code>/dev/sdb1</code>），不能直接当普通文件夹往里存文档；必须把 <code>/dev/sdb1</code> 挂载到 <code>/mnt/usb</code> 这样的<strong>挂载点目录</strong>后，才能在 <code>/mnt/usb</code> 里读写 U 盘数据！",
                "<strong><code>/etc</code> vs <code>/var</code> vs <code>/proc</code></strong>：<code>/etc</code> 存的是“提前写好的静态规则（配置）”；<code>/var</code> 存的是“运行中越写越大的磁盘日志（<code>/var/log</code>）”；<code>/proc</code> 存的是“内存里的实时体检报告”，关机即消失。",
            ],
        ),
        example(
            "例题：华农三套真题目录四连击",
            r"""<p>请依次完成以下 4 道华农历年真题单选：</p>
            <ol>
            <li>用于存放系统管理员常用指令的目录是（&nbsp;&nbsp;）：A. <code>/bin</code> &nbsp; B. <code>/sbin</code> &nbsp; C. <code>/proc</code> &nbsp; D. <code>/lib</code></li>
            <li>默认情况下创建了一个新用户，就会在（&nbsp;&nbsp;）目录下创建一个对应的用户主目录：A. <code>/usr</code> &nbsp; B. <code>/home</code> &nbsp; C. <code>/root</code> &nbsp; D. <code>/etc</code></li>
            <li>用于存放系统配置文件的目录是（&nbsp;&nbsp;）：A. <code>/boot</code> &nbsp; B. <code>/sbin</code> &nbsp; C. <code>/etc</code> &nbsp; D. <code>/proc</code></li>
            <li>用于存放系统外部设备的目录是（&nbsp;&nbsp;）：A. <code>/dev</code> &nbsp; B. <code>/mnt</code> &nbsp; C. <code>/proc</code> &nbsp; D. <code>/lib</code></li>
            </ol>""",
            "紧抓英文词根：管理员=super(sbin)，普通用户家=home，配置=etc，外部设备=device(dev)。",
            [
                "第 1 题：管理员指令 → <code>s</code> 表示 superuser → 选 <strong>B（<code>/sbin</code>）</strong>。",
                "第 2 题：新建普通用户默认家目录位于 <code>/home/用户名</code>，<code>/root</code> 仅是 root 专属 → 选 <strong>B（<code>/home</code>）</strong>。",
                "第 3 题：系统配置文件大本营 → 选 <strong>C（<code>/etc</code>）</strong>。",
                "第 4 题：外部设备文件在 <code>/dev</code>，<code>/mnt</code> 是挂载点目录而非设备文件存放处 → 选 <strong>A（<code>/dev</code>）</strong>。",
            ],
            "【延伸检查】如果在 <code>/var</code> 和 <code>/etc</code> 之间问“系统日志文件放哪里”，请果断选 <strong><code>/var</code>（具体为 <code>/var/log</code>）</strong>！",
            tag="华农真题四连",
        ),
        warn(
            "目录辨析三大常见失误",
            [
                "<strong>误区 1：把新建普通用户的主目录选成 <code>/root</code></strong>。<code>/root</code> 只给 root 一个人住，普通用户全在 <code>/home</code> 下。",
                "<strong>误区 2：混淆 <code>/dev</code>（设备文件）和 <code>/mnt</code>（挂载点）</strong>。问“存放外部设备文件”选 <code>/dev</code>；问“常用于挂载光驱/U 盘的目录”才选 <code>/mnt</code>。",
                "<strong>误区 3：把 <code>/proc</code> 当成硬盘目录</strong>。<code>/proc</code> 是内存里的虚拟文件系统，别往里面乱写普通文档。",
            ],
        ),
        tip(
            "鸟哥+韩顺平目录速记歌",
            "<strong>“<code>/bin</code> 普令 <code>/sbin</code> 管，<code>/home</code> 众家 <code>/root</code> 专；<code>/etc</code> 配置 <code>/var</code> 记日志，<code>/dev</code> 设备 <code>/mnt</code> 挂盘；<code>/boot</code> 引导 <code>/lib</code> 放库，<code>/proc</code> 虚拟在内存！”</strong>",
        ),
    ),
    section(
        "lnx-ch1-s2-3",
        "3. 关机、重启命令与系统运行级别",
        "★ 选择题必考",
        intuition(
            "为什么 Linux 绝不能直接“拔插头”关机？——从内存缓存与多用户协作说起",
            [
                "在个人电脑上死机时直接长按电源键也许能侥幸逃过一劫，但在 Linux 服务器上直接断电是一场灾难！原因有二：第一，Linux 为了提速，会把大量待写入硬盘的数据先缓存在内存的 <strong>Buffer/Cache</strong> 里，强行断电会导致数据根本没写回磁盘，文件系统瞬间损坏；第二，Linux 是<strong>多用户多任务系统</strong>，你按电源的那一秒，后台可能正有几十个用户和数据库在读写文件。",
                "因此，Linux 规定了两道安全锁：① <strong>只有超级管理员 <code>root</code> 才有权执行关机与重启</strong>，普通用户禁止关机；② 关机前系统会自动调用 <code>sync</code> 把内存数据刷回硬盘，并依次通知所有服务体面退场。",
                "至于<strong>系统运行级别（Runlevel 0–6）</strong>，你可以把它理解成汽车的<strong>7 个挡位</strong>：<code>0</code> 挡是彻底熄火（关机），<code>3</code> 挡是纯命令行高速巡航（服务器最省资源的多用户字符模式），<code>5</code> 挡是开了全景天窗和影音娱乐的豪华模式（图形界面 GUI），<code>6</code> 挡是熄火后立刻重新打火（重启）！",
            ],
        ),
        principle(
            "关机命令、重启命令与运行级别（0–6）全解",
            p("<strong>一、关机与重启命令权威对照（权限前提：需要 <code>root</code> 超级管理员权限）：</strong>")
            + table(
                ["操作目标", "正确命令集合", "核心参数与底层含义", "高频真题反例（千万别选错！）"],
                [
                    [
                        "<strong>实现关机</strong>",
                        "<code>shutdown -h now</code><br><code>init 0</code><br><code>halt -p</code><br><code>poweroff -p</code>",
                        "<code>-h</code> = halt（停机）；<code>-p</code> = poweroff（断电）；<code>now</code> = 立刻执行（也可写 <code>+5</code> 表示 5 分钟后，或 <code>22:30</code>）。",
                        "<code>shutdown -r</code> 是重启，<strong>不能关机</strong>！",
                    ],
                    [
                        "<strong>实现重启</strong>",
                        "<code>shutdown -r now</code><br><code>init 6</code><br><code>reboot</code>",
                        "<code>-r</code> = reboot（重启）；<code>reboot -f</code> 强制重启，<code>reboot -d</code> 不写入 <code>wtmp</code> 登录记录。",
                        "<code>halt -f</code> 是强制关机，<strong>不能重启</strong>！",
                    ],
                    [
                        "<strong>安全辅助</strong>",
                        "<code>shutdown -c</code><br><code>shutdown -k</code><br><code>sync</code>",
                        "<code>-c</code> 取消正在倒计时的关机任务；<code>-k</code> 仅发恶作剧警告消息但不真关机；<code>sync</code> 手动将内存缓冲区数据同步写回磁盘。",
                        "<code>shutdown -k</code> <strong>不会</strong>真正关机！",
                    ],
                ],
            )
            + p("<strong>二、系统运行级别（<code>init N</code>，共 0–6 七个级别）：</strong>")
            + table(
                ["级别", "名称与核心特征", "systemd 等价目标（拓展了解）", "考试重要度"],
                [
                    ["<strong><code>0</code></strong>", "<strong>关机级别（Halt）</strong>，执行 <code>init 0</code> 立刻关机（绝不可设为开机默认级别！）", "<code>poweroff.target</code>", "<strong>★★★ 必背</strong>"],
                    ["<code>1</code>", "单用户字符模式（无网络，root 无需密码直接进，常用于忘记 root 密码后救援修复）", "<code>rescue.target</code>", "★☆☆ 了解"],
                    ["<code>2</code>", "多用户字符模式，<strong>不含 NFS</strong> 网络文件共享服务", "<code>multi-user.target</code>", "★☆☆ 区分 3"],
                    ["<strong><code>3</code></strong>", "<strong>完全多用户字符模式（含网络与 NFS）</strong>，企业服务器最常用默认级别", "<code>multi-user.target</code>", "<strong>★★★ 必考</strong>"],
                    ["<code>4</code>", "系统未分配，保留给用户自定义", "—", "★☆☆ 了解"],
                    ["<strong><code>5</code></strong>", "<strong>图形用户界面模式（X11 / GUI）</strong>，带桌面版 Red Hat / CentOS 的默认级别", "<code>graphical.target</code>", "<strong>★★★ 必考</strong>"],
                    ["<strong><code>6</code></strong>", "<strong>重启级别（Reboot）</strong>，执行 <code>init 6</code> 立刻重启（绝不可设为开机默认级别！）", "<code>reboot.target</code>", "<strong>★★★ 必背</strong>"],
                ],
            ),
        ),
        diagram(
            "运行级别 0–6 挡位图与开关机命令映射",
            r"""
   [0] 关机 Halt       ◀── shutdown -h now / halt -p / poweroff / init 0
   [1] 单用户救援       (找回 root 密码专用)
   [2] 多用户无 NFS
   [3] 多用户字符(有网) ◀── 生产服务器默认级别 (纯黑框高并发)
   [4] 用户自定义保留
   [5] 图形界面 GUI     ◀── 桌面版 Red Hat 默认级别 (有鼠标窗口)
   [6] 重启 Reboot     ◀── shutdown -r now / reboot / init 6
            """,
            "记住四个“锚点数字”：<strong>0 关、3 字、5 图、6 重启</strong>；两头（0 和 6）千万不能写进默认启动配置，否则机器一开机就自动关机或无限死循环重启！",
        ),
        derivation(
            "实战演练：如何优雅地定时关机与紧急撤回？",
            [
                "如果服务器 10 分钟后要停机维护，直接敲 <code>shutdown -h +10 \"System maintenance\"</code>，系统会向所有在线终端广播通知，并进入倒计时。",
                "若中途老板通知维护取消，只需再开一个终端执行 <code>shutdown -c</code>（cancel），就能瞬间撤销待执行的关机或重启计划。",
                "在写命令前先看清参数字母：<strong><code>h</code> = halt（停）</strong>、<strong><code>r</code> = reboot（重启）</strong>、<strong><code>p</code> = poweroff（断电）</strong>、<strong><code>f</code> = force（强制）</strong>——所以 <code>halt -f</code> 是“强制停机（关机）”，和重启毫无关系！",
            ],
        ),
        example(
            "例题 1：开关机命令高频陷阱对比（华农真题双连）",
            r"""<p>（1）（2017-2018 B 卷第 6 题）以下指令<strong>不能实现关机</strong>的是（&nbsp;&nbsp;&nbsp;&nbsp;）。<br>
            A. <code>shutdown -h</code> &nbsp;&nbsp; B. <code>init 0</code> &nbsp;&nbsp; C. <code>shutdown -r</code> &nbsp;&nbsp; D. <code>halt -p</code></p>
            <p>（2）（2020-2021 B 卷第 29 题）下面命令<strong>不能实现系统重启</strong>的是（&nbsp;&nbsp;&nbsp;&nbsp;）。<br>
            A. <code>reboot</code> &nbsp;&nbsp; B. <code>shutdown -r</code> &nbsp;&nbsp; C. <code>init 6</code> &nbsp;&nbsp; D. <code>halt -f</code></p>""",
            "把英文单词首字母刻进 DNA：<code>-h</code>(halt) / <code>0</code> / <code>halt</code> 全是关机；<code>-r</code>(reboot) / <code>6</code> / <code>reboot</code> 全是重启。",
            [
                "第（1）题：A（<code>-h</code> 停机）、B（<code>init 0</code> 关机级别）、D（<code>halt -p</code> 停机断电）均可关机；唯有 C 项 <code>shutdown -r</code> 的 <code>-r</code> 是 reboot（重启），不能实现关机。选 <strong>C</strong>。",
                "第（2）题：A（<code>reboot</code>）、B（<code>shutdown -r</code>）、C（<code>init 6</code>）均可重启；D 项 <code>halt -f</code> 是强制关机（不管当前运行级别直接停机），不能实现重启。选 <strong>D</strong>。",
            ],
            "【规律总结】这两道题就是镜像对称的“双胞胎题”：关机题里混一个 <code>-r</code>，重启题里混一个 <code>halt -f</code>！",
            tag="华农真题",
        ),
        example(
            "例题 2：运行级别真题实战（华农 A 卷第 2 题 + 2020 B 卷第 8 题）",
            r"""<p>（1）安装了带图形化界面的 RedHat Linux 系统，默认的运行级别为（&nbsp;&nbsp;&nbsp;&nbsp;）。<br>
            A. 0 &nbsp;&nbsp; B. 3 &nbsp;&nbsp; C. 5 &nbsp;&nbsp; D. 6</p>
            <p>（2）为了使系统启动时进入多用户的字符模式，需要把运行级别设定为（&nbsp;&nbsp;&nbsp;&nbsp;）。<br>
            A. 2 &nbsp;&nbsp; B. 3 &nbsp;&nbsp; C. 5 &nbsp;&nbsp; D. 6</p>""",
            "回忆四挡锚点：0 关、3 多用户字符（标准有网）、5 图形、6 重启。",
            [
                "第（1）题：带图形化界面（GUI）对应运行级别 <strong>5</strong> → 选 <strong>C</strong>。",
                "第（2）题：虽然 2 和 3 都是多用户字符模式，但 2 缺少 NFS 网络支持，Linux 标准默认多用户字符模式固定为 <strong>3</strong> → 选 <strong>B</strong>。",
            ],
            "【进阶小贴士】在 CentOS 7 及以上版本中，可以用 <code>systemctl get-default</code> 查看默认启动目标（<code>multi-user.target</code> 对应级别 3，<code>graphical.target</code> 对应级别 5）。",
            tag="华农真题",
        ),
        warn(
            "开关机与运行级别三大必防坑",
            [
                "<strong>坑 1：把 <code>halt -f</code> 误认成重启</strong>。<code>halt</code> 永远是停机/关机，加 <code>-f</code> 也只是强制停机，绝不会重启！",
                "<strong>坑 2：普通用户直接敲关机命令</strong>。考题如果问“任何用户都可以执行 <code>shutdown -h now</code>”，必须判错（需超级管理员权限）。",
                "<strong>坑 3：把运行级别 2 和 3 混淆</strong>。题目问“多用户字符模式”默认一律选 <strong>3</strong>（带完整网络服务）。",
            ],
        ),
        tip(
            "名师速记口诀",
            "<strong>“0 关 6 重启，3 字 5 图形；<code>-h</code> 停机 <code>-r</code> 重启，<code>halt</code> 永远只管关，普通用户没权限！”</strong>",
        ),
    ),
    section(
        "lnx-ch1-s2-4",
        "4. 低频 / 不考内容速览",
        "了解即可，无需背诵",
        intuition(
            "抓大放小：把 80% 的精力花在必考题，用 3 分钟给低频知识点上道“保险”",
            [
                "本节收纳了第 2 章大纲中列出、但在华农近几年期末考与课堂重点里明确为<strong>极低频/了解即可</strong>的三块内容：安装与远程连接、内核版本号规则、说明文档查看。",
                "虽然它们考到的概率很低，但 2020-2021 B 卷曾冷不丁考过一道<strong>内核版本号选最新稳定版</strong>的选择题，而且实战用 Linux 时，不会用 <code>man</code> 查手册、不会 SSH 远程连服务器几乎寸步难行。因此我们用一张清晰图谱帮你 3 分钟打包搞定，既不浪费时间，又绝不在冷门题上丢分！",
            ],
        ),
        principle(
            "三块低频内容核心速览表",
            table(
                ["知识模块", "核心概念与必知要点", "实战命令 / 判别要点"],
                [
                    [
                        "<strong>1. 安装方式与远程连接</strong>",
                        "· <strong>本地安装</strong>：光盘（CD/DVD）、U 盘、硬盘 ISO 镜像安装（无网也能装，适合单机/虚拟机）。<br>· <strong>网络远程安装</strong>：通过 HTTP、FTP、NFS 服务器拉取镜像（适合机房批量装机）。<br>· <strong>远程连接</strong>：主流用 <strong>SSH（默认端口 22，全程加密）</strong>；老式 <strong>Telnet（端口 23，明文传输不安全）</strong>。",
                        "客户端工具：Xshell、PuTTY、MobaXterm 或终端 <code>ssh root@192.168.1.10</code>。",
                    ],
                    [
                        "<strong>2. Linux 内核版本号</strong>",
                        "格式为 <strong><code>主版本号.次版本号.修订号</code></strong>（例如 <code>2.6.4</code>、<code>3.10.0</code>）：<br>· <strong>早期 2.x 时代旧规则（真题曾考！）</strong>：看中间的<strong>次版本号</strong>——<strong>偶数 = 稳定版</strong>（如 <code>2.4.x</code>、<code>2.6.x</code>），<strong>奇数 = 开发测试版</strong>（如 <code>2.5.x</code>、<code>2.7.x</code>）。<br>· <strong>现代 3.x / 4.x / 5.x / 6.x</strong>：已取消奇偶规则，统一按主线稳定版迭代。",
                        "查看当前系统内核版本：<br><code>uname -r</code>（仅内核版本号）<br><code>uname -a</code>（完整系统信息）",
                    ],
                    [
                        "<strong>3. 说明文档查看</strong>",
                        "遇到陌生命令或忘记参数时，Linux 内置两套权威离线手册：<br>· <strong><code>man 命令名</code></strong>（Manual）：分节详尽、最常用；操作键：<code>空格</code> 翻下页、<code>回车</code> 下一行、<code>/关键词</code> 搜索、<code>q</code> 退出。<br>· <strong><code>info 命令名</code></strong>：超链接树状结构的 GNU 详尽文档。<br>· <strong><code>命令 --help</code></strong>：最精简的一屏参数速查。",
                        "<code>man ls</code><br><code>man 5 passwd</code>（第 1 章查命令，第 5 章查配置文件格式！）",
                    ],
                ],
            ),
        ),
        diagram(
            "传统 Linux 2.x 内核版本号解剖图（防冷门真题！）",
            r"""
                  2   .   6   .   4
                  │       │       │
                  │       │       └── 修订号 (Patch/Release)：数字越大，修复越新
                  │       └────────── 次版本号 (Minor)：★ 旧规则 偶数=稳定版，奇数=开发版 ★
                  └────────────────── 主版本号 (Major)：重大架构变更才升级
            """,
            "记住“<strong>偶稳奇开</strong>”四个字，就算考场撞上冷门版本号题也能 2 秒钟选出满分答案！",
        ),
        derivation(
            "如何用“两步筛选法”做内核稳定版选择题？",
            [
                "<strong>第一步：先剔除“奇数次版本号”的开发版</strong>。检查每个选项中间那位数字（次版本号），凡是奇数（如 <code>2.5.x</code>、<code>2.7.x</code>）全部是测试开发版，直接划掉！",
                "<strong>第二步：在剩下的“偶数稳定版”里挑最大号</strong>。比较剩余稳定版的修订号（或主次版本号），数字最大者就是“最新稳定版”。",
            ],
        ),
        example(
            "例题：冷门真题一击必杀（华农 2020-2021 B 卷第 14 题）",
            r"""<p>某企业需要安装最新的内核稳定版本，应该安装（&nbsp;&nbsp;&nbsp;&nbsp;）。</p>
            <ul>
            <li>A. <code>2.6.3</code></li>
            <li>B. <code>2.6.4</code></li>
            <li>C. <code>2.7.5</code></li>
            <li>D. <code>2.7.6</code></li>
            </ul>""",
            "企业生产环境绝不能装测试开发版！立刻套用“偶稳奇开”法则筛选。",
            [
                "观察四个选项的中间数字（次版本号）：C（<code>2.7.5</code>）和 D（<code>2.7.6</code>）中间是 <code>7</code>（奇数），属于<strong>开发测试版</strong>，虽然数字更大但不能给企业生产环境使用，直接排除！",
                "剩余 A（<code>2.6.3</code>）和 B（<code>2.6.4</code>）中间都是 <code>6</code>（偶数），均为<strong>稳定版</strong>。",
                "比较末尾修订号：<code>4 &gt; 3</code>，因此最新的稳定版本是 <code>2.6.4</code>。故选 <strong>B</strong>。",
            ],
            "【举一反三】如果平时在自己的虚拟机上敲 <code>uname -r</code> 看到 <code>3.10.0-1160.el7.x86_64</code>，说明这是 CentOS 7（<code>el7</code>）、64 位（<code>x86_64</code>）的 3.10 长期维护内核，从 3.0 起已不再采用奇偶区分规则。",
            tag="华农真题",
        ),
        warn(
            "低频内容的复习避坑提示",
            [
                "<strong>切忌本末倒置</strong>：不要花一小时去背 Linux 安装向导的分区步骤或 <code>man</code> 的全部 9 个章节，考试极少涉及。",
                "<strong>审题防“唯最大论”</strong>：做内核版本号题时，千万别不看中间的奇偶数直接挑最大的 <code>2.7.6</code>，那正好掉进出题人的圈套！",
            ],
        ),
        tip(
            "名师速记口诀",
            "<strong>“版本号，看中间，偶数稳定奇数验；忘参数，问 <code>man</code> 哥，空格翻页 <code>q</code> 退出！”</strong>",
        ),
    ),
]
