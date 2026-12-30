# -*- coding: utf-8 -*-
"""
《Linux 操作系统》零基础教科书级精讲：第 3 章（重定向、管道与核心文件命令）& 第 4 章（用户、权限、软硬链接与查找）
对应 linux-os.json 中的 ch=2（7 节）与 ch=3（7 节），共 14 节。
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
# 第 3 章（ch=2）：重定向、管道与核心文件命令（7 节）
# ============================================================================

CH2_SECTIONS = [
    section(
        "lnx-ch2-syl",
        "本章考纲范围与高频焦点",
        "考纲定位",
        callout(
            "考试大纲原话（第 3 讲）",
            [
                "Linux 交互方式",
                "shell 的作用、种类、默认 shell",
                "Shell 的功能（命令行提示符、自动补齐、历史记录查看、常用的快捷键、重定向、管道）",
                "<code>clear</code>、<code>echo</code>、<code>ls</code>、<code>cd</code>、<code>pwd</code>、<code>mkdir</code>、<code>rmdir</code>、<code>rm</code>、<code>touch</code>、<code>cat</code>、<code>more</code>、<code>less</code>、<code>head</code>、<code>tail</code>、<code>cp</code>、<code>mv</code>",
                "文件类型、相对路径、绝对路径、用户主目录、特殊目录",
            ],
        ),
        diagram(
            "第 3 章零基础学习地图与知识全景图",
            r"""
            [第 3 章：真正上手敲命令——数据流、目录树与 16 剑客]
                                    │
        ┌───────────────────┬───────┴───────────┬────────────────────┐
        ▼                   ▼                   ▼                    ▼
  ① 重定向与管道         ② more vs less      ③ 7种文件与路径       ④ 16 个核心命令
  (选择+大题灵魂)       (选择必考陷阱)      (选择+写命令根基)     (10分写命令大题)
        │                   │                   │                    │
  0 stdin / 1 stdout    more: 全读入内存    - d l b c p s        导航: pwd/cd/ls
  2 stderr / /dev/null  less: 按需加载      (≠ Swap文件!)        操作: mkdir/rm/cp/mv
  > >> < 2>&1 1>&2 |    大文件 less 更快    / 绝对  ~ . ..       查看: cat/head/tail
            """,
            "这一章是从“听理论”跨入“实战操作”的分水岭：掌握了<strong>重定向 + 管道</strong>，再配上 16 个核心命令，你就能像搭乐高一样拼出任意复杂的一行流命令！",
        ),
    ),
    section(
        "lnx-ch2-s1",
        "本章考情定位（怎么考）",
        "考情定位",
        table(
            ["考情维度", "华农三套真题规律与复习策略"],
            [
                [
                    "<strong>高频必考（选择）</strong>",
                    "每套卷占 <strong>3–5 道单选</strong>：① <code>1&gt;&amp;2</code> 与 <code>2&gt;&amp;1</code> 方向识别；② <code>&gt;</code> 覆盖 vs <code>&gt;&gt;</code> 追加；③ <code>more</code> vs <code>less</code> 大文件速度陷阱（三套卷全考！）；④ 7 种文件类型（<code>d</code> 目录、不含 Swap）；⑤ <code>cd ..</code> 与 <code>cd ~</code>。",
                ],
                [
                    "<strong>综合应用大题（10 分）</strong>",
                    "每套卷都有“<strong>根据要求写出 10 条操作命令</strong>”大题，其中至少 4–5 条直接考本章：<code>ls -al</code>、<code>ls -lS</code>、<code>mv</code> 重命名、<code>head -n 5</code>、<code>&gt;&gt;</code> 追加与管道 <code>|</code> 组合！",
                ],
                [
                    "<strong>后续章节地基</strong>",
                    "第 8 章手写 Shell 脚本、第 10 章 <code>crontab</code> 定时任务里到处都要用到本章命令与重定向语法。",
                ],
                [
                    "<strong>极低频 / 了解即可</strong>",
                    "Shell 种类（<code>ash</code>/<code>tcsh</code>/<code>ksh</code>/<code>zsh</code> 差异）、提示符（<code>#</code> 与 <code>$</code>）、<code>Tab</code> 补齐与编辑快捷键。",
                ],
            ],
        ),
        tip(
            "拿高分行动建议",
            "把 <strong>3.1 重定向顺序</strong> 和 <strong>3.4 高频命令选项</strong>（尤其是 <code>ls -al</code>、<code>ls -lS</code>、<code>head -n</code>、<code>tail -n</code>、<code>mv</code>、<code>cp -r/-p/-a</code>）在脑中多默写两遍，大题写命令就能一字不差拿满分。",
        ),
    ),
    section(
        "lnx-ch2-s2-1",
        "1. 重定向与管道",
        "★ 最高频核心",
        intuition(
            "“自动化工厂的三根水管 + 流水线传送带”：彻底看透 0/1/2 与管道",
            [
                "在 Linux 里，你每运行一个命令，内核就会自动给这个进程接上<strong>三根默认的水管</strong>，编号分别是 <code>0</code>、<code>1</code>、<code>2</code>（专业名词叫<strong>文件描述符 FD</strong>）：",
                "① <strong>0 号管 = 标准输入（stdin）</strong>，就像工厂的<strong>原料进料口</strong>，默认连着你的<strong>键盘</strong>；② <strong>1 号管 = 标准输出（stdout）</strong>，就像<strong>合格成品出口</strong>，默认连着你的<strong>屏幕</strong>；③ <strong>2 号管 = 标准错误输出（stderr）</strong>，就像<strong>次品废料出口</strong>，默认也连着你的<strong>屏幕</strong>。",
                "什么是<strong>重定向（Redirection）</strong>？就是拔掉默认接的键盘或屏幕，把水管改接到<strong>文件</strong>里！比如把成品倒进箱子（<code>&gt; file</code> 覆盖装箱，<code>&gt;&gt; file</code> 追加装箱），或者把废品倒进垃圾焚烧炉黑洞 <code>/dev/null</code>！而<strong>管道（<code>|</code>）</strong>更酷：它是一条<strong>车间传送带</strong>，直接把上一道工序的 1 号成品口，焊到下一道工序的 0 号原料口上，数据一路流过去加工成型！",
            ],
        ),
        diagram(
            "Linux 三大标准数据流、重定向与管道流向图",
            r"""
   [键盘 / 输入文件] ──(0: stdin)──▶ ┌──────────────┐ ──(1: stdout)──▶ [屏幕 / > 或 >> 文件]
         ( < 改接 )                  │  Linux 命令   │
                                     └──────┬───────┘
                                            │ (2: stderr)
                                            ▼
                                     [屏幕 / 2> 错误文件 / /dev/null 黑洞]

   ═══════════ 管道传送带 (Pipe: 命令1 | 命令2 | 命令3) ═══════════

   cat /etc/passwd ──(stdout)──▶ | ──(stdin)──▶ grep root ──(stdout)──▶ | ──(stdin)──▶ wc -l
      (读出全部行)                 (只筛选含 root 的行)                      (统计最终行数)
            """,
            "注意细节：管道 <code>|</code> 默认只传递前一条命令的<strong>标准输出（1）</strong>，不会传递标准错误（2），除非先用 <code>2&gt;&amp;1</code> 把错误流合并到标准输出！",
        ),
        principle(
            "重定向符号、高级合并写法与管道全对照表",
            table(
                ["符号 / 写法", "名称与分类", "底层含义与典型用法"],
                [
                    ["<code>&lt; 文件</code>", "标准输入重定向", "让命令从文件而不是键盘读取输入，如 <code>wc -l &lt; list.txt</code>、<code>tr 'a-z' 'A-Z' &lt; /etc/passwd</code>。"],
                    ["<code>&gt; 文件</code><br>（等价 <code>1&gt;</code>）", "标准输出重定向（<strong>覆盖</strong>）", "把标准输出写入文件；文件不存在则新建，<strong>若已存在则清空原内容覆盖</strong>！如 <code>ls &gt; list.txt</code>。"],
                    ["<code>&gt;&gt; 文件</code><br>（等价 <code>1&gt;&gt;</code>）", "标准输出重定向（<strong>追加</strong>）", "把标准输出<strong>接在原文件末尾</strong>，不破坏原有内容，如 <code>date &gt;&gt; ~/d.txt</code>。"],
                    ["<code>2&gt; 文件</code> / <code>2&gt;&gt; 文件</code>", "标准错误重定向", "专门把报错信息覆盖（<code>2&gt;</code>）或追加（<code>2&gt;&gt;</code>）到指定日志文件中。"],
                    ["<code>1&gt;&amp;2</code>", "高级输出合并", "将<strong>标准输出（1）</strong>重定向并合并到<strong>标准错误输出（2）</strong>当前指向的位置。"],
                    ["<code>2&gt;&amp;1</code>", "高级错误合并", "将<strong>标准错误输出（2）</strong>重定向并合并到<strong>标准输出（1）</strong>当前指向的位置。"],
                    ["<code>/dev/null</code>", "黑洞设备（垃圾站）", "写入其中的任何数据都会被内核直接丢弃且永不占磁盘。如 <code>ls /usr /abc 1&gt;/dev/null 2&gt;&amp;1</code> 静音丢弃全部输出。"],
                    ["<code>命令1 | 命令2</code>", "管道（Pipe）", "把前一条命令的<strong>标准输出</strong>直接作为后一条命令的<strong>标准输入</strong>，支持多级串联。"],
                ],
            ),
        ),
        derivation(
            "深度推演：为什么 <code>&gt; out.txt 2&gt;&amp;1</code> 有效，而 <code>2&gt;&amp;1 &gt; out.txt</code> 会踩大坑？",
            [
                "Bash 解析一条命令里的重定向符号时，严格遵循<strong>从左到右</strong>的指针赋值顺序！记住：<code>A&gt;&amp;B</code> 的本质是把“文件描述符 A 的指针”改成“<strong>此刻</strong> B 指向的目标”。",
                "<strong>正确写法：<code>ls /usr /notexist &gt; out.txt 2&gt;&amp;1</code></strong><br>① 初始状态：<code>1 → 屏幕</code>，<code>2 → 屏幕</code>；<br>② 先执行 <code>&gt; out.txt</code>：把 <code>1</code> 改指向 <code>out.txt</code>（此时 <code>1 → out.txt</code>，<code>2 → 屏幕</code>）；<br>③ 再执行 <code>2&gt;&amp;1</code>：让 <code>2</code> 复制此刻 <code>1</code> 的指向，于是 <code>2 → out.txt</code>！<strong>结果：正常输出与报错全部写进 <code>out.txt</code>！</strong>",
                "<strong>错误写法：<code>ls /usr /notexist 2&gt;&amp;1 &gt; out.txt</code></strong><br>① 初始状态：<code>1 → 屏幕</code>，<code>2 → 屏幕</code>；<br>② 先执行 <code>2&gt;&amp;1</code>：此时 <code>1</code> 仍指向屏幕，所以 <code>2</code> 复制后依然指向<strong>屏幕</strong>；<br>③ 再执行 <code>&gt; out.txt</code>：只把 <code>1</code> 改成了 <code>out.txt</code>，<code>2</code> 纹丝不动！<strong>结果：报错依然刷在屏幕上，没进文件！</strong>",
            ],
        ),
        example(
            "例题 1：重定向方向与追加符号真题三连击（华农三套卷全覆盖）",
            r"""<p>（1）（2017-2018 B 卷第 14 题）在 bash 中，在一条命令后加入 <code>"2&gt;&amp;1"</code> 意味着（&nbsp;&nbsp;&nbsp;&nbsp;）。<br>
            A. 标准错误输出重定向到标准输入 &nbsp; B. 标准输入重定向到标准错误输出 &nbsp; C. 标准错误输出重定向到标准输出 &nbsp; D. 标准输出重定向到标准错误输入</p>
            <p>（2）（最新版 A 卷第 4 题）在 bash 中，在一条命令后加入 <code>"1&gt;&amp;2"</code> 意味着（&nbsp;&nbsp;&nbsp;&nbsp;）。<br>
            A. 错误输出重定向到标准输入 &nbsp; B. 标准输出重定向到标准输入 &nbsp; C. 错误输出重定向到标准输出 &nbsp; D. 标准输出重定向到错误输出</p>
            <p>（3）（2020-2021 B 卷第 21 题）需要把 <code>ls</code> 命令的输出<strong>追加</strong>到 <code>tmp</code> 文件中，需要这样书写（&nbsp;&nbsp;&nbsp;&nbsp;）。<br>
            A. <code>ls &lt; tmp</code> &nbsp; B. <code>ls &gt; tmp</code> &nbsp; C. <code>ls &gt;&gt; tmp</code> &nbsp; D. <code>ls | tmp</code></p>""",
            "把大于号 <code>&gt;</code> 看作箭头“流向 ──▶”，从左往右直译数字即可永不颠倒！",
            [
                "第（1）题：<code>2&gt;&amp;1</code> 读作“<strong>2 流向 1</strong>”，即<strong>标准错误输出（2）重定向到标准输出（1）</strong> → 选 <strong>C</strong>。",
                "第（2）题：<code>1&gt;&amp;2</code> 读作“<strong>1 流向 2</strong>”，即<strong>标准输出（1）重定向到标准错误输出（2）</strong> → 选 <strong>D</strong>。",
                "第（3）题：题干关键词是“<strong>追加</strong>”，双大于号 <code>&gt;&gt;</code> 才追加，单大于号 <code>&gt;</code> 会覆盖原文件，<code>|</code> 右侧必须接命令不能接文件名 → 选 <strong>C</strong>。",
            ],
            "【易错核验】特别留意选项里的偷换文字：不存在“标准错误输入”这种东西！0 是输入、1 是输出、2 是错误输出。",
            tag="华农真题三连",
        ),
        example(
            "例题 2：管道与重定向组合实战（综合应用大题真题原型）",
            r"""<p>写出两条标准 Linux 命令：① 把 <code>/etc/passwd</code> 中包含 <code>root</code> 的行<strong>追加</strong>到 <code>/tmp/c.txt</code>；② 统计 <code>/dev</code> 目录下有多少个 <strong>socket 文件</strong>。</p>""",
            "拆解每一步的输入输出流向：先筛选再重定向，或先列出再经过两级管道筛选并计数。",
            [
                "第 ① 条：用 <code>grep \"root\" /etc/passwd</code> 筛出包含 <code>root</code> 的行，再通过追加重定向 <code>&gt;&gt;</code> 写入 <code>/tmp/c.txt</code>："
                + code_block(r'grep "root" /etc/passwd >> /tmp/c.txt'),
                "第 ② 条：分三步搭管道传送带——第一步 <code>ls -l /dev</code> 以长格式列出全部文件（每行第 1 个字符即文件类型）；第二步经管道交给 <code>grep \"^s\"</code> 只保留行首为 <code>s</code>（socket 类型）的行；第三步经管道交给 <code>wc -l</code> 统计行数："
                + code_block(r'ls -l /dev | grep "^s" | wc -l'),
            ],
            "【变式举一反三】如果把题目改成“统计 <code>/etc</code> 目录下有多少个子目录（含隐藏）”？把 <code>ls -l</code> 换成 <code>ls -al /etc</code>，把 <code>\"^s\"</code> 换成 <code>\"^d\"</code> 即可！",
            tag="大题实战",
        ),
        warn(
            "重定向与管道四大高频避坑",
            [
                "<strong>坑 1：把 <code>&gt;</code> 和 <code>&gt;&gt;</code> 写混</strong>。题目只要出现“追加”二字，必须写 <strong><code>&gt;&gt;</code></strong>！手滑写成 <code>&gt;</code> 不仅扣分，实战中还会瞬间清空重要日志文件。",
                "<strong>坑 2：漏写 <code>&amp;</code> 符号</strong>。<code>2&gt;1</code> 不是重定向到标准输出，而是把报错写进一个名叫 <strong><code>1</code> 的普通文件</strong>！必须写 <code>2&gt;&amp;1</code>，<code>&amp;</code> 告诉 Shell 后面的 1 是文件描述符编号而不是文件名。",
                "<strong>坑 3：管道 <code>|</code> 右边写文件名</strong>。<code>ls | tmp</code> 是严重语法错误！管道右侧必须是<strong>可执行命令</strong>，输出到文件必须用 <code>&gt;</code> 或 <code>&gt;&gt;</code>。",
                "<strong>坑 4：<code>2&gt;&amp;1</code> 顺序放反</strong>。合并标准输出和错误输出到同一文件，必须写成 <code>命令 &gt; file 2&gt;&amp;1</code>（或 Bash 简写 <code>&amp;&gt; file</code>），绝不能写成 <code>2&gt;&amp;1 &gt; file</code>。",
            ],
        ),
        tip(
            "名师速记口诀",
            "<strong>“0 键盘、1 屏幕、2 报错；单 <code>&gt;</code> 盖、双 <code>&gt;&gt;</code> 追；箭头从左指向右，<code>2&gt;&amp;1</code> 放末尾；管道两边都是命，黑洞 <code>/dev/null</code> 吞一切！”</strong>",
        ),
    ),
    section(
        "lnx-ch2-s2-2",
        "2. more 与 less 的区别",
        "★ 选择题高频陷阱",
        intuition(
            "“把整本 5000 页字典搬上桌（more）” vs “需要哪页翻哪页的电子书（less）”",
            [
                "当你用 <code>cat</code> 去查看一个 2GB 的服务器日志文件时，屏幕会像瀑布一样疯狂滚屏几分钟，根本看不清开头！于是 Linux 提供了两位分页阅读助手：老牌的 <strong><code>more</code></strong> 和后起之秀 <strong><code>less</code></strong>（英文里还藏着程序员的冷幽默：“<em>less is more</em>”，功能反而比 more 更强！）。",
                "为什么华农<strong>三套期末真题全部不约而同考了 <code>more</code> 和 <code>less</code> 的区别</strong>？因为它们底层的内存加载策略完全不同：<code>more</code> 就像一个老实人，拿到一本 5000 页的厚书，非要先把整本书一页不落地搬进内存里才让你看第一页，大文件一打开就卡顿；而 <code>less</code> 极其聪明，采用<strong>按需懒加载</strong>，屏幕只显示 30 行它就只从硬盘读这 30 行附近的数据，哪怕面对 10GB 的日志也能<strong>毫秒级瞬间打开</strong>，而且上下左右随便翻！",
            ],
        ),
        diagram(
            "more 与 less 底层内存加载机制对比图",
            r"""
  [磁盘上的超大日志文件: 2 GB]
         │
         ├──▶ more 命令：[ 一次性将整个 2 GB 文档全部读入内存 ] ──▶ 才开始显示第 1 页
         │                ❌ 启动打开慢   ❌ 传统标准中仅支持向下翻页
         │
         └──▶ less 命令：[ 仅按需读取当前屏幕可见的几 KB 数据块 ] ──▶ 瞬间显示第 1 页！
                          ✅ 打开大文件极快  ✅ 上下自由翻页 + /? 双向搜索
            """,
            "真题 100% 盯着这个反直觉的英文名设坑：别以为 <code>more</code> 名字大就更强更快，<strong>恰恰相反，<code>less</code> 才是“更少内存占用、更快打开大文件、更多上下浏览功能”的王者！</strong>",
        ),
        principle(
            "more 与 less 核心对比及交互快捷键表",
            table(
                ["对比维度", "<code>more</code>", "<code>less</code>"],
                [
                    ["<strong>分页查看功能</strong>", "支持分页查看", "支持分页查看"],
                    ["<strong>翻页方向</strong>", "课程 PPT 与考纲标准强调：<strong>只能向下（往后）翻页</strong>（注：现代部分版本支持 <code>b</code> 上翻，但考试以教材标准为准！）", "<strong>支持上下自由翻页与任意方向浏览</strong>（<code>PageUp/PageDown</code>、方向键、<code>b</code>/<code>f</code>）"],
                    ["<strong>内存加载机制</strong>", "<strong>一次性把整个文档全部读入内存</strong>", "<strong>按需分块加载</strong>，不会一开始读入整个文件"],
                    ["<strong>打开大文件速度</strong>", "较慢（内存压力大）", "<strong>明显更快</strong>（三套真题高频必考判定句！）"],
                    ["<strong>退出后屏幕表现</strong>", "退出后内容仍残留在终端屏幕上", "默认退出后自动清屏还原原终端界面"],
                    ["<strong>常用共同操作键</strong>", "<code>空格</code> 下一页 · <code>回车</code> 下一行 · <code>q</code> 退出 · <code>-s</code> 合并连续空行", "<code>空格/f</code> 下一页 · <code>b</code> 上一页 · <code>/关键词</code> 向下搜 · <code>?关键词</code> 向上搜 · <code>q</code> 退出"],
                ],
            ),
        ),
        derivation(
            "三套真题的两种对称考法拆解",
            [
                "<strong>考法 A（选正确的一项）</strong>：四个选项把 <code>more</code> 和 <code>less</code> 的特性故意颠倒，唯一正确句必定是：<strong>“打开大型文档时，less 命令的速度要快一点”</strong>。",
                "<strong>考法 B（选错误的一项）</strong>：其余三项都正确（都能分页、<code>less</code> 支持上下浏览、<code>more</code> 一次性读入整个文档），唯一错误句必定是把快慢颠倒的：<strong>“打开大容量文档时，more 命令的速度要快一点”</strong>！",
            ],
        ),
        example(
            "例题：三套真题一网打尽（华农 2017 B 卷第 11 题 + A 卷第 19 题）",
            r"""<p>（1）下面关于 <code>less</code> 和 <code>more</code> 命令说法<strong>正确</strong>的是（&nbsp;&nbsp;&nbsp;&nbsp;）。<br>
            A. <code>more</code> 不能实现分页查看功能<br>
            B. <code>more</code> 提供上下浏览的功能<br>
            C. <code>less</code> 会把整个文档读入到内存中<br>
            D. 打开大型文档时，<code>less</code> 命令的速度要快一点</p>
            <p>（2）下面关于 <code>less</code> 和 <code>more</code> 的说法<strong>错误</strong>的是（&nbsp;&nbsp;&nbsp;&nbsp;）。<br>
            A. <code>less</code> 和 <code>more</code> 都可以实现分页查看功能<br>
            B. 打开大容量文档时，<code>more</code> 命令的速度要快一点<br>
            C. <code>less</code> 提供上下浏览的功能<br>
            D. <code>more</code> 会把整个文档读入到内存中</p>""",
            "抓住“<code>less</code> 按需加载 = 更快 + 能上下翻”这一条黄金法则，1 秒锁定答案。",
            [
                "第（1）题：A 错（两者都能分页）；B 错（教材中 <code>more</code> 只能往下翻，<code>less</code> 才提供上下浏览）；C 错（整篇读入内存的是 <code>more</code>）；D 正确，选 <strong>D</strong>。",
                "第（2）题：A、C、D 全部符合教材结论；B 项将 <code>less</code> 和 <code>more</code> 的打开大文件速度说反了，实际 <code>less</code> 更快！故选 <strong>B</strong>。",
            ],
            "【实战体验】以后你在 Linux 查几百 MB 的 Nginx / MySQL 日志，直接敲 <code>less -N /var/log/messages</code>（<code>-N</code> 显示行号），再按 <code>G</code> 直达末尾、<code>/ERROR</code> 搜索报错，丝滑无比！",
            tag="三套卷必考真题",
        ),
        warn(
            "考场防踩雷提醒",
            [
                "<strong>雷区 1：用日常终端实测经验去反驳教材选项</strong>。部分新版 CentOS 的 <code>more</code> 按 <code>b</code> 确实能回翻，但在华农期末选择题中，严格以课程 PPT 结论为准：<strong>“<code>more</code> 只能往下翻，<code>less</code> 提供上下浏览”</strong>，切勿犹豫！",
                "<strong>雷区 2：看漏题干的“正确”与“错误”</strong>。两套卷的选项几乎一模一样，唯独一题问“正确”、另一题问“错误”，落笔前一定圈出题干关键词！",
            ],
        ),
        tip(
            "名师速记口诀",
            "<strong>“Less is More（少即是多）：<code>less</code> 按需读、开大文件快、上下随便翻；<code>more</code> 一次吞全书、开大文件慢、一路往下看！”</strong>",
        ),
    ),
    section(
        "lnx-ch2-s2-3",
        "3. 文件类型、路径、用户主目录与特殊目录",
        "★ 高频基础",
        intuition(
            "“一切皆文件”的世界观：怎么一眼认出 7 种身份，又如何在树里精准指路？",
            [
                "Linux 最震撼的哲学叫做<strong>“一切皆文件（Everything is a file）”</strong>：不仅你的日记本、照片、C 代码是文件，连文件夹（目录）、快捷方式（链接）、硬盘和键盘（块/字符设备）、甚至两个进程互相聊天用的管道与网络套接字，在 Linux 眼里统统都是文件！那怎么区分谁是谁呢？执行 <code>ls -l</code>，看每行最前面<strong>第 1 个字母</strong>，那就是它的“身份证前缀”！",
                "认清身份后，你还得学会在目录树里<strong>指路</strong>：<strong>绝对路径</strong>就像写快递收件地址——必须从国家总起点<strong>根目录 <code>/</code></strong> 写起（如 <code>/usr/local/bin</code>），不管你人现在在哪儿，照着它走永远不会迷路；<strong>相对路径</strong>就像跟身边朋友指路“往前走两步左转”（不以 <code>/</code> 开头，如 <code>local/bin</code> 或 <code>../etc</code>），必须依赖你<strong>当前所在位置</strong>！",
            ],
        ),
        principle(
            "Linux 7 种文件类型、路径规范与 4 个特殊目录符号",
            p("<strong>一、Linux 的 7 种文件类型（<code>ls -l</code> 输出的第 1 位字符，一个不能多也不能少）：</strong>")
            + table(
                ["第 1 位标识", "文件类型名称", "英文词根", "常见位置与典型例子"],
                [
                    ["<strong><code>-</code></strong>", "普通文件", "regular file", "纯文本（<code>a.txt</code>）、源码（<code>main.c</code>）、二进制程序、压缩包等。"],
                    ["<strong><code>d</code></strong>", "目录文件", "directory", "文件夹，如 <code>/etc</code>、<code>/home</code>（真题直考 <code>d</code> 代表什么！）。"],
                    ["<strong><code>l</code></strong>", "链接文件（符号链接）", "link", "软链接（类似快捷方式），如 <code>/bin/sh -&gt; bash</code>。"],
                    ["<strong><code>b</code></strong>", "块设备文件", "block device", "按数据块随机读写的存储设备，多在 <code>/dev</code>，如硬盘 <code>/dev/sda</code>。"],
                    ["<strong><code>c</code></strong>", "字符设备文件", "character device", "按字节流顺序读写的串行设备，多在 <code>/dev</code>，如键盘、终端 <code>/dev/tty</code>、<code>/dev/null</code>。"],
                    ["<strong><code>p</code></strong>", "管道文件（FIFO）", "pipe", "用于进程间单向数据通信的命名管道文件。"],
                    ["<strong><code>s</code></strong>", "套接字文件（Socket）", "socket", "用于本机进程间网络/双向通信，如 <code>/dev/log</code>（<strong>写命令大题考过统计 <code>/dev</code> 下 socket 文件数量！</strong>）。"],
                ],
            )
            + p("<strong>二、绝对路径、相对路径与四大特殊目录符号：</strong>")
            + table(
                ["符号 / 概念", "含义与规则", "高频实战示例"],
                [
                    ["<strong>正斜线 <code>/</code></strong>", "Linux 路径分隔符（Windows 用反斜线 <code>\\</code>）；位于最开头时代表<strong>根目录</strong>。", "<code>/usr/local/bin</code>"],
                    ["<strong>绝对路径</strong>", "<strong>一定以 <code>/</code> 开头</strong>，从根目录一级一级往下写，任何目录下指向都唯一不变。", "<code>cat /etc/passwd</code>"],
                    ["<strong>相对路径</strong>", "<strong>不以 <code>/</code> 开头</strong>，从当前工作目录（<code>pwd</code>）出发定位目标。", "当前在 <code>/usr</code> 时，<code>cd local/bin</code>"],
                    ["<strong><code>~</code></strong>", "代表<strong>当前登录用户的主目录（Home）</strong>：普通用户为 <code>/home/用户名</code>，root 为 <code>/root</code>。", "<code>cd ~</code> 或直接 <code>cd</code> 立刻回家；<code>date &gt;&gt; ~/d.txt</code>"],
                    ["<strong><code>.</code></strong>", "代表<strong>当前目录自身</strong>（运行当前目录脚本必写 <code>./a.sh</code>）。", "<code>cp /etc/hosts .</code>（复制到当前目录）"],
                    ["<strong><code>..</code></strong>", "代表<strong>上一级目录（父目录）</strong>；根目录 <code>/</code> 的 <code>.</code> 与 <code>..</code> 均指向它自己。", "<code>cd ..</code> 回上一级；<code>cd ../..</code> 连退两级"],
                    ["<strong><code>-</code></strong>", "<code>cd -</code> 可在<strong>最近两次访问的目录</strong>之间一键来回切换（电视遥控器“回看”键）。", "<code>cd -</code>"],
                ],
            ),
        ),
        diagram(
            "绝对路径 vs 相对路径在目录树中的推演图",
            r"""
                            / (根目录)
                 ┌──────────┴──────────┐
                /etc                  /home
                 │                  ┌───┴───┐
               passwd            /alice   /bob
                                    │
                                 /docs  ◀── 假设你当前所在位置 (pwd = /home/alice/docs)
                                    │
                                 note.txt

   从 /home/alice/docs 前往 /etc/passwd 的两种走法：
   ① 绝对路径（直接从树顶下来）： /etc/passwd
   ② 相对路径（先爬 3 级回根）：  ../../../etc/passwd
      (第1个 .. 到 /home/alice → 第2个 .. 到 /home → 第3个 .. 到 / → 再进 etc/passwd)
            """,
            "注意根目录的边界规则：你在 <code>/</code> 下执行 <code>cd ..</code> 仍然停留在 <code>/</code>，因为根没有更上级的目录了。",
        ),
        derivation(
            "Linux 7 种文件类型排雷法则（避开 Swap 文件陷阱）",
            [
                "看到选择题问“以下<strong>不属于</strong> Linux 文件类型的是”，迅速在脑中核对 7 个字母：<strong><code>- d l b c p s</code></strong>（普通、目录、链接、块设备、字符设备、管道、套接字）。",
                "<strong>头号干扰项：<code>Swap 文件</code>！</strong>Swap（交换分区/交换空间）是内存不足时用来临时倒腾内存页的磁盘分区机制，它<strong>不是</strong> Linux 的 7 种标准文件类型之一！",
            ],
        ),
        example(
            "例题：文件类型与特殊目录真题四连（华农三套卷全收录）",
            r"""<p>（1）（2020 B 卷第 2 题）文件类型标识 <code>d</code> 表示的是（&nbsp;&nbsp;&nbsp;&nbsp;）。<br>
            A. 普通文件 &nbsp; B. 设备文件 &nbsp; C. 目录文件 &nbsp; D. 链接文件</p>
            <p>（2）（2020 B 卷第 9 题）<strong>不属于</strong> Linux 系统中的文件类型的是（&nbsp;&nbsp;&nbsp;&nbsp;）。<br>
            A. 链接文件 &nbsp; B. 设备文件 &nbsp; C. 套接字文件 &nbsp; D. Swap 文件</p>
            <p>（3）（2017 B 卷第 9 题）执行（&nbsp;&nbsp;&nbsp;&nbsp;）命令可以回到<strong>上一级目录</strong>。<br>
            A. <code>cd .</code> &nbsp; B. <code>cd ..</code> &nbsp; C. <code>cd ~</code> &nbsp; D. <code>cd /</code></p>
            <p>（4）（A 卷第 3 题 / 2020 B 卷第 17 题）为了回到<strong>个人的 home 目录</strong>，可以执行（&nbsp;&nbsp;&nbsp;&nbsp;）。<br>
            A. <code>cd .</code> &nbsp; B. <code>cd ..</code> &nbsp; C. <code>cd ~</code> &nbsp; D. <code>cd /</code></p>""",
            "锁定核心符号：<code>d</code>=directory、7 类无 Swap、<code>..</code>=上一级、<code>~</code>=个人主目录。",
            [
                "第（1）题：<code>d</code> 是 directory 的首字母，表示目录文件 → 选 <strong>C</strong>。",
                "第（2）题：链接(<code>l</code>)、设备(<code>b/c</code>)、套接字(<code>s</code>)均属于 7 大类型，唯独 <strong>Swap 文件</strong>不属于 → 选 <strong>D</strong>。",
                "第（3）题：<code>.</code> 是当前目录，<code>..</code> 是上一级父目录，<code>~</code> 是主目录，<code>/</code> 是根目录 → 选 <strong>B</strong>。",
                "第（4）题：回个人主目录用 <code>cd ~</code>（或单独敲 <code>cd</code>）→ 选 <strong>C</strong>。",
            ],
            "【大题联动】写命令大题中说“追加到<strong>当前用户主目录下</strong>的 <code>d.txt</code>”，直接优雅地写 <code>~/d.txt</code>，不论当前登录的是 root 还是普通用户都 100% 通用！",
            tag="华农真题四连",
        ),
        warn(
            "路径与文件类型常见小错误",
            [
                "<strong>错误 1：Linux 路径写成反斜线 <code>\\</code></strong>。Windows 用 <code>C:\\tmp\\a.txt</code>，Linux 一律用正斜线 <strong><code>/tmp/a.txt</code></strong>，在手写命令大题中千万别写反斜线！",
                "<strong>错误 2：把 <code>cd..</code> 连在一起写</strong>。Windows CMD 允许 <code>cd..</code> 不加空格，但 Linux Bash 命令和参数之间<strong>必须有空格</strong>，必须写 <strong><code>cd ..</code></strong>！",
                "<strong>错误 3：忽略以点 <code>.</code> 开头的隐藏文件</strong>。Linux 下凡是文件名以 <code>.</code> 开头（如 <code>.bashrc</code>、<code>.swp</code>）默认都是隐藏文件，必须用 <code>ls -a</code> 才能看见。",
            ],
        ),
        tip(
            "名师速记口诀",
            "<strong>“七大文件 <code>- d l b c p s</code>（普、目、链、块、字、管、套），Swap 混入直接踢；一点当前两点爸，波浪 <code>~</code> 回家斜杠 <code>/</code> 根！”</strong>",
        ),
    ),
    section(
        "lnx-ch2-s2-4",
        "4. 大纲要求的 16 个核心命令及高频选项",
        "★ 写命令大题核心",
        intuition(
            "把 16 个命令分成“看路、搬砖、读书”三组：彻底告别死记硬背！",
            [
                "一看到考纲列出 16 个命令，零基础同学容易眼花缭乱。其实韩顺平老师教你把它们按人类日常整理书房的动作分成<strong>三大阵营</strong>，瞬间就顺畅了：",
                "① <strong>看路导航组（5 个）</strong>：清桌面（<code>clear</code>）、说话打印（<code>echo</code>）、看看自己在哪（<code>pwd</code>）、走进房间（<code>cd</code>）、列出抽屉里有啥（<code>ls</code>）；",
                "② <strong>建删搬运组（6 个）</strong>：造新抽屉（<code>mkdir</code>）、拆空抽屉（<code>rmdir</code>）、扔进碎纸机（<code>rm</code>）、新建空白纸（<code>touch</code>）、复印（<code>cp</code>）、搬家或改名（<code>mv</code>）；",
                "③ <strong>读书看报组（5 个）</strong>：整篇摊开（<code>cat</code>）、向下翻页（<code>more</code>）、自由翻页（<code>less</code>）、只看前几行（<code>head</code>）、只看尾巴或盯实时日志（<code>tail</code>）。",
            ],
        ),
        principle(
            "大纲 16 个核心命令全功能与必背选项字典",
            table(
                ["分组", "命令", "英文词根", "必背高频选项与实战用法", "考频"],
                [
                    ["导航", "<code>clear</code> / <code>echo</code>", "clear / echo", "<code>clear</code> 清屏（快捷键 <code>Ctrl+L</code>）；<code>echo [-n] 内容</code> 输出字符串，<strong><code>-n</code> 不换行</strong>（Shell 脚本配 <code>read</code> 常考）。", "★☆☆"],
                    ["导航", "<code>pwd</code> / <code>cd</code>", "print working dir / change dir", "<code>pwd</code> 打印当前绝对路径；<code>cd 路径</code> 切目录（<code>cd ~</code> 回家、<code>cd ..</code> 上一级、<code>cd -</code> 回上一次目录）。", "★★☆"],
                    ["导航", "<code>ls</code>", "list", "<strong><code>-a</code></strong> 含隐藏文件；<strong><code>-l</code></strong> 长格式（权限/属主/大小/时间）；<code>-i</code> 显示 inode 号；<code>-t</code> 按修改时间降序；<strong><code>-S</code>（大写）按文件大小降序</strong>；<code>-d</code> 只显示目录本身；<code>-R</code> 递归。", "<strong>★★★ 必考</strong>"],
                    ["操作", "<code>mkdir</code> / <code>rmdir</code>", "make / remove dir", "<strong><code>mkdir -p a/b/c</code></strong>（<code>-p</code> 自动递归创建不存在的父目录）；<code>rmdir [-p]</code> <strong>只能删空目录</strong>，目录非空会报错。", "★★☆"],
                    ["操作", "<code>rm</code>", "remove", "删除文件或目录：<strong><code>-r</code></strong> 递归删除目录及内部文件；<strong><code>-f</code></strong> 强制删除不询问（<code>rm -rf dir</code> 极其危险，慎用！）；<code>-i</code> 删前交互确认。", "★★☆"],
                    ["操作", "<code>touch</code>", "touch", "若文件不存在则<strong>新建空文件</strong>；若已存在则更新其访问和修改时间戳（<code>-r ref文件</code> 参考另一文件时间）。", "★☆☆"],
                    ["操作", "<code>cp</code>", "copy", "复制文件/目录：<strong><code>-r</code></strong> 递归复制目录；<strong><code>-p</code></strong> 保留权限、属主和修改时间；<strong><code>-a</code></strong> 归档复制（等价 <code>-dpR</code>，保留软硬链接属性）；<code>-f</code> 强制覆盖。", "★★☆"],
                    ["操作", "<code>mv</code>", "move", "<strong>同目录内就是重命名，跨目录就是剪切移动！</strong>如 <code>mv /tmp/c.txt /tmp/c.txt.bak</code>（注意 Linux <strong>没有</strong> <code>rename</code> 基础考纲命令，改名就用 <code>mv</code>！）。", "<strong>★★★ 必考</strong>"],
                    ["查看", "<code>cat</code>", "concatenate", "一次性输出或拼接打印文件内容：<strong><code>-n</code></strong> 对所有行（含空行）编号；<strong><code>-b</code></strong> 仅对非空行编号。", "★★☆"],
                    ["查看", "<code>more</code> / <code>less</code>", "more / less", "分页查看文件（<code>less</code> 按需加载、大文件更快、支持上下翻页；<code>-s</code> 合并连续空行）。", "<strong>★★★ 必考</strong>"],
                    ["查看", "<code>head</code>", "head", "查看文件<strong>前 N 行</strong>（默认 10 行）：<strong><code>head -n 5 文件</code></strong>（简写 <code>head -5 文件</code>）；<code>-c N</code> 按前 N 字节。", "<strong>★★★ 必考</strong>"],
                    ["查看", "<code>tail</code>", "tail", "查看文件<strong>后 N 行</strong>（默认 10 行）：<code>tail -n 5 文件</code>；<strong><code>-f</code> 动态实时追踪文件末尾新增内容</strong>（运维盯线上日志神器！）。", "★★☆"],
                ],
            ),
        ),
        formula(
            "三大高频组合技推导公式（写命令大题直接套！）",
            [
                "<strong>技巧 1：精准截取文件第 <code>m</code> 行到第 <code>n</code> 行</strong>（$m \\le n$）：<br>先取前 <code>n</code> 行，再从末尾切出 $(n - m + 1)$ 行：<br><code>head -n n 文件 | tail -n (n-m+1)</code><br>例如取第 6–10 行：<code>head -n 10 /etc/passwd | tail -n 5</code>。",
                "<strong>技巧 2：挑出某目录下体积（size）最大的那个文件（含 <code>total</code> 避坑！）</strong>：<br>执行 <code>ls -lS /var/log</code> 时，<strong>第 1 行输出是 <code>total 1024</code>（总块数汇总），第 2 行才是真正最大的文件！</strong><br>因此必须切第 2 行：<code>ls -lS /var/log | head -n 2 | tail -n 1 &gt; /tmp/bb.txt</code>！",
                "<strong>技巧 3：文件重命名标准格式</strong>：<br><code>mv 原完整路径 新完整路径</code>（切勿忘记新名字前面的目录路径，否则会把文件顺带移动到当前目录！）。",
            ],
        ),
        example(
            "例题 1：写命令大题高频五连击（华农 A 卷 / 2020 B 卷 / 2017 B 卷精选）",
            r"""<p>根据要求写出标准 Linux 命令（假设文件和目录均已存在）：</p>
            <ol>
            <li>以长格式的形式打印 <code>/tmp</code> 目录下的所有文件，包括隐藏文件。</li>
            <li>把 <code>/tmp/c.txt</code> 重命名为 <code>/tmp/c.txt.bak</code>。</li>
            <li>把 <code>/etc/passwd</code> 的前 5 行追加到 <code>/tmp/a.txt</code> 文件中。</li>
            <li>把 <code>/var/log</code> 目录下 size 最大的文件以长格式输出到 <code>/tmp/bb.txt</code>。</li>
            <li>递归创建多级目录 <code>/tmp/dir1/dir2/dir3</code>，再将 <code>/tmp/dir1</code> 完整复制（含属性）到 <code>/tmp/backup</code>。</li>
            </ol>""",
            "每条命令先拆关键词：① 动词选哪个命令？② 修饰词对应什么选项？③ 输出是覆盖 <code>&gt;</code> 还是追加 <code>&gt;&gt;</code>？",
            [
                "① “长格式”=<code>-l</code>，“所有含隐藏”=<code>-a</code> → <code>ls -al /tmp</code>（<code>ls -la /tmp</code> 等价）。",
                "② “重命名”用 <code>mv</code>，两个路径都要带 <code>/tmp/</code> → <code>mv /tmp/c.txt /tmp/c.txt.bak</code>。",
                "③ “前 5 行”=<code>head -n 5</code>，“追加”=<code>&gt;&gt;</code> → <code>head -n 5 /etc/passwd &gt;&gt; /tmp/a.txt</code>。",
                "④ “长格式 + 按 size 降序”=<code>ls -lS</code>（大写 <code>S</code>！），跳过第 1 行 <code>total</code> 取第 2 行，覆盖输出用 <code>&gt;</code> → <code>ls -lS /var/log | head -n 2 | tail -n 1 &gt; /tmp/bb.txt</code>。",
                "⑤ “递归建多级目录”=<code>mkdir -p</code>，“复制目录且保留属性”=<code>cp -a</code>（或 <code>cp -rp</code>）→"
                + code_block(r"""mkdir -p /tmp/dir1/dir2/dir3
