#!/usr/bin/env python3
"""
Build `public/data/subjects/probability.json` from verified extracted exam JSONs.
Inputs live outside the public repo in local scratch / private workspace.
Output is a clean, schema-v1, KaTeX-verified study bank with 0 raw files committed.
"""

from __future__ import annotations

import json
import re
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_PATH = ROOT / "public" / "data" / "subjects" / "probability.json"
DEFAULT_SRC_DIR = Path(
    r"C:\Users\翁志豪\.gemini\antigravity\brain\1e1f1197-b33b-49a6-9d1c-be3e03012db9\scratch\prob_extracted"
)

CHAPTER_CODES = ["第1章", "第2章", "第3章", "第4章", "第5章"]

PAPERS = [
    ("2025_2026_a.json", "2025-2026-A", "2025-2026 A卷", "p2526a"),
    ("2024_2025_a.json", "2024-2025-A", "2024-2025 A卷", "p2425a"),
    ("2023_2024_a.json", "2023-2024-A", "2023-2024 A卷", "p2324a"),
    ("2023_2024_b.json", "2023-2024-B", "2023-2024 B卷", "p2324b"),
    ("2022_2023_a.json", "2022-2023-A", "2022-2023 A卷", "p2223a"),
    ("2021_2022_a.json", "2021-2022-A", "2021-2022 A卷", "p2122a"),
    ("ex5_extra.json", "EX5", "第5章习题精讲", "ex5"),
]

# Map (paper_code, original localId/id) -> highlight badge (`ex`)
HIGHLIGHT_TAGS = {
    ("2025-2026-A", "2526a-a1"): "必考母题 · 信道译码贝叶斯",
    ("2024-2025-A", "prob-2425a-c2"): "必考母题 · 分段密度与分布函数",
    ("2023-2024-A", "prob-2324a-c4"): "必考母题 · 分布函数法求 Y=X² 密度",
    ("2025-2026-A", "2526a-c4"): "必考母题 · 三角域二维均匀分布",
    ("2024-2025-A", "prob-2425a-c4"): "必考母题 · 乘积型二维联合密度",
    ("2023-2024-B", "2023-2024-b-c4"): "必考母题 · 二维离散分布与相关系数",
    ("2025-2026-A", "2526a-a2"): "高频应用 · 均匀分布利润最优决策",
    ("2025-2026-A", "2526a-a3"): "压轴母题 · 两级中心极限定理",
    ("2022-2023-A", "c5"): "经典母题 · 圆域二维均匀分布",
    ("2022-2023-A", "c7"): "经典应用 · 抗原检测贝叶斯",
    ("2021-2022-A", "c6"): "经典母题 · 均匀分布舍入误差 CLT",
    ("2023-2024-A", "prob-2324a-c5"): "经典母题 · 抛物线域二维均匀分布",
}


def clean_stem(q_text: str) -> str:
    # Remove redundant leading score prefix like "（本题 10 分）" or "(本题10分)"
    s = re.sub(r"^[（(]本题\s*\d+\s*分[）)]\s*", "", q_text.strip())
    return s


def build_chapters():
    return [
        {
            "ch": 0,
            "code": "第1章",
            "title": "随机事件与概率",
            "summary": "样本空间与事件运算、古典概型与几何概型、条件概率与乘法公式、全概率公式、贝叶斯公式以及事件的相互独立性。",
            "focus": [
                "加法公式 $P(A\\cup B)=P(A)+P(B)-P(AB)$、减法公式 $P(A-B)=P(A)-P(AB)$ 与德摩根律",
                "条件概率 $P(B\\mid A)=\\frac{P(AB)}{P(A)}$ 与乘法公式，以及独立性 $P(AB)=P(A)P(B)$",
                "全概率公式（由因推果）与贝叶斯公式（由果溯因）——近 5 年真题几乎年年必考 10 分大题",
                "伯努利概型 $P_n(k)=\\binom{n}{k}p^k(1-p)^{n-k}$ 与“至少一次”取对立事件技巧",
            ],
            "difficult": [
                "从复杂应用背景（译码、质检、抗原检测、多阶段考试）准确构造完备事件组",
                "辨析“互不相容（互斥）”与“相互独立”：正概率事件互斥必不独立，独立必不互斥",
                "两两独立不等于相互独立，三事件相互独立需同时满足 4 个等式",
            ],
            "logic": "事件关系与运算 → 古典/几何概型 → 条件概率与独立性 → 全概率与贝叶斯大题",
        },
        {
            "ch": 1,
            "code": "第2章",
            "title": "一维随机变量及其分布",
            "summary": "离散型分布律、连续型概率密度 $f(x)$ 与分布函数 $F(x)$ 的充要性质，六大常见分布及随机变量函数 $Y=g(X)$ 的分布求法。",
            "focus": [
                "分布律规范性 $\\sum p_k=1$、概率密度规范性 $\\int_{-\\infty}^{+\\infty} f(x)\\,\\mathrm{d}x=1$ 定未知常数",
                "由密度求分布函数 $F(x)=\\int_{-\\infty}^{x} f(t)\\,\\mathrm{d}t$（分段点严格分清区间与累加！）",
                "熟记六大分布：二项 $B(n,p)$、泊松 $P(\\lambda)$、几何 $G(p)$、均匀 $U(a,b)$、指数 $E(\\lambda)$、正态 $N(\\mu,\\sigma^2)$",
                "一维函数分布 $Y=g(X)$：非单调函数（如 $Y=X^2, Y=X^2+1$）必用分布函数法先求 $F_Y(y)$ 再求导",
            ],
            "difficult": [
                "分段密度求分布函数时漏加前一段的定积分累积值",
                "求 $Y=X^2$ 密度时忘记分 $y\\le 0$ 与 $y>0$ 及开平方产生正负双支 $[-\\sqrt{y},\\sqrt{y}]$",
                "指数分布无记忆性 $P(X>s+t\\mid X>s)=P(X>t)$ 与正态标准化查表 $\\Phi(-x)=1-\\Phi(x)$",
            ],
            "logic": "分布律/密度定常数 → 分布函数 $F(x)$ → 六大常见分布 → 函数分布 $Y=g(X)$",
        },
        {
            "ch": 2,
            "code": "第3章",
            "title": "多维随机变量及其分布",
            "summary": "二维离散型联合分布律与连续型联合概率密度、边缘分布、条件分布、随机变量独立性判定及简单二维函数分布。",
            "focus": [
                "非矩形区域（三角形、抛物线、圆域）上的二维均匀分布：$f(x,y)=\\frac{1}{S_D}$",
                "求边缘密度 $f_X(x)=\\int_{-\\infty}^{+\\infty} f(x,y)\\,\\mathrm{d}y$ 与 $f_Y(y)=\\int_{-\\infty}^{+\\infty} f(x,y)\\,\\mathrm{d}x$（必先画草图定上下限！）",
                "独立性判定：连续型检验 $f(x,y)=f_X(x)f_Y(y)$（非矩形支撑域必不独立！）；离散型逐格验 $p_{ij}=p_{i\\cdot}p_{\\cdot j}$",
                "常见函数分布：$Z=X+Y$（卷积公式/正态可加性）、$M=\\max(X,Y)$ 与 $N=\\min(X,Y)$",
            ],
            "difficult": [
                "非矩形区域求边缘密度或 $P(X\\le Y)$ 时定错积分上下限与变量范围",
                "误以为 $f(x,y)$ 解析式可拆成 $g(x)h(y)$ 就独立，忽略支撑区域 $D$ 不是矩形",
                "条件密度 $f_{Y\\mid X}(y\\mid x)=\\frac{f(x,y)}{f_X(x)}$ 忘记标明条件 $f_X(x)>0$ 与 $y$ 的取值区间",
            ],
            "logic": "画区域 $D$ 定联合密度 → 积掉另一变量得边缘 → 判独立与求条件 → 算二维概率与函数分布",
        },
        {
            "ch": 3,
            "code": "第4章",
            "title": "随机变量的数字特征",
            "summary": "数学期望 $E(X)$、方差 $D(X)$、原点矩/中心矩、协方差 $\\operatorname{Cov}(X,Y)$ 与相关系数 $\\rho_{XY}$ 的性质与综合计算。",
            "focus": [
                "期望线性性 $E(aX+bY+c)=aE(X)+bE(Y)+c$（无需独立！）与函数期望 $E[g(X)]=\\int g(x)f(x)\\,\\mathrm{d}x$",
                "方差计算黄金式 $D(X)=E(X^2)-[E(X)]^2$ 及 $D(aX\\pm bY)=a^2D(X)+b^2D(Y)\\pm 2ab\\operatorname{Cov}(X,Y)$",
                "协方差 $\\operatorname{Cov}(X,Y)=E(XY)-E(X)E(Y)$ 与相关系数 $\\rho_{XY}=\\frac{\\operatorname{Cov}(X,Y)}{\\sqrt{D(X)}\\sqrt{D(Y)}}$",
                "利用数学期望建立利润/成本最优化模型（对决策变量求导令导数为 0）",
            ],
            "difficult": [
                "混淆“不相关（$\\rho_{XY}=0$）”与“相互独立”：独立必不相关，反之一般不成立（二维正态分布除外）",
                "求 $E(X^2)$ 时忘记可直接由已知分布的 $D(X)+[E(X)]^2$ 秒算，硬算积分导致算错",
                "复杂组合变量如 $D(2X-3Y+5)$ 漏掉交叉项 $-12\\operatorname{Cov}(X,Y)$ 或错误平方常数 $5$",
            ],
            "logic": "期望（均值与决策） → 方差（波动度） → 协方差与相关系数（线性相关性）",
        },
        {
            "ch": 4,
            "code": "第5章",
            "title": "大数定律及中心极限定理",
            "summary": "切比雪夫不等式、切比雪夫/伯努利/辛钦大数定律，以及列维-林德伯格与棣莫弗-拉普拉斯中心极限定理的工程与统计应用。",
            "focus": [
                "切比雪夫不等式 $P(|X-E(X)|\\ge\\varepsilon)\\le\\frac{D(X)}{\\varepsilon^2}$ 及其等价下界形式",
                "列维-林德伯格中心极限定理：i.i.d. 求和 $S_n=\\sum_{i=1}^n X_i \\approx N(n\\mu,\\; n\\sigma^2)$",
                "棣莫弗-拉普拉斯中心极限定理：$Y\\sim B(n,p) \\approx N(np,\\; np(1-p))$",
                "逆向设计题（求最少车位数/最少供电功率/最少储备量）：由 $\\Phi(z)\\ge 1-\\alpha$ 反查分位点解不等式并向上取整",
            ],
            "difficult": [
                "标准化分母误写为 $n\\sigma$ 或 $n\\sigma^2$（正确标准差是 $\\sqrt{n}\\sigma$，方差才是 $n\\sigma^2$！）",
                "两级嵌套问题（如 25-26 压轴题：先由单箱 50 个苹果重量和求单箱不合格率 $p$，再用 1000 箱二项分布正态近似）",
                "切比雪夫估计与中心极限定理近似的适用场景区分",
            ],
            "logic": "切比雪夫不等式（粗估界） → 大数定律（频率稳定于概率） → 中心极限定理（大样本正态近似）",
        },
    ]


