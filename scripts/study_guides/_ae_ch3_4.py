# -*- coding: utf-8 -*-
"""
模拟电子技术（电信科）第 3–4 章零基础名师精讲（8 讲：ae-ch2-s1..s4, ae-ch3-s1..s4）
融合童诗白/华成英《模拟电子技术基础》第五版 + B 站姬清影全程班与习题全解脉络。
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

AE_CH2_SECTIONS = [
    section(
        "ae-ch2-s1",
        "3.1 多级放大电路耦合方式、动态级联计算与零点漂移",
        "基础核心",
        intuition(
            "零基础直觉：单管放大器不够力，把几级连在一起为什么会出“零点漂移”怪病？",
            [
                p(
                    r"一个单管共射电路放大倍数大概几十到一百倍，可心电图、雷达回波这些微弱信号需要放大几万甚至上百万倍！最直观的办法就是把几级放大电路<strong>串联（级联）</strong>起来，像接力赛一样一级接一级放大。"
                ),
                p(
                    r"但是级与级怎么连？如果用大电容（阻容耦合），虽然每级静态工作点互不打架，可<strong>集成电路芯片指甲盖那么大，根本做不出微法级大电容，而且电容会把直流和超低频信号全拦住！</strong>如果不用电容、用导线直接连（直接耦合），直流信号通了、芯片能集成了，可灾难也来了：第一级因温度升高漂了 $1\text{mV}$，第二级放大 $100$ 倍变成 $0.1\text{V}$，第三级再放大 $100$ 倍变成 $10\text{V}$——<strong>输入什么都没加，输出已经胡乱撞顶了！</strong>这种灾难叫<strong>零点漂移（温漂）</strong>，它正是人类发明差分放大电路的直接原因！"
                ),
            ],
        ),
        principle(
            "一、四种级间耦合方式全面对比与多级动态指标铁律",
            [
                table(
                    ["耦合方式", "静态工作点 $Q$", "能否放大直流/慢变信号", "能否集成化", "典型优缺点与适用场景"],
                    [
                        [
                            r"<strong>直接耦合</strong>",
                            r"<strong>相互牵连</strong>（需专门电平移位与稳 $Q$）",
                            r"<strong>能</strong>（低频可下探至 $0\text{Hz}$）",
                            r"<strong>最适合集成电路</strong>",
                            r"存在严重<strong>零点漂移</strong>，需在输入级采用差分放大电路抑制",
                        ],
                        [
                            r"<strong>阻容耦合</strong>",
                            r"<strong>彼此独立</strong>（电容隔直）",
                            r"不能（电容阻断直流与极低频）",
                            r"难以集成（大电容占地极大）",
                            r"分立元件交流放大最常用，设计调试极为方便",
                        ],
                        [
                            r"<strong>变压器耦合</strong>",
                            r"彼此独立",
                            r"不能",
                            r"无法集成（笨重）",
                            r"核心优势：<strong>阻抗变换</strong>（$R_L' = n^2 R_L$），常用于高频选频与老式功放",
                        ],
                        [
                            r"<strong>光电耦合</strong>",
                            r"完全电气隔离",
                            r"能",
                            r"独立封装芯片",
                            r"实现强弱电隔离、极强抗共模干扰能力",
                        ],
                    ],
                ),
                formula(
                    "多级放大电路动态指标计算三大黄金法则",
                    [
                        p(
                            r"$$A_u = A_{u1} \cdot A_{u2} \cdots A_{un}, \qquad R_i = R_{i1}, \qquad R_o = R_{on}$$"
                        ),
                        ul(
                            [
                                r"<strong>最核心的耦合关系（做题必用！）：</strong>计算前一级增益 $A_{uk}$ 时，<strong>后一级的输入电阻 $R_{i(k+1)}$ 就是前一级的交流负载电阻 $R_{Lk}$</strong>！即 $R_{Lk}' = R_{ck} \parallel R_{i(k+1)}$。",
                                r"<strong>求 $R_o$ 注意：</strong>若末级是射极跟随器（共集），它的输出电阻 $R_{on}$ 依赖其输入侧等效信号源内阻——也就是<strong>前一级的输出电阻 $R_{o(n-1)}$</strong>！",
                            ]
                        ),
                    ],
                ),
            ],
        ),
        derivation(
            "零点漂移的根源分析与直接耦合级间电位匹配推导",
            [
                r"<strong>零点漂移为什么主要取决于第一级？</strong>设三级放大倍数分别为 $A_{u1}, A_{u2}, A_{u3}$，各级因温漂产生的等效输入漂移分别为 $\Delta u_{d1}, \Delta u_{d2}, \Delta u_{d3}$。输出端总漂移为：<br>$$\Delta u_o = A_{u1}A_{u2}A_{u3}\Delta u_{d1} + A_{u2}A_{u3}\Delta u_{d2} + A_{u3}\Delta u_{d3}$$<br>折算回总输入端：$$\Delta u_{i\text{总}} = \Delta u_{d1} + \frac{\Delta u_{d2}}{A_{u1}} + \frac{\Delta u_{d3}}{A_{u1}A_{u2}}$$<br>可见只要第一级增益 $A_{u1}$ 够大，后级温漂被除以 $A_{u1}$ 几乎可忽略，<strong>抑制温漂的关键全在第一级（输入级）！</strong>",
                r"<strong>直接耦合电平配置难题：</strong>两级 NPN 共射直接级联时，$T_1$ 的集电极 $U_{C1}$ 直接连到 $T_2$ 的基极 $U_{B2}$。由于 $T_2$ 发射极若直接接地，则 $U_{B2} \approx 0.7\text{V}$，会把 $T_1$ 的 $U_{CE1}$ 死死钳位在 $0.7\text{V}$ 导致 $T_1$ 濒临饱和！<strong>工程破解法：</strong>① 在 $T_2$ 发射极加电阻 $R_{e2}$ 或稳压管抬高 $U_{E2}$；② 采用 <strong>NPN + PNP 互补级联</strong>自然拉回直流电位！",
            ],
        ),
        example(
            "经典例题：两级阻容耦合（共射 + 共集）动态指标级联计算",
            r"两级放大电路：第一级为共射电路（$R_{b1}=100\text{k}\Omega, R_{c1}=4\text{k}\Omega, \beta_1=50, r_{be1}=1\text{k}\Omega$）；第二级为射极跟随器（$R_{b2}=200\text{k}\Omega, R_{e2}=2\text{k}\Omega, \beta_2=50, r_{be2}=1\text{k}\Omega$），末级接负载 $R_L=2\text{k}\Omega$。设信号源内阻 $R_s=0$，求总放大倍数 $A_u$、总输入电阻 $R_i$ 和总输出电阻 $R_o$。",
            r"姬清影口诀：<strong>“从后往前算增益（因为前级要拿后级 $R_i$ 当负载），从前往后算 $R_o$（因为末级射随要拿前级 $R_o$ 当源内阻）！”</strong>",
            [
                r"<strong>步骤 1（先算第二级 $A_{u2}$ 和 $R_{i2}$）：</strong>第二级交流负载 $R_{L2}' = R_{e2}\parallel R_L = 2\text{k}\parallel 2\text{k} = 1\text{k}\Omega$。<br>$$R_{i2} = R_{b2}\parallel [r_{be2}+(1+\beta_2)R_{L2}'] = 200\text{k}\parallel (1\text{k}+51\text{k}) = 200\text{k}\parallel 52\text{k} \approx 41.3\text{k}\Omega$$<br>$$A_{u2} = \frac{(1+\beta_2)R_{L2}'}{r_{be2}+(1+\beta_2)R_{L2}'} = \frac{51}{52} \approx 0.981$$",
                r"<strong>步骤 2（再算第一级 $A_{u1}$ 与 $R_{i1}$，注意用 $R_{i2}$ 当负载！）：</strong><br>$R_{L1}' = R_{c1}\parallel R_{i2} = 4\text{k}\parallel 41.3\text{k} \approx 3.65\text{k}\Omega$。<br>$$A_{u1} = -\frac{\beta_1 R_{L1}'}{r_{be1}} = -\frac{50\times 3.65\text{k}}{1\text{k}} = -182.5$$<br>总增益：$A_u = A_{u1}\cdot A_{u2} = -182.5 \times 0.981 \approx -179$。",
                r"<strong>步骤 3（求总输入电阻 $R_i$ 与总输出电阻 $R_o$）：</strong><br>$R_i = R_{i1} = R_{b1}\parallel r_{be1} = 100\text{k}\parallel 1\text{k} \approx 0.99\text{k}\Omega$。<br>算 $R_o$ 时，第一级输出电阻 $R_{o1} = R_{c1} = 4\text{k}\Omega$ 充当第二级的“信号源内阻”！先并第二级偏置电阻：$R_{s2}' = R_{o1}\parallel R_{b2} = 4\text{k}\parallel 200\text{k} \approx 3.92\text{k}\Omega$。<br>$$R_o = R_{o2} = R_{e2} \parallel \frac{r_{be2} + R_{s2}'}{1+\beta_2} = 2000 \parallel \frac{1000 + 3920}{51} = 2000 \parallel 96.5 \approx 92.0\,\Omega$$",
            ],
            r"对比威力：如果把 $R_L=2\text{k}\Omega$ 直接接在第一级共射输出端，增益只有 $-\frac{50\times (4\parallel 2)}{1}=-66.7$；加了一级几乎不放大电压的射随器后，增益反而暴涨到 $-179$，且输出电阻从 $4\text{k}\Omega$ 骤降至 $92\,\Omega$——这就是射随器充当“缓冲输出级”的魔力！",
            tag="经典多级级联",
        ),
        warn(
            "多级放大必避细节坑",
            [
                r"<strong>绝对不能把 $R_{L1}'$ 算成 $R_{c1}\parallel R_L$：</strong>第一级看到的负载不是末级 $R_L$，而是第二级的输入电阻 $R_{i2}$！",
                r"<strong>分清各组态的级联角色：</strong>需要极高输入电阻 → 输入级放共集或场效应管（或差分）；需要极高电压增益 → 中间级放共射；需要极低输出电阻带重负载 → 输出级放共集/互补推挽。",
            ],
        ),
        tip(
            "姬清影速记口诀",
            r"<strong>“多级增益从后推，后级 $R_i$ 当负载；末级射随算 $R_o$，前级 $R_o$ 当源阻；直接耦合怕温漂，全靠首级来镇压！”</strong>",
        ),
    ),
    section(
        "ae-ch2-s2",
        "3.2 长尾差分放大电路：抑制零漂机理与差模/共模分解",
        "全书重难点",
        intuition(
            "零基础直觉：差分放大电路凭什么把“温度漂移”变魔术一样彻底消掉？",
            [
                p(
                    r"设想你在称一粒米的重量，但你的电子秤每天会因为室温变化自己乱飘 $\pm 5$ 克，怎么准确称出 $0.02$ 克的米？聪明人用<strong>天平（对称双盘）</strong>：左边放米、右边放空盘！室温变化让左边秤盘飘了 $+5$ 克，同时也会让完全对称的右边秤盘飘 $+5$ 克——<strong>两边一相减，温漂 $+5 - (+5) = 0$ 彻底抵消，只留下你真正想测的米重！</strong>"
                ),
                p(
                    r"<strong>差分放大电路就是电路界的“精密天平”</strong>：把两只参数完全一致的三极管 $T_1, T_2$ 左右镜像对称摆放，底下再共用一只大射极电阻 $R_e$（拖着一条长尾巴，俗称<strong>长尾差分电路</strong>）接负电源 $-V_{EE}$。温度变化、电源波动对左右两管一视同仁（<strong>共模信号</strong>），而有用信号让左右一增一减（<strong>差模信号</strong>）——这就是<strong>“放大差模、抑制共模”</strong>！"
                ),
            ],
        ),
        principle(
            "一、任意双端/单端输入信号的差模与共模严格分解",
            [
                p(
                    r"不管两个输入端 $u_{I1}, u_{I2}$ 加上什么信号（哪怕一端直接接地变成单端输入！），数学上永远可以唯一拆成一组<strong>大小相等、极性相反的差模信号 $u_{Id}$</strong> 和一组<strong>大小相等、极性相同的共模信号 $u_{Ic}$</strong>："
                ),
                formula(
                    "差模分量与共模分量定义式（必背！）",
                    [
                        p(
                            r"$$u_{Id} = u_{I1} - u_{I2}, \qquad u_{Ic} = \frac{u_{I1} + u_{I2}}{2}$$"
                        ),
                        p(
                            r"反向合成（还原到两只管子的基极）：$$u_{I1} = u_{Ic} + \frac{u_{Id}}{2}, \qquad u_{I2} = u_{Ic} - \frac{u_{Id}}{2}$$"
                        ),
                    ],
                ),
                p(
                    r"<strong>例如单端输入：</strong>左端加 $u_{I1} = 10\text{mV}$，右端接地 $u_{I2} = 0$，则立刻分解为差模 $u_{Id} = 10\text{mV}$（左 $+5\text{mV}$、右 $-5\text{mV}$）加上共模 $u_{Ic} = 5\text{mV}$（左 $+5\text{mV}$、右 $+5\text{mV}$）！"
                ),
            ],
        ),
        diagram(
            "长尾差分电路结构与“差模半边 vs 共模半边”等效奥秘",
            r"""
                       +V_CC
                    ┌────┴────┐
                   [R_c]     [R_c]
                    ├───► u_o1  u_o2 ◄───┤   (双端输出 u_o = u_o1 - u_o2)
                  C1│                   │C2
       u_I1 ──[R_b]─┤T1               T2├─[R_b]── u_I2
                  E1│                   │E2
                    └────┬────┴─────────┘
                         │  公共发射极 E
                        [R_e]  ◄── 长尾电阻（或恒流源）
                         │
                       -V_EE

  【差模半边等效电路】                       【共模半边等效电路】
   u_I1 = +u_id/2，u_I2 = -u_id/2           u_I1 = +u_ic，u_I2 = +u_ic
   一增一减 ⇒ i_e1 + i_e2 = 0！             同增同减 ⇒ i_e1 = i_e2，流过 R_e 是 2·i_e1！
   ⇒ 公共点 E 交流电位恒为 0（交流接地）！   ⇒ 等效成左右各自串联一只【 2·R_e 】接地！
   ⇒ R_e 对差模信号完全透明（不影响 A_ud）！ ⇒ 2·R_e 产生极深的共模负反馈，死死压住 A_uc！
