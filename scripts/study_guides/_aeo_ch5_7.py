# -*- coding: utf-8 -*-
"""
模拟电子技术（光信 · analog-electronics-opto.json）第 5–7 章零基础名师精讲（10 讲）
严格保留原有 10 个 section ID：
  ch4: aeo-ch4-s1..s3 (比例加减积分微分、对数指数乘除、模拟乘法器)
  ch5: aeo-ch5-s1..s3 (正弦波振荡、电压比较器、非正弦波与精密整流/V-F转换)
  ch6: aeo-ch6-s1..s4 (单相桥式与三相整流、电容滤波与倍压整流、稳压管限流电阻设计、串联稳压与W7800/W117)
"""

from __future__ import annotations

from .builder import (
    derivation,
    diagram,
    example,
    formula,
    intuition,
    p,
    principle,
    section,
    table,
    tip,
    ul,
    warn,
)
from ._ae_ch5_6 import AE_CH5_SECTIONS
from ._ae_ch7_8 import AE_CH6_SECTIONS, AE_CH7_SECTIONS


def _retag(src_sec: dict, new_id: str, new_title: str, new_badge: str) -> dict:
    return {
        "id": new_id,
        "title": new_title,
        "badge": new_badge,
        "html": src_sec["html"],
    }


def _combine(parts: list[tuple[str, dict]], new_id: str, new_title: str, new_badge: str) -> dict:
    chunks = []
    for heading, sec in parts:
        chunks.append(f"<h3>{heading}</h3>\n{sec['html']}")
    return {
        "id": new_id,
        "title": new_title,
        "badge": new_badge,
        "html": "\n<hr>\n".join(chunks),
    }


