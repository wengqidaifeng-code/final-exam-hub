# -*- coding: utf-8 -*-
"""Signals & Systems study guide sections: Chapter 3 (ch=2) and Chapter 4 (ch=3)."""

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

CH2_SECTIONS = [
    section(
        "ss-ch2-s1",
        "3.2–3.3 特征函数与连续时间傅里叶级数（CTFS）",
        "核心公式",
        intuition(
            "零基础物理直觉：为什么偏偏把信号拆成复指数（光学棱镜与音乐和弦）",
            [
                r"你听钢琴同时按下 C-E-G 三个键，空气里的气压波形看起来弯弯曲曲毫无规律；但耳朵里的耳蜗像一台天然的频率分析仪，瞬间把它拆解成了“基音 + 三度音 + 五度音”三个纯粹的正弦波！<strong>傅里叶级数（CTFS）</strong>干的就是耳朵和光学棱镜的活：<strong>把任意周期信号 $x(t)$ 拆解成一系列转速为整数倍（$k\omega_0$）的旋转复指数指针 $e^{jk\omega_0 t}$ 的加权和</strong>。",
                r"可是正交基那么多（多项式、方波、小波），为什么《信号与系统》对复指数 $e^{st}$ 情有独钟？因为 <strong>$e^{st}$ 是一切 LTI 系统的“特征函数”</strong>！普通的方波穿过 RC 电路后被磨得面目全非（必须硬算卷积），但 $e^{st}$ 穿过任何 LTI 系统后，<strong>出来的依然是原汁原味的 $e^{st}$</strong>，仅仅在前面乘了一个复常数 $H(s)$（改变幅度和相移）！这就好比给矩阵做特征值分解——把信号拆成特征函数之和，复杂的卷积运算瞬间坍缩成了小学乘法！",
                r"至于周期矩形脉冲的参数规律，只要记住一根橡皮筋的直觉：<strong>时域越挤，频域越胖（时缩频展）</strong>；脉冲间隔 $T_0$ 拉得越远，相邻谱线靠得越紧（越来越像下一章的连续频谱密度！）。",
            ],
        ),
        principle(
            "核心框架：特征函数定理、CTFS 变换对与周期矩形脉冲频谱三特征",
            [
                r"<strong>特征函数与特征值</strong>：若连续 LTI 系统冲激响应为 $h(t)$，输入 $x(t)=e^{st}$（$s\in\mathbb{C}$），则输出 $y(t)=H(s)e^{st}$，其中特征值 $H(s)=\int_{-\infty}^{\infty} h(\tau)e^{-s\tau}\,\mathrm{d}\tau$ 称为<strong>系统函数</strong>；特别地，令 $s=j\omega$ 时，$H(j\omega)$ 称为<strong>频率响应</strong>。离散 LTI 系统同理，$z^n\to H(z)z^n$。",
                r"<strong>CTFS 频谱三大特征（必考填空！）</strong>：对于周期为 $T$（$\omega_0=\frac{2\pi}{T}$）的连续周期信号，其频谱 $a_k$ 具有<strong>离散性</strong>（只在离散频点出现，间隔 $\omega_0$）、<strong>谐波性</strong>（只出现在基波频率的整数倍 $k\omega_0$ 处）和<strong>收敛性</strong>（随着 $|k|\to\infty$，谱线幅度按 $1/|k|$ 或更快衰减趋于 $0$）。",
                r"<strong>周期矩形脉冲参数变化规律（必考单选！）</strong>：对脉宽 $2T_1$、周期 $T_0$ 的偶对称周期方波，$a_k=\frac{2T_1}{T_0}\operatorname{Sa}(k\omega_0 T_1)$，包络过零点在 $\omega=\pm\frac{m\pi}{T_1}$。",
            ],
        ),
        table(
            ["参数调节方式", "谱线间隔 $\\omega_0=\\frac{2\\pi}{T_0}$", "谱线高度 $a_0=\\frac{2T_1}{T_0}$", "包络形状与过零点 $\\omega=\\frac{\\pi}{T_1}$"],
            [
                [r"<strong>$T_1$ 不变，$T_0\uparrow$</strong>（脉冲变稀疏）", r"<strong>变密</strong>（$\omega_0\downarrow$）", r"<strong>降低</strong>（占空比变小）", r"包络形状与过零点位置<strong>完全不变</strong>"],
                [r"<strong>$T_0$ 不变，$T_1\downarrow$</strong>（脉冲变窄）", r"<strong>不变</strong>", r"<strong>降低</strong>", r"<strong>零点外移，主瓣展宽</strong>（时缩频展！）"],
                [r"<strong>极限 $T_0\to\infty$</strong>（变非周期）", r"谱线密集成连续频谱", r"$a_k\to 0$，但 $T_0 a_k\to X(j\omega)$", r"自然演变为第 4 章 <strong>CTFT 连续谱</strong>！"],
            ],
        ),
        diagram(
            "偶对称周期矩形脉冲的时域波形与抽样函数 Sa 包络离散谱",
            r"""
  时域 x(t) (周期 T0, 脉宽 2T1)             频域包络 T0*ak = 2*T1*Sa(w*T1)
       ^                                             ^
   1 --+--  +----+        +----+                2T1  |      |
       |    |    |        |    |                     |    | | |
   ----+----+----+--------+----+----> t              |  | | | | |        |
     -T1    0   T1      T0-T1 T0+T1       -----------+--+--+-+-+--+------+---> w
                                                  -pi/T1   0   pi/T1  2pi/T1
  基波间隔 w0 = 2pi/T0；主瓣内(0到pi/T1)谱线数 = T0/(2T1) (占空比的倒数)
""",
            "牢记：包络零点只由脉宽 2T1 决定（w = ±π/T1），谱线间距只由周期 T0 决定（w0 = 2π/T0）！",
        ),
        formula(
            "特征函数、CTFS 综合/分析公式与周期矩形脉冲频谱",
            [
                r"<strong>CTFS 综合公式（时域合成）与分析公式（求系数）</strong>：$$x(t)=\sum_{k=-\infty}^{\infty} a_k e^{jk\omega_0 t}, \qquad a_k = \frac{1}{T}\int_{T} x(t)e^{-jk\omega_0 t}\,\mathrm{d}t, \qquad a_0=\frac{1}{T}\int_{T} x(t)\,\mathrm{d}t$$",
                r"<strong>周期矩形脉冲系数（必背！）</strong>：$$a_0=\frac{2T_1}{T_0}, \qquad a_k = \frac{\sin(k\omega_0 T_1)}{k\pi} = \frac{2T_1}{T_0}\operatorname{Sa}(k\omega_0 T_1)\quad (k\neq 0), \qquad \operatorname{Sa}(x)=\frac{\sin x}{x}$$",
                r"符号说明：$\int_T$ 表示在<strong>任意一个完整周期</strong>（如 $[0,T]$ 或 $[-T/2,T/2]$）上积分；$a_0$ 是信号的直流分量（平均值）；欧拉公式 $\cos\theta=\frac{e^{j\theta}+e^{-j\theta}}{2},\;\sin\theta=\frac{e^{j\theta}-e^{-j\theta}}{2j}$ 用于直接读出三角信号的 $a_k$。",
            ],
        ),
        derivation(
            "一步步严格推导：LTI 特征函数定理、CTFS 分析公式与周期方波系数",
            [
                r"<strong>(1) 证明 $e^{st}$ 是 LTI 特征函数</strong>：将 $x(t)=e^{st}$ 代入卷积积分 $y(t)=\int_{-\infty}^{\infty} h(\tau)x(t-\tau)\,\mathrm{d}\tau$：$$y(t)=\int_{-\infty}^{\infty} h(\tau)e^{s(t-\tau)}\,\mathrm{d}\tau = e^{st}\underbrace{\int_{-\infty}^{\infty} h(\tau)e^{-s\tau}\,\mathrm{d}\tau}_{H(s)} = H(s)e^{st}$$ 只要该积分收敛，输出就严格等于输入乘以复数特征值 $H(s)$！",
                r"<strong>(2) 由复指数正交性推导 $a_k$</strong>：在综合公式 $x(t)=\sum_{k=-\infty}^{\infty} a_k e^{jk\omega_0 t}$ 两边同乘 $e^{-jm\omega_0 t}$ 并在一个周期 $T$ 上积分：$$\int_T x(t)e^{-jm\omega_0 t}\,\mathrm{d}t = \sum_{k=-\infty}^{\infty} a_k \int_T e^{j(k-m)\omega_0 t}\,\mathrm{d}t$$ 当 $k\ne m$ 时，$e^{j(k-m)\omega_0 t}$ 在周期 $T$ 内正好转整数圈，积分为 $0$；仅当 $k=m$ 时被积函数恒为 $1$，积分等于 $T$！因此右边只剩 $T a_m$，除过去即得 $a_m=\frac{1}{T}\int_T x(t)e^{-jm\omega_0 t}\,\mathrm{d}t$。",
                r"<strong>(3) 积分推导周期矩形脉冲 $a_k$</strong>：取对称周期 $[-T_0/2, T_0/2]$，脉冲仅在 $[-T_1, T_1]$ 上为 $1$：当 $k=0$ 时 $a_0=\frac{1}{T_0}\int_{-T_1}^{T_1}1\,\mathrm{d}t=\frac{2T_1}{T_0}$；当 $k\ne 0$ 时：$$a_k=\frac{1}{T_0}\int_{-T_1}^{T_1} e^{-jk\omega_0 t}\,\mathrm{d}t=\frac{1}{-jk\omega_0 T_0}\left(e^{-jk\omega_0 T_1}-e^{jk\omega_0 T_1}\right)=\frac{2\sin(k\omega_0 T_1)}{k\omega_0 T_0}=\frac{\sin(k\omega_0 T_1)}{k\pi}$$ 最后一步代入了 $\omega_0 T_0=2\pi$，上下同乘 $2T_1/T_0$ 即写成 $\frac{2T_1}{T_0}\operatorname{Sa}(k\omega_0 T_1)$。",
            ],
        ),
        example(
            "例题 1：三角信号观察法求 ω0 与 CTFS 系数，及由系数反推时域（对齐作业 3.4 & 3.8）",
            r"(1) 求 $x(t)=\sin\!\left(\frac{2\pi}{3}t\right)+2\cos\!\left(\frac{5\pi}{3}t\right)$ 的基波角频率 $\omega_0$ 及全部非零 CTFS 系数 $a_k$；(2) 已知某连续周期信号 $T=2$，非零系数仅为 $a_1=j,\;a_{-1}=-j,\;a_3=2,\;a_{-3}=-2$，求 $x(t)$。",
            r"遇到正弦/余弦线性组合，<strong>绝对不要去套积分公式</strong>！直接用欧拉公式展开，先找所有角频率的最大公约数定出 $\omega_0$，再按指数上的 $k$ 一眼读出 $a_k$！",
            [
                r"<strong>(1) 求 $\omega_0$ 与 $a_k$</strong>：两分量角频率为 $\omega_1=\frac{2\pi}{3}=2\cdot\frac{\pi}{3}$ 和 $\omega_2=\frac{5\pi}{3}=5\cdot\frac{\pi}{3}$，最大公约数即基波角频率 $\omega_0=\frac{\pi}{3}$（对应基波周期 $T=\frac{2\pi}{\omega_0}=6$）。",
                r"用欧拉公式展开：$$x(t)=\frac{e^{j2\omega_0 t}-e^{-j2\omega_0 t}}{2j}+2\cdot\frac{e^{j5\omega_0 t}+e^{-j5\omega_0 t}}{2}=-\frac{j}{2}e^{j2\omega_0 t}+\frac{j}{2}e^{-j2\omega_0 t}+e^{j5\omega_0 t}+e^{-j5\omega_0 t}$$ 对照 $\sum a_k e^{jk\omega_0 t}$ 直接读出：$a_2=-\frac{j}{2},\;a_{-2}=\frac{j}{2},\;a_5=1,\;a_{-5}=1$，其余 $a_k=0$。",
                r"<strong>(2) 由系数反推时域（作业 3.8）</strong>：由 $T=2$ 得 $\omega_0=\frac{2\pi}{2}=\pi$。代入综合公式配对合并：$$x(t)=je^{j\pi t}-je^{-j\pi t}+2e^{j3\pi t}-2e^{-j3\pi t}=j(2j\sin\pi t)+2(2j\sin 3\pi t)=-2\sin(\pi t)+4j\sin(3\pi t)$$",
            ],
            r"细心核验第 (2) 问：$a_3=2,\;a_{-3}=-2$ 不满足实信号共轭对称（$a_3^*=2\neq -2$），因此结果含虚部 $4j\sin(3\pi t)$ 是完全正确的！考场千万别乱改符号凑实数。",
            tag="作业原题",
        ),
        example(
            "例题 2：分段周期波形直接积分求 CTFS 系数（对齐作业 3.4(2) 思路）",
            r"设连续周期信号 $x(t)$ 周期 $T=4$，在一个周期 $(-1,3]$ 内定义为 $x(t)=\begin{cases}1, & -1\lt t\le 1 \\ 0, & 1\lt t\le 3\end{cases}$。求其 CTFS 系数 $a_k$，并指出哪些 $k$ 对应的谐波为零。",
            r"观察这个信号正好是脉宽 $2T_1=2$（即 $T_1=1$）、周期 $T_0=4$ 的偶对称周期方波！既可以直接套公式秒杀，也能用积分验证。",
            [
                r"确认参数：$T_0=4\implies \omega_0=\frac{2\pi}{4}=\frac{\pi}{2}$，半脉宽 $T_1=1$，占空比 $\frac{2T_1}{T_0}=\frac{1}{2}$。",
                r"计算直流项 $a_0=\frac{2T_1}{T_0}=\frac{1}{2}$；对 $k\neq 0$ 代入周期矩形脉冲公式：$$a_k=\frac{\sin(k\omega_0 T_1)}{k\pi}=\frac{\sin(k\pi/2)}{k\pi}$$",
                r"分析零谐波：当 $k$ 为非零<strong>偶数</strong>（$k=\pm 2, \pm 4, \dots$）时，$\sin(k\pi/2)=0\implies a_k=0$！即占空比为 $50\%$ 的对称方波<strong>不含任何偶次谐波</strong>；当 $k$ 为奇数时，$a_k=\frac{(-1)^{(k-1)/2}}{k\pi}$。",
            ],
            r"工程常识验证：数字电路里的标准 $50\%$ 占空比时钟方波，在频谱仪上只能看到基频 $f_0$、$3f_0$、$5f_0$、$7f_0$ 等奇次谐波，偶次谐波全军覆没！",
            tag="高频母题",
        ),
        warn(
            "高频避坑：CTFS 系数与欧拉展开 4 大易错点",
            [
                r"<strong>$\frac{1}{2j}$ 化简漏负号</strong>：记住 $\frac{1}{j}=-j$！所以 $\sin(\omega_0 t)=\frac{e^{j\omega_0 t}-e^{-j\omega_0 t}}{2j}=-\frac{j}{2}e^{j\omega_0 t}+\frac{j}{2}e^{-j\omega_0 t}$，正频率 $a_1=-\frac{j}{2}$ 带负号，极易写反！",
                r"<strong>算 $a_k$ 时忘记把 $k=0$ 单独拆出来算</strong>：直接把 $k=0$ 塞进 $\frac{\sin(k\omega_0 T_1)}{k\pi}$ 会得出 $\frac{0}{0}$，考卷必须显式写出 $a_0$ 的值（或注明用洛必达极限）。",
                r"<strong>找基波角频率 $\omega_0$ 时把最小公倍数和最大公约数搞混</strong>：已知各分量<strong>周期</strong> $T_1,T_2$ 求总周期 $T_0$ 取<strong>最小公倍数</strong>；已知各分量<strong>角频率</strong> $\omega_1,\omega_2$ 求基波频率 $\omega_0$ 取<strong>最大公约数</strong>（因为 $\omega_0=2\pi/T_0$ 是倒数关系）！",
                r"<strong>把方波的“主瓣宽度”误认为随 $T_0$ 改变</strong>：主瓣零点在 $\omega=\pm\frac{\pi}{T_1}$，只跟单个脉冲有多窄有关，跟周期 $T_0$ 毫无关系！",
            ],
        ),
        tip(
            "名师口诀与速记闭环",
            [
                r"<strong>口诀</strong>：“<strong>特征函数 $e^{st}$，卷积秒变乘 $H$；三角展开用欧拉，基频公约期公倍；连续周期谱三性，离散谐波加收敛；$T_0$ 控密 $T_1$ 控宽，$50\%$ 方波无偶谐</strong>。”",
                r"<strong>自测提示</strong>：记住 $a_0$ 的物理意义永远是“一周期内的平均高度（直流偏置）”，算完任何 $a_k$ 先目测波形面积除以周期核对 $a_0$。",
            ],
        ),
    ),
    section(
        "ss-ch2-s2",
        "3.4–3.5 收敛性、Gibbs 现象与 CTFS 性质（表 3.1）",
        "必考速查",
        intuition(
            "零基础物理直觉：为什么方波边角永远消不掉 9% 的“小耳朵”？",
            [
                r"想象你要用一堆柔软光滑的正弦波，去硬拼一个带有 $90^\circ$ 垂直悬崖的方波。加前 3 项，轮廓很圆；加前 20 项，悬崖变陡了；加到前 1000 项，神奇的事发生了——悬崖两侧总顽固地冒出两只高出平台约 <strong>$9\%$</strong> 的尖锐小耳朵（超量/过冲）！不管你加到一百万项还是一亿项，<strong>小耳朵的高度永远死死卡在 $9\%$ 不会变矮</strong>，只是它变得越来越细，被挤进跳变点旁边几乎没有宽度的缝隙里，能量趋于 $0$！这就是著名的 <strong>Gibbs 现象</strong>。",
                r"那么在跳变点本身，级数到底收敛到哪儿？数学很公平：它不偏袒左边也不偏袒右边，正好收敛到<strong>左右极限的算术平均值 $\frac{1}{2}[x(t_0^+)+x(t_0^-)]$</strong>。",
                r"另外，表 3.1 的 <strong>CTFS 性质</strong> 是全章最大的考试捷径：比如算一个锯齿波或三角波的傅里叶级数，直接积分要做分部积分算到怀疑人生；但只要对三角波<strong>求一次导</strong>，斜坡瞬间变成平直方波，甚至再求一次导变成几个冲激，利用“时域求导 $\leftrightarrow$ 频域乘 $jk\omega_0$”三行就能把答案直接除出来！",
            ],
        ),
        principle(
            "核心定理：Dirichlet 条件、Gibbs 现象与 CTFS 性质全景",
            [
                r"<strong>傅里叶级数收敛的两套充分条件</strong>：① <strong>平方可积条件</strong>（周期内能量有限 $\int_T |x(t)|^2\,\mathrm{d}t\lt\infty$）：保证均方误差收敛（级数逼近能量误差趋于 $0$，且在均方误差最小准则下，截断傅里叶级数是最佳逼近）；② <strong>Dirichlet 三条件</strong>（保证逐点收敛）：单周期内绝对可积 $\int_T|x(t)|\,\mathrm{d}t\lt\infty$、有限区间内有限个极值点、有限区间内有限个第一类间断点（跳跃有限）。",
                r"<strong>实信号共轭对称性（选填秒杀神器！）</strong>：若 $x(t)$ 为实信号，必有 $a_{-k}=a_k^*$（模偶对称 $|a_{-k}|=|a_k|$，相奇对称 $\angle a_{-k}=-\angle a_k$）。叠加奇偶性立刻得到两大推论：<strong>实偶信号 $\iff a_k$ 实且偶</strong>；<strong>实奇信号 $\iff a_k$ 纯虚且奇</strong>（且 $a_0=0$）！",
                r"<strong>Parseval 功率定理</strong>：时域单周期平均功率严格等于频域所有谐波分量功率之和 $\frac{1}{T}\int_T|x(t)|^2\,\mathrm{d}t=\sum_{k=-\infty}^{\infty}|a_k|^2$——信号只是换了个坐标系看，能量/功率绝不会凭空多一分少一分！",
            ],
        ),
        table(
            ["性质名称", "时域周期信号（基频 $\\omega_0=\\frac{2\\pi}{T}$）", "CTFS 系数", "实战备注 / 考场陷阱"],
            [
                [r"<strong>线性</strong>", r"$Ax(t)+By(t)$（同周期）", r"$Aa_k+Bb_k$", r"需取公共周期"],
                [r"<strong>时移</strong>", r"$x(t-t_0)$", r"$a_k e^{-jk\omega_0 t_0}$", r"只改相位，<strong>幅频 $|a_k|$ 不变</strong>"],
                [r"<strong>频移</strong>", r"$e^{jM\omega_0 t}x(t)$", r"$a_{k-M}$", r"频谱整体右移 $M$ 格"],
                [r"<strong>时间反转</strong>", r"$x(-t)$", r"$a_{-k}$", r"用于证明偶奇对称性"],
                [r"<strong>时间尺度</strong>", r"$x(\alpha t)\;(\alpha\gt 0)$", r"$b_k = a_k$（基频变为 $\alpha\omega_0$！）", r"<strong>大坑</strong>：系数数值不变但频率位置拉伸 $\alpha$ 倍！"],
                [r"<strong>时域微分</strong>", r"$\frac{\mathrm{d}x(t)}{\mathrm{d}t}$", r"$jk\omega_0 a_k$", r"求导后直流变为 $0$，还原时须单算 $a_0$"],
                [r"<strong>时域积分</strong>", r"$\int_{-\infty}^{t}x(\tau)\,\mathrm{d}\tau$（需 $a_0=0$）", r"$\frac{1}{jk\omega_0}a_k\;(k\ne 0)$", r"$a_0\ne 0$ 时积分含斜坡项不再周期！"],
                [r"<strong>周期卷积 / 相乘</strong>", r"$\int_T x(\tau)y(t-\tau)\mathrm{d}\tau$ / $x(t)y(t)$", r"$T a_k b_k$ / $\sum_{l=-\infty}^{\infty} a_l b_{k-l}$", r"周期卷积注意<strong>乘周期 $T$</strong>"],
                [r"<strong>实信号对称性</strong>", r"实 / 实偶 / 实奇", r"$a_{-k}=a_k^*$ / 实且偶 / 纯虚且奇", r"高频单选必考点"],
                [r"<strong>Parseval 定理</strong>", r"$\frac{1}{T}\int_T|x(t)|^2\,\mathrm{d}t$", r"$\sum_{k=-\infty}^{\infty}|a_k|^2$", r"用来算无穷级数和或反推功率"],
            ],
        ),
        formula(
            "微分法求 CTFS 与 Parseval 功率定理",
            [
                r"<strong>微分法黄金链条</strong>：$$x(t)\xleftrightarrow{\text{CTFS}} a_k \implies x'(t)\xleftrightarrow{\text{CTFS}} b_k=jk\omega_0 a_k \implies a_k = \frac{b_k}{jk\omega_0}\quad(k\neq 0),\quad a_0=\frac{1}{T}\int_T x(t)\,\mathrm{d}t$$",
                r"<strong>Parseval 功率守恒</strong>：$$P_\infty = \frac{1}{T}\int_{T} |x(t)|^2\,\mathrm{d}t = \sum_{k=-\infty}^{\infty} |a_k|^2$$",
            ],
        ),
        derivation(
            "一步步严格证明：微分性质、实偶/实奇系数定理与 Parseval 定理",
            [
                r"<strong>(1) 微分性质推导</strong>：对综合公式 $x(t)=\sum_{k=-\infty}^{\infty} a_k e^{jk\omega_0 t}$ 两边逐项关于 $t$ 求导，得 $\frac{\mathrm{d}x(t)}{\mathrm{d}t}=\sum_{k=-\infty}^{\infty} (jk\omega_0 a_k) e^{jk\omega_0 t}$，由展开系数唯一性立得 $b_k=jk\omega_0 a_k$。特别地，$b_0=0$ 表明任何周期信号导数的直流分量必为 $0$。",
                r"<strong>(2) 实奇信号必对应“纯虚且奇”的系数</strong>：因为 $x(t)$ 是实信号，$a_k^*=\left(\frac{1}{T}\int_T x(t)e^{-jk\omega_0 t}\mathrm{d}t\right)^*=\frac{1}{T}\int_T x(t)e^{jk\omega_0 t}\mathrm{d}t=a_{-k}$；又因为 $x(t)$ 是奇信号（$x(-t)=-x(t)$），由时间反转性质知 $a_{-k}=-a_k$。两式联立得 $a_k^*=-a_k$，满足共轭等于相反数的复数只能是<strong>纯虚数</strong>！同时 $a_{-k}=-a_k$ 表明 $a_k$ 是 $k$ 的奇函数（特别地 $a_0=-a_0\implies a_0=0$）。",
                r"<strong>(3) Parseval 定理证明</strong>：将 $|x(t)|^2=x(t)x^*(t)$ 中的 $x^*(t)$ 用综合公式共轭展开 $\sum_{k=-\infty}^{\infty} a_k^* e^{-jk\omega_0 t}$ 代入：$$\frac{1}{T}\int_T |x(t)|^2\,\mathrm{d}t = \sum_{k=-\infty}^{\infty} a_k^* \underbrace{\left(\frac{1}{T}\int_T x(t)e^{-jk\omega_0 t}\,\mathrm{d}t\right)}_{a_k} = \sum_{k=-\infty}^{\infty} |a_k|^2$$ 两行直接证毕！",
            ],
        ),
        example(
            "例题 1：微分法秒杀周期三角波 CTFS 系数（对齐作业 3.24 原题）",
            r"设连续时间周期三角波 $x(t)$ 基波周期 $T=2$，在一个周期 $[0,2]$ 内定义为 $x(t)=\begin{cases}t, & 0\le t\le 1 \\ 2-t, & 1\le t\le 2\end{cases}$，其傅里叶级数系数为 $a_k$。(a) 求直流分量 $a_0$；(b) 求导数信号 $g(t)=\frac{\mathrm{d}x(t)}{\mathrm{d}t}$ 的系数 $b_k$；(c) 利用微分性质反求 $a_k\,(k\ne 0)$。",
            r"直接对 $t e^{-jk\pi t}$ 分部积分又慢又易错；对三角波求导一次就变成 $+1/-1$ 对称方波，再求导一次直接变成两个冲激！这里按题目要求用一阶导方波算，一步到位。",
            [
                r"<strong>(a) 求直流分量 $a_0$</strong>：基波角频率 $\omega_0=\frac{2\pi}{2}=\pi$。一个周期内三角波是底为 $2$、高为 $1$ 的三角形，面积 $=\frac{1}{2}\times 2\times 1=1$，故 $a_0=\frac{1}{T}\cdot 1=\frac{1}{2}$。",
                r"<strong>(b) 求导数信号 $g(t)$ 的系数 $b_k$</strong>：对 $[0,2]$ 逐段求导，得周期方波 $g(t)=\begin{cases}1, & 0\lt t\lt 1 \\ -1, & 1\lt t\lt 2\end{cases}$。显然 $b_0=0$；对 $k\ne 0$ 直接积分（极简！）：$$b_k=\frac{1}{2}\left[\int_0^1 e^{-jk\pi t}\,\mathrm{d}t-\int_1^2 e^{-jk\pi t}\,\mathrm{d}t\right]=\frac{1}{2(-jk\pi)}\left[(e^{-jk\pi}-1)-(e^{-j2k\pi}-e^{-jk\pi})\right]$$ 因为 $e^{-j2k\pi}=1,\;e^{-jk\pi}=(-1)^k$，括号内 $=2(-1)^k-2=-2[1-(-1)^k]$，于是 $$b_k=\frac{1-(-1)^k}{jk\pi}=\begin{cases}\frac{2}{jk\pi}, & k\text{ 为奇数} \\ 0, & k\text{ 为偶数}\end{cases}$$",
                r"<strong>(c) 由 $b_k=jk\omega_0 a_k=jk\pi a_k$ 反解 $a_k$</strong>：对 $k\ne 0$，$$a_k=\frac{b_k}{jk\pi}=\frac{1-(-1)^k}{(jk\pi)^2}=-\frac{1-(-1)^k}{k^2\pi^2}=\begin{cases}-\frac{2}{k^2\pi^2}, & k\text{ 为奇数} \\ 0, & k\text{ 为偶数}\end{cases}$$",
            ],
            r"核验三重保险：① $x(t)$ 是<strong>实偶信号</strong>（延拓后 $[-1,0]$ 上是 $-t$ 偶对称！），算出 $a_k$ 果然全为<strong>实数且偶函数</strong>；② 代入 $t=0$ 得 $x(0)=a_0+\sum_{k\text{奇}}a_k=\frac{1}{2}-\frac{4}{\pi^2}\sum_{m=0}^{\infty}\frac{1}{(2m+1)^2}=\frac{1}{2}-\frac{4}{\pi^2}\cdot\frac{\pi^2}{8}=0$，完美等于 $x(0)=0$！③ 甚至还顺手证明了欧拉名题 $\sum_{m=0}^\infty\frac{1}{(2m+1)^2}=\frac{\pi^2}{8}$！",
            tag="作业原题",
        ),
        example(
            "例题 2：CTFS 性质综合辨析与尺度变换陷阱（对齐高频判断/选择）",
            r"已知周期为 $T_0$ 的实偶信号 $x(t)$ 的 CTFS 系数为 $a_k$。不作积分，判断：(1) $y_1(t)=x(t-T_0/4)$ 的系数 $c_k$ 与对称性；(2) $y_2(t)=x(3t)$ 的傅里叶级数表达式与系数；(3) 利用 Parseval 定理求信号 $x(t)=1+2\cos(3t)+\sin(6t)$ 的平均功率。",
            r"灵活调用时移性质、尺度性质（系数不变但基频乘 $3$！）以及 Parseval 功率守恒公式。",
            [
                r"<strong>(1) 时移 $y_1(t)=x(t-T_0/4)$</strong>：由时移性质，$c_k=a_k e^{-jk\omega_0 (T_0/4)}=a_k e^{-jk\frac{\pi}{2}}=(-j)^k a_k$。幅频 $|c_k|=|a_k|$ 完全不变，但由于移位破坏了偶对称性，$c_k$ 不再全是实数（奇数项变纯虚、偶数项仍实）。",
                r"<strong>(2) 时间尺度 $y_2(t)=x(3t)$</strong>：周期压缩为 $T_2=T_0/3$，基波角频率拉伸为 $\omega_2=3\omega_0$，综合公式为 $y_2(t)=\sum_{k=-\infty}^{\infty} a_k e^{jk(3\omega_0)t}$——<strong>系数 $b_k=a_k$ 数值未变，但每个谐波在频率轴上的位置都外扩了 $3$ 倍，整个级数表达式已彻底改变！</strong>",
                r"<strong>(3) Parseval 算平均功率</strong>：用欧拉展开得 $a_0=1,\;a_{\pm 1}=1$（对应 $2\cos 3t$），$a_{\pm 2}=\mp\frac{j}{2}$（对应 $\sin 6t$）。由 Parseval 定理：$$P_\infty=\sum|a_k|^2=|1|^2+|1|^2+|1|^2+\left|-\frac{j}{2}\right|^2+\left|\frac{j}{2}\right|^2=1+1+1+\frac{1}{4}+\frac{1}{4}=\frac{7}{2}$$ 与直接用直流+正弦功率公式 $1^2+\frac{2^2}{2}+\frac{1^2}{2}=3.5$ 完美一致！",
            ],
            r"记住这个结论：不同频率正弦波叠加的总平均功率 = 各分量功率直接相加（交叉项正交积分为 0）！",
            tag="高频母题",
        ),
        warn(
            "高频避坑：收敛性、Gibbs 与性质表 4 大常考坑",
            [
                r"<strong>以为增大级数项数 $N$ 能消除 Gibbs 过冲</strong>：大错！增大 $N$ 只能让振荡频率变快、过冲区变窄（能量趋于 $0$），但最大过冲幅度<strong>始终固定在跳变高度的约 $9\%$</strong>，绝不减小！",
                r"<strong>微分法求完 $a_k$ 忘记另算 $a_0$</strong>：因为 $b_0=j\cdot 0\cdot\omega_0 a_0=0$ 把 $a_0$ 的信息彻底抹掉了，所以微分法只能得到 $k\ne 0$ 的系数，$a_0$ 必须回到原信号单独算平均值！",
                r"<strong>尺度变换误以为“系数不变所以频谱不变”</strong>：高频判断题陷阱！$x(\alpha t)$ 的系数 $b_k=a_k$ 确实不变，但基频变成了 $\alpha\omega_0$，频谱图上的谱线间距被拉宽或压窄了 $\alpha$ 倍。",
                r"<strong>周期卷积漏乘周期 $T$</strong>：CTFS 里时域周期卷积 $\int_T x(\tau)y(t-\tau)\mathrm{d}\tau$ 对应的系数是 $T a_k b_k$（不是 $a_k b_k$）；时域相乘则直接是系数卷积 $\sum a_l b_{k-l}$（不带系数）。",
            ],
        ),
        tip(
            "名师口诀与速记闭环",
            [
                r"<strong>口诀</strong>：“<strong>Gibbs 九趴幅不降，间断收敛取中值；实偶实偶实奇纯虚奇，微分秒算别漏 $a_0$；尺度系数虽不变，基频伸缩谱已移</strong>。”",
                r"<strong>考场提速策略</strong>：看到分段折线/三角波/梯形波求 CTFS，第一时间求导降维成方波或冲激串，3 分钟的积分题 40 秒做完！",
            ],
        ),
    ),
    section(
        "ss-ch2-s3",
        "3.6–3.7 离散时间傅里叶级数（DTFS / DFS）",
        "重点对比",
        intuition(
            "零基础物理直觉：为什么离散周期信号“只有 N 项、绝不发散、没有 Gibbs”？",
            [
                r"回到第 1 章我们发现的那个惊天秘密：周期为 $N$ 的离散复指数集 $\{e^{jk\frac{2\pi}{N}n}\}$ <strong>并不是无穷多个，而是每逢 $k$ 增加 $N$ 就完美重复</strong>，全宇宙只有 $N$ 个独立的基向量！",
                r"这意味着什么？一个周期为 $N$ 的离散序列，本质上就是 $N$ 个数 $(x[0],x[1],\dots,x[N-1])$。把这 $N$ 个数拆成 $N$ 个独立谐波的加权和，其实就是在做<strong>$N$ 维空间里的线性坐标变换（$N$ 元一次方程组）</strong>！既然只有有限的 $N$ 项相加，就不存在无穷级数收不收敛的问题，更不可能出现无穷逼近才有的 <strong>Gibbs 过冲现象</strong>——把这 $N$ 项加起来，哪怕原序列有剧烈跳变，重构出来也是<strong>零误差 100% 精准相等</strong>！",
                r"同时，因为 $e^{j(k+N)\frac{2\pi}{N}n}=e^{jk\frac{2\pi}{N}n}$，算出来的频谱系数 $a_k$ 自己也会以 $N$ 为周期无限循环（$a_{k+N}=a_k$）。因此 <strong>CTFS 频谱是“离散、谐波、收敛”</strong>，而 <strong>DTFS 频谱是“离散、谐波、周期”</strong>——一字之差，期末填空必考！",
            ],
        ),
        principle(
            "核心框架：DTFS 变换对、周期方波 Dirichlet 核与 CTFS/DTFS 终极对比",
            [
                r"<strong>符号 $\sum_{k=\langle N\rangle}$ 的真正含义</strong>：表示对<strong>任意连续 $N$ 个整数</strong>求和（比如 $k=0,1,\dots,N-1$，或者对称取 $k=-2,-1,0,1,2$ 视对称性方便而定），因为被求和项以 $N$ 为周期，从哪儿起止结果完全一样！",
                r"<strong>DTFS 性质的关键差异</strong>：① <strong>一阶后向差分</strong> $x[n]-x[n-1]\leftrightarrow (1-e^{-jk\frac{2\pi}{N}})a_k$；② <strong>周期卷积</strong> $\sum_{r=\langle N\rangle} x[r]y[n-r]\leftrightarrow N a_k b_k$（乘的是周期 $N$）；③ <strong>时域相乘</strong> $x[n]y[n]\leftrightarrow \sum_{l=\langle N\rangle} a_l b_{k-l}$（频域周期卷积）；④ <strong>Parseval 功率定理</strong> $\frac{1}{N}\sum_{n=\langle N\rangle}|x[n]|^2=\sum_{k=\langle N\rangle}|a_k|^2$（只加一个周期内的 $N$ 项！）。",
            ],
        ),
        table(
            ["对比项目", "连续时间傅里叶级数（CTFS）", "离散时间傅里叶级数（DTFS）"],
            [
                [r"<strong>展开项数</strong>", r"无穷级数（$k=-\infty\dots+\infty$）", r"<strong>有限 $N$ 项和</strong>（$k=\langle N\rangle$）"],
                [r"<strong>频谱三大特征</strong>", r"离散性、谐波性、<strong>收敛性</strong>", r"离散性、谐波性、<strong>周期性</strong>（$a_{k+N}=a_k$）"],
                [r"<strong>收敛性与 Gibbs</strong>", r"需满足 Dirichlet/平方可积；间断处有 $9\%$ Gibbs 过冲", r"<strong>永远精确收敛，绝无 Gibbs 现象！</strong>"],
                [r"<strong>周期卷积性质</strong>", r"$\int_T x(\tau)y(t-\tau)\mathrm{d}\tau \leftrightarrow T a_k b_k$", r"$\sum_{r=\langle N\rangle}x[r]y[n-r] \leftrightarrow N a_k b_k$"],
                [r"<strong>变化率性质</strong>", r"微分 $x'(t)\leftrightarrow jk\omega_0 a_k$", r"一阶差分 $x[n]-x[n-1]\leftrightarrow (1-e^{-jk\frac{2\pi}{N}})a_k$"],
            ],
        ),
        formula(
            "DTFS 综合/分析公式与离散周期方波频谱",
            [
                r"<strong>DTFS 综合与分析公式（$\omega_0=\frac{2\pi}{N}$）</strong>：$$x[n]=\sum_{k=\langle N\rangle} a_k e^{jk\frac{2\pi}{N}n}, \qquad a_k=\frac{1}{N}\sum_{n=\langle N\rangle} x[n]e^{-jk\frac{2\pi}{N}n}, \qquad a_{k+N}=a_k$$",
                r"<strong>偶对称离散周期方波</strong>（一个周期内 $-N_1\le n\le N_1$ 为 $1$，其余为 $0$，共有 $2N_1+1$ 个 $1$）：$$a_k = \begin{cases} \dfrac{2N_1+1}{N}, & k=0,\pm N,\pm 2N,\dots \\[6pt] \dfrac{1}{N}\dfrac{\sin\!\left[\frac{k\pi}{N}(2N_1+1)\right]}{\sin\!\left(\frac{k\pi}{N}\right)}, & \text{其他 } k \end{cases}$$",
                r"<strong>DTFS Parseval 功率公式</strong>：$$P_\infty = \frac{1}{N}\sum_{n=\langle N\rangle}|x[n]|^2 = \sum_{k=\langle N\rangle}|a_k|^2$$",
            ],
        ),
        derivation(
            "一步步推导：离散复指数正交性与离散周期方波 Dirichlet 核公式",
            [
                r"<strong>(1) 有限几何级数正交性</strong>：计算 $S=\sum_{n=0}^{N-1} e^{j(k-m)\frac{2\pi}{N}n}$。当 $k-m$ 是 $N$ 的整数倍时，每一项都是 $1$，故 $S=N$；当 $k-m$ 不是 $N$ 的倍数时，公比 $q=e^{j(k-m)\frac{2\pi}{N}}\neq 1$，由等比求和公式 $S=\frac{1-q^N}{1-q}=\frac{1-e^{j(k-m)2\pi}}{1-q}=0$！将此结果代入综合公式两边乘 $e^{-jm\frac{2\pi}{N}n}$ 求和，一步即得分析公式 $a_m=\frac{1}{N}\sum_{n=\langle N\rangle}x[n]e^{-jm\frac{2\pi}{N}n}$。",
                r"<strong>(2) 离散周期方波公式推导</strong>：对 $k\not\equiv 0\pmod N$，令 $r=n+N_1$ 把下标从 $[-N_1,N_1]$ 移到 $[0, 2N_1]$：$$a_k=\frac{1}{N}\sum_{n=-N_1}^{N_1}e^{-jk\frac{2\pi}{N}n}=\frac{1}{N}e^{jk\frac{2\pi}{N}N_1}\sum_{r=0}^{2N_1}e^{-jk\frac{2\pi}{N}r}=\frac{1}{N}e^{jk\frac{2\pi}{N}N_1}\frac{1-e^{-jk\frac{2\pi}{N}(2N_1+1)}}{1-e^{-jk\frac{2\pi}{N}}}$$ 分子提取 $e^{-jk\frac{\pi}{N}(2N_1+1)}$、分母提取 $e^{-jk\frac{\pi}{N}}$，两者相除恰好与外面的 $e^{jk\frac{2\pi}{N}N_1}$ 彻底抵消，剩下的分子分母用欧拉公式化为 $\frac{2j\sin[\dots]}{2j\sin[\dots]}$，立即得到漂亮的周期抽样核 $\frac{1}{N}\frac{\sin[k\pi(2N_1+1)/N]}{\sin(k\pi/N)}$！",
            ],
        ),
        example(
            "例题 1：拆分方波+直流与欧拉观察法求 DTFS 系数（对齐作业 3.13 & 3.15）",
            r"(1) 周期 $N=5$ 的序列在 $-2\le n\le 2$ 内为 $x[-2]=1,\;x[-1]=2,\;x[0]=2,\;x[1]=2,\;x[2]=1$，求 $a_k$；(2) 设 $N\ge 5$，$x[n]=1+\sin\!\left(\frac{2\pi}{N}n\right)+3\cos\!\left(\frac{2\pi}{N}n\right)+\cos\!\left(\frac{4\pi}{N}n+\frac{\pi}{2}\right)$，求一个周期内的全部非零 $a_k$。",
            r"第 (1) 问把序列拆成“高度 1 的全直流 + 宽度 $2N_1+1=3$ 的对称方波”，直接套公式；第 (2) 问直接欧拉展开合并同类项，注意 $a_{-k}=a_{N-k}$！",
            [
                r"<strong>(1) 作业 3.13 拆分法</strong>：令 $x[n]=x_1[n]+x_2[n]$，其中 $x_2[n]\equiv 1$（纯直流），$x_1[n]$ 在 $-1\le n\le 1$ 取 $1$、其余取 $0$（$N=5, N_1=1$）。",
                r"对直流 $x_2[n]=1$：$b_0=1$，其余 $b_k=0\;(k=1,2,3,4)$。对方波 $x_1[n]$：当 $k=0$ 时 $c_0=\frac{3}{5}$；当 $k\not\equiv 0\pmod 5$ 时 $c_k=\frac{1}{5}\frac{\sin(3k\pi/5)}{\sin(k\pi/5)}$。合并得 $a_0=1+\frac{3}{5}=\frac{8}{5}$，其余 $a_k=\frac{1}{5}\frac{\sin(3k\pi/5)}{\sin(k\pi/5)}$（具体：$a_{\pm 1}=\frac{1}{5}\frac{\sin(3\pi/5)}{\sin(\pi/5)}\approx 0.3236$，$a_{\pm 2}=\frac{1}{5}\frac{\sin(6\pi/5)}{\sin(2\pi/5)}\approx -0.1236$）。",
                r"<strong>(2) 作业 3.15 欧拉展开法</strong>：记 $\omega_0=\frac{2\pi}{N}$。逐项展开：$$1=e^{j0},\quad \sin(\omega_0 n)=\frac{e^{j\omega_0 n}-e^{-j\omega_0 n}}{2j}=-\frac{j}{2}e^{j\omega_0 n}+\frac{j}{2}e^{-j\omega_0 n}$$ $$3\cos(\omega_0 n)=\frac{3}{2}e^{j\omega_0 n}+\frac{3}{2}e^{-j\omega_0 n},\quad \cos\!\left(2\omega_0 n+\frac{\pi}{2}\right)=-\sin(2\omega_0 n)=\frac{j}{2}e^{j2\omega_0 n}-\frac{j}{2}e^{-j2\omega_0 n}$$",
                r"合并同频项（因为 $N\ge 5$，索引 $-2,-1,0,1,2$ 恰好互不混叠！）：$a_0=1$，$a_1=\frac{3}{2}-\frac{j}{2}$，$a_{-1}=a_{N-1}=\frac{3}{2}+\frac{j}{2}$，$a_2=\frac{j}{2}$，$a_{-2}=a_{N-2}=-\frac{j}{2}$，同一周期内其余 $a_k=0$。",
            ],
            r"细看为何题目强调 $N\ge 5$？因为若 $N=4$，则 $k=2$ 与 $k=-2$ 会因模 $4$ 同余而叠在一起相加成 $a_2=\frac{j}{2}+(-\frac{j}{2})=0$！每次用观察法前务必确认下标跨度不超过 $N$。",
            tag="作业原题",
        ),
        example(
            "例题 2：Parseval 最小平均功率反推离散序列（对齐第 3 章课件例 3.14）",
            r"某离散序列 $x[n]$ 满足四条件：① 以 $N=6$ 为周期；② $\sum_{n=0}^{5} x[n]=2$；③ $\sum_{n=2}^{7}(-1)^n x[n]=1$；④ 在满足上述条件的所有信号中具有<strong>最小平均功率</strong>。求 $x[n]$。",
            r"看到“最小平均功率”，条件反射想到 <strong>Parseval 定理 $P=\sum_{k=0}^{5}|a_k|^2$</strong>！先用条件②③把被锁死的 $a_k$ 算出来，然后把其余所有自由的 $a_k$ 全设为 $0$，总功率立刻最小！",
            [
                r"<strong>将条件②翻译成 $a_0$</strong>：由分析公式 $a_0=\frac{1}{6}\sum_{n=0}^{5}x[n]=\frac{2}{6}=\frac{1}{3}$。",
                r"<strong>将条件③翻译成 $a_3$</strong>：认出伪装大师 $(-1)^n = e^{-j\pi n} = e^{-j\cdot 3\cdot\frac{2\pi}{6}n}$！而且求和区间 $n=2\dots 7$ 正好是连续 $6$ 个整数（一个完整周期 $\langle 6\rangle$）！因此 $$a_3 = \frac{1}{6}\sum_{n=2}^{7} x[n]e^{-j3\frac{2\pi}{6}n} = \frac{1}{6}\sum_{n=2}^{7}(-1)^n x[n] = \frac{1}{6}$$",
                r"<strong>应用 Parseval 极小化</strong>：平均功率 $P=\sum_{k=0}^{5}|a_k|^2 = |a_0|^2+|a_3|^2+\left(|a_1|^2+|a_2|^2+|a_4|^2+|a_5|^2\right)$。由于平方项非负，欲使功率最小，必须令其余自由系数 $a_1=a_2=a_4=a_5=0$！",
                r"<strong>由综合公式还原 $x[n]$</strong>：$$x[n]=a_0 e^{j0}+a_3 e^{j3\frac{2\pi}{6}n}=\frac{1}{3}+\frac{1}{6}(-1)^n$$",
            ],
            r"逐条代回核验：① 周期为 $2$，当然以 $6$ 为周期；② $\sum_{0}^{5}x[n]=6\times\frac{1}{3}+0=2$；③ $\sum_{2}^{7}(-1)^n x[n]=0+6\times\frac{1}{6}=1$，丝毫不差！",
            tag="课件原例",
        ),
        warn(
            "高频避坑：DTFS 4 大常见扣分雷区",
            [
                r"<strong>判断题误认为 DTFS 也有 Gibbs 现象</strong>：绝对没有！DTFS 是有限 $N$ 项精确重构，Gibbs 是无穷级数截断的产物，仅存在于 CTFS（及截断 CTFT）。",
                r"<strong>把 $(-1)^n$ 漏认成 $e^{\pm j\pi n}$</strong>：在偶数周期 $N$ 的 DTFS 里，$(-1)^n$ 就是最高频分量 $k=N/2$，记住这把钥匙才能解开例 3.14 这类反推大题！",
                r"<strong>写离散系数时不注意周期性 $a_{k+N}=a_k$</strong>：在 $N=6$ 时，$a_{-1}$ 和 $a_5$ 是同一个系数！计算 Parseval 功率时只能加 $k=0,1,2,3,4,5$ 这 6 项，千万不能把 $a_{-1}$ 和 $a_5$ 重复算两遍！",
                r"<strong>分析公式丢掉 $\frac{1}{N}$ 或搞反综合/分析指数符号</strong>：牢记“<strong>分析带负号除 $N$，综合带正号不除 $N$</strong>”（与 CTFS 的“分析带负号除 $T$”完全统一）。",
            ],
        ),
        tip(
            "名师口诀与速记闭环",
            [
                r"<strong>口诀</strong>：“<strong>离散级数有限项，离散谐波周期强；绝无收敛 Gibbs 愁，$(-1)^n$ 对应 $N/2$ 藏；最小功率帕塞瓦，锁死系数其余光</strong>。”",
                r"<strong>通往工程</strong>：DTFS 把一个周期的 $N$ 点拿出来去掉 $\frac{1}{N}$ 因子，正是数字信号处理（DSP）和雷达通信中大名鼎鼎的 <strong>DFT / FFT（快速傅里叶变换）</strong>！",
            ],
        ),
    ),
    section(
        "ss-ch2-s4",
        "3.8–3.11 频率响应与 RC / FIR / IIR 滤波器",
        "工程应用",
        intuition(
            "零基础物理直觉：滤波器就是音响均衡器（EQ），且永远绕不开“时频折衷”",
            [
                r"前面学了特征函数 $e^{jk\omega_0 t}\to H(jk\omega_0)e^{jk\omega_0 t}$，现在把周期信号送进 LTI 系统，效果立竿见影：<strong>输出仍是同周期信号，只是把每个谐波系数 $a_k$ 乘以该频率处的系统增益 $H(jk\omega_0)$，即 $b_k=a_k H(jk\omega_0)$</strong>！滤波器本质上就是一个按频率选人放行的“安检门”：低通只放低频、高通只放高频、带通只放中间一段。",
                r"电路里最便宜的滤波器就是 1 个电阻 $R$ 加 1 个电容 $C$：记住初中就能懂的物理口诀——<strong>电容“隔直通交”</strong>（容抗 $Z_C=\frac{1}{j\omega C}$：频率越高容抗越小越像导线短路，直流时容抗无穷大像断路）。因此，把电压表并到<strong>电容两端</strong>量输出，高频信号被电容直接短路入地只剩低频留下，这就是<strong>一阶 RC 低通</strong>；改到<strong>电阻两端</strong>量输出，直流被电容堵死只剩高频通过，这就是<strong>一阶 RC 高通</strong>！",
                r"但物理世界没有免费午餐：如果你想把 RC 低通的截止频率调得很窄来疯狂滤除高频噪声（增大时间常数 $RC$），电容充放电就会变得像老牛拉车一样缓慢——阶跃响应 $1-e^{-t/RC}$ 上升极慢！这就引出了贯穿全书的终极哲学：<strong>时域响应速度与频域选择性不可兼得（时频折衷）</strong>。",
            ],
        ),
        principle(
            "核心架构：四大经典一阶/移动平均滤波器全解",
            [
                r"<strong>连续一阶 RC 低通与高通</strong>：两者系统方程同分母，且满足互补关系 $H_{\text{LP}}(j\omega)+H_{\text{HP}}(j\omega)=1$。特征转折频率（$-3\text{dB}$ 半功率截止频率）均为 $\omega_c=\frac{1}{RC}$，此时幅度降至最大值的 $\frac{1}{\sqrt{2}}\approx 0.707$。",
                r"<strong>离散一阶递归 IIR 滤波器 $y[n]-\alpha y[n-1]=x[n]$</strong>：冲激响应 $h[n]=\alpha^n u[n]$，仅当 <strong>$|\alpha|\lt 1$ 时 BIBO 稳定</strong>。当 $0\lt\alpha\lt 1$ 时，$\omega=0$ 处增益 $\frac{1}{1-\alpha}$ 最大、$\omega=\pi$ 处增益 $\frac{1}{1+\alpha}$ 最小，为<strong>低通滤波器</strong>（且 $\alpha$ 越接近 $1$，通带越窄、阶跃响应越慢）；当 $-1\lt\alpha\lt 0$ 时恰好颠倒，$\omega=\pi$ 处增益最大，为<strong>高通滤波器</strong>！",
                r"<strong>离散非递归 FIR 移动平均滤波器</strong>：取前后共 $M+N+1$ 个样点求平均 $y[n]=\frac{1}{M+N+1}\sum_{k=-N}^{M}x[n-k]$。因为冲激响应有限长，<strong>无论系数如何取值系统恒稳定</strong>！增大平均点数 $M+N+1$ 会让高频抖动被抹得更平，有效截止频率（第一过零点）$\omega_c=\frac{2\pi}{M+N+1}$ 变低，但同时也会把时域锐利边缘抹糊。",
            ],
        ),
        table(
            ["滤波器类型", "系统方程 / 冲激响应", "频率响应", "核心参数与稳定性 / 时频折衷"],
            [
                [r"<strong>一阶 RC 低通</strong>", r"$RC\frac{\mathrm{d}v_c}{\mathrm{d}t}+v_c=v_s$", r"$H(j\omega)=\frac{1}{1+j\omega RC}$", r"$\omega_c=\frac{1}{RC}$；$RC\uparrow\implies$ 带宽变窄但阶跃 $1-e^{-t/RC}$ 变慢"],
                [r"<strong>一阶 RC 高通</strong>", r"$RC\frac{\mathrm{d}v_r}{\mathrm{d}t}+v_r=RC\frac{\mathrm{d}v_s}{\mathrm{d}t}$", r"$G(j\omega)=\frac{j\omega RC}{1+j\omega RC}$", r"阶跃响应 $e^{-t/RC}u(t)$；$RC\uparrow\implies$ 通带向低频展宽但衰减变迟钝"],
                [r"<strong>一阶递归 IIR</strong>", r"$y[n]-\alpha y[n-1]=x[n]$，$h[n]=\alpha^n u[n]$", r"$H(e^{j\omega})=\frac{1}{1-\alpha e^{-j\omega}}$", r"<strong>$|\alpha|\lt 1$ 才稳定</strong>；$\alpha\gt 0$ 低通、$\alpha\lt 0$ 高通"],
                [r"<strong>移动平均 FIR</strong>", r"$y[n]=\frac{1}{L}\sum_{k=-N}^{M}x[n-k]\;(L=M+N+1)$", r"三点平均：$H=\frac{1}{3}(1+2\cos\omega)$", r"<strong>恒稳定</strong>；第一过零点 $\omega_c=\frac{2\pi}{M+N+1}$"],
            ],
        ),
        diagram(
            "一阶 RC 电路分压取法与一阶 IIR 参数 α 极性对照",
            r"""
   RC 串联分压电路                      一阶 IIR |H(e^jw)| 在 [0, pi] 走势
         R                              |H|
   o---[===]---+---o                    ^  (a > 0 低通)      (a < 0 高通)
               |   vc (低通输出)        |  \                      /
   vs         === C                     |   \___              ___/
               |                        +---------> w      +---------> w
   o-----------+---o                    0        pi        0        pi
  (若把 R 与 C 位置互换，输出端改取 vr，即为 RC 高通滤波器)
""",
            "离散高通看 w=π 处的增益大小，因为 w=π 才是离散世界的最高频率！",
        ),
        formula(
            "周期信号过 LTI 频响公式与移动平均 FIR 闭式频响",
            [
                r"<strong>周期信号响应公式</strong>：$$\text{连续：}b_k = a_k H(jk\omega_0),\qquad \text{离散：}b_k = a_k H(e^{jk\frac{2\pi}{N}})$$",
                r"<strong>一般 $(M+N+1)$ 点移动平均 FIR 频响</strong>：$$H(e^{j\omega}) = \frac{1}{M+N+1}e^{j\omega\frac{N-M}{2}}\cdot\frac{\sin\!\left[\omega(M+N+1)/2\right]}{\sin(\omega/2)}$$",
                r"令分子 $\sin\!\left[\omega_c(M+N+1)/2\right]=0$ 得第一正过零点（有效截止频率）：$$\omega_c = \frac{2\pi}{M+N+1}$$",
            ],
        ),
        derivation(
            "一步步推导：RC 低通频响、-3dB 截止频率与三点移动平均 FIR 频响",
            [
                r"<strong>(1) 由电路方程推 RC 低通 $H(j\omega)$</strong>：对 $RC\frac{\mathrm{d}v_c}{\mathrm{d}t}+v_c=v_s$ 代入特征函数输入 $v_s(t)=e^{j\omega t}$、输出 $v_c(t)=H(j\omega)e^{j\omega t}$，微分产生因子 $j\omega$：$$(j\omega RC+1)H(j\omega)e^{j\omega t}=e^{j\omega t}\implies H(j\omega)=\frac{1}{1+j\omega RC}$$ 其模长 $|H(j\omega)|=\frac{1}{\sqrt{1+(\omega RC)^2}}$。当 $\omega=\omega_c=\frac{1}{RC}$ 时，$|H(j\omega_c)|=\frac{1}{\sqrt{2}}$，换算为分贝 $20\lg\frac{1}{\sqrt{2}}=-10\lg 2\approx -3.01\,\text{dB}$，且功率降至一半（$|H|^2=\frac{1}{2}$），故称<strong>$-3\text{dB}$ 半功率截止频率</strong>。",
                r"<strong>(2) 推导三点对称移动平均滤波器（$M=N=1$）</strong>：差分方程 $y[n]=\frac{1}{3}(x[n+1]+x[n]+x[n-1])$，冲激响应 $h[n]=\frac{1}{3}(\delta[n+1]+\delta[n]+\delta[n-1])$。直接计算频率响应：$$H(e^{j\omega})=\sum_{n=-1}^{1}h[n]e^{-j\omega n}=\frac{1}{3}\left(e^{j\omega}+1+e^{-j\omega}\right)=\frac{1}{3}(1+2\cos\omega)$$ 当 $\omega=0$ 时 $H=1$；当 $\cos\omega=-\frac{1}{2}$ 即 $\omega=\frac{2\pi}{3}$ 时首次过零（恰好符合 $\frac{2\pi}{1+1+1}=\frac{2\pi}{3}$！）；当 $\omega=\pi$ 时 $H(e^{j\pi})=\frac{1}{3}(1-2)=-\frac{1}{3}$，幅值为 $\frac{1}{3}$。",
            ],
        ),
        example(
            "例题 1：周期信号通过连续 LTI 系统的稳态响应（对齐第 3 章课件例 3.16）",
            r"已知连续时间 LTI 系统的单位冲激响应为 $h(t)=e^{-t}u(t)$，输入周期信号 $x(t)=\sum_{k=-3}^{3} a_k e^{jk2\pi t}$，其中 $a_0=1,\;a_{\pm 1}=\frac{1}{4},\;a_{\pm 2}=\frac{1}{2},\;a_{\pm 3}=\frac{1}{3}$。求输出 $y(t)$ 的傅里叶级数系数 $b_k$，并写出 $k=0$ 与 $k=\pm 1$ 项的实余弦形式。",
            r"先求出频率响应 $H(j\omega)=\int_{-\infty}^{\infty}h(\tau)e^{-j\omega\tau}\,\mathrm{d}\tau$，再在各个谐波频点 $\omega=k\omega_0=2\pi k$ 处直接相乘 $b_k=a_k H(jk2\pi)$！",
            [
                r"<strong>第一步：求频率响应 $H(j\omega)$</strong>：$$H(j\omega)=\int_{0}^{\infty} e^{-\tau}e^{-j\omega\tau}\,\mathrm{d}\tau=\int_{0}^{\infty} e^{-(1+j\omega)\tau}\,\mathrm{d}\tau=\frac{1}{1+j\omega}$$",
                r"<strong>第二步：算输出系数 $b_k$</strong>：由输入指数 $jk2\pi t$ 读出基波角频率 $\omega_0=2\pi$，故对 $|k|\le 3$，$$b_k = a_k H(jk2\pi) = \frac{a_k}{1+j2\pi k}$$ 其余 $|k|\gt 3$ 的 $b_k=0$。具体为：$b_0=1$；$b_{\pm 1}=\frac{1/4}{1\pm j2\pi}$；$b_{\pm 2}=\frac{1/2}{1\pm j4\pi}$；$b_{\pm 3}=\frac{1/3}{1\pm j6\pi}$。",
                r"<strong>第三步：写出 $k=0,\pm 1$ 实波形</strong>：因为 $H(j2\pi)=\frac{1}{\sqrt{1+4\pi^2}}e^{-j\arctan(2\pi)}$，将 $b_1 e^{j2\pi t}+b_{-1}e^{-j2\pi t}$ 合并得：$$y_{0,1}(t)=1+\frac{1}{2\sqrt{1+4\pi^2}}\cos\big(2\pi t-\arctan(2\pi)\big)$$",
            ],
            r"物理洞察：输入基波 $2a_1\cos(2\pi t)=0.5\cos(2\pi t)$，经过该低通系统后，幅值被衰减了 $\sqrt{1+4\pi^2}\approx 6.36$ 倍，且相位滞后了 $\arctan(2\pi)\approx 81^\circ$；高次谐波被衰减得更狠！",
            tag="课件原例",
        ),
        example(
            "例题 2：一阶 IIR 与三点移动平均 FIR 频率特性速算（对齐高频选择/填空）",
            r"(1) 一阶递归离散滤波器 $y[n]+0.6y[n-1]=x[n]$，判断其稳定性与滤波类型（低通/高通），并求最大与最小增益；(2) 计算三点移动平均滤波器 $H(e^{j\omega})=\frac{1}{3}(1+2\cos\omega)$ 在直流 $\omega=0$、第一过零点及最高频 $\omega=\pi$ 处的幅频响应。",
            r"第一问先把方程对照标准型 $y[n]-\alpha y[n-1]=x[n]$ 读出 $\alpha=-0.6$（警惕正负号！），再分别代入低频 $\omega=0$ 和高频 $\omega=\pi$ 算模长比大小！",
            [
                r"<strong>(1) 分析 $y[n]+0.6y[n-1]=x[n]$</strong>：对照标准型得 $\alpha=-0.6$。因为 $|\alpha|=0.6\lt 1$，故系统<strong>BIBO 稳定</strong>。频率响应为 $H(e^{j\omega})=\frac{1}{1+0.6e^{-j\omega}}$。",
                r"代入两端频点：直流 $\omega=0$ 时 $|H(e^{j0})|=\frac{1}{1+0.6}=0.625$（最小增益）；最高频 $\omega=\pi$ 时 $e^{-j\pi}=-1$，故 $|H(e^{j\pi})|=\frac{1}{1-0.6}=2.5$（最大增益）。高频增益是直流的 $4$ 倍，故为<strong>稳定的高通滤波器</strong>！",
                r"<strong>(2) 三点移动平均 FIR</strong>：① $\omega=0$：$|H(e^{j0})|=\frac{1}{3}(1+2)=1$；② 第一过零点：$\omega_c=\frac{2\pi}{3}$ 处 $H=0$；③ 最高频 $\omega=\pi$：$|H(e^{j\pi})|=\left|\frac{1}{3}(1-2)\right|=\frac{1}{3}$。",
            ],
            r"思考：三点对称平均 $y[n]=\frac{1}{3}(x[n+1]+x[n]+x[n-1])$ 用到了 $x[n+1]$，所以是<strong>非因果</strong>的；实际实时处理时把它延迟 1 拍写成 $y[n]=\frac{1}{3}(x[n]+x[n-1]+x[n-2])$，幅频特性不变且立刻变为因果！",
            tag="高频母题",
        ),
        warn(
            "高频避坑：滤波器方程与参数折衷 4 大失分点",
            [
                r"<strong>把 $y[n]+0.6y[n-1]=x[n]$ 中的 $\alpha$ 误读为 $+0.6$</strong>：标准型中间是<strong>减号</strong> $y[n]-\alpha y[n-1]=x[n]$！加号意味着 $\alpha=-0.6$，滤波器直接从低通翻成高通！",
                r"<strong>记反 $RC$ 增大对带宽与阶跃的影响</strong>：记住“$RC$ 越大，电容越懒越慢”——电容变慢了，阶跃响应就拖沓，同时跟不上高频变化所以通带变窄（$\omega_c=1/RC\downarrow$）。",
                r"<strong>误认为 FIR 滤波器只有在系数全正且小于 1 时才稳定</strong>：大错！只要系数有限且项数有限，哪怕 $h[n]=1000\delta[n]-999\delta[n-1]$，绝对和仍有限，<strong>所有有限长 FIR 滤波器无条件恒稳定</strong>！",
                r"<strong>三点平均滤波器在 $\omega=\pi$ 处漏写绝对值</strong>：$H(e^{j\pi})=-\frac{1}{3}$，题目问“幅频响应（模）”时必须答 $\frac{1}{3}$ 而不是 $-\frac{1}{3}$！",
            ],
        ),
        tip(
            "名师口诀与速记闭环",
            [
                r"<strong>口诀</strong>：“<strong>周期过系乘频响，电容取压是低通；$RC$ 变大窄且慢，IIR 看 $|\alpha|\lt 1$ 正低负高；FIR 有限永稳定，平均点数多频越低</strong>。”",
                r"<strong>章节跃迁</strong>：第 3 章彻底征服了周期信号。如果把周期 $T_0$ 推向无穷大，离散的谱线连成一片，我们就立刻踏入了整个信号与系统最辉煌的殿堂——第 4 章连续时间傅里叶变换（CTFT）！",
            ],
        ),
    ),
]

