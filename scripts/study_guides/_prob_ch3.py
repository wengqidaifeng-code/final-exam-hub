# -*- coding: utf-8 -*-
"""第3章 多维随机变量及其分布（4讲零基础精讲，供概率论与概率论与数理统计共用）。"""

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


def build_ch3(prefix: str = "prob") -> list[dict]:
    p = f"{prefix}-ch2"
    return [
        # ==================== 3.1 ====================
        section(
            f"{p}-s1",
            "3.1 二维离散型联合分布律、边缘分布律与条件分布律",
            "核心 · 必考",
            intuition(
                "从一条数轴升级到一张棋盘：为什么要同时研究两个变量？",
                [
                    r"现实世界里，很多量是成双成对出现的：一个人的身高 $X$ 和体重 $Y$、芯片的工作温度 $X$ 和出错次数 $Y$、连掷三次硬币的正面数 $X$ 和正反差值 $Y$。如果只分别看 $X$ 自己的分布和 $Y$ 自己的分布，你完全看不出“温度升高时出错率会不会暴涨”。",
                    r"把 $(X,Y)$ 的所有组合铺成一张<strong>二维联合概率表格（棋盘）</strong>，格子 $(i,j)$ 里填着 $X=x_i$ 且 $Y=y_j$ 同时发生的概率 $p_{ij}$。把每一行横向相加写到表格最右边缘，就得到了 $X$ 自己的<strong>边缘分布律</strong>；把每一列竖向相加写到表格最底边缘，就是 $Y$ 的<strong>边缘分布律</strong>——“边缘”二字就是字面意义上写在表格边缘上的和！",
                ],
            ),
            principle(
                "二维分布函数 $F(x,y)$ 与离散联合/边缘/条件分布",
                [
                    r"<strong>二维联合分布函数</strong>：$F(x,y)=P(X\le x,\; Y\le y)$，几何上表示落在平面点 $(x,y)$ 左下方无限矩形区域内的总概率。核心性质：对单变量不减、关于每个变量右连续、$F(-\infty,y)=F(x,-\infty)=0$、$F(+\infty,+\infty)=1$，且边缘分布函数就是把另一个变量推到 $+\infty$：$F_X(x)=F(x,+\infty),\; F_Y(y)=F(+\infty,y)$。",
                    r"<strong>二维离散型联合分布律</strong>：$p_{ij}=P(X=x_i,\; Y=y_j)$，充要条件为 $p_{ij}\ge 0$ 且全表总和 $\sum_i\sum_j p_{ij}=1$。",
                    r"<strong>条件分布律的直观本质</strong>：求“在已知 $Y=y_j$ 条件下 $X$ 的条件分布律”，其实就是用剪刀把联合表格里<strong>第 $j$ 列单独剪下来</strong>，然后让这一列里的每个数都除以这一列的总和 $p_{\cdot j}$（归一化成和为 $1$ 的新分布律）！",
                ],
            ),
            diagram(
                "二维联合分布表的“横加边缘、竖加边缘、拎列条件”示意图",
                r"""                Y = y₁     Y = y₂     Y = y₃   |  X 的边缘分布律 pᵢ· (横加!)
  ------------+----------+----------+----------+----------------------------
   X = x₁     |   p₁₁    |   p₁₂    |   p₁₃    |  p₁· = p₁₁ + p₁₂ + p₁₃
   X = x₂     |   p₂₁    |   p₂₂    |   p₂₃    |  p₂· = p₂₁ + p₂₂ + p₂₃
  ------------+----------+----------+----------+----------------------------
  Y 边缘 p·ⱼ  |  p·₁     |  p·₂     |  p·₃     |  总和 ΣΣ pᵢⱼ = 1 (必验!)
                 ↑
     已知 Y = y₁ 时 X 的条件分布律: 把这一列拎出来，同除以 p·₁ 即可!""",
                r"所有二维离散填空和解答大题，画完这张“带边缘和的棋盘表”就已经赢了 80%！",
            ),
            table(
                ["概念名称", "公式表达式", "考场计算操作与核验标准"],
                [
                    ["联合分布律", r"$p_{ij}=P(X=x_i, Y=y_j)$", r"每格非负，全表总和必为 $1$"],
                    ["$X$ 的边缘分布律", r"$p_{i\cdot}=\sum_j p_{ij}$", r"逐行横向求和，$\sum_i p_{i\cdot}=1$"],
                    ["$Y$ 的边缘分布律", r"$p_{\cdot j}=\sum_i p_{ij}$", r"逐列竖向求和，$\sum_j p_{\cdot j}=1$"],
                    ["条件分布律（已知 $Y=y_j$）", r"$P(X=x_i\mid Y=y_j)=\dfrac{p_{ij}}{p_{\cdot j}}$", r"前提 $p_{\cdot j}\gt 0$；对 $i$ 求和必等于 $1$"],
                    ["离散型独立性判定", r"$\forall i,j:\; p_{ij}=p_{i\cdot}\cdot p_{\cdot j}$", r"必须<strong>逐格全验</strong>，只要有一格不相等就不独立！"],
                ],
            ),
            formula(
                "二维分布函数矩形概率公式与离散事件概率求法",
                [
                    r"<strong>矩形区域概率公式（23–24 A 卷选择必考！）</strong>：对任意 $x_1\lt x_2,\; y_1\lt y_2$，$$P(x_1\lt X\le x_2,\; y_1\lt Y\le y_2)=F(x_2,y_2)-F(x_2,y_1)-F(x_1,y_2)+F(x_1,y_1)\ge 0$$",
                    r"<strong>离散区域概率求法</strong>：求 $P(Y\le X)$、$P(X+Y=k)$ 等事件概率，只需在联合表中圈出所有满足条件的格子 $(x_i,y_j)$，把对应的 $p_{ij}$ 直接相加！",
                ],
            ),
            derivation(
                "几何直观推导二维分布函数的矩形概率公式（加减四个左下角）",
                [
                    r"在平面直角坐标系中画出矩形 $R=(x_1,x_2]\times(y_1,y_2]$。注意 $F(x_2,y_2)$ 覆盖了点 $(x_2,y_2)$ 左下方的整片无穷区域。",
                    r"为了只留下右上角的小矩形 $R$，我们先砍掉左边区域 $F(x_1,y_2)$，再砍掉下边区域 $F(x_2,y_1)$。",
                    r"但注意：左下角 $(-\infty,x_1]\times(-\infty,y_1]$ 这块重叠区域被我们连续砍了<strong>两次</strong>！",
                    r"因此必须把多砍的那一次补回来——加上 $F(x_1,y_1)$！立刻得到精确公式 $F(x_2,y_2)-F(x_2,y_1)-F(x_1,y_2)+F(x_1,y_1)$，并且因为概率非负，该式必然 $\ge 0$（这正是验证一个二元函数能否充当二维分布函数的第四条必要条件，仅单调不减是不够的！）。",
                ],
            ),
            example(
                "硬币建模列二维联合表、事件概率与条件概率（23–24 B 卷 10 分真题同款）",
                r"将一枚均匀硬币连掷 $3$ 次，记 $X$ 为 $3$ 次中出现正面的次数，$Y$ 为 $3$ 次中出现正面次数与反面次数之差的绝对值。求：（1）$(X,Y)$ 的联合分布律与边缘分布律；（2）$P(Y\le X)$；（3）条件概率 $P(X=2\mid Y=1)$。",
                r"看到具体试验先枚举全部基本结果（只有 $2^3=8$ 种，按正面数 $X=0,1,2,3$ 分类更省事！），算出每个 $X$ 唯一对应的 $Y=|X-(3-X)|=|2X-3|$，立刻填表！",
                [
                    r"<strong>（1）确定取值与联合分布律</strong>。正面次数 $X\sim B(3, 1/2)$，可能取 $0,1,2,3$，概率依次为 $\frac{1}{8},\frac{3}{8},\frac{3}{8},\frac{1}{8}$。又反面次数为 $3-X$，故 $Y=|X-(3-X)|=|2X-3|$：<ul><li>$X=0\Rightarrow Y=3$（概率 $\frac{1}{8}$）；$X=1\Rightarrow Y=1$（概率 $\frac{3}{8}$）；</li><li>$X=2\Rightarrow Y=1$（概率 $\frac{3}{8}$）；$X=3\Rightarrow Y=3$（概率 $\frac{1}{8}$）。</li></ul> 于是 $Y$ 只可能取 $1$ 或 $3$，写出联合与边缘分布表：$$\begin{array}{c|cc|c} X\backslash Y & 1 & 3 & p_{i\cdot} \\ \hline 0 & 0 & 1/8 & 1/8 \\ 1 & 3/8 & 0 & 3/8 \\ 2 & 3/8 & 0 & 3/8 \\ 3 & 0 & 1/8 & 1/8 \\ \hline p_{\cdot j} & 6/8 & 2/8 & 1 \end{array}$$",
                    r"<strong>（2）圈格算 $P(Y\le X)$</strong>。逐格检查满足 $y\le x$ 的非零格子：<ul><li>$(X=1, Y=1)$ 满足 $1\le 1$，概率 $\frac{3}{8}$；</li><li>$(X=2, Y=1)$ 满足 $1\le 2$，概率 $\frac{3}{8}$；</li><li>$(X=3, Y=3)$ 满足 $3\le 3$，概率 $\frac{1}{8}$；</li><li>$(X=0, Y=3)$ 不满足 $3\le 0$，舍去。</li></ul> 相加得：$P(Y\le X)=\dfrac{3}{8}+\dfrac{3}{8}+\dfrac{1}{8}=\dfrac{7}{8}$。",
                    r"<strong>（3）求条件概率 $P(X=2\mid Y=1)$</strong>。拎出 $Y=1$ 这一列（列边缘 $p_{\cdot 1}=\frac{6}{8}=\frac{3}{4}$）：$$P(X=2\mid Y=1)=\frac{P(X=2,Y=1)}{P(Y=1)}=\frac{3/8}{6/8}=\frac{1}{2}$$",
                ],
                r"顺带检验独立性：格子 $(0,1)$ 处 $p_{01}=0 \neq p_{0\cdot}p_{\cdot 1}=\frac{1}{8}\times\frac{6}{8}$，故 $X$ 与 $Y$ 显然不独立（$Y$ 完全由 $X$ 决定！）。",
                tag="压轴真题",
            ),
            example(
                "二维离散独立性定未知参数与函数分布（贴合 25–26 / 23–24 填空真题）",
                r"（1）已知随机变量 $X$ 与 $Y$ 相互独立，且联合分布律如下表（$a,b$ 为未知常数），求 $a,b$ 的值：$$\begin{array}{c|ccc} X\backslash Y & 0 & 1 & 2 \\ \hline 0 & 0.1 & 0.2 & a \\ 1 & 0.1 & b & 0.2 \end{array}$$ （2）设 $X$ 与 $Y$ 独立同分布，且 $P(X=0)=0.6,\; P(X=1)=0.4$，求 $P(X=Y)$ 以及 $Z=X+Y$ 的分布律。",
                r"第（1）问看到“相互独立”，立刻同时祭出两大方程：① <strong>全表总和 $=1$</strong>；② <strong>独立表格各行成相同比例</strong>（因 $p_{ij}=p_{i\cdot}p_{\cdot j}$，两行之比恒等于 $p_{0\cdot}:p_{1\cdot}$），比硬算边缘乘积快三倍！第（2）问由独立性把各格概率直接相乘再合并同类项即可！",
                [
                    r"<strong>求解第（1）问（独立表格比例法）</strong>：先用全表总和为 $1$ 列式：$0.1+0.2+a+0.1+b+0.2=1 \implies a+b=0.4$。再看第一列：$p_{00}=0.1$ 与 $p_{10}=0.1$ 相等，因 $X,Y$ 相互独立，两行对应元素之比必须处处保持 $1:1$（即 $p_{0\cdot}=p_{1\cdot}=0.5$）！瞬间读出：<ul><li>第二列 $0.2:b=1:1 \implies b=0.2$；</li><li>第三列 $a:0.2=1:1 \implies a=0.2$。</li></ul> 验算规范性：$a+b=0.2+0.2=0.4$，且边缘分布律为 $p_{0\cdot}=p_{1\cdot}=0.5$、$p_{\cdot 0}=0.2,\; p_{\cdot 1}=0.4,\; p_{\cdot 2}=0.4$，逐格检验 $p_{ij}=p_{i\cdot}p_{\cdot j}$ 全部严格相等！",
                    r"<strong>求解第（2）问（独立同分布联合计算）</strong>：由独立性直接写出四个格子的概率：<ul><li>$P(X=0,Y=0)=0.6\times 0.6=0.36$；$P(X=1,Y=1)=0.4\times 0.4=0.16$；</li><li>$P(X=0,Y=1)=0.6\times 0.4=0.24$；$P(X=1,Y=0)=0.4\times 0.6=0.24$。</li></ul> 于是 $P(X=Y)=P(0,0)+P(1,1)=0.36+0.16=0.52$；对 $Z=X+Y$（可能取 $0,1,2$）：$$P(Z=0)=0.36,\qquad P(Z=1)=0.24+0.24=0.48,\qquad P(Z=2)=0.16$$",
                ],
                r"<strong>绝妙考场技巧</strong>：判定任意二维分布表是否独立，根本不用先费力算完所有边缘再逐格相乘——直接看<strong>每一行（或每一列）是否成固定比例</strong>（矩阵秩为 1）！只要任意两行不成比例，瞬间判不独立！",
                tag="真题母题",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    r"<strong>坑 1：漏填 0 概率格或漏验总和为 1</strong>。建模列联合表时，所有不发生的组合必须填 $0$，且填完立刻横竖相加，确认右下角总和精确等于 $1$。",
                    r"<strong>坑 2：二维分布函数矩形公式符号记反</strong>。记住口诀“<strong>右上加、左下加、左上右下减</strong>”（即 $+F(x_2,y_2)+F(x_1,y_1)-F(x_2,y_1)-F(x_1,y_2)$）。",
                    r"<strong>坑 3：条件概率分母用错</strong>。求 $P(X=2\mid Y=1)$ 时分母必须是 $P(Y=1)=p_{\cdot 1}$，不是 $P(X=2)$ 也不是 $1$！",
                ],
            ),
            tip(
                "宋浩 / 余丙森速记口诀",
                r"<strong>“横加得 $X$ 边缘，竖加得 $Y$ 边缘，全表总和必为一；条件拎列除边缘，独立矩阵行成比，矩形概率对角加、副对角减！”</strong>",
            ),
        ),
        # ==================== 3.2 ====================
        section(
            f"{p}-s2",
            "3.2 二维连续型联合密度、非矩形区域均匀分布与边缘/条件密度",
            "压轴 · 年年必考",
            intuition(
                "把薄铁皮压扁到坐标轴上：边缘密度与二重积分定限的视觉密码",
                [
                    r"二维连续型随机变量 $(X,Y)$ 的<strong>联合概率密度 $f(x,y)$</strong>，好比平铺在 $xOy$ 平面区域 $D$ 上的一张薄铁皮在点 $(x,y)$ 处的“面密度”，整张铁皮的总重量（二重积分）恰好为 $1$；如果铁皮厚薄完全均匀，它就是<strong>区域 $D$ 上的二维均匀分布</strong>，面密度就是常数 $\dfrac{1}{\text{面积 } S_D}$！",
                    r"那什么是<strong>边缘密度 $f_X(x)$</strong> 呢？想象你在 $x$ 处竖直切下一条宽度为 $\mathrm{d}x$ 的细铁丝，把这条细丝从最底端到最顶端的所有重量全部压扁集中到 $x$ 轴上的那一个点——这就是对 $y$ 积分：$f_X(x)=\int_{-\infty}^{+\infty} f(x,y)\,\mathrm{d}y$！",
                    r"<strong>本校考情预警</strong>：在非矩形区域（三角形 $|y|\lt x$、抛物线 $y^2\le x$ 或 $x^2\lt y\lt 1$）上求联合密度、边缘密度、独立性与区域概率，是近 6 年《概率论》与《概统》期末卷<strong>几乎年年必考的 10–12 分压轴大题</strong>！",
                ],
            ),
            principle(
                "二维连续型三大铁律与“穿线定限法”",
                [
                    r"<strong>铁律一：先画草图，不画图必错上下限！</strong>把不等式组画在 $xOy$ 平面上，标清每条边界线的方程（如 $y=x,\; y=-x,\; y=x^2$）和所有交点坐标。",
                    r"<strong>铁律二：“求 $X$ 积 $y$（竖穿线），求 $Y$ 积 $x$（横穿线）”</strong>：<ul><li>求 $f_X(x)$：先看区域 $D$ 在 $x$ 轴上的投影范围 $[x_{\min}, x_{\max}]$；任固定一个 $x$，画一条<strong>从下往上穿过 $D$ 的竖直线</strong>，下边界方程就是 $y$ 的积分下限，上边界方程就是 $y$ 的积分上限！</li><li>求 $f_Y(y)$：先看区域 $D$ 在 $y$ 轴上的投影范围 $[y_{\min}, y_{\max}]$；任固定一个 $y$，画一条<strong>从左往右穿过 $D$ 的水平线</strong>，左边界方程是 $x$ 的下限，右边界方程是 $x$ 的上限！若上下不同区域进出的边界线变了，就必须<strong>按 $y$ 分段</strong>！</li></ul>",
                    r"<strong>铁律三：条件密度必须写清“前提 + 范围”</strong>：$f_{Y\mid X}(y\mid x)=\dfrac{f(x,y)}{f_X(x)}$ 只在满足 $f_X(x)\gt 0$ 的 $x$ 上有定义，且 $y$ 的非零取值区间依然受区域 $D$ 限制，不能漏写！",
                ],
            ),
            diagram(
                "本校真题最常考的两大非矩形区域与“穿线定限”草图",
                r"""  (A) 三角形区域 D: |y| < x, 0 < x < 2     (B) 抛物线区域 D: x² < y < 1
       y ↑      / y = x                          y ↑
       2 +     /  |                               1 +---+-------+---+ y = 1
         |    / ▲ |  竖穿(求f_X):                   |    \  ▲  /    |
       0 +---/----+---> x                         |     \ | /  y=x²
         |   \  | |  下:-x, 上:+x                 |  横穿\|/ 穿出:+√y
      -2 +    \ | |  横穿(求f_Y):                0 +------*------+--> x
               \  |  左:|y|, 右:2                  -1     0      1
           y=-x  x=2                            注意: x ∈ (-1,1), 左支是 -√y!""",
                r"牢记图 (B)：求 $f_Y(y)$ 时横线从左抛物线 $x=-\sqrt{y}$ 穿进、右抛物线 $x=+\sqrt{y}$ 穿出，千万别漏掉负半支！",
            ),
            formula(
                "二维连续型四大核心公式",
                [
                    r"<strong>规范性与二维均匀分布</strong>：$$\iint_{\mathbb{R}^2} f(x,y)\,\mathrm{d}x\mathrm{d}y=1,\qquad \text{均匀分布: } f(x,y)=\begin{cases}\dfrac{1}{S_D}, & (x,y)\in D,\\ 0, & \text{其他}.\end{cases}$$",
                    r"<strong>边缘概率密度公式</strong>（“求谁留谁，积掉另一个”）：$$f_X(x)=\int_{-\infty}^{+\infty} f(x,y)\,\mathrm{d}y,\qquad f_Y(y)=\int_{-\infty}^{+\infty} f(x,y)\,\mathrm{d}x$$",
                    r"<strong>条件概率密度公式</strong>：$$f_{Y\mid X}(y\mid x)=\frac{f(x,y)}{f_X(x)}\;(f_X(x)\gt 0),\qquad f_{X\mid Y}(x\mid y)=\frac{f(x,y)}{f_Y(y)}\;(f_Y(y)\gt 0)$$",
                ],
            ),
            derivation(
                "从二维分布函数一步推出边缘密度与条件密度",
                [
                    r"<strong>推导边缘密度 $f_X(x)$</strong>：由边缘分布函数定义 $F_X(x)=P(X\le x, Y\lt +\infty)=F(x,+\infty)$，改写为二重积分再化为累次积分：$$F_X(x)=\int_{-\infty}^x \left[\int_{-\infty}^{+\infty} f(u,y)\,\mathrm{d}y\right]\mathrm{d}u$$ 把方括号里只含 $u$ 的积分看作被积函数，根据微积分基本定理，两边对 $x$ 求导立得：$f_X(x)=F_X'(x)=\int_{-\infty}^{+\infty} f(x,y)\,\mathrm{d}y$。",
                    r"<strong>理解条件密度的微分推导</strong>：在 $f_X(x)\gt 0$ 处，由条件概率定义，事件 $\{y\lt Y\le y+\mathrm{d}y\}$ 在给定 $\{x\lt X\le x+\mathrm{d}x\}$ 下的条件概率为：$$\frac{P(x\lt X\le x+\mathrm{d}x,\; y\lt Y\le y+\mathrm{d}y)}{P(x\lt X\le x+\mathrm{d}x)}\approx \frac{f(x,y)\,\mathrm{d}x\,\mathrm{d}y}{f_X(x)\,\mathrm{d}x}=\frac{f(x,y)}{f_X(x)}\,\mathrm{d}y$$ 去掉微元 $\mathrm{d}y$ 即得条件概率密度 $f_{Y\mid X}(y\mid x)=\dfrac{f(x,y)}{f_X(x)}$！",
                ],
            ),
            example(
                "三角形区域二维均匀分布全流程（25–26 A 卷 10 分压轴原题同款）",
                r"设二维随机变量 $(X,Y)$ 在区域 $D=\{(x,y)\mid |y|\lt x,\; 0\lt x\lt 2\}$ 上服从均匀分布，求：（1）$(X,Y)$ 的联合概率密度 $f(x,y)$；（2）边缘密度 $f_X(x)$ 和 $f_Y(y)$；（3）条件密度 $f_{Y\mid X}(y\mid x)$（$0\lt x\lt 2$）。",
                r"先画出 $|y|\lt x$ 即 $-x\lt y\lt x$ 与 $x=2$ 围成的等腰直角三角形！底在 $x=2$ 上长 $4$（从 $y=-2$ 到 $y=2$），高为 $2$，面积秒算 $S_D=4$！求 $f_Y(y)$ 时横穿线左边界是 $x=|y|$（把 $y\in(-2,0)$ 的 $x=-y$ 和 $y\in(0,2)$ 的 $x=y$ 优雅统一！）。",
                [
                    r"<strong>（1）算面积定联合密度</strong>。区域 $D$ 是顶点为 $(0,0),(2,2),(2,-2)$ 的三角形，底边长 $2-(-2)=4$，高为 $2$，故面积 $S_D=\frac{1}{2}\times 4\times 2=4$（也可用积分验证 $\int_0^2\int_{-x}^x 1\,\mathrm{d}y\mathrm{d}x=\int_0^2 2x\,\mathrm{d}x=4$）。因此联合密度为：$$f(x,y)=\begin{cases}\dfrac{1}{4}, & |y|\lt x,\; 0\lt x\lt 2,\\ 0, & \text{其他}.\end{cases}$$",
                    r"<strong>（2）穿线求两大边缘密度</strong>：<ul><li><strong>求 $f_X(x)$（竖穿线）</strong>：$D$ 在 $x$ 轴投影为 $0\lt x\lt 2$。固定 $x\in(0,2)$，竖穿线从 $y=-x$ 进、$y=x$ 出：$$f_X(x)=\int_{-x}^x \frac{1}{4}\,\mathrm{d}y = \frac{1}{4}\cdot 2x = \frac{x}{2}\qquad (0\lt x\lt 2)$$ 其他为 $0$。</li><li><strong>求 $f_Y(y)$（横穿线）</strong>：$D$ 在 $y$ 轴投影为 $-2\lt y\lt 2$。固定 $y$：当 $0\le y\lt 2$ 时横穿线从 $x=y$ 到 $x=2$；当 $-2\lt y\lt 0$ 时横穿线从 $x=-y$ 到 $x=2$——两者合写为从 $x=|y|$ 到 $x=2$！故：$$f_Y(y)=\int_{|y|}^2 \frac{1}{4}\,\mathrm{d}x = \frac{2-|y|}{4}\qquad (-2\lt y\lt 2)$$ 其他为 $0$（也可分两段写成 $\frac{2+y}{4}\;(-2\lt y\le 0)$ 与 $\frac{2-y}{4}\;(0\lt y\lt 2)$）。</li></ul>",
                    r"<strong>（3）求条件密度 $f_{Y\mid X}(y\mid x)$</strong>。对固定 $x\in(0,2)$，$f_X(x)=\frac{x}{2}\gt 0$，于是：$$f_{Y\mid X}(y\mid x)=\frac{f(x,y)}{f_X(x)}=\begin{cases}\dfrac{1/4}{x/2}=\dfrac{1}{2x}, & -x\lt y\lt x,\\ 0, & \text{其他}.\end{cases}$$ 可见给定 $X=x$ 后，$Y$ 恰好服从 $(-x,x)$ 上的均匀分布！",
                ],
                r"<strong>双重规范性秒验</strong>：① $\int_0^2 \frac{x}{2}\,\mathrm{d}x=\left[\frac{x^2}{4}\right]_0^2=1$；② $\int_{-2}^2 \frac{2-|y|}{4}\,\mathrm{d}y=2\int_0^2\frac{2-y}{4}\,\mathrm{d}y=1$；③ 对固定 $x$，$\int_{-x}^x\frac{1}{2x}\,\mathrm{d}y=1$！全数通过，万无一失！",
                tag="压轴真题",
            ),
            example(
                "抛物线区域非常数密度求边缘密度（23–24 B 卷 10 分压轴原题同款）",
                r"设二维随机变量 $(X,Y)$ 的联合概率密度为 $$f(x,y)=\begin{cases}\dfrac{21}{4}x^2y, & x^2\lt y\lt 1,\\ 0, & \text{其他}.\end{cases}$$ 求边缘概率密度 $f_X(x)$ 和 $f_Y(y)$。",
                r"抛物线 $y=x^2$ 与直线 $y=1$ 相交于 $(-1,1)$ 和 $(1,1)$ 两点——千万睁大眼睛看清 $x$ 的范围是<strong>整个 $(-1,1)$</strong>，不是 $(0,1)$！横穿线求 $f_Y(y)$ 时积分限是 $-\sqrt{y}$ 到 $+\sqrt{y}$！",
                [
                    r"<strong>第一步：求 $f_X(x)$（竖穿线）</strong>。区域在 $x$ 轴投影为 $-1\lt x\lt 1$。固定 $x\in(-1,1)$，竖穿线从下边界 $y=x^2$ 到上边界 $y=1$：$$f_X(x)=\int_{x^2}^1 \frac{21}{4}x^2y\,\mathrm{d}y = \frac{21}{4}x^2\left[\frac{y^2}{2}\right]_{x^2}^1 = \frac{21}{8}x^2(1-x^4)\qquad (-1\lt x\lt 1)$$ 其他为 $0$。",
                    r"<strong>第二步：求 $f_Y(y)$（横穿线）</strong>。区域在 $y$ 轴投影为 $0\lt y\lt 1$。固定 $y\in(0,1)$，由 $x^2\lt y$ 解得 $-\sqrt{y}\lt x\lt \sqrt{y}$！因被积函数 $x^2$ 是关于 $x$ 的偶函数，利用对称性加倍计算：$$f_Y(y)=\int_{-\sqrt{y}}^{\sqrt{y}} \frac{21}{4}x^2y\,\mathrm{d}x = 2\cdot\frac{21}{4}y\int_0^{\sqrt{y}} x^2\,\mathrm{d}x = \frac{21}{2}y\left[\frac{x^3}{3}\right]_0^{\sqrt{y}} = \frac{7}{2}y^{5/2}\qquad (0\lt y\lt 1)$$ 其他为 $0$。",
                ],
                r"<strong>强制验算积分 $=1$</strong>：① $\int_{-1}^1 \frac{21}{8}(x^2-x^6)\,\mathrm{d}x=2\cdot\frac{21}{8}\left(\frac{1}{3}-\frac{1}{7}\right)=\frac{21}{4}\cdot\frac{4}{21}=1$；② $\int_0^1 \frac{7}{2}y^{5/2}\,\mathrm{d}y=\left[y^{7/2}\right]_0^1=1$！如果漏了 $x\lt 0$ 的负半支，积分结果会只剩 $\frac{1}{2}$，当场现原形！",
                tag="压轴真题",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    r"<strong>头号坑：抛物线/绝对值区域丢掉负半支</strong>。见到 $x^2\lt y\lt 1$ 必须想到 $x\in(-\sqrt{y},\sqrt{y})$；见到 $y^2\le x\le 1$（23–24 A 卷原题）必须想到 $y\in(-\sqrt{x},\sqrt{x})$！",
                    r"<strong>坑 2：边缘密度里残留了被积变量</strong>。$f_X(x)$ 的最终表达式里<strong>绝不能出现 $y$</strong>，$f_Y(y)$ 里<strong>绝不能出现 $x$</strong>，且必须明确写出自变量的非零区间与“其他为 $0$”。",
                    r"<strong>坑 3：算完边缘密度不做 $\int=1$ 检验</strong>。花 10 秒钟积一下，是保住 10 分大题不翻车的最强保险。",
                ],
            ),
            tip(
                "宋浩 / 余丙森速记口诀",
                r"<strong>“二维连续先画图，不画草图必迷路；求 $f_X$ 竖穿线，下进上出写范围；求 $f_Y$ 横穿线，左进右出辨分段；积完必验总积一！”</strong>",
            ),
        ),
        # ==================== 3.3 ====================
        section(
            f"{p}-s3",
            "3.3 二维随机变量的独立性与二维正态分布特质",
            "高频 · 概念排雷",
            intuition(
                "为什么非矩形地盘上的两个变量绝对不可能独立？",
                [
                    r"想象一只蚂蚁在一个平面区域 $D$ 里随机爬行，它的横坐标是 $X$，纵坐标是 $Y$。如果 $X$ 和 $Y$ <strong>相互独立</strong>，意思是“不管你告诉我蚂蚁现在的横坐标 $X$ 在哪儿，它纵坐标 $Y$ 的活动范围和概率规律都纹丝不动”。",
                    r"如果地盘 $D$ 是一个斜三角形（例如 $0\lt y\lt x\lt 1$）：当 $X=0.1$ 时，$Y$ 只能缩在 $(0,0.1)$ 里动弹不得；当 $X=0.9$ 时，$Y$ 却能撒欢跑到 $(0,0.9)$！$X$ 直接卡死了 $Y$ 的活动空间，它们怎么可能互不影响？！",
                    r"所以得出一条一秒毙命的几何铁律：<strong>只要连续型联合密度的非零支撑区域 $D$ 不是平行于坐标轴的矩形（含无穷带状/象限），$X$ 与 $Y$ 百分之百不独立！</strong>",
                ],
            ),
            principle(
                "独立性判定“三层筛查法”与二维正态分布核心性质",
                [
                    r"<strong>连续型独立性充要条件</strong>：对平面上几乎所有点 $(x,y)$，恒有 $f(x,y)=f_X(x)f_Y(y)$。由此推出极其好用的<strong>因式分解定理</strong>：$X$ 与 $Y$ 相互独立 $\iff$ <strong>支撑区域 $D$ 是矩形 $I_X\times I_Y$</strong>，<strong>且</strong>在 $D$ 上解析式可拆成两个一元函数之积 $f(x,y)=g(x)\cdot h(y)$！（缺一不可！）",
                    r"<strong>判断题必杀排雷</strong>（22–23 A 卷原题）：“若 $(X,Y)$ 服从二维均匀分布，则其边缘分布也必为均匀分布”——<strong>大错特错！</strong>只有矩形区域上的二维均匀分布边缘才是均匀的；像上一讲三角形 $D:|y|\lt x, 0\lt x\lt 2$ 的均匀分布，边缘密度 $f_X(x)=\frac{x}{2}$ 是斜直线（三角形分布），根本不是均匀分布！",
                    r"<strong>二维正态分布 $N(\mu_1,\mu_2;\sigma_1^2,\sigma_2^2;\rho)$ 四大黄金性质</strong>：① 两个边缘分布都是一维正态：$X\sim N(\mu_1,\sigma_1^2),\; Y\sim N(\mu_2,\sigma_2^2)$（完全与参数 $\rho$ 无关！）；② <strong>$X$ 与 $Y$ 相互独立 $\iff$ 相关系数 $\rho=0$</strong>（第 4 章最核心考点！）；③ 任意非零线性组合 $aX+bY$ 仍服从一维正态分布；④ 联合分布由五个参数唯一确定，但仅知两边缘都是正态，联合分布未必是二维正态！",
                ],
            ),
            table(
                ["判定场景 / 命题", "结论", "底层原因与考场标准写法"],
                [
                    [r"$f(x,y)=kxe^{-y}\;(0\le x\le 1, y\gt 0)$", "<strong>独立</strong>", r"矩形/带状域 + 可分解，算出 $f_X=2x, f_Y=e^{-y}$，乘积 $=f(x,y)$"],
                    [r"$f(x,y)=\frac{24}{5}y(2-x)\;(0\le x\le 1, 0\le y\le x)$", "<strong>不独立！</strong>", r"虽解析式看似乘积，但区域为三角形（非矩形），算出 $f_X f_Y\neq f$"],
                    [r"$f(x,y)=x^2+\frac{xy}{3}\;(0\lt x\lt 1, 0\lt y\lt 2)$", "<strong>不独立！</strong>", r"虽为矩形域，但 $x^2+\frac{xy}{3}=x(x+\frac{y}{3})$ 无法拆成 $g(x)h(y)$"],
                    ["二维均匀分布的边缘分布也是均匀分布", "<strong>错误</strong>", "反例：三角形或圆域上的二维均匀分布，边缘密度非常数"],
                    [r"二维正态 $(X,Y)$ 中 $\rho=0 \Leftrightarrow X,Y$ 独立", "<strong>正确</strong>", "二维正态的专属特权：不相关与独立完全等价"],
                ],
            ),
            formula(
                "随机变量独立性的三大等价定义与独立对称推论",
                [
                    r"<strong>通用定义</strong>（所有类型适用）：对任意 $x,y\in\mathbb{R}$，$$F(x,y)=F_X(x)F_Y(y)$$",
                    r"<strong>连续型判别式</strong>（几乎处处成立）：$$f(x,y)=f_X(x)f_Y(y)$$",
                    r"<strong>独立同分布连续变量的对称秒杀推论</strong>：若 $X$ 与 $Y$ 独立同分布且为连续型（$P(X=Y)=0$），则由对称性 $P(X\lt Y)=P(Y\lt X)$ 且两者之和为 $1$，秒得：$$P(X\le Y)=P(X\lt Y)=\frac{1}{2}$$",
                ],
            ),
            derivation(
                "严格证明“支撑域非矩形必不独立”与独立同分布对称公式",
                [
                    r"<strong>反证法证明非矩形域必不独立</strong>：假设 $X,Y$ 独立且在三角形 $D=\{0\le y\le x\le 1\}$ 上密度恒正。因为 $D$ 在 $x,y$ 轴投影都是 $[0,1]$，所以在 $(0,1)$ 内 $f_X(x)\gt 0$ 且 $f_Y(y)\gt 0$。现在在三角形外面但仍在正方形 $[0,1]\times[0,1]$ 里面任挑一点（例如 $x=0.2, y=0.8$）：由于该点不在 $D$ 内，联合密度 $f(0.2,0.8)=0$；但两边缘之积 $f_X(0.2)f_Y(0.8)\gt 0$！矛盾！因此只要在矩形外包框内存在密度为 $0$ 的区域块，$X,Y$ 就不可能独立。",
                    r"<strong>证明 $X,Y\stackrel{\text{i.i.d.}}{\sim} E(\lambda)$ 时 $P(X\le Y)=\frac{1}{2}$</strong>：由独立性联合密度 $f(x,y)=\lambda^2 e^{-\lambda(x+y)}\;(x\gt 0,y\gt 0)$。直接积分验证：$$P(X\le Y)=\int_0^{+\infty}\mathrm{d}x\int_x^{+\infty}\lambda^2 e^{-\lambda(x+y)}\,\mathrm{d}y=\int_0^{+\infty}\lambda e^{-\lambda x}\left[-e^{-\lambda y}\right]_x^{+\infty}\mathrm{d}x=\int_0^{+\infty}\lambda e^{-2\lambda x}\,\mathrm{d}x=\frac{1}{2}$$ 与对称性一秒口算的结果完美吻合！",
                ],
            ),
            example(
                "真假可分解对比大题（24–25 A 卷 vs 18–19 概统真题同款）",
                r"分别判断以下两个二维连续型随机变量 $(X,Y)$ 中 $X$ 与 $Y$ 是否相互独立：（1）$f_1(x,y)=\begin{cases}kxe^{-y}, & 0\le x\le 1,\; y\gt 0,\\ 0, & \text{其他};\end{cases}$ （先求 $k$）（2）$f_2(x,y)=\begin{cases}\dfrac{24}{5}y(2-x), & 0\le x\le 1,\; 0\le y\le x,\\ 0, & \text{其他}.\end{cases}$",
                r"第（1）问支撑域是无穷矩形 $[0,1]\times(0,+\infty)$ 且解析式能拆成 $x$ 与 $e^{-y}$ 之积，心中已锁定<strong>独立</strong>；第（2）问解析式长得特别像乘积来“钓鱼”，但一看范围 $0\le y\le x$ 是三角形，心中已锁定<strong>不独立</strong>！考场上规范算出边缘密度作对比即可拿满全部分数！",
                [
                    r"<strong>求解第（1）问</strong>：先由规范性求 $k$：$$1=\int_0^1 kx\,\mathrm{d}x\int_0^{+\infty} e^{-y}\,\mathrm{d}y = k\cdot\frac{1}{2}\cdot 1 = \frac{k}{2} \implies k=2$$ 分别求两边缘密度：<ul><li>对 $0\le x\le 1$：$f_X(x)=\int_0^{+\infty} 2xe^{-y}\,\mathrm{d}y = 2x$（其他为 $0$）；</li><li>对 $y\gt 0$：$f_Y(y)=\int_0^1 2xe^{-y}\,\mathrm{d}x = e^{-y}$ （其他为 $0$）。</li></ul> 对比乘积：在全平面上恒有 $f_1(x,y)=f_X(x)f_Y(y)$，故<strong>$X$ 与 $Y$ 相互独立</strong>。",
                    r"<strong>求解第（2）问</strong>：求两边缘密度：<ul><li>对 $0\le x\le 1$（竖穿 $0\le y\le x$）：$$f_X(x)=\int_0^x \frac{24}{5}y(2-x)\,\mathrm{d}y=\frac{12}{5}x^2(2-x)$$</li><li>对 $0\le y\le 1$（横穿 $y\le x\le 1$）：$$f_Y(y)=\int_y^1 \frac{24}{5}y(2-x)\,\mathrm{d}x=\frac{24}{5}y\left[2x-\frac{x^2}{2}\right]_y^1=\frac{24}{5}y\left(\frac{3}{2}-2y+\frac{y^2}{2}\right)$$</li></ul> 显然 $f_X(x)f_Y(y)\neq f_2(x,y)$（例如取点 $(0.5, 0.2)\in D$ 两者解析式明显不同；或在点 $(0.2, 0.8)\notin D$ 有 $f_2=0$ 而 $f_Xf_Y\gt 0$），故<strong>$X$ 与 $Y$ 不独立</strong>。",
                ],
                r"<strong>特别提醒</strong>：如果第（2）问只是填空题/选择题，看到 $0\le y\le x$ 一秒判“不独立”直接省下 3 分钟；如果是 10 分解答大题，务必按上述步骤把 $f_X(x)$ 和 $f_Y(y)$ 算出来做正式对比，保证阅卷老师挑不出任何毛病！",
                tag="真题母题",
            ),
            example(
                "矩形域含加法项判独立性（22–23 概统真题同款）",
                r"设二维随机变量 $(X,Y)$ 的联合密度为 $f(x,y)=x^2+\dfrac{xy}{3}\;(0\lt x\lt 1,\; 0\lt y\lt 2)$，其他为 $0$。（1）求边缘密度 $f_X(x), f_Y(y)$；（2）判断 $X$ 与 $Y$ 是否相互独立。",
                r"支撑域虽然是标准矩形 $(0,1)\times(0,2)$，但解析式 $x^2+\frac{xy}{3}=x\left(x+\frac{y}{3}\right)$ 括号里 $x$ 和 $y$ 拧在一起拆不开，注定<strong>不独立</strong>！算出边缘密度即可直接作证。",
                [
                    r"<strong>（1）分别积分求边缘密度</strong>：<ul><li>对 $0\lt x\lt 1$：$$f_X(x)=\int_0^2 \left(x^2+\frac{xy}{3}\right)\mathrm{d}y=\left[x^2y+\frac{xy^2}{6}\right]_0^2=2x^2+\frac{2}{3}x$$ 其他为 $0$。</li><li>对 $0\lt y\lt 2$：$$f_Y(y)=\int_0^1 \left(x^2+\frac{xy}{3}\right)\mathrm{d}x=\left[\frac{x^3}{3}+\frac{x^2y}{6}\right]_0^1=\frac{1}{3}+\frac{y}{6}$$ 其他为 $0$。</li></ul>",
                    r"<strong>（2）检验独立性</strong>：计算乘积 $f_X(x)f_Y(y)=\left(2x^2+\frac{2}{3}x\right)\left(\frac{1}{3}+\frac{y}{6}\right)=\frac{2}{3}x^2+\frac{2}{9}x+\frac{1}{3}x^2y+\frac{1}{9}xy$，显然在区域内不恒等于 $x^2+\frac{xy}{3}$（如取 $x=\frac{1}{2},y=1$，左边为 $\frac{5}{6}\times\frac{1}{2}=\frac{5}{12}$，右边为 $\frac{1}{4}+\frac{1}{6}=\frac{5}{12}$ 凑巧相等，再取 $x=\frac{1}{2},y=0$，左边为 $\frac{5}{6}\times\frac{1}{3}=\frac{5}{18}\neq\frac{1}{4}$！），故 $X$ 与 $Y$ <strong>不相互独立</strong>。",
                ],
                r"验算边缘规范性：$\int_0^1(2x^2+\frac{2}{3}x)\mathrm{d}x=\frac{2}{3}+\frac{1}{3}=1$，$\int_0^2(\frac{1}{3}+\frac{y}{6})\mathrm{d}y=\frac{2}{3}+\frac{1}{3}=1$，完全准确！",
                tag="真题母题",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    r"<strong>第一大坑：只看解析式不看支撑域</strong>。看见 $f(x,y)=c\cdot x\cdot y$ 就秒答独立，根本没看见后面的 $0\lt y\lt x\lt 1$！记住必须“矩形域 + 式子可拆”双达标才独立。",
                    r"<strong>坑 2：反例点凑巧相等就误判独立</strong>。像上题取 $(\frac{1}{2},1)$ 恰好碰上交点相等，判断独立必须比较<strong>整个函数解析式是否恒等</strong>，绝不能靠代入一个点就断言独立！",
                    r"<strong>坑 3：独立函数的函数仍然独立</strong>。若 $X$ 与 $Y$ 独立，则任意单变量函数 $g(X)$ 与 $h(Y)$（例如 $X^2$ 与 $\sin Y$）也必然相互独立——这是后面算 $E[g(X)h(Y)]=E[g(X)]E[h(Y)]$ 的依据！",
                ],
            ),
            tip(
                "宋浩 / 余丙森速记口诀",
                r"<strong>“判独立先看地盘：三角圆域抛物线，一眼毙命不独立；矩形地盘再拆式，能拆 $g(x)h(y)$ 才独立；二维正态最干脆，不相关来即独立！”</strong>",
            ),
        ),
        # ==================== 3.4 ====================
        section(
            f"{p}-s4",
            r"3.4 二维随机变量函数的分布：$Z=X+Y$、$\max$ 与 $\min$",
            "压轴 · 必考",
            intuition(
                "零件串联长度、串联寿命与并联寿命：二维函数的三大主角",
                [
                    r"工科里经常把两个随机变量合二为一，最核心的三种合成方式对应三种经典场景：",
                    r"① <strong>和的分布 $Z=X+Y$</strong>：把两根随机长度的电阻引脚串联起来，总长度的分布是什么？答案靠<strong>卷积公式</strong>或<strong>分布可加性</strong>（特别是正态、泊松、二项分布的再生性！）。",
                    r"② <strong>最大值分布 $M=\max(X,Y)$</strong>：两台备用发电机<strong>并联</strong>供电，只要还有一台活着系统就不停电，所以系统总寿命是两台寿命的<strong>最大值</strong>！“最大不超过 $z$”等价于“两个都不超过 $z$”！",
                    r"③ <strong>最小值分布 $N=\min(X,Y)$</strong>：两个串联零件只要有一个先坏整机就报废，所以串联寿命是<strong>最小值</strong>！“最小大于 $z$”等价于“两个都大于 $z$”！",
                ],
            ),
            principle(
                "三大合成分布的秒杀体系：可加性、卷积与极值分布",
                [
                    r"<strong>三大经典分布的可加性（再生性，前提必须是 $X,Y$ 相互独立！）</strong>：<ul><li><strong>二项可加</strong>（必须同成功概率 $p$！）：$X\sim B(n_1,p),\; Y\sim B(n_2,p)\implies X+Y\sim B(n_1+n_2,p)$；</li><li><strong>泊松可加</strong>：$X\sim P(\lambda_1),\; Y\sim P(\lambda_2)\implies X+Y\sim P(\lambda_1+\lambda_2)$；</li><li><strong>正态线性再生（期末高频！）</strong>：$X\sim N(\mu_1,\sigma_1^2),\; Y\sim N(\mu_2,\sigma_2^2)$ 独立 $\implies aX+bY+c \sim N(a\mu_1+b\mu_2+c,\; a^2\sigma_1^2+b^2\sigma_2^2)$！（注意即使减号 $X-2Y$，方差也是<strong>加</strong> $1^2\sigma_1^2+(-2)^2\sigma_2^2$！）</li></ul>",
                    r"<strong>独立指数分布的最小值仍是</strong>指数分布：若 $X\sim E(\lambda_1),\; Y\sim E(\lambda_2)$ 独立，则 $N=\min(X,Y)\sim E(\lambda_1+\lambda_2)$（串联系统失效率等于各元件失效率直接相加！）。",
                ],
            ),
            diagram(
                "极值分布(max/min)与卷积积分区域可视化",
                r"""  [1] 并联寿命 M = max(X,Y)             [2] 串联寿命 N = min(X,Y)
      { max(X,Y) ≤ z }                      { min(X,Y) > z }
      <=> { X ≤ z 且 Y ≤ z }                <=> { X > z 且 Y > z }
      F_M(z) = F_X(z) · F_Y(z)              F_N(z) = 1 - [1-F_X(z)][1-F_Y(z)]

  [3] 卷积公式 Z = X + Y (f_Z(z) = ∫ f_X(x) f_Y(z-x) dx 定限秘籍):
      必须同时满足两个自变量的非零范围:
      (条件1) a < x < b    AND    (条件2) c < z - x < d  <=>  z-d < x < z-c
      => 积分上下限 = 两个区间 (a, b) 与 (z-d, z-c) 的【交集】!""",
                r"算卷积积分 $90\%$ 的人错在上下限，只要记住“联立两个定义域求交集”，立刻迎刃而解！",
            ),
            table(
                ["目标函数", "独立前提下的核心公式", "高频考法 / 易错点"],
                [
                    [r"正态线性组合 $aX+bY+c$", r"$N(a\mu_1+b\mu_2+c,\; a^2\sigma_1^2+b^2\sigma_2^2)$", "方差项恒为<strong>正号相加</strong>！$c$ 不影响方差"],
                    [r"一般和分布 $Z=X+Y$", r"$f_Z(z)=\int_{-\infty}^{+\infty} f_X(x)f_Y(z-x)\,\mathrm{d}x$", r"必须联立 $x\in D_X$ 与 $z-x\in D_Y$ 分段定限"],
                    [r"最大值 $M=\max(X,Y)$", r"$F_M(z)=F_X(z)F_Y(z)$", "求密度时用乘积求导：$f_XF_Y+F_Xf_Y$"],
                    [r"最小值 $N=\min(X,Y)$", r"$F_N(z)=1-[1-F_X(z)][1-F_Y(z)]$", r"独立 $E(\lambda_1),E(\lambda_2)$ 的 $\min\sim E(\lambda_1+\lambda_2)$"],
                ],
            ),
            formula(
                "卷积公式与 $n$ 个独立变量极值分布推广公式",
                [
                    r"<strong>一般和的卷积公式</strong>（联合密度 $f(x,y)$）：$$f_Z(z)=\int_{-\infty}^{+\infty} f(x,z-x)\,\mathrm{d}x=\int_{-\infty}^{+\infty} f(z-y,y)\,\mathrm{d}y$$ 当 $X,Y$ 相互独立时：$$f_Z(z)=\int_{-\infty}^{+\infty} f_X(x)f_Y(z-x)\,\mathrm{d}x$$",
                    r"<strong>$n$ 个独立变量极值分布</strong>（若 $X_1,\dots,X_n$ 独立，分布函数为 $F_i(z)$）：$$F_{\max}(z)=\prod_{i=1}^n F_i(z),\qquad F_{\min}(z)=1-\prod_{i=1}^n [1-F_i(z)]$$",
                ],
            ),
            derivation(
                r"一步步严格推导卷积公式与 $\min(X,Y)$ 指数闭合定理",
                [
                    r"<strong>推导卷积公式</strong>：由定义 $F_Z(z)=P(X+Y\le z)=\iint_{x+y\le z} f(x,y)\,\mathrm{d}x\mathrm{d}y$。先固定 $x\in(-\infty,+\infty)$，则 $y$ 从 $-\infty$ 积到 $z-x$：$$F_Z(z)=\int_{-\infty}^{+\infty}\left(\int_{-\infty}^{z-x} f(x,y)\,\mathrm{d}y\right)\mathrm{d}x$$ 对内层积分作平移换元 $u=x+y$（即 $y=u-x,\; \mathrm{d}y=\mathrm{d}u$），上限变成 $u=z$，再交换积分次序：$$F_Z(z)=\int_{-\infty}^z \left[\int_{-\infty}^{+\infty} f(x,u-x)\,\mathrm{d}x\right]\mathrm{d}u$$ 两边对上限 $z$ 求导，立得 $f_Z(z)=\int_{-\infty}^{+\infty} f(x,z-x)\,\mathrm{d}x$！",
                    r"<strong>推导独立指数分布的最小值分布</strong>：设 $X\sim E(\lambda_1),\; Y\sim E(\lambda_2)$ 独立。当 $z\le 0$ 时 $F_N(z)=0$；当 $z\gt 0$ 时，由尾概率 $1-F_X(z)=e^{-\lambda_1 z},\; 1-F_Y(z)=e^{-\lambda_2 z}$，代入公式得：$$F_N(z)=1-e^{-\lambda_1 z}\cdot e^{-\lambda_2 z}=1-e^{-(\lambda_1+\lambda_2)z}\qquad (z\gt 0)$$ 这正是参数为 $\lambda_1+\lambda_2$ 的指数分布函数！故 $\min(X,Y)\sim E(\lambda_1+\lambda_2)$。",
                ],
            ),
            example(
                "独立正态线性组合与等概率反推参数（24–25 A 卷选择原题同款）",
                r"设随机变量 $X$ 与 $Y$ 相互独立，且 $X\sim N(0,2)$，$Y\sim N(-2,2)$。若 $P(2X+Y\lt a)=P(X\gt Y)$，求常数 $a$ 的值。",
                r"两个独立正态的线性组合 $2X+Y$ 与 $X-Y$ 全都服从正态分布！把左右两边同时标准化成标准正态 $\Phi(\cdot)$，令括号里面的标准分相等，三行秒解 $a$！",
                [
                    r"<strong>第一步：分别写出两个组合的正态分布</strong>。<ul><li>令 $U=2X+Y$：均值 $E(U)=2(0)+(-2)=-2$，方差 $D(U)=2^2\cdot 2 + 1^2\cdot 2 = 8+2=10$，故 $U\sim N(-2,10)$；</li><li>令 $V=X-Y$：均值 $E(V)=0-(-2)=2$，方差 $D(V)=1^2\cdot 2 + (-1)^2\cdot 2 = 4$，故 $V\sim N(2,4)$（标准差 $\sigma_V=2$）。</li></ul>",
                    r"<strong>第二步：两边标准化为 $\Phi$ 函数</strong>：<ul><li>左边：$P(U\lt a)=\Phi\!\left(\dfrac{a-(-2)}{\sqrt{10}}\right)=\Phi\!\left(\dfrac{a+2}{\sqrt{10}}\right)$；</li><li>右边：$P(X\gt Y)=P(V\gt 0)=1-\Phi\!\left(\dfrac{0-2}{2}\right)=1-\Phi(-1)=\Phi(1)$！</li></ul>",
                    r"<strong>第三步：令分位点相等解出 $a$</strong>。由 $\Phi\!\left(\dfrac{a+2}{\sqrt{10}}\right)=\Phi(1)$ 及 $\Phi$ 严格单调递增，得：$$\frac{a+2}{\sqrt{10}}=1 \implies a=\sqrt{10}-2$$",
                ],
                r"<strong>易错核验</strong>：计算 $D(X-Y)$ 时千万别写成 $2-2=0$！独立变量相减，不确定性依然叠加，方差是 $2+2=4$！顺带练一题 23–24 B 卷原题：$X\sim N(-2,1), Y\sim N(3,1)$ 独立，则 $Z=X-2Y+8\sim N(-2-6+8,\; 1+4\cdot 1)=N(0,5)$！",
                tag="真题母题",
            ),
            example(
                "独立均匀卷积定限 + 独立指数极值密度双演练",
                r"（1）设 $X,Y$ 独立同分布，均服从 $U(0,1)$，用卷积公式求 $Z=X+Y$ 的概率密度 $f_Z(z)$；（2）设两台独立电子器件寿命 $X\sim E(1/2),\; Y\sim E(1/3)$，求并联系统寿命 $M=\max(X,Y)$ 与串联系统寿命 $N=\min(X,Y)$ 的概率密度。",
                r"第（1）问用卷积“两域交集法”联立 $0\lt x\lt 1$ 与 $0\lt z-x\lt 1$；第（2）问分别用 $\max$ 与 $\min$ 分布函数公式求导，一眼搞定！",
                [
                    r"<strong>求解第（1）问（卷积交集定限）</strong>：$f_X(x)=1\;(0\lt x\lt 1)$，$f_Y(y)=1\;(0\lt y\lt 1)$，由 $x\in(0,1), y\in(0,1)$ 知 $z=x+y\in(0,2)$。被积函数 $f_X(x)f_Y(z-x)=1$ 非零需同时满足：$$0\lt x\lt 1 \quad\text{且}\quad 0\lt z-x\lt 1 \iff z-1\lt x\lt z$$ 求 $(0,1)$ 与 $(z-1,z)$ 的交集，分界点在 $z=1$ 处：<ul><li>当 $0\lt z\lt 1$ 时，$z-1\lt 0$ 且 $z\lt 1$，交集为 $0\lt x\lt z$，故 $f_Z(z)=\int_0^z 1\,\mathrm{d}x = z$；</li><li>当 $1\le z\lt 2$ 时，$z-1\ge 0$ 且 $z\ge 1$，交集为 $z-1\lt x\lt 1$，故 $f_Z(z)=\int_{z-1}^1 1\,\mathrm{d}x = 2-z$；</li><li>当 $z\le 0$ 或 $z\ge 2$ 时，交集为空，$f_Z(z)=0$。</li></ul> 即经典的“三角帽”分布（$\int_0^1 z\,\mathrm{d}z+\int_1^2(2-z)\,\mathrm{d}z=\frac{1}{2}+\frac{1}{2}=1$）。",
                    r"<strong>求解第（2）问（极值分布）</strong>：当 $z\gt 0$ 时 $F_X(z)=1-e^{-z/2},\; F_Y(z)=1-e^{-z/3}$（$z\le 0$ 全为 $0$）。<ul><li><strong>串联 $N=\min(X,Y)$</strong>：直接由指数闭合定理得 $N\sim E\!\left(\frac{1}{2}+\frac{1}{3}\right)=E\!\left(\frac{5}{6}\right)$，密度为 $f_N(z)=\dfrac{5}{6}e^{-\frac{5}{6}z}\;(z\gt 0)$，其他为 $0$。</li><li><strong>并联 $M=\max(X,Y)$</strong>：对 $z\gt 0$，$F_M(z)=(1-e^{-z/2})(1-e^{-z/3})=1-e^{-z/2}-e^{-z/3}+e^{-5z/6}$，求导得密度：$$f_M(z)=\frac{1}{2}e^{-z/2}+\frac{1}{3}e^{-z/3}-\frac{5}{6}e^{-5z/6}\qquad (z\gt 0)$$ 其他为 $0$。</li></ul>",
                ],
                r"验算 $f_M(z)$ 积分：$\int_0^{+\infty} f_M(z)\,\mathrm{d}z = 1+1-1=1$！且串联平均寿命为 $\frac{6}{5}=1.2$，并联平均寿命为 $2+3-1.2=3.8$，远高于任一单器件（$2$ 与 $3$），物理意义完全吻合！",
                tag="经典母题",
            ),
            warn(
                "考场高频细节与避坑清单",
                [
                    r"<strong>坑 1：正态相减把方差也相减</strong>。无论 $X+Y$ 还是 $X-Y$，只要独立，方差都是 $D(X)+D(Y)$！系数带负号（如 $-2Y$）平方后照样是 $+4D(Y)$！",
                    r"<strong>坑 2：卷积积分忘记检查 $z-x$ 的范围</strong>。直接从 $0$ 积到 $1$ 算 $f_Z(z)$ 必定错得离谱，必须联立两个不等式找交集分段！",
                    r"<strong>坑 3：二项可加性忽视“同 $p$”条件</strong>。$B(n_1,0.3)+B(n_2,0.5)$ <strong>不是</strong>二项分布，必须成功概率 $p$ 完全相同才能合并成 $B(n_1+n_2,p)$！",
                ],
            ),
            tip(
                "宋浩 / 余丙森速记口诀",
                r"<strong>“最大都小于，分布直接乘；最小取对立，一减都大于；独立正态线性加，均值照抄方差平方加；卷积求交定上下，指数取小参数加！”</strong>",
            ),
        ),
    ]
