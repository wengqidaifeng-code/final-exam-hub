# -*- coding: utf-8 -*-
"""Signals & Systems study guide sections: Chapter 1 (ch=0) and Chapter 2 (ch=1)."""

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

CH0_SECTIONS = [
    section(
        "ss-ch0-s1",
        "1.1–1.2 能量/功率信号与自变量复合变换",
        "必考基础",
        intuition(
            "零基础物理直觉：信号能量、功率与“动坐标轴还是动波形”",
            [
                r"在通信与电路里，<strong>信号</strong>就是随时间变化的电压或电流波形：连续时间信号 $x(t)$ 像胶片电影，任意瞬间都有值；离散时间信号 $x[n]$ 像每隔一秒拍一张的定格照片，<strong>只在整数 $n$ 处有定义</strong>，两个整数之间不是 $0$，而是“根本没定义”。",
                r"为什么把 $\int |x(t)|^2\mathrm{d}t$ 叫作信号能量？想象把电压信号 $x(t)$ 直接加在一个 $1\,\Omega$ 的标准电阻两端，瞬时耗散功率正是 $p(t)=|x(t)|^2/1=|x(t)|^2$，从负无穷到正无穷累计消耗的焦耳数就是<strong>总能量 $E_\infty$</strong>，除以总时长就是<strong>平均功率 $P_\infty$</strong>。打个比方：一次性脉冲像鞭炮，放完总能量有限，但摊到一辈子平均功率为 $0$（<strong>能量信号</strong>）；永不停歇的交流电像长明灯，一辈子耗能无穷大，但每秒功率恒定有限（<strong>功率信号</strong>）。",
                r"初学者做 $x(t)\to x(3t-\frac{1}{2})$ 最容易晕，本质原因是把“变量代换”和“几何平移”混为一谈。记住一个底层直觉：<strong>自变量变换永远只作用于当前式子里的字母 $t$ 本身</strong>！你要寻找的新时刻 $t$，必须让括号里的表达式 $3t-\frac{1}{2}$ 回到原波形有值的老位置——因此“减号反而向右移、乘 $3$ 反而变窄 $3$ 倍”。",
            ],
        ),
        principle(
            "核心概念：三类信号分类与偶奇分解",
            [
                r"<strong>能量与功率分类准则</strong>：任何信号在无限区间 $(-\infty,+\infty)$ 上按 $E_\infty$ 与 $P_\infty$ 的有限性严格划分为三大互不相交的类别，其中任何<strong>能量有限信号必有平均功率 $P_\infty=0$</strong>，而任何<strong>非零周期信号必为功率信号</strong>。",
                r"<strong>偶信号与奇信号分解</strong>：任何实信号都可唯一拆分为偶分量（关于纵轴对称，$x_e(-t)=x_e(t)$）与奇分量（关于原点中心对称，$x_o(-t)=-x_o(t)$）之和。由 $x_o(-0)=-x_o(0)$ 立即可知：<strong>任意奇信号在原点处必严格为零</strong>（$x_o(0)=0$ 或 $x_o[0]=0$）。",
                r"<strong>自变量三大原子操作</strong>：① <strong>时移</strong> $x(t-t_0)$：$t_0\gt 0$ 波形右移（延时），$t_0\lt 0$ 波形左移（超前）；② <strong>时间反转</strong> $x(-t)$：关于纵轴 $t=0$ 镜像翻折；③ <strong>时间尺度变换</strong> $x(at)$：$|a|\gt 1$ 沿时间轴压缩（快放），$0\lt |a|\lt 1$ 沿时间轴展宽（慢放）。",
            ],
        ),
        table(
            ["信号类型", "总能量 $E_\\infty$", "平均功率 $P_\\infty$", "物理图景与典型例子"],
            [
                [r"<strong>能量信号</strong>", r"$0 \lt E_\infty \lt \infty$", r"$P_\infty = 0$", r"时限脉冲或快速衰减信号：矩形脉冲、$e^{-at}u(t)\,(a\gt 0)$、$e^{-a|t|}$"],
                [r"<strong>功率信号</strong>", r"$E_\infty = \infty$", r"$0 \lt P_\infty \lt \infty$", r"永不熄灭但幅值受限：直流常数 $A$、$\cos(\omega_0 t)$、$e^{j\omega_0 t}$、单位阶跃 $u(t)$"],
                [r"<strong>非能量非功率信号</strong>", r"$E_\infty = \infty$", r"$P_\infty = \infty$", r"幅值随时间无限增长：斜坡信号 $tu(t)$、增长指数 $e^{at}u(t)\,(a\gt 0)$"],
            ],
        ),
        diagram(
            "自变量复合变换 x(t) --> x(3t - 1/2) 两种等价路径对比",
            r"""
原波形 x(t) 支撑区间: [0, 1]

【路径一：先时移，后尺度（强烈推荐，不易出错）】
  x(t) : [0, 1]
    |  (1) t -> t - 1/2  (右移 1/2)
    v
  x(t - 1/2) : [1/2, 3/2]
    |  (2) t -> 3t       (所有横坐标除以 3，压缩 3 倍)
    v
  x(3t - 1/2) : [1/6, 1/2]

【路径二：先尺度，后时移（必须先提公因子 3）】
  x(3t - 1/2) = x( 3 * (t - 1/6) )
    |  (1) t -> 3t       (压缩 3 倍)      => [0, 1/3]
    v
    |  (2) t -> t - 1/6  (再右移 1/6)     => [1/6, 1/2]  (结果一致!)
""",
            "记忆锚点：直接用不等式 0 <= 3t - 1/2 <= 1 解出 1/6 <= t <= 1/2，是考场 3 秒验算神技。",
        ),
        formula(
            "总能量、平均功率与偶奇分解核心公式",
            [
                r"<strong>连续时间</strong>：$$E_\infty = \int_{-\infty}^{\infty} |x(t)|^2\,\mathrm{d}t, \qquad P_\infty = \lim_{T\to\infty}\frac{1}{2T}\int_{-T}^{T} |x(t)|^2\,\mathrm{d}t$$",
                r"<strong>离散时间</strong>：$$E_\infty = \sum_{n=-\infty}^{\infty} |x[n]|^2, \qquad P_\infty = \lim_{N\to\infty}\frac{1}{2N+1}\sum_{n=-N}^{N} |x[n]|^2$$",
                r"<strong>偶奇分解</strong>：$$x_e(t)=\frac{1}{2}\big[x(t)+x(-t)\big], \qquad x_o(t)=\frac{1}{2}\big[x(t)-x(-t)\big], \qquad x(t)=x_e(t)+x_o(t)$$",
                r"符号说明：绝对值平方 $|x|^2 = x\cdot x^*$ 兼容复信号；离散功率分母为 $2N+1$（包含 $n=0$ 在内的 $2N+1$ 个样点）；若信号以 $T_0$ 为周期，则平均功率可直接在单周期内计算 $P_\infty=\frac{1}{T_0}\int_{T_0}|x(t)|^2\,\mathrm{d}t$。",
            ],
        ),
        derivation(
            "一步步代数推导：复合变换等价性、周期余弦功率与能量正交性",
            [
                r"<strong>为什么“先尺度后时移”不能直接右移 $b$？</strong>设原函数为 $f(u)=x(u)$。若先做尺度变换得 $g(t)=x(at)$，再对 $g(t)$ 的自变量 $t$ 右移 $b$，得到的是 $g(t-b)=x(a(t-b))=x(at-ab)\neq x(at-b)$！要想得到 $x(at-b)$，必须先将括号写成 $x\big(a(t-\frac{b}{a})\big)$，右移量必须是 $\frac{b}{a}$。反之，若先做时移得 $h(t)=x(t-b)$，再将 $h(t)$ 中的 $t$ 替换为 $at$，一步即得 $h(at)=x(at-b)$，完全不需要提公因子。",
                r"<strong>为什么 $\cos(\omega_0 t)$ 的平均功率恒为 $\frac{1}{2}$？</strong>由二倍角公式 $\cos^2(\omega_0 t)=\frac{1+\cos(2\omega_0 t)}{2}$，在单个周期 $T_0=\frac{2\pi}{\omega_0}$ 上积分：$$P_\infty=\frac{1}{T_0}\int_{0}^{T_0}\frac{1+\cos(2\omega_0 t)}{2}\,\mathrm{d}t=\frac{1}{2}+\frac{1}{2T_0}\left[\frac{\sin(2\omega_0 t)}{2\omega_0}\right]_{0}^{T_0}=\frac{1}{2}$$ 由此推广：$A\cos(\omega_0 t+\phi)$ 的平均功率为 $\frac{A^2}{2}$，与频率 $\omega_0\neq 0$ 和初相 $\phi$ 无关；而复指数 $Ae^{j(\omega_0 t+\phi)}$ 因模长恒为 $|A|$，其平均功率为 $|A|^2$（注意不是 $\frac{|A|^2}{2}$！）。",
                r"<strong>奇偶分量能量正交性</strong>：对任意实能量信号，$E_\infty=\int(x_e+x_o)^2\mathrm{d}t=\int x_e^2\mathrm{d}t+\int x_o^2\mathrm{d}t+2\int x_e x_o\mathrm{d}t$。因为偶函数乘奇函数是奇函数，在对称区间 $(-\infty,\infty)$ 上积分为 $0$，故总能量等于偶分量能量与奇分量能量之和：$E_x=E_{x_e}+E_{x_o}$。",
            ],
        ),
        example(
            "例题 1：分段波形自变量复合变换（对齐第 1 章课件 P18–20 原例）",
            r"已知连续时间信号 $x(t)$ 仅在区间 $[0,1]$ 上非零，且在 $[0,1]$ 上表达式为 $x(t)=t+1$。请用两种方法求出 $y(t)=x\left(3t-\frac{1}{2}\right)$ 与 $z(t)=x\left(-2t+1\right)$ 的非零区间及具体解析表达式。",
            r"抓住“括号里的整体等于原自变量区间 $[0,1]$”这一不变锚点，并对比“先时移后尺度/反转”与“先尺度/反转后时移”两种操作，最后取特征端点代入验证。",
            [
                r"<strong>求 $y(t)=x\left(3t-\frac{1}{2}\right)$（方法一：先时移后尺度）</strong>：第一步将 $x(t)$ 右移 $\frac{1}{2}$，得到 $x_1(t)=x(t-\frac{1}{2})$，支撑区间由 $[0,1]$ 变为 $[\frac{1}{2},\frac{3}{2}]$；第二步将 $x_1(t)$ 沿时间轴压缩 $3$ 倍（横坐标全除以 $3$），得到支撑区间 $\left[\frac{1}{6},\frac{1}{2}\right]$。",
                r"<strong>求 $y(t)$（方法二：先尺度后时移验证）</strong>：提取公因子写为 $x\left(3\left(t-\frac{1}{6}\right)\right)$。先压缩 $3$ 倍使 $[0,1]\to[0,\frac{1}{3}]$，再右移 $\frac{1}{6}$ 得 $\left[\frac{1}{6},\frac{1}{2}\right]$，与方法一完全一致。表达式为 $y(t)=\left(3t-\frac{1}{2}\right)+1=3t+\frac{1}{2},\; t\in\left[\frac{1}{6},\frac{1}{2}\right]$。",
                r"<strong>求含反转的 $z(t)=x(-2t+1)$</strong>：先时移——令 $t\to t+1$（左移 $1$），区间 $[0,1]\to[-1,0]$；再做尺缩与反转 $t\to -2t$（横坐标除以 $-2$ 并反转左右端）：原左端点 $-1\to \frac{-1}{-2}=\frac{1}{2}$，原右端点 $0\to 0$，故新支撑区间为 $\left[0,\frac{1}{2}\right]$，解析式为 $z(t)=(-2t+1)+1=2-2t,\; t\in\left[0,\frac{1}{2}\right]$。",
            ],
            r"代入端点速验：对 $z(t)$，取 $t=0$ 得 $z(0)=x(1)=2$（与 $2-2\times 0=2$ 吻合）；取 $t=\frac{1}{2}$ 得 $z(\frac{1}{2})=x(0)=1$（与 $2-2\times\frac{1}{2}=1$ 吻合）。若遇离散序列 $x[2n]$，奇数点 $x[1],x[3]$ 会被直接丢弃，属于“抽取”而非无损压缩。",
            tag="课件原例",
        ),
        example(
            "例题 2：能量信号、功率信号与非能量非功率信号综合计算（对齐作业 1.3）",
            r"计算下列三个信号的总能量 $E_\infty$ 与平均功率 $P_\infty$，并判定其类别：(1) $x_1(t)=e^{-2t}u(t)$；(2) $x_2(t)=\cos(t)$；(3) $x_3[n]=2u[n]$。",
            r"先直觉预判：衰减指数是能量信号，周期余弦与常幅单边阶跃都是功率信号；再代入定义式严格计算积分/级数极限，特别警惕阶跃信号只在半轴非零，平均功率要除以全区间长度 $2N+1$！",
            [
                r"<strong>(1) $x_1(t)=e^{-2t}u(t)$</strong>：总能量 $E_\infty=\int_0^{\infty} e^{-4t}\,\mathrm{d}t=\left[-\frac{1}{4}e^{-4t}\right]_0^{\infty}=\frac{1}{4}\lt\infty$；平均功率 $P_\infty=\lim_{T\to\infty}\frac{1}{2T}\cdot\frac{1}{4}=0$。因此 $x_1(t)$ 为<strong>能量信号</strong>。",
                r"<strong>(2) $x_2(t)=\cos(t)$</strong>：周期 $T_0=2\pi$，单周期能量为 $\int_0^{2\pi}\cos^2 t\,\mathrm{d}t=\pi$，故无限区间总能量 $E_\infty=\infty$；平均功率 $P_\infty=\frac{1}{2\pi}\cdot\pi=\frac{1}{2}$。因此 $x_2(t)$ 为<strong>功率信号</strong>。",
                r"<strong>(3) $x_3[n]=2u[n]$</strong>：总能量 $E_\infty=\sum_{n=0}^{\infty} 4=\infty$；平均功率只对 $n=0,1,\dots,N$ 共 $N+1$ 项求和，但分母仍是整个对称窗口 $2N+1$：$$P_\infty=\lim_{N\to\infty}\frac{1}{2N+1}\sum_{n=0}^{N} 4=\lim_{N\to\infty}\frac{4(N+1)}{2N+1}=2$$ 因此 $x_3[n]$ 为<strong>功率信号</strong>（平均功率 $2$，而非 $4$！）。",
            ],
            r"常见变式：若改为 $x(t)=u(t)$，同理得 $E_\infty=\infty,\;P_\infty=\frac{1}{2}$；若改为 $x(t)=e^{j3t}$，因 $|e^{j3t}|^2=1$，故 $P_\infty=1$（不是 $\frac{1}{2}$）。",
            tag="作业母题",
        ),
        warn(
            "高频避坑：自变量变换与能量/功率计算 4 大死穴",
            [
                r"<strong>错误把 $x(at-b)$ 先缩再右移 $b$</strong>：忘记提取公因子 $a$，导致平移量错成 $a$ 倍！永远优先用“先时移、后尺度/反转”，并用关键端点回代括号核验。",
                r"<strong>混淆单位阶跃 $u(t)$ 与常数 $1$ 的功率</strong>：常数 $1$ 在 $(-\infty,+\infty)$ 全轴恒为 $1$，故 $P_\infty=1$；但 $u(t)$ 仅占正半轴一半时间，故 $P_\infty=\frac{1}{2}$。",
                r"<strong>漏写复信号的绝对值平方 $|x|^2$</strong>：求 $e^{j\omega_0 t}$ 能量或功率时，若错写成 $\int (e^{j\omega_0 t})^2\mathrm{d}t=\int e^{j2\omega_0 t}\mathrm{d}t$，会荒谬地算出 $0$！正确做法是 $|e^{j\omega_0 t}|^2=e^{j\omega_0 t}e^{-j\omega_0 t}=1$。",
                r"<strong>离散序列反演/缩放丢点误判</strong>：连续信号 $x(2t)$ 只是压缩不丢信息，而离散序列 $x[2n]$ 会永久丢掉所有奇数索引样点；$x[n/2]$ 仅在偶数 $n$ 有定义（通常补零）。",
            ],
        ),
        tip(
            "名师口诀与本章速记闭环",
            [
                r"<strong>口诀</strong>：“<strong>先移后缩不动脑，先缩后移提公因；能量有限功率零，单边阶跃折半算；复指模方恒为一，奇函原点必归零</strong>。”",
                r"<strong>考场一秒自检法</strong>：画完任何自变量变换波形后，随便挑两个特征点（如起点、峰值点），把新横坐标 $t$ 代回原式 $at-b$，只要算出的值和原图一致，本题 100% 满分。",
            ],
        ),
    ),
    section(
        "ss-ch0-s2",
        "1.3 连续与离散复指数信号及周期性对比",
        "高频易错",
        intuition(
            "零基础物理直觉：旋转指针与“车轮倒转效应”",
            [
                r"千万别被复指数 $e^{j\omega_0 t}$ 吓到——由欧拉公式 $e^{j\omega_0 t}=\cos(\omega_0 t)+j\sin(\omega_0 t)$，它就是<strong>复平面单位圆上一根以角速度 $\omega_0$ 逆时针匀速旋转的指针</strong>。你从正上方打一束光照到实轴上，影子就是 $\cos(\omega_0 t)$；打光到虚轴上，影子就是 $\sin(\omega_0 t)$。",
                r"为什么<strong>连续复指数 $e^{j\omega_0 t}$</strong> 永远是周期的，而<strong>离散复指数 $e^{j\omega_0 n}$</strong> 却经常不是周期的？想象指针每秒旋转 $\omega_0=1\,\text{rad}$：如果是连续看它，总会在 $t=2\pi\approx 6.283\,\text{s}$ 时精准回到起点；但如果是离散采样——只在整秒 $n=0,1,2,3,\dots$ 咔嚓拍照片，因为 $2\pi$ 是无理数，指针在整秒时刻<strong>永远不可能精准踩回 $12$ 点钟方向</strong>！所以 $\cos(n)$ 或 $\cos(n/6)$ 虽然看起来像波，在离散世界里却<strong>根本不是周期信号</strong>！",
                r"电影里汽车轮子越转越快时看起来反而“倒转”或“静止”，这就是<strong>离散频率的 $2\pi$ 周期性</strong>：每隔 $1$ 秒拍一次照，轮子每秒转 $0.1$ 圈（$\omega_0=0.2\pi$）和每秒转 $1.1$ 圈（$\omega_0=2.2\pi$）拍出的照片一模一样！而每秒恰好转半圈（$\omega_0=\pi$）时，序列是 $+1,-1,+1,-1,\dots$，每一步都从正顶跳到负底，这已经是离散序列能达到的<strong>最高振荡频率</strong>，再往上加频率反而变慢了。",
            ],
        ),
        principle(
            "核心原理：连续 vs 离散复指数信号本质差异（奥本海姆全书基石）",
            [
                r"<strong>一般复指数信号 $x(t)=Ce^{at}$</strong>：设 $C=|C|e^{j\theta},\;a=r+j\omega_0$，则 $x(t)=|C|e^{rt}\cos(\omega_0 t+\theta)+j|C|e^{rt}\sin(\omega_0 t+\theta)$。实部 $r$ 决定包络：$r\gt 0$ 指数增长振荡，$r\lt 0$ 指数衰减阻尼振荡（非周期！），$r=0$ 等幅纯正弦振荡。",
                r"<strong>离散频率的有效范围只有 $2\pi$</strong>：因为 $e^{j(\omega_0+2k\pi)n}=e^{j\omega_0 n}\cdot e^{j2k\pi n}=e^{j\omega_0 n}$（$k,n\in\mathbb{Z}$），所以离散频率集中在 $[-\pi,\pi]$ 或 $[0,2\pi)$ 上讨论：<strong>$0, \pm 2\pi, \pm 4\pi$ 是最低频（直流）</strong>，<strong>$\pm\pi, \pm 3\pi$ 是最高频</strong>。",
                r"<strong>成谐波复指数信号集</strong>：连续情形 $\{\phi_k(t)=e^{jk\omega_0 t}\}_{k=-\infty}^{\infty}$ 有<strong>无穷多个</strong>互不相同的信号（构成第 3 章 CTFS 的无穷项基）；而离散情形 $\{\phi_k[n]=e^{jk\frac{2\pi}{N}n}\}$ 满足 $\phi_{k+N}[n]=\phi_k[n]$，<strong>仅有 $N$ 个彼此独立的信号</strong>（构成第 3 章 DTFS 的有限 $N$ 项基）！",
            ],
        ),
        table(
            ["对比维度", "连续时间复指数 $e^{j\\omega_0 t}$", "离散时间复指数 $e^{j\\omega_0 n}$"],
            [
                [r"<strong>不同 $\omega_0$ 是否不同</strong>", r"$\omega_0$ 不同，信号必不同", r"频率差 $2k\pi$ 时信号完全相同：$e^{j(\omega_0+2k\pi)n}=e^{j\omega_0 n}$"],
                [r"<strong>周期性充要条件</strong>", r"对<strong>任意实数 $\omega_0$</strong> 恒为周期信号", r"当且仅当 <strong>$\frac{\omega_0}{2\pi}=\frac{m}{N}$ 为有理数</strong>时才周期"],
                [r"<strong>基波周期</strong>", r"$T_0=\frac{2\pi}{|\omega_0|}\;(\omega_0\ne 0)$；$\omega_0=0$ 无定义", r"$N=m\frac{2\pi}{|\omega_0|}$（将 $\frac{|\omega_0|}{2\pi}$ 化为最简分数 $\frac{m}{N}$ 后的分母 $N$）"],
                [r"<strong>频率高低规律</strong>", r"$|\omega_0|$ 越大振荡越快，无上限", r"最低频在 $\omega_0=2k\pi$，<strong>最高频在 $\omega_0=(2k+1)\pi$</strong>"],
                [r"<strong>成谐波集独立个数</strong>", r"$\{e^{jk\omega_0 t}\}$ 有<strong>无穷多个</strong>独立分量", r"$\{e^{jk\frac{2\pi}{N}n}\}$ 仅有 <strong>$N$ 个</strong>独立分量（$\phi_{k+N}[n]=\phi_k[n]$）"],
            ],
        ),
        diagram(
            "离散复指数频率在单位圆上的振荡速率演变（有效区间 2π）",
            r"""
                 Im
                  ^  w0 = pi/2 (每4点转1圈: 1, j, -1, -j)
                  |
   最高频         |          最低频 (直流)
   w0 = ±pi   ----+---->  w0 = 0, ±2pi    Re
   (1,-1,1,-1)    |       (1, 1, 1, 1)
                  |
                  v  w0 = -pi/2 或 3pi/2 (反向旋转，速率同 pi/2)

  速度规律: 0 ---(加快)---> pi ---(反而变慢)---> 2pi (回到静止!)
""",
            "离散频率从 0 增大到 π 时振荡越来越剧烈，从 π 继续增大到 2π 时振荡反而越来越慢。",
        ),
        formula(
            "周期判定公式与和信号周期计算",
            [
                r"<strong>离散周期充要条件</strong>：$$\frac{|\omega_0|}{2\pi} = \frac{m}{N} \in \mathbb{Q} \quad (\gcd(m,N)=1,\;m,N\in\mathbb{Z}^+) \implies \text{基波周期为 } N$$",
                r"<strong>两个周期信号之和的周期性</strong>：设 $x_1(t),x_2(t)$ 基波周期分别为 $T_1,T_2$，则 $x(t)=x_1(t)+x_2(t)$ 周期的充要条件是 $\frac{T_1}{T_2}=\frac{p}{q}\in\mathbb{Q}$（最简分数），此时基波周期 $T_0=qT_1=pT_2=\operatorname{lcm}(T_1,T_2)$；对离散周期序列 $x_1[n]+x_2[n]$（周期 $N_1,N_2$），因周期均为正整数，和信号<strong>必为周期信号</strong>，基波周期为 $\operatorname{lcm}(N_1,N_2)$（注意检查是否存在谐波抵消）。",
            ],
        ),
        derivation(
            "一步步严格证明：离散周期条件与阻尼复指数实部标准型",
            [
                r"<strong>离散复指数周期条件证明</strong>：设 $e^{j\omega_0(n+N)}=e^{j\omega_0 n}$ 对一切整数 $n$ 成立，其中 $N$ 为正整数。两边消去非零因子 $e^{j\omega_0 n}$ 得 $e^{j\omega_0 N}=1$。由复数单位根性质，$e^{j\theta}=1 \iff \theta=2\pi m$（$m$ 为整数），因此 $\omega_0 N=2\pi m \iff \frac{\omega_0}{2\pi}=\frac{m}{N}$。这正是“$\frac{\omega_0}{2\pi}$ 必须是有理数”的由来！而且要求<strong>最小正整数</strong> $N$，就等价于把分数 $\frac{|\omega_0|}{2\pi}$ 约分到分子分母互质 $\gcd(m,N)=1$，此时分母 $N$ 即为基波周期，分子 $m$ 表示信号在 $N$ 个样点内恰好转了 $m$ 整圈。",
                r"<strong>复常数相移与实部化简（作业 1.8 通用法）</strong>：对于 $x(t)=Ce^{(-\alpha+j\omega)t}$，先把复系数 $C$ 化为极坐标 $C=|C|e^{j\phi}$（注意 $j=e^{j\pi/2},\;-j=e^{-j\pi/2},\;-1=e^{j\pi}$），则 $x(t)=|C|e^{-\alpha t}e^{j(\omega t+\phi)}$，直接取实部即得 $|C|e^{-\alpha t}\cos(\omega t+\phi)$，省去繁琐的展开合并且绝不会算错符号。",
            ],
        ),
        example(
            "例题 1：连续与离散信号周期性综合判定（对齐作业 1.9）",
            r"判断下列各信号是否为周期信号；若是周期信号，求出其基波周期：(a) $x_1(t)=je^{j10t}$；(b) $x_2(t)=e^{(-1+j)t}$；(c) $x_3[n]=\cos(n/6)$；(d) $x_4[n]=e^{j\frac{7\pi}{5}n}+3e^{j\frac{3\pi}{5}(n+1/2)}$。",
            r"连续信号先看有无实指数衰减/增长项，再套 $T_0=\frac{2\pi}{|\omega_0|}$；离散信号一律把 $\frac{|\omega_0|}{2\pi}$ 算出来，看是否含消不掉的 $\pi$，能消掉就约分取分母！",
            [
                r"<strong>(a) $x_1(t)=je^{j10t}$</strong>：可写为 $e^{j(10t+\pi/2)}$，实部衰减因子为 $0$，$\omega_0=10$。连续纯虚指数恒周期，基波周期 $T_0=\frac{2\pi}{10}=\frac{\pi}{5}$。",
                r"<strong>(b) $x_2(t)=e^{(-1+j)t}=e^{-t}e^{jt}$</strong>：模长 $|x_2(t)|=e^{-t}$ 随 $t$ 单调严格递减，不可能出现 $x_2(t+T)=x_2(t)$，故为<strong>非周期信号</strong>。",
                r"<strong>(c) $x_3[n]=\cos(n/6)$</strong>：离散角频率 $\omega_0=\frac{1}{6}$，计算 $\frac{\omega_0}{2\pi}=\frac{1}{12\pi}$，因 $\pi$ 是无理数无法消去，故 $\frac{\omega_0}{2\pi}\notin\mathbb{Q}$，该信号为<strong>非周期信号</strong>（超高频考场陷阱！）。",
                r"<strong>(d) $x_4[n]=e^{j\frac{7\pi}{5}n}+3e^{j\frac{3\pi}{5}(n+1/2)}$</strong>：第一项 $\frac{7\pi/5}{2\pi}=\frac{7}{10}$（已最简），基波周期 $N_1=10$；第二项常数相移 $e^{j\frac{3\pi}{10}}$ 不影响周期性，$\frac{3\pi/5}{2\pi}=\frac{3}{10}$（已最简），基波周期 $N_2=10$。两项周期的最小公倍数 $N=\operatorname{lcm}(10,10)=10$，且两项频率差 $\frac{4\pi}{5}\not\equiv 0\pmod{2\pi}$ 不会抵消，故基波周期 $N=10$。",
            ],
            r"举一反三：若问 $\cos(\frac{8\pi}{31}n)$ 的周期，算 $\frac{8\pi/31}{2\pi}=\frac{4}{31}$，互质得分母 $N=31$；若问 $\cos(\frac{6\pi}{15}n)$，先算 $\frac{6\pi/15}{2\pi}=\frac{3}{15}=\frac{1}{5}$，<strong>必须约分</strong>，基波周期是 $5$ 而不是 $15$！",
            tag="作业原题",
        ),
        example(
            "例题 2：将复指数信号实部化为标准阻尼余弦（对齐作业 1.8(d)）",
            r"将复指数信号 $x(t)=je^{(-2+j100)t}$ 的实部表示为 $Ae^{-\alpha t}\cos(\omega t+\phi)$ 的形式，其中 $A,\alpha,\omega,\phi$ 均为实数且满足 $A\gt 0,\; -\pi\lt \phi\le\pi$。",
            r"千万别急着把 $e^{j100t}$ 硬展开乘以 $j$ 再凑诱导公式——直接把前置因子 $j$ 写成 $e^{j\frac{\pi}{2}}$ 并入指数，一步到位！",
            [
                r"将前置复常数改写为极坐标形式：$j = 1\cdot e^{j\frac{\pi}{2}}$。",
                r"合并复指数项：$x(t)=e^{j\frac{\pi}{2}}\cdot e^{-2t}\cdot e^{j100t}=e^{-2t}e^{j\left(100t+\frac{\pi}{2}\right)}$。",
                r"由欧拉公式直接提取实部：$\operatorname{Re}\{x(t)\}=e^{-2t}\cos\left(100t+\frac{\pi}{2}\right)$。",
                r"对照标准型 $Ae^{-\alpha t}\cos(\omega t+\phi)$ 读出参数：$A=1,\;\alpha=2,\;\omega=100,\;\phi=\frac{\pi}{2}$（满足 $A\gt 0$ 且 $-\pi\lt \frac{\pi}{2}\le\pi$）。",
            ],
            r"代值验证：当 $t=0$ 时，原式实部 $\operatorname{Re}\{j\}=0$，标准型 $1\cdot e^0\cos(\frac{\pi}{2})=0$；当 $t=\frac{\pi}{200}$ 时，原式 $j\cdot e^{-\pi/100}\cdot j=-e^{-\pi/100}$，标准型 $e^{-\pi/100}\cos(\pi)=-e^{-\pi/100}$，符号完全吻合。",
            tag="作业原题",
        ),
        warn(
            "高频避坑：周期性判定的 4 个经典扣分点",
            [
                r"<strong>忘记把分数 $\frac{\omega_0}{2\pi}$ 约成最简分数</strong>：如 $\omega_0=\frac{6\pi}{15}$，直接拿分母 $15$ 当基波周期就错了！必须先化简 $\frac{6\pi/15}{2\pi}=\frac{3}{15}=\frac{1}{5}$，基波周期是 $N=5$。",
                r"<strong>误认为离散信号频率 $\omega_0$ 越大震荡越快</strong>：考选择题问“哪个频率点振荡最快”，正确答案永远是 $\pi$（或奇数倍 $\pi$），而 $2\pi$ 反而是不震荡的直流常数 $1$！",
                r"<strong>连续信号之和忽视无理比</strong>：$\cos(2t)+\cos(2\pi t)$ 两项各自周期为 $\pi$ 和 $1$，但周期之比 $\frac{\pi}{1}$ 是无理数，因此<strong>两者之和是非周期信号</strong>！",
                r"<strong>误判常数信号基波周期</strong>：常数 $x(t)=c$ 对任意 $T\gt 0$ 都满足周期定义，因此它是周期信号，但<strong>不存在最小正周期（基波周期无定义）</strong>；离散常数序列 $x[n]=c$ 的基波周期则明确为 $N=1$。",
            ],
        ),
        tip(
            "名师口诀与速记闭环",
            [
                r"<strong>口诀</strong>：“<strong>离散周期除二派，约简有理取分母；零和偶派最慢直，奇派抖动到顶峰；连续求和比周期，有理通分无理废</strong>。”",
                r"<strong>通往第 3 章的伏笔</strong>：记住今天这个“连续无穷谐波 vs 离散仅 $N$ 个谐波”，第 3 章学 CTFS 为什么是无穷级数、DTFS 为什么只有 $N$ 项且绝无 Gibbs 现象时，你会瞬间醍醐灌顶。",
            ],
        ),
    ),
    section(
        "ss-ch0-s3",
        "1.4 单位冲激与单位阶跃信号",
        "核心工具",
        intuition(
            "零基础物理直觉：一锤子“冲激”与一合闸“阶跃”",
            [
                r"把<strong>单位阶跃信号 $u(t)$</strong> 想象成家里电灯的墙壁开关：$t\lt 0$ 时开关断开、电压为 $0$；在 $t=0$ 这一瞬间“啪”地合上闸刀，电压跳到 $1$ 并永远保持。用两个开关一开一关相减 $u(t)-u(t-\tau)$，就能精准切出一个宽度为 $\tau$ 的矩形方波脉冲，这就是工科里最常用的“时域门函数”。",
                r"那<strong>单位冲激信号 $\delta(t)$</strong> 又是什么？想象用极短的铁锤敲一下静止的台球：敲击时间 $\Delta\to 0$，瞬间冲击力 $1/\Delta\to\infty$，但力与时间的乘积——<strong>冲量（面积）严格等于 $1$</strong>！从数学上看，普通函数在单点取值不影响积分，所以 $\delta(t)$ 并不是传统意义上的点态函数，而是<strong>广义函数（分布）</strong>：你不需要纠结 $\delta(0)$ 到底等于多少，你只需要知道<strong>只要把它放进积分号里，它就像探针一样把被积函数在冲激触发时刻的值精准“筛选”出来</strong>！",
                r"相比之下，<strong>离散单位脉冲 $\delta[n]$</strong> 极其友好：它就是 $n=0$ 时为 $1$、其余整数全为 $0$ 的普通数列，没有任何无穷大，求和和差分全都老老实实按四则运算来就行。",
            ],
        ),
        principle(
            "核心关系：冲激与阶跃的微积分/差分互逆与奇异函数体系",
            [
                r"<strong>离散差分与累加关系</strong>：离散冲激是离散阶跃的一次后向差分 $\delta[n]=u[n]-u[n-1]$；离散阶跃是离散冲激的滑动累加 $u[n]=\sum_{k=-\infty}^{n}\delta[k]=\sum_{m=0}^{\infty}\delta[n-m]$。",
                r"<strong>连续微分与积分关系</strong>：在广义函数意义下，单位冲激是单位阶跃的导数 $\delta(t)=\frac{\mathrm{d}u(t)}{\mathrm{d}t}$；单位阶跃是单位冲激的积分 $u(t)=\int_{-\infty}^{t}\delta(\tau)\,\mathrm{d}\tau$。由此推论：<strong>任何在 $t_0$ 处有跳变幅度 $A=f(t_0^+)-f(t_0^-)$ 的分段函数求导，都会在 $t_0$ 处产生一个强度为 $A$ 的冲激 $A\delta(t-t_0)$</strong>！",
                r"<strong>四大核心性质</strong>：① 偶函数 $\delta(-t)=\delta(t)$；② 筛选性 $x(t)\delta(t-t_0)=x(t_0)\delta(t-t_0)$；③ 尺度展缩 $\delta(at)=\frac{1}{|a|}\delta(t)$（复合型 $\delta(at-b)=\frac{1}{|a|}\delta(t-\frac{b}{a})$）；④ 冲激偶（一阶导数）$\delta'(t)$ 满足 $\int_{-\infty}^{\infty} x(t)\delta'(t-t_0)\,\mathrm{d}t=-x'(t_0)$。",
            ],
        ),
        table(
            ["性质维度", "离散时间 $\\delta[n],\\;u[n]$", "连续时间 $\\delta(t),\\;u(t)$"],
            [
                [r"<strong>基本定义</strong>", r"$\delta[0]=1$，其余为 $0$；$u[n]=1\,(n\ge 0)$", r"$\delta(t)=0\,(t\ne 0)$ 且 $\int_{-\infty}^{\infty}\delta(t)\mathrm{d}t=1$"],
                [r"<strong>互逆运算</strong>", r"$\delta[n]=u[n]-u[n-1]$；$u[n]=\sum_{m=0}^{\infty}\delta[n-m]$", r"$\delta(t)=\frac{\mathrm{d}u(t)}{\mathrm{d}t}$；$u(t)=\int_{-\infty}^{t}\delta(\tau)\mathrm{d}\tau$"],
                [r"<strong>乘积筛选</strong>", r"$x[n]\delta[n-n_0]=x[n_0]\delta[n-n_0]$", r"$x(t)\delta(t-t_0)=x(t_0)\delta(t-t_0)$"],
                [r"<strong>求和/积分筛选</strong>", r"$\sum_{n=-\infty}^{\infty}x[n]\delta[n-n_0]=x[n_0]$", r"$\int_{-\infty}^{\infty}x(t)\delta(t-t_0)\mathrm{d}t=x(t_0)$（要求 $x$ 在 $t_0$ 连续）"],
                [r"<strong>尺度变换</strong>", r"$\delta[an]=\delta[n]$（非零整数 $a$，仅看 $an=0$）", r"<strong>$\delta(at)=\frac{1}{|a|}\delta(t)$</strong>（压窄必降面积，须除 $|a|$）"],
            ],
        ),
        diagram(
            "矩形脉冲逼近单位冲激 δ(t) 及利用阶跃构造门函数",
            r"""
   δ_Δ(t) (面积恒为 1)                 门函数 G(t) = u(t+2) - u(t-2)
     ^                                      ^
 1/Δ |  +---+                            1  |     +-----------+
     |  | 1 |  当 Δ -> 0 时                 |     |  幅值 = 1 |
     |  |   |  高 -> ∞, 宽 -> 0             |     |  宽度 = 4 |
   --+--+---+--------> t                ----+-----+-----+-----+----> t
     0  Δ                                  -2     0     2
  广义极限: lim(Δ->0) δ_Δ(t) = δ(t)     导数: G'(t) = δ(t+2) - δ(t-2)
""",
            "记住右图：门函数求导 = 左边正向冲激 − 右边负向冲激；冲激对积分回来就是门函数！",
        ),
        formula(
            "冲激筛选、尺度展缩与冲激偶公式",
            [
                r"<strong>带上下限的筛选积分</strong>：$$\int_{a}^{b} x(t)\delta(t-t_0)\,\mathrm{d}t = \begin{cases} x(t_0), & a \lt t_0 \lt b \\ 0, & t_0 \lt a \text{ 或 } t_0 \gt b \end{cases}$$",
                r"<strong>复合线性尺度展缩</strong>：$$\delta(at-b) = \delta\!\left(a\left(t-\frac{b}{a}\right)\right) = \frac{1}{|a|}\delta\!\left(t-\frac{b}{a}\right) \qquad (a \neq 0)$$",
                r"<strong>冲激偶（$u_1(t)=\delta'(t)$）筛选</strong>：$$\int_{-\infty}^{\infty} x(t)\delta'(t-t_0)\,\mathrm{d}t = -x'(t_0), \qquad x(t)\delta'(t)=x(0)\delta'(t)-x'(0)\delta(t)$$",
            ],
        ),
        derivation(
            "一步步严格推导：为什么 δ(at) 必须除以 |a|（含绝对值）与冲激偶负号来源",
            [
                r"<strong>推导 $\delta(at)=\frac{1}{|a|}\delta(t)$</strong>：利用测试函数 $\phi(t)$ 检验广义函数等价性，计算 $I=\int_{-\infty}^{\infty}\phi(t)\delta(at)\,\mathrm{d}t$。令换元 $\tau=at$，则 $t=\frac{\tau}{a},\;\mathrm{d}t=\frac{\mathrm{d}\tau}{a}$：",
                r"① 当 $a\gt 0$ 时，积分上下限不变，$I=\int_{-\infty}^{\infty}\phi\!\left(\frac{\tau}{a}\right)\delta(\tau)\frac{\mathrm{d}\tau}{a}=\frac{1}{a}\phi(0)$；",
                r"② 当 $a\lt 0$ 时，积分下限变为 $+\infty$、上限变为 $-\infty$，颠倒积分限多出一个负号：$I=\int_{+\infty}^{-\infty}\phi\!\left(\frac{\tau}{a}\right)\delta(\tau)\frac{\mathrm{d}\tau}{a}=-\frac{1}{a}\int_{-\infty}^{\infty}\phi\!\left(\frac{\tau}{a}\right)\delta(\tau)\,\mathrm{d}\tau=\frac{1}{-a}\phi(0)=\frac{1}{|a|}\phi(0)$！合并两种情况即证 $\delta(at)=\frac{1}{|a|}\delta(t)$，同时令 $a=-1$ 立即得偶函数性质 $\delta(-t)=\delta(t)$。",
                r"<strong>推导冲激偶筛选负号</strong>：对 $\int_{-\infty}^{\infty} x(t)\delta'(t-t_0)\,\mathrm{d}t$ 分部积分（设 $x(t)$ 在无穷远处有界或测试函数紧支）：$$\int_{-\infty}^{\infty} x(t)\,\mathrm{d}\delta(t-t_0) = \Big[x(t)\delta(t-t_0)\Big]_{-\infty}^{\infty} - \int_{-\infty}^{\infty} x'(t)\delta(t-t_0)\,\mathrm{d}t = 0 - x'(t_0) = -x'(t_0)$$ 这就是“求导一次取一次负号并作用到被积函数上”的来源！",
            ],
        ),
        example(
            "例题 1：冲激筛选与复合尺度变换速算（对齐第 1 章填空高频母题）",
            r"计算下列三个定积分：(1) $I_1=\int_{-\infty}^{\infty}(t^2+3t+1)\delta(t-2)\,\mathrm{d}t$；(2) $I_2=\int_{-\infty}^{\infty}e^{-t}\delta(2t-4)\,\mathrm{d}t$；(3) $I_3=\int_{0}^{3}\cos(\pi t)\delta(-2t+5)\,\mathrm{d}t$。",
            r"先看冲激的触发时刻 $t_0$（令括号内等于 $0$），再提取 $t$ 前面系数的绝对值倒数 $\frac{1}{|a|}$，最后检查 $t_0$ 是否落在积分区间 $(a,b)$ 内！",
            [
                r"<strong>(1) $I_1$</strong>：触发点 $t_0=2\in(-\infty,\infty)$，系数 $a=1$，直接代入被积函数：$I_1=2^2+3\times 2+1=11$。",
                r"<strong>(2) $I_2$</strong>：将 $\delta(2t-4)=\delta(2(t-2))=\frac{1}{2}\delta(t-2)$（切忌忘记 $\frac{1}{2}$！）。触发点 $t_0=2$，故 $I_2=\frac{1}{2}e^{-2}$。",
                r"<strong>(3) $I_3$</strong>：整理 $\delta(-2t+5)=\delta\!\left(-2\left(t-\frac{5}{2}\right)\right)=\frac{1}{|-2|}\delta\!\left(t-\frac{5}{2}\right)=\frac{1}{2}\delta\!\left(t-\frac{5}{2}\right)$。检查触发点 $t_0=2.5$ 恰好严格落在积分区间 $(0,3)$ 内，故 $I_3=\frac{1}{2}\cos(2.5\pi)=\frac{1}{2}\cos(\frac{\pi}{2})=0$。",
            ],
            r"变式警示：若把 $I_3$ 积分上限改成 $2$，则 $t_0=2.5\notin[0,2]$，积分直接等于 $0$，根本无需代入计算！",
            tag="高频填空",
        ),
        example(
            "例题 2：冲激对积分转门函数并求总能量（对齐作业 1.13 原题）",
            r"考虑连续时间信号 $x(t)=\delta(t+2)-\delta(t-2)$，求积分信号 $y(t)=\int_{-\infty}^{t} x(\tau)\,\mathrm{d}\tau$ 的表达式及其总能量 $E_\infty$。",
            r"利用核心互逆公式 $\int_{-\infty}^{t}\delta(\tau-t_0)\,\mathrm{d}\tau=u(t-t_0)$，把两个冲激的积分化为矩形门函数，再算平方积分。",
            [
                r"逐项应用冲激积分关系：$$y(t)=\int_{-\infty}^{t}\delta(\tau+2)\,\mathrm{d}\tau - \int_{-\infty}^{t}\delta(\tau-2)\,\mathrm{d}\tau = u(t+2) - u(t-2)$$",
                r"写出分段表达式：当 $-2\lt t\lt 2$ 时，$u(t+2)=1,\;u(t-2)=0$，故 $y(t)=1$；当 $t\lt -2$ 或 $t\gt 2$ 时，$y(t)=0$。即 $y(t)$ 是幅值为 $1$、底宽为 $4$ 的矩形脉冲。",
                r"计算总能量：$$E_\infty = \int_{-\infty}^{\infty} |y(t)|^2\,\mathrm{d}t = \int_{-2}^{2} 1^2\,\mathrm{d}t = 4$$",
            ],
            r"反过来考（第 2 章卷积微分巧算必用）：如果给一个宽为 $T$、高为 $A$ 的矩形脉冲 $A[u(t)-u(t-T)]$，求一次导立刻得到 $A\delta(t)-A\delta(t-T)$！",
            tag="作业原题",
        ),
        warn(
            "高频避坑：冲激与阶跃运算 4 大易错陷阱",
            [
                r"<strong>把 $\delta(2t-4)$ 直接当成 $\delta(t-2)$</strong>：漏乘 $\frac{1}{|2|}=\frac{1}{2}$ 是全班最高频失分点！凡是 $\delta(\cdot)$ 里 $t$ 的系数不是 $\pm 1$，必须先提出系数并除以 $|a|$。",
                r"<strong>忽视积分上下限范围</strong>：看到 $\int_0^1 x(t)\delta(t+2)\,\mathrm{d}t$ 顺手代入 $x(-2)$ 就中招了——冲激在 $t=-2$ 处，积分区间 $[0,1]$ 根本没扫到它，结果必为 $0$！",
                r"<strong>混淆乘积筛选与积分筛选的量纲</strong>：$x(t)\delta(t-t_0)=x(t_0)\delta(t-t_0)$ 后面还带着 $\delta(t-t_0)$（仍是一个冲激信号）；只有放进积分号里 $\int x(t)\delta(t-t_0)\mathrm{d}t=x(t_0)$ 才变成一个常数！",
                r"<strong>对含阶跃乘积求导漏写冲激项</strong>：如 $s(t)=(1-e^{-3t})u(t)$ 求导得 $3e^{-3t}u(t)+(1-e^0)\delta(t)=3e^{-3t}u(t)$，此处凑巧系数为 $0$；但若 $s(t)=e^{-3t}u(t)$ 求导，则在 $t=0$ 处有高度 $1$ 的跳变，导数必为 $-3e^{-3t}u(t)+\delta(t)$，漏掉 $+\delta(t)$ 必扣分！",
            ],
        ),
        tip(
            "名师口诀与速记闭环",
            [
                r"<strong>口诀</strong>：“<strong>乘留冲激积留数，展缩先除系数绝；区间不扫值为零，分段求导看跳变；冲激偶筛取负导，离散冲激无展缩</strong>。”",
                r"<strong>工程升维</strong>：把任何信号 $x(t)$ 写成 $\int_{-\infty}^{\infty} x(\tau)\delta(t-\tau)\,\mathrm{d}\tau$ 就是“冲激筛分恒等式”，它是下一章推导出整个卷积积分的唯一出发点。",
            ],
        ),
    ),
    section(
        "ss-ch0-s4",
        "1.5–1.6 系统的互联与六大基本性质",
        "必考大题",
        intuition(
            "零基础物理直觉：用生活黑箱秒懂系统六大性质",
            [
                r"系统就是一个“吃进输入信号 $x$、吐出输出信号 $y$”的黑箱。把小黑箱拼成大系统只有三种基本连法：<strong>级联（串联）</strong>像工厂流水线依次加工；<strong>并联</strong>像两条生产线各自干活再汇总打包；<strong>反馈联结</strong>像空调温控器，把房间实际温度送回输入端与设定温度做差来纠偏。",
                r"如何 10 秒内凭直觉看穿系统的六大性质？① <strong>无记忆</strong>：像纯电阻 $v=Ri$，这一毫秒的电压只看这一毫秒的电流，绝不翻旧账；电容电感、延迟器、累加器都要“记住过去”，全是有记忆。② <strong>可逆</strong>：成品和原料一一对应，看输出就能反推出唯一输入；像 $y=x^2$ 把 $+2$ 和 $-2$ 都变成 $4$，丢失了正负号信息，当然不可逆！",
                r"③ <strong>因果性</strong>：现实物理世界不能未卜先知，今天的输出绝不能依赖明天的输入（$x(t+1)$ 或 $x(2t)$ 在 $t=1$ 时偷看了 $t=2$ 的未来，全是非因果！）。④ <strong>BIBO 稳定性</strong>：有界输入必得有界输出（Bounded-Input Bounded-Output），别给它一个有限大小的推动它就飞到无穷大。⑤ <strong>时不变性</strong>：系统器件不老化、参数不随时间变，今天做实验和明天做实验得到的波形形状完全一样只是推迟一天。⑥ <strong>线性</strong>：严格服从叠加原理——两股信号合着输进去等于分开输进去再相加，输入放大 $a$ 倍输出也放大 $a$ 倍（包括乘以复数 $j$！）。",
            ],
        ),
        principle(
            "核心判定框架：六大系统性质的数学定义与高频反例",
            [
                r"<strong>证明“具备某性质”必须用一般字母严格证明</strong>（对所有输入和所有时刻成立）；而<strong>证明“不具备某性质”只需举出一个具体反例</strong>（如令 $x(t)=u(t)$ 或 $t=1$）即可一锤定音！",
                r"<strong>线性的快速排雷必要条件</strong>：任何线性系统必满足<strong>“零输入 $\implies$ 零输出”</strong>（令 $a=0$ 即得 $T\{0\}=0$）。因此凡是带非零常数偏置的系统（如 $y[n]=2x[n]+3$）一定<strong>非线性</strong>，称为<strong>增量线性系统</strong>（输出变化量与输入变化量成线性）。注意：反过来“零输入得零输出”只是必要非充分条件（如 $y=x^2$ 也满足 $0\to 0$ 但非线性）。",
                r"<strong>时不变性严密验证流程</strong>：严禁只凭眼睛猜！必须按标准两步写出：① 构造移位输入 $x_2(t)=x_1(t-t_0)$，代入系统算子求出真实输出 $y_2(t)=T\{x_2(t)\}$；② 将原输出 $y_1(t)$ 中的全部 $t$ 替换为 $t-t_0$ 得到期望输出 $y_1(t-t_0)$；③ 比较 $y_2(t)\stackrel{?}{=}y_1(t-t_0)$。",
            ],
        ),
        diagram(
            "系统三种基本互联结构示意图",
            r"""
(1) 级联 (串联)          (2) 并联                     (3) 负反馈互联
x -->[S1]-->[S2]--> y        +-->[S1]--+                    +----[S1]----+--> y
                         x --+         +--> (+) --> y   x --(+)          |
                             +-->[S2]--+                     ^ -         |
                                                             +---[S2]<---+
""",
            "提示：一般非线性或时变系统级联不可随意交换次序；仅 LTI 系统在卷积收敛前提下可交换。",
        ),
        table(
            ["系统性质", "严格数学判定标准", "高频考场反例与极易误判陷阱"],
            [
                [r"<strong>无记忆性</strong>", r"任意时刻 $t_0$ 的 $y(t_0)$ 仅与 $x(t_0)$ 有关", r"$y(t)=\cos(3t)x(t)$ <strong>无记忆</strong>（乘时变系数仍只看当前 $x(t)$）；$x(t-1)$、累加器、积分器均有记忆"],
                [r"<strong>可逆性</strong>", r"$x_1\ne x_2 \implies y_1\ne y_2$（存在逆系统 $S^{-1}$）", r"$y=x^2$、$y=\frac{\mathrm{d}x}{\mathrm{d}t}$（丢常数）、$y=0$、$y(t)=x(t)\cos t$（过零点信息丢失）不可逆；累加器可逆（逆为差分器）"],
                [r"<strong>因果性</strong>", r"$y(t_0)$ 仅依赖 $t\le t_0$ 的输入", r"$y(t)=x(2t)$（$t=1$ 用到 $x(2)$）、$y[n]=x[-n]$（$n=-1$ 用到 $x[1]$）、$y(t)=x(t+1)$ 全<strong>非因果</strong>"],
                [r"<strong>BIBO 稳定性</strong>", r"$|x|\le B_x \implies |y|\le B_y$", r"累加器/积分器（输入 $u(t)$ 输出 $tu(t)\to\infty$）、$y(t)=tx(t)$ 不稳定；<strong>陷阱：$y(t)=e^{x(t)}$ 实为稳定</strong>（$|x|\le B\implies |y|\le e^B$）！"],
                [r"<strong>时不变性</strong>", r"$x_2(t)=x_1(t-t_0)\implies y_2(t)=y_1(t-t_0)$", r"$y(t)=\cos(3t)x(t)$、$y[n]=nx[n]$、$y(t)=x(2t)$、$y(t)=x(-t)$ 全<strong>时变</strong>！"],
                [r"<strong>线性</strong>", r"$T\{ax_1+bx_2\}=aT\{x_1\}+bT\{x_2\}$（含复数 $a,b$）", r"$y[n]=2x[n]+3$ 是<strong>增量线性（非线性）</strong>；<strong>大坑：$y(t)=\operatorname{Re}\{x(t)\}$ 不满足复齐次性，非线性！</strong>"],
            ],
        ),
        formula(
            "线性与时不变性的标准书写模板（大题评分踩分式）",
            [
                r"<strong>线性（叠加原理）</strong>：$$\mathcal{T}\{a x_1(t)+b x_2(t)\} = a\mathcal{T}\{x_1(t)\}+b\mathcal{T}\{x_2(t)\}, \qquad \forall\,a,b\in\mathbb{C}$$",
                r"<strong>时不变性验证</strong>：$$\text{令 } x_2(t)=x_1(t-t_0),\quad \text{检验 } y_2(t)=\mathcal{T}\{x_2(t)\} \stackrel{?}{=} y_1(t-t_0)$$",
            ],
        ),
        derivation(
            "一步步反证经典陷阱：为什么 y(t)=x(2t) 时变？为什么 y(t)=Re{x(t)} 非线性？",
            [
                r"<strong>证明 $y(t)=x(2t)$ 时变（也是非因果）</strong>：设原输入 $x_1(t)$ 产生 $y_1(t)=x_1(2t)$。① 先将原输出移位 $t_0$：$y_1(t-t_0)=x_1(2(t-t_0))=x_1(2t-2t_0)$；② 先将输入移位得 $x_2(t)=x_1(t-t_0)$，再送入“把自变量乘 $2$”的系统得 $y_2(t)=x_2(2t)=x_1(2t-t_0)$。对比发现 $x_1(2t-t_0)\neq x_1(2t-2t_0)$（当 $t_0\neq 0$），故<strong>时变</strong>！且当 $t=1$ 时 $y(1)=x(2)$ 用到了未来输入，故<strong>非因果</strong>。",
                r"<strong>证明 $y(t)=\operatorname{Re}\{x(t)\}$ 非线性（课件 P88 原例）</strong>：它确实满足可加性 $\operatorname{Re}\{x_1+x_2\}=\operatorname{Re}\{x_1\}+\operatorname{Re}\{x_2\}$，且对实常数也满足齐次性。但在信号与系统（奥本海姆体系）中，信号允许是复信号（如 $e^{j\omega t}$），齐次性要求对<strong>任意复常数 $a\in\mathbb{C}$</strong> 成立。取 $x(t)=1,\;a=j$：系统输出 $y_1(t)=\operatorname{Re}\{1\}=1$；放大后输入 $x_2(t)=j\cdot 1=j$，输出 $y_2(t)=\operatorname{Re}\{j\}=0\neq j\cdot y_1(t)=j$！复齐次性被打破，故<strong>非线性</strong>。",
            ],
        ),
        example(
            "例题 1：连续时间系统五性质规范证明（对齐作业 1.27(b) 原题）",
            r"判断连续时间系统 $y(t)=\cos(3t)x(t)$ 是否具有以下五项性质，并逐项给出严格证明：(1) 无记忆性；(2) 时不变性；(3) 线性；(4) 因果性；(5) BIBO 稳定性。",
            r"看到输入 $x(t)$ 前面乘了一个显含 $t$ 的函数 $\cos(3t)$，马上警觉：它“不看过去未来”（无记忆、因果），乘法对 $x$ 线性且 $|\cos(3t)|\le 1$ 有界（线性、稳定），但外乘时变因子必打破时不变性！",
            [
                r"<strong>(1) 无记忆</strong>：任意时刻 $t$ 的输出 $y(t)$ 仅取决于同一时刻 $t$ 的输入值 $x(t)$，不依赖过去或未来输入，故系统<strong>无记忆</strong>。",
                r"<strong>(2) 时变</strong>：设 $x_1(t)$ 的输出为 $y_1(t)=\cos(3t)x_1(t)$。则原输出移位得 $y_1(t-t_0)=\cos(3(t-t_0))x_1(t-t_0)$；而移位输入 $x_2(t)=x_1(t-t_0)$ 送入系统得 $y_2(t)=\cos(3t)x_2(t)=\cos(3t)x_1(t-t_0)$。显然当 $3t_0\ne 2k\pi$ 时 $y_2(t)\neq y_1(t-t_0)$，故系统<strong>时变</strong>。",
                r"<strong>(3) 线性</strong>：对任意输入 $x_1(t),x_2(t)$ 与任意复常数 $a,b$，输入 $x_3(t)=ax_1(t)+bx_2(t)$ 的输出为 $y_3(t)=\cos(3t)[ax_1(t)+bx_2(t)]=a\cos(3t)x_1(t)+b\cos(3t)x_2(t)=ay_1(t)+by_2(t)$，满足叠加原理，故系统<strong>线性</strong>。",
                r"<strong>(4) 因果</strong>：任意无记忆系统天然只依赖当前时刻输入，不依赖未来输入，故系统<strong>因果</strong>。",
                r"<strong>(5) BIBO 稳定</strong>：若 $|x(t)|\le B\lt\infty$，则 $|y(t)|=|\cos(3t)||x(t)|\le 1\cdot B=B\lt\infty$，有界输入必产生有界输出，故系统<strong>稳定</strong>。",
            ],
            r"思考拓展：该系统是否<strong>可逆</strong>？不可逆！因为在 $3t=\frac{\pi}{2}+k\pi$ 这些时刻 $\cos(3t)=0$，无论此时输入 $x(t)$ 是 $1$ 还是 $100$，输出都恒为 $0$，无法反推原输入。",
            tag="作业原题",
        ),
        example(
            "例题 2：离散时间系统与增量线性系统辨析（对齐作业 1.28(b) 与高频选择）",
            r"(1) 判断离散系统 $y[n]=x[n-2]-2x[n-8]$ 的五项基本性质；(2) 判断 $y[n]=2x[n]+3$ 与累加器 $y[n]=\sum_{k=-\infty}^{n} x[k]$ 各自的核心性质。",
            r"延迟器线性组合属于典型的常系数 FIR 系统（有记忆但线性、时不变、因果、稳定）；带常数偏置的必是非线性（增量线性）；累加器记住“可逆但不稳定”。",
            [
                r"<strong>(1) $y[n]=x[n-2]-2x[n-8]$</strong>：① <strong>有记忆</strong>：当前输出依赖过去 $n-2$ 与 $n-8$ 时刻的输入；② <strong>时不变</strong>：$x_2[n]=x_1[n-n_0]\implies y_2[n]=x_1[n-n_0-2]-2x_1[n-n_0-8]=y_1[n-n_0]$；③ <strong>线性</strong>：对 $ax_1+bx_2$ 直接拆开显然等于 $ay_1+by_2$；④ <strong>因果</strong>：$n-2\lt n,\;n-8\lt n$ 仅依赖过去输入；⑤ <strong>稳定</strong>：若 $|x[n]|\le B$，则 $|y[n]|\le |x[n-2]|+2|x[n-8]|\le 3B\lt\infty$。",
                r"<strong>(2) $y[n]=2x[n]+3$</strong>：当 $x[n]\equiv 0$ 时 $y[n]=3\ne 0$，违反“零输入得零输出”，故<strong>非线性</strong>；但任意两个输入差 $\Delta x$ 对应输出差 $\Delta y=2\Delta x$ 成线性，称为<strong>增量线性系统</strong>（同时无记忆、可逆、因果、稳定、时不变）。",
                r"<strong>(3) 累加器 $y[n]=\sum_{k=-\infty}^{n} x[k]$</strong>：<strong>线性、时不变、因果、有记忆、可逆</strong>（逆系统是一阶差分器 $x[n]=y[n]-y[n-1]$），但<strong>不稳定</strong>（取有界输入 $x[n]=u[n]$，输出 $y[n]=(n+1)u[n]\to\infty$）。",
            ],
            r"考场常见组合题：“同时满足可逆、因果、时不变的是？”——累加器 $y[n]=\sum_{k=-\infty}^{n}x[k]$ 正是标准答案！",
            tag="作业原题",
        ),
        warn(
            "高频避坑：六大性质最容易翻车的 4 个盲区",
            [
                r"<strong>把 $y(t)=e^{x(t)}$ 错判成不稳定</strong>：看到指数函数就下意识喊“发散不稳定”是大忌！稳定性问的是“只要 $|x(t)|\le B$（输入有界），输出是否也有界？”当 $|x(t)|\le B$ 时，$|e^{x(t)}|=e^{\operatorname{Re}\{x(t)\}}\le e^B$ 依然是个有限常数，因此它<strong>绝对稳定</strong>！（真正不稳定的是 $y(t)=e^t x(t)$，里面带无界因子 $e^t$。）",
                r"<strong>把“显含 $t$ 的系数”错判成有记忆</strong>：$y(t)=tx(t)$ 或 $y(t)=\cos(3t)x(t)$ 确实是<strong>时变</strong>的，但它们在时刻 $t$ 只用到了同一时刻的 $x(t)$，因此是<strong>无记忆</strong>且<strong>因果</strong>的！不要把“时变”和“有记忆”混为一谈。",
                r"<strong>判断 $y[n]=x[-n]$ 的因果性时只看正 $n$</strong>：当 $n=2$ 时 $y[2]=x[-2]$ 看似只用了过去，但别忘了 $n$ 可以取负数！取 $n=-2$ 时 $y[-2]=x[2]$ 用到了未来输入，所以它<strong>非因果</strong>！",
                r"<strong>把 $y(t)=x^2(t)$ 错当成偶函数对称而误以为线性或可逆</strong>：平方系统既非线性也不可逆（$+x$ 与 $-x$ 输出相同）。",
            ],
        ),
        tip(
            "名师口诀与速记闭环",
            [
                r"<strong>口诀</strong>：“<strong>无记忆必因果，反过不一定；显 $t$ 尺缩反转全时变，零入非零非线性；复数齐次莫忘 $j$，$e^{x(t)}$ 居然很稳定</strong>。”",
                r"<strong>章节承接</strong>：六大性质里最重要的两个主角是<strong>线性</strong>与<strong>时不变性</strong>——当一个系统同时拥有这两大超能力（LTI 系统），整个第 2 章的卷积魔法和第 3–9 章的频域/复频域大杀器就全面解锁了！",
            ],
        ),
    ),
]

