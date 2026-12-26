#!/usr/bin/env python3
"""
Build `public/data/subjects/analog-electronics.json` from verified extracted
exam & blue-circle homework JSONs (with 58 cropped clean circuit schematics in
`public/images/analog-electronics/`).
"""

from __future__ import annotations

import json
import re
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_PATH = ROOT / "public" / "data" / "subjects" / "analog-electronics.json"
DEFAULT_SRC_DIR = Path(
    r"C:\Users\翁志豪\.gemini\antigravity\brain\1e1f1197-b33b-49a6-9d1c-be3e03012db9\scratch\ae_extracted"
)

CHAPTER_CODES = [
    "第1章",
    "第2章",
    "第3章",
    "第4章",
    "第5章",
    "第6章",
    "第7章",
    "第8章",
]

SOURCE_FILES = [
    ("2022_review_and_17.json", "r17"),
    ("homework_blue.json", "hw"),
    ("paper_2007.json", "p07"),
    ("papers_02_03.json", "p0203"),
]

HIGHLIGHT_TAGS = {
    ("2022-REVIEW", "r22-1"): "必考母题 · 二极管限幅与导通判断",
    ("2022-REVIEW", "r22-3"): "必考母题 · 分压偏置共射全指标",
    ("2022-REVIEW", "r22-5"): "高频母题 · 差分放大差模与共模",
    ("2022-REVIEW", "r22-6"): "必考母题 · 负反馈判别与深度估算",
    ("2022-REVIEW", "r22-2"): "必考母题 · 多级运放虚短虚断计算",
    ("2022-REVIEW", "r22-7"): "高频应用 · LM317 三端稳压恒流源",
    ("HW-BLUE", "hw-13"): "必考母题 · 恒流源差分半边等效法",
    ("HW-BLUE", "hw-17"): "必考母题 · 波特图反推传递函数",
    ("HW-BLUE", "hw-30"): "高频母题 · 矩形波发生器与占空比",
    ("HW-BLUE", "hw-34"): "必考母题 · 甲乙类 OCL 功放与选管",
    ("2007-EXAM", "ae-p07-b6"): "必考母题 · 正弦波振荡相位平衡",
    ("2017", "p17-6"): "经典真题 · 两级运放级联计算",
}


def sanitize_math_unicode(text: str) -> str:
    """Replace stray Chinese enumeration commas inside $...$ / $$...$$ with ASCII commas."""
    if not text:
        return text

    def fix_segment(m: re.Match[str]) -> str:
        seg = m.group(0)
        return seg.replace("、", ",\\;")

    text = re.sub(r"\$\$[\s\S]+?\$\$", fix_segment, text)
    text = re.sub(r"(?<!\$)\$(?!\$)([^$\n]+?)(?<!\$)\$(?!\$)", fix_segment, text)
    return text.replace("\u2212", "-")