def build_flashcards():
    raw = [
        # 1. 事件与概率公式 (10)
        (
            "事件与概率公式",
            "概率的加法公式与三事件容斥公式",
            "$P(A\\cup B)=P(A)+P(B)-P(AB)$\n$P(A\\cup B\\cup C)=P(A)+P(B)+P(C)-P(AB)-P(AC)-P(BC)+P(ABC)$",
            "减法公式：$P(A-B)=P(A\\overline{B})=P(A)-P(AB)$；当 $B\\subset A$ 时 $P(A-B)=P(A)-P(B)$",
        ),
        (
            "事件与概率公式",
            "德摩根律（对偶律）与对立事件概率",
            "$\\overline{A\\cup B}=\\overline{A}\\cap\\overline{B}$，$\\overline{A\\cap B}=\\overline{A}\\cup\\overline{B}$\n$P(\\overline{A}\\overline{B})=1-P(A\\cup B)$",
            "遇到“都不发生”或“至少发生一个”，优先用德摩根律转成 $1-P(\\cdots)$",
        ),
        (
            "事件与概率公式",
            "条件概率与乘法公式",
            "$P(B\\mid A)=\\frac{P(AB)}{P(A)}\\;(P(A)>0)$\n$P(AB)=P(A)P(B\\mid A)$\n$P(ABC)=P(A)P(B\\mid A)P(C\\mid AB)$",
            "条件概率本身满足概率的三条公理，如 $P(\\overline{B}\\mid A)=1-P(B\\mid A)$",
        ),
        (
            "事件与概率公式",
            "互斥（互不相容）vs 相互独立（超高频判断/单选陷阱）",
            "互斥：$AB=\\varnothing \\Rightarrow P(AB)=0$\n独立：$P(AB)=P(A)P(B)$",
            "当 $P(A)>0, P(B)>0$ 时：互斥必不独立，独立必不互斥！若 $P(A)=0$，则 $A$ 与任意事件既互斥又独立",
        ),
        (
            "事件与概率公式",
            "独立事件的等价推广性质",
            "若 $A,B$ 相互独立，则以下四对事件全部相互独立：\n$(A,B)$、$(A,\\overline{B})$、$(\\overline{A},B)$、$(\\overline{A},\\overline{B})$",
            "常用来秒算 $P(A\\cup B)=1-P(\\overline{A})P(\\overline{B})$",
        ),
        (
            "事件与概率公式",
            "三个事件相互独立的充要条件",
            "必须同时满足 4 个等式：\n$P(AB)=P(A)P(B)$，$P(AC)=P(A)P(C)$，$P(BC)=P(B)P(C)$，且 $P(ABC)=P(A)P(B)P(C)$",
            "仅两两独立推不出相互独立，仅 $P(ABC)=P(A)P(B)P(C)$ 也推不出两两独立",
        ),
        (
            "事件与概率公式",
            "全概率公式（由因推果）",
            "设 $A_1,A_2,\\dots,A_n$ 为样本空间的划分（两两互斥、并集为 $\\Omega$ 且 $P(A_i)>0$），则：\n$$P(B)=\\sum_{i=1}^n P(A_i)P(B\\mid A_i)$$",
            "口诀：先找完备原因组，各分支先乘后相加",
        ),
        (
            "事件与概率公式",
            "贝叶斯公式（由果溯因）",
            "$$P(A_k\\mid B)=\\frac{P(A_k)P(B\\mid A_k)}{\\sum_{i=1}^n P(A_i)P(B\\mid A_i)}$$",
            "分子恰好是全概率公式分母中的第 $k$ 项；大题务必先写事件定义与公式再代数字",
        ),
        (
            "事件与概率公式",
            "几何概型与古典概型公式",
            "古典概型：$P(A)=\\frac{k}{n}$（有限等可能）\n几何概型：$P(A)=\\frac{\\mu(A)}{\\mu(\\Omega)}$（长度/面积/体积比）",
            "放回抽样用幂次/二项分布，不放回抽样用组合数 $\\frac{\\binom{M}{k}\\binom{N-M}{n-k}}{\\binom{N}{n}}$（超几何分布）",
        ),
        (
            "事件与概率公式",
            "条件概率中的减法与乘法联用技巧",
            "$P(A\\cup B\\mid C)=P(A\\mid C)+P(B\\mid C)-P(AB\\mid C)$\n$P(B\\mid A)=\\frac{P(B)-P(\\overline{A}B)}{P(A)}$",
            "已知 $P(\\overline{A}\\cup B)$ 时常先用 $P(\\overline{A}\\cup B)=1-P(A\\overline{B})=1-P(A)+P(AB)$ 破题",
        ),
        # 2. 六大常见分布速查 (11)
        (
            "六大常见分布速查",
            "0-1 分布（两点分布）$X\\sim B(1,p)$",
            "$P(X=1)=p,\\; P(X=0)=1-p$\n$E(X)=p$，$D(X)=p(1-p)$",
            "常用作示性随机变量，用来把复杂计数变量拆成多个 0-1 变量之和",
        ),
        (
            "六大常见分布速查",
            "二项分布 $X\\sim B(n,p)$",
            "$P(X=k)=\\binom{n}{k}p^k(1-p)^{n-k}\\;(k=0,1,\\dots,n)$\n$E(X)=np$，$D(X)=np(1-p)$",
            "可加性：若 $X\\sim B(n_1,p), Y\\sim B(n_2,p)$ 独立，则 $X+Y\\sim B(n_1+n_2,p)$；注意 $E(X^2)=np(1-p)+(np)^2$",
        ),
        (
            "六大常见分布速查",
            "泊松分布 $X\\sim P(\\lambda)$（$\\lambda>0$）",
            "$P(X=k)=\\frac{\\lambda^k}{k!}e^{-\\lambda}\\;(k=0,1,2,\\dots)$\n$E(X)=\\lambda$，$D(X)=\\lambda$",
            "期望与方差同为 $\\lambda$；独立泊松之和 $X+Y\\sim P(\\lambda_1+\\lambda_2)$；相邻项比值 $\\frac{P(X=k)}{P(X=k-1)}=\\frac{\\lambda}{k}$",
        ),
        (
            "六大常见分布速查",
            "几何分布 $X\\sim G(p)$（首次成功试验次数）",
            "$P(X=k)=(1-p)^{k-1}p\\;(k=1,2,\\dots)$\n$E(X)=\\frac{1}{p}$，$D(X)=\\frac{1-p}{p^2}$",
            "离散型唯一具有无记忆性的分布：$P(X>m+n\\mid X>m)=P(X>n)=(1-p)^n$",
        ),
        (
            "六大常见分布速查",
            "均匀分布 $X\\sim U(a,b)$",
            "$f(x)=\\frac{1}{b-a}\\;(a<x<b)$，$F(x)=\\frac{x-a}{b-a}\\;(a\\le x\\le b)$\n$E(X)=\\frac{a+b}{2}$，$D(X)=\\frac{(b-a)^2}{12}$",
            "区间概率等于子区间长度占总长度之比；方差分母 12 是填空高频考点",
        ),
        (
            "六大常见分布速查",
            "指数分布 $X\\sim E(\\lambda)$（$\\lambda>0$）",
            "$f(x)=\\lambda e^{-\\lambda x}\\;(x>0)$，$F(x)=1-e^{-\\lambda x}\\;(x\\ge 0)$\n$E(X)=\\frac{1}{\\lambda}$，$D(X)=\\frac{1}{\\lambda^2}$",
            "连续型无记忆性：$P(X>s+t\\mid X>s)=P(X>t)=e^{-\\lambda t}$；注意部分题目把均值 $\\theta=1/\\lambda$ 作为参数，务必看清密度式！",
        ),
        (
            "六大常见分布速查",
            "正态分布 $X\\sim N(\\mu,\\sigma^2)$ 及标准化",
            "$f(x)=\\frac{1}{\\sqrt{2\\pi}\\sigma}e^{-\\frac{(x-\\mu)^2}{2\\sigma^2}}$\n$Z=\\frac{X-\\mu}{\\sigma}\\sim N(0,1)$，$P(a<X\\le b)=\\Phi\\left(\\frac{b-\\mu}{\\sigma}\\right)-\\Phi\\left(\\frac{a-\\mu}{\\sigma}\\right)$",
            "对称性：$\\Phi(-x)=1-\\Phi(x)$，$\\Phi(0)=0.5$；注意第二个参数是方差 $\\sigma^2$ 还是标准差 $\\sigma$",
        ),
        (
            "六大常见分布速查",
            "正态分布线性组合与独立可加性",
            "若 $X\\sim N(\\mu_1,\\sigma_1^2), Y\\sim N(\\mu_2,\\sigma_2^2)$ 相互独立，则：\n$$aX+bY+c\\sim N(a\\mu_1+b\\mu_2+c,\\; a^2\\sigma_1^2+b^2\\sigma_2^2)$$",
            "特别地，$X-Y\\sim N(\\mu_1-\\mu_2,\\; \\sigma_1^2+\\sigma_2^2)$，方差是相加不是相减！",
        ),
        (
            "六大常见分布速查",
            "标准正态分布常用 $\\Phi(x)$ 数值速记",
            "$\\Phi(0)=0.5$，$\\Phi(1)\\approx 0.8413$，$\\Phi(1.645)\\approx 0.95$\n$\\Phi(1.96)\\approx 0.975$，$\\Phi(2)\\approx 0.9772$，$\\Phi(2.58)\\approx 0.995$",
            "$3\\sigma$ 原则：$P(|X-\\mu|<\\sigma)\\approx 0.6826$，$P(|X-\\mu|<2\\sigma)\\approx 0.9544$，$P(|X-\\mu|<3\\sigma)\\approx 0.9974$",
        ),
        (
            "六大常见分布速查",
            "分布函数 $F(x)$ 与概率密度 $f(x)$ 的充要性质",
            "分布函数：(1) 单调不减；(2) $F(-\\infty)=0, F(+\\infty)=1$；(3) 右连续\n密度函数：(1) $f(x)\\ge 0$；(2) $\\int_{-\\infty}^{+\\infty} f(x)\\,\\mathrm{d}x=1$",
            "连续型随机变量单点概率为 0：$P(X=c)=0$，故区间端点开闭不影响概率值",
        ),
        (
            "六大常见分布速查",
            "一维随机变量函数 $Y=g(X)$ 求密度两套招",
            "通用分布函数法：$F_Y(y)=P(g(X)\\le y)\\xrightarrow{\\text{求导}} f_Y(y)=F_Y'(y)$\n严格单调公式法：$f_Y(y)=f_X(h(y))|h'(y)|$（$x=h(y)$ 为反函数）",
            "遇到 $Y=X^2$、$Y=|X|$ 等非单调函数，一定用分布函数法；遇到 $Y=aX+b$、$Y=e^X$ 可直接套公式法",
        ),
        # 3. 二维分布与函数 (9)
        (
            "二维分布与函数",
            "二维联合密度规范性与区域概率",
            "$f(x,y)\\ge 0$，$\\iint_{\\mathbb{R}^2} f(x,y)\\,\\mathrm{d}x\\mathrm{d}y=1$\n$P\\{(X,Y)\\in G\\}=\\iint_G f(x,y)\\,\\mathrm{d}x\\mathrm{d}y$",
            "若 $(X,Y)$ 在有界区域 $D$ 上服从均匀分布，则 $f(x,y)=\\frac{1}{S_D}$，$P((X,Y)\\in G)=\\frac{S_{G\\cap D}}{S_D}$",
        ),
        (
            "二维分布与函数",
            "二维联合分布函数 $F(x,y)$ 与矩形概率公式",
            "$F(x,y)=P(X\\le x, Y\\le y)=\\int_{-\\infty}^x\\int_{-\\infty}^y f(u,v)\\,\\mathrm{d}v\\mathrm{d}u$\n$P(x_1<X\\le x_2,\\; y_1<Y\\le y_2)=F(x_2,y_2)-F(x_1,y_2)-F(x_2,y_1)+F(x_1,y_1)$",
            "边缘分布函数：$F_X(x)=F(x,+\\infty)$，$F_Y(y)=F(+\\infty,y)$；连续点处 $f(x,y)=\\frac{\\partial^2 F}{\\partial x\\partial y}$",
        ),
        (
            "二维分布与函数",
            "边缘概率密度与边缘分布律",
            "连续型：$f_X(x)=\\int_{-\\infty}^{+\\infty} f(x,y)\\,\\mathrm{d}y$，$f_Y(y)=\\int_{-\\infty}^{+\\infty} f(x,y)\\,\\mathrm{d}x$\n离散型：$p_{i\\cdot}=\\sum_j p_{ij}$，$p_{\\cdot j}=\\sum_i p_{ij}$",
            "口诀：求谁的边缘就积掉（或加掉）另一个变量；非矩形域先画图找清上下限！",
        ),
        (
            "二维分布与函数",
            "条件概率密度与条件分布律",
            "连续型：$f_{Y\\mid X}(y\\mid x)=\\frac{f(x,y)}{f_X(x)}$（$f_X(x)>0$）\n离散型：$P(Y=y_j\\mid X=x_i)=\\frac{p_{ij}}{p_{i\\cdot}}$",
            "必须同时写出有效范围（如 $0<x<1$ 固定时 $y$ 的上下限），其余处为 0",
        ),
        (
            "二维分布与函数",
            "两个随机变量相互独立的充要条件",
            "联合分布函数：$F(x,y)=F_X(x)F_Y(y)$\n离散型：$p_{ij}=p_{i\\cdot}p_{\\cdot j}$ 对一切 $i,j$ 成立\n连续型：$f(x,y)=f_X(x)f_Y(y)$（几乎处处成立）",
            "速判技巧：若联合密度非零区域 $D$ 不是边平行于坐标轴的矩形（如三角形/圆/抛物线域），则 $X,Y$ 必不独立！",
        ),
        (
            "二维分布与函数",
            "和的分布 $Z=X+Y$（卷积公式）",
            "一般：$f_Z(z)=\\int_{-\\infty}^{+\\infty} f(x, z-x)\\,\\mathrm{d}x$\n若 $X,Y$ 独立：$f_Z(z)=\\int_{-\\infty}^{+\\infty} f_X(x)f_Y(z-x)\\,\\mathrm{d}x$",
            "积分限由 $f_X(x)>0$ 与 $f_Y(z-x)>0$ 两个不等式联立取交集确定",
        ),
        (
            "二维分布与函数",
            "最大值 $M=\\max(X,Y)$ 与最小值 $N=\\min(X,Y)$ 分布",
            "当 $X,Y$ 相互独立时：\n$F_M(z)=P(X\\le z, Y\\le z)=F_X(z)F_Y(z)$\n$F_N(z)=1-P(X>z, Y>z)=1-[1-F_X(z)][1-F_Y(z)]$",
            "串联系统寿命看 $\\min$，并联系统寿命看 $\\max$；独立指数分布的最小值仍服从指数分布 $E(\\lambda_1+\\lambda_2)$！",
        ),
        (
            "二维分布与函数",
            "二维正态分布 $(X,Y)\\sim N(\\mu_1,\\mu_2;\\sigma_1^2,\\sigma_2^2;\\rho)$ 性质",
            "(1) 边缘分布必为正态：$X\\sim N(\\mu_1,\\sigma_1^2), Y\\sim N(\\mu_2,\\sigma_2^2)$\n(2) $X,Y$ 相互独立 $\\Leftrightarrow \\rho=0$（不相关与独立等价！）\n(3) 任意非零线性组合 $aX+bY$ 仍服从正态分布",
            "高频陷阱：两个边缘都是正态分布，联合分布未必是二维正态分布！",
        ),
        (
            "二维分布与函数",
            "利用对称性秒算二维概率（$X,Y$ i.i.d.）",
            "若 $X,Y$ 独立同分布且连续，则：\n$P(X<Y)=P(X\\le Y)=P(X>Y)=\\frac{1}{2}$",
            "2022-2023 A 卷计算题真题直考：可先由对称性核验答案 $1/2$，再规范写二重积分拿满分步骤分",
        ),
        # 4. 数字特征与极限定理 (10)
        (
            "数字特征与极限定理",
            "数学期望的定义与函数期望公式",
            "离散型：$E(X)=\\sum_k x_k p_k$，$E[g(X)]=\\sum_k g(x_k)p_k$\n连续型：$E(X)=\\int_{-\\infty}^{+\\infty} xf(x)\\,\\mathrm{d}x$，$E[g(X)]=\\int_{-\\infty}^{+\\infty} g(x)f(x)\\,\\mathrm{d}x$",
            "二维函数期望：$E[g(X,Y)]=\\iint g(x,y)f(x,y)\\,\\mathrm{d}x\\mathrm{d}y$，求 $E(XY)$ 不必先求 $XY$ 的分布！",
        ),
        (
            "数字特征与极限定理",
            "数学期望的四大核心性质",
            "(1) $E(C)=C$\n(2) $E(aX+b)=aE(X)+b$\n(3) $E(X\\pm Y)=E(X)\\pm E(Y)$（永远成立，不要求独立！）\n(4) 若 $X,Y$ 独立（或不相关），则 $E(XY)=E(X)E(Y)$",
            "高频妙用：把复杂随机变量拆成简单随机变量之和直接用线性性求期望",
        ),
        (
            "数字特征与极限定理",
            "方差计算式与线性变换性质",
            "$D(X)=E[(X-E(X))^2]=E(X^2)-[E(X)]^2$\n$D(C)=0$，$D(aX+b)=a^2D(X)$",
            "反用公式极高频：$E(X^2)=D(X)+[E(X)]^2$",
        ),
        (
            "数字特征与极限定理",
            "和差的方差公式（含协方差项）",
            "$D(X\\pm Y)=D(X)+D(Y)\\pm 2\\operatorname{Cov}(X,Y)$\n$D(aX+bY+c)=a^2D(X)+b^2D(Y)+2ab\\operatorname{Cov}(X,Y)$",
            "仅当 $X,Y$ 不相关（如相互独立）时交叉项才为 0，此时 $D(X-Y)=D(X)+D(Y)$ 仍是加号！",
        ),
        (
            "数字特征与极限定理",
            "协方差定义、计算式与双线性性质",
            "$\\operatorname{Cov}(X,Y)=E[(X-E(X))(Y-E(Y))]=E(XY)-E(X)E(Y)$\n$\\operatorname{Cov}(aX+b,\\; cY+d)=ac\\operatorname{Cov}(X,Y)$\n$\\operatorname{Cov}(X+Y,Z)=\\operatorname{Cov}(X,Z)+\\operatorname{Cov}(Y,Z)$",
            "特别地，$\\operatorname{Cov}(X,X)=D(X)$，$\\operatorname{Cov}(X,C)=0$",
        ),
        (
            "数字特征与极限定理",
            "相关系数 $\\rho_{XY}$ 的定义与性质",
            "$\\rho_{XY}=\\frac{\\operatorname{Cov}(X,Y)}{\\sqrt{D(X)}\\sqrt{D(Y)}}$\n性质：$|\\rho_{XY}|\\le 1$；$|\\rho_{XY}|=1 \\Leftrightarrow$ 存在 $a\\ne 0,b$ 使 $P(Y=aX+b)=1$",
            "当 $Y=aX+b$ 时：若 $a>0$ 则 $\\rho_{XY}=1$，若 $a<0$ 则 $\\rho_{XY}=-1$",
        ),
        (
            "数字特征与极限定理",
            "“不相关”的 5 条等价条件与独立性关系",
            "$\\rho_{XY}=0 \\Leftrightarrow \\operatorname{Cov}(X,Y)=0 \\Leftrightarrow E(XY)=E(X)E(Y) \\Leftrightarrow D(X\\pm Y)=D(X)+D(Y)$",
            "相互独立 $\\Rightarrow$ 不相关，但反之一般不成立（如圆域均匀分布或 $Y=X^2$ 对称情形）；二维正态下二者等价！",
        ),
        (
            "数字特征与极限定理",
            "切比雪夫不等式（两种等价写法）",
            "对任意 $\\varepsilon>0$：\n$$P(|X-E(X)|\\ge\\varepsilon)\\le\\frac{D(X)}{\\varepsilon^2}$$\n$$P(|X-E(X)|<\\varepsilon)\\ge 1-\\frac{D(X)}{\\varepsilon^2}$$",
            "只需知道期望和方差就能估算概率上下界，不要求知道具体分布",
        ),
        (
            "数字特征与极限定理",
            "大数定律三大经典形式",
            "切比雪夫大数定律（方差有界） / 辛钦大数定律（i.i.d. 期望存在）：$\\frac{1}{n}\\sum_{i=1}^n X_i \\xrightarrow{P} \\mu$\n伯努利大数定律：频率 $\\frac{n_A}{n}\\xrightarrow{P} p$",
            "大数定律刻画“样本均值依概率收敛到理论期望”，是频率近似概率的理论依据",
        ),
        (
            "数字特征与极限定理",
            "中心极限定理（独立同分布 & 二项分布正态近似）",
            "列维-林德伯格：$\\frac{\\sum_{i=1}^n X_i - n\\mu}{\\sqrt{n}\\sigma}\\xrightarrow{d} N(0,1)$\n棣莫弗-拉普拉斯（$Y\\sim B(n,p)$）：$\\frac{Y-np}{\\sqrt{np(1-p)}}\\xrightarrow{d} N(0,1)$",
            "记住分母是 $\\sqrt{n}\\sigma$！大题四步：设 $X_i$ 算 $\\mu,\\sigma^2$ → 求和均值 $n\\mu$ 与方差 $n\\sigma^2$ → 标准化写 $\\Phi$ → 查表计算",
        ),
    ]
    return [
        {"id": f"fc{i}", "cat": cat, "ask": ask, "back": back, "tip": tip}
        for i, (cat, ask, back, tip) in enumerate(raw, 1)
    ]


