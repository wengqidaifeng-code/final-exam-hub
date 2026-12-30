# -*- coding: utf-8 -*-
"""
《Linux 操作系统》零基础教科书级精讲：第 9 章（GCC 编译、Makefile、GDB 与动静态库）& 第 10 章（磁盘命名、VFS、进程与 crontab 定时任务）
对应 linux-os.json 中的 ch=8（6 节）与 ch=9（7 节），共 13 节。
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
# 第 9 章（ch=8）：GCC 编译、Makefile、GDB 与动静态库（6 节）
# ============================================================================

CH8_SECTIONS = [
    section(
        "lnx-ch8-syl",
        "本章考纲范围与高频焦点",
        "考纲定位",
        callout(
            "考试大纲原话（第 9 讲）",
            [
                "<code>gcc</code> 命令使用（一次编译、分开编译、不同目录、指定头文件）",
                "<code>make</code> 工具",
                "<code>make</code> 层次图、<code>makefile</code> 文件",
                "<code>gdb</code> 调试工具的基本使用",
                "静态函数库的创建与使用",
                "动态函数库的创建与使用",
            ],
        ),
        diagram(
            "第 9 章零基础学习地图与知识全景图",
            r"""
            [第 9 章：Linux C 语言工程开发四件套——编、建、调、库]
                                      │
        ┌─────────────────────┬───────┴───────────┬─────────────────────┐
        ▼                     ▼                   ▼                     ▼
  ① GCC 四阶段与选项    ② Makefile 依赖互转  ③ GDB 动态调试       ④ 静态库 vs 动态库
  (Makefile 底座)       (必考 10 分大题!)    (简答 + 选择必考!)    (只考概念对比)
        │                     │                   │                     │
  .c ─-E─▶ .i ─-S─▶ .s   目标: 依赖列表       前提: gcc -g          .a(编译整合/体积大)
  ─-c─▶ .o ──▶ 可执行    [Tab] 命令!          file/list/break/run   .so(运行加载/省空间!)
  -o -c -g -I -L -l      层次图 ↔ Makefile    next(不进) vs step(进) 升级动态库免重编译
            """,
            "本章结构极其清晰：<strong>GCC 是砖块，Makefile 是自动砌墙图纸（10 分必考大题），GDB 是排错听诊器，动静态库是代码零件仓库</strong>！",
        ),
    ),
    section(
        "lnx-ch8-s1",
        "本章考情定位（怎么考）",
        "考情定位",
        table(
            ["考情维度", "华农三套真题规律与复习策略"],
            [
                [
                    "<strong>综合应用大题（必考 10 分！）</strong>",
                    "<strong><code>Makefile</code> 与目标依赖关系图（层次图）双向互转</strong>！三套真题全部压轴必考：① 给依赖图写 <code>Makefile</code>（含同目录与跨子目录 <code>-If1 -If2</code> 两种版本）；② 给带宏变量 <code>CC/OBJS/CFLAGS</code> 的 <code>Makefile</code> 画依赖层次图！",
                ],
                [
                    "<strong>简答题 + 选择题高频必考</strong>",
                    "① <strong>写出至少 5 个 <code>gdb</code> 常用调试命令及作用</strong>（2017 B 卷简答原题）；② <strong>单步不进函数用 <code>next</code> vs 进函数用 <code>step</code></strong>（A 卷、2020 B 卷两套卷重复考！）；③ 指定生成的可执行文件名用 <code>gcc -o</code>。",
                ],
                [
                    "<strong>低频 / 只考概念区别</strong>",
                    "<strong>静态函数库（<code>.a</code>）与动态函数库（<code>.so</code>）的概念对比</strong>（不考复杂创建命令，重点记动态库<strong>多程序共享、极大节省硬盘空间、升级无需重编译</strong>）。",
                ],
            ],
        ),
        tip(
            "本章稳拿 15+ 分攻略",
            "把 <strong>9.2 节的三套真题 Makefile 互转</strong>亲手写一遍、画一遍（牢记 <strong>Tab 缩进、依赖写 <code>.h</code> 但 <code>gcc -c</code> 只编 <code>.c</code>、跨目录加 <code>-I</code></strong>），再按调试顺序顺背 7 个 GDB 命令，本章几乎 0 失分！",
        ),
    ),
    section(
        "lnx-ch8-s2-1",
        "1. GCC 编译过程与常用选项",
        "Makefile 编写基础",
        intuition(
            "把一份英文菜谱（.c 源码）做成热腾腾的满汉全席（可执行程序）：GCC 四道精密厨房工序！",
            [
                "你在 Dev-C++ 或 VS 里点一下绿色三角形，程序就跑起来了，其实背后编译器默默完成了<strong>四道流水线工序</strong>，而在 Linux 里 <strong>GCC（GNU Compiler Collection）</strong>让你能精确停在任意一道工序查看中间产物：",
                "① <strong>预处理（<code>-E</code> → <code>.i</code>）</strong>：厨房洗菜备料——把 <code>#include</code> 头文件全文抄进来、把 <code>#define</code> 宏展开替换、把所有注释删干净；",
                "② <strong>编译（<code>-S</code> → <code>.s</code>）</strong>：翻译菜谱——检查 C 语法错误、优化逻辑，把 C 代码翻译成对应 CPU 的<strong>汇编语言代码</strong>；",
                "③ <strong>汇编（<code>-c</code> → <code>.o</code>）</strong>：切成标准半成品——把汇编代码翻译成 CPU 认识的二进制机器码，生成<strong>目标文件（Object File，<code>.o</code>）</strong>（此时还不能单独跑，因为调用别人的函数还没接上线！）；",
                "④ <strong>链接（无阶段参数 → 可执行文件）</strong>：拼盘上桌——把你自己的多个 <code>.o</code> 文件和系统库（如 <code>printf</code> 所在的 <code>libc</code>）全部焊在一起，生成最终能直接 <code>./hello</code> 运行的可执行文件！",
            ],
        ),
        diagram(
            "GCC 编译四阶段流水线与核心选项对应图（记准 E-S-c 三个字母！）",
            r"""
   [源码 hello.c]
         │
         │  ① 预处理：gcc -E hello.c -o hello.i   (展开 #include / #define，去注释)
         ▼
   [预处理文件 hello.i]
         │
         │  ② 编译：  gcc -S hello.i -o hello.s   (语法检查、优化 → 汇编代码)
         ▼
   [汇编文件 hello.s]
         │
         │  ③ 汇编：  gcc -c hello.s -o hello.o   (汇编 → 二进制机器码目标文件；★ 只编译不链接!)
         ▼
   [目标文件 hello.o]  +  [其他模块 .o / 函数库 .a/.so]
         │
         │  ④ 链接：  gcc hello.o say.o -o hello  (解析符号引用 → 最终可执行文件)
         ▼
   [可执行文件 hello]  ──▶ 运行 ./hello  (默认不加 -o 时生成名为 a.out)
            """,
            "超好记的键盘彩蛋：前三个阶段参数连起来正好是键盘左上角的 <strong><code>E-S-c</code>（Esc 键）</strong>，产物后缀依次是 <strong><code>.i → .s → .o</code></strong>（像光盘 ISO！）！",
        ),
        principle(
            "GCC 必背常用选项与三种多文件编译场景全解",
            table(
                ["GCC 选项", "精确作用与必背细节", "高频实战示例"],
                [
                    ["<strong><code>-o file</code></strong><br>（选择必考！）", "<strong>指定输出文件名</strong>（若省略 <code>-o</code>，链接默认生成 <code>a.out</code>，<code>-c</code> 默认生成同名 <code>.o</code>）。", "<code>gcc hello.c -o hello</code>"],
                    ["<strong><code>-c</code></strong><br>（Makefile 核心！）", "<strong>只编译（含预处理+编译+汇编）不链接</strong>，直接生成 <code>.o</code> 目标文件。", "<code>gcc -c main.c -o main.o</code>"],
                    ["<strong><code>-g</code></strong><br>（GDB 必备！）", "在可执行文件中写入<strong>调试符号信息</strong>；使用 <code>gdb</code> 调试前编译<strong>必须</strong>加此选项！", "<code>gcc -g sum.c -o sum</code>"],
                    ["<strong><code>-I 目录</code></strong><br>（大写 I，必考！）", "<strong>指定头文件（<code>.h</code>）的额外搜索目录</strong>（当 <code>.h</code> 不在当前目录或 <code>/usr/include</code> 时必用，紧贴或空格均可）。", "<code>gcc -c main.c -o main.o -If1 -If2</code>"],
                    ["<strong><code>-L 目录</code></strong> / <strong><code>-l 库名</code></strong>", "· <strong>大写 <code>-L</code></strong>：添加函数库文件（<code>.a</code>/<code>.so</code>）的搜索目录；<br>· <strong>小写 <code>-l</code></strong>：指定要链接的库名（<strong>砍掉前缀 <code>lib</code> 和后缀 <code>.so/.a</code></strong>！如数学库 <code>libm.so</code> 写 <code>-lm</code>）。", "<code>gcc main.c -L./lib -lmymath -o main</code>"],
                    ["<strong><code>-Wall</code></strong>", "打开所有常见编译器警告提示（强烈推荐，Makefile 真题常写 <code>CFLAGS=-Wall -c</code>）。", "<code>gcc -Wall -c hi.c -o hi.o</code>"],
                    ["<code>-E</code> / <code>-S</code>", "<code>-E</code> 仅预处理输出 <code>.i</code>；<code>-S</code> 编译到汇编停止输出 <code>.s</code>。", "<code>gcc -S main.c -o main.s</code>"],
                ],
            )
            + p("<strong>大纲点名的三种多文件编译场景对比：</strong>")
            + ol(
                [
                    "<strong>场景 1 · 一次编译</strong>：<code>gcc hello.c say_hello.c -o hello</code>（一步到位，硬盘上不保留中间 <code>.o</code> 文件，适合 2 个小文件）。",
                    "<strong>场景 2 · 分开编译再链接</strong>：先各自生成 <code>.o</code>（<code>gcc -c say_hello.c -o say_hello.o</code>、<code>gcc -c hello.c -o hello.o</code>），最后汇总链接（<code>gcc hello.o say_hello.o -o hello</code>）——这就是 <strong>Makefile 增量编译的基石</strong>！",
                    "<strong>场景 3 · 不同目录 + 指定头文件</strong>：假如 <code>say_hello.c</code> 和 <code>say_hello.h</code> 都在 <code>functions/</code> 子目录里，而 <code>hello.c</code> 里写着 <code>#include \"say_hello.h\"</code>，编译必须通过 <strong><code>-I functions</code></strong> 指路：<code>gcc hello.c functions/say_hello.c -o hello -I functions</code>！",
                ]
            ),
        ),
        derivation(
            "GCC 找头文件与找库文件的 <code>-I / -L / -l</code> 搜索链路规则",
            [
                "<strong>头文件搜索顺序</strong>：遇到 <code>#include \"a.h\"</code> 先查当前源码目录 → 再查 <strong><code>-I</code> 指定的额外目录</strong> → 最后查系统默认目录 <code>/usr/include</code>；遇到 <code>#include &lt;stdio.h&gt;</code> 则直接查 <code>-I</code> 目录与 <code>/usr/include</code>。",
                "<strong>函数库搜索与命名裁剪规则</strong>：若你在目录 <code>./mylib</code> 下放了动态库 <code>libcalc.so</code>，链接时必须给两个参数：用 <strong><code>-L./mylib</code></strong> 告诉链接器去哪个文件夹找，再用 <strong><code>-lcalc</code></strong>（自动补齐前缀 <code>lib</code> 和后缀 <code>.so/.a</code>）告诉链接器找哪一个库！",
            ],
        ),
        example(
            "例题：GCC 核心选项真题 + 跨目录分开编译实战（华农 2020 B 卷第 1 题 & A 卷铺垫）",
            r"""<p>（1）（2020 B 卷第 1 题）通过指定 gcc 的（&nbsp;&nbsp;&nbsp;&nbsp;）选项，可以指定生成的可执行文件名。<br>
            A. <code>-o</code> &nbsp;&nbsp; B. <code>-g</code> &nbsp;&nbsp; C. <code>-c</code> &nbsp;&nbsp; D. <code>-w</code></p>
            <p>（2）工程目录结构如下：当前目录有 <code>main.c</code>，子目录 <code>f1/</code> 有 <code>a.c</code> 和 <code>a.h</code>，子目录 <code>f2/</code> 有 <code>b.c</code> 和 <code>b.h</code>，且 <code>main.c</code> 同时引用了 <code>a.h</code> 和 <code>b.h</code>。请用<strong>分开编译</strong>方式写出生成最终可执行文件 <code>main</code> 的 4 条 <code>gcc</code> 命令。</p>""",
            "第（1）题记 <code>-o</code> = output；第（2）题牢记：编 <code>.o</code> 必须加 <code>-c</code> 且只传 <code>.c</code> 不传 <code>.h</code>，哪个文件引用了子目录里的头文件就加对应 <code>-I子目录</code>！",
            [
                "第（1）题：<code>-o</code> 指定输出文件名；<code>-g</code> 加调试信息；<code>-c</code> 只编译不链接；<code>-w</code> 关闭警告。故本题选 <strong>A</strong>。",
                "第（2）题 4 条标准分开编译命令："
                + code_block(r"""gcc -c f1/a.c -o a.o -If1
gcc -c f2/b.c -o b.o -If2
gcc -c main.c -o main.o -If1 -If2
gcc a.o b.o main.o -o main"""),
            ],
            "【大题直通车】仔细看第（2）题这 4 条命令——把它们配上依赖行和 Tab 缩进，就是华农最新版 A 卷价值 10 分的 <strong>Makefile 真题标准答案</strong>！",
            tag="真题与工程实战",
        ),
        warn(
            "GCC 编译四大高频失误",
            [
                "<strong>失误 1：把 <code>.h</code> 头文件写进 <code>gcc</code> 编译命令里</strong>！千万不要写 <code>gcc -c main.c a.h -o main.o</code>！头文件是通过源码里的 <code>#include</code> + <code>-I目录</code> 自动引入的，命令里<strong>只写 <code>.c</code> 文件</strong>！",
                "<strong>失误 2：链接生成最终可执行文件时误加了 <code>-c</code></strong>！<code>-c</code> 表示只编译不链接，在最后一步 <code>gcc a.o b.o -o main</code> 时<strong>绝对不能加 <code>-c</code></strong>！",
                "<strong>失误 3：混淆大写 <code>-I</code>（头文件路径）和小写 <code>-l</code>（链接库名）</strong>！字体里大写 I 和小写 l 长得极像，卷面手写时请把大写 <code>I</code> 加上下横杠，小写 <code>l</code> 写成手写体 ℓ 或确保清晰区分！",
                "<strong>失误 4：用 GDB 调试时忘了在编译时加 <code>-g</code></strong>，导致 GDB 里看不到源码行号和变量名。",
            ],
        ),
        tip(
            "名师速记口诀",
            "<strong>“阶段顺序 <code>E-S-c</code>，产物 <code>.i → .s → .o</code>；<code>-o</code> 定名、<code>-c</code> 出 <code>.o</code>、<code>-g</code> 备调试、<code>-Wall</code> 开警告；大 <code>-I</code> 找头文件，大 <code>-L</code> 找库目录，小 <code>-l</code> 掐头去尾连库名！”</strong>",
        ),
    ),
    section(
        "lnx-ch8-s2-2",
        "2. make 工具、 Makefile 与依赖层次图",
        "★ 必考 10 分大题",
        intuition(
            "为什么 1000 个 .c 文件的大项目绝不能每次都手工全量重编？——“按时间戳精准补考的智能监工”",
            [
                "假设你正在开发 Linux 内核，项目里有 1000 个 <code>.c</code> 源文件，全量从头编译一遍要 20 分钟。现在你只是顺手修改了其中 1 个文件 <code>hi.c</code> 里的一个拼写错误，难道要把另外 999 个根本没动过的文件再白白重编 20 分钟吗？太蠢了！",
                "于是天才工程师发明了 <strong><code>make</code> 自动化构建工具</strong>和它的图纸——<strong><code>Makefile</code></strong>！它的核心聪明之处只有一句话——<strong>增量编译（基于文件最新修改时间戳对比）</strong>：只要你敲下 <code>make</code>，它就顺着依赖树逐个检查：<strong>“如果目标文件还不存在，或者它的任何一个依赖项的修改时间比目标文件更新，就只重新执行这一条命令；否则纹丝不动直接复用旧的 <code>.o</code>！”</strong>1000 个文件改 1 个，1 秒编完！",
            ],
        ),
        diagram(
            "Makefile 目标依赖层次图（华农三套真题标准画法！）",
            r"""
   【以 2017 B 卷真题为例：hello 依赖 hi.o / hello.o / hey.o】

                          ┌─────────┐
                          │  hello  │   ◀── 最终目标（放在最顶层 / Makefile 第 1 条规则）
                          └────┬────┘
              ┌────────────────┼────────────────┐
              ▼                ▼                ▼
         ┌────────┐       ┌─────────┐      ┌─────────┐
         │  hi.o  │       │ hello.o │      │  hey.o  │   ◀── 中间目标 (.o)
         └──┬──┬──┘       └─┬──┬──┬─┘      └──┬───┬──┘
            │  │            │  │  │           │   │
            ▼  └─────┬──────┘  │  └─────┬─────┘   ▼
       ┌──────┐  ┌──────┐  ┌───────┐ ┌──────┐ ┌──────┐
       │ hi.c │  │ hi.h │  │hello.c│ │hey.h │ │hey.c │   ◀── 底层源文件与共用头文件
       └──────┘  └──────┘  └───────┘ └──────┘ └──────┘
                   ▲                    ▲
                   └── ★ 共用头文件只画 1 个框，分出多条线连向上方多个 .o！ ★
            """,
            "注意画图规则（2020 B 卷给 Makefile 画依赖图考过！）：<strong>同一个共用头文件（如 <code>hi.h</code>、<code>fun1.h</code>）在图里只画 1 个节点框</strong>，分别连线指向所有依赖它的 <code>.o</code> 目标，千万别重复画两个 <code>hi.h</code>！",
        ),
        principle(
            "Makefile 基本语法、宏变量、自动变量与两大铁律",
            p("<strong>一、规则三要素与伪目标模板：</strong>")
            + code_block(
                "# 规则格式：目标: 依赖项1 依赖项2 ...\n"
                "# [Tab]   生成命令（★ 命令行行首必须是 Tab 键，绝不能是空格！）\n\n"
                "CC = gcc\n"
                "CFLAGS = -Wall -c\n"
                "OBJS = hi.o hello.o hey.o\n\n"
                "hello: ${OBJS}\n"
                "\t${CC} -Wall ${OBJS} -o hello\n\n"
                "hi.o: hi.c hi.h\n"
                "\t${CC} ${CFLAGS} hi.c -o hi.o\n\n"
                ".PHONY: clean\n"
                "clean:\n"
                "\trm -f *.o hello"
            )
            + table(
                ["核心概念 / 符号", "含义与用法说明", "考场实战要点"],
                [
                    ["<strong>第一条规则 = 默认终极目标</strong>", "执行 <code>make</code>（不带参数）时，默认递归构建文件中出现的<strong>第一条规则的目标</strong>。", "永远把最终可执行文件（如 <code>hello</code> / <code>main</code>）写在 Makefile 最顶部！"],
                    ["<strong>宏变量定义与引用</strong>", "定义：<code>CC=gcc</code>、<code>OBJS=a.o b.o</code>；引用：<code>${CC}</code> 或 <code>$(CC)</code>。", "2020 B 卷阅读 Makefile 画层次图直接出现 <code>${CC}</code>、<code>${CFLAGS}</code>、<code>${OBJS}</code>！"],
                    ["<strong>三大自动变量</strong><br>（高阶加分了解）", "· <strong><code>$@</code></strong>：当前规则的<strong>目标名</strong>；<br>· <strong><code>$^</code></strong>：当前规则的<strong>所有依赖项</strong>（去重）；<br>· <strong><code>$&lt;</code></strong>：当前规则的<strong>第一个依赖项</strong>。", "如 <code>hi.o: hi.c hi.h</code> 的命令可精简为 <code>gcc -c $&lt; -o $@</code>（考试直接写全文件名更稳妥不易错！）。"],
                    ["<strong>清理规则 <code>clean</code></strong>", "没有依赖项，执行 <code>make clean</code> 删除所有中间 <code>.o</code> 和可执行文件。", "加上 <code>.PHONY: clean</code> 声明为伪目标，防目录中恰好有名为 <code>clean</code> 的同名文件干扰。"],
                ],
            ),
        ),
        derivation(
            "10 分大题“依赖图 ↔ Makefile 双向互转”四步万能公式",
            [
                "<strong>方向 A（看依赖层次图 → 写 Makefile，2017 B 卷 & A 卷真题）</strong>：<br>"
                "① <strong>自顶向下数节点</strong>：除了最底层叶子节点（<code>.c</code>、<code>.h</code>），图中有几个非叶节点（1 个可执行文件 + N 个 <code>.o</code>），Makefile 就恰好写 <strong>N+1 条规则</strong>；<br>"
                "② <strong>照连线抄依赖</strong>：每个节点往下连着谁，冒号右边就一字不漏全抄上（<strong>注意：冒号右边依赖项里必须包含 <code>.h</code> 头文件！</strong>）；<br>"
                "③ <strong>按类型填命令（行首务必缩进并标明 Tab！）</strong>：<br>"
                "&nbsp;&nbsp;· 顶层可执行文件：<code>gcc a.o main.o b.o -o main</code>（<strong>绝不加 <code>-c</code>！</strong>）；<br>"
                "&nbsp;&nbsp;· 中间 <code>.o</code> 文件：<code>gcc -c 对应的.c -o 对应的.o</code>（<strong>命令里只编 <code>.c</code>，绝不把 <code>.h</code> 写进 <code>gcc</code> 参数里！</strong>）；<br>"
                "④ <strong>终极查目录（A 卷核心拉分点！）</strong>：只要发现依赖项里有带路径的头文件（如 <code>f1/a.h</code>、<code>f2/b.h</code>），立刻在该条 <code>gcc -c</code> 命令后补齐 <strong><code>-If1</code></strong>、<strong><code>-If2</code></strong>！",
                "<strong>方向 B（读 Makefile → 画依赖层次图，2020 B 卷真题）</strong>：<br>"
                "① 先展开所有宏变量（如 <code>${OBJS}</code> 替换成 <code>main.o fun1.o fun2.o</code>）；<br>"
                "② 逐条读取每行 <code>目标: 依赖1 依赖2 ...</code>，画出“上目标 → 下依赖”的树形层级；<br>"
                "③ 合并所有同名共用头文件为单个框（如 <code>fun1.h</code> 同时连向 <code>fun1.o</code> 和 <code>main.o</code>），检查边数是否与依赖项总数一致！",
            ],
        ),
        example(
            "例题 1：跨目录带 -I 头文件写 Makefile 压轴真题（华农最新版 A 卷综合题第 2 题，10 分！）",
            r"""<p>根据以下依赖关系写出完整的 <code>Makefile</code> 文件内容（假设 <code>Makefile</code> 与 <code>main.c</code> 在同一目录）：<br>
            · <code>main</code> 依赖 <code>a.o</code>、<code>main.o</code>、<code>b.o</code>；<br>
            · <code>a.o</code> 依赖 <code>f1/a.c</code>、<code>f1/a.h</code>；<br>
            · <code>main.o</code> 依赖 <code>main.c</code>、<code>f1/a.h</code>、<code>f2/b.h</code>；<br>
            · <code>b.o</code> 依赖 <code>f2/b.c</code>、<code>f2/b.h</code>。</p>""",
            "四步法直接套用：4 个非叶节点 = 4 条规则；<code>f1/a.h</code> 和 <code>f2/b.h</code> 在子目录下，必须配 <code>-If1</code> 和 <code>-If2</code>；命令行前必须 Tab 缩进！",
            [
                "完整 10 分满分 <code>Makefile</code>："
                + code_block(
                    "main: a.o main.o b.o\n"
                    "\tgcc a.o main.o b.o -o main\n"
                    "a.o: f1/a.c f1/a.h\n"
                    "\tgcc -c f1/a.c -o a.o -If1\n"
                    "main.o: main.c f1/a.h f2/b.h\n"
                    "\tgcc -c main.c -o main.o -If1 -If2\n"
                    "b.o: f2/b.c f2/b.h\n"
                    "\tgcc -c f2/b.c -o b.o -If2\n"
                    "clean:\n"
                    "\trm -f *.o main"
                ),
                "<strong>增量编译模拟验证</strong>：假如先执行一次 <code>make</code> 全部编完，随后仅修改了 <code>f2/b.h</code> 并保存，再次执行 <code>make</code> 会触发哪几条规则？<br>"
                "① <code>a.o</code> 的依赖（<code>f1/a.c</code>、<code>f1/a.h</code>）没变 → <strong>跳过不重编</strong>！<br>"
                "② <code>main.o</code> 和 <code>b.o</code> 都依赖了 <code>f2/b.h</code>（比旧 <code>.o</code> 更新）→ <strong>重新编译 <code>main.o</code> 和 <code>b.o</code></strong>！<br>"
                "③ <code>main</code> 依赖的 <code>main.o</code>、<code>b.o</code> 变新了 → <strong>重新链接生成 <code>main</code></strong>！",
            ],
            "【纸质考卷书写高分技巧】在手写答题纸上，为了向阅卷老师证明你记得 Tab 铁律，除了把命令行明显缩进 4–8 格之外，还可以顺手在卷边加一行小注释“（注：每条命令前均以 Tab 键缩进）”，专业满分！",
            tag="华农 10 分必考真题",
        ),
        example(
            "例题 2：读带宏变量 Makefile 反画依赖图（华农 2020-2021 B 卷综合题第 1 题）",
            r"""<p>根据下面 <code>Makefile</code> 内容，画出其目标依赖关系层次图（并指出原卷代码里暗藏的一个小笔误！）：</p>"""
            + code_block(
                "CC=gcc\n"
                "OBJS=main.o fun1.o fun2.o\n"
                "CFLAGS=-Wall -c\n"
                "main: main.o fun1.o fun2.o\n"
                "\t${CC} ${OBJS} -o main\n"
                "fun2.o: fun2.c fun2.h\n"
                "\t${CC} ${CFLAGS} fun2.c -o fun2.o\n"
                "fun1.o: fun1.c fun1.h\n"
                "\t${CC} ${CFLAGS} fun1.c -o fun1.o\n"
                "main.o: main.c fun1.h fun2.h\n"
                "\t${CC} ${CFLAGS} main.c -o main.o"
            ),
            "只盯 4 行含冒号的 <code>目标: 依赖</code> 关系，把共用头文件 <code>fun1.h</code>、<code>fun2.h</code> 合并为单个节点！",
            [
                "画出的标准依赖层次图如下："
                + diagram(
                    "例题 2 目标依赖层次图标准答案",
                    r"""
                         ┌────────┐
                         │  main  │
                         └───┬────┘
             ┌───────────────┼───────────────┐
             ▼               ▼               ▼
        ┌────────┐      ┌────────┐      ┌────────┐
        │ fun1.o │      │ main.o │      │ fun2.o │
        └──┬──┬──┘      └─┬──┬─┬─┘      └──┬──┬──┘
           │  │           │  │ │           │  │
           ▼  └────┬──────┘  │ └─────┬─────┘  ▼
      ┌────────┐┌──────┐┌──────┐┌──────┐┌────────┐
      │ fun1.c ││fun1.h││main.c││fun2.h││ fun2.c │
      └────────┘└──────┘└──────┘└──────┘└────────┘
                    """,
                ),
                "<strong>顺便识别原卷小彩蛋</strong>：2020 B 卷原卷第 5 行曾错印成 <code>${CC} ${CFLAGS} ${OBJS} -o main</code>（因为 <code>CFLAGS</code> 含有 <code>-c</code>，链接最终 <code>main</code> 时实战不能带 <code>-c</code>！）。做画图题时不影响看冒号依赖关系，但自己手写 Makefile 时切记：<strong>链接那行绝不能带 <code>-c</code>！</strong>",
            ],
            "【核验边数】图中连线总数 = 3(main) + 2(fun1.o) + 3(main.o) + 2(fun2.o) = 10 条边，与 Makefile 中冒号右侧的 10 个依赖项严丝合缝！",
            tag="华农 10 分互转真题",
        ),
        warn(
            "Makefile 手写五大扣分铁雷",
            [
                "<strong>铁雷 1：命令行前用空格代替 Tab 键</strong>。实战中 <code>make</code> 会直接报 <code>Makefile:2: *** missing separator. Stop.</code>，考场手写必须清晰缩进并牢记“Tab 铁律”！",
                "<strong>铁雷 2：把 <code>.h</code> 放进 <code>gcc -c</code> 命令里编译</strong>。记住铁律：<strong>冒号右侧依赖表要写 <code>.h</code>（这样改头文件才会触发重编），但下面 <code>gcc -c</code> 命令里只写 <code>.c</code>！</strong>",
                "<strong>铁雷 3：跨子目录头文件忘写 <code>-I目录</code></strong>。如依赖 <code>f1/a.h</code> 和 <code>f2/b.h</code>，命令漏掉 <code>-If1 -If2</code> 会立刻扣 2–4 分！",
                "<strong>铁雷 4：最终可执行文件链接命令误写 <code>-c</code></strong>。",
                "<strong>铁雷 5：画依赖图时把共用头文件重复画了两次</strong>（画了两个 <code>fun1.h</code> 框）。必须合为一个框分出多条线！",
            ],
        ),
        tip(
            "名师速记口诀",
            "<strong>“终极目标排第一，目标冒号接依赖；命令顶格缩 <code>Tab</code> 键，空格代替准报错；依赖写 <code>.h</code> 编只 <code>.c</code>，子目录头文件加 <code>-I</code>，链接 <code>main</code> 绝不带 <code>-c</code>！”</strong>",
        ),
    ),
    section(
        "lnx-ch8-s2-3",
        "3. GDB 调试工具",
        "★ 简答 + 选择高频",
        intuition(
            "“给正在奔跑的程序按下暂停键并透视每一滴血液”：静态排错 vs 动态调试 GDB！",
            [
                "写 C 程序会遇到两种截然不同的 Bug：第一种是少打分号、拼错函数名——编译器 GCC 当场就给你画红线报错，这叫<strong>静态调试</strong>；第二种更折磨人——编译 0 报错顺利通过，可一运行要么算错数、要么直接吐出 <code>Segmentation fault (core dumped)</code>（段错误）崩了！这种运行时逻辑漏洞，必须靠 <strong>动态调试工具 GDB（GNU Debugger）</strong>来破案！",
                "怎么让 GDB 看懂你原本写的 C 源码行号和变量名？<strong>唯一前提：用 GCC 编译时必须加上 <code>-g</code> 选项</strong>（如 <code>gcc -g sum.c -o sum</code>），把源码行号和变量符号表打包进可执行文件！接着启动 GDB，你就像拥有了时间暂停超能力：随时打断点冻结时间（<code>break</code>）、一行行慢放（<code>next</code> / <code>step</code>）、用 X 光透视任意变量此刻的数值（<code>print</code>）！",
            ],
        ),
        diagram(
            "GDB 动态调试 7 步标准生命链（顺着调试流程一气呵成背 7 个命令！）",
            r"""
  [前置：gcc -g sum.c -o sum]  ──▶ 启动 gdb ──▶ ① file sum     (加载可执行程序)
                                                      │
                                                      ▼
                                                ② list (l)     (查看带行号的源码)
                                                      │
                                                      ▼
                                                ③ break (b) 12 (在第 12 行或函数设断点)
                                                      │
                                                      ▼
                                                ④ run (r)      (启动运行，停在断点处)
                                                      │
                                       ┌──────────────┴──────────────┐
                                       ▼                             ▼
                            ⑤a next (n) 单步越过          ⑤b step (s) 单步步入
                         ★ 遇函数不进入内部！(高频!)    ★ 遇函数钻进函数内部！
                                       └──────────────┬──────────────┘
                                                      ▼
                                                ⑥ print (p) x  (查看变量/表达式当前值)
                                                      │
                                                      ▼
                                                ⑦ quit (q)     (退出 GDB 调试)
            """,
            "华农 2017 B 卷简答题要求“写出至少 5 个 GDB 常用指令及作用”，顺着这张 <strong>加载→看码→设点→运行→单步→看值→退出</strong> 流程图，闭着眼睛就能写 7 个拿满分！",
        ),
        principle(
            "GDB 核心调试命令与快捷简写全表",
            table(
                ["完整命令", "简写", "精确功能与考场必背要点", "考频"],
                [
                    ["<strong><code>file</code></strong>", "—", "指定并加载需要调试的可执行文件（若启动时直接敲 <code>gdb ./sum</code> 则已自动加载）。", "★★☆"],
                    ["<strong><code>list</code></strong>", "<code>l</code>", "列出程序源代码并自动标出行号（如 <code>list 1,20</code> 或 <code>list main</code>）。", "★★☆"],
                    ["<strong><code>break</code></strong>", "<code>b</code>", "设置断点使程序运行到此处暂停（如 <code>break 15</code> 按行号、<code>break calc</code> 按函数名）。", "★★★"],
                    ["<strong><code>run</code></strong>", "<code>r</code>", "启动运行被调试的程序（可带命令行参数，如 <code>run 10 20</code>），直到命中断点或结束。", "★★★"],
                    ["<strong><code>next</code></strong>", "<code>n</code>", "<strong>单步执行下一行代码；遇到函数调用时将其整体执行完，不进入函数内部！</strong>（Step Over）", "<strong>★★★ 必考！</strong>"],
                    ["<strong><code>step</code></strong>", "<code>s</code>", "<strong>单步执行下一行代码；遇到函数调用时会进入函数内部逐行调试！</strong>（Step Into）", "<strong>★★★ 必考！</strong>"],
                    ["<strong><code>print</code></strong>", "<code>p</code>", "打印显示指定变量或表达式的当前值（如 <code>print sum</code>、<code>print i+1</code>）。", "★★★"],
                    ["<strong><code>quit</code></strong>", "<code>q</code>", "退出 GDB 调试环境。", "★★☆"],
                    ["<code>continue</code> / <code>watch</code> / <code>kill</code> / <code>shell</code>", "<code>c</code> / —", "· <code>continue</code> 继续运行至下一个断点；<code>watch 变量</code> 监视变量变化时暂停；<br>· <code>kill</code> 终止正在调试的程序；<code>shell 命令</code> 在 GDB 内执行外部 Shell 命令。", "★☆☆ 拓展"],
                ],
            ),
        ),
        derivation(
            "为什么 <code>next</code> 和 <code>step</code> 在两套华农真题里连续重复考？",
            [
                "想象你在调试 <code>main()</code> 函数，当前停在第 10 行 <code>int ans = add(3, 5);</code>：",
                "· 如果你确定 <code>add()</code> 函数绝对没 Bug，只想直接拿到返回值 <code>8</code> 跳到第 11 行 → 敲 <strong><code>next</code></strong>（字面意思：“跳到<strong>下一行</strong>”——不进函数内部！）；",
                "· 如果你怀疑 Bug 就藏在 <code>add()</code> 函数里面，想钻进去一行行看它怎么算的 → 敲 <strong><code>step</code></strong>（字面意思：“迈步<strong>踏进去</strong>”——进入函数内部！）！",
            ],
        ),
        example(
            "例题：GDB 选择 + 简答双真题全实战（华农三套卷全覆盖！）",
            r"""<p>（1）（A 卷第 18 题 / 2020 B 卷第 18 题）在利用 <code>gdb</code> 进行调试过程中，如果需要<strong>单步执行，且不进入函数内部</strong>，应该使用（&nbsp;&nbsp;&nbsp;&nbsp;）。<br>
            A. <code>next</code> &nbsp;&nbsp; B. <code>step</code> &nbsp;&nbsp; C. <code>run</code> &nbsp;&nbsp; D. <code>go</code></p>
            <p>（2）（2017 B 卷简答第 5 题）写出至少 5 个 <code>gdb</code> 调试过程中常用的指令，并说明指令的作用。</p>""",
            "第（1）题牢记英文词义：<code>next</code> = 不进函数，<code>step</code> = 进函数；第（2）题按“加载→看码→设点→运行→单步→看值→退出”写 6–7 条，超额保险拿满分！",
            [
                "第（1）题：单步执行且不进入函数内部对应 <strong><code>next</code></strong>（<code>step</code> 会进入函数内部，<code>run</code> 是启动运行，GDB 无 <code>go</code> 命令）→ 选 <strong>A</strong>。",
                "第（2）题满分作答（写 7 条稳拿满分）：<br>"
                "① <code>file</code>：指定加载待调试的可执行文件；<br>"
                "② <code>list</code>：查看带行号的程序源代码；<br>"
                "③ <code>break</code>：在指定行号或函数名处设置断点，程序执行到此自动暂停；<br>"
                "④ <code>run</code>：启动运行被调试的程序；<br>"
                "⑤ <code>next</code>：单步执行，遇到函数调用不进入函数内部（注：<code>step</code> 为单步执行并进入函数内部）；<br>"
                "⑥ <code>print</code>：查看变量或表达式当前的值；<br>"
                "⑦ <code>quit</code>：退出 GDB 调试环境。",
            ],
            "【实战体验】写简答时顺手在开头补一句前提“使用 GDB 前需用 <code>gcc -g</code> 编译生成含调试信息的可执行文件”，阅卷老师瞬间给印象满分！",
            tag="三套卷真题",
        ),
        warn(
            "GDB 调试两大常见失误",
            [
                "<strong>失误 1：把 <code>next</code> 和 <code>step</code> 的进不进函数记反</strong>。记死一句话：<strong><code>n</code>ext = No entry（不进函数）</strong>，<strong><code>s</code>tep = Step into（步入函数）</strong>！",
                "<strong>失误 2：忘记 <code>gcc -g</code></strong>。没有 <code>-g</code> 选项编出来的程序进 GDB 后，敲 <code>list</code> 会报错 <code>No symbol table is loaded</code>。",
            ],
        ),
        tip(
            "名师速记口诀",
            "<strong>“调试先加 <code>gcc -g</code>，七步顺口不卡壳：<code>file</code> 装、<code>list</code> 看、<code>break</code> 断、<code>run</code> 跑、<code>next</code> 跨（No entry）、<code>step</code> 钻（Step in）、<code>print</code> 查值、<code>quit</code> 撤！”</strong>",
        ),
    ),
    section(
        "lnx-ch8-s2-4",
        "4. 静态函数库与动态函数库",
        "★ 只考概念区别，不考创建",
        intuition(
            "“每人搬家自带全套锅碗瓢盆（静态库 .a）” vs “全小区共用一套豪华共享厨房（动态库 .so）”",
            [
                "你写 100 个 C 程序，几乎每个程序都要调用 <code>printf()</code> 打印文字。难道这 100 个程序要自己重写 100 遍 <code>printf</code> 吗？当然不，大家统一去调用现成的<strong>函数库（Library）</strong>！但调用库有两种截然不同的打包策略：",
                "① <strong>静态函数库（<code>libxxx.a</code>，“自带全套厨具搬家”）</strong>：在编译链接那一刻，链接器直接把整套库代码<strong>原封不动复制塞进你的可执行文件内部</strong>！好处是以后你把可执行文件拷到任何机器上都能<strong>自给自足独立运行</strong>，不怕缺库；坏处是 100 个程序就存了 100 份重复的库副本，<strong>可执行文件臃肿庞大、白白浪费硬盘与内存</strong>，而且万一库发现安全漏洞升级了，100 个程序必须<strong>全部重新编译</strong>！",
                "② <strong>动态函数库 / 共享库（<code>libxxx.so</code>，“小区共享厨房”）</strong>：编译链接时，可执行文件里<strong>只记一张“地址小纸条”而不抄库代码</strong>；等到程序真正跑起来（运行时），操作系统才把系统里唯一的那一份 <code>.so</code> 库加载到内存，让 100 个程序<strong>共同分享同一份代码</strong>！<strong>最大优势：可执行文件极小、多程序共享极大节省硬盘和内存空间，且升级库只需替换 <code>.so</code>，程序完全无需重新编译！</strong>",
            ],
        ),
        diagram(
            "静态链接 (.a) vs 动态链接 (.so) 空间与运行机制对比图",
            r"""
   【静态函数库: libmath.a (Archive)】                 【动态函数库: libmath.so (Shared Object)】
   编译链接阶段直接把库代码完整塞入每个程序：             编译时仅留符号引用，运行时共同挂载同一份库：

   ┌───────────────────────┐                           ┌──────────────┐
   │  app1 [业务 + libmath] │  ◀── 体积大!              │ app1 [仅业务] │──┐
   └───────────────────────┘                           └──────────────┘  │   ┌─────────────────┐
   ┌───────────────────────┐                                             ├──▶│ 唯一共享库       │
   │  app2 [业务 + libmath] │  ◀── 重复存多份!          ┌──────────────┐  │   │ libmath.so      │
   └───────────────────────┘                           │ app2 [仅业务] │──┘   │ (运行时加载共享) │
   ★ 独立不依赖外部，但占空间，库升级须全重编译          └──────────────┘      └─────────────────┘
                                                       ★ 体积小、极大省硬盘与内存、升级免重编译！
            """,
            "对比 Windows 瞬间秒懂：Linux 的静态库 <code>libxxx.a</code> 类似 Windows 的 <code>.lib</code>；Linux 的动态库 <code>libxxx.so</code> 类似 Windows 的 <code>.dll</code>！",
        ),
        principle(
            "静态函数库 vs 动态函数库（共享库）5 大核心维度对比表",
            table(
                ["对比维度", "静态函数库（Static Library）", "动态函数库 / 共享库（Shared Library）"],
                [
                    ["<strong>命名规范</strong>", "<strong><code>libxxx.a</code></strong>（如 <code>libmymath.a</code>）", "<strong><code>libxxx.so</code></strong>（如 <code>libc.so</code>，<code>so</code> = Shared Object）"],
                    ["<strong>链接与加载时机</strong>", "在<strong>编译链接阶段</strong>将整个库代码完整整合进可执行文件", "编译时不整合代码，在<strong>程序运行时才动态加载</strong>到内存"],
                    ["<strong>可执行文件体积</strong>", "<strong>体积较大</strong>（自带完整库副本）", "<strong>体积较小</strong>（只含引用信息）"],
                    ["<strong>硬盘与内存空间</strong>", "多个程序各含一份副本，<strong>浪费硬盘与内存空间</strong>", "<strong>多个程序共享同一份库文件，极大节省硬盘与内存空间</strong>（最大优势！）"],
                    ["<strong>运行依赖与升级维护</strong>", "运行时<strong>不依赖</strong>外部库文件，移植方便；但库更新后所有程序<strong>必须重新编译</strong>", "运行时<strong>依赖</strong>目标机器提供对应版本的 <code>.so</code> 库；但升级/修复库漏洞后<strong>无需重新编译原程序</strong>"],
                ],
            )
            + callout(
                "创建与检查命令拓展速览（课堂明确只考概念区别，不考手写创建，了解即可）",
                "· 静态库打包：<code>gcc -c foo.c</code> → <code>ar rcs libfoo.a foo.o</code>；<br>"
                "· 动态库编译：<code>gcc -fPIC -shared foo.c -o libfoo.so</code>；<br>"
                "· 查看某可执行程序依赖了哪些动态库：<code>ldd ./hello</code>。",
            ),
        ),
        derivation(
            "选择题 / 简答题快速判断法：什么时候用静态库，什么时候用动态库？",
            [
                "<strong>优先用动态库（Linux 默认方式）</strong>：绝大多数系统程序（如 <code>ls</code>、<code>cat</code>、<code>gcc</code>）都动态链接 <code>libc.so</code>，这样成百上千个命令不必各自背着几 MB 的 C 库副本，省下海量磁盘和内存，且系统安全补丁一键生效。",
                "<strong>少数场景用静态库（加 <code>gcc -static</code>）</strong>：例如系统急救恢复工具、极简容器（Scratch Docker 镜像）里什么运行库都没装，把程序静态链接打包成一个孤立可执行文件，扔进去就能直接跑，彻底避免“缺 <code>.so</code> 找不到库”的依赖地狱！",
            ],
        ),
        example(
            "例题：动静态函数库核心概念辨析（选择 + 简答双考法演练）",
            r"""<p>（1）关于 Linux 中的静态函数库与动态函数库，下列说法<strong>错误</strong>的是（&nbsp;&nbsp;&nbsp;&nbsp;）。<br>
            A. Linux 下静态库通常命名为 <code>libxxx.a</code>，动态库命名为 <code>libxxx.so</code><br>
            B. 动态函数库的最大优势是多个程序可共享同一份库代码，从而大幅节省硬盘空间<br>
            C. 使用动态函数库编译出的可执行文件在更新库文件后必须重新编译才能生效<br>
            D. 使用静态函数库编译出的可执行文件体积较大，但运行时不依赖外部库文件</p>
            <p>（2）若考试简答题问“简述静态函数库与动态函数库的主要区别”，如何用 4 句话精准拿满？</p>""",
            "紧扣“整合时机、文件体积与空间、运行依赖、升级是否重编译”四大维度。",
            [
                "第（1）题：A、B、D 均完全正确；C 项说反了——<strong>动态库更新后原程序无需重新编译</strong>（直接替换新 <code>.so</code> 即可生效），需要重新编译的是<strong>静态库</strong>！故本题选 <strong>C</strong>。",
                "第（2）题 4 句简答满分模板：<br>"
                "① <strong>命名不同</strong>：静态库为 <code>libxxx.a</code>，动态库为 <code>libxxx.so</code>；<br>"
                "② <strong>链接时机不同</strong>：静态库在编译链接时把库代码整合进目标可执行文件，动态库在程序运行时才动态加载；<br>"
                "③ <strong>体积与空间不同</strong>：静态库生成的可执行文件体积大且多程序重复占用空间，动态库生成文件小、多程序共享一份库，极大节省硬盘和内存空间；<br>"
                "④ <strong>依赖与升级不同</strong>：静态库不依赖外部环境但库升级后程序需重新编译；动态库运行依赖外部库存在，但库升级后程序无需重编译。",
            ],
            "【备考减负】课堂大纲已明确说明：<strong>不考手写 <code>ar</code> / <code>-fPIC -shared</code> 创建库的具体命令行步骤</strong>，把上述 5 维概念区别背熟即可稳拿满分！",
            tag="概念精炼",
        ),
        warn(
            "动静态库两大高频易混点",
            [
                "<strong>易混 1：混淆后缀 <code>.a</code> 和 <code>.so</code></strong>。记住英文词根：<code>.a</code> = <strong>Archive</strong>（静态归档包，像压缩打包进肚子里），<code>.so</code> = <strong>Shared Object</strong>（动态共享对象，大家一起用）！",
                "<strong>易混 2：记反“谁升级要重编译”</strong>。静态库早就把旧代码抄死在可执行文件肚子里了，外界库更新了它根本不知道，所以<strong>静态库升级必须重编译</strong>；动态库每次运行现去外头借，所以<strong>动态库升级无需重编译</strong>！",
            ],
        ),
        tip(
            "名师速记口诀",
            "<strong>“静态 <code>.a</code> 编时塞，独立体积大、升级必重编；动态 <code>.so</code> 跑时载，小巧省硬盘、共享免重编！”</strong>",
        ),
    ),
]

# ============================================================================
# 第 10 章（ch=9）：磁盘命名、VFS、进程与 crontab 定时任务（7 节）
# ============================================================================

CH9_SECTIONS = [
    section(
        "lnx-ch9-syl",
        "本章考纲范围与高频焦点",
        "考纲定位",
        callout(
            "考试大纲原话（第 10 讲）",
            [
                "磁盘设备的命名方式",
                "Linux 的文件系统、VFS 的功能和作用（含图）",
                "设备挂载过程",
                "<code>mkfs</code>、<code>fdisk</code>、<code>mount</code>、<code>umount</code>、<code>df</code>、<code>du</code>、<code>whoami</code>、<code>who</code>、<code>w</code>、<code>jobs</code>、<code>bg</code>、<code>fg</code>、<code>&amp;</code>（后台进程启动）",
                "进程的概念、进程和程序的区别与联系",
                "<code>at</code> 和 <code>crontab</code> 的区别和联系、各自的创建、删除、查看",
                "<code>ps</code>、<code>kill</code>、<code>free</code>",
                "日志文件",
            ],
        ),
        diagram(
            "第 10 章零基础学习地图与知识全景图",
            r"""
            [第 10 章：收官超级大章——占全卷近 25–30 分的核心主战场！]
                                        │
    ┌────────────────┬──────────────────┼──────────────────┬────────────────┐
    ▼                ▼                  ▼                  ▼                ▼
 ① 磁盘设备命名    ② VFS 虚拟文件系统  ③ 挂载与空间查看   ④ 进程与前后台   ⑤ at 与 crontab
 (选择年年必考!)   (10分简答高频!)     (选择陷阱多!)      (选择3-4题必考!) (选择+10分压轴!)
    │                │                  │                  │                │
 /dev/sd[a-z][1-n] 应用→VFS→ext4/XFS   fdisk -l / mkfs    init/systemd=1   分 时 日 月 周
 sdb1=第2块第1区   仅存在内存中!        mount(非只挂/mnt!) 前台Ctrl+Z→后台  crontab -e/-l/-r
 (hd=IDE,sd=SCSI)  4大功能+屏蔽差异     umount(无字母n!)   后台& / jobs     时间线留余量!
                                        df -hT vs du -sh   ps/kill/top/free + 日志 awk 统计
            """,
            "注意减负边界：<strong>进程间通信（IPC）整章不考，第 11 章 Docker 暂不考！</strong>把全部火力集中在上面这 5 块黄金阵地，单这一章就能直接决定期末上 90 分！",
        ),
    ),
    section(
        "lnx-ch9-s1",
        "本章考情定位（怎么考）",
        "考情定位",
        table(
            ["考情维度", "华农三套真题规律与复习策略"],
            [
                [
                    "<strong>选择题超级大户（每卷 5–7 题！）</strong>",
                    "几乎每小节都出单选题：① <strong><code>sdb1</code> / <code>sdb2</code> / 新插 U 盘命名</strong>（三套卷全考！）；② <strong><code>init</code> / <code>systemd</code> 的 <code>PID = 1</code></strong>（三套卷全考！）；③ <strong>前后台进程特性（<code>&amp;</code> / <code>jobs</code> / <code>Ctrl+Z</code> / <code>Ctrl+C</code> 不能杀后台）</strong>（三套卷全考！）；④ <code>umount</code> 拼写（无 <code>n</code>）与挂载点不限 <code>/mnt</code>；⑤ <code>top / free / du</code> 资源监控；⑥ <code>crontab</code> 第 5 位 <code>f5</code> 是星期 &amp; 删除用 <code>crontab -r</code>。",
                ],
                [
                    "<strong>简答题高频大题（10 分！）</strong>",
                    "<strong>画出 VFS（虚拟文件系统）结构图，并说明 VFS 的 4 大功能与核心作用</strong>（A 卷、2020 B 卷两套卷均考 10 分！）。",
                ],
                [
                    "<strong>综合应用压轴大题（10 分！）</strong>",
                    "三套卷压轴最后一道大题<strong>全部出自本章</strong>：① 2017 B 卷：每周一凌晨 2 点日志 <code>awk</code> 统计脚本；② A 卷：Oracle 数据库 5 步 <code>crontab</code> 定时备份；③ 2020 B 卷：Nginx 日志 3 步 <code>crontab</code> 定时打包备份！",
                ],
                [
                    "<strong>明确不考</strong>",
                    "进程间通信（IPC：管道/消息队列/共享内存/信号量编程）不考；第 11 章 Docker 不考。",
                ],
            ],
        ),
        tip(
            "收官冲刺满分秘诀",
            "本章是全书分值最肥的一章！务必把 <strong>10.2 VFS 框图</strong>手绘 2 遍，把 <strong>10.5 三道压轴 <code>crontab</code> 真题</strong>亲手写一遍，选择题按本节 5 块逐一扫雷，期末高分稳如泰山！",
        ),
    ),
    section(
        "lnx-ch9-s2-1",
        "1. 磁盘设备命名方式",
        "★ 选择题必考",
        intuition(
            "Linux 给每块硬盘发“身份证号”：前缀看接口、字母数第几块、数字数第几区！",
            [
                "在 Linux“一切皆文件”的世界里，硬盘、U 盘、光驱全都是存放在 <strong><code>/dev</code></strong> 目录下的特殊设备文件。系统不会叫它们“C 盘、D 盘”，而是用一套极有规律的<strong>三段式编号规则</strong>给它们命名。",
                "就像给教学楼教室编号“<code>sd</code>（SCSI 楼）<code>b</code>（第 2 栋）<code>1</code>（1 号房）”：你只要学会拆解 <strong><code>/dev/sdb1</code></strong> 这 4 个小部件，任何硬盘、新插 U 盘、多分区选择题全都是 2 秒钟送分题！",
            ],
        ),
        diagram(
            "Linux 磁盘设备文件四段式精密解剖图（三套真题高频必考！）",
            r"""
   典型考例：  /dev/   sd      b      1
              └──┬──┘ └─┬─┘  └─┬─┘  └─┬─┘
                 │      │      │      └─ ④ 分区编号：
                 │      │      │           1 ~ 4 : 主分区或扩展分区 (MBR 最多 4 个!)
                 │      │      │           ≥ 5   : 逻辑分区 (从扩展分区里划出来，永远从 5 起跳!)
                 │      │      └──────── ③ 硬盘序号（小写字母按顺序排）：
                 │      │                  a = 第 1 块盘，b = 第 2 块盘，c = 第 3 块盘 ...
                 │      └─────────────── ② 接口类型前缀：
                 │                         sd = SCSI / SATA / SAS 硬盘 及 USB 移动硬盘 / U 盘!
                 │                         hd = 老式并行 IDE 接口硬盘 / 光驱 (如 /dev/hdc)
                 └────────────────────── ① 固定设备文件目录 (/dev)

   直译结果： /dev/sdb1 = 第 2 块 SCSI/SATA/U盘 设备的第 1 个分区！
            """,
            "注意连带考点：<strong>U 盘和移动硬盘在 Linux 中也被识别为 SCSI 设备（<code>sd</code> 开头）！</strong>所以系统已有一块 <code>/dev/sda</code> 硬盘时，新插进来的 U 盘一定是 <strong><code>/dev/sdb</code></strong>（其首个分区即 <strong><code>/dev/sdb1</code></strong>）！",
        ),
        principle(
            "常见磁盘与分区命名对照速查表",
            table(
                ["设备文件名", "接口类型", "第几块设备", "第几个分区 / 含义", "典型考题原型"],
                [
                    ["<code>/dev/sda</code>", "SCSI / SATA / U 盘", "第 1 块盘", "整块磁盘本身（未指具体分区）", "系统原有主硬盘"],
                    ["<code>/dev/sda1</code>", "SCSI / SATA / U 盘", "第 1 块盘", "第 1 个主分区", "常见干扰项"],
                    ["<strong><code>/dev/sdb1</code></strong>", "SCSI / SATA / U 盘", "<strong>第 2 块盘</strong>", "<strong>第 1 个分区</strong>", "2017 B 卷第 13 题 + A 卷第 7 题（新插 U 盘！）"],
                    ["<strong><code>/dev/sdb2</code></strong>", "SCSI / SATA / U 盘", "<strong>第 2 块盘</strong>", "<strong>第 2 个分区</strong>", "2020 B 卷第 19 题"],
                    ["<code>/dev/sda5</code>", "SCSI / SATA", "第 1 块盘", "<strong>第 1 个逻辑分区</strong>（MBR 逻辑分区从 5 起编号）", "理解 MBR 分区规律"],
                    ["<code>/dev/hda1</code> / <code>/dev/hdc</code>", "老式 IDE 接口", "第 1 块 / 第 3 块", "IDE 硬盘第 1 分区 / IDE 光驱", "A 卷第 17 题卸载 <code>/dev/hdc</code>"],
                ],
            ),
        ),
        formula(
            "磁盘命名一秒翻译公式",
            [
                "看到 <code>/dev/[前缀][字母][数字]</code>，按三段套公式直译：<br>"
                "<strong>第（字母序号）块 [前缀类型] 硬盘的第（数字）个分区</strong>！<br>"
                "其中字母序号映射：$a \\to 1,\\; b \\to 2,\\; c \\to 3,\\; d \\to 4$；若没有末尾数字则指整块磁盘。",
            ],
        ),
        example(
            "例题：磁盘设备命名三套真题全连击（华农 A 卷 / 2020 B 卷 / 2017 B 卷）",
            r"""<p>（1）（2017 B 卷第 13 题）<code>sdb1</code> 表示的含义是（&nbsp;&nbsp;&nbsp;&nbsp;）。<br>
            A. 第一块 SCSI 硬盘的第一个分区 &nbsp; B. 第一块 SCSI 硬盘第二个分区 &nbsp; C. 第二块 SCSI 硬盘的第一个分区 &nbsp; D. 第二块 SCSI 硬盘第二个分区</p>
            <p>（2）（2020 B 卷第 19 题）<code>sdb2</code> 表示的含义是（&nbsp;&nbsp;&nbsp;&nbsp;）。<br>
            A. 第一块 SCSI 硬盘的第一个分区 &nbsp; B. 第一块 SCSI 硬盘第二个分区 &nbsp; C. 第二块 SCSI 硬盘的第一个分区 &nbsp; D. 第二块 SCSI 硬盘第二个分区</p>
            <p>（3）（A 卷第 7 题）某系统已存在一块名为 <code>/dev/sda</code> 的 SCSI 硬盘，现在再插入一个 U 盘，该 U 盘的设备名可能为（&nbsp;&nbsp;&nbsp;&nbsp;）。<br>
            A. <code>/dev/sda1</code> &nbsp; B. <code>/dev/sda2</code> &nbsp; C. <code>/dev/sdb1</code> &nbsp; D. <code>/dev/sdb2</code></p>""",
            "三段式秒翻：<code>sd</code>=SCSI/SATA/U盘，<code>a</code>=1、<code>b</code>=2，末尾数字=第几个分区。",
            [
                "第（1）题：<code>sd</code>(SCSI) + <code>b</code>(第 2 块) + <code>1</code>(第 1 分区) → <strong>第二块 SCSI 硬盘的第一个分区</strong> → 选 <strong>C</strong>。",
                "第（2）题：<code>sd</code>(SCSI) + <code>b</code>(第 2 块) + <code>2</code>(第 2 分区) → <strong>第二块 SCSI 硬盘的第二个分区</strong> → 选 <strong>D</strong>。",
                "第（3）题：系统已有第 1 块盘 <code>sda</code>，新插入的 U 盘走 USB-SCSI 协议顺延为第 2 块盘 <code>sdb</code>，U 盘通常只有 1 个主分区即 <code>/dev/sdb1</code> → 选 <strong>C</strong>。",
            ],
            "【拓展常识】现代高端固态硬盘（NVMe PCIe SSD）在最新版 Linux 下常命名为 <code>/dev/nvme0n1p1</code>，但在华农期末考试中，所有题目均围绕传统的 <code>sd</code>（SCSI/SATA/U 盘）与 <code>hd</code>（IDE）考查！",
            tag="三套卷必考真题",
        ),
        warn(
            "磁盘命名两大易看错细节",
            [
                "<strong>细节 1：看太快把字母和数字的“第一/第二”看串位</strong>。做题时务必用手指点着拆：<strong>字母决定第几块盘（a=1, b=2），数字决定第几个分区（1=第1区, 2=第2区）</strong>！",
                "<strong>细节 2：以为 U 盘命名是 <code>usb1</code></strong>。Linux 里没有 <code>/dev/usb1</code> 这种磁盘分区名，U 盘统一由 SCSI 子系统接管，命名也是 <strong><code>/dev/sd...</code></strong>！",
            ],
        ),
        tip(
            "名师速记口诀",
            "<strong>“<code>hd</code> 老 IDE、<code>sd</code> 管 SCSI/SATA 和 U 盘；字母 <code>a/b/c</code> 数第几块，数字 <code>1~4</code> 主和扩、<code>5</code> 起逻辑分！”</strong>",
        ),
    ),
    section(
        "lnx-ch9-s2-2",
        "2. Linux 文件系统与 VFS 虚拟文件系统",
        "★ 简答题高频",
        intuition(
            "“万能全球插座转换器”：为什么一个 <code>cp</code> 命令能把 Windows U 盘（FAT32）里的文件轻松拷到 Linux 硬盘（XFS）上？",
            [
                "你有没有想过一个神奇的问题：你的本地硬盘可能是 Linux 的 <strong><code>ext4</code></strong> 或 <strong><code>XFS</code></strong> 格式，插进来的 U 盘是 Windows 的 <strong><code>FAT32/NTFS</code></strong>，远程挂载的网络存储是 <strong><code>NFS</code></strong>，内存虚拟目录是 <strong><code>proc</code></strong>……这些文件系统底层磁盘排版天差地别！可为什么上层写的 C 程序（<code>open/read/write</code>）和 <code>cp / ls</code> 命令<strong>完全不需要关心底层到底是哪种文件系统</strong>，一套代码就能通吃全世界？",
                "秘密就在 Linux 内核里藏着一个“超级翻译转换层”——<strong>VFS（Virtual File System，虚拟文件系统）</strong>！它就像出国旅行带的<strong>万能转换插头</strong>：上面朝应用程序永远露出<strong>完全统一的标准接口</strong>（<code>open/read/write/close</code>），下面则针对 ext4、XFS、FAT32、NFS 分别插上不同的适配脚！而且千万记住一个本质特征：<strong>VFS 不是硬盘上的真实文件系统，它只存在于内存中，随系统启动而建立、随系统关闭而消亡！</strong>",
            ],
        ),
        diagram(
            "VFS（虚拟文件系统）标准层次结构图（10 分简答题必须会默画！）",
            r"""
   ┌─────────────────────────────────────────────────────────────────────────┐
   │                   用 户 空 间 应 用 程 序 (cp / ls / C程序)             │
   └───────────────────────────────────┬─────────────────────────────────────┘
                                       │  统一系统调用 (open / read / write / close)
   ════════════════════════════════════╪══════════════════════════════════════ (用户/内核边界)
                                       ▼
   ┌─────────────────────────────────────────────────────────────────────────┐
   │              ★ 虚 拟 文 件 系 统  V F S  (仅存在于内存中!) ★            │
   │     屏蔽下层差异 · 向上提供统一标准接口 · 映射调用至具体物理文件系统     │
   └───────┬───────────────────┬───────────────────┬───────────────────┬─────┘
           ▼                   ▼                   ▼                   ▼
   ┌──────────────┐    ┌──────────────┐    ┌──────────────┐    ┌──────────────┐
   │  ext2 / ext4 │    │     XFS      │    │     NFS      │    │  proc / FAT  │  ◀── 具体文件系统层
   └───────┬──────┘    └───────┬──────┘    └───────┬──────┘    └───────┬──────┘
           └───────────────────┴─────────┬─────────┴───────────────────┘
                                         ▼
   ┌─────────────────────────────────────────────────────────────────────────┐
   │                缓 冲 区 缓 存  (Buffer Cache / Page Cache)              │
   └───────────────────────────────────┬─────────────────────────────────────┘
                                       ▼
   ┌─────────────────────────────────────────────────────────────────────────┐
   │                  设 备 驱 动 程 序  (Device Drivers)                    │
   └───────────────────────────────────┬─────────────────────────────────────┘
                                       ▼
   ┌─────────────────────────────────────────────────────────────────────────┐
   │              底 层 物 理 存 储 设 备  (硬盘 / SSD / U 盘 / 网络)         │
   └─────────────────────────────────────────────────────────────────────────┘
            """,
            "画图 10 分秘籍：记住自上而下的 <strong>6 层黄金阶梯</strong>——① 应用程序 → ② <strong>VFS（核心层加粗标出）</strong> → ③ 并排的多种具体文件系统（<code>ext2/ext4</code>、<code>XFS</code>、<code>NFS</code>、<code>proc</code>）→ ④ Buffer Cache → ⑤ 设备驱动 → ⑥ 物理设备！",
        ),
        principle(
            "Linux 常见物理文件系统演进 & VFS 四大功能与核心作用（必背！）",
            p("<strong>一、Linux 常见文件系统速览（查看当前内核支持的全部文件系统：<code>cat /proc/filesystems</code>）：</strong>")
            + ul(
                [
                    "早期：<code>Minix</code> → <code>ext</code> → <code>ext2</code>（高性能但无日志，断电修复慢）；",
                    "日志文件系统（Journaling，防断电丢结构）：<strong><code>ext3</code> / <code>ext4</code></strong>（CentOS 6 默认，极经典成熟）；",
                    "现代企业级默认：<strong><code>XFS</code></strong>（<strong>CentOS 7 默认文件系统</strong>，擅长处理海量超大文件与高并发 I/O）。",
                ]
            )
            + p("<strong>二、VFS（虚拟文件系统）本质、4 大功能与核心作用（两套 10 分简答原题标准采分点！）：</strong>")
            + table(
                ["简答采分块", "标准背诵要点（考试逐条照写即满分！）"],
                [
                    [
                        "<strong>VFS 本质特征</strong>",
                        "VFS 是内核中的一个<strong>软件抽象接口层</strong>，<strong>并非磁盘上的实际物理文件系统</strong>；它<strong>只存在于内存中</strong>，随系统启动而建立、随系统关闭而消亡。",
                    ],
                    [
                        "<strong>VFS 的 4 大功能</strong><br>（必背 4 条！）",
                        "① <strong>记录可用文件系统的类型</strong>（如 ext4、XFS、NFS 等）；<br>"
                        "② <strong>将存储设备与对应的具体文件系统联系起来</strong>（管理挂载关系）；<br>"
                        "③ <strong>处理面向文件的通用操作</strong>（如路径解析、权限检查、通用缓存管理）；<br>"
                        "④ <strong>涉及针对具体文件系统的操作时，把通用调用映射到相关的物理文件系统</strong>去实际执行。",
                    ],
                    [
                        "<strong>VFS 的核心作用</strong>",
                        "<strong>隐藏各种具体物理文件系统的底层实现细节，屏蔽不同文件系统之间的差异，向上层用户空间应用程序提供一套统一、标准的文件系统调用接口</strong>（实现 Linux“一切皆文件”与多文件系统无缝共存）。",
                    ],
                ],
            ),
        ),
        derivation(
            "跟踪 <code>cp /mnt/usb/a.txt /home/a.txt</code> 体验 VFS 如何大显神通",
            [
                "<code>cp</code> 命令压根不知道源盘是 Windows 的 FAT32、目标盘是 Linux 的 XFS，它只傻傻地调用 VFS 提供的标准 <code>open()</code>、<code>read()</code>、<code>write()</code>；",
                "当 <code>read()</code> 读 <code>/mnt/usb/a.txt</code> 时，VFS 查挂载表发现该路径绑定在 FAT32 文件系统上，于是把通用读操作映射转交给 <strong>FAT32 驱动模块</strong>去读 U 盘；",
                "当 <code>write()</code> 写 <code>/home/a.txt</code> 时，VFS 查挂载表发现 <code>/home</code> 绑定在 XFS 上，于是无缝映射转交给 <strong>XFS 模块</strong>经 Buffer Cache 写进本地硬盘！",
            ],
        ),
        example(
            "例题：VFS 10 分简答题原题满分实战（华农 A 卷简答第 2 题 / 2020 B 卷简答第 2 题）",
            r"""<p>画出 VFS（虚拟文件系统）的结构图，并说明 VFS 的功能与作用。（10 分）</p>""",
            "牢记“三件套”拿满 10 分：① 完整 6 层 VFS 结构框图（占 4–5 分）；② VFS 存在内存中本质 + 4 大功能（占 3–4 分）；③ 核心作用一句话总结（占 2 分）。",
            [
                "<strong>第一部分：绘制 VFS 结构图</strong>（按上方 6 层图清晰绘制：用户应用程序 → <strong>VFS 虚拟文件系统</strong> → 并列画出 <code>ext2/ext4</code>、<code>XFS</code>、<code>NFS</code>、<code>proc</code> → <code>Buffer Cache</code>（缓冲区缓存）→ 设备驱动程序 → 底层物理设备）。",
                "<strong>第二部分：说明 VFS 的性质与 4 大功能</strong>：<br>"
                "VFS 是 Linux 内核中的抽象接口层，并非实际文件系统，只存在于内存中（随系统启动建立、关闭消亡）。其 4 大功能为：<br>"
                "1) 记录当前系统可用的文件系统类型；<br>"
                "2) 将存储设备与对应的具体文件系统联系起来；<br>"
                "3) 处理面向文件的通用操作；<br>"
                "4) 将针对特定文件系统的操作映射到对应的物理文件系统去执行。",
                "<strong>第三部分：概括 VFS 的核心作用</strong>：<br>"
                "隐藏各类物理文件系统的底层细节，<strong>屏蔽下层不同文件系统的差异，向上层应用程序提供统一、标准的文件系统调用接口</strong>，使同一套程序能够无缝访问多种不同格式的文件系统。",
            ],
            "【自查技巧】把第 2 章的“Linux 体系结构图”、第 5 章的“VI 三模式图”、第 7 章的“stand-alone & xinetd 图”和本节的“VFS 结构图”合称<strong>华农 Linux 期末四大必背神图</strong>——考前统统亲手默画一遍，简答题 30–40 分稳拿 95% 以上！",
            tag="10 分高频简答真题",
        ),
        warn(
            "VFS 答题两大高频遗漏点",
            [
                "<strong>遗漏 1：忘了写“VFS 只存在于内存中，不是真实物理文件系统”</strong>。这是老师最爱加分的核心定义句！",
                "<strong>遗漏 2：画图漏画 <code>Buffer Cache</code>（缓存层）或只画了 1 种具体文件系统</strong>。VFS 的价值就在于对接<strong>多种</strong>不同文件系统，图里至少并排画出 3–4 个（如 <code>ext4</code>、<code>XFS</code>、<code>NFS</code>、<code>proc</code>）才显出“屏蔽差异”的威力！",
            ],
        ),
        tip(
            "名师速记口诀",
            "<strong>“VFS 住内存，启动生、关机灭；四功能记动词：记类型、联设备、处通用、映物理；核心作用一句话：屏蔽下层千般异，对上统一好接口！”</strong>",
        ),
    ),
    section(
        "lnx-ch9-s2-3",
        "3. 设备挂载过程与磁盘 / 用户查看命令",
        "知识精讲",
        intuition(
            "为什么 Windows 插上 U 盘就多出一个 F 盘，而 Linux 非要“挂载（mount）”到一个目录上？",
            [
                "回忆第 2 章讲过的 Linux 倒置单根树哲学：Linux 里<strong>根本没有盘符</strong>，整个世界只有一棵以 <code>/</code> 为根的大树！当你插进一块新硬盘或 U 盘，它只是先在 <code>/dev</code> 下登记了个硬件身份证号（如 <code>/dev/sdb1</code>），但还没接进目录树里，你没法 <code>cd /dev/sdb1</code> 进去看电影！",
                "所谓<strong>挂载（<code>mount</code>）</strong>，就像园艺里的<strong>“接枝”</strong>：你在目录树上随便找一个空文件夹当“接口（挂载点）”，执行 <code>mount /dev/sdb1 /mnt/usb</code> 把 U 盘接上去！接好以后，你走进 <code>/mnt/usb</code> 看到的就全是 U 盘里的文件！拔 U 盘前必须先优雅断开“接枝”——执行 <strong><code>umount</code></strong>（<strong>注意没有字母 <code>n</code>！不是 unmount！</strong>），而且人得先走出那个房间，不能自己站在树枝上把树枝锯断！",
            ],
        ),
        diagram(
            "外部存储设备（U 盘/新硬盘）标准 4 步挂载与卸载流程图",
            r"""
   ① 查设备名                 ② 建目录并挂载                       ③ 读写使用               ④ 退出并卸载
  ┌──────────────┐          ┌────────────────────────────┐       ┌──────────────┐       ┌──────────────────┐
  │ fdisk -l     │  确认名   │ mkdir -p /mnt/usb          │       │ cd /mnt/usb  │  先离开│ cd ~             │
  │ (或 lsblk)   │ ───────▶ │ mount /dev/sdb1 /mnt/usb   │ ────▶ │ ls / cp ...  │ ─────▶│ umount /dev/sdb1 │
  │ 发现/dev/sdb1│          │ (中文乱码加 -o iocharset=  │       │ (挂载点不限  │       │ (或 umount       │
  └──────────────┘          │  cp936 或 utf8)            │       │  于 /mnt !)  │       │  /mnt/usb)       │
                            └────────────────────────────┘       └──────────────┘       └──────────────────┘
   ★ 若是全新未格式化空白硬盘，在步骤 ① 与 ② 之间需先用 mkfs -t ext4 /dev/sdb1 创建文件系统！
            """,
            "注意两个选择题超级陷阱：① 卸载命令是 <strong><code>umount</code>（绝对没有字母 <code>n</code>！）</strong>，后面跟设备名<strong>或者</strong>挂载点<strong>二选一</strong>即可，不能两个一起写！② 外部设备可以挂载到<strong>任意已存在的目录</strong>，并非只能挂在 <code>/mnt</code> 下！",
        ),
        principle(
            "磁盘管理、空间查看与在线用户查看 9 大命令全解表",
            table(
                ["分类", "命令", "精确作用与必背常用选项", "易混对比 / 考场考点"],
                [
                    ["磁盘分区/格式化", "<strong><code>fdisk -l</code></strong>", "列出系统当前所有磁盘与分区详细信息（查看新插 U 盘设备名）。", "2020 B 卷第 20 题涉及此项（正确描述）"],
                    ["磁盘分区/格式化", "<strong><code>mkfs</code></strong>", "格式化分区并创建指定文件系统，如 <code>mkfs -t ext4 /dev/sdb1</code> 或 <code>mkfs.xfs /dev/sdb1</code>。", "make filesystem 缩写"],
                    ["挂载与卸载", "<strong><code>mount</code></strong>", "挂载设备到目录：<code>mount [选项] 设备文件 挂载点目录</code>（不加参数直接 <code>mount</code> 查看当前所有已挂载列表）。", "<strong>挂载点可以是任意已存在目录，并非只能是 <code>/mnt</code>！</strong>"],
                    ["挂载与卸载", "<strong><code>umount</code></strong><br>（★ 拼写陷阱！）", "卸载已挂载设备：<code>umount /dev/hdc</code> <strong>或</strong> <code>umount /mnt/cdrom</code>（二选一！）。", "① <strong>无字母 <code>n</code></strong>（不是 <code>unmount</code>！）；<br>② 当前目录不能位于挂载点内，否则报错 <code>device is busy</code>！"],
                    ["空间查看", "<strong><code>df</code></strong><br>(disk free)", "查看<strong>各已挂载文件系统（整个分区）</strong>的磁盘总容量、已用、可用与挂载点：<strong><code>df -hT</code></strong>（<code>-h</code> 易读单位 GB/MB，<code>-T</code> 显示文件系统类型）。", "看<strong>整块分区还剩多少空</strong>用 <code>df</code>！"],
                    ["空间查看", "<strong><code>du</code></strong><br>(disk usage)", "统计<strong>指定目录或单个文件</strong>实际占用的磁盘空间大小：<strong><code>du -sh /var/log</code></strong>（<code>-s</code> 汇总总量，<code>-h</code> 易读单位）。", "看<strong>某个文件夹有多大</strong>用 <code>du</code>！（A 卷第 10 题资源命令考过）"],
                    ["在线用户查看", "<strong><code>whoami</code></strong>", "打印<strong>当前操作者自己</strong>的用户名（回答“我是谁？”）。", "仅显示 1 个名字"],
                    ["在线用户查看", "<strong><code>who</code></strong>", "列出当前<strong>所有登录系统的用户</strong>、终端与登录时间（大题：<code>who | wc -l</code> 统计在线人数！）。", "1 行 1 个登录会话"],
                    ["在线用户查看", "<strong><code>w</code></strong>", "<code>who</code> 的超级增强版：除了列出在线用户，还显示<strong>系统运行时间、平均负载（load average）及每个人正在执行的命令</strong>！", "信息最全（谁在干什么+系统多忙）"],
                ],
            ),
        ),
        derivation(
            "高频对比：<code>df</code> 与 <code>du</code> 怎么秒分？<code>whoami</code> / <code>who</code> / <code>w</code> 怎么秒分？",
            [
                "<strong><code>df</code> vs <code>du</code></strong>：<code>df</code> = Disk <strong>Free</strong>（查整个分区的“可用余量”）；<code>du</code> = Disk <strong>Usage</strong>（查某个目录/文件“占了多大地方”）。当服务器报警磁盘满 100% 时，运维永远是先用 <code>df -h</code> 定位哪个分区爆了，再用 <code>du -sh /*</code> 层层揪出占空间的罪魁祸首大文件夹！",
                "<strong><code>whoami</code> → <code>who</code> → <code>w</code>（名字越短，查得越全！）</strong>：<code>whoami</code> 最长却只报你自己的名字；<code>who</code> 报所有在线人；最短的 1 个字母 <code>w</code> 反而最霸气——在线人 + 正在干啥 + 系统负载一屏全报！",
            ],
        ),
        example(
            "例题：挂载、卸载与资源查看真题三连杀（华农 A 卷第 10/17 题 + 2020 B 卷第 20 题）",
            r"""<p>（1）（A 卷第 17 题）将光盘 <code>/dev/hdc</code> 卸载的命令是（&nbsp;&nbsp;&nbsp;&nbsp;）。<br>
            A. <code>umount /dev/hdc</code> &nbsp; B. <code>unmount /dev/hdc</code> &nbsp; C. <code>umount /mnt/cdrom /dev/hdc</code> &nbsp; D. <code>unmount /mnt/cdrom /dev/hdc</code></p>
            <p>（2）（2020 B 卷第 20 题）关于文件系统的安装和卸载，下面描述<strong>错误</strong>的是（&nbsp;&nbsp;&nbsp;&nbsp;）。<br>
            A. 不管光驱中是否有光盘，系统都可以安装 CD-ROM 设备<br>
            B. 外部设备只能 mount 在 <code>/mnt</code> 目录下<br>
            C. 使用 <code>fdisk</code> 查看系统设备信息<br>
            D. 所有的存储设备都是以目录树的形式对文件进行管理</p>
            <p>（3）（A 卷第 10 题）<strong>不能</strong>查看系统资源信息的命令是（&nbsp;&nbsp;&nbsp;&nbsp;）。<br>
            A. <code>du</code> &nbsp; B. <code>free</code> &nbsp; C. <code>shfs</code> &nbsp; D. <code>top</code></p>""",
            "锁定三个“照妖镜”：<code>umount</code> 无 <code>n</code> 且只跟单参数；挂载点不限于 <code>/mnt</code>；资源查看认 <code>df/du/free/top</code>，<code>shfs</code> 是生造干扰词！",
            [
                "第（1）题：先用“无字母 <code>n</code>”直接淘汰 B 和 D；再看参数数量，<code>umount</code> 只需跟<strong>设备名或挂载点其中一个</strong>（不能把挂载点和设备名同时写上），淘汰 C → 选 <strong>A</strong>。",
                "第（2）题：课程 PPT 明确强调“外部设备可以挂载到任意已存在的目录，<strong>绝非只能 mount 在 <code>/mnt</code> 目录下</strong>”（如挂载到 <code>/media</code>、<code>/data</code> 都可以）→ 选 <strong>B</strong>！（注：A 项在真实 Linux 中无光盘其实也无法挂载，但华农原卷标准答案为最明确考点 B，遇原题请果断选 B）。",
                "第（3）题：<code>du</code> 查磁盘占用，<code>free</code> 查内存占用，<code>top</code> 实时监控 CPU/内存与进程；唯有 <code>shfs</code> 不是系统资源查看命令 → 选 <strong>C</strong>。",
            ],
            "【易错核验】以后每次手写卸载命令，下笔前默默把英文 <code>unmount</code> 里的 <code>n</code> 狠狠划掉——只写 <strong><code>umount</code></strong>！",
            tag="华农真题三连",
        ),
        warn(
            "挂载与磁盘命令三大高频踩坑",
            [
                "<strong>坑 1：把 <code>umount</code> 拼成 <code>unmount</code>，或者后面同时写设备名和挂载点</strong>！记住：少个 <code>n</code>，且参数只写 1 个！",
                "<strong>坑 2：以为外部设备只能挂在 <code>/mnt</code> 下</strong>。<code>/mnt</code> 只是历史习惯用的临时挂载目录，Linux 允许你挂载到任意空目录（如 <code>/data/disk1</code>）。",
                "<strong>坑 3：人在挂载点目录里敲 <code>umount</code> 报错 <code>target is busy</code></strong>。卸载前一定要先 <code>cd ~</code> 退出来再 <code>umount</code>！",
            ],
        ),
        tip(
            "名师速记口诀",
            "<strong>“查盘 <code>fdisk -l</code>，格式化 <code>mkfs</code>，挂载 <code>mount</code> 不限 <code>/mnt</code>；卸载 <code>umount</code> 砍掉 <code>n</code>，先退目录再单参；<code>df</code> 看分区余，<code>du</code> 算目录大，名字越短（<code>w</code>）查得越全！”</strong>",
        ),
    ),
    section(
        "lnx-ch9-s2-4",
        "4. 进程管理与前后台控制",
        "★ 选择题必考",
        intuition(
            "“静态菜谱（程序）vs 锅里正在炒的菜（进程）”，以及“霸占前台的交互员工 vs 默默干活的后台工人”！",
            [
                "零基础经常问：<strong>程序（Program）</strong>和<strong>进程（Process）</strong>到底有什么区别？韩顺平老师一句大白话点破天机：<strong>程序是躺在硬盘里的静态菜谱（只占磁盘空间，死了不动）</strong>；当你双击或敲命令把它跑起来，系统给它分了内存、分了厨房灶台（CPU），锅里开始叮当作响炒菜——这个<strong>活生生的动态运行实例就叫进程</strong>！同一份番茄炒蛋菜谱（1 个程序，如 <code>bash</code>），可以同时由 10 个厨师开 10 口锅去炒（<strong>1 个程序可以同时启动多个进程</strong>）！",
                "而且 Linux 里的所有进程构成一棵庞大的“家族树”，最顶端那位创世老祖宗（系统开机启动的第 1 个进程，所有其他进程的父进程）是谁？旧版叫 <strong><code>init</code></strong>，新版 CentOS 7+ 叫 <strong><code>systemd</code></strong>，它的进程编号 <strong><code>PID</code> 永远恒等于 <code>1</code></strong>！（三套真题 100% 全考了这道送分题！）",
                "再看<strong>前台进程 vs 后台进程</strong>：前台进程就像在柜台和你面对面聊天的客服——<strong>需要交互、霸占着你的终端键盘</strong>，他不聊完你没法敲下一条命令；后台进程（命令末尾加 <strong><code>&amp;</code></strong>）就像在库房默默通宵打包发货的工人——<strong>运行时间长、不需要人交互、不卡住你的终端</strong>，你还可以继续敲别的命令，而且按 <strong><code>Ctrl+C</code> 只能干掉前台进程，伤不到后台进程一根毫毛</strong>！",
            ],
        ),
        diagram(
            "图 A：Linux 进程家族树 (PID=1) 与前后台作业控制状态切换图",
            r"""
   [创世父进程: init / systemd (PID = 1)]  ◀── 三套卷全部必考！PID 恒为 1！
              │
     ┌────────┼──────────────┐
     ▼        ▼              ▼
   sshd    vsftpd          bash (当前终端 Shell)
                             │
           ┌─────────────────┴──────────────────┐
           ▼ (直接运行，占终端)                 ▼ (命令末尾加 & 启动，不占终端)
   ┌──────────────────┐                 ┌───────────────────────┐
   │  前台运行进程     │ ── Ctrl+Z ───▶ │ 后台挂起(Stopped)进程  │
   │  (Foreground)    │                 │  (可用 jobs 查看编号)  │
   │                  │ ◀── fg %编号 ── │                       │
   └────────┬─────────┘                 └───────────┬───────────┘
            │                                       │ bg %编号 (后台恢复继续跑!)
            │ Ctrl+C (仅能强制终止前台!)            ▼
            ▼                           ┌───────────────────────┐
       [进程终止]                       │ 后台运行(Running)进程  │ ── kill -9 PID ──▶ [终止]
                                        │ ★ Ctrl+C 无法终止它!   │
                                        └───────────────────────┘
            """,
            "盯紧这 4 个必考动作：① 后台启动末尾加 <strong><code>&amp;</code></strong>；② 前台转后台并暂停按 <strong><code>Ctrl+Z</code></strong>；③ 查后台任务列表用 <strong><code>jobs</code></strong>；④ <strong><code>Ctrl+C</code> 不能终止后台进程</strong>（杀后台要靠 <code>kill</code> 或先 <code>fg</code> 调回前台再 <code>Ctrl+C</code>）！",
        ),
        principle(
            "进程概念、三类进程、前后台对比与监控五件套全解表",
            p("<strong>一、程序 vs 进程 & 进程的 3 种类型：</strong>")
            + ul(
                [
                    "<strong>程序</strong>：静态指令集合，永久存放在硬盘上，仅占磁盘空间；<strong>进程</strong>：程序的一次动态执行过程，是系统分配资源（CPU/内存）的基本单位，有生命周期（创建→就绪→运行→阻塞/停止→消亡）；一个程序可同时对应多个并发进程。",
                    "<strong>Linux 进程 3 大类型</strong>：① <strong>交互进程</strong>（由 Shell 启动，需与用户交互）；② <strong>批处理进程</strong>（与终端无关，按队列依次执行）；③ <strong>守护进程（Daemon）</strong>（常驻后台默默提供系统/网络服务，名字常以 <code>d</code> 结尾如 <code>sshd</code>、<code>crond</code>、<code>vsftpd</code>）。",
                ]
            )
            + p("<strong>二、前台进程 vs 后台进程对比（三套真题高频必考！）：</strong>")
            + table(
                ["对比维度", "前台进程（Foreground）", "后台进程（Background）"],
                [
                    ["<strong>启动方式</strong>", "直接输入命令回车（如 <code>vi a.txt</code>）", "命令末尾加 <strong><code>&amp;</code></strong>（如 <code>./backup.sh &amp;</code>）"],
                    ["<strong>典型特点</strong>", "<strong>需要用户交互</strong>，执行期间<strong>霸占终端</strong>，必须等它执行完才能敲下一条命令", "通常是<strong>执行时间较长且不需要用户交互</strong>的程序，<strong>不阻塞终端</strong>，可继续敲下一条命令"],
                    ["<strong>控制与终止</strong>", "· <code>Ctrl+C</code>：强制终止前台进程<br>· <strong><code>Ctrl+Z</code></strong>：挂起并移入后台暂停", "· <strong><code>Ctrl+C</code> 无法终止后台进程！</strong><br>· <code>jobs</code> 查看列表 · <code>fg 编号</code> 调回前台 · <code>bg 编号</code> 后台继续跑 · <code>kill PID</code> 杀进程"],
                ],
            )
            + p("<strong>三、进程与系统资源监控五件套（选择 + 写命令大题必考！）：</strong>")
            + table(
                ["命令", "核心作用", "高频必背用法与选项"],
                [
                    ["<strong><code>ps</code></strong><br>（写命令大题必考！）", "静态快照查看当前进程信息", "· <strong><code>ps -ef</code></strong>（显示 UID、PID、PPID、完整命令，大题标配：<code>ps -ef | grep vsftpd</code>、<code>ps -ef | grep xinetd</code>）；<br>· <code>ps -aux</code>（额外显示 CPU%、内存% 与进程状态）。"],
                    ["<strong><code>pstree</code></strong>", "以树形结构直观显示进程父子关系", "<code>pstree -p</code>（同时显示每个进程的 PID，根部必是 <code>systemd(1)</code>）。"],
                    ["<strong><code>kill</code></strong>", "向指定 PID 发送信号（终止或重载进程）", "· <code>kill PID</code>（默认发 <code>-15</code> SIGTERM 礼貌请求退出）；<br>· <strong><code>kill -9 PID</code></strong>（发 SIGKILL 强制立即杀死无响应进程）；<br>· <code>kill -HUP PID</code>（等价 <code>-1</code>，平滑重载配置重启）。"],
                    ["<strong><code>top</code></strong><br>（选择题必考！）", "<strong>动态实时监控</strong>系统 CPU、内存、负载与活跃进程（类似 Windows 任务管理器）", "运行后交互键：<code>P</code> 按 CPU 排序、<code>M</code> 按内存排序、<code>q</code> 退出。"],
                    ["<strong><code>free</code></strong>", "查看物理内存与 Swap 交换分区使用情况", "<code>free -h</code>（人类易读 GB/MB）、<code>free -m</code>（按 MB）、<code>free -t</code>（含总计行）。"],
                ],
            ),
        ),
        derivation(
            "审题防坑演示：为什么“前台进程一般是执行时间比较长的，又不需要用户交互的程序”一定错？",
            [
                "反过来想就秒懂了：如果一个备份程序要跑 3 个小时、中间又完全不需要你敲任何字，你把它放在前台霸占屏幕，那这 3 个小时你的终端就彻底废掉啥也干不了！",
                "所以<strong>“执行时间长 + 无需用户交互”是后台进程的专属画像</strong>！前台进程恰恰相反，是需要与你实时交互的短时任务！华农 2017 B 卷第 16 题与 2020 B 卷第 22 题<strong>两套卷全都拿这句话做反串陷阱</strong>！",
            ],
        ),
        example(
            "例题：进程与前后台控制真题五连杀（华农三套卷全收录！）",
            r"""<p>请一口气秒杀以下 5 道华农期末原题单选：</p>
            <ol>
            <li>（三套卷全考！）<code>systemd</code> / <code>init</code> 进程作为所有进程的父进程，它的进程号 PID 为（&nbsp;&nbsp;）：A. 0 &nbsp; B. 1 &nbsp; C. 2 &nbsp; D. 100</li>
            <li>（2017 B 卷第 16 题）关于前台进程和后台进程，说法<strong>错误</strong>的是（&nbsp;&nbsp;）：<br>
            A. 要启动一个后台进程，需要在命令后面加 <code>&amp;</code><br>
            B. 需要等待前台进程执行完毕后，才能执行下一个命令<br>
            C. 前台进程一般是执行时间比较长的，又不需要用户交互的程序<br>
            D. 可以通过 <code>jobs</code> 命令查看后台进程</li>
            <li>（2017 B 卷第 17 题）将一个<strong>前台进程变成后台进程</strong>，用到的命令（组合键）是（&nbsp;&nbsp;）：A. <code>Ctrl+C</code> &nbsp; B. <code>Ctrl+Z</code> &nbsp; C. <code>Ctrl+X</code> &nbsp; D. <code>Ctrl+Q</code></li>
            <li>（A 卷第 11 题）关于前台进程和后台进程，说法<strong>正确</strong>的是（&nbsp;&nbsp;）：<br>
            A. 要启动一个前台进程，需要在命令后面加 <code>&amp;</code><br>
            B. 可以通过 <code>jobs</code> 命令查看后台进程<br>
            C. 需要等待后台进程执行完毕后，才能执行下一个命令<br>
            D. 可以利用 <code>Ctrl+C</code> 组合键来强制终止一个后台进程</li>
            <li>（2020 B 卷第 13 题）系统的实时监控命令是（&nbsp;&nbsp;）：A. <code>free</code> &nbsp; B. <code>top</code> &nbsp; C. <code>du</code> &nbsp; D. <code>pstree</code></li>
            </ol>""",
            "锁定五大铁律：PID=1、长耗时无交互=后台、前台转后台=<code>Ctrl+Z</code>、查后台=<code>jobs</code>、<code>Ctrl+C</code> 不杀后台、实时监控=<code>top</code>！",
            [
                "第 1 题：创世父进程 <code>init/systemd</code> 的 PID 恒为 <strong>1</strong> → 选 <strong>B</strong>。",
                "第 2 题：A/B/D 全对，C 把后台进程的定义张冠李戴安到了前台进程头上 → 选 <strong>C</strong>。",
                "第 3 题：<code>Ctrl+Z</code> 将当前前台进程挂起并放入后台（<code>Ctrl+C</code> 是直接杀死前台）→ 选 <strong>B</strong>。",
                "第 4 题：A 错（<code>&amp;</code> 启动后台）；C 错（无需等待后台）；D 错（<code>Ctrl+C</code> 杀不了后台）；唯有 B 项“通过 <code>jobs</code> 查看后台进程”正确 → 选 <strong>B</strong>。",
                "第 5 题：<code>top</code> 是动态实时监控系统资源与进程的核心命令 → 选 <strong>B</strong>。",
            ],
            "【大题联动】华农三套卷的 10 小题写命令大题中，年年都有“查看 <code>vsftpd</code> / <code>xinetd</code> 进程运行信息”→ 统一写 <strong><code>ps -ef | grep vsftpd</code></strong> 或 <strong><code>ps -ef | grep xinetd</code></strong>，稳拿满分！",
            tag="三套卷高频五连",
        ),
        warn(
            "进程管理四大考场踩坑点",
            [
                "<strong>坑 1：把 <code>init/systemd</code> 的 PID 误记成 <code>0</code></strong>！记住：创世用户进程 PID 永远是 <strong><code>1</code></strong>！（0 号进程是内核内部调度器 swapper，不是用户态父进程）。",
                "<strong>坑 2：把 <code>Ctrl+C</code> 和 <code>Ctrl+Z</code> 记混</strong>。记住英文首字母：<strong><code>Ctrl+C</code></strong> = <strong>Cancel</strong>（直接取消杀掉前台）；<strong><code>Ctrl+Z</code></strong> = <strong>Zzz 睡觉</strong>（把前台哄睡挂起到后台，随后可用 <code>bg</code> 叫醒在后台继续跑，或 <code>fg</code> 拽回前台）！",
                "<strong>坑 3：以为 <code>Ctrl+C</code> 能干掉后台进程</strong>。绝不能！<code>Ctrl+C</code> 只对当前占据终端的前台进程生效。",
                "<strong>坑 4：区分 <code>ps</code>（静态拍照）与 <code>top</code>（动态实时监控录像）</strong>。",
            ],
        ),
        tip(
            "名师速记口诀",
            "<strong>“老祖 <code>systemd/init</code> PID 是一，后台干活末尾 <code>&amp;</code>；<code>Ctrl+C</code> 仅杀前，<code>Ctrl+Z</code> 挂后台；<code>jobs</code> 查表 <code>fg</code> 前 <code>bg</code> 后，查进程 <code>ps -ef</code>、强杀 <code>kill -9</code>、动态监控找 <code>top</code>！”</strong>",
        ),
    ),
    section(
        "lnx-ch9-s2-5",
        "5. 定时任务调度： at 与 crontab",
        "★ 选择 + 大题必考",
        intuition(
            "“一次性倒计时闹钟（at）” vs “每天/每月循环响的智能手机日程表（crontab）”！",
            [
                "想象你在运维一台银行数据库服务器，老板说：“每个月 1 号凌晨 1 点帮我清理临时垃圾，2 点半自动导出数据库，4 点 40 打包，5 点搬去备份盘，5 点 05 把备份文件锁上权限！”难道你每个月 1 号都要定 5 个闹钟通宵爬起来手敲命令吗？",
                "Linux 早就为你准备了两款自动化闹钟守护进程：",
                "① <strong><code>at</code>（后台服务 <code>atd</code>）</strong>：<strong>一次性定时闹钟</strong>——比如设定“明天凌晨 3 点帮我重启一次”，跑完这一次闹钟就自动销毁再也不响了；",
                "② <strong><code>crontab</code>（后台服务 <code>crond</code>）</strong>：<strong>周期性循环日程表</strong>——每分钟巡检一次每个用户的日程表（存在 <code>/var/spool/cron/用户名</code>），只要时间对上了 <strong>5 位密码锁（分、时、日、月、周）</strong>，立刻自动帮你精准执行！这是华农三套期末真题<strong>压轴 10 分大题的绝对主角</strong>！",
            ],
        ),
        diagram(
            "crontab 五字段时间密码锁精密解剖图（顺序绝不可颠倒！）",
            r"""
   格式：   f1       f2       f3       f4       f5        command
          ┌────┐   ┌────┐   ┌────┐   ┌────┐   ┌────┐   ┌───────────────────────┐
          │ 分 │   │ 时 │   │ 日 │   │ 月 │   │ 周 │   │ 要执行的命令或脚本    │
          └──┬─┘   └──┬─┘   └──┬─┘   └──┬─┘   └──┬─┘   │ ★ 强烈建议写绝对路径! │
             │        │        │        │        │     └───────────────────────┘
          00 - 59  00 - 23  01 - 31  01 - 12   0 - 6 (或 0-7，0 和 7 都表示周日!)

   ★ 经典考场示例翻译：
   1) 0  21-23  *  *  3   /usr/bin/run       ──▶ 每周三晚上 21:00、22:00、23:00 执行
   2) 30  2     1  *  *   /home/a/bak.sh     ──▶ 每月 1 号凌晨 2:30 执行
   3) */5 *     *  *  *   /usr/bin/check.sh  ──▶ 每隔 5 分钟执行一次
   4) 0   5     *  *  *   /usr/bin/clean.sh  ──▶ 每天凌晨 5:00 整执行（★ 是 0 5，不是 5 0 !）
            """,
            "记住时间粒度从小到大排列的黄金律：<strong>分(f1) → 时(f2) → 日(f3) → 月(f4) → 周(f5)</strong>（2017 B 卷第 18 题直接考 <code>f5</code> 代表什么：<strong>一个星期中的天数</strong>）！",
        ),
        principle(
            "at vs crontab 全方位对比、4 大通配符号与系统日志常识",
            table(
                ["对比维度", "<code>at</code>（一次性定时任务）", "<code>crontab</code>（周期性定时任务，★ 必考！）"],
                [
                    ["<strong>执行频次</strong>", "<strong>仅执行一次</strong>，跑完即消失", "<strong>按指定周期重复循环执行</strong>"],
                    ["<strong>依赖守护进程</strong>", "<code>atd</code>", "<code>crond</code>（系统默认开机常驻运行）"],
                    ["<strong>创建 / 编辑任务</strong>", "<code>at 时间</code>（如 <code>at 02:00 tomorrow</code>，输完命令按 <code>Ctrl+D</code> 保存）", "<strong><code>crontab -e</code></strong>（edit，调用 VI 编辑当前用户定时表，存放在 <code>/var/spool/cron/用户名</code>）"],
                    ["<strong>查看已有任务</strong>", "<code>at -l</code> 或 <code>atq</code>", "<strong><code>crontab -l</code></strong>（list，列出当前用户全部定时任务）"],
                    ["<strong>删除已有任务</strong>", "<code>at -d 任务号</code> 或 <code>atrm 任务号</code>", "<strong><code>crontab -r</code></strong>（remove，<strong>清空删除</strong>当前用户全部定时任务！2020 B 卷直考！）"],
                ],
            )
            + p("<strong><code>crontab</code> 四大特殊时间符号速查：</strong>")
            + ul(
                [
                    "<strong><code>*</code>（星号）</strong>：匹配该字段取值范围内的<strong>每一个单位</strong>（每分/每时/每日/每月/每周）。",
                    "<strong><code>a-b</code>（连字符）</strong>：表示连续的时间范围，如小时位写 <code>21-23</code> 表示 21 点、22 点、23 点。",
                    "<strong><code>*/n</code>（斜杠步长）</strong>：表示<strong>每隔 n 个单位</strong>，如分钟位写 <code>*/10</code> 表示每 10 分钟（0,10,20,30,40,50）。",
                    "<strong><code>a,b,c</code>（逗号）</strong>：表示不连续的离散时间点，如小时位写 <code>8,12,18</code> 表示每天 8 点、12 点、18 点。",
                ]
            )
            + callout(
                "系统日志文件常识（大纲压轴点）",
                "Linux 的系统与服务日志文件集中存放在 <strong><code>/var/log</code></strong> 目录下（如系统日志 <code>/var/log/messages</code>、登录安全日志 <code>/var/log/secure</code>、定时任务日志 <code>/var/log/cron</code>、Nginx 日志 <code>/var/log/nginx/</code>）。绝大多数日志都是纯文本文件，可用 <code>cat / head / tail -f / less / vi</code> 查看（通常需要 <code>root</code> 权限）。",
            ),
        ),
        derivation(
            "考场写 <code>crontab</code> 压轴大题的“四大黄金算账法则”",
            [
                "<strong>法则 1：分钟在前、小时在后（先分后时！）</strong>。凌晨 5 点整是 <strong><code>0 5</code></strong>，凌晨 2 点 30 分是 <strong><code>30 2</code></strong>，千万别顺嘴按中文习惯写成 <code>5 0</code> 或 <code>2 30</code>！",
                "<strong>法则 2：注意“日（f3）”与“周（f5）”的“或”关系陷阱！</strong>当 <code>f3</code>（几号）和 <code>f5</code>（星期几）<strong>同时都不是 <code>*</code> 时，两者是逻辑“或（OR）”而不是“且（AND）”</strong>！例如 <code>0 9 1 * 1</code> 的意思是“<strong>每月 1 号</strong> 9 点 <strong>或者</strong> <strong>每周一</strong> 9 点”都会触发，绝不是“仅当 1 号恰好是周一才触发”！所以考题说“每月的星期三”，第 3 位日期必须写 <code>*</code>：<code>0 21-23 * * 3</code>！",
                "<strong>法则 3：多步串行定时任务必须画“时间线”并留足安全缓冲！</strong>例如：2:30 开始导出，耗时约 2 小时 → 预计 4:30 结束 → 留 10～30 分钟余量，把下一步打包定在 <strong><code>4:40</code> 或 <code>5:00</code></strong>，再留余量定移动和 <code>chmod</code>，绝不能卡着 4:30 死线写，防止导出还没完就把残缺文件打包了！",
                "<strong>法则 4：定时任务命令里路径尽量写绝对路径</strong>（如 <code>/home/admin/backuplog.sh</code>、<code>/var/tmp/backup.tar.gz</code>），避免 <code>crond</code> 极简环境变量找不到路径；若题目指定了某位用户执行（如以 <code>oracle</code> 用户执行），可用 <code>su - oracle -c \"~/exportdata.sh\"</code>。",
            ],
        ),
        example(
            "例题 1：crontab 选择 + 单条编写真题（华农 2017 B 卷第 18 题 & 2020 B 卷第 23 题）",
            r"""<p>（1）<code>crontab</code> 文件的格式为 <code>f1 f2 f3 f4 f5 program</code>，其中 <code>f5</code> 表示的是（&nbsp;&nbsp;&nbsp;&nbsp;）。<br>
            A. 小时 &nbsp; B. 一个月中的天数 &nbsp; C. 月份 &nbsp; D. 一个星期中的天数</p>
            <p>（2）要<strong>删除</strong>已经设定的 <code>crontab</code> 内容，可以使用的命令是（&nbsp;&nbsp;&nbsp;&nbsp;）。<br>
            A. <code>crontab -e</code> &nbsp; B. <code>crontab -r</code> &nbsp; C. <code>crontab -l</code> &nbsp; D. <code>deltab</code></p>
            <p>（3）（2017 B 卷综合题第 9 小题）写出 crontab：每月的星期三晚上 9 点–11 点，整点执行 <code>/usr/bin/run</code> 脚本。</p>""",
            "按“分(f1) 时(f2) 日(f3) 月(f4) 周(f5)”和“-e 编、-l 查、-r 删”直接作答；晚上 9–11 点转 24 小时制为 <code>21-23</code>，星期三为 <code>3</code>！",
            [
                "第（1）题：<code>f1</code> 分、<code>f2</code> 时、<code>f3</code> 日、<code>f4</code> 月、<strong><code>f5</code> 周（一个星期中的天数）</strong> → 选 <strong>D</strong>。",
                "第（2）题：<code>-e</code>(edit 编辑)、<code>-l</code>(list 查看)、<strong><code>-r</code>(remove 删除)</strong> → 选 <strong>B</strong>。",
                "第（3）题：整点 → 分=<code>0</code>；晚上 9–11 点 → 时=<code>21-23</code>；每月任意天 → 日=<code>*</code>、月=<code>*</code>；星期三 → 周=<code>3</code>："
                + code_block(r"0 21-23 * * 3 /usr/bin/run"),
            ],
            "【易错提醒】如果分钟位不小心写成了 <code>*</code>（即 <code>* 21-23 * * 3</code>），那程序会在 21:00 到 23:59 之间<strong>每 1 分钟疯狂执行一次（共跑 180 次！）</strong>！题目没说每分钟跑时，整点一定要把分钟位固定写 <strong><code>0</code></strong>！",
            tag="华农高频真题",
        ),
        example(
            "例题 2：三大压轴 10 分真题合集精讲（华农 A 卷 Oracle 备份 + 2020 B 卷 Nginx 备份 + 2017 B 卷定时统计）",
            r"""<p><strong>【压轴 A · 最新版 A 卷】</strong>系统定期做数据库备份：(1) 每月 1 日凌晨 2:30 以 <code>oracle</code> 用户执行其主目录下的 <code>exportdata.sh</code>，导出 5 个 <code>*.dmp</code> 到 <code>/oracle/tmp</code>；(2) 约 2 小时结束后打包成 <code>/oracle/tmp/datafile.tar</code>；(3) 打包约 10 分钟结束后移动到 <code>/oracle/backup</code>；(4) 修改权限为仅拥有者可读，其他用户无任何权限；(5) 每月 1 日凌晨 1:00 删除 <code>/oracle/tmp/*.dmp</code>。请写出相应的 <code>crontab</code> 文件内容。</p>
            <p><strong>【压轴 B · 2020 B 卷】</strong>Nginx 日志备份：(1) 每月 1 日凌晨 1:30 执行 <code>admin</code> 用户主目录下的 <code>backuplog.sh</code>，生成 8~15 个 <code>*.log.bk</code> 存在 <code>/var/tmp</code>；(2) 备份耗时少于 1 小时，结束后打包压缩成 <code>/var/tmp/backup.tar.gz</code> 并删除所有 <code>*.log.bk</code>；(3) 当天凌晨 6:00 把 <code>backup.tar.gz</code> 移动到 <code>/var/log/backup</code> 目录下。写出 <code>crontab</code> 配置。</p>
            <p><strong>【压轴 C · 2017 B 卷】</strong>每周一凌晨 2 点执行 <code>/tmp/count.sh</code> 统计 <code>MyOut.log</code>（每行格式 <code>id#time#runner#command#result</code>）中每个 <code>id</code> 出现次数并输出到 <code>yyyy-mm-dd.out</code>（格式如 <code>Li#22</code>）。写出 <code>crontab</code> 条目及 <code>/tmp/count.sh</code> 内容。</p>""",
            "每道压轴题都先画<strong>时间轴</strong>：确认“每月 1 日”对应 <code>f3=1, f4=*, f5=*</code>，留足步骤间缓冲余量；再用前几章的 <code>rm -f</code>、<code>su - ... -c</code>、<code>tar -cvf/-zcvf</code>、<code>mv</code>、<code>chmod 400</code>、<code>date</code>、<code>awk</code> 逐行精准组装！",
            [
                "<strong>压轴 A（Oracle 备份 5 条 crontab）</strong>：时间线均在每月 1 号 → <code>1:00</code> 删旧文件 → <code>2:30</code> 导出（约 2 小时到 4:30）→ 留余量 <code>4:40</code> 打包（约 10 分钟到 4:50）→ 留余量 <code>5:00</code> 移动 → <code>5:05</code> 改权（仅拥有者可读 = <code>r--------</code> = <strong><code>400</code></strong>）："
                + code_block(r"""0 1 1 * * rm -f /oracle/tmp/*.dmp
30 2 1 * * su - oracle -c "~/exportdata.sh"
40 4 1 * * tar -cvf /oracle/tmp/datafile.tar /oracle/tmp/*.dmp
0 5 1 * * mv /oracle/tmp/datafile.tar /oracle/backup/
5 5 1 * * chmod 400 /oracle/backup/datafile.tar"""),
                "<strong>压轴 B（Nginx 备份 3 条 crontab）</strong>：每月 1 号 → <code>1:30</code> 运行脚本（&lt;1 小时，2:30 前必完）→ 留余量 <code>3:00</code> 打包压缩（注意 <code>.tar.gz</code> 必加 <code>-z</code>！）并用 <code>&amp;&amp;</code> 串联删除（打包成功才删源文件，极安全！）→ <code>6:00</code> 移动："
                + code_block(r"""30 1 1 * * /home/admin/backuplog.sh
0 3 1 * * tar -zcvf /var/tmp/backup.tar.gz /var/tmp/*.log.bk && rm -f /var/tmp/*.log.bk
0 6 1 * * mv /var/tmp/backup.tar.gz /var/log/backup/"""),
                "<strong>压轴 C（每周一凌晨 2 点日志统计 crontab + 脚本）</strong>：每周一 2:00 对应 <code>0 2 * * 1</code>；脚本中用 <code>$(date +%Y-%m-%d).out</code> 动态生成文件名，用 <code>awk -F'#'</code> 统计："
                + code_block(r"""# 1. crontab 定时条目（每周一凌晨 2:00 执行）：
0 2 * * 1 /tmp/count.sh

# 2. /tmp/count.sh 脚本内容：
#!/bin/bash
outfile=$(date +%Y-%m-%d).out
awk -F'#' '{count[$1]++} END {for (id in count) print id"#"count[id]}' MyOut.log > $outfile"""),
            ],
            "【全景复盘】你看！全书 10 章知识在这三道压轴大题里实现了完美大合流：第 3 章的 <code>mv/rm/&gt;</code> + 第 4 章的 <code>chmod/tar/awk</code> + 第 5 章的 <code>date/su -</code> + 第 8 章的 Shell 变量 + 第 10 章的 <code>crontab</code>！吃透这三题，期末 10 分压轴稳稳到手！",
            tag="三套卷压轴大题合集",
        ),
        warn(
            "crontab 五大致命扣分坑",
            [
                "<strong>坑 1：把“分”和“时”写反</strong>。永远默念 <strong>“分、时、日、月、周”</strong>，凌晨 2 点 30 分 = <code>30 2</code>！",
                "<strong>坑 2：整点任务的分钟位误写成 <code>*</code></strong>。每天 6 点执行必须写 <code>0 6 * * *</code>，写 <code>* 6 * * *</code> 会变成 6 点整那 1 小时里跑 60 次！",
                "<strong>坑 3：把 <code>crontab -r</code>（全删）和 <code>crontab -e</code>（编辑）手抖敲错</strong>。键盘上 <code>e</code> 和 <code>r</code> 紧挨着，实战中千万别想编辑却敲成 <code>-r</code> 把全盘定时任务一键清空！",
                "<strong>坑 4：同时指定“日”和“周”误以为是“且”关系</strong>。两者同时非 <code>*</code> 时是<strong>“或”关系</strong>！",
                "<strong>坑 5：串行备份任务没留时间缓冲、或者忘了检查 <code>.tar</code>（<code>-cvf</code>）vs <code>.tar.gz</code>（<code>-zcvf</code>）和 <code>chmod 400</code> 权限数字</strong>。",
            ],
        ),
        tip(
            "名师终极速记口诀",
            "<strong>“<code>at</code> 跑一次 <code>crontab</code> 循环；五位顺序记死它：<code>分(0-59) 时(0-23) 日(1-31) 月(1-12) 周(0-6)</code>；<code>-e</code> 编、<code>-l</code> 查、<code>-r</code> 删；整点分写零，日周同现是或门，串行备份留余量，日志常驻 <code>/var/log</code>！”</strong>",
        ),
    ),
]