""",
            r"这是整本模电最精妙的对称美学！把 $R_e$ 拆成两只并联的 $2R_e$（$2R_e \parallel 2R_e = R_e$），一切立刻水落石出！",
        ),
        derivation(
            "一步步推导：静态工作点、差模半边增益与共模半边增益",
            [
                r"<strong>1. 静态工作点 $Q$ 估算（令 $u_{I1}=u_{I2}=0$，左右对称 $I_{EQ1}=I_{EQ2}=I_{EQ}$）：</strong><br>流过公共电阻 $R_e$ 的直流电流是两管之和 $2I_{EQ}$！从地出发经 $R_b \to$ 发射结 $U_{BEQ} \to R_e \to -V_{EE}$ 列 KVL：<br>$$0 - I_{BQ}R_b - U_{BEQ} - 2I_{EQ}R_e = -V_{EE}$$<br>代换 $I_{BQ} = \frac{I_{EQ}}{1+\beta}$，立即解出每管静态发射极电流：<br>$$I_{EQ} = \frac{V_{EE} - U_{BEQ}}{2R_e + \frac{R_b}{1+\beta}} \approx \frac{V_{EE} - U_{BEQ}}{2R_e}$$<br>再求集电极静态电位 $U_{CQ} = V_{CC} - I_{CQ}R_c$，发射极静态电位 $U_{EQ} \approx -U_{BEQ} \approx -0.7\text{V}$，故 $U_{CEQ} = U_{CQ} - U_{EQ} \approx V_{CC} - I_{CQ}R_c + 0.7\text{V}$。",
                r"<strong>2. 差模半边推导（设带双端负载 $R_L$）：</strong><br>公共射极 E 为交流地！双端负载 $R_L$ 接在 $C_1, C_2$ 之间，中点由于反相对称也是交流地，故<strong>半边负载是 $R_L/2$</strong>，即 $R_L' = R_c \parallel \frac{R_L}{2}$！<br>左半边退化成标准共射电路：输入 $+\frac{u_{id}}{2}$，输出 $u_{o1} = -\frac{\beta R_L'}{R_b + r_{be}}\cdot\frac{u_{id}}{2}$。<br>• <strong>双端输出</strong> $u_o = u_{o1} - u_{o2} = 2 u_{o1}$，分子的 $2$ 与分母的 $2$ 完美约掉：$$A_{ud(\text{双})} = -\frac{\beta \left(R_c \parallel \frac{R_L}{2}\right)}{R_b + r_{be}}$$<br>• <strong>单端输出（取 $u_{o1}$）</strong>：输出不乘 $2$，且单端负载 $R_L$ 全接在 $C_1$ 对地，故增益<strong>砍半</strong>：$$A_{ud(\text{单})} = -\frac{\beta (R_c \parallel R_L)}{2(R_b + r_{be})}$$",
                r"<strong>3. 共模半边推导：</strong><br>两管同相，把 $R_e$ 拆成左右各一只 <strong>$2R_e$</strong>！<br>• <strong>双端输出：</strong>$u_{o1} = u_{o2} \Rightarrow u_o = u_{o1} - u_{o2} = 0$，故理想对称电路 <strong>$A_{uc(\text{双})} = 0$</strong>！<br>• <strong>单端输出（取 $u_{o1}$）：</strong>左半边退化成带未旁路射极电阻 $2R_e$ 的共射电路（把第 2 章公式里的 $R_e$ 换成 $2R_e$ 即可！）：$$A_{uc(\text{单})} = -\frac{\beta (R_c \parallel R_L)}{R_b + r_{be} + (1+\beta)\cdot 2R_e} \approx -\frac{R_c \parallel R_L}{2R_e}$$",
            ],
        ),
        example(
            "经典例题：长尾差分电路静/动态全套计算（蓝圈真题 ae-r17-5 / ae-r17-12 同类）",
            r"典型长尾差分放大电路：$V_{CC} = V_{EE} = 12\text{V}$，$R_c = 10\text{k}\Omega$，$R_e = 10\text{k}\Omega$，$R_b = 1\text{k}\Omega$（两管发射极串联小电阻 $R_{e1}=R_{e2}=0$），负载开路（$R_L=\infty$），两管对称，$\beta = 100$，$U_{BEQ} = 0.7\text{V}$，$r_{bb'}=200\,\Omega$。<br>（1）求每管静态工作点 $I_{CQ}, U_{CEQ}$ 与 $r_{be}$；<br>（2）求双端输出与单端输出时的 $A_{ud}$、$A_{uc}$、$K_{CMR}$ 以及差模输入电阻 $R_{id}$。",
            r"记住三大关键系数：静态算 $I_{EQ}$ 除以 <strong>$2R_e$</strong>；差模算 $R_{id}$ 是两管串联故乘以 <strong>$2$</strong>；单端输出 $A_{ud}$ 除以 <strong>$2$</strong>、$A_{uc}$ 分母用 <strong>$2R_e$</strong>！",
            [
                r"<strong>步骤 1（求静态工作点 $Q$ 与 $r_{be}$）：</strong><br>$$I_{EQ} \approx \frac{V_{EE}-U_{BEQ}}{2R_e} = \frac{12 - 0.7}{2\times 10\text{k}\Omega} = 0.565\text{mA} \approx I_{CQ}$$<br>静态电位：$U_{CQ} = 12 - 0.565\times 10 = 6.35\text{V}$，$U_{EQ} \approx -0.7\text{V}$，故 $U_{CEQ} = 6.35 - (-0.7) = 7.05\text{V}$。<br>$$r_{be} = 200 + 101 \times \frac{26\text{mV}}{0.565\text{mA}} \approx 200 + 4648 = 4.85\text{k}\Omega$$",
                r"<strong>步骤 2（双端输出指标）：</strong><br>$$A_{ud(\text{双})} = -\frac{\beta R_c}{R_b + r_{be}} = -\frac{100\times 10\text{k}}{1\text{k} + 4.85\text{k}} \approx -170.9$$<br>理想对称双端输出 $A_{uc(\text{双})} = 0 \implies K_{CMR(\text{双})} \to \infty$。<br>差模输入电阻（从两基极之间看进去，经过 $R_b \to r_{be} \to E(\text{地}) \to r_{be} \to R_b$ 串联）：<br>$$R_{id} = 2(R_b + r_{be}) = 2\times (1 + 4.85) = 11.7\text{k}\Omega$$",
                r"<strong>步骤 3（单端输出指标，从 $C_1$ 取输出）：</strong><br>$$A_{ud(\text{单})} = \frac{1}{2}A_{ud(\text{双})} \approx -85.5$$<br>$$A_{uc(\text{单})} = -\frac{\beta R_c}{R_b + r_{be} + 2(1+\beta)R_e} = -\frac{100\times 10\text{k}}{5.85\text{k} + 202\times 10\text{k}} \approx -0.494 \quad (\approx -\frac{R_c}{2R_e} = -0.5)$$<br>$$K_{CMR(\text{单})} = \left|\frac{A_{ud(\text{单})}}{A_{uc(\text{单})}}\right| = \frac{85.5}{0.494} \approx 173 \quad (20\lg 173 \approx 44.8\text{dB})$$",
            ],
            r"若本题两管发射极各自还串有 $R_{e1}=R_{e2}=100\,\Omega$（即真题 ae-r17-5 常见调零电位器结构），那么<strong>差模半边电路发射极不再直接接地，而是经 $R_{e1}$ 接地！</strong>只需在差模公式中把分母 $(R_b+r_{be})$ 替换成 $\big[R_b + r_{be} + (1+\beta)R_{e1}\big]$ 即可秒解！",
            tag="期末压轴母题",
        ),
        warn(
            "差分电路最容易犯的四个错误",
            [
                r"<strong>忘记单端输出 $A_{ud}$ 极性：</strong>从与输入同侧的集电极 $C_1$ 取输出，$A_{ud}$ 为<strong>负</strong>；从对侧集电极 $C_2$ 取输出，$A_{ud}$ 为<strong>正</strong>！",
                r"<strong>双端负载 $R_L$ 忘记除以 $2$：</strong>双端输出接负载 $R_L$ 时，左右各担一半，所以半边等效负载是 $R_c \parallel (R_L/2)$；单端输出接负载 $R_L$ 时，不除以 $2$，就是 $R_c \parallel R_L$！",
                r"<strong>差模输入电阻 $R_{id}$ 漏乘 $2$：</strong>无论双端输入还是单端输入，$R_{id}$ 都是从两输入端看进去的总电阻，等于<strong>两倍单边输入电阻 $2(R_b + r_{be})$</strong>（若管内有 $R_{e1}$ 则是 $2[R_b+r_{be}+(1+\beta)R_{e1}]$）！",
                r"<strong>共模输入电阻 $R_{ic}$ 漏除以 $2$：</strong>共模信号是两基极并联同时加相同电压，单边输入电阻是 $R_b + r_{be} + 2(1+\beta)R_e$，两支路并联后总共模输入电阻 $R_{ic} = \frac{1}{2}[R_b+r_{be}+2(1+\beta)R_e]$。",
            ],
        ),
        tip(
            "姬清影速记口诀",
            r"<strong>“差模半边射极地，双载减半单增益折半；共模半边加倍 $2R_e$，双出为零单出靠尾巴压；输入电阻差乘二！”</strong>",
        ),
    ),
    section(
        "ae-ch2-s3",
        "3.3 差分电路四种接法全景表与共模抑制比 $K_{CMR}$ 精解",
        "必考对比与综合",
        intuition(
            "零基础直觉：双入双出、双入单出、单入双出、单入单出——四种接法真要背四套公式吗？",
            [
                p(
                    r"很多同学看到差分电路四种接法当场头皮发麻，其实<strong>完全不需要背四套！</strong>姬清影老师一针见血指出真相：<strong>“所有指标里，差模增益 $A_{ud}$、共模增益 $A_{uc}$、输出电阻 $R_o$ 只取决于输出是双端还是单端，根本不管输入是双端还是单端！”</strong>"
                ),
                p(
                    r"为什么？因为任何单端输入 $(u_i, 0)$ 都可以等价分解成双端差模 $u_{id}=u_i$ 加共模 $u_{ic}=u_i/2$，电路本身的拓扑对称性压根没变！记清这一点，四套公式瞬间缩水成两套！"
                ),
            ],
        ),
        principle(
            "一、差分放大电路四种接法终极对照表（设无 $R_{e1}$，空载或接对应 $R_L$）",
            [
                table(
                    ["性能指标", "双端输入 · 双端输出", "单端输入 · 双端输出", "双端输入 · 单端输出", "单端输入 · 单端输出"],
                    [
                        [
                            r"差模增益 $A_{ud}$",
                            r"$-\frac{\beta(R_c\parallel \frac{R_L}{2})}{R_b+r_{be}}$",
                            r"<strong>与双入双出完全相同！</strong>",
                            r"$\mp\frac{\beta(R_c\parallel R_L)}{2(R_b+r_{be})}$（减半）",
                            r"<strong>与双入单出完全相同！</strong>",
                        ],
                        [
                            r"共模增益 $A_{uc}$",
                            r"$0$（理想对称）",
                            r"$0$（理想对称）",
                            r"$-\frac{\beta(R_c\parallel R_L)}{R_b+r_{be}+2(1+\beta)R_e}$",
                            r"<strong>与双入单出完全相同！</strong>",
                        ],
                        [
                            r"共模抑制比 $K_{CMR}$",
                            r"$\infty$",
                            r"$\infty$",
                            r"$\approx \frac{(1+\beta)R_e}{R_b+r_{be}}$（有限，靠 $R_e$ 越大越好）",
                            r"<strong>与双入单出完全相同！</strong>",
                        ],
                        [
                            r"输入电阻 $R_i$",
                            r"$2(R_b+r_{be})$",
                            r"$2(R_b+r_{be})$",
                            r"$2(R_b+r_{be})$",
                            r"$2(R_b+r_{be})$（按常规 $R_e$ 极大近似）",
                        ],
                        [
                            r"输出电阻 $R_o$",
                            r"<strong>$2R_c$</strong>（两集电极串联）",
                            r"<strong>$2R_c$</strong>",
                            r"<strong>$R_c$</strong>（单集电极对地）",
                            r"<strong>$R_c$</strong>",
                        ],
                    ],
                ),
            ],
        ),
        formula(
            "输出总电压线性叠加式与共模抑制比 $K_{CMR}$",
            [
                p(
                    r"$$u_o = A_{ud} u_{Id} + A_{uc} u_{Ic} = A_{ud}\left(u_{Id} + \frac{u_{Ic}}{K_{CMR}}\right)$$"
                ),
                p(
                    r"$$K_{CMR} = \left|\frac{A_{ud}}{A_{uc}}\right|, \qquad K_{CMR}(\text{dB}) = 20\lg\left|\frac{A_{ud}}{A_{uc}}\right|$$"
                ),
                ul(
                    [
                        r"<strong>物理意义：</strong>$K_{CMR}$ 越大，代表电路对有用差模信号放大越狠、对无用共模干扰压得越死！优秀集成运放的 $K_{CMR}$ 可达 $80\sim 120\text{dB}$（即 $10^4\sim 10^6$ 倍）。",
                        r"<strong>单端输出要提高 $K_{CMR}$ 怎么改？</strong>由 $K_{CMR(\text{单})} \approx \frac{(1+\beta)R_e}{R_b+r_{be}}$ 可知，增大公共长尾电阻 $R_e$ 是王道！但 $R_e$ 太大时静态压降 $2I_{EQ}R_e$ 会把电源 $V_{EE}$ 吃干——于是引出下一讲的神器：<strong>用恒流源替代 $R_e$</strong>（直流压降小、交流动态内阻 $r_{ce} \to \infty$）！",
                    ]
                ),
            ],
        ),
        derivation(
            "双端输出为什么输出电阻是 $2R_c$，而单端输出是 $R_c$？",
            [
                r"求输出电阻时令两输入端交流接地（$u_{I1}=u_{I2}=0$），断开外部负载 $R_L$。",
                r"此时两管基极回路均无交流激励（忽略 $r_{ce}$ 时受控源 $\beta \dot{I}_b = 0$ 开路），$C_1$ 经 $R_c$ 接交流地，$C_2$ 也经 $R_c$ 接交流地。",
                r"• <strong>双端输出：</strong>从 $C_1$ 与 $C_2$ 两端看进去，电流必须从 $C_1$ 经 $R_c$ 到地、再从地经另一只 $R_c$ 回到 $C_2$，两只 $R_c$ 恰好<strong>串联</strong>，故 $R_{o(\text{双})} = 2R_c$！",
                r"• <strong>单端输出：</strong>从 $C_1$ 与地之间看进去，只看到左管这一只 $R_c$，故 $R_{o(\text{单})} = R_c$！",
            ],
        ),
        example(
            "经典例题：由 $K_{CMR}$ 和任意双端输入求实际输出电压",
            r"某差分放大电路的差模电压放大倍数 $A_{ud} = -100$，共模抑制比 $K_{CMR} = 60\text{dB}$。<br>（1）求共模放大倍数幅值 $|A_{uc}|$；<br>（2）若两个输入端分别加上 $u_{I1} = 10.5\text{mV}$，$u_{I2} = 9.5\text{mV}$，且设 $A_{uc} \gt 0$，求实际输出电压 $u_o$ 及共模干扰引起的相对误差。",
            r"先把分贝 $60\text{dB}$ 还原成倍数 $10^{60/20} = 1000$，再把 $(u_{I1}, u_{I2})$ 拆成 $u_{Id}$ 与 $u_{Ic}$，分别乘以 $A_{ud}, A_{uc}$ 叠加！",
            [
                r"<strong>步骤 1（还原分贝值）：</strong>$20\lg K_{CMR} = 60\text{dB} \Rightarrow K_{CMR} = 10^{60/20} = 1000$。<br>因此 $|A_{uc}| = \frac{|A_{ud}|}{K_{CMR}} = \frac{100}{1000} = 0.1$，题设 $A_{uc}=+0.1$。",
                r"<strong>步骤 2（分解差模与共模输入）：</strong><br>$$u_{Id} = u_{I1} - u_{I2} = 10.5 - 9.5 = 1.0\text{mV}$$<br>$$u_{Ic} = \frac{u_{I1} + u_{I2}}{2} = \frac{10.5 + 9.5}{2} = 10.0\text{mV}$$",
                r"<strong>步骤 3（叠加求输出与误差）：</strong><br>有用差模输出：$u_{od} = A_{ud} u_{Id} = (-100)\times 1.0\text{mV} = -100\text{mV}$；<br>共模干扰输出：$u_{oc} = A_{uc} u_{Ic} = (+0.1)\times 10.0\text{mV} = +1.0\text{mV}$；<br>总输出电压：$u_o = u_{od} + u_{oc} = -100 + 1.0 = -99\text{mV}$，相对误差仅为 $\frac{1.0}{100} = 1\%$！",
            ],
            r"震撼感受差分威力：输入端共模噪声（$10\text{mV}$）原本是有用信号（$1\text{mV}$）的 <strong>10 倍</strong>，普通放大器早就被噪声淹没了；经过 $60\text{dB}$ 差分放大后，噪声被压缩到仅占输出的 $1\%$！",
            tag="高频计算题",
        ),
        warn(
            "易错细节与概念辨析",
            [
                r"<strong>电压分贝是 $20\lg$，功率分贝才是 $10\lg$：</strong>$K_{CMR}$ 是电压增益之比，绝对不能用 $10\lg$！记住常用换算：$20\text{dB}=10$ 倍，$40\text{dB}=100$ 倍，$60\text{dB}=1000$ 倍，$80\text{dB}=10^4$ 倍。",
                r"<strong>单端输入依然会有共模输出（当单端输出时）：</strong>因为单端输入含 $u_{Ic}=u_i/2$，若同时采用单端输出，总输出是 $A_{ud}u_i + A_{uc}\frac{u_i}{2}$；但只要是双端输出且对称，$A_{uc}=0$，依然彻底无共模输出！",
            ],
        ),
        tip(
            "姬清影速记口诀",
            r"<strong>“差分四接看输出，不管单入或双入；双出 $R_o$ 是 $2R_c$，单出 $A_{ud}$ 砍一半；分贝电压二十倍，六十就是一千倍！”</strong>",
        ),
    ),
    section(
        "ae-ch2-s4",
        "3.4 恒流源偏置与通用集成运放内部四级结构",
        "必考概念与计算",
        intuition(
            "零基础直觉：芯片里面根本放不下几百千欧的大电阻，工程师怎么把 $R_e$ 做到近乎无穷大？",
            [
                p(
                    r"上一讲我们发现，差分电路公共尾巴 $R_e$ 越大，抑制共模温漂的能力越强。可如果你真在电路里焊一个 $1\text{M}\Omega$ 的电阻，要想提供 $1\text{mA}$ 直流电流，你就得配一个 <strong>$1000\text{V}$</strong> 的负电源——直接把芯片炸飞！"
                ),
                p(
                    r"集成电路设计大师想出了神级妙招：<strong>用一只工作在放大区的三极管（恒流源）来顶替 $R_e$！</strong>三极管输出特性曲线在放大区几乎是一条水平线：<strong>直流只需 $1\sim 2\text{V}$ 就能稳稳吸走 $1\text{mA}$ 电流（直流压降极小），而曲线斜率极平，交流动态内阻 $r_{ce} = \frac{\Delta u_{CE}}{\Delta i_C}$ 高达几十到几百千欧（交流阻值极大）！</strong>一举两得，完美解决矛盾！"
                ),
            ],
        ),
        principle(
            "一、三大经典集成电流源与通用集成运放内部四大部分",
            [
                table(
                    ["电流源类型", "结构特征", "输出电流 $I_O$ 关系式", "核心特点"],
                    [
                        [
                            r"<strong>镜像电流源</strong>",
                            r"$T_1$ 接成二极管（c-b 短接），与 $T_2$ 基极相连、射极共地",
                            r"$I_O = \frac{\beta}{\beta+2} I_R \approx I_R = \frac{V_{CC}-U_{BE}}{R}$",
                            r"结构最简单，$I_O$ 像照镜子一样复制基准电流 $I_R$",
                        ],
                        [
                            r"<strong>比例电流源</strong>",
                            r"在镜像电流源两管射极分别串联 $R_{e1}, R_{e2}$",
                            r"$I_O \approx \frac{R_{e1}}{R_{e2}} I_R$（压降远大于 $U_{BE}$ 差时）",
                            r"调节电阻比即可缩放电流，且交流输出内阻更大",
                        ],
                        [
                            r"<strong>微电流源</strong>",
                            r"只在输出管 $T_2$ 射极串一小电阻 $R_{e2}$",
                            r"$I_O R_{e2} = U_T \ln\frac{I_R}{I_O}$",
                            r"只需几 $\text{k}\Omega$ 电阻就能产生几十 $\mu\text{A}$ 微弱恒流，极省芯片面积",
                        ],
                    ],
                ),
                diagram(
                    "通用型集成运算放大器内部四大功能模块（第 3 章自测题二必背！）",
                    r"""
  反相输入 u_- ──┐   ┌──────────────┐   ┌──────────────┐   ┌──────────────┐
                 ├──►│  1. 输入级   │──►│  2. 中间级   │──►│  3. 输出级   ├──► 输出 u_o
  同相输入 u_+ ──┘   │ (差分放大)   │   │(共射+有源负载)│   │ (互补对称功放)│
                     └──────▲───────┘   └──────▲───────┘   └──────▲───────┘
                            │                  │                  │
                     ┌──────┴──────────────────┴──────────────────┴───────┐
                     │        4. 偏置电路（各种恒流源：给各级提供稳定 Q 点）  │
                     └────────────────────────────────────────────────────┘
