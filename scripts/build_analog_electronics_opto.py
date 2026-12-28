#!/usr/bin/env python3
"""
Build `public/data/subjects/analog-electronics-opto.json`
Subject: 模拟电子技术（光信） — 人工智能与低空技术学院 · 光电信息科学与工程（大二上）

Strictly aligned with the 7-chapter / 19-deck Optoelectronic Information syllabus:
  Ch 1 (0): 常用半导体器件（含 1.3.6 光电三极管、齐纳/雪崩、结电容、二极管/稳压管、BJT、FET）
  Ch 2 (1): 基本放大电路（含性能指标、直/交流通路与微变等效、稳 Q、共集共基、FET 放大、复合管/派生）
  Ch 3 (2): 集成运算放大电路（含光电耦合、零漂与差分、互补输出级 OTL/OCL、镜像/比例/微电流源/威尔逊电流源、有源负载与 F007）
  Ch 4 (3): 放大电路中的反馈（含瞬时极性、四种组态、方块图、深度负反馈、性能影响、自激振荡与 f0/fc 稳定性）
  Ch 5 (4): 信号的运算和处理（含比例/T形/加减/差分/积分微分、对数指数乘除、模拟乘法器及其乘方/除法/开方）
  Ch 6 (5): 波形的发生和信号的转换（含 RC/LC 振荡、单限/滞回/窗口比较器、矩形/三角/锯齿波、V-I/I-V、精密整流、V-F 转换）
  Ch 7 (6): 直流电源（含单相桥式/三相整流、电容滤波与倍压整流、稳压管稳压与参数选择、串联稳压与 W7800/W117 三端稳压）
"""

from __future__ import annotations

