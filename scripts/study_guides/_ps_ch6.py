# -*- coding: utf-8 -*-
"""第6章 样本与抽样分布（4讲零基础精讲，供《概率论与数理统计（48学时）》专用）。"""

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


def build_ps_ch6() -> list[dict]:
    p = "ps-ch4"
    return [
        # ==================== 6.1 ====================
        section(
            f"{p}-s1",
            "6.1 总体、简单随机样本与常用统计量（样本均值与样本方差）",
            "根基 · 必考",
            intuition(
                "概率论 vs 数理统计：从“已知上帝视角”切换到“福尔摩斯探案”",
                [
                    r"前四章（概率论）一直站在“上帝视角”：题目把总体分布 $N(\mu,\sigma^2)$ 甚至参数 $\mu=72,\sigma=12$ 都提前告诉你，让你去算发生某件事的概率。",
                    r"但从第 6 章（<strong>数理统计</strong>）开始，身份彻底反转！现在你变成了“盲人摸象的侦探”：全国高校学生的真实平均身高 $\mu$ 和波动 $\sigma^2$（<strong>总体未知参数</strong>）藏在黑盒子里，你不可能把几百万人全量一遍，只能随机抽 $n$ 个人量出数据 $X_1,X_2,\dots,X_n$（<strong>样本</strong>），再把这组数据加工成一个不含任何未知数的计算指标（<strong>统计量</strong>，如样本均值 $\bar{X}$、样本方差 $S^2$），反过来推测总体的秘密！",
                ],
            ),
            principle(
                "简单随机样本、统计量红线与样本方差为何除以 $n-1$",
                [
                    r"<strong>简单随机样本两大铁律</strong>：从总体 $X$ 抽取的 $X_1,X_2,\dots,X_n$ 被称为简单随机样本，当且仅当同时满足：① <strong>代表性</strong>（每个 $X_i$ 都与总体 $X$ 具有完全相同的分布）；② <strong>独立性</strong>（$X_1,\dots,X_n$ 相互独立）。简称 <strong>i.i.d.（独立同分布）</strong>！注意：抽样前 $X_i$ 是大写随机变量，抽样测出具体数字后 $x_i$ 是小写<strong>样本观测值</strong>。",
                    r"<strong>统计量的绝对红线</strong>：样本的连续函数 $g(X_1,\dots,X_n)$ 称为<strong>统计量</strong>，当且仅当它<strong>不含任何未知参数</strong>！（若 $\mu$ 未知，$\bar{X}-\mu$ 不是统计量；若题干已告知 $\mu=1$，则 $\bar{X}-1$ 是统计量！）",
                    r"<strong>样本方差 $S^2$ 为什么除以 $n-1$ 而不是 $n$？</strong>因为我们用样本均值 $\bar{X}$ 替代了未知的真实中心 $\mu$，而 $\bar{X}$ 本身是由样本算出来的，天生向样本数据靠拢，导致 $\sum(X_i-\bar{X})^2$ 系统性地比 $\sum(X_i-\mu)^2$ 偏小了恰好 $\frac{1}{n}$！为了抵消这种系统性低估，使 $E(S^2)$ 精确等于总体方差 $\sigma^2$（<strong>无偏性</strong>），分母必须从 $n$ 缩小为 $n-1$！",
                ],
            ),
            diagram(
                "数理统计核心推断闭环（贯穿第 6、7、8 章）",
                r"""   [总体 X (未知 μ, σ²)] ──简单随机抽样──► [样本 X₁, X₂, ..., Xₙ (i.i.d.)]
             ▲                                            │
             │ 统计推断(第7章估计 / 第8章检验)               │ 加工打包(不含未知参数!)
             │                                            ▼
             └───────────── 抽样分布定理 ◄───── [统计量: X̄, S², Aₖ, Bₖ]""",
                r"第 6 章的核心任务就是摸清“常用统计量 $\bar{X}$ 和 $S^2$ 自己服从什么概率分布”！",
            ),
            table(
                ["常用统计量名称", "数学表达式", "普适期望 / 性质（不挑总体分布！）"],
                [
                    ["<strong>样本均值</strong>", r"$\bar{X}=\dfrac{1}{n}\sum_{i=1}^n X_i$", r"$E(\bar{X})=\mu,\quad D(\bar{X})=\dfrac{\sigma^2}{n}$"],
                    ["<strong>样本方差</strong>（无偏）", r"$S^2=\dfrac{1}{n-1}\sum_{i=1}^n(X_i-\bar{X})^2=\dfrac{1}{n-1}\left(\sum X_i^2-n\bar{X}^2\right)$", r"<strong>$E(S^2)=\sigma^2=D(X)$</strong>（期末秒杀神技！）"],
                    ["样本标准差", r"$S=\sqrt{S^2}$", r"用于替代未知总体标准差 $\sigma$"],
                    ["样本 $k$ 阶原点矩", r"$A_k=\dfrac{1}{n}\sum_{i=1}^n X_i^k$", r"$A_1=\bar{X}$；第 7 章矩估计核心工具"],
                    ["样本 $k$ 阶中心矩", r"$B_k=\dfrac{1}{n}\sum_{i=1}^n (X_i-\bar{X})^k$", r"$B_2=\dfrac{n-1}{n}S^2$，$E(B_2)=\dfrac{n-1}{n}\sigma^2$（有偏！）"],
                ],
            ),
            formula(
                r"样本均值、样本方差与离差 $X_i-\bar{X}$ 的普适数字特征（任意总体皆成立！）",
                [
                    r"设总体 $X$ 具有有限期望 $E(X)=\mu$ 与方差 $D(X)=\sigma^2$，$X_1,\dots,X_n$ 为其简单随机样本，则<strong>无需总体是正态分布</strong>，恒有：$$E(\bar{X})=\mu,\qquad D(\bar{X})=\frac{\sigma^2}{n},\qquad E(S^2)=\sigma^2$$",
                    r"<strong>离差 $X_i-\bar{X}$ 的期望与方差（22–23 概统真题原题！）</strong>：$$E(X_i-\bar{X})=0,\qquad D(X_i-\bar{X})=\frac{n-1}{n}\sigma^2$$",
                ],
            ),
            derivation(
                r"一步不跳严格证明 $E(S^2)=\sigma^2$ 与 $D(X_i-\bar{X})=\frac{n-1}{n}\sigma^2$",
                [
                    r"<strong>证明一：$E(S^2)=\sigma^2$（彻底明白分母为何是 $n-1$！）</strong>。对离差平方和插入中心 $\mu$ 并展开：$$\sum_{i=1}^n (X_i-\bar{X})^2 = \sum_{i=1}^n [(X_i-\mu)-(\bar{X}-\mu)]^2 = \sum_{i=1}^n(X_i-\mu)^2 - 2(\bar{X}-\mu)\underbrace{\sum_{i=1}^n(X_i-\mu)}_{=n(\bar{X}-\mu)} + n(\bar{X}-\mu)^2$$ 合并后两项得极其优美的<strong>平方和分解恒等式</strong>：$$\sum_{i=1}^n(X_i-\bar{X})^2 = \sum_{i=1}^n(X_i-\mu)^2 - n(\bar{X}-\mu)^2$$ 两边同时取数学期望：$$E\!\left[\sum_{i=1}^n(X_i-\bar{X})^2\right] = \sum_{i=1}^n \underbrace{E[(X_i-\mu)^2]}_{\sigma^2} - n\underbrace{E[(\bar{X}-\mu)^2]}_{D(\bar{X})=\sigma^2/n} = n\sigma^2 - n\cdot\frac{\sigma^2}{n} = (n-1)\sigma^2$$ 两边同除以 $n-1$，立得 $E(S^2)=\sigma^2$！这也顺便证明了 $E(B_2)=\frac{n-1}{n}\sigma^2\neq\sigma^2$！",
                    r"<strong>证明二：$D(X_i-\bar{X})=\frac{n-1}{n}\sigma^2$</strong>。千万别误以为 $X_i$ 与 $\bar{X}$ 独立而错算出 $\sigma^2+\frac{\sigma^2}{n}$！正确做法是把 $X_i-\bar{X}$ 拆成<strong>互相独立的分量线性组合</strong>：$$X_i-\bar{X}=X_i-\frac{1}{n}\left(X_i+\sum_{j\neq i}X_j\right)=\frac{n-1}{n}X_i - \frac{1}{n}\sum_{j\neq i}X_j$$ 因为这 $n$ 个变量相互独立且方差均为 $\sigma^2$，系数平方直接相加：$$D(X_i-\bar{X})=\left(\frac{n-1}{n}\right)^2\sigma^2 + (n-1)\left(-\frac{1}{n}\right)^2\sigma^2 = \frac{(n-1)^2+(n-1)}{n^2}\sigma^2=\frac{n(n-1)}{n^2}\sigma^2=\frac{n-1}{n}\sigma^2$$",
                ],
            ),
            example(
                "22–23 概统真题二连击：$E(S^2)$ 秒杀与离差方差计算",
                r"（1）设总体 $X$ 的概率密度为 $f(x)=\dfrac{1}{2}e^{-|x|}\;(-\infty\lt x\lt+\infty)$，$S^2$ 为其简单随机样本的样本方差，求 $E(S^2)$；（2）设 $X_1,\dots,X_n$ 独立同分布，期望为 $\mu$、方差为 $\sigma^2$，求 $E(X_i-\bar{X})$、$D(X_i-\bar{X})$ 及 $\operatorname{Cov}(X_i,\bar{X})$。",
                r"第（1）问千万别去展开 $S^2$ 的 $n$ 重积分！记住“<strong>任意总体的 $E(S^2)$ 恒等于总体方差 $D(X)$</strong>”，直接算 $D(X)$ 三行秒杀！第（2）问把 $\bar{X}$ 展开，拆出独立项即可！",
                [
                    r"<strong>求解第（1）问</strong>：直接利用 $E(S^2)=D(X)$！先算总体期望：因 $f(x)=\frac{1}{2}e^{-|x|}$ 为偶函数，$xf(x)$ 为奇函数且绝对可积，故 $E(X)=\int_{-\infty}^{+\infty} xf(x)\,\mathrm{d}x=0$。再算总体二阶矩（利用偶函数对称倍增 + 分部积分/Gamma 公式 $\int_0^{+\infty} x^2e^{-x}\,\mathrm{d}x=2!=2$）：$$E(X^2)=\int_{-\infty}^{+\infty} x^2\cdot\frac{1}{2}e^{-|x|}\,\mathrm{d}x = 2\int_0^{+\infty}\frac{1}{2}x^2e^{-x}\,\mathrm{d}x = \int_0^{+\infty} x^2e^{-x}\,\mathrm{d}x = 2$$ 故 $E(S^2)=D(X)=E(X^2)-[E(X)]^2=2-0=2$！",
                    r"<strong>求解第（2）问</strong>：<ul><li>期望：$E(X_i-\bar{X})=E(X_i)-E(\bar{X})=\mu-\mu=0$；</li><li>协方差：$\operatorname{Cov}(X_i,\bar{X})=\operatorname{Cov}\!\left(X_i,\;\frac{1}{n}\sum_{j=1}^n X_j\right)=\frac{1}{n}\operatorname{Cov}(X_i,X_i)+\frac{1}{n}\sum_{j\neq i}\underbrace{\operatorname{Cov}(X_i,X_j)}_{0}=\dfrac{\sigma^2}{n}$；</li><li>方差（可用上文拆项法，也可用一般差方差公式直接互验！）：$$D(X_i-\bar{X})=D(X_i)+D(\bar{X})-2\operatorname{Cov}(X_i,\bar{X})=\sigma^2+\frac{\sigma^2}{n}-2\cdot\frac{\sigma^2}{n}=\frac{n-1}{n}\sigma^2$$</li></ul>",
                ],
                r"两种方法算出的 $D(X_i-\bar{X})$ 同为 $\frac{n-1}{n}\sigma^2$！特别看 $n=1$ 时 $X_1-\bar{X}=0$，方差代入得 $0$，极端边界完美吻合！",
                tag="真题母题",
            ),
            example(
                r"实测样本数据手算 $\bar{x}$ 与 $s^2$ 的“平移减基准”防错神技（习题 6-1 同款）",
                r"在某总体中抽取容量为 $5$ 的样本，测得样本值为：$98.5,\; 98.3,\; 99.0,\; 100.6,\; 95.8$，求样本均值 $\bar{x}$ 和样本方差 $s^2$。",
                r"如果直接算 $98.5^2+98.3^2+\cdots$，数字高达近万，笔算极易出错！牢记方差的<strong>平移不变性</strong>：把所有数据先统一减去整数基准 $98$ 得到小数字 $y_i=x_i-98$，算完均值再加回 $98$，方差完全不变！",
                [
                    r"<strong>第一步：作平移变换 $y_i=x_i-98$</strong>。五个观测值变为：$y_1=0.5,\; y_2=0.3,\; y_3=1.0,\; y_4=2.6,\; y_5=-2.2$。",
                    r"<strong>第二步：算均值 $\bar{y}$ 并还原 $\bar{x}$</strong>：$$\sum_{i=1}^5 y_i = 0.5+0.3+1.0+2.6-2.2 = 2.2 \implies \bar{y}=\frac{2.2}{5}=0.44 \implies \bar{x}=98+0.44=98.44$$",
                    r"<strong>第三步：用简算公式求样本方差 $s^2$（牢记除以 $n-1=4$！）</strong>。先算平方和：$$\sum_{i=1}^5 y_i^2 = 0.5^2+0.3^2+1.0^2+2.6^2+(-2.2)^2 = 0.25+0.09+1.00+6.76+4.84 = 12.94$$ 代入简算式 $s^2=\dfrac{1}{n-1}\left(\sum y_i^2 - n\bar{y}^2\right)$：$$s^2=\frac{1}{5-1}\left(12.94-5\times 0.44^2\right)=\frac{1}{4}(12.94-5\times 0.1936)=\frac{1}{4}(12.94-0.968)=\frac{11.972}{4}=2.993$$",
                ],
                r"平移法把 $5$ 位大数运算降维成 $1$ 位小数运算，且 $s^2$ 必大于 $0$，在第 7、8 章手算原始数据时能帮你省下 5 分钟并杜绝计算失误！",
                tag="实战技巧",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    r"<strong>坑 1：统计量辨析忽略题干参数是否已知</strong>。若题干写“总体 $N(\mu,\sigma^2)$ 其中 $\mu,\sigma^2$ 未知”，则凡含 $\mu$ 或 $\sigma$ 的式子（如 $\frac{\bar{X}-\mu}{\sigma/\sqrt{n}}$）<strong>都不是统计量</strong>！但若题干写“总体 $N(0,\sigma^2)$”，则 $\mu=0$ 已知，$\sum X_i^2$ 就是合法统计量！",
                    r"<strong>坑 2：手算样本方差 $s^2$ 误除以 $n$</strong>。中学统计里的方差除以 $n$，大学数理统计的<strong>样本方差 $S^2$ 永远除以 $n-1$</strong>！除以 $n$ 的叫样本二阶中心矩 $B_2$。",
                    r"<strong>坑 3：算 $D(X_i-\bar{X})$ 误把 $X_i$ 与 $\bar{X}$ 当独立</strong>。$\bar{X}$ 里包含着 $\frac{1}{n}X_i$，两者呈正相关（协方差 $\frac{\sigma^2}{n}$），绝不独立！",
                ],
            ),
            tip(
                "宋浩 / 余丙森速记口诀",
                r"<strong>“样本要求独同分，统计量里无未知；样本方差除 $n-1$，只为无偏凑 $\sigma^2$；问 $E(S^2)$ 莫发慌，直算总体 $D(X)$ 秒通关！”</strong>",
            ),
        ),
        # ==================== 6.2 ====================
        section(
            f"{p}-s2",
            r"6.2 三大抽样分布构造：$\chi^2$ 分布、$t$ 分布与 $F$ 分布",
            "核心 · 必考",
            intuition(
                r"除了正态分布，数理统计为什么要再造出 $\chi^2$、$t$、$F$ 这“三兄弟”？",
                [
                    r"在实际抽样推断中，正态分布一个人扛不下所有活儿，于是统计学家从<strong>标准正态 $N(0,1)$</strong> 出发，用平方、开根、相除造出了大名鼎鼎的<strong>三大抽样分布</strong>：",
                    r"① <strong>$\\chi^2$（卡方）分布</strong>：研究<strong>方差（平方和）</strong>时必然出现标准正态变量的平方和 $\sum Z_i^2$，它恒非负、右偏，就像把标准正态折到正半轴再相加；",
                    r"② <strong>$t$（学生）分布</strong>：啤酒厂品控员 Gosset（笔名 Student）发现，总体标准差 $\sigma$ 未知时用样本标准差 $S$ 顶替它，比值曲线虽然依然左右对称，但因为分母 $S$ 本身也在随机波动，曲线两端尾巴比标准正态<strong>更厚更胖</strong>（自由度越大，越逼近标准正态）；",
                    r"③ <strong>$F$ 分布</strong>：拿两个独立的卡方分布各自除以自由度再做比值，专门用来比较两组方差谁大谁小（或装下 $t^2$）！",
                ],
            ),
            principle(
                "三大抽样分布的血缘构造树与核心性质",
                [
                    r"<strong>构造原则（判断统计量服从什么分布的唯一法宝！）</strong>：遇到一个陌生的正态样本组合式（如 22–23 真题 $\frac{X_1-X_2}{|X_3+X_4-2|}$），不要背特例，严格做三件事：① <strong>先标准化</strong>（把所有 $N(\mu,\sigma^2)$ 线性组合减均值除标准差，全部捏成 $N(0,1)$）；② <strong>验独立性</strong>（看分子、分母用到的样本下标是否互不相交，或是否利用了 $\bar{X}$ 与 $S^2$ 独立）；③ <strong>对模板凑自由度</strong>（$t$ 分布分母根号里必须除自由度 $n$，$F$ 分布分子分母必须各自除以对应自由度 $n_1,n_2$！）。",
                    r"<strong>自由度（Degrees of Freedom）的直觉含义</strong>：表达式中相互独立的标准正态变量（自由变化的维度）个数。有几个独立的 $N(0,1)$ 平方相加，卡方自由度就是几！",
                ],
            ),
            diagram(
                "三大抽样分布“血缘构造关系图”（所有定义一图统摄！）",
                r"""                     【源头: 独立标准正态 Z₁, Z₂, ... ~ N(0, 1)】
                                         │
                             平方求和 Σᵢ₌₁ⁿ Zᵢ²
                                         ▼
                     ┌────────── χ²(n) 卡方分布 ──────────┐
                     │  期望 = n, 方差 = 2n, 独立可加!      │
                     └─────────┬─────────────────┬────────┘
                               │                 │
        与独立 Z ~ N(0,1) 相除  │                 │  两个独立 χ²(n₁), χ²(n₂)
          Z / √(χ²(n)/n)       │                 │  各自除自由度再相除
                               ▼                 ▼
                      ┌──────────────┐   ┌──────────────────┐
                      │  T ~ t(n)    │   │  F ~ F(n₁, n₂)   │
                      │ 偶对称, E=0  │   │  1/F ~ F(n₂, n₁) │
                      └──────┬───────┘   └──────────────────┘
                             └──── 平方关系: T² ~ F(1, n) ───▲""",
                r"把这张血缘图刻在脑子里，任何复杂的统计量构造选择/填空题都能 15 秒拆解出原形！",
            ),
            table(
                ["抽样分布", "严格构造定义（独立前提！）", "数字特征 / 对称性", "核心衍生性质"],
                [
                    [r"<strong>$\chi^2(n)$</strong>", r"$Z_1,\dots,Z_n\stackrel{\text{i.i.d.}}{\sim} N(0,1)\Rightarrow \sum_{i=1}^n Z_i^2$", r"$E=n,\; D=2n$；正半轴右偏", r"<strong>独立可加性</strong>：$\chi^2(n_1)+\chi^2(n_2)\sim\chi^2(n_1+n_2)$"],
                    [r"<strong>$t(n)$</strong>", r"$Z\sim N(0,1),\; Y\sim\chi^2(n)$ 独立 $\Rightarrow \dfrac{Z}{\sqrt{Y/n}}$", r"偶对称；$n\ge 2$ 时 $E(T)=0$", r"$n\gt 45$ 时近似 $N(0,1)$；<strong>$T^2\sim F(1,n)$</strong>"],
                    [r"<strong>$F(n_1,n_2)$</strong>", r"$X\sim\chi^2(n_1),\; Y\sim\chi^2(n_2)$ 独立 $\Rightarrow \dfrac{X/n_1}{Y/n_2}$", r"正半轴右偏（恒大于 $0$）", r"<strong>倒数换自由度</strong>：$\dfrac{1}{F}\sim F(n_2,n_1)$"],
                ],
            ),
            formula(
                "三大抽样分布构造定义式与关键变形公式",
                [
                    r"<strong>$\chi^2$ 分布</strong>：$\chi^2=\sum_{i=1}^n Z_i^2 \sim \chi^2(n)$，其中 $E(\chi^2)=n,\; D(\chi^2)=2n$。",
                    r"<strong>$t$ 分布</strong>：$T=\dfrac{Z}{\sqrt{Y/n}}\sim t(n)$（要求 $Z\sim N(0,1),\; Y\sim\chi^2(n)$ <strong>相互独立</strong>！）；且 $T^2=\dfrac{Z^2/1}{Y/n}\sim F(1,n)$。",
                    r"<strong>$F$ 分布</strong>：$F=\dfrac{X/n_1}{Y/n_2}\sim F(n_1,n_2)$（要求 $X\sim\chi^2(n_1),\; Y\sim\chi^2(n_2)$ <strong>相互独立</strong>！）；且 $\dfrac{1}{F}\sim F(n_2,n_1)$。",
                ],
            ),
            derivation(
                r"一步步推导 $\chi^2(n)$ 的期望与方差，并证明 $n\ge 2$ 时 $E(T)=0$（习题 6-5 原题！）",
                [
                    r"<strong>推导 $E(\chi^2(n))=n$ 与 $D(\chi^2(n))=2n$</strong>：对单个 $Z\sim N(0,1)$，有 $E(Z^2)=D(Z)+[E(Z)]^2=1+0=1$。算四阶矩 $E(Z^4)$ 用一次分部积分（令 $u=z^3, \mathrm{d}v=ze^{-z^2/2}\mathrm{d}z\Rightarrow v=-e^{-z^2/2}$）：$$E(Z^4)=\frac{1}{\sqrt{2\pi}}\int_{-\infty}^{+\infty} z^3\cdot ze^{-z^2/2}\,\mathrm{d}z = \frac{1}{\sqrt{2\pi}}\left[-z^3e^{-z^2/2}\right]_{-\infty}^{+\infty}+\frac{3}{\sqrt{2\pi}}\int_{-\infty}^{+\infty} z^2e^{-z^2/2}\,\mathrm{d}z = 0 + 3E(Z^2)=3$$ 因此单个平方的方差为 $D(Z^2)=E(Z^4)-[E(Z^2)]^2=3-1^2=2$！因为 $Z_1^2,\dots,Z_n^2$ 相互独立，由期望和方差可加性立得：$$E\!\left(\sum_{i=1}^n Z_i^2\right)=n\cdot 1 = n,\qquad D\!\left(\sum_{i=1}^n Z_i^2\right)=n\cdot 2 = 2n$$",
                    r"<strong>证明 $T\sim t(n)\;(n\ge 2)$ 时 $E(T)=0$（习题 6-5 证明原题！）</strong>：$t(n)$ 的密度函数为 $h(t)=C_n\left(1+\frac{t^2}{n}\right)^{-\frac{n+1}{2}}$（$C_n$ 为正规范常数）。要证 $E(T)=0$，不能只说“$th(t)$ 是奇函数”，必须<strong>先验证数学期望绝对收敛存在</strong>！当 $|t|\to+\infty$ 时，$|t|h(t)\sim C_n n^{\frac{n+1}{2}}\cdot |t|^{-n}$。由于 $n\ge 2$，幂次 $n\gt 1$，故反常积分 $\int_{-\infty}^{+\infty}|t|h(t)\,\mathrm{d}t$ 绝对收敛（$E(T)$ 存在！）。再由奇函数在对称区间 $(-\infty,+\infty)$ 上积分为 $0$，严格得出 $E(T)=0$！（注：当 $n=1$ 时是柯西分布，$|t|h(t)\sim \frac{1}{\pi |t|}$ 发散，所以 $t(1)$ 的期望不存在！）",
                ],
            ),
            example(
                r"22–23 概统选择压轴：构造 $t$ 分布神题 $\frac{X_1-X_2}{|X_3+X_4-2|}$",
                r"设 $X_1,X_2,X_3,X_4$ 为来自总体 $X\sim N(1,\sigma^2)\;(\sigma\gt 0)$ 的简单随机样本，判断统计量 $W=\dfrac{X_1-X_2}{|X_3+X_4-2|}$ 服从什么分布？",
                r"看见分子是正态差、分母带绝对值（即平方再开根号！），而且样本下标 $\{1,2\}$ 与 $\{3,4\}$ 彻底分开（<strong>相互独立！</strong>），立刻直奔 $t$ 分布模板：分子分母同除以标准差 $\sqrt{2}\sigma$！",
                [
                    r"<strong>第一步：分别求分子与分母内部正态组合的分布</strong>。因为 $X_1,X_2,X_3,X_4\stackrel{\text{i.i.d.}}{\sim} N(1,\sigma^2)$：<ul><li>分子 $U=X_1-X_2$：均值 $1-1=0$，方差 $\sigma^2+\sigma^2=2\sigma^2$，故 $U\sim N(0,\; 2\sigma^2)$；</li><li>分母绝对值内部 $V=X_3+X_4-2$：均值 $1+1-2=0$，方差 $\sigma^2+\sigma^2=2\sigma^2$，故 $V\sim N(0,\; 2\sigma^2)$！</li></ul>",
                    r"<strong>第二步：分子分母同除以 $\sqrt{2}\sigma$ 化标准正态</strong>：<ul><li>令 $Z_1=\dfrac{X_1-X_2}{\sqrt{2}\sigma}\sim N(0,1)$；</li><li>令 $Z_2=\dfrac{X_3+X_4-2}{\sqrt{2}\sigma}\sim N(0,1)$，于是 $Z_2^2\sim\chi^2(1)$，且 $|Z_2|=\sqrt{Z_2^2/1}$！</li></ul>",
                    r"<strong>第三步：验独立性并对号入座</strong>。因为 $Z_1$ 仅依赖 $(X_1,X_2)$，$Z_2$ 仅依赖 $(X_3,X_4)$，而样本相互独立，故 $Z_1$ 与 $Z_2^2$ 相互独立！因此：$$W=\frac{(X_1-X_2)/(\sqrt{2}\sigma)}{|X_3+X_4-2|/(\sqrt{2}\sigma)}=\frac{Z_1}{\sqrt{Z_2^2/1}}\sim t(1)$$",
                ],
                r"<strong>变式延展</strong>：如果把分母改成 $\sqrt{(X_3-1)^2+(X_4-1)^2}$，那么分子需除 $\sqrt{2}\sigma$，分母内部除以 $\sigma^2$ 得到 $\chi^2(2)$、再除以自由度 $2$ 相当于除 $\sqrt{2}\sigma$——分子分母依然恰好同除 $\sqrt{2}\sigma$，结果直接变成 $t(2)$！",
                tag="压轴真题",
            ),
            example(
                "正态样本统计量拼装辨析（习题 6-4 原题同款）",
                r"设 $X_1,X_2,\dots,X_n$ 为总体 $N(\mu,\sigma^2)$ 的简单随机样本，$\bar{X}$ 为样本均值，$S^2$ 为样本方差。判断：（1）$U=n\left(\dfrac{\bar{X}-\mu}{\sigma}\right)^2$ 服从什么分布？（2）$V=n\left(\dfrac{\bar{X}-\mu}{S}\right)^2$ 服从什么分布？",
                r"两题都是把熟悉的单正态标准化变量<strong>平方</strong>！记住：单个 $N(0,1)$ 的平方是 $\chi^2(1)$，单个 $t(n-1)$ 的平方是 $F(1,n-1)$！",
                [
                    r"<strong>（1）化简 $U$</strong>：把 $n$ 收进平方里面写成 $\sqrt{n}$：$$U=\left(\frac{\bar{X}-\mu}{\sigma/\sqrt{n}}\right)^2$$ 由 $\frac{\bar{X}-\mu}{\sigma/\sqrt{n}}\sim N(0,1)$，单个标准正态变量的平方服从自由度为 $1$ 的卡方分布，故 $U\sim\chi^2(1)$！",
                    r"<strong>（2）化简 $V$</strong>：同样把 $n$ 收进平方里：$$V=\left(\frac{\bar{X}-\mu}{S/\sqrt{n}}\right)^2 = T^2$$ 由第 6.4 讲抽样定理知 $T=\frac{\bar{X}-\mu}{S/\sqrt{n}}\sim t(n-1)$，再由 $t$ 与 $F$ 分布的平方关系 $T^2\sim F(1, n-1)$，立刻得出 $V\sim F(1,\; n-1)$！（也可直接拆成 $\dfrac{U/1}{[(n-1)S^2/\sigma^2]/(n-1)}\sim F(1, n-1)$ 验证！）",
                ],
                r"顺带记住它的倒数 $\dfrac{1}{V}=\dfrac{S^2}{n(\bar{X}-\mu)^2}\sim F(n-1,\; 1)$，切勿把 $(1, n-1)$ 顺序写反！",
                tag="经典母题",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    r"<strong>坑 1：构造 $t$ 分布漏除以自由度或忘验独立</strong>。如 $\frac{Z_1}{\sqrt{Z_2^2+Z_3^2}}$ 分母没有除以自由度 $2$，它<strong>不是</strong> $t(2)$，而是 $\frac{1}{\sqrt{2}}t(2)$！必须配成 $\frac{Z_1}{\sqrt{(Z_2^2+Z_3^2)/2}}$ 才是 $t(2)$！",
                    r"<strong>坑 2：$\chi^2(n)$ 的方差误背成 $n$</strong>。泊松分布才是期望方差相等；$\chi^2(n)$ 是期望 $n$、方差 <strong>$2n$</strong>！",
                    r"<strong>坑 3：$F(n_1,n_2)$ 两个自由度顺序写反</strong>。分子的自由度永远排在第一位 $n_1$，分母的自由度永远排在第二位 $n_2$！",
                ],
            ),
            tip(
                "宋浩 / 余丙森速记口诀",
                r"<strong>“卡方标正平方和，期望 $n$ 来方差 $2n$；$t$ 是标正除根卡方均，分子分母要独立；$F$ 是双卡方均相除，倒数记得换自由度；$t$ 方就是 $F(1,n)$！”</strong>",
            ),
        ),
        # ==================== 6.3 ====================
        section(
            f"{p}-s3",
            r"6.3 上侧 $\alpha$ 分位点查表法则与对称 / 倒数换算",
            "实操 · 必考",
            intuition(
                r"分位点就是“往曲线右边切一刀，让切下来的右尾面积恰好等于 $\alpha$”",
                [
                    r"做第 7 章置信区间和第 8 章假设检验时，你会天天见到 $u_{0.025}$、$t_{0.05}(8)$、$\chi^2_{0.975}(15)$、$F_{0.95}(12,15)$ 这些带下标的神秘符号。其实它们全服从同一个无比简单的定义：<strong>上侧 $\alpha$ 分位点</strong>！",
                    r"想象你拿一把菜刀垂直切在概率密度曲线上，让<strong>刀刃右边那块尾巴的面积恰好等于下标 $\alpha$</strong>，菜刀落下的横坐标就是上侧 $\alpha$ 分位点 $x_\alpha$！由此立刻得出一条铁律：<strong>下标 $\alpha$ 越小，右边留的尾巴越细，刀刃就越往右边跑（数值越大）！下标 $\alpha$ 越大（比如 $0.975$），右边面积几乎占满整条曲线，刀刃就得跑到最左边（数值很小，对对称分布甚至是负数！）</strong>。",
                ],
            ),
            principle(
                "对称分布与偏态分布分位点的核心区别",
                [
                    r"<strong>对称家族（标准正态 $u_\alpha$ 与 $t_\alpha(n)$）</strong>：密度曲线关于 $0$ 左右完全对称！因此切右边 $\alpha$ 的坐标和切左边 $\alpha$（即切右边 $1-\alpha$）的坐标互为相反数：$u_{1-\alpha}=-u_\alpha$、$t_{1-\alpha}(n)=-t_\alpha(n)$。当做 $1-\alpha$ 中心双侧区间时，切掉左尾 $\alpha/2$ 和右尾 $\alpha/2$，临界点对称落在 $[-u_{\alpha/2},\; +u_{\alpha/2}]$ 或 $[-t_{\alpha/2}(n),\; +t_{\alpha/2}(n)]$！",
                    r"<strong>正半轴偏态家族（$\chi^2_\alpha(n)$ 与 $F_\alpha(n_1,n_2)$）</strong>：它们恒大于 $0$ 且不对称！所以绝对不能加负号！做 $1-\alpha$ 中心双侧区间时，左边界切掉左尾 $\alpha/2$（即右尾面积高达 $1-\alpha/2$！），叫 $\chi^2_{1-\alpha/2}(n)$；右边界切掉右尾 $\alpha/2$，叫 $\chi^2_{\alpha/2}(n)$——<strong>牢记左小右大：$\chi^2_{1-\alpha/2}(n) \lt \chi^2_{\alpha/2}(n)$</strong>！",
                    r"<strong>查表换算三件套</strong>：① $\chi^2$ 表一般同时印出大下标（如 $0.975, 0.95$）和小下标（$0.05, 0.025$），直接查；② $t$ 表若自由度 $n\gt 45$（如习题 6-2 的 $t_{0.01}(54)$），直接用标准正态 $u_\alpha$ 近似；③ $F$ 表一般只印小 $\alpha$（$0.05, 0.025, 0.01$），查 $F_{0.95}(12,15)$ 必须用<strong>倒数交换自由度公式</strong>！",
                ],
            ),
            diagram(
                "对称分布(N/t) vs 正偏分布(χ²/F) 中心 1-α 区间切尾对比图",
                r"""  [1] 对称分布: N(0,1) 或 t(n)            [2] 正偏分布: χ²(n) 或 F(n₁,n₂)
              _.---._                                _.--._
            .'       '.                            .'      '-.
     α/2   / |  1-α  | \   α/2               α/2  /|   1-α   |\    α/2
    ======/==|=======|==\======► x       0 ======/-|=========|-\======► x
        -t_{α/2}  0   +t_{α/2}               χ²_{1-α/2}    χ²_{α/2}
         (左右对称, 互为相反数!)                (恒正! 左边是1-α/2, 右边是α/2!)""",
                r"看图一眼明白为什么 $\chi^2_{0.975}$ 在左边（小）、$\chi^2_{0.025}$ 在右边（大）——永远不会再把卡方上下限写反！",
            ),
            table(
                ["分位点记号", r"含义 $P(X\gt x_\alpha)=\alpha$", "常用必背数值 / 查表换算铁律"],
                [
                    [r"标准正态 $u_\alpha$", r"$\Phi(u_\alpha)=1-\alpha$", r"<strong>必背三剑客</strong>：$u_{0.05}=1.645,\; u_{0.025}=1.96,\; u_{0.005}=2.576$；换算 $u_{1-\alpha}=-u_\alpha$"],
                    [r"$t$ 分布 $t_\alpha(n)$", r"$P(T\gt t_\alpha(n))=\alpha$", r"对称 $t_{1-\alpha}(n)=-t_\alpha(n)$；大自由度 $n\gt 45$ 时 $t_\alpha(n)\approx u_\alpha$"],
                    [r"卡方 $\chi^2_\alpha(n)$", r"$P(\chi^2\gt\chi^2_\alpha(n))=\alpha$", r"恒正不对称，<strong>切忌加负号</strong>；$\chi^2_{1-\alpha/2}(n)\lt \chi^2_{\alpha/2}(n)$"],
                    [r"$F$ 分布 $F_\alpha(n_1,n_2)$", r"$P(F\gt F_\alpha(n_1,n_2))=\alpha$", r"<strong>左下分位点神公式</strong>：$F_{1-\alpha}(n_1,n_2)=\dfrac{1}{F_\alpha(n_2,n_1)}$"],
                ],
            ),
            formula(
                r"上侧 $\alpha$ 分位点统一定义与三大换算核心公式",
                [
                    r"<strong>统一定义</strong>：对连续随机变量 $X$ 与 $0\lt\alpha\lt 1$，满足 $P(X\gt x_\alpha)=\alpha$ 的数 $x_\alpha$ 称为上侧 $\alpha$ 分位点。",
                    r"<strong>标准正态与 $t$ 分布负侧换算</strong>：$$u_{1-\alpha}=-u_\alpha,\qquad t_{1-\alpha}(n)=-t_\alpha(n)$$",
                    r"<strong>$F$ 分布倒数交换自由度公式（必考！）</strong>：$$F_{1-\alpha}(n_1,n_2)=\frac{1}{F_\alpha(n_2,n_1)}$$",
                ],
            ),
            derivation(
                r"一步步严密证明 $F_{1-\alpha}(n_1,n_2)=\dfrac{1}{F_\alpha(n_2,n_1)}$",
                [
                    r"设随机变量 $F\sim F(n_1,n_2)$。由上侧分位点定义，下标为 $1-\alpha$ 的分位点 $c=F_{1-\alpha}(n_1,n_2)$ 满足：$$P(F\gt c) = 1-\alpha$$",
                    r"因为 $F\gt 0$ 且 $c\gt 0$，把不等式两边同时取倒数（注意正数取倒数不等号要<strong>反转</strong>！）：$$P\!\left(\frac{1}{F}\lt \frac{1}{c}\right) = 1-\alpha$$",
                    r"用对立事件 $1-$ 转化为“大于”号（连续型单点概率为 $0$）：$$P\!\left(\frac{1}{F}\gt \frac{1}{c}\right) = 1-(1-\alpha) = \alpha$$",
                    r"关键一步：由上一讲的倒数性质知，随机变量 $F'=\dfrac{1}{F}\sim F(n_2,n_1)$（两个自由度互换了位置！）。对照定义 $P(F'\gt x)=\alpha$，数 $\dfrac{1}{c}$ 正是 $F(n_2,n_1)$ 的上侧 $\alpha$ 分位点 $F_\alpha(n_2,n_1)$！即：$$\frac{1}{c}=F_\alpha(n_2,n_1) \implies c=F_{1-\alpha}(n_1,n_2)=\frac{1}{F_\alpha(n_2,n_1)}$$",
                ],
            ),
            example(
                "三大抽样分布分位点查表与换算全演练（习题 6-2 同款）",
                r"已知查表参考值：$t_{0.025}(12)=2.179,\; u_{0.01}=2.326,\; F_{0.05}(15,12)=2.62$。计算下列分位点：（1）$u_{0.95}$ 与 $t_{0.975}(12)$；（2）近似求 $t_{0.01}(54)$；（3）求 $F_{0.95}(12,15)$。",
                r"看到大下标（$0.95, 0.975$）立刻按家族分类：正态/$t$ 用负号对称换算；$F$ 分布用“取倒数 + 交换自由度”！看到自由度 $54\gt 45$ 的 $t$ 分布直接近似标准正态！",
                [
                    r"<strong>（1）对称分布负侧换算</strong>：<ul><li>$u_{0.95}=u_{1-0.05}=-u_{0.05}=-1.645$；</li><li>$t_{0.975}(12)=t_{1-0.025}(12)=-t_{0.025}(12)=-2.179$。</li></ul>",
                    r"<strong>（2）大自由度 $t$ 分布正态近似</strong>：因为自由度 $n=54\gt 45$，$t(54)$ 曲线与 $N(0,1)$ 几乎重合，故 $t_{0.01}(54)\approx u_{0.01}=2.326$。",
                    r"<strong>（3）$F$ 分布左下分位点换算</strong>：套用倒数交换公式（注意把 $(12,15)$ 翻转成 $(15,12)$！）：$$F_{0.95}(12,15)=\frac{1}{F_{0.05}(15,12)}=\frac{1}{2.62}\approx 0.3817$$",
                ],
                r"核验合理性：$F$ 分布中位数在 $1$ 附近，右尾 $0.05$ 点大于 $1$（$2.62$），右尾 $0.95$（左尾 $0.05$）点必在 $(0,1)$ 之间（$0.3817$），完全合情合理！",
                tag="实战母题",
            ),
            example(
                r"利用 $\chi^2$ 抽样分布与分位点求概率及反求临界值（习题 6-6 原题同款）",
                r"设 $X_1,X_2,\dots,X_{10}$ 为来自总体 $X\sim N(\mu,\sigma^2)$ 的简单随机样本：（1）若 $\mu=0,\; \sigma=0.3$，求 $P\!\left(\sum_{i=1}^{10} X_i^2 \gt 1.44\right)$；（2）若 $\sigma=4$ 而 $\mu$ 未知，$S^2$ 为样本方差，且满足 $P(S^2\gt A)=0.1$，求常数 $A$。（参考：$\chi^2_{0.1}(10)=15.987,\; \chi^2_{0.1}(9)=14.684$）",
                r"紧盯两问的细微差别：第（1）问 $\mu=0$ 已知，$\sum\frac{X_i^2}{\sigma^2}\sim\chi^2(10)$（自由度 $10$！）；第（2）问 $\mu$ 未知用的是样本方差 $S^2$，必须凑 $\frac{(n-1)S^2}{\sigma^2}=\frac{9S^2}{16}\sim\chi^2(9)$（自由度 $9$！）！",
                [
                    r"<strong>求解第（1）问</strong>：因 $\mu=0,\; \sigma=0.3\Rightarrow \sigma^2=0.09$，故 $\frac{X_i}{0.3}\stackrel{\text{i.i.d.}}{\sim} N(0,1)$，从而 $\dfrac{1}{0.09}\sum_{i=1}^{10} X_i^2 \sim \chi^2(10)$！不等式两边同除以 $0.09$：$$P\!\left(\sum_{i=1}^{10} X_i^2 \gt 1.44\right)=P\!\left(\frac{\sum_{i=1}^{10} X_i^2}{0.09}\gt \frac{1.44}{0.09}\right)=P(\chi^2(10)\gt 16)$$ 查参考值 $\chi^2_{0.1}(10)=15.987\approx 16$，故所求概率约为 $0.1$！",
                    r"<strong>求解第（2）问</strong>：因 $\mu$ 未知、$n=10,\; \sigma^2=16$，由抽样定理知 $\dfrac{9S^2}{16}\sim\chi^2(9)$。将 $P(S^2\gt A)=0.1$ 两边同乘 $\frac{9}{16}$：$$P\!\left(\frac{9S^2}{16}\gt \frac{9A}{16}\right)=0.1$$ 对照上侧 $0.1$ 分位点定义，立刻锁定 $\dfrac{9A}{16}=\chi^2_{0.1}(9)=14.684$，解得：$$A=\frac{16\times 14.684}{9}\approx 26.105$$",
                ],
                r"看题干同时给了 $\chi^2_{0.1}(10)$ 和 $\chi^2_{0.1}(9)$：第（1）问用自由度 $10$，第（2）问用自由度 $9$，正好一箭双雕检验你是否吃透了“用 $\bar{X}$ 替代 $\mu$ 损失 $1$ 个自由度”！",
                tag="真题母题",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    r"<strong>坑 1：把上侧分位点 $u_\alpha$ 与左侧分布函数混淆</strong>。记住 $u_{0.05}=1.645$ 是让<strong>右边</strong>等于 $0.05$（即 $\Phi(1.645)=0.95$）！如果看见 $\Phi(1.28)=0.9$，它对应的是 $u_{0.10}=1.28$！",
                    r"<strong>坑 2：给 $\chi^2$ 分位点乱加负号</strong>。$\chi^2$ 永远大于 $0$，绝没有 $-\chi^2_{0.025}(n)$ 这种写法！左尾分位点只能写成 $\chi^2_{1-\alpha/2}(n)$。",
                    r"<strong>坑 3：$F$ 分位点取倒数忘换两个自由度</strong>。$F_{0.95}(12,15)$ 等于 $1/F_{0.05}(15,12)$，绝不是 $1/F_{0.05}(12,15)$！",
                ],
            ),
            tip(
                "宋浩 / 余丙森速记口诀",
                r"<strong>“角标 $\alpha$ 是右尾！角标越小点越右；正态 $t$ 对称变负号，卡方恒正直查表，$F$ 取倒数换俩角；三大必背 $u$ 记牢：1.645、1.96、2.576！”</strong>",
            ),
        ),
        # ==================== 6.4 ====================
        section(
            f"{p}-s4",
            "6.4 单个正态总体四大抽样定理（统计推断的总发动机）",
            "核心 · 必考",
            intuition(
                "打通第 7 章置信区间与第 8 章假设检验的“四大神兽”",
                [
                    r"同学们学到后面第 7 章、第 8 章时，常常对着满页的置信区间公式和检验统计量发愁：“这么多公式背不完怎么办？”",
                    r"宋浩老师反复强调一个惊人的秘密：<strong>48 学时大纲里第 7 章全部 4 个置信区间公式、第 8 章全部 4 个正态检验统计量，100% 全部是从本讲这 4 条正态抽样定理直接变形出来的！</strong>记住并理解本讲这 4 条定理，后面两章你几乎一条公式都不用死背，现场 5 秒钟就能自己推出来！",
                ],
            ),
            principle(
                r"单个正态总体 $N(\mu,\sigma^2)$ 四大抽样定理全景图",
                [
                    r"设 $X_1,X_2,\dots,X_n$ 是来自<strong>单个正态总体 $N(\mu,\sigma^2)$</strong> 的简单随机样本，$\bar{X}$ 为样本均值，$S^2$ 为样本方差，则有以下 4 条核心定理（<strong>注意：精确分布成立的前提是总体本身服从正态分布！</strong>）：",
                    r"<strong>定理 1（均值精确正态分布）</strong>：$\bar{X}\sim N\!\left(\mu,\;\dfrac{\sigma^2}{n}\right)$，标准化后 $U=\dfrac{\bar{X}-\mu}{\sigma/\sqrt{n}}\sim N(0,1)$（用于<strong>$\sigma^2$ 已知</strong>时推断 $\mu$！）。",
                    r"<strong>定理 2（正态独有独立性，Fisher 引理核心）</strong>：<strong>样本均值 $\bar{X}$ 与样本方差 $S^2$ 相互独立！</strong>（直观上令人震撼——同一组数据算出来的平均值和离散度居然互不影响！且这只在正态总体下才成立！）",
                    r"<strong>定理 3（方差的 $\chi^2$ 抽样分布——自由度对比！）</strong>：<ul><li>当 $\mu$ 已知时：$\dfrac{1}{\sigma^2}\sum_{i=1}^n (X_i-\mu)^2 \sim \chi^2(n)$（自由度为 $n$）；</li><li>当 $\mu$ 未知用 $\bar{X}$ 替代时：$\dfrac{(n-1)S^2}{\sigma^2}=\dfrac{1}{\sigma^2}\sum_{i=1}^n (X_i-\bar{X})^2 \sim \chi^2(n-1)$（<strong>自由度降为 $n-1$</strong>！）。</li></ul>",
                    r"<strong>定理 4（未知方差下的 $t$ 抽样分布）</strong>：$T=\dfrac{\bar{X}-\mu}{S/\sqrt{n}}\sim t(n-1)$（用 $S$ 顶替未知的 $\sigma$ 后，分布由 $N(0,1)$ 变成 $t(n-1)$，自由度同样是 $n-1$！）。",
                ],
            ),
            diagram(
                "为什么用 X̄ 替换 μ 会恰好损失 1 个自由度？(平方和正交分解图)",
                r"""       Σᵢ₌₁ⁿ [(Xᵢ - μ)/σ]²  ===  [(n-1)S² / σ²]  +  [(X̄ - μ) / (σ/√n)]²
       \__________________/       \____________/     \__________________/
             ~ χ²(n)               ~ χ²(n - 1)             ~ χ²(1)
            (自由度 n)             (自由度 n-1)           (自由度 1)
                                         └──── 两者相互独立! ────┘

   几何本质: n 个离差 (X₁-X̄), ..., (Xₙ-X̄) 必须服从 1 个线性硬约束: Σ(Xᵢ - X̄) = 0
            => 只要定下前 n-1 个离差，最后一个就被迫写死了，只剩 n-1 个自由维度!""",
                r"这张分解图同时串起了定理 1、2、3，并直接导出定理 4！",
            ),
            table(
                ["目标推断情形（48学时核心）", "对应抽样统计量（枢轴量）", "精确抽样分布", "自由度记忆点"],
                [
                    [r"推断均值 $\mu$（$\sigma^2$ 已知）", r"$U=\dfrac{\bar{X}-\mu}{\sigma/\sqrt{n}}$", r"$N(0,1)$", r"无自由度；注意分母除 $\sqrt{n}$"],
                    [r"推断均值 $\mu$（$\sigma^2$ 未知）", r"$T=\dfrac{\bar{X}-\mu}{S/\sqrt{n}}$", r"$t(n-1)$", r"用 $S$ 替 $\sigma$，自由度 <strong>$n-1$</strong>"],
                    [r"推断方差 $\sigma^2$（$\mu$ 已知）", r"$\chi^2=\dfrac{\sum_{i=1}^n (X_i-\mu)^2}{\sigma^2}$", r"$\chi^2(n)$", "$n$ 个独立标准正态平方和，自由度 <strong>$n$</strong>"],
                    [r"推断方差 $\sigma^2$（$\mu$ 未知）", r"$\chi^2=\dfrac{(n-1)S^2}{\sigma^2}$", r"$\chi^2(n-1)$", r"用 $\bar{X}$ 替 $\mu$ 耗掉 1 个，自由度 <strong>$n-1$</strong>"],
                ],
            ),
            formula(
                "单个正态总体四大抽样定理核心公式汇总",
                [
                    r"$$U=\frac{\bar{X}-\mu}{\sigma/\sqrt{n}}\sim N(0,1),\qquad \bar{X}\text{ 与 }S^2\text{ 相互独立}$$",
                    r"$$\frac{\sum_{i=1}^n(X_i-\mu)^2}{\sigma^2}\sim\chi^2(n),\qquad \frac{(n-1)S^2}{\sigma^2}\sim\chi^2(n-1),\qquad T=\frac{\bar{X}-\mu}{S/\sqrt{n}}\sim t(n-1)$$",
                ],
            ),
            derivation(
                r"由定理 1、2、3 一步推导出定理 4（$t$ 抽样分布为何能神奇消去未知参数 $\sigma$！）",
                [
                    r"<strong>第一步：备好分子和分母两块积木</strong>。由定理 1，记 $Z=\dfrac{\bar{X}-\mu}{\sigma/\sqrt{n}}\sim N(0,1)$；由定理 3，记 $Y=\dfrac{(n-1)S^2}{\sigma^2}\sim\chi^2(n-1)$。",
                    r"<strong>第二步：核验分子分母独立性</strong>。因为 $Z$ 仅是 $\bar{X}$ 的函数，$Y$ 仅是 $S^2$ 的函数，由定理 2（$\bar{X}$ 与 $S^2$ 相互独立），立得 $Z$ 与 $Y$ 相互独立！",
                    r"<strong>第三步：代入 $t$ 分布定义并奇迹消去 $\sigma$</strong>：$$T=\frac{Z}{\sqrt{Y/(n-1)}}=\frac{\dfrac{\bar{X}-\mu}{\sigma/\sqrt{n}}}{\sqrt{\dfrac{(n-1)S^2/\sigma^2}{n-1}}}=\frac{\dfrac{\bar{X}-\mu}{\sigma/\sqrt{n}}}{\dfrac{S}{\sigma}}=\frac{\bar{X}-\mu}{S/\sqrt{n}} \sim t(n-1)$$ 看，烦人的未知参数 $\sigma$ 在分子分母里<strong>严丝合缝地互相约掉了</strong>！这就是为什么总体方差未知时依然能精准构造均值置信区间与 $T$ 检验的终极奥秘！",
                ],
            ),
            example(
                "抽样分布概率计算与样本容量反求（习题 6-3 & 6-7 双拼母题）",
                r"（1）某抽水机每天停机时间 $X\sim N(4,\; 0.64)$（单位：小时），求一个月（$30$ 天）总停机时间小于 $115$ 小时的概率（已知 $\Phi(1.14)=0.8729$）；（2）某县农民人均收入服从 $N(1.5,\; 0.25)$（万元），随机调查 $n$ 人，若要使这 $n$ 人的平均收入不超过 $1.6$ 万元的概率至少为 $0.9$，至少应调查多少人？（已知 $\Phi(1.28)=0.9$）",
                r"两题都直接调用正态总体精确抽样分布（无需大样本近似！）：第（1）问总和 $S\sim N(30\mu, 30\sigma^2)$；第（2）问样本均值 $\bar{X}\sim N(\mu, \sigma^2/n)$，特别盯紧题干给的 $0.64$ 和 $0.25$ 都是<strong>方差 $\sigma^2$</strong>！",
                [
                    r"<strong>求解第（1）问</strong>：每天停机时间 $X_i\stackrel{\text{i.i.d.}}{\sim} N(4,\; 0.64)$，则 $30$ 天总停机时间 $S=\sum_{i=1}^{30} X_i$ 精确服从：$$S \sim N(30\times 4,\; 30\times 0.64) = N(120,\; 19.2)$$ 标准差 $\sqrt{19.2}\approx 4.3818$。标准化查表：$$P(S\lt 115)=\Phi\!\left(\frac{115-120}{\sqrt{19.2}}\right)=\Phi(-1.141)\approx 1-\Phi(1.14)=1-0.8729=0.1271$$",
                    r"<strong>求解第（2）问</strong>：总体 $\mu=1.5,\; \sigma^2=0.25\Rightarrow \sigma=0.5$。由定理 1，$\bar{X}\sim N\!\left(1.5,\; \dfrac{0.25}{n}\right)$，标准差为 $\dfrac{0.5}{\sqrt{n}}$。代入概率要求：$$P(\bar{X}\le 1.6)=\Phi\!\left(\frac{1.6-1.5}{0.5/\sqrt{n}}\right)=\Phi(0.2\sqrt{n})\ge 0.9=\Phi(1.28)$$ 去 $\Phi$ 解不等式：$$0.2\sqrt{n}\ge 1.28 \implies \sqrt{n}\ge 6.4 \implies n\ge 6.4^2 = 40.96$$ 因人数必须为整数，向上取整得至少应调查 $41$ 人。",
                ],
                r"看第（2）问的易错雷：如果把 $N(1.5, 0.25)$ 的 $0.25$ 错当成标准差 $\sigma$，算出来会是 $n\ge 10.24$（错 $4$ 倍！）。始终保持肌肉记忆：括号第二个数永远是方差 $\sigma^2$，算标准差先开根号！",
                tag="真题母题",
            ),
            example(
                "正态抽样分布陷阱选项精准排雷（18–19 概统选择 + 填空原题同款）",
                r"设 $(X_1,X_2,\dots,X_9)$ 是取自正态总体 $X\sim N(1,9)$ 的简单随机样本，$\bar{X}$ 与 $S^2$ 为样本均值和样本方差。请逐一判定下面四个结论的对错并纠错：A. $\bar{X}\sim N(1,1)$；B. $\dfrac{\bar{X}-1}{3}\sim N(0,1)$；C. $\dfrac{\sum_{i=1}^9(X_i-1)^2}{9}\sim\chi^2(8)$；D. $\dfrac{\bar{X}-1}{S/3}\sim t(8)$。",
                r"先在草稿纸上圈出三大基本数：$n=9,\; \sqrt{n}=3,\; \mu=1,\; \sigma^2=9,\; \sigma=3$！然后逐项对照四大抽样定理，一眼识破命题人的每一个阴险陷阱！",
                [
                    r"<strong>判 A（正确！）</strong>：$\bar{X}\sim N(\mu,\; \sigma^2/n)=N(1,\; 9/9)=N(1,1)$，完全正确！",
                    r"<strong>判 B（错误！）</strong>：由 A 知 $\bar{X}$ 的标准差是 $\frac{\sigma}{\sqrt{n}}=\frac{3}{3}=1$，所以标准化应该是 $\bar{X}-1\sim N(0,1)$！选项 B 错把总体的 $\sigma=3$ 当成了 $\bar{X}$ 的标准差（忘了除 $\sqrt{9}=3$）！",
                    r"<strong>判 C（错误！）</strong>：分子里减的是<strong>已知的真实均值 $\mu=1$</strong>（不是 $\bar{X}$！），没有损失自由度，故 $\dfrac{\sum_{i=1}^9(X_i-1)^2}{9}\sim\chi^2(9)$，自由度是 $9$ 不是 $8$！只有换成 $\dfrac{8S^2}{9}$ 才是 $\chi^2(8)$！",
                    r"<strong>判 D（正确！）</strong>：由定理 4，$\dfrac{\bar{X}-\mu}{S/\sqrt{n}}=\dfrac{\bar{X}-1}{S/3}\sim t(9-1)=t(8)$，完全正确！",
                ],
                r"这道题简直集齐了第 6 章选择题所有经典挖坑套路：忘除 $\sqrt{n}$、$\sigma$ 与 $\sigma^2$ 混淆、自由度 $n$ 与 $n-1$ 互换——全看透后选择填空稳拿满分！",
                tag="排雷母题",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    r"<strong>坑 1：混淆 $\sum(X_i-\mu)^2/\sigma^2\sim\chi^2(n)$ 与 $(n-1)S^2/\sigma^2\sim\chi^2(n-1)$</strong>。口诀记死：式子里出现已知 $\mu$ 就是自由度 $n$；出现样本均值 $\bar{X}$ 或 $S^2$ 就是自由度 $n-1$！",
                    r"<strong>坑 2：$\bar{X}$ 的标准差漏除 $\sqrt{n}$</strong>。$\bar{X}\sim N(\mu, \sigma^2/n)$，所以标准化分母是 $\sigma/\sqrt{n}$（把 $\sqrt{n}$ 翻上去就是 $\frac{\sqrt{n}(\bar{X}-\mu)}{\sigma}$）。",
                    r"<strong>坑 3：非正态总体误套 $t$ 分布和 $\chi^2$ 分布</strong>。只有总体本身服从正态分布，定理 2、3、4 才精确成立；对一般非正态总体，只能说 $E(\bar{X})=\mu, D(\bar{X})=\sigma^2/n, E(S^2)=\sigma^2$（以及大 $n$ 时由 CLT 近似正态）。",
                ],
            ),
            tip(
                "宋浩 / 余丙森速记口诀",
                r"<strong>“正态抽样四神兽：$\bar{X}$ 方差除个 $n$，$\bar{X}$ 与 $S^2$ 必独立；卡方知 $\mu$ 自由 $n$，未知换 $S^2$ 减一成 $n-1$；$S$ 替 $\sigma$ 改 $t(n-1)$，七八两章全靠它！”</strong>",
            ),
        ),
    ]