AEO_CH4_SECTIONS = [
    section(
        "aeo-ch4-s1",
        "5.1.1–5.1.4 比例、加减、差分、T 形网络与积分/微分运算",
        "必考大题",
        intuition(
            r"零基础直觉：用“虚短 + 虚断 + 节点 KCL”两把宝剑，把加减乘除和微积分全部做成模拟电路！",
            [
                p(
                    r"当理想集成运放引入<strong>负反馈</strong>工作在线性区时，永远满足 <strong>虚短（$u_+ = u_-$）</strong> 与 <strong>虚断（$i_+ = i_- = 0$）</strong>。反相输入时同相端接地，反相端自动成为 <strong>“虚地（$u_- = 0$）”</strong>——各个输入支路就像各自独立接地一样互不干扰；把反馈电阻换成电容就得到积分器，把输入电阻换成电容就得到微分器！"
                ),
            ],
        ),
        principle(
            "一、线性运算电路全家族速查表（比例 / 加减 / T 形网络 / 积分 / 微分）",
            [
                table(
                    ["电路类型", "核心输入-输出关系式", "输入电阻与工程亮点"],
                    [
                        [
                            r"<strong>反相比例</strong>",
                            r"$u_o = -\frac{R_f}{R_1} u_i$",
                            r"$R_{if} = R_1$；平衡电阻 $R' = R_1 \parallel R_f$；共模输入为 $0$",
                        ],
                        [
                            r"<strong>同相比例 / 电压跟随器</strong>",
                            r"$u_o = \left(1 + \frac{R_f}{R_1}\right) u_i$（跟随器 $u_o = u_i$）",
                            r"$R_{if} \to \infty$、$R_{of} \to 0$，极佳缓冲器",
                        ],
                        [
                            r"<strong>T 形网络反相比例</strong>（光信必考！）",
                            r"$u_o = -\frac{R_2 + R_4 + \frac{R_2 R_4}{R_3}}{R_1} u_i$",
                            r"避免使用几十 $\text{M}\Omega$ 超大电阻，同时兼顾高 $R_i$ 与高增益！",
                        ],
                        [
                            r"<strong>反相求和 / 减法（差分）</strong>",
                            r"求和：$u_o = -R_f(\frac{u_{i1}}{R_1}+\frac{u_{i2}}{R_2})$<br>对称减法（$\frac{R_f}{R_1}=\frac{R_3}{R_2}$）：$u_o = \frac{R_f}{R_1}(u_{i2}-u_{i1})$",
                            r"非对称减法用叠加定理 $u_o = -\frac{R_f}{R_1}u_{i1} + (1+\frac{R_f}{R_1})\frac{R_3}{R_2+R_3}u_{i2}$",
                        ],
                        [
                            r"<strong>反相积分 / 实用积分</strong>",
                            r"$u_o(t) = -\frac{1}{RC}\int_0^t u_i(\tau)\,\mathrm{d}\tau + u_o(0)$",
                            r"方波变三角波；实用电路在 $C$ 上并大电阻 $R_f$ 防直流漂移饱和",
                        ],
                        [
                            r"<strong>反相微分 / 实用微分</strong>",
                            r"$u_o(t) = -RC\frac{\mathrm{d}u_i}{\mathrm{d}t}$",
                            r"三角波变方波；实用电路在输入 $C$ 串小电阻、在 $R_f$ 并小电容防高频噪声自激！",
                        ],
                    ],
                ),
            ],
        ),
        derivation(
            "T 形反馈网络与三运放仪表放大器核心推导",
            [
                r"<strong>1. T 形网络反相比例三行推导（无需死背）：</strong><br>① 反相端虚地 $u_- = 0 \implies i_2 = i_1 = \frac{u_i}{R_1}$，于是 T 形中间节点 $M$ 电位 $u_M = -i_2 R_2 = -\frac{R_2}{R_1} u_i$；<br>② 对节点 $M$ 列 KCL：流过下支路 $R_3$ 电流 $i_3 = \frac{0 - u_M}{R_3} = \frac{R_2}{R_1 R_3} u_i$，故流向右臂 $R_4$ 的总电流 $i_4 = i_2 + i_3 = \frac{u_i}{R_1}\left(1 + \frac{R_2}{R_3}\right)$；<br>③ 输出电压 $u_o = u_M - i_4 R_4 = -\frac{u_i}{R_1}\left(R_2 + R_4 + \frac{R_2 R_4}{R_3}\right)$！",
                r"<strong>2. 实用微分电路为什么一定要“串小电阻、并小电容”？</strong><br>基本微分器增益 $|\dot{A}| = \omega RC$ 随频率无限增长，微弱高频毛刺会被放大成千上万倍甚至诱发自激！在输入电容串入限流小电阻 $R_1$，在高频把增益上限封顶在 $-R_f/R_1$；在反馈电阻并入小电容 $C_f$，进一步把超高频增益压回 $0$，稳定可靠！",
            ],
        ),
        example(
            "经典例题：T 形网络反相比例 + 方波积分综合计算（光信第 5 章课件例题 aeo-s-31）",
            r"（1）某 T 形网络反相比例电路中，$R_1 = 10\text{k}\Omega$，上臂 $R_2 = R_4 = 100\text{k}\Omega$，对地支路 $R_3 = 5\text{k}\Omega$。求闭环电压增益 $A_{uf}$ 及输入电阻 $R_{if}$。<br>（2）反相积分电路 $R = 50\text{k}\Omega$，$C = 2\,\mu\text{F}$，$u_o(0) = 0$，输入为幅值 $+1\text{V}$ 的阶跃信号。求 $t = 0.5\text{s}$ 时的输出电压 $u_o(0.5)$（设 $\pm U_{OM} = \pm 12\text{V}$）。",
            r"第（1）问用节点 $M$ 一步步算绝不背错；第（2）问先算 $RC = 50\text{k}\times 2\,\mu\text{F} = 0.1\text{s}$，再乘负斜率！",
            [
                r"<strong>第（1）问：</strong><br>中间节点 $u_M = -\frac{R_2}{R_1}u_i = -10 u_i$；<br>流过 $R_4$ 电流 $i_4 = \frac{u_i}{10\text{k}} + \frac{10 u_i}{5\text{k}} = \frac{21 u_i}{10\text{k}}$；<br>输出电压：$u_o = u_M - i_4 R_4 = -10 u_i - 210 u_i = -220 u_i \implies$ <strong>$A_{uf} = -220$</strong>！<br>输入电阻：因反相端虚地，<strong>$R_{if} = R_1 = 10\text{k}\Omega$</strong>！",
                r"<strong>第（2）问：</strong><br>时间常数 $RC = 50\times 10^3 \times 2\times 10^{-6} = 0.1\text{s}$；<br>$u_o(t) = -\frac{1}{0.1}\int_0^t 1\,\mathrm{d}\tau = -10t\;\text{(V)}$；<br>$t = 0.5\text{s}$ 时，$u_o(0.5) = -10\times 0.5 = -5\text{V}$（未超过 $-12\text{V}$，工作在线性区！）。",
            ],
            r"震撼对比：若不用 T 形网络而直接用单电阻 $R_f$ 实现 $R_i = 10\text{k}\Omega$ 且 $A_{uf} = -220$，需要 $R_f = 2.2\text{M}\Omega$ 超大电阻；T 形网络最大电阻才 $100\text{k}\Omega$，精度高、噪声小！",
            tag="课件原题同源",
        ),
        warn(
            "线性运算避坑提醒",
            [
                r"<strong>千万不要对运放输出端直接列 KCL：</strong>只能对反相端 $(-)$、同相端 $(+)$ 或外部中间节点 $M$ 列 KCL！",
                r"<strong>算积分输出别漏掉负号和初值 $u_o(0)$，算完永远检查是否撞上 $\pm U_{OM}$ 饱和限幅！</strong>",
            ],
        ),
        tip(
            "速记口诀",
            r"<strong>“反相虚地列电流，T 形先求中间点；积分反馈放电容，微分输入放电容；实用微分串阻并容防自激！”</strong>",
        ),
    ),
    section(
        "aeo-ch4-s2",
        "5.1.5–5.1.6 对数、指数运算与乘除法实现（光信特色）",
        "光信特色",
        intuition(
            r"零基础直觉：加减法用电阻就能做，电路凭什么能算出 $\ln x$、$e^x$ 甚至把两个电压相乘相除？",
            [
                p(
                    r"答案就藏在第 1 章 PN 结的天然物理方程里：<strong>$i = I_S(e^{u/U_T} - 1) \approx I_S e^{u/U_T}$</strong>！大自然早就免费送给我们一台完美的“指数函数发生器”——二极管/三极管发射结！把它放进运放的<strong>输入通路</strong>，输出就是<strong>指数运算</strong>；把它放进运放的<strong>反馈通路</strong>（相当于求反函数！），输出立刻变成<strong>对数运算</strong>！"
                ),
                p(
                    r"再回忆高中数学的对数恒等式：$\ln(A \cdot B) = \ln A + \ln B$，$\ln(A / B) = \ln A - \ln B$！只要把两路电压先分别送进<strong>对数电路</strong>，再用<strong>加法器（乘）或减法器（除）</strong>一合并，最后送进<strong>指数电路</strong>还原——就能纯模拟算出乘法和除法！"
                ),
            ],
        ),
        principle(
            "一、对数与指数运算电路拓扑位置对照（光信填空必考！）",
            [
                table(
                    ["运算电路", "非线性器件（二极管或 BJT）安装位置", "输入-输出公式", "输入极性约束与改进"],
                    [
                        [
                            r"<strong>对数运算电路</strong>",
                            r"放在运放的<strong>负反馈通路</strong>中（输入为电阻 $R$）",
                            r"<strong>$u_O = -U_T \ln\frac{u_I}{I_S R}$</strong>",
                            r"必须满足 <strong>$u_I \gt 0$</strong>（保证反馈 PN 结正向导通！）；把二极管换成<strong>共基接法三极管</strong>（基极接地、集电极接 $(-)$、发射极接 $u_O$），可大幅展宽动态范围至 $5\sim 6$ 个数量级！",
                        ],
                        [
                            r"<strong>指数（反对数）运算电路</strong>",
                            r"放在运放的<strong>输入通路</strong>中（反馈为电阻 $R$）",
                            r"<strong>$u_O = -I_S R\,e^{\frac{u_I}{U_T}}$</strong>",
                            r"输入电压 $u_I \gt 0$ 时 PN 结正偏指数工作；同样可用三极管替代二极管提升精度与动态范围",
                        ],
                    ],
                ),
                diagram(
                    "利用“对数 + 加减法 + 指数”实现模拟乘法与除法系统框图",
                    r"""
   u_I1 ──►[ 对数电路 ln ]──┐                        ┌─► 加法器 ──►[ 指数电路 exp ]──► K·u_I1·u_I2 (乘法!)
                            ├──► 线性加/减运算电路 ──┤
   u_I2 ──►[ 对数电路 ln ]──┘                        └─► 减法器 ──►[ 指数电路 exp ]──► K·u_I1/u_I2 (除法!)
""",
                    r"<strong>记忆铁律（aeo-s-29 课件原题！）：</strong>反馈通路放 PN 结 = <strong>对数</strong>；输入通路放 PN 结 = <strong>指数</strong>！因为输入通路顺着用指数方程，反馈通路反过来解 $u$ 就是对数！",
                ),
            ],
        ),
        derivation(
            "三行 KCL 严格推导对数电路与指数电路公式",
            [
                r"<strong>1. 对数电路推导（输入电阻 $R$，反馈二极管 $D$ 阳极接 $(-)$、阴极接 $u_O$）：</strong><br>由虚短虚断，$u_- = u_+ = 0$（虚地）。<br>• 流过输入电阻的电流 $i_R = \frac{u_I}{R}$ 全部流进正向偏置的二极管：$i_D = i_R = \frac{u_I}{R}$；<br>• 二极管两端正向电压 $u_D = u_- - u_O = 0 - u_O = -u_O$；<br>• 代入正向 PN 结方程 $i_D \approx I_S e^{u_D / U_T}$：$$\frac{u_I}{R} = I_S e^{-u_O / U_T} \implies -\frac{u_O}{U_T} = \ln\frac{u_I}{I_S R} \implies u_O = -U_T \ln\frac{u_I}{I_S R}$$",
                r"<strong>2. 指数电路推导（输入二极管 $D$ 阳极接 $u_I$、阴极接 $(-)$，反馈电阻 $R$）：</strong><br>由虚地 $u_- = 0$，输入二极管两端正向电压 $u_D = u_I - 0 = u_I$，故 $i_D \approx I_S e^{u_I / U_T}$。<br>由虚断，该电流全部向右流过反馈电阻 $R$，得：$$u_O = 0 - i_D R = -I_S R\,e^{\frac{u_I}{U_T}}$$",
                r"<strong>3. 为什么三极管比二极管更适合做精密对数电路？</strong><br>普通二极管在大电流下有体电阻压降干扰、小电流下有复合电流干扰，指数特性只在 $2\sim 3$ 个数量级内准确；而三极管在 $u_{CB}=0$（基极接地、集电极接虚地 $(-)$！）时，<strong>$i_C = I_{ES} e^{u_{BE}/U_T}$ 几乎不受基区复合电流和体电阻干扰</strong>，能在跨越 $10^6$ 倍电流范围内保持极高对数精度！",
            ],
        ),
        example(
            "经典例题：三极管对数运算电路输入变化与输出增量计算（光信特色高频题）",
            r"某采用 NPN 三极管（基极接地，集电极接运放反相端 $(-)$，发射极接运放输出端 $u_O$）构成的对数运算电路中，输入电阻 $R = 10\text{k}\Omega$，常温下 $U_T = 26\text{mV}$。<br>（1）解释为什么该接法下输入电压 $u_I$ 必须大于 $0$？<br>（2）当输入电压 $u_I$ 从 $0.1\text{V}$ 增大 10 倍变成 $1.0\text{V}$ 时，输出电压 $u_O$ 变化了多少毫伏？（参考数据：$\ln 10 \approx 2.303$）",
            r"用 $u_O = -U_T \ln\frac{u_I}{I_S R}$ 做差——神奇的事情发生了：未知且对温度敏感的 $I_S$ 和电阻 $R$ <strong>在相减时彻底消掉了！</strong>",
            [
                r"<strong>第（1）问（极性判定）：</strong>NPN 管集电极电流 $i_C$ 必须<strong>流入集电极</strong>才能正常工作！由于运放反相端虚地（$u_- = 0$），输入电流 $i_I = \frac{u_I}{R}$ 从输入端经 $R$ 流向反相端再流入集电极，故必须满足 <strong>$u_I \gt 0$</strong>（此时 $u_O = -u_{BE} \lt 0$，发射结正好正偏！）。",
                r"<strong>第（2）问（输出电压增量计算）：</strong><br>$$u_{O1} = -U_T \ln\frac{u_{I1}}{I_S R}, \qquad u_{O2} = -U_T \ln\frac{u_{I2}}{I_S R}$$<br>两式相减消去 $I_S R$：$$\Delta u_O = u_{O2} - u_{O1} = -U_T \ln\frac{u_{I2}}{u_{I1}} = -26\text{mV} \times \ln\frac{1.0}{0.1} = -26\text{mV} \times 2.303 \approx -59.9\text{mV} \approx -60\text{mV}$$",
            ],
            r"记住这个极有名的工程常数：<strong>常温下，对数电路输入电压每增大 10 倍，输出电压恰好变化约 $-60\text{mV}$！</strong>（但单个对数电路的绝对输出受 $I_S$ 与 $U_T$ 温漂影响极严重，工程上必须用两只对称三极管做<strong>差分温度补偿</strong>消去 $I_S$！）",
            tag="光信特色计算",
        ),
        warn(
            "对数/指数电路易错细节",
            [
                r"<strong>别把位置记反（aeo-s-29 必考填空！）：</strong><strong>反馈通路放管子 → 对数运算</strong>；<strong>输入通路放管子 → 指数运算</strong>！",
                r"<strong>温漂缺陷：</strong>$I_S$ 每升温 $10^\circ\text{C}$ 翻一倍、$U_T \propto T$，所以基本对数/指数电路对温度极其敏感，实际芯片中必配成对晶体管和热敏电阻补偿。",
            ],
        ),
        tip(
            "速记口诀",
            r"<strong>“入管指数、反管对数；三管共基动态宽，十倍输入变六十毫伏；先对数、再加减、后指数，乘除运算全打通！”</strong>",
        ),
    ),
    section(
        "aeo-ch4-s3",
        "5.2 模拟乘法器及其乘方、除法、开方应用（光信高频）",
        "光信高频",
        intuition(
            r"零基础直觉：把一只模拟乘法器塞进运放的负反馈回路里，为什么乘法瞬间就逆转成了“除法”和“开方”？",
            [
                p(
                    r"集成模拟乘法器是一个现成芯片模块，理想特性极其简洁：<strong>$u_O = k\,u_X u_Y$</strong>（$k$ 是比例系数，单位 $\text{V}^{-1}$，如 $k=0.1\text{V}^{-1}$）。直接用它就能做乘法和平方；而只要记住运放负反馈的一个超能力——<strong>“把任何函数 $f(x)$ 放到运放的负反馈支路里，整个电路自动帮你算出它的反函数 $f^{-1}(x)$！”</strong>——把乘法器放进负反馈支路，自动算出<strong>除法</strong>；把平方器放进负反馈支路，自动算出<strong>开方</strong>！"
                ),
            ],
        ),
        principle(
            "一、理想模拟乘法器四大运算应用全景表（光信 5.2 节必考大题！）",
            [
                table(
                    ["运算功能", "电路连接方法", "输出公式", "负反馈极性约束（必考坑点！）"],
                    [
                        [
                            r"<strong>乘法 / 乘方运算</strong>",
                            r"乘方：将乘法器两输入端并联（$u_X=u_Y=u_I$）或多级级联",
                            r"平方：$u_O = k u_I^2$；$n$ 次方：$u_O = k^{n-1} u_I^n$",
                            r"级联串联乘法器<strong>不宜超过 3 个</strong>（否则误差逐级放大、精度崩坏）",
                        ],
                        [
                            r"<strong>除法运算</strong>",
                            r"$u_{I1}$ 经 $R_1$ 接运放 $(-)$；乘法器放反馈支路（$u_X = u_O,\; u_Y = u_{I2}$），其输出经 $R_2$ 接运放 $(-)$",
                            r"<strong>$u_O = -\frac{R_2}{k R_1}\cdot\frac{u_{I1}}{u_{I2}}$</strong>",
                            r"为保证形成<strong>负反馈</strong>而非正反馈，必须满足 <strong>$k\,u_{I2} \gt 0$</strong>（即 $k \gt 0$ 时要求分母 $u_{I2} \gt 0$；$k \lt 0$ 时要求 $u_{I2} \lt 0$）！",
                        ],
                        [
                            r"<strong>开方运算</strong>",
                            r"$u_I$ 经 $R_1$ 接运放 $(-)$；乘法器两输入并联接 $u_O$（$u_X=u_Y=u_O$），其输出经 $R_2$ 接运放 $(-)$",
                            r"<strong>$u_O = \pm\sqrt{-\frac{R_2}{k R_1}\,u_I}$</strong>",
                            r"① 根号内须为正：<strong>$u_I$ 与 $k$ 必须异号</strong>（$k\gt 0$ 则 $u_I \lt 0$）；<br>② <strong>必须加导向二极管</strong>锁定 $u_O$ 单一极性，防止电路滑入另一极性变成正反馈锁死！",
                        ],
                        [
                            r"<strong>压控增益 / 倍频调制</strong>",
                            r"两路正弦波同频输入 $u_X = u_Y = U_m\cos\omega t$",
                            r"$u_O = k U_m^2\cos^2\omega t = \frac{k U_m^2}{2}(1 + \cos 2\omega t)$",
                            r"隔直滤掉直流分量后，立刻得到<strong>二倍频正弦波</strong>！",
                        ],
                    ],
                ),
            ],
        ),
        derivation(
            "三行虚地 KCL 推导除法电路与开方电路 + 为什么开方电路必须串二极管？",
            [
                r"<strong>1. 除法电路推导：</strong>运放同相端接地 $\Rightarrow u_- = 0$（虚地）。乘法器输出电压 $u_M = k u_X u_Y = k u_O u_{I2}$。对反相端 $(-)$ 列 KCL（输入电流与反馈电流之和为零）：$$\frac{u_{I1}}{R_1} + \frac{u_M}{R_2} = 0 \implies \frac{u_{I1}}{R_1} + \frac{k u_O u_{I2}}{R_2} = 0 \implies u_O = -\frac{R_2}{k R_1}\cdot\frac{u_{I1}}{u_{I2}}$$<br><strong>检查负反馈极性（关键！）：</strong>假设输出 $u_O$ 瞬时升高 $(+)$ → 要求反馈回到反相端 $(-)$ 的电压 $u_M = k u_{I2} u_O$ 也必须是 $(+)$（才能使 $u_-$ 升高从而拉低 $u_O$，形成负反馈！）→ 因此必须保证 <strong>$k u_{I2} \gt 0$</strong>！",
                r"<strong>2. 开方电路推导与二极管作用（aeo-s-30 必考！）：</strong>此时 $u_X = u_Y = u_O$，乘法器输出 $u_M = k u_O^2$。对反相端列 KCL：$$\frac{u_I}{R_1} + \frac{k u_O^2}{R_2} = 0 \implies u_O^2 = -\frac{R_2}{k R_1} u_I$$<br>① 为使右端 $\ge 0$，$u_I$ 与 $k$ 必须<strong>异号</strong>！<br>② <strong>为什么必须加二极管防锁死？</strong>对 $u_M = k u_O^2$ 求微变斜率：$\frac{\mathrm{d}u_M}{\mathrm{d}u_O} = 2k u_O$！要使回路为负反馈，要求微变斜率 $2k u_O \gt 0$（即 <strong>$k$ 与 $u_O$ 必须同号！</strong>）。假如 $k \gt 0$，一旦开机干扰让 $u_O$ 意外滑入负半轴（$u_O \lt 0$），微变斜率 $2k u_O \lt 0$ 立刻翻脸变成<strong>正反馈</strong>，运放会瞬间死锁在负饱和 $-U_{OM}$ 再也出不来！所以在运放输出端串一只<strong>导向二极管</strong>（仅允许 $u_O \gt 0$ 通过），强行把电路锁在负反馈健康区间内！",
            ],
        ),
        example(
            "经典例题：理想模拟乘法器除法与开方综合设计（光信第 5 章高频大题）",
            r"已知理想四象限模拟乘法器比例系数 $k = +0.1\text{V}^{-1}$，搭配理想运放及电阻 $R_1 = 10\text{k}\Omega$、$R_2 = 20\text{k}\Omega$ 构成如下两个电路：<br>（1）除法电路：求输出表达式 $u_O$；若输入 $u_{I1} = +2\text{V}$，$u_{I2} = +4\text{V}$，求 $u_O$；若将 $u_{I2}$ 改为 $-4\text{V}$，电路还能正常运算吗？<br>（2）开方电路：写出允许的输入 $u_I$ 极性及导向二极管方向（阴极朝右输出还是阳极朝右输出？），当 $u_I = -2\text{V}$ 时求输出电压 $u_O$。",
            r"直接用反相端虚地 KCL 推公式，再用“$u_O\uparrow \Rightarrow u_M\uparrow$（保证负反馈）”一键核对所有极性约束！",
            [
                r"<strong>第（1）问（除法电路）：</strong><br>$$u_O = -\frac{R_2}{k R_1}\cdot\frac{u_{I1}}{u_{I2}} = -\frac{20\text{k}}{0.1\times 10\text{k}}\cdot\frac{u_{I1}}{u_{I2}} = -20\frac{u_{I1}}{u_{I2}}$$<br>当 $u_{I1}=+2\text{V}, u_{I2}=+4\text{V}$ 时，检验 $k u_{I2} = (+0.1)(+4) = +0.4 \gt 0$（负反馈成立！），得 <strong>$u_O = -20 \times \frac{2}{4} = -10\text{V}$</strong>。<br>若 $u_{I2} = -4\text{V}$，则 $k u_{I2} = -0.4 \lt 0$，反馈变成<strong>正反馈</strong>，运放立刻饱和锁死，<strong>不能正常运算！</strong>",
                r"<strong>第（2）问（开方电路）：</strong><br>由 $u_O^2 = -\frac{R_2}{k R_1} u_I = -20 u_I$：<br>• 输入约束：因 $k \gt 0$，必须满足 <strong>$u_I \le 0$</strong>；<br>• 负反馈极性约束：$2k u_O \gt 0 \implies$ 必须强制 <strong>$u_O \gt 0$</strong>！因此运放输出端串联的导向二极管应<strong>阳极接运放输出、阴极朝右接节点 $u_O$</strong>（只放行正输出电压！）；<br>• 代入 $u_I = -2\text{V}$：$$u_O = +\sqrt{-20 \times (-2)} = +\sqrt{40} \approx +6.32\text{V}$$",
            ],
            r"核验反代：把 $u_O = +6.32\text{V}$ 代回乘法器得 $u_M = 0.1\times 6.32^2 = +4.0\text{V}$；检验反相端电流：$\frac{-2\text{V}}{10\text{k}} + \frac{+4\text{V}}{20\text{k}} = -0.2\text{mA} + 0.2\text{mA} = 0$，100% 精准闭合！",
            tag="光信压轴大题",
        ),
        warn(
            "模拟乘法器三大失分陷阱",
            [
                r"<strong>开方电路忘记写明极性约束与二极管：</strong>大题或选择常考“为什么开方电路要接二极管？”——标准满分答案：<strong>防止电路在开机或干扰下进入正反馈导致输出饱和锁死，保证 $u_O$ 与 $k$ 同号维持深度负反馈！</strong>",
                r"<strong>除法电路忽略 $u_{I2}$ 符号限制：</strong>即便采用四象限乘法器，一旦放进运放负反馈构成除法电路，除数 $u_{I2}$ 也只能取<strong>单一极性（使 $k u_{I2} \gt 0$）</strong>且绝对不能为零！",
                r"<strong>漏掉比例系数 $k$ 的单位 $\text{V}^{-1}$：</strong>$k$ 往往等于 $0.1\text{V}^{-1}$，在分母里会让系数放大 10 倍，切勿算漏！",
            ],
        ),
        tip(
            "速记口诀",
            r"<strong>“乘法放反馈，反演变除方；除法保负反，$k u_{I2}$ 必为正；开方异号入、同号出，串二极管防锁死！”</strong>",
        ),
    ),
]

