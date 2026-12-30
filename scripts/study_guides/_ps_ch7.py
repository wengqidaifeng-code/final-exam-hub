# -*- coding: utf-8 -*-
"""第7章 参数估计（4讲零基础精讲，供《概率论与数理统计（48学时）》专用）。"""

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


def build_ps_ch7() -> list[dict]:
    p = "ps-ch5"
    return [
        # ==================== 7.1 ====================
        section(
            f"{p}-s1",
            "7.1 点估计之矩估计法（Moment Estimation）",
            "核心 · 必考",
            intuition(
                "没有复杂微积分，最朴素的“以样代总”替换术",
                [
                    r"假如我们知道总体服从指数分布 $E(\lambda)$ 或均匀分布 $U(1,\theta)$，但里面的参数 $\lambda$ 或 $\theta$ 藏起来了。怎么用手里抽到的 $n$ 个样本数据 $X_1,\dots,X_n$ 把它“猜”出来？",
                    r"最直观的思路来自大数定律：样本均值 $A_1=\bar{X}$ 会逼近总体一阶矩 $\mu_1=E(X)$，样本二阶原点矩 $A_2=\frac{1}{n}\sum X_i^2$ 会逼近总体二阶矩 $\mu_2=E(X^2)$。英国统计学家皮尔逊干脆大手一挥：<strong>直接画等号，用样本矩去替换总体矩，反解方程就能把未知参数解出来！</strong>这就是简单粗暴、老少咸宜的<strong>矩估计法</strong>。",
                ],
            ),
            principle(
                "矩估计法标准四步流水线与“一阶失效改二阶”规则",
                [
                    r"<strong>核心原则：几个未知参数，就列几个矩方程</strong>！<ul><li>单参数 $\theta$：先算总体一阶原点矩 $E(X)=g(\theta)$，令 $g(\theta)=\bar{X}$ 反解 $\hat{\theta}$；</li><li>双参数 $(\theta_1,\theta_2)$：联立两个方程 $E(X)=A_1=\bar{X}$ 与 $E(X^2)=A_2=\frac{1}{n}\sum X_i^2$（或等价替换第二个方程为总体方差等于样本二阶中心矩：$D(X)=B_2=\frac{1}{n}\sum(X_i-\bar{X})^2$，常省一半代数展开！）。</li></ul>",
                    r"<strong>一阶矩失效特例（期末高危！）</strong>：如果单参数总体的 $E(X)$ 算出来是个不含未知参数的常数（例如 $U(-\theta,\theta)$ 时 $E(X)=0$，或 $N(0,\sigma^2)$ 时 $E(X)=0$），一阶矩方程 $0=\bar{X}$ 解不出参数，必须<strong>立刻升级采用二阶原点矩方程 $E(X^2)=A_2$</strong>！",
                    r"<strong>符号书写规范（阅卷硬指标）</strong>：题目问“<strong>估计量</strong>”时，结果必须写成含<strong>大写随机变量 $X_i,\; \bar{X}$</strong> 的统计量（如 $\hat{\theta}=2\bar{X}-1$）；题目给了具体观测数据问“<strong>估计值</strong>”时，才代入小写数字 $x_i,\; \bar{x}$ 算出具体数值！",
                ],
            ),
            diagram(
                "矩估计法标准四步解题流水线",
                r"""  [Step 1] 算总体矩         [Step 2] 令总体矩=样本矩     [Step 3] 反解未知参数     [Step 4] 大写规范收尾
  μ₁(θ) = E(X)       ===>   μ₁(θ) = A₁ = X̄         ===>  解出 θ̂ = h(X̄, A₂)   ===>  估计量写大写 Xᵢ, X̄
  (若需2个/一阶失效)         μ₂(θ) = A₂ = (1/n)ΣXᵢ²       (双参数也可用              (具体数值才写小写!)
  μ₂(θ) = E(X²)             或 D(X) = B₂                  D(X)=B₂ 联立快解)""",
                r"矩估计最大优点是完全不需要对密度函数求导，只要会算第 4 章的 $E(X)$ 和 $E(X^2)$ 就稳拿满分！",
            ),
            table(
                ["常见总体分布", "未知参数", "总体矩 $E(X)$ / $D(X)$", "最终矩估计量（高频必背！）"],
                [
                    [r"均匀分布 $U(1,\theta)$（18–19 真题）", r"$\theta$", r"$E(X)=\dfrac{1+\theta}{2}$", r"$\hat{\theta}=2\bar{X}-1$"],
                    [r"对称均匀 $U(-\theta,\theta)$", r"$\theta$", r"$E(X)=0$（失效！），$E(X^2)=\dfrac{\theta^2}{3}$", r"$\hat{\theta}=\sqrt{\dfrac{3}{n}\sum_{i=1}^n X_i^2}$"],
                    [r"指数分布 $E(\lambda)$（习题 7-2）", r"$\lambda$", r"$E(X)=\dfrac{1}{\lambda}$", r"$\hat{\lambda}=\dfrac{1}{\bar{X}}$"],
                    [r"几何分布 $G(p)$（习题 7-3）", r"$p$", r"$E(X)=\dfrac{1}{p}$", r"$\hat{p}=\dfrac{1}{\bar{X}}$"],
                    [r"二项分布 $B(N,p)$（$N$ 已知，习题 7-4）", r"$p$", r"$E(X)=Np$", r"$\hat{p}=\dfrac{\bar{X}}{N}$"],
                    [r"正态分布 $N(\mu,\sigma^2)$", r"$\mu,\sigma^2$", r"$E(X)=\mu,\; D(X)=\sigma^2$", r"$\hat{\mu}=\bar{X},\; \hat{\sigma}^2=B_2=\dfrac{1}{n}\sum(X_i-\bar{X})^2$"],
                ],
            ),
            formula(
                "样本矩定义与矩估计方程组",
                [
                    r"<strong>样本 $k$ 阶原点矩与中心矩</strong>：$$A_k=\frac{1}{n}\sum_{i=1}^n X_i^k\;\;(A_1=\bar{X}),\qquad B_k=\frac{1}{n}\sum_{i=1}^n (X_i-\bar{X})^k$$",
                    r"<strong>关键恒等式（二阶中心矩转原点矩）</strong>：$$B_2=\frac{1}{n}\sum_{i=1}^n (X_i-\bar{X})^2 = \frac{1}{n}\sum_{i=1}^n X_i^2 - \bar{X}^2 = A_2 - A_1^2$$",
                    r"<strong>矩方程组</strong>：$\mu_k(\theta_1,\dots,\theta_m)=A_k\;(k=1,2,\dots,m)$。",
                ],
            ),
            derivation(
                "一步步证明为何联立“均值+方差”与联立“一二阶原点矩”完全等价，并推导出 $U(a,b)$ 双参数矩估计",
                [
                    r"<strong>等价性推导</strong>：联立原始一二阶原点矩方程：① $E(X)=A_1=\bar{X}$；② $E(X^2)=A_2$。把②减去①的平方，左边变成 $E(X^2)-[E(X)]^2=D(X)$，右边变成 $A_2-A_1^2=B_2=\frac{1}{n}\sum(X_i-\bar{X})^2$！因此双参数求矩估计时，直接列方程组 $\begin{cases}E(X)=\bar{X}\\ D(X)=B_2\end{cases}$ 与原点矩方程组完全同解，且清爽无比！",
                    r"<strong>演示双参数 $U(a,b)$ 矩估计推导</strong>：已知 $E(X)=\frac{a+b}{2}$、$D(X)=\frac{(b-a)^2}{12}$。令：$$\frac{a+b}{2}=\bar{X} \implies a+b=2\bar{X},\qquad \frac{(b-a)^2}{12}=B_2 \implies b-a=\sqrt{12B_2}=2\sqrt{3B_2}$$ 两式相加、相减除以 $2$，瞬间解出：$$\hat{a}=\bar{X}-\sqrt{3B_2},\qquad \hat{b}=\bar{X}+\sqrt{3B_2}$$ 若按原点矩 $A_2=\frac{a^2+ab+b^2}{3}$ 硬解要折腾半页纸，用 $D(X)=B_2$ 两行秒杀！",
                ],
            ),
            example(
                "连续型非标准密度矩估计双演练（22–23 概统真题 & 习题 7-5 同款）",
                r"设 $X_1,\dots,X_n$ 为简单随机样本，分别求以下两个总体的未知参数矩估计量：（1）$f(x)=\lambda^2 xe^{-\lambda x}\;(x\gt 0)$（其他为 $0$），未知参数 $\lambda\gt 0$；（2）$p(x;\theta)=\theta x^{\theta-1}\;(0\lt x\lt 1)$（其他为 $0$），未知参数 $\theta\gt 0$。",
                r"两题都是单参数非标准密度！唯一难点在算准总体一阶矩 $E(X)=\int xf(x)\,\mathrm{d}x$：第（1）问用 Gamma 积分公式 $\int_0^{+\infty} t^k e^{-t}\,\mathrm{d}t=k!$；第（2）问直接用幂函数积分公式！",
                [
                    r"<strong>求解第（1）问（22–23 真题）</strong>：计算总体一阶原点矩 $E(X)$，作换元 $t=\lambda x$（$x=\frac{t}{\lambda},\; \mathrm{d}x=\frac{\mathrm{d}t}{\lambda}$）：$$E(X)=\int_0^{+\infty} x\cdot \lambda^2 xe^{-\lambda x}\,\mathrm{d}x = \int_0^{+\infty} \lambda^2\left(\frac{t}{\lambda}\right)^2 e^{-t}\frac{\mathrm{d}t}{\lambda}=\frac{1}{\lambda}\int_0^{+\infty} t^2e^{-t}\,\mathrm{d}t = \frac{2!}{\lambda}=\frac{2}{\lambda}$$ 令总体一阶矩等于样本一阶矩：$$\frac{2}{\lambda}=\bar{X} \implies \hat{\lambda}=\frac{2}{\bar{X}}$$",
                    r"<strong>求解第（2）问（习题 7-5）</strong>：计算总体一阶原点矩 $E(X)$：$$E(X)=\int_0^1 x\cdot \theta x^{\theta-1}\,\mathrm{d}x = \theta\int_0^1 x^\theta\,\mathrm{d}x = \theta\left[\frac{x^{\theta+1}}{\theta+1}\right]_0^1 = \frac{\theta}{\theta+1}$$ 令 $\dfrac{\theta}{\theta+1}=\bar{X}$，去分母整理：$$\theta = \bar{X}\theta + \bar{X} \implies (1-\bar{X})\theta = \bar{X} \implies \hat{\theta}=\frac{\bar{X}}{1-\bar{X}}$$",
                ],
                r"<strong>量纲与范围秒验</strong>：第（2）问样本全部在 $(0,1)$ 内，故 $0\lt\bar{X}\lt 1$，因此 $\frac{\bar{X}}{1-\bar{X}}\gt 0$ 必为正数！且 $\bar{X}$ 越靠近 $1$，数据越偏右，幂指数 $\hat{\theta}$ 越大，直觉完全相符！",
                tag="压轴真题",
            ),
            example(
                "高频分布矩估计与一阶矩失效特例（18–19 真题 + 习题 7-3/7-4）",
                r"分别求下列未知参数的矩估计量：（1）$X\sim U(1,\theta)$，求 $\theta$；（2）$X\sim B(N,p)$（$N$ 已知），求 $p$；（3）$X\sim U(-\theta,\theta)\;(\theta\gt 0)$，求 $\theta$。",
                r"前两问直接套熟记的期望公式一步反解；第（3）问 $E(X)=0$ <strong>不含未知参数 $\theta$</strong>，触发“一阶矩失效警报”，立刻换二阶原点矩 $E(X^2)=A_2$！",
                [
                    r"<strong>（1）$X\sim U(1,\theta)$</strong>：$E(X)=\dfrac{1+\theta}{2}=\bar{X} \implies \hat{\theta}=2\bar{X}-1$。",
                    r"<strong>（2）$X\sim B(N,p)$</strong>：$E(X)=Np=\bar{X} \implies \hat{p}=\dfrac{\bar{X}}{N}$（若总体为几何分布 $G(p)$，由 $E(X)=\frac{1}{p}=\bar{X}$ 得 $\hat{p}=\dfrac{1}{\bar{X}}$）。",
                    r"<strong>（3）$X\sim U(-\theta,\theta)$（一阶失效改二阶！）</strong>：由于密度关于原点对称，$E(X)=0$ 不含 $\theta$。改求总体二阶原点矩：$$E(X^2)=D(X)+[E(X)]^2=\frac{[\theta-(-\theta)]^2}{12}+0=\frac{\theta^2}{3}$$ 令 $\dfrac{\theta^2}{3}=A_2=\dfrac{1}{n}\sum_{i=1}^n X_i^2$，因 $\theta\gt 0$，开正根得：$$\hat{\theta}=\sqrt{\frac{3}{n}\sum_{i=1}^n X_i^2}$$",
                ],
                r"<strong>特别注意</strong>：正态分布 $N(\mu,\sigma^2)$ 中 $\sigma^2$ 的矩估计是 $B_2=\frac{1}{n}\sum(X_i-\bar{X})^2$（分母是 $n$），而不是样本方差 $S^2$（分母是 $n-1$）！考试若问“矩估计”必须写分母 $n$，问“无偏估计”才写 $S^2$！",
                tag="真题母题",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    r"<strong>坑 1：把矩估计的方差分母写成 $n-1$</strong>。用 $D(X)=B_2$ 推出的永远是 $B_2=\frac{1}{n}\sum(X_i-\bar{X})^2$，分母是 $n$！",
                    r"<strong>坑 2：结果忘记写大写字母 $X_i,\; \bar{X}$</strong>。估计量是随机变量，写小写 $\bar{x}$ 可能被严谨阅卷扣分！",
                    r"<strong>坑 3：一阶矩不含参数时愣在原地</strong>。凡遇对称零均值分布（如 $U(-\theta,\theta)$、$N(0,\sigma^2)$），立马启用二阶原点矩 $E(X^2)=A_2$！",
                ],
            ),
            tip(
                "宋浩 / 余丙森速记口诀",
                r"<strong>“几参数、几阶矩，总体矩等于样本矩；一阶失灵找二阶，双参用 $D(X)=B_2$ 最省力；估计量写大写 $\bar{X}$，算完验正负！”</strong>",
            ),
        ),
        # ==================== 7.2 ====================
        section(
            f"{p}-s2",
            "7.2 点估计之极大似然估计法（MLE）——驻点法与边界单调全解",
            "压轴 · 年年必考",
            intuition(
                "“既然这件事已经发生了，那让它发生概率最大的参数就是真相！”",
                [
                    r"假设你面前有一个不透明黑箱，里面要么是“99 个黑球 1 个白球”（$\theta=0.99$），要么是“1 个黑球 99 个白球”（$\theta=0.01$）。你只伸手摸了一次，摸出一颗<strong>黑球</strong>！现在让你猜箱子里的黑球比例 $\theta$，正常人 $100\%$ 会猜 $0.99$！",
                    r"为什么？因为你潜意识里用到了统计学大师 Fisher 提出的<strong>极大似然原理</strong>：<strong>已经观测到的这一组样本 $(x_1,x_2,\dots,x_n)$ 既然真真切切地发生了，我们就认为它的联合发生概率（似然函数 $L(\theta)$）应当是最大的！</strong>于是把样本观测值固定当常数，把未知参数 $\theta$ 当自变量，求 $L(\theta)$ 的最大值点 $\hat{\theta}$，就得到了<strong>极大似然估计（MLE）</strong>！",
                ],
            ),
            principle(
                "MLE 标准四步法与“参数躲进定义域”边界特例",
                [
                    r"<strong>似然函数 $L(\theta)$ 的构造</strong>：因简单随机样本相互独立同分布，样本联合分布就是各单个分布连乘！<ul><li><strong>离散型总体</strong>：$L(\theta)=\prod_{i=1}^n P(X=x_i;\theta)$；</li><li><strong>连续型总体</strong>：$L(\theta)=\prod_{i=1}^n f(x_i;\theta)$。</li></ul>",
                    r"<strong>为什么要先取自然对数 $\ln L(\theta)$？</strong>因为 $\ln u$ 在 $u\gt 0$ 上严格单调递增，$\ln L(\theta)$ 与 $L(\theta)$ 在<strong>完全同一个点</strong>取得最大值！而且取对数后，“连乘 $\prod$”一秒变成“连加 $\sum$”，“指数 $e^{-\lambda\sum x_i}$”一秒降成多项式，求导爽得飞起！",
                    r"<strong>两大题型分支（务必先看参数位置！）</strong>：<ul><li><strong>常规驻点型（90% 考题）</strong>：参数 $\theta$ 只出现在解析式里，不在 $x$ 的取值范围边界里 $\implies$ 走标准四步：<strong>一乘似然 $\to$ 二取对数 $\to$ 三求导令零解驻点 $\to$ 四换大写得估计量</strong>！</li><li><strong>边界单调型（10% 拉分杀手，如 $U(0,\theta)$）</strong>：参数 $\theta$ 出现在<strong>自变量 $x$ 的取值区间端点</strong>（如 $0\lt x\lt\theta$）！此时所有样本必须满足 $0\lt x_i\lt\theta \iff \theta\ge \max(x_1,\dots,x_n)$，而 $L(\theta)=\frac{1}{\theta^n}$ 在 $\theta\ge\max x_i$ 上严格递减，求导方程 $-\frac{n}{\theta}=0$ 无解！最大值直接落在<strong>可行域左边界 $\hat{\theta}=\max(X_1,\dots,X_n)$</strong>！</li></ul>",
                ],
            ),
            diagram(
                "极大似然估计（MLE）完整决策与分岔流程图",
                r"""                    写似然函数 L(θ) = ∏ f(xᵢ; θ) (离散用 ∏ P(X=xᵢ; θ))
                                         │
                        检查: 未知参数 θ 是否出现在 x 的取值范围端点中?
                        ┌────────────────┴────────────────┐
                       否(常规型)                        是(边界单调型, 如 U(0,θ))
                        ▼                                 ▼
              取对数 ln L(θ) (乘→加)              写出所有样本同时落入范围的约束:
                        │                        例如 ∀i: xᵢ ≤ θ  <=>  θ ≥ max(xᵢ)
              求导(多参求偏导)令 = 0                      │
              d(ln L)/dθ = 0                     分析 L(θ) 在约束区间上的单调性
                        │                        (递减取左端点, 递增取右端点!)
              解出驻点 θ̂(x₁,...,xₙ)                       ▼
                        └────────────────┬────────────────┘
                                         ▼
              【最后必做】若题目要求“估计量”，将小写 xᵢ, x̄ 全部换回大写 Xᵢ, X̄!""",
                r"牢记：同一个分布的矩估计量与极大似然估计量<strong>有时相同</strong>（如指数、二项、正态），<strong>有时完全不同</strong>（如习题 7-5 的 $p(x;\theta)=\theta x^{\theta-1}$ 和均匀分布 $U(0,\theta)$）！",
            ),
            formula(
                "对数似然方程（单参数与双参数）",
                [
                    r"<strong>单参数似然方程</strong>：$$\frac{\mathrm{d}\ln L(\theta)}{\mathrm{d}\theta}=0$$",
                    r"<strong>双参数似然方程组</strong>（例如正态分布同时估计 $\mu$ 和 $\sigma^2$）：$$\begin{cases}\dfrac{\partial\ln L(\mu,\sigma^2)}{\partial\mu}=0,\\[6pt] \dfrac{\partial\ln L(\mu,\sigma^2)}{\partial\sigma^2}=0.\end{cases}$$",
                ],
            ),
            derivation(
                r"一步步手推正态总体 $N(\mu,\sigma^2)$ 的双参数 MLE（看清为何 $\hat{\sigma}^2$ 分母是 $n$！）",
                [
                    r"<strong>第一步：写联合似然函数</strong>。令 $\theta_1=\mu,\; \theta_2=\sigma^2$（把整个 $\sigma^2$ 当作一个变量求偏导最简洁！）：$$L(\mu,\sigma^2)=\prod_{i=1}^n \frac{1}{\sqrt{2\pi\sigma^2}}\exp\!\left(-\frac{(x_i-\mu)^2}{2\sigma^2}\right)=(2\pi)^{-n/2}(\sigma^2)^{-n/2}\exp\!\left(-\frac{1}{2\sigma^2}\sum_{i=1}^n(x_i-\mu)^2\right)$$",
                    r"<strong>第二步：取自然对数</strong>：$$\ln L(\mu,\sigma^2)=-\frac{n}{2}\ln(2\pi)-\frac{n}{2}\ln(\sigma^2)-\frac{1}{2\sigma^2}\sum_{i=1}^n(x_i-\mu)^2$$",
                    r"<strong>第三步：分别对 $\mu$ 和 $\sigma^2$ 求偏导令为 $0$</strong>：<ul><li>对 $\mu$ 求偏导：$\dfrac{\partial\ln L}{\partial\mu}=\dfrac{1}{\sigma^2}\sum_{i=1}^n(x_i-\mu)=0 \implies \sum x_i - n\mu=0 \implies \hat{\mu}=\bar{x}$；</li><li>对 $\sigma^2$ 求偏导（将 $\sigma^2$ 视为整体 $v$）：$\dfrac{\partial\ln L}{\partial v}=-\dfrac{n}{2v}+\dfrac{1}{2v^2}\sum_{i=1}^n(x_i-\mu)^2=0$，两边同乘 $2v^2$ 得 $-nv+\sum(x_i-\mu)^2=0$，代入 $\hat{\mu}=\bar{x}$ 解得 $\hat{\sigma}^2=\dfrac{1}{n}\sum_{i=1}^n(x_i-\bar{x})^2$！</li></ul>",
                    r"<strong>第四步：换回大写写出 MLE 估计量</strong>：$\hat{\mu}=\bar{X},\; \hat{\sigma}^2=\dfrac{1}{n}\sum_{i=1}^n(X_i-\bar{X})^2=B_2$（注意：正态方差的 MLE 也是除以 $n$，是有偏的！）。",
                ],
            ),
            example(
                "22–23 真题 & 习题 7-5 连续型密度 MLE 标准四步精讲",
                r"分别求以下两总体未知参数的极大似然估计量：（1）$f(x)=\lambda^2 xe^{-\lambda x}\;(x\gt 0)$，未知参数 $\lambda\gt 0$；（2）$p(x;\theta)=\theta x^{\theta-1}\;(0\lt x\lt 1)$，未知参数 $\theta\gt 0$。",
                r"两题均属于常规驻点型！连乘时盯紧“常数因子连乘 $n$ 次变成 $n$ 次方”（$\prod \lambda^2=\lambda^{2n}$、$\prod \theta=\theta^n$），取对数后求导秒出！",
                [
                    r"<strong>求解第（1）问（22–23 真题）</strong>：<ul><li>① <strong>写似然函数</strong>（$x_i\gt 0$）：$$L(\lambda)=\prod_{i=1}^n \left(\lambda^2 x_i e^{-\lambda x_i}\right)=\lambda^{2n}\left(\prod_{i=1}^n x_i\right)\exp\!\left(-\lambda\sum_{i=1}^n x_i\right)$$</li><li>② <strong>取对数</strong>：$$\ln L(\lambda)=2n\ln\lambda + \sum_{i=1}^n\ln x_i - \lambda\sum_{i=1}^n x_i$$</li><li>③ <strong>求导令零解驻点</strong>：$$\frac{\mathrm{d}\ln L}{\mathrm{d}\lambda}=\frac{2n}{\lambda}-\sum_{i=1}^n x_i=0 \implies \hat{\lambda}=\frac{2n}{\sum_{i=1}^n x_i}=\frac{2}{\bar{x}}$$ （二阶导 $-\frac{2n}{\lambda^2}\lt 0$，确为唯一极大值点。）</li><li>④ <strong>换回大写得估计量</strong>：$\hat{\lambda}=\dfrac{2}{\bar{X}}$（与 7.1 讲的矩估计量恰好相同！）。</li></ul>",
                    r"<strong>求解第（2）问（习题 7-5）</strong>：<ul><li>① <strong>写似然函数</strong>（$0\lt x_i\lt 1$）：$L(\theta)=\prod_{i=1}^n \theta x_i^{\theta-1}=\theta^n\prod_{i=1}^n x_i^{\theta-1}$；</li><li>② <strong>取对数</strong>：$\ln L(\theta)=n\ln\theta + (\theta-1)\sum_{i=1}^n \ln x_i$；</li><li>③ <strong>求导令零</strong>：$$\frac{\mathrm{d}\ln L}{\mathrm{d}\theta}=\frac{n}{\theta}+\sum_{i=1}^n \ln x_i=0 \implies \hat{\theta}=-\frac{n}{\sum_{i=1}^n \ln x_i}$$</li><li>④ <strong>换回大写得估计量</strong>：$\hat{\theta}=-\dfrac{n}{\sum_{i=1}^n \ln X_i}$！</li></ul>",
                ],
                r"<strong>符号正负验算</strong>：第（2）问前面带了个负号，会不会是负数？绝对不会！因为样本 $X_i\in(0,1)$，取对数 $\ln X_i\lt 0$，分母恒负，前面加负号正好负负得正 $\hat{\theta}\gt 0$！并且你会发现它和 7.1 讲算出的矩估计量 $\frac{\bar{X}}{1-\bar{X}}$ <strong>长相完全不同</strong>，这是极高频的对比考点！",
                tag="压轴真题",
            ),
            example(
                r"离散型二项分布 MLE（18–19 真题）+ 边界单调型 $U(0,\theta)$ MLE",
                r"（1）设总体 $X\sim B(N,p)$（$N$ 已知，$0\lt p\lt 1$ 未知），$X_1,\dots,X_n$ 为样本，求 $p$ 的极大似然估计量；（2）设总体 $X\sim U(0,\theta)\;(\theta\gt 0$ 未知$)$，求 $\theta$ 的极大似然估计量。",
                r"第（1）问离散型似然函数用分布律连乘，组合数 $\binom{N}{x_i}$ 不含 $p$，求导时直接变成 $0$ 消失；第（2）问未知参数 $\theta$ 在区间右端点 $0\lt x\lt\theta$ 里，立刻走<strong>边界单调分支</strong>！",
                [
                    r"<strong>求解第（1）问（18–19 真题，离散型 MLE）</strong>：<ul><li>① <strong>写似然函数</strong>：$$L(p)=\prod_{i=1}^n \binom{N}{x_i}p^{x_i}(1-p)^{N-x_i}=\left[\prod_{i=1}^n\binom{N}{x_i}\right]\cdot p^{\sum_{i=1}^n x_i}(1-p)^{nN-\sum_{i=1}^n x_i}$$</li><li>② <strong>取对数</strong>（记常数 $C=\sum\ln\binom{N}{x_i}$）：$$\ln L(p)=C + \left(\sum_{i=1}^n x_i\right)\ln p + \left(nN-\sum_{i=1}^n x_i\right)\ln(1-p)$$</li><li>③ <strong>求导令零</strong>（注意 $\frac{\mathrm{d}}{\mathrm{d}p}\ln(1-p)=\frac{-1}{1-p}$ 别漏负号！）：$$\frac{\mathrm{d}\ln L}{\mathrm{d}p}=\frac{\sum x_i}{p}-\frac{nN-\sum x_i}{1-p}=0 \implies (1-p)\sum x_i = p\left(nN-\sum x_i\right) \implies \sum x_i = nNp$$ 解得 $\hat{p}=\dfrac{\sum x_i}{nN}=\dfrac{\bar{x}}{N}$；</li><li>④ <strong>换回大写得估计量</strong>：$\hat{p}=\dfrac{\bar{X}}{N}$。</li></ul>",
                    r"<strong>求解第（2）问（边界单调型 MLE）</strong>：密度为 $f(x;\theta)=\frac{1}{\theta}\;(0\lt x\lt\theta)$。写出似然函数必须带上全部样本落入范围的约束：$$L(\theta)=\begin{cases}\dfrac{1}{\theta^n}, & \text{对一切 }i\text{ 有 }0\lt x_i\lt\theta\text{（即 }\theta\ge \max(x_1,\dots,x_n)\text{）},\\ 0, & \text{其他}.\end{cases}$$ 可见在可行域 $[\max(x_1,\dots,x_n),\;+\infty)$ 上，$L(\theta)=\theta^{-n}$ 是关于 $\theta$ 的<strong>严格单调递减函数</strong>，因此它在左端点取到唯一最大值：$\hat{\theta}=\max(x_1,\dots,x_n)$。换回大写写出估计量：$$\hat{\theta}_{\text{MLE}}=\max(X_1,X_2,\dots,X_n)$$",
                ],
                r"<strong>同类举一反三</strong>：若总体密度为 $f(x;\theta)=e^{-(x-\theta)}\;(x\ge\theta)$（平移指数分布），约束为对所有 $i$ 有 $x_i\ge\theta \iff \theta\le\min(x_1,\dots,x_n)$，而 $L(\theta)=e^{n\theta-\sum x_i}$ 关于 $\theta$ 严格单调递增，故在右边界取最大值 $\hat{\theta}_{\text{MLE}}=\min(X_1,\dots,X_n)$！",
                tag="真题母题",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    r"<strong>坑 1：连乘漏掉参数幂次 $n$</strong>。例如 $\prod_{i=1}^n \frac{1}{\theta}e^{-x_i/\theta}=\theta^{-n}e^{-\frac{1}{\theta}\sum x_i}$，千万别漏写 $-n$ 次方写成 $\frac{1}{\theta}$！",
                    r"<strong>坑 2：对 $\ln(1-p)$ 求导忘乘链式负号 $-1$</strong>。二项/几何分布求 MLE 时，忘记负号会解出荒唐的负数概率！",
                    r"<strong>坑 3：题目要求“估计量”结果写了小写 $x_i,\bar{x}$</strong>。最后一步一定单独写一句“故未知参数的极大似然估计量为 $\hat{\theta}=\dots$（大写 $X_i,\bar{X}$）”！",
                ],
            ),
            tip(
                "宋浩 / 余丙森速记口诀",
                r"<strong>“极大似然四步曲：一乘似然看幂次，二取对数乘变加，三求导零解驻点，四换大写估计量；参数跑进区间里，别求导、看单调、直接取边界！”</strong>",
            ),
        ),
        # ==================== 7.3 ====================
        section(
            f"{p}-s3",
            "7.3 估计量的评选标准：无偏性、有效性（与相合性）",
            "高频 · 必考",
            intuition(
                r"同样都在猜真值 $\theta$，怎么给不同的估计量“打分排名”？",
                [
                    r"假如要估计总体均值 $\mu$，张三说用全部数据的平均值 $\bar{X}$，李四说用加权平均 $\frac{1}{5}X_1+\frac{3}{10}X_2+\frac{1}{2}X_3$，王五更懒，说干脆只看第一个数据 $X_1$！这三个人谁猜得最好？",
                    r"把估计参数想象成<strong>打靶射击</strong>（真值 $\theta$ 是靶心）：<br>① <strong>无偏性（准不准）</strong>：你反复抽样打一万发子弹，落点的<strong>平均中心 $E(\hat{\theta})$ 必须正好落在靶心 $\theta$ 上</strong>，不能系统性偏左或偏右！<br>② <strong>有效性（稳不稳）</strong>：在<strong>大家全都是无偏（准）的前提</strong>下，谁的弹着点分布最紧凑（<strong>方差 $D(\hat{\theta})$ 越小</strong>），谁就更有效！<br>③ <strong>相合性（多练能不能百发百中）</strong>：当样本容量 $n\to\infty$ 时，估计量 $\hat{\theta}_n$ 能否依概率收敛到真值 $\theta$！",
                ],
            ),
            principle(
                "三大评选标准与“先验无偏，再比方差”铁律",
                [
                    r"<strong>铁律：比较有效性之前，必须先检验所有候选估计量是否无偏！</strong>这是一个极其经典的考场陷阱（如习题 7-7 中的 $\hat{\mu}_3$）：哪怕一个常数估计量 $\hat{\theta}\equiv 0$ 方差小到等于 $0$，但它根本偏离靶心（有偏！），直接零分淘汰，根本没资格参加有效性比拼！",
                    r"<strong>线性无偏估计量的快速判别法则</strong>：对独立同分布样本 $X_1,\dots,X_n$（均值 $\mu$、方差 $\sigma^2$），线性组合 $\hat{\mu}=\sum_{i=1}^n c_i X_i$ 是 $\mu$ 的无偏估计量 $\iff$ <strong>所有权重系数之和等于 $1$（$\sum_{i=1}^n c_i=1$）</strong>！此时其方差为 $D(\hat{\mu})=\sigma^2\sum_{i=1}^n c_i^2$，只需直接比较<strong>系数平方和 $\sum c_i^2$</strong>，越小越有效！",
                ],
            ),
            diagram(
                "估计量打靶四象限直觉模型",
                r"""       [1] 无偏 + 有效 (冠军!)     [2] 无偏 + 低效 (准但太散)     [3] 有偏 + 集中 (直接淘汰!)
             .-------.                   .-------.                   .-------.
           /    * *    \               /  *     *  \               /           \
          |    * ⊕ *    |             |      ⊕   *  |             |      ⊕   ** |
           \    * *    /               \ *     *   /               \        ** /
             '-------'                   '-------'                   '-------'
          E(θ̂)=θ, D(θ̂)很小             E(θ̂)=θ, D(θ̂)很大           E(θ̂)≠θ (靶心都没瞄准!)""",
                r"在所有无偏线性估计量中，等权样本均值 $\bar{X}=\frac{1}{n}\sum X_i$ 的方差 $\frac{\sigma^2}{n}$ 达到绝对下限（最佳线性无偏估计）！",
            ),
            table(
                ["评选标准", "严格数学定义", "考场验证动作 / 常见结论"],
                [
                    ["<strong>无偏性</strong>", r"$E(\hat{\theta})=\theta$（对一切 $\theta\in\Theta$ 恒成立）", r"算期望；$\bar{X}$ 无偏估计 $\mu$，$S^2$ 无偏估计 $\sigma^2$，$B_2$ 有偏"],
                    ["<strong>有效性</strong>", r"在 $\hat{\theta}_1,\hat{\theta}_2$ <strong>均无偏</strong>前提下，$D(\hat{\theta}_1)\le D(\hat{\theta}_2)$（且严格不等点存在）", r"<strong>先验无偏踢出局，再算方差比大小</strong>，越小越有效"],
                    ["<strong>相合性（一致性）</strong>", r"$\hat{\theta}_n \xrightarrow{P} \theta$（$n\to\infty$）", r"充分条件：$\lim_{n\to\infty}E(\hat{\theta}_n)=\theta$ 且 $\lim_{n\to\infty}D(\hat{\theta}_n)=0$（由切比雪夫保证）"],
                ],
            ),
            formula(
                "线性估计量无偏与有效性速判公式 & 相合性充分条件",
                [
                    r"<strong>线性无偏估计量 $\hat{\mu}=\sum_{i=1}^n c_i X_i$</strong>：$$\text{无偏条件: }\sum_{i=1}^n c_i = 1,\qquad \text{方差: } D(\hat{\mu})=\left(\sum_{i=1}^n c_i^2\right)\sigma^2$$",
                    r"<strong>切比雪夫相合性充分条件</strong>：若 $\lim_{n\to\infty} E(\hat{\theta}_n)=\theta$（无偏或渐近无偏）且 $\lim_{n\to\infty} D(\hat{\theta}_n)=0$，则 $\hat{\theta}_n$ 必为 $\theta$ 的相合估计量。",
                ],
            ),
            derivation(
                r"用柯西-施瓦茨不等式严密证明：$\bar{X}$ 是 $\mu$ 的最小方差线性无偏估计！",
                [
                    r"设任意线性统计量 $\hat{\mu}=\sum_{i=1}^n c_i X_i$ 为 $\mu$ 的无偏估计量。由 $E(\hat{\mu})=\left(\sum_{i=1}^n c_i\right)\mu = \mu$ 对任意 $\mu\in\mathbb{R}$ 恒成立，必有约束 $\sum_{i=1}^n c_i = 1$。",
                    r"由样本独立同分布，其方差为 $D(\hat{\mu})=\sigma^2\sum_{i=1}^n c_i^2$。",
                    r"对向量 $(c_1,\dots,c_n)$ 与 $(1,\dots,1)$ 应用柯西-施瓦茨不等式：$$1 = \left(\sum_{i=1}^n c_i\cdot 1\right)^2 \le \left(\sum_{i=1}^n c_i^2\right)\left(\sum_{i=1}^n 1^2\right) = n\sum_{i=1}^n c_i^2 \implies \sum_{i=1}^n c_i^2 \ge \frac{1}{n}$$",
                    r"等号成立当且仅当 $(c_1,\dots,c_n)$ 与 $(1,\dots,1)$ 成比例，即 $c_1=c_2=\cdots=c_n=\dfrac{1}{n}$——正好就是样本均值 $\bar{X}$！因此 $D(\hat{\mu})\ge \dfrac{\sigma^2}{n}=D(\bar{X})$，证毕！",
                ],
            ),
            example(
                "三估计量无偏性与有效性完整比拼（习题 7-7 原题同款）",
                r"设总体 $X\sim N(\mu, 1)$，$X_1,X_2,X_3$ 为其一个简单随机样本，考虑以下三个统计量：（1）$\hat{\mu}_1=\dfrac{1}{5}X_1+\dfrac{3}{10}X_2+\dfrac{1}{2}X_3$；（2）$\hat{\mu}_2=\dfrac{1}{3}X_1+\dfrac{1}{4}X_2+\dfrac{5}{12}X_3$；（3）$\hat{\mu}_3=\dfrac{1}{3}X_1+\dfrac{1}{5}X_2+\dfrac{1}{12}X_3$。试判定哪些是 $\mu$ 的无偏估计量，并说明在无偏估计量中哪一个更有效。",
                r"切忌一上来就直接算三个方差比最小——一定要<strong>先逐个算期望验无偏</strong>，把有偏的 $\hat{\mu}_3$ 当场淘汰，再对通过无偏初审的 $\hat{\mu}_1,\hat{\mu}_2$ 算方差比小！",
                [
                    r"<strong>第一步：逐一检验无偏性</strong>（已知 $E(X_i)=\mu,\; D(X_i)=1$）：<ul><li>$E(\hat{\mu}_1)=\left(\dfrac{1}{5}+\dfrac{3}{10}+\dfrac{1}{2}\right)\mu = \dfrac{2+3+5}{10}\mu = \mu \implies$ <strong>是无偏估计量</strong>；</li><li>$E(\hat{\mu}_2)=\left(\dfrac{1}{3}+\dfrac{1}{4}+\dfrac{5}{12}\right)\mu = \dfrac{4+3+5}{12}\mu = \mu \implies$ <strong>是无偏估计量</strong>；</li><li>$E(\hat{\mu}_3)=\left(\dfrac{1}{3}+\dfrac{1}{5}+\dfrac{1}{12}\right)\mu = \dfrac{20+12+5}{60}\mu = \dfrac{37}{60}\mu \neq \mu \implies$ <strong>不是无偏估计量，直接淘汰！</strong></li></ul>",
                    r"<strong>第二步：比较两个无偏估计量 $\hat{\mu}_1,\hat{\mu}_2$ 的方差（有效性）</strong>。利用样本相互独立且 $D(X_i)=1$：<ul><li>$D(\hat{\mu}_1)=\left(\dfrac{1}{5}\right)^2+\left(\dfrac{3}{10}\right)^2+\left(\dfrac{1}{2}\right)^2=\dfrac{1}{25}+\dfrac{9}{100}+\dfrac{1}{4}=\dfrac{4+9+25}{100}=\dfrac{38}{100}=0.38$；</li><li>$D(\hat{\mu}_2)=\left(\dfrac{1}{3}\right)^2+\left(\dfrac{1}{4}\right)^2+\left(\dfrac{5}{12}\right)^2=\dfrac{1}{9}+\dfrac{1}{16}+\dfrac{25}{144}=\dfrac{16+9+25}{144}=\dfrac{50}{144}=\dfrac{25}{72}\approx 0.3472$。</li></ul>",
                    r"<strong>第三步：下结论</strong>。因为 $\hat{\mu}_1,\hat{\mu}_2$ 均为无偏估计量，且 $D(\hat{\mu}_2)=\frac{25}{72}\lt D(\hat{\mu}_1)=\frac{19}{50}$，所以<strong>$\hat{\mu}_2$ 比 $\hat{\mu}_1$ 更有效</strong>！",
                ],
                r"<strong>直觉复盘</strong>：$\hat{\mu}_3$ 虽然方差最小（仅 $0.158$），但它连靶心都没瞄准（有偏），绝不能选！而 $\hat{\mu}_2$ 的权重 $(\frac{1}{3},\frac{1}{4},\frac{5}{12})$ 比 $\hat{\mu}_1$ 的 $(0.2,0.3,0.5)$ 更接近均匀分配 $(\frac{1}{3},\frac{1}{3},\frac{1}{3})$，所以方差更小、更逼近最优的 $\bar{X}$（方差 $0.3333$）！",
                tag="真题母题",
            ),
            example(
                "极大似然估计纠偏构无偏估计 + 与矩估计有效性大对决",
                r"设总体 $X\sim U(0,\theta)\;(\theta\gt 0)$，$X_1,\dots,X_n\;(n\ge 2)$ 为简单随机样本。由前两讲已知：矩估计量 $\hat{\theta}_1=2\bar{X}$，极大似然估计量 $M=\max(X_1,\dots,X_n)$。（1）验证 $M$ 是有偏的，并乘一个纠偏常数构造无偏估计量 $\hat{\theta}_2=cM$；（2）比较 $\hat{\theta}_1$ 与 $\hat{\theta}_2$ 谁更有效？",
                r"这是数理统计教材极具启发性的经典题！先由第 3 章极值分布写出 $M$ 的密度 $f_M(x)=\frac{nx^{n-1}}{\theta^n}$，算出 $E(M)$ 一眼看清偏差系数，纠偏后再算方差比高低！",
                [
                    r"<strong>（1）算 $E(M)$ 并纠偏构造无偏估计 $\hat{\theta}_2$</strong>。对 $0\lt x\lt\theta$，$F_M(x)=[F_X(x)]^n=\left(\frac{x}{\theta}\right)^n$，求导得密度 $f_M(x)=\dfrac{nx^{n-1}}{\theta^n}\;(0\lt x\lt\theta)$。于是：$$E(M)=\int_0^\theta x\cdot\frac{nx^{n-1}}{\theta^n}\,\mathrm{d}x=\frac{n}{\theta^n}\left[\frac{x^{n+1}}{n+1}\right]_0^\theta=\frac{n}{n+1}\theta \neq \theta$$ 可见 MLE 样本最大值 $M$ 永远系统性略低于真边界 $\theta$（有偏！）。令 $E(cM)=c\cdot\frac{n}{n+1}\theta=\theta$，得纠偏常数 $c=\dfrac{n+1}{n}$，故无偏估计量为：$$\hat{\theta}_2=\frac{n+1}{n}\max(X_1,\dots,X_n)$$",
                    r"<strong>（2）比较两个无偏估计量 $\hat{\theta}_1=2\bar{X}$ 与 $\hat{\theta}_2$ 的方差</strong>：<ul><li>先算矩估计 $\hat{\theta}_1=2\bar{X}$：$E(\hat{\theta}_1)=2\cdot\frac{\theta}{2}=\theta$（无偏），方差为：$$D(\hat{\theta}_1)=4D(\bar{X})=4\cdot\frac{\theta^2/12}{n}=\frac{\theta^2}{3n}$$</li><li>再算纠偏 MLE $\hat{\theta}_2=\frac{n+1}{n}M$：先算 $E(M^2)=\int_0^\theta \frac{nx^{n+1}}{\theta^n}\,\mathrm{d}x=\frac{n}{n+2}\theta^2$，于是：$$D(M)=\frac{n}{n+2}\theta^2-\frac{n^2}{(n+1)^2}\theta^2=\frac{n[(n+1)^2-n(n+2)]}{(n+2)(n+1)^2}\theta^2=\frac{n\theta^2}{(n+2)(n+1)^2}$$ 从而 $D(\hat{\theta}_2)=\left(\frac{n+1}{n}\right)^2 D(M)=\dfrac{\theta^2}{n(n+2)}$！</li></ul>",
                    r"<strong>结论对比</strong>：当 $n\ge 2$ 时，$n+2\gt 3 \implies \dfrac{\theta^2}{n(n+2)} \lt \dfrac{\theta^2}{3n}$！因此 <strong>$\hat{\theta}_2$ 比矩估计 $\hat{\theta}_1$ 更有效</strong>（且 $n$ 越大，优势呈 $n$ 倍暴增！）",
                ],
                r"代入 $n=10$ 感受差距：矩估计方差 $\frac{\theta^2}{30}$，纠偏最大值的方差仅 $\frac{\theta^2}{120}$，精度暴涨 $4$ 倍！",
                tag="拔高母题",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    r"<strong>坑 1：漏掉“均无偏”前提直接比方差</strong>。看到一道题有三个估计量，务必先算期望把有偏的淘汰掉，且在卷面上明确写出“由于 $\hat{\mu}_3$ 不是无偏估计量，不参与有效性比较”！",
                    r"<strong>坑 2：算线性组合方差忘平方系数</strong>。$D(c_1X_1+c_2X_2)=c_1^2D(X_1)+c_2^2D(X_2)$，别直接把 $c_1+c_2$ 相加！",
                    r"<strong>坑 3：误以为极大似然估计（MLE）一定无偏</strong>。大错！像正态方差的 MLE $B_2=\frac{1}{n}\sum(X_i-\bar{X})^2$ 与均匀分布的 MLE $\max X_i$ 全都是<strong>有偏的</strong>（只是当 $n\to\infty$ 渐近无偏且相合）！",
                ],
            ),
            tip(
                "宋浩 / 余丙森速记口诀",
                r"<strong>“选估先验无偏关，系数之和必为一；有偏一律踢出门，留下无偏比方差；平方和越小越有效，样本均值 $\bar{X}$ 最无敌！”</strong>",
            ),
        ),
        # ==================== 7.4 ====================
        section(
            f"{p}-s4",
            "7.4 单个正态总体的区间估计（4种情形与样本容量反求）",
            "压轴 · 48学时核心",
            intuition(
                "从“射一支箭（点估计）”升级到“撒一张网（区间估计）”",
                [
                    r"点估计就像蒙着眼睛射出一支箭（比如猜这块地面积正好是 $125.0000$ 平方米）——对于连续分布，一支没有宽度的箭恰好正中真实值 $\mu$ 的概率几乎是 $0$！",
                    r"聪明的做法是<strong>撒一张带可靠度保证的网</strong>：我们不再死咬一个孤零零的数字，而是给出一个随机区间 $(\hat{\theta}_L,\; \hat{\theta}_U)$（例如 $(123.01,\; 126.99)$），并保证这张随机的网<strong>覆盖住真实参数 $\theta$ 的概率高达 $1-\alpha$（比如 $95\%$ 或 $99\%$）</strong>！这就是<strong>置信度为 $1-\alpha$ 的置信区间</strong>！",
                    r"<strong>48 学时考纲精准划界</strong>：两个正态总体的均值差/方差比区间估计以及非正态总体区间估计（教材习题 7 第 14–18 题）<strong>均不在 48 学时考核范围内</strong>！把 $100\%$ 精力死磕透下面这<strong>单个正态总体的 4 种情形 + 样本容量反求</strong>，考试区间估计题一分不丢！",
                ],
            ),
            principle(
                "枢轴量（Pivotal Quantity）四步造区间法与置信度/精度权衡",
                [
                    r"<strong>枢轴量统一造区间法</strong>：所有 4 个置信区间公式全靠同一套四步流水线从第 6.4 讲的四大抽样定理变出来：① 选一个<strong>只含待估参数与样本、且分布完全不含任何未知参数</strong>的抽样统计量（叫<strong>枢轴量</strong>）；② 根据置信度 $1-\alpha$，查该分布的双侧分位点写出概率为 $1-\alpha$ 的夹逼不等式；③ 做初等代数变形，把待估参数 $\mu$ 或 $\sigma^2$ 单独剥离到不等式中间；④ 将观测值代入左右端点即得置信区间！",
                    r"<strong>置信度 $1-\alpha$ 与区间长度（精度）的跷跷板关系</strong>：样本容量 $n$ 固定时，想要把握更大（置信度从 $95\%$ 提高到 $99\%$），网就必须撒得更宽（$u_{0.005}=2.576 \gt u_{0.025}=1.96$，精度变差）；想要<strong>既把握大、网又窄（高置信度+高精度）</strong>，唯一解就是<strong>增大样本容量 $n$</strong>！",
                ],
            ),
            diagram(
                "单个正态总体 N(μ, σ²) 四大置信区间“一图秒选决策树”",
                r"""                      【你要估计哪个参数？】
                     ┌──────────┴──────────┐
               估计均值 μ                 估计方差 σ² (若求标准差 σ 最后两端开根号!)
           ┌─────────┴─────────┐       ┌───────────┴───────────┐
        σ² 已知             σ² 未知  μ 已知                   μ 未知
           ▼                   ▼       ▼                       ▼
     枢轴量 U~N(0,1)    枢轴量 T~t(n-1)  χ²=Σ(Xᵢ-μ)²/σ²~χ²(n)   χ²=(n-1)S²/σ²~χ²(n-1)
     X̄ ± u_{α/2}·σ/√n   X̄ ± t_{α/2}(n-1)·S/√n  [分子/χ²_{α/2}(n), 分子/χ²_{1-α/2}(n)]
     (对称加减半宽!)    (自由度必是 n-1!)        (牢记分母【左大右小】! 千万别写反!)""",
                r"牢记：区间估计默认是双侧置信区间，一律查 <strong>$\alpha/2$</strong> 分位点（$95\%$ 查 $0.025$，$90\%$ 查 $0.05$，$99\%$ 查 $0.005$）！",
            ),
            table(
                ["待估参数与条件", "枢轴量及分布", r"$1-\alpha$ 置信区间公式", "考场最高危防坑点"],
                [
                    [r"均值 $\mu$（$\sigma^2$ 已知）", r"$U=\dfrac{\bar{X}-\mu}{\sigma/\sqrt{n}}\sim N(0,1)$", r"$\left(\bar{X}-u_{\alpha/2}\dfrac{\sigma}{\sqrt{n}},\;\bar{X}+u_{\alpha/2}\dfrac{\sigma}{\sqrt{n}}\right)$", r"看清 $N(\mu,4)$ 的 $\sigma=2$ 而非 $4$！"],
                    [r"均值 $\mu$（$\sigma^2$ 未知）", r"$T=\dfrac{\bar{X}-\mu}{S/\sqrt{n}}\sim t(n-1)$", r"$\left(\bar{X}-t_{\alpha/2}(n-1)\dfrac{S}{\sqrt{n}},\;\bar{X}+t_{\alpha/2}(n-1)\dfrac{S}{\sqrt{n}}\right)$", r"自由度必是 <strong>$n-1$</strong>，别误查 $t(n)$！"],
                    [r"方差 $\sigma^2$（$\mu$ 已知）", r"$\dfrac{\sum(X_i-\mu)^2}{\sigma^2}\sim\chi^2(n)$", r"$\left[\dfrac{\sum(X_i-\mu)^2}{\chi^2_{\alpha/2}(n)},\;\dfrac{\sum(X_i-\mu)^2}{\chi^2_{1-\alpha/2}(n)}\right]$", r"自由度 $n$；分母<strong>左大右小</strong>！"],
                    [r"方差 $\sigma^2$（$\mu$ 未知）", r"$\dfrac{(n-1)S^2}{\sigma^2}\sim\chi^2(n-1)$", r"$\left[\dfrac{(n-1)S^2}{\chi^2_{\alpha/2}(n-1)},\;\dfrac{(n-1)S^2}{\chi^2_{1-\alpha/2}(n-1)}\right]$", r"分母<strong>左大右小</strong>；求 $\sigma$ 须开方！"],
                ],
            ),
            formula(
                r"样本容量反求核心不等式（$\sigma^2$ 已知情形）",
                [
                    r"<strong>情形 A（控制区间总长度 $L\le L_0$）</strong>：$$L=2u_{\alpha/2}\frac{\sigma}{\sqrt{n}}\le L_0 \implies n \ge \left(\frac{2u_{\alpha/2}\sigma}{L_0}\right)^2$$",
                    r"<strong>情形 B（控制估计绝对误差 $|\bar{X}-\mu|\le \Delta$，即半宽 $\le\Delta$）</strong>：$$u_{\alpha/2}\frac{\sigma}{\sqrt{n}}\le \Delta \implies n \ge \left(\frac{u_{\alpha/2}\sigma}{\Delta}\right)^2$$ 解出小数后<strong>一律向上取整</strong>！",
                ],
            ),
            derivation(
                "一步步反解枢轴量不等式，彻底看懂为什么方差区间分母必须“左大右小”！",
                [
                    r"<strong>推导均值区间（以 $\sigma^2$ 未知为例）</strong>：因为 $T=\dfrac{\bar{X}-\mu}{S/\sqrt{n}}\sim t(n-1)$ 对称，故有 $P\left(|T|\le t_{\alpha/2}(n-1)\right)=1-\alpha$。展开绝对值并乘以正数 $\frac{S}{\sqrt{n}}$：$$-t_{\alpha/2}(n-1)\frac{S}{\sqrt{n}}\le \bar{X}-\mu \le t_{\alpha/2}(n-1)\frac{S}{\sqrt{n}}$$ 移项把 $\mu$ 留在中间（两边同乘 $-1$ 不等号反向，再加 $\bar{X}$）：$$\bar{X}-t_{\alpha/2}(n-1)\frac{S}{\sqrt{n}}\le \mu \le \bar{X}+t_{\alpha/2}(n-1)\frac{S}{\sqrt{n}}$$",
                    r"<strong>推导方差区间（$\mu$ 未知，看清“取倒数翻面”！）</strong>：因为 $\chi^2=\dfrac{(n-1)S^2}{\sigma^2}\sim\chi^2(n-1)$，查左小右大分位点写出概率 $1-\alpha$ 的区间：$$P\!\left(\chi^2_{1-\alpha/2}(n-1)\le \frac{(n-1)S^2}{\sigma^2}\le \chi^2_{\alpha/2}(n-1)\right)=1-\alpha$$ 注意现在 $\sigma^2$ 在<strong>分母</strong>里！为了把 $\sigma^2$ 翻到分子上来，对三边正数<strong>同时取倒数（不等号方向全部反转！）</strong>：$$\frac{1}{\chi^2_{\alpha/2}(n-1)} \le \frac{\sigma^2}{(n-1)S^2} \le \frac{1}{\chi^2_{1-\alpha/2}(n-1)}$$ 三边再同乘正数 $(n-1)S^2$，瞬间解出：$$\frac{(n-1)S^2}{\chi^2_{\alpha/2}(n-1)} \le \sigma^2 \le \frac{(n-1)S^2}{\chi^2_{1-\alpha/2}(n-1)}$$ <strong>看明白了吧！</strong>因为取了一次倒数，大的 $\chi^2_{\alpha/2}$ 跑到了左端点分母（除大数得小下限），小的 $\chi^2_{1-\alpha/2}$ 跑到了右端点分母（除小数得大上限）！",
                ],
            ),
            example(
                r"电子管寿命：均值 + 标准差双求 $95\%$ 置信区间（习题 7-9 原题同款）",
                r"设某批电子管使用寿命服从正态分布 $N(\mu,\sigma^2)$（$\mu,\sigma^2$ 均未知）。随机抽取 $16$ 只检验，测得平均寿命 $\bar{x}=1950$ 小时，样本标准差 $s=300$ 小时。试分别求：（1）平均寿命 $\mu$ 的 $95\%$ 置信区间；（2）寿命<strong>标准差 $\sigma$</strong> 的 $95\%$ 置信区间。（参考：$t_{0.025}(15)=2.131,\; \chi^2_{0.025}(15)=27.488,\; \chi^2_{0.975}(15)=6.262$）",
                r"先锁定三大参数：$n=16 \Rightarrow$ 自由度 $n-1=15$，$\sqrt{n}=4$；置信度 $95\% \Rightarrow \alpha=0.05 \Rightarrow \alpha/2=0.025$！第（2）问特别睁大眼睛：题目问的是<strong>标准差 $\sigma$</strong> 而不是方差 $\sigma^2$，算完方差区间千万别忘开根号！",
                [
                    r"<strong>（1）求均值 $\mu$ 的 $95\%$ 置信区间（$\sigma^2$ 未知用 $t$ 分布）</strong>：先算半宽：$$\Delta = t_{0.025}(15)\frac{s}{\sqrt{n}} = 2.131\times\frac{300}{\sqrt{16}} = 2.131\times 75 = 159.825$$ 于是 $\mu$ 的 $95\%$ 置信区间为：$$(1950-159.825,\;\; 1950+159.825) = (1790.175,\;\; 2109.825)\text{（小时）}$$",
                    r"<strong>（2）求标准差 $\sigma$ 的 $95\%$ 置信区间（$\mu$ 未知用 $\chi^2$ 分布）</strong>：先算分子离差平方和：$$(n-1)s^2 = 15\times 300^2 = 15\times 90000 = 1350000$$ 代入方差置信区间（<strong>分母左大右小：左除 $27.488$，右除 $6.262$！</strong>）：$$\left[\frac{1350000}{27.488},\;\;\frac{1350000}{6.262}\right] \approx [49112.34,\;\; 215586.07]$$ 两端同时开平方，得到<strong>标准差 $\sigma$</strong> 的 $95\%$ 置信区间：$$\left[\sqrt{49112.34},\;\;\sqrt{215586.07}\right] \approx [221.61,\;\; 464.31]\text{（小时）}$$",
                ],
                r"<strong>双重合理性秒验</strong>：① 均值区间 $(1790, 2110)$ 严格以 $\bar{x}=1950$ 为中心；② 标准差区间 $[221.6, 464.3]$ 确实把点估计 $s=300$ 包在里面且左端小于右端！万一分母写反，左端会比右端大，一眼穿帮！",
                tag="压轴母题",
            ),
            example(
                r"样本容量反求 + $\mu$ 已知求方差置信区间（习题 7-10 & 7-12 双拼母题）",
                r"（1）设总体 $X\sim N(\mu,\; 100)$，若置信度为 $95\%$ 时 $\mu$ 的置信区间<strong>总长度</strong>不超过 $5$，问样本容量 $n$ 至少为多少？若置信度提高到 $99\%$，至少为多少？（参考：$u_{0.025}=1.96,\; u_{0.005}=2.576$）（2）已知果树产量 $X\sim N(218,\; \sigma^2)$（$\mu=218$ 已知！），随机抽 $6$ 棵测得：$221, 191, 202, 205, 256, 236$，求方差 $\sigma^2$ 的 $95\%$ 置信区间。（参考：$\chi^2_{0.025}(6)=14.449,\; \chi^2_{0.975}(6)=1.237$）",
                r"第（1）问看清两处坑：① $N(\mu, 100)$ 的标准差 $\sigma=\sqrt{100}=10$（不是 $100$！）；② 题给的是“<strong>总长度 $L=2\Delta\le 5$</strong>”而不是绝对误差（半宽 $\Delta\le 5$）！第（2）问看清<strong>$\mu=218$ 已知</strong>，用 $\sum(x_i-218)^2$ 且自由度为 $n=6$！",
                [
                    r"<strong>求解第（1）问（样本容量反求）</strong>：这里 $\sigma=10$，总长度公式 $L=2u_{\alpha/2}\dfrac{\sigma}{\sqrt{n}}\le 5$。<ul><li>置信度 $95\%$（$u_{0.025}=1.96$）：$$2\times 1.96\times\frac{10}{\sqrt{n}}\le 5 \implies \sqrt{n}\ge \frac{39.2}{5}=7.84 \implies n\ge 7.84^2=61.4656$$ 向上取整得样本容量 $n$ 至少为 <strong>$62$</strong>；</li><li>置信度 $99\%$（$u_{0.005}=2.576$）：$$2\times 2.576\times\frac{10}{\sqrt{n}}\le 5 \implies \sqrt{n}\ge \frac{51.52}{5}=10.304 \implies n\ge 10.304^2=106.1724$$ 向上取整得样本容量 $n$ 至少为 <strong>$107$</strong>！</li></ul>",
                    r"<strong>求解第（2）问（$\mu=218$ 已知求方差区间）</strong>：逐个计算各样本偏离已知均值 $218$ 的差值 $x_i-218$：$+3,\; -27,\; -16,\; -13,\; +38,\; +18$。算平方和：$$\sum_{i=1}^6 (x_i-218)^2 = 3^2+(-27)^2+(-16)^2+(-13)^2+38^2+18^2 = 9+729+256+169+1444+324 = 2931$$ 代入自由度为 $n=6$ 的卡方方差区间（分母左大右小！）：$$\left[\frac{2931}{14.449},\;\;\frac{2931}{1.237}\right] \approx [202.85,\;\; 2369.44]$$",
                ],
                r"对比第（1）问中若改为习题 7-11 的“绝对误差小于 $50$ 元”，则要求的是<strong>半宽</strong> $u_{0.025}\frac{\sigma}{\sqrt{n}}\le 50$（没有乘 $2$！），审题务必圈出“<strong>区间长度</strong>”还是“<strong>绝对误差</strong>”！",
                tag="真题母题",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    r"<strong>第一大雷：方差置信区间分母写反</strong>。死记“<strong>左大右小</strong>”——左端点除以较大的 $\chi^2_{\alpha/2}$，右端点除以较小的 $\chi^2_{1-\alpha/2}$！",
                    r"<strong>第二大雷：求标准差 $\sigma$ 区间忘记开根号</strong>。算完 $\sigma^2$ 区间务必回头再读一遍题目最后一句问的是“方差”还是“标准差”！",
                    r"<strong>第三大雷：把 $N(\mu,4)$ 当成 $\sigma=4$</strong>（18–19 选择真题原坑！）。$N(\mu,4)$ 的标准差 $\sigma=2$，置信区间是 $\bar{X}\pm u_{\alpha/2}\frac{2}{\sqrt{n}}$！",
                    r"<strong>第四大雷：置信度 $95\%$ 误查 $0.05$ 分位点</strong>。置信区间是双侧区间，两边平分 $\alpha$，永远查 <strong>$\alpha/2$</strong>（$90\%$ 查 $0.05$，$95\%$ 查 $0.025$，$99\%$ 查 $0.005$）！",
                ],
            ),
            tip(
                "宋浩 / 余丙森速记口诀",
                r"<strong>“区间估计双侧查 $\alpha/2$：均值对称加减半宽，$\sigma$ 知用 $u$ 未知 $t(n-1)$；方差卡方倒数翻，分母牢记左大右小，标准差再开方；反求容量看清长与半，解出小数向上进！”</strong>",
            ),
        ),
    ]