""",
                    r"<strong>四级使命一句话背死：</strong>① <strong>输入级（差分）</strong>：高 $R_{id}$、高 $K_{CMR}$、抑制零点漂移；② <strong>中间级（共射 + 恒流源有源负载）</strong>：提供极高的电压放大倍数；③ <strong>输出级（互补对称推挽）</strong>：低 $R_o$、强带负载能力、大不失真输出摆幅；④ <strong>偏置电路（电流源）</strong>：给各级提供稳定静态偏置电流。",
                ),
            ],
        ),
        derivation(
            "镜像电流源公式精确推导 & 恒流源式差分电路静态工作点求法",
            [
                r"<strong>镜像电流源推导：</strong>由于 $T_1, T_2$ 参数完全一致且 $U_{BE1}=U_{BE2}$，因此 $I_{B1}=I_{B2}=I_B$，$I_{C1}=I_{C2}=\beta I_B$。对 $T_1$ 集电极节点列 KCL：基准电流 $I_R$ 分成三股流走——进入 $T_1$ 集电极 $I_{C1}$、进入 $T_1$ 基极 $I_{B1}$、进入 $T_2$ 基极 $I_{B2}$！即：$$I_R = I_{C1} + I_{B1} + I_{B2} = (\beta + 2)I_B$$<br>而输出电流 $I_O = I_{C2} = \beta I_B$，两式相除立刻得：$$I_O = \frac{\beta}{\beta + 2} I_R \xrightarrow{\beta \gg 2} I_O \approx I_R$$",
                r"<strong>恒流源式差分电路静态 $Q$ 点一步步计算法：</strong><br>① 先不管上面差分管，单独算下方恒流源 $T_3$ 的静态输出电流 $I_{C3}$（镜像源直接算 $I_R = \frac{V_{CC}+V_{EE}-U_{BE}}{R}$ 或分压射极恒流源算 $I_{C3} = \frac{U_{B3}-U_{BE3}}{R_{e3}}$）；<br>② 由左右对称性，总恒流一分为二：<strong>$I_{EQ1} = I_{EQ2} = \frac{1}{2} I_{C3}$</strong>！<br>③ 立刻算出 $I_{CQ} \approx I_{EQ}$、$U_{CQ} = V_{CC} - I_{CQ}R_c$ 及 $r_{be}$！",
            ],
        ),
        example(
            "经典例题：恒流源偏置差分电路静态与动态指标（期末真题高频组合）",
            r"恒流源式差分放大电路：上方对称差分管 $T_1, T_2$ 接 $V_{CC}=12\text{V}$，$R_{c1}=R_{c2}=5\text{k}\Omega$，$R_b=0$；下方由镜像电流源 $T_3, T_4$ 接 $-V_{EE}=-12\text{V}$ 给差分对提供尾电流，其中基准支路电阻 $R=11.3\text{k}\Omega$ 上端接地、下端接 $T_4$ 集电极（$T_4$ 发射极接 $-V_{EE}$）。所有管子 $\beta=100$，$U_{BEQ}=0.7\text{V}$，$r_{bb'}=200\,\Omega$。求：<br>（1）恒流源电流 $I_0$ 及差分管 $T_1, T_2$ 的 $I_{CQ}$、$U_{CQ}$；<br>（2）双端输出空载差模电压增益 $A_{ud}$。",
            r"看到恒流源差分电路不要慌，反而比长尾电阻更简单！先算镜像源基准电流 $I_R \approx I_0$，除以 $2$ 就是每管 $I_{EQ}$！",
            [
                r"<strong>步骤 1（算恒流源基准电流 $I_R$ 与 $I_0$）：</strong>基准支路上端电位 $0\text{V}$，经电阻 $R$、$T_4$ 发射结 $0.7\text{V}$ 接到 $-12\text{V}$：<br>$$I_R = \frac{0 - (-12) - 0.7}{11.3\text{k}\Omega} = \frac{11.3\text{V}}{11.3\text{k}\Omega} = 1.0\text{mA}$$<br>因 $\beta=100 \gg 2$，$I_0 = I_{C3} \approx I_R = 1.0\text{mA}$（精确值 $\frac{100}{102}\times 1.0 = 0.98\text{mA}$）。",
                r"<strong>步骤 2（平分给差分管求 $Q$ 点与 $r_{be}$）：</strong><br>$$I_{EQ1} = I_{EQ2} = \frac{I_0}{2} = 0.5\text{mA} \approx I_{CQ}$$<br>$$U_{CQ1} = U_{CQ2} = 12 - 0.5\text{mA}\times 5\text{k}\Omega = 9.5\text{V}$$<br>$$r_{be} = 200 + 101 \times \frac{26\text{mV}}{0.5\text{mA}} = 200 + 5252 = 5.45\text{k}\Omega$$",
                r"<strong>步骤 3（双端输出 $A_{ud}$）：</strong>差模下公共射极依然交流接地，恒流源对差模透明：<br>$$A_{ud} = -\frac{\beta R_c}{r_{be}} = -\frac{100 \times 5\text{k}}{5.45\text{k}} \approx -91.7$$",
            ],
            r"追问：若改用单端输出，本题共模放大倍数 $A_{uc}$ 为什么几乎为零？因为共模半边电路的射极电阻变成 $2 r_{ce3}$（可达几百千欧），$A_{uc} \approx -\frac{R_c}{2 r_{ce3}} \approx 0$，共模抑制比飙升几个数量级！",
            tag="恒流源差分标准题",
        ),
        warn(
            "集成运放概念必防坑点",
            [
                r"<strong>集成运放内部级间全采用直接耦合：</strong>不要误选阻容耦合！芯片里做不出大容量隔直电容。",
                r"<strong>理想运放七大参数记准确：</strong>$A_{od}\to\infty$、$r_{id}\to\infty$、$K_{CMR}\to\infty$、$f_{bw}\to\infty$、$r_o\to 0$、失调电压/电流及温漂 $\to 0$。",
                r"<strong>有源负载的原理：</strong>中间级不用普通大电阻 $R_c$ 而用恒流源作集电极负载（叫<strong>有源负载</strong>），同样是利用恒流源“直流压降小、交流电阻极高”的特性，单级就能轻松做出几千倍的电压增益！",
            ],
        ),
        tip(
            "姬清影速记口诀",
            r"<strong>“恒流源最精明：直流压降小、交流内阻大！运放四级记功能：输入差分抑零漂、中间共射飙增益、输出互补带负载、偏置恒流稳全家！”</strong>",
        ),
    ),
]

AE_CH3_SECTIONS = [
    section(
        "ae-ch3-s1",
        "4.1 频率响应物理本质、低/高频衰减根源与密勒效应",
        "必考原理与推导",
        intuition(
            "零基础直觉：为什么同一个放大器，对中频声音放大 100 倍，对极低频或极高频却衰减得惨不忍睹？",
            [
                p(
                    r"在第 2 章我们默认所有耦合/旁路电容对交流信号是“完美导线”、三极管极间结电容是“完全开路”——其实那只是<strong>中频段</strong>的美好近似！记住高中物理的容抗公式 <strong>$X_C = \frac{1}{2\pi f C}$</strong>："
                ),
                ul(
                    [
                        r"<strong>当信号频率 $f$ 极低（低频段）时：</strong>外接的大耦合电容 $C_1, C_2$ 和旁路电容 $C_e$ 的容抗 $X_C = \frac{1}{2\pi f C}$ 变得很大，不再是导线！它们分走了一大块信号电压，导致增益掉下来，产生<strong>下限截止频率 $f_L$</strong>。",
                        r"<strong>当信号频率 $f$ 极高（高频段）时：</strong>三极管内部微小的极间结电容 $C_{b'e}, C_{b'c}$（仅几皮法 $\text{pF}$）和导线分布电容的容抗 $X_C$ 变得极小，像一根根漏电旁路导线把高频信号直接泄放到地，导致增益狂跌，产生<strong>上限截止频率 $f_H$</strong>！",
                    ]
                ),
            ],
        ),
        principle(
            "一、三频段成因对照与通频带定义",
            [
                table(
                    ["频段", "起主导作用的电容", "容抗表现与物理后果", "相移特征（单极点）"],
                    [
                        [
                            r"<strong>低频段</strong>（$f \lt f_L$）",
                            r"外接<strong>耦合电容、旁路电容</strong>（$\mu\text{F}$ 级）",
                            r"容抗变大、串联分压，增益随 $f$ 降低而下降",
                            r"引入<strong>超前附加相移</strong>（$0^\circ \to +90^\circ$，$f=f_L$ 处 $+45^\circ$）",
                        ],
                        [
                            r"<strong>中频段</strong>（$f_L \ll f \ll f_H$）",
                            r"外接电容短路、极间电容开路",
                            r"增益平稳等于常数 $\dot{A}_{um}$",
                            r"附加相移为 $0^\circ$（仅保留电路固有 $0^\circ$ 或 $-180^\circ$）",
                        ],
                        [
                            r"<strong>高频段</strong>（$f \gt f_H$）",
                            r"三极管<strong>极间结电容 $C_{b'e}, C_{b'c}$</strong> 与分布电容（$\text{pF}$ 级）",
                            r"容抗变小、并联分流，增益随 $f$ 升高而下降",
                            r"引入<strong>滞后附加相移</strong>（$0^\circ \to -90^\circ$，$f=f_H$ 处 $-45^\circ$）",
                        ],
                    ],
                ),
                formula(
                    "截止频率定义、通频带与密勒（Miller）等效电容",
                    [
                        p(
                            r"$$f_{bw} = f_H - f_L \approx f_H \quad (f_H \gg f_L)$$"
                        ),
                        p(
                            r"<strong>截止频率物理定义：</strong>电压增益幅值下降到中频增益的 <strong>$\frac{1}{\sqrt{2}} \approx 0.707$ 倍</strong>（即功率降为一半、对数增益下降 <strong>$3\text{dB}$</strong>）时对应的频率！"
                        ),
                        p(
                            r"<strong>密勒等效输入电容（高频上限 $f_H$ 的头号杀手）：</strong>$$C_M = (1 + |A_u|)\,C_{b'c} = (1 + g_m R_L')\,C_{b'c}$$"
                        ),
                    ],
                ),
            ],
        ),
        derivation(
            r"密勒效应一步步推导：为什么区区 $3\text{pF}$ 的 $C_{b'c}$ 会瞬间膨胀成 $300\text{pF}$？",
            [
                r"在共射放大电路高频混合 $\pi$ 模型中，集电结电容 $C_{b'c}$ 跨接在输入节点 $b'$（电位 $\dot{U}_{b'}$）和输出节点 $c$（电位 $\dot{U}_o = -|A_u|\dot{U}_{b'}$，注意反相！）之间。",
                r"计算从 $b'$ 端流进电容 $C_{b'c}$ 的电流 $\dot{I}_f$：<br>$$\dot{I}_f = \mathrm{j}\omega C_{b'c}\big(\dot{U}_{b'} - \dot{U}_o\big) = \mathrm{j}\omega C_{b'c}\big(\dot{U}_{b'} - (-|A_u|\dot{U}_{b'})\big) = \mathrm{j}\omega \Big[(1 + |A_u|)C_{b'c}\Big] \dot{U}_{b'}$$",
                r"从输入端 $b'$ 对地看进去，这段电流完全等效于在 $b'$ 与地之间并联了一只容值被放大了 $(1+|A_u|)$ 倍的巨大电容 <strong>$C_M = (1+|A_u|)C_{b'c}$</strong>！",
                r"于是输入端总高频等效电容膨胀为 $C_\pi' = C_{b'e} + (1+|A_u|)C_{b'c}$，时间常数 $\tau_H = R_{eq} C_\pi'$ 暴增，直接把上限截止频率 $f_H = \frac{1}{2\pi \tau_H}$ 狠狠拉低！",
                r"<strong>顺带揭秘共基电路为什么高频宽带：</strong>共基放大电路基极接地、发射极输入、集电极输出，$C_{b'c}$ 一端直接接地，根本不跨接在反相输入输出之间，<strong>彻底没有密勒倍增效应</strong>，故高频性能远超共射！",
            ],
        ),
        example(
            "经典例题：单级共射电路高低频截止频率与密勒效应计算",
            r"已知某共射放大电路中频增益 $A_{um} = -100$，信号源内阻与基极电阻等效后加在 $b'$ 端的总电阻 $R_{eq} = 500\,\Omega$，晶体管极间电容 $C_{b'e} = 50\text{pF}$，$C_{b'c} = 3\text{pF}$。<br>（1）计入密勒效应后，求输入回路总等效电容 $C_\pi'$ 及上限截止频率 $f_H$；<br>（2）若电路不含任何耦合与旁路电容（直接耦合），其下限截止频率 $f_L$ 为多少？",
            r"千万别把 $C_{b'c}=3\text{pF}$ 直接和 $C_{b'e}$ 相加！必须先乘以 $(1+|A_{um}|)=101$ 做密勒放大，再用 $f_H = \frac{1}{2\pi R_{eq} C_\pi'}$ 求解！",
            [
                r"<strong>步骤 1（算密勒等效电容）：</strong><br>$$C_M = (1 + |A_{um}|)C_{b'c} = (1 + 100)\times 3\text{pF} = 303\text{pF}$$<br>$$C_\pi' = C_{b'e} + C_M = 50 + 303 = 353\text{pF} = 3.53 \times 10^{-10}\text{F}$$",
                r"<strong>步骤 2（算上限截止频率 $f_H$）：</strong><br>$$f_H = \frac{1}{2\pi R_{eq} C_\pi'} = \frac{1}{2\pi \times 500 \times 3.53 \times 10^{-10}} \approx 902\text{kHz}$$",
                r"<strong>步骤 3（直接耦合的 $f_L$）：</strong>没有耦合电容和旁路电容时，直流信号也能无衰减通过，故下限截止频率 <strong>$f_L = 0\text{Hz}$</strong>！",
            ],
            r"数值震撼对比：原本 $C_{b'c}=3\text{pF}$ 看似微不足道，经密勒放大后竟占了总电容的 $86\%$！如果没算密勒效应，算出的 $f_H$ 会虚高 6.7 倍！",
            tag="高频核心计算",
        ),
        warn(
            "频率响应概念三大易错点",
            [
                r"<strong>混淆低频与高频原因：</strong>口诀记住“<strong>大电容（耦合/旁路）卡低频，小电容（极间/分布）卡高频</strong>”！",
                r"<strong>分贝下降 $3\text{dB}$ 对应 $0.707$ 倍不是 $0.5$ 倍：</strong>电压幅值降到 $\frac{1}{\sqrt{2}} \approx 0.707$ 倍，<strong>输出功率</strong>（与电压平方成正比）才是降到一半（$0.5$ 倍）！因为 $20\lg(0.707) = 10\lg(0.5) \approx -3\text{dB}$。",
                r"<strong>$f_H$ 与增益的反比牵制：</strong>把共射放大倍数 $|A_u|$ 盲目调高，密勒电容 $C_M=(1+|A_u|)C_{b'c}$ 同步膨胀，$f_H$ 必然成比例缩水！",
            ],
        ),
        tip(
            "姬清影速记口诀",
            r"<strong>“低频耦合旁路挡，高频极间分布卡；密勒倍增 $(1+|A_u|)$，三皮法变三百皮；截止下降三 $\text{dB}$，幅值零点七零七！”</strong>",
        ),
    ),
    section(
        "ae-ch3-s2",
        "4.2 传递函数标准式与波特图（幅频/相频）折线绘制铁律",
        "必考画图与读图",
        intuition(
            r"零基础直觉：为什么波特图要把横纵坐标全取对数（$\text{dB}$ 与 $\lg f$）？",
            [
                p(
                    r"放大器的频率范围动辄从 $10\text{Hz}$ 跨到 $100\text{MHz}$（相差 $10^7$ 倍），增益从 $1$ 跨到 $10^5$——如果在普通坐标纸上画图，要么低频挤成一团看不见，要么坐标纸要铺满整个足球场！"
                ),
                p(
                    r"数学家波特（Bode）想出神招：<strong>横轴取十进制对数 $\lg f$（每增一格频率翻 10 倍，叫“十倍频程 dec”），纵轴取对数增益 $20\lg|\dot{A}_u|$（单位 $\text{dB}$）！</strong>这么一变，原本复杂无比的多级乘除法 $\dot{A}_1 \cdot \dot{A}_2 \cdot \dot{A}_3$ 瞬间变成小学的<strong>折线加减法</strong>，曲线全部变成规整的直线段！"
                ),
            ],
        ),
        formula(
            "单级阻容耦合放大电路全频段标准传递函数",
            [
                p(
                    r"$$\dot{A}_u(f) = \frac{\dot{A}_{um}}{\left(1 - \mathrm{j}\frac{f_L}{f}\right)\left(1 + \mathrm{j}\frac{f}{f_H}\right)}$$"
                ),
                ul(
                    [
                        r"<strong>低频因子 $\frac{1}{1 - \mathrm{j}\frac{f_L}{f}}$：</strong>当 $f \ll f_L$ 时，幅值 $\approx \frac{f}{f_L}$，频率每升高 $10$ 倍增益增加 $+20\text{dB}$（斜率 <strong>$+20\text{dB/dec}$</strong>）；附加相移 $\varphi_L = +\arctan\frac{f_L}{f} \in (0^\circ, +90^\circ)$。",
                        r"<strong>高频因子 $\frac{1}{1 + \mathrm{j}\frac{f}{f_H}}$：</strong>当 $f \gg f_H$ 时，幅值 $\approx \frac{f_H}{f}$，频率每升高 $10$ 倍增益下降 $-20\text{dB}$（斜率 <strong>$-20\text{dB/dec}$</strong>）；附加相移 $\varphi_H = -\arctan\frac{f}{f_H} \in (-90^\circ, 0^\circ)$。",
                    ]
                ),
            ],
        ),
        derivation(
            r"一步步推导波特图四大核心数值（$-3\text{dB}$、$\pm 20\text{dB/dec}$、$\pm 45^\circ$、相频三段折线）",
            [
                r"<strong>1. 为什么高频折线斜率正好是 $-20\text{dB/dec}$？</strong>在 $f \gg f_H$ 处，忽略 $1$ 得 $20\lg\left|\frac{1}{1+\mathrm{j}(f/f_H)}\right| \approx -20\lg\frac{f}{f_H}$。当频率 $f$ 变为原来的 $10$ 倍（增加 1 个十倍频程 dec）时，$-20\lg 10 = -20\text{dB}$！若有 $k$ 个同位置高频极点，斜率直接叠加为 <strong>$-20k\;\text{dB/dec}$</strong>！",
                r"<strong>2. 为什么 $f=f_H$ 处渐近线误差恰好是 $3\text{dB}$？</strong>折线渐近线在 $f=f_H$ 处拐点高度为 $0\text{dB}$；而精确值 $20\lg\left|\frac{1}{1+\mathrm{j}1}\right| = 20\lg\frac{1}{\sqrt{2}} = -10\lg 2 \approx -3.01\text{dB}$！同理 $f=f_L$ 处精确值也比折线低 $3\text{dB}$。",
                r"<strong>3. 为什么截止频率处附加相移正好是 $\pm 45^\circ$？</strong><br>• $f=f_L$ 时：$\varphi_L = +\arctan(1) = +45^\circ$；<br>• $f=f_H$ 时：$\varphi_H = -\arctan(1) = -45^\circ$。",
                r"<strong>4. 相频折线画法铁律（$0.1f_0 \sim 10f_0$ 两十倍频程斜坡）：</strong><br>• 在 $0.1 f_H$ 之前相移按 $0^\circ$ 画水平线；<br>• 在 $10 f_H$ 之后相移按 $-90^\circ$ 画水平线；<br>• 在 $[0.1f_H,\; 10f_H]$ 跨度 2 个十倍频程内连一条直线（斜率 <strong>$-45^\circ/\text{dec}$</strong>），恰好穿过中点 $(f_H, -45^\circ)$！低频段对称画在 $[0.1f_L,\; 10f_L]$（从 $+90^\circ$ 降到 $0^\circ$，过 $(f_L, +45^\circ)$）！",
            ],
        ),
        diagram(
            "单级反相共射电路对数幅频与相频波特图标准形貌",
            r"""
  20lg|Au| (dB)
  40dB ────────────────┬═══════════════════┬────────────────
        +20dB/dec     ╱│   中频带 (0 dB/dec) │╲   -20dB/dec
                     ╱ │◄─ 通频带 f_bw ──►│ ╲
                    ╱  f_L                 f_H ╲
  ──────────────────────────────────────────────────────────► lg f
  φ (度)
   -90° ═══╗                                       (低频超前：-180° + 90° = -90°)
  -135°     ╲   (-45°/dec)                         (f = f_L 处：-180° + 45° = -135°)
  -180°      ╚══════════════╗                      (中频固有反相：-180°)
  -225°                      ╲  (-45°/dec)         (f = f_H 处：-180° - 45° = -225°)
  -270°                       ╚═══════════         (高频滞后：-180° - 90° = -270°)
         0.1f_L   f_L  10f_L  0.1f_H  f_H  10f_H