CH1_SECTIONS = [
    section(
        "ss-ch1-s1",
        "2.1–2.2 卷积和、卷积积分与图解法四步",
        "必考计算",
        intuition(
            "零基础物理直觉：用“山谷回声”彻底听懂卷积",
            [
                r"几乎每个工科生第一次看到卷积公式 $\int_{-\infty}^{\infty} x(\tau)h(t-\tau)\,\mathrm{d}\tau$ 都会发懵：“为什么要把 $h$ 反转再平移再相乘积分？”其实物理画面简单到令人发笑：把 LTI 系统想象成一座<strong>山谷</strong>，你对着山谷拍一次极短的巴掌 $\delta(t)$，山谷传回来的一连串衰减回声曲线就是<strong>单位冲激响应 $h(t)$</strong>。",
                r"现在你对着山谷大喊一句话 $x(t)$。把这句话切成无数个极窄的瞬间巴掌：在过去某个时刻 $\tau$，你的嗓门大小是 $x(\tau)$，这一瞬间发出的巴掌经过了 $t-\tau$ 秒的延迟传到现在 $t$ 时刻，在你的耳朵里留下的回声强度恰好是 $x(\tau)\cdot h(t-\tau)$（缩放由<strong>线性</strong>保证，延迟 $t-\tau$ 形状不变由<strong>时不变性</strong>保证）！把从古至今所有时刻 $\tau$ 发出的巴掌回声叠加在一起，就是你此刻听到的总声音 $y(t)=\int_{-\infty}^{\infty} x(\tau)h(t-\tau)\,\mathrm{d}\tau$！",
                r"为什么几何上要把 $h(\tau)$ <strong>反转</strong>？因为越早发出的巴掌（$\tau$ 越小），现在已经过去了越长时间（$t-\tau$ 越大），对应 $h$ 的<strong>尾巴</strong>；刚发出的巴掌（$\tau$ 接近 $t$），对应 $h$ 的<strong>头部</strong>！把 $h$ 调转车头倒着扫过 $x(\tau)$，正好让“新声音配回声头、老声音配回声尾”。",
            ],
        ),
        principle(
            "核心框架：图解法四步标准流程与卷积提速性质",
            [
                r"<strong>图解法标准四步（反转 $\to$ 平移 $\to$ 相乘 $\to$ 求和/积分）</strong>：",
                r"① <strong>换元固定</strong>：将自变量改为哑变量 $\tau$（或 $k$），利用交换律 $x*h=h*x$，永远把<strong>波形更复杂的那一个固定不动</strong>，去反转更简单的那个！",
                r"② <strong>反转平移</strong>：把待滑动信号沿纵轴翻折得 $h(-\tau)$，再向右平移 $t$ 得 $h(t-\tau)$。牢记：在 $\tau$ 轴上，<strong>参变量 $t$ 增大，波形 $h(t-\tau)$ 永远向右滑动</strong>（$t-\tau=0 \implies \tau=t$）！",
                r"③ <strong>找临界分段</strong>：想象 $h(t-\tau)$ 从 $\tau=-\infty$ 一路向右滑到 $+\infty$，每当两个波形支撑区间的左/右边界发生相遇或分离，就产生一个临界 $t$ 值，从而把整个 $t$ 轴划分为若干段（经典双矩形卷积通常分 5 段：未碰、进入、全含、离开、脱开）。",
                r"④ <strong>分段积分与边界自检</strong>：在每一段写出确切的重叠区间上下限并积分/求和；对一般有限高度连续信号，卷积结果在所有分段衔接点处<strong>必须连续</strong>（左右极限相等），这能帮你瞬间揪出算错的段！",
            ],
        ),
        table(
            ["卷积运算性质", "数学表达式", "考场实战提速用途"],
            [
                [r"<strong>交换律</strong>", r"$x(t)*h(t)=h(t)*x(t)$", r"永远反转简单波形（如矩形、阶跃），固定复杂波形"],
                [r"<strong>结合律与分配律</strong>", r"$(x*h_1)*h_2=x*(h_1*h_2)$；$x*(h_1+h_2)=x*h_1+x*h_2$", r"把分段输入拆成多个移位阶跃/脉冲之和分别卷"],
                [r"<strong>冲激恒等与时移</strong>", r"$x(t)*\delta(t-t_0)=x(t-t_0)$；$x(t-t_1)*h(t-t_2)=y(t-t_1-t_2)$", r"遇到延迟脉冲先去掉时移算完再整体平移 $t_1+t_2$"],
                [r"<strong>微分与积分性质</strong>", r"$y'(t)=x'(t)*h(t)=x(t)*h'(t)$；$x(t)*u(t)=\int_{-\infty}^{t}x(\tau)\mathrm{d}\tau$", r"<strong>神技</strong>：对矩形/折线求导变冲激，一步出 $y'(t)$ 再积分得 $y(t)$"],
                [r"<strong>支撑区间宽度的和</strong>", r"若 $x\in[a,b],\;h\in[c,d]$，则 $y=x*h\in[a+c,\;b+d]$", r"3 秒确定非零范围起点与终点，防漏分段！"],
            ],
        ),
        diagram(
            "图解法核心机制：h(t-τ) 随 t 增大在 τ 轴向右滑动（双矩形卷积 5 段示意）",
            r"""
  固定 x(τ): [0, T1]                滑动 h(t-τ): [t-T2, t]  (假设 T2 > T1)
      +-----+                       +---------+
  ----+-----+-------------> τ   ----+---------+------> τ
      0     T1                    t-T2        t

  随着 t 从 -∞ 向 +∞ 滑动的 5 个关键阶段：
  (1) t < 0           : 未相遇，重叠为空            => y(t) = 0
  (2) 0 <= t < T1     : 右端进入，重叠 [0, t]        => 面积上升
  (3) T1 <= t < T2    : 完全覆盖，重叠 [0, T1]       => 顶部平顶（梯形）
  (4) T2 <= t < T1+T2 : 左端滑出，重叠 [t-T2, T1]    => 面积下降
  (5) t >= T1+T2      : 完全分离，重叠为空           => y(t) = 0
""",
            "特别注意：矩形卷积宽度 [0, T1] * [0, T2] 的非零区间严格是 [0+0, T1+T2] = [0, T1+T2]！",
        ),
        formula(
            "卷积和与卷积积分核心定义式",
            [
                r"<strong>离散卷积和</strong>：$$y[n] = x[n]*h[n] = \sum_{k=-\infty}^{\infty} x[k]\,h[n-k] = \sum_{k=-\infty}^{\infty} h[k]\,x[n-k]$$",
                r"<strong>连续卷积积分</strong>：$$y(t) = x(t)*h(t) = \int_{-\infty}^{\infty} x(\tau)\,h(t-\tau)\,\mathrm{d}\tau = \int_{-\infty}^{\infty} h(\tau)\,x(t-\tau)\,\mathrm{d}\tau$$",
                r"<strong>阶跃响应巧算公式</strong>：若 $s(t)=u(t)*h(t)=\int_{-\infty}^{t}h(\tau)\,\mathrm{d}\tau$，则对任意阶跃组合 $x(t)=\sum c_i u(t-t_i)$，立刻有 $y(t)=\sum c_i s(t-t_i)$。",
            ],
        ),
        derivation(
            "一步步严格推导：从 LTI 定义推出卷积和，以及卷积微分性质证明",
            [
                r"<strong>推导离散卷积和</strong>：利用离散冲激的筛分性，任意序列可分解为移位加权脉冲之和：$x[n]=\sum_{k=-\infty}^{\infty} x[k]\delta[n-k]$。将其送入系统 $\mathcal{T}$：",
                r"第一步用<strong>线性</strong>（把求与和常数权 $x[k]$ 提到算子外）：$y[n]=\mathcal{T}\!\left\{\sum_{k=-\infty}^{\infty} x[k]\delta[n-k]\right\}=\sum_{k=-\infty}^{\infty} x[k]\mathcal{T}\{\delta[n-k]\}$；",
                r"第二步用<strong>时不变性</strong>：记单位脉冲 $\delta[n]$ 的响应为 $h[n]=\mathcal{T}\{\delta[n]\}$，则移位脉冲 $\delta[n-k]$ 的响应必为 $h[n-k]$。代入即得 $y[n]=\sum_{k=-\infty}^{\infty} x[k]h[n-k]$！（连续卷积将求和换为积分、脉冲换为冲激，逻辑 100% 同构。）",
                r"<strong>推导卷积微分性质</strong>：由 $x(t)*\delta'(t)=\int x(\tau)\delta'(t-\tau)\mathrm{d}\tau=\frac{\mathrm{d}}{\mathrm{d}t}\int x(\tau)\delta(t-\tau)\mathrm{d}\tau=x'(t)$，再利用结合律：$$y'(t)=y(t)*\delta'(t)=[x(t)*h(t)]*\delta'(t)=[x(t)*\delta'(t)]*h(t)=x'(t)*h(t)=x(t)*h'(t)$$ 只要对两个信号中<strong>任意一个</strong>求导，就能把普通矩形瞬间变成冲激对，直接用筛选性出答案！",
            ],
        ),
        example(
            "例题 1：离散有限长卷积和图解五段计算（对齐第 2 章课件例 2.4）",
            r"已知离散信号 $x[n]=\begin{cases}1, & 0\le n\le 4 \\ 0, & \text{其他}\end{cases}$，$h[n]=\begin{cases}\alpha^n, & 0\le n\le 6 \\ 0, & \text{其他}\end{cases}$（其中 $\alpha\gt 1$）。用图解法求卷积和 $y[n]=x[n]*h[n]$。",
            r"两信号支撑区间分别是 $[0,4]$（宽 5 点）和 $[0,6]$（宽 7 点），故 $y[n]$ 支撑区间必为 $[0, 10]$！反转 $h[k]$ 得 $h[n-k]=\alpha^{n-k}$，其非零区间为 $0\le n-k\le 6 \iff n-6\le k\le n$。令此窗口滑过 $[0,4]$ 划出 5 段，用等比求和公式计算。",
            [
                r"<strong>写出重叠区间交集</strong>：需同时满足 $0\le k\le 4$ 与 $n-6\le k\le n$，即 $k\in[\max(0, n-6),\;\min(4, n)]$。等比级数通式为 $\sum_{k=L}^{U}\alpha^{n-k}=\alpha^{n-U}\frac{\alpha^{U-L+1}-1}{\alpha-1}$（或直接写 $\alpha^n\sum_{k=L}^{U}\alpha^{-k}$）。",
                r"<strong>第 1 段（$n\lt 0$）</strong>：右端 $n\lt 0$，无重叠，$y[n]=0$。",
                r"<strong>第 2 段（$0\le n\le 4$）</strong>：重叠区间 $0\le k\le n$，$$y[n]=\sum_{k=0}^{n}\alpha^{n-k}=\sum_{m=0}^{n}\alpha^m=\frac{1-\alpha^{n+1}}{1-\alpha}=\frac{\alpha^{n+1}-1}{\alpha-1}$$",
                r"<strong>第 3 段（$4\lt n\le 6$，即 $n=5,6$）</strong>：窗口完全覆盖 $[0,4]$，重叠区间 $0\le k\le 4$，$$y[n]=\sum_{k=0}^{4}\alpha^{n-k}=\alpha^{n-4}\frac{\alpha^5-1}{\alpha-1}$$",
                r"<strong>第 4 段（$6\lt n\le 10$）</strong>：左端滑入 $[0,4]$，重叠区间 $n-6\le k\le 4$，$$y[n]=\sum_{k=n-6}^{4}\alpha^{n-k}=\alpha^{n-4}+\alpha^{n-3}+\cdots+\alpha^6=\frac{\alpha^{7}-\alpha^{n-4}}{\alpha-1}$$",
                r"<strong>第 5 段（$n\gt 10$）</strong>：左端 $n-6\gt 4$，完全脱开，$y[n]=0$。",
            ],
            r"代入边界点验算：$n=0$ 时 $y[0]=1$；$n=4$ 时第 2 段得 $\frac{\alpha^5-1}{\alpha-1}$，代入第 3 段公式在 $n=4$ 也得 $\alpha^0\frac{\alpha^5-1}{\alpha-1}$；$n=6$ 时第 3 段得 $\alpha^2\frac{\alpha^5-1}{\alpha-1}=\frac{\alpha^7-\alpha^2}{\alpha-1}$，与第 4 段 $n=6$ 严丝合缝！",
            tag="课件原例",
        ),
        example(
            "例题 2：微分巧算法 & 阶跃响应法秒解连续卷积（对齐课件例 2.7 与作业 2.22(b)）",
            r"(1) 已知 $x(t)=u(t)-u(t-T)$，$h(t)=t[u(t)-u(t-2T)]$，用<strong>微分性质</strong>求 $y(t)=x(t)*h(t)$；(2) 已知 $x(t)=u(t)-2u(t-2)+u(t-5)$，$h(t)=e^{2t}u(1-t)$，用<strong>阶跃响应法</strong>求 $y(t)$。",
            r"第一题对矩形 $x(t)$ 求导变成两个冲激，一秒出 $y'(t)$ 再积分；第二题输入全由移位阶跃线性组合而成，先算一个 $s(t)=u(t)*h(t)$ 再叠加即可，直接避开三段麻烦的图解！",
            [
                r"<strong>(1) 微分巧算 $x(t)*h(t)$</strong>：对矩形脉冲求导得 $x'(t)=\delta(t)-\delta(t-T)$。由卷积微分性质：$$y'(t)=x'(t)*h(t)=[\delta(t)-\delta(t-T)]*h(t)=h(t)-h(t-T)$$ 写出分段 $y'(t)$（支撑在 $[0,3T]$）：$0\lt t\lt T$ 时 $y'(t)=t$；$T\lt t\lt 2T$ 时 $y'(t)=t-(t-T)=T$；$2T\lt t\lt 3T$ 时 $y'(t)=-(t-T)=T-t$。",
                r"<strong>从 $-\infty$ 积分还原 $y(t)$（注意衔接常数）</strong>：$t\lt 0$ 时 $y(t)=0$；$0\le t\le T$ 时 $y(t)=\int_0^t \tau\mathrm{d}\tau=\frac{1}{2}t^2$；$T\le t\le 2T$ 时 $y(t)=\frac{1}{2}T^2+\int_T^t T\mathrm{d}\tau=Tt-\frac{1}{2}T^2$；$2T\le t\le 3T$ 时 $y(t)=\frac{3}{2}T^2+\int_{2T}^t(T-\tau)\mathrm{d}\tau=-\frac{1}{2}t^2+Tt+\frac{3}{2}T^2$；$t\gt 3T$ 时 $y(t)=0$（检验 $t=3T$：$-\frac{9}{2}+3+\frac{3}{2}=0$，完美闭合！）。",
                r"<strong>(2) 作业 2.22(b) 阶跃响应法</strong>：先求 $s(t)=u(t)*h(t)=\int_{-\infty}^{t}e^{2\tau}u(1-\tau)\,\mathrm{d}\tau$。注意 $u(1-\tau)$ 仅在 $\tau\le 1$ 非零！故分两段：当 $t\le 1$ 时，$s(t)=\int_{-\infty}^{t}e^{2\tau}\mathrm{d}\tau=\frac{1}{2}e^{2t}$；当 $t\gt 1$ 时，$s(t)=\int_{-\infty}^{1}e^{2\tau}\mathrm{d}\tau=\frac{1}{2}e^2$。",
                r"利用线性与时不变性直接拼出最终答案：$y(t)=s(t)-2s(t-2)+s(t-5)$。其中 $s(t)$ 拐点在 $1$，$s(t-2)$ 拐点在 $3$，$s(t-5)$ 拐点在 $6$，按 $(-\infty,1],(1,3],(3,6],(6,+\infty)$ 四段合并常数项即可（例如 $t\gt 6$ 时 $y(t)=\frac{1}{2}e^2-e^2+\frac{1}{2}e^2=0$！）。",
            ],
            r"太爽了！对比死磕图解算 4 段积分，阶跃响应法只算了 1 次最简单的指数积分，不仅快 5 倍，还绝不会写错上下限。",
            tag="双料母题",
        ),
        warn(
            "高频避坑：卷积计算 4 大常见翻车现场",
            [
                r"<strong>平移方向搞反</strong>：把 $h(t-\tau)$ 当成 $t$ 增大向左移！牢记：$h(t-\tau)=h(-(\tau-t))$，对称中心在 $\tau=t$，所以 $t$ 增大波形永远在 $\tau$ 轴上<strong>向右滑动</strong>。",
                r"<strong>$u(1-\tau)$ 支撑区间看反</strong>：看到 $e^{2t}u(1-t)$ 就当成因果右边信号是大错特错！$1-\tau\ge 0 \iff \tau\le 1$，这是一个向 $-\infty$ 延伸的<strong>左边反因果信号</strong>。",
                r"<strong>忘记验证分段连续性</strong>：两个无冲激的连续信号卷积，结果必然处处连续（哪怕原信号是断崖式矩形脉冲，卷完也是连续的折线！）。如果算完发现 $y(T^-)\ne y(T^+)$，说明积分上下限或常数项一定有错！",
                r"<strong>离散卷积漏算端点</strong>：离散求和 $\sum_{k=0}^{n} 1$ 共有 $n+1$ 项（不是 $n$ 项），一定要数清项数 $U-L+1$。",
            ],
        ),
        tip(
            "名师口诀与速记闭环",
            [
                r"<strong>口诀</strong>：“<strong>反平乘积四步走，固定复杂动简单；区宽相加定首尾，衔接连续验对错；矩形求导变冲激，多阶跃先算 $s(t)$</strong>。”",
                r"<strong>自查武器</strong>：做完任何分段连续卷积，务必把每个分界点分别代入相邻两段表达式，必须相等，且最终 $t\to\pm\infty$ 时有限宽信号卷积必归零。",
            ],
        ),
    ),
    section(
        "ss-ch1-s2",
        "2.3 用单位冲激响应表征 LTI 系统性质",
        "核心必背",
        intuition(
            "零基础物理直觉：一张 h(t) 体检报告，看穿 LTI 系统全部基因",
            [
                r"普通系统要判断因果、稳定、无记忆、可逆，你得对千奇百怪的输入输出方程逐一论证；但只要系统是 LTI 的，它的全部性格都浓缩在了<strong>单位冲激响应 $h(t)$（或 $h[n]$）</strong>这一张曲线里——它就像系统的 DNA 体检报告！",
                r"用“敲钟”直觉一秒记住最核心的两条体检指标：① <strong>因果性</strong>：你在 $t=0$ 才抡锤敲钟（输入 $\delta(t)$），钟绝不能在 $t\lt 0$ 还没敲的时候就提前响起来！因此因果充要条件就是 <strong>$t\lt 0$ 时 $h(t)\equiv 0$</strong>。② <strong>BIBO 稳定性</strong>：敲一下钟后，如果钟声的能量/幅值面积无限大（比如越响越炸，或者像无阻尼秋千一样永远等幅摆动不停），那么只要你按恰当节奏持续推它（有界输入），摆幅就会共振炸飞到无穷大！所以稳定充要条件就是 <strong>$h(t)$ 绝对可积（$\int_{-\infty}^{\infty}|h(t)|\mathrm{d}t\lt\infty$）</strong>，离散则是绝对可和。",
            ],
        ),
        principle(
            "核心定理：LTI 系统互联规则与五大性质的 h(t)/h[n] 充要判定",
            [
                r"<strong>互联等效冲激响应</strong>：两个 LTI 子系统 $h_1,h_2$ <strong>并联</strong>时等效冲激响应为 $h=h_1+h_2$；<strong>级联</strong>时等效冲激响应为 $h=h_1*h_2$。",
                r"<strong>级联交换律的两大前提（判断题必杀！）</strong>：只有当① 两个子系统均为 LTI，且② <strong>涉及的所有卷积运算均收敛</strong>时，才有 $h_1*h_2=h_2*h_1$（级联次序可任意调换）。只要有一个卷积不收敛，交换次序可能得到完全不同的输出！",
                r"<strong>单位阶跃响应 $s(t)$ 与冲激响应 $h(t)$ 互求</strong>：由 $s(t)=h(t)*u(t)=\int_{-\infty}^{t}h(\tau)\,\mathrm{d}\tau$，两边求导即得 $h(t)=\frac{\mathrm{d}s(t)}{\mathrm{d}t}$；离散同理，$s[n]=\sum_{k=-\infty}^{n}h[k]$ 且 $h[n]=s[n]-s[n-1]$。",
            ],
        ),
        table(
            ["系统性质 / 互联", "连续时间 LTI ($h(t)$)", "离散时间 LTI ($h[n]$)", "典型考场判定要点"],
            [
                [r"<strong>并联 / 级联</strong>", r"$h_1+h_2$ / $h_1*h_2$", r"$h_1+h_2$ / $h_1*h_2$", r"级联可交换需满足卷积收敛前提"],
                [r"<strong>无记忆性</strong>", r"$h(t)=k\delta(t)$", r"$h[n]=k\delta[n]$", r"$k=1$ 为恒等系统；凡 $t\ne 0$ 非零即有记忆"],
                [r"<strong>可逆性</strong>", r"存在 $h_1$ 使 $h*h_1=\delta(t)$", r"存在 $h_1$ 使 $h*h_1=\delta[n]$", r"如 $h(t)=u(t)$ 的逆为 $\delta'(t)$；纯延迟 $\delta(t-t_0)$ 的逆为 $\delta(t+t_0)$"],
                [r"<strong>因果性（充要）</strong>", r"$h(t)=0,\quad t\lt 0$", r"$h[n]=0,\quad n\lt 0$", r"纯看 $t\lt 0$（负半轴）是否恒为零！"],
                [r"<strong>BIBO 稳定（充要）</strong>", r"$\int_{-\infty}^{\infty}|h(t)|\,\mathrm{d}t\lt\infty$", r"$\sum_{n=-\infty}^{\infty}|h[n]|\lt\infty$", r"必须从 $-\infty$ 积到 $+\infty$，且别漏绝对值！"],
                [r"<strong>阶跃响应 $s$</strong>", r"$s(t)=\int_{-\infty}^{t}h(\tau)\mathrm{d}\tau,\;h(t)=s'(t)$", r"$s[n]=\sum_{k=-\infty}^{n}h[k],\;h[n]=s[n]-s[n-1]$", r"若 $s(t)$ 在 $t=0$ 有跳变，$h(t)$ 必含 $\delta(t)$"],
            ],
        ),
        diagram(
            "级联交换律失效的经典反例（第 2 章课件 P32 必考判断题）",
            r"""
  子系统 1 (差分器): h1[n] = δ[n] - δ[n-1]
  子系统 2 (累加器): h2[n] = u[n]
  输入常数序列:      x[n] = 1 (对一切整数 n)

  【顺序 A: 先差分，再累加】
    x[n] = 1 --[h1 差分]--> w[n] = 1 - 1 = 0 --[h2 累加]--> yA[n] = 0

  【顺序 B: 先累加，再差分】
    x[n] = 1 --[h2 累加]--> v[n] = sum_{k=-∞}^n 1 = +∞ (发散! 卷积不收敛!)
""",
            "结论：h1*h2 = δ[n]，但输入 x[n]=1 时 (x*h2) 发散，故不能盲目宣称任意两 LTI 级联永远可交换！",
        ),
        formula(
            "LTI 稳定性充要证明与阶跃响应公式",
            [
                r"<strong>BIBO 稳定充要条件</strong>：$$\text{连续：}\int_{-\infty}^{\infty}|h(\tau)|\,\mathrm{d}\tau \lt \infty; \qquad \text{离散：}\sum_{k=-\infty}^{\infty}|h[k]| \lt \infty$$",
                r"<strong>理想系统与因果性警示</strong>：理想低通 $h(t)=\frac{\omega_c}{\pi}\operatorname{Sa}(\omega_c t)$ 既<strong>非因果</strong>（$t\lt 0$ 非零）又<strong>不稳定</strong>（$|\frac{\sin t}{t}|$ 在全轴发散，不可绝对积分！）。",
            ],
        ),
        derivation(
            "一步步严格证明：BIBO 稳定充要条件（含必要性巧妙构造！）",
            [
                r"<strong>充分性证明</strong>：假设 $\int_{-\infty}^{\infty}|h(\tau)|\,\mathrm{d}\tau=M\lt\infty$。对任意有界输入 $|x(t)|\le B_x$，由卷积与绝对值不等式：$$|y(t)|=\left|\int_{-\infty}^{\infty} h(\tau)x(t-\tau)\,\mathrm{d}\tau\right| \le \int_{-\infty}^{\infty}|h(\tau)||x(t-\tau)|\,\mathrm{d}\tau \le B_x \int_{-\infty}^{\infty}|h(\tau)|\,\mathrm{d}\tau = B_x M \lt \infty$$ 故输出有界，系统 BIBO 稳定。",
                r"<strong>必要性证明（反证构造法，MIT 6.003 精华！）</strong>：假设 $\int_{-\infty}^{\infty}|h(\tau)|\,\mathrm{d}\tau=\infty$，我们只需构造一个有界输入让输出在 $t=0$ 处爆掉。令输入 $x(t)=\begin{cases}\frac{h^*(-t)}{|h(-t)|}, & h(-t)\ne 0 \\ 0, & h(-t)=0\end{cases}$（实系统即 $x(t)=\operatorname{sgn}(h(-t))$）。显然 $|x(t)|\le 1$ 严格有界！但计算 $t=0$ 时刻输出：$$y(0)=\int_{-\infty}^{\infty} h(\tau)x(-\tau)\,\mathrm{d}\tau = \int_{-\infty}^{\infty} h(\tau)\frac{h^*(\tau)}{|h(\tau)|}\,\mathrm{d}\tau = \int_{-\infty}^{\infty}|h(\tau)|\,\mathrm{d}\tau = \infty$$ 这说明存在有界输入产生了无界输出，与 BIBO 稳定矛盾！因此绝对可积是<strong>充要条件</strong>。",
            ],
        ),
        example(
            "例题 1：由 h(t) 严格判断因果性与稳定性（对齐作业 2.29(b)(f)）",
            r"已知两个连续时间 LTI 系统的单位冲激响应如下，判断它们是否因果、是否稳定，并给出严格证明：(b) $h_1(t)=e^{-6t}u(3-t)$；(f) $h_2(t)=te^{-t}u(t)$。",
            r"别被 $e^{-6t}$ 骗了！看清楚阶跃 $u(3-t)$ 的非零区间是 $t\le 3$，涵盖了整个负半轴 $(-\infty, 0)$！而 $te^{-t}u(t)$ 虽含增长因子 $t$，但指数衰减远远压倒多项式增长，用分部积分算精确面积。",
            [
                r"<strong>(b) $h_1(t)=e^{-6t}u(3-t)$</strong>：① <strong>非因果</strong>：由 $3-t\ge 0\iff t\le 3$，对一切 $t\lt 0$ 均有 $h_1(t)=e^{-6t}\ne 0$，违反 $t\lt 0$ 恒零条件；② <strong>不稳定</strong>：$$\int_{-\infty}^{\infty}|h_1(t)|\,\mathrm{d}t=\int_{-\infty}^{3} e^{-6t}\,\mathrm{d}t=\left[-\frac{1}{6}e^{-6t}\right]_{-\infty}^{3}=-\frac{1}{6}e^{-18}+\infty=\infty$$ 当 $t\to-\infty$ 时 $e^{-6t}\to +\infty$ 发散，故<strong>不稳定</strong>。",
                r"<strong>(f) $h_2(t)=te^{-t}u(t)$</strong>：① <strong>因果</strong>：因子 $u(t)$ 保证一切 $t\lt 0$ 时 $h_2(t)=0$；② <strong>稳定</strong>：因 $t\ge 0$ 时 $te^{-t}\ge 0$，绝对值可去，用分部积分：$$\int_{-\infty}^{\infty}|h_2(t)|\,\mathrm{d}t=\int_{0}^{\infty}te^{-t}\,\mathrm{d}t=\Big[-te^{-t}\Big]_{0}^{\infty}+\int_{0}^{\infty}e^{-t}\,\mathrm{d}t=0+1=1\lt\infty$$ 绝对可积，故<strong>因果且稳定</strong>。",
            ],
            r"易错对照：若将 (b) 改为 $h(t)=e^{6t}u(3-t)$，则虽依然<strong>非因果</strong>（$t\lt 0$ 非零），但 $\int_{-\infty}^{3} e^{6t}\mathrm{d}t=\frac{1}{6}e^{18}\lt\infty$，反而是<strong>稳定</strong>的！一切以实际积分收敛性为准。",
            tag="作业原题",
        ),
        example(
            "例题 2：由输入输出积分关系反求 h(t)、判性质与算脉冲响应（对齐作业 2.40）",
            r"某连续时间 LTI 系统的输入输出关系为 $y(t)=\int_{-\infty}^{t} e^{-(t-\tau)}x(\tau-2)\,\mathrm{d}\tau$。(1) 求单位冲激响应 $h(t)$；(2) 判断是否因果、是否稳定；(3) 求对矩形输入 $x(t)=u(t)-u(t-1)$ 的输出 $y(t)$。",
            r"求 $h(t)$ 最保险的万能动作就是直接把输入换成 $x(\cdot)=\delta(\cdot)$，然后小心检查冲激点是否在积分上限 $t$ 之内！",
            [
                r"<strong>(1) 求 $h(t)$</strong>：令 $x(t)=\delta(t)$，则 $x(\tau-2)=\delta(\tau-2)$，代入关系式：$$h(t)=\int_{-\infty}^{t} e^{-(t-\tau)}\delta(\tau-2)\,\mathrm{d}\tau$$ 冲激点位于 $\tau=2$：仅当积分上限 $t\ge 2$ 时才扫过该冲激，筛选出 $e^{-(t-2)}$；当 $t\lt 2$ 时积分为 $0$。因此 $$h(t)=e^{-(t-2)}u(t-2)$$",
                r"<strong>(2) 判因果与稳定</strong>：① 对一切 $t\lt 0$ 必有 $t\lt 2$，故 $h(t)=0$，系统<strong>因果</strong>（事实上还纯延时了 2 秒）；② $\int_{-\infty}^{\infty}|h(t)|\,\mathrm{d}t=\int_{2}^{\infty}e^{-(t-2)}\,\mathrm{d}t=\int_{0}^{\infty}e^{-v}\,\mathrm{d}v=1\lt\infty$，系统<strong>稳定</strong>。",
                r"<strong>(3) 求矩形响应 $y(t)$</strong>：利用时移性，先算 $h_0(t)=e^{-t}u(t)$ 的阶跃响应 $s_0(t)=\int_0^t e^{-\tau}\mathrm{d}\tau=(1-e^{-t})u(t)$。由于 $h(t)=h_0(t-2)$，故本系统阶跃响应 $s(t)=s_0(t-2)=(1-e^{-(t-2)})u(t-2)$。于是 $$y(t)=s(t)-s(t-1)=\left(1-e^{-(t-2)}\right)u(t-2)-\left(1-e^{-(t-3)}\right)u(t-3)$$ 分段写出：$t\lt 2$ 为 $0$；$2\le t\lt 3$ 为 $1-e^{-(t-2)}$；$t\ge 3$ 为 $(e-1)e^{-(t-2)}$（或 $e^{-(t-3)}-e^{-(t-2)}$）。",
            ],
            r"核验：$t=2$ 时两段均为 $0$；$t=3$ 时左段 $1-e^{-1}$，右段 $e^0-e^{-1}=1-e^{-1}$；$t\to\infty$ 时衰减归 $0$，完美无瑕！",
            tag="作业原题",
        ),
        warn(
            "高频避坑：用 h(t) 判系统性质 4 大易错点",
            [
                r"<strong>以为“$h(t)$ 在 $t=0$ 处跳变”才非因果</strong>：因果性只看 $t\lt 0$！$h(t)=e^{-(t-2)}u(t-2)$ 在 $t\lt 2$ 全为 $0$ 当然因果；而 $h(t)=e^{-t}u(t+1)$ 在 $[-1,0)$ 上非零，哪怕只多伸出负半轴 $0.001$ 秒也是<strong>非因果</strong>！",
                r"<strong>忘加绝对值误判 $\operatorname{Sa}(t)$ 稳定</strong>：$\int_{-\infty}^{\infty}\frac{\sin t}{t}\mathrm{d}t=\pi$ 条件收敛，但 BIBO 稳定要求<strong>绝对可积</strong>，$\int_{-\infty}^{\infty}\left|\frac{\sin t}{t}\right|\mathrm{d}t=\infty$，因此理想低通滤波器实际上是<strong>不稳定</strong>的！",
                r"<strong>只背“$h(t)=0\,(t\lt 0)$”而忘了前提是 LTI</strong>：对非线性或时变系统，根本不能用单位冲激响应唯一表征系统，更不能拿 $h(t)$ 去判因果稳定！",
                r"<strong>求 $h(t)=s'(t)$ 忘记阶跃跳变会产生 $\delta(t)$</strong>：若 $s(t)=(2-e^{-t})u(t)$，由于 $s(0^+)=1\neq s(0^-)=0$，导数必须是 $h(t)=e^{-t}u(t)+\delta(t)$！",
            ],
        ),
        tip(
            "名师口诀与速记闭环",
            [
                r"<strong>口诀</strong>：“<strong>LTI 基因看 $h$，负轴全零是因果；全轴绝积才稳定，无记就是 $k\delta$；阶跃求导回冲激，跳变莫漏冲激加；级联交换先收敛，莫拿反例当常理</strong>。”",
                r"<strong>知识网络</strong>：这一节的因果稳定充要条件，将在第 9 章拉普拉斯变换中华丽变身为“ROC 在最右极点右侧 + ROC 包含虚轴（左半开平面极点）”的几何大定理！",
            ],
        ),
    ),
    section(
        "ss-ch1-s3",
        "2.4 线性常系数微分/差分方程与方框图",
        "高频考点",
        intuition(
            "零基础物理直觉：方程、初值、FIR/IIR 与“为什么不用微分器”",
            [
                r"实际工程里我们很少直接拿到 $h(t)$，拿到的是由基尔霍夫定律写出的<strong>线性常系数微分方程（LCCDE）</strong>（如 RC 电路 $RC\frac{\mathrm{d}v_c}{\mathrm{d}t}+v_c=v_s$）或者数字 DSP 代码里的<strong>差分方程</strong>（如滑动平均 $y[n]=0.5x[n]+0.5x[n-1]$）。",
                r"但是，光给你一个微分方程，系统还不是唯一的！比如电容里原来存了 $5\,\text{V}$ 残余电压（<strong>非零初始状态</strong>），就算今天不加输入电压（$x(t)=0$），电容也会自己放电产生输出——这就破坏了“零输入得零输出”的线性条件！所以只有加上<strong>初始松弛条件</strong>（输入开始前系统彻底静止、储能全为零），LCCDE 才对应一个<strong>因果 LTI 系统</strong>。",
                r"在画连续系统电路方框图时，为什么工程师都把微分方程改写成积分形式、宁可用<strong>积分器 $\int$</strong> 也不用<strong>微分器 $\frac{\mathrm{d}}{\mathrm{d}t}$</strong>？因为真实信号总带着微小的高频毛刺噪声：对噪声求导会把微小毛刺瞬间放大成惊天尖峰（高频增益 $\propto\omega$），而且理想微分器硬件极难实现；相反，积分器天然能把毛刺抹平抗噪，用运放加电容就能廉价搭出来！",
            ],
        ),
        principle(
            "核心概念：两种分解视角、初始松弛条件与 FIR vs IIR",
            [
                r"<strong>完全解的两种分解（极易混淆，必考判断题！）</strong>：",
                r"① <strong>数学经典视角：$y(t)=y_h(t)+y_p(t)$</strong>——齐次解 $y_h$（<strong>自然响应</strong>，由特征方程 $\sum a_k\lambda^k=0$ 决定，反映系统固有衰减/振荡模式）$+$ 特解 $y_p$（<strong>受迫/强迫响应</strong>，与输入信号形式相同）。",
                r"② <strong>物理激励视角：$y(t)=y_{zi}(t)+y_{zs}(t)$</strong>——<strong>零输入响应 $y_{zi}$</strong>（令输入为 $0$、仅靠初始储能激发，<strong>纯粹是自然响应</strong>）$+$ <strong>零状态响应 $y_{zs}$</strong>（令初值为 $0$、仅靠外部输入激发，<strong>既包含受迫响应，也包含一部分自然响应</strong>！）。当系统非零初值时，是<strong>增量线性系统</strong>。",
                r"<strong>递归（IIR）与非递归（FIR）差分方程</strong>：看方程右边有没有用到过去的输出 $y[n-k]$（反馈支路）：无反馈（$a_k=0,\;k\ge 1$）时 $y[n]=\sum_{k=0}^{M}\frac{b_k}{a_0}x[n-k]$，其冲激响应 $h[n]=\frac{b_n}{a_0}\,(0\le n\le M)$ 长度有限，称 <strong>FIR 系统</strong>，只要系数有限<strong>永远 BIBO 稳定</strong>；含反馈 $y[n-k]$ 时通常需迭代无限长，称 <strong>IIR 系统</strong>，稳定性取决于特征根是否落在单位圆内。",
            ],
        ),
        table(
            ["对比维度", "非递归系统（FIR）", "递归系统（IIR）"],
            [
                [r"<strong>差分方程形式</strong>", r"$y[n]=\sum_{k=0}^{M} \tilde{b}_k x[n-k]$（无 $y[n-k]$ 反馈）", r"$y[n]=-\sum_{k=1}^{N}\tilde{a}_k y[n-k]+\sum_{k=0}^{M}\tilde{b}_k x[n-k]$"],
                [r"<strong>单位脉冲响应 $h[n]$</strong>", r"有限长：$h[n]=\tilde{b}_n\,(0\le n\le M)$", r"一般为无限长（如 $\alpha^n u[n]$）"],
                [r"<strong>BIBO 稳定性</strong>", r"<strong>无条件恒稳定</strong>（有限项必绝对可和）", r"条件稳定（如一阶需 $|\alpha|\lt 1$）"],
                [r"<strong>方框图结构</strong>", r"纯前向通道（延迟器 D + 乘系数 + 加法器）", r"含反馈回路（从输出拉回经 D 接回加法器）"],
            ],
        ),
        diagram(
            "一阶 LCCDE 方框图对比：离散延迟器 D vs 连续积分器 ∫（直接Ⅱ型/规范型）",
            r"""
(1) 离散一阶 IIR: y[n] - a*y[n-1] = b0*x[n] + b1*x[n-1]
               w[n]
    x[n] --->(+)-----+-----[ b0 ]---->(+)---> y[n]
              ^      |                 ^
              |     [D] (单位延迟)      |
              |      | w[n-1]          |
              +-[a]<-+-----[ b1 ]------+

(2) 连续一阶系统: dy/dt + a*y(t) = b*x(t)  ==>  y(t) = ∫[ b*x(t) - a*y(t) ] dt
    x(t) --->[ b ]--->(+)-----[ ∫ ]-----+---> y(t)
                       ^                |
                       |      [ -a ]    |
                       +----------------+
""",
            "离散规范型（直接Ⅱ型）将左右共用一条延迟链，节省一半寄存器；连续系统两边积分后只用积分器实现。",
        ),
        formula(
            "N 阶 LCCDE 标准形式与特征方程",
            [
                r"<strong>连续微分方程</strong>：$$\sum_{k=0}^{N} a_k \frac{\mathrm{d}^k y(t)}{\mathrm{d}t^k} = \sum_{k=0}^{M} b_k \frac{\mathrm{d}^k x(t)}{\mathrm{d}t^k}, \qquad \text{特征方程：}\sum_{k=0}^{N} a_k \lambda^k = 0$$",
                r"<strong>离散差分方程</strong>：$$\sum_{k=0}^{N} a_k y[n-k] = \sum_{k=0}^{M} b_k x[n-k], \qquad \text{特征方程：}\sum_{k=0}^{N} a_k r^{N-k} = 0$$",
                r"<strong>初始松弛条件</strong>：若 $x(t)=0\;(t\lt t_0)$，则要求 $y(t)=0\;(t\lt t_0)$（即 $y(t_0^-)=y'(t_0^-)=\cdots=y^{(N-1)}(t_0^-)=0$）；离散同理，$x[n]=0\;(n\lt n_0)\implies y[n]=0\;(n\lt n_0)$。",
            ],
        ),
        derivation(
            "一步步推导：经典法解一阶 LCCDE 及剖析零状态响应为何含自然响应",
            [
                r"考虑标准一阶方程 $\frac{\mathrm{d}y(t)}{\mathrm{d}t}+ay(t)=x(t)$，输入 $x(t)=Ke^{bt}u(t)$（$b\neq -a$），初始松弛条件 $y(t)=0\,(t\lt 0)$。",
                r"<strong>第一步：求特解（受迫响应）</strong>：对 $t\gt 0$，输入为 $Ke^{bt}$，故设同型特解 $y_p(t)=Ye^{bt}$。代入方程得 $(b+a)Ye^{bt}=Ke^{bt}\implies Y=\frac{K}{a+b}$，即 $y_p(t)=\frac{K}{a+b}e^{bt}$。",
                r"<strong>第二步：求齐次解（自然响应）</strong>：特征方程 $\lambda+a=0\implies \lambda=-a$，故齐次解 $y_h(t)=Ae^{-at}$。",
                r"<strong>第三步：确定 $t=0^+$ 初值并定常数 $A$</strong>：因为输入在 $t=0$ 处仅发生有限跳变（无 $\delta(t)$ 冲激），所以 $y'(t)$ 有限，进而 $y(t)$ 在 $t=0$ 必连续：$y(0^+)=y(0^-)=0$！代入完全解 $y(t)=Ae^{-at}+\frac{K}{a+b}e^{bt}$ 得 $A+\frac{K}{a+b}=0\implies A=-\frac{K}{a+b}$。",
                r"<strong>核心顿悟</strong>：最终零状态完全解为 $y_{zs}(t)=\frac{K}{a+b}\left(e^{bt}-e^{-at}\right)u(t)$！看清楚了：即便初值全为零（纯零状态响应），里面除了受迫项 $e^{bt}$，还强行拉出了一个<strong>自然响应项 $-\frac{K}{a+b}e^{-at}$</strong> 来抵消 $t=0^+$ 时刻的跳变！这就是为什么“零状态响应仅含受迫响应”绝对是错的！",
            ],
        ),
        example(
            "例题 1：初始松弛与非零初值对比求解（对齐第 2 章课件例 2.14）",
            r"已知系统由微分方程 $\frac{\mathrm{d}y(t)}{\mathrm{d}t}+2y(t)=x(t)$ 描述，输入 $x(t)=Ke^{3t}u(t)$。(1) 若系统初始松弛，求 $t\gt 0$ 时的完全解 $y(t)$；(2) 若附加非零初始条件 $y(0^-)=4$，求完全解并明确标出零输入响应与零状态响应。",
            r"套用“特解 + 齐次解 + 衔接 $y(0^+)$”三步法；第 (2) 问直接用增量线性拆分 $y=y_{zi}+y_{zs}$，体验两种分解的本质差异。",
            [
                r"<strong>(1) 初始松弛解（即零状态响应 $y_{zs}$）</strong>：特解设 $y_p(t)=Ye^{3t}$，代入 $(3+2)Ye^{3t}=Ke^{3t}\implies Y=\frac{K}{5}$。齐次方程 $\lambda+2=0\implies y_h(t)=Ae^{-2t}$。",
                r"因输入不含冲激，故 $y(0^+)=y(0^-)=0$。代入 $y(0^+)=A+\frac{K}{5}=0\implies A=-\frac{K}{5}$。因此 $$y_{zs}(t)=\frac{K}{5}\left(e^{3t}-e^{-2t}\right)u(t)$$",
                r"<strong>(2) 非零初值 $y(0^-)=4$</strong>：先求零输入响应（令 $x(t)=0$，仅解 $y'_{zi}+2y_{zi}=0$ 且 $y_{zi}(0^+)=4$），得 $y_{zi}(t)=4e^{-2t}\;(t\ge 0)$。",
                r"完全解为两者之和：$$y(t)=y_{zi}(t)+y_{zs}(t)=\underbrace{4e^{-2t}}_{\text{零输入响应}}+\underbrace{\frac{K}{5}\left(e^{3t}-e^{-2t}\right)}_{\text{零状态响应}} = \underbrace{\left(4-\frac{K}{5}\right)e^{-2t}}_{\text{总自然响应}}+\underbrace{\frac{K}{5}e^{3t}}_{\text{受迫响应}} \quad (t\gt 0)$$",
            ],
            r"代入 $t=0^+$ 检查：$y(0^+)=4-\frac{K}{5}+\frac{K}{5}=4=y(0^-)$；代入原方程：$y'+2y=-2(4-\frac{K}{5})e^{-2t}+\frac{3K}{5}e^{3t}+2(4-\frac{K}{5})e^{-2t}+\frac{2K}{5}e^{3t}=Ke^{3t}$，100% 精确！",
            tag="课件原例",
        ),
        example(
            "例题 2：差分方程迭代求冲激响应与 FIR/IIR 判别",
            r"已知因果离散 LTI 系统满足 $y[n]-\frac{1}{2}y[n-1]=x[n]$，初始松弛。(1) 用递推迭代法求单位脉冲响应 $h[n]$；(2) 该系统是 FIR 还是 IIR？是否稳定？(3) 若方程改为 $y[n]=x[n]+2x[n-1]-x[n-2]$，结果如何？",
            r"求差分方程的 $h[n]$ 只需令 $x[n]=\delta[n]$、$h[n]=0\,(n\lt 0)$，从 $n=0,1,2,\dots$ 一项项往下递推找规律！",
            [
                r"<strong>(1) 递推求 $h[n]$</strong>：由初始松弛，$h[-1]=0$。令 $x[n]=\delta[n]$，方程化为 $h[n]=\frac{1}{2}h[n-1]+\delta[n]$：",
                r"• $n=0$：$h[0]=\frac{1}{2}(0)+1=1$；• $n=1$：$h[1]=\frac{1}{2}(1)+0=\frac{1}{2}$；• $n=2$：$h[2]=\frac{1}{2}(\frac{1}{2})+0=\left(\frac{1}{2}\right)^2$；归纳得 $$h[n]=\left(\frac{1}{2}\right)^n u[n]$$",
                r"<strong>(2) 系统类别与稳定性</strong>：$h[n]$ 无限长且方程含反馈 $y[n-1]$，为<strong>递归 IIR 系统</strong>；检验绝对可和 $\sum_{n=0}^{\infty}\left(\frac{1}{2}\right)^n=\frac{1}{1-1/2}=2\lt\infty$，故<strong>因果且 BIBO 稳定</strong>。",
                r"<strong>(3) 对比非递归方程</strong>：令 $x[n]=\delta[n]$ 直接读出 $h[n]=\delta[n]+2\delta[n-1]-\delta[n-2]$，仅在 $n=0,1,2$ 非零，为<strong>非递归 FIR 系统</strong>，有限长必绝对可和（$\sum|h[n]|=1+2+1=4\lt\infty$），恒稳定。",
            ],
            r"预告：到第 9 章学了单边拉普拉斯变换后，解含非零初值的高阶微分方程将彻底告别猜特解、定待定系数的痛苦，直接变成纯代数化简！",
            tag="经典例题",
        ),
        warn(
            "高频避坑：微分/差分方程与方框图 4 大易错陷阱",
            [
                r"<strong>误认为“零状态响应 = 受迫响应”</strong>：第 2 章期末最高频判断题！记住：零输入响应 $\subseteq$ 自然响应，但零状态响应 $=$ 受迫响应 $+$ 部分自然响应。",
                r"<strong>输入与特征根重根时特解设错</strong>：如果方程是 $y'+2y=e^{-2t}u(t)$，特征根 $\lambda=-2$ 与输入指数重合，特解不能再设 $Ye^{-2t}$，必须乘以 $t$ 设为 $Yte^{-2t}$！",
                r"<strong>当右边含输入导数 $x'(t)$ 时误用 $y(0^+)=y(0^-)$</strong>：如果右边出现 $\frac{\mathrm{d}x}{\mathrm{d}t}$ 且 $x(t)=u(t)$，右边就会产生 $\delta(t)$ 冲激，导致 $y(t)$ 在 $t=0$ 处发生跳变，$y(0^+)\neq y(0^-)$（此时用冲激平衡法或第 9 章单边拉氏变换解最稳妥）。",
                r"<strong>连续方框图误选微分器</strong>：选择题问连续系统方框图基本单元优先选用什么，必选<strong>积分器</strong>（反对微分器：难实现 + 放大高频噪声）。",
            ],
        ),
        tip(
            "名师口诀与速记闭环",
            [
                r"<strong>口诀</strong>：“<strong>松弛初值才 LTI，非零初值增量线；零入纯属自然响，零态强迫带自然；无回 FIR 永稳定，连续框图用积分</strong>。”",
                r"<strong>前半程里程碑</strong>：第 1–2 章完全在<strong>时域</strong>打完了信号分解与 LTI 卷积的地基。从下一章起，我们正式开启<strong>频域视角（傅里叶级数与变换）</strong>，看看特征函数 $e^{j\omega t}$ 如何把微分和卷积统统降维打击！",
            ],
        ),
    ),
]