CH3_SECTIONS = [
    section(
        "ss-ch3-s1",
        "4.1–4.2 CTFT 变换对、常用频谱与周期信号频谱",
        "必背表4.2",
        intuition(
            "零基础物理直觉：把非周期信号看成“周期无穷大的孤立脉冲”",
            [
                r"怎么把第 3 章的傅里叶级数推广到<strong>非周期信号</strong>（比如一声短暂的拍手、一段衰减的指数电流）？傅里叶的天才脑洞简单得拍案叫绝：把一个孤立脉冲想象成周期 $T\to\infty$ 的周期脉冲——上一个脉冲在负无穷远，下一个脉冲在正无穷远！",
                r"回顾上一章的表格：当 $T\to\infty$ 时，相邻谱线的间隔 $\omega_0=\frac{2\pi}{T}\to 0$，离散的针状谱线越挤越密，最终连成了一条<strong>连续光滑的包络曲线 $X(j\omega)=Ta_k$（频谱密度函数）</strong>！求和号 $\sum$ 顺理成章变成了积分号 $\frac{1}{2\pi}\int$。",
                r"反过来，那些永不衰减的周期信号（如直流 $1$、正弦波 $\cos\omega_0 t$、周期冲激串）本来不满足绝对可积，却可以借助<strong>频域冲激 $\delta(\omega)$</strong> 完美纳入 CTFT 大家庭：直流 $1$ 的全部能量死死集中在 $\omega=0$ 这一根频线上，频谱就是 $2\pi\delta(\omega)$；余弦 $\cos\omega_0 t$ 则是对称立在 $\pm\omega_0$ 处的两根面积为 $\pi$ 的冲激天线！",
            ],
        ),
        principle(
            "核心框架：CTFT 存在条件与表 4.2 十大必背变换对",
            [
                r"<strong>CTFT 存在的两套充分条件</strong>：① <strong>平方可积条件</strong>（一切能量有限信号 $\int_{-\infty}^{\infty}|x(t)|^2\mathrm{d}t\lt\infty$ 的 CTFT 必存在！）；② <strong>Dirichlet 条件</strong>（绝对可积 $\int_{-\infty}^{\infty}|x(t)|\mathrm{d}t\lt\infty$ + 任意有限区间内有限个极值与第一类间断点）。允许广义函数 $\delta(\omega)$ 后，周期信号与阶跃信号也有了统一的 CTFT。",
                r"<strong>周期信号统一 CTFT 定理</strong>：若周期信号 $x(t)=\sum_{k=-\infty}^{\infty} a_k e^{jk\omega_0 t}$，则其连续时间傅里叶变换就是把每个 $a_k$ 乘以 $2\pi$ 并立在 $k\omega_0$ 处的冲激串：$$X(j\omega) = \sum_{k=-\infty}^{\infty} 2\pi a_k\,\delta(\omega - k\omega_0)$$ 这座桥梁把第 3 章和第 4 章无缝焊死在一起！",
            ],
        ),
        table(
            ["时域信号 $x(t)$", "傅里叶变换 $X(j\\omega)$", "高频考点与物理直觉记忆"],
            [
                [r"$\delta(t)$ / $\delta(t-t_0)$", r"$1$ / $e^{-j\omega t_0}$", r"冲激含等幅全频成分（白谱）；延时只加线性相位"],
                [r"$1$ / $e^{j\omega_0 t}$", r"$2\pi\delta(\omega)$ / $2\pi\delta(\omega-\omega_0)$", r"直流全聚在 $\omega=0$；复指全聚在 $\omega=\omega_0$"],
                [r"$\cos(\omega_0 t)$", r"$\pi[\delta(\omega-\omega_0)+\delta(\omega+\omega_0)]$", r"幅度调制的频谱搬移母公式"],
                [r"$\sin(\omega_0 t)$", r"$\frac{\pi}{j}[\delta(\omega-\omega_0)-\delta(\omega+\omega_0)]$", r"实奇信号 $\implies$ 纯虚奇频谱"],
                [r"$\operatorname{sgn}(t)$", r"$\frac{2}{j\omega}$", r"符号函数：$\operatorname{sgn}(t)=2u(t)-1$"],
                [r"$u(t)$", r"$\frac{1}{j\omega}+\pi\delta(\omega)$", r"<strong>必考！</strong>切忌漏掉直流冲激项 $+\pi\delta(\omega)$"],
                [r"$e^{-at}u(t)\;(a\gt 0)$", r"$\frac{1}{a+j\omega}$", r"幅频 $\frac{1}{\sqrt{a^2+\omega^2}}$，相频 $-\arctan(\frac{\omega}{a})$；$\omega=a$ 处半功率点"],
                [r"$te^{-at}u(t)\;(a\gt 0)$", r"$\frac{1}{(a+j\omega)^2}$", r"重极点部分分式反变换高频搭档"],
                [r"$e^{-a|t|}\;(a\gt 0)$", r"$\frac{2a}{a^2+\omega^2}$", r"实偶信号 $\implies$ 实偶频谱，常与对偶性联考"],
                [r"矩形脉冲 $|t|\lt T_1$", r"$\frac{2\sin(\omega T_1)}{\omega}=2T_1\operatorname{Sa}(\omega T_1)$", r"与理想低通 $\frac{\sin Wt}{\pi t}\leftrightarrow \operatorname{rect}_{[-W,W]}$ 互为对偶"],
                [r"周期冲激串 $\sum_{n=-\infty}^{\infty}\delta(t-nT)$", r"$\frac{2\pi}{T}\sum_{k=-\infty}^{\infty}\delta\!\left(\omega-k\frac{2\pi}{T}\right)$", r"<strong>第 7 章采样定理的唯一基石！</strong>"],
            ],
        ),
        diagram(
            "矩形门函数与抽样函数 Sa 的完美时频对偶（互为镜像）",
            r"""
  时域矩形门 rect(t)                   频域抽样谱 2T1*Sa(w*T1)
       ^                                       ^
   1 --+-- +-------+                     2T1 --+--   /\
       |   |       |                           |    /  \
   ----+---+-------+----> t               -----+---/----+---\---+----> w
         -T1       T1                       -pi/T1      0    pi/T1

  时域理想低通 h(t)=sin(Wt)/(pi*t)      频域理想低通门 H(jw)
       ^                                       ^
  W/pi |     /\                            1 --+--  +-------+
       |    /  \                               |    |       |
   ----+---/----\---+---> t               -----+----+-------+----> w
        -pi/W    pi/W                              -W       W
""",
            "结论：时域是方框，频域就是 Sa 波；频域是方框，时域就是 Sa 波！",
        ),
        formula(
            "CTFT 正反变换定义式",
            [
                r"<strong>连续时间傅里叶变换（分析）</strong>：$$X(j\omega) = \mathcal{F}\{x(t)\} = \int_{-\infty}^{\infty} x(t)e^{-j\omega t}\,\mathrm{d}t$$",
                r"<strong>连续时间傅里叶逆变换（综合）</strong>：$$x(t) = \mathcal{F}^{-1}\{X(j\omega)\} = \frac{1}{2\pi}\int_{-\infty}^{\infty} X(j\omega)e^{j\omega t}\,\mathrm{d}\omega$$",
                r"符号说明：角频率 $\omega=2\pi f$，正变换指数带负号、无 $\frac{1}{2\pi}$；逆变换指数带正号、前面必有 $\frac{1}{2\pi}$。若用频率 $f$ 写，则 $\frac{\mathrm{d}\omega}{2\pi}=\mathrm{d}f$，正反变换形式完全对称。",
            ],
        ),
        derivation(
            "一步步严格推导：从 CTFS 取极限推 CTFT、推 u(t) 频谱与周期冲激串频谱",
            [
                r"<strong>(1) 从 CTFS 到 CTFT（极限推导）</strong>：对时限非周期信号 $x(t)$ 构造周期为 $T$ 的延拓 $\tilde{x}(t)$，其 CTFS 系数满足 $Ta_k=\int_{-T/2}^{T/2}x(t)e^{-jk\omega_0 t}\,\mathrm{d}t$，定义包络函数 $X(j\omega)=\int_{-\infty}^{\infty}x(t)e^{-j\omega t}\,\mathrm{d}t$，则 $a_k=\frac{1}{T}X(jk\omega_0)=\frac{\omega_0}{2\pi}X(jk\omega_0)$。代入综合公式：$$\tilde{x}(t)=\sum_{k=-\infty}^{\infty}\frac{1}{2\pi}X(jk\omega_0)e^{jk\omega_0 t}\,\omega_0$$ 令 $T\to\infty$，则 $\omega_0\to\mathrm{d}\omega$，$k\omega_0\to\omega$，黎曼和严格变为积分 $x(t)=\frac{1}{2\pi}\int_{-\infty}^{\infty}X(j\omega)e^{j\omega t}\,\mathrm{d}\omega$！",
                r"<strong>(2) 奇偶分解法巧推 $u(t)\leftrightarrow \frac{1}{j\omega}+\pi\delta(\omega)$</strong>：将 $u(t)$ 拆成直流偶部与符号函数奇部：$u(t)=\frac{1}{2}+\frac{1}{2}\operatorname{sgn}(t)$。先算 $\operatorname{sgn}(t)=\lim_{a\to 0^+}\big[e^{-at}u(t)-e^{at}u(-t)\big]$ 的变换：$$\mathcal{F}\{\operatorname{sgn}(t)\}=\lim_{a\to 0^+}\left(\frac{1}{a+j\omega}-\frac{1}{a-j\omega}\right)=\lim_{a\to 0^+}\frac{-2j\omega}{a^2+\omega^2}=\frac{2}{j\omega}$$ 再由 $\mathcal{F}\{\frac{1}{2}\}=\frac{1}{2}\cdot 2\pi\delta(\omega)=\pi\delta(\omega)$，两者相加即得 $\mathcal{F}\{u(t)\}=\frac{1}{j\omega}+\pi\delta(\omega)$！",
                r"<strong>(3) 周期冲激串频谱推导</strong>：$p(t)=\sum_{n=-\infty}^{\infty}\delta(t-nT)$ 是周期为 $T$（$\omega_0=\frac{2\pi}{T}$）的周期信号，在单周期 $[-T/2, T/2]$ 内只有一个 $\delta(t)$，故所有 CTFS 系数全相等：$a_k=\frac{1}{T}\int_{-T/2}^{T/2}\delta(t)e^{-jk\omega_0 t}\,\mathrm{d}t=\frac{1}{T}$。代入周期信号 CTFT 统一公式即得：$$P(j\omega)=\sum_{k=-\infty}^{\infty} 2\pi\cdot\frac{1}{T}\delta\!\left(\omega-k\frac{2\pi}{T}\right)=\frac{2\pi}{T}\sum_{k=-\infty}^{\infty}\delta\!\left(\omega-k\frac{2\pi}{T}\right)$$ <strong>时域一排冲激，频域依然是一排冲激，但间隔互为倒数（$T$ 越大，频域越密）！</strong>",
            ],
        ),
        example(
            "例题 1：由模相频谱求逆变换（对齐作业 4.5 原题）",
            r"已知连续信号 $x(t)$ 的傅里叶变换 $X(j\omega)=|X(j\omega)|e^{j\angle X(j\omega)}$，其中幅频特性 $|X(j\omega)|=\begin{cases}2, & |\omega|\le 2 \\ 0, & |\omega|\gt 2\end{cases}$，相频特性 $\angle X(j\omega)=-\frac{3}{2}\omega$。求时域信号 $x(t)$。",
            r"一眼看穿结构：$X(j\omega)$ 是一个高度为 $2$、半宽为 $W=2$ 的理想低通矩形窗乘以线性相位因子 $e^{-j\frac{3}{2}\omega}$！可以直接套逆变换积分，也可以用“理想低通变换对 + 时移性质”秒杀。",
            [
                r"<strong>方法一（直接逆变换公式）</strong>：将 $X(j\omega)=2e^{-j\frac{3}{2}\omega}\;(|\omega|\le 2)$ 代入逆变换：$$x(t)=\frac{1}{2\pi}\int_{-2}^{2} 2e^{-j\frac{3}{2}\omega}e^{j\omega t}\,\mathrm{d}\omega=\frac{1}{\pi}\int_{-2}^{2} e^{j\omega\left(t-\frac{3}{2}\right)}\,\mathrm{d}\omega$$",
                r"计算积分并用欧拉公式化简：$$x(t)=\frac{1}{\pi}\left[\frac{e^{j\omega(t-\frac{3}{2})}}{j\left(t-\frac{3}{2}\right)}\right]_{-2}^{2}=\frac{2\sin\!\left[2\left(t-\frac{3}{2}\right)\right]}{\pi\left(t-\frac{3}{2}\right)}$$",
                r"<strong>方法二（查表 + 时移秒杀验算）</strong>：查表知带宽 $W=2$、高 $1$ 的矩形谱对应 $\frac{\sin(2t)}{\pi t}$；高度乘 $2$ 得 $\frac{2\sin(2t)}{\pi t}$；频域乘 $e^{-j\frac{3}{2}\omega}$ 对应时域右移 $\frac{3}{2}$，瞬间写出 $x(t)=\frac{2\sin[2(t-\frac{3}{2})]}{\pi(t-\frac{3}{2})}$，完全一致！",
            ],
            r"特殊点检查：当 $t=\frac{3}{2}$ 时，由洛必达极限 $x(\frac{3}{2})=\frac{4}{\pi}$，与 $\frac{1}{2\pi}\int_{-2}^{2} 2\,\mathrm{d}\omega=\frac{4}{\pi}$ 严格吻合！",
            tag="作业原题",
        ),
        example(
            "例题 2：指数信号半功率点与直流分量综合速算（对齐第 4 章填空母题）",
            r"(1) 已知双边指数信号 $x_1(t)=e^{-3|t|}$，求其傅里叶变换 $X_1(j\omega)$ 及直流处的值 $X_1(j0)$；(2) 对单边指数信号 $x_2(t)=e^{-at}u(t)\;(a\gt 0)$，求当 $\omega=a$ 时其幅频值与最大值的比值及相频值。",
            r"利用 $X(j0)=\int_{-\infty}^{\infty} x(t)\,\mathrm{d}t$（时域总面积）可直接验算直流值；单边指数谱 $\frac{1}{a+j\omega}$ 的模相是第 6 章 Bode 图的直接前身。",
            [
                r"<strong>(1) $x_1(t)=e^{-3|t|}$</strong>：拆成 $e^{-3t}u(t)+e^{3t}u(-t)$，查表得 $$X_1(j\omega)=\frac{1}{3+j\omega}+\frac{1}{3-j\omega}=\frac{6}{9+\omega^2}$$ 代入 $\omega=0$ 得 $X_1(j0)=\frac{6}{9}=\frac{2}{3}$（用时域面积验算：$2\int_0^\infty e^{-3t}\mathrm{d}t=\frac{2}{3}$，一致！）。",
                r"<strong>(2) $x_2(t)=e^{-at}u(t)$ 在 $\omega=a$ 处</strong>：$X_2(j\omega)=\frac{1}{a+j\omega}$，幅频 $|X_2(j\omega)|=\frac{1}{\sqrt{a^2+\omega^2}}$，最大值在 $\omega=0$ 处为 $\frac{1}{a}$。",
                r"当 $\omega=a$ 时，$|X_2(ja)|=\frac{1}{\sqrt{2}a}=\frac{\sqrt{2}}{2}|X_2(j0)|\approx 0.707|X_2(j0)|$；相频 $\angle X_2(ja)=-\arctan\!\left(\frac{a}{a}\right)=-\frac{\pi}{4}$。",
            ],
            r"记忆联结：$\omega=a$ 正是 RC 低通系统（$a=\frac{1}{RC}$）的 $-3\text{dB}$ 转折频率，幅度 $0.707$ 倍、相位 $-45^\circ$（$-\frac{\pi}{4}$）！",
            tag="高频填空",
        ),
        warn(
            "高频避坑：表 4.2 常用变换对 4 大背错重灾区",
            [
                r"<strong>把 $u(t)$ 的变换背成 $\frac{1}{j\omega}$</strong>：漏了 $+\pi\delta(\omega)$ 是全卷最高频低级错误！想想 $u(t)$ 的平均值是 $\frac{1}{2}$ 不为零，频谱在 $\omega=0$ 处怎么可能没有冲激？",
                r"<strong>$\cos(\omega_0 t)$ 系数写成 $2\pi$ 而非 $\pi$</strong>：$e^{j\omega_0 t}$ 系数是 $2\pi$，但 $\cos(\omega_0 t)=\frac{1}{2}(e^{j\omega_0 t}+e^{-j\omega_0 t})$ 除以了 $2$，所以每根冲激面积都是 $\pi$！",
                r"<strong>周期冲激串的系数忘记除以 $T$</strong>：$\sum\delta(t-nT)\leftrightarrow \frac{2\pi}{T}\sum\delta(\omega-k\frac{2\pi}{T})$，记住 $\frac{2\pi}{T}=\omega_s$，即 $\omega_s\sum\delta(\omega-k\omega_s)$。",
                r"<strong>把 $e^{-a|t|}$ 的变换 $\frac{2a}{a^2+\omega^2}$ 分子的 $2a$ 漏成 $2$ 或 $a$</strong>：代入 $\omega=0$ 检查总面积 $\int_{-\infty}^{\infty} e^{-a|t|}\mathrm{d}t=\frac{2}{a}$，而 $\frac{2a}{a^2+0}=\frac{2}{a}$，一秒验真伪！",
            ],
        ),
        tip(
            "名师口诀与速记闭环",
            [
                r"<strong>口诀</strong>：“<strong>正变负指无二派，逆变正指除二派；单冲变一常变二派冲，余弦双派阶跃加派冲；单边指数一比加，双边分子二 $a$ 平方和</strong>。”",
                r"<strong>一秒验算绝招</strong>：记死两个万能验算式——<strong>$X(j0)=\int_{-\infty}^{\infty} x(t)\mathrm{d}t$</strong>（频谱原点高度 = 时域总面积）与 <strong>$x(0)=\frac{1}{2\pi}\int_{-\infty}^{\infty} X(j\omega)\mathrm{d}\omega$</strong>（时域原点高度 = 频谱总面积除 $2\pi$）。",
            ],
        ),
    ),
    section(
        "ss-ch3-s2",
        "4.3 CTFT 核心性质（表 4.1）与复合运算技巧",
        "必考大题",
        intuition(
            "零基础物理直觉：用性质表“剥洋葱”，绝不硬算变态积分",
            [
                r"如果考试让你求 $(1-t)x(1-t)$ 或者 $\frac{4t}{(1+t^2)^2}$ 的傅里叶变换，傻傻代入定义积分基本直接交白卷；但如果你手握<strong>表 4.1 九大性质</strong>，整道题就变成了一套“由内向外剥洋葱”的代数魔方游戏！",
                r"背后的物理直觉也异常美妙：① <strong>时缩频展</strong>（尺度变换 $x(at)\leftrightarrow\frac{1}{|a|}X(j\frac{\omega}{a})$）：你把一段录音 2 倍速快放（时域压缩一半），声音就变尖变高（频谱展宽 2 倍），并且为了保持总能量/面积比例，幅度减半！② <strong>对偶性</strong>：因为正反变换长得几乎一模一样（只差一个负号和 $\frac{1}{2\pi}$），所以任何一条变换对把 $t$ 和 $\omega$ 角色互换，立刻白捡一条全新的高难变换对！③ <strong>卷积定理</strong>：时域里痛苦的卷积，飞到频域里瞬间变成简单的乘法；反过来时域相乘（比如收音机调制信号），频域里就变成卷积（频谱搬移）！",
            ],
        ),
        principle(
            "核心武器库：表 4.1 完整性质矩阵与课件手写 8 题“由内向外”剥离法则",
            [
                r"<strong>课件 P71–72 手写综合题的黄金法则——“由内向外，先自变量再外层”</strong>：",
                r"第一步：先处理最内层括号里的自变量变换 $x(at-b)$（记住复合线性公式，或者分两步：先时移 $t\to t-b$ 再尺度/反转 $t\to at$，每步严格对照性质表！）；",
                r"第二步：处理微分/积分算子（$\frac{\mathrm{d}}{\mathrm{d}t}\to$ 乘 $j\omega$）；",
                r"第三步：处理最外层乘以 $t$ 或 $e^{j\omega_0 t}$（乘 $t\to$ 对最终频谱做 $j\frac{\mathrm{d}}{\mathrm{d}\omega}$；乘 $e^{j\omega_0 t}\to$ 频移 $\omega\to\omega-\omega_0$）。",
                r"<strong>特别警惕顺序不可颠倒！</strong>例如 $t\frac{\mathrm{d}x(t)}{\mathrm{d}t}$ 是<strong>先对 $x$ 求导，最后再乘 $t$</strong>，对应先乘 $j\omega$ 得 $j\omega X(j\omega)$，再整体套 $j\frac{\mathrm{d}}{\mathrm{d}\omega}$ 算出 $j\frac{\mathrm{d}}{\mathrm{d}\omega}[j\omega X(j\omega)]=-X(j\omega)-\omega\frac{\mathrm{d}X(j\omega)}{\mathrm{d}\omega}$；反之 $\frac{\mathrm{d}}{\mathrm{d}t}[tx(t)]$ 则是先套 $j\frac{\mathrm{d}X}{\mathrm{d}\omega}$ 再乘 $j\omega$，得 $-\omega\frac{\mathrm{d}X(j\omega)}{\mathrm{d}\omega}$——两者正好相差一个 $-X(j\omega)$，符合微积分乘积求导法则 $\frac{\mathrm{d}}{\mathrm{d}t}(tx)=x+tx'$！",
            ],
        ),
        table(
            ["性质名称", "时域操作", "频域变换 $X(j\\omega)$", "考场高频易错提醒"],
            [
                [r"<strong>线性</strong>", r"$ax_1(t)+bx_2(t)$", r"$aX_1(j\omega)+bX_2(j\omega)$", r"直接拆开逐项查表"],
                [r"<strong>时移</strong>", r"$x(t-t_0)$", r"$e^{-j\omega t_0}X(j\omega)$", r"幅频 $|X|$ 绝对不变，相位减 $\omega t_0$"],
                [r"<strong>频移（调制）</strong>", r"$e^{j\omega_0 t}x(t)$", r"$X(j(\omega-\omega_0))$", r"正指数 $e^{+j\omega_0 t}$ 对应频谱<strong>右移</strong> $\omega_0$"],
                [r"<strong>尺度变换</strong>", r"$x(at)\;(a\ne 0)$", r"$\frac{1}{|a|}X\!\left(j\frac{\omega}{a}\right)$", r"$a=-1$ 得反转：$x(-t)\leftrightarrow X(-j\omega)$"],
                [r"<strong>复合线性（神公式）</strong>", r"$x(at-b)$", r"$\frac{1}{|a|}X\!\left(j\frac{\omega}{a}\right)e^{-j\frac{b}{a}\omega}$", r"注意指数是 $-\frac{b}{a}\omega$，如 $x(1-t)\leftrightarrow X(-j\omega)e^{-j\omega}$"],
                [r"<strong>对偶性</strong>", r"$X(jt)$", r"$2\pi x(-\omega)$", r"<strong>绝对别漏 $2\pi$ 和负号 $-\omega$！</strong>"],
                [r"<strong>时域微分</strong>", r"$\frac{\mathrm{d}^n x(t)}{\mathrm{d}t^n}$", r"$(j\omega)^n X(j\omega)$", r"把微分方程秒变代数方程"],
                [r"<strong>时域积分</strong>", r"$\int_{-\infty}^{t}x(\tau)\,\mathrm{d}\tau$", r"$\frac{1}{j\omega}X(j\omega)+\pi X(j0)\delta(\omega)$", r"仅当 $X(j0)=0$ 时冲激项才消失"],
                [r"<strong>频域微分</strong>", r"$tx(t)$（等价 $-jtx(t)$）", r"$j\frac{\mathrm{d}X(j\omega)}{\mathrm{d}\omega}$（等价 $\frac{\mathrm{d}X}{\mathrm{d}\omega}$）", r"<strong>记住乘 $t$ 变 $+j\frac{\mathrm{d}}{\mathrm{d}\omega}$</strong>，比背 $-jt$ 更不易丢负号"],
                [r"<strong>卷积 / 相乘</strong>", r"$x_1*x_2$ / $x_1\cdot x_2$", r"$X_1 X_2$ / $\frac{1}{2\pi}X_1*X_2$", r"频域卷积<strong>必须除以 $2\pi$</strong>！"],
                [r"<strong>Parseval 能量定理</strong>", r"$\int_{-\infty}^{\infty}|x(t)|^2\,\mathrm{d}t$", r"$\frac{1}{2\pi}\int_{-\infty}^{\infty}|X(j\omega)|^2\,\mathrm{d}\omega$", r"频域能量积分也<strong>必须除以 $2\pi$</strong>！"],
            ],
        ),
        diagram(
            "复合性质“由内向外剥洋葱”标准决策树（专克课件手写 8 题）",
            r"""
  目标例: 求 (1 - t) * x(1 - t) 的傅里叶变换

  方法 A (整体代换 u = 1 - t，最优雅！)
    step 1: 令 g(t) = t * x(t)  <-->  G(jw) = j * dX(jw)/dw
    step 2: 目标恰好是 g(1 - t) = g(-(t - 1))  (a = -1, b = -1)
    step 3: 套复合线性公式 (1/|a|) * G(jw/a) * e^(-j(b/a)w)
            => G(-jw) * e^{-jw} = [ j * dX(j(-w))/d(-w) ] * e^{-jw}

  方法 B (拆成 x(1-t) - t*x(1-t)，按由内向外逐层算！)
    step 1: 先算内层 y(t) = x(1-t)  <-->  Y(jw) = X(-jw) * e^{-jw}
    step 2: 再算外层 t*y(t)         <-->  j * dY(jw)/dw
    step 3: 两者相减 Y(jw) - j*dY(jw)/dw  (展开验证与方法 A 100% 相同！)
""",
            "提示：方法 B 不需要换元链式求导，对考场紧张状态最友好，强烈推荐！",
        ),
        formula(
            "三大“救命”组合公式",
            [
                r"<strong>复合线性变换一键式</strong>：$$x(at-b)=x\!\left(a\left(t-\frac{b}{a}\right)\right) \longleftrightarrow \frac{1}{|a|}X\!\left(j\frac{\omega}{a}\right)e^{-j\frac{b}{a}\omega}$$",
                r"<strong>对偶性记忆式</strong>：$$\text{若 } f(t)\longleftrightarrow F(j\omega),\quad \text{则 } F(jt)\longleftrightarrow 2\pi f(-\omega)$$",
                r"<strong>频域能量（Parseval）与双原点速算式</strong>：$$X(j0)=\int_{-\infty}^{\infty}x(t)\,\mathrm{d}t,\quad x(0)=\frac{1}{2\pi}\int_{-\infty}^{\infty}X(j\omega)\,\mathrm{d}\omega,\quad \int_{-\infty}^{\infty}|x(t)|^2\,\mathrm{d}t=\frac{1}{2\pi}\int_{-\infty}^{\infty}|X(j\omega)|^2\,\mathrm{d}\omega$$",
            ],
        ),
        derivation(
            "一步步严格推导：复合线性公式、对偶性及频域微分符号",
            [
                r"<strong>(1) 推导 $x(at-b)$ 的 CTFT</strong>：由定义 $\int_{-\infty}^{\infty}x(at-b)e^{-j\omega t}\,\mathrm{d}t$，令 $u=at-b\implies t=\frac{u+b}{a},\;\mathrm{d}t=\frac{\mathrm{d}u}{a}$（若 $a\lt 0$ 积分限反转产生负号，合并为 $\frac{1}{|a|}$）：$$\frac{1}{|a|}\int_{-\infty}^{\infty}x(u)e^{-j\omega\frac{u+b}{a}}\,\mathrm{d}u=\frac{1}{|a|}e^{-j\frac{b}{a}\omega}\int_{-\infty}^{\infty}x(u)e^{-j\left(\frac{\omega}{a}\right)u}\,\mathrm{d}u=\frac{1}{|a|}X\!\left(j\frac{\omega}{a}\right)e^{-j\frac{b}{a}\omega}$$ 特别验证 $x(1-t)$：$a=-1,\;b=-1$，故 $\frac{b}{a}=+1$，得 $X(-j\omega)e^{-j\omega}$！",
                r"<strong>(2) 推导对偶性 $X(jt)\leftrightarrow 2\pi x(-\omega)$</strong>：写出逆变换 $x(t)=\frac{1}{2\pi}\int_{-\infty}^{\infty}X(j\omega)e^{j\omega t}\,\mathrm{d}\omega$，两边乘 $2\pi$ 并把 $t$ 换成 $-\omega$：$$2\pi x(-\omega)=\int_{-\infty}^{\infty}X(j\tau)e^{-j\omega\tau}\,\mathrm{d}\tau$$ 把积分哑变量 $\tau$ 改名成 $t$，右边恰好就是信号 $X(jt)$ 的正傅里叶变换！",
                r"<strong>(3) 推导频域微分 $tx(t)\leftrightarrow j\frac{\mathrm{d}X(j\omega)}{\mathrm{d}\omega}$</strong>：对 $X(j\omega)=\int_{-\infty}^{\infty}x(t)e^{-j\omega t}\,\mathrm{d}t$ 两边关于 $\omega$ 求导：$\frac{\mathrm{d}X(j\omega)}{\mathrm{d}\omega}=\int_{-\infty}^{\infty}(-jt)x(t)e^{-j\omega t}\,\mathrm{d}t=\mathcal{F}\{-jtx(t)\}$。两边同乘 $j$（因 $j\cdot(-j)=+1$）即得 $\mathcal{F}\{tx(t)\}=j\frac{\mathrm{d}X(j\omega)}{\mathrm{d}\omega}$！",
            ],
        ),
        example(
            "例题 1：课件 P71–72 手写核心 4 题精讲（对齐作业 4.10 与课堂手写例）",
            r"已知 $x(t)\leftrightarrow X(j\omega)$，不直接积分，求下列信号的傅里叶变换：(1) $x_1(t)=x(1-t)+x(-1-t)$；(2) $x_2(t)=tx(2t)$；(3) $x_3(t)=t\frac{\mathrm{d}x(t)}{\mathrm{d}t}$；(4) $x_4(t)=(1-t)x(1-t)$。",
            r"严格执行“由内向外剥洋葱”：先套复合线性或微分，最后对外层乘 $t$ 套 $j\frac{\mathrm{d}}{\mathrm{d}\omega}$！",
            [
                r"<strong>(1) $x_1(t)=x(1-t)+x(-1-t)$</strong>：对 $x(1-t)$（$a=-1,b=-1\implies b/a=1$），变换为 $X(-j\omega)e^{-j\omega}$；对 $x(-1-t)$（$a=-1,b=1\implies b/a=-1$），变换为 $X(-j\omega)e^{+j\omega}$。相加用欧拉公式化简：$$X_1(j\omega)=X(-j\omega)\left(e^{-j\omega}+e^{j\omega}\right)=2\cos(\omega)\,X(-j\omega)$$",
                r"<strong>(2) $x_2(t)=tx(2t)$</strong>：内层 $\mathcal{F}\{x(2t)\}=\frac{1}{2}X\!\left(j\frac{\omega}{2}\right)$；外层乘 $t$ 套 $j\frac{\mathrm{d}}{\mathrm{d}\omega}$：$$X_2(j\omega)=j\frac{\mathrm{d}}{\mathrm{d}\omega}\left[\frac{1}{2}X\!\left(j\frac{\omega}{2}\right)\right]=\frac{j}{4}X'\!\left(j\frac{\omega}{2}\right)$$（其中 $X'(j\Omega)$ 表示函数 $X(j\Omega)$ 对自变量 $\Omega$ 的导数，链式法则多出一个 $\frac{1}{2}$！）。",
                r"<strong>(3) $x_3(t)=t\frac{\mathrm{d}x(t)}{\mathrm{d}t}$</strong>：内层 $\mathcal{F}\{x'(t)\}=j\omega X(j\omega)$；外层乘 $t$ 套 $j\frac{\mathrm{d}}{\mathrm{d}\omega}$：$$X_3(j\omega)=j\frac{\mathrm{d}}{\mathrm{d}\omega}\big[j\omega X(j\omega)\big]=-\frac{\mathrm{d}}{\mathrm{d}\omega}\big[\omega X(j\omega)\big]=-X(j\omega)-\omega\frac{\mathrm{d}X(j\omega)}{\mathrm{d}\omega}$$",
                r"<strong>(4) $x_4(t)=(1-t)x(1-t)$</strong>：拆为 $y(t)-ty(t)$，其中 $y(t)=x(1-t)\leftrightarrow Y(j\omega)=e^{-j\omega}X(-j\omega)$。则 $ty(t)\leftrightarrow j\frac{\mathrm{d}}{\mathrm{d}\omega}\big[e^{-j\omega}X(-j\omega)\big]=j\left[-je^{-j\omega}X(-j\omega)+e^{-j\omega}\frac{\mathrm{d}X(-j\omega)}{\mathrm{d}\omega}\right]=e^{-j\omega}X(-j\omega)+je^{-j\omega}\frac{\mathrm{d}X(-j\omega)}{\mathrm{d}\omega}$。相减时首项竟然奇迹般消掉！$$X_4(j\omega)=Y(j\omega)-j\frac{\mathrm{d}Y(j\omega)}{\mathrm{d}\omega}=-je^{-j\omega}\frac{\mathrm{d}X(-j\omega)}{\mathrm{d}\omega}$$",
            ],
            r"太精彩了！验算第 (4) 题：若用整体代换 $g(t)=tx(t)\leftrightarrow G(j\omega)=j\frac{\mathrm{d}X(j\omega)}{\mathrm{d}\omega}$，则 $g(1-t)\leftrightarrow e^{-j\omega}G(-j\omega)=e^{-j\omega}\left(j\frac{\mathrm{d}X(j\Omega)}{\mathrm{d}\Omega}\Big|_{\Omega=-\omega}\right)=-je^{-j\omega}\frac{\mathrm{d}X(-j\omega)}{\mathrm{d}\omega}$（因为 $\frac{\mathrm{d}}{\mathrm{d}\Omega}=-\frac{\mathrm{d}}{\mathrm{d}\omega}$），丝毫不差！",
            tag="课件手写题",
        ),
        example(
            "例题 2：频域微分 + 对偶性联动 & Parseval 秒算积分（对齐作业 4.12 & 4.25）",
            r"(1) 已知 $e^{-|t|}\leftrightarrow \frac{2}{1+\omega^2}$，利用性质求 $x_1(t)=te^{-|t|}$ 和 $x_2(t)=\frac{4t}{(1+t^2)^2}$ 的 CTFT；(2) 对对称三角脉冲 $x(t)=(1-|t|)\,(|t|\le 1)$，不显式求 $X(j\omega)$，直接求 $X(j0)$、$\int_{-\infty}^{\infty}X(j\omega)\,\mathrm{d}\omega$ 和 $\int_{-\infty}^{\infty}|X(j\omega)|^2\,\mathrm{d}\omega$。",
            r"第 (1) 题先乘 $t$ 对 $\frac{2}{1+\omega^2}$ 求导得 $\frac{-4j\omega}{(1+\omega^2)^2}$，一眼发现它和目标 $\frac{4t}{(1+t^2)^2}$ 长得一模一样，直接甩出对偶性！第 (2) 题直接套三大双原点与 Parseval 公式！",
            [
                r"<strong>(1a) 求 $x_1(t)=te^{-|t|}$ 的 CTFT</strong>：套频域微分 $tx(t)\leftrightarrow j\frac{\mathrm{d}X(j\omega)}{\mathrm{d}\omega}$：$$X_1(j\omega)=j\frac{\mathrm{d}}{\mathrm{d}\omega}\left(\frac{2}{1+\omega^2}\right)=j\cdot\frac{-4\omega}{(1+\omega^2)^2}=\frac{-4j\omega}{(1+\omega^2)^2}$$",
                r"<strong>(1b) 用对偶性秒求 $x_2(t)=\frac{4t}{(1+t^2)^2}$</strong>：由 (1a) 已有变换对 $te^{-|t|}\longleftrightarrow \frac{-4j\omega}{(1+\omega^2)^2}$。应用对偶性 $X_1(jt)\leftrightarrow 2\pi x_1(-\omega)$：$$\frac{-4jt}{(1+t^2)^2} \longleftrightarrow 2\pi(-\omega)e^{-|-\omega|} = -2\pi\omega e^{-|\omega|}$$ 两边同除以 $-j$（即同乘 $+j$）：$$\mathcal{F}\!\left\{\frac{4t}{(1+t^2)^2}\right\} = \frac{-2\pi\omega e^{-|\omega|}}{-j} = -2\pi j\,\omega e^{-|\omega|}$$",
                r"<strong>(2) 三角脉冲不求 $X(j\omega)$ 秒算三大积分（作业 4.25）</strong>：① $X(j0)=\int_{-1}^{1}(1-|t|)\,\mathrm{d}t=$ 三角形面积 $=1$；② 由 $x(0)=\frac{1}{2\pi}\int_{-\infty}^{\infty}X(j\omega)\,\mathrm{d}\omega$ 且 $x(0)=1$，得 $\int_{-\infty}^{\infty}X(j\omega)\,\mathrm{d}\omega=2\pi x(0)=2\pi$；③ 由 Parseval 定理：$$\int_{-\infty}^{\infty}|X(j\omega)|^2\,\mathrm{d}\omega=2\pi\int_{-1}^{1}(1-|t|)^2\,\mathrm{d}t=4\pi\int_0^1(1-t)^2\,\mathrm{d}t=4\pi\left[-\frac{(1-t)^3}{3}\right]_0^1=\frac{4\pi}{3}$$",
            ],
            r"检验 (1b) 奇偶对称性：$x_2(t)=\frac{4t}{(1+t^2)^2}$ 是<strong>实奇信号</strong>，其频谱 $-2\pi j\,\omega e^{-|\omega|}$ 恰好是<strong>纯虚且奇</strong>，100% 合理！",
            tag="作业原题",
        ),
        warn(
            "高频避坑：CTFT 性质套用 4 大高频失分坑",
            [
                r"<strong>$x(1-t)$ 的指数符号写错成 $e^{+j\omega}$</strong>：死记 $x(at-b)\leftrightarrow \frac{1}{|a|}X(j\frac{\omega}{a})e^{-j\frac{b}{a}\omega}$！对 $x(1-t)=x(-t-(-1))$，有 $a=-1,b=-1\implies -\frac{b}{a}=-1$，所以是 $e^{-j\omega}X(-j\omega)$；而 $x(-1-t)$ 才是 $e^{+j\omega}X(-j\omega)$！",
                r"<strong>对偶性漏乘 $2\pi$ 或漏负号 $-\omega$</strong>：如果原信号 $x(t)$ 是偶函数，漏负号侥幸没事；一旦遇到像 $te^{-|t|}$ 这样的奇函数，漏负号答案直接差一个负号！",
                r"<strong>Parseval 与频域卷积忘记 $\frac{1}{2\pi}$</strong>：牢记角频率 $\omega$ 体系下，凡是频域上的积分（逆变换、频域卷积、频域能量积分）前面全都要带 $\frac{1}{2\pi}$！",
                r"<strong>复合求导漏链式法则系数</strong>：算 $\frac{\mathrm{d}}{\mathrm{d}\omega}X(j\frac{\omega}{2})$ 必须乘以 $\frac{1}{2}$；算 $\frac{\mathrm{d}}{\mathrm{d}\omega}X(-j\omega)$ 必须乘以 $-1$！",
            ],
        ),
        tip(
            "名师口诀与速记闭环",
            [
                r"<strong>口诀</strong>：“<strong>时移相转幅不变，时缩频展幅除绝；求导乘 $j\omega$ 乘 $t$ 变 $j$ 导，剥皮永远内到外；时卷频乘时乘频卷除二派，对偶莫忘二派与负 $\omega$</strong>。”",
                r"<strong>压轴提醒</strong>：课件手写 8 题几乎每年期末原样或微改数字必考一道大题，务必把本节例题 1 的 4 小题亲手盖住解答默推一遍！",
            ],
        ),
    ),
    section(
        "ss-ch3-s3",
        "4.4–4.7 频域分析法、调制解调与 LCCDE 求解",
        "综合应用",
        intuition(
            "零基础物理直觉：飞到频域把微分方程和卷积降维成小学分式",
            [
                r"第 2 章我们在时域里解高阶微分方程、算分段卷积，痛苦不堪。现在有了 CTFT 的卷积定理和微分性质，解题瞬间变成“坐飞机绕开沼泽”：<strong>① 起飞</strong>（把输入 $x(t)$ 和系统微分方程搬到频域）；<strong>② 空中算小学数学</strong>（微分变乘 $j\omega$，卷积变乘法 $Y(j\omega)=X(j\omega)H(j\omega)$，再做高中部分分式裂项）；<strong>③ 降落</strong>（查表 4.2 一秒反变换回 $y(t)$）！",
                r"但记住这趟航班的<strong>安全禁飞区</strong>：并非所有 LTI 系统都有傅里叶频率响应 $H(j\omega)$！只有 <strong>BIBO 稳定系统</strong>（$\int_{-\infty}^{\infty}|h(t)|\mathrm{d}t\lt\infty$）才能保证 $H(j\omega)$ 存在且能直接用傅里叶频域法分析；不稳定系统必须请出第 9 章更强大的“拉普拉斯变换”！",
                r"最后是通信工程的启蒙——<strong>正弦幅度调制与同步解调</strong>：你的语音频率只有 $300\sim 3400\,\text{Hz}$，直接发电磁波需要几百公里长的天线！于是发送端把语音乘以高频载波 $\cos(\omega_0 t)$，频域卷积立刻把基带频谱一分为二搬到 $\pm\omega_0$ 的高频货车上发出去；接收端再乘一次同频同相的 $\cos(\omega_0 t)$，一半频谱神奇地搬回原点 $0$ 频处，另一半飞去 $\pm 2\omega_0$，用一个低通滤波器切掉高频、增益放大 $2$ 倍，原声完美复活！",
            ],
        ),
        principle(
            "核心方法论：频域分析四步法、LCCDE 求 H(jω) 与部分分式展开",
            [
                r"<strong>LTI 系统频域分析四步法（前提：系统 BIBO 稳定）</strong>：① 求输入频谱 $X(j\omega)$；② 求系统频率响应 $H(j\omega)=\mathcal{F}\{h(t)\}$ 或由 LCCDE 写比值；③ 频域相乘得 $Y(j\omega)=X(j\omega)H(j\omega)$；④ 将有理分式做<strong>部分分式展开</strong>，查表 4.2 反变换得零状态响应 $y(t)$。",
                r"<strong>部分分式展开三类标准技巧（必会基本功！）</strong>：",
                r"① <strong>真分式检查</strong>：若分子关于 $j\omega$ 的次数 $\ge$ 分母次数，必须先做多项式长除法拆出常数与 $(j\omega)^k$ 项（对应 $\delta(t)$ 与 $\delta^{(k)}(t)$）！",
                r"② <strong>单极点留数遮盖法</strong>：对 $\frac{N(j\omega)}{(a+j\omega)(b+j\omega)}=\frac{A}{a+j\omega}+\frac{B}{b+j\omega}$，用手遮住 $(a+j\omega)$ 把 $j\omega=-a$ 代入剩余部分立刻得出 $A$！",
                r"③ <strong>重极点展开法</strong>：若分母含 $(a+j\omega)^2$，展开式<strong>必须同时包含一次项和二次项</strong>：$\frac{C_1}{a+j\omega}+\frac{C_2}{(a+j\omega)^2}$！其中 $C_2$ 直接遮盖代入 $j\omega=-a$，其余系数通过通分比较分子同次幂系数（或代 $j\omega=0$ 等特值）秒解！",
            ],
        ),
        diagram(
            "正弦幅度调制与同步解调的频谱搬移全过程（基带限频 wM，载频 w0 > wM）",
            r"""
  (1) 原始基带频谱 S(jw)            (2) 调制后 r(t)=s(t)cos(w0*t) 频谱 R(jw)
           ^                                       ^
     1     |  /\                            1/2    |  /\          /\
          /|\/  \|\                                | /  \        /  \
  ---------+--+--+--------> w            ----------+--+--+------+--+--+----> w
         -wM  0  wM                             -w0-wM -w0    0    +w0 +w0+wM

  (3) 再乘 cos(w0*t) 后 w(t) 频谱 W(jw)   (4) 经增益=2、截止 wc 理想低通恢复 s(t)
           ^                                       ^
     1/2   |          /\                     1     |          /\
     1/4   | /\      /  \      /\                  |         /  \
  ---------+-+--+---+----+---+--+-+--> w ----------+--------+----+--------+--> w
         -2w0     -wM 0 wM      +2w0                     -wM  0  wM
  理想 LPF 条件: 增益 = 2, 截止频率 wM < wc < 2*w0 - wM (且需 w0 > wM 不混叠!)
""",
            "记住口诀：每乘一次 cos(w0*t)，频谱就左右各拷贝一份、各搬移 ±w0、高度各减半（乘 1/2）！",
        ),
        formula(
            "LCCDE 频域系统函数与重极点常用反变换对",
            [
                r"<strong>由 LCCDE 直接写出频率响应</strong>（$\sum_{k=0}^{N} a_k\frac{\mathrm{d}^k y}{\mathrm{d}t^k}=\sum_{k=0}^{M} b_k\frac{\mathrm{d}^k x}{\mathrm{d}t^k}$）：$$H(j\omega)=\frac{Y(j\omega)}{X(j\omega)}=\frac{\sum_{k=0}^{M} b_k (j\omega)^k}{\sum_{k=0}^{N} a_k (j\omega)^k}$$",
                r"<strong>重极点反变换必背对（$a\gt 0$）</strong>：$$\frac{1}{a+j\omega} \longleftrightarrow e^{-at}u(t), \qquad \frac{1}{(a+j\omega)^2} \longleftrightarrow te^{-at}u(t), \qquad \frac{1}{(a+j\omega)^n} \longleftrightarrow \frac{t^{n-1}}{(n-1)!}e^{-at}u(t)$$",
                r"<strong>正弦调制与同步解调公式</strong>：$$r(t)=s(t)\cos(\omega_0 t) \longleftrightarrow \frac{1}{2}S(j(\omega-\omega_0))+\frac{1}{2}S(j(\omega+\omega_0))$$ $$w(t)=r(t)\cos(\omega_0 t)=s(t)\cos^2(\omega_0 t)=\frac{1}{2}s(t)+\frac{1}{2}s(t)\cos(2\omega_0 t)$$",
            ],
        ),
        derivation(
            "一步步推导：同步解调时域+频域双视角验证与级联尺度卷积定理",
            [
                r"<strong>(1) 同步解调为什么低通滤波器增益必须是 $2$？</strong>时域用降幂公式一眼看透：$w(t)=s(t)\cos(\omega_0 t)\cdot\cos(\omega_0 t)=s(t)\cdot\frac{1+\cos(2\omega_0 t)}{2}=\frac{1}{2}s(t)+\frac{1}{2}s(t)\cos(2\omega_0 t)$。取 CTFT 得：$$W(j\omega)=\frac{1}{2}S(j\omega)+\frac{1}{4}S(j(\omega-2\omega_0))+\frac{1}{4}S(j(\omega+2\omega_0))$$ 只要载频 $\omega_0\gt\omega_M$，基带分量 $[-\omega_M,\omega_M]$ 与高频分量 $[2\omega_0-\omega_M, 2\omega_0+\omega_M]$ 之间就留出保护带 $(\omega_M,\;2\omega_0-\omega_M)$。用截止频率 $\omega_M\lt\omega_c\lt 2\omega_0-\omega_M$ 的理想低通切掉高频项后只剩 $\frac{1}{2}S(j\omega)$，因此低通滤波器通带增益必须设为 $2$ 才能无失真还原 $s(t)$！",
                r"<strong>(2) 频域秒证卷积尺度关系（作业 4.11 原理）</strong>：已知 $y(t)=x(t)*h(t)$，求 $g(t)=x(at)*h(at)\;(a\gt 0)$。两边取 CTFT，利用卷积定理与尺度性质：$$G(j\omega)=\mathcal{F}\{x(at)\}\cdot\mathcal{F}\{h(at)\}=\left[\frac{1}{a}X\!\left(j\frac{\omega}{a}\right)\right]\left[\frac{1}{a}H\!\left(j\frac{\omega}{a}\right)\right]=\frac{1}{a}\left[\frac{1}{a}Y\!\left(j\frac{\omega}{a}\right)\right]$$ 括号内恰好是 $y(at)$ 的傅里叶变换！故反变换立即得 $g(t)=\frac{1}{a}y(at)$（如 $a=3$ 时 $g(t)=\frac{1}{3}y(3t)$，完全跳过噩梦般的时域卷积积分！）。",
            ],
        ),
        example(
            "例题 1：由 LCCDE 频域求 h(t) 及重极点零状态响应（对齐作业 4.33(a)(b)）",
            r"一因果稳定 LTI 系统由微分方程 $\frac{\mathrm{d}^2y(t)}{\mathrm{d}t^2}+6\frac{\mathrm{d}y(t)}{\mathrm{d}t}+8y(t)=x(t)$ 描述。(a) 用傅里叶变换求系统的单位冲激响应 $h(t)$；(b) 当输入为 $x(t)=te^{-2t}u(t)$ 时，求系统输出 $y(t)$。",
            r"两边取 CTFT 得 $H(j\omega)=\frac{1}{(j\omega+2)(j\omega+4)}$；第 (b) 问输入 $X(j\omega)=\frac{1}{(j\omega+2)^2}$，相乘后出现<strong>三重极点 $(j\omega+2)^3$</strong>！沉着按重极点展开模板列出 4 项待定系数，稳准拿下满分。",
            [
                r"<strong>(a) 求 $H(j\omega)$ 与 $h(t)$</strong>：对微分方程两边取 CTFT，得 $[(j\omega)^2+6j\omega+8]Y(j\omega)=X(j\omega)$，故 $$H(j\omega)=\frac{1}{(j\omega)^2+6j\omega+8}=\frac{1}{(2+j\omega)(4+j\omega)}$$ 用遮盖法部分分式展开：$H(j\omega)=\frac{1/2}{2+j\omega}-\frac{1/2}{4+j\omega}$。查表 4.2 反变换得：$$h(t)=\frac{1}{2}\left(e^{-2t}-e^{-4t}\right)u(t)$$",
                r"<strong>(b) 求输入 $x(t)=te^{-2t}u(t)$ 的输出 $y(t)$</strong>：查表得 $X(j\omega)=\frac{1}{(2+j\omega)^2}$，频域相乘：$$Y(j\omega)=X(j\omega)H(j\omega)=\frac{1}{(2+j\omega)^3(4+j\omega)}$$",
                r"<strong>重极点部分分式展开（设 $p=j\omega$ 简化书写！）</strong>：$$\frac{1}{(p+2)^3(p+4)}=\frac{A_1}{p+2}+\frac{A_2}{(p+2)^2}+\frac{A_3}{(p+2)^3}+\frac{B}{p+4}$$",
                r"逐步求 4 个系数：① 遮盖 $(p+4)$ 代 $p=-4$：$B=\frac{1}{(-4+2)^3}=-\frac{1}{8}$；② 遮盖 $(p+2)^3$ 代 $p=-2$：$A_3=\frac{1}{-2+4}=\frac{1}{2}$；③ 巧用配凑或通分比较分子 $1=A_1(p+2)^2(p+4)+A_2(p+2)(p+4)+A_3(p+4)+B(p+2)^3$：看 $p^3$ 系数 $0=A_1+B\implies A_1=-B=\frac{1}{8}$；代 $p=0$ 得 $1=16A_1+8A_2+4A_3+8B=2+8A_2+2-1\implies 8A_2=-2\implies A_2=-\frac{1}{4}$！",
                r"<strong>逐项查表反变换</strong>（注意 $\frac{1}{(2+j\omega)^3}\leftrightarrow \frac{1}{2}t^2e^{-2t}u(t)$）：$$y(t)=\left(\frac{1}{8}e^{-2t}-\frac{1}{4}te^{-2t}+\frac{1}{4}t^2e^{-2t}-\frac{1}{8}e^{-4t}\right)u(t)$$",
            ],
            r"代入 $t=0^+$ 极速验算：$y(0^+)=\frac{1}{8}-0+0-\frac{1}{8}=0$；求导 $y'(0^+)=-\frac{1}{4}-\frac{1}{4}+0+\frac{1}{2}=0$；完全符合三阶以上极点初值平滑归零的物理规律！",
            tag="作业原题",
        ),
        example(
            "例题 2：频域系统联结与调制解调参数设计",
            r"已知带限语音信号 $s(t)$ 最高频率为 $\omega_M=6000\pi\,\text{rad/s}$（$3\,\text{kHz}$），采用正弦幅度调制 $r(t)=s(t)\cos(\omega_0 t)$，其中载波角频率 $\omega_0=20000\pi\,\text{rad/s}$（$10\,\text{kHz}$）。(1) 写出 $R(j\omega)$ 非零频带范围；(2) 若接收端用 $r(t)\cos(\omega_0 t)$ 同步解调并接理想低通滤波器，求低通滤波器的增益 $G$ 及截止频率 $\omega_c$ 的允许取值范围。",
            r"画出频谱搬移草图，先算调制后的上下边带区间，再算解调后基带与二倍载频边带的缝隙范围！",
            [
                r"<strong>(1) 已调信号频带</strong>：$S(j\omega)$ 非零区间为 $[-6000\pi,\;6000\pi]$。乘 $\cos(20000\pi t)$ 后搬移到 $\pm 20000\pi$，故正频段非零区间为 $[14000\pi,\;26000\pi]\,\text{rad/s}$（即 $7\,\text{kHz}\sim 13\,\text{kHz}$，传输总带宽 $2\omega_M=6\,\text{kHz}$），负频段对称位于 $[-26000\pi,\;-14000\pi]$。",
                r"<strong>(2) 同步解调滤波器参数</strong>：再乘 $\cos(20000\pi t)$ 后，基带谱 $\frac{1}{2}S(j\omega)$ 位于 $[-6000\pi,\;6000\pi]$，二倍载频边带中心在 $\pm 40000\pi$，其内边缘位于 $2\omega_0-\omega_M=40000\pi-6000\pi=34000\pi\,\text{rad/s}$。",
                r"因此理想低通滤波器必须满足：<strong>通带增益 $G=2$</strong>，<strong>截止角频率 $6000\pi\lt\omega_c\lt 34000\pi\,\text{rad/s}$</strong>（即 $3\,\text{kHz}\lt f_c\lt 17\,\text{kHz}$）。",
            ],
            r"追问（衔接第 8 章）：如果发送端和接收端的本地载波存在相位差 $\Delta\phi$，解调输出会怎样？会衰减为 $s(t)\cos(\Delta\phi)$，一旦差了 $90^\circ$ 直接彻底哑火！",
            tag="经典例题",
        ),
        warn(
            "高频避坑：频域分析与部分分式展开 4 大扣分点",
            [
                r"<strong>以为所有 LTI 系统都能直接用傅里叶变换法分析</strong>：大错！例如 $h(t)=e^{2t}u(t)$ 是不稳定系统，它的傅里叶变换根本不存在，此时即使能把微分方程写成 $\frac{1}{j\omega-2}$，也<strong>不能</strong>对它做逆傅里叶变换当成因果响应！",
                r"<strong>重极点部分分式展开漏掉低次幂项</strong>：遇到 $\frac{1}{(2+j\omega)^3(4+j\omega)}$ 时，漏写 $\frac{A_1}{2+j\omega}$ 或 $\frac{A_2}{(2+j\omega)^2}$ 会导致方程无解！记住 $n$ 重极点必须把 $1$ 次到 $n$ 次全列齐。",
                r"<strong>$\frac{1}{(a+j\omega)^3}$ 反变换忘记除以 $(n-1)!=2!$</strong>：$\frac{1}{(a+j\omega)^2}\leftrightarrow te^{-at}u(t)$，但 $\frac{1}{(a+j\omega)^3}\leftrightarrow \frac{1}{2}t^2e^{-at}u(t)$，系数 $\frac{1}{2}$ 极易遗漏！",
                r"<strong>用 LCCDE 频域法忘记这是“零状态响应”</strong>：傅里叶变换的微分性质 $x'(t)\leftrightarrow j\omega X(j\omega)$ 隐含了初始松弛条件，因此只能求零状态响应；含非零初值的方程必须留给第 9 章的单边拉普拉斯变换！",
            ],
        ),
        tip(
            "名师口诀与速记闭环",
            [
                r"<strong>口诀</strong>：“<strong>频域分析仅稳系，微分换成 $j\omega$；真分展式看重根，三阶反变除二阶；调制左右搬 $\omega_0$，解调低通放大二</strong>。”",
                r"<strong>前半册完结</strong>：恭喜你彻底打通第 1–4 章（时域 + 傅里叶级数 + 傅里叶变换）的任督二脉！接下来第 6–9 章我们将直接把这些工具投入工程实战：Bode 图、数字采样、现代通信与终极武器拉普拉斯变换！",
            ],
        ),
    ),
]
