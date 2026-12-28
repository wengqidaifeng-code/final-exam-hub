#!/usr/bin/env python3
"""
Merge the 14 missing blue-circle homework problems, 6 high-yield flashcards,
and updated counts from `模电期末复习手册.html` into
`public/data/subjects/analog-electronics.json` (idempotent, preserves all
existing 108 questions and their Bilibili video metadata).
"""

from __future__ import annotations

import json
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
AE_PATH = ROOT / "public" / "data" / "subjects" / "analog-electronics.json"

NEW_QUESTIONS = [
    {
        "id": "ae-hb-1",
        "ch": 0,
        "chCode": "第1章",
        "paper": "HW-BLUE",
        "paperLabel": "蓝圈重点作业",
        "origType": "计算题",
        "t": "电路分析题",
        "w": 10,
        "ex": "复习手册必考 · 三极管临界饱和",
        "img": ["./images/analog-electronics/ae_hb_ch1_selftest_5.png"],
        "q": "（第1章自测题五 T1.5）电路如【图1】所示，已知 $V_{BB}=2\\text{V}$，$R_b=50\\text{k}\\Omega$，$R_c=5\\text{k}\\Omega$，$V_{CC}=15\\text{V}$，$\\beta=100$，$U_{BE}=0.7\\text{V}$（临界饱和取 $U_{CES}=U_{BE}=0.7\\text{V}$）。\n(1) 当 $R_b=50\\text{k}\\Omega$ 时，求输出电压 $U_o$；\n(2) 求三极管 $T$ 刚好进入临界饱和时的基极电阻 $R_b$。",
        "o": [],
        "a": [],
        "ans": "(1) 先假设三极管处于放大区：\n$$I_B = \\frac{V_{BB}-U_{BE}}{R_b} = \\frac{2-0.7}{50\\text{k}\\Omega} = 26\\mu\\text{A}$$\n$$I_C = \\beta I_B = 100 \\times 26\\mu\\text{A} = 2.6\\text{mA}$$\n$$U_{CE} = V_{CC} - I_C R_c = 15 - 2.6\\text{mA} \\times 5\\text{k}\\Omega = 2\\text{V} > U_{BE} = 0.7\\text{V}$$\n放大假设成立，故输出电压 $U_o = U_{CE} = 2\\text{V}$。\n\n(2) 临界饱和时取 $U_{CE} = U_{CES} = U_{BE} = 0.7\\text{V}$：\n$$I_{CS} = \\frac{V_{CC}-U_{CES}}{R_c} = \\frac{15-0.7}{5\\text{k}\\Omega} = 2.86\\text{mA}$$\n$$I_{BS} = \\frac{I_{CS}}{\\beta} = \\frac{2.86\\text{mA}}{100} = 28.6\\mu\\text{A}$$\n$$R_b = \\frac{V_{BB}-U_{BE}}{I_{BS}} = \\frac{2-0.7}{28.6\\mu\\text{A}} \\approx 45.5\\text{k}\\Omega$$",
        "key": "先假设放大算 $U_{CE}$ 验证；临界饱和用 $U_{CE}=U_{CES}$ 反推 $I_{CS}\\to I_{BS}\\to R_b$",
        "walk": {
            "title": "三极管临界饱和计算三步法",
            "lines": [
                ["假设放大：$I_B=26\\mu\\text{A},\\; I_C=2.6\\text{mA}$", "先用基极回路求 $I_B$，乘 $\\beta$ 得 $I_C$。"],
                ["校核集射压降：$U_{CE}=15-2.6\\times 5=2\\text{V}>0.7\\text{V}$", "满足放大区条件，故 $U_o=2\\text{V}$。"],
                ["临界饱和反推：$I_{CS}=2.86\\text{mA}\\Rightarrow I_{BS}=28.6\\mu\\text{A}\\Rightarrow R_b\\approx 45.5\\text{k}\\Omega$", "以题给饱和压降 $U_{CES}$ 为准（本题取 $0.7\\text{V}$，若题给 $0.5\\text{V}$ 则代 $0.5\\text{V}$）。"],
            ],
        },
    },
    {
        "id": "ae-hb-2",
        "ch": 0,
        "chCode": "第1章",
        "paper": "HW-BLUE",
        "paperLabel": "蓝圈重点作业",
        "origType": "波形分析题",
        "t": "电路分析题",
        "w": 8,
        "img": ["./images/analog-electronics/ae_hb_ch1_1_2.png"],
        "q": "（习题 1.2）二极管电路如【图1】所示，设输入电压 $u_i = 10\\sin\\omega t\\;(\\text{V})$，二极管正向压降忽略不计（理想模型）。试分析并写出输出电压 $u_o(t)$ 的表达式及波形特征。",
        "o": [],
        "a": [],
        "ans": "按理想二极管模型分段分析：\n(1) 当 $u_i > 0$（正半周）时：二极管正偏导通，相当于短路，故 $u_o = u_i = 10\\sin\\omega t\\;(\\text{V})$；\n(2) 当 $u_i < 0$（负半周）时：二极管反偏截止，相当于开路，负载电阻无电流，故 $u_o = 0$。\n\n波形特征：正半周完整保留（峰值 $10\\text{V}$），负半周全部削平为 $0$，构成典型的半波整流波形。",
        "key": "理想二极管模型：正偏导通压降 $0\\text{V}$（短路），反偏截止（开路）",
    },
    {
        "id": "ae-hb-3",
        "ch": 0,
        "chCode": "第1章",
        "paper": "HW-BLUE",
        "paperLabel": "蓝圈重点作业",
        "origType": "计算题",
        "t": "电路分析题",
        "w": 10,
        "ex": "复习手册必考 · 三极管三态判别",
        "img": ["./images/analog-electronics/ae_hb_ch1_1_10.png"],
        "q": "（习题 1.10）NPN 晶体管电路如【图1】所示，已知 $V_{CC}=12\\text{V}$，$R_c=1\\text{k}\\Omega$，$R_b=5\\text{k}\\Omega$，$U_{BE}=0.7\\text{V}$，$\\beta=50$。试分别分析输入电压 $u_i = 0\\text{V}$、$1\\text{V}$、$3\\text{V}$ 时晶体管的工作状态及输出电压 $U_o$。",
        "o": [],
        "a": [],
        "ans": "先计算临界饱和基极电流作为对照（取 $U_{CES}\\approx 0.7\\text{V}$）：$I_{BS}=\\frac{V_{CC}-U_{CES}}{\\beta R_c}=\\frac{12-0.7}{50\\times 1\\text{k}\\Omega}=0.226\\text{mA}$。\n\n(1) 当 $u_i=0\\text{V}$ 时：发射结零偏（$U_{BE}=0<0.5\\text{V}$），管子**截止**，$I_B=I_C=0$，故 $U_o = V_{CC} = 12\\text{V}$。\n(2) 当 $u_i=1\\text{V}$ 时：先假设放大，\n$$I_B = \\frac{1-0.7}{5\\text{k}\\Omega} = 60\\mu\\text{A},\\quad I_C = 50\\times 60\\mu\\text{A} = 3\\text{mA},\\quad U_{CE} = 12 - 3\\text{mA}\\times 1\\text{k}\\Omega = 9\\text{V} > 0.7\\text{V}$$\n假设成立，管子处于**放大区**，$U_o = 9\\text{V}$。\n(3) 当 $u_i=3\\text{V}$ 时：若假设放大，\n$$I_B = \\frac{3-0.7}{5\\text{k}\\Omega} = 0.46\\text{mA} > I_{BS}(0.226\\text{mA})$$\n（直接算 $U_{CE}=12-23=-11\\text{V}<0$ 不可能），故管子进入**饱和区**，输出电压 $U_o \\approx U_{CES} \\approx 0.7\\text{V}$（若按 $0.3\\text{V}$ 口径约 $0.3\\text{V}$）。",
        "key": "三极管判断固定三连：先假设放大 → 算 $I_C, U_{CE}$ → 若 $U_{CE}\\le U_{CES}$ 则必饱和",
        "walk": {
            "title": "三极管截止/放大/饱和三态判定模板",
            "lines": [
                ["$u_i=0\\text{V}$：发射结不导通 → 截止，$U_o=V_{CC}=12\\text{V}$", "截止区 $I_C=0$，集电极无压降。"],
                ["$u_i=1\\text{V}$：$I_B=60\\mu\\text{A}, I_C=3\\text{mA}, U_{CE}=9\\text{V}>0.7\\text{V}$ → 放大", "算完 $I_C$ 必须验证 $U_{CE}$！"],
                ["$u_i=3\\text{V}$：$I_B=0.46\\text{mA}>I_{BS}=0.226\\text{mA}$ → 饱和，$U_o\\approx U_{CES}$", "算得 $U_{CE}$ 偏低或为负即证明已饱和。"],
            ],
        },
    },
    {
        "id": "ae-hb-4",
        "ch": 1,
        "chCode": "第2章",
        "paper": "HW-BLUE",
        "paperLabel": "蓝圈重点作业",
        "origType": "计算题",
        "t": "电路分析题",
        "w": 12,
        "ex": "复习手册必考 · 直接耦合图解法与最大不失真输出",
        "img": ["./images/analog-electronics/ae_hb_ch2_2_4.png"],
        "q": "（习题 2.4）电路及输出特性曲线如【图1】所示，已知 $U_{BE}=0.7\\text{V}$。试分别求 $R_L=\\infty$（空载）和 $R_L=3\\text{k}\\Omega$（直接耦合带载）时的静态工作点 $Q$ 及最大不失真输出电压有效值 $U_{om}$。",
        "o": [],
        "a": [],
        "ans": "基极回路静态电流在两种情况下相同：\n$$I_{BQ} = \\frac{V_{BB}-U_{BE}}{R_b} = \\frac{1-0.7}{15\\text{k}\\Omega} = 20\\mu\\text{A}$$\n\n(1) 当 $R_L = \\infty$（空载）时：\n直流负载线由 $V_{CC}=12\\text{V}$、$R_c=3\\text{k}\\Omega$ 确定，与 $I_B=20\\mu\\text{A}$ 曲线交得静态工作点 $Q(20\\mu\\text{A},\\; 2\\text{mA},\\; 6\\text{V})$。\n最大不失真电压峰值 $U_{om\\text{(peak)}} \\approx \\min(U_{CEQ}-U_{CES},\\; V_{CC}-U_{CEQ}) \\approx 6 - 0.7 = 5.3\\text{V}$，\n有效值 $U_{om} = \\frac{5.3}{\\sqrt{2}} \\approx 3.75\\text{V}$。\n\n(2) 当 $R_L = 3\\text{k}\\Omega$ 时（注意：$R_L$ 直接接在集电极，**无隔直电容**，会改变直流工作点！）：\n对集电极做戴维南等效：\n$$R_c' = R_c \\parallel R_L = 3\\text{k}\\Omega \\parallel 3\\text{k}\\Omega = 1.5\\text{k}\\Omega,\\quad V_{CC}' = \\frac{R_L}{R_c+R_L}V_{CC} = 6\\text{V}$$\n此时 $I_{CQ}=2\\text{mA}$，$U_{CEQ}=V_{CC}'-I_{CQ}R_c'=6-2\\times 1.5=3\\text{V}$，即 $Q(20\\mu\\text{A},\\; 2\\text{mA},\\; 3\\text{V})$。\n最大不失真峰值 $\\approx 3 - 0.7 = 2.3\\text{V}$，有效值 $U_{om} = \\frac{2.3}{\\sqrt{2}} \\approx 1.63\\text{V}$。",
        "key": "无隔直电容时 $R_L$ 参与直流通路！必须先戴维南等效求 $V_{CC}'$ 与 $R_c'$ 再定 $Q$ 点；有效值别忘除以 $\\sqrt{2}$",
        "walk": {
            "title": "直接耦合图解法与戴维南等效避坑",
            "lines": [
                ["算 $I_{BQ}=\\frac{1-0.7}{15\\text{k}}=20\\mu\\text{A}$", "基极偏置支路不受集电极负载影响。"],
                ["空载 $R_L=\\infty$：$Q(20\\mu\\text{A},2\\text{mA},6\\text{V})$，$U_{om}=5.3/\\sqrt{2}\\approx 3.75\\text{V}$", "先取峰值受限于饱和/截止的较小值，再除以 $\\sqrt{2}$ 得有效值。"],
                ["带载 $R_L=3\\text{k}\\Omega$：先戴维南等效 $V_{CC}'=6\\text{V}, R_c'=1.5\\text{k}\\Omega$", "本题无输出耦合电容，绝不能误认为 $Q$ 点不变！"],
                ["得新 $Q(20\\mu\\text{A},2\\text{mA},3\\text{V})$，$U_{om}=2.3/\\sqrt{2}\\approx 1.63\\text{V}$", "有效值显著减小。"],
            ],
        },
    },
    {
        "id": "ae-hb-5",
        "ch": 1,
        "chCode": "第2章",
        "paper": "HW-BLUE",
        "paperLabel": "蓝圈重点作业",
        "origType": "计算题",
        "t": "电路分析题",
        "w": 12,
        "ex": "复习手册必考 · 直接耦合共射动态与静态",
        "img": ["./images/analog-electronics/ae_hb_ch2_2_7.png"],
        "q": "（习题 2.7）共射放大电路如【图1】所示，已知 $\\beta=80$，$r_{bb'}=100\\Omega$，$U_{BEQ}=0.7\\text{V}$。试分别计算 $R_L=\\infty$ 和 $R_L=3\\text{k}\\Omega$ 时的静态工作点 $Q$ 以及动态参数 $A_u$、$R_i$、$R_o$。",
        "o": [],
        "a": [],
        "ans": "(1) 基极静电流与微变输入电阻：\n直流通路中 $R_b=56\\text{k}\\Omega$ 接 $V_{CC}=15\\text{V}$，$R_s=3\\text{k}\\Omega$ 接地（流过分流电流）：\n$$I_{BQ} = \\frac{15-0.7}{56\\text{k}\\Omega} - \\frac{0.7}{3\\text{k}\\Omega} \\approx 255.4\\mu\\text{A} - 233.3\\mu\\text{A} \\approx 22\\mu\\text{A}$$\n$$I_{CQ} = \\beta I_{BQ} = 80 \\times 22\\mu\\text{A} = 1.76\\text{mA}$$\n$$r_{be} = r_{bb'} + (1+\\beta)\\frac{26\\text{mV}}{I_{EQ}} \\approx 100 + 81\\times\\frac{26}{1.78} \\approx 1.3\\text{k}\\Omega$$\n\n(2) 当 $R_L = \\infty$（空载）时：\n$$U_{CEQ} = V_{CC} - I_{CQ}R_c = 15 - 1.76\\text{mA}\\times 5\\text{k}\\Omega \\approx 6.2\\text{V}$$\n$$A_u = -\\frac{\\beta R_c}{r_{be}} \\approx -\\frac{80\\times 5}{1.3} \\approx -308,\\quad R_i = R_b \\parallel r_{be} \\approx 1.3\\text{k}\\Omega,\\quad R_o = R_c = 5\\text{k}\\Omega$$\n\n(3) 当 $R_L = 3\\text{k}\\Omega$（无隔直电容，直接耦合）时：\n戴维南等效得 $V_{CC}'=\\frac{3}{5+3}\\times 15=5.625\\text{V}$，$R_c'=5\\parallel 3=1.875\\text{k}\\Omega$，故：\n$$U_{CEQ} = 5.625 - 1.76\\times 1.875 \\approx 2.3\\text{V}$$\n$$A_u = -\\frac{\\beta (R_c\\parallel R_L)}{r_{be}} \\approx -\\frac{80\\times 1.875}{1.3} \\approx -115,\\quad R_i \\approx 1.3\\text{k}\\Omega,\\quad R_o = R_c = 5\\text{k}\\Omega$$",
        "key": "注意 $R_s$ 参与基极分流求 $I_{BQ}$；无隔直电容时 $R_L$ 改变 $U_{CEQ}$，$A_u$ 用 $R_c\\parallel R_L$ 而 $R_o$ 按教材口径仍为 $R_c$",
    },
    {
        "id": "ae-hb-6",
        "ch": 4,
        "chCode": "第5章",
        "paper": "HW-BLUE",
        "paperLabel": "蓝圈重点作业",
        "origType": "单选题",
        "t": "单选题",
        "w": 3,
        "q": "（习题 5.1）在放大电路中，为了“稳定静态工作点 $Q$、抑制温度漂移”与“稳定电压放大倍数、展宽通频带、改变输入输出电阻”，应当分别引入（　）。",
        "o": [
          "交流负反馈；直流负反馈",
          "直流负反馈；交流负反馈",
          "直流正反馈；交流负反馈",
          "交流正反馈；直流正反馈",
        ],
        "a": ["B"],
        "ans": "口诀：**静态 $Q$ 点与温漂看直流负反馈，动态增益、带宽、非线性失真与输入输出阻抗看交流负反馈**。同时注意开环表示无反馈通路、闭环表示有反馈通路，输入不变而净输入减小即为负反馈。",
        "key": "$Q$ 点/温漂 → 直流负反馈；增益/带宽/阻抗 → 交流负反馈",
    },
    {
        "id": "ae-hb-7",
        "ch": 4,
        "chCode": "第5章",
        "paper": "HW-BLUE",
        "paperLabel": "蓝圈重点作业",
        "origType": "填空题",
        "t": "填空题",
        "w": 4,
        "q": "（习题 5.2）在交流负反馈中：为了稳定输出电压并减小输出电阻，应引入____负反馈；为了稳定输出电流并增大输出电阻，应引入____负反馈；为了增大输入电阻，应引入____负反馈；为了减小输入电阻，应引入____负反馈。",
        "o": [],
        "a": ["电压", "电流", "串联", "并联"],
        "aliases": {
          "电压": ["电压反馈", "电压负反馈"],
          "电流": ["电流反馈", "电流负反馈"],
          "串联": ["串联反馈", "串联负反馈"],
          "并联": ["并联反馈", "并联负反馈"],
        },
        "ans": "牢记负反馈八字口诀：**串增并减 $R_i$，压降流升 $R_o$**。\n(1) 稳定输出电压、减小 $R_o$ → 电压负反馈；\n(2) 稳定输出电流、增大 $R_o$ → 电流负反馈；\n(3) 增大 $R_i$ → 串联负反馈；\n(4) 减小 $R_i$ → 并联负反馈。",
        "key": "八字铁律：串增并减 $R_i$，压降流升 $R_o$",
    },
    {
        "id": "ae-hb-8",
        "ch": 4,
        "chCode": "第5章",
        "paper": "HW-BLUE",
        "paperLabel": "蓝圈重点作业",
        "origType": "电路分析题",
        "t": "电路分析题",
        "w": 10,
        "img": ["./images/analog-electronics/ae_hb_ch5_5_4.jpg"],
        "q": "（习题 5.4）试判断【图1】所示图 P5.4(a)～(h) 各电路中是否引入了反馈？若引入了反馈，判断是直流反馈还是交流反馈，以及是正反馈还是负反馈。",
        "o": [],
        "a": [],
        "ans": "分析步骤：看直流通路（电容开路）与交流通路（电容短路）是否存在反馈通路，再用瞬时极性法判断极性。\n\n• **图 (a)**：仅引入**直流负反馈**（射极旁路电容对交流短路，无交流反馈）；\n• **图 (b)**：引入**交、直流正反馈**；\n• **图 (c)**：仅引入**直流负反馈**（电容旁路掉交流反馈，无交流反馈）；\n• **图 (d)、(e)、(f)、(g)、(h)**：均引入**交、直流负反馈**。",
        "key": "先看电容决定交/直流通路（旁路电容会切掉交流反馈），再用瞬时极性法判正负",
    },
    {
        "id": "ae-hb-9",
        "ch": 4,
        "chCode": "第5章",
        "paper": "HW-BLUE",
        "paperLabel": "蓝圈重点作业",
        "origType": "电路分析题",
        "t": "电路分析题",
        "w": 10,
        "ex": "复习手册必考 · 四大交流负反馈组态判别",
        "img": ["./images/analog-electronics/ae_hb_ch5_5_7.jpg"],
        "q": "（习题 5.7）试判断【图1】所示图 P5.5(a)、(b)、(e)、(f) 各电路中引入了哪种组态的交流负反馈（电压/电流、串联/并联）。",
        "o": [],
        "a": [],
        "ans": "逐图判别（输出短路判电压/电流，输入连接节点判串联/并联，瞬时极性确认负反馈）：\n\n• **图 (a)**：**电压并联负反馈**（反馈支路直接接在输出电压节点且回到输入同一节点）；\n• **图 (b)**：**电压串联负反馈**（输出端取电压信号，反馈到另一输入端构成串联比较）；\n• **图 (e)**：**电流并联负反馈**（取自输出回路电流采样电阻，与输入信号接于同一输入节点）；\n• **图 (f)**：**电流串联负反馈**（取自输出回路电流采样电阻，反馈至输入级另一输入端）。",
        "key": "输出接同节点=电压、接电流采样支路=电流；输入不同端=串联、同节点=并联",
    },
    {
        "id": "ae-hb-10",
        "ch": 4,
        "chCode": "第5章",
        "paper": "HW-BLUE",
        "paperLabel": "蓝圈重点作业",
        "origType": "计算题",
        "t": "电路分析题",
        "w": 12,
        "ex": "复习手册必考 · 深度负反馈估算 1/F",
        "img": ["./images/analog-electronics/ae_hb_ch5_5_7.jpg"],
        "q": "（习题 5.9）在深度负反馈条件下，分别估算【图1】所示图 P5.5(a)、(b)、(e)、(f) 四个电路的反馈系数 $F$ 与源电压放大倍数 $A_{usf}$。",
        "o": [],
        "a": [],
        "ans": "利用深度负反馈条件 $A_f \\approx \\frac{1}{F}$（串联反馈 $u_f\\approx u_i$，并联反馈 $i_f\\approx i_i$）：\n\n(a) **电压并联负反馈**：\n$$F_g = \\frac{i_f}{u_o} \\approx -\\frac{1}{R_f},\\quad A_{usf} = \\frac{u_o}{u_s} \\approx -\\frac{R_f}{R_s}$$\n\n(b) **电压串联负反馈**：\n$$F_u = \\frac{u_f}{u_o} = \\frac{R_1}{R_1+R_4},\\quad A_{usf} \\approx \\frac{1}{F_u} = 1 + \\frac{R_4}{R_1}$$\n\n(e) **电流并联负反馈**：\n$$F_i = \\frac{i_f}{i_o} = \\frac{R_2}{R_1+R_2},\\quad A_{usf} \\approx \\left(1+\\frac{R_1}{R_2}\\right)\\frac{R_4\\parallel R_L}{R_s}$$\n\n(f) **电流串联负反馈**：\n$$F_r = \\frac{u_f}{i_o} \\approx -\\frac{R_2 R_9}{R_2+R_4+R_9},\\quad A_{usf} \\approx -\\frac{R_2+R_4+R_9}{R_2 R_9}(R_7\\parallel R_8\\parallel R_L)$$",
        "key": "深度负反馈不必硬背公式：先判组态，再用 $F=\\text{反馈量}/\\text{输出量}$ 结合虚短/虚断现推",
    },
    {
        "id": "ae-hb-11",
        "ch": 5,
        "chCode": "第6章",
        "paper": "HW-BLUE",
        "paperLabel": "蓝圈重点作业",
        "origType": "计算题",
        "t": "电路分析题",
        "w": 10,
        "img": ["./images/analog-electronics/ae_hb_ch6_6_2.jpg"],
        "q": "（习题 6.2）电路如【图1】所示，理想运放 $A_1$ 构成反相比例电路（增益 $-10$），$A_2$ 构成同相比例电路（增益 $11$），两运放最大输出电压均为 $\\pm 14\\text{V}$。试分别计算输入 $u_i = 0.1\\text{V}$、$0.5\\text{V}$、$1.0\\text{V}$、$1.5\\text{V}$ 时的输出电压 $u_{o1}$ 与 $u_{o2}$。",
        "o": [],
        "a": [],
        "ans": "注意：$A_1$ 与 $A_2$ 并联接于同一输入 $u_i$，属于**两个独立运放**而非级联！线性区关系为 $u_{o1} = -10u_i$，$u_{o2} = 11u_i$，超出 $\\pm 14\\text{V}$ 时发生饱和限幅：\n\n$$\\begin{array}{c|cccc} u_i/\\text{V} & 0.1 & 0.5 & 1.0 & 1.5 \\\\ \\hline u_{o1}/\\text{V} & -1 & -5 & -10 & -14 \\\\ u_{o2}/\\text{V} & 1.1 & 5.5 & 11 & 14 \\end{array}$$\n\n易错点：当 $u_i=1.5\\text{V}$ 时，理论值分别为 $-15\\text{V}$ 与 $+16.5\\text{V}$，均超过最大输出幅度，必须限幅到 $-14\\text{V}$ 与 $+14\\text{V}$！",
        "key": "先看清并联独立 vs 级联，再“先按线性算、后按 $\\pm U_{OM}$ 限幅”",
    },
    {
        "id": "ae-hb-12",
        "ch": 5,
        "chCode": "第6章",
        "paper": "HW-BLUE",
        "paperLabel": "蓝圈重点作业",
        "origType": "计算题",
        "t": "电路分析题",
        "w": 12,
        "img": ["./images/analog-electronics/ae_hb_ch6_6_10.jpg"],
        "q": "（习题 6.10）多运放运算电路如【图1】所示，试分别推导图 P6.10(a)、(b)、(c) 三个电路的输出电压 $u_o$ 与各输入电压的运算关系式。",
        "o": [],
        "a": [],
        "ans": "利用理想运放虚短与虚断，逐级列写 KCL 方程：\n\n(a) **反相求和 + T 型反馈网络**：\nT 型网络等效反馈电阻 $R_{eq} = R_3 + R_4 + \\frac{R_3 R_4}{R_5}$，故：\n$$u_o = -\\left(R_3 + R_4 + \\frac{R_3 R_4}{R_5}\\right)\\left(\\frac{u_{I1}}{R_1} + \\frac{u_{I2}}{R_2}\\right)$$\n\n(b) **$A_1$ 同相比例 + $A_2$ 反相/同相综合**：\n$$u_o = -\\frac{R_5}{R_4}\\left(1+\\frac{R_3}{R_1}\\right)u_{I1} + \\left(1+\\frac{R_5}{R_4}\\right)u_{I2}$$\n（特别地，当 $R_1=R_3$ 且 $R_4=R_5$ 时化简为 $u_o = 2(u_{I2}-u_{I1})$。）\n\n(c) **$A_1\\sim A_3$ 电压跟随缓冲 + $A_4$ 求和**：\n前三级均为电压跟随器（$A_u=1$，提供极高输入电阻隔离），后级放大得：\n$$u_o = \\frac{R_4}{R_1}(u_{I1}+u_{I2}+u_{I3}) = 10(u_{I1}+u_{I2}+u_{I3})$$",
        "key": "多运放题逐级拆解；T 型网络牢记 $R_{eq}=R_3+R_4+\\frac{R_3R_4}{R_5}$；电压跟随器增益为 $1$",
    },
    {
        "id": "ae-hb-13",
        "ch": 5,
        "chCode": "第6章",
        "paper": "HW-BLUE",
        "paperLabel": "蓝圈重点作业",
        "origType": "计算题",
        "t": "电路分析题",
        "w": 10,
        "img": ["./images/analog-electronics/ae_hb_ch6_6_18.jpg"],
        "q": "（习题 6.18）含模拟乘法器（标尺系数 $k=0.1\\text{V}^{-1}$）的运算电路如【图1】所示，试分别推导图 P6.18(a) 和 (b) 的输入输出运算关系式。",
        "o": [],
        "a": [],
        "ans": "模拟乘法器核心公式：$u_M = k\\,u_X u_Y$（$k=0.1\\text{V}^{-1}$），结合运放虚短虚断求解：\n\n(a) **除法运算（乘法器置于负反馈环路）**：\n反馈端乘法器输出 $u_o' = k u_o u_{I3}$；对运放反相端列 KCL（虚地）：\n$$\\frac{u_{I1}}{R_1} + \\frac{u_{I2}}{R_2} + \\frac{k u_o u_{I3}}{R_3} = 0 \\implies u_o = -\\frac{R_3}{k u_{I3}}\\left(\\frac{u_{I1}}{R_1} + \\frac{u_{I2}}{R_2}\\right)$$\n\n(b) **三次多项式运算**：\n第一级乘法器输出 $k u_I^2$，第二级乘法器输出 $k(k u_I^2)u_I = k^2 u_I^3$，与 $u_I$ 一起送入反相求和电路：\n$$u_o = -\\frac{R_4}{R_1}u_I - \\frac{R_4}{R_2}k u_I^2 - \\frac{R_4}{R_3}k^2 u_I^3$$",
        "key": "乘法器置负反馈=除法/开方，置前向通路=平方/立方；注意平方带 $k$、立方带 $k^2$",
    },
    {
        "id": "ae-hb-14",
        "ch": 6,
        "chCode": "第7章",
        "paper": "HW-BLUE",
        "paperLabel": "蓝圈重点作业",
        "origType": "计算题",
        "t": "电路分析题",
        "w": 10,
        "ex": "复习手册必考 · 精密全波整流",
        "img": ["./images/analog-electronics/ae_hb_ch7_7_22.png"],
        "q": "（习题 7.22）精密全波整流电路如【图1】所示，试分别分析图 P7.22(a)、(b) 两个电路的输出电压 $u_o$ 与输入电压 $u_i$ 的关系式。",
        "o": [],
        "a": [],
        "ans": "按输入电压 $u_i$ 的正负半周分别判断导通二极管：\n\n(a) **图 P7.22(a)**：\n• 当 $u_i > 0$ 时：$D_1, D_2$ 导通，$D_3, D_4$ 截止，$A_1$ 构成电压跟随器，故 $u_o = u_i$；\n• 当 $u_i < 0$ 时：$D_3, D_4$ 导通，$D_1, D_2$ 截止，$A_1, A_2$ 构成增益为 $-1$ 的反相比例电路，故 $u_o = -u_i$。\n综上：**$u_o = |u_i|$**。\n\n(b) **图 P7.22(b)**：\n• 当 $u_i > 0$ 时：流过负载 $R_L$ 的电流 $i_L = \\frac{u_i}{R_1}$，输出 $u_o = \\frac{R_L}{R_1}u_i$；\n• 当 $u_i < 0$ 时：整流桥切换使流过 $R_L$ 电流方向保持一致，输出 $u_o = -\\frac{R_L}{R_1}u_i$。\n综上：**$u_o = \\frac{R_L}{R_1}|u_i|$**。",
        "key": "精密全波整流=绝对值电路 $u_o=|u_i|$；利用运放负反馈消除二极管 $0.7\\text{V}$ 死区压降",
    },
]