def build_chapters():
    return [
        {
            "ch": 0,
            "code": "第1章",
            "title": "常用半导体器件",
            "summary": "PN 结单向导电性、二极管伏安特性与限幅/钳位分析、稳压管反向击穿稳压、双极型三极管（BJT）及场效应管（MOSFET/JFET）的工作区判定。",
            "focus": [
                "硅二极管导通压降约 $0.7\\text{V}$（锗管 $0.2\\text{V}$）；多二极管判断导通遵循“先断开求两端电位差，正向压降最大者优先导通”",
                "稳压管工作在反向击穿区，必须串联限流电阻并校验 $I_{Z\\min} < I_Z < I_{Z\\max}$",
                "BJT 放大区条件：发射结正偏、集电结反偏（NPN：$U_C>U_B>U_E$；PNP：$U_E>U_B>U_C$）",
                "MOSFET 恒流区（放大区）条件：增强型 NMOS 满足 $u_{GS}>U_{GS(th)}$ 且 $u_{DS}\\ge u_{GS}-U_{GS(th)}$",
            ],
            "difficult": [
                "含交流正弦波与直流电源叠加时的二极管限幅输出波形绘制",
                "根据三极管三个电极对地电位反推管型（NPN/PNP）、材料（硅/锗）与电极（B/C/E）",
                "准确绘制 P 沟道 / N 沟道增强型与耗尽型 MOSFET 的图形符号及转移特性曲线",
            ],
            "logic": "PN结物理特性 → 二极管限幅与稳压管 → BJT（电流控制） → FET（电压控制）",
        },
        {
            "ch": 1,
            "code": "第2章",
            "title": "基本放大电路",
            "summary": "共射、共集、共基（及共源/共漏）放大电路的直流通路静态工作点计算、微变等效电路动态指标（$A_u, R_i, R_o$）求解及波形失真消除。",
            "focus": [
                "直流通路（电容开路、电感短路）求静态工作点 $Q(I_{BQ}, I_{CQ}, U_{CEQ})$；交流通路（电容、理想直流电源短路）画微变等效电路",
                "小信号输入电阻 $r_{be}\\approx r_{bb'}+(1+\\beta)\\frac{26\\text{mV}}{I_{EQ}}$（常温 $U_T=26\\text{mV}$）",
                "分压式射极偏置电路稳定 $Q$ 点的条件（$I_1\\gg I_{BQ}, U_{BQ}\\gg U_{BEQ}$），以及射极电阻 $R_e$ 旁路与否对 $R_i, A_u$ 的巨大影响",
                "三种组态对比：共射高增益反相、共集（射随器）高 $R_i$ 低 $R_o$ $A_u\\approx 1$、共基高频宽带",
            ],
            "difficult": [
                "NPN 共射失真判断口诀“截顶饱底”：顶部削平为截止失真（$Q$ 过低，应增大 $I_{BQ}$）；底部削平为饱和失真（$Q$ 过高，应减小 $I_{BQ}$）",
                "带未旁路射极电阻 $R_e$ 时 $R_i = R_{b1}\\parallel R_{b2}\\parallel [r_{be}+(1+\\beta)R_e]$，输出电阻 $R_o$ 在共集电路中需把输入侧电阻折算除以 $(1+\\beta)$",
                "复合管（达林顿管）等效管型判定：由第一只管子决定，且两管连接必须满足电流通路自洽",
            ],
            "logic": "直流通路定 Q 点 → 微变等效求 Au / Ri / Ro → 失真调节与三组态/复合管应用",
        },
        {
            "ch": 2,
            "code": "第3章",
            "title": "集成运算放大电路与差分放大",
            "summary": "多级放大电路的级间耦合（直接/阻容/变压器耦合）、差分放大电路抑制零点漂移机理、恒流源偏置以及集成运放的典型内部结构与理想参数。",
            "focus": [
                "差分放大电路四大接法（双入双出、双入单出、单入双出、单入单出）的半边等效电路法",
                "差模增益 $A_{ud}$、共模增益 $A_{uc}$ 与共模抑制比 $K_{CMR}=\\left|\\frac{A_{ud}}{A_{uc}}\\right|$（及分贝值 $20\\lg K_{CMR}$）",
                "双端输出时理想对称电路 $A_{uc}=0, K_{CMR}\\to\\infty$；单端输出时 $A_{ud}$ 减半且依赖长尾电阻 $R_e$ 或恒流源抑制共模信号",
                "多级放大电路总增益 $A_u=\\prod A_{ui}$，后级输入电阻是前级的负载电阻",
            ],
            "difficult": [
                "单端输入信号分解为差模与共模分量：$u_{id}=u_{i1}-u_{i2}$，$u_{ic}=\\frac{u_{i1}+u_{i2}}{2}$",
                "恒流源差分电路求静态工作点时先算恒流源电流 $I_0$，再由对称性得 $I_{EQ1}=I_{EQ2}=I_0/2$",
                "画差模半边等效电路时公共射极视为交流地，画共模半边等效电路时公共射极电阻加倍为 $2R_e$",
            ],
            "logic": "直接耦合零漂问题 → 差分放大与恒流源 → 多级耦合匹配 → 理想运放模型",
        },
        {
            "ch": 3,
            "code": "第4章",
            "title": "放大电路的频率响应",
            "summary": "耦合/旁路电容引起的低频衰减、晶体管极间电容与密勒效应引起的高频衰减、对数幅频/相频波特图绘制及传递函数反推。",
            "focus": [
                "下限截止频率 $f_L$ 由耦合电容/旁路电容决定；上限截止频率 $f_H$ 由极间结电容与分布电容决定；通频带 $f_{bw}=f_H-f_L\\approx f_H$",
                "单极点高/低频波特图渐近线斜率 $\\pm 20\\text{dB/dec}$，截止频率处增益下降 $3\\text{dB}$（$0.707$ 倍）、附加相移 $\\pm 45^\\circ$",
                "由折线波特图反推传递函数 $\\dot{A}_u(f)=\\frac{A_{um}}{\\left(1-\\mathrm{j}\\frac{f_L}{f}\\right)\\left(1+\\mathrm{j}\\frac{f}{f_H}\\right)}$（注意每增加一个极点斜率再降 $20\\text{dB/dec}$）",
                "增益带宽积 $f_T\\approx |A_{um}|f_H$ 为常数，多级放大级联会使通频带变窄",
            ],
            "difficult": [
                "区分电路本身的反相相移 $-180^\\circ$ 与极点带来的附加相移（低频超前 $+45^\\circ/+90^\\circ$，高频滞后 $-45^\\circ/-90^\\circ$）",
                "密勒等效电容 $C_M=(1+|A_u|)C_{b'c}$ 对高频上限 $f_H$ 的剧烈拉低",
            ],
            "logic": "单时间常数 RC 频响 → 波特图折线规则 → 多级波特图反推传函 → 增益带宽积",
        },
        {
            "ch": 4,
            "code": "第5章",
            "title": "反馈放大电路",
            "summary": "交流/直流反馈区分、瞬时极性法判正负反馈、四种交流负反馈组态（电压/电流、串联/并联）判别、对电路性能的影响及深度负反馈闭环增益估算。",
            "focus": [
                "瞬时极性法判极性：净输入被削弱为负反馈，增强为正反馈（共射/运放反相端反相，共集/共基/同相端同相）",
                "输出端短接法判电压/电流反馈（令 $u_o=0$，反馈消失为电压反馈，否则为电流反馈）；输入端看串联（接不同端）或并联（接同一节点）",
                "性能改善八字口诀：<b>串增并减 $R_i$，压降流升 $R_o$</b>；负反馈还能稳定增益、展宽频带、减小非线性失真",
                "深度负反馈（$|1+AF|\\gg 1$）估算：$A_{xf}\\approx\\frac{1}{F}$，先判清楚对应源增益量纲（$A_{uf}, A_{if}, A_{gf}, A_{rf}$）再求电压增益",
            ],
            "difficult": [
                "多级分立元件或运放+晶体管混合电路中准确找出反馈支路并判定四种组态",
                "并联负反馈中由 $i_i\\approx i_f$ 列电流方程求闭环电压放大倍数 $A_{usf}$",
                "负反馈过深时若在附加相移 $-180^\\circ$ 处满足 $|AF|\\ge 1$ 将产生高频自激振荡，需做相位补偿",
            ],
            "logic": "判极性 → 判四种组态 → 记性能影响 → 深度负反馈快速估算与消振",
        },
        {
            "ch": 5,
            "code": "第6章",
            "title": "信号的运算与处理电路",
            "summary": "基于理想运放“虚短、虚断”法则分析比例、加减、微分、积分及多级级联运算电路，以及低通、高通、带通、带阻有源滤波器的识别与特征频率计算。",
            "focus": [
                "线性应用两大基石：虚短（$u_+=u_-$）与虚断（$i_+=i_-=0$）；反相端经电阻接输入、同相端接地时反相端为“虚地”",
                "反相比例 $u_o=-\\frac{R_f}{R_1}u_i$；同相比例 $u_o=\\left(1+\\frac{R_f}{R_1}\\right)u_i$；电压跟随器 $u_o=u_i$",
                "减法器与多输入加减运算电路：灵活运用节点电流法（KCL）或叠加定理，注意平衡电阻 $R'=R_1\\parallel R_f$",
                "反相积分 $u_o(t)=-\\frac{1}{RC}\\int u_i(t)\\,\\mathrm{d}t+u_o(0)$（方波输入积分输出三角波）；有源滤波器用 $f\\to 0$ 和 $f\\to\\infty$ 电容开/短路法秒判类型",
            ],
            "difficult": [
                "多级运放级联运算电路逐级求输出，切勿把后级接在运放输出端误当作影响前级虚短",
                "T 型反馈网络反相放大电路先求中间节点电位再列 KCL",
            ],
            "logic": "确认负反馈 → 虚短虚断列 KCL → 基础/多级运算电路 → 电容极限法判滤波器",
        },
        {
            "ch": 6,
            "code": "第7章",
            "title": "波形的产生与变换电路",
            "summary": "正弦波自激振荡条件、RC 文氏桥与 LC 三点式/变压器反馈振荡电路分析、单限/滞回/窗口电压比较器及非正弦矩形波/三角波发生器。",
            "focus": [
                "正弦波振荡平衡条件：$|\\dot{A}\\dot{F}|=1$ 且 $\\varphi_A+\\varphi_F=2n\\pi$；起振条件 $|\\dot{A}\\dot{F}|>1$",
                "RC 桥式（文氏桥）振荡器：$f_0=\\frac{1}{2\\pi RC}$，同相放大倍需满足 $1+\\frac{R_f}{R_1}>3$ 才能起振，常用负温度系数热敏电阻稳幅",
                "LC 三点式振荡判断口诀“射同余异”：与发射极（或源极）相连的两电抗同性质（同感或同容），集-基之间电抗异性质",
                "电压比较器中运放工作于非线性区（开环或正反馈），无虚短、仍有虚断，输出仅取 $\\pm U_{OM}$；滞回比较器有两个门限电压 $U_{T+}, U_{T-}$",
            ],
            "difficult": [
                "多图辨析：同时检查直流偏置是否正常、交流通路是否短路以及瞬时极性法是否构成正反馈",
                "利用滞回比较器 + RC 充放电三要素公式计算矩形波振荡周期 $T=2RC\\ln\\left(1+\\frac{2R_1}{R_2}\\right)$ 与占空比",
            ],
            "logic": "正反馈起振 → RC/LC 正弦振荡判别 → 电压比较器传输特性 → 矩形波/三角波产生",
        },
        {
            "ch": 7,
            "code": "第8章",
            "title": "功率放大电路与直流稳压电源",
            "summary": "甲类/乙类/甲乙类功放特点与交越失真消除、OCL/OTL 互补对称功放的最大输出功率/管耗/效率与选管参数计算，以及整流滤波与 78xx/LM317 线性稳压电路。",
            "focus": [
                "乙类互补功放因发射结死区电压产生交越失真，需加入二极管/电阻微弱正偏置改为甲乙类消除",
                "OCL 理想极限：$P_{om}=\\frac{V_{CC}^2}{2R_L}$，$\\eta_{\\max}=\\frac{\\pi}{4}\\approx 78.5\\%$，单管最大管耗 $P_{T1\\max}\\approx 0.2\\,P_{om}$；计入饱和压降时分子换为 $(V_{CC}-U_{CES})^2$",
                "OCL 选管三指标：$U_{(BR)CEO}>2V_{CC}$，$I_{CM}>\\frac{V_{CC}}{R_L}$，$P_{CM}>0.2\\,P_{om}$；OTL 单电源供电需大容量输出电容，公式中 $V_{CC}$ 换为 $\\frac{V_{CC}}{2}$",
                "三端稳压器（78xx / LM317）扩压与恒流源分析：牢记固定参考电压 $U_{REF}$ 与运放串联稳压输出式 $U_o=\\left(1+\\frac{R_1}{R_2}\\right)U_Z$",
            ],
            "difficult": [
                "区分最大输出功率状态（$U_{om}=V_{CC}$）与最大管耗状态（$U_{om}=\\frac{2}{\\pi}V_{CC}\\approx 0.64V_{CC}$）不在同一工作点",
                "桥式整流电容滤波输出电压估算（空载 $\\sqrt{2}U_2$，有载约 $1.2U_2$）及串联稳压调整管压降/功耗校验",
            ],
            "logic": "功放效率与交越失真 → OCL/OTL 功率与选管三算 → 整流滤波 → 串联与三端集成稳压",
        },
    ]


