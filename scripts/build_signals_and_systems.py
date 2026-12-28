#!/usr/bin/env python3
"""
Build `public/data/subjects/signals-and-systems.json`
Subject: 信号与系统 — 人工智能与低空技术学院 · 集成电路设计与集成系统（大二上）

Strictly aligned with the 8-chapter Oppenheim (2nd Edition, 刘树棠译) / 郑君里-compatible syllabus:
  Ch 1 (0): 信号与系统 (P46 作业: 1.3(c), 1.8(d), 1.9, 1.13, 1.27(b), 1.28(b))
  Ch 2 (1): 线性时不变系统 (P103 作业: 2.22(b), 2.29(b)(f), 2.40)
  Ch 3 (2): 周期信号的傅里叶级数表示 (P179 作业: 3.4, 3.8, 3.13, 3.15, 3.24)
  Ch 4 (3): 连续时间傅里叶变换 (P238 作业: 4.5, 4.10, 4.11, 4.12, 4.25, 4.33(a)(b))
  Ch 6 (4): 信号与系统的时域和频域特性 (P350 作业: 6.1, 6.5)
  Ch 7 (5): 采样 (P401 作业: 7.3(a), 7.4(d), 7.6)
  Ch 8 (6): 通信系统 (P456 作业: 8.22)
  Ch 9 (7): 拉普拉斯变换 (P520 作业: 9.11, 9.13, 9.14, 9.20, 9.27)
"""

from __future__ import annotations

import json
import re
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_PATH = ROOT / "public" / "data" / "subjects" / "signals-and-systems.json"


def sanitize_math(text: str) -> str:
    if not text:
        return text

    def fix_seg(m: re.Match[str]) -> str:
        return m.group(0).replace("、", ",\\;")

    text = re.sub(r"\$\$[\s\S]+?\$\$", fix_seg, text)
    text = re.sub(r"(?<!\$)\$(?!\$)([^$\n]+?)(?<!\$)\$(?!\$)", fix_seg, text)
    return text.replace("\u2212", "-")