NEW_CARDS = [
    {
        "id": "fc37",
        "cat": "半导体器件与模型",
        "ask": "三极管工作区判别“固定三连”与临界饱和公式",
        "back": "① 先假设放大算 $I_B$ 与 $I_C=\\beta I_B$；\n② 必算 $U_{CE}=V_{CC}-I_CR_c$；\n③ 若 $U_{CE}\\le U_{CES}$ 则假设不成立，改判饱和（$I_{BS}=\\frac{V_{CC}-U_{CES}}{\\beta R_c}$）。",
        "tip": "不算 $U_{CE}$ 直接写“放大”是第 1 章头号扣分坑！",
    },
    {
        "id": "fc38",
        "cat": "基本放大与差分电路",
        "ask": "直接耦合（无隔直电容）接负载 $R_L$ 时 $Q$ 点怎么算？",
        "back": "必须先对集电极回路做**戴维南等效**：\n$V_{CC}'=\\frac{R_L}{R_c+R_L}V_{CC}$，$R_c'=R_c\\parallel R_L$\n再画直流负载线并计算 $U_{CEQ}=V_{CC}'-I_{CQ}R_c'$。",
        "tip": "习题 2.4 与 2.7 必考陷阱：有隔直电容时 $Q$ 点不变，无隔直电容时 $Q$ 点必变！",
    },
    {
        "id": "fc39",
        "cat": "频率响应与负反馈",
        "ask": "单管共射放大电路在 $f_L$、中频、$f_H$ 三处的相位是多少？",
        "back": "中频区：$-180^\\circ$；\n下限截止频率 $f_L$：$-135^\\circ$（超前 $+45^\\circ$）；\n上限截止频率 $f_H$：$-225^\\circ$（滞后 $-45^\\circ$）。",
        "tip": "两个 $-3\\text{dB}$ 截止频率处幅值均为中频的 $0.707$ 倍",
    },
    {
        "id": "fc40",
        "cat": "运放、振荡与功放稳压",
        "ask": "T 型反馈网络等效电阻 & 运放饱和限幅规则",
        "back": "T 型网络：$R_{eq}=R_3+R_4+\\frac{R_3R_4}{R_5}$（避免使用超大阻值电阻）；\n饱和限幅：先按线性公式算出理论 $u_o$，若 $|u_o|>U_{OM}$ 则钳位在 $\\pm U_{OM}$。",
        "tip": "习题 6.2/6.3/6.10 高频考点；先算再限幅，绝不跳过限幅检查",
    },
    {
        "id": "fc41",
        "cat": "运放、振荡与功放稳压",
        "ask": "模拟乘法器运算电路口诀（除法 / 平方 / 立方）",
        "back": "乘法器输出 $u_M = kXY$（常取 $k=0.1\\text{V}^{-1}$）：\n• 放在前向通路 → 实现平方（带 $k$）、立方（带 $k^2$）；\n• 放在运放负反馈环路 → 实现除法或开方。",
        "tip": "习题 6.18 必记：平方项带一个 $k$，立方项带 $k^2$",
    },
    {
        "id": "fc42",
        "cat": "运放、振荡与功放稳压",
        "ask": "习题 7.17 占空比可调矩形波周期为什么是 $\\ln 3$ 而不是 $\\ln 2$？",
        "back": "输出幅值 $\\pm 12\\text{V}$、滞回门限 $\\pm 6\\text{V}$ 时：\n充放电终值与初值之比 $\\frac{12-(-6)}{12-6}=\\frac{18}{6}=3$，故：\n$$T = (R_1+R_2)C\\ln 3,\\quad T_1=R_1C\\ln 3,\\quad T_2=R_2C\\ln 3$$",
        "tip": "通用式 $T=2RC\\ln\\left(1+\\frac{2R_a}{R_b}\\right)$，当 $R_a=R_b$ 时恰好得 $\\ln 3$！",
    },
]