def build_flashcards():
    raw = [
        # 1. 半导体器件与模型 (9)
        (
            "半导体器件与模型",
            "N 型与 P 型半导体的多子、少子及温度影响",
            "N 型（掺五价磷等施主杂质）：多子为自由电子，少子为空穴；\nP 型（掺三价硼等受主杂质）：多子为空穴，少子为自由电子。",
            "多子浓度主要取决于掺杂浓度；少子浓度由本征激发决定，对温度极其敏感！",
        ),
        (
            "半导体器件与模型",
            "硅二极管导通压降与多二极管导通判定口诀",
            "硅管正向导通压降 $U_{on}\\approx 0.7\\text{V}$（锗管 $0.2\\text{V}$）。\n判定步骤：先将所有二极管开路，求各管两端开路正向电压，正向电压最大且大于 $U_{on}$ 的优先导通，再校验其余管是否被钳位反偏。",
            "串联稳压管或限幅电路一定先看哪只管优先导通把输出节点电位钳死！",
        ),
        (
            "半导体器件与模型",
            "稳压二极管的工作区与限流电阻计算原则",
            "工作在反向击穿区，需反向偏置并串联限流电阻 $R$。\n正常工作条件：$I_{Z\\min} < I_Z < I_{Z\\max}$（总电流 $I_R=I_Z+I_L$）。",
            "若稳压管正向偏置，则表现同普通二极管（压降约 $0.7\\text{V}$）；反向电流超过 $I_{Z\\max}$ 会烧毁。",
        ),
        (
            "半导体器件与模型",
            "BJT 放大、饱和、截止三种工作区的判定条件",
            "放大区：发射结正偏、集电结反偏（NPN：$U_C>U_B>U_E$；PNP：$U_E>U_B>U_C$）；\n饱和区：发射结正偏、集电结正偏（$U_{CE}\\approx U_{CES}\\approx 0.3\\text{V}$）；\n截止区：发射结反偏（或零偏）、集电结反偏（$I_B=I_C=0$）。",
            "三极管测出三个电位判极性：找相差 $0.7\\text{V}$（硅）或 $0.2\\text{V}$（锗）的一对即为 B、E，另一极为 C。",
        ),
        (
            "半导体器件与模型",
            "BJT 电流分配关系与 $\\alpha, \\beta$ 换算",
            "$I_E = I_B + I_C = (1+\\beta)I_B$，$I_C = \\beta I_B$\n$\\alpha = \\frac{\\beta}{1+\\beta}$， $\\beta = \\frac{\\alpha}{1-\\alpha}$",
            "共射放大看 $\\beta$，共基电流系数为 $\\alpha\\approx 1$。",
        ),
        (
            "半导体器件与模型",
            "场效应管（FET）与 BJT 的核心差异及夹断/恒流区条件",
            "FET 是电压控制电流器件、单极型（多子导电）、输入电阻极高（MOS 管可达 $10^{9}\\Omega$ 以上）、热稳定性好。\n增强型 NMOS 恒流区：$u_{GS}>U_{GS(th)}$ 且 $u_{DS}\\ge u_{GS}-U_{GS(th)}$。",
            "栅极电流 $i_G\\approx 0$；跨导 $g_m=\\frac{\\Delta i_D}{\\Delta u_{GS}}$ 对应 BJT 的 $\\beta/r_{be}$。",
        ),
        (
            "半导体器件与模型",
            "BJT 小信号微变等效模型核心参数 $r_{be}$",
            "$$r_{be} \\approx r_{bb'} + (1+\\beta)\\frac{U_T}{I_{EQ}}$$\n常温下热电压 $U_T\\approx 26\\text{mV}$，$r_{bb'}$ 常取 $200\\Omega$ 或 $300\\Omega$。",
            "注意单位：$U_T$ 用 $\\text{mV}$、$I_{EQ}$ 用 $\\text{mA}$，商直接得 $\\Omega$！",
        ),
        (
            "半导体器件与模型",
            "二极管小信号动态电阻 $r_d$ 计算公式",
            "在静态工作点 $I_D$ 处：$r_d \\approx \\frac{U_T}{I_D} = \\frac{26\\text{mV}}{I_D}$",
            "静态电流越大，二极管动态电阻越小，对交流信号分压越小。",
        ),
        (
            "半导体器件与模型",
            "温度升高对 BJT 静态工作点 $Q$ 的影响（温漂方向）",
            "温度升高 $\\Rightarrow U_{BE}$ 减小（约 $-2\\text{mV}/^\\circ\\text{C}$）、$\\beta$ 增大、$I_{CBO}$ 增大 $\\Rightarrow I_{CQ}$ 增大 $\\Rightarrow Q$ 点上移易饱和。",
            "稳定 $Q$ 点核心手段：引入直流负反馈（如分压式射极偏置电阻 $R_e$）。",
        ),
        # 2. 基本放大与差分电路 (9)
        (
            "基本放大与差分电路",
            "共射、共集、共基三种组态性能速查表",
            "共射（CE）：$|A_u|$ 大、反相、$R_i$ 中、$R_o$ 中（主放大级）；\n共集（CC / 射随器）：$A_u\\approx 1$、同相、$R_i$ 很大、$R_o$ 很小（输入缓冲/输出带载）；\n共基（CB）：$A_u$ 大、同相、$A_i\\approx 1$、$R_i$ 很小、高频特性最好。",
            "FET 对应关系：共射↔共源，共集↔共漏（源极跟随器），共基↔共栅。",
        ),
        (
            "基本放大与差分电路",
            "NPN 共射电路的饱和失真与截止失真判别与调节",
            "截止失真：$Q$ 点过低，输出 $u_o$ 顶部（正半周）削平 → 应增大 $I_{BQ}$（减小 $R_b$）；\n饱和失真：$Q$ 点过高，输出 $u_o$ 底部（负半周）削平 → 应减小 $I_{BQ}$（增大 $R_b$）。",
            "口诀：NPN 共射“截顶饱底”（PNP 共射正相反！）。",
        ),
        (
            "基本放大与差分电路",
            "固定偏置 / 旁路分压共射放大电路动态三公式",
            "$A_u = -\\frac{\\beta R_L'}{r_{be}}$（其中 $R_L' = R_c\\parallel R_L$）\n$R_i = R_b \\parallel r_{be}$（分压式为 $R_{b1}\\parallel R_{b2}\\parallel r_{be}$）\n$R_o = R_c$",
            "千万别忘共射 $A_u$ 前面的负号！",
        ),
        (
            "基本放大与差分电路",
            "含未旁路射极电阻 $R_e$ 的共射放大电路动态三公式",
            "$A_u = -\\frac{\\beta R_L'}{r_{be}+(1+\\beta)R_e} \\approx -\\frac{R_L'}{R_e}$\n$R_i = R_{b1}\\parallel R_{b2}\\parallel [r_{be}+(1+\\beta)R_e]$\n$R_o = R_c$",
            "引入未旁路 $R_e$ 属于电流串联负反馈：增益下降但稳定，输入电阻大幅提高。",
        ),
        (
            "基本放大与差分电路",
            "共集放大电路（射极输出器）动态三公式",
            "$A_u = \\frac{(1+\\beta)R_L'}{r_{be}+(1+\\beta)R_L'} \\approx 1$（$R_L'=R_e\\parallel R_L$）\n$R_i = R_b \\parallel [r_{be}+(1+\\beta)R_L']$\n$R_o = R_e \\parallel \\frac{r_{be}+R_b\\parallel R_s}{1+\\beta}$",
            "算共集 $R_o$ 时，基极回路电阻 $R_b\\parallel R_s$ 折算到射极必须除以 $(1+\\beta)$！",
        ),
        (
            "基本放大与差分电路",
            "复合管（达林顿管）等效类型与等效 $\\beta$",
            "等效管型由<b>第一只管子 $T_1$</b>决定；等效电流放大系数 $\\beta\\approx \\beta_1\\beta_2$。\n连接前提：外加偏置下 $T_1$ 的射极或集电极电流必须能正确驱动 $T_2$ 的基极电流。",
            "记住：$T_1$ 是 NPN 复合管就是 NPN，$T_1$ 是 PNP 复合管就是 PNP。",
        ),
        (
            "基本放大与差分电路",
            "差分放大电路差模与共模输入信号分解公式",
            "差模输入：$u_{id} = u_{i1} - u_{i2}$\n共模输入：$u_{ic} = \\frac{u_{i1} + u_{i2}}{2}$\n共模抑制比：$K_{CMR}=\\left|\\frac{A_{ud}}{A_{uc}}\\right|$，分贝值 $K_{CMR}(\\text{dB})=20\\lg\\left|\\frac{A_{ud}}{A_{uc}}\\right|$",
            "任意一对输入都满足 $u_{i1}=u_{ic}+\\frac{1}{2}u_{id}$，$u_{i2}=u_{ic}-\\frac{1}{2}u_{id}$。",
        ),
        (
            "基本放大与差分电路",
            "差分放大电路四种接法的差模增益与共模增益",
            "双端输出：$A_{ud}=-\\frac{\\beta R_L'}{r_{be}+(1+\\beta)R_{e1}}$，$A_{uc}=0$（$K_{CMR}\\to\\infty$）；\n单端输出：$A_{ud}$ 为双端输出的<b>一半</b>（带符号取决于取哪端输出），$A_{uc}=-\\frac{\\beta R_c}{r_{be}+(1+\\beta)(R_{e1}+2R_e)}$。",
            "半边等效口诀：差模看单边射极交流地，共模公共尾电阻乘 2（$2R_e$）！",
        ),
        (
            "基本放大与差分电路",
            "多级放大电路的总增益与各级耦合特点",
            "总增益：$A_u = A_{u1}\\cdot A_{u2}\\cdots A_{un}$（后级 $R_{i,k+1}$ 作为前级负载）。\n阻容耦合：各级 $Q$ 点独立、不能放大直流；直接耦合：可放大直流、易集成、存在零点漂移。",
            "集成运放内部四级典型结构：输入级（差分）→ 中间级（共射高增益）→ 输出级（互补功放）→ 偏置电路（电流源）。",
        ),
        # 3. 频率响应与负反馈 (9)
        (
            "频率响应与负反馈",
            "放大电路上限/下限截止频率与通频带",
            "增益下降到中频增益的 $\\frac{1}{\\sqrt{2}}\\approx 0.707$ 倍（即 $-3\\text{dB}$）处的频率为 $f_L$ 与 $f_H$。\n通频带：$f_{bw}=f_H - f_L \\approx f_H$。",
            "低频下降由耦合/旁路电容引起，高频下降由晶体管极间电容与分布电容引起。",
        ),
        (
            "频率响应与负反馈",
            "单极点波特图（对数幅频/相频）速记规则",
            "中频区：斜率 $0\\text{dB/dec}$；\n每遇一个低频极点 $f_L$：左侧斜率 $+20\\text{dB/dec}$，$f_L$ 处附加相移 $+45^\\circ$；\n每遇一个高频极点 $f_H$：右侧斜率 $-20\\text{dB/dec}$，$f_H$ 处附加相移 $-45^\\circ$。",
            "反推传函时，若某频率后斜率从 $-20$ 变为 $-40\\text{dB/dec}$，说明此处又多了一个高频极点！",
        ),
        (
            "频率响应与负反馈",
            "负反馈基本关系式与反馈深度",
            "闭环增益：$A_f = \\frac{A}{1+AF}$\n反馈深度：$|1+AF|$（$>1$ 为负反馈，$<1$ 为正反馈，$=0$ 为自激振荡）。\n深度负反馈（$|1+AF|\\gg 1$）：$A_f \\approx \\frac{1}{F}$。",
            "增益相对稳定性提高 $(1+AF)$ 倍：$\\frac{\\mathrm{d}A_f}{A_f} = \\frac{1}{1+AF}\\frac{\\mathrm{d}A}{A}$。",
        ),
        (
            "频率响应与负反馈",
            "直流反馈 vs 交流反馈的判别方法",
            "在直流通路（电容开路）中存在的反馈为直流反馈，用于<b>稳定静态工作点 $Q$</b>；\n在交流通路（电容短路）中存在的反馈为交流反馈，用于<b>改善动态性能</b>。",
            "射极电阻 $R_e$ 并联大旁路电容 $C_e$ 后：仅保留直流负反馈，交流负反馈被旁路消除。",
        ),
        (
            "频率响应与负反馈",
            "瞬时极性法判别正/负反馈口诀",
            "设输入瞬时电位为 $\\oplus$，逐级推算：\n• BJT 共射：基极与集电极反相；共集/共基同相；\n• 理想运放：反相端与输出反相，同相端与输出同相；\n回到输入端：削弱净输入（串联同相、并联反相抵消）为<b>负反馈</b>。",
            "特别注意串联反馈（电压相加减）：反馈电压与输入电压极性相同反而削弱净输入 $u_{id}=u_i-u_f$，即负反馈！",
        ),
        (
            "频率响应与负反馈",
            "电压/电流反馈与串联/并联反馈快速判别",
            "输出短路法（令 $u_o=0$）：反馈信号消失 → <b>电压反馈</b>；反馈信号仍存在 → <b>电流反馈</b>。\n输入端接法：反馈与信号接在不同输入端（如基极与射极、同相端与反相端）→ <b>串联反馈</b>；接在同一节点 → <b>并联反馈</b>。",
            "电压反馈稳定输出电压（趋近恒压源），电流反馈稳定输出电流（趋近恒流源）。",
        ),
        (
            "频率响应与负反馈",
            "四种交流负反馈对输入电阻 $R_i$ 与输出电阻 $R_o$ 的影响",
            "串联负反馈：$R_{if} = (1+AF)R_i$（增大）；\n并联负反馈：$R_{if} = \\frac{R_i}{1+AF}$（减小）；\n电压负反馈：$R_{of} = \\frac{R_o}{1+AF}$（减小）；\n电流负反馈：$R_{of} = (1+AF)R_o$（增大）。",
            "八字金句：<b>串增并减输入阻，压降流升输出阻</b>！",
        ),
        (
            "频率响应与负反馈",
            "信号源内阻与反馈组态选型（四大变换器）",
            "电压放大（$U\\to U$）：电压串联负反馈（高 $R_i$ 低 $R_o$）；\n电流放大（$I\\to I$）：电流并联负反馈（低 $R_i$ 高 $R_o$）；\n压控流源（$U\\to I$）：电流串联负反馈；\n流控压源（$I\\to U$）：电压并联负反馈。",
            "恒压源驱动（$R_s$ 很小）选串联反馈；恒流源驱动（$R_s$ 很大）选并联反馈。",
        ),
        (
            "频率响应与负反馈",
            "负反馈放大电路自激振荡条件与消振思路",
            "自激条件：在某频率处附加相移达 $-180^\\circ$（负反馈变正反馈）且 $|\\dot{A}\\dot{F}|\\ge 1$。\n消振方法：采用相位补偿（如滞后补偿、密勒电容补偿）降低高频增益或拉大极点间距。",
            "反馈越深（$F$ 越大），越容易产生高频自激振荡。",
        ),
        # 4. 运放、振荡与功放稳压 (9)
        (
            "运放、振荡与功放稳压",
            "理想运放线性区（虚短、虚断）与非线性区区别",
            "线性区（存在深度负反馈）：虚短 $u_+=u_-$ 与虚断 $i_+=i_-=0$ 同时成立；\n非线性区（开环或仅引入正反馈，如电压比较器）：<b>无虚短</b>，但<b>仍有虚断</b>，输出饱和在 $+U_{OM}$ 或 $-U_{OM}$。",
            "凡是反相端接地且工作在线性区的电路，反相端电位为 $0$（虚地）。",
        ),
        (
            "运放、振荡与功放稳压",
            "四大基础运放运算电路公式速查",
            "反相比例：$u_o = -\\frac{R_f}{R_1}u_i$（$R_i=R_1$）；\n同相比例：$u_o = \\left(1+\\frac{R_f}{R_1}\\right)u_i$（$R_i\\to\\infty$）；\n反相求和：$u_o = -R_f\\left(\\frac{u_{i1}}{R_1}+\\frac{u_{i2}}{R_2}\\right)$；\n对称减法器（$\\frac{R_f}{R_1}=\\frac{R_3}{R_2}$）：$u_o = \\frac{R_f}{R_1}(u_{i2}-u_{i1})$。",
            "平衡电阻原则：同相端与反相端对地直流等效电阻相等（如反相比例取 $R'=R_1\\parallel R_f$）。",
        ),
        (
            "运放、振荡与功放稳压",
            "积分与微分运算电路及波形变换",
            "反相积分：$u_o(t) = -\\frac{1}{RC}\\int u_i(t)\\,\\mathrm{d}t + u_o(0)$（方波→三角波，直流→斜坡）；\n反相微分：$u_o(t) = -RC\\frac{\\mathrm{d}u_i(t)}{\\mathrm{d}t}$（方波→正负尖脉冲）。",
            "记位口诀：电阻在输入、电容在反馈是<b>积分</b>；电容在输入、电阻在反馈是<b>微分</b>。",
        ),
        (
            "运放、振荡与功放稳压",
            "有源滤波器类型秒判法（极限频率法）",
            "分别令 $f\\to 0$（电容开路）和 $f\\to\\infty$（电容短路）看 $u_o$ 是否非零：\n• 低频通高频断 → 低通（LPF）；\n• 低频断高频通 → 高通（HPF）；\n• 两端都断中间通 → 带通（BPF）；\n• 两端都通中间断 → 带阻（BEF）。",
            "一阶低通/高通特征频率均为 $f_0=\\frac{1}{2\\pi RC}$。",
        ),
        (
            "运放、振荡与功放稳压",
            "正弦波振荡条件与 RC 文氏桥振荡器参数",
            "平衡条件：$|\\dot{A}\\dot{F}|=1$ 且 $\\varphi_A+\\varphi_F=2n\\pi$；起振需 $|\\dot{A}\\dot{F}|>1$。\nRC 桥式（文氏桥）：$f_0=\\frac{1}{2\\pi RC}$，串并联选频网络最大反馈系数 $F=\\frac{1}{3}$，故同相增益需 $A_u=1+\\frac{R_f}{R_1}>3$。",
            "稳幅常在 $R_f$ 处用负温度系数热敏电阻，或在 $R_1$ 处用正温度系数热敏电阻/二极管。",
        ),
        (
            "运放、振荡与功放稳压",
            "LC 三点式振荡电路与石英晶体振荡判别",
            "三点式相位平衡口诀<b>“射同余异”</b>：接发射极的两电抗同性质（双电容为电容三点式，双电感为电感三点式），集-基间电抗异性质。\n石英晶体：在 $f_s < f < f_p$ 极窄频带内呈<b>感性</b>，频率稳定度极高。",
            "高频选 LC/石英晶体，低频（几 Hz ~ 几百 kHz）选 RC 桥式。",
        ),
        (
            "运放、振荡与功放稳压",
            "滞回比较器（施密特触发器）门限与矩形波周期",
            "正反馈决定两个门限电压 $U_{T+}, U_{T-}$，回差 $\\Delta U=U_{T+}-U_{T-}$，抗干扰能力强。\n对称矩形波发生器周期：$T = 2RC\\ln\\left(1+\\frac{2R_1}{R_2}\\right)$。",
            "在 RC 充放电支路串联相反方向的二极管和电位器，即可独立调节充放电时间改变占空比。",
        ),
        (
            "运放、振荡与功放稳压",
            "甲类/乙类/甲乙类功放与 OCL 最大功率/效率/选管公式",
            "乙类存在交越失真，加二极管或 $V_{BE}$ 倍增偏置为甲乙类消除。\n理想 OCL：$P_{om}=\\frac{V_{CC}^2}{2R_L}$，$\\eta_{\\max}=\\frac{\\pi}{4}\\approx 78.5\\%$，$P_{T1\\max}\\approx 0.2\\,P_{om}$。\n选管：$U_{(BR)CEO}>2V_{CC}$，$I_{CM}>\\frac{V_{CC}}{R_L}$，$P_{CM}>0.2\\,P_{om}$。",
            "若计入饱和压降 $U_{CES}$，把所有 $V_{CC}$ 换为 $(V_{CC}-U_{CES})$；OTL 单电源供电则用 $\\frac{V_{CC}}{2}$ 代替 $V_{CC}$。",
        ),
        (
            "运放、振荡与功放稳压",
            "桥式整流电容滤波与串联/三端集成稳压公式",
            "桥式整流电容滤波：空载 $U_O=\\sqrt{2}U_2$，有载近似 $U_O\\approx 1.2U_2$。\n串联型稳压电路：$U_O=\\left(1+\\frac{R_1}{R_2}\\right)U_Z$。\nLM317 基准电压 $V_{REF}\\approx 1.25\\text{V}$；78xx 固定输出稳压（如 7805 为 $5\\text{V}$，7812 为 $12\\text{V}$）。",
            "判断串联稳压极性：输出电压升高时，经反馈应使调整管基极电位降低（导通减弱）以拉低输出。",
        ),
    ]
    return [
        {"id": f"fc{i}", "cat": cat, "ask": ask, "back": back, "tip": tip}
        for i, (cat, ask, back, tip) in enumerate(raw, 1)
    ]