def build_chapters():
    return [
        {
            "ch": 0,
            "code": "第1章",
            "title": "信号与系统",
            "summary": "建立信号与系统的数学描述框架：掌握能量/功率信号判定、自变量复合变换（先时移后尺度）、连续与离散复指数/正弦信号周期性的本质差异、单位冲激与阶跃的筛选/微积分性质，以及系统的六大基本性质与增量线性系统。",
            "focus": [
                "三类信号：能量信号（$E_\\infty < \\infty,\\; P_\\infty = 0$）、功率信号（$E_\\infty = \\infty,\\; 0 < P_\\infty < \\infty$，如周期信号）及非能量非功率信号（$E_\\infty = \\infty,\\; P_\\infty = \\infty$）。",
                "自变量复合变换口诀：**先时移、后尺度/反转**（仅对自变量 $t$ 操作！），如 $x(t) \\to x(t-\\frac{1}{2}) \\to x(3t-\\frac{1}{2})$；也可先尺度 $x(3t)$ 再右移 $\\frac{1}{6}$ 得 $x(3(t-\\frac{1}{6}))$。",
                "实信号奇偶分解：$x_e(t)=\\frac{1}{2}[x(t)+x(-t)]$，$x_o(t)=\\frac{1}{2}[x(t)-x(-t)]$；奇信号在 $t=0$（或 $n=0$）处必为 $0$；复信号共轭偶满足 $x^*(t)=x(-t)$。",
                "连续 vs 离散复指数周期性核心差异：$e^{j\\omega_0 t}$ 对任意 $\\omega_0\\ne 0$ 恒周期（$T_0=2\\pi/\\omega_0$）；$e^{j\\omega_0 n}$ 仅当 $\\frac{\\omega_0}{2\\pi}=\\frac{m}{N}$ 为有理数时才周期（$m,N$ 互质时基波周期 $N=2\\pi m/\\omega_0$），且有效频率范围仅 $2\\pi$（$\\omega=0,2k\\pi$ 最低频，$\\omega=\\pi+2k\\pi$ 最高频）。",
                "离散脉冲与阶跃：$\\delta[n]=u[n]-u[n-1]$，$u[n]=\\sum_{k=0}^\\infty \\delta[n-k]$；连续冲激与阶跃：$\\delta(t)=\\frac{\\mathrm{d}u(t)}{\\mathrm{d}t}$，$u(t)=\\int_{-\\infty}^t \\delta(\\tau)\\mathrm{d}\\tau$，筛选性 $x(t)\\delta(t-t_0)=x(t_0)\\delta(t-t_0)$。",
                "系统六大基本性质：无记忆性、可逆性、因果性、BIBO 稳定性、时不变性、线性（可加性+齐次性，必满足零输入→零输出）；增量线性系统如 $y[n]=2x[n]+3$ 可拆为“线性系统(零状态)+零输入响应”。",
            ],
            "difficult": [
                "离散正弦信号不一定是周期的！如 $\\cos(n/6)$ 中 $\\omega_0/(2\\pi)=1/(12\\pi)$ 为无理数，是非周期信号；判断复合信号周期时取各分量基波周期的最小公倍数。",
                "判断时不变性务必走标准三步：① 算 $y_1(t)$；② 令 $x_2(t)=x_1(t-t_0)$ 算 $y_2(t)$；③ 将 $y_1(t)$ 中全部 $t$ 替换为 $t-t_0$ 得 $y_1(t-t_0)$，比较两者是否恒等。含显式时间系数 $t, n$ 或反转/尺度 $x(-t), x(2t)$ 通常为时变！",
                "线性需同时检验可加性与齐次性（含复常数 $a=j$）：$y(t)=\\operatorname{Re}\\{x(t)\\}$ 满足可加但不满足复齐次性，故为非线性；$y(t)=2x(t)+3$ 不满足零输入零输出，是增量线性而非线性。",
            ],
            "logic": "信号分类(能量/功率) → 自变量变换与奇偶分解 → 复指数/正弦(连续vs离散周期性) → 冲激与阶跃 → 系统互联与六大性质",
            "studySections": [
                {
                    "id": "ss-ch0-s1",
                    "title": "1.1–1.2 能量/功率信号与自变量复合变换",
                    "badge": "必考基础",
                    "html": """
<p>信号在数学上表示为一个或多个自变量的函数：连续时间信号记为 $x(t)$，离散时间信号记为 $x[n]$（仅在整数 $n$ 处有定义）。</p>
<div class="sgFormula"><strong>无限区间总能量与平均功率：</strong><br>
连续：$E_\\infty=\\int_{-\\infty}^{\\infty}|x(t)|^2\\mathrm{d}t$，$P_\\infty=\\lim_{T\\to\\infty}\\frac{1}{2T}\\int_{-T}^{T}|x(t)|^2\\mathrm{d}t$<br>
离散：$E_\\infty=\\sum_{n=-\\infty}^{\\infty}|x[n]|^2$，$P_\\infty=\\lim_{N\\to\\infty}\\frac{1}{2N+1}\\sum_{n=-N}^{N}|x[n]|^2$</div>
<div class="sgTableWrap"><table>
<thead><tr><th>信号类型</th><th>总能量 $E_\\infty$</th><th>平均功率 $P_\\infty$</th><th>典型例子</th></tr></thead>
<tbody>
<tr><td><strong>能量信号</strong></td><td>$0 \\lt E_\\infty \\lt \\infty$</td><td>$P_\\infty = 0$</td><td>矩形脉冲、$e^{-at}u(t)\\,(a\\gt 0)$</td></tr>
<tr><td><strong>功率信号</strong></td><td>$E_\\infty = \\infty$</td><td>$0 \\lt P_\\infty \\lt \\infty$</td><td>常数信号、周期信号 $\\cos(\\omega_0 t)$、$u(t)$</td></tr>
<tr><td><strong>非能量非功率</strong></td><td>$E_\\infty = \\infty$</td><td>$P_\\infty = \\infty$</td><td>斜坡信号 $tu(t)$、增长指数 $e^{at}u(t)\\,(a\\gt 0)$</td></tr>
</tbody></table></div>
<div class="sgTip"><strong>自变量变换铁律（课件例 $x(t)\\to x(3t-\\frac{1}{2})$）：</strong><br>
推荐<strong>先时移、后尺度/反转</strong>：$x(t) \\xrightarrow{t\\to t-\\frac{1}{2}\\text{ 右移 }\\frac{1}{2}} x(t-\\frac{1}{2}) \\xrightarrow{t\\to 3t\\text{ 压缩 }3\\text{ 倍}} x(3t-\\frac{1}{2})$。<br>
若先尺度后时移，则必须提公因子写成 $x(3(t-\\frac{1}{6}))$，即先压缩 3 倍再右移 $\\frac{1}{6}$。</div>""",
                },
                {
                    "id": "ss-ch0-s2",
                    "title": "1.3 连续与离散复指数信号及周期性对比",
                    "badge": "高频易错",
                    "html": """
<p>复指数信号是整门课程最核心的基函数，连续时间 $e^{j\\omega_0 t}$ 与离散时间 $e^{j\\omega_0 n}$ 在周期性与频率范围上存在<strong>本质差异</strong>。</p>
<div class="sgTableWrap"><table>
<thead><tr><th>对比维度</th><th>连续复指数 $e^{j\\omega_0 t}$</th><th>离散复指数 $e^{j\\omega_0 n}$</th></tr></thead>
<tbody>
<tr><td><strong>不同 $\\omega_0$ 是否不同</strong></td><td>$\\omega_0$ 不同，信号必不同</td><td>频差为 $2\\pi$ 整数倍时信号完全相同（$e^{j(\\omega_0+2k\\pi)n}=e^{j\\omega_0 n}$）</td></tr>
<tr><td><strong>周期性条件</strong></td><td>对<strong>任意</strong> $\\omega_0$ 恒为周期信号</td><td><strong>仅当</strong> $\\frac{\\omega_0}{2\\pi}=\\frac{m}{N}$ 为有理数时才周期</td></tr>
<tr><td><strong>基波周期</strong></td><td>$T_0 = \\frac{2\\pi}{|\\omega_0|}\\;(\\omega_0\\ne 0)$</td><td>$N = m\\frac{2\\pi}{|\\omega_0|}$（$m,N$ 互质正整数）</td></tr>
<tr><td><strong>频率高低规律</strong></td><td>$|\\omega_0|\\uparrow$ 振荡越快，无上限</td><td>有效区间仅 $2\\pi$：$0, 2k\\pi$ 最低频，$\\pi, (2k+1)\\pi$ 最高频</td></tr>
<tr><td><strong>成谐波集独立个数</strong></td><td>$\\{e^{jk\\omega_0 t}\\}$ 无穷多个彼此独立</td><td>$\\{e^{jk\\frac{2\\pi}{N}n}\\}$ <strong>仅有 $N$ 个</strong>独立信号（$\\phi_{k+N}[n]=\\phi_k[n]$）</td></tr>
</tbody></table></div>
<div class="sgWarn"><strong>常考陷阱：</strong>$\\cos(n/6)$ 中 $\\omega_0=\\frac{1}{6}$，由于 $\\frac{\\omega_0}{2\\pi}=\\frac{1}{12\\pi}$ 不是有理数，故该离散正弦信号<strong>非周期</strong>！而 $\\cos(\\frac{8\\pi}{31}n)$ 中 $\\frac{8\\pi/31}{2\\pi}=\\frac{4}{31}$，故周期且基波周期 $N=31$。</div>""",
                },
                {
                    "id": "ss-ch0-s3",
                    "title": "1.4 单位冲激与单位阶跃信号",
                    "badge": "核心工具",
                    "html": """
<p>单位冲激是时域分解信号的基本单元，单位阶跃用于截取因果信号与构造矩形脉冲 $G(t)=u(t)-u(t-\\tau)$。</p>
<div class="sgFormula"><strong>离散关系：</strong>$\\delta[n]=u[n]-u[n-1]$（一次差分），$u[n]=\\sum_{k=-\\infty}^{n}\\delta[k]=\\sum_{m=0}^{\\infty}\\delta[n-m]$。<br>
<strong>连续关系：</strong>$\\delta(t)=\\frac{\\mathrm{d}u(t)}{\\mathrm{d}t}$，$u(t)=\\int_{-\\infty}^{t}\\delta(\\tau)\\mathrm{d}\\tau=\\int_{0}^{\\infty}\\delta(t-\\sigma)\\mathrm{d}\\sigma$。</div>
<div class="sgCallout"><strong>冲激筛选性质（考试必用）：</strong><br>
离散：$x[n]\\delta[n-n_0]=x[n_0]\\delta[n-n_0]$；$\\sum_{n=-\\infty}^{\\infty}x[n]\\delta[n-n_0]=x[n_0]$。<br>
连续：$x(t)\\delta(t-t_0)=x(t_0)\\delta(t-t_0)$；$\\int_{-\\infty}^{\\infty}x(t)\\delta(t-t_0)\\mathrm{d}t=x(t_0)$。<br>
尺度变换补充：$\\delta(at)=\\frac{1}{|a|}\\delta(t)$，偶函数 $\\delta(-t)=\\delta(t)$。</div>""",
                },
                {
                    "id": "ss-ch0-s4",
                    "title": "1.5–1.6 系统的互联与六大基本性质",
                    "badge": "必考大题",
                    "html": """
<p>系统互联包含<strong>级联、并联与反馈联结</strong>。期末常考给出输入输出方程判断系统是否具备以下六大性质：</p>
<div class="sgTableWrap"><table>
<thead><tr><th>系统性质</th><th>判定标准</th><th>典型反例 / 易错点</th></tr></thead>
<tbody>
<tr><td><strong>无记忆性</strong></td><td>任意时刻输出只取决于<strong>该时刻</strong>输入</td><td>累加器、积分器、延迟器 $x[n-1]$ 均有记忆；恒等系统 $y=x$ 无记忆</td></tr>
<tr><td><strong>可逆性</strong></td><td>不同输入必产生不同输出（存在逆系统级联成恒等系统）</td><td>$y(t)=x^2(t)$、$y(t)=\\frac{\\mathrm{d}x}{\\mathrm{d}t}$、$y(t)=0$ 均不可逆；累加器的逆是差分器</td></tr>
<tr><td><strong>因果性</strong></td><td>任意时刻输出只与<strong>当前及过去</strong>输入有关</td><td>$y(t)=x(2t)$、$y[n]=x[-n]$、$y[n]=x[n+1]$ 均非因果</td></tr>
<tr><td><strong>BIBO 稳定性</strong></td><td>有界输入 $|x|\\le B_1 \\Rightarrow$ 有界输出 $|y|\\le B_2$</td><td>积分器、累加器、$y(t)=tx(t)$、$y(t)=e^{x(t)}$（注意 $e^{x(t)}$ 实为稳定！）</td></tr>
<tr><td><strong>时不变性</strong></td><td>输入移位 $x_1(t-t_0)$ 的输出等于原输出移位 $y_1(t-t_0)$</td><td>$y[n]=(n+1)x[n]$、$y(t)=x(-t)$、$y(t)=\\cos(3t)x(t)$ 均<strong>时变</strong></td></tr>
<tr><td><strong>线性</strong></td><td>同时满足<strong>可加性</strong>与<strong>齐次性</strong>（$ax_1+bx_2\\to ay_1+by_2$）</td><td>必满足“零输入→零输出”；$y[n]=2x[n]+3$ 是<strong>增量线性</strong>而非线性；$y=\\operatorname{Re}\\{x\\}$ 不满足复齐次性</td></tr>
</tbody></table></div>""",
                },
            ],
        },
        {
            "ch": 1,
            "code": "第2章",
            "title": "线性时不变系统",
            "summary": "LTI 系统时域分析核心：通过单位冲激分解推导卷积和与卷积积分，精通图解法四步与卷积微积分/时移简化技巧，熟练由 $h(t)$ 或 $h[n]$ 直接判定记忆性、可逆性、因果性与稳定性，掌握 LCCDE 微分/差分方程求解、FIR/IIR 区分与系统方框图。",
            "focus": [
                "时域分解与卷积核心：任意 LTI 系统完全由单位冲激响应 $h(t)$（或 $h[n]$）表征：$y[n]=x[n]*h[n]=\\sum_{k=-\\infty}^{\\infty}x[k]h[n-k]$，$y(t)=x(t)*h(t)=\\int_{-\\infty}^{\\infty}x(\\tau)h(t-\\tau)\\mathrm{d}\\tau$。",
                "卷积图解法四步：**反转**（$h[k]\\to h[-k]$）、**平移**（$h[n-k]$ 随 $n$ 从 $-\\infty$ 滑向 $+\\infty$）、**相乘**、**求和/积分**；分段区间由信号端点相遇的临界点确定。",
                "卷积代数与微分/时移性质：满足交换律、分配律（并联 $h=h_1+h_2$）、结合律（级联 $h=h_1*h_2$，级联次序可调换需满足①均 LTI 且②卷积收敛！）；$x(t-t_1)*h(t-t_2)=y(t-t_1-t_2)$；$x'(t)*h(t)=x(t)*h'(t)=y'(t)$；$x(t)*\\delta(t-t_0)=x(t-t_0)$；$x(t)*\\delta'(t)=x'(t)$。",
                "由 $h(t)/h[n]$ 直接判定 LTI 系统性质：① 无记忆 $\\Leftrightarrow h(t)=k\\delta(t)$（$h[n]=k\\delta[n]$）；② 可逆 $\\Leftrightarrow \\exists g$ 使 $h*g=\\delta$；③ 因果 $\\Leftrightarrow h(t)=0\\;(t<0)$ 或 $h[n]=0\\;(n<0)$；④ BIBO 稳定 $\\Leftrightarrow \\int_{-\\infty}^{\\infty}|h(t)|\\mathrm{d}t<\\infty$ 或 $\\sum_{n=-\\infty}^{\\infty}|h[n]|<\\infty$。",
                "单位阶跃响应 $s(t)=u(t)*h(t)=\\int_{-\\infty}^t h(\\tau)\\mathrm{d}\\tau \\Leftrightarrow h(t)=\\frac{\\mathrm{d}s(t)}{\\mathrm{d}t}$；离散 $s[n]=\\sum_{k=-\\infty}^n h[k] \\Leftrightarrow h[n]=s[n]-s[n-1]$。",
                "LCCDE 与系统框图：完全解 = 特解（受迫/强迫响应）+ 齐次解（自然响应）；零初始条件（初始松弛）才构成因果 LTI 系统，非零初值则为增量线性（零状态+零输入）；差分方程无反馈项（$a_k=0, k\\ge 1$）为非递归 FIR 系统，含反馈为递归 IIR 系统；连续系统框图工程上用<strong>积分器</strong>代替微分器（抗噪）。",
            ],
            "difficult": [
                "级联次序可交换的两大前提常考判断/反例：① 必须是 LTI 系统（“平方→乘2”与“乘2→平方”不等价）；② 涉及的卷积必须收敛（如 $h_1[n]=\\delta[n]-\\delta[n-1], h_2[n]=u[n], x[n]=1$ 时 $x*u$ 发散）。",
                "分段卷积最易错在上下限：求 $x[n]*h[n]$（例 2.4）时务必画图盯住 $h[n-k]$ 的左右端点（$n-6$ 与 $n$）与 $x[k]$ 的端点（$0$ 与 $4$），列出 5 个不重叠/部分重叠/完全包含区间。",
                "利用微分性质简化卷积（课件例 2.7 巧解）：矩形脉冲微分一次变为两根冲激 $x'(t)=\\delta(t)-\\delta(t-T)$，直接得 $y'(t)=h(t)-h(t-T)$，再对面积积分即可秒出 $y(t)$！",
            ],
            "logic": "冲激分解 → 卷积和/卷积积分与图解法 → 卷积性质与微积分巧算 → 由 h(t)/h[n] 判四大性质 → LCCDE 与 FIR/IIR/框图",
            "studySections": [
                {
                    "id": "ss-ch1-s1",
                    "title": "2.1–2.2 卷积和、卷积积分与图解法四步",
                    "badge": "必考计算",
                    "html": """
<p>任意信号可分解为移位加权的单位冲激线性组合，结合 LTI 系统的线性与时不变性即得卷积公式：</p>
<div class="sgFormula"><strong>离散卷积和：</strong>$y[n] = x[n]*h[n] = \\sum_{k=-\\infty}^{\\infty} x[k]h[n-k]$<br>
<strong>连续卷积积分：</strong>$y(t) = x(t)*h(t) = \\int_{-\\infty}^{\\infty} x(\\tau)h(t-\\tau)\\mathrm{d}\\tau$</div>
<div class="sgTip"><strong>图解法标准四步（反转 → 平移 → 相乘 → 求和/积分）：</strong><br>
1. 固定较复杂波形 $x(\\tau)$（或选简单波形反转以省事，利用交换律）；<br>
2. 将另一个波形反转得 $h(-\\tau)$，再平移 $t$ 得 $h(t-\\tau)$（注意：在 $\\tau$ 轴上 $t$ 增大表示<strong>向右</strong>滑动！）；<br>
3. 令 $t$ 从 $-\\infty$ 移向 $+\\infty$，找出两信号支撑区间边界相遇的所有临界 $t$ 值，划分区间；<br>
4. 在每个区间写出确切积分/求和上下限并计算，最后检查分段衔接点是否连续。</div>
<div class="sgCallout"><strong>卷积性质巧算（必会提速技）：</strong><br>
• 恒等与时移：$x(t)*\\delta(t-t_0)=x(t-t_0)$；若 $y(t)=x(t)*h(t)$，则 $x(t-t_1)*h(t-t_2)=y(t-t_1-t_2)$。<br>
• 微分与积分：$y'(t)=x'(t)*h(t)=x(t)*h'(t)$；$x(t)*\\delta'(t)=x'(t)$；$x(t)*u(t)=\\int_{-\\infty}^t x(\\tau)\\mathrm{d}\\tau$。</div>""",
                },
                {
                    "id": "ss-ch1-s2",
                    "title": "2.3 用单位冲激响应表征 LTI 系统性质",
                    "badge": "核心必背",
                    "html": """
<p>因为 $h(t)$ 或 $h[n]$ 完全决定了 LTI 系统的行为，系统的互联和四大性质都能直接通过冲激响应快速判定：</p>
<div class="sgTableWrap"><table>
<thead><tr><th>系统性质 / 互联</th><th>连续时间 LTI ($h(t)$)</th><th>离散时间 LTI ($h[n]$)</th></tr></thead>
<tbody>
<tr><td><strong>并联 / 级联</strong></td><td>并联 $h_1+h_2$；级联 $h_1*h_2$</td><td>并联 $h_1+h_2$；级联 $h_1*h_2$</td></tr>
<tr><td><strong>无记忆性</strong></td><td>$h(t) = k\\delta(t)$（$k=1$ 恒等）</td><td>$h[n] = k\\delta[n]$（$k=1$ 恒等）</td></tr>
<tr><td><strong>可逆性</strong></td><td>存在 $g(t)$ 使 $h(t)*g(t)=\\delta(t)$</td><td>存在 $g[n]$ 使 $h[n]*g[n]=\\delta[n]$</td></tr>
<tr><td><strong>因果性（充要）</strong></td><td>$h(t)=0,\\quad t \\lt 0$</td><td>$h[n]=0,\\quad n \\lt 0$</td></tr>
<tr><td><strong>BIBO 稳定性（充要）</strong></td><td>$\\int_{-\\infty}^{\\infty}|h(t)|\\mathrm{d}t \\lt \\infty$</td><td>$\\sum_{n=-\\infty}^{\\infty}|h[n]| \\lt \\infty$</td></tr>
<tr><td><strong>单位阶跃响应 $s$</strong></td><td>$s(t)=\\int_{-\\infty}^t h(\\tau)\\mathrm{d}\\tau,\\; h(t)=s'(t)$</td><td>$s[n]=\\sum_{k=-\\infty}^n h[k],\\; h[n]=s[n]-s[n-1]$</td></tr>
</tbody></table></div>
<div class="sgWarn"><strong>两大前提警示：</strong>级联次序可交换 $h_1*h_2=h_2*h_1$ 仅在①两子系统均为 LTI 且②涉及的所有卷积运算均收敛时成立！</div>""",
                },
                {
                    "id": "ss-ch1-s3",
                    "title": "2.4 线性常系数微分/差分方程与方框图",
                    "badge": "高频考点",
                    "html": """
<p>工程中最常见的因果 LTI 系统由线性常系数微分方程或差分方程（LCCDE）描述：</p>
<div class="sgFormula"><strong>微分方程：</strong>$\\sum_{k=0}^{N} a_k \\frac{\\mathrm{d}^k y(t)}{\\mathrm{d}t^k} = \\sum_{k=0}^{M} b_k \\frac{\\mathrm{d}^k x(t)}{\\mathrm{d}t^k}$；<strong>差分方程：</strong>$\\sum_{k=0}^{N} a_k y[n-k] = \\sum_{k=0}^{M} b_k x[n-k]$</div>
<div class="sgTableWrap"><table>
<thead><tr><th>关键概念</th><th>核心要点与区分</th></tr></thead>
<tbody>
<tr><td><strong>完全解结构</strong></td><td>$y(t)=y_p(t)+y_h(t)$：特解 $y_p$ 为<strong>受迫/强迫响应</strong>（与输入同型）；齐次解 $y_h$ 为<strong>自然响应</strong>（由特征方程 $\\sum a_k \\lambda^k=0$ 决定）。</td></tr>
<tr><td><strong>初始松弛条件</strong></td><td>当信号加入时刻附加条件全为零（$y(0)=y'(0)=\\cdots=y^{(N-1)}(0)=0$），LCCDE 才描述<strong>因果 LTI 系统</strong>；非零初值描述<strong>增量线性系统</strong>（响应 = 零输入响应 + 零状态响应）。</td></tr>
<tr><td><strong>FIR vs IIR 系统</strong></td><td>差分方程 $a_k=0\\,(k\\ge 1)$ 时为<strong>非递归方程</strong>，$h[n]=b_n/a_0\\,(0\\le n\\le M)$ 有限长，称 <strong>FIR 系统</strong>（总稳定）；含反馈 $y[n-k]$ 为<strong>递归方程</strong>，称 <strong>IIR 系统</strong>。</td></tr>
<tr><td><strong>方框图基本单元</strong></td><td>离散：加法器 $\\oplus$、乘系数、单位延迟器 $\\text{D}$；连续：工程上优先用<strong>积分器 $\\int$</strong> 而非微分器（因微分器实现困难且对高频噪声极敏感）。</td></tr>
</tbody></table></div>""",
                },
            ],
        },
        {
            "ch": 2,
            "code": "第3章",
            "title": "周期信号的傅里叶级数表示",
            "summary": "从 LTI 系统对复指数的特征函数响应切入，全面掌握连续时间傅里叶级数（CTFS）与离散时间傅里叶级数（DTFS/DFS）的综合/分析公式、周期矩形脉冲频谱随参数的变化规律、收敛条件与 Gibbs 现象、两大性质表（表 3.1/3.2）及一阶 RC/递归/非递归滤波器频响分析。",
            "focus": [
                "特征函数与系统函数：$e^{st}\\to H(s)e^{st}$，$z^n\\to H(z)z^n$，其中 $H(s)=\\int_{-\\infty}^{\\infty}h(t)e^{-st}\\mathrm{d}t$，$H(z)=\\sum_{n=-\\infty}^{\\infty}h[n]z^{-n}$；令 $s=j\\omega$ 或 $z=e^{j\\omega}$ 得频率响应 $H(j\\omega)$ 与 $H(e^{j\\omega})$（以 $2\\pi$ 为周期）。",
                "连续时间傅里叶级数（CTFS）：综合 $x(t)=\\sum_{k=-\\infty}^{\\infty}a_k e^{jk\\omega_0 t}$，分析 $a_k=\\frac{1}{T}\\int_T x(t)e^{-jk\\omega_0 t}\\mathrm{d}t$（$\\omega_0=\\frac{2\\pi}{T}$，$a_0$ 为直流平均值）；周期矩形脉冲 $a_k=\\frac{2T_1}{T_0}\\operatorname{Sa}(k\\omega_0 T_1)$，第一过零点 $\\omega=\\frac{\\pi}{T_1}$。",
                "周期矩形脉冲参数影响规律：① 脉宽 $2T_1$ 不变、周期 $T_0\\uparrow$ → 谱线间隔 $\\omega_0\\downarrow$（变密）、幅度 $\\frac{2T_1}{T_0}\\downarrow$、包络形状与零点频率不变、主瓣谐波数$\\uparrow$；② 周期 $T_0$ 不变、脉宽 $T_1\\downarrow$ → 谱线间隔不变、零点向外拉开（主瓣展宽，“时缩频展”）、幅度下降、主瓣谐波数$\\uparrow$。",
                "收敛与 Gibbs 现象：两组充分条件为①平方可积与② Dirichlet 三条件（周期内绝对可积、有限个极值点、有限个第一类间断点）；间断点处收敛于左右极限均值，且有限项截断必出现约 9% 超量振荡（Gibbs 现象），$N\\uparrow$ 时超量高度不减仅向间断点压缩。",
                "离散时间傅里叶级数（DTFS/DFS）：综合 $x[n]=\\sum_{k=\\langle N\\rangle}a_k e^{jk\\frac{2\\pi}{N}n}$，分析 $a_k=\\frac{1}{N}\\sum_{n=\\langle N\\rangle}x[n]e^{-jk\\frac{2\\pi}{N}n}$；仅 $N$ 项有限和，$a_{k+N}=a_k$ 具有<strong>周期性</strong>，<strong>不存在收敛问题与 Gibbs 现象</strong>！",
                "LTI 频域响应与滤波器：周期输入 $a_k \\Rightarrow$ 周期输出 $b_k=a_k H(jk\\omega_0)$（或 $a_k H(e^{jk\\omega_0})$）；一阶 RC 低通 $H(j\\omega)=\\frac{1}{1+j\\omega RC}$、高通 $G(j\\omega)=\\frac{j\\omega RC}{1+j\\omega RC}$（$RC$ 存在频域选择性与时域响应速度折衷）；一阶递归离散滤波器 $H(e^{j\\omega})=\\frac{1}{1-\\alpha e^{-j\\omega}}$（$|\\alpha|<1$ 稳定，$\\alpha>0$ 低通，$\\alpha<0$ 高通）；FIR 移动平均滤波器恒稳定。",
            ],
            "difficult": [
                "CTFS 尺度变换陷阱：$x(\\alpha t)\\;(\\alpha>0)$ 的傅里叶级数系数 $b_k=a_k$ 没变，但基波周期变为 $T/\\alpha$、基波频率变为 $\\alpha\\omega_0$，整个频谱在频率轴上展宽了 $\\alpha$ 倍！",
                "实信号对称性必背结论：实信号 $a_k=a_{-k}^*$（模/实部偶对称，相位/虚部奇对称）；实偶信号 $a_k$ <strong>实且偶</strong>；实奇信号 $a_k$ <strong>纯虚且奇</strong>。",
                "DTFS 系数标号按模 $N$ 折叠（如 $N=6$ 时 $e^{-j\\frac{2\\pi}{6}n}$ 对应 $k=-1\\equiv 5$），做题时务必合并同余项（如例 3.14 中 $(-1)^n = e^{-j\\pi n} = e^{-j3\\frac{2\\pi}{6}n}$ 直接给出 $a_3$）。",
            ],
            "logic": "特征函数(e^st, z^n) → CTFS 公式与矩形脉冲频谱 → 收敛与 Gibbs → CTFS 性质(表3.1) → DTFS 有限周期谱(表3.2) → 频响与 RC/FIR/IIR 滤波器",
            "studySections": [
                {
                    "id": "ss-ch2-s1",
                    "title": "3.2–3.3 特征函数与连续时间傅里叶级数（CTFS）",
                    "badge": "核心公式",
                    "html": """
<p><strong>特征函数定理：</strong>复指数 $e^{st}$ 与 $z^n$ 是一切 LTI 系统的特征函数，输出仅为输入乘以复常数特征值 $H(s)$ 或 $H(z)$。</p>
<div class="sgFormula"><strong>CTFS 综合公式与分析公式（$\\omega_0=\\frac{2\\pi}{T}$）：</strong><br>
$x(t) = \\sum_{k=-\\infty}^{\\infty} a_k e^{jk\\omega_0 t}, \\qquad a_k = \\frac{1}{T}\\int_{T} x(t)e^{-jk\\omega_0 t}\\mathrm{d}t, \\qquad a_0 = \\frac{1}{T}\\int_{T} x(t)\\mathrm{d}t$</div>
<div class="sgCallout"><strong>周期矩形脉冲（占空比 $\\frac{2T_1}{T_0}$）必考频谱：</strong><br>
$a_k = \\frac{2T_1}{T_0}\\operatorname{Sa}(k\\omega_0 T_1) = \\frac{\\sin(k\\omega_0 T_1)}{k\\pi}\\;(k\\ne 0)$，$a_0=\\frac{2T_1}{T_0}$，其中 $\\operatorname{Sa}(x)=\\frac{\\sin x}{x}$。<br>
• 频谱三特征：<strong>离散性</strong>（间隔 $\\omega_0$）、<strong>谐波性</strong>（位于 $k\\omega_0$）、<strong>收敛性</strong>（按 $1/|k|$ 衰减）。<br>
• 参数变化规律：<strong>$T_1$ 不变、$T_0\\uparrow$</strong> → 谱线变密、高度降、包络与零点 $\\omega=\\frac{\\pi}{T_1}$ 不变；<strong>$T_0$ 不变、$T_1\\downarrow$</strong> → 间隔不变、零点外移主瓣展宽（时缩频展）。</div>""",
                },
                {
                    "id": "ss-ch2-s2",
                    "title": "3.4–3.5 收敛性、Gibbs 现象与 CTFS 性质（表 3.1）",
                    "badge": "必考速查",
                    "html": """
<p>在均方误差最小准则下，傅里叶级数是周期信号的最佳逼近。<strong>Dirichlet 三条件</strong>（充分条件）：① 周期内绝对可积 $\\int_T|x(t)|\\mathrm{d}t\\lt\\infty$；② 有限区间内有限个极值点；③ 有限区间内有限个第一类间断点。</p>
<div class="sgWarn"><strong>Gibbs 现象要点：</strong>用有限项级数逼近有间断点的信号（如方波）时，间断点附近必然出现振荡和约 $9\\%$ 的超量；增大项数 $N$ 时，<strong>超量幅度不会减小</strong>，只是振荡频率变高、向间断点压缩，使其能量趋于 0。</div>
<div class="sgTableWrap"><table>
<thead><tr><th>性质</th><th>时域操作</th><th>CTFS 系数</th></tr></thead>
<tbody>
<tr><td>线性 / 时移</td><td>$Ax(t)+By(t)$ / $x(t-t_0)$</td><td>$Aa_k+Bb_k$ / $a_k e^{-jk\\omega_0 t_0}$</td></tr>
<tr><td>频移 / 时间反转</td><td>$e^{jM\\omega_0 t}x(t)$ / $x(-t)$</td><td>$a_{k-M}$ / $a_{-k}$</td></tr>
<tr><td>时域微分 / 积分</td><td>$\\frac{\\mathrm{d}x}{\\mathrm{d}t}$ / $\\int_{-\\infty}^t x(\\tau)\\mathrm{d}\\tau\\;(a_0=0)$</td><td>$jk\\omega_0 a_k$ / $\\frac{1}{jk\\omega_0}a_k$</td></tr>
<tr><td>周期卷积 / 相乘</td><td>$\\int_T x(\\tau)y(t-\\tau)\\mathrm{d}\\tau$ / $x(t)y(t)$</td><td>$Ta_k b_k$ / $\\sum_{l=-\\infty}^{\\infty}a_l b_{k-l}$</td></tr>
<tr><td>实信号对称性</td><td>实 / 实偶 / 实奇</td><td>$a_k=a_{-k}^*$ / 实且偶 / 纯虚且奇</td></tr>
<tr><td>Parseval 定理</td><td>$\\frac{1}{T}\\int_T |x(t)|^2\\mathrm{d}t$</td><td>$\\sum_{k=-\\infty}^{\\infty}|a_k|^2$（总平均功率=各谐波功率和）</td></tr>
</tbody></table></div>""",
                },
                {
                    "id": "ss-ch2-s3",
                    "title": "3.6–3.7 离散时间傅里叶级数（DTFS / DFS）",
                    "badge": "重点对比",
                    "html": """
<p>周期为 $N$ 的离散信号只包含 $N$ 个独立的成谐波复指数分量，因此 DTFS 是<strong>有限项级数</strong>，且系数 $a_k$ 也以 $N$ 为周期。</p>
<div class="sgFormula"><strong>DTFS 综合与分析公式（$\\omega_0=\\frac{2\\pi}{N}$）：</strong><br>
$x[n]=\\sum_{k=\\langle N\\rangle} a_k e^{jk\\frac{2\\pi}{N}n}, \\qquad a_k = \\frac{1}{N}\\sum_{n=\\langle N\\rangle} x[n]e^{-jk\\frac{2\\pi}{N}n}, \\qquad a_{k+N}=a_k$</div>
<div class="sgCallout"><strong>DTFS 与 CTFS 的三大核心差异：</strong><br>
1. <strong>周期性</strong>：DTFS 频谱 $a_k$ 具有<strong>离散性、谐波性、周期性</strong>（CTFS 无周期性）；<br>
2. <strong>无收敛与 Gibbs 问题</strong>：DTFS 仅对 $N$ 项有限求和，永远精确收敛，<strong>不会产生 Gibbs 现象</strong>；<br>
3. <strong>Parseval 与差分</strong>：$\\frac{1}{N}\\sum_{n=\\langle N\\rangle}|x[n]|^2 = \\sum_{k=\\langle N\\rangle}|a_k|^2$；一阶差分 $x[n]-x[n-1]\\leftrightarrow (1-e^{-jk\\frac{2\\pi}{N}})a_k$；周期卷积 $\\leftrightarrow Na_k b_k$。</div>""",
                },
                {
                    "id": "ss-ch2-s4",
                    "title": "3.8–3.11 频率响应与 RC / FIR / IIR 滤波器",
                    "badge": "工程应用",
                    "html": """
<p>周期信号通过 LTI 系统后仍为同周期信号，只需把每个谐波系数乘以对应频点的频率响应：$b_k = a_k H(jk\\omega_0)$ 或 $b_k = a_k H(e^{jk\\omega_0})$。</p>
<div class="sgTableWrap"><table>
<thead><tr><th>典型滤波器</th><th>系统方程 / 单位冲激响应</th><th>频率响应</th><th>核心特性与设计折衷</th></tr></thead>
<tbody>
<tr><td><strong>一阶 RC 低通</strong></td><td>$RC\\frac{\\mathrm{d}v_c}{\\mathrm{d}t}+v_c=v(t)$</td><td>$H(j\\omega)=\\frac{1}{1+j\\omega RC}$</td><td>$-3\\text{dB}$ 截止频率 $\\omega_c=\\frac{1}{RC}$；$RC\\uparrow$ 频带越窄，但阶跃响应 $1-e^{-t/RC}$ 越慢（<strong>时频折衷</strong>）</td></tr>
<tr><td><strong>一阶 RC 高通</strong></td><td>电阻端输出 $v_r(t)$</td><td>$G(j\\omega)=\\frac{j\\omega RC}{1+j\\omega RC}$</td><td>阶跃响应 $e^{-t/RC}u(t)$；$RC\\uparrow$ 通带向低频扩展但阶跃衰减变迟钝</td></tr>
<tr><td><strong>一阶递归 IIR</strong></td><td>$y[n]-\\alpha y[n-1]=x[n]$</td><td>$H(e^{j\\omega})=\\frac{1}{1-\\alpha e^{-j\\omega}}$</td><td>$h[n]=\\alpha^n u[n]$，<strong>$|\\alpha|\\lt 1$ 才稳定</strong>；$\\alpha\\gt 0$ 为低通，$\\alpha\\lt 0$ 为高通</td></tr>
<tr><td><strong>非递归 FIR 滤波</strong></td><td>$y[n]=\\sum_{k=-N}^{M}b_k x[n-k]$</td><td>三点平均 $\\frac{1}{3}(1+2\\cos\\omega)$</td><td>$h[n]$ 有限长，<strong>无论系数如何取值系统恒稳定</strong>；增大平均点数 $M+N+1$ 可降低截止频率 $\\omega_c=\\frac{2\\pi}{M+N+1}$</td></tr>
</tbody></table></div>""",
                },
            ],
        },
        {
            "ch": 3,
            "code": "第4章",
            "title": "连续时间傅里叶变换",
            "summary": "将傅里叶级数取 $T\\to\\infty$ 极限推广到非周期信号，贯通连续时间傅里叶变换（CTFT）的定义、常用变换对、周期信号的冲激串频谱、表 4.1 全部性质（重点：时移/频移/尺度/对偶/微积分/卷积/调制与 Parseval 定理）及由 LCCDE 频域求 $H(j\\omega)$ 与 $h(t)$。",
            "focus": [
                "从 CTFS 到 CTFT：令周期 $T\\to\\infty$，非周期信号频谱密度 $X(j\\omega)=\\int_{-\\infty}^{\\infty}x(t)e^{-j\\omega t}\\mathrm{d}t$，逆变换 $x(t)=\\frac{1}{2\\pi}\\int_{-\\infty}^{\\infty}X(j\\omega)e^{j\\omega t}\\mathrm{d}\\omega$；周期信号系数恰为非周期频谱样本 $a_k=\\frac{1}{T}X(jk\\omega_0)$。",
                "必背常用 CTFT 变换对（表 4.2）：$e^{-at}u(t)\\leftrightarrow\\frac{1}{a+j\\omega}\\;(a>0)$；$e^{-a|t|}\\leftrightarrow\\frac{2a}{a^2+\\omega^2}$；$\\delta(t)\\leftrightarrow 1$；$1\\leftrightarrow 2\\pi\\delta(\\omega)$；$u(t)\\leftrightarrow\\frac{1}{j\\omega}+\\pi\\delta(\\omega)$；矩形脉冲 $|t|<T_1\\leftrightarrow 2T_1\\operatorname{Sa}(\\omega T_1)=\\frac{2\\sin\\omega T_1}{\\omega}$；$\\frac{\\sin Wt}{\\pi t}\\leftrightarrow \\operatorname{rect}_{[-W,W]}(\\omega)$。",
                "周期信号的 CTFT：引入冲激函数后，$x(t)=\\sum a_k e^{jk\\omega_0 t}\\leftrightarrow X(j\\omega)=2\\pi\\sum_{k=-\\infty}^{\\infty}a_k\\delta(\\omega-k\\omega_0)$；核心特例 $\\cos\\omega_0 t\\leftrightarrow\\pi[\\delta(\\omega-\\omega_0)+\\delta(\\omega+\\omega_0)]$，$\\sin\\omega_0 t\\leftrightarrow\\frac{\\pi}{j}[\\delta(\\omega-\\omega_0)-\\delta(\\omega+\\omega_0)]$，周期冲激串 $\\sum\\delta(t-nT)\\leftrightarrow\\frac{2\\pi}{T}\\sum\\delta(\\omega-k\\frac{2\\pi}{T})$。",
                "CTFT 核心性质（表 4.1）：时移 $x(t-t_0)\\leftrightarrow e^{-j\\omega t_0}X(j\\omega)$；频移 $e^{j\\omega_0 t}x(t)\\leftrightarrow X(j(\\omega-\\omega_0))$；尺度 $x(at)\\leftrightarrow\\frac{1}{|a|}X(j\\frac{\\omega}{a})$；复合 $x(at-b)\\leftrightarrow\\frac{1}{|a|}X(j\\frac{\\omega}{a})e^{-j\\frac{b}{a}\\omega}$；对偶性 $X(jt)\\leftrightarrow 2\\pi x(-\\omega)$；时域微分 $\\leftrightarrow j\\omega X(j\\omega)$；频域微分 $tx(t)\\leftrightarrow j\\frac{\\mathrm{d}X(j\\omega)}{\\mathrm{d}\\omega}$；时域积分 $\\int_{-\\infty}^t x(\\tau)\\mathrm{d}\\tau\\leftrightarrow\\frac{1}{j\\omega}X(j\\omega)+\\pi X(j0)\\delta(\\omega)$。",
                "卷积与相乘性质：时域卷积 $x(t)*h(t)\\leftrightarrow X(j\\omega)H(j\\omega)$（频域分析四步法基础，仅适用于稳定系统）；时域相乘 $x_1(t)x_2(t)\\leftrightarrow\\frac{1}{2\\pi}X_1(j\\omega)*X_2(j\\omega)$（正弦调制与同步解调理论基础）；Parseval 定理 $\\int_{-\\infty}^{\\infty}|x(t)|^2\\mathrm{d}t=\\frac{1}{2\\pi}\\int_{-\\infty}^{\\infty}|X(j\\omega)|^2\\mathrm{d}\\omega$。",
                "由 LCCDE 求频响与冲激响应：两边取 CTFT 得有理函数 $H(j\\omega)=\\frac{\\sum_{k=0}^M b_k(j\\omega)^k}{\\sum_{k=0}^N a_k(j\\omega)^k}$，再做部分分式展开与常用对反变换即得 $h(t)$（无需直接解齐次/特解！）。",
            ],
            "difficult": [
                "复合变换最易算错相位因子与负号（课件手写 8 题必刷！）：求 $\\mathcal{F}\\{x(at-b)\\}$ 务必先提 $a$ 写成 $x(a(t-b/a))$，或先尺度再时移；求 $\\mathcal{F}\\{tx(2t)\\}$ 时，先算 $X_1(j\\omega)=\\frac{1}{2}X(j\\frac{\\omega}{2})$ 再套 $j\\frac{\\mathrm{d}}{\\mathrm{d}\\omega}X_1(j\\omega)$（注意链式求导因子 $\\frac{1}{2}$ 或保持 $\\frac{\\mathrm{d}X(j\\omega/2)}{\\mathrm{d}\\omega}$）。",
                "时域积分性质别漏掉直流冲激项 $\\pi X(j0)\\delta(\\omega)$！例如求 $u(t)=\\int_{-\\infty}^t\\delta(\\tau)\\mathrm{d}\\tau$ 的 FT 时，因 $\\Delta(j0)=1\\ne 0$，必须加上 $\\pi\\delta(\\omega)$。",
                "对偶性 $X(jt)\\leftrightarrow 2\\pi x(-\\omega)$ 极易漏掉 $2\\pi$ 和负号（偶函数可消负号，奇函数必变号！），以及相乘性质 $\\frac{1}{2\\pi}X_1*X_2$ 和 Parseval 定理中的 $\\frac{1}{2\\pi}$ 系数。",
            ],
            "logic": "T→∞ 推导 CTFT → 常用变换对与周期冲激谱 → 表4.1 十大性质(含对偶/微积分/手写综合) → 卷积与相乘(调制解调) → LCCDE 频域求解",
            "studySections": [
                {
                    "id": "ss-ch3-s1",
                    "title": "4.1–4.2 CTFT 变换对、常用频谱与周期信号频谱",
                    "badge": "必背表4.2",
                    "html": """
<p>非周期信号可看作周期 $T\\to\\infty$ 时的周期信号极限，其频谱由离散线谱演变为连续的<strong>频谱密度函数 $X(j\\omega)$</strong>。</p>
<div class="sgFormula"><strong>傅里叶变换对：</strong>$X(j\\omega)=\\int_{-\\infty}^{\\infty}x(t)e^{-j\\omega t}\\mathrm{d}t, \\qquad x(t)=\\frac{1}{2\\pi}\\int_{-\\infty}^{\\infty}X(j\\omega)e^{j\\omega t}\\mathrm{d}\\omega$</div>
<div class="sgTableWrap"><table>
<thead><tr><th>时域信号 $x(t)$</th><th>傅里叶变换 $X(j\\omega)$</th><th>备注 / 考点</th></tr></thead>
<tbody>
<tr><td>$\\delta(t)$ / $\\delta(t-t_0)$</td><td>$1$ / $e^{-j\\omega t_0}$</td><td>$\\delta(t)$ 含等幅全频成分</td></tr>
<tr><td>$1$ / $e^{j\\omega_0 t}$</td><td>$2\\pi\\delta(\\omega)$ / $2\\pi\\delta(\\omega-\\omega_0)$</td><td>直流与单频冲激谱</td></tr>
<tr><td>$\\cos\\omega_0 t$ / $\\sin\\omega_0 t$</td><td>$\\pi[\\delta(\\omega-\\omega_0)+\\delta(\\omega+\\omega_0)]$ / $\\frac{\\pi}{j}[\\delta(\\omega-\\omega_0)-\\delta(\\omega+\\omega_0)]$</td><td>调制解调核心</td></tr>
<tr><td>$u(t)$ / $\\operatorname{sgn}(t)$</td><td>$\\frac{1}{j\\omega}+\\pi\\delta(\\omega)$ / $\\frac{2}{j\\omega}$</td><td>利用奇偶分解或积分性质</td></tr>
<tr><td>$e^{-at}u(t)\\;(a\\gt 0)$</td><td>$\\frac{1}{a+j\\omega}$</td><td>幅频 $\\frac{1}{\\sqrt{a^2+\\omega^2}}$，相频 $-\\arctan(\\omega/a)$</td></tr>
<tr><td>$e^{-a|t|}\\;(a\\gt 0)$</td><td>$\\frac{2a}{a^2+\\omega^2}$</td><td>实偶信号 → 实偶频谱</td></tr>
<tr><td>矩形脉冲 $|t|\\lt T_1$</td><td>$\\frac{2\\sin\\omega T_1}{\\omega}=2T_1\\operatorname{Sa}(\\omega T_1)$</td><td>与理想低通 $\\frac{\\sin Wt}{\\pi t}$ 互为对偶</td></tr>
<tr><td>周期冲激串 $\\sum_{n=-\\infty}^{\\infty}\\delta(t-nT)$</td><td>$\\frac{2\\pi}{T}\\sum_{k=-\\infty}^{\\infty}\\delta(\\omega-k\\frac{2\\pi}{T})$</td><td>采样定理理论基石</td></tr>
</tbody></table></div>""",
                },
                {
                    "id": "ss-ch3-s2",
                    "title": "4.3 CTFT 核心性质（表 4.1）与复合运算技巧",
                    "badge": "必考大题",
                    "html": """
<p>熟练掌握表 4.1 性质可以绕开复杂积分直接秒解变换题，尤其要吃透课件手写综合 8 题中的复合套用顺序。</p>
<div class="sgTableWrap"><table>
<thead><tr><th>性质名称</th><th>时域 $x(t)$</th><th>频域 $X(j\\omega)$</th></tr></thead>
<tbody>
<tr><td>时移 / 频移</td><td>$x(t-t_0)$ / $e^{j\\omega_0 t}x(t)$</td><td>$e^{-j\\omega t_0}X(j\\omega)$ / $X(j(\\omega-\\omega_0))$</td></tr>
<tr><td>尺度 / 复合线性</td><td>$x(at)$ / $x(at-b)$</td><td>$\\frac{1}{|a|}X(j\\frac{\\omega}{a})$ / $\\frac{1}{|a|}X(j\\frac{\\omega}{a})e^{-j\\frac{b}{a}\\omega}$</td></tr>
<tr><td>对偶性</td><td>$X(jt)$</td><td>$2\\pi x(-\\omega)$</td></tr>
<tr><td>时域微分 / 积分</td><td>$\\frac{\\mathrm{d}x}{\\mathrm{d}t}$ / $\\int_{-\\infty}^t x(\\tau)\\mathrm{d}\\tau$</td><td>$j\\omega X(j\\omega)$ / $\\frac{1}{j\\omega}X(j\\omega)+\\pi X(j0)\\delta(\\omega)$</td></tr>
<tr><td>频域微分</td><td>$-jtx(t)$（即 $tx(t)$）</td><td>$\\frac{\\mathrm{d}X(j\\omega)}{\\mathrm{d}\\omega}$（即 $j\\frac{\\mathrm{d}X(j\\omega)}{\\mathrm{d}\\omega}$）</td></tr>
<tr><td>时域卷积 / 相乘</td><td>$x_1(t)*x_2(t)$ / $x_1(t)x_2(t)$</td><td>$X_1(j\\omega)X_2(j\\omega)$ / $\\frac{1}{2\\pi}X_1(j\\omega)*X_2(j\\omega)$</td></tr>
<tr><td>Parseval 能量定理</td><td>$\\int_{-\\infty}^{\\infty}|x(t)|^2\\mathrm{d}t$</td><td>$\\frac{1}{2\\pi}\\int_{-\\infty}^{\\infty}|X(j\\omega)|^2\\mathrm{d}\\omega$</td></tr>
</tbody></table></div>
<div class="sgTip"><strong>课件手写 8 题解题心法：</strong><br>
遇到形如 $(1-t)x(1-t)$ 或 $t\\frac{\\mathrm{d}x}{\\mathrm{d}t}$ 时，<strong>由内向外</strong>逐层套性质：先处理内部 $x(1-t)=x(-(t-1))$ 或 $\\frac{\\mathrm{d}x}{\\mathrm{d}t}$，最后再在外层乘 $t$（套用 $j\\frac{\\mathrm{d}}{\\mathrm{d}\\omega}$）。</div>""",
                },
                {
                    "id": "ss-ch3-s3",
                    "title": "4.4–4.7 频域分析法、调制解调与 LCCDE 求解",
                    "badge": "综合应用",
                    "html": """
<p><strong>LTI 系统频域分析四步法（仅限稳定系统）：</strong>① 求 $X(j\\omega)$；② 求频率响应 $H(j\\omega)$；③ 频域相乘 $Y(j\\omega)=X(j\\omega)H(j\\omega)$；④ 求逆变换 $y(t)=\\mathcal{F}^{-1}\\{Y(j\\omega)\\}$。</p>
<div class="sgFormula"><strong>由 LCCDE 直接求 $H(j\\omega)$：</strong>对 $\\sum_{k=0}^N a_k \\frac{\\mathrm{d}^k y}{\\mathrm{d}t^k}=\\sum_{k=0}^M b_k \\frac{\\mathrm{d}^k x}{\\mathrm{d}t^k}$ 两边取 FT，得<br>
$$H(j\\omega)=\\frac{Y(j\\omega)}{X(j\\omega)}=\\frac{\\sum_{k=0}^M b_k(j\\omega)^k}{\\sum_{k=0}^N a_k(j\\omega)^k}$$
对有理分式做<strong>部分分式展开</strong>再查表反变换即得 $h(t)$（如 $\\frac{j\\omega+3}{(4+j\\omega)(2+j\\omega)}=\\frac{1/2}{2+j\\omega}+\\frac{1/2}{4+j\\omega}\\Rightarrow h(t)=\\frac{1}{2}(e^{-2t}+e^{-4t})u(t)$）。</div>
<div class="sgCallout"><strong>正弦幅度调制与同步解调：</strong><br>
• 调制：$r(t)=s(t)\\cos\\omega_0 t \\leftrightarrow \\frac{1}{2}S(j(\\omega-\\omega_0))+\\frac{1}{2}S(j(\\omega+\\omega_0))$（频谱搬移到 $\\pm\\omega_0$）。<br>
• 同步解调：再乘 $\\cos\\omega_0 t$ 得 $\\frac{1}{2}S(j\\omega)+\\frac{1}{4}S(j(\\omega-2\\omega_0))+\\frac{1}{4}S(j(\\omega+2\\omega_0))$，通过增益为 $2$、截止频率满足 $\\omega_M\\lt\\omega_c\\lt 2\\omega_0-\\omega_M$ 的理想低通滤波器即可无失真恢复 $s(t)$。</div>""",
                },
            ],
        },
        {
            "ch": 4,
            "code": "第6章",
            "title": "信号与系统的时域和频域特性",
            "summary": "从幅频与相频的物理意义出发，掌握信号不失真传输条件、线性/非线性相位与群时延定义、对数模分贝（dB）与一阶系统 Bode 图折线画法，理解理想与非理想滤波器的时频折衷（上升时间、超量、振铃及 Butterworth/Chebyshev/Ellipse 三类逼近）。",
            "focus": [
                "模和相位的物理意义（图 6.1/6.2）：在图像二维傅里叶变换中，<strong>模值对应亮度信息，相位对应图形结构/边缘信息</strong>；相位的改变会显著改变信号时域波形。",
                "不失真传输条件：输出为输入的缩放加纯延时 $y(t)=kx(t-t_0)$ $\\Leftrightarrow$ $h(t)=k\\delta(t-t_0)$ $\\Leftrightarrow$ $H(j\\omega)=ke^{-j\\omega t_0}$（幅频 $|H(j\\omega)|=k$ 为常数、相频 $\\angle H(j\\omega)=-\\omega t_0$ 为过原点的直线）。",
                "群时延（Group Delay）：定义 $\\tau(\\omega)=-\\frac{\\mathrm{d}}{\\mathrm{d}\\omega}\\{\\angle H(j\\omega)\\}$；线性相位系统群时延恒等于常数 $t_0$，非线性相位系统不同频率分量时延不同，导致波形色散失真。",
                "对数模与一阶系统 Bode 图：分贝 $20\\lg|H(j\\omega)|$（$0\\text{dB}\\leftrightarrow 1$，$20\\text{dB}\\leftrightarrow 10$，$-20\\text{dB}\\leftrightarrow 0.1$，$6\\text{dB}\\leftrightarrow 2$）；一阶系统 $H(j\\omega)=\\frac{1}{1+j\\omega\\tau}$ 在折转频率 $\\omega=\\frac{1}{\\tau}$ 处精确值为 $-3\\text{dB}$，高频渐近线斜率 <strong>$-20\\text{dB}/\\text{dec}$</strong>；相频折线在 $0.1/\\tau\\sim 10/\\tau$ 间由 $0$ 线性降到 $-\\frac{\\pi}{2}$（过 $\\frac{1}{\\tau}$ 时为 $-\\frac{\\pi}{4}$）。",
                "理想滤波器时频特性：理想低通 $h(t)=\\frac{\\omega_c}{\\pi}\\operatorname{Sa}(\\omega_c t)$ 为<strong>非因果</strong>（物理不可实时实现）；阶跃响应存在<strong>上升时间（反比于带宽 $\\omega_c$）、超量与振铃（Gibbs 现象）</strong>，体现时域响应快与频域选择性陡之间的根本折衷。",
                "非理想滤波器容限与逼近：容限参数为通带起伏 $\\pm\\delta_1$、阻带起伏 $\\delta_2$、通带边缘 $\\omega_p$、阻带边缘 $\\omega_s$、过渡带 $\\omega_s-\\omega_p$；同阶次从 <strong>Butterworth → Chebyshev → Ellipse</strong>，幅频过渡带越来越窄（逼近越好），但阶跃响应的起伏、超量和振荡越来越剧烈。",
            ],
            "difficult": [
                "Bode 图适用范围陷阱：离散时间系统有效频率仅 $2\\pi$，一般<strong>不采用对数频率坐标</strong>（仅用对数模）；若 $|H(j\\omega)|$ 在某些频点或频段为零（如理想阻带），$\\lg 0\\to -\\infty$，对数模/Bode 图不适用。",
                "一阶系统 Bode 图高频渐近线是每十倍频程下降 $20\\text{dB}$，且在折转频率 $\\omega=1/\\tau$ 处实际曲线比折线低 $3\\text{dB}$（即 $20\\lg(1/\\sqrt{2})=-10\\lg 2\\approx -3\\text{dB}$）。",
                "群时延求导千万别漏负号！若 $\\angle H(j\\omega)=-\\phi-\\omega\\alpha$，则群时延 $\\tau(\\omega)=-\\frac{\\mathrm{d}}{\\mathrm{d}\\omega}(-\\phi-\\omega\\alpha)=+\\alpha$（课件第 16 页印刷曾误写负号，务必按定义 $-\\frac{\\mathrm{d}\\angle H}{\\mathrm{d}\\omega}$ 核对！）。",
            ],
            "logic": "模/相物理意义 → 不失真传输与群时延 → 对数模与一阶 Bode 图 → 理想滤波器(非因果与时频折衷) → 非理想容限与三类逼近",
            "studySections": [
                {
                    "id": "ss-ch4-s1",
                    "title": "6.1–6.2 模相意义、不失真传输与群时延",
                    "badge": "必考概念",
                    "html": """
<p>任何复频谱均可表示为 $X(j\\omega)=|X(j\\omega)|e^{j\\angle X(j\\omega)}$。二维图像实验证明：<strong>模值决定图像亮度信息，相位决定图像轮廓/图形信息</strong>。</p>
<div class="sgFormula"><strong>无失真传输充要条件（带宽内）：</strong><br>
$y(t)=kx(t-t_0) \\iff h(t)=k\\delta(t-t_0) \\iff H(j\\omega)=ke^{-j\\omega t_0}$（$|H(j\\omega)|=k$，$\angle H(j\\omega)=-\\omega t_0$）<br>
<strong>群时延定义：</strong>$\\tau(\\omega) = -\\frac{\\mathrm{d}}{\\mathrm{d}\\omega}\\{\\angle H(j\\omega)\\}$</div>
<div class="sgCallout"><strong>线性相位 vs 非线性相位：</strong>当相频特性为过原点直线 $-\\omega t_0$ 时，所有频率分量经历相同延时 $t_0$，信号仅整体平移不丢失信息；若相位非线性，各频点群时延不同，叠加后产生严重<strong>相位失真</strong>。</div>""",
                },
                {
                    "id": "ss-ch4-s2",
                    "title": "6.2.4 对数模与一阶系统 Bode 图",
                    "badge": "高频绘图",
                    "html": """
<p>工程中采用对数模 $20\\lg|H(j\\omega)|$（单位 dB）作图，既可将级联系统的相乘变为<strong>相加</strong>，又能在有限坐标内展示极宽的频率与幅值范围。</p>
<div class="sgTableWrap"><table>
<thead><tr><th>一阶系统 $H(j\\omega)=\\frac{1}{1+j\\omega\\tau}$</th><th>低频段</th><th>折转频率 $\\omega=\\frac{1}{\\tau}$</th><th>高频段</th></tr></thead>
<tbody>
<tr><td><strong>对数幅频（dB）</strong></td><td>$\\omega\\ll\\frac{1}{\\tau}$：$0\\text{dB}$ 水平线</td><td>精确值 $-10\\lg 2 \\approx -3\\text{dB}$</td><td>$\\omega\\gg\\frac{1}{\\tau}$：斜率 <strong>$-20\\text{dB}/\\text{dec}$</strong></td></tr>
<tr><td><strong>相频折线（rad）</strong></td><td>$\\omega\\le\\frac{0.1}{\\tau}$：$0$</td><td>$-\\frac{\\pi}{4}$</td><td>$\\omega\\ge\\frac{10}{\\tau}$：$-\\frac{\\pi}{2}$（中间按 $-\\frac{\\pi}{4}[\\lg(\\omega\\tau)+1]$ 线性过渡）</td></tr>
</tbody></table></div>
<div class="sgWarn"><strong>常用 dB 换算速记：</strong>$0\\text{dB}\\leftrightarrow 1$，$6\\text{dB}\\leftrightarrow 2$，$20\\text{dB}\\leftrightarrow 10$，$-20\\text{dB}\\leftrightarrow 0.1$，$-3\\text{dB}\\leftrightarrow \\frac{1}{\\sqrt{2}}\\approx 0.707$。</div>""",
                },
                {
                    "id": "ss-ch4-s3",
                    "title": "6.3–6.4 理想与非理想滤波器的时频折衷",
                    "badge": "核心比较",
                    "html": """
<p>理想低通滤波器 $|\\omega|\\lt\\omega_c$ 增益为 $1$，其冲激响应 $h(t)=\\frac{\\omega_c}{\\pi}\\operatorname{Sa}(\\omega_c t)$ 在 $t\\lt 0$ 非零，因此是<strong>非因果系统</strong>，实时滤波中物理不可实现。</p>
<div class="sgTableWrap"><table>
<thead><tr><th>比较项目</th><th>Butterworth（巴特沃兹）</th><th>Chebyshev（切比雪夫）</th><th>Ellipse（椭圆函数）</th></tr></thead>
<tbody>
<tr><td><strong>幅频过渡带陡度（同阶）</strong></td><td>最缓（通带最平坦）</td><td>较陡（通带或阻带有等波纹）</td><td><strong>最陡</strong>（通带阻带均有波纹）</td></tr>
<tr><td><strong>时域阶跃响应特性</strong></td><td><strong>超量最小、振荡最轻</strong></td><td>起伏与超量增大</td><td><strong>起伏、超量与振荡最剧烈</strong></td></tr>
</tbody></table></div>
<div class="sgTip"><strong>时频折衷总规律：</strong>① 同类滤波器阶数越高，过渡带越窄但系统越复杂；② $\\omega_c\\uparrow$ 时 $h(t)$ 主瓣变窄、阶跃上升时间 $t_r\\propto \\frac{\\pi}{\\omega_c}$ 变短，但带宽变宽抗高频噪声变差。</div>""",
                },
            ],
        },
        {
            "ch": 5,
            "code": "第7章",
            "title": "采样",
            "summary": "数字信号处理的桥梁：透彻掌握冲激串理想采样的频域周期延拓机制、采样定理（奈奎斯特率 $2\\omega_M$ 与奈奎斯特频率 $\\omega_M$）、带限内插重建与零阶保持补偿、欠采样混叠分析、连续信号的离散时间处理（C/D 与 D/C 等效频响）以及离散信号的抽取（减采样）与内插（增采样）。",
            "focus": [
                "冲激串采样公式：$x_p(t)=x(t)p(t)=\\sum_{n=-\\infty}^{\\infty}x(nT)\\delta(t-nT) \\leftrightarrow X_p(j\\omega)=\\frac{1}{T}\\sum_{k=-\\infty}^{\\infty}X(j(\\omega-k\\omega_s))$（时域理想采样 $\\Leftrightarrow$ 频域以 $\\omega_s=\\frac{2\\pi}{T}$ 周期延拓、幅度乘 $\\frac{1}{T}$）。",
                "采样定理（无混叠重建三条件）：① 信号带限于 $\\omega_M$（$|\\omega|>\\omega_M$ 时 $X(j\\omega)=0$）；② 采样频率 $\\omega_s>2\\omega_M$（<strong>$2\\omega_M$ 称奈奎斯特率</strong>，<strong>$\\omega_M$ 称奈奎斯特频率</strong>）；③ 重建理想低通滤波器增益为 $T$、截止频率 $\\omega_M<\\omega_c<\\omega_s-\\omega_M$（常取 $\\omega_s/2$）。",
                "时域带限内插公式：$x_r(t)=\\sum_{n=-\\infty}^{\\infty}x(nT)\\frac{\\omega_c T}{\\pi}\\operatorname{Sa}(\\omega_c(t-nT))$；零阶保持（ZOH）冲激响应为 $[0,T]$ 矩形脉冲，$H_0(j\\omega)=\\frac{2\\sin(T\\omega/2)}{\\omega}e^{-j\\omega T/2}$，精确重建需级联补偿滤波器 $H_r(j\\omega)=H(j\\omega)/H_0(j\\omega)$。",
                "欠采样与混叠（Aliasing）：当 $\\omega_s<2\\omega_M$ 时频谱交叠，高频分量折叠落入低通通带变成假低频（如 $\\cos(\\omega_0 t)$ 在 $\\omega_s/2<\\omega_0<\\omega_s$ 时折叠为频率 $\\omega_s-\\omega_0$）；记住四大时频对偶：<strong>时域离散↔频域周期，时域周期↔频域离散，时限↔非带限，带限↔非时限</strong>。",
                "连续信号的离散时间处理（C/D → $H_d(e^{j\\Omega})$ → D/C）：数字角频率与模拟角频率关系 <strong>$\\Omega=\\omega T$</strong>，$X_d(e^{j\\Omega})=X_p(j\\Omega/T)$；在带限且满足采样定理前提下，整体等效为连续 LTI 系统 <strong>$H_c(j\\omega)=H_d(e^{j\\omega T})\\;(|\\omega|<\\omega_s/2)$</strong>，即 $H_d(e^{j\\Omega})=H_c(j\\frac{\\Omega}{T})\\;(|\\Omega|<\\pi)$。",
                "离散信号采样、抽取与内插：离散冲激串采样无混叠需 $\\omega_s=\\frac{2\\pi}{N}>2\\omega_M$；<strong>抽取（减采样）</strong> $x_b[n]=x[nN]\\leftrightarrow X_b(e^{j\\omega})=X_p(e^{j\\omega/N})$ 使频带展宽 $N$ 倍；<strong>内插（增采样）</strong>补零使频带压缩 $N$ 倍再接低通滤波；非整数倍转换（例 7.5）须“先增采样再减采样”以防混叠。",
            ],
            "difficult": [
                "名词千万别反：<strong>奈奎斯特率（Nyquist rate）$= 2\\omega_M$</strong>，<strong>奈奎斯特频率（Nyquist frequency）$= \\omega_M$</strong>！计算乘积信号 $x_1(t)x_2(t)$ 的最高频率时，由频域卷积得 $\\omega_{\\max}=\\omega_1+\\omega_2$，故奈奎斯特率为 $2(\\omega_1+\\omega_2)$！",
                "对调制信号 $x(t)\\cos(\\omega_0 t)$ 求奈奎斯特率（作业 7.4(d)）：若 $x(t)$ 的奈奎斯特率为 $\\omega_0$，则 $x(t)$ 最高频率是 $\\omega_0/2$（不是 $\\omega_0$！），搬移 $\\pm\\omega_0$ 后最高频率为 $\\frac{3}{2}\\omega_0$，故新奈奎斯特率为 $3\\omega_0$。",
                "连续信号经 $T$ 采样再经 $N$ 抽取，等效于直接以 $NT$ 采样；做有理数倍重采样（如将带宽 $\\frac{2\\pi}{9}$ 展宽到 $\\pi$，即 $\\frac{9}{2}$ 倍）时，先增采样 $L=2$（压缩到 $\\frac{\\pi}{9}$），再减采样 $M=9$（展宽到 $\\pi$），顺序不能颠倒！",
            ],
            "logic": "理想冲激串采样与采样定理 → 带限内插与零阶保持 → 欠采样混叠与时频对偶 → C/D与D/C离散化处理 → 离散抽取与内插",
            "studySections": [
                {
                    "id": "ss-ch5-s1",
                    "title": "7.1–7.2 采样定理、带限内插与零阶保持",
                    "badge": "必考大题",
                    "html": """
<p>用周期冲激串 $p(t)=\\sum_{n=-\\infty}^{\\infty}\\delta(t-nT)$ 乘以连续信号 $x(t)$，时域相乘对应频域卷积，使 $X(j\\omega)$ 以采样频率 $\\omega_s=\\frac{2\\pi}{T}$ 为周期延拓：</p>
<div class="sgFormula">$X_p(j\\omega)=\\frac{1}{2\\pi}[X(j\\omega)*P(j\\omega)] = \\frac{1}{T}\\sum_{k=-\\infty}^{\\infty} X(j(\\omega-k\\omega_s))$</div>
<div class="sgCallout"><strong>无失真离散化与恢复三大条件：</strong><br>
1. $x(t)$ <strong>带限于 $\\omega_M$</strong>（$|\\omega|\\gt\\omega_M$ 时 $X(j\\omega)=0$）；<br>
2. 采样角频率 <strong>$\\omega_s \\gt 2\\omega_M$</strong>（奈奎斯特率 $2\\omega_M$，奈奎斯特频率 $\\omega_M$，最大允许采样间隔 $T\\lt\\frac{\\pi}{\\omega_M}$）；<br>
3. 重建理想低通滤波器增益为 <strong>$T$</strong>，截止频率满足 <strong>$\\omega_M \\lt \\omega_c \\lt \\omega_s-\\omega_M$</strong>。</div>
<p><strong>零阶保持（ZOH）：</strong>实际电路常用 $h_0(t)=u(t)-u(t-T)$ 保持样值，其频响 $H_0(j\\omega)=\\frac{2\\sin(T\\omega/2)}{\\omega}e^{-j\\omega T/2}$，需串联补偿滤波器 $H_r(j\\omega)=\\frac{e^{j\\omega T/2}H(j\\omega)}{2\\sin(T\\omega/2)/\\omega}$ 才能无失真恢复。</p>""",
                },
                {
                    "id": "ss-ch5-s2",
                    "title": "7.3–7.4 欠采样混叠与连续信号的离散时间处理",
                    "badge": "高频计算",
                    "html": """
<p>当 $\\omega_s \\lt 2\\omega_M$ 时相邻延拓频谱交叉产生<strong>混叠（Aliasing）</strong>。对单频余弦 $\\cos(\\omega_0 t)$，若 $\\frac{\\omega_s}{2}\\lt\\omega_0\\lt\\omega_s$，则移位副本 $\\omega_s-\\omega_0$ 落入低通通带 $[-\\frac{\\omega_s}{2}, \\frac{\\omega_s}{2}]$ 内，重建输出变为低频余弦 $\\cos((\\omega_s-\\omega_0)t)$。</p>
<div class="sgFormula"><strong>C/D → $H_d(e^{j\\Omega})$ → D/C 核心换算公式：</strong><br>
数字频率与模拟频率映射：<strong>$\\Omega = \\omega T$</strong>，$X_d(e^{j\\Omega})=X_p(j\\frac{\\Omega}{T})$；<br>
等效频率响应：<strong>$H_d(e^{j\\Omega}) = H_c(j\\frac{\\Omega}{T}),\\quad |\\Omega|\\lt\\pi$</strong>（例：带限数字微分器 $H_d(e^{j\\Omega})=j\\frac{\\Omega}{T},\\;|\\Omega|\\lt\\pi$）。</div>""",
                },
                {
                    "id": "ss-ch5-s3",
                    "title": "7.5 离散时间信号采样、抽取与内插",
                    "badge": "易混区分",
                    "html": """
<div class="sgTableWrap"><table>
<thead><tr><th>操作</th><th>时域定义</th><th>频域关系</th><th>物理效果</th></tr></thead>
<tbody>
<tr><td><strong>离散脉冲串采样</strong></td><td>$x_p[n]=x[n]\\sum\\delta[n-kN]$</td><td>$X_p(e^{j\\omega})=\\frac{1}{N}\\sum_{k=0}^{N-1}X(e^{j(\\omega-k\\omega_s)})$</td><td>频谱以 $\\omega_s=\\frac{2\\pi}{N}$ 周期重复，无混叠需 $\\omega_s\\gt 2\\omega_M$</td></tr>
<tr><td><strong>抽取（减采样）</strong></td><td>$x_b[n]=x[nN]$</td><td>$X_b(e^{j\\omega})=X_p(e^{j\\omega/N})$</td><td>频带<strong>展宽 $N$ 倍</strong>，提高传输率（防混叠需先带限于 $\\pi/N$）</td></tr>
<tr><td><strong>内插（增采样）</strong></td><td>相邻点间补 $N-1$ 个零再低通</td><td>$X_p(e^{j\\omega})=X_b(e^{j\\omega N})$</td><td>频带<strong>压缩 $N$ 倍</strong>，节省传输频带</td></tr>
</tbody></table></div>""",
                },
            ],
        },
        {
            "ch": 6,
            "code": "第8章",
            "title": "通信系统",
            "summary": "傅里叶分析在通信工程中的系统应用：理解调制必要性与各类调制体制，精通 DSB-SC 调制与同步解调（含载波相位差效应）、标准 AM 调制与非同步包络检波（调制指数 $m$ 与 $RC$ 参数约束）、频分复用 FDM、单边带 SSB（滤波法与移相法），以及脉冲载波 TDM、PAM 码间干扰消除与 PCM 速率计算。",
            "focus": [
                "调制核心原因：① 适应信道传输特性；② 信道带宽远大于单路基带带宽（便于复用）；③ 天线有效辐射尺寸约 $\\ge\\lambda/10$，语音基带天线需几十公里无法制造，调制将频谱搬移至高频段便于发射。",
                "正弦幅度调制 DSB-SC：$y(t)=x(t)\\cos\\omega_c t \\leftrightarrow Y(j\\omega)=\\frac{1}{2}[X(j(\\omega-\\omega_c))+X(j(\\omega+\\omega_c))]$；无混叠条件 $\\omega_c>\\omega_M$；带宽 $2\\omega_M$。",
                "同步解调（相干解调）：乘同频载波 $\\cos(\\omega_c t+\\varphi_c)$ 得 $w(t)=\\frac{1}{2}x(t)\\cos(\\theta_c-\\varphi_c)+\\frac{1}{2}x(t)\\cos(2\\omega_c t+\\theta_c+\\varphi_c)$；理想低通截止频率 $\\omega_M<W<2\\omega_c-\\omega_M$；要求<strong>严格同频且相位同步</strong>（当 $\\theta_c-\\varphi_c=\\pm\\frac{\\pi}{2}$ 时 $\\cos(\\pm\\frac{\\pi}{2})=0$ 完全失效！工程靠锁相环 PLL 同步）。",
                "标准 AM 与非同步包络检波：$y(t)=[A+x(t)]\\cos\\omega_c t$，要求 $A\\ge|x(t)|_{\\max}$（调制指数 $m=\\frac{|x(t)|_{\\max}}{A}\\in(0,1]$，通常折衷取 $0.5\\sim 0.8$ 兼顾功率利用率与检波效果）；RC 包络检波时间常数须满足 <strong>$\\frac{1}{f_c}\\le RC\\le\\frac{1}{f_M}$</strong>。",
                "FDM 与 SSB：FDM 将多路基带搬移至互不重叠频段相加，接收端先<strong>带通滤波解复用</strong>再同步解调；SSB 只传单边带节省一半带宽，产生方法有①<strong>滤波法</strong>（DSB 后接边带滤波器）与②<strong>移相法</strong>（利用 Hilbert $90^\\circ$ 移相器 $H(j\\omega)=-j\\operatorname{sgn}(\\omega)$ 抵消一边带）。",
                "脉冲载波、TDM、PAM 与 PCM：脉冲串调制无混叠需 $\\omega_c=\\frac{2\\pi}{T}\\ge 2\\omega_M$，与脉宽 $\\Delta$ 无关故可分配时隙实现 <strong>TDM</strong>；PAM 码间干扰（ISI）由信道带限与非线性相位引起，消除需采用采样时刻过零的脉冲（如 $\\operatorname{Sa}(\\pi t/T_1)$ 或工程常用的<strong>升余弦滚降成形滤波器</strong>）+ 信道均衡；PCM 话音典型速率 $8\\text{kHz}\\times 8\\text{bit}=64\\text{kbit/s}$。",
            ],
            "difficult": [
                "同步解调相位差考点：调制载波 $\\cos(\\omega_c t+\\theta_c)$、解调载波 $\\cos(\\omega_c t+\\varphi_c)$ 时，低通滤出输出衰减为 $\\cos(\\theta_c-\\varphi_c)x(t)$（若低通增益为 2）；当相位差为 $\\pm\\frac{\\pi}{2}$ 时输出恒为 $0$！",
                "标准 AM 调制指数折衷：载波分量 $A\\cos\\omega_c t$ 不携带信息，从<strong>功率利用率</strong>看 $m$ 越大越好（最大 $1$），从<strong>包络检波不失真</strong>看 $m$ 越小越好，故工程折衷取 $0.5\\sim 0.8$。",
                "移相法产生 SSB 极易弄混加减号：上路 $y_1=x(t)\\cos\\omega_c t$，下路经 $H(j\\omega)=-j\\;(\\omega>0),\\;+j\\;(\\omega<0)$ 再乘 $\\sin\\omega_c t$ 得 $y_2$，相加 $y_1+y_2$ 得<strong>下边带 LSB</strong>，相减 $y_1-y_2$ 得<strong>上边带 USB</strong>！",
            ],
            "logic": "调制目的与分类 → DSB-SC与同步解调(相位差) → 标准AM与包络检波 → FDM与SSB(滤波/移相) → 脉冲调制/TDM/PAM防ISI/PCM",
            "studySections": [
                {
                    "id": "ss-ch6-s1",
                    "title": "8.1–8.2 DSB-SC 同步解调 vs 标准 AM 包络解调",
                    "badge": "核心对比",
                    "html": """
<div class="sgTableWrap"><table>
<thead><tr><th>对比维度</th><th>抑制载波双边带（DSB-SC）</th><th>标准带载波调幅（AM）</th></tr></thead>
<tbody>
<tr><td><strong>已调信号</strong></td><td>$y(t)=x(t)\\cos\\omega_c t$</td><td>$y(t)=[A+x(t)]\\cos\\omega_c t$（$A\\ge |x(t)|_{\\max}$）</td></tr>
<tr><td><strong>调制指数 / 功率</strong></td><td>无载波浪费，功率利用率高</td><td>$m=\\frac{|x(t)|_{\\max}}{A}\\in(0,1]$（折衷取 $0.5\\sim 0.8$），载波浪费功率</td></tr>
<tr><td><strong>解调方式</strong></td><td><strong>同步解调</strong>（乘同频同相载波 + LPF，$\\omega_M\\lt W\\lt 2\\omega_c-\\omega_M$）</td><td><strong>非同步包络检波</strong>（二极管半波整流 + RC 低通，$\\frac{1}{f_c}\\le RC\\le\\frac{1}{f_M}$）</td></tr>
<tr><td><strong>适用场景</strong></td><td>点对点通信（接收端需锁相环较复杂）</td><td>广播通信（接收机极其简单廉价）</td></tr>
</tbody></table></div>
<div class="sgWarn"><strong>载波相位误差公式：</strong>若调制/解调载波相位差为 $\\Delta\\phi=\\theta_c-\\varphi_c$，则同步解调低通前低频项为 $\\frac{1}{2}x(t)\\cos(\\Delta\\phi)$；当 $\\Delta\\phi=\\pm\\frac{\\pi}{2}$ 时输出完全消失！</div>""",
                },
                {
                    "id": "ss-ch6-s2",
                    "title": "8.3–8.4 频分复用（FDM）与单边带调制（SSB）",
                    "badge": "频谱分析",
                    "html": """
<p><strong>频分多路复用（FDM）：</strong>用不同载频 $\\omega_a, \\omega_b, \\omega_c$ 将各路信号搬移到互不重叠的频段后相加传输；接收端先用<strong>带通滤波器</strong>解复用分离出单路信号，再同步解调恢复基带。</p>
<div class="sgCallout"><strong>SSB 带宽仅为 DSB 的一半（$\\omega_M$），两种实现方案：</strong><br>
1. <strong>滤波法</strong>：先 DSB 调制，再用理想低通（截止 $\\omega_c$）滤出下边带 LSB 或高通滤出上边带 USB；<br>
2. <strong>移相法</strong>：支路 1 为 $x(t)\\cos\\omega_c t$，支路 2 先经 $90^\\circ$ 移相器 $H(j\\omega)=\\begin{cases}-j,&\\omega\\gt 0\\\\+j,&\\omega\\lt 0\\end{cases}$ 再乘 $\\sin\\omega_c t$；两路<strong>相加得下边带 LSB，相减得上边带 USB</strong>。</div>""",
                },
                {
                    "id": "ss-ch6-s3",
                    "title": "8.5–8.6 脉冲载波、TDM、PAM 码间干扰与 PCM",
                    "badge": "数字通信基础",
                    "html": """
<p>脉冲串载波调制无混叠条件为 $\\frac{2\\pi}{T}\\ge 2\\omega_M$，且与脉宽 $\\Delta$ 无关，因此可在一个周期内为多路信号分配互不重叠的时隙，实现<strong>时分多路复用（TDM）</strong>。</p>
<div class="sgFormula"><strong>消除 PAM 码间干扰（ISI）的奈奎斯特准则：</strong><br>
ISI 成因：① 信道带宽有限使脉冲展宽；② 非线性相位引起群时延色散。<br>
消除方法：采用所有相邻采样判决时刻均过零的带限脉冲，如 $p(t)=\\frac{T_1\\sin(\\pi t/T_1)}{\\pi t}$ 或工程常用的<strong>升余弦滚降成形滤波器</strong>（$P(j\\omega)$ 关于 $\\frac{\\pi}{T_1}$ 奇对称），并辅以信道幅度/相位均衡。</div>
<div class="sgTip"><strong>PCM 话音速率经典计算：</strong>话音带限 $3\\text{kHz}$ → $8\\text{kHz}$ 采样（留保护带）→ $8$ 位二进制量化编码 → 数据速率 $= 8\\text{kHz}\\times 8\\text{bit} = 64\\text{kbit/s}$。</div>""",
                },
            ],
        },
        {
            "ch": 7,
            "code": "第9章",
            "title": "拉普拉斯变换",
            "summary": "连续时间信号与系统复频域分析总纲：掌握双边拉氏变换定义与收敛域（ROC）六大规律、零极点图及几何求值法、部分分式展开反变换、性质表（表 9.1 含初值/终值定理）与常用变换对（表 9.2）、用系统函数 $H(s)$ 及 ROC 判定因果与稳定性，以及单边拉氏变换求解含非零初始条件的增量线性系统。",
            "focus": [
                "双边拉氏变换定义：$X(s)=\\int_{-\\infty}^{\\infty}x(t)e^{-st}\\mathrm{d}t=\\mathcal{F}[x(t)e^{-\\sigma t}]$（$s=\\sigma+j\\omega$）；只有<strong>代数表达式 + 收敛域 ROC</strong> 共同才能唯一确定 $x(t)$；当 ROC 包含 $j\\omega$ 轴时，$X(j\\omega)=X(s)|_{s=j\\omega}$。",
                "ROC 六大规律：① 平行于 $j\\omega$ 轴的带状区域；② ROC 内无任何极点；③ 时限绝对可积信号的 ROC 为整个 $s$ 平面；④ 右边信号 ROC 在最右极点右侧；⑤ 左边信号 ROC 在最左极点左侧；⑥ 双边信号 ROC 为两相邻极点间的竖直带状区（若无重叠则拉氏变换不存在）。",
                "拉氏反变换（部分分式展开法）：将有理 $X(s)$ 拆成一阶/高阶分式之和，按总 ROC 与各极点的相对位置判定每一项是右边（$\\operatorname{Re}\\{s\\}>-a\\leftrightarrow e^{-at}u(t)$）还是左边（$\\operatorname{Re}\\{s\\}<-a\\leftrightarrow -e^{-at}u(-t)$）。",
                "零极点图几何求值：$|X(s_1)|=|M|\\frac{\\prod|s_1-\\beta_i|}{\\prod|s_1-\\alpha_j|}$，$\angle X(s_1)=\\sum\\angle(s_1-\\beta_i)-\\sum\\angle(s_1-\\alpha_j)$；特例：一阶全通系统 $H(s)=\\frac{s-a}{s+a}\\;(a>0)$ 零极点关于虚轴对称，$|H(j\\omega)|\\equiv 1$。",
                "系统函数 $H(s)=\\frac{Y(s)}{X(s)}$ 与系统性质：对于<strong>有理 $H(s)$</strong>，因果 $\\Leftrightarrow$ ROC 在最右极点右侧；BIBO 稳定 $\\Leftrightarrow$ ROC 包含 $j\\omega$ 轴；<strong>因果且稳定 $\\Leftrightarrow$ 全部极点位于 $s$ 平面左半开平面（$\\operatorname{Re}\\{p_i\\}<0$）</strong>；负反馈闭环 $H(s)=\\frac{H_1(s)}{1+G(s)H_1(s)}$。",
                "单边拉氏变换（表 9.3）：$\\mathcal{X}(s)=\\int_{0^-}^{\\infty}x(t)e^{-st}\\mathrm{d}t$，专用于求解非零初值 LCCDE（增量线性系统）；核心差异在时域微分：$\\frac{\\mathrm{d}x}{\\mathrm{d}t}\\leftrightarrow s\\mathcal{X}(s)-x(0^-)$，$\\frac{\\mathrm{d}^2 x}{\\mathrm{d}t^2}\\leftrightarrow s^2\\mathcal{X}(s)-sx(0^-)-x'(0^-)$，自然分离<strong>零输入响应</strong>与<strong>零状态响应</strong>。",
            ],
            "difficult": [
                "因果性逆命题陷阱（课件例 2 必考！）：$H(s)=\\frac{e^s}{s+1}\\;(\\operatorname{Re}\\{s\\}>-1)$ 的 ROC 在最右极点右侧，但因 $H(s)$ <strong>非有理</strong>，其冲激响应 $h(t)=e^{-(t+1)}u(t+1)$ 是<strong>非因果</strong>的！只有 $H(s)$ 为有理函数时，“ROC 在最右极点右侧”才等价于因果！",
                "初值与终值定理适用前提千万不能忘：两者都要求 $x(t)$ 为因果信号（$t<0$ 为 0）且在 $t=0$ 处不含冲激或高阶奇异函数（即有理函数须严格真分式）；终值定理 $\\lim_{t\\to\\infty}x(t)=\\lim_{s\\to 0}sX(s)$ 还额外要求 $X(s)$ 除在原点可有<strong>单极点</strong>外，其余极点必须全在左半开平面！",
                "同式异 ROC 反变换易漏负号：左边信号 $-e^{-at}u(-t)\\leftrightarrow\\frac{1}{s+a}\\;(\\operatorname{Re}\\{s\\}<-a)$，拆出的每一项若其极点在 ROC 右侧，反变换为左边信号，前面一定要带<strong>负号</strong>！",
            ],
            "logic": "双边拉氏变换与ROC六规律 → 零极点图与部分分式反变换 → 几何求值与性质表(初/终值定理) → H(s)判因果稳定与互联 → 单边拉氏解初值问题",
            "studySections": [
                {
                    "id": "ss-ch7-s1",
                    "title": "9.1–9.3 双边拉氏变换、ROC 六大规律与部分分式反变换",
                    "badge": "必考大题",
                    "html": """
<p>拉普拉斯变换在傅里叶变换中引入实衰减因子 $e^{-\\sigma t}$，使不满足 Dirichlet 条件的信号也能收敛：$X(s)=\\int_{-\\infty}^{\\infty}x(t)e^{-st}\\mathrm{d}t=\\mathcal{F}[x(t)e^{-\\sigma t}]$。</p>
<div class="sgFormula"><strong>同表达式不同 ROC 的最经典对照：</strong><br>
因果右边信号：$e^{-at}u(t) \\longleftrightarrow \\frac{1}{s+a},\\quad \\operatorname{Re}\\{s\\} \\gt -a$<br>
反因果左边信号：$-e^{-at}u(-t) \\longleftrightarrow \\frac{1}{s+a},\\quad \\operatorname{Re}\\{s\\} \\lt -a$</div>
<div class="sgTip"><strong>部分分式展开三步反变换（以 $X(s)=\\frac{1}{(s+1)(s+2)}=\\frac{1}{s+1}-\\frac{1}{s+2}$ 为例）：</strong><br>
• 若 $\\operatorname{Re}\\{s\\}\\gt -1$（右边）：两项均取右边 $\\Rightarrow x(t)=(e^{-t}-e^{-2t})u(t)$；<br>
• 若 $\\operatorname{Re}\\{s\\}\\lt -2$（左边）：两项均取左边 $\\Rightarrow x(t)=(-e^{-t}+e^{-2t})u(-t)$；<br>
• 若 $-2\\lt\\operatorname{Re}\\{s\\}\\lt -1$（双边）：$\\frac{1}{s+1}$ 取左边、$-\\frac{1}{s+2}$ 取右边 $\\Rightarrow x(t)=-e^{-t}u(-t)-e^{-2t}u(t)$。</div>""",
                },
                {
                    "id": "ss-ch7-s2",
                    "title": "9.4–9.6 零极点几何求值、性质表（表 9.1）与初/终值定理",
                    "badge": "必背表9.1/9.2",
                    "html": """
<div class="sgTableWrap"><table>
<thead><tr><th>拉氏变换性质</th><th>时域操作</th><th>$s$ 域表达式</th><th>ROC 变化</th></tr></thead>
<tbody>
<tr><td>线性 / 卷积</td><td>$ax_1+bx_2$ / $x_1*x_2$</td><td>$aX_1+bX_2$ / $X_1(s)X_2(s)$</td><td>至少包含 $R_1\\cap R_2$（零极点抵消可扩大）</td></tr>
<tr><td>时移 / $s$ 域平移</td><td>$x(t-t_0)$ / $e^{s_0 t}x(t)$</td><td>$e^{-st_0}X(s)$ / $X(s-s_0)$</td><td>$R$ 不变 / $R+\\operatorname{Re}\\{s_0\\}$</td></tr>
<tr><td>时域尺度 / 反转</td><td>$x(at)$ / $x(-t)$</td><td>$\\frac{1}{|a|}X(\\frac{s}{a})$ / $X(-s)$</td><td>$aR$ / $-R$</td></tr>
<tr><td>时域微分 / $s$ 域微分</td><td>$\\frac{\\mathrm{d}x}{\\mathrm{d}t}$ / $-tx(t)$</td><td>$sX(s)$ / $\\frac{\\mathrm{d}X(s)}{\\mathrm{d}s}$</td><td>至少 $R$ / $R$</td></tr>
<tr><td>时域积分</td><td>$\\int_{-\\infty}^t x(\\tau)\\mathrm{d}\\tau$</td><td>$\\frac{1}{s}X(s)$</td><td>至少 $R\\cap\\{\\operatorname{Re}\\{s\\}\\gt 0\\}$</td></tr>
</tbody></table></div>
<div class="sgFormula"><strong>初值定理与终值定理（$x(t)$ 因果且 $t=0$ 无冲激）：</strong><br>
$x(0^+)=\\lim_{s\\to\\infty}sX(s)$；$\\quad \\lim_{t\\to\\infty}x(t)=\\lim_{s\\to 0}sX(s)$（仅当除 $s=0$ 单极点外其余极点全在左半开平面）。</div>""",
                },
                {
                    "id": "ss-ch7-s3",
                    "title": "9.7–9.9 系统函数 $H(s)$ 判定与单边拉氏解初值问题",
                    "badge": "期末压轴",
                    "html": """
<div class="sgCallout"><strong>用系统函数 $H(s)$ 判定 LTI 系统特性（三大黄金结论）：</strong><br>
1. <strong>稳定性</strong>：稳定 $\\iff$ $H(s)$ 的 ROC 包含虚轴（$j\\omega$ 轴）；<br>
2. <strong>因果性</strong>：因果 $\\implies$ ROC 在最右极点右侧；当且仅当 $H(s)$ 为<strong>有理函数</strong>时逆命题成立；<br>
3. <strong>因果且稳定</strong>（有理 $H(s)$）：充要条件是<strong>全部极点严格位于左半 $s$ 平面（$\\operatorname{Re}\\{p_i\\}\\lt 0$）</strong>。</div>
<div class="sgFormula"><strong>单边拉普拉斯变换 $\\mathcal{X}(s)=\\int_{0^-}^{\\infty}x(t)e^{-st}\\mathrm{d}t$ 微分性质：</strong><br>
$\\frac{\\mathrm{d}x}{\\mathrm{d}t} \\leftrightarrow s\\mathcal{X}(s) - x(0^-), \\qquad \\frac{\\mathrm{d}^2 x}{\\mathrm{d}t^2} \\leftrightarrow s^2\\mathcal{X}(s) - sx(0^-) - x'(0^-)$<br>
对含非零初值的 LCCDE 取单边拉氏变换，输出自然拆为 <strong>$\\mathcal{Y}(s) = \\mathcal{Y}_{zi}(s) + \\mathcal{Y}_{zs}(s)$</strong>（零输入响应 + 零状态响应），再部分分式反变换即可！</div>""",
                },
            ],
        },
    ]


