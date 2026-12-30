# -*- coding: utf-8 -*-
"""
《Linux 操作系统》零基础教科书级精讲：第 5 章（VI/VIM 三模式切换与格式转换）& 第 6 章（网络诊断命令与 systemctl）
对应 linux-os.json 中的 ch=4（7 节）与 ch=5（6 节），共 13 节。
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
# 第 5 章（ch=4）：VI/VIM 三模式切换与格式转换（7 节）
# ============================================================================

CH4_SECTIONS = [
    section(
        "lnx-ch4-syl",
        "本章考纲范围与高频焦点",
        "考纲定位",
        callout(
            "考试大纲原话（第 5 讲）",
            [
                "<code>cal</code>、<code>date</code>、<code>wc</code>、<code>sort</code>、<code>which</code>、<code>whereis</code>、<code>su</code>、<code>yum</code>、<code>sudo</code>",
                "vi 三种模式的功能、切换",
                "末行模式：保存、退出、显示/取消行号、搜索、替换",
                "命令模式：光标移动、删除恢复、复制粘贴、替换、切换到插入模式（含课外补充内容）（含课后作业）",
                "vi 与 shell 交互",
                "vi 冲突处理",
                "文本格式转换",
            ],
        ),
        diagram(
            "第 5 章零基础学习地图与知识全景图",
            r"""
            [第 5 章：效率工具 9 剑客 + 程序员圣经 VI/VIM 编辑器]
                                    │
    ┌────────────────┬──────────────┼──────────────┬────────────────┐
    ▼                ▼              ▼              ▼                ▼
 ① 9个大纲常用命令 ② 三模式切换图  ③ 末行模式操作 ④ 命令模式操作   ⑤ 交互/冲突/换行
 (大题高频配合)    (简答必考王牌)  (选择必考)     (选择陷阱重灾区) (录音重点提醒)
    │                │              │              │                │
 date / wc / sort  命令模式(枢纽)  :w :q :q! :wq  hjkl / gg / G    :!cmd 调 Shell
 cal / which / su  ──▶ 插入模式    :x :set nu     dd / yy / p / u  删 .*.swp 冲突
 whereis/yum/sudo  ──▶ 末行模式    / ? 搜索替换   r(不切) vs R(切) unix2dos/dos2unix
                   (插↔末禁直通!)  :%s/old/new/g  i/I/a/A/o/O/s/S  ^M^J vs \n
            """,
            "攻克本章的核心窍门：把 <strong>VI 命令模式当成交通总枢纽</strong>，一切按键都围绕“会不会离开命令模式”分类记忆，选择题和简答题就能直接通杀！",
        ),
    ),
    section(
        "lnx-ch4-s1",
        "本章考情定位（怎么考）",
        "考情定位",
        table(
            ["考情维度", "华农三套真题规律与复习策略"],
            [
                [
                    "<strong>简答题必考常客</strong>",
                    "<strong>列出 VI 的三种工作模式的功能及相互切换方式（附状态切换图）</strong>（2017 B 卷简答原题！几乎是整章最值钱的一张图）。",
                ],
                [
                    "<strong>选择题高频陷阱区</strong>",
                    "每套卷占 <strong>2–3 道单选</strong>：① 哪个按键<strong>不会</strong>导致模式切换（如 <code>dgg</code>、<code>gg</code>、小写 <code>r</code>）；② 哪个命令不能保存（<code>:q!</code> vs <code>:wq/:w/:x</code>）；③ 显示全部行号（<code>:set number</code> / <code>:set nu</code> vs 仅显当前行的 <code>:nu</code>）。",
                ],
                [
                    "<strong>综合应用大题配合</strong>",
                    "<code>date &gt;&gt; ~/d.txt</code>、<code>wc -l</code>（配管道统计行数/用户数/socket 数）、<code>sort</code> 与 <code>date '+%Y-%m-%d'</code> 定时归档命名。",
                ],
                [
                    "<strong>课堂录音特别提醒</strong>",
                    "文本格式转换（<code>unix2dos</code> / <code>dos2unix</code>）、<code>*.swp</code> 冲突文件处理、<code>:!</code> 与 Shell 交互一定要熟记。",
                ],
            ],
        ),
        tip(
            "本章拿分诀窍",
            "背熟 <strong>1 张三模式切换图</strong> + 牢记 <strong><code>r</code> / <code>gg</code> / <code>dgg</code> 不切模式</strong> + 分清 <strong><code>:set nu</code> 与 <code>:nu</code></strong> + 记牢 <strong><code>unix2dos/dos2unix</code> 与 <code>*.swp</code></strong>！",
        ),
    ),
    section(
        "lnx-ch4-s2-1",
        "1. 常用命令（9 个大纲命令精要） 大题高频配合 wc / sort / date",
        "知识精讲",
        intuition(
            "运维百宝箱：日历时钟、计数排序、寻路切人、装包提权，9 个命令各司其职！",
            [
                "如果说第 3 章的 16 个命令是“日常居家过日子”，那这一节的 9 个命令就是 Linux 运维的<strong>瑞士军刀工具箱</strong>：",
                "看日历和时钟找 <strong><code>cal</code> / <code>date</code></strong>（日志按天命名全靠它！）；数行数和排序整理数据找 <strong><code>wc</code> / <code>sort</code></strong>（管道结尾最常接的收官神器！）；查命令装在硬盘哪儿找 <strong><code>which</code> / <code>whereis</code></strong>；普通用户临时变身超人找 <strong><code>su</code> / <code>sudo</code></strong>；像手机应用商店一样一键自动下载软件并搞定所有依赖找 <strong><code>yum</code></strong>！",
            ],
        ),
        principle(
            "大纲 9 个核心常用命令全参数速查表",
            table(
                ["命令", "核心作用", "必背常用选项与真题高频写法", "考频"],
                [
                    [
                        "<strong><code>date</code></strong>",
                        "显示或设置系统日期与时间",
                        "· 直接 <code>date</code> 打印当前完整时间（真题：<code>date &gt;&gt; ~/d.txt</code>）；<br>· 格式化输出：<strong><code>date '+%Y-%m-%d %H:%M:%S'</code></strong>（<code>%Y</code> 4位年、<code>%m</code> 月、<code>%d</code> 日、<code>%H</code> 时、<code>%M</code> 分、<code>%S</code> 秒）；<br>· 日志按日命名：<code>$(date +%Y-%m-%d).out</code>（第 10 章压轴题必用！）。",
                        "<strong>★★★ 必考</strong>",
                    ],
                    [
                        "<strong><code>wc</code></strong><br>(word count)",
                        "统计文件或管道输入的行数、单词数、字节数",
                        "· <strong><code>-l</code></strong>：仅统计<strong>行数</strong>（最高频！如 <code>ls -l /dev | grep \"^s\" | wc -l</code>、<code>who | wc -l</code>）；<br>· <code>-w</code> 单词数 · <code>-c</code> 字节数 · <code>-m</code> 字符数。",
                        "<strong>★★★ 必考</strong>",
                    ],
                    [
                        "<strong><code>sort</code></strong>",
                        "对文本行进行排序",
                        "· <strong><code>-n</code></strong> 按<strong>数值大小</strong>排序（不加 <code>-n</code> 会按字典序把 <code>10</code> 排在 <code>2</code> 前面！）；<br>· <strong><code>-r</code></strong> 降序反向；<strong><code>-u</code></strong> 排序并去重；<code>-f</code> 忽略大小写；<code>-o file</code> 写入输出文件；<br>· <strong><code>-t 分隔符 -k 列号</code></strong>：按指定分隔符的第 k 列排序（如 <code>sort -t: -k3 -n /etc/passwd</code>）。",
                        "★★☆ 高频",
                    ],
                    [
                        "<strong><code>cal</code></strong>",
                        "打印终端日历",
                        "<code>cal</code>（当月）、<code>cal -3</code>（上中下三月）、<code>cal -y</code>（全年）、<code>cal -s/-m</code>（周日/周一作首列）、<code>cal 2 2022</code>（指定 2022 年 2 月）。",
                        "★☆☆",
                    ],
                    [
                        "<strong><code>which</code></strong> / <strong><code>whereis</code></strong>",
                        "定位可执行命令及相关文件路径",
                        "· <code>which useradd</code>：仅在 <code>$PATH</code> 环境变量中找<strong>可执行命令路径</strong>（及别名）；<br>· <code>whereis ls</code>：查<strong>二进制程序、源码、man 帮助手册</strong>全部位置。",
                        "★☆☆",
                    ],
                    [
                        "<strong><code>su</code></strong><br>(switch user)",
                        "切换当前用户身份",
                        "· <code>su</code> / <code>su root</code>：切到 root，但<strong>保留原用户环境变量与当前目录</strong>；<br>· <strong><code>su - 用户名</code></strong>（带短横线 <code>-</code>）：<strong>完整切换环境变量与主目录</strong>（推荐！）；<br>· <strong><code>su - oracle -c \"命令\"</code></strong>：以指定用户执行单条命令后立刻切回（第 10 章 <code>crontab</code> 压轴真题考过！）。<br>（root 切普通用户无需密码，普通用户切任何用户均需输入<strong>目标用户密码</strong>）",
                        "★★☆ 压轴联动",
                    ],
                    [
                        "<strong><code>sudo</code></strong>",
                        "以管理员身份临时执行单条特权命令",
                        "输入<strong>当前普通用户自己的密码</strong>即可提权。CentOS 7 默认普通用户无 sudo 权限，需先切 root 给 <code>/etc/sudoers</code> 加写权限并用 <code>vi</code>（推荐 <code>visudo</code>）授权。",
                        "★★☆",
                    ],
                    [
                        "<strong><code>yum</code></strong>",
                        "Red Hat / CentOS 下的 RPM 软件包管理器（自动解析依赖）",
                        "<code>yum install -y 包名</code>（<code>-y</code> 全程自动回答 yes）、<code>yum remove 包名</code>（卸载）、<code>yum update</code>（升级）、<code>yum list</code>（列出包）、<code>yum clean all</code>（清缓存）。",
                        "★☆☆",
                    ],
                ],
            ),
        ),
        derivation(
            "深挖两大极易搞混的细节：<code>su</code> vs <code>su -</code>、<code>sort</code> 字典序 vs <code>-n</code> 数值序",
            [
                "<strong>细节 1：<code>su</code> 中间要不要加短横线 <code>-</code>？</strong><br>假设普通用户 <code>tom</code> 执行 <code>su root</code>（不加 <code>-</code>），虽然变成了 root，但 <code>$PATH</code> 和当前工作目录还停留在 <code>tom</code> 的环境里，敲某些 <code>/sbin</code> 命令可能报错；加上短横线 <strong><code>su - oracle</code></strong> 会重新加载目标用户的登录脚本、主目录和完整环境变量，所以在 <code>crontab</code> 里切换用户执行家目录脚本时必须写 <code>su - oracle -c \"~/exportdata.sh\"</code>！",
                "<strong>细节 2：<code>sort</code> 不加 <code>-n</code> 的经典乌龙</strong><br>假如文件有 3 行数字 <code>2</code>、<code>100</code>、<code>30</code>，直接敲 <code>sort</code> 会按字符串逐位比 ASCII 码，排出 <code>100 → 2 → 30</code>！只有加上 <strong><code>sort -n</code></strong> 才会按真实数学大小排出 <code>2 → 30 → 100</code>！",
            ],
        ),
        example(
            "例题：date / wc / su / sort 综合命令实战（华农真题组合）",
            r"""<p>写出以下 4 条高频实战命令：</p>
            <ol>
            <li>（A 卷 / 2020 B 卷原题）把当前系统时间追加到当前用户主目录下的 <code>d.txt</code> 文件中。</li>
            <li>（A 卷 / 2020 B 卷原题）把系统当前在线登录用户的个数追加到 <code>~/d.txt</code> 中。</li>
            <li>（A 卷压轴题子步骤）以 <code>oracle</code> 用户身份（完整加载其环境）执行其主目录下的 <code>exportdata.sh</code> 脚本。</li>
            <li>按第 3 列（UID）的<strong>数值降序</strong>排列 <code>/etc/passwd</code> 的前 5 名大号用户。</li>
            </ol>""",
            "注意“追加”用 <code>&gt;&gt;</code>，“在线用户列表”用 <code>who</code> 配 <code>wc -l</code>，“完整切换并执行单条命令”用 <code>su - 用户 -c</code>。",
            [
                "① 打印当前时间并追加："
                + code_block(r"date >> ~/d.txt"),
                "② <code>who</code> 列出每个在线登录会话（1 行 1 个），管道交 <code>wc -l</code> 计数后追加（注：若题意指系统总注册账号数则为 <code>cat /etc/passwd | wc -l &gt;&gt; ~/d.txt</code>）："
                + code_block(r"who | wc -l >> ~/d.txt"),
                "③ <code>su - oracle -c</code> 完整切换环境并运行脚本："
                + code_block(r'su - oracle -c "~/exportdata.sh"'),
                "④ 冒号分隔（<code>-t:</code>）、按第 3 列（<code>-k3</code>）、数值（<code>-n</code>）、降序（<code>-r</code>），最后取前 5 行："
                + code_block(r"sort -t: -k3 -nr /etc/passwd | head -n 5"),
            ],
            "【核验细节】<code>date</code> 格式符号区分大小写！<strong>大 <code>%Y</code>=4位年，小 <code>%m</code>=月份，小 <code>%d</code>=日期，大 <code>%H</code>=24小时制，大 <code>%M</code>=分钟，大 <code>%S</code>=秒</strong>（千万别把月 <code>%m</code> 和分 <code>%M</code> 写反！）。",
            tag="华农真题精讲",
        ),
        warn(
            "9 个常用命令三大高频避坑",
            [
                "<strong>坑 1：<code>date +%Y-%M-%d</code> 把月份写成了大写的 <code>%M</code></strong>。大 <code>%M</code> 是<strong>分钟（Minute）</strong>，小 <code>%m</code> 才是<strong>月份（month）</strong>！写成 <code>2026-45-01.out</code> 就闹笑话了。",
                "<strong>坑 2：<code>su</code> 与 <code>sudo</code> 输错密码</strong>。<code>su root</code> 输的是 <strong>root 密码</strong>；<code>sudo 命令</code> 输的是<strong>当前普通用户自己的密码</strong>。",
                "<strong>坑 3：<code>wc</code> 统计行数忘加 <code>-l</code></strong>。不加选项直接 <code>wc file</code> 会一口气输出“行数、字数、字节数”三个数字，题目要求统计个数时务必加 <strong><code>wc -l</code></strong>！",
            ],
        ),
        tip(
            "名师速记口诀",
            "<strong>“<code>date</code> 记口诀：年大月小日小，时分秒全大写（<code>%Y-%m-%d %H:%M:%S</code>）；计数 <code>wc -l</code>，数值排序 <code>sort -n</code>，完整切人加杠 <code>su -</code>！”</strong>",
        ),
    ),
    section(
        "lnx-ch4-s2-2",
        "2. VI/VIM 三种工作模式的功能与切换",
        "★ 简答题必考 · 选择题高频",
        intuition(
            "为什么 VI 打开后敲键盘不打字，反而乱删乱跳？——“双手不离主键盘区”的极客设计",
            [
                "每个第一次在 Linux 里敲 <code>vi a.txt</code> 的零基础小白，几乎都经历过同一场崩溃：打开文件后拼命敲字母想打字，结果屏幕要么毫无反应，要么突然删掉一行字，想退出还找不到关闭按钮！",
                "这是因为 1976 年发明 <code>vi</code> 时，很多终端键盘连鼠标和上下左右方向键都没有！为了让你<strong>双手永远稳稳放在主键区不挪窝</strong>，同时用同一批字母键既能“指挥编辑器移动/删改”、又能“正常打字”，设计者把编辑器分成了<strong>三种互斥的工作模式</strong>：",
                "① <strong>命令模式（Command Mode，默认进入的“驾驶舱总控台”）</strong>：此时键盘上的 26 个字母全变成了遥控按钮（<code>dd</code> 删行、<code>yy</code> 复制、<code>hjkl</code> 移动），<strong>不能直接输入正文</strong>；",
                "② <strong>插入模式（Insert Mode，“打字机车间”）</strong>：只有按了 <code>i/a/o/s/I/A/O/S</code> 进来，敲键盘才真正把字符写进文件里；",
                "③ <strong>末行模式（Last Line / 底线命令模式，“后勤总务处”）</strong>：在屏幕最底下一行敲指令，专管<strong>保存、退出、显行号、全文查找替换</strong>！",
            ],
        ),
        diagram(
            "VI/VIM 三种工作模式状态切换标准图（简答题 100% 必背默画图！）",
            r"""
                           ┌─────────────────────────────────────────┐
                           │        命 令 模 式 (Command Mode)       │
                           │   ★ vi 启动后默认进入的总控枢纽 ★       │
                           │   功能：光标移动 / 删除 / 复制 / 粘贴 / │
                           │         撤销 / 单字替换(r)              │
                           └────────┬───────────────────────┬────────┘
                                    │                       │
        按 i / I / a / A /          │ ▲                     │ ▲    按 Esc 键
           o / O / s / S / R        │ │ 按 Esc 键           │ │    或命令执行完毕
        (进入编辑/替换)             ▼ │                     ▼ │    按 : / ? 进入
            ┌───────────────────────────┐           ┌───────────────────────────┐
            │    插 入 模 式 (Insert)    │    ╳      │   末 行 模 式 (Last Line)  │
            │  左下角显示 -- INSERT --  │ ◀═══════▶ │  底部出现 : 或 / 或 ?      │
            │  功能：正常录入与编辑正文  │ 严禁直通！ │  功能：保存/退出/行号/     │
            └───────────────────────────┘           │        搜索/批量替换/:!    │
                                                    └───────────────────────────┘
            """,
            "<strong>铁律中的铁律：</strong><strong>插入模式</strong>和<strong>末行模式</strong>之间<strong>绝对不能直接切换</strong>！想从插入模式去保存退出，必须<strong>先按 <code>Esc</code> 退回命令模式</strong>，再按 <code>:wq</code> 进入末行模式！",
        ),
        principle(
            "VI 与 VIM 关系及三模式职责、入口/出口全总表",
            p("<code>vim</code>（Vi IMproved）是 <code>vi</code> 的增强版，增加了语法高亮、多级撤销、代码补全与多窗口分屏，<strong>基础三模式与快捷键 100% 兼容</strong>。")
            + table(
                ["工作模式", "是否默认进入", "核心职责功能", "如何进入该模式", "如何离开该模式"],
                [
                    [
                        "<strong>命令模式</strong><br>（Command Mode）",
                        "<strong>是（默认）</strong>",
                        "控制光标移动、字符/整行删除、复制粘贴、撤销恢复、单字符替换（<code>r</code>）。",
                        "① 启动 <code>vi 文件</code> 自动进入；<br>② 任何其他模式下按 <strong><code>Esc</code></strong> 键返回。",
                        "按 <code>i/a/o/s/I/A/O/S/R</code> 去插入/替换模式；按 <code>:</code> / <code>/</code> / <code>?</code> 去末行模式。",
                    ],
                    [
                        "<strong>插入模式</strong><br>（Insert / 编辑模式）",
                        "否",
                        "正常输入文本正文（底部出现 <code>-- INSERT --</code> 提示；按 <code>R</code> 进替换子模式显示 <code>-- REPLACE --</code>）。",
                        "在<strong>命令模式</strong>下按 <code>i</code>、<code>I</code>、<code>a</code>、<code>A</code>、<code>o</code>、<code>O</code>、<code>s</code>、<code>S</code>（或 <code>R</code>）。",
                        "按 <strong><code>Esc</code></strong> 键回到命令模式。",
                    ],
                    [
                        "<strong>末行模式</strong><br>（Last Line / 底线模式）",
                        "否",
                        "保存文件、退出编辑器、设置行号、关键词搜索、全文批量替换、调用外部 Shell（<code>:!</code>）。",
                        "在<strong>命令模式</strong>下输入 <strong><code>:</code></strong>（指令）、<strong><code>/</code></strong>（向下搜）或 <strong><code>?</code></strong>（向上搜）。",
                        "按 <strong><code>Esc</code></strong> 键，或按回车执行完末行命令后自动返回命令模式。",
                    ],
                ],
            ),
        ),
        derivation(
            "新手第一次用 VI 修改并保存文件的标准 5 步肌肉记忆",
            [
                "第 1 步：终端敲 <code>vi test.txt</code> 回车 → 自动落入<strong>命令模式</strong>；",
                "第 2 步：按一下字母 <strong><code>i</code></strong> → 左下角出现 <code>-- INSERT --</code>，切入<strong>插入模式</strong>；",
                "第 3 步：像记事本一样正常打字写代码；",
                "第 4 步：写完后务必先按一下左上角 <strong><code>Esc</code></strong> 键 → 左下角 <code>-- INSERT --</code> 消失，退回<strong>命令模式</strong>；",
                "第 5 步：输入 <strong><code>:wq</code></strong> 并按回车 → 经由<strong>末行模式</strong>保存并完美退出！",
            ],
        ),
        example(
            "例题：VI 三模式切换简答题满分模板（华农 2017-2018 B 卷简答第 2 题）",
            r"""<p>列出 VI 的模式有哪些，每个模式的作用是什么，以及模式之间如何相互切换？</p>""",
            "按“① 先画三框状态转换图（标清双向箭头与中央叉号禁直通）+ ② 分点列明三模式名称与功能 + ③ 写清 4 条切换路径和 1 条禁止规则”的满分结构作答！",
            [
                "<strong>1. 三种模式及功能</strong>：<br>"
                "· <strong>命令模式（默认模式）</strong>：启动 VI 后直接进入，负责光标移动、删除、复制、粘贴、撤销等编辑调度操作；<br>"
                "· <strong>插入模式（编辑模式）</strong>：负责正常的正文字符录入与修改；<br>"
                "· <strong>末行模式（底线命令模式）</strong>：位于屏幕最底行，负责文件保存、退出、显示/取消行号、查找与批量替换、执行外部 Shell 命令。",
                "<strong>2. 模式间切换路径</strong>：<br>"
                "· 命令模式 → 插入模式：按 <code>i / I / a / A / o / O / s / S</code>（或按 <code>R</code> 进入替换模式）；<br>"
                "· 插入模式 → 命令模式：按 <strong><code>Esc</code></strong> 键；<br>"
                "· 命令模式 → 末行模式：按 <strong><code>:</code></strong>、<strong><code>/</code></strong> 或 <strong><code>?</code></strong>；<br>"
                "· 末行模式 → 命令模式：按 <strong><code>Esc</code></strong> 键，或按回车执行完末行命令后自动返回。",
                "<strong>3. 关键核心原则（必写采分点！）</strong>：<strong>插入模式与末行模式之间不能直接切换</strong>，必须先按 <code>Esc</code> 回到命令模式中转！",
            ],
            "【阅卷秘籍】哪怕题目没强制要求画图，顺手把上面的三角形/倒 V 形三框切换图画在旁边，老师一眼就能看到你掌握得滴水不漏！",
            tag="华农必考简答",
        ),
        warn(
            "关于 VI 模式切换的三大常见扣分点",
            [
                "<strong>扣分点 1：漏写 <code>/</code> 和 <code>?</code> 也能进入末行模式</strong>。很多同学只记得 <code>:</code> 进入末行模式，遇到选择题问“<code>?wq</code> 会不会引起模式切换”就犹豫了——记住 <code>:</code>、<code>/</code>、<code>?</code> 三个符号都会切进末行模式！",
                "<strong>扣分点 2：忘记写“插入模式与末行模式不能直接互转”</strong>。这是老师最看重的核心原则。",
                "<strong>扣分点 3：把在插入模式里直接敲 <code>:wq</code> 当成保存</strong>。如果在插入模式忘了按 <code>Esc</code> 就敲 <code>:wq</code>，屏幕上只会多出三个普通文字 <code>:wq</code>，根本不会退出！",
            ],
        ),
        tip(
            "名师速记口诀",
            "<strong>“命令模式是圆心，插末两头不相通；进插 <code>i/a/o/s</code> 大小写，进末 <code>: / ?</code> 三个符；不管身处哪一境，迷路狂按 <code>Esc</code> 回家门！”</strong>",
        ),
    ),
    section(
        "lnx-ch4-s2-3",
        "3. 末行模式常用操作",
        "先按 : / ? 进入",
        intuition(
            "屏幕最底下的“管理员命令栏”：存盘、逃生、标行号、批量搜改全靠它！",
            [
                "当你在命令模式下敲下冒号 <code>:</code>、斜杠 <code>/</code> 或问号 <code>?</code> 时，光标会瞬间跳到屏幕最底端（这就是它叫“末行模式 / 底线模式”的原因）。",
                "在这里敲的不是正文，而是给编辑器下达的“批处理指令”：想保存退出敲 <code>:wq</code>，把配置文件改乱了想装作无事发生立刻逃跑敲 <code>:q!</code>，想给代码标上行号方便排错敲 <code>:set nu</code>，想把 500 行配置里的所有 <code>localhost</code> 一键全换成 <code>127.0.0.1</code> 敲 <code>:%s/localhost/127.0.0.1/g</code>——一秒顶得上手工改半小时！",
            ],
        ),
        principle(
            "末行模式四大操作家族全解表",
            table(
                ["功能分类", "末行命令", "核心作用与真题辨析"],
                [
                    [
                        "<strong>保存与退出</strong><br>（选择题必考！）",
                        "<code>:w</code><br><code>:w 新文件名</code><br><code>:q</code><br><code>:q!</code><br><code>:wq</code> / <code>:x</code><br><code>:wq!</code>",
                        "· <code>:w</code>（write）保存不退出；<code>:w file2</code> 另存为；<br>"
                        "· <code>:q</code>（quit）退出（文件有未保存改动时会拒绝退出）；<br>"
                        "· <strong><code>:q!</code>：强制退出且不保存</strong>（放弃全部修改！两套真题全考！）；<br>"
                        "· <strong><code>:wq</code> 与 <code>:x</code></strong>：均能保存并退出（细微差别：<code>:x</code> 仅在文件有修改时才更新时间戳）；<br>"
                        "· <code>:wq!</code>：强制保存并退出（适用于 root 改只读文件）。",
                    ],
                    [
                        "<strong>行号显示</strong><br>（高频陷阱！）",
                        "<code>:set nu</code> / <code>:set number</code><br><code>:set nonu</code> / <code>:set nonumber</code><br><code>:nu</code> / <code>:number</code>",
                        "· <strong><code>:set nu</code> 或 <code>:set number</code></strong>：显示<strong>全文所有行</strong>的行号（真题考过！）；<br>"
                        "· <code>:set nonu</code>：取消显示所有行号；<br>"
                        "· <strong><code>:nu</code>（无 <code>set</code>）</strong>：仅临时显示<strong>光标当前这一行</strong>的行号！",
                    ],
                    [
                        "<strong>文本搜索</strong>",
                        "<code>/关键字</code><br><code>?关键字</code><br><code>n</code> / <code>N</code>",
                        "· <code>/word</code>：从光标处<strong>向下</strong>查找；<code>?word</code>：从光标处<strong>向上</strong>查找；<br>"
                        "· 找到后按 <code>n</code> 跳向同方向<strong>下一个</strong>匹配，按 <code>N</code> 跳向反方向<strong>上一个</strong>匹配。",
                    ],
                    [
                        "<strong>查找与替换</strong>",
                        "<code>:s/old/new</code><br><code>:s/old/new/g</code><br><code>:n,m s/old/new/g</code><br><code>:% s/old/new/g</code><br><code>:n,m d</code>",
                        "· <code>:s/old/new</code>：只替换<strong>当前行第 1 个</strong>匹配；<br>"
                        "· <code>:s/old/new/g</code>：替换<strong>当前行全部</strong>匹配（<code>g</code> = global）；<br>"
                        "· <code>:n,m s/old/new/g</code>：替换<strong>第 n 到 m 行</strong>的全部匹配；<br>"
                        "· <strong><code>:% s/old/new/g</code></strong>：<strong>全文全局替换</strong>（<code>%</code> 代表第 1 行到最后一行，等价 <code>1,$</code>；末尾加 <code>c</code> 可逐处确认）；<br>"
                        "· <code>:n,m d</code>：删除第 n 行到第 m 行。",
                    ],
                ],
            ),
        ),
        formula(
            "末行替换万能语法公式（一眼看懂任意替换题）",
            [
                "通用结构：<code>:[行范围]s/要找的旧串/替换的新串/[标志]</code>",
                "· <strong>行范围</strong>：省略 = 仅当前行；<code>5,10</code> = 第 5 到 10 行；<code>%</code>（或 <code>1,$</code>）= <strong>整篇文件所有行</strong>。",
                "· <strong>标志</strong>：省略 = 每行只改第 1 处；<code>g</code> = 每行全部命中都改；<code>c</code> = 每次替换前弹窗询问确认。",
            ],
        ),
        example(
            "例题：末行模式保存与行号高频真题（华农 A 卷 + 2020 B 卷连考）",
            r"""<p>（1）（A 卷第 12 题 / 2020 B 卷第 15 题）下列命令中，<strong>不能实现文件保存</strong>的是（&nbsp;&nbsp;&nbsp;&nbsp;）。<br>
            A. <code>:wq</code> &nbsp;&nbsp; B. <code>:w</code> &nbsp;&nbsp; C. <code>:x</code> &nbsp;&nbsp; D. <code>:q!</code></p>
            <p>（2）（2020 B 卷第 25 题）使 vi <strong>显示行号</strong>的命令是（&nbsp;&nbsp;&nbsp;&nbsp;）。<br>
            A. <code>:nu</code> &nbsp;&nbsp; B. <code>:set num</code> &nbsp;&nbsp; C. <code>:set nonu</code> &nbsp;&nbsp; D. <code>:set number</code></p>""",
            "记住两对关键对比：<code>:x</code> 能保存而 <code>:q!</code> 绝不保存；显示全篇行号必须带 <code>set</code> 且拼全 <code>number</code> 或缩为 <code>nu</code>（不是 <code>num</code>！）。",
            [
                "第（1）题：<code>:w</code>（保存）、<code>:wq</code>（保存并退出）、<code>:x</code>（保存并退出）都能保存文件；唯有 <code>:q!</code> 是强制退出且<strong>丢弃修改不保存</strong> → 选 <strong>D</strong>。",
                "第（2）题：A 项 <code>:nu</code> 只打印当前光标单行号；B 项 <code>:set num</code> 拼写错误（VI 只认 <code>nu</code> 或 <code>number</code>）；C 项 <code>:set nonu</code> 是取消行号；唯有 D 项 <code>:set number</code> 正确 → 选 <strong>D</strong>。",
            ],
            "【实战练习】在 VI 末行模式下，要把整个文件里所有的 <code>localhost</code> 替换成 <code>LOCALHOST</code>，应敲什么？答案：<code>:%s/localhost/LOCALHOST/g</code>！",
            tag="华农真题",
        ),
        warn(
            "末行模式三大隐蔽坑点",
            [
                "<strong>坑 1：不认识 <code>:x</code> 的作用</strong>。很多同学只认得 <code>:wq</code>，看到 <code>:x</code> 以为是“删除退出”就错选了它！记住 <strong><code>:x</code> 等价于保存并退出</strong>，命令模式下的大写 <strong><code>ZZ</code></strong> 同样也是保存并退出！",
                "<strong>坑 2：把 <code>:set num</code> 当成合法缩写</strong>。行号选项只有两种合法写法：最短 <strong><code>:set nu</code></strong> 或全拼 <strong><code>:set number</code></strong>，没有 <code>num</code>！",
                "<strong>坑 3：替换命令里漏掉 <code>%</code> 或 <code>g</code></strong>。<code>:s/a/b/g</code> 只改当前一行；<code>:%s/a/b</code> 全文每行只改第 1 个 <code>a</code>；只有 <code>:%s/a/b/g</code> 才是真正的全文全部替换！",
            ],
        ),
        tip(
            "名师速记口诀",
            "<strong>“保存三兄弟 <code>:w</code>、<code>:wq</code>、<code>:x</code>（加命令 <code>ZZ</code>），逃跑不存认 <code>:q!</code>；全篇行号 <code>:set nu/number</code>，别选 <code>:nu</code> 和 <code>:set num</code>；全文替换 <code>:%s/旧/新/g</code>！”</strong>",
        ),
    ),
    section(
        "lnx-ch4-s2-4",
        "4. 命令模式常用操作",
        "★ 选择题陷阱高发区",
        intuition(
            "VI 的“英语语法哲学”：动词 + 范围 = 无限组合；并牢记谁会让你“跳出命令模式”！",
            [
                "很多初学者觉得命令模式几十个按键根本背不下来，其实只要掌握了 VIM 的<strong>“动词 + 移动范围”语法</strong>，背 5 个键就能自动推导出 30 个命令！",
                "把 <code>d</code> 记作 <strong>delete（删除）</strong>，把 <code>y</code> 记作 <strong>yank（复制）</strong>，把 <code>gg</code> 记作“文件第 1 行”，<code>G</code> 记作“文件最后一行”，<code>$</code> 记作“行尾”，<code>w</code> 记作“一个词”。一拼装：<code>dgg</code> 就是“删到第 1 行”，<code>dG</code> 就是“删到最后一行”，<code>d$</code> 就是“删到行尾”，<code>dw</code> 就是“删一个词”！复制同理：<code>ygg</code>、<code>yG</code>、<code>yw</code>！",
                "而在华农期末考里，本节<strong>最阴险的考法</strong>只有一个主题：<strong>给你 4 个按键，问哪一个“会 / 不会引起 VI 工作模式切换”！</strong> 记住这个核心裁判标准就能一题不失！",
            ],
        ),
        principle(
            "命令模式四大操作体系 + 8 大插入入口全景表",
            table(
                ["操作分类", "核心快捷键", "精确功能说明", "是否切换模式？"],
                [
                    [
                        "<strong>光标移动</strong>",
                        "<code>h</code> 左 · <code>j</code> 下 · <code>k</code> 上 · <code>l</code> 右<br><code>0</code> 或 <code>^</code>（行首） · <code>$</code>（行尾）<br><strong><code>gg</code></strong>（首行首） · <strong><code>G</code></strong>（末行首） · <code>nG</code>（第 n 行）<br><code>w</code>/<code>e</code>/<code>b</code>（按单词） · <code>Ctrl+f/b</code>（翻整页） · <code>Ctrl+d/u</code>（半页）",
                        "纯光标移动定位，绝不修改文本。其中 <code>gg</code> 跳至第 1 行、<code>G</code> 跳至末行在选择题和清屏技巧中超高频！",
                        "<strong>否</strong><br>（留在命令模式）",
                    ],
                    [
                        "<strong>删除与恢复</strong>",
                        "<code>x</code> / <code>nx</code>（向后删 1/n 个字符）<br><code>dd</code> / <code>ndd</code>（删当前 1/n 行，实为剪切）<br><strong><code>dgg</code></strong>（删至首行） · <strong><code>dG</code></strong>（删至末行） · <code>dw</code> / <code>d$</code> / <code>d^</code><br><code>u</code>（撤销上步） · <code>U</code>（恢复整行） · <code>Ctrl+r</code>（重做）",
                        "<code>dd</code> 和 <code>dgg</code>、<code>dG</code> 删完内容后会把删除的文本暂存剪贴板；<strong>快速清空整个文件 = 先 <code>gg</code> 再 <code>dG</code>！</strong>",
                        "<strong>否</strong><br>（留在命令模式）",
                    ],
                    [
                        "<strong>复制与粘贴</strong>",
                        "<code>yy</code> / <code>nyy</code>（复制当前 1/n 行）<br><code>yw</code> / <code>y$</code> / <code>yG</code> / <code>ygg</code><br><code>p</code>（粘贴到光标后/下一行） · <code>P</code>（光标前/上一行）",
                        "<code>dd</code> 配合 <code>p</code> 即为剪切粘贴；<code>yy</code> 配合 <code>p</code> 即为复制粘贴。",
                        "<strong>否</strong><br>（留在命令模式）",
                    ],
                    [
                        "<strong>替换字符</strong><br>（★头号陷阱!）",
                        "<strong>小写 <code>r</code></strong>（或 <code>nr</code>）<br><strong>大写 <code>R</code></strong>",
                        "· <strong>小写 <code>r</code></strong>：只替换光标处的<strong>单个字符</strong>，敲完新字符后<strong>自动留在命令模式，不进入插入/替换模式</strong>！<br>· <strong>大写 <code>R</code></strong>：持续替换后续字符直到按 <code>Esc</code>，<strong>会切换至替换模式</strong>！",
                        "<code>r</code>：<strong>否！</strong><br><code>R</code>：<strong>是！</strong>",
                    ],
                    [
                        "<strong>8 大键切入插入模式</strong>",
                        "<code>i</code> / <code>I</code> · <code>a</code> / <code>A</code> · <code>o</code> / <code>O</code> · <code>s</code> / <code>S</code>",
                        "· <code>i</code> 光标<strong>左侧</strong>插入 · <code>I</code> <strong>行首</strong>插入；<br>"
                        "· <code>a</code> 光标<strong>右侧</strong>插入 · <code>A</code> <strong>行尾</strong>插入；<br>"
                        "· <code>o</code> 当前行<strong>下方</strong>开新行 · <code>O</code> <strong>上方</strong>开新行；<br>"
                        "· <code>s</code> 删当前<strong>字符</strong>并插入 · <code>S</code> 删当前<strong>整行</strong>并插入。",
                        "<strong>全部是！</strong><br>（切入插入模式）",
                    ],
                    [
                        "<strong>快捷存盘退出</strong>",
                        "<code>ZZ</code>（连按两次大写 Z）",
                        "课外补充高频操作：等同于末行模式 <code>:wq</code> / <code>:x</code>，直接保存并退出 VI。",
                        "直接退出 VI",
                    ],
                ],
            ),
        ),
        diagram(
            "大小写 8 键切入插入模式的空间位置示意图（光标正压在字母 X 上）",
            r"""
                        O (上方新建一整行并插入)
                 ┌───────────────────────────────────┐
   I (行首插入) ▶│  hello  [i◀] X [▶a]  world        │◀ A (行尾插入)
                 └───────────────────────────────────┘
                        o (下方新建一整行并插入)

   额外两键： s = 吃掉 [X] 这 1 个字符后进入插入模式
              S = 吃掉这一整行后进入插入模式
            """,
            "对比规律一目了然：<strong>小写管“光标脚下局部”，大写管“整行宏观位置（行首/行尾/上方/整行）”！</strong>",
        ),
        derivation(
            "考场“模式切换判断题” 1 秒裁判清单",
            [
                "<strong>会切入插入/替换模式</strong>：<code>i / I / a / A / o / O / s / S / R</code>（共 9 个，记死<strong>小写 <code>r</code> 不在里面！</strong>）。",
                "<strong>会切入末行模式</strong>：<code>:</code>（如 <code>:wq</code>）、<code>/</code>（向下搜）、<code>?</code>（如 <code>?wq</code> 向上搜）。",
                "<strong>绝不切换模式（始终留在命令模式）</strong>：全部光标移动（<code>hjkl</code>、<code>0</code>、<code>$</code>、<code>gg</code>、<code>G</code>）、全部删除/复制/粘贴/撤销（<code>x</code>、<code>dd</code>、<code>dgg</code>、<code>dG</code>、<code>yy</code>、<code>p</code>、<code>u</code>）以及<strong>小写 <code>r</code></strong>！",
            ],
        ),
        example(
            "例题：VI 模式切换真题三连杀（华农 A 卷第 13/14 题 + 2017 B 卷第 12 题）",
            r"""<p>（1）在 vi 的命令模式下，<strong>不能导致工作模式切换</strong>的是（&nbsp;&nbsp;&nbsp;&nbsp;）。<br>
            A. <code>dgg</code> &nbsp;&nbsp; B. <code>I</code> &nbsp;&nbsp; C. <code>/</code> &nbsp;&nbsp; D. <code>R</code></p>
            <p>（2）下列命令中，<strong>没有导致 vi 工作模式切换</strong>的是（&nbsp;&nbsp;&nbsp;&nbsp;）。<br>
            A. <code>:wq</code> &nbsp;&nbsp; B. <code>o</code> &nbsp;&nbsp; C. <code>gg</code> &nbsp;&nbsp; D. <code>?wq</code></p>
            <p>（3）下列命令中，<strong>不能使 vi 进入插入模式</strong>的是（&nbsp;&nbsp;&nbsp;&nbsp;）。<br>
            A. <code>a</code> &nbsp;&nbsp; B. <code>i</code> &nbsp;&nbsp; C. <code>o</code> &nbsp;&nbsp; D. <code>r</code></p>""",
            "对照“模式切换裁判清单”，逐个排查谁留在命令模式！",
            [
                "第（1）题：<code>I</code> 进插入模式，<code>/</code> 进末行模式，<code>R</code> 进替换模式；唯有 <code>dgg</code>（从当前行删到第 1 行）删完依然停留在命令模式 → 选 <strong>A</strong>。",
                "第（2）题：<code>:wq</code> 和 <code>?wq</code> 均先进入末行模式，<code>o</code> 进入插入模式；唯有 <code>gg</code>（跳到第 1 行）留在命令模式 → 选 <strong>C</strong>。",
                "第（3）题：<code>a/i/o</code> 都会切入插入模式；<strong>小写 <code>r</code></strong> 仅原地替换 1 个字符并留在命令模式，不会进入插入模式 → 选 <strong>D</strong>。",
            ],
            "【举一反三】如果把第（3）题的选项 D 换成 <code>dd</code> 或 <code>u</code> 或 <code>yy</code>，同样不会进插入模式；但如果换成 <code>s</code> 或 <code>S</code>，则会删除字符/整行并立刻进入插入模式！",
            tag="华农三连真题",
        ),
        warn(
            "命令模式三大高频失误",
            [
                "<strong>失误 1：把小写 <code>r</code> 和大写 <code>R</code> 混为一谈</strong>。再次强调：<strong>小 <code>r</code> 单替不切模式，大 <code>R</code> 连替切入替换模式！</strong>",
                "<strong>失误 2：忘记 <code>?</code> 也能切换末行模式</strong>。试卷里特意造出 <code>?wq</code> 迷惑你——虽然它不是退出，但 <code>?</code> 开头表示“向上搜索字符串 wq”，确实把 VI 切换到了末行模式！",
                "<strong>失误 3：把 <code>s</code> / <code>S</code> 当成“保存（save）”</strong>。在 VI 命令模式下，<code>s</code> 是 substitute（删掉当前字符后进入插入模式），<strong>不是保存！</strong>保存要在末行敲 <code>:w</code> 或命令模式敲 <code>ZZ</code>。",
            ],
        ),
        tip(
            "名师速记口诀",
            "<strong>“<code>gg</code> 顶头 <code>G</code> 到底，<code>dd</code> 删行 <code>yy</code> 抄，<code>p</code> 贴 <code>u</code> 撤 <code>ZZ</code> 存；小 <code>r</code> 换字不切模，大 <code>R</code> 换片才切模；八仙进插 <code>iIaAoOsS</code>，<code>: / ?</code> 进末行！”</strong>",
        ),
    ),
    section(
        "lnx-ch4-s2-5",
        "5. vi 与 Shell 交互、冲突处理与文本格式转换",
        "★ 录音重点提醒",
        intuition(
            "三个实战中 100% 会遇到的“救命场景”：写脚本查外部、崩溃留 .swp、Windows 传脚本报 ^M 错！",
            [
                "场景一：你在 VI 里写 Shell 脚本写到一半，突然想瞄一眼 <code>/etc/passwd</code> 里某用户的路径，难道非要保存退出 VI、查完再重新打开吗？不需要！直接在末行敲 <code>:! 命令</code> 就能当场调用 Shell，看完按回车无缝回到刚才那一行！",
                "场景二：你正在编辑 <code>out.txt</code>，突然宿舍断网 SSH 掉线，或者手欠开了两个窗口同时编辑同一个文件。等你再打开 <code>vi out.txt</code> 时，屏幕突然炸出一大段英文警告 <code>Found a swap file by the name \".out.txt.swp\"</code>！别慌，那是 VI 贴心创建的<strong>临时交换文件 <code>.*.swp</code></strong>，删掉它冲突立刻解除！",
                "场景三：这是新手写 Shell 脚本最容易抓狂的灵异事件——你在 Windows 记事本写好一个 <code>run.sh</code> 传到 Linux 上运行，明明语法全对，Bash 却莫名其妙报错 <code>/bin/bash^M: bad interpreter</code>！元凶就是<strong>Windows 和 Linux 的换行符长不一样</strong>！用 <strong><code>dos2unix</code></strong> 一秒洗干净！",
            ],
        ),
        principle(
            "VI 进阶交互、冲突排错与跨平台文本换行格式转换全解",
            table(
                ["专题", "底层机制与问题现象", "标准解决命令与必背要点"],
                [
                    [
                        "<strong>1. VI 与 Shell 交互</strong>",
                        "无需退出当前正在编辑的文件，在末行模式利用感叹号 <code>!</code> 临时呼出外部 Linux 命令或子 Shell。",
                        "· 执行单条外部命令：<strong><code>:! 命令</code></strong>（例如 <code>:!cat /etc/passwd | more</code>，执行完按任意键回 VI）；<br>"
                        "· 暂时切入交互式 Shell：<strong><code>:! /bin/bash</code></strong>（或 <code>:sh</code>），办完事敲 <code>exit</code> 或 <code>Ctrl+D</code> 返回 VI。",
                    ],
                    [
                        "<strong>2. VI 冲突处理（<code>*.swp</code>）</strong>",
                        "用 VI 打开文件 <code>out.txt</code> 时，会在同目录自动生成一个隐藏的临时交换文件 <strong><code>.out.txt.swp</code></strong>（用于防崩溃恢复）。正常退出时它会自动删除；若<strong>多窗口同时编辑</strong>或<strong>异常崩溃/强断电</strong>，残留的 <code>.swp</code> 文件就会触发重开报错。",
                        "· 确认无需恢复旧缓存时：先退出 VI，用 <code>ls -a</code> 找到隐藏文件，<strong>直接删除对应 <code>.*.swp</code> 文件</strong>（如 <code>rm -f .out.txt.swp</code>）即可恢复正常编辑；<br>"
                        "· 若需挽救崩溃前未保存的文字：按提示输入 <code>R</code>（Recover）恢复后再删 <code>.swp</code>。",
                    ],
                    [
                        "<strong>3. 文本格式转换</strong><br>（课堂录音重点！）",
                        "两大操作系统的“行尾换行符”编码不同：<br>"
                        "· <strong>Windows（DOS）</strong>：回车 + 换行 <strong><code>\\r\\n</code></strong>（在 Linux 下常显示为 <strong><code>^M^J</code></strong>，多出一个恼人的 <code>^M</code>）；<br>"
                        "· <strong>Linux / UNIX</strong>：仅使用单个换行符 <strong><code>\\n</code></strong>（显示为 <strong><code>^J</code></strong>）。",
                        "· <strong>Linux → Windows</strong>：<code>unix2dos 文件名</code>；<br>"
                        "· <strong>Windows → Linux</strong>：<code>dos2unix 文件名</code>；<br>"
                        "· <strong>保留原文件、另存转换结果（加 <code>-n</code>）</strong>：<br><code>unix2dos -n old.txt new.txt</code><br><code>dos2unix -n win.sh linux.sh</code>",
                    ],
                ],
            ),
        ),
        diagram(
            "Windows (CRLF) 与 Linux (LF) 文本换行符对比及转换示意图",
            r"""
  Windows 文本行尾：[hello world][^M][^J]   即 \r\n (CR + LF)
                         │        ▲
        dos2unix 清洗 ───┘        └─── unix2dos 添加
                         ▼        │
  Linux 文本行尾：  [hello world][^J]       即 \n   (仅 LF)
            """,
            "记忆窍门：英文里的 <strong><code>2</code> 谐音 <code>to</code></strong>！所以 <code>dos2unix</code> = DOS to UNIX（Windows 转 Linux），<code>unix2dos</code> = UNIX to DOS（Linux 转 Windows）！",
        ),
        derivation(
            "为什么 Windows 传到 Linux 的 Shell 脚本首行 <code>#!/bin/bash</code> 会报 <code>bad interpreter</code>？",
            [
                "在 Windows 里敲完 <code>#!/bin/bash</code> 按回车，文件实际存的字节是 <code>#!/bin/bash\\r\\n</code>。",
                "传到 Linux 上运行时，内核只把 <code>\\n</code> 当成行尾分隔符，于是内核以为你要找的解释器路径叫 <code>/bin/bash\\r</code>（屏幕显示为 <code>/bin/bash^M</code>）！",
                "硬盘上只有 <code>/bin/bash</code>，根本没有带 <code>^M</code> 的文件，于是立刻报错退出！执行一次 <strong><code>dos2unix 脚本名</code></strong> 剔除所有 <code>\\r</code>（<code>^M</code>），脚本瞬间恢复正常运行！",
            ],
        ),
        example(
            "例题：跨平台脚本报错排查与 VI 崩溃冲突排雷实战",
            r"""<p>某同学在实战中遇到以下两个典型问题，请分别给出精准原因和完整解决命令：</p>
            <ol>
            <li>在 Windows 下写好的 <code>deploy.sh</code> 上传到 Linux 并赋权 <code>chmod +x deploy.sh</code>，运行 <code>./deploy.sh</code> 时提示 <code>-bash: ./deploy.sh: /bin/bash^M: bad interpreter: No such file or directory</code>。如何保留原文件并生成一份可在 Linux 正常运行的新文件 <code>deploy_linux.sh</code>？</li>
            <li>编辑 <code>/tmp/config.ini</code> 时终端意外断开，重连后执行 <code>vi /tmp/config.ini</code> 提示存在交换文件冲突，且确认不需要恢复旧草稿，如何彻底消除提示？</li>
            </ol>""",
            "第 1 题锁定“Win → Linux + 另存新文件 <code>-n</code>”；第 2 题锁定“删除同目录隐藏交换文件 <code>.config.ini.swp</code>”。",
            [
                "第 1 题：原因在于 Windows 换行符为 <code>\\r\\n</code>（<code>^M^J</code>），导致 Linux 将 <code>^M</code> 误认为解释器名的一部分。用 <code>dos2unix -n</code> 转换另存并赋权："
                + code_block(r"""dos2unix -n deploy.sh deploy_linux.sh
