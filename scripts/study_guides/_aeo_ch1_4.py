# -*- coding: utf-8 -*-
"""
模拟电子技术（光信 · analog-electronics-opto.json）第 1–4 章零基础名师精讲（14 讲）
严格保留原有 14 个 section ID：aeo-ch0-s1..s4, aeo-ch1-s1..s4, aeo-ch2-s1..s3, aeo-ch3-s1..s3。
融合童诗白/华成英第五版 + B 站姬清影全程精讲 + 光电信息科学与工程 19 份课件特色专题
（含光电二极管/光电三极管、八大性能指标、FET 偏置派生、五大电流源与威尔逊/有源负载等）。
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
from ._ae_ch1_2 import AE_CH0_SECTIONS, AE_CH1_SECTIONS
from ._ae_ch3_4 import AE_CH2_SECTIONS
from ._ae_ch5_6 import AE_CH4_SECTIONS
from ._ae_ch7_8 import AE_CH7_SECTIONS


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


AEO_CH0_SECTIONS = [
    _retag(AE_CH0_SECTIONS[0], "aeo-ch0-s1", "1.1 半导体基础与 PN 结（击穿与结电容）", "必考概念"),
    _retag(AE_CH0_SECTIONS[1], "aeo-ch0-s2", "1.2 半导体二极管等效模型与稳压二极管", "高频计算"),
    section(
        "aeo-ch0-s3",
        "1.3 晶体三极管（BJT）与光电三极管（光信特色）",
        "光信特色",
        intuition(
            r"零基础直觉：BJT 是“基极电流遥控水龙头”，光电三极管则是“把光强直接当成基极电流来放大的超级光敏眼睛”！",
            [
                p(
                    r"普通双极型三极管（BJT）靠输入端极小的基极电流 $i_B$，去控制集电极大电流 $i_C = \beta i_B$；而作为光电信息专业的核心器件，<strong>光电二极管</strong>和<strong>光电三极管</strong>干脆把透明玻璃窗口开在 PN 结上，让照射进来的光子激发电子-空穴对，直接把光信号变成电信号——更妙的是，光电三极管内部自带一只三极管放大器，把光电流直接放大了 $(1+\beta)$ 倍！"
                ),
            ],
        ),
        principle(
            "一、BJT 三大工作区判据与光电二极管 / 光电三极管核心机理",
            [
                table(
                    ["工作状态", "发射结 / 集电结偏置", "硅 NPN 典型关系", "硅 PNP 典型关系", "核心判别特征"],
                    [
                        [
                            r"<strong>放大区</strong>",
                            r"发射结<strong>正偏</strong>，集电结<strong>反偏</strong>",
                            r"$U_C \gt U_B \gt U_E$，$U_{BE}\approx 0.7\text{V}$，$i_C = \beta i_B$",
                            r"$U_E \gt U_B \gt U_C$，$U_{EB}\approx 0.7\text{V}$，$i_C = \beta i_B$",
                            r"受控恒流放大，$U_{CE} \gt U_{CES}$",
                        ],
                        [
                            r"<strong>饱和区</strong>",
                            r"发射结<strong>正偏</strong>，集电结<strong>正偏</strong>",
                            r"$U_B \gt U_E$ 且 $U_B \gt U_C$，$U_{CE} = U_{CES} \approx 0.3\text{V}$",
                            r"$U_B \lt U_E$ 且 $U_B \lt U_C$，$U_{EC} \approx 0.3\text{V}$",
                            r"$i_C \lt \beta i_B$，失去电流线性控制能力",
                        ],
                        [
                            r"<strong>截止区</strong>",
                            r"发射结<strong>反偏/零偏</strong>，集电结<strong>反偏</strong>",
                            r"$U_{BE} \lt 0.5\text{V}$，$i_B = 0,\; i_C \approx I_{CEO} \approx 0$",
                            r"$U_{EB} \lt 0.5\text{V}$，$i_B = 0,\; i_C \approx 0$",
                            r"C-E 之间相当于开路开关",
                        ],
                    ],
                ),
                diagram(
                    "光电三极管内部等效模型（为什么灵敏度比光电二极管高几十倍？）",
                    r"""
                   集电极 C (接 +V_CC)
                     │
              ┌──────┴──────┐
              │             │
        光照 ═╪►(光电二极管) │  ◄── 集电结反偏受光照射，产生原始光生电流 I_λ！
        hν    │  (反偏工作)  │
              └──────┬──────┘
                     │  (等效注入基极 B：相当于 I_B = I_λ！)
                     ├──► B (多数成品封装不引出 B 脚，仅引出 C、E 两脚！)
                     │   ╱
                     │  T  (内部 NPN 放大管，放大倍数 β)
                     │   ╲
                     │    ▼
                   发射极 E  ──► 总输出光电流 I_C = (1 + β)·I_λ ！