AEO_CH5_SECTIONS = [
    _combine(
        [
            ("模块一：正弦波自激振荡条件与 RC 文氏桥（串并联）振荡电路", AE_CH6_SECTIONS[0]),
            ("模块二：LC 三点式（射同余异）振荡电路与石英晶体振荡器", AE_CH6_SECTIONS[1]),
        ],
        "aeo-ch5-s1",
        "6.1 正弦波振荡电路（RC 桥式与 LC 振荡）",
        "必考大题",
    ),
    _retag(AE_CH6_SECTIONS[2], "aeo-ch5-s2", "6.2 电压比较器（单限、滞回与窗口比较器）", "必考大题"),
    section(
        "aeo-ch5-s3",
        "6.3–6.4 非正弦波发生、波形变换与精密整流/V-F 信号转换",
        "光信必看",
        intuition(
            r"零基础直觉：普通二极管要吃掉 $0.7\text{V}$ 门槛才能导通，如果我想精确整流一个只有 $50\text{mV}$ 的微弱光电信号怎么办？",
            [
                p(
                    r"如果你直接把 $50\text{mV}$ 的微弱正弦波送进普通硅二极管，连 $0.7\text{V}$ 门缝都摸不着，输出彻底是一条死零线！模拟电路大师想出一个拍案叫绝的妙招——<strong>精密整流电路（把二极管放进运放的负反馈环路里面！）</strong>：因为运放开环增益 $A_{od} \sim 10^5$，只要输入刚超过 $0.00001\text{V}$，运放输出立刻瞬间抬高到 $+0.7\text{V}$ 把二极管一脚踹开，<strong>相当于把二极管的死区电压除以 $A_{od}$ 缩小十万倍，变成真正的“零压降理想二极管”！</strong>"
                ),
            ],
        ),
        principle(
            "一、非正弦波发生、波形变换路线与三大信号转换电路（光信 6.3–6.4 课件必背！）",
            [
                table(
                    ["波形变换目标", "最常用单元电路（aeo-s-35 课件原题！）", "核心周期 / 变换公式"],
                    [
                        [
                            r"<strong>直流 → 矩形波（方波）</strong>",
                            r"单运放<strong>矩形波发生器</strong>（反相滞回 + $RC$ 充放电）",
                            r"$T = 2RC\ln\left(1 + \frac{2R_1}{R_2}\right)$",
                        ],
                        [
                            r"<strong>方波 → 三角波</strong>",
                            r"<strong>积分运算电路</strong>（双运放三角波发生器）",
                            r"$T = \frac{4 R_1 R C}{R_2}$，幅值 $U_{o2m} = \frac{R_1}{R_2} U_Z$",
                        ],
                        [
                            r"<strong>三角波 → 锯齿波</strong>",
                            r"双运放积分器正负充放电路径用<strong>二极管 + 电位器</strong>分离",
                            r"快充慢放或慢充快放，占空比不等于 $50\%$",
                        ],
                        [
                            r"<strong>三角波 → 方波 / 正弦波 → 矩形波</strong>",
                            r"<strong>微分电路</strong>或<strong>电压比较器（过零/滞回）</strong>",
                            r"过零比较器把任意过零周期波整形为同频方波",
                        ],
                        [
                            r"<strong>正弦波 → 二倍频正弦波</strong>",
                            r"<strong>模拟乘法器</strong>（两输入并联 $u_O = k U_m^2\cos^2\omega t$）+ 隔直",
                            r"利用 $\cos^2\omega t = \frac{1+\cos 2\omega t}{2}$ 实现二倍频",
                        ],
                    ],
                ),
                p(
                    r"<strong>6.4 节三大信号转换电路核心要点（光信高频选择/填空）：</strong>"
                ),
                ul(
                    [
                        r"<strong>1. V-I（压流）与 I-V（流压）转换：</strong><br>• <strong>I-V 转换（光电二极管跨阻放大器！）</strong>：利用反相运放虚地，$u_O = -i_I R_f$，要求信号源内阻 <strong>$R_s \gg R_{if}$</strong>（$R_{if} \to 0$）转换精度最高；<br>• <strong>V-I 转换（压控恒流源）</strong>：采用深度<strong>电流负反馈</strong>，使负载电流 $i_O = u_I / R$ 与负载阻值 $R_L$ 无关！",
                        r"<strong>2. 精密整流电路（半波 / 全波）：</strong>将二极管置于运放负反馈环内，等效导通电压降至 $0.7\text{V}/A_{od} \approx 0$，可精确测量<strong>毫伏级微弱交流信号</strong>；全波精密整流 = 半波精密整流 + 反相加法器（将原信号与 $-2$ 倍半波信号叠加！）。",
                        r"<strong>3. 电压-频率（V-F）转换电路：</strong>由<strong>积分器 + 单限/滞回比较器 + 复位放电电子开关</strong>组成：输入直流电压 $u_I$ 越大，积分斜率 $\frac{u_I}{RC}$ 越陡，电容冲到比较器门限复位的时间越短，输出脉冲频率 <strong>$f \propto u_I$</strong> 严格成正比！常用于模数转换（ADC）与抗干扰长距离传输！",
                    ]
                ),
            ],
        ),
        derivation(
            "精密半波整流与双运放三角波周期公式一步步拆解",
            [
                r"<strong>1. 精密半波整流工作原理（反相输入，反馈支路串一只二极管 $D_2$ 接输出 $u_O$，另配钳位二极管 $D_1$ 防运放深度饱和）：</strong><br>• 当 $u_I \gt 0$ 时：运放输出变负，$D_2$ 截止、$D_1$ 导通把反相端钳在虚地，$R_f$ 无电流 → <strong>$u_O = 0$</strong>（且因 $D_1$ 构成负反馈，运放不会深度饱和，恢复极快！）；<br>• 当 $u_I \lt 0$ 时：运放输出变正，$D_1$ 截止、$D_2$ 正偏导通形成深度负反馈 → 输出 $u_O = -\frac{R_f}{R_1} u_I \gt 0$！二极管 $0.7\text{V}$ 压降完全被运放自动提前垫高吃掉，输出与输入严格线性成正比！",
                r"<strong>2. 双运放三角波周期推导：</strong>反相积分器输入方波幅值 $\pm U_Z$，积分斜率 $\left|\frac{\mathrm{d}u_{o2}}{\mathrm{d}t}\right| = \frac{U_Z}{RC}$；半周期内输出从 $+U_{o2m}$ 直线变到 $-U_{o2m}$（总幅差 $2\frac{R_1}{R_2}U_Z$），故 $\frac{T}{2} = \frac{2(R_1/R_2)U_Z}{U_Z/(RC)} \implies T = \frac{4 R_1 R C}{R_2}$！",
            ],
        ),
        example(
            "经典例题：精密半波整流极性与矩形波/V-F 转换综合分析",
            r"（1）单运放矩形波发生器中，$R_1 = 10\text{k}\Omega$，$R_2 = 20\text{k}\Omega$，$R_3 = 100\text{k}\Omega$，$C = 0.01\,\mu\text{F}$。计算振荡周期 $T$ 与频率 $f$。（$\ln 2 \approx 0.693$）<br>（2）某电压-频率（V-F）转换电路由反相积分器（$R = 10\text{k}\Omega, C = 0.1\,\mu\text{F}$）与比较器（翻转门限 $U_T = -5\text{V}$，触发后瞬间将电容放回 $0\text{V}$）构成。当输入直流电压 $u_I = +2.5\text{V}$ 时，求输出脉冲频率 $f$；当 $u_I$ 增大为 $+5\text{V}$ 时，频率 $f$ 如何变化？",
            r"第（1）问直接套 $T = 2R_3C\ln(1+2R_1/R_2)$；第（2）问用反相积分斜坡时间 $u_o(T) = -\frac{u_I}{RC} T = U_T$ 一秒解出 $f = \frac{u_I}{|U_T| RC}$！",
            [
                r"<strong>第（1）问（矩形波发生器）：</strong><br>$R_3 C = 100\text{k}\Omega \times 0.01\,\mu\text{F} = 1\text{ms}$；$1 + \frac{2R_1}{R_2} = 1 + \frac{20}{20} = 2$。<br>$$T = 2 \times 1\text{ms} \times \ln 2 \approx 1.386\text{ms}, \qquad f = \frac{1}{T} \approx 721\text{Hz}$$",
                r"<strong>第（2）问（V-F 转换器精确计算）：</strong><br>积分时间常数 $RC = 10\text{k}\Omega \times 0.1\,\mu\text{F} = 1\text{ms}$。<br>电容从 $0\text{V}$ 开始线性积分到翻转门限 $-5\text{V}$ 所需时间即脉冲周期 $T$：$$-\frac{u_I}{RC}\,T = -5\text{V} \implies T = \frac{5\,RC}{u_I} \implies f = \frac{1}{T} = \frac{u_I}{5\,RC}$$<br>• $u_I = 2.5\text{V}$ 时：$f = \frac{2.5}{5\times 10^{-3}} = 500\text{Hz}$；<br>• $u_I = 5\text{V}$ 时：$f = \frac{5}{5\times 10^{-3}} = 1000\text{Hz}$（输入翻倍、频率精准翻倍，严格线性 $f \propto u_I$！）。",
            ],
            r"记住精密整流电路里“第二只钳位二极管 $D_1$”的巧妙作用：没有 $D_1$，在输出为零的半周期运放会开环冲入深饱和，响应变慢；加上 $D_1$ 后运放两半周都处在负反馈线性区，高速精准！",
            tag="光信综合例题",
        ),
        warn(
            "6.3–6.4 节高频避坑",
            [
                r"<strong>精密整流里不能用普通整流二极管分析（必须考虑反馈环）：</strong>在精密整流中，$u_O$ 取在反馈二极管<strong>之后</strong>，二极管压降被运放开环增益吃掉了，所以即使是 $10\text{mV}$ 信号也能完美整流！",
                r"<strong>I-V 转换看输入电阻 $R_{if}$ 越小越好，V-I 转换看输出电阻 $R_{of}$ 越大越好：</strong>正好和第 4 章反馈选型原则完全呼应！",
            ],
        ),
        tip(
            "速记口诀",
            r"<strong>“微弱信号要整流，管子塞进负反馈；I-V 并联压低阻，V-I 电流稳恒流；积分加比较复位，电压线性变频率！”</strong>",
        ),
    ),
]