chmod +x deploy_linux.sh
./deploy_linux.sh"""),
                "第 2 题：原因在于异常断开残留了隐藏交换文件 <code>/tmp/.config.ini.swp</code>。先退出 VI（按 <code>q</code>），查看并删除该交换文件即可："
                + code_block(r"""ls -a /tmp
rm -f /tmp/.config.ini.swp
vi /tmp/config.ini"""),
            ],
            "【举一反三】如果把 Linux 上生成的报表 <code>report.txt</code> 发给 Windows 同事用自带记事本打开，发现全挤在一行没有换行，就用 <code>unix2dos report.txt</code> 转换后再发送！",
            tag="实战排错精讲",
        ),
        warn(
            "本节三大高频易错点",
            [
                "<strong>坑 1：把 <code>unix2dos</code> 和 <code>dos2unix</code> 方向搞反</strong>。永远把 <code>2</code> 读作 <strong>to（转成）</strong>：转成 Linux 用 <code>dos2unix</code>，转成 Windows 用 <code>unix2dos</code>。",
                "<strong>坑 2：直接 <code>ls /tmp</code> 找不到 <code>.swp</code> 文件</strong>。交换文件以点 <code>.</code> 开头是隐藏文件（格式为 <code>.原文件名.swp</code>），必须用 <code>ls -a</code> 才能看见！",
                "<strong>坑 3：记混 <code>:!</code> 的感叹号位置</strong>。强制退出感叹号在后（<code>:q!</code>），调用外部 Shell 命令感叹号在前（<code>:! ls</code>）！",
            ],
        ),
        tip(
            "名师速记口诀",
            "<strong>“末行叹号 <code>:!</code> 调外壳，崩溃冲突删 <code>.*.swp</code>；Win 换行 <code>^M^J</code>，Linux 只留 <code>^J</code>，<code>dos2unix</code> 洗掉 <code>^M</code>，加 <code>-n</code> 另存不伤原！”</strong>",
        ),
    ),
]

# ============================================================================
# 第 6 章（ch=5）：网络诊断命令与 systemctl（6 节）
# ============================================================================

CH5_SECTIONS = [
    section(
        "lnx-ch5-syl",
        "本章考纲范围与高频焦点",
        "考纲定位",
        callout(
            "考试大纲原话（第 6 讲）",
            [
                "<code>ifconfig</code>、<code>ifup</code>、<code>ifdown</code>、<code>ping</code>、<code>netstat</code>、<code>service</code>、<code>chkconfig</code>、<code>systemctl</code>（选讲不考）",
                "网络配置文件的各自作用、设置静态 IP 方法",
                "开机自启动三种方式（选讲不考）",
            ],
        ),
        diagram(
            "第 6 章零基础学习地图与知识全景图",
            r"""
            [第 6 章：让 Linux 联网并优雅管理后台服务]
                                │
        ┌───────────────────────┼───────────────────────┬───────────────────┐
        ▼                       ▼                       ▼                   ▼
  ① 网络诊断命令          ② 服务管理命令          ③ 7大网络配置文件      ④ 开机自启动
  (netstat 高频必考)      (systemctl 最高频!)     (hosts/services定位)  (大纲不考了解)
        │                       │                       │                   │
  ifconfig / ifup/down    旧: service / chkconfig  ifcfg-xxx 静态IP      rc.local (+x)
  ping -c 4 (ICMP)        新: systemctl start      /etc/hosts (域名↔IP)  chkconfig
  netstat -ntlp (端口!)       systemctl enable★    /etc/services(端口!)  systemctl
  traceroute                  (立即起 vs 开机起!)  /etc/resolv.conf(DNS)
            """,
            "牢记课堂录音对考纲的关键纠偏：<strong><code>systemctl</code> 并非完全不考！只排除选讲的冷门子命令，<code>systemctl start/stop/restart/enable/disable</code> 这几个基础核心命令必考！</strong>",
        ),
    ),
    section(
        "lnx-ch5-s1",
        "本章考情定位（怎么考）",
        "考情定位",
        table(
            ["考情维度", "华农三套真题规律与复习策略"],
            [
                [
                    "<strong>题型与分值</strong>",
                    "<strong>主要在单选题中考察</strong>，每套卷固定占 <strong>1–2 道单选（1–2 分）</strong>，考点非常集中且重复率高！",
                ],
                [
                    "<strong>最高频必考</strong>",
                    "① <strong><code>systemctl enable</code>（开机自启）与 <code>systemctl start</code>（立即启动）的区分</strong>（以及旧版 <code>chkconfig on</code>）；② <strong><code>netstat</code> 查看端口占用</strong>；③ <code>/etc/services</code> 存服务名与端口号映射。",
                ],
                [
                    "<strong>低频 / 了解定位</strong>",
                    "7 个网络配置文件各自的一句话定位、静态 IP 关键字段（<code>BOOTPROTO</code>、<code>ONBOOT</code>、<code>IPADDR</code>）。",
                ],
                [
                    "<strong>明确不考（直接减负）</strong>",
                    "<code>systemctl</code> 标注“选讲”的进阶命令（<code>list-units</code>/<code>mask</code>/自定义 <code>.service</code>）、开机自启动三种方式的繁琐操作步骤、SSH 服务选讲。",
                ],
            ],
        ),
        tip(
            "本章 5 分钟必拿分清单",
            "锁死三道高频真题核心：① 查端口占用认 <strong><code>netstat</code></strong>；② 开机自启认 <strong><code>systemctl enable</code> / <code>chkconfig ... on</code></strong>；③ 服务名与端口映射认 <strong><code>/etc/services</code></strong>！",
        ),
    ),
    section(
        "lnx-ch5-s2-1",
        "1. 常用网络配置与诊断命令",
        "★ netstat 高频",
        intuition(
            "服务器连不上网了怎么办？用“望闻问切”四板斧 10 秒定位故障！",
            [
                "想象你在机房值班，突然有同事喊：“网页打不开了！”零基础新手往往手足无措，而老鸟运维只需要四步“望闻问切”就能精准定责：",
                "① <strong>看网卡和 IP 还在不在</strong>：敲 <strong><code>ifconfig</code></strong>（看自己有没有拿到 IP，网卡 <code>eth0/ens33</code> 有没有掉线，掉线了用 <code>ifup</code> 拉起来）；",
                "② <strong>测路通不通</strong>：敲 <strong><code>ping -c 4 目标IP</code></strong>（发几个 ICMP 探测包，看网络是不是断线了）；",
                "③ <strong>查路卡在哪一跳</strong>：敲 <strong><code>traceroute 目标</code></strong>（沿途每个路由器报到一次，看堵在校园网还是运营商）；",
                "④ <strong>查服务器门开没开、谁占着端口</strong>：敲 <strong><code>netstat -ntlp</code></strong>（看 80/21/22 端口到底有没有服务在监听，是不是被别的程序抢占了端口！）。",
            ],
        ),
        principle(
            "网络配置与诊断 5 大核心命令全解表",
            table(
                ["命令", "核心功能", "必背参数与高频真题示例", "考频"],
                [
                    [
                        "<strong><code>netstat</code></strong><br>（最高频！）",
                        "查看网络连接状态、路由表、接口统计与<strong>端口占用情况</strong>",
                        "王牌组合：<strong><code>netstat -ntlp | grep 端口号</code></strong>（如 <code>netstat -ntlp | grep 21</code>）<br>"
                        "· <code>-t</code>：TCP 协议 · <code>-u</code>：UDP 协议；<br>"
                        "· <strong><code>-l</code></strong>：listening 仅显示处于监听状态的服务端口；<br>"
                        "· <strong><code>-n</code></strong>：numeric 直接显示数字 IP 和端口，不做 DNS 反查（提速！）；<br>"
                        "· <strong><code>-p</code></strong>：program 显示占用该端口的进程 <strong>PID 和程序名</strong>；<br>"
                        "· <code>-a</code>：显示所有连线中的 Socket。（现代 CentOS 7 替代工具为 <code>ss -ntlp</code>）",
                        "<strong>★★★ 必考</strong>",
                    ],
                    [
                        "<strong><code>ifconfig</code></strong>",
                        "查看、启用/禁用网卡，或<strong>临时修改</strong> IP 与子网掩码",
                        "· <code>ifconfig</code>：查看已激活网卡的 IP、掩码、MAC 地址与收发包统计；<br>"
                        "· <code>ifconfig eth0 up</code> / <code>down</code>：启用 / 禁用网卡；<br>"
                        "· <code>ifconfig eth0 192.168.1.100 netmask 255.255.255.0</code>：<strong>临时生效</strong>，重启网络或重启系统后立即失效！（远程 SSH 下改 IP 会立刻断连）。",
                        "★★☆",
                    ],
                    [
                        "<strong><code>ifup</code> / <code>ifdown</code></strong>",
                        "读取配置文件激活或禁用指定网络接口",
                        "<code>ifup eth0</code>（激活网卡）、<code>ifdown eth0</code>（关闭网卡）。与 <code>ifconfig up/down</code> 不同，它会读取 <code>ifcfg-eth0</code> 配置文件。",
                        "★☆☆",
                    ],
                    [
                        "<strong><code>ping</code></strong>",
                        "基于 <strong>ICMP 协议</strong>测试本机与目标主机间的网络连通性与延迟",
                        "· <strong><code>ping -c 4 www.baidu.com</code></strong>（<strong><code>-c</code> 指定发包次数</strong>；注意 Windows 默认只 ping 4 次，而 <strong>Linux 默认无限发包</strong>，必须加 <code>-c</code> 或按 <code>Ctrl+C</code> 停止！）；<br>"
                        "· <code>-s</code> 指定数据包字节大小；<code>-t</code> 指定 TTL 生存时间。",
                        "★★☆",
                    ],
                    [
                        "<strong><code>traceroute</code></strong>",
                        "追踪数据包从本机到目标主机经过的每一跳路由器路径",
                        "<code>traceroute www.scau.edu.cn</code>（<code>-n</code> 直接显示 IP 不解析域名，<code>-v</code> 详细显示过程）。",
                        "★☆☆（常作干扰项）",
                    ],
                ],
            ),
        ),
        derivation(
            "解剖王牌运维命令 <code>netstat -ntlp</code> 的每一个字母",
            [
                "<code>-n</code>（Numeric）：直接打 <code>0.0.0.0:22</code> 而不是费劲去翻译域名和名字，执行快如闪电；",
                "<code>-t</code>（TCP）：聚焦 TCP 协议服务（如果要连 UDP 一起查就写成 <code>-ntulp</code>）；",
                "<code>-l</code>（Listen）：过滤掉海量客户端短连接，只看服务器正在“开门迎客”的监听端口；",
                "<code>-p</code>（PID/Program）：把背后干活的进程编号和名字（如 <code>1204/sshd</code>、<code>1850/vsftpd</code>）一并揪出来！",
            ],
        ),
        example(
            "例题：网络诊断命令真题辨析（华农 A 卷第 8 题）",
            r"""<p>为了查看<strong>端口占用情况</strong>，可以用（&nbsp;&nbsp;&nbsp;&nbsp;）命令。</p>
            <ul>
            <li>A. <code>netstat</code></li>
            <li>B. <code>ifconfig</code></li>
            <li>C. <code>ping</code></li>
            <li>D. <code>traceroute</code></li>
            </ul>""",
            "四板斧对号入座：查网卡 IP 用 <code>ifconfig</code>、测连通性用 <code>ping</code>、查路由跳数用 <code>traceroute</code>、查端口占用与网络连接状态唯一认准 <code>netstat</code>！",
            [
                "A 项 <code>netstat</code> 可通过 <code>netstat -ntlp</code> 清晰列出本机所有监听端口及占用进程 PID/名称，完全符合题意；",
                "B 项 <code>ifconfig</code> 只管网卡接口与 IP 配置；C 项 <code>ping</code> 只测连通性；D 项 <code>traceroute</code> 只测路由路径。",
                "故本题选 <strong>A</strong>。",
            ],
            "【实战延伸】如果题目要求检查 FTP（21 端口）是否已被监听，直接组合管道写：<code>netstat -ntlp | grep 21</code>！",
            tag="华农真题",
        ),
        warn(
            "网络诊断命令三大常见误区",
            [
                "<strong>误区 1：以为 <code>ifconfig</code> 改完 IP 就永久生效了</strong>。错！<code>ifconfig</code> 修改只保存在内存中，重启网络或机器即还原；永久静态 IP 必须写进 <code>/etc/sysconfig/network-scripts/ifcfg-xxx</code>！",
                "<strong>误区 2：Linux 下写脚本直接 <code>ping 192.168.1.1</code> 不加 <code>-c</code></strong>。Linux 的 <code>ping</code> 会永无止境地跑下去导致脚本卡死，脚本里务必加 <code>-c 4</code>！",
                "<strong>误区 3：用 <code>ifup vsftpd</code> 去启动网络服务</strong>。<code>ifup</code> / <code>ifdown</code> 只管<strong>物理/虚拟网卡接口</strong>（如 <code>eth0</code>），不管 <code>vsftpd</code>/<code>httpd</code> 这种应用服务！真题曾把 <code>ifup vsftdp</code> 当干扰项坑人！",
            ],
        ),
        tip(
            "名师速记口诀",
            "<strong>“查卡 <code>ifconfig</code>（临改重起空），测通 <code>ping -c</code>，查路 <code>traceroute</code>，查口占用认 <code>netstat -ntlp</code>（数字、TCP、监听、进程）！”</strong>",
        ),
    ),
    section(
        "lnx-ch5-s2-2",
        "2. 服务管理命令： service 、 chkconfig 与 systemctl",
        "★ 最高频核心",
        intuition(
            "“现在开灯（start）” vs “设定每天天黑自动亮灯（enable）”：一秒分清两大高频考点！",
            [
                "初学者学服务管理最容易混淆的两句话是：<strong>“我现在启动服务”</strong>和<strong>“我设置服务开机自启动”</strong>。韩顺平老师用一个开关灯的比喻就能让你永不再混：",
                "你走进教室，按墙上的开关把灯打开——这叫 <strong><code>start</code>（立即启动）</strong>，灯此刻亮了，但明天重新通电它不会自己亮；而你在总控定时面板里把“每天早上自动通电亮灯”勾上——这叫 <strong><code>enable</code>（设置开机自启动）</strong>，它管的是<strong>下次开机</strong>，勾完的这一秒灯本身并不会立刻亮！",
                "在老版 CentOS 6（SysV init 时代），这两件事由<strong>两个不同的命令</strong>分别管：<code>service</code> 管“现在启停”，<code>chkconfig</code> 管“开机自启”；而从 CentOS 7（<code>systemd</code> 时代）开始，系统把两位管家合并成了一位全能大总管——<strong><code>systemctl</code></strong>，不仅语法统一，还把过去串行慢吞吞的开机启动升级成了<strong>并行秒开</strong>！",
            ],
        ),
        diagram(
            "CentOS 6 (SysV init) → CentOS 7+ (systemd) 服务管理演进图",
            r"""
   【旧版 CentOS 6：两套命令分家管】           【新版 CentOS 7+：systemctl 一统天下】
   ┌─────────────────────────────────┐        ┌─────────────────────────────────────────┐
   │ 管“现在活不活”：                 │        │ systemctl start   服务名  (立即启动)     │
   │   service 服务名 start/stop/    │ ═════▶ │ systemctl stop    服务名  (立即停止)     │
   │                 restart/status  │        │ systemctl restart 服务名  (立即重启)     │
   ├─────────────────────────────────┤        │ systemctl status  服务名  (查看状态)     │
   │ 管“下次开机起不起”：             │        ├─────────────────────────────────────────┤
   │   chkconfig 服务名 on           │ ═════▶ │ systemctl enable  服务名  (开机自启 ★)   │
   │   chkconfig 服务名 off          │        │ systemctl disable 服务名  (禁开机自启)   │
   └─────────────────────────────────┘        └─────────────────────────────────────────┘
            """,
            "注意语法位置变化：旧版 <code>service</code> 是<strong>“服务名在前、动作在后”</strong>；新版 <code>systemctl</code> 变成了<strong>“动作在前、服务名在后”</strong>（如 <code>systemctl enable vsftpd.service</code>，其中 <code>.service</code> 后缀可省略）！",
        ),
        principle(
            "新旧服务管理命令完整映射表 & 考纲不考范围边界",
            callout(
                "课堂录音重点澄清（务必看清！）",
                "大纲写“<code>systemctl</code>（选讲不考）”<strong>绝不是整个 <code>systemctl</code> 都不考！</strong>它仅排除 PPT 里专门标了“(选讲)”的进阶子命令；而最核心的 <strong><code>systemctl start / stop / restart / status / enable / disable</code> 一定会考</strong>（2017 B 卷第 10 题已实锤直考 <code>systemctl enable vsftpd.service</code>）！",
            )
            + table(
                ["管理需求", "生效时间维度", "旧版命令（CentOS 6）", "新版命令（CentOS 7+，必考！）"],
                [
                    ["<strong>立即启动服务</strong>", "仅本次立即生效", "<code>service 服务名 start</code>", "<strong><code>systemctl start 服务名</code></strong>"],
                    ["<strong>立即停止服务</strong>", "仅本次立即生效", "<code>service 服务名 stop</code>", "<strong><code>systemctl stop 服务名</code></strong>"],
                    ["<strong>立即重启服务</strong>", "仅本次立即生效（改配置后必敲）", "<code>service 服务名 restart</code>", "<strong><code>systemctl restart 服务名</code></strong>"],
                    ["<strong>查看当前状态</strong>", "实时诊断", "<code>service 服务名 status</code>", "<code>systemctl status 服务名</code>"],
                    ["<strong>设置开机自启动</strong>", "<strong>下次开机生效</strong>（不会立即启动）", "<strong><code>chkconfig 服务名 on</code></strong>", "<strong><code>systemctl enable 服务名</code></strong>"],
                    ["<strong>禁止开机自启动</strong>", "<strong>下次开机生效</strong>（不会立即停止）", "<code>chkconfig 服务名 off</code>", "<strong><code>systemctl disable 服务名</code></strong>"],
                ],
            )
            + p("<strong>明确标注“选讲不考”（直接略过减负）：</strong><code>list-units</code>、<code>list-unit-files</code>、<code>is-active</code>、<code>is-enabled</code>、<code>mask/unmask</code>、<code>systemctl poweroff/reboot/suspend/hibernate</code>、手写自定义 <code>.service</code> 单元文件。"),
        ),
        derivation(
            "实战双保险：新装一个服务（如 <code>vsftpd</code>）想“现在就跑 + 以后重启也不掉”，怎么写？",
            [
                "第一步：让它立刻运行 → <code>systemctl start vsftpd</code>；",
                "第二步：让它加入开机自启名单 → <code>systemctl enable vsftpd</code>（底层其实是在 <code>/etc/systemd/system/multi-user.target.wants/</code> 下自动建一条指向服务单元文件的软链接！）；",
                "（拓展效率写法：新版 systemd 也支持一步合并 <code>systemctl enable --now vsftpd</code>，同时完成“立即启动 + 开机自启”！）",
            ],
        ),
        example(
            "例题：服务管理新旧版真题双杀（华农 2017 B 卷第 10 题 + 2020 B 卷第 24 题）",
            r"""<p>（1）（2017 B 卷第 10 题）能够<strong>设置 vsftpd 服务开机启动</strong>的命令是（&nbsp;&nbsp;&nbsp;&nbsp;）。<br>
            A. <code>systemctl enable vsftpd.service</code><br>
            B. <code>/etc/rc.d/init.d/network start</code><br>
            C. <code>systemctl start vsftpd.service</code><br>
            D. <code>ifup vsftdp</code></p>
            <p>（2）（2020 B 卷第 24 题）能够启动（配置开机启动）vsftpd 服务的命令是（&nbsp;&nbsp;&nbsp;&nbsp;）。<br>
            A. <code>ifconfig vsftpd up</code><br>
            B. <code>/etc/rc.d/init.d/network start</code><br>
            C. <code>chkconfig vsftpd on</code><br>
            D. <code>ifup vsftdp</code></p>""",
            "紧抓题干关键词与四项排除法：<code>ifconfig</code>/<code>ifup</code> 只管网卡，<code>network</code> 脚本只管网络服务，管 <code>vsftpd</code> 只有 <code>systemctl</code> 与 <code>chkconfig</code>！",
            [
                "第（1）题：题干问的是“<strong>设置开机启动</strong>”！C 项 <code>start</code> 仅代表此刻立即启动，不负责开机自启；唯有 A 项 <code>systemctl enable vsftpd.service</code> 才是设置开机自启 → 选 <strong>A</strong>。",
                "第（2）题：这是一道旧版 CentOS 6 背景考题，A/D 都是操作网卡的伪命令，B 项启动的是 <code>network</code> 而不是 <code>vsftpd</code>；唯一正确的服务管理命令是 C 项 <code>chkconfig vsftpd on</code> → 选 <strong>C</strong>。",
            ],
            "【对比领悟】仔细看这两道跨年度真题：2020 卷考的 <code>chkconfig vsftpd on</code> 和 2017 卷考的 <code>systemctl enable vsftpd.service</code> 本质是同一个知识点的新旧两个马甲！新旧对照表背熟，不管考哪一版都秒选！",
            tag="华农双套真题",
        ),
        warn(
            "服务管理三大高频踩坑",
            [
                "<strong>坑 1：把 <code>systemctl start</code> 错选成“开机自启”</strong>。永远记住：<code>start</code> 管<strong>当下</strong>，<code>enable</code> 管<strong>开机</strong>！",
                "<strong>坑 2：把 <code>systemctl</code> 动作和服务名顺序写反</strong>。写成 <code>systemctl vsftpd start</code> 会直接报错，必须<strong>先写动作、后写服务名</strong>！",
                "<strong>坑 3：看到大纲括号写“(选讲不考)”就把整节 <code>systemctl</code> 全跳过</strong>。大纲只排除了选讲高阶子命令，基础 6 连命令是真题常客！",
            ],
        ),
        tip(
            "名师速记口诀",
            "<strong>“<code>service</code> 改 <code>start/stop</code> 管眼下，<code>chkconfig on/off</code> 管开机；新版全归 <code>systemctl</code>，动词在前服务后：<code>start</code> 立刻跑，<code>enable</code> 下次开！”</strong>",
        ),
    ),
    section(
        "lnx-ch5-s2-3",
        "3. 网络配置文件的作用与设置静态 IP",
        "★ 低频，记住定位即可",
        intuition(
            "给 Linux 办“永久户口”：7 张网络档案卡，各自管什么一眼分明！",
            [
                "前面说过，用 <code>ifconfig</code> 改 IP 就像住酒店开临时房卡，一重启就作废。企业服务器必须拥有固定不变的<strong>静态 IP</strong>（不然明天服务器换了地址，全公司客户端就失联了！），这就得把地址白纸黑字刻进 <code>/etc</code> 下的配置文件里。",
                "大纲列了 7 个网络配置文件，听起来多，其实按“<strong>网卡身份卡 → 域名电话簿 → 服务端口表</strong>”三类归位，30 秒就能全部记住位置与作用！",
            ],
        ),
        principle(
            "Linux 7 大核心网络配置文件定位总表",
            table(
                ["配置文件路径", "一句话核心作用", "关键字段 / 示例", "真题考频"],
                [
                    [
                        "<strong><code>/etc/sysconfig/network-scripts/ifcfg-xxx</code></strong><br>（如 <code>ifcfg-eth0</code> / <code>ifcfg-ens33</code>）",
                        "各网卡的初始化与<strong>永久静态 IP 配置文件</strong>",
                        "<code>BOOTPROTO=static</code>（或 <code>none</code>）、<code>ONBOOT=yes</code>、<code>IPADDR</code>、<code>NETMASK</code>、<code>GATEWAY</code>、<code>DNS1</code>",
                        "★★☆ 实操重点",
                    ],
                    [
                        "<strong><code>/etc/sysconfig/network</code></strong>",
                        "系统启动时读取的<strong>全局网络基本配置</strong>",
                        "<code>NETWORKING=yes</code>、<code>HOSTNAME=...</code>、<code>GATEWAY=...</code>",
                        "★☆☆ 常见干扰项",
                    ],
                    [
                        "<strong><code>/etc/hosts</code></strong>",
                        "<strong>主机名 / 域名与 IP 地址的本地静态映射表</strong>（相当于私人通讯录）",
                        "<code>127.0.0.1 localhost</code><br><code>192.168.1.10 web1.scau.local</code>",
                        "★★☆ 常与 services 对比",
                    ],
                    [
                        "<strong><code>/etc/resolv.conf</code></strong>",
                        "<strong>DNS 域名服务器配置文件</strong>（告诉系统找不到时去问哪台 DNS）",
                        "<code>nameserver 8.8.8.8</code><br><code>nameserver 114.114.114.114</code>",
                        "★★☆",
                    ],
                    [
                        "<strong><code>/etc/host.conf</code></strong>",
                        "指定<strong>域名解析查询先后顺序</strong>",
                        "<code>order hosts, bind</code>（或 <code>order bind, hosts</code>：先查本地 hosts 还是先查 DNS）",
                        "★☆☆",
                    ],
                    [
                        "<strong><code>/etc/services</code></strong><br>（★ 真题直考！）",
                        "<strong>网络服务名与标准端口号（及 TCP/UDP 协议）的映射表</strong>",
                        "<code>ftp 21/tcp</code> · <code>ssh 22/tcp</code> · <code>telnet 23/tcp</code> · <code>http 80/tcp</code>",
                        "<strong>★★★ 必考！</strong><br>（2020 B 卷第 3 题）",
                    ],
                    [
                        "<strong><code>/etc/protocols</code></strong>",
                        "定义系统使用的<strong>网络互联协议及协议号</strong>",
                        "<code>ip 0</code> · <code>icmp 1</code> · <code>tcp 6</code> · <code>udp 17</code>",
                        "★☆☆ 常见干扰项",
                    ],
                ],
            ),
        ),
        diagram(
            "Linux 访问域名时的解析查询链",
            r"""
   输入 ping www.scau.edu.cn
         │
         ▼  ① 看 /etc/host.conf (决定先后顺序，通常先本地再 DNS)
   ┌─────┴──────────────────────────┐
   ▼                                ▼
  [② 查 /etc/hosts 本地映射表]  ──(查不到)──▶ [③ 读 /etc/resolv.conf 找 DNS 服务器解析]
            """,
            "改完静态 IP 配置文件 <code>/etc/sysconfig/network-scripts/ifcfg-xxx</code> 后并不会立刻生效，必须执行 <strong><code>systemctl restart network</code></strong>（或 <code>service network restart</code>）重启网络服务使配置生效！",
        ),
        principle(
            "静态 IP 核心配置字段逐行模板（/etc/sysconfig/network-scripts/ifcfg-ens33）",
            table(
                ["配置项写法", "含义与考场必知要点"],
                [
                    ["<code>TYPE=Ethernet</code>", "接口类型：以太网网卡"],
                    ["<code>BOOTPROTO=static</code>", "地址获取协议：<strong>静态固定 IP</strong>（也可写 <code>none</code>；若为 <code>dhcp</code> 则是动态自动获取）"],
                    ["<code>ONBOOT=yes</code>", "<strong>开机自动激活该网卡</strong>（漏改 <code>yes</code> 会导致重启后断网！）"],
                    ["<code>IPADDR=192.168.10.100</code>", "手动指定的静态 IPv4 地址"],
                    ["<code>NETMASK=255.255.255.0</code>", "子网掩码（CentOS 7 也可等价写成 <code>PREFIX=24</code>）"],
                    ["<code>GATEWAY=192.168.10.1</code>", "默认网关地址（出外网出口）"],
                    ["<code>DNS1=223.5.5.5</code>", "首选 DNS 域名解析服务器（重启网络后会自动同步写入 <code>/etc/resolv.conf</code>）"],
                ],
            ),
        ),
        derivation(
            "极易混淆的三张映射表一句话秒分",
            [
                "问<strong>“主机名/域名 ↔ IP 地址”</strong>映射 → 找 <strong><code>/etc/hosts</code></strong>（host = 主机）；",
                "问<strong>“网络服务名 ↔ 端口号”</strong>映射 → 找 <strong><code>/etc/services</code></strong>（service = 服务）；",
                "问<strong>“网络协议名 ↔ 协议号”</strong>映射 → 找 <strong><code>/etc/protocols</code></strong>（protocol = 协议）！",
            ],
        ),
        example(
            "例题：网络配置文件精准定位真题（华农 2020-2021 B 卷第 3 题）",
            r"""<p>为了要找到<strong>服务名和端口号</strong>的映射关系，需要查看（&nbsp;&nbsp;&nbsp;&nbsp;）。</p>
            <ul>
            <li>A. <code>/etc/hosts</code></li>
            <li>B. <code>/etc/services</code></li>
            <li>C. <code>/etc/protocols</code></li>
            <li>D. <code>/etc/sysconfig/network</code></li>
            </ul>""",
            "见词生义抓英文关键词：“服务名（service）”对应 <code>/etc/services</code>！",
            [
                "A 项 <code>/etc/hosts</code> 存的是主机名与 IP 映射，排除；",
                "B 项 <code>/etc/services</code> 专门存放常见网络服务名（如 http/ssh/ftp/telnet）与端口号（80/22/21/23）的对应关系，完全正确！",
                "C 项 <code>/etc/protocols</code> 存的是网络协议（TCP/UDP/ICMP）与协议号；D 项 <code>/etc/sysconfig/network</code> 是全局网络开关与主机名配置。",
                "故本题选 <strong>B</strong>。",
            ],
            "【举一反三】你可以用 <code>grep -w \"21/tcp\" /etc/services</code> 瞬间查出 21 号端口对应的是 <code>ftp</code>，用 <code>grep -w \"23/tcp\" /etc/services</code> 查出 23 号端口是 <code>telnet</code>！",
            tag="华农真题",
        ),
        warn(
            "静态 IP 与配置文件常见坑",
            [
                "<strong>坑 1：把 <code>/etc/hosts</code>、<code>/etc/services</code>、<code>/etc/protocols</code> 三者张冠李戴</strong>。记住英文词根一对一锁定，绝不会错。",
                "<strong>坑 2：配静态 IP 时忘了把 <code>BOOTPROTO=dhcp</code> 改成 <code>static</code> 或 <code>none</code>，或者 <code>ONBOOT=no</code> 没改 <code>yes</code></strong>，结果重启后网卡根本没起 IP！",
                "<strong>坑 3：改完 <code>ifcfg-xxx</code> 忘了重启网络服务</strong>。必须 <code>systemctl restart network</code> 才能让新静态 IP 生效。",
            ],
        ),
        tip(
            "名师速记口诀",
            "<strong>“<code>hosts</code> 对主机 IP，<code>services</code> 对服务端口，<code>protocols</code> 对协议号，<code>resolv.conf</code> 写 DNS；静态 IP 改 <code>ifcfg</code>，<code>static</code> 加 <code>ONBOOT=yes</code>，改完重启 <code>network</code>！”</strong>",
        ),
    ),
    section(
        "lnx-ch5-s2-4",
        "4. 开机自启动三种方式",
        "★ 大纲标注不考，了解名称即可",
        intuition(
            "为什么把这节减负成“1 分钟了解框架”？——看懂 Linux 开机自动跑程序的三种路子",
            [
                "虽然大纲明确标注“<strong>开机自启动三种方式（选讲不考）</strong>”，但作为一个合格的 Linux 使用者，当你自己写好一个监控脚本或网站程序、希望服务器断电重启后它能自动拉起来时，你一定会问：“我该把启动命令挂在哪里？”",
                "Linux 历史上先后演化出三条路子，就像往手机桌面加自启软件的“老中青三代方案”：最粗暴省事的“开机备忘录”（<code>/etc/rc.d/rc.local</code>）、CentOS 6 时代的“规范脚本登记处”（<code>chkconfig</code>）、以及现代 CentOS 7+ 的“标准化单元管家”（<code>systemctl</code>）！花 1 分钟看懂它们的名字和核心位置，既满足实战刚需，又绝不在不考点上浪费备考精力！",
            ],
        ),
        diagram(
            "Linux 系统开机自启动的三种方式演进全景",
            r"""
   [Linux 内核启动完成]
            │
            ├── 方式 1（最简易通用）：/etc/rc.d/rc.local
            │      把要跑的命令直接追加进文件末尾，★ 切记给 rc.local 和目标脚本都加 chmod +x ★
            │
            ├── 方式 2（CentOS 6 传统）：/etc/rc.d/init.d/ + chkconfig
            │      脚本放进 init.d/ 并含 # chkconfig 头 → chkconfig --add 服务 → chkconfig 服务 on
            │
            └── 方式 3（CentOS 7+ 现代标准）：/usr/lib/systemd/system/*.service + systemctl
                   编写 .service 单元文件放进标准目录 → systemctl daemon-reload → systemctl enable 服务
            """,
            "记住三组“目录 + 命令”的对应名字即可，大纲已明确不考具体的脚本头编写与 <code>.service</code> 单元语法。",
        ),
        principle(
            "三种开机自启动方式核心对比速览表",
            table(
                ["自启动方式", "适用时代 / 场景", "核心文件 / 目录位置", "关键生效步骤"],
                [
                    [
                        "<strong>方式 1：修改 <code>rc.local</code></strong>",
                        "临时跑一两条简单自定义命令或脚本",
                        "<code>/etc/rc.d/rc.local</code>（<code>/etc/rc.local</code> 是其软链接）",
                        "在末尾写入脚本绝对路径，并对 <strong><code>/etc/rc.d/rc.local</code> 和目标脚本都赋予 <code>+x</code> 执行权限</strong>（CentOS 7 默认关闭了它的 <code>x</code> 权限！）。",
                    ],
                    [
                        "<strong>方式 2：<code>chkconfig</code> 管理</strong>",
                        "传统 SysV init（CentOS 6 及以前）标准服务",
                        "<code>/etc/rc.d/init.d/</code>",
                        "将带 chkconfig 注释头的脚本放入 <code>init.d</code> 并加 <code>+x</code> → <code>chkconfig --add 名称</code> → <code>chkconfig 名称 on</code>。",
                    ],
                    [
                        "<strong>方式 3：<code>systemctl</code> 单元管理</strong>",
                        "现代 systemd（CentOS 7 及以后）官方推荐",
                        "<code>/usr/lib/systemd/system/</code>（或 <code>/etc/systemd/system/</code>）",
                        "创建 <code>xxx.service</code> 单元文件 → <code>systemctl daemon-reload</code> → <code>systemctl enable xxx.service</code>。",
                    ],
                ],
            ),
        ),
        derivation(
            "实战排错小常识：为什么在 CentOS 7 里往 <code>/etc/rc.local</code> 写了命令却开机没执行？",
            [
                "CentOS 7 以后，为了引导大家转向 <code>systemd</code>，官方默认移除了 <code>/etc/rc.d/rc.local</code> 的可执行权限（默认是 <code>644</code> 没有 <code>x</code>）。",
                "只要执行一次 <code>chmod +x /etc/rc.d/rc.local</code>（同时确保你自己的脚本也有 <code>+x</code>），它就会在开机收尾阶段正常执行！",
            ],
        ),
        example(
            "例题：三种方式名称与定位快测（10 秒自检）",
            r"""<p>简述在 Linux（CentOS 7）环境下配置自定义脚本开机自启动的三种方式名称，并指出采用 <code>rc.local</code> 方式时最容易忽略的一个权限操作。</p>""",
            "按“简易备忘录 → 传统 chkconfig → 现代 systemd”三步速答，强调 <code>+x</code> 权限。",
            [
                "<strong>三种方式名称</strong>：① 修改 <code>/etc/rc.d/rc.local</code> 文件；② 将脚本加入 <code>/etc/rc.d/init.d</code> 并使用 <code>chkconfig</code> 注册启用；③ 编写 <code>.service</code> 单元文件放入 <code>/usr/lib/systemd/system</code> 并使用 <code>systemctl enable</code> 启用。",
                "<strong>最易忽略的权限操作</strong>：使用 <code>/etc/rc.d/rc.local</code> 方式时，必须同时给 <code>/etc/rc.d/rc.local</code> 本身以及被调用的自定义脚本都添加可执行权限（<code>chmod +x</code>），否则开机不会触发执行。",
            ],
            "【备考定心丸】复习时记住这三行名字就算完全过关，省下来的时间重点攻克第 7 章 <code>stand-alone</code> vs <code>xinetd</code> 和第 8 章 Shell 脚本编程！",
            tag="了解速检",
        ),
        warn(
            "备考精力分配提醒",
            [
                "<strong>切勿死磕手写 <code>.service</code> 单元配置节（<code>[Unit]/[Service]/[Install]</code>）</strong>：大纲与课堂录音明确不考，考试绝不会让你默写 systemd 单元文件。",
                "<strong>注意符号链接关系</strong>：<code>/etc/rc.local</code> 是指向 <code>/etc/rc.d/rc.local</code> 的软链接，给权限时直接对真身 <code>/etc/rc.d/rc.local</code> 赋 <code>+x</code> 最稳妥。",
            ],
        ),
        tip(
            "名师速记口诀",
            "<strong>“开机自启三条路：简易 <code>rc.local</code> 别忘 <code>+x</code>，老派 <code>chkconfig</code> 放 <code>init.d</code>，现代 <code>systemctl</code> 靠 <code>enable</code>！”</strong>",
        ),
    ),
]
