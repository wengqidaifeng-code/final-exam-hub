# -*- coding: utf-8 -*-
"""
模拟电子技术（电信科）第 7–8 章零基础名师精讲（8 讲：ae-ch6-s1..s4, ae-ch7-s1..s4）
融合童诗白/华成英《模拟电子技术基础》第五版 + B 站姬清影全程班与习题全解脉络。
"""

from __future__ import annotations

from .builder import (
    derivation,
    diagram,
    example,
    formula,
    intuition,
    p,
    principle,
    section,
    table,
    tip,
    ul,
    warn,
)

AE_CH6_SECTIONS = [
    section(
        "ae-ch6-s1",
        "7.1 正弦波自激振荡原理与 RC 文氏桥（串并联）振荡电路",
        "必考大题与推导",
        intuition(
            "零基础直觉：没有外接输入信号，电路凭什么能“无中生有”吐出源源不断的标准正弦波？",
            [
                p(
                    r"你一定在礼堂听过麦克风靠近音箱时爆发的尖锐啸叫！明明没人说话，空气里极微弱的沙沙声进了麦克风 → 音箱放大吐出来 → 又钻回麦克风再放大 → 几毫秒内滚雪球一样炸响！<strong>正弦波振荡器就是把这个“正反馈滚雪球”驯服成精准单一频率的艺术品！</strong>"
                ),
                p(
                    r"通电瞬间的微小热噪声包含从 $0$ 到无穷大的一切频率。正弦振荡器由四大模块协作：① <strong>放大电路 $\dot{A}$</strong> 放大信号；② <strong>选频网络 $\dot{F}$</strong> 只让唯一目标频率 $f_0$ 满足正反馈相位（其余频率全被过滤或变成负反馈）；③ <strong>正反馈环路</strong>让 $f_0$ 越滚越大（起振条件 $|\dot{A}\dot{F}| \gt 1$）；④ <strong>稳幅环节</strong>在振幅长到合适高度后自动把增益拉回 $|\dot{A}\dot{F}| = 1$，稳定吐出不失真的完美正弦波！"
                ),
            ],
        ),
        formula(
            "巴克豪森（Barkhausen）自激振荡条件与 RC 文氏桥核心公式",
            [
                p(
                    r"<strong>1. 正弦波自激振荡条件（正反馈约定下，闭环增益 $\dot{A}_f = \frac{\dot{A}}{1 - \dot{A}\dot{F}}$）：</strong>"
                ),
                ul(
                    [
                        r"<strong>相位平衡条件（决定频率 $f_0$ 与能否构成正反馈）：</strong>$$\varphi_A + \varphi_F = 2n\pi \quad (n = 0, \pm 1, \pm 2, \dots)$$",
                        r"<strong>起振幅值条件（刚通电时让微小噪声长大）：</strong>$$|\dot{A}\dot{F}| \gt 1$$",
                        r"<strong>平衡稳幅条件（稳定输出等幅正弦波）：</strong>$$|\dot{A}\dot{F}| = 1$$",
                    ]
                ),
                p(
                    r"<strong>2. RC 串并联（文氏桥）正弦波振荡电路（低频首选：$1\text{Hz} \sim 1\text{MHz}$）：</strong>$$f_0 = \frac{1}{2\pi RC}, \qquad \left.\dot{F}\right|_{f=f_0} = \frac{1}{3}\angle 0^\circ, \qquad \text{起振条件：} A_u = 1 + \frac{R_f}{R_1} \gt 3 \iff R_f \gt 2R_1$$"
                ),
            ],
        ),
        derivation(
            r"一步步复数推导：为什么 RC 文氏桥在 $f_0=\frac{1}{2\pi RC}$ 处相移正好为 $0^\circ$、衰减正好为 $\frac{1}{3}$？",
            [
                r"文氏桥选频网络由串联臂 $Z_1 = R + \frac{1}{\mathrm{j}\omega C}$ 与并联臂 $Z_2 = R \parallel \frac{1}{\mathrm{j}\omega C} = \frac{R}{1 + \mathrm{j}\omega RC}$ 组成分压电路（输出 $u_o$ 加在 $Z_1+Z_2$ 两端，反馈电压 $u_f$ 取自并联臂 $Z_2$ 两端）。",
                r"写出反馈系数 $\dot{F}(\mathrm{j}\omega) = \frac{\dot{U}_f}{\dot{U}_o} = \frac{Z_2}{Z_1 + Z_2} = \frac{1}{\frac{Z_1}{Z_2} + 1}$。",
                r"展开核心比值 $\frac{Z_1}{Z_2}$：<br>$$\frac{Z_1}{Z_2} = \left(R + \frac{1}{\mathrm{j}\omega C}\right)\left(\frac{1}{R} + \mathrm{j}\omega C\right) = 1 + \mathrm{j}\omega RC + \frac{1}{\mathrm{j}\omega RC} + 1 = 2 + \mathrm{j}\left(\omega RC - \frac{1}{\omega RC}\right)$$",
                r"代回 $\dot{F}(\mathrm{j}\omega)$，得到极其优雅的终极公式：$$\dot{F}(\mathrm{j}\omega) = \frac{1}{3 + \mathrm{j}\left(\omega RC - \frac{1}{\omega RC}\right)}$$",
                r"<strong>见证奇迹的时刻：</strong>要让分母虚部为零（$\varphi_F = 0^\circ$，且 $|\dot{F}|$ 达到最大值！），必须令 $\omega_0 RC = \frac{1}{\omega_0 RC} \implies \omega_0 = \frac{1}{RC} \implies$ <strong>$f_0 = \frac{1}{2\pi RC}$</strong>！此时虚部消失，立刻算出 <strong>$\dot{F}(\mathrm{j}\omega_0) = \frac{1}{3}$</strong>（相移 $0^\circ$）！",
                r"<strong>配对放大级与自动稳幅机制：</strong>因为 $\varphi_F = 0^\circ$，放大级必须满足 <strong>$\varphi_A = 0^\circ$（同相比例放大器）</strong>，且起振要求 $A_u = 1 + \frac{R_f}{R_1} \gt \frac{1}{|F|} = 3$，即 <strong>$R_f \gt 2R_1$</strong>！为了稳幅不削顶，把负反馈支路 $R_1$ 换成 <strong>PTC（正温度系数）热敏电阻</strong>（或把 $R_f$ 换成 <strong>NTC 负温度系数热敏电阻</strong>，或在 $R_f$ 上并联反向二极管）：振幅大→电流发热→$R_f/R_1$ 比值自动变小→增益稳回 $3$！",
            ],
        ),
        diagram(
            "RC 桥式（文氏桥）正弦波振荡电路经典拓扑图",
            r"""
             ┌──[ R ]──||──┐  (串联臂 Z1)
             │         C   │
       ┌─────┴──(+)┌───┐   │
       │           │ A ├───┴────┬───► u_o (正弦波输出)
       │  ┌─────(-)└───┘        │
       │  │                     │
      [R]═╧═C (并联臂 Z2)      [R_f]  (可用 NTC 热敏电阻或并联二极管稳幅)
       │  │                     │
      ─┴─ └─────────┬───────────┘
                   [R_1]  (或此处用 PTC 热敏电阻稳幅)
                    │
                   ─┴─ GND
""",
            r"细看名字的来历：左边 $Z_1, Z_2$ 与右边 $R_f, R_1$ 恰好构成电桥四条臂——左边是<strong>同相选频正反馈</strong>，右边是<strong>反相稳幅负反馈</strong>！",
        ),
        example(
            "经典例题：RC 文氏桥频率调谐范围、起振电阻与双二极管稳幅分析（习题 7.1 / 7.3 综合型）",
            r"RC 桥式正弦波振荡电路中，选频网络采用双联可变电容 $C \in [100\text{pF},\; 1000\text{pF}]$，配固定电阻 $R = 15.9\text{k}\Omega$；同相放大器负反馈电阻 $R_1 = 10\text{k}\Omega$，$R_f$ 由固定电阻 $R_{f1} = 18\text{k}\Omega$ 串联电位器 $R_W$ 构成。<br>（1）求该振荡器的振荡频率可调范围 $[f_{0\min},\; f_{0\max}]$；<br>（2）为保证电路能够可靠起振，电位器 $R_W$ 至少应调至多大？<br>（3）判断题：如果把图中的同相运放换成单管共集（射极跟随器）电路，能否起振？如果换成单管共射电路，能否起振？",
            r"记住 $2\pi \times 15.9 \approx 100$ 这个考场神仙凑数！起振看双条件：<strong>同相（$\varphi_A = 0^\circ$）+ 增益严格大于 3</strong>，缺一不可！",
            [
                r"<strong>第（1）问（求频率可调范围）：</strong><br>因为 $f_0 = \frac{1}{2\pi RC}$ 与 $C$ 成反比：<br>• $C_{\max} = 1000\text{pF} = 10^{-9}\text{F}$ 时频率最低：$$f_{0\min} = \frac{1}{2\pi \times 15.9\times 10^3 \times 10^{-9}} \approx \frac{1}{10^5 \times 10^{-9}} = 10\text{kHz}$$<br>• $C_{\min} = 100\text{pF} = 10^{-10}\text{F}$ 时频率最高：$$f_{0\max} = \frac{1}{2\pi \times 15.9\times 10^3 \times 10^{-10}} \approx 100\text{kHz}$$<br>故可调范围为 <strong>$10\text{kHz} \sim 100\text{kHz}$</strong>。",
                r"<strong>第（2）问（起振条件）：</strong>要求 $R_f = R_{f1} + R_W \gt 2R_1 = 20\text{k}\Omega$，即 $18\text{k} + R_W \gt 20\text{k} \implies$ <strong>$R_W \gt 2\text{k}\Omega$</strong>！",
                r"<strong>第（3）问（蓝圈原题 ae-hw-27 辨析）：</strong><br>• 换成<strong>单管共集（射随器）</strong>：虽然同相满足 $\varphi_A = 0^\circ$，但射随器电压增益 $0 \lt A_u \lt 1$，远小于 $3$，不满足幅值条件 $|\dot{A}\dot{F}| \gt 1$ → <strong>不能起振！</strong><br>• 换成<strong>单管共射电路</strong>：增益虽可大于 $3$，但共射输出反相 $\varphi_A = -180^\circ$，总相移 $-180^\circ$ 是负反馈，不满足相位条件 → <strong>不能起振！</strong>（必须用<strong>两级共射</strong>才既同相又高增益！）",
            ],
            r"反查稳幅极性：若在 $R_f$ 两端并联两只反并联硅二极管（串联小电阻），小信号时二极管未导通，等效反馈电阻大（$R_f \gt 2R_1$，顺利起振）；大信号时二极管导通把并联电阻接入，等效反馈电阻变小，自动把增益压回 $3$ 实现完美稳幅！",
            tag="高频必考大题",
        ),
        warn(
            "RC 振荡器易错陷阱",
            [
                r"<strong>热敏电阻类型别装反：</strong>$A_u = 1 + \frac{R_f}{R_1}$。要让振幅增大（发热升温）时 $A_u$ 自动下降，要么让分子 $R_f$ 随温度升高而变小（<strong>NTC 负温度系数装在 $R_f$</strong>），要么让分母 $R_1$ 随温度升高而变大（<strong>PTC 正温度系数装在 $R_1$</strong>）！记错直接变成越烧越猛的削波方波！",
                r"<strong>运放工作在线性区：</strong>正弦振荡器里运放虽然同时有正反馈和负反馈，但它<strong>工作在线性区</strong>（一旦进入饱和非线性区，输出就变方波失真了）！",
            ],
        ),
        tip(
            "姬清影速记口诀",
            r"<strong>“文氏桥，三分之一零相移，频率二派 $RC$ 倒；同相放大须过三（$R_f \gt 2R_1$），分子 NTC 分母 PTC 来稳幅！”</strong>",
        ),
    ),
    section(
        "ae-ch6-s2",
        "7.2 LC 选频振荡（三点式“射同余异”）与石英晶体振荡器",
        "必考看图判别",
        intuition(
            "零基础直觉：高频收音机和无线电发射机工作在几十 MHz，为什么不能用 RC 文氏桥而必须改用 LC 或石英晶体？",
            [
                p(
                    r"两个现实限制：① 通用集成运放的带宽只有 $1\text{MHz}$ 左右，一到几 MHz 增益暴跌、相移乱飘，根本没法起振；② 电阻 $R$ 做不出高品质因数 $Q$ 的锐利选频。因此高频（几百 $\text{kHz}$ ～ 数百 $\text{MHz}$）一律改用<strong>分立高频三极管 + LC 并联谐振选频网络</strong>；如果还要求频率稳定度达到十万分之一（如电脑时钟、石英表、手机晶振），就把电感换成<strong>石英晶体</strong>！"
                ),
            ],
        ),
        principle(
            "一、LC 并联谐振特性、三点式“射同余异”法则与石英晶体电抗曲线",
            [
                table(
                    ["振荡器类型", "频率范围与特征", "振荡频率公式", "核心优点与判别铁律"],
                    [
                        [
                            r"<strong>变压器反馈式 LC 振荡</strong>",
                            r"高频，互感耦合正反馈",
                            r"$f_0 = \frac{1}{2\pi\sqrt{LC}}$",
                            r"用<strong>同名端 + 瞬时极性法</strong>判正反馈：共射反相，所以变压器副边反馈回输入端必须再反相一次才能凑够 $0^\circ$！",
                        ],
                        [
                            r"<strong>电感三点式（哈特莱 Hartley）</strong>",
                            r"两个电感 $L_1, L_2$ + 一个电容 $C$",
                            r"$f_0 = \frac{1}{2\pi\sqrt{(L_1+L_2+2M)C}}$",
                            r"易起振、调 $C$ 改频率方便；缺点是电感对高次谐波感抗大，<strong>波形略差</strong>",
                        ],
                        [
                            r"<strong>电容三点式（考毕兹 Colpitts）</strong>",
                            r"两个电容 $C_1, C_2$ + 一个电感 $L$",
                            r"$f_0 = \frac{1}{2\pi\sqrt{L\cdot \frac{C_1 C_2}{C_1+C_2}}}$",
                            r"电容对高次谐波旁路滤除，<strong>输出正弦波波形极好</strong>、工作频率极高！",
                        ],
                        [
                            r"<strong>石英晶体振荡器</strong>",
                            r"极高频率稳定度（$10^{-6}\sim 10^{-8}$）",
                            r"串联型：$f_0 = f_s$<br>并联型：$f_s \lt f_0 \lt f_p$",
                            r"<strong>串联型：</strong>晶体当 $f_s$ 处纯阻短路通道接在正反馈支路；<strong>并联型：</strong>晶体在 $(f_s, f_p)$ 呈高 $Q$ 感性，替代电容三点式里的电感 $L$！",
                        ],
                    ],
                ),
            ],
        ),
        derivation(
            "为什么 LC 三点式必须满足“射同余异”？（一分钟讲透相位推导，绝不死背！）",
            [
                r"把 LC 回路的三个电抗元件分别记作 $X_{be}$（接 b-e 之间）、$X_{ce}$（接 c-e 之间）、$X_{cb}$（接 c-b 之间）。首先，为了构成封闭的 LC 谐振回路，三个电抗在振荡频率 $f_0$ 处之和必为零：$$X_{be} + X_{ce} + X_{cb} = 0$$",
                r"再看相位平衡条件！无论电路实际哪一极交流接地（共射、共集或共基），把三个电抗换成交流串联/反馈回路看：从 c-e 电压到 b-e 电压的反馈系数满足 $\dot{F} \propto \frac{X_{be}}{X_{ce}}$。对于单管反相放大（共射 $\varphi_A=-180^\circ$），为了构成正反馈，要求 b-e 电压与 c-e 电压<strong>反相</strong>（即 b 和 c 相对于 e 电位一正一负！）。",
                r"交流回路中电流 $I$ 依次流过 $X_{be}$ 和 $X_{ce}$ 并在中间点 e 处电位分界：若 $X_{be}$ 和 $X_{ce}$ <strong>电抗性质相同</strong>（同为电感 $+j\omega L$ 或同为电容 $-j/\omega C$），则节点 b 与 c 相对于公共节点 e 的电压恰好<strong>严格反相 $180^\circ$</strong>！",
                r"而由于 $X_{be} + X_{ce} + X_{cb} = 0$，既然 $X_{be}$ 与 $X_{ce}$ 同号，剩下的 <strong>$X_{cb}$ 必定与它们异号</strong>！",
                r"<strong>终极秒判铁律——“射同余异”（场效应管叫“源同余异”）：</strong><br>• 凡是与三极管<strong>发射极 e</strong> 相连的两个电抗（$X_{be}$ 和 $X_{ce}$）必须<strong>同性质</strong>（同为电感，或同为电容）；<br>• 剩下的那个跨接在 <strong>集电极 c 与基极 b</strong> 之间的电抗 $X_{cb}$ 必须<strong>异性质</strong>！",
            ],
        ),
        diagram(
            "LC 并联特性 vs 石英晶体电抗曲线（蓝圈习题 7.3 ae-hw-29 必背图像）",
            r"""
   【LC 并联阻抗性质】                    【石英晶体电抗 X(f) 曲线】
   f < f0：感抗 ωL 小 → 电流走电感 → 感性      X ▲     感性窗口！(fs < f < fp)
   f = f0：阻抗最大 → 纯阻性                     │          │╲
   f > f0：容抗 1/ωC 小 → 电流走电容 → 容性      │          │ ╲
                                               0 ┼──────────┼──●───●─────► f
   ★ 记忆：并联看“谁小谁主导”！                  │          │  fs  fp
     串联才相反（低容高感谐振阻）！              │  容性    │       ╲ 容性
                                                 │ (f < fs) │        ╲ (f > fp)
""",
            r"记住石英晶体两个极近的谐振点：$f_s$（串联谐振，阻抗最小纯阻性）和 $f_p$（并联谐振，阻抗最大纯阻性）。<strong>只有在极窄的 $f_s \lt f \lt f_p$ 缝隙里呈感性</strong>，其它所有频率全部呈容性！",
        ),
        example(
            "经典例题：多图辨析——判断 LC 振荡电路能否起振四步排雷法（期末必考大题）",
            r"考试常给 4 个分立三极管 LC 电路图，问“哪些能产生正弦波振荡？不能的请指出原因并改正”。试演练以下三个典型考场电路：<br>• <strong>图 A：</strong>共基组态（基极经大电容 $C_b$ 交流接地），$C_1$ 接在 b-e 间，$C_2$ 接在 c-e 间，$L$ 接在 c-b 间；电源 $V_{CC}$ 经高频扼流圈 $L_C$ 接集电极，偏置电阻 $R_{b1}, R_{b2}, R_e$ 完整。<br>• <strong>图 B：</strong>三点式结构满足“$L_1, L_2$ 接 e，$C$ 接 c-b”，但图中集电极电源 $V_{CC}$ <strong>直接接在集电极上</strong>（没有串集电极负载电阻或扼流圈），且没有画旁路问题。<br>• <strong>图 C：</strong>电容三点式，$C_1$ 接 c-b 间，$C_2$ 接 b-e 间，$L$ 接 c-e 间，直流偏置完全正常。",
            r"姬清影<strong>“振荡排错四连查”</strong>（按顺序查，百发百中！）：① <strong>查静态偏置</strong>（管子能不能工作在放大区？有没有被电感直流短路发射结？）；② <strong>查交流通路</strong>（输入/输出/反馈有没有被电源或大电容交流短死？）；③ <strong>查射同余异 / 瞬时极性</strong>（满不满足相位平衡？）；④ <strong>查幅值与元件合理性</strong>！",
            [
                r"<strong>分析图 A（正确范例）：</strong><br>① 直流偏置：$R_{b1}, R_{b2}, R_e$ 正常建立放大区 $Q$ 点，$V_{CC}$ 经 $L_C$（通直阻交）给集电极供电，正常！<br>② 交流通路：$C_b$ 把基极交流接地，构成共基放大；$L_C$ 阻交不短路输出信号；<br>③ 查三点式“射同余异”：接在 e 端的是 $C_1$（b-e）和 $C_2$（c-e）<strong>同为电容</strong>，接在 c-b 之间的是 $L$（<strong>电感异性质</strong>）！<br><strong>结论：图 A 能正常起振（共基电容三点式）！</strong>",
                r"<strong>分析图 B（交流短路经典坑）：</strong><br>① 直流偏置正常，三点式也满足射同余异；<br>② 查交流通路：理想直流电源 $V_{CC}$ 对交流是<strong>短路到地</strong>的！把 $V_{CC}$ 直接焊死在集电极上，等于把集电极输出交流信号直接短地归零，根本没有交流输出！<br><strong>结论：不能起振！</strong>改正：在 $V_{CC}$ 与集电极之间串入高频扼流圈 $L_C$（或电阻 $R_c$）。",
                r"<strong>分析图 C（违反射同余异）：</strong><br>看接在发射极 e 上的两个电抗：一个是电容 $C_2$（b-e），另一个是电感 $L$（c-e）——<strong>一容一感不同性质！</strong>不满足相位平衡条件（构成负反馈而非正反馈）！<br><strong>结论：不能起振！</strong>改正：把 $C_1$（c-b）与 $L$（c-e）互换位置即可满足“射同余异”。",
            ],
            r"再防一个绝杀暗坑：如果图中基极到地直接跨接了一只电感 $L$ 而没有串隔直电容，直流上电感相当于导线，直接把基极短地使发射结死掉（直流偏置被破坏）！必须在电感支路串入隔直大电容！",
            tag="期末必考排错",
        ),
        warn(
            "LC 振荡排错四大常见死穴",
            [
                r"<strong>忘记查直流通路被电感短路：</strong>电感“通直”，若直接并接在 b-e 或电源与地之间，必须串联大隔直电容，否则直流直接短路烧毁或截止！",
                r"<strong>忘记查交流通路被电容/电源短死：</strong>画交流通路时，大电容和 $V_{CC}$ 全部短地，看看有没有把 c、b、e 某两个极在交流上直接短在一起！",
                r"<strong>电容三点式算 $f_0$ 别把串联电容算成并联：</strong>$C_1, C_2$ 在谐振环路里是<strong>串联</strong>的，等效电容 $C = \frac{C_1 C_2}{C_1 + C_2}$，别写成 $C_1 + C_2$！",
            ],
        ),
        tip(
            "姬清影速记口诀",
            r"<strong>“LC 判振查四关：直流正常、交流不通死、射同余异（或同名端正反）；并联低感高容阻，晶体窄缝 $(f_s, f_p)$ 呈高感！”</strong>",
        ),
    ),
    section(
        "ae-ch6-s3",
        "7.3 电压比较器（单限、滞回与窗口比较器）及传输特性绘制",
        "高频必考大题",
        intuition(
            "零基础直觉：把运放的负反馈拆掉（开环或加正反馈），它疯了一样冲向电源轨，这有什么用？",
            [
                p(
                    r"当运放<strong>开环</strong>或<strong>仅引入正反馈</strong>时，开环增益 $A_{od} \sim 10^5$——只要 $u_+ \gt u_-$ 哪怕多出 $0.0001\text{V}$，输出立刻一飞冲天撞在正饱和顶 $+U_{OM}$；只要 $u_+ \lt u_-$ 哪怕少 $0.0001\text{V}$，输出立刻一头栽进负饱和底 $-U_{OM}$！它变成了一台极其敏锐的<strong>“模拟电压裁判（电压比较器）”</strong>：判断输入电压 $u_i$ 是否跨过了门槛（阈值电压 $U_T$），输出高/低电平（把模拟世界变成数字 0/1）！"
                ),
                p(
                    r"但普通单限比较器有个致命弱点：如果输入信号在门槛附近带着一点点毛刺噪声上下抖动，输出就会疯狂反复跳变！于是工程师引入<strong>正反馈</strong>发明了<strong>滞回比较器（施密特触发器）</strong>：给它设<strong>一高一低两道门槛（$U_{T+}$ 与 $U_{T-}$）</strong>——往上升必须跨过高门槛才翻转，往下降必须跌破低门槛才翻回来！两道门槛之间的差值 $\Delta U_T = U_{T+} - U_{T-}$ 就是天然的防抖“回差护城河”！"
                ),
            ],
        ),
        principle(
            "一、三类电压比较器全景对比（牢记：无虚短、仍有虚断！）",
            [
                table(
                    ["比较器类型", "反馈形态", "输出电平", "阈值（门限）电压特点", "核心用途与波形"],
                    [
                        [
                            r"<strong>单限比较器</strong>（含过零比较器）",
                            r"<strong>开环</strong>（无反馈）",
                            r"$\pm U_{OM}$（若加双向稳压管限幅则为 $\pm U_Z$）",
                            r"只有 <strong>1 个门限 $U_T$</strong>（令 $u_+ = u_-$ 求出）",
                            r"灵敏度最高，但抗干扰能力差；正弦波输入可变为方波",
                        ],
                        [
                            r"<strong>滞回比较器</strong>（施密特触发器）",
                            r"<strong>正反馈</strong>（输出经电阻接同相端 $+$）",
                            r"$\pm U_{OM}$ 或 $\pm U_Z$",
                            r"有 <strong>2 个门限 $U_{T+}, U_{T-}$</strong>，回差宽度 $\Delta U_T = U_{T+} - U_{T-}$",
                            r"<strong>极强抗噪声能力</strong>；传输特性呈矩形“滞回环”；是矩形波发生器核心",
                        ],
                        [
                            r"<strong>窗口（双限）比较器</strong>",
                            r"两只单限比较器 + 二极管或门组合",
                            r"高电平（在窗口内/外）与低电平",
                            r"有上下界 $U_{RH}, U_{RL}$，检测 $u_i$ 是否落在区间 $(U_{RL}, U_{RH})$ 内",
                            r"过压/欠压报警、上下限合格检测",
                        ],
                    ],
                ),
            ],
        ),
        derivation(
            "姬清影“电压比较器三步万能解”（通吃一切反相/同相滞回比较器！）",
            [
                r"<strong>铁律前提：</strong>比较器工作在<strong>非线性饱和区</strong>，绝对<strong>没有虚短（$u_+ \ne u_-$）</strong>，输出只能取两个饱和常数 <strong>$+U_Z$（或 $+U_{OM}$）</strong> 与 <strong>$-U_Z$（或 $-U_{OM}$）</strong>；但因为理想运放输入阻抗仍无穷大，<strong>“虚断”（$i_+ = i_- = 0$）依然 100% 成立！</strong>",
                r"<strong>第 1 步（求两个输出饱和值 $u_{oH}, u_{oL}$）：</strong>看输出端有没有接稳压管：<br>• 无稳压管：直接取 $\pm U_{OM}$；<br>• 输出经限流电阻 $R$ 接双向稳压管 $D_Z$ 到地：取 $\pm (U_Z + U_D)$（若单稳压管则为 $+U_Z$ 与 $-U_D$，视方向而定！）。",
                r"<strong>第 2 步（列 $u_+ = u_-$ 临界翻转方程，求上门限 $U_{T+}$ 与下门限 $U_{T-}$）：</strong><br>利用<strong>虚断</strong>分别写出同相端电位 $u_+$ 和反相端电位 $u_-$ 关于 $u_i$ 和 $u_o$ 的表达式，令 <strong>$u_+ = u_-$</strong>：<br>• 将 $u_o = +U_Z$ 代入解出一个门限电压；<br>• 将 $u_o = -U_Z$ 代入解出另一个门限电压！（大的叫 $U_{T+}$，小的叫 $U_{T-}$，回差 $\Delta U_T = U_{T+} - U_{T-}$！）",
                r"<strong>第 3 步（定滞回环跳转方向——永远用“极端值 $u_i \to +\infty$”1 秒定位！）：</strong><br>别死背顺时针还是逆时针！直接设想 <strong>$u_i \to +\infty$</strong>：<br>• 若 $u_i$ 接在<strong>反相端 $(-)$</strong>：$u_i$ 极大时必有 $u_- \gt u_+ \implies u_o = -U_Z$（右下角在下方！），因此传输特性是<strong>反相滞回（上左→下右，顺时针转）</strong>！<br>• 若 $u_i$ 接在<strong>同相端 $(+)$</strong>：$u_i$ 极大时必有 $u_+ \gt u_- \implies u_o = +U_Z$（右上角在上方！），因此传输特性是<strong>同相滞回（下左→上右，逆时针转）</strong>！",
            ],
        ),
        diagram(
            "反相输入滞回比较器电路与传输特性曲线（带参考电压 $U_{REF}=0$）",
            r"""
   u_i ──────────(-)┌───┐                              u_o ▲
                    │ A ├──[R]──┬──► u_o (±U_Z)       +U_Z ├───────────►─┐
         ┌───────(+)└───┘       │                          │             │ (u_i 增大跨过 U_T+ 时下跳)
         │          │           ▼  双向稳压管 ±U_Z          ├────┬────────┼────► u_i
        [R1]       [R2]         ▲                         U_T-  0      U_T+
         │          │           │                          │    ▲        ▼
        ─┴─         └───────────┘                     -U_Z ├────┴◄────────────
                                                         (u_i 减小跌破 U_T- 时上跳)
   公式：u_+ = [R1/(R1+R2)]·u_o，令 u_- = u_+ 得：
         U_T+ = +[R1/(R1+R2)]·U_Z，  U_T- = -[R1/(R1+R2)]·U_Z
""",
            r"注意：如果把 $R_1$ 下端不是接地而是接基准电压 $U_{REF}$，用叠加定理写出 $u_+ = \frac{R_2}{R_1+R_2}U_{REF} + \frac{R_1}{R_1+R_2}u_o$，整个滞回环就会<strong>左右平移</strong>（中心点移到 $\frac{R_2}{R_1+R_2}U_{REF}$），但回差宽度 $\Delta U_T$ 保持不变！",
        ),
        example(
            "经典例题：带参考电压的同相滞回比较器（双门限求解 + 传输特性绘制）",
            r"同相输入滞回比较器：输入电压 $u_i$ 经 $R_1 = 10\text{k}\Omega$ 接运放同相端 $(+)$，输出端 $u_o$ 经限流电阻接双向稳压管限幅在 $\pm U_Z = \pm 6\text{V}$，并经反馈电阻 $R_2 = 20\text{k}\Omega$ 接回同相端 $(+)$；运放反相端 $(-)$ 接固定直流基准电压 $U_{REF} = +2\text{V}$。<br>（1）求该比较器的两个门限电压 $U_{T+}, U_{T-}$ 及回差电压 $\Delta U_T$；<br>（2）描述其电压传输特性 $u_o = f(u_i)$ 的跃变方向。",
            r"坚决执行三步万能解：虚断叠加写 $u_+$ → 令 $u_+ = u_- = U_{REF}$ 分别代入 $u_o = +6\text{V}$ 和 $-6\text{V}$ → 用 $u_i \to +\infty$ 判定方向！",
            [
                r"<strong>步骤 1（虚断叠加写 $u_+$ 与 $u_-$）：</strong><br>由虚断 $i_+ = 0$，同相端电位是 $u_i$ 和 $u_o$ 经 $R_1, R_2$ 的叠加分压：<br>$$u_+ = \frac{R_2}{R_1+R_2}u_i + \frac{R_1}{R_1+R_2}u_o = \frac{2}{3}u_i + \frac{1}{3}u_o$$<br>反相端直接接参考电源：$u_- = U_{REF} = 2\text{V}$。",
                r"<strong>步骤 2（令 $u_+ = u_-$ 求两个门限电压）：</strong><br>$$\frac{2}{3}u_i + \frac{1}{3}u_o = 2 \implies u_i = 3 - \frac{1}{2}u_o$$<br>• 当原输出处于 $u_o = -U_Z = -6\text{V}$ 时，输入向上升至翻转的<strong>上门限电压</strong>：<br>$$U_{T+} = 3 - \frac{1}{2}(-6) = 3 + 3 = +6\text{V}$$<br>• 当原输出处于 $u_o = +U_Z = +6\text{V}$ 时，输入向下降至翻转的<strong>下门限电压</strong>：<br>$$U_{T-} = 3 - \frac{1}{2}(+6) = 3 - 3 = 0\text{V}$$<br>回差电压：$\Delta U_T = U_{T+} - U_{T-} = 6 - 0 = 6\text{V}$！",
                r"<strong>步骤 3（极端值定跃变方向）：</strong><br>令 $u_i \to +\infty$，$u_+ \to +\infty \gt u_- \Rightarrow u_o = +6\text{V}$；令 $u_i \to -\infty \Rightarrow u_o = -6\text{V}$。<br>因此：① 当 $u_i$ 从负向增大跨过 <strong>$U_{T+} = +6\text{V}$</strong> 时，$u_o$ 由 $-6\text{V}$ <strong>向上跳变</strong>至 $+6\text{V}$；② 当 $u_i$ 从正向减小跌破 <strong>$U_{T-} = 0\text{V}$</strong> 时，$u_o$ 由 $+6\text{V}$ <strong>向下跳变</strong>至 $-6\text{V}$！（逆时针同相滞回环！）",
            ],
            r"细品神级细节：在同相滞回比较器中，<strong>$u_o = -6\text{V}$ 对应的是较高的上门限 $U_{T+} = +6\text{V}$</strong>，而 $u_o = +6\text{V}$ 对应的是较低的下门限 $U_{T-} = 0\text{V}$！因为正反馈输出为负时，需要输入端“更用力往正方向推”才能抵消负反馈拉力翻过去！不要想当然以为 $+U_Z$ 一定对应 $U_{T+}$，永远把两值代进去比大小！",
            tag="同相滞回易错母题",
        ),
        warn(
            "电压比较器三大失分陷阱",
            [
                r"<strong>千万不要在比较器里列“虚短 $u_+ = u_-$”求输出 $u_o$：</strong>$u_+ = u_-$ 仅仅在<strong>翻转的那一瞬间</strong>用来求门限电压 $U_T$！稳态时 $u_+ \ne u_-$，输出恒为饱和值！",
                r"<strong>双向稳压管 vs 单只稳压管的限幅值：</strong>双向稳压管对称限幅为 $\pm(U_Z + U_D)$（若题给理想稳压管 $U_D=0$ 或已含压降则直接写 $\pm U_Z$）；如果只有<strong>单只稳压管</strong>（例如阴极接输出、阳极接地），则正输出为 $+U_Z$，负输出为正向导通压降 <strong>$-0.7\text{V}$</strong>（不对称！）。",
                r"<strong>画输入输出波形时，务必先在 $u_i(t)$ 上画出两条水平虚线 $y=U_{T+}$ 和 $y=U_{T-}$：</strong>上升沿只看 $U_{T+}$ 交点翻转，下降沿只看 $U_{T-}$ 交点翻转，绝不乱跳！",
            ],
        ),
        tip(
            "姬清影速记口诀",
            r"<strong>“比较器无虚短、仍有虚断！先找限幅 $\pm U_Z$，令 $u_+=u_-$ 算双限，再令 $u_i$ 趋正无穷秒定跳变方向！”</strong>",
        ),
    ),
    section(
        "ae-ch6-s4",
        "7.4 矩形波、三角波与锯齿波发生器及周期公式推导",
        "必考大题与推导",
        intuition(
            "零基础直觉：怎么把刚刚学过的滞回比较器改造成一台自动“滴答滴答”吐方波和三角波的时钟源？",
            [
                p(
                    r"只需要在反相滞回比较器上加一个<strong>负反馈 $RC$ 充放电回路</strong>（把输出 $u_o$ 经电阻 $R$ 给接在反相端 $(-)$ 的电容 $C$ 充电）！看看这个自动永动机怎么转起来：<br>① 假设刚通电 $u_o = +U_Z$，于是输出电压通过电阻 $R$ 给电容 $C$ <strong>充电</strong>，反相端电位 $u_C$ 慢慢往上升；<br>② 一旦 $u_C$ 涨到撞上滞回比较器的上门限 $+U_T$，比较器<strong>啪的一声立刻翻脸</strong>变成 $u_o = -U_Z$！<br>③ 此时输出变负，反过来把电容 $C$ 往回<strong>放电（反向充电）</strong>，$u_C$ 慢慢往下掉；<br>④ 一旦 $u_C$ 跌破下门限 $-U_T$，比较器又<strong>啪的一声翻回 $+U_Z$</strong>！周而复始，输出端自动吐出精准的<strong>矩形波（方波）</strong>！"
                ),
                p(
                    r"再进一步：把滞回比较器输出的方波送进第 6 章的<strong>积分电路</strong>（方波积分=三角波），再把积分输出的三角波接回滞回比较器输入端形成大闭环——瞬间就同时得到<strong>精准对称方波 + 线性度完美的三角波</strong>！"
                ),
            ],
        ),
        formula(
            "矩形波发生器与三角波发生器核心周期/幅值公式（必背！）",
            [
                table(
                    ["波形发生器", "核心拓扑", "门限与幅值", "振荡周期 $T$ 与频率 $f$"],
                    [
                        [
                            r"<strong>矩形波发生器</strong>（单运放：反相滞回 + $RC$ 充放电）",
                            r"同相端 $R_1, R_2$ 正反馈，反相端 $R, C$ 充放电",
                            r"$u_o = \pm U_Z$<br>$U_{T\pm} = \pm \frac{R_1}{R_1+R_2} U_Z = \pm k U_Z$",
                            r"$T = 2RC \ln\left(1 + \frac{2R_1}{R_2}\right) = 2RC\ln\frac{1+k}{1-k}$<br>（其中 $k = \frac{R_1}{R_1+R_2}$）",
                        ],
                        [
                            r"<strong>占空比可调矩形波</strong>",
                            r"在 $RC$ 支路用两只反向二极管把充电电阻 $R_a$ 与放电电阻 $R_b$ 分开",
                            r"$u_o = \pm U_Z$",
                            r"$T_1 = R_a C\ln\left(1+\frac{2R_1}{R_2}\right)$，$T_2 = R_b C\ln\left(1+\frac{2R_1}{R_2}\right)$<br>占空比 $q = \frac{T_1}{T_1+T_2} = \frac{R_a}{R_a+R_b}$！",
                        ],
                        [
                            r"<strong>三角波发生器</strong>（双运放：同相滞回 + 反相积分）",
                            r"运放 $A_1$（同相滞回吐方波 $u_{o1}$）$\leftrightarrow$ 运放 $A_2$（反相积分吐三角波 $u_{o2}$）",
                            r"方波幅值 $\pm U_Z$<br>三角波幅值 <strong>$U_{o2m} = \frac{R_1}{R_2} U_Z$</strong>",
                            r"<strong>$T = \frac{4 R_1 R C}{R_2}$</strong>，$f = \frac{R_2}{4 R_1 R C}$<br>（线性斜坡，无需对数 $\ln$！）",
                        ],
                    ],
                ),
            ],
        ),
        derivation(
            r"大一《电路》一阶三要素法一步步推出矩形波周期 $T = 2RC\ln\left(1+\frac{2R_1}{R_2}\right)$",
            [
                r"回忆一阶 $RC$ 电路充放电万能三要素公式：$$u_C(t) = u_C(\infty) + \big[u_C(0^+) - u_C(\infty)\big]e^{-t/\tau}, \qquad \tau = RC$$",
                r"考察电容从下门限充电到上门限的<strong>半个周期 $T/2$</strong>（此时运放输出稳在 $u_o = +U_Z$，记分压比 $k = \frac{R_1}{R_1+R_2}$）：<br>• <strong>起始值：</strong>$u_C(0^+) = -U_T = -k U_Z$；<br>• <strong>稳态终值（假如不翻转一直充下去）：</strong>$u_C(\infty) = +U_Z$；<br>• <strong>到达翻转的终点值（$t = T/2$）：</strong>$u_C(T/2) = +U_T = +k U_Z$！",
                r"把三个值直接代入三要素公式：<br>$$+k U_Z = U_Z + (-k U_Z - U_Z)e^{-\frac{T}{2RC}}$$",
                r"两边同除以 $U_Z$ 并移项整理：<br>$$(1 + k)e^{-\frac{T}{2RC}} = 1 - k \implies e^{\frac{T}{2RC}} = \frac{1 + k}{1 - k}$$",
                r"两边取自然对数 $\ln$：<br>$$T = 2RC\ln\frac{1 + k}{1 - k}$$<br>再把 $k = \frac{R_1}{R_1+R_2}$ 代入 $\frac{1+k}{1-k} = \frac{R_1+R_2+R_1}{R_1+R_2-R_1} = 1 + \frac{2R_1}{R_2}$，彻底得证：$$T = 2RC\ln\left(1 + \frac{2R_1}{R_2}\right)$$",
                r"<strong>顺手两行推出三角波周期 $T = \frac{4R_1 RC}{R_2}$：</strong>在双运放三角波电路中，反相积分输入为恒压 $+U_Z$ 时，输出三角波以恒定斜率 $\left|\frac{\mathrm{d}u_{o2}}{\mathrm{d}t}\right| = \frac{U_Z}{RC}$ 直线变化；半个周期 $T/2$ 内，三角波从正峰 $+U_{o2m}$ 直线降到负谷 $-U_{o2m}$（总变化量 $2 U_{o2m} = 2\frac{R_1}{R_2} U_Z$）。由“时间 = 变化量 ÷ 斜率”：$$\frac{T}{2} = \frac{2\frac{R_1}{R_2}U_Z}{\frac{U_Z}{RC}} = \frac{2R_1 RC}{R_2} \implies T = \frac{4 R_1 R C}{R_2}$$ 如此丝滑，再也忘不掉！",
            ],
        ),
        example(
            "经典例题：占空比可调矩形波与三角波发生器综合计算（蓝圈 & 期末压轴）",
            r"（1）单运放矩形波发生器：$R_1 = R_2 = 10\text{k}\Omega$，$R = 10\text{k}\Omega$，$C = 0.1\,\mu\text{F}$，双向稳压管 $\pm U_Z = \pm 6\text{V}$。求电容电压 $u_C$ 的峰-峰值、矩形波周期 $T$ 及频率 $f$。（参考数据：$\ln 3 \approx 1.099$）<br>（2）双运放三角波发生器：同相滞回比较器 $R_1 = 10\text{k}\Omega$，$R_2 = 20\text{k}\Omega$，$\pm U_Z = \pm 6\text{V}$；反相积分器 $R = 50\text{k}\Omega$，$C = 0.01\,\mu\text{F}$。求三角波幅值 $U_{o2m}$ 及振荡频率 $f$。",
            r"第（1）问用矩形波对数周期公式；第（2）问用同相滞回门限（令 $u_+ = 0$ 得 $\frac{R_2}{R_1+R_2}u_{o2} + \frac{R_1}{R_1+R_2}(\pm U_Z) = 0 \implies U_{T\pm} = \pm \frac{R_1}{R_2}U_Z$）加线性斜坡法秒解！",
            [
                r"<strong>第（1）问（矩形波发生器）：</strong><br>• 门限电压：$U_{T\pm} = \pm \frac{R_1}{R_1+R_2} U_Z = \pm \frac{10}{20}\times 6 = \pm 3\text{V}$，故电容电压 $u_C$ 在 $-3\text{V}$ 与 $+3\text{V}$ 之间呈指数弧线充放电，峰-峰值为 $6\text{V}$。<br>• 时间常数：$RC = 10\text{k}\Omega \times 0.1\,\mu\text{F} = 1\text{ms}$。<br>• 周期与频率：$$T = 2RC\ln\left(1 + \frac{2R_1}{R_2}\right) = 2\times 1\text{ms}\times \ln(1 + 2) = 2\ln 3 \approx 2.20\text{ms}$$<br>$$f = \frac{1}{T} \approx \frac{1}{2.20\times 10^{-3}} \approx 455\text{Hz}$$",
                r"<strong>第（2）问（双运放三角波发生器）：</strong><br>• <strong>三角波幅值</strong>等于同相滞回比较器的翻转门限：$U_{o2m} = \frac{R_1}{R_2} U_Z = \frac{10}{20}\times 6 = 3\text{V}$！（注意：一定要满足 <strong>$R_1 \lt R_2$</strong> 否则门限超过 $U_Z$ 无法翻转！）<br>• <strong>周期与频率：</strong>$RC = 50\text{k}\Omega \times 0.01\,\mu\text{F} = 0.5\text{ms}$。<br>$$T = \frac{4 R_1 R C}{R_2} = \frac{4\times 10\times 0.5\text{ms}}{20} = 1.0\text{ms} \implies f = \frac{1}{1.0\text{ms}} = 1\text{kHz}$$",
            ],
            r"核验超级考点：观察第（1）与第（2）问的<strong>幅值与频率解耦特性</strong>——在双运放三角波发生器中，调节积分电阻 $R$ 或电容 $C$ <strong>只改变频率 $f$，完全不改变三角波幅值 $U_{o2m} = \frac{R_1}{R_2}U_Z$</strong>；而调节 $R_1$ 或 $R_2$ 会同时改变幅值和频率！",
            tag="高频压轴大题",
        ),
        warn(
            "非正弦波发生器三大易错坑",
            [
                r"<strong>把单运放矩形波里的电容波形 $u_C(t)$ 当成直线三角波：</strong>错！单运放矩形波的电容是经电阻接恒压充放电的，所以 $u_C(t)$ 是<strong>弯曲的指数曲线</strong>，只有把 $RC$ 换成<strong>运放恒流积分器</strong>（双运放结构）才能得到严格线性的三角波！",
                r"<strong>双运放三角波里用错滞回比较器类型：</strong>因为反相积分器带一个负号（反相），要使大闭环顺利往复翻转，滞回比较器<strong>必须用同相输入滞回比较器</strong>！",
                r"<strong>忘记锯齿波的本质：</strong>在三角波发生器里把积分器的正/负充电电阻用两只二极管拆成大小悬殊的 $R_a \ll R_b$（快充慢放或慢充快放），三角波瞬间变成<strong>锯齿波</strong>！",
            ],
        ),
        tip(
            "姬清影速记口诀",
            r"<strong>“单运放方波靠三要素，$T = 2RC\ln(1+2R_1/R_2)$；双运放三角用同相滞回配反相积分，幅值 $R_1/R_2$ 乘 $U_Z$，周期四倍 $R_1 RC$ 除 $R_2$！”</strong>",
        ),
    ),
]