""",
            r"盯死这张相频图！这是第 4 章自测题一(4)（ae-hw-15）的送分密码：<strong>单管共射中频是 $-180^\circ$，所以 $f=f_L$ 处总相移是 $-135^\circ$（或 $+225^\circ$），$f=f_H$ 处总相移是 $-225^\circ$（或 $+135^\circ$）！</strong>",
        ),
        example(
            "经典例题：由电路中频参数与截止频率直接写传递函数并求指定频点相移（自测题一 ae-hw-14 / ae-hw-15）",
            r"某单管共射阻容耦合放大电路的中频电压放大倍数 $\dot{A}_{um} = -100$，下限截止频率 $f_L = 20\text{Hz}$，上限截止频率 $f_H = 200\text{kHz}$。<br>（1）写出其全频段传递函数 $\dot{A}_u(f)$；<br>（2）求中频对数增益（单位 $\text{dB}$）及通频带 $f_{bw}$；<br>（3）分别计算 $f = 20\text{Hz}$、$f = 2\text{kHz}$、$f = 200\text{kHz}$ 及 $f = 2\text{MHz}$ 时输出电压 $\dot{U}_o$ 与输入电压 $\dot{U}_i$ 之间的相位差。",
            r"牢记：单管共射中频增益带负号，固有相移为 $-180^\circ$！再叠加低频超前 $+\arctan(f_L/f)$ 与高频滞后 $-\arctan(f/f_H)$。",
            [
                r"<strong>第（1）问：</strong>直接代入标准式：$$\dot{A}_u(f) = \frac{-100}{\left(1 - \mathrm{j}\frac{20}{f}\right)\left(1 + \mathrm{j}\frac{f}{2\times 10^5}\right)}$$",
                r"<strong>第（2）问：</strong>中频对数增益 $= 20\lg|-100| = 20\times 2 = 40\text{dB}$；通频带 $f_{bw} = f_H - f_L = 200000 - 20 \approx 200\text{kHz}$。",
                r"<strong>第（3）问逐频点算总相移：</strong><br>• $f = 20\text{Hz} = f_L$：高频因子可忽略，低频超前 $+45^\circ$，总相移 $\varphi = -180^\circ + 45^\circ = -135^\circ$（$\dot{U}_o$ 滞后 $\dot{U}_i$ $135^\circ$）；<br>• $f = 2\text{kHz}$（中频段，$f \gg 20\text{Hz}$ 且 $f \ll 200\text{kHz}$）：附加相移 $\approx 0^\circ$，总相移 $\varphi = -180^\circ$；<br>• $f = 200\text{kHz} = f_H$：高频滞后 $-45^\circ$，总相移 $\varphi = -180^\circ - 45^\circ = -225^\circ$（等价于超前 $+135^\circ$）；<br>• $f = 2\text{MHz} = 10 f_H$：高频滞后 $-\arctan(10) \approx -84.3^\circ$（渐近线近似 $-90^\circ$），总相移 $\varphi \approx -264.3^\circ$（折线近似 $-270^\circ$）。",
            ],
            r"反向核验：如果是同相放大器（如共集或同相运放），中频相移是 $0^\circ$，那么 $f=f_L$ 处是 $+45^\circ$，$f=f_H$ 处是 $-45^\circ$！做题第一眼先看中频有没有负号！",
            tag="必考基础题",
        ),
        warn(
            "波特图高频扣分细节",
            [
                r"<strong>千万区分“附加相移”与“总相移”：</strong>题目若问“在 $f=f_H$ 处附加相移是多少”，答 $-45^\circ$；若问“单管共射在 $f=f_H$ 处输出与输入的相位差”，答 $-225^\circ$（或 $+135^\circ$）！",
                r"<strong>低频因子虚部符号是减号：</strong>$\frac{1}{1 - \mathrm{j}\frac{f_L}{f}}$（减号才产生超前正相移！），高频因子才是加号 $\frac{1}{1 + \mathrm{j}\frac{f}{f_H}}$，绝对不要写反！",
            ],
        ),
        tip(
            "姬清影速记口诀",
            r"<strong>“低减高加极点式，每过一极降二十；低频超前高滞后，反相别忘减一百八！”</strong>",
        ),
    ),
    section(
        "ae-ch3-s3",
        r"4.3 由折线波特图反推传递函数 $\dot{A}_u(f)$（期末压轴必考）",
        "必考大题",
        intuition(
            "零基础直觉：考试最爱给你一张折线图反过来写公式，怎么做到 100% 一眼写对？",
            [
                p(
                    r"看波特图写传递函数其实就像<strong>看海拔爬坡地图</strong>：平地（$0\text{dB/dec}$）高度告诉你中频增益 $|\dot{A}_{um}|$；每遇到一个<strong>向下拐弯 $-20\text{dB/dec}$ 的拐点</strong>，说明多了一个高频极点 $\left(1+\mathrm{j}\frac{f}{f_{Hk}}\right)$（如果一次猛拐 $-40\text{dB/dec}$，说明该频率处叠了<strong>两个重极点</strong>，写平方！）；每从左往右爬上平地前有一个 <strong>$+20\text{dB/dec}$ 的拐点</strong>，说明是一个低频极点 $\left(1-\mathrm{j}\frac{f_{Lk}}{f}\right)$！"
                ),
            ],
        ),
        principle(
            "一、看折线波特图反推传递函数四步黄金模板",
            [
                table(
                    ["步骤", "观察位置", "读取信息与写入规则"],
                    [
                        [
                            r"<strong>第 1 步</strong>",
                            r"中频水平段高度 $L_m$（$\text{dB}$）",
                            r"算中频幅值 $|\dot{A}_{um}| = 10^{L_m / 20}$（如 $40\text{dB}\to 100$，$60\text{dB}\to 1000$，$26\text{dB}\to 20$）",
                        ],
                        [
                            r"<strong>第 2 步</strong>",
                            r"相频图的中频水平线",
                            r"确定 $\dot{A}_{um}$ 符号！中频相移为 <strong>$0^\circ$（或 $-360^\circ$）写正号 $+$</strong>；为 <strong>$-180^\circ$（或 $+180^\circ$）写负号 $-$</strong>！",
                        ],
                        [
                            r"<strong>第 3 步</strong>",
                            r"低频段每个折点 $f_{Lk}$ 的斜率变化量 $\Delta k$",
                            r"斜率从 $+20 \to 0$：分母乘 $(1 - \mathrm{j}\frac{f_{L1}}{f})$；从 $+40 \to +20 \to 0$：两个低频极点各乘一次；若直接从 $+40 \to 0$：写平方 $(1-\mathrm{j}\frac{f_L}{f})^2$！",
                        ],
                        [
                            r"<strong>第 4 步</strong>",
                            r"高频段每个折点 $f_{Hk}$ 的斜率变化量 $\Delta k$",
                            r"斜率每向下变陡 $-20\text{dB/dec}$，分母就乘一个 $(1 + \mathrm{j}\frac{f}{f_{Hk}})$；若一次变陡 $-40\text{dB/dec}$，写平方 $(1+\mathrm{j}\frac{f}{f_{Hk}})^2$！",
                        ],
                    ],
                ),
            ],
        ),
        derivation(
            r"极易错的隐藏考点：给定多极点折线图，怎么反算“真实下/上限截止频率”与 $0\text{dB}$ 穿越频率？",
            [
                r"<strong>1. 反算穿越 $0\text{dB}$ 的频率 $f_T$（增益降到 $1$ 的频率）：</strong>不用代复数方程，直接顺着折线斜率走！例如中频 $60\text{dB}$，$f_{H1}=10^4\text{Hz}$ 后以 $-20\text{dB/dec}$ 下降到 $f_{H2}=10^5\text{Hz}$（降了 $1$ 个十倍频程，掉 $20\text{dB}$，此时高度 $40\text{dB}$）；$f_{H2}$ 之后变成 $-40\text{dB/dec}$，还要再降 $40\text{dB}$ 才到 $0\text{dB}$，恰好需要 $\frac{40}{40} = 1$ 个十倍频程，故 $0\text{dB}$ 穿越点正好在 <strong>$10^6\text{Hz}$</strong>！",
                r"<strong>2. 双极点距离较远时的通频带近似：</strong>若两个高频极点满足 $f_{H2} \ge 4 f_{H1}$，则低一点的 $f_{H1}$ 叫<strong>主极点</strong>，整个电路的上限截止频率近似就等于主极点 $f_H \approx f_{H1}$；若两个高频极点重合 $f_{H1} = f_{H2} = f_0$，则由 $\left|\frac{1}{(1+\mathrm{j}f/f_0)^2}\right| = \frac{1}{\sqrt{2}} \Rightarrow 1+(f/f_0)^2 = \sqrt{2} \Rightarrow f_H = f_0\sqrt{\sqrt{2}-1} \approx 0.644\,f_0$！",
            ],
        ),
        example(
            "经典例题：由多级放大电路幅频+相频波特图反推完整传递函数（自测题三 & 习题 4.2 ae-hw-17/18）",
            r"已知某多级放大电路的对数幅频与相频渐近线特征如下：<br>• 中频段水平高度为 $60\text{dB}$，对应中频段相移为 $-180^\circ$；<br>• 低频段在 $f \lt 100\text{Hz}$ 时以 $+20\text{dB/dec}$ 上升至 $100\text{Hz}$ 折平（无更低频拐点）；<br>• 高频段在 $f = 10^4\text{Hz}$ 处向下拐折为 $-20\text{dB/dec}$，在 $f = 10^5\text{Hz}$ 处进一步向下拐折为 $-60\text{dB/dec}$。<br>试求：<br>（1）该放大电路的中频增益 $\dot{A}_{um}$ 及完整传递函数 $\dot{A}_u(f)$；<br>（2）该电路至少由几级共射电路组成？说明理由；<br>（3）估算电路的通频带 $f_{bw}$ 以及频率 $f \to \infty$ 时的极限相移。",
            r"逐一核对四要素：中频高度 $60\text{dB}$ + 中频相移 $-180^\circ$ + 低频斜率跳变 $20$（1 个极点）+ 高频斜率跳变 $0 \to -20 \to -60$（分别跳了 $-20$ 和 $-40$，共 <strong>3 个高频极点</strong>！）。",
            [
                r"<strong>第（1）问（求 $\dot{A}_{um}$ 与传递函数）：</strong><br>中频幅值 $|\dot{A}_{um}| = 10^{60/20} = 10^3 = 1000$；因中频相移为 $-180^\circ$，故 <strong>$\dot{A}_{um} = -1000$</strong>！<br>• 低频段：在 $f_L = 100\text{Hz}$ 处斜率由 $+20 \to 0$，含 1 个低频极点 $\left(1 - \mathrm{j}\frac{100}{f}\right)$；<br>• 高频段：在 $10^4\text{Hz}$ 处斜率变化 $-20\text{dB/dec}$ → 1 个极点 $\left(1+\mathrm{j}\frac{f}{10^4}\right)$；在 $10^5\text{Hz}$ 处斜率由 $-20 \to -60$，变化了 <strong>$-40\text{dB/dec}$</strong> → <strong>2 个重极点</strong> $\left(1+\mathrm{j}\frac{f}{10^5}\right)^2$！<br>完整传递函数：$$\dot{A}_u(f) = \frac{-1000}{\left(1 - \mathrm{j}\frac{100}{f}\right)\left(1 + \mathrm{j}\frac{f}{10^4}\right)\left(1 + \mathrm{j}\frac{f}{10^5}\right)^2}$$",
                r"<strong>第（2）问（判断级数）：</strong>高频段最终斜率达到 $-60\text{dB/dec}$，说明含有 3 个高频极点，至少由 <strong>3 级</strong>基本放大电路组成；又因为中频相移为 $-180^\circ$（奇数次反相），所以包含奇数个共射级（如 3 级共射，$-180^\circ \times 3 = -540^\circ \equiv -180^\circ$）。",
                r"<strong>第（3）问（通频带与极限相移）：</strong>由于 $10^5\text{Hz} = 10 \times 10^4\text{Hz} \gg 10^4\text{Hz}$，主极点决定 $f_H \approx 10^4\text{Hz} = 10\text{kHz}$，$f_L = 100\text{Hz}$，通频带 $f_{bw} = 10000 - 100 = 9.9\text{kHz} \approx 10\text{kHz}$。<br>当 $f \to \infty$ 时，3 个高频极点共贡献 $3 \times (-90^\circ) = -270^\circ$ 附加相移，叠加中频 $-180^\circ$，极限相移为 <strong>$-180^\circ - 270^\circ = -450^\circ$</strong>！",
            ],
            r"核验超级细节：看到 $-20 \to -60$ 时，斜率<strong>变化量</strong>是 $-40\text{dB/dec}$，所以 $10^5\text{Hz}$ 处是<strong>平方（2 阶）</strong>，不是 3 阶！很多同学一看到 $-60$ 就顺手写成三次方，直接痛失全题分！",
            tag="期末压轴真题",
        ),
        warn(
            "看图写传递函数必防三坑",
            [
                r"<strong>看斜率“变化量 $\Delta k$”，别看绝对斜率！</strong>从 $-20\text{dB/dec}$ 拐成 $-60\text{dB/dec}$，变化量是 $-40\text{dB/dec}$，说明该折点是 2 阶（平方），加上前面那个 1 阶总计才是 3 阶。",
                r"<strong>忘记查中频相移定正负号：</strong>如果题目同时给了幅频图和相频图，一定看相频图的中频线是 $0^\circ$ 还是 $-180^\circ$ 来决定分子写 $+A_{um}$ 还是 $-A_{um}$！",
                r"<strong>没有低频斜坡（水平一直向左延伸到 $f\to 0$）：</strong>说明是<strong>直接耦合</strong>放大电路，$f_L=0$，传递函数分母里<strong>不要写</strong> $(1-\mathrm{j}f_L/f)$！",
            ],
        ),
        tip(
            "姬清影速记口诀",
            r"<strong>“中频高度算幅值，相频水平定正负；左爬几阶写低极，右跌看差不看值！”</strong>",
        ),
    ),
    section(
        "ae-ch3-s4",
        "4.4 多级放大电路频率响应与增益带宽积守恒",
        "高频概念与计算",
        intuition(
            r"零基础直觉：把 3 个通频带都是 $100\text{kHz}$ 的放大器串联在一起，总带宽还是 $100\text{kHz}$ 吗？",
            [
                p(
                    r"<strong>绝对不是！总带宽一定会变窄！</strong>道理像过三道安检门：在 $f = 100\text{kHz}$ 处，第一级增益衰减了 $-3\text{dB}$（剩 $0.707$ 倍），第二级又衰减 $-3\text{dB}$，第三级再衰减 $-3\text{dB}$——三级叠加已经狂跌了 <strong>$-9\text{dB}$</strong>（只剩 $0.707^3 = 0.354$ 倍）！所以总增益掉到 $-3\text{dB}$ 的位置必然大幅提前，$f_H$ 变小、$f_L$ 变大，通频带整体向中间收窄！"
                ),
            ],
        ),
        formula(
            "多级相同单极点级联的截止频率公式与增益带宽积",
            [
                p(
                    r"<strong>1. $n$ 级完全相同的单极点放大器级联（精确解析式）：</strong>$$f_{Hn} = f_H \sqrt{2^{1/n} - 1}, \qquad f_{Ln} = \frac{f_L}{\sqrt{2^{1/n} - 1}}$$"
                ),
                p(
                    r"<strong>2. 各级截止频率不同时的工程估算式（极实用！）：</strong>$$f_L \approx 1.1\sqrt{f_{L1}^2 + f_{L2}^2 + \cdots + f_{Ln}^2}, \qquad \frac{1}{f_H} \approx 1.1\sqrt{\frac{1}{f_{H1}^2} + \frac{1}{f_{H2}^2} + \cdots + \frac{1}{f_{Hn}^2}}$$"
                ),
                p(
                    r"<strong>3. 增益带宽积（Gain-Bandwidth Product, GBW）近似守恒：</strong>$$|A_{um}| \cdot f_{bw} \approx |A_{um}| \cdot f_H \approx \text{常数} \quad (\text{单管受特征频率 } f_T \text{ 制约})$$"
                ),
            ],
        ),
        derivation(
            r"一步步推导 $n$ 级相同放大器级联 $f_{Hn} = f_H\sqrt{2^{1/n}-1}$",
            [
                r"单级高频幅频表达式为 $\left|\frac{\dot{A}_u}{\dot{A}_{um}}\right| = \frac{1}{\sqrt{1+(f/f_H)^2}}$。",
                r"$n$ 级完全相同的放大器串联后，总归一化幅值为单级的 $n$ 次方：$$\left|\frac{\dot{A}_{u\text{总}}}{\dot{A}_{um\text{总}}}\right| = \frac{1}{\left[1 + (f/f_H)^2\right]^{n/2}}$$",
                r"根据总上限截止频率 $f_{Hn}$ 的定义，令上式等于 $\frac{1}{\sqrt{2}}$（即 $-3\text{dB}$）：$$\left[1 + \left(\frac{f_{Hn}}{f_H}\right)^2\right]^{n/2} = 2^{1/2} \implies 1 + \left(\frac{f_{Hn}}{f_H}\right)^2 = 2^{1/n}$$",
                r"移项开平方立即得证：$$f_{Hn} = f_H \sqrt{2^{1/n} - 1}$$<br>• $n=2$ 时：$\sqrt{\sqrt{2}-1} \approx 0.644$（两级相同，上限缩为 $64.4\%$，下限抬高为 $1.55$ 倍！）；<br>• $n=3$ 时：$\sqrt{2^{1/3}-1} \approx 0.510$（三级相同，带宽直接砍半！）。",
            ],
        ),
        example(
            "经典例题：两级相同放大电路级联后的增益与通频带变化",
            r"已知单级阻容耦合放大电路的中频增益为 $30\text{dB}$，下限截止频率 $f_{L1} = 50\text{Hz}$，上限截止频率 $f_{H1} = 100\text{kHz}$。现将两级完全相同的该放大电路级联（设级间互不影响负载效应），求总中频对数增益、总下限截止频率 $f_{L2}$ 和总上限截止频率 $f_{H2}$。",
            r"对数增益直接相加（$30+30=60\text{dB}$），上下限截止频率分别乘以和除以缩窄系数 $\sqrt{\sqrt{2}-1}\approx 0.644$！",
            [
                r"<strong>步骤 1（总中频增益）：</strong>两级增益相乘 $\Leftrightarrow$ 对数分贝相加：$20\lg|A_{u\text{总}}| = 30\text{dB} + 30\text{dB} = 60\text{dB}$（即 $1000$ 倍）。",
                r"<strong>步骤 2（算缩窄系数）：</strong>$n=2$ 时，$\sqrt{2^{1/2} - 1} = \sqrt{1.414 - 1} = \sqrt{0.414} \approx 0.644$。",
                r"<strong>步骤 3（总上下限截止频率）：</strong><br>$$f_{H2} = 0.644 \times 100\text{kHz} = 64.4\text{kHz}$$<br>$$f_{L2} = \frac{50\text{Hz}}{0.644} \approx 77.6\text{Hz}$$<br>通频带由单级的 $100\text{kHz}$ 收窄至 $64.3\text{kHz}$。",
            ],
            r"直觉检验：如果其中一级带宽很宽（如 $f_{H2}=1\text{MHz}$），另一级很窄（$f_{H1}=100\text{kHz}$），则总带宽几乎完全由短板级 $100\text{kHz}$ 决定（木桶效应）！",
            tag="经典级联频响",
        ),
        warn(
            "高频细节避坑",
            [
                r"<strong>判断题陷阱：</strong>“多级放大电路级联后，放大倍数增大，通频带也随之展宽”——<strong>大错！</strong>级联一定使通频带<strong>变窄</strong>！只有引入<strong>交流负反馈</strong>（第 5 章）才能用牺牲增益换来通频带展宽！",
                r"<strong>晶体管特征频率 $f_T$ 与 $f_\beta$ 的关系：</strong>共射短路电流放大系数降到 $0.707\beta_0$ 时的频率叫 $f_\beta$，降到 $1$ 时的频率叫特征频率 $f_T$，满足 <strong>$f_T \approx \beta_0 f_\beta$</strong>，而共基截止频率 $f_\alpha \approx f_T$（远高于 $f_\beta$！）。",
            ],
        ),
        tip(
            "姬清影速记口诀",
            r"<strong>“级联增增益、频带必变窄；两级缩六成四，三级直接砍一半；增益带宽积守恒，想宽频带找负反馈！”</strong>",
        ),
    ),
]