cp -a /tmp/dir1 /tmp/backup"""),
            ],
            "【易错核验】第 4 题千万注意 <code>ls -lS</code> 的 <strong><code>-S</code> 必须大写</strong>！小写 <code>-s</code> 是显示文件占用的磁盘块数（size in blocks）并不排序！另外，如果直接写 <code>head -n 1</code>，写进 <code>bb.txt</code> 的只是 <code>total 512</code>，完美踩坑！",
            tag="华农大题真题",
        ),
        warn(
            "16 个基础命令五大高频易错点",
            [
                "<strong>易错 1：<code>ls -S</code> 大小写写错</strong>。按文件大小排序必须是<strong>大写 <code>-S</code></strong>；按时间排序是小写 <code>-t</code>。",
                "<strong>易错 2：<code>cp</code> 和 <code>rm</code> 操作目录忘记加 <code>-r</code></strong>。默认 <code>cp</code> 与 <code>rm</code> 只对普通文件生效，复制/删除目录必须加 <strong><code>-r</code></strong>。",
                "<strong>易错 3：<code>rmdir</code> 试图删非空目录</strong>。<code>rmdir</code> 极其挑剔，目录里只要多一个隐藏文件就会报错失败；删非空目录只能用 <code>rm -rf</code>。",
                "<strong>易错 4：<code>rm -rf /</code> 核弹风险</strong>。实战中在 <code>rm -rf</code> 路径里千万别多打一个空格（如把 <code>rm -rf /tmp/dir</code> 误打成 <code>rm -rf / tmp/dir</code>），后果不堪设想！",
                "<strong>易错 5：<code>mv</code> 重命名时漏写目标目录路径</strong>。假如你当前在 <code>/root</code>，执行 <code>mv /tmp/c.txt c.txt.bak</code> 会把文件移到 <code>/root/c.txt.bak</code>，而不是留在 <code>/tmp</code>！",
            ],
        ),
        tip(
            "名师速记口诀",
            "<strong>“<code>ls -al</code> 看全长，<code>-lS</code> 排大小别忘掐掉 <code>total</code> 行；<code>mkdir -p</code> 串糖葫芦，<code>mv</code> 改名最拿手；<code>head</code> 砍头 <code>tail</code> 盯尾，<code>-f</code> 追日志不松手！”</strong>",
        ),
    ),
    section(
        "lnx-ch2-s2-5",
        "5. 极低频 / 了解即可的内容",
        "几乎不考",
        intuition(
            "Shell 是你和内核之间的“金牌翻译官”：顺手把终端效率拉满！",
            [
                "我们前面讲过，Linux 内核只懂二进制机器指令和系统调用，听不懂人类输入的英文命令 <code>ls -al</code>。那你在黑框里敲下回车后，是谁听懂了你的话、帮你去找 <code>/bin/ls</code> 程序并叫内核执行？就是 <strong>Shell（壳程序，命令行解释器）</strong>！",
                "你可以把内核想象成藏在深宫里的皇帝，Shell 就是守在殿外的首席翻译官：你说人话（命令），翻译官转达给内核去干活，干完活再把结果翻译成人话打印到屏幕上。而 Linux 里自带的默认翻译官，就是鼎鼎大名的 <strong><code>bash</code>（Bourne-Again Shell）</strong>！",
            ],
        ),
        principle(
            "Shell 概念、终端提示符与高频效率快捷键速查",
            table(
                ["知识点", "核心要点与常用命令", "实战价值与考情"],
                [
                    [
                        "<strong>Shell 种类与默认 Shell</strong>",
                        "常见 Shell 有 <code>bash</code>、<code>sh</code>、<code>ash</code>、<code>tcsh</code>、<code>ksh</code>、<code>zsh</code>。Linux 系统默认使用 <strong><code>bash</code></strong>（多数系统中 <code>/bin/sh</code> 是指向 <code>/bin/bash</code> 的软链接）。<br>查看系统支持的全部 Shell：<code>cat /etc/shells</code>；查看当前 Shell：<code>echo $SHELL</code>。",
                        "几乎不考各类 Shell 的冷门差异；只需知道默认是 <strong>bash</strong>，为第 8 章写 <code>#!/bin/bash</code> 铺路。",
                    ],
                    [
                        "<strong>命令行提示符</strong>",
                        "形如 <code>[root@centos7 ~]#</code> 或 <code>[tom@centos7 ~]$</code>：<br>· <strong><code>#</code></strong> 代表当前是<strong>超级用户 root</strong>（高危权限提醒！）；<br>· <strong><code>$</code></strong> 代表当前是<strong>普通用户</strong>。",
                        "一眼辨别自己是不是 root，避免误删系统文件。",
                    ],
                    [
                        "<strong>Tab 自动补齐与历史记录</strong>",
                        "· 按 <strong><code>Tab</code></strong> 键自动补全命令名或文件路径（连按两次列出所有候选项）；<br>· 上下方向键（或 <code>Ctrl+p</code> / <code>Ctrl+n</code>）翻历史命令；<code>history</code> 查看历史；<code>Ctrl+r</code> 逆向关键词搜索历史命令。",
                        "韩顺平老师最爱强调的“防拼错神器”：敲两三个字母按 Tab 补全，效率翻倍！",
                    ],
                    [
                        "<strong>终端编辑快捷键</strong>",
                        "<code>Ctrl+a</code> 跳行首 · <code>Ctrl+e</code> 跳行尾 · <code>Ctrl+u</code> 删光标前整段 · <code>Ctrl+k</code> 删光标后整段 · <code>Ctrl+l</code> 清屏 · <code>Ctrl+c</code> 终止当前前台命令。",
                        "日常 Linux 开发高频快捷键，了解即可。",
                    ],
                ],
            ),
        ),
        diagram(
            "【30 秒防身拓展】老真题 X Window 图形界面 C/S 架构（仅作历史真题备查）",
            r"""
  [物理硬件：显卡/显示器/键鼠] ◀──▶ [X Server (管硬件绘屏幕)]
                                            ▲
                                            │  X Protocol (跨网络标准通信协议)
                                            ▼
                     ┌──────────────────────┴──────────────────────┐
                     ▼                                             ▼
          [X Client (图形应用程序)]                  [Window Manager (窗口管理器)]
          (负责业务逻辑，发送绘图请求)                (特殊 Client：管边框/移动/缩放/焦点)
            """,
            "注：2017-2018 B 卷曾考过简答题“图解 X Window 组成”（<code>lx-p3-s4</code>），最新考纲已移除。花 30 秒记住 <strong>X Server（管本机硬件绘图）</strong>、<strong>X Client（跑应用发请求）</strong>、<strong>X Protocol（通信协议）</strong>、<strong>Window Manager（管窗口外观）</strong> 即可有备无患！",
        ),
        derivation(
            "为什么很多新手在 <code>[root@host /]#</code> 和 <code>[tom@host ~]$</code> 之间看错提示符含义？",
            [
                "方括号里的格式是 <code>[当前用户名@主机名 当前所在最后一级目录]</code>，方括号外面的最后一个字符才决定权限级别。",
                "若看到 <code>#</code>，说明你手握 <code>UID=0</code> 的 root 至高权限；若看到 <code>$</code>，说明你是普通用户，遇到需要改 <code>/etc</code> 配置或装软件时必须切换 <code>su -</code> 或前缀 <code>sudo</code>。",
            ],
        ),
        example(
            "例题：辨认终端提示符与查看当前 Shell 实战",
            r"""<p>打开一个 Linux 终端，屏幕显示如下命令提示符与两条输出，请解读其中的 4 条关键信息：</p>"""
            + code_block(r"""[alice@scau-lab etc]$ echo $SHELL
