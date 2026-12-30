# -*- coding: utf-8 -*-
"""Signals & Systems study guide sections: Chapter 8 (ch=6) and Chapter 9 (ch=7)."""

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
        "ss-ch6-s1",
        "8.1–8.2 DSB-SC 同步解调 vs 标准 AM 包络解调",
        "核心对比",
        intuition(
            "零基础物理直觉：为什么广播电台宁可“烧电浪费功率”也要发 AM？",
            [
                r"在无线电通信里，把低频基带信号 $x(t)$ 乘以高频载波 $\cos(\omega_c t)$ 搬到高频天线上发射出去，就是<strong>抑制载波双边带调制（DSB-SC）</strong>。它几乎不浪费一丝发射功率，但有个致命缺点：接收端必须生成一根和发送端<strong>频率一模一样、相位一分不差</strong>的本地载波来做同步解调！如果本地载波相位偏了 $90^\circ$，解调输出直接乘以 $\cos(90^\circ)=0$ 彻底死机！想做到严丝合缝的同步，收音机里得装昂贵复杂的锁相环电路。",
                r"老式 AM 广播工程师想出了一个天才的商业权衡：全城有 100 万台收音机，但发射塔只有 1 座！不如在发射塔这里把基带信号整体往上抬高一个大直流偏置 $A$（保证 $A+x(t)\ge 0$ 永远在横轴上方），再乘载波发出 <strong>标准 AM 信号 $y(t)=[A+x(t)]\cos(\omega_c t)$</strong>！你看它的波形轮廓（包络）——上面那条外轮廓线长得和 $A+x(t)$ 一模一样，永不翻折交叉！于是 100 万台廉价收音机根本不需要昂贵的同步载波，只需要<strong>1 个二极管 + 1 个电容电阻（包络检波器）</strong>，像用铅笔描外轮廓一样就把语音轻松抠出来了！代价仅仅是那 1 座发射塔多花点电费发一个不带信息的纯载波 $A\cos(\omega_c t)$。",
            ],
        ),
        principle(
            "核心比较：DSB-SC vs 标准 AM、相位误差效应与包络检波设计",
            [
                r"<strong>DSB-SC 同步解调对载波误差的极端敏感性（课件 P13–14 必考推导！）</strong>：若发送端载波 $\cos(\omega_c t+\theta_c)$ 与接收端本地载波 $\cos(\omega_c t+\varphi_c)$ 存在相位差 $\Delta\phi=\theta_c-\varphi_c$，则低通滤波后恢复的信号会衰减为 $x(t)\cos(\Delta\phi)$（假设低通增益 $2$）；当 <strong>$\Delta\phi=\pm\frac{\pi}{2}$ 时输出完全消失</strong>！若存在微小频偏 $\Delta\omega$，则输出乘以慢变余弦 $\cos(\Delta\omega t)$，声音忽大忽小产生周期性衰落。",
                r"<strong>标准 AM 调制指数 $m$ 的黄金折衷</strong>：定义调制指数 $m=\frac{|x(t)|_{\max}}{A}$。欲使包络 $A+x(t)\ge 0$ 不发生过调制翻折失真，必须满足 <strong>$A\ge |x(t)|_{\max}$ 即 $0\lt m\le 1$</strong>。$m$ 越小，发射功率越大量浪费在无用载波上；$m$ 太接近 $1$ 则稍有噪声就会过调制失真；因此实际广播工程折衷常取 <strong>$m\approx 0.5\sim 0.8$</strong>。",
                r"<strong>半波整流 RC 包络检波的时间常数 $RC$ 条件（必考填空！）</strong>：二极管单向导通给电容充电紧跟载波波峰，随后经电阻放电等待下一个载波波峰。必须满足 <strong>$\frac{1}{f_c}\le RC\le\frac{1}{f_M}$</strong>（等价 $\frac{1}{\omega_c}\ll RC\ll\frac{1}{\omega_M}$）：$RC$ 不能太小（否则没等下一个载波波峰电压就掉太狠，高频锯齿纹波太大），也不能太大（否则放不完电，跟不上基带包络的快速下降，产生对角削波失真）！",
            ],
        ),
        table(
            ["对比维度", "抑制载波双边带（DSB-SC）", "标准带载波调幅（AM）"],
            [
                [r"<strong>已调信号表达式</strong>", r"$y(t)=x(t)\cos(\omega_c t)$", r"$y(t)=[A+x(t)]\cos(\omega_c t)$（要求 $A\ge |x(t)|_{\max}$）"],
                [r"<strong>调制指数与功率效率</strong>", r"无载波分量，<strong>功率利用率高（100% 载信息）</strong>", r"$m=\frac{|x(t)|_{\max}}{A}\in(0,1]$（折衷 $0.5\sim 0.8$）；载波浪费大量发射功率"],
                [r"<strong>频谱带宽</strong>", r"$2\omega_M$（以 $\pm\omega_c$ 为中心的上下双边带）", r"$2\omega_M$（比 DSB-SC 多出 $\pm\omega_c$ 处两根面积 $\pi A$ 的载波冲激）"],
                [r"<strong>解调方式</strong>", r"<strong>同步解调</strong>（乘同频同相载波 + LPF，$\omega_M\lt W\lt 2\omega_c-\omega_M$）", r"<strong>非同步包络检波</strong>（二极管半波整流 + RC 低通，再隔直去 $A$）"],
                [r"<strong>典型应用场景</strong>", r"点对点专用通信（收发数量相当，可配锁相环）", r"<strong>大众广播通信</strong>（一发多收，大幅压低百万接收机成本）"],
            ],
        ),
        diagram(
            "AM 半波整流 RC 包络检波电路与时间常数 RC 约束",
            r"""
   标准 AM 信号               二极管(半波整流)             RC 低通包络提取
   y(t)=[A+x(t)]cos(wc*t)   ----|>|----+--------+---------> 近似 A + x(t)
                                       |        |            (再经隔直电容得 x(t))
                                      === C    [ ] R
                                       |        |
                            -----------+--------+---------  GND

   充放电节奏铁律:  载波周期 (1/fc)  <=  RC  <=  基带最短周期 (1/fM)
                    (滤平高频锯齿)           (跟得上包络变化)
""",
            "当 A < |x(t)|max（即 m > 1 过调制）时，包络线穿过零轴翻折，二极管只能检出 |A+x(t)| 造成严重失真！",
        ),
        formula(
            "DSB-SC 载波相位误差公式与标准 AM 核心参数",
            [
                r"<strong>DSB-SC 相位差 $\Delta\phi=\theta_c-\varphi_c$ 解调公式</strong>：$$w(t)=x(t)\cos(\omega_c t+\theta_c)\cos(\omega_c t+\varphi_c)=\frac{1}{2}x(t)\cos(\Delta\phi)+\frac{1}{2}x(t)\cos(2\omega_c t+\theta_c+\varphi_c)$$",
                r"<strong>标准 AM 调制指数与 RC 检波范围</strong>：$$m = \frac{|x(t)|_{\max}}{A} \in (0, 1], \qquad \frac{1}{f_c} \le RC \le \frac{1}{f_M}$$",
            ],
        ),
        derivation(
            "一步步严格推导：DSB-SC 相位误差与频偏影响（课件 P13–14 原推导）",
            [
                r"设已调信号 $y(t)=x(t)\cos(\omega_c t+\theta_c)$，其中 $x(t)$ 带限于 $\omega_M\lt\omega_c$。接收端本地解调载波为 $c_2(t)=\cos(\omega_c t+\varphi_c)$（相位偏差 $\Delta\phi=\theta_c-\varphi_c$）。",
                r"<strong>第一步（相乘并用积化和差）</strong>：$$w(t)=y(t)c_2(t)=x(t)\cos(\omega_c t+\theta_c)\cos(\omega_c t+\varphi_c)=\frac{1}{2}x(t)\cos(\theta_c-\varphi_c)+\frac{1}{2}x(t)\cos(2\omega_c t+\theta_c+\varphi_c)$$",
                r"<strong>第二步（理想低通滤除二倍载频项）</strong>：取增益为 $2$、截止频率 $\omega_M\lt W\lt 2\omega_c-\omega_M$ 的理想低通滤波器，位于 $\pm 2\omega_c$ 处的高频项被彻底阻断，输出为：$$\hat{x}(t)=x(t)\cos(\theta_c-\varphi_c)=x(t)\cos(\Delta\phi)$$",
                r"<strong>结论拓展（频偏情形）</strong>：若本地载波还有微小频率偏差 $\Delta\omega$（即 $c_2(t)=\cos((\omega_c+\Delta\omega)t+\varphi_c)$），同理可得 $\hat{x}(t)=x(t)\cos(\Delta\omega t-\Delta\phi)$——整个基带信号被缓慢周期性静音归零，彻底破坏通信！这正是同步解调必须锁定同频同相的根源。",
            ],
        ),
        example(
            "例题 1：级联双正弦调制与无失真解调设计（对齐作业 8.22 原题）",
            r"已知带限连续信号 $x(t)$ 带限于 $\omega_M$。将其依次经过两个乘法器得到 $y(t)=x(t)\cos(5\omega_1 t)\cos(3\omega_1 t)$。(1) 求 $Y(j\omega)$ 的频谱分布位置；(2) 为使各边带互不混叠且能由 $y(t)$ 完整恢复 $x(t)$，载频基数 $\omega_1$ 最小应满足什么条件？(3) 设计一种仅用 1 个乘法器和 1 个理想低通滤波器恢复 $x(t)$ 的方案。",
            r"千万别硬做两次频域卷积画一堆重叠三角！先用中学<strong>积化和差</strong>把 $\cos(5\omega_1 t)\cos(3\omega_1 t)$ 合并成两个独立载波的和，一秒看清四个频谱位置！",
            [
                r"<strong>(1) 积化和差化简信号</strong>：$$\cos(5\omega_1 t)\cos(3\omega_1 t)=\frac{1}{2}\big[\cos(2\omega_1 t)+\cos(8\omega_1 t)\big]$$ 因此 $y(t)=\frac{1}{2}x(t)\cos(2\omega_1 t)+\frac{1}{2}x(t)\cos(8\omega_1 t)$。其频谱 $Y(j\omega)$ 由四份缩小为 $\frac{1}{4}$ 的 $X(j\omega)$ 副本构成，中心分别位于 <strong>$\pm 2\omega_1$</strong> 与 <strong>$\pm 8\omega_1$</strong>，每份宽度均为 $2\omega_M$！",
                r"<strong>(2) 求最小 $\omega_1$（防混叠条件）</strong>：检查最靠近原点且距离最近的相邻副本：$-2\omega_1$ 的右边缘 $-2\omega_1+\omega_M$ 与 $+2\omega_1$ 的左边缘 $2\omega_1-\omega_M$ 间距为 $4\omega_1-2\omega_M$；而 $+2\omega_1$ 与 $+8\omega_1$ 的间距为 $6\omega_1-2\omega_M$（更宽！）。因此只要满足最紧约束：$$2\omega_1 - \omega_M \gt 0 \iff \omega_1 \gt \frac{\omega_M}{2}$$ 所有四个边带就互不重叠！",
                r"<strong>(3) 极简解调恢复方案</strong>：将 $y(t)$ 直接乘以本地载波 $\cos(2\omega_1 t)$！① 第一项 $\frac{1}{2}x(t)\cos^2(2\omega_1 t)=\frac{1}{4}x(t)+\frac{1}{4}x(t)\cos(4\omega_1 t)$ 在原点产生基带分量 $\frac{1}{4}X(j\omega)$；② 第二项 $\frac{1}{2}x(t)\cos(8\omega_1 t)\cos(2\omega_1 t)$ 全部搬到 $\pm 6\omega_1$ 和 $\pm 10\omega_1$ 的高频处！只要通过<strong>通带增益 $G=4$、截止频率 $\omega_M\lt\omega_c\lt 4\omega_1-\omega_M$</strong> 的理想低通滤波器，即可无失真还原 $x(t)$！（同理乘 $\cos(8\omega_1 t)$ 加增益 $4$ 低通也能恢复！）",
            ],
            r"细心核验增益：$\frac{1}{2}\times\frac{1}{2}=\frac{1}{4}$，所以低通增益必须给 <strong>$4$</strong> 而不是 $2$！这是考场最爱挖的细节分！",
            tag="作业原题",
        ),
        example(
            "例题 2：标准 AM 调制指数与包络检波参数计算",
            r"某广播音频信号 $x(t)=4\cos(2000\pi t)+2\cos(6000\pi t)$，拟采用标准 AM 调制 $y(t)=[A+x(t)]\cos(2\pi\times 10^6 t)$。(1) 求不发生过调制失真的最小载波幅度 $A_{\min}$；(2) 若工程要求调制指数 $m=0.6$，求载波幅度 $A$；(3) 写出接收机 RC 包络检波器的时间常数 $RC$ 的合理范围。",
            r"找准 $|x(t)|_{\max}$ 的最坏峰谷值和最高基带频率 $f_M$，直接套公式！",
            [
                r"<strong>(1) 求最小 $A_{\min}$</strong>：两余弦在 $t=0$ 处同相叠加达到极大值 $4+2=6$，在 $t=\frac{1}{2000}\,\text{s}$ 处均为负值达到极小值 $-4-2=-6$，故 $|x(t)|_{\max}=6$。防过调制要求 $A\ge 6$，即 $A_{\min}=6$。",
                r"<strong>(2) $m=0.6$ 时的载波幅度</strong>：由 $m=\frac{|x(t)|_{\max}}{A}\implies A=\frac{6}{0.6}=10$。",
                r"<strong>(3) $RC$ 时间常数范围</strong>：载波频率 $f_c=10^6\,\text{Hz}=1\,\text{MHz}$，最高基带频率 $f_M=\frac{6000\pi}{2\pi}=3000\,\text{Hz}=3\,\text{kHz}$。代入 $\frac{1}{f_c}\le RC\le\frac{1}{f_M}$ 得：$$10^{-6}\,\text{s}\;(1\,\mu\text{s}) \le RC \le 3.33\times 10^{-4}\,\text{s}\;(333\,\mu\text{s})$$",
            ],
            r"工程自检：一般把 $RC$ 选在几何均值附近（约 $18\,\mu\text{s}$），既把 $1\,\text{MHz}$ 载波纹波滤得丝滑，又能敏捷追踪 $3\,\text{kHz}$ 的音频包络起伏！",
            tag="经典例题",
        ),
        warn(
            "高频避坑：DSB-SC 与 AM 调制解调 4 大陷阱",
            [
                r"<strong>把 AM 调制指数定义成 $m=\frac{A}{|x|_{\max}}$ 写颠倒了</strong>：错！记住“过调制是 $m\gt 1$，正常包络检波是 $0\lt m\le 1$”，载波 $A$ 必须大过信号 $|x|_{\max}$，所以 <strong>$A$ 在分母</strong>：$m=\frac{|x(t)|_{\max}}{A}$！",
                r"<strong>把 RC 包络检波不等式左右端写反</strong>：因为载频远高于基带频率（$f_c\gg f_M$），倒数关系反过来：$\frac{1}{f_c}\ll \frac{1}{f_M}$，所以一定是 <strong>$\frac{1}{f_c}\le RC\le\frac{1}{f_M}$</strong>！",
                r"<strong>DSB-SC 相位差 $\Delta\phi=\frac{\pi}{2}$ 误以为只是反相</strong>：$\Delta\phi=\pi$ 才是反相（$-x(t)$）；$\Delta\phi=\pm\frac{\pi}{2}$ 时 $\cos(\pm\frac{\pi}{2})=0$，输出<strong>彻底归零消失</strong>（正交零效应）！",
                r"<strong>计算同步解调低通增益忘记乘载波系数</strong>：单次 DSB-SC 调制解调低通增益为 $2$；若题中给定调制器自带增益或如例题 1 有两次乘法，必须按实际展开出的基带系数取倒数！",
            ],
        ),
        tip(
            "名师口诀与速记闭环",
            [
                r"<strong>口诀</strong>：“<strong>DSB 省电接收难，同步差九十度全归零；AM 费电接收省，包络检波一管一 RC；$m$ 须小等于一，零点五到零点八最均衡；$RC$ 夹在两周期，一比 $f_c$ 到一比 $f_M$</strong>。”",
                r"<strong>工程升维</strong>：正交零效应其实还能变废为宝——把两路独立信号分别乘 $\cos(\omega_c t)$ 和 $\sin(\omega_c t)$ 拼在同一频段里发出去，接收端各乘各的载波互不干扰，这就是现代 Wi-Fi/5G 里无处不在的 <strong>QAM（正交幅度调制）</strong>！",
            ],
        ),
    ),
    section(
        "ss-ch6-s2",
        "8.3–8.4 频分复用（FDM）与单边带调制（SSB）",
        "频谱分析",
        intuition(
            "零基础物理直觉：给无线电修“多车道高速”，再把“双车道”瘦身成“单车道”",
            [
                r"空气中只有一片公共的电磁频谱，如果 10 个电台都把信号直接发射，所有人就会混成一锅听不清的噪音粥。怎么让 10 路信号共享同一条光纤或同一片天空？<strong>频分多路复用（FDM）</strong>把频率轴划成 10 条互不重叠的“专属车道”（用不同载频 $\omega_a,\omega_b,\omega_c\dots$ 把各路基带信号分别搬过去再相加合成一条总信号）；接收端先用一个<strong>带通滤波器（选台旋钮）</strong>把目标车道单独挑出来，再用同步解调搬回基带！",
                r"但无线电频谱比黄金还贵！工程师盯着 DSB 的频谱一看直拍大腿：实信号 $x(t)$ 的频谱天生共轭对称（正频和负频含着 100% 相同的信息），搬到 $\omega_c$ 后形成的<strong>上边带（USB，$|\omega|\gt\omega_c$）</strong>和<strong>下边带（LSB，$|\omega|\lt\omega_c$）</strong>纯粹是互为镜像的废话重复！砍掉一半边带只传另一半——这就是<strong>单边带调制（SSB）</strong>，瞬间把占用带宽从 $2\omega_M$ 砍半成 <strong>$\omega_M$</strong>，同一条频段能塞进双倍的通话用户！",
                r"怎么把紧挨着 $\omega_c$ 的上下边带干净利落地切开？① <strong>滤波法</strong>：硬切（但靠 $\omega_c$ 太近，要求滤波器斜坡像刀锋一样陡，语音还好因为低频 $0\sim 300\,\text{Hz}$ 本来为空留了缝隙）；② <strong>移相法（Hilbert 变换器）</strong>：极其巧妙的“相消魔术”——上下两条支路分别乘 $\cos$ 和 $\sin$，让想留的边带同相叠加翻倍、想删的边带反相完美抵消归零，根本不用陡峭滤波器！",
            ],
        ),
        principle(
            "核心架构：FDM 收发机制与 SSB 滤波法 / 移相法精确对比",
            [
                r"<strong>FDM 频分复用三大关键要素</strong>：① 各路载频间隔必须足够大（对 DSB 需 $|\omega_{k+1}-\omega_k|\gt \omega_{M,k}+\omega_{M,k+1}$，实工程还需留出<strong>保护频带</strong>防滤波器过渡带串扰）；② 接收端分两步：<strong>带通滤波器解复用</strong>（隔离单路）$\to$ <strong>同步解调 + 低通</strong>（恢复基带）；③ 对各路都采用 SSB 可使总占用带宽减半！",
                r"<strong>移相法 SSB 调制器结构与核心结论（单选必背！）</strong>：",
                r"• 上支路：$y_1(t)=x(t)\cos(\omega_c t)$；",
                r"• 下支路：先让 $x(t)$ 通过 <strong>$90^\circ$ 移相器（Hilbert 变换器）</strong> $H(j\omega)=\begin{cases}-j, & \omega\gt 0 \\ +j, & \omega\lt 0\end{cases}$ 得 $x_p(t)$，再乘以 $\sin(\omega_c t)$ 得 $y_2(t)=x_p(t)\sin(\omega_c t)$；",
                r"• <strong>合并口诀（绝对不能记反！）</strong>：<strong>两路相加 $y_1(t)+y_2(t)$ 保留下边带（LSB，靠近原点内侧）；两路相减 $y_1(t)-y_2(t)$ 保留上边带（USB，远离原点外侧）</strong>！",
            ],
        ),
        table(
            ["SSB 实现方式", "核心电路结构", "频谱分离原理", "工程优缺点与适用场景"],
            [
                [r"<strong>滤波法</strong>", r"DSB 乘法器 $\to$ 理想低通/高通（截止 $\omega_c$）", r"直接用滤波器在 $\pm\omega_c$ 处一刀切掉一半边带", r"原理直观，但要求滤波器过渡带极陡；适合基带在直流附近无能量（留有缝隙）的语音通信"],
                [r"<strong>移相法</strong>", r"上支路 $x\cos\omega_c t$；下支路 $x\xrightarrow{\text{Hilbert}} x_p\xrightarrow{\times\sin\omega_c t}$", r"利用两支路在上下边带相位差 $0^\circ / 180^\circ$ 实现<strong>相长相加、相消归零</strong>", r"无需陡峭高频滤波器，但宽带精确 $90^\circ$ 移相器设计较难"],
            ],
        ),
        diagram(
            "移相法单边带（SSB）调制器结构与加/减抵消频谱原理",
            r"""
                +---> [ x cos(wc*t) ] --- y1(t) ---+
   x(t) --------+                                  +---> ( +/- ) ---> y_SSB(t)
                +---> [ 90°移相 H ] ---> [ x sin(wc*t) ] -- y2(t) --^
                      H(jw) = -j (w>0), +j (w<0)

   频谱符号对照 (假设 X(jw) 为正实对称三角形):
   Y1(jw) 在 +wc 处:   左侧 LSB (+1/2)  |  右侧 USB (+1/2)
   Y2(jw) 在 +wc 处:   左侧 LSB (+1/2)  |  右侧 USB (-1/2)
   -----------------------------------------------------------
   相加 Y1 + Y2    :   左侧 LSB (+1)    |  右侧 USB ( 0 )   ==> 留 下边带 LSB !
   相减 Y1 - Y2    :   左侧 LSB ( 0 )   |  右侧 USB (+1)    ==> 留 上边带 USB !
""",
            "切记：这是按教材定义 H(jw)=-j (w>0), +j (w<0) 严格推得的“加下减上”铁律！",
        ),
        formula(
            "移相法 SSB 表达式、Hilbert 频响与 SSB 同步解调",
            [
                r"<strong>$90^\circ$ 移相器（Hilbert 变换器）</strong>：$$H(j\omega)=\begin{cases}-j, & \omega\gt 0 \\ +j, & \omega\lt 0\end{cases} = -j\operatorname{sgn}(\omega)$$",
                r"<strong>SSB 已调信号</strong>：$$y_{\text{LSB}}(t)=x(t)\cos(\omega_c t)+x_p(t)\sin(\omega_c t), \qquad y_{\text{USB}}(t)=x(t)\cos(\omega_c t)-x_p(t)\sin(\omega_c t)$$",
                r"<strong>SSB 同步解调</strong>：直接乘以同频同相载波 $\cos(\omega_c t)$ 再过截止 $\omega_M\lt W\lt 2\omega_c-\omega_M$ 的理想低通（注意：若 SSB 为标准幅值 $1\cdot X$，乘 $\cos(\omega_c t)$ 后在原点处左右两半刚好拼回完整的 $\frac{1}{2}X(j\omega)$，故低通增益取 $2$；若由滤波法从 DSB 切出幅值仅 $\frac{1}{2}$，则低通增益取 $4$！）。",
            ],
        ),
        derivation(
            "一步步严格推导：移相法为何“相加得 LSB、相减得 USB”（课件 P29–30 核心推导）",
            [
                r"设基带信号 $x(t)$ 带限于 $\omega_M\lt\omega_c$，频谱为 $X(j\omega)$。下支路经 Hilbert 移相后，$X_p(j\omega)=H(j\omega)X(j\omega)=\begin{cases}-jX(j\omega), & \omega\gt 0 \\ +jX(j\omega), & \omega\lt 0\end{cases}$。",
                r"<strong>第一步：写出两支路频谱</strong>：① 上支路乘 $\cos(\omega_c t)$：$$Y_1(j\omega)=\frac{1}{2}X(j(\omega-\omega_c))+\frac{1}{2}X(j(\omega+\omega_c))$$ ② 下支路乘 $\sin(\omega_c t)=\frac{e^{j\omega_c t}-e^{-j\omega_c t}}{2j}$：$$Y_2(j\omega)=\frac{1}{2j}X_p(j(\omega-\omega_c))-\frac{1}{2j}X_p(j(\omega+\omega_c))$$",
                r"<strong>第二步：只看正频域 $\omega\gt 0$（即 $\omega_c$ 附近，仅第一项非零！）</strong>：在 $\omega\in(\omega_c-\omega_M,\;\omega_c+\omega_M)$ 内，考察 $Y_2(j\omega)=\frac{1}{2j}H(j(\omega-\omega_c))X(j(\omega-\omega_c))$：",
                r"• <strong>上边带 USB（$\omega\gt\omega_c$，即 $\omega-\omega_c\gt 0$）</strong>：此时 $H(j(\omega-\omega_c))=-j$，代入得 $\frac{1}{2j}(-j)=-\frac{1}{2}$，故 $Y_2(j\omega)=-\frac{1}{2}X(j(\omega-\omega_c))=-Y_1(j\omega)$（<strong>反相！</strong>）；",
                r"• <strong>下边带 LSB（$\omega\lt\omega_c$，即 $\omega-\omega_c\lt 0$）</strong>：此时 $H(j(\omega-\omega_c))=+j$，代入得 $\frac{1}{2j}(+j)=+\frac{1}{2}$，故 $Y_2(j\omega)=+\frac{1}{2}X(j(\omega-\omega_c))=+Y_1(j\omega)$（<strong>同相！</strong>）。",
                r"<strong>第三步：一锤定音</strong>：在负频 $-\omega_c$ 处同理可验证内侧 LSB 同相、外侧 USB 反相！因此 <strong>$Y_1+Y_2$ 完美消掉上边带只留下边带（LSB），$Y_1-Y_2$ 完美消掉下边带只留上边带（USB）</strong>！",
            ],
        ),
        example(
            "例题 1：单音测试法 10 秒验算移相法 SSB 调制与同步解调",
            r"设基带测试信号为单音余弦 $x(t)=\cos(\omega_m t)$（$\omega_m\lt\omega_c$）。(1) 求经 Hilbert $90^\circ$ 移相器后的输出 $x_p(t)$；(2) 用三角公式直接写出 $y_1(t)+y_2(t)$ 与 $y_1(t)-y_2(t)$，瞬间验证哪个是 LSB、哪个是 USB；(3) 对下边带信号 $y_{\text{LSB}}(t)$ 乘以 $\cos(\omega_c t)$ 经理想低通解调，求出还原信号。",
            r"考场如果突然紧张忘了“加下减上”还是“加上减下”，立刻代一个最简单的单音信号 $x(t)=\cos(\omega_m t)$ 进去，10 秒用高中和差角公式直接救命！",
            [
                r"<strong>(1) 求移相输出 $x_p(t)$</strong>：Hilbert 移相器对正频 $\omega_m\gt 0$ 乘 $-j=e^{-j\frac{\pi}{2}}$（相位滞后 $90^\circ$），故 $$x_p(t)=\cos\!\left(\omega_m t-\frac{\pi}{2}\right)=\sin(\omega_m t)$$",
                r"<strong>(2) 代入和差角公式一秒定生死</strong>：$$y_1(t)+y_2(t)=\cos(\omega_m t)\cos(\omega_c t)+\sin(\omega_m t)\sin(\omega_c t)=\cos\!\big((\omega_c-\omega_m)t\big)$$ 频率是 $\omega_c-\omega_m\lt\omega_c$，铁证如山是<strong>下边带（LSB）</strong>！而 $$y_1(t)-y_2(t)=\cos(\omega_m t)\cos(\omega_c t)-\sin(\omega_m t)\sin(\omega_c t)=\cos\!\big((\omega_c+\omega_m)t\big)$$ 频率是 $\omega_c+\omega_m\gt\omega_c$，铁证如山是<strong>上边带（USB）</strong>！",
                r"<strong>(3) 同步解调验证</strong>：将 $y_{\text{LSB}}(t)=\cos((\omega_c-\omega_m)t)$ 乘 $\cos(\omega_c t)$：$$\cos((\omega_c-\omega_m)t)\cos(\omega_c t)=\frac{1}{2}\cos(\omega_m t)+\frac{1}{2}\cos((2\omega_c-\omega_m)t)$$ 经增益 $G=2$、截止 $\omega_m\lt W\lt 2\omega_c-\omega_m$ 的理想低通滤波器，精准输出 $\cos(\omega_m t)=x(t)$！",
            ],
            r"强烈收藏这个“$\cos\cos+\sin\sin=\cos(\omega_c-\omega_m)$”救命验算法——只要记住 $90^\circ$ 滞后把 $\cos$ 变成 $\sin$，这辈子再也不会记混加减号！",
            tag="名师绝招",
        ),
        example(
            "例题 2：3 路 FDM 语音通信系统频谱规划计算",
            r"有三路语音信号 $x_1(t),x_2(t),x_3(t)$，每路均带限于 $f_M=4\,\text{kHz}$，拟通过 FDM 复用到起始频率为 $60\,\text{kHz}$ 的信道上，相邻两路之间须保留 $2\,\text{kHz}$ 保护带。(1) 若采用 DSB-SC，求三路最小所需总信道带宽及各路载频；(2) 若改用 SSB-USB（上边带），总带宽能节省多少？",
            r"每路 DSB 占宽 $2f_M=8\,\text{kHz}$，每路 SSB 只占 $f_M=4\,\text{kHz}$，加上 $2$ 条 $2\,\text{kHz}$ 保护带画条形频段图一清二楚！",
            [
                r"<strong>(1) DSB-SC 方案</strong>：每路占宽 $8\,\text{kHz}$。第 1 路占 $[60, 68]\,\text{kHz}$（载频 $f_{c1}=64\,\text{kHz}$）；留 $2\,\text{kHz}$ 保护带 $[68, 70]$；第 2 路占 $[70, 78]\,\text{kHz}$（载频 $f_{c2}=74\,\text{kHz}$）；留 $2\,\text{kHz}$ 保护带 $[78, 80]$；第 3 路占 $[80, 88]\,\text{kHz}$（载频 $f_{c3}=84\,\text{kHz}$）。总占用带宽 $=88-60=28\,\text{kHz}$。",
                r"<strong>(2) SSB-USB 方案</strong>：每路仅占宽 $4\,\text{kHz}$。第 1 路 $[60, 64]\,\text{kHz}$（$f_{c1}=60\,\text{kHz}$）；第 2 路 $[66, 70]\,\text{kHz}$（$f_{c2}=66\,\text{kHz}$）；第 3 路 $[72, 76]\,\text{kHz}$（$f_{c3}=72\,\text{kHz}$）。总占用带宽仅 $76-60=16\,\text{kHz}$，直接节省了 $12\,\text{kHz}$（信号净带宽整整减半）！",
            ],
            r"接收端分离第 2 路（DSB 方案）：先过通带 $[70, 78]\,\text{kHz}$ 的带通滤波器，再乘 $\cos(2\pi\times 74000 t)$ 经增益 $2$、截止 $4\,\text{kHz}$ 的低通即可！",
            tag="经典例题",
        ),
        warn(
            "高频避坑：FDM 与 SSB 4 大高频失分点",
            [
                r"<strong>把移相法“加得下边带、减得上边带”记反</strong>：随时用 $\cos\cos+\sin\sin=\cos(\omega_c-\omega_m)$ 一秒校验，绝不靠死背赌运气！",
                r"<strong>把滤波法 LSB/USB 所需的滤波器弄混</strong>：以载频 $\omega_c$ 为界，留内侧下边带 LSB 用<strong>低通</strong>（$|\omega|\lt\omega_c$），留外侧上边带 USB 用<strong>高通</strong>（$|\omega|\gt\omega_c$）！",
                r"<strong>误以为 SSB 只能用专用移相解调器解调</strong>：错！SSB 信号直接用最普通的<strong>同步解调</strong>（乘 $\cos(\omega_c t)$ 加理想低通）就能 100% 无失真恢复原信号！",
                r"<strong>把 Hilbert 变换器频响在正负频率的符号写反</strong>：注意是 <strong>$\omega\gt 0$ 取 $-j$（滞后 $90^\circ$），$\omega\lt 0$ 取 $+j$（超前 $90^\circ$）</strong>，因为实系统满足共轭对称 $H(-j\omega)=H^*(j\omega)$！",
            ],
        ),
        tip(
            "名师口诀与速记闭环",
            [
                r"<strong>口诀</strong>：“<strong>FDM 频轴分车道，带通选路再同步；SSB 带宽砍一半，滤波刀切移相消；Hilbert 正负减加 $j$，两路相加下边带，两路相减上边带</strong>。”",
                r"<strong>实战速记</strong>：看见单边带移相法选择题，默念“加下减上”四字，配合 $\cos\cos+\sin\sin=\cos(\text{差})$ 零失误秒选！",
            ],
        ),
    ),
    section(
        "ss-ch6-s3",
        "8.5–8.6 脉冲载波、TDM、PAM 码间干扰与 PCM",
        "数字通信基础",
        intuition(
            "零基础物理直觉：从“切时间片”的 TDM 到消除脉冲打架的“升余弦滚降”",
            [
                r"前面 FDM 是让多路信号在<strong>频率轴</strong>上分车道排队；现在我们换个思路——既然用周期矩形脉冲串 $p(t)$ 调制基带信号（脉冲幅度调制 PAM）时，只要重复频率 $\frac{2\pi}{T}\ge 2\omega_M$，脉冲宽度 $\Delta$ 做得多细都不影响低通无失真解调，那两根细针脉冲之间空出的一大片时间干嘛闲着？把第 2 路、第 3 路、第 $M$ 路信号的细脉冲依次插进这些空闲时隙里轮流发出去，就是<strong>时分多路复用（TDM）</strong>——所有用户共享同一条宽车道，按毫秒级时间片轮流发车！",
                r"可是把高速数字脉冲序列（比如用脉冲幅度代表 0 和 1 的 PAM 信号）发进带宽有限的真实铜线/光纤后，麻烦来了：方方正正的脉冲穿过带限信道后会变胖拖出长长的尾巴，<strong>第 $k$ 个脉冲的尾巴还没消停，就已经撞上了第 $k+1$ 个脉冲的采样判决点</strong>，把 0 污染成 1——这就是数字通信头号杀手<strong>码间干扰（ISI）</strong>！",
                r"怎么在有限带宽里消除 ISI？奈奎斯特给出神来之笔：不强求脉冲没有尾巴，而是精心设计脉冲波形 $p(t)$，让它的尾巴<strong>恰好在所有其他码元的采样判决时刻 $t=kT_1\;(k\ne 0)$ 精准穿过零点</strong>！工程上最著名的就是<strong>升余弦滚降成形滤波器</strong>——它在 $\operatorname{Sa}$ 脉冲的基础上把频谱垂直边缘修成关于 $\frac{\pi}{T_1}$ 奇对称的圆滑斜坡，既保持所有采样点零 ISI，又让尾巴按 $1/t^3$ 飞速衰减，不怕轻微定时抖动！",
            ],
        ),
        principle(
            "核心框架：脉冲载波 TDM、PAM 无 ISI 准则与 PCM 脉码调制",
            [
                r"<strong>脉冲串载波调制关键结论（必考判断！）</strong>：设脉冲串周期为 $T$、脉宽为 $\Delta$，用 $y(t)=x(t)p(t)$ 调制带限信号 $x(t)$（最高频 $\omega_M$）。其无混叠低通解调条件仅为 <strong>$\frac{2\pi}{T}\ge 2\omega_M$，与脉宽 $\Delta$ 无关</strong>！$\Delta$ 只改变频谱各延拓分量的幅度因子 $a_k=\frac{\Delta}{T}\operatorname{Sa}(\frac{k\pi\Delta}{T})$（基带增益 $a_0=\frac{\Delta}{T}$，解调低通补偿增益为 $\frac{T}{\Delta}$）。",
                r"<strong>PAM 码间干扰（ISI）的两大成因与消除策略</strong>：① 成因：信道<strong>带宽有限</strong>引起脉冲展宽 + 信道<strong>非线性相位</strong>引起群时延色散；② 消除手段：设计满足奈奎斯特过零准则的成形脉冲（如理想 $\operatorname{Sa}$ 或工程<strong>升余弦滚降滤波器</strong>，其频谱关于 $\frac{\pi}{T_1}$ 奇对称）+ 接收端加<strong>信道幅度/相位均衡器</strong>。",
                r"<strong>PCM（脉冲编码调制）三步数字化流程</strong>：模拟语音 $\xrightarrow{\text{1.采样}}$ PAM 离散样值 $\xrightarrow{\text{2.量化}}$ 有限电平分级 $\xrightarrow{\text{3.编码}}$ 二进制比特流！标准电话话音的<strong>$64\,\text{kbit/s}$</strong>（$3\,\text{kHz}$ 语音 $\to 8\,\text{kHz}$ 采样 $\times 8\,\text{bit}$ 量化）是通信工程绝对常识与填空必考数！",
            ],
        ),
        table(
            ["对比维度", "频分多路复用（FDM）", "时分多路复用（TDM）"],
            [
                [r"<strong>共享方式</strong>", r"多路信号<strong>同时</strong>发送，占据互不重叠的<strong>频段</strong>", r"多路信号共享同一<strong>频带</strong>，占据互不重叠的<strong>时隙</strong>"],
                [r"<strong>载波形式</strong>", r"不同频率的正弦波 $\cos(\omega_k t)$", r"同周期但时间错开的窄脉冲串 $p(t-k\tau)$"],
                [r"<strong>抗干扰特点</strong>", r"对信道非线性敏感（易生互调串扰）", r"抗非线性好，但对<strong>带宽受限/定时同步</strong>敏感（易生 ISI）"],
                [r"<strong>典型代表</strong>", r"广播电视、光纤波分复用（WDM）", r"数字电话网（PCM-TDM）、以太网/移动通信时隙"],
            ],
        ),
        diagram(
            "升余弦滚降滤波器频谱奇对称性（消除 ISI）与 PCM 数字化流水线",
            r"""
  升余弦滚降频谱 P(jw) (关于 w = pi/T1 奇对称，面积补偿保持过零点不变!)
      ^
  T1  +-------+
      |       |\ (圆滑滚降斜坡: 凸起与凹陷面积严格对称!)
      |       | * <-- 奇对称中心 (pi/T1, T1/2)
      |       |  \
  ----+-------+---+----+----------> w
      0      w1  pi/T1 w2  (滚降带宽 w2 = (1+α)*pi/T1, 0 <= α <= 1)

  PCM 脉码调制三步曲 (以标准数字电话为例):
  语音(3kHz) -> [抗混叠LPF] -> [采样 8kHz] -> [8-bit 量化编码] -> 64 kbit/s 比特流
""",
            "只要成形脉冲频谱满足周期延拓和为常数（即滚降边关于 π/T1 奇对称），时域必然在所有非零 kT1 处精确过零！",
        ),
        formula(
            "脉冲调制频谱、无 ISI 时域过零条件与 PCM 比特率公式",
            [
                r"<strong>脉冲串载波调制频谱</strong>（周期 $T,\;\omega_s=\frac{2\pi}{T}$，脉宽 $\Delta$）：$$Y(j\omega)=\sum_{k=-\infty}^{\infty} a_k X\big(j(\omega-k\omega_s)\big), \qquad a_k=\frac{\Delta}{T}\operatorname{Sa}\!\left(\frac{k\pi\Delta}{T}\right),\quad a_0=\frac{\Delta}{T}$$",
                r"<strong>奈奎斯特无 ISI 脉冲时域准则（符号周期 $T_1$）</strong>：$$p(kT_1) = \begin{cases}1, & k=0 \\ 0, & k=\pm 1,\pm 2,\dots\end{cases} \quad \text{典型最窄带宽解：} p(t)=\frac{\sin(\pi t/T_1)}{\pi t/T_1}$$",
                r"<strong>PCM 数据传输速率公式</strong>：$$R_b = f_s \times B = f_s \times \log_2 L \quad (\text{bit/s})$$ 其中 $f_s$ 为采样频率（Hz），$B$ 为每样点量化比特数（$L=2^B$ 为量化电平数）。",
            ],
        ),
        derivation(
            "一步步推导：为何脉冲宽度 Δ 不影响无混叠条件？及奇对称滚降为何无 ISI？",
            [
                r"<strong>(1) 脉冲载波调制推导</strong>：周期矩形脉冲串 $p(t)$（周期 $T$，脉宽 $\Delta$）可展开为 CTFS $p(t)=\sum_{k=-\infty}^{\infty} a_k e^{jk\omega_s t}$，其中 $a_k=\frac{\Delta}{T}\operatorname{Sa}\!\left(\frac{k\pi\Delta}{T}\right)$。两边乘基带信号 $x(t)$ 得 $y(t)=\sum_{k=-\infty}^{\infty} a_k x(t)e^{jk\omega_s t}$，取 CTFT 由频移性质立得 $Y(j\omega)=\sum_{k=-\infty}^{\infty} a_k X(j(\omega-k\omega_s))$！观察各副本中心间距永远是 $\omega_s=\frac{2\pi}{T}$，与 $\Delta$ 毫无关系！只要 $\omega_s\gt 2\omega_M$（无混叠），中心副本就是 $a_0 X(j\omega)=\frac{\Delta}{T}X(j\omega)$，接增益为 $\frac{T}{\Delta}$ 的理想低通即可无失真恢复 $x(t)$！",
                r"<strong>(2) 升余弦滚降无 ISI 的频域直觉</strong>：按采样定理，时域序列 $p(kT_1)=\delta[k]$ 等价于频域周期延拓和恒为常数：$\frac{1}{T_1}\sum_{m=-\infty}^{\infty} P(j(\omega-m\frac{2\pi}{T_1}))\equiv 1$！理想矩形谱（带宽 $\frac{\pi}{T_1}$）拼接起来当然恒为 $1$；现在把每个矩形的直角肩部削成关于 $\frac{\pi}{T_1}$ 奇对称的升余弦斜坡，相邻副本叠加时，左边多出的面积恰好完美填平右边缺掉的面积，总和依然严格恒等于 $1$！因此零 ISI 特性分毫不损，而时域尾巴却从难驯服的 $1/t$ 骤降为温和的 $1/t^3$！",
            ],
        ),
        example(
            "例题 1：标准电话与 CD 音频的 PCM 数据速率计算（对齐第 8 章高频填空）",
            r"(1) 某电话话音信号带限于 $3\,\text{kHz}$，为留出抗混叠滤波器过渡带，采用 $f_s=8\,\text{kHz}$ 采样，并以 $L=256$ 个量化电平进行均匀/非均匀 PCM 编码，求一路 PCM 话音的数据传输速率 $R_b$；(2) 若某 30 路 PCM-TDM 干线复用传输该类话音（暂不计同步开销），总比特率是多少？(3) 估算双声道 CD 音乐（$f_s=44.1\,\text{kHz}$、$16\,\text{bit}$ 量化）的无压缩比特率。",
            r"套用公式 $R_b=f_s\times\log_2 L$，注意多路复用直接乘路数，双声道乘 $2$！",
            [
                r"<strong>(1) 单路话音 PCM 速率</strong>：量化电平 $L=256=2^8$，故每样点编码比特数 $B=\log_2 256=8\,\text{bit}$。传输速率为：$$R_b = 8\,\text{kHz}\times 8\,\text{bit} = 64\,\text{kbit/s}$$",
                r"<strong>(2) 30 路 TDM 干线速率</strong>：$30\times 64\,\text{kbit/s}=1920\,\text{kbit/s}=1.92\,\text{Mbit/s}$（欧洲/中国 E1 标准加 2 路信令同步共 32 路，恰好 $2.048\,\text{Mbit/s}$！）。",
                r"<strong>(3) 双声道 CD 音频速率</strong>：$R_{\text{CD}}=2\times 44.1\,\text{kHz}\times 16\,\text{bit}=1411.2\,\text{kbit/s}\approx 1.41\,\text{Mbit/s}$。",
            ],
            r"常识链接：为什么 MP3 只要 $128\sim 320\,\text{kbit/s}$ 就能放歌？因为它把 $1411\,\text{kbit/s}$ 的原始 PCM 码流利用人耳听觉掩蔽效应又做了有损压缩！",
            tag="高频填空",
        ),
        example(
            "例题 2：脉冲载波调制与 TDM 路数及解调增益计算",
            r"某基带信号 $x(t)$ 带限于 $f_M=5\,\text{kHz}$，用周期 $T=80\,\mu\text{s}$、脉宽 $\Delta=4\,\mu\text{s}$、高度为 $1$ 的矩形脉冲串 $p(t)$ 对其进行幅度调制 $y(t)=x(t)p(t)$。(1) 检验能否无失真恢复 $x(t)$；(2) 求无失真解调所需的理想低通滤波器通带增益与截止频率范围；(3) 若每两路脉冲间至少留 $4\,\mu\text{s}$ 保护时隙，一个周期内最多可 TDM 复用几路此类信号？",
            r"算出脉冲重复频率 $f_s=\frac{1}{T}$ 对比 $2f_M$，低通增益是 $a_0=\frac{\Delta}{T}$ 的倒数 $\frac{T}{\Delta}$！",
            [
                r"<strong>(1) 无混叠检验</strong>：脉冲重复频率 $f_s=\frac{1}{80\times 10^{-6}}=12.5\,\text{kHz}\gt 2f_M=10\,\text{kHz}$，满足无混叠条件，<strong>可以无失真恢复</strong>！",
                r"<strong>(2) 解调低通参数</strong>：直流系数 $a_0=\frac{\Delta}{T}=\frac{4}{80}=\frac{1}{20}$，故理想低通增益必须设为 <strong>$G=\frac{T}{\Delta}=20$</strong>；截止频率落在保护带内：<strong>$5\,\text{kHz}\lt f_c\lt 12.5-5=7.5\,\text{kHz}$</strong>。",
                r"<strong>(3) 最大 TDM 复用路数</strong>：每路占用“脉宽 + 保护时隙”$=4+4=8\,\mu\text{s}$，周期总长 $T=80\,\mu\text{s}$，最多可复用 $\frac{80}{8}=10$ 路！",
            ],
            r"变式思考：如果把脉宽 $\Delta$ 再砍一半到 $2\,\mu\text{s}$，能复用更多路，但解调低通增益要提到 $40$ 倍（脉冲能量变弱，接收端信噪比会下降），这也是典型的工程折衷！",
            tag="经典例题",
        ),
        warn(
            "高频避坑：TDM、PAM 与 PCM 4 大常考坑",
            [
                r"<strong>误认为脉冲越宽越不容易混叠（或越窄才不混叠）</strong>：错！脉冲载波调制能否无混叠只取决于<strong>重复周期 $T$</strong>（需 $\frac{2\pi}{T}\ge 2\omega_M$），与脉宽 $\Delta$ 毫无关系！",
                r"<strong>PAM 升余弦滤波器目的答偏</strong>：选择题问工程上采用具有奇对称滚降特性的升余弦成形滤波器的根本目的是什么，标准答案必须是<strong>消除码间干扰（ISI）</strong>（而不是消除高斯热噪声）！",
                r"<strong>PCM 计算把带限频率 $3\,\text{kHz}$ 直接乘以 $8\,\text{bit}$</strong>：错！比特率一定是用<strong>实际采样率 $f_s$</strong>（如 $8\,\text{kHz}$）乘以量化比特数 $B$，不是用信号带宽 $f_M$ 去乘！",
                r"<strong>把量化电平数 $L$ 直接当比特数 $B$ 乘进去</strong>：若题目给“$256$ 级量化”，必须先取对数 $B=\log_2 256=8\,\text{bit}$！",
            ],
        ),
        tip(
            "名师口诀与速记闭环",
            [
                r"<strong>口诀</strong>：“<strong>脉冲调制看周期，混不混叠无关宽；TDM 轮流切时隙，PAM 除串扰靠滚降；奇对称过零无 ISI，PCM 采量编三步，八千乘八六十四</strong>。”",
                r"<strong>奔赴终章</strong>：第 1–8 章已经打完时域与傅里叶频域的全部战役，现在请出全书压轴大 BOSS——第 9 章<strong>拉普拉斯变换</strong>，一次搞定不稳定系统、零极点几何、因果稳定判定和含初值微分方程！",
            ],
        ),
    ),
]

