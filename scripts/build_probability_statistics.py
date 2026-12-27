#!/usr/bin/env python3
"""
Build script for `public/data/subjects/probability-statistics.json`
Subject: 概率论与数理统计（48学时） — 人工智能与低空技术学院 · 光电信息科学与工程（大二上）

Sources integrated:
  1. 2022-2023-1 概率论与数理统计（48学时）A卷 + 官方答案 (18 Qs, 100 pts)
  2. 2018-2019 概率论与数理统计 A卷 + 官方答案 (19 Qs, 100 pts, with verified errata notes)
  3. 课后习题解答全量录入：习题6 (7 Qs)、习题7 (13 Qs, 14-18 out of scope)、习题8 (8 Qs, 9-11 out of scope)
  4. 第6–8章课件要点（6.1-6.3 & 复习、7.1-7.3、8.1 & 8.2-1）
  5. 复用现有 `probability.json` 中 2021–2026 六套真题的第 1–4 章高频概率真题 (104 Qs) 与核心公式卡
"""

import json
import os
import re
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROB_PATH = os.path.join(ROOT, "public", "data", "subjects", "probability.json")
OUT_PATH = os.path.join(ROOT, "public", "data", "subjects", "probability-statistics.json")


def load_base_prob():
    with open(PROB_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def build_chapters(base_prob):
    # Reuse Ch 1-4 (indices 0..3) and tailor wording slightly for 48h Prob & Stat
    ch1_4 = [dict(c) for c in base_prob["chapters"][:4]]

    ch6 = {
        "ch": 4,
        "code": "第6章",
        "title": "样本与抽样分布",
        "summary": "数理统计的基石：理解总体与简单随机样本（独立同分布），熟练掌握统计量定义、三大抽样分布（$\\chi^2, t, F$）的构造与分位数性质，以及单/双正态总体样本均值 $\\bar{X}$ 与样本方差 $S^2$ 的核心抽样定理。",
        "focus": [
            "简单随机样本 $X_1,\\dots,X_n$ 的两大特征：代表性（与总体同分布）与独立性（相互独立）；统计量必须不含任何未知参数。",
            "常见统计量：样本均值 $\\bar{X}=\\frac{1}{n}\\sum X_i$，样本方差 $S^2=\\frac{1}{n-1}\\sum(X_i-\\bar{X})^2=\\frac{1}{n-1}(\\sum X_i^2-n\\bar{X}^2)$，样本 $k$ 阶原点矩 $A_k$ 与中心矩 $B_k$；对任意总体均有 $E(\\bar{X})=\\mu,\\;D(\\bar{X})=\\frac{\\sigma^2}{n},\\;E(S^2)=\\sigma^2$。",
            "$\\chi^2$ 分布：若 $X_1,\\dots,X_n\\stackrel{\\text{i.i.d.}}{\\sim}N(0,1)$，则 $\\sum_{i=1}^n X_i^2\\sim\\chi^2(n)$，具有可加性，且 $E(\\chi^2(n))=n,\\;D(\\chi^2(n))=2n$。",
            "$t$ 分布：$X\\sim N(0,1),\\;Y\\sim\\chi^2(n)$ 独立，则 $T=\\frac{X}{\\sqrt{Y/n}}\\sim t(n)$；密度偶对称（$n\\ge 2$ 时 $E(T)=0$），$n>45$ 时近似 $N(0,1)$，且 $T^2\\sim F(1,n)$。",
            "$F$ 分布：$X\\sim\\chi^2(n_1),\\;Y\\sim\\chi^2(n_2)$ 独立，则 $F=\\frac{X/n_1}{Y/n_2}\\sim F(n_1,n_2)$；核心倒数性质：$1/F\\sim F(n_2,n_1)$ 且 $F_{1-\\alpha}(n_1,n_2)=\\frac{1}{F_\\alpha(n_2,n_1)}$。",
            "单正态总体 $N(\\mu,\\sigma^2)$ 四大抽样定理：① $\\frac{\\bar{X}-\\mu}{\\sigma/\\sqrt{n}}\\sim N(0,1)$；② $\\bar{X}$ 与 $S^2$ 相互独立；③ $\\frac{(n-1)S^2}{\\sigma^2}\\sim\\chi^2(n-1)$，且 $\\frac{\\sum(X_i-\\mu)^2}{\\sigma^2}\\sim\\chi^2(n)$；④ $\\frac{\\bar{X}-\\mu}{S/\\sqrt{n}}\\sim t(n-1)$。"
        ],
        "difficult": [
            "区分 $\\sum_{i=1}^n\\frac{(X_i-\\mu)^2}{\\sigma^2}\\sim\\chi^2(n)$（自由度 $n$）与 $\\frac{(n-1)S^2}{\\sigma^2}\\sim\\chi^2(n-1)$（用 $\\bar{X}$ 替代 $\\mu$ 损失 1 个自由度）。",
            "构造 $t$ 分布时注意分子分母必须相互独立，且分母根号内要除以对应 $\\chi^2$ 的自由度；如 $\\frac{X_1-X_2}{|X_3+X_4-2|}$ 需同除以 $\\sqrt{2}\\sigma$ 化为标准正态与 $\\sqrt{\\chi^2(1)/1}$ 之比得 $t(1)$。",
            "区分样本方差 $S^2$（分母 $n-1$，无偏）与样本二阶中心矩 $B_2=S_n^2$（分母 $n$，有偏）；计算 $E(S^2)$ 只需直接求总体方差 $D(X)$。"
        ],
        "linkIds": ["ps-2223-5", "ps-2223-10", "ps-2223-15", "ps-1819-5", "ps-1819-10", "ps-ex6-4", "ps-ex6-6", "ps-ex6-7"]
    }

    ch7 = {
        "ch": 5,
        "code": "第7章",
        "title": "参数估计",
        "summary": "48 学时期末大题必考章节！系统掌握点估计（数字特征法、矩估计法、极大似然估计法 MLE）、估计量优良性（无偏性与有效性比较）以及单个正态总体均值 $\\mu$ 与方差 $\\sigma^2$ 的四种区间估计及样本量反求。",
        "focus": [
            "矩估计法（Moment Estimation）：令总体 $k$ 阶原点矩 $E(X^k)$（或中心矩）等于样本矩 $A_k=\\frac{1}{n}\\sum X_i^k$，反解出未知参数（如 $U(1,\\theta)\\Rightarrow\\hat{\\theta}=2\\bar{X}-1$；$E(\\lambda)\\Rightarrow\\hat{\\lambda}=1/\\bar{X}$）。",
            "极大似然估计法（MLE）标准四步：① 写似然函数 $L(\\theta)=\\prod_{i=1}^n f(x_i;\\theta)$（离散型用分布律连乘）；② 取对数 $\\ln L(\\theta)$；③ 求导令 $\\frac{\\mathrm{d}\\ln L}{\\mathrm{d}\\theta}=0$ 解出驻点 $\\hat{\\theta}$；④ 将小写观测值 $x_i$ 换回大写随机变量 $X_i$ 写出估计量。",
            "优良性准则：无偏性 $E(\\hat{\\theta})=\\theta$；有效性：在均为无偏估计的前提下，方差 $D(\\hat{\\theta})$ 越小越有效（$\\bar{X}$ 是 $\\mu$ 的最小方差线性无偏估计）。",
            "单个正态总体均值 $\\mu$ 的 $1-\\alpha$ 置信区间：① $\\sigma^2$ 已知：$\\left(\\bar{X}-u_{\\alpha/2}\\frac{\\sigma}{\\sqrt{n}},\\;\\bar{X}+u_{\\alpha/2}\\frac{\\sigma}{\\sqrt{n}}\\right)$；② $\\sigma^2$ 未知：$\\left(\\bar{X}-t_{\\alpha/2}(n-1)\\frac{S}{\\sqrt{n}},\\;\\bar{X}+t_{\\alpha/2}(n-1)\\frac{S}{\\sqrt{n}}\\right)$。",
            "单个正态总体方差 $\\sigma^2$ 的 $1-\\alpha$ 置信区间：① $\\mu$ 已知：$\\left[\\frac{\\sum(X_i-\\mu)^2}{\\chi^2_{\\alpha/2}(n)},\\;\\frac{\\sum(X_i-\\mu)^2}{\\chi^2_{1-\\alpha/2}(n)}\\right]$；② $\\mu$ 未知：$\\left[\\frac{(n-1)S^2}{\\chi^2_{\\alpha/2}(n-1)},\\;\\frac{(n-1)S^2}{\\chi^2_{1-\\alpha/2}(n-1)}\\right]$（标准差区间开根号）。",
            "样本容量反求：区间长度 $L=2u_{\\alpha/2}\\frac{\\sigma}{\\sqrt{n}}\\le L_0$ 或绝对误差 $u_{\\alpha/2}\\frac{\\sigma}{\\sqrt{n}}\\le \\Delta$，解出 $n$ 后务必向上取整。"
        ],
        "difficult": [
            "考纲边界提示：两个正态总体与非正态总体的区间估计（如教材习题 7 第 14–18 题）不在 48 学时学习范围内，把精力集中在单个正态总体 4 种情形与点估计！",
            "求方差 $\\sigma^2$ 的置信区间时，分母左大右小：下限除以较大的 $\\chi^2_{\\alpha/2}$，上限除以较小的 $\\chi^2_{1-\\alpha/2}$，切勿写反！",
            "比较两个估计量有效性之前，必须先验证两者均为无偏估计量（如习题 7 第 7 题中 $\\hat{\\mu}_3$ 系数之和不为 1，直接淘汰）。",
            "求 MLE 时若题目要求“估计量”，最后答案必须用大写 $X_i,\\bar{X}$ 表示；注意 $N(\\mu,\\sigma^2)$ 中 $\\sigma$ 已知给的是方差 $\\sigma^2$ 还是标准差 $\\sigma$（如 $N(\\mu,4)$ 的 $\\sigma=2$ 而非 $4$）。"
        ],
        "linkIds": ["ps-2223-14", "ps-2223-17", "ps-1819-4", "ps-1819-11", "ps-1819-12", "ps-1819-18", "ps-ex7-5", "ps-ex7-7", "ps-ex7-9", "ps-ex7-10"]
    }

    ch8 = {
        "ch": 6,
        "code": "第8章",
        "title": "假设检验",
        "summary": "48 学时期末压轴核心！掌握假设检验的反证法与小概率原理、两类错误、双侧与单侧检验的选用原则，以及单个正态总体均值（$U$/$T$ 检验）与方差（$\\chi^2$ 检验）的规范四步答题法。",
        "focus": [
            "假设检验思想：带有概率性质的反证法，依据“小概率事件在一次试验中几乎不可能发生”（显著性水平 $\\alpha$）。规范四步：① 写 $H_0, H_1$；② 选检验统计量并写分布；③ 由 $\\alpha$ 定拒绝域；④ 算观测值并与临界值比较，下结论（拒绝/接受 $H_0$ 并翻译回实际问题）。",
            "两类错误：第一类错误（弃真，$H_0$ 真却拒绝），概率为 $\\alpha$（检验水平）；第二类错误（受伪，$H_0$ 假却接受），概率为 $\\beta$。样本容量固定时 $\\alpha$ 与 $\\beta$ 此消彼长，通常控制 $\\alpha$。",
            "单侧 vs 双侧检验选用原则（22–23 真题 10 分简答原题！）：只关心“有无差异/是否变化/是否仍为某值”用双侧检验（$H_1:\\theta\\ne\\theta_0$）；有明确方向性（如改进后是否提高、是否降低、是否不低于某标准）用单侧检验；无特殊专业背景说明时一般采用双侧检验。",
            "单正态均值检验：① $\\sigma^2$ 已知用 $U=\\frac{\\bar{X}-\\mu_0}{\\sigma/\\sqrt{n}}\\sim N(0,1)$，双侧 $|U|\\ge u_{\\alpha/2}$，右侧 $U\\ge u_\\alpha$，左侧 $U\\le -u_\\alpha$；② $\\sigma^2$ 未知用 $T=\\frac{\\bar{X}-\\mu_0}{S/\\sqrt{n}}\\sim t(n-1)$，双侧 $|T|\\ge t_{\\alpha/2}(n-1)$，右侧 $T\\ge t_\\alpha(n-1)$，左侧 $T\\le -t_\\alpha(n-1)$。",
            "单正态方差 $\\chi^2$ 检验：① $\\mu$ 已知用 $\\chi^2=\\frac{\\sum(X_i-\\mu)^2}{\\sigma_0^2}\\sim\\chi^2(n)$；② $\\mu$ 未知用 $\\chi^2=\\frac{(n-1)S^2}{\\sigma_0^2}\\sim\\chi^2(n-1)$；双侧拒绝域 $\\chi^2\\le\\chi^2_{1-\\alpha/2}$ 或 $\\chi^2\\ge\\chi^2_{\\alpha/2}$，右侧 $\\chi^2\\ge\\chi^2_\\alpha$，左侧 $\\chi^2\\le\\chi^2_{1-\\alpha}$。",
            "大样本比例（次品率）近似 $U$ 检验（习题 8 第 8 题）：$X\\sim B(n,p)$，$n$ 较大时 $U=\\frac{X-np_0}{\\sqrt{np_0(1-p_0)}}\\approx N(0,1)$。"
        ],
        "difficult": [
            "考纲边界提示：两个正态总体均值/方差检验及 $\\chi^2$ 拟合优度检验（教材习题 8 第 9–11 题）不在 48 学时学习范围内。",
            "最易扣分陷阱：双侧检验查 $\\alpha/2$ 分位数（如 $\\alpha=0.05$ 查 $t_{0.025}(n-1)$ 或 $u_{0.025}=1.96$），单侧检验查 $\\alpha$ 分位数（如 $t_{0.05}(n-1)$ 或 $u_{0.05}=1.645$）；$t$ 检验自由度一定是 $n-1$ 而非 $n$（题目往往故意同时给出 $t(n)$ 和 $t(n-1)$ 干扰项！）。",
            "区间估计与双侧假设检验的对偶关系：在同水平 $\\alpha$ 下，均值 $\\mu_0$ 落在 $1-\\alpha$ 双侧置信区间内 $\\Leftrightarrow$ 接受 $H_0:\\mu=\\mu_0$（如 22–23 综合第 2 题区间 $(123,127)$ 包含 $124$，故接受 $H_0$，可双向互验！）。"
        ],
        "linkIds": ["ps-2223-17", "ps-2223-18", "ps-1819-19", "ps-ex8-1", "ps-ex8-2", "ps-ex8-3", "ps-ex8-4", "ps-ex8-5", "ps-ex8-7"]
    }

    return ch1_4 + [ch6, ch7, ch8]


def build_paper_2223_48h():
    """2022-2023 学年第1学期 概率论与数理统计（48学时）A卷（18题，100分）"""
    p = "2022-2023-48h-A"
    pl = "2022-2023 48学时 A卷"
    return [
        {
            "id": "ps-2223-1", "ch": 0, "chCode": "第1章", "paper": p, "paperLabel": pl,
            "origType": "选择题", "t": "单选题", "n": 1, "w": 3, "ex": True,
            "q": "若事件 $A_1$ 与 $A_2$ 同时发生必导致事件 $A$ 发生，则下列结论正确的是（　）。",
            "o": [
                "$P(A)=P(A_1A_2)$",
                "$P(A)=P(A_1\\cup A_2)$",
                "$P(A)\\ge P(A_1)+P(A_2)-1$",
                "$P(A)\\le P(A_1)+P(A_2)-1$"
            ],
            "a": ["C"],
            "ans": "官方答案：C。\n解析：由题意 $A_1A_2\\subset A$，故 $P(A)\\ge P(A_1A_2)$。又由加法公式 $P(A_1A_2)=P(A_1)+P(A_2)-P(A_1\\cup A_2)\\ge P(A_1)+P(A_2)-1$（因 $P(A_1\\cup A_2)\\le 1$），从而必有 $P(A)\\ge P(A_1)+P(A_2)-1$。",
            "key": "$A_1A_2\\subset A \\Rightarrow P(A)\\ge P(A_1A_2)\\ge P(A_1)+P(A_2)-1$"
        },
        {
            "id": "ps-2223-2", "ch": 0, "chCode": "第1章", "paper": p, "paperLabel": pl,
            "origType": "选择题", "t": "单选题", "n": 2, "w": 3,
            "q": "设随机事件 $A$ 与 $B$ 相互独立，且 $P(B)=0.5$，$P(A-B)=0.3$，则 $P(B-A)=$（　）。",
            "o": ["$0.1$", "$0.2$", "$0.3$", "$0.4$"],
            "a": ["B"],
            "ans": "官方答案：B。\n解析：因 $A,B$ 独立，故 $P(A-B)=P(A\\overline{B})=P(A)(1-P(B))=0.5P(A)=0.3$，解得 $P(A)=0.6$。于是 $P(B-A)=P(B\\overline{A})=P(B)(1-P(A))=0.5\\times(1-0.6)=0.2$。",
            "key": "独立事件减法：$P(A-B)=P(A)(1-P(B))$"
        },
        {
            "id": "ps-2223-3", "ch": 1, "chCode": "第2章", "paper": p, "paperLabel": pl,
            "origType": "选择题", "t": "单选题", "n": 3, "w": 3, "ex": True,
            "q": "设 $X$ 的密度函数为 $f(x)$，分布函数为 $F(x)$，且 $f(x)=f(-x)$。那么对任意给定的 $a$ 都有（　）。",
            "o": [
                "$F(a)=F(-a)$",
                "$F(-a)=2F(a)-1$",
                "$f(-a)=1-\\int_0^a f(x)\\mathrm{d}x$",
                "$F(-a)=\\frac{1}{2}-\\int_0^a f(x)\\mathrm{d}x$"
            ],
            "a": ["D"],
            "ans": "官方答案：D。\n解析：由于 $f(x)$ 是偶函数且 $\\int_{-\\infty}^{+\\infty}f(x)\\mathrm{d}x=1$，故 $F(0)=\\int_{-\\infty}^0 f(x)\\mathrm{d}x=\\frac{1}{2}$。于是\n$$F(-a)=\\int_{-\\infty}^{-a}f(x)\\mathrm{d}x=\\int_{-\\infty}^0 f(x)\\mathrm{d}x-\\int_{-a}^0 f(x)\\mathrm{d}x=\\frac{1}{2}-\\int_0^a f(x)\\mathrm{d}x$$",
            "key": "偶密度性质：$F(0)=\\frac{1}{2}$，$F(-a)=1-F(a)=\\frac{1}{2}-\\int_0^a f(x)\\mathrm{d}x$"
        },
        {
            "id": "ps-2223-4", "ch": 1, "chCode": "第2章", "paper": p, "paperLabel": pl,
            "origType": "选择题", "t": "单选题", "n": 4, "w": 3,
            "q": "设 $X_1,X_2,X_3$ 是随机变量，且 $X_1\\sim N(0,1)$，$X_2\\sim N(0,4)$，$X_3\\sim N(5,9)$，$p_i=P\\{-2\\le X_i\\le 2\\}\\;(i=1,2,3)$，则（　）。",
            "o": [
                "$p_1>p_2>p_3$",
                "$p_2>p_1>p_3$",
                "$p_3>p_1>p_2$",
                "$p_3>p_2>p_1$"
            ],
            "a": ["A"],
            "ans": "官方答案：A。\n解析：分别标准化：\n- $p_1=2\\Phi(2)-1\\approx 0.9544$；\n- $p_2=2\\Phi(2/2)-1=2\\Phi(1)-1\\approx 0.6826$；\n- $p_3=\\Phi\\left(\\frac{2-5}{3}\\right)-\\Phi\\left(\\frac{-2-5}{3}\\right)=\\Phi(-1)-\\Phi(-7/3)=\\Phi(7/3)-\\Phi(1)<1-\\Phi(1)<0.16$。\n故 $p_1>p_2>p_3$。",
            "key": "正态区间概率：同中心 $[-2,2]$ 时方差越小越集中，$\\mu$ 偏离区间更小"
        },
        {
            "id": "ps-2223-5", "ch": 4, "chCode": "第6章", "paper": p, "paperLabel": pl,
            "origType": "选择题", "t": "单选题", "n": 5, "w": 3, "ex": True,
            "q": "设 $X_1,X_2,X_3,X_4$ 为来自总体 $X\\sim N(1,\\sigma^2)\\;(\\sigma>0)$ 的简单随机样本，则统计量 $\\dfrac{X_1-X_2}{|X_3+X_4-2|}$ 服从（　）分布。",
            "o": ["$N(0,1)$", "$t(1)$", "$\\chi^2(1)$", "$F(1,1)$"],
            "a": ["B"],
            "ans": "官方答案：B。\n解析：因 $X_i\\stackrel{\\text{i.i.d.}}{\\sim}N(1,\\sigma^2)$，故 $X_1-X_2\\sim N(0,2\\sigma^2)$，$X_3+X_4-2\\sim N(0,2\\sigma^2)$ 且两者相互独立。\n标准化令 $U=\\frac{X_1-X_2}{\\sqrt{2}\\sigma}\\sim N(0,1)$，$V=\\left(\\frac{X_3+X_4-2}{\\sqrt{2}\\sigma}\\right)^2\\sim\\chi^2(1)$，且 $U,V$ 独立，于是\n$$\\frac{X_1-X_2}{|X_3+X_4-2|}=\\frac{U}{\\sqrt{V/1}}\\sim t(1)$$",
            "key": "$t(1)$ 构造：独立同方差零均值正态之比 $\\frac{U}{|W|}=\\frac{U}{\\sqrt{W^2/1}}\\sim t(1)$"
        },
        {
            "id": "ps-2223-6", "ch": 0, "chCode": "第1章", "paper": p, "paperLabel": pl,
            "origType": "填空题", "t": "填空题", "n": 1, "w": 3,
            "q": "已知 $P(A)=\\dfrac{1}{4}$，$P(B\\mid A)=\\dfrac{1}{3}$，$P(A\\mid B)=\\dfrac{1}{2}$，则 $P(A\\cup B)=$ ____。",
            "o": [],
            "a": ["1/3", "0.333", "0.3333"],
            "ans": "官方答案：$\\dfrac{1}{3}$。\n解析：由乘法公式 $P(AB)=P(A)P(B\\mid A)=\\frac{1}{4}\\times\\frac{1}{3}=\\frac{1}{12}$。再由 $P(A\\mid B)=\\frac{P(AB)}{P(B)}=\\frac{1}{2}$ 得 $P(B)=\\frac{1}{6}$。故 $P(A\\cup B)=\\frac{1}{4}+\\frac{1}{6}-\\frac{1}{12}=\\frac{4}{12}=\\frac{1}{3}$。",
            "key": "条件概率互推 $P(AB)\\to P(B)\\to P(A\\cup B)$"
        },
        {
            "id": "ps-2223-7", "ch": 1, "chCode": "第2章", "paper": p, "paperLabel": pl,
            "origType": "填空题", "t": "填空题", "n": 2, "w": 3,
            "q": "设随机变量 $X$ 的概率密度为 $f(x)=\\begin{cases}2x, & x\\in(0,1)\\\\ 0, & x\\notin(0,1)\\end{cases}$，$a$ 是 $(0,1)$ 中的一个实数，且 $P(X>a)=P(X<a)$，则 $a=$ ____。",
            "o": [],
            "a": ["sqrt(2)/2", "√2/2", "0.707", "0.7071"],
            "ans": "官方答案：$\\dfrac{\\sqrt{2}}{2}$。\n解析：连续型分布 $P(X>a)=P(X<a)$ 等价于中位数条件 $P(X<a)=\\frac{1}{2}$，即 $\\int_0^a 2x\\,\\mathrm{d}x=a^2=\\frac{1}{2}$。因 $a\\in(0,1)$，解得 $a=\\frac{\\sqrt{2}}{2}$。",
            "key": "$P(X>a)=P(X<a)\\Leftrightarrow F(a)=\\frac{1}{2}$"
        },
        {
            "id": "ps-2223-8", "ch": 1, "chCode": "第2章", "paper": p, "paperLabel": pl,
            "origType": "填空题", "t": "填空题", "n": 3, "w": 3,
            "q": "若随机变量 $X$ 的分布律为 $P(X=k)=ae^{-k+2}\\;(k=0,1,2,\\cdots)$，则常数 $a=$ ____。",
            "o": [],
            "a": ["e^(-2)-e^(-3)", "e^-2-e^-3", "(1-e^(-1))e^(-2)"],
            "ans": "官方答案：$e^{-2}-e^{-3}$。\n解析：由规范性 $\\sum_{k=0}^\\infty ae^{-k+2}=ae^2\\sum_{k=0}^\\infty (e^{-1})^k=ae^2\\cdot\\frac{1}{1-e^{-1}}=1$，故 $a=e^{-2}(1-e^{-1})=e^{-2}-e^{-3}$。",
            "key": "离散分布律规范性 + 等比级数求和 $\\sum_{k=0}^\\infty q^k=\\frac{1}{1-q}$"
        },
        {
            "id": "ps-2223-9", "ch": 3, "chCode": "第4章", "paper": p, "paperLabel": pl,
            "origType": "填空题", "t": "填空题", "n": 4, "w": 3, "ex": True,
            "q": "设 $X\\sim P(\\lambda)$（泊松分布），且 $E[(X-1)(X-2)]=1$，则 $\\lambda=$ ____。",
            "o": [],
            "a": ["1"],
            "ans": "官方答案：$1$。\n解析：展开得 $E[(X-1)(X-2)]=E(X^2)-3E(X)+2$。因 $X\\sim P(\\lambda)$，有 $E(X)=\\lambda$，$D(X)=\\lambda$，故 $E(X^2)=D(X)+[E(X)]^2=\\lambda+\\lambda^2$。代入得 $(\\lambda+\\lambda^2)-3\\lambda+2=\\lambda^2-2\\lambda+2=1\\Rightarrow(\\lambda-1)^2=0\\Rightarrow\\lambda=1$。",
            "key": "泊松分布：$E(X)=D(X)=\\lambda$，$E(X^2)=\\lambda^2+\\lambda$"
        },
        {
            "id": "ps-2223-10", "ch": 4, "chCode": "第6章", "paper": p, "paperLabel": pl,
            "origType": "填空题", "t": "填空题", "n": 5, "w": 3, "ex": True,
            "q": "设总体 $X$ 的概率密度为 $f(x)=\\dfrac{1}{2}e^{-|x|}\\;(-\\infty<x<+\\infty)$，$X_1,X_2,\\cdots,X_n$ 是总体 $X$ 的简单随机样本，其样本方差为 $S^2$，则 $E(S^2)=$ ____。",
            "o": [],
            "a": ["2"],
            "ans": "官方答案：$2$。\n解析：样本方差 $S^2$ 是总体方差的无偏估计，故 $E(S^2)=D(X)$。\n由密度偶对称性知 $E(X)=0$；又\n$$D(X)=E(X^2)=\\int_{-\\infty}^{+\\infty}x^2\\cdot\\frac{1}{2}e^{-|x|}\\mathrm{d}x=\\int_0^{+\\infty}x^2 e^{-x}\\mathrm{d}x=\\Gamma(3)=2!=2$$\n因此 $E(S^2)=2$。",
            "key": "无偏性秒杀：$E(S^2)=D(X)$；双指数（拉普拉斯）分布方差为 $2$"
        },
        {
            "id": "ps-2223-11", "ch": 0, "chCode": "第1章", "paper": p, "paperLabel": pl,
            "origType": "计算题", "t": "计算与解答题", "n": 1, "w": 8, "ex": True,
            "q": "设仓库中有 $10$ 箱同种规格的产品，其中由甲、乙、丙三厂生产的分别为 $5$ 箱、$3$ 箱、$2$ 箱，三厂产品的次品率依次为 $0.1,0.2,0.3$。从这 $10$ 箱中任取一箱，再从这箱中任取一件，求：\n（1）这件产品为正品的概率；\n（2）若取出的产品为正品，它是甲厂生产的概率是多少？",
            "o": [], "a": [],
            "ans": "【官方参考答案与评分标准】\n（1）设 $A=$“取出的产品为正品”，$B_1,B_2,B_3$ 分别表示“产品是甲、乙、丙厂生产的”。（2 分）\n由题意 $P(B_1)=0.5,\\;P(B_2)=0.3,\\;P(B_3)=0.2$；$P(A\\mid B_1)=0.9,\\;P(A\\mid B_2)=0.8,\\;P(A\\mid B_3)=0.7$。\n由全概率公式：（1 分）\n$$P(A)=P(B_1)P(A\\mid B_1)+P(B_2)P(A\\mid B_2)+P(B_3)P(A\\mid B_3)=0.5\\times 0.9+0.3\\times 0.8+0.2\\times 0.7=0.83$$（2 分）\n（2）由贝叶斯公式：（3 分）\n$$P(B_1\\mid A)=\\frac{P(B_1)P(A\\mid B_1)}{P(A)}=\\frac{0.5\\times 0.9}{0.83}=\\frac{45}{83}\\approx 0.5422$$\n（注：原答案印刷中分子误写为 $P(A\\mid B_1)P(A)$，实际代入值与结果 $\\frac{45}{83}\\approx 0.54$ 正确。）",
            "key": "全概率公式 + 贝叶斯公式；注意题目给次品率、求正品需取补 $1-p$"
        },
        {
            "id": "ps-2223-12", "ch": 1, "chCode": "第2章", "paper": p, "paperLabel": pl,
            "origType": "计算题", "t": "计算与解答题", "n": 2, "w": 8, "ex": True,
            "q": "设随机变量 $X$ 的概率密度函数为 $f(x)=\\begin{cases}6x(1-x), & 0<x<1\\\\ 0, & \\text{其他}\\end{cases}$，求：\n（1）$X$ 的分布函数 $F(x)$ 表达式；\n（2）$Y=2X+1$ 的概率密度 $f_Y(y)$。",
            "o": [], "a": [],
            "ans": "【官方参考答案与评分标准】\n（1）分段积分求分布函数 $F(x)=\\int_{-\\infty}^x f(t)\\mathrm{d}t$：\n- 当 $x\\le 0$ 时，$F(x)=0$；（1 分）\n- 当 $0<x<1$ 时，$F(x)=\\int_0^x 6t(1-t)\\mathrm{d}t=3x^2-2x^3$；（1 分）\n- 当 $x\\ge 1$ 时，$F(x)=\\int_0^1 6x(1-x)\\mathrm{d}x=1$。（1 分）\n综上：\n$$F(x)=\\begin{cases}0, & x\\le 0\\\\ 3x^2-2x^3, & 0<x<1\\\\ 1, & x\\ge 1\\end{cases}$$（1 分）\n（2）$y=g(x)=2x+1$ 在 $(0,1)$ 上严格单调递增，值域为 $(1,3)$，反函数 $h(y)=\\frac{y-1}{2}$，$h'(y)=\\frac{1}{2}$。（1 分）\n由公式法 $f_Y(y)=f[h(y)]|h'(y)|$：（1 分）\n当 $1<y<3$ 时，\n$$f_Y(y)=6\\cdot\\frac{y-1}{2}\\left(1-\\frac{y-1}{2}\\right)\\cdot\\frac{1}{2}=\\frac{3}{4}(y-1)(3-y)=-\\frac{3}{4}(y^2-4y+3)$$\n故 $f_Y(y)=\\begin{cases}-\\frac{3}{4}(y^2-4y+3), & 1<y<3\\\\ 0, & \\text{其他}\\end{cases}$。（2 分）",
            "key": "分段分布函数三段齐全 + 线性变换密度公式 $f_Y(y)=f(h(y))|h'(y)|$"
        },
        {
            "id": "ps-2223-13", "ch": 2, "chCode": "第3章", "paper": p, "paperLabel": pl,
            "origType": "计算题", "t": "计算与解答题", "n": 3, "w": 8, "ex": True,
            "q": "设二维随机变量 $(X,Y)$ 的概率密度为 $f(x,y)=\\begin{cases}x^2+\\dfrac{xy}{3}, & 0<x<1,\\;0<y<2\\\\ 0, & \\text{其他}\\end{cases}$，求：\n（1）$X,Y$ 的边缘概率密度；\n（2）判断 $X$ 和 $Y$ 是否相互独立。",
            "o": [], "a": [],
            "ans": "【官方参考答案与评分标准】\n（1）分别对另一变量在有效区间内积分：\n- 对 $0<x<1$：\n$$f_X(x)=\\int_0^2\\left(x^2+\\frac{xy}{3}\\right)\\mathrm{d}y=\\left[x^2y+\\frac{xy^2}{6}\\right]_0^2=2x^2+\\frac{2x}{3}$$\n故 $f_X(x)=\\begin{cases}2x^2+\\frac{2x}{3}, & 0<x<1\\\\ 0, & \\text{其他}\\end{cases}$。（3 分）\n- 对 $0<y<2$：\n$$f_Y(y)=\\int_0^1\\left(x^2+\\frac{xy}{3}\\right)\\mathrm{d}x=\\left[\\frac{x^3}{3}+\\frac{x^2y}{6}\\right]_0^1=\\frac{1}{3}+\\frac{y}{6}$$\n故 $f_Y(y)=\\begin{cases}\\frac{1}{3}+\\frac{y}{6}, & 0<y<2\\\\ 0, & \\text{其他}\\end{cases}$。（3 分）\n（2）因为 $f_X(x)f_Y(y)=\\left(2x^2+\\frac{2x}{3}\\right)\\left(\\frac{1}{3}+\\frac{y}{6}\\right)\\ne x^2+\\frac{xy}{3}=f(x,y)$，故 $X$ 和 $Y$ 相互不独立。（2 分）",
            "key": "边缘密度积分 + 验证 $f(x,y)\\stackrel{?}{=}f_X(x)f_Y(y)$"
        },
        {
            "id": "ps-2223-14", "ch": 5, "chCode": "第7章", "paper": p, "paperLabel": pl,
            "origType": "计算题", "t": "计算与解答题", "n": 4, "w": 8, "ex": True,
            "q": "设总体 $X$ 的概率密度为 $f(x)=\\begin{cases}\\lambda^2 x e^{-\\lambda x}, & x>0\\\\ 0, & x\\le 0\\end{cases}$，其中参数 $\\lambda\\;(\\lambda>0)$ 未知，$X_1,X_2,\\cdots,X_n$ 是来自总体 $X$ 的简单随机样本，求：\n（1）参数 $\\lambda$ 的矩估计量；\n（2）参数 $\\lambda$ 的最大似然估计量。",
            "o": [], "a": [],
            "ans": "【官方参考答案与评分标准】\n（1）矩估计：\n$$E(X)=\\int_0^{+\\infty}x\\cdot\\lambda^2 x e^{-\\lambda x}\\mathrm{d}x=\\frac{1}{\\lambda}\\int_0^{+\\infty}u^2 e^{-u}\\mathrm{d}u=\\frac{\\Gamma(3)}{\\lambda}=\\frac{2}{\\lambda}$$（1 分）\n令总体一阶矩等于样本一阶矩：$\\dfrac{2}{\\hat{\\lambda}}=\\bar{X}$（1 分），解得矩估计量 $\\hat{\\lambda}=\\dfrac{2}{\\bar{X}}$。（1 分）\n（2）最大似然估计：\n似然函数为（1 分）\n$$L(\\lambda)=\\prod_{i=1}^n \\lambda^2 x_i e^{-\\lambda x_i}=\\lambda^{2n}e^{-\\lambda\\sum_{i=1}^n x_i}\\prod_{i=1}^n x_i$$\n取自然对数（1 分）：\n$$\\ln L(\\lambda)=2n\\ln\\lambda-\\lambda\\sum_{i=1}^n x_i+\\sum_{i=1}^n \\ln x_i$$\n求导并令其为 $0$（1 分）：\n$$\\frac{\\mathrm{d}\\ln L(\\lambda)}{\\mathrm{d}\\lambda}=\\frac{2n}{\\lambda}-\\sum_{i=1}^n x_i=0$$\n解得最大似然估计值 $\\hat{\\lambda}=\\dfrac{2}{\\bar{x}}$（1 分），从而最大似然估计量为 $\\hat{\\lambda}=\\dfrac{2}{\\bar{X}}$。（1 分）",
            "key": "Gamma(2,λ) 密度：$E(X)=\\frac{2}{\\lambda}$，矩估计与 MLE 均为 $\\hat{\\lambda}=\\frac{2}{\\bar{X}}$"
        },
        {
            "id": "ps-2223-15", "ch": 4, "chCode": "第6章", "paper": p, "paperLabel": pl,
            "origType": "计算题", "t": "计算与解答题", "n": 5, "w": 8, "ex": True,
            "q": "随机变量 $X_1,X_2,\\cdots,X_n$ 独立并且服从同一分布，数学期望为 $\\mu$，方差为 $\\sigma^2$，$\\bar{X}=\\dfrac{1}{n}\\sum_{i=1}^n X_i$。求 $X_i-\\bar{X}$ 的数学期望和方差。",
            "o": [], "a": [],
            "ans": "【官方参考答案与评分标准】\n（1）数学期望（4 分）：\n$$E(X_i-\\bar{X})=E(X_i)-\\frac{1}{n}\\sum_{j=1}^n E(X_j)=\\mu-\\mu=0$$\n（2）方差（4 分）：先将 $X_i-\\bar{X}$ 拆成相互独立项的线性组合：\n$$X_i-\\bar{X}=\\frac{n-1}{n}X_i-\\frac{1}{n}\\sum_{j\\ne i}X_j$$\n由独立性得：\n$$D(X_i-\\bar{X})=\\left(\\frac{n-1}{n}\\right)^2 D(X_i)+\\sum_{j\\ne i}\\frac{1}{n^2}D(X_j)=\\frac{(n-1)^2}{n^2}\\sigma^2+\\frac{n-1}{n^2}\\sigma^2=\\frac{n-1}{n}\\sigma^2$$\n（思考延伸：由此立得 $E\\left[\\sum_{i=1}^n(X_i-\\bar{X})^2\\right]=(n-1)\\sigma^2$，这正是 $S^2$ 为无偏估计的证明！）",
            "key": "拆出独立项：$X_i-\\bar{X}=\\frac{n-1}{n}X_i-\\frac{1}{n}\\sum_{j\\ne i}X_j$，$D=\\frac{n-1}{n}\\sigma^2$"
        },
        {
            "id": "ps-2223-16", "ch": 3, "chCode": "第4章", "paper": p, "paperLabel": pl,
            "origType": "综合解答题", "t": "计算与解答题", "n": 1, "w": 10,
            "q": "某射手参加一种游戏，他有 $4$ 次机会射击一个目标。每射击一次须付费 $10$ 元。若他射中目标，则得奖金 $100$ 元，且游戏停止；若 $4$ 次都未射中目标，则游戏停止且他要付罚款 $100$ 元。若他每次击中目标的概率为 $0.3$，每次射击结果相互独立。求他在此游戏中的收益的期望。",
            "o": [], "a": [],
            "ans": "【官方参考答案与评分标准】\n令 $A_i=\\{\\text{他在第 }i\\text{ 次射击时击中目标}\\}\\;(i=1,2,3,4)$，$A_0=\\{4\\text{ 次都未击中目标}\\}$。\n各事件概率为（6 分）：\n- $P(A_1)=0.3$\n- $P(A_2)=0.7\\times 0.3=0.21$\n- $P(A_3)=0.7^2\\times 0.3=0.147$\n- $P(A_4)=0.7^3\\times 0.3=0.1029$\n- $P(A_0)=0.7^4=0.2401$\n（验算之和为 $1$。）\n在这 5 种情况下，净收益 $X$（奖金减射击费及罚款）分别为：$90, 80, 70, 60, -140$ 元。（2 分）\n因此净收益期望为（2 分）：\n$$E(X)=90\\times 0.3+80\\times 0.21+70\\times 0.147+60\\times 0.1029+(-140)\\times 0.2401=26.65\\text{（元）}$$",
            "key": "截断几何分布净收益：别漏扣前 $i$ 次的射击费（全未中为 $-40-100=-140$）"
        },
        {
            "id": "ps-2223-17", "ch": 6, "chCode": "第8章", "paper": p, "paperLabel": pl,
            "origType": "综合解答题", "t": "计算与解答题", "n": 2, "w": 10, "ex": True,
            "q": "已知多名实习生相互独立地测量同一块土地的面积，设每名实习生得到的测量数据 $X$（平方米）服从正态分布 $N(\\mu,\\sigma^2)$。从这些测量数据中随机抽取 $7$ 个，经计算，其平均面积为 $125$ 平方米，标准差为 $2.71$ 平方米。\n（1）求 $\\mu$ 的置信度为 $90\\%$ 的置信区间；\n（2）能否认为这块土地的平均面积为 $124$ 平方米（显著性水平 $\\alpha=0.1$）？\n（参考值：$u_{0.1}=1.29,\\;u_{0.05}=1.65,\\;t_{0.1}(7)=1.415,\\;t_{0.1}(6)=1.440,\\;t_{0.05}(7)=1.895,\\;t_{0.05}(6)=1.943$）",
            "o": [], "a": [],
            "ans": "【官方参考答案与评分标准】\n（1）正态总体方差 $\\sigma^2$ 未知，均值 $\\mu$ 的 $1-\\alpha$ 置信区间为：\n$$\\left(\\bar{X}-t_{\\alpha/2}(n-1)\\frac{S}{\\sqrt{n}},\\;\\bar{X}+t_{\\alpha/2}(n-1)\\frac{S}{\\sqrt{n}}\\right)$$\n已知 $\\bar{x}=125,\\;s=2.71,\\;n=7,\\;\\alpha=0.1$，查得 $t_{0.05}(6)=1.943$，边际误差 $1.943\\times\\frac{2.71}{\\sqrt{7}}\\approx 1.99\\approx 2$。\n故 $\\mu$ 的 $90\\%$ 置信区间为 $(123,\\;127)$（精确约 $(123.01,\\;126.99)$）。（3 分）\n（2）在 $\\alpha=0.10$ 下检验假设 $H_0:\\mu=124,\\;H_1:\\mu\\ne 124$。（2 分）\n因方差未知，选用 $T$ 统计量：$T=\\dfrac{\\bar{X}-\\mu_0}{S/\\sqrt{n}}\\sim t(n-1)$。（2 分）\n代入计算观测值：\n$$t=\\frac{125-124}{2.71/\\sqrt{7}}\\approx 0.976$$\n双侧临界值 $t_{\\alpha/2}(n-1)=t_{0.05}(6)=1.943$。因 $|t|=0.976<1.943$，未落入拒绝域，故接受原假设 $H_0$，即在显著性水平 $\\alpha=0.1$ 下，可以认为这块土地的平均面积为 $124$ 平方米。（3 分）",
            "key": "区间估计 + 双侧 T 检验联考：自由度 $n-1=6$，双侧查 $\\alpha/2=0.05$"
        },
        {
            "id": "ps-2223-18", "ch": 6, "chCode": "第8章", "paper": p, "paperLabel": pl,
            "origType": "综合解答题", "t": "计算与解答题", "n": 3, "w": 10, "ex": True,
            "q": "请简述怎样正确运用单侧检验和双侧检验？",
            "o": [], "a": [],
            "ans": "【官方参考答案与评分标准（10 分）】\n选用双侧检验还是单侧检验需要根据数据的特征及专业知识进行确定：\n1. 【双侧检验】：若比较甲、乙两种方法有无差异，研究者只要求区分两方法有无不同（或检验总体参数是否仍等于原标准值），无需区分何者为优或变化方向，则应选用双侧检验（$H_1:\\theta\\ne\\theta_0$）。\n2. 【单侧检验】：若甲法是从乙法基础上改进而得，已知如此改进可能有效、也可能无效，但不可能改进后反不如以前（或根据专业知识与题意明确关心指标是否“显著提高/降低/超标/达标”等单一方向），则应选用单侧检验（$H_1:\\theta>\\theta_0$ 或 $H_1:\\theta<\\theta_0$）。\n3. 【默认原则】：在没有特殊专业知识说明的情况下，一般采用双侧检验即可。",
            "key": "无方向问差异用双侧 · 有专业背景明确单方向改进/达标用单侧 · 无特殊说明默认双侧"
        }
    ]


def build_paper_1819_48h():
    """2018-2019 学年第1学期 概率论与数理统计 A卷（19题，100分）"""
    p = "2018-2019-48h-A"
    pl = "2018-2019 48学时 A卷"
    return [
        {
            "id": "ps-1819-1", "ch": 0, "chCode": "第1章", "paper": p, "paperLabel": pl,
            "origType": "选择题", "t": "单选题", "n": 1, "w": 3,
            "q": "已知当 $A$ 和 $B$ 同时发生时，$C$ 一定发生，则必有（　）。",
            "o": [
                "$P(C)=P(AB)$",
                "$P(C)\\le P(A)+P(B)-1$",
                "$P(C)=P(A\\cup B)$",
                "$P(C)\\ge P(A)+P(B)-1$"
            ],
            "a": ["D"],
            "ans": "官方答案：D。\n解析：由题意 $AB\\subset C$，故 $P(C)\\ge P(AB)=P(A)+P(B)-P(A\\cup B)\\ge P(A)+P(B)-1$。",
            "key": "经典常考母题（18–19 与 22–23 均考第 1 题）"
        },
        {
            "id": "ps-1819-2", "ch": 1, "chCode": "第2章", "paper": p, "paperLabel": pl,
            "origType": "选择题", "t": "单选题", "n": 2, "w": 3,
            "q": "设随机变量 $X$ 的概率密度为 $f(x)=\\dfrac{1}{\\sqrt{8\\pi}}e^{-\\frac{1}{8}(x-2)^2}$，若 $P(X>C)=P(X\\le C)$，则 $C$ 的值为（　）。",
            "o": ["$0$", "$2$", "$-\\sqrt{2}$", "$-2$"],
            "a": ["B"],
            "ans": "官方答案：B。\n解析：对比正态密度 $\\frac{1}{\\sqrt{2\\pi}\\sigma}e^{-\\frac{(x-\\mu)^2}{2\\sigma^2}}$，可知 $X\\sim N(2,4)$，对称轴（均值兼中位数）为 $\\mu=2$。因 $P(X>C)=P(X\\le C)=0.5$，故 $C=\\mu=2$。",
            "key": "正态分布对称中心 $\\mu$ 即为中位数"
        },
        {
            "id": "ps-1819-3", "ch": 2, "chCode": "第3章", "paper": p, "paperLabel": pl,
            "origType": "选择题", "t": "单选题", "n": 3, "w": 3,
            "q": "随机变量 $X,Y$ 相互独立且同分布，$P(X=-1)=0.5,\\;P(X=1)=0.5$，则下列结果【不正确】的是（　）。",
            "o": [
                "$P(XY=1)=0.5$",
                "$P(X+Y=0)=0.5$",
                "$P(X=Y)=1$",
                "$P(X=Y)=0.5$"
            ],
            "a": ["C"],
            "ans": "官方答案：C。\n解析：$(X,Y)$ 等可能取 $(-1,-1),(-1,1),(1,-1),(1,1)$，概率各为 $0.25$。故 $P(X=Y)=P(-1,-1)+P(1,1)=0.5\\ne 1$，C 错误（A、B、D 均等于 $0.5$，正确）。",
            "key": "同分布不等于“恒相等”，独立同分布取相等概率需按联合分布算"
        },
        {
            "id": "ps-1819-4", "ch": 5, "chCode": "第7章", "paper": p, "paperLabel": pl,
            "origType": "选择题", "t": "单选题", "n": 4, "w": 3, "ex": True,
            "q": "$X_1,X_2,\\cdots,X_n$ 为正态总体 $N(\\mu,4)$ 的一个样本，$\\bar{X}$ 为样本均值，则 $\\mu$ 的置信度为 $1-\\alpha$ 的置信区间为（　）。",
            "o": [
                "$\\left(\\bar{X}-u_{\\alpha/2}\\dfrac{4}{\\sqrt{n}},\\;\\bar{X}+u_{\\alpha/2}\\dfrac{4}{\\sqrt{n}}\\right)$",
                "$\\left(\\bar{X}-u_{\\alpha/2}\\dfrac{2}{\\sqrt{n}},\\;\\bar{X}+u_{\\alpha/2}\\dfrac{2}{\\sqrt{n}}\\right)$",
                "$\\left(\\bar{X}-u_{1-\\alpha/2}\\dfrac{2}{\\sqrt{n}},\\;\\bar{X}+u_{\\alpha/2}\\dfrac{2}{\\sqrt{n}}\\right)$",
                "$\\left(\\bar{X}-u_{\\alpha}\\dfrac{2}{\\sqrt{n}},\\;\\bar{X}+u_{\\alpha}\\dfrac{2}{\\sqrt{n}}\\right)$"
            ],
            "a": ["B"],
            "ans": "官方答案：B。\n解析：总体方差 $\\sigma^2=4$ 已知，故标准差 $\\sigma=2$（勿直接代入 $4$！），置信水平 $1-\\alpha$ 查双侧分位数 $u_{\\alpha/2}$，区间为 $\\left(\\bar{X}-u_{\\alpha/2}\\frac{2}{\\sqrt{n}},\\;\\bar{X}+u_{\\alpha/2}\\frac{2}{\\sqrt{n}}\\right)$。",
            "key": "避坑：$N(\\mu,4)$ 的 $\\sigma=2$ 不是 $4$，且双侧区间用 $u_{\\alpha/2}$"
        },
        {
            "id": "ps-1819-5", "ch": 4, "chCode": "第6章", "paper": p, "paperLabel": pl,
            "origType": "选择题", "t": "单选题", "n": 5, "w": 3, "ex": True,
            "q": "样本 $(X_1,X_2,\\cdots,X_9)$ 取自总体 $X\\sim N(1,9)$，则下列正确的是（　）。",
            "o": [
                "$\\bar{X}-1\\sim N(0,1)$",
                "$\\dfrac{\\bar{X}-1}{3}\\sim N(0,1)$",
                "$\\dfrac{\\bar{X}-1}{9}\\sim N(0,1)$",
                "$\\dfrac{\\bar{X}-1}{\\sqrt{3}}\\sim N(0,1)$"
            ],
            "a": ["A"],
            "ans": "官方答案：A。\n解析：$\\bar{X}\\sim N\\left(\\mu,\\frac{\\sigma^2}{n}\\right)=N\\left(1,\\frac{9}{9}\\right)=N(1,1)$，故 $\\bar{X}-1\\sim N(0,1)$。",
            "key": "$\\bar{X}\\sim N(\\mu,\\sigma^2/n)$，这里 $\\sigma^2/n=9/9=1$"
        },
        {
            "id": "ps-1819-6", "ch": 3, "chCode": "第4章", "paper": p, "paperLabel": pl,
            "origType": "选择题", "t": "单选题", "n": 6, "w": 3,
            "q": "设 $X_1,X_2$ 是随机变量，其数学期望、方差都存在，$C,b$ 是任意常数，下列命题中正确的有（　）。\n（1）$E(CX_1+b)=CE(X_1)+b$；\n（2）$E(CX_1X_2)=CE(X_1)E(X_2)$；\n（3）$E(CX_1+X_2)=CE(X_1)+E(X_2)$；\n（4）$D(CX_1-X_2)=C^2D(X_1)+D(X_2)$。",
            "o": ["$4$ 个", "$3$ 个", "$2$ 个", "$1$ 个"],
            "a": ["C"],
            "ans": "官方答案：C。\n解析：期望的线性性质（1）（3）无条件成立；而（2）和（4）需要 $X_1,X_2$ 不相关（或相互独立）才成立，题中未给出独立或不相关条件，故仅（1）（3）两个正确。",
            "key": "期望线性无条件成立；积的期望与方差可加需不相关/独立"
        },
        {
            "id": "ps-1819-7", "ch": 0, "chCode": "第1章", "paper": p, "paperLabel": pl,
            "origType": "填空题", "t": "填空题", "n": 1, "w": 3,
            "q": "已知 $A$ 和 $B$ 相互独立，$P(A)=0.5,\\;P(B)=0.6$，则 $P(A\\cup B)=$ ____。",
            "o": [], "a": ["0.8", "4/5"],
            "ans": "官方答案：$0.8$。\n解析：$P(A\\cup B)=P(A)+P(B)-P(A)P(B)=0.5+0.6-0.5\\times 0.6=0.8$。",
            "key": "独立事件并概率：$P(A)+P(B)-P(A)P(B)$"
        },
        {
            "id": "ps-1819-8", "ch": 1, "chCode": "第2章", "paper": p, "paperLabel": pl,
            "origType": "填空题", "t": "填空题", "n": 2, "w": 3,
            "q": "已知随机变量 $X$ 服从泊松分布 $P(2)$，则 $P(X=1)=$ ____。",
            "o": [], "a": ["2e^(-2)", "2e^-2", "2/e^2"],
            "ans": "官方答案：$2e^{-2}$。\n解析：$P(X=1)=\\frac{2^1}{1!}e^{-2}=2e^{-2}$。",
            "key": "泊松分布律：$P(X=k)=\\frac{\\lambda^k}{k!}e^{-\\lambda}$"
        },
        {
            "id": "ps-1819-9", "ch": 3, "chCode": "第4章", "paper": p, "paperLabel": pl,
            "origType": "填空题", "t": "填空题", "n": 3, "w": 3,
            "q": "设 $X\\sim N(0,1),\\;Y\\sim N(2,4)$ 且 $X,Y$ 相互独立，则 $-2X-Y+1$ 服从分布（写出具体分布及其参数）为 ____。",
            "o": [], "a": ["N(-1,8)", "N(-1, 8)"],
            "ans": "官方答案：$N(-1,8)$。\n解析：独立正态变量的线性组合仍服从正态分布。$E(-2X-Y+1)=-2(0)-2+1=-1$；$D(-2X-Y+1)=(-2)^2 D(X)+(-1)^2 D(Y)=4\\times 1+1\\times 4=8$，故服从 $N(-1,8)$。",
            "key": "独立正态线性组合：方差系数平方且恒相加"
        },
        {
            "id": "ps-1819-10", "ch": 4, "chCode": "第6章", "paper": p, "paperLabel": pl,
            "origType": "填空题", "t": "填空题", "n": 4, "w": 3, "ex": True,
            "q": "$X_1,X_2,\\cdots,X_n$ 为正态总体 $N(\\mu,\\sigma^2)$ 的一个样本，则 $Y=\\dfrac{\\sum_{i=1}^n (X_i-\\mu)^2}{\\sigma^2}$ 服从分布（具体分布及其参数）为 ____。",
            "o": [], "a": ["chi^2(n)", "χ²(n)", "χ2(n)", "卡方(n)"],
            "ans": "官方答案：$\\chi^2(n)$。\n解析：每个 $\\frac{X_i-\\mu}{\\sigma}\\stackrel{\\text{i.i.d.}}{\\sim}N(0,1)$，故 $n$ 个独立标准正态变量的平方和服从自由度为 $n$ 的卡方分布 $\\chi^2(n)$。（注意：若把 $\\mu$ 换成 $\\bar{X}$ 则为 $\\chi^2(n-1)$。）",
            "key": "区分自由度：减 $\\mu$ 是 $\\chi^2(n)$，减 $\\bar{X}$ 是 $\\chi^2(n-1)$"
        },
        {
            "id": "ps-1819-11", "ch": 5, "chCode": "第7章", "paper": p, "paperLabel": pl,
            "origType": "填空题", "t": "填空题", "n": 5, "w": 3, "ex": True,
            "q": "总体 $X\\sim U(1,\\theta)$，其中 $\\theta$ 是未知参数，$X_1,X_2,\\cdots,X_n$ 为该总体的一个样本，$\\bar{X}$ 为样本均值，则 $\\theta$ 的一个矩估计量为 ____。",
            "o": [], "a": ["2X̄-1", "2\\bar{X}-1"],
            "ans": "官方答案：$2\\bar{X}-1$（用二阶矩也可得 $\\sqrt{\\frac{12\\sum(X_i-\\bar{X})^2}{n}}+1$，优先写一阶矩最简形式）。\n解析：$X\\sim U(1,\\theta)$ 的期望 $E(X)=\\frac{1+\\theta}{2}$。令 $\\frac{1+\\hat{\\theta}}{2}=\\bar{X}$，解得 $\\hat{\\theta}=2\\bar{X}-1$。",
            "key": "均匀分布一阶矩估计：令 $\\frac{a+b}{2}=\\bar{X}$ 一步反解"
        },
        {
            "id": "ps-1819-12", "ch": 5, "chCode": "第7章", "paper": p, "paperLabel": pl,
            "origType": "填空题", "t": "填空题", "n": 6, "w": 3, "ex": True,
            "q": "总体 $X\\sim N(\\mu,\\sigma^2)$，其中 $\\sigma^2$ 未知，$X_1,X_2,\\cdots,X_n$ 为该总体的一个样本，$\\bar{X}$ 为样本均值，$S^2$ 为样本方差，则 $\\mu$ 的置信度为 $1-\\alpha$ 的置信区间为 ____。",
            "o": [], "a": ["(X̄-t_{α/2}(n-1)S/√n, X̄+t_{α/2}(n-1)S/√n)"],
            "ans": "官方答案：$\\left(\\bar{X}-t_{\\alpha/2}(n-1)\\dfrac{S}{\\sqrt{n}},\\;\\bar{X}+t_{\\alpha/2}(n-1)\\dfrac{S}{\\sqrt{n}}\\right)$。\n解析：正态总体方差未知时用枢轴量 $T=\\frac{\\bar{X}-\\mu}{S/\\sqrt{n}}\\sim t(n-1)$ 构造区间。",
            "key": "方差未知均值置信区间必背公式（自由度 $n-1$）"
        },
        {
            "id": "ps-1819-13", "ch": 0, "chCode": "第1章", "paper": p, "paperLabel": pl,
            "origType": "解答题", "t": "计算与解答题", "n": 1, "w": 10, "ex": True,
            "q": "学生会组织两个科研小组，第一组有 $2$ 人，其中 $1$ 名男生；第二组有 $10$ 人，其中有 $2$ 名男生。\n（1）要派 $1$ 名代表参加会议，每组出 $1$ 人，再从这 $2$ 人中选 $1$ 人，求选出的代表是男生的概率；\n（2）已知选出的参加会议代表是男生，求他来自哪个组的可能性比较大？",
            "o": [], "a": [],
            "ans": "【参考答案与勘误】\n（1）设 $A=$“选出的代表是男生”，$B_1,B_2$ 分别表示“选出的是第一组/第二组的人”。（3 分）\n由题意 $P(B_1)=P(B_2)=\\frac{1}{2}$，$P(A\\mid B_1)=\\frac{1}{2}$，$P(A\\mid B_2)=\\frac{2}{10}=\\frac{1}{5}$。\n由全概率公式：（3 分）\n$$P(A)=P(B_1)P(A\\mid B_1)+P(B_2)P(A\\mid B_2)=\\frac{1}{2}\\times\\frac{1}{2}+\\frac{1}{2}\\times\\frac{2}{10}=\\frac{1}{4}+\\frac{1}{10}=\\frac{7}{20}=0.35$$\n（勘误说明：原参考答案 PDF 此行误印为 $\\frac{2}{7}$，但紧接着第(2)问分母仍按正确的 $\\frac{7}{20}$ 代入。）\n（2）由贝叶斯公式：（4 分）\n$$P(B_1\\mid A)=\\frac{P(B_1)P(A\\mid B_1)}{P(A)}=\\frac{1/4}{7/20}=\\frac{5}{7},\\quad P(B_2\\mid A)=1-\\frac{5}{7}=\\frac{2}{7}$$\n因为 $P(B_1\\mid A)>P(B_2\\mid A)$，故来自第一组的可能性比较大。",
            "key": "全概率 + 贝叶斯比较后验概率大小"
        },
        {
            "id": "ps-1819-14", "ch": 1, "chCode": "第2章", "paper": p, "paperLabel": pl,
            "origType": "解答题", "t": "计算与解答题", "n": 2, "w": 10,
            "q": "随机变量 $X$ 的密度函数为 $f(x)=\\begin{cases}x, & 0\\le x<1\\\\ 2-x, & 1\\le x<2\\\\ 0, & \\text{其他}\\end{cases}$，求：\n（1）$P\\left(\\dfrac{1}{2}<X<\\dfrac{3}{2}\\right)$；\n（2）分布函数 $F(x)$。",
            "o": [], "a": [],
            "ans": "【官方参考答案与评分标准】\n（1）拆段积分（4 分）：\n$$P\\left(\\frac{1}{2}<X<\\frac{3}{2}\\right)=\\int_{1/2}^1 x\\,\\mathrm{d}x+\\int_1^{3/2}(2-x)\\mathrm{d}x=\\frac{3}{8}+\\frac{3}{8}=\\frac{3}{4}$$\n（2）分段求分布函数 $F(x)=\\int_{-\\infty}^x f(t)\\mathrm{d}t$（6 分）：\n- $x<0$：$F(x)=0$；\n- $0\\le x<1$：$F(x)=\\int_0^x t\\,\\mathrm{d}t=\\frac{x^2}{2}$；\n- $1\\le x<2$：$F(x)=\\frac{1}{2}+\\int_1^x (2-t)\\mathrm{d}t=-\\frac{x^2}{2}+2x-1$；\n- $x\\ge 2$：$F(x)=1$。\n汇总：$$F(x)=\\begin{cases}0, & x<0\\\\ x^2/2, & 0\\le x<1\\\\ -x^2/2+2x-1, & 1\\le x<2\\\\ 1, & x\\ge 2\\end{cases}$$",
            "key": "三角分布分段积分：别忘在第二段 $[1,2)$ 加上前一段已累计的 $F(1)=\\frac{1}{2}$"
        },
        {
            "id": "ps-1819-15", "ch": 1, "chCode": "第2章", "paper": p, "paperLabel": pl,
            "origType": "解答题", "t": "计算与解答题", "n": 3, "w": 10,
            "q": "某单位 $8$ 点上班，工作人员甲从家到单位所需时间 $X\\sim N(54.8,\\;100)$（单位：分钟），他每天早上 $7$ 点从家出发，请问：\n（1）某天他上班迟到的概率（参考：$\\Phi(0.52)=0.7,\\;\\Phi(0.26)=0.6$）；\n（2）一周 $5$ 个工作日最多有 $1$ 天迟到的概率。",
            "o": [], "a": [],
            "ans": "【官方参考答案与评分标准】\n（1）7 点出发、8 点上班，路上超过 $60$ 分钟即迟到（5 分）：\n$$p=P(X>60)=1-\\Phi\\left(\\frac{60-54.8}{10}\\right)=1-\\Phi(0.52)=1-0.7=0.3$$\n（2）设 $Y$ 为一周 5 个工作日中迟到的天数，则 $Y\\sim B(5,0.3)$（5 分）：\n$$P(Y\\le 1)=P(Y=0)+P(Y=1)=0.7^5+C_5^1\\cdot 0.3\\cdot 0.7^4=0.16807+0.36015=0.52822$$",
            "key": "正态标准化求单次概率 $p$ + 嵌套二项分布 $B(5,p)$"
        },
        {
            "id": "ps-1819-16", "ch": 3, "chCode": "第4章", "paper": p, "paperLabel": pl,
            "origType": "解答题", "t": "计算与解答题", "n": 4, "w": 10,
            "q": "设随机变量 $X$ 的密度函数为 $f(x)=\\begin{cases}2(1-x), & 0<x<1\\\\ 0, & \\text{其他}\\end{cases}$，求：\n（1）$D(X)$；\n（2）$Y=1-2X$ 的概率密度函数。",
            "o": [], "a": [],
            "ans": "【官方参考答案与评分标准】\n（1）先求 $E(X)$ 与 $E(X^2)$（6 分）：\n$$E(X)=\\int_0^1 2x(1-x)\\mathrm{d}x=\\frac{1}{3},\\quad E(X^2)=\\int_0^1 2x^2(1-x)\\mathrm{d}x=\\frac{1}{6}$$\n$$D(X)=E(X^2)-[E(X)]^2=\\frac{1}{6}-\\frac{1}{9}=\\frac{1}{18}$$\n（2）线性变换 $y=1-2x$ 在 $(0,1)$ 严格递减，值域为 $(-1,1)$，反函数 $h(y)=\\frac{1-y}{2}$，$|h'(y)|=\\frac{1}{2}$（4 分）：\n$$f_Y(y)=f(h(y))|h'(y)|=\\begin{cases}2\\left(1-\\dfrac{1-y}{2}\\right)\\cdot\\dfrac{1}{2}=\\dfrac{1+y}{2}, & -1<y<1\\\\ 0, & \\text{其他}\\end{cases}$$",
            "key": "严格递减变换切记取绝对值 $|h'(y)|=\\frac{1}{2}$ 并正确反求新区间 $(-1,1)$"
        },
        {
            "id": "ps-1819-17", "ch": 2, "chCode": "第3章", "paper": p, "paperLabel": pl,
            "origType": "解答题", "t": "计算与解答题", "n": 5, "w": 8,
            "q": "二维随机变量 $(X,Y)$ 的密度函数为 $f(x,y)=\\begin{cases}\\dfrac{24}{5}y(2-x), & 0\\le x\\le 1,\\;0\\le y\\le x\\\\ 0, & \\text{其他}\\end{cases}$，请判断 $X,Y$ 是否相互独立。",
            "o": [], "a": [],
            "ans": "【参考答案与勘误】\n先求两个边缘密度（画区域 $0\\le y\\le x\\le 1$ 确定积分上下限）：\n- 对 $0\\le x\\le 1$（3 分）：\n$$f_X(x)=\\int_0^x \\frac{24}{5}y(2-x)\\mathrm{d}y=\\frac{12}{5}x^2(2-x)$$\n其他为 $0$。\n- 对 $0\\le y\\le 1$（3 分）：\n$$f_Y(y)=\\int_y^1 \\frac{24}{5}y(2-x)\\mathrm{d}x=\\frac{24}{5}y\\left[2x-\\frac{x^2}{2}\\right]_y^1=\\frac{12}{5}y(3-4y+y^2)$$\n其他为 $0$。（勘误说明：原参考答案 PDF 中此式漏乘了因子 $y$，校验 $\\int_0^1 \\frac{12}{5}y(3-4y+y^2)\\mathrm{d}y=1$，带 $y$ 才是正确密度。）\n因为 $f(x,y)\\ne f_X(x)f_Y(y)$（事实上支撑集为三角形非矩形，已直接预示不独立），所以 $X,Y$ 相互不独立。（2 分）",
            "key": "三角形域 $0\\le y\\le x\\le 1$：求 $f_X$ 对 $y\\in[0,x]$ 积，求 $f_Y$ 对 $x\\in[y,1]$ 积"
        },
        {
            "id": "ps-1819-18", "ch": 5, "chCode": "第7章", "paper": p, "paperLabel": pl,
            "origType": "解答题", "t": "计算与解答题", "n": 6, "w": 8, "ex": True,
            "q": "若总体 $X$ 服从二项分布 $B(N,p)$，其中 $N$ 已知，$X_1,X_2,\\cdots,X_n$ 是总体 $X$ 的一个容量为 $n$ 的样本，求未知参数 $p$ 的最大似然估计量。",
            "o": [], "a": [],
            "ans": "【官方参考答案与评分标准】\n（1）似然函数（2 分）：\n$$L(p)=\\prod_{i=1}^n C_N^{x_i}p^{x_i}(1-p)^{N-x_i}=\\left(\\prod_{i=1}^n C_N^{x_i}\\right)p^{\\sum_{i=1}^n x_i}(1-p)^{Nn-\\sum_{i=1}^n x_i}$$\n（2）取对数似然函数（2 分）：\n$$\\ln L(p)=\\ln\\left(\\prod_{i=1}^n C_N^{x_i}\\right)+\\left(\\sum_{i=1}^n x_i\\right)\\ln p+\\left(Nn-\\sum_{i=1}^n x_i\\right)\\ln(1-p)$$\n（3）对 $p$ 求导并令其等于 $0$（3 分）：\n$$\\frac{\\mathrm{d}\\ln L(p)}{\\mathrm{d}p}=\\frac{\\sum_{i=1}^n x_i}{p}-\\frac{Nn-\\sum_{i=1}^n x_i}{1-p}=0\\implies \\hat{p}=\\frac{\\sum_{i=1}^n x_i}{Nn}=\\frac{\\bar{x}}{N}$$\n（4）写出估计量（1 分）：$p$ 的最大似然估计量为 $\\hat{p}=\\dfrac{\\bar{X}}{N}$。",
            "key": "离散型总体 MLE 直接用分布律连乘；注意区分已知参数 $N$ 与样本量 $n$"
        },
        {
            "id": "ps-1819-19", "ch": 6, "chCode": "第8章", "paper": p, "paperLabel": pl,
            "origType": "解答题", "t": "计算与解答题", "n": 7, "w": 8, "ex": True,
            "q": "某工厂生产正常时排出的污水中动植物油浓度 $X\\sim N(\\mu,\\sigma^2)$，其中 $\\sigma^2$ 为未知参数。今阶段性抽取了 $9$ 个水样，测得其平均浓度为 $10.8\\text{ (mg/L)}$，标准差为 $1.2\\text{ (mg/L)}$。请问是否可以认为工厂正常生产时排出的污水中动植物油浓度均值为 $10\\text{ (mg/L)}$？（$\\alpha=0.05$）\n（参考值：$t_{0.025}(8)=2.306,\\;t_{0.025}(9)=2.262,\\;t_{0.05}(8)=1.86,\\;t_{0.05}(9)=1.833$）",
            "o": [], "a": [],
            "ans": "【官方参考答案与评分标准】\n1. 提出假设（2 分）：$H_0:\\mu=10$ vs $H_1:\\mu\\ne 10$（双侧检验）。\n2. 构造检验统计量（2 分）：方差未知，选用 $T=\\dfrac{\\bar{X}-\\mu_0}{S/\\sqrt{n}}\\sim t(n-1)=t(8)$。\n3. 确定拒绝域与计算观测值（2 分）：\n$$|t|=\\left|\\frac{10.8-10}{1.2/\\sqrt{9}}\\right|=\\frac{0.8}{0.4}=2.0$$\n双侧临界值 $t_{\\alpha/2}(n-1)=t_{0.025}(8)=2.306$。\n4. 统计结论（2 分）：因 $|t|=2<2.306$，接受原假设 $H_0$，即在 $\\alpha=0.05$ 下可以认为工厂正常生产时排出的污水中动植物油浓度均值为 $10\\text{ mg/L}$。",
            "key": "经典双侧 T 检验：警惕干扰值 $t_{0.05}(8)=1.86$（若误查单侧则会错判拒绝！）"
        }
    ]


def build_ex6():
    """第6章课后习题（P148 习题6，共7题）"""
    p, pl = "EX6", "第6章课后习题"
    return [
        {
            "id": "ps-ex6-1", "ch": 4, "chCode": "第6章", "paper": p, "paperLabel": pl,
            "origType": "课后习题", "t": "计算与解答题", "n": 1, "w": 6,
            "q": "在某总体中抽取一个容量为 $5$ 的样本，测得样本值为：$98.5,\\;98.3,\\;99,\\;100.6,\\;95.8$，求其样本均值 $\\bar{x}$ 和样本方差 $s^2$。",
            "o": [], "a": [],
            "ans": "【解答】\n1. 样本均值：\n$$\\bar{x}=\\frac{1}{5}(98.5+98.3+99+100.6+95.8)=\\frac{492.2}{5}=98.44$$\n2. 样本方差（分母为 $n-1=4$）：\n$$s^2=\\frac{1}{5-1}\\sum_{i=1}^5 (x_i-\\bar{x})^2=\\frac{1}{4}(0.06^2+0.14^2+0.56^2+2.16^2+2.64^2)=\\frac{11.972}{4}=2.993$$\n（等价快算公式：$s^2=\\frac{1}{n-1}\\left(\\sum x_i^2-n\\bar{x}^2\\right)$。）",
            "key": "样本方差分母一定是 $n-1$"
        },
        {
            "id": "ps-ex6-2", "ch": 4, "chCode": "第6章", "paper": p, "paperLabel": pl,
            "origType": "课后习题", "t": "计算与解答题", "n": 2, "w": 6,
            "q": "查表计算下列三大抽样分布的上侧分位数：\n（1）$\\chi^2_{0.05}(15),\\;\\chi^2_{0.95}(9),\\;\\chi^2_{0.025}(3)$；\n（2）$t_{0.05}(12),\\;t_{0.025}(2),\\;t_{0.01}(54)$；\n（3）$F_{0.05}(12,15),\\;F_{0.95}(12,15),\\;F_{0.025}(12,15)$。",
            "o": [], "a": [],
            "ans": "【解答】\n（1）$\\chi^2_{0.05}(15)=24.996$，$\\chi^2_{0.95}(9)=3.325$，$\\chi^2_{0.025}(3)=9.348$。\n（2）$t_{0.05}(12)=1.782$，$t_{0.025}(2)=4.303$；当自由度 $n=54>45$ 时用标准正态近似：$t_{0.01}(54)\\approx u_{0.01}=2.326\\approx 2.33$。\n（3）$F_{0.05}(12,15)=2.475$，$F_{0.025}(12,15)=2.963$；利用倒数公式求大 $\\alpha$ 分位数：\n$$F_{0.95}(12,15)=\\frac{1}{F_{0.05}(15,12)}=\\frac{1}{2.617}\\approx 0.3821$$",
            "key": "$n>45$ 时 $t_\\alpha(n)\\approx u_\\alpha$；$F_{1-\\alpha}(n_1,n_2)=1/F_\\alpha(n_2,n_1)$"
        },
        {
            "id": "ps-ex6-3", "ch": 4, "chCode": "第6章", "paper": p, "paperLabel": pl,
            "origType": "课后习题", "t": "计算与解答题", "n": 3, "w": 8,
            "q": "抽水机每天的停机时间服从正态分布 $N(4,\\;0.64)$，求：\n（1）一个月（$30$ 天）每天的平均停机时间在 $1$ 小时至 $5$ 小时之间的概率；\n（2）一个月（$30$ 天）总的停机时间小于 $115$ 小时的概率。",
            "o": [], "a": [],
            "ans": "【解答】\n记每天停机时间为 $X\\sim N(4,\\;0.8^2)$，则 $30$ 天的平均停机时间 $\\bar{X}\\sim N\\left(4,\\;\\frac{0.64}{30}\\right)$，故 $\\frac{\\bar{X}-4}{0.8/\\sqrt{30}}\\sim N(0,1)$。\n（1）\n$$P(1\\le\\bar{X}\\le 5)=\\Phi\\left(\\frac{5-4}{0.8/\\sqrt{30}}\\right)-\\Phi\\left(\\frac{1-4}{0.8/\\sqrt{30}}\\right)=\\Phi(6.85)-\\Phi(-20.54)\\approx 1-0=1$$\n（2）总停机时间 $30\\bar{X}<115\\Leftrightarrow \\bar{X}<\\frac{115}{30}\\approx 3.8333$：\n$$P(30\\bar{X}<115)=\\Phi\\left(\\frac{3.8333-4}{0.8/\\sqrt{30}}\\right)=\\Phi(-1.14)=1-\\Phi(1.14)=1-0.8729=0.1271$$",
            "key": "样本均值抽样分布：$\\bar{X}\\sim N(\\mu,\\sigma^2/n)$，标准化分母是 $\\sigma/\\sqrt{n}$"
        },
        {
            "id": "ps-ex6-4", "ch": 4, "chCode": "第6章", "paper": p, "paperLabel": pl,
            "origType": "课后习题", "t": "计算与解答题", "n": 4, "w": 8, "ex": True,
            "q": "若总体 $X\\sim N(\\mu,\\sigma^2)$，$X_1,X_2,\\cdots,X_n$ 为其简单随机样本，$\\bar{X}$ 为样本均值，$S^2$ 为样本方差。试问：\n（1）统计量 $U=n\\left(\\dfrac{\\bar{X}-\\mu}{\\sigma}\\right)^2$ 服从什么分布？\n（2）统计量 $V=n\\left(\\dfrac{\\bar{X}-\\mu}{S}\\right)^2$ 服从什么分布？",
            "o": [], "a": [],
            "ans": "【解答】\n（1）因为 $\\frac{\\bar{X}-\\mu}{\\sigma/\\sqrt{n}}\\sim N(0,1)$，其平方即 $U=\\left(\\frac{\\bar{X}-\\mu}{\\sigma/\\sqrt{n}}\\right)^2=n\\left(\\frac{\\bar{X}-\\mu}{\\sigma}\\right)^2\\sim\\chi^2(1)$。\n（2）又知 $\\frac{(n-1)S^2}{\\sigma^2}\\sim\\chi^2(n-1)$ 且与 $\\bar{X}$ 相互独立，由 $F$ 分布定义：\n$$V=\\frac{n\\left(\\frac{\\bar{X}-\\mu}{\\sigma}\\right)^2 / 1}{\\frac{(n-1)S^2}{\\sigma^2} / (n-1)}=n\\left(\\frac{\\bar{X}-\\mu}{S}\\right)^2\\sim F(1,\\;n-1)$$\n（另解：$T=\\frac{\\bar{X}-\\mu}{S/\\sqrt{n}}\\sim t(n-1)\\implies V=T^2\\sim F(1,n-1)$。）",
            "key": "核心结论：$T\\sim t(n-1)\\Rightarrow T^2\\sim F(1,n-1)$"
        },
        {
            "id": "ps-ex6-5", "ch": 4, "chCode": "第6章", "paper": p, "paperLabel": pl,
            "origType": "课后习题", "t": "计算与解答题", "n": 5, "w": 8,
            "q": "若 $T\\sim t(n)$，且 $n\\ge 2$，证明：$E(T)=0$。",
            "o": [], "a": [],
            "ans": "【证明】\n$t(n)$ 分布的概率密度为 $f(t)=\\dfrac{\\Gamma\\left(\\frac{n+1}{2}\\right)}{\\sqrt{n\\pi}\\,\\Gamma\\left(\\frac{n}{2}\\right)}\\left(1+\\dfrac{t^2}{n}\\right)^{-\\frac{n+1}{2}}$。\n由于广义积分需先验证绝对收敛（不可直接套有限区间奇偶性）：\n$$\\int_0^{+\\infty}t\\left(1+\\frac{t^2}{n}\\right)^{-\\frac{n+1}{2}}\\mathrm{d}t=\\frac{n}{2}\\int_0^{+\\infty}\\left(1+\\frac{t^2}{n}\\right)^{-\\frac{n+1}{2}}\\mathrm{d}\\left(1+\\frac{t^2}{n}\\right)=\\frac{n}{n-1}<+\\infty\\quad(n\\ge 2)$$\n故 $E(|T|)<+\\infty$，期望绝对收敛存在。再由被积函数 $tf(t)$ 为奇函数（或直接凑微分上下限代入得 $0-0=0$），即得 $E(T)=0$。（注意：当 $n=1$ 时为柯西分布，广义积分发散，期望不存在！）",
            "key": "证明广义积分期望为 0 必须先验证 $n\\ge 2$ 时的绝对收敛性"
        },
        {
            "id": "ps-ex6-6", "ch": 4, "chCode": "第6章", "paper": p, "paperLabel": pl,
            "origType": "课后习题", "t": "计算与解答题", "n": 6, "w": 8, "ex": True,
            "q": "设 $X_1,X_2,\\cdots,X_{10}$ 为来自总体 $X\\sim N(\\mu,\\sigma^2)$ 的一个样本：\n（1）若 $\\mu=0,\\;\\sigma=0.3$，求 $P\\left\\{\\sum_{i=1}^{10}X_i^2>1.44\\right\\}$；\n（2）若 $\\sigma=4$ 而 $\\mu$ 未知，$S^2$ 为样本方差且满足 $P\\{S^2>A\\}=0.1$，求 $A$。\n（参考：$\\chi^2_{0.1}(10)=15.987,\\;\\chi^2_{0.1}(9)=14.684$）",
            "o": [], "a": [],
            "ans": "【解答】\n（1）因为 $X_i\\sim N(0,0.3^2)$ 相互独立，故 $\\sum_{i=1}^{10}\\left(\\frac{X_i}{0.3}\\right)^2=\\frac{1}{0.09}\\sum_{i=1}^{10}X_i^2\\sim\\chi^2(10)$。\n于是：\n$$P\\left\\{\\sum_{i=1}^{10}X_i^2>1.44\\right\\}=P\\left\\{\\chi^2(10)>\\frac{1.44}{0.09}\\right\\}=P\\{\\chi^2(10)>16\\}\\approx P\\{\\chi^2(10)>15.987\\}=0.1$$\n（2）因为 $\\frac{(10-1)S^2}{4^2}=\\frac{9S^2}{16}\\sim\\chi^2(9)$，故：\n$$P\\{S^2>A\\}=P\\left\\{\\frac{9S^2}{16}>\\frac{9A}{16}\\right\\}=0.1\\implies \\frac{9A}{16}=\\chi^2_{0.1}(9)=14.684$$\n解得 $A=\\dfrac{16}{9}\\times 14.684\\approx 26.105$。",
            "key": "同题对比 $\\chi^2(n)$ 与 $\\chi^2(n-1)$ 两大核心卡方定理"
        },
        {
            "id": "ps-ex6-7", "ch": 4, "chCode": "第6章", "paper": p, "paperLabel": pl,
            "origType": "课后习题", "t": "计算与解答题", "n": 7, "w": 8, "ex": True,
            "q": "设某县农民人均收入（单位：万元）服从正态分布 $N(1.5,\\;0.25)$，现随机调查了 $n$ 个人，若这 $n$ 个人的人均收入不超过 $1.6$ 万元的概率至少为 $0.9$，求至少应调查多少人？（参考：$\\Phi(1.28)=0.9$）",
            "o": [], "a": [],
            "ans": "【解答】\n已知总体 $X\\sim N(1.5,\\;0.5^2)$，则样本均值 $\\bar{X}\\sim N\\left(1.5,\\;\\frac{0.25}{n}\\right)$。\n由题意：\n$$P(\\bar{X}\\le 1.6)=P\\left(U\\le \\frac{1.6-1.5}{0.5/\\sqrt{n}}\\right)=\\Phi\\left(\\frac{\\sqrt{n}}{5}\\right)\\ge 0.9$$\n查表得 $\\frac{\\sqrt{n}}{5}\\ge 1.28\\implies \\sqrt{n}\\ge 6.4\\implies n\\ge 40.96$。\n向上取整，至少应调查 $41$ 人。",
            "key": "样本均值概率反求样本量 $n$：切记向上取整！"
        }
    ]


def build_ex7():
    """第7章课后习题（P170 习题7 第1-13题，14-18不在48学时范围内）"""
    p, pl = "EX7", "第7章课后习题"
    return [
        {
            "id": "ps-ex7-1", "ch": 5, "chCode": "第7章", "paper": p, "paperLabel": pl,
            "origType": "课后习题", "t": "计算与解答题", "n": 1, "w": 6,
            "q": "从某地区 $11$ 岁的男小学生中随机抽取 $9$ 人，测得其身高 $X$ 和体重 $Y$ 格式为 $(X,Y)$：$(160,43),(157,40),(153,42),(158,49),(157,45),(154,42),(154,41),(163,46),(154,45)$。用数字特征法分别对身高 $X$ 和体重 $Y$ 的均值和方差进行估计。",
            "o": [], "a": [],
            "ans": "【解答】\n由数字特征法，以样本均值 $\\bar{x}$ 估计总体均值 $\\mu$，以样本方差 $s^2=\\frac{1}{n-1}\\sum(x_i-\\bar{x})^2$ 估计总体方差 $\\sigma^2$：\n- 身高 $X$：$\\hat{\\mu}_1=\\bar{x}=\\frac{1410}{9}\\approx 156.67\\;(\\approx 156.7)$，$\\hat{\\sigma}_1^2=s_1^2=\\frac{1}{8}\\sum_{i=1}^9(x_i-\\bar{x})^2=11$。\n- 体重 $Y$：$\\hat{\\mu}_2=\\bar{y}=\\frac{393}{9}\\approx 43.67\\;(\\approx 43.7)$，$\\hat{\\sigma}_2^2=s_2^2=\\frac{1}{8}\\sum_{i=1}^9(y_i-\\bar{y})^2=8$。",
            "key": "数字特征法：均值用 $\\bar{x}$，方差用 $s^2$（分母 $n-1$）"
        },
        {
            "id": "ps-ex7-2", "ch": 5, "chCode": "第7章", "paper": p, "paperLabel": pl,
            "origType": "课后习题", "t": "计算与解答题", "n": 2, "w": 8,
            "q": "若总体 $X$ 服从参数为 $\\lambda$ 的指数分布，$(X_1,X_2,\\cdots,X_n)$ 是该总体的一个样本，求未知参数 $\\lambda$ 的一个矩估计量。",
            "o": [], "a": [],
            "ans": "【解答】\n- 【解法 1（一阶原点矩，推荐）】：总体一阶原点矩 $E(X)=\\frac{1}{\\lambda}$，令 $\\frac{1}{\\hat{\\lambda}}=\\bar{X}$，得 $\\hat{\\lambda}=\\dfrac{1}{\\bar{X}}$。\n- 【解法 2（二阶中心矩）】：总体方差 $D(X)=\\frac{1}{\\lambda^2}$，令 $\\frac{1}{\\hat{\\lambda}^2}=B_2=\\frac{1}{n}\\sum_{i=1}^n(X_i-\\bar{X})^2$，得 $\\hat{\\lambda}=\\sqrt{\\dfrac{n}{\\sum_{i=1}^n(X_i-\\bar{X})^2}}$。\n（注：矩估计不唯一，考试优先取最低阶、形式最简的一阶矩估计 $\\hat{\\lambda}=1/\\bar{X}$。）",
            "key": "指数分布 $E(X)=1/\\lambda\\implies\\hat{\\lambda}=1/\\bar{X}$"
        },
        {
            "id": "ps-ex7-3", "ch": 5, "chCode": "第7章", "paper": p, "paperLabel": pl,
            "origType": "课后习题", "t": "计算与解答题", "n": 3, "w": 8, "ex": True,
            "q": "若总体 $X$ 服从几何分布 $P\\{X=k\\}=(1-p)^{k-1}p\\;(0<p<1,\\;k=1,2,\\cdots)$，$X_1,X_2,\\cdots,X_n$ 是总体 $X$ 的一个容量为 $n$ 的样本，求未知参数 $p$ 的矩估计量和最大似然估计量。",
            "o": [], "a": [],
            "ans": "【解答】\n1. 【矩估计】：几何分布 $E(X)=\\frac{1}{p}$，令 $\\frac{1}{\\hat{p}}=\\bar{X}$，得 $\\hat{p}=\\dfrac{1}{\\bar{X}}$。\n2. 【最大似然估计】：\n似然函数 $L(p)=\\prod_{i=1}^n (1-p)^{x_i-1}p=p^n(1-p)^{\\sum_{i=1}^n x_i - n}$。\n取对数：$\\ln L(p)=n\\ln p+\\left(\\sum_{i=1}^n x_i - n\\right)\\ln(1-p)$。\n求导令 $0$：\n$$\\frac{\\mathrm{d}\\ln L(p)}{\\mathrm{d}p}=\\frac{n}{p}-\\frac{\\sum x_i - n}{1-p}=0\\implies n(1-p)=p\\left(\\sum x_i-n\\right)\\implies p=\\frac{n}{\\sum x_i}=\\frac{1}{\\bar{x}}$$\n故最大似然估计量为 $\\hat{p}=\\dfrac{1}{\\bar{X}}$。",
            "key": "几何分布 $E(X)=1/p$，矩估计与 MLE 均为 $1/\\bar{X}$"
        },
        {
            "id": "ps-ex7-4", "ch": 5, "chCode": "第7章", "paper": p, "paperLabel": pl,
            "origType": "课后习题", "t": "计算与解答题", "n": 4, "w": 8,
            "q": "若总体 $X$ 服从二项分布 $B(N,p)$，其中 $N$ 已知，$X_1,X_2,\\cdots,X_n$ 是总体 $X$ 的一个容量为 $n$ 的样本，求未知参数 $p$ 的矩估计量和最大似然估计量。",
            "o": [], "a": [],
            "ans": "【解答】\n1. 【矩估计】：$E(X)=Np$，令 $N\\hat{p}=\\bar{X}$，得矩估计量 $\\hat{p}=\\dfrac{\\bar{X}}{N}$。\n2. 【最大似然估计】：\n$L(p)=\\left(\\prod_{i=1}^n C_N^{x_i}\\right)p^{\\sum x_i}(1-p)^{Nn-\\sum x_i}$，取对数求导：\n$$\\frac{\\mathrm{d}\\ln L(p)}{\\mathrm{d}p}=\\frac{\\sum x_i}{p}-\\frac{Nn-\\sum x_i}{1-p}=0\\implies \\hat{p}=\\frac{\\sum x_i}{Nn}=\\frac{\\bar{x}}{N}$$\n故最大似然估计量为 $\\hat{p}=\\dfrac{\\bar{X}}{N}$。（注：本题即 2018-2019 期末解答第 6 题原题母题！）",
            "key": "二项分布 $B(N,p)$ 的矩估计与 MLE 均为 $\\bar{X}/N$"
        },
        {
            "id": "ps-ex7-5", "ch": 5, "chCode": "第7章", "paper": p, "paperLabel": pl,
            "origType": "课后习题", "t": "计算与解答题", "n": 5, "w": 10, "ex": True,
            "q": "设 $X_1,X_2,\\cdots,X_n$ 是从总体 $X$ 抽得的简单随机样本，总体 $X$ 的概率密度函数为 $p(x;\\theta)=\\begin{cases}\\theta x^{\\theta-1}, & 0<x<1\\\\ 0, & \\text{其他}\\end{cases}$，其中 $\\theta>0$ 是未知参数，试用矩估计法和最大似然法估计参数 $\\theta$。",
            "o": [], "a": [],
            "ans": "【解答】\n1. 【矩估计】：\n$$E(X)=\\int_0^1 x\\cdot\\theta x^{\\theta-1}\\mathrm{d}x=\\frac{\\theta}{\\theta+1}$$\n令 $\\frac{\\hat{\\theta}}{\\hat{\\theta}+1}=\\bar{X}$，解得矩估计量 $\\hat{\\theta}=\\dfrac{\\bar{X}}{1-\\bar{X}}$。\n2. 【最大似然估计】：\n$$L(\\theta)=\\prod_{i=1}^n \\theta x_i^{\\theta-1}=\\theta^n\\left(\\prod_{i=1}^n x_i\\right)^{\\theta-1}$$\n取对数：$\\ln L(\\theta)=n\\ln\\theta+(\\theta-1)\\sum_{i=1}^n \\ln x_i$。\n求导令 $0$：$\\dfrac{n}{\\theta}+\\sum_{i=1}^n\\ln x_i=0\\implies \\hat{\\theta}=\\dfrac{-n}{\\sum_{i=1}^n \\ln X_i}$。（因 $0<X_i<1$，故 $\\ln X_i<0$，分子分母同负得正。）",
            "key": "高频考题！矩估计 $\\frac{\\bar{X}}{1-\\bar{X}}$ 与 MLE $\\frac{-n}{\\sum\\ln X_i}$ 形式不同，务必分清"
        },
        {
            "id": "ps-ex7-6", "ch": 5, "chCode": "第7章", "paper": p, "paperLabel": pl,
            "origType": "课后习题", "t": "计算与解答题", "n": 6, "w": 8,
            "q": "设 $X_1,X_2,\\cdots,X_n$ 是从总体 $X$ 抽得的简单随机样本，总体 $X$ 的概率密度函数为 $p(x;\\theta)=\\begin{cases}\\dfrac{1}{\\theta}e^{-\\frac{x}{\\theta}}, & x>0\\\\ 0, & \\text{其他}\\end{cases}\\;(\\theta>0)$，试用最大似然法估计参数 $\\theta$。",
            "o": [], "a": [],
            "ans": "【解答】\n似然函数：$L(\\theta)=\\prod_{i=1}^n \\frac{1}{\\theta}e^{-x_i/\\theta}=\\frac{1}{\\theta^n}e^{-\\frac{1}{\\theta}\\sum_{i=1}^n x_i}$。\n取对数：$\\ln L(\\theta)=-n\\ln\\theta-\\frac{1}{\\theta}\\sum_{i=1}^n x_i$。\n求导令 $0$：\n$$\\frac{\\mathrm{d}\\ln L(\\theta)}{\\mathrm{d}\\theta}=-\\frac{n}{\\theta}+\\frac{\\sum_{i=1}^n x_i}{\\theta^2}=0\\implies \\hat{\\theta}=\\frac{1}{n}\\sum_{i=1}^n x_i=\\bar{x}$$\n故最大似然估计量为 $\\hat{\\theta}=\\bar{X}$。",
            "key": "尺度参数化指数分布 $\\frac{1}{\\theta}e^{-x/\\theta}$ 的 MLE 为 $\\bar{X}$"
        },
        {
            "id": "ps-ex7-7", "ch": 5, "chCode": "第7章", "paper": p, "paperLabel": pl,
            "origType": "课后习题", "t": "计算与解答题", "n": 7, "w": 8, "ex": True,
            "q": "设总体 $X\\sim N(\\mu,1)$，$X_1,X_2,X_3$ 为其一个样本，说明下列三个统计量中哪些是 $\\mu$ 的无偏估计量，并说明无偏估计中哪个更有效：\n（1）$\\hat{\\mu}_1=\\dfrac{1}{5}X_1+\\dfrac{3}{10}X_2+\\dfrac{1}{2}X_3$；\n（2）$\\hat{\\mu}_2=\\dfrac{1}{3}X_1+\\dfrac{1}{4}X_2+\\dfrac{5}{12}X_3$；\n（3）$\\hat{\\mu}_3=\\dfrac{1}{3}X_1+\\dfrac{1}{5}X_2+\\dfrac{1}{12}X_3$。",
            "o": [], "a": [],
            "ans": "【解答】\n1. 【检验无偏性】（计算各自期望）：\n- $E(\\hat{\\mu}_1)=\\left(\\frac{1}{5}+\\frac{3}{10}+\\frac{1}{2}\\right)\\mu=\\mu$（无偏）\n- $E(\\hat{\\mu}_2)=\\left(\\frac{1}{3}+\\frac{1}{4}+\\frac{5}{12}\\right)\\mu=\\mu$（无偏）\n- $E(\\hat{\\mu}_3)=\\left(\\frac{1}{3}+\\frac{1}{5}+\\frac{1}{12}\\right)\\mu=\\frac{37}{60}\\mu\\ne\\mu$（有偏，直接排除）\n故 $\\hat{\\mu}_1,\\;\\hat{\\mu}_2$ 是 $\\mu$ 的无偏估计量。\n2. 【比较有效性】（计算无偏估计的方差，这里 $\\sigma^2=1$）：\n- $D(\\hat{\\mu}_1)=\\left(\\frac{1}{5}\\right)^2+\\left(\\frac{3}{10}\\right)^2+\\left(\\frac{1}{2}\\right)^2=\\frac{19}{50}=0.38$\n- $D(\\hat{\\mu}_2)=\\left(\\frac{1}{3}\\right)^2+\\left(\\frac{1}{4}\\right)^2+\\left(\\frac{5}{12}\\right)^2=\\frac{25}{72}\\approx 0.3472$\n因 $D(\\hat{\\mu}_2)<D(\\hat{\\mu}_1)$，故 $\\hat{\\mu}_2$ 比 $\\hat{\\mu}_1$ 更有效。",
            "key": "线性估计量无偏条件：系数和 $=1$；越均匀（越接近 $\\frac{1}{n}$）方差越小越有效"
        },
        {
            "id": "ps-ex7-8", "ch": 5, "chCode": "第7章", "paper": p, "paperLabel": pl,
            "origType": "课后习题", "t": "计算与解答题", "n": 8, "w": 8,
            "q": "设某种水稻的亩产量服从正态分布 $N(\\mu,\\sigma^2)$，随机抽取 $9$ 亩试验田，测得亩产量（单位：千克）如下：$510,485,505,505,490,495,520,515,490$。试求均值 $\\mu$ 置信度为 $99\\%$ 的置信区间。（参考：$t_{0.005}(8)=3.355$）",
            "o": [], "a": [],
            "ans": "【解答】\n计算样本值：$n=9$，$\\bar{x}=\\frac{4515}{9}=501.67$，$s^2=150$（$s=\\sqrt{150}\\approx 12.247$）。\n方差 $\\sigma^2$ 未知，均值 $\\mu$ 的 $1-\\alpha$ 置信区间为：\n$$\\left[\\bar{X}-t_{\\alpha/2}(n-1)\\frac{S}{\\sqrt{n}},\\;\\bar{X}+t_{\\alpha/2}(n-1)\\frac{S}{\\sqrt{n}}\\right]$$\n查得 $t_{0.005}(8)=3.355$，半宽 $=3.355\\times\\frac{\\sqrt{150}}{3}\\approx 13.70$。\n故 $\\mu$ 的 $99\\%$ 置信区间为 $[488.0,\\;515.4]$。",
            "key": "99% 置信度查双侧 $t_{0.005}(n-1)$"
        },
        {
            "id": "ps-ex7-9", "ch": 5, "chCode": "第7章", "paper": p, "paperLabel": pl,
            "origType": "课后习题", "t": "计算与解答题", "n": 9, "w": 10, "ex": True,
            "q": "设某种电子管的使用寿命服从正态分布，从中随机抽取 $16$ 个进行检验，得平均使用寿命为 $1950$ 小时，标准差 $s=300$ 小时，试分别求：\n（1）整批电子管平均使用寿命的置信度为 $95\\%$ 的置信区间；\n（2）使用寿命的标准差的置信度为 $95\\%$ 的置信区间。\n（参考：$t_{0.025}(15)=2.131,\\;\\chi^2_{0.025}(15)=27.488,\\;\\chi^2_{0.975}(15)=6.262$）",
            "o": [], "a": [],
            "ans": "【解答】\n已知 $n=16,\\;\\bar{x}=1950,\\;s=300,\\;\\alpha=0.05$。\n（1）方差未知，均值 $\\mu$ 的 $95\\%$ 置信区间：\n$$\\left[\\bar{x}-t_{0.025}(15)\\frac{s}{\\sqrt{16}},\\;\\bar{x}+t_{0.025}(15)\\frac{s}{\\sqrt{16}}\\right]=\\left[1950-2.131\\times 75,\\;1950+2.131\\times 75\\right]=[1790.175,\\;2109.825]$$\n（2）均值未知，先求方差 $\\sigma^2$ 的 $95\\%$ 置信区间：\n$$\\left[\\frac{(n-1)s^2}{\\chi^2_{0.025}(15)},\\;\\frac{(n-1)s^2}{\\chi^2_{0.975}(15)}\\right]=\\left[\\frac{15\\times 300^2}{27.488},\\;\\frac{15\\times 300^2}{6.262}\\right]=[49112.34,\\;215586.07]$$\n两端开算术平方根，得标准差 $\\sigma$ 的 $95\\%$ 置信区间为 $[221.61,\\;464.31]$。",
            "key": "一题双考均值 T 区间与方差/标准差 $\\chi^2$ 区间（标准差别忘最后开根号！）"
        },
        {
            "id": "ps-ex7-10", "ch": 5, "chCode": "第7章", "paper": p, "paperLabel": pl,
            "origType": "课后习题", "t": "计算与解答题", "n": 10, "w": 8, "ex": True,
            "q": "设总体 $X\\sim N(\\mu,\\;100)$，若置信度为 $95\\%$ 时，$\\mu$ 的置信区间长度不超过 $5$，则样本容量 $n$ 至少为多少？若置信度为 $99\\%$，样本容量 $n$ 至少为多少？（参考：$u_{0.025}=1.96,\\;u_{0.005}=2.576$）",
            "o": [], "a": [],
            "ans": "【解答】\n方差 $\\sigma^2=100$ 已知（$\\sigma=10$），均值 $\\mu$ 的置信区间长度为 $L=2u_{\\alpha/2}\\dfrac{\\sigma}{\\sqrt{n}}=\\dfrac{20u_{\\alpha/2}}{\\sqrt{n}}$。\n（1）$95\\%$ 置信度：$u_{0.025}=1.96$，由 $\\frac{20\\times 1.96}{\\sqrt{n}}\\le 5\\implies n\\ge 61.4656$，故至少取 $n=62$。\n（2）$99\\%$ 置信度：按教材 $u_{0.005}=2.57$ 得 $n\\ge 105.68\\Rightarrow 106$（按精确值 $2.576$ 得 $n\\ge 106.17\\Rightarrow 107$，考试以题目所给分位表为准）。",
            "key": "区间长度是 $2$ 倍半宽：$L=2u_{\\alpha/2}\\sigma/\\sqrt{n}$"
        },
        {
            "id": "ps-ex7-11", "ch": 5, "chCode": "第7章", "paper": p, "paperLabel": pl,
            "origType": "课后习题", "t": "计算与解答题", "n": 11, "w": 8,
            "q": "假设某地旅游者的消费额 $X$ 服从正态分布 $N(\\mu,\\sigma^2)$，且标准差 $\\sigma=500$ 元，$\\mu$ 未知。今要对该地旅游者的平均消费额 $\\mu$ 加以估计，为了能以 $95\\%$ 的置信度相信这种估计绝对误差小于 $50$ 元，问至少要调查多少名游客？（参考：$u_{0.025}=1.96$）",
            "o": [], "a": [],
            "ans": "【解答】\n绝对误差上界即置信区间半宽：$u_{\\alpha/2}\\dfrac{\\sigma}{\\sqrt{n}}<50$。\n代入 $\\sigma=500,\\;u_{0.025}=1.96$：\n$$1.96\\times\\frac{500}{\\sqrt{n}}<50\\implies \\sqrt{n}>19.6\\implies n>384.16$$\n向上取整，至少要调查 $385$ 名游客。",
            "key": "区分“绝对误差（半宽）”与“区间长度（全宽 = 2 × 半宽）”"
        },
        {
            "id": "ps-ex7-12", "ch": 5, "chCode": "第7章", "paper": p, "paperLabel": pl,
            "origType": "课后习题", "t": "计算与解答题", "n": 12, "w": 8,
            "q": "已知某种果树产量服从正态分布 $N(218,\\;\\sigma^2)$，随机抽取 $6$ 棵测得产量（单位：公斤）：$221,191,202,205,256,236$。试以 $95\\%$ 的置信度估计果树产量的方差 $\\sigma^2$。（参考：$\\chi^2_{0.025}(6)=14.449,\\;\\chi^2_{0.975}(6)=1.237$）",
            "o": [], "a": [],
            "ans": "【解答】\n总体均值 $\\mu=218$ 已知，用 $\\frac{\\sum(X_i-\\mu)^2}{\\sigma^2}\\sim\\chi^2(n)$（自由度为 $n=6$！）构造方差置信区间：\n$$\\left[\\frac{\\sum_{i=1}^6(x_i-218)^2}{\\chi^2_{0.025}(6)},\\;\\frac{\\sum_{i=1}^6(x_i-218)^2}{\\chi^2_{0.975}(6)}\\right]$$\n计算 $\\sum_{i=1}^6(x_i-218)^2=3^2+(-27)^2+(-16)^2+(-13)^2+38^2+18^2=2931$。\n代入查表值，得 $\\sigma^2$ 的 $95\\%$ 置信区间为 $\\left[\\frac{2931}{14.449},\\;\\frac{2931}{1.237}\\right]=[202.85,\\;2369.44]$。",
            "key": "均值已知求方差区间：自由度是 $n$ 而非 $n-1$，分子是 $\\sum(x_i-\\mu)^2$"
        },
        {
            "id": "ps-ex7-13", "ch": 5, "chCode": "第7章", "paper": p, "paperLabel": pl,
            "origType": "课后习题", "t": "计算与解答题", "n": 13, "w": 8,
            "q": "已知某种木材横纹抗压力的实验值服从正态分布，对 $10$ 个试件做横纹抗压力试验得到数据如下（单位：$\\text{kg/cm}^2$）：$482,493,457,510,446,435,418,394,496,480$。试以 $95\\%$ 的置信度对该木材横纹抗压力的方差进行区间估计。（参考：$\\chi^2_{0.025}(9)=19.023,\\;\\chi^2_{0.975}(9)=2.700$）",
            "o": [], "a": [],
            "ans": "【解答】\n均值 $\\mu$ 未知，$n=10$，自由度 $n-1=9$，方差 $\\sigma^2$ 的 $95\\%$ 置信区间为：\n$$\\left[\\frac{(n-1)s^2}{\\chi^2_{0.025}(9)},\\;\\frac{(n-1)s^2}{\\chi^2_{0.975}(9)}\\right]$$\n计算样本方差 $s^2=1411.878$，$(n-1)s^2=12706.9$。\n代入得方差的 $95\\%$ 置信区间为 $[667.98,\\;4706.26]$。（注：教材原书数据含 $471$ 漏 $480$ 时 $s^2=1382$，按题干实际 10 数算得 $1411.878$。）",
            "key": "均值未知求方差区间：自由度 $n-1$，分子 $(n-1)s^2$"
        }
    ]


def build_ex8():
    """第8章课后习题（P193 习题8 第1-8题，9-11不在48学时范围内）"""
    p, pl = "EX8", "第8章课后习题"
    return [
        {
            "id": "ps-ex8-1", "ch": 6, "chCode": "第8章", "paper": p, "paperLabel": pl,
            "origType": "课后习题", "t": "计算与解答题", "n": 1, "w": 8, "ex": True,
            "q": "某公司用包装机包装肥料，正常工作时包装量 $X\\sim N(500,\\;2^2)$（单位：$\\text{g}$）。某天开工后任取 $9$ 袋称重：$505,499,502,506,498,498,497,510,503$。假设总体标准差不变（$\\sigma=2$），试问这天包装机工作是否正常（$\\alpha=0.05$）？（参考：$u_{0.025}=1.96$）",
            "o": [], "a": [],
            "ans": "【解答】\n总体方差 $\\sigma^2=4$ 已知，检验均值是否仍为 $500$（双侧 $U$ 检验）：\n1. $H_0:\\mu=500,\\;H_1:\\mu\\ne 500$。\n2. 检验统计量 $U=\\dfrac{\\bar{X}-500}{2/\\sqrt{9}}\\sim N(0,1)$，拒绝域 $|U|\\ge u_{0.025}=1.96$。\n3. 算得 $\\bar{x}=502$，观测值 $u=\\dfrac{502-500}{2/3}=3$。\n4. 因 $|u|=3>1.96$，拒绝 $H_0$，认为这天包装机工作不正常。",
            "key": "单正态 $\\sigma$ 已知双侧 $U$ 检验标准范式"
        },
        {
            "id": "ps-ex8-2", "ch": 6, "chCode": "第8章", "paper": p, "paperLabel": pl,
            "origType": "课后习题", "t": "计算与解答题", "n": 2, "w": 8, "ex": True,
            "q": "某批农药的 $5$ 个样本中的含磷量（%）分别为：$3.25,\\;3.27,\\;3.24,\\;3.26,\\;3.24$。设测定值总体服从正态分布，问在 $\\alpha=0.01$ 下，能否认为这批农药含磷量的均值为 $3.25$？（参考：$t_{0.005}(4)=4.604$）",
            "o": [], "a": [],
            "ans": "【解答】\n方差未知，采用双侧 $T$ 检验：\n1. $H_0:\\mu=3.25,\\;H_1:\\mu\\ne 3.25$。\n2. 检验统计量 $T=\\dfrac{\\bar{X}-3.25}{S/\\sqrt{5}}\\sim t(4)$，拒绝域 $|T|\\ge t_{0.005}(4)=4.604$。\n3. 算得 $\\bar{x}=3.252,\\;s\\approx 0.01304$，观测值 $t=\\dfrac{3.252-3.25}{0.01304/\\sqrt{5}}\\approx 0.343$（注：原解答 PDF 中误算为 $1.491$，按准确值 $0.343$ 亦远小于临界值）。\n4. 因 $|t|<4.604$，接受 $H_0$，可以认为这批农药含磷量的均值为 $3.25\\%$。",
            "key": "方差未知小样本双侧 $T$ 检验，自由度 $n-1=4$"
        },
        {
            "id": "ps-ex8-3", "ch": 6, "chCode": "第8章", "paper": p, "paperLabel": pl,
            "origType": "课后习题", "t": "计算与解答题", "n": 3, "w": 8, "ex": True,
            "q": "从过去的资料知道某城市高中男生的身高服从正态分布，平均值为 $1.67\\text{ m}$，标准差为 $\\sigma=0.10\\text{ m}$。现在抽查了 $100$ 名高中男生，测得平均身高 $\\bar{x}=1.69\\text{ m}$。如果标准差没有变化，能否认为现在男生身高有显著增高（$\\alpha=0.05$）？（参考：$u_{0.05}=1.645$）",
            "o": [], "a": [],
            "ans": "【解答】\n方差已知，判断身高是否比过去显著增加，用右侧 $U$ 检验：\n1. $H_0:\\mu\\le 1.67$（或 $\\mu=1.67$），$H_1:\\mu>1.67$。\n2. 检验统计量 $U=\\dfrac{\\bar{X}-1.67}{0.10/\\sqrt{100}}\\sim N(0,1)$，拒绝域 $U\\ge u_{0.05}=1.645$。\n3. 观测值 $u=\\dfrac{1.69-1.67}{0.01}=2.0$。\n4. 因 $u=2>1.645$，拒绝 $H_0$，认为现在男生身高有显著增高。",
            "key": "单侧右侧 $U$ 检验：查 $u_\\alpha=u_{0.05}=1.645$（不是 $1.96$）"
        },
        {
            "id": "ps-ex8-4", "ch": 6, "chCode": "第8章", "paper": p, "paperLabel": pl,
            "origType": "课后习题", "t": "计算与解答题", "n": 4, "w": 8, "ex": True,
            "q": "在原木中抽出 $100$ 根，测其直径得到样本均值 $\\bar{x}=11.2\\text{ cm}$，标准差 $s=2.6\\text{ cm}$。问能否认为该批原木的平均直径不低于 $12\\text{ cm}$（$\\alpha=0.05$）？（参考：$t_{0.05}(99)\\approx u_{0.05}=1.645$）",
            "o": [], "a": [],
            "ans": "【解答】\n方差未知，检验均值是否“不低于 $12$”（左侧 $T$ 检验）：\n1. $H_0:\\mu\\ge 12,\\;H_1:\\mu<12$。\n2. 检验统计量 $T=\\dfrac{\\bar{X}-12}{S/\\sqrt{100}}\\sim t(99)$，拒绝域 $T\\le -t_{0.05}(99)\\approx -1.645$。\n3. 观测值 $t=\\dfrac{11.2-12}{2.6/10}=-3.077$。\n4. 因 $t=-3.077<-1.645$，拒绝 $H_0$，不能认为平均直径不低于 $12\\text{ cm}$（即显著低于 $12\\text{ cm}$）。",
            "key": "“不低于”放在 $H_0$（带等号），备择 $H_1:\\mu<\\mu_0$ 为左侧检验"
        },
        {
            "id": "ps-ex8-5", "ch": 6, "chCode": "第8章", "paper": p, "paperLabel": pl,
            "origType": "课后习题", "t": "计算与解答题", "n": 5, "w": 8, "ex": True,
            "q": "现有种植的一批某品种葡萄，其单串重量服从正态分布 $N(450,\\;70^2)$。现随机采摘 $9$ 串称重（单位：克）：$424,497,582,463,503,430,481,402,389$。问在检验水平 $\\alpha=0.05$ 下，能否认为该批葡萄的方差未发生变化？（参考：$\\chi^2_{0.975}(9)=2.700,\\;\\chi^2_{0.025}(9)=19.023$）",
            "o": [], "a": [],
            "ans": "【解答】\n总体均值 $\\mu=450$ 已知，检验方差是否变化，采用双侧 $\\chi^2$ 检验：\n1. $H_0:\\sigma^2=70^2,\\;H_1:\\sigma^2\\ne 70^2$。\n2. 检验统计量 $\\chi^2=\\dfrac{\\sum_{i=1}^9(X_i-450)^2}{70^2}\\sim\\chi^2(9)$，拒绝域 $\\chi^2\\le\\chi^2_{0.975}(9)=2.700$ 或 $\\chi^2\\ge\\chi^2_{0.025}(9)=19.023$。\n3. 算得 $\\sum_{i=1}^9(x_i-450)^2=30673$，观测值 $\\chi^2=\\frac{30673}{4900}\\approx 6.260$。\n4. 因 $2.700<6.260<19.023$，接受 $H_0$，认为该批葡萄的方差未发生变化。",
            "key": "$\\mu$ 已知检验方差：统计量自由度为 $n$（而非 $n-1$）"
        },
        {
            "id": "ps-ex8-6", "ch": 6, "chCode": "第8章", "paper": p, "paperLabel": pl,
            "origType": "课后习题", "t": "计算与解答题", "n": 6, "w": 8,
            "q": "某品种水稻的亩产量服从 $N(320,\\;40^2)$，现随机抽取 $8$ 亩测得亩产量：$309,321,278,289,367,342,314,335$。能否在检验水平 $\\alpha=0.05$ 下，认为该水稻亩产量的方差变小了？（参考：$\\chi^2_{0.95}(8)=2.733$）",
            "o": [], "a": [],
            "ans": "【解答】\n均值 $\\mu=320$ 已知，检验方差是否“变小”，用左侧 $\\chi^2$ 检验：\n1. $H_0:\\sigma^2\\ge 40^2$（或 $\\sigma^2=40^2$），$H_1:\\sigma^2<40^2$。\n2. 检验统计量 $\\chi^2=\\dfrac{\\sum_{i=1}^8(X_i-320)^2}{40^2}\\sim\\chi^2(8)$，左侧拒绝域 $\\chi^2\\le\\chi^2_{1-\\alpha}(8)=\\chi^2_{0.95}(8)=2.733$。\n3. 算得 $\\sum_{i=1}^8(x_i-320)^2=5801$，观测值 $\\chi^2=\\frac{5801}{1600}\\approx 3.626$。\n4. 因 $3.626>2.733$，接受 $H_0$，不能认为方差变小。",
            "key": "左侧 $\\chi^2$ 检验拒绝域：$\\chi^2\\le\\chi^2_{1-\\alpha}$"
        },
        {
            "id": "ps-ex8-7", "ch": 6, "chCode": "第8章", "paper": p, "paperLabel": pl,
            "origType": "课后习题", "t": "计算与解答题", "n": 7, "w": 8, "ex": True,
            "q": "某炼铁厂的铁水含碳量 $X$ 在正常情况下服从正态分布，现对工艺进行了改进，抽取 $5$ 炉铁水测得含碳量如下：$4.421,\\;4.052,\\;4.357,\\;4.287,\\;4.683$。据此是否可认为新工艺炼出的铁水含碳量的方差仍为 $0.108^2$（$\\alpha=0.05$）？（参考：$\\chi^2_{0.975}(4)=0.484,\\;\\chi^2_{0.025}(4)=11.143$）",
            "o": [], "a": [],
            "ans": "【解答】\n总体均值 $\\mu$ 未知，采用双侧 $\\chi^2$ 检验（自由度 $n-1=4$）：\n1. $H_0:\\sigma^2=0.108^2,\\;H_1:\\sigma^2\\ne 0.108^2$。\n2. 检验统计量 $\\chi^2=\\dfrac{(n-1)S^2}{\\sigma_0^2}\\sim\\chi^2(4)$，拒绝域 $\\chi^2\\le 0.484$ 或 $\\chi^2\\ge 11.143$。\n3. 算得样本方差 $s^2\\approx 0.05206$，观测值 $\\chi^2=\\dfrac{4\\times 0.05206}{0.108^2}\\approx 17.85$（保留 3 位 $s^2=0.052$ 时得 $17.833$）。\n4. 因 $\\chi^2>11.143$，拒绝 $H_0$，认为新工艺铁水含碳量的方差不再是 $0.108^2$。",
            "key": "课件 8.2-1 例4 同款原题！$\\mu$ 未知自由度为 $n-1=4$"
        },
        {
            "id": "ps-ex8-8", "ch": 6, "chCode": "第8章", "paper": p, "paperLabel": pl,
            "origType": "课后习题", "t": "计算与解答题", "n": 8, "w": 8,
            "q": "某工厂生产一批产品，质量要求：当次品率 $p\\le 0.05$ 时，产品才能出厂。今从生产出的产品中随机抽查 $100$ 件，发现 $8$ 个次品，试问这批产品是否可以出厂（$\\alpha=0.05$）？（参考：$u_{0.05}=1.645$）",
            "o": [], "a": [],
            "ans": "【解答】\n记 $100$ 件产品中次品数为 $X\\sim B(100,p)$，$n=100$ 较大，可用正态近似作右侧 $U$ 检验：\n1. $H_0:p\\le 0.05,\\;H_1:p>0.05$。\n2. 当 $p_0=0.05$ 时，近似统计量 $U=\\dfrac{X-np_0}{\\sqrt{np_0(1-p_0)}}\\approx N(0,1)$，拒绝域 $U\\ge u_{0.05}=1.645$。\n3. 代入 $x=8,\\;np_0=5$：观测值 $u=\\dfrac{8-5}{\\sqrt{100\\times 0.05\\times 0.95}}=\\dfrac{3}{\\sqrt{4.75}}\\approx 1.376$。\n4. 因 $u=1.376<1.645$，接受 $H_0$，没有充分证据表明次品率超标，允许出厂。",
            "key": "大样本比率 $p$ 近似 $U$ 检验：$U=\\frac{X-np_0}{\\sqrt{np_0(1-p_0)}}$"
        }
    ]


def build_reused_prob_ch1_4(base_prob):
    # Only reuse Ch 1-4 official past papers; strictly exclude Electronic Info exclusive homework (HW1-HW4)
    reused = []
    for q in base_prob["questions"]:
        paper = str(q.get("paper") or "")
        if q["ch"] <= 3 and not re.match(r"^HW\d+$", paper, re.IGNORECASE):
            nq = dict(q)
            nq["id"] = q["id"].replace("prob-", "ps-", 1) if q["id"].startswith("prob-") else "ps-" + q["id"]
            reused.append(nq)
    return reused


def build_cards(base_prob):
    # Filter out Ch5 CLT/Chebyshev cards from base_prob (keep Ch1-4 cards), then add 30 Ch6-8 cards
    ch1_4_cards = [
        c for c in base_prob["cards"]
        if not any(k in (c.get("cat", "") + c.get("ask", "")) for k in ["中心极限定理", "切比雪夫", "大数定律", "独立同分布 CLT", "棣莫弗"])
    ]
    stat_cards = [
        {"cat": "第6章 · 样本与统计量", "ask": "简单随机样本的两大定义特征与统计量的要求", "back": "① 代表性：$X_1,\\dots,X_n$ 均与总体同分布；② 独立性：$X_1,\\dots,X_n$ 相互独立（简称 i.i.d.）。\n统计量 $g(X_1,\\dots,X_n)$ 必须【不含任何未知参数】。", "tip": "含未知参数 $\\mu,\\sigma^2$ 的样本函数不是统计量（但可作为枢轴量构造区间估计）"},
        {"cat": "第6章 · 样本与统计量", "ask": "样本均值、样本方差与样本 $k$ 阶矩公式", "back": "$\\bar{X}=\\frac{1}{n}\\sum_{i=1}^n X_i$\n$S^2=\\frac{1}{n-1}\\sum_{i=1}^n(X_i-\\bar{X})^2=\\frac{1}{n-1}\\left(\\sum_{i=1}^n X_i^2-n\\bar{X}^2\\right)$\n$A_k=\\frac{1}{n}\\sum X_i^k,\\;B_k=\\frac{1}{n}\\sum(X_i-\\bar{X})^k$", "tip": "区分：$S^2$ 除以 $n-1$（无偏），$B_2$ 除以 $n$（有偏）"},
        {"cat": "第6章 · 样本与统计量", "ask": "任意总体下 $\\bar{X}$ 与 $S^2$ 的三大数字特征（不要求正态）", "back": "$E(\\bar{X})=\\mu,\\quad D(\\bar{X})=\\dfrac{\\sigma^2}{n},\\quad E(S^2)=\\sigma^2$", "tip": "真题高频秒杀（22-23 填空 5）：求 $E(S^2)$ 直接算总体方差 $D(X)$ 即可！"},
        {"cat": "第6章 · 抽样分布", "ask": "$\\chi^2(n)$ 分布的定义、数字特征与可加性", "back": "若 $X_1,\\dots,X_n\\stackrel{\\text{i.i.d.}}{\\sim}N(0,1)$，则 $\\chi^2=\\sum_{i=1}^n X_i^2\\sim\\chi^2(n)$。\n$E(\\chi^2(n))=n,\\quad D(\\chi^2(n))=2n$。\n可加性：独立 $\\chi^2(n_1)+\\chi^2(n_2)\\sim\\chi^2(n_1+n_2)$。", "tip": "自由度 $n$ 表示独立标准正态平方项的个数"},
        {"cat": "第6章 · 抽样分布", "ask": "$t(n)$ 分布的定义、对称性与极限近似", "back": "若 $X\\sim N(0,1),\\;Y\\sim\\chi^2(n)$ 且相互独立，则 $T=\\dfrac{X}{\\sqrt{Y/n}}\\sim t(n)$。\n密度关于 $y$ 轴对称（$t_{1-\\alpha}(n)=-t_\\alpha(n)$），$n\\ge 2$ 时 $E(T)=0$，$n>45$ 时 $t_\\alpha(n)\\approx u_\\alpha$。", "tip": "特别结论：若 $T\\sim t(n)$，则 $T^2\\sim F(1,n)$"},
        {"cat": "第6章 · 抽样分布", "ask": "$F(n_1,n_2)$ 分布的定义与倒数性质", "back": "若 $X\\sim\\chi^2(n_1),\\;Y\\sim\\chi^2(n_2)$ 相互独立，则 $F=\\dfrac{X/n_1}{Y/n_2}\\sim F(n_1,n_2)$。\n倒数性质：$1/F\\sim F(n_2,n_1)$；分位数关系：$F_{1-\\alpha}(n_1,n_2)=\\dfrac{1}{F_\\alpha(n_2,n_1)}$。", "tip": "第一自由度在分子，第二自由度在分母，倒数时两个自由度互换"},
        {"cat": "第6章 · 抽样分布", "ask": "标准正态分布最常用 4 个临界值（必背）", "back": "单侧：$u_{0.05}=1.645,\\quad u_{0.01}=2.326$\n双侧：$u_{0.025}=1.96,\\quad u_{0.005}=2.576$（教材常用 $2.57$ 或 $2.58$）", "tip": "$P(U\\ge u_\\alpha)=\\alpha\\Leftrightarrow \\Phi(u_\\alpha)=1-\\alpha$"},
        {"cat": "第6章 · 抽样分布", "ask": "单正态总体 $N(\\mu,\\sigma^2)$ 四大核心抽样定理", "back": "① $\\dfrac{\\bar{X}-\\mu}{\\sigma/\\sqrt{n}}\\sim N(0,1)$；② $\\bar{X}$ 与 $S^2$ 相互独立；\n③ $\\dfrac{(n-1)S^2}{\\sigma^2}\\sim\\chi^2(n-1)$，且 $\\dfrac{\\sum(X_i-\\mu)^2}{\\sigma^2}\\sim\\chi^2(n)$；\n④ $\\dfrac{\\bar{X}-\\mu}{S/\\sqrt{n}}\\sim t(n-1)$。", "tip": "整个第 7 章区间估计与第 8 章假设检验的全部枢轴量都来自这 4 条！"},
        {"cat": "第6章 · 抽样分布", "ask": "双正态总体样本均值差与样本方差比分布（定理 6.3.3）", "back": "若两独立正态总体方差相等 $\\sigma_1^2=\\sigma_2^2$：$\\dfrac{(\\bar{X}-\\bar{Y})-(\\mu_1-\\mu_2)}{S_w\\sqrt{\\frac{1}{n_1}+\\frac{1}{n_2}}}\\sim t(n_1+n_2-2)$。\n一般地：$\\dfrac{S_1^2/\\sigma_1^2}{S_2^2/\\sigma_2^2}\\sim F(n_1-1,\\;n_2-1)$。", "tip": "其中 $S_w^2=\\frac{(n_1-1)S_1^2+(n_2-1)S_2^2}{n_1+n_2-2}$"},
        {"cat": "第6章 · 抽样分布", "ask": "高频考题：$X_i-\\bar{X}$ 的期望与方差（22-23 计算 5）", "back": "$E(X_i-\\bar{X})=0,\\quad D(X_i-\\bar{X})=\\dfrac{n-1}{n}\\sigma^2$", "tip": "拆成独立项 $\\frac{n-1}{n}X_i-\\frac{1}{n}\\sum_{j\\ne i}X_j$ 直接用方差可加性"},
        {"cat": "第7章 · 点估计", "ask": "矩估计法（Moment Estimation）两步口诀", "back": "① 算出总体 $1\\sim m$ 阶矩（优先 $E(X)$ 和 $E(X^2)$ 或 $D(X)$）关于未知参数的表达式；\n② 令总体矩 $=$ 样本矩（$E(X)=\\bar{X},\\;E(X^2)=\\frac{1}{n}\\sum X_i^2,\\;D(X)=\\frac{1}{n}\\sum(X_i-\\bar{X})^2$），解出未知参数。", "tip": "单参数优先用一阶矩 $E(X)=\\bar{X}$；如 $U(1,\\theta)\\Rightarrow\\hat{\\theta}=2\\bar{X}-1$"},
        {"cat": "第7章 · 点估计", "ask": "极大似然估计法（MLE）标准四步模板", "back": "① 写似然函数 $L(\\theta)=\\prod_{i=1}^n f(x_i;\\theta)$（离散用 $P(X=x_i;\\theta)$）；\n② 取自然对数 $\\ln L(\\theta)$；\n③ 对 $\\theta$ 求导令 $\\frac{\\mathrm{d}\\ln L}{\\mathrm{d}\\theta}=0$ 解出 $\\hat{\\theta}$；\n④ 将小写 $x_i$ 改回大写 $X_i$ 写出估计量。", "tip": "若驻点不存在（如 $U(0,\\theta)$），则直接按单调性取边界 $\\max X_i$"},
        {"cat": "第7章 · 点估计", "ask": "四大高频分布的 MLE 速记结果", "back": "① $B(N,p)\\Rightarrow \\hat{p}=\\bar{X}/N$；② $P(\\lambda)\\Rightarrow\\hat{\\lambda}=\\bar{X}$；\n③ $E(\\lambda)\\Rightarrow\\hat{\\lambda}=1/\\bar{X}$；④ $f(x)=\\theta x^{\\theta-1}\\;(0<x<1)\\Rightarrow\\hat{\\theta}=\\dfrac{-n}{\\sum\\ln X_i}$。", "tip": "注意第④个的矩估计是 $\\frac{\\bar{X}}{1-\\bar{X}}$，两者不等！"},
        {"cat": "第7章 · 优良性准则", "ask": "估计量的无偏性与有效性判定", "back": "无偏性：$E(\\hat{\\theta})=\\theta$。\n有效性：当 $\\hat{\\theta}_1,\\hat{\\theta}_2$ 【均为无偏估计】时，若 $D(\\hat{\\theta}_1)<D(\\hat{\\theta}_2)$，称 $\\hat{\\theta}_1$ 比 $\\hat{\\theta}_2$ 更有效。", "tip": "比较有效性前必须先验无偏性！对于线性组合 $\\sum a_i X_i$ 估计 $\\mu$，无偏 $\\Leftrightarrow \\sum a_i=1$"},
        {"cat": "第7章 · 区间估计", "ask": "正态总体方差 $\\sigma^2$ 已知时，均值 $\\mu$ 的 $1-\\alpha$ 置信区间", "back": "$$\\left(\\bar{X}-u_{\\alpha/2}\\frac{\\sigma}{\\sqrt{n}},\\quad \\bar{X}+u_{\\alpha/2}\\frac{\\sigma}{\\sqrt{n}}\\right)$$", "tip": "枢轴量 $U=\\frac{\\bar{X}-\\mu}{\\sigma/\\sqrt{n}}\\sim N(0,1)$；注意题目给的是 $\\sigma^2$ 还是 $\\sigma$！"},
        {"cat": "第7章 · 区间估计", "ask": "正态总体方差 $\\sigma^2$ 未知时，均值 $\\mu$ 的 $1-\\alpha$ 置信区间", "back": "$$\\left(\\bar{X}-t_{\\alpha/2}(n-1)\\frac{S}{\\sqrt{n}},\\quad \\bar{X}+t_{\\alpha/2}(n-1)\\frac{S}{\\sqrt{n}}\\right)$$", "tip": "枢轴量 $T=\\frac{\\bar{X}-\\mu}{S/\\sqrt{n}}\\sim t(n-1)$；48 学时大题最高频公式！"},
        {"cat": "第7章 · 区间估计", "ask": "正态总体均值 $\\mu$ 已知时，方差 $\\sigma^2$ 的 $1-\\alpha$ 置信区间", "back": "$$\\left[\\frac{\\sum_{i=1}^n (X_i-\\mu)^2}{\\chi^2_{\\alpha/2}(n)},\\quad \\frac{\\sum_{i=1}^n (X_i-\\mu)^2}{\\chi^2_{1-\\alpha/2}(n)}\\right]$$", "tip": "自由度是 $n$，左分母大 $\\chi^2_{\\alpha/2}$、右分母小 $\\chi^2_{1-\\alpha/2}$"},
        {"cat": "第7章 · 区间估计", "ask": "正态总体均值 $\\mu$ 未知时，方差 $\\sigma^2$ 的 $1-\\alpha$ 置信区间", "back": "$$\\left[\\frac{(n-1)S^2}{\\chi^2_{\\alpha/2}(n-1)},\\quad \\frac{(n-1)S^2}{\\chi^2_{1-\\alpha/2}(n-1)}\\right]$$", "tip": "求标准差 $\\sigma$ 的置信区间只需对左右端点分别开平方根"},
        {"cat": "第7章 · 区间估计", "ask": "区间估计中“区间长度”与“绝对误差”反求样本容量 $n$", "back": "区间长度 $L=2u_{\\alpha/2}\\dfrac{\\sigma}{\\sqrt{n}}\\le L_0\\implies n\\ge\\left(\\dfrac{2u_{\\alpha/2}\\sigma}{L_0}\\right)^2$。\n绝对误差 $\\Delta=u_{\\alpha/2}\\dfrac{\\sigma}{\\sqrt{n}}\\le\\Delta_0\\implies n\\ge\\left(\\dfrac{u_{\\alpha/2}\\sigma}{\\Delta_0}\\right)^2$。", "tip": "结果不是整数时，样本容量 $n$ 一律向上取整！"},
        {"cat": "第7章 · 区间估计", "ask": "置信水平 $1-\\alpha$ 与置信区间长度的权衡关系", "back": "样本量 $n$ 固定时：置信度 $1-\\alpha$ 越高（可靠度提高），分位数越大，区间越宽（精度降低）。要同时提高可靠度和精度，必须增大样本容量 $n$。", "tip": "置信区间的正确理解：重复抽样 100 次，约有 $100(1-\\alpha)$ 个随机区间覆盖真值 $\\theta$"},
        {"cat": "第8章 · 假设检验", "ask": "假设检验的基本思想与标准四步法", "back": "思想：基于“小概率事件在一次试验中几乎不发生”的反证法。\n四步：① 写 $H_0,H_1$；② 构造检验统计量并写分布；③ 由 $\\alpha$ 写拒绝域；④ 算观测值比较临界值，给出拒绝/接受 $H_0$ 及实际结论。", "tip": "答题必须四步齐全，每步均占明确采分点（2+2+2+2 分）"},
        {"cat": "第8章 · 假设检验", "ask": "假设检验的两类错误及其概率 $\\alpha$ 与 $\\beta$", "back": "第一类错误（弃真）：$H_0$ 为真却拒绝 $H_0$，概率 $\\alpha=P(\\text{拒绝 }H_0\\mid H_0\\text{ 真})$（即显著性水平）。\n第二类错误（受伪）：$H_0$ 为假却接受 $H_0$，概率 $\\beta=P(\\text{接受 }H_0\\mid H_0\\text{ 假})$。", "tip": "Neyman-Pearson 原则：先控制第一类错误概率不超过 $\\alpha$"},
        {"cat": "第8章 · 假设检验", "ask": "如何正确选择双侧检验与单侧检验（22-23 10 分原题）", "back": "① 只问“有无差异/是否变化/是否仍为某值” $\\rightarrow$ 双侧检验（$H_1:\\theta\\ne\\theta_0$）；\n② 基于专业背景或工艺改进明确只关心单方向（提高/降低/不低于/变小） $\\rightarrow$ 单侧检验；\n③ 无特殊专业知识说明时，一般默认采用双侧检验。", "tip": "技巧：带有“=”号的不等式（$\\le, \\ge, =$）始终放在原假设 $H_0$ 中"},
        {"cat": "第8章 · 假设检验", "ask": "正态总体均值 $U$ 检验（$\\sigma^2$ 已知）三种拒绝域", "back": "统计量 $U=\\dfrac{\\bar{X}-\\mu_0}{\\sigma/\\sqrt{n}}\\sim N(0,1)$：\n- 双侧（$H_1:\\mu\\ne\\mu_0$）：$|U|\\ge u_{\\alpha/2}$\n- 右侧（$H_1:\\mu>\\mu_0$）：$U\\ge u_\\alpha$\n- 左侧（$H_1:\\mu<\\mu_0$）：$U\\le -u_\\alpha$", "tip": "记忆口诀：$H_1$ 的不等号箭头指向哪边，拒绝域就在哪边！"},
        {"cat": "第8章 · 假设检验", "ask": "正态总体均值 $T$ 检验（$\\sigma^2$ 未知）三种拒绝域", "back": "统计量 $T=\\dfrac{\\bar{X}-\\mu_0}{S/\\sqrt{n}}\\sim t(n-1)$：\n- 双侧（$H_1:\\mu\\ne\\mu_0$）：$|T|\\ge t_{\\alpha/2}(n-1)$\n- 右侧（$H_1:\\mu>\\mu_0$）：$T\\ge t_\\alpha(n-1)$\n- 左侧（$H_1:\\mu<\\mu_0$）：$T\\le -t_\\alpha(n-1)$", "tip": "最高频压轴！双侧查 $\\alpha/2$，自由度一定是 $n-1$！"},
        {"cat": "第8章 · 假设检验", "ask": "正态总体方差 $\\chi^2$ 检验（$\\mu$ 已知 vs $\\mu$ 未知）", "back": "$\\mu$ 已知：$\\chi^2=\\dfrac{\\sum(X_i-\\mu)^2}{\\sigma_0^2}\\sim\\chi^2(n)$（自由度 $n$）。\n$\\mu$ 未知：$\\chi^2=\\dfrac{(n-1)S^2}{\\sigma_0^2}\\sim\\chi^2(n-1)$（自由度 $n-1$）。", "tip": "双侧拒绝域：$\\chi^2\\le\\chi^2_{1-\\alpha/2}$ 或 $\\chi^2\\ge\\chi^2_{\\alpha/2}$；右侧 $\\ge\\chi^2_\\alpha$；左侧 $\\le\\chi^2_{1-\\alpha}$"},
        {"cat": "第8章 · 假设检验", "ask": "双侧假设检验与置信区间的等价互验关系", "back": "对单个正态总体均值 $\\mu$，在同显著性水平 $\\alpha$ 下：\n$H_0:\\mu=\\mu_0$ 被接受 $\\Longleftrightarrow$ $\\mu_0$ 落在 $\\mu$ 的 $1-\\alpha$ 双侧置信区间内。", "tip": "22-23 综合第 2 题：(1) 算得 90% 置信区间 $(123,127)$，(2) 检验 $\\mu_0=124\\in(123,127)$ 必接受 $H_0$！"},
        {"cat": "第8章 · 假设检验", "ask": "大样本总体比率（次品率）$p$ 的近似 $U$ 检验", "back": "当 $n$ 较大时，$X\\sim B(n,p)$，统计量 $U=\\dfrac{X-np_0}{\\sqrt{np_0(1-p_0)}}\\approx N(0,1)$。\n检验 $H_0:p\\le p_0$ vs $H_1:p>p_0$ 的拒绝域为 $U\\ge u_\\alpha$。", "tip": "分母用原假设下的 $p_0(1-p_0)$，不要代样本比率"},
        {"cat": "第8章 · 假设检验", "ask": "$p$ 值（尾概率）判别准则", "back": "若 $p<\\alpha$（小概率事件发生了），则【拒绝 $H_0$】；\n若 $p\\ge\\alpha$，则【接受 $H_0$】。", "tip": "双侧 $U$ 检验的 $p$ 值为 $P(|U|\\ge|u_{\\text{obs}}|)=2[1-\\Phi(|u_{\\text{obs}}|)]$"},
        {"cat": "48学时考纲避坑", "ask": "光电信息 48 学时《概统》与电信科《概率论》考纲核心差异", "back": "光电信息 48 学时考 【第 1–4 章（概率）+ 第 6–8 章（数理统计）】，不以第 5 章 CLT 为主，且明确排除“双正态总体估计/检验、非正态区间估计、$\\chi^2$ 拟合优度检验”。", "tip": "第 6–8 章在 48 学时原卷中稳定占 35–42 分，是拉开差距的绝对核心！"}
    ]

    all_cards = []
    for idx, c in enumerate(ch1_4_cards + stat_cards, start=1):
        nc = dict(c)
        nc["id"] = f"fc{idx}"
        all_cards.append(nc)
    return all_cards


def build_examples(base_prob):
    # Pick top 5 Ch1-4 examples from base_prob (skip Ch5 CLT and keep the 5 core probability motifs)
    keep_ids = {"prob-ex1", "prob-ex2", "prob-ex3", "prob-ex4", "prob-ex6"}
    prob_ex = []
    for idx, e in enumerate([x for x in base_prob["examples"] if x["id"] in keep_ids], start=1):
        ne = dict(e)
        ne["id"] = f"ps-ex{idx}"
        if ne.get("linkId", "").startswith("prob-"):
            ne["linkId"] = ne["linkId"].replace("prob-", "ps-", 1)
        prob_ex.append(ne)

    stat_ex = [
        {
            "id": "ps-ex6",
            "kind": "必考大题模板 · 第6章",
            "score": "6–8 分",
            "source": "2022-2023 48学时 A卷 & 习题6",
            "linkId": "ps-ex6-4",
            "title": "三大抽样分布构造与样本方差 $E(S^2)/\\chi^2$ 计算",
            "teacherKeys": "先标准化每项至 $N(0,1)$ · 核对分子分母独立性 · 除自由度 · 区分 $\\chi^2(n)$ 与 $\\chi^2(n-1)$",
            "subQ": "判断给定正态样本组合统计量服从 $\\chi^2/t/F$ 中的哪一种分布，或利用 $\\frac{(n-1)S^2}{\\sigma^2}\\sim\\chi^2(n-1)$ 求临界值/概率。",
            "fullAns": "第一步：将每个独立正态样本或线性组合标准化为 $N(0,1)$；\n第二步：平方和凑 $\\chi^2$，注意减 $\\mu$ 自由度为 $n$、减 $\\bar{X}$ 自由度为 $n-1$；\n第三步：标准正态除以 $\\sqrt{\\chi^2(k)/k}$ 得 $t(k)$，两独立 $\\chi^2$ 各除自由度相除得 $F(k_1,k_2)$；\n第四步：若求 $E(S^2)$ 直接等于总体方差 $D(X)$。"
        },
        {
            "id": "ps-ex7",
            "kind": "必考大题模板 · 第7章",
            "score": "8–10 分",
            "source": "2022-2023 & 2018-2019 48学时真题连续必考",
            "linkId": "ps-2223-14",
            "title": "矩估计法 + 最大似然估计法（MLE）联考",
            "teacherKeys": "矩估计令 $E(X)=\\bar{X}$ · MLE 四步（连乘→取对数→求导令0→大写变量）",
            "subQ": "给定含未知参数 $\\lambda$ 或 $\\theta$ 的密度函数（如 $\\lambda^2xe^{-\\lambda x}$、$\\theta x^{\\theta-1}$）或离散分布律（如 $B(N,p)$），求矩估计量与最大似然估计量。",
            "fullAns": "【矩估计】积分（或求和）算出 $E(X)=g(\\theta)$，令 $g(\\hat{\\theta})=\\bar{X}$ 反解出 $\\hat{\\theta}$。\n【最大似然估计】\n1. 写似然函数 $L(\\theta)=\\prod_{i=1}^n f(x_i;\\theta)$；\n2. 取自然对数 $\\ln L(\\theta)=\\sum_{i=1}^n \\ln f(x_i;\\theta)$；\n3. 求导令 $\\frac{\\mathrm{d}\\ln L}{\\mathrm{d}\\theta}=0$ 解出 $\\hat{\\theta}(x_1,\\dots,x_n)$；\n4. 换回大写样本变量 $X_i,\\bar{X}$ 写出最终估计量。"
        },
        {
            "id": "ps-ex8",
            "kind": "高频考题模板 · 第7章",
            "score": "8 分",
            "source": "课件 7.2 & 习题 7 第 7 题",
            "linkId": "ps-ex7-7",
            "title": "线性估计量的无偏性与有效性比较",
            "teacherKeys": "先验 $E(\\hat{\\mu})=\\mu$ 淘汰有偏项 · 再算独立和方差 $\\sum a_i^2\\sigma^2$ 选最小者",
            "subQ": "给定三个形如 $\\sum a_i X_i$ 的统计量，判定哪些是 $\\mu$ 的无偏估计，并比较无偏估计的有效性。",
            "fullAns": "第一步：由期望线性性计算 $E(\\hat{\\mu}_k)=(\\sum a_i)\\mu$，系数和等于 $1$ 才是无偏估计，否则直接淘汰；\n第二步：对全部无偏估计，由独立性计算 $D(\\hat{\\mu}_k)=(\\sum a_i^2)\\sigma^2$；\n第三步：方差严格更小者更有效（算术平均 $\\bar{X}$ 系数全相等，方差 $\\sigma^2/n$ 最小）。"
        },
        {
            "id": "ps-ex9",
            "kind": "必考大题模板 · 第7章",
            "score": "8–10 分",
            "source": "2022-2023 48学时综合2 & 习题 7 第 8–13 题",
            "linkId": "ps-ex7-9",
            "title": "单个正态总体均值 $\\mu$ 与方差 $\\sigma^2$ 的区间估计",
            "teacherKeys": "先定参数($\\mu$还是$\\sigma^2$) · 再看另一参数是否已知 · 选枢轴量($U/T/\\chi^2$) · 查双侧 $\\alpha/2$ 分位数",
            "subQ": "从正态总体抽样 $n$ 个数据，求均值 $\\mu$（方差已知/未知）及方差 $\\sigma^2$（均值已知/未知）的 $1-\\alpha$ 置信区间。",
            "fullAns": "① 估 $\\mu$ 且 $\\sigma^2$ 已知：$\\bar{x}\\pm u_{\\alpha/2}\\frac{\\sigma}{\\sqrt{n}}$；\n② 估 $\\mu$ 且 $\\sigma^2$ 未知：$\\bar{x}\\pm t_{\\alpha/2}(n-1)\\frac{s}{\\sqrt{n}}$；\n③ 估 $\\sigma^2$ 且 $\\mu$ 已知：$\\left[\\frac{\\sum(x_i-\\mu)^2}{\\chi^2_{\\alpha/2}(n)},\\;\\frac{\\sum(x_i-\\mu)^2}{\\chi^2_{1-\\alpha/2}(n)}\\right]$；\n④ 估 $\\sigma^2$ 且 $\\mu$ 未知：$\\left[\\frac{(n-1)s^2}{\\chi^2_{\\alpha/2}(n-1)},\\;\\frac{(n-1)s^2}{\\chi^2_{1-\\alpha/2}(n-1)}\\right]$（求标准差记得两端开方）。"
        },
        {
            "id": "ps-ex10",
            "kind": "压轴必考模板 · 第8章",
            "score": "10–17 分",
            "source": "2022-2023 & 2018-2019 48学时压轴必考",
            "linkId": "ps-2223-17",
            "title": "单正态总体 $U/T/\\chi^2$ 假设检验标准四步法",
            "teacherKeys": "定单双侧写 $H_0,H_1$ · 选统计量($U/T/\\chi^2$) · 查正确自由度临界值 · 比较并翻译实际结论",
            "subQ": "在显著性水平 $\\alpha$ 下，检验正态总体均值或方差是否仍等于给定值（或是否显著增高/降低/变小）。",
            "fullAns": "第一步：审题定双侧（“是否仍为/有无变化”）或单侧（“是否提高/降低/变小”），写出 $H_0$ 与 $H_1$；\n第二步：写统计量与 $H_0$ 下分布（均值 $\\sigma$ 已知用 $U$、未知用 $T\\sim t(n-1)$；方差 $\\mu$ 已知用 $\\chi^2(n)$、未知用 $\\chi^2(n-1)$）；\n第三步：按 $\\alpha$ 写拒绝域（双侧查 $\\alpha/2$，单侧查 $\\alpha$）；\n第四步：算观测值并与临界值对比，明确写“拒绝/接受 $H_0$”及对应实际结论。"
        }
    ]
    return prob_ex + stat_ex


def main():
    base_prob = load_base_prob()
    chapters = build_chapters(base_prob)

    q_2223 = build_paper_2223_48h()
    q_1819 = build_paper_1819_48h()
    q_ex6 = build_ex6()
    q_ex7 = build_ex7()
    q_ex8 = build_ex8()
    q_prob = build_reused_prob_ch1_4(base_prob)

    questions = q_2223 + q_1819 + q_ex6 + q_ex7 + q_ex8 + q_prob
    cards = build_cards(base_prob)
    examples = build_examples(base_prob)

    # Verify uniqueness
    ids = [q["id"] for q in questions]
    assert len(ids) == len(set(ids)), "Duplicate question IDs!"

    t_counts = Counter(q["t"] for q in questions)
    p_counts = Counter(q["paper"] for q in questions)
    ch_counts = Counter(q["ch"] for q in questions)

    dataset = {
        "id": "probability-statistics",
        "version": 1,
        "meta": {
            "title": "概率论与数理统计（48学时）",
            "subtitle": f"光电信息科学与工程专属 · 2 套 48 学时原卷 + 第 6–8 章课后习题全解析 + 2021–2026 概率真题共 {len(questions)} 题 · {len(cards)} 张速记卡",
            "heroTitle": "概率论与数理统计（48学时）· 光电信息期末自习室",
            "examNotice": (
                f"<b>光电信息科学与工程（48学时）完整题库已上线（共 {len(questions)} 题）：</b>"
                "精准覆盖本专业 48 学时授课范围（<b>第 1–4 章概率论 + 第 6–8 章数理统计</b>）：完整收录 "
                "<b>2022-2023-1（48学时）A卷</b> 与 <b>2018-2019《概率论与数理统计》A卷</b> 两套专属原卷及官方答案（含原卷勘误）、"
                "<b>第 6、7、8 章课后习题全量 28 题精讲</b>（已自动剔除不在 48 学时考纲内的双总体/非正态/拟合优度题），"
                "并无缝复用 <b>2021–2026 六套真题的第 1–4 章全部 104 道概率真题</b>！"
            ),
            "examStrategyHtml": (
                "<b>48 学时《概统》高分冲刺路线（稳拿 85+ 必看）：</b><br>"
                "1. <b>数理统计决定上限（占卷面 35–42 分）</b>：第 6 章三大抽样分布（$\\chi^2,t,F$ 构造与 $E(S^2)=D(X)$）、"
                "第 7 章<b>矩估计 + 极大似然估计（MLE）</b>与<b>单正态区间估计</b>、第 8 章<b>单正态 $U/T/\\chi^2$ 假设检验与单双侧选择</b>——两套 48 学时真题年年压轴必考！<br>"
                "2. <b>第 1–4 章概率基本盘（占卷面 58–65 分）</b>：全概率 + 贝叶斯（8–10 分）、分段密度求 $F(x)$ 与线性函数密度（8–10 分）、"
                "二维边缘密度与独立性判断（8 分）、期望方差决策与常用分布快算——先刷 64 张公式闪卡再按题型突破！<br>"
                "3. <b>考纲避坑提醒</b>：不考第 5 章大数定律/中心极限定理大题，也不考双正态总体估计/检验与 $\\chi^2$ 拟合优度检验，别把时间浪费在超纲题上；"
                "做 $T$ 检验/区间估计务必盯紧自由度 $n-1$ 与双侧 $\\alpha/2$！"
            ),
            "examSummaryLine": f"共收录 {len(questions)} 道真题与习题精讲 · 支持 2 套 48 学时原卷 1:1 仿真模考、数理统计专项模考与智能组卷",
            "types": ["单选题", "填空题", "判断题", "计算与解答题"],
            "typeMeta": {
                "单选题": {
                    "exam": f"共 {t_counts['单选题']} 题 · 48学时期末 5–6 题（每题 3 分）",
                    "desc": "覆盖事件运算与独立性、正态/偶密度性质、三大抽样分布构造、方差已知均值置信区间与数字特征概念"
                },
                "填空题": {
                    "exam": f"共 {t_counts['填空题']} 题 · 48学时期末 5–6 题（支持等价答案自动判分）",
                    "desc": "高频考查条件概率、规范性定常数、泊松/正态线性组合、$E(S^2)=D(X)$、$\\chi^2(n)$、均匀分布矩估计与 $t$ 置信区间"
                },
                "判断题": {
                    "exam": f"共 {t_counts['判断题']} 题 · 概率概念高频排雷",
                    "desc": "精准排雷：必然事件与概率为 1、互斥与独立、不相关与独立、二维正态边缘分布等易混概念"
                },
                "计算与解答题": {
                    "exam": f"共 {t_counts['计算与解答题']} 题 · 48学时期末核心 64–70 分（含官方分步评分标准）",
                    "desc": "全覆盖全概率/贝叶斯、一维/二维分布、矩估计与 MLE、无偏性与有效性、单正态区间估计与 $U/T/\\chi^2$ 假设检验压轴大题"
                }
            },
            "examOverview": [
                {"type": "单选题", "countText": f"{t_counts['单选题']} 题", "exam": "常规 5–6 题 × 3 分"},
                {"type": "填空题", "countText": f"{t_counts['填空题']} 题", "exam": "常规 5–6 题 × 3 分"},
                {"type": "判断题", "countText": f"{t_counts['判断题']} 题", "exam": "核心概念排雷"},
                {"type": "计算与解答题", "countText": f"{t_counts['计算与解答题']} 题", "exam": "核心 64–70 分压轴"}
            ],
            "sourceFilters": [
                {"id": "all", "label": f"全部真题与习题 ({len(questions)}题)"},
                {"id": "paper:2022-2023-48h-A", "label": f"2022-2023 48学时A卷 ({p_counts['2022-2023-48h-A']}题)"},
                {"id": "paper:2018-2019-48h-A", "label": f"2018-2019 48学时A卷 ({p_counts['2018-2019-48h-A']}题)"},
                {"id": "paper:EX6", "label": f"第6章课后习题 ({p_counts['EX6']}题)"},
                {"id": "paper:EX7", "label": f"第7章课后习题 ({p_counts['EX7']}题)"},
                {"id": "paper:EX8", "label": f"第8章课后习题 ({p_counts['EX8']}题)"},
                {"id": "paper:2025-2026-A", "label": f"2025-2026 概率真题 ({p_counts['2025-2026-A']}题)"},
                {"id": "paper:2024-2025-A", "label": f"2024-2025 概率真题 ({p_counts['2024-2025-A']}题)"},
                {"id": "paper:2023-2024-A", "label": f"2023-2024 A 概率真题 ({p_counts['2023-2024-A']}题)"},
                {"id": "paper:2023-2024-B", "label": f"2023-2024 B 概率真题 ({p_counts['2023-2024-B']}题)"},
                {"id": "paper:2022-2023-A", "label": f"2022-2023 概率真题 ({p_counts['2022-2023-A']}题)"},
                {"id": "paper:2021-2022-A", "label": f"2021-2022 概率真题 ({p_counts['2021-2022-A']}题)"},
                {"id": "example", "label": "仅高频母题"},
                {"id": "wrong", "label": "仅待巩固错题"}
            ],
            "examTemplates": [
                {
                    "id": "ps-paper-2223-48h",
                    "badge": "48学时原卷",
                    "title": "2022-2023-1《概率论与数理统计》（48学时）A卷（100分）",
                    "desc": "共 18 题（5 单选 + 5 填空 + 5 计算 + 3 综合解答），1:1 还原 48 学时原卷题序与分值，限时 120 分钟。",
                    "cardMin": 120,
                    "rules": [{"paper": "2022-2023-48h-A", "keepOrder": True}]
                },
                {
                    "id": "ps-paper-1819-48h",
                    "badge": "48学时原卷",
                    "title": "2018-2019-1《概率论与数理统计》期末 A卷（100分）",
                    "desc": "共 19 题（6 单选 + 6 填空 + 7 解答），1:1 还原 48 学时闭卷原卷与分值，限时 120 分钟。",
                    "cardMin": 120,
                    "rules": [{"paper": "2018-2019-48h-A", "keepOrder": True}]
                },
                {
                    "id": "ps-std-48h-100",
                    "badge": "1:1 智能组卷",
                    "title": "48 学时《概率论与数理统计》100 分标准模考",
                    "desc": "贴合 48 学时试卷结构：5 单选（15 分）+ 5 填空（15 分）+ 7 计算与解答（70 分），随机跨章抽题，限时 120 分钟。",
                    "cardMin": 120,
                    "rules": [
                        {"type": "单选题", "count": 5, "weight": 3},
                        {"type": "填空题", "count": 5, "weight": 3},
                        {"type": "计算与解答题", "count": 7, "weight": 10}
                    ]
                },
                {
                    "id": "ps-stat-sprint",
                    "badge": "数理统计专项",
                    "title": "第 6–8 章数理统计核心冲刺卷（60 分钟）",
                    "desc": "专攻抽样分布 + 参数估计（矩估计/MLE/区间估计）+ 单正态假设检验，随机抽取 8 道大题，限时 60 分钟。",
                    "cardMin": 60,
                    "rules": [
                        {"chapters": [4, 5, 6], "type": "计算与解答题", "count": 8, "weight": 10}
                    ]
                },
                {
                    "id": "ps-prob-sprint",
                    "badge": "概率论专项",
                    "title": "第 1–4 章概率论高频真题冲刺卷（60 分钟）",
                    "desc": "从 2021–2026 历年真题中抽取第 1–4 章 5 单选 + 5 填空 + 4 计算解答，巩固概率基本盘。",
                    "cardMin": 60,
                    "rules": [
                        {"chapters": [0, 1, 2, 3], "type": "单选题", "count": 5, "weight": 3},
                        {"chapters": [0, 1, 2, 3], "type": "填空题", "count": 5, "weight": 3},
                        {"chapters": [0, 1, 2, 3], "type": "计算与解答题", "count": 4, "weight": 10}
                    ]
                }
            ]
        },
        "chapters": chapters,
        "questions": questions,
        "examples": examples,
        "cards": cards
    }

    with open(OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(dataset, f, ensure_ascii=False, indent=2)

    print(f"Generated {OUT_PATH}")
    print(f"  Chapters: {len(chapters)}")
    print(f"  Questions: {len(questions)} -> types: {dict(t_counts)}")
    print(f"  By chapter: {dict(sorted(ch_counts.items()))}")
    print(f"  Examples: {len(examples)}, Cards: {len(cards)}")


if __name__ == "__main__":
    main()