import copy
import json
import re
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
AE_SRC_PATH = ROOT / "public" / "data" / "subjects" / "analog-electronics.json"
OUT_PATH = ROOT / "public" / "data" / "subjects" / "analog-electronics-opto.json"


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
            "title": "常用半导体器件",
            "summary": "掌握本征/杂质半导体、PN 结单向导电性与击穿/电容效应、二极管折线化与微变等效模型、稳压管稳压判别、BJT 放大条件与光电三极管，以及 JFET 与增强/耗尽型 MOSFET 的工作区与特性曲线。",
            "focus": [
                "本征半导体靠自由电子与空穴两种载流子导电；N 型（掺五价磷/砷，施主）多子为自由电子，P 型（掺三价硼/镓，受主）多子为空穴；多子取决于掺杂，少子取决于温度。",
                "PN 结正偏导通（耗尽层变窄、多子扩散主导 $I_F$）、反偏截止（耗尽层变宽、少子漂移主导 $I_R$）；室温 $U_T = kT/q \\approx 26\\text{mV}$；反偏时势垒电容 $C_B$ 主导，正偏时扩散电容 $C_D$ 主导。",
                "击穿机理：齐纳击穿（高掺杂、$<4\\text{V}$、负温度系数）与雪崩击穿（低掺杂、$>7\\text{V}$、正温度系数）；电击穿可逆，热击穿烧毁 PN 结。",
                "二极管模型：理想模型（$0\\text{V}$）、恒压降模型（硅 $0.7\\text{V}$、锗 $0.2\\text{V}$）与低频小信号微变电阻 $r_d = U_T / I_D$；温度每升 $1^\\circ\\text{C}$ 硅管正向压降降 $2\\sim 2.5\\text{mV}$，每升 $10^\\circ\\text{C}$ 反向电流翻倍。",
                "稳压管工作于反向击穿区，正常工作必校验 $I_{Z\\min} < I_Z < I_{Z\\max}$（$I_{Z\\max}=P_{ZM}/U_Z$）；若 $I_Z < I_{Z\\min}$ 则按开路分压算 $U_O$。",
                "BJT 放大条件：发射结正偏、集电结反偏；**光电三极管**等效光电二极管 + 三极管，仅引出 C、E 两极，$u_{CE}$ 足够大时 $i_C$ 仅由入射光强 $E$ 控制。",
                "场效应管（FET）为单极型压控器件，输入电阻极高、热稳定性好；增强型 NMOS 恒流区条件：$u_{GS} > U_T$ 且 $u_{DS} \\ge u_{GS} - U_T$（$u_{GD} \\le U_T$）。",
            ],
            "difficult": [
                "多二极管或交流三角/正弦波限幅电路：务必先断开求两端电位差，明确采用理想模型还是 $0.7\\text{V}$ 串联电压源模型，并标清削顶/削底电平。",
                "稳压管带轻载/重载/空载/低压四种工况分析：假设稳压求 $I_Z = I - I_O$，算出负值或小于 $I_{Z\\min}$ 立即说明假设不成立并改按电阻分压计算。",
                "区分增强型 MOSFET（开启电压 $U_T$，$u_{GS}=0$ 无沟道）与耗尽型 MOSFET / JFET（夹断电压 $U_P$，$u_{GS}=0$ 已有导电沟道、饱和漏流 $I_{DSS}$）。",
            ],
            "logic": "本征/杂质半导体 → PN结单向导电/击穿/结电容 → 二极管模型与稳压管 → BJT与光电三极管 → JFET/MOSFET",
            "studySections": [
                {
                    "id": "aeo-ch0-s1",
                    "title": "1.1 半导体基础与 PN 结（击穿与结电容）",
                    "badge": "必考概念",
                    "html": """
<p>半导体导电能力介于导体（$\\rho \\lt 10^{-4}\\,\\Omega\\cdot\\text{cm}$）与绝缘体（$\\rho \\gt 10^{9}\\,\\Omega\\cdot\\text{cm}$）之间，核心特征是<strong>自由电子与空穴两种载流子同时参与导电</strong>。</p>
<div class="sgTableWrap"><table>
<thead><tr><th>类型</th><th>掺杂元素</th><th>多子（决定因素）</th><th>少子（决定因素）</th><th>离子类型</th></tr></thead>
<tbody>
<tr><td><strong>N 型半导体</strong></td><td>五价（磷、砷）</td><td><strong>自由电子</strong>（掺杂浓度）</td><td>空穴（温度/本征激发）</td><td>正施主离子</td></tr>
<tr><td><strong>P 型半导体</strong></td><td>三价（硼、镓）</td><td><strong>空穴</strong>（掺杂浓度）</td><td>自由电子（温度/本征激发）</td><td>负受主离子</td></tr>
</tbody></table></div>
<div class="sgFormula"><strong>PN 结电流方程与关键物理量：</strong><br>
$i = I_S\\left(e^{u/U_T} - 1\\right)$，其中室温（$T=300\\text{K}$）温度电压当量 $U_T = \\frac{kT}{q} \\approx 26\\text{mV}$。</div>
<div class="sgTableWrap"><table>
<thead><tr><th>对比维度</th><th>齐纳击穿</th><th>雪崩击穿</th></tr></thead>
<tbody>
<tr><td>掺杂浓度与耗尽层</td><td><strong>高掺杂</strong>、空间电荷区很窄</td><td><strong>低掺杂</strong>、空间电荷区很宽</td></tr>
<tr><td>击穿电压范围</td><td>低反压（一般 $\\lt 4\\text{V}$ 为主）</td><td>高反压（一般 $\\gt 7\\text{V}$ 为主）</td></tr>
<tr><td>温度系数</td><td><strong>负温度系数</strong>（升温击穿电压降）</td><td><strong>正温度系数</strong>（升温击穿电压升）</td></tr>
</tbody></table></div>
<div class="sgCallout"><strong>PN 结电容效应（高频显著）：</strong>结电容 $C_J = C_B + C_D$。<strong>反偏</strong>时少子极少，<strong>势垒电容 $C_B \\gg C_D$</strong>；<strong>正偏</strong>时耗尽层窄且非平衡少子大增，<strong>扩散电容 $C_D \\gg C_B$</strong>。</div>""",
                },
                {
                    "id": "aeo-ch0-s2",
                    "title": "1.2 半导体二极管等效模型与稳压二极管",
                    "badge": "高频计算",
                    "html": """
<p><strong>二极管结构与应用选型：</strong>点接触型（结面积小、结电容小 → 高频检波/变频）；面接触型（结面积大 → 工频大电流整流）；平面型（用于集成电路制造、高频整流与开关）。</p>
<div class="sgTip"><strong>二极管温度口诀：</strong>硅管温度每升高 $1^\\circ\\text{C}$，正向压降下降 <strong>$2\\sim 2.5\\text{mV}$</strong>；温度每升高 $10^\\circ\\text{C}$，反向饱和电流约<strong>增加一倍</strong>。</div>
<div class="sgTableWrap"><table>
<thead><tr><th>分析模型</th><th>适用场景</th><th>等效关系与核心公式</th></tr></thead>
<tbody>
<tr><td><strong>理想模型</strong></td><td>电源电压远大于 $0.7\\text{V}$ 的定性/粗算</td><td>正偏短路（$U_D=0$），反偏开路</td></tr>
<tr><td><strong>恒压降（串联电压源）模型</strong></td><td>中大信号直流/限幅计算（最常用）</td><td>硅管导通等效 $U_{on}=0.7\\text{V}$（锗 $0.2\\text{V}$）</td></tr>
<tr><td><strong>微变等效电路</strong></td><td>直流偏置叠加低频小信号（如 $10\\text{mV}$）</td><td>先求静态 $I_D$，再算动态电阻 $r_d = \\frac{U_T}{I_D} = \\frac{26\\text{mV}}{I_D}$，交流回路 $i_d = \\frac{u_i}{r_d+R}$</td></tr>
</tbody></table></div>
<div class="sgWarn"><strong>稳压管稳压电路校验三步铁律：</strong>① 先由额定功耗算 $I_{Z\\max}=\\frac{P_{ZM}}{U_Z}$；② 假设稳压成立（$U_O=U_Z$），算总电流 $I=\\frac{U_I-U_Z}{R}$、负载电流 $I_O=\\frac{U_Z}{R_L}$、稳压管电流 $I_Z=I-I_O$；③ 核验 $I_{Z\\min} \\lt I_Z \\lt I_{Z\\max}$。若 $I_Z \\lt I_{Z\\min}$ 或为负，则稳压管<strong>截止不稳压</strong>，输出改按分压 $U_O=\\frac{R_L}{R+R_L}U_I$！</div>""",
                },
                {
                    "id": "aeo-ch0-s3",
                    "title": "1.3 晶体三极管（BJT）与光电三极管",
                    "badge": "光信特色",
                    "html": """
<p>BJT 具有<strong>三个区、三个电极、两个 PN 结</strong>，结构满足：发射区高掺杂、基区很薄且低掺杂、集电区面积大且低掺杂。放大的实质是用微弱的 $i_B$ 控制外部电源 $V_{CC}$ 能量转化为较大的 $i_C$。</p>
<div class="sgTableWrap"><table>
<thead><tr><th>工作状态</th><th>发射结 / 集电结偏置</th><th>典型关系（硅 NPN）</th></tr></thead>
<tbody>
<tr><td><strong>放大区</strong></td><td>发射结<strong>正偏</strong>，集电结<strong>反偏</strong></td><td>$U_{BE}\\approx 0.7\\text{V}$，$i_C=\\beta i_B$，$U_C \\gt U_B \\gt U_E$</td></tr>
<tr><td><strong>饱和区</strong></td><td>发射结<strong>正偏</strong>，集电结<strong>正偏</strong></td><td>$U_{CE}\\approx U_{CES}\\approx 0.3\\text{V}$（硅），$i_C \\lt \\beta i_B$</td></tr>
<tr><td><strong>截止区</strong></td><td>发射结<strong>反偏/零偏</strong>，集电结<strong>反偏</strong></td><td>$i_B=0$，$i_C\\approx I_{CEO}\\approx 0$</td></tr>
</tbody></table></div>
<div class="sgCallout"><strong>1.3.6 光电三极管（光信重点）：</strong>等效为一只光电二极管与一只晶体管相连，通常<strong>仅引出集电极 C 和发射极 E</strong>（基极接收光照）。当 $u_{CE}$ 足够大时，集电极电流 $i_C$ 几乎仅决定于<strong>入射光强 $E$</strong>，实现了“光控电流”且自带电流放大作用。</div>
<p><strong>温度影响：</strong>温度升高时，输入特性曲线<strong>左移</strong>（同 $I_B$ 下 $U_{BE}$ 减小），$\\beta$ 增大、穿透电流 $I_{CEO}$ 显著增大，输出特性曲线整体上移。</p>""",
                },
                {
                    "id": "aeo-ch0-s4",
                    "title": "1.4 场效应管（JFET 与 MOSFET）",
                    "badge": "核心对比",
                    "html": """
<p>场效应管（FET）利用<strong>输入回路的电场效应控制输出电流</strong>，是<strong>单极型、电压控制电流器件</strong>；与 BJT 相比，FET <strong>输入电阻极高</strong>（JFET $\\gt 10^7\\Omega$，MOSFET 可达 $10^9\\sim 10^{15}\\Omega$）、功耗小、热稳定性好、便于集成。</p>
<div class="sgTableWrap"><table>
<thead><tr><th>器件类型</th><th>$u_{GS}=0$ 有无沟道</th><th>关键阈值参数</th><th>恒流区（放大区）条件（N 沟道）</th></tr></thead>
<tbody>
<tr><td><strong>N 沟道 JFET</strong></td><td>有（耗尽型）</td><td>夹断电压 $U_P\\,(U_{GS(off)} \\lt 0)$、$I_{DSS}$</td><td>$U_P \\lt u_{GS} \\le 0$，$u_{GD} = u_{GS}-u_{DS} \\le U_P$</td></tr>
<tr><td><strong>N 沟道增强型 MOSFET</strong></td><td><strong>无</strong>（需感生反型层）</td><td>开启电压 $U_T\\,(U_{GS(th)} \\gt 0)$</td><td>$u_{GS} \\gt U_T$ 且 $u_{DS} \\ge u_{GS}-U_T$（$u_{GD}\\le U_T$）</td></tr>
<tr><td><strong>N 沟道耗尽型 MOSFET</strong></td><td><strong>有</strong>（$\\text{SiO}_2$ 掺正离子）</td><td>夹断电压 $U_P \\lt 0$、$I_{DSS}$</td><td>$u_{GS}$ 可正、可零、可负；$u_{GS} \\gt U_P$ 且 $u_{GD}\\le U_P$</td></tr>
</tbody></table></div>
<div class="sgFormula"><strong>转移特性方程与低频跨导：</strong><br>
JFET / 耗尽型 MOSFET：$i_D = I_{DSS}\\left(1 - \\frac{u_{GS}}{U_P}\\right)^2$；增强型 MOSFET：$i_D = I_{DO}\\left(\\frac{u_{GS}}{U_T}-1\\right)^2$；低频跨导 $g_m = \\left.\\frac{\\Delta i_D}{\\Delta u_{GS}}\\right|_{u_{DS}=\\text{const}}$（单位 $\\text{mS}$）。</div>""",
                },
            ],
        },
        {
            "ch": 1,
            "code": "第2章",
            "title": "基本放大电路",
            "summary": "掌握放大电路四大性能指标（放大倍数、$R_i, R_o$、通频带与非线性失真）、直/交流通路与图解法/h参数微变等效法、分压式静态工作点稳定电路、共集与共基电路、场效应管放大电路及复合管/级联派生电路。",
            "focus": [
                "放大的基本特征是功率放大，本质是能量的控制与转换，必要条件是有源元件，前提是不失真。",
                "输入电阻选型规律：信号源为电压源时 $R_i$ 越大越好（$U_i=\\frac{R_i}{R_s+R_i}U_s$）；信号源为电流源时 $R_i$ 越小越好。输出稳定电压需 $R_o$ 小，输出稳定电流需 $R_o$ 大。",
                "直流通路（电容开路、交流源置零）求静态工作点 $Q(I_{BQ}, I_{CQ}, U_{CEQ})$；交流通路（电容、理想直流源短路）套用简化 h 参数模型（$r_{be} = r_{bb'} + (1+\\beta)\\frac{26\\text{mV}}{I_{EQ}}$）求 $A_u, R_i, R_o$。",
                "分压式射极偏置电路利用 $R_e$ 直流负反馈稳定 $Q$ 点；若不加旁路电容 $C_e$，$A_u=-\\frac{\\beta R_L'}{r_{be}+(1+\\beta)R_e}$ 下降，但 $R_i$ 增大；加 $C_e$ 则恢复高增益。",
                "BJT 三组态对比：共射反相、电压电流皆放大；共集（射随器）同相、$A_u\\approx 1$、高 $R_i$ 低 $R_o$；共基同相、电压放大强、无电流放大、通频带宽。",
                "场效应管共源放大：自给偏压电路仅产生负 $U_{GS}$（只适用需负栅压的管子），分压式偏置可正可负（通用）；$A_u = -g_m(R_d\\parallel R_L)$，$R_i\\approx R_{g3}+(R_{g1}\\parallel R_{g2})$，$R_o\\approx R_d$。",
                "复合管类型由第一只管（主管）决定，两管连接必须有合理电流通路；共射-共基兼顾高增益与宽频带，共集-共基兼顾高输入电阻与宽频带。",
            ],
            "difficult": [
                "NPN 共射失真“截顶饱底”：$Q$ 点偏低（$I_B$ 小）引起截止失真（顶部削平）；$Q$ 点偏高（$I_B$ 大）引起饱和失真（底部削平）。",
                "共集电路输出电阻 $R_o = R_e \\parallel \\frac{r_{be} + R_b\\parallel R_s}{1+\\beta}$，不要忘记把信号源内阻 $R_s$ 折算除以 $(1+\\beta)$。",
                "无输出隔直电容的直接耦合带载电路：$R_L$ 会参与直流通路并改变 $Q$ 点，必须先对集电极回路做戴维南等效再算 $U_{CEQ}$。",
            ],
            "logic": "性能指标定义 → 直/交流通路与微变等效 → 分压稳 Q 与射随/共基 → FET 共源偏置 → 复合管与派生电路",
            "studySections": [
                {
                    "id": "aeo-ch1-s1",
                    "title": "2.1–2.2 放大电路构成与八大性能指标",
                    "badge": "必考基础",
                    "html": """
<p><strong>放大的本质：</strong>用有源元件（BJT/FET）以小信号控制直流电源能量，在<strong>不失真</strong>前提下实现功率放大。</p>
<div class="sgTableWrap"><table>
<thead><tr><th>指标</th><th>定义式</th><th>工程选型要求</th></tr></thead>
<tbody>
<tr><td><strong>四种放大倍数</strong></td><td>$A_{uu}=U_o/U_i$，$A_{ii}=I_o/I_i$，$A_{ui}=U_o/I_i$，$A_{iu}=I_o/U_i$</td><td>对应电压/电流/互阻/互导四种放大器</td></tr>
<tr><td><strong>输入电阻 $R_i$</strong></td><td>$R_i = u_i / i_i$</td><td>电压源输入要求 <strong>$R_i$ 越大越好</strong>；电流源输入要求 <strong>$R_i$ 越小越好</strong></td></tr>
<tr><td><strong>输出电阻 $R_o$</strong></td><td>$R_o = \\left.\\frac{u_o}{i_o}\\right|_{u_s=0, R_L=\\infty}$</td><td>稳定输出电压要求 <strong>$R_o$ 越小越好</strong>；稳定输出电流要求 <strong>$R_o$ 越大越好</strong></td></tr>
<tr><td><strong>通频带与失真</strong></td><td>$f_{bw}=f_H - f_L$；非线性失真系数 $D=\\frac{\\sqrt{U_{o2}^2+U_{o3}^2+\\cdots}}{U_{o1}}$</td><td>低频受耦合/旁路电容限制，高频受结电容限制</td></tr>
<tr><td><strong>最大不失真输出</strong></td><td>有效值 $U_{om}$，峰峰值 $U_{opp}=2\\sqrt{2}\\,U_{om}$；效率 $\\eta=P_{om}/P_V$</td><td>受截止区与饱和区共同制约</td></tr>
</tbody></table></div>""",
                },
                {
                    "id": "aeo-ch1-s2",
                    "title": "2.3 直/交流通路、图解法与简化 h 参数等效模型",
                    "badge": "计算核心",
                    "html": """
<p><strong>静态分析（直流通路）：</strong>交流信号源短路、电容开路，求 $Q(I_{BQ}, I_{CQ}, U_{CEQ})$ 并检查是否满足 $\\beta I_{BQ} \\lt I_{C\\max}=\\frac{V_{CC}-U_{CES}}{R_c}$。</p>
<p><strong>动态分析（交流微变等效法）：</strong>直流电源与大容量电容短路，将 BJT 替换为简化 h 参数模型（忽略 $h_{12}\\lt 10^{-3}$ 和 $h_{22}\\gt 10^5\\Omega$）。</p>
<div class="sgFormula"><strong>基本共射放大电路核心公式：</strong><br>
$r_{be} = r_{bb'} + (1+\\beta)\\frac{U_T}{I_{EQ}} \\approx r_{bb'} + (1+\\beta)\\frac{26\\text{mV}}{I_{EQ}}$<br>
$A_u = -\\frac{\\beta R_L'}{r_{be}}$（$R_L'=R_c\\parallel R_L$），$A_{us}=\\frac{R_i}{R_s+R_i}A_u$，$R_i = R_b \\parallel r_{be}$，$R_o = R_c$</div>
<div class="sgWarn"><strong>h 参数模型三注意：</strong>① $\\beta\\dot{I}_b$ 是受控电流源而非独立源；② 受控源方向由 $\\dot{I}_b$ 决定，不可随意反向；③ 仅适用于<strong>交流小信号</strong>，且参数 $r_{be}$ 直接依赖静态工作点 $I_{EQ}$！</div>""",
                },
                {
                    "id": "aeo-ch1-s3",
                    "title": "2.4–2.5 静态工作点稳定电路与共集/共基组态",
                    "badge": "必考大题",
                    "html": """
<p>固定偏置电路随温度升高导致 $U_{BE}\\downarrow,\\,\\beta\\uparrow,\\,I_{CEO}\\uparrow \\Rightarrow I_C\\uparrow$（$Q$ 上移易饱和失真）。<strong>分压式射极偏置电路</strong>通过 $R_e$ 形成直流负反馈：$T\\uparrow \\Rightarrow I_C\\uparrow \\Rightarrow U_E\\uparrow \\Rightarrow U_{BE}=U_B-U_E\\downarrow \\Rightarrow I_B\\downarrow \\Rightarrow I_C\\downarrow$。</p>
<div class="sgFormula"><strong>分压偏置（无旁路电容 $C_e$）：</strong><br>
$A_u = -\\frac{\\beta R_L'}{r_{be}+(1+\\beta)R_e}$，$R_i = R_{b1}\\parallel R_{b2}\\parallel [r_{be}+(1+\\beta)R_e]$，$R_o = R_c$。<br>
<strong>并联射极旁路电容 $C_e$ 后：</strong>交流通路中 $R_e$ 被短路，既保留了直流稳 $Q$，又恢复了高增益 $A_u = -\\frac{\\beta R_L'}{r_{be}}$！</div>
<div class="sgTableWrap"><table>
<thead><tr><th>基本组态</th><th>相位</th><th>电压 / 电流放大</th><th>$R_i$</th><th>$R_o$</th><th>主要用途</th></tr></thead>
<tbody>
<tr><td><strong>共射（CE）</strong></td><td>反相</td><td>电压、电流均大</td><td>中</td><td>中大（$R_c$）</td><td>电压/功率主放大级</td></tr>
<tr><td><strong>共集（CC / 射随）</strong></td><td>同相</td><td>$A_u\\approx 1$，电流大</td><td><strong>高</strong>：$R_b\\parallel[r_{be}+(1+\\beta)R_L']$</td><td><strong>低</strong>：$R_e\\parallel\\frac{r_{be}+R_b\\parallel R_s}{1+\\beta}$</td><td>输入级、输出级、缓冲隔离</td></tr>
<tr><td><strong>共基（CB）</strong></td><td>同相</td><td>电压大，无电流放大</td><td><strong>低</strong></td><td><strong>高</strong></td><td>高频宽带放大器</td></tr>
</tbody></table></div>""",
                },
                {
                    "id": "aeo-ch1-s4",
                    "title": "2.6–2.7 场效应管放大电路与派生电路",
                    "badge": "高频考点",
                    "html": """
<p><strong>FET 三组态对应 BJT：</strong>共源（CS）↔ 共射（CE），共漏（CD / 源极跟随器）↔ 共集（CC），共栅（CG）↔ 共基（CB）。</p>
<div class="sgTableWrap"><table>
<thead><tr><th>FET 偏置电路</th><th>静态栅源电压 $U_{GS}$</th><th>适用范围</th></tr></thead>
<tbody>
<tr><td><strong>自给偏压电路</strong></td><td>$U_{GS} = -U_S = -I_D R$（恒为负）</td><td>仅适用于需<strong>负 $U_{GS}$</strong> 的管子（如 N 沟道 JFET、耗尽型 MOS）</td></tr>
<tr><td><strong>分压式偏置电路</strong></td><td>$U_{GS} = \\frac{R_{g2}}{R_{g1}+R_{g2}}V_{DD} - I_D R$（可正可负）</td><td>适用于<strong>所有类型</strong>的场效应管（含增强型 MOS）</td></tr>
</tbody></table></div>
<div class="sgFormula"><strong>共源放大电路动态指标（忽略 $r_{ds}$）：</strong><br>
$A_u = -g_m(R_d \\parallel R_L)$，$R_i \\approx R_{g3} + (R_{g1}\\parallel R_{g2})$，$R_o \\approx R_d$。</div>
<div class="sgCallout"><strong>2.7 派生电路三大要点：</strong><br>
1. <strong>复合管（达林顿管）</strong>：等效类型由<strong>第一只管（主管）</strong>决定，两管电极连接必须形成合理电流通路，总 $\\beta \\approx \\beta_1\\beta_2$。<br>
2. <strong>共射-共基</strong>：兼有共射高电压增益 + 共基宽通频带。<br>
3. <strong>共集-共基</strong>：兼有共集高输入电阻 + 共基宽通频带。</div>""",
                },
            ],
        },
        {
            "ch": 2,
            "code": "第3章",
            "title": "集成运算放大电路",
            "summary": "掌握多级放大电路四种耦合方式（含光电耦合）与动态级联分析、零点漂移与长尾式差分放大电路四大接法、直接耦合互补输出级（OTL/OCL 与消交越失真）、各类电流源电路（镜像/比例/微电流/威尔逊/有源负载）及集成运放 F007 内部结构与理想模型。",
            "focus": [
                "多级耦合对比：直接耦合可放大直流/缓变信号且便于集成（但零漂重、$Q$ 点相互牵连）；阻容耦合各级 $Q$ 点独立但不能放直流；变压器耦合可阻抗变换；**光电耦合**核心优势是**强抗干扰与电气隔离**。",
                "多级动态分析原则：后级输入电阻 $R_{i2}$ 是前级负载，前级输出电阻 $R_{o1}$ 是后级信号源内阻，总增益 $A_u = \\prod A_{ui}$。",
                "差分放大电路核心公式：双出 $A_{ud}=-\\frac{\\beta(R_c\\parallel\\frac{R_L}{2})}{R_b+r_{be}}$、$A_{uc}=0$、$R_o=2R_c$；单出 $A_{ud}=\\pm\\frac{\\beta(R_c\\parallel R_L)}{2(R_b+r_{be})}$、$R_o=R_c$；无论单入双入，$R_{id}=2(R_b+r_{be})$。",
                "直接耦合互补输出级（3.2.3）：乙类互补存在交越失真，可用**二极管偏置**或 **$U_{BE}$ 倍增电路**提供微弱静态正偏消除；大功率互补级常用复合管构造等效 NPN/PNP。",
                "集成运放四大组成：输入级（差分放大+恒流源）→ 中间级（共射+有源负载）→ 输出级（互补输出）→ 偏置电路（电流源）。",
                "五大电流源公式：镜像 $I_{C1}\\approx I_R$；比例 $I_{C1}\\approx I_R\\frac{R_{e0}}{R_{e1}}$；微电流源 $I_{C1}\\approx\\frac{U_T}{R_e}\\ln\\frac{I_R}{I_{C1}}$；加射随与威尔逊电流源误差降至 $O(1/\\beta^2)$ 级且温稳性大增。",
                "有源负载差分放大电路通过电流镜将单端输出电流翻倍（$\\Delta i_{C0}=2\\Delta i_{C1}$），使单端输出差模增益达到双端输出水平，同时共模输出仍为 0。",
            ],
            "difficult": [
                "单端输入差分电路信号分解：$u_{id}=u_I$，$u_{ic}=u_I/2$；双端输出时共模被抵消，单端输出时仍需靠长尾电阻 $R_e$ 或恒流源抑制共模。",
                "区分比例电流源（靠 $R_{e0}/R_{e1}$ 线性比例缩放，避免大电阻功耗）与微电流源（利用发射结电压差 $\\Delta U_{BE}=U_T\\ln(I_R/I_{C1})$ 获得微安级极小电流）。",
                "理想运放两大工作区：引入深度负反馈时处于线性区（虚短 $u_P=u_N$、虚断 $i_P=i_N=0$）；开环或正反馈时处于非线性区（比较器，无虚短、仍有虚断）。",
            ],
            "logic": "多级耦合与级联 → 零漂与差分四大接法 → 互补输出级与消交越失真 → 各类电流源与有源负载 → F007与运放模型",
            "studySections": [
                {
                    "id": "aeo-ch2-s1",
                    "title": "3.1 多级放大电路耦合方式与动态分析",
                    "badge": "必考基础",
                    "html": """
<div class="sgTableWrap"><table>
<thead><tr><th>耦合方式</th><th>核心优点</th><th>主要缺点</th></tr></thead>
<tbody>
<tr><td><strong>直接耦合</strong></td><td>无大电容、<strong>便于集成化</strong>；可放大直流与缓变信号</td><td>各级 $Q$ 点相互影响；<strong>零点漂移严重</strong></td></tr>
<tr><td><strong>阻容耦合</strong></td><td>各级 $Q$ 点相互独立；温漂影响小</td><td>不能放大直流/极低频信号；不便于集成</td></tr>
<tr><td><strong>变压器耦合</strong></td><td>可实现<strong>阻抗变换</strong>；各级 $Q$ 点独立</td><td>体积笨重、无法集成、不能放大直流</td></tr>
<tr><td><strong>光电耦合</strong></td><td>输入输出电气隔离、<strong>抗干扰能力极强</strong></td><td>非线性与带宽受光电器件制约</td></tr>
</tbody></table></div>
<div class="sgCallout"><strong>多级动态计算顺序：</strong>从后级往前级逐级计算 $R_{in} \\to A_{u(n-1)}, R_{i(n-1)} \\to \\dots$，牢记<strong>后级输入电阻是前级的负载</strong>，<strong>前级输出电阻是后级的信号源内阻</strong>，总电压放大倍数 $A_u = A_{u1}\\cdot A_{u2}\\cdots A_{un}$。</div>""",
                },
                {
                    "id": "aeo-ch2-s2",
                    "title": "3.2 零点漂移、长尾差分放大与互补输出级",
                    "badge": "必考大题",
                    "html": """
<p><strong>零点漂移：</strong>输入 $u_i=0$ 时输出有缓慢变化的电压（主要因温度变化引起，又称温漂）。差分放大电路利用对称结构抑制共模温漂、放大差模信号。</p>
<div class="sgTableWrap"><table>
<thead><tr><th>输出方式（无论单/双入）</th><th>差模增益 $A_{ud}$</th><th>共模增益 $A_{uc}$</th><th>输入电阻 $R_{id}$</th><th>输出电阻 $R_o$</th></tr></thead>
<tbody>
<tr><td><strong>双端输出</strong></td><td>$-\\frac{\\beta(R_c\\parallel R_L/2)}{R_b+r_{be}}$</td><td><strong>$0$</strong>（$K_{CMR}\\to\\infty$）</td><td>$2(R_b+r_{be})$</td><td><strong>$2R_c$</strong></td></tr>
<tr><td><strong>单端输出</strong></td><td>$\\pm\\frac{\\beta(R_c\\parallel R_L)}{2(R_b+r_{be})}$</td><td>$-\\frac{\\beta(R_c\\parallel R_L)}{R_b+r_{be}+2(1+\\beta)R_e}$</td><td>$2(R_b+r_{be})$</td><td><strong>$R_c$</strong></td></tr>
</tbody></table></div>
<div class="sgTip"><strong>3.2.3 直接耦合互补输出级（OTL / OCL）：</strong><br>
• <strong>OTL</strong>：单电源供电，需大容量输出电容（静态充电至 $V_{CC}/2$）。<br>
• <strong>OCL</strong>：双电源（$\\pm V_{CC}$）供电，无输出电容，理想最大输出功率 $P_{om}=\\frac{V_{CC}^2}{2R_L}$，最高效率 $\\eta_{\\max}=\\frac{\\pi}{4}\\approx 78.5\\%$，单管最大管耗 $P_{T1\\max}\\approx 0.2P_{om}$。<br>
• <strong>消除交越失真：</strong>因发射结死区电压导致过零平区，采用<strong>二极管串联偏置</strong>或可调的 <strong>$U_{BE}$ 倍增电路</strong>使两管静态微导通（甲乙类），交流分析时偏置支路等效为短接点。</div>""",
                },
                {
                    "id": "aeo-ch2-s3",
                    "title": "3.3 集成运放中的五大电流源与有源负载",
                    "badge": "光信高频",
                    "html": """
<p>集成运放（如 F007）由<strong>输入级（差分）+ 中间级（共射）+ 输出级（互补）+ 偏置电路（电流源）</strong>组成。电流源既提供稳定直流偏置，又可作为高交流等效电阻的有源负载。</p>
<div class="sgTableWrap"><table>
<thead><tr><th>电流源类型</th><th>核心输出电流关系</th><th>特点与优势</th></tr></thead>
<tbody>
<tr><td><strong>镜像电流源</strong></td><td>$I_{C1}=\\frac{\\beta}{\\beta+2}I_R\\approx I_R$（$I_R=\\frac{V_{CC}-U_{BE}}{R}$）</td><td>结构最简；小电流时需极大 $R$，大电流时功耗大</td></tr>
<tr><td><strong>比例电流源</strong></td><td>$I_{C1}\\approx I_R\\cdot\\frac{R_{e0}}{R_{e1}}$</td><td>调节发射极电阻比值即可按比例缩放电流，降低 $R$ 功耗</td></tr>
<tr><td><strong>微电流源</strong></td><td>$I_{C1}\\approx\\frac{U_T}{R_e}\\ln\\frac{I_R}{I_{C1}}$</td><td>仅用较小电阻即可获得微安级极小偏置电流，便于集成</td></tr>
<tr><td><strong>加射随 / 威尔逊电流源</strong></td><td>$I_{C1}=\\frac{I_R}{1+2/[\\beta(\\beta+1)]}$；威尔逊 $I_{C2}=\\left(1-\\frac{2}{\\beta^2+2\\beta+2}\\right)I_R$</td><td>大幅削弱 $\\beta$ 有限带来的分流误差，<strong>威尔逊发射极接电流源，温稳性极高</strong></td></tr>
</tbody></table></div>
<div class="sgCallout"><strong>有源负载差分放大电路：</strong>用镜像电流源替代双管集电极电阻，差模信号下 $\\Delta i_{C2}=-\\Delta i_{C1}$、$\\Delta i_{C4}=\\Delta i_{C3}\\approx\\Delta i_{C1}$，合并输出 $\\Delta i_{C0}=\\Delta i_{C4}-\\Delta i_{C2}=2\\Delta i_{C1}$，使<strong>单端输出的差模增益翻倍至双端输出水平</strong>，而共模分量 $\\Delta i_{C0}=0$！</div>""",
                },
            ],
        },
        {
            "ch": 3,
            "code": "第4章",
            "title": "放大电路中的反馈",
            "summary": "掌握反馈基本概念、交/直流反馈与瞬时极性判别法、四种交流负反馈基本组态、方块图与反馈深度 $1+AF$、深度负反馈闭环增益估算、负反馈对放大电路性能的四大影响及引入原则，以及自激振荡原因与稳定性判断。",
            "focus": [
                "反馈判别三步：① 找输出回连输入的通路判有无反馈；② 直流/交流通路判交直流反馈（直流稳 $Q$、交流改动态）；③ **瞬时极性法**判正负反馈（净输入被削弱为负反馈，增强为正反馈）。",
                "四种组态秒判：输出端令 $u_o=0$（交流短接），反馈消失为**电压反馈**，仍存在为**电流反馈**；输入端接不同端子（如基-射、同-反相端）为**串联反馈**，接同一节点为**并联反馈**。",
                "性能改善八字口诀：**串增并减 $R_i$，压降流升 $R_o$**；此外负反馈还可使增益稳定性提高 $(1+AF)$ 倍、通频带展宽 $(1+AF)$ 倍、减小**电路内部**产生的非线性失真。",
                "深度负反馈（$|1+AF|\\gg 1$）实质是忽略净输入量（$X_i'\\approx 0\\Rightarrow X_f\\approx X_i$），先按组态算出对应的源增益 $A_{xf}\\approx 1/F$，再换算电压增益 $A_{uf}$。",
                "引入负反馈一般原则：恒压源（小内阻）→ 串联；恒流源（大内阻）→ 并联；负载需稳压 → 电压反馈；负载需稳流 → 电流反馈。",
                "自激振荡与稳定性（4.6）：平衡条件 $\\dot{A}\\dot{F}=-1$（$|\\dot{A}\\dot{F}|=1$ 且附加相移 $\\varphi_A+\\varphi_F=\\pm(2n+1)\\pi$）；单级（最大 $90^\\circ$）和两级（最大 $180^\\circ$ 时增益为 0）不会自激，**三级及以上易自激**；判断：存在 $f_0$ 且 $f_0 < f_c$ 则起振，$f_0 > f_c$ 则稳定不起振。",
            ],
            "difficult": [
                "串联反馈只提高反馈环内的输入电阻，不影响并接在反馈支路外侧的偏置电阻 $R_b$；负反馈只能抑制**反馈环内部**产生的失真与噪声，对输入端本身混入的失真无效。",
                "电流串联 / 电压并联 / 电流并联三种非电压串联组态在深度负反馈下求 $A_{uf}=u_o/u_i$ 或 $A_{usf}=u_o/u_s$ 时，切忌直接把 $1/F$ 当作电压增益，必须乘/除 $R_L$、$R_s$ 完成量纲转换！",
                "十端子连线设计题（课件 4.3 P12）：先按要求确定所需组态（如电压串联/电流并联）与极性，再把差分对两个集电极中满足负反馈极性的那一端接入输出级。",
            ],
            "logic": "判极性与交直流 → 判四种组态 → 记方块图与性能口诀 → 深度负反馈估算 → 引入原则与自激稳定性",
            "studySections": [
                {
                    "id": "aeo-ch3-s1",
                    "title": "4.1–4.2 反馈判别法与四种基本组态",
                    "badge": "必考大题",
                    "html": """
<div class="sgCallout"><strong>瞬时极性法判正/负反馈五步：</strong>① 设输入端瞬时极性为 $\\oplus$；② 逐级推至输出端（共射/共源/运放反相端<strong>反相</strong>，共集/共基/同相端<strong>同相</strong>）；③ 沿反馈通路推回输入端；④ 反馈信号与输入信号接<strong>相异端子</strong>时：同极性为<strong>负反馈</strong>、反极性为正反馈；接<strong>相同端子</strong>时：反极性为<strong>负反馈</strong>、同极性为正反馈。</div>
<div class="sgTableWrap"><table>
<thead><tr><th>负反馈组态</th><th>转换功能</th><th>稳定对象</th><th>输入电阻 $R_{if}$</th><th>输出电阻 $R_{of}$</th><th>深度估算量纲</th></tr></thead>
<tbody>
<tr><td><strong>电压串联</strong></td><td>电压放大（$U\\to U$）</td><td>稳定 $u_o$</td><td><strong>增大</strong> $(1+AF)$ 倍</td><td><strong>减小</strong>为 $\\frac{1}{1+AF}$</td><td>$A_{uuf}=\\frac{u_o}{u_i}\\approx\\frac{1}{F_{uu}}$</td></tr>
<tr><td><strong>电流串联</strong></td><td>电压转电流（$U\\to I$）</td><td>稳定 $i_o$</td><td><strong>增大</strong> $(1+AF)$ 倍</td><td><strong>增大</strong> $(1+AF)$ 倍</td><td>$A_{iuf}=\\frac{i_o}{u_i}\\approx\\frac{1}{F_{ui}}$</td></tr>
<tr><td><strong>电压并联</strong></td><td>电流转电压（$I\\to U$）</td><td>稳定 $u_o$</td><td><strong>减小</strong>为 $\\frac{1}{1+AF}$</td><td><strong>减小</strong>为 $\\frac{1}{1+AF}$</td><td>$A_{uif}=\\frac{u_o}{i_i}\\approx\\frac{1}{F_{iu}}$</td></tr>
<tr><td><strong>电流并联</strong></td><td>电流放大（$I\\to I$）</td><td>稳定 $i_o$</td><td><strong>减小</strong>为 $\\frac{1}{1+AF}$</td><td><strong>增大</strong> $(1+AF)$ 倍</td><td>$A_{iif}=\\frac{i_o}{i_i}\\approx\\frac{1}{F_{ii}}$</td></tr>
</tbody></table></div>""",
                },
                {
                    "id": "aeo-ch3-s2",
                    "title": "4.3–4.4 方块图、反馈深度与深度负反馈估算",
                    "badge": "必考计算",
                    "html": """
<div class="sgFormula"><strong>闭环增益一般表达式：</strong>$A_f = \\frac{X_o}{X_i} = \\frac{A}{1+AF}$，其中 $1+AF$ 称为<strong>反馈深度</strong>。<br>
• $|1+AF| \\gt 1$：负反馈；$\\quad |1+AF| \\lt 1$：正反馈；$\\quad 1+AF = 0$（即 $AF=-1$）：自激振荡；<br>
• <strong>深度负反馈</strong>（$|1+AF|\\gg 1$）：忽略净输入量 $X_i'\\approx 0$，于是 $X_f \\approx X_i$，$A_f \\approx \\frac{1}{F}$。</div>
<div class="sgTip"><strong>课件 4.3 P3–P4 四大经典估算模板：</strong><br>
1. <strong>电压串联</strong>（双级共射 $R_f$ 接回 $R_{e1}$）：$F_{uu}=\\frac{R_{e1}}{R_{e1}+R_f} \\Rightarrow A_{uf}\\approx 1+\\frac{R_f}{R_{e1}}$。<br>
2. <strong>电流串联</strong>（运放+BJT，$R_3$ 取样 $i_o$ 经 $R_2,R_1$ 分压回反相端）：$F_{ui}=\\frac{U_f}{I_o}=\\frac{R_1R_3}{R_1+R_2+R_3} \\Rightarrow A_{uuf}=\\frac{(R_1+R_2+R_3)R_L}{R_1R_3}$。<br>
3. <strong>电流并联</strong>（双级 BJT，$R_f$ 从 $T_2$ 射极 $R_{e2}$ 接回 $T_1$ 基极）：$F_{ii}=\\frac{R_{e2}}{R_{e2}+R_f} \\Rightarrow A_{iif}\\approx 1+\\frac{R_f}{R_{e2}}$，源电压增益 $A_{usf}\\approx \\left(1+\\frac{R_f}{R_{e2}}\\right)\\frac{R_{c2}\\parallel R_L}{R_s}$。</div>""",
                },
                {
                    "id": "aeo-ch3-s3",
                    "title": "4.5–4.6 性能影响、引入原则与自激振荡稳定性",
                    "badge": "易错排雷",
                    "html": """
<p><strong>引入负反馈的一般原则：</strong>① 稳 $Q$ 点用直流负反馈，改动态用交流负反馈；② 恒压源/小内阻信号源用<strong>串联</strong>，恒流源/大内阻信号源用<strong>并联</strong>；③ 负载需稳压用<strong>电压</strong>，需稳流用<strong>电流</strong>。</p>
<div class="sgWarn"><strong>4.6 自激振荡与稳定性核心结论：</strong><br>
• <strong>产生原因：</strong>低频段（耦合/旁路电容产生超前相移）或高频段（极间电容产生滞后相移）在某频率 $f_0$ 产生 $\\pm 180^\\circ$ 附加相移，负反馈转为正反馈。<br>
• <strong>级数定性规律：</strong>一级放大电路最大附加相移 $90^\\circ$（<strong>不会自激</strong>）；两级最大 $180^\\circ$ 但此时增益为 $0$（<strong>不会自激</strong>）；<strong>三级及以上</strong>可能产生自激振荡。<br>
• <strong>稳定性判据：</strong>设 $f_0$ 为附加相移达 $-180^\\circ$ 时的频率，$f_c$ 为 $|AF|=1$（$0\\text{dB}$）的截止频率——若不存在 $f_0$ 或 <strong>$f_0 \\gt f_c$</strong>，电路<strong>稳定不起振</strong>；若 <strong>$f_0 \\lt f_c$</strong>（在 $f_0$ 处 $|AF|\\gt 1$），电路<strong>自激起振</strong>！</div>""",
                },
            ],
        },
        {
            "ch": 4,
            "code": "第5章",
            "title": "信号的运算和处理",
            "summary": "掌握理想运放线性应用基石（虚短、虚断）、比例（含 T 形网络）/加减/差分与高输入电阻差分电路、积分与实用/逆函数微分电路、对数/指数运算及乘除实现，以及理想模拟乘法器的乘方、除法、开方应用与极性约束。",
            "focus": [
                "理想运放引入深度负反馈后工作在线性区，满足**虚短**（$u_P = u_N$）与**虚断**（$i_P = i_N = 0$）；同相端接地时反相端为“虚地”。",
                "比例与跟随：反相比例 $u_O = -\\frac{R_f}{R_1}u_I$（$R_i=R_1$）；**T 形网络反相比例**可在不选用超大阻值电阻的前提下获得极高增益；同相比例 $u_O = \\left(1+\\frac{R_f}{R_1}\\right)u_I$；电压跟随器 $u_O=u_I$。",
                "加减与差分：反相求和直接叠加；差分比例 $u_O=\\frac{R_f}{R_1}(u_{I2}-u_{I1})$ 缺点是输入电阻小且电阻匹配麻烦，**高输入电阻差分电路（仪表放大器前级）**可克服此缺点。",
                "积分与微分：反相积分 $u_O=-\\frac{1}{RC}\\int u_I\\,\\mathrm{d}t+u_O(0)$（方波→三角波）；基本微分易受高频噪声干扰而自激，实用微分需在输入电容支路串小电阻、反馈电阻并小电容；逆函数型微分将积分器置于反馈通路。",
                "对数与指数运算（5.1.5）：利用二极管或三极管 PN 结指数特性，$u_O = -U_T\\ln\\frac{u_I}{I_S R}$（对数，要求 $u_I > 0$）与 $u_O = -I_S R e^{u_I/U_T}$（指数）；先对数相加/减再指数即可实现乘法/除法。",
                "模拟乘法器（5.2）：理想关系 $u_O = k u_X u_Y$；串联乘方一般不超过 3 级以防误差累积；构成**除法**（乘法器放反馈通路）时 $u_{I2}$ 极性受 $k$ 限制以保证负反馈；构成**开方**时 $u_I$ 与 $k$ 必须异号以保证负反馈！",
            ],
            "difficult": [
                "多级运放级联运算电路（如先反相/差分后求和）：逐级写出输出表达式，注意运放理想输出电阻为 0，后级不会破坏前级虚短，但最后须按 $\\pm U_{OM}$ 检查是否饱和限幅。",
                "含模拟乘法器的除法/开方电路推导：先按负反馈虚短虚断列反相端 KCL 方程（如 $\\frac{u_{I1}}{R_1} + \\frac{k u_O u_{I2}}{R_2} = 0$），再反解 $u_O$ 并检验极性符号确保反馈为负！",
            ],
            "logic": "虚短虚断 → 比例/T形/加减/高阻差分 → 积分与实用/逆函数微分 → 对数/指数运算 → 模拟乘法器乘方/除法/开方",
            "studySections": [
                {
                    "id": "aeo-ch4-s1",
                    "title": "5.1.1–5.1.4 比例、加减、差分与积分/微分运算",
                    "badge": "必考大题",
                    "html": """
<div class="sgTableWrap"><table>
<thead><tr><th>运算电路</th><th>输入-输出关系</th><th>关键特征与注意点</th></tr></thead>
<tbody>
<tr><td><strong>反相比例</strong></td><td>$u_O = -\\frac{R_f}{R_1}u_I$</td><td>反相端虚地，$R_i=R_1$，平衡电阻 $R'=R_1\\parallel R_f$</td></tr>
<tr><td><strong>T 形网络反相比例</strong></td><td>$u_O = -\\frac{R_2+R_4+\\frac{R_2R_4}{R_3}}{R_1}u_I$</td><td>用中小阻值电阻即可实现高输入电阻 + 高增益</td></tr>
<tr><td><strong>同相比例 / 跟随器</strong></td><td>$u_O = \\left(1+\\frac{R_f}{R_1}\\right)u_I$；跟随器 $u_O=u_I$</td><td>输入电阻极高，无虚地，共模输入等于 $u_I$</td></tr>
<tr><td><strong>差分比例</strong></td><td>参数对称时 $u_O=\\frac{R_f}{R_1}(u_{I2}-u_{I1})$</td><td>普通单运放差分输入电阻小，高阻差分前级加同相缓冲</td></tr>
<tr><td><strong>反相积分 / 微分</strong></td><td>积分 $u_O=-\\frac{1}{RC}\\int u_I\\,\\mathrm{d}t$；微分 $u_O=-RC\\frac{\\mathrm{d}u_I}{\\mathrm{d}t}$</td><td>方波积分出三角波；实用微分加限流电阻与消振电容</td></tr>
</tbody></table></div>
<div class="sgTip"><strong>5.1.4 逆函数型微分电路：</strong>将“积分运算电路”放在运放负反馈回路中，利用闭环逆函数原理 $u_O = f^{-1}(u_I)$ 实现更稳定的微分运算。</div>""",
                },
                {
                    "id": "aeo-ch4-s2",
                    "title": "5.1.5–5.1.6 对数、指数运算与乘除法实现",
                    "badge": "光信特色",
                    "html": """
<p>将二极管或共基接法三极管接入理想运放反馈通路或输入通路，利用 PN 结 $i \\approx I_S e^{u/U_T}$ 实现非线性运算：</p>
<div class="sgFormula">• <strong>对数运算（管子在反馈通路）：</strong>$u_O = -U_T \\ln\\frac{u_I}{I_S R}$（须满足 $u_I \\gt 0$，采用三极管可扩大动态范围）；<br>
• <strong>指数运算（管子在输入通路）：</strong>$u_O = -I_S R\\,e^{u_I/U_T}$。<br>
• <strong>乘除法框图：</strong>两路先取对数 $\\to$ 加法器（乘）/ 减法器（除） $\\to$ 指数电路输出。</div>""",
                },
                {
                    "id": "aeo-ch4-s3",
                    "title": "5.2 模拟乘法器及其乘方、除法、开方应用",
                    "badge": "光信高频",
                    "html": """
<p>理想模拟乘法器输出 $u_O = k u_X u_Y$（$k$ 为比例系数，单位 $\\text{V}^{-1}$），按输入 $u_X, u_Y$ 允许的正负极性组合分为单象限、两象限和四象限乘法器。</p>
<div class="sgTableWrap"><table>
<thead><tr><th>运算功能</th><th>电路构成</th><th>表达式与核心约束</th></tr></thead>
<tbody>
<tr><td><strong>乘方运算</strong></td><td>两输入端并联（$u_X=u_Y=u_I$）或级联</td><td>平方 $u_O=ku_I^2$；<strong>串联乘法器不宜超过 3 个</strong>（防误差累积）</td></tr>
<tr><td><strong>除法运算</strong></td><td>乘法器置于运放负反馈支路，$u_Y=u_{I2}, u_X=u_O$</td><td>$u_O = -\\frac{R_2}{k R_1}\\cdot\\frac{u_{I1}}{u_{I2}}$；<strong>$u_{I2}$ 极性受 $k$ 限制</strong>以保证负反馈</td></tr>
<tr><td><strong>开方运算</strong></td><td>乘法器两输入均接 $u_O$ 置于反馈支路</td><td>$u_O = \\pm\\sqrt{-\\frac{R_2}{k R_1}u_I}$；<strong>$u_I$ 与 $k$ 必须异号</strong>（且加二极管防正反馈锁死）</td></tr>
</tbody></table></div>""",
                },
            ],
        },
        {
            "ch": 5,
            "code": "第6章",
            "title": "波形的发生和信号的转换",
            "summary": "掌握正弦波振荡平衡/起振条件与 RC 文氏桥、LC 变压器/电感三点式振荡电路，单限/滞回/窗口电压比较器的三要素分析，矩形波/三角波/锯齿波发生与波形变换电路，以及 V-I/I-V、精密整流与 V-F 信号转换电路。",
            "focus": [
                "正弦波振荡四大组成：放大电路 + 选频网络 + 正反馈网络 + 稳幅环节；平衡条件 $|\\dot{A}\\dot{F}|=1,\\;\\varphi_A+\\varphi_F=2n\\pi$；起振条件 $|\\dot{A}\\dot{F}|>1$。",
                "RC 文氏桥（适用于 $<1\\text{MHz}$）：$f_0=\\frac{1}{2\\pi RC}$，$\\dot{F}(f_0)=\\frac{1}{3}\\angle 0^\\circ$，同相放大起振需 $1+\\frac{R_f}{R_1}>3$（即 $R_f>2R_1$）；LC 振荡（$>1\\text{MHz}$）常用高频 BJT 共基放大，三点式口诀“射同余异”。",
                "电压比较器（运放开环或正反馈，无虚短、有虚断）：分析紧抓三要素——① 高低输出电平 $U_{OH}/U_{OL}$；② 阈值电压 $U_T$（令 $u_P=u_N$ 求解）；③ 跃变方向。",
                "三大比较器对比：单限比较器 1 个阈值；**滞回比较器**引入正反馈有 2 个阈值（回差 $\\Delta U_T=U_{T+}-U_{T-}$），抗干扰强、翻转快，加 $U_{REF}$ 可左右平移；**窗口比较器**用两只运放形成双阈值，输入单调变化时输出跃变两次。",
                "非正弦波发生：矩形波利用滞回比较器 + RC 充放电（$T=2R_3C\\ln\\left(1+\\frac{2R_1}{R_2}\\right)$，双二极管支路可调占空比）；三角波由滞回比较器 + 积分器首尾相接而成；锯齿波通过充放电时间常数不等（$R_W$ 上小下大）实现。",
                "信号转换（6.4 光信必看）：V-I 转换（负载浮地/接地）、I-V 转换（要求 $R_s \\gg R_{if}$）；**精密整流电路**利用运放消除二极管死区，可整流毫伏级微弱交流信号；**V-F 转换（压控振荡）**含电荷平衡式与复位式，将直流电压线性转为频率。",
            ],
            "difficult": [
                "滞回比较器波形题（课件例 7.2.2）：$u_I$ 在上下阈值 $(-3\\text{V}, +3\\text{V})$ 之间波动时，输出**严格保持原电平不变**，绝不随意翻转！",
                "波形变换对应关系：积分（方波→三角波）、微分（三角波→方波）、电压比较器（正弦波→矩形波）、模拟乘法器（正弦波→二倍频）。",
                "精密半波/全波整流中，二极管接在运放反馈环内，分析时务必按 $u_I>0$ 和 $u_I<0$ 分别判定哪只二极管导通、运放是否仍处于深度负反馈虚地状态。",
            ],
            "logic": "正弦振荡（RC/LC） → 三类电压比较器 → 矩形/三角/锯齿波与波形变换 → V-I/I-V、精密整流与 V-F 转换",
            "studySections": [
                {
                    "id": "aeo-ch5-s1",
                    "title": "6.1 正弦波振荡电路（RC 桥式与 LC 振荡）",
                    "badge": "必考大题",
                    "html": """
<div class="sgFormula"><strong>正弦波振荡条件：</strong>平衡条件 $\\dot{A}\\dot{F}=1$（$|\\dot{A}\\dot{F}|=1$ 且 $\\varphi_A+\\varphi_F=2n\\pi$）；起振条件 $|\\dot{A}\\dot{F}| \\gt 1$。</div>
<div class="sgTableWrap"><table>
<thead><tr><th>类型与频段</th><th>选频与频率公式</th><th>放大级与核心特性</th></tr></thead>
<tbody>
<tr><td><strong>RC 桥式（文氏桥）</strong><br>（$\\lt 1\\text{MHz}$）</td><td>$f_0=\\frac{1}{2\\pi RC}$，$\\dot{F}(f_0)=\\frac{1}{3}\\angle 0^\\circ$</td><td>选用电压串联负反馈（同相比例，高 $R_i$ 低 $R_o$），起振需 $A_u=1+\\frac{R_f}{R_1}\\gt 3$，常加负温度系数热敏电阻稳幅</td></tr>
<tr><td><strong>LC 谐振回路</strong><br>（$\\gt 1\\text{MHz}$）</td><td>$f_0=\\frac{1}{2\\pi\\sqrt{LC}}$；低频感性、高频容性、谐振纯阻性最大</td><td>集成运放带宽窄，故常采用<strong>高频 BJT 共基极</strong>放大器；变压器反馈波形好但耦合松，电感三点式振幅大但谐波多</td></tr>
<tr><td><strong>石英晶体振荡器</strong></td><td>等效高 $Q$ 值 LC 回路</td><td><strong>频率稳定度极高</strong></td></tr>
</tbody></table></div>
<div class="sgTip"><strong>判断电路能否正弦振荡四步检查：</strong>① 四大组成部分是否齐全；② 放大电路直流偏置能否正常工作；③ 瞬时极性法检查是否满足相位条件（正反馈）；④ 核对是否满足起振幅值条件。</div>""",
                },
                {
                    "id": "aeo-ch5-s2",
                    "title": "6.2 电压比较器（单限、滞回与窗口比较器）",
                    "badge": "必考大题",
                    "html": """
<p>比较器工作在<strong>开环或正反馈</strong>（非线性区），运放<strong>无虚短、仍有虚断</strong>，分析紧扣三要素：<strong>输出电平 $U_{OH}/U_{OL}$、阈值电压 $U_T$（令 $u_P=u_N$）、跃变方向</strong>。</p>
<div class="sgTableWrap"><table>
<thead><tr><th>比较器类型</th><th>阈值个数与特性</th><th>核心优势与电路技巧</th></tr></thead>
<tbody>
<tr><td><strong>单限比较器</strong></td><td>1 个阈值 $U_T$（过零为 $U_T=0$）</td><td>输出端加双向稳压管可定 $U_{OH}/U_{OL}$；<strong>将稳压管接在反馈通路中</strong>可使运放净输入近似为 0、保护输入级且转换快</td></tr>
<tr><td><strong>滞回比较器</strong></td><td>2 个阈值 $U_{T+}, U_{T-}$（$u_I$ 增/减跃变点不同）</td><td>具有<strong>回差电压 $\\Delta U_T$，抗干扰能力强</strong>，正反馈加快翻转；在 $R_1$ 接地端加 $U_{REF}$ 可左右平移传输特性</td></tr>
<tr><td><strong>窗口比较器</strong></td><td>2 个阈值 $U_{RL}, U_{RH}$（双运放）</td><td>$u_I$ 单调变化时输出<strong>跃变两次</strong>，常用于电压上下限越界检测</td></tr>
</tbody></table></div>""",
                },
                {
                    "id": "aeo-ch5-s3",
                    "title": "6.3–6.4 非正弦波发生、波形变换与信号转换",
                    "badge": "光信必看",
                    "html": """
<div class="sgFormula"><strong>矩形波振荡周期（一阶 RC 三要素公式 $u_C(t)=U_C(\\infty)+[U_C(0_+)-U_C(\\infty)]e^{-t/\\tau}$）：</strong><br>
对称滞回比较器（$U_T=\\pm\\frac{R_1}{R_1+R_2}U_Z$）配合 $R_3 C$ 充放电：$T = 2R_3C\\ln\\left(1+\\frac{2R_1}{R_2}\\right)$。</div>
<p><strong>三角波与锯齿波：</strong>滞回比较器 + 积分电路首尾相连组成三角波发生器（$T = 4R_3C\\frac{R_1}{R_2}$）；利用二极管与电位器 $R_W$（上小下大）分离充放电路径，使正反向积分斜率不等，即得<strong>锯齿波</strong>。</p>
<div class="sgCallout"><strong>6.4 三大信号转换电路：</strong><br>
1. <strong>V-I / I-V 转换：</strong>电流-电压转换要求信号源内阻 $R_s \\gg R_{if}$，转换精度越高。<br>
2. <strong>精密整流电路（半波 / 全波）：</strong>将二极管置于运放反馈环内，消除 $0.7\\text{V}$ 死区压降，能精确整流<strong>微弱交流电压</strong>。<br>
3. <strong>V-F 转换（压控振荡）：</strong>含<strong>电荷平衡式</strong>与<strong>复位式</strong>两种，将输入直流电压转换为<strong>频率与输入电压成正比</strong>的脉冲输出。</div>""",
                },
            ],
        },
        {
            "ch": 6,
            "code": "第7章",
            "title": "直流电源",
            "summary": "掌握直流电源四大组成部分、单相半波/桥式/三相整流与选管参数、电容滤波电路（空载/有载估算与冲击电流）及倍压整流、稳压管稳压电路原理/指标（$S_r, R_o$）与限流电阻参数选择，以及串联型稳压电路与 W7800/W117 三端集成稳压器应用。",
            "focus": [
                "直流电源四环节：电源变压器（降压 $u_1\\to u_2$）→ 整流电路（交流变脉动直流 $u_3$）→ 滤波电路（脉动变平滑 $u_4$）→ 稳压电路（抑制电网波动与负载变化，输出稳定 $u_O$）。",
                "单相桥式整流（纯电阻负载）：$U_L = 0.9 U_2$，$I_L = 0.9 U_2 / R_L$，每只二极管平均电流 $I_D = \\frac{1}{2}I_L$，承受最大反向电压 $U_{RM} = \\sqrt{2} U_2$；三相桥式遵循“共阴极阳极高导通，共阳极阴极低导通”。",
                "电容滤波电路：空载（$R_L=\\infty$）$U_L = \\sqrt{2}U_2$；接负载且 $R_LC \\ge (3\\sim 5)\\frac{T}{2}$ 时近似估算 **$U_L \\approx 1.2 U_2$**；电容滤波使均值升高、脉动减小，但**二极管导通角减小（$<180^\\circ$）、瞬时冲击电流 $i_D$ 极大**。",
                "倍压整流电路：利用二极管与电容交替充放电，可在不提高变压器副边电压下获得 $2\\sqrt{2}U_2$ 或多倍直流高压（适合高压小电流负载）。",
                "稳压管稳压电路：稳压系数 $S_r = \\frac{\\Delta U_O/U_O}{\\Delta U_I/U_I}\\approx\\frac{r_z}{R}\\cdot\\frac{U_I}{U_O}$（越小越好），输出电阻 $R_o = r_z\\parallel R\\approx r_z$；限流电阻 $R$ 必须同时满足 $R_{\\min} < R < R_{\\max}$。",
                "串联型线性稳压电路：基本调整管输出 $U_O = U_Z - U_{BE}$（需 $U_I \\ge U_O + U_{CES}$）；带放大环节串联稳压由**调整管、基准电压、采样电路、比较放大电路**四部分组成，输出 $U_O = \\frac{R_1+R_2}{R_2}U_Z$（或含电位器可调范围）。",
                "三端集成稳压器（W7800 / W117）：$C_i$（$<1\\mu\\text{F}$）抵消长输入线电感防自激；$C_o$ 消除高频噪声；$C_o$ 较大时需反并**保护二极管**防止输入短路时电容反灌烧毁稳压器。",
            ],
            "difficult": [
                "单相桥式整流加电容滤波后，二极管选型务必留足余量：最大反压仍为 $\\sqrt{2}U_2$（若副边波动 $+10\\%$ 则按 $1.1\\sqrt{2}U_2$），且瞬时浪涌电流远大于平均电流。",
                "稳压管限流电阻 $R$ 的上下限最易写反：$R_{\\max}$ 对应**输入最低且负载电流最大**（保证 $I_Z \\ge I_{Z\\min}$），$R_{\\min}$ 对应**输入最高且负载电流最小**（保证 $I_Z \\le I_{Z\\max}$）！",
                "W78xx 扩压电路不要漏掉静态工作电流 $I_Q$ 对调节电阻的影响（或用理想运放缓冲消除 $I_Q$ 误差），LM317/W117 基准电压 $U_{REF}=1.25\\text{V}$ 位于输出端与调整端之间。",
            ],
            "logic": "四环节框图 → 桥式/三相整流与选管 → 电容滤波与倍压 → 稳压管指标与 R 选值 → 串联稳压与 W7800/W117",
            "studySections": [
                {
                    "id": "aeo-ch6-s1",
                    "title": "7.1–7.2 直流电源组成与单相桥式/三相整流电路",
                    "badge": "必考计算",
                    "html": """
<p><strong>直流电源完整链路：</strong>电网交流 $u_1 \\to$ <strong>电源变压器</strong>（$u_2$） $\\to$ <strong>整流电路</strong>（脉动直流 $u_3$） $\\to$ <strong>滤波电路</strong>（平滑直流 $u_4$） $\\to$ <strong>稳压电路</strong>（稳定 $u_O$）。</p>
<div class="sgTableWrap"><table>
<thead><tr><th>整流电路（纯阻负载）</th><th>输出电压平均值 $U_L$</th><th>单管平均电流 $I_D$</th><th>单管最大反压 $U_{RM}$</th><th>工作特征</th></tr></thead>
<tbody>
<tr><td><strong>单相半波整流</strong></td><td>$0.45\\,U_2$</td><td>$I_L$</td><td>$\\sqrt{2}\\,U_2$</td><td>脉动大、效率低</td></tr>
<tr><td><strong>单相桥式整流</strong></td><td><strong>$0.9\\,U_2$</strong></td><td><strong>$\\frac{1}{2}I_L$</strong></td><td><strong>$\\sqrt{2}\\,U_2$</strong></td><td>正半周 $D_1,D_3$ 导通，负半周 $D_2,D_4$ 导通</td></tr>
<tr><td><strong>三相桥式整流</strong></td><td>$2.34\\,U_2$</td><td>$\\frac{1}{3}I_L$</td><td>$\\sqrt{6}\\,U_2$</td><td>共阴极阳极高导通，共阳极阴极低导通</td></tr>
</tbody></table></div>""",
                },
                {
                    "id": "aeo-ch6-s2",
                    "title": "7.3 电容滤波电路与倍压整流电路",
                    "badge": "必考高频",
                    "html": """
<div class="sgFormula"><strong>单相桥式整流 + 电容滤波估算公式：</strong><br>
• 空载（$R_L=\\infty$）：无放电回路，$U_L = U_C = \\sqrt{2}\\,U_2 \\approx 1.414\\,U_2$；<br>
• 接负载且满足 $R_LC \\ge (3\\sim 5)\\frac{T}{2}$：工程近似 <strong>$U_L \\approx 1.2\\,U_2$</strong>（$T$ 为电源周期，$50\\text{Hz}$ 时 $T=20\\text{ms}$）。</div>
<div class="sgWarn"><strong>电容滤波三大核心特征：</strong>① 接入滤波电容后，输出均值升高、脉动系数减小；② <strong>二极管导通角显著减小（$\\lt 180^\\circ$）</strong>，导通时间越短，<strong>流过二极管的瞬时冲击电流 $i_D$ 峰值越大</strong>；③ 负载电流越大（$R_L$ 越小），输出电压均值越低、脉动越大。</div>
<p><strong>7.3.2 倍压整流：</strong>利用两只或更多二极管与电容交替充放电，可在高电压、小电流场合输出 $2\\sqrt{2}U_2$ 或多倍直流电压。</p>""",
                },
                {
                    "id": "aeo-ch6-s3",
                    "title": "7.4 稳压管稳压电路：性能指标与限流电阻 R 选值",
                    "badge": "必考大题",
                    "html": """
<div class="sgFormula"><strong>核心性能指标（越小越好）：</strong><br>
• <strong>稳压系数：</strong>$S_r = \\left.\\frac{\\Delta U_O / U_O}{\\Delta U_I / U_I}\\right|_{R_L=\\text{const}} \\approx \\frac{r_z}{R}\\cdot\\frac{U_I}{U_O}$<br>
• <strong>输出电阻：</strong>$R_o = \\left.\\frac{\\Delta U_O}{\\Delta I_O}\\right|_{U_I=\\text{const}} = r_z \\parallel R \\approx r_z$</div>
<div class="sgWarn"><strong>限流电阻 $R$ 的极限选值公式（最易考！）：</strong><br>
$$R_{\\min} = \\frac{U_{I\\max} - U_Z}{I_{Z\\max} + I_{L\\min}} \\;\\lt\\; R \\;\\lt\\; R_{\\max} = \\frac{U_{I\\min} - U_Z}{I_{Z\\min} + I_{L\\max}}$$<br>
记忆技巧：<strong>最坏过流</strong>（最高输入、最小负载）定下限 $R_{\\min}$；<strong>最坏欠流</strong>（最低输入、最大负载）定上限 $R_{\\max}$！</div>""",
                },
                {
                    "id": "aeo-ch6-s4",
                    "title": "7.5 串联型稳压电路与 W7800 / W117 集成稳压器",
                    "badge": "高频大题",
                    "html": """
<p><strong>基本调整管电路：</strong>用射极跟随器扩流，$U_O = U_Z - U_{BE}$，调整管工作在放大区的条件为 <strong>$U_I \\ge U_O + U_{CES}$</strong>。</p>
<p><strong>带放大环节串联型稳压电路四大组成：</strong>① 调整管（与负载串联、工作在线性区）；② 基准电压电路；③ 输出电压采样电路；④ 比较放大电路（本质是<strong>电压串联负反馈</strong>）。</p>
<div class="sgFormula"><strong>输出电压调节公式：</strong>$U_O = \\left(1 + \\frac{R_1}{R_2}\\right)U_Z$（滑片移动时可由 $R_1, R_2$ 极值求出 $U_{O\\min}$ 与 $U_{O\\max}$）。</div>
<div class="sgCallout"><strong>W7800 / W117（LM317）实用要点：</strong><br>
• $C_i$（一般 $\\lt 1\\mu\\text{F}$）：抵消输入长导线电感效应，<strong>防止自激振荡</strong>；<br>
• $C_o$：消除输出高频噪声、改善瞬态响应；当 $C_o$ 较大时，需在输出端与输入端之间反并<strong>保护二极管</strong>，防止输入端断开/短路时 $C_o$ 反向放电损坏芯片；<br>
• 扩展应用：外接功率管实现<strong>扩流</strong>，抬高公共端电位实现<strong>扩压可调</strong>，78xx + 79xx 组成<strong>正负双电源</strong>。</div>""",
                },
            ],
        },
    ]


