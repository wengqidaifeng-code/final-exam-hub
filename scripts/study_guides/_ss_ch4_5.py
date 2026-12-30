# -*- coding: utf-8 -*-
"""Signals & Systems study guide sections: Chapter 6 (ch=4) and Chapter 7 (ch=5)."""

from .builder import (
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

CH4_SECTIONS = [
    section(
        "ss-ch4-s1",
        "6.1–6.2 模相意义、不失真传输与群时延",
        "必考概念",
        intuition(
            "零基础物理直觉：为什么图像“相位定轮廓”、信号“相位变弯就散架”？",
            [
                r"任何一个复频谱都能拆成<strong>幅频（模 $|X(j\omega)|$）</strong>和<strong>相频（相位 $\angle X(j\omega)$）</strong>两部分。奥本海姆第 6 章开头做了一个震碎三观的经典图像实验：把图 A（比如人脸）的<strong>相位</strong>，和图 B（比如大楼）的<strong>幅度</strong>硬拼在一起做二维傅里叶逆变换，猜猜重建出的照片像谁？像<strong>图 A（人脸）</strong>！这雄辩地证明了：<strong>频谱的模值主要携带亮度/能量对比信息，而相位承载着图像的轮廓边缘与时空结构信息</strong>！",
                r"那什么才叫<strong>无失真传输</strong>？你打电话给朋友，只要声音只是整体变轻了一点（乘常数 $k$）并且因为光速传播整体晚到了 $t_0$ 秒（延时 $t_0$），波形形状毫发无损，即 $y(t)=kx(t-t_0)$，这就叫完全不失真！翻成频域语言：所有频率成分的增益必须一样平（$|H(j\omega)|=k$），而且<strong>相位必须是一条穿过原点的直线 $\angle H(j\omega)=-\omega t_0$</strong>！",
                r"为什么相位必须是直线？因为只有相位斜率处处相等时，低频鼓点和高频人声穿过信道所花的延时（<strong>群时延 $\tau(\omega)=-\frac{\mathrm{d}\angle H(j\omega)}{\mathrm{d}\omega}$</strong>）才完全相同！如果相位是一条弯曲线，高频跑得快、低频跑得慢，原本齐步走的一段脉冲波包跑完信道后就会散架拖尾，这就是破坏力极大的<strong>相位失真（色散）</strong>。",
            ],
        ),
        principle(
            "核心定理：实系统正弦稳态响应、无失真条件与群时延",
            [
                r"<strong>实 LTI 系统正弦稳态响应公式（作业 6.1 核心定理）</strong>：当实冲激响应系统 $h(t)$ 输入单频余弦 $x(t)=A_0\cos(\omega_0 t+\phi_0)$ 时，输出仍是同频余弦，只是幅度乘 $|H(j\omega_0)|$、相位加 $\angle H(j\omega_0)$：$$y(t)=A_0|H(j\omega_0)|\cos\big(\omega_0 t+\phi_0+\angle H(j\omega_0)\big)$$ 注意：离散 LTI 系统完全同理，只需换成 $H(e^{j\omega_0})$！",
                r"<strong>无失真传输充要条件（仅需在输入信号有效带宽内满足！）</strong>：① 时域：$y(t)=kx(t-t_0)$；② 冲激响应：$h(t)=k\delta(t-t_0)$；③ 频域：$H(j\omega)=ke^{-j\omega t_0}$，即幅频为非零常数 $|H(j\omega)|=k$，相频为<strong>过原点的线性相位</strong> $\angle H(j\omega)=-\omega t_0$（注意：对实信号，若允许相位是 $-\omega t_0\pm m\pi$ 仅翻转正负号，也常视为无波形失真；但若相位截距是非 $\pi$ 倍数的常数 $\phi_0$，则各频率相移不同步，会产生相位失真，尽管群时延仍是常数！）。",
                r"<strong>线性相位 vs 非线性相位</strong>：线性相位系统的群时延 $\tau(\omega)=t_0$ 为常数，保证信号包络无色散地整体延时 $t_0$；非线性相位系统的群时延随 $\omega$ 变化，引起严重波形畸变。",
            ],
        ),
        table(
            ["失真类型", "频域违背的条件", "时域直观表现", "典型物理案例"],
            [
                [r"<strong>无失真传输</strong>", r"$|H(j\omega)|=k,\;\angle H(j\omega)=-\omega t_0$", r"$y(t)=kx(t-t_0)$，波形严丝合缝", r"理想无损同轴电缆、带内平坦线性相位滤波器"],
                [r"<strong>幅度失真</strong>", r"$|H(j\omega)|$ 在带宽内不平坦", r"高低音比例失衡、方波边缘变圆", r"零相位理想低通削去高频谐波"],
                [r"<strong>相位失真</strong>", r"$\angle H(j\omega)$ 非线性（$\tau(\omega)$ 非常数）", r"脉冲波包展宽、尖峰变成歪斜拖尾", r"全通网络（$|H|\equiv 1$ 但相频弯曲）造成严重波形畸变"],
            ],
        ),
        diagram(
            "无失真系统的理想幅频与相频特性（在信号带宽 [-wM, wM] 内）",
            r"""
  幅频特性 |H(jw)|                       相频特性 ∠H(jw)
       ^                                       ^
   k --+---===============               \     |
       |   :             :                \    |
       |   :             :                 \   |  斜率 = -t0
   ----+---+------+------+----> w     ------+--+--+----------> w
         -wM      0      wM                  0  \    (必须过原点!)
                                                 \
  常数增益 k（无幅度失真）               群时延 τ(w) = -d(∠H)/dw = t0
""",
            "记住：全通系统幅频恒为 1 毫无幅度失真，却可以因为相位非线性让方波彻底面目全非！",
        ),
        formula(
            "无失真传输与群时延定义式",
            [
                r"<strong>无失真系统频率响应</strong>：$$H(j\omega) = k e^{-j\omega t_0} \iff |H(j\omega)|=k,\quad \angle H(j\omega)=-\omega t_0 \quad (|\omega|\le\omega_M)$$",
                r"<strong>群时延（Group Delay）定义</strong>：$$\tau(\omega) = -\frac{\mathrm{d}}{\mathrm{d}\omega}\big\{\angle H(j\omega)\big\}$$",
                r"<strong>相位延时 vs 群时延</strong>：单频载波本身经历相位延时 $\tau_p(\omega)=-\frac{\angle H(j\omega)}{\omega}$，而窄带调制信号的包络经历群时延 $\tau_g(\omega)=-\frac{\mathrm{d}\angle H(j\omega)}{\mathrm{d}\omega}$；仅当相位过原点线性时两者才相等（都等于 $t_0$）。",
            ],
        ),
        derivation(
            "一步步严格推导：窄带波包群时延物理意义与实系统正弦响应定理",
            [
                r"<strong>(1) 为什么包络延迟等于相位导数的相反数（群时延推导）？</strong>设一窄带信号 $x(t)$ 的频谱集中在载频 $\omega_0$ 附近极小区间内。把系统相频 $\angle H(j\omega)$ 在 $\omega=\omega_0$ 处做一阶泰勒展开：$$\angle H(j\omega) \approx \angle H(j\omega_0) + \left.\frac{\mathrm{d}\angle H(j\omega)}{\mathrm{d}\omega}\right|_{\omega_0}(\omega-\omega_0) = -\phi_0 - \tau(\omega_0)(\omega-\omega_0)$$ 设带宽内 $|H(j\omega)|\approx |H(j\omega_0)|=A$，则频域输出 $Y(j\omega)\approx A e^{-j[\phi_0-\omega_0\tau(\omega_0)]}\cdot X(j\omega)e^{-j\omega\tau(\omega_0)}$！注意看最后那个线性因子 $e^{-j\omega\tau(\omega_0)}$——由时移性质，它把整个信号包络精准延时了 <strong>$\tau(\omega_0)=-\frac{\mathrm{d}\angle H}{\mathrm{d}\omega}\Big|_{\omega_0}$</strong> 秒！这就是“群时延”名称的物理由来。",
                r"<strong>(2) 推导实系统正弦响应定理（作业 6.1）</strong>：因为 $h(t)$ 为实函数，其频响满足共轭对称性 $H(-j\omega_0)=H^*(j\omega_0)=|H(j\omega_0)|e^{-j\angle H(j\omega_0)}$。用欧拉公式拆开输入 $x(t)=\frac{1}{2}e^{j\phi_0}e^{j\omega_0 t}+\frac{1}{2}e^{-j\phi_0}e^{-j\omega_0 t}$，由特征函数性质分别乘以 $H(j\omega_0)$ 与 $H(-j\omega_0)$：$$y(t)=\frac{1}{2}|H(j\omega_0)|\left[e^{j(\omega_0 t+\phi_0+\angle H(j\omega_0))}+e^{-j(\omega_0 t+\phi_0+\angle H(j\omega_0))}\right]=|H(j\omega_0)|\cos\big(\omega_0 t+\phi_0+\angle H(j\omega_0)\big)$$ 证毕！",
            ],
        ),
        example(
            "例题 1：实系统正弦稳态响应证明与数值计算（对齐作业 6.1 原题）",
            r"已知连续因果稳定实 LTI 系统的单位冲激响应为 $h(t)=e^{-2t}u(t)$。(1) 若输入 $x(t)=3\cos(2t+\frac{\pi}{6})$，求稳态输出 $y(t)$；(2) 若将系统改为全通系统 $H_a(j\omega)=\frac{1-j\omega}{1+j\omega}$，求其幅频特性、相频特性与群时延 $\tau(\omega)$。",
            r"第 (1) 题先求 $H(j\omega)=\frac{1}{2+j\omega}$ 并代入 $\omega_0=2$ 算出模和相角；第 (2) 题计算全通系统的相角并对其关于 $\omega$ 求导取负！",
            [
                r"<strong>(1) 求正弦稳态输出</strong>：查表得 $H(j\omega)=\frac{1}{2+j\omega}$。代入 $\omega_0=2$：$$H(j2)=\frac{1}{2+j2}=\frac{1}{2\sqrt{2}}e^{-j\frac{\pi}{4}}$$ 即 $|H(j2)|=\frac{1}{2\sqrt{2}},\;\angle H(j2)=-\frac{\pi}{4}$。套用实系统正弦响应公式得：$$y(t)=3\cdot\frac{1}{2\sqrt{2}}\cos\!\left(2t+\frac{\pi}{6}-\frac{\pi}{4}\right)=\frac{3\sqrt{2}}{4}\cos\!\left(2t-\frac{\pi}{12}\right)$$",
                r"<strong>(2) 求一阶全通系统群时延</strong>：$|H_a(j\omega)|=\frac{|1-j\omega|}{|1+j\omega|}=\frac{\sqrt{1+\omega^2}}{\sqrt{1+\omega^2}}\equiv 1$（全频带平坦！）。相频为 $\angle H_a(j\omega)=-\arctan\omega-\arctan\omega=-2\arctan\omega$。",
                r"求群时延：$$\tau(\omega)=-\frac{\mathrm{d}}{\mathrm{d}\omega}(-2\arctan\omega)=\frac{2}{1+\omega^2}$$ 可见群时延在直流 $\omega=0$ 处为 $2\,\text{s}$，高频时趋于 $0$，各频率延时不等，因此全通系统虽无幅度失真，却会产生显著<strong>相位失真</strong>！",
            ],
            r"关键核验：一阶全通群时延 $\tau(\omega)=\frac{2}{1+\omega^2}\gt 0$ 恒正，符合因果物理系统只能“延时”而不能“超前”的规律！",
            tag="作业原题",
        ),
        example(
            "例题 2：常数相位截距与群时延辨析（对齐第 6 章高频填空）",
            r"已知某 LTI 系统在通带 $|\omega|\le 10$ 内的频率响应为 $H(j\omega)=2e^{-j(0.5+4\omega)}$。(1) 求该系统在通带内的群时延 $\tau(\omega)$；(2) 该系统对基带信号 $x(t)=\cos(t)+\cos(3t)$ 是否属于无失真传输？",
            r"群时延只看相频对 $\omega$ 的导数（常数截距 $-0.5$ 求导直接归零）；但判断严格无失真传输时，必须看相频是否<strong>过原点</strong>！",
            [
                r"<strong>(1) 计算群时延</strong>：相频 $\angle H(j\omega)=-0.5-4\omega$，对其求导取负得：$$\tau(\omega)=-\frac{\mathrm{d}}{\mathrm{d}\omega}(-0.5-4\omega)=4$$",
                r"<strong>(2) 检验无失真性</strong>：代入两频点 $\omega_1=1,\;\omega_2=3$ 得输出 $y(t)=2\cos(t-4-0.5)+2\cos(3t-12-0.5)=2\cos((t-4)-0.5)+2\cos(3(t-4)-0.5)$。由于两个分量各自都额外减了 $0.5\,\text{rad}$，对应的时间平移分别是 $4.5\,\text{s}$ 和 $4.167\,\text{s}$，无法写成 $2x(t-t_0)$ 的形式！因此该系统<strong>存在相位失真（不是严格无失真传输）</strong>！",
            ],
            r"深度领悟：群时延为常数 $\tau(\omega)=t_0$ 仅保证“窄带信号包络”不失真；对基带多频信号实现严格无失真，必须满足相频<strong>过原点直线</strong> $\angle H(j\omega)=-\omega t_0$（截距为 $0$ 或 $\pi$ 的整数倍）！",
            tag="高频填空",
        ),
        warn(
            "高频避坑：模相、无失真与群时延 4 大常考坑",
            [
                r"<strong>二维图像模相作用记反</strong>：死记“<strong>模管亮度，相管轮廓（结构）</strong>”！考试常故意把选项写成“模决定轮廓、相位决定亮度”，千万别中计。",
                r"<strong>群时延定义漏写负号</strong>：群时延 $\tau(\omega)=-\frac{\mathrm{d}}{\mathrm{d}\omega}\{\angle H(j\omega)\}$ 必须带<strong>负号</strong>！因为延时 $e^{-j\omega t_0}$ 的相位斜率是 $-t_0$，加上负号才得出正的延时时间 $+t_0$。",
                r"<strong>误认为全通系统 $|H(j\omega)|=1$ 就是无失真系统</strong>：大错！全通系统只是“无幅度失真”，如果相频非线性，输出波形依然会严重扭曲。",
                r"<strong>认为无失真必须要求在全频率轴 $(-\infty,+\infty)$ 都满足 $H(j\omega)=ke^{-j\omega t_0}$</strong>：错误！只需在<strong>输入信号占有的有效频带内</strong>满足即可，带外频响长什么样毫不影响该信号！",
            ],
        ),
        tip(
            "名师口诀与速记闭环",
            [
                r"<strong>口诀</strong>：“<strong>模定亮度相定形，无失真看幅平直；相位过原才真线，群时延是负相导；全通幅平仍相畸，只管带内不管外</strong>。”",
                r"<strong>核心自查</strong>：写任何无失真条件，立刻同时写出三件套：$y(t)=kx(t-t_0)\iff h(t)=k\delta(t-t_0)\iff H(j\omega)=ke^{-j\omega t_0}$。",
            ],
        ),
    ),
    section(
        "ss-ch4-s2",
        "6.2.4 对数模与一阶系统 Bode 图",
        "高频绘图",
        intuition(
            "零基础物理直觉：为什么工程师偏爱用分贝（dB）画 Bode 折线图？",
            [
                r"模拟电路和自动控制里，信号频率动辄从 $1\,\text{rad/s}$ 跨越到 $10^7\,\text{rad/s}$，电压增益从 $1000$ 掉到 $0.001$。如果用普通线性坐标画 $|H(j\omega)|$，低频部分挤成一根针，高频衰减贴在横轴上根本看不出任何细节！",
                r"于是贝尔实验室的科学家 Bode（波特）提出一个天才方案——<strong>双对数坐标系（Bode 图）</strong>：横轴取对数 $\lg\omega$（每走一格代表频率翻 $10$ 倍，叫一个<strong>十倍频程 dec</strong>），纵轴取<strong>分贝（dB）</strong>即 $20\lg|H(j\omega)|$！这一招立刻解锁三大神技：① 把百万倍动态范围压缩到一张 A4 纸里；② 级联系统的复数乘积 $H(j\omega)=H_1(j\omega)H_2(j\omega)$，取对数后幅度直接<strong>相加</strong>、相位本来就<strong>相加</strong>，拼积木一样画出任意高阶系统曲线；③ 像 $\frac{1}{\omega\tau}$ 这种弯曲双曲线，取完对数瞬间变成一条笔直的<strong>$-20\,\text{dB/dec}$ 斜直线</strong>，拿把直尺 10 秒钟就能画完！",
            ],
        ),
        principle(
            "核心规格：常用 dB 换算、一阶系统 Bode 折线标准与使用禁忌",
            [
                r"<strong>分贝（dB）为什么乘 20 而不是 10？</strong>功率比定义为 $10\lg\frac{P_2}{P_1}$，而功率与电压/幅度平方成正比（$P\propto |H|^2$），故幅度比自然是 $10\lg|H|^2=20\lg|H|$！",
                r"<strong>一阶典型低通环节 $H(j\omega)=\frac{1}{1+j\omega\tau}$ 的 Bode 图（必背！）</strong>：核心特征点是<strong>折转（转折）频率 $\omega_c=\frac{1}{\tau}$</strong>。幅频渐近线由两段直线在 $\omega=\frac{1}{\tau}$ 处拼接而成：低频段 $0\,\text{dB}$ 水平线，高频段斜率 <strong>$-20\,\text{dB/dec}$</strong>（等价于 $-6\,\text{dB/oct}$，即频率翻倍降 $6\,\text{dB}$）；在折转点处渐近线为 $0\,\text{dB}$，而精确值为 <strong>$-10\lg 2\approx -3\,\text{dB}$</strong>（这就是最大误差点！）。",
                r"<strong>Bode 图的两大禁用场景（高频判断题！）</strong>：① 幅频在某频点或阻带严格等于 $0$ 的系统（如理想滤波器、带陷波零点的系统），因为 $\lg 0\to -\infty$ 没法画对数模；② <strong>离散时间系统</strong>因为有效频率仅限于有限区间 $[0,\pi]$，一般也不采用对数频率坐标绘制 Bode 图！",
            ],
        ),
        table(
            ["频段 / 参数", "一阶幅频 $20\\lg|H(j\\omega)|$（dB）", "一阶相频 $\\angle H(j\\omega)$（rad / 度）", "精确值 vs 渐近折线误差"],
            [
                [r"<strong>低频段 $\omega\le\frac{0.1}{\tau}$</strong>", r"$0\,\text{dB}$ 水平线", r"$0\,\text{rad}$（$0^\circ$）水平线", r"幅频几乎无误差；$\frac{0.1}{\tau}$ 处相频误差 $+5.7^\circ$"],
                [r"<strong>折转频率 $\omega=\frac{1}{\tau}$</strong>", r"渐近线 $0\,\text{dB}$；精确 <strong>$-3\,\text{dB}$</strong>", r"<strong>$-\frac{\pi}{4}$</strong>（$-45^\circ$）", r"幅频最大误差 $-3\,\text{dB}$；相频误差 $0^\circ$"],
                [r"<strong>过渡带 $\frac{0.1}{\tau}\sim\frac{10}{\tau}$</strong>", r"左平右斜，光滑圆角过 $-3\,\text{dB}$", r"斜线 $-\frac{\pi}{4}[\lg(\omega\tau)+1]$（每 dec 降 $45^\circ$）", r"最大相频误差 $\approx 5.7^\circ$"],
                [r"<strong>高频段 $\omega\ge\frac{10}{\tau}$</strong>", r"斜率 <strong>$-20\,\text{dB/dec}$</strong> 直线", r"$-\frac{\pi}{2}$（$-90^\circ$）水平线", r"$\frac{10}{\tau}$ 处相频误差 $-5.7^\circ$，再高趋于 $0$"],
            ],
        ),
        table(
            ["线性幅度增益 $|H|$", "$0.01$", "$0.1$", "$\\frac{1}{\\sqrt{2}}\\approx 0.707$", "$1$", "$2$", "$10$", "$100$"],
            [
                [r"<strong>对应分贝（dB）</strong>", r"$-40\,\text{dB}$", r"$-20\,\text{dB}$", r"<strong>$-3\,\text{dB}$</strong>", r"$0\,\text{dB}$", r"<strong>$+6\,\text{dB}$</strong>", r"$+20\,\text{dB}$", r"$+40\,\text{dB}$"],
            ],
        ),
        diagram(
            "一阶系统 H(jw) = 1 / (1 + jwτ) 的 Bode 幅频图与相频图（渐近折线）",
            r"""
  20lg|H| (dB)
    0 +--------------------+ (折转频率 wc = 1/τ，精确点在此下方 -3dB)
      |                    |\
  -20 +                    | \  斜率 = -20 dB/dec
      |                    |  \
  -40 +                    |   \
      +--------+-----------+----+--------+----> lg(w)
            0.1/τ        1/τ  10/τ    100/τ

  ∠H (rad)
    0 +--------+
      |         \   斜率 = -pi/4 rad/dec (-45°/dec)
 -pi/4+          *  <-- (1/τ, -pi/4)
      |           \
 -pi/2+            +--------------------+
      +--------+---+-------+------------+----> lg(w)
            0.1/τ 1/τ    10/τ        100/τ
""",
            "画图口诀：幅频在 1/τ 折一次往下掉 -20dB/dec；相频在 0.1/τ 和 10/τ 折两次，中间斜穿 (1/τ, -45°)！",
        ),
        formula(
            "对数模定义与一阶系统 Bode 精确/渐近公式",
            [
                r"<strong>一阶系统精确表达式</strong>（$H(j\omega)=\frac{1}{1+j\omega\tau}$）：$$20\lg|H(j\omega)| = -10\lg\!\big[1+(\omega\tau)^2\big], \qquad \angle H(j\omega) = -\arctan(\omega\tau)$$",
                r"<strong>两段幅频渐近式与三段相频渐近式</strong>：$$20\lg|H|\approx\begin{cases}0, & \omega\le \frac{1}{\tau} \\ -20\lg(\omega\tau), & \omega\gt\frac{1}{\tau}\end{cases},\qquad \angle H\approx\begin{cases}0, & \omega\le\frac{0.1}{\tau} \\ -\frac{\pi}{4}[\lg(\omega\tau)+1], & \frac{0.1}{\tau}\lt\omega\lt\frac{10}{\tau} \\ -\frac{\pi}{2}, & \omega\ge\frac{10}{\tau}\end{cases}$$",
            ],
        ),
        derivation(
            "一步步推导：高频斜率 -20 dB/dec、-3 dB 误差与相频折线方程",
            [
                r"<strong>(1) 高频段斜率推导</strong>：当 $\omega\gg\frac{1}{\tau}$ 时，$\omega\tau\gg 1$，分母中 $1$ 可忽略，故 $20\lg|H(j\omega)|=-10\lg[1+(\omega\tau)^2]\approx -10\lg(\omega\tau)^2=-20\lg(\omega\tau)=-20\lg\omega-20\lg\tau$。当频率增大 $10$ 倍（$\omega_2=10\omega_1$，即横坐标 $\lg\omega$ 增加 $1$ 个十倍频程），纵坐标变化量为 $-20\lg(10\omega_1)-[-20\lg(\omega_1)]=-20\lg 10=-20\,\text{dB}$！因此斜率严格为 <strong>$-20\,\text{dB/dec}$</strong>。",
                r"<strong>(2) 折转点精确值推导</strong>：代入 $\omega=\frac{1}{\tau}$ 即 $\omega\tau=1$，精确值为 $-10\lg(1+1^2)=-10\lg 2\approx -10\times 0.3010=-3.01\,\text{dB}\approx -3\,\text{dB}$；同理若取 $\omega=\frac{1}{2\tau}$ 或 $\frac{2}{\tau}$，误差仅约 $-1\,\text{dB}$。",
                r"<strong>(3) 相频折线方程验证</strong>：连接左拐点 $(\lg(\omega\tau)=-1,\;0)$ 与右拐点 $(\lg(\omega\tau)=+1,\;-\frac{\pi}{2})$ 的直线斜率为 $\frac{-\pi/2 - 0}{1 - (-1)}=-\frac{\pi}{4}$ 每十倍频程，点斜式直接写出 $\angle H\approx -\frac{\pi}{4}[\lg(\omega\tau)+1]$！代入中点 $\omega\tau=1$（$\lg 1=0$）正好等于 $-\frac{\pi}{4}$！",
            ],
        ),
        example(
            "例题 1：带直流增益的一阶与二阶级联系统 Bode 图绘制",
            r"已知连续因果 LTI 系统频率响应为 $H(j\omega)=\frac{10}{1+j0.01\omega}$。(1) 求出直流增益（dB）、折转频率 $\omega_c$ 及折转频率处的精确对数模与相角；(2) 求 $\omega=1000\,\text{rad/s}$ 处的渐近幅频（dB）；(3) 若在其后级联一个相同系统得到 $H_2(j\omega)=H^2(j\omega)$，高频段斜率变为多少？",
            r"先把系统写成标准尾一型 $H(j\omega)=K\cdot\frac{1}{1+j\omega\tau}$，其中 $K=10$ 贡献整体上移 $20\lg 10=+20\,\text{dB}$，$\tau=0.01\implies \omega_c=100\,\text{rad/s}$！",
            [
                r"<strong>(1) 提取核心参数</strong>：直流增益 $K=10 \implies 20\lg 10=+20\,\text{dB}$；时间常数 $\tau=0.01\,\text{s} \implies$ 折转频率 $\omega_c=\frac{1}{\tau}=100\,\text{rad/s}$。",
                r"在折转频率 $\omega=100\,\text{rad/s}$ 处：渐近幅频为 $+20\,\text{dB}$，精确幅频为 $20-3=17\,\text{dB}$；相角为 $-\frac{\pi}{4}$（$-45^\circ$）。",
                r"<strong>(2) $\omega=1000\,\text{rad/s}$ 处幅频</strong>：$\omega=1000$ 刚好高于折转频率 $\omega_c=100$ 整整 $1$ 个十倍频程（$1000/100=10$），按 $-20\,\text{dB/dec}$ 下降得：$20\,\text{dB}-20\,\text{dB}=0\,\text{dB}$（精确值 $20-10\lg 101\approx -0.04\,\text{dB}$）。",
                r"<strong>(3) 级联叠加</strong>：因为 $20\lg|H^2|=2\times 20\lg|H|$，直流增益翻倍为 $+40\,\text{dB}$，转折频率仍为 $100\,\text{rad/s}$（精确点降 $6\,\text{dB}$ 到 $34\,\text{dB}$），高频斜率叠加为 <strong>$-40\,\text{dB/dec}$</strong>，高频相角趋于 $-\pi$（$-180^\circ$）！",
            ],
            r"反向提速技巧：如果在分子上出现 $(1+j\omega\tau)$（一阶零点环节），只需把一切符号反过来——高频斜率变为 <strong>$+20\,\text{dB/dec}$</strong>，相频从 $0$ 升到 $+\frac{\pi}{2}$！",
            tag="经典例题",
        ),
        example(
            "例题 2：常见分贝速算与标准尾一化（对齐第 6 章高频填空）",
            r"(1) 将幅度增益 $10,\;0.1,\;2,\;4,\;0.5,\;\frac{1}{\sqrt{2}}$ 迅速换算为分贝（dB）；(2) 把 $H(j\omega)=\frac{20}{5+j\omega}$ 化为 Bode 标准型并写出直流增益与折转频率。",
            r"牢记 $\lg 2\approx 0.301\implies 20\lg 2\approx 6\,\text{dB}$，任何 $2^m\cdot 10^k$ 都能秒算！非尾一分母必须先提出常数项化为 $1+j\omega\tau$！",
            [
                r"<strong>(1) 分贝速算</strong>：$10\to +20\,\text{dB}$；$0.1\to -20\,\text{dB}$；$2\to +6\,\text{dB}$；$4=2^2\to +12\,\text{dB}$；$0.5=2^{-1}\to -6\,\text{dB}$；$\frac{1}{\sqrt{2}}=2^{-1/2}\to -3\,\text{dB}$。",
                r"<strong>(2) 标准尾一化</strong>：切忌直接看分子 $20$ 就说直流增益是 $20$！必须上下同除以分母常数 $5$：$$H(j\omega)=\frac{20/5}{1+j\frac{\omega}{5}}=\frac{4}{1+j0.2\omega}$$ 由此读出：直流增益 $K=4\leftrightarrow 20\lg 4\approx +12\,\text{dB}$；时间常数 $\tau=0.2\implies$ 折转频率 $\omega_c=\frac{1}{0.2}=5\,\text{rad/s}$！",
            ],
            r"自查验算：直接代入 $\omega=0$ 到原式得 $H(j0)=\frac{20}{5}=4\leftrightarrow 12\,\text{dB}$，100% 避免漏除常数项的惨案！",
            tag="高频填空",
        ),
        warn(
            "高频避坑：Bode 图 4 大必避雷区",
            [
                r"<strong>没有先“尾一化”就乱读直流增益和折转频率</strong>：面对 $\frac{10}{2+j\omega}$，一定要先化成 $\frac{5}{1+j(\omega/2)}$，直流增益是 $5$（$+14\,\text{dB}$）而非 $10$，折转频率是 $2$ 而非 $1$！",
                r"<strong>把 $-20\,\text{dB/dec}$ 错背成 $-10\,\text{dB/dec}$ 或 $-20\,\text{dB/oct}$</strong>：幅度是 $20\lg|H|$，所以一阶极点每十倍频程（dec）降 $20\,\text{dB}$，每倍频程（oct）降 $6\,\text{dB}$！",
                r"<strong>把相频折线的两个拐点记成 $\frac{0.5}{\tau}$ 和 $\frac{2}{\tau}$</strong>：错！相频折线跨度是整整两个十倍频程：左拐点 <strong>$\frac{0.1}{\tau}$</strong>（$0^\circ$），右拐点 <strong>$\frac{10}{\tau}$</strong>（$-90^\circ$），中点 $\frac{1}{\tau}$ 恰好 $-45^\circ$！",
                r"<strong>以为 Bode 图适用于一切连续和离散滤波器</strong>：幅频在阻带严格为 $0$ 的系统（$\lg 0=-\infty$）和离散时间系统（频率仅 $2\pi$ 周期）均不宜画 Bode 图！",
            ],
        ),
        tip(
            "名师口诀与速记闭环",
            [
                r"<strong>口诀</strong>：“<strong>画图先化尾一型，十倍二十二倍六；一阶拐点负三 dB，高频斜下负二十；相频零一到十倍，中点刚好负四五；阻带为零不能画，离散不用对数轴</strong>。”",
                r"<strong>工程价值</strong>：你以后在《自动控制原理》《模拟电子技术》里画开环波特图、看相位裕度，全部直接复用今天这套一模一样的折线规则！",
            ],
        ),
    ),
    section(
        "ss-ch4-s3",
        "6.3–6.4 理想与非理想滤波器的时频折衷",
        "核心比较",
        intuition(
            "零基础物理直觉：为什么“完美铁栅栏”造不出来？工程滤波器的取舍之道",
            [
                r"理想低通滤波器看起来像梦中情人：通带 $|\omega|\lt\omega_c$ 增益严格等于 $1$，阻带 $|\omega|\gt\omega_c$ 增益严格等于 $0$，一刀切得干干净净！可是一做傅里叶逆变换，噩梦暴露了：它的单位冲激响应 $h(t)=\frac{\omega_c}{\pi}\operatorname{Sa}(\omega_c t)$ 竟然沿着整个负时间轴 $(-\infty,0)$ 无限绵延震荡！也就是说，你还没把信号输进去，它就<strong>提前在 $t\lt 0$ 响了起来（非因果，实时物理绝对不可实现！）</strong>。",
                r"有同学突发奇想：“那我给它加一个很大很大的线性延时 $e^{-j\omega t_0}$，把主瓣推到右边很远的地方，它不就因果了吗？”错！无论 $t_0$ 多大，只要它是有限数，$\operatorname{Sa}[\omega_c(t-t_0)]$ 的尾巴依然无限延伸到 $t=-\infty$，在 $t\lt 0$ 永远不为零，<strong>加再大延时也变不成因果系统</strong>！",
                r"于是现实工程师只能退一步海阔天空：放弃垂直悬崖，允许留出一条从通带滑向阻带的<strong>过渡带</strong>，并且允许通带和阻带有微小波动（容限）。在相同电路复杂度（相同阶数 $N$）下，如何在“频域刀切得够不够陡”和“时域阶跃会不会剧烈震荡过冲”之间做权衡？三大王牌家族粉墨登场：<strong>Butterworth（温和最平）$\to$ Chebyshev（折衷略抖）$\to$ Ellipse（最陡最抖）</strong>！",
            ],
        ),
        principle(
            "核心比较：理想滤波器特性与三大非理想滤波器家族全景",
            [
                r"<strong>理想低通滤波器的三大硬伤</strong>：① <strong>非因果</strong>（$t\lt 0$ 非零，实时物理不可实现）；② <strong>BIBO 不稳定</strong>（$|\operatorname{Sa}(\omega_c t)|$ 不可绝对积分）；③ <strong>时域振铃严重</strong>（阶跃响应在跳变两侧存在明显的预振荡和超调，即 Gibbs 振铃）。",
                r"<strong>非理想滤波器的指标与三大设计家族</strong>：实际工程通过给定通带容限 $1\pm\delta_1$、阻带容限 $\delta_2$ 与过渡带宽度 $\omega_s-\omega_p$ 来逼近理想低通。在<strong>相同阶数</strong>下，三大家族呈现严格的“频域陡度 $\uparrow\;\iff\;$ 时域振荡 $\uparrow$”权衡链条！",
                r"<strong>时频折衷总规律（单选/分析必考）</strong>：① <strong>同家族比阶数</strong>：阶数 $N$ 越高，幅频过渡带越窄（越逼近理想），但电路越复杂且群时延与时域振铃加重；② <strong>调截止频率 $\omega_c$</strong>：$\omega_c$ 越大，冲激响应主瓣宽度 $\frac{2\pi}{\omega_c}$ 越窄、阶跃响应上升时间 $t_r\propto\frac{\pi}{\omega_c}$ 越短（响应越快），但放进来的高频噪声带宽也越宽（抗噪变差）！",
            ],
        ),
        table(
            ["比较维度（相同阶数 $N$）", "Butterworth（巴特沃兹）", "Chebyshev（切比雪夫）", "Ellipse（椭圆函数）"],
            [
                [r"<strong>通带 / 阻带幅频形态</strong>", r"通带与阻带均<strong>单调最平坦</strong>（无波纹）", r"通带等波纹阻带单调（Ⅰ型），或通带单调阻带等波纹（Ⅱ型）", r"<strong>通带和阻带均有等波纹</strong>"],
                [r"<strong>幅频过渡带陡度</strong>", r"<strong>最缓</strong>（最宽）", r"<strong>较陡</strong>（中等）", r"<strong>最陡</strong>（最窄，最逼近理想！）"],
                [r"<strong>时域阶跃响应品质</strong>", r"<strong>超量最小、振荡最轻</strong>（最平稳）", r"起伏与超量明显增大", r"<strong>起伏、超量与振荡最剧烈</strong>"],
                [r"<strong>相位线性度</strong>", r"相对最好", r"中等", r"最差（群时延畸变最大）"],
            ],
        ),
        diagram(
            "同阶数三大非理想低通滤波器的“频域陡度 vs 时域振铃”权衡图景",
            r"""
  频域幅频 |H(jw)| (过渡带从左到右越来越陡)       时域阶跃响应 s(t) (超调与振铃越来越重)
  1 +-------+                                     1 +      /\  <-- Ellipse (最剧烈!)
    |   ~ ~ |\  <-- Ellipse (最陡!)                 |     /  \___   Chebyshev (居中)
    |   - - | \     Chebyshev (居中)                |   _/---~~~~   Butterworth (最平顺!)
    |_______|  \    Butterworth (最缓!)             |  /
  0 +-------+---\-------> w                       0 +/---------------> t
            wp   ws                                 0
""",
            "一句话死记：想让频域掉得越陡（B -> C -> E），时域阶跃就越颠簸！工程界没有两全其美！",
        ),
        formula(
            "理想低通/带通冲激响应与上升时间-带宽乘积",
            [
                r"<strong>理想低通滤波器（带宽 $\omega_c$，带线性延时 $t_0$）</strong>：$$H(j\omega)=\begin{cases}e^{-j\omega t_0}, & |\omega|\lt\omega_c \\ 0, & |\omega|\gt\omega_c\end{cases} \longleftrightarrow h(t)=\frac{\omega_c}{\pi}\operatorname{Sa}\big[\omega_c(t-t_0)\big]=\frac{\sin[\omega_c(t-t_0)]}{\pi(t-t_0)}$$",
                r"<strong>上升时间与带宽反比关系</strong>：$$t_r \approx \frac{\pi}{\omega_c} \implies t_r \cdot \omega_c \approx \text{常数（时频不确定性折衷！）}$$",
            ],
        ),
        derivation(
            "一步步推导：理想带通滤波器的两种高阶求法（作业 6.5 核心推导）",
            [
                r"考虑理想带通滤波器：$H(j\omega)=\begin{cases}1, & \omega_c\le |\omega|\le 3\omega_c \\ 0, & \text{其他}\end{cases}$。下面展示两种极其优雅的推导法：",
                r"<strong>方法一（低通调制频移法——一眼看穿乘积结构！）</strong>：观察正频带 $[\omega_c,\;3\omega_c]$ 的中心频率是 $2\omega_c$、半宽是 $\omega_c$！因此 $H(j\omega)$ 恰好是把半宽为 $\omega_c$ 的基带理想低通 $H_0(j\omega)=\operatorname{rect}_{[-\omega_c,\omega_c]}$ 分别搬移到 $+2\omega_c$ 和 $-2\omega_c$ 之和：$$H(j\omega)=H_0(j(\omega-2\omega_c))+H_0(j(\omega+2\omega_c))$$ 由调制性质 $2\cos(2\omega_c t)h_0(t)\longleftrightarrow H_0(j(\omega-2\omega_c))+H_0(j(\omega+2\omega_c))$，且 $h_0(t)=\frac{\sin(\omega_c t)}{\pi t}$，一步即得：$$h(t)=\frac{\sin(\omega_c t)}{\pi t}\cdot 2\cos(2\omega_c t)$$",
                r"<strong>方法二（双低通相减法——三角和差化积验证！）</strong>：$H(j\omega)$ 也等于大低通（截止 $3\omega_c$）减去小低通（截止 $\omega_c$），故直接查表相减：$$h(t)=\frac{\sin(3\omega_c t)}{\pi t}-\frac{\sin(\omega_c t)}{\pi t}=\frac{2\cos(2\omega_c t)\sin(\omega_c t)}{\pi t}$$ 两种方法殊途同归，一字不差！",
            ],
        ),
        example(
            "例题 1：理想带通滤波器分解与一般化推广（对齐作业 6.5 原题）",
            r"已知连续时间理想带通滤波器频率响应为 $H(j\omega)=\begin{cases}1, & \omega_c\le|\omega|\le 3\omega_c \\ 0, & \text{其他}\end{cases}$。(a) 若将其冲激响应写为 $h(t)=\frac{\sin(\omega_c t)}{\pi t}g(t)$，求 $g(t)$；(b) 若一般理想带通通带为 $[\omega_1,\;\omega_2]$（对称在负频 $[-\omega_2,\;-\omega_1]$），直接写出其 $h(t)$ 的两种等价表达式。",
            r"用上面推导出的“中心频率 $\omega_0=\frac{\omega_1+\omega_2}{2}$、半带宽 $W=\frac{\omega_2-\omega_1}{2}$”通式，秒杀一切带通滤波器反变换！",
            [
                r"<strong>(a) 求 $g(t)$</strong>：由频移法推导，$H(j\omega)$ 中心频率 $\omega_0=2\omega_c$、半宽 $W=\omega_c$，故 $h(t)=\frac{\sin(\omega_c t)}{\pi t}\cdot 2\cos(2\omega_c t)$，对照即得 $$g(t)=2\cos(2\omega_c t)$$",
                r"<strong>(b) 推广到一般带通 $[\omega_1,\;\omega_2]$</strong>：中心频率 $\omega_0=\frac{\omega_1+\omega_2}{2}$，半带宽 $W=\frac{\omega_2-\omega_1}{2}$。",
                r"• 乘积形式（调制视角）：$$h(t)=\frac{\sin(Wt)}{\pi t}\cdot 2\cos(\omega_0 t)=\frac{2\sin\!\left(\frac{\omega_2-\omega_1}{2}t\right)\cos\!\left(\frac{\omega_2+\omega_1}{2}t\right)}{\pi t}$$ • 相减形式（双低通视角）：$$h(t)=\frac{\sin(\omega_2 t)-\sin(\omega_1 t)}{\pi t}$$",
            ],
            r"边界特例检验：代入 $\omega_1=0,\;\omega_2=\omega_c$，相减形式立刻退化为标准理想低通 $\frac{\sin(\omega_c t)}{\pi t}$，完全无误！",
            tag="作业原题",
        ),
        example(
            "例题 2：三大非理想滤波器选型与时频参数调节判断",
            r"(1) 在音频高保真测量中要求通带极平坦、且方波测试时不能有明显过冲振铃，同阶数下应优先选用 Butterworth、Chebyshev 还是 Ellipse 滤波器？(2) 在窄带无线通信中要求用最低阶数实现最窄过渡带抑制邻道干扰，应选哪一种？(3) 若把低通滤波器截止频率 $\omega_c$ 提高一倍，对时域阶跃上升时间和抗高频噪声分别有何影响？",
            r"紧扣“B 平顺 $\to$ C 折衷 $\to$ E 最陡最抖”和“上升时间 $t_r\propto\frac{1}{\omega_c}$”两大规律精准作答。",
            [
                r"<strong>(1) 保真平稳选型</strong>：优先选用 <strong>Butterworth（巴特沃兹）滤波器</strong>，因为同阶数下它通带最平坦，时域阶跃响应的超量和振荡最轻微。",
                r"<strong>(2) 最陡过渡带选型</strong>：优先选用 <strong>Ellipse（椭圆函数）滤波器</strong>，同阶数下它的过渡带最陡峭（通带阻带允许等波纹换来的最高频率选择性），代价是时域振铃最剧烈。",
                r"<strong>(3) $\omega_c$ 提高一倍的折衷影响</strong>：时域冲激响应主瓣宽度缩半、阶跃响应上升时间 $t_r\approx\frac{\pi}{\omega_c}$ 缩半（<strong>时域响应速度变快一倍</strong>）；但频域通带拓宽了一倍，会放进更多高频噪声（<strong>抗高频噪声性能变差</strong>）。",
            ],
            r"记住这个万能排序：按“过渡带从缓到陡 / 阶跃振铃从轻到重”，顺序永远是 <strong>Butterworth $\lt$ Chebyshev $\lt$ Ellipse</strong>（按字母表 B–C–E 恰好也是从小到大！）。",
            tag="高频母题",
        ),
        warn(
            "高频避坑：理想与非理想滤波器 4 大概念雷区",
            [
                r"<strong>判断题认为“给理想低通加足够大线性延时 $e^{-j\omega t_0}$ 就能变因果”</strong>：绝对错误！无论 $t_0$ 取 $10$ 秒还是 $10^{10}$ 秒，$\operatorname{Sa}[\omega_c(t-t_0)]$ 在 $t\lt 0$ 依然处处振荡非零，永远不可能变成因果系统！",
                r"<strong>以为理想低通滤波器是 BIBO 稳定的</strong>：错误！$h(t)=\frac{\omega_c}{\pi}\operatorname{Sa}(\omega_c t)$ 仅平方可积（能量有限）但不绝对可积，因此<strong>既非因果也不 BIBO 稳定</strong>。",
                r"<strong>记反 B–C–E 三大滤波器排序</strong>：巧用英文字母表顺序 <strong>B (Butterworth) $\to$ C (Chebyshev) $\to$ E (Ellipse)</strong>：字母越往后，频域越陡、时域越抖！",
                r"<strong>误认为增大理想低通截止频率 $\omega_c$ 会让 Gibbs 过冲幅度变小</strong>：错！改变 $\omega_c$ 只会压缩上升时间 $t_r\propto\frac{1}{\omega_c}$，但阶跃响应的最大过冲百分比（约 $9\%$）保持不变！",
            ],
        ),
        tip(
            "名师口诀与速记闭环",
            [
                r"<strong>口诀</strong>：“<strong>理想低通非因果，加再大延时也没辙；非理排序 B–C–E，越往后越陡也越抖；带宽翻倍上升快，时频折衷永相随</strong>。”",
                r"<strong>章节承接</strong>：学会了理想低通滤波器之后，下一章（第 7 章采样定理）我们马上就要用它来把一堆离散采样点完美重建回连续模拟波形！",
            ],
        ),
    ),
]

CH5_SECTIONS = [
    section(
        "ss-ch5-s1",
        "7.1–7.2 采样定理、带限内插与零阶保持",
        "必考大题",
        intuition(
            "零基础物理直觉：为什么每隔 T 秒抽一个点，竟然能 100% 复活整段连续波形？",
            [
                r"这是一个看起来违反直觉的奇迹：连续时间信号 $x(t)$ 有不可数无穷多个点，我们只按时间间隔 $T$ 挑出离散的样值 $x(nT)$，把中间 $99.999\%$ 的曲线全扔掉，居然还能一分不差地把整条曲线画回来？这就是香农–奈奎斯特<strong>采样定理</strong>的魔力！",
                r"秘密全在频域里：理想采样在时域是把 $x(t)$ 乘以一排周期冲激串 $p(t)=\sum\delta(t-nT)$。回顾第 4 章，<strong>时域相乘等于频域卷积</strong>，而周期冲激串的频谱依然是一排间隔为采样角频率 $\omega_s=\frac{2\pi}{T}$ 的冲激串！把原信号频谱 $X(j\omega)$ 和这排冲激串一卷积，就相当于<strong>把 $X(j\omega)$ 原封不动地沿着频率轴以 $\omega_s$ 为步长无限复制粘贴</strong>（顺便高度除以 $T$）！",
                r"只要原信号是“限速的”（最高频率不超过 $\omega_M$，即<strong>带限信号</strong>），并且我们拍照够快、复印间距够大（<strong>$\omega_s\gt 2\omega_M$</strong>），相邻两份复印件之间就会留出一片安全空白（保护带），彼此<strong>绝不撞车重叠</strong>！这时只需要在接收端拿一把<strong>增益为 $T$ 的理想低通滤波器</strong>，把原点正中间那份原件干净利落地切出来，连续信号就分毫不差地满血复活了！",
            ],
        ),
        principle(
            "核心定理：奈奎斯特采样定理、带限内插与实际电路零阶保持（ZOH）",
            [
                r"<strong>无失真采样与完美重建三大铁律（大题必答全！）</strong>：",
                r"① <strong>信号带限</strong>：$x(t)$ 必须带限于 $\omega_M$（即 $|\omega|\gt\omega_M$ 时 $X(j\omega)=0$）；",
                r"② <strong>采样率达标</strong>：采样角频率 <strong>$\omega_s=\frac{2\pi}{T}\gt 2\omega_M$</strong>（最大允许采样周期 $T\lt\frac{\pi}{\omega_M}=\frac{1}{2f_M}$）。严格区分两大术语：<strong>奈奎斯特频率 = $\omega_M$</strong>（最高频率），<strong>奈奎斯特率 = $2\omega_M$</strong>（最低无混叠采样率）！",
                r"③ <strong>重建低通参数</strong>：理想低通滤波器的<strong>通带增益必须等于 $T$</strong>（抵消采样引入的 $\frac{1}{T}$ 缩放），<strong>截止频率必须落在保护带内 $\omega_M\lt\omega_c\lt\omega_s-\omega_M$</strong>！",
                r"<strong>零阶保持（ZOH）与补偿滤波器</strong>：现实硬件没法生成理想冲激串和理想低通，而是把每个采样电压用电容保持成宽度为 $T$ 的阶梯波形（即经 $h_0(t)=u(t)-u(t-T)$ 滤波）。阶梯波虽近似连续，但在通带内存在 $\operatorname{Sa}(\omega T/2)$ 的高频滚降衰减与 $\frac{T}{2}$ 的延时，因此后面需要串联一个<strong>补偿滤波器 $H_r(j\omega)$</strong> 把它拉平并切掉高次镜像！",
            ],
        ),
        diagram(
            "理想冲激串采样的频域周期延拓与保护带（不混叠条件 ws > 2*wM）",
            r"""
  原信号频谱 X(jw)                    采样后频谱 Xp(jw) = (1/T) * sum X(j(w - k*ws))
         ^                                         ^  (虚线框: 重建 LPF，增益=T)
   1     |    /\                           1/T  +--+--[=== wc ===]--+--+
         |   /  \                               | /\  |    /\    |  /\ |
  -------+--+----+--+------> w        ----------+---+--+--+--+--+--+---+-----> w
          -wM  0  wM                          -ws  -wM    0    wM  ws-wM  ws

  保护带空隙: (wM, ws - wM)   -->   欲不撞车必有 ws - wM > wM  <==>  ws > 2*wM !
""",
            "牢记重建理想低通的双参数：增益必须是 T（不是 1！），截止频率必须满足 wM < wc < ws - wM！",
        ),
        formula(
            "采样频谱、带限内插与零阶保持核心公式",
            [
                r"<strong>理想采样频域延拓公式</strong>：$$x_p(t)=x(t)\sum_{n=-\infty}^{\infty}\delta(t-nT) \longleftrightarrow X_p(j\omega)=\frac{1}{T}\sum_{k=-\infty}^{\infty} X\!\big(j(\omega-k\omega_s)\big),\quad \omega_s=\frac{2\pi}{T}$$",
                r"<strong>时域带限内插（Whittaker–Shannon 重建公式）</strong>：$$x_r(t) = x_p(t)*h_{\text{LP}}(t) = \sum_{n=-\infty}^{\infty} x(nT)\,\frac{T\sin[\omega_c(t-nT)]}{\pi(t-nT)} \xrightarrow{\omega_c=\frac{\pi}{T}} \sum_{n=-\infty}^{\infty} x(nT)\,\operatorname{Sa}\!\left[\frac{\pi}{T}(t-nT)\right]$$",
                r"<strong>零阶保持（ZOH）频响与精确补偿滤波器</strong>：$$h_0(t)=u(t)-u(t-T) \longleftrightarrow H_0(j\omega)=\frac{2\sin(\omega T/2)}{\omega}e^{-j\omega T/2},\qquad H_r(j\omega)=\frac{H_{\text{LP}}(j\omega)}{H_0(j\omega)}=\frac{e^{j\omega T/2}H_{\text{LP}}(j\omega)}{2\sin(\omega T/2)/\omega}$$",
            ],
        ),
        derivation(
            "一步步严格推导：采样频域卷积公式与带限内插公式",
            [
                r"<strong>(1) 频域延拓公式推导</strong>：记 $p(t)=\sum_{n=-\infty}^{\infty}\delta(t-nT)$，由第 4 章已知 $P(j\omega)=\frac{2\pi}{T}\sum_{k=-\infty}^{\infty}\delta(\omega-k\omega_s)$（$\omega_s=\frac{2\pi}{T}$）。因为时域 $x_p(t)=x(t)p(t)$，套用 CTFT 相乘性质（别忘除以 $2\pi$！）：$$X_p(j\omega)=\frac{1}{2\pi}\big[X(j\omega)*P(j\omega)\big]=\frac{1}{2\pi}\cdot\frac{2\pi}{T}\sum_{k=-\infty}^{\infty}X(j\omega)*\delta(\omega-k\omega_s)=\frac{1}{T}\sum_{k=-\infty}^{\infty}X(j(\omega-k\omega_s))$$ 系数 $2\pi$ 完美消掉，留下 $\frac{1}{T}$！",
                r"<strong>(2) 时域带限内插推导</strong>：将 $x_p(t)=\sum_{n=-\infty}^{\infty}x(nT)\delta(t-nT)$ 送入增益为 $T$、截止为 $\omega_c$ 的理想低通滤波器（其冲激响应 $h(t)=\frac{T\sin(\omega_c t)}{\pi t}$），利用冲激卷积筛选性质立刻得到：$$x_r(t)=\left[\sum_{n=-\infty}^{\infty} x(nT)\delta(t-nT)\right]*\frac{T\sin(\omega_c t)}{\pi t}=\sum_{n=-\infty}^{\infty} x(nT)\frac{T\sin[\omega_c(t-nT)]}{\pi(t-nT)}$$ 特别地，当取 $\omega_c=\frac{\omega_s}{2}=\frac{\pi}{T}$ 时，在任意采样点 $t=mT$ 处，$\operatorname{Sa}[(m-n)\pi]=\delta[m-n]$，保证重建曲线精准穿过每一个采样点且用 $\operatorname{Sa}$ 尾巴把点与点之间平滑填满！",
            ],
        ),
        example(
            "例题 1：多频信号与已调信号的奈奎斯特率计算（对齐作业 7.3(a) & 7.4(d)）",
            r"(1) 求 $x(t)=1+\cos(2000\pi t)+\sin(4000\pi t)$ 的奈奎斯特率（分别用 $\text{rad/s}$ 和 $\text{Hz}$ 表示）及最大允许采样周期 $T_{\max}$；(2) 已知带限信号 $x(t)$ 的<strong>奈奎斯特率</strong>为 $\omega_0$，求 $y(t)=x(t)\cos(\omega_0 t)$ 的奈奎斯特率。",
            r"第 (2) 题是全章最经典的语言陷阱！题目给的是 $x(t)$ 的“奈奎斯特率 $=\omega_0$”，先除以 $2$ 还原出最高频率 $\omega_M=\frac{\omega_0}{2}$，再算调制搬移后的新最高频，最后乘 $2$ 得新奈奎斯特率！",
            [
                r"<strong>(1) 作业 7.3(a)</strong>：三项角频率依次为 $0,\;2000\pi,\;4000\pi\,\text{rad/s}$，故最高角频率 $\omega_M=4000\pi\,\text{rad/s}$（$f_M=2000\,\text{Hz}$）。",
                r"因此<strong>奈奎斯特率</strong>为 $\omega_{\text{Nyq}}=2\omega_M=8000\pi\,\text{rad/s}$（即 $4000\,\text{Hz}$）；无混叠最大允许采样周期 $T\lt\frac{2\pi}{8000\pi}=\frac{1}{4000}\,\text{s}=0.25\,\text{ms}$。",
                r"<strong>(2) 作业 7.4(d)（必防陷阱！）</strong>：因为 $x(t)$ 的奈奎斯特率为 $\omega_0=2\omega_M$，所以 $x(t)$ 的最高频率为 $\omega_M=\frac{\omega_0}{2}$，频谱支撑在 $\left[-\frac{\omega_0}{2},\;\frac{\omega_0}{2}\right]$。",
                r"乘以 $\cos(\omega_0 t)$ 后，频谱左右搬移 $\pm\omega_0$，正频段支撑移至 $\left[\omega_0-\frac{\omega_0}{2},\;\omega_0+\frac{\omega_0}{2}\right]=\left[\frac{\omega_0}{2},\;\frac{3\omega_0}{2}\right]$！故 $y(t)$ 的最高频率 $\omega_{M,y}=\frac{3}{2}\omega_0$，其<strong>奈奎斯特率</strong>为 $2\omega_{M,y}=3\omega_0$！",
            ],
            r"对照错解：如果你错把 $\omega_0$ 当成 $x(t)$ 的最高频率，就会算出最高频 $2\omega_0$、奈奎斯特率 $4\omega_0$，直接一分拿不到！牢记“率是频率的两倍”！",
            tag="作业原题",
        ),
        example(
            "例题 2：两带限信号相乘与卷积后的奈奎斯特率（对齐作业 7.6 原题）",
            r"已知连续信号 $x_1(t),x_2(t)$ 分别带限于 $\omega_1$ 和 $\omega_2$（即 $|\omega|\ge\omega_1$ 时 $X_1(j\omega)=0$，$|\omega|\ge\omega_2$ 时 $X_2(j\omega)=0$）。分别求：(a) 乘积信号 $w(t)=x_1(t)x_2(t)$ 的奈奎斯特率；(b) 卷积信号 $z(t)=x_1(t)*x_2(t)$ 的奈奎斯特率。",
            r"记住卷积撑宽、相乘取交！时域相乘对应频域卷积（带宽相加），时域卷积对应频域相乘（带宽取较小值）！",
            [
                r"<strong>(a) 时域相乘 $w(t)=x_1(t)x_2(t)$</strong>：频域 $W(j\omega)=\frac{1}{2\pi}X_1(j\omega)*X_2(j\omega)$。由卷积支撑区间宽度相加定理，$[-\omega_1,\omega_1]*[-\omega_2,\omega_2]$ 的非零区间为 $[-(\omega_1+\omega_2),\;\omega_1+\omega_2]$。故最高频率 $\omega_{M,w}=\omega_1+\omega_2$，奈奎斯特率为 <strong>$2(\omega_1+\omega_2)$</strong>（特别地，$x^2(t)$ 带宽翻倍，奈奎斯特率也翻倍为 $4\omega_1$！）。",
                r"<strong>(b) 时域卷积 $z(t)=x_1(t)*x_2(t)$</strong>：频域 $Z(j\omega)=X_1(j\omega)X_2(j\omega)$，仅在两支撑区间的<strong>交集</strong> $[-\min(\omega_1,\omega_2),\;\min(\omega_1,\omega_2)]$ 非零！故最高频率为 $\min(\omega_1,\omega_2)$，奈奎斯特率为 <strong>$2\min(\omega_1,\omega_2)$</strong>。",
            ],
            r"拓展一问：若求 $x_1(2t)$ 的奈奎斯特率？时域压缩 2 倍、频域展宽 2 倍，故最高频变为 $2\omega_1$，奈奎斯特率变为 $4\omega_1$！",
            tag="作业原题",
        ),
        warn(
            "高频避坑：采样定理 4 大致命陷阱",
            [
                r"<strong>混淆“奈奎斯特频率”与“奈奎斯特率”</strong>：奥本海姆第 2 版严格规定——<strong>奈奎斯特频率 = $\omega_M$</strong>，<strong>奈奎斯特率 = $2\omega_M$</strong>！审题看清“率”字，差一个字答案差 2 倍！",
                r"<strong>临界采样 $\omega_s=2\omega_M$ 能否无失真恢复任意带限信号？</strong>不能！反例 $x(t)=\sin(\omega_M t)$ 若正好按 $T=\frac{\pi}{\omega_M}$ 踩在每个过零点 $t=nT$ 采样，所有样值全为 $0$，信息瞬间蒸发！因此无混叠条件必须是严格不等式 <strong>$\omega_s\gt 2\omega_M$</strong>！",
                r"<strong>重建低通滤波器忘记把增益写成 $T$</strong>：采样后频谱幅度乘了 $\frac{1}{T}$，如果重建低通增益只写 $1$，恢复出来的信号会缩小 $T$ 倍！",
                r"<strong>误以为存在既时限又带限的非零信号</strong>：频域四大对偶铁律——<strong>任何非零信号不可能同时既时限又带限</strong>（时限必频域无限宽，带限必时域无限长）！",
            ],
        ),
        tip(
            "名师口诀与速记闭环",
            [
                r"<strong>口诀</strong>：“<strong>时域采样频延拓，间距 $\omega_s$ 幅除 $T$；不混必须大二倍，重建低通增益 $T$；频率 $\omega_M$ 率二倍，相乘频宽加卷积取小；零阶保持像阶梯，补偿除掉抽样核</strong>。”",
                r"<strong>一句话直觉</strong>：采样率永远盯紧信号的<strong>最高频率成分</strong>，哪怕直流和低频很强，只要有一个微弱高频在 $\omega_M$，采样率就必须大过 $2\omega_M$！",
            ],
        ),
    ),
    section(
        "ss-ch5-s2",
        "7.3–7.4 欠采样混叠与连续信号的离散时间处理",
        "高频计算",
        intuition(
            "零基础物理直觉：高速风扇为什么在手机镜头里“倒转”？以及数字芯片如何处理模拟世界？",
            [
                r"如果采样频率偷懒不够高（$\omega_s\lt 2\omega_M$），频域延拓出来的相邻副本就会互相撞车重叠——这就是<strong>混叠（Aliasing）</strong>！比如一个转得飞快的余弦 $\cos(\omega_0 t)$，频率 $\omega_0=\frac{5}{6}\omega_s$ 已经超过了采样极限 $\frac{\omega_s}{2}$：它自己留在通带外被低通滤掉了，但它在右边那个以 $\omega_s$ 为中心的镜像副本（位于 $\omega_s-\omega_0=\frac{1}{6}\omega_s$）却偷偷钻进了 $[-\frac{\omega_s}{2},\frac{\omega_s}{2}]$ 的低通通带里！于是接收端重建出来一个频率只有 $\frac{1}{6}\omega_s$ 的<strong>假慢波</strong>（若是带相位的波，甚至还会反转相位，这就是电影里车轮倒转的数学真相！）。",
                r"既然现代手机和音响都要把声音转成 0/1 交给 CPU/DSP 处理，那怎么把一个“模拟滤波器设计需求”翻译成“数字算法代码”？靠的就是奥本海姆第 7.4 节的黄金流水线：<strong>C/D（模拟转数字采样）$\to H_d(e^{j\Omega})$（数字滤波）$\to$ D/C（数字转模拟重建）</strong>！由于数字芯片里没有“秒”的概念、只有“第 $n$ 个点”，它眼里的数字角频率 $\Omega$ 和真实模拟角频率 $\omega$ 之间只隔着一把最简单的换算尺子：<strong>$\Omega=\omega T$</strong>！",
            ],
        ),
        principle(
            "核心框架：混叠折返法则、时频四大对偶与 C/D–Hd–D/C 等效体系",
            [
                r"<strong>单频信号混叠计算通用法</strong>：对 $\cos(\omega_0 t+\phi)$ 以 $\omega_s$ 采样并经截止频率 $\frac{\omega_s}{2}$ 的理想低通重建，先列出其所有频域延拓谱线位置 $\pm\omega_0+k\omega_s\;(k\in\mathbb{Z})$，找出<strong>唯一落入 $(-\frac{\omega_s}{2},\;\frac{\omega_s}{2})$ 的那一对共轭谱线</strong>，它对应的就是重建输出的假频率与相位！特别地：当 $\frac{\omega_s}{2}\lt\omega_0\lt\omega_s$ 时，重建频率为 <strong>$\omega_s-\omega_0$</strong>，且初相反号（$\cos((\omega_s-\omega_0)t-\phi)$）！",
                r"<strong>连续信号的离散时间处理等效定理</strong>：若输入连续信号 $x_c(t)$ 带限于 $\frac{\omega_s}{2}=\frac{\pi}{T}$（无混叠），则级联系统 <strong>C/D($T$) $\to H_d(e^{j\Omega}) \to$ D/C($T$)</strong> 从外部看<strong>严格等效于一个连续时间 LTI 系统</strong>，其等效频率响应满足：$$H_c(j\omega)=\begin{cases}H_d(e^{j\omega T}), & |\omega|\lt\frac{\pi}{T} \\ 0, & |\omega|\gt\frac{\pi}{T}\end{cases} \iff H_d(e^{j\Omega})=H_c\!\left(j\frac{\Omega}{T}\right),\quad |\Omega|\lt\pi$$",
            ],
        ),
        table(
            ["时域特征", "频域必然对应的对偶特征", "典型例子 / 考场辨析"],
            [
                [r"<strong>连续（非离散）</strong>", r"<strong>非周期</strong>", r"普通连续信号 CTFT $X(j\omega)$ 非周期"],
                [r"<strong>离散（采样）</strong>", r"<strong>周期</strong>（周期 $\omega_s$ 或 $2\pi$）", r"离散序列 DTFT/DTFS 频谱以 $2\pi$ 周期重复"],
                [r"<strong>周期</strong>", r"<strong>离散</strong>（线谱）", r"CTFS/DTFS 频谱全为离散谐波线谱"],
                [r"<strong>时限（有限持续期）</strong>", r"<strong>非带限（频宽无限）</strong>", r"矩形脉冲频谱 $\operatorname{Sa}$ 延至无穷；<strong>不可能同时既时限又带限！</strong>"],
            ],
        ),
        diagram(
            "连续信号的离散时间处理黄金流水线（C/D -> Hd -> D/C）",
            r"""
  xc(t)  +------+  xd[n]=xc(nT)  +------------+  yd[n]  +------+  yc(t)
  ------>| C/D  |--------------->|  Hd(e^jΩ)  |-------->| D/C  |------->
         | (T)  |   Ω = w * T    | (数字处理)  |         | (T)  |
         +------+                +------------+         +------+

  等效条件: xc(t) 必须带限于 pi/T (无混叠！)
  频率标尺映射:   w = 0 <--> Ω = 0;   w = ±pi/T (半采样率) <--> Ω = ±pi
""",
            "记住标尺换算：w = Ω / T，所以遇到模拟微分器 Hc(jw)=jw，直接换掉 w 即得数字微分器 Hd(e^jΩ) = jΩ/T (|Ω|<π)！",
        ),
        formula(
            "C/D–D/C 频率映射与两大经典数字等效系统",
            [
                r"<strong>频率与频谱映射关系</strong>：$$\Omega = \omega T, \qquad X_d(e^{j\Omega}) = X_p\!\left(j\frac{\Omega}{T}\right) = \frac{1}{T}\sum_{k=-\infty}^{\infty} X_c\!\left(j\frac{\Omega-2\pi k}{T}\right)$$",
                r"<strong>带限数字微分器</strong>（模拟目标 $H_c(j\omega)=j\omega,\;|\omega|\lt\frac{\pi}{T}$）：$$H_d(e^{j\Omega}) = j\frac{\Omega}{T},\quad |\Omega|\lt\pi \longleftrightarrow h_d[n]=\frac{\cos(\pi n)}{nT}=\frac{(-1)^n}{nT}\;(n\ne 0),\quad h_d[0]=0$$",
                r"<strong>模拟半采样周期延迟器</strong>（模拟目标 $y_c(t)=x_c(t-\Delta)\implies H_c(j\omega)=e^{-j\omega\Delta}$）：$$H_d(e^{j\Omega}) = e^{-j\Omega(\Delta/T)},\quad |\Omega|\lt\pi \longleftrightarrow h_d[n]=\frac{\sin[\pi(n-\Delta/T)]}{\pi(n-\Delta/T)}$$",
            ],
        ),
        derivation(
            "一步步推导：混叠相位翻转现象与带限数字微分器冲激响应",
            [
                r"<strong>(1) 混叠不仅变低频，还会反转初相！</strong>设 $x(t)=\cos(\omega_0 t+\phi)=\frac{1}{2}e^{j\phi}e^{j\omega_0 t}+\frac{1}{2}e^{-j\phi}e^{-j\omega_0 t}$，其中 $\frac{\omega_s}{2}\lt\omega_0\lt\omega_s$。采样延拓后，在 $(-\frac{\omega_s}{2},\frac{\omega_s}{2})$ 内落入的两根谱线分别是：① 原正频 $+\omega_0$（带相位 $+j\phi$）左移一个 $\omega_s$ 落在<strong>负频</strong> $\omega_0-\omega_s=-(\omega_s-\omega_0)$；② 原负频 $-\omega_0$（带相位 $-j\phi$）右移一个 $\omega_s$ 落在<strong>正频</strong> $\omega_s-\omega_0$！经增益 $T$ 的低通滤出这两根谱线合并：$$x_r(t)=\frac{1}{2}e^{-j\phi}e^{j(\omega_s-\omega_0)t}+\frac{1}{2}e^{j\phi}e^{-j(\omega_s-\omega_0)t}=\cos\!\big((\omega_s-\omega_0)t-\phi\big)$$ 看清楚了：因为正负频交叉串门，初相从 $+\phi$ 翻成了 $-\phi$！",
                r"<strong>(2) 推导带限数字微分器 $h_d[n]$</strong>：对 $H_d(e^{j\Omega})=j\frac{\Omega}{T}\;(|\Omega|\lt\pi)$ 用 DTFT 逆变换并分部积分：$$h_d[n]=\frac{1}{2\pi}\int_{-\pi}^{\pi} j\frac{\Omega}{T}e^{j\Omega n}\,\mathrm{d}\Omega$$ 当 $n=0$ 时，被积函数是奇函数，故 $h_d[0]=0$；当 $n\ne 0$ 时分部积分：$$h_d[n]=\frac{j}{2\pi T}\left[\left.\frac{\Omega e^{j\Omega n}}{jn}\right|_{-\pi}^{\pi}-\frac{1}{jn}\int_{-\pi}^{\pi}e^{j\Omega n}\,\mathrm{d}\Omega\right]=\frac{1}{2\pi nT}\big[\pi e^{j\pi n}-(-\pi)e^{-j\pi n}\big]-0=\frac{\cos(\pi n)}{nT}=\frac{(-1)^n}{nT}$$",
            ],
        ),
        example(
            "例题 1：欠采样混叠重建精准计算（对齐课件图 7.15 与高频单选）",
            r"(1) 将单频余弦 $x_1(t)=\cos(\omega_0 t)$ 以采样频率 $\omega_s$ 采样并经截止频率 $\frac{\omega_s}{2}$、增益 $T$ 的理想低通重建，若 $\omega_0=\frac{5}{6}\omega_s$，求重建信号 $x_r(t)$；(2) 若 $x_2(t)=\cos(4\pi t)+\cos(14\pi t)$ 以采样频率 $f_s=10\,\text{Hz}$（$\omega_s=20\pi$）采样并经 $\omega_c=10\pi$ 低通重建，求输出 $y(t)$。",
            r"每个频率分量独立检查是否超过半采样率 $\frac{\omega_s}{2}$：没超就原样保留；超了就不断加减 $\omega_s$ 折返进 $[0,\;\frac{\omega_s}{2}]$！",
            [
                r"<strong>(1) $\omega_0=\frac{5}{6}\omega_s$</strong>：因为 $\frac{5}{6}\omega_s\gt\frac{1}{2}\omega_s$，发生混叠！计算移位副本 $\omega_s-\omega_0=\omega_s-\frac{5}{6}\omega_s=\frac{1}{6}\omega_s\in(0,\frac{\omega_s}{2})$，故重建输出变为低频余弦：$$x_r(t)=\cos\!\left(\frac{1}{6}\omega_s t\right)$$",
                r"<strong>(2) 双频信号混叠</strong>：半采样角频率 $\frac{\omega_s}{2}=10\pi$。① 第一项 $\omega_1=4\pi\lt 10\pi$，无混叠，原样通过得 $\cos(4\pi t)$；② 第二项 $\omega_2=14\pi\gt 10\pi$，混叠折返频率为 $\omega_s-\omega_2=20\pi-14\pi=6\pi\lt 10\pi$，重建为 $\cos(6\pi t)$！",
                r"叠加得最终重建信号：$y(t)=\cos(4\pi t)+\cos(6\pi t)$。",
            ],
            r"若第二项频率高到 $\omega_2=24\pi$（大于 $\omega_s=20\pi$）呢？减去一个 $\omega_s$ 得 $24\pi-20\pi=4\pi\lt 10\pi$，居然直接叠到第一项上变成 $2\cos(4\pi t)$！所以通用口诀就是找最接近的 $k\omega_s$ 取 $|\omega_0-k\omega_s|$！",
            tag="课件原例",
        ),
        example(
            "例题 2：利用 C/D–Hd–D/C 实现模拟低通与半周期延迟（对齐第 7 章填空与计算）",
            r"在连续信号离散处理系统（C/D $\to H_d(e^{j\Omega}) \to$ D/C）中，采样周期 $T=10^{-3}\,\text{s}$，输入 $x_c(t)$ 带限于 $\omega_M=800\pi\,\text{rad/s}$。(1) 检查是否混叠；(2) 若想等效实现截止频率 $\omega_c=500\pi\,\text{rad/s}$ 的理想模拟低通，求数字滤波器截止频率 $\Omega_c$；(3) 若数字滤波器 $H_d(e^{j\Omega})=j\frac{\Omega}{T}\;(|\Omega|\lt\pi)$，求输入 $x_c(t)=\sin(400\pi t)$ 时的模拟输出 $y_c(t)$。",
            r"套用 $\Omega=\omega T$ 一把尺子量到底！先验 $\omega_M\lt\frac{\pi}{T}$，再直接把模拟频点乘 $T$ 变数字频点！",
            [
                r"<strong>(1) 无混叠检验</strong>：采样角频率 $\omega_s=\frac{2\pi}{T}=2000\pi\,\text{rad/s}$，半采样率 $\frac{\omega_s}{2}=1000\pi\gt\omega_M=800\pi$，满足采样定理，<strong>无混叠</strong>！",
                r"<strong>(2) 数字低通截止频率</strong>：由 $\Omega_c=\omega_c T=500\pi\times 10^{-3}=0.5\pi=\frac{\pi}{2}$，故 $H_d(e^{j\Omega})=\begin{cases}1, & |\Omega|\lt\frac{\pi}{2} \\ 0, & \frac{\pi}{2}\lt|\Omega|\le\pi\end{cases}$。",
                r"<strong>(3) 带限微分器响应</strong>：因为 $\omega_0=400\pi\lt 1000\pi$，系统严格等效于连续微分器 $H_c(j\omega)=j\omega$，直接对输入求导即可：$$y_c(t)=\frac{\mathrm{d}}{\mathrm{d}t}\sin(400\pi t)=400\pi\cos(400\pi t)$$",
            ],
            r"数字芯片神奇之处就在这里：只需改几行代码把 $H_d(e^{j\Omega})$ 换成 $e^{-j\Omega/2}$，就能造出半个采样周期 $T/2$ 的模拟超精密延迟器，完全不用买模拟延迟线！",
            tag="经典例题",
        ),
        warn(
            "高频避坑：混叠与 C/D 转换 4 大易错点",
            [
                r"<strong>把 $\Omega=\omega T$ 写反成 $\omega=\Omega T$</strong>：查量纲 1 秒自救！$\omega$ 单位是 $\text{rad/s}$，$T$ 单位是 $\text{s}$，两者相乘 $\omega T$ 才消去秒得到无量纲数字角频率 $\Omega$（单位 $\text{rad}$）！",
                r"<strong>忘记 C/D–$H_d$–D/C 等效为 LTI 系统的前提是无混叠</strong>：如果输入信号频率超出了 $\frac{\pi}{T}$，整个系统不仅混叠失真，甚至连<strong>时不变性都会被彻底破坏</strong>！",
                r"<strong>混叠频率忘检查多周期折返</strong>：若 $\omega_0=1.2\omega_s$，不能傻傻算 $\omega_s-\omega_0=-0.2\omega_s$，要看 $|\omega_0-k\omega_s|\lt\frac{\omega_s}{2}$，取 $k=1$ 得折返频率 $0.2\omega_s$（注意此时因为是 $\omega_0-\omega_s\gt 0$，初相<strong>不翻转</strong>！）。",
                r"<strong>把带限数字微分器 $H_d(e^{j\Omega})=j\frac{\Omega}{T}$ 漏除以 $T$</strong>：因为 $H_c(j\omega)=j\omega$，代入 $\omega=\frac{\Omega}{T}$ 必有 $\frac{1}{T}$！",
            ],
        ),
        tip(
            "名师口诀与速记闭环",
            [
                r"<strong>口诀</strong>：“<strong>欠采样就撞车，高频折返伪低频；$\omega$ 乘 $T$ 变 $\Omega$，半采刚好对上 $\pi$；无混等效连续系，时限带限不两立</strong>。”",
                r"<strong>解题妙手</strong>：看到 C/D–$H_d$–D/C 大题，先用 3 秒钟确认 $\omega_M\lt\frac{\pi}{T}$，确认后直接切回熟悉的模拟域用 $H_c(j\omega)=H_d(e^{j\omega T})$ 秒解！",
            ],
        ),
    ),
    section(
        "ss-ch5-s3",
        "7.5 离散时间信号采样、抽取与内插",
        "易混区分",
        intuition(
            "零基础物理直觉：离散序列的“减采样抽取”与“增采样内插”",
            [
                r"前面讲的都是对连续模拟信号采样；现在我们已经拿到一串数字序列 $x[n]$，在数字音频转码（比如把 48 kHz 音频转成 44.1 kHz）中，怎样在纯数字世界里改变采样率？答案是两大核心积木：<strong>抽取（减采样 Decimation）</strong>与<strong>内插（增采样 Interpolation）</strong>！",
                r"<strong>抽取 $x_b[n]=x[nN]$</strong> 就像“隔 $N$ 抽 1 再压紧编号”：先把中间点清零做离散采样，再把多余的 0 全部删掉往前挤！因为时间轴被强行压缩了 $N$ 倍，根据永恒的“时缩频展”，它的频谱会被<strong>拉宽 $N$ 倍</strong>！如果原频谱本来就宽于 $\frac{\pi}{N}$，拉宽 $N$ 倍就会冲出 $[-\pi,\pi]$ 边界发生灾难性混叠——所以抽取前必须确保原信号已带限于 $\frac{\pi}{N}$！",
                r"<strong>内插</strong>正好反着来：在每两个样点中间硬塞进 $N-1$ 个零（频谱瞬间<strong>压缩 $N$ 倍</strong>，同时原本在 $\pm 2\pi$ 的周期镜像也被压进 $[-\pi,\pi]$ 里变成了讨厌的假镜像！），接着用一个<strong>增益为 $N$、截止为 $\frac{\pi}{N}$ 的离散理想低通滤波器</strong>切掉所有假镜像，顺便把那些干巴巴的零点平滑插值成漂亮的新样点！",
            ],
        ),
        principle(
            "核心框架：离散脉冲采样、抽取与内插三步演化及非整数变采样率设计",
            [
                r"<strong>离散采样两步分解</strong>：① <strong>离散脉冲串采样</strong> $x_p[n]=x[n]\sum_{k=-\infty}^{\infty}\delta[n-kN]$（保留 $n$ 为 $N$ 的倍数的点，其余清零但<strong>位置留着</strong>）：频谱以 $\omega_s=\frac{2\pi}{N}$ 周期重复、幅值乘 $\frac{1}{N}$；② <strong>抽取（重新编号压紧）</strong> $x_b[n]=x_p[nN]=x[nN]$：把周期从 $\frac{2\pi}{N}$ 拉伸 $N$ 倍回 $2\pi$，即 <strong>$X_b(e^{j\omega})=X_p(e^{j\omega/N})$</strong>！",
                r"<strong>非整数倍（有理数 $M/L$ 倍）变采样率的铁律——永远“先内插（增 $L$），后抽取（减 $M$）”！</strong>原因很简单：如果先抽取，可能立刻产生不可逆的混叠把原信号毁掉；先用 $L$ 倍内插把频谱压缩保护起来，再做一次合并低通滤波（增益 $L$，截止频率取 $\min(\frac{\pi}{L},\;\frac{\pi}{M})$），最后做 $M$ 倍抽取，既绝不混叠又省掉一个滤波器！",
                r"<strong>等效采样率定理（高频判断）</strong>：对连续信号 $x_c(t)$ 先以间隔 $T$ 做 C/D 采样，再做 $N$ 倍抽取，整体效果 $x_b[n]=x_d[nN]=x_c(nNT)$，<strong>完全等价于直接以间隔 $NT$ 对 $x_c(t)$ 采样</strong>！",
            ],
        ),
        table(
            ["操作名称", "时域定义", "频域核心关系", "带宽变化与防混叠条件"],
            [
                [r"<strong>离散脉冲串采样</strong>", r"$x_p[n]=x[n]\sum_{k=-\infty}^{\infty}\delta[n-kN]$", r"$X_p(e^{j\omega})=\frac{1}{N}\sum_{k=0}^{N-1}X(e^{j(\omega-k\frac{2\pi}{N})})$", r"频谱以 $\frac{2\pi}{N}$ 周期重复；无混叠需 $\omega_M\lt\frac{\pi}{N}$"],
                [r"<strong>抽取（减采样 $\downarrow N$）</strong>", r"$x_b[n]=x[nN]$（每 $N$ 点取 $1$ 点）", r"$X_b(e^{j\omega})=X_p(e^{j\omega/N})=\frac{1}{N}\sum_{k=0}^{N-1}X(e^{j\frac{\omega-2\pi k}{N}})$", r"频带<strong>展宽 $N$ 倍</strong>；需先带限于 $\frac{\pi}{N}$；提高传输效率"],
                [r"<strong>补零（扩展 $\uparrow L$）</strong>", r"$x_e[n]=x[n/L]\,(L\mid n)$，其余补 $0$", r"$X_e(e^{j\omega})=X(e^{j\omega L})$", r"频带<strong>压缩 $L$ 倍</strong>，在 $[-\pi,\pi]$ 内产生 $L-1$ 个镜像"],
                [r"<strong>内插（增采样）</strong>", r"先补 $L-1$ 个零，再过离散低通", r"低通增益 $L$、截止 $\frac{\pi}{L}$，输出 $X_i(e^{j\omega})=L\cdot X(e^{j\omega L})\,(|\omega|\lt\frac{\pi}{L})$", r"频带<strong>压缩 $L$ 倍</strong>、平滑插值、消除镜像"],
            ],
        ),
        diagram(
            "有理数倍变采样率标准架构：先 L 倍内插，再合并 LPF，最后 M 倍抽取",
            r"""
  x[n]    +------+  xe[n]  +-------------------+  w[n]  +------+  y[n]
  ------->| ↑ L  |-------->| 离散理想低通 LPF   |------->| ↓ M  |------>
          | 补零 |         | 增益 = L          |        | 抽取 |
          +------+         | 截止 = min(π/L,π/M)|       +------+
                           +-------------------+

  频谱带宽演化轨迹 (假设原最高频 wM):
    x[n]: wM  ---(↑L 压缩)---> wM/L  ---(LPF 去镜像防混叠)--->  ---(↓M 展宽)---> (M/L)*wM
""",
            "记住合并低通公式：增采样因子 L 决定增益 = L；截止频率取 π/L（去镜像）和 π/M（防抽取混叠）的较小值！",
        ),
        formula(
            "抽取与内插频谱变换公式",
            [
                r"<strong>$N$ 倍抽取（减采样）频谱</strong>：$$x_b[n]=x[nN] \longleftrightarrow X_b(e^{j\omega})=\frac{1}{N}\sum_{k=0}^{N-1} X\!\left(e^{j\frac{\omega-2\pi k}{N}}\right)$$",
                r"<strong>$L$ 倍补零扩展与理想内插低通参数</strong>：$$X_e(e^{j\omega}) = X(e^{j\omega L}), \qquad H_{\text{int}}(e^{j\omega})=\begin{cases}L, & |\omega|\lt\frac{\pi}{L} \\ 0, & \frac{\pi}{L}\lt|\omega|\le\pi\end{cases}$$",
            ],
        ),
        derivation(
            "一步步推导：为什么补零后频谱变成 X(e^{jωL}) 而抽取频谱展宽 N 倍？",
            [
                r"<strong>(1) 补零（扩展 $\uparrow L$）频谱推导</strong>：设 $x_e[n]$ 仅在 $n=mL$ 处取 $x[m]$，其余全为 $0$。直接代入 DTFT 定义，所有零项消失，令 $n=mL$：$$X_e(e^{j\omega})=\sum_{n=-\infty}^{\infty} x_e[n]e^{-j\omega n}=\sum_{m=-\infty}^{\infty} x[m]e^{-j\omega(mL)}=\sum_{m=-\infty}^{\infty} x[m]e^{-j(\omega L)m}=X(e^{j\omega L})$$ 一行直接证毕！因为自变量乘了 $L$，所以原频谱在 $[-\pi,\pi]$ 上的图形被整体压扁 $L$ 倍塞进 $[-\frac{\pi}{L},\frac{\pi}{L}]$ 里，而在剩余空位里自动显现出原来在 $\pm 2\pi,\pm 4\pi\dots$ 处的周期副本（镜像）！",
                r"<strong>(2) 抽取（减采样 $\downarrow N$）频谱推导</strong>：先把 $x_p[n]$ 写成用 $x_b[m]=x[mN]$ 补零扩展的样子——等等，$x_p[n]$ 正好就是把 $x_b[m]$ 做 $N$ 倍补零后的结果！由上一步结论立刻反推：$X_p(e^{j\omega})=X_b(e^{j\omega N})$！做个变量代换 $\omega\to\frac{\omega}{N}$ 瞬间得到 <strong>$X_b(e^{j\omega})=X_p(e^{j\omega/N})$</strong>——把周期 $\frac{2\pi}{N}$ 拉伸 $N$ 倍成 $2\pi$，原基带主瓣也跟着<strong>展宽 $N$ 倍</strong>！",
            ],
        ),
        example(
            "例题 1：非整数倍频带展宽系统设计（对齐第 7 章课件 P45–46 原例 7.5）",
            r"已知离散序列 $x[n]$ 的频谱 $X(e^{j\omega})$ 在 $[-\pi,\pi]$ 内为底边位于 $\left[-\frac{2\pi}{9},\;\frac{2\pi}{9}\right]$、峰值高度为 $1$ 的三角波（最高频率 $\frac{2\pi}{9}$）。现欲利用增采样（内插）和减采样（抽取）将其频带充分利用，无失真地展宽到整个 $[-\pi,\pi]$（最高频变为 $\pi$）。请设计具体系统框图、标明内插因子 $L$、低通滤波器参数及抽取因子 $M$，并说明能否颠倒顺序！",
            r"算目标展宽倍数 $\frac{\pi}{2\pi/9}=\frac{9}{2}=4.5$！这不是整数，立刻拆成“先 $L=2$ 倍内插压缩一半，再 $M=9$ 倍抽取展宽 $9$ 倍”，中间合并一个理想低通！",
            [
                r"<strong>第一步：确定因子 $L$ 与 $M$</strong>：需将最高频率 $\frac{2\pi}{9}$ 乘以 $\frac{9}{2}$ 变为 $\pi$。采用<strong>先 $L=2$ 倍增采样（内插），后 $M=9$ 倍减采样（抽取）</strong>。",
                r"<strong>第二步：逐级追踪频谱演化与确定低通参数</strong>：① 经 $\uparrow 2$ 补零后，频谱压缩 $2$ 倍：基带三角波缩至 $\left[-\frac{\pi}{9},\;\frac{\pi}{9}\right]$，同时在 $\omega=\pm\pi$ 处出现镜像三角波（底边在 $[\frac{8\pi}{9},\;\pi]$ 与 $[-\pi,\;-\frac{8\pi}{9}]$），高度仍为 $1$；② 接离散理想低通滤波器：去镜像要求 $\omega_c\lt\frac{\pi}{2}$，防 $9$ 倍抽取混叠要求 $\omega_c\le\frac{\pi}{9}$，但注意原基带已恰占 $\left[-\frac{\pi}{9},\;\frac{\pi}{9}\right]$，故只要取 <strong>$\frac{\pi}{9}\le\omega_c\lt\frac{8\pi}{9}$ 且为防抽取时高空噪声混叠最优取 $\omega_c=\frac{\pi}{9}$</strong>（实际对本无噪信号，取 $\omega_c=\frac{\pi}{2}$ 也能去掉镜像且不切基带，因基带仅占到 $\frac{\pi}{9}$），低通通带增益设为 <strong>$G=L=2$</strong>（抵消后面抽取或保持基带高度；若要最终输出高度仍为 $1$，因 $\downarrow 9$ 会除以 $9$，可将增益调为 $9$）；③ 最后经 $\downarrow 9$ 抽取，频带展宽 $9$ 倍，恰好铺满 $[-\pi,\pi]$ 无任何混叠！",
                r"<strong>第三步：严正说明为何绝不能颠倒顺序（先 $\downarrow 9$ 后 $\uparrow 2$）</strong>：原频谱最高频 $\frac{2\pi}{9}\gt\frac{\pi}{9}$！若先直接做 $9$ 倍抽取，频谱展宽 $9$ 倍到达 $[-2\pi,\;2\pi]$，相邻周期副本立刻发生<strong>严重混叠破坏</strong>，后面再怎么内插和滤波都救不回来了！",
            ],
            r"太经典了！本题综合考察了内插、镜像消除、防混叠截止频率与顺序不可颠倒四大核心考点，堪称第 7 章期末压轴标准模板！",
            tag="课件原例",
        ),
        example(
            "例题 2：纯整数倍抽取防混叠与连续等效验证",
            r"一离散信号 $x[n]$ 最高频率 $\omega_M=\frac{\pi}{3}$。(1) 对 $x[n]$ 最多可以做几倍的整数倍抽取（不先滤波）而完全不产生混叠？(2) 若要对其进行 $4$ 倍抽取且不混叠，抽取前必须串联一个怎样的抗混叠离散低通滤波器？(3) 对连续信号先 $T=0.1\,\text{ms}$ 采样再 $4$ 倍抽取，等效于直接以多大频率（Hz）对连续信号采样？",
            r"牢记不混叠条件 $\omega_M\cdot N \lt \pi$（或 $\omega_M\lt\frac{\pi}{N}$），一秒算出最大整数 $N$！",
            [
                r"<strong>(1) 最大无混叠抽取因子</strong>：要求 $N\cdot\frac{\pi}{3}\lt\pi \implies N\lt 3$，因 $N$ 为正整数，故最多只能做 <strong>$N=2$ 倍抽取</strong>（抽取后最高频展宽为 $\frac{2\pi}{3}\lt\pi$）。",
                r"<strong>(2) $4$ 倍抽取前的抗混叠滤波</strong>：欲使 $4$ 倍抽取后不混叠，进入抽取器前的信号必须带限于 $\frac{\pi}{4}$，故须串联一个截止频率为 <strong>$\omega_c=\frac{\pi}{4}$</strong> 的离散低通滤波器（会切掉原信号中 $(\frac{\pi}{4},\frac{\pi}{3}]$ 的高频成分以保全低频不混叠）。",
                r"<strong>(3) 等效模拟采样率</strong>：等效采样周期 $T_{\text{eq}}=4T=0.4\,\text{ms}$，故等效采样频率 $f_{\text{eq}}=\frac{1}{0.4\times 10^{-3}}=2500\,\text{Hz}$（原采样率 $10\,\text{kHz}$ 除以 $4$）。",
            ],
            r"记牢直观对比：抽取减点 $\implies$ 时间变快 $\implies$ 频带变宽；内插加点 $\implies$ 时间变慢 $\implies$ 频带变窄！",
            tag="经典例题",
        ),
        warn(
            "高频避坑：抽取与内插 4 大易混雷区",
            [
                r"<strong>把抽取和内插对频带的影响记反</strong>：死记“时缩频展”——<strong>抽取（减采样 $\downarrow N$）</strong>样点减少时间轴压紧，频带<strong>展宽 $N$ 倍</strong>；<strong>内插（增采样 $\uparrow L$）</strong>插零拉长时间轴，频带<strong>压缩 $L$ 倍</strong>！",
                r"<strong>设计有理数倍变采样率时误选“先抽取后内插”</strong>：绝对禁止！永远<strong>先内插（$\uparrow L$）后抽取（$\downarrow M$）</strong>，才能避免先抽取就把原信号毁于混叠。",
                r"<strong>补零扩展忘记接低通去镜像</strong>：单纯补 $L-1$ 个零不是真正的内插，它的频谱里夹着 $L-1$ 个高频镜像，必须经过截止 $\frac{\pi}{L}$、增益 $L$ 的低通滤波才叫完整内插！",
                r"<strong>把离散脉冲串采样 $x_p[n]$ 和抽取 $x_b[n]$ 混为一谈</strong>：$x_p[n]$ 是清零留空位，频谱以 $\frac{2\pi}{N}$ 周期重复但主瓣宽度不变；$x_b[n]$ 是删掉空位压紧编号，才把频谱拉宽 $N$ 倍恢复 $2\pi$ 周期！",
            ],
        ),
        tip(
            "名师口诀与速记闭环",
            [
                r"<strong>口诀</strong>：“<strong>抽取删点频变胖，不混先限 $\pi/N$；内插补零频变瘦，低通去镜增益 $L$；非整先增后再减，颠倒顺序混叠惨</strong>。”",
                r"<strong>全章收官</strong>：第 7 章把模拟连续世界和数字离散世界打通了！下一章（第 8 章）我们将走进现代无线与数字通信系统，看看调制解调、FDM/TDM 与 PCM 怎么把今天的频谱搬移和采样定理玩出花！",
            ],
        ),
    ),
]
