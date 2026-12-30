# -*- coding: utf-8 -*-
"""
《Linux 操作系统》零基础教科书级精讲：第 7 章（stand-alone 与 xinetd 网络服务模式）& 第 8 章（Shell 程序设计）
对应 linux-os.json 中的 ch=6（5 节）与 ch=7（7 节），共 12 节。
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
# 第 7 章（ch=6）：stand-alone 与 xinetd 网络服务模式（5 节）
# ============================================================================

CH6_SECTIONS = [
    section(
        "lnx-ch6-syl",
        "本章考纲范围与高频焦点",
        "考纲定位",
        callout(
            "考试大纲原话（第 7 讲）",
            [
                "两个网络模式的区别与联系（含图），如何选择哪种？",
                "telnet 服务的配置过程、telnet 命令使用",
                "ftp 两种工作模式的区别与联系（含图）",
                "ftp 的配置过程、ftp 命令的使用",
            ],
        ),
        diagram(
            "第 7 章零基础学习地图与知识全景图",
            r"""
            [第 7 章：网络服务怎么接客？——全书性价比最高的必考大题！]
                                        │
            ┌───────────────────────────┼───────────────────────────┐
            ▼                           ▼                           ▼
     ① 两大服务模式原理图         ② 对比与选型原则             ③ Telnet & vsFTPd
     (三套卷 100% 必考简答!)     (必背 5–16 分采分点!)        (低频常识 + 端口/进程)
            │                           │                           │
     stand-alone:                访问量大/高并发/要快         Telnet: 23端口/明文/禁root
       独立守护 + 预创建子进程池    ──▶ 选 stand-alone         vsFTPd: 21端口/ps查进程
     xinetd (超级服务器):        访问量小/低频/省内存          FTP 主动(PORT 20连客)
       单进程监听多端口按需启停     ──▶ 选 xinetd              FTP 被动(PASV 客连>1024)
            """,
            "毫不夸张地说，第 7 章是整份期末试卷<strong>性价比最高的王牌章</strong>：内容极精炼，却在<strong>三套模拟真题的简答题里每一套都考了 <code>stand-alone</code> 与 <code>xinetd</code></strong>（甚至高达 16 分）！",
        ),
    ),
    section(
        "lnx-ch6-s1",
        "本章考情定位（怎么考）",
        "考情定位",
        table(
            ["考情维度", "华农三套真题规律与复习策略"],
            [
                [
                    "<strong>简答题 100% 必考！</strong>",
                    "<strong>以图解方式说明 <code>xinetd</code>（或对比 <code>stand-alone</code> 与 <code>xinetd</code>）工作模式，并说明选择原则</strong>。2017 B 卷、最新版 A 卷、2020 B 卷（高达 16 分！）<strong>三套卷全部考到</strong>！",
                ],
                [
                    "<strong>综合写命令大题联动</strong>",
                    "写命令大题高频考查看 <code>vsftpd</code> 或 <code>xinetd</code> 进程信息：<code>ps -ef | grep vsftpd</code>、<code>ps -ef | grep xinetd</code>。",
                ],
                [
                    "<strong>极低频 / 减负区域</strong>",
                    "<code>telnet</code> 与 <code>vsftpd</code> 冗长的配置文件逐行编写、FTP 上机实验步骤几乎不考，只需记牢默认端口（23 / 21）、安全性与 PORT/PASV 一句话区别。",
                ],
            ],
        ),
        tip(
            "10 分钟锁定 6–16 分满分的秘诀",
            "拿张白纸把 <strong>7.1 两张工作原理框图</strong>手绘默画 2 遍，把 <strong>7.2 的 4 维对比表与选择原则</strong>背熟，这道全书头号必考简答题就稳稳装进口袋！",
        ),
    ),
    section(
        "lnx-ch6-s2-1",
        "1. 两种网络服务工作模式的原理图解",
        "★ 简答题必考核心",
        intuition(
            "“24 小时站岗的专属贴身保镖（stand-alone）” vs “小区总台按需派单的超级物业管家（xinetd）”",
            [
                "Linux 服务器上往往装了几十种网络服务：网站（Apache）、域名（Bind）、邮件（Sendmail）、远程登录（Telnet）、文件传输（FTP）……如果每个服务都 24 小时占着一大块内存死守在那里，哪怕半个月都没人访问一次 Telnet，内存也会被活活吃光！但如果全都不提前启动，双十一每秒一万个人涌进来访问网站，临时启动进程又会卡成 PPT！",
                "为了解决<strong>“响应速度”与“内存资源”</strong>的矛盾，Linux 设计了两种截然不同的服务托管模式：",
                "① <strong>独立守护进程模式（<code>stand-alone</code>，“专属贴身保镖”）</strong>：像豪华酒店门口 24 小时常驻的专职迎宾团队（Apache 等），自己独立监听专属端口，甚至<strong>提前雇好一批空闲子进程（进程池）随时待命</strong>！客人一敲门，迎宾毫秒级冲上去接待，<strong>响应极快</strong>；缺点是没客人时他们也得发工资（<strong>空闲时常驻消耗内存与 CPU 资源</strong>）。",
                "② <strong>超级服务器模式（<code>xinetd</code>，“物业总台超级管家”）</strong>：英文叫 <strong>Internet Super-Server</strong>！全楼只雇<strong>1 个 <code>xinetd</code> 总台保安</strong>，同时盯着十几个冷门服务的端口电话（如 23 号 Telnet、21 号低频 FTP 等）。平时那些冷门服务的员工都在家睡觉（<strong>零内存占用！</strong>）；只有当真有客人拨打 23 号端口时，<code>xinetd</code> 才立刻打电话<strong>动态叫醒（fork/启动）</strong>对应的 Telnet 服务进程来接待，接待完客人立刻把进程销毁释放内存！",
            ],
        ),
        diagram(
            "图 A：独立守护进程模式（stand-alone）标准原理框图（考场照此手绘！）",
            r"""
                                 ┌───────────────────────────────────────────────┐
                                 │              Linux 服务器 (Server)            │
  ┌──────────┐   请求 80 端口     │  ┌─────────────────────┐                      │
  │ 客户端 1 ├───────────────────┼─▶│  Apache 主守护进程   │──▶ [预创建子进程 1]   │
  └──────────┘                   │  │  (常驻内存，单独监听) │──▶ [预创建子进程 2]   │
  ┌──────────┐   请求 80 端口     │  └─────────────────────┘──▶ [预创建子进程 3]   │
  │ 客户端 2 ├───────────────────┼──────────┘                   (进程池随时待命!)  │
  └──────────┘                   │                                               │
  ┌──────────┐   请求 53 端口     │  ┌─────────────────────┐                      │
  │ 客户端 3 ├───────────────────┼─▶│  Bind 主守护进程     │──▶ [独立处理请求]     │
  └──────────┘                   │  │  (常驻内存，单独监听) │                      │
                                 │  └─────────────────────┘                      │
                                 └───────────────────────────────────────────────┘
            """,
            "<strong>典型代表：</strong>Web 服务器 <strong>Apache（httpd）</strong>、邮件服务器 <strong>Sendmail</strong>、域名服务器 <strong>Bind</strong>。核心关键词：<strong>各自独立主进程、常驻内存、预先创建子进程池、响应极快</strong>！",
        ),
        diagram(
            "图 B：基于 xinetd 的超级服务器模式标准原理框图（三套卷全考，必须会默画！）",
            r"""
                                 ┌─────────────────────────────────────────────────────────┐
                                 │                  Linux 服务器 (Server)                  │
  ┌──────────┐  请求端口 A        │  ┌──────────────────────────┐                           │
  │ 客户端 1 ├───────────────────┼─▶│                          │  动态启动/派发            │
  └──────────┘                   │  │   xinetd 超级服务器主进程 │ ────────────▶ [服务 A 进程]│
  ┌──────────┐  请求端口 B        │  │  (Internet Super-Server) │                           │
  │ 客户端 2 ├───────────────────┼─▶│                          │  动态启动/派发            │
  └──────────┘                   │  │  ★ 单个主进程统一监听     │ ────────────▶ [服务 B 进程]│
  ┌──────────┐  请求端口 C        │  │    多个指定服务端口列表 ★ │                           │
  │ 客户端 3 ├───────────────────┼─▶│                          │  (无请求时不启动，省内存) │
  └──────────┘                   │  └──────────────────────────┘ ──── - - - ─▶ [服务 C (休眠)]
                                 └─────────────────────────────────────────────────────────┘
             ◀═══════════════════ 服务进程处理完毕后直接响应客户端并释放销毁 ═══════════════════
            """,
            "画 <code>xinetd</code> 图时务必画出三个层次并标上文字：① 左侧<strong>多个客户端</strong>；② 中间<strong>唯一一个 <code>xinetd</code> 主进程（统一监听端口列表）</strong>；③ 右侧<strong>按需动态启停的 A/B/C 各独立服务进程</strong>！",
        ),
        principle(
            "两大工作模式核心机理精炼要点",
            ul(
                [
                    "<strong><code>stand-alone</code>（独立守护进程模式）机理</strong>：① 每个网络服务各自运行一个常驻内存的主守护进程，单独监听自己绑定的端口；② 为应对高并发，常<strong>预先创建一批子进程（进程池）</strong>等候连接，因此<strong>大幅提高响应速度</strong>；③ 缺点在于即便没有客户端访问，常驻进程和预创建子进程仍持续占用较多系统内存与资源。",
                    "<strong><code>xinetd</code>（超级服务器模式）机理</strong>：① 别称 <strong>Internet Super-Server</strong>，全系统仅常驻<strong>单个 <code>xinetd</code> 主进程</strong>，根据配置统一监听多个指定服务端口；② 当某端口收到客户端连接请求时，<code>xinetd</code> 识别目标端口号，<strong>动态唤醒并启动对应的服务进程</strong>去处理请求，服务结束后自动回收资源；③ 优点是<strong>极大降低空闲开销、节省系统资源</strong>；缺点是若遇到高并发频繁请求，反复创建/销毁服务进程会导致<strong>系统性能急剧下降、响应变慢</strong>。",
                ]
            ),
        ),
        derivation(
            "手绘 <code>xinetd</code> 工作流程的 4 步逻辑链（边画边写绝不卡壳）",
            [
                "<strong>① 启动监听</strong>：系统启动 <code>xinetd</code> 主进程，读取 <code>/etc/xinetd.d/</code> 下各托管服务配置，统一监听对应的多个端口；",
                "<strong>② 请求抵达</strong>：客户端向服务器的某特定端口（如 23 号 Telnet 端口）发起网络连接请求；",
                "<strong>③ 动态派发</strong>：<code>xinetd</code> 捕获请求后查端口表，动态创建并启动对应服务进程（如 <code>in.telnetd</code>），把连接移交给它处理；",
                "<strong>④ 响应回收</strong>：该服务进程与客户端交互完成任务后退出销毁，释放内存；<code>xinetd</code> 继续留守总台等待下一次敲门。",
            ],
        ),
        example(
            "例题：简答题原题实战（华农 2017 B 卷简答第 3 题 / A 卷简答第 3 题）",
            r"""<p>以图解方式说明 <code>xinetd</code> 工作模式，并说明选择该工作模式的原则。</p>""",
            "三段式满分结构：① 清晰画出上方“图 B（客户端 ↔ <code>xinetd</code> 单主进程监听多端口 ↔ 动态启停 A/B/C 服务进程）”；② 3 句话写清工作原理与优缺点；③ 精准点出适用场景与反面对比。",
            [
                "<strong>① 原理图解</strong>：按上方图 B 绘制左（客户端请求不同端口）、中（单个 <code>xinetd</code> 主进程统一监听多端口列表）、右（按端口号动态启停的 A/B/C 服务进程），标出“请求流向”与“动态派发”。",
                "<strong>② 工作原理</strong>：<code>xinetd</code> 被称为超级服务器（Internet Super-Server），系统只常驻一个 <code>xinetd</code> 主进程来统一监听多个指定服务端口；当收到某端口的连接请求时，才动态创建并启动对应的后台服务进程处理任务，处理完毕即释放资源，从而节省空闲时的内存与系统开销。",
                "<strong>③ 选择原则</strong>：适用于<strong>访问量小、不经常使用、并发连接数少</strong>、对瞬间响应速度要求不高的网络服务（如 Telnet、低频 FTP）；相反，访问量大、高并发、要求极速响应的服务（如 Apache、Bind）不能选 <code>xinetd</code>，而应选 <code>stand-alone</code> 模式。",
            ],
            "【16 分升级版应对（2020 B 卷简答第 4 题）】如果题目要求<strong>同时图解 <code>xinetd</code> 和 <code>stand-alone</code> 两种工作模式并说明选择原则</strong>，只需把图 A 和图 B 上下或左右并排画出，再配上 7.2 节的 4 维对比与双向选型原则，稳拿 16 分满分！",
            tag="三套卷必考王牌",
        ),
        warn(
            "画图与答题三大扣分雷区",
            [
                "<strong>雷区 1：只写文字不画图</strong>。题干明晃晃写着“<strong>以图解方式说明</strong>”，不画框图至少直接扣掉一半分数！",
                "<strong>雷区 2：把 <code>xinetd</code> 画成“每个端口配一个 <code>xinetd</code> 进程”</strong>。大错特错！<code>xinetd</code> 的精髓就是<strong>单个主进程统一监听多个端口</strong>！",
                "<strong>雷区 3：忘记写“典型代表例子”</strong>。答 <code>stand-alone</code> 顺手举 <strong>Apache / Sendmail / Bind</strong>，答 <code>xinetd</code> 顺手举 <strong>Telnet</strong>，专业度瞬间拉满！",
            ],
        ),
        tip(
            "名师速记口诀",
            "<strong>“<code>stand-alone</code> 独立站岗预建池，花内存换极速（Apache/Bind）；<code>xinetd</code> 单兵总管盯多口，按需叫醒省内存（Telnet），高并发就崩盘！”</strong>",
        ),
    ),
    section(
        "lnx-ch6-s2-2",
        "2. 两者对比与选择原则",
        "★ 必背答题要点",
        intuition(
            "一分钟学会像架构师一样做权衡：在“花内存买速度”和“省内存接受慢启动”之间精准拍板！",
            [
                "计算机世界里没有完美的免费午餐，几乎所有架构设计都是 <strong>时间（响应速度）</strong> 与 <strong>空间（内存开销）</strong> 的折中（Trade-off）。",
                "假设学校教务处的选课网站（每秒几千人狂点刷新），你敢用 <code>xinetd</code> 每次有人点一下才临时启动一个 Web 服务进程吗？服务器 3 秒就卡死宕机了！必须用 <code>stand-alone</code> 常驻进程池顶住洪峰！反过来，一台内网服务器上的远程诊断工具（一个月管理员才用两次），如果 24 小时常驻占着几百 MB 内存就纯属浪费，交给 <code>xinetd</code> 按需唤醒再合适不过！",
            ],
        ),
        principle(
            "stand-alone vs xinetd 六大维度终极对比表（简答题直接背诵！）",
            table(
                ["对比维度", "<code>stand-alone</code>（独立守护进程）", "<code>xinetd</code>（超级服务器托管）"],
                [
                    ["<strong>端口监听方式</strong>", "每种服务各自运行独立主进程，单独监听自己的特定端口", "由<strong>唯一一个 <code>xinetd</code> 主进程</strong>统一监听多个托管服务端口"],
                    ["<strong>内存与系统开销</strong>", "空闲时也常驻内存并维护子进程池，<strong>占用较多系统资源</strong>", "无请求时不启动实际服务进程，<strong>极大节省内存与系统开销</strong>"],
                    ["<strong>响应速度</strong>", "子进程已预先创建待命，<strong>响应速度极快</strong>", "收到请求才动态启动进程，存在一定启动延迟，响应较慢"],
                    ["<strong>高并发表现</strong>", "<strong>极适合高并发、大流量访问</strong>", "高并发下频繁启停进程会导致<strong>系统性能严重下降</strong>"],
                    ["<strong>典型代表服务</strong>", "Web（<strong>Apache</strong>）、邮件（<strong>Sendmail</strong>）、域名（<strong>Bind</strong>）、数据库", "<strong>Telnet</strong>、低频 TFTP / 内部低频 FTP 等"],
                    ["<strong>选择原则（★ 必背）</strong>", "<strong>访问量大、经常高并发、对响应速度要求高</strong>的服务", "<strong>访问量小、不经常使用、并发连接少</strong>、需节约资源的服务"],
                ],
            )
            + callout(
                "xinetd 的附加治理优势（拓展加分项，了解即可）",
                "相比早期简陋的 <code>inetd</code>，增强版 <code>xinetd</code> 还自带一系列实用安全与运维能力：同时支持 TCP/UDP/RPC 服务管理、<strong>基于时间段的访问控制</strong>（如只允许工作日 9:00–18:00 访问）、详尽日志与大小限制、<strong>防止 DoS 拒绝服务攻击</strong>、限制同类型服务最大并发数、绑定内网私有接口以及充当简单代理。",
            ),
        ),
        diagram(
            "服务器选型三步决策树（拿到任何服务一秒判断模式）",
            r"""
                        [待部署的网络服务]
                                │
             是否每天高频访问 / 经常高并发 / 要求毫秒响应？
                      ╱                   ╲
                   是                       否
                  ╱                           ╲
                 ▼                             ▼
       选 stand-alone 模式               选 xinetd 模式
     (常驻内存 + 预创建子进程)         (单进程监听多端口 + 按需启停)
     例: Apache / Bind / Sendmail     例: Telnet / 低频调试服务
            """,
            "考试写选择原则时，务必<strong>正反两面都写完整</strong>：说明什么时候选 <code>stand-alone</code>，同时也说明什么时候选 <code>xinetd</code>！",
        ),
        derivation(
            "为什么高并发场景下 <code>xinetd</code> 会导致性能雪崩？",
            [
                "在 Linux 中，创建一个新进程（<code>fork</code> + <code>exec</code>）需要分配内存页表、加载可执行程序、初始化环境变量与文件描述符，耗时远高于直接唤醒进程池里现成的空闲进程。",
                "若 1 秒内涌入 1000 个并发请求，<code>xinetd</code> 会被迫连续 1000 次冷启动和销毁服务进程，CPU 绝大部分算力全部耗费在进程创建与上下文切换上，真正用来处理业务的时间寥寥无几，系统瞬间卡死。",
            ],
        ),
        example(
            "例题：架构选型情景判断 + 16 分对比大题模板（2020-2021 B 卷简答第 4 题）",
            r"""<p>（1）判断以下 3 个服务分别应该优先选择 <code>stand-alone</code> 还是 <code>xinetd</code> 模式，并简述理由：<br>
            ① 承载双十一抢购流量的 Apache Web 服务器；② 每周仅运维检查一次的内网 Telnet 服务；③ 每秒处理上万次域名解析请求的 Bind DNS 服务器。</p>
            <p>（2）总结 16 分大题“图解并对比两种模式及选择原则”的采分清单。</p>""",
            "紧抓“流量大小 + 并发高低 + 响应要求”三指标，对照决策树逐一给出结论与原理理由。",
            [
                "第（1）题判断：<br>"
                "① Apache Web 服务器（高并发、访问量大、要求低延迟响应）→ 选 <strong><code>stand-alone</code></strong>（预创建子进程池极速响应）；<br>"
                "② 内网低频 Telnet（访问量极小、几乎无并发）→ 选 <strong><code>xinetd</code></strong>（平时不占内存，按需唤醒省资源）；<br>"
                "③ Bind DNS 服务器（超高频并发解析、要求毫秒级返回）→ 选 <strong><code>stand-alone</code></strong>。",
                "第（2）题 16 分满分采分清单（缺一不可）：<br>"
                "① 画出 <code>stand-alone</code> 原理图（4 分）+ 画出 <code>xinetd</code> 原理图（4 分）；<br>"
                "② 列出监听方式、资源开销、响应与并发性能三大核心区别（4 分）；<br>"
                "③ 写全双方选择原则并配典型代表例子 Apache/Bind vs Telnet（4 分）。",
            ],
            "【自检口令】合上书自己默背一遍“访问量大、经常并发、要求响应快 → stand-alone；访问量小、不常使用、并发少 → xinetd”，流利说出来就过关了！",
            tag="16 分大题模板",
        ),
        warn(
            "对比作答两大常见失分点",
            [
                "<strong>失分点 1：把两者的优缺点张冠李戴</strong>。千万别写反成“<code>xinetd</code> 响应快、占内存多”！记住 <strong><code>xinetd</code> = 省资源但怕高并发</strong>，<strong><code>stand-alone</code> = 耗内存但扛高并发</strong>。",
                "<strong>失分点 2：把 <code>vsftpd</code> 说成“只能用某一种模式”</strong>。实际上 <code>vsftpd</code>（FTP 服务）非常灵活，<strong>既可以运行在 <code>stand-alone</code> 模式，也可以托管在 <code>xinetd</code> 模式</strong>，取决于你的服务器访问量大小！",
            ],
        ),
        tip(
            "名师速记口诀",
            "<strong>“高频并发要快选独立（<code>stand-alone</code>），低频冷门省钱找总管（<code>xinetd</code>）；独立烧内存换速度，总管省内存怕挤爆！”</strong>",
        ),
    ),
    section(
        "lnx-ch6-s2-3",
        "3. Telnet 与 vsFTPd 基础认知",
        "低频，记核心常识",
        intuition(
            "两大经典老牌网络服务：透明明信片（Telnet 23）与双车道快递站（FTP 21/20）",
            [
                "<strong>Telnet（23 端口）</strong>是最古老的远程登录协议，好比寄一张<strong>不装信封的明信片</strong>——你的用户名、密码和敲的每条命令在网线上全是<strong>明文裸奔</strong>！抓包工具一抓一个准，所以今天被全程加密的 <strong>SSH（22 端口）</strong>全面取代，且 Linux 的 Telnet 出于安全保护<strong>默认禁止 <code>root</code> 直接远程登录</strong>（只能先登普通用户再 <code>su</code> 提权）。",
                "<strong>FTP（File Transfer Protocol，代表软件 <code>vsFTPd</code>）</strong>专门负责传文件，特别之处在于它有<strong>两条连接通道</strong>：一条“指挥专线”（固定 <strong>21 端口</strong>，只传登录、列目录、切路径等命令），另一条“运货卡车通道”（专门搬运文件数据）。卡车通道到底由谁先拨号连谁，就分出了大纲里提到的<strong>主动模式（PORT）</strong>和<strong>被动模式（PASV）</strong>！",
            ],
        ),
        diagram(
            "FTP 主动模式 (PORT) vs 被动模式 (PASV) 握手流向对比图",
            r"""
   【主动模式 PORT：服务器用 20 端口“主动”去敲客户端的门】
    客户端 (随机端口 N)  ──────① 连接控制端口 21，告知 PORT N+1 ──────▶ 服务器 (21 端口)
    客户端 (数据端口 N+1) ◀═════② 服务器从 20 端口主动反连传输数据 ═════ 服务器 (20 端口)
    (★ 缺陷：若客户端在宿舍路由器/防火墙后，服务器反连常被防火墙拦死！)

   【被动模式 PASV：服务器被动打开 >1024 随机端口 P，等客户端主动连进来】
    客户端 (随机端口 N)  ──────① 连接控制端口 21，发送 PASV 请求 ──────▶ 服务器 (21 端口)
    客户端 (随机端口 N)  ◀─────② 服务器回复：我开了高位端口 P (>1024) ── 服务器 (21 端口)
    客户端 (端口 N+1)    ══════③ 客户端主动连接服务器端口 P 传数据 ════▶ 服务器 (端口 P >1024)
    (★ 优势：两条连接都由客户端向外发起，轻松穿透客户端防火墙！)
            """,
            "记住“主动/被动”都是以<strong>服务器（Server）的视角</strong>来命名的：服务器主动从 20 端口去连客户端 = 主动模式（PORT）；服务器被动开端口等客户端来连 = 被动模式（PASV）！",
        ),
        principle(
            "Telnet 与 vsFTPd 核心考点速查表",
            table(
                ["对比项", "Telnet 服务", "vsFTPd（FTP 文件传输服务）"],
                [
                    ["<strong>默认端口</strong>", "<strong><code>23</code></strong>（TCP）", "控制端口 <strong><code>21</code></strong>（主动数据端口 <code>20</code>）"],
                    ["<strong>运行模式</strong>", "默认托管在 <strong><code>xinetd</code></strong> 下（低频服务）", "<strong><code>stand-alone</code> 与 <code>xinetd</code> 均可</strong>"],
                    ["<strong>安全性特点</strong>", "<strong>明文传输</strong>（不安全，默认禁用）；<strong>默认禁止 <code>root</code> 直接远程登录</strong>", "支持匿名用户（<code>ftp</code> / <code>anonymous</code>）与本地用户登录"],
                    ["<strong>核心配置文件</strong>", "<code>/etc/xinetd.d/telnet</code>（重启靠 <code>systemctl restart xinetd</code>）", "均在 <code>/etc/vsftpd/</code> 下：<code>vsftpd.conf</code>（主配置）、<code>ftpusers</code>（<strong>绝对黑名单</strong>）、<code>user_list</code>"],
                    ["<strong>高频排查/操作命令</strong>", "<code>telnet IP [端口]</code>（常用来探测某 IP 的某端口是否开放）", "· 查进程（<strong>三套卷大题常考！</strong>）：<code>ps -ef | grep vsftpd</code><br>· 查端口：<code>netstat -ntlp | grep 21</code><br>· 客户端：<code>ftp IP</code>、<code>get/mget</code>（下单个/多个）、<code>put/mput</code>（上传）、<code>cd</code>（远端切目录）、<code>lcd</code>（本地切目录）、<code>binary/ascii</code>（传输模式）、<code>quit/close</code>"],
                ],
            ),
        ),
        derivation(
            "FTP 传图片/压缩包为什么必须切到 <code>binary</code>（二进制模式）？",
            [
                "FTP 客户端默认或某些模式会使用 <code>ascii</code>（文本模式），它会在传输过程中自动把换行符在 Windows（<code>\\r\\n</code>）和 Linux（<code>\\n</code>）之间转换。",
                "如果传的是纯文本没问题，但如果传的是 <code>.jpg</code> 图片、<code>.tar.gz</code> 压缩包或可执行程序，<code>ascii</code> 模式乱改字节会直接把文件损坏打不开！因此在 <code>ftp&gt;</code> 交互界面传二进制文件前务必敲一次 <code>binary</code>（简写 <code>bin</code>）。",
            ],
        ),
        example(
            "例题：vsFTPd / Telnet 综合写命令与常识检验（华农三套真题汇总）",
            r"""<p>回答以下 3 个高频小问题：</p>
            <ol>
            <li>（三套真题高频大题小题）假设 <code>vsftpd</code> 正在运行，写出打印 <code>vsftpd</code> 进程运行信息的命令，以及查看其 21 端口监听状态的命令。</li>
            <li>管理员在 Linux 上启用了 Telnet 服务，却发现用 <code>root</code> 账号远程登录总是被拒绝，换普通用户 <code>tom</code> 却能成功，这是为什么？怎么合法切到 <code>root</code>？</li>
            <li>一句话区分 FTP 主动模式（PORT）与被动模式（PASV）数据连接的发起方。</li>
            </ol>""",
            "锁定核心命令 <code>ps -ef | grep</code>、<code>netstat -ntlp | grep</code>，以及 Telnet 安全限制与 FTP 服务器视角定义。",
            [
                "① 打印 <code>vsftpd</code> 进程信息与查看 21 端口监听："
                + code_block(r"""ps -ef | grep vsftpd