def build_slide_questions():
    """Original questions crafted directly from 光信's 19 lecture PDFs (Ch 1–7)."""
    qs = []

    def add(q):
        qs.append(q)

    # ==================== 第1章 常用半导体器件 ====================
    add({
        "id": "aeo-s-1", "ch": 0, "chCode": "第1章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
        "origType": "课件原例", "t": "电路分析题", "w": 8,
        "ex": "课件原例 · 1.2 二极管模型近似误差对比",
        "img": ["./images/analog-electronics-opto/aeo_ch1_diode_approx.webp"],
        "q": "（第1章第2节课件例题）二极管串联回路如【图1】所示，已知直流电源 $E = 10\\text{V}$，限流电阻 $R = 1\\text{k}\\Omega$，实际测得回路电流 $I_{\\text{实测}} = 9.32\\text{mA}$。\n（1）分别采用**串联电压源模型**（$U_{\\text{on}} = 0.7\\text{V}$）和**理想二极管模型**估算回路电流 $I$；\n（2）计算两种模型相对于实测值的相对误差 $\\delta$，并说明理想模型的适用条件。",
        "o": [], "a": [],
        "ans": "（1）两种模型电流估算：\n- **串联电压源模型**（二极管正向导通等效为 $0.7\\text{V}$ 恒压源）：\n$$I_1 = \\frac{E - U_{\\text{on}}}{R} = \\frac{10 - 0.7}{1\\text{k}\\Omega} = 9.3\\text{mA}$$\n- **理想二极管模型**（二极管正向导通等效为短路，$U_D = 0\\text{V}$）：\n$$I_2 = \\frac{E}{R} = \\frac{10}{1\\text{k}\\Omega} = 10\\text{mA}$$\n\n（2）相对误差计算：\n- 串联电压源模型：$\\delta_1 = \\frac{|9.32 - 9.3|}{9.32} \\times 100\\% \\approx 0.2\\%$；\n- 理想二极管模型：$\\delta_2 = \\frac{|10 - 9.32|}{9.32} \\times 100\\% \\approx 7\\%$。\n- **适用条件**：仅当外加电源电压远大于二极管正向导通压降（$E \\gg 0.7\\text{V}$）或仅做定性/粗略估算时适合用理想模型；一般直流工程估算优先用串联电压源模型（$0.7\\text{V}$）。",
        "key": "串联电压源模型 $I=9.3\\text{mA}$（误差 $0.2\\%$），理想模型 $I=10\\text{mA}$（误差 $7\\%$）",
        "walk": {
            "title": "二极管折线化模型对比两步法",
            "lines": [
                ["串联电压源模型：$I=(10-0.7)/1\\text{k}=9.3\\text{mA}$", "相对误差仅约 $0.2\\%$，精度极高。"],
                ["理想模型：$I=10/1\\text{k}=10\\text{mA}$", "忽略 $0.7\\text{V}$ 压降，误差约 $7\\%$，适合电源电压更高时的粗算。"],
            ],
        },
    })

    add({
        "id": "aeo-s-2", "ch": 0, "chCode": "第1章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
        "origType": "课件原例", "t": "电路分析题", "w": 10,
        "ex": "课件原例 · 1.2 三角波二极管上限幅",
        "img": ["./images/analog-electronics-opto/aeo_ch1_diode_clipper.webp"],
        "q": "（第1章第2节课件例题）二极管并联限幅电路及输入波形如【图1】所示。已知输入 $u_i$ 为幅度 $\\pm 4\\text{V}$ 的对称交流三角波，参考直流电源 $U_{REF} = 2\\text{V}$。\n分别采用（1）**理想二极管模型**和（2）**理想二极管串联电压源模型**（硅管 $U_{\\text{on}} = 0.7\\text{V}$），分析二极管的工作状态并描述输出电压 $u_o(t)$ 的波形特征。",
        "o": [], "a": [],
        "ans": "（1）**理想二极管模型**（导通压降 $0\\text{V}$）：\n将二极管断开，阳极电位为 $u_i$，阴极电位为 $U_{REF} = 2\\text{V}$。\n- 当 $u_i > 2\\text{V}$ 时，二极管正偏**导通**（短路），输出被钳位在 $u_o = U_{REF} = 2\\text{V}$；\n- 当 $u_i \\le 2\\text{V}$ 时，二极管反偏**截止**（开路），电阻 $R$ 无电流，$u_o = u_i$。\n波形特征：三角波正半周高于 $+2\\text{V}$ 的顶部被削平在 **$+2\\text{V}$**，其余部分（含负半周至 $-4\\text{V}$）保持原三角波不变。\n\n（2）**串联电压源模型**（硅管导通压降 $0.7\\text{V}$）：\n二极管导通需满足 $u_i > U_{REF} + 0.7\\text{V} = 2.7\\text{V}$。\n- 当 $u_i > 2.7\\text{V}$ 时，二极管**导通**，$u_o = U_{REF} + 0.7\\text{V} = 2.7\\text{V}$；\n- 当 $u_i \\le 2.7\\text{V}$ 时，二极管**截止**，$u_o = u_i$。\n波形特征：正半周高于 $+2.7\\text{V}$ 的顶部被削平在 **$+2.7\\text{V}$**，其余部分（至 $-4\\text{V}$）保持不变。",
        "key": "上限幅电路：理想模型削顶电平 $+2\\text{V}$，串联电压源模型削顶电平 $+2.7\\text{V}$，负半周 $-4\\text{V}$ 不变",
        "walk": {
            "title": "并联限幅波形三步析",
            "lines": [
                ["先断二极管比电位：阳极 $u_i$，阴极 $U_{REF}=2\\text{V}$", "决定正向导通的临界门限。"],
                ["理想模型门限 $2\\text{V}$：超 $2\\text{V}$ 钳位 $u_o=2\\text{V}$", "低于 $2\\text{V}$ 截止跟随 $u_i$。"],
                ["恒压降模型门限 $2+0.7=2.7\\text{V}$：超 $2.7\\text{V}$ 钳位 $2.7\\text{V}$", "画波形务必标清 $+2\\text{V}/+2.7\\text{V}$ 与 $-4\\text{V}$。"],
            ],
        },
    })

    add({
        "id": "aeo-s-3", "ch": 0, "chCode": "第1章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
        "origType": "课件原例", "t": "电路分析题", "w": 12,
        "ex": "课件原例 · 1.2 稳压管四工况全判别",
        "img": ["./images/analog-electronics-opto/aeo_ch1_zener_ex.webp"],
        "q": "（第1章第2节课件例题）稳压管电路如【图1】所示。已知稳压管的稳定电压 $U_Z = 6\\text{V}$，最小稳定电流 $I_{Z\\min} = 10\\text{mA}$，额定功耗 $P_{ZM} = 200\\text{mW}$，限流电阻 $R = 500\\Omega$。试逐一分析：\n（1）当 $U_I = 20\\text{V}$，$R_L = 1\\text{k}\\Omega$ 时，$U_O = ?$\n（2）当 $U_I = 20\\text{V}$，$R_L = 100\\Omega$ 时，$U_O = ?$\n（3）当 $U_I = 20\\text{V}$，$R_L$ 开路时，电路的稳压性能如何？\n（4）当 $U_I = 7\\text{V}$，$R_L$ 变化时，电路的稳压性能如何？",
        "o": [], "a": [],
        "ans": "先求稳压管允许的最大稳定工作电流：\n$$I_{Z\\max} = \\frac{P_{ZM}}{U_Z} = \\frac{200\\text{mW}}{6\\text{V}} \\approx 33.3\\text{mA}$$\n正常稳压区间为 $10\\text{mA} \\le I_Z \\le 33.3\\text{mA}$。\n\n（1）$U_I = 20\\text{V},\\; R_L = 1\\text{k}\\Omega$：\n假设稳压管正常击穿（$U_O = 6\\text{V}$），则\n$$I = \\frac{U_I - U_Z}{R} = \\frac{20-6}{500} = 28\\text{mA},\\quad I_O = \\frac{6}{1\\text{k}\\Omega} = 6\\text{mA},\\quad I_Z = I - I_O = 22\\text{mA}$$\n因 $10\\text{mA} < 22\\text{mA} < 33.3\\text{mA}$，假设成立，稳压管正常工作，**$U_O = 6\\text{V}$**。\n\n（2）$U_I = 20\\text{V},\\; R_L = 100\\Omega$：\n若假设稳压，$I_O = \\frac{6}{100} = 60\\text{mA}$，则 $I_Z = 28 - 60 = -32\\text{mA} < 0$，假设不成立！稳压管未击穿（相当于开路），电路退化为电阻分压：\n$$U_O = \\frac{R_L}{R + R_L}U_I = \\frac{100}{500+100} \\times 20 \\approx 3.33\\text{V} < 6\\text{V}$$\n\n（3）$U_I = 20\\text{V},\\; R_L = \\infty$（空载）：\n$I_O = 0$，流过稳压管的电流 $I_Z = I = 28\\text{mA}$，仍满足 $10\\text{mA} < 28\\text{mA} < 33.3\\text{mA}$，**假设成立，电路可正常稳压（$U_O = 6\\text{V}$）**，不会烧毁稳压管。\n\n（4）$U_I = 7\\text{V}$：\n即使空载，$I = \\frac{7-6}{500} = 2\\text{mA} < I_{Z\\min}(10\\text{mA})$，接入负载后 $I_Z$ 更小，故**稳压管不能正常工作，电路无法稳压**。",
        "key": "$I_{Z\\max}\\approx 33.3\\text{mA}$；(1) $6\\text{V}$ ($I_Z=22\\text{mA}$)；(2) 截止分压 $3.33\\text{V}$；(3) $I_Z=28\\text{mA}$ 正常稳压；(4) $I\\le 2\\text{mA}<10\\text{mA}$ 无法稳压",
        "walk": {
            "title": "稳压管电路四工况检验法",
            "lines": [
                ["先算天花板：$I_{Z\\max}=P_{ZM}/U_Z=200/6\\approx 33.3\\text{mA}$", "明确稳压电流安全窗口 $[10, 33.3]\\text{mA}$。"],
                ["逐况假设 $U_O=6\\text{V}$ 算 $I_Z=I-I_O$", "(1) $22\\text{mA}$ 正常；(3) 空载 $28\\text{mA}$ 仍在窗内。"],
                ["$I_Z<I_{Z\\min}$ 或为负即失效", "(2) 重载分压 $3.33\\text{V}$；(4) 输入仅 $7\\text{V}$，最大总电流 $2\\text{mA}$ 无法稳压。"],
            ],
        },
    })

    add({
        "id": "aeo-s-4", "ch": 0, "chCode": "第1章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
        "origType": "课件考点", "t": "单选题", "w": 2,
        "q": "关于 PN 结反向击穿中的齐纳击穿与雪崩击穿，下列说法正确的是（　）。",
        "o": [
            "齐纳击穿发生在低掺杂 PN 结，具有正温度系数",
            "雪崩击穿发生在高掺杂 PN 结，具有负温度系数",
            "齐纳击穿发生在高掺杂窄耗尽层 PN 结，击穿电压具有负温度系数",
            "电击穿必然永久烧毁 PN 结，只有热击穿才是可逆的",
        ],
        "a": ["C"],
        "ans": "答案：C。\n解析：齐纳击穿对应高掺杂、窄空间电荷区、低反压（一般 $<4\\text{V}$），温度升高时价电子能量增大、所需击穿电压变小，呈**负温度系数**；雪崩击穿对应低掺杂、宽耗尽层、高反压（$>7\\text{V}$），呈**正温度系数**；电击穿可逆，热击穿才会烧毁 PN 结。",
        "key": "齐纳：高掺杂、低反压、负温系；雪崩：低掺杂、高反压、正温系；电击穿可逆",
    })

    add({
        "id": "aeo-s-5", "ch": 0, "chCode": "第1章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
        "origType": "课件考点", "t": "填空题", "w": 2,
        "q": "PN 结的极间结电容 $C_J$ 由势垒电容 $C_B$ 和扩散电容 $C_D$ 两部分组成。当 PN 结加正向偏置电压时，____电容起主导作用；当 PN 结加反向偏置电压时，____电容起主导作用。",
        "o": [], "a": ["扩散", "势垒"],
        "aliases": {"扩散": ["扩散电容", "CD", "C_D"], "势垒": ["势垒电容", "CB", "C_B"]},
        "ans": "答案：扩散；势垒。\n解析：正偏时耗尽层极窄，大量多子扩散到对方形成非平衡少子，因此扩散电容 $C_D \\gg C_B$；反偏时少子数量极少，$C_D$ 可忽略，势垒电容 $C_B \\gg C_D$（变容二极管即利用反偏势垒电容）。",
        "key": "正偏看扩散电容 $C_D$，反偏看势垒电容 $C_B$",
    })

    add({
        "id": "aeo-s-6", "ch": 0, "chCode": "第1章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
        "origType": "课件考点", "t": "单选题", "w": 2,
        "q": "关于半导体二极管的结构选型与温度特性，下列说法错误的是（　）。",
        "o": [
            "点接触型二极管 PN 结面积小、结电容小，适用于检波和变频等高频电路",
            "面接触型二极管 PN 结面积大，适用于工频大电流整流电路",
            "对于硅二极管，温度每升高 $1^\\circ\\text{C}$，其正向导通压降约下降 $2\\sim 2.5\\text{mV}$",
            "温度每升高 $10^\\circ\\text{C}$，二极管的反向饱和电流减小一半",
        ],
        "a": ["D"],
        "ans": "答案：D。\n解析：温度升高会加剧热激发，使少子浓度急剧增加，因此温度每升高 $10^\\circ\\text{C}$，二极管反向饱和电流大约**增加一倍**（而非减小一半），其余三项均与课件 1.2.1–1.2.2 一致。",
        "key": "硅管升温 $+1^\\circ\\text{C}$ 正压降 $-2\\sim -2.5\\text{mV}$；升温 $+10^\\circ\\text{C}$ 反向电流翻倍",
    })

    add({
        "id": "aeo-s-7", "ch": 0, "chCode": "第1章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
        "origType": "课件考点", "t": "单选题", "w": 2,
        "q": "（光信特色 · 1.3.6）关于光电三极管的结构与工作原理，下列说法正确的是（　）。",
        "o": [
            "光电三极管必须由外部基极电流 $i_B$ 控制，光照仅作辅助偏置",
            "光电三极管等效为光电二极管与晶体管相连，通常仅引出集电极与发射极，当 $u_{CE}$ 足够大时 $i_C$ 仅决定于入射光强 $E$",
            "光电三极管属于单极型场效应器件，只靠多子导电",
            "入射光强越大，光电三极管的集电极电流 $i_C$ 越小",
        ],
        "a": ["B"],
        "ans": "答案：B。\n解析：光电三极管（1.3.6）等效为一只光电二极管和一只 BJT 相连，管壳带透光窗口，通常仅引出 C、E 两极；光照在集电结/基区产生光生电流并经晶体管放大，当 $u_{CE}$ 足够大时，$i_C$ 仅决定于入射光强 $E$（光越强 $i_C$ 越大）。",
        "key": "光电三极管：仅引出 C、E 极，光强 $E$ 直接控制集电极电流 $i_C$",
    })

    add({
        "id": "aeo-s-8", "ch": 0, "chCode": "第1章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
        "origType": "课件考点", "t": "判断题", "w": 2,
        "q": "与双极型三极管（BJT）相比，场效应管（FET）是单极型电压控制器件，输入电阻极高、功耗小、受温度影响更小。",
        "o": [], "a": ["对"],
        "ans": "答案：对。\n解析：BJT 是双极型电流控制器件（需要牺牲一部分 $i_B$ 换取 $i_C$，受温度影响大）；FET 靠输入电场效应控制多数载流子沟道导电，输入几乎无电流，输入电阻极高且热稳定性优于 BJT。",
        "key": "BJT 双极流控；FET 单极压控、高 $R_i$、低功耗、热稳好",
    })

    add({
        "id": "aeo-s-9", "ch": 0, "chCode": "第1章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
        "origType": "课件考点", "t": "填空题", "w": 2,
        "q": "在 N 沟道增强型 MOSFET 中，当 $u_{GS} = 0$ 时漏源之间____（填“存在”或“不存在”）导电沟道；要使其工作在恒流区（放大区），需满足 $u_{GS} > U_T$ 且 $u_{DS} \\ge$____。",
        "o": [], "a": ["不存在", "u_GS-U_T"],
        "aliases": {"不存在": ["无", "没有"], "u_GS-U_T": ["uGS-UT", "u_{GS}-U_T", "uGS-UGS(th)", "u_GS-U_GS(th)", "UGS-UT"]},
        "ans": "答案：不存在；$u_{GS}-U_T$（即 $u_{GD} \\le U_T$）。\n解析：增强型 NMOS 在 $u_{GS}=0$ 时漏源间相当于两个背靠背 PN 结，无导电沟道；仅当 $u_{GS}>U_T$ 才感生反型层沟道，且当 $u_{DS}$ 增大到使 $u_{GD}=u_{GS}-u_{DS}\\le U_T$（即 $u_{DS}\\ge u_{GS}-U_T$）发生预夹断后进入恒流区。",
        "key": "增强型 NMOS：$u_{GS}=0$ 无沟道；恒流区 $u_{GS}>U_T$ 且 $u_{DS}\\ge u_{GS}-U_T$",
    })

    # ==================== 第2章 基本放大电路 ====================
    add({
        "id": "aeo-s-10", "ch": 1, "chCode": "第2章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
        "origType": "课件考点", "t": "单选题", "w": 2,
        "q": "（第2章第1节思考题）若信号源可近似为恒流源（内阻很大），为使放大电路从信号源获取尽可能大的输入电流，放大电路的输入电阻 $R_i$ 应当（　）；若希望放大电路输出稳定的电压信号，输出电阻 $R_o$ 应当（　）。",
        "o": [
            "越大越好；越大越好",
            "越小越好；越小越好",
            "越大越好；越小越好",
            "越小越好；越大越好",
        ],
        "a": ["B"],
        "ans": "答案：B。\n解析：对电流源信号，输入电流分流式 $I_i = \\frac{R_s}{R_s + R_i}I_s$，故 **$R_i$ 越小越好**；对电压输出端，$U_o = \\frac{R_L}{R_o + R_L}U_{oc}$，带负载能力强、输出电压稳定要求 **$R_o$ 越小越好**。（对比：电压源输入要求 $R_i$ 越大越好；输出稳定电流要求 $R_o$ 越大越好。）",
        "key": "电压源输入要大 $R_i$、电流源输入要小 $R_i$；稳压输出要小 $R_o$、稳流输出要大 $R_o$",
    })

    add({
        "id": "aeo-s-11", "ch": 1, "chCode": "第2章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
        "origType": "课件考点", "t": "判断题", "w": 2,
        "q": "晶体管的简化 h 参数等效模型既可用于计算放大电路的交流动态指标（$A_u, R_i, R_o$），也可直接用于求解静态工作点 $Q$ 与大信号波形失真。",
        "o": [], "a": ["错"],
        "ans": "答案：错。\n解析：简化 h 参数模型是将晶体管非线性特性在静态工作点 $Q$ 附近局部线性化得到的**交流小信号模型**，不能用于直流静态分析和大信号非线性失真分析（静态和大信号需用直流通路或图解法）。",
        "key": "h 参数模型仅适用于 Q 点附近的交流小信号动态分析",
    })

    add({
        "id": "aeo-s-12", "ch": 1, "chCode": "第2章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
        "origType": "课件考点", "t": "单选题", "w": 2,
        "q": "在分压式静态工作点稳定电路中，在发射极电阻 $R_e$ 两端并联一只大容量旁路电容 $C_e$ 后，以下说法正确的是（　）。",
        "o": [
            "静态工作点不再稳定，但电压放大倍数增大",
            "静态工作点保持稳定，且中频电压放大倍数 $|A_u|$ 显著提高、输入电阻 $R_i$ 减小",
            "静态工作点保持稳定，输入电阻 $R_i$ 增大、电压放大倍数减小",
            "静态工作点与动态指标均不发生任何变化",
        ],
        "a": ["B"],
        "ans": "答案：B。\n解析：直流通路中 $C_e$ 开路，$R_e$ 仍起直流负反馈稳 $Q$ 作用；交流通路中 $C_e$ 将 $R_e$ 短路，消除了交流射极负反馈，使 $|A_u|$ 由 $\\frac{\\beta R_L'}{r_{be}+(1+\\beta)R_e}$ 恢复为 $\\frac{\\beta R_L'}{r_{be}}$（显著提高），同时交流输入电阻由 $R_{b1}\\parallel R_{b2}\\parallel[r_{be}+(1+\\beta)R_e]$ 降回 $R_{b1}\\parallel R_{b2}\\parallel r_{be}$。",
        "key": "旁路电容 $C_e$：直流开路保稳 $Q$，交流短路提 $|A_u|$（代价是 $R_i$ 变小）",
    })

    add({
        "id": "aeo-s-13", "ch": 1, "chCode": "第2章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
        "origType": "课件考点", "t": "单选题", "w": 2,
        "q": "（2.6 场效应管偏置）关于场效应管共源放大电路的**自给偏压电路**与**分压式偏置电路**，下列说法正确的是（　）。",
        "o": [
            "自给偏压电路可为增强型 NMOS 管建立正常的正向栅源偏置电压",
            "自给偏压电路只能产生负的 $U_{GS}$，不适用于 N 沟道增强型 MOSFET；分压式偏置可正可负，适用于所有场效应管",
            "分压式偏置电路只能用于结型场效应管（JFET）",
            "场效应管共源放大电路的输出电压与输入电压同相",
        ],
        "a": ["B"],
        "ans": "答案：B。\n解析：自给偏压电路中栅极经电阻接地，$U_{GS}=U_G-U_S=-I_D R < 0$，只适用于需要负 $U_{GS}$ 的管子（如 N 沟道 JFET、耗尽型 MOS），无法使需正 $U_{GS}>U_T$ 的增强型 NMOS 导通；分压式偏置 $U_{GS}=\\frac{R_{g2}}{R_{g1}+R_{g2}}V_{DD}-I_D R$ 可正可负，通用所有 FET；共源电路 $A_u=-g_m(R_d\\parallel R_L)$ 为反相放大。",
        "key": "自给偏压仅出负 $U_{GS}$；分压偏置通用所有 FET；共源反相 $A_u=-g_m(R_d\\parallel R_L)$",
    })

    add({
        "id": "aeo-s-14", "ch": 1, "chCode": "第2章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
        "origType": "课件考点", "t": "填空题", "w": 2,
        "q": "（2.7 派生电路）为了同时获得高电压放大倍数与宽通频带，常采用____派生组合放大电路；为了同时获得高输入电阻与宽通频带，常采用____派生组合放大电路。",
        "o": [], "a": ["共射-共基", "共集-共基"],
        "aliases": {
            "共射-共基": ["共射共基", "共射—共基", "CE-CB"],
            "共集-共基": ["共集共基", "共集—共基", "CC-CB"],
        },
        "ans": "答案：共射-共基；共集-共基。\n解析：共基电路具有优异的高频宽带特性；将其与共射组合（共射-共基）兼顾高增益与宽频带，与共集组合（共集-共基）兼顾高输入电阻与宽频带。",
        "key": "共射-共基（高增益+宽带）；共集-共基（高 $R_i$+宽带）",
    })

    # ==================== 第3章 集成运算放大电路 ====================
    add({
        "id": "aeo-s-15", "ch": 2, "chCode": "第3章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
        "origType": "课件考点", "t": "单选题", "w": 2,
        "q": "（3.1 多级耦合）在多级放大电路的四种耦合方式中，既便于集成又可放大缓慢变化/直流信号的是（　）；具备强电气隔离和优异抗干扰能力的是（　）。",
        "o": [
            "阻容耦合；变压器耦合",
            "直接耦合；光电耦合",
            "变压器耦合；直接耦合",
            "直接耦合；阻容耦合",
        ],
        "a": ["B"],
        "ans": "答案：B。\n解析：直接耦合无大容量电容，便于集成化且可放大直流与缓变信号；光电耦合通过光信号在发光二极管与光敏三极管间传递，输入输出电气隔离、抗干扰能力极强。",
        "key": "直接耦合（可放直流/易集成）；光电耦合（电气隔离/抗干扰）",
    })

    add({
        "id": "aeo-s-16", "ch": 2, "chCode": "第3章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
        "origType": "课件考点", "t": "单选题", "w": 2,
        "q": "（3.3.2 电流源电路）在集成运放偏置电路中，若希望在电源电压一定的前提下仅用阻值较小的电阻即可产生**微安（$\\mu\\text{A}$）级**极小静态偏置电流，应选用（　）。",
        "o": [
            "基本镜像电流源",
            "微电流源",
            "加射极输出器的电流源",
            "甲乙类互补输出级",
        ],
        "a": ["B"],
        "ans": "答案：B。\n解析：基本镜像电流源若输出微安级电流需要兆欧级大电阻，在芯片中难以集成；**微电流源**在 $T_1$ 发射极串入小电阻 $R_e$，利用发射结压差 $I_{C1}R_e = U_{BE0}-U_{BE1}=U_T\\ln(I_R/I_{C1})$，仅用千欧级小电阻即可得到微安级恒定电流。",
        "key": "微电流源：$I_{C1}\\approx\\frac{U_T}{R_e}\\ln\\frac{I_R}{I_{C1}}$，小电阻产生微安级偏置电流",
    })

    add({
        "id": "aeo-s-17", "ch": 2, "chCode": "第3章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
        "origType": "课件考点", "t": "电路分析题", "w": 10,
        "ex": "课件核心 · 3.3 镜像/比例/微电流源对比计算",
        "q": "（第3章第3节课件核心计算）已知三组硅管电流源均由 $V_{CC} = 15\\text{V}$ 供电，基准支路电阻 $R = 14.3\\text{k}\\Omega$，晶体管参数完全对称且 $U_{BE} = 0.7\\text{V}$、$\\beta = 100$、$U_T = 26\\text{mV}$：\n（1）若构成**基本镜像电流源**，求基准电流 $I_R$ 及精确输出电流 $I_{C1}$；\n（2）若改构成**比例电流源**，$T_0$ 射极电阻 $R_{e0} = 200\\Omega$，$T_1$ 射极电阻 $R_{e1} = 1\\text{k}\\Omega$，估算输出电流 $I_{C1}$；\n（3）说明**威尔逊电流源**相比基本镜像电流源的两个核心改进。",
        "o": [], "a": [],
        "ans": "（1）基本镜像电流源：\n$$I_R = \\frac{V_{CC} - U_{BE}}{R} = \\frac{15 - 0.7}{14.3\\text{k}\\Omega} = 1\\text{mA}$$\n精确考虑两管基极分流（$I_R = I_{C1}\\frac{\\beta+2}{\\beta}$）：\n$$I_{C1} = \\frac{\\beta}{\\beta+2}I_R = \\frac{100}{102} \\times 1\\text{mA} \\approx 0.98\\text{mA}$$\n\n（2）比例电流源（$\\beta$ 较大时 $I_{C0}\\approx I_R$，且 $U_{BE0}\\approx U_{BE1}\\Rightarrow I_{C0}R_{e0}\\approx I_{C1}R_{e1}$）：\n忽略射极压降对 $I_R$ 的微小影响（或先算 $I_R=\\frac{15-0.7}{14.3+0.2}\\approx 0.986\\text{mA}$），则：\n$$I_{C1} \\approx I_R \\frac{R_{e0}}{R_{e1}} \\approx 1\\text{mA} \\times \\frac{200\\Omega}{1000\\Omega} = 0.2\\text{mA}$$\n（精确代入 $I_R=0.986\\text{mA}$ 得 $I_{C1}\\approx 0.197\\text{mA}$）。\n\n（3）威尔逊电流源的两大改进：\n① 精度极高：$I_{C2}=\\left(1-\\frac{2}{\\beta^2+2\\beta+2}\\right)I_R$，误差由 $2/\\beta$ 降至 $2/\\beta^2$ 数量级；\n② 输出管发射极接有电流源（强直流负反馈），输出动态电阻极大、**温度稳定性大大提升**。",
        "key": "镜像 $I_{C1}=\\frac{\\beta}{\\beta+2}I_R$；比例 $I_{C1}\\approx I_R\\frac{R_{e0}}{R_{e1}}$；威尔逊误差 $O(1/\\beta^2)$ 且温稳极佳",
    })

    add({
        "id": "aeo-s-18", "ch": 2, "chCode": "第3章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
        "origType": "课件考点", "t": "判断题", "w": 2,
        "q": "（3.3.2 有源负载差分电路）在差分放大电路中采用镜像电流源作为有源负载后，单端输出时的差模电压放大倍数可提高到双端输出时的两倍（即与双端输出相同），同时共模输出仍近似为零。",
        "o": [], "a": ["对"],
        "ans": "答案：对。\n解析：课件 3.3 P11 推导：差模输入时 $\\Delta i_{C2}=-\\Delta i_{C1}$，镜像管 $\\Delta i_{C4}=\\Delta i_{C3}\\approx\\Delta i_{C1}$，输出节点净电流 $\\Delta i_{C0}=\\Delta i_{C4}-\\Delta i_{C2}=2\\Delta i_{C1}$，使单端输出差模增益翻倍至双端输出水平；共模输入时 $\\Delta i_{C2}=\\Delta i_{C1}$、$\\Delta i_{C4}\\approx\\Delta i_{C1}$，故 $\\Delta i_{C0}=0$。",
        "key": "有源负载差分：差模 $\\Delta i_{C0}=2\\Delta i_{C1}$（单端翻倍），共模 $\\Delta i_{C0}=0$",
    })

    add({
        "id": "aeo-s-19", "ch": 2, "chCode": "第3章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
        "origType": "课件考点", "t": "单选题", "w": 2,
        "q": "（3.2.3 互补输出级）为消除乙类互补输出级的交越失真，相比串联两只二极管偏置，采用 **$U_{BE}$ 倍增电路**的主要优势是（　）。",
        "o": [
            "可将输出级改为甲类工作，提高效率",
            "偏置电压连续可调，能更精确匹配大功率管的导通压降，且交流等效近似短路",
            "无需直流电源供电即可产生偏置",
            "能使 NPN 与 PNP 两只大功率管特性自动完全一致",
        ],
        "a": ["B"],
        "ans": "答案：B。\n解析：课件 3.2 P18–19 指出：二极管与功率管发射结特性不完全一致且压降不可调；采用 $U_{BE}$ 倍增电路不仅使偏置电压连续可调以精准消除交越失真，而且对交流信号等效压降几乎为零（等效为一个节点）。",
        "key": "$U_{BE}$ 倍增电路：偏置电压连续可调、精准消交越失真，交流近似短路",
    })

    # ==================== 第4章 放大电路中的反馈 ====================
    add({
        "id": "aeo-s-20", "ch": 3, "chCode": "第4章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
        "origType": "课件原例", "t": "电路分析题", "w": 10,
        "ex": "课件原例 · 4.1 分立两级反馈极性与组态判别",
        "img": ["./images/analog-electronics-opto/aeo_ch4_fb_polarity_bjt.webp"],
        "q": "（第4章第1节课件例题）两级分立元件放大电路如【图1】所示，电阻 $R_6$ 将 $T_2$ 集电极连接回 $T_1$ 发射极。\n（1）利用瞬时极性法判断电阻 $R_6$ 引入的是正反馈还是负反馈？\n（2）判断该反馈是直流反馈、交流反馈还是交直流兼有？\n（3）判断该级间交流反馈属于四种基本组态中的哪一种？",
        "o": [], "a": [],
        "ans": "（1）**极性判别（瞬时极性法）**：\n设输入 $u_I$（$T_1$ 基极）瞬时极性为 $\\oplus$：\n- $T_1$ 为共射组态，其集电极（即 $T_2$ 基极）为 $\\ominus$；\n- $T_2$ 为共射组态，其集电极（输出 $u_O$）为 $\\oplus$；\n- 反馈信号经 $R_6$ 送回 $T_1$ 发射极，使 $T_1$ 射极电位升高（$\\oplus$）；\n- 净输入 $u_{BE1} = u_{B1} - u_{E1}$ 因 $u_{B1}$ 与 $u_{E1}$ 同为 $\\oplus$ 而**减小**，故为**负反馈**。\n\n（2）**交直流判断**：\n反馈支路 $R_6$ 为纯电阻，在直流通路和交流通路中均存在，故为**交、直流负反馈兼有**（既稳定静态工作点，又改善动态性能）。\n\n（3）**四种组态判断**：\n- 输出端：令 $u_O = 0$（将 $T_2$ 集电极交流接地），反馈信号 $u_F$ 随之归零 → **电压负反馈**；\n- 输入端：输入信号加在 $T_1$ 基极，反馈信号 $u_F$ 加在 $T_1$ 发射极（相异端子，电压串联叠加）→ **串联负反馈**。\n综上，级间引入的是**电压串联负反馈**。",
        "key": "瞬时极性：$u_{B1}(\\oplus)\\to u_{C1}(\\ominus)\\to u_{C2}(\\oplus)\\to u_{E1}(\\oplus)$ 削弱 $u_{BE1}$ → 交直流电压串联负反馈",
    })

    add({
        "id": "aeo-s-21", "ch": 3, "chCode": "第4章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
        "origType": "课件习题", "t": "电路分析题", "w": 10,
        "ex": "课件习题 · 4.1 两级运放反馈极性与闭环估算",
        "img": ["./images/analog-electronics-opto/aeo_ch4_fb_polarity_opamp.webp"],
        "q": "（第4章第1节课件习题）两级集成运放电路如【图1】所示，电阻 $R_4$ 将 $A_2$ 输出端 $u_O$ 反馈至 $A_1$ 的同相输入端。\n（1）用瞬时极性法判断大环反馈（$R_4, R_1$）的极性及组态；\n（2）在深度负反馈条件下，写出闭环电压放大倍数 $A_{uf} = u_O / u_I$ 的近似表达式。",
        "o": [], "a": [],
        "ans": "（1）**极性与组态判别**：\n设 $A_1$ 反相输入端 $u_I$ 为 $\\oplus$：\n- $A_1$ 反相放大，$u_{O1}$ 为 $\\ominus$；\n- $A_2$ 为反相比例放大（同相端接地），故 $u_O$ 为 $\\oplus$；\n- $u_O$ 经 $R_4$、$R_1$ 分压反馈至 $A_1$ 同相端，$u_F$ 为 $\\oplus$；\n- $u_I$（反相端 $\\oplus$）与 $u_F$（同相端 $\\oplus$）接在相异输入端且极性相同，使净输入 $u_D = u_I - u_F$ **减小** → **负反馈**。\n- 令 $u_O = 0$ 则 $u_F = 0$（电压反馈）；输入与反馈接在运放不同输入端（串联反馈）→ **电压串联负反馈**。\n\n（2）**深度负反馈估算**：\n由虚短 $u_F \\approx u_I$，且 $u_F = \\frac{R_1}{R_1 + R_4}u_O$，故反馈系数 $F_{uu} = \\frac{R_1}{R_1 + R_4}$，闭环电压放大倍数为：\n$$A_{uf} = \\frac{u_O}{u_I} \\approx \\frac{1}{F_{uu}} = 1 + \\frac{R_4}{R_1}$$",
        "key": "电压串联负反馈；$F_{uu}=\\frac{R_1}{R_1+R_4}$，$A_{uf}\\approx 1+\\frac{R_4}{R_1}$",
    })

    add({
        "id": "aeo-s-22", "ch": 3, "chCode": "第4章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
        "origType": "课件习题", "t": "电路分析题", "w": 12,
        "ex": "课件习题 · 4.2/4.4 运放+BJT 电流串联负反馈",
        "img": ["./images/analog-electronics-opto/aeo_ch4_fb_cur_series.webp"],
        "q": "（第4章第2/3节课件习题）运放与晶体管混合放大电路如【图1】所示，输出负载电阻 $R_L$ 接在 $+V_{CC}$ 与 $T$ 集电极之间（负载电流为 $i_O$），电阻 $R_3$ 接在 $T$ 发射极与地之间，经 $R_2, R_1$ 反馈至运放反相端。\n（1）判断电路引入的交流负反馈组态；\n（2）在深度负反馈条件下，推导反馈系数 $\\dot{F}_{ui} = \\dot{U}_f / \\dot{I}_o$、闭环互导增益 $\\dot{A}_{iuf} = \\dot{I}_o / \\dot{U}_i$ 及闭环电压放大倍数 $\\dot{A}_{uuf} = \\dot{U}_o / \\dot{U}_i$（注：图中 $u_O$ 正极在 $+V_{CC}$ 侧，交流满足 $\\dot{U}_o = \\dot{I}_o R_L$）。",
        "o": [], "a": [],
        "ans": "（1）**组态判别**：\n- 设运放同相端 $u_I$ 为 $\\oplus \\to$ 运放输出（$T$ 基极）$\\oplus \\to T$ 发射极 $\\oplus \\to$ 反馈至运放反相端 $u_F$ 为 $\\oplus$，削弱净输入 $u_D$ → **负反馈**。\n- 令输出电压 $u_O=0$（短路 $R_L$），发射极电流 $i_E \\approx i_O$ 依然流过 $R_3$ 产生反馈电压 $u_F \\neq 0$ → **电流反馈**。\n- 输入 $u_I$ 接同相端，反馈 $u_F$ 接反相端 → **串联反馈**。\n综上为**电流串联负反馈**（稳定输出电流 $i_O$，增大 $R_i$ 与 $R_o$）。\n\n（2）**深度负反馈估算**：\n由运放虚断，流过 $R_1$ 与 $R_2$ 的电流相等，节点 $E$ 处 $R_3$ 与 $(R_1+R_2)$ 并联共同流过发射极电流 $i_E \\approx i_O$，故射极电压 $\\dot{U}_e = \\dot{I}_o \\cdot \\frac{R_3(R_1+R_2)}{R_1+R_2+R_3}$，经 $R_1, R_2$ 分压得反馈电压：\n$$\\dot{U}_f = \\frac{R_1}{R_1+R_2}\\dot{U}_e = \\frac{R_1 R_3}{R_1+R_2+R_3}\\dot{I}_o$$\n因此：\n$$\\dot{F}_{ui} = \\frac{\\dot{U}_f}{\\dot{I}_o} = \\frac{R_1 R_3}{R_1+R_2+R_3}$$\n$$\\dot{A}_{iuf} = \\frac{\\dot{I}_o}{\\dot{U}_i} \\approx \\frac{1}{\\dot{F}_{ui}} = \\frac{R_1+R_2+R_3}{R_1 R_3}$$\n$$\\dot{A}_{uuf} = \\frac{\\dot{U}_o}{\\dot{U}_i} = \\dot{A}_{iuf} R_L \\approx \\frac{(R_1+R_2+R_3)R_L}{R_1 R_3}$$",
        "key": "电流串联负反馈；$F_{ui}=\\frac{R_1R_3}{R_1+R_2+R_3}$，$A_{uuf}=\\frac{(R_1+R_2+R_3)R_L}{R_1R_3}$",
    })

    add({
        "id": "aeo-s-23", "ch": 3, "chCode": "第4章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
        "origType": "课件习题", "t": "电路分析题", "w": 10,
        "ex": "课件习题 · 4.2/4.4 差分+共射电压串联负反馈",
        "img": ["./images/analog-electronics-opto/aeo_ch4_fb_volt_series.webp"],
        "q": "（第4章第2/3节课件习题）由差分输入级（$T_1, T_2$）与 PNP 共射输出级（$T_3$）组成的多级放大电路如【图1】所示，电阻 $R_4$ 从 $T_3$ 集电极反馈至 $T_2$ 基极。\n（1）判断电路中级间反馈的极性与组态；\n（2）在深度负反馈条件下，求反馈系数 $\\dot{F}_{uu}$ 与闭环电压放大倍数 $\\dot{A}_{uuf}$。",
        "o": [], "a": [],
        "ans": "（1）**极性与组态判别**：\n- 设 $T_1$ 基极（$u_I$）瞬时极性为 $\\oplus$，则 $T_1$ 集电极（$T_3$ 基极）为 $\\ominus$；$T_3$ 为共射放大，其集电极（$u_O$）为 $\\oplus$；经 $R_4, R_2$ 分压送回 $T_2$ 基极得 $u_F$ 为 $\\oplus$。\n- 差分对净差模输入 $u_{id} = u_{B1} - u_{B2} = u_I - u_F$ 被削弱 → **负反馈**。\n- 令 $u_O = 0$ 则 $u_F = 0$ → **电压反馈**；$u_I$ 接 $T_1$ 基极、$u_F$ 接 $T_2$ 基极（相异端串联比较）→ **串联反馈**。\n综上为**电压串联负反馈**。\n\n（2）**深度负反馈估算**：\n忽略 $T_2$ 基极电流，$u_F = \\frac{R_2}{R_2 + R_4}u_O$，故：\n$$\\dot{F}_{uu} = \\frac{\\dot{U}_f}{\\dot{U}_o} = \\frac{R_2}{R_2 + R_4},\\qquad \\dot{A}_{uuf} = \\frac{\\dot{U}_o}{\\dot{U}_i} \\approx \\frac{1}{\\dot{F}_{uu}} = \\frac{R_2 + R_4}{R_2} = 1 + \\frac{R_4}{R_2}$$",
        "key": "电压串联负反馈；$F_{uu}=\\frac{R_2}{R_2+R_4}$，$A_{uuf}=1+\\frac{R_4}{R_2}$",
    })

    add({
        "id": "aeo-s-24", "ch": 3, "chCode": "第4章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
        "origType": "课件习题", "t": "电路分析题", "w": 10,
        "ex": "课件习题 · 4.4 两级共射电压串联深度估算",
        "img": ["./images/analog-electronics-opto/aeo_ch4_fb_deep_vs.webp"],
        "q": "（第4章第3节课件习题）两级共射放大电路如【图1】所示，反馈电阻 $R_f$ 从第二级集电极接至第一级发射极（$R_{e1}$ 未旁路，$R_{e2}$ 已被 $C_3$ 旁路）。\n（1）判断 $R_f$ 引入的交流反馈组态；\n（2）在深度负反馈条件下，推导反馈系数 $\\dot{F}_{uu}$ 与闭环电压放大倍数 $\\dot{A}_{uf}$。",
        "o": [], "a": [],
        "ans": "（1）**组态判别**：\n两级共射均为反相，故 $u_I(\\oplus)\\to u_{C1}(\\ominus)\\to u_O(\\oplus)\\to u_{E1}(\\oplus)$，削弱第一级 $u_{BE1}$ 为**负反馈**；令 $u_O=0$ 反馈消失（电压反馈），反馈电压加在第一级发射极与基极输入串联（串联反馈）→ **电压串联负反馈**。\n\n（2）**深度负反馈估算**：\n由深度负反馈条件 $\\dot{U}_f \\approx \\dot{U}_i$（即 $\\dot{U}_{be1}\\approx 0$），且输出电压经 $R_f$ 与 $R_{e1}$ 分压得 $\\dot{U}_f = \\frac{R_{e1}}{R_{e1}+R_f}\\dot{U}_o$（忽略 $i_{e1}$ 在 $R_{e1}$ 上的分流影响，或更严谨地满足 $i_{f}\\gg i_{e1}$），于是：\n$$\\dot{F}_{uu} = \\frac{\\dot{U}_f}{\\dot{U}_o} = \\frac{R_{e1}}{R_{e1}+R_f},\\qquad \\dot{A}_{uf} = \\frac{\\dot{U}_o}{\\dot{U}_i} \\approx \\frac{1}{\\dot{F}_{uu}} = 1 + \\frac{R_f}{R_{e1}}$$",
        "key": "电压串联负反馈；$F_{uu}=\\frac{R_{e1}}{R_{e1}+R_f}$，$A_{uf}\\approx 1+\\frac{R_f}{R_{e1}}$",
    })

    add({
        "id": "aeo-s-25", "ch": 3, "chCode": "第4章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
        "origType": "课件习题", "t": "电路分析题", "w": 12,
        "ex": "课件习题 · 4.4 两级 BJT 电流并联深度估算",
        "img": ["./images/analog-electronics-opto/aeo_ch4_fb_deep_cs.webp"],
        "q": "（第4章第3节课件习题）两级放大电路如【图1】所示（$T_1$ 为 NPN 管，$T_2$ 为 PNP 管），反馈电阻 $R_f$ 将 $T_2$ 发射极连接至 $T_1$ 基极。\n（1）判断 $R_f$ 引入的交流反馈组态；\n（2）在深度负反馈条件下，推导电流反馈系数 $\\dot{F}_{ii}$、闭环电流放大倍数 $\\dot{A}_{iif}$ 及源电压放大倍数 $\\dot{A}_{usf} = \\dot{U}_o / \\dot{U}_s$。",
        "o": [], "a": [],
        "ans": "（1）**组态判别**：\n- 设 $T_1$ 基极 $\\oplus \\to T_1$ 集电极（$T_2$ 基极）$\\ominus \\to T_2$ 射极电位降低（$\\ominus$），经 $R_f$ 从 $T_1$ 基极抽走电流 $i_F$，削弱净输入基极电流 $i_{B1}$ → **负反馈**。\n- 令输出 $u_O=0$（短路 $R_L$），$T_2$ 集电极交流电流 $i_o \\approx i_{e2}$ 仍流经 $R_{e2}$ 产生反馈电流 $i_F \\neq 0$ → **电流反馈**。\n- 输入信号与反馈信号汇合于 $T_1$ 基极同一节点 → **并联反馈**。\n综上为**电流并联负反馈**。\n\n（2）**深度负反馈估算**：\n深度负反馈下 $T_1$ 基极近似交流虚地（$u_{B1}\\approx 0$），故 $R_f$ 与 $R_{e2}$ 交流并联分流 $i_{e2}\\approx i_o$，反馈电流：\n$$\\dot{I}_f = \\frac{R_{e2}}{R_{e2} + R_f}\\dot{I}_o \\implies \\dot{F}_{ii} = \\frac{\\dot{I}_f}{\\dot{I}_o} = \\frac{R_{e2}}{R_{e2} + R_f}$$\n$$\\dot{A}_{iif} = \\frac{\\dot{I}_o}{\\dot{I}_i} \\approx \\frac{1}{\\dot{F}_{ii}} = 1 + \\frac{R_f}{R_{e2}}$$\n又因输入端近似虚地，$\\dot{I}_i \\approx \\frac{\\dot{U}_s}{R_s}$，且输出电压 $\\dot{U}_o = \\dot{I}_o (R_{c2}\\parallel R_L) = \\dot{I}_o R_L'$，故源电压放大倍数为：\n$$\\dot{A}_{usf} = \\frac{\\dot{U}_o}{\\dot{U}_s} \\approx \\frac{1}{\\dot{F}_{ii}}\\cdot\\frac{R_L'}{R_s} = \\left(1 + \\frac{R_f}{R_{e2}}\\right)\\frac{R_{c2}\\parallel R_L}{R_s}$$",
        "key": "电流并联负反馈；$F_{ii}=\\frac{R_{e2}}{R_{e2}+R_f}$，$A_{usf}\\approx(1+\\frac{R_f}{R_{e2}})\\frac{R_{c2}\\parallel R_L}{R_s}$",
    })

    add({
        "id": "aeo-s-26", "ch": 3, "chCode": "第4章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
        "origType": "课件习题", "t": "电路分析题", "w": 12,
        "ex": "课件压轴 · 4.5 十端子连线设计四种负反馈",
        "img": ["./images/analog-electronics-opto/aeo_ch4_fb_wiring10.webp"],
        "q": "（第4章第3节课件 P12 综合设计习题）差分输入级（$T_1, T_2$）与 PNP 输出级（$T_3$）及反馈电阻 $R_f$ 的十个待连接端子 ①～⑩ 如【图1】所示。\n请按下列要求完成级间连接（④/⑤ 与 ⑥ 相连）和反馈电阻 $R_f$（⑨、⑩）的正确接线：\n（1）引入**电压串联负反馈**（提高输入电阻、稳定输出电压）；\n（2）引入**电压并联负反馈**（降低输入电阻、稳定输出电压）；\n（3）引入**电流串联负反馈**（提高输入电阻、稳定输出电流）；\n（4）引入**电流并联负反馈**（降低输入电阻、稳定输出电流）。",
        "o": [], "a": [],
        "ans": "分析各节点瞬时极性（设 $T_1$ 基极 ② 为 $\\oplus$）：\n- 差分对：$T_1$ 集电极 ④ 为 $\\ominus$，$T_2$ 集电极 ⑤ 为 $\\oplus$；\n- 输出级 $T_3$（PNP）：若基极 ⑥ 接 $\\ominus$，则发射极 ⑦ 为 $\\ominus$、集电极 ⑧（$u_O$）为 $\\oplus$；若 ⑥ 接 $\\oplus$，则 ⑦ 为 $\\oplus$、⑧ 为 $\\ominus$。\n- 负反馈要求：串联反馈需回接 $T_2$ 基极 ③ 且为 $\\oplus$；并联反馈需回接 $T_1$ 基极 ② 且为 $\\ominus$。\n\n据此逐一配对：\n（1）**电压串联负反馈**（从输出电压 ⑧ 取样，回接 ③ 且极性为 $\\oplus$）：\n令 ⑧ 为 $\\oplus$ 需 ⑥ 接 ④（$\\ominus$）→ 连线：**④—⑥，⑧—⑩，⑨—③**。\n\n（2）**电压并联负反馈**（从输出电压 ⑧ 取样，回接 ② 且极性为 $\\ominus$）：\n令 ⑧ 为 $\\ominus$ 需 ⑥ 接 ⑤（$\\oplus$）→ 连线：**⑤—⑥，⑧—⑩，⑨—②**。\n\n（3）**电流串联负反馈**（从射极电流取样点 ⑦ 引出，回接 ③ 且极性为 $\\oplus$）：\n令 ⑦ 为 $\\oplus$ 需 ⑥ 接 ⑤（$\\oplus$）→ 连线：**⑤—⑥，⑦—⑩，⑨—③**。\n\n（4）**电流并联负反馈**（从射极电流取样点 ⑦ 引出，回接 ② 且极性为 $\\ominus$）：\n令 ⑦ 为 $\\ominus$ 需 ⑥ 接 ④（$\\ominus$）→ 连线：**④—⑥，⑦—⑩，⑨—②**。",
        "key": "压串(④-⑥,⑧-⑩,⑨-③)；压并(⑤-⑥,⑧-⑩,⑨-②)；流串(⑤-⑥,⑦-⑩,⑨-③)；流并(④-⑥,⑦-⑩,⑨-②)",
        "walk": {
            "title": "十端子负反馈连线速解口诀",
            "lines": [
                ["先定反馈两端：压取 ⑧、流取 ⑦；串回 ③、并回 ②", "四组态的 ⑨、⑩ 接法瞬间唯一确定！"],
                ["再定级间 ④/⑤—⑥ 保负反馈极性", "回 ③ 需正极性，回 ② 需负极性；⑥ 连 ④ 得 ⑦负⑧正，⑥ 连 ⑤ 得 ⑦正⑧负。"],
            ],
        },
    })

    add({
        "id": "aeo-s-27", "ch": 3, "chCode": "第4章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
        "origType": "课件考点", "t": "单选题", "w": 2,
        "q": "（4.6 稳定性定性与定量判断）关于负反馈放大电路的自激振荡稳定性，下列说法正确的是（　）。",
        "o": [
            "单级和两级直接耦合放大电路引入深度负反馈时也极易产生自激振荡",
            "若电路附加相移达 $-180^\\circ$ 的频率 $f_0$ 小于环路增益交越频率 $f_c$（$|AF|=1$），则电路满足起振条件、会产生自激振荡",
            "若 $f_0 > f_c$，则在 $f_0$ 处 $|AF|>1$，电路必然自激振荡",
            "增加放大级数可以有效防止负反馈放大电路发生自激振荡",
        ],
        "a": ["B"],
        "ans": "答案：B。\n解析：课件 4.6 P14–15：单级最大相移 $90^\\circ$ 不自激，两级最大相移 $180^\\circ$ 但此时增益趋零也不自激，三级及以上易自激；稳定性判据：若存在 $f_0$ 且 $f_0 < f_c$，则在相移 $-180^\\circ$ 处 $|AF|>1$，**起振（不稳定）**；若 $f_0 > f_c$ 或不存在 $f_0$，则**稳定不起振**。",
        "key": "一级/两级不自激、三级易自激；$f_0 < f_c$ 起振，$f_0 > f_c$ 稳定",
    })

    # ==================== 第5章 信号的运算和处理 ====================
    add({
        "id": "aeo-s-28", "ch": 4, "chCode": "第5章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
        "origType": "课件考点", "t": "单选题", "w": 2,
        "q": "（5.1.2 T 形网络反相比例电路）在反相比例运算电路中，为了既获得较高的输入电阻 $R_i$ 与很高的电压放大倍数，又避免在电路中使用阻值过大（如数十兆欧）的反馈电阻，工程上常采用（　）。",
        "o": [
            "单管共基放大电路",
            "T 形电阻反馈网络反相比例电路",
            "基本微分运算电路",
            "稳压管串联限幅电路",
        ],
        "a": ["B"],
        "ans": "答案：B。\n解析：普通反相比例 $A_u=-R_f/R_1$，若既要 $R_1$ 大又要 $|A_u|$ 大，则 $R_f$ 必然大到难以精确制造；采用 **T 形电阻网络**（$R_2, R_3, R_4$）后等效反馈电阻为 $R_2 + R_4 + \\frac{R_2 R_4}{R_3}$，用普通阻值电阻即可获得极大增益。",
        "key": "T 形反馈网络：$u_O=-\\frac{R_2+R_4+R_2R_4/R_3}{R_1}u_I$，兼顾高 $R_i$ 与高增益",
    })

    add({
        "id": "aeo-s-29", "ch": 4, "chCode": "第5章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
        "origType": "课件考点", "t": "填空题", "w": 2,
        "q": "（5.1.5 对数与指数运算）利用二极管或晶体管 PN 结的伏安特性可构成对数和指数运算电路：将二极管接在理想运放的____通路中构成对数运算电路；将二极管接在理想运放的____通路中构成指数运算电路。",
        "o": [], "a": ["反馈", "输入"],
        "aliases": {"反馈": ["负反馈", "反馈支路"], "输入": ["输入支路"]},
        "ans": "答案：反馈；输入。\n解析：二极管在负反馈支路时，$i_D = u_I/R = I_S e^{-u_O/U_T} \\Rightarrow u_O = -U_T\\ln\\frac{u_I}{I_S R}$（对数运算）；在输入支路时，$u_O = -i_D R = -I_S R e^{u_I/U_T}$（指数运算）。",
        "key": "PN 结在反馈支路 → 对数运算；在输入支路 → 指数运算",
    })

    add({
        "id": "aeo-s-30", "ch": 4, "chCode": "第5章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
        "origType": "课件考点", "t": "单选题", "w": 2,
        "q": "（5.2 模拟乘法器应用）用理想运放和理想模拟乘法器（$u_O = k u_X u_Y$）构成**开方运算电路**（乘法器两输入端并联接运放输出并置于反馈通路）时，为保证电路引入负反馈并正常工作，输入电压 $u_I$ 与比例系数 $k$ 的极性关系必须满足（　）。",
        "o": [
            "$u_I$ 与 $k$ 必须同号",
            "$u_I$ 与 $k$ 必须异号（符号相反）",
            "与 $u_I$ 和 $k$ 的极性无关",
            "必须令 $k = 0$",
        ],
        "a": ["B"],
        "ans": "答案：B。\n解析：课件 5.2 P21 明确指出：开方运算关系式 $u_O = \\sqrt{-\\frac{R_2}{k R_1}u_I}$，既要根号内非负又要维持负反馈，必须满足 **$u_I$ 与 $k$ 符号相反**（如 $k>0$ 时要求 $u_I<0$）；此外乘法器级联实现高次乘方时，串联数量一般不超过 3 个以防运算误差累积。",
        "key": "乘法器开方：$u_I$ 与 $k$ 必须异号；除法：$u_{I2}$ 极性受 $k$ 限制以保证负反馈",
    })

    add({
        "id": "aeo-s-31", "ch": 4, "chCode": "第5章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
        "origType": "课件考点", "t": "电路分析题", "w": 10,
        "ex": "课件核心 · 5.1 T 形网络反相比例 + 乘法器除法推导",
        "q": "（第5章课件综合计算）\n（1）某 T 形网络反相比例运算电路中，$R_1 = 10\\text{k}\\Omega$，T 形网络上臂 $R_2 = R_4 = 100\\text{k}\\Omega$，接地支路电阻 $R_3 = 10\\text{k}\\Omega$，设运放理想，求闭环电压放大倍数 $A_u = u_O / u_I$；\n（2）在运放反相端输入电压 $u_{I1}$ 经 $R_1 = 10\\text{k}\\Omega$ 接入，反馈支路串接模拟乘法器（$u_M = k u_O u_{I2}$，$k = 0.1\\text{V}^{-1}$）与 $R_2 = 10\\text{k}\\Omega$，同相端接地。推导 $u_O$ 与 $u_{I1}, u_{I2}$ 的关系式，并指出 $u_{I2}$ 应取正值还是负值以保证负反馈。",
        "o": [], "a": [],
        "ans": "（1）T 形网络反相比例电路：\n设中间节点（$R_2, R_3, R_4$ 公共端）电位为 $u_M$。由反相端虚地，流过 $R_2$ 的电流 $i_2 = i_1 = \\frac{u_I}{R_1}$，故：\n$$u_M = -i_2 R_2 = -\\frac{R_2}{R_1}u_I$$\n由节点 $M$ 的 KCL：$i_4 = i_2 + i_3 = \\frac{u_I}{R_1} + \\frac{-u_M}{R_3} = \\frac{u_I}{R_1}\\left(1 + \\frac{R_2}{R_3}\\right)$。\n于是输出电压：\n$$u_O = u_M - i_4 R_4 = -\\frac{R_2 + R_4 + \\frac{R_2 R_4}{R_3}}{R_1}u_I$$\n代入数值：$R_{\\text{eq}} = 100 + 100 + \\frac{100\\times 100}{10} = 1200\\text{k}\\Omega$，故：\n$$A_u = -\\frac{1200\\text{k}\\Omega}{10\\text{k}\\Omega} = -120$$\n（仅用最大 $100\\text{k}\\Omega$ 电阻便实现了 $-120$ 倍增益！）。\n\n（2）模拟乘法器除法电路：\n由反相端虚地与虚断：$\\frac{u_{I1}}{R_1} + \\frac{u_M}{R_2} = 0$，将 $u_M = k u_O u_{I2}$ 代入：\n$$u_O = -\\frac{R_2}{k R_1}\\cdot\\frac{u_{I1}}{u_{I2}} = -\\frac{10}{0.1\\times 10}\\cdot\\frac{u_{I1}}{u_{I2}} = -10\\frac{u_{I1}}{u_{I2}}$$\n**极性判定**：设 $u_O$ 瞬时增大（$\\oplus$），为使反相端电位升高构成负反馈，须要求 $u_M = k u_O u_{I2}$ 同向增大（$\\oplus$）；因 $k = 0.1 > 0$，故必须满足 **$u_{I2} > 0$（取正值）**。",
        "key": "T 形网络 $A_u=-120$；除法器 $u_O=-10\\frac{u_{I1}}{u_{I2}}$，因 $k>0$ 须 $u_{I2}>0$ 保证负反馈",
    })

    # ==================== 第6章 波形的发生和信号的转换 ====================
    add({
        "id": "aeo-s-32", "ch": 5, "chCode": "第6章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
        "origType": "课件原例", "t": "电路分析题", "w": 10,
        "ex": "课件原例 · 6.2 例 7.2.2 滞回比较器波形与回差",
        "img": ["./images/analog-electronics-opto/aeo_ch6_hyst_ex722.webp"],
        "q": "（第6章第2节课件例 7.2.2）某反相输入滞回比较器的输入波形 $u_I(t)$、输出波形 $u_O(t)$ 及电压传输特性如【图1】所示。\n（1）根据图（c）电压传输特性，写出该比较器的高/低输出电平 $U_{OH}, U_{OL}$、上下阈值电压 $U_{T+}, U_{T-}$ 及回差电压 $\\Delta U_T$；\n（2）结合图（a）（b）说明：为何当 $u_I(t)$ 在首次越过 $+3\\text{V}$ 后，即使在 $+3\\text{V}$ 与 $-3\\text{V}$ 之间多次上下波动，输出电压 $u_O(t)$ 仍保持 $-9\\text{V}$ 不翻转？这体现了滞回比较器的什么工程优点？",
        "o": [], "a": [],
        "ans": "（1）**三要素与回差参数**：\n由图（c）直接读出：\n- 输出高电平 $U_{OH} = +9\\text{V}$，输出低电平 $U_{OL} = -9\\text{V}$；\n- 上阈值（$u_I$ 单调增大触发翻转）$U_{T+} = +3\\text{V}$；\n- 下阈值（$u_I$ 单调减小触发翻转）$U_{T-} = -3\\text{V}$；\n- 回差电压（门限宽度）：$\\Delta U_T = U_{T+} - U_{T-} = 3 - (-3) = 6\\text{V}$。\n\n（2）**滞回抗干扰机理**：\n- 当 $u_I$ 从下方单调增大并超过 $+3\\text{V}$ 时，$u_O$ 由 $+9\\text{V}$ 向下跃变为 $-9\\text{V}$；\n- 输出变为 $-9\\text{V}$ 后，经正反馈网络自动将同相端参考门限拉低至下阈值 $U_{T-} = -3\\text{V}$；\n- 因此只要 $u_I$ 的波动幅度未跌破 $-3\\text{V}$，净输入极性不会反转，输出稳稳保持 $-9\\text{V}$，直到 $u_I$ 真正下降穿过 $-3\\text{V}$ 时才重新跃变回 $+9\\text{V}$。\n- **工程优点**：① 具有回差电压 $\\Delta U_T$，**抗干扰能力强**（能屏蔽叠加在输入信号上的小幅噪声毛刺）；② 引入正反馈，**输出状态转换速度快**。",
        "key": "$U_{OH}/U_{OL}=\\pm 9\\text{V}$，$U_{T\\pm}=\\pm 3\\text{V}$，回差 $6\\text{V}$；中间区域保持原态不翻转，抗干扰强、翻转快",
    })

    add({
        "id": "aeo-s-33", "ch": 5, "chCode": "第6章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
        "origType": "课件考点", "t": "单选题", "w": 2,
        "q": "（6.1 LC 正弦波振荡）在高频（$>1\\text{MHz}$）LC 正弦波振荡电路中，放大环节一般不选用通用集成运放而采用高频分立 BJT，且常采用（　）组态。",
        "o": [
            "共射极组态",
            "共集电极组态",
            "共基极组态",
            "差分双端输出组态",
        ],
        "a": ["C"],
        "ans": "答案：C。\n解析：课件 6.1 P10 指出：LC 振荡电路频率很高（$>1\\text{MHz}$），通用集成运放频带较窄会引入附加相移影响振荡频率；分立高频 BJT 中**共基极组态**通频带最宽、输入输出同相且电压放大能力强，最适合高频 LC 振荡。",
        "key": "高频 LC 振荡（$>1\\text{MHz}$）常采用高频 BJT 共基极放大器",
    })

    add({
        "id": "aeo-s-34", "ch": 5, "chCode": "第6章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
        "origType": "课件考点", "t": "单选题", "w": 2,
        "q": "（6.2.2 比较器限幅）在单限电压比较器中，将双向稳压管接在**运放反馈通路**中（而非直接接在输出端对地），其主要优点不包括（　）。",
        "o": [
            "稳压管击穿时形成负反馈，使运放净输入电压和输入电流近似为零，保护输入级",
            "运放不进入深度饱和区，输出状态转换速度更快",
            "对负载电阻 $R_L$ 大小的影响较小",
            "可以将比较器自动改造成正弦波振荡器",
        ],
        "a": ["D"],
        "ans": "答案：D。\n解析：课件 6.2 P5 总结了稳压管接在反馈通路中的优点：稳压管击穿后形成负反馈使节点近似虚地，保护运放输入级且避免深度饱和、加快翻转速度；但它仍是电压比较器，并非正弦波振荡器。",
        "key": "稳压管接反馈通路：虚地保护输入级 + 避免深饱和加快翻转",
    })

    add({
        "id": "aeo-s-35", "ch": 5, "chCode": "第6章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
        "origType": "课件考点", "t": "填空题", "w": 2,
        "q": "（6.3.3 波形变换）写出下列波形变换最常用的基本单元电路：方波变三角波用____电路；三角波变方波用____电路；正弦波变矩形波用____电路；正弦波变二倍频正弦波可用____。",
        "o": [], "a": ["积分", "微分", "电压比较器", "模拟乘法器"],
        "aliases": {
            "积分": ["积分运算", "积分电路"],
            "微分": ["微分运算", "微分电路"],
            "电压比较器": ["比较器", "过零比较器", "单限比较器"],
            "模拟乘法器": ["乘法器"],
        },
        "ans": "答案：积分；微分；电压比较器；模拟乘法器。\n解析：课件 6.3 P4 完整对照：方波→三角波（积分）、三角波→方波（微分）、正弦波→矩形波（电压比较器）、正弦波→二倍频（模拟乘法器，利用 $\\sin^2\\omega t = \\frac{1-\\cos 2\\omega t}{2}$）。",
        "key": "方→三角(积分)、三角→方(微分)、正弦→矩形(比较器)、正弦→二倍频(乘法器)",
    })

    add({
        "id": "aeo-s-36", "ch": 5, "chCode": "第6章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
        "origType": "课件考点", "t": "单选题", "w": 2,
        "q": "（6.4 信号转换）关于精密整流电路与电压-频率（V-F）转换电路，下列说法正确的是（　）。",
        "o": [
            "普通二极管整流可直接精确整流峰值为 $50\\text{mV}$ 的微弱正弦信号",
            "精密整流电路利用集成运放的高开环增益消除了二极管死区电压影响，适合微弱交流信号整流",
            "电流-电压（I-V）转换电路要求信号源内阻 $R_s$ 远小于电路输入电阻 $R_{if}$",
            "电压-频率（V-F）转换电路是将输入脉冲频率转换为直流电压的电路",
        ],
        "a": ["B"],
        "ans": "答案：B。\n解析：普通二极管有约 $0.5\\sim 0.7\\text{V}$ 死区压降，无法直接整流毫伏级微弱信号，**精密整流电路**将二极管置于运放反馈环内消除了死区；I-V 转换要求 $R_s \\gg R_{if}$ 精度才高；V-F 转换（压控振荡，含电荷平衡式和复位式）是将**直流电压转为成比例的频率**。",
        "key": "精密整流消死区可整微弱信号；I-V 需 $R_s\\gg R_{if}$；V-F 将直流电压转为频率",
    })

    # ==================== 第7章 直流电源 ====================
    add({
        "id": "aeo-s-37", "ch": 6, "chCode": "第7章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
        "origType": "课件考点", "t": "单选题", "w": 2,
        "q": "（7.2–7.3 桥式整流与电容滤波）单相桥式整流电路变压器副边电压有效值 $U_2 = 20\\text{V}$。纯电阻负载无滤波时输出电压平均值约为（　）；接入大容量滤波电容（满足 $R_LC \\ge (3\\sim 5)T/2$）带载时输出电压平均值近似估算为（　）；空载时约为（　）。",
        "o": [
            "$9\\text{V}$；$20\\text{V}$；$24\\text{V}$",
            "$18\\text{V}$；$24\\text{V}$；$28.3\\text{V}$",
            "$18\\text{V}$；$28.3\\text{V}$；$24\\text{V}$",
            "$20\\text{V}$；$24\\text{V}$；$40\\text{V}$",
        ],
        "a": ["B"],
        "ans": "答案：B。\n解析：单相桥式整流三组必背系数：\n- 纯阻无滤波：$U_L = 0.9 U_2 = 0.9 \\times 20 = 18\\text{V}$；\n- 电容滤波带载估算：$U_L \\approx 1.2 U_2 = 1.2 \\times 20 = 24\\text{V}$；\n- 电容滤波空载：$U_L = \\sqrt{2} U_2 \\approx 1.414 \\times 20 \\approx 28.3\\text{V}$。",
        "key": "单相桥式三系数：无滤波 $0.9U_2$，电容滤波带载 $1.2U_2$，空载 $\\sqrt{2}U_2$",
    })

    add({
        "id": "aeo-s-38", "ch": 6, "chCode": "第7章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
        "origType": "课件考点", "t": "判断题", "w": 2,
        "q": "（7.3.1 电容滤波特点）在单相桥式整流电路输出端并联大容量滤波电容后，输出电压平均值升高、脉动系数减小，同时整流二极管的导通角减小（小于 $180^\\circ$）、流过二极管的瞬时峰值电流显著增大。",
        "o": [], "a": ["对"],
        "ans": "答案：对。\n解析：课件 7.1 P12 重点强调：电容滤波使二极管仅在 $u_2 > u_C$ 的极窄波峰区间内导通给电容补充全部电荷，因此导通角远小于 $180^\\circ$，瞬时冲击电流 $i_D$ 很大，选整流管时电流定额须留充足余量。",
        "key": "电容滤波：均值升、脉动降、导通角小（$<180^\\circ$）、瞬时冲击电流大",
    })

    add({
        "id": "aeo-s-39", "ch": 6, "chCode": "第7章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
        "origType": "课件考点", "t": "单选题", "w": 2,
        "q": "（7.2 三相整流电路）在三相桥式整流电路中，上桥臂 $D_1, D_2, D_3$ 共阴极，下桥臂 $D_4, D_5, D_6$ 共阳极。任意时刻的导通规律是（　）。",
        "o": [
            "共阴极组中阳极电位最低的导通；共阳极组中阴极电位最高的导通",
            "共阴极组中阳极电位最高的导通；共阳极组中阴极电位最低的导通",
            "六只二极管同时导通",
            "任意时刻仅有一只二极管导通",
        ],
        "a": ["B"],
        "ans": "答案：B。\n解析：课件 7.1 P8：共阴极组（$D_1,D_2,D_3$）中阳极电位最高的管子优先正偏导通并将其余两管钳位反偏；共阳极组（$D_4,D_5,D_6$）中阴极电位最低的管子优先导通，每时刻上下各导通一只组成回路。",
        "key": "三相整流口诀：共阴极看阳极最高，共阳极看阴极最低",
    })

    add({
        "id": "aeo-s-40", "ch": 6, "chCode": "第7章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
        "origType": "课件考点", "t": "电路分析题", "w": 12,
        "ex": "课件核心 · 7.4 稳压管稳压电路限流电阻 R 上下限设计",
        "q": "（第7章第4节课件核心设计）设计一稳压管稳压电路，要求输出稳定电压 $U_O = 6\\text{V}$，负载电流变化范围 $I_L = 0 \\sim 20\\text{mA}$，电网波动使直流输入电压 $U_I$ 在 $12\\text{V} \\pm 10\\%$（即 $10.8\\text{V} \\sim 13.2\\text{V}$）范围内变化。所选稳压管参数：$U_Z = 6\\text{V}$，$I_{Z\\min} = 5\\text{mA}$，$I_{Z\\max} = 40\\text{mA}$，动态电阻 $r_z = 10\\Omega$。\n（1）求限流电阻 $R$ 的合理取值范围 $[R_{\\min}, R_{\\max}]$；\n（2）若取标称电阻 $R = 180\\Omega$，估算该稳压电路的输出电阻 $R_o$ 与稳压系数 $S_r$（按 $U_I = 12\\text{V}$ 计算）。",
        "o": [], "a": [],
        "ans": "（1）**求限流电阻 $R$ 的上下限**：\n- 下限 $R_{\\min}$ 由“输入最高（$U_{I\\max}=13.2\\text{V}$）、负载最轻（$I_{L\\min}=0$）时 $I_Z \\le I_{Z\\max}$”决定：\n$$R_{\\min} = \\frac{U_{I\\max} - U_Z}{I_{Z\\max} + I_{L\\min}} = \\frac{13.2 - 6}{40\\text{mA} + 0} = 180\\Omega$$\n- 上限 $R_{\\max}$ 由“输入最低（$U_{I\\min}=10.8\\text{V}$）、负载最重（$I_{L\\max}=20\\text{mA}$）时 $I_Z \\ge I_{Z\\min}$”决定：\n$$R_{\\max} = \\frac{U_{I\\min} - U_Z}{I_{Z\\min} + I_{L\\max}} = \\frac{10.8 - 6}{5\\text{mA} + 20\\text{mA}} = 192\\Omega$$\n故限流电阻取值范围为 **$180\\Omega \\le R \\le 192\\Omega$**。\n\n（2）**当 $R = 180\\Omega$ 时的性能指标**：\n- 输出电阻：$R_o = r_z \\parallel R = 10\\Omega \\parallel 180\\Omega \\approx 9.47\\Omega \\approx r_z$；\n- 稳压系数：$S_r \\approx \\frac{r_z}{R}\\cdot\\frac{U_I}{U_O} = \\frac{10}{180} \\times \\frac{12}{6} \\approx 0.111$。",
        "key": "$R_{\\min}=\\frac{U_{I\\max}-U_Z}{I_{Z\\max}+I_{L\\min}}=180\\Omega$，$R_{\\max}=\\frac{U_{I\\min}-U_Z}{I_{Z\\min}+I_{L\\max}}=192\\Omega$；$R_o\\approx 9.47\\Omega$，$S_r\\approx 0.111$",
        "walk": {
            "title": "稳压管限流电阻双极限计算模板",
            "lines": [
                ["防烧管（定 $R_{\\min}$）：最高 $U_{I\\max}$ + 最小 $I_{L\\min}$ 配最大 $I_{Z\\max}$", "$(13.2-6)/40\\text{mA}=180\\Omega$。"],
                ["防脱稳（定 $R_{\\max}$）：最低 $U_{I\\min}$ + 最大 $I_{L\\max}$ 配最小 $I_{Z\\min}$", "$(10.8-6)/(5+20)\\text{mA}=192\\Omega$。"],
                ["性能指标：$R_o=r_z\\parallel R$，$S_r\\approx\\frac{r_z}{R}\\cdot\\frac{U_I}{U_O}$", "稳压系数和输出电阻均越小越好。"],
            ],
        },
    })

    add({
        "id": "aeo-s-41", "ch": 6, "chCode": "第7章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
        "origType": "课件考点", "t": "单选题", "w": 2,
        "q": "（7.5.2 三端稳压器 W7800 应用）在 W7800 系列三端集成稳压器的基本应用电路中，输入端电容 $C_i$（一般 $<1\\mu\\text{F}$）、输出端电容 $C_o$ 以及反并在输出-输入端之间的二极管各自的主要作用是（　）。",
        "o": [
            "$C_i$ 用来升压；$C_o$ 用来整流；二极管用来指示电源通断",
            "$C_i$ 抵消输入长线电感效应防自激；$C_o$ 消除输出高频噪声；二极管在 $C_o$ 较大且输入端断开/短路时保护稳压器免遭反灌损坏",
            "$C_i$ 与 $C_o$ 构成 LC 振荡器；二极管用于稳幅",
            "三者均用于提高输入交流电的频率",
        ],
        "a": ["B"],
        "ans": "答案：B。\n解析：课件 7.1 P24 原文要点：$C_i$（$<1\\mu\\text{F}$）抵消输入引线较长时的电感效应、防止自激振荡；$C_o$ 消除输出高频噪声并改善脉冲负载响应；当 $C_o$ 较大时，若输入端突然断开或短路，$C_o$ 反向放电会损坏稳压器，故需反并保护二极管提供泄放通路。",
        "key": "$C_i$ 防自激，$C_o$ 滤高频噪声，反并二极管防 $C_o$ 反灌烧毁稳压器",
    })

    add({
        "id": "aeo-s-42", "ch": 6, "chCode": "第7章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
        "origType": "课件考点", "t": "填空题", "w": 2,
        "q": "（7.5.1 串联型稳压电路）在基本调整管串联稳压电路中，输出电压 $U_O = U_Z - U_{BE}$，为保证调整管正常工作在放大区，输入电压必须满足 $U_I \\ge$____；具有放大环节的串联型稳压电路从反馈角度看，本质上是一个____负反馈电路。",
        "o": [], "a": ["U_O+U_CES", "电压串联"],
        "aliases": {
            "U_O+U_CES": ["UO+UCES", "U_O + U_{CES}", "U_o+U_CES", "Uo+Uces"],
            "电压串联": ["电压串联负反馈"],
        },
        "ans": "答案：$U_O + U_{CES}$；电压串联。\n解析：调整管管压降 $U_{CE}=U_I-U_O \\ge U_{CES}$ 才能工作在放大区，即 $U_I \\ge U_O + U_{CES}$；串联稳压电路对输出电压采样并与基准电压串联比较，本质是**电压串联负反馈**（稳定输出电压、大幅降低输出电阻）。",
        "key": "调整管放大条件 $U_I\\ge U_O+U_{CES}$；串联稳压本质是电压串联负反馈",
    })

    # Additional high-signal slide coverage across Ch1-Ch7 (objective & compact calculations)
    extra_slide_qs = [
        {
            "id": "aeo-s-43", "ch": 0, "chCode": "第1章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
            "origType": "课件考点", "t": "单选题", "w": 2,
            "q": "（1.2.4 二极管微变等效）某硅二极管工作在正向导通静态点 $I_D = 2.6\\text{mA}$（室温 $U_T = 26\\text{mV}$），当叠加 $10\\text{mV}$ 低频小信号正弦电压时，其交流动态电阻 $r_d$ 约为（　）。",
            "o": ["$1\\Omega$", "$10\\Omega$", "$100\\Omega$", "$260\\Omega$"],
            "a": ["B"],
            "ans": "答案：B。\n解析：由课件 1.2 P18 公式 $r_d \\approx \\frac{U_T}{I_D} = \\frac{26\\text{mV}}{2.6\\text{mA}} = 10\\Omega$。",
            "key": "二极管微变动态电阻 $r_d = U_T / I_D = 26\\text{mV} / I_D(\\text{mA})$",
        },
        {
            "id": "aeo-s-44", "ch": 0, "chCode": "第1章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
            "origType": "课件考点", "t": "单选题", "w": 2,
            "q": "（1.4.2 耗尽型 MOSFET）N 沟道耗尽型 MOSFET 在 $u_{GS} = 0$ 时就存在导电沟道，其物理原因是（　）。",
            "o": [
                "衬底与漏极之间发生雪崩击穿",
                "制造时在栅极下方的 $\\text{SiO}_2$ 绝缘层中预先掺入了大量正离子，感应出了反型层沟道",
                "栅极与源极之间直接短路",
                "温度升高导致本征激发形成沟道",
            ],
            "a": ["B"],
            "ans": "答案：B。\n解析：课件 1.4 P18 原文：N 沟道耗尽型 MOSFET 在栅极下方 $\\text{SiO}_2$ 层中掺入大量正离子，使 $u_{GS}=0$ 时已感应出反型层导电沟道；$u_{GS}>0$ 沟道增宽，$u_{GS}<0$ 沟道变窄直至夹断电压 $U_P$。",
            "key": "耗尽型 NMOS：$\\text{SiO}_2$ 中预掺正离子，故 $u_{GS}=0$ 已有沟道，$u_{GS}$ 可正可负",
        },
        {
            "id": "aeo-s-45", "ch": 1, "chCode": "第2章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
            "origType": "课件考点", "t": "单选题", "w": 2,
            "q": "（2.2 性能指标）放大电路在正弦输入下最大不失真输出电压峰峰值测得为 $U_{opp} = 14.14\\text{V}$，则其最大不失真输出电压有效值 $U_{om}$ 约为（　）。",
            "o": ["$14.14\\text{V}$", "$10\\text{V}$", "$7.07\\text{V}$", "$5\\text{V}$"],
            "a": ["D"],
            "ans": "答案：D。\n解析：课件 2.1 P18：$U_{opp} = 2\\sqrt{2}\\,U_{om}$，故 $U_{om} = \\frac{14.14}{2\\sqrt{2}} \\approx 5\\text{V}$。（峰值 $U_{oM}=7.07\\text{V}$，有效值再除以 $\\sqrt{2}$ 得 $5\\text{V}$。）",
            "key": "$U_{opp} = 2\\sqrt{2}\\,U_{om}$，峰峰值换有效值须除以 $2\\sqrt{2}$",
        },
        {
            "id": "aeo-s-46", "ch": 1, "chCode": "第2章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
            "origType": "课件考点", "t": "判断题", "w": 2,
            "q": "（2.5.2 共基放大电路）共基极放大电路的输入电流是发射极电流 $i_e$、输出电流是集电极电流 $i_c$，因此没有电流放大能力，但其输出与输入电压同相、电压放大能力较强且通频带较宽。",
            "o": [], "a": ["对"],
            "ans": "答案：对。\n解析：课件 2.3 P14 原文总结：共基电流放大倍数 $\\alpha = \\frac{\\beta}{1+\\beta} < 1$（无电流放大），电压放大倍数与共射相当且同相，高频性能好、通频带宽。",
            "key": "共基特点：无电流放大、同相高电压增益、输入电阻低、通频带宽",
        },
        {
            "id": "aeo-s-47", "ch": 2, "chCode": "第3章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
            "origType": "课件考点", "t": "填空题", "w": 2,
            "q": "（3.2.2 差分放大动态总结）对称长尾式差分放大电路中，无论单端输入还是双端输入，其差模输入电阻均为 $R_{id} =$____；双端输出时输出电阻 $R_o =$____，单端输出时输出电阻 $R_o =$____。",
            "o": [], "a": ["2(R_b+r_be)", "2R_c", "R_c"],
            "aliases": {
                "2(R_b+r_be)": ["2(Rb+rbe)", "2rbe", "2r_be", "2(R_b + r_{be})"],
                "2R_c": ["2Rc", "2R_C", "2RC"],
                "R_c": ["Rc", "R_C", "RC"],
            },
            "ans": "答案：$2(R_b+r_{be})$（若无 $R_b$ 则为 $2r_{be}$）；$2R_c$；$R_c$。\n解析：课件 3.2 P13 总结：差模输入电阻始终是单管共射的两倍；双端输出从两集电极间引出 $R_o=2R_c$，单端输出从单侧集电极对地引出 $R_o=R_c$。",
            "key": "差分 $R_{id}=2(R_b+r_{be})$；双出 $R_o=2R_c$，单出 $R_o=R_c$",
        },
        {
            "id": "aeo-s-48", "ch": 2, "chCode": "第3章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
            "origType": "课件考点", "t": "单选题", "w": 2,
            "q": "（3.3.3 集成运放特性）关于集成运放的电压传输特性 $u_O = f(u_P - u_N)$，下列说法错误的是（　）。",
            "o": [
                "开环差模放大倍数 $A_{od}$ 越大，线性区越窄",
                "工作在线性区并引入深度负反馈时，$u_P \\approx u_N$（虚短），且 $A_{od}$ 越大虚短近似误差越小",
                "由于差模输入电阻 $r_{id}$ 很大，无论在线性区还是非线性区均满足虚断（$i_P = i_N \\approx 0$）",
                "当运放处于非线性工作区（电压比较器）时，仍然满足虚短（$u_P = u_N$）",
            ],
            "a": ["D"],
            "ans": "答案：D。\n解析：课件 3.3 P15：运放在非线性区输出饱和在 $\\pm U_{OM}$，此时 $u_P \\neq u_N$（**虚短失效**），但因 $r_{id}\\to\\infty$，**虚断依然成立**。",
            "key": "运放线性区：虚短+虚断；非线性区（比较器）：无虚短、有虚断",
        },
        {
            "id": "aeo-s-49", "ch": 3, "chCode": "第4章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
            "origType": "课件考点", "t": "单选题", "w": 2,
            "q": "（4.5 负反馈与非线性失真）关于负反馈对非线性失真和通频带的影响，下列说法正确的是（　）。",
            "o": [
                "负反馈不仅能抑制放大电路内部产生的失真，还能消除输入信号本身自带的波形失真",
                "负反馈只能抑制反馈环内部产生的非线性失真，对输入信号本身已含有的失真无法抑制",
                "引入负反馈后，通频带压缩为原来的 $1/(1+AF)$",
                "串联负反馈会使反馈支路外侧并联的基极偏置电阻 $R_b$ 同步增大 $(1+AF)$ 倍",
            ],
            "a": ["B"],
            "ans": "答案：B。\n解析：课件 4.3 P6 & P10 强调：① 负反馈仅抑制环内产生的失真，对输入自带失真无效；② 通频带**展宽** $(1+AF)$ 倍；③ 串联负反馈只增大反馈环内的输入电阻，与环外偏置电阻 $R_b$ 无关。",
            "key": "负反馈只抑环内失真、展宽频带 $(1+AF)$ 倍、不改环外 $R_b$",
        },
        {
            "id": "aeo-s-50", "ch": 4, "chCode": "第5章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
            "origType": "课件考点", "t": "判断题", "w": 2,
            "q": "（5.1.4 实用微分电路）基本微分运算电路在高频下放大倍数极大，极易受高频噪声干扰甚至产生自激振荡，因此在实用微分电路中常在输入电容支路串联限流小电阻，并在反馈电阻两端并联小电容以抑制高频增益。",
            "o": [], "a": ["对"],
            "ans": "答案：对。\n解析：课件 5.1 P12 实用微分电路正是通过串入输入保护电阻（抑制高频增益与冲击电流）和并入反馈补偿电容（改善相位裕度）来消除高频噪声和自激。",
            "key": "实用微分：输电容串小电阻 + 反馈电阻并小电容，防高频噪声与自激",
        },
        {
            "id": "aeo-s-51", "ch": 5, "chCode": "第6章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
            "origType": "课件考点", "t": "单选题", "w": 2,
            "q": "（6.2.3 带参考电压的滞回比较器）若要使过零对称滞回比较器的电压传输特性曲线整体向左或向右平移，最直接的电路改动方法是（　）。",
            "o": [
                "把反馈电阻 $R_2$ 换成电容",
                "在同相端分压电阻 $R_1$ 的原接地端接入直流参考电压 $U_{REF}$",
                "增大运放的电源电压 $\\pm V_{CC}$",
                "将正反馈改为深度负反馈",
            ],
            "a": ["B"],
            "ans": "答案：B。\n解析：课件 6.2 P10 原文：把 $R_1$ 的接地端改接参考电压 $U_{REF}$，可将滞回比较器的中心阈值由 $0$ 平移至非零值，从而实现传输特性曲线的左右平移。",
            "key": "在 $R_1$ 接地端加 $U_{REF}$ 可平移滞回比较器传输特性",
        },
        {
            "id": "aeo-s-52", "ch": 5, "chCode": "第6章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
            "origType": "课件考点", "t": "单选题", "w": 2,
            "q": "（6.3.2–6.3.3 三角波与锯齿波发生电路）在三角波发生电路基础上改造为**锯齿波发生电路**的核心思路是（　）。",
            "o": [
                "取消滞回比较器，仅保留积分电路",
                "利用二极管和电位器分离积分电容的正向与反向充放电支路，使充电与放电时间常数显著不等",
                "将积分电路替换为电压跟随器",
                "提高电源电压频率",
            ],
            "a": ["B"],
            "ans": "答案：B。\n解析：课件 6.3 P3：通过二极管引导正负向电流流经电位器 $R_W$ 的不同分段（上小下大），使上升斜率与下降斜率不对称，即可将对称三角波演变为锯齿波。",
            "key": "三角波→锯齿波：二极管+电位器分离充放电路径，使充放电时间常数不等",
        },
        {
            "id": "aeo-s-53", "ch": 6, "chCode": "第7章", "paper": "SLIDE-EX", "paperLabel": "光信课件原例与习题",
            "origType": "课件考点", "t": "单选题", "w": 2,
            "q": "（7.3.2 倍压整流电路）关于二倍压及多倍压整流电路的适用场合，下列说法正确的是（　）。",
            "o": [
                "适用于要求低电压、超大输出电流的工业大功率负载",
                "适用于要求高直流输出电压、小负载电流的场合，可在不提高变压器副边电压的情况下获得多倍峰值电压",
                "倍压整流电路无需使用滤波电容",
                "二倍压整流电路的输出电压恒等于 $0.9 U_2$",
            ],
            "a": ["B"],
            "ans": "答案：B。\n解析：倍压整流依靠多组二极管与电容交替充放电叠加电压（二倍压空载输出约 $2\\sqrt{2}U_2$），但带载能力较弱，因此主要适用于高压小电流场景（如光电倍增管偏压、高压偏置源等，与光信专业应用密切相关！）。",
            "key": "倍压整流：适用于高压、小电流负载（如光电倍增管偏置）",
        },
    ]
    qs.extend(extra_slide_qs)
    return qs