def main():
    data = json.loads(AE_PATH.read_text(encoding="utf-8"))

    # Remove any previous ae-hb-* or fc37..fc42 for idempotency
    existing_qs = [q for q in data["questions"] if not q["id"].startswith("ae-hb-")]
    existing_cards = [c for c in data["cards"] if c["id"] not in {nc["id"] for nc in NEW_CARDS}]

    questions = existing_qs + NEW_QUESTIONS
    # Re-sequence `n` per question type cleanly
    seq = Counter()
    for q in questions:
        seq[q["t"]] += 1
        q["n"] = seq[q["t"]]

    cards = existing_cards + NEW_CARDS

    t_counts = Counter(q["t"] for q in questions)
    p_counts = Counter(q.get("paper", "") for q in questions)

    data["questions"] = questions
    data["cards"] = cards

    meta = data["meta"]
    meta["subtitle"] = f"1–8 章蓝圈作业全 49 题 + 复习手册变式 + 历年真题共 {len(questions)} 题 · 69 张高清纯电路图与 {len(cards)} 张口诀卡"
    meta["examNotice"] = (
        f"<b>模电完整题库 + 期末复习手册已全面融合（共 {len(questions)} 题 · 69 张纯电路图）：</b>"
        f"已完整补齐老师布置的第 1–7 章全部作业原题（含自测题、1.2/1.10、2.4/2.7、5.1–5.9、6.2/6.10/6.18、7.22 等共 {p_counts['HW-BLUE']} 道蓝圈全覆盖），"
        "并在「蓝圈专项通关工作台」内置 <b>11 轮复习路线打卡、7 章 14 道拓展变式与 10 大易错排雷</b>！点击任意电路图可弹窗缩放并手写标注。"
    )
    meta["examSummaryLine"] = f"共收录 {len(questions)} 题与 69 张高清电路图 · 含 49 道蓝圈全覆盖作业、11 轮复习路线与 7 套仿真模考"

    meta["typeMeta"]["单选题"]["exam"] = f"共 {t_counts['单选题']} 题 · 器件特性、组态对比、负反馈与振荡判别"
    meta["typeMeta"]["填空题"]["exam"] = f"共 {t_counts['填空题']} 题 · 高频概念与参数速算（支持等价别名自动判分）"
    meta["typeMeta"]["判断题"]["exam"] = f"共 {t_counts['判断题']} 题 · 蓝圈作业高频概念排雷"
    meta["typeMeta"]["电路分析题"]["exam"] = f"共 {t_counts['电路分析题']} 题 · 期末绝对核心大题（含 69 张可缩放纯电路图与分步解析）"

    meta["examOverview"] = [
        {"type": "单选题", "countText": f"{t_counts['单选题']} 题", "exam": "组态与反馈判别"},
        {"type": "填空题", "countText": f"{t_counts['填空题']} 题", "exam": "概念与参数速算"},
        {"type": "判断题", "countText": f"{t_counts['判断题']} 题", "exam": "高频概念排雷"},
        {"type": "电路分析题", "countText": f"{t_counts['电路分析题']} 题", "exam": "核心带图计算大题"},
    ]

    meta["sourceFilters"] = [
        {"id": "all", "label": f"全部来源 ({len(questions)}题)"},
        {"id": "paper:HW-BLUE", "label": f"1–8章蓝圈全覆盖作业 ({p_counts['HW-BLUE']}题)"},
        {"id": "paper:2022-REVIEW", "label": f"2022秋复习重点 ({p_counts['2022-REVIEW']}题)"},
        {"id": "paper:2017", "label": f"2017 历年真题 ({p_counts['2017']}题)"},
        {"id": "paper:2007-EXAM", "label": f"2007 历年真题 ({p_counts['2007-EXAM']}题)"},
        {"id": "paper:2002-2003-A", "label": f"2002-2003 A卷 ({p_counts['2002-2003-A']}题)"},
        {"id": "paper:2003", "label": f"2003 历年真题 ({p_counts['2003']}题)"},
        {"id": "example", "label": "仅高频母题"},
        {"id": "wrong", "label": "仅待巩固错题"},
    ]

    if "wiki" in data and isinstance(data["wiki"], dict):
        data["wiki"]["scopeSummary"] = (
            f"完整覆盖第 1–8 章课件与《模电期末复习手册》全部作业线索，收录 49 道蓝圈重点作业全覆盖、"
            f"2022 秋复习重点及历年真题共 {len(questions)} 题，配 69 张高清纯电路原理图、{len(cards)} 张公式口诀卡、"
            "11 轮知识块复习路线、14 道拓展变式与 10 大常见错误排雷。"
        )
        data["wiki"]["updatedAt"] = "2026-12-27"

    AE_PATH.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Merged handbook into {AE_PATH}")
    print(f"Total questions: {len(questions)} (HW-BLUE: {p_counts['HW-BLUE']}), cards: {len(cards)}")
    print(f"By type: {dict(t_counts)}")
    print(f"By chapter: {dict(Counter(q['chCode'] for q in questions))}")


if __name__ == "__main__":
    main()