netstat -ntlp | grep 21"""),
                "② 因为 Telnet 采用<strong>明文传输</strong>，Linux 安全机制<strong>默认禁止 <code>root</code> 直接通过 Telnet 登录</strong>（防止最高密码明文泄露）。正确做法是先用普通用户 <code>tom</code> 登录，再执行 <code>su - root</code> 切换为管理员（生产环境应直接改用加密的 SSH 22 端口）。",
                "③ <strong>主动模式（PORT）</strong>由<strong>服务器从 20 端口主动连接</strong>客户端的 <code>N+1</code> 端口传数据；<strong>被动模式（PASV）</strong>由服务器开启大于 1024 的临时端口 <code>P</code>，等待<strong>客户端主动连接服务器端口 <code>P</code></strong> 传数据。",
            ],
            "【备考提醒】大纲列出的 <code>vsftpd.conf</code> 几十个配置参数（如 <code>anonymous_enable</code>、<code>chroot_local_user</code>）在历年卷里几乎不考死记硬背，重点把本例题的 3 条常识记牢即可！",
            tag="真题与常识",
        ),
        warn(
            "Telnet 与 FTP 常见混淆点",
            [
                "<strong>混淆 1：记反端口号</strong>。记住连续小数字阶梯：<strong>FTP = 21（数据 20），SSH = 22，Telnet = 23</strong>，正好 20→21→22→23 一串顺子！",
                "<strong>混淆 2：分不清 <code>cd</code> 和 <code>lcd</code></strong>。连上 FTP 后，<code>cd</code> 切换的是<strong>远程服务器</strong>目录，加了 <code>l</code>（local）的 <code>lcd</code> 切换的是<strong>自己本地电脑</strong>的目录！",
                "<strong>混淆 3：记反 <code>get</code> 和 <code>put</code></strong>。站在你（客户端）的视角：把东西拿回来（下载）是 <code>get</code>，把东西放上去（上传）是 <code>put</code>；多文件批量操作前面加 <code>m</code>（multiple）：<code>mget</code> / <code>mput</code>。",
            ],
        ),
        tip(
            "名师速记口诀",
            "<strong>“端口顺子 20/21 FTP、22 SSH、23 Telnet；Telnet 明文归 <code>xinetd</code> 且禁 <code>root</code>；FTP 主被看服务端：主动 20 敲客门，被动开大口等客来！”</strong>",
        ),
    ),
]

# ============================================================================
# 第 8 章（ch=7）：Shell 程序设计（脚本阅读与编写）（7 节）
# ============================================================================

CH7_SECTIONS = [
    section(
        "lnx-ch7-syl",
        "本章考纲范围与高频焦点",
        "考纲定位",
        callout(
            "考试大纲原话（第 8 讲）",
            [
                "shell 程序的特点与用途",
                "shell 程序的编写、执行和调试",
                "变量声明与使用、<code>read</code>、位置变量、<code>$HOME</code>、<code>$PATH</code>、<code>$?</code>",
                "双引号、单引号和倒引号的区别和联系",
                "简单数学运算、条件判断（字符串、数字）、逻辑运算",
                "<code>if</code>、<code>case</code>、<code>for</code>、<code>while</code>、<code>until</code>",
                "<strong>要求可以手写 shell 程序</strong>",
            ],
        ),
        diagram(
            "第 8 章零基础学习地图与知识全景图",
            r"""
            [第 8 章：Shell 编程——手写 20 分代码大题核心主场！]
                                      │
    ┌────────────────┬────────────────┼────────────────┬────────────────┐
    ▼                ▼                ▼                ▼                ▼
 ① 执行与调试     ② 变量与三引号    ③ 数学运算       ④ 条件与逻辑     ⑤ 控制流与函数
 (选择必考特点)   (选择最高频!)     (expr 乘号陷阱)  (手写扣分重灾区) (20分代码大题!)
    │                │                │                │                │
 #!/bin/bash      变量=值(无空格!)  expr 空格+\*     0为真 / 非0为假  if/elif/else/fi
 bash 脚本(无+x)  '强' "弱" `命令`  let (无空格)     [ 两侧必有空格 ] case...;;...esac
 ./脚本(需+x)     $0 $1 $# $@ $?    $(( )) 现代写法  整数:-eq/-lt/-ge for / while / until
 bash -x 调试     read 键盘读入                      串:=/-z  文:-f/-d break/shift/函数
            """,
            "本章决定你能不能考 85+！Shell 脚本并不难，它和 C/Python 最大的不同只有 <strong>4 个“怪脾气”</strong>：① 赋值等号两边<strong>绝不加空格</strong>；② <code>[ ]</code> 内侧和 <code>expr</code> 运算符两侧<strong>必须加空格</strong>；③ <strong>0 是真、非 0 是假</strong>；④ 数值比较用 <strong><code>-lt/-gt/-eq</code> 绝不用 <code>&lt;/&gt;</code></strong>！记住这 4 条，写代码稳拿满分！",
        ),
    ),
    section(
        "lnx-ch7-s1",
        "本章考情定位（怎么考）",
        "考情定位",
        table(
            ["考情维度", "华农三套真题规律与复习策略"],
            [
                [
                    "<strong>选择题（2–3 题）</strong>",
                    "高频必考：① <strong>获取上一条命令退出状态用 <code>$?</code></strong>（两套卷重复考！）；② <strong>遍历传入参数用 <code>$@</code></strong>；③ <strong>单引号不解释任何特殊字符</strong>；④ Shell 是解释执行、不需要先编译、用 <code>bash 脚本</code> 无需 <code>+x</code>；⑤ 变量赋值（值含空格要加引号、不能写 <code>$foo=a</code>）、引用（<code>echo $foo</code>）与 <code>test</code> 判等。",
                ],
                [
                    "<strong>代码大题（2–3 题，约 20 分！）</strong>",
                    "① <strong>代码阅读题</strong>：读一段 <code>case</code> 分支脚本（如按年龄分学前/小学/初中/高中）写出每个分支作用；<br>② <strong>手写 Shell 编程题</strong>：套路高度固定！高频 4 大模板——<strong>参数个数校验 + <code>expr</code> 乘法</strong>、<strong><code>while true</code> + <code>read</code> + <code>for</code> + 函数累乘/累加（输入 <code>q</code> 退出）</strong>、<strong><code>if/elif</code> 成绩分级（输入负数退出）</strong>、<strong>定时日志统计脚本</strong>。",
                ],
                [
                    "<strong>手写最大扣分重灾区</strong>",
                    "<code>变量=值</code> 误加空格 · <code>[ ... ]</code> 内侧忘留空格 · <code>expr</code> 乘号漏写 <code>\\*</code> · 整数比较误写 <code>&lt;</code> / <code>&gt;</code> · 忘记写闭合词 <code>fi</code> / <code>done</code> / <code>esac</code>！",
                ],
            ],
        ),
        tip(
            "零基础速成 20 分代码题策略",
            "把 <strong>8.5 节的 4 道真题代码模板</strong>逐行看懂并在纸上亲手默写一遍（每写一行就默念“等号无空、括号有空、乘号转义、首尾闭合”），上考场不管怎么变数字，套模板 5 分钟拿满分！",
        ),
    ),
    section(
        "lnx-ch7-s2-1",
        "1. Shell 程序的特点、结构、执行与调试",
        "知识精讲",
        intuition(
            "“把每天手动敲的 10 条命令抄进一张自动菜谱”：Shell 为什么不编译、又为什么不适合写大型 3D 游戏？",
            [
                "想象你每天凌晨都要手工敲 5 条命令去清理日志、打包备份、移动归档。有一天你烦了，干脆把这 5 条命令按顺序写进一个纯文本文件 <code>backup.sh</code> 里，让 Linux 自动按顺序一条条执行——恭喜，这就是 <strong>Shell 程序（Shell Script）</strong>！",
                "和 C/C++（必须先用 GCC 整体编译成二进制机器码再跑）不同，Shell 是一门<strong>解释型语言</strong>：就像现场同声传译，解释器 <code>bash</code> 读一行翻译执行一行，<strong>完全不需要先编译成可执行二进制文件</strong>！",
                "也正因为它是“边翻译边调用外部 Linux 命令”，优点是写自动化运维、批量文件处理、系统配置维护快得飞起；缺点是执行效率远不如 C 语言，所以<strong>绝不适合时间紧迫型（实时控制）和处理器忙碌型（CPU 密集科学计算/游戏引擎）任务</strong>！",
            ],
        ),
        diagram(
            "Shell 脚本标准文件骨架与两种执行方式对比图",
            r"""
   ┌────────────────────────────────────────────────────────────┐
   │  #!/bin/bash                    ◀── 第1行 Shebang：指定解释器│
   │  # Author: SCAU Student         ◀── # 开头是注释，不执行     │
   │                                                            │
   │  function calc() { ... }        ◀── ★ 函数定义必须在调用之前!│
   │                                                            │
   │  echo "Start running..."        ◀── 主体逻辑顺序解释执行     │
   │  calc $1 $2                                                │
   └────────────────────────────────────────────────────────────┘
                                │
             ┌──────────────────┴──────────────────┐
             ▼                                     ▼
     方式 1：/bin/bash test.sh             方式 2：chmod +x test.sh
             (或 bash test.sh)                    ./test.sh
     ★ 无需提前赋予 +x 可执行权限！         ★ 必须先给 +x 权限，且加 ./
     ★ 调试跟踪：/bin/bash -x test.sh       (否则只在 $PATH 里找，报错找不到!)
            """,
            "记住选择题高频考点：<strong>执行 Shell 脚本前并非“一定要赋予执行权限”</strong>——用 <code>/bin/bash filename</code> 直接解释执行就不需要 <code>+x</code> 权限！",
        ),
        principle(
            "Shell 程序核心特性、执行方式与调试命令全解表",
            table(
                ["维度", "核心知识点与必背规则", "选择题高频正误陷阱"],
                [
                    [
                        "<strong>解释执行特性</strong>",
                        "<strong>解释型语言，边解释边执行，无需预先编译成二进制可执行文件</strong>。",
                        "正确项常见原话（A 卷第 16 题 C 项直接命中！）",
                    ],
                    [
                        "<strong>适用与不适用场景</strong>",
                        "· <strong>适合</strong>：系统管理、配置维护、日志统计、批量文件处理、黏合调用各类 Linux 命令；<br>· <strong>不适合</strong>：<strong>时间紧迫型</strong>（微秒级实时任务）与<strong>处理器忙碌型</strong>（CPU 密集计算）任务。",
                        "陷阱项：“Shell 适合完成时间紧迫型和处理器忙碌型的任务” → <strong>错！</strong>",
                    ],
                    [
                        "<strong>兼容性与语法</strong>",
                        "不同 Shell（<code>bash</code>、<code>csh</code>、<code>ksh</code>、<code>zsh</code>）语法存在差异，<strong>并非所有 Shell 解释器通用</strong>。",
                        "陷阱项：“Shell 程序是通用的，所有解释器都可执行” → <strong>错！</strong>",
                    ],
                    [
                        "<strong>基本结构规范</strong>",
                        "· 第 1 行写 <code>#!/bin/bash</code>（或 <code>#!/bin/sh</code>）声明解释器；<br>· <code>#</code> 开头为单行注释（仅第 1 行 <code>#!</code> 是特殊幻数）；<br>· <strong>函数定义必须写在函数调用之前</strong>（因脚本自上而下解释执行）。",
                        "手写代码题若把函数定义写在 <code>while</code> 调用后面，运行会报 <code>command not found</code>！",
                    ],
                    [
                        "<strong>执行方式对比</strong>",
                        "· 方式一：<code>/bin/bash 脚本名 [参数]</code>（<strong>无需 <code>+x</code> 权限</strong>，开子 Shell 运行）；<br>· 方式二：先 <code>chmod +x 脚本名</code>，再 <code>./脚本名 [参数]</code>（需 <code>+x</code> 权限，开子 Shell 运行）；<br>· 方式三：<code>source 脚本名</code> 或 <code>. 脚本名</code>（在<strong>当前 Shell</strong> 中执行，内部变量修改会影响当前环境）。",
                        "陷阱项：“Shell 程序执行前一定要赋予执行权限” → <strong>错！</strong>",
                    ],
                    [
                        "<strong>排错调试技巧</strong>",
                        "· <strong><code>/bin/bash -x 脚本名 [参数]</code></strong>：逐行追踪执行，把展开后的每条实际命令（前带 <code>+</code> 号）和执行结果打印到屏幕；<br>· <code>bash -n 脚本名</code>：只检查语法错误但不真正运行。",
                        "面试与实战查错必备神器：<code>bash -x</code>！",
                    ],
                ],
            ),
        ),
        derivation(
            "为什么明明就在当前目录，敲 <code>test.sh</code> 会报 <code>command not found</code>，非要敲 <code>./test.sh</code>？",
            [
                "当你输入一个不带斜杠 <code>/</code> 的命令名（如 <code>ls</code> 或 <code>test.sh</code>）时，Bash 只会去环境变量 <code>$PATH</code> 登记的几个系统目录（如 <code>/usr/bin</code>、<code>/bin</code>）里寻找，<strong>出于安全考虑，Linux 默认不把当前目录 <code>.</code> 放进 <code>$PATH</code></strong>（防止黑客在 <code>/tmp</code> 里藏一个恶意假 <code>ls</code> 脚本偷跑）！",
                "所以加上 <code>./</code>（明确指明路径为“当前目录下的 <code>test.sh</code>”），Bash 就知道直接从当前目录加载执行，不再去查 <code>$PATH</code>！",
            ],
        ),
        example(
            "例题：Shell 程序核心特点真题辨析（华农最新版 A 卷第 16 题）",
            r"""<p>以下关于 shell 程序的说法<strong>正确</strong>的是（&nbsp;&nbsp;&nbsp;&nbsp;）。</p>
            <ul>
            <li>A. shell 程序是通用的，所有的 shell 解释器都可以执行</li>
            <li>B. shell 程序适合用来完成时间紧迫型和处理器忙碌型的任务</li>
            <li>C. shell 程序一边解释一边执行，不需要先编译成可执行文件</li>
            <li>D. shell 程序在执行前一定要赋予执行权限</li>
            </ul>""",
            "逐一对照本节四大核心特性，把三个带有绝对化错误表述的选项一枪击毙！",
            [
                "分析 A：<code>bash</code>、<code>csh</code>、<code>zsh</code> 等不同 Shell 的语法细节并不完全一致（如 <code>csh</code> 赋值用 <code>set</code>），并非所有解释器通用，错误。",
                "分析 B：Shell 是解释执行的胶水脚本，运行开销大，明确<strong>不适合</strong>时间紧迫型和处理器忙碌型任务，错误。",
                "分析 C：Shell 属于解释型语言，边解释边执行，无需先像 C 语言那样编译链接成二进制可执行文件，完全正确！",
                "分析 D：用 <code>/bin/bash 脚本名</code>（或 <code>sh 脚本名</code>）执行时，只需要读权限 <code>r</code>，<strong>不需要赋予 <code>+x</code> 执行权限</strong>，错误。",
                "故本题选 <strong>C</strong>。",
            ],
            "【动手体验】在终端里用 <code>bash -x demo.sh</code> 跑一次脚本，你会看到类似 <code>+ echo hello</code> 的追踪日志，能瞬间定位变量值哪里算错了！",
            tag="华农真题",
        ),
        warn(
            "编写与执行脚本的三大避坑",
            [
                "<strong>坑 1：把函数定义放在脚本最底部</strong>。C 语言可以先声明原型再把函数体放后面，但 Shell 逐行解释，<strong>函数必须定义在首次调用它的行之前</strong>！",
                "<strong>坑 2：漏写首行 <code>#!/bin/bash</code></strong>。手写编程大题第一行养成条件反射先写 <code>#!/bin/bash</code>，这是规范得分的第一道门面！",
                "<strong>坑 3：脚本用 Windows 记事本写完直接上传执行</strong>。记住第 5 章讲过的 <code>dos2unix</code>，去除 <code>^M</code> 否则报 <code>bad interpreter</code>。",
            ],
        ),
        tip(
            "名师速记口诀",
            "<strong>“边解释、免编译，不跑重计算、不跨异种壳；<code>bash</code> 直跑免 <code>+x</code>，<code>./</code> 运行需 <code>+x</code>，追踪排错 <code>bash -x</code>，函数定义抢先写！”</strong>",
        ),
    ),
    section(
        "lnx-ch7-s2-2",
        "2. 变量、三种引号与输入 read",
        "★ 选择题必考",
        intuition(
            "Shell 变量与三把引号的“脾气指南”：弱类型、严禁空格、强弱引号与命令替换！",
            [
                "写惯了 C/Java 的同学来写 Shell，99% 会在第一行栽在<strong>空格</strong>上：在 C 里你习惯写 <code>a = 10</code> 显得美观，但在 Shell 里<strong><code>a = 10</code> 会直接报错</strong>！为什么？因为 Shell 眼里一切命令都是“<code>命令名 空格 参数1 空格 参数2</code>”——你一加空格，Shell 以为你想执行一个名叫 <code>a</code> 的命令，并把 <code>=</code> 和 <code>10</code> 当参数传给它！所以铁律一：<strong>赋值等号两侧绝不能有任何空格，且变量名前绝不加 <code>$</code></strong>（只有在“读取值”的时候才加 <code>$</code>）！",
                r"""至于<strong>单引号、双引号、倒引号（反引号）</strong>，鸟哥的记忆法超形象：① <strong>单引号 <code>'...'</code></strong> 就像<strong>液氮速冻箱</strong>，放进去什么就原封不动冻住输出什么，连 <code>$HOME</code> 都不展开；② <strong>双引号 <code>"..."</code></strong> 就像<strong>保鲜膜</strong>，把带空格的一整句话包在一起防散架，但里面的 <code>$变量</code> 依然活蹦乱跳会被替换成真实值；③ <strong>倒引号 <code>`...`</code></strong>（键盘左上角 Esc 下方，现代等价写法 <code>$(...)</code>）就像<strong>迷你执行舱</strong>，先把里面的命令跑一遍，再把运行结果贴回原地！""",
            ],
        ),
        diagram(
            "单引号、双引号、倒引号运行结果直观对比演示",
            r"""
   假设当前变量： name="Linux"

   写法 1（双引号 "" 弱引用）：  echo "Hello $name, today is `date +%Y`"
                                  ──▶ 输出：Hello Linux, today is 2026   (★ 展开变量与命令!)

   写法 2（单引号 '' 强引用）：  echo 'Hello $name, today is `date +%Y`'
                                  ──▶ 输出：Hello $name, today is `date +%Y` (★ 原样锁死不解释!)

   写法 3（倒引号 `` 命令替换）： year=`date +%Y`   (等价于现代写法：year=$(date +%Y))
                                  ──▶ 先执行 date +%Y 得到 2026，再把 2026 赋给变量 year！
            """,
            "华农 A 卷第 15 题直接考这三者的区别：“当字符串用<strong>单引号</strong>括起来时，Shell 将——<strong>不解释引号内的特殊字符</strong>”！",
        ),
        principle(
            "变量规则、read 输入、三种引号与位置/特殊变量全解表",
            p("<strong>一、变量声明、引用与 <code>read</code> 键盘输入规则：</strong>")
            + ul(
                [
                    "<strong>弱类型、区分大小写、默认按字符串处理</strong>：无需声明 <code>int/string</code>，直接赋值 <code>foo=apple</code>。",
                    "<strong>赋值铁律（必考陷阱！）</strong>：① <strong>等号两侧严禁空格</strong>；② <strong>赋值左侧不能带 <code>$</code></strong>（<code>$foo=apple</code> 错！）；③ <strong>若值中包含空格，必须用引号括起来</strong>（<code>foo=apple tree</code> 错！应写 <code>foo=\"apple tree\"</code>）。",
                    "<strong>变量引用</strong>：必须加 <code>$</code>，即 <code>$foo</code> 或 <code>${foo}</code>（紧挨其他字母数字时必须加花括号定界，如 <code>${abc}123</code>）；直接写 <code>echo foo</code> 只会输出字母 <code>foo</code> 而非变量值！",
                    "<strong>键盘交互输入 <code>read</code></strong>：<code>read 变量名</code> 从键盘读一行存入变量（常配合 <code>echo -n \"Input: \"</code> 不换行提示，或直接 <code>read -p \"Input: \" score</code>）。",
                ]
            )
            + p("<strong>二、位置变量与核心特殊/环境变量速查表（选择题 + 编程题双料必考！）：</strong>")
            + table(
                ["特殊变量", "精确含义", "高频考试与脚本用法", "考频"],
                [
                    ["<code>$0</code>", "当前执行的<strong>脚本自身名称</strong>", "如运行 <code>./cal.sh 20 30</code>，则 <code>$0</code> 为 <code>./cal.sh</code>", "★★☆"],
                    ["<code>$1</code>, <code>$2</code> ... <code>$n</code>", "传入脚本或函数的第 1、2…n 个<strong>位置参数</strong>", "如 <code>./cal.sh 20 30</code> 中 <code>$1=20</code>，<code>$2=30</code>（≥10 需写 <code>${10}</code>）", "<strong>★★★ 必考</strong>"],
                    ["<code>$#</code>", "传入命令行参数的<strong>总个数</strong>", "大题开场必备参数校验：<code>if [ $# -ne 2 ]; then ...</code>", "<strong>★★★ 必考</strong>"],
                    ["<code>$@</code>", "全部参数列表（<strong>独立数组形式，可直接 <code>for</code> 遍历</strong>）", "<strong>真题直考！</strong><code>for num in $@</code> 逐个遍历所有实参", "<strong>★★★ 必考</strong>"],
                    ["<code>$*</code>", "全部参数列表（双引号下拼成<strong>单个整体字符串</strong>）", "注意与 <code>$@</code> 区分：遍历参数列表标准答案选 <code>$@</code>！", "★★☆ 对比项"],
                    ["<code>$?</code>", "<strong>上一条命令的退出状态码</strong>（<code>0</code> 成功，非 <code>0</code> 失败）", "<strong>两套真题重复直考！</strong>判断前一条命令是否执行成功", "<strong>★★★ 必考</strong>"],
                    ["<code>$$</code>", "当前 Shell 脚本进程的 <strong>PID（进程号）</strong>", "常作 <code>$?</code> 的头号干扰项，切勿混淆！", "★★☆ 干扰项"],
                    ["<code>$!</code>", "最近一个放入后台运行的进程的 PID", "常作 <code>$?</code> 的干扰项", "★☆☆ 干扰项"],
                    ["<code>$HOME</code> / <code>$PATH</code> / <code>$IFS</code>", "环境变量：当前用户主目录 / 命令搜索路径 / 内部域分隔符（默认空格、Tab、换行）", "大纲明确点名，了解含义与查看方式（<code>echo $PATH</code>）", "★★☆"],
                ],
            ),
        ),
        derivation(
            "一分钟秒杀“Shell 变量操作正误”选择题（四步查错法）",
            [
                "<strong>查赋值</strong>：① 左侧多写了 <code>$</code>（如 <code>$foo=apple</code>）→ 错！② 等号两边有空格（<code>foo = apple</code>）→ 错！③ 右侧值含空格却没加引号（<code>foo=apple tree</code>）→ 错！",
                "<strong>查输出</strong>：<code>echo foo</code> 漏写 <code>$</code>，只会把字面单词 <code>foo</code> 打出来，必须写 <code>echo $foo</code> → 漏 <code>$</code> 判错！",
                "<strong>查判空</strong>：测试空字符串用 <code>-z</code>（<code>[ -z \"$foo\" ]</code>），<code>-f</code> 是测试<strong>普通文件</strong>是否存在（<code>[ -f $foo ]</code> 判空 → 错！）！",
                "<strong>查判等</strong>：字符串相等测试用 <code>test $foo = \"foo\"</code>（或 <code>[ \"$foo\" = \"foo\" ]</code>），注意等号两侧必须有空格 → 正确！",
            ],
        ),
        example(
            "例题：变量、三引号与特殊变量真题五连杀（华农三套卷全覆盖！）",
            r"""<p>请依次作答以下 4 道华农历年期末真题单选：</p>
            <ol>
            <li>（2017 B 卷第 19 题 / 2020 B 卷第 11 题）shell 程序中，为了获取<strong>上一个命令的执行结果</strong>，需要用到（&nbsp;&nbsp;）：A. <code>$$</code> &nbsp; B. <code>$?</code> &nbsp; C. <code>$!</code> &nbsp; D. <code>$@</code></li>
            <li>（A 卷第 1 题）为了<strong>遍历 shell 脚本调用时传入的参数</strong>，需要在 shell 脚本中使用（&nbsp;&nbsp;）：A. <code>$#</code> &nbsp; B. <code>$@</code> &nbsp; C. <code>$0</code> &nbsp; D. <code>$1</code></li>
            <li>（A 卷第 15 题）当字符串用<strong>单引号</strong>括起来时，shell 将（&nbsp;&nbsp;）：A. 解释引号内的特殊字符 &nbsp; B. 返回引号中命令的执行结果 &nbsp; C. 执行引号中的命令 &nbsp; D. 不解释引号内的特殊字符</li>
            <li>（2017 B 卷第 20 题）下列 shell 对变量 <code>foo</code> 的操作，<strong>正确</strong>的是（&nbsp;&nbsp;）：<br>
            A. 为变量赋值：<code>foo=apple tree</code><br>
            B. 显示变量 foo 的值：<code>echo foo</code><br>
            C. 测试变量是否为空串：<code>[ -f $foo ]</code><br>
            D. 判断变量是否等于 foo：<code>test $foo = "foo"</code></li>
            </ol>""",
            "锁定四大铁律：上一条退出码=<code>$?</code>、遍历参数=<code>$@</code>、单引号=全不解释、赋值空格必引号且测试空串用 <code>-z</code>。",
            [
                "第 1 题：问号 <code>?</code> 谐音“问上一句成没成？”→ <code>$?</code> 存上条命令退出状态 → 选 <strong>B</strong>。",
                "第 2 题：<code>$@</code> 代表全部参数的数组列表，专供 <code>for</code> 遍历（<code>$#</code> 是个数、<code>$0</code> 是脚本名、<code>$1</code> 仅第 1 个）→ 选 <strong>B</strong>。",
                "第 3 题：单引号是强引用，一切特殊字符全按普通字面量处理，绝不解释 → 选 <strong>D</strong>。",
                "第 4 题：A 值含空格未加引号（错）；B 漏写 <code>$</code>（错）；C <code>-f</code> 测普通文件非空串（错）；D <code>test $foo = \"foo\"</code> 等号两侧有空格且语法完全规范 → 选 <strong>D</strong>。",
            ],
            "【姊妹题核验】2020 B 卷第 26 题把上题第 4 题的 A 换成了 <code>$foo=apple</code>（赋值不能加 <code>$</code>，错！），把正确项放在 B：<code>test $foo = \"abc\"</code>！掌握四步查错法，怎么改马甲都秒杀！",
            tag="三套卷高频五连",
        ),
        warn(
            "变量与引号四大扣分雷区",
            [
                "<strong>雷区 1：混淆 <code>$#</code>、<code>$@</code>、<code>$?</code>、<code>$$</code></strong>。形象速记：井号 <code>#</code> 像数数（参数个数），<code>@</code> 像艾特所有人（全部参数列表），问号 <code>?</code> 问上步结果（退出码），双 <code>$$</code> 像双胞胎身份证（当前进程 PID）！",
                "<strong>雷区 2：倒引号 <code>`</code> 敲成了单引号 <code>'</code></strong>。在键盘上单引号在回车左边，倒引号（反引号）在左上角数字 <code>1</code> 左边！如果怕手写卷面上单引号和倒引号长得太像让阅卷老师误判，<strong>强烈推荐命令替换改写现代标准写法 <code>$(命令)</code></strong>（如 <code>res=$(expr $1 \\* $2)</code>）或把倒引号钩画清晰！",
                "<strong>雷区 3：赋值时顺手加空格或加 <code>$</code></strong>。永远只写 <code>res=0</code>、<code>list=\"1 2 3\"</code>！",
            ],
        ),
        tip(
            "名师速记口诀",
            "<strong>“赋值无空格无 <code>$</code>，带空必须加引号；单冻双展倒执行；<code>$0</code> 本名 <code>$1</code> 起参，<code>$#</code> 个数 <code>$@</code> 全员，<code>$?</code> 问上条，<code>$$</code> 是 PID！”</strong>",
        ),
    ),
    section(
        "lnx-ch7-s2-3",
        "3. 简单数学运算（ expr 与 let ）",
        "知识精讲",
        intuition(
            "为什么在 Shell 里写 <code>s=2+3</code>，打印出来不是 <code>5</code> 而是三个字符 <code>2+3</code>？",
            [
                "这是 Shell 编程里最具颠覆性的冷知识之一：<strong>Shell 变量默认统统按纯字符串看待！</strong>你在脚本里写 <code>s=2+3</code>，Bash 根本不知道 <code>+</code> 是加法，它老老实实把字母 <code>2</code>、<code>+</code>、<code>3</code> 拼成一个 3 字节字符串存进 <code>s</code>，你一打印屏幕上赫然写着 <code>2+3</code>！",
                "要想让 Shell 动脑筋真正做加减乘除算术，必须请出专门的“计算器工具”——大纲重点要求 <strong><code>expr</code></strong>（手写代码大题必用！）和 <strong><code>let</code></strong>，同时现代脚本还常用极其优雅的 <strong><code>$(( ... ))</code></strong>！记住它们的空格和转义脾气，算术题一分不扣！",
            ],
        ),
        principle(
            "Shell 整数数学运算三大工具全对比表",
            table(
                ["运算方式", "标准语法示例", "空格要求（★ 生死线！）", "乘号 <code>*</code> 是否需转义？", "考场地位"],
                [
                    [
                        "<strong><code>expr</code></strong><br>（外部计算器命令）",
                        "<code>s=`expr $1 + $2`</code><br><code>s=`expr $1 \\* $2`</code><br>嵌套：<code>expr `expr 2 + 3` \\* 4</code>",
                        "<strong>运算符与操作数两侧必须有空格！</strong><br>（写 <code>expr 2+3</code> 会原样输出 <code>2+3</code>！）",
                        "<strong>必须转义为 <code>\\*</code>！</strong><br>（不加反斜线会被 Shell 展开成当前目录所有文件名！）",
                        "<strong>★★★ 大题明确点名必考！</strong>",
                    ],
                    [
                        "<strong><code>let</code></strong><br>（Bash 内置算术）",
                        "<code>let s=(2+3)*4</code><br><code>let res=res*num</code><br><code>let i++</code>",
                        "<strong>表达式内部不能有空格！</strong><br>（若有空格必须加引号，如 <code>let \"s = a + b\"</code>）",
                        "<strong>不需要转义</strong>，直接写 <code>*</code>，且支持括号优先级与 <code>++</code>/<code>+=</code>",
                        "★★☆ 选择/大纲要求",
                    ],
                    [
                        "<strong><code>$(( ... ))</code></strong><br>（现代算术扩展）",
                        "<code>s=$(( (2 + 3) * 4 ))</code><br><code>res=$((res + num))</code>",
                        "<strong>最宽容！</strong>有无空格均可，内部变量可省 <code>$</code>",
                        "<strong>不需要转义</strong>，直接写 <code>*</code>，原生支持 C 风格表达式",
                        "★★☆ 实战最推荐（若题目未强指定 <code>expr</code> 可用）",
                    ],
                ],
            ),
        ),
        derivation(
            "底层揭秘：为什么 <code>expr 20 * 30</code> 不加反斜线 <code>\\</code> 就会崩溃？",
            [
                "在 Bash 把参数交给 <code>expr</code> 命令之前，Shell 自己会先做一遍<strong>通配符文件名展开（Globbing）</strong>！",
                "此时 <code>*</code> 在 Shell 眼里不是“乘号”，而是“<strong>匹配当前目录下的全部文件名</strong>”！假如当前目录有 <code>a.sh</code> 和 <code>b.txt</code>，Bash 瞬间把你的命令偷梁换柱变成了 <code>expr 20 a.sh b.txt 30</code>！",
                "<code>expr</code> 收到一堆莫名其妙的文件名，当场懵掉报错 <code>expr: syntax error</code>！所以必须加反斜线 <strong><code>\\*</code></strong> 告诉 Bash：“别展开，把字面星号老老实实传给 <code>expr</code> 当乘号用！”",
            ],
        ),
        example(
            "例题：expr 乘积脚本全流程精讲（华农 2017-2018 B 卷代码题第 2 题原题！）",
            r"""<p>编写一个 shell 程序实现简单的运算：① 命令行输入两个参数，若数量不等于 2 提示 <code>Usage Error</code> 并退出；② 判断两个输入参数是否均小于 1000，若不是则提示 <code>Usage Error</code> 并退出；③ 使用 <strong><code>expr</code></strong> 输出两数乘积（示例：<code>./cal.sh 20 30</code> 输出 <code>20 * 30 = 600</code>）。</p>""",
            "紧抓 3 个核心扣分点：① 用 <code>$# -ne 2</code> 校验参数数量；② “不小于 1000”即大于等于 <code>-ge 1000</code>，任意一个超标用逻辑或 <code>-o</code> 拦截；③ <code>expr $1 \\* $2</code> 必须空格+转义 <code>\\*</code>！",
            [
                "完整满分参考代码："
                + code_block(r"""#!/bin/bash
