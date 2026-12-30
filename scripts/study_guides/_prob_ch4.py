# -*- coding: utf-8 -*-
"""第4章 随机变量的数字特征（4讲零基础精讲，供概率论与概率论与数理统计共用）。"""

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


def build_ch4(prefix: str = "prob") -> list[dict]:
    p = f"{prefix}-ch3"
    return [
        # ==================== 4.1 ====================
        section(
            f"{p}-s1",
            "4.1 数学期望 $E(X)$、函数期望与线性性质",
            "核心 · 必考",
            intuition(
                "分布是全景照片，数字特征是核心体检指标",
                [
                    r"前三章我们费尽心思求出了分布律和概率密度，它们像一张完整的 X 光片，包含了随机变量的全部信息。但在现实决策里，老板通常不看整条密度曲线，他只问两个最关键的体检指标：“平均每天能赚多少钱？”（<strong>数学期望 $E(X)$</strong>）以及“每天收益波动大不大？”（<strong>方差 $D(X)$</strong>）。",
                    r"<strong>数学期望 $E(X)$</strong> 听起来像“心里期望发生的事”，其实它是严格的<strong>概率加权平均值</strong>——把每个可能取值乘上它出现的概率再求和（或积分）。从物理学角度看，如果你在数轴的 $x_k$ 处挂上质量为 $p_k$ 的砝码，数学期望 $E(X)$ 正好是这根细杆的<strong>物理重心</strong>！",
                ],
            ),
            principle(
                "数学期望、无意识统计学家法则与线性性",
                [
                    r"<strong>绝对收敛前提</strong>：无穷级数 $\sum |x_k|p_k\lt +\infty$ 或反常积分 $\int_{-\infty}^{+\infty}|x|f(x)\,\mathrm{d}x\lt +\infty$ 收敛时，数学期望才存在（例如柯西分布的数学期望不存在）。",
                    r"<strong>函数期望公式（免求新分布的神技！）</strong>：如果题目已知 $X$ 的分布，想求 $E[g(X)]$（如 $E(\sin X), E(e^{-2X}), E(X^2)$），<strong>完全不需要先费劲求 $Y=g(X)$ 的密度</strong>！直接把求和/积分里的 $x$ 换成 $g(x)$ 即可！二维函数 $E[g(X,Y)]$ 同理！",
                    r"<strong>期望线性性（无敌免检条款）</strong>：$E(aX+bY+c)=aE(X)+bE(Y)+c$ <strong>完全不需要 $X$ 与 $Y$ 相互独立</strong>！哪怕 $X$ 和 $Y$ 高度纠缠，和的期望永远等于期望的和！但乘法公式 $E(XY)=E(X)E(Y)$ <strong>必须要求 $X,Y$ 独立（或不相关）</strong>才成立！",
                ],
            ),
            table(
                ["常见分布（全书必背总表！）", "记号", "期望 $E(X)$", "方差 $D(X)$", "二阶矩 $E(X^2)=D(X)+E^2(X)$"],
                [
                    ["0–1 分布", r"$B(1,p)$", r"$p$", r"$p(1-p)$", r"$p$"],
                    ["<strong>二项分布</strong>", r"$B(n,p)$", r"$np$", r"$np(1-p)$", r"$np(1-p)+n^2p^2$"],
                    ["<strong>泊松分布</strong>", r"$P(\lambda)$", r"$\lambda$", r"$\lambda$", r"$\lambda+\lambda^2$（<strong>超高频！</strong>）"],
                    ["<strong>几何分布</strong>（首次成功次数）", r"$G(p)$", r"$\dfrac{1}{p}$", r"$\dfrac{1-p}{p^2}$", r"$\dfrac{2-p}{p^2}$"],
                    ["<strong>均匀分布</strong>", r"$U(a,b)$", r"$\dfrac{a+b}{2}$", r"$\dfrac{(b-a)^2}{12}$", r"$\dfrac{a^2+ab+b^2}{3}$"],
                    [r"<strong>指数分布</strong>（密度 $\lambda e^{-\lambda x}$）", r"$E(\lambda)$", r"$\dfrac{1}{\lambda}$", r"$\dfrac{1}{\lambda^2}$", r"$\dfrac{2}{\lambda^2}$"],
                    ["<strong>正态分布</strong>", r"$N(\mu,\sigma^2)$", r"$\mu$", r"$\sigma^2$", r"$\sigma^2+\mu^2$"],
                ],
            ),
            formula(
                "数学期望定义、函数期望与四大运算性质",
                [
                    r"<strong>定义与函数期望</strong>：$$\text{离散: } E[g(X)]=\sum_k g(x_k)p_k,\qquad \text{连续: } E[g(X)]=\int_{-\infty}^{+\infty} g(x)f(x)\,\mathrm{d}x$$",
                    r"<strong>二维函数期望</strong>：$$E[g(X,Y)]=\iint_{\mathbb{R}^2} g(x,y)f(x,y)\,\mathrm{d}x\mathrm{d}y$$",
                    r"<strong>四大运算性质</strong>：① $E(c)=c$；② $E(aX+b)=aE(X)+b$；③ <strong>加法无条件成立</strong> $E(X+Y)=E(X)+E(Y)$；④ <strong>独立乘法</strong>：若 $X,Y$ 独立，则 $E(XY)=E(X)E(Y)$。",
                ],
            ),
            derivation(
                "一步步证明加法无条件线性性、独立乘法性质与泊松分布期望",
                [
                    r"<strong>证明 $E(X+Y)=E(X)+E(Y)$ 无需独立</strong>（以连续型为例）：直接套用二维函数期望公式并拆分积分：$$E(X+Y)=\iint_{\mathbb{R}^2}(x+y)f(x,y)\,\mathrm{d}x\mathrm{d}y=\int_{-\infty}^{+\infty}x\underbrace{\left(\int_{-\infty}^{+\infty}f(x,y)\,\mathrm{d}y\right)}_{f_X(x)}\mathrm{d}x+\int_{-\infty}^{+\infty}y\underbrace{\left(\int_{-\infty}^{+\infty}f(x,y)\,\mathrm{d}x\right)}_{f_Y(y)}\mathrm{d}y=E(X)+E(Y)$$ 全程只用了边缘密度定义，根本没动用独立性！",
                    r"<strong>证明独立时 $E(XY)=E(X)E(Y)$</strong>：独立性保证 $f(x,y)=f_X(x)f_Y(y)$，故二重积分直接拆成两个单积分相乘：$$E(XY)=\iint xyf_X(x)f_Y(y)\,\mathrm{d}x\mathrm{d}y=\left(\int xf_X(x)\,\mathrm{d}x\right)\left(\int yf_Y(y)\,\mathrm{d}y\right)=E(X)E(Y)$$",
                    r"<strong>手推泊松分布 $P(\lambda)$ 的期望</strong>：由于 $k=0$ 项为 $0$，从 $k=1$ 开始提取一个 $\lambda$ 并约去 $k$：$$E(X)=\sum_{k=0}^\infty k\frac{\lambda^k}{k!}e^{-\lambda}=\lambda e^{-\lambda}\sum_{k=1}^\infty \frac{\lambda^{k-1}}{(k-1)!}\xlongequal{m=k-1}\lambda e^{-\lambda}\sum_{m=0}^\infty\frac{\lambda^m}{m!}=\lambda e^{-\lambda}\cdot e^\lambda = \lambda$$",
                ],
            ),
            example(
                "停时射击奖金建模 + 二维函数期望（22–23 概统 & 24–25 概率论真题双拼）",
                r"（1）某射手有 $4$ 次机会射击目标，每射一次付费 $10$ 元。若击中即得奖金 $100$ 元并停止游戏；若 $4$ 次全未中则游戏停止且需付罚款 $100$ 元。每次独立命中率为 $0.3$，求他在此游戏中的净收益期望；（2）已知 $X,Y$ 独立同分布且 $X\sim U[0,\pi]$，求 $E(\sin X+XY)$。",
                r"第（1）问先列出净收益 $W$ 的全部 $5$ 种可能结果（第 1,2,3,4 次首中，以及 4 次全脱靶），别忘了扣除已付出的射击次数费用！第（2）问直接拆线性性 + 独立乘法，根本不用算二重积分！",
                [
                    r"<strong>求解第（1）问</strong>：记净收益为 $W$（单位：元），单次命中 $p=0.3$，脱靶 $q=0.7$：<ul><li>第 1 次击中：收费 $10$、获奖 $100\Rightarrow W=90$，概率 $0.3$；</li><li>第 2 次击中：收费 $20$、获奖 $100\Rightarrow W=80$，概率 $0.7\times 0.3=0.21$；</li><li>第 3 次击中：收费 $30$、获奖 $100\Rightarrow W=70$，概率 $0.7^2\times 0.3=0.147$；</li><li>第 4 次击中：收费 $40$、获奖 $100\Rightarrow W=60$，概率 $0.7^3\times 0.3=0.1029$；</li><li>$4$ 次全未中：收费 $40$ + 罚款 $100\Rightarrow W=-140$，概率 $0.7^4=0.2401$。</li></ul> 验算概率和：$0.3+0.21+0.147+0.1029+0.2401=1$！计算净收益期望：$$E(W)=90(0.3)+80(0.21)+70(0.147)+60(0.1029)-140(0.2401)=27+16.8+10.29+6.174-33.614=26.65\text{（元）}$$",
                    r"<strong>求解第（2）问</strong>：由线性性与独立乘法直接拆开：$$E(\sin X+XY)=E(\sin X)+E(X)E(Y)$$ 分别秒算两项：<ul><li>$E(\sin X)=\int_0^\pi \sin x\cdot\frac{1}{\pi}\,\mathrm{d}x=\frac{1}{\pi}[-\cos x]_0^\pi=\dfrac{2}{\pi}$；</li><li>由均匀分布公式 $E(X)=E(Y)=\dfrac{0+\pi}{2}=\dfrac{\pi}{2}$，故 $E(X)E(Y)=\dfrac{\pi^2}{4}$。</li></ul> 合并得：$E(\sin X+XY)=\dfrac{2}{\pi}+\dfrac{\pi^2}{4}$。",
                ],
                r"第（1）问还可用<strong>巧妙拆解法</strong>互验：净收益 = 奖金期望 $-$ 罚款期望 $-$ 射击费期望！至少中一次概率 $1-0.7^4=0.7599$，奖罚期望 $100(0.7599)-100(0.2401)=51.98$；射击次数期望 $1\cdot 0.3+2\cdot 0.21+3\cdot 0.147+4\cdot(0.1029+0.2401)=2.533$，费用 $25.33$；相减 $51.98-25.33=26.65$ 元，分毫不差！",
                tag="压轴真题",
            ),
            example(
                "阶梯分布函数求期望 + 泊松多项式期望秒解参数（24–25 / 22–23 填空真题）",
                r"（1）设 $X$ 的分布函数为 $F(x)=\begin{cases}0, & x\lt 1,\\ 0.4, & 1\le x\lt 3,\\ 1, & x\ge 3,\end{cases}$ 求 $E(X)$；（2）设 $X\sim P(\lambda)$，且 $E[(X-1)(X-2)]=1$，求 $\lambda$。",
                r"第（1）问看到阶梯分布函数，先读取每个跳跃点的高度差（跃度）还原分布律！第（2）问把括号展开，用泊松分布的 $E(X)=\lambda,\; E(X^2)=\lambda+\lambda^2$ 一秒化为简单方程！",
                [
                    r"<strong>求解第（1）问</strong>：分布函数只在 $x=1$ 和 $x=3$ 处跳跃：<ul><li>$P(X=1)=F(1)-F(1-0)=0.4-0=0.4$；</li><li>$P(X=3)=F(3)-F(3-0)=1-0.4=0.6$。</li></ul> 故 $E(X)=1\times 0.4 + 3\times 0.6 = 2.2$。",
                    r"<strong>求解第（2）问</strong>：先展开再取期望：$$E[(X-1)(X-2)]=E(X^2-3X+2)=E(X^2)-3E(X)+2=1$$ 对 $X\sim P(\lambda)$，套用 $E(X)=\lambda$ 与 $E(X^2)=D(X)+[E(X)]^2=\lambda+\lambda^2$ 代入：$$(\lambda+\lambda^2)-3\lambda+2=1 \implies \lambda^2-2\lambda+1=0 \implies (\lambda-1)^2=0 \implies \lambda=1$$",
                ],
                r"顺带秒解 23–24 B 卷填空题：若连续型 $F(x)=x^3\;(0\le x\lt 1)$，先求导得密度 $f(x)=3x^2\;(0\lt x\lt 1)$，再算 $E(X)=\int_0^1 x\cdot 3x^2\,\mathrm{d}x=\frac{3}{4}$！千万别直接拿 $F(x)$ 去乘 $x$ 积分！",
                tag="真题母题",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    r"<strong>坑 1：把分布函数 $F(x)$ 当密度 $f(x)$ 拿去积分求期望</strong>。连续型必须先求导 $f(x)=F'(x)$ 再算 $\int xf(x)\,\mathrm{d}x$；离散阶梯型必须取跃度 $p_k=F(x_k)-F(x_k-0)$！",
                    r"<strong>坑 2：无条件把 $E(XY)$ 拆成 $E(X)E(Y)$</strong>。只有题干明确“$X,Y$ 相互独立”（或“不相关”）时才能拆！而加法 $E(X+Y)=E(X)+E(Y)$ 永远能拆！",
                    r"<strong>坑 3：期望里把 $E(X^2)$ 错算成 $[E(X)]^2$</strong>。只有退化常数随机变量才相等，一般必有 $E(X^2)=D(X)+[E(X)]^2\ge [E(X)]^2$！",
                ],
            ),
            tip(
                "宋浩 / 余丙森速记口诀",
                r"<strong>“期望是重心，线性无条件拆开；函数期望直接代，省得重求新密度；遇见乘法查独立，六大分布表背熟！”</strong>",
            ),
        ),
        # ==================== 4.2 ====================
        section(
            f"{p}-s2",
            "4.2 方差 $D(X)$、标准差与常用分布数字特征速算",
            "核心 · 必考",
            intuition(
                "平均分都是 80 分，为什么两个班的成绩分布天差地别？",
                [
                    r"A 班同学分数全挤在 78–82 分之间，B 班一半人考 100 分、一半人考 60 分——两班的数学期望（平均分）都是 80 分，但稳定性截然不同！",
                    r"为了衡量数据偏离均值 $E(X)$ 的剧烈程度，不能直接算偏差平均 $E(X-E(X))$（因为正负偏差正好互相抵消变成 $0$！）；干脆把每个偏差<strong>先平方消除负号，再求平均</strong>——这就是<strong>方差 $D(X)=E[(X-E(X))^2]$</strong>！为了把单位（如平方米）还原回跟原数据一致（米），把方差开根号就得到<strong>标准差 $\sigma(X)=\sqrt{D(X)}$</strong>。",
                ],
            ),
            principle(
                "方差的几何意义与黄金计算变形",
                [
                    r"<strong>方差核心计算黄金式</strong>：定义式 $E[(X-E(X))^2]$ 用来理解意义，实战做题 $95\%$ 都用展开式 $D(X)=E(X^2)-[E(X)]^2$！",
                    r"<strong>反向秒杀变形（期末填空最爱！）</strong>：$E(X^2)=D(X)+[E(X)]^2$。凡是题目问你“已知 $X\sim B(10,0.6)$ 或 $E(2)$ 或 $P(\lambda)$，求 $E(X^2)$”，千万别去硬算求和或分部积分，直接用 $D(X)+E^2(X)$ 三秒口算！",
                    r"<strong>常数平移不变性</strong>：给全体同学统一加 $10$ 分，全班成绩整体向右平移，大家之间的分散程度丝毫没变！所以 $D(X+b)=D(X)$；但如果把所有分数乘 $2$ 倍，偏差放大 $2$ 倍，偏差的平方就放大 $4$ 倍，所以 $D(aX+b)=a^2D(X)$！",
                ],
            ),
            diagram(
                "均值相同、方差一大一小的密度对比 & 方差缩放直觉",
                r"""       f(x) ↑
            |        /^\   方差小 (σ小: 高瘦, 数据紧抱均值 μ)
            |       /   \
            |     _/     \_
            |   _/  .---.  \_   方差大 (σ大: 矮胖, 数据四处散落)
            |__/___/     \___\__► x
                      μ
   重要性质: D(X) = 0  <==>  P(X = c) = 1 (几乎处处为常数, 毫无波动)
             D(aX + b) = a² D(X)  (平移 +b 彻底消失, 缩放 a 变平方 a²!)""",
                r"方差恒非负（$D(X)\ge 0$），算出负方差一定是算错了！",
            ),
            formula(
                "方差黄金公式与独立变量线性组合方差公式",
                [
                    r"<strong>黄金计算式与二阶矩反求式</strong>：$$D(X)=E(X^2)-[E(X)]^2 \iff E(X^2)=D(X)+[E(X)]^2$$",
                    r"<strong>线性变换性质</strong>（$a,b$ 为常数）：$$D(aX+b)=a^2D(X),\qquad D(c)=0$$",
                    r"<strong>独立随机变量线性组合方差公式</strong>（当 $X_1,\dots,X_n$ 两两独立时）：$$D\!\left(\sum_{i=1}^n a_iX_i + c\right)=\sum_{i=1}^n a_i^2 D(X_i)$$",
                    r"<strong>独立同分布样本均值方差（衔接第 5、6 章核心！）</strong>：若 $X_1,\dots,X_n$ 独立同分布且 $D(X_i)=\sigma^2$，则 $\bar{X}=\frac{1}{n}\sum X_i$ 的方差为：$$D(\bar{X})=\frac{1}{n^2}\cdot n\sigma^2=\frac{\sigma^2}{n}$$",
                ],
            ),
            derivation(
                "一步步推导黄金计算式、均匀/指数/二项方差（彻底告别死记硬背！）",
                [
                    r"<strong>推导 $D(X)=E(X^2)-[E(X)]^2$</strong>：记常数 $\mu=E(X)$，展开平方并利用期望线性性：$$D(X)=E[(X-\mu)^2]=E(X^2-2\mu X+\mu^2)=E(X^2)-2\mu E(X)+\mu^2=E(X^2)-2\mu^2+\mu^2=E(X^2)-\mu^2$$",
                    r"<strong>用“拆 0–1 变量”神技秒推二项分布 $B(n,p)$ 的期望与方差</strong>：设 $X\sim B(n,p)$ 表示 $n$ 次独立试验成功次数。引入 $n$ 个指示变量 $X_i$（第 $i$ 次成功取 $1$，失败取 $0$），则 $X=X_1+X_2+\cdots+X_n$，且各 $X_i$ 独立同服从 $B(1,p)$！单个 $X_i$ 的期望 $E(X_i)=p$，二阶矩 $E(X_i^2)=1^2p+0^2(1-p)=p$，故 $D(X_i)=p-p^2=p(1-p)$。由独立可加性瞬间得出：$$E(X)=np,\qquad D(X)=np(1-p)$$",
                    r"<strong>手推均匀分布 $U(a,b)$ 的方差</strong>：先算 $E(X)=\frac{a+b}{2}$；再算 $E(X^2)=\int_a^b \frac{x^2}{b-a}\,\mathrm{d}x=\frac{b^3-a^3}{3(b-a)}=\frac{a^2+ab+b^2}{3}$；相减通分：$$D(X)=\frac{a^2+ab+b^2}{3}-\frac{(a+b)^2}{4}=\frac{4a^2+4ab+4b^2-3a^2-6ab-3b^2}{12}=\frac{(b-a)^2}{12}$$",
                    r"<strong>手推指数分布 $E(\lambda)$ 的期望与方差</strong>（分部积分/Gamma 函数 $\int_0^{+\infty} t^n e^{-t}\,\mathrm{d}t=n!$）：令 $t=\lambda x$，得 $E(X)=\frac{1}{\lambda}\int_0^{+\infty} te^{-t}\,\mathrm{d}t=\frac{1!}{\lambda}=\frac{1}{\lambda}$；$E(X^2)=\frac{1}{\lambda^2}\int_0^{+\infty} t^2e^{-t}\,\mathrm{d}t=\frac{2!}{\lambda^2}=\frac{2}{\lambda^2}$；故 $D(X)=\frac{2}{\lambda^2}-\left(\frac{1}{\lambda}\right)^2=\frac{1}{\lambda^2}$！",
                ],
            ),
            example(
                "二阶矩秒算 + 独立线性组合方差（24–25 / 23–24 填空真题全家桶）",
                r"（1）设 $X\sim P(\lambda)$，若 $E(X^2)=6$，求 $P(X\gt 1)$；（2）设 $X\sim U(-1,5)$，$Y\sim E(1/3)$ 且 $X,Y$ 相互独立，求 $D(2X-Y+5)$；（3）设成绩 $X\sim N(80,25)$，独立抽 $10$ 名考生，求平均成绩的方差 $D(\bar{X})$。",
                r"这三道全是近两年真实填空/选择题！全部靠“六大分布速记表 + 方差黄金变形” 30 秒之内一口气秒杀！",
                [
                    r"<strong>求解第（1）问</strong>：对 $X\sim P(\lambda)$，有 $E(X)=\lambda,\; D(X)=\lambda$，代入二阶矩公式：$$E(X^2)=D(X)+[E(X)]^2=\lambda+\lambda^2=6 \implies \lambda^2+\lambda-6=0 \implies (\lambda+3)(\lambda-2)=0$$ 因 $\lambda\gt 0$，得 $\lambda=2$。于是取对立事件求概率：$$P(X\gt 1)=1-P(X=0)-P(X=1)=1-e^{-2}-2e^{-2}=1-3e^{-2}$$",
                    r"<strong>求解第（2）问</strong>：先查表算各自方差：<ul><li>$X\sim U(-1,5)\implies D(X)=\dfrac{(5-(-1))^2}{12}=\dfrac{36}{12}=3$；</li><li>$Y\sim E(1/3)\implies D(Y)=\dfrac{1}{(1/3)^2}=9$（注意 $\lambda=\frac{1}{3}$，方差是倒数平方！）。</li></ul> 因为 $X,Y$ 独立，常数 $+5$ 直接归零，系数平方相加：$$D(2X-Y+5)=2^2D(X)+(-1)^2D(Y)=4\times 3 + 1\times 9 = 21$$",
                    r"<strong>求解第（3）问</strong>：$N(80,25)$ 的总体方差 $\sigma^2=25$，独立抽 $n=10$ 人的样本均值方差为：$$D(\bar{X})=\frac{\sigma^2}{n}=\frac{25}{10}=2.5$$",
                ],
                r"<strong>同类填空变式检验</strong>（23–24 B 卷原题）：$X\sim B(10,0.6)$ 求 $E(X^2)$——直接 $D(X)+E^2(X)=10\times 0.6\times 0.4 + 6^2 = 2.4+36=38.4$！又如指数分布已知 $D(X)=4\Rightarrow \frac{1}{\lambda^2}=4\Rightarrow \lambda=\frac{1}{2}\Rightarrow f(x)=\frac{1}{2}e^{-x/2}\;(x\gt 0)$！",
                tag="真题母题",
            ),
            example(
                "已知期望和方差反解两点分布未知数（25–26 A 卷选择原题同款）",
                r"设随机变量 $X$ 只取两个值 $a,b$（$a\lt b$），已知 $P(X=a)=0.6$，$P(X=b)=p$，且 $E(X)=1.4$，$D(X)=0.24$，求 $a,b$ 的值。",
                r"不要死展开 $a^2\cdot 0.6 + b^2\cdot 0.4 - 1.4^2$ 解繁琐二次方程！活用平移技巧：两点分布的方差公式为 $D(X)=(b-a)^2\cdot p(1-p)$，一秒直出 $b-a$！",
                [
                    r"<strong>第一步：由规范性求 $p$</strong>：$0.6+p=1 \implies p=0.4$。",
                    r"<strong>第二步：用两点分布平移方差绝技求 $b-a$</strong>。把 $X$ 写成 $X = a + (b-a)Y$，其中 $Y\sim B(1, 0.4)$（$X=a$ 时 $Y=0$，$X=b$ 时 $Y=1$）。由方差线性性质：$$D(X)=(b-a)^2 D(Y)=(b-a)^2\cdot 0.4\times 0.6 = 0.24(b-a)^2$$ 题目恰好给 $D(X)=0.24$！立刻得到 $(b-a)^2=1$，又因 $a\lt b$，秒得 $b-a=1$！",
                    r"<strong>第三步：联立期望方程解 $a,b$</strong>：$$E(X)=0.6a+0.4b=1.4 \implies 0.6a+0.4(a+1)=1.4 \implies a+0.4=1.4 \implies a=1,\quad b=2$$",
                ],
                r"回代验证：$E(X)=1\times 0.6+2\times 0.4=1.4$，$E(X^2)=1\times 0.6+4\times 0.4=2.2$，$D(X)=2.2-1.96=0.24$，丝毫不差！",
                tag="秒杀母题",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    r"<strong>坑 1：$D(2X-3Y+5)$ 把 $+5$ 算成 $+25$ 或把 $-3$ 算成 $-9$</strong>。记住：加减常数在方差里直接蒸发成 $0$；任何系数提出方差外都变成<strong>正的平方</strong>！",
                    r"<strong>坑 2：指数分布 $E(\lambda)$ 的方差写成 $\frac{1}{\lambda}$</strong>。泊松分布才是期望方差都等于 $\lambda$；指数分布期望 $\frac{1}{\lambda}$，方差是<strong>平方 $\frac{1}{\lambda^2}$</strong>！",
                    r"<strong>坑 3：不独立时盲目用 $D(X+Y)=D(X)+D(Y)$</strong>。如果不独立，必须补上交叉项 $\pm 2\operatorname{Cov}(X,Y)$（见下一讲！）。",
                ],
            ),
            tip(
                "宋浩 / 余丙森速记口诀",
                r"<strong>“方差等于平方均值减均值平方；常加常减全抹掉，系数提外要平方；二阶矩找 $D+E^2$，二项拆零一，指数方差记平方！”</strong>",
            ),
        ),
        # ==================== 4.3 ====================
        section(
            f"{p}-s3",
            r"4.3 协方差 $\operatorname{Cov}(X,Y)$、相关系数 $\rho_{XY}$ 与“不相关 vs 独立”",
            "高频 · 必考",
            intuition(
                "两个变量是“同呼吸共命运”还是“唱反调”？",
                [
                    r"前两讲里我们反复提到“$X,Y$ 相互独立”。可如果它们不独立（比如同一块布剪成两段的长度 $X$ 与 $Y$，或者气温与冷饮销量），怎么用一个数字刻画它们联动有多紧密？",
                    r"看偏差的乘积 $(X-E(X))(Y-E(Y))$：如果 $X$ 高于均值时 $Y$ 也常常高于均值（正乘正得正），$X$ 低于均值时 $Y$ 也低于均值（负乘负还是正），那它们的平均乘积——<strong>协方差 $\operatorname{Cov}(X,Y)$</strong> 就是正的（<strong>正相关</strong>）；如果一个涨另一个跌，乘积为负（<strong>负相关</strong>）。",
                    r"但协方差受单位影响（把身高从米换成厘米，协方差放大 100 倍！），于是把协方差除以各自标准差 $\sqrt{D(X)}\sqrt{D(Y)}$ 消去量纲，压缩到 $[-1,1]$ 区间里，就得到了大名鼎鼎的<strong>相关系数 $\rho_{XY}$</strong>！",
                ],
            ),
            principle(
                "相关系数本质与“独立 vs 不相关”终极关系网",
                [
                    r"<strong>相关系数只测“线性”关系！</strong>$|\rho_{XY}|\le 1$ 恒成立。$|\rho_{XY}|$ 越接近 $1$，说明散点越紧贴在一条直线上；$|\rho_{XY}|=1 \iff$ 存在常数 $a\neq 0, b$ 使 $P(Y=aX+b)=1$（$a\gt 0$ 时 $\rho=1$，$a\lt 0$ 时 $\rho=-1$）。",
                    r"<strong>不相关（$\rho_{XY}=0$）</strong>：等价于 $\operatorname{Cov}(X,Y)=0 \iff E(XY)=E(X)E(Y) \iff D(X\pm Y)=D(X)+D(Y)$。它仅仅说明 $X$ 与 $Y$ 之间<strong>没有线性相关性</strong>，绝不代表它们没有函数关系（例如抛物线 $Y=X^2$）！",
                    r"<strong>独立 vs 不相关黄金铁律（选择题/判断题必考！）</strong>：<strong>相互独立 $\implies$ 必不相关</strong>；但反过来<strong>不相关 $\not\implies$ 独立</strong>！唯一的特例是<strong>二维正态分布</strong>：在二维正态分布中，独立与不相关完全等价！",
                ],
            ),
            diagram(
                "“独立”与“不相关”的逻辑关系图谱",
                r"""                    [一般二维随机变量 (X, Y)]
    +--------------------+            +----------------------+
    |   X 与 Y 相互独立   | ========► | X 与 Y 不相关 (ρ=0)   |
    |  f(x,y)=f_X·f_Y    |  一定成立!  | Cov(X,Y)=0           |
    |                    | ◄───X───── | E(XY)=E(X)E(Y)       |
    +--------------------+  一般不成立! +----------------------+
                            (反例: X~U(-1,1), Y=X²)

    【唯一双向通行特权】当 (X, Y) 服从二维正态分布时:
                  相互独立  <=========>  不相关 (ρ = 0)""",
                r"记牢这个反例 $X\sim U(-1,1),\; Y=X^2$：对称导致 $E(XY)=E(X^3)=0=E(X)E(Y)$，所以不相关，但 $Y$ 完全由 $X$ 决定，绝不独立！",
            ),
            table(
                ["运算表达式", "展开公式", "考场说明"],
                [
                    [r"协方差计算式", r"$\operatorname{Cov}(X,Y)=E(XY)-E(X)E(Y)$", "定义式展开，实战首选"],
                    [r"协方差双线性", r"$\operatorname{Cov}(aX+b,cY+d)=ac\operatorname{Cov}(X,Y)$", "常数 $b,d$ 归零；系数直接乘"],
                    [r"协方差分配律", r"$\operatorname{Cov}(X_1+X_2,Y)=\operatorname{Cov}(X_1,Y)+\operatorname{Cov}(X_2,Y)$", "像多项式乘法一样拆开"],
                    [r"自身协方差", r"$\operatorname{Cov}(X,X)=D(X)$", r"求 $\operatorname{Cov}(X+Y,X-Y)$ 必用！"],
                    [r"一般和差方差", r"$D(aX\pm bY)=a^2D(X)+b^2D(Y)\pm 2ab\operatorname{Cov}(X,Y)$", "不独立时绝不能漏交叉项！"],
                ],
            ),
            formula(
                "协方差、相关系数与一般方差展开三大核心公式",
                [
                    r"<strong>协方差与相关系数</strong>：$$\operatorname{Cov}(X,Y)=E[(X-E(X))(Y-E(Y))]=E(XY)-E(X)E(Y)$$",
                    r"$$\rho_{XY}=\frac{\operatorname{Cov}(X,Y)}{\sqrt{D(X)}\sqrt{D(Y)}}\qquad (\text{要求 } D(X)\gt 0,\; D(Y)\gt 0)$$",
                    r"<strong>一般二元线性组合方差公式</strong>（无论是否独立皆成立！）：$$D(aX\pm bY+c)=a^2D(X)+b^2D(Y)\pm 2ab\operatorname{Cov}(X,Y)=a^2D(X)+b^2D(Y)\pm 2ab\rho_{XY}\sqrt{D(X)D(Y)}$$",
                ],
            ),
            derivation(
                r"一步步证明 $|\rho_{XY}|\le 1$ 及 $D(aX\pm bY)$ 展开式",
                [
                    r"<strong>推导一般和差方差公式</strong>：记 $\tilde{X}=X-E(X),\; \tilde{Y}=Y-E(Y)$，则 $aX+bY-E(aX+bY)=a\tilde{X}+b\tilde{Y}$。由方差定义：$$D(aX+bY)=E[(a\tilde{X}+b\tilde{Y})^2]=a^2E(\tilde{X}^2)+b^2E(\tilde{Y}^2)+2abE(\tilde{X}\tilde{Y})=a^2D(X)+b^2D(Y)+2ab\operatorname{Cov}(X,Y)$$ 将 $b$ 换为 $-b$ 即得减号情形的 $-2ab\operatorname{Cov}(X,Y)$！",
                    r"<strong>巧妙构造二次函数证明 $|\rho_{XY}|\le 1$</strong>：对任意实数 $t$，构造辅助函数 $g(t)=D(tX+Y)$。由于方差恒非负，对所有 $t\in\mathbb{R}$ 有：$$g(t)=D(X)\cdot t^2 + 2\operatorname{Cov}(X,Y)\cdot t + D(Y) \ge 0$$ 这是关于 $t$ 且开口向上（$D(X)\gt 0$）的一元二次函数，恒非负当且仅当判别式 $\Delta\le 0$：$$\Delta=[2\operatorname{Cov}(X,Y)]^2-4D(X)D(Y)\le 0 \implies [\operatorname{Cov}(X,Y)]^2\le D(X)D(Y) \implies |\rho_{XY}|\le 1$$ 且等号成立 $\iff$ 存在实根 $t_0$ 使 $D(t_0X+Y)=0 \iff t_0X+Y$ 几乎处处为常数 $c$（即 $Y=-t_0X+c$ 严格线性相关！）",
                ],
            ),
            example(
                "非矩形三角形区域求协方差与相关系数（连续型完整大题）",
                r"设二维随机变量 $(X,Y)$ 在区域 $D=\{(x,y)\mid x\gt 0,\; y\gt 0,\; x+y\lt 1\}$ 上服从均匀分布，求 $\operatorname{Cov}(X,Y)$ 与相关系数 $\rho_{XY}$。",
                r"区域 $D$ 是直角边为 $1$ 的直角三角形，面积 $S_D=\frac{1}{2}$，故联合密度 $f(x,y)=2$！且 $D$ 关于直线 $y=x$ 完全对称，所以 $X$ 与 $Y$ 同分布——只要算完 $E(X), D(X)$，直接抄给 $E(Y), D(Y)$，省一半计算量！",
                [
                    r"<strong>第一步：求联合密度与边缘密度</strong>。面积 $S_D=\frac{1}{2}$，故 $f(x,y)=2\;((x,y)\in D)$。对 $0\lt x\lt 1$，竖穿线 $0\lt y\lt 1-x$：$$f_X(x)=\int_0^{1-x} 2\,\mathrm{d}y=2(1-x)\qquad (0\lt x\lt 1)$$ 由对称性，$f_Y(y)=2(1-y)\;(0\lt y\lt 1)$。",
                    r"<strong>第二步：求 $E(X), E(X^2), D(X)$</strong>：<ul><li>$E(X)=\int_0^1 x\cdot 2(1-x)\,\mathrm{d}x = 2\left[\frac{x^2}{2}-\frac{x^3}{3}\right]_0^1 = 2\cdot\frac{1}{6}=\dfrac{1}{3}$；</li><li>$E(X^2)=\int_0^1 x^2\cdot 2(1-x)\,\mathrm{d}x = 2\left[\frac{x^3}{3}-\frac{x^4}{4}\right]_0^1 = 2\cdot\frac{1}{12}=\dfrac{1}{6}$；</li><li>$D(X)=E(X^2)-[E(X)]^2=\dfrac{1}{6}-\dfrac{1}{9}=\dfrac{1}{18}$。</li></ul> 由对称性直接写出 $E(Y)=\dfrac{1}{3},\; D(Y)=\dfrac{1}{18}$。",
                    r"<strong>第三步：求 $E(XY)$、协方差与相关系数</strong>：$$E(XY)=\iint_D 2xy\,\mathrm{d}x\mathrm{d}y=\int_0^1 2x\,\mathrm{d}x\int_0^{1-x} y\,\mathrm{d}y=\int_0^1 x(1-x)^2\,\mathrm{d}x=\int_0^1 (x-2x^2+x^3)\,\mathrm{d}x=\frac{1}{2}-\frac{2}{3}+\frac{1}{4}=\frac{1}{12}$$ 代入协方差与相关系数公式：$$\operatorname{Cov}(X,Y)=E(XY)-E(X)E(Y)=\frac{1}{12}-\frac{1}{3}\cdot\frac{1}{3}=\frac{1}{12}-\frac{1}{9}=-\frac{1}{36}$$ $$\rho_{XY}=\frac{\operatorname{Cov}(X,Y)}{\sqrt{D(X)}\sqrt{D(Y)}}=\frac{-1/36}{1/18}=-\frac{1}{2}$$",
                ],
                r"<strong>物理直觉秒核</strong>：因为约束 $x+y\lt 1$，$X$ 越大留给 $Y$ 的空间就被挤得越小，两者天然呈负相关，所以算出来 $\rho_{XY}=-\frac{1}{2}\in(-1,0)$，既符合符号预期又满足 $|\rho|\le 1$！",
                tag="经典大题",
            ),
            example(
                "不独立线性组合方差与协方差双线性计算（期末高频填空/计算母题）",
                r"已知随机变量 $X,Y$ 满足 $D(X)=4,\; D(Y)=9,\; \rho_{XY}=-0.5$，求：（1）$\operatorname{Cov}(X,Y)$；（2）$D(2X-3Y+5)$；（3）$\operatorname{Cov}(X+Y,\; X-Y)$。",
                r"注意本题给的是 $\rho_{XY}=-0.5\neq 0$，说明 $X,Y$ <strong>不独立且负相关</strong>！求第（2）问绝对不能丢交叉项 $-2\cdot 2\cdot 3\operatorname{Cov}(X,Y)$；第（3）问把协方差像多项式乘法一样逐项拆开！",
                [
                    r"<strong>（1）求协方差</strong>：$$\operatorname{Cov}(X,Y)=\rho_{XY}\sqrt{D(X)}\sqrt{D(Y)}=(-0.5)\times 2\times 3 = -3$$",
                    r"<strong>（2）求 $D(2X-3Y+5)$</strong>（常数 $5$ 归零，交叉项带 $-2\cdot 2\cdot 3=-12$！）：$$D(2X-3Y+5)=2^2D(X)+(-3)^2D(Y)-2\cdot 2\cdot 3\operatorname{Cov}(X,Y)=4\times 4 + 9\times 9 - 12\times(-3)=16+81+36=133$$",
                    r"<strong>（3）利用双线性求 $\operatorname{Cov}(X+Y, X-Y)$</strong>：$$\operatorname{Cov}(X+Y,X-Y)=\operatorname{Cov}(X,X)-\operatorname{Cov}(X,Y)+\operatorname{Cov}(Y,X)-\operatorname{Cov}(Y,Y)=D(X)-D(Y)=4-9=-5$$",
                ],
                r"看第（3）问多漂亮：只要 $D(X)=D(Y)$，无论 $X$ 和 $Y$ 原来多相关，$X+Y$ 与 $X-Y$ 必定<strong>不相关</strong>（协方差 $=D(X)-D(Y)=0$）！这是考研和期末都极爱考的隐藏结论！",
                tag="真题母题",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    r"<strong>坑 1：算 $D(2X-3Y)$ 交叉项符号出错</strong>。当 $a=2, b=-3$ 时，交叉项为 $+2ab\operatorname{Cov}(X,Y)=-12\operatorname{Cov}(X,Y)$；如果 $\operatorname{Cov}(X,Y)$ 本身也是负的（如 $-3$），负负得正变成 $+36$！",
                    r"<strong>坑 2：算 $\rho_{XY}$ 忘记给方差开根号</strong>。分母是 $\sqrt{D(X)}\sqrt{D(Y)}$（标准差乘积），不是 $D(X)D(Y)$！如果算出 $|\rho|\gt 1$，立刻回头查有没有忘开根号！",
                    r"<strong>坑 3：误以为“不相关 = 没有任何关系”</strong>。相关系数只度量线性相关性，非线性函数关系（如 $Y=X^2$）完全可以 $\rho_{XY}=0$。",
                ],
            ),
            tip(
                "宋浩 / 余丙森速记口诀",
                r"<strong>“协方差，积均减均积；双线性像多项式拆，常归零、自协即方差；不独方差加交叉，独立必不相关，反向仅二维正态通！”</strong>",
            ),
        ),
        # ==================== 4.4 ====================
        section(
            f"{p}-s4",
            "4.4 数学期望决策优化与数字特征综合压轴",
            "压轴 · 应用大题",
            intuition(
                "报童每天该进多少份报纸？让微积分与概率联手赚最多钱！",
                [
                    r"一家奶茶店每天准备多少杯新鲜原料？一家工厂每月备货多少吨原材料（25–26 A 卷 10 分压轴原题！）？这是一个非常真实的商业两难问题：<strong>备少了</strong>，顾客买不到，白白错过原本能赚的利润；<strong>备多了</strong>，卖不完过期积压，还要倒贴一笔滞销亏损。",
                    r"既然市场需求量 $X$ 是一个随机变量，每一天的收益 $Y(a,X)$ 也是随机的（取决于我们的决策备货量 $a$）。最理性的老板会追求<strong>长期平均收益最大</strong>——把分段收益函数写出来，算它的数学期望 $E[Y(a,X)]$，这就变成了一道纯粹的高数一元函数求极大值问题！",
                ],
            ),
            principle(
                "报童/原料备货优化模型的通用四步建模框架",
                [
                    r"<strong>第一步：分清供求两段，写出收益分段函数 $Y=g(X)$</strong>。设决策备货量为 $a$，随机市场需求为 $X$，每售出 1 单位净获利 $r\gt 0$，每积压 1 单位净亏损 $c\gt 0$（有时题干给进价 $c_0$、售价 $p$、处理价 $s$，则卖出一件赚 $r=p-c_0$，积压一件亏 $c=c_0-s$！）：<ul><li><strong>供大于求（$X\le a$）</strong>：实际只卖出 $X$ 单位，积压 $a-X$ 单位，收益 $Y=rX-c(a-X)=(r+c)X-ca$；</li><li><strong>供不应求（$X\gt a$）</strong>：备货 $a$ 全部售罄，收益封顶 $Y=ra$（注意若题干还给缺货违约罚款，则再减去罚款项！）。</li></ul>",
                    r"<strong>第二步：分段积分写出期望收益 $h(a)=E(Y)$</strong>。",
                    r"<strong>第三步：对决策变量 $a$ 求导令 $h'(a)=0$</strong>，解出驻点 $a^*$。",
                    r"<strong>第四步：验二阶导 $h''(a^*)\lt 0$ 确为极大值</strong>，并检查 $a^*$ 落在合理需求区间内！",
                ],
            ),
            diagram(
                "报童 / 备货收益分段函数与最优临界点示意图",
                r"""       收益 Y ↑
              |                   ___________  供不应求 (X > a): 全部卖光, Y = r·a
          r·a +                 .'
              |               .'  斜率 = r + c
              |             .'
            0 +-----------.'----------------► 市场需求 X
              |         .'        a (备货决策量)
         -c·a +       .'   供大于求 (X ≤ a): 卖 X 积压 (a-X), Y = (r+c)X - c·a

       最优备货量黄金验算式 (报童临界分位点):  F(a*) = r / (r + c) = 赚 / (赚 + 亏)""",
                r"进货利润越高、积压亏得越少，比值 $\frac{r}{r+c}$ 越靠近 $1$，就越该大胆多备货！",
            ),
            table(
                ["应用题变体类型", "收益/成本分段写法要点", "核心考点"],
                [
                    ["原料备货 / 报童进货（25–26 A 卷真题）", r"$X\le a$ 卖 $X$ 积压 $a-X$；$X\gt a$ 卖 $a$", r"期望积分 + 求导找极大值；$F(a^*)=\frac{r}{r+c}$ 验算"],
                    ["产品保修 / 阶梯理赔定价", r"按寿命 $X$ 落入 $[0,t_1],[t_1,t_2],(t_2,\infty)$ 写净收益", "指数分布/正态分布分段概率加权求和"],
                    ["分段折扣 / 缺货罚金模型", r"$X\gt a$ 时加扣缺货罚金 $d(X-a)$", r"同样分段积分求导，临界式变为 $F(a^*)=\frac{r+d}{r+c+d}$"],
                ],
            ),
            formula(
                "期望收益积分表达式与报童临界分位点定理",
                [
                    r"<strong>一般期望收益函数</strong>（设需求 $X$ 密度 $f(x)$、分布函数 $F(x)$）：$$h(a)=E(Y)=\int_{-\infty}^a [(r+c)x-ca]f(x)\,\mathrm{d}x + \int_a^{+\infty} raf(x)\,\mathrm{d}x$$",
                    r"<strong>一阶与二阶导数（最优决策定理）</strong>：$$h'(a)=r-(r+c)F(a)=0 \implies F(a^*)=\frac{r}{r+c},\qquad h''(a)=-(r+c)f(a)\lt 0$$",
                ],
            ),
            derivation(
                "利用含参积分求导一步步推出 $h'(a)=r-(r+c)F(a)$",
                [
                    r"把 $h(a)$ 里不含积分变量 $x$ 的 $a$ 提取到积分号外面，方便求导：$$h(a)=(r+c)\int_{-\infty}^a xf(x)\,\mathrm{d}x - ca\int_{-\infty}^a f(x)\,\mathrm{d}x + ra\int_a^{+\infty} f(x)\,\mathrm{d}x$$ 注意 $\int_{-\infty}^a f(x)\,\mathrm{d}x=F(a)$ 且 $\int_a^{+\infty} f(x)\,\mathrm{d}x=1-F(a)$！",
                    r"对 $a$ 逐项求导（用变上限积分求导与乘积求导法则）：<ul><li>第一项导数：$(r+c)af(a)$；</li><li>第二项导数：$-cF(a)-caf(a)$；</li><li>第三项导数：$r[1-F(a)]-raf(a)$。</li></ul>",
                    r"三项相加，神奇的事情发生了——所有带 $af(a)$ 的边界项<strong>全部精确抵消</strong>：$$[(r+c)-c-r]af(a) = 0$$ 只剩下极其干净的结果：$$h'(a)=r-(r+c)F(a)$$ 再求一次导得 $h''(a)=-(r+c)f(a)\lt 0$，证明驻点 $F(a^*)=\frac{r}{r+c}$ 必为唯一全局极大值点！",
                ],
            ),
            example(
                "公司原料备货期望利润最优化（25–26 A 卷 10 分压轴原题同款）",
                r"某公司所需原料的市场需求量 $X$（单位：吨）服从区间 $(300,500)$ 上的均匀分布。每售出一吨该原料可获利 $1.5$ 千元，若积压一吨则损失 $0.5$ 千元。问公司应组织多少吨货源，才能使平均收益最大？最大平均收益是多少？",
                r"本题正是 25–26 期末压轴原题！在考场上<strong>推荐老老实实写出分段函数 + 积分算出二次函数 $h(a)$ 再求导</strong>（步骤分拿全！），算完再用报童黄金式 $F(a^*)=\frac{1.5}{1.5+0.5}=0.75$ 三秒钟核验答案！",
                [
                    r"<strong>第一步：写出需求密度与分段收益函数</strong>。$X\sim U(300,500)$，概率密度为 $f(x)=\dfrac{1}{200}\;(300\lt x\lt 500)$，其他为 $0$。设组织货源 $a$ 吨（显然最优值必在 $300\le a\le 500$ 内），则实际收益 $Y$（千元）为：$$Y=\begin{cases}1.5X-0.5(a-X)=2X-0.5a, & 300\lt X\le a,\\ 1.5a, & a\lt X\lt 500.\end{cases}$$",
                    r"<strong>第二步：分段积分求平均收益 $h(a)=E(Y)$</strong>：$$h(a)=\int_{300}^a (2x-0.5a)\frac{1}{200}\,\mathrm{d}x + \int_a^{500} 1.5a\cdot\frac{1}{200}\,\mathrm{d}x$$ 逐项细算积分：<ul><li>第一段：$\dfrac{1}{200}\left[x^2-0.5ax\right]_{300}^a=\dfrac{1}{200}\left[(a^2-0.5a^2)-(90000-150a)\right]=\dfrac{1}{200}(0.5a^2+150a-90000)$；</li><li>第二段：$\dfrac{1.5a(500-a)}{200}=\dfrac{1}{200}(750a-1.5a^2)$。</li></ul> 两段合并整理成一个简洁的开口向下二次函数：$$h(a)=\frac{1}{200}(-a^2+900a-90000)=-0.005a^2+4.5a-450$$",
                    r"<strong>第三步：求导定最优备货量并算最大收益</strong>。令 $h'(a)=-0.01a+4.5=0$，解得 $a^*=450\in(300,500)$。又 $h''(a)=-0.01\lt 0$，故 $a^*=450$ 吨是唯一极大值点！代入算最大平均收益：$$h(450)=-0.005\times 450^2 + 4.5\times 450 - 450 = -1012.5 + 2025 - 450 = 562.5\text{（千元）}$$",
                ],
                r"<strong>报童公式三秒秒核</strong>：$F(a^*)=\dfrac{a^*-300}{500-300}=\dfrac{r}{r+c}=\dfrac{1.5}{1.5+0.5}=0.75 \implies a^*=300+200\times 0.75=450$ 吨！完美印证！",
                tag="压轴真题",
            ),
            example(
                "电子产品质保理赔期望收益综合建模",
                r"某厂商生产的精密传感器无故障寿命 $X$（单位：年）服从参数 $\lambda=\dfrac{1}{2}$ 的指数分布。每台生产成本 $600$ 元，售价 $1000$ 元。厂家承诺质保：若使用不满 $1$ 年损坏，全额退还售价 $1000$ 元；若在 $1$ 至 $2$ 年间损坏，赔付维修费 $300$ 元；超过 $2$ 年不赔付。求每台传感器的期望净收益（已知 $e^{-0.5}\approx 0.6065,\; e^{-1}\approx 0.3679$）。",
                r"分段理赔模型只需要把寿命轴切成 $[0,1),\; [1,2),\; [2,+\infty)$ 三段，分别算出每段的净收益和指数分布概率，乘加求和即可！",
                [
                    r"<strong>第一步：列出三段净收益 $Y$（元）</strong>。未赔付前每台基础毛利为 $1000-600=400$ 元：<ul><li>$0\lt X\lt 1$：退 $1000$ 元，净收益 $Y=400-1000=-600$ 元；</li><li>$1\le X\lt 2$：赔 $300$ 元，净收益 $Y=400-300=100$ 元；</li><li>$X\ge 2$：无赔付，净收益 $Y=400$ 元。</li></ul>",
                    r"<strong>第二步：由指数分布尾概率 $P(X\gt t)=e^{-t/2}$ 算三段概率</strong>：<ul><li>$P(X\lt 1)=1-e^{-0.5}\approx 1-0.6065=0.3935$；</li><li>$P(1\le X\lt 2)=e^{-0.5}-e^{-1}\approx 0.6065-0.3679=0.2386$；</li><li>$P(X\ge 2)=e^{-1}\approx 0.3679$。</li></ul> （核验概率和：$0.3935+0.2386+0.3679=1.0000$。）",
                    r"<strong>第三步：计算期望净收益</strong>：$$E(Y)=-600\times 0.3935 + 100\times 0.2386 + 400\times 0.3679 = -236.10 + 23.86 + 147.16 = -65.08\text{（元）}$$ 可见在此质保政策下，平均每台亏损 $65.08$ 元，厂商必须提高售价或提升工艺寿命！",
                ],
                r"<strong>变式思考</strong>：若问“售价至少定为 $P$ 元才能保证不亏损（$E(Y)\ge 0$）”，注意第一段退全款意味着收到的 $P$ 被退回，所以 $Y_1=-600$ 不变，$Y_2=P-900,\; Y_3=P-600$，令 $E(Y)\ge 0$ 立即可反解最低盈亏平衡售价！",
                tag="经典母题",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    r"<strong>坑 1：供大于求时把积压量写成 $X-a$</strong>。当 $X\lt a$（卖不完）时，备货 $a$ 大于需求 $X$，积压量必为正数 $a-X$！切记代入一个具体数字（比如备货 $a=400$，需求 $X=350$，卖 $350$ 剩 $50$）检查公式符号！",
                    r"<strong>坑 2：只写报童结论公式不写推导过程</strong>。期末大题评分标准通常要求看到“分段收益表达式 + 分段积分写出 $E(Y)$ + 求导令为零”的完整过程；把 $F(a^*)=\frac{r}{r+c}$ 当成<strong>核验神器</strong>，考场答题按完整步骤写最稳妥！",
                    r"<strong>坑 3：忘记检查单位（元 vs 千元）</strong>。像 25–26 真题获利 $1.5$ 千元，结果要标明单位“千元”或换算成“元”，避免失分。",
                ],
            ),
            tip(
                "宋浩 / 余丙森速记口诀",
                r"<strong>“优化建模四步走：分清供求写分段，积分写出 $h(a)$，求导令零找驻点，二阶为负定极大；报童临界心里记：$\dfrac{\text{赚}}{\text{赚}+\text{亏}}$ 一秒验真假！”</strong>",
            ),
        ),
    ]