/bin/bash
[alice@scau-lab etc]$ pwd
/etc"""),
            "逐段拆解提示符 <code>[用户@主机 目录]权限符</code> 以及环境变量输出。",
            [
                "① 当前登录用户名为 <strong><code>alice</code></strong>，主机名为 <strong><code>scau-lab</code></strong>；",
                "② 末尾符号是 <strong><code>$</code></strong>（不是 <code>#</code>），说明 <code>alice</code> 是<strong>普通用户</strong>，没有直接修改 <code>/etc</code> 下系统配置文件的 root 权限；",
                "③ 提示符里的 <code>etc</code> 与 <code>pwd</code> 输出呼应，说明当前工作目录为 <code>/etc</code>；",
                "④ <code>echo $SHELL</code> 返回 <code>/bin/bash</code>，说明当前使用的命令解释器是 Linux 默认的 <strong>bash</strong>。",
            ],
            "【自测思考】如果此时 <code>alice</code> 敲下 <code>cd ~</code> 回车，提示符里的 <code>etc</code> 会变成什么？答案：变成 <code>~</code>（实际路径 <code>/home/alice</code>）！",
            tag="终端读图实战",
        ),
        warn(
            "新手终端使用两条提醒",
            [
                "<strong>提醒 1：不要把终端提示符 <code>#</code> 和 Shell 注释 <code>#</code> 混为一谈</strong>。命令行最左侧 <code>[root@...]#</code> 是系统打印给你的提示符，抄命令时千万不要把 <code>#</code> 或 <code>$</code> 也抄进命令里！",
                "<strong>提醒 2：不要把复习时间砸在冷门 Shell 对比上</strong>。知道默认 Shell 是 <code>bash</code>、查看用 <code>echo $SHELL</code> 与 <code>/etc/shells</code> 即可，考试重点在后面的权限和 Shell 编程。",
            ],
        ),
        tip(
            "名师速记口诀",
            "<strong>“默认翻译找 <code>bash</code>，<code>#</code> 是老大根用户，<code>$</code> 是普通小平民；命令记不全别硬憋，连敲 <code>Tab</code> 帮大忙！”</strong>",
        ),
    ),
]

# ============================================================================
# 第 4 章（ch=3）：用户、权限、软硬链接与查找（7 节）
# ============================================================================

CH3_SECTIONS = [
    section(
        "lnx-ch3-syl",
        "本章考纲范围与高频焦点",
        "考纲定位",
        callout(
            "考试大纲原话（第 4 讲）",
            [
                "用户类型",
                "<code>/etc/passwd</code> 作用和内容",
                "<code>/etc/shadow</code>、<code>/etc/group</code> 作用",
                "<code>useradd</code>、<code>passwd</code>、<code>usermod</code>、<code>userdel</code>、<code>groupadd</code>、<code>groupdel</code>、<code>chmod</code>、<code>chown</code>、<code>chgrp</code>、<code>ln</code>、<code>tar</code>、<code>gzip</code>、<code>unzip</code>、<code>awk</code>、<code>sed</code>、<code>cut</code>、<code>tr</code>、<code>find</code>、<code>grep</code>",
                "软连接和硬连接的区别和联系",
                "常见正则表达式",
            ],
        ),
        diagram(
            "第 4 章零基础学习地图与知识全景图",
            r"""
            [第 4 章：Linux 最硬核核心——人、权、链、包、文本三剑客]
                                    │
    ┌───────────────┬───────────────┼───────────────┬───────────────┐
    ▼               ▼               ▼               ▼               ▼
 ① 用户与配置    ② 用户组命令    ③ 权限与软硬链接 ④ 打包与压缩    ⑤ 查找与文本处理
 (选择必考)      (大题高频)      (简答+选择+大题) (大题高频)      (大题+压轴脚本)
    │               │               │               │               │
 root/普通/系统  useradd -s/u/d  10位权限/r4w2x1 tar -cvf/-zcvf  find -name/-type
 /etc/passwd(7段) passwd/usermod  umask 反码计算  tar -zxvf -C    grep -i/-v/-n
 /etc/shadow(密) userdel -r      chmod/chown     gzip / unzip    awk/sed/cut/tr
 /etc/group      groupadd/del    硬链 vs 软链 vs cp              正则 ^ 与 $
            """,
            "本章含金量极高！几乎涵盖了期末考试<strong>单选 + 简答（软硬链接三套卷全考！）+ 写命令大题 + 压轴日志统计脚本</strong>的半壁江山！",
        ),
    ),
    section(
        "lnx-ch3-s1",
        "本章考情定位（怎么考）",
        "考情定位",
        table(
            ["考情维度", "华农三套真题规律与复习策略"],
            [
                [
                    "<strong>简答题王牌常客</strong>",
                    "<strong>软链接、硬链接（以及复制）的区别与联系</strong>：三套真题<strong>100% 全部考到</strong>（试卷 1、2、3 简答全有！），务必把 7 大维度背得滚瓜烂熟！",
                ],
                [
                    "<strong>选择题高频必考</strong>",
                    "每套卷占 <strong>3–4 道单选</strong>：① 给出 <code>/etc/passwd</code> 一行记录（如 <code>games:x:12:100:...</code> 或 <code>scau:x:1001:1002:...</code>）判断 UID/GID/用户类型/家目录/能否登录；② 权限三组顺序与 <code>chmod</code> 数字/符号换算；③ 系统/特殊用户不能登录。",
                ],
                [
                    "<strong>写命令大题必考</strong>",
                    "<code>useradd -s /bin/sh usertest</code>、<code>chmod 754</code>、<code>chown mail:games</code>、<code>ln -s</code>、<code>tar -cvf</code> / <code>tar -zcvf</code>、<code>find</code>、<code>grep</code>，以及第 10 章压轴题的 <code>awk -F'#'</code> 日志聚合！",
                ],
                [
                    "<strong>极低频减负区</strong>",
                    "正则表达式考频极低，只需牢记<strong>行首 <code>^</code></strong>（如 <code>grep \"^s\"</code>）与<strong>行尾 <code>$</code></strong> 锚定，其余了解即可。",
                ],
            ],
        ),
        tip(
            "本章必拿分清单",
            "锁死四块金牌阵地：① <code>/etc/passwd</code> 第 1–7 字段顺序；② <code>chmod</code> 数字与符号计算；③ <strong>软链接 vs 硬链接 vs 复制 7 维表</strong>；④ <code>useradd / chown / tar / find / grep / awk</code> 精准拼写！",
        ),
    ),
    section(
        "lnx-ch3-s2-1",
        "1. 用户类型与核心配置文件",
        "★ 选择题必考",
        intuition(
            "“公开花名册（/etc/passwd）+ 锁在保险柜里的密码本（/etc/shadow）”",
            [
                "Linux 天生是多用户系统，好比一栋大型写字楼，里面住着三类人：<strong>超级管理员 <code>root</code>（大楼老板，<code>UID = 0</code>）</strong>，拥有万能总钥匙，系统生杀大权一手掌握；<strong>普通用户（租户员工，<code>UID &ge; 1000</code>）</strong>，每人只能在自己工位和授权区活动，彼此私有文件严格隔离；<strong>系统用户 / 特殊用户（保安、保洁、后台服务，<code>UID 1–999</code>）</strong>，比如 <code>games</code>、<code>ftp</code>、<code>nginx</code>，它们只是为了给后台程序分配独立低权限身份而存在的“工具人”，<strong>默认不许登录系统敲命令</strong>（登录 Shell 是 <code>/sbin/nologin</code>）！",
                "那用户信息存在哪儿？早期 UNIX 把账号和加密密码全放在 <code>/etc/passwd</code> 里，后来发现不行——很多普通程序都需要读 <code>/etc/passwd</code> 来把 UID 翻译成用户名，如果把加密密码也放在人人可读的文件里，黑客拿走就能离线暴力破解！于是现代 Linux 把它一拆为二：<strong><code>/etc/passwd</code> 变成公开花名册</strong>，第 2 栏只写个占位符 <code>x</code>；真正的加密密码则转移进<strong>只有 <code>root</code> 能偷看的保险柜 <code>/etc/shadow</code></strong>！",
            ],
        ),
        diagram(
            "/etc/passwd 七大字段精密解剖图（用冒号 : 分隔，选择题高频必考！）",
            r"""
   记录示例： games  :  x  :  12  :  100  :  games  :  /usr/games  :  /sbin/nologin
               ①       ②      ③      ④       ⑤           ⑥                ⑦
               │       │      │      │       │           │                │
               │       │      │      │       │           │                └─ 第7字段：登录 Shell
               │       │      │      │       │           │                   (/bin/bash 可登录; /sbin/nologin 禁登录)
               │       │      │      │       │           └─ 第6字段：用户主目录 (Home Directory)
               │       │      │      │       └─ 第5字段：用户注释 / 描述信息
               │       │      │      └─ 第4字段：主用户组 ID (GID)  ← ★ 切勿与第3字段 UID 弄反！
               │       │      └─ 第3字段：用户 ID (UID)  ← ★ 0=root, 1~999=系统/特殊用户, ≥1000=普通用户
               │       └─ 第2字段：密码占位符 x (绝非真实密码！真实密文在 /etc/shadow)
               └─ 第1字段：登录用户名
            """,
            "华农三套卷里<strong>全部考了这道看字段判正误的题</strong>！一眼瞄准<strong>第 3 位 = UID</strong>、<strong>第 4 位 = GID</strong>、<strong>第 6 位 = 家目录</strong>、<strong>第 7 位 = 登录 Shell</strong>！",
        ),
        principle(
            "三类用户划分 & 三大账号配置文件对照表",
            table(
                ["用户类型", "UID 范围（CentOS 7 标准）", "能否登录 Shell", "核心权限特征"],
                [
                    ["<strong>超级用户（<code>root</code>）</strong>", "<strong><code>UID = 0</code></strong>", "可以登录", "拥有系统完全控制权，不受普通文件权限限制（<strong>不是 Windows 的 administrator！</strong>）。"],
                    ["<strong>系统用户 / 特殊用户</strong>", "<strong><code>1 ～ 999</code></strong>（1000 以内）", "<strong>默认不能登录</strong><br>（<code>/sbin/nologin</code>）", "供系统服务进程（如 <code>games</code>、<code>apache</code>、<code>mail</code>）运行使用，降低安全风险。"],
                    ["<strong>普通用户</strong>", "<strong><code>&ge; 1000</code></strong>（从 1000 起递增）", "可以登录<br>（如 <code>/bin/bash</code>）", "权限受限，默认家目录在 <code>/home/用户名</code>，普通用户间私有资源相互隔离。"],
                ],
            )
            + table(
                ["配置文件路径", "文件权限特性", "存放内容与核心作用"],
                [
                    ["<strong><code>/etc/passwd</code></strong>", "所有用户可读（<code>644</code>）", "保存用户基本信息（7 个字段），<strong>不保存真实加密密码</strong>（第 2 字段仅以 <code>x</code> 占位）。"],
                    ["<strong><code>/etc/shadow</code></strong>", "<strong>仅 <code>root</code> 可读</strong>（影子密码文件）", "按行与 <code>/etc/passwd</code> 一一对应，保存<strong>真正的单向加密密码</strong>、密码过期天数与锁定策略。"],
                    ["<strong><code>/etc/group</code></strong>", "所有用户可读（<code>644</code>）", "保存用户组信息，共 4 个字段：<code>组名:组密码占位符x:GID:附属组成员列表</code>。"],
                ],
            ),
        ),
        derivation(
            "遇到 <code>/etc/passwd</code> 读图题的“四秒排查流水线”",
            [
                "<strong>数冒号定位第 3、4 段</strong>：先圈出第 3 字段（UID）和第 4 字段（GID）——出题人最爱故意把第 4 字段的 GID 冒充成“该用户的用户 ID”！",
                "<strong>看第 3 段数值定身份</strong>：<code>0</code> = root；<code>1~999</code> = 系统/特殊用户；<code>&ge; 1000</code> = 普通用户。",
                "<strong>看第 6 段定家目录</strong>：不要盲猜“一定在 <code>/home/用户名</code>”！以第 6 字段实际写的路径为准（例如 <code>/usr/scau</code> 或 <code>/usr/games</code>）。",
                "<strong>看第 7 段定能否登录</strong>：如果是 <code>/bin/bash</code> 或 <code>/bin/sh</code> 则可登录；如果是 <code>/sbin/nologin</code> 或 <code>/bin/false</code> 则<strong>不能登录 Shell</strong>。",
            ],
        ),
        example(
            "例题 1：/etc/passwd 字段判读双真题（华农三套卷全覆盖！）",
            r"""<p>（1）（A 卷第 6 题 / 2020 B 卷第 6 题）假设执行 <code>cat /etc/passwd</code> 命令后，发现以下记录信息：<code>games:x:12:100:games:/usr/games:/sbin/nologin</code>，下列说法<strong>错误</strong>的是（&nbsp;&nbsp;&nbsp;&nbsp;）。<br>
            A. 该用户的用户 ID 为 100 &nbsp; B. 该用户的 home 目录为 <code>/usr/games</code> &nbsp; C. 该用户是一个特殊用户 &nbsp; D. 该用户不能登录 shell</p>
            <p>（2）（2017 B 卷第 15 题）发现记录：<code>scau:x:1001:1002:scau:/usr/scau:/bin/bash</code>，下列说法<strong>正确</strong>的是（&nbsp;&nbsp;&nbsp;&nbsp;）。<br>
            A. 该用户的用户 ID 为 1001 &nbsp; B. 该用户的 home 目录为 <code>/home/scau</code> &nbsp; C. 该用户是一个特殊用户 &nbsp; D. 该用户不能登录 shell</p>""",
            "严格按“①名:②x:③UID:④GID:⑤描述:⑥家目录:⑦Shell”对号入座，绝不凭印象瞎蒙！",
            [
                "第（1）题拆解 <code>games:x:12:100:games:/usr/games:/sbin/nologin</code>：③ UID=<code>12</code>（&lt;1000，是特殊用户，C 对），④ GID=<code>100</code>（所以说“用户 ID 为 100”错，A 错！），⑥ 家目录=<code>/usr/games</code>（B 对），⑦ Shell=<code>/sbin/nologin</code>（不能登录，D 对）。选 <strong>A</strong>。",
                "第（2）题拆解 <code>scau:x:1001:1002:scau:/usr/scau:/bin/bash</code>：③ UID=<code>1001</code>（&ge;1000 普通用户，A 对、C 错），⑥ 家目录=<code>/usr/scau</code>（不是 <code>/home/scau</code>，B 错），⑦ Shell=<code>/bin/bash</code>（可以登录，D 错）。选 <strong>A</strong>。",
            ],
            "【延伸验证】华农 2020 B 卷第 5 题还考过“下列说法不正确的是？”→ 错误项为“特殊用户的账号也可以登录”（因为默认 <code>/sbin/nologin</code> 禁止登录）；A 卷第 20 题考“拥有完全控制权的系统默认用户是？”→ 选 <strong><code>root</code></strong>（别选 administrator）。",
            tag="三套卷高频真题",
        ),
        warn(
            "用户与配置文件三大考场陷阱",
            [
                "<strong>陷阱 1：把第 3 字段 UID 和第 4 字段 GID 搞反</strong>。记住顺序：<strong>先个人（UID），再集体（GID）</strong>！",
                "<strong>陷阱 2：认为 <code>/etc/passwd</code> 保存真实密码</strong>。虽然它名字叫 passwd，但它只存占位符 <code>x</code>，真密码在 <code>/etc/shadow</code>！",
                "<strong>陷阱 3：盲猜普通用户家目录一定是 <code>/home/xxx</code></strong>。默认确实在 <code>/home/xxx</code>，但管理员可以用 <code>useradd -d</code> 改到其他路径（如 <code>/usr/scau</code>），一定要看第 6 字段！",
            ],
        ),
        tip(
            "名师速记口诀",
            "<strong>“名、密、U、G、描、家、壳（7 字段顺序）；0 是 root 千起普，中间系统禁登录；真密藏在 <code>shadow</code> 柜，组表记在 <code>group</code> 簿！”</strong>",
        ),
    ),
    section(
        "lnx-ch3-s2-2",
        "2. 用户与用户组管理命令",
        "★ useradd 高频",
        intuition(
            "公司 HR 办入职、改岗位、办离职：一套命令管完用户全生命周期",
            [
                "假设你是公司 IT 管理员（<code>root</code>），今天新入职了一位员工 <code>usertest</code>，你要干哪几件事？",
                "① 如果他属于新部门，先建部门（<code>groupadd</code>）；② 给他建工号、分配办公桌（主目录 <code>-d</code>）、指定他能进哪个系统（登录 Shell <code>-s</code>）、分进主部门（<code>-g</code>）和兼职项目组（<code>-G</code>）——这就是 <strong><code>useradd</code></strong>！创建时系统还会偷偷把 <code>/etc/skel</code> 模板目录里的默认配置拷一份到他家目录；③ 给他设门禁密码（<strong><code>passwd</code></strong>），否则账号被锁根本登不进；④ 以后调岗改属性用 <strong><code>usermod</code></strong>；⑤ 离职注销工号用 <strong><code>userdel -r</code></strong>（连工位抽屉一起清理干净）！",
            ],
        ),
        principle(
            "用户与用户组 6 大管理命令全解（均需 root 权限）",
            table(
                ["命令", "作用", "核心必背选项与高频写法"],
                [
                    [
                        "<strong><code>useradd</code></strong><br>（大题高频！）",
                        "新增用户账号",
                        "<code>useradd [选项] 用户名</code><br>· <strong><code>-s shell</code></strong>：指定登录 Shell（如 <code>-s /bin/sh</code> 或 <code>-s /sbin/nologin</code>）；<br>· <strong><code>-u UID</code></strong>：手动指定 UID（默认当前最大 UID+1）；<br>· <strong><code>-d 目录</code></strong>：指定用户主目录（默认 <code>/home/用户名</code>）；<br>· <strong><code>-g 主组名</code></strong>：指定<strong>基本组（主组）</strong>；<br>· <strong><code>-G 组列表</code></strong>：指定<strong>附属组（附加组）</strong>（多个用逗号隔开）。",
                    ],
                    [
                        "<strong><code>passwd</code></strong>",
                        "设置或修改用户密码",
                        "· <code>passwd 用户名</code>（root 可改任何人，普通用户直接敲 <code>passwd</code> 只能改自己）；<br>· <strong>非交互批量设密码</strong>（脚本常用）：<code>echo \"123456\" | passwd --stdin usertest</code>；<br>· <code>passwd -l/-u 用户名</code>：锁定/解锁账号。",
                    ],
                    [
                        "<strong><code>usermod</code></strong>",
                        "修改已有用户属性",
                        "选项 <code>-s</code>、<code>-u</code>、<code>-d</code>、<code>-g</code>、<code>-G</code> 与 <code>useradd</code> 一致！<br>· 特别技巧：给用户<strong>追加</strong>新附属组而不覆盖旧附属组时，应合用 <strong><code>usermod -aG 组名 用户名</code></strong>；修改主目录同时搬家加 <code>-m -d 新目录</code>。",
                    ],
                    [
                        "<strong><code>userdel</code></strong>",
                        "删除用户账号",
                        "· <code>userdel 用户名</code>：仅删账号记录，<strong>残留 <code>/home/用户名</code> 家目录与邮箱</strong>；<br>· <strong><code>userdel -r 用户名</code></strong>：连同家目录、邮箱与相关文件<strong>彻底删除</strong>！",
                    ],
                    [
                        "<strong><code>groupadd</code></strong>",
                        "新建用户组",
                        "<code>groupadd [-g GID] 组名</code>（<code>-g</code> 手动指定组编号，如 <code>groupadd -g 2000 dev</code>）。",
                    ],
                    [
                        "<strong><code>groupdel</code></strong>",
                        "删除用户组",
                        "<code>groupdel 组名</code>（<strong>前提：该组不能是任何现存用户的主组</strong>，否则必须先删人或改主组）。",
                    ],
                ],
            ),
        ),
        diagram(
            "useradd 创建用户时底层同时触发的 4 件幕后操作",
            r"""
   root 执行: useradd -s /bin/sh -u 1050 -g dev usertest
                          │
      ┌───────────────────┼───────────────────┬───────────────────┐
      ▼                   ▼                   ▼                   ▼
  ① /etc/passwd       ② /etc/shadow       ③ /etc/group        ④ /home/usertest
  追加 1 条 7 字段     追加密码占位记录     登记所属组信息       拷贝 /etc/skel 模板
  (UID=1050,/bin/sh)   (初始未设密锁定)     (主组 dev)          生成专属家目录
            """,
            "理解了这 4 步联动，就瞬间明白为什么删除用户如果不加 <code>-r</code>，第 ④ 步建好的 <code>/home/usertest</code> 会变成无主孤儿目录留在硬盘里！",
        ),
        derivation(
            "主组（<code>-g</code>）与附属组（<code>-G</code>）如何区分？",
            [
                "<strong>主组（基本组，<code>-g</code> 小写）</strong>：每个用户<strong>有且仅有 1 个</strong>主组，记录在 <code>/etc/passwd</code> 的第 4 字段（GID）；该用户新建文件时，文件默认所属组就是他的主组。",
                "<strong>附属组（附加组，<code>-G</code> 大写）</strong>：一个用户可以同时加入 <strong>0 个或多个</strong>附属组，记录在 <code>/etc/group</code> 第 4 字段的成员名单里，用于跨部门共享目录权限。",
                "<strong>速记技巧</strong>：小写 <code>-g</code> 像“直系亲妈（主组，唯一）”，大写 <code>-G</code> 像“各种兴趣社团（附属组，可多个）”！",
            ],
        ),
        example(
            "例题：useradd 写命令真题演练（华农 2017 B 卷 & 2020 B 卷原题）",
            r"""<p>请按要求写出完整 Linux 命令：</p>
            <ol>
            <li>（真题原题）创建一个名为 <code>usertest</code> 的用户，同时指定其登录 shell 为 <code>/bin/sh</code>。</li>
            <li>（综合拓展）先创建一个 GID 为 <code>2026</code> 的组 <code>scau</code>；再创建用户 <code>tom</code>，指定 UID 为 <code>1200</code>、主目录为 <code>/opt/tom</code>、主组为 <code>scau</code>、Shell 为 <code>/bin/bash</code>；最后彻底删除 <code>tom</code> 及其家目录。</li>
            </ol>""",
            "注意命令语法顺序：<code>useradd [所有选项] 用户名</code>，用户名永远放在最后面！",
            [
                "第 1 题：指定登录 Shell 用 <code>-s</code>，用户名 <code>usertest</code> 放末尾："
                + code_block(r"useradd -s /bin/sh usertest"),
                "第 2 题分三步执行，分别检验 <code>groupadd -g</code>、<code>useradd -u/-d/-g/-s</code> 与 <code>userdel -r</code>："
                + code_block(r"""groupadd -g 2026 scau
