# -*- coding: utf-8 -*-
"""计算机网络（谢希仁第8版）第 7 章（ch=6）：网络安全。"""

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

CH6_SECTIONS = [
    section(
        "cn-ch6-syl",
        "本章考试大纲原话与考法定位",
        "考纲原话",
        r"""<div class="sgSyllabus">
<div class="sgBoxTitle">📋 考试大纲原话（2026秋《计算机网络》复习资料）</div>
<ol>
<li>考点 1 网络安全问题概述，计算机网络上的与通信有关的四种威胁</li>
<li>考点 2 两类密码体制（对称密码体制、公钥密码体制）</li>
<li>考点 3 数字签名和鉴别（含密钥分配、数字证书与安全协议）</li>
</ol>
</div>""",
        intuition(
            "本章零基础学习路线图：一场“偷听、篡改、冒充”与“加密、签名、证书、防火墙”的终极攻防战",
            [
                r"""前面 6 章都在追求“怎么把数据传得更快更稳”，但互联网是一条公开大马路，黑客随时可以蹲在路由器旁边偷看密码、篡改转账金额、伪装成银行行长！第 7 章《网络安全》专治这些不怀好意的攻击。""",
                r"""<strong>全章 3 个考点构成一条完整攻防闭环</strong>：<br/>
• <strong>先识敌人（考点 1）</strong>：搞清<strong>被动攻击（截获）</strong> vs <strong>主动攻击（中断/篡改/伪造/DoS/木马）</strong>，以及守大门的<strong>防火墙（分组过滤 + 应用网关）</strong>；<br/>
• <strong>再铸神盾（考点 2）</strong>：对比<strong>对称密码（DES/AES，快但难分密钥）</strong> vs <strong>公钥密码（RSA/SM9，慢但解决密钥分发与签名）</strong>，强强联合做成<strong>混合加密</strong>；<br/>
• <strong>最后验真身（考点 3）</strong>：用<strong>私钥签名 + 散列摘要（MD5/SHA-1）</strong>防篡改防抵赖，用 <strong>Nonce</strong> 防重放，用 <strong>CA 数字证书链</strong>防假公钥，用 <strong>SSL/TLS</strong> 把整个运输层和应用层无缝加密起来！""",
            ],
        ),
        diagram(
            "第 7 章《网络安全》攻防全景地图",
            r"""  【网络威胁】                         【核心防线】
  ├── 被动攻击: 截获(窃听/流量分析) ──► 保密性: 对称加密(AES/DES) + 公钥加密(RSA)
  │    (难检测, 不干扰信息流)                   (公钥加密对称密钥 + 对称加密海量明文!)
  └── 主动攻击: 中断 / 篡改 / 伪造  ──► 完整性 + 端点鉴别 + 不可否认:
       恶意程序(木马/蠕虫) / DoS         • 散列函数(MD5 128位, 无密钥) vs MAC(需密钥)
       (可检测, 故意破坏信息流)          • 数字签名(发送方私钥签, 公钥验) + Nonce(防重放)
                                        • 密钥与证书: Kerberos(对称) / CA证书链(证公钥)
                                        • 系统边界: 防火墙(分组过滤 + 应用网关) + SSL/TLS""",
            "高能提示：本章在期末单选、判断和简答题中性价比极高（概念清晰、坑点固定），吃透 3 个考点即可稳拿满分！",
        ),
    ),
    section(
        "cn-ch6-kp1",
        "考点 1：网络安全问题概述、四大威胁与防火墙",
        "★ 核心考点（客观题 + 防火墙简答）",
        intuition(
            "湖科大生活类比：“趴门缝偷听（被动）”vs“砸门改信冒充（主动）”+“小区门卫与代收快递室（防火墙）”",
            [
                r"""黑客攻击网络只有两大流派：<br/>
• <strong>被动攻击（截获）</strong>：就像间谍偷偷趴在电线杆上搭线偷听，或者统计你每天几点给谁打电话（<strong>流量分析</strong>）。他<strong>不动你的信封、不干扰通信</strong>，所以你<strong>根本检测不出来</strong>！唯一解药是把信锁进密码箱（<strong>数据加密</strong>），让他偷听了也看不懂！<br/>
• <strong>主动攻击（中断、篡改、伪造、DoS、木马）</strong>：直接出手破坏——剪断你网线（<strong>中断</strong>）、把转账 100 改成 10000（<strong>篡改</strong>）、冒充你发指令（<strong>伪造</strong>）、雇十万水军堵死你的店门（<strong>DDoS 拒绝服务</strong>）。既然动了手脚就<strong>一定能留下痕迹被检测到</strong>，对付它必须<strong>加密 + 鉴别技术双管齐下</strong>！""",
                r"""而守在单位局域网大门口的<strong>防火墙</strong>，就是两位配合默契的门神：第一位是<strong>分组过滤路由器（网络/运输层门卫）</strong>，一眼扫过包裹外皮的 IP 和端口号，黑名单直接拦下；第二位是<strong>应用网关/代理服务器（应用层拆箱安检员）</strong>，把包裹拆开查里面的内容和身份证明，顺手还能把大家常看的网页存在门口柜子里当本地缓存提速！""",
            ],
        ),
        principle(
            "核心概念：两类攻击与四大威胁、四大安全目标、防火墙双构件及一般加密模型",
            [
                r"""<strong>与通信有关的四种威胁 & 主动/被动分类</strong>：<br/>
① <strong>被动攻击</strong>：仅包含<strong>截获</strong>（窃听内容、或通过<strong>流量分析</strong>观察 PDU 长度/频率特征）；特点是<strong>不干扰信息流，通常检测不出来</strong>；对策是<strong>数据加密</strong>。<br/>
② <strong>主动攻击</strong>：包含<strong>中断、篡改、伪造</strong>；还包括<strong>恶意程序</strong>（计算机病毒、蠕虫、<strong>特洛伊木马</strong>、逻辑炸弹、后门入侵、流氓软件）及<strong>拒绝服务（DoS / 分布式 DDoS</strong>——带宽攻击或连通性攻击）；特点是<strong>故意修改/破坏报文流，可以采取措施加以检测</strong>；对策是<strong>加密技术与鉴别技术相结合</strong>。""",
                r"""<strong>安全计算机网络的四个目标与策略</strong>：① <strong>保密性</strong>（网络安全通信<strong>最基本的内容</strong>，对付被动攻击必备）；② <strong>端点鉴别</strong>（验证双方真实身份，对付主动攻击极重要）；③ <strong>信息的完整性</strong>（防篡改）；④ <strong>运行的安全性</strong>（系统正常服务，<strong>访问控制</strong>极为重要）。在“防护、检测、响应、恢复”四种安全策略中，<strong>最重要的是防护</strong>！""",
                r"""<strong>防火墙（Firewall，简答题必背！）</strong>：由软件、硬件构成的特殊访问控制系统，本质是一种<strong>特殊编程的路由器</strong>，架设在“可信网络（内联网）”和“不可信网络（外网）”之间实施访问控制策略。两大功能为<strong>阻止</strong>和<strong>允许</strong>（大多数情况下<strong>主要功能是阻止</strong>）。由两类构件组成：<br/>
① <strong>分组过滤路由器</strong>（工作在<strong>网络层和运输层</strong>）：根据过滤规则表检查每个分组的 IP 首部和 TCP/UDP 首部（源/目的 IP、源/目的端口、协议类型、SYN/ACK 标志位等），决定转发或丢弃；优点是高效、对用户透明，缺点是不能防应用层内部攻击与 IP 欺骗。<br/>
② <strong>应用网关（代理服务器，Proxy Server）</strong>（工作在<strong>应用层</strong>）：在内外网应用进程间充当中介代理，深入审查应用层报文内容并执行严格身份验证；同时代理服务器还可作为内联网访问 WWW 的<strong>本地缓冲区</strong>，缓存访问过的页面副本，既提速又省外网流量费！""",
                r"""<strong>交换机中毒（MAC 泛洪攻击）</strong>：攻击者向以太网交换机疯狂发送大量伪造源 MAC 地址的数据帧，把交换机有限的帧交换表彻底填满，迫使交换机退化为集线器向所有端口广播帧（从而被攻击者轻松窃听）或瘫痪无法工作！""",
                r"""<strong>一般数据加密模型与密码学组成</strong>：明文 $X$ 经加密算法 $E$ 和密钥 $K$ 得密文 $Y = E_K(X)$；接收端用解密算法 $D$ 还原 $D_K(Y) = D_K(E_K(X)) = X$；密钥远距离传送必须通过另一个<strong>安全信道</strong>。<strong>密码学（Cryptology）</strong> = <strong>密码编码学</strong>（设计体制） + <strong>密码分析学</strong>（未知密钥时破译）。注意考题高频原句：<strong>一般经典加密方法得到的密文几乎都是可破的！</strong>""",
            ],
        ),
        table(
            ["攻击类别", "典型威胁与表现", "能否检测？", "对应破坏的安全目标与防御对策"],
            [
                ["<strong>被动攻击</strong>", "<strong>截获</strong>（窃听内容、流量分析）", "<strong>通常检测不出来</strong>（不干扰信息流）", "破坏<strong>保密性</strong> → 必须用<strong>数据加密</strong>预防。"],
                ["<strong>主动攻击</strong>", "<strong>中断</strong>（如 DoS / DDoS 瘫痪服务）", "<strong>可以检测</strong>", "破坏<strong>可用性/运行安全性</strong> → 访问控制 + 流量清洗。"],
                ["<strong>主动攻击</strong>", "<strong>篡改</strong>（中途修改报文内容）", "<strong>可以检测</strong>", "破坏<strong>信息的完整性</strong> → 散列/MAC/数字签名。"],
                ["<strong>主动攻击</strong>", "<strong>伪造</strong>（冒充他人发包、重放、木马）", "<strong>可以检测</strong>", "破坏<strong>端点鉴别</strong> → 身份鉴别 + Nonce + 签名。"],
            ],
        ),
        diagram(
            "防火墙双构件（分组过滤路由器 vs 应用网关/代理服务器）部署位置图",
            r"""[ 外部不可信互联网 ] ◄═══► ┌────────────────────┐ ◄══► ┌────────────────────┐ ◄══► [ 内部可信局域网 ]
                           │  分组过滤路由器     │      │ 应用网关(代理服务器) │
                           │ (查IP/端口/标志位)  │      │ (查应用层内容+Web缓存)│
                           │ 工作层: 网络/运输层 │      │ 工作层: 应用层       │
                           └────────────────────┘      └────────────────────┘""",
            "记住核心对比：分组过滤路由器“只看信封（IP/端口）不拆信”，快但防不了应用层病毒；应用网关“拆信细查+做代理缓存”，安全但开销较大！",
        ),
        derivation(
            "逻辑推演：为什么绝大多数防火墙的默认策略是“默认禁止、按需允许”（主要功能是阻止）？",
            [
                r"""互联网上的未知攻击手段和端口漏洞无穷无尽，如果采用“默认放行、只封黑名单”，每冒出一种新木马端口就门户大开。""",
                r"""采用最小权限白名单原则（<strong>先全部阻止，只放行明确需要的业务端口如 80/443</strong>），哪怕内网某台机器开了高危漏洞端口，外网探测包也会被直接挡在门外，因此防火墙在绝大多数情况下<strong>主要功能是阻止</strong>！""",
            ],
        ),
        example(
            "期末简答 + 单选母题：四大威胁归类与防火墙核心机制",
            r"""（1）【简答必背】什么是防火墙？简述防火墙的两种主要技术构件（分组过滤路由器与应用网关）的工作层次与核心区别。<br/>
（2）【单选】以下关于网络攻击的叙述中，正确的是（ ）。<br/>
A. 篡改和伪造属于被动攻击，通常无法被检测到<br/>
B. 截获属于主动攻击，破坏了信息的完整性<br/>
C. 被动攻击不干扰正常信息流，难以检测，防范重点在于加密预防<br/>
D. 分布式拒绝服务（DDoS）属于被动攻击中的流量分析""",
            r"""第（1）问按“定义 + 双功能（阻止为主）+ 分组过滤（网/运层查首部）+ 应用网关（应用层查内容+缓存代理）”分点作答；第（2）问牢记“截获=被动=难检测=靠加密；断改伪/DoS=主动=可检测”！""",
            [
                r"""<strong>（1）防火墙简答满分模板</strong>：<br/>
• <strong>定义与功能</strong>：防火墙是由软硬件构成、部署在可信内网与不可信外网之间的访问控制系统（特殊编程路由器），具备<strong>阻止</strong>（主要功能）和<strong>允许</strong>两大功能。<br/>
• <strong>分组过滤路由器</strong>：工作在<strong>网络层和运输层</strong>，按过滤规则表检查 IP/TCP/UDP 首部（源/目的 IP、端口、协议、标志位）决定放行或丢弃，速度快且对用户透明，但不检查应用数据内容。<br/>
• <strong>应用网关（代理服务器）</strong>：工作在<strong>应用层</strong>，在内外网间充当中介代理，深入审查应用层报文并做身份验证，同时还可作为内网访问 WWW 的<strong>本地缓冲区</strong>缓存网页以提高速度、节省开销。""",
                r"""<strong>（2）选 C</strong>：A 错（篡改、伪造是主动攻击，可检测）；B 错（截获是被动攻击，破坏保密性）；D 错（DDoS 是主动攻击中的中断威胁）。只有 C 完全准确！""",
            ],
            r"""自检补漏：如果判断题说“防火墙可以彻底防止来自内网内部的恶意攻击和 U 盘病毒传播”，对不对？<strong>错（×）！</strong>防火墙只守在内外网边界出口，管不了内部员工直接插 U 盘或内网横向攻击！""",
            tag="简答+单选高频母题",
        ),
        warn(
            "高频考场避坑",
            [
                r"""<strong>坑 1</strong>：<strong>截获 = 被动攻击（唯一被动威胁）</strong>；<strong>中断、篡改、伪造 = 主动攻击</strong>！""",
                r"""<strong>坑 2</strong>：防火墙两大功能中，大多数情况下<strong>主要功能是“阻止”</strong>；四种安全策略中<strong>最重要的是“防护”</strong>；安全通信<strong>最基本的内容是“保密性”</strong>！""",
                r"""<strong>坑 3</strong>：<strong>一般经典加密方法得到的密文几乎都是可破的</strong>（判断题考过原句！）。""",
            ],
        ),
        tip(
            "名师速记口诀",
            r"""<strong>“被动只截获，隐身难检测，加密保机密；主动断改伪，木马加 DDoS，加密配鉴别！防火墙主阻止：过滤查头在网运，网关代理在应用！”</strong>""",
        ),
    ),
    section(
        "cn-ch6-kp2",
        "考点 2：两类密码体制（对称密钥 vs. 公钥密码）",
        "★ 核心考点（简答必背）",
        intuition(
            "湖科大封神类比：“同一把家门钥匙（对称）”vs“公开投币箱 + 唯一私密开箱钥匙（公钥）”！",
            [
                r"""<strong>对称密钥密码（如 DES、AES）</strong>就像家里防盗门：锁门和开门用的是<strong>完全同一把钥匙</strong>！优点是开锁锁门<strong>极快</strong>（加密几 GB 电影一眨眼）；致命痛点是<strong>密钥分配问题</strong>——你在广州、我在北京，怎么把这把钥匙安全寄给我而不被快递小哥配一把呢？""",
                r"""<strong>公钥密码体制（如 RSA）</strong>的天才脑洞彻底打破僵局：每人生成一对数学关联的<strong>锁和钥匙</strong>——<strong>公钥（PK）</strong>像一把打开的挂锁，大大方方全网公开随便谁拿；<strong>私钥（SK）</strong>只有你自己锁进保险柜绝不外泄！任何人想给你发机密信，拿你的<strong>公开挂锁（$PK_B$）</strong>咔哒锁上，锁完连他自己都打不开，全世界只有握着<strong>私钥（$SK_B$）</strong>的你才能打开！""",
                r"""可公钥加密数学运算太重、比对称慢几百倍！那现实中 HTTPS 怎么做的？<strong>强强联合的“混合加密”</strong>：用<strong>公钥加密那把短短的对称会话密钥</strong>（安全寄出钥匙），再用<strong>对称密钥加密成千上万字节的真正正文</strong>（风驰电掣）！""",
            ],
        ),
        principle(
            "核心概念：对称密钥 vs 公钥密码全面对比、DES/3DES/AES 与 RSA/SM9 关键参数",
            [
                r"""<strong>对称密钥密码体制（常规密钥密码体制）</strong>：<br/>
• 加密密钥与解密密钥<strong>相同</strong>（$K_E = K_D$），支持<strong>一对一的双向</strong>保密通信；<br/>
• <strong>优点</strong>：加解密开销小、<strong>计算速度快</strong>，适合加密大量数据；<br/>
• <strong>缺点</strong>：存在严峻的<strong>密钥分配问题</strong>（需额外安全信道，且 $N$ 人两两通信需 $N(N-1)/2$ 把密钥）；无法直接提供不可否认的数字签名。<br/>
• <strong>代表算法（必背参数！）</strong>：<br/>
  – <strong>DES（数据加密标准）</strong>：分组密码，明文分组长 <strong>64 位</strong>，总密钥 64 位（实际有效密钥仅 <strong>56 位</strong> + 8 位奇偶校验位）；<strong>算法完全公开，保密性仅取决于密钥</strong>；因 <strong>56 位密钥太短</strong>可被穷举破解已不再安全！<br/>
  – <strong>三重 DES（3DES）</strong>：用两个 56 位密钥 $K_1, K_2$ 做“加密-解密-加密”三连操作：$Y = \text{DES}_{K1}(\text{DES}_{K2}^{-1}(\text{DES}_{K1}(X)))$；<br/>
  – <strong>AES（高级加密标准）</strong>：正是针对 DES 密钥长度太短而提出的现代分组密码（支持 128/192/256 位密钥）。""",
                r"""<strong>公钥密码体制（非对称密钥密码体制）</strong>：<br/>
• 产生于两大迫切需求：① 解决常规密钥的<strong>密钥分配问题</strong>；② 满足<strong>数字签名</strong>需求！<br/>
• 使用不同的<strong>公钥 PK（公开）</strong>和<strong>私钥 SK（严格保密）</strong>，从公开的加密算法和公钥在计算上<strong>不可推导出私钥</strong>；信道上可实现<strong>多对一的单向</strong>保密通信。<br/>
• <strong>缺点</strong>：加密开销大、<strong>运算速度慢</strong>，因此<strong>永远不会完全取代对称密码</strong>，而是与对称密码配合组成<strong>混合加密</strong>！<br/>
• <strong>代表算法（必背参数！）</strong>：<br/>
  – <strong>RSA 算法</strong>：安全性基于<strong>大整数因数分解的数学困难性</strong>（选两个大素数 $p, q$，令 $n = pq$，欧拉函数 $\varphi(n)=(p-1)(q-1)$，公钥 $(n, e)$，私钥 $(n, d)$ 满足 $e\cdot d \equiv 1 \pmod{\varphi(n)}$）。实际常用密钥长度 <strong>1024 位</strong>，重要场合 <strong>2048 位</strong>（历史上公开破解过的最长 RSA 密钥为 <strong>768 位</strong>）。<br/>
  – <strong>国密 SM9（商密九号）</strong>：基于标识（IBC）的公钥算法（直接把手机号/邮箱当公钥），<strong>不需要申请数字证书</strong>（超高频判断题原句！）。""",
            ],
        ),
        table(
            ["比较维度", "对称密钥密码体制（常规密钥）", "公钥密码体制（非对称密钥）"],
            [
                ["<strong>密钥关系</strong>", "加密密钥 = 解密密钥（$K_E = K_D$）", r"公钥 PK（公开）$\ne$ 私钥 SK（保密），由 PK 不可推 SK"],
                ["<strong>通信方向模式</strong>", "<strong>一对一的双向</strong>保密通信", "信道上可以是<strong>多对一的单向</strong>保密通信"],
                ["<strong>计算效率</strong>", "开销小、<strong>速度快</strong>（适合大量数据）", "开销大、<strong>速度慢</strong>（适合短密钥与摘要签名）"],
                ["<strong>核心痛点 / 优势</strong>", "存在<strong>密钥分配难题</strong>，无法直接数字签名", "完美解决<strong>密钥分配</strong>与<strong>数字签名</strong>，不会取代对称密码"],
                ["<strong>代表算法与参数</strong>", "<strong>DES</strong>(64位分组/<strong>56位有效密钥</strong>)、<strong>3DES</strong>、<strong>AES</strong>", "<strong>RSA</strong>(大整数分解，1024/2048位)、<strong>国密 SM9</strong>(免证书)"],
            ],
        ),
        formula(
            "RSA 数学核心公式与混合加密黄金范式",
            [
                r"""① <strong>RSA 密钥生成与加解密公式</strong>（选两个不同素数 $p, q$）：<br/>
• 模数 $n = p \cdot q$，欧拉函数 $\varphi(n) = (p - 1)(q - 1)$；<br/>
• 任选公钥指数 $e$ 满足 $1 \lt e \lt \varphi(n)$ 且 $\gcd(e, \varphi(n)) = 1$；<br/>
• 求私钥指数 $d$ 满足：$e \cdot d \equiv 1 \pmod{\varphi(n)}$；<br/>
• <strong>加密</strong>（用对方公钥 $(n, e)$）：$C = M^e \bmod n$；<br/>
• <strong>解密</strong>（用自己私钥 $(n, d)$）：$M = C^d \bmod n$。""",
                r"""② <strong>实践混合加密（HTTPS/PGP 核心）</strong>：发送方随机生成临时对称密钥 $K_S$ → 用 <strong>$K_S$ 对称加密海量明文 $X$</strong> → 用<strong>接收方公钥 $PK_B$ 加密 $K_S$</strong> → 一起发给接收方！""",
            ],
        ),
        derivation(
            "一步步手算 RSA 小数字演示（彻底看透公钥加密与私钥解密互逆的数学魔力！）",
            [
                r"""取两个小素数 $p = 3,\ q = 11$，算模数 $n = 3\times 11 = 33$，欧拉函数 $\varphi(33) = (3-1)(11-1) = 20$。""",
                r"""选与 20 互素的公钥指数 $e = 3$；求私钥指数 $d$ 满足 $3d \equiv 1 \pmod{20}$ → 试算 $3\times 7 = 21 \equiv 1 \pmod{20}$，得 $d = 7$！<br/>
于是公钥为 <strong>$(33, 3)$</strong>，私钥为 <strong>$(33, 7)$</strong>。""",
                r"""设明文数字 $M = 2$：<br/>
• <strong>用公钥加密</strong>：$C = 2^3 \bmod 33 = \mathbf{8}$；<br/>
• <strong>用私钥解密</strong>：$M' = 8^7 \bmod 33$。拆分速算：$8^2 = 64 \equiv -2 \pmod{33} \Rightarrow 8^6 = (8^2)^3 \equiv (-2)^3 = -8 \pmod{33} \Rightarrow 8^7 = 8^6 \times 8 \equiv -64 \equiv -64 + 66 = \mathbf{2} = M$！精确还原！""",
            ],
        ),
        example(
            "简答必背 + RSA 概念辨析精讲",
            r"""（1）【简答必背】请对比对称密钥密码体制与公钥密码体制的主要特点及优缺点，并说明实际工程中为何通常将两者结合使用。<br/>
（2）【判断三连】<br/>
① DES 加密算法的保密性既取决于算法本身的保密，也取决于密钥的保密。（ ）<br/>
② 公钥密码体制比对称密码体制更先进，因此已经全面取代了对称密码体制。（ ）<br/>
③ 我国商用密码 SM9 算法基于标识，使用时不需要申请数字证书。（ ）""",
            r"""第（1）问按“密钥关系、速度、密钥分配、数字签名、混合加密组合”五个得分点工整输出；第（2）问紧抓柯克霍夫原则（算法公开、只保密钥）、公钥慢不可替代、SM9 免证书三个必考知识点！""",
            [
                r"""<strong>（1）简答满分模板</strong>：<br/>
• <strong>对称密钥体制</strong>：加解密密钥相同，计算开销小、<strong>速度快</strong>，适合加密大量数据；但存在<strong>密钥分配难题</strong>且不能直接实现数字签名（代表：DES、AES）。<br/>
• <strong>公钥密码体制</strong>：公钥公开、私钥保密，由公钥不能推出私钥；完美解决了<strong>密钥分配</strong>与<strong>数字签名</strong>需求；但运算开销大、<strong>速度慢</strong>（代表：RSA）。<br/>
• <strong>结合原因（混合加密）</strong>：实际通信中用<strong>公钥密码安全传输短小的对称会话密钥</strong>，再用<strong>对称密码高速加密海量应用数据</strong>，扬长避短、兼顾安全与效率！""",
                r"""<strong>（2）判断题解析</strong>：<br/>
• ① <strong>错误（×）</strong>：DES 的加密算法是<strong>完全公开</strong>的，其保密性<strong>仅仅取决于对密钥的保密</strong>！<br/>
• ② <strong>错误（×）</strong>：公钥加密速度太慢，<strong>不会完全取代对称密码</strong>，而是与对称密码配合使用！<br/>
• ③ <strong>正确（√）</strong>：SM9 是我国基于标识的密码算法标准，无需申请数字证书。""",
            ],
            r"""核验补充：记住 DES 的 64 位密钥中只有 <strong>56 位</strong>真正参与加密（另外 8 位是奇偶校验位），这也是 DES 易被暴力破解的直接原因！""",
            tag="简答必背+排雷母题",
        ),
        warn(
            "密码体制高频避坑",
            [
                r"""<strong>坑 1</strong>：<strong>DES 有效密钥是 56 位</strong>（64 位里 8 位是奇偶校验），<strong>AES</strong> 是为取代 DES 密钥太短而提出的！""",
                r"""<strong>坑 2</strong>：<strong>算法公开、密钥保密</strong>——密码系统的安全性绝不能寄托于隐藏加密算法本身！""",
                r"""<strong>坑 3</strong>：公钥加密的通信方向是<strong>多对一的单向</strong>，对称加密是<strong>一对一的双向</strong>！""",
            ],
        ),
        tip(
            "名师速记口诀",
            r"""<strong>“对称同钥一对一，加解飞快分钥难（DES 五六位太短换 AES）；公钥双钥多对一，RSA 靠大数分解，慢但能分钥签名；实战黄金混合配：公钥锁钥匙、对称锁正文！”</strong>""",
        ),
    ),
    section(
        "cn-ch6-kp3",
        "考点 3：数字签名、鉴别、密钥分配与安全协议",
        "★ 核心考点（客观题高频）",
        intuition(
            "湖科大封神口诀：“保密用【接收方公钥】，签名用【发送方私钥】！”——一辈子不再搞反！",
            [
                r"""第 7 章选择题和判断题<strong>翻车率高达 70%</strong>的终极难题：A 给 B 发一封既要保密又要防抵赖的合同，到底该用谁的公钥、谁的私钥，先加哪层、后解哪层？""",
                r"""其实用“公私二字”的常识 3 秒秒杀：<br/>
• <strong>想要保密（只有 B 能看懂）</strong>：全世界只有 B 一个人握着 <strong>$SK_B$（B 的私钥）</strong>，所以发送方 A 必须用 <strong>$PK_B$（B 的公钥）</strong>锁上！<br/>
• <strong>想要签名（证明一定是 A 写的、别人造不了假）</strong>：全世界只有 A 一个人握着 <strong>$SK_A$（A 的私钥）</strong>，所以 A 必须用 <strong>$SK_A$（A 的私钥）</strong>盖戳！任何拿到公开 <strong>$PK_A$（A 的公钥）</strong>的人一验证能解开，就铁板钉钉证明“这一定是 A 亲笔签的，A 赖不掉，别人也改不了”！<br/>
• <strong>既要签名又要保密（穿衣服脱衣服顺序！）</strong>：A 先拿自己私钥 $SK_A$ 给信<strong>签好名</strong>，再装进用 B 公钥 $PK_B$ 锁住的<strong>保密信封</strong>发出去 → B 收到后反向拆：先用自己私钥 $SK_B$ <strong>拆开保密信封</strong>，再用 A 的公钥 $PK_A$ <strong>核验 A 的亲笔签名</strong>！""",
            ],
        ),
        principle(
            "核心概念：数字签名三保证、鉴别与散列/MAC、Nonce、Kerberos、CA 证书链与 SSL/TLS",
            [
                r"""<strong>一、数字签名必须保证的三点（简答/多选必背！）</strong>：<br/>
① <strong>报文鉴别</strong>（接收者能核实发送者对报文的签名，确认发送者真实身份）；<br/>
② <strong>报文的完整性</strong>（接收者确信报文在传输中未被篡改）；<br/>
③ <strong>不可否认</strong>（发送者事后不能抵赖曾发过该报文，接收者也不能伪造发送者的签名）。<br/>
★ <strong>工程提速（签名 + 散列）</strong>：直接用私钥加密一整份 10 MB 文件太慢，实际是先用<strong>密码散列函数</strong>算出极短的定长<strong>报文摘要（Digest）</strong>，再只对短短的报文摘要用 $SK_A$ 签名！""",
                r"""<strong>二、报文鉴别 vs 实体鉴别，散列函数 vs MAC，Nonce 防重放</strong>：<br/>
• <strong>报文鉴别</strong>：验证<strong>每一个</strong>收到的报文确为声称者发出且完整未被篡改；<strong>实体鉴别</strong>：仅验证通信双方真实身份，在一次接入持续时间内<strong>只需验证一次</strong>！<br/>
• <strong>密码散列函数（Hash / 报文摘要）</strong>：输入任意长、输出定长极短（<strong>多对一</strong>函数）、具有<strong>单向性（抗碰撞）</strong>。常用 <strong>MD5（输出 128 位</strong>：附加 64 位报文长度、填充至 512 位整数倍、按 512 位分组做 4 轮计算）与 <strong>SHA-1（输出 160 位，比 MD5 更安全但运算更慢）</strong>。<br/>
• <strong>超高频单选对比：散列函数 vs 报文鉴别码 MAC</strong>——<strong>散列函数计算不需要密钥</strong>；<strong>报文鉴别码（MAC）计算需要共享密钥！</strong><br/>
• <strong>对抗重放攻击（Replay Attack）</strong>：实体鉴别中引入每次随机生成、绝不重复使用的<strong>“不重数（Nonce，一次一数）”</strong>，专门用于对抗黑客截获旧登录包再重新发送的<strong>重放攻击</strong>！""",
                r"""<strong>三、密钥分配（Kerberos）、CA 数字证书链与 SSL/TLS（判断题 10 题全命中！）</strong>：<br/>
• <strong>Kerberos</strong>：是目前使用最广泛的<strong>对称密钥</strong>分配协议（依赖可信密钥分配中心 KDC = 鉴别服务器 AS + 票据授予服务器 TGS），<strong>绝不是公钥密钥分配协议！</strong><br/>
• <strong>公钥分配与数字证书（CA 证书链）</strong>：为防止黑客冒充他人发布假公钥（中间人攻击），由权威的<strong>认证中心（CA）</strong>用 CA 自己的私钥给用户“身份 + <strong>公钥</strong>”签发<strong>数字证书</strong>——<strong>数字证书是用来证明公钥合法性的（绝不是证明私钥！）</strong>！验证证书时逐级追溯构成<strong>证书链</strong>，公认可信的<strong>根 CA 的公钥是公开的</strong>，是整条证书链的信任根！（记住特例：<strong>国密 SM9 不需要申请数字证书</strong>！）<br/>
• <strong>SSL / TLS（安全套接字层 / 运输层安全，HTTPS 的底层！）</strong>：工作位置非常特殊——<strong>位于应用层和运输层之间</strong>（绝不是位于运输层和网络层之间！注：位于网络层的是 <strong>IPsec</strong>，位于应用层的是 PGP！）。<strong>超高频细节</strong>：关闭 TLS 连接前，双方必须先互相发送一条“关闭 TLS 连接的加密警报记录”，专门用于防止入侵者的<strong>截断攻击（Truncation Attack）</strong>！""",
            ],
        ),
        diagram(
            "同时实现“数字签名（防抵赖）”+“保密通信（防窃听）”完整加密解密流程图",
            r"""发送方 A                                                               接收方 B
明文 X ──► [散列Hash] ──► 摘要 H ──► (用 A 私钥 SK_A 签名) ──► 签名 S
                                                                │
明文 X + 签名 S ──► (用 B 公钥 PK_B 整体加密, 实际用对称会话密钥) ════► 密文 Y (经不安全公网传输)
                                                                          │
               ◄── 核验: Hash(X') == PK_A解出的H ? ◄── (用 A 公钥 PK_A 验签) ◄── (用 B 私钥 SK_B 解密得 X'+S)
               ★ 相等 ⇒ ①确实是A发的(不可否认) ②内容未被篡改(完整性) ③全程仅B能解密(保密性)!""",
            "牢记穿脱顺序：发送方【先签(SK_A)后密(PK_B)】，接收方【先解(SK_B)后验(PK_A)】——就像先在信纸落款盖章，再塞进锁箱，收件人先开箱再看章！",
        ),
        table(
            ["高频易混概念组", "左边真相（必背！）", "右边真相（必背！）"],
            [
                ["<strong>保密通信 vs 数字签名</strong>", "<strong>收方公钥 $PK_B$</strong> 加密 → <strong>收方私钥 $SK_B$</strong> 解密", "<strong>发方私钥 $SK_A$</strong> 签名 → <strong>发方公钥 $PK_A$</strong> 验签"],
                ["<strong>报文鉴别 vs 实体鉴别</strong>", "对<strong>每一个</strong>报文检验真伪与完整性", "连接接入期间<strong>只需验证一次</strong>身份"],
                ["<strong>散列函数 vs 报文鉴别码 MAC</strong>", "散列函数（MD5/SHA-1）<strong>不需要密钥</strong>", "报文鉴别码 MAC <strong>需要共享密钥</strong>"],
                ["<strong>Kerberos vs CA 数字证书</strong>", "Kerberos 是<strong>对称密钥</strong>分配协议（KDC）", "CA 证书用于证明<strong>公钥</strong>（SM9 不需证书）"],
                ["<strong>IPsec vs SSL/TLS vs PGP</strong>", "IPsec 在<strong>网络层</strong>；SSL/TLS 在<strong>应用层与运输层之间</strong>", "PGP 在<strong>应用层</strong>（用于电子邮件加密签名）"],
            ],
        ),
        derivation(
            "逻辑推演：为什么仅仅给报文附上散列值 Hash(X) 不能防篡改，必须加密钥变成 MAC 或用私钥签名？",
            [
                r"""密码散列函数（如 MD5、SHA-256）的算法是全人类公开的且<strong>不需要密钥</strong>。""",
                r"""如果 A 直接把明文 $X$ 和它的摘要 $H = \text{MD5}(X)$ 一起发给 B，黑客在半路把 $X$ 篡改成假报文 $X'$，然后自己也调一下公开的 MD5 算出新摘要 $H' = \text{MD5}(X')$ 替换掉原摘要发给 B——B 一验算竟然完全匹配，被骗得团团转！""",
                r"""因此，必须把摘要保护起来：要么用收发共享的<strong>密钥</strong>和明文一起算 <strong>MAC</strong>，要么用只有 A 拥有的<strong>私钥 $SK_A$</strong> 对摘要加密做成<strong>数字签名</strong>——黑客没有密钥/私钥，篡改 $X'$ 后永远伪造不出合法的 MAC 或签名！""",
            ],
        ),
        example(
            "第 7 章高频客观题全家桶：签名顺序、MAC、Kerberos 与 TLS 五连斩",
            r"""（1）【单选】用户 A 欲向用户 B 发送一条机密消息 $M$，同时要确保 B 能验证消息确实来自 A 且未被篡改（保密 + 数字签名）。忽略散列细节，A 发送时应进行的加密操作顺序是（ ）。<br/>
A. $E_{PK_A}(E_{SK_B}(M))$ &nbsp;&nbsp; B. $E_{PK_B}(E_{SK_A}(M))$ &nbsp;&nbsp; C. $E_{SK_A}(E_{PK_B}(M))$ &nbsp;&nbsp; D. $E_{SK_B}(E_{PK_A}(M))$<br/><br/>
（2）【判断四连（第 7 章考题原汁原味陷阱！）】<br/>
① 计算报文鉴别码（MAC）和计算密码散列函数（如 MD5）一样，都不需要使用密钥。（ ）<br/>
② Kerberos 是目前互联网上最著名的公钥密码密钥分配协议。（ ）<br/>
③ 数字证书由认证中心（CA）签发，主要用于证明某个实体的私钥的合法性。（ ）<br/>
④ SSL 和 TLS 协议位于网络层和运输层之间，用于保证网络层 IP 数据报的安全。（ ）""",
            r"""第（1）题用“先拿自己私钥签名（里层 $SK_A$），再拿对方公钥加密（外层 $PK_B$）”秒选；第（2）题四句话句句都是经典“偷换一词”判断题，逐一对照真相表秒杀！""",
            [
                r"""<strong>（1）选 B（$E_{PK_B}(E_{SK_A}(M))$）</strong>：内层先用 A 的私钥 $SK_A$ 签名（防抵赖、保完整），外层再用 B 的公钥 $PK_B$ 加密（保机密）；B 收到后先用自己私钥 $SK_B$ 脱掉外层，再用 A 的公钥 $PK_A$ 验签还原 $M$！""",
                r"""<strong>（2）四道判断全解析</strong>：<br/>
• ① <strong>错误（×）</strong>：<strong>密码散列函数不需要密钥，但报文鉴别码（MAC）的计算必须使用密钥！</strong><br/>
• ② <strong>错误（×）</strong>：Kerberos 是最著名的<strong>对称密钥</strong>分配协议，不是公钥分配协议！<br/>
• ③ <strong>错误（×）</strong>：私钥绝不对外公开！数字证书是用来证明实体<strong>公钥</strong>的合法性的！<br/>
• ④ <strong>错误（×）</strong>：SSL 和 TLS 位于<strong>应用层和运输层之间</strong>（位于网络层的是 IPsec）！""",
            ],
            r"""考场彩蛋：如果再追问两句——“实体鉴别中用来对抗重放攻击的是一次性随机数称为什么？”答<strong>不重数（Nonce）</strong>！“关闭 TLS 连接前发送关闭记录是为了防止什么攻击？”答<strong>截断攻击</strong>！""",
            tag="第7章满分排雷母题",
        ),
        warn(
            "第 7 章判断题 6 大必背红线（每条都是真题原句！）",
            [
                r"""<strong>红线 1</strong>：<strong>Kerberos</strong> 是<strong>对称密钥</strong>分配协议（不是公钥！）。""",
                r"""<strong>红线 2</strong>：<strong>数字证书</strong>证明的是<strong>公钥</strong>（不是私钥！）；通过<strong>证书链</strong>验证，<strong>根 CA 公钥公开</strong>；<strong>SM9 不需证书</strong>！""",
                r"""<strong>红线 3</strong>：<strong>SSL / TLS</strong> 位于<strong>应用层和运输层之间</strong>（不是运输层和网络层之间！），关闭前发关闭记录防<strong>截断攻击</strong>！""",
                r"""<strong>红线 4</strong>：<strong>散列函数不要密钥，MAC 需要密钥</strong>；MD5 输出 <strong>128 位</strong>，SHA-1 更安全但更慢！""",
                r"""<strong>红线 5</strong>：<strong>不重数（Nonce）</strong>专门对抗<strong>重放攻击</strong>！""",
                r"""<strong>红线 6</strong>：<strong>实体鉴别</strong>一次连接只需验证一次；<strong>报文鉴别</strong>必须对每一个报文鉴别！""",
            ],
        ),
        tip(
            "湖科大终极记忆口诀",
            r"""<strong>“保密收公（PK_B）签发私（SK_A），先签后密反序拆；散列无钥 MAC 有钥，MD5 百二八位长；不重数（Nonce）防重放，Kerberos 对称分，CA 证书证公钥，TLS 夹在应运间，关前发记防截断！”</strong>""",
        ),
    ),
]
