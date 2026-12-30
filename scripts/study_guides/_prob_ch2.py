# -*- coding: utf-8 -*-
"""第2章 一维随机变量及其分布（4讲零基础精讲，供概率论与概率论与数理统计共用）。"""

from __future__ import annotations

from study_guides.builder import (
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


def build_ch2(prefix: str = "prob") -> list[dict]:
    p = f"{prefix}-ch1"
    return [
        # ==================== 2.1 ====================
        section(
            f"{p}-s1",
            "2.1 随机变量、离散型分布律与三大离散模型",
            "核心 · 必考",
            intuition(
                "为什么要把试验结果翻译成实数 $X$？",
                [
                    r"第一章里我们总是在写“摸出 2 个白球 1 个黑球”“连考三次才通过”这类大段汉字。汉字没法求导、没法积分、也没法算平均值！",
                    r"数学家的破局办法非常干脆：给样本空间里的每一个基本结果贴一个<strong>实数标签</strong>，比如令 $X$ 表示“抽到的次品件数”或“客服中心一小时接到的来电数”。这个随着试验结果随机取值的函数 $X(\omega)$ 就叫做<strong>随机变量</strong>。",
                    r"如果 $X$ 的所有可能取值能一个一个列出来（有限个或可数无穷个，像 $0,1,2,\dots$），它就是<strong>离散型随机变量</strong>；把每个取值和它对应的概率列成一张表，就是它的“身份证”——<strong>分布律</strong>。",
                ],
            ),
            principle(
                "离散型分布律的充要条件与三大高频离散模型",
                [
                    r"<strong>分布律（概率分布）</strong>：记 $P(X=x_k)=p_k\;(k=1,2,\dots)$。一组数能成为合法分布律的充要条件只有两条：① <strong>非负性</strong> $p_k\ge 0$；② <strong>规范性</strong> $\sum_k p_k=1$（期末选择题、填空题高频拿规范性考你求未知常数 $c$！）。",
                    r"<strong>二项分布 $B(n,p)$</strong>：固定做 $n$ 次独立伯努利试验，成功的总次数 $X$ 服从 $B(n,p)$。关键标志：“<strong>次数固定 $n$、独立重复、非成即败</strong>”。",
                    r"<strong>泊松分布 $P(\lambda)$</strong>：描述“稀有事件在单位时间/单位空间内发生的次数”（如一小时客服来电数、一页书的错字数、一分钟路口过车数）。关键标志：“<strong>无上限计数 $k=0,1,2,\dots$、只给平均发生率 $\lambda\gt 0$</strong>”。",
                    r"<strong>几何分布 $G(p)$</strong>：反复独立做伯努利试验，<strong>直到首次成功为止所需的试验次数</strong> $X$（取值 $k=1,2,3,\dots$）。它具有离散世界独一无二的<strong>无记忆性</strong>。",
                ],
            ),
            table(
                ["离散模型", "记号", "取值范围", "分布律 $P(X=k)$", "典型考试识别关键词"],
                [
                    ["0–1（两点）分布", r"$B(1,p)$", r"$0,1$", r"$p^k(1-p)^{1-k}$", "单次成功或失败"],
                    ["<strong>二项分布</strong>", r"$B(n,p)$", r"$0,1,\dots,n$", r"$\binom{n}{k}p^k(1-p)^{n-k}$", "$n$ 次独立试验、命中次数、合格件数"],
                    ["<strong>泊松分布</strong>", r"$P(\lambda)$", r"$0,1,2,\dots$", r"$\dfrac{\lambda^k}{k!}e^{-\lambda}$", "单位时间内到达数、罕见事件近似"],
                    ["<strong>几何分布</strong>", r"$G(p)$", r"$1,2,3,\dots$", r"$(1-p)^{k-1}p$", "首次成功/首次击中/首次打开门所需次数"],
                    ["超几何分布", r"$H(N,M,n)$", r"有限整数", r"$\dfrac{\binom{M}{k}\binom{N-M}{n-k}}{\binom{N}{n}}$", "有限批量<strong>不放回</strong>抽样中的次品数"],
                ],
            ),
            formula(
                "规范性求和利器与泊松逼近定理",
                [
                    r"<strong>两大无穷级数规范性利器（必背！）</strong>：",
                    r"① 无穷等比级数（$|q|\lt 1$）：$$\sum_{k=0}^\infty q^k = \frac{1}{1-q},\qquad \sum_{k=1}^\infty q^k = \frac{q}{1-q}$$",
                    r"② 指数泰勒级数（任意实数 $\lambda$）：$$\sum_{k=0}^\infty \frac{\lambda^k}{k!} = e^\lambda \implies \sum_{k=0}^\infty \frac{\lambda^k}{k!}e^{-\lambda}=1$$",
                    r"<strong>泊松定理</strong>：当 $n$ 很大、$p$ 很小且 $\lambda=np$ 适中时，二项分布可用泊松分布近似：$$\binom{n}{k}p^k(1-p)^{n-k} \approx \frac{\lambda^k}{k!}e^{-\lambda}\qquad (\lambda=np)$$",
                ],
            ),
            derivation(
                "一步步从二项分布极限推出泊松分布，并证明几何分布无记忆性",
                [
                    r"<strong>推导泊松定理</strong>：在 $B(n,p)$ 中令 $p=\frac{\lambda}{n}$（$\lambda\gt 0$ 固定），对固定的非负整数 $k$，将组合数展开：$$\binom{n}{k}\left(\frac{\lambda}{n}\right)^k\left(1-\frac{\lambda}{n}\right)^{n-k}=\frac{\lambda^k}{k!}\cdot\underbrace{\frac{n(n-1)\cdots(n-k+1)}{n^k}}_{\text{共 }k\text{ 项，每项}\to 1}\cdot\underbrace{\left(1-\frac{\lambda}{n}\right)^n}_{\to e^{-\lambda}}\cdot\underbrace{\left(1-\frac{\lambda}{n}\right)^{-k}}_{\to 1}$$",
                    r"令 $n\to\infty$，利用高数重要极限 $\lim_{n\to\infty}\left(1-\frac{\lambda}{n}\right)^n=e^{-\lambda}$，立刻得到：$$\lim_{n\to\infty}\binom{n}{k}p^k(1-p)^{n-k}=\frac{\lambda^k}{k!}e^{-\lambda}$$ 这不仅证明了泊松定理，还直观解释了为什么 $\lambda=np$ 正是泊松分布的均值！",
                    r"<strong>证明几何分布无记忆性</strong>：对 $X\sim G(p)$，前 $m$ 次全失败的概率为 $P(X\gt m)=(1-p)^m$。因此在已知前 $m$ 次全失败的条件下，总次数超过 $m+n$ 的概率为：$$P(X\gt m+n\mid X\gt m)=\frac{P(X\gt m+n)}{P(X\gt m)}=\frac{(1-p)^{m+n}}{(1-p)^m}=(1-p)^n=P(X\gt n)$$ 即“前面连续失败 $m$ 次根本不会攒人品，接下来还要再试超过 $n$ 次的概率和从零开始一模一样”！",
                ],
            ),
            example(
                "离散分布律规范性定常数与最小号码建模（25–26 A 卷选择+计算原题同款）",
                r"（1）已知 $P(X=k)=c\left(\dfrac{2}{3}\right)^k$（$k=1,2,3,\dots$）是某随机变量的分布律，求常数 $c$；（2）袋中装有标号为 $1,2,3,4$ 的 $4$ 个球，任取 $2$ 球，记 $X$ 为取出两球中的最小号码，求 $X$ 的分布律及分布函数 $F(x)$。",
                r"第（1）问盯紧求和起点 $k=1$（不是 $0$！），首项是 $\frac{2}{3}$；第（2）问 $X$ 只能取 $1,2,3$（最小号码不可能是 $4$！），用古典概型数清组合数即可。",
                [
                    r"<strong>求解第（1）问</strong>：由分布律规范性 $\sum_{k=1}^\infty P(X=k)=1$，套用首项 $a_1=\frac{2}{3}$、公比 $q=\frac{2}{3}$ 的无穷等比级数求和公式：$$c\sum_{k=1}^\infty \left(\frac{2}{3}\right)^k = c\cdot\frac{2/3}{1-2/3} = 2c = 1 \implies c=\frac{1}{2}$$",
                    r"<strong>求解第（2）问分布律</strong>：从 $4$ 球任取 $2$ 球共有 $\binom{4}{2}=6$ 种等可能取法。$X$ 可能取值为 $1,2,3$：<ul><li>$X=1$：必含 $1$ 号球，另 $1$ 球从 $\{2,3,4\}$ 选，有 $3$ 种，$P(X=1)=\frac{3}{6}=\frac{1}{2}$；</li><li>$X=2$：必含 $2$ 号球，另 $1$ 球从 $\{3,4\}$ 选，有 $2$ 种，$P(X=2)=\frac{2}{6}=\frac{1}{3}$；</li><li>$X=3$：只能是 $\{3,4\}$，$1$ 种，$P(X=3)=\frac{1}{6}$。</li></ul> 验算规范性：$\frac{1}{2}+\frac{1}{3}+\frac{1}{6}=1$。",
                    r"<strong>写出阶梯状分布函数 $F(x)=P(X\le x)$</strong>（分段点为 $1,2,3$，注意左闭右开以保证右连续！）：$$F(x)=\begin{cases}0, & x\lt 1,\\ \dfrac{1}{2}, & 1\le x\lt 2,\\ \dfrac{5}{6}, & 2\le x\lt 3,\\ 1, & x\ge 3.\end{cases}$$",
                ],
                r"<strong>变式防坑</strong>（22–23 概统真题）：若 $P(X=k)=ae^{-k+2}\;(k=0,1,2,\dots)$，先提公因子 $ae^2\sum_{k=0}^\infty (e^{-1})^k=ae^2\cdot\frac{1}{1-e^{-1}}=1 \Rightarrow a=e^{-2}(1-e^{-1})$，千万看清起点是 $k=0$！",
                tag="真题母题",
            ),
            example(
                "泊松分布参数反推经典母题（贴合 23–24 A 卷填空真题）",
                r"设随机变量 $X$ 服从参数为 $\lambda\;(\lambda\gt 0)$ 的泊松分布，且满足 $P(X\le 1)=4P(X=2)$，求 $P(X=3)$。",
                r"泊松方程里每一项都带着共同的“尾巴” $e^{-\lambda}\gt 0$，把条件展开后<strong>两边直接约掉 $e^{-\lambda}$</strong>，立刻变成初中一元二次方程！",
                [
                    r"<strong>第一步：展开已知等式</strong>。由 $P(X=k)=\frac{\lambda^k}{k!}e^{-\lambda}$，得：$$P(X\le 1)=P(X=0)+P(X=1)=e^{-\lambda}+\lambda e^{-\lambda},\qquad 4P(X=2)=4\cdot\frac{\lambda^2}{2!}e^{-\lambda}=2\lambda^2 e^{-\lambda}$$",
                    r"<strong>第二步：约去 $e^{-\lambda}$ 解方程</strong>。因 $e^{-\lambda}\gt 0$，两边同除 $e^{-\lambda}$ 得：$$1+\lambda = 2\lambda^2 \implies 2\lambda^2-\lambda-1=0 \implies (2\lambda+1)(\lambda-1)=0$$ 因为泊松分布参数必须满足 $\lambda\gt 0$，舍去负根 $-\frac{1}{2}$，得 $\lambda=1$。",
                    r"<strong>第三步：代入求目标概率</strong>：$$P(X=3)=\frac{1^3}{3!}e^{-1}=\frac{1}{6e}$$",
                ],
                r"回代验证：$P(X\le 1)=2e^{-1}$，$4P(X=2)=4\cdot\frac{1}{2}e^{-1}=2e^{-1}$，左右严格相等！",
                tag="真题母题",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    r"<strong>坑 1：等比级数起点 0 和 1 混用</strong>。$\sum_{k=0}^\infty q^k=\frac{1}{1-q}$，而 $\sum_{k=1}^\infty q^k=\frac{q}{1-q}$，考场一定要拿笔圈出 $k$ 的起始值！",
                    r"<strong>坑 2：泊松分布 $k=0$ 的项漏写</strong>。$P(X\le 1)$ 等于 $P(X=0)+P(X=1)$，记住 $0!=1$，所以 $P(X=0)=e^{-\lambda}$ 绝不是 $0$！",
                    r"<strong>坑 3：离散分布函数区间端点写反</strong>。必须写成左闭右开 $x_k\le x\lt x_{k+1}$，才能满足分布函数的<strong>右连续性</strong>！",
                ],
            ),
            tip(
                "宋浩 / 余丙森速记口诀",
                r"<strong>“离散定参看规范，求和先盯起点 0 或 1；泊松解参约 $e^{-\lambda}$，记得舍负留正根；定次二项、计时泊松、首成几何别认错！”</strong>",
            ),
        ),
        # ==================== 2.2 ====================
        section(
            f"{p}-s2",
            "2.2 分布函数 $F(x)$ 与连续型概率密度 $f(x)$",
            "核心 · 必考",
            intuition(
                "为什么连续型变量单点概率是 0，却能凑出总概率 1？",
                [
                    r"想象一根总重量为 $1$ 千克、粗细不均匀的铁丝铺在数轴上。如果你问：“铁丝上精确坐标 $x=1.500000\dots$ 这一个几何点有多重？”答案是 $0$ 克！因为一个几何点没有长度。但如果你截取从 $x=1$ 到 $x=2$ 的一段铁丝，它就有实打实的重量。",
                    r"<strong>概率密度函数 $f(x)$</strong> 就是这根铁丝在 $x$ 处的“线密度（每单位长度的重量）”，它可以大于 $1$（比如把 1 千克铁压缩在 $0.5$ 米长里，密度就是 $2$），但绝不能为负，且整根铁丝总重 $\int_{-\infty}^{+\infty} f(x)\,\mathrm{d}x=1$。",
                    r"<strong>分布函数 $F(x)=P(X\le x)$</strong> 则是“从 $-\infty$ 一路扫到 $x$ 处累积起来的铁丝总重量”，所以把密度函数从 $-\infty$ 积到 $x$ 就得到分布函数，把分布函数求导就还原回密度函数！",
                ],
            ),
            principle(
                "分布函数四大充要性质与概率密度两大充要性质",
                [
                    r"<strong>分布函数 $F(x)=P(X\le x)$ 的充要条件</strong>（对离散、连续、混合型全部适用！）：① <strong>单调不减</strong>（$x_1\lt x_2\Rightarrow F(x_1)\le F(x_2)$）；② <strong>有界且极限规范</strong>（$F(-\infty)=0,\; F(+\infty)=1$）；③ <strong>右连续性</strong>（$F(x+0)=F(x)$）。",
                    r"<strong>线性组合判别技巧</strong>：若 $F_1(x),F_2(x)$ 是分布函数，则 $F(x)=aF_1(x)+bF_2(x)$ 为分布函数的充分条件是 $a\ge 0, b\ge 0$ 且 $a+b=1$（特别注意若给 $aF_1(x)-bF_2(x)$，必须有 $a-b=1$ 且满足单调不减，通常要求 $a\gt 0, b\le 0$，即实为非负加权和！）。",
                    r"<strong>连续型随机变量的连续性特征</strong>：只要 $X$ 是连续型，其分布函数 $F(x)$ 在整个 $(-\infty,+\infty)$ 上<strong>处处连续</strong>（绝无跳跃点！），因此任意单点概率 $P(X=a)=F(a)-F(a-0)=0$！这意味着计算连续型区间概率时，端点加不加等号结果完全相同。",
                ],
            ),
            diagram(
                "离散阶梯型 F(x) vs 连续光滑型 F(x) 与密度面积关系",
                r"""  [离散型 F(x): 阶梯右连续]        [连续型 f(x) 与 F(x): 积分↔求导]
    1 |          ●──────              f(x) ↑      .---.
      |      ●───○                         |    /       \     阴影面积
  0.5 |   ●──○                             |   / |█████| \  = P(a<X≤b)
    0 +───○────────────► x                 +──/--|-----|-\──► x
          1  2   3                               a     b    = F(b) - F(a)
   实心点●在左端(右连续), 跳跃高度=pₖ     F(x)=∫_{-∞}^{x} f(t)dt  <=>  F'(x)=f(x)""",
                r"连续型看面积，离散型看台阶高度；分段求连续型 $F(x)$ 必须像接力跑一样把前一段的面积全背在身上！",
            ),
            table(
                ["性质 / 公式", "一般随机变量（含离散）", "连续型随机变量（特化简化）"],
                [
                    ["单点概率 $P(X=a)$", r"$F(a)-F(a-0)$（左极限跃度）", r"$0$（处处连续，跃度恒为 $0$）"],
                    [r"半开区间 $P(a\lt X\le b)$", r"$F(b)-F(a)$", r"$F(b)-F(a)=\int_a^b f(x)\,\mathrm{d}x$"],
                    [r"闭区间 $P(a\le X\le b)$", r"$F(b)-F(a-0)$", r"$F(b)-F(a)$（端点无影响）"],
                    [r"开区间 $P(a\lt X\lt b)$", r"$F(b-0)-F(a)$", r"$F(b)-F(a)$（端点无影响）"],
                    [r"大于某值 $P(X\gt a)$", r"$1-F(a)$", r"$1-F(a)=\int_a^{+\infty} f(x)\,\mathrm{d}x$"],
                ],
            ),
            formula(
                "概率密度充要条件与分段分布函数接力公式",
                [
                    r"<strong>概率密度充要条件</strong>：① $f(x)\ge 0$；② <strong>规范性</strong> $\int_{-\infty}^{+\infty} f(x)\,\mathrm{d}x=1$。",
                    r"<strong>由密度求分布函数</strong>：$$F(x)=\int_{-\infty}^x f(t)\,\mathrm{d}t$$",
                    r"<strong>分段密度接力写法</strong>：若 $f(x)$ 在 $[a,b)$ 为 $f_1(x)$、在 $[b,c]$ 为 $f_2(x)$、其余为 $0$，则：$$F(x)=\begin{cases}0, & x\lt a,\\ \int_a^x f_1(t)\,\mathrm{d}t, & a\le x\lt b,\\ \underbrace{\int_a^b f_1(t)\,\mathrm{d}t}_{F(b)\text{ 绝不能漏!}}+\int_b^x f_2(t)\,\mathrm{d}t, & b\le x\lt c,\\ 1, & x\ge c.\end{cases}$$",
                ],
            ),
            derivation(
                "证明连续型单点概率为 0 及对称密度的分布函数恒等式",
                [
                    r"<strong>证明 $P(X=a)=0$</strong>：对任意 $\varepsilon\gt 0$，有 $\{X=a\}\subset\{a-\varepsilon\lt X\le a\}$，由单调性 $0\le P(X=a)\le P(a-\varepsilon\lt X\le a)=F(a)-F(a-\varepsilon)$。因为连续型分布函数 $F(x)$ 是变上限积分，必处处连续，令 $\varepsilon\to 0^+$ 得右端极限为 $F(a)-F(a)=0$，由夹逼准则立得 $P(X=a)=0$。",
                    r"<strong>推导偶对称密度的性质（22–23 概统选择原题！）</strong>：若密度函数满足 $f(-x)=f(x)$（关于 $y$ 轴对称），则对任意 $a\ge 0$，有：$$F(-a)=\int_{-\infty}^{-a} f(t)\,\mathrm{d}t \xlongequal{u=-t} \int_{a}^{+\infty} f(u)\,\mathrm{d}u = 1-F(a)$$ 于是推出两条秒杀结论：① $F(-a)+F(a)=1$（特别 $F(0)=\frac{1}{2}$）；② $F(-a)=\frac{1}{2}-\int_0^a f(x)\,\mathrm{d}x$，且 $P(|X|\le a)=2F(a)-1=2\int_0^a f(x)\,\mathrm{d}x$！",
                ],
            ),
            example(
                "分段密度定常数与接力求分布函数（24–25 A 卷 10 分计算原题同款）",
                r"设随机变量 $X$ 的概率密度函数为 $$f(x)=\begin{cases}kx, & 0\le x\lt 3,\\ 2-\dfrac{x}{2}, & 3\le x\le 4,\\ 0, & \text{其他}.\end{cases}$$ 求：（1）常数 $k$；（2）$X$ 的分布函数 $F(x)$；（3）$P(1\lt X\le 3.5)$。",
                r"这是本校期末高频保留曲目！第（1）问两段积分之和等于 $1$；第（2）问共分 $4$ 个区间 $(-\infty,0), [0,3), [3,4), [4,+\infty)$，在 $[3,4)$ 段必须把 $[0,3)$ 的完整面积先加上；算完立刻代入端点 $x=0,3,4$ 核验连续性！",
                [
                    r"<strong>（1）利用规范性求 $k$</strong>：$$1=\int_{-\infty}^{+\infty} f(x)\,\mathrm{d}x = \int_0^3 kx\,\mathrm{d}x + \int_3^4 \left(2-\frac{x}{2}\right)\mathrm{d}x = \left[\frac{k}{2}x^2\right]_0^3 + \left[2x-\frac{x^2}{4}\right]_3^4$$ 分别计算两项：第一项为 $\frac{9}{2}k$；第二项为 $(8-4)-(6-\frac{9}{4})=4-\frac{15}{4}=\frac{1}{4}$。故 $\frac{9}{2}k+\frac{1}{4}=1 \implies \frac{9}{2}k=\frac{3}{4} \implies k=\dfrac{1}{6}$。",
                    r"<strong>（2）分 4 段求分布函数 $F(x)=\int_{-\infty}^x f(t)\,\mathrm{d}t$</strong>：<ul><li>当 $x\lt 0$ 时，$F(x)=0$；</li><li>当 $0\le x\lt 3$ 时，$F(x)=\int_0^x \frac{1}{6}t\,\mathrm{d}t = \dfrac{x^2}{12}$；</li><li>当 $3\le x\lt 4$ 时（<strong>必须加前段 $F(3)=\frac{9}{12}=\frac{3}{4}$！</strong>）：$$F(x)=\int_0^3 \frac{1}{6}t\,\mathrm{d}t + \int_3^x \left(2-\frac{t}{2}\right)\mathrm{d}t = \frac{3}{4} + \left[2t-\frac{t^2}{4}\right]_3^x = \frac{3}{4} + \left(2x-\frac{x^2}{4}\right) - \frac{15}{4} = -\frac{x^2}{4}+2x-3$$</li><li>当 $x\ge 4$ 时，$F(x)=1$。</li></ul> 合并写出最终分段表达式：$$F(x)=\begin{cases}0, & x\lt 0,\\ \dfrac{x^2}{12}, & 0\le x\lt 3,\\ -\dfrac{x^2}{4}+2x-3, & 3\le x\lt 4,\\ 1, & x\ge 4.\end{cases}$$",
                    r"<strong>（3）利用分布函数算区间概率</strong>：$$P(1\lt X\le 3.5)=F(3.5)-F(1)=\left(-\frac{3.5^2}{4}+2\times 3.5-3\right)-\frac{1^2}{12}=\left(-\frac{49}{16}+4\right)-\frac{1}{12}=\frac{15}{16}-\frac{1}{12}=\frac{41}{48}$$",
                ],
                r"<strong>必做三点衔接验算</strong>：① $x=0$：左 $0$，右 $0$（吻合）；② $x=3$：左 $\frac{9}{12}=\frac{3}{4}$，右 $-\frac{9}{4}+6-3=\frac{3}{4}$（吻合！）；③ $x=4$：左 $-4+8-3=1$，右 $1$（吻合！）。只要三个分段点全衔接，你的分段积分 $100\%$ 正确！",
                tag="压轴真题",
            ),
            example(
                "含参连续型分布函数秒定系数（贴合 24–25 A 卷选择真题）",
                r"设连续型随机变量 $X$ 的分布函数为 $$F(x)=\begin{cases}A+Be^{-\lambda x}, & x\gt 0,\\ 0, & x\le 0,\end{cases}\qquad (\lambda\gt 0)$$ 求常数 $A,B$ 以及概率 $P(-1\le X\lt 1)$。",
                r"看到“<strong>连续型</strong>随机变量的分布函数”，立刻召唤两条黄金方程：① <strong>$x\to+\infty$ 极限必为 $1$</strong>；② <strong>分段点 $x=0$ 处必左右连续</strong>（$F(0+0)=F(0)$）！",
                [
                    r"<strong>第一步：用无穷极限求 $A$</strong>。因 $\lambda\gt 0$，令 $x\to+\infty$ 时 $e^{-\lambda x}\to 0$，故 $1=F(+\infty)=A+0 \implies A=1$。",
                    r"<strong>第二步：用连续性求 $B$</strong>。连续型分布函数在 $x=0$ 处连续，故 $F(0+0)=F(0)=0$，即 $A+Be^0=0 \implies 1+B=0 \implies B=-1$。",
                    r"<strong>第三步：求区间概率</strong>。连续型端点等号不影响概率，直接相减：$$P(-1\le X\lt 1)=F(1)-F(-1)=(1-e^{-\lambda})-0=1-e^{-\lambda}$$",
                ],
                r"一眼认出这其实就是指数分布 $E(\lambda)$ 的分布函数！<strong>变式</strong>：若给 $F(x)=A+B\arctan x$（$-\infty\lt x\lt+\infty$），则联立 $F(-\infty)=A-\frac{\pi}{2}B=0$ 和 $F(+\infty)=A+\frac{\pi}{2}B=1$，秒得 $A=\frac{1}{2}, B=\frac{1}{\pi}$。",
                tag="真题母题",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    r"<strong>第一大惨案：分段求 $F(x)$ 忘加前段累计值</strong>。记住每进入下一段，必须把前面所有区间的总面积加上；写完后务必把每个分段点代入左右两段检查是否相等！",
                    r"<strong>坑 2：误把 $f(x)$ 当概率，认为 $f(x)\le 1$</strong>。大错特错！比如 $U(0, 0.2)$ 的密度 $f(x)=5\gt 1$，密度只要非负且总面积为 $1$ 即可。",
                    r"<strong>坑 3：积分哑变量与上限混写</strong>。规范写法是 $F(x)=\int_{-\infty}^x f(t)\,\mathrm{d}t$（内部用 $t$，上限用 $x$），避免写 $\int_0^x f(x)\,\mathrm{d}x$ 被严谨阅卷老师扣分。",
                ],
            ),
            tip(
                "宋浩 / 余丙森速记口诀",
                r"<strong>“密度非负总积一，求 $F$ 分段要接力；三点衔接验对错，连续单点概率零，开闭区间一样算！”</strong>",
            ),
        ),
        # ==================== 2.3 ====================
        section(
            f"{p}-s3",
            "2.3 三大连续型分布：均匀、指数与正态分布",
            "核心 · 必考",
            intuition(
                "自然界和工科里出镜率最高的“三巨头”",
                [
                    r"如果说二项、泊松、几何是离散世界的“三剑客”，那么连续世界的“三巨头”就是<strong>均匀分布</strong>、<strong>指数分布</strong>和<strong>正态分布</strong>：",
                    r"① <strong>均匀分布 $U(a,b)$</strong>：公交车每 10 分钟一班，你随机走到站台，等待时间落在 $[0,10]$ 任何等长子区间内的概率完全一样——“一碗水端平”的矩形。",
                    r"② <strong>指数分布 $E(\lambda)$</strong>：银行窗口服务时长、灯泡或芯片的无故障寿命。它拥有神奇的<strong>无记忆性</strong>——只要这颗电子元件此刻还活着，它接下来还能再撑 $t$ 小时的概率，跟刚出厂的新元件完全一样！",
                    r"③ <strong>正态分布 $N(\mu,\sigma^2)$</strong>：考试成绩、人的身高、测量仪器的噪声误差——凡是大量微小随机因素叠加出来的连续量，几乎全长成那条优雅对称的“钟形曲线”。",
                ],
            ),
            principle(
                "正态曲线的几何密码与三大连续分布全景对比",
                [
                    r"<strong>正态分布 $N(\mu,\sigma^2)$ 两个参数的几何意义</strong>：$\mu$ 是对称轴（也是峰值所在），增大 $\mu$ 曲线整体向右平移；$\sigma$（标准差，注意是 $\sigma^2$ 开根号！）控制曲线的胖瘦——$\sigma$ 越小，数据越集中，曲线越<strong>高瘦</strong>；$\sigma$ 越大，数据越分散，曲线越<strong>矮胖</strong>。",
                    r"<strong>标准正态 $N(0,1)$ 与 $3\sigma$ 原则</strong>：标准正态的密度记 $\varphi(x)=\frac{1}{\sqrt{2\pi}}e^{-x^2/2}$，分布函数记 $\Phi(x)$。对任意正态 $N(\mu,\sigma^2)$，落在 $(\mu-\sigma,\mu+\sigma)$ 内的概率约 $68.27\%$，落在 $(\mu-2\sigma,\mu+2\sigma)$ 内约 $95.45\%$，落在 $(\mu-3\sigma,\mu+3\sigma)$ 内高达 $99.73\%$（小概率临界依据）。",
                ],
            ),
            diagram(
                "正态分布钟形曲线与标准化平移压缩示意图",
                r"""                      f(x) ↑  (峰值 = 1 / (√(2π)·σ))
                           |            _.---._
                           |          .'   |   '.
                           |        .'     |     '.
                           |      .'  68.3%|       '.
                           |    .'  |      |      |  '.
                           |__.'____|______|______|____'.__► x
                              μ-2σ μ-σ     μ     μ+σ  μ+2σ
                                           ↓  标准化 Z = (X - μ) / σ
                                    Z ~ N(0, 1)，对称轴归 0，宽度归 1
        对称查表铁律: Φ(-x) = 1 - Φ(x)     对称区间: P(|Z| ≤ c) = 2Φ(c) - 1""",
                r"牢记：所有一般正态分布的概率计算，全部通过 $Z=\frac{X-\mu}{\sigma}$ 翻译成查标准正态 $\Phi$ 表！",
            ),
            table(
                ["连续模型", "记号", "概率密度 $f(x)$", "分布函数 $F(x)$ / 尾概率", "最核心考点"],
                [
                    ["<strong>均匀分布</strong>", r"$U(a,b)$", r"$\dfrac{1}{b-a}\;(a\lt x\lt b)$", r"$\dfrac{x-a}{b-a}\;(a\le x\lt b)$", "区间概率 = 子区间长度 / 总长度"],
                    ["<strong>指数分布</strong>", r"$E(\lambda)\;(\lambda\gt 0)$", r"$\lambda e^{-\lambda x}\;(x\gt 0)$", r"$F(x)=1-e^{-\lambda x}$；<strong>尾概率 $P(X\gt x)=e^{-\lambda x}$</strong>", "无记忆性、电子元件寿命串并联"],
                    ["<strong>正态分布</strong>", r"$N(\mu,\sigma^2)$", r"$\dfrac{1}{\sqrt{2\pi}\sigma}e^{-\frac{(x-\mu)^2}{2\sigma^2}}$", r"$F(x)=\Phi\!\left(\dfrac{x-\mu}{\sigma}\right)$", "标准化查表、配方识参、比较大小"],
                ],
            ),
            formula(
                "三大核心计算公式（闭眼都能写出来！）",
                [
                    r"<strong>指数分布尾概率与无记忆性</strong>（对任意 $s\gt 0, t\gt 0$）：$$P(X\gt x)=e^{-\lambda x}\;(x\gt 0),\qquad P(X\gt s+t\mid X\gt s)=P(X\gt t)=e^{-\lambda t}$$",
                    r"<strong>正态分布标准化区间公式</strong>（若 $X\sim N(\mu,\sigma^2)$）：$$P(a\lt X\le b)=\Phi\left(\frac{b-\mu}{\sigma}\right)-\Phi\left(\frac{a-\mu}{\sigma}\right)$$",
                    r"<strong>标准正态对称化简双绝招</strong>：$$\Phi(-x)=1-\Phi(x),\qquad P(|X-\mu|\le c\sigma)=P(|Z|\le c)=2\Phi(c)-1$$",
                ],
            ),
            derivation(
                "一步步推导指数分布无记忆性与一般正态分布的标准化公式",
                [
                    r"<strong>推导指数分布尾概率与无记忆性</strong>：对 $x\gt 0$，$P(X\gt x)=\int_x^{+\infty}\lambda e^{-\lambda t}\,\mathrm{d}t=\left[-e^{-\lambda t}\right]_x^{+\infty}=e^{-\lambda x}$。由条件概率定义，且 $\{X\gt s+t\}\subset\{X\gt s\}$，有：$$P(X\gt s+t\mid X\gt s)=\frac{P(X\gt s+t,\; X\gt s)}{P(X\gt s)}=\frac{P(X\gt s+t)}{P(X\gt s)}=\frac{e^{-\lambda(s+t)}}{e^{-\lambda s}}=e^{-\lambda t}=P(X\gt t)$$",
                    r"<strong>推导正态分布标准化公式</strong>：设 $X\sim N(\mu,\sigma^2)$，求 $F(x)=\int_{-\infty}^x \frac{1}{\sqrt{2\pi}\sigma}e^{-\frac{(t-\mu)^2}{2\sigma^2}}\,\mathrm{d}t$。作线性换元 $u=\frac{t-\mu}{\sigma}$，则 $t=\mu+\sigma u$，$\mathrm{d}t=\sigma\,\mathrm{d}u$，积分上限变为 $\frac{x-\mu}{\sigma}$，代入约去 $\sigma$：$$F(x)=\int_{-\infty}^{\frac{x-\mu}{\sigma}}\frac{1}{\sqrt{2\pi}}e^{-\frac{u^2}{2}}\,\mathrm{d}u=\Phi\left(\frac{x-\mu}{\sigma}\right)$$ 由此立得 $P(a\lt X\le b)=F(b)-F(a)=\Phi\left(\frac{b-\mu}{\sigma}\right)-\Phi\left(\frac{a-\mu}{\sigma}\right)$。",
                ],
            ),
            example(
                "指数分布无记忆性 + 元件寿命与伯努利联动（25–26 / 24–25 真题双拼）",
                r"（1）设 $X\sim E(\lambda)$，已知 $P(X\gt 1)=3P(X\gt 2)$，求 $P(X\gt 3)$；（2）某仪器装有 $3$ 只独立工作的同型号元件，每只寿命（小时）服从指数分布 $f(x)=\frac{1}{600}e^{-x/600}\;(x\gt 0)$，求在最初 $600$ 小时内至少有 $2$ 只元件正常工作的概率。",
                r"第（1）问用尾概率 $P(X\gt x)=e^{-\lambda x}$ 秒算，不要去求 $\lambda$ 数值，直接把 $e^{-\lambda}$ 当整体！第（2）问“先由指数分布算单只正常概率 $p$，再对 $3$ 只元件套伯努利分布”是本校最爱的跨章联动题！",
                [
                    r"<strong>求解第（1）问</strong>：记 $q=e^{-\lambda}=P(X\gt 1)$，则 $P(X\gt 2)=e^{-2\lambda}=q^2$，$P(X\gt 3)=q^3$。由已知 $q=3q^2$ 且 $q\gt 0$，秒解得 $q=\dfrac{1}{3}$。故：$$P(X\gt 3)=q^3=\left(\frac{1}{3}\right)^3=\frac{1}{27}$$",
                    r"<strong>求解第（2）问</strong>：单只元件在 $600$ 小时内正常工作即“寿命超过 $600$ 小时”，由尾概率公式得：$$p=P(X\gt 600)=e^{-\frac{1}{600}\times 600}=e^{-1}$$ 设 $Y$ 为 $3$ 只独立元件中在 $600$ 小时内正常工作的只数，则 $Y\sim B(3, e^{-1})$。所求概率为：$$P(Y\ge 2)=\binom{3}{2}p^2(1-p)+\binom{3}{3}p^3 = 3e^{-2}(1-e^{-1})+e^{-3}=3e^{-2}-2e^{-3}$$",
                ],
                r"检验第（1）问也可直接由无记忆性写 $P(X\gt 2)=P(X\gt 1)P(X\gt 1)=q^2$，一气呵成！注意第（2）问中参数 $\lambda=\frac{1}{600}$，千万别把 $600$ 当成 $\lambda$！",
                tag="真题母题",
            ),
            example(
                "正态分布配方识参 + 标准化逆推与比较大小（24–25 / 23–24 真题同款）",
                r"（1）某连续型随机变量密度为 $f(x)=\dfrac{1}{\sqrt{\pi}}e^{-x^2+2x-1}$，一眼读出其服从的正态分布 $N(\mu,\sigma^2)$；（2）设考生成绩 $X\sim N(72,\sigma^2)$，已知 $96$ 分以上的考生占 $2.28\%$，求成绩在 $60$ 分至 $84$ 分之间的概率。（参考：$\Phi(2)=0.9772,\; \Phi(1)=0.8413$）",
                r"第（1）问把指数部分配成 $-\frac{(x-\mu)^2}{2\sigma^2}$ 即可直接对号入座；第（2）问先用已知右尾概率反查标准正态分位点求 $\sigma$，再标准化求区间概率！",
                [
                    r"<strong>求解第（1）问</strong>：配方指数部分：$-x^2+2x-1=-(x-1)^2=-\dfrac{(x-1)^2}{2\cdot(1/2)}$。对照正态密度 $\frac{1}{\sqrt{2\pi}\sigma}e^{-\frac{(x-\mu)^2}{2\sigma^2}}$，得 $\mu=1,\; \sigma^2=\dfrac{1}{2}$，检验系数 $\frac{1}{\sqrt{2\pi}\cdot\frac{1}{\sqrt{2}}}=\frac{1}{\sqrt{\pi}}$ 完全吻合！故 $X\sim N\left(1,\dfrac{1}{2}\right)$。",
                    r"<strong>求解第（2）问第一步：反求 $\sigma$</strong>。由题意 $P(X\gt 96)=0.0228$，标准化得：$$1-\Phi\left(\frac{96-72}{\sigma}\right)=0.0228 \implies \Phi\left(\frac{24}{\sigma}\right)=0.9772=\Phi(2)$$ 由 $\Phi$ 严格单调递增得 $\frac{24}{\sigma}=2 \implies \sigma=12$。",
                    r"<strong>求解第（2）问第二步：求 $P(60\lt X\lt 84)$</strong>。代入 $\mu=72,\sigma=12$：$$P(60\lt X\lt 84)=\Phi\left(\frac{84-72}{12}\right)-\Phi\left(\frac{60-72}{12}\right)=\Phi(1)-\Phi(-1)=2\Phi(1)-1=2\times 0.8413-1=0.6826$$",
                ],
                r"<strong>高频选择题技巧</strong>（22–23 概统真题）：比较 $X_1\sim N(0,1), X_2\sim N(0,4), X_3\sim N(5,9)$ 落在 $[-2,2]$ 的概率大小——全部标准化后比较标准正态区间长度和中心偏离度：$X_1$ 是 $[-2,2]$（最宽且居中，最大），$X_2$ 是 $[-1,1]$（居中但窄），$X_3$ 是 $[-\frac{7}{3},-1]$（偏到左尾，最小），秒得 $p_1\gt p_2\gt p_3$！",
                tag="真题母题",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    r"<strong>第一致命错误：$N(\mu,\sigma^2)$ 第二个数当成标准差！</strong>记住括号里第二个数永远是<strong>方差 $\sigma^2$</strong>！遇到 $N(1,4)$ 时分母除的是 $\sigma=2$ 不是 $4$；遇到 $N(54.8, 100)$ 时分母除的是 $\sigma=10$ 不是 $100$！",
                    r"<strong>坑 2：指数分布参数 $\lambda$ 与均值 $1/\lambda$ 倒置</strong>。看到密度 $\frac{1}{5}e^{-x/5}$，参数 $\lambda=\frac{1}{5}$ 而平均等待时间是 $5$；部分旧教材写作 $E(\theta)$ 其中 $\theta$ 为均值，考试务必以题干给出的密度公式为准！",
                    r"<strong>坑 3：查表负号算反</strong>。$\Phi(-1.5)=1-\Phi(1.5)$，绝不是 $-\Phi(1.5)$（分布函数值永远非负！）。",
                ],
            ),
            tip(
                "宋浩 / 余丙森速记口诀",
                r"<strong>“均匀算长度比，指数尾记 $e^{-\lambda x}$ 无记忆；正态遇题标准化，减均值、除标准差（先开方！），负号一减 $\Phi$，对称二倍减一！”</strong>",
            ),
        ),
        # ==================== 2.4 ====================
        section(
            f"{p}-s4",
            "2.4 一维随机变量函数的分布 $Y=g(X)$",
            "压轴 · 必考",
            intuition(
                "输入信号经过一个黑盒子函数 $g(X)$，输出的概率分布怎么变？",
                [
                    r"在电子电路和物理实验里，我们经常知道输入电压 $X$ 的分布，想求放大器输出 $Y=2X+1$、或者平方律检波器功率 $Y=X^2$、或者指数增益 $Y=e^X$ 的概率密度。",
                    r"千万不能天真地把 $f_X(x)$ 里的 $x$ 直接换成 $g^{-1}(y)$ 就完事！因为函数 $g(x)$ 会把数轴<strong>拉伸或压缩</strong>（比如 $Y=2X$ 把长度拉宽了 $2$ 倍，为了让总面积依然保持为 $1$，高度就必须压低一半，乘上伸缩因子 $\frac{1}{2}$！）；如果函数还不是单调的（比如 $Y=X^2$ 把正负两半折到了一起），那两边折叠过来的面积还得<strong>相加</strong>！",
                ],
            ),
            principle(
                "两大解法：万能分布函数法 vs 单调公式法",
                [
                    r"<strong>方法一：万能分布函数法（任何函数通吃，非单调函数唯一正道！）</strong>。严格走四步：① 先由 $X$ 的范围定出 $Y=g(X)$ 的有效值域；② 写出 $F_Y(y)=P(Y\le y)=P(g(X)\le y)$；③ 解不等式把事件转化为 $X$ 的区间，用 $F_X$ 表示；④ 两边对 $y$ 求导得 $f_Y(y)=F_Y'(y)$（值域外写 $0$）。",
                    r"<strong>方法二：单调公式法（仅限 $g(x)$ 严格单调且可导！）</strong>。若 $y=g(x)$ 严格递增或严格递减，反函数 $x=h(y)$ 存在且可导，直接套用 $f_Y(y)=f_X(h(y))|h'(y)|$，但<strong>必须标出 $y$ 的新值域</strong>！",
                    r"<strong>正态线性不变性（秒杀结论）</strong>：若 $X\sim N(\mu,\sigma^2)$，则对任意常数 $a\neq 0$ 与 $b$，线性函数 $Y=aX+b$ 仍然服从正态分布：$Y\sim N(a\mu+b,\; a^2\sigma^2)$！",
                ],
            ),
            diagram(
                "单调一一映射 vs 非单调抛物线双支折叠示意图",
                r"""  [情况 A: 严格单调 Y = e^X]             [情况 B: 非单调 Y = X² (y > 0)]
   x ∈ (0, +∞)  ──一一映射──►  y ∈ (1, +∞)      x 轴上正负两支同时塌落到 y 轴!
   X ≤ ln y     <=========>   e^X ≤ y           -√y ≤ X ≤ +√y  <===>  X² ≤ y
   f_Y(y) = f_X(ln y)·|(ln y)'|                 F_Y(y) = F_X(√y) - F_X(-√y)
          = f_X(ln y) / y   (y > 1)             求导 => f_Y(y) = [f_X(√y)+f_X(-√y)] / (2√y)""",
                r"看懂“双支折叠”后，面对 $Y=X^2$、$Y=X^2+1$、$Y=|X|$ 永远不会漏掉负半支！",
            ),
            table(
                ["常见函数 $Y=g(X)$", "单调性", "推荐方法", "最终密度公式（别忘定 $y$ 范围！）"],
                [
                    [r"$Y=aX+b\;(a\neq 0)$", "严格单调", "公式法", r"$f_Y(y)=\dfrac{1}{|a|}f_X\!\left(\dfrac{y-b}{a}\right)$"],
                    [r"$Y=e^X$", "严格递增", "公式法 / 分布函数法", r"$f_Y(y)=\dfrac{1}{y}f_X(\ln y)$（若 $X\gt 0$ 则 $y\gt 1$！）"],
                    [r"$Y=X^2$", "<strong>非单调</strong>", "<strong>必用分布函数法</strong>", r"$y\gt 0$ 时 $f_Y(y)=\dfrac{1}{2\sqrt{y}}[f_X(\sqrt{y})+f_X(-\sqrt{y})]$"],
                    [r"$Y=X^2+1$", "<strong>非单调</strong>", "<strong>必用分布函数法</strong>", r"$y\gt 1$ 时 $f_Y(y)=\dfrac{1}{2\sqrt{y-1}}[f_X(\sqrt{y-1})+f_X(-\sqrt{y-1})]$"],
                ],
            ),
            formula(
                "单调公式法与分布函数法核心公式",
                [
                    r"<strong>单调公式法</strong>（设 $g(x)$ 在 $X$ 的取值区间 $(\alpha,\beta)$ 上严格单调，反函数 $x=h(y)$ 具有连续导数）：$$f_Y(y)=\begin{cases}f_X(h(y))\,|h'(y)|, & y\in(y_{\min}, y_{\max}),\\ 0, & \text{其他}.\end{cases}$$",
                    r"<strong>分布函数法快捷求导技巧</strong>：写出 $F_Y(y)=F_X(b(y))-F_X(a(y))$ 后，<strong>不要急着把 $F_X$ 积分算出来</strong>！直接利用链式法则对 $y$ 求导：$$f_Y(y)=F_Y'(y)=f_X(b(y))\cdot b'(y)-f_X(a(y))\cdot a'(y)$$ 省去一整步繁琐积分，又快又准！",
                ],
            ),
            derivation(
                "一步步严格推导单调公式法（重点看绝对值怎么来）",
                [
                    r"<strong>情形 1：$g(x)$ 严格递增</strong>（$h'(y)\gt 0$）。对任意 $y\in(y_{\min},y_{\max})$，不等式 $g(X)\le y$ 等价于 $X\le h(y)$，故 $F_Y(y)=P(X\le h(y))=F_X(h(y))$。两边对 $y$ 链式求导：$$f_Y(y)=F_X'(h(y))\cdot h'(y)=f_X(h(y))h'(y)=f_X(h(y))|h'(y)|$$",
                    r"<strong>情形 2：$g(x)$ 严格递减</strong>（$h'(y)\lt 0$）。此时两边套反函数 $h$ 会使不等号<strong>反向</strong>：$g(X)\le y \iff X\ge h(y)$！于是 $F_Y(y)=P(X\ge h(y))=1-F_X(h(y))$。两边对 $y$ 求导：$$f_Y(y)=-F_X'(h(y))\cdot h'(y)=f_X(h(y))\cdot(-h'(y))=f_X(h(y))|h'(y)|$$",
                    r"<strong>结论统一</strong>：因为递减时 $h'(y)\lt 0$，$-h'(y)$ 恰好就是 $|h'(y)|$！所以增减两种情形完美统一为一个公式 $f_X(h(y))|h'(y)|$，且保证密度永远非负！",
                ],
            ),
            example(
                "非单调函数 $Y=X^2+1$ 压轴母题（24–25 A 卷 10 分计算原题同款）",
                r"设随机变量 $X$ 的概率密度函数为 $$f_X(x)=\begin{cases}kx^2, & -1\lt x\lt 1,\\ 0, & \text{其他}.\end{cases}$$ 求：（1）常数 $k$；（2）随机变量 $Y=X^2+1$ 的概率密度函数 $f_Y(y)$。",
                r"看到 $Y=X^2+1$ 立刻警铃大作——这是<strong>非单调函数</strong>，绝不可直接套单调公式法！老老实实用分布函数法：先由 $-1\lt x\lt 1$ 锁定 $1\le y\lt 2$，再反解双支 $-\sqrt{y-1}\le X\le\sqrt{y-1}$！",
                [
                    r"<strong>（1）利用规范性求 $k$</strong>：$$1=\int_{-1}^1 kx^2\,\mathrm{d}x = k\left[\frac{x^3}{3}\right]_{-1}^1 = \frac{2}{3}k \implies k=\frac{3}{2}$$",
                    r"<strong>（2）先定 $Y$ 的有效范围</strong>。当 $x\in(-1,1)$ 时，$x^2\in[0,1)$，因此 $y=x^2+1\in[1,2)$。当 $y\le 1$ 时 $F_Y(y)=0$；当 $y\ge 2$ 时 $F_Y(y)=1$。",
                    r"<strong>（3）在 $1\lt y\lt 2$ 内写分布函数并链式求导</strong>：$$F_Y(y)=P(X^2+1\le y)=P(X^2\le y-1)=P\left(-\sqrt{y-1}\le X\le \sqrt{y-1}\right)=F_X(\sqrt{y-1})-F_X(-\sqrt{y-1})$$ 两边直接对 $y$ 求导（链式法则注意负号求导变正号！）：$$f_Y(y)=f_X(\sqrt{y-1})\cdot\frac{1}{2\sqrt{y-1}} - f_X(-\sqrt{y-1})\cdot\left(-\frac{1}{2\sqrt{y-1}}\right)$$ 因 $f_X(x)=\frac{3}{2}x^2$ 在 $(-\sqrt{y-1},\sqrt{y-1})\subset(-1,1)$ 内满足 $f_X(\pm\sqrt{y-1})=\frac{3}{2}(y-1)$，代入得：$$f_Y(y)=\frac{3}{2}(y-1)\cdot\frac{1}{2\sqrt{y-1}}+\frac{3}{2}(y-1)\cdot\frac{1}{2\sqrt{y-1}}=\frac{3}{2}\sqrt{y-1}$$",
                    r"<strong>（4）规范写出最终分段密度</strong>：$$f_Y(y)=\begin{cases}\dfrac{3}{2}\sqrt{y-1}, & 1\lt y\lt 2,\\ 0, & \text{其他}.\end{cases}$$",
                ],
                r"<strong>必做规范性验算</strong>：$\int_1^2 \frac{3}{2}(y-1)^{1/2}\,\mathrm{d}y=\left[(y-1)^{3/2}\right]_1^2 = 1-0 = 1$！如果漏了负半支，积分出来会是 $\frac{1}{2}$，一眼就能抓出 bug！",
                tag="压轴真题",
            ),
            example(
                "单调函数 $Y=e^X$ 与递减函数 $Y=1-2X$ 双演练（25–26 / 18–19 真题同款）",
                r"（1）设 $X\sim E(1)$，即 $f_X(x)=e^{-x}\;(x\gt 0)$，求 $Y=e^X$ 的概率密度 $f_Y(y)$；（2）设 $f_X(x)=2(1-x)\;(0\lt x\lt 1)$，求 $Y=1-2X$ 的概率密度 $f_Y(y)$。",
                r"两题都是严格单调函数，用公式法三行秒杀——但请睁大眼睛紧盯两处经典陷阱：① 第（1）问 $x\gt 0\Rightarrow y=e^x\gt 1$（<strong>不是 $y\gt 0$！</strong>）；② 第（2）问斜率为 $-2$ 严格递减，求导后必须加<strong>绝对值</strong>！",
                [
                    r"<strong>求解第（1）问（公式法）</strong>：$y=e^x$ 在 $x\gt 0$ 上严格递增，值域为 $y\in(1,+\infty)$；反函数 $x=h(y)=\ln y$，导数 $h'(y)=\dfrac{1}{y}\gt 0$。代入公式法：$$f_Y(y)=f_X(\ln y)\cdot\frac{1}{y}=e^{-\ln y}\cdot\frac{1}{y}=\frac{1}{y^2}\qquad (y\gt 1)$$ 写全分段形式：$f_Y(y)=\dfrac{1}{y^2}\;(y\gt 1)$，其他为 $0$。（分布函数法互验：$y\gt 1$ 时 $F_Y(y)=P(X\le\ln y)=1-e^{-\ln y}=1-\frac{1}{y}$，求导得 $\frac{1}{y^2}$，完美一致！）",
                    r"<strong>求解第（2）问（递减函数加绝对值）</strong>：$y=1-2x$ 在 $x\in(0,1)$ 上严格递减，代入两端点 $x=0\Rightarrow y=1,\; x=1\Rightarrow y=-1$，故值域为 $y\in(-1,1)$。反函数 $x=h(y)=\dfrac{1-y}{2}$，导数 $|h'(y)|=\left|-\dfrac{1}{2}\right|=\dfrac{1}{2}$。代入公式法：$$f_Y(y)=f_X\!\left(\frac{1-y}{2}\right)\cdot\frac{1}{2}=2\left(1-\frac{1-y}{2}\right)\cdot\frac{1}{2}=\frac{1+y}{2}\qquad (-1\lt y\lt 1)$$ 其他为 $0$。",
                ],
                r"两题均做规范性秒验：① $\int_1^{+\infty} y^{-2}\,\mathrm{d}y=\left[-y^{-1}\right]_1^{+\infty}=1$；② $\int_{-1}^1 \frac{1+y}{2}\,\mathrm{d}y=\frac{1}{2}\times 2\times 1=1$！若第（1）问误写范围 $y\gt 0$，则 $\int_0^\infty y^{-2}\,\mathrm{d}y=\infty$ 立刻穿帮！",
                tag="真题母题",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    r"<strong>坑 1：非单调硬套单调公式</strong>。凡是 $X^2, |X|, \sin X$ 等非单调函数，一律老老实实用分布函数法，切忌偷懒套公式漏掉另一支！",
                    r"<strong>坑 2：算完 $f_Y(y)$ 忘写值域范围或写错边界</strong>。$X\gt 0 \Rightarrow e^X\gt 1$，把范围写成 $y\gt 0$ 至少扣 3 分；每做完一道函数分布题，强烈建议花 5 秒心算 $\int f_Y(y)\,\mathrm{d}y=1$，能抓住 $99\%$ 的计算与范围错误！",
                    r"<strong>坑 3：递减函数漏加绝对值</strong>。如 $Y=1-2X$ 或 $Y=-X$，忘了 $|h'(y)|$ 会算出负密度，一眼违背非负性。",
                ],
            ),
            tip(
                "宋浩 / 余丙森速记口诀",
                r"<strong>“先看单调不单调：单调公式反解导，绝对值来别忘掉；非单调走分布法，反解双支再链导；最后定域写其他，积分为一保满分！”</strong>",
            ),
        ),
    ]