if [ $# -ne 2 ]; then
    echo "Usage Error"
    exit 1
fi

if [ $1 -ge 1000 -o $2 -ge 1000 ]; then
    echo "Usage Error"
    exit 1
fi

res=`expr $1 \* $2`
echo "$1 * $2 = $res" """),
                "<strong>逐行模拟追踪 <code>./cal.sh 20 30</code></strong>：<br>"
                "· <code>$#=2</code>，<code>$1=20</code>，<code>$2=30</code>；<br>"
                "· 第 1 个 <code>if</code>：<code>[ 2 -ne 2 ]</code> 为假（跳过）；<br>"
                "· 第 2 个 <code>if</code>：<code>[ 20 -ge 1000 -o 30 -ge 1000 ]</code>（20≥1000 为假 OR 30≥1000 为假 → 整体为假，跳过）；<br>"
                "· <code>res=`expr 20 \\* 30`</code>：计算 <code>20 × 30 = 600</code>，赋给变量 <code>res</code>；<br>"
                "· <code>echo \"$1 * $2 = $res\"</code>：双引号展开变量且保留字面星号（双引号内 <code>*</code> 不会被通配展开！），精准打印 <code>20 * 30 = 600</code>！",
            ],
            "【易错核验】观察最后一行 <code>echo \"$1 * $2 = $res\"</code>：因为整个字符串套了双引号，星号 <code>*</code> 不会触发文件名展开，所以<strong>不要</strong>在 <code>echo</code> 的双引号里画蛇添足写成 <code>\\*</code>，否则屏幕上会多打印出一个丑陋的反斜杠！只有 <code>expr</code> 里才要写 <code>\\*</code>！",
            tag="华农代码真题",
        ),
        warn(
            "数学运算三大致命扣分点",
            [
                "<strong>扣分点 1：<code>expr $res*$num</code> 忘了空格或忘了 <code>\\*</code></strong>。少一个空格、少一个反斜杠，运行全报语法错！记住：<code>expr</code> 必须写成 <strong><code>`expr $res \\* $num`</code></strong>（四处空格：<code>expr</code> 后、<code>\\*</code> 前、<code>\\*</code> 后，且等号两边<strong>无空格</strong>！）。",
                "<strong>扣分点 2：<code>let s = 2 + 3</code> 在等号和加号旁乱加空格</strong>。<code>let</code> 和 <code>expr</code> 的空格要求正好相反：<code>expr</code> 要空格，<code>let</code> <strong>不能有空格</strong>（写 <code>let s=(2+3)*4</code>）！",
                "<strong>扣分点 3：<code>expr</code> 只支持整数运算</strong>（除法直接截断小数如 <code>expr 5 / 2</code> 得 <code>2</code>，求余用 <code>%</code>）；做浮点运算需借助管道交给 <code>bc</code>。",
            ],
        ),
        tip(
            "名师速记口诀",
            "<strong>“<code>expr</code> 娇气爱空格，见了乘号加反斜（<code>\\*</code>），外套倒引赋变量；<code>let</code> 紧凑禁空格，括号乘号随便写！”</strong>",
        ),
    ),
    section(
        "lnx-ch7-s2-4",
        "4. 条件判断与逻辑运算",
        "★ 手写代码扣分重灾区",
        intuition(
            "Shell 条件判断的“反人类”奇观：0 才是真、方括号其实就是一条命令、绝不许用 &gt;/&lt; 比数字！",
            [
                "这是 C/Java 程序员写 Shell <strong>最容易全军覆没的雷区</strong>，只要听懂底层原理，你就会豁然开朗：",
                "<strong>第一反常识：为什么 Shell 里 <code>0</code> 是真、非 <code>0</code> 是假？</strong>因为 Shell 的 <code>if</code> 判断的是“后面那条命令执行成功了没有”！而在操作系统里，程序正常成功退出只有一种圆满结局，返回退出码 <strong><code>0</code></strong>；失败出错却有千百种死法（1 号错、2 号错、127 号错……全是非 <code>0</code>）。所以 <code>if</code> 看到 <code>$? = 0</code> 就判为<strong>真（成功）</strong>，看到非 <code>0</code> 就判为<strong>假（失败）</strong>！",
                "<strong>第二反常识：为什么 <code>[ $a -gt 5 ]</code> 中括号内侧死活必须留空格？</strong>因为 <strong><code>[</code> 在 Linux 里根本不是语法标点，它是一条真实存在的可执行命令（<code>/usr/bin/[</code>，就是 <code>test</code> 命令的别名）</strong>！既然 <code>[</code> 是命令名，命令名和后面的参数之间当然<strong>必须打空格</strong>！写成 <code>[$a</code>，Bash 就会傻傻去找一个叫 <code>[10</code> 的命令然后报错！",
                "<strong>第三反常识：为什么整数比较严禁用 <code>&gt;</code> 和 <code>&lt;</code>？</strong>因为第 3 章刚学过——在 Bash 里 <code>&gt;</code> 和 <code>&lt;</code> 是<strong>输出/输入重定向符</strong>！如果你写了 <code>[ $a &gt; 10 ]</code>，Bash 根本没比大小，它会在当前目录下偷偷创建一个名叫 <strong><code>10</code></strong> 的空文件，然后永远返回真！",
            ],
        ),
        principle(
            "test / [ ] 条件测试四大运算符全景字典",
            p("两种完全等价的测试写法：<code>test 条件表达式</code> ⇔ <strong><code>[ 条件表达式 ]</code></strong>（注意 <code>[</code> 右侧、<code>]</code> 左侧以及所有运算符两侧都<strong>必须有空格</strong>！）。")
            + table(
                ["测试类别", "全部核心运算符与含义", "规范写法示例", "高频避坑警示"],
                [
                    [
                        "<strong>整数比较</strong><br>（英文缩写记忆！）",
                        "· <strong><code>-eq</code></strong>（equal 等于）<br>· <strong><code>-ne</code></strong>（not equal 不等于）<br>· <strong><code>-gt</code></strong>（greater than 大于）<br>· <strong><code>-ge</code></strong>（greater/equal 大于等于）<br>· <strong><code>-lt</code></strong>（less than 小于）<br>· <strong><code>-le</code></strong>（less/equal 小于等于）",
                        "<code>[ $s -lt 0 ]</code><br><code>[ $s -ge 90 ]</code><br><code>[ $# -ne 2 ]</code>",
                        "<strong>严禁写 <code>&gt;</code>、<code>&lt;</code>、<code>&gt;=</code>、<code>==</code>！</strong>写 <code>&gt;</code> 会变成重定向建文件！",
                    ],
                    [
                        "<strong>字符串比较</strong>",
                        "· <strong><code>=</code></strong>（相等，单等号最通用）<br>· <strong><code>!=</code></strong>（不相等）<br>· <strong><code>-z 串</code></strong>（zero 长度为 0，即空串为真）<br>· <strong><code>-n 串</code></strong>（nonzero 长度非 0 为真）",
                        "<code>test $foo = \"foo\"</code><br><code>[ \"$list\" = \"q\" ]</code><br><code>[ -z \"$str\" ]</code>",
                        "① <code>=</code> 两边必须有空格（无空格就变成赋值了！）；<br>② <strong><code>-f</code> 是测文件，测空串必须用 <code>-z</code>！</strong><br>③ 变量强烈建议加双引号防空串报错！",
                    ],
                    [
                        "<strong>文件属性判断</strong><br>（高频！）",
                        "· <strong><code>-e fn</code></strong>：存在（exist）<br>· <strong><code>-f fn</code></strong>：存在且是<strong>普通文件</strong>（file）<br>· <strong><code>-d fn</code></strong>：存在且是<strong>目录</strong>（directory）<br>· <code>-r</code> 可读 · <code>-w</code> 可写 · <code>-x</code> 可执行<br>· <code>-L</code> 符号链接 · <code>-b</code> 块设备 · <code>-O</code> 当前用户拥有",
                        "<code>[ -f /etc/passwd ]</code><br><code>[ -d /tmp/backup ]</code><br><code>[ -x ./run.sh ]</code>",
                        "真题陷阱：<code>[ -f $foo ]</code> 测的是“名为 <code>$foo</code> 的普通文件是否存在”，不是测空串！",
                    ],
                    [
                        "<strong>逻辑组合运算</strong>",
                        "· 在<strong>同一个 <code>[ ... ]</code> 内部</strong>：<br>  <strong><code>-a</code></strong>（AND 逻辑与） · <strong><code>-o</code></strong>（OR 逻辑或） · <strong><code>!</code></strong>（NOT 逻辑非）<br>· 在<strong>两个 <code>[ ]</code> 之间</strong>（短路连接）：<br>  <strong><code>&amp;&amp;</code></strong>（逻辑与） · <strong><code>||</code></strong>（逻辑或）",
                        "<code>[ $1 -ge 1000 -o $2 -ge 1000 ]</code><br>等价于：<br><code>[ $1 -ge 1000 ] || [ $2 -ge 1000 ]</code>",
                        "不要在一个单中括号内混写 <code>&amp;&amp;</code> 或 <code>||</code>（写 <code>[ A &amp;&amp; B ]</code> 会直接报语法错！）。",
                    ],
                ],
            ),
        ),
        derivation(
            "为什么输入列表 <code>1 2 3 4 5</code> 时，<code>if [ \"$list\" = \"q\" ]</code> 必须给 <code>$list</code> 加双引号？",
            [
                "回忆华农代码大题：用户输入一串空格隔开的数字 <code>1 2 3 4 5</code> 存入变量 <code>list</code>，接着脚本判断用户有没有输入 <code>q</code> 退出！",
                "如果你偷懒没加双引号，写了 <code>if [ $list = \"q\" ]</code>，当用户输入 <code>1 2 3 4 5</code> 时，Bash 把它展开成了：<code>[ 1 2 3 4 5 = \"q\" ]</code>——参数多到爆炸，立刻报错 <strong><code>[: too many arguments</code></strong>！",
                "如果用户直接按回车输入空串，没加引号就展开成 <code>[ = \"q\" ]</code>，同样直接报错！而套上双引号 <strong><code>if [ \"$list\" = \"q\" ]</code></strong>，无论 <code>$list</code> 里有几个空格还是空的，它永远稳稳是一个完整字符串参数，永不崩溃！",
            ],
        ),
        example(
            "例题：条件判断与成绩多分支实战（华农最新版 A 卷代码题第 2 题原题！）",
            r"""<p>编写一段 shell 程序：根据键盘输入的学生成绩显示等级：<code>&lt;60</code> 为 <code>"Failed!"</code>，<code>60~69</code> 为 <code>"Passed!"</code>，<code>70~79</code> 为 <code>"Medium!"</code>，<code>80~89</code> 为 <code>"Good!"</code>，<code>90~100</code> 为 <code>"Excellent!"</code>；超过 100 显示 <code>"Error score"</code>；输入负数则退出，否则一直提示输入。</p>""",
            "牢记整数比较全套 <code>-lt / -gt / -ge</code> + 阶梯式 <code>elif</code> 拦截法（先拦负数 <code>break</code>，再拦 <code>&gt;100</code>，再从 90 往下层层落袋，省去繁琐的双边界 <code>-a</code> 书写！）。",
            [
                "完整满分参考代码："
                + code_block(r"""#!/bin/bash
while true
do
    echo -n "Input score: "
    read s
    if [ $s -lt 0 ]; then
        break
    elif [ $s -gt 100 ]; then
        echo "Error score"
    elif [ $s -ge 90 ]; then
        echo "Excellent!"
    elif [ $s -ge 80 ]; then
        echo "Good!"
    elif [ $s -ge 70 ]; then
        echo "Medium!"
    elif [ $s -ge 60 ]; then
        echo "Passed!"
    else
        echo "Failed!"
    fi
done"""),
                "<strong>边界值逐一核验</strong>：<br>"
                "· 输入 <code>-5</code>：命中 <code>$s -lt 0</code> → 执行 <code>break</code> 立即跳出 <code>while</code> 循环结束程序；<br>"
                "· 输入 <code>105</code>：不小于 0，命中 <code>$s -gt 100</code> → 输出 <code>Error score</code> 继续下一轮；<br>"
                "· 输入 <code>90</code>：落入 <code>$s -ge 90</code> → 输出 <code>Excellent!</code>；<br>"
                "· 输入 <code>85</code>：不满足 ≥90，落入 <code>$s -ge 80</code>（天然隐含 80~89）→ 输出 <code>Good!</code>；<br>"
                "· 输入 <code>59</code>：前面全未命中，进入 <code>else</code>（天然隐含 0~59）→ 输出 <code>Failed!</code>。",
            ],
            "【代码风格加分点】从高分往低分（90 → 80 → 70 → 60）用 <code>elif</code> 瀑布式判断，比每个分支都写 <code>[ $s -ge 80 -a $s -le 89 ]</code> 少写一半条件，大幅降低考场手写笔误率！",
            tag="华农代码真题",
        ),
        warn(
            "条件判断五大扣分重灾区（写完代码必逐条自检！）",
            [
                "<strong>重灾区 1：<code>[</code> 右边或 <code>]</code> 左边漏空格</strong>（如写成 <code>[$s -lt 0]</code>）。直接零容忍扣分！",
                "<strong>重灾区 2：整数比大小写了 <code>&lt;</code>、<code>&gt;</code>、<code>==</code></strong>。必须用 <strong><code>-lt</code>、<code>-gt</code>、<code>-ge</code>、<code>-le</code>、<code>-eq</code>、<code>-ne</code></strong>！",
                "<strong>重灾区 3：单中括号里写 <code>&amp;&amp;</code> / <code>||</code></strong>。单中括号内必须用 <strong><code>-a</code> / <code>-o</code></strong>；用 <code>&amp;&amp;</code> / <code>||</code> 时必须拆成两个独立中括号 <code>[ A ] || [ B ]</code>！",
                "<strong>重灾区 4：字符串判等 <code>=</code> 两边忘留空格</strong>。<code>[ \"$a\"=\"q\" ]</code> 等号连着写时，Bash 把它当成一个非空字符串，永远判真！",
                "<strong>重灾区 5：忘记 <code>0</code> 为真、非 <code>0</code> 为假</strong>，把 <code>exit 0</code>（正常退出）和 <code>exit 1</code>（异常报错退出）搞反。",
            ],
        ),
        tip(
            "名师速记口诀",
            "<strong>“零真非零假，中括内侧必留空；整数六侠 <code>eq/ne/gt/ge/lt/le</code>，禁用大于小于号；串等 <code>=</code> 留空、测空用 <code>-z</code>、测文件用 <code>-f</code>；单括内用 <code>-a/-o</code>，括号外用 <code>&amp;&amp;/||</code>！”</strong>",
        ),
    ),
    section(
        "lnx-ch7-s2-5",
        "5. 分支、循环结构与函数",
        "知识精讲",
        intuition(
            "Shell 的对称美学：<code>if</code> 倒过来就是 <code>fi</code>，<code>case</code> 倒过来就是 <code>esac</code>，三大循环全用 <code>do ... done</code>！",
            [
                "Shell 语法其实藏着非常可爱的对称记忆彩蛋：C 语言到处是大括号 <code>{ }</code>，写嵌套时经常数不清少了一个 <code>}</code>；而 Shell 用英文倒拼来闭合代码块——<strong><code>if</code> 开头用 <code>fi</code> 收尾</strong>，<strong><code>case</code> 开头用 <code>esac</code> 收尾</strong>，而 <strong><code>for</code>、<code>while</code>、<code>until</code> 三种循环统统用 <code>do ... done</code> 包裹</strong>！",
                "学完这节五大结构 + 函数，你就彻底打通了华农三套期末卷的<strong>全部 Shell 代码阅读与手写编程真题</strong>！",
            ],
        ),
        principle(
            "五大控制结构与自定义函数标准语法总模板",
            table(
                ["结构类型", "标准语法模板（直接背下来！）", "核心规则与高频细节"],
                [
                    [
                        "<strong>1. <code>if</code> 多分支</strong>",
                        "<code>if [ 条件1 ]; then</code><br>&nbsp;&nbsp;<code>命令1</code><br><code>elif [ 条件2 ]; then</code><br>&nbsp;&nbsp;<code>命令2</code><br><code>else</code><br>&nbsp;&nbsp;<code>命令3</code><br><code>fi</code>",
                        "· 关键词是 <strong><code>elif</code></strong>（不是 <code>else if</code>！）；<br>· 若 <code>then</code> 写在同行，前面必须有分号 <code>;</code>（换行写可省分号）；<br>· 必须以 <strong><code>fi</code></strong> 闭合！",
                    ],
                    [
                        "<strong>2. <code>case</code> 模式匹配</strong><br>（代码阅读真题！）",
                        "<code>case $var in</code><br>&nbsp;&nbsp;<code>模式1) 命令1 ;;</code><br>&nbsp;&nbsp;<code>模式2|模式3) 命令2 ;;</code><br>&nbsp;&nbsp;<code>*) 默认命令 ;;</code><br><code>esac</code>",
                        "· 支持通配符 <code>*</code>、<code>?</code>、<code>[a-z]</code>、<code>[!...]</code> 与或连接 <code>|</code>；<br>· <strong>每个分支结尾必须是双分号 <code>;;</code></strong>（类似 C 的 <code>break</code>）；<br>· <code>*)</code> 相当于 C 的 <code>default:</code>；以 <strong><code>esac</code></strong> 闭合！",
                    ],
                    [
                        "<strong>3. <code>for</code> 列表循环</strong>",
                        "<code>for 变量 in 列表</code><br><code>do</code><br>&nbsp;&nbsp;<code>命令</code><br><code>done</code>",
                        "· <strong>省略 <code>in 列表</code> 时，默认遍历 <code>in $@</code></strong>（所有位置参数）；<br>· 列表可为直接值（<code>for x in 1 2 3</code>）、未加引号的空格串（<code>for num in $list</code>）或命令替换（<code>for f in `ls $dir`</code>）。",
                    ],
                    [
                        "<strong>4. <code>while</code> 与 <code>until</code></strong>",
                        "<code>while [ 条件 ]</code><br><code>do ... done</code><br><code>until [ 条件 ]</code><br><code>do ... done</code>",
                        "· <strong><code>while</code></strong>：条件为<strong>真（0）</strong>时继续循环（死循环写 <code>while true</code>）；<br>· <strong><code>until</code></strong>：条件为<strong>假（非 0）</strong>时继续循环，直到条件变真才停！",
                    ],
                    [
                        "<strong>5. 循环控制</strong>",
                        "<code>break</code> · <code>continue</code> · <code>shift</code>",
                        "· <code>break</code> 跳出整层循环；<code>continue</code> 跳过本轮进下轮；<br>· <strong><code>shift</code></strong>：将位置参数整体左移 1 位（原 <code>$2</code> 变 <code>$1</code>，<code>$3</code> 变 <code>$2</code>，<code>$#</code> 减 1）。",
                    ],
                    [
                        "<strong>6. 自定义函数</strong>",
                        "<code>function 函数名() {</code><br>&nbsp;&nbsp;<code>使用 $1 $2 $@ $#</code><br><code>}</code><br>调用：<code>函数名 参数1 参数2</code>",
                        "· <code>function</code> 关键字可省略；<strong>必须先定义后调用</strong>；<br>· 调用时<strong>绝不加括号和逗号</strong>（写 <code>mul $list</code>，不是 <code>mul($list)</code>！）；<br>· 函数内部同样用 <code>$1</code>、<code>$@</code>、<code>$#</code> 接收实参！",
                    ],
                ],
            ),
        ),
        derivation(
            "深挖一道超经典的考场隐蔽陷阱：调用 <code>mul $list</code> 到底该不该给 <code>$list</code> 加双引号？",
            [
                "看华农 2017 B 卷压轴代码题：用户输入 <code>1 2 3 4 5</code> 存入变量 <code>list</code>，接着调用自定义函数 <code>mul</code>，函数体内部写的是 <code>for num in $@</code> 计算累乘！",
                "<strong>千万不能加双引号！必须写 <code>mul $list</code>！</strong>为什么？",
                "· 如果你不加引号写 <code>mul $list</code>：Bash 先按空格把 <code>1 2 3 4 5</code> 拆成 <strong>5 个独立位置参数</strong>传给函数（函数里 <code>$1=1, $2=2, ..., $5=5</code>），于是 <code>for num in $@</code> 依次循环 5 轮，算出 $1 \\times 2 \\times 3 \\times 4 \\times 5 = 120$！",
                "· 如果你画蛇添足写了 <code>mul \"$list\"</code>：整个 <code>\"1 2 3 4 5\"</code> 会被打包成 <strong>1 个含空格的整体字符串参数 <code>$1</code></strong>，进到 <code>expr $res \\* $num</code> 时直接展开成 <code>expr 1 \\* 1 2 3 4 5</code>，瞬间语法报错崩盘！",
            ],
        ),
        example(
            "例题 1：case 代码阅读真题精讲（华农 2017-2018 B 卷代码题第 1 题）",
            r"""<p>阅读下面这段 Shell 脚本，写出每个 <code>case</code> 分支的作用：</p>"""
            + code_block(r"""#!/bin/bash
echo "Enter your age: "
read age
case $age in
    [1-5])   echo "You belong to the Preschool class." ;;
    [6-10])  echo "You belong to the Elementary School class." ;;
    [11-14]) echo "You belong to the Middle School class." ;;
    [15-18]) echo "You belong to the High School class." ;;
    *)       echo "You are not in the specified age range for a school class." ;;