def build_examples(id_lookup: dict[tuple[str, str], str]):
    return [
        {
            "id": "prob-ex1",
            "kind": "必考大题模板 · 第1章",
            "score": "10 分",
            "source": "2025-2026 A卷 应用题1（近5年几乎年年必考）",
            "linkId": id_lookup[("2025-2026-A", "2526a-a1")],
            "title": "全概率公式 + 贝叶斯公式联考（信道译码 / 质检 / 医学检测）",
            "teacherKeys": "规范设完备事件组 · 明确先验概率与条件概率 · 全概率先乘后加 · 贝叶斯分子即对应分支",
            "subQ": "三字母信道输入输出存在独立误码率，输入序列 AAA/BBB/CCC 之一，求已知输出为 ABC 时原输入为 AAA 的后验概率。",
            "fullAns": "第一步：设 $A_1,A_2,A_3$ 分别表示输入 AAA、BBB、CCC，$B$ 表示输出 ABC，写出 $P(A_i)$ 与各 $P(B\\mid A_i)$（独立三字符相乘）。\n第二步：由全概率公式求 $P(B)=\\sum_{i=1}^3 P(A_i)P(B\\mid A_i)$。\n第三步：由贝叶斯公式求 $P(A_1\\mid B)=\\frac{P(A_1)P(B\\mid A_1)}{P(B)}$。",
            "tips": "近 5 年真题（21-22 验箱、22-23 抗原、23-24 A 笔试口试、23-24 B 机床、24-25 卫星信号、25-26 信道译码）全部考了这套模板！先写公式再代数字稳拿步骤分。",
        },
        {
            "id": "prob-ex2",
            "kind": "必考大题模板 · 第2章",
            "score": "10–12 分",
            "source": "2024-2025 A卷 计算题2",
            "linkId": id_lookup[("2024-2025-A", "prob-2425a-c2")],
            "title": "分段概率密度：定常数 → 求分布函数 → 求区间概率与期望",
            "teacherKeys": "规范性积分=1定参数 · 分段积分求 F(x) 务必累加前段面积 · 区间概率直接用 F(b)-F(a)",
            "subQ": "已知分段连续密度 $f(x)$ 在 $[0,3)$ 为 $kx$、在 $[3,4]$ 为 $2-\\frac{x}{2}$，求常数 $k$、分布函数 $F(x)$ 及区间概率。",
            "fullAns": "第一步：分段积分 $\\int_0^3 kx\\,\\mathrm{d}x+\\int_3^4 (2-\\frac{x}{2})\\,\\mathrm{d}x=1$ 解得 $k$。\n第二步：分 $x<0$、$0\\le x<3$、$3\\le x\\le 4$、$x>4$ 四段求 $F(x)=\\int_{-\\infty}^x f(t)\\,\\mathrm{d}t$，注意第三段必须加上 $\\int_0^3 kt\\,\\mathrm{d}t$！\n第三步：在边界 $x=0,3,4$ 处验算 $F(x)$ 连续且 $F(4)=1$。",
            "tips": "最常见的扣分点是第二段/第三段求 $F(x)$ 忘记加前一段定积分，考场务必把分段端点代进去检验左右极限是否相等！",
        },
        {
            "id": "prob-ex3",
            "kind": "高频大题模板 · 第2章",
            "score": "10–12 分",
            "source": "2023-2024 A卷 计算题4（24-25、25-26 连续三年考查）",
            "linkId": id_lookup[("2023-2024-A", "prob-2324a-c4")],
            "title": "随机变量函数 $Y=g(X)$ 的概率密度（分布函数法）",
            "teacherKeys": "先定 Y 的取值范围 · 非单调函数必用分布函数法 · 开平方保留正负两支 · 复合求导别漏内层导数",
            "subQ": "已知 $f_X(x)=Ce^{-|x|}$，定常数 $C$ 并求 $Y=X^2$ 的概率密度 $f_Y(y)$。",
            "fullAns": "第一步：由 $\\int_{-\\infty}^{+\\infty} Ce^{-|x|}\\,\\mathrm{d}x=2C=1$ 得 $C=\\frac{1}{2}$。\n第二步：当 $y\\le 0$ 时 $F_Y(y)=0$；当 $y>0$ 时 $F_Y(y)=P(X^2\\le y)=P(-\\sqrt{y}\\le X\\le\\sqrt{y})=F_X(\\sqrt{y})-F_X(-\\sqrt{y})$。\n第三步：两边对 $y$ 求导得 $f_Y(y)=\\frac{1}{2\\sqrt{y}}[f_X(\\sqrt{y})+f_X(-\\sqrt{y})]=\\frac{1}{2\\sqrt{y}}e^{-\\sqrt{y}}\\;(y>0)$。",
            "tips": "求 $Y=X^2$、$Y=X^2+1$ 这类偶函数变换时，千万不要漏掉负半轴 $-\\sqrt{y}$ 那一支！",
        },
        {
            "id": "prob-ex4",
            "kind": "压轴必考模板 · 第3章",
            "score": "10–12 分",
            "source": "2025-2026 A卷 计算题4（22-23、23-24 A/B、25-26 必考）",
            "linkId": id_lookup[("2025-2026-A", "2526a-c4")],
            "title": "非矩形区域二维均匀分布：联合密度、边缘密度与独立性判定",
            "teacherKeys": "先画区域草图求面积 S_D · 沿竖线/横线穿区确定积分上下限 · 非矩形域必不独立",
            "subQ": "设 $(X,Y)$ 在三角区域 $D=\\{(x,y)\\mid |y|<x,\\; 0<x<2\\}$ 上服从均匀分布，求联合密度、边缘密度 $f_X(x),f_Y(y)$ 并判断独立性。",
            "fullAns": "第一步：画出 $|y|<x, 0<x<2$ 构成的三角形，面积 $S_D=4$，故区域内 $f(x,y)=\\frac{1}{4}$。\n第二步：固定 $x\\in(0,2)$，$y$ 从 $-x$ 到 $x$，得 $f_X(x)=\\frac{x}{2}$；固定 $y\\in(-2,2)$，$x$ 从 $|y|$ 到 $2$，得 $f_Y(y)=\\frac{2-|y|}{4}$。\n第三步：验证 $f_X(x)f_Y(y)\\ne f(x,y)$，结论不相互独立。",
            "tips": "遇到非矩形区域（三角形、抛物线、圆域），第一秒在草稿纸画出 $xOy$ 区域图，画一条竖线（求 $f_X$）和一条横线（求 $f_Y$），上下限绝不会写错！",
        },
        {
            "id": "prob-ex5",
            "kind": "高频大题模板 · 第3章",
            "score": "10–12 分",
            "source": "2024-2025 A卷 计算题4（21-22 A卷同类）",
            "linkId": id_lookup[("2024-2025-A", "prob-2425a-c4")],
            "title": "乘积型二维联合密度：定常数、边缘密度、独立性与条件概率",
            "teacherKeys": "二重积分拆成两个一重积分乘积 · 分别积掉 y 和 x 得边缘 · 检验矩形域且解析式可分离",
            "subQ": "设联合密度 $f(x,y)=kxe^{-y}\\;(0\\le x\\le 2,\\; y>0)$，求常数 $k$、边缘密度、独立性及区域概率。",
            "fullAns": "第一步：$\\int_0^2 kx\\,\\mathrm{d}x\\int_0^{+\\infty} e^{-y}\\,\\mathrm{d}y = 2k\\cdot 1=1 \\Rightarrow k=\\frac{1}{2}$。\n第二步：分别积分得 $f_X(x)=\\frac{x}{2}\\;(0\\le x\\le 2)$ 与 $f_Y(y)=e^{-y}\\;(y>0)$。\n第三步：在全平面满足 $f(x,y)=f_X(x)f_Y(y)$，故 $X$ 与 $Y$ 相互独立。",
            "tips": "矩形区域 + 变量可分离解析式 $\\Rightarrow$ 必然相互独立，算期望和二维概率时可直接拆分，大幅减少计算量。",
        },
        {
            "id": "prob-ex6",
            "kind": "高频大题模板 · 第3–4章",
            "score": "12 分",
            "source": "2023-2024 B卷 计算题4",
            "linkId": id_lookup[("2023-2024-B", "2023-2024-b-c4")],
            "title": "二维离散联合分布律 + 边缘分布 + 协方差与相关系数",
            "teacherKeys": "列出全部样本点一一填表 · 校验所有格子概率之和为1 · 分别算 E(X),E(Y),E(XY) → Cov → ρ",
            "subQ": "连掷硬币三次，$X$ 为正面次数，$Y=|\\text{正面数}-\\text{反面数}|$，求 $(X,Y)$ 联合分布律、边缘分布律及相关系数 $\\rho_{XY}$。",
            "fullAns": "第一步：枚举 $2^3=8$ 个等可能样本点，确定 $(X,Y)$ 全部可能取值对与对应概率，列出联合分布律表并求和得边缘分布。\n第二步：算出 $E(X), E(Y), D(X), D(Y)$ 及 $E(XY)=\\sum x_i y_j p_{ij}$。\n第三步：代入 $\\operatorname{Cov}(X,Y)=E(XY)-E(X)E(Y)$ 及 $\\rho_{XY}=\\frac{\\operatorname{Cov}(X,Y)}{\\sqrt{D(X)}\\sqrt{D(Y)}}$。",
            "tips": "二维离散题极易算漏某个样本点！务必检查联合表所有格子概率总和是否恰好等于 1。",
        },
        {
            "id": "prob-ex7",
            "kind": "综合应用模板 · 第4章",
            "score": "10 分",
            "source": "2025-2026 A卷 应用题2",
            "linkId": id_lookup[("2025-2026-A", "2526a-a2")],
            "title": "期望最优化决策模型（报童问题 / 最优采购量）",
            "teacherKeys": "按需求 X<a 与 X≥a 写出分段利润函数 Y=g(X) · 分段积分算 E(Y) · 对决策变量 a 求导令为 0",
            "subQ": "原料需求 $X\\sim U(300,500)$，售出一吨赚 1.5 千元、积压一吨亏 0.5 千元，问采购量 $a$ 为多少时平均利润最大。",
            "fullAns": "第一步：写出分段利润 $Y=1.5X-0.5(a-X)=2X-0.5a\\;(X<a)$ 与 $Y=1.5a\\;(X\\ge a)$。\n第二步：由函数期望公式分段积分算出 $E(Y)=\\frac{-a^2+900a-90000}{200}$。\n第三步：令 $\\frac{\\mathrm{d}E(Y)}{\\mathrm{d}a}=0$ 解得最优采购量 $a=450$ 吨。",
            "tips": "报童模型通用结论检验：$F(a^*)=\\frac{p}{p+h}=\\frac{1.5}{1.5+0.5}=0.75$，对 $U(300,500)$ 即 $300+0.75\\times 200=450$，考场 3 秒验算答案！",
        },
        {
            "id": "prob-ex8",
            "kind": "压轴必考模板 · 第5章",
            "score": "8–10 分",
            "source": "2025-2026 A卷 应用题3（近5年每年必考收官大题）",
            "linkId": id_lookup[("2025-2026-A", "2526a-a3")],
            "title": "中心极限定理正态近似应用（单级 / 两级嵌套质量控制）",
            "teacherKeys": "独立同分布求和近似 N(nμ, nσ²) · 二项分布近似 N(np, np(1-p)) · 分母一定是 √n·σ",
            "subQ": "苹果单果重独立同分布（均值 200g、标准差 15g），每箱 50 个，先求单箱重低于 9788g 的不合格概率，再求 1000 箱中不合格超 30 箱的概率。",
            "fullAns": "第一步：单箱总重 $S_{50}\\approx N(10000,\\; 50\\times 15^2)$，标准化求单箱不合格率 $p\\approx\\Phi(-2)=0.0228$。\n第二步：1000 箱不合格数 $Y\\sim B(1000, 0.0228)$，$E(Y)=22.8, D(Y)\\approx 22.28$。\n第三步：再用中心极限定理标准化求 $P(Y>30)\\approx 1-\\Phi(1.53)=0.0630$。",
            "tips": "分清每题是“连续和”还是“成功次数（二项）”：无论哪种，最终标准化都是 $\\frac{\\text{临界值}-\\text{期望}}{\\sqrt{\\text{方差}}}$，千万别忘了给方差开根号！",
        },
    ]