def build_examples(id_lookup: dict[tuple[str, str], str]):
    return [
        {
            "id": "ae-ex1",
            "kind": "必考母题 · 第1章",
            "score": "10–12 分",
            "source": "2022 秋复习重点（含纯电路图）",
            "linkId": id_lookup[("2022-REVIEW", "r22-1")],
            "title": "二极管限幅/双向钳位电路导通判别与输出波形分析",
            "teacherKeys": "先开路算电位差 · 比较参考电平与导通压降 · 分区间列输出表达式 · 标出削顶/削底电平",
            "subQ": "二极管限幅电路输入正弦波 $v_i=12\\sin\\omega t\\,(\\text{V})$，分段判断两只二极管导通状态并求出输出波形 $v_o(t)$。",
            "fullAns": "第一步：明确各支路参考直流电压与二极管导通压降（理想取 $0\\text{V}$、硅管取 $0.7\\text{V}$）。\n第二步：分段讨论 $v_i$ 大于上限钳位电平、介于中间（双管截止 $v_o=v_i$）、低于下限钳位电平三种情况。\n第三步：画出 $v_o(t)$ 波形并准确标注削平处电压值与转折时刻。",
            "tips": "看清题目是“理想二极管”还是“硅管（$0.7\\text{V}$）”！若两只二极管并联且参考电平不同，务必检查其中一只导通后是否把另一只钳死在反偏区。",
        },
        {
            "id": "ae-ex2",
            "kind": "核心必考大题 · 第2章",
            "score": "15 分",
            "source": "2022 秋复习重点（近多年必考）",
            "linkId": id_lookup[("2022-REVIEW", "r22-3")],
            "title": "分压式偏置共射放大电路：静态 $Q$ 点 + 微变等效 $A_u, R_i, R_o$",
            "teacherKeys": "电容开路求直流 Q 点 · 戴维南等效基极偏置 · 算准 r_be · 看清 Re 是否被旁路电容短路",
            "subQ": "给定分压式偏置共射放大电路与参数，求静态工作点 $I_{BQ}, I_{CQ}, U_{CEQ}$ 及动态指标 $A_u, R_i, R_o$。",
            "fullAns": "第一步：由基极分压近似（或戴维南等效）求 $U_{BQ}$ → $I_{EQ}\\approx\\frac{U_{BQ}-U_{BEQ}}{R_e}$ → $I_{CQ}\\approx I_{EQ}, I_{BQ}=\\frac{I_{CQ}}{\\beta}$ → $U_{CEQ}=V_{CC}-I_{CQ}(R_c+R_e)$。\n第二步：求微变输入电阻 $r_{be}\\approx r_{bb'}+(1+\\beta)\\frac{26\\text{mV}}{I_{EQ}}$。\n第三步：画微变等效电路求 $A_u, R_i, R_o$（未旁路 $R_e$ 必须保留在发射极回路！）。",
            "tips": "先看射极电阻 $R_e$ 上有没有并联旁路电容 $C_e$：有则交流短路 $R_e$，无则 $R_i$ 和 $A_u$ 分母都必须加上 $(1+\\beta)R_e$！",
        },
        {
            "id": "ae-ex3",
            "kind": "必考大题模板 · 第3章",
            "score": "12–15 分",
            "source": "蓝圈重点作业 7.2.7（含恒流源差分电路图）",
            "linkId": id_lookup[("HW-BLUE", "hw-13")],
            "title": "恒流源差分放大电路“半边等效法”求 $Q$ 点、$A_{ud}, A_{uc}, K_{CMR}$",
            "teacherKeys": "先算恒流源总电流再平分 · 差模半边射极接地 · 共模半边尾电阻加倍 · 单端输出增益减半",
            "subQ": "带射极电阻的恒流源差分放大电路，求静态工作点、差模增益 $A_{ud}$、共模增益 $A_{uc}$、共模抑制比 $K_{CMR}$ 与输入/输出电阻。",
            "fullAns": "第一步：由恒流源管求出 $I_0$，对称平分得 $I_{EQ1}=I_{EQ2}=I_0/2$，再算 $U_{CEQ}$ 与 $r_{be}$。\n第二步：画差模半边等效电路算 $A_{ud}$ 与 $R_{id}=2[r_{be}+(1+\\beta)R_{e1}]$。\n第三步：画共模半边等效电路（公共尾电阻乘 2）算 $A_{uc}$ 与 $K_{CMR}=|A_{ud}/A_{uc}|$。",
            "tips": "双端输出时理想对称 $A_{uc}=0$；单端输出时差模增益只有双端输出的一半，且务必注意从集电极 $C_1$ 还是 $C_2$ 输出决定正负号。",
        },
        {
            "id": "ae-ex4",
            "kind": "高频母题 · 第4章",
            "score": "10–12 分",
            "source": "第 4 章蓝圈自测题三（含波特图）",
            "linkId": id_lookup[("HW-BLUE", "hw-17")],
            "title": "由对数幅频波特图反推中频增益、通频带与传递函数 $\\dot{A}_u(f)$",
            "teacherKeys": "分贝转倍数 20lg|Aum| · 读出各转折频率极点 · 斜率阶梯数定极点重数 · 写全低频与高频因子",
            "subQ": "已知多级放大电路对数幅频波特图，求中频增益倍数、$f_L, f_H$、通频带及电压放大倍数表达式 $\\dot{A}_u(f)$。",
            "fullAns": "第一步：由水平中频段分贝数反推 $|A_{um}|=10^{\\text{dB}/20}$。\n第二步：读出左/右各转折频率及对应斜率跳变（每跳变 $20\\text{dB/dec}$ 对应一个一阶极点）。\n第三步：按标准式写出 $\\dot{A}_u(f)$ 并计算通频带 $f_{bw}=f_H-f_L$。",
            "tips": "若题目给出共射反相放大器（中频相移 $-180^\\circ$），写传递函数时中频增益前要加负号！",
        },
        {
            "id": "ae-ex5",
            "kind": "必考大题模板 · 第5章",
            "score": "12–15 分",
            "source": "2022 秋复习重点（含多级负反馈电路图）",
            "linkId": id_lookup[("2022-REVIEW", "r22-6")],
            "title": "多级交流负反馈组态判别 + 深度负反馈闭环增益估算",
            "teacherKeys": "先找反馈支路 · 瞬时极性判负反馈 · 输出短路判电压/电流 · 输入接法判串/并联 · 1/F 快速估算",
            "subQ": "判断多级放大电路的级间交流反馈组态，并按深度负反馈条件近似计算反馈系数与闭环电压放大倍数 $A_{uf}$。",
            "fullAns": "第一步：指出反馈元件及连接路径，用瞬时极性法验证为交流负反馈。\n第二步：令 $u_o=0$ 判电压/电流反馈，看输入端连结判串联/并联反馈。\n第三步：利用深度负反馈虚短（串联 $u_i\\approx u_f$）或虚断/虚地（并联 $i_i\\approx i_f$）列出 $u_o/u_i$ 闭环近似式。",
            "tips": "判别结论务必写全六个字（如“电压串联负反馈”），且在估算 $A_{uf}$ 时先检查输入与反馈电阻分压比别写反分子分母！",
        },
        {
            "id": "ae-ex6",
            "kind": "必考大题模板 · 第6章",
            "score": "12–15 分",
            "source": "2022 秋复习重点（含理想运放电路图）",
            "linkId": id_lookup[("2022-REVIEW", "r22-2")],
            "title": "多级理想运放信号运算电路（虚短 + 虚断 + 节点 KCL）",
            "teacherKeys": "逐级确认负反馈 → 标出虚短 u+=u- 与虚断 i+=i-=0 → 节点 KCL 或叠加定理列式 → 代值验算",
            "subQ": "分析理想集成运放组成的多级比例/加减运算电路，推导输出电压与各输入电压的关系式并计算输出值。",
            "fullAns": "第一步：识别每一级的基本运算结构（同相/反相/电压跟随/差分减法）。\n第二步：对同相端先分压求 $u_+$，再对反相端列 KCL 方程并代入 $u_-=u_+$。\n第三步：逐级代入消元得出总输出表达式与具体数值。",
            "tips": "因为理想运放输出电阻为 $0$，前级输出电压不受后级负载影响，放心从左到右逐级求解即可！",
        },
        {
            "id": "ae-ex7",
            "kind": "高频大题模板 · 第7章",
            "score": "10–12 分",
            "source": "2007 历年真题（含振荡电路图）",
            "linkId": id_lookup[("2007-EXAM", "ae-p07-b6")],
            "title": "正弦波振荡电路相位平衡标定、频率计算与稳幅分析",
            "teacherKeys": "选频网络选出 f0 · 瞬时极性凑成正反馈 · 检验起振幅度条件 Au>3 · 解释热敏电阻稳幅机理",
            "subQ": "给定 RC 桥式（文氏桥）正弦波振荡电路，标出运放的同相/反相端使之满足相位平衡，求振荡频率 $f_0$ 及起振电阻条件。",
            "fullAns": "第一步：RC 串并联选频网络在 $f_0=\\frac{1}{2\\pi RC}$ 处相移为 $0^\\circ$，因此放大电路必须接成同相放大（正反馈支路接同相端 `$+$`，负反馈稳幅支路接反相端 `$-$`）。\n第二步：起振需 $A_u=1+\\frac{R_f}{R_1}>3 \\Rightarrow R_f>2R_1$。\n第三步：输出幅度增大时稳幅元件自动减小 $A_u$ 至 $3$，维持不失真正弦波。",
            "tips": "遇到多项选择题/简答题判别 LC 振荡器能否起振，直接核对“直流偏置正常 + 交流通路无短路 + 射同余异正反馈”三关！",
        },
        {
            "id": "ae-ex8",
            "kind": "必考大题模板 · 第8章",
            "score": "12–15 分",
            "source": "第 8 章蓝圈核心例题 4.3.1（含甲乙类 OCL 电路图）",
            "linkId": id_lookup[("HW-BLUE", "hw-34")],
            "title": "甲乙类 OCL 互补对称功率放大电路：最大功率、效率与选管校验",
            "teacherKeys": "区分理想与计入 UCES 修正 · 算 Pom / PT1max / 效率 · 校验耐压 2VCC、电流 ICM、功耗 PCM 三红线",
            "subQ": "已知双电源 $\\pm V_{CC}$ 甲乙类 OCL 功放电路与负载 $R_L$，计算最大不失真输出功率 $P_{om}$、最大效率、电源消耗功率及单管最大管耗并校验管子是否安全。",
            "fullAns": "第一步：求最大输出电压幅值 $U_{om}=V_{CC}-U_{CES}$（理想时为 $V_{CC}$）→ $P_{om}=\\frac{U_{om}^2}{2R_L}$。\n第二步：求此时电源供给平均功率 $P_V=\\frac{2V_{CC}U_{om}}{\\pi R_L}$ 与效率 $\\eta=\\frac{P_{om}}{P_V}$。\n第三步：由 $P_{T1\\max}\\approx 0.2\\frac{V_{CC}^2}{2R_L}$、$U_{(BR)CEO}>2V_{CC}$、$I_{CM}>\\frac{V_{CC}}{R_L}$ 完成安全选管校验。",
            "tips": "切记单管最大管耗出现在 $U_{om}=\\frac{2}{\\pi}V_{CC}\\approx 0.64V_{CC}$ 处（不是最大输出功率处），公式 $P_{T1\\max}\\approx 0.2\\,P_{om}$ 必须烂熟于心！",
        },
    ]