def build_questions_ch1_4():
    qs = []

    def add(item):
        qs.append(item)

    # ==================== CH 1 (ch=0): 信号与系统 ====================
    # Homework P46: 1.3(c), 1.8(d), 1.9, 1.13, 1.27(b), 1.28(b)
    add({
        "id": "ss-hw1-1", "ch": 0, "chCode": "第1章", "paper": "HW1", "paperLabel": "第1章课后作业 (P46)",
        "origType": "课后作业 1.3(c)", "t": "计算与分析题", "n": 1, "w": 8, "ex": True,
        "q": "【作业 1.3(c)】确定连续时间信号 $x_3(t)=\\cos(t)$ 的总能量 $E_\\infty$ 和平均功率 $P_\\infty$，并判断它属于能量信号还是功率信号。",
        "ans": "答：$E_\\infty=\\infty$，$P_\\infty=\\frac{1}{2}$，属于**功率信号**。\n推导：\n1. $x_3(t)=\\cos(t)$ 是周期为 $T_0=2\\pi$ 的周期信号。\n2. 总能量：\n$$E_\\infty=\\int_{-\\infty}^{\\infty}\\cos^2(t)\\mathrm{d}t=\\int_{-\\infty}^{\\infty}\\frac{1+\\cos(2t)}{2}\\mathrm{d}t=\\infty$$\n3. 平均功率（周期信号只需在一个周期内求平均）：\n$$P_\\infty=\\frac{1}{2\\pi}\\int_{0}^{2\\pi}\\cos^2(t)\\mathrm{d}t=\\frac{1}{2\\pi}\\int_{0}^{2\\pi}\\frac{1+\\cos(2t)}{2}\\mathrm{d}t=\\frac{1}{2}$$",
        "key": "周期信号 $E_\\infty=\\infty$，平均功率 $P_\\infty=\\frac{1}{T_0}\\int_{T_0}|x(t)|^2\\mathrm{d}t=\\frac{1}{2}$"
    })
    add({
        "id": "ss-hw1-2", "ch": 0, "chCode": "第1章", "paper": "HW1", "paperLabel": "第1章课后作业 (P46)",
        "origType": "课后作业 1.8(d)", "t": "计算与分析题", "n": 2, "w": 8,
        "q": "【作业 1.8(d)】将复指数信号 $x_4(t)=je^{(-2+j100)t}$ 的实部表示为 $Ae^{-\\alpha t}\\cos(\\omega t+\\phi)$ 的形式，其中 $A,\\alpha,\\omega,\\phi$ 均为实数，且满足 $A>0,\\;-\\pi<\\phi\\le\\pi$。",
        "ans": "答：$\\operatorname{Re}\\{x_4(t)\\}=e^{-2t}\\cos\\left(100t+\\frac{\\pi}{2}\\right)$，即 $A=1,\\;\\alpha=2,\\;\\omega=100,\\;\\phi=\\frac{\\pi}{2}$。\n推导：\n利用 $j=e^{j\\pi/2}$，将 $x_4(t)$ 化为极坐标指数形式：\n$$x_4(t)=e^{j\\pi/2}\\cdot e^{-2t}e^{j100t}=e^{-2t}e^{j(100t+\\pi/2)}$$\n由欧拉公式取实部：\n$$\\operatorname{Re}\\{x_4(t)\\}=e^{-2t}\\cos\\left(100t+\\frac{\\pi}{2}\\right)\\;(=-e^{-2t}\\sin 100t)$$\n对照标准形式 $Ae^{-\\alpha t}\\cos(\\omega t+\\phi)$，得 $A=1>0,\\;\\alpha=2,\\;\\omega=100,\\;\\phi=\\frac{\\pi}{2}\\in(-\\pi,\\pi]$。",
        "key": "$j=e^{j\\pi/2}$，取实部得 $e^{-2t}\\cos(100t+\\frac{\\pi}{2})$"
    })
    add({
        "id": "ss-hw1-3", "ch": 0, "chCode": "第1章", "paper": "HW1", "paperLabel": "第1章课后作业 (P46)",
        "origType": "课后作业 1.9", "t": "计算与分析题", "n": 3, "w": 10, "ex": True,
        "q": "【作业 1.9】判断下列各信号是否为周期信号；若是周期信号，求出其基波周期：\n(a) $x_1(t)=je^{j10t}$；\n(b) $x_2(t)=e^{(-1+j)t}$；\n(c) $x_3[n]=e^{j\\frac{7\\pi}{5}n}$；\n(d) $x_4[n]=3e^{j\\frac{3\\pi}{5}(n+1/2)}$；\n(e) $x_5[n]=3e^{j\\frac{3}{5}(n+1/2)}$。",
        "ans": "解析：\n- **(a) 周期**：$\\omega_0=10$，基波周期 $T_0=\\frac{2\\pi}{10}=\\frac{\\pi}{5}$。\n- **(b) 非周期**：$x_2(t)=e^{-t}e^{jt}$，幅值 $|x_2(t)|=e^{-t}$ 随 $t$ 单调衰减，不可能满足 $x_2(t+T)=x_2(t)$。\n- **(c) 周期**：$\\omega_0=\\frac{7\\pi}{5}$，$\\frac{\\omega_0}{2\\pi}=\\frac{7}{10}$ 为有理数（$7$ 与 $10$ 互质），故基波周期 $N=10$。\n- **(d) 周期**：$x_4[n]=3e^{j\\frac{3\\pi}{10}}\\cdot e^{j\\frac{3\\pi}{5}n}$，常数相移不影响周期；$\\frac{\\omega_0}{2\\pi}=\\frac{3\\pi/5}{2\\pi}=\\frac{3}{10}$ 为既约分数，故基波周期 $N=10$。\n- **(e) 非周期**：$\\omega_0=\\frac{3}{5}$，$\\frac{\\omega_0}{2\\pi}=\\frac{3}{10\\pi}$ 为无理数，找不到正整数 $m,N$ 使 $\\frac{3}{5}N=2\\pi m$，故非周期。",
        "key": "连续复指数仅实部衰减时非周期；离散复指数当且仅当 $\\frac{\\omega_0}{2\\pi}=\\frac{m}{N}$ 为有理数时周期"
    })
    add({
        "id": "ss-hw1-4", "ch": 0, "chCode": "第1章", "paper": "HW1", "paperLabel": "第1章课后作业 (P46)",
        "origType": "课后作业 1.13", "t": "计算与分析题", "n": 4, "w": 8,
        "q": "【作业 1.13】考虑连续时间信号 $x(t)=\\delta(t+2)-\\delta(t-2)$，求积分信号 $y(t)=\\int_{-\\infty}^{t}x(\\tau)\\mathrm{d}\\tau$ 的总能量 $E_\\infty$。",
        "ans": "答：$E_\\infty = 4$。\n推导：\n1. 利用单位冲激与单位阶跃的积分关系 $\\int_{-\\infty}^{t}\\delta(\\tau-t_0)\\mathrm{d}\\tau=u(t-t_0)$：\n$$y(t)=\\int_{-\\infty}^{t}[\\delta(\\tau+2)-\\delta(\\tau-2)]\\mathrm{d}\\tau = u(t+2)-u(t-2)$$\n2. $y(t)$ 是在区间 $[-2,2]$ 上幅值为 $1$、其余为 $0$ 的矩形脉冲。\n3. 计算总能量：\n$$E_\\infty=\\int_{-\\infty}^{\\infty}|y(t)|^2\\mathrm{d}t=\\int_{-2}^{2}1^2\\,\\mathrm{d}t=4$$",
        "key": "$y(t)=u(t+2)-u(t-2)$ 为宽 $4$ 高 $1$ 矩形脉冲，$E_\\infty=4$"
    })
    add({
        "id": "ss-hw1-5", "ch": 0, "chCode": "第1章", "paper": "HW1", "paperLabel": "第1章课后作业 (P46)",
        "origType": "课后作业 1.27(b)", "t": "计算与分析题", "n": 5, "w": 10, "ex": True,
        "q": "【作业 1.27(b)】判断连续时间系统 $y(t)=\\cos(3t)x(t)$ 是否具有以下五项性质，并逐项说明理由：(1) 无记忆性；(2) 时不变性；(3) 线性；(4) 因果性；(5) BIBO 稳定性。",
        "ans": "结论：**无记忆、时变、线性、因果、稳定**。\n逐项证明：\n1. **无记忆**：任意时刻 $t$ 的输出 $y(t)$ 仅取决于同一时刻的输入 $x(t)$。\n2. **时变**：设 $x_2(t)=x_1(t-t_0)$，则 $y_2(t)=\\cos(3t)x_1(t-t_0)$；而 $y_1(t-t_0)=\\cos(3(t-t_0))x_1(t-t_0)\\ne y_2(t)$（一般 $t_0$ 下系数相位不同），故为时变系统。\n3. **线性**：对 $ax_1(t)+bx_2(t)$，输出为 $\\cos(3t)[ax_1(t)+bx_2(t)]=ay_1(t)+by_2(t)$，满足可加性与齐次性。\n4. **因果**：无记忆系统必为因果系统（不依赖未来时刻输入）。\n5. **稳定**：若 $|x(t)|\\le B<\\infty$，因 $|\\cos(3t)|\\le 1$，有 $|y(t)|=|\\cos(3t)||x(t)|\\le B<\\infty$，有界输入产生有界输出。",
        "key": "含显式时间函数系数 $\\cos(3t)$ → 时变；系数有界 $|\\cos(3t)|\\le 1$ → 稳定"
    })
    add({
        "id": "ss-hw1-6", "ch": 0, "chCode": "第1章", "paper": "HW1", "paperLabel": "第1章课后作业 (P46)",
        "origType": "课后作业 1.28(b)", "t": "计算与分析题", "n": 6, "w": 10,
        "q": "【作业 1.28(b)】判断离散时间系统 $y[n]=x[n-2]-2x[n-8]$ 是否具有以下五项性质，并逐项说明理由：(1) 无记忆性；(2) 时不变性；(3) 线性；(4) 因果性；(5) BIBO 稳定性。",
        "ans": "结论：**有记忆、时不变、线性、因果、稳定**。\n逐项证明：\n1. **有记忆**：$y[n]$ 依赖于过去时刻 $n-2$ 和 $n-8$ 的输入值。\n2. **时不变**：输入 $x_2[n]=x_1[n-n_0]$ 时，$y_2[n]=x_1[n-n_0-2]-2x_1[n-n_0-8]=y_1[n-n_0]$，恒等。\n3. **线性**：对 $ax_1[n]+bx_2[n]$，输出恰为 $ay_1[n]+by_2[n]$。\n4. **因果**：$n-2<n$ 且 $n-8<n$，仅依赖过去输入。\n5. **稳定**：若 $|x[n]|\\le B$，则 $|y[n]|\\le |x[n-2]|+2|x[n-8]|\\le 3B<\\infty$，稳定（本质上是一个有限长 FIR LTI 系统）。",
        "key": "有限项固定延迟线性组合 → 有记忆、因果、稳定、LTI"
    })
    # Ch1 Slide examples + concept drills
    add({
        "id": "ss-c1-1", "ch": 0, "chCode": "第1章", "paper": "SLIDE-EX", "paperLabel": "第1章课件原例",
        "origType": "课件原例", "t": "计算与分析题", "n": 7, "w": 8,
        "q": "【第1章课件 P18–20 原例】已知 $x(t)$ 仅在区间 $[0,1]$ 上非零，分别用“先时移后尺度”和“先尺度后时移”两种方法，求变换后信号 $x\\left(3t-\\frac{1}{2}\\right)$ 的非零区间，并总结自变量复合变换规则。",
        "ans": "答：非零区间为 $\\left[\\frac{1}{6},\\;\\frac{1}{2}\\right]$。\n- **方法一（先时移后尺度，推荐）**：\n  1. 右移 $\\frac{1}{2}$ 得 $x(t-\\frac{1}{2})$，支撑区间变为 $[\\frac{1}{2},\\;\\frac{3}{2}]$；\n  2. 时间压缩 $3$ 倍（$t\\to 3t$）得 $x(3t-\\frac{1}{2})$，区间端点同除以 $3$，变为 $[\\frac{1}{6},\\;\\frac{1}{2}]$。\n- **方法二（先尺度后时移）**：\n  先提公因子 $x\\left(3\\left(t-\\frac{1}{6}\\right)\\right)$：先压缩 $3$ 倍得 $[0,\\frac{1}{3}]$，再右移 $\\frac{1}{6}$ 得 $[\\frac{1}{6},\\frac{1}{2}]$。\n- **代数验算**：令 $0\\le 3t-\\frac{1}{2}\\le 1\\Rightarrow \\frac{1}{2}\\le 3t\\le\\frac{3}{2}\\Rightarrow \\frac{1}{6}\\le t\\le\\frac{1}{2}$。",
        "key": "先时移后尺度最不易错；代数法直接解 $0\\le 3t-\\frac{1}{2}\\le 1$ 验算"
    })
    add({
        "id": "ss-c1-2", "ch": 0, "chCode": "第1章", "paper": "CONCEPT", "paperLabel": "第1章考点精练",
        "origType": "单选题", "t": "单选题", "n": 8, "w": 3,
        "q": "下列离散时间信号中，**不是**周期信号的是（　）。",
        "o": [
            "$x_1[n]=\\cos\\left(\\frac{2\\pi}{12}n\\right)$",
            "$x_2[n]=\\cos\\left(\\frac{8\\pi}{31}n\\right)$",
            "$x_3[n]=\\cos\\left(\\frac{n}{6}\\right)$",
            "$x_4[n]=e^{j\\frac{3\\pi}{5}n}$"
        ],
        "a": ["C"],
        "ans": "答案：C。\n解析：离散正弦/复指数周期充要条件为 $\\frac{\\omega_0}{2\\pi}$ 是有理数。选项 C 中 $\\omega_0=\\frac{1}{6}$，$\\frac{\\omega_0}{2\\pi}=\\frac{1}{12\\pi}$ 为无理数，因此是非周期信号（第1章课件 P40 原例）。其余三项基波周期分别为 $12, 31, 10$。",
        "key": "离散正弦周期判定：$\\frac{\\omega_0}{2\\pi}\\in\\mathbb{Q}$"
    })
    add({
        "id": "ss-c1-3", "ch": 0, "chCode": "第1章", "paper": "CONCEPT", "paperLabel": "第1章考点精练",
        "origType": "单选题", "t": "单选题", "n": 9, "w": 3,
        "q": "对于离散时间复指数序列 $e^{j\\omega_0 n}$，其振荡速率最高的频率点是（　）。",
        "o": ["$\\omega_0 = 0$", "$\\omega_0 = \\frac{\\pi}{2}$", "$\\omega_0 = \\pi$", "$\\omega_0 = 2\\pi$"],
        "a": ["C"],
        "ans": "答案：C。\n解析：离散复指数以 $2\\pi$ 为频率周期，$\\omega_0=0, 2k\\pi$ 时 $e^{j\\omega_0 n}=1$ 为最低频（直流）；$\\omega_0=\\pi, (2k+1)\\pi$ 时 $e^{j\\pi n}=(-1)^n$ 相邻样点每次反号，对应最高振荡频率（第1章课件 P44–45）。",
        "key": "离散频率最高点在 $\\omega=\\pm\\pi$，最低点在 $\\omega=0, 2k\\pi$"
    })
    add({
        "id": "ss-c1-4", "ch": 0, "chCode": "第1章", "paper": "CONCEPT", "paperLabel": "第1章考点精练",
        "origType": "单选题", "t": "单选题", "n": 10, "w": 3,
        "q": "关于系统 $y[n]=2x[n]+3$，下列描述正确的是（　）。",
        "o": [
            "它是线性时不变系统",
            "它是非线性系统，但属于增量线性系统",
            "它是线性但时变的系统",
            "它是非因果且不稳定的系统"
        ],
        "a": ["B"],
        "ans": "答案：B。\n解析：当 $x[n]=0$ 时 $y[n]=3\\ne 0$，违反线性系统的“零输入→零输出”特性，故为非线性系统；但输入增量 $x_2[n]-x_1[n]$ 与输出增量 $y_2[n]-y_1[n]=2(x_2[n]-x_1[n])$ 呈线性关系，属于增量线性系统（第1章课件 P90–91）。",
        "key": "增量线性系统 = 线性系统（零状态）+ 独立常数/零输入响应"
    })
    add({
        "id": "ss-c1-5", "ch": 0, "chCode": "第1章", "paper": "CONCEPT", "paperLabel": "第1章考点精练",
        "origType": "单选题", "t": "单选题", "n": 11, "w": 3,
        "q": "下列系统中，同时满足**可逆**、**因果**且**时不变**的是（　）。",
        "o": [
            "$y(t)=x^2(t)$",
            "$y(t)=x(-t)$",
            "$y[n]=\\sum_{k=-\\infty}^{n}x[k]$",
            "$y(t)=\\frac{\\mathrm{d}x(t)}{\\mathrm{d}t}$"
        ],
        "a": ["C"],
        "ans": "答案：C。\n解析：累加器 $y[n]=\\sum_{k=-\\infty}^{n}x[k]$ 是可逆的（其逆系统为一阶差分器 $x[n]=y[n]-y[n-1]$）、因果且时不变的（但不稳定）。A 中 $\\pm x(t)$ 同输出不可逆；B 既非因果又时变；D 微分器对相差常数的输入同输出，不可逆（第1章课件 P75–77）。",
        "key": "累加器的逆系统是差分器；平方器与微分器均不可逆"
    })
    add({
        "id": "ss-c1-6", "ch": 0, "chCode": "第1章", "paper": "CONCEPT", "paperLabel": "第1章考点精练",
        "origType": "判断题", "t": "判断题", "n": 12, "w": 2,
        "q": "系统 $y(t)=\\operatorname{Re}\\{x(t)\\}$ 既满足可加性又满足对任意复数的齐次性，因此是线性系统。",
        "a": ["错"],
        "ans": "答案：错。\n解析：第1章课件 P88 原例：$y(t)=\\operatorname{Re}\\{x(t)\\}$ 满足可加性，但取复常数 $a=j$ 且 $x(t)=1$ 时，输入 $jx(t)=j$ 输出为 $0$，而 $j\\cdot y(t)=j\\ne 0$，不满足复齐次性，故为非线性系统。",
        "key": "线性齐次性须对复常数也成立，$\\operatorname{Re}\\{x(t)\\}$ 非线性"
    })
    add({
        "id": "ss-c1-7", "ch": 0, "chCode": "第1章", "paper": "CONCEPT", "paperLabel": "第1章考点精练",
        "origType": "判断题", "t": "判断题", "n": 13, "w": 2,
        "q": "任何实奇信号在原点处必有 $x(0)=0$（连续）或 $x[0]=0$（离散）。",
        "a": ["对"],
        "ans": "答案：对。\n解析：由奇信号定义 $x(-t)=-x(t)$，令 $t=0$ 得 $x(0)=-x(0)\\Rightarrow x(0)=0$（离散同理）。",
        "key": "奇对称推论：$x(0)=0$"
    })
    add({
        "id": "ss-c1-8", "ch": 0, "chCode": "第1章", "paper": "CONCEPT", "paperLabel": "第1章考点精练",
        "origType": "填空题", "t": "填空题", "n": 14, "w": 3,
        "q": "离散周期复指数信号集 $\\phi_k[n]=e^{jk\\frac{2\\pi}{N}n}$ 中，彼此互不相同且独立的谐波信号共有（　）个；离散信号 $x[n]=\\cos\\left(\\frac{6\\pi}{15}n\\right)$ 的基波周期 $N=$（　）。",
        "a": ["N", "5"],
        "aliases": {"N": ["N", "n", "N个"], "5": ["5"]},
        "ans": "答案：N；5。\n解析：由 $\\phi_{k+N}[n]=\\phi_k[n]$ 知仅有 $N$ 个独立谐波；$\\frac{\\omega_0}{2\\pi}=\\frac{6\\pi/15}{2\\pi}=\\frac{3}{15}=\\frac{1}{5}$，互质分母为 $5$，故基波周期 $N=5$。",
        "key": "化既约分数 $\\frac{\\omega_0}{2\\pi}=\\frac{m}{N}$ 后分母即为基波周期"
    })
    add({
        "id": "ss-c1-9", "ch": 0, "chCode": "第1章", "paper": "CONCEPT", "paperLabel": "第1章考点精练",
        "origType": "填空题", "t": "填空题", "n": 15, "w": 3,
        "q": "利用单位冲激筛选性计算积分：$\\int_{-\\infty}^{\\infty}(t^2+3t+1)\\delta(t-2)\\mathrm{d}t=$（　）；$\\int_{-\\infty}^{\\infty}e^{-t}\\delta(2t-4)\\mathrm{d}t=$（　）（保留 $e$ 的幂次，如 `0.5e^-2`）。",
        "a": ["11", "0.5e^-2"],
        "aliases": {
            "11": ["11"],
            "0.5e^-2": ["0.5e^-2", "e^-2/2", "1/2e^-2", "(1/2)e^-2", "\\frac{1}{2}e^{-2}"]
        },
        "ans": "答案：11；$\\frac{1}{2}e^{-2}$。\n解析：① 代入 $t=2$：$2^2+3\\times 2+1=11$；② 由尺度性质 $\\delta(2t-4)=\\delta(2(t-2))=\\frac{1}{2}\\delta(t-2)$，故积分值为 $\\frac{1}{2}e^{-2}$。",
        "key": "$\\delta(at-b)=\\frac{1}{|a|}\\delta(t-b/a)$"
    })

    # ==================== CH 2 (ch=1): 线性时不变系统 ====================
    # Homework P103: 2.22(b), 2.29(b)(f), 2.40
    add({
        "id": "ss-hw2-1", "ch": 1, "chCode": "第2章", "paper": "HW2", "paperLabel": "第2章课后作业 (P103)",
        "origType": "课后作业 2.22(b)", "t": "计算与分析题", "n": 1, "w": 12, "ex": True,
        "q": "【作业 2.22(b)】用卷积积分求连续时间 LTI 系统对输入 $x(t)=u(t)-2u(t-2)+u(t-5)$ 的响应 $y(t)$，已知系统单位冲激响应为 $h(t)=e^{2t}u(1-t)$。",
        "ans": "解析（推荐先求单位阶跃响应 $s(t)=u(t)*h(t)$，再利用线性与时移性秒解！）：\n1. 先求阶跃响应 $s(t)=u(t)*h(t)=\\int_{-\\infty}^{t}h(\\tau)\\mathrm{d}\\tau=\\int_{-\\infty}^{t}e^{2\\tau}u(1-\\tau)\\mathrm{d}\\tau$：\n   - 当 $t\\le 1$ 时：$s(t)=\\int_{-\\infty}^{t}e^{2\\tau}\\mathrm{d}\\tau=\\frac{1}{2}e^{2t}$；\n   - 当 $t>1$ 时：$s(t)=\\int_{-\\infty}^{1}e^{2\\tau}\\mathrm{d}\\tau=\\frac{1}{2}e^{2}$。\n2. 由线性与时不变性，$y(t)=s(t)-2s(t-2)+s(t-5)$，临界分界点为 $t=1,\\;3,\\;6$：\n   - **$t\\le 1$**：$y(t)=\\frac{1}{2}e^{2t}-e^{2(t-2)}+\\frac{1}{2}e^{2(t-5)}=\\frac{1}{2}e^{2t}(1-2e^{-4}+e^{-10})$；\n   - **$1<t\\le 3$**：$y(t)=\\frac{1}{2}e^{2}-e^{2(t-2)}+\\frac{1}{2}e^{2(t-5)}$；\n   - **$3<t\\le 6$**：$y(t)=\\frac{1}{2}e^{2}-e^{2}+\\frac{1}{2}e^{2(t-5)}=\\frac{1}{2}(e^{2(t-5)}-e^{2})$；\n   - **$t>6$**：$y(t)=\\frac{1}{2}e^{2}-e^{2}+\\frac{1}{2}e^{2}=0$。\n3. 检验：在 $t=1,3,6$ 三处左右极限均相等，分段连续且 $t>6$ 归零。",
        "key": "拆成阶跃响应组合 $y(t)=s(t)-2s(t-2)+s(t-5)$，四段分界点 $1, 3, 6$"
    })
    add({
        "id": "ss-hw2-2", "ch": 1, "chCode": "第2章", "paper": "HW2", "paperLabel": "第2章课后作业 (P103)",
        "origType": "课后作业 2.29(b)(f)", "t": "计算与分析题", "n": 2, "w": 10, "ex": True,
        "q": "【作业 2.29(b)(f)】已知两个连续时间 LTI 系统的单位冲激响应如下，判断每个系统是否因果、是否稳定，并给出严格证明：\n(b) $h(t)=e^{-6t}u(3-t)$；\n(f) $h(t)=te^{-t}u(t)$。",
        "ans": "判定依据：因果 $\\iff h(t)=0\\;(t<0)$；BIBO 稳定 $\\iff \\int_{-\\infty}^{\\infty}|h(t)|\\mathrm{d}t<\\infty$。\n- **(b) $h(t)=e^{-6t}u(3-t)$**：\n  1. **非因果**：当 $t<0$ 时 $3-t>3>0$，故 $u(3-t)=1$，$h(t)=e^{-6t}\\ne 0$；\n  2. **不稳定**：$\\int_{-\\infty}^{\\infty}|h(t)|\\mathrm{d}t=\\int_{-\\infty}^{3}e^{-6t}\\mathrm{d}t=\\left.-\\frac{1}{6}e^{-6t}\\right|_{-\\infty}^{3}=+\\infty$（$t\\to -\\infty$ 时发散）。\n- **(f) $h(t)=te^{-t}u(t)$**：\n  1. **因果**：当 $t<0$ 时 $u(t)=0\\Rightarrow h(t)=0$；\n  2. **稳定**：$\\int_{-\\infty}^{\\infty}|h(t)|\\mathrm{d}t=\\int_{0}^{\\infty}te^{-t}\\mathrm{d}t=\\left[-(t+1)e^{-t}\\right]_{0}^{\\infty}=1<\\infty$。",
        "key": "(b) 非因果、不稳定；(f) 因果、稳定（$\\int_0^\\infty te^{-t}\\mathrm{d}t=1$）"
    })
    add({
        "id": "ss-hw2-3", "ch": 1, "chCode": "第2章", "paper": "HW2", "paperLabel": "第2章课后作业 (P103)",
        "origType": "课后作业 2.40", "t": "计算与分析题", "n": 3, "w": 10,
        "q": "【作业 2.40】某连续时间 LTI 系统的输入输出关系为 $y(t)=\\int_{-\\infty}^{t}e^{-(t-\\tau)}x(\\tau-2)\\mathrm{d}\\tau$。\n(1) 求该系统的单位冲激响应 $h(t)$；\n(2) 判断该系统是否因果、是否稳定；\n(3) 若输入为矩形脉冲 $x(t)=u(t)-u(t-2)$，求输出 $y(t)$。",
        "ans": "解析：\n1. **求 $h(t)$**：令输入 $x(t)=\\delta(t)$，则 $x(\\tau-2)=\\delta(\\tau-2)$：\n$$h(t)=\\int_{-\\infty}^{t}e^{-(t-\\tau)}\\delta(\\tau-2)\\mathrm{d}\\tau=e^{-(t-2)}u(t-2)$$\n（注：仅当积分上限 $t\\ge 2$ 时冲激位于积分区间内，故乘 $u(t-2)$。）\n2. **因果与稳定性**：$t<0$ 时 $h(t)=0$，故**因果**；$\\int_{2}^{\\infty}e^{-(t-2)}\\mathrm{d}t=1<\\infty$，故**稳定**。\n3. **矩形脉冲响应**：先算阶跃响应 $s(t)=\\int_{2}^{t}e^{-(\\sigma-2)}\\mathrm{d}\\sigma=(1-e^{-(t-2)})u(t-2)$，则 $y(t)=s(t)-s(t-2)$：\n   - $t<2$：$y(t)=0$；\n   - $2\\le t<4$：$y(t)=1-e^{-(t-2)}$；\n   - $t\\ge 4$：$y(t)=(1-e^{-(t-2)})-(1-e^{-(t-4)})=(e^2-1)e^{-(t-2)}$。",
        "key": "代 $x(t)=\\delta(t)$ 得 $h(t)=e^{-(t-2)}u(t-2)$，因果且稳定"
    })
    # Ch2 Slide examples + concept drills
    add({
        "id": "ss-c2-1", "ch": 1, "chCode": "第2章", "paper": "SLIDE-EX", "paperLabel": "第2章课件原例",
        "origType": "课件例 2.4", "t": "计算与分析题", "n": 4, "w": 10, "ex": True,
        "q": "【第2章课件例 2.4】已知离散信号 $x[n]=\\begin{cases}1,&0\\le n\\le 4\\\\0,&\\text{其他}\\end{cases}$，$h[n]=\\begin{cases}\\alpha^n,&0\\le n\\le 6\\\\0,&\\text{其他}\\end{cases}$（$\\alpha>1$），用图解法分 5 个区间求卷积和 $y[n]=x[n]*h[n]$。",
        "ans": "解析：$h[n-k]=\\alpha^{n-k}$ 的非零区间为 $n-6\\le k\\le n$，$x[k]$ 的非零区间为 $0\\le k\\le 4$。按两区间重叠情况分 5 段：\n1. **$n<0$**：无重叠，$y[n]=0$；\n2. **$0\\le n\\le 4$**：$y[n]=\\sum_{k=0}^{n}\\alpha^{n-k}=\\alpha^n\\frac{1-\\alpha^{-(n+1)}}{1-\\alpha^{-1}}=\\frac{1-\\alpha^{n+1}}{1-\\alpha}$；\n3. **$4<n\\le 6$**（端点数 $4,6$ 可合并边界）：$y[n]=\\sum_{k=0}^{4}\\alpha^{n-k}=\\alpha^n\\frac{1-\\alpha^{-5}}{1-\\alpha^{-1}}=\\frac{\\alpha^{n-4}-\\alpha^{n+1}}{1-\\alpha}$；\n4. **$6<n\\le 10$**：$y[n]=\\sum_{k=n-6}^{4}\\alpha^{n-k}=\\frac{\\alpha^{n-4}-\\alpha^{7}}{1-\\alpha}$；\n5. **$n>10$**：无重叠，$y[n]=0$。",
        "key": "盯紧 $h[n-k]$ 的左右端点 $n-6$ 与 $n$ 扫过 $[0,4]$，共 5 段"
    })
    add({
        "id": "ss-c2-2", "ch": 1, "chCode": "第2章", "paper": "SLIDE-EX", "paperLabel": "第2章课件原例",
        "origType": "课件例 2.7（微分巧算）", "t": "计算与分析题", "n": 5, "w": 10,
        "q": "【第2章课件例 2.7】已知 $x(t)=\\begin{cases}1,&0<t<T\\\\0,&\\text{其他}\\end{cases}$，$h(t)=\\begin{cases}t,&0<t<2T\\\\0,&\\text{其他}\\end{cases}$，利用卷积微分性质 $y'(t)=x'(t)*h(t)$ 简算 $y(t)=x(t)*h(t)$。",
        "ans": "解析（第2章课件 P23–24 & P36–37 两种解法对照）：\n1. 对矩形脉冲 $x(t)$ 微分一次：$x'(t)=\\delta(t)-\\delta(t-T)$；\n2. 由微分性质：$y'(t)=x'(t)*h(t)=h(t)-h(t-T)$：\n   - $0<t<T$：$y'(t)=t$；\n   - $T<t<2T$：$y'(t)=t-(t-T)=T$；\n   - $2T<t<3T$：$y'(t)=-(t-T)$；其余为 $0$。\n3. 对 $y'(t)$ 积分 $y(t)=\\int_{-\\infty}^{t}y'(\\tau)\\mathrm{d}\\tau$：\n   - $t<0$ 或 $t>3T$：$y(t)=0$；\n   - $0\\le t<T$：$y(t)=\\frac{1}{2}t^2$；\n   - $T\\le t<2T$：$y(t)=Tt-\\frac{1}{2}T^2$（线性上升到峰值 $\\frac{3}{2}T^2$）；\n   - $2T\\le t\\le 3T$：$y(t)=2T^2-\\frac{1}{2}(t-T)^2$。",
        "key": "矩形脉冲求导变两冲激 $\\delta(t)-\\delta(t-T)$，化卷积为移位相减再积分"
    })
    add({
        "id": "ss-c2-3", "ch": 1, "chCode": "第2章", "paper": "SLIDE-EX", "paperLabel": "第2章课件原例",
        "origType": "课件例 2.14", "t": "计算与分析题", "n": 6, "w": 8,
        "q": "【第2章课件例 2.14】考虑微分方程 $\\frac{\\mathrm{d}y(t)}{\\mathrm{d}t}+2y(t)=x(t)$，输入为 $x(t)=Ke^{3t}u(t)$，若系统初始松弛（$t<0$ 时 $y(t)=0$），求 $t>0$ 时的完全解 $y(t)$。",
        "ans": "解析：\n1. **求特解（受迫响应）**：设 $y_p(t)=Ye^{3t}\\;(t>0)$，代入方程得 $3Ye^{3t}+2Ye^{3t}=Ke^{3t}\\Rightarrow Y=\\frac{K}{5}$，故 $y_p(t)=\\frac{K}{5}e^{3t}$。\n2. **求齐次解（自然响应）**：特征方程 $s+2=0\\Rightarrow s=-2$，故 $y_h(t)=Ae^{-2t}$。\n3. **定常数 $A$**：完全解 $y(t)=Ae^{-2t}+\\frac{K}{5}e^{3t}\\;(t>0)$。由初始松弛 $y(0^+)=0$ 得 $A+\\frac{K}{5}=0\\Rightarrow A=-\\frac{K}{5}$。\n4. 综上，$y(t)=\\frac{K}{5}(e^{3t}-e^{-2t})u(t)$。",
        "key": "完全解 = 受迫响应(特解) + 自然响应(齐次解)，初始松弛定常数"
    })
    add({
        "id": "ss-c2-4", "ch": 1, "chCode": "第2章", "paper": "CONCEPT", "paperLabel": "第2章考点精练",
        "origType": "单选题", "t": "单选题", "n": 7, "w": 3,
        "q": "连续时间 LTI 系统无记忆的充要条件是其单位冲激响应 $h(t)$ 满足（　）。",
        "o": [
            "$h(t)=u(t)$",
            "$h(t)=k\\delta(t)$（$k$ 为常数）",
            "$h(t)=0,\\; t<0$",
            "$\\int_{-\\infty}^{\\infty}|h(t)|\\mathrm{d}t<\\infty$"
        ],
        "a": ["B"],
        "ans": "答案：B。\n解析：若 $h(t)=k\\delta(t)$，则 $y(t)=x(t)*k\\delta(t)=kx(t)$，输出仅与当前时刻输入有关；$k=1$ 时为恒等系统（第2章课件 P39）。C 是因果条件，D 是稳定条件。",
        "key": "无记忆 LTI $\\iff h(t)=k\\delta(t)$"
    })
    add({
        "id": "ss-c2-5", "ch": 1, "chCode": "第2章", "paper": "CONCEPT", "paperLabel": "第2章考点精练",
        "origType": "单选题", "t": "单选题", "n": 8, "w": 3,
        "q": "若 $y(t)=x(t)*h(t)$，则 $x(t-t_1)*h(t-t_2)$ 等于（　）。",
        "o": [
            "$y(t-t_1+t_2)$",
            "$y(t+t_1+t_2)$",
            "$y(t-t_1-t_2)$",
            "$y(t-\\max(t_1,t_2))$"
        ],
        "a": ["C"],
        "ans": "答案：C。\n解析：由卷积结合律与冲激平移性质：$x(t-t_1)*h(t-t_2)=[x(t)*h(t)]*[\\delta(t-t_1)*\\delta(t-t_2)]=y(t-t_1-t_2)$（第2章课件 P35）。",
        "key": "卷积时移相加：$x(t-t_1)*h(t-t_2)=y(t-t_1-t_2)$"
    })
    add({
        "id": "ss-c2-6", "ch": 1, "chCode": "第2章", "paper": "CONCEPT", "paperLabel": "第2章考点精练",
        "origType": "单选题", "t": "单选题", "n": 9, "w": 3,
        "q": "工程上用方框图实现线性常系数微分方程所描述的连续时间 LTI 系统时，通常优先使用（　）而避免使用微分器。",
        "o": ["延时器", "积分器", "乘法器", "反相器"],
        "a": ["B"],
        "ans": "答案：B。\n解析：第2章课件 P60：微分器不仅在工程实现上有困难，而且对误差及高频噪声极为灵敏，因此将微分方程两边同时积分 $N$ 次，改用积分器实现。",
        "key": "工程框图优先用积分器（抗高频噪声）"
    })
    add({
        "id": "ss-c2-7", "ch": 1, "chCode": "第2章", "paper": "CONCEPT", "paperLabel": "第2章考点精练",
        "origType": "判断题", "t": "判断题", "n": 10, "w": 2,
        "q": "任意两个 LTI 系统级联，无论输入信号是什么，它们的级联先后次序都可以任意调换而不改变系统输出。",
        "a": ["错"],
        "ans": "答案：错。\n解析：第2章课件 P32 明确给出反例：设 $h_1[n]=\\delta[n]-\\delta[n-1]$，$h_2[n]=u[n]$，当输入 $x[n]=1$ 时，先经 $h_1$ 再经 $h_2$ 输出为 $0$；若调换次序，则 $x[n]*u[n]$ 发散不收敛！因此级联次序可交换的前提是①均为 LTI 且②涉及的所有卷积运算收敛。",
        "key": "级联交换两大前提：LTI + 所有卷积收敛"
    })
    add({
        "id": "ss-c2-8", "ch": 1, "chCode": "第2章", "paper": "CONCEPT", "paperLabel": "第2章考点精练",
        "origType": "判断题", "t": "判断题", "n": 11, "w": 2,
        "q": "增量线性系统的零状态响应仅包含受迫响应，不包含任何自然响应成分。",
        "a": ["错"],
        "ans": "答案：错。\n解析：第2章课件 P52 重点说明：零输入响应与输入无关，完全属于自然响应；而**零状态响应**既与输入有关也与系统特性有关，因此它**既包含受迫响应，也包含一部分自然响应**。",
        "key": "零状态响应 = 受迫响应 + 部分自然响应"
    })
    add({
        "id": "ss-c2-9", "ch": 1, "chCode": "第2章", "paper": "CONCEPT", "paperLabel": "第2章考点精练",
        "origType": "填空题", "t": "填空题", "n": 12, "w": 3,
        "q": "已知离散 LTI 系统的单位脉冲响应 $h[n]=\\delta[n]+\\delta[n-1]+\\delta[n-2]$，输入 $x[n]=0.5\\delta[n]+2\\delta[n-1]$，则 $y[1]=$（　），$y[3]=$（　）。",
        "a": ["2.5", "2"],
        "aliases": {"2.5": ["2.5", "5/2"], "2": ["2", "2.0"]},
        "ans": "答案：2.5；2。\n解析：第2章课件例 2.1：$y[n]=0.5h[n]+2h[n-1]$。在 $n=1$ 处 $0.5(1)+2(1)=2.5$；在 $n=3$ 处 $0.5(0)+2(1)=2$。",
        "key": "线性叠加移位冲激响应：$y[n]=\\sum x[k]h[n-k]$"
    })
    add({
        "id": "ss-c2-10", "ch": 1, "chCode": "第2章", "paper": "CONCEPT", "paperLabel": "第2章考点精练",
        "origType": "填空题", "t": "填空题", "n": 13, "w": 3,
        "q": "某因果连续时间 LTI 系统的单位阶跃响应为 $s(t)=(1-e^{-3t})u(t)$，则其单位冲激响应 $h(t)=$（　）（写表达式如 `3e^-3tu(t)`）；该离散差分方程 $y[n]=\\sum_{k=0}^{M}\\frac{b_k}{a_0}x[n-k]$ 描述的是（　）系统（填 FIR 或 IIR）。",
        "a": ["3e^-3tu(t)", "FIR"],
        "aliases": {
            "3e^-3tu(t)": ["3e^-3tu(t)", "3e^{-3t}u(t)", "3*e^(-3t)u(t)", "3e^(-3t)u(t)"],
            "FIR": ["FIR", "fir", "FIR系统", "非递归"]
        },
        "ans": "答案：$3e^{-3t}u(t)$；FIR。\n解析：$h(t)=\\frac{\\mathrm{d}s(t)}{\\mathrm{d}t}=3e^{-3t}u(t)+(1-e^0)\\delta(t)=3e^{-3t}u(t)$；非递归差分方程冲激响应有限长，为 FIR 系统。",
        "key": "$h(t)=\\frac{\\mathrm{d}s(t)}{\\mathrm{d}t}$；非递归差分方程对应 FIR 系统"
    })

    # ==================== CH 3 (ch=2): 周期信号的傅里叶级数表示 ====================
    # Homework P179: 3.4, 3.8, 3.13, 3.15, 3.24
    add({
        "id": "ss-hw3-1", "ch": 2, "chCode": "第3章", "paper": "HW3", "paperLabel": "第3章课后作业 (P179)",
        "origType": "课后作业 3.4", "t": "计算与分析题", "n": 1, "w": 10, "ex": True,
        "q": "【作业 3.4】求下列各连续时间周期信号的基波角频率 $\\omega_0$ 和傅里叶级数系数 $a_k$：\n(1) $x(t)=\\sin\\left(\\frac{2\\pi}{3}t\\right)+2\\cos\\left(\\frac{5\\pi}{3}t\\right)$；\n(2) 周期为 $T=4$，在一个周期 $(-1,3]$ 内定义为 $x(t)=\\begin{cases}2,&1<t\\le 3\\\\0,&-1<t\\le 1\\end{cases}$。",
        "ans": "解析：\n- **(1)** 两分量频率 $\\omega_1=\\frac{2\\pi}{3},\\;\\omega_2=\\frac{5\\pi}{3}$，最大公约数即基波频率 $\\omega_0=\\frac{\\pi}{3}$（基波周期 $T=6$）。由欧拉公式：\n$$x(t)=\\frac{1}{2j}e^{j2\\omega_0 t}-\\frac{1}{2j}e^{-j2\\omega_0 t}+e^{j5\\omega_0 t}+e^{-j5\\omega_0 t}$$\n  故 $a_2=-\\frac{1}{2}j,\\;a_{-2}=\\frac{1}{2}j,\\;a_5=a_{-5}=1$，其余 $a_k=0$。\n- **(2)** $T=4\\Rightarrow \\omega_0=\\frac{\\pi}{2}$：\n  - $k=0$：$a_0=\\frac{1}{4}\\int_{1}^{3}2\\,\\mathrm{d}t=1$；\n  - $k\\ne 0$：\n$$a_k=\\frac{1}{4}\\int_{1}^{3}2e^{-jk\\frac{\\pi}{2}t}\\mathrm{d}t=\\frac{1}{2}\\left.\\frac{e^{-jk\\frac{\\pi}{2}t}}{-jk\\frac{\\pi}{2}}\\right|_{1}^{3}=\\frac{j}{k\\pi}e^{-jk\\pi}\\left(e^{jk\\frac{\\pi}{2}}-e^{-jk\\frac{\\pi}{2}}\\right)=\\frac{-2(-1)^k}{k\\pi}\\sin\\left(\\frac{k\\pi}{2}\\right)$$\n  （可见偶数次 $k\\ne 0$ 时 $a_k=0$；奇数次 $a_k=\\frac{2}{k\\pi}\\sin(\\frac{k\\pi}{2})$。）",
        "key": "三角和直接用欧拉公式对比系数；矩形脉冲用分析积分并提取中点相位因子"
    })
    add({
        "id": "ss-hw3-2", "ch": 2, "chCode": "第3章", "paper": "HW3", "paperLabel": "第3章课后作业 (P179)",
        "origType": "课后作业 3.8", "t": "计算与分析题", "n": 2, "w": 8,
        "q": "【作业 3.8】已知连续时间周期信号 $x(t)$ 的基波周期 $T=2$，其傅里叶级数系数为 $a_1=j,\\;a_{-1}=-j,\\;a_3=2,\\;a_{-3}=-2$，其余 $a_k=0$。试求 $x(t)$ 的实/复三角函数表达式。",
        "ans": "答：$x(t)=4j\\sin(3\\pi t)-2\\sin(\\pi t)$。\n推导：\n1. 基波角频率 $\\omega_0=\\frac{2\\pi}{T}=\\pi$。\n2. 代入综合公式 $x(t)=\\sum_{k=-\\infty}^{\\infty}a_k e^{jk\\pi t}$：\n$$x(t)=2e^{j3\\pi t}-2e^{-j3\\pi t}+je^{j\\pi t}-je^{-j\\pi t}$$\n3. 利用 $e^{j\\theta}-e^{-j\\theta}=2j\\sin\\theta$：\n$$x(t)=2(2j\\sin 3\\pi t)+j(2j\\sin\\pi t)=4j\\sin(3\\pi t)-2\\sin(\\pi t)$$",
        "key": "先算 $\\omega_0=\\frac{2\\pi}{T}$，再配对 $\\pm k$ 项套欧拉公式"
    })
    add({
        "id": "ss-hw3-3", "ch": 2, "chCode": "第3章", "paper": "HW3", "paperLabel": "第3章课后作业 (P179)",
        "origType": "课后作业 3.13", "t": "计算与分析题", "n": 3, "w": 10,
        "q": "【作业 3.13】已知离散周期序列 $x[n]$ 周期为 $N=5$，在一个周期 $-2\\le n\\le 2$ 内取值 $x[-2]=1,\\;x[-1]=2,\\;x[0]=2,\\;x[1]=2,\\;x[2]=1$（对照课件例 3.13）。利用线性性质与周期方波公式求其 DTFS 系数 $a_k$。",
        "ans": "解析：\n1. 将 $x[n]$ 分解为周期方波 $x_1[n]$（$-1\\le n\\le 1$ 取 $1$，其余取 $0$，即 $N=5, N_1=1$）与常数直流序列 $x_2[n]=1$ 之和：$x[n]=x_1[n]+x_2[n]$。\n2. 由离散方波 DTFS 公式（第3章课件 P74）：\n$$b_k=\\begin{cases}\\frac{2N_1+1}{N}=\\frac{3}{5},&k=0,\\pm 5,\\dots\\\\\\frac{1}{5}\\frac{\\sin(3k\\pi/5)}{\\sin(k\\pi/5)},&k\\ne 0,\\pm 5,\\dots\\end{cases}$$\n3. 直流序列 $x_2[n]=1$ 的 DTFS 系数为 $c_k=\\begin{cases}1,&k=0,\\pm 5,\\dots\\\\0,&\\text{其他}\\end{cases}$。\n4. 由线性性质得 $a_k=b_k+c_k$：$a_0=\\frac{8}{5}$；其余 $k\\not\\equiv 0\\pmod 5$ 时 $a_k=\\frac{1}{5}\\frac{\\sin(3k\\pi/5)}{\\sin(k\\pi/5)}$。",
        "key": "拆为直流 + 居中对称方波，直接套离散方波 DTFS 公式"
    })
    add({
        "id": "ss-hw3-4", "ch": 2, "chCode": "第3章", "paper": "HW3", "paperLabel": "第3章课后作业 (P179)",
        "origType": "课后作业 3.15", "t": "计算与分析题", "n": 4, "w": 10,
        "q": "【作业 3.15】已知周期为 $N\\ge 5$ 的离散时间信号 $x[n]=1+\\sin\\left(\\frac{2\\pi}{N}n\\right)+3\\cos\\left(\\frac{2\\pi}{N}n\\right)+\\cos\\left(\\frac{4\\pi}{N}n+\\frac{\\pi}{2}\\right)$，确定其离散时间傅里叶级数（DTFS）系数 $a_k$（写明一个周期 $k=0,1,\\dots,N-1$ 内的取值）。",
        "ans": "解析：\n记 $\\omega_0=\\frac{2\\pi}{N}$，利用欧拉公式将各项展开为 $e^{jk\\omega_0 n}$ 的线性组合：\n1. $1 = 1\\cdot e^{j0\\cdot\\omega_0 n}$；\n2. $\\sin(\\omega_0 n)=\\frac{1}{2j}e^{j\\omega_0 n}-\\frac{1}{2j}e^{-j\\omega_0 n}=-\\frac{j}{2}e^{j\\omega_0 n}+\\frac{j}{2}e^{-j\\omega_0 n}$；\n3. $3\\cos(\\omega_0 n)=\\frac{3}{2}e^{j\\omega_0 n}+\\frac{3}{2}e^{-j\\omega_0 n}$；\n4. $\\cos(2\\omega_0 n+\\frac{\\pi}{2})=\\frac{1}{2}e^{j\\pi/2}e^{j2\\omega_0 n}+\\frac{1}{2}e^{-j\\pi/2}e^{-j2\\omega_0 n}=\\frac{j}{2}e^{j2\\omega_0 n}-\\frac{j}{2}e^{-j2\\omega_0 n}$。\n合并同次谐波（并利用周期性 $a_{-k}=a_{N-k}$）：\n- $a_0=1$；\n- $a_1=\\frac{3}{2}-\\frac{1}{2}j$，$a_{N-1}=a_{-1}=\\frac{3}{2}+\\frac{1}{2}j$；\n- $a_2=\\frac{1}{2}j$，$a_{N-2}=a_{-2}=-\\frac{1}{2}j$；\n- 其余 $k$ 均有 $a_k=0$。",
        "key": "展开欧拉公式后按模 $N$ 合并同余谐波，且实信号必满足 $a_{-k}=a_k^*$"
    })
    add({
        "id": "ss-hw3-5", "ch": 2, "chCode": "第3章", "paper": "HW3", "paperLabel": "第3章课后作业 (P179)",
        "origType": "课后作业 3.24", "t": "计算与分析题", "n": 5, "w": 12, "ex": True,
        "q": "【作业 3.24】设连续时间周期三角波 $x(t)$ 的基波周期为 $T=2$，在一个周期内定义为 $x(t)=\\begin{cases}t,&0\\le t\\le 1\\\\2-t,&1\\le t\\le 2\\end{cases}$，其傅里叶级数系数为 $a_k$。\n(a) 求直流分量 $a_0$；\n(b) 求导数信号 $g(t)=\\frac{\\mathrm{d}x(t)}{\\mathrm{d}t}$ 的傅里叶级数系数 $b_k$；\n(c) 利用时域微分性质由 $b_k$ 求出 $a_k$。",
        "ans": "解析：\n- **(a)** 三角波在一个周期 $[0,2]$ 下面积为 $\\frac{1}{2}\\times 2\\times 1=1$，故 $a_0=\\frac{1}{2}\\int_0^2 x(t)\\mathrm{d}t=\\frac{1}{2}$。\n- **(b)** $\\omega_0=\\frac{2\\pi}{2}=\\pi$；$g(t)=\\frac{\\mathrm{d}x}{\\mathrm{d}t}$ 为周期 $2$ 的奇对称方波：$0<t<1$ 取 $+1$，$1<t<2$ 取 $-1$。显然 $b_0=0$；对 $k\\ne 0$：\n$$b_k=\\frac{1}{2}\\left[\\int_0^1 e^{-jk\\pi t}\\mathrm{d}t-\\int_1^2 e^{-jk\\pi t}\\mathrm{d}t\\right]=\\frac{1-(-1)^k}{jk\\pi}=\\begin{cases}\\frac{2}{jk\\pi},&k\\text{ 为奇数}\\\\0,&k\\text{ 为偶数}\\end{cases}$$\n- **(c)** 由微分性质 $b_k=jk\\omega_0 a_k=jk\\pi a_k$，对 $k\\ne 0$ 得：\n$$a_k=\\frac{b_k}{jk\\pi}=\\frac{1-(-1)^k}{-k^2\\pi^2}=\\begin{cases}-\\frac{2}{k^2\\pi^2},&k\\text{ 为奇数}\\\\0,&k\\text{ 为非零偶数}\\end{cases}$$\n  结合 (a) 得 $a_0=\\frac{1}{2}$。（验算：$t=0$ 时 $\\frac{1}{2}-\\frac{4}{\\pi^2}\\sum_{m=0}^\\infty\\frac{1}{(2m+1)^2}=\\frac{1}{2}-\\frac{4}{\\pi^2}\\cdot\\frac{\\pi^2}{8}=0=x(0)$，完全正确！）",
        "key": "三角波微分变方波，利用 $a_k=\\frac{b_k}{jk\\omega_0}$ 绕开分部积分，但 $a_0$ 必须单独求！"
    })
    # Ch3 Slide examples + concept drills
    add({
        "id": "ss-c3-1", "ch": 2, "chCode": "第3章", "paper": "SLIDE-EX", "paperLabel": "第3章课件原例",
        "origType": "课件例 3.14", "t": "计算与分析题", "n": 6, "w": 10, "ex": True,
        "q": "【第3章课件例 3.14】某离散序列 $x[n]$ 满足以下四个条件：① 以 $N=6$ 为周期；② $\\sum_{n=0}^{5}x[n]=2$；③ $\\sum_{n=2}^{7}(-1)^n x[n]=1$；④ 在满足上述条件的所有信号中具有最小平均功率。求 $x[n]$ 的解析表达式。",
        "ans": "解析（Parseval 定理经典反推题！）：\n1. 由 DTFS 分析公式 $a_k=\\frac{1}{6}\\sum_{n=\\langle 6\\rangle}x[n]e^{-jk\\frac{2\\pi}{6}n}$：\n   - 取 $k=0$，由条件②得 $a_0=\\frac{1}{6}\\sum_{n=0}^5 x[n]=\\frac{2}{6}=\\frac{1}{3}$；\n   - 注意 $(-1)^n=e^{-j\\pi n}=e^{-j3\\frac{2\\pi}{6}n}$，且 $n=2\\sim 7$ 恰好是一个完整周期，由条件③得 $a_3=\\frac{1}{6}\\sum_{n=2}^7 (-1)^n x[n]=\\frac{1}{6}$。\n2. 由 Parseval 定理，平均功率 $P=\\sum_{k=0}^5 |a_k|^2$。要使功率最小，令未受约束的其余系数全为零：$a_1=a_2=a_4=a_5=0$。\n3. 代入综合公式：$x[n]=a_0+a_3 e^{j\\pi n}=\\frac{1}{3}+\\frac{1}{6}(-1)^n$。",
        "key": "识别 $(-1)^n=e^{-j3\\frac{2\\pi}{6}n}$ 对应 $a_3$，再用 Parseval 令其余 $a_k=0$"
    })
    add({
        "id": "ss-c3-2", "ch": 2, "chCode": "第3章", "paper": "SLIDE-EX", "paperLabel": "第3章课件原例",
        "origType": "课件例 3.16 & 3.17", "t": "计算与分析题", "n": 7, "w": 10,
        "q": "【第3章课件例 3.16 / 3.17】\n(1) 连续 LTI 系统 $h(t)=e^{-t}u(t)$，输入周期信号 $x(t)=\\sum_{k=-3}^{3}a_k e^{jk2\\pi t}$（其中 $a_0=1, a_{\\pm 1}=\\frac{1}{4}, a_{\\pm 2}=\\frac{1}{2}, a_{\\pm 3}=\\frac{1}{3}$），求输出 $y(t)$ 的傅里叶级数系数 $b_k$；\n(2) 离散 LTI 系统 $h[n]=\\alpha^n u[n]\\;(|\\alpha|<1)$，输入 $x[n]=\\cos\\left(\\frac{2\\pi n}{N}\\right)$，求输出 $y[n]$。",
        "ans": "解析：\n- **(1)** 先求频率响应 $H(j\\omega)=\\int_0^\\infty e^{-\\tau}e^{-j\\omega\\tau}\\mathrm{d}\\tau=\\frac{1}{1+j\\omega}$。因 $\\omega_0=2\\pi$，故 $b_k=a_k H(jk2\\pi)=\\frac{a_k}{1+jk2\\pi}$：\n  $b_0=1$，$b_{\\pm 1}=\\frac{1}{4(1\\pm j2\\pi)}$，$b_{\\pm 2}=\\frac{1}{2(1\\pm j4\\pi)}$，$b_{\\pm 3}=\\frac{1}{3(1\\pm j6\\pi)}$。\n- **(2)** 先求离散频响 $H(e^{j\\omega})=\\sum_{n=0}^\\infty \\alpha^n e^{-j\\omega n}=\\frac{1}{1-\\alpha e^{-j\\omega}}$（因 $|\\alpha|<1$ 收敛）。\n  展开 $x[n]=\\frac{1}{2}e^{j\\frac{2\\pi}{N}n}+\\frac{1}{2}e^{-j\\frac{2\\pi}{N}n}$，由特征函数性质：\n$$y[n]=\\frac{1}{2}\\frac{1}{1-\\alpha e^{-j2\\pi/N}}e^{j\\frac{2\\pi}{N}n}+\\frac{1}{2}\\frac{1}{1-\\alpha e^{j2\\pi/N}}e^{-j\\frac{2\\pi}{N}n}$$",
        "key": "先求 $H(j\\omega)$ 或 $H(e^{j\\omega})$，再对各谐波逐点乘以特征值"
    })
    add({
        "id": "ss-c3-3", "ch": 2, "chCode": "第3章", "paper": "CONCEPT", "paperLabel": "第3章考点精练",
        "origType": "单选题", "t": "单选题", "n": 8, "w": 3,
        "q": "对于周期性矩形脉冲信号（脉宽 $2T_1$，周期 $T_0$），若保持脉冲宽度 $2T_1$ 不变而增大周期 $T_0$，则其频谱（　）。",
        "o": [
            "谱线间隔变宽，包络零点频率变大",
            "谱线间隔变密，幅度下降，包络零点频率不变，主瓣内谐波数增多",
            "谱线间隔不变，幅度不变，包络零点频率外移",
            "谱线间隔变密，幅度增大，包络形状改变"
        ],
        "a": ["B"],
        "ans": "答案：B。\n解析：第3章课件 P36–40 重点结论：$a_k=\\frac{2T_1}{T_0}\\operatorname{Sa}(k\\omega_0 T_1)$。$T_1$ 不变而 $T_0\\uparrow$ 时：间隔 $\\omega_0=\\frac{2\\pi}{T_0}$ 变小（变密），幅度 $\\frac{2T_1}{T_0}$ 下降，第一过零点 $\\omega=\\frac{\\pi}{T_1}$ 仅与 $T_1$ 有关故包络与零点不变，因此主瓣内包含的谱线根数增加。",
        "key": "$T_1$ 不变 $T_0\\uparrow$：变密、变矮、包络与零点不变"
    })
    add({
        "id": "ss-c3-4", "ch": 2, "chCode": "第3章", "paper": "CONCEPT", "paperLabel": "第3章考点精练",
        "origType": "单选题", "t": "单选题", "n": 9, "w": 3,
        "q": "若连续时间周期信号 $x(t)$ 是**实奇信号**，则其傅里叶级数系数 $a_k$ 必定（　）。",
        "o": ["实且偶", "实且奇", "纯虚且偶", "纯虚且奇"],
        "a": ["D"],
        "ans": "答案：D。\n解析：实信号 $a_k^*=a_{-k}$，奇信号 $a_{-k}=-a_k$，联立得 $a_k^*=-a_k$（纯虚）且 $a_{-k}=-a_k$（奇函数）（第3章课件 P29 & P58）。",
        "key": "实偶→实偶；实奇→纯虚且奇"
    })
    add({
        "id": "ss-c3-5", "ch": 2, "chCode": "第3章", "paper": "CONCEPT", "paperLabel": "第3章考点精练",
        "origType": "单选题", "t": "单选题", "n": 10, "w": 3,
        "q": "一阶递归离散时间滤波器 $y[n]-\\alpha y[n-1]=x[n]$，当参数 $\\alpha=-0.6$ 时，该系统是（　）。",
        "o": [
            "稳定的低通滤波器",
            "稳定的高通滤波器",
            "不稳定的低通滤波器",
            "不稳定的高通滤波器"
        ],
        "a": ["B"],
        "ans": "答案：B。\n解析：第3章课件 P105–107：$h[n]=\\alpha^n u[n]$，$|\\alpha|=0.6<1$ 故稳定；$H(e^{j\\omega})=\\frac{1}{1+0.6e^{-j\\omega}}$，在 $\\omega=0$ 处 $|H|=\\frac{1}{1.6}=0.625$，在 $\\omega=\\pm\\pi$ 处 $|H|=\\frac{1}{0.4}=2.5$，抑制低频通过高频，为高通滤波器（$\\alpha>0$ 低通，$\\alpha<0$ 高通）。",
        "key": "$|\\alpha|<1$ 稳定；$\\alpha>0$ 低通，$\\alpha<0$ 高通"
    })
    add({
        "id": "ss-c3-6", "ch": 2, "chCode": "第3章", "paper": "CONCEPT", "paperLabel": "第3章考点精练",
        "origType": "单选题", "t": "单选题", "n": 11, "w": 3,
        "q": "对于一阶 RC 低通滤波器 $H(j\\omega)=\\frac{1}{1+j\\omega RC}$，增大时间常数 $RC$ 将导致（　）。",
        "o": [
            "通频带变宽，阶跃响应变快",
            "通频带变窄，阶跃响应变慢",
            "通频带变宽，阶跃响应变慢",
            "通频带变窄，阶跃响应变快"
        ],
        "a": ["B"],
        "ans": "答案：B。\n解析：第3章课件 P99–100：$-3\\text{dB}$ 截止频率 $\\omega_c=\\frac{1}{RC}$，$RC$ 越大则通带越窄（仅通过更低频率）；同时阶跃响应 $s(t)=(1-e^{-t/RC})u(t)$ 达到稳态所需时间越长，体现时频折衷。",
        "key": "$RC\\uparrow \\Rightarrow \\omega_c=\\frac{1}{RC}\\downarrow$（窄带）且阶跃响应变慢"
    })
    add({
        "id": "ss-c3-7", "ch": 2, "chCode": "第3章", "paper": "CONCEPT", "paperLabel": "第3章考点精练",
        "origType": "判断题", "t": "判断题", "n": 12, "w": 2,
        "q": "离散时间傅里叶级数（DTFS）在逼近含跳变的周期离散序列时，也会像连续方波一样在跳变点附近产生 Gibbs 现象。",
        "a": ["错"],
        "ans": "答案：错。\n解析：第3章课件 P77 明确强调：DTFS 是 $N$ 项有限级数，不存在收敛问题，也**不会产生 Gibbs 现象**。",
        "key": "DTFS 为 $N$ 项有限和，无收敛问题与 Gibbs 现象"
    })
    add({
        "id": "ss-c3-8", "ch": 2, "chCode": "第3章", "paper": "CONCEPT", "paperLabel": "第3章考点精练",
        "origType": "判断题", "t": "判断题", "n": 13, "w": 2,
        "q": "任何非递归离散时间滤波器（FIR 系统）$y[n]=\\sum_{k=-N}^{M}b_k x[n-k]$，无论有限系数 $b_k$ 如何取值，系统一定是 BIBO 稳定的。",
        "a": ["对"],
        "ans": "答案：对。\n解析：第3章课件 P113：FIR 系统的单位脉冲响应长度有限，只要系数有限，必然绝对可和 $\\sum|h[n]|=\\sum|b_k|<\\infty$，因此恒稳定。",
        "key": "FIR 滤波器恒稳定，IIR 滤波器需满足极点/参数稳定条件"
    })
    add({
        "id": "ss-c3-9", "ch": 2, "chCode": "第3章", "paper": "CONCEPT", "paperLabel": "第3章考点精练",
        "origType": "判断题", "t": "判断题", "n": 14, "w": 2,
        "q": "在连续时间傅里叶级数中，若对周期信号作尺度变换 $y(t)=x(\\alpha t)\\;(\\alpha>0)$，则其傅里叶级数系数 $b_k=a_k$ 保持不变，因此整个傅里叶级数表示式也完全没有变化。",
        "a": ["错"],
        "ans": "答案：错。\n解析：第3章课件 P59：虽然系数 $b_k=a_k$ 未变，但基波频率由 $\\omega_0$ 变为 $\\alpha\\omega_0$（周期变为 $T/\\alpha$），因此各谐波在频率轴上的位置发生了改变，整个傅里叶级数是变化的。",
        "key": "CTFS 尺度变换：系数不变，但基波频率变为 $\\alpha\\omega_0$"
    })
    add({
        "id": "ss-c3-10", "ch": 2, "chCode": "第3章", "paper": "CONCEPT", "paperLabel": "第3章考点精练",
        "origType": "填空题", "t": "填空题", "n": 15, "w": 3,
        "q": "连续时间周期矩形脉冲信号的频谱三大特征是离散性、谐波性和（　）；而离散时间周期信号频谱的三大特征是离散性、谐波性和（　）。",
        "a": ["收敛性", "周期性"],
        "aliases": {"收敛性": ["收敛性", "收敛"], "周期性": ["周期性", "周期"]},
        "ans": "答案：收敛性；周期性。\n解析：第3章课件 P41 与 P75 明确对比：连续周期谱具有离散性、谐波性、收敛性；离散周期谱以 $N$ 为周期，具有离散性、谐波性、周期性。",
        "key": "CTFS：离散/谐波/收敛；DTFS：离散/谐波/周期"
    })
    add({
        "id": "ss-c3-11", "ch": 2, "chCode": "第3章", "paper": "CONCEPT", "paperLabel": "第3章考点精练",
        "origType": "填空题", "t": "填空题", "n": 16, "w": 3,
        "q": "对于一般化的 $(M+N+1)$ 点移动平均低通滤波器 $y[n]=\\frac{1}{M+N+1}\\sum_{k=-N}^{M}x[n-k]$，其幅频响应第一过零点（有效截止频率）$\\omega_c=$（　）；三点移动平均滤波器（$M=N=1$）的频响 $H(e^{j\\omega})=\\frac{1}{3}(1+2\\cos\\omega)$ 在 $\\omega=\\pi$ 处的幅值为（　）。",
        "a": ["2π/(M+N+1)", "1/3"],
        "aliases": {
            "2π/(M+N+1)": ["2π/(M+N+1)", "2pi/(M+N+1)", "\\frac{2\\pi}{M+N+1}"],
            "1/3": ["1/3", "0.33", "0.333"]
        },
        "ans": "答案：$\\frac{2\\pi}{M+N+1}$；$\\frac{1}{3}$。\n解析：第3章课件 P109–111：由 $\\sin[\\omega_c(M+N+1)/2]=0$ 得第一过零点 $\\omega_c=\\frac{2\\pi}{M+N+1}$；三点移动平均在 $\\omega=\\pi$ 时 $|\\frac{1}{3}(1+2\\cos\\pi)|=|\\frac{-1}{3}|=\\frac{1}{3}$。",
        "key": "移动平均截止频率 $\\omega_c=\\frac{2\\pi}{M+N+1}$"
    })

    # ==================== CH 4 (ch=3): 连续时间傅里叶变换 ====================
    # Homework P238: 4.5, 4.10, 4.11, 4.12, 4.25, 4.33(a)(b)
    add({
        "id": "ss-hw4-1", "ch": 3, "chCode": "第4章", "paper": "HW4", "paperLabel": "第4章课后作业 (P238)",
        "origType": "课后作业 4.5", "t": "计算与分析题", "n": 1, "w": 8,
        "q": "【作业 4.5】已知信号 $x(t)$ 的傅里叶变换 $X(j\\omega)=|X(j\\omega)|e^{j\\angle X(j\\omega)}$，其中模特性 $|X(j\\omega)|=\\begin{cases}2,&|\\omega|\\le 2\\\\0,&|\\omega|>2\\end{cases}$，相频特性 $\\angle X(j\\omega)=-\\frac{3}{2}\\omega$。利用傅里叶逆变换综合公式求 $x(t)$。",
        "ans": "答：$x(t)=\\frac{2\\sin\\left[2\\left(t-\\frac{3}{2}\\right)\\right]}{\\pi\\left(t-\\frac{3}{2}\\right)}$。\n推导：\n直接代入傅里叶逆变换综合公式：\n$$x(t)=\\frac{1}{2\\pi}\\int_{-2}^{2}2e^{-j\\frac{3}{2}\\omega}e^{j\\omega t}\\mathrm{d}\\omega=\\frac{1}{\\pi}\\int_{-2}^{2}e^{j\\omega(t-3/2)}\\mathrm{d}\\omega$$\n$$=\\frac{1}{\\pi}\\left.\\frac{e^{j\\omega(t-3/2)}}{j(t-3/2)}\\right|_{-2}^{2}=\\frac{2\\sin\\left[2\\left(t-\\frac{3}{2}\\right)\\right]}{\\pi\\left(t-\\frac{3}{2}\\right)}$$\n（也可用理想低通变换对 $\\frac{\\sin 2t}{\\pi t}\\leftrightarrow \\operatorname{rect}_{[-2,2]}(\\omega)$ 乘 $2$ 再右移 $\\frac{3}{2}$ 立即验证！）",
        "key": "线性相位 $e^{-j\\frac{3}{2}\\omega}$ 对应时域右移 $\\frac{3}{2}$，矩形谱逆变换为 $\\operatorname{Sa}$ 函数"
    })
    add({
        "id": "ss-hw4-2", "ch": 3, "chCode": "第4章", "paper": "HW4", "paperLabel": "第4章课后作业 (P238)",
        "origType": "课后作业 4.10", "t": "计算与分析题", "n": 2, "w": 8,
        "q": "【作业 4.10】设信号 $x(t)$ 的傅里叶变换为 $X(j\\omega)$，不直接积分，利用 CTFT 性质求下列信号的傅里叶变换：\n(a) $x_1(t)=x(1-t)+x(-1-t)$；\n(b) $x_2(t)=\\frac{\\mathrm{d}^2}{\\mathrm{d}t^2}x(t-1)$；\n(c) $x_3(t)=x(t)\\cos(2t)$。",
        "ans": "解析：\n- **(a)** $x(1-t)=x(-(t-1))\\leftrightarrow X(-j\\omega)e^{-j\\omega}$，$x(-1-t)=x(-(t+1))\\leftrightarrow X(-j\\omega)e^{j\\omega}$，相加得：\n$$X_1(j\\omega)=X(-j\\omega)(e^{j\\omega}+e^{-j\\omega})=2\\cos(\\omega)X(-j\\omega)$$\n- **(b)** 先时移 $x(t-1)\\leftrightarrow e^{-j\\omega}X(j\\omega)$，再二阶微分乘 $(j\\omega)^2=-\\omega^2$：\n$$X_2(j\\omega)=-\\omega^2 e^{-j\\omega}X(j\\omega)$$\n- **(c)** 由相乘/频移性质：\n$$X_3(j\\omega)=\\frac{1}{2}[X(j(\\omega-2))+X(j(\\omega+2))]$$",
        "key": "反转加移位写成 $x(-(t\\mp 1))$ 再套性质最稳妥"
    })
    add({
        "id": "ss-hw4-3", "ch": 3, "chCode": "第4章", "paper": "HW4", "paperLabel": "第4章课后作业 (P238)",
        "origType": "课后作业 4.11", "t": "计算与分析题", "n": 3, "w": 8, "ex": True,
        "q": "【作业 4.11】已知 $y(t)=x(t)*h(t)$ 与 $g(t)=x(3t)*h(3t)$，利用傅里叶变换性质证明 $g(t)$ 可写成 $g(t)=Ay(Bt)$ 的形式，并求出常数 $A$ 和 $B$。",
        "ans": "答：$A=\\frac{1}{3},\\;B=3$，即 $g(t)=\\frac{1}{3}y(3t)$。\n证明：\n1. 由卷积性质：$Y(j\\omega)=X(j\\omega)H(j\\omega)$。\n2. 由尺度变换性质：$x(3t)\\leftrightarrow\\frac{1}{3}X\\left(j\\frac{\\omega}{3}\\right)$，$h(3t)\\leftrightarrow\\frac{1}{3}H\\left(j\\frac{\\omega}{3}\\right)$。\n3. 故 $G(j\\omega)=\\left[\\frac{1}{3}X\\left(j\\frac{\\omega}{3}\\right)\\right]\\left[\\frac{1}{3}H\\left(j\\frac{\\omega}{3}\\right)\\right]=\\frac{1}{9}Y\\left(j\\frac{\\omega}{3}\\right)=\\frac{1}{3}\\cdot\\left[\\frac{1}{3}Y\\left(j\\frac{\\omega}{3}\\right)\\right]$。\n4. 逆用尺度变换 $\\frac{1}{3}Y\\left(j\\frac{\\omega}{3}\\right)\\leftrightarrow y(3t)$，即得 $g(t)=\\frac{1}{3}y(3t)$，从而 $A=\\frac{1}{3},\\;B=3$。",
        "key": "尺度+卷积：$x(at)*h(at)=\\frac{1}{|a|}y(at)$"
    })
    add({
        "id": "ss-hw4-4", "ch": 3, "chCode": "第4章", "paper": "HW4", "paperLabel": "第4章课后作业 (P238)",
        "origType": "课后作业 4.12", "t": "计算与分析题", "n": 4, "w": 10, "ex": True,
        "q": "【作业 4.12】已知傅里叶变换对 $e^{-|t|}\\longleftrightarrow\\frac{2}{1+\\omega^2}$。\n(a) 利用适当性质求 $x_1(t)=te^{-|t|}$ 的傅里叶变换；\n(b) 结合 (a) 的结果与对偶性，求 $x_2(t)=\\frac{4t}{(1+t^2)^2}$ 的傅里叶变换。",
        "ans": "解析：\n- **(a)** 利用频域微分性质 $tx(t)\\leftrightarrow j\\frac{\\mathrm{d}X(j\\omega)}{\\mathrm{d}\\omega}$：\n$$X_1(j\\omega)=j\\frac{\\mathrm{d}}{\\mathrm{d}\\omega}\\left(\\frac{2}{1+\\omega^2}\\right)=j\\cdot\\frac{-4\\omega}{(1+\\omega^2)^2}=\\frac{-j4\\omega}{(1+\\omega^2)^2}$$\n- **(b)** 对 $x_1(t)\\leftrightarrow X_1(j\\omega)$ 应用对偶性 $X_1(jt)\\leftrightarrow 2\\pi x_1(-\\omega)$：\n$$\\frac{-j4t}{(1+t^2)^2} \\longleftrightarrow 2\\pi(-\\omega)e^{-|-\\omega|}=-2\\pi\\omega e^{-|\\omega|}$$\n  两边同乘 $j$（因 $j(-j)=1$）：\n$$\\frac{4t}{(1+t^2)^2} \\longleftrightarrow -j2\\pi\\omega e^{-|\\omega|}$$\n  （核验：时域为实奇函数，频域为纯虚奇函数，符号完全吻合！）",
        "key": "频域微分 + 对偶性 $X(jt)\\leftrightarrow 2\\pi x(-\\omega)$，用实奇→纯虚奇验符号"
    })
    add({
        "id": "ss-hw4-5", "ch": 3, "chCode": "第4章", "paper": "HW4", "paperLabel": "第4章课后作业 (P238)",
        "origType": "课后作业 4.25", "t": "计算与分析题", "n": 5, "w": 10,
        "q": "【作业 4.25】已知对称三角脉冲 $x(t)=\\begin{cases}1-|t|,&|t|\\le 1\\\\0,&|t|>1\\end{cases}$，不显式求出 $X(j\\omega)$，仅利用 CTFT 基本性质计算：\n(a) $X(j0)$；\n(b) $\\int_{-\\infty}^{\\infty}X(j\\omega)\\mathrm{d}\\omega$；\n(c) $\\int_{-\\infty}^{\\infty}|X(j\\omega)|^2\\mathrm{d}\\omega$；\n(d) 证明 $X(j\\omega)$ 为实偶函数且求 $X(j\\omega)$。",
        "ans": "解析：\n- **(a)** $X(j0)=\\int_{-\\infty}^{\\infty}x(t)\\mathrm{d}t=$ 三角形面积 $=\\frac{1}{2}\\times 2\\times 1=1$。\n- **(b)** 由逆变换令 $t=0$：$\\int_{-\\infty}^{\\infty}X(j\\omega)\\mathrm{d}\\omega=2\\pi x(0)=2\\pi\\times 1=2\\pi$。\n- **(c)** 由 Parseval 定理：\n$$\\int_{-\\infty}^{\\infty}|X(j\\omega)|^2\\mathrm{d}\\omega=2\\pi\\int_{-1}^{1}(1-|t|)^2\\mathrm{d}t=4\\pi\\int_{0}^{1}(1-t)^2\\mathrm{d}t=\\frac{4\\pi}{3}$$\n- **(d)** 因 $x(t)$ 实且偶，故 $X(j\\omega)$ 必实且偶；又 $x(t)=\\operatorname{rect}_{[-1/2,1/2]}(t)*\\operatorname{rect}_{[-1/2,1/2]}(t)$，由卷积性质得 $X(j\\omega)=\\left[\\operatorname{Sa}(\\frac{\\omega}{2})\\right]^2=\\frac{4\\sin^2(\\omega/2)}{\\omega^2}$。",
        "key": "三大免积分速算：$X(j0)=\\int x\\mathrm{d}t$，$\\int X\\mathrm{d}\\omega=2\\pi x(0)$，Parseval 求能量"
    })
    add({
        "id": "ss-hw4-6", "ch": 3, "chCode": "第4章", "paper": "HW4", "paperLabel": "第4章课后作业 (P238)",
        "origType": "课后作业 4.33(a)(b)", "t": "计算与分析题", "n": 6, "w": 12, "ex": True,
        "q": "【作业 4.33(a)(b)】一因果稳定 LTI 系统由微分方程 $\\frac{\\mathrm{d}^2y(t)}{\\mathrm{d}t^2}+6\\frac{\\mathrm{d}y(t)}{\\mathrm{d}t}+8y(t)=x(t)$ 描述。\n(a) 用傅里叶变换求系统的单位冲激响应 $h(t)$；\n(b) 当输入为 $x(t)=e^{-2t}u(t)$ 时，求系统输出响应 $y(t)$。",
        "ans": "解析：\n- **(a)** 两边取 CTFT 得：\n$$H(j\\omega)=\\frac{Y(j\\omega)}{X(j\\omega)}=\\frac{1}{(j\\omega)^2+6j\\omega+8}=\\frac{1}{(j\\omega+2)(j\\omega+4)}=\\frac{1/2}{j\\omega+2}-\\frac{1/2}{j\\omega+4}$$\n  反变换得：$h(t)=\\frac{1}{2}\\left(e^{-2t}-e^{-4t}\\right)u(t)$。\n- **(b)** $X(j\\omega)=\\frac{1}{j\\omega+2}$，故：\n$$Y(j\\omega)=X(j\\omega)H(j\\omega)=\\frac{1}{(j\\omega+2)^2(j\\omega+4)}=\\frac{A}{j\\omega+2}+\\frac{B}{(j\\omega+2)^2}+\\frac{C}{j\\omega+4}$$\n  求留数/待定系数：$B=\\left.\\frac{1}{s+4}\\right|_{s=-2}=\\frac{1}{2}$，$C=\\left.\\frac{1}{(s+2)^2}\\right|_{s=-4}=\\frac{1}{4}$，$A=-C=-\\frac{1}{4}$。\n  查表 4.2（$te^{-at}u(t)\\leftrightarrow\\frac{1}{(a+j\\omega)^2}$）反变换得：\n$$y(t)=\\left(-\\frac{1}{4}e^{-2t}+\\frac{1}{2}te^{-2t}+\\frac{1}{4}e^{-4t}\\right)u(t)$$",
        "key": "重极点部分分式展开配 $te^{-at}u(t)\\leftrightarrow\\frac{1}{(a+j\\omega)^2}$"
    })
    # Ch4 Slide handwritten 8-part synthesis + concept drills
    add({
        "id": "ss-c4-1", "ch": 3, "chCode": "第4章", "paper": "SLIDE-EX", "paperLabel": "第4章课件手写原题",
        "origType": "课件 P71–72 手写综合题", "t": "计算与分析题", "n": 7, "w": 12, "ex": True,
        "q": "【第4章课件 P71–72 手写精讲】已知 $X(j\\omega)=\\mathcal{F}\\{x(t)\\}$，利用 CTFT 性质求下列信号的傅里叶变换：\n(1) $tx(2t)$；\n(2) $t\\frac{\\mathrm{d}x(t)}{\\mathrm{d}t}$；\n(3) $(1-t)x(1-t)$；\n(4) $\\int_{-\\infty}^{1-\\frac{1}{2}t}x(\\tau)\\mathrm{d}\\tau$。",
        "ans": "解析（老师课件重点手写示范，必考套路！）：\n- **(1)** 先尺度 $\\mathcal{F}\\{x(2t)\\}=\\frac{1}{2}X(j\\frac{\\omega}{2})$，再乘 $t$ 套 $j\\frac{\\mathrm{d}}{\\mathrm{d}\\omega}$：\n$$\\mathcal{F}\\{tx(2t)\\}=\\frac{j}{2}\\frac{\\mathrm{d}X(j\\omega/2)}{\\mathrm{d}\\omega}$$\n- **(2)** 先微分 $\\mathcal{F}\\{\\frac{\\mathrm{d}x}{\\mathrm{d}t}\\}=j\\omega X(j\\omega)$，再乘 $t$ 套 $j\\frac{\\mathrm{d}}{\\mathrm{d}\\omega}$：\n$$\\mathcal{F}\\left\\{t\\frac{\\mathrm{d}x(t)}{\\mathrm{d}t}\\right\\}=j\\frac{\\mathrm{d}[j\\omega X(j\\omega)]}{\\mathrm{d}\\omega}=-X(j\\omega)-\\omega\\frac{\\mathrm{d}X(j\\omega)}{\\mathrm{d}\\omega}$$\n- **(3)** $\\mathcal{F}\\{x(1-t)\\}=X(-j\\omega)e^{-j\\omega}$，故\n$$\\mathcal{F}\\{(1-t)x(1-t)\\}=X(-j\\omega)e^{-j\\omega}-j\\frac{\\mathrm{d}[X(-j\\omega)e^{-j\\omega}]}{\\mathrm{d}\\omega}=-je^{-j\\omega}\\frac{\\mathrm{d}X(-j\\omega)}{\\mathrm{d}\\omega}$$\n- **(4)** 令 $g(t)=\\int_{-\\infty}^{t}x(\\tau)\\mathrm{d}\\tau\\leftrightarrow G(j\\omega)=\\frac{1}{j\\omega}X(j\\omega)+\\pi X(j0)\\delta(\\omega)$，所求即 $g(1-\\frac{1}{2}t)=g(-\\frac{1}{2}(t-2))$：\n$$\\mathcal{F}\\{g(1-\\tfrac{1}{2}t)\\}=2G(-j2\\omega)e^{-j2\\omega}=-\\frac{1}{j\\omega}X(-j2\\omega)e^{-j2\\omega}+\\pi X(j0)\\delta(\\omega)$$\n  （注：$\\delta(-2\\omega)=\\frac{1}{2}\\delta(\\omega)$ 与系数 $2$ 抵消，且 $\\delta(\\omega)e^{-j2\\omega}=\\delta(\\omega)$！）",
        "key": "由内向外逐层套用尺度/移位/微积分性质；注意 $\\delta(a\\omega)=\\frac{1}{|a|}\\delta(\\omega)$"
    })
    add({
        "id": "ss-c4-2", "ch": 3, "chCode": "第4章", "paper": "CONCEPT", "paperLabel": "第4章考点精练",
        "origType": "单选题", "t": "单选题", "n": 8, "w": 3,
        "q": "单位阶跃信号 $u(t)$ 的连续时间傅里叶变换为（　）。",
        "o": [
            "$\\frac{1}{j\\omega}$",
            "$\\frac{1}{j\\omega}+\\pi\\delta(\\omega)$",
            "$\\frac{2}{j\\omega}$",
            "$\\frac{1}{j\\omega}+2\\pi\\delta(\\omega)$"
        ],
        "a": ["B"],
        "ans": "答案：B。\n解析：将 $u(t)$ 奇偶分解为 $u_e(t)=\\frac{1}{2}\\leftrightarrow\\pi\\delta(\\omega)$ 与 $u_o(t)=\\frac{1}{2}\\operatorname{sgn}(t)\\leftrightarrow\\frac{1}{j\\omega}$，相加得 $\\frac{1}{j\\omega}+\\pi\\delta(\\omega)$（也可由 $\\delta(t)\\leftrightarrow 1$ 结合时域积分性质直接推出，第4章课件 P34–36）。",
        "key": "$u(t)\\leftrightarrow\\frac{1}{j\\omega}+\\pi\\delta(\\omega)$，别漏 $\\pi\\delta(\\omega)$！"
    })
    add({
        "id": "ss-c4-3", "ch": 3, "chCode": "第4章", "paper": "CONCEPT", "paperLabel": "第4章考点精练",
        "origType": "单选题", "t": "单选题", "n": 9, "w": 3,
        "q": "信号在时域中被压缩为原来的 $\\frac{1}{2}$（即变为 $x(2t)$），则其频谱在频域中（　）。",
        "o": [
            "展宽为原来的 $2$ 倍，幅值减半",
            "压缩为原来的 $\\frac{1}{2}$，幅值加倍",
            "展宽为原来的 $2$ 倍，幅值不变",
            "位置向右平移 $2$ 个单位"
        ],
        "a": ["A"],
        "ans": "答案：A。\n解析：由尺度变换性质 $x(at)\\leftrightarrow\\frac{1}{|a|}X(j\\frac{\\omega}{a})$，$a=2$ 时频谱为 $\\frac{1}{2}X(j\\frac{\\omega}{2})$，即带宽展宽 $2$ 倍、幅值缩小为 $\\frac{1}{2}$（时压频展，第4章课件 P38–39）。",
        "key": "时压频展：$x(2t)\\leftrightarrow\\frac{1}{2}X(j\\omega/2)$"
    })
    add({
        "id": "ss-c4-4", "ch": 3, "chCode": "第4章", "paper": "CONCEPT", "paperLabel": "第4章考点精练",
        "origType": "单选题", "t": "单选题", "n": 10, "w": 3,
        "q": "周期冲激串 $x(t)=\\sum_{n=-\\infty}^{\\infty}\\delta(t-nT)$ 的傅里叶变换是（　）。",
        "o": [
            "$\\sum_{k=-\\infty}^{\\infty}\\delta(\\omega-kT)$",
            "$\\frac{1}{T}\\sum_{k=-\\infty}^{\\infty}\\delta\\left(\\omega-\\frac{2\\pi}{T}k\\right)$",
            "$\\frac{2\\pi}{T}\\sum_{k=-\\infty}^{\\infty}\\delta\\left(\\omega-\\frac{2\\pi}{T}k\\right)$",
            "$2\\pi\\sum_{k=-\\infty}^{\\infty}\\delta(\\omega-k\\omega_0)$"
        ],
        "a": ["C"],
        "ans": "答案：C。\n解析：周期冲激串 CTFS 系数 $a_k=\\frac{1}{T}$，代入周期信号 CTFT 公式 $2\\pi\\sum a_k\\delta(\\omega-k\\omega_0)$ 即得 $\\frac{2\\pi}{T}\\sum\\delta(\\omega-\\frac{2\\pi}{T}k)$（第4章课件 P23–24）。",
        "key": "时域周期 $T$ 冲激串 $\\leftrightarrow$ 频域周期 $\\frac{2\\pi}{T}$、强度 $\\frac{2\\pi}{T}$ 冲激串"
    })
    add({
        "id": "ss-c4-5", "ch": 3, "chCode": "第4章", "paper": "CONCEPT", "paperLabel": "第4章考点精练",
        "origType": "判断题", "t": "判断题", "n": 11, "w": 2,
        "q": "任何能量有限的非周期信号（即满足 $\\int_{-\\infty}^{\\infty}|x(t)|^2\\mathrm{d}t<\\infty$），其连续时间傅里叶变换都存在。",
        "a": ["对"],
        "ans": "答案：对。\n解析：第4章课件 P12：平方可积条件是傅里叶变换存在的充分条件之一，所有能量有限信号其傅里叶变换一定存在。",
        "key": "平方可积（能量有限）$\\Rightarrow$ CTFT 存在"
    })
    add({
        "id": "ss-c4-6", "ch": 3, "chCode": "第4章", "paper": "CONCEPT", "paperLabel": "第4章考点精练",
        "origType": "判断题", "t": "判断题", "n": 12, "w": 2,
        "q": "所有线性时不变系统都可以由其频率响应 $H(j\\omega)$ 完全表征并直接应用傅里叶频域分析法。",
        "a": ["错"],
        "ans": "答案：错。\n解析：第4章课件 P54 & P74 反复强调：只有满足 $\\int_{-\\infty}^{\\infty}|h(t)|\\mathrm{d}t<\\infty$ 的**稳定系统**才一定存在频率响应 $H(j\\omega)$，不稳定系统需推广到拉普拉斯变换分析。",
        "key": "$H(j\\omega)$ 频域分析法仅适用于稳定 LTI 系统"
    })
    add({
        "id": "ss-c4-7", "ch": 3, "chCode": "第4章", "paper": "CONCEPT", "paperLabel": "第4章考点精练",
        "origType": "填空题", "t": "填空题", "n": 13, "w": 3,
        "q": "已知 $x(t)=e^{-3|t|}$，则其傅里叶变换在直流处的值 $X(j0)=$（　）；若另一信号满足 $x_1(t)\\leftrightarrow X_1(j\\omega)$，则 $x_1(t-t_0)$ 的幅频特性与原信号相比（　）（填“不变”或“改变”）。",
        "a": ["2/3", "不变"],
        "aliases": {"2/3": ["2/3", "0.67", "0.667"], "不变": ["不变", "相同", "保持不变"]},
        "ans": "答案：$\\frac{2}{3}$；不变。\n解析：$e^{-a|t|}\\leftrightarrow\\frac{2a}{a^2+\\omega^2}$，代入 $a=3,\\omega=0$ 得 $\\frac{2}{3}$；时移仅增加线性相移 $e^{-j\\omega t_0}$，不改变幅频 $|X(j\\omega)|$。",
        "key": "双边指数 $X(j0)=\\frac{2}{a}$；时移只改相频不改幅频"
    })
    add({
        "id": "ss-c4-8", "ch": 3, "chCode": "第4章", "paper": "CONCEPT", "paperLabel": "第4章考点精练",
        "origType": "填空题", "t": "填空题", "n": 14, "w": 3,
        "q": "已知双边指数信号 $x(t)=e^{-at}u(t)\\;(a>0)$ 频谱为 $\\frac{1}{a+j\\omega}$，当 $\\omega=a$ 时，其幅频值为最大值的（　）倍（填小数或根式如 `0.707`），相频值为（　）（填弧度如 `-π/4`）。",
        "a": ["0.707", "-π/4"],
        "aliases": {
            "0.707": ["0.707", "1/sqrt(2)", "sqrt(2)/2", "\\frac{\\sqrt{2}}{2}", "√2/2"],
            "-π/4": ["-π/4", "-pi/4", "-45°", "-45"]
        },
        "ans": "答案：$\\frac{\\sqrt{2}}{2}\\approx 0.707$；$-\\frac{\\pi}{4}$。\n解析：第4章课件 P14：$|X(ja)|=\\frac{1}{\\sqrt{2}a}=\\frac{\\sqrt{2}}{2}\\cdot\\frac{1}{a}$，$\\angle X(ja)=-\\arctan(1)=-\\frac{\\pi}{4}$。",
        "key": "单边指数截止点 $\\omega=a$：幅值 $0.707$ 倍，相位 $-\\frac{\\pi}{4}$"
    })

    return qs