esac"""),
            "逐个对应 <code>case</code> 分支的模式标签与英文输出句意，规范翻译分点作答（同时提醒一个 Shell 语法小彩蛋）。",
            [
                "① <code>[1-5])</code>：当输入年龄为 1～5 岁时，输出提示属于<strong>学前班（Preschool）</strong>；",
                "② <code>[6-10])</code>：当输入年龄为 6～10 岁时，输出提示属于<strong>小学（Elementary School）</strong>；",
                "③ <code>[11-14])</code>：当输入年龄为 11～14 岁时，输出提示属于<strong>初中（Middle School）</strong>；",
                "④ <code>[15-18])</code>：当输入年龄为 15～18 岁时，输出提示属于<strong>高中（High School）</strong>；",
                "⑤ <code>*)</code>：默认兜底分支，当输入的年龄不在上述任何指定范围时，输出提示不属于指定的学龄班级范围。",
            ],
            "【名师彩蛋提醒】在真实 Bash 运行时，<code>case</code> 的 <code>[...]</code> 其实是<strong>单字符通配集合</strong>（真实脚本多位数区间需写 <code>6|7|8|9|10</code>），但华农原卷考的是按字面理解程序逻辑与 <code>case</code> 结构，考试中请按原题字面意图逐条翻译 5 个分支即可拿满满分！",
            tag="华农代码阅读真题",
        ),
        example(
            "例题 2：while + read + for + 函数累乘 / 累加双真题对比（华农三套卷全考！）",
            r"""<p>（A 题 · 2017 B 卷）编写 Shell 程序：循环提示 <code>Input a list of number:</code>，输入一组数字（如 <code>1 2 3 4 5</code>）后调用<strong>自定义函数</strong>计算<strong>累乘</strong>并输出 <code>The result is 120</code>；输入 <code>q</code> 退出。</p>
            <p>（B 题 · A 卷 / 2020 B 卷）循环提示 <code>Input a list of number:</code>，输入 <code>1 2 3 4 5 6</code> 输出 <code>the result is 21</code>，输入 <code>1 1 1</code> 输出 <code>the result is 3</code>，输入 <code>q</code> 退出。</p>""",
            "对比两题几乎同出一辙！差别仅在 3 处：① A 题要封装函数 + 累乘初值 <code>res=1</code> + 运算符 <code>\\*</code>；② B 题为累加初值 <code>res=0</code> + 运算符 <code>+</code>；③ 严格核对题干输出字母大小写与标点（<code>The result is</code> vs <code>the result is</code>）！",
            [
                "<strong>A 题（自定义函数累乘）满分代码：</strong>"
                + code_block(r"""#!/bin/bash
