# -*- coding: utf-8 -*-
"""计算机网络（谢希仁第8版）第 6 章（ch=5）：应用层。"""

from __future__ import annotations

from .builder import (
    derivation,
    diagram,
    example,
    formula,
    intuition,
    principle,
    section,
    table,
    tip,
    warn,
)

CH5_SECTIONS = [
    section(
        "cn-ch5-syl",
        "本章考试大纲原话与考法定位",
        "考纲原话",
        r"""<div class="sgSyllabus">
<div class="sgBoxTitle">📋 考试大纲原话（2026秋《计算机网络》复习资料）</div>
<ol>
<li>考点 1 域名系统 DNS</li>
<li>考点 2 文件传送协议 FTP 和远程终端协议 TELNET</li>
<li>考点 3 万维网 WWW 和电子邮件（含拓展考点 DHCP / SNMP / P2P）</li>
</ol>
</div>""",
        intuition(
            "本章零基础学习路线图：输入网址按下回车的一秒钟里，应用层发生了什么？",
            [
                r"""下五层把“比特 → 帧 → 分组 → 进程端口”全铺平了，第 6 章《应用层》终于走到用户眼前：浏览器刷网页、发邮件、传文件、自动领 IP，全都在这一层百花齐放！""",
                r"""把你日常上网动作串成一条连贯故事，全章 3 大考点 1 分钟融会贯通：<br/>
① 电脑刚连 Wi-Fi 没 IP？找 <strong>DHCP（UDP 67/68）</strong>广播要一个动态 IP；<br/>
② 浏览器敲 <code>www.baidu.com</code> 机器看不懂？找 <strong>DNS（UDP 53）</strong>递归+迭代查出 IP 地址（考点 1）；<br/>
③ 拿着 IP 访问网页、下文件、远程登录、发邮件？分别用 <strong>HTTP（TCP 80）</strong>、<strong>FTP（TCP 21/20）/ TFTP（UDP 69）</strong>、<strong>TELNET（TCP 23）</strong>、<strong>SMTP（TCP 25）/ POP3（TCP 110）/ IMAP + MIME</strong>（考点 2–3）！""",
            ],
        ),
        diagram(
            "应用层核心协议与运输层端口全景图",
            r"""┌─────────────────────────────────────────────────────────────────────┐
│                        应用层协议全景速查                            │
├──────────────────────┬────────────────────┬─────────────────────────┤
│     走 TCP (可靠)     │     熟知端口号      │     走 UDP (轻快)       │
├──────────────────────┼────────────────────┼─────────────────────────┤
│ FTP (双并行连接)      │ 21(控制) / 20(数据) │ DNS (查询为主)   : 53   │
│ TELNET (远程登录)     │ 23                 │ DHCP (即插即用)  : 67/68│
│ SMTP (发邮件,ASCII)   │ 25                 │ TFTP (简单文件)  : 69   │
│ HTTP / HTTPS (网页)   │ 80 / 443           │ SNMP (网管)      : 161  │
│ POP3 / IMAP (收邮件)  │ 110 / 143          │                         │
└──────────────────────┴────────────────────┴─────────────────────────┘
  ★ 牢记：应用层协议只是“网络应用”的一个组成部分，二者绝不是同一概念！""",
            "复习策略：本章以单选、判断和简答题为主（如 DNS 递归 vs 迭代、FTP 双连接好处、HTTP/1.1 持续连接、电子邮件协议分工），拿满分极轻松！",
        ),
    ),
    section(
        "cn-ch5-kp1",
        "考点 1：域名系统 DNS",
        "★ 核心考点（简答 + 单选判断必考）",
        intuition(
            "湖科大生活类比：“全球分层查号台（114）”——递归（我替你查到底）vs 迭代（我指路你自己跑）",
            [
                r"""人类能秒记 <code>www.scau.edu.cn</code>，但记不住 <code>202.116.160.35</code>；路由器恰恰相反，只认 32 位定长 IP 地址。<strong>DNS（域名系统）</strong>就是互联网的超级“全球分布式通讯录”！""",
                r"""如果把全球几十亿域名全塞进一台服务器，那台机器瞬间炸毁。所以 DNS 设计成一棵倒挂的<strong>层次树</strong>（根 → 顶级域名 → 权限域名），查域名时有两种绝妙的协作模式：<br/>
• <strong>递归查询（当甩手掌柜：主机 → 本地域名服务器）</strong>：你问物业小哥（本地 DNS）“张三家在哪？”，小哥说“你坐着别动，我替你全城打听完直接把最终答案送回来！”<br/>
• <strong>迭代查询（指路接力：本地 DNS → 根 → 顶级 → 权限 DNS）</strong>：物业小哥去问全国总台（根 DNS），总台不帮他跑腿，只冷酷指路：“我不知道具体门牌，但我知道管 <code>.cn</code> 的省级台（顶级 DNS）电话，你自己去问！”小哥再问 <code>.cn</code> 台，又被指去问 <code>scau.edu.cn</code> 权限台，最终拿到精确 IP 带回给你！""",
            ],
        ),
        principle(
            "核心概念：域名树、顶级域名分类、区（Zone）、四类服务器、递归/迭代与高速缓存",
            [
                r"""<strong>DNS 定位与故障诊断</strong>：将便于人记忆的变长<strong>域名</strong>翻译为机器处理的定长 32 位 <strong>IP 地址</strong>（考题常问：“电脑能用 IP 访问外网网站、能 QQ 聊天，却打不开任何域名网页，原因是什么？”→ <strong>未正确配置 DNS 服务器！</strong>）。DNS 查询主要基于 <strong>UDP 端口 53</strong>（区域传送与超长响应走 TCP 53）。""",
                r"""<strong>层次树状域名结构</strong>：<code>… . 三级域名 . 二级域名 . 顶级域名</code>（从右往左级别逐渐降低；每标号不超过 63 字符，完整域名不超过 255 字符，<strong>不区分大小写</strong>）。<br/>
• <strong>国家顶级域名（nTLD）</strong>：<code>.cn</code>（中国）、<code>.us</code>（美国）、<code>.uk</code>（英国）等；<br/>
• <strong>通用顶级域名（gTLD）</strong>：<code>.com</code>（公司企业）、<code>.net</code>（网络服务机构）、<code>.org</code>（非赢利组织）、<code>.edu</code>（教育机构）、<code>.gov</code>（政府部门）、<code>.mil</code>（军事部门）、<code>.int</code>（国际组织）。""",
                r"""<strong>域名三大易错边界（判断必考！）</strong>：<br/>
① 域名只是<strong>逻辑概念</strong>（按机构组织划分），与计算机所在物理地点无关，与 IP 地址中的子网划分无关；<br/>
② 域名中的“点”与点分十进制 IP 地址中的“点”<strong>没有任何一一对应关系</strong>（IPv4 固定 3 个点，域名点数不定）；<br/>
③ <strong>DNS 服务器的管辖范围不是以“域（Domain）”为单位，而是以“区（Zone）”为单位！</strong>（一个区可以小于或等于一个域，绝不能大于域）。""",
                r"""<strong>四类域名服务器分工</strong>：① <strong>根域名服务器</strong>（最高层，全球 13 套逻辑名 a~m，采用 <strong>任播 Anycast</strong> 技术把查询导流至离客户最近的物理根镜像）；② <strong>顶级域名服务器（TLD）</strong>（管理该顶级域下所有注册二级域）；③ <strong>权限域名服务器</strong>（负责一个“区”，保存该区全部主机映射，采用<strong>主从结构</strong>——主服务器修改并定期复制到辅助服务器，保障可靠性与一致性）；④ <strong>本地域名服务器</strong>（默认 DNS，离主机最近，主机查询第一站）。""",
                r"""<strong>名字的高速缓存（DNS Cache）与 TTL 权衡</strong>：每个域名服务器都缓存近期解析记录，极大减轻根域名服务器负载并加快响应。每条缓存设有效时间 <strong>TTL</strong>：<strong>增大 TTL 可减少网络查询开销，减小 TTL 可提高域名转换准确性</strong>（IP 变更时更快生效）。""",
            ],
        ),
        table(
            ["域名服务器类别", "管辖职责", "考场必记技术细节"],
            [
                ["<strong>根域名服务器</strong>", "最高层，知晓所有顶级域名服务器 IP", "采用 <strong>任播（Anycast）</strong>找到最近的物理镜像；通常不直接返回最终主机 IP，而是指引 TLD。"],
                ["<strong>顶级域名服务器</strong>", "管理注册在其下的所有二级域名", "返回最终答案或下一步应查询的权限域名服务器 IP。"],
                ["<strong>权限域名服务器</strong>", "负责管理一个<strong>“区（Zone）”</strong>", "采用<strong>主从结构</strong>（主+辅助），保存该区权威域名-IP 映射。"],
                ["<strong>本地域名服务器</strong>", "主机所属 ISP/校园网的默认 DNS", "主机发出 DNS 请求的<strong>第一站</strong>，通常代主机跑腿完成全套迭代查询并缓存结果。"],
            ],
        ),
        diagram(
            "DNS 经典混合查询全过程（主机→本地用递归，本地→根/顶级/权限用迭代）",
            r"""                   ② 问根DNS          ┌──────────────┐
              ┌──────────────────────►│ 根域名服务器  │ (Anycast最近)
              │◄────── ③ 答:找.cn ────┴──────────────┘
┌────────┐  ① 递归查询 ┌──────────────┐  ④ 问.cn   ┌──────────────┐
│ 用户主机├──────────►│ 本地域名服务器 ├──────────►│ .cn 顶级DNS  │
│        │◄── ⑧最终IP ┤  (默认 DNS)   │◄─⑤答:找edu─┴──────────────┘
└────────┘            └───────┬──────┘
                              │▲  ⑥ 问权限DNS / ⑦ 权威答复最终 IP!
                              ▼│
                      ┌──────────────┐
                      │ 权限域名服务器 │ (管辖目标“区 Zone”)
                      └──────────────┘
  ★ 统计: 若本地无缓存，主机查 1 次(①⑧)，本地 DNS 共发 3 轮迭代(②③/④⑤/⑥⑦)，共 8 条报文!""",
            "对比：如果是“纯递归查询”，则是 主机→本地→根→顶级→权限 一路接力传下去再原路传回，会瞬间把根服务器压垮，因此互联网默认采用图中这种“前递归+后迭代”混合模式！",
        ),
        derivation(
            "计算推演：无缓存时解析一个域名，最多要发几次 DNS 查询报文？",
            [
                r"""设主机 <code>A</code> 想解析 <code>mail.scau.edu.cn</code>，且本地域名服务器缓存为空，假设 <code>.cn</code>、<code>edu.cn</code>、<code>scau.edu.cn</code> 分别由不同级服务器管辖：""",
                r"""• 主机 → 本地 DNS：发出 <strong>1 次</strong>递归请求；<br/>
• 本地 DNS 采用迭代查询依次询问：① 根域名服务器 → ② <code>.cn</code> 顶级域名服务器 → ③ <code>edu.cn</code> 权限服务器 → ④ <code>scau.edu.cn</code> 权限服务器（共 4 次迭代）。""",
                r"""• 合计：主机发送 1 次请求，本地 DNS 发送 4 次查询（共 5 次请求 + 5 次响应 = 10 个 UDP 报文）。若题干简化为三层（根 → 顶级 → 权限），则本地 DNS 查 3 次，总计 4 次查询（8 个报文）！""",
            ],
        ),
        example(
            "期末简答 + 单选高频母题：DNS 递归与迭代对比 + 故障诊断",
            r"""（1）【简答必背】请简述 DNS 域名解析过程中“递归查询”与“迭代查询”的工作方式及区别，并说明二者在互联网实际解析中的典型分工。<br/>
（2）【单选】某同学在宿舍连上校园网后，发现可以直接输入 IP 地址 <code>220.181.38.148</code> 打开网页，也可以正常登录聊天软件，但只要在浏览器输入网址域名就提示“无法找到服务器”。最可能的原因是（ ）。<br/>
A. 网卡驱动损坏 &nbsp;&nbsp; B. 默认网关配置错误 &nbsp;&nbsp; C. 未正确配置本地域名服务器（DNS） &nbsp;&nbsp; D. IP 地址冲突""",
            r"""第（1）问抓住“由谁负责继续查下去”这一核心差异（被查者代查到底 = 递归；被查者指路、原查询者亲自再问 = 迭代）；第（2）问“IP 通但域名不通”是 DNS 故障的教科书级特征！""",
            [
                r"""<strong>（1）递归查询 vs 迭代查询</strong>：<br/>
• <strong>递归查询</strong>：若被查询的域名服务器不知道目标域名对应的 IP，它就以 DNS 客户的身份<strong>替原查询者继续向其他域名服务器发出查询</strong>，直到拿到最终结果再返回给原查询者（减轻客户端负担，加重被查服务器负担）。<br/>
• <strong>迭代查询</strong>：若被查询的域名服务器不知道最终 IP，它<strong>不代为继续查询</strong>，而是把<strong>下一步应当查询的域名服务器 IP</strong> 告诉原查询者，由原查询者自己再去逐级询问（大幅减轻根/顶级服务器负担）。<br/>
• <strong>实际分工</strong>：<strong>主机 → 本地域名服务器</strong>一般采用<strong>递归查询</strong>；<strong>本地域名服务器 → 根 / 顶级 / 权限域名服务器</strong>通常采用<strong>迭代查询</strong>。""",
                r"""<strong>（2）选 C</strong>：能直接用 IP 访问外网网页说明物理层、网卡、IP 地址与默认网关全部正常，唯独缺少“域名 → IP”的翻译环节，必是 <strong>DNS 配置异常</strong>！""",
            ],
            r"""易错核验：如果问“主机的 DNS 缓存里已经有目标域名记录时，还需要找根域名服务器吗？”，答案是<strong>不需要</strong>，直接本地秒返！""",
            tag="简答+情景必考题",
        ),
        warn(
            "DNS 超级高频判断题避坑清单",
            [
                r"""<strong>坑 1（域 vs 区）</strong>：DNS 服务器的管辖范围以<strong>“区（Zone）”</strong>为单位，不是以“域（Domain）”为单位！""",
                r"""<strong>坑 2（域名与物理位置/IP 点数）</strong>：域名只是逻辑组织概念，与物理地点、IP 子网无关；域名里的“点”和 IP 里的“点”<strong>没有一一对应关系</strong>！""",
                r"""<strong>坑 3（根服务器为什么能抗住全球访问？）</strong>：靠两大法宝——① <strong>任播（Anycast）</strong>全球部署大量镜像；② 各级域名服务器普遍采用<strong>名字高速缓存</strong>！""",
            ],
        ),
        tip(
            "湖科大速记口诀",
            r"""<strong>“域名树状无大小写，管辖单位叫做区（Zone）；主机到本地走递归，本地问根顶权走迭代；根用任播权主从，缓存 TTL 越大越省网、越小越保鲜！”</strong>""",
        ),
    ),
    section(
        "cn-ch5-kp2",
        "考点 2：文件传送协议 FTP、TFTP 与远程终端协议 TELNET",
        "★ 核心考点（简答 + 端口必考）",
        intuition(
            "湖科大生活类比：“打电话指挥（控制连接 21）+ 货车专门拉货（数据连接 20）”——秒懂 FTP 双连接！",
            [
                r"""网上传大文件时，<strong>FTP（文件传送协议）</strong>有一个独步江湖的设计：它竟然同时建立<strong>两条并行的 TCP 连接</strong>！""",
                r"""为什么一条连接不够用？想象一下：货车司机正帮你拉一车 50 GB 的巨型电影，你突然发现发错文件了，想喊“立刻停下别拉了！”。如果指令和货物挤在一条通道里，你的“停下！”指令得排在 50 GB 货物屁股后面等两小时才传到！""",
                r"""于是 FTP 把“指挥通道”和“拉货通道”彻底拆开：<br/>
• <strong>控制连接（熟知端口 <code>21</code>）</strong>：相当于对讲机，<strong>整个会话期间一直保持打开</strong>，专门发登录、切换目录、暂停/终止等短命令；<br/>
• <strong>数据连接（熟知端口 <code>20</code>）</strong>：相当于货车，<strong>实际用于传输文件数据</strong>，传完一个文件就关掉，下传新文件再重开！互不干扰、随时叫停！""",
            ],
        ),
        principle(
            "核心概念：FTP 双并行连接与主/从属进程模型、TFTP 与 TELNET 全面对比",
            [
                r"""<strong>FTP（文件传送协议）核心工作机制</strong>：<br/>
• <strong>工作方式与可靠性</strong>：采用 <strong>C/S 方式</strong>，基于可靠的 <strong>TCP</strong> 协议；提供交互式访问，<strong>屏蔽了各计算机系统的细节差异</strong>（文件存储格式、目录结构、操作命令及访问控制），非常适合在<strong>异构网络</strong>中任意计算机之间传送文件。<br/>
• <strong>主进程与从属进程模型</strong>：FTP 服务器进程由 <strong>1 个主进程</strong>（负责监听端口 21、接受新客户请求）和 <strong>若干个从属进程</strong>（负责处理单个客户的实际请求，具体又分为控制进程和数据传送进程）组成，从而可同时为多个客户服务。<br/>
• <strong>双并行 TCP 连接</strong>：① <strong>控制连接（服务器熟知端口 <code>21</code>）</strong>：传输控制信息（带外传送），<strong>整个会话期间一直保持打开</strong>；② <strong>数据连接（服务器熟知端口 <code>20</code>，主动模式）</strong>：<strong>实际用于传输文件</strong>（每次文件传送临时建立、传完释放）。<br/>
• <strong>双连接分离的好处（简答必背！）</strong>：① 避免控制信息与文件数据混在一起发生混乱；② 使协议更加简单、分工明确、易于实现；③ <strong>在传输文件过程中，仍可随时通过控制连接发送命令（如中止传输）</strong>！""",
                r"""<strong>TFTP（简单文件传送协议）</strong>：基于 <strong>UDP</strong>（熟知端口 <strong><code>69</code></strong>），C/S 方式。设计极简、代码很小（可烧录在只读存储器 ROM 中用于无盘工作站启动），<strong>只支持文件传输而不支持交互、没有复杂目录浏览与身份权限控制</strong>；每次传送固定 512 B 数据块并采用类似停等协议自带超时重传。""",
                r"""<strong>TELNET（远程终端协议）</strong>：基于 <strong>TCP</strong>（熟知端口 <strong><code>23</code></strong>），C/S 方式。将用户的敲击键盘输入传到远地主机，再把远地主机的输出返回到本地用户屏幕，提供<strong>透明</strong>的远程登录服务；为屏蔽不同操作系统（Windows/Linux/Mac）的键盘字符与控制符差异，采用<strong>网络虚拟终端（NVT）</strong>标准格式统一转换！（注：明文传输不安全，现代生产多用加密的 SSH 端口 22。）""",
            ],
        ),
        table(
            ["对比项目", "FTP（文件传送协议）", "TFTP（简单文件传送协议）", "TELNET（远程终端协议）"],
            [
                ["<strong>运输层协议</strong>", "<strong>TCP</strong>（可靠）", "<strong>UDP</strong>（轻量，应用层自带停等）", "<strong>TCP</strong>（可靠）"],
                ["<strong>熟知端口号</strong>", "<strong><code>21</code></strong>（控制）/ <strong><code>20</code></strong>（数据）", "<strong><code>69</code></strong>", "<strong><code>23</code></strong>"],
                ["<strong>连接方式</strong>", "<strong>双并行 TCP 连接</strong>（控制长开、数据按需）", "无连接 UDP（每次 512 B 块）", "单条 TCP 连接"],
                ["<strong>核心特点与场景</strong>", "交互访问、权限完善，屏蔽系统差异，适<strong>异构网络传大文件</strong>", "代码小开销低，无交互与权限控制，适小文件与 ROM 引导", "使用 <strong>NVT</strong> 屏蔽终端差异，提供<strong>透明</strong>远程登录"],
            ],
        ),
        diagram(
            "FTP 主进程/从属进程与双并行 TCP 连接架构图",
            r"""┌──────────────── FTP 客户端 ────────────────┐        ┌──────────────── FTP 服务器 ────────────────┐
│  [用户接口] ──► [控制进程] ◄═══ 控制连接 (TCP 21, 会话全程一直打开!) ═══► [控制进程] ◄─┐ [主进程]      │
│                                                                           (从属)    │ (监听端口21) │
│                 [数据传送] ◄═══ 数据连接 (TCP 20, 实际传文件, 传完即关) ══► [数据传送] ◄─┘              │
└────────────────────────────────────────────┘        └──────────────────────────────────────────────┘""",
            "高能考点：若 FTP 客户在一次会话中连续下载了 3 个文件，则整个过程共建立了【1 条控制连接 + 3 条数据连接 = 4 条 TCP 连接】！",
        ),
        derivation(
            "细节推演：FTP 下载 n 个文件时，控制连接与数据连接各建立几次？",
            [
                r"""客户登录 FTP 服务器时，先向端口 <code>21</code> 发起 <strong>1 次</strong>控制连接，该连接直到用户敲 <code>quit</code> 退出会话前一直不断开。""",
                r"""之后每下载（或上传、或列目录 <code>ls</code>）<strong>1 个文件</strong>，就专门建立 <strong>1 条新的数据连接</strong>（主动模式下服务器从端口 <code>20</code> 发起连接到客户端临时端口），该文件传完立即释放数据连接（借 TCP 的 <code>FIN</code> 恰好作为文件结束 EOF 标志！）。""",
                r"""因此，一次会话连续下载 $n$ 个文件，共需 <strong>1 条控制连接 + $n$ 条数据连接</strong>！""",
            ],
        ),
        example(
            "期末简答 + 端口计算经典题：FTP 双连接原理与三协议辨析",
            r"""（1）【简答必背】FTP 协议在传输文件时为什么使用两个不同的端口号（21 和 20）分别建立控制连接和数据连接？<br/>
（2）【场景计算】某用户打开 FTP 客户端登录远端 FTP 服务器，在同一次会话中先浏览了一次目录，随后连续下载了 2 个视频文件，最后退出登录。若全程采用主动模式，请问服务器端参与通信的熟知端口号有哪些？整个过程共建立了几条控制连接和几条数据连接？（注：列出目录也通过数据连接传送）""",
            r"""第（1）问紧扣“职责清晰、不混淆、传输中仍可随时发送控制指令（带外控制）”三点；第（2）问数清“控制 1 条全程在线，每次数据/目录传送各开 1 条数据连接”！""",
            [
                r"""<strong>（1）FTP 双端口分离的三大好处</strong>：<br/>
① 控制信息与文件数据走独立通道，<strong>避免控制连接与数据连接发生混乱</strong>；<br/>
② <strong>协议更简单、分工明确、易于实现</strong>（且可用数据连接的关闭自然标识文件传送结束）；<br/>
③ <strong>支持带外控制</strong>——在传输大文件的过程中，用户仍可随时通过保持打开的控制连接发送中止传输、查询进度等控制命令。""",
                r"""<strong>（2）端口与连接统计</strong>：<br/>
• 服务器端熟知端口号：控制连接用 <strong><code>21</code></strong>，数据连接用 <strong><code>20</code></strong>；<br/>
• 控制连接数：<strong>1 条</strong>（整个会话全程保持打开）；<br/>
• 数据连接数：1 次列目录 + 2 个视频文件 = <strong>3 条</strong>（各自用完即关闭）。""",
            ],
            r"""核验提醒：务必记住 <code>21</code> 是<strong>控制</strong>、<code>20</code> 是<strong>数据</strong>——很多同学考场上紧张把 20 和 21 写反！记法：“<strong>先二一（21）打电话控制谈妥，再二零（20）开车拉数据！</strong>”""",
            tag="简答+端口必考题",
        ),
        warn(
            "高频考场避坑",
            [
                r"""<strong>坑 1（20 与 21 别写反！）</strong>：<strong>21 = 控制连接（全程保持）</strong>，<strong>20 = 数据连接（传文件）</strong>！""",
                r"""<strong>坑 2（FTP vs TFTP 运输层别混）</strong>：FTP 走 <strong>TCP（21/20）</strong>；TFTP 走 <strong>UDP（69）</strong>！""",
                r"""<strong>坑 3（TELNET 的核心机制）</strong>：走 <strong>TCP（23）</strong>，用 <strong>NVT（网络虚拟终端）</strong>屏蔽不同主机操作系统的格式差异，提供透明远程登录。""",
            ],
        ),
        tip(
            "湖科大速记口诀",
            r"""<strong>“FTP 走 TCP 双路行，二一控、二零传，主从进程不混乱；TFTP 走 UDP 六九极简传；TELNET 二三配 NVT，透明登录跨系统！”</strong>""",
        ),
    ),
    section(
        "cn-ch5-kp3",
        "考点 3：万维网 WWW、电子邮件与拓展考点",
        "★ 核心考点",
        intuition(
            "湖科大生活类比：“餐厅菜单（HTML）+ 点菜员（HTTP）+ 门牌号（URL）”与“邮局寄信（SMTP）+ 取信（POP3/IMAP）”",
            [
                r"""<strong>万维网（WWW）</strong>就像一家全球巨型图书馆：每本书都有唯一索书号（<strong>URL</strong>），书本本身用统一排版语言写成（<strong>HTML/CSS</strong>），借还书遵循一套礼貌的问答规矩（<strong>HTTP</strong>），常看的书直接放在小区门口借阅柜里（<strong>代理服务器 Web Cache</strong>），图书馆为了记住你是谁还发给你一张小会员卡（<strong>Cookie</strong>）！""",
                r"""<strong>电子邮件系统</strong>更像真实邮政：你写好信交给<strong>你家门口的邮局（发送方邮件服务器）</strong>用的是 <strong>SMTP（推信，TCP 25）</strong>，你家邮局跨省送到<strong>收件人城市的邮局（接收方邮件服务器）</strong>依然用 <strong>SMTP（推信，TCP 25）</strong>！注意——<strong>你的手机绝不会直接把信塞给对方的手机</strong>！最后收件人什么时候有空，什么时候自己去自己邮局信箱里把信<strong>拉</strong>回来——用的就是 <strong>POP3（TCP 110）</strong> 或更高级的 <strong>IMAP</strong>！""",
            ],
        ),
        principle(
            "核心概念：WWW 四大技术、HTTP/1.0 vs 1.1、电子邮件全协议栈及拓展协议（DHCP/SNMP/P2P）",
            [
                r"""<strong>一、万维网 WWW（大规模联机式信息储藏所）四大技术</strong>：<br/>
• <strong>URL（统一资源定位符）</strong>：<code>&lt;协议&gt;://&lt;主机&gt;:&lt;端口&gt;/&lt;路径&gt;</code>（HTTP 默认 80 可省）。<strong>大小写高频坑</strong>：<strong>协议和主机名不区分大小写，但路径中的字符有时区分大小写！</strong><br/>
• <strong>HTTP（超文本传送协议）</strong>：面向事务的 C/S 协议，基于 <strong>TCP（端口 80）</strong>——<strong>HTTP 本身无连接、无状态</strong>，报文丢失由 <strong>TCP 负责重传</strong>（绝不是浏览器与服务器在应用层协调重发！）；面向正文（ASCII 码串），分请求报文和响应报文。<br/>
  – <strong>HTTP/1.0 vs HTTP/1.1</strong>：<code>HTTP/1.0</code> 每次请求一个对象都要重新建立并释放一次 TCP 连接（<strong>非持续连接</strong>，每对象至少耗 $2\text{ RTT}$：1 RTT 建 TCP + 1 RTT 请响应）；<strong><code>HTTP/1.1</code> 默认采用持续连接</strong>（发完响应后保持 TCP 连接复用，分非流水线和流水线两种，极大减少握手时延与开销！）。<br/>
  – <strong>状态码 5 大类</strong>：<code>1xx</code> 通知信息；<strong><code>2xx</code> 成功（如 200 OK、202 Accepted）</strong>；<code>3xx</code> 重定向（如 301/302）；<code>4xx</code> 客户差错（如 <strong>404 Not Found</strong>）；<code>5xx</code> 服务器差错（如 500/502）。<br/>
  – <strong>代理服务器（万维网高速缓存 Web Cache）</strong>：把近期请求和响应暂存在本地磁盘，命中时直接本地极速返回，大幅减少用户访问时延与广域网链路流量！<br/>
• <strong>HTML / CSS、静/动态页面、Cookie 与搜索引擎</strong>：HTML 管结构（仅 <code>.html/.htm</code> 后缀才按 HTML 解释标签），CSS 管样式；<strong>静态页面</strong>内容固定不变，<strong>动态页面</strong>由<strong>服务器端</strong>应用程序在响应请求时动态创建（差异在服务器端，浏览器端显示无区别）；<strong>Cookie</strong> 是服务器发给客户端的唯一状态识别码（用于克服 HTTP 无状态），<strong>Cookie 只是纯文本数据，绝不会把计算机病毒带到用户计算机！</strong>搜索引擎分<strong>全文检索</strong>（纯技术自动爬虫检索）和<strong>分类目录</strong>两类。""",
                r"""<strong>二、电子邮件系统（用户代理 UA + 邮件服务器 + 三大协议 + MIME）</strong>：<br/>
• <strong>邮箱地址格式</strong>：<code>收件人邮箱名@邮箱所在主机的域名</code>（如 <code>wangxing@inhe.net</code>；在 Foxmail 配置 163 邮箱发送服务器填 <code>smtp.163.com</code>）。<br/>
• <strong>SMTP（简单邮件传送协议，TCP 端口 <code>25</code>）</strong>：用于 <code>发送方 UA → 发送方邮件服务器</code> 以及 <code>发送方邮件服务器 → 接收方邮件服务器</code>（均为主动“推”！）。基于 <strong>7 位 ASCII 码</strong>，工作分<strong>连接建立 → 邮件传送 → 连接释放</strong>三阶段。<br/>
• <strong>POP3（TCP 端口 <code>110</code>）vs IMAP（TCP 端口 <code>143</code>）</strong>：用于 <code>接收方 UA ← 接收方邮件服务器</code>（“拉”取邮件）。<strong>POP3</strong> 功能简单，操作仅反映在本地客户端（默认下载后从服务器删除）；<strong>IMAP</strong> 功能强大，支持客户端与服务器邮箱<strong>双向实时同步</strong>，可在服务器建文件夹（如垃圾/广告邮件夹）及只下载邮件头再按需下附件！<br/>
• <strong>MIME（通用互联网邮件扩充）</strong>：因 SMTP 只能传 7 位 ASCII 文本，<strong>MIME 在不改动原 SMTP 的前提下</strong>，定义内容类型和编码转换（如 Base64），使电子邮件能传送<strong>中文、声音、图片、视频</strong>等多种非 ASCII 与多媒体数据！""",
                r"""<strong>三、题库必考拓展考点（DHCP / SNMP / P2P / Socket）</strong>：<br/>
• <strong>DHCP（动态主机配置协议）</strong>：提供<strong>即插即用连网机制</strong>（自动分配 IP、子网掩码、默认网关、DNS 服务器）。报文封装在 <strong>UDP</strong> 中（<strong>服务器端口 <code>67</code>，客户端口 <code>68</code></strong>）。主机刚连网无 IP 时，以源 IP <code>0.0.0.0</code>、目的 IP <strong><code>255.255.255.255</code>（受限广播）</strong>发送发现报文 <strong><code>DHCPDISCOVER</code></strong>，DHCP 服务器回送提供报文 <strong><code>DHCPOFFER</code></strong>（接着 <code>DHCPREQUEST</code> → <code>DHCPACK</code>）。<br/>
• <strong>SNMP（简单网络管理协议，UDP <code>161/162</code>）</strong>：用于监视网络性能、检测分析差错、配置网络设备；由<strong>SNMP 本身、管理信息结构 SMI、管理信息库 MIB</strong> 三部分组成；对不支持 SNMP 的老旧设备通过<strong>委托代理（Proxy Agent）</strong>进行协议转换管理。<br/>
• <strong>P2P 应用</strong>：实质是一种特殊的 C/S 方式（每台对等方既是客户又是服务器），<strong>P2P 文件分发不需要使用集中式的媒体服务器</strong>！<br/>
• <strong>进程通信起点 & 概念辨析</strong>：应用进程（客户或服务器）通信前须首先发出 <strong><code>socket</code> 系统调用</strong>向操作系统申请创建套接字；<strong>应用层协议只是网络应用的组成部分，绝不是同一概念</strong>！""",
            ],
        ),
        diagram(
            "电子邮件发送与接收全链路协议分工图（最易考错点一目了然！）",
            r"""[发件人 UA] ──(SMTP, TCP 25)──► [发送方邮件服务器] ──(SMTP, TCP 25)──► [接收方邮件服务器]
 (Foxmail/网页)  (用MIME转ASCII)    (如 smtp.163.com)     (跨网推信!)       (存进收件人邮箱)
                                                                                 │
                                                             (POP3:110 或 IMAP:143, 拉信!)
                                                                                 ▼
                                                                           [收件人 UA]
  ★ 注意：若使用浏览器登录网易/QQ邮箱(Webmail)，则 [UA ↔ 邮件服务器] 改走 HTTP/HTTPS，
          但 [发送方邮件服务器 → 接收方邮件服务器] 依然永远是 SMTP！""",
            "记住铁律：发信（UA→发服、发服→收服）全用 SMTP(25)；收信（收服→收件人UA）用 POP3(110) 或 IMAP(143)，绝不用 SMTP！",
        ),
        table(
            ["协议 / 技术", "传输层与端口", "核心功能与期末高频判断点"],
            [
                ["<strong>HTTP/1.0 vs 1.1</strong>", "TCP <code>80</code>", "1.0 非持续连接（每次重握手）；<strong>1.1 持续连接</strong>复用 TCP；丢包由 <strong>TCP 重传</strong>。"],
                ["<strong>SMTP + MIME</strong>", "TCP <code>25</code>", "推信协议，仅传 ASCII；<strong>MIME</strong> 扩充支持中文与音视频多媒体。"],
                ["<strong>POP3 vs IMAP</strong>", "TCP <code>110</code> / <code>143</code>", "拉信协议；POP3 仅客户端操作，<strong>IMAP 实现客户端与服务器双向同步</strong>。"],
                ["<strong>DHCP</strong>", "UDP <code>67</code>(服)/<code>68</code>(客)", "即插即用动态配 IP；广播 <code>DHCPDISCOVER</code>(<code>255.255.255.255</code>) → <code>DHCPOFFER</code>。"],
                ["<strong>SNMP</strong>", "UDP <code>161/162</code>", "由 <strong>SNMP + SMI + MIB</strong> 组成；非 SNMP 设备靠<strong>委托代理</strong>管理。"],
            ],
        ),
        formula(
            "HTTP/1.0 非持续连接 vs HTTP/1.1 持续连接访问网页耗时计算（408/期末常考！）",
            [
                r"""设浏览器已解析出服务器 IP，往返时间为 $\text{RTT}$，一个基础 HTML 页面内嵌 $M$ 张图片（忽略对象本身发送时延，不考虑并行 TCP 连接）：""",
                r"""① <strong>HTTP/1.0 非持续连接（串行）</strong>：每次请求 1 个对象都要“1 RTT 建 TCP + 1 RTT 传对象”$= 2\text{ RTT}$，共 $1 + M$ 个对象：$$T_{\text{非持续}} = 2(1 + M)\cdot\text{RTT}$$""",
                r"""② <strong>HTTP/1.1 持续连接（非流水线）</strong>：只需最初 1 RTT 建 1 条 TCP，接着依次请求基础页面和 $M$ 张图片（各耗 1 RTT）：$$T_{\text{持续非流水}} = (2 + M)\cdot\text{RTT}$$""",
                r"""③ <strong>HTTP/1.1 持续连接（流水线）</strong>：1 RTT 建 TCP + 1 RTT 取基础页面 + 1 RTT 一口气并发请求并收回全部 $M$ 张图片：$$T_{\text{持续流水}} = 3\cdot\text{RTT}$$""",
            ],
        ),
        example(
            "综合演练：HTTP 持续连接耗时计算 + 邮件/DHCP/Cookie 高频排雷",
            r"""（1）【计算】浏览器请求一个包含 4 张小图片的 HTML 主页（已知服务器 IP，忽略文件传输时间，假设只开单条串行连接），若 $\text{RTT} = 20\text{ ms}$，分别计算采用 ① HTTP/1.0 非持续连接、② HTTP/1.1 非流水线持续连接、③ HTTP/1.1 流水线持续连接 所需的总时间。<br/>
（2）【判断三连】判断以下说法正误：<br/>
① URL 中的协议名、主机名和路径名均不区分大小写。（ ）<br/>
② Cookie 保存在用户本地硬盘中，可能携带计算机病毒破坏用户系统。（ ）<br/>
③ 电子邮件系统中，收件人从接收方邮件服务器读取邮件使用 SMTP 协议。（ ）""",
            r"""第（1）问直接代入 $M = 4$ 套三种连接模式的 RTT 公式；第（2）问逐个精准爆破 URL 路径大小写、Cookie 纯文本安全性和 SMTP/POP3 分工三大高频陷阱！""",
            [
                r"""<strong>（1）三种 HTTP 模式总耗时计算</strong>（$M = 4$，$\text{RTT} = 20\text{ ms}$）：<br/>
• ① <strong>HTTP/1.0 非持续连接</strong>：共 $1+4=5$ 个对象，每个占 $2\text{ RTT}$ ⇒ $2 \times 5 \times 20 = \mathbf{200\text{ ms}}$；<br/>
• ② <strong>HTTP/1.1 非流水线持续连接</strong>：1 RTT 建 TCP + 5 次顺序请求响应 ⇒ $(1 + 5) \times 20 = \mathbf{120\text{ ms}}$；<br/>
• ③ <strong>HTTP/1.1 流水线持续连接</strong>：1 RTT 建 TCP + 1 RTT 取 HTML + 1 RTT 打包取全部 4 张图 ⇒ $3 \times 20 = \mathbf{60\text{ ms}}$！""",
                r"""<strong>（2）三道高频判断题解析</strong>：<br/>
• ① <strong>错误（×）</strong>：URL 中协议和主机名不区分大小写，但<strong>路径中的字符有时区分大小写</strong>（如 Linux Web 服务器路径严格区分大小写）！<br/>
• ② <strong>错误（×）</strong>：Cookie 只是纯文本状态识别码（不可执行程序），<strong>不会把计算机病毒带到用户计算机</strong>（但存在隐私追踪隐患）。<br/>
• ③ <strong>错误（×）</strong>：收件人从接收方邮件服务器<strong>读取邮件</strong>使用的是 <strong>POP3（或 IMAP）</strong>，而不是 SMTP！""",
            ],
            r"""延伸核验：如果第（1）问中<strong>没有提前知道服务器 IP</strong>，那么上述所有时间前面还得再加一次 DNS 解析耗时！""",
            tag="计算+判断高频母题",
        ),
        warn(
            "应用层压轴避坑清单",
            [
                r"""<strong>坑 1</strong>：HTTP 报文丢失是由<strong>下层 TCP 负责重传</strong>，不是由浏览器和 Web 服务器在应用层重发！""",
                r"""<strong>坑 2</strong>：HTTP 状态码 <code>202</code> 属于 <strong><code>2xx</code> 成功类</strong>，<code>404</code> 属于 <strong><code>4xx</code> 客户差错</strong>，<code>5xx</code> 属于服务器差错！""",
                r"""<strong>坑 3</strong>：DHCP 使用 <strong>UDP（不是 TCP！）</strong>，因为刚开机还没拿到 IP 地址，根本没法做 TCP 三次握手！""",
                r"""<strong>坑 4</strong>：<strong>应用层协议 $\ne$ 网络应用</strong>（比如万维网是网络应用，HTTP 只是它里面的应用层协议之一）。""",
            ],
        ),
        tip(
            "名师速记口诀",
            r"""<strong>“HTTP 1.0 一次一连、1.1 持续复用，丢包全靠 TCP；Cookie 记状态绝不带毒；发信双段 SMTP(25) 配 MIME，收信 POP3(110) 换 IMAP 同步；DHCP 走 UDP 广播发（67/68），SNMP 三件套 SMI/MIB 加委托！”</strong>""",
        ),
    ),
]