def build_questions_ch6_9():
    qs = []

    def add(item):
        qs.append(item)

    # ==================== CH 6 (ch=4): 信号与系统的时域和频域特性 ====================
    # Homework P350: 6.1, 6.5
    add({
        "id": "ss-hw5-1", "ch": 4, "chCode": "第6章", "paper": "HW5", "paperLabel": "第6章课后作业 (P350)",
        "origType": "课后作业 6.1", "t": "计算与分析题", "n": 1, "w": 8, "ex": True,
        "q": "【作业 6.1】考虑一个单位冲激响应 $h(t)$ 为实函数的连续时间 LTI 系统，其频率响应为 $H(j\\omega)=|H(j\\omega)|e^{j\\angle H(j\\omega)}$。若输入正弦信号 $x(t)=\\cos(\\omega_0 t+\\phi_0)$，试证明输出可写为 $y(t)=A\\cos(\\omega_0 t+\\theta)$，并用 $|H(j\\omega_0)|$ 与 $\\angle H(j\\omega_0)$ 表示 $A$ 和 $\\theta$。",
        "ans": "答：$A=|H(j\\omega_0)|$，$\\theta=\\phi_0+\\angle H(j\\omega_0)$。\n证明：\n1. 因为 $h(t)$ 为实函数，由共轭对称性有 $|H(-j\\omega_0)|=|H(j\\omega_0)|$ 且 $\\angle H(-j\\omega_0)=-\\angle H(j\\omega_0)$。\n2. 将输入展开为复指数：$x(t)=\\frac{1}{2}e^{j\\phi_0}e^{j\\omega_0 t}+\\frac{1}{2}e^{-j\\phi_0}e^{-j\\omega_0 t}$。\n3. 由特征函数性质，输出为：\n$$y(t)=\\frac{1}{2}e^{j\\phi_0}H(j\\omega_0)e^{j\\omega_0 t}+\\frac{1}{2}e^{-j\\phi_0}H(-j\\omega_0)e^{-j\\omega_0 t}$$\n$$=\\frac{1}{2}|H(j\\omega_0)|\\left[e^{j(\\omega_0 t+\\phi_0+\\angle H(j\\omega_0))}+e^{-j(\\omega_0 t+\\phi_0+\\angle H(j\\omega_0))}\\right]=|H(j\\omega_0)|\\cos(\\omega_0 t+\\phi_0+\\angle H(j\\omega_0))$$\n故 $A=|H(j\\omega_0)|$，$\\theta=\\phi_0+\\angle H(j\\omega_0)$。",
        "key": "实系统正弦稳态响应：幅值乘 $|H(j\\omega_0)|$，相位加 $\\angle H(j\\omega_0)$"
    })
    add({
        "id": "ss-hw5-2", "ch": 4, "chCode": "第6章", "paper": "HW5", "paperLabel": "第6章课后作业 (P350)",
        "origType": "课后作业 6.5", "t": "计算与分析题", "n": 2, "w": 10, "ex": True,
        "q": "【作业 6.5】考虑连续时间理想带通滤波器，其频率响应为 $H(j\\omega)=\\begin{cases}1,&\\omega_c\\le|\\omega|\\le 3\\omega_c\\\\0,&\\text{其他}\\end{cases}$。\n(a) 若其冲激响应写为 $h(t)=\\left(\\frac{\\sin\\omega_c t}{\\pi t}\\right)g(t)$，求函数 $g(t)$；\n(b) 当 $\\omega_c$ 增大时，该滤波器的冲激响应在原点附近是变得更集中还是更分散？",
        "ans": "解析：\n- **(a)** 方法一（频移法）：$H(j\\omega)$ 恰好是将带宽 $\\omega_c$ 的理想低通 $H_0(j\\omega)=\\operatorname{rect}_{[-\\omega_c,\\omega_c]}(\\omega)$ 分别平移到 $\\pm 2\\omega_c$ 之和：\n$$H(j\\omega)=H_0(j(\\omega-2\\omega_c))+H_0(j(\\omega+2\\omega_c))$$\n  由频移性质及 $h_0(t)=\\frac{\\sin\\omega_c t}{\\pi t}$：\n$$h(t)=\\left(e^{j2\\omega_c t}+e^{-j2\\omega_c t}\\right)\\frac{\\sin\\omega_c t}{\\pi t}=2\\cos(2\\omega_c t)\\cdot\\frac{\\sin\\omega_c t}{\\pi t}$$\n  故 $g(t)=2\\cos(2\\omega_c t)$。（方法二：直接相减 $\\frac{\\sin 3\\omega_c t-\\sin\\omega_c t}{\\pi t}$ 再用和差化积得同样结果。）\n- **(b)** **更集中**。包络 $\\frac{\\sin\\omega_c t}{\\pi t}$ 的主瓣宽度为 $\\frac{2\\pi}{\\omega_c}$，随着 $\\omega_c$ 增大，主瓣变窄，能量向原点 $t=0$ 附近更加集中（时频反比关系）。",
        "key": "理想带通拆成平移低通和，得 $g(t)=2\\cos(2\\omega_c t)$；$\\omega_c\\uparrow$ 主瓣变窄更集中"
    })
    # Ch6 concept drills
    add({
        "id": "ss-c6-1", "ch": 4, "chCode": "第6章", "paper": "CONCEPT", "paperLabel": "第6章考点精练",
        "origType": "单选题", "t": "单选题", "n": 3, "w": 3,
        "q": "在二维图像的傅里叶变换中，关于频谱的模（幅度）和相位所携带的信息，下列结论正确的是（　）。",
        "o": [
            "模对应图形结构信息，相位对应亮度信息",
            "模对应亮度信息，相位对应图形结构信息",
            "模和相位都只影响图像亮度",
            "相位完全不影响人眼对图像结构的识别"
        ],
        "a": ["B"],
        "ans": "答案：B。\n解析：第6章课件 P5–7 图 6.2 经典实验结论：将图 a 的相位与图 g 的模组合重建后，画面结构仍呈现图 a 的景象，表明**模值对应图片的亮度信息，相位对应图片的图形结构信息**。",
        "key": "图像 FT：模值→亮度，相位→图形结构"
    })
    add({
        "id": "ss-c6-2", "ch": 4, "chCode": "第6章", "paper": "CONCEPT", "paperLabel": "第6章考点精练",
        "origType": "单选题", "t": "单选题", "n": 4, "w": 3,
        "q": "在待传输信号带宽内，连续时间 LTI 系统实现**无失真传输**的频域条件是（　）。",
        "o": [
            "$|H(j\\omega)|=k$，$\\angle H(j\\omega)=-\\omega^2 t_0$",
            "$|H(j\\omega)|=k\\omega$，$\\angle H(j\\omega)=-\\omega t_0$",
            "$|H(j\\omega)|=k$，$\\angle H(j\\omega)=-\\omega t_0$",
            "$|H(j\\omega)|=1/\\omega$，$\\angle H(j\\omega)=0$"
        ],
        "a": ["C"],
        "ans": "答案：C。\n解析：无失真传输要求 $y(t)=kx(t-t_0)$，即 $H(j\\omega)=ke^{-j\\omega t_0}$，对应幅频为常数 $k$、相频为过原点的直线 $-\\omega t_0$（第6章课件 P13–14）。",
        "key": "无失真：$H(j\\omega)=ke^{-j\\omega t_0}$（常数幅频 + 线性相位）"
    })
    add({
        "id": "ss-c6-3", "ch": 4, "chCode": "第6章", "paper": "CONCEPT", "paperLabel": "第6章考点精练",
        "origType": "单选题", "t": "单选题", "n": 5, "w": 3,
        "q": "相同阶数的三种常用非理想滤波器——Butterworth（巴特沃兹）、Chebyshev（切比雪夫）和 Ellipse（椭圆函数）滤波器，按“幅频过渡带越来越陡，但阶跃响应起伏与超量越来越剧烈”排序正确的是（　）。",
        "o": [
            "Ellipse → Chebyshev → Butterworth",
            "Butterworth → Chebyshev → Ellipse",
            "Chebyshev → Butterworth → Ellipse",
            "三者阶跃响应超量完全相同"
        ],
        "a": ["B"],
        "ans": "答案：B。\n解析：第6章课件 P39–40：从 Butterworth → Chebyshev → Ellipse，同阶数下幅频逼近理想低通越来越好（过渡带最窄），但付出的时域代价是阶跃响应的起伏、超量和振荡越来越严重。",
        "key": "Butterworth → Chebyshev → Ellipse：频域越陡，时域振荡越剧烈"
    })
    add({
        "id": "ss-c6-4", "ch": 4, "chCode": "第6章", "paper": "CONCEPT", "paperLabel": "第6章考点精练",
        "origType": "单选题", "t": "单选题", "n": 6, "w": 3,
        "q": "一阶连续时间系统 $H(j\\omega)=\\frac{1}{1+j\\omega\\tau}$ 的 Bode 幅频图在高频段（$\\omega\\gg 1/\\tau$）渐近线的斜率，以及在折转频率 $\\omega=1/\\tau$ 处的精确对数模分别为（　）。",
        "o": [
            "$-10\\text{dB/dec}$，$-6\\text{dB}$",
            "$-20\\text{dB/dec}$，$-3\\text{dB}$",
            "$-40\\text{dB/dec}$，$-3\\text{dB}$",
            "$-20\\text{dB/dec}$，$0\\text{dB}$"
        ],
        "a": ["B"],
        "ans": "答案：B。\n解析：第6章课件 P21–22：$\\omega\\gg 1/\\tau$ 时 $20\\lg|H(j\\omega)|\\approx -20\\lg(\\omega\\tau)$，斜率每十倍频程衰减 $20\\text{dB}$；$\\omega=1/\\tau$ 处精确值为 $-10\\lg 2\\approx -3\\text{dB}$。",
        "key": "一阶 Bode 图：$-20\\text{dB/dec}$，折转频率处 $-3\\text{dB}$"
    })
    add({
        "id": "ss-c6-5", "ch": 4, "chCode": "第6章", "paper": "CONCEPT", "paperLabel": "第6章考点精练",
        "origType": "判断题", "t": "判断题", "n": 7, "w": 2,
        "q": "理想低通滤波器的频率选择性最佳，且只要引入足够大的线性相位延时 $e^{-j\\omega t_0}$，它就能变成一个因果的、实时物理可实现的系统。",
        "a": ["错"],
        "ans": "答案：错。\n解析：第6章课件 P31：加入线性相位后 $h(t)=\\frac{\\omega_c}{\\pi}\\operatorname{Sa}[\\omega_c(t-t_0)]$ 仅将主瓣中心右移到 $t_0$，但在 $t<0$ 区间仍有无限延伸的非零拖尾，因此依然是**非因果、实时不可实现**的系统。",
        "key": "理想低通无论怎么延时，$t<0$ 仍有拖尾，永远非因果"
    })
    add({
        "id": "ss-c6-6", "ch": 4, "chCode": "第6章", "paper": "CONCEPT", "paperLabel": "第6章考点精练",
        "origType": "判断题", "t": "判断题", "n": 8, "w": 2,
        "q": "对于幅频特性在某些频点或阻带频段上严格等于零的系统，不宜采用对数模（Bode 图）来表示其频率特性。",
        "a": ["对"],
        "ans": "答案：对。\n解析：第6章课件 P24：因为 $\\lg 0\\to -\\infty$，对幅频有零点或在某频段为零的系统，对数模不适用；同时离散系统因有效频率仅 $2\\pi$，一般也不采用对数频率坐标。",
        "key": "幅频有零点处 $\\lg 0=-\\infty$，不适用对数模/Bode 图"
    })
    add({
        "id": "ss-c6-7", "ch": 4, "chCode": "第6章", "paper": "CONCEPT", "paperLabel": "第6章考点精练",
        "origType": "填空题", "t": "填空题", "n": 9, "w": 3,
        "q": "群时延定义为 $\\tau(\\omega)=-$（　）$\\{\\angle H(j\\omega)\\}$（填求导算子如 `d/dω`）；若某系统在通带内相位为 $\\angle H(j\\omega)=-0.5-4\\omega$，则该系统在通带内的群时延为（　）。",
        "a": ["d/dω", "4"],
        "aliases": {
            "d/dω": ["d/dω", "d/dw", "\\frac{d}{d\\omega}", "d/domega"],
            "4": ["4", "4s", "+4"]
        },
        "ans": "答案：$\\frac{\\mathrm{d}}{\\mathrm{d}\\omega}$；$4$。\n解析：$\\tau(\\omega)=-\\frac{\\mathrm{d}}{\\mathrm{d}\\omega}(-0.5-4\\omega)=4$（常数公共时延）。",
        "key": "群时延 $\\tau(\\omega)=-\\frac{\\mathrm{d}\\angle H(j\\omega)}{\\mathrm{d}\\omega}$"
    })
    add({
        "id": "ss-c6-8", "ch": 4, "chCode": "第6章", "paper": "CONCEPT", "paperLabel": "第6章考点精练",
        "origType": "填空题", "t": "填空题", "n": 10, "w": 3,
        "q": "用分贝（dB）描述频率响应的对数模：增益为 $10$ 倍对应（　）$\\text{dB}$；衰减为原来的 $0.1$ 倍对应（　）$\\text{dB}$；增益为 $2$ 倍约对应（　）$\\text{dB}$。",
        "a": ["20", "-20", "6"],
        "aliases": {"20": ["20", "20dB", "+20"], "-20": ["-20", "-20dB"], "6": ["6", "6dB", "6.02"]},
        "ans": "答案：20；-20；6。\n解析：第6章课件 P18：$20\\lg 10=20\\text{dB}$，$20\\lg 0.1=-20\\text{dB}$，$20\\lg 2\\approx 6\\text{dB}$。",
        "key": "$20\\lg|H|$：10倍→20dB，0.1倍→-20dB，2倍→6dB"
    })

    # ==================== CH 7 (ch=5): 采样 ====================
    # Homework P401: 7.3(a), 7.4(d), 7.6
    add({
        "id": "ss-hw6-1", "ch": 5, "chCode": "第7章", "paper": "HW6", "paperLabel": "第7章课后作业 (P401)",
        "origType": "课后作业 7.3(a)", "t": "计算与分析题", "n": 1, "w": 8, "ex": True,
        "q": "【作业 7.3(a)】求连续时间信号 $x(t)=1+\\cos(2000\\pi t)+\\sin(4000\\pi t)$ 的奈奎斯特率（分别以角频率 $\\text{rad/s}$ 和频率 $\\text{Hz}$ 表示）以及无混叠的最大允许采样周期 $T_{\\max}$。",
        "ans": "答：奈奎斯特率为 $8000\\pi\\;\\text{rad/s}$（即 $4000\\;\\text{Hz}$），$T<\\frac{1}{4000}\\text{s}=0.25\\text{ms}$。\n推导：\n1. 该信号包含三个频率分量：直流 $\\omega=0$、$\\omega_1=2000\\pi$ 和 $\\omega_2=4000\\pi$。\n2. 信号最高角频率 $\\omega_M=\\max(0, 2000\\pi, 4000\\pi)=4000\\pi\\;\\text{rad/s}$（即 $f_M=2000\\;\\text{Hz}$）。\n3. 奈奎斯特率 $=2\\omega_M=8000\\pi\\;\\text{rad/s}$（$2f_M=4000\\;\\text{Hz}$）。\n4. 采样周期须满足 $T<\\frac{2\\pi}{2\\omega_M}=\\frac{\\pi}{4000\\pi}=\\frac{1}{4000}\\text{s}=0.25\\text{ms}$。",
        "key": "取各分量最高频 $\\omega_M$，奈奎斯特率 $=2\\omega_M$"
    })
    add({
        "id": "ss-hw6-2", "ch": 5, "chCode": "第7章", "paper": "HW6", "paperLabel": "第7章课后作业 (P401)",
        "origType": "课后作业 7.4(d)", "t": "计算与分析题", "n": 2, "w": 8, "ex": True,
        "q": "【作业 7.4(d)】已知带限连续时间信号 $x(t)$ 的奈奎斯特率为 $\\omega_0$，求已调信号 $y(t)=x(t)\\cos(\\omega_0 t)$ 的奈奎斯特率。",
        "ans": "答：$3\\omega_0$。\n推导：\n1. 因为 $x(t)$ 的**奈奎斯特率**是 $\\omega_0$，而奈奎斯特率 $=2\\omega_M$，所以 $x(t)$ 的最高频率为 $\\omega_M=\\frac{\\omega_0}{2}$（即 $X(j\\omega)=0,\\;|\\omega|>\\frac{\\omega_0}{2}$）。\n2. 乘以 $\\cos(\\omega_0 t)$ 使频谱搬移到 $\\pm\\omega_0$：\n$$Y(j\\omega)=\\frac{1}{2}X(j(\\omega-\\omega_0))+\\frac{1}{2}X(j(\\omega+\\omega_0))$$\n   非零频段为 $\\left[-\\frac{3}{2}\\omega_0,-\\frac{1}{2}\\omega_0\\right]\\cup\\left[\\frac{1}{2}\\omega_0,\\frac{3}{2}\\omega_0\\right]$。\n3. 故 $y(t)$ 的最高频率为 $\\omega_{M,y}=\\frac{3}{2}\\omega_0$，其奈奎斯特率为 $2\\omega_{M,y}=3\\omega_0$。",
        "key": "切记：已知奈奎斯特率 $\\omega_0\\Rightarrow$ 最高频 $\\omega_0/2$，调制后最高频 $\\frac{3}{2}\\omega_0\\Rightarrow$ 奈奎斯特率 $3\\omega_0$"
    })
    add({
        "id": "ss-hw6-3", "ch": 5, "chCode": "第7章", "paper": "HW6", "paperLabel": "第7章课后作业 (P401)",
        "origType": "课后作业 7.6", "t": "计算与分析题", "n": 3, "w": 10,
        "q": "【作业 7.6】两个连续时间信号 $x_1(t)$ 与 $x_2(t)$ 分别带限于 $\\omega_1$ 和 $\\omega_2$（即 $|\\omega|\\ge\\omega_1$ 时 $X_1(j\\omega)=0$，$|\\omega|\\ge\\omega_2$ 时 $X_2(j\\omega)=0$）。将两信号相乘得到 $w(t)=x_1(t)x_2(t)$ 后再进行周期冲激串采样。\n(a) 求乘积信号 $w(t)$ 的最高频率；\n(b) 为能用理想低通滤波器从采样信号中完全恢复 $w(t)$，求最大允许采样间隔 $T$（最小采样频率 $\\omega_s$）。",
        "ans": "解析：\n- **(a)** 由傅里叶变换相乘性质：$W(j\\omega)=\\frac{1}{2\\pi}X_1(j\\omega)*X_2(j\\omega)$。两带限信号频域卷积后的非零区间为两支撑区间端点之和，即 $[-(\\omega_1+\\omega_2),\\;\\omega_1+\\omega_2]$，故 $w(t)$ 的最高频率为 $\\omega_M=\\omega_1+\\omega_2$。\n- **(b)** 由采样定理，要求 $\\omega_s=\\frac{2\\pi}{T}>2\\omega_M=2(\\omega_1+\\omega_2)$，因此最大允许采样间隔须满足：\n$$T < \\frac{\\pi}{\\omega_1+\\omega_2}$$",
        "key": "时域相乘→频域卷积→带宽相加 $\\omega_M=\\omega_1+\\omega_2$，$T<\\frac{\\pi}{\\omega_1+\\omega_2}$"
    })
    # Ch7 slide examples + concept drills
    add({
        "id": "ss-c7-1", "ch": 5, "chCode": "第7章", "paper": "SLIDE-EX", "paperLabel": "第7章课件原例",
        "origType": "课件例 7.5（增减采样）", "t": "计算与分析题", "n": 4, "w": 10, "ex": True,
        "q": "【第7章课件 P45–46 原例 7.5】离散序列 $x[n]$ 的频谱 $X(e^{j\\omega})$ 在 $[-\\pi,\\pi]$ 内是底边位于 $[-\\frac{2\\pi}{9},\\;\\frac{2\\pi}{9}]$ 的三角波（最高频 $\\frac{2\\pi}{9}$）。现欲利用增采样（内插）和减采样（抽取）将频谱不混叠地展宽至充满 $[-\\pi,\\pi]$，应如何设计增采样因子 $L$ 与减采样因子 $M$ 及先后顺序？",
        "ans": "解析：\n1. 目标是将最高频率从 $\\frac{2\\pi}{9}$ 展宽到 $\\pi$，等效展宽倍数为 $\\frac{\\pi}{2\\pi/9}=\\frac{9}{2}=4.5$（非整数，无法单靠一次整数抽取实现！）。\n2. 若先直接抽取 $M=9$，因 $9\\times\\frac{2\\pi}{9}=2\\pi>\\pi$ 会发生严重混叠！\n3. **正确方案：先增采样 $L=2$，再减采样 $M=9$**：\n   - 第一步：以 $L=2$ 增采样（补零 + 截止频率 $\\frac{\\pi}{2}$ 低通滤波），频谱压缩 $2$ 倍，最高频率变为 $\\frac{\\pi}{9}$；\n   - 第二步：以 $M=9$ 减采样（每 9 点抽 1 点），频谱展宽 $9$ 倍，最高频率恰好变为 $9\\times\\frac{\\pi}{9}=\\pi$，完全无混叠！",
        "key": "有理倍重采样 $M/L=9/2$：必须**先增采样 $L=2$、再减采样 $M=9$**"
    })
    add({
        "id": "ss-c7-2", "ch": 5, "chCode": "第7章", "paper": "CONCEPT", "paperLabel": "第7章考点精练",
        "origType": "单选题", "t": "单选题", "n": 5, "w": 3,
        "q": "对带限于 $\\omega_M$ 的连续信号 $x(t)$ 以采样周期 $T$（$\\omega_s=\\frac{2\\pi}{T}>2\\omega_M$）进行理想冲激串采样后，欲无失真重建 $x(t)$，所用理想低通滤波器的通带增益和截止频率 $\\omega_c$ 应满足（　）。",
        "o": [
            "增益 $1/T$，$0<\\omega_c<\\omega_M$",
            "增益 $T$，$\\omega_M<\\omega_c<\\omega_s-\\omega_M$",
            "增益 $2\\pi/T$，$\\omega_c>\\omega_s$",
            "增益 $1$，$\\omega_M<\\omega_c<2\\omega_M$"
        ],
        "a": ["B"],
        "ans": "答案：B。\n解析：第7章课件 P10 & P13：理想采样后频谱幅度缩放为 $\\frac{1}{T}$，故重建低通滤波器通带增益须为 $T$ 以补偿衰减，且截止频率落在保护带内 $\\omega_M<\\omega_c<\\omega_s-\\omega_M$（常取 $\\frac{\\omega_s}{2}$）。",
        "key": "重建 LPF：增益 $T$，截止 $\\omega_M<\\omega_c<\\omega_s-\\omega_M$"
    })
    add({
        "id": "ss-c7-3", "ch": 5, "chCode": "第7章", "paper": "CONCEPT", "paperLabel": "第7章考点精练",
        "origType": "单选题", "t": "单选题", "n": 6, "w": 3,
        "q": "将单频余弦信号 $x(t)=\\cos(\\omega_0 t)$ 以采样频率 $\\omega_s$ 采样后再通过截止频率为 $\\frac{\\omega_s}{2}$ 的理想低通滤波器。若 $\\omega_0=\\frac{5}{6}\\omega_s$，则重建得到的信号频率为（　）。",
        "o": ["$\\frac{5}{6}\\omega_s$", "$\\frac{1}{6}\\omega_s$", "$\\frac{1}{3}\\omega_s$", "$0$"],
        "a": ["B"],
        "ans": "答案：B。\n解析：第7章课件 P23 图 7.15(e) 原例：因 $\\omega_0=\\frac{5}{6}\\omega_s>\\frac{\\omega_s}{2}$ 发生欠采样混叠，延拓谱线 $\\pm(\\omega_s-\\omega_0)=\\pm\\frac{1}{6}\\omega_s$ 落入通带 $[-\\frac{\\omega_s}{2},\\frac{\\omega_s}{2}]$ 内，故重建信号频率变为 $\\frac{1}{6}\\omega_s$。",
        "key": "欠采样混叠折叠频率：$|\\omega_s-\\omega_0|$"
    })
    add({
        "id": "ss-c7-4", "ch": 5, "chCode": "第7章", "paper": "CONCEPT", "paperLabel": "第7章考点精练",
        "origType": "单选题", "t": "单选题", "n": 7, "w": 3,
        "q": "关于时域与频域的四大对偶关系，下列说法**错误**的是（　）。",
        "o": [
            "时域离散对应频域周期",
            "时域周期对应频域离散",
            "时限信号一定是带限信号",
            "带限信号在时域一定是非时限的"
        ],
        "a": ["C"],
        "ans": "答案：C。\n解析：第7章课件 P26 总结：时限信号必频域非带限，带限信号必时域非时限（不可能同时既时限又带限）。",
        "key": "时限↔非带限；不存在同时既时限又带限的非零信号"
    })
    add({
        "id": "ss-c7-5", "ch": 5, "chCode": "第7章", "paper": "CONCEPT", "paperLabel": "第7章考点精练",
        "origType": "判断题", "t": "判断题", "n": 8, "w": 2,
        "q": "对连续时间信号 $x_c(t)$ 先以采样周期 $T$ 进行 C/D 采样，再对所得离散序列进行因子为 $N$ 的抽取（减采样），整体等效于直接对 $x_c(t)$ 以采样周期 $NT$ 进行采样。",
        "a": ["对"],
        "ans": "答案：对。\n解析：第7章课件 P44：$x_d[n]=x_c(nT)$，抽取后 $x_b[n]=x_d[nN]=x_c(nNT)$，完全等价于以 $NT$ 间隔采样。",
        "key": "$T$ 采样 + $N$ 抽取 $\\equiv NT$ 采样"
    })
    add({
        "id": "ss-c7-6", "ch": 5, "chCode": "第7章", "paper": "CONCEPT", "paperLabel": "第7章考点精练",
        "origType": "填空题", "t": "填空题", "n": 9, "w": 3,
        "q": "在连续信号的离散时间处理系统（C/D → $H_d(e^{j\\Omega})$ → D/C，采样周期 $T$）中，数字角频率 $\\Omega$ 与模拟角频率 $\\omega$ 的换算关系为 $\\Omega=$（　）；要实现截止频率为 $\\omega_c=\\frac{\\omega_s}{2}$ 的连续时间带限微分器 $H_c(j\\omega)=j\\omega$，对应离散系统频响在 $|\\Omega|<\\pi$ 内应设计为 $H_d(e^{j\\Omega})=$（　）。",
        "a": ["ωT", "jΩ/T"],
        "aliases": {
            "ωT": ["ωT", "wT", "\\omega T", "omega*T"],
            "jΩ/T": ["jΩ/T", "j\\Omega/T", "jW/T", "(jΩ)/T"]
        },
        "ans": "答案：$\\omega T$；$j\\frac{\\Omega}{T}$。\n解析：第7章课件 P31 & P36–37：$\\Omega=\\omega T$，$H_d(e^{j\\Omega})=H_c(j\\frac{\\Omega}{T})=j\\frac{\\Omega}{T}\\;(|\\Omega|<\\pi)$。",
        "key": "$\\Omega=\\omega T$，$H_d(e^{j\\Omega})=H_c(j\\Omega/T)$"
    })

    # ==================== CH 8 (ch=6): 通信系统 ====================
    # Homework P456: 8.22
    add({
        "id": "ss-hw7-1", "ch": 6, "chCode": "第8章", "paper": "HW7", "paperLabel": "第8章课后作业 (P456)",
        "origType": "课后作业 8.22", "t": "计算与分析题", "n": 1, "w": 12, "ex": True,
        "q": "【作业 8.22】连续时间基带信号 $x(t)$ 的频谱 $X(j\\omega)$ 带限于 $\\omega_M$（$|\\omega|>\\omega_M$ 时 $X(j\\omega)=0$）。现将 $x(t)$ 依次经过两个乘法器（级联正弦调制）得到 $y(t)=x(t)\\cos(5\\omega_1 t)\\cos(3\\omega_1 t)$。\n(1) 求输出信号 $y(t)$ 的频谱 $Y(j\\omega)$ 表达式；\n(2) 确定使 $Y(j\\omega)$ 中各搬移频谱互不重叠（无混叠）的 $\\omega_M$ 与 $\\omega_1$ 的约束条件；\n(3) 若只需恢复 $x(t)$，说明在接收端可采用什么解调方案。",
        "ans": "解析：\n1. **化简载波乘积**：由积化和差公式：\n$$\\cos(5\\omega_1 t)\\cos(3\\omega_1 t)=\\frac{1}{2}[\\cos(2\\omega_1 t)+\\cos(8\\omega_1 t)]$$\n   故 $y(t)=\\frac{1}{2}x(t)\\cos(2\\omega_1 t)+\\frac{1}{2}x(t)\\cos(8\\omega_1 t)$。\n2. **求输出频谱 $Y(j\\omega)$**：对两项分别套用正弦调制频移性质：\n$$Y(j\\omega)=\\frac{1}{4}\\left[X(j(\\omega-2\\omega_1))+X(j(\\omega+2\\omega_1))+X(j(\\omega-8\\omega_1))+X(j(\\omega+8\\omega_1))\\right]$$\n   可见 $Y(j\\omega)$ 由位于 $\\pm 2\\omega_1$ 和 $\\pm 8\\omega_1$ 的四个搬移副本组成，幅度均为原来的 $\\frac{1}{4}$。\n3. **无重叠条件**：相邻中心频点最小间距在 $-2\\omega_1$ 与 $+2\\omega_1$ 之间（间距 $4\\omega_1$；而 $2\\omega_1$ 与 $8\\omega_1$ 间距为 $6\\omega_1$），故要求 $2\\omega_1-\\omega_M>-2\\omega_1+\\omega_M \\implies \\omega_M < 2\\omega_1$。\n4. **解调恢复**：可先用中心频率 $2\\omega_1$（或 $8\\omega_1$）的带通滤波器滤出一对边带，再乘以同频同相载波 $\\cos(2\\omega_1 t)$（或 $\\cos(8\\omega_1 t)$）并经增益为 $8$、截止频率在 $(\\omega_M, 4\\omega_1-\\omega_M)$ 间的理想低通滤波器同步解调恢复 $x(t)$。",
        "key": "积化和差 $\\cos(5\\omega_1 t)\\cos(3\\omega_1 t)=\\frac{1}{2}[\\cos 2\\omega_1 t+\\cos 8\\omega_1 t]$，四副本位于 $\\pm 2\\omega_1,\\pm 8\\omega_1$，无重叠需 $\\omega_M<2\\omega_1$"
    })
    # Ch8 concept drills & slide examples
    add({
        "id": "ss-c8-1", "ch": 6, "chCode": "第8章", "paper": "SLIDE-EX", "paperLabel": "第8章课件原例",
        "origType": "课件 P13–14 同步解调相位差分析", "t": "计算与分析题", "n": 2, "w": 8,
        "q": "【第8章课件 P13–14 核心推导】在 DSB-SC 通信系统中，发送端调制载波为 $c_1(t)=\\cos(\\omega_c t+\\theta_c)$，接收端本地解调载波存在相位偏差 $c_2(t)=\\cos(\\omega_c t+\\varphi_c)$。求相乘后信号 $w(t)=y(t)c_2(t)$ 的表达式，并讨论相位差 $\\theta_c-\\varphi_c$ 对解调的影响。",
        "ans": "解析：\n1. 已调信号 $y(t)=x(t)\\cos(\\omega_c t+\\theta_c)$，乘本地载波得：\n$$w(t)=x(t)\\cos(\\omega_c t+\\theta_c)\\cos(\\omega_c t+\\varphi_c)=\\frac{1}{2}x(t)\\cos(\\theta_c-\\varphi_c)+\\frac{1}{2}x(t)\\cos(2\\omega_c t+\\theta_c+\\varphi_c)$$\n2. 经理想低通滤波器滤除 $2\\omega_c$ 高频分量后，低频输出正比于 $\\cos(\\theta_c-\\varphi_c)x(t)$：\n   - 当 $\\theta_c-\\varphi_c$ 为恒定常数且 $\\ne\\pm\\frac{\\pi}{2}$ 时，仅引入常数幅度衰减 $\\cos(\\theta_c-\\varphi_c)$，仍可恢复 $x(t)$；\n   - 当 $\\theta_c-\\varphi_c=\\pm\\frac{\\pi}{2}$ 时，$\\cos(\\pm\\frac{\\pi}{2})=0$，**输出完全为零，解调失效**；\n   - 若相位差随时间漂移，输出幅度将随机起伏失真。因此工程中必须用**锁相环（PLL）**实现同频同相。",
        "key": "低频项含因子 $\\cos(\\theta_c-\\varphi_c)$，正交（$\\pm\\pi/2$）时解调完全失效"
    })
    add({
        "id": "ss-c8-2", "ch": 6, "chCode": "第8章", "paper": "CONCEPT", "paperLabel": "第8章考点精练",
        "origType": "单选题", "t": "单选题", "n": 3, "w": 3,
        "q": "标准带载波幅度调制（AM）信号为 $y(t)=[A+x(t)]\\cos(\\omega_c t)$，为保证接收端可用简单的包络检波器无失真解调，载波幅度 $A$ 与调制指数 $m=\\frac{|x(t)|_{\\max}}{A}$ 须满足（　）。",
        "o": [
            "$A<|x(t)|_{\\max}$，$m>1$",
            "$A\\ge |x(t)|_{\\max}$，$0<m\\le 1$",
            "$A=0$，$m=\\infty$",
            "$A$ 可以任意取值，与 $x(t)$ 无关"
        ],
        "a": ["B"],
        "ans": "答案：B。\n解析：第8章课件 P18 & P20：必须保证包络 $A+x(t)\\ge 0$，即 $A\\ge|x(t)|_{\\max}$、$0<m\\le 1$；工程折衷常取 $m=0.5\\sim 0.8$。",
        "key": "包络检波不失真：$A\\ge|x(t)|_{\\max}\\iff 0<m\\le 1$"
    })
    add({
        "id": "ss-c8-3", "ch": 6, "chCode": "第8章", "paper": "CONCEPT", "paperLabel": "第8章考点精练",
        "origType": "单选题", "t": "单选题", "n": 4, "w": 3,
        "q": "在移相法单边带（SSB）调制器中，下支路使用了一个 $90^\\circ$ 移相器（Hilbert 变换器）$H(j\\omega)=\\begin{cases}-j,&\\omega>0\\\\+j,&\\omega<0\\end{cases}$ 再乘以 $\\sin(\\omega_c t)$，上支路直接乘以 $\\cos(\\omega_c t)$。两支路输出**相加**后得到的是（　）。",
        "o": ["双边带 DSB 信号", "单边带下边带（LSB）信号", "单边带上边带（USB）信号", "标准 AM 信号"],
        "a": ["B"],
        "ans": "答案：B。\n解析：第8章课件 P29–30 频谱推演图：上支路 $Y_1$ 在 $\\pm\\omega_c$ 处为正值双边带，下支路 $Y_2$ 在内侧下边带为 $+\\frac{1}{2}$、外侧上边带为 $-\\frac{1}{2}$；两路相加 $Y_1+Y_2$ 抵消上边带保留**下边带 LSB**，相减保留上边带 USB。",
        "key": "移相法 SSB：相加得下边带 LSB，相减得上边带 USB"
    })
    add({
        "id": "ss-c8-4", "ch": 6, "chCode": "第8章", "paper": "CONCEPT", "paperLabel": "第8章考点精练",
        "origType": "单选题", "t": "单选题", "n": 5, "w": 3,
        "q": "在数字脉冲幅度调制（PAM）系统中，工程上常采用具有（　）特性的成形滤波器，其根本目的是消除（　）。",
        "o": [
            "升余弦滚降；码间干扰（ISI）",
            "理想高通；直流偏移",
            "全通相移；量化噪声",
            "矩形脉冲；带宽过窄"
        ],
        "a": ["A"],
        "ans": "答案：A。\n解析：第8章课件 P42–46：升余弦滚降滤波器频谱关于 $\\frac{\\pi}{T_1}$ 奇对称，其冲激响应在所有其他采样判决时刻均过零，可有效消除由信道带限引起的码间干扰（ISI）。",
        "key": "升余弦滚降成形滤波器 → 采样时刻过零 → 消除码间干扰 ISI"
    })
    add({
        "id": "ss-c8-5", "ch": 6, "chCode": "第8章", "paper": "CONCEPT", "paperLabel": "第8章考点精练",
        "origType": "判断题", "t": "判断题", "n": 6, "w": 2,
        "q": "在脉冲串载波调制（如 TDM 时分复用）中，只要满足采样率 $\\frac{2\\pi}{T}\\ge 2\\omega_M$，能否用理想低通滤波器无失真解调出基带信号 $x(t)$ 与载波脉冲宽度 $\\Delta$ 无关。",
        "a": ["对"],
        "ans": "答案：对。\n解析：第8章课件 P34：脉冲宽度 $\\Delta$ 仅影响各延拓分量的幅度因子 $a_k=\\frac{\\Delta}{T}\\operatorname{sinc}(\\frac{\\Delta}{T}k)$，不影响是否发生频谱重叠，这正是可以在一个周期内缩小脉宽分配多路时隙实现 TDM 的理论依据。",
        "key": "脉冲串调制能否解调与脉宽 $\\Delta$ 无关 → 支持 TDM 多时隙复用"
    })
    add({
        "id": "ss-c8-6", "ch": 6, "chCode": "第8章", "paper": "CONCEPT", "paperLabel": "第8章考点精练",
        "origType": "填空题", "t": "填空题", "n": 7, "w": 3,
        "q": "若电话话音信号带限于 $3\\text{kHz}$，以 $8\\text{kHz}$ 速率采样并采用 $8$ 位二进制码量化编码（PCM），则一路 PCM 话音的数据传输速率为（　）$\\text{kbit/s}$；半波整流 RC 包络检波电路的时间常数 $RC$ 应满足 $\\frac{1}{f_c}\\le RC\\le$（　）。",
        "a": ["64", "1/fM"],
        "aliases": {
            "64": ["64", "64kbit/s", "64kbps"],
            "1/fM": ["1/fM", "1/f_M", "1/fm", "\\frac{1}{f_M}"]
        },
        "ans": "答案：64；$\\frac{1}{f_M}$。\n解析：第8章课件 P18 & P48：$8\\text{kHz}\\times 8\\text{bit}=64\\text{kbit/s}$；包络检波充放电需跟上基带最高频 $f_M$ 又滤除高频载波 $f_c$，故 $\\frac{1}{f_c}\\le RC\\le\\frac{1}{f_M}$。",
        "key": "PCM 话音 $64\\text{kbit/s}$；包络检波 $\\frac{1}{f_c}\\le RC\\le\\frac{1}{f_M}$"
    })

    # ==================== CH 9 (ch=7): 拉普拉斯变换 ====================
    # Homework P520: 9.11, 9.13, 9.14, 9.20, 9.27
    add({
        "id": "ss-hw8-1", "ch": 7, "chCode": "第9章", "paper": "HW8", "paperLabel": "第9章课后作业 (P520)",
        "origType": "课后作业 9.11", "t": "计算与分析题", "n": 1, "w": 8, "ex": True,
        "q": "【作业 9.11】已知某信号的拉普拉斯变换为 $X(s)=\\frac{s^2-s+1}{s^2+s+1}$，收敛域 $\\operatorname{Re}\\{s\\}>-\\frac{1}{2}$。试画出零极点图，并用**零极点几何求值法**求该信号傅里叶变换的模 $|X(j\\omega)|$。",
        "ans": "答：对所有 $\\omega$，恒有 $|X(j\\omega)|=1$（二阶全通特性）。\n推导：\n1. 求零极点：\n   - 零点：$s^2-s+1=0 \\Rightarrow z_{1,2}=\\frac{1}{2}\\pm j\\frac{\\sqrt{3}}{2}$；\n   - 极点：$s^2+s+1=0 \\Rightarrow p_{1,2}=-\\frac{1}{2}\\pm j\\frac{\\sqrt{3}}{2}$。\n2. 因 ROC 为 $\\operatorname{Re}\\{s\\}>-\\frac{1}{2}$ 包含 $j\\omega$ 轴，故傅里叶变换存在且 $X(j\\omega)=X(s)|_{s=j\\omega}$。\n3. 几何求值：在 $s$ 平面上，零点 $z_1, z_2$ 与极点 $p_1, p_2$ 恰好关于虚轴（$j\\omega$ 轴）完全镜像对称！因此对虚轴上任意一点 $s=j\\omega$，零点矢量长度与对应极点矢量长度相等：\n$$|j\\omega - z_1|=|j\\omega - p_1|, \\qquad |j\\omega - z_2|=|j\\omega - p_2|$$\n   从而 $|X(j\\omega)|=\\frac{|j\\omega-z_1|\\cdot|j\\omega-z_2|}{|j\\omega-p_1|\\cdot|j\\omega-p_2|}\\equiv 1$。",
        "key": "零极点关于 $j\\omega$ 轴镜像对称 $\\Rightarrow$ 矢量长两两相等 $\\Rightarrow |X(j\\omega)|\\equiv 1$"
    })
    add({
        "id": "ss-hw8-2", "ch": 7, "chCode": "第9章", "paper": "HW8", "paperLabel": "第9章课后作业 (P520)",
        "origType": "课后作业 9.13", "t": "计算与分析题", "n": 2, "w": 8, "ex": True,
        "q": "【作业 9.13】设 $g(t)=x(t)+\\alpha x(-t)$，其中 $x(t)=\\beta e^{-t}u(t)$。已知 $g(t)$ 的拉普拉斯变换为 $G(s)=\\frac{s}{s^2-1}$，收敛域 $-1<\\operatorname{Re}\\{s\\}<1$，求常数 $\\alpha$ 和 $\\beta$ 的值。",
        "ans": "答：$\\alpha=-1,\\;\\beta=\\frac{1}{2}$。\n推导：\n1. $x(t)=\\beta e^{-t}u(t)\\longleftrightarrow X(s)=\\frac{\\beta}{s+1}$，ROC：$\\operatorname{Re}\\{s\\}>-1$。\n2. 由时间反转性质 $x(-t)\\longleftrightarrow X(-s)=\\frac{\\beta}{-s+1}=-\\frac{\\beta}{s-1}$，ROC：$\\operatorname{Re}\\{s\\}<1$。\n3. 由线性性质，在公共 ROC $-1<\\operatorname{Re}\\{s\\}<1$ 内：\n$$G(s)=\\frac{\\beta}{s+1}-\\frac{\\alpha\\beta}{s-1}=\\frac{\\beta(1-\\alpha)s-\\beta(1+\\alpha)}{s^2-1}$$\n4. 与已知 $G(s)=\\frac{s}{s^2-1}$ 比较分子系数：\n$$\\begin{cases}-\\beta(1+\\alpha)=0\\\\\\beta(1-\\alpha)=1\\end{cases} \\implies \\alpha=-1,\\quad \\beta=\\frac{1}{2}$$",
        "key": "反转性质 $x(-t)\\leftrightarrow X(-s)$，通分后对比分子系数得 $\\alpha=-1,\\;\\beta=\\frac{1}{2}$"
    })
    add({
        "id": "ss-hw8-3", "ch": 7, "chCode": "第9章", "paper": "HW8", "paperLabel": "第9章课后作业 (P520)",
        "origType": "课后作业 9.14", "t": "计算与分析题", "n": 3, "w": 8,
        "q": "【作业 9.14】已知 $x(t)=e^{-3t}u(t)$，利用拉普拉斯变换的时移、时域微分与 $s$ 域微分性质，求信号 $y(t)=t\\frac{\\mathrm{d}}{\\mathrm{d}t}x(t-1)$ 的拉普拉斯变换 $Y(s)$ 及其收敛域 ROC。",
        "ans": "答：$Y(s)=\\frac{s^2+3s-3}{(s+3)^2}e^{-s}$，ROC：$\\operatorname{Re}\\{s\\}>-3$。\n推导：\n1. $X(s)=\\frac{1}{s+3}$，ROC：$\\operatorname{Re}\\{s\\}>-3$。\n2. 时移：$x(t-1)\\leftrightarrow \\frac{e^{-s}}{s+3}$，ROC 不变（$\\operatorname{Re}\\{s\\}>-3$）。\n3. 时域微分：$\\frac{\\mathrm{d}}{\\mathrm{d}t}x(t-1)\\leftrightarrow \\frac{se^{-s}}{s+3}$，ROC 至少包含 $\\operatorname{Re}\\{s\\}>-3$（无零极点抵消，仍为 $\\operatorname{Re}\\{s\\}>-3$）。\n4. $s$ 域微分（$tf(t)\\leftrightarrow -\\frac{\\mathrm{d}F(s)}{\\mathrm{d}s}$，ROC 不变）：\n$$Y(s)=-\\frac{\\mathrm{d}}{\\mathrm{d}s}\\left(\\frac{se^{-s}}{s+3}\\right)=-e^{-s}\\frac{(1-s)(s+3)-s}{(s+3)^2}=\\frac{s^2+3s-3}{(s+3)^2}e^{-s},\\quad \\operatorname{Re}\\{s\\}>-3$$",
        "key": "逐层套时移、时域微分、$s$ 域微分（$-\\frac{\\mathrm{d}}{\\mathrm{d}s}$），ROC 保持 $\\operatorname{Re}\\{s\\}>-3$"
    })
    add({
        "id": "ss-hw8-4", "ch": 7, "chCode": "第9章", "paper": "HW8", "paperLabel": "第9章课后作业 (P520)",
        "origType": "课后作业 9.20", "t": "计算与分析题", "n": 4, "w": 10, "ex": True,
        "q": "【作业 9.20】某连续时间 LTI 系统的系统函数为 $H(s)=\\frac{s-1}{(s+1)(s-2)}$。\n(1) 列出该系统所有可能的收敛域（ROC），并分别求出对应的单位冲激响应 $h(t)$；\n(2) 指出哪一种 ROC 对应**因果系统**、哪一种对应**稳定系统**？该系统能否同时既因果又稳定？为什么？",
        "ans": "解析：\n1. 先部分分式展开：$H(s)=\\frac{s-1}{(s+1)(s-2)}=\\frac{2/3}{s+1}+\\frac{1/3}{s-2}$，极点为 $s=-1$ 和 $s=2$。\n2. 三种可能 ROC 及对应冲激响应：\n   - **情形① $\\operatorname{Re}\\{s\\}>2$（右边）**：$h(t)=\\left(\\frac{2}{3}e^{-t}+\\frac{1}{3}e^{2t}\\right)u(t)$ → **因果但不稳定**（ROC 不含 $j\\omega$ 轴）；\n   - **情形② $-1<\\operatorname{Re}\\{s\\}<2$（双边）**：$h(t)=\\frac{2}{3}e^{-t}u(t)-\\frac{1}{3}e^{2t}u(-t)$ → **稳定但非因果**（ROC 包含 $j\\omega$ 轴）；\n   - **情形③ $\\operatorname{Re}\\{s\\}<-1$（左边）**：$h(t)=\\left(-\\frac{2}{3}e^{-t}-\\frac{1}{3}e^{2t}\\right)u(-t)$ → **非因果且不稳定**。\n3. **不能同时既因果又稳定**，因为极点 $s=2$ 位于右半 $s$ 平面，无法使 ROC 同时既在最右极点右侧又包含虚轴。",
        "key": "有理 $H(s)$ 因果且稳定 $\\iff$ 全部极点在左半开平面 $\\operatorname{Re}\\{p_i\\}<0$"
    })
    add({
        "id": "ss-hw8-5", "ch": 7, "chCode": "第9章", "paper": "HW8", "paperLabel": "第9章课后作业 (P520)",
        "origType": "课后作业 9.27", "t": "计算与分析题", "n": 5, "w": 12, "ex": True,
        "q": "【作业 9.27（对照第9章课件 P84–85）】某增量线性系统由微分方程 $\\frac{\\mathrm{d}^2y(t)}{\\mathrm{d}t^2}+3\\frac{\\mathrm{d}y(t)}{\\mathrm{d}t}+2y(t)=x(t)$ 描述，输入 $x(t)=2u(t)$，初始条件 $y(0^-)=3,\\;y'(0^-)=-5$。试用**单边拉普拉斯变换**分别求出零输入响应 $y_{zi}(t)$、零状态响应 $y_{zs}(t)$ 及全响应 $y(t)$（$t\\ge 0$）。",
        "ans": "解析：\n1. 两边取单边拉普拉斯变换（$\\mathcal{X}(s)=\\frac{2}{s}$）：\n$$[s^2\\mathcal{Y}(s)-sy(0^-)-y'(0^-)]+3[s\\mathcal{Y}(s)-y(0^-)]+2\\mathcal{Y}(s)=\\frac{2}{s}$$\n2. 代入 $y(0^-)=3,\\;y'(0^-)=-5$ 并分离零输入与零状态项：\n$$\\mathcal{Y}(s)=\\underbrace{\\frac{3s+4}{s^2+3s+2}}_{\\mathcal{Y}_{zi}(s)}+\\underbrace{\\frac{2}{s(s^2+3s+2)}}_{\\mathcal{Y}_{zs}(s)}$$\n3. 分别部分分式展开：\n   - 零输入：$\\mathcal{Y}_{zi}(s)=\\frac{3s+4}{(s+1)(s+2)}=\\frac{1}{s+1}+\\frac{2}{s+2}\\implies y_{zi}(t)=(e^{-t}+2e^{-2t})u(t)$；\n   - 零状态：$\\mathcal{Y}_{zs}(s)=\\frac{2}{s(s+1)(s+2)}=\\frac{1}{s}-\\frac{2}{s+1}+\\frac{1}{s+2}\\implies y_{zs}(t)=(1-2e^{-t}+e^{-2t})u(t)$。\n4. 合并全响应：\n$$\\mathcal{Y}(s)=\\frac{1}{s}-\\frac{1}{s+1}+\\frac{3}{s+2} \\implies y(t)=\\left(1-e^{-t}+3e^{-2t}\\right)u(t)$$\n（验算：$y(0^+)=3$，$y'(0^+)=1-6=-5$，完全吻合初始条件！）",
        "key": "单边拉氏微分 $s^2\\mathcal{Y}-sy(0^-)-y'(0^-)$，天然拆分零输入 + 零状态响应"
    })
    # Ch9 slide examples + concept drills
    add({
        "id": "ss-c9-1", "ch": 7, "chCode": "第9章", "paper": "SLIDE-EX", "paperLabel": "第9章课件原例",
        "origType": "课件例 9.26", "t": "计算与分析题", "n": 6, "w": 10,
        "q": "【第9章课件例 9.26】关于某连续时间 LTI 系统已知四个条件：① 系统是因果的；② 系统函数 $H(s)$ 是有理函数且仅有两个极点 $s=-2$ 和 $s=4$；③ 若输入 $x(t)=1$，则输出 $y(t)=0$；④ 单位冲激响应在 $t=0^+$ 处的值 $h(0^+)=4$。确定该系统的系统函数 $H(s)$ 及其 ROC。",
        "ans": "解析：\n1. 由条件②，$H(s)$ 分母为 $(s+2)(s-4)$。\n2. 由条件③，输入直流 $x(t)=e^{0\\cdot t}=1$ 时输出为 $H(0)\\cdot 1=0\\implies H(0)=0$，说明分子必含零点因子 $s$。\n3. 由条件④，初值定理 $\\lim_{s\\to\\infty}sH(s)=h(0^+)=4$（有限非零），说明分子阶次必须比分母低 1 次（即 1 次多项式），设 $H(s)=\\frac{Ks}{(s+2)(s-4)}$。\n4. 代入初值定理：$\\lim_{s\\to\\infty}\\frac{Ks^2}{(s+2)(s-4)}=K=4$。\n5. 由条件①（因果且有理），ROC 在最右极点右侧：$\\operatorname{Re}\\{s\\}>4$。\n综上：$H(s)=\\frac{4s}{(s+2)(s-4)},\\quad \\operatorname{Re}\\{s\\}>4$。",
        "key": "直流零响应→零点 $s=0$；$h(0^+)=4$→套初值定理定阶次与增益 $K=4$"
    })
    add({
        "id": "ss-c9-2", "ch": 7, "chCode": "第9章", "paper": "CONCEPT", "paperLabel": "第9章考点精练",
        "origType": "单选题", "t": "单选题", "n": 7, "w": 3,
        "q": "关于双边指数信号 $x(t)=e^{-b|t|}$ 的拉普拉斯变换及收敛域，下列结论正确的是（　）。",
        "o": [
            "对任意实数 $b$ 都存在拉普拉斯变换",
            "仅当 $b>0$ 时存在，ROC 为 $-b<\\operatorname{Re}\\{s\\}<b$",
            "仅当 $b<0$ 时存在，ROC 为 $b<\\operatorname{Re}\\{s\\}<-b$",
            "ROC 为整个 $s$ 平面"
        ],
        "a": ["B"],
        "ans": "答案：B。\n解析：第9章课件例 9.7：$e^{-bt}u(t)$ 的 ROC 为 $\\operatorname{Re}\\{s\\}>-b$，$e^{bt}u(-t)$ 的 ROC 为 $\\operatorname{Re}\\{s\\}<b$。仅当 $b>0$ 时两区域有交集 $-b<\\operatorname{Re}\\{s\\}<b$；当 $b\\le 0$ 时无公共 ROC，拉氏变换不存在。",
        "key": "$e^{-b|t|}$ 仅当 $b>0$ 时存在拉氏变换，ROC：$-b<\\operatorname{Re}\\{s\\}<b$"
    })
    add({
        "id": "ss-c9-3", "ch": 7, "chCode": "第9章", "paper": "CONCEPT", "paperLabel": "第9章考点精练",
        "origType": "单选题", "t": "单选题", "n": 8, "w": 3,
        "q": "一有限持续期信号 $x(t)=\\begin{cases}e^{-at},&0<t<T\\\\0,&\\text{其他}\\end{cases}$ 的拉普拉斯变换为 $X(s)=\\frac{1-e^{-(s+a)T}}{s+a}$，其收敛域（ROC）为（　）。",
        "o": [
            "$\\operatorname{Re}\\{s\\}>-a$",
            "$\\operatorname{Re}\\{s\\}<-a$",
            "整个 $s$ 平面（因 $s=-a$ 处零极点抵消）",
            "空集"
        ],
        "a": ["C"],
        "ans": "答案：C。\n解析：第9章课件例 9.6：时限绝对可积信号的 ROC 必为整个 $s$ 平面；看似有极点 $s=-a$，但分子 $1-e^{-(s+a)T}$ 在 $s=-a$ 处恰好有一阶零点，零极点抵消致使整个 $s$ 平面无极点。",
        "key": "时限信号 ROC 为全 $s$ 平面，表面极点会被分子零点抵消"
    })
    add({
        "id": "ss-c9-4", "ch": 7, "chCode": "第9章", "paper": "CONCEPT", "paperLabel": "第9章考点精练",
        "origType": "单选题", "t": "单选题", "n": 9, "w": 3,
        "q": "某连续时间 LTI 系统的系统函数为 $H(s)=\\frac{e^s}{s+1}$，收敛域 $\\operatorname{Re}\\{s\\}>-1$。关于该系统的因果性与稳定性，判断正确的是（　）。",
        "o": [
            "因果且稳定",
            "非因果但稳定",
            "因果但不稳定",
            "非因果且不稳定"
        ],
        "a": ["B"],
        "ans": "答案：B。\n解析：第9章课件 P71 例 2（经典反例！）：ROC 包含 $j\\omega$ 轴故**稳定**；但因 $H(s)$ 含 $e^s$ 是**非有理函数**，反变换得 $h(t)=e^{-(t+1)}u(t+1)$，在 $-1<t<0$ 非零，故**非因果**！说明“ROC 在最右极点右侧 $\\Rightarrow$ 因果”仅对有理 $H(s)$ 成立。",
        "key": "非有理函数反例：$\\frac{e^s}{s+1}$ 稳定但非因果"
    })
    add({
        "id": "ss-c9-5", "ch": 7, "chCode": "第9章", "paper": "CONCEPT", "paperLabel": "第9章考点精练",
        "origType": "单选题", "t": "单选题", "n": 10, "w": 3,
        "q": "两个子系统 $H_1(s)$（前向通路）与 $G(s)$（负反馈通路）构成负反馈互联系统，其闭环系统函数 $H(s)=\\frac{Y(s)}{X(s)}$ 为（　）。",
        "o": [
            "$H_1(s)+G(s)$",
            "$H_1(s)G(s)$",
            "$\\frac{H_1(s)}{1-G(s)H_1(s)}$",
            "$\\frac{H_1(s)}{1+G(s)H_1(s)}$"
        ],
        "a": ["D"],
        "ans": "答案：D。\n解析：第9章课件 P77：$Y(s)=[X(s)-G(s)Y(s)]H_1(s)\\implies H(s)=\\frac{H_1(s)}{1+G(s)H_1(s)}$。",
        "key": "负反馈闭环系统函数 $H(s)=\\frac{H_1(s)}{1+G(s)H_1(s)}$"
    })
    add({
        "id": "ss-c9-6", "ch": 7, "chCode": "第9章", "paper": "CONCEPT", "paperLabel": "第9章考点精练",
        "origType": "判断题", "t": "判断题", "n": 11, "w": 2,
        "q": "实信号的拉普拉斯变换若有复数零点或复数极点，则它们必定成共轭对出现。",
        "a": ["对"],
        "ans": "答案：对。\n解析：第9章课件 P52：实信号满足 $X(s)=X^*(s^*)$，故若 $s_0$ 是零点（或极点），则 $s_0^*$ 也必为零点（或极点）。",
        "key": "实信号复零/极点必共轭成对"
    })
    add({
        "id": "ss-c9-7", "ch": 7, "chCode": "第9章", "paper": "CONCEPT", "paperLabel": "第9章考点精练",
        "origType": "判断题", "t": "判断题", "n": 12, "w": 2,
        "q": "只要因果信号 $x(t)$ 在 $t=0$ 处不含冲激，无论 $X(s)$ 的极点分布在 $s$ 平面何处，都可直接套用终值定理 $\\lim_{t\\to\\infty}x(t)=\\lim_{s\\to 0}sX(s)$ 求终值。",
        "a": ["错"],
        "ans": "答案：错。\n解析：第9章课件 P59：终值定理要求 $X(s)$ 除了在原点 $s=0$ 处可以有单阶极点外，**其余全部极点必须严格位于 $s$ 平面左半边**（否则例如 $\\cos(\\omega_0 t)u(t)$ 有虚轴极点 $\\pm j\\omega_0$，极限不存在，盲套定理会算出错误结果 $0$）。",
        "key": "终值定理必先核查极点（仅允许 $s=0$ 单极点 + 其余全在左半平面）"
    })
    add({
        "id": "ss-c9-8", "ch": 7, "chCode": "第9章", "paper": "CONCEPT", "paperLabel": "第9章考点精练",
        "origType": "填空题", "t": "填空题", "n": 13, "w": 3,
        "q": "已知因果信号 $x(t)$ 的拉氏变换 $X(s)=\\frac{2s+6}{s(s+3)}$（$\\operatorname{Re}\\{s\\}>0$），由初值定理得 $x(0^+)=$（　），由终值定理得 $\\lim_{t\\to\\infty}x(t)=$（　）。",
        "a": ["2", "2"],
        "aliases": {"2": ["2", "2.0"]},
        "ans": "答案：2；2。\n解析：真分式且极点为 $s=0$（单阶）和 $s=-3$（左半平面），满足初/终值定理条件：$x(0^+)=\\lim_{s\\to\\infty}\\frac{2s+6}{s+3}=2$；$x(\\infty)=\\lim_{s\\to 0}\\frac{2s+6}{s+3}=2$（实则 $X(s)=\\frac{2}{s}\\leftrightarrow 2u(t)$！）。",
        "key": "$x(0^+)=\\lim_{s\\to\\infty}sX(s)$，$x(\\infty)=\\lim_{s\\to 0}sX(s)$"
    })
    add({
        "id": "ss-c9-9", "ch": 7, "chCode": "第9章", "paper": "CONCEPT", "paperLabel": "第9章考点精练",
        "origType": "填空题", "t": "填空题", "n": 14, "w": 3,
        "q": "已知单边拉普拉斯变换 $\\mathcal{X}(s)=\\frac{s^2-3}{s+2}$（$\\operatorname{Re}\\{s\\}>-2$），先做多项式长除化为 $\\mathcal{X}(s)=s-2+$（　），其反变换在 $t=0$ 处包含冲激项 $-2\\delta(t)$ 与冲激偶 $u_1(t)$。",
        "a": ["1/(s+2)"],
        "aliases": {"1/(s+2)": ["1/(s+2)", "\\frac{1}{s+2}"]},
        "ans": "答案：$\\frac{1}{s+2}$。\n解析：第9章课件 P81 例 2：假分式必须先做长除法：$s^2-3=(s+2)(s-2)+1\\Rightarrow \\mathcal{X}(s)=s-2+\\frac{1}{s+2}\\leftrightarrow u_1(t)-2\\delta(t)+e^{-2t}u(t)$。",
        "key": "有理假分式反变换必须先长除出多项式项（对应 $\\delta(t)$ 及其导数）"
    })

    return qs