def build_synced_classic_questions():
    """
    Adapt strictly syllabus-aligned classic questions from `analog-electronics.json`
    into 光信's 7-chapter numbering:
      - Excludes AE Ch4 (频率响应/波特图), 有源滤波器, and 调幅调制 questions outside 光信 7-ch syllabus
      - Remaps AE Ch5->3, Ch6->4, Ch7->5; splits AE Ch8 into Opto Ch3 (3.2.3 互补输出级) & Ch7 (直流电源)
      - Remaps AE p07-10 (单相桥式整流) -> Opto Ch7 (6) & AE p07-21 (7805 集成稳压) -> Opto Ch7 (6)
    """
    if not AE_SRC_PATH.exists():
        return []
    ae = json.loads(AE_SRC_PATH.read_text(encoding="utf-8"))

    # Curated IDs per Opto target chapter (0..6) — verified high quality, zero out-of-scope leakage
    SELECTED: dict[int, list[str]] = {
        # Ch 1 (0): 常用半导体器件
        0: [
            "ae-r17-1", "ae-r17-4", "ae-r17-14",
            "ae-hw-1", "ae-hw-2", "ae-hw-3", "ae-hw-4",
            "ae-hb-1", "ae-hb-2", "ae-hb-3",
            "ae-p07-1", "ae-p07-2", "ae-p07-4", "ae-p07-13", "ae-p07-17",
            "ae-p0203-1", "ae-p0203-2", "ae-p0203-4", "ae-p0203-9", "ae-p0203-10",
            "ae-p0203-21", "ae-p0203-29", "ae-hw-37", "ae-hw-38", "ae-hw-71",
            "ae-past-15-2", "ae-past-16-1", "ae-past-16-3",
        ],
        # Ch 2 (1): 基本放大电路
        1: [
            "ae-r17-3", "ae-r17-8", "ae-r17-10", "ae-r17-11",
            "ae-hw-5", "ae-hw-6", "ae-hw-7", "ae-hw-8",
            "ae-hb-4", "ae-hb-5",
            "ae-p07-3", "ae-p07-11", "ae-p07-12", "ae-p07-18",
            "ae-p0203-15", "ae-p0203-17", "ae-p0203-22", "ae-p0203-25",
            "ae-hw-72", "ae-hw-73", "ae-hw-74", "ae-hw-75",
            "ae-past-10-10", "ae-past-15-8", "ae-past-16-5",
        ],
        # Ch 3 (2): 集成运算放大电路 (含多级、差分、电流源 + 3.2.3 互补输出级 OTL/OCL)
        2: [
            "ae-r17-5", "ae-r17-12",
            "ae-hw-9", "ae-hw-10", "ae-hw-11", "ae-hw-12", "ae-hw-13",
            "ae-p07-5", "ae-p07-6", "ae-p07-14",
            "ae-p0203-3", "ae-p0203-8", "ae-p0203-11", "ae-p0203-14",
            "ae-p0203-18", "ae-p0203-26", "ae-p0203-32",
            "ae-hw-44", "ae-hw-ref-10", "ae-past-15-4", "ae-past-16-4",
            # 3.2.3 直接耦合互补输出级 (from AE Ch8)
            "ae-r17-9", "ae-hw-32", "ae-hw-33", "ae-hw-34", "ae-p07-15",
            "ae-p0203-7", "ae-p0203-13", "ae-past-10-4",
        ],
        # Ch 4 (3): 放大电路中的反馈
        3: [
            "ae-r17-6", "ae-r17-16",
            "ae-hw-19", "ae-hw-20", "ae-hw-21", "ae-hw-22",
            "ae-hb-6", "ae-hb-7", "ae-hb-8", "ae-hb-9", "ae-hb-10",
            "ae-p07-7", "ae-p07-8",
            "ae-p0203-5", "ae-p0203-6", "ae-p0203-12", "ae-p0203-19",
            "ae-p0203-28", "ae-p0203-30",
            "ae-hw-46", "ae-hw-49", "ae-hw-51",
            "ae-past-10-6", "ae-past-10-12", "ae-past-15-5", "ae-past-15-6", "ae-past-16-6",
        ],
        # Ch 5 (4): 信号的运算和处理 (不含滤波，含运算与模拟乘法器)
        4: [
            "ae-r17-2", "ae-r17-13",
            "ae-hw-23", "ae-hw-24", "ae-hw-25",
            "ae-hb-11", "ae-hb-12", "ae-hb-13",
            "ae-p07-19", "ae-p0203-20",
            "ae-hw-56", "ae-hw-58", "ae-hw-ref-2",
            "ae-past-15-1", "ae-past-15-10", "ae-past-16-2",
        ],
        # Ch 6 (5): 波形的发生和信号的转换 (振荡 + 比较器 + 非正弦波 + 精密整流)
        5: [
            "ae-hw-27", "ae-hw-28", "ae-hw-29", "ae-hw-30", "ae-hw-31",
            "ae-hb-14",
            "ae-p07-16", "ae-p0203-16", "ae-p0203-33", "ae-p0203-36",
            "ae-hw-64", "ae-hw-65", "ae-hw-66", "ae-hw-67", "ae-hw-68",
            "ae-past-10-1", "ae-past-10-13",
        ],
        # Ch 7 (6): 直流电源 (整流 + 滤波 + 稳压 + 串联稳压 + 三端稳压)
        6: [
            "ae-p07-10", "ae-p07-21",
            "ae-r17-7", "ae-r17-15",
            "ae-p0203-34",
            "ae-past-10-8", "ae-past-15-12", "ae-past-16-8",
        ],
    }

    by_id = {q["id"]: q for q in ae["questions"]}
    synced = []
    ch_codes = ["第1章", "第2章", "第3章", "第4章", "第5章", "第6章", "第7章"]

    for target_ch, id_list in SELECTED.items():
        for src_id in id_list:
            orig = by_id.get(src_id)
            if not orig:
                continue
            item = copy.deepcopy(orig)
            # Cleanly namespace ID and remap chapter to 光信 7-ch syllabus
            item["id"] = "aeo-" + src_id[3:] if src_id.startswith("ae-") else "aeo-" + src_id
            item["ch"] = target_ch
            item["chCode"] = ch_codes[target_ch]
            # Strip Telecom-specific video/blue-circle phrasing from source label
            item.pop("video", None)
            if item.get("paper") in ("HW-BLUE", "HW-REF", "QUIZ"):
                item["paper"] = "CLASSIC-HW"
                item["paperLabel"] = "教材经典题精选"
            else:
                item["paper"] = "PAST-SYNC"
                item["paperLabel"] = "历年真题精选"
            if isinstance(item.get("ex"), str):
                item["ex"] = item["ex"].replace("复习手册必考 · ", "高频母题 · ")
            # Clean old chapter-numbered prefixes in question stem that clash with 7-ch numbering
            item["q"] = re.sub(r"^（第8章[^）]*）", "（互补输出级经典题）", item["q"])
            synced.append(item)

    return synced