""",
                    r"<strong>光电二极管 vs 光电三极管核心对比（光信课件重点！）：</strong><br>• <strong>光电二极管</strong>必须工作在<strong>反向偏置</strong>状态（反偏耗尽层宽、响应速度快、线性度好，用于高速光纤通信接收端）；<br>• <strong>光电三极管</strong>通常<strong>仅引出 C、E 两极（基极悬空作受光窗口）</strong>，集电结反偏产生光生电流 $I_\lambda$ 后经内部 BJT 放大输出 <strong>$I_C = (1+\beta)I_\lambda$</strong>，<strong>灵敏度比光电二极管高几十～上百倍</strong>，但因结电容效应响应速度较慢、线性度略差，常用于光电开关与光电耦合器！",
                ),
            ],
        ),
        derivation(
            r"BJT 三态闭环判定（假设放大→校核 $U_{CE}$）与电极反推法",
            [
                r"<strong>三态判定标准三步：</strong>① 看发射结能否正偏（不能则直接截止）；② 先假设放大，由基极回路算 $I_B$ 和 $I_C = \beta I_B$；③ 代回集电极回路算 <strong>$U_{CE} = V_{CC} - I_C R_c$</strong>：若 $U_{CE} \gt U_{CES}$ 则放大成立；若 $U_{CE} \le U_{CES}$（甚至为负）则放大失效，必已<strong>饱和</strong>，改取 $U_{CE} = U_{CES}$！",
                r"<strong>由三极对地电位反推管型/材料/电极：</strong>① 找出电位差为 $0.7\text{V}$（硅）或 $0.2\text{V}$（锗）的一对电极 → 必为 B 和 E；② 孤立极必为集电极 C；③ C 电位最高（$U_C \gt U_B \gt U_E$）为 NPN，C 电位最低（$U_E \gt U_B \gt U_C$）为 PNP，基极 B 永远夹在中间！",
                r"<strong>光电三极管电流关系推导：</strong>当无光照射（暗状态）时，流过反偏集电结的是反向饱和电流 $I_{CBO}$，放大后暗电流为 $I_{\text{暗}} = I_{CEO} = (1+\beta)I_{CBO}$；当受到照度 $E$ 照射产生光生电流 $I_\lambda$ 时，总集电极电流 $I_C = (1+\beta)(I_{CBO} + I_\lambda) \approx (1+\beta)I_\lambda$。",
            ],
        ),
        example(
            "经典例题：BJT 临界饱和计算与光电三极管光敏开关分析（光信课件高频组合）",
            r"（1）某 NPN 硅管共射电路：$V_{CC}=12\text{V}$，$R_c=2\text{k}\Omega$，$R_b=40\text{k}\Omega$，$\beta=60$，$U_{BE}=0.7\text{V}$，$U_{CES}=0.3\text{V}$。当基极输入直流电压 $u_i = 1.5\text{V}$ 与 $u_i = 6\text{V}$ 时，分别求管子状态与输出电压 $U_{CE}$。<br>（2）某光电三极管 $\beta = 80$，在特定光照下集电结原始光生电流 $I_\lambda = 25\,\mu\text{A}$（忽略暗电流），集电极经 $R_c = 2\text{k}\Omega$ 接 $V_{CC} = 10\text{V}$，发射极接地。求此时输出端（集电极）电位 $U_o$。",
            r"第（1）问老规矩“先假设放大，必验 $U_{CE}$”；第（2）问直接用光电三极管放大公式 $I_C = (1+\beta)I_\lambda$，算完照样校验有没有饱和！",
            [
                r"<strong>第（1）问：</strong>先算临界饱和电流 $I_{CS} = \frac{12-0.3}{2\text{k}} = 5.85\text{mA}$，临界基极电流 $I_{BS} = \frac{5.85\text{mA}}{60} = 97.5\,\mu\text{A}$。<br>• $u_i = 1.5\text{V}$ 时：$I_B = \frac{1.5-0.7}{40\text{k}} = 20\,\mu\text{A} \lt I_{BS}$ → <strong>放大区</strong>，$I_C = 60\times 20\,\mu\text{A} = 1.2\text{mA}$，$U_{CE} = 12 - 1.2\times 2 = 9.6\text{V}$。<br>• $u_i = 6\text{V}$ 时：$I_B = \frac{6-0.7}{40\text{k}} = 132.5\,\mu\text{A} \gt I_{BS}$（若强算 $U_{CE} = 12 - 7.95\times 2 = -3.9\text{V} \lt 0$ 不可能）→ <strong>饱和区</strong>，$U_{CE} = U_{CES} = 0.3\text{V}$！",
                r"<strong>第（2）问（光电三极管）：</strong><br>假设工作在放大区：$I_C = (1+\beta)I_\lambda = 81 \times 25\,\mu\text{A} = 2.025\text{mA}$。<br>算集电极电位：$U_o = V_{CC} - I_C R_c = 10 - 2.025\text{mA}\times 2\text{k}\Omega = 5.95\text{V} \gt U_{CES}$，假设成立！故 $U_o = 5.95\text{V}$。",
            ],
            r"若照度增强 3 倍使 $I_\lambda = 75\,\mu\text{A}$，则假想 $I_C = 81\times 75\,\mu\text{A} = 6.075\text{mA}$，假想 $U_o = 10 - 12.15 = -2.15\text{V} \lt 0$，光电三极管进入<strong>饱和状态</strong>，$U_o$ 降为 $\approx 0.3\text{V}$（从高电平翻转到低电平，这就是光电开关触发信号的原理！）。",
            tag="光信特色例题",
        ),
        warn(
            "易错细节与光电器件避坑",
            [
                r"<strong>光电二极管必须反偏，发光二极管（LED）必须正偏：</strong>千万别记混！光电二极管反偏时反向电流与光照强度成极好线性关系；LED 是电能变光能，必须正向导通（压降约 $1.5\sim 3.3\text{V}$，高于普通硅管 $0.7\text{V}$）！",
                r"<strong>光电三极管的放大系数是 $(1+\beta)$ 而不是 $\beta$：</strong>因为光生电流 $I_\lambda$ 产生在集电结内部，流进基区同时本身已穿过集电结，所以总电流是 $I_\lambda + \beta I_\lambda = (1+\beta)I_\lambda$！",
            ],
        ),
        tip(
            "姬清影 & 光信速记口诀",
            r"<strong>“发正集反才放大，算完电流必验压；发光正偏、光电反偏，光电三管无基脚，光流放大 $(1+\beta)$！”</strong>",
        ),
    ),
    _retag(AE_CH0_SECTIONS[3], "aeo-ch0-s4", "1.4 场效应管（JFET 与 MOSFET）", "核心对比"),
]

AEO_CH1_SECTIONS = [
    section(
        "aeo-ch1-s1",
        "2.1–2.2 放大电路构成原则与八大性能指标",
        "必考基础",
        intuition(
            r"零基础直觉：怎么给一台放大器打分？就像挑车看马力、油耗、百公里加速一样，放大器有“八大核心体检指标”！",
            [
                p(
                    r"放大的本质绝不是“凭空造能量”，而是<strong>用输入微弱信号控制直流电源 $V_{CC}$ 释放出更大、形状完全相似的能量</strong>。光信第 2 章课件特别强调：判断一个放大电路能不能工作，先看“不失真放大的三原则”（直流偏置合理、信号进得去、放大信号出得来），再看“八大动态性能指标”！"
                ),
            ],
        ),
        principle(
            "一、四种放大模型与八大核心性能指标全景表（光信 2.2 节课件必背）",
            [
                table(
                    ["指标名称", "定义式", "物理意义与工程追求方向"],
                    [
                        [
                            r"<strong>1. 四种放大倍数</strong>",
                            r"电压 $A_{uu}=\frac{\dot{U}_o}{\dot{U}_i}$，电流 $A_{ii}=\frac{\dot{I}_o}{\dot{I}_i}$<br>互阻 $A_{ui}=\frac{\dot{U}_o}{\dot{I}_i}$，互导 $A_{iu}=\frac{\dot{I}_o}{\dot{U}_i}$",
                            r"分别对应电压、电流、跨阻（光接收最常用！）、跨导四类放大器",
                        ],
                        [
                            r"<strong>2. 输入电阻 $R_i$</strong>",
                            r"$R_i = \frac{\dot{U}_i}{\dot{I}_i}$",
                            r"电压源输入要求 <strong>$R_i$ 越大越好</strong>（$R_i \gg R_s$ 少分压）；电流源输入要求 <strong>$R_i$ 越小越好</strong>（$R_i \ll R_s$ 全吸流）",
                        ],
                        [
                            r"<strong>3. 输出电阻 $R_o$</strong>",
                            r"$R_o = \left.\frac{\dot{U}_o}{\dot{I}_o}\right|_{\dot{U}_s=0,\; R_L=\infty}$",
                            r"稳压输出要求 <strong>$R_o$ 越小越好</strong>（带重负载不掉压）；恒流输出要求 <strong>$R_o$ 越大越好</strong>",
                        ],
                        [
                            r"<strong>4. 通频带 $f_{bw}$</strong>",
                            r"$f_{bw} = f_H - f_L \approx f_H$",
                            r"增益下降 $3\text{dB}$（$0.707$ 倍）之间的有效工作频率宽度，越宽能处理的信号越快",
                        ],
                        [
                            r"<strong>5. 非线性失真系数 $D$</strong>",
                            r"$D = \frac{\sqrt{U_{o2}^2 + U_{o3}^2 + \cdots}}{U_{o1}} \times 100\%$",
                            r"所有高次谐波有效值之和与基波 $U_{o1}$ 之比，越小波形越保真",
                        ],
                        [
                            r"<strong>6. 最大不失真输出电压 $U_{om}$</strong>",
                            r"$U_{om} = \frac{\min(U_{CEQ}-U_{CES},\; I_{CQ}R_L')}{\sqrt{2}}$",
                            r"超过此有效值即发生削顶/削底失真，衡量动态范围",
                        ],
                        [
                            r"<strong>7–8. 最大输出功率 $P_{om}$ 与效率 $\eta$</strong>",
                            r"$P_{om} = \frac{U_{om}^2}{R_L}$，$\eta = \frac{P_{om}}{P_V}$",
                            r"衡量带重负载的功率输出能力与电源能量利用率",
                        ],
                    ],
                ),
            ],
        ),
        derivation(
            r"信号源分压、负载分压与输出电阻实验测量法（$R_o = \frac{U_o' - U_o}{U_o} R_L$）推导",
            [
                r"<strong>1. 源电压放大倍数与带载能力联立式：</strong>把放大器看成一个二端口黑盒（输入电阻 $R_i$，输出端戴维南等效为空载电压 $A_{uo}\dot{U}_i$ 串联内阻 $R_o$）。<br>• 输入端分压：$\dot{U}_i = \frac{R_i}{R_s + R_i} \dot{U}_s$；<br>• 输出端带载分压：$\dot{U}_o = \frac{R_L}{R_o + R_L} (A_{uo} \dot{U}_i)$；<br>• 联立得总源增益：$$A_{us} = \frac{\dot{U}_o}{\dot{U}_s} = \frac{R_i}{R_s + R_i} \cdot A_{uo} \cdot \frac{R_L}{R_o + R_L}$$<br>一眼看清：想不损耗信号，<strong>电压放大器必须满足 $R_i \gg R_s$ 且 $R_o \ll R_L$！</strong>",
                r"<strong>2. 实验台如何只用示波器测出输出电阻 $R_o$？（必考实验计算！）</strong><br>先断开负载测得<strong>空载输出电压有效值 $U_o'$</strong>；再接上已知负载电阻 $R_L$ 测得<strong>带载输出电压有效值 $U_o$</strong>。由分压公式 $U_o = \frac{R_L}{R_o + R_L} U_o'$ 反解立刻得到：$$R_o = \left(\frac{U_o'}{U_o} - 1\right) R_L$$",
            ],
        ),
        example(
            "经典例题：由空载/带载实测电压反求 $R_i, R_o$ 与源电压增益（光信第 2 章课件必考题型）",
            r"用示波器测量某电压放大电路：信号源开路电压 $U_s = 10\text{mV}$、内阻 $R_s = 1\text{k}\Omega$，接入放大器输入端后测得输入端电压跌至 $U_i = 8\text{mV}$；此时输出端空载电压为 $U_o' = 2.0\text{V}$，接上负载电阻 $R_L = 3\text{k}\Omega$ 后，输出电压跌至 $U_o = 1.5\text{V}$。求：<br>（1）放大电路的输入电阻 $R_i$ 和输出电阻 $R_o$；<br>（2）带负载时的电压放大倍数 $A_u$ 和源电压放大倍数 $A_{us}$。",
            r"完全不用看内部电路图！直接对输入端和输出端各列一次电阻分压方程即可 20 秒秒解！",
            [
                r"<strong>步骤 1（输入端分压反求 $R_i$）：</strong><br>$U_i = \frac{R_i}{R_s + R_i} U_s \implies 8 = \frac{R_i}{1\text{k} + R_i} \times 10 \implies 0.8 + 0.8 R_i = R_i \implies R_i = 4\text{k}\Omega$。",
                r"<strong>步骤 2（输出端空载/带载对比反求 $R_o$）：</strong><br>$$R_o = \left(\frac{U_o'}{U_o} - 1\right) R_L = \left(\frac{2.0}{1.5} - 1\right) \times 3\text{k}\Omega = \frac{1}{3} \times 3\text{k}\Omega = 1\text{k}\Omega$$",
                r"<strong>步骤 3（算 $A_u$ 与 $A_{us}$）：</strong><br>$$A_u = \frac{U_o}{U_i} = \frac{1.5\text{V}}{8\text{mV}} = 187.5, \qquad A_{us} = \frac{U_o}{U_s} = \frac{1.5\text{V}}{10\text{mV}} = 150$$（核验：$A_{us} = \frac{R_i}{R_s+R_i}A_u = \frac{4}{5}\times 187.5 = 150$，完全一致！）",
            ],
            r"注意：如果题目反问“输出电阻 $R_o$ 随不随负载 $R_L$ 变化？”——<strong>不随！</strong>$R_o$ 是放大器自身固有内阻，换一个 $R_L = 1\text{k}\Omega$ 时 $U_o$ 会变成 $2.0 \times \frac{1}{1+1} = 1.0\text{V}$，算出的 $R_o$ 依然恒等于 $1\text{k}\Omega$！",
            tag="课件必考实测题",
        ),
        warn(
            "放大电路构成三大常见排错点（能否放大判断题）",
            [
                r"<strong>电容接错位置导致“交流短路”或“直流截止”：</strong>若旁路电容直接并在了输入端对地、或耦合电容串联在直流偏置电阻与电源之间，信号或静态偏置直接瘫痪，不能放大！",
                r"<strong>直流电源极性接反：</strong>NPN 管必须用 $+V_{CC}$ 供电（保证发正集反），PNP 管必须用 $-V_{CC}$ 供电，接反立刻截止！",
                r"<strong>忘记区分“电压放大”和“功率放大”：</strong>所有放大电路都必须放大<strong>功率</strong>（$A_p \gt 1$），但射极跟随器电压增益 $A_u \lt 1$，共基电路电流增益 $A_i \lt 1$！",
            ],
        ),
        tip(
            "速记口诀",
            r"<strong>“电压放大高入低出，电流放大低入高出；测 $R_o$ 用空载减带载除以带载乘 $R_L$；放大三查：偏置对、信能进、出不断！”</strong>",
        ),
    ),
    _combine(
        [
            ("模块一：图解法、交直流负载线与“截顶饱底”非线性失真", AE_CH1_SECTIONS[1]),
            ("模块二：简化 $h$ 参数微变等效电路与动态指标完整推导", AE_CH1_SECTIONS[2]),
        ],
        "aeo-ch1-s2",
        "2.3 直/交流通路、图解法与简化 h 参数等效模型",
        "计算核心",
    ),
    _combine(
        [
            ("模块一：直/交流通路与分压式射极偏置稳 $Q$ 电路", AE_CH1_SECTIONS[0]),
            ("模块二：共射 / 共集（射随器）/ 共基三大组态全景对比", AE_CH1_SECTIONS[3]),
        ],
        "aeo-ch1-s3",
        "2.4–2.5 静态工作点稳定电路与共集/共基组态",
        "必考大题",
    ),
    section(
        "aeo-ch1-s4",
        "2.6–2.7 场效应管放大电路与派生电路（光信高频）",
        "高频考点",
        intuition(
            r"零基础直觉：为什么说场效应管（FET）放大电路比三极管（BJT）还要好算？",
            [
                p(
                    r"因为 FET 的栅极几乎不吃任何直流和交流电流（<strong>$i_G = 0$</strong>），画微变等效电路时输入侧直接<strong>开路</strong>，连 $r_{be}$ 都不用算！只需记住一个核心参数——<strong>跨导 $g_m$</strong>（把栅源电压 $\dot{U}_{gs}$ 翻译成漏极受控电流 $g_m \dot{U}_{gs}$），所有共源/共漏公式全都是 BJT 共射/共集把 $\frac{\beta}{r_{be}}$ 换成 $g_m$ 得到的！"
                ),
            ],
        ),
        principle(
            "一、FET 两大静态偏置电路对比 & 三种组态动态公式",
            [
                table(
                    ["FET 偏置电路", "直流栅源电压 $U_{GSQ}$ 方程", "适用器件范围（必考！）", "核心特点"],
                    [
                        [
                            r"<strong>自给偏压电路</strong>（栅极经 $R_g$ 接地，源极经 $R_s$ 接地）",
                            r"$U_G = 0,\; U_S = I_{DQ} R_s \implies$ <strong>$U_{GSQ} = -I_{DQ} R_s \lt 0$</strong>",
                            r"<strong>仅适用于需要负 $U_{GS}$ 的器件</strong>（N 沟道 JFET、N 沟道耗尽型 MOS）；<strong>绝不能用于增强型 NMOS！</strong>",
                            r"结构最简，靠 $R_s$ 产生直流负反馈稳 $Q$ 点",
                        ],
                        [
                            r"<strong>分压式偏置电路</strong>（$R_{g1}, R_{g2}$ 分压 + $R_{g3}$ + 源极 $R_s$）",
                            r"$U_G = \frac{R_{g2}}{R_{g1}+R_{g2}}V_{DD} \implies$ <strong>$U_{GSQ} = U_G - I_{DQ} R_s$</strong>",
                            r"<strong>通吃所有类型 FET</strong>（尤其增强型 NMOS 必用分压偏置保证 $U_{GSQ} \gt U_{GS(th)} \gt 0$！）",
                            r"$R_{g3}$ 串联在分压点与栅极之间，可把输入电阻 $R_i = R_{g3} + (R_{g1}\parallel R_{g2})$ 抬得极高！",
                        ],
                    ],
                ),
                formula(
                    "共源（CS）与共漏（CD）动态指标公式 & 2.7 派生电路三大要点",
                    [
                        ul(
                            [
                                r"<strong>共源放大电路（CS，对应共射）：</strong>$A_u = -g_m(R_d \parallel R_L)$（若源极电阻 $R_s$ 未旁路，则 $A_u = -\frac{g_m R_L'}{1 + g_m R_s}$），$R_i = R_{g3} + R_{g1}\parallel R_{g2}$，$R_o = R_d$。",
                                r"<strong>共漏放大电路（CD / 源极跟随器，对应共集）：</strong>$A_u = \frac{g_m R_L'}{1 + g_m R_L'} \approx 1$（同相），$R_i$ 极大，$R_o = R_s \parallel \frac{1}{g_m}$（极低！）。",
                                r"<strong>派生电路 1（复合管 / 达林顿管）：</strong>总 $\beta \approx \beta_1 \beta_2$，等效管型由<strong>第一只管子 $T_1$</strong> 决定，两管连接必须电流自洽。",
                                r"<strong>派生电路 2（共射-共基级联 Cascode）：</strong>第一级共射提供增益，第二级共基输入电阻极低（使第一级 $|A_{u1}|\approx 1$，<strong>彻底消除密勒效应</strong>）同时承担总增益 → 兼具高增益与超宽高频带！",
                                r"<strong>派生电路 3（共集-共基级联）：</strong>高输入电阻 + 超宽频带 + 同相高增益！",
                            ]
                        ),
                    ],
                ),
            ],
        ),
        derivation(
            r"一步步推导共漏（源极跟随器）的输出电阻 $R_o = R_s \parallel \frac{1}{g_m}$",
            [
                r"画微变等效电路：令输入源 $\dot{U}_s = 0$（栅极交流接地 $\dot{U}_g = 0$），断开外部负载 $R_L$。",
                r"在源极输出端加测试电压 $\dot{U}_t$，求流入测试电流 $\dot{I}_t$。此时栅源电压 $\dot{U}_{gs} = \dot{U}_g - \dot{U}_s = 0 - \dot{U}_t = -\dot{U}_t$！",
                r"受控源电流方向由漏极（交流地）流向源极，大小为 $g_m \dot{U}_{gs} = -g_m \dot{U}_t$，即<strong>有 $+g_m \dot{U}_t$ 的电流从源极流向管内（漏极交流地）！</strong>",
                r"对源极节点列 KCL：测试电流分成两股——流经 $R_s$ 到地（$\frac{\dot{U}_t}{R_s}$）和流进受控源支路（$g_m \dot{U}_t$）：$$\dot{I}_t = \frac{\dot{U}_t}{R_s} + g_m \dot{U}_t = \dot{U}_t\left(\frac{1}{R_s} + g_m\right)$$",
                r"立刻得输出电阻：$$R_o = \frac{\dot{U}_t}{\dot{I}_t} = R_s \parallel \frac{1}{g_m}$$（例如 $g_m = 5\text{mS} \Rightarrow \frac{1}{g_m} = 200\,\Omega$，输出电阻极低！）。",
            ],
        ),
        example(
            "经典例题：分压式偏置增强型 NMOS 共源放大电路静/动态全算",
            r"分压式共源放大电路：$V_{DD} = 15\text{V}$，$R_{g1} = 200\text{k}\Omega$，$R_{g2} = 100\text{k}\Omega$，$R_{g3} = 1\text{M}\Omega$，$R_d = 3\text{k}\Omega$，$R_s = 1\text{k}\Omega$（并联大旁路电容 $C_s$），负载 $R_L = 3\text{k}\Omega$。NMOS 管开启电压 $U_{GS(th)} = 2\text{V}$，$K_n = 0.5\text{mA/V}^2$。<br>（1）求静态工作点 $I_{DQ}, U_{GSQ}, U_{DSQ}$ 并校验是否处于恒流区；<br>（2）求跨导 $g_m$ 及动态指标 $A_u, R_i, R_o$。",
            r"先算栅压 $U_G$（因 $i_G=0$，分压绝对精准，连戴维南都不用近似！）→ 联立 $U_{GSQ} = U_G - I_{DQ}R_s$ 与抛物线方程 $I_{DQ} = K_n(U_{GSQ}-U_{GS(th)})^2$ 解一元二次方程（舍去 $U_{GSQ}\lt U_{GS(th)}$ 的假根！）→ 校验 $U_{DSQ} \ge U_{GSQ}-U_{GS(th)}$！",
            [
                r"<strong>步骤 1（求栅压与联立解 $Q$ 点）：</strong><br>$U_G = \frac{100}{200+100}\times 15 = 5\text{V}$；于是 $U_{GSQ} = 5 - 1\cdot I_{DQ}$（单位：$\text{V}, \text{mA}$）。<br>代入恒流区转移方程 $I_{DQ} = 0.5(U_{GSQ} - 2)^2$：<br>$$I_{DQ} = 0.5(3 - I_{DQ})^2 \implies 2 I_{DQ} = 9 - 6 I_{DQ} + I_{DQ}^2 \implies I_{DQ}^2 - 8 I_{DQ} + 9 = 0$$<br>解得 $I_{DQ} = 4 \pm \sqrt{7}$：$I_1 \approx 6.65\text{mA}$（对应 $U_{GS}=-1.65\text{V} \lt 2\text{V}$，<strong>舍去！</strong>）；$I_2 \approx 1.35\text{mA}$（对应 $U_{GSQ} = 5 - 1.35 = 3.65\text{V} \gt 2\text{V}$，<strong>合理！</strong>）。",
                r"<strong>步骤 2（校验恒流区）：</strong><br>$U_{DSQ} = V_{DD} - I_{DQ}(R_d + R_s) = 15 - 1.35\times 4 = 9.6\text{V}$。<br>比较 $U_{GSQ} - U_{GS(th)} = 3.65 - 2 = 1.65\text{V}$，因 $9.6\text{V} \ge 1.65\text{V}$，<strong>恒流区成立！</strong>",
                r"<strong>步骤 3（算 $g_m$ 与 $A_u, R_i, R_o$）：</strong><br>$$g_m = 2K_n(U_{GSQ}-U_{GS(th)}) = 2\times 0.5\times (3.65-2) = 1.65\text{mS}$$<br>$R_L' = R_d \parallel R_L = 1.5\text{k}\Omega$，故：<br>$$A_u = -g_m R_L' = -1.65\text{mS}\times 1.5\text{k}\Omega = -2.48$$<br>$$R_i = R_{g3} + (R_{g1}\parallel R_{g2}) = 1000\text{k} + 66.7\text{k} \approx 1.07\text{M}\Omega, \qquad R_o = R_d = 3\text{k}\Omega$$",
            ],
            r"核验超级易错点：解 FET 一元二次静态方程永远会冒出<strong>两个正根</strong>，绝不能乱选！必须把两个根都代回算 $U_{GSQ}$，<strong>唯一满足导通条件（增强型 NMOS 为 $U_{GSQ} \gt U_{GS(th)}$；耗尽型/JFET 为 $U_{GSQ} \gt U_{GS(off)}$）的才是真根！</strong>",
            tag="FET 压轴计算",
        ),
        warn(
            "FET 放大与派生电路避坑",
            [
                r"<strong>增强型 NMOS 用自给偏压电路必截止：</strong>自给偏压产生的是负 $U_{GS}$，而增强型 NMOS 需要正 $U_{GS} \gt U_{GS(th)} \gt 0$，一接上去直接彻底截止！",
                r"<strong>忽略 $R_{g3}$ 误把 $R_i$ 算成 $R_{g1}\parallel R_{g2}$：</strong>因为栅极开路，输入电流必须先串过 $R_{g3}$ 再经 $R_{g1}\parallel R_{g2}$ 到地，所以是<strong>串联相加</strong> $R_{g3} + (R_{g1}\parallel R_{g2})$！",
            ],
        ),
        tip(
            "速记口诀",
            r"<strong>“自给偏压负栅压，增强 MOS 必分压；二次方程出双根，必验栅压去假根；共源反相负 $g_m R_L'$，共漏输出 $R_s$ 并 $1/g_m$！”</strong>",
        ),
    ),
]

AEO_CH2_SECTIONS = [
    _retag(AE_CH2_SECTIONS[0], "aeo-ch2-s1", "3.1 多级放大电路耦合方式与动态分析", "必考基础"),
    _combine(
        [
            ("模块一：长尾差分放大电路抑制零漂与差模/共模半边等效", AE_CH2_SECTIONS[1]),
            ("模块二：差分放大四种接法全景表与共模抑制比 $K_{CMR}$", AE_CH2_SECTIONS[2]),
            ("模块三：集成运放互补对称输出级与交越失真消除", AE_CH7_SECTIONS[0]),
        ],
        "aeo-ch2-s2",
        "3.2 零点漂移、长尾差分放大与互补输出级",
        "必考大题",
    ),
    section(
        "aeo-ch2-s3",
        "3.3 集成运放中的五大电流源与有源负载（光信高频）",
        "光信高频",
        intuition(
            r"零基础直觉：同样是恒流源，为什么集成运放里竟要设计出“镜像、比例、微电流、加射随、威尔逊”五种之多？",
            [
                p(
                    r"在指甲盖大小的芯片上，<strong>电阻既占地方又不准，三极管反而极便宜极精准</strong>！最简单的镜像电流源有两个软肋：① 要造 $20\,\mu\text{A}$ 微电流就得焊一只 $500\text{k}\Omega$ 的巨型电阻，芯片放不下 → 于是发明<strong>微电流源</strong>；② 镜像源误差项 $\frac{2}{\beta}$ 在 $\beta$ 较小时精度不够、交流输出内阻也不够高 → 于是发明<strong>加射随器镜像源</strong>与<strong>威尔逊（Wilson）电流源</strong>，把误差压到 $\frac{2}{\beta^2}$、把交流内阻飙升 $\beta$ 倍！"
                ),
            ],
        ),
        principle(
            "一、集成运放五大经典电流源全景对比表（光信第 3 章课件必背！）",
            [
                table(
                    ["电流源类型", "核心输出电流表达式", "精度与输出内阻 $r_o$", "核心优势与典型场景"],
                    [
                        [
                            r"<strong>1. 镜像电流源</strong>",
                            r"$I_O = \frac{\beta}{\beta+2} I_R \approx I_R$",
                            r"误差 $\approx \frac{2}{\beta}$，$r_o = r_{ce2}$",
                            r"结构最简（2 管 1 阻），多路镜像只需再并接输出管即可",
                        ],
                        [
                            r"<strong>2. 比例电流源</strong>",
                            r"$I_O \approx \frac{R_{e0}}{R_{e1}} I_R$（两管射极串电阻）",
                            r"$r_o$ 因射极负反馈显著提高",
                            r"靠两只小电阻比值按比例放大或缩小电流，热稳定性极佳",
                        ],
                        [
                            r"<strong>3. 微电流源</strong>",
                            r"$I_O R_{e1} = U_T \ln\frac{I_R}{I_O}$",
                            r"$r_o$ 极高（射极负反馈）",
                            r"<strong>只需几 $\text{k}\Omega$ 小电阻即可造出几 $\mu\text{A}$ 微弱恒流</strong>，专供输入级偏置！",
                        ],
                        [
                            r"<strong>4. 加射随器的镜像电流源</strong>",
                            r"$I_O = \frac{I_R}{1 + \frac{2}{\beta(\beta+1)}} \approx I_R$",
                            r"误差暴降至 $\frac{2}{\beta^2}$！",
                            r"用射随器 $T_3$ 提供两管基极电流，让 $I_R$ 几乎零分流损耗！",
                        ],
                        [
                            r"<strong>5. 威尔逊（Wilson）电流源</strong>",
                            r"$I_O = \frac{I_R}{1 + \frac{2}{\beta(\beta+2)}} \approx I_R$",
                            r"误差 $\frac{2}{\beta^2}$ 且 <strong>$r_o \approx \frac{\beta}{2} r_{ce}$ 飙升几十倍！</strong>",
                            r"3 管深度电流负反馈结构，兼具超高精度与超高交流输出内阻！",
                        ],
                    ],
                ),
                p(
                    r"<strong>有源负载（Active Load）的惊人威力：</strong>在单管共射或差分放大电路的集电极，用一只<strong>PNP 恒流源替代集电极电阻 $R_c$</strong>！由于恒流源直流压降只需 $1\sim 2\text{V}$、交流等效电阻却高达 $r_{ce} \sim 100\text{k}\Omega$ 以上，单级电压增益立刻从几十倍暴涨至 <strong>$A_u = -\beta \frac{r_{ce1}\parallel r_{ce2}}{r_{be}} \sim -2000$ 倍</strong>！更妙的是，用镜像电流源作差分级有源负载还能把<strong>双端信号无损转为单端输出（$A_{ud}$ 不减半！）</strong>！"
                ),
            ],
        ),
        derivation(
            r"微电流源对数方程 $I_O R_{e1} = U_T \ln\frac{I_R}{I_O}$ 一步步推导",
            [
                r"微电流源是在普通镜像电流源基础上，在输出管 $T_1$ 的发射极串联一只小电阻 $R_{e1}$，基准管 $T_0$ 发射极直接接地。",
                r"两管基极接在一起（同电位 $U_B$），由发射极回路 KVL 立刻得：$U_{BE0} = U_{BE1} + I_{E1} R_{e1} \approx U_{BE1} + I_O R_{e1}$，故：$$I_O R_{e1} = U_{BE0} - U_{BE1}$$",
                r"由 PN 结指数方程 $I_C \approx I_S e^{U_{BE}/U_T}$ 取对数反解出 $U_{BE} = U_T \ln\frac{I_C}{I_S}$。两管在同片芯片上对称（$I_{S0}=I_{S1}$），相减消去 $I_S$：$$U_{BE0} - U_{BE1} = U_T\left(\ln\frac{I_R}{I_S} - \ln\frac{I_O}{I_S}\right) = U_T \ln\frac{I_R}{I_O}$$",
                r"两式联立彻底得证：$$I_O R_{e1} = U_T \ln\frac{I_R}{I_O} \implies R_{e1} = \frac{U_T}{I_O}\ln\frac{I_R}{I_O}$$",
            ],
        ),
        example(
            "经典例题：微电流源电阻设计 & 差分有源负载增益估算（光信第 3 章必考题）",
            r"（1）在微电流源电路中，设基准电流 $I_R = 1\text{mA}$，要求输出微弱恒定电流 $I_O = 10\,\mu\text{A}$（常温 $U_T = 26\text{mV}$，$\ln 100 \approx 4.605$）。求发射极小电阻 $R_{e1}$ 只需多大？对比如果直接用电阻产生 $10\,\mu\text{A}$（$V_{CC}=12\text{V}$）需要多大电阻？<br>（2）在某镜像电流源中，若 $\beta = 20$，普通镜像源与威尔逊电流源的输出电流相对误差各是多少？",
            r"直接套微电流源方程 $R_{e1} = \frac{U_T}{I_O}\ln\frac{I_R}{I_O}$ 和两种电流源误差公式 $\frac{2}{\beta+2}$ vs $\frac{2}{\beta(\beta+2)}$！",
            [
                r"<strong>第（1）问（微电流源神奇省面积验证）：</strong><br>$$R_{e1} = \frac{26\text{mV}}{0.01\text{mA}}\ln\frac{1\text{mA}}{0.01\text{mA}} = 2.6\text{k}\Omega \times \ln 100 \approx 2.6 \times 4.605 \approx 12.0\text{k}\Omega$$<br>如果直接用普通电阻在 $12\text{V}$ 电源下限流出 $10\,\mu\text{A}$，需要 $R = \frac{12-0.7}{10\,\mu\text{A}} = 1.13\text{M}\Omega$（芯片里根本放不下！）——微电流源只用 $12\text{k}\Omega$ 就搞定了，电阻缩小近 <strong>100 倍</strong>！",
                r"<strong>第（2）问（误差对比）：</strong><br>• 普通镜像电流源：$\frac{I_O}{I_R} = \frac{20}{22} \approx 90.9\%$，误差高达 <strong>$-9.1\%$</strong>！<br>• 威尔逊电流源：$\frac{I_O}{I_R} = \frac{1}{1 + \frac{2}{20\times 22}} = \frac{440}{442} \approx 99.55\%$，误差暴降至 <strong>$-0.45\%$</strong>（精度提高 20 倍！）。",
            ],
            r"记住这个核心工程结论：集成运放的输入级需要极小静态电流（提高输入电阻、降噪），所以输入级尾电流源常选<strong>微电流源</strong>；中间级为了单级做出数千倍增益，常选<strong>电流源有源负载</strong>！",
            tag="光信核心设计题",
        ),
        warn(
            "电流源与有源负载常见考场误区",
            [
                r"<strong>千万别忘了有源负载差分电路的单端增益不减半：</strong>普通长尾差分单端输出会损失一半差模增益；但用<strong>镜像电流源作有源负载</strong>时，左管的信号电流被镜像翻折叠加到了右管输出节点，<strong>单端输出增益直接等于双端输出的两倍！</strong>",
                r"<strong>微电流源电阻 $R_{e1}$ 只加在输出管 $T_1$ 射极，基准管 $T_0$ 射极不加：</strong>如果两管都加电阻，那就变成了<strong>比例电流源</strong>！",
            ],
        ),
        tip(
            "速记口诀",
            r"<strong>“镜像简、比例缩、微流小阻造微安；射随降差二除方，威尔逊高阻精度王；恒流作负载，单级增益飙上天！”</strong>",
        ),
    ),
]

AEO_CH3_SECTIONS = [
    _combine(
        [
            ("模块一：反馈概念、交/直流反馈与瞬时极性法判正负", AE_CH4_SECTIONS[0]),
            ("模块二：四种交流负反馈组态（压/流、串/并）精准判别", AE_CH4_SECTIONS[1]),
        ],
        "aeo-ch3-s1",
        "4.1–4.2 反馈判别法与四种基本组态",
        "必考大题",
    ),
    _retag(AE_CH4_SECTIONS[3], "aeo-ch3-s2", "4.3–4.4 方块图、反馈深度与深度负反馈估算", "必考计算"),
    _retag(AE_CH4_SECTIONS[2], "aeo-ch3-s3", "4.5–4.6 性能影响、引入原则与自激振荡稳定性", "易错排雷"),
]