def build_cards():
    raw = [
        # Ch1
        ("第1章 · 信号与系统基础", "能量信号 vs 功率信号的定义与判定？", "能量信号：$0<E_\\infty<\\infty,\\;P_\\infty=0$（如时限脉冲、衰减指数）。\n功率信号：$E_\\infty=\\infty,\\;0<P_\\infty<\\infty$（如常数、周期信号、$u(t)$）。"),
        ("第1章 · 信号与系统基础", "自变量复合变换 $x(t)\\to x(at-b)$ 的防错口诀？", "推荐**先时移、后尺度/反转**（$x(t)\\to x(t-b)\\to x(at-b)$）；若先尺度后时移，必先提公因子 $x(a(t-b/a))$。"),
        ("第1章 · 信号与系统基础", "连续复指数 $e^{j\\omega_0 t}$ 与离散复指数 $e^{j\\omega_0 n}$ 周期性的本质区别？", "连续：对任意 $\\omega_0\\ne 0$ 恒周期，$T_0=2\\pi/|\\omega_0|$。\n离散：**仅当 $\\frac{\\omega_0}{2\\pi}=\\frac{m}{N}$ 为有理数**时才周期，基波周期 $N$ 为既约分母；频差 $2k\\pi$ 信号相同。"),
        ("第1章 · 信号与系统基础", "离散信号最高频与最低频分别在哪里？", "有效频率范围仅 $2\\pi$：$\\omega=0, 2k\\pi$ 为最低频（直流）；$\\omega=\\pi, (2k+1)\\pi$ 为最高频（$(-1)^n$ 逐点反号）。"),
        ("第1章 · 信号与系统基础", "单位冲激的筛选性质与尺度变换？", "筛选：$x(t)\\delta(t-t_0)=x(t_0)\\delta(t-t_0)$，$\\int x(t)\\delta(t-t_0)\\mathrm{d}t=x(t_0)$。\n尺度：$\\delta(at)=\\frac{1}{|a|}\\delta(t)$，$\\delta(-t)=\\delta(t)$。"),
        ("第1章 · 信号与系统基础", "系统六大基本性质速检清单？", "①无记忆(仅当前时刻)；②可逆(一对一)；③因果(无未来项)；④稳定(有界入→有界出)；⑤时不变(移入=移出，无显式 $t,n$ 系数)；⑥线性(可加+复齐次，必零入→零出)。"),
        # Ch2
        ("第2章 · LTI 系统与卷积", "离散卷积和与连续卷积积分公式及图解四步？", "$y[n]=\\sum_{k=-\\infty}^{\\infty}x[k]h[n-k]$，$y(t)=\\int_{-\\infty}^{\\infty}x(\\tau)h(t-\\tau)\\mathrm{d}\\tau$。\n图解四步：**反转 → 平移 → 相乘 → 求和/积分**。"),
        ("第2章 · LTI 系统与卷积", "卷积时移、微积分与冲激卷积速算公式？", "$x(t-t_1)*h(t-t_2)=y(t-t_1-t_2)$；\n$y'(t)=x'(t)*h(t)=x(t)*h'(t)$；\n$x(t)*\\delta(t-t_0)=x(t-t_0)$；$x(t)*\\delta'(t)=x'(t)$；$x(t)*u(t)=\\int_{-\\infty}^t x(\\tau)\\mathrm{d}\\tau$。"),
        ("第2章 · LTI 系统与卷积", "由 $h(t)/h[n]$ 直接判定 LTI 系统四大性质？", "• 无记忆：$h(t)=k\\delta(t)$；\n• 可逆：$\\exists g$ 使 $h*g=\\delta$；\n• 因果：$h(t)=0\\;(t<0)$；\n• 稳定：$\\int_{-\\infty}^{\\infty}|h(t)|\\mathrm{d}t<\\infty$（或 $\\sum|h[n]|<\\infty$）。"),
        ("第2章 · LTI 系统与卷积", "LTI 级联次序可交换的两大前提条件？", "① 两个子系统都必须是 **LTI 系统**；\n② 所涉及的全部**卷积运算必须收敛**。缺一不可！"),
        ("第2章 · LTI 系统与卷积", "单位阶跃响应 $s(t)/s[n]$ 与 $h(t)/h[n]$ 的互化？", "连续：$s(t)=\\int_{-\\infty}^t h(\\tau)\\mathrm{d}\\tau$，$h(t)=\\frac{\\mathrm{d}s(t)}{\\mathrm{d}t}$。\n离散：$s[n]=\\sum_{k=-\\infty}^n h[k]$，$h[n]=s[n]-s[n-1]$。"),
        ("第2章 · LTI 系统与卷积", "FIR 与 IIR 系统的核心区别？以及框图为何用积分器？", "FIR：非递归差分方程（无 $y[n-k]$ 反馈），$h[n]$ 有限长，**恒稳定**；IIR：递归方程，$h[n]$ 无限长。\n连续框图用积分器代替微分器，因为微分器实现难且对高频噪声极敏感。"),
        # Ch3
        ("第3章 · 傅里叶级数", "复指数特征函数定理（连续与离散）？", "$e^{st} \\to H(s)e^{st}$，$H(s)=\\int_{-\\infty}^{\\infty}h(t)e^{-st}\\mathrm{d}t$；\n$z^n \\to H(z)z^n$，$H(z)=\\sum_{n=-\\infty}^{\\infty}h[n]z^{-n}$。\n令 $s=j\\omega,\\;z=e^{j\\omega}$ 得频率响应 $H(j\\omega), H(e^{j\\omega})$。"),
        ("第3章 · 傅里叶级数", "CTFS 综合公式与分析公式？", "$x(t)=\\sum_{k=-\\infty}^{\\infty}a_k e^{jk\\omega_0 t}$，$a_k=\\frac{1}{T}\\int_T x(t)e^{-jk\\omega_0 t}\\mathrm{d}t$（$\\omega_0=\\frac{2\\pi}{T}$，$a_0$ 为一周期平均值）。"),
        ("第3章 · 傅里叶级数", "周期矩形脉冲（脉宽 $2T_1$，周期 $T_0$）的频谱公式与参数影响？", "$a_k=\\frac{2T_1}{T_0}\\operatorname{Sa}(k\\omega_0 T_1)$，第一过零点 $\\omega=\\frac{\\pi}{T_1}$。\n• $T_1$ 不变 $T_0\\uparrow$：谱线变密、变矮、包络零点不变；\n• $T_0$ 不变 $T_1\\downarrow$：间隔不变、零点外移主瓣展宽（时缩频展）。"),
        ("第3章 · 傅里叶级数", "Dirichlet 充分条件与 Gibbs 现象要点？", "Dirichlet：①周期内绝对可积；②有限个极值点；③有限个第一类间断点。\nGibbs 现象：有限项截断在间断点附近必有约 $9\\%$ 超量振荡，增大项数 $N$ 超量高度**不减**，仅向间断点压缩。"),
        ("第3章 · 傅里叶级数", "实信号、实偶信号、实奇信号的傅里叶级数系数对称性？", "实信号：$a_k=a_{-k}^*$（模/实部偶，相位/虚部奇）；\n实偶信号：$a_k$ **实且偶**；\n实奇信号：$a_k$ **纯虚且奇**。"),
        ("第3章 · 傅里叶级数", "DTFS（DFS）公式及其与 CTFS 的核心差异？", "$x[n]=\\sum_{k=\\langle N\\rangle}a_k e^{jk\\frac{2\\pi}{N}n}$，$a_k=\\frac{1}{N}\\sum_{n=\\langle N\\rangle}x[n]e^{-jk\\frac{2\\pi}{N}n}$。\n差异：仅 $N$ 项有限和，$a_{k+N}=a_k$ 具**周期性**，**无收敛问题与 Gibbs 现象**。"),
        ("第3章 · 傅里叶级数", "一阶 RC 滤波器与一阶递归离散滤波器的频率响应？", "RC 低通 $H(j\\omega)=\\frac{1}{1+j\\omega RC}$，RC 高通 $G(j\\omega)=\\frac{j\\omega RC}{1+j\\omega RC}$；\n一阶递归 $H(e^{j\\omega})=\\frac{1}{1-\\alpha e^{-j\\omega}}$（$|\\alpha|<1$ 稳定，$\\alpha>0$ 低通，$\\alpha<0$ 高通）。"),
        # Ch4
        ("第4章 · 连续时间傅里叶变换", "CTFT 分析/综合公式及与 CTFS 的关系？", "$X(j\\omega)=\\int_{-\\infty}^{\\infty}x(t)e^{-j\\omega t}\\mathrm{d}t$，$x(t)=\\frac{1}{2\\pi}\\int_{-\\infty}^{\\infty}X(j\\omega)e^{j\\omega t}\\mathrm{d}\\omega$。\n周期信号系数是对应非周期频谱的抽样：$a_k=\\frac{1}{T}X(jk\\omega_0)$。"),
        ("第4章 · 连续时间傅里叶变换", "五大必背非周期 CTFT 变换对？", "• $\\delta(t)\\leftrightarrow 1$；$1\\leftrightarrow 2\\pi\\delta(\\omega)$；\n• $u(t)\\leftrightarrow\\frac{1}{j\\omega}+\\pi\\delta(\\omega)$；\n• $e^{-at}u(t)\\leftrightarrow\\frac{1}{a+j\\omega}$；$e^{-a|t|}\\leftrightarrow\\frac{2a}{a^2+\\omega^2}$；\n• 矩形脉冲 $|t|<T_1\\leftrightarrow 2T_1\\operatorname{Sa}(\\omega T_1)$。"),
        ("第4章 · 连续时间傅里叶变换", "周期信号与周期冲激串的 CTFT？", "$x(t)=\\sum a_k e^{jk\\omega_0 t}\\leftrightarrow 2\\pi\\sum a_k\\delta(\\omega-k\\omega_0)$；\n$\\cos\\omega_0 t\\leftrightarrow\\pi[\\delta(\\omega-\\omega_0)+\\delta(\\omega+\\omega_0)]$；\n$\\sum\\delta(t-nT)\\leftrightarrow\\frac{2\\pi}{T}\\sum\\delta(\\omega-k\\frac{2\\pi}{T})$。"),
        ("第4章 · 连续时间傅里叶变换", "CTFT 尺度变换、复合线性与对偶性？", "尺度：$x(at)\\leftrightarrow\\frac{1}{|a|}X(j\\frac{\\omega}{a})$；\n复合：$x(at-b)\\leftrightarrow\\frac{1}{|a|}X(j\\frac{\\omega}{a})e^{-j\\frac{b}{a}\\omega}$；\n对偶：$X(jt)\\leftrightarrow 2\\pi x(-\\omega)$。"),
        ("第4章 · 连续时间傅里叶变换", "CTFT 微积分、卷积、相乘与 Parseval 定理？", "• 时域微分 $\\leftrightarrow j\\omega X$；频域微分 $tx(t)\\leftrightarrow j\\frac{\\mathrm{d}X}{\\mathrm{d}\\omega}$；\n• 时域积分 $\\leftrightarrow\\frac{1}{j\\omega}X+\\pi X(j0)\\delta(\\omega)$；\n• $x_1*x_2\\leftrightarrow X_1X_2$；$x_1x_2\\leftrightarrow\\frac{1}{2\\pi}X_1*X_2$；\n• $\\int|x(t)|^2\\mathrm{d}t=\\frac{1}{2\\pi}\\int|X(j\\omega)|^2\\mathrm{d}\\omega$。"),
        ("第4章 · 连续时间傅里叶变换", "如何由 LCCDE 直接求 $H(j\\omega)$ 与 $h(t)$？", "对 $\\sum a_k y^{(k)}=\\sum b_k x^{(k)}$ 取 FT 得 $H(j\\omega)=\\frac{\\sum b_k(j\\omega)^k}{\\sum a_k(j\\omega)^k}$，做部分分式展开再查常用变换对反变换即得 $h(t)$（限稳定系统）。"),
        # Ch6
        ("第6章 · 时域与频域特性", "信号无失真传输条件与群时延定义？", "无失真：$y(t)=kx(t-t_0)\\iff H(j\\omega)=ke^{-j\\omega t_0}$（常数幅频 + 线性相位）。\n群时延：$\\tau(\\omega)=-\\frac{\\mathrm{d}}{\\mathrm{d}\\omega}\\{\\angle H(j\\omega)\\}$。"),
        ("第6章 · 时域与频域特性", "一阶系统 $H(j\\omega)=\\frac{1}{1+j\\omega\\tau}$ 的 Bode 图关键参数？", "折转频率 $\\omega=\\frac{1}{\\tau}$ 处精确幅值 **$-3\\text{dB}$**、相位 **$-\\frac{\\pi}{4}$**；高频幅频斜率 **$-20\\text{dB/dec}$**；相频折线在 $0.1/\\tau\\sim 10/\\tau$ 间由 $0$ 线性降到 $-\\frac{\\pi}{2}$。"),
        ("第6章 · 时域与频域特性", "理想低通滤波器的时域特性与非理想滤波器三类逼近对比？", "理想 LPF：$h(t)=\\frac{\\omega_c}{\\pi}\\operatorname{Sa}(\\omega_c t)$ 非因果不可实现，阶跃响应上升时间 $\\propto\\frac{\\pi}{\\omega_c}$ 且有振铃。\n同阶逼近：Butterworth → Chebyshev → Ellipse，幅频过渡带越窄，但阶跃超量与振荡越剧烈。"),
        # Ch7
        ("第7章 · 采样", "理想冲激串采样的频域表达式与采样定理三条件？", "$X_p(j\\omega)=\\frac{1}{T}\\sum_{k=-\\infty}^{\\infty}X(j(\\omega-k\\omega_s))$。\n三条件：①带限于 $\\omega_M$；②$\\omega_s>2\\omega_M$（$2\\omega_M$ 为**奈奎斯特率**，$\\omega_M$ 为**奈奎斯特频率**）；③重建低通增益 $T$、$\\omega_M<\\omega_c<\\omega_s-\\omega_M$。"),
        ("第7章 · 采样", "零阶保持（ZOH）的频率响应与补偿滤波器？", "$h_0(t)=u(t)-u(t-T)\\leftrightarrow H_0(j\\omega)=\\frac{2\\sin(T\\omega/2)}{\\omega}e^{-j\\omega T/2}$；精确重建需级联补偿 $H_r(j\\omega)=\\frac{H(j\\omega)}{H_0(j\\omega)}$。"),
        ("第7章 · 采样", "连续信号离散化处理（C/D → $H_d$ → D/C）的频率映射？", "数字角频率 $\\Omega=\\omega T$，$X_d(e^{j\\Omega})=X_p(j\\frac{\\Omega}{T})$；在带限且满足采样定理时，等效连续频响 $H_c(j\\omega)=H_d(e^{j\\omega T})\\;(|\\omega|<\\frac{\\omega_s}{2})$。"),
        ("第7章 · 采样", "离散信号抽取（减采样）与内插（增采样）的频域效果？", "抽取 $x_b[n]=x[nN]$：频带**展宽 $N$ 倍**；\n内插（补零+低通）：频带**压缩 $N$ 倍**。\n有理倍采样率转换必须**先增采样、再减采样**以防混叠。"),
        # Ch8
        ("第8章 · 通信系统", "DSB-SC 调制与同步解调的核心公式与载波相位差效应？", "调制：$y(t)=x(t)\\cos\\omega_c t\\leftrightarrow\\frac{1}{2}[X(j(\\omega-\\omega_c))+X(j(\\omega+\\omega_c))]$（需 $\\omega_c>\\omega_M$）。\n同步解调：LPF 截止 $\\omega_M<W<2\\omega_c-\\omega_M$；相位差 $\\Delta\\phi$ 引入因子 $\\cos\\Delta\\phi$，$\\Delta\\phi=\\pm\\frac{\\pi}{2}$ 时解调完全失效！"),
        ("第8章 · 通信系统", "标准 AM 包络检波条件、调制指数与 RC 时间常数约束？", "$y(t)=[A+x(t)]\\cos\\omega_c t$，要求 $A\\ge|x(t)|_{\\max}$，调制指数 $m=\\frac{|x(t)|_{\\max}}{A}\\in(0,1]$（工程折衷 $0.5\\sim 0.8$）；RC 满足 $\\frac{1}{f_c}\\le RC\\le\\frac{1}{f_M}$。"),
        ("第8章 · 通信系统", "SSB 单边带调制两种产生方法与 PAM 消除码间干扰方法？", "SSB：①滤波法；②移相法（Hilbert $90^\\circ$ 移相器，$y_1+y_2$ 得下边带 LSB，$y_1-y_2$ 得上边带 USB）。\nPAM 防 ISI：采用过零脉冲（升余弦滚降成形滤波器）+ 信道幅/相均衡；PCM 话音 $8\\text{kHz}\\times 8\\text{bit}=64\\text{kbit/s}$。"),
        # Ch9
        ("第9章 · 拉普拉斯变换", "双边拉氏变换定义及同式异 ROC 经典对？", "$X(s)=\\int_{-\\infty}^{\\infty}x(t)e^{-st}\\mathrm{d}t=\\mathcal{F}[x(t)e^{-\\sigma t}]$，当 ROC 包含 $j\\omega$ 轴时 $X(j\\omega)=X(s)|_{s=j\\omega}$。\n$e^{-at}u(t)\\leftrightarrow\\frac{1}{s+a}\\;(\\sigma>-a)$；$-e^{-at}u(-t)\\leftrightarrow\\frac{1}{s+a}\\;(\\sigma<-a)$。"),
        ("第9章 · 拉普拉斯变换", "拉氏变换收敛域（ROC）六大核心规律？", "①平行 $j\\omega$ 轴带状；②无极点；③时限信号为全 $s$ 平面；④右边信号在最右极点右侧；⑤左边信号在最左极点左侧；⑥双边信号为两相邻极点间带状。"),
        ("第9章 · 拉普拉斯变换", "零极点几何求值公式与一阶全通系统？", "$|X(s_1)|=|M|\\frac{\\prod|s_1-\\beta_i|}{\\prod|s_1-\\alpha_j|}$，$\\angle X(s_1)=\\sum\\angle(s_1-\\beta_i)-\\sum\\angle(s_1-\\alpha_j)$。\n零极点关于虚轴对称（如 $H(s)=\\frac{s-a}{s+a}$）即为全通系统，$|H(j\\omega)|\\equiv 1$。"),
        ("第9章 · 拉普拉斯变换", "拉氏变换核心性质（表 9.1）：移位、尺度、微积分与卷积？", "• 时移 $e^{-st_0}X(s)$（ROC 不变）；$s$ 域平移 $e^{s_0 t}x(t)\\leftrightarrow X(s-s_0)$（ROC $+\\operatorname{Re}\\{s_0\\}$）；\n• 尺度 $x(at)\\leftrightarrow\\frac{1}{|a|}X(\\frac{s}{a})$（ROC $aR$）；\n• 时域微分 $sX(s)$；$s$ 域微分 $-tx(t)\\leftrightarrow\\frac{\\mathrm{d}X}{\\mathrm{d}s}$；卷积 $X_1X_2$（ROC 至少 $R_1\\cap R_2$）。"),
        ("第9章 · 拉普拉斯变换", "初值定理与终值定理公式及使用前提？", "前提：$x(t)$ 因果且 $t=0$ 不含冲激/奇异函数。\n• 初值：$x(0^+)=\\lim_{s\\to\\infty}sX(s)$；\n• 终值：$\\lim_{t\\to\\infty}x(t)=\\lim_{s\\to 0}sX(s)$（还要求除 $s=0$ 单极点外，其余极点全在左半开平面！）。"),
        ("第9章 · 拉普拉斯变换", "用系统函数 $H(s)$ 判定 LTI 因果性与稳定性（含非有理陷阱）？", "• 稳定 $\\iff$ ROC 包含 $j\\omega$ 轴；\n• 对**有理 $H(s)$**：因果 $\\iff$ ROC 在最右极点右侧；因果且稳定 $\\iff$ 全部极点在左半开平面（$\\operatorname{Re}\\{p_i\\}<0$）；\n• 陷阱：非有理函数 $\\frac{e^s}{s+1}$ 虽在最右极点右侧却非因果！"),
        ("第9章 · 拉普拉斯变换", "单边拉普拉斯变换微分性质及在增量线性系统中的应用？", "$\\frac{\\mathrm{d}x}{\\mathrm{d}t}\\leftrightarrow s\\mathcal{X}(s)-x(0^-)$，$\\frac{\\mathrm{d}^2 x}{\\mathrm{d}t^2}\\leftrightarrow s^2\\mathcal{X}(s)-sx(0^-)-x'(0^-)$。\n对含非零初值的 LCCDE 取单边拉氏变换，直接拆出 $\\mathcal{Y}(s)=\\mathcal{Y}_{zi}(s)+\\mathcal{Y}_{zs}(s)$（零输入+零状态）。"),
    ]
    return [
        {"id": f"fc{i}", "cat": cat, "ask": ask, "back": back}
        for i, (cat, ask, back) in enumerate(raw, start=1)
    ]