useradd -u 1200 -d /opt/tom -g scau -s /bin/bash tom
userdel -r tom"""),
            ],
            "【核验方式】执行完第 1 题后，可用 <code>id usertest</code> 或 <code>grep usertest /etc/passwd</code> 验证第 7 字段是否为 <code>/bin/sh</code>。",
            tag="华农大题真题",
        ),
        warn(
            "用户管理命令三大高频扣分坑",
            [
                "<strong>坑 1：把选项和用户名写反位置</strong>。规范写法是 <code>useradd -s /bin/sh usertest</code>（用户名在最后），不要写成 <code>useradd usertest /bin/sh</code>。",
                "<strong>坑 2：<code>userdel</code> 忘加 <code>-r</code></strong>。若删完用户后没加 <code>-r</code>，再次用同名 <code>useradd</code> 重建时系统会警告家目录已存在！",
                "<strong>坑 3：用 <code>usermod -G</code> 直接覆写掉原有附属组</strong>。给老用户新加一个附属组时，必须带 <code>-a</code>（append）写成 <code>usermod -aG 新组 用户名</code>，否则他之前加入的其他附属组会被全部踢掉！",
            ],
        ),
        tip(
            "名师速记口诀",
            "<strong>“加人 <code>useradd</code> 五件套：<code>-s</code> 壳、<code>-u</code> 号、<code>-d</code> 家门、小 <code>-g</code> 主组、大 <code>-G</code> 副；改人 <code>usermod</code> 选项同，删人连家带 <code>-r</code> 走！”</strong>",
        ),
    ),
    section(
        "lnx-ch3-s2-3",
        "3. 文件权限、所属关系与链接",
        "★ 简答 + 写命令核心",
        intuition(
            "两个颠覆零基础认知的底层真相：① 删文件看的是谁的权限？② 硬链接 vs 软链接的房子比喻！",
            [
                "<strong>真相一（删文件权限直觉）：</strong>鸟哥讲权限时有一个让 90% 新手拍案叫绝的例子——假设房间（目录 <code>/tmp/box</code>）里有一张写着你秘密的纸条（文件 <code>a.txt</code>），哪怕这张纸条对你设为 <code>r--</code> 只读（没有 <code>w</code> 写权限），只要你对<strong>房间（目录）</strong>拥有 <strong><code>w</code>（修改目录清单）+ <code>x</code>（进入房间）</strong>权限，你照样能把这张纸条扔出房间彻底删除！反之，哪怕纸条对你开放了 <code>rwx</code>，如果房间对你没有 <code>w</code> 权限，你只能改纸上的字，却<strong>删不掉</strong>这张纸！一句话：<strong>文件权限管内容，目录权限管目录内文件名的增删改查！</strong>",
                "<strong>真相二（软硬链接直觉）：</strong>在 Linux 磁盘里，每个真实文件都由两部分构成——<strong>文件名（贴在门上的门牌）</strong>和<strong>inode 索引节点（真正记录文件位置与属性的房产证编号）</strong>。① <strong>硬链接（<code>ln</code>）</strong>就像是给<strong>同一栋房子开了两扇门</strong>，两扇门共用同一张房产证（同一个 inode），拆掉一扇门（删原文件名），从另一扇门进去东西完好无损，只有把所有门全拆光，房子才会被拆除；② <strong>软链接（<code>ln -s</code>）</strong>就像是贴在墙上的一张<strong>便利贴快捷方式</strong>，有自己独立的微小 inode，上面只写着“去 <code>/home/d.txt</code> 找原文件”，一旦原文件被删掉或搬家，便利贴立刻变成打不开的死链；③ <strong>复制（<code>cp</code>）</strong>则是掏钱在旁边<strong>盖了一栋一模一样的新房子</strong>，占双倍地皮、双份房产证，两边装修互不干扰！",
            ],
        ),
        diagram(
            "图 A：ls -l 十位权限字符精密解剖图",
            r"""
   例： -  rwx  r-x  r--   1   mail   games   2048  May 10 09:00  a.txt
        │  └┬┘  └┬┘  └┬┘   │    │       │
        │   │    │    │    │    │       └─ 所属组 (Group: games)
        │   │    │    │    │    └─ 所有者 / 拥有者 (Owner: mail)
        │   │    │    │    └─ 硬链接计数 (Link count)
        │   │    │    └─ 第3组 o (Other 其他人): r-- = 4+0+0 = 4
        │   │    └────── 第2组 g (Group 同组人): r-x = 4+0+1 = 5  ← 真题直考第2组代表谁！
        │   └─────────── 第1组 u (User  拥有者): rwx = 4+2+1 = 7
        └─────────────── 第1位: 文件类型 (- 普通, d 目录, l 软链, s 套接字...)

   合体八进制权限值：754！
            """,
            "注意权限分组顺序铁律：从左到右永远是 <strong><code>u</code>（所有者） → <code>g</code>（同组用户） → <code>o</code>（其他人）</strong>！",
        ),
        diagram(
            "图 B：硬链接 vs 软链接 vs 复制的 inode 底层指针原理图",
            r"""
  【硬链接: ln src hard】          【软链接: ln -s src soft】        【复制: cp src copy】
   文件名        inode 数据块        文件名      inode      数据块     文件名       inode 数据块
   src  ─────┐                      src ──────▶ [1001] ──▶ [真实数据]  src  ─────▶ [1001] ──▶ [数据份1]
             ├──▶ [1001] ──▶ [数据]                ▲
   hard ─────┘   (链接数=2)         soft ────▶ [2088]                 copy ─────▶ [3099] ──▶ [数据份2]
   ★ 共用同一 inode，删 src 仍可读    (独立 inode，内含路径字符串 "src")  ★ 独立 inode，占 2 份空间
                                     ★ 删 src 后 soft 指向失效变死链！
            """,
            "简答题背“软硬链接区别”根本不用死记硬背：脑中浮现这张指针图，7 条区别自动一条条蹦出来！",
        ),
        principle(
            "文件/目录权限含义、管理命令 & 软硬链接 7 维全对比",
            p("<strong>一、<code>r / w / x</code> 对普通文件与目录的不同含义：</strong>")
            + table(
                ["权限位", "八进制权值", "对普通文件（<code>-</code>）的作用", "对目录（<code>d</code>）的作用（极易考错！）"],
                [
                    ["<strong><code>r</code></strong>（读）", "<strong><code>4</code></strong>", "读取文件内容（<code>cat</code>、<code>head</code>、<code>less</code>）", "列出目录里的文件名列表（<code>ls</code>）"],
                    ["<strong><code>w</code></strong>（写）", "<strong><code>2</code></strong>", "修改文件内容（注意：<strong>不能</strong>直接决定能否删除该文件！）", "<strong>在目录内新建、重命名、删除文件或子目录</strong>（需配合 <code>x</code>）"],
                    ["<strong><code>x</code></strong>（执行）", "<strong><code>1</code></strong>", "将文件当作程序或脚本运行（<code>./run.sh</code>）", "<strong>进入（穿越）该目录（<code>cd</code>）及访问内部文件元数据</strong>"],
                    ["<code>-</code>（无）", "<code>0</code>", "无对应权限", "无对应权限"],
                ],
            )
            + p("<strong>二、权限与归属修改三剑客：</strong>")
            + ul(
                [
                    "<strong><code>chmod [-R] 模式 路径</code></strong>（<code>-R</code> 递归修改目录及所有子项）：① <strong>数字法</strong>：<code>chmod 754 /tmp/a.txt</code>；② <strong>符号法</strong>：<code>[ugoa][+-=][rwx]</code>（<code>a</code>=all 所有人，<code>+</code> 增加，<code>-</code> 撤销，<code>=</code> 唯一设定覆盖，逗号连接不加空格，如 <code>chmod u+x,g+r,o-x a.txt</code> 或 <code>chmod u=rwx,g=rx,o=r a.txt</code>）。",
                    "<strong><code>chown [-R] 用户名[:组名] 路径</code></strong>：改变文件/目录拥有者，带冒号可同时改所属组（如 <code>chown mail:games /tmp/b.txt</code>，也可只改组 <code>chown :games b.txt</code>）。",
                    "<strong><code>chgrp [-R] 组名 路径</code></strong>：单独改变文件或目录的所属用户组。",
                ]
            )
            + p("<strong>三、硬链接（<code>ln</code>） vs 软链接（<code>ln -s</code>） vs 复制（<code>cp</code>）7 维标准简答表：</strong>")
            + table(
                ["对比维度", "硬链接（<code>ln 源 目标</code>）", "软链接 / 符号链接（<code>ln -s 源 目标</code>）", "复制（<code>cp 源 目标</code>）"],
                [
                    ["<strong>创建命令</strong>", "<code>ln 原文件 链接名</code>", "<code>ln -s 原路径 链接名</code>", "<code>cp 原路径 副本名</code>"],
                    ["<strong>适用对象</strong>", "<strong>只能用于普通文件</strong>（不能链目录，防目录树死循环）", "<strong>文件和目录均可</strong>", "文件和目录均可"],
                    ["<strong>inode 节点</strong>", "与原文件<strong>共用同一个 inode</strong>", "拥有<strong>独立的 inode</strong>（内容存目标路径）", "拥有<strong>独立的 inode</strong>"],
                    ["<strong>跨文件系统/分区</strong>", "<strong>不可以</strong>（必须同一文件系统内）", "<strong>可以</strong>跨不同文件系统/分区", "可以"],
                    ["<strong>原文件链接数</strong>", "<strong>会增加</strong>（每增一条硬链 +1）", "<strong>不改变</strong>原文件链接数", "不改变"],
                    ["<strong>删除原文件后</strong>", "<strong>硬链接依然有效</strong>（删光所有硬链才释放数据块）", "<strong>软链接立即失效</strong>（悬空死链）", "副本完全独立不受影响"],
                    ["<strong>内容修改与磁盘空间</strong>", "改任一方<strong>同步变化</strong>；磁盘只占 1 份数据空间", "通过软链改即改原文件；只占极小路径空间；<strong>建议用绝对路径</strong>防移动失效", "修改<strong>互不影响</strong>；磁盘<strong>多占 1 份完整数据空间</strong>"],
                ],
            ),
        ),
        formula(
            "权限八进制换算公式 & umask 默认权限反码推算（鸟哥经典硬核推演）",
            [
                "<strong>1. 单组权限八进制值计算公式</strong>：<br>$$P = 4 \\cdot r + 2 \\cdot w + 1 \\cdot x, \\quad r,w,x \\in \\{0, 1\\}$$<br>常见速查：<code>7=rwx</code>、<code>6=rw-</code>、<code>5=r-x</code>、<code>4=r--</code>、<code>1=--x</code>、<code>0=---</code>。",
                "<strong>2. <code>umask</code> 权限掩码推算新建文件/目录默认权限</strong>（掩码表示“要拿掉哪些权限”，常见普通用户 <code>umask=0002</code>、root 用户 <code>umask=0022</code>）：<br>"
                "· <strong>新建目录默认权限</strong>：基准 <code>777</code> 按位减去掩码（本质是位运算 <code>777 &amp; (~umask)</code>）。例：<code>umask=022</code> → 目录权限 <code>777 - 022 = 755</code>（<code>rwxr-xr-x</code>）。<br>"
                "· <strong>新建普通文件默认权限</strong>：出于安全，普通文件默认<strong>不给执行位 <code>x</code></strong>，基准为 <code>666</code>！先做按位去权 <code>666 &amp; (~umask)</code>——速算口诀：<strong>若 <code>umask</code> 某位是偶数，直接 <code>6 - 位值</code>；若某位是奇数（含 <code>x=1</code>，但 <code>666</code> 本来就没 <code>x</code> 不能错减借位！），先减后对该位结果 <code>+1</code></strong>！<br>"
                "  例 1：<code>umask=022</code>（全偶）→ 文件 <code>666 - 022 = 644</code>（<code>rw-r--r--</code>）；<br>"
                "  例 2：<code>umask=027</code>（最后一位 <code>7</code> 为奇，即拿掉 <code>rwx</code>）→ 按位去权 <code>rw-rw-rw-</code> 拿掉 <code>----w-rwx</code> = <code>rw-r-----</code> = <strong><code>640</code></strong>（不能傻减成 <code>639</code>！）。",
            ],
        ),
        example(
            "例题 1：权限分组与符号/数字混合换算（华农 2017 B 卷第 7/8 题 + 2020 B 卷第 12 题）",
            r"""<p>（1）Linux 系统中的文件权限属性分为三组，其中<strong>第二组</strong>代表的是（&nbsp;&nbsp;&nbsp;&nbsp;）的权限属性。<br>
            A. 同组用户 &nbsp; B. 所有者 &nbsp; C. 其他人 &nbsp; D. 超级用户</p>
            <p>（2）假设文件权限属性是 <code>rw---xr-x</code>，执行命令 <code>chmod u+x,g+r,o-x</code> 后，权限变为（&nbsp;&nbsp;&nbsp;&nbsp;）。<br>
            A. 543 &nbsp; B. 754 &nbsp; C. 653 &nbsp; D. 764</p>
            <p>（3）假设文件权限属性是 <code>654</code>，那么通过 <code>ls -l</code> 命令查看时，应该看到（&nbsp;&nbsp;&nbsp;&nbsp;）。<br>
            A. <code>rwxrw-r--</code> &nbsp; B. <code>rwxr-xr--</code> &nbsp; C. <code>rw-rw-r--</code> &nbsp; D. <code>rw-r-xr--</code></p>""",
            "做权限换算题绝不心算跳步！第一步先把 9 位字符<strong>用竖线每 3 位切开</strong>，再逐组加减换数字。",
            [
                "第（1）题：三组固定顺序为 <code>u</code>(所有者) | <code>g</code>(同组用户) | <code>o</code>(其他人)，第 2 组是<strong>同组用户</strong> → 选 <strong>A</strong>。",
                "第（2）题：先把 9 位切开：<code>u = rw-</code> | <code>g = --x</code> | <code>o = r-x</code>。<br>"
                "· 执行 <code>u+x</code>：<code>rw-</code> 变成 <code>rwx</code> = 4+2+1 = <strong>7</strong>；<br>"
                "· 执行 <code>g+r</code>：<code>--x</code> 变成 <code>r-x</code> = 4+0+1 = <strong>5</strong>；<br>"
                "· 执行 <code>o-x</code>：<code>r-x</code> 变成 <code>r--</code> = 4+0+0 = <strong>4</strong>；<br>"
                "拼接结果为 <strong><code>754</code></strong> → 选 <strong>B</strong>。",
                "第（3）题：逐位拆 <code>654</code>：<code>6 = 4+2 = rw-</code>，<code>5 = 4+1 = r-x</code>，<code>4 = r--</code> → 拼成 <strong><code>rw-r-xr--</code></strong> → 选 <strong>D</strong>。",
            ],
            "【大题联动】真题写命令高频出现：“把 <code>/tmp/a.txt</code> 权限设为拥有者读写执行、同组读和执行、其他用户读”→ <code>chmod 754 /tmp/a.txt</code>；“把 <code>/tmp/b.txt</code> 拥有者改 <code>mail</code>，同组改 <code>games</code>”→ <code>chown mail:games /tmp/b.txt</code>；“创建当前用户主目录下 <code>d.txt</code> 的软链接到 <code>/tmp/e.txt</code>”→ <code>ln -s ~/d.txt /tmp/e.txt</code>！",
            tag="华农真题三连",
        ),
        example(
            "例题 2：简答题满分模板——软链接、硬链接与复制对比（三套卷 100% 必考！）",
            r"""<p>解释软链接、硬链接以及复制三者之间的联系与区别。（或：列出至少 5 个软链接和硬链接的区别）</p>""",
            "按“一句话总述联系 + 编号分点展开 6 大硬核维度”作答，条理清晰绝不丢 1 分！",
            [
                "<strong>共同联系</strong>：三者都能生成新的文件入口路径，用于读取原文件中的数据内容。",
                "<strong>核心区别（任选 5–6 条即可拿满）</strong>：<br>"
                "① <strong>创建命令</strong>：硬链接用 <code>ln</code>，软链接用 <code>ln -s</code>，复制用 <code>cp</code>；<br>"
                "② <strong>inode 与磁盘空间</strong>：硬链接与原文件共用同一个 inode（只占 1 份数据空间）；软链接有独立 inode（存目标路径，占极小空间）；复制有独立 inode 且在磁盘上多占 1 份完整数据空间；<br>"
                "③ <strong>适用对象</strong>：硬链接只能针对普通文件（不能链目录）；软链接和复制可用于文件和目录；<br>"
                "④ <strong>跨文件系统</strong>：硬链接不能跨文件系统（须在同一分区内）；软链接和复制可以跨文件系统；<br>"
                "⑤ <strong>删除原文件后</strong>：硬链接依然有效（删光所有硬链接才释放磁盘数据）；软链接立即失效变死链；复制副本完全独立不受影响；<br>"
                "⑥ <strong>链接数与修改同步性</strong>：硬链接增加原文件链接数，软链接与复制不改变；修改硬/软链接与原文件同步变化，复制副本与原文件互不影响。",
            ],
            "【审题提醒】如果原题只问“软链接和硬链接的 5 个区别”，就聚焦前两列写 5–6 点；如果问“软链接、硬链接和复制三者的区别”，一定要把第三列“复制”的独立空间与独立修改补全！",
            tag="三套卷必考简答",
        ),
        warn(
            "权限与链接四大考场致命失误",
            [
                "<strong>失误 1：<code>ln -s</code> 源文件和链接名顺序写反！</strong>永远记住和 <code>cp</code> 一致：<strong><code>ln -s 已有原文件 新建链接名</code></strong>（先有鸡，再造指向鸡的牌子）！写成 <code>ln -s /tmp/e.txt ~/d.txt</code> 就彻底反了！",
                "<strong>失误 2：<code>chmod</code> 符号法逗号中间误加空格</strong>。实际命令行执行时 <code>chmod u+x,g+r,o-x file</code> 逗号后<strong>不能有空格</strong>，否则 Shell 会把后面的 <code>g+r</code> 当成文件名！（注：个别考卷题干排版会有空格，自己手写命令务必连写无空格）。",
                "<strong>失误 3：创建软链接使用相对路径后移动了软链接</strong>。跨目录建软链接务必给源文件写<strong>绝对路径</strong>（或 <code>~/...</code>），否则容易失效。",
                "<strong>失误 4：硬链接试图链接目录</strong>。Linux 禁止普通用户对目录建硬链接，因为一旦形成环路会导致 <code>find</code> 等遍历工具无限死循环。",
            ],
        ),
        tip(
            "名师速记口诀",
            "<strong>“权限 421，顺序 u-g-o，删文看目录 <code>w+x</code>；硬链同节点、禁目录不跨区、删源还活着；软链新节点、像快捷方式、目录跨区都能行、删源立刻挂！”</strong>",
        ),
    ),
    section(
        "lnx-ch3-s2-4",
        "4. 文件打包与压缩命令",
        "★ tar 高频",
        intuition(
            "“先装箱（打包），再抽真空（压缩）”：一秒看穿 Linux 为什么常见 .tar.gz 双后缀！",
            [
                "在 Windows 里，你右键点一下 WinRAR，它把“把 100 个文件装进一个包”和“把体积变小”揉成了一步。但 Linux 秉持着“每个工具只干好一件事”的 UNIX 哲学，把这件事拆成了两道工序：",
                "① <strong>打包 / 归档（<code>tar</code>）</strong>：就像搬家时把散落的书本、衣服统一装进一个大纸箱（生成 <code>.tar</code> 文件），<strong>体积并不会明显变小</strong>，只是把一堆文件合并成一个方便搬运的整体；",
                "② <strong>压缩（<code>gzip</code> / <code>bzip2</code>）</strong>：就像拿抽气泵把大纸箱抽成真空压缩袋（再套上一层 <code>.gz</code> 后缀，合体为 <code>.tar.gz</code> 或 <code>.tgz</code>），体积瞬间暴瘦！",
                "贴心的是，<code>tar</code> 命令本身提供了一个神奇的开关 <strong><code>-z</code></strong>（呼叫 <code>gzip</code> 助手），让你一条命令同时完成“装箱 + 抽真空”（<code>tar -zcvf</code>）或“充气 + 拆箱”（<code>tar -zxvf</code>）！",
            ],
        ),
        diagram(
            "打包（tar）与压缩（gzip）两步流水线及选项对照图",
            r"""
   [散落目录: /tmp/*]
          │
          ├── 只打包不压缩 (tar -cvf out.tar /tmp) ────────────▶ [out.tar]      (原体积合并)
          │
          └── 打包 + gzip 压缩 (tar -zcvf out.tar.gz /tmp) ────▶ [out.tar.gz]   (合并 + 瘦身)
                                                                       │
          ┌──────────────── 解压到指定目录 /opt ◀──────────────────────┘
          ▼
   tar -zxvf out.tar.gz -C /opt     (★ 注意是大写 -C 指定解压目标目录！)
            """,
            "考试最爱区分的就是这两个后缀：题目要生成 <strong><code>.tar</code></strong> 就写 <strong><code>tar -cvf</code></strong>（不加 <code>-z</code>）；要生成 <strong><code>.tar.gz</code></strong> 就写 <strong><code>tar -zcvf</code></strong>（必须加 <code>-z</code>）！",
        ),
        principle(
            "tar、gzip、unzip 核心参数与高频模板表",
            table(
                ["命令", "核心功能", "必背选项与含义", "考场高频标准命令"],
                [
                    [
                        "<strong><code>tar</code></strong><br>（大题必考！）",
                        "打包 / 解包（配合 <code>-z</code> 可同时调用 <code>gzip</code> 压缩/解压）",
                        "· <strong><code>-c</code></strong>：create 创建打包文件；<br>· <strong><code>-x</code></strong>：extract 解包还原；<br>· <strong><code>-t</code></strong>：list 不解压只查看包内列表；<br>· <strong><code>-z</code></strong>：调用 gzip 压缩/解压（<code>.tar.gz</code>）；<br>· <strong><code>-v</code></strong>：verbose 显示详细过程；<br>· <strong><code>-f 文件名</code></strong>：file 指定包文件名（<strong>必须紧跟包名，放选项最后！</strong>）；<br>· <strong><code>-C 目录</code></strong>（大写）：解压到指定目标目录。",
                        "打包：<code>tar -cvf out.tar /tmp</code><br>打包压缩：<code>tar -zcvf out.tar.gz /tmp</code><br>解压当前：<code>tar -zxvf out.tar.gz</code><br>解压指定处：<code>tar -zxvf out.tar.gz -C /tmp</code>",
                    ],
                    [
                        "<strong><code>gzip</code></strong>",
                        "对单个文件压缩生成 <code>.gz</code>（默认<strong>不保留原文件</strong>）",
                        "· <strong><code>-d</code></strong>：decompress 解压（等价 <code>gunzip</code>）；<br>· <code>-r</code>：递归压缩目录下所有文件；<br>· <code>-l</code>：列出压缩信息；<code>-v</code>：显示过程；<code>-t</code>：测试完整性。",
                        "压缩：<code>gzip a.txt</code>（生成 <code>a.txt.gz</code>）<br>解压：<code>gzip -d a.txt.gz</code>",
                    ],
                    [
                        "<strong><code>unzip</code></strong>",
                        "解压 Windows/跨平台常见的 <code>.zip</code> 压缩包",
                        "· <strong><code>-d 目录</code></strong>：指定解压存放目录；<br>· <code>-n</code>：解压时不覆盖已存在的文件；<br>· <code>-l</code>：仅列出包内文件清单不解压。",
                        "解压到 <code>/opt</code>：<code>unzip test.zip -d /opt</code><br>查看清单：<code>unzip -l test.zip</code>",
                    ],
                ],
            ),
        ),
        derivation(
            "审题写 <code>tar</code> 命令的“三问核对法”",
            [
                "<strong>第一问：是打包（<code>-c</code>）还是解包（<code>-x</code>）？</strong>注意 <code>-c</code> 和 <code>-x</code> 互斥，绝对不能同时出现！",
                "<strong>第二问：目标文件名有没有 <code>.gz</code>？</strong>如果是 <code>out.tar</code> / <code>tmp.tar</code> / <code>datafile.tar</code> → 用 <code>-cvf</code>；如果是 <code>out.tar.gz</code> / <code>backup.tar.gz</code> → 必须加 <code>-z</code> 用 <code>-zcvf</code>！",
                "<strong>第三问：参数顺序有没有写对？</strong>打包时是 <strong><code>tar -zcvf 生成的包名 要打包的源路径</code></strong>（<strong>新包名在前，源文件在后</strong>，和 <code>cp</code>/<code>mv</code> 相反！），且 <code>-f</code> 后面必须紧贴包名！",
            ],
        ),
        example(
            "例题：tar 打包压缩真题四连对比（华农三套卷全覆盖！）",
            r"""<p>请对比以下 4 条来自华农三套真题的要求，写出对应的准确 <code>tar</code> 命令：</p>
            <ol>
            <li>（2017 B 卷）打包 <code>/tmp</code> 目录下的所有内容，生成名为 <code>out.tar</code> 的文件。</li>
            <li>（2020 B 卷）打包 <code>/tmp</code> 目录下的所有内容，生成名为 <code>out.tar.gz</code> 的文件。</li>
            <li>（2020 B 卷压轴 crontab）将 <code>/var/tmp/*.log.bk</code> 打包压缩成 <code>/var/tmp/backup.tar.gz</code>。</li>
            <li>将当前目录下的 <code>dir1.tar.gz</code> 解压还原到 <code>/opt/app</code> 目录中。</li>
            </ol>""",
            "紧盯后缀（<code>.tar</code> vs <code>.tar.gz</code>）决定要不要加 <code>-z</code>；解压指定目录记住大写 <code>-C</code>。",
            [
                "① 后缀 <code>.tar</code>（仅打包不压缩）→ <code>tar -cvf out.tar /tmp</code>。",
                "② 后缀 <code>.tar.gz</code>（打包且 gzip 压缩，必加 <code>-z</code>！）→ <code>tar -zcvf out.tar.gz /tmp</code>。",
                "③ 带路径通配符 + <code>.tar.gz</code> → <code>tar -zcvf /var/tmp/backup.tar.gz /var/tmp/*.log.bk</code>。",
                "④ 解压 <code>.tar.gz</code> 到指定目录 → <code>tar -zxvf dir1.tar.gz -C /opt/app</code>。",
            ],
            "【易错核验】千万别把 <code>-f</code> 放到中间写成 <code>tar -fcv out.tar /tmp</code>！因为 <code>-f</code> 会立刻把紧随其后的 <code>cv</code> 当成打包文件名，生成了一个叫 <code>cv</code> 的怪文件！永远把 <code>f</code> 放最后：<code>-cvf</code> / <code>-zcvf</code> / <code>-zxvf</code>！",
            tag="华农大题真题",
        ),
        warn(
            "打包与压缩三大高频避坑",
            [
                "<strong>坑 1：把 <code>-f</code> 的位置放错</strong>。记住 <code>f</code> 后面必须紧跟压缩包文件名，所以一律写 <code>-cvf</code>、<code>-zcvf</code>、<code>-zxvf</code>。",
                "<strong>坑 2：源文件和目标包名写反</strong>。<code>tar -zcvf /tmp out.tar.gz</code> 是灾难性错误（它会把 <code>/tmp</code> 当成包名覆写报错）！永远是 <strong>包名在前、要打包的内容在后</strong>。",
                "<strong>坑 3：<code>tar</code> 指定解压目录用 <code>-C</code>（大写），<code>unzip</code> 指定解压目录用 <code>-d</code>（小写）</strong>，别串台！",
            ],
        ),
        tip(
            "名师速记口诀",
            "<strong>“<code>c</code> 造包、<code>x</code> 拆包、<code>z</code> 叫 gzip、<code>v</code> 看过程、<code>f</code> 压轴紧贴包名；包名放前面、原料放后面，解压挑地方认准大写 <code>-C</code>！”</strong>",
        ),
    ),
    section(
        "lnx-ch3-s2-5",
        "5. 文本处理、查找筛选与正则表达式",
        "★ 大题高频",
        intuition(
            "Linux 运维的“六脉神剑”：找文件、筛行、切列、替换、聚合统计全搞定！",
            [
                "在没有图形界面的黑框服务器里，面对几万个文件和上百万行日志，怎么在 3 秒内揪出你要的那条信息？全靠 Linux 最负盛名的<strong>文件查找 + 文本处理六剑客</strong>：",
                "① <strong>找文件在哪儿</strong>（在目录树里翻箱倒柜）：找 <strong><code>find</code></strong>；② <strong>找文件里哪一行包含关键词</strong>（行级放大镜）：找 <strong><code>grep</code></strong>；③ <strong>把一行按分隔符切出某几列</strong>（简单菜刀）：找 <strong><code>cut</code></strong>；④ <strong>逐字符替换或删字符</strong>（字母替换器）：找 <strong><code>tr</code></strong>；⑤ <strong>批量替换/删除/插入行</strong>（流式编辑手术刀）：找 <strong><code>sed</code></strong>；⑥ <strong>按列切片 + 计算 + 分组计数</strong>（微型编程报表神器）：找 <strong><code>awk</code></strong>！",
            ],
        ),
        diagram(
            "文本查找与处理六大工具的分工协作流水线",
            r"""
  [整个磁盘目录树] ── find (按文件名/路径/类型/权限/时间定位文件) ──▶ [目标文件列表]
                                                                            │
  [海量文本行] ──▶ grep (按关键字/正则筛行) ──▶ cut/awk (按分隔符切列/统计) ──▶ sed/tr (替换/改写)
            """,
            "看清 <strong><code>find</code></strong> 与 <strong><code>grep</code></strong> 的本质分工：<strong><code>find</code> 找的是“文件名和文件属性”，<code>grep</code> 找的是“文件内容里的某一行”！</strong>",
        ),
        principle(
            "六大查找与文本处理命令 + 基础正则全解表",
            table(
                ["命令", "核心定位", "必背选项与高频真题示例"],
                [
                    [
                        "<strong><code>find</code></strong><br>（大题必考！）",
                        "递归在指定目录树中查找文件",
                        "格式：<code>find 搜索路径 [条件选项]</code><br>"
                        "· <strong><code>-name \"模式\"</code></strong>：按文件名通配（如 <code>find /usr -name \"*.xml\"</code>）；<br>"
                        "· <strong><code>-path \"模式\"</code></strong>：按完整路径匹配（如 <code>find / -type f -path \"*common*\"</code>）；<br>"
                        "· <strong><code>-type f/d/l</code></strong>：按文件类型（<code>f</code> 普通文件、<code>d</code> 目录、<code>l</code> 软链）；<br>"
                        "· <code>-perm 765</code>：按精确权限；<code>-amin/-atime/-cmin/-ctime n</code>：按访问/改变时间；<br>"
                        "· <code>-exec 命令 '{}' \\;</code>：对找到的每个文件逐一执行命令（注意结尾 <code>\\;</code>）。",
                    ],
                    [
                        "<strong><code>grep</code></strong><br>（大题必考！）",
                        "按行搜索匹配指定字符串或正则",
                        "格式：<code>grep [选项] \"模式\" [文件]</code>（常接在管道 <code>|</code> 后）<br>"
                        "· <strong><code>-i</code></strong>：ignore 忽略大小写；<br>"
                        "· <strong><code>-v</code></strong>：invert 反向选择（输出<strong>不包含</strong>匹配项的行）；<br>"
                        "· <strong><code>-n</code></strong>：显示匹配行所在的行号。<br>"
                        "示例：<code>grep \"root\" /etc/passwd</code> · <code>ls -l /dev | grep \"^s\" | wc -l</code>",
                    ],
                    [
                        "<strong><code>awk</code></strong><br>（压轴脚本王牌！）",
                        "按列切割、条件过滤与分组统计神器",
                        "格式：<code>awk [-F 分隔符] '脚本' 文件</code><br>"
                        "· <strong><code>-F fs</code></strong>：指定列分隔符（默认空格/Tab），如 <code>-F:</code> 或 <code>-F'#'</code>；<br>"
                        "· 内置列变量：<code>$0</code> 整行，<code>$1</code> 第 1 列，<code>$2</code> 第 2 列，<code>$NF</code> 最后一列；<br>"
                        "· <code>-v</code> 定义变量，<code>-f</code> 从脚本文件读取。<br>"
                        "示例：<code>awk -F: '{print $1,$5}' /etc/passwd</code>",
                    ],
                    [
                        "<strong><code>sed</code></strong>",
                        "流式行编辑器（增删改查文本行）",
                        "格式：<code>sed [选项] '动作脚本' 文件</code><br>"
                        "· 核心动作：<strong><code>s</code> 替换</strong>（<code>sed 's/l/L/g' a.txt</code>，<code>g</code> 表示行内全局替换）、<code>d</code> 删除、<code>a</code> 行后追加、<code>i</code> 行前插入、<code>c</code> 整行替换；<br>"
                        "· 选项 <strong><code>-i</code></strong>：直接修改原文件（不加 <code>-i</code> 仅打印到屏幕，不改原文件！）。",
                    ],
                    [
                        "<strong><code>cut</code></strong>",
                        "按字段/字符/字节提取列（轻巧快捷）",
                        "· <strong><code>-d</code></strong>：指定单字符分隔符（默认 Tab）；<strong><code>-f</code></strong>：指定列号；<br>"
                        "· <code>-c 2-5</code> 按第 2–5 个字符切；<code>-b</code> 按字节切。<br>"
                        "示例：<code>cut -d: -f1,3,5 /etc/passwd</code>",
                    ],
                    [
                        "<strong><code>tr</code></strong>",
                        "从标准输入转换或删除单个字符",
                        "格式：<code>tr [-d] '字符集1' ['字符集2']</code>（<strong>只能从标准输入读，常配 <code>&lt;</code> 或管道 <code>|</code></strong>）<br>"
                        "· 小写转大写：<code>tr 'a-z' 'A-Z' &lt; /etc/passwd</code>；<br>"
                        "· 删除指定字符：<code>tr -d '0-9' &lt; data.txt</code>。",
                    ],
                    [
                        "<strong>基础正则表达式</strong><br>（低频，抓锚点！）",
                        "配合 <code>grep</code>/<code>sed</code>/<code>awk</code> 表达文本模式",
                        "· <strong><code>^</code></strong>：锚定<strong>行首</strong>（如 <code>\"^s\"</code> 匹配以 <code>s</code> 开头的行，<code>\"^grep\"</code>）；<br>"
                        "· <strong><code>$</code></strong>：锚定<strong>行尾</strong>（如 <code>\"bash$\"</code> 匹配以 <code>bash</code> 结尾的行）；<br>"
                        "· 了解：<code>.</code> 任意单个字符、<code>*</code> 前一个字符重复 0 次或多次、<code>[abc]</code> 字符集合、<code>[^abc]</code> 反向集合（不在集合内）。",
                    ],
                ],
            ),
        ),
        derivation(
            "零基础看懂 <code>awk</code> 分组统计模板（直通第 10 章压轴编程大题！）",
            [
                "华农 2017 B 卷压轴题要求统计日志 <code>MyOut.log</code>（格式 <code>id#time#runner#command#result</code>）中每个 <code>id</code> 出现的次数并输出为 <code>Li#22</code> 格式。",
                "用 <code>awk</code> 只要一行：第一步 <code>-F'#'</code> 按井号切列，于是 <code>$1</code> 就是 <code>id</code>；",
                "第二步每读一行执行 <code>{count[$1]++}</code>——利用 <code>awk</code> 的关联数组（类似 Python 字典），遇到一次 <code>Li</code> 就把 <code>count[\"Li\"]</code> 加 1；",
                "第三步所有行读完后进入 <code>END { ... }</code> 收尾块，用 <code>for (id in count) print id\"#\"count[id]</code> 把每个 <code>id</code> 和对应总次数拼接 <code>#</code> 打印出来！",
            ],
        ),
        example(
            "例题 1：find / grep / awk / cut 真题组合演练（华农真题精选）",
            r"""<p>写出以下 4 条高频实战命令：</p>
            <ol>
            <li>（A 卷大题）查找 <code>/usr</code> 目录下所有以 <code>.xml</code> 结尾的文件。</li>
            <li>（2017 B 卷大题）查找根目录下路径中包含 <code>common</code> 的所有<strong>普通文件</strong>并输出到终端。</li>
            <li>提取 <code>/etc/passwd</code> 中所有以 <code>/bin/bash</code> 结尾的行，并只打印第 1 列（用户名）和第 6 列（家目录）。</li>
            <li>将文件 <code>demo.txt</code> 中所有的 <code>http</code> 全局替换为 <code>https</code>，并直接保存到原文件。</li>
            </ol>""",
            "按工具职责精准点将：找文件用 <code>find</code>，筛行用 <code>grep</code>，切列用 <code>awk</code>/<code>cut</code>，原地替换用 <code>sed -i</code>。",
            [
                "① 按文件名后缀查找，通配符 <code>*.xml</code> 务必加双引号防 Shell 提前展开："
                + code_block(r'find /usr -name "*.xml"'),
                "② “普通文件”=<code>-type f</code>，“路径中包含 common”=<code>-path \"*common*\"</code>（注意不是 <code>-name</code>，因为 <code>common</code> 可能是中间目录名！）："
                + code_block(r'find / -type f -path "*common*"'),
                "③ 先用 <code>grep</code> 配合行尾锚点 <code>$</code> 筛出可登录用户，再用 <code>awk</code> 按冒号切出第 1、6 列（或用 <code>cut -d: -f1,6</code>；注意 <code>awk</code> 脚本必须用<strong>单引号</strong>包裹以防 Bash 提前展开 <code>$1</code>）："
                + code_block(r"""grep '/bin/bash$' /etc/passwd | awk -F: '{print $1, $6}'
# 等价写法：grep '/bin/bash$' /etc/passwd | cut -d: -f1,6"""),
                "④ <code>sed</code> 原地全局替换必须加 <code>-i</code> 和末尾 <code>g</code>："
                + code_block(r"sed -i 's/http/https/g' demo.txt"),
            ],
            "【重要细节核验】在写 <code>awk</code> 命令时，脚本部分<strong>强烈推荐用单引号 <code>'...'</code></strong> 包裹（例如 <code>awk -F: '{print $1}'</code>）！因为如果用双引号，Bash 会把 <code>$1</code> 当作 Shell 位置参数提前替换成空串，导致整个 <code>awk</code> 失效！",
            tag="华农大题精讲",
        ),
        example(
            "例题 2：awk 关联数组实战——预演压轴日志统计题（2017 B 卷压轴题）",
            r"""<p>现有日志 <code>MyOut.log</code> 内容片段如下，每行用 <code>#</code> 分隔（第 1 列为用户名 <code>id</code>），写出一条命令统计每个 <code>id</code> 出现次数并按 <code>id#次数</code> 格式输出：</p>"""
            + code_block(r"""Li#08:01#sys#ls#ok
Wang#08:02#sys#cd#ok
Li#08:05#sys#pwd#ok"""),
            "用 <code>awk -F'#'</code> 读每行累加 <code>count[$1]++</code>，最后在 <code>END</code> 块循环输出。",
            [
                "写出完整 <code>awk</code> 命令并追踪执行过程："
                + code_block(r"""awk -F'#' '{count[$1]++} END {for (id in count) print id"#"count[id]}' MyOut.log"""),
                "逐行执行追踪：<br>"
                "· 读第 1 行：<code>$1=\"Li\"</code> → <code>count[\"Li\"]</code> 由 0 变为 1；<br>"
                "· 读第 2 行：<code>$1=\"Wang\"</code> → <code>count[\"Wang\"]</code> 由 0 变为 1；<br>"
                "· 读第 3 行：<code>$1=\"Li\"</code> → <code>count[\"Li\"]</code> 由 1 变为 2；<br>"
                "· 文件结束触发 <code>END</code> 块，输出：<br><code>Li#2</code><br><code>Wang#1</code>。",
            ],
            "【备选方案对比】如果考场一时忘了 <code>awk</code> 数组语法，也可以用管道三连 <code>cut -d'#' -f1 MyOut.log | sort | uniq -c</code> 先算出频次，再用 <code>awk '{print $2\"#\"$1}'</code> 调整格式！",
            tag="压轴脚本预演",
        ),
        warn(
            "查找与文本处理四大常见失误",
            [
                "<strong>失误 1：<code>find -name *.xml</code> 忘记给通配符加引号</strong>。如果当前目录恰好有 <code>a.xml</code>，Shell 会先展开成 <code>find /usr -name a.xml</code> 导致结果错漏！养成习惯一律写 <strong><code>\"*.xml\"</code></strong>。",
                "<strong>失误 2：<code>awk</code> 脚本误用双引号包裹 <code>$1</code></strong>。双引号会让 Bash 提前吞掉 <code>$1</code>，务必用<strong>单引号 <code>'{print $1}'</code></strong>！",
                "<strong>失误 3：直接写 <code>tr 'a-z' 'A-Z' file.txt</code></strong>。<code>tr</code> 不接受文件名参数！必须通过输入重定向 <code>&lt; file.txt</code> 或管道 <code>cat file.txt | tr ...</code> 喂数据。",
                "<strong>失误 4：<code>sed 's/old/new/'</code> 忘加 <code>g</code> 或 <code>-i</code></strong>。不加 <code>g</code> 每行只替换第 1 处匹配；不加 <code>-i</code> 只在屏幕上预览，原文件一字未改！",
            ],
        ),
        tip(
            "名师速记口诀",
            "<strong>“找文件找 <code>find</code>（加引号防展开），筛行找 <code>grep</code>（<code>-i</code> 忽大小、<code>-v</code> 取反、<code>-n</code> 行号）；切列 <code>cut/awk</code>（单引号护 <code>$1</code>），改文 <code>sed -i</code>，转字 <code>tr</code> 吃标准输入；正则牢记 <code>^</code> 头 <code>$</code> 尾！”</strong>",
        ),
    ),
]