def build_flashcards():
    # (ch, cat, ask, back, tip)
    raw = [
        # Ch1: 常用半导体器件
        (0, "第1章 · 半导体器件", "N 型与 P 型半导体的掺杂、多子与少子",
         "N 型（掺五价磷/砷，施主）：多子自由电子，少子空穴；\nP 型（掺三价硼/镓，受主）：多子空穴，少子自由电子。",
         "多子由掺杂浓度决定；少子由本征激发决定，对温度极其敏感。"),
        (0, "第1章 · 半导体器件", "齐纳击穿 vs 雪崩击穿核心对比",
         "齐纳击穿：高掺杂、窄耗尽层、低反压（$<4\\text{V}$）、**负温度系数**；\n雪崩击穿：低掺杂、宽耗尽层、高反压（$>7\\text{V}$）、**正温度系数**。",
         "电击穿可逆（稳压管工作区），热击穿不可逆会烧毁 PN 结。"),
        (0, "第1章 · 半导体器件", "PN 结势垒电容 $C_B$ 与扩散电容 $C_D$ 的主导区间",
         "结电容 $C_J = C_B + C_D$（高频信号下显著）：\n正偏时非平衡少子多、耗尽层窄 → **扩散电容 $C_D \\gg C_B$**；\n反偏时少子极少 → **势垒电容 $C_B \\gg C_D$**。",
         "口诀：正扩散、反势垒。"),
        (0, "第1章 · 半导体器件", "二极管微变动态电阻 $r_d$ 与温度系数",
         "微变等效电阻：$r_d \\approx \\frac{U_T}{I_D} = \\frac{26\\text{mV}}{I_D}$；\n温度影响：硅管每升 $1^\\circ\\text{C}$ 正向压降降 $2\\sim 2.5\\text{mV}$；每升 $10^\\circ\\text{C}$ 反向饱和电流翻倍。",
         "微变模型须先求静态 $I_D$，再在纯交流回路中用 $r_d$ 替代二极管。"),
        (0, "第1章 · 半导体器件", "稳压管正常工作检验三步法",
         "① 算 $I_{Z\\max}=P_{ZM}/U_Z$；\n② 假设稳压（$U_O=U_Z$），算 $I_Z = \\frac{U_I-U_Z}{R} - \\frac{U_Z}{R_L}$；\n③ 校验 $I_{Z\\min} < I_Z < I_{Z\\max}$；若小于 $I_{Z\\min}$ 则按开路分压算 $U_O$。",
         "重载（$R_L$ 太小）或输入电压过低常导致 $I_Z < I_{Z\\min}$ 脱稳。"),
        (0, "第1章 · 半导体器件", "BJT 放大区条件与光电三极管特点",
         "BJT 放大区：发射结正偏、集电结反偏（NPN：$U_C>U_B>U_E$）；\n**光电三极管**：等效光电二极管+BJT，仅引出 C、E 极，$u_{CE}$ 足够大时 $i_C$ 仅由入射光强 $E$ 控制。",
         "光电三极管直接将光信号放大为集电极电流，是光信核心光敏器件。"),
        (0, "第1章 · 半导体器件", "增强型 vs 耗尽型 MOSFET 核心区别",
         "增强型 NMOS：$u_{GS}=0$ 无沟道，需 $u_{GS}>U_T$ 才感生沟道，恒流区 $u_{DS}\\ge u_{GS}-U_T$；\n耗尽型 NMOS：$\\text{SiO}_2$ 预掺正离子，$u_{GS}=0$ 已有沟道，$u_{GS}$ 可正可负，夹断电压 $U_P<0$。",
         "JFET 与耗尽型 MOS 用 $U_P, I_{DSS}$；增强型 MOS 用开启电压 $U_T$。"),

        # Ch2: 基本放大电路
        (1, "第2章 · 基本放大电路", "信号源与负载对输入电阻 $R_i$、输出电阻 $R_o$ 的要求",
         "电压源输入 → $R_i$ 越大越好；电流源输入 → $R_i$ 越小越好；\n稳定电压输出 → $R_o$ 越小越好；稳定电流输出 → $R_o$ 越大越好。",
         "口诀：压入大、流入小；压出小、流出大。"),
        (1, "第2章 · 基本放大电路", "BJT 小信号输入电阻 $r_{be}$ 与共射动态公式",
         "$r_{be} = r_{bb'} + (1+\\beta)\\frac{26\\text{mV}}{I_{EQ}}$；\n基本共射：$A_u = -\\frac{\\beta R_L'}{r_{be}}$，$R_i = R_b\\parallel r_{be}$，$R_o = R_c$（$R_L'=R_c\\parallel R_L$）。",
         "带信号源内阻 $R_s$ 时，源增益 $A_{us}=\\frac{R_i}{R_s+R_i}A_u$。"),
        (1, "第2章 · 基本放大电路", "分压式射极偏置稳 Q 原理与旁路电容 $C_e$",
         "稳 Q 链路：$T\\uparrow\\Rightarrow I_C\\uparrow\\Rightarrow U_E\\uparrow\\Rightarrow U_{BE}\\downarrow\\Rightarrow I_B\\downarrow\\Rightarrow I_C\\downarrow$；\n无 $C_e$ 时 $A_u=-\\frac{\\beta R_L'}{r_{be}+(1+\\beta)R_e}$；加 $C_e$ 后交流短路 $R_e$，既稳 $Q$ 又保高增益。",
         "不失真口诀（NPN 共射）：截顶（$Q$ 过低）饱底（$Q$ 过高）。"),
        (1, "第2章 · 基本放大电路", "BJT 三组态性能速查（CE / CC / CB）",
         "共射（CE）：反相、电压电流皆放大；\n共集（CC 射随）：同相、$A_u\\approx 1$、高 $R_i$、低 $R_o$；\n共基（CB）：同相、电压大、无电流放大、高频宽带。",
         "射随器输出电阻 $R_o=R_e\\parallel\\frac{r_{be}+R_b\\parallel R_s}{1+\\beta}$，别忘除以 $(1+\\beta)$。"),
        (1, "第2章 · 基本放大电路", "FET 自给偏压 vs 分压偏置及共源动态公式",
         "自给偏压 $U_{GS}=-I_D R < 0$（仅适用需负栅压管）；分压偏置 $U_{GS}$ 可正可负（通用所有 FET）；\n共源动态：$A_u=-g_m(R_d\\parallel R_L)$，$R_i\\approx R_{g3}+(R_{g1}\\parallel R_{g2})$，$R_o\\approx R_d$。",
         "增强型 NMOS 绝不能用自给偏压电路！"),
        (1, "第2章 · 基本放大电路", "复合管判定规则与共射-共基/共集-共基优势",
         "复合管：等效管型由第一只管（主管）决定，两管须满足电流通路自洽，$\\beta\\approx\\beta_1\\beta_2$；\n共射-共基：高增益 + 宽频带；共集-共基：高输入电阻 + 宽频带。",
         "看到高频宽带需求，立刻联想共基极或共射-共基/共集-共基组合。"),

        # Ch3: 集成运算放大电路
        (2, "第3章 · 集成运放与差分", "多级放大四种耦合方式对比（含光电耦合）",
         "直接耦合：可放直流、易集成（零漂重）；阻容耦合：$Q$ 点独立、不能放直流；\n变压器耦合：阻抗变换；**光电耦合**：电气隔离、抗干扰能力极强。",
         "多级动态分析：后级 $R_i$ 是前级负载，前级 $R_o$ 是后级内阻，$A_u=\\prod A_{ui}$。"),
        (2, "第3章 · 集成运放与差分", "长尾差分放大电路双出与单出公式汇总",
         "双出：$A_{ud}=-\\frac{\\beta(R_c\\parallel R_L/2)}{R_b+r_{be}}$，$A_{uc}=0$，$R_o=2R_c$；\n单出：$A_{ud}=\\pm\\frac{\\beta(R_c\\parallel R_L)}{2(R_b+r_{be})}$，$R_o=R_c$；\n无论单入双入：$R_{id}=2(R_b+r_{be})$。",
         "单端输出差模增益减半（别漏分母 2），且 $K_{CMR}=|A_{ud}/A_{uc}|$。"),
        (2, "第3章 · 集成运放与差分", "直接耦合互补输出级（OTL/OCL）与交越失真消除",
         "OCL（双电源无输出电容）：$P_{om}=\\frac{V_{CC}^2}{2R_L}$，$\\eta_{\\max}=78.5\\%$，$P_{T1\\max}\\approx 0.2P_{om}$；OTL（单电源有大电容）把 $V_{CC}$ 换为 $V_{CC}/2$。\n交越失真用二极管或可调 $U_{BE}$ 倍增电路提供微导通偏置（甲乙类）消除。",
         "交越失真出现在正弦波过零处，由发射结死区电压引起。"),
        (2, "第3章 · 集成运放与差分", "五大电流源公式与特点速背",
         "镜像：$I_{C1}=\\frac{\\beta}{\\beta+2}I_R\\approx I_R$；\n比例：$I_{C1}\\approx I_R\\frac{R_{e0}}{R_{e1}}$；\n微电流源：$I_{C1}\\approx\\frac{U_T}{R_e}\\ln\\frac{I_R}{I_{C1}}$（小电阻出微安电流）；\n加射随 & 威尔逊：误差降至 $O(1/\\beta^2)$，威尔逊温稳性极高。",
         "集成电路用电流源既可提供偏置，又可充当高交流等效电阻的有源负载。"),
        (2, "第3章 · 集成运放与差分", "有源负载差分放大电路与集成运放组成",
         "有源负载差分：差模电流翻倍（$\\Delta i_{C0}=2\\Delta i_{C1}$），单端输出增益等于双端输出，共模仍为 0；\n通用运放（如 F007）组成：输入级（差分）+ 中间级（共射）+ 输出级（互补）+ 偏置电路（电流源）。",
         "线性区有虚短+虚断；非线性区无虚短、仍有虚断。"),

        # Ch4: 放大电路中的反馈
        (3, "第4章 · 反馈放大电路", "瞬时极性法与交/直流反馈判别规则",
         "直流反馈（直流通路）稳 $Q$ 点；交流反馈（交流通路）改动态；\n瞬时极性法：相异端同极性为负反馈，相同端反极性为负反馈（核心看净输入被削弱）。",
         "反相级：共射、共源、运放反相端；同相级：共集、共基、运放同相端。"),
        (3, "第4章 · 反馈放大电路", "四种负反馈组态判别与性能影响八字口诀",
         "输出短接 $u_o=0$ 反馈消失为电压反馈，否则电流反馈；输入接不同端为串联，同节点为并联。\n性能八字口诀：**串增并减 $R_i$，压降流升 $R_o$**。",
         "还能使增益稳定性提高 $(1+AF)$ 倍、频带展宽 $(1+AF)$ 倍、减小环内非线性失真。"),
        (3, "第4章 · 反馈放大电路", "引入负反馈的一般原则（信号源与负载匹配）",
         "恒压源（小内阻）→ 串联负反馈；恒流源（大内阻）→ 并联负反馈；\n负载需稳压 → 电压负反馈；负载需稳流 → 电流负反馈。",
         "对应四种转换：压串 $U\\to U$，流串 $U\\to I$，压并 $I\\to U$，流并 $I\\to I$。"),
        (3, "第4章 · 反馈放大电路", "深度负反馈（$|1+AF|\\gg 1$）估算四步法",
         "① 判组态；② 令净输入量近似 0（串 $u_i\\approx u_f$，并 $i_i\\approx i_f$）；③ 求对应反馈系数 $F=X_f/X_o$ 得 $A_{xf}\\approx 1/F$；④ 按需乘/除 $R_L, R_s$ 换算为 $A_{uf}$ 或 $A_{usf}$。",
         "非电压串联组态切勿把 $1/F$ 直接当成电压放大倍数！"),
        (3, "第4章 · 反馈放大电路", "负反馈自激振荡条件与稳定性判据（$f_0$ vs $f_c$）",
         "平衡条件：$|\\dot{A}\\dot{F}|=1$ 且附加相移 $\\varphi_A+\\varphi_F=\\pm(2n+1)\\pi$；\n级数规律：一级（$\\le 90^\\circ$）、两级（$180^\\circ$ 时增益为 0）不自激，三级及以上易自激；\n判据：$f_0 < f_c$ 起振，$f_0 > f_c$ 或无 $f_0$ 则稳定。",
         "$f_0$ 是附加相移达 $-180^\\circ$ 的频率，$f_c$ 是 $|AF|=1$ 的频率。"),

        # Ch5: 信号的运算和处理
        (4, "第5章 · 信号运算与处理", "基本比例与 T 形网络反相比例公式",
         "反相比例：$u_O=-\\frac{R_f}{R_1}u_I$；同相比例：$u_O=\\left(1+\\frac{R_f}{R_1}\\right)u_I$；跟随器：$u_O=u_I$；\nT 形网络反相比例：$u_O=-\\frac{R_2+R_4+R_2R_4/R_3}{R_1}u_I$。",
         "T 形网络可在不使用超高阻值电阻的情况下同时实现高 $R_i$ 与高增益。"),
        (4, "第5章 · 信号运算与处理", "反相积分、基本微分与实用/逆函数微分电路",
         "反相积分：$u_O(t)=-\\frac{1}{RC}\\int u_I\\,\\mathrm{d}t + u_O(0)$（方波→三角波）；\n基本微分：$u_O=-RC\\frac{\\mathrm{d}u_I}{\\mathrm{d}t}$；实用微分在输入电容串小电阻、反馈电阻并小电容抑制高频噪声；逆函数微分把积分器放反馈通路。",
         "积分器别忘负号：$u_I>0$ 时输出线性下降！"),
        (4, "第5章 · 信号运算与处理", "对数运算、指数运算与模拟乘法器核心公式",
         "对数（PN 结在反馈）：$u_O=-U_T\\ln\\frac{u_I}{I_S R}$；指数（PN 结在输入）：$u_O=-I_S R e^{u_I/U_T}$；\n模拟乘法器：$u_O=k u_X u_Y$；串联乘方不宜超 3 个。",
         "乘法器接反馈通路实现除法/开方：开方要求 $u_I$ 与 $k$ 必须异号以保证负反馈！"),
        (4, "第5章 · 信号运算与处理", "差分比例电路与高输入电阻差分电路",
         "单运放差分：$u_O=\\frac{R_f}{R_1}(u_{I2}-u_{I1})$（参数对称时），缺点是输入电阻小、电阻调配不便；\n高输入电阻差分（仪表放大器）在前级增加同相比例/跟随缓冲，极大提高 $R_i$ 与 $K_{CMR}$。",
         "运算电路中同相端通常接平衡电阻 $R'=R_1\\parallel R_f$ 以减小失调电流误差。"),

        # Ch6: 波形的发生和信号的转换
        (5, "第6章 · 波形发生与转换", "正弦波振荡四组成、平衡/起振条件与 RC 文氏桥",
         "四组成：放大 + 选频 + 正反馈 + 稳幅；平衡 $|\\dot{A}\\dot{F}|=1,\\,\\varphi_A+\\varphi_F=2n\\pi$；起振 $|\\dot{A}\\dot{F}|>1$；\nRC 文氏桥（$<1\\text{MHz}$）：$f_0=\\frac{1}{2\\pi RC}$，$\\dot{F}(f_0)=1/3$，起振需 $1+\\frac{R_f}{R_1}>3$。",
         "文氏桥稳幅常用负温度系数热敏电阻（接 $R_f$）或二极管非线性限幅。"),
        (5, "第6章 · 波形发生与转换", "LC 振荡回路特性与三点式“射同余异”口诀",
         "LC 并联谐振：$f_0=\\frac{1}{2\\pi\\sqrt{LC}}$，低频感性、高频容性、谐振纯阻最大；高频（$>1\\text{MHz}$）常用高频 BJT 共基放大；\n三点式判断：**射同余异**（接发射极两电抗同性质，集-基间异性质）。",
         "石英晶体等效超高 $Q$ 值 LC 回路，频率稳定度最高。"),
        (5, "第6章 · 波形发生与转换", "电压比较器三要素与单限/滞回/窗口对比",
         "三要素：输出电平 $U_{OH}/U_{OL}$、阈值电压 $U_T$（令 $u_P=u_N$）、跃变方向；\n单限（1 阈值）；滞回（2 阈值，回差抗干扰、正反馈翻转快，加 $U_{REF}$ 可平移）；窗口（双运放 2 阈值，单调输入跃变两次）。",
         "滞回比较器在上下阈值之间波动时严格保持原输出电平不变！"),
        (5, "第6章 · 波形发生与转换", "矩形波、三角波与锯齿波周期与变换",
         "矩形波：$T=2R_3C\\ln\\left(1+\\frac{2R_1}{R_2}\\right)$（带二极管可调占空比）；\n三角波：滞回比较器 + 积分器首尾相连；锯齿波：利用二极管与电位器（上小下大）使充放电时间常数不等。",
         "波形变换：方→三角（积分）、三角→方（微分）、正弦→矩形（比较器）、正弦→二倍频（乘法器）。"),
        (5, "第6章 · 波形发生与转换", "三大信号转换电路：V-I / I-V、精密整流与 V-F 转换",
         "I-V 转换要求 $R_s \\gg R_{if}$ 提高精度；\n精密整流将二极管置于运放反馈环内，消除死区压降，可整流微弱交流电压；\nV-F 转换（电荷平衡式 / 复位式）将直流电压转为成比例的输出频率。",
         "精密全波整流理想输出 $u_O=|u_I|$（或 $-|u_I|$）。"),

        # Ch7: 直流电源
        (6, "第7章 · 直流电源", "直流电源四环节与单相桥式整流三参数",
         "四环节：变压器 → 整流 → 滤波 → 稳压；\n单相桥式（纯阻）：$U_L=0.9U_2$，$I_D=\\frac{1}{2}I_L$，$U_{RM}=\\sqrt{2}U_2$（半波 $U_L=0.45U_2$）。",
         "三相桥式口诀：共阴极阳极最高导通，共阳极阴极最低导通。"),
        (6, "第7章 · 直流电源", "电容滤波输出估算与四大电路特征",
         "空载 $U_L=\\sqrt{2}U_2$；带载且 $R_LC\\ge(3\\sim 5)T/2$ 时近似 **$U_L\\approx 1.2U_2$**；\n特征：均值升高、脉动减小、**二极管导通角 $<180^\\circ$、瞬时冲击电流极大**。",
         "倍压整流适用于高压、小电流负载（如光电倍增管偏压）。"),
        (6, "第7章 · 直流电源", "稳压管稳压电路指标与限流电阻 $R$ 上下限公式",
         "稳压系数 $S_r\\approx\\frac{r_z}{R}\\cdot\\frac{U_I}{U_O}$，输出电阻 $R_o=r_z\\parallel R\\approx r_z$；\n限流电阻：$\\frac{U_{I\\max}-U_Z}{I_{Z\\max}+I_{L\\min}} < R < \\frac{U_{I\\min}-U_Z}{I_{Z\\min}+I_{L\\max}}$。",
         "记忆：最高压最小载防烧管定 $R_{\\min}$；最低压最大载防脱稳定 $R_{\\max}$。"),
        (6, "第7章 · 直流电源", "串联型稳压电路与 W7800 / W117 三端稳压器",
         "基本调整管：$U_O=U_Z-U_{BE}$，放大条件 $U_I\\ge U_O+U_{CES}$；带放大环节串联稳压本质是电压串联负反馈，$U_O=(1+R_1/R_2)U_Z$；\nW7800：$C_i$（$<1\\mu\\text{F}$）防自激，$C_o$ 滤高频噪声，大 $C_o$ 须反并保护二极管防输入断开反灌烧毁芯片。",
         "W117 / LM317 输出端与调整端间基准电压 $U_{REF}=1.25\\text{V}$。"),
    ]

    cards = []
    for idx, (ch, cat, ask, back, tip) in enumerate(raw, 1):
        cards.append({
            "id": f"fc{idx}",
            "ch": ch,
            "cat": cat,
            "ask": sanitize_math(ask),
            "back": sanitize_math(back),
            "tip": sanitize_math(tip),
        })
    return cards


