# -*- coding: utf-8 -*-
"""计算机网络（谢希仁第8版）第 5 章（ch=4）：运输层。"""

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

CH4_SECTIONS = [
    section(
        "cn-ch4-syl",
        "本章考试大纲原话与考法定位",
        "考纲原话",
        r"""<div class="sgSyllabus">
<div class="sgBoxTitle">📋 考试大纲原话（2026秋《计算机网络》复习资料）</div>
<ol>
<li>考点 1 运输层协议概述（进程之间的通信，运输层的端口）</li>
<li>考点 2 用户数据报协议 UDP（特点、首部格式）</li>
<li>考点 3 传输控制协议 TCP（特点、套接字、可靠传输的工作原理、首部格式）</li>
<li>考点 4 TCP 的流量控制和 TCP 的拥塞控制</li>
<li>考点 5 TCP 的运输连接管理（连接的建立和释放）</li>
</ol>
</div>""",
        intuition(
            "本章零基础学习路线图：把“不可靠的主机到主机 IP”，升华成“可靠的进程到进程通信”",
            [
                r"""网络层（IP）已经把包裹送到了目的主机的大门口，但一台电脑里同时开着微信、B 站、网易云、王者四个软件（进程），包裹到底该交给谁？而且 IP 随时可能丢包、乱序、重复，怎么在不改底层 IP 的前提下实现 100% 完整有序交付？""",
                r"""这就是第 5 章《运输层》（期末占 <strong>20–25 分</strong>）的全部使命！全章分两条性格截然相反的路线：<br/>
• <strong>轻装快跑派 UDP（考点 2）</strong>：只加 8 字节极简首部（端口 + 长度 + 检验和），不建连接不管丢包，<strong>期末必考十六进制首部逐字段解析大题</strong>；<br/>
• <strong>精雕细琢派 TCP（考点 3–5）</strong>：为了在不可靠的 IP 网上建起一条零差错的可靠字节流通道，祭出五大神技——① <strong>停等/连续 ARQ + 确认重传</strong>（可靠传输）、② <strong>滑动窗口 <code>rwnd</code></strong>（流量控制）、③ <strong>拥塞窗口 <code>cwnd</code> 四大算法</strong>（拥塞控制，<strong>锯齿曲线分析必考大题！</strong>）、④ <strong>四大计时器</strong>、⑤ <strong>三次握手与四次挥手</strong>（连接管理，<strong>必背时序与原因！</strong>）。""",
            ],
        ),
        diagram(
            "运输层核心协议与四大必考大题全景图",
            r"""  [应用进程1: 微信]  [应用进程2: 浏览器]  [应用进程3: 腾讯会议]
          │ 端口(Port)       │ 端口(Port)        │ 端口(Port)
          ▼                  ▼                   ▼
  ═══════════════════ 运输层（复用 / 分用，仅存于主机） ═══════════════════
          │                                      │
   ┌──────┴───────────────────────┐        ┌─────┴─────────────────────┐
   │  TCP (面向连接 / 可靠 / 字节流) │        │  UDP (无连接 / 不可靠 / 报文)│
   │  • 首部 20B + 6大标志位       │        │  • 首部仅 8B + 12B伪首部   │
   │  • 滑动窗口(流控) + 4大计时器  │        │  • 必考: 16进制首部解析大题 │
   │  • 拥塞控制(慢/避/快重/快恢)   │        │  • 熟知端口: DNS53/TFTP69 │
   │  • 三次握手(SYN) / 四次挥手   │        └───────────────────────────┘
   └──────────────────────────────┘
          ▼ (交付给不可靠的网络层 IP 数据报)""",
            "记住核心对比：网络层管【主机到主机】，运输层管【进程到进程】，靠【16位端口号】实现多应用复用与分用！",
        ),
    ),
    section(
        "cn-ch4-kp1",
        "考点 1：运输层协议概述与端口",
        "★ 核心考点（简答 + 端口单选必考）",
        intuition(
            "湖科大生活类比：“IP 地址是大学校门，端口号就是具体教学楼的教室号！”",
            [
                r"""如果一份快递只写“华南农业大学（IP 地址）”，快递小哥到了校门口依然抓瞎：全校几万人谁签收？必须在快递单上再补写一行“数学与信息学院 305 室张三（端口号）”，这就是<strong>运输层端口（Port）</strong>的本质！""",
                r"""而且请注意：<strong>只有收发双方的电脑（边缘主机）才需要运输层</strong>，路上负责转运的快递中转站（核心路由器）根本不管里面收件人是 305 室还是 408 室，所以路由器协议栈最高只到网络层，没有运输层！""",
            ],
        ),
        principle(
            "核心概念：进程通信、复用与分用、TCP vs UDP 与 16 位端口分类",
            [
                r"""<strong>网络层 vs 运输层分工</strong>：网络层提供<strong>主机到主机</strong>的通信；运输层提供运行在不同主机上的<strong>应用进程到应用进程</strong>之间的端到端逻辑通信。运输层是<strong>面向通信部分的最高层、用户功能中的最低层</strong>；<strong>只有边缘主机有运输层</strong>，核心路由器转发分组只用到下三层。""",
                r"""<strong>复用（Multiplexing）与分用（Demultiplexing）</strong>：<br/>
• <strong>复用</strong>：发送方不同的应用进程都可以使用同一个运输层协议（如都走 TCP 或都走 UDP）传送数据（加上各自不同的源端口号）；<br/>
• <strong>分用</strong>：接收方的运输层在剥去报文首部后，能根据<strong>目的端口号</strong>把数据准确无误地交付给对应的目的应用进程！""",
                r"""<strong>软件端口的性质（超高频判断！）</strong>：运输层端口是 <strong>16 位无符号整数</strong>（范围 <code>0 ~ 65535</code>，共 65536 个，有效常用 1~65535），它是操作系统内部的协议软件端口（不是路由器插网线的硬件接口），<strong>只具有本地意义</strong>——不同计算机中相同的端口号<strong>没有任何关联</strong>！""",
            ],
        ),
        table(
            ["比较项目", "TCP（传输控制协议）", "UDP（用户数据报协议）"],
            [
                ["<strong>连接与可靠性</strong>", "<strong>面向连接</strong>（逻辑虚连接）、<strong>可靠交付</strong>", "<strong>无连接</strong>、尽最大努力不可靠交付"],
                ["<strong>数据边界</strong>", "<strong>面向字节流</strong>（按窗口与 MSS 自动切段/拼接）", "<strong>面向报文</strong>（一次交付一个完整报文，不合并也不拆分）"],
                ["<strong>通信模式</strong>", "仅支持<strong>点对点（单播，一对一）</strong>、全双工", "支持<strong>单播、多播、广播</strong>（1对1 / 1对多 / 多对1 / 多对多）"],
                ["<strong>首部开销与效率</strong>", "固定 <strong>20 字节</strong>（带选项最长 60 B），有流控与拥塞控制", "仅 <strong>8 字节</strong>，无拥塞控制，<strong>实时性好、传输效率高于 TCP</strong>"],
                ["<strong>PDU 与典型应用</strong>", "<strong>TCP 报文段</strong>：HTTP/HTTPS、SMTP、POP3、FTP、TELNET", "<strong>UDP 用户数据报</strong>：DNS、DHCP、TFTP、RIP、SNMP、实时音视频"],
            ],
        ),
        table(
            ["端口分类", "端口号范围", "分配机制与期末必背熟知端口号"],
            [
                [
                    "<strong>熟知端口（系统端口）</strong>",
                    "<code>0 ~ 1023</code>",
                    "IANA 分配给最重要服务器端应用：<br/><strong>FTP</strong>=<code>21</code>(控制)/<code>20</code>(数据) ｜ <strong>TELNET</strong>=<code>23</code> ｜ <strong>SMTP</strong>=<code>25</code> ｜ <strong>DNS</strong>=<code>53</code><br/><strong>DHCP</strong>=<code>67/68</code> ｜ <strong>TFTP</strong>=<code>69</code> ｜ <strong>HTTP</strong>=<code>80</code> ｜ <strong>POP3</strong>=<code>110</code> ｜ <strong>SNMP</strong>=<code>161/162</code> ｜ <strong>HTTPS</strong>=<code>443</code>",
                ],
                [
                    "<strong>登记端口</strong>",
                    "<code>1024 ~ 49151</code>",
                    "供没有熟知端口号的应用程序使用，须在 IANA 登记防冲突（如 MySQL <code>3306</code>）。",
                ],
                [
                    "<strong>短暂端口（客户端口）</strong>",
                    "<code>49152 ~ 65535</code>",
                    "留给客户进程通信时由操作系统动态临时选用，通信结束后自动释放回收。",
                ],
            ],
        ),
        derivation(
            "逻辑辨析：为什么服务器上开着 Web(80) 和 FTP(21)，客户端访问时源端口却随机选 53120？",
            [
                r"""服务器端必须永远守在固定的<strong>熟知端口</strong>（比如 HTTP 永远守 80），否则全球几十亿浏览器不知道敲哪扇门！""",
                r"""而客户端主动发起请求时，为了能同时打开 10 个浏览器标签页访问同一个网站且回包互不串门，操作系统会从 <code>49152 ~ 65535</code> 里给每个连接临时分配一个独一无二的<strong>短暂端口号</strong>（如 53120、53121）作为源端口；服务器回包时把源/目的端口互换，客户端运输层就能精准分用到对应标签页！""",
            ],
        ),
        example(
            "高频单选 + 判断必杀题：运输层协议归属与熟知端口号速配",
            r"""（1）【单选】以下应用层协议中，运输层采用 UDP 协议且服务器端熟知端口号为 <code>69</code> 的是（ ）。<br/>
A. DNS &nbsp;&nbsp; B. FTP &nbsp;&nbsp; C. TFTP &nbsp;&nbsp; D. POP3<br/><br/>
（2）【判断】运输层的端口号在全互联网范围内具有全局唯一意义，不同主机上的两个进程不能同时使用相同的端口号。（ ）""",
            r"""第（1）题直接匹配熟知端口表（DNS=53，FTP=21/20，TFTP=69，POP3=110）；第（2）题紧抓“端口只具本地意义”核心原话。""",
            [
                r"""<strong>（1）选 C（TFTP）</strong>：TFTP（简单文件传送协议）基于 <strong>UDP</strong>，熟知端口号为 <strong><code>69</code></strong>（UDP 十六进制首部大题高频考到 <code>0x0045 = 69</code>！）。A（DNS）是 UDP <code>53</code>；B（FTP）是 TCP <code>21/20</code>；D（POP3）是 TCP <code>110</code>。""",
                r"""<strong>（2）错误（×）</strong>：端口号<strong>只具有本地意义</strong>，仅用于标识本台计算机应用层中的不同进程。主机 A 上的 80 端口和主机 B 上的 80 端口完全独立、没有任何关联！""",
            ],
            r"""速记加固：按数字从小到大顺口背熟 9 个核心端口——<code>20/21</code>(FTP) → <code>23</code>(TELNET) → <code>25</code>(SMTP) → <code>53</code>(DNS) → <code>69</code>(TFTP) → <code>80</code>(HTTP) → <code>110</code>(POP3) → <code>161</code>(SNMP) → <code>443</code>(HTTPS)！""",
            tag="端口必背母题",
        ),
        warn(
            "高频考场避坑",
            [
                r"""<strong>坑 1</strong>：<strong>端口号只具有本地意义</strong>，不同主机相同端口号无任何关系！""",
                r"""<strong>坑 2</strong>：路由器转发分组<strong>不用到运输层</strong>，只有端系统（主机）协议栈才有运输层。""",
                r"""<strong>坑 3</strong>：别把 <strong>FTP（TCP 21/20）</strong> 与 <strong>TFTP（UDP 69）</strong>、<strong>SMTP（TCP 25）</strong> 与 <strong>POP3（TCP 110）</strong> 记串！""",
            ],
        ),
        tip(
            "湖科大速记口诀",
            r"""<strong>“网层管主机，运层管进程；发复用、收分用，十六位端口本地灵；TCP 可靠字节流，UDP 无连快如风；二一 FTP 二三 Tel，二五发信（SMTP）五三域（DNS），六九简传（TFTP）八零网（HTTP），一一零收信（POP3）四四三密（HTTPS）！”</strong>""",
        ),
    ),
    section(
        "cn-ch4-kp2",
        "考点 2：用户数据报协议 UDP",
        "★ 核心考点（十六进制首部解析大题）",
        intuition(
            "湖科大生活类比：“平邮明信片”——套个 8 字节超薄信封，发出去就不管，主打一个极致轻快！",
            [
                r"""为什么有了宇宙无敌可靠的 TCP，微信语音通话、王者荣耀对战、DNS 查域名还死活要用“不可靠”的 UDP？""",
                r"""想象你在打王者团战：这一毫秒的技能位置信息如果走 TCP，一旦网络丢了一个包，TCP 必须死等 200ms 超时重传，等你收到重传包时你的人物早就回泉水黑屏了！对实时交互和极短问答（如 DNS 一问一答）而言，<strong>“宁可丢掉过时的帧，也绝不卡顿等待”</strong>才是刚需——而 <strong>UDP</strong> 首部只有区区 <strong>8 字节</strong>、发前不握手、发完不重传、也没有拥塞控制拖慢节奏，就是天生为轻快和实时而生的！""",
            ],
        ),
        principle(
            "核心概念：UDP 六大特点、8 字节首部格式与 12 字节伪首部",
            [
                r"""<strong>UDP 六大核心特点（简答/客观必背）</strong>：<br/>
① <strong>无连接</strong>（发送前无需建链，减少开销和时延）；<br/>
② <strong>尽最大努力交付</strong>（不保证可靠交付，主机无需维持复杂连接状态）；<br/>
③ <strong>面向报文</strong>（应用层交下来多长的报文，UDP 照样加个 8 B 首部就发送，<strong>既不合并，也不拆分</strong>，保留报文边界；若报文太长只能靠 IP 层分片）；<br/>
④ <strong>没有拥塞控制</strong>（网络拥塞也不会压低发送速率，非常适合<strong>实时多媒体/语音视频</strong>）；<br/>
⑤ <strong>支持一对一、一对多、多对一和多对多</strong>的交互通信（单播、多播、广播全支持）；<br/>
⑥ <strong>首部开销极小</strong>（仅 <strong>8 字节</strong>，远小于 TCP 的 20 字节）。""",
                r"""<strong>UDP 8 字节首部四字段（每字段 2 字节 = 16 位 = 4 位十六进制数！）</strong>：<br/>
依次为：<strong>① 源端口（2 B） ｜ ② 目的端口（2 B） ｜ ③ 长度（2 B） ｜ ④ 检验和（2 B）</strong>。<br/>
• <strong>长度字段</strong> = <strong>UDP 首部（8 B）+ UDP 数据部分长度</strong>，因此长度最小值为 <strong>8</strong>（仅含首部无数据）！<br/>
• <strong>检验和字段</strong>：可选（全 0 表示发送方未计算检验和）；计算时<strong>同时检验首部 + 数据部分</strong>，且需临时在最前面拼上 <strong>12 字节伪首部</strong>！""",
                r"""<strong>UDP 伪首部（12 字节，超高频判断！）</strong>：由 <code>源IP(4B) + 目的IP(4B) + 全0(1B) + 协议号17(1B) + UDP长度(2B)</code> 组成。<strong>铁律：伪首部仅仅是为了计算检验和而临时添加的，既不向下传送，也不向上递交！</strong>（通过纳入源/目的 IP，可一并防止 IP 地址被传错而误交到别的主机！）""",
            ],
        ),
        diagram(
            "UDP 8 字节首部 + 12 字节临时伪首部全景图（对应 16 位十六进制解析！）",
            r"""┌─────────────────────────── 12字节伪首部 (仅计算检验和时临时拼接!) ───────────────────────────┐
│        源 IP 地址 (4B)          │        目的 IP 地址 (4B)         │ 0(1B)│ 17(1B)│ UDP长度(2B)│
└───────────────────────────────────────────────────────────────────────────────────────────────┘
┌────────────────────────────────── 8字节 UDP 首部 (16个十六进制字符!) ─────────────────────────┐
│    源端口号 (2B = 4位Hex)      │    目的端口号 (2B = 4位Hex)      │  UDP总长度(2B) │ 检验和(2B) │
├────────────────────────────────┴──────────────────────────────────┴────────────────┴──────────┤
│                              UDP 数据部分 (长度 = UDP总长度 - 8 字节)                           │
└───────────────────────────────────────────────────────────────────────────────────────────────┘""",
            "解十六进制大题秒杀诀窍：把题目给的 16 个十六进制字符 4 个一组劈成 4 刀 → [源端口] | [目的端口] | [总长度] | [检验和]！",
        ),
        formula(
            "UDP 十六进制首部解析公式 + 16 位二进制反码求和检验算法",
            [
                r"""① <strong>十六进制转十进制</strong>（4 位十六进制 $h_3 h_2 h_1 h_0$，其中 $\texttt{A}=10,\ \texttt{B}=11,\ \texttt{C}=12,\ \texttt{D}=13,\ \texttt{E}=14,\ \texttt{F}=15$）：$$V = h_3\times 16^3 + h_2\times 16^2 + h_1\times 16 + h_0 = h_3\times 4096 + h_2\times 256 + h_1\times 16 + h_0$$""",
                r"""② <strong>纯数据长度</strong>：$$L_{\text{数据}} = L_{\text{UDP总长度}} - 8\ (\text{字节})$$""",
                r"""③ <strong>UDP 检验和（二进制反码求和）步骤</strong>：<br/>
• 发送方：检验和字段先置 0 → 把“12 B 伪首部 + 8 B 首部 + 数据（若为奇数字节则末尾临时补 1 个全 0 字节）”每 16 位切一段 → 执行<strong>二进制反码加法（最高位有进位则回卷加到最低位！）</strong> → 将累加和<strong>按位取反</strong>填入检验和字段；<br/>
• 接收方：把含检验和在内的全部 16 位字同样做反码求和 → 若结果<strong>全为 1（<code>0xFFFF</code>）</strong>则无差错接受，否则丢弃！""",
            ],
        ),
        derivation(
            "考场十六进制口算速查表（彻底杜绝 16 的幂次算错！）",
            [
                r"""把最常用的几个 16 的幂次印在脑子里：$16^1 = 16$，$16^2 = \mathbf{256}$，$16^3 = \mathbf{4096}$。""",
                r"""看到熟知端口的十六进制直接一眼认出：<br/>
• <code>0x0035</code> = $3\times 16 + 5 = \mathbf{53}$（DNS）；<br/>
• <code>0x0045</code> = $4\times 16 + 5 = \mathbf{69}$（TFTP）；<br/>
• <code>0x00A1</code> = $10\times 16 + 1 = \mathbf{161}$（SNMP）；<br/>
• <code>0x001C</code> = $1\times 16 + 12 = \mathbf{28}$ 字节总长（数据 $= 28 - 8 = 20$ 字节）。""",
            ],
        ),
        example(
            "期末必考压轴大题：十六进制 UDP 首部完整解析（谢希仁原题标准版！）",
            r"""抓包截获一个 UDP 用户数据报的首部（以十六进制表示为）：<strong><code>06 32 00 45 00 1C E2 17</code></strong>。试求：<br/>
（1）源端口号是多少？<br/>
（2）目的端口号是多少？<br/>
（3）这个用户数据报的总长度是多少字节？<br/>
（4）数据部分的长度是多少字节？<br/>
（5）这个分组是从客户发往服务器，还是从服务器发往客户？<br/>
（6）客户进程请求的是什么应用层协议服务？""",
            r"""按 4 位十六进制（2 字节）一刀切开：<code>0632 | 0045 | 001C | E217</code>，逐段化十进制，再根据哪一端是“熟知端口（0~1023）”判断方向与协议！""",
            [
                r"""<strong>切片划分</strong>：<code>0632</code>（源端口）｜ <code>0045</code>（目的端口）｜ <code>001C</code>（总长度）｜ <code>E217</code>（检验和）。""",
                r"""<strong>（1）源端口号</strong>：<code>0x0632</code> $= 6\times 256 + 3\times 16 + 2 = 1536 + 48 + 2 = \mathbf{1586}$。""",
                r"""<strong>（2）目的端口号</strong>：<code>0x0045</code> $= 4\times 16 + 5 = \mathbf{69}$。""",
                r"""<strong>（3）UDP 用户数据报总长度</strong>：<code>0x001C</code> $= 1\times 16 + 12 = \mathbf{28\text{ 字节}}$。""",
                r"""<strong>（4）数据部分长度</strong>：总长度减去 8 字节 UDP 首部 $= 28 - 8 = \mathbf{20\text{ 字节}}$。""",
                r"""<strong>（5）传输方向判断</strong>：目的端口号 <code>69</code> 是小于 1024 的<strong>熟知端口号（服务器端）</strong>，源端口号 <code>1586</code> 是客户端口，因此该分组是<strong>从客户发往服务器</strong>！""",
                r"""<strong>（6）所请求的应用层协议</strong>：UDP 熟知端口 <code>69</code> 对应 <strong>TFTP（简单文件传送协议）</strong>！""",
            ],
            r"""变式提醒：如果题目把前两段互换写成 <code>00 45 06 32 ...</code>（源端口 69，目的端口 1586），那么方向就反过来变成<strong>从服务器发往客户</strong>！此外若题目问检验和数值，直接答 <code>0xE217</code> 即可，不用转十进制。""",
            tag="期末必考十六进制大题",
        ),
        warn(
            "UDP 高频考场避坑清单",
            [
                r"""<strong>坑 1（数据长度忘减 8）</strong>：UDP 首部的“长度”字段是<strong>首部 + 数据总长</strong>！求“数据部分长度”务必减 <strong>8</strong>！""",
                r"""<strong>坑 2（伪首部是否发送？）</strong>：<strong>既不向下传送，也不向上递交</strong>，只用于临时计算检验和！""",
                r"""<strong>坑 3（UDP 检验范围 vs IP 检验范围）</strong>：IPv4 检验和<strong>只检验首部</strong>；UDP（与 TCP）检验和<strong>同时检验伪首部 + 首部 + 数据部分</strong>！""",
                r"""<strong>坑 4（UDP 首部最小长度）</strong>：UDP 首部固定 8 字节，因此长度字段最小值为 <strong>8</strong>（不是 0！）。""",
            ],
        ),
        tip(
            "湖科大速记口诀",
            r"""<strong>“UDP 八字头，四段各两 byte（源口、目口、总长、校验）；无连面向报，全播无拥塞；十六进制四位一刀切，数据总长减八别忘记，十二字节伪首部只算校验不发送！”</strong>""",
        ),
    ),
    section(
        "cn-ch4-kp3",
        "考点 3：传输控制协议 TCP、可靠传输原理与首部格式",
        "★ 核心考点",
        intuition(
            "湖科大生活类比：“挂号顺丰 + 流水线编号发货（连续 ARQ）”——怎么把乱序丢包的 IP 变 100% 可靠？",
            [
                r"""假设底层邮局（IP 层）极度不靠谱，寄出去的信随时可能被狗叼走（丢包）或晚到三天（乱序）。你作为 TCP 协议工程师，怎么保证对方 100% 一字不漏、按原顺序收齐整本《红楼梦》？""",
                r"""<strong>办法 1（最原始：停止等待协议）</strong>：寄出第 1 页后，死死盯住表（<strong>超时计时器</strong>）什么也不干，直到收到对方的“第 1 页已签收（ACK）”才寄第 2 页；超时没收到就拿出备份重新寄！绝对可靠，但太慢了——99% 的时间都在干等回信！<br/>
<strong>办法 2（流水线升级：连续 ARQ + 滑动窗口）</strong>：不等第 1 页签收，一口气先连续寄出第 1~10 页（发送窗口），收件人也不必逐页回信，只要按序收齐了第 1~5 页，就统一回一封<strong>累积确认 ACK = 6</strong>（意思是：“5 号及以前我全收齐了，下一批请从第 6 页开始！”）——这就是现代 TCP 可靠又高速的灵魂！""",
            ],
        ),
        principle(
            "核心概念：TCP 特性、套接字、停止等待 vs 连续 ARQ、TCP 20B 首部与 6 大标志位",
            [
                r"""<strong>TCP 五大核心特点</strong>：① <strong>面向连接</strong>（逻辑虚连接）；② <strong>点对点（一对一）</strong>（不支持广播/多播）；③ <strong>可靠交付</strong>（无差错、不丢失、不重复且按序到达）；④ <strong>全双工通信</strong>（两端均有发送缓存与接收缓存）；⑤ <strong>面向字节流</strong>（TCP 把应用层交下来的数据仅仅看成一连串无结构的字节流，给<strong>每一个字节</strong>顺序编号，<strong>保证收发字节流完全一致，但不保证接收方读出的数据块划分与发送方写入的一一对应</strong>！）。""",
                r"""<strong>套接字（Socket）精确记法（超高频扣分细节！）</strong>：<code>socket = (IP地址 : 端口号)</code>（<strong>注意是单冒号 <code>:</code>，写成双冒号 <code>::</code> 判错！</strong>）。每一条 TCP 连接唯一地被通信两端的两个套接字（四元组）确定：<code>TCP 连接 ::= {socket1, socket2} = {(IP1: port1), (IP2: port2)}</code>。""",
                r"""<strong>停止等待协议三大要素</strong>：① <strong>无差错/超时重传</strong>（发送方发完后必须<strong>保留副本</strong>直到收到确认；<strong>超时重传时间 RTO 必须略大于 RTT</strong>，绝不能等于或小于 RTT，否则引发无谓重传！）；② <strong>分组编号与确认编号</strong>（识别重复分组与迟到确认）；③ <strong>缺点</strong>：信道利用率极低！""",
                r"""<strong>连续 ARQ 协议（流水线）与累积确认</strong>：发送方维持发送窗口，凡位于窗口内的分组可连续发出；接收方采用<strong>累积确认</strong>——对按序到达的最后一个分组发送确认（确认号 = 期望收到的下一个序号）。<strong>优点</strong>：易实现、即使前面某个 ACK 丢失也不必重传；<strong>缺点</strong>：不能向发送方反映接收方已经收到的所有失序分组信息，一旦中间丢 1 个分组，后续已正确到达的分组也得全部重传（即 <strong>Go-Back-N 回退 N</strong>）！""",
                r"""<strong>TCP 首部格式（固定 20 字节 + 最多 40 字节选项，最大 60 字节）</strong>：重点掌握<strong>序号（seq）、确认号（ack）、数据偏移（首部长度，4 B 单位）、6 个控制位（URG/ACK/PSH/RST/SYN/FIN）、窗口（rwnd，字节单位）、检验和（含 12 B 伪首部，检首部+数据）、选项 MSS</strong>！""",
            ],
        ),
        table(
            ["TCP 首部核心字段 / 标志位", "长度与含义", "期末必考细节与陷阱"],
            [
                ["<strong>序号（seq）</strong>", "32 位（4 B）", "本报文段所发送<strong>数据部分第一个字节的序号</strong>（TCP 对每个字节编号）。"],
                ["<strong>确认号（ack）</strong>", "32 位（4 B）", "<strong>期望收到对方下一个报文段的第一个数据字节的序号</strong>！（若 <code>ack = N</code>，表示 <code>N−1</code> 及之前所有字节均已正确收到！）"],
                ["<strong>数据偏移（首部长度）</strong>", "4 位", "以 <strong>4 字节</strong>为单位（值 5 ⇒ 20 B；最大 15 ⇒ 60 B）。"],
                ["<strong><code>URG = 1</code>（紧急）</strong>", "1 位控制位", "表明紧急指针字段有效，告诉系统此报文段有紧急数据，应尽快传送（高优先级插队）。"],
                ["<strong><code>ACK = 1</code>（确认）</strong>", "1 位控制位", "<strong>仅当 <code>ACK = 1</code> 时确认号字段才有效</strong>；连接建立后所有传送的报文段都必须把 <code>ACK</code> 置 1。"],
                ["<strong><code>PSH = 1</code>（推送）</strong>", "1 位控制位", "接收方收到后应<strong>尽快交付接收应用进程</strong>，不再等到整个缓存填满才向上交付。"],
                ["<strong><code>RST = 1</code>（复位）</strong>", "1 位控制位", "表明 TCP 连接中出现严重差错，必须<strong>释放连接并重新建立</strong>。"],
                ["<strong><code>SYN = 1</code>（同步）</strong>", "1 位控制位", "连接建立时同步序号：<code>SYN=1, ACK=0</code> 为连接请求；<code>SYN=1, ACK=1</code> 为连接接受。"],
                ["<strong><code>FIN = 1</code>（终止）</strong>", "1 位控制位", "表明发送端数据已发送完毕，要求释放运输连接。"],
                ["<strong>窗口（rwnd）</strong>", "16 位（2 B）", "接收方通知发送方的<strong>接收窗口大小（单位：字节）</strong>，用于流量控制。"],
                ["<strong>检验和</strong>", "16 位（2 B）", "检验<strong>首部 + 数据</strong>，计算时同样临时拼接 <strong>12 字节伪首部</strong>（协议字段填 <code>6</code>）。"],
                ["<strong>选项 MSS</strong>", "可变选项", r"<strong>最大报文段长度 MSS = 数据字段的最大长度</strong>（$= \text{TCP总长} - \text{TCP首部}$，<strong>不等于 TCP 报文段总长！</strong>）。"],
            ],
        ),
        formula(
            "停止等待信道利用率 & 动态加权平均 RTT 计算公式",
            [
                r"""① <strong>停止等待协议信道利用率</strong>（设数据帧发送时间 $T_D$，往返时间 $\text{RTT}$，确认帧发送时间 $T_A$）：$$U = \frac{T_D}{T_D + \text{RTT} + T_A}$$当确认帧极短（忽略 $T_A$）且忽略处理时间时（$\text{RTT} = 2t_p$）：$$U = \frac{t_{\text{发}}}{t_{\text{发}} + 2t_p}$$""",
                r"""② <strong>加权平均往返时间 $\text{RTT}_S$ 更新公式</strong>（谢希仁常用 $\alpha = 1/8 = 0.125$；部分题干写作 $\text{RTT}_{\text{新}} = \alpha\cdot\text{old\_RTT} + (1-\alpha)\cdot M$，<strong>做题时务必按题干给出的 $\alpha$ 位置代入！</strong>）：$$\text{RTT}_S(\text{新}) = (1 - \alpha) \times \text{RTT}_S(\text{旧}) + \alpha \times \text{RTT}_{\text{样本}}$$""",
                r"""③ <strong>序号与确认号递推铁律</strong>：若 A 发给 B 一段数据，起始序号为 $\text{seq}$，携带数据长度为 $L$ 字节，则该段覆盖字节编号为 $\text{seq} \sim (\text{seq} + L - 1)$，B 正确收到后回复的确认号必为：$$\text{ack} = \text{seq} + L$$""",
            ],
        ),
        derivation(
            "推导验证：为什么停止等待协议在卫星链路或高带宽长距离链路上利用率惨不忍睹？",
            [
                r"""设链路速率 $R = 10\text{ Mbit/s}$，数据分组长 $L = 1000\text{ bit}$，往返时间 $\text{RTT} = 50\text{ ms}$（忽略 $T_A$）。""",
                r"""分组发送时间 $T_D = \frac{1000}{10^7} = 0.1\text{ ms}$。""",
                r"""代入停等利用率公式：$U = \frac{0.1}{0.1 + 50} \approx \mathbf{0.2\%}$！整条 $10\text{ Mbit/s}$ 宽带竟然 <strong>99.8% 的时间在晒太阳</strong>！改为连续 ARQ 流水线发送窗口后，信道利用率瞬间翻百倍！""",
            ],
        ),
        example(
            "TCP 序号/确认号计算 + 停止等待信道利用率综合例题",
            r"""（1）【序号/确认号追踪】主机 A 向主机 B 连续发送了两个 TCP 报文段，其首部序号分别为 <code>70</code> 和 <code>100</code>。问：<br/>
① 第一个报文段携带了多少字节的数据？<br/>
② 主机 B 收到第一个报文段后，发回的确认号 <code>ack</code> 是多少？<br/>
③ 如果主机 B 收到第二个报文段后发回的确认号是 <code>180</code>，则第二个报文段携带了多少字节数据？<br/>
④ 如果第一个报文段在途中丢失，而第二个报文段顺利到达主机 B，主机 B 会发回什么确认号？<br/><br/>
（2）【停等利用率计算】在一条 $1\text{ Mbit/s}$、往返时间 $\text{RTT} = 40\text{ ms}$ 的链路上采用停止等待协议发送 $1000\text{ B}$ 的数据分组（忽略确认帧发送与处理时间），求信道利用率 $U$。""",
            r"""第（1）问紧扣“每个字节编 1 个号，<code>ack = 期望收到的下一个字节序号</code>”以及“累积确认只确认<strong>按序到达</strong>的最后字节”；第（2）问注意先把 $1000\text{ B}$ 乘 8 化为 $8000\text{ bit}$！""",
            [
                r"""<strong>（1）TCP 序号与确认号逐步拆解</strong>：<br/>
• ① 第 1 段起始序号 70，第 2 段起始序号 100 ⇒ 第 1 段包含字节 <code>70 ~ 99</code>，共 $100 - 70 = \mathbf{30\text{ 字节}}$；<br/>
• ② B 收到第 1 段（70~99）后，期望收到的下一个字节是 100 ⇒ 发回确认号 <strong><code>ack = 100</code></strong>；<br/>
• ③ 第 2 段从 100 开始，B 确认到 180 ⇒ 第 2 段包含字节 <code>100 ~ 179</code>，共 $180 - 100 = \mathbf{80\text{ 字节}}$；<br/>
• ④ <strong>（累积确认经典陷阱！）</strong>如果第 1 段（70~99）丢失，虽然第 2 段（100~179）已到达并被 B 暂存在接收缓存，但 B 依然缺少 70 号起的字节，按照累积确认规则，B 发回的确认号依然是期望的缺口起点——<strong><code>ack = 70</code></strong>！""",
                r"""<strong>（2）停等信道利用率计算</strong>：<br/>
• 数据长 $L = 1000\text{ B} = 8000\text{ bit}$，数据率 $R = 10^6\text{ bit/s}$；<br/>
• 发送时间 $T_D = \frac{8000}{10^6} = 8\times 10^{-3}\text{ s} = 8\text{ ms}$；<br/>
• 代入公式：$$U = \frac{T_D}{T_D + \text{RTT}} = \frac{8}{8 + 40} = \frac{8}{48} = \frac{1}{6} \approx \mathbf{16.7\%}$$""",
            ],
            r"""核验：注意区分 <strong><code>ACK</code>（大写的 1 位标志位）</strong>与 <strong><code>ack</code>（小写的 32 位确认号）</strong>！只有当 <code>ACK = 1</code> 时，<code>ack</code> 字段才有效！""",
            tag="谢希仁教材经典原题",
        ),
        warn(
            "TCP 首部与可靠传输 4 大高频避坑",
            [
                r"""<strong>坑 1（MSS 的定义！）</strong>：MSS 是 TCP 报文段中<strong>数据字段</strong>的最大长度，<strong>不等于</strong> TCP 报文段总长度（$MSS = \text{TCP总长} - \text{TCP首部}$）！""",
                r"""<strong>坑 2（套接字符号）</strong>：<code>(IP地址 : 端口号)</code> 用的是<strong>单冒号 <code>:</code></strong>，不是双冒号 <code>::</code>！""",
                r"""<strong>坑 3（RTO 与 RTT 关系）</strong>：超时重传时间 <strong>RTO 必须略大于 RTT</strong>，绝不是等于 RTT！""",
                r"""<strong>坑 4（面向字节流含义）</strong>：发送方应用程序分 4 次每次写 25 字节给 TCP，接收方应用程序完全可能一次性读出 100 字节——TCP <strong>不保留应用层报文边界</strong>（与 UDP 面向报文截然相反）！""",
            ],
        ),
        tip(
            "湖科大速记口诀",
            r"""<strong>“TCP 连一（点对点）靠双流（全双工字节流），套接字单冒号；确认号是下个号，累积确认补缺口；六位标志 U-A-P-R-S-F（急确推复同终），MSS 只算数据不含头！”</strong>""",
        ),
    ),
    section(
        "cn-ch4-kp4",
        "考点 4：TCP 滑动窗口、流量控制与拥塞控制",
        "★ 核心考点（简答 + 曲线分析必考）",
        intuition(
            "湖科大封神类比：“怕撑死收件人（流量控制 rwnd）”vs“怕堵死全城高架桥（拥塞控制 cwnd）”！",
            [
                r"""很多同学分不清<strong>流量控制</strong>和<strong>拥塞控制</strong>，其实看谁喊“慢点发”就秒懂：<br/>
• <strong>流量控制（点对点、端到端，看 <code>rwnd</code>）</strong>：好比我给你喂包子，你嘴太小咽不过来，于是每次回信都附带报一句“我嘴里还能装 <code>rwnd = 300 字节</code>！”，我就绝不多塞——这是<strong>收发两人之间的私事</strong>；<br/>
• <strong>拥塞控制（全局性，看 <code>cwnd</code>）</strong>：哪怕你胃口巨大（<code>rwnd = 10 万字节</code>），但如果今天全城高速公路（互联网所有路由器与链路）正在国庆大堵车，我狂发数据包只会让路由器缓存爆掉大面积丢包！于是发送方自己维护一个试探性的<strong>拥塞窗口 <code>cwnd</code></strong>：开头先小心试探（<strong>慢开始：1→2→4→8 翻倍涨</strong>），涨到警戒线 <code>ssthresh</code> 就放缓脚步（<strong>拥塞避免：每次 +1 线性涨</strong>），一撞车就立刻踩刹车！""",
                r"""最终我真正敢发出去的数据量，当然得同时听你的胃口和路况的指挥——<strong>取两者的较小值：<code>发送窗口 = min[rwnd, cwnd]</code></strong>！""",
            ],
        ),
        principle(
            "核心概念：滑动窗口三指针、拥塞控制四大算法（RFC 5681）、四大计时器与糊涂窗口",
            [
                r"""<strong>以字节为单位的滑动窗口（三指针机制）</strong>：滑动窗口单位是<strong>字节（Byte）</strong>（绝不是“字 Word”或“报文段”！）。发送窗口由三个指针切分：<code>P1</code>（已发未确认起点）、<code>P2</code>（允许发但尚未发起点）、<code>P3</code>（窗口前沿）：<br/>
• <code>P3 − P1</code> = 发送窗口（通知窗口大小）；<br/>
• <code>P2 − P1</code> = 已发送但尚未收到确认的字节数；<br/>
• <code>P3 − P2</code> = <strong>可用窗口（还能立刻继续发送的字节数）</strong>。""",
                r"""<strong>流量控制 vs 拥塞控制（简答题必背区别！）</strong>：<strong>流量控制</strong>是<strong>点对点、端到端</strong>的问题，往往指抑制发送端速率以使接收端来得及接收，通过首部 <code>rwnd</code> 实现；<strong>拥塞控制</strong>是一个<strong>全局性过程</strong>，涉及所有主机、所有路由器以及降低网络传输性能的所有因素，目标是防止过多数据注入网络导致路由器或链路过载！""",
                r"""<strong>RFC 5681 拥塞控制四大算法（必考曲线分析大题！）</strong>：<br/>
① <strong>慢开始（Slow Start）</strong>：当 $cwnd \lt ssthresh$ 时执行。初始 $cwnd = 1$（或 2~4 MSS），<strong>每经过 1 个传输轮次（1 个 RTT），$cwnd$ 加倍（指数增长）</strong>（注：每收到 1 个新 ACK，$cwnd$ 加 1 MSS）。<br/>
② <strong>拥塞避免（Congestion Avoidance）</strong>：当 $cwnd \ge ssthresh$ 时执行（相等时二者均可，通常转入拥塞避免）。<strong>每经过 1 个传输轮次（1 个 RTT），$cwnd$ 加 1（线性“加法增大”）</strong>。<br/>
③ <strong>网络拥塞触发 1——超时重传（严重拥塞）</strong>：将新门限设为 <strong>$ssthresh = \max(\lfloor cwnd / 2 \rfloor,\ 2)$</strong>，同时将 <strong>$cwnd$ 骤降为 <code>1</code></strong>，重新执行<strong>慢开始</strong>！<br/>
④ <strong>网络拥塞触发 2——收到 3 个重复 ACK（快重传 + 快恢复，个别丢包）</strong>：发送方不等超时定时器到期，立刻<strong>快重传</strong>丢失报文段；接着执行<strong>快恢复</strong>：设 <strong>$ssthresh = \lfloor cwnd / 2 \rfloor$</strong>，并令 <strong>$cwnd = ssthresh$</strong>（直接减半而不降到 1！），直接进入<strong>拥塞避免</strong>线性增长！""",
                r"""<strong>TCP 四大计时器（简答+单选必背！）</strong>：① <strong>重传计时器</strong>（控超时重传）；② <strong>坚持计时器</strong>（防接收方非零窗口通告丢失引起的<strong>零窗口死锁</strong>，到期发 1 B 零窗口探测报文）；③ <strong>保活计时器</strong>（防客户机宕机导致服务器无限空占连接：默认 <strong>2 小时</strong>，到期每隔 <strong>75 秒</strong>发探测，连发 <strong>10 个</strong>无响应则断开）；④ <strong>时间等待计时器</strong>（四次挥手 <code>TIME_WAIT</code> 持续 <strong>2MSL</strong>）。""",
                r"""<strong>糊涂窗口综合症（Silly Window Syndrome）</strong>：当每次只发送 1 字节数据时，加上 40 B 的 TCP/IP 首部，有效率仅 $1/41 \approx \mathbf{2.44\%}$！<br/>
• <strong>发送方解决</strong>：采用 <strong>Nagle 算法</strong>（攒够 1 个 MSS 或等前一个已发数据收到确认后再发）；<br/>
• <strong>接收方解决</strong>：等待一段时间，直到接收缓存已有足够空间容纳 <strong>1 个 MSS</strong> 或已有一半空闲缓存时，再向发送方发出窗口更新报文！""",
            ],
        ),
        diagram(
            "TCP 拥塞窗口 cwnd 经典“锯齿折线图”（谢希仁图 5-25 完整推演！）",
            r"""cwnd(MSS) ▲
  24 ┤               ● (超时!)
  20 ┤             ╱ │
  16 ┤           ●   │                      ● (收到3-ACK: 快重传+快恢复!)
  12 ┤         ╱ │   │                    ╱ │
   8 ┤        ●  │   │              ●───●   ▼ (cwnd=ssthresh=8, 不掉回1!)
   4 ┤       ╱   │   │            ╱         ●───●───● (直接拥塞避免 +1 线性涨)
   2 ┤      ╱    │   │          ╱
   1 ┤●───●      │   ▼●───●───●
     └┴───┴──┴───┴───┴┴───┴───┴┴────┴───┴───┴───┴───┴───► 传输轮次 (RTT)
      0   1  2   3   4(超时)   ...  (ssthresh=12)   (新ssthresh=8)
     ◄─慢开始─►◄拥塞避免►◄──慢开始──►◄──拥塞避免──►◄─快恢复→拥塞避免─►""",
            "看图秒记两个核心折点：看到曲线“垂直摔到 1” → 一定是【超时重传】！看到曲线“只折腰掉一半” → 一定是【收到 3 个重复 ACK，执行快重传+快恢复】！",
        ),
        table(
            ["算法 / 计时器", "触发条件 / 定时参数", "精确动作与必背要点"],
            [
                ["<strong>慢开始</strong>", r"$cwnd \lt ssthresh$", r"每 RTT $cwnd \times 2$（指数增长，注意若下一步翻倍将超过 $ssthresh$，则精确落到 $ssthresh$！）。"],
                ["<strong>拥塞避免</strong>", r"$cwnd \ge ssthresh$", r"每 RTT $cwnd = cwnd + 1$（加法增大）。"],
                ["<strong>超时处理</strong>", "重传定时器超时", r"$ssthresh = \max(cwnd/2, 2)$，<strong>$cwnd = 1$</strong>，重跑<strong>慢开始</strong>。"],
                ["<strong>快重传 + 快恢复</strong>", "连收 <strong>3 个重复 ACK</strong>", r"立即重传缺失段；$ssthresh = cwnd/2$，<strong>$cwnd = ssthresh$</strong>，直接进<strong>拥塞避免</strong>。"],
                ["<strong>重传 / 坚持计时器</strong>", "RTO &gt; RTT / 零窗口触发", "防丢包 / 防非零窗口通告丢失引发的<strong>死锁</strong>。"],
                ["<strong>保活 / 时间等待计时器</strong>", "<strong>2 小时</strong>(隔75s发10次) / <strong>2MSL</strong>", "清理死连接 / 确保末 ACK 到达且旧报文消散。"],
            ],
        ),
        formula(
            "发送窗口与字节速率推演公式",
            [
                r"""① <strong>发送方真正发送窗口上限</strong>：$$\text{发送窗口上限} = \min(\text{rwnd},\ \text{cwnd})$$""",
                r"""② <strong>窗口切换细节（易漏考点！）</strong>：假设当前 $cwnd = 8$，门限 $ssthresh = 12$。下一个 RTT 虽然处于慢开始阶段，但如果直接翻倍会变成 $16 \gt 12$，按教材标准规则：<strong>跨越门限时直接停在 $cwnd = ssthresh = 12$</strong>，再从下一个 RTT 起进入拥塞避免（13, 14, 15...）！""",
            ],
        ),
        example(
            "期末必考压轴压轴大题：TCP 拥塞窗口逐轮次完整推演（满分模版！）",
            r"""设 TCP 的发送窗口完全由拥塞窗口 <code>cwnd</code> 决定（即 <code>rwnd</code> 足够大），初始门限 <code>ssthresh = 16</code>（单位均为 MSS），初始 <code>cwnd = 1</code>。<br/>
• 第 1 ~ 8 轮次一切正常；<br/>
• 当 <code>cwnd</code> 增长到 <strong>20</strong> 时发生<strong>超时重传</strong>；<br/>
• 随后重新增长，当 <code>cwnd</code> 增长到 <strong>14</strong> 时收到<strong>3 个重复 ACK</strong>。<br/>
（1）请按传输轮次完整列出从第 1 轮次到收到 3 个重复 ACK 之后两轮的 <code>cwnd</code> 值、<code>ssthresh</code> 值及当前所处算法阶段；<br/>
（2）如果 MSS = 1 KB，RTT = 100 ms，在 <code>cwnd = 16</code> 且无丢包时的平均发送速率约为多少（bit/s）？""",
            r"""牢记两大跃迁边界：① <code>cwnd</code> 摸到 <code>ssthresh</code> 就切换成 <code>+1</code> 线性涨（如果快翻倍超标就精确卡在 <code>ssthresh</code> 上）；② 超时摔回 1，3-ACK 折腰减半直接 <code>+1</code>！""",
            [
                r"""<strong>（1）逐轮次推演清单</strong>（初始 <code>ssthresh = 16</code>）：<br/>
• <strong>第 1 ~ 5 轮（慢开始，翻倍）</strong>：轮 1: <code>1</code> → 轮 2: <code>2</code> → 轮 3: <code>4</code> → 轮 4: <code>8</code> → 轮 5: <code>16</code>（到达门限 16，切换拥塞避免！）；<br/>
• <strong>第 6 ~ 9 轮（拥塞避免，每轮 +1）</strong>：轮 6: <code>17</code> → 轮 7: <code>18</code> → 轮 8: <code>19</code> → 轮 9: <strong><code>20</code></strong>；<br/>
• <strong>【事件 A：<code>cwnd = 20</code> 处发生超时！】</strong>：设新门限 $ssthresh = 20 / 2 = \mathbf{10}$，令 <strong>$cwnd = 1$</strong>，重回慢开始！<br/>
• <strong>第 10 ~ 14 轮（慢开始，注意跨门限 10！）</strong>：轮 10: <code>1</code> → 轮 11: <code>2</code> → 轮 12: <code>4</code> → 轮 13: <code>8</code> → 轮 14: <strong><code>10</code></strong>（注：8 翻倍为 16 会超过门限 10，故精确落到 <code>10</code> 并切入拥塞避免！）；<br/>
• <strong>第 15 ~ 18 轮（拥塞避免，每轮 +1）</strong>：轮 15: <code>11</code> → 轮 16: <code>12</code> → 轮 17: <code>13</code> → 轮 18: <strong><code>14</code></strong>；<br/>
• <strong>【事件 B：<code>cwnd = 14</code> 处收到 3 个重复 ACK！】</strong>：立刻执行<strong>快重传 + 快恢复</strong>——设新门限 $ssthresh = 14 / 2 = \mathbf{7}$，令 <strong>$cwnd = ssthresh = \mathbf{7}$</strong>，直接进入<strong>拥塞避免</strong>！<br/>
• <strong>第 19 ~ 21 轮（快恢复后拥塞避免，每轮 +1）</strong>：轮 19: <code>7</code> → 轮 20: <code>8</code> → 轮 21: <code>9</code>！""",
                r"""<strong>（2）平均发送速率计算</strong>：<br/>
• 1 个 RTT = $0.1\text{ s}$ 内可发送 $16\text{ KB} = 16 \times 1024 \times 8\text{ bit} = 131\,072\text{ bit}$（若按 $1\text{ KB}=1000\text{ B}$ 则 $128\,000\text{ bit}$）；<br/>
• 速率 $= \frac{131\,072\text{ bit}}{0.1\text{ s}} \approx \mathbf{1.31\text{ Mbit/s}}$（按十进制为 $1.28\text{ Mbit/s}$）。""",
            ],
            r"""满分关键点：① 简答题若给你一张已经画好的锯齿图让你判断各个区间的算法名称，记住口诀：<strong>陡峭曲线是慢开始，平缓斜线是拥塞避免，断崖掉到 1 是超时，腰斩掉一半是 3 个重复 ACK（快重传+快恢复）！</strong>② 第 13→14 轮从 8 跳到 10（而不是 16！）是很多同学会丢分的小细节！""",
            tag="期末压轴必考大题",
        ),
        warn(
            "拥塞控制 & 流量控制高频排雷",
            [
                r"""<strong>坑 1（单位写错！）</strong>：TCP 滑动窗口是以<strong>字节（Byte）</strong>为单位，不是以“字（Word）”为单位！""",
                r"""<strong>坑 2（快重传是收到几个重复 ACK？）</strong>：是<strong>连续 3 个重复 ACK</strong>（一共收到 4 个相同确认号：1 个正常 ACK + 3 个重复 ACK！）。""",
                r"""<strong>坑 3（快恢复后 cwnd 变多少？）</strong>：RFC 5681 教材标准答案是令 <strong><code>cwnd = ssthresh = 原cwnd/2</code></strong>，不掉回 1，也不进入慢开始，而是<strong>直接进入拥塞避免</strong>！""",
                r"""<strong>坑 4（零窗口死锁用什么解决？）</strong>：用<strong>坚持计时器</strong>（发 1 字节探测报文），不是保活计时器！""",
            ],
        ),
        tip(
            "湖科大速记口诀",
            r"""<strong>“流控点对点（rwnd），拥塞看全局（cwnd），真正窗口二者取小！慢开始翻倍走，达门限加一缓；遇超时腰斩门限回 1 重来，三重复快重传半窗线性走；重传坚持保活等（2MSL），四大计时稳如山！”</strong>""",
        ),
    ),
    section(
        "cn-ch4-kp5",
        "考点 5：TCP 的运输连接管理（三报文握手 & 四报文挥手）",
        "★ 核心考点",
        intuition(
            "湖科大封神类比：“打电话确认听得见（三次握手）”与“礼貌挂电话防话没说完（四次挥手）”",
            [
                r"""<strong>为什么建立连接必须“三次握手”？</strong><br/>
就像两个人打电话确认麦和听筒都正常：<br/>
① A：“喂，能听见我吗？”（<code>SYN=1, seq=x</code>）→ B 知道：A 嘴正常、我耳朵正常；<br/>
② B：“能听见！你能听见我吗？”（<code>SYN=1, ACK=1, seq=y, ack=x+1</code>）→ A 知道：A/B 双方嘴和耳朵全正常！<br/>
③ A：“我也能听见你，咱开始聊！”（<code>ACK=1, seq=x+1, ack=y+1</code>）→ B 终于也确认了“我嘴正常、A 耳朵正常”！<strong>更重要的是防止“已失效的连接请求报文段”突然复活导致服务器傻等！</strong>""",
                r"""<strong>为什么释放连接要“四次挥手”？</strong><br/>
因为 TCP 是<strong>全双工（两条独立单向通道）</strong>！<br/>
① A 说：“我说完了，先挂我这边的话筒（<code>FIN</code>）。”<br/>
② B 赶紧回一句：“收到！你那边关了，但<strong>我还有几句尾巴没说完，先别挂断听筒！</strong>（<code>ACK</code>）”——此时连接处于<strong>半关闭状态</strong>！<br/>
③ 几秒后 B 终于把剩余数据全发完：“好了，我也说完了，我这边也挂（<code>FIN</code>）！”<br/>
④ A 回一句：“好嘞收到，拜拜！（<code>ACK</code>）”——发完后 A 不能立刻把电话拔了，还得原地等 <strong>2MSL（<code>TIME_WAIT</code>）</strong>，万一最后这句“拜拜”路上丢了，B 会重喊一声，A 还能再补一句“拜拜”！""",
            ],
        ),
        principle(
            "核心概念：三报文握手、四报文挥手、关键状态与两大必背简答题",
            [
                r"""<strong>TCP 连接三阶段</strong>：<strong>连接建立 → 数据传送 → 连接释放</strong>。连接发起方称<strong>客户（Client）</strong>，被动监听方称<strong>服务器（Server）</strong>。""",
                r"""<strong>序号消耗绝对红线（必考计算细节！）</strong>：<br/>
• <strong><code>SYN = 1</code> 和 <code>FIN = 1</code> 的报文段即使不携带任何数据，也必须消耗 1 个序号！</strong><br/>
• <strong>纯 <code>ACK</code> 报文段（如第 3 次握手不带数据时、第 2 次挥手、第 4 次挥手）如果不携带数据，则不消耗序号！</strong>（如果第 3 次握手携带了 $L$ 字节数据，则消耗 $L$ 个序号！）""",
                r"""<strong>必背简答 1：为什么连接建立需要“三次握手”而不是“两次握手”？</strong><br/>
核心目的：<strong>防止已失效的连接请求报文段突然又传送到了服务器，因而产生错误！</strong><br/>
具体场景：客户发出的第 1 个 <code>SYN</code> 请求在网络某个结点长时间滞留延误，客户超时重发了第 2 个 <code>SYN</code> 并顺利建链、传完数据、释放连接。就在连接彻底关闭后，那个迟到的旧 <code>SYN</code> 竟然晃晃悠悠到达了服务器！若是“两次握手”，服务器误以为客户又想建新连接，回个 <code>SYN+ACK</code> 后就傻傻开启资源干等客户发数据，而客户根本不理它，导致<strong>服务器资源被长期白白浪费（半开连接锁死）</strong>！有了第三次握手，客户不发第 3 次 <code>ACK</code>，服务器就知道连接未成立！""",
                r"""<strong>必背简答 2：为什么主动关闭方发完第 4 次挥手 ACK 后必须进入 <code>TIME_WAIT</code> 等待 2MSL？</strong>（MSL = 最长报文段寿命，通常 2 分钟）<br/>
<strong>两大原因（缺一不可！）</strong>：<br/>
① <strong>保证最后一个 <code>ACK</code> 报文段能够到达对方</strong>：若这最后一个 <code>ACK</code> 在路上丢失，被动关闭方（B）会超时重传第 3 次挥手的 <code>FIN+ACK</code>；主动关闭方（A）在 <code>2MSL</code> 内能收到重传的 <code>FIN</code>，立刻重发最后一个 <code>ACK</code> 并重置 <code>2MSL</code> 计时器，确保双方都能正常进入 <code>CLOSED</code>；<br/>
② <strong>防止“已失效的连接请求报文段”出现在本连接中</strong>：等待 <code>2MSL</code> 后，本连接持续时间内所产生的所有滞留报文段都将彻底从网络中消散死亡，避免干扰随后新建的同套接字连接！""",
            ],
        ),
        diagram(
            "TCP 三报文握手（建链）与四报文挥手（释链）全状态时序图",
            r"""【三报文握手建链】                               【四报文挥手释链】
 客户(A)                          服务器(B)        客户(A,主动关)                   服务器(B,被动关)
 CLOSED                             LISTEN         ESTABLISHED                       ESTABLISHED
   │                                  │                 │                                 │
   ├──① SYN=1, seq=x ────────────────►│                 ├──① FIN=1, seq=u ───────────────►│
SYN_SENT                          SYN_RCVD          FIN_WAIT_1                       CLOSE_WAIT
   │                                  │                 │                                 │ (半关闭: B仍可发数据)
   │◄──② SYN=1,ACK=1,seq=y,ack=x+1 ───┤                 │◄──② ACK=1, seq=v, ack=u+1 ──────┤
   │                                  │             FIN_WAIT_2                            │
   ├──③ ACK=1,seq=x+1,ack=y+1 ───────►│                 │                                 │
ESTABLISHED                       ESTABLISHED           │◄──③ FIN=1,ACK=1,seq=w,ack=u+1 ──┤
                                                        │                            LAST_ACK
                                                        ├──④ ACK=1, seq=u+1, ack=w+1 ────►│
                                                    TIME_WAIT (等 2MSL!)               CLOSED
                                                        │ (2MSL到期)
                                                     CLOSED""",
            "重点盯紧 4 个必考状态名：握手时 SYN_SENT / SYN_RCVD；挥手时主动方 FIN_WAIT_1 → FIN_WAIT_2 → TIME_WAIT(2MSL)，被动方 CLOSE_WAIT → LAST_ACK！",
        ),
        derivation(
            "手推防错：四次挥手中，为什么第 3 次挥手的序号是 w 而不是 v+1，而确认号却还是 u+1？",
            [
                r"""第 2 次挥手（B 回 <code>ACK</code>）后，连接进入<strong>半关闭状态</strong>——A 不再给 B 发数据了（所以 A 下一个要发的序号永远定格在 <code>u+1</code>，B 的确认号 <code>ack</code> 也就保持在 <code>u+1</code> 不动！）。""",
                r"""但在半关闭期间，<strong>B 可能还有尚未发完的数据继续发给 A</strong>！每发 1 字节，B 自己的序号就往后推 1 个，从 <code>v</code> 推进到了 <code>w</code>！""",
                r"""所以当 B 终于发完所有剩余数据、发出第 3 次挥手 <code>FIN+ACK</code> 时，它的序号已经变成了 <code>seq = w</code>，而确认号依旧是 <code>ack = u+1</code>！理解了这个，你再也不会背错字母！""",
            ],
        ),
        example(
            "期末必考综合计算+简答：三次握手/四次挥手序号追踪与状态判定",
            r"""主机 A（客户）与主机 B（服务器）建立 TCP 连接并传输数据：<br/>
（1）A 发起连接请求时初始序号为 <code>seq = 100</code>，B 同意连接时选择的初始序号为 <code>seq = 200</code>。请写出三次握手全过程中每个报文段的关键字段 <code>(SYN, ACK, seq, ack)</code>；<br/>
（2）假设第 3 次握手<strong>不携带数据</strong>，连接建立后 A 立即发送第一个数据报文段（含 500 字节数据），该数据报文段的 <code>seq</code> 是多少？<br/>
（3）通信结束后，A 主动发起连接释放（发出 <code>FIN=1, seq=1500</code>），B 立即回复确认，此时 A 和 B 分别进入什么状态？当双方完成第 4 次挥手后，A 必须等待多长时间才能进入 <code>CLOSED</code> 状态？为什么？""",
            r"""严格贯彻“<code>SYN/FIN</code> 必占 1 序号，不带数据的纯 <code>ACK</code> 不占序号”铁律，画简图标出每一步的 <code>seq</code> 和 <code>ack</code>！""",
            [
                r"""<strong>（1）三次握手各报文段字段</strong>：<br/>
• <strong>第 1 次握手（A → B）</strong>：<code>SYN=1, ACK=0, seq=100</code>（无有效 ack）；<br/>
• <strong>第 2 次握手（B → A）</strong>：<code>SYN=1, ACK=1, seq=200, ack=101</code>（因 A 的 <code>SYN</code> 消耗 1 序号）；<br/>
• <strong>第 3 次握手（A → B）</strong>：<code>SYN=0, ACK=1, seq=101, ack=201</code>（因 B 的 <code>SYN</code> 也消耗 1 序号）。""",
                r"""<strong>（2）首个数据报文段序号</strong>：<br/>
• 因为第 3 次握手是<strong>不携带数据的纯 <code>ACK</code> 报文段，不消耗序号</strong>！所以 A 随后发送的第一个 500 B 数据报文段，起始序号<strong>依然是 <code>seq = 101</code></strong>（覆盖 <code>101 ~ 600</code>）！""",
                r"""<strong>（3）挥手状态与 <code>TIME_WAIT</code></strong>：<br/>
• A 发 <code>FIN=1, seq=1500</code> 后进入 <code>FIN_WAIT_1</code>，收到 B 的 <code>ACK</code> 后进入 <strong><code>FIN_WAIT_2</code></strong>；<br/>
• B 收到 A 的 <code>FIN</code> 并回复 <code>ACK</code> 后进入 <strong><code>CLOSE_WAIT</code></strong>；<br/>
• 第 4 次挥手后，主动关闭方 A 进入 <strong><code>TIME_WAIT</code></strong> 状态，必须等待 <strong><code>2MSL</code></strong> 才进入 <code>CLOSED</code>：<br/>
  ① 确保最后一个 <code>ACK</code> 到达 B（若丢失可响应 B 重传的 <code>FIN</code>）；<br/>
  ② 让本连接中产生的所有滞留报文段从网络中彻底消失，防止干扰后续新连接！""",
            ],
            r"""超级易错点核验：第（2）问是最爱挖坑的细节！若题干说“第 3 次握手<strong>携带了 10 字节数据</strong>”，那第 3 次握手就会消耗 10 个序号（101~110），下一个数据段序号就变成 <code>111</code>；若<strong>不带数据</strong>，则不耗序号，下一段仍是 <code>101</code>！""",
            tag="必考综合+简答母题",
        ),
        warn(
            "TCP 连接管理 4 大扣分雷区",
            [
                r"""<strong>雷区 1（SYN/FIN 与纯 ACK 序号规则搞混）</strong>：<code>SYN=1</code> 和 <code>FIN=1</code> 不带数据也要耗 <strong>1 个序号</strong>；纯 <code>ACK</code> 不带数据<strong>不耗序号</strong>！""",
                r"""<strong>雷区 2（三次握手能否携带数据？）</strong>：第 1、2 次握手（<code>SYN=1</code>）<strong>不能携带应用数据</strong>，第 3 次握手（<code>ACK=1</code>）<strong>可以携带数据</strong>！""",
                r"""<strong>雷区 3（TIME_WAIT 在哪一端？）</strong>：在<strong>主动关闭连接的一方</strong>（通常是客户端），被动关闭方收到最后 ACK 直接进 <code>CLOSED</code>，没有 <code>TIME_WAIT</code>！""",
                r"""<strong>雷区 4（四次挥手第 2、3 步能不能合并？）</strong>：一般不能合并，因为 B 收到 A 的 FIN 时往往还有数据没发完；只有在 B 恰好也没数据要发时，实践里才可能把 <code>ACK</code> 和 <code>FIN</code> 捎带合并（但协议设计必须是四次挥手）。""",
            ],
        ),
        tip(
            "湖科大速记口诀",
            r"""<strong>“三握防旧包，SYN 必耗一号，三握纯 ACK 不耗号；四挥全双工，被动 CLOSE_WAIT，主动 FIN1→FIN2→TIME_WAIT 等两 MSL：一保末 ACK 能送到，二让旧包全消散！”</strong>""",
        ),
    ),
]