AE_CH7_SECTIONS = [
    section(
        "ae-ch7-s1",
        "8.1 功率放大器分类（甲/乙/甲乙类）与交越失真消除",
        "必考概念与原理",
        intuition(
            "零基础直觉：前面学了那么多电压放大器，为什么不能直接拿来推喇叭，还要单开一章学“功率放大电路”？",
            [
                p(
                    r"前面的小信号放大器像“精算师”，只在乎把几毫伏的信号不失真地放大电压倍数，压根不管自己花了多少电（效率往往不到 $10\%$）；而功放像“大力士”，任务是把几十瓦甚至上百瓦的大功率狠狠推给 $8\,\Omega$ 的扬声器或电机！"
                ),
                p(
                    r"到了大信号领域，三极管电流和电压几乎贴着极限满幅摆动，<strong>小信号微变等效电路（$r_{be}$）彻底失效，必须改用图解法和能量守恒法分析</strong>！而且核心矛盾瞬间变成三个词：<strong>最大输出功率 $P_{om}$、最高转换效率 $\eta$、以及管子别烧掉（安全选管）</strong>！"
                ),
            ],
        ),
        principle(
            "一、甲类、乙类、甲乙类功放本质对比与交越失真成因",
            [
                table(
                    ["功放类型", "静态电流 $I_{CQ}$", r"单管导通角 $\theta$", r"理论最高效率 $\eta_{\max}$", "核心优缺点"],
                    [
                        [
                            r"<strong>甲类（Class A）</strong>",
                            r"很大（静态点在负载线正中）",
                            r"$360^\circ$（全周期始终导通）",
                            r"$25\%$（阻容）～ $50\%$（变压器）",
                            r"失真最小，但<strong>静态空转功耗极大</strong>，不发声也发烫，效率极低",
                        ],
                        [
                            r"<strong>乙类（Class B）</strong>",
                            r"<strong>$I_{CQ} = 0$</strong>（静态时彻底关断）",
                            r"$180^\circ$（只导通半个周期）",
                            r"<strong>$\frac{\pi}{4} \approx 78.5\%$</strong>",
                            r"不发声零功耗、效率极高；致命缺点是过零点存在<strong>交越失真</strong>！",
                        ],
                        [
                            r"<strong>甲乙类（Class AB，工程主流！）</strong>",
                            r"极小（仅几 $\text{mA}$ 微偏置）",
                            r"略大于 $180^\circ$",
                            r"接近 $78.5\%$",
                            r"<strong>既彻底消除了交越失真，又几乎保留了乙类的高效率！</strong>",
                        ],
                    ],
                ),
            ],
        ),
        diagram(
            "乙类互补对称功放（OCL）“交越失真”产生与甲乙类消除原理图解",
            r"""
                 +V_CC                             【乙类交越失真波形】
                   │                                u_o ▲   ╭─╮         ╭─╮
                 ┌─┘ T1 (NPN，只推正半周)                │  ╱   ╲       ╱   ╲
  u_i ───────────┼─► B1                            0 ───┼─╱─────╲─────╱─────╲───► t
                 │    E1──┬──► u_o ─► [R_L] ─ GND       │        ╰───╯       ╰───╯
                 │    E2──┘                         死区平段！(|u_i| < 0.7V 时两管同时截止！)
                 └─┐ T2 (PNP，只拉负半周)
                   │                               【甲乙类消除方案】
                 -V_EE                              在 B1 与 B2 之间串入【2 只正向二极管 D1, D2】
                                                    (或 U_BE 倍增电路)，使静态 U_B1B2 ≈ 1.4V，
                                                    刚好把两管发射结提前顶到 0.7V 导通门槛边缘！
""",
            r"<strong>交越失真的唯一物理原因：</strong>三极管发射结存在约 $0.5\sim 0.7\text{V}$ 的<strong>死区电压（开启电压）</strong>！在输入信号过零点附近（$|u_i| \lt 0.7\text{V}$）的死区缝隙里，NPN 管还没醒、PNP 管已经睡着，两管同时截止，输出波形在过零点出现难看的“平台阶”失真！",
        ),
        derivation(
            "甲乙类二极管偏置的“双重神效”：既消交越失真，又自动防热击穿！",
            [
                r"在 $T_1$(NPN) 基极和 $T_2$(PNP) 基极之间串联两只与功放管同材料（硅）的二极管 $D_1, D_2$（由上方恒流源或偏置电阻提供几毫安正向电流）。",
                r"<strong>效果 1（消除死区）：</strong>两只导通二极管提供约 $2\times 0.7 = 1.4\text{V}$ 的固定直流电位差 $U_{B1B2}$，正好平分给 $T_1$ 和 $T_2$ 的发射结（各占 $0.7\text{V}$），让两管静态时处于<strong>微导通的临界边缘</strong>！输入信号哪怕只有 $1\text{mV}$ 也能立刻接力放大，交越失真瞬间消失！",
                r"<strong>效果 2（热补偿防热失控）：</strong>功放管大电流发热升温时，$U_{BE}$ 会以 $-2\text{mV}/^\circ\text{C}$ 下降，若偏置电压不变会导致静态电流飙升烧管。把 $D_1, D_2$ 紧贴在功放管散热片上，温度升高时二极管压降也同步以 $-2\text{mV}/^\circ\text{C}$ 下降，<strong>精准抵消温漂、稳住静态电流！</strong>",
            ],
        ),
        example(
            "经典概念分析题：乙类 vs 甲乙类功放与 OCL / OTL 结构对比",
            r"（1）在互补对称乙类功率放大电路中，若发现输出正弦波形在<strong>过零点附近出现明显畸变（平直死区）</strong>，这种失真称为什么失真？其产生的根本原因是什么？列出两种工程消除方法。<br>（2）对比双电源 <strong>OCL</strong> 与单电源 <strong>OTL</strong> 互补功放：OTL 省去了负电源 $-V_{EE}$，代价是什么？静态时 OTL 两管发射极公共点 $K$ 的直流电位是多少？",
            r"紧扣“死区电压 → 交越失真 → 微正偏（二极管 / $U_{BE}$ 倍增电路）”以及“OCL 双电源直接耦合无电容 vs OTL 单电源必须加巨大输出电容 $C$”！",
            [
                r"<strong>第（1）问：</strong>称为<strong>交越失真</strong>。根本原因是三极管输入特性在 $0\sim U_{\text{on}}$（硅管约 $0.5\sim 0.7\text{V}$）之间存在<strong>死区非线性</strong>，纯乙类工作时两管在信号过零附近同时截止。消除方法：① 在两管基极间串入两只正向偏置二极管（或小电阻）建立微弱静态偏置电流（改为<strong>甲乙类</strong>）；② 引入 $U_{BE}$ 倍增电路并配合负反馈。",
                r"<strong>第（2）问：</strong>OTL（Output Transformerless，无输出变压器单电源功放）用单电源 $+V_{CC}$ 供电，静态时要求发射极公共中点 $K$ 的电位稳在 <strong>$U_{KQ} = \frac{1}{2}V_{CC}$</strong>；为了不让直流 $\frac{1}{2}V_{CC}$ 烧毁喇叭，必须在 $K$ 点与负载 $R_L$ 之间串联一只<strong>极大容量（几百～几千 $\mu\text{F}$）的输出耦合电容 $C$</strong>！它一方面隔直、另一方面在负半周充当 $T_2$ 的“临时电源”（电压恒为 $\frac{1}{2}V_{CC}$）。代价是：<strong>不能集成化、且低频响应变差！</strong>",
            ],
            r"记忆 OCL vs OTL 缩写：<strong>OCL = Output Capacitorless（无输出电容，双电源 $\pm V_{CC}$，低频可到 $0\text{Hz}$）</strong>；<strong>OTL = Output Transformerless（无输出变压器，单电源 $+V_{CC}$，带巨大输出电容）</strong>！",
            tag="必考简答与概念",
        ),
        warn(
            "功放概念易错细节",
            [
                r"<strong>别把交越失真和截止失真混为一谈：</strong>截止失真是单管共射波形的<strong>顶部（或底部）一侧被削平</strong>；交越失真是乙类互补功放波形在<strong>正负半周交界的零点处被拉平</strong>！",
                r"<strong>功放级电压放大倍数其实约等于 1：</strong>OCL/OTL 两只互补管都接成<strong>共集（射极跟随器）</strong>组态！所以它的核心任务是提供巨大的<strong>电流增益与功率增益</strong>（以及极低输出电阻驱动 $4\,\Omega/8\,\Omega$ 喇叭），电压放大交给前面的前置电压放大级完成！",
            ],
        ),
        tip(
            "姬清影速记口诀",
            r"<strong>“乙类效率高七八五，死区零点生交越；两管基间垫两管（二极管），变成甲乙消失真；OCL 双源无电容，OTL 单源中点半 $V_{CC}$！”</strong>",
        ),
    ),
    section(
        "ae-ch7-s2",
        "8.2 OCL / OTL 功放最大输出功率、效率与选管三指标完整推导",
        "必考计算大题",
        intuition(
            "零基础直觉：功放最反直觉的一个物理真相——管子发烫最厉害（最大管耗）的时刻，竟然不是声音开到最大的时候！",
            [
                p(
                    r"很多同学想当然地认为：“喇叭放得越响（输出功率 $P_o$ 最大），功放三极管一定越烫！”——<strong>大错特错！</strong>当输出正弦波幅值拉到满格 $U_{om} = V_{CC}$ 时，电源效率高达 $78.5\%$，绝大多数能量都送到喇叭里发声了；反而在输出幅值开到大约 <strong>$64\%$（即 $\frac{2}{\pi}V_{CC}$）</strong> 时，三极管自身消耗的热功率 $P_T$ 达到历史最高峰！所以选三极管散热规格（$P_{CM}$），必须按<strong>最恶劣热功率点 $0.2 P_{om}$</strong> 来校核！"
                ),
            ],
        ),
        formula(
            "OCL 与 OTL 功放核心计算公式与安全选管三指标（全书必背！）",
            [
                table(
                    ["计算指标", "双电源 OCL（理想 $U_{CES}=0$）", "双电源 OCL（计入饱和压降 $U_{CES}$）", r"单电源 OTL（仅把 $V_{CC}$ 换 $\frac{V_{CC}}{2}$！）"],
                    [
                        [
                            r"<strong>最大不失真输出功率 $P_{om}$</strong>",
                            r"$\frac{V_{CC}^2}{2 R_L}$",
                            r"<strong>$\frac{(V_{CC} - U_{CES})^2}{2 R_L}$</strong>",
                            r"$\frac{(\frac{1}{2}V_{CC} - U_{CES})^2}{2 R_L} = \frac{(V_{CC}-2U_{CES})^2}{8 R_L}$",
                        ],
                        [
                            r"<strong>电源供给平均功率 $P_V$</strong>（幅值 $U_{om}$）",
                            r"$\frac{2}{\pi}\cdot\frac{V_{CC} U_{om}}{R_L}$",
                            r"$\frac{2}{\pi}\cdot\frac{V_{CC}(V_{CC}-U_{CES})}{R_L}$（满幅时）",
                            r"$\frac{1}{\pi}\cdot\frac{V_{CC} U_{om}}{R_L}$",
                        ],
                        [
                            r"<strong>转换效率 $\eta = \frac{P_o}{P_V}$</strong>",
                            r"$\eta_{\max} = \frac{\pi}{4} \approx 78.5\%$",
                            r"$\eta_{\max} = \frac{\pi}{4}\cdot\frac{V_{CC}-U_{CES}}{V_{CC}}$",
                            r"$\eta_{\max} = \frac{\pi}{4}\cdot\frac{\frac{1}{2}V_{CC}-U_{CES}}{\frac{1}{2}V_{CC}}$",
                        ],
                        [
                            r"<strong>单管最大管耗 $P_{T1\max}$</strong>",
                            r"<strong>$\frac{V_{CC}^2}{\pi^2 R_L} \approx 0.2\,P_{om}$</strong>",
                            r"出现在 $U_{om} = \frac{2}{\pi}V_{CC} \approx 0.64 V_{CC}$ 时",
                            r"$\frac{V_{CC}^2}{4\pi^2 R_L} \approx 0.2\,P_{om(\text{OTL})}$",
                        ],
                        [
                            r"<strong>选管三指标（耐压、电流、功耗）</strong>",
                            r"$U_{(BR)CEO} \gt 2 V_{CC}$<br>$I_{CM} \gt \frac{V_{CC}}{R_L}$<br>$P_{CM} \gt 0.2 P_{om}$",
                            r"$U_{(BR)CEO} \gt 2 V_{CC}$<br>$I_{CM} \gt \frac{V_{CC}-U_{CES}}{R_L}$<br>$P_{CM} \gt 0.2 P_{om(\text{理想})}$",
                            r"$U_{(BR)CEO} \gt V_{CC}$<br>$I_{CM} \gt \frac{V_{CC}/2 - U_{CES}}{R_L}$<br>$P_{CM} \gt 0.2 P_{om(\text{OTL})}$",
                        ],
                    ],
                ),
            ],
        ),
        derivation(
            r"微积分一步步推导 $P_o$、$P_V$、$\eta_{\max}=78.5\%$ 及最大管耗 $0.2 P_{om}$（彻底打通任督二脉！）",
            [
                r"设 OCL 输出正弦电压 $u_o(t) = U_{om}\sin\omega t$（其中最大可能幅值 $U_{om\max} = V_{CC} - U_{CES}$，理想时等于 $V_{CC}$）：",
                r"<strong>1. 推导输出功率 $P_o$：</strong>负载有效电压 $U_o = \frac{U_{om}}{\sqrt{2}}$，故平均输出功率：$$P_o = \frac{U_o^2}{R_L} = \frac{U_{om}^2}{2 R_L} \implies P_{om} = \frac{(V_{CC} - U_{CES})^2}{2 R_L}$$",
                r"<strong>2. 推导双电源总消耗功率 $P_V$：</strong>正半周（$0\sim\pi$）$+V_{CC}$ 经 $T_1$ 流出半波正弦电流 $i_{c1} = \frac{U_{om}}{R_L}\sin\omega t$；负半周（$\pi\sim 2\pi$）$-V_{CC}$ 经 $T_2$ 流出完全对称的半波电流。两只电源合起来在整个周期内输出的平均电流就是一个全波整流正弦波的平均值：$$I_{V(\text{总平均})} = \frac{1}{\pi}\int_0^\pi \frac{U_{om}}{R_L}\sin\theta\,\mathrm{d}\theta = \frac{2}{\pi}\cdot\frac{U_{om}}{R_L}$$<br>电源电压为 $V_{CC}$，故总电源消耗功率为：$$P_V = V_{CC}\cdot I_{V(\text{总平均})} = \frac{2}{\pi}\cdot\frac{V_{CC} U_{om}}{R_L}$$",
                r"<strong>3. 推导最高效率 $\eta_{\max}$：</strong>$$\eta = \frac{P_o}{P_V} = \frac{U_{om}^2 / (2R_L)}{\frac{2}{\pi} V_{CC} U_{om} / R_L} = \frac{\pi}{4}\cdot\frac{U_{om}}{V_{CC}}$$<br>当 $U_{om} = V_{CC}$ 时达到理想极限 <strong>$\eta_{\max} = \frac{\pi}{4} \approx 78.5\%$</strong>！",
                r"<strong>4. 求导推出单管最大管耗 $P_{T1\max} \approx 0.2 P_{om}$：</strong>两只管子总损耗 $P_T = P_V - P_o = \frac{2}{\pi}\frac{V_{CC}U_{om}}{R_L} - \frac{U_{om}^2}{2R_L}$。把它当成关于 $U_{om}$ 的开口向下二次抛物线，求导令 $\frac{\mathrm{d}P_T}{\mathrm{d}U_{om}} = 0$：<br>$$\frac{2}{\pi}\frac{V_{CC}}{R_L} - \frac{U_{om}}{R_L} = 0 \implies U_{om} = \frac{2}{\pi} V_{CC} \approx 0.637 V_{CC}$$<br>代回求总最大管耗 $P_{T\max} = \frac{2}{\pi^2}\frac{V_{CC}^2}{R_L}$，平均每只管子占一半：$$P_{T1\max} = \frac{1}{2}P_{T\max} = \frac{V_{CC}^2}{\pi^2 R_L} = \frac{2}{\pi^2}\cdot\frac{V_{CC}^2}{2R_L} \approx 0.203\,P_{om} \approx 0.2\,P_{om}$$",
                r"<strong>5. 为什么 OCL 耐压要求 $U_{(BR)CEO} \gt 2V_{CC}$？</strong>当 $T_1$ 满幅饱和导通把输出点拉到 $+V_{CC}$ 时，处于截止状态的下管 $T_2$ 发射极在 $+V_{CC}$、集电极在 $-V_{CC}$，两端承受的反向压差高达 <strong>$(+V_{CC}) - (-V_{CC}) = 2V_{CC}$</strong>！",
            ],
        ),
        example(
            "经典例题：OCL 互补对称功放全套计算与选管校核（第 8 章期末压轴母题）",
            r"已知双电源 OCL 互补对称功放：$V_{CC} = 15\text{V}$，负载扬声器 $R_L = 8\,\Omega$，功放管饱和管压降 $U_{CES} = 1\text{V}$。设输入为足够大的正弦信号，求：<br>（1）电路的最大不失真输出功率 $P_{om}$；<br>（2）输出最大不失真功率时，直流电源提供的功率 $P_V$ 及电路效率 $\eta$；<br>（3）此时（输出最大功率时）每只功放管的管耗 $P_{T1}$；<br>（4）在整个工作范围内，每只功放管可能出现的最大管耗 $P_{T1\max}$ 及选管极限参数（$U_{(BR)CEO}, I_{CM}, P_{CM}$）。",
            r"特别警惕第（3）问与第（4）问的致命区别：第（3）问求的是“<strong>$U_{om}$ 最大那一刻</strong>的管耗 $\frac{1}{2}(P_V - P_{om})$”，第（4）问求的才是“<strong>最恶劣发热工况（$U_{om} = \frac{2}{\pi}V_{CC}$）</strong>时的最大管耗 $\frac{V_{CC}^2}{\pi^2 R_L}$”！",
            [
                r"<strong>第（1）问（最大不失真输出功率）：</strong>最大输出电压幅值 $U_{om} = V_{CC} - U_{CES} = 15 - 1 = 14\text{V}$。<br>$$P_{om} = \frac{(V_{CC} - U_{CES})^2}{2 R_L} = \frac{14^2}{2 \times 8} = \frac{196}{16} = 12.25\text{W}$$",
                r"<strong>第（2）问（满幅输出时的 $P_V$ 与效率 $\eta$）：</strong><br>$$P_V = \frac{2}{\pi}\cdot\frac{V_{CC}(V_{CC}-U_{CES})}{R_L} = \frac{2}{\pi}\cdot\frac{15 \times 14}{8} \approx 16.71\text{W}$$<br>$$\eta = \frac{P_{om}}{P_V} = \frac{12.25}{16.71} \approx 73.3\% \quad \left(\text{核验：}\frac{\pi}{4}\times\frac{14}{15} = 73.3\%\right)$$",
                r"<strong>第（3）问（最大输出功率时刻的单管管耗）：</strong><br>$$P_{T1} = \frac{P_V - P_{om}}{2} = \frac{16.71 - 12.25}{2} = 2.23\text{W}$$",
                r"<strong>第（4）问（单管最大可能管耗与选管三指标）：</strong><br>最恶劣管耗出现在 $U_{om} = \frac{2}{\pi}V_{CC} \approx 9.55\text{V}$（未到饱和，$U_{CES}$ 不参与截断！）：<br>$$P_{T1\max} = \frac{V_{CC}^2}{\pi^2 R_L} = \frac{15^2}{\pi^2 \times 8} \approx \frac{225}{78.96} \approx 2.85\text{W}$$<br>（注意 $2.85\text{W} \gt 2.23\text{W}$！选管必须按更大的 $2.85\text{W}$ 选！）<br>选管三指标：<br>• 耐压：$U_{(BR)CEO} \gt 2V_{CC} = 30\text{V}$；<br>• 最大电流：$I_{CM} \gt \frac{V_{CC}-U_{CES}}{R_L} = \frac{14}{8} = 1.75\text{A}$（按理想裕量可写 $\gt \frac{15}{8}=1.875\text{A}$）；<br>• 最大功耗：$P_{CM} \gt P_{T1\max} = 2.85\text{W}$。",
            ],
            r"如果把本题改为单电源 OTL（电源电压 $V_{CC} = 30\text{V}$），因为 $\frac{V_{CC}}{2} = 15\text{V}$，上述全部功率、效率、最大管耗和耐压指标数值<strong>完全一模一样</strong>！记住“OTL 的 $V_{CC}$ 相当于 OCL 的 $2V_{CC}$”！",
            tag="期末压轴必考",
        ),
        warn(
            "功放计算四大必防失分坑",
            [
                r"<strong>把“总管耗 $P_{T\max}$”当成“单管管耗 $P_{T1\max}$”：</strong>两只管子平摊热量！总最大管耗是 $0.4 P_{om}$，<strong>单管最大管耗才是 $0.2 P_{om} = \frac{V_{CC}^2}{\pi^2 R_L}$</strong>！",
                r"<strong>算 $P_{T1\max}$ 错代入 $(V_{CC}-U_{CES})^2$：</strong>最大管耗发生在 $U_{om} = 0.64 V_{CC}$ 的线性区间，离饱和还远着呢，所以分子是 <strong>$V_{CC}^2$</strong> 不是 $(V_{CC}-U_{CES})^2$！",
                r"<strong>忘记区分题目问“此时管耗”还是“最大管耗”：</strong>满幅输出时刻的管耗用 $\frac{1}{2}(P_V - P_{om})$；全工况最大管耗用 $\frac{V_{CC}^2}{\pi^2 R_L}$！",
                r"<strong>OCL 选管耐压漏乘 $2$：</strong>OCL 是双电源 $\pm V_{CC}$，截止管承受 <strong>$2V_{CC}$</strong>；OTL 是单电源 $+V_{CC}$，截止管承受 <strong>$V_{CC}$</strong>！",
            ],
        ),
        tip(
            "姬清影速记口诀",
            r"<strong>“OCL 最大功，$(V_{CC}-U_{CES})^2$ 除二 $R_L$；最高效七八五，最大管耗零点二（单管）；耐压双倍 $V_{CC}$，OTL 全把 $V_{CC}$ 减半算！”</strong>",
        ),
    ),
    section(
        "ae-ch7-s3",
        "8.3 直流稳压电源前半段：单相桥式整流与电容滤波电路",
        "必考计算与概念",
        intuition(
            r"零基础直觉：墙上插座是 $220\text{V}/50\text{Hz}$ 正弦交流电，手机充电器是怎么把它变成稳如直线的 $5\text{V}$ 直流电的？",
            [
                p(
                    r"一台经典线性直流稳压电源就像一条<strong>四道工序的流水线</strong>：① <strong>电源变压器</strong>把 $220\text{V}$ 降到合适的交流低压 $u_2$（有效值 $U_2$）；② <strong>整流电路</strong>用四只二极管搭成“立交桥”，把正负来回倒腾的交流电全部掰成单向脉动直流；③ <strong>滤波电路</strong>并联一只大水库一样的电解电容 $C$，把起伏不平的“馒头波”削峰填谷抚平；④ <strong>稳压电路</strong>最后把残留的微小波纹和电网/负载波动彻底锁死成绝对恒定的直流电压 $U_o$！"
                ),
            ],
        ),
        diagram(
            "直流电源四级流水线与单相桥式整流电容滤波波形演进",
            r"""
  220V AC ──►[变压器]──► u_2 (交流) ──►[桥式整流]──► 单向馒头波 ──►[电容滤波]──► 锯齿直流 ──►[稳压器]──► 恒定 U_o
             (降压)      峰值 √2·U2     平均 0.9·U2     (脉动大)      有载≈1.2·U2   (较平滑)    (稳如直线)

  【单相桥式整流四管接力路径】
   • u_2 正半周（上正下负）：D1、D3 导通，D2、D4 截止 → 电流自上而下流过 R_L！
   • u_2 负半周（上负下正）：D2、D4 导通，D1、D3 截止 → 电流依然自上而下流过 R_L！
   • 任意时刻两管导通、两管截止；截止管承受的最大反向电压 U_RM = √2·U2！
""",
            r"注意桥式整流四只二极管的画法检查：<strong>交流输入端两侧必须是一阴一阳（一进一出），直流输出正极接两只阴极（共阴极），直流输出负极接两只阳极（共阳极）！</strong>",
        ),
        formula(
            "单相桥式整流（纯阻 vs 电容滤波）核心定量公式对照表（必背！）",
            [
                table(
                    ["工作状态", "输出直流电压平均值 $U_o$", "每只二极管平均电流 $I_D$", "二极管最高反向电压 $U_{RM}$", "工程参数与备注"],
                    [
                        [
                            r"<strong>单相半波整流</strong>（纯电阻）",
                            r"$0.45\,U_2$",
                            r"$I_L = \frac{0.45\,U_2}{R_L}$",
                            r"$\sqrt{2}\,U_2$",
                            r"只利用半周期，纹波大、效率低",
                        ],
                        [
                            r"<strong>单相桥式整流</strong>（纯电阻无滤波）",
                            r"<strong>$0.9\,U_2$</strong>",
                            r"<strong>$\frac{1}{2} I_L$</strong>（两对轮流导通）",
                            r"<strong>$\sqrt{2}\,U_2$</strong>",
                            r"输出脉动频率为 $2f = 100\text{Hz}$",
                        ],
                        [
                            r"<strong>桥式整流 + 电容滤波（空载 $R_L=\infty$）</strong>",
                            r"<strong>$\sqrt{2}\,U_2 \approx 1.414\,U_2$</strong>",
                            r"$0$",
                            r"$\sqrt{2}\,U_2$",
                            r"电容充到峰值 $\sqrt{2}U_2$ 后无处放电，电压锁死在峰值！",
                        ],
                        [
                            r"<strong>桥式整流 + 电容滤波（正常带载）</strong>",
                            r"<strong>$\approx 1.2\,U_2$</strong>",
                            r"$\frac{1}{2} I_L$（但导通角小、<strong>冲击电流极大！</strong>）",
                            r"$\sqrt{2}\,U_2$",
                            r"要求滤波时间常数 <strong>$R_L C \ge (3\sim 5)\frac{T}{2}$</strong>（$50\text{Hz}$ 时 $\frac{T}{2}=10\text{ms}$）",
                        ],
                    ],
                ),
            ],
        ),
        derivation(
            "一步步推导 $0.9 U_2$ 的来历 & 电容滤波的三大故障现象速查（必考选择/填空！）",
            [
                r"<strong>1. 推导纯阻桥式整流 $U_o = 0.9 U_2$：</strong>设变压器副边电压 $u_2(t) = \sqrt{2}U_2\sin\omega t$，全波整流后在一个半周期 $[0, \pi]$ 上求积分平均：$$U_o = \frac{1}{\pi}\int_0^\pi \sqrt{2}U_2\sin\theta\,\mathrm{d}\theta = \frac{2\sqrt{2}}{\pi} U_2 \approx 0.9003\,U_2$$",
                r"<strong>2. 电容滤波后为什么二极管冲击电流大且导通角小于 $180^\circ$？</strong><br>因为电容上平时已经维持着接近 $1.2 U_2$ 的高电压，只有当交流正弦波瞬时值 $|u_2(t)|$ <strong>高于电容残存电压 $u_C$</strong> 的波峰附近极短时间内，二极管才会正偏导通给电容猛冲电！其余绝大部分时间二极管反偏截止（导通角远小于 $180^\circ$），但为了在极短时间补足整个周期流给负载的电荷，导通瞬间的峰值冲击电流非常大，因此选管额定电流 $I_{FM}$ 必须留足 $2\sim 3$ 倍裕量！",
                r"<strong>3. 桥式整流电容滤波四大故障输出电压速判（期末送分选择！）：</strong><br>• <strong>正常带载：</strong>$U_o \approx 1.2\,U_2$；<br>• <strong>滤波电容 $C$ 开路（脱焊）：</strong>退化为纯阻桥式整流 → <strong>$U_o \approx 0.9\,U_2$</strong>；<br>• <strong>负载 $R_L$ 开路（空载）：</strong>电容充到峰值不放电 → <strong>$U_o = \sqrt{2}\,U_2 \approx 1.41\,U_2$</strong>；<br>• <strong>桥路中任意一只二极管开路：</strong>变成单相半波整流+电容滤波 → <strong>$U_o \approx 1.0\,U_2$</strong>（若同时无电容则是 $0.45\,U_2$）；<br>• <strong>任意一只二极管接反或击穿短路：</strong>半周直接把变压器副边短路 → <strong>烧毁二极管和变压器！</strong>",
            ],
        ),
        example(
            "经典例题：单相桥式整流电容滤波故障排查与参数选型",
            r"单相桥式整流电容滤波电路，交流电网频率 $f = 50\text{Hz}$，变压器副边电压有效值 $U_2 = 20\text{V}$，负载电阻 $R_L = 100\,\Omega$。<br>（1）正常工作时输出直流电压 $U_o$ 约多少？滤波电容 $C$ 至少应选多大（取 $R_L C = 4\cdot\frac{T}{2}$）？<br>（2）求正常工作时每只整流二极管的平均电流 $I_D$ 和最高反向电压 $U_{RM}$；<br>（3）若用直流电压表测得输出电压突然分别变为 $28.3\text{V}$ 或 $18\text{V}$，各自对应什么故障？",
            r"牢记三个神奇系数：<strong>$1.2 U_2$（正常带载）、$0.9 U_2$（电容断路）、$1.414 U_2$（负载开路）</strong>！",
            [
                r"<strong>第（1）问（正常电压与电容选值）：</strong><br>• 正常输出电压：$U_o \approx 1.2 U_2 = 1.2 \times 20 = 24\text{V}$；<br>• 电网周期 $T = \frac{1}{50\text{Hz}} = 20\text{ms}$，半周期 $\frac{T}{2} = 10\text{ms}$。<br>由 $R_L C = 4 \times 10\text{ms} = 40\text{ms} \implies C = \frac{40\times 10^{-3}}{100} = 400\,\mu\text{F}$（工程标称选 $470\,\mu\text{F}$，耐压须大于 $\sqrt{2}U_2 = 28.3\text{V}$，选 $50\text{V}$ 电解电容！）。",
                r"<strong>第（2）问（二极管选管指标）：</strong><br>• 负载直流电流：$I_L = \frac{U_o}{R_L} = \frac{24}{100} = 0.24\text{A} = 240\text{mA}$；<br>• 每只二极管平均电流：$I_D = \frac{1}{2} I_L = 120\text{mA}$；<br>• 最高反向电压：$U_{RM} = \sqrt{2}U_2 \approx 28.3\text{V}$。",
                r"<strong>第（3）问（故障诊断）：</strong><br>• 测得 $28.3\text{V} = \sqrt{2}\times 20\text{V}$ → <strong>负载 $R_L$ 开路（空载）</strong>！<br>• 测得 $18\text{V} = 0.9\times 20\text{V}$ → <strong>滤波电容 $C$ 开路（失效）</strong>！",
            ],
            r"补充故障：如果实测输出电压跌到 $9\text{V} = 0.45\times 20\text{V}$，说明<strong>电容 $C$ 开路的同时还有一只整流二极管开路</strong>，彻底退化成了纯阻半波整流！",
            tag="高频必考计算+排故",
        ),
        warn(
            "整流滤波必防三坑",
            [
                r"<strong>电容选太大也有害：</strong>滤波电容 $C$ 越大，输出纹波确实越小，但充电导通角变得极窄、二极管冲击峰值电流极大，容易在开机瞬间烧毁整流管！",
                r"<strong>电解电容正负极绝不能接反：</strong>接反会剧烈发热鼓包甚至爆炸！",
                r"<strong>全波整流（中心抽头双管）耐压是 $2\sqrt{2}U_2$，桥式四管耐压才是 $\sqrt{2}U_2$：</strong>不要把两者的 $U_{RM}$ 搞混！",
            ],
        ),
        tip(
            "姬清影速记口诀",
            r"<strong>“半波零四五、全桥零点九；加上大电容，带载一点二、空载根号二（一点四一四）；桥式耐压根二倍，一管开路降一档，接反短地必冒烟！”</strong>",
        ),
    ),
    section(
        "ae-ch7-s4",
        "8.4 串联型线性稳压电路与三端集成稳压器（78xx / LM317）",
        "期末必考大题",
        intuition(
            r"零基础直觉：经过电容滤波的 $24\text{V}$ 还有些波纹，电网电压还会 $\pm 10\%$ 波动，稳压电路怎么把它死死钉在精准的 $12.00\text{V}$？",
            [
                p(
                    r"<strong>串联型线性稳压电路，本质上就是我们在第 5 章学过的“电压串联负反馈”加上第 6 章的“同相比例运放”！</strong>"
                ),
                p(
                    r"想象家里水塔水压忽大忽小（整流输入 $U_I$ 波动），你在水管上装了一个电动调节阀（<strong>串联调整管 $T$</strong>），再派一个眼睛盯着水龙头水压的督察（<strong>运放比较放大 + 稳压管基准 $U_Z$</strong>）：一旦发现输出 $U_O$ 企图偏高哪怕 $0.01\text{V}$，督察立刻把阀门 $T$ 关小一点（增大管压降 $U_{CE}$ 把多余电压吃掉），把 $U_O$ 拽回 $12.00\text{V}$！而 <strong>W78xx / LM317 三端集成稳压器</strong>，就是厂家把这套完整闭环集成在一块只有 3 只脚的黑疙瘩芯片里！"
                ),
            ],
        ),
        principle(
            "一、串联型线性稳压电路四大组成与输出电压调节公式",
            [
                diagram(
                    "带集成运放的串联型线性稳压电源结构图（核心必考！）",
                    r"""
                         调整管 T (发射极输出，工作在放大区)
   滤波输入 U_I ───────┬───────C   E───────┬──────┬───► 稳定输出 U_O
                       │        \ /        │      │
                      [R]       ─┴─ B     [R1]    │
                       │         ▲         │      │
                       ├──►(+)┌──┴──┐     [R_W]   │ (滑动端接反相端 -)
                       │      │  A  │      ├───┐  │
                       ▼ D_Z  │     │      │   │ [R_L]
                      (U_Z)   └──┬──┘     [R2] │  │
                       │      (-)└─────────┼───┘  │
                      ─┴─                 ─┴─    ─┴─  GND

   ★ 一眼看穿本质：把 T 看成运放的扩流射随级，整块电路就是【同相比例运算电路】！
     虚短 u_- = u_+ = U_Z  ⇒  U_O = [1 + R_上 / R_下] · U_Z ！
""",
                    r"四大组成缺一不可：① <strong>调整管 $T$</strong>（串联在主回路吃掉多余压降 $U_{CE} = U_I - U_O$）；② <strong>基准电压电路</strong>（$R, D_Z$ 提供稳定 $U_Z$）；③ <strong>取样电阻网络</strong>（$R_1, R_W, R_2$ 按比例采样 $U_O$）；④ <strong>比较放大电路</strong>（运放 $A$ 放大误差驱动 $T$）。",
                ),
                formula(
                    "串联稳压输出范围、调整管功耗校验与 78xx / LM317 经典应用公式",
                    [
                        ul(
                            [
                                r"<strong>1. 串联型可调稳压输出范围（$R_W$ 滑到最上端得 $U_{O\min}$，滑到最下端得 $U_{O\max}$！）：</strong>$$U_{O\min} = \left(1 + \frac{R_1}{R_W + R_2}\right) U_Z, \qquad U_{O\max} = \left(1 + \frac{R_1 + R_W}{R_2}\right) U_Z$$",
                                r"<strong>2. 调整管最恶劣热功耗校验（必考！）：</strong>当电网电压最高（$U_{I\max}$）、输出电压调到最低（$U_{O\min}$）且负载电流最大（$I_{L\max}$）时，调整管管压降最大、发热最狠：$$U_{CE\max} = U_{I\max} - U_{O\min}, \qquad P_{T\max} = (U_{I\max} - U_{O\min})\,I_{L\max} \lt P_{CM}$$同时为保证调整管不进入饱和区，最小压差须满足 $U_{I\min} - U_{O\max} \ge U_{CES}$（一般取 $2\sim 3\text{V}$）！",
                                r"<strong>3. 三端固定稳压器 W78xx（正输出）/ W79xx（负输出）：</strong><br>• 命名密码：7805 = $+5\text{V}$，7812 = $+12\text{V}$，7912 = $-12\text{V}$；压差一般要求 $U_I - U_O \ge 2\sim 3\text{V}$。<br>• <strong>78xx 扩压电路（在公共端 2 脚垫电阻 $R_2$，输出 3 与 2 脚之间接 $R_1$）：</strong>$$U_O = U_{XX}\left(1 + \frac{R_2}{R_1}\right) + I_Q R_2 \approx U_{XX}\left(1 + \frac{R_2}{R_1}\right)$$（其中 $U_{XX}$ 为 3 脚与 2 脚间固定基准压降，$I_Q$ 为静态工作电流，若在 2 脚前加电压跟随器可彻底消去 $I_Q R_2$ 项！）。<br>• <strong>78xx 恒流源电路（负载接 2 脚与地之间，3 与 2 脚跨接电阻 $R$）：</strong>$$I_O = \frac{U_{XX}}{R} + I_Q \approx \frac{U_{XX}}{R}$$",
                                r"<strong>4. 三端可调稳压器 LM317 / W117：</strong>输出脚与调整脚之间维持极精准基准电压 <strong>$U_{REF} = 1.25\text{V}$</strong>（且调整脚电流极小仅 $50\,\mu\text{A}$ 可忽略），故输出电压：$$U_O \approx 1.25\left(1 + \frac{R_2}{R_1}\right)\;\text{(V)}$$",
                            ]
                        ),
                    ],
                ),
            ],
        ),
        derivation(
            "为什么电位器滑到“最上面”输出反而“最小”？（零基础一秒顿悟，永不写反！）",
            [
                r"由运放虚短，无论滑动头怎么滑，滑动头对地电位永远被死死钉在 <strong>$u_- = U_Z$</strong>！",
                r"输出电压 $U_O$ 经整个取样串分压，下臂电阻（滑动头到地）永远分到 $U_Z$，故 $U_O = \frac{R_{\text{总}}}{R_{\text{下}}}\,U_Z$！",
                r"• 当滑动头滑到<strong>最上端</strong>时，下臂电阻 $R_{\text{下}} = R_W + R_2$ 达到<strong>最大</strong>，分母最大 → 输出电压 <strong>$U_O$ 最小（$U_{O\min}$）</strong>！<br>• 当滑动头滑到<strong>最下端</strong>时，下臂电阻 $R_{\text{下}} = R_2$ 达到<strong>最小</strong>，分母最小 → 输出电压 <strong>$U_O$ 最大（$U_{O\max}$）</strong>！",
                r"（类比：把一个水桶举到滑动头高度必须正好等于 $U_Z$；滑动头越靠桶顶，桶底到桶顶总高度 $U_O$ 越矮；滑动头越靠桶底，总高度 $U_O$ 必须越高！）",
            ],
        ),
        example(
            "经典例题：串联型可调稳压电路输出范围、调整管功耗与 7805 扩压计算（蓝圈 & 第 8 章压轴）",
            r"（1）运放串联型稳压电路中，基准稳压管 $U_Z = 6\text{V}$，取样网络从上到下依次为 $R_1 = 1\text{k}\Omega$、电位器 $R_W = 2\text{k}\Omega$、$R_2 = 1\text{k}\Omega$；输入滤波电压变化范围 $U_I \in [26\text{V},\; 32\text{V}]$，最大负载电流 $I_{L\max} = 0.5\text{A}$。求：① 输出电压可调范围 $[U_{O\min}, U_{O\max}]$；② 调整管可能承受的最大管压降 $U_{CE\max}$ 和最大功耗 $P_{T\max}$。<br>（2）用一只 W7805 三端稳压器（$U_{XX}=5\text{V}$，静态电流 $I_Q = 5\text{mA}$）接成扩压电路：$R_1 = 250\,\Omega$（接在输出 3 脚与公共 2 脚之间），$R_2 = 500\,\Omega$（接在公共 2 脚与地之间）。求实际输出电压 $U_O$。",
            r"第（1）问用“下臂大→$U_O$ 小，下臂小→$U_O$ 大”秒算范围，再抓最恶劣工况（最高 $U_I$ 配最低 $U_O$）校核调整管功耗；第（2）问注意题干给了 $I_Q = 5\text{mA}$，绝不能漏掉 $I_Q R_2$ 项！",
            [
                r"<strong>第（1）问 ①（输出电压范围）：</strong><br>总取样电阻 $R_{\text{总}} = R_1 + R_W + R_2 = 1 + 2 + 1 = 4\text{k}\Omega$。<br>• 滑到最上端（$R_{\text{下}} = R_W + R_2 = 3\text{k}\Omega$）：$$U_{O\min} = \frac{4\text{k}}{3\text{k}} \times 6 = 8\text{V}$$<br>• 滑到最下端（$R_{\text{下}} = R_2 = 1\text{k}\Omega$）：$$U_{O\max} = \frac{4\text{k}}{1\text{k}} \times 6 = 24\text{V}$$<br>故输出电压可调范围为 <strong>$8\text{V} \sim 24\text{V}$</strong>！（检查压差裕量：$U_{I\min} - U_{O\max} = 26 - 24 = 2\text{V} \ge U_{CES}$，可正常稳压！）",
                r"<strong>第（1）问 ②（调整管最恶劣参数）：</strong><br>当 $U_I = U_{I\max} = 32\text{V}$ 且 $U_O = U_{O\min} = 8\text{V}$ 时管压降最大：<br>$$U_{CE\max} = 32 - 8 = 24\text{V}$$<br>$$P_{T\max} \approx U_{CE\max} \cdot I_{L\max} = 24\text{V} \times 0.5\text{A} = 12\text{W}$$（必须给调整管配散热片，选管 $P_{CM} \gt 12\text{W}$！）",
                r"<strong>第（2）问（W7805 扩压精确计算）：</strong><br>流过 $R_1$ 的电流 $I_1 = \frac{U_{XX}}{R_1} = \frac{5\text{V}}{250\,\Omega} = 20\text{mA}$；<br>流过 $R_2$ 的电流等于 $I_1$ 加上芯片 2 脚吐出的静态电流 $I_Q$：$I_2 = I_1 + I_Q = 20 + 5 = 25\text{mA}$；<br>因此输出电压：$$U_O = U_{XX} + I_2 R_2 = 5 + 25\text{mA}\times 500\,\Omega = 5 + 12.5 = 17.5\text{V}$$（核验公式：$5\times(1+\frac{500}{250}) + 5\text{mA}\times 500\,\Omega = 15 + 2.5 = 17.5\text{V}$！）",
            ],
            r"细看第（2）问坑点：如果漏算了 $I_Q R_2 = 2.5\text{V}$，误差高达 $14\%$！所以凡是题干给出了 $I_Q$（如 $5\text{mA}$），必须加上 $I_Q R_2$；若改用 LM317，因调整脚电流仅 $50\,\mu\text{A}$ 可放心忽略！",
            tag="期末必考大题",
        ),
        warn(
            "稳压电路四大易错细节",
            [
                r"<strong>把调整管 $U_{O\min}$ 和 $U_{O\max}$ 算反：</strong>永远检查滑到最上端时 $u_-$ 离 $U_O$ 最近，所以 $U_O$ 最小！",
                r"<strong>78xx 输入端小电容 $C_i$（约 $0.33\,\mu\text{F}$）与输出端小电容 $C_o$（约 $0.1\,\mu\text{F}$）的作用别混：</strong>$C_i$ 用来<strong>抵消输入长引线电感效应、防止高频自激振荡</strong>；$C_o$ 用来<strong>改善瞬态负载响应、滤除高频噪声</strong>（不是主滤波大电容！）。",
                r"<strong>稳压反馈的极性必须接成负反馈：</strong>若题目给的串联稳压电路误把取样电压接在运放同相端 $(+)$ 而基准接反相端 $(-)$，先用瞬时极性法检查 $U_O\uparrow \to u_- \uparrow \to u_{bT}\downarrow \to U_O\downarrow$，确认是不是负反馈！",
            ],
        ),
        tip(
            "姬清影速记口诀",
            r"<strong>“串联稳压同相放，上滑压小下滑大；最烫工况高入低出满负载；78 正压 79 负，扩压别忘 $I_Q R_2$，317 基准一点二五伏！”</strong>",
        ),
    ),
]