def main():
    questions = []
    id_lookup: dict[tuple[str, str], str] = {}
    type_seq: Counter[str] = Counter()
    paper_counts: Counter[str] = Counter()

    for fname, paper_code, paper_label, slug in PAPERS:
        src_path = DEFAULT_SRC_DIR / fname
        if not src_path.exists():
            raise FileNotFoundError(f"Missing extracted file: {src_path}")
        raw = json.loads(src_path.read_text(encoding="utf-8"))
        for idx, item in enumerate(raw["questions"], 1):
            t = item["t"]
            type_seq[t] += 1
            paper_counts[paper_code] += 1
            local_key = item.get("localId") or item.get("id") or f"q{idx}"
            qid = f"prob-{slug}-{idx}"
            id_lookup[(paper_code, local_key)] = qid

            ch = int(item["ch"])
            q_obj = {
                "id": qid,
                "ch": ch,
                "chCode": CHAPTER_CODES[ch],
                "paper": paper_code,
                "paperLabel": paper_label,
                "origType": item.get("origType") or t,
                "t": t,
                "n": type_seq[t],
                "w": item.get("score", 3 if t in ("单选题", "填空题") else (2 if t == "判断题" else 10)),
                "q": clean_stem(item["q"]),
                "o": item.get("o") or [],
                "a": item.get("a") or [],
                "ans": item["ans"].strip(),
                "key": (item.get("key") or "").strip(),
            }
            if item.get("aliases"):
                q_obj["aliases"] = item["aliases"]
            if (paper_code, local_key) in HIGHLIGHT_TAGS:
                q_obj["ex"] = HIGHLIGHT_TAGS[(paper_code, local_key)]
            if item.get("walk"):
                q_obj["walk"] = item["walk"]

            questions.append(q_obj)

    types_order = ["单选题", "填空题", "判断题", "计算与解答题"]
    t_counts = Counter(q["t"] for q in questions)
    chapters = build_chapters()
    cards = build_flashcards()
    examples = build_examples(id_lookup)

    # Preserve existing wiki fields if file already exists
    existing_wiki = {}
    if OUT_PATH.exists():
        try:
            existing_wiki = json.loads(OUT_PATH.read_text(encoding="utf-8")).get("wiki") or {}
        except Exception:
            existing_wiki = {}

    wiki = {
        "teacher": existing_wiki.get("teacher", ""),
        "major": existing_wiki.get("major", ""),
        "studyDuration": existing_wiki.get("studyDuration", ""),
        "difficulty": existing_wiki.get("difficulty", ""),
        "examFormat": "闭卷笔试 120 分钟、满分 100 分（常规结构：单选题 5–6 题 + 填空题 5–6 题共 30–36 分，计算与应用解答题 6–7 题共 64–70 分；部分考核含判断题）。",
        "scopeSummary": "全 5 章核心考点，完整收录 2021–2026 六套往年期末真题原卷（含官方参考答案及分步评分标准）与第 5 章习题精讲共 114 题，附 40 张高频公式速记卡与 8 大必考母题模板。",
        "tips": existing_wiki.get("tips", []),
        "contributors": existing_wiki.get("contributors", []),
        "updatedAt": "2026-12-26",
    }

    exam_templates = [
        {
            "id": "prob-std-100",
            "badge": "1:1 仿真标准卷",
            "title": "概率论期末 100 分闭卷标准模考",
            "desc": "贴合近年最新试卷结构：5 道单选（15 分）+ 5 道填空（15 分）+ 7 道计算与解答大题（70 分），限时 120 分钟随机组卷。",
            "cardMin": 120,
            "rules": [
                {"type": "单选题", "count": 5, "weight": 3},
                {"type": "填空题", "count": 5, "weight": 3},
                {"type": "计算与解答题", "count": 7, "weight": 10},
            ],
        },
        {
            "id": "prob-paper-2526a",
            "badge": "最新真题原卷",
            "title": "2025-2026 学年第 1 学期期末 A 卷（原卷 100 分）",
            "desc": f"共 {paper_counts['2025-2026-A']} 题（5 单选 + 5 填空 + 4 计算 + 3 应用），按原卷题序与分值 1:1 还原，限时 120 分钟。",
            "cardMin": 120,
            "rules": [{"paper": "2025-2026-A", "keepOrder": True}],
        },
        {
            "id": "prob-paper-2425a",
            "badge": "历年真题原卷",
            "title": "2024-2025 学年第 1 学期期末 A 卷（原卷 100 分）",
            "desc": f"共 {paper_counts['2024-2025-A']} 题（5 单选 + 5 填空 + 5 计算 + 2 解答），按原卷题序与分值 1:1 还原，限时 120 分钟。",
            "cardMin": 120,
            "rules": [{"paper": "2024-2025-A", "keepOrder": True}],
        },
        {
            "id": "prob-paper-2324a",
            "badge": "历年真题原卷",
            "title": "2023-2024 学年第 1 学期期末 A 卷（原卷 100 分）",
            "desc": f"共 {paper_counts['2023-2024-A']} 题（6 单选 + 6 填空 + 5 计算 + 1 解答），按原卷题序与分值 1:1 还原，限时 120 分钟。",
            "cardMin": 120,
            "rules": [{"paper": "2023-2024-A", "keepOrder": True}],
        },
        {
            "id": "prob-paper-2324b",
            "badge": "历年真题原卷",
            "title": "2023-2024 学年第 1 学期期末 B 卷（原卷 100 分）",
            "desc": f"共 {paper_counts['2023-2024-B']} 题（6 单选 + 6 填空 + 5 计算 + 1 解答），按原卷题序与分值 1:1 还原，限时 120 分钟。",
            "cardMin": 120,
            "rules": [{"paper": "2023-2024-B", "keepOrder": True}],
        },
        {
            "id": "prob-paper-2223a",
            "badge": "历年真题原卷",
            "title": "2022-2023 学年第 1 学期期末考核 A 卷（原卷 100 分）",
            "desc": f"共 {paper_counts['2022-2023-A']} 题（5 单选 + 5 填空 + 5 判断 + 7 计算与材料分析），限时 120 分钟。",
            "cardMin": 120,
            "rules": [{"paper": "2022-2023-A", "keepOrder": True}],
        },
        {
            "id": "prob-paper-2122a",
            "badge": "历年真题原卷",
            "title": "2021-2022 学年第 1 学期期末 A 卷（原卷 100 分）",
            "desc": f"共 {paper_counts['2021-2022-A']} 题（6 填空 + 7 单选 + 6 解答），按原卷题序与分值 1:1 还原，限时 120 分钟。",
            "cardMin": 120,
            "rules": [{"paper": "2021-2022-A", "keepOrder": True}],
        },
    ]

    output = {
        "id": "probability",
        "version": 1,
        "meta": {
            "title": "概率论",
            "subtitle": f"2021–2026 六套期末真题 + 习题精讲全 {len(questions)} 题 · 原生 KaTeX 公式与 40 张速记卡",
            "heroTitle": "概率论 · 期末真题与公式自习室",
            "examNotice": (
                f"<b>2021–2026 完整真题库已上线（共 {len(questions)} 题）：</b>"
                "已完整收录 2021–2022 A、2022–2023 A、2023–2024 A/B、2024–2025 A、2025–2026 A 六套历年期末真题原卷及官方参考答案，外加第 5 章习题精讲。"
                "支持按年份/题型/章节筛选、填空等价答案自动判分、公式闪卡记忆与 6 套历年原卷 120 分钟 1:1 仿真模考！"
            ),
            "examStrategyHtml": (
                "<b>近 5 年真题命题密码（稳拿 85+ 必看）：</b><br>"
                "1. <b>客观题（30–36 分）</b>：高频考查事件运算与独立性辨析、六大常见分布参数与 $E(X)/D(X)/E(X^2)$ 快算、正态标准化与协方差性质——先刷完 40 张公式闪卡再刷 72 道客观真题！<br>"
                "2. <b>第 1 章全概率 + 贝叶斯（必考 10 分）</b>：近 5 年 6 套卷全考！先规范设完备事件组，再套全概率求分母、贝叶斯求条件概率。<br>"
                "3. <b>第 2 章一维密度与函数分布（必考 20–22 分）</b>：分段密度定常数 + 求分布函数 $F(x)$，加一道 $Y=X^2/e^X$ 分布函数法求密度。<br>"
                "4. <b>第 3–4 章二维分布与数字特征（必考 20–24 分）</b>：非矩形域（三角/抛物线/圆域）均匀分布画图求边缘密度与独立性，或二维离散表算 $\\rho_{XY}$。<br>"
                "5. <b>第 5 章中心极限定理压轴（必考 8–10 分）</b>：认准 $\\frac{\\sum X_i - n\\mu}{\\sqrt{n}\\sigma}\\approx N(0,1)$ 与二项近似 $\\frac{Y-np}{\\sqrt{np(1-p)}}$，分母别忘开根号！"
            ),
            "examSummaryLine": f"共收录 {len(questions)} 道真题与精讲 · 支持 6 套 2021–2026 历年原卷 1:1 仿真模考与随机组卷",
            "types": types_order,
            "typeMeta": {
                "单选题": {
                    "exam": f"共 {t_counts['单选题']} 题 · 期末常规 5–6 题（每题 3 分）",
                    "desc": "高频考查事件关系与独立性、分布函数/密度充要条件、正态/泊松/二项数字特征与中心极限定理概念",
                },
                "填空题": {
                    "exam": f"共 {t_counts['填空题']} 题 · 期末常规 5–6 题（支持分数/小数等价自动判分）",
                    "desc": "重点考查条件概率快算、未知参数求解、$E(X^2)=D(X)+[E(X)]^2$、协方差与二维边缘/独立计算",
                },
                "判断题": {
                    "exam": f"共 {t_counts['判断题']} 题 · 源自 2022–2023 A 卷概念辨析",
                    "desc": "精准排雷：必然事件与概率为 1、互斥与独立、不相关与独立、二维正态边缘分布等易错点",
                },
                "计算与解答题": {
                    "exam": f"共 {t_counts['计算与解答题']} 题 · 期末核心 64–70 分（含官方分步评分标准）",
                    "desc": "全覆盖全概率/贝叶斯、分段密度与函数分布、非矩形二维均匀分布、期望决策与中心极限定理压轴题",
                },
            },
            "examOverview": [
                {"type": "单选题", "countText": f"{t_counts['单选题']} 题", "exam": "常规 5–6 题 × 3 分"},
                {"type": "填空题", "countText": f"{t_counts['填空题']} 题", "exam": "常规 5–6 题 × 3 分"},
                {"type": "判断题", "countText": f"{t_counts['判断题']} 题", "exam": "22–23 真题概念排雷"},
                {"type": "计算与解答题", "countText": f"{t_counts['计算与解答题']} 题", "exam": "核心 64–70 分压轴"},
            ],
            "sourceFilters": [
                {"id": "all", "label": f"全部真题与精讲 ({len(questions)}题)"},
                {"id": "paper:2025-2026-A", "label": f"2025-2026 A卷 ({paper_counts['2025-2026-A']}题)"},
                {"id": "paper:2024-2025-A", "label": f"2024-2025 A卷 ({paper_counts['2024-2025-A']}题)"},
                {"id": "paper:2023-2024-A", "label": f"2023-2024 A卷 ({paper_counts['2023-2024-A']}题)"},
                {"id": "paper:2023-2024-B", "label": f"2023-2024 B卷 ({paper_counts['2023-2024-B']}题)"},
                {"id": "paper:2022-2023-A", "label": f"2022-2023 A卷 ({paper_counts['2022-2023-A']}题)"},
                {"id": "paper:2021-2022-A", "label": f"2021-2022 A卷 ({paper_counts['2021-2022-A']}题)"},
                {"id": "paper:EX5", "label": f"第5章习题精讲 ({paper_counts['EX5']}题)"},
                {"id": "example", "label": "仅高频母题"},
                {"id": "wrong", "label": "仅待巩固错题"},
            ],
            "examTemplates": exam_templates,
            "cardCategories": [
                "事件与概率公式",
                "六大常见分布速查",
                "二维分布与函数",
                "数字特征与极限定理",
            ],
            "tabLabels": {
                "types": "真题题库",
                "examples": "高频母题",
                "subjective": "大题拆解",
                "cards": "公式闪卡",
                "chapters": "章节要点",
            },
        },
        "chapters": chapters,
        "questions": questions,
        "examples": examples,
        "cards": cards,
        "wiki": wiki,
    }

    OUT_PATH.write_text(json.dumps(output, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {OUT_PATH}")
    print(f"Total questions: {len(questions)}, chapters: {len(chapters)}, examples: {len(examples)}, cards: {len(cards)}")
    print(f"By type: {dict(t_counts)}")
    print(f"By chapter: {dict(Counter(q['chCode'] for q in questions))}")


if __name__ == "__main__":
    main()