CH7_SECTIONS = [
    section(
        "ss-ch7-s1",
        "9.1–9.3 双边拉氏变换、ROC 六大规律与部分分式反变换",
        "必考大题",
        intuition(
            "零基础物理直觉：为什么要给信号穿一件衰减外套 e^{-σt}？为什么 ROC 是生死身份证？",
            [
                r"傅里叶变换非常强大，但有个软肋：遇到像 $e^{2t}u(t)$ 这种增长信号、甚至简单的单位阶跃 $u(t)$，积分 $\int x(t)e^{-j\omega t}\mathrm{d}t$ 根本不绝对收敛！拉普拉斯的办法直白又绝妙：既然原信号发散，我就给它<strong>强行乘一个实衰减因子 $e^{-\sigma t}$ 把它按住压到收敛</strong>，再做傅里叶变换！记复频率 <strong>$s=\sigma+j\omega$</strong>，则 $X(s)=\int_{-\infty}^{\infty}[x(t)e^{-\sigma t}]e^{-j\omega t}\mathrm{d}t$！换句话说，<strong>拉普拉斯变换就是对加了衰减外套的信号做傅里叶变换</strong>（当 $\sigma=0$ 即在虚轴上时，它直接退化回傅里叶变换！）。",
                r"但是这件外套不是随便选一个 $\sigma$ 都管用：对右边增长信号 $e^{2t}u(t)$，你必须选比它衰减更狠的 $\sigma\gt 2$ 才能在 $+\infty$ 处压住它；而对左边信号 $-e^{2t}u(-t)$，它在 $t\to -\infty$，你必须反过来选 $\sigma\lt 2$（让 $e^{-\sigma t}$ 在负无穷处衰减）才能压住它！所有能让积分绝对收敛的复数 $s$ 组成的区域，叫<strong>收敛域（ROC）</strong>。",
                r"最震撼的一幕出现了：因果右边信号 $e^{-at}u(t)$ 和反因果左边信号 $-e^{-at}u(-t)$，算出来的代数表达式竟然<strong>一模一样全是 $\frac{1}{s+a}$</strong>！如果你只写 $\frac{1}{s+a}$ 不写 ROC，根本不知道它对应的时域信号是向右衰减还是向左发散！<strong>“代数表达式 + ROC”合体才是双边拉普拉斯变换的唯一身份证！</strong>",
            ],
        ),
        principle(
            "核心黄金律：双边拉氏收敛域（ROC）六大铁律（全章所有反变换与判定的根基！）",
            [
                r"<strong>规律 1（竖直条带）</strong>：ROC 由复平面上平行于虚轴（$j\omega$ 轴）的竖直带状区域组成（因为收敛只取决于实部 $\sigma=\operatorname{Re}\{s\}$，与虚部 $\omega$ 无关）。",
                r"<strong>规律 2（极点禁区）</strong>：有理拉氏变换的 <strong>ROC 内部绝对不包含任何极点</strong>（极点处 $X(s)\to\infty$ 不可能收敛，ROC 边界必由极点划定！）。",
                r"<strong>规律 3（时限信号）</strong>：如果 $x(t)$ 是<strong>有限持续期（时限）且绝对可积</strong>信号，则其 <strong>ROC 是整个 $s$ 平面</strong>（即使表达式看似有分母极点，也必被分子零点抵消，如课件例 9.6！）。",
                r"<strong>规律 4（右边信号）</strong>：如果 $x(t)$ 是右边信号（存在 $T_1$ 使 $t\lt T_1$ 时 $x(t)=0$，含所有因果信号），若 ROC 非空，则必位于<strong>最右边极点的右侧</strong>（右半平面 $\operatorname{Re}\{s\}\gt\sigma_{\max}$）。",
                r"<strong>规律 5（左边信号）</strong>：如果 $x(t)$ 是左边信号（存在 $T_2$ 使 $t\gt T_2$ 时 $x(t)=0$），若 ROC 非空，则必位于<strong>最左边极点的左侧</strong>（左半平面 $\operatorname{Re}\{s\}\lt\sigma_{\min}$）。",
                r"<strong>规律 6（双边信号）</strong>：如果 $x(t)$ 是双边信号，其 ROC 为两个极点之间的<strong>竖直带状区域 $\sigma_1\lt\operatorname{Re}\{s\}\lt\sigma_2$</strong>（或者如果左右收敛区没有交集，则 <strong>ROC 为空集，拉氏变换不存在</strong>！）。",
            ],
        ),
        diagram(
            "同式异 ROC 几何分区：X(s) = 1/[(s+1)(s+2)] 的三种收敛域对应三种截然不同的时域信号",
            r"""
               Im (jw)                      Im (jw)                      Im (jw)
                 ^                            ^                            ^
           x  x  |  ///////////////   /////// |                        x //|
      -----+--+--+---------------->  -----+--+-+------------->  -----+--+//+--------> Re
          -2 -1  0  Re(s) > -1           -2 -1 0   Re(s) < -2       -2 -1  0  -2<Re(s)<-1

      (1) 右边 (因果+稳定!)         (2) 左边 (反因果+不稳定)     (3) 双边 (非因果+不稳定)
      两极点均在 ROC 左侧           两极点均在 ROC 右侧           -2在左(取右), -1在右(取左)
      x(t) = (e^-t - e^-2t)u(t)     x(t) = (-e^-t + e^-2t)u(-t)   x(t) = -e^-t u(-t) - e^-2t u(t)
""",
            "部分分式反变换终极心法：看每个单极点在 ROC 的哪一边！极点在 ROC 左边 -> 右边项 +u(t)；极点在 ROC 右边 -> 左边项 -u(-t)！",
        ),
        formula(
            "双边拉氏变换定义与最核心反变换对照对",
            [
                r"<strong>双边拉普拉斯变换定义</strong>：$$X(s) = \int_{-\infty}^{\infty} x(t)e^{-st}\,\mathrm{d}t, \qquad s = \sigma + j\omega$$",
                r"<strong>右/左单极点镜像对照（必死背！）</strong>：$$e^{-at}u(t) \longleftrightarrow \frac{1}{s+a},\quad \operatorname{Re}\{s\}\gt -a \qquad\Longleftrightarrow\qquad -e^{-at}u(-t) \longleftrightarrow \frac{1}{s+a},\quad \operatorname{Re}\{s\}\lt -a$$",
                r"<strong>重极点右/左对照</strong>：$$\frac{t^{n-1}}{(n-1)!}e^{-at}u(t) \longleftrightarrow \frac{1}{(s+a)^n},\;\operatorname{Re}\{s\}\gt -a \qquad\Longleftrightarrow\qquad -\frac{t^{n-1}}{(n-1)!}e^{-at}u(-t) \longleftrightarrow \frac{1}{(s+a)^n},\;\operatorname{Re}\{s\}\lt -a$$",
            ],
        ),
        derivation(
            "一步步严格推导：双边指数 ROC 存在条件与有限持续期零极点抵消",
            [
                r"<strong>(1) 推导双边指数 $x(t)=e^{-b|t|}$ 的拉氏变换（课件例 9.7）</strong>：拆成右边项和左边项之和 $x(t)=e^{-bt}u(t)+e^{bt}u(-t)$。① 右边项 $e^{-bt}u(t)\leftrightarrow\frac{1}{s+b}$，收敛域 $\operatorname{Re}\{s\}\gt -b$；② 左边项 $+e^{bt}u(-t)=-[-e^{-(-b)t}u(-t)]\leftrightarrow -\frac{1}{s-b}$，收敛域 $\operatorname{Re}\{s\}\lt b$！",
                r"求两收敛域交集：$-b\lt\operatorname{Re}\{s\}\lt b$！<strong>惊人发现</strong>：只有当 $b\gt 0$ 时区间 $(-b,b)$ 非空，此时合并 $X(s)=\frac{1}{s+b}-\frac{1}{s-b}=\frac{-2b}{s^2-b^2}$；若 $b\le 0$，则交集为空集，<strong>拉普拉斯变换根本不存在</strong>！",
                r"<strong>(2) 推导时限脉冲 $x(t)=e^{-at}[u(t)-u(t-T)]$ 的全平面 ROC（课件例 9.6）</strong>：直接积分：$$X(s)=\int_0^T e^{-(s+a)t}\,\mathrm{d}t=\frac{1-e^{-(s+a)T}}{s+a}$$ 表面看分母有个极点 $s=-a$，但把 $s=-a$ 代入分子得 $1-e^0=0$！用洛必达法则得 $\lim_{s\to -a}X(s)=T$（有限常数！）。原来分子在 $s=-a$ 处藏了一个一阶零点，把分母极点精确抵消掉了，所以 <strong>ROC 依然是整个 $s$ 平面</strong>！",
            ],
        ),
        example(
            "例题 1：同系统函数不同 ROC 全反变换与因果/稳定判定（对齐作业 9.20 原题）",
            r"已知连续时间 LTI 系统的系统函数为 $H(s)=\frac{s-1}{(s+1)(s-2)}$。(1) 列出该系统所有可能的收敛域（ROC），并分别求出对应的单位冲激响应 $h(t)$；(2) 指出哪一种 ROC 对应因果系统、哪一种对应稳定系统？该系统能否同时既因果又稳定？为什么？",
            r"先部分分式展开找出极点 $p_1=-1,\;p_2=2$，它们把复平面竖着切成 3 块区域（对应 3 种合法 ROC）；再按“极点在 ROC 左侧取 $+u(t)$、极点在 ROC 右侧取 $-u(-t)$”秒出三套 $h(t)$！",
            [
                r"<strong>第一步：部分分式展开</strong>：用遮盖法得 $A=\frac{-1-1}{-1-2}=\frac{2}{3}$，$B=\frac{2-1}{2+1}=\frac{1}{3}$，故 $$H(s)=\frac{2/3}{s+1}+\frac{1/3}{s-2}$$ 两个极点为 $s=-1$ 与 $s=2$，共划出 <strong>3 种可能 ROC</strong>：",
                r"<strong>情况 ①：$\operatorname{Re}\{s\}\gt 2$（最右极点右侧）</strong>：两极点都在 ROC 左侧，两项全取右边：$$h_1(t)=\left(\frac{2}{3}e^{-t}+\frac{1}{3}e^{2t}\right)u(t)$$ 对应<strong>因果但不稳定</strong>系统（ROC 不含虚轴，$e^{2t}u(t)$ 发散）。",
                r"<strong>情况 ②：$-1\lt\operatorname{Re}\{s\}\lt 2$（两极点之间带状）</strong>：极点 $-1$ 在 ROC 左侧（取右边），极点 $+2$ 在 ROC 右侧（取左边，<strong>别忘加负号！</strong>）：$$h_2(t)=\frac{2}{3}e^{-t}u(t)-\frac{1}{3}e^{2t}u(-t)$$ 该 ROC <strong>包含虚轴 $\operatorname{Re}\{s\}=0$</strong>，故对应<strong>稳定但非因果</strong>的双边系统！",
                r"<strong>情况 ③：$\operatorname{Re}\{s\}\lt -1$（最左极点左侧）</strong>：两极点都在 ROC 右侧，两项全取左边（都加负号！）：$$h_3(t)=\left(-\frac{2}{3}e^{-t}-\frac{1}{3}e^{2t}\right)u(-t)$$ 对应<strong>反因果且不稳定</strong>系统。",
                r"<strong>(2) 能否同时因果且稳定？</strong>不能！因为有理系统函数既因果又稳定的充要条件是全部极点位于左半开平面，而本题有右半平面极点 $s=2\gt 0$，导致“最右极点右侧”与“包含虚轴”水火不容！",
            ],
            r"细看情况 ②：$h_2(t)$ 中左边项 $-\frac{1}{3}e^{2t}u(-t)$ 在 $t\to-\infty$ 时衰减归零，右边项 $\frac{2}{3}e^{-t}u(t)$ 在 $t\to+\infty$ 时也衰减归零，所以整体绝对可积稳定！直观与数学完美统一！",
            tag="作业原题",
        ),
        example(
            "例题 2：由双边拉氏变换与带状 ROC 反推未知参数（对齐作业 9.13 原题）",
            r"设 $g(t)=x(t)+\alpha x(-t)$，其中 $x(t)=\beta e^{-t}u(t)$。已知 $g(t)$ 的拉普拉斯变换为 $G(s)=\frac{s}{s^2-1}$，收敛域为 $-1\lt\operatorname{Re}\{s\}\lt 1$，求常数 $\alpha$ 和 $\beta$。",
            r"两边同步对比法：把 $G(s)$ 拆成部分分式按带状 ROC 写出时域 $g(t)$，或把 $g(t)$ 正变换成 $G(s)$ 直接比对分子！",
            [
                r"<strong>第一步：对 $g(t)$ 取双边拉氏变换</strong>：已知 $x(t)=\beta e^{-t}u(t)\longleftrightarrow \frac{\beta}{s+1}\;(\operatorname{Re}\{s\}\gt -1)$。由时间反转性质 $x(-t)\longleftrightarrow X(-s)=\frac{\beta}{-s+1}=-\frac{\beta}{s-1}\;(\operatorname{Re}\{s\}\lt 1)$。",
                r"<strong>第二步：叠加并合并通分</strong>：交集 ROC 恰好为 $-1\lt\operatorname{Re}\{s\}\lt 1$，代数式为：$$G(s)=\frac{\beta}{s+1}-\frac{\alpha\beta}{s-1}=\frac{\beta(s-1)-\alpha\beta(s+1)}{s^2-1}=\frac{\beta(1-\alpha)s-\beta(1+\alpha)}{s^2-1}$$",
                r"<strong>第三步：对照已知分子 $s$ 解方程组</strong>：$$\begin{cases}\beta(1-\alpha)=1 \\ -\beta(1+\alpha)=0\end{cases} \implies \alpha=-1,\quad \beta=\frac{1}{2}$$",
            ],
            r"代回验证：$g(t)=\frac{1}{2}e^{-t}u(t)-\frac{1}{2}e^{t}u(-t)$（实奇衰减双边信号），变换得 $\frac{1/2}{s+1}+\frac{1/2}{s-1}=\frac{s}{s^2-1}$，丝毫不差！",
            tag="作业原题",
        ),
        warn(
            "高频避坑：双边拉氏反变换与 ROC 4 大扣分死穴",
            [
                r"<strong>左边项反变换漏掉负号！</strong>：$\frac{1}{s+a}\;(\operatorname{Re}\{s\}\lt -a)$ 反变换是 <strong>$-e^{-at}u(-t)$</strong>，前面有一个极其致命的<strong>负号</strong>！漏负号是第 9 章扣分率第一名！",
                r"<strong>写拉氏变换结果不写 ROC</strong>：在双边拉氏变换大题中，只写 $X(s)$ 不标注收敛域 ROC 一律扣过程分，因为没有 ROC 根本不能唯一对应信号！",
                r"<strong>双边信号 $e^{-b|t|}$ 忘记讨论 $b\gt 0$ 的存在前提</strong>：当 $b\le 0$ 时左右收敛域无交集，拉氏变换<strong>不存在</strong>！",
                r"<strong>误认为 ROC 可以穿过极点</strong>：有理函数 ROC 绝对不含极点，它的左右竖直边界线必然紧贴着某两个极点（或伸向 $\pm\infty$）。",
            ],
        ),
        tip(
            "名师口诀与速记闭环",
            [
                r"<strong>口诀</strong>：“<strong>拉氏本质加衰减，双边必写 ROC；右在最右左最左，双边夹带时限全；极点居左变正右，极点居右变负左</strong>。”",
                r"<strong>反变换秒杀口诀</strong>：看着复平面画竖线——“<strong>极点在阴影左面，出 $+e^{pt}u(t)$；极点在阴影右面，出 $-e^{pt}u(-t)$</strong>”！",
            ],
        ),
    ),
    section(
        "ss-ch7-s2",
        "9.4–9.6 零极点几何求值、性质表（表 9.1）与初/终值定理",
        "必背表9.1/9.2",
        intuition(
            "零基础物理直觉：把零极点当成“山峰与峡谷”，沿着虚轴散步就能目测频响！",
            [
                r"想象复平面是一张巨大的弹性橡胶膜：在每个<strong>极点 $p_k$（画叉 `x`）</strong>的位置顶起一根无限高的撑杆（橡胶膜鼓成直冲云霄的山峰），在每个<strong>零点 $z_i$（画圈 `o`）</strong>的位置打一根铁钉把膜死死钉在地面（高度归零成深谷）。当你沿着<strong>虚轴 $s=j\omega$</strong> 散步时，脚下橡胶膜的高度起伏曲线，就是系统的幅频响应 $|H(j\omega)|$！",
                r"用几何向量写出来更惊艳：$|H(j\omega)|=|K|\frac{\prod |j\omega-z_i|}{\prod |j\omega-p_k|}$——<strong>分子是所有零点到点 $j\omega$ 的距离连乘，分母是所有极点到点 $j\omega$ 的距离连乘</strong>！所以如果零点和极点恰好关于虚轴<strong>左右镜面镜像对称</strong>（比如左半平面极点 $-a\pm jb$，右半平面零点 $+a\pm jb$），那么虚轴上任意一点到零点的距离永远精准等于到对称极点的距离，比值恒等于 $1$——<strong>这就是全通系统无需算一句代数就能秒判的几何绝技！</strong>",
                r"此外，<strong>初值定理与终值定理</strong>能让你不用费劲做反变换，光盯着 $sX(s)$ 取 $s\to\infty$ 或 $s\to 0$ 就能瞬间偷看到 $x(0^+)$ 和 $x(\infty)$——但切记终值定理有极其严苛的“安检门”，乱用直接踩雷！",
            ],
        ),
        principle(
            "核心武器库：表 9.1 拉氏变换性质（含 ROC 演变）与初/终值定理严格前提",
            [
                r"<strong>实信号零极点共轭对称定理</strong>：若 $x(t)$ 为实信号，则 $X^*(s)=X(s^*)$，这意味着<strong>一切复数零点和复数极点必然成共轭对出现</strong>（关于实轴上下对称）！",
                r"<strong>卷积/线性运算中的“ROC 扩大现象”</strong>：两信号相加或卷积时，新 ROC <strong>至少包含 $R_1\cap R_2$</strong>——之所以说“至少”，是因为可能发生<strong>零极点抵消</strong>，把原本挡在边界上的极点消掉，从而让 ROC 意外扩大！",
                r"<strong>初值定理与终值定理（高频判断 + 填空！）</strong>：前提均为 <strong>$x(t)$ 是因果信号（$t\lt 0$ 为 $0$）且在 $t=0$ 处不含冲激及高阶奇异项</strong>（即 $X(s)$ 为真分式，分子次数严格小于分母次数）：",
                r"• <strong>初值定理</strong>：$x(0^+)=\lim_{s\to\infty} sX(s)$；",
                r"• <strong>终值定理</strong>：$\lim_{t\to\infty} x(t)=\lim_{s\to 0} sX(s)$，但<strong>额外强制要求：$sX(s)$ 的全部极点必须严格位于左半开平面</strong>（等价于 $X(s)$ 除在原点 $s=0$ 处最多可有一个一阶单极点外，其余所有极点均须满足 $\operatorname{Re}\{p_k\}\lt 0$）！",
            ],
        ),
        table(
            ["性质名称", "时域信号", "$s$ 域变换 $X(s)$", "收敛域（ROC）变化规则"],
            [
                [r"<strong>线性</strong>", r"$ax_1(t)+bx_2(t)$", r"$aX_1(s)+bX_2(s)$", r"至少包含 $R_1\cap R_2$（零极点抵消可扩大）"],
                [r"<strong>时移</strong>", r"$x(t-t_0)$", r"$e^{-st_0}X(s)$", r"$R$ <strong>不变</strong>"],
                [r"<strong>$s$ 域平移</strong>", r"$e^{s_0 t}x(t)$", r"$X(s-s_0)$", r"$R+\operatorname{Re}\{s_0\}$（整体平移）"],
                [r"<strong>时间尺度 / 反转</strong>", r"$x(at)$ / $x(-t)$", r"$\frac{1}{|a|}X(\frac{s}{a})$ / $X(-s)$", r"$aR$ / $-R$（反转后左右互换！）"],
                [r"<strong>时域卷积</strong>", r"$x_1(t)*x_2(t)$", r"$X_1(s)X_2(s)$", r"至少包含 $R_1\cap R_2$（抵消可扩大）"],
                [r"<strong>时域微分</strong>", r"$\frac{\mathrm{d}x(t)}{\mathrm{d}t}$", r"$sX(s)$", r"至少包含 $R$（若消去 $s=0$ 极点可扩大）"],
                [r"<strong>$s$ 域微分</strong>", r"$-tx(t)$（即 $tx(t)$）", r"$\frac{\mathrm{d}X(s)}{\mathrm{d}s}$（即 $-\frac{\mathrm{d}X(s)}{\mathrm{d}s}$）", r"$R$ <strong>不变</strong>"],
                [r"<strong>时域积分</strong>", r"$\int_{-\infty}^{t}x(\tau)\,\mathrm{d}\tau$", r"$\frac{1}{s}X(s)$", r"至少包含 $R\cap\{\operatorname{Re}\{s\}\gt 0\}$"],
            ],
        ),
        diagram(
            "二阶全通系统 X(s)=(s^2-s+1)/(s^2+s+1) 零极点关于虚轴镜像对称几何求值图",
            r"""
                            Im (jw)
                              ^
                              * jw (沿虚轴移动的考察点)
                             /|\
              p1 (-1/2+j√3/2) | z1 (+1/2+j√3/2)
                 x <----------+----------> o   (d_z1 == d_p1 处处相等!)
                              |
              ----------------+----------------> Re (σ)
                              0
                 x <----------+----------> o   (d_z2 == d_p2 处处相等!)
              p2 (-1/2-j√3/2) | z2 (+1/2-j√3/2)

   几何求模: |X(jw)| = (d_z1 * d_z2) / (d_p1 * d_p2) === 1 (对任意 w 恒成立!)
""",
            "记住对称判据：对任意有理函数，只要所有零点都是极点关于虚轴的镜面反射 (z = -p*)，必为全通！",
        ),
        formula(
            "零极点几何公式与初/终值定理",
            [
                r"<strong>零极点几何求模与求相</strong>（设 $X(s)=K\frac{\prod_{i=1}^{M}(s-z_i)}{\prod_{k=1}^{N}(s-p_k)}$）：$$|X(j\omega)|=|K|\frac{\prod_{i=1}^{M}|j\omega-z_i|}{\prod_{k=1}^{N}|j\omega-p_k|}, \qquad \angle X(j\omega)=\angle K+\sum_{i=1}^{M}\angle(j\omega-z_i)-\sum_{k=1}^{N}\angle(j\omega-p_k)$$",
                r"<strong>初值定理与终值定理</strong>（因果、$t=0$ 无冲激）：$$x(0^+)=\lim_{s\to\infty} sX(s), \qquad \lim_{t\to\infty}x(t)=\lim_{s\to 0} sX(s)\;\text{（仅当 }sX(s)\text{ 极点全在左半开平面）}$$",
            ],
        ),
        derivation(
            "一步步推导：为何不能对 cos(ω0 t)u(t) 套用终值定理？以及性质复合推导",
            [
                r"<strong>(1) 终值定理反例警示（必考判断题原理！）</strong>：考虑 $x(t)=\cos(\omega_0 t)u(t)$，其拉氏变换 $X(s)=\frac{s}{s^2+\omega_0^2}\;(\operatorname{Re}\{s\}\gt 0)$。它的两个极点 $s=\pm j\omega_0$ 落在<strong>虚轴上</strong>而非左半开平面！如果你不查极点硬套终值定理，会算出 $\lim_{s\to 0}sX(s)=\lim_{s\to 0}\frac{s^2}{s^2+\omega_0^2}=0$——荒唐！$\cos(\omega_0 t)$ 在 $t\to\infty$ 时永远在 $[-1,+1]$ 之间永不停歇地振荡，极限根本不存在，怎么可能等于 $0$？！同理对 $e^{2t}u(t)\leftrightarrow\frac{1}{s-2}$（极点在右半平面 $s=2$），硬套终值定理也会荒谬地算出 $0$ 而实际发散到 $+\infty$！",
                r"<strong>(2) 复合性质链式验证（作业 9.14 思路）</strong>：记住与傅里叶变换的微妙差异——在拉氏变换里，<strong>$tx(t)\longleftrightarrow -\frac{\mathrm{d}X(s)}{\mathrm{d}s}$</strong>（前面是<strong>负号</strong>而不是 $+j$！因为定义式里是 $e^{-st}$ 对 $s$ 求导直接掉出一个 $-t$！）。",
            ],
        ),
        example(
            "例题 1：零极点几何法证全通 & 性质复合求 Y(s)（对齐作业 9.11 & 9.14）",
            r"(1) 已知 $X(s)=\frac{s^2-s+1}{s^2+s+1}\;(\operatorname{Re}\{s\}\gt -\frac{1}{2})$，用<strong>零极点几何求值法</strong>求 $|X(j\omega)|$；(2) 已知 $x(t)=e^{-3t}u(t)$，利用拉氏变换性质求 $y(t)=t\frac{\mathrm{d}}{\mathrm{d}t}x(t-1)$ 的 $Y(s)$ 与 ROC。",
            r"第 (1) 题算出两对零极点坐标，利用虚轴为垂直平分线的几何对称性秒证 $|X(j\omega)|\equiv 1$；第 (2) 题按“由内向外”顺序依次套时移、时域微分、$s$ 域微分三步性质！",
            [
                r"<strong>(1) 作业 9.11 零极点几何法</strong>：解方程得零点 $z_{1,2}=\frac{1}{2}\pm j\frac{\sqrt{3}}{2}$，极点 $p_{1,2}=-\frac{1}{2}\pm j\frac{\sqrt{3}}{2}$。因为 ROC $\operatorname{Re}\{s\}\gt -\frac{1}{2}$ 包含虚轴，故傅里叶变换存在且等于 $X(j\omega)$。",
                r"观察到 $z_1$ 与 $p_1$ 关于虚轴对称（同纵坐标 $+\frac{\sqrt{3}}{2}$，横坐标互为相反数 $\pm\frac{1}{2}$），$z_2$ 与 $p_2$ 也关于虚轴对称！因此虚轴上任意点 $j\omega$ 到对称点距离严格相等：$|j\omega-z_1|=|j\omega-p_1|$ 且 $|j\omega-z_2|=|j\omega-p_2|$。由几何求模公式：$$|X(j\omega)|=\frac{|j\omega-z_1||j\omega-z_2|}{|j\omega-p_1||j\omega-p_2|}=1\quad (\forall\,\omega\in\mathbb{R})$$ 这是一个二阶全通特性！",
                r"<strong>(2) 作业 9.14 性质三连击</strong>：基础对 $x(t)=e^{-3t}u(t)\longleftrightarrow X(s)=\frac{1}{s+3}\;(\operatorname{Re}\{s\}\gt -3)$。",
                r"① <strong>时移</strong>：$x_1(t)=x(t-1)\longleftrightarrow X_1(s)=\frac{e^{-s}}{s+3}$，ROC 不变（$\operatorname{Re}\{s\}\gt -3$）；",
                r"② <strong>时域微分</strong>：$x_2(t)=\frac{\mathrm{d}}{\mathrm{d}t}x_1(t)\longleftrightarrow X_2(s)=sX_1(s)=\frac{s e^{-s}}{s+3}$，ROC 仍为 $\operatorname{Re}\{s\}\gt -3$；",
                r"③ <strong>乘 $t$（$s$ 域微分取负）</strong>：$y(t)=tx_2(t)\longleftrightarrow Y(s)=-\frac{\mathrm{d}X_2(s)}{\mathrm{d}s}$。套商的求导法则（注意 $(se^{-s})'=e^{-s}(1-s)$）：$$Y(s)=-\frac{e^{-s}(1-s)(s+3)-se^{-s}}{(s+3)^2}=\frac{s^2+3s-3}{(s+3)^2}e^{-s},\qquad \text{ROC: }\operatorname{Re}\{s\}\gt -3$$",
            ],
            r"细心核验 (2) 的分子符号：$-(1-s)(s+3)+s = (s-1)(s+3)+s = s^2+2s-3+s = s^2+3s-3$！注意：原函数 $x(t-1)$ 在 $t=1$ 跳变，求导会产生 $\delta(t-1)$，再乘 $t$ 得 $1\cdot\delta(t-1)\leftrightarrow e^{-s}$，而 $\lim_{s\to\infty}\frac{s^2+3s-3}{(s+3)^2}e^{-s}=e^{-s}$，严丝合缝！",
            tag="作业原题",
        ),
        example(
            "例题 2：初值定理与终值定理合规检查及速算（对齐第 9 章高频填空）",
            r"已知因果信号 $x_1(t)$ 的拉氏变换 $X_1(s)=\frac{2s+6}{s(s+3)}\;(\operatorname{Re}\{s\}\gt 0)$，另有一因果信号 $x_2(t)$ 的拉氏变换 $X_2(s)=\frac{s+5}{s(s^2+4)}\;(\operatorname{Re}\{s\}\gt 0)$。分别判断是否适用初值定理与终值定理，并求出能算的初值与终值。",
            r"先查两道安检门：① 看是否真分式（$t=0$ 无冲激）$\implies$ 判初值定理；② 看 $sX(s)$ 全部极点是否严格在左半开平面 $\implies$ 判终值定理！",
            [
                r"<strong>(1) 分析 $X_1(s)=\frac{2s+6}{s(s+3)}$</strong>：分子 1 次 $\lt$ 分母 2 次（真分式，无冲激），故初值定理适用：$x_1(0^+)=\lim_{s\to\infty}sX_1(s)=\lim_{s\to\infty}\frac{2s+6}{s+3}=2$。检查 $sX_1(s)=\frac{2s+6}{s+3}=\frac{2(s+3)}{s+3}=2$（其实零极点抵消了，没有右半平面和虚轴极点！），终值定理也适用：$\lim_{t\to\infty}x_1(t)=\lim_{s\to 0}sX_1(s)=2$！（事实证明 $X_1(s)=\frac{2}{s}\implies x_1(t)=2u(t)$，初值终值当然都是 $2$！）。",
                r"<strong>(2) 分析 $X_2(s)=\frac{s+5}{s(s^2+4)}$</strong>：分子 1 次 $\lt$ 分母 3 次（真分式），故初值定理适用：$x_2(0^+)=\lim_{s\to\infty}\frac{s+5}{s^2+4}=0$。但检查 $sX_2(s)=\frac{s+5}{s^2+4}$，存在虚轴极点 <strong>$s=\pm j2$</strong>！因此<strong>终值定理绝对不适用</strong>（时域含等幅正弦振荡，终值不存在！）。",
            ],
            r"千万记住：考卷给一个带 $s^2+4$ 或 $(s-1)$ 的分母问终值，第一反应就是回答“终值定理不适用，终值不存在”！",
            tag="高频填空",
        ),
        warn(
            "高频避坑：拉氏性质与初/终值定理 4 大失分点",
            [
                r"<strong>把 $tx(t)$ 的拉氏变换写错成 $+\frac{\mathrm{d}X(s)}{\mathrm{d}s}$ 或 $+j\frac{\mathrm{d}X}{\mathrm{d}s}$</strong>：拉氏变换是 <strong>$tx(t)\leftrightarrow -\frac{\mathrm{d}X(s)}{\mathrm{d}s}$</strong>（负号，没有 $j$）！别和傅里叶变换的 $+j\frac{\mathrm{d}X}{\mathrm{d}\omega}$ 串台！",
                r"<strong>不查极点盲目套用终值定理</strong>：凡是 $sX(s)$ 在右半平面或虚轴（包括原点重极点 $1/s^2$！）存在极点，终值定理一律失效！",
                r"<strong>对假分式直接套初值定理</strong>：例如 $X(s)=\frac{s+1}{s+2}=1-\frac{1}{s+2}$ 对应 $\delta(t)-e^{-2t}u(t)$，直接算 $\lim_{s\to\infty}sX(s)=\infty$ 爆掉！必须先把常数 $1$（冲激项）长除分离出来，再对剩下的真分式 $-\frac{1}{s+2}$ 用初值定理得 $x(0^+)=-1$！",
                r"<strong>忽略时域反转对 ROC 的翻折</strong>：$x(-t)\leftrightarrow X(-s)$，若原 ROC 为 $\operatorname{Re}\{s\}\gt -2$，反转后必须同步翻折为 $\operatorname{Re}\{s\}\lt +2$！",
            ],
        ),
        tip(
            "名师口诀与速记闭环",
            [
                r"<strong>口诀</strong>：“<strong>零点成谷极成峰，关于虚轴对称必全通；乘 $t$ 变负 $s$ 导，时移不改收敛域；初值无穷终值零，终值先查极点全居左</strong>。”",
                r"<strong>自查武器</strong>：做完任何因果拉氏反变换 $x(t)$ 后，花 3 秒钟用初值定理 $\lim_{s\to\infty}sX(s)$ 核对你的 $x(0^+)$，能瞬间揪出 $90\%$ 的部分分式计算错误！",
            ],
        ),
    ),
    section(
        "ss-ch7-s3",
        "9.7–9.9 系统函数 H(s) 判定与单边拉氏解初值问题",
        "期末压轴",
        intuition(
            "零基础物理直觉：用 H(s) 一秒定系统生死，用单边拉氏一锅端掉非零初值微分方程！",
            [
                r"把第 2 章痛苦的 $h(t)$ 因果/稳定积分检查，和第 9 章的 ROC 结合起来，立刻诞生全书最爽的三大黄金判据：① <strong>稳定 $\iff$ ROC 包含虚轴</strong>（因为虚轴就是傅里叶变换所在，能算傅里叶变换就绝对可积稳定！）；② <strong>因果 $\implies$ ROC 在最右极点右侧</strong>（当 $H(s)$ 是有理分式时双向等价！）；③ 两者一合并：<strong>有理因果系统稳定的充要条件 = 全部极点严格躲在左半开平面（$\operatorname{Re}\{p_k\}\lt 0$）</strong>！——一个极点敢踩上虚轴或越界去右半平面，系统立马崩溃！",
                r"但小心一个老师最爱拿来“团灭全班”的反例：如果 $H(s)=\frac{e^s}{s+1}$ 且 ROC 为 $\operatorname{Re}\{s\}\gt -1$，ROC 确实在最右极点右侧且包含虚轴，它因果吗？<strong>不因果！</strong>因为 $e^{+s}$ 是<strong>超前 $1$ 秒</strong>（非有理函数！），反变换得 $h(t)=e^{-(t+1)}u(t+1)$，从 $t=-1$ 就提前响应了！所以“最右极点右侧 $\implies$ 因果”<strong>只对有理系统函数成立</strong>！",
                r"最后压轴大杀器——<strong>单边拉普拉斯变换 $\mathcal{X}(s)=\int_{0^-}^{\infty}x(t)e^{-st}\mathrm{d}t$</strong>！现实电路里电容原本带电 $y(0^-)=3\,\text{V}$、电感原本带流，用双边拉氏没法塞初值；但把积分下限钉死在 $t=0^-$ 后，对导数做一次分部积分，初值 $y(0^-),y'(0^-)$ 自动作为常数项跳进代数方程！解出 $\mathcal{Y}(s)$ 时，<strong>所有由初值带来的项天然构成零输入响应 $\mathcal{Y}_{zi}(s)$，所有由外部输入 $X(s)$ 带来的项天然构成零状态响应 $\mathcal{Y}_{zs}(s)$</strong>，连猜特解都免了，一步直通满分！",
            ],
        ),
        principle(
            "核心大法：H(s) 因果稳定充要体系、负反馈公式与单边拉氏解初值五步法",
            [
                r"<strong>用系统函数 $H(s)$ 判定 LTI 系统性质三大黄金结论</strong>：",
                r"① <strong>BIBO 稳定性（对一切系统充要）</strong>：系统稳定 $\iff$ $H(s)$ 的 ROC 包含虚轴（$j\omega$ 轴）。",
                r"② <strong>因果性（警惕有理前提！）</strong>：因果 $\implies$ ROC 位于最右极点右侧；<strong>当且仅当 $H(s)$ 为有理函数（且分子次数 $\le$ 分母次数）时逆命题成立</strong>！非有理反例 $H(s)=\frac{e^s}{s+1}\;(\operatorname{Re}\{s\}\gt -1)$ 稳定但非因果！",
                r"③ <strong>因果且稳定（有理 $H(s)$ 充要）</strong>：全部极点严格位于左半开平面（$\operatorname{Re}\{p_i\}\lt 0$）。",
                r"<strong>系统互联的 $s$ 域代数化</strong>：并联 $H_1+H_2$；级联 $H_1 H_2$；<strong>负反馈闭环系统函数 $H(s)=\frac{H_1(s)}{1+G(s)H_1(s)}$</strong>（前向 $H_1$、反馈 $G$，正反馈分母改减号）。",
                r"<strong>为什么单边拉氏积分下限必须取 $0^-$ 而不是 $0^+$？</strong>因为真实输入常在 $t=0$ 处包含冲激 $\delta(t)$（或者开关跳变导致系统状态在 $0^-$ 到 $0^+$ 瞬间跳变），取 $0^-$ 可以完整包住 $t=0$ 处的冲激且直接使用已知的<strong>开关动作前初始储能 $y(0^-),y'(0^-)$</strong>，无需费力推算跳变后的 $y(0^+)$！",
            ],
        ),
        table(
            ["系统函数 / 互联 / 变换", "核心结论 / 数学公式", "考场致命陷阱与反例提醒"],
            [
                [r"<strong>BIBO 稳定</strong>", r"ROC 包含 $j\omega$ 轴（$\operatorname{Re}\{s\}=0$）", r"对有理和非有理函数均充要"],
                [r"<strong>因果性</strong>", r"有理 $H(s)$：ROC 在最右极点右侧（且真/假分式分子阶$\le$分母阶）", r"<strong>反例</strong>：$H(s)=\frac{e^s}{s+1}\;(\operatorname{Re}\{s\}\gt -1)$ <strong>稳定但非因果</strong>！"],
                [r"<strong>因果且稳定</strong>", r"有理 $H(s)$ 全部极点满足 $\operatorname{Re}\{p_i\}\lt 0$", r"虚轴上的极点（如 $s=0$ 或 $\pm j\omega_0$）属于<strong>不稳定</strong>！"],
                [r"<strong>负反馈闭环</strong>", r"$H(s)=\frac{H_1(s)}{1+G(s)H_1(s)}$", r"分母“负反馈用加号，正反馈用减号”"],
                [r"<strong>单边拉氏微分</strong>", r"$y'(t)\leftrightarrow s\mathcal{Y}(s)-y(0^-)$；$y''(t)\leftrightarrow s^2\mathcal{Y}(s)-sy(0^-)-y'(0^-)$", r"所有初值项一律带<strong>负号</strong>且都是 <strong>$0^-$</strong> 值！"],
                [r"<strong>假分式反变换</strong>", r"先多项式长除拆出 $A_0+A_1 s+\cdots+$ 真分式", r"$1\leftrightarrow\delta(t)$，$s\leftrightarrow\delta'(t)=u_1(t)$（冲激偶）"],
            ],
        ),
        diagram(
            "单边拉普拉斯变换解含非零初值 LCCDE 的“零输入 + 零状态”自动分离架构",
            r"""
  含初值微分方程:  y'' + a1*y' + a0*y = b0*x(t),   已知 y(0-), y'(0-)
                        |
                        |  两边取单边拉氏变换 (0- 到 +∞)
                        v
  [s^2*Y - s*y(0-) - y'(0-)] + a1*[s*Y - y(0-)] + a0*Y = b0*X(s)
                        |
                        |  把初值移到右边，除以特征多项式 D(s) = s^2 + a1*s + a0
                        v
           (s + a1)*y(0-) + y'(0-)               b0 * X(s)
  Y(s) = ---------------------------     +     -------------
                     D(s)                           D(s)
             \_________________/               \___________/
              零输入响应 Y_zi(s)               零状态响应 Y_zs(s)
             (只含初值，与输入无关)            (只含输入，初值为零)
""",
            "解完后分别部分分式展开并查表反变换（全部乘 u(t)），零输入、零状态、全响应一步全出！",
        ),
        formula(
            "单边拉普拉斯变换微分与积分核心公式",
            [
                r"<strong>单边拉氏定义</strong>：$$\mathcal{X}(s)=\mathcal{UL}\{x(t)\}=\int_{0^-}^{\infty} x(t)e^{-st}\,\mathrm{d}t \quad \text{（ROC 永远为右半平面，无需另写右边）}$$",
                r"<strong>单边微分性质（必背到肌肉记忆！）</strong>：$$\frac{\mathrm{d}y(t)}{\mathrm{d}t} \longleftrightarrow s\mathcal{Y}(s)-y(0^-), \qquad \frac{\mathrm{d}^2 y(t)}{\mathrm{d}t^2} \longleftrightarrow s^2\mathcal{Y}(s)-sy(0^-)-y'(0^-)$$",
                r"<strong>一般 $n$ 阶单边微分</strong>：$$\frac{\mathrm{d}^n y(t)}{\mathrm{d}t^n} \longleftrightarrow s^n\mathcal{Y}(s)-\sum_{k=0}^{n-1} s^{n-1-k} y^{(k)}(0^-)$$",
            ],
        ),
        derivation(
            "一步步严格推导：单边拉氏微分性质（含 y(0-) 由来）与假分式长除法",
            [
                r"<strong>(1) 分部积分推导单边一阶微分</strong>：$$\mathcal{UL}\!\left\{\frac{\mathrm{d}y(t)}{\mathrm{d}t}\right\}=\int_{0^-}^{\infty} y'(t)e^{-st}\,\mathrm{d}t = \Big[y(t)e^{-st}\Big]_{0^-}^{\infty} - \int_{0^-}^{\infty} y(t)(-se^{-st})\,\mathrm{d}t$$ 在 ROC 内 $\lim_{t\to\infty} y(t)e^{-st}=0$，下限代入 $t=0^-$ 得 $-y(0^-)e^0=-y(0^-)$，后项提 $s$ 恰好是 $+s\mathcal{Y}(s)$！于是得 <strong>$s\mathcal{Y}(s)-y(0^-)$</strong>！",
                r"<strong>(2) 递归推导二阶微分</strong>：令 $z(t)=y'(t)$，反复套用一阶公式：$$\mathcal{UL}\{y''(t)\}=s\mathcal{UL}\{y'(t)\}-y'(0^-)=s\big[s\mathcal{Y}(s)-y(0^-)\big]-y'(0^-)=s^2\mathcal{Y}(s)-sy(0^-)-y'(0^-)$$",
                r"<strong>(3) 假分式长除法示例（课件 P81 例 2）</strong>：给定 $\mathcal{X}(s)=\frac{s^2-3}{s+2}$，分子 2 次 $\ge$ 分母 1 次，不能直接套真分式部分分式！做多项式长除：$s^2-3=(s+2)(s-2)+1$，故 $$\mathcal{X}(s)=s-2+\frac{1}{s+2} \longleftrightarrow \delta'(t)-2\delta(t)+e^{-2t}u(t)$$ 常数项出冲激 $\delta(t)$，一次项 $s$ 出冲激偶 $\delta'(t)=u_1(t)$！",
            ],
        ),
        example(
            "例题 1：单边拉普拉斯变换解含非零初值二阶微分方程（对齐作业 9.27 期末压轴大题！）",
            r"某增量线性系统由微分方程 $\frac{\mathrm{d}^2y(t)}{\mathrm{d}t^2}+3\frac{\mathrm{d}y(t)}{\mathrm{d}t}+2y(t)=x(t)$ 描述，输入 $x(t)=2u(t)$，初始条件为 $y(0^-)=3,\;y'(0^-)=-5$。试用单边拉普拉斯变换分别求出系统的<strong>零输入响应 $y_{zi}(t)$</strong>、<strong>零状态响应 $y_{zs}(t)$</strong> 和<strong>全响应 $y(t)$</strong>（$t\ge 0$）。",
            r"把单边二阶/一阶微分公式工整代入方程，千万别把零输入项和零状态项混在一起通分！先分开算各自反变换，最后加起来核验 $y(0^+)=3,\;y'(0^+)=-5$！",
            [
                r"<strong>第一步：两边取单边拉氏变换</strong>：输入 $\mathcal{X}(s)=\mathcal{UL}\{2u(t)\}=\frac{2}{s}$。方程变为：$$\big[s^2\mathcal{Y}(s)-3s-(-5)\big]+3\big[s\mathcal{Y}(s)-3\big]+2\mathcal{Y}(s)=\frac{2}{s}$$",
                r"<strong>第二步：整理合并并分离 $\mathcal{Y}_{zi}(s)$ 与 $\mathcal{Y}_{zs}(s)$</strong>：左边初值常数为 $-3s+5-9=-3s-4$，移到右边变 $+3s+4$！两边同除以 $(s^2+3s+2)=(s+1)(s+2)$：$$\mathcal{Y}(s)=\underbrace{\frac{3s+4}{(s+1)(s+2)}}_{\mathcal{Y}_{zi}(s)}+\underbrace{\frac{2}{s(s+1)(s+2)}}_{\mathcal{Y}_{zs}(s)}$$",
                r"<strong>第三步：求零输入响应 $y_{zi}(t)$</strong>：对 $\mathcal{Y}_{zi}(s)$ 用遮盖法展开：$$\mathcal{Y}_{zi}(s)=\frac{3(-1)+4}{-1+2}\cdot\frac{1}{s+1}+\frac{3(-2)+4}{-2+1}\cdot\frac{1}{s+2}=\frac{1}{s+1}+\frac{2}{s+2}$$ 反变换得：$$y_{zi}(t)=\left(e^{-t}+2e^{-2t}\right)u(t)$$",
                r"<strong>第四步：求零状态响应 $y_{zs}(t)$</strong>：对 $\mathcal{Y}_{zs}(s)$ 用遮盖法展开：$$\mathcal{Y}_{zs}(s)=\frac{2}{1\times 2}\cdot\frac{1}{s}+\frac{2}{(-1)(1)}\cdot\frac{1}{s+1}+\frac{2}{(-2)(-1)}\cdot\frac{1}{s+2}=\frac{1}{s}-\frac{2}{s+1}+\frac{1}{s+2}$$ 反变换得：$$y_{zs}(t)=\left(1-2e^{-t}+e^{-2t}\right)u(t)$$",
                r"<strong>第五步：合并全响应 $y(t)$</strong>：$$y(t)=y_{zi}(t)+y_{zs}(t)=\left(1-e^{-t}+3e^{-2t}\right)u(t)$$",
            ],
            r"三重铁血验算：① 验初值 $y(0^+)=1-1+3=3=y(0^-)$，正确！② 验一阶导 $y'(t)=(e^{-t}-6e^{-2t})u(t)\implies y'(0^+)=1-6=-5=y'(0^-)$，正确！③ 验稳态终值 $y(\infty)=1$，代入原方程 $0+0+2(1)=2=x(\infty)$，100% 满分无误！",
            tag="期末压轴母题",
        ),
        example(
            "例题 2：由极点、直流特性与初值逆向确定系统函数 H(s)（对齐第 9 章课件例 9.26）",
            r"已知连续时间 LTI 系统满足四条件：① 系统因果；② $H(s)$ 为有理函数且仅有两个极点 $s=-2$ 和 $s=4$；③ 若输入 $x(t)=1$，则输出 $y(t)=0$；④ 单位冲激响应满足 $h(0^+)=4$。确定 $H(s)$、ROC 与 $h(t)$。",
            r"四条线索条条对应 $H(s)$ 的一个零件：极点定分母、因果定 ROC、直流零输出定零点 $s=0$、初值定理 $h(0^+)=4$ 定总增益 $K$！",
            [
                r"<strong>步骤 1（定分母与 ROC）</strong>：由条件②，分母为 $(s+2)(s-4)$；由条件①因果且有理，ROC 必位于最右极点右侧，即 <strong>$\operatorname{Re}\{s\}\gt 4$</strong>。",
                r"<strong>步骤 2（由直流零输出定零点）</strong>：输入 $x(t)=1=e^{0\cdot t}$ 时，由特征函数定理输出 $y(t)=H(0)\cdot 1=0\implies H(0)=0$，故分子必含因子 $s$！（注：其实严格来说 $s=0$ 不在 ROC 内需看稳态或理解为系统函数在 $s=0$ 有零点，且为使 $h(0^+)=4$ 有限非零，分子次数必比分母低 $1$ 次即 $1$ 次！）。于是设 $H(s)=\frac{Ks}{(s+2)(s-4)}$。",
                r"<strong>步骤 3（由初值定理定常数 $K$）</strong>：$$h(0^+)=\lim_{s\to\infty} sH(s)=\lim_{s\to\infty}\frac{Ks^2}{(s+2)(s-4)}=K=4$$ 故确定系统函数为 $$H(s)=\frac{4s}{(s+2)(s-4)},\qquad \operatorname{Re}\{s\}\gt 4$$",
                r"<strong>步骤 4（反变换求 $h(t)$）</strong>：部分分式展开 $H(s)=\frac{4/3}{s+2}+\frac{8/3}{s-4}$，由因果 ROC 得 $h(t)=\left(\frac{4}{3}e^{-2t}+\frac{8}{3}e^{4t}\right)u(t)$（检验 $h(0^+)=\frac{4}{3}+\frac{8}{3}=4$！）。",
            ],
            r"系统稳定性追问：因为 ROC $\operatorname{Re}\{s\}\gt 4$ 不包含虚轴（存在右半平面极点 $s=4$），该因果系统是<strong>不稳定</strong>的。",
            tag="课件原例",
        ),
        warn(
            "高频避坑：系统函数与单边拉氏压轴题 4 大失分雷区",
            [
                r"<strong>看到“ROC 在最右极点右侧”就盲目判定系统因果</strong>：先盯一眼 $H(s)$ 是不是有理分式！若含 $e^{+as}\;(a\gt 0)$ 因子（如 $H(s)=\frac{e^s}{s+1}$），它是非有理超前系统，<strong>不因果</strong>！",
                r"<strong>单边拉氏二阶微分漏掉 $sy(0^-)$ 中的 $s$ 或把负号写错</strong>：牢记 $s^2\mathcal{Y}(s)-sy(0^-)-y'(0^-)$，最高次项配 $0$ 阶初值、低一次项配 $1$ 阶初值，前面全是<strong>减号</strong>！",
                r"<strong>写完单边拉氏反变换忘记补乘 $u(t)$</strong>：单边拉氏只定义在 $t\ge 0^-$，最终结果务必写明 $u(t)$ 或标明 $t\ge 0$！",
                r"<strong>压轴题算完不验 $y(0^+)$ 和 $y'(0^+)$</strong>：当微分方程右边不含 $x'(t)$ 等导数项时，解出的全响应必然满足 $y(0^+)=y(0^-)$ 和 $y'(0^+)=y'(0^-)$！花 10 秒验算这一步，就能守住 15 分压轴大题绝不翻车！",
            ],
        ),
        tip(
            "名师口诀与全书大闭环",
            [
                r"<strong>口诀</strong>：“<strong>稳定看 ROC 含虚轴，因果有理最右极；因果且稳全居左，遇 $e^{+s}$ 防反例；单边微分减 $0^-$，初值移右拆零入；假分先除再展开，算完初值必回验</strong>。”",
                r"<strong>三维知识大闭环</strong>：至此你已彻底打通《信号与系统》全 8 章的“<strong>时域（卷积/微分方程）$\to$ 频域（CTFS/DTFS/CTFT/Bode/采样/通信）$\to$ 复频域（拉普拉斯 $s$ 平面与单边初值）</strong>”三维立体思维！去课后作业专区和模考卷检验战果吧！",
            ],
        ),
    ),
]