def build_examples():
    items = [
        ("ex1", "第1章 · 周期信号与系统性质（作业 1.3 / 1.9 / 1.27）", "区分连续与离散复指数周期性，严格走三步检验时不变与线性。", "ss-hw1-3"),
        ("ex2", "第1章 · 时变系统规范判定（作业 1.27(b)）", "含显式时间系数 $\\cos(3t)$ 必时变，同时检验无记忆、线性、因果与稳定。", "ss-hw1-5"),
        ("ex3", "第2章 · 分段阶跃组合卷积（作业 2.22(b)）", "先求单位阶跃响应 $s(t)$，再利用线性与时移性四段拼接，避开繁琐图解积分。", "ss-hw2-1"),
        ("ex4", "第2章 · 由 $h(t)$ 判因果与稳定（作业 2.29(b)(f)）", "同时掌握左边发散指数的反例与 $te^{-t}u(t)$ 分部积分收敛证明。", "ss-hw2-2"),
        ("ex5", "第2章 · 离散分段卷积和（课件例 2.4）", "盯住翻转平移信号端点 $n-6$ 与 $n$ 扫过 $[0,4]$，精确写出 5 段等比求和。", "ss-c2-1"),
        ("ex6", "第3章 · CTFS 系数与欧拉对比（作业 3.4）", "快速求基波频率 $\\omega_0$ 并对比三角和与矩形脉冲分析积分。", "ss-hw3-1"),
        ("ex7", "第3章 · 微分法秒求三角波级数（作业 3.24）", "三角波微分变方波，套用 $a_k=b_k/(jk\\omega_0)$ 并单独补求 $a_0$。", "ss-hw3-5"),
        ("ex8", "第3章 · DTFS 与 Parseval 最小功率反推（课件例 3.14）", "识别 $(-1)^n$ 对应 $a_3$，令其余自由谐波系数为零实现最小功率。", "ss-c3-1"),
        ("ex9", "第4章 · 尺度与卷积联合性质（作业 4.11）", "证明 $x(3t)*h(3t)=\\frac{1}{3}y(3t)$，避免漏掉因子 $\\frac{1}{|a|}$。", "ss-hw4-3"),
        ("ex10", "第4章 · 频域微分与对偶性联用（作业 4.12）", "由 $e^{-|t|}\\leftrightarrow\\frac{2}{1+\\omega^2}$ 两步导出 $\\frac{4t}{(1+t^2)^2}$ 的频谱，并用奇偶性校验符号。", "ss-hw4-4"),
        ("ex11", "第4章 · 课件手写综合变换 4 题（第4章 P71–72）", "由内向外逐层套用尺度、反转、移位与微积分性质，攻克期末计算必考题型。", "ss-c4-1"),
        ("ex12", "第4章 · 二阶微分方程频域求 $h(t)$ 与 $y(t)$（作业 4.33）", "直接由 LCCDE 写 $H(j\\omega)$，处理重极点部分分式展开。", "ss-hw4-6"),
        ("ex13", "第6章 · 理想带通冲激响应与时频集中性（作业 6.5）", "用平移理想低通之和导出 $2\\cos(2\\omega_c t)\\frac{\\sin\\omega_c t}{\\pi t}$。", "ss-hw5-2"),
        ("ex14", "第7章 · 调制信号奈奎斯特率与有理倍重采样（作业 7.4(d) & 例 7.5）", "防错奈奎斯特率 $=2\\omega_M$，掌握“先增采样再减采样”防混叠原则。", "ss-hw6-2"),
        ("ex15", "第8章 · 级联正弦调制频谱与无混叠条件（作业 8.22）", "积化和差展开双载波乘积，精准定位四副本中心频率与最小保护带。", "ss-hw7-1"),
        ("ex16", "第9章 · 几何求值、三 ROC 判定与单边拉氏解初值（作业 9.11 / 9.20 / 9.27）", "串联复频域三大核心大题：零极点对称全通、三 ROC 因果稳定性及零输入+零状态分离。", "ss-hw8-5"),
    ]
    return [
        {"id": eid, "title": title, "summary": summary, "linkId": link_id}
        for eid, title, summary, link_id in items
    ]


