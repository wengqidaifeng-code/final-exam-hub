# -*- coding: utf-8 -*-
"""
模拟电子技术（电信科）第 1–2 章零基础名师精讲（8 讲：ae-ch0-s1..s4, ae-ch1-s1..s4）
融合童诗白/华成英《模拟电子技术基础》第五版 + B 站姬清影全程班与习题全解脉络。
"""

from __future__ import annotations

from .builder import (
    callout,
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

AE_CH0_SECTIONS = [
    section(
        "ae-ch0-s1",
        "1.1 半导体物理直觉、掺杂与 PN 结单向导电性",
        "核心必考",
        intuition(
            "零基础直觉：为什么电子世界要用“半导体”，而不是直接用铜线或塑料？",
            [
                p(
                    r"如果你只学过高中物理，可能会觉得“导体能通电、绝缘体不通电”就够了。但请想一想：铜线永远导通，塑料永远绝缘，它们都<strong>无法被控制</strong>！现代芯片、放大器、手机处理器之所以能处理电信号，核心在于我们需要一种<strong>“既能通电又能断电、还能通过微小电压精细控制电流大小”</strong>的材料——这就是<strong>半导体</strong>（最常用的是硅 $\text{Si}$ 和锗 $\text{Ge}$）。"
                ),
                p(
                    r"姬清影老师讲第一章最核心的一句大白话：<strong>“纯硅太老实，导电能力太弱；往里掺一点点杂质，立刻变成 N 型或 P 型；把 P 和 N 贴在一起，中间自然长出一道单向阀门——PN 结！”</strong> 整本模电书的二极管、三极管、场效应管，全都是 PN 结的排列组合。"
                ),
            ],
        ),
        principle(
            "一、本征半导体与杂质半导体（自由电子 vs 空穴）",
            [
                p(
                    r"<strong>1. 本征半导体（纯净硅晶体）：</strong>硅是 4 价元素，最外层有 4 个价电子，与相邻 4 个硅原子手拉手形成极稳定的<strong>共价键</strong>。绝对零度时没有自由电子，完全不导电。但在室温下，热运动会让极少数价电子挣脱共价键变成<strong>自由电子</strong>，同时在原位置留下一个带正电的空位——称为<strong>空穴</strong>。这种现象叫<strong>本征激发</strong>，自由电子和空穴总是<strong>成对产生</strong>（$n_i = p_i$），浓度极低且对温度极其敏感。"
                ),
                p(
                    r"<strong>2. 掺杂改性（N 型与 P 型半导体）：</strong>为了大幅提高导电性且摆脱温度控制，工程师在纯硅中掺入百万分之一的杂质元素："
                ),
                table(
                    ["类型", "掺入杂质（价数）", "多数载流子（多子）", "少数载流子（少子）", "不可移动的离子", "记忆口诀"],
                    [
                        [
                            r"<strong>N 型半导体</strong>",
                            r"5 价（磷 $\text{P}$、砷 $\text{As}$）",
                            r"<strong>自由电子</strong>（由掺杂浓度决定，几乎不受温度影响）",
                            r"空穴（由本征激发产生，随温度急剧上升）",
                            r"带正电的<strong>施主离子</strong>",
                            r"5 价多 1 个电子 → Negative（N）",
                        ],
                        [
                            r"<strong>P 型半导体</strong>",
                            r"3 价（硼 $\text{B}$、铟 $\text{In}$）",
                            r"<strong>空穴</strong>（由掺杂浓度决定，几乎不受温度影响）",
                            r"自由电子（由本征激发产生，随温度急剧上升）",
                            r"带负电的<strong>受主离子</strong>",
                            r"3 价少 1 个电子留空穴 → Positive（P）",
                        ],
                    ],
                ),
                p(
                    r"<strong>3. PN 结的形成（扩散 vs 漂移的动态平衡）：</strong>把一块 P 型半导体和一块 N 型半导体在原子级别无缝结合在一起时，交界面两侧浓度悬殊：P 区空穴极多、N 区自由电子极多。于是双方多子因浓度差向对方<strong>扩散</strong>——N 区边界失去电子留下<strong>正施主离子</strong>，P 区边界失去空穴（被电子填平）留下<strong>负受主离子</strong>。这层失去可动载流子、只剩正负固定离子的区域叫做<strong>空间电荷区（耗尽层 / 势垒区）</strong>，内部建立起<strong>由 N 区指向 P 区的内电场 $E_{\text{内}}$</strong>！"
                ),
            ],
        ),
        diagram(
            "PN 结平衡状态与外加偏置电压物理机制图解",
            r"""
   P 型区（多子：空穴 +）    |  空间电荷区（耗尽层） |    N 型区（多子：电子 -）
   +  +  +  +  +  +         |   (-) (-) | (+) (+)   |         -  -  -  -  -  -
   扩散方向：空穴 ──────►    |  ◄── 内电场 E_内 ──   |    ◄────── 扩散方向：电子
                             |  (阻碍多子扩散，帮少子漂移)

  【正向偏置：P 接正、N 接负】外电场 E_外 (P→N) 与 E_内 反向 → 削弱内电场 → 耗尽层变窄 → 多子大举扩散 → 导通！
  【反向偏置：P 接负、N 接正】外电场 E_外 (N→P) 与 E_内 同向 → 增强内电场 → 耗尽层变宽 → 仅极小少子漂移 → 截止！
""",
            r"记住本质：<strong>扩散运动</strong>由多子浓度差驱动，<strong>漂移运动</strong>由电场驱动；平衡时 $I_{\text{扩散}} = I_{\text{漂移}}$，净电流为 $0$。",
        ),
        formula(
            "PN 结伏安特性方程、击穿机理与结电容",
            [
                p(
                    r"$$i = I_S \left( e^{\frac{u}{U_T}} - 1 \right)$$"
                ),
                ul(
                    [
                        r"$I_S$：<strong>反向饱和电流</strong>（由少子漂移形成，硅管约 $\text{nA}$ 级、锗管约 $\mu\text{A}$ 级，温度每升高 $10^\circ\text{C}$ 约增大一倍）。",
                        r"$U_T = \frac{kT}{q}$：<strong>温度的电压当量</strong>，常温（$T=300\text{K}$）下必背常数 <strong>$U_T \approx 26\text{mV}$</strong>。",
                        r"<strong>正向导通</strong>（$u \gg U_T$）：$e^{u/U_T} \gg 1$，电流呈指数飙升；<strong>反向截止</strong>（$u \lt 0$ 且 $|u| \gg U_T$）：$e^{u/U_T}\to 0$，电流恒为微小定值 $-I_S$。",
                    ]
                ),
                table(
                    ["关键扩展特性", "类型 / 机制", "核心特征与温度影响"],
                    [
                        [
                            r"反向击穿（电击穿可逆，热击穿烧毁）",
                            r"<strong>齐纳击穿</strong>（高掺杂、耗尽层窄、$|U_{BR}|\lt 4\text{V}$）",
                            r"强电场直接拉断共价键；<strong>负温度系数</strong>（温度升高，击穿电压下降）",
                        ],
                        [
                            r"反向击穿（限流则可逆）",
                            r"<strong>雪崩击穿</strong>（低掺杂、耗尽层宽、$|U_{BR}|\gt 7\text{V}$）",
                            r"少子高速碰撞电离链式倍增；<strong>正温度系数</strong>（温度升高，击穿电压升高）",
                        ],
                        [
                            r"结电容 $C_j = C_b + C_d$",
                            r"<strong>势垒电容 $C_b$</strong>（反偏主导） vs <strong>扩散电容 $C_d$</strong>（正偏主导）",
                            r"高频信号下结电容相当于交流旁路，限制半导体器件的最高工作频率",
                        ],
                    ],
                ),
            ],
        ),
        derivation(
            "温度升高对 PN 结伏安特性的双向影响推演（高频选择/填空）",
            [
                r"<strong>正向特性向左移：</strong>温度每升高 $1^\circ\text{C}$，导通压降 $u$ 约下降 $2\sim 2.5\text{mV}$（在相同正向电压下，热激发加剧导致正向电流变大，故曲线左移）。",
                r"<strong>反向特性向下移：</strong>反向电流 $-I_S$ 全靠本征激发产生的少子漂移；温度每升高 $10^\circ\text{C}$，$I_S$ 约翻一倍，反向漏电流急剧增大，曲线大幅下移。",
                r"<strong>$6\text{V}$ 稳压管的神奇零温漂：</strong>击穿电压在 $4\sim 7\text{V}$ 之间时，齐纳击穿（负温漂）与雪崩击穿（正温漂）同时发生且相互抵消，因此在 <strong>$6\text{V}$ 左右温度系数最接近零</strong>！",
            ],
        ),
        example(
            "经典概念综合题（第 1 章自测题二 / 习题 1.1 变式）",
            r"（1）在本征硅中掺入少量五价元素磷，形成的是______型半导体，其多数载流子是______，该半导体整体对外呈______（填“正电 / 负电 / 电中性”）。<br>（2）当 PN 结外加正向电压时，内电场将______（增强/削弱），空间电荷区宽度将______（变宽/变窄），此时主要靠______（多子扩散 / 少子漂移）导电。<br>（3）当环境温度升高时，二极管的正向导通压降将______，反向饱和电流 $I_S$ 将______。",
            r"不要死记硬背“正偏变宽还是变窄”！回到物理图像：正偏是帮多子过桥、把阻挡层（耗尽层）压扁；杂质原子本身是电中性的，所以掺杂后的半导体永远电中性。",
            [
                r"第（1）问：硅是 4 价，磷是 5 价，多出 1 个容易自由移动的电子，故为 <strong>N 型半导体</strong>，多子是<strong>自由电子</strong>；因为每个硅原子和磷原子本身质子数等于电子数，自由电子挣脱后留下的正施主离子与自由电子电量精确抵消，所以整体永远呈<strong>电中性</strong>！",
                r"第（2）问：正向电压即 P 接正、N 接负，外电场方向由 P 指向 N，与原本由 N 指向 P 的内电场方向相反，因此<strong>内电场削弱</strong>；阻挡作用减弱后，<strong>空间电荷区变窄</strong>，大量<strong>多子越过结区形成扩散电流</strong>。",
                r"第（3）问：温度升高使本征激发剧烈加强，相同电流下所需正向压降<strong>减小</strong>（正向曲线左移），而完全由少子决定的反向饱和电流 $I_S$ <strong>显著增大</strong>（反向曲线下移）。",
            ],
            r"若题目改成“掺入三价元素硼”，则形成 P 型半导体，多子为空穴，整体依然呈电中性；若题目问“PN 结反偏时哪种电容起主导作用”，答<strong>势垒电容 $C_b$</strong>（正偏则由扩散电容 $C_d$ 主导）。",
            tag="自测原题",
        ),
        warn(
            "姬老师高频避坑清单",
            [
                r"<strong>头号大坑——误以为 N 型带负电、P 型带正电：</strong>错！N 型和 P 型半导体对外<strong>全部呈电中性</strong>，“N/P”指的是多数载流子的电性，不是块体净电荷。",
                r"<strong>把“耗尽层变窄”记成“变宽”：</strong>记住空间电荷区是“拦路虎（阻挡层）”，正向导通时拦路虎变薄（变窄），反向截止时拦路虎变厚（变宽）。",
                r"<strong>少子浓度与掺杂浓度的关系：</strong>常温下 $n_0 p_0 = n_i^2$，多子由掺杂决定，少子由<strong>温度</strong>主导（甚至掺杂越浓，复合越强，少子浓度反而越低）。",
            ],
        ),
        tip(
            "姬清影速记口诀",
            r"<strong>“五 N 三 P 皆中性，正偏窄扩散、反偏宽漂移；正向左移 $2\text{mV}$，反向十度翻一倍；齐纳低负、雪崩高正、六伏最稳。”</strong>",
        ),
    ),
    section(
        "ae-ch0-s2",
        "1.2 二极管等效模型、限幅/钳位波形与稳压管电路",
        "高频必考大题",
        intuition(
            "零基础直觉：二极管曲线是指数弯线，做题难道要解超越方程吗？",
            [
                p(
                    r"PN 结方程 $i = I_S(e^{u/U_T}-1)$ 是非线性指数方程，手工解电路根本算不动。工程和考试的智慧在于<strong>“抓大放小、分段线性化”</strong>：把弯曲的指数曲线折成两段直线——导通时像一节固定小电池（硅管 $0.7\text{V}$），截止时像一把剪断的开关！"
                ),
                p(
                    r"这一节几乎是每份模电期末卷的送分题或第一道画图题。姬清影老师把所有二极管电路分析浓缩成一句万能铁律：<strong>“不管图里画了几个二极管、几个直流源，第一步永远先把所有二极管从电路里拿掉（断开），算出每个二极管阳极电位 $V_+$ 和阴极电位 $V_-$，再判导通！”</strong>"
                ),
            ],
        ),
        principle(
            "一、二极管四大等效模型对比与适用场景",
            [
                table(
                    ["模型名称", "导通条件", "导通等效电路", "截止等效电路", "考试适用场景"],
                    [
                        [
                            r"<strong>理想模型</strong>",
                            r"$u_D \gt 0$",
                            r"理想导线（$u_D = 0\text{V}$）",
                            r"完全开路（$i_D = 0$）",
                            r"电源电压远大于 $0.7\text{V}$（如 $10\text{V}\sim 220\text{V}$）或题干明确写“理想二极管”",
                        ],
                        [
                            r"<strong>恒压降模型（最常用）</strong>",
                            r"$u_D \ge U_{\text{on}}$（硅 $0.7\text{V}$，锗 $0.2\text{V}$）",
                            r"恒压源 $U_{\text{on}}$（硅 $0.7\text{V}$、锗 $0.2\text{V}$）",
                            r"完全开路（$i_D = 0$）",
                            r"绝大多数直流/限幅电路默认首选，既准确又好算",
                        ],
                        [
                            r"<strong>折线模型</strong>",
                            r"$u_D \ge U_{\text{on}}$（死区约 $0.5\text{V}$）",
                            r"恒压源 $U_{\text{on}}$ 串联体电阻 $r_D$",
                            r"完全开路",
                            r"题目明确给出二极管正向导通内阻 $r_D$ 时",
                        ],
                        [
                            r"<strong>微变（小信号）等效模型</strong>",
                            r"先处于直流正偏静态工作点 $I_{DQ}$",
                            r"动态电阻 $r_d \approx \frac{U_T}{I_{DQ}} = \frac{26\text{mV}}{I_{DQ}}$",
                            r"—（仅用于交流小信号叠加）",
                            r"直流偏置叠加上微弱正弦小信号 $v_i$ 求交流分量时",
                        ],
                    ],
                ),
            ],
        ),
        derivation(
            "微变等效电阻 $r_d$ 推导 & 多二极管/限幅电路通用破题四步法",
            [
                r"<strong>微变电阻公式推导：</strong>对正向导通方程 $i_D \approx I_S e^{u_D / U_T}$ 两边对 $u_D$ 求导，得小信号电导 $g_d = \left.\frac{\mathrm{d}i_D}{\mathrm{d}u_D}\right|_Q = \frac{I_S}{U_T} e^{U_{DQ}/U_T} = \frac{I_{DQ}}{U_T}$。取倒数立即得到动态电阻：$$r_d = \frac{1}{g_d} = \frac{U_T}{I_{DQ}} \approx \frac{26\text{mV}}{I_{DQ}}$$（例如 $I_{DQ}=2\text{mA}$ 时，$r_d = \frac{26\text{mV}}{2\text{mA}} = 13\,\Omega$）。",
                r"<strong>多二极管“先断后判”优先导通法则：</strong>当多只二极管并联或共阴/共阳极接在同一节点时：① 先把所有二极管全部断开；② 计算每只二极管两端开路压差 $U_{D} = V_+ - V_-$；③ <strong>正向压差最大且超过 $U_{\text{on}}$ 的那一只优先导通</strong>；④ 把该导通二极管换回导线或 $0.7\text{V}$ 恒压源，重新计算节点电位，<strong>回代检查其余二极管此时是正偏还是被钳死反偏截止</strong>！",
                r"<strong>交流 + 直流限幅电路画波形三步法：</strong>① 断开二极管，分别写出阳极 $V_+$ 和阴极 $V_-$ 关于瞬时输入 $v_i(t)$ 的表达式；② 令临界导通条件 $V_+ - V_- = U_{\text{on}}$（理想模型为 $0$），解出<strong>临界转折电压 $v_{i0}$</strong>；③ 按 $v_i \gt v_{i0}$ 与 $v_i \le v_{i0}$ 分成两个区间写出 $v_o$ 解析式，先画淡线 $v_i(t)$ 和水平参考线 $y=v_{i0}$，再加粗描出 $v_o(t)$！",
                r"<strong>稳压二极管核心机制：</strong>普通二极管怕击穿，<strong>稳压管故意工作在反向击穿区</strong>（因为击穿曲线几乎垂直，电流大幅变化时两端电压稳定在 $U_Z$）。必须串联<strong>限流电阻 $R$</strong>，并保证无论电源与负载怎么波动，稳压管电流始终满足 <strong>$I_{Z\min} \le I_Z \le I_{Z\max}$</strong>（$I_Z \lt I_{Z\min}$ 会退出稳压区；$I_Z \gt I_{Z\max}$ 会烧毁）。",
            ],
        ),
        diagram(
            "正弦限幅电路（例题 1）与双向限幅工作原理示意",
            r"""
            R
  v_i ───[═════]───┬───► v_o
                   │
                   ▼  D (理想二极管，阳极在上、阴极在下)
                 ──┴──
                   │
                 ( + ) 5V 直流基准源
                 ( - )
                   │
                  ─┴─ GND

  v_i(t) = 12 sin(ωt)         临界点：v_i = 5V
  12V ──    ╭─╮             当 v_i > 5V：D 正偏导通(短路)，v_o 被钳位到 5V！
   5V ── ──╱───╲──────────► (上限幅：削掉高于 5V 的波顶)
   0V ── ─╱─────╲─────────► 当 v_i ≤ 5V：D 反偏截止(开路)，R 无电流，v_o = v_i 原样输出！
 -12V ──         ╰─╯
""",
            r"注意把二极管反过来（阴极接 $v_i$、阳极接 $5\text{V}$）或把 $v_o$ 换接在二极管两端，都会改变是上限幅还是下限幅——<strong>永远不要背结论，永远现场断开算 $V_+$ 和 $V_-$！</strong>",
        ),
        example(
            "例题 1：二极管直流 + 交流叠加限幅波形分析（蓝圈真题 ae-r17-1 同类）",
            r"电路结构：输入正弦电压 $v_i = 12\sin\omega t\text{ (V)}$ 经串联二极管 $D$（理想模型，阳极接 $v_i$，阴极接输出端 $v_o$）连到输出端 $v_o$；输出端 $v_o$ 再经电阻 $R$ 接到 $+5\text{V}$ 直流电源正极（电源负极接地）。求：<br>（1）二极管 $D$ 导通与截止的临界条件及各自区间内的 $v_o$ 表达式；<br>（2）描述并画出 $v_o(t)$ 的波形特征；<br>（3）若改用硅管恒压降模型（$U_{\text{on}}=0.7\text{V}$），临界点和导通输出如何变化？",
            r"姬清影铁律：先断开二极管 $D$！左边阳极直接连输入源 $V_+=v_i$；右边阴极经电阻 $R$ 连 $+5\text{V}$ 且开路无电流，故阴极电位 $V_- = 5\text{V}$！立刻比较 $V_+$ 与 $V_-$。",
            [
                r"<strong>步骤 1（断开求两端电位）：</strong>假设 $D$ 断开，电阻 $R$ 中无电流（$I_R=0$），因此阴极电位 $V_- = 5\text{V}$，阳极电位 $V_+ = v_i$。",
                r"<strong>步骤 2（找临界点划分区间）：</strong>理想模型导通条件为 $V_+ \gt V_-$，即 $v_i \gt 5\text{V}$；截止条件为 $v_i \le 5\text{V}$。",
                r"<strong>步骤 3（分段求输出）：</strong><br>• 当 $v_i \gt 5\text{V}$ 时，$D$ 导通视为导线，故 $v_o = v_i = 12\sin\omega t\text{ (V)}$；<br>• 当 $v_i \le 5\text{V}$ 时，$D$ 截止视为开路，$R$ 无电流压降，故 $v_o = 5\text{V}$。",
                r"<strong>步骤 4（画波形与标关键点）：</strong>先画正弦波 $12\sin\omega t$，在 $y=5\text{V}$ 处画水平参考线。高于 $5\text{V}$ 的顶部正弦弧完整保留（峰值 $12\text{V}$），低于 $5\text{V}$ 的一切部分（包括 $0\sim 5\text{V}$ 的正半周底段及整个负半周）全部被拉平在 $5\text{V}$ 水平线上！临界相角 $\theta_0 = \arcsin(5/12) \approx 24.6^\circ$（以及 $180^\circ - 24.6^\circ = 155.4^\circ$）。",
                r"<strong>步骤 5（硅管恒压降模型变式）：</strong>导通条件变为 $V_+ - V_- \ge 0.7\text{V} \Rightarrow v_i \ge 5.7\text{V}$；此时 $v_o = v_i - 0.7\text{V}$（峰值降为 $12-0.7=11.3\text{V}$）；当 $v_i \lt 5.7\text{V}$ 时截止，$v_o = 5\text{V}$。",
            ],
            r"核验连续性：在临界点 $v_i=5.7\text{V}$ 处，导通侧 $v_o=5.7-0.7=5\text{V}$，截止侧 $v_o=5\text{V}$，波形在转折点连续无跳变，说明计算完全正确！",
            tag="期末高频大题",
        ),
        example(
            "例题 2：两只硅二极管共阳极 / 稳压管串并联电路状态判定",
            r"（1）两只硅二极管 $D_1, D_2$（$U_{\text{on}}=0.7\text{V}$）阳极相连于输出端 $Y$，经 $R=2\text{k}\Omega$ 上拉至 $+10\text{V}$；$D_1$ 阴极接 $V_A=3\text{V}$，$D_2$ 阴极接 $V_B=0\text{V}$。求 $Y$ 点电位 $U_Y$。<br>（2）两只稳压管 $D_{Z1}(U_{Z1}=6\text{V})$ 与 $D_{Z2}(U_{Z2}=8\text{V})$ 正向压降均为 $0.7\text{V}$，若将两者<strong>反向串联</strong>（阴极接阴极，或阳极接阳极）并串联限流电阻接在 $20\text{V}$ 直流电源上，求总稳定电压 $U_o$。",
            r"第（1）问用“断开比压差，最大者先导通，再回代检验”；第（2）问稳压管反向串联时，一定是一只反向击穿稳压、另一只正向导通！",
            [
                r"<strong>第（1）问：</strong>断开 $D_1, D_2$，则 $V_Y = 10\text{V}$。$D_1$ 正向压差 $= 10-3 = 7\text{V}$，$D_2$ 正向压差 $= 10-0 = 10\text{V}$。<strong>$D_2$ 压差更大，优先导通！</strong>",
                r"将 $D_2$ 换为 $0.7\text{V}$ 恒压源，立刻把节点 $Y$ 钳死在 $U_Y = 0 + 0.7 = 0.7\text{V}$。",
                r"回代校验 $D_1$：此时 $D_1$ 阳极 $0.7\text{V}$、阴极 $3\text{V}$，压差 $-2.3\text{V} \lt 0$，<strong>$D_1$ 被可靠反偏截止</strong>！故最终 $U_Y = 0.7\text{V}$（这就是数字电路里的二极管“与门”！）。",
                r"<strong>第（2）问：</strong>反向串联接在 $20\text{V}$ 上有两种接法：<br>• 若 $D_{Z1}$ 反偏击穿、$D_{Z2}$ 正偏导通：$U_o = U_{Z1} + U_{D2} = 6 + 0.7 = 6.7\text{V}$；<br>• 若 $D_{Z2}$ 反偏击穿、$D_{Z1}$ 正偏导通：$U_o = U_{Z2} + U_{D1} = 8 + 0.7 = 8.7\text{V}$。",
            ],
            r"如果两只稳压管<strong>同向并联</strong>（反偏接入电源），哪一只先击穿？<strong>击穿电压小的那只 $6\text{V}$ 先击穿</strong>，直接把总电压钳死在 $6\text{V}$，$8\text{V}$ 那只根本达不到击穿电压而截止，故并联输出为 $6\text{V}$！如果同向串联（都反偏击穿），总电压为 $6+8=14\text{V}$。",
            tag="经典多管判别",
        ),
        warn(
            "细节与易错避坑清单",
            [
                r"<strong>绝对不要凭直觉猜“正半周导通、负半周截止”：</strong>只要电路里存在非零直流基准源（如 $5\text{V}$），正半周里 $0\sim 5\text{V}$ 这段二极管状态往往和负半周一样！",
                r"<strong>画波形图三要素（缺一扣步骤分）：</strong>必须与输入波形 $v_i(t)$ 上下时间轴对齐；必须标出峰值、钳位电平值；必须标出坐标轴名称与单位。",
                r"<strong>稳压管正向接入＝普通硅二极管：</strong>若考题故意把稳压管正向画进电路，它两端压降是 $0.7\text{V}$，绝不是 $U_Z$！",
            ],
        ),
        tip(
            "姬清影速记口诀",
            r"<strong>“多管先断比压差，最大先通钳电位，回代复查防误判；稳压并联取最小，正向接入零点七！”</strong>",
        ),
    ),
    section(
        "ae-ch0-s3",
        "1.3 晶体三极管（BJT）电流放大原理与三态判别闭环",
        "核心必考大题",
        intuition(
            "零基础直觉：三极管到底是怎么用微小电流控制巨大电流的？",
            [
                p(
                    r"二极管只是个单向阀门，而<strong>双极型晶体三极管（BJT）</strong>是一个<strong>“以小控大的精密水龙头”</strong>！想象大坝里有一条很粗的水管（集电极 $C$ 到发射极 $E$，主电流 $I_C$），水龙头上有一个极轻巧的拧手（基极 $B$，控制电流 $I_B$）：你只要用 $1$ 份力气往基极送入 $I_B$，就能让集电极流出 $\beta$ 份（比如 $100$ 倍）的大水流 $I_C = \beta I_B$！"
                ),
                p(
                    r"但注意一个关键物理真相：<strong>三极管本身并不“创造”能量！</strong>它只是用微弱的输入信号 $i_b$，去控制直流电源 $V_{CC}$ 吐出成比例放大了的能量 $i_c = \beta i_b$。如果把直流电源 $V_{CC}$ 拔掉，三极管连一点点放大能力都没有。"
                ),
            ],
        ),
        principle(
            "一、内部结构条件与三个工作区的物理本质",
            [
                p(
                    r"BJT 是背靠背做在一块硅片上的两个 PN 结（NPN 或 PNP），但绝不是两只二极管焊在一起，它必须满足严格的工艺条件：<strong>发射区高掺杂</strong>（提供源源不断的载流子）、<strong>基区极薄且低掺杂</strong>（让载流子几乎来不及复合就冲过去）、<strong>集电区面积很大</strong>（高效收集载流子）。"
                ),
                diagram(
                    "NPN 三极管结构、电流分配与电位排序图解",
                    r"""
             集电极 C (收集电子)  ◄── I_C = β·I_B (大水流，约占 99%)
               │
        ┌──────┴──────┐
        │   N (集电区) │  集电结（反偏：U_C > U_B）──► 强电场把扩散来的电子猛吸走！
  基极 B ├─────────────┤
  I_B ─►│ P (极薄基区) │  仅约 1% 电子在此与空穴复合形成 I_B
        ├─────────────┤  发射结（正偏：U_B > U_E）──► 大量电子从发射区涌入基区！
        │  N+ (发射区) │
        └──────┬──────┘
               │
             发射极 E (发射电子)  ──► I_E = I_B + I_C = (1+β)·I_B
""",
                    r"电流节点定律永远成立：<strong>$I_E = I_B + I_C$</strong>（不分工作区！），而 <strong>$I_C = \beta I_B$ 仅在放大区成立</strong>！",
                ),
                table(
                    ["工作区", "发射结偏置", "集电结偏置", "NPN 电位排序", "PNP 电位排序", "电流/电压核心关系"],
                    [
                        [
                            r"<strong>放大区</strong>",
                            r"正偏",
                            r"反偏",
                            r"$U_C \gt U_B \gt U_E$",
                            r"$U_E \gt U_B \gt U_C$",
                            r"$I_C = \beta I_B$，$U_{BE}\approx 0.7\text{V}$，$U_{CE} \gt U_{CES}$",
                        ],
                        [
                            r"<strong>饱和区</strong>",
                            r"正偏",
                            r"正偏",
                            r"$U_B \gt U_E$ 且 $U_B \gt U_C$",
                            r"$U_B \lt U_E$ 且 $U_B \lt U_C$",
                            r"$I_C \lt \beta I_B$（失去控制！），$U_{CE} = U_{CES} \approx 0.3\text{V}$（或按题取 $0.7\text{V}$）",
                        ],
                        [
                            r"<strong>截止区</strong>",
                            r"反偏 / 零偏",
                            r"反偏",
                            r"$U_B \le U_E$ 且 $U_B \lt U_C$",
                            r"$U_B \ge U_E$ 且 $U_B \gt U_C$",
                            r"$I_B \approx 0,\; I_C \approx 0$，相当于 C-E 断开",
                        ],
                    ],
                ),
            ],
        ),
        formula(
            "输出特性曲线三区特征与三极电位反推铁律",
            [
                ul(
                    [
                        r"<strong>电流放大系数：</strong>直流 $\bar{\beta} = \frac{I_C}{I_B}$，交流 $\beta = \frac{\Delta i_C}{\Delta i_B}$（工程近似 $\bar{\beta} \approx \beta$）；穿透电流 $I_{CEO} = (1+\beta)I_{CBO}$（温度升高时剧增，是零点漂移的元凶）。",
                        r"<strong>由三个电极对地电位反推管型/材料/电极（必考填空/选择）：</strong><br>① <strong>找差值为 $0.7\text{V}$ 或 $0.2\text{V}$ 的一对电极</strong>：这必是处于正偏的<strong>发射结（B 与 E）</strong>，差 $0.7\text{V}$ 为硅管，差 $0.2\text{V}$ 为锗管！<br>② 剩下那个离它们最远的电极，必是<strong>集电极 C</strong>！<br>③ 看 C 电位在最高还是最低：<strong>C 电位最高（$U_C \gt U_B \gt U_E$）必为 NPN 管</strong>（中间的是 B，最低的是 E）；<strong>C 电位最低（$U_E \gt U_B \gt U_C$）必为 PNP 管</strong>（中间的是 B，最高的是 E）！",
                    ]
                ),
            ],
        ),
        derivation(
            "姬清影“三极管三态判定与临界饱和”标准闭环推导法",
            [
                r"<strong>第 1 步（看发射结是否导通）：</strong>先看基极偏置电源是否能提供正偏电压（如硅 NPN 管需要 $V_{BB} \gt 0.7\text{V}$）。若发射结反偏或未达死区，直接判定<strong>截止</strong>，$I_B = I_C = 0$，$U_{CE} = V_{CC}$。",
                r"<strong>第 2 步（假设放大，算 $I_B, I_C$）：</strong>若发射结能正偏，<strong>先假设管子处于放大区</strong>，由基极回路列出 $I_B = \frac{V_{BB}-U_{BE}}{R_b}$，再按 $I_C = \beta I_B$ 算出假想集电极电流。",
                r"<strong>第 3 步（必须校核 $U_{CE}$！）：</strong>代入集电极回路算 $U_{CE} = V_{CC} - I_C R_c$：<br>• 若算得 <strong>$U_{CE} \gt U_{CES}$</strong>（集电结确实反偏）→ <strong>放大假设成立</strong>！<br>• 若算得 <strong>$U_{CE} \le U_{CES}$</strong>（甚至算出负数！）→ 物理上不可能，说明外电路最大供不了那么大电流，<strong>放大假设失效，管子必已饱和</strong>！此时改用 $U_{CE} = U_{CES}$、$I_{CS} = \frac{V_{CC}-U_{CES}}{R_c}$。",
                r"<strong>第 4 步（临界饱和参数反推）：</strong>当题目问“求刚好进入临界饱和的 $R_b$ 或 $u_i$”时，临界点是放大与饱和的交界线，<strong>$I_C = \beta I_B$ 与 $U_{CE} = U_{CES}$ 两条方程同时成立！</strong>直接倒推：$U_{CE}=U_{CES} \Rightarrow I_{CS} = \frac{V_{CC}-U_{CES}}{R_c} \Rightarrow I_{BS} = \frac{I_{CS}}{\beta} \Rightarrow R_{b\text{临}} = \frac{V_{BB}-U_{BE}}{I_{BS}}$。",
            ],
        ),
        example(
            "例题 1：三极管工作状态与临界饱和电阻计算（第 1 章蓝圈自测题五 ae-hb-1）",
            r"NPN 硅三极管电路：基极经 $R_b$ 接直流源 $V_{BB}=2\text{V}$，发射极接地，集电极经 $R_c=5\text{k}\Omega$ 接 $V_{CC}=15\text{V}$。已知 $\beta=100$，$U_{BE}=0.7\text{V}$，临界饱和条件取 $U_{CES}=U_{BE}=0.7\text{V}$。<br>（1）当 $R_b=50\text{k}\Omega$ 时，判别管子状态并求输出电压 $U_o = U_{CE}$；<br>（2）求使三极管刚好进入临界饱和时的基极电阻 $R_b$。",
            r"严格执行“假设放大 → 算 $I_B, I_C$ → 校核 $U_{CE}$”闭环；求临界饱和时抓住交界点双方程联立，从 $U_{CE}=U_{CES}$ 倒推！",
            [
                r"<strong>第（1）问：先假设放大区</strong><br>$$I_B = \frac{V_{BB}-U_{BE}}{R_b} = \frac{2 - 0.7}{50\text{k}\Omega} = 0.026\text{mA} = 26\,\mu\text{A}$$<br>$$I_C = \beta I_B = 100 \times 26\,\mu\text{A} = 2.6\text{mA}$$",
                r"<strong>校核 $U_{CE}$：</strong>$$U_{CE} = V_{CC} - I_C R_c = 15\text{V} - 2.6\text{mA} \times 5\text{k}\Omega = 15 - 13 = 2\text{V}$$因为 $U_{CE}=2\text{V} \gt U_{CES}=0.7\text{V}$，集电结确实反偏，<strong>放大假设成立</strong>！故 $U_o = U_{CE} = 2\text{V}$。",
                r"<strong>第（2）问：临界饱和点倒推（此时 $U_{CE}=U_{CES}=0.7\text{V}$ 且 $I_{CS}=\beta I_{BS}$ 同时成立）</strong><br>$$I_{CS} = \frac{V_{CC} - U_{CES}}{R_c} = \frac{15 - 0.7}{5\text{k}\Omega} = 2.86\text{mA}$$",
                r"求出临界饱和基极电流与对应 $R_b$：<br>$$I_{BS} = \frac{I_{CS}}{\beta} = \frac{2.86\text{mA}}{100} = 28.6\,\mu\text{A} = 0.0286\text{mA}$$<br>$$R_b = \frac{V_{BB} - U_{BE}}{I_{BS}} = \frac{2 - 0.7}{0.0286\text{mA}} \approx 45.45\text{k}\Omega$$",
            ],
            r"核验单调性：$R_b$ 从 $50\text{k}\Omega$ 减小到 $45.45\text{k}\Omega$，基极电流 $I_B$ 增大，$I_C$ 增大，$U_{CE}$ 从 $2\text{V}$ 降到 $0.7\text{V}$ 刚好饱和！若问“使管子可靠饱和，$R_b$ 应取多大”，答案是 $R_b \le 45.45\text{k}\Omega$。注意单位快捷心算：$\text{mA}\times\text{k}\Omega = \text{V}$，$\mu\text{A}\times\text{M}\Omega = \text{V}$！",
            tag="蓝圈必考原题",
        ),
        example(
            "例题 2：由三极电位反推管型、材料与电极（期末选择/填空必考）",
            r"测得某工作在放大区的三极管三个电极 ①、②、③ 对地电位分别为：$V_1 = -9\text{V}$，$V_2 = -6\text{V}$，$V_3 = -6.2\text{V}$。试判断该管的管型（NPN/PNP）、半导体材料（硅/锗）以及各脚对应的电极（B/C/E）。",
            r"先找电位差为 $0.7\text{V}$ 或 $0.2\text{V}$ 的一对脚（即 B、E），再看孤立脚（即 C）在最高还是最低！",
            [
                r"<strong>步骤 1（配对找发射结）：</strong>$|V_2 - V_3| = |-6 - (-6.2)| = 0.2\text{V}$，恰为锗管发射结正偏压降！所以 ②、③ 必是 B 和 E，材料为<strong>锗管</strong>。",
                r"<strong>步骤 2（找孤立脚 C）：</strong>剩下的 ① 脚（$-9\text{V}$）必为<strong>集电极 C</strong>。",
                r"<strong>步骤 3（排电位定管型与 B/E）：</strong>三个电位从大到小排序为：$-6\text{V} \gt -6.2\text{V} \gt -9\text{V}$，即 $V_2 \gt V_3 \gt V_1$。集电极 C 处于<strong>最低电位</strong>，满足 $U_E \gt U_B \gt U_C$，故为 <strong>PNP 型锗管</strong>！且最高电位 ② 是 <strong>E</strong>、中间电位 ③ 是 <strong>B</strong>、最低电位 ① 是 <strong>C</strong>。",
            ],
            r"反向核验 PNP 放大条件：发射结 $U_{EB}=V_2-V_3=+0.2\text{V}$（正偏），集电结 $U_{CB}=V_1-V_3=-2.8\text{V}$（反偏），100% 自洽！",
            tag="必考概念题",
        ),
        warn(
            "细节注意事项与高频避坑",
            [
                r"<strong>算完 $I_C=\beta I_B$ 不校验 $U_{CE}$ 是模电头号惨案：</strong>一旦进入饱和区，$I_C=\beta I_B$ 立刻作废！如果算出 $U_{CE}=-11\text{V}$ 还傻傻填答案 $-11\text{V}$，直接零分。",
                r"<strong>$U_{CES}$ 取 $0.7\text{V}$ 还是 $0.3\text{V}$？</strong>严格按题干括号说明取值！教材临界饱和常按集电结零偏取 $U_{CES}=U_{BE}=0.7\text{V}$，而深度饱和常取 $0.3\text{V}$ 或 $0.2\text{V}$。",
                r"<strong>温度升高对 BJT 的三大影响：</strong>$U_{BE}$ 减小、$I_{CBO}$ 翻倍增长、$\beta$ 增大——三者合力导致静态电流 $I_{CQ}$ 随温度急剧上升，这是第 2 章必须加射极电阻 $R_e$ 稳 $Q$ 点的根本原因。",
            ],
        ),
        tip(
            "姬清影速记口诀",
            r"<strong>“发正集反才放大，先假放大后验压；电位排好找零七（零二），高 C 是 N 低 C 是 P，基极永远夹中间！”</strong>",
        ),
    ),
    section(
        "ae-ch0-s4",
        "1.4 场效应管（MOSFET / JFET）符号、原理与恒流区判定",
        "必考画图与计算",
        intuition(
            "零基础直觉：有了三极管，为什么现代芯片（CPU/GPU）几乎全用 MOSFET？",
            [
                p(
                    r"三极管（BJT）是<strong>电流控制电流器件（CCCS）</strong>：为了控制 $I_C$，输入端基极必须不断“吃掉”电流 $I_B$，所以输入电阻不高、功耗也偏大。而<strong>场效应管（FET，尤其是 MOSFET）</strong>是<strong>电压控制电流器件（VCCS）</strong>！"
                ),
                p(
                    r"把 MOSFET 想象成一座由<strong>“静电引力”</strong>遥控的水闸：栅极（G）和半导体沟道之间夹着一层玻璃般的二氧化硅（$\text{SiO}_2$）绝缘层，<strong>直流输入电流几乎严格为零（$i_G \approx 0$），输入电阻高达 $10^9\sim 10^{15}\,\Omega$</strong>！你只需在栅极加一个电压，隔空用电场把沟道吸宽或夹窄，就能优雅地控制漏极电流 $i_D$。"
                ),
            ],
        ),
        principle(
            "一、MOSFET 四大家族 2×2 终极对照（图形符号 + 转移特性）",
            [
                p(
                    r"姬清影老师教你用两条铁律 10 秒记住所有 MOSFET 符号与曲线，绝不画反："
                ),
                ul(
                    [
                        r"<strong>铁律 1（虚线 vs 实线）：</strong><strong>增强型</strong>在 $u_{GS}=0$ 时体内原本没有导电沟道，必须外加超过开启电压 $U_{GS(th)}$ 的栅压才能“吸出”反型层沟道 → 符号画<strong>三段虚线</strong>；<strong>耗尽型</strong>制造时预先掺入了沟道，$u_{GS}=0$ 就能导电 → 符号画<strong>一条实线</strong>。",
                        r"<strong>铁律 2（箭头方向永远由 P 指向 N）：</strong><strong>N 沟道</strong>的衬底是 P 型，箭头由衬底指向沟道（<strong>向里指</strong>），工作在<strong>第一象限</strong>（$i_D \gt 0$）；<strong>P 沟道</strong>的衬底是 N 型，箭头由沟道指向衬底（<strong>向外指</strong>），按习惯工作在<strong>第三象限</strong>（$i_D \lt 0$）。",
                    ]
                ),
                table(
                    ["器件类型", "沟道画法", "衬底箭头", "阈值 / 夹断电压", "转移特性象限与形状", "恒流区（放大区）条件"],
                    [
                        [
                            r"<strong>N 沟道增强型 NMOS</strong>（最常考）",
                            r"三段虚线",
                            r"向里指（$\leftarrow$）",
                            r"$U_{GS(th)} \gt 0$",
                            r"第一象限，从 $(U_{GS(th)},0)$ 向右上抛物线",
                            r"$u_{GS} \gt U_{GS(th)}$ 且 $u_{DS} \ge u_{GS}-U_{GS(th)}$",
                        ],
                        [
                            r"<strong>P 沟道增强型 PMOS</strong>（画图高频）",
                            r"三段虚线",
                            r"向外指（$\rightarrow$）",
                            r"$U_{GS(th)} \lt 0$",
                            r"第三象限，从 $(U_{GS(th)},0)$ 向左下抛物线",
                            r"$u_{GS} \lt U_{GS(th)}$ 且 $u_{DS} \le u_{GS}-U_{GS(th)}$",
                        ],
                        [
                            r"<strong>N 沟道耗尽型</strong>",
                            r"一条实线",
                            r"向里指（$\leftarrow$）",
                            r"$U_{GS(off)} \lt 0$",
                            r"跨第一、二象限，过 $(0, I_{DSS})$",
                            r"$u_{GS} \gt U_{GS(off)}$ 且 $u_{DS} \ge u_{GS}-U_{GS(off)}$",
                        ],
                        [
                            r"<strong>P 沟道耗尽型</strong>",
                            r"一条实线",
                            r"向外指（$\rightarrow$）",
                            r"$U_{GS(off)} \gt 0$",
                            r"跨第三、四象限，过 $(0, -I_{DSS})$",
                            r"$u_{GS} \lt U_{GS(off)}$ 且 $u_{DS} \le u_{GS}-U_{GS(off)}$",
                        ],
                        [
                            r"<strong>结型 JFET（N 沟道）</strong>",
                            r"无绝缘间隙",
                            r"栅极箭头向里",
                            r"$U_{GS(off)} \lt 0$",
                            r"仅第二象限（$u_{GS}\le 0$，保证 PN 结反偏！）",
                            r"$U_{GS(off)} \lt u_{GS} \le 0$ 且 $u_{DS} \ge u_{GS}-U_{GS(off)}$",
                        ],
                    ],
                ),
            ],
        ),
        diagram(
            "P 沟道增强型 MOSFET 符号与转移特性曲线（蓝圈真题 ae-r17-4 标准答案图示）",
            r"""
        漏极 d                       i_D
          │                           ▲
        ┌─┘                           │
   栅极 │ ╷  (三段虚线=增强型)   u_GS  │
   g ───┤ │ ──► B (衬底箭头向外=P沟道) ├──────┬────────► u_GS
        │ ╵                          ╱│      0
        └─┐                      U_TP │
          │                        ╱  │  (第三象限开口向下抛物线)
        源极 s                    ╱   │  u_GS < U_TP < 0 时导通，i_D < 0
                                 ▼
""",
            r"注意：结型场效应管（JFET）利用的是<strong>PN 结反偏</strong>改变耗尽层宽度，因此 N 沟道 JFET 只能加负栅压 $u_{GS}\le 0$，否则 PN 结正偏烧毁！而耗尽型 MOSFET 有绝缘层，栅压可正可负。",
        ),
        formula(
            "恒流区转移方程与低频跨导 $g_m$ 推导",
            [
                p(
                    r"<strong>1. 增强型 NMOS 恒流区方程：</strong>$$i_D = I_{DO}\left(\frac{u_{GS}}{U_{GS(th)}} - 1\right)^2 = K_n\left(u_{GS} - U_{GS(th)}\right)^2 \quad (u_{GS} \gt U_{GS(th)})$$"
                ),
                p(
                    r"<strong>2. 耗尽型 / JFET 恒流区方程：</strong>$$i_D = I_{DSS}\left(1 - \frac{u_{GS}}{U_{GS(off)}}\right)^2$$"
                ),
                p(
                    r"<strong>3. 低频跨导 $g_m$（衡量“栅压控漏流”的灵敏度，对应 BJT 的 $\beta$）：</strong>"
                ),
            ],
        ),
        derivation(
            "由转移方程求导推出 $g_m$ 公式 & 预夹断物理含义",
            [
                r"<strong>跨导 $g_m$ 推导：</strong>定义 $g_m = \left.\frac{\mathrm{d}i_D}{\mathrm{d}u_{GS}}\right|_Q$（单位：$\text{mS}$ 或 $\text{mA/V}$）。对增强型方程 $i_D = K_n(u_{GS}-U_{GS(th)})^2$ 求导：<br>$$g_m = 2K_n(U_{GSQ}-U_{GS(th)}) = 2\sqrt{K_n I_{DQ}}$$<br>对耗尽型/JFET 方程求导：<br>$$g_m = -\frac{2I_{DSS}}{U_{GS(off)}}\left(1 - \frac{U_{GSQ}}{U_{GS(off)}}\right) = \frac{2\sqrt{I_{DSS} I_{DQ}}}{|U_{GS(off)}|}$$",
                r"<strong>为什么 $u_{DS}$ 增大到 $u_{GS}-U_{GS(th)}$ 后电流反而恒定（预夹断）？</strong>当漏压 $u_{DS}$ 升高时，漏端电压与栅压的差值 $u_{GD} = u_{GS} - u_{DS}$ 减小。当 $u_{GD}$ 降到恰好等于 $U_{GS(th)}$（即 $u_{DS} = u_{GS} - U_{GS(th)}$）时，漏端沟道厚度缩为零发生<strong>预夹断</strong>；之后再增大 $u_{DS}$，多余电压全落在夹断区，沟道两端压降锁死在 $u_{GS}-U_{GS(th)}$，故 $i_D$ 几乎不再随 $u_{DS}$ 变化，呈现极佳的<strong>恒流特性</strong>！",
            ],
        ),
        example(
            "经典例题：增强型 NMOS 工作区判定与跨导计算",
            r"已知某 N 沟道增强型 MOSFET 的开启电压 $U_{GS(th)} = 2\text{V}$，结构参数 $K_n = 0.5\text{mA/V}^2$。将其接入电路：源极接地，漏极经 $R_d = 2\text{k}\Omega$ 接 $V_{DD} = 12\text{V}$。<br>（1）当 $u_{GS} = 4\text{V}$ 时，判断管子工作区，求漏极电流 $I_D$、漏源电压 $U_{DS}$ 及跨导 $g_m$；<br>（2）当 $u_{GS}$ 升至 $6\text{V}$ 时，判断管子是否仍在恒流区？",
            r"与 BJT 完全同构的闭环套路：<strong>先假设工作在恒流区</strong>，代入抛物线公式算 $I_D$ 和 $U_{DS}$，再拿 <strong>$U_{DS} \ge U_{GS} - U_{GS(th)}$</strong> 严格校核！",
            [
                r"<strong>第（1）问（$u_{GS}=4\text{V}$）：</strong>因为 $4\text{V} \gt U_{GS(th)}=2\text{V}$，管子已导通。先假设在<strong>恒流区</strong>：<br>$$I_D = K_n(u_{GS} - U_{GS(th)})^2 = 0.5 \times (4 - 2)^2 = 2\text{mA}$$",
                r"算漏源电压：$U_{DS} = V_{DD} - I_D R_d = 12 - 2\text{mA}\times 2\text{k}\Omega = 8\text{V}$。",
                r"<strong>校核恒流区条件：</strong>预夹断界限 $u_{GS} - U_{GS(th)} = 4 - 2 = 2\text{V}$。因为 $U_{DS}=8\text{V} \ge 2\text{V}$，<strong>恒流区假设成立</strong>！此时跨导：<br>$$g_m = 2K_n(u_{GS}-U_{GS(th)}) = 2 \times 0.5 \times (4 - 2) = 2\text{mS}$$",
                r"<strong>第（2）问（$u_{GS}=6\text{V}$）：</strong>假设仍在恒流区，则 $I_D = 0.5\times (6-2)^2 = 8\text{mA}$，算出 $U_{DS} = 12 - 8\times 2 = -4\text{V} \lt (6-2)=4\text{V}$！显然不成立，说明管子已退入<strong>可变电阻区（非饱和区）</strong>！",
            ],
            r"特别对比：BJT 的“饱和区”是管子导通压降很小像开关的区域，而 MOSFET 教科书里“恒流区”在英文教材（Razavi/Sedra）里常被称为 <strong>Saturation Region（饱和区）</strong>，中国童诗白教材为避免与 BJT 混淆特称其为<strong>恒流区（放大区）</strong>，做题看清中英文术语！",
            tag="常考计算题",
        ),
        warn(
            "场效应管细节避坑",
            [
                r"<strong>PMOS 与 NMOS 箭头画反：</strong>千万不要硬背“N 向里 P 向外”，只要记住<strong>箭头永远由 P 指向 N</strong>，N 沟道衬底是 P → 从衬底指向沟道（向里）；P 沟道衬底是 N → 从沟道指向衬底（向外），一辈子不错！",
                r"<strong>单极型 vs 双极型：</strong>BJT 靠多子和少子两种载流子参与（双极型），MOSFET <strong>只靠多子导电（单极型）</strong>，因此热稳定性好、抗辐射、噪声低、输入电阻极高。",
                r"<strong>BJT 与 FET 的三种组态完美对应：</strong>共射 $\leftrightarrow$ 共源（反相高增益）；共集 $\leftrightarrow$ 共漏（源极跟随器，高 $R_i$ 低 $R_o$）；共基 $\leftrightarrow$ 共栅（低 $R_i$ 高频宽带）。",
            ],
        ),
        tip(
            "姬清影速记口诀",
            r"<strong>“增强虚线耗尽实，箭头永远 P 指 N；栅流为零电阻巨，恒流必验 $u_{DS} \ge u_{GS}-U_{GS(th)}$！”</strong>",
        ),
    ),
]

AE_CH1_SECTIONS = [
    section(
        "ae-ch1-s1",
        "2.1 放大电路核心直觉、直/交流通路与静态工作点 $Q$ 估算",
        "核心必考",
        intuition(
            "零基础直觉：放大交流信号，为什么偏偏要先加一个直流电源 $V_{CC}$？",
            [
                p(
                    r"很多零基础同学学第 2 章第一个懵的点就是：<strong>“我要放大的是麦克风传来的正弦交流信号 $u_i$，干嘛要扯上直流静态工作点 $Q$？”</strong>"
                ),
                p(
                    r"道理极简单！三极管发射结是个 PN 结，只有在 $u_{BE} \gt 0.7\text{V}$ 时才导通放大；如果直接把振幅只有 $10\text{mV}$ 的正弦波送进去，正半周连 $0.7\text{V}$ 门槛都跨不过，负半周直接反偏截止，输出完全是一条死直线！所以必须先用直流电源 $V_{CC}$ 把三极管稳稳托举到放大区正中央——这就好比<strong>“先给秋千抬高到半空（静态工作点 $Q$），小信号再来回轻轻推，秋千才能上下完整摆动而不撞地或撞顶”</strong>！"
                ),
            ],
        ),
        principle(
            "一、直流通路与交流通路画法铁律（姬清影“先静后动”总纲）",
            [
                p(
                    r"放大电路里同时存在<strong>直流分量</strong>（托底建立 $Q$ 点）和<strong>交流小信号</strong>（被放大的有用信息）。根据叠加思想，分析任何放大电路永远分两步走：<strong>第一步画直流通路求 $Q$ 点；第二步画交流通路算 $A_u, R_i, R_o$</strong>！"
                ),
                table(
                    ["电路元件", "画直流通路（求 $Q$ 点）的处理", "画交流通路（算动态指标）的处理", "物理原理（记住就不忘）"],
                    [
                        [
                            r"<strong>大容量耦合/旁路电容 $C$</strong>",
                            r"<strong>开路</strong>（$X_C = \frac{1}{2\pi f C} \to \infty$）",
                            r"<strong>短路</strong>（对交流信号视为导线）",
                            r"电容“隔直通交”",
                        ],
                        [
                            r"<strong>电感 / 变压器线圈 $L$</strong>",
                            r"<strong>短路</strong>（直流电阻近似为 $0$）",
                            r"保留电感或按交流等效",
                            r"电感“通直阻交”",
                        ],
                        [
                            r"<strong>理想直流电源 $V_{CC}, V_{EE}$</strong>",
                            r"<strong>保留</strong>（它是 $Q$ 点的能量来源）",
                            r"<strong>对交流接地（短路）</strong>",
                            r"恒压源电位固定，交流增量 $\Delta V_{CC} = 0$",
                        ],
                        [
                            r"<strong>交流输入信号源 $u_i$</strong>",
                            r"<strong>置零（电压源短路、电流源开路）</strong>",
                            r"<strong>保留</strong>",
                            r"静态即“无交流输入信号时的状态”",
                        ],
                    ],
                ),
            ],
        ),
        formula(
            "两种最常考共射电路的静态工作点 $Q(I_{BQ}, I_{CQ}, U_{CEQ})$ 公式",
            [
                p(
                    r"<strong>1. 基本（固定偏置）共射电路：</strong>$$I_{BQ} = \frac{V_{CC} - U_{BEQ}}{R_b}, \quad I_{CQ} = \beta I_{BQ}, \quad U_{CEQ} = V_{CC} - I_{CQ} R_c$$"
                ),
                p(
                    r"<strong>2. 分压式射极偏置电路（稳 $Q$ 点之王，考试第一大户）：</strong>"
                ),
                ul(
                    [
                        r"<strong>近似估算（满足 $I_1 \gg I_{BQ}$ 且 $U_{BQ} \gg U_{BEQ}$，工程经验 $I_1 \ge (5\sim 10)I_{BQ}$）：</strong>$$U_{BQ} \approx \frac{R_{b2}}{R_{b1}+R_{b2}} V_{CC}, \quad I_{EQ} = \frac{U_{BQ} - U_{BEQ}}{R_e}, \quad I_{CQ} \approx I_{EQ}, \quad I_{BQ} = \frac{I_{CQ}}{\beta}, \quad U_{CEQ} \approx V_{CC} - I_{CQ}(R_c + R_e)$$",
                        r"<strong>精确戴维南等效（当 $I_1 \gg I_{BQ}$ 不满足时必用！）：</strong>把左端分压电阻等效为 $V_{BB} = \frac{R_{b2}}{R_{b1}+R_{b2}}V_{CC}$ 与 $R_b = R_{b1}\parallel R_{b2}$，列基极-射极 KVL 回路：<br>$$V_{BB} = I_{BQ} R_b + U_{BEQ} + (1+\beta)I_{BQ} R_e \implies I_{BQ} = \frac{V_{BB} - U_{BEQ}}{R_b + (1+\beta)R_e}$$",
                    ]
                ),
            ],
        ),
        derivation(
            "分压式射极偏置电路凭什么能自动稳定 $Q$ 点？（直流负反馈物理闭环）",
            [
                r"假设夏天温度升高，三极管参数漂移，企图让集电极电流 $I_C$ 增大：",
                r"因为分压网络流过电流 $I_1 \gg I_B$，基极电位 $U_B \approx \frac{R_{b2}}{R_{b1}+R_{b2}}V_{CC}$ 被<strong>死死钉住几乎不变</strong>。",
                r"当 $I_C \uparrow \Rightarrow I_E \uparrow \Rightarrow$ 发射极电阻压降 $U_E = I_E R_e \uparrow$。",
                r"发射结净偏压 $U_{BE} = U_B - U_E \downarrow \Rightarrow I_B \downarrow \Rightarrow I_C = \beta I_B \downarrow$！",
                r"<strong>闭环结论：</strong>$T\uparrow \to I_C\uparrow \to U_E\uparrow \to U_{BE}\downarrow \to I_B\downarrow \to I_C\downarrow$，通过射极电阻 $R_e$ 构成的<strong>直流电流负反馈</strong>把 $I_{CQ}$ 稳稳拽了回来！",
            ],
        ),
        example(
            "经典例题：分压式射极偏置与无耦合电容直接带载（对比蓝圈习题 2.4 / ae-r17-3）",
            r"（1）分压式偏置共射放大电路：$V_{CC}=12\text{V}$，$R_{b1}=60\text{k}\Omega$，$R_{b2}=20\text{k}\Omega$，$R_c=3\text{k}\Omega$，$R_e=2\text{k}\Omega$，$\beta=50$，$U_{BEQ}=0.7\text{V}$。试同时用近似法与精确戴维南法求静态工作点 $Q$。<br>（2）若某直接耦合单管共射电路<strong>无输出耦合电容</strong>，负载电阻 $R_L=3\text{k}\Omega$ 直接并联在集电极与地之间（$V_{CC}=12\text{V}, R_c=3\text{k}\Omega, I_{CQ}=2\text{mA}$），求 $U_{CEQ}$。",
            r"第（1）问先算分压比看是否满足 $R_b \ll (1+\beta)R_e$；第（2）问是高频巨坑——没有隔直电容时，$R_L$ 直接参与直流通路，必须对集电极做戴维南等效！",
            [
                r"<strong>第（1）问近似估算：</strong>$U_{BQ} = \frac{20}{60+20}\times 12 = 3\text{V}$；$I_{EQ} = \frac{3 - 0.7}{2\text{k}\Omega} = 1.15\text{mA} \approx I_{CQ}$；$I_{BQ} = \frac{1.15\text{mA}}{50} = 23\,\mu\text{A}$；$U_{CEQ} = 12 - 1.15\times (3 + 2) = 6.25\text{V}$。",
                r"<strong>第（1）问精确戴维南法校验：</strong>$V_{BB}=3\text{V}$，$R_b = 60\text{k}\parallel 20\text{k} = 15\text{k}\Omega$；$(1+\beta)R_e = 51\times 2\text{k} = 102\text{k}\Omega$。<br>$$I_{BQ} = \frac{3 - 0.7}{15\text{k} + 102\text{k}} = \frac{2.3}{117\text{k}} \approx 19.66\,\mu\text{A}$$<br>$$I_{CQ} = 50\times 19.66\,\mu\text{A} \approx 0.983\text{mA}, \quad U_{CEQ} \approx 12 - 0.983\times 5 \approx 7.08\text{V}$$可见本题中 $R_b=15\text{k}\Omega$ 并非远小于 $102\text{k}\Omega$（约占 $15\%$），<strong>考试中优先用戴维南精确公式永远不丢分！</strong>",
                r"<strong>第（2）问直接耦合带载求 $U_{CEQ}$：</strong>由于没有隔直电容，$R_c$ 和 $R_L$ 共同分压 $V_{CC}$。断开集电极向右看，戴维南等效电源与电阻为：<br>$$V_{CC}' = \frac{R_L}{R_c+R_L}V_{CC} = \frac{3}{3+3}\times 12 = 6\text{V}, \quad R_c' = R_c \parallel R_L = 1.5\text{k}\Omega$$<br>因此 $U_{CEQ} = V_{CC}' - I_{CQ} R_c' = 6 - 2\text{mA}\times 1.5\text{k}\Omega = 3\text{V}$（相比空载时的 $12-2\times 3=6\text{V}$ 直接砍半！）。",
            ],
            r"核验第（2）问物理电流：$U_C=3\text{V}$，流过 $R_c$ 电流 $(12-3)/3\text{k}=3\text{mA}$，其中 $2\text{mA}$ 进入集电极 $I_{CQ}$，恰好 $3/3\text{k}=1\text{mA}$ 流进 $R_L$，$2+1=3\text{mA}$ 完美吻合 KCL！",
            tag="经典双陷阱对比",
        ),
        warn(
            "求静态工作点 $Q$ 必避四大坑",
            [
                r"<strong>盲用近似公式被扣分：</strong>只要题目给了具体的 $R_{b1}, R_{b2}, \beta, R_e$，直接用戴维南精确式 $I_{BQ}=\frac{V_{BB}-U_{BEQ}}{R_b+(1+\beta)R_e}$ 只多按两下计算器，绝不会因为不满足 $I_1 \gg I_{BQ}$ 而误差超标！",
                r"<strong>算 $U_{CEQ}$ 漏掉射极电阻 $R_e$：</strong>直流通路里 $C_e$ 是开路的，$R_e$ 实打实接在回路里，所以必须是 $V_{CC} - I_{CQ}R_c - I_{EQ}R_e \approx V_{CC} - I_{CQ}(R_c + R_e)$！",
                r"<strong>无输出耦合电容时误以为 $Q$ 点不变：</strong>只要 $R_L$ 直接接在集电极上没有电容隔离，接上 $R_L$ 就会通过戴维南等效大幅拉低 $U_{CEQ}$！",
                r"<strong>算完不验证 $U_{CEQ} \gt U_{CES}$：</strong>如果 $U_{CEQ} \le U_{CES}$，说明管子已经静态饱和，电路根本不能正常放大！",
            ],
        ),
        tip(
            "姬清影速记口诀",
            r"<strong>“画直流、电容开、信号零；画交流、电容短、电源地；分压偏置戴维南，射极电阻乘 $(1+\beta)$ 折到基极去！”</strong>",
        ),
    ),
    section(
        "ae-ch1-s2",
        "2.2 图解法、交直流负载线与“截顶饱底”非线性失真",
        "必考大题与简答",
        intuition(
            "零基础直觉：为什么放大器声音开太大就会“破音”（削波失真）？",
            [
                p(
                    r"听音乐时把功放音量拧过头，声音会发沙刺耳——在示波器上看，光滑的正弦波要么<strong>头被削平了</strong>，要么<strong>底被削平了</strong>。为什么？因为输出电压 $u_{CE}$ 被关在一座上下有天花板（$V_{CC}$，截止区）和地板（$U_{CES}$，饱和区）的屋子里！如果静态工作点 $Q$ 选得太靠天花板，往上摆一点就撞天花板（<strong>截止失真</strong>）；如果 $Q$ 选得太靠地板，往下摆一点就撞地板（<strong>饱和失真</strong>）。"
                ),
            ],
        ),
        principle(
            "一、直流负载线 vs 交流负载线（为什么交流负载线更陡？）",
            [
                p(
                    r"在三极管输出特性曲线（横轴 $u_{CE}$、纵轴 $i_C$）上，静态工作点 $Q$ 必须落在<strong>直流负载线</strong>上；加上交流信号并接上负载电阻 $R_L$ 后，动态工作点沿着穿过 $Q$ 点的<strong>交流负载线</strong>来回滑动！"
                ),
                table(
                    ["对比项目", "直流负载线", "交流负载线"],
                    [
                        [
                            r"所在回路方程",
                            r"$u_{CE} = V_{CC} - i_C R_{\text{dc}}$（如 $R_{\text{dc}} = R_c + R_e$）",
                            r"$\Delta u_{CE} = -\Delta i_C R_L'$，其中 $R_L' = R_c \parallel R_L$",
                        ],
                        [
                            r"斜率",
                            r"$-\frac{1}{R_{\text{dc}}}$（较平缓）",
                            r"$-\frac{1}{R_L'}$（因为 $R_L' \lt R_c \le R_{\text{dc}}$，<strong>交流负载线一定更陡！</strong>）",
                        ],
                        [
                            r"确定方法",
                            r"两点法：横截距 $(V_{CC}, 0)$，纵截距 $(0, \frac{V_{CC}}{R_{\text{dc}}})$",
                            r"必过静态点 $Q(U_{CEQ}, I_{CQ})$，且横截距 $U_{CE(\max)} = U_{CEQ} + I_{CQ} R_L'$",
                        ],
                    ],
                ),
            ],
        ),
        diagram(
            "NPN 共射电路“截顶饱底”失真物理成因一图看穿",
            r"""
  i_C ▲
      │ \  交流负载线(斜率 -1/R_L')        ★ 关键反相链条（NPN 共射）：
      │  \ 饱和区(撞地板 U_CES)               u_i 向上(+) → i_B ↑ → i_C ↑ → u_CE = V_CC - i_C·R_c 向下(-)！
  I_CQ├───● Q                              1) 若 Q 点太低 (I_BQ 太小)：
      │    \  直流负载线(斜率 -1/R_c)          u_i 负半周使管子进截止区 → i_C 归零被削底
      │     \                                  → 反相后 u_o 的【正半周顶部被削平】= 【截止失真】！
      └──────┴──────────► u_CE             2) 若 Q 点太高 (I_BQ 太大)：
            U_CEQ  V_CC                        u_i 正半周使管子进饱和区 → i_C 顶满被削顶
                                               → 反相后 u_o 的【负半周底部被削平】= 【饱和失真】！
""",
            r"注意：<strong>“截顶饱底”是针对 NPN 共射输出电压 $u_o$ 波形</strong>而言的！如果是基极/集电极电流波形 $i_B, i_C$，方向恰好相反（截止削底、饱和削顶）；如果是 PNP 共射，极性也相反！",
        ),
        formula(
            "最大不失真输出电压幅值与有效值公式推导",
            [
                p(
                    r"从交流负载线上看，$Q$ 点向右最多能摆动到截止点 $U_{CEQ} + I_{CQ}R_L'$（受限于 $I_{CQ}R_L'$），向左最多能摆动到饱和边缘 $U_{CES}$（受限于 $U_{CEQ} - U_{CES}$）。为了上下对称不削波，最大不失真输出正弦波的<strong>峰值（幅值）</strong>受二者中<strong>较小者</strong>限制："
                ),
                p(
                    r"$$U_{om(\text{peak})} = \min\Big(\; U_{CEQ} - U_{CES},\;\; I_{CQ} R_L' \;\Big)$$"
                ),
                p(
                    r"因此，题目最常问的<strong>最大不失真输出电压有效值</strong>为："
                ),
                p(
                    r"$$U_{om} = \frac{U_{om(\text{peak})}}{\sqrt{2}} = \frac{\min(U_{CEQ} - U_{CES},\;\; I_{CQ} R_L')}{\sqrt{2}}$$"
                ),
            ],
        ),
        derivation(
            "如何精准调参消除失真？（期末简答高频满分套路）",
            [
                r"<strong>若 NPN 共射输出 $u_o$ 顶部削平（截止失真，$Q$ 点偏低，$I_{BQ}$ 过小）：</strong><br>目标：<strong>提高 $Q$ 点（增大 $I_{BQ}$）</strong>！<br>• 固定偏置电路：<strong>减小基极电阻 $R_b$</strong>（最首选！既提 $Q$ 点又几乎不影响集电极电阻）或增大 $V_{CC}$。<br>• 分压式偏置电路：<strong>减小上偏置电阻 $R_{b1}$</strong>、<strong>增大下偏置电阻 $R_{b2}$</strong> 或<strong>减小射极电阻 $R_e$</strong>。",
                r"<strong>若 NPN 共射输出 $u_o$ 底部削平（饱和失真，$Q$ 点偏高，$I_{BQ}$ 过大或 $R_c$ 过大）：</strong><br>目标：<strong>降低 $Q$ 点（减小 $I_{BQ}$）或右移直流负载线</strong>！<br>• 固定偏置电路：<strong>增大基极电阻 $R_b$</strong>（最首选！）、减小 $R_c$、增大 $V_{CC}$ 或换用 $\beta$ 较小的管子。<br>• 分压式偏置电路：<strong>增大 $R_{b1}$</strong>、<strong>减小 $R_{b2}$</strong>、<strong>增大 $R_e$</strong> 或减小 $R_c$。",
                r"<strong>若顶部和底部同时削平（双向失真）：</strong>说明不是 $Q$ 点偏了，而是<strong>输入信号 $u_i$ 幅值太大了</strong>！应减小输入信号幅值或提高电源电压 $V_{CC}$。",
            ],
        ),
        example(
            "经典例题：阻容耦合共射最大不失真输出与失真判定（蓝圈习题 2.6 / ae-r17-11 同类）",
            r"固定偏置阻容耦合共射放大电路：$V_{CC}=12\text{V}$，$R_b=565\text{k}\Omega$，$R_c=3\text{k}\Omega$，负载电阻 $R_L=3\text{k}\Omega$（经大电容耦合），晶体管 $\beta=100$，$U_{BEQ}=0.7\text{V}$，$U_{CES}=0.5\text{V}$。<br>（1）求静态工作点 $Q$；<br>（2）求该电路的最大不失真输出电压有效值 $U_{om}$；<br>（3）当缓慢增大输入正弦波幅值时，输出电压 $u_o$ 首先出现什么失真？若要消除该失真，应如何调整 $R_b$？",
            r"先算 $Q$ 点 → 算出交流负载 $R_L' = R_c \parallel R_L$ → 比较向左空间 $(U_{CEQ}-U_{CES})$ 与向右空间 $(I_{CQ}R_L')$，谁小谁就先撞墙！",
            [
                r"<strong>步骤 1（求静态工作点 $Q$）：</strong><br>$$I_{BQ} = \frac{12 - 0.7}{565\text{k}\Omega} = 20\,\mu\text{A}, \quad I_{CQ} = 100 \times 20\,\mu\text{A} = 2\text{mA}$$<br>$$U_{CEQ} = 12 - 2\text{mA} \times 3\text{k}\Omega = 6\text{V}$$",
                r"<strong>步骤 2（算交流负载与左右摆幅空间）：</strong><br>$$R_L' = R_c \parallel R_L = 3\text{k}\Omega \parallel 3\text{k}\Omega = 1.5\text{k}\Omega$$<br>• 向左至饱和区的最大摆幅：$\Delta U_{\text{左}} = U_{CEQ} - U_{CES} = 6 - 0.5 = 5.5\text{V}$；<br>• 向右至截止区的最大摆幅：$\Delta U_{\text{右}} = I_{CQ} R_L' = 2\text{mA} \times 1.5\text{k}\Omega = 3.0\text{V}$！",
                r"<strong>步骤 3（求 $U_{om}$ 与先发失真）：</strong>因为 $3.0\text{V} \lt 5.5\text{V}$，最大不失真输出峰值为 $3.0\text{V}$，有效值为：<br>$$U_{om} = \frac{3.0}{\sqrt{2}} \approx 2.12\text{V}$$",
                r"<strong>步骤 4（先发失真与调参）：</strong>右侧摆幅 $I_{CQ}R_L'=3.0\text{V}$ 先触底，即管子先进入<strong>截止区</strong>，输出波形顶部被削平——首先出现<strong>截止失真</strong>！为消除失真（抬高 $I_{CQ}$ 使左右摆幅更对称），应<strong>适当减小 $R_b$</strong>。",
            ],
            r"反直觉震撼核验：你看，$U_{CEQ}=6\text{V}$ 明明恰好在 $V_{CC}=12\text{V}$ 的正中间，但<strong>因为接了交流负载 $R_L=3\text{k}\Omega$，交流负载线变陡</strong>，空载时的最佳中点带载后反而严重偏向截止区！所以带载后一定要算 $I_{CQ}R_L'$，千万别以为 $U_{CEQ}=V_{CC}/2$ 就一定对称！",
            tag="高频易错母题",
        ),
        warn(
            "图解法三大经典失分点",
            [
                r"<strong>忘记除以 $\sqrt{2}$：</strong>题目问“最大不失真输出电压<strong>有效值</strong> $U_{om}$”时，最后一步务必除以 $\sqrt{2}$；问“峰-峰值”则是乘以 $2$！",
                r"<strong>用 $V_{CC}-U_{CEQ}$ 代替 $I_{CQ}R_L'$：</strong>只有空载（$R_L=\infty$）且无 $R_e$ 时 $I_{CQ}R_L'$ 才等于 $V_{CC}-U_{CEQ}$！带负载后交流负载线截距是 $U_{CEQ}+I_{CQ}R_L'$，绝不是 $V_{CC}$！",
                r"<strong>调节 $R_c$ 消截止失真无效！</strong>在固定偏置共射电路中，改变 $R_c$ 根本不改变 $I_{BQ}$ 和 $I_{CQ}$，所以<strong>减小 $R_c$ 只能消饱和失真，不能消截止失真</strong>！调 $R_b$ 才是最通用且稳妥的答案。",
            ],
        ),
        tip(
            "姬清影速记口诀",
            r"<strong>“NPN 共射截顶饱底：顶平截止 $Q$ 太低（减小 $R_b$），底平饱和 $Q$ 太高（增大 $R_b$）；带载必用 $I_{CQ}R_L'$，有效值别忘除根号二！”</strong>",
        ),
    ),
    section(
        "ae-ch1-s3",
        "2.3 微变等效电路（$h$ 参数模型）与共射动态指标完整推导",
        "全书计算核心",
        intuition(
            "零基础直觉：为什么图解法画起来那么烦，工程师要发明“微变等效电路”？",
            [
                p(
                    r"图解法直观但太粗糙——当输入信号只有几毫伏时，你在坐标纸上根本画不出那 $0.1\text{mm}$ 的摆动！微变等效电路的核心思想就是高数里的<strong>“以直代曲（局部线性化）”</strong>：在静态工作点 $Q$ 附近极小范围内，三极管输入特性曲线近似是一条斜线（等效为一个电阻 $r_{be}$），输出集电极电流严格跟着基极电流按 $\beta$ 倍变化（等效为一个<strong>受控电流源 $\beta \dot{I}_b$</strong>）。"
                ),
                p(
                    r"一旦把非线性三极管换成“$r_{be}$ + 受控源 $\beta \dot{I}_b$”，整个放大电路瞬间退化成大一《电路分析》里的纯线性电阻电路，用欧姆定律和 KVL/KCL 五分钟就能把 $A_u, R_i, R_o$ 算得精确到小数点后两位！"
                ),
            ],
        ),
        principle(
            "一、三极管简化 $h$ 参数微变等效模型与关键公式",
            [
                diagram(
                    "BJT 简化 h 参数微变等效模型（b-e-c 三端替代图）",
                    r"""
             i_b ──►                        i_c ◄──
       b o─────[  r_be  ]─────┬──────────────┬─────o c
                              │              │
                              │             (▼)  受控电流源 β·i_b
                              │              │   (箭头永远从 c 指向 e！)
                              └──────┬───────┘
                                     │
                                     o e  (公共端，注意：若射极有未旁路电阻 R_e，则 e 经 R_e 接地！)
""",
                    r"牢记替代规则：<strong>无论电路是共射、共集还是共基，无论 NPN 还是 PNP，交流小信号模型长得一模一样</strong>：b-e 之间画 $r_{be}$，c-e 之间画受控电流源 $\beta \dot{I}_b$（箭头指向 e，流过 e 的总电流永远是 $(1+\beta)\dot{I}_b$）！",
                ),
                formula(
                    "输入电阻 $r_{be}$ 与共射电路动态指标公式",
                    [
                        p(
                            r"$$r_{be} = r_{bb'} + (1+\beta)\frac{U_T}{I_{EQ}} \approx r_{bb'} + (1+\beta)\frac{26\text{mV}}{I_{EQ}}$$"
                        ),
                        ul(
                            [
                                r"$r_{bb'}$：基区体电阻（未说明时按教材惯例取 <strong>$200\,\Omega$</strong> 或 $300\,\Omega$，务必看题干是否给出！）。",
                                r"$I_{EQ}$：<strong>静态发射极电流</strong>（这就是为什么必须“先算 $Q$ 点、再算动态”——$Q$ 点通过 $r_{be}$ 直接控制放大倍数！）。",
                            ]
                        ),
                    ],
                ),
            ],
        ),
        derivation(
            "一步步推导：有旁路电容 $C_e$ vs 无旁路电容（留 $R_e$）的两组动态公式",
            [
                r"<strong>情形 A：射极电阻 $R_e$ 被旁路电容 $C_e$ 交流短路（标准共射，e 直接接地）</strong><br>• 输入回路：$\dot{U}_i = \dot{I}_b r_{be}$，偏置电阻 $R_b = R_{b1}\parallel R_{b2}$ 与 $r_{be}$ 并联，故：$$R_i = R_{b1}\parallel R_{b2}\parallel r_{be}$$<br>• 输出回路：集电极电流 $\dot{I}_c = \beta \dot{I}_b$ 向上流过并联负载 $R_L' = R_c \parallel R_L$，与 $\dot{U}_o$ 参考方向相反（反相！），故 $\dot{U}_o = -\beta \dot{I}_b R_L'$。两式相除得：$$A_u = \frac{\dot{U}_o}{\dot{U}_i} = -\frac{\beta R_L'}{r_{be}}$$<br>• 输出电阻 $R_o$（令输入源 $\dot{U}_s=0$、断开负载 $R_L$，从输出端加压求流）：此时基极回路无独立源，$\dot{I}_b = 0 \Rightarrow \beta \dot{I}_b = 0$（受控源开路），向右看只剩集电极电阻 $R_c$，故：$$R_o = R_c$$",
                r"<strong>情形 B：射极电阻 $R_e$ 未被旁路（e 经 $R_e$ 接地——考试必杀变形！）</strong><br>• 输入回路 KVL：流过 $R_e$ 的电流是 $\dot{I}_e = (1+\beta)\dot{I}_b$，所以：$$\dot{U}_i = \dot{I}_b r_{be} + (1+\beta)\dot{I}_b R_e = \dot{I}_b\big[r_{be} + (1+\beta)R_e\big]$$<br>• 立刻看出输入电阻剧增（$R_e$ 被放大了 $1+\beta$ 倍折算到基极！）：$$R_i = R_{b1}\parallel R_{b2}\parallel \big[r_{be} + (1+\beta)R_e\big]$$<br>• 输出电压仍是 $\dot{U}_o = -\beta \dot{I}_b R_L'$，相除得电压放大倍数：$$A_u = -\frac{\beta R_L'}{r_{be} + (1+\beta)R_e} \approx -\frac{R_L'}{R_e} \quad (\text{当 }(1+\beta)R_e \gg r_{be})$$<br>• 输出电阻：令 $\dot{U}_s=0$ 时，因无 $r_{ce}$ 支路，基极回路依然无激励 $\dot{I}_b = 0$，故输出电阻仍为：$$R_o = R_c$$",
                r"<strong>源电压放大倍数 $A_{us}$：</strong>若信号源有内阻 $R_s$，必须先算输入端分压 $\frac{R_i}{R_s+R_i}$，故：$$A_{us} = \frac{\dot{U}_o}{\dot{U}_s} = \frac{R_i}{R_s + R_i} \cdot A_u$$",
            ],
        ),
        example(
            "经典例题：分压式偏置共射电路全套静/动态计算（蓝圈真题 ae-r17-3 / ae-r17-10 标准型）",
            r"分压式偏置共射放大电路：$V_{CC}=12\text{V}$，$R_{b1}=30\text{k}\Omega$，$R_{b2}=10\text{k}\Omega$，$R_c=3\text{k}\Omega$，$R_e=1\text{k}\Omega$（并联大旁路电容 $C_e$），负载 $R_L=3\text{k}\Omega$，信号源内阻 $R_s=500\,\Omega$。已知晶体管 $\beta=50$，$U_{BEQ}=0.7\text{V}$，$r_{bb'}=200\,\Omega$。<br>（1）求静态工作点 $Q$ 与 $r_{be}$；<br>（2）求 $A_u, A_{us}, R_i, R_o$；<br>（3）若将旁路电容 $C_e$ 去掉，$A_u$ 和 $R_i$ 变为多少？",
            r"严格“先静后动”：先用戴维南求精准 $Q$ 点 → 代入 $r_{be}$ 公式 → 带入有/无 $C_e$ 两组动态表达式！",
            [
                r"<strong>步骤 1（静态 $Q$ 与 $r_{be}$）：</strong><br>$V_{BB} = \frac{10}{30+10}\times 12 = 3\text{V}$，$R_b = 30\text{k}\parallel 10\text{k} = 7.5\text{k}\Omega$。<br>$$I_{BQ} = \frac{3 - 0.7}{7.5\text{k} + 51\times 1\text{k}} = \frac{2.3}{58.5\text{k}} \approx 39.3\,\mu\text{A}$$<br>$$I_{CQ} = 50\times 39.3\,\mu\text{A} \approx 1.97\text{mA}, \quad I_{EQ} = 51\times 39.3\,\mu\text{A} \approx 2.00\text{mA}$$<br>$$U_{CEQ} = 12 - 1.97\times 3 - 2.00\times 1 \approx 4.09\text{V} \gt 0.7\text{V}\text{（放大正常）}$$<br>$$r_{be} = 200 + 51\times \frac{26\text{mV}}{2.00\text{mA}} = 200 + 663 = 863\,\Omega \approx 0.863\text{k}\Omega$$",
                r"<strong>步骤 2（有 $C_e$ 时的动态指标）：</strong>$R_L' = R_c \parallel R_L = 3\text{k}\parallel 3\text{k} = 1.5\text{k}\Omega$。<br>$$A_u = -\frac{\beta R_L'}{r_{be}} = -\frac{50 \times 1.5\text{k}}{0.863\text{k}} \approx -86.9$$<br>$$R_i = R_b \parallel r_{be} = 7.5\text{k} \parallel 0.863\text{k} \approx 0.774\text{k}\Omega = 774\,\Omega$$<br>$$A_{us} = \frac{R_i}{R_s + R_i} A_u = \frac{774}{500 + 774} \times (-86.9) \approx -52.8, \quad R_o = R_c = 3\text{k}\Omega$$",
                r"<strong>步骤 3（去掉 $C_e$ 后的巨大变化）：</strong>$r_{be} + (1+\beta)R_e = 0.863\text{k} + 51\text{k} = 51.86\text{k}\Omega$。<br>$$A_u' = -\frac{50 \times 1.5\text{k}}{51.86\text{k}} \approx -1.45 \quad (\approx -R_L'/R_e = -1.5)$$<br>$$R_i' = 7.5\text{k} \parallel 51.86\text{k} \approx 6.55\text{k}\Omega$$",
            ],
            r"工程启示一目了然：去掉 $C_e$ 后，$R_e$ 引入了很深的交流电流串联负反馈——增益从 $-86.9$ 暴跌到 $-1.45$（几乎与 $\beta$ 无关、极其稳定），而输入电阻从 $774\,\Omega$ 暴涨近 $8.5$ 倍到 $6.55\text{k}\Omega$！如果既想保一部分增益又想稳一点，工程上把 $R_e$ 拆成两段 $R_{e1}+R_{e2}$，只给下面那段并电容！",
            tag="期末压轴标准大题",
        ),
        warn(
            "微变等效四大扣分重灾区",
            [
                r"<strong>漏掉负号：</strong>共射放大电路输出与输入<strong>反相</strong>，$A_u$ 必须带负号！漏写负号直接扣分。",
                r"<strong>$r_{be}$ 单位算错：</strong>$U_T=26\text{mV}$，$I_{EQ}$ 用 $\text{mA}$，商直接是 $\Omega$（不是 $\text{k}\Omega$！），再和 $r_{bb'}=200\,\Omega$ 相加，最后再统一换成 $\text{k}\Omega$！",
                r"<strong>求 $R_o$ 时把负载 $R_L$ 也并进去了：</strong>大错！输出电阻 $R_o$ 是<strong>放大电路本身的内阻</strong>，定义上必须先<strong>断开负载 $R_L$</strong> 再向内看！",
                r"<strong>求 $R_i$ 时忘记并联偏置电阻 $R_{b1}, R_{b2}$：</strong>交流通路里 $V_{CC}$ 接地，所以 $R_{b1}$ 的上端也接地，因此 $R_{b1}$ 与 $R_{b2}$ 并联后再与三极管输入端并联！",
            ],
        ),
        tip(
            "姬清影速记口诀",
            r"<strong>“先静后动求 $r_{be}$，两百加 $(1+\beta)$ 二十六除 $I_E$；共射反相别丢负，$R_e$ 没电容就乘 $(1+\beta)$；算 $R_o$ 切记拆 $R_L$！”</strong>",
        ),
    ),
    section(
        "ae-ch1-s4",
        "2.4 三大基本组态（共射/共集/共基）、FET 放大与复合管",
        "必考对比与选型",
        intuition(
            "零基础直觉：为什么电路有共射、共集、共基三种接法，它们各自扮演什么角色？",
            [
                p(
                    r"如果把一套多级放大器比作一家公司：<strong>共集电路（射极跟随器）</strong>输入电阻极大、输出电阻极小，放在门口迎客不拉低信号源（高 $R_i$）、放在出口带重负载不掉压（低 $R_o$），是完美的<strong>阻抗变换缓冲器</strong>；<strong>共射电路</strong>电压和电流增益都大，是公司里干活的主力<strong>核心放大级</strong>；<strong>共基电路</strong>几乎没有密勒效应、高频跑得飞快，是高频射频通信里的<strong>高速通道</strong>！"
                ),
            ],
        ),
        principle(
            "一、共射、共集、共基三大组态全景对比表（背熟秒杀多级选型题！）",
            [
                table(
                    ["指标 / 特征", "共射（CE）", "共集（CC，射极跟随器）", "共基（CB）"],
                    [
                        [
                            r"输入端 / 输出端",
                            r"基极进、集电极出（e 公共）",
                            r"基极进、发射极出（c 交流接地）",
                            r"发射极进、集电极出（b 交流接地）",
                        ],
                        [
                            r"电压增益 $A_u$",
                            r"<strong>大（数十～数百），反相（负号）</strong>",
                            r"<strong>$0 \lt A_u \lt 1$ 且 $\approx 1$，同相（电压跟随）</strong>",
                            r"<strong>大（与共射幅值相当），同相（正号！）</strong>",
                        ],
                        [
                            r"电流增益 $A_i$",
                            r"大（$\approx \beta$）",
                            r"大（$\approx 1+\beta$）",
                            r"$\lt 1$（$\alpha = \frac{\beta}{1+\beta} \approx 1$）",
                        ],
                        [
                            r"输入电阻 $R_i$",
                            r"中等（约几 $\text{k}\Omega$）",
                            r"<strong>很大</strong>（$R_b \parallel [r_{be}+(1+\beta)R_L']$）",
                            r"<strong>很小</strong>（$R_e \parallel \frac{r_{be}}{1+\beta}$，几十 $\Omega$）",
                        ],
                        [
                            r"输出电阻 $R_o$",
                            r"中等偏大（$R_c$）",
                            r"<strong>很小</strong>（$R_e \parallel \frac{r_{be} + R_b\parallel R_s}{1+\beta}$）",
                            r"大（$R_c$）",
                        ],
                        [
                            r"频带宽度",
                            r"最窄（密勒效应严重）",
                            r"较宽",
                            r"<strong>最宽（无密勒效应，高频王者）</strong>",
                        ],
                    ],
                ),
            ],
        ),
        derivation(
            "共集电路（射随器）核心三式推导 & 场效应管共源放大微变公式",
            [
                r"<strong>1. 共集（射极跟随器）$A_u, R_i, R_o$ 一步步推导：</strong>集电极交流直接接地，发射极接 $R_L' = R_e \parallel R_L$。<br>• 输出电压：$\dot{U}_o = (1+\beta)\dot{I}_b R_L'$；输入电压：$\dot{U}_i = \dot{I}_b r_{be} + (1+\beta)\dot{I}_b R_L'$。<br>• 相除立刻得电压增益：$$A_u = \frac{(1+\beta)R_L'}{r_{be} + (1+\beta)R_L'} \approx 1 \quad (\text{同相且略小于 } 1)$$<br>• 输入电阻：看入基极等效为 $r_{be} + (1+\beta)R_L'$，再并上偏置电阻 $R_b$：$$R_i = R_b \parallel \big[r_{be} + (1+\beta)R_L'\big]$$<br>• <strong>输出电阻 $R_o$（重中之重！必考推导）：</strong>令 $\dot{U}_s = 0$、断开 $R_L$，从发射极外加测试电压 $\dot{U}_t$，测总电流 $\dot{I}_t$。此时基极经 $R_s' = R_s \parallel R_b$ 接地！于是从发射极流向基极-地的电流为 $-\dot{I}_b = \frac{\dot{U}_t}{r_{be} + R_s'}$，而发射极流入管子的总电流是它 $(1+\beta)$ 倍：$\dot{I}_e' = (1+\beta)\frac{\dot{U}_t}{r_{be} + R_s'}$！因此向管子内部看的等效电阻就是把基极侧总电阻<strong>除以 $(1+\beta)$</strong>，再与 $R_e$ 并联：$$R_o = R_e \parallel \frac{r_{be} + R_s \parallel R_b}{1+\beta}$$",
                r"<strong>2. 共基（CB）放大公式速推：</strong>输入在 e 端（$\dot{U}_i = -\dot{I}_b r_{be}$），输出在 c 端（$\dot{U}_o = -\beta \dot{I}_b R_L'$），负负得正故 <strong>$A_u = +\frac{\beta R_L'}{r_{be}}$（同相！）</strong>；流进发射极的电流是 $-\dot{I}_e = -(1+\beta)\dot{I}_b$，故从 e 看入的管内电阻为 $\frac{r_{be}}{1+\beta}$，因此 $R_i = R_e \parallel \frac{r_{be}}{1+\beta}$。",
                r"<strong>3. 场效应管（MOSFET/JFET）微变等效公式（更简单！）：</strong>因为 $i_G = 0$，栅源之间开路，漏源之间画受控电流源 $g_m \dot{U}_{gs}$！<br>• <strong>共源放大（CS）：</strong>$A_u = -g_m (R_d \parallel R_L)$（若有未旁路源极电阻 $R_s$，则 $A_u = -\frac{g_m R_L'}{1 + g_m R_s}$），$R_i = R_{g3} + (R_{g1}\parallel R_{g2})$（极高！），$R_o = R_d$。<br>• <strong>共漏放大（源极跟随器 CD）：</strong>$A_u = \frac{g_m R_L'}{1 + g_m R_L'} \approx 1$，$R_o = R_s \parallel \frac{1}{g_m}$。",
                r"<strong>4. 复合管（达林顿管）等效判定法则：</strong>两管复合后总电流放大系数 <strong>$\beta \approx \beta_1 \beta_2$</strong>。判定能否正常复合看两条：① <strong>两管电流方向必须自洽</strong>（前管发射极/集电极流出的电流必须刚好能顺方向灌入后管基极）；② <strong>等效管型永远由第一只管子 $T_1$ 的管型决定</strong>（$T_1$ 是 NPN 则整体是 NPN，$T_1$ 是 PNP 则整体是 PNP）！",
            ],
        ),
        example(
            "经典例题：射极跟随器（共集）$A_u, R_i, R_o$ 计算与复合管判别",
            r"（1）射极跟随器：$V_{CC}=12\text{V}$，$R_b=200\text{k}\Omega$，$R_e=2\text{k}\Omega$，$R_L=2\text{k}\Omega$，信号源内阻 $R_s=2\text{k}\Omega$，晶体管 $\beta=50$，$U_{BEQ}=0.7\text{V}$，$r_{bb'}=200\,\Omega$。求 $Q$ 点及 $A_u, R_i, R_o$。<br>（2）将一只 NPN 管 $T_1$ 的发射极接在另一只 PNP 管 $T_2$ 的基极上，$T_1$ 集电极接正电源，$T_2$ 发射极接 $T_1$ 集电极，$T_2$ 集电极作为输出端，这种接法能否正确复合？等效管型是什么？",
            r"记住折算方向：<strong>从基极往发射极看，电阻乘 $(1+\beta)$；从发射极往基极看，电阻除 $(1+\beta)$！</strong>复合管只查“第一管流出的电流能否顺着第二管发射结箭头流”！",
            [
                r"<strong>第（1）问求 $Q$ 点与 $r_{be}$：</strong><br>$$I_{BQ} = \frac{V_{CC}-U_{BEQ}}{R_b + (1+\beta)R_e} = \frac{12 - 0.7}{200\text{k} + 51\times 2\text{k}} = \frac{11.3}{302\text{k}} \approx 37.4\,\mu\text{A}$$<br>$$I_{EQ} = 51\times 37.4\,\mu\text{A} \approx 1.91\text{mA}, \quad U_{CEQ} = 12 - 1.91\times 2 = 8.18\text{V}$$<br>$$r_{be} = 200 + 51\times \frac{26}{1.91} \approx 894\,\Omega$$",
                r"<strong>第（1）问求动态指标：</strong>$R_L' = R_e\parallel R_L = 1\text{k}\Omega$。<br>$$A_u = \frac{51\times 1\text{k}}{0.894\text{k} + 51\times 1\text{k}} = \frac{51}{51.894} \approx 0.983$$<br>$$R_i = R_b \parallel [r_{be}+(1+\beta)R_L'] = 200\text{k} \parallel 51.89\text{k} \approx 41.2\text{k}\Omega$$<br>$$R_s' = R_s \parallel R_b = 2\text{k} \parallel 200\text{k} \approx 1.98\text{k}\Omega$$<br>$$R_o = R_e \parallel \frac{r_{be} + R_s'}{1+\beta} = 2000 \parallel \frac{894 + 1980}{51} = 2000 \parallel 56.4 \approx 54.8\,\Omega$$",
                r"<strong>第（2）问复合管检验：</strong>设 $T_1$(NPN) 基极流入 $i_{b1}$，则 $T_1$ 发射极有电流 $i_{e1}$ <strong>流出</strong>。若把它接到 $T_2$(PNP) 的基极，注意 PNP 管的基极电流必须<strong>流出</strong>基极才能使发射结正偏——两股电流顶牛对撞，通路根本不自洽！<strong>不能正常复合！</strong>正确接法应把 $T_1$(NPN) 的<strong>集电极</strong>（电流流入方向）接在 $T_2$(PNP) 的基极（电流流出方向），此时等效为 NPN 型管。",
            ],
            r"核验射随器性能：$R_i = 41.2\text{k}\Omega$（极大！）、$R_o = 54.8\,\Omega$（极小！）、$A_u = 0.983$（几乎为 $1$），完美印证“高入低出、电压跟随”的物理本色！",
            tag="高频大题 + 复合管排雷",
        ),
        warn(
            "易错细节清单",
            [
                r"<strong>射随器算 $R_o$ 忘记包含信号源内阻 $R_s$：</strong>共射电路 $R_o=R_c$ 与 $R_s$ 无关，但<strong>共集（射随器）的 $R_o$ 直接依赖信号源内阻 $R_s$</strong>！题目若给了 $R_s$ 一定要并入 $R_s \parallel R_b$ 再除以 $(1+\beta)$！",
                r"<strong>误认为共集电路不能放大功率：</strong>错！虽然电压增益 $A_u \approx 1$，但电流增益 $A_i \approx 1+\beta$ 很大，因此<strong>功率增益 $A_p = A_u A_i \gg 1$</strong>，它有很强的带负载功率放大能力！",
                r"<strong>复合管管型错看第二只管子：</strong>牢记由<strong>第一只管子 $T_1$</strong> 决定，因为外部输入信号是加在 $T_1$ 基极上的！",
            ],
        ),
        tip(
            "姬清影速记口诀",
            r"<strong>“基向射看乘 $(1+\beta)$，射向基看除 $(1+\beta)$；共射反相主放大，共集跟随配阻抗，共基高频带宽王；复合管型看老大，电流顺流才合法！”</strong>",
        ),
    ),
]