AEO_CH6_SECTIONS = [
    section(
        "aeo-ch6-s1",
        "7.1–7.2 直流电源组成与单相桥式 / 三相桥式整流电路",
        "必考计算",
        intuition(
            r"零基础直觉：单相桥式整流已经把交流变直流了，为什么工业大功率电源还要用“三相桥式整流”？",
            [
                p(
                    r"单相交流电每一百秒钟要过零 100 次，就算用单相桥式整流，每个馒头波底部都会掉回 $0\text{V}$，脉动依然很大；而工业三相电有 $A, B, C$ 三条相位彼此错开 $120^\circ$ 的正弦波——用 6 只二极管搭成<strong>三相桥式整流</strong>后，永远挑此刻最高的一相进、最低的一相出，输出电压像“六个连绵山峰的顶部”一样几乎不再掉回零，<strong>纹波极小、功率巨大、输出高达 $2.34 U_2$！</strong>"
                ),
            ],
        ),
        principle(
            "一、三大经典纯阻整流电路核心指标终极对照表（光信 7.2 节必背！）",
            [
                table(
                    ["整流电路（纯阻负载）", "输出直流平均值 $U_L$", "每只二极管平均电流 $I_D$", "二极管最高反压 $U_{RM}$", "导通规律与脉动频率"],
                    [
                        [
                            r"<strong>单相半波整流</strong>（1 管）",
                            r"$0.45\,U_2$",
                            r"$I_L$",
                            r"$\sqrt{2}\,U_2$",
                            r"仅正半周导通，脉动频率 $f = 50\text{Hz}$",
                        ],
                        [
                            r"<strong>单相桥式整流</strong>（4 管）",
                            r"<strong>$0.9\,U_2$</strong>",
                            r"<strong>$\frac{1}{2} I_L$</strong>",
                            r"<strong>$\sqrt{2}\,U_2$</strong>",
                            r"正半周 $D_1, D_3$、负半周 $D_2, D_4$ 轮流导通，脉动频率 $2f = 100\text{Hz}$",
                        ],
                        [
                            r"<strong>三相桥式整流</strong>（6 管，光信必考！）",
                            r"<strong>$2.34\,U_2$</strong>（$U_2$ 为相电压有效值）",
                            r"<strong>$\frac{1}{3} I_L$</strong>",
                            r"<strong>$\sqrt{6}\,U_2$</strong>（线电压峰值！）",
                            r"<strong>上桥共阴极：阳极电位最高者导通；下桥共阳极：阴极电位最低者导通！</strong>任意时刻上下各 1 管导通，脉动频率 $6f = 300\text{Hz}$！",
                        ],
                    ],
                ),
            ],
        ),
        derivation(
            r"一步步推导单相 $0.9 U_2$ 与三相桥式 $2.34 U_2$、$\sqrt{6} U_2$（一分钟看懂！）",
            [
                r"<strong>1. 单相桥式平均值：</strong>$$U_L = \frac{1}{\pi}\int_0^\pi \sqrt{2}U_2\sin\theta\,\mathrm{d}\theta = \frac{2\sqrt{2}}{\pi}U_2 \approx 0.90\,U_2$$",
                r"<strong>2. 三相桥式 $2.34 U_2$ 与 $\sqrt{6} U_2$ 推导：</strong>三相相电压有效值为 $U_2$，则线电压有效值为 $\sqrt{3}U_2$，线电压峰值为 <strong>$\sqrt{2}\times\sqrt{3}U_2 = \sqrt{6}U_2$</strong>！<br>• 任意时刻，上桥共阴极组选最高相、下桥共阳极组选最低相，负载两端接的正是此刻最大的<strong>线电压</strong>（每隔 $60^\circ = \pi/3$ 换一次相，刚好截取线电压波峰周围 $\pm 30^\circ$ 的最高段！）：<br>$$U_L = \frac{1}{\pi/3}\int_{-\pi/6}^{\pi/6} \sqrt{6}U_2\cos\theta\,\mathrm{d}\theta = \frac{3\sqrt{6}}{\pi}U_2 \cdot \left(2\sin\frac{\pi}{6}\right) = \frac{3\sqrt{6}}{\pi}U_2 \approx 2.34\,U_2$$<br>• <strong>每管耐压与电流：</strong>截止二极管承受最大线电压峰值 <strong>$U_{RM} = \sqrt{6}U_2$</strong>；每只管子一个周期导通 $120^\circ$（占 $1/3$ 周期），故平均电流 <strong>$I_D = \frac{1}{3}I_L$</strong>！",
            ],
        ),
        example(
            "经典例题：单相桥式 vs 三相桥式整流参数计算与导通判别（光信 aeo-s-37 / aeo-s-39）",
            r"（1）单相桥式整流电路（纯阻负载 $R_L = 180\,\Omega$），副边有效值 $U_2 = 20\text{V}$。求输出直流电压 $U_L$、负载电流 $I_L$、每只管子平均电流 $I_D$ 和最高反压 $U_{RM}$。<br>（2）三相桥式整流电路中，上桥臂 $D_1(A相), D_3(B相), D_5(C相)$ 共阴极，下桥臂 $D_4(A相), D_6(B相), D_2(C相)$ 共阳极。若某瞬间三相电位为 $u_A = +100\text{V},\; u_B = -80\text{V},\; u_C = -20\text{V}$，此刻哪两只二极管导通？负载两端瞬时电压 $u_L$ 是多少？",
            r"第（1）问直接套单相桥式 $0.9 U_2$；第（2）问死守三相桥式铁律：<strong>共阴极组选最高电位、共阳极组选最低电位！</strong>",
            [
                r"<strong>第（1）问：</strong><br>$U_L = 0.9 \times 20 = 18\text{V}$；$I_L = \frac{18}{180} = 0.1\text{A} = 100\text{mA}$；<br>每只管子平均电流 $I_D = \frac{1}{2}I_L = 50\text{mA}$；最高反向电压 $U_{RM} = \sqrt{2}\times 20 \approx 28.3\text{V}$。",
                r"<strong>第（2）问（三相桥式瞬时导通分析）：</strong><br>• 上桥共阴极组比较阳极电位：$u_A(+100\text{V}) \gt u_C(-20\text{V}) \gt u_B(-80\text{V})$ → 电位最高的 A 相 <strong>$D_1$ 导通</strong>（把上母线钳在 $+100\text{V}$）！<br>• 下桥共阳极组比较阴极电位：$u_B(-80\text{V})$ 最低 → 电位最低的 B 相 <strong>$D_6$ 导通</strong>（把下母线钳在 $-80\text{V}$）！<br>• 此时负载两端瞬时电压 $u_L = u_A - u_B = 100 - (-80) = 180\text{V}$！",
            ],
            r"注意三相桥式同相上下两管（如 $D_1$ 与 $D_4$）绝对不可能同时导通（否则电源直接短路）！任意时刻必然是一相最高、另一相最低，上下桥各导通 1 只！",
            tag="单相+三相核心题",
        ),
        warn(
            "整流电路常见易错坑",
            [
                r"<strong>三相桥式里的 $U_2$ 指的是“相电压有效值”：</strong>如果题目给的是<strong>线电压有效值 $U_{2L}$</strong>，因为 $U_{2L} = \sqrt{3}U_2$，则 $U_L = 1.35\,U_{2L}$、$U_{RM} = \sqrt{2}\,U_{2L}$！审题一定看清“相电压”还是“线电压”！",
                r"<strong>单相全波（中心抽头 2 管）与单相桥式（4 管）区别：</strong>两者输出均值都是 $0.9 U_2$、每管电流都是 $\frac{1}{2}I_L$，但<strong>全波双管耐压是 $2\sqrt{2}U_2$</strong>，桥式四管耐压只要 $\sqrt{2}U_2$！",
            ],
        ),
        tip(
            "速记口诀",
            r"<strong>“半波零四五，单桥零点九，三桥二点三四（相压）；共阴极选最高，共阳极选最低，三桥耐压根六倍、单管电流三分之一！”</strong>",
        ),
    ),
    section(
        "aeo-ch6-s2",
        "7.3 电容滤波电路与倍压整流电路（光信高频）",
        "必考高频",
        intuition(
            r"零基础直觉：不换高变比变压器，怎么只靠几个二极管和电容就把 $10\text{V}$ 交流电压翻倍甚至翻三倍变成高压直流？",
            [
                p(
                    r"电容像一块能存电压的“充电宝”。<strong>电容滤波</strong>是把一只大电容并联在负载两端，利用“波峰快速充电、波谷缓慢放给负载”把脉动压平，让直流输出从 $0.9 U_2$ 抬高到 $1.2 U_2$；而<strong>倍压整流</strong>更是巧妙地把两只电容像<strong>“电池串联叠罗汉”</strong>一样轮流在正负半周充满 $\sqrt{2}U_2$ 再串联输出，轻松造出 <strong>$2\sqrt{2}U_2$（二倍压）乃至 $n\sqrt{2}U_2$（多倍压）</strong>的高压直流（广泛用于光电倍增管 PMT、激光器高压偏置、电蚊拍）！"
                ),
            ],
        ),
        principle(
            "一、电容滤波三大核心规律与二倍压整流工作原理",
            [
                table(
                    ["电路 / 工况", "输出电压平均值 $U_L$", "电容/二极管核心特征", "适用场合"],
                    [
                        [
                            r"<strong>桥式整流 + 电容滤波（空载 $R_L=\infty$）</strong>",
                            r"<strong>$\sqrt{2}\,U_2 \approx 1.414\,U_2$</strong>",
                            r"无放电回路，稳态电容恒等于峰值 $\sqrt{2}U_2$",
                            r"故障判断标准值（负载脱焊/开路！）",
                        ],
                        [
                            r"<strong>桥式整流 + 电容滤波（正常带载）</strong>",
                            r"<strong>$\approx 1.2\,U_2$</strong>",
                            r"须满足 <strong>$R_L C \ge (3\sim 5)\frac{T}{2}$</strong>；导通角 <strong>$\lt 180^\circ$</strong>、峰值冲击电流极大！",
                            r"中小功率直流电源最主流滤波方式",
                        ],
                        [
                            r"<strong>二倍压整流电路</strong>（2 管 + 2 电容）",
                            r"空载 <strong>$2\sqrt{2}\,U_2$</strong>",
                            r"负半周 $D_1$ 充 $C_1$ 至 $\sqrt{2}U_2$；正半周电源与 $C_1$ 串联经 $D_2$ 充 $C_2$ 至 $2\sqrt{2}U_2$！",
                            r"<strong>高电压、小电流</strong>场合（如光电倍增管高压源、示波管阳极）",
                        ],
                    ],
                ),
                diagram(
                    "二倍压整流电路“叠罗汉”逐半周充放电示意",
                    r"""
                         C1 (充至 √2·U2)       D2
         u_2 (+) ─────────||──────────┬────────►|────────┬───► u_O ≈ 2√2·U2
                                      │                  │
                                     ▲ D1               ═╧═ C2 (充至 2√2·U2)
                                      │                  │
         u_2 (-) ─────────────────────┴──────────────────┴───► GND

   ① 负半周（下正上负）：D1 导通、D2 截止 → u_2 把 C1 充成【左负右正】电压 U_C1 = √2·U2！
   ② 正半周（上正下负）：u_2 (√2·U2) 与 C1 (左负右正 √2·U2) 恰好【同向串联叠加】= 2√2·U2！
      经 D2 导通把 C2 猛冲到【2√2·U2】！（耐压要求：C1 需 > √2·U2，C2 与两管需 > 2√2·U2！）
""",
                    r"<strong>电感滤波 vs 电容滤波对比：</strong>电容滤波适合<strong>负载电阻较大（电流较小）</strong>的场合，负载越重（$R_L$ 越小）电压跌得越狠；<strong>电感滤波</strong>利用电流不能突变，越是大电流（重负载）滤波效果反而越好，且二极管导通角大、无冲击电流！",
                ),
            ],
        ),
        derivation(
            "为什么加入滤波电容后，二极管导通角变小、冲击电流反而暴增？（光信 aeo-s-38 必考原理！）",
            [
                r"没有电容时，整个正半周 $180^\circ$ 内二极管一直导通，电流平缓呈正弦分布，峰值只有平均值的 $\frac{\pi}{2} \approx 1.57$ 倍。",
                r"并联大电容 $C$ 后，在绝大多数时间内电容电压 $u_C \approx 1.2 U_2$ 高于交流瞬时值 $|u_2(t)|$，导致全部整流二极管反偏截止！",
                r"只有在正弦波峰附近 $|u_2(t)| \gt u_C$ 的极窄时间窗口 $\Delta t$（导通角 $\theta \ll 180^\circ$）内，二极管才导通给电容补电。",
                r"根据电荷守恒：极短时间 $\Delta t$ 内充进电容的电荷 $I_{D(\text{冲})}\cdot\Delta t$ 必须等于整个半周期 $T/2$ 流给负载的总电荷 $I_L \cdot \frac{T}{2}$！因为 $\Delta t \ll T/2$，所以瞬间冲击电流 <strong>$I_{D(\text{冲})}$ 高达负载直流电流的数倍甚至十几倍</strong>！且电容 $C$ 越大，$\Delta t$ 越窄、冲击电流越凶猛！",
            ],
        ),
        example(
            "经典例题：电容滤波参数计算、导通角定性分析与二倍压耐压选型",
            r"（1）单相桥式整流电容滤波电路（$f=50\text{Hz}$），$U_2 = 15\text{V}$，负载 $R_L = 150\,\Omega$。正常带载时输出直流电压约多少？若滤波电容 $C$ 增大一倍，则输出电压平均值、纹波系数、二极管导通角和冲击电流峰值分别如何变化？<br>（2）用二倍压整流电路给光电倍增管供电，变压器副边有效值 $U_2 = 100\text{V}$。求空载输出直流电压以及 $C_1, C_2$ 与二极管 $D_1, D_2$ 至少需承受的最高反向电压。",
            r"第（1）问牢记电容滤波“两升两降”效应；第（2）问按二倍压“$C_1$ 扛一倍峰值、$C_2$ 和两管扛两倍峰值”精准核对！",
            [
                r"<strong>第（1）问：</strong><br>• 正常输出直流电压：$U_L \approx 1.2 U_2 = 1.2 \times 15 = 18\text{V}$。<br>• 电容 $C$ 增大一倍后：放电时间常数 $R_L C$ 变大、放电更慢 → <strong>输出电压平均值升高</strong>（更逼近 $\sqrt{2}U_2$），<strong>纹波脉动系数减小</strong>（波形更平）；但同时只在更高更窄的波峰处才导通充电 → <strong>二极管导通角进一步减小</strong>，<strong>瞬间冲击电流峰值进一步增大</strong>！",
                r"<strong>第（2）问（二倍压耐压）：</strong><br>副边峰值 $U_{2m} = \sqrt{2}\times 100 \approx 141.4\text{V}$。<br>• 空载输出直流电压：$U_O = 2\sqrt{2}U_2 \approx 282.8\text{V}$；<br>• 电容 $C_1$ 两端电压为 $\sqrt{2}U_2 \approx 141.4\text{V}$（耐压须 $\gt 142\text{V}$）；<br>• 电容 $C_2$ 两端电压及 $D_1, D_2$ 截止时承受的最高反向电压均为 <strong>$2\sqrt{2}U_2 \approx 282.8\text{V}$</strong>（耐压须 $\gt 283\text{V}$，工程选 $\ge 400\text{V}$）！",
            ],
            r"如果题目把“电容滤波”换成<strong>“$\pi$ 型 RC 滤波”</strong>或<strong>“复式 LC 滤波”</strong>，可同时大幅降低纹波，其中 RC $\pi$ 型适合小电流、LC $\pi$ 型适合大电流！",
            tag="光信高频综合",
        ),
        warn(
            "滤波与倍压电路三大易错坑",
            [
                r"<strong>误以为电容越大越好毫无缺点：</strong>电容越大，二极管导通角越窄、开机浪涌与稳态冲击电流越大，极易烧管！一般取 $R_L C = (3\sim 5)\frac{T}{2}$ 即可。",
                r"<strong>倍压整流绝不能带重负载（大电流）：</strong>一旦负载电流较大，串联电容迅速放空，输出电压立刻暴跌、脉动剧增——倍压整流只适用于<strong>高压小电流</strong>场景！",
            ],
        ),
        tip(
            "速记口诀",
            r"<strong>“电容滤波一点二，空载峰值根号二；电容越大波越平，导通角窄冲击猛；二倍压出二根二，高压小流专供管！”</strong>",
        ),
    ),
    section(
        "aeo-ch6-s3",
        "7.4 稳压管稳压电路：性能指标与限流电阻 $R$ 极值设计（必考大题）",
        "必考大题",
        intuition(
            r"零基础直觉：稳压管稳压电路就只有一只电阻 $R$ 和一只稳压管 $D_Z$，为什么考题专爱考“求限流电阻 $R$ 的合理取值范围”？",
            [
                p(
                    r"因为电网电压 $U_I$ 会上下波动（比如 $\pm 10\%$），负载电流 $I_L$ 也会忽大忽小（比如空载 $0\text{mA}$ 到满载 $20\text{mA}$）！限流电阻 $R$ 就像给稳压管配的“安全阀”：<br>• 如果 $R$ 选得<strong>太小</strong>：在电网最高、负载最轻（没人分流！）的最惨时刻，巨额电流全冲进稳压管，超过 $I_{Z\max}$ 瞬间把管子<strong>烧毁</strong>！<br>• 如果 $R$ 选得<strong>太大</strong>：在电网最低、负载最重（负载把电流几乎全抢光！）的最惨时刻，留给稳压管的电流跌破 $I_{Z\min}$，管子退出击穿区<strong>失去稳压能力</strong>！<br>所以 $R$ 必须精准卡在 <strong>$[R_{\min},\; R_{\max}]$</strong> 的安全窗口里！"
                ),
            ],
        ),
        formula(
            "稳压管稳压两大性能指标与限流电阻 $R$ 极值设计公式（光信 aeo-s-40 必考大题！）",
            [
                ul(
                    [
                        r"<strong>1. 稳压系数 $S_r$（越小稳压越好，衡量电网波动影响）：</strong>$$S_r = \left.\frac{\Delta U_O / U_O}{\Delta U_I / U_I}\right|_{R_L=\text{const}} \approx \frac{r_z}{R}\cdot\frac{U_I}{U_O}$$",
                        r"<strong>2. 输出电阻 $R_o$（越小带载越好，衡量负载波动影响）：</strong>$$R_o = \left.\frac{\Delta U_O}{\Delta I_O}\right|_{U_I=\text{const}} = r_z \parallel R \approx r_z$$（$r_z$ 是稳压管反向击穿区动态电阻，通常只有几欧到十几欧！）",
                        r"<strong>3. 限流电阻 $R$ 允许取值范围（重中之重！全书最稳拿分大题）：</strong>$$R_{\min} = \frac{U_{I\max} - U_Z}{I_{Z\max} + I_{L\min}} \;\le\; R \;\le\; R_{\max} = \frac{U_{I\min} - U_Z}{I_{Z\min} + I_{L\max}}$$",
                    ]
                ),
            ],
        ),
        derivation(
            r"不用死记硬背！两分钟从 KCL 和最恶劣工况自己推导出 $R_{\min}$ 与 $R_{\max}$",
            [
                r"写出限流电阻 $R$ 上总电流的唯一恒等式（电阻 $R$ 吃掉电压 $U_I - U_Z$，流过的总电流分给稳压管 $I_Z$ 和负载 $I_L$）：$$I_R = \frac{U_I - U_Z}{R} = I_Z + I_L \implies I_Z = \frac{U_I - U_Z}{R} - I_L$$",
                r"<strong>极端工况 1（防烧管：$I_Z$ 什么时候最大？）：</strong>看上式，当分子 $U_I$ <strong>最大（$U_{I\max}$）</strong>且减数 $I_L$ <strong>最小（$I_{L\min}$）</strong>时，$I_Z$ 飙到最高峰！必须强令这个最大值不超过 $I_{Z\max}$：$$\frac{U_{I\max} - U_Z}{R} - I_{L\min} \le I_{Z\max} \implies R \ge \frac{U_{I\max} - U_Z}{I_{Z\max} + I_{L\min}} = R_{\min}$$",
                r"<strong>极端工况 2（防失稳：$I_Z$ 什么时候最小？）：</strong>当分子 $U_I$ <strong>最小（$U_{I\min}$）</strong>且减数 $I_L$ <strong>最大（$I_{L\max}$）</strong>时，$I_Z$ 跌到最低谷！必须强令这个最小值不低于 $I_{Z\min}$：$$\frac{U_{I\min} - U_Z}{R} - I_{L\max} \ge I_{Z\min} \implies R \le \frac{U_{I\min} - U_Z}{I_{Z\min} + I_{L\max}} = R_{\max}$$",
                r"<strong>极端隐含条件检查：</strong>如果算出来 $R_{\min} \gt R_{\max}$（无解！），说明这只稳压管的 $I_{Z\max}$ 太小或者输入电压波动太大，该稳压管无法满足要求，必须换更大功率稳压管或改用串联型稳压电路！",
            ],
        ),
        example(
            "经典例题：稳压管稳压电路全套设计（光信第 7 章课件核心题 aeo-s-40 同源）",
            r"设计一只稳压管稳压电路：要求输出稳定电压 $U_O = U_Z = 6\text{V}$，负载电流变化范围 $I_L = 0 \sim 20\text{mA}$；输入直流电压标称 $U_I = 12\text{V}$，允许电网波动 $\pm 10\%$。选用稳压管参数：$U_Z = 6\text{V}$，$I_{Z\min} = 5\text{mA}$，$I_{Z\max} = 40\text{mA}$，动态电阻 $r_z = 10\,\Omega$。<br>（1）计算限流电阻 $R$ 的合理取值范围 $[R_{\min},\; R_{\max}]$；<br>（2）若从中选定标准电阻 $R = 180\,\Omega$，计算此时稳压系数 $S_r$、输出电阻 $R_o$ 及电阻 $R$ 至少需选多大额定功率 $P_R$。",
            r"先算清输入电压上下限 $U_{I\max}=13.2\text{V}, U_{I\min}=10.8\text{V}$，再严格配对：<strong>高入配小负载（防烧管求 $R_{\min}$），低入配大负载（防失稳求 $R_{\max}$）！</strong>",
            [
                r"<strong>步骤 1（定输入电压波动边界）：</strong><br>$U_{I\max} = 12\times (1 + 10\%) = 13.2\text{V}$；<br>$U_{I\min} = 12\times (1 - 10\%) = 10.8\text{V}$。",
                r"<strong>步骤 2（算 $R_{\min}$ 与 $R_{\max}$）：</strong><br>• 防烧管下限（$U_{I\max}=13.2\text{V}, I_{L\min}=0$）：$$R_{\min} = \frac{13.2 - 6}{40\text{mA} + 0} = \frac{7.2\text{V}}{40\text{mA}} = 180\,\Omega$$<br>• 防失稳上限（$U_{I\min}=10.8\text{V}, I_{L\max}=20\text{mA}$）：$$R_{\max} = \frac{10.8 - 6}{5\text{mA} + 20\text{mA}} = \frac{4.8\text{V}}{25\text{mA}} = 192\,\Omega$$<br>因此限流电阻必须满足：<strong>$180\,\Omega \le R \le 192\,\Omega$</strong>！",
                r"<strong>步骤 3（选 $R=180\,\Omega$ 算 $S_r, R_o$ 与电阻功率）：</strong><br>• 稳压系数：$S_r \approx \frac{r_z}{R}\cdot\frac{U_I}{U_O} = \frac{10}{180}\times\frac{12}{6} = \frac{1}{9} \approx 0.111$；<br>• 输出电阻：$R_o = r_z \parallel R = 10 \parallel 180 \approx 9.47\,\Omega$；<br>• 电阻最大功耗（出现在 $U_{I\max} = 13.2\text{V}$ 时）：$$P_{R\max} = \frac{(U_{I\max} - U_Z)^2}{R} = \frac{7.2^2}{180} = 0.288\text{W}$$（工程选额定功率 $\ge 0.5\text{W}$ 的电阻！）。",
            ],
            r"核验反向计算：选 $R=180\,\Omega$ 时，最恶劣上限电流 $I_Z = \frac{13.2-6}{180}-0 = 40\text{mA} \le I_{Z\max}$；最恶劣下限电流 $I_Z = \frac{10.8-6}{180}-20\text{mA} = 26.7-20 = 6.7\text{mA} \ge I_{Z\min}(5\text{mA})$，两端全在安全区内！",
            tag="光信必考设计大题",
        ),
        warn(
            "限流电阻设计三大高发错误",
            [
                r"<strong>把 $I_{L\min}$ 和 $I_{L\max}$ 配反了：</strong>绝不要配成“高入配大负载”！记住：<strong>负载电流越小，抢走的电流越少，全灌进稳压管越容易烧管</strong> → 所以防烧管（$R_{\min}$）一定是 <strong>$U_{I\max}$ 配 $I_{L\min}$</strong>！",
                r"<strong>漏看“允许空载”隐藏条件：</strong>如果题干写“负载可能断开”或“负载电流 $0\sim 20\text{mA}$”，则 $I_{L\min} = 0$！如果题干给的是负载电阻范围 $R_L \in [300\,\Omega, 600\,\Omega]$，记得 $I_{L\min} = U_Z/R_{L\max}$、$I_{L\max} = U_Z/R_{L\min}$！",
                r"<strong>算电阻功耗误用标称 $U_I$：</strong>计算电阻额定功率必须用最恶劣高压 <strong>$U_{I\max}$</strong>！",
            ],
        ),
        tip(
            "速记口诀",
            r"<strong>“求 $R_{\min}$ 防烧管：高入小载配大 $I_Z$；求 $R_{\max}$ 防失稳：低入大载配小 $I_Z$；稳压系数 $r_z/R$ 乘压比，输出电阻约 $r_z$！”</strong>",
        ),
    ),
    _retag(AE_CH7_SECTIONS[3], "aeo-ch6-s4", "7.5 串联型稳压电路与 W7800 / W117 集成稳压器", "高频大题"),
]