def build_examples():
    return [
        {
            "id": "aeo-ex1",
            "kind": "必考母题 · 第1章",
            "score": "10–12 分",
            "source": "光信第1章第2节课件原例（配高清电路图）",
            "linkId": "aeo-s-3",
            "title": "稳压管稳压电路四工况全判别（正常 / 重载脱稳 / 空载 / 低压）",
            "teacherKeys": "先算 $I_{Z\\max}=P_{ZM}/U_Z$ · 假设稳压求 $I_Z=I-I_O$ · 检验 $[I_{Z\\min}, I_{Z\\max}]$ · 失效立刻改算电阻分压",
            "subQ": "已知稳压管 $U_Z=6\\text{V}, I_{Z\\min}=10\\text{mA}, P_{ZM}=200\\text{mW}, R=500\\Omega$，分别判别 $U_I=20\\text{V}$ 时 $R_L=1\\text{k}\\Omega$、$100\\Omega$、开路以及 $U_I=7\\text{V}$ 时的输出电压与稳压性能。",
            "fullAns": "第一步：算允许最大电流 $I_{Z\\max}=200\\text{mW}/6\\text{V}\\approx 33.3\\text{mA}$。\n第二步：逐工况假设稳压成立算 $I_Z=\\frac{U_I-U_Z}{R}-\\frac{U_Z}{R_L}$：\n- $R_L=1\\text{k}\\Omega$：$I_Z=28-6=22\\text{mA}\\in[10,33.3]\\text{mA}$ → 正常稳压 $6\\text{V}$；\n- $R_L=100\\Omega$：$I_Z=28-60=-32\\text{mA}<0$ → 截止不稳压，分压 $U_O=\\frac{100}{600}\\times 20\\approx 3.33\\text{V}$；\n- 空载：$I_Z=28\\text{mA}\\in[10,33.3]\\text{mA}$ → 正常稳压；\n- $U_I=7\\text{V}$：最大总电流仅 $2\\text{mA}<10\\text{mA}$ → 无法稳压。",
            "tips": "稳压管计算切忌不验 $I_Z$ 直接答 $U_O=U_Z$！每次必须同时核对下限 $I_{Z\\min}$ 和上限 $I_{Z\\max}$。",
        },
        {
            "id": "aeo-ex2",
            "kind": "必考母题 · 第2章",
            "score": "12–15 分",
            "source": "基本放大电路经典大题",
            "linkId": "aeo-r17-3",
            "title": "分压式偏置共射放大电路：Q 点、微变等效与动态全指标",
            "teacherKeys": "直流通路算 $U_{BQ}, I_{EQ}, U_{CEQ}$ · 算 $r_{be}=r_{bb'}+(1+\\beta)\\frac{26\\text{mV}}{I_{EQ}}$ · 看 $R_e$ 是否被 $C_e$ 旁路 · 写 $A_u, R_i, R_o$",
            "subQ": "给定分压式偏置共射放大电路全部元件参数，依次求解静态工作点 $Q$、小信号电阻 $r_{be}$ 及动态指标 $A_u, R_i, R_o$。",
            "fullAns": "第一步：画直流通路（电容开路），由分压公式求 $U_{BQ}$、$I_{EQ}=(U_{BQ}-U_{BEQ})/R_e$ 及 $U_{CEQ}=V_{CC}-I_{CQ}(R_c+R_e)$。\n第二步：算 $r_{be}=r_{bb'}+(1+\\beta)\\frac{26\\text{mV}}{I_{EQ}}$（$I_{EQ}$ 用 mA 代入直接出 $\\Omega$）。\n第三步：画交流微变等效电路，确认 $R_e$ 是否被 $C_e$ 旁路，套用 $A_u=-\\frac{\\beta R_L'}{r_{be}}$（或分母加 $(1+\\beta)R_e$）、$R_i$、$R_o=R_c$。",
            "tips": "共射电压增益务必带负号！带负载时记得 $R_L'=R_c\\parallel R_L$，且 $R_o$ 不含外接负载 $R_L$。",
        },
        {
            "id": "aeo-ex3",
            "kind": "必考母题 · 第3章",
            "score": "12 分",
            "source": "光信第3章课件 · 差分放大与电流源",
            "linkId": "aeo-hw-13",
            "title": "恒流源差分放大电路静态、差模/共模增益与电流源偏置",
            "teacherKeys": "先算恒流源 $I_0$ 得 $I_{EQ1}=I_{EQ2}=I_0/2$ · 差模半边射极接地 · 共模半边尾电阻加倍 $2R_e$ · 单端输出分母有 2",
            "subQ": "已知恒流源偏置对称差分放大电路参数，求静态工作点、差模电压放大倍数 $A_{ud}$、共模抑制比及输入/输出电阻。",
            "fullAns": "第一步：由镜像/比例/稳压管恒流源求出总尾电流 $I_0$，利用对称性得 $I_{EQ1}=I_{EQ2}=I_0/2$，再求 $r_{be}$。\n第二步：画差模半边等效电路（公共射极视为交流地），双出 $A_{ud}=-\\frac{\\beta R_L'}{R_b+r_{be}}$，单出减半；$R_{id}=2(R_b+r_{be})$。\n第三步：双端输出 $A_{uc}=0, R_o=2R_c$；单端输出 $R_o=R_c$。",
            "tips": "看到有源负载差分题，记住镜像负载使单端输出差模电流翻倍，增益等于双端输出！",
        },
        {
            "id": "aeo-ex4",
            "kind": "必考母题 · 第4章",
            "score": "12–15 分",
            "source": "光信第4章第3节课件 P12 综合习题",
            "linkId": "aeo-s-26",
            "title": "多级负反馈组态判别、深度估算与十端子反馈设计",
            "teacherKeys": "瞬时极性判正负 · 压取输出端/流取射极电阻 · 串回相异端/并回同节点 · 深度估算先求 $1/F$ 再换量纲",
            "subQ": "在差分输入级 + PNP 输出级十端子电路中，按电压/电流、串联/并联四种目标正确连接级间与反馈电阻 $R_f$，并掌握深度负反馈闭环增益估算。",
            "fullAns": "第一步：根据目标性能锁定反馈组态（如稳压+高 $R_i$ → 电压串联；稳流+低 $R_i$ → 电流并联）。\n第二步：电压反馈从输出端 ⑧ 取样，电流反馈从射极电阻 ⑦ 取样；串联回接 $T_2$ 基极 ③（需 $\\oplus$），并联回接 $T_1$ 基极 ②（需 $\\ominus$）。\n第三步：选择差分对两个集电极 ④/⑤ 中能满足目标极性的一端连至 $T_3$ 基极 ⑥，完成接线并用瞬时极性复核。",
            "tips": "深度负反馈估算中，电流串联、电压并联、电流并联三种组态求 $A_{uf}$ 务必完成 $R_L / R_s$ 量纲换算！",
        },
        {
            "id": "aeo-ex5",
            "kind": "必考母题 · 第5章",
            "score": "12 分",
            "source": "光信第5章课件 · 运算电路与模拟乘法器",
            "linkId": "aeo-s-31",
            "title": "T 形网络反相比例、多级运算电路与模拟乘法器除法/开方",
            "teacherKeys": "先确认负反馈 · 虚短 $u_P=u_N$ + 虚断 $i_P=i_N=0$ · 节点 KCL 逐级列式 · 乘法器除法/开方必验极性",
            "subQ": "推导 T 形网络反相比例电路的电压增益，以及乘法器置于运放反馈通路构成的除法/开方运算关系式与输入极性约束。",
            "fullAns": "第一步：T 形网络先设中点电位 $u_M=-\\frac{R_2}{R_1}u_I$，再对中点列 KCL 求 $i_4$，得 $A_u=-\\frac{R_2+R_4+R_2R_4/R_3}{R_1}$。\n第二步：模拟乘法器除法在反相端列 KCL $\\frac{u_{I1}}{R_1}+\\frac{k u_O u_{I2}}{R_2}=0\\Rightarrow u_O=-\\frac{R_2}{kR_1}\\frac{u_{I1}}{u_{I2}}$。\n第三步：用瞬时极性法校核反馈为负（除法 $k>0\\Rightarrow u_{I2}>0$；开方必须 $u_I$ 与 $k$ 异号）。",
            "tips": "多级运放计算算完理论值后，别忘了对照运放最大输出幅值 $\\pm U_{OM}$ 检查是否限幅！",
        },
        {
            "id": "aeo-ex6",
            "kind": "必考母题 · 第6章",
            "score": "10–12 分",
            "source": "光信第6章第2节课件例 7.2.2",
            "linkId": "aeo-s-32",
            "title": "滞回比较器三要素波形分析与矩形波/精密整流电路",
            "teacherKeys": "非线性区无虚短有虚断 · 令 $u_P=u_N$ 求上下阈值 $U_{T+}, U_{T-}$ · 回差区间严格保原态 · RC 充放电套三要素公式",
            "subQ": "由滞回比较器电压传输特性读出 $U_{OH}/U_{OL}$ 与 $U_{T\\pm}$，画出给定波动输入信号下的输出波形，并说明抗干扰原理。",
            "fullAns": "第一步：标出输出高低电平（如 $\\pm 9\\text{V}$）与双阈值（如 $\\pm 3\\text{V}$），算回差 $\\Delta U_T=6\\text{V}$。\n第二步：沿时间轴跟踪 $u_I(t)$：仅当 $u_I$ 从下方穿过 $+3\\text{V}$ 时输出由 $+9\\text{V}$ 跳至 $-9\\text{V}$；此后只要不跌破 $-3\\text{V}$，即使上下抖动也严格保持 $-9\\text{V}$。\n第三步：在矩形波发生电路中套用 $T=2R_3C\\ln\\left(1+\\frac{2R_1}{R_2}\\right)$ 求振荡周期。",
            "tips": "画比较器/矩形波/三角波波形时，务必上下对齐时间轴并标清幅值、阈值与单位。",
        },
        {
            "id": "aeo-ex7",
            "kind": "必考母题 · 第7章",
            "score": "10–12 分",
            "source": "光信第7章课件 · 整流滤波与稳压电源设计",
            "linkId": "aeo-s-40",
            "title": "桥式整流电容滤波估算、稳压管限流电阻 $R$ 上下限与串联稳压",
            "teacherKeys": "桥式 $0.9U_2$ / 滤波 $1.2U_2$ / 空载 $\\sqrt{2}U_2$ · $R_{\\min}$ 配最高压最小载 · $R_{\\max}$ 配最低压最大载 · 串联稳压 $U_O=(1+R_1/R_2)U_Z$",
            "subQ": "给定稳压管 $U_Z, I_{Z\\min}, I_{Z\\max}, r_z$ 及输入电压波动范围、负载电流范围，求限流电阻 $R$ 的合理取值范围及输出电阻 $R_o$、稳压系数 $S_r$。",
            "fullAns": "第一步：最高输入 + 最小负载电流下保证 $I_Z\\le I_{Z\\max}$，求 $R_{\\min}=\\frac{U_{I\\max}-U_Z}{I_{Z\\max}+I_{L\\min}}$。\n第二步：最低输入 + 最大负载电流下保证 $I_Z\\ge I_{Z\\min}$，求 $R_{\\max}=\\frac{U_{I\\min}-U_Z}{I_{Z\\min}+I_{L\\max}}$。\n第三步：选定标称 $R\\in[R_{\\min}, R_{\\max}]$ 后，算 $R_o=r_z\\parallel R$ 与 $S_r\\approx\\frac{r_z}{R}\\cdot\\frac{U_I}{U_O}$。",
            "tips": "牢记口诀：最高压配 $I_{Z\\max}$ 定下限 $R_{\\min}$，最低压配 $I_{Z\\min}$ 定上限 $R_{\\max}$，切勿把分子分母配反！",
        },
    ]