function mul() {
    res=1
    for num in $@
    do
        res=`expr $res \* $num`
    done
    echo "The result is $res"
}

while true
do
    echo "Input a list of number:"
    read list
    if [ "$list" = "q" ]; then
        break
    fi
    mul $list
done"""),
                "<strong>B 题（循环累加）满分代码：</strong>"
                + code_block(r"""#!/bin/bash
while true
do
    echo "Input a list of number:"
    read list
    if [ "$list" = "q" ]; then
        break
    fi
    res=0
    for num in $list
    do
        res=`expr $res + $num`
    done
    echo "the result is $res"
done"""),
                "<strong>执行轨迹核对（以 B 题输入 <code>1 2 3 4 5 6</code> 为例）</strong>：<br>"
                "· <code>read list</code> 读入 <code>\"1 2 3 4 5 6\"</code>；<br>"
                "· <code>[ \"$list\" = \"q\" ]</code> 为假，不退出；<br>"
                "· 重置 <code>res=0</code>（<strong>切记写在 <code>while</code> 内部！</strong>否则第二次输入 <code>1 1 1</code> 会把上次的 21 也加进去变成 24！）；<br>"
                "· <code>for num in $list</code> 依次取 1, 2, 3, 4, 5, 6 累加，最终 <code>res=21</code>，打印 <code>the result is 21</code>；<br>"
                "· 下次输入 <code>q</code>，命中 <code>if</code> 执行 <code>break</code> 完美退出！",
            ],
            "【审题微调】2020 B 卷综合题第 3 题提示语为 <code>Input a list of number(or q):</code> 且输出多了冒号 <code>the result is: 21</code>，考场上务必逐字照抄题目要求的提示文案和大小写！",
            tag="三套卷压轴代码模板",
        ),
        warn(
            "手写控制流与函数五大扣分陷阱",
            [
                "<strong>陷阱 1：累乘初值写成 <code>res=0</code> 或累加忘记在每轮 <code>while</code> 内清零</strong>。累乘初值必须是 <code>res=1</code>（写 0 乘完永远是 0！）；每轮输入前必须重置初值！",
                "<strong>陷阱 2：函数调用加了小括号或逗号</strong>。Shell 调用函数绝不能写 <code>mul(1, 2)</code>，必须像普通命令一样空格传参：<strong><code>mul $list</code></strong>！",
                "<strong>陷阱 3：<code>case</code> 分支漏写双分号 <code>;;</code> 或末尾漏写 <code>esac</code></strong>。",
                "<strong>陷阱 4：<code>if</code> 分支误写 <code>else if</code> 或漏写 <code>then</code> / <code>fi</code></strong>。正确拼写是 <code>elif</code>，结尾是 <code>fi</code>！",
                "<strong>陷阱 5：<code>for</code> 循环遍历空格列表时给 <code>$list</code> 加了双引号</strong>。记住：<strong>判断等号 <code>[ \"$list\" = \"q\" ]</code> 要加双引号，而 <code>for num in $list</code> 和 <code>mul $list</code> 拆分成多项时不要加双引号！</strong>",
            ],
        ),
        tip(
            "名师速记口诀",
            "<strong>“<code>if/elif/fi</code> 别漏 <code>then</code>，<code>case/esac</code> 双分号 <code>;;</code>；三循环全配 <code>do...done</code>，<code>while</code> 真跑 <code>until</code> 假跑；函数先定再无括调用，累乘初一累加清零！”</strong>",
        ),
    ),
]
