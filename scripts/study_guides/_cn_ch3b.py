# -*- coding: utf-8 -*-
"""计算机网络（谢希仁第8版）第 4 章（ch=3）：网络层（下：考点 7–11）。"""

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

CH3B_SECTIONS = [
    section(
        "cn-ch3-kp7",
        "考点 7：无分类域间路由 CIDR",
        "★ 核心考点（汇聚 + 最长前缀必考）",
        intuition(
            "湖科大生活类比：“打破大中小固定套餐，改按需称斤卖”+“把整条街合并成一条快递总路线”",
            [
                r"""分类 IP 地址有个致命毛病：一家只需要 2000 个 IP 的中型公司，C 类（254 个）太小不够用，申请 B 类（65534 个）又直接浪费掉 6 万多个！如果给它发 8 个零散 C 类地址块，全球主干路由器表就得多写 8 行，瞬间撑爆内存！""",
                r"""<strong>CIDR（无分类域间路由）</strong>一招根治两大顽疾：<br/>
① <strong>消除 A/B/C 类死板界限</strong>：不再管什么分类和子网，统一变成无分类两级 <code>{网络前缀, 主机号}</code>，斜杠后面写个数字 <code>/n</code> 表示前 $n$ 位是网络前缀（想买 2000 个地址？直接给你一个 <code>/21</code> 块，刚好 $2^{11} = 2048$ 个，一寸不浪费！）；<br/>
② <strong>路由聚合（构成超网）</strong>：既然这 8 个连续 C 类地址块前 21 位一模一样，外界主干路由器就把 8 条路由<strong>压缩合并成 1 条 <code>/21</code> 总路由</strong>！<br/>
③ <strong>最长前缀匹配（最佳匹配）</strong>：万一某条特别具体的分部路由（如 <code>/26</code>）和总公司大路由（<code>/21</code>）同时匹配了同一个目的 IP 怎么办？就像寄快递同时写了“广东省”和“广东省广州市天河区五山路”——<strong>当然选写得最具体（前缀最长）的那一条！</strong>""",
            ],
        ),
        principle(
            "核心概念：斜线记法、地址块规模、路由聚合（超网）与最长前缀匹配",
            [
                r"""<strong>无分类两级编址与斜线记法</strong>：格式为 <code>IP地址 ::= {&lt;网络前缀&gt;, &lt;主机号&gt;}</code>，写作 <code>a.b.c.d/n</code>（如 <code>128.14.35.7/20</code>），其中 <code>/n</code> 代表 32 位地址掩码中左边连续 <strong><code>1</code> 的个数</strong>。""",
                r"""<strong>CIDR 地址块大小与起止边界</strong>：前缀长 $n$ 位，则主机号长 $32 - n$ 位，该地址块共包含 <strong>$2^{32-n}$ 个 IP 地址</strong>（若表示整个块，把后 $32-n$ 位全置 0 得最小地址/网络前缀，全置 1 得最大地址/广播地址；有效可用主机数扣全 0 全 1 后为 $2^{32-n}-2$）。""",
                r"""<strong>路由聚合（Route Aggregation，又称构成超网 Supernetting）</strong>：将多个具有相同网络前缀的连续 CIDR 地址块（或 C 类网）聚合成一个更短前缀的大 CIDR 地址块，用一条路由表项概括多个网络，显著<strong>减少路由器路由表项目数与路由信息交换开销</strong>。""",
                r"""<strong>最长前缀匹配（Longest-Prefix Matching，最佳匹配）</strong>：查找 CIDR 转发表时，可能同时匹配到多个路由表项，应当从匹配结果中选择<strong>具有最长网络前缀（<code>/n</code> 数值最大）</strong>的路由！因为<strong>前缀越长，其地址块越小，因而路由越具体</strong>。现代路由器常使用<strong>二叉线索（Trie）</strong>数据结构加速最长前缀查找。""",
            ],
        ),
        diagram(
            "路由聚合（找最长公共二进制前缀）原理图解",
            r"""待聚合的 4 个连续网段（前两字节 206.0 相同，展开第 3 字节 8 位二进制）:
  206.0.68.0/24  →  206 . 0 . [0 1 0 0 0 1|0 0] . 00000000
  206.0.69.0/24  →  206 . 0 . [0 1 0 0 0 1|0 1] . 00000000
  206.0.70.0/24  →  206 . 0 . [0 1 0 0 0 1|1 0] . 00000000
  206.0.71.0/24  →  206 . 0 . [0 1 0 0 0 1|1 1] . 00000000
                               ▲──────────▲
                   从左往右全部相同的公共前缀: 8 + 8 + 6 = 22 位!
  ★ 聚合结果: 公共部分照抄, 后面全补0 → 206.0.68.0/22 (覆盖 .68 ~ .71 共 4 个 /24 块!)""",
            "注意核验：聚合块的起始数字 68 必须能被块数 4 整除（68 = 17×4 ✅）；若变成 69~72，则不能直接聚成 /22！",
        ),
        formula(
            "CIDR 地址数计算与聚合快速公式",
            [
                r"""① <strong>地址块总地址数</strong>：$$N_{\text{总}} = 2^{32 - n}$$（例：<code>/20</code> 包含 $2^{12} = 4096$ 个地址，恰好等价于 $\frac{4096}{256} = 16$ 个连续 C 类网络！）""",
                r"""② <strong>路由聚合三步手算法</strong>：<br/>
• 第 1 步：找到发生变化的<strong>第一个关键字节</strong>，将其全部展开为 8 位二进制；<br/>
• 第 2 步：从最高位往右逐位比对，数出所有地址完全一致的<strong>最长公共前缀位数 $L$</strong>（总前缀 $n = \text{前面相同字节数}\times 8 + L$）；<br/>
• 第 3 步：公共前缀保持不变，右侧其余比特全部清 <code>0</code>，写回点分十进制并附 <code>/n</code>！""",
            ],
        ),
        derivation(
            "高阶避坑推导：为什么 206.0.69.0/24、70.0/24、71.0/24、72.0/24 不能聚合成 /22？",
            [
                r"""把 69、70、71、72 展开成 8 位二进制：<br/>
• $69 = \texttt{01000101}$；$70 = \texttt{01000110}$；$71 = \texttt{01000111}$；$72 = \texttt{01001000}$！""",
                r"""从左往右比对，第 5 位上 <code>01000...</code> 和 <code>01001...</code> 就已经分道扬镳了！它们的最长公共前缀只有前 4 位（<code>0100</code>），总前缀退化到 $16 + 4 = 20$（<code>206.0.64.0/20</code>），覆盖了 <code>.64 ~ .79</code> 足足 16 个 C 类网，把不属于你的 12 个陌生网段全吸进来了！""",
                r"""<strong>启示</strong>：永远不要凭十进制“数着是 4 个连续数”就盲写 <code>/22</code>，<strong>必须展开二进制核对公共前缀！</strong>""",
            ],
        ),
        example(
            "期末必考双连大题：CIDR 路由聚合 + 最长前缀匹配查表",
            r"""（1）【路由聚合】某 ISP 给一所高校分配了以下 4 个连续的 C 类地址块：<code>212.56.132.0/24</code>、<code>212.56.133.0/24</code>、<code>212.56.134.0/24</code>、<code>212.56.135.0/24</code>。请给出它们的最小聚合（超网）CIDR 地址块，并计算该地址块包含的总地址数与可用主机数。<br/>
（2）【最长前缀匹配】某路由器的 CIDR 转发表有如下 3 条表项：<br/>
• R1：<code>206.0.64.0/18</code> → 下一跳 A；<br/>
• R2：<code>206.0.68.0/22</code> → 下一跳 B；<br/>
• R3：<code>206.0.71.128/25</code> → 下一跳 C。<br/>
当收到目的地址为 <code>206.0.71.130</code> 的分组时，应转发给哪个下一跳？请写出完整匹配验证过程。""",
            r"""第（1）问展开第 3 字节（132~135）找二进制公共前缀；第（2）问把 <code>206.0.71.130</code> 逐条与 R1、R2、R3 核对，<strong>所有命中的都列出来，再挑斜杠后数字最大的！</strong>""",
            [
                r"""<strong>（1）CIDR 路由聚合</strong>：<br/>
• 前两字节 <code>212.56</code>（16 位）完全相同，展开第 3 字节：<br/>
  – $132 = 128 + 4 = \texttt{10000100}$<br/>
  – $133 = 128 + 5 = \texttt{10000101}$<br/>
  – $134 = 128 + 6 = \texttt{10000110}$<br/>
  – $135 = 128 + 7 = \texttt{10000111}$<br/>
• 第 3 字节前 <strong>6 位</strong>（<code>100001</code>）完全相同 → 总前缀长度 $n = 16 + 6 = \mathbf{22}$；后 10 位清零得 <code>10000100</code> = <code>132</code>。<br/>
• 聚合结果：<strong><code>212.56.132.0/22</code></strong>（掩码 <code>255.255.252.0</code>）；<br/>
• 总地址数 $= 2^{32-22} = 2^{10} = \mathbf{1024}$ 个；若作单一网段可用主机数 $= 1024 - 2 = \mathbf{1022}$ 台。""",
                r"""<strong>（2）最长前缀匹配验证</strong>（目的 IP = <code>206.0.71.130</code>，其中 $71 = \texttt{01000111}$，$130 = \texttt{10000010}$）：<br/>
• <strong>测 R1（<code>/18</code>，比对前 18 位）</strong>：第 3 字节前 2 位为 <code>01</code>（$=64$），而 $71 = \texttt{01}000111$ 前 2 位也是 <code>01</code> → <strong>匹配 R1（长度 18）</strong>！<br/>
• <strong>测 R2（<code>/22</code>，比对前 22 位）</strong>：<code>68 = 010001 00</code>，<code>71 = 010001 11</code>，前 6 位均为 <code>010001</code> → <strong>匹配 R2（长度 22）</strong>！<br/>
• <strong>测 R3（<code>/25</code>，比对前 25 位）</strong>：前 24 位都是 <code>206.0.71</code>，第 4 字节最高 1 位：<code>128 = 10000000</code>，<code>130 = 10000010</code>，第 25 位均为 <code>1</code> → <strong>匹配 R3（长度 25）</strong>！<br/>
• <strong>最终决策</strong>：三条表项全部匹配，按<strong>最长前缀匹配原则</strong>（$25 \gt 22 \gt 18$），选择前缀最长的 R3，<strong>转发给下一跳 C</strong>！""",
            ],
            r"""变式测试：如果目的地址换成 <code>206.0.71.100</code>（$100 = \texttt{01100100}$，第 25 位为 <code>0</code>），此时 R3 不匹配，只有 R1(/18) 和 R2(/22) 匹配，就选 <strong>下一跳 B</strong>！""",
            tag="期末压轴必考大题",
        ),
        warn(
            "CIDR 高频避坑",
            [
                r"""<strong>陷阱 1（不展开二进制凭感觉聚合）</strong>：务必把变化字节写成 8 位二进制！例如 <code>192.168.1.0/24</code> 和 <code>192.168.2.0/24</code>（<code>00000001</code> vs <code>00000010</code>）聚合结果是 <code>192.168.0.0/22</code>（包含 0,1,2,3），而绝不是 <code>192.168.1.0/23</code>！""",
                r"""<strong>陷阱 2（最长前缀匹配遇上“找到第一条就停”）</strong>：千万不要一匹配上 R1 就直接交卷！必须检查完所有可能更长的表项，取斜杠后数值<strong>最大</strong>的那一条！""",
            ],
        ),
        tip(
            "湖科大速记口诀",
            r"""<strong>“CIDR 斜杠定前缀，无类地址块 $2^{32-n}$；路由聚合展二进制，左起相同留作长，右边统统全归零；查表多中取最长，前缀越长越精准！”</strong>""",
        ),
    ),
    section(
        "cn-ch3-kp8",
        "考点 8：网际控制报文协议 ICMP",
        "★ 核心考点",
        intuition(
            "湖科大生活类比：“快递驿站的异常退件短信 + 查件探针（ping / traceroute）”",
            [
                r"""IP 协议是个“撒手掌柜”，把数据报发出去之后就不管死活了。万一路上某台路由器发现“这个地址根本找不到（终点不可达）”或者“这包裹已经兜了 64 跳 TTL 归零了”，总不能一声不吭直接把包裹扔进垃圾桶、让源主机傻等一辈子吧？""",
                r"""于是 IP 雇了一个贴身小秘书——<strong>ICMP（网际控制报文协议）</strong>！它干两件大事：<br/>
① <strong>异常退件通知（ICMP 差错报告报文）</strong>：分组半路出事被丢弃时，赶紧给源主机发一封“退件诊断书”，告诉源主机怎么死的；<br/>
② <strong>主动体检探针（ICMP 询问报文）</strong>：我们天天在命令行敲的 <code>ping www.baidu.com</code>（测试通不通、测 RTT）和 <code>traceroute / tracert</code>（把沿途经过的每一台路由器 IP 全部照出来！），底层全靠 ICMP 撑腰！""",
            ],
        ),
        principle(
            "核心概念：ICMP 层次地位、两大类报文、不发送差错报告的 5 种情况与两大应用",
            [
                r"""<strong>ICMP 的层次地位（超高频陷阱！）</strong>：ICMP 是 <strong>IP 层（网际层/网络层）协议</strong>！虽然 ICMP 报文装在 IP 数据报的数据部分里传送（IP 首部协议字段 = <code>1</code>），但它<strong>绝不是运输层或应用层的高层协议</strong>！""",
                r"""<strong>两大类 ICMP 报文（谢希仁第 8 版精确分类！）</strong>：<br/>
① <strong>ICMP 差错报告报文（4 种，原“源点抑制”在第 8 版已废弃！）</strong>：<br/>
  – <strong>终点不可达</strong>（路由器或主机无法交付数据报时发送）；<br/>
  – <strong>时间超过</strong>（路由器收到 <code>TTL = 0</code> 的数据报丢弃时发送；或目的主机在规定时间内未收齐一个数据报的全部片时发送）；<br/>
  – <strong>参数问题</strong>（首部中有的字段值不正确）；<br/>
  – <strong>改变路由（重定向 Redirect）</strong>（路由器通知主机下次换一条更好的路由）。<br/>
② <strong>ICMP 询问报文（2 种常用）</strong>：<br/>
  – <strong>回送请求和回答（Echo Request / Reply）</strong>：用于测试目的站是否可达及了解状态（<code>ping</code> 的原理）；<br/>
  – <strong>时间戳请求和回答</strong>：用于时钟同步与时间测量。""",
                r"""<strong>不应发送 ICMP 差错报告报文的 5 种特殊情况（防止风暴，408/期末常考！）</strong>：<br/>
① 对 <strong>ICMP 差错报告报文</strong>不再发送 ICMP 差错报告报文（防止无限套娃报错！）；<br/>
② 对第一个分片的数据报片的<strong>所有后续数据报片</strong>都不发送 ICMP 差错报告报文；<br/>
③ 对具有<strong>多播地址</strong>的数据报都不发送 ICMP 差错报告报文；<br/>
④ 对具有<strong>特殊地址</strong>（如 <code>127.0.0.0</code> 或 <code>0.0.0.0</code>）的数据报不发送 ICMP 差错报告报文。""",
                r"""<strong>两大经典工程应用</strong>：<br/>
• <strong>PING（分组网间探测）</strong>：<strong>应用层直接使用网络层 ICMP</strong> 的典型例子（<strong>不经过 TCP 也不经过 UDP！</strong>），发送 ICMP 回送请求与回答报文测连通性和往返时间 RTT；<br/>
• <strong>Traceroute / tracert（跟踪路由）</strong>：巧妙利用 <strong>IP 首部 TTL 字段 + ICMP“时间超过”与“终点不可达”报文</strong>！源主机先发 <code>TTL = 1</code> 的 UDP 分组（故意写一个非法高端口号），第 1 台路由器减成 0 丢弃并回发“时间超过”暴露自己 IP；接着发 <code>TTL = 2</code> 照出第 2 台路由器……直到到达目的主机，因端口不可达回发“ICMP 终点不可达（端口不可达）”报文，完美绘制整条路径！""",
            ],
        ),
        table(
            ["ICMP 报文大类", "具体报文类型", "触发原因 / 典型应用场景"],
            [
                ["<strong>差错报告报文</strong>", "<strong>终点不可达</strong>", "网络/主机/协议/端口不可达，或需分片但 <code>DF=1</code>。"],
                ["<strong>差错报告报文</strong>", "<strong>时间超过</strong>", "路由器转发时 <code>TTL</code> 减为 0，或分片重组超时（<code>traceroute</code> 核心原理）。"],
                ["<strong>差错报告报文</strong>", "<strong>参数问题</strong>", "IP 数据报首部字段值非法或选项错误。"],
                ["<strong>差错报告报文</strong>", "<strong>改变路由（重定向）</strong>", "默认路由器通知主机存在更优下一跳路径。"],
                ["<strong>询问报文</strong>", "<strong>回送请求与回答</strong>", "<code>ping</code> 命令探测目的主机是否可达并测 RTT。"],
                ["<strong>询问报文</strong>", "<strong>时间戳请求与回答</strong>", "获取对方当前时间，用于时钟同步和往返时间测量。"],
            ],
        ),
        diagram(
            "Traceroute 妙用 TTL + ICMP 探测全路径路由器示意",
            r"""源主机 H ──(TTL=1, 非法UDP端口)──► R1 (TTL→0 丢弃!)
         ◄──(ICMP 时间超过, 源IP=R1)──┘
源主机 H ──(TTL=2, 非法UDP端口)──► R1(TTL=1) ──► R2 (TTL→0 丢弃!)
         ◄──(ICMP 时间超过, 源IP=R2)──────────────┘
源主机 H ──(TTL=3, 非法UDP端口)──► R1 ──► R2 ──► 目的主机 D (端口不存在!)
         ◄──(ICMP 终点不可达:端口不可达, 源IP=D)────────────┘  ⇒ 探测圆满结束!""",
            "记住核心对比：ping 用的是【ICMP 询问报文（回送请求/回答）】；traceroute 用的是【ICMP 差错报告报文（时间超过 + 终点不可达）】！",
        ),
        derivation(
            "思维推演：为什么 ping 命令直接跨越运输层使用 ICMP，而不走 TCP/UDP？",
            [
                r"""ping 的目标是诊断最底层的<strong>网络层连通性</strong>和纯链路往返时延（RTT）。""",
                r"""如果走 TCP，还得先三次握手，且目标服务器可能根本没开某个端口，导致“网络通但端口拒连”的误判。""",
                r"""直接让应用层程序通过原始套接字封装网络层的 <strong>ICMP 回送请求报文</strong>（封装在 IP 数据报里，协议字段 = 1），只要目标主机网络层存活且未禁 ping，操作系统内核网络层就能直接回送回答报文，干净纯粹！""",
            ],
        ),
        example(
            "单选 + 判断精讲：ICMP 层次、报文分类与 traceroute 原理",
            r"""（1）【单选】以下关于 ICMP 协议的叙述中，<strong>错误</strong>的是（ ）。<br/>
A. ICMP 是网络层（IP 层）协议，不是高层协议<br/>
B. <code>ping</code> 命令使用了 ICMP 的回送请求和回送回答报文，且不经过运输层 TCP 或 UDP<br/>
C. <code>traceroute</code> 命令使用了 ICMP 时间超过报文和终点不可达报文<br/>
D. 为了提高可靠性，当一个 ICMP 差错报告报文传输失败时，路由器应再发送一个新的 ICMP 差错报告报文通知源站<br/><br/>
（2）【判断】因为 ICMP 报文是封装在 IP 数据报的数据部分中传送的，所以 ICMP 属于运输层协议。（ ）""",
            r"""抓住 ICMP 两大必考考点：层次定位（绝对属于网络层！）和“禁止对 ICMP 差错报告再发差错报告”的防风暴铁律！""",
            [
                r"""<strong>（1）选 D</strong>：A、B、C 全是谢希仁教材标准原话；D 严重错误——对 <strong>ICMP 差错报告报文不再发送 ICMP 差错报告报文</strong>，否则一旦网络故障，报错报文套报错报文会瞬间引发全网广播风暴瘫痪！""",
                r"""<strong>（2）错误（×）</strong>：ICMP 虽然封装在 IP 数据报中，但它属于<strong>网络层（IP 层）的配套协议</strong>，绝不是运输层协议（同理 ARP 封装在 MAC 帧里，但 ARP 也属于网络层！）。""",
            ],
            r"""考点联动：问“如果 IP 数据报 <code>DF=1</code>（禁止分片）但长度超过下一跳 MTU，路由器会怎么办？”答：丢弃该数据报，并向源站发送 <strong>ICMP 终点不可达（需要分片但 DF 已置位）</strong>差错报告报文！""",
            tag="概念高频辨析题",
        ),
        warn(
            "高频考场避坑",
            [
                r"""<strong>坑 1</strong>：<strong>ICMP 属于网络层（IP 层）</strong>，绝不是运输层或应用层！""",
                r"""<strong>坑 2</strong>：<strong>ping 直接使用网络层 ICMP</strong>，没有经过运输层的 TCP 或 UDP！""",
                r"""<strong>坑 3</strong>：4 种 ICMP 差错报告报文（终点不可达、时间超过、参数问题、改变路由）要会默写，别和询问报文（回送请求/回答、时间戳）搞混！""",
            ],
        ),
        tip(
            "名师速记口诀",
            r"""<strong>“ICMP 在网层，装在 IP 报里面；四差错：终、时、参、改路；两询问：ping 回送与时间戳；差错不报差错免套娃，traceroute 靠 TTL 逐跳查！”</strong>""",
        ),
    ),
    section(
        "cn-ch3-kp9",
        "考点 9：路由选择协议与路由器构成 ★ 核心考点（RIP 更新计算 + 协议对比）",
        "核心考点",
        intuition(
            "湖科大封神类比：“道听途说问邻居（RIP）”vs“全班广播画完整地图（OSPF）”vs“国家外交官谈政治策略（BGP）”",
            [
                r"""前面我们学会了路由器怎么“查路由表转发”，那这张神通广大的路由表到底是怎么填出来的？小网可以网管手工写（<strong>静态路由</strong>），大互联网必须靠路由器自己聊天算出来（<strong>动态自适应路由选择协议</strong>）！""",
                r"""全球互联网太大了，被分成一个个独立管辖的<strong>自治系统（AS，比如中国电信 AS4134、校园网）</strong>，由此诞生了三大传奇路由协议：<br/>
• <strong>RIP（AS 内部，道听途说）</strong>：每 30 秒只跟<strong>隔壁邻居</strong>把自己的整张小本本（全部路由表）互抄一遍，谁说去某地只需跳数更少就听谁的。优点是极其简单；缺点是视野太窄（只认跳数、最多 15 跳，16 跳就放弃），而且一旦路断了，相邻俩路由器互相轻信对方过期的假消息兜圈子，导致<strong>“好消息传播快，坏消息传播慢（慢收敛）”</strong>！<br/>
• <strong>OSPF（AS 内部，全局上帝视角）</strong>：不听二手传话！每台路由器只在链路变化时，把<strong>“我和隔壁谁连着、带宽开销多少”</strong>用<strong>洪泛法</strong>广播给全区<strong>所有路由器</strong>！于是每人手里都有一张一模一样的<strong>全网完整地形图（链路状态数据库）</strong>，各自跑一遍 <strong>Dijkstra 最短路径算法</strong>算出最优路线，彻底根治慢收敛！<br/>
• <strong>BGP-4（AS 之间，外交官谈判）</strong>：跨国/跨运营商之间不能只比谁跳数少（商业政策、结算费、安全禁区才是老大！），于是每个 AS 派出一位 <strong>BGP 发言人</strong>用 <strong>TCP</strong> 握手聊天，只求找一条<strong>“比较好且不兜圈子”</strong>的可达路径！""",
            ],
        ),
        principle(
            "核心概念：三大路由协议全景对比、RIP 更新铁律与路由器内部双结构",
            [
                r"""<strong>层次路由划分</strong>：因互联网规模巨大且各单位需隐藏内部细节，划分为若干<strong>自治系统（AS）</strong>。AS 内部用<strong>内部网关协议（IGP）</strong>如 RIP、OSPF；AS 之间用<strong>外部网关协议（EGP）</strong>如 BGP-4。""",
                r"""<strong>三大协议运输层封装（单选必背！）</strong>：<strong>RIP 封装在 UDP 中（端口 520）</strong>；<strong>OSPF 直接封装在 IP 数据报中（协议号 89，不走 TCP 也不走 UDP！）</strong>；<strong>BGP-4 封装在 TCP 中（端口 179）</strong>！""",
                r"""<strong>RIP 三大核心特点（“三和”口诀）</strong>：① 仅和<strong>相邻路由器</strong>交换信息；② 交换的是本路由器知道的<strong>全部信息（即完整路由表）</strong>；③ 按<strong>固定时间间隔（如每 30 秒）</strong>周期性交换。最大有效跳数 = <strong>15</strong>，<strong>16 表示不可达</strong>（因此 RIP 仅适用于<strong>小型互联网</strong>）。""",
                r"""<strong>OSPF 三大核心特点</strong>：① 向本自治系统（或区域）中<strong>所有路由器</strong>使用<strong>洪泛法</strong>发送；② 发送的只是与本路由器<strong>相邻的所有路由器的链路状态</strong>（不是完整路由表）；③ 只有当<strong>链路状态发生变化时</strong>才发送（非周期全量）。为适应大型网络，OSPF 支持把 AS 划分为若干<strong>区域（Area）</strong>，上层主干区域标识符恒为 <strong><code>0.0.0.0</code></strong>！""",
                r"""<strong>路由器的典型构成（控制平面 + 数据平面）</strong>：<br/>
① <strong>路由选择部分（控制部分）</strong>：核心是路由选择处理机，运行 RIP/OSPF/BGP 协议构造并维护<strong>路由表</strong>；<br/>
② <strong>分组转发部分（数据部分）</strong>：由<strong>交换结构</strong>、一组<strong>输入端口</strong>和一组<strong>输出端口</strong>组成，依据由路由表派生的<strong>转发表</strong>高速转发分组（注意：路由表用于选路计算，转发表用于硬件高速查表转发！）。""",
            ],
        ),
        table(
            ["对比维度", "RIP（路由信息协议）", "OSPF（开放最短路径优先）", "BGP-4（边界网关协议）"],
            [
                ["<strong>协议类别</strong>", "<strong>IGP</strong>（内部网关协议）", "<strong>IGP</strong>（内部网关协议）", "<strong>EGP</strong>（外部网关协议）"],
                ["<strong>底层算法</strong>", "分布式<strong>距离向量算法</strong>（Bellman-Ford）", "分布式<strong>链路状态协议</strong>（<strong>Dijkstra</strong> 算法）", "路径向量协议（交换可达性）"],
                ["<strong>路由度量与规模</strong>", "<strong>跳数</strong>（直连=1，最大 15，<strong>16 不可达</strong>）；仅适小型网", "综合代价（带宽/时延等）；可划区域（主干 <code>0.0.0.0</code>），适<strong>大型网</strong>", "基于政策寻找<strong>比较好、不兜圈子</strong>的路径；适跨 AS 互联网"],
                ["<strong>和谁交换？</strong>", "仅与<strong>相邻路由器</strong>", "向本 AS/区域<strong>所有路由器</strong>（洪泛法）", "相邻 AS 的 <strong>BGP 发言人</strong>"],
                ["<strong>交换什么？</strong>", "自己的<strong>全部路由表</strong>", "仅本路由器<strong>相邻链路状态</strong>", "到达各目的网络的<strong>路径向量（AS 序列）</strong>"],
                ["<strong>何时交换？</strong>", "周期性（如每 <strong>30 秒</strong>）", "仅当<strong>链路状态变化时</strong>（及长周期刷新）", "首次全量，之后仅在变化时更新"],
                ["<strong>传输封装（必背！）</strong>", "<strong>UDP</strong>（端口 520）", "直接用 <strong>IP 数据报</strong>（不走 TCP/UDP！）", "<strong>TCP</strong>（端口 179）"],
                ["<strong>致命特性</strong>", "<strong>好消息传播快，坏消息传播慢</strong>", "收敛快，<strong>无坏消息传播慢问题</strong>", "通过检测 AS 路径防环路"],
            ],
        ),
        diagram(
            "路由器内部两大组成部分（控制平面 vs 转发平面）",
            r"""          ┌──────────────────────────────────────────┐
          │   路由选择部分 (控制平面: RIP/OSPF/BGP)   │
          │     [ 路由选择处理机 ] ──► [ 路由表 ]     │
          └──────────────────────────────┬───────────┘
                                         │ 生成/下发
                                         ▼
  ┌──────────┐    ┌────────────────────────────────┐    ┌──────────┐
  │ 输入端口  │──► │  交换结构 (高速查[转发表]转发) │ ──►│ 输出端口  │
  │(物理/链/网)│   │  (存储器 / 总线 / 纵横交换)   │    │(排队缓存) │
  └──────────┘    └────────────────────────────────┘    └──────────┘
                      分组转发部分 (数据平面)""",
            "注意区分考题陷阱：若输入/输出端口排队缓存溢出，路由器会发生【分组丢失（丢包）】！",
        ),
        formula(
            "RIP 路由表更新 4 步铁律（例卷必考大题满分算法！）",
            [
                r"""当本路由器收到<strong>相邻路由器 $X$</strong> 发来的 RIP 报文时，严格执行以下 4 步（100% 拿满分，绝不出错！）：""",
                r"""① <strong>预处理（必先做！）</strong>：把 $X$ 发来的表项中，所有<strong>距离加 1</strong>（超过 16 截断为 16），并且把所有<strong>下一跳全部改为 $X$</strong>；""",
                r"""② <strong>原表没有该目的网络</strong>：直接将预处理后的新表项<strong>新增</strong>到原路由表中；""",
                r"""③ <strong>原表有该网络，且原下一跳就是 $X$（同源无条件信！）</strong>：<strong>无条件更新</strong>为新距离（<strong>无论跳数变小、不变还是变大，必须更新！</strong>因为本来就是走 $X$ 这条路，路变长或断成 16 跳也得认！）；""",
                r"""④ <strong>原表有该网络，但原下一跳不是 $X$（异源择优！）</strong>：仅当<strong>新距离严格小于（$\lt$）原距离</strong>时，才替换为新表项（距离改新值，下一跳改 $X$）；若新距离<strong>大于或等于（$\ge$）</strong>原距离，则<strong>保持原表项不变</strong>！""",
            ],
        ),
        derivation(
            "为什么 RIP 会出现“坏消息传播慢（计数到无穷）”现象？",
            [
                r"""设网络 <code>Net1</code> 直连路由器 R1（距离 1），R1 隔壁是 R2（通过 R1 到 Net1，距离 2）。""",
                r"""某刻 <code>Net1</code> 突然断线，R1 立刻把到 Net1 的距离改成 <strong>16（不可达）</strong>。但偏偏在 R1 通知 R2 之前，R2 的 30 秒定时器先响了，R2 把旧的 <code>(Net1, 距离 2)</code> 发给 R1！""",
                r"""R1 一看：咦？邻居 R2 说它能 2 跳到 Net1（R1 不知道 R2 其实是靠自己才到的 Net1！），按规则 ④ 算 $2+1 = 3 \lt 16$，R1 竟然信以为真把自己改成 <code>(Net1, 3, R2)</code>！""",
                r"""下一个 30 秒，R1 发给 R2 → R2 按同源规则 ③ 改成 <code>4</code> → R1 改成 <code>5</code>……俩路由器像乒乓球一样你加 1 我加 1，足足要来回折腾几分钟直到双方都涨到 <strong>16</strong> 才终于醒悟 Net1 真的断了！""",
            ],
        ),
        example(
            "期末必考压轴大题：RIP 路由表更新完整手算（四大分支全覆盖！）",
            r"""路由器 R6 当前的路由表如下：<br/>
• <code>Net1</code>：距离 3，下一跳 <code>R4</code><br/>
• <code>Net2</code>：距离 5，下一跳 <code>R4</code><br/>
• <code>Net3</code>：距离 4，下一跳 <code>R5</code><br/>
• <code>Net4</code>：距离 2，下一跳 <code>R3</code><br/>
现 R6 收到相邻路由器 <strong><code>R4</code></strong> 发来的 RIP 更新报文，内容为：<br/>
<code>(Net1, 4)</code>、<code>(Net2, 2)</code>、<code>(Net3, 3)</code>、<code>(Net4, 1)</code>、<code>(Net5, 6)</code>。<br/>
请写出 R6 更新后的完整路由表，并逐条说明更新依据。""",
            r"""第一步必须先把 <code>R4</code> 发来的所有跳数 <strong>+1</strong>、下一跳全改成 <strong><code>R4</code></strong>，再逐行拿它和 R6 原表按“无则增、同源必改、异源严小才改”三条核对！""",
            [
                r"""<strong>第 1 步（预处理 R4 发来的项目：距离 +1，下一跳改 R4）</strong>：<br/>
• <code>(Net1, 4+1=5, R4)</code>；<br/>
• <code>(Net2, 2+1=3, R4)</code>；<br/>
• <code>(Net3, 3+1=4, R4)</code>；<br/>
• <code>(Net4, 1+1=2, R4)</code>；<br/>
• <code>(Net5, 6+1=7, R4)</code>。""",
                r"""<strong>第 2 步（逐条比对原表，精确执行 4 步铁律）</strong>：<br/>
• <strong><code>Net1</code></strong>：原表 <code>(3, R4)</code> vs 新项 <code>(5, R4)</code> → <strong>下一跳相同（都是 R4）</strong>！尽管距离从 3 变大成 5，必须<strong>无条件更新为 <code>(Net1, 5, R4)</code></strong>！<br/>
• <strong><code>Net2</code></strong>：原表 <code>(5, R4)</code> vs 新项 <code>(3, R4)</code> → 下一跳相同（都是 R4）→ <strong>无条件更新为 <code>(Net2, 3, R4)</code></strong>；<br/>
• <strong><code>Net3</code></strong>：原表 <code>(4, R5)</code> vs 新项 <code>(4, R4)</code> → 下一跳不同（R5 $\ne$ R4），且新距离 $4 = 4$（<strong>并非严格小于</strong>！）→ <strong>保持不变 <code>(Net3, 4, R5)</code></strong>；<br/>
• <strong><code>Net4</code></strong>：原表 <code>(2, R3)</code> vs 新项 <code>(2, R4)</code> → 下一跳不同，新距离 $2 = 2$（非严格小于）→ <strong>保持不变 <code>(Net4, 2, R3)</code></strong>（注：若 R4 发来的是 <code>(Net4, 0)</code> 预处理成 <code>1 &lt; 2</code>，才改用 R4）；<br/>
• <strong><code>Net5</code></strong>：原表<strong>没有</strong> <code>Net5</code> → <strong>直接新增 <code>(Net5, 7, R4)</code></strong>！""",
                r"""<strong>第 3 步（写出最终更新后路由表）</strong>：<br/>
<code>Net1: (5, R4)</code> | <code>Net2: (3, R4)</code> | <code>Net3: (4, R5)</code> | <code>Net4: (2, R3)</code> | <code>Net5: (7, R4)</code>。""",
            ],
            r"""<strong>满分自检两点</strong>：① <code>Net1</code> 是整道题最大杀招——90% 粗心同学看到 $5 \gt 3$ 就保持不变，完全忘了<strong>“下一跳相同必须无条件更新”</strong>！② <code>Net3</code> 是第二大杀招——下一跳不同且距离<strong>相等（4 = 4）</strong>时，应保持原表不变（避免路由频繁震荡抖动）！""",
            tag="例卷必考压轴计算题",
        ),
        warn(
            "路由协议高频避坑清单",
            [
                r"""<strong>坑 1（三大协议承载层别记混！）</strong>：<strong>RIP 走 UDP</strong>，<strong>OSPF 直接走 IP</strong>（没有 TCP 也没有 UDP！），<strong>BGP 走 TCP</strong>！记忆巧招：按字母/名字长度或顺口溜“<strong>R-U（柔）、O-I（偶爱）、B-T（变态）</strong>”一秒锁死！""",
                r"""<strong>坑 2（RIP 不可达跳数）</strong>：最大有效跳数是 <strong>15</strong>，<strong>16 表示不可达</strong>（别记成 15 不可达！）。""",
                r"""<strong>坑 3（OSPF 主干区域）</strong>：标识符固定为 <strong><code>0.0.0.0</code></strong>（Area 0），所有其他区域都必须连接到主干区域。""",
                r"""<strong>坑 4（RIP 同源变大必更新）</strong>：原下一跳就是发来报文的那个邻居时，距离变大（甚至变成 16）也<strong>必须更新</strong>！""",
            ],
        ),
        tip(
            "湖科大速记口诀",
            r"""<strong>“RIP 走 UDP 跳数十五限，仅找邻居周期全表换，无增同必改、异源严小换；OSPF 直走 IP 洪泛全网图，链路变才发、区域连零干；BGP 走 TCP 跨 AS 谈政策！”</strong>""",
        ),
    ),
    section(
        "cn-ch3-kp10",
        "考点 10：IPv6（IPv6 与 IPv4 对比）",
        "★ 核心考点",
        intuition(
            "湖科大生活类比：“从 32 位挤爆的小停车场，一口气扩建到地球每粒沙子都能分亿个车位的超级宇宙！”",
            [
                r"""IPv4 只有 32 位，满打满算 $2^{32} \approx 43$ 亿个地址，还没地球人口多，早就在 2011 年分完了！""",
                r"""<strong>IPv6</strong> 把地址长度直接翻了 <strong>4 倍到 128 位（16 字节）</strong>——地址总数高达 $2^{128} \approx 3.4 \times 10^{38}$ 个！而且顺手把 IPv4 首部里一堆拖慢路由器速度的累赘全砍掉了：<strong>固定 40 字节极简基本首部、彻底砍掉首部检验和（省去每跳重算！）、禁止中间路由器分片（只允许源主机分片）</strong>，把路由器转发性能推上极致！""",
            ],
        ),
        principle(
            "核心概念：IPv6 相比 IPv4 的核心变化、冒号十六进制压缩法与两大过渡策略",
            [
                r"""<strong>IPv6 地址长度与冒号十六进制记法</strong>：总长 <strong>128 位（16 字节）</strong>，每 16 位为一组写成 4 位十六进制数，共 8 组用冒号 <code>:</code> 隔开（如 <code>2001:0DB8:0000:0000:0000:0000:0000:0001</code>）。<br/>
• <strong>零压缩两条规则</strong>：① 每组前面的<strong>前导 0 可以省略</strong>（如 <code>0DB8 → DB8</code>，<code>0000 → 0</code>，但尾部 0 绝不能省！）；② 连续多组全 0 可以用<strong>双冒号 <code>::</code></strong> 合并缩写，但<strong>一个 IPv6 地址中 <code>::</code> 最多只能出现一次</strong>（否则无法唯一还原原长度！）。上例可压缩为 <code>2001:DB8::1</code>！""",
                r"""<strong>首部简化与效率飙升</strong>：IPv4 是 20B 固定 + 可变选项；IPv6 固定为 <strong>40 字节基本首部</strong>，将选项全部移入<strong>扩展首部</strong>（置于有效载荷中，中间路由器通常不检查扩展首部）；<strong>取消了首部检验和</strong>（因为链路层 CRC 和运输层检验和已够用，省掉每跳减 TTL 后重算检验和的大开销！）；将 TTL 改名为<strong>跳数限制</strong>；禁止中途路由器分片。""",
                r"""<strong>配套协议大整合（客观题常考！）</strong>：IPv4 中相互独立的 ARP、ICMP、IGMP，在 IPv6 中被大瘦身——<strong>原 IPv4 的 ARP 和 IGMP 功能已全部合并到 ICMPv6 中</strong>！""",
                r"""<strong>从 IPv4 向 IPv6 过渡的两种核心策略（必背！）</strong>：<br/>
① <strong>双协议栈（Dual Stack）</strong>：主机或路由器同时装有 IPv4 和 IPv6 两套协议栈，能根据目的地址/DNS 记录（A 记录 vs AAAA 记录）智能切换；<br/>
② <strong>隧道技术（Tunneling）</strong>：当 IPv6 数据报必须穿过一片只支持 IPv4 的“旧网络海洋”时，入口路由器把<strong>整个 IPv6 数据报当作数据部分封装进一个 IPv4 数据报中</strong>穿过 IPv4 网络，出口路由器剥掉 IPv4 外壳恢复出原 IPv6 数据报！""",
            ],
        ),
        table(
            ["对比项目", "IPv4", "IPv6"],
            [
                ["<strong>地址长度与记法</strong>", "32 位（4 字节），点分十进制", "<strong>128 位（16 字节）</strong>，<strong>冒号十六进制记法</strong>"],
                ["<strong>地址空间规模</strong>", r"$2^{32} \approx 4.3\times 10^9$", r"$2^{128} \approx 3.4\times 10^{38}$"],
                ["<strong>基本首部长度</strong>", "20 字节固定 + 0~40 B 可选字段（可变长）", "<strong>固定 40 字节</strong>（扩展功能全部放扩展首部）"],
                ["<strong>首部检验和</strong>", "有（每经过一个路由器必须重算）", "<strong>取消首部检验和</strong>（显著提高路由器转发速度）"],
                ["<strong>中途分片能力</strong>", "源主机和中间路由器均可分片", "<strong>仅源主机分片</strong>，中间路由器不分片（超 MTU 直接丢弃并回 ICMPv6）"],
                ["<strong>配套协议</strong>", "ARP、ICMP、IGMP 彼此独立", "<strong>ARP 和 IGMP 功能合并进 ICMPv6</strong>"],
                ["<strong>过渡演进策略</strong>", "—", "<strong>① 双协议栈</strong>；<strong>② 隧道技术</strong>"],
            ],
        ),
        diagram(
            "IPv4 向 IPv6 过渡的“隧道技术（Tunneling）”封装示意",
            r"""[ IPv6 孤岛 A ] ──► (边界双栈路由器 R1) ═════ IPv4 海洋 ═════► (边界双栈路由器 R2) ──► [ IPv6 孤岛 B ]
  纯 IPv6 报:         封装成 IPv4 载荷:                            剥离 IPv4 首部:
  [IPv6头|数据]   →   [IPv4头(协议=41)| IPv6头 | 数据]        →    [IPv6头|数据]""",
            "双栈就像会说中英双语的翻译官；隧道技术就像把电动车整辆装上燃油货运渡轮跨过海峡！",
        ),
        derivation(
            "还原技巧：看到带双冒号 :: 的压缩 IPv6 地址，怎么 3 秒钟 100% 还原成 128 位标准形式？",
            [
                r"""记住标准 IPv6 地址一定正好有 <strong>8 组</strong>（每组 4 位十六进制 = 16 位二进制）。""",
                r"""先数出 <code>::</code> 左边和右边加起来共有 $k$ 组，则 <code>::</code> 精准代表 <strong>$8 - k$ 组全 0（<code>0000</code>）</strong>！""",
                r"""再把剩下每组不足 4 位的，在<strong>前面（左侧）补 0</strong> 补足 4 位即可！""",
            ],
        ),
        example(
            "单选 + 地址压缩还原实战演练",
            r"""（1）【压缩与还原】请将 IPv6 地址 <code>FF02:0000:0000:0000:0000:0001:00A0:0005</code> 写成最简压缩形式；再判断 <code>2001::1::2</code> 是否为合法的 IPv6 地址。<br/>
（2）【判断】IPv6 数据报的基本首部长度为 40 字节，保留了首部检验和字段以确保传输安全，并将 ARP 和 IGMP 合并到了 ICMPv6 中。（ ）""",
            r"""第（1）问按“删每组前导 0 + 最长连续全 0 缩为唯一 <code>::</code>”操作；第（2）问逐句排雷，专门盯紧“首部检验和”四个字！""",
            [
                r"""<strong>（1）IPv6 地址压缩与合法性</strong>：<br/>
• 去掉每组前导 0：<code>FF02:0:0:0:0:1:A0:5</code>（注意 <code>00A0</code> 尾部那个 <code>0</code> 绝不能删，删了就变 <code>A</code> 了！）；<br/>
• 将连续 4 组全 0 替换为 <code>::</code>，得最简形式：<strong><code>FF02::1:A0:5</code></strong>。<br/>
• <code>2001::1::2</code> <strong>非法！</strong>因为双冒号 <code>::</code> 在同一个 IPv6 地址中<strong>最多只能出现一次</strong>，出现两次无法确定两边各省略了几组 0！""",
                r"""<strong>（2）错误（×）</strong>：前半句“固定 40 字节”和后半句“ARP 和 IGMP 合并到 ICMPv6”均正确，但中间<strong>“保留了首部检验和”错误</strong>——IPv6 <strong>取消了首部检验和</strong>以加速路由器转发！""",
            ],
            r"""核验：还原 <code>FF02::1:A0:5</code>：左边 1 组 + 右边 3 组 = 4 组 ⇒ <code>::</code> 补 $8-4=4$ 组 <code>0000</code> ⇒ 精确回到 8 组 128 位原地址！""",
            tag="压缩+概念经典题",
        ),
        warn(
            "高频考场避坑",
            [
                r"""<strong>坑 1</strong>：IPv6 地址长度是 <strong>128 位（16 字节）</strong>，基本首部固定 <strong>40 字节</strong>，别把 40 字节和 IPv4 的 20 字节搞混！""",
                r"""<strong>坑 2</strong>：IPv6 <strong>取消了首部检验和</strong>，且<strong>中间路由器不允许分片</strong>！""",
                r"""<strong>坑 3</strong>：<code>::</code> 只能出现 <strong>1 次</strong>，每组只能省<strong>前导 0</strong> 不能省后缀 0！""",
            ],
        ),
        tip(
            "名师速记口诀",
            r"""<strong>“IPv6 一二八位冒号十六，固定四十去检验，路由不分片；ARP/IGMP 融进 ICMPv6，双栈加隧道平滑过渡！”</strong>""",
        ),
    ),
    section(
        "cn-ch3-kp11",
        "考点 11：虚拟专用网 VPN 和网络地址转换 NAT",
        "★ 核心考点",
        intuition(
            "湖科大生活类比：“公司内部分机号 + 总机前台转接（NAT / NAPT）”与“公共马路上的装甲运钞车（VPN）”",
            [
                r"""IPv4 全球公网 IP 不够用，IPv6 还没完全普及，为什么你家里手机、电脑、iPad、电视十来台设备居然能同时上网？全靠家里光猫/路由器里的 <strong>NAT / NAPT（网络地址转换）</strong>！""",
                r"""把家里想象成一家公司：每个员工桌上的电话都是内部短号（<code>192.168.1.2</code>、<code>192.168.1.3</code>，RFC 1918 专用地址，全世界每家每户都可以重用，不用花钱买！），对外只花钱买 <strong>1 个公网总机号</strong>（比如 <code>202.96.128.10</code>）。<br/>
• 员工打外线时，前台总机（NAT 路由器）偷偷把来电显示换成<strong>公网总机号 + 临时分机端口号</strong>，记在小本本（NAT 转换表）上；外面回电话时，总机查小本本再精准转给对应内网员工！<br/>
• <strong>致命副作用</strong>：外面陌生人想主动打给某个内网员工？总机小本本上压根没记录，转不进去！所以 <strong>NAT 通信必须由专用网内部主机主动发起</strong>！""",
                r"""而 <strong>VPN（虚拟专用网）</strong> 解决的是另一件事：广州总公司和上海分公司之间拉一条物理专线太贵了，干脆借用公用互联网当马路，两边路由器把内部明文 IP 数据报整个<strong>加密锁进装甲外壳（隧道技术）</strong>再贴上公网 IP 发出去，外人偷看也只是一堆乱码，逻辑上就像一条专属私密专线！""",
            ],
        ),
        principle(
            "核心概念：三段专用地址（RFC 1918）、VPN 隧道加密与 NAT/NAPT 转换机制",
            [
                r"""<strong>三段专用地址 / 本地可重用地址（RFC 1918，必须精确默写！）</strong>：<br/>
• <strong>A 类专用块</strong>：<code>10.0.0.0 ~ 10.255.255.255</code>（<code>10.0.0.0/8</code>，1 个 A 类网）；<br/>
• <strong>B 类专用块</strong>：<code>172.16.0.0 ~ 172.31.255.255</code>（<code>172.16.0.0/12</code>，16 个连续 B 类网！注意<strong>不是 172.0~172.31</strong>，起点是 16！）；<br/>
• <strong>C 类专用块</strong>：<code>192.168.0.0 ~ 192.168.255.255</code>（<code>192.168.0.0/16</code>，256 个连续 C 类网）。""",
                r"""<strong>公网路由铁律</strong>：专用地址只能用于机构内部通信，<strong>互联网中的所有路由器对目的地址是专用地址的数据报一律不进行转发</strong>！""",
                r"""<strong>虚拟专用网（VPN）</strong>：利用公用互联网作为本机构各专用网之间的通信载体，采用<strong>隧道技术</strong>对内部 IP 数据报进行<strong>加密封装</strong>后在公网上传送（出隧道再解密还原），兼具专用网安全性与公用网低成本。""",
                r"""<strong>传统 NAT vs NAPT（网络地址与端口号转换）</strong>：<br/>
• <strong>传统 NAT</strong>：仅做一对一的 IP 地址映射（离开内网时把<strong>源 IP</strong> 由内网本地地址换成全球公网 IP；进入内网时把<strong>目的 IP</strong> 由全球公网 IP 换回内网本地地址），同一时刻同时上网的内网主机数不能超过拥有的全球 IP 数。<br/>
• <strong>NAPT（最常见，家用路由器全用这个！）</strong>：<strong>同时转换 IP 地址和运输层端口号</strong>！利用 <code>(全球IP, 转换后临时端口)</code> 与 <code>(内网IP, 原端口)</code> 的一对一映射表，使成百上千台内网主机可以<strong>同时共用同一个全球公网 IP 地址</strong>上网！""",
            ],
        ),
        table(
            ["类别", "RFC 1918 专用地址起止范围", "CIDR 记法", "包含规模与高频坑点"],
            [
                ["<strong>A 类专用块</strong>", "<code>10.0.0.0 ~ 10.255.255.255</code>", "<code>10.0.0.0/8</code>", "1 个 A 类网（$2^{24}$ 个地址）"],
                ["<strong>B 类专用块</strong>", "<code>172.16.0.0 ~ 172.31.255.255</code>", "<code>172.16.0.0/12</code>", "16 个 B 类网（<strong>谨记 16~31！<code>172.15.x.x</code> 和 <code>172.32.x.x</code> 是公网 IP！</strong>）"],
                ["<strong>C 类专用块</strong>", "<code>192.168.0.0 ~ 192.168.255.255</code>", "<code>192.168.0.0/16</code>", "256 个 C 类网（最常见家用路由网段）"],
            ],
        ),
        diagram(
            "NAPT 地址与端口号转换全过程（两台内网主机共用 1 个公网 IP）",
            r"""内网主机 A (192.168.1.2:4001) ──┐   ┌────────── NAPT 路由器 (公网IP: 172.38.1.5) ──────────┐
                                ├──►│  NAPT 转换表:                                         │
内网主机 B (192.168.1.3:4001) ──┘   │  WAN端(全球IP:端口)    ◄─► LAN端(本地IP:端口)         │
                                    │  172.38.1.5 : 50001   ◄─► 192.168.1.2 : 4001          │
  出内网 (改源IP+源端口):            │  172.38.1.5 : 50002   ◄─► 192.168.1.3 : 4001          │
  A包: 源 192.168.1.2:4001 ────────►├──────────────────────────────► 源 172.38.1.5:50001    │──► 服务器
  回内网 (改目的IP+目的端口):        │                                                       │    (213.18.2.4:80)
  回包: 目的 192.168.1.2:4001 ◄─────┤◄────────────────────────────── 目的 172.38.1.5:50001  │◄──
                                    └───────────────────────────────────────────────────────┘""",
            "注意看穿一个超级细节：NAPT 修改了运输层的【端口号】，因此它其实已经“跨界”触碰了第 4 层（运输层）字段，同时也必须重算 IP 和 TCP/UDP 检验和！",
        ),
        derivation(
            "逻辑推演：为什么通过 NAT 路由器的通信必须由内网主机主动发起？",
            [
                r"""初始状态下，NAT 路由器的地址转换表里<strong>没有任何关于内网主机的动态映射条目</strong>。""",
                r"""只有当内网主机先向外网发包经过 NAT 路由器时，NAT 才会动态分配一个公网端口并写入 <code>(公网IP:端口 ↔ 内网IP:端口)</code> 映射，随后外网回包到达时才能查表送回内网。""",
                r"""如果外网主机贸然主动向公网 IP 发请求包，NAT 查表发现根本没有对应条目，压根不知道该转给内网哪一台电脑，只能直接丢弃！因此<strong>专用网内部主机不能直接充当服务器供外网主动访问</strong>（除非管理员专门配置静态端口映射）。""",
            ],
        ),
        example(
            "高频判断 + NAPT 逐包追踪实战题",
            r"""（1）【单选】以下 4 个 IP 地址中，<strong>不属于</strong> RFC 1918 专用地址（可在公网路由器正常转发）的是（ ）。<br/>
A. <code>10.25.0.1</code> &nbsp;&nbsp; B. <code>172.20.10.5</code> &nbsp;&nbsp; C. <code>172.32.1.8</code> &nbsp;&nbsp; D. <code>192.168.100.1</code><br/><br/>
（2）【转换追踪】内网主机 <code>192.168.0.10</code> 使用源端口 <code>3100</code> 访问外网 Web 服务器 <code>202.108.22.5:80</code>，经过公网接口 IP 为 <code>121.14.88.1</code> 的 NAPT 路由器（为其分配外部端口 <code>40001</code>）。请分别写出：<br/>
① 请求报文离开 NAPT 路由器后（外网上）的 <code>(源IP:源端口 → 目的IP:目的端口)</code>；<br/>
② Web 服务器返回响应报文进入 NAPT 路由器<strong>转换之后</strong>（内网上）的 <code>(源IP:源端口 → 目的IP:目的端口)</code>。""",
            r"""第（1）题死盯 B 类专用段边界 <strong><code>172.16 ~ 172.31</code></strong>；第（2）题牢记口诀：<strong>出网换源（IP/端口），回网换目（IP/端口）</strong>！""",
            [
                r"""<strong>（1）选 C</strong>：A 属于 <code>10.0.0.0/8</code>（专用）；B 中 <code>20</code> 在 <code>16~31</code> 内属于 <code>172.16.0.0/12</code>（专用）；D 属于 <code>192.168.0.0/16</code>（专用）；<strong>C 中 <code>172.32.1.8</code> 超出了 <code>172.31</code> 上界，属于公网合法 IP</strong>！""",
                r"""<strong>（2）NAPT 双向转换</strong>：<br/>
• <strong>① 请求报文出网后（外网）</strong>：把<strong>源</strong> <code>192.168.0.10:3100</code> 换为 <code>121.14.88.1:40001</code>，目的不变 → <strong><code>121.14.88.1:40001 → 202.108.22.5:80</code></strong>；<br/>
• <strong>② 响应报文回网并经 NAPT 转换后（内网）</strong>：服务器发回外网的包是 <code>202.108.22.5:80 → 121.14.88.1:40001</code>；NAPT 查表把<strong>目的</strong> <code>121.14.88.1:40001</code> 还原为 <code>192.168.0.10:3100</code>，源不变 → <strong><code>202.108.22.5:80 → 192.168.0.10:3100</code></strong>！""",
            ],
            r"""核验：出内网只动“源”，进内网只动“目的”，外网服务器的地址 <code>202.108.22.5:80</code> 永远不会被 NAT 改动！""",
            tag="高频陷阱+应用题",
        ),
        warn(
            "NAT / VPN 必背避坑红线",
            [
                r"""<strong>坑 1（谁发起通信？）</strong>：通过 NAT 路由器的通信<strong>必须由专用网内部的主机发起</strong>（判断题常说“可由外部主机直接发起” → <strong>错！</strong>）。""",
                r"""<strong>坑 2（B 类专用网前缀是 <code>/12</code> 不是 <code>/16</code>！）</strong>：<code>172.16.0.0/12</code> 覆盖 <code>172.16</code> 到 <code>172.31</code>（记住 <code>16 = 00010000</code>，高 4 位固定 <code>0001</code>，低 4 位 0~15 即 <code>16~31</code>！）。""",
                r"""<strong>坑 3（NAT 与 NAPT 区分）</strong>：普通 NAT 只转 IP 地址；<strong>NAPT（PAT）</strong>同时转 IP 和运输层端口号，才能让多台内网主机共享<strong>同一个</strong>全球 IP！""",
            ],
        ),
        tip(
            "名师速记口诀",
            r"""<strong>“专用三块十、幺七二点十六到三一、幺九二点一六八，公网路由绝不发！VPN 加密穿隧道，NAT 出改源入改目，内网主动来发起，NAPT 借端口共公网！”</strong>""",
        ),
    ),
]