def main():
    chapters = build_chapters()
    questions = build_questions_ch1_4() + build_questions_ch6_9()
    cards = build_cards()
    examples = build_examples()

    # Sanitize math delimiters across all text fields
    for ch in chapters:
        ch["summary"] = sanitize_math(ch["summary"])
        ch["focus"] = [sanitize_math(x) for x in ch.get("focus", [])]
        ch["difficult"] = [sanitize_math(x) for x in ch.get("difficult", [])]
        for sec in ch.get("studySections", []):
            sec["html"] = sanitize_math(sec["html"])

    for q in questions:
        q["q"] = sanitize_math(q["q"])
        q["ans"] = sanitize_math(q["ans"])
        q["key"] = sanitize_math(q.get("key", ""))
        if "o" in q:
            q["o"] = [sanitize_math(opt) for opt in q["o"]]

    for c in cards:
        c["ask"] = sanitize_math(c["ask"])
        c["back"] = sanitize_math(c["back"])

    for ex in examples:
        ex["summary"] = sanitize_math(ex["summary"])

    t_counts = Counter(q["t"] for q in questions)
    p_counts = Counter(q["paper"] for q in questions)
    hw_total = sum(cnt for k, cnt in p_counts.items() if k.startswith("HW"))
    types_order = ["单选题", "判断题", "填空题", "计算与分析题"]

    exam_templates = [
        {
            "id": "ss-final-sim",
            "badge": "全真综合",
            "title": "信号与系统期末全真模拟卷（120 分钟 · 100 分）",
            "desc": "覆盖全部 8 章（第 1–4、6–9 章）：8 单选 + 4 判断 + 4 填空 + 6 计算分析大题，贴近期末闭卷题量与分值分布。",
            "cardMin": 120,
            "rules": [
                {"type": "单选题", "count": 8, "weight": 3},
                {"type": "判断题", "count": 4, "weight": 2},
                {"type": "填空题", "count": 4, "weight": 4},
                {"type": "计算与分析题", "count": 6, "weight": 10},
            ],
        },
        {
            "id": "ss-hw-sprint",
            "badge": "作业验收",
            "title": "奥本海姆 8 章课后作业精选验收卷（90 分钟）",
            "desc": "直接从 8 份课件布置的 P46–P520 课后作业原题中抽题，专攻作业原题与变式。",
            "cardMin": 90,
            "rules": [
                {"papers": ["HW1", "HW2", "HW3", "HW4"], "type": "计算与分析题", "count": 4, "weight": 12},
                {"papers": ["HW5", "HW6", "HW7", "HW8"], "type": "计算与分析题", "count": 4, "weight": 13},
            ],
        },
        {
            "id": "ss-first-half",
            "badge": "前半册强化",
            "title": "第 1–4 章：信号、LTI 卷积与傅里叶分析专测（75 分钟）",
            "desc": "专攻周期性判定、系统六大性质、分段卷积和/积分、CTFS/DTFS 与 CTFT 综合性质（含课件手写题）。",
            "cardMin": 75,
            "rules": [
                {"chapters": [0, 1, 2, 3], "type": "单选题", "count": 5, "weight": 3},
                {"chapters": [0, 1, 2, 3], "type": "判断题", "count": 3, "weight": 2},
                {"chapters": [0, 1, 2, 3], "type": "填空题", "count": 3, "weight": 3},
                {"chapters": [0, 1, 2, 3], "type": "计算与分析题", "count": 5, "weight": 14},
            ],
        },
        {
            "id": "ss-second-half",
            "badge": "后半册压轴",
            "title": "第 6–9 章：频域特性、采样、通信与拉普拉斯变换压轴卷（85 分钟）",
            "desc": "专攻无失真传输、Bode 图、采样定理与增减采样、DSB/AM/SSB 调制、ROC 因果稳定与单边拉氏解初值。",
            "cardMin": 85,
            "rules": [
                {"chapters": [4, 5, 6, 7], "type": "单选题", "count": 5, "weight": 3},
                {"chapters": [4, 5, 6, 7], "type": "判断题", "count": 3, "weight": 2},
                {"chapters": [4, 5, 6, 7], "type": "填空题", "count": 3, "weight": 3},
                {"chapters": [4, 5, 6, 7], "type": "计算与分析题", "count": 5, "weight": 14},
            ],
        },
    ]

    output = {
        "id": "signals-and-systems",
        "version": 1,
        "meta": {
            "title": "信号与系统",
            "subtitle": f"奥本海姆第 2 版（兼容郑君里）全 8 章课件精讲 + {hw_total} 道课后作业原题与 {len(questions)} 题自习库",
            "heroTitle": "信号与系统 · 集成电路专业 8 章全解与刷题室",
            "homeworkScope": {
                "collegeId": "ai-low-altitude",
                "majorId": "integrated-circuit",
                "label": "人工智能与低空技术学院 · 集成电路设计与集成系统专属",
            },
            "examNotice": (
                f"<b>集成电路设计与集成系统专属《信号与系统》已上线（共 {len(questions)} 题 · {hw_total} 道课后作业全解 · {len(cards)} 张公式闪卡）：</b>"
                "严格对照授课 <b>第 1–4 章 & 第 6–9 章（共 8 份课件，奥本海姆《信号与系统》第 2 版，兼容郑君里版）</b> 整理，内置 8 章 25 节结构化知识精读、<b>「📝 课后作业」按章专区</b>（完整收录 P46/P103/P179/P238/P350/P401/P456/P520 全套布置习题）、课件原例与手写综合题、8 组改数重算变式与考场变换对速查抽屉（快捷键 Shift+C）。"
            ),
            "examStrategyHtml": (
                "<b>《信号与系统》8 章期末高分主线（奥本海姆第 2 版）：</b><br>"
                "1. <b>第 1–2 章 信号与 LTI 时域（25–30 分）</b>：自变量复合变换（先时移后尺度）、离散周期判定 $\\frac{\\omega_0}{2\\pi}\\in\\mathbb{Q}$、系统六大性质与增量线性；分段卷积和/积分（图解法与阶跃/微分巧算）、由 $h(t)/h[n]$ 判因果与稳定、LCCDE 求解与 FIR/IIR。<br>"
                "2. <b>第 3–4 章 傅里叶级数与变换（30–35 分）</b>：复指数特征函数、CTFS 周期矩形脉冲参数影响与微分法求级数、DTFS 有限周期性与 Parseval 最小功率；CTFT 表 4.1/4.2 变换对与复合性质（课件 P71–72 手写 8 题）、对偶性、调制解调与由 LCCDE 频域求 $H(j\\omega)$ 和 $h(t)$。<br>"
                "3. <b>第 6–8 章 频域特性、采样与通信（20 分）</b>：无失真传输 $H(j\\omega)=ke^{-j\\omega t_0}$、群时延与一阶 Bode 图（$-20\\text{dB/dec}, -3\\text{dB}$）、理想/非理想滤波器折衷；采样定理（奈奎斯特率 $2\\omega_M$）、欠采样混叠、C/D 映射 $\\Omega=\\omega T$ 与先增后减采样；DSB-SC 同步解调（相位差）、标准 AM 包络检波、SSB 移相法与 PAM 防 ISI。<br>"
                "4. <b>第 9 章 拉普拉斯变换（必考 20–25 分）</b>：ROC 六大规律与同式异 ROC 反变换、零极点几何求值与全通特性、初值/终值定理及前提、有理 $H(s)$ 因果稳定充要条件（全部极点在左半开平面，警惕非有理反例）、单边拉氏变换求解非零初值（零输入+零状态分离）。"
            ),
            "examSummaryLine": f"共收录 {len(questions)} 题（含 {hw_total} 道课后作业原题）、25 节精讲与 {len(cards)} 张公式卡 · 支持 4 套仿真模考与 8 组改数变式",
            "types": types_order,
            "typeMeta": {
                "单选题": {
                    "exam": f"共 {t_counts['单选题']} 题 · 周期性、LTI/ROC 性质、滤波器、采样与通信概念",
                    "desc": "覆盖全 8 章高频核心概念、参数变化规律与典型反例辨析",
                },
                "判断题": {
                    "exam": f"共 {t_counts['判断题']} 题 · 高频概念陷阱精准排雷",
                    "desc": "专治复齐次性、级联收敛前提、DTFS 无 Gibbs、理想滤波非因果、终值定理极点前提等易错点",
                },
                "填空题": {
                    "exam": f"共 {t_counts['填空题']} 题 · 核心公式与参数速算（支持别名自动判分）",
                    "desc": "覆盖冲激筛选、卷积值、dB 换算、群时延、C/D 频率映射、PCM 速率与初/终值定理",
                },
                "计算与分析题": {
                    "exam": f"共 {t_counts['计算与分析题']} 题 · 含全 8 章 {hw_total} 道布置作业原题 + 课件重点原例与手写题",
                    "desc": "完整分步推导，支持纸笔自评、遮挡答案默写与按章课后作业专区刷题",
                },
            },
            "examOverview": [
                {"type": "单选题", "countText": f"{t_counts['单选题']} 题", "exam": "概念与性质辨析"},
                {"type": "判断题", "countText": f"{t_counts['判断题']} 题", "exam": "高频易错排雷"},
                {"type": "填空题", "countText": f"{t_counts['填空题']} 题", "exam": "公式与参数速算"},
                {"type": "计算与分析题", "countText": f"{t_counts['计算与分析题']} 题", "exam": "作业原题与综合大题"},
            ],
            "sourceFilters": [
                {"id": "all", "label": f"全部来源 ({len(questions)}题)"},
                {"id": "paper:SLIDE-EX", "label": f"课件原例与手写题 ({p_counts['SLIDE-EX']}题)"},
                {"id": "paper:CONCEPT", "label": f"8章考点与排雷题 ({p_counts['CONCEPT']}题)"},
                {"id": "example", "label": "仅高频母题"},
                {"id": "wrong", "label": "仅待巩固错题"},
            ],
            "examTemplates": exam_templates,
            "cardCategories": [
                "第1章 · 信号与系统基础",
                "第2章 · LTI 系统与卷积",
                "第3章 · 傅里叶级数",
                "第4章 · 连续时间傅里叶变换",
                "第6章 · 时域与频域特性",
                "第7章 · 采样",
                "第8章 · 通信系统",
                "第9章 · 拉普拉斯变换",
            ],
            "tabLabels": {
                "chapters": "📚 8章精讲",
                "homework": "📝 课后作业",
                "types": "分题型题库",
                "examples": "高频母题",
                "subjective": "计算大题拆解",
                "cards": "公式变换卡",
            },
        },
        "chapters": chapters,
        "questions": questions,
        "examples": examples,
        "cards": cards,
        "wiki": {
            "teacher": "",
            "major": "大二上 · 集成电路设计与集成系统",
            "studyDuration": "",
            "difficulty": "",
            "examFormat": "闭卷笔试 120 分钟、满分 100 分（覆盖奥本海姆第 2 版第 1–4 章与第 6–9 章，兼容郑君里版体系）。",
            "scopeSummary": f"严格基于集成电路专业《信号与系统》8 份授课课件（第 1–4、6–9 章）与奥本海姆《信号与系统》第 2 版教材整理：内置 8 章 25 节结构化精讲、{hw_total} 道全套布置课后作业详解、课件原例/手写综合题与 8 章考点排雷共 {len(questions)} 题、{len(cards)} 张公式闪卡与 8 组改数变式。",
            "tips": [],
            "contributors": [],
            "updatedAt": "2026-12-28",
        },
    }

    OUT_PATH.write_text(json.dumps(output, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {OUT_PATH}")
    print(f"Questions: {len(questions)}, Homework: {hw_total}, Chapters: {len(chapters)}, Cards: {len(cards)}, Examples: {len(examples)}")
    print("By type:", dict(t_counts))
    print("By paper:", dict(p_counts))
    print("By ch:", dict(Counter(q["chCode"] for q in questions)))


if __name__ == "__main__":
    main()