def main():
    questions = []
    id_lookup: dict[tuple[str, str], str] = {}
    type_seq: Counter[str] = Counter()
    paper_counts: Counter[str] = Counter()

    for fname, file_slug in SOURCE_FILES:
        src_path = DEFAULT_SRC_DIR / fname
        if not src_path.exists():
            raise FileNotFoundError(f"Missing extracted file: {src_path}")
        raw = json.loads(src_path.read_text(encoding="utf-8"))
        for idx, item in enumerate(raw["questions"], 1):
            t = item["t"]
            paper = item["paper"]
            paper_label = item.get("paperLabel") or paper
            type_seq[t] += 1
            paper_counts[paper] += 1
            local_key = item.get("localId") or item.get("id") or f"q{idx}"
            qid = f"ae-{file_slug}-{idx}"
            id_lookup[(paper, local_key)] = qid

            ch = int(item["ch"])
            q_obj = {
                "id": qid,
                "ch": ch,
                "chCode": CHAPTER_CODES[ch],
                "paper": paper,
                "paperLabel": paper_label,
                "origType": item.get("origType") or t,
                "t": t,
                "n": type_seq[t],
                "w": item.get("score", 2 if t in ("单选题", "填空题", "判断题") else 12),
                "q": sanitize_math_unicode(item["q"].strip()),
                "o": [sanitize_math_unicode(opt) for opt in (item.get("o") or [])],
                "a": item.get("a") or [],
                "ans": sanitize_math_unicode(item["ans"].strip()),
                "key": sanitize_math_unicode((item.get("key") or "").strip()),
            }
            if item.get("aliases"):
                q_obj["aliases"] = item["aliases"]
            if item.get("img"):
                q_obj["img"] = item["img"]
            if (paper, local_key) in HIGHLIGHT_TAGS:
                q_obj["ex"] = HIGHLIGHT_TAGS[(paper, local_key)]
            if item.get("walk"):
                walk = item["walk"]
                q_obj["walk"] = {
                    "title": sanitize_math_unicode(walk.get("title", "")),
                    "lines": [
                        [sanitize_math_unicode(p[0]), sanitize_math_unicode(p[1])]
                        for p in (walk.get("lines") or [])
                    ],
                }
            questions.append(q_obj)

    types_order = ["单选题", "填空题", "判断题", "电路分析题"]
    t_counts = Counter(q["t"] for q in questions)
    chapters = build_chapters()
    cards = build_flashcards()
    examples = build_examples(id_lookup)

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
        "examFormat": "闭卷笔试 120 分钟、满分 100 分（以选择/填空概念辨析 + 基本放大电路、差分放大、负反馈判别与估算、理想运放运算、振荡器与 OCL 功放/稳压电路分析计算大题为主）。",
        "scopeSummary": f"完整覆盖第 1–8 章课件考点，收录 2022 秋复习重点、2017/2007/2003/2002–2003 历年真题及第 1–8 章蓝圈重点作业共 {len(questions)} 题，配 58 张白底高清纯电路原理图（点击放大）、36 张公式口诀卡与 8 大压轴母题模板。",
        "tips": existing_wiki.get("tips", []),
        "contributors": existing_wiki.get("contributors", []),
        "updatedAt": "2026-12-26",
    }

    exam_templates = [
        {
            "id": "ae-std-100",
            "badge": "1:1 仿真标准卷",
            "title": "模拟电子技术期末 100 分闭卷标准模考",
            "desc": "贴合期末试卷结构：8 道单选（16 分）+ 6 道填空（12 分）+ 6 道电路分析计算大题（72 分），限时 120 分钟随机组卷。",
            "cardMin": 120,
            "rules": [
                {"type": "单选题", "count": 8, "weight": 2},
                {"type": "填空题", "count": 6, "weight": 2},
                {"type": "电路分析题", "count": 6, "weight": 12},
            ],
        },
        {
            "id": "ae-review-focus",
            "badge": "考前冲刺专卷",
            "title": "2022 秋期末复习重点 + 蓝圈精选电路冲刺卷",
            "desc": f"包含 2022 秋总复习全部 {paper_counts['2022-REVIEW']} 道必考大题与 3 道蓝圈薄弱章精选（共 10 题，120 分钟），考前必刷。",
            "cardMin": 120,
            "rules": [
                {"paper": "2022-REVIEW", "keepOrder": True, "weight": 10},
                {"paper": "HW-BLUE", "type": "电路分析题", "onlyHighlight": True, "count": 3, "weight": 10},
            ],
        },
        {
            "id": "ae-paper-17",
            "badge": "历年真题原卷",
            "title": "2017 年模电期末真题原卷（含电路图与详解）",
            "desc": f"共 {paper_counts['2017']} 道原卷简答与电路分析计算大题，按原卷顺序 1:1 还原，限时 120 分钟。",
            "cardMin": 120,
            "rules": [{"paper": "2017", "keepOrder": True}],
        },
        {
            "id": "ae-paper-07",
            "badge": "历年真题原卷",
            "title": "2007 年模电历年真题原卷（21 题全解析）",
            "desc": f"共 {paper_counts['2007-EXAM']} 题（10 单选 + 6 简答 + 5 分析计算），含 12 张精裁纯电路图与分步拆解。",
            "cardMin": 120,
            "rules": [{"paper": "2007-EXAM", "keepOrder": True}],
        },
        {
            "id": "ae-paper-0203",
            "badge": "历年真题原卷",
            "title": "2002–2003 学年模电期末 A 卷（原卷 100 分）",
            "desc": f"共 {paper_counts['2002-2003-A']} 题（8 单选 + 6 填空 + 6 电路分析），按原卷分值与顺序还原。",
            "cardMin": 120,
            "rules": [{"paper": "2002-2003-A", "keepOrder": True}],
        },
        {
            "id": "ae-paper-03",
            "badge": "历年真题原卷",
            "title": "2003 年模电历年真题原卷（原卷 100 分）",
            "desc": f"共 {paper_counts['2003']} 题（10 填空 + 6 电路分析大题），覆盖差分、负反馈、振荡器、功放与稳压电源。",
            "cardMin": 120,
            "rules": [{"paper": "2003", "keepOrder": True}],
        },
    ]

    output = {
        "id": "analog-electronics",
        "version": 1,
        "meta": {
            "title": "模拟电子技术",
            "subtitle": f"1–8 章蓝圈作业 + 历年真题全 {len(questions)} 题 · 58 张高清纯电路图与 36 张口诀卡",
            "heroTitle": "模拟电子技术 · 电路图与真题自习室",
            "examNotice": (
                f"<b>模电完整题库已上线（共 {len(questions)} 题 · 58 张纯电路图）：</b>"
                "已完整收录 2022 秋期末复习重点、2017/2007/2003/2002–2003 历年真题及第 1–8 章蓝圈重点作业。"
                "所有带图大题均配有白底去噪纯电路原理图（<b>点击电路图可弹出大图缩放查看</b>），并支持公式闪卡、分步拆解与 6 套仿真模考！"
            ),
            "examStrategyHtml": (
                "<b>模电期末拿分主线（全 1–8 章高频命题规律）：</b><br>"
                "1. <b>半导体器件与基本放大（25–30 分）</b>：二极管限幅先断路比电位；BJT 放大看发射结正偏、集电结反偏；共射电路牢记直流通路算 $Q$ 点、微变等效算 $r_{be}, A_u, R_i, R_o$（NPN 共射失真口诀“截顶饱底”）。<br>"
                "2. <b>差分放大与频率响应（15–20 分）</b>：恒流源差分用“半边等效法”——差模射极交流地、共模尾电阻加倍 $2R_e$；波特图按 $\\pm 20\\text{dB/dec}$ 极点斜率反推传递函数。<br>"
                "3. <b>负反馈判别与深度估算（必考 12–15 分）</b>：瞬时极性判正负、输出短路判压/流、输入接法判串/并，牢记“串增并减 $R_i$，压降流升 $R_o$”与深度负反馈 $A_{uf}\\approx\\frac{1}{F}$。<br>"
                "4. <b>理想运放运算电路（必考 12–15 分）</b>：线性应用紧抓<b>虚短（$u_+=u_-$）与虚断（$i_+=i_-=0$）</b>，逐级列 KCL 即可稳拿满分。<br>"
                "5. <b>波形产生、功放与稳压（15–20 分）</b>：文氏桥 $f_0=\\frac{1}{2\\pi RC}$ 且 $A_u>3$；LC 三点式“射同余异”；OCL 功放 $P_{om}=\\frac{V_{CC}^2}{2R_L}$、$\\eta_{\\max}=78.5\\%$、$P_{T1\\max}\\approx 0.2P_{om}$。"
            ),
            "examSummaryLine": f"共收录 {len(questions)} 题与 58 张高清电路图 · 支持 1:1 仿真闭卷模考与 4 套历年原卷",
            "types": types_order,
            "typeMeta": {
                "单选题": {
                    "exam": f"共 {t_counts['单选题']} 题 · 器件特性、组态对比、负反馈与振荡判别",
                    "desc": "覆盖 BJT/FET 特性、三组态优缺点、共模抑制比、四种负反馈对 $R_i/R_o$ 影响及比较器非线性特性",
                },
                "填空题": {
                    "exam": f"共 {t_counts['填空题']} 题 · 高频概念与参数速算（支持等价别名自动判分）",
                    "desc": "考查半导体多子少子、静态工作点与失真调节、差分信号分解、虚短虚断及 OCL 功率参数",
                },
                "判断题": {
                    "exam": f"共 {t_counts['判断题']} 题 · 蓝圈作业高频概念排雷",
                    "desc": "精准排雷负反馈自激、比较器虚短失效、正弦振荡起振及 OTL 电容功率等易混考点",
                },
                "电路分析题": {
                    "exam": f"共 {t_counts['电路分析题']} 题 · 期末绝对核心大题（含 58 张可缩放纯电路图与分步解析）",
                    "desc": "覆盖二极管限幅、基本放大/差分放大、波特图、多级负反馈、运放运算、振荡器、OCL 功放与三端稳压",
                },
            },
            "examOverview": [
                {"type": "单选题", "countText": f"{t_counts['单选题']} 题", "exam": "组态与反馈判别"},
                {"type": "填空题", "countText": f"{t_counts['填空题']} 题", "exam": "概念与参数速算"},
                {"type": "判断题", "countText": f"{t_counts['判断题']} 题", "exam": "高频概念排雷"},
                {"type": "电路分析题", "countText": f"{t_counts['电路分析题']} 题", "exam": "核心带图计算大题"},
            ],
            "sourceFilters": [
                {"id": "all", "label": f"全部来源 ({len(questions)}题)"},
                {"id": "paper:2022-REVIEW", "label": f"2022秋复习重点 ({paper_counts['2022-REVIEW']}题)"},
                {"id": "paper:HW-BLUE", "label": f"1–8章蓝圈重点作业 ({paper_counts['HW-BLUE']}题)"},
                {"id": "paper:2017", "label": f"2017 历年真题 ({paper_counts['2017']}题)"},
                {"id": "paper:2007-EXAM", "label": f"2007 历年真题 ({paper_counts['2007-EXAM']}题)"},
                {"id": "paper:2002-2003-A", "label": f"2002-2003 A卷 ({paper_counts['2002-2003-A']}题)"},
                {"id": "paper:2003", "label": f"2003 历年真题 ({paper_counts['2003']}题)"},
                {"id": "example", "label": "仅高频母题"},
                {"id": "wrong", "label": "仅待巩固错题"},
            ],
            "examTemplates": exam_templates,
            "cardCategories": [
                "半导体器件与模型",
                "基本放大与差分电路",
                "频率响应与负反馈",
                "运放、振荡与功放稳压",
            ],
            "tabLabels": {
                "types": "电路与题库",
                "examples": "高频母题",
                "subjective": "电路大题拆解",
                "cards": "公式口诀卡",
                "chapters": "1–8章要点",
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