def main():
    chapters = build_chapters()
    slide_qs = build_slide_questions()
    synced_qs = build_synced_classic_questions()
    questions = slide_qs + synced_qs

    # Sanitize all math strings across questions
    for q in questions:
        q["q"] = sanitize_math(q.get("q", ""))
        q["ans"] = sanitize_math(q.get("ans", ""))
        q["key"] = sanitize_math(q.get("key", ""))
        if q.get("o"):
            q["o"] = [sanitize_math(opt) for opt in q["o"]]

    # Number sequentially per chapter for clean sorting
    ch_seq = Counter()
    for q in questions:
        ch_seq[q["ch"]] += 1
        q["n"] = ch_seq[q["ch"]]

    cards = build_flashcards()
    examples = build_examples()

    types_order = ["单选题", "填空题", "判断题", "电路分析题"]
    t_counts = Counter(q["t"] for q in questions)
    paper_counts = Counter(q["paper"] for q in questions)

    exam_templates = [
        {
            "id": "aeo-std-100",
            "badge": "1:1 仿真标准卷",
            "title": "光信模电期末 100 分闭卷标准模考（1–7章全覆盖）",
            "desc": "贴合光信大二上期末结构：8 单选（16 分）+ 6 填空（12 分）+ 6 电路分析大题（72 分），限时 120 分钟随机组卷。",
            "cardMin": 120,
            "rules": [
                {"type": "单选题", "count": 8, "weight": 2},
                {"type": "填空题", "count": 6, "weight": 2},
                {"type": "电路分析题", "count": 6, "weight": 12},
            ],
        },
        {
            "id": "aeo-slide-focus",
            "badge": "课件核心专卷",
            "title": "光信 19 份课件原例与随堂习题冲刺卷",
            "desc": "精选光信 19 份 PPT 原例、电路图习题与光信特色考点（10 客观 + 6 电路大题，100 分钟），考前必刷。",
            "cardMin": 100,
            "rules": [
                {"paper": "SLIDE-EX", "type": "单选题", "count": 6, "weight": 3},
                {"paper": "SLIDE-EX", "type": "填空题", "count": 4, "weight": 3},
                {"paper": "SLIDE-EX", "type": "电路分析题", "count": 6, "weight": 12},
            ],
        },
        {
            "id": "aeo-ch1-3",
            "badge": "前半册强化",
            "title": "第 1–3 章器件、放大、差分与电流源专测（75 分钟）",
            "desc": "专攻半导体器件与光电三极管、基本放大与 FET、差分放大、互补输出级与五大电流源（6 客观 + 4 大题）。",
            "cardMin": 75,
            "rules": [
                {"chapters": [0, 1, 2], "type": "单选题", "count": 4, "weight": 3},
                {"chapters": [0, 1, 2], "type": "填空题", "count": 2, "weight": 4},
                {"chapters": [0, 1, 2], "type": "电路分析题", "count": 4, "weight": 20},
            ],
        },
        {
            "id": "aeo-ch4-7",
            "badge": "后半册压轴",
            "title": "第 4–7 章反馈、运算、波形与直流电源压轴卷（90 分钟）",
            "desc": "专攻负反馈判别与深度估算、T形/乘法器运算、RC/LC 振荡与比较器、桥式整流滤波与稳压电源（6 客观 + 5 大题）。",
            "cardMin": 90,
            "rules": [
                {"chapters": [3, 4, 5, 6], "type": "单选题", "count": 4, "weight": 3},
                {"chapters": [3, 4, 5, 6], "type": "填空题", "count": 2, "weight": 4},
                {"chapters": [3, 4, 5, 6], "type": "电路分析题", "count": 5, "weight": 16},
            ],
        },
    ]

    img_count = len({img for q in questions for img in (q.get("img") or [])})

    output = {
        "id": "analog-electronics-opto",
        "version": 1,
        "meta": {
            "title": "模拟电子技术（光信）",
            "subtitle": f"光电信息 1–7 章全 19 份课件精讲 + {len(questions)} 题（{img_count} 张高清电路图）与 {len(cards)} 张公式口诀卡",
            "heroTitle": "模拟电子技术（光信）· 7章精讲与电路自习室",
            "examNotice": (
                f"<b>光电信息科学与工程专属《模拟电子技术》已上线（共 {len(questions)} 题 · {img_count} 张高清电路图 · {len(cards)} 张闪卡）：</b>"
                "严格按光信 <b>第 1–7 章（19 份课件）</b> 大纲编排，内置全 7 章结构化精讲与挖空背诵工作台，完整收录课件原例与随堂习题（含稳压管四工况、十端子负反馈设计、例 7.2.2 滞回比较器、光电三极管、五大电流源、对数/指数与模拟乘法器、精密整流/V-F 转换、电容滤波与稳压电源设计），并精准剔除光信不考的独立频率响应/滤波器章节。"
            ),
            "examStrategyHtml": (
                "<b>光信模电 1–7 章期末高分主线：</b><br>"
                "1. <b>第 1–2 章 器件与基本放大（25–30 分）</b>：二极管折线/微变模型、稳压管四工况检验、光电三极管与 MOSFET；共射 Q 点与微变等效（$r_{be}, A_u, R_i, R_o$）、分压稳 Q + 旁路 $C_e$、共集/共基与 FET 共源偏置。<br>"
                "2. <b>第 3 章 集成运放、差分与电流源（15–20 分）</b>：光电耦合抗干扰、长尾差分四大接法（单出分母 2）、OTL/OCL 互补输出级消交越失真、镜像/比例/微电流/威尔逊电流源与有源负载差分。<br>"
                "3. <b>第 4 章 放大电路中的反馈（必考 15 分）</b>：瞬时极性判正负、输出短接判压/流、输入接法判串/并，牢记“串增并减 $R_i$，压降流升 $R_o$”、深度负反馈估算、十端子连线及 $f_0/f_c$ 稳定性判据。<br>"
                "4. <b>第 5 章 信号的运算和处理（必考 12–15 分）</b>：虚短虚断列 KCL，掌握反相/T 形网络/同相/差分/积分与实用微分，以及对数/指数运算和模拟乘法器除法/开方极性约束。<br>"
                "5. <b>第 6–7 章 波形转换与直流电源（20–25 分）</b>：文氏桥 $f_0=\\frac{1}{2\\pi RC}, A_u>3$、LC 三点式“射同余异”、滞回/窗口比较器与矩形/三角波、精密整流与 V-F 转换；单相桥式 $0.9U_2$ / 电容滤波 $1.2U_2$、稳压管限流电阻 $R_{\\min}\\sim R_{\\max}$ 与 W7800/串联稳压。"
            ),
            "examSummaryLine": f"共收录 {len(questions)} 题、{img_count} 张高清电路图与 24 节精讲 · 支持 4 套仿真模考与改数变式重算",
            "types": types_order,
            "typeMeta": {
                "单选题": {
                    "exam": f"共 {t_counts['单选题']} 题 · 器件机理、组态对比、电流源、负反馈与电源概念",
                    "desc": "覆盖齐纳/雪崩击穿、光电三极管、BJT/FET 偏置、五大电流源、反馈稳定性、乘法器极性与整流滤波",
                },
                "填空题": {
                    "exam": f"共 {t_counts['填空题']} 题 · 高频公式与核心参数速算（支持别名自动判分）",
                    "desc": "覆盖结电容、派生电路、差分阻抗、负反馈组态、波形变换对应表及串联稳压条件",
                },
                "判断题": {
                    "exam": f"共 {t_counts['判断题']} 题 · 光信 1–7 章高频易错排雷",
                    "desc": "精准排雷 h 参数适用范围、有源负载差分、运放非线性区虚短失效、正弦起振与电容滤波导通角",
                },
                "电路分析题": {
                    "exam": f"共 {t_counts['电路分析题']} 题 · 期末绝对核心大题（含 {img_count} 张高清可缩放电路图与分步解析）",
                    "desc": "覆盖课件全部原例与习题、基本/差分放大、深度负反馈与十端子设计、T形/乘法器运算、振荡/比较器与稳压电源设计",
                },
            },
            "examOverview": [
                {"type": "单选题", "countText": f"{t_counts['单选题']} 题", "exam": "概念与组态判别"},
                {"type": "填空题", "countText": f"{t_counts['填空题']} 题", "exam": "公式与参数速算"},
                {"type": "判断题", "countText": f"{t_counts['判断题']} 题", "exam": "高频概念排雷"},
                {"type": "电路分析题", "countText": f"{t_counts['电路分析题']} 题", "exam": "电路分析与计算大题"},
            ],
            "sourceFilters": [
                {"id": "all", "label": f"全部来源 ({len(questions)}题)"},
                {"id": "paper:SLIDE-EX", "label": f"光信课件原例与习题 ({paper_counts['SLIDE-EX']}题)"},
                {"id": "paper:CLASSIC-HW", "label": f"教材经典题精选 ({paper_counts['CLASSIC-HW']}题)"},
                {"id": "paper:PAST-SYNC", "label": f"历年真题精选 ({paper_counts['PAST-SYNC']}题)"},
                {"id": "example", "label": "仅高频母题"},
                {"id": "wrong", "label": "仅待巩固错题"},
            ],
            "examTemplates": exam_templates,
            "cardCategories": [
                "第1章 · 半导体器件",
                "第2章 · 基本放大电路",
                "第3章 · 集成运放与差分",
                "第4章 · 反馈放大电路",
                "第5章 · 信号运算与处理",
                "第6章 · 波形发生与转换",
                "第7章 · 直流电源",
            ],
            "tabLabels": {
                "types": "电路与题库",
                "examples": "高频母题",
                "subjective": "电路大题拆解",
                "cards": "公式口诀卡",
                "chapters": "1–7章精讲",
            },
        },
        "chapters": chapters,
        "questions": questions,
        "examples": examples,
        "cards": cards,
        "wiki": {
            "teacher": "",
            "major": "大二上 · 光电信息科学与工程",
            "studyDuration": "",
            "difficulty": "",
            "examFormat": "闭卷笔试 120 分钟、满分 100 分（覆盖第 1–7 章：器件、基本放大、集成运放/差分/电流源、负反馈、信号运算与乘法器、波形发生/比较器/信号转换与直流电源）。",
            "scopeSummary": f"严格基于光电信息科学与工程《模拟电子技术》19 份课件（第 1–7 章）整理：内置 7 章 24 节结构化精讲、{len(questions)} 道精选习题（含 {paper_counts['SLIDE-EX']} 道光信课件原例与特色考点题 + 适配教材/真题）、{img_count} 张高清纯电路图与 {len(cards)} 张公式速记卡。",
            "tips": [],
            "contributors": [],
            "updatedAt": "2026-12-27",
        },
    }

    OUT_PATH.write_text(json.dumps(output, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {OUT_PATH}")
    print(f"Questions: {len(questions)}, Chapters: {len(chapters)}, Cards: {len(cards)}, Examples: {len(examples)}, Unique Images: {img_count}")
    print("By type:", dict(t_counts))
    print("By paper:", dict(paper_counts))
    print("By ch:", dict(Counter(q["chCode"] for q in questions)))


if __name__ == "__main__":
    main()
