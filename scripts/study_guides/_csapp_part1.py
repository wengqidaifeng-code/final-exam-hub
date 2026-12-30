# -*- coding: utf-8 -*-
"""
CSAPP Study Guide — Part 1: Chapters 2, 3, 5 (ch = 0, 1, 2)
融合 CMU 15-213 Randal Bryant 原版精讲与九曲阑干 CSAPP 零基础直觉体系。
覆盖 2021–2024 华农期末真题全部高频考点（补码、位运算、IEEE 754、x86-64 汇编、栈溢出、控制流逆向、CPE 优化与超标量并行）。
"""

from __future__ import annotations

from study_guides.builder import (
    code_block,
    derivation,
    diagram,
    esc_code,
    example,
    formula,
    intuition,
    principle,
    section,
    table,
    tip,
    warn,
)


def ic(text: str) -> str:
    """Safe inline <code> tag with automatic HTML escaping (&, <, >)."""
    return f"<code>{esc_code(text)}</code>"


# ==============================================================================
# 第 2 章（ch=0）：信息的表示和处理
# ==============================================================================

CSAPP_CH0 = [
    section(
        "csapp-ch0-s1",
        "2.1 字节序（大小端）、二进制补码编码与 C 语言位运算陷阱",
        "必考计算",
        intuition(
            "零基础直觉：为什么计算机偏偏用“怪异”的补码，而不是“符号位 + 数值”？",
            [
                r"刚接触计算机底层时，很多人会问：既然人脑习惯用“正负号 + 绝对值”（原码），为什么全球几乎所有 CPU 都要用看似别扭的<strong>二进制补码（Two's Complement）</strong>？答案非常工程化：<strong>为了省掉减法器电路，让加法和减法共用同一套硬件加法器！</strong>",
                r"把 8 位整数想象成一个刻着 $0\sim 255$ 的圆盘时钟：从 $0$ 顺时针走 1 格是 $+1$，从 $0$ 逆时针倒退 1 格就落在了 $255$（即二进制 "
                + ic("1111 1111")
                + r"）。如果我们直接把最高位（第 $w-1$ 位）的权重定义成<strong>负权 $-2^{w-1}$</strong>，其余位依然是正权 $+2^i$，那么 "
                + ic("1111 1111")
                + r" 天然就是 $-128 + 127 = -1$！此时计算 $5 + (-3)$，硬件直接把两个二进制串送进同一个加法器，进位自然溢出截断，结果精确等于 $2$——CPU 连“判断正负号”的逻辑都不需要！",
                r"而<strong>大小端（Endianness）</strong>就像写日期：中国习惯“年-月-日”（高有效字节放低地址，叫<strong>大端法 Big-Endian</strong>），欧美习惯“日-月-年”（低有效字节放低地址，叫<strong>小端法 Little-Endian</strong>）。现代 x86-64 PC 与手机（ARM 默认）几乎全是<strong>小端法</strong>，因此内存低地址里放的是数字的“尾巴”。",
            ],
        ),
        principle(
            "底层机理：字节序内存布局、补码不对称性与 C 语言位/逻辑运算本质",
            [
                r"<strong>十六进制与字节速换</strong>：1 个字节 = 8 个比特（bit），恰好对应 <strong>2 位十六进制数</strong>（每 1 位十六进制 = 4 个比特，记住锚点 "
                + ic("A=1010(10)")
                + r"、"
                + ic("C=1100(12)")
                + r"、"
                + ic("F=1111(15)")
                + r"）。十六进制加十进制（如 "
                + ic("0x208 + 12")
                + r"）时，把十进制先拆成十六进制 "
                + ic("0x0C")
                + r" 再逐位满 16 进 1，零失误。",
                r"<strong>大端 vs 小端存储规则</strong>：多字节对象（如 4 字节 "
                + ic("int x = 0x01234567")
                + r"）占连续 4 个字节地址 "
                + ic("0x100 ~ 0x103")
                + r"。<strong>小端序</strong>记住四个字：<strong>低低高高</strong>（低有效字节 "
                + ic("0x67")
                + r" 存低地址 "
                + ic("0x100")
                + r"，高有效字节 "
                + ic("0x01")
                + r" 存高地址 "
                + ic("0x103")
                + r"）；<strong>大端序</strong>相反，符合人类从左到右阅读直觉（网络字节序采用大端）。",
                r"<strong>位运算 vs 逻辑运算的天壤之别</strong>：按位运算符（"
                + ic("&")
                + r"、"
                + ic("|")
                + r"、"
                + ic("~")
                + r"、"
                + ic("^")
                + r"）逐比特独立并行操作，输出仍是完整的 8/32 位字节值；而逻辑运算符（"
                + ic("&&")
                + r"、"
                + ic("||")
                + r"、"
                + ic("!")
                + r"）把整个非零值一律视为真（1）、全零视为假（0），输出<strong>永远只有 "
                + ic("0x01")
                + r" 或 "
                + ic("0x00")
                + r"</strong>，且具有短路特性！",
                r"<strong>移位与常数乘法优化</strong>：算术右移（有符号数）高位补<strong>符号位</strong>，逻辑右移（无符号数）高位补 <strong>0</strong>。整数乘法指令很慢（3 个周期），编译器会把 "
                + ic("x * K")
                + r" 拆成若干个 2 的幂次移位再加减，例如 "
                + ic("(x << 1) + (x << 3)")
                + r" 等价于 $x \times (2^1 + 2^3) = 10x$。",
            ],
        ),
        diagram(
            "32 位整数 0x01234567 在大端 / 小端内存中的逐字节排布",
            r"""
32位整数值:  0x  01    23    45    67
                [MSB]              [LSB]
               最高有效字节        最低有效字节

内存地址:     0x100   0x101   0x102   0x103
            +-------+-------+-------+-------+
大端法(BE): |  01   |  23   |  45   |  67   |  <-- 高字节在低地址（网络序、人眼顺读）
            +-------+-------+-------+-------+
小端法(LE): |  67   |  45   |  23   |  01   |  <-- 低字节在低地址（x86-64/Intel 必考！）
            +-------+-------+-------+-------+
""",
            r"注意：字节内部的 8 个 bit 顺序不变，变的只是<strong>多字节之间的排列顺序</strong>；单字节数组 "
            + ic("char[]")
            + r"（如 ASCII 字符串）不存在大小端差异。",
        ),
        formula(
            "核心编码公式：无符号、补码与双射转换",
            [
                r"对任意 $w$ 位二进制位向量 $\vec{x} = [x_{w-1}, x_{w-2}, \dots, x_0]$：",
                r"$$B2U_w(\vec{x}) = \sum_{i=0}^{w-1} x_i 2^i \in [0,\ 2^w - 1]$$",
                r"$$B2T_w(\vec{x}) = -x_{w-1} 2^{w-1} + \sum_{i=0}^{w-2} x_i 2^i \in [-2^{w-1},\ 2^{w-1} - 1]$$",
                r"<strong>有符号转无符号（位模式一字不改，只改解释规则）</strong>：",
                r"$$T2U_w(x) = \begin{cases} x + 2^w, & x \lt 0 \\ x, & x \ge 0 \end{cases}$$",
                r"<strong>补码取反恒等式</strong>：$-x = \sim x + 1$（特例：$x = T_{\min} = -2^{w-1}$ 时，$-T_{\min}$ 溢出回绕依然等于 $T_{\min}$ 本身！因为 $|T_{\min}| = T_{\max} + 1$，范围天然不对称）。",
            ],
        ),
        derivation(
            "一步步推导：为何 -1 < 0U 结果为 0，以及补码截断如何计算？",
            [
                r"<strong>推演 1（C 语言有符号/无符号隐式提升规则）</strong>：在 C 语言中，只要同一个算术或比较表达式里<strong>同时出现有符号数和无符号数</strong>，编译器就会把有符号数隐式强转为无符号数（底层位模式不变）。以 32 位机上的 "
                + ic("-1 < 0U")
                + r" 为例：左边 "
                + ic("-1")
                + r" 是 "
                + ic("int")
                + r"（补码位模式全 1："
                + ic("0xFFFFFFFF")
                + r"），右边 "
                + ic("0U")
                + r" 是 "
                + ic("unsigned")
                + r"。于是 "
                + ic("-1")
                + r" 按公式 $T2U_{32}(-1) = -1 + 2^{32} = 4294967295 = U_{\max}$ 解释。比较变成 $4294967295 \lt 0$，显然为<strong>假（0）</strong>！",
                r"<strong>推演 2（"
                + ic("sizeof()")
                + r" 死循环致命坑）</strong>：循环 "
                + ic("for (int i = 40; i - sizeof(int) >= 0; i -= sizeof(int))")
                + r" 为何停不下来？因为 "
                + ic("sizeof(int)")
                + r" 返回类型是<strong>无符号类型 "
                + ic("size_t")
                + r"</strong>！当 "
                + ic("i")
                + r" 减到 0 后再减 4，表达式 "
                + ic("i - sizeof(int)")
                + r" 按无符号减法回绕成一个巨大的正数 $2^{32}-4$（64 位下 $2^{64}-4$），依然 $\ge 0$，循环<strong>永不终止</strong>！",
                r"<strong>推演 3（补码加法与位截断）</strong>：6 位补码相加 "
                + ic("x = -12, y = -15")
                + r"，真值和为 $-27$。先写出 6 位补码：最高位权重 $-32$，要凑 $-27$ 还需 $+5 = (00101)_2$，所以 $-27$ 的 6 位补码是 "
                + ic("100101")
                + r"。若截断保留低 5 位，直接丢弃最高位得 "
                + ic("00101")
                + r"，重新按 5 位补码解读：最高位是 0，值为 <strong>$+5$</strong>！",
            ],
        ),
        table(
            ["位宽 $w$", "无符号最大值 $U_{\\max}$", "补码最小值 $T_{\\min}$", "补码最大值 $T_{\\max}$", "C 常见对应类型（x86-64）"],
            [
                ["8 位", "$255$", "$-128$", "$127$", ic("char / signed char")],
                ["16 位", "$65535$", "$-32768$", "$32767$", ic("short")],
                ["32 位", "$4{,}294{,}967{,}295$", "$-2{,}147{,}483{,}648$", "$2{,}147{,}483{,}647$", ic("int")],
                ["64 位", "$2^{64}-1$", "$-2^{63}$", "$2^{63}-1$", ic("long / void* 指针")],
            ],
        ),
        example(
            "真题演算 1：单字节位运算与逻辑运算混合求值（2024 A 卷原题）",
            r"假设 1 字节变量 "
            + ic("x = 0xF3")
            + r"、"
            + ic("y = 0x8C")
            + r"，请用十六进制计算以下 6 个 C 表达式的 1 字节结果："
            + r"<br>(1) "
            + ic("x & (x ^ y)")
            + r"　(2) "
            + ic("~x | !y")
            + r"　(3) "
            + ic("x || y")
            + r"　(4) "
            + ic("x & !y")
            + r"　(5) "
            + ic("~x + 1")
            + r"　(6) "
            + ic("(x << 1) + (y << 2)"),
            r"第一步永远先把十六进制拆成<strong>两位一组的 8 位二进制</strong>，并且看清每个符号是<strong>按位（单个符号）</strong>还是<strong>逻辑（双符号或 <code>!</code>）</strong>！特别注意 1 字节运算超出 8 位要直接截断丢弃高位。",
            [
                r"<strong>展开二进制</strong>："
                + ic("x = 0xF3 = 1111 0011")
                + r"，"
                + ic("y = 0x8C = 1000 1100")
                + r"。先顺手算出常用中间件："
                + ic("~x = 0000 1100 = 0x0C")
                + r"；因 "
                + ic("y != 0")
                + r"，故逻辑非 "
                + ic("!y = 0x00")
                + r"。",
                r"<strong>(1) "
                + ic("x & (x ^ y)")
                + r"</strong>：先算异或（相同为 0、不同为 1）："
                + ic("1111 0011 ^ 1000 1100 = 0111 1111 = 0x7F")
                + r"；再与 "
                + ic("x")
                + r" 按位与："
                + ic("1111 0011 & 0111 1111 = 0111 0011 = 0x73")
                + r"。（巧解：恒等式 "
                + ic("x & (x ^ y) == x & ~y")
                + r"！）",
                r"<strong>(2) "
                + ic("~x | !y")
                + r"</strong>："
                + ic("0x0C | 0x00 = 0x0C")
                + r"（千万别把 "
                + ic("!y")
                + r" 算成按位取反 "
                + ic("~y")
                + r"！）。",
                r"<strong>(3) "
                + ic("x || y")
                + r"</strong>：逻辑或，只要有非零值结果必为真，即 <strong>"
                + ic("0x01")
                + r"</strong>。",
                r"<strong>(4) "
                + ic("x & !y")
                + r"</strong>："
                + ic("0xF3 & 0x00 = 0x00")
                + r"。",
                r"<strong>(5) "
                + ic("~x + 1")
                + r"</strong>："
                + ic("0x0C + 0x01 = 0x0D")
                + r"（这正是 8 位补码下 "
                + ic("-x")
                + r" 的值，验证："
                + ic("0xF3 + 0x0D = 0x100")
                + r" 截断为 "
                + ic("0x00")
                + r"）。",
                r"<strong>(6) "
                + ic("(x << 1) + (y << 2)")
                + r"</strong>：1 字节左移高位挤出、低位补 0："
                + ic("x << 1 = 1110 0110 = 0xE6")
                + r"；"
                + ic("y << 2 = 0011 0000 = 0x30")
                + r"。相加："
                + ic("0xE6 + 0x30 = 0x116")
                + r"，截断为 1 字节保留低 8 位得 <strong>"
                + ic("0x16")
                + r"</strong>。",
            ],
            r"思考变式：如果只允许使用按位运算符 "
            + ic("~")
            + r" 和 "
            + ic("&")
            + r" 实现异或 "
            + ic("x ^ y")
            + r"（2022 A 卷真题），如何构造？由 $x \oplus y = (x \lor y) \land \neg(x \land y)$，再用德摩根律把 $x \lor y$ 换为 $\neg(\neg x \land \neg y)$，得 "
            + ic("~(~x & ~y) & ~(x & y)")
            + r"。",
            tag="2024 A 卷真题",
        ),
        warn(
            "考场高频避坑清单（这 4 个坑每年必杀一半人！）",
            [
                r"<strong>避坑 1：把逻辑非 "
                + ic("!")
                + r" 误当成按位取反 "
                + ic("~")
                + r"</strong>。"
                + ic("!0x8C")
                + r" 等于 "
                + ic("0x00")
                + r"，绝不是 "
                + ic("0x73")
                + r"！记住：双字符逻辑运算（"
                + ic("&&, ||")
                + r"）和 "
                + ic("!")
                + r" 的结果永远只能是 "
                + ic("0x00")
                + r" 或 "
                + ic("0x01")
                + r"。",
                r"<strong>避坑 2：补码最小值 $T_{\min}$ 溢出反例</strong>。选择题常问“对所有 32 位 "
                + ic("int x")
                + r" 恒为真的表达式”：遇到 "
                + ic("x > 0 || -x >= 0")
                + r"、"
                + ic("x < 0 => x - 1 < 0")
                + r"、"
                + ic("x * x >= 0")
                + r" 第一时间代入 <strong>$x = T_{\min} = -2^{31}$</strong> 或 <strong>$x = 65535$</strong> 砸烂它（$-T_{\min} = T_{\min} \lt 0$；$T_{\min} - 1 = T_{\max} \gt 0$；$65535^2$ 溢出变负）！",
                r"<strong>避坑 3：C 语言中的 "
                + ic("-2147483648")
                + r" 写法</strong>。在 C90/32 位机上直接写 "
                + ic("-2147483648")
                + r" 会先解析正数再取负导致类型提升，因此头文件 "
                + ic("<limits.h>")
                + r" 必须写成 "
                + ic("-2147483647 - 1")
                + r" 来表达 $T_{\min}$。",
                r"<strong>避坑 4：有符号右移负数向负无穷舍入（而非向零舍入）</strong>。例如 "
                + ic("-5 >> 1")
                + r" 得 "
                + ic("-3")
                + r"，若要用右移实现除以 $2^k$ 向零舍入，负数必须先加偏置 $(2^k - 1)$ 再右移：<code>(x + (1 &lt;&lt; k) - 1) &gt;&gt; k</code>。",
            ],
        ),
        tip(
            "九曲阑干 & 15-213 速记口诀",
            r"<strong>小端低低高高记，补码首权负二幂；有符无符一混算，全员升级无符号；逻辑只吐零和一，证伪先拿 Tmin 砸！</strong>",
        ),
    ),
    section(
        "csapp-ch0-s2",
        "2.2 IEEE 754 浮点数编码、规格化/非规格化衔接与向偶数舍入",
        "必考大题",
        intuition(
            "零基础直觉：32 个比特怎么装下从原子半径到宇宙直径的数字？",
            [
                r"32 位补码整数最多只能表示到 21 亿（$\approx 2.1 \times 10^9$），既装不下阿伏伽德罗常数 $6.02 \times 10^{23}$，也装不下电子质量 $9.11 \times 10^{-31}$。怎么办？人类早就在物理课上发明了<strong>科学计数法</strong>：$V = (-1)^s \times M \times 2^E$！",
                r"<strong>IEEE 754 浮点数就是二进制版的科学计数法</strong>：把 32 个比特切成三段——<strong>1 位符号位 $s$</strong> 管正负、<strong>8 位阶码 $exp$</strong> 管数量级（小数点往左还是往右漂移）、<strong>23 位尾数 $frac$</strong> 管有效数字精度。",
                r"最天才的设计有两个：① <strong>隐含前导 1</strong>：二进制科学计数法里，任何非零规格化数的小数点前必然是 "
                + ic("1")
                + r"（例如 $1.101_2 \times 2^3$），既然永远是 1，干脆不存它，白赚 1 位精度（23 位存出 24 位有效精度）！② <strong>移码偏置 $\text{Bias} = 2^{k-1}-1$</strong>：阶码不存补码而存无符号移码，这样比较两个正浮点数大小时，硬件直接按普通无符号整数逐位比大小就能出结果，速度极快！",
            ],
        ),
        principle(
            "底层机理：IEEE 754 位域划分与三大编码区间（规格化 / 非规格化 / 特殊值）",
            [
                r"任意 $(1, k, n)$ 浮点格式包含 1 位符号位 $s$、$k$ 位阶码字段 $exp$（偏置常数 $\text{Bias} = 2^{k-1} - 1$）与 $n$ 位小数字段 $frac$（记二进制小数 $f = 0.f_{n-1}f_{n-2}\dots f_0 \in [0, 1)$）。标准单精度（"
                + ic("float")
                + r"）为 $(1, 8, 23)$，$\text{Bias} = 127$；双精度（"
                + ic("double")
                + r"）为 $(1, 11, 52)$，$\text{Bias} = 1023$。考题非常喜欢出<strong>自定义迷你浮点</strong>（如 7 位、8 位、9 位格式），公式 100% 通用！",
                r"<strong>情况 1：规格化值（Normalized，$exp$ 既非全 0 也非全 1）</strong>。这是绝大多数浮点数的常态：阶码值 $E = e - \text{Bias}$（$e$ 是 $exp$ 的无符号整数值），尾数 $M = 1 + f$（带有隐含前导 1）。",
                r"<strong>情况 2：非规格化值（Denormalized，$exp$ 全为 0）</strong>。专门用来表示<strong>零</strong>（$+0.0$ 和 $-0.0$）以及<strong>非常接近 0 的极小数</strong>。此时尾数取消隐含前导 1，改为 $M = f$；而阶码定为 <strong>$E = 1 - \text{Bias}$</strong>（千万注意不是 $-\text{Bias}$！）。",
                r"<strong>情况 3：特殊值（Special，$exp$ 全为 1）</strong>。当 $frac$ 全为 0 时表示<strong>无穷大 $+\infty$ / $-\infty$</strong>（由 $s$ 决定正负）；当 $frac \ne 0$ 时表示 <strong>NaN（Not a Number）</strong>，如 $\sqrt{-1}$ 或 $\infty - \infty$。",
            ],
        ),
        diagram(
            "IEEE 754 单精度（32 位）与双精度（64 位）位域结构图",
            r"""
单精度 float (32 bit, Bias = 127):
  31  30        23 22                                0
 +---+------------+-----------------------------------+
 | s |    exp     |               frac                |
 |1位|    8位     |               23位                |
 +---+------------+-----------------------------------+
  符号   阶码(移码)          小数字段 f = 0.xxx...

双精度 double (64 bit, Bias = 1023):
  63  62          52 51                                          0
 +---+--------------+---------------------------------------------+
 | s |     exp      |                    frac                     |
 |1位|     11位     |                    52位                     |
 +---+--------------+---------------------------------------------+
""",
            r"记忆锚点：单精度 <strong>1 + 8 + 23 = 32</strong>（Bias=127），双精度 <strong>1 + 11 + 52 = 64</strong>（Bias=1023）；通用偏置 $\text{Bias} = 2^{k-1} - 1$。",
        ),
        formula(
            "IEEE 754 通用数值公式与精度对比",
            [
                r"$$V = (-1)^s \times M \times 2^E, \qquad \text{Bias} = 2^{k-1} - 1$$",
                r"$$\text{规格化}\ (0 \lt e \lt 2^k - 1):\quad E = e - \text{Bias},\quad M = 1 + f$$",
                r"$$\text{非规格化}\ (e = 0):\quad E = 1 - \text{Bias},\quad M = f$$",
            ],
        ),
        derivation(
            "一步步推导：为什么非规格化阶码必须是 E = 1 - Bias？以及“向偶数舍入”如何判定？",
            [
                r"<strong>深度追问：为什么非规格化时 $E = 1 - \text{Bias}$ 而不是 $0 - \text{Bias}$？</strong><br>假设用 8 位迷你浮点（$k=4, n=3, \text{Bias}=7$）。看两个相邻的位模式："
                + r"<br>① <strong>最大非规格化数</strong>："
                + ic("0 0000 111")
                + r"，此时 $M = 0.111_2 = \frac{7}{8}$；"
                + r"<br>② <strong>最小规格化数</strong>："
                + ic("0 0001 000")
                + r"，此时 $e = 1 \Rightarrow E = 1 - 7 = -6$，$M = 1.000_2 = \frac{8}{8}$。"
                + r"<br>若非规格化也取 $E = 1 - 7 = -6$，则最大非规格化数是 $\frac{7}{8} \times 2^{-6}$，最小规格化数是 $\frac{8}{8} \times 2^{-6}$，两者间隔恰好等于最小步长 $\frac{1}{8} \times 2^{-6}$，实现<strong>平滑无缝过渡（Gradual Underflow）</strong>！如果错设成 $E = -\text{Bias} = -7$，两者之间就会出现一个巨大的空洞！",
                r"<strong>向偶数舍入（Round-to-Even）三步法</strong>：IEEE 754 默认舍入模式，用于消除长期累加统计偏差。设要保留到小数点后 $m$ 位，观察被舍弃的剩余部分（记为残余位）："
                + r"<br>① 残余位 <strong>严格大于一半</strong>（即紧挨保留位的第 1 位是 "
                + ic("1")
                + r"，且后面还存在至少一个 "
                + ic("1")
                + r"，如 "
                + ic("101")
                + r"、"
                + ic("11")
                + r"）→ <strong>向上进 1</strong>；"
                + r"<br>② 残余位 <strong>严格小于一半</strong>（紧挨保留位的第 1 位是 "
                + ic("0")
                + r"）→ <strong>直接截断舍去</strong>；"
                + r"<br>③ 残余位 <strong>恰好等于一半</strong>（"
                + ic("100...0")
                + r"，只有紧挨那一位是 1，后面全是 0）→ <strong>看保留的最后一位（最低有效位 LSB）</strong>：若 LSB 是 "
                + ic("0")
                + r"（偶）则舍去不动，若 LSB 是 "
                + ic("1")
                + r"（奇）则进 1 把它凑成偶（"
                + ic("0")
                + r"）！",
                r"<strong>C 语言 int / float / double 转换真相</strong>：32 位 "
                + ic("int")
                + r" 有 31 位数值精度，而 "
                + ic("float")
                + r" 只有 24 位有效精度（但指数最大到 $2^{127}$），所以 "
                + ic("int -> float")
                + r" <strong>绝不溢出，但可能舍入丢精度</strong>（故 "
                + ic("x == (int)(float)x")
                + r" 不一定为真！）；而 "
                + ic("double")
                + r" 有 53 位有效精度，因此 "
                + ic("int -> double")
                + r" <strong>完全精确、既不溢出也不舍入</strong>（"
                + ic("x == (int)(double)x")
                + r" 恒为真）！",
            ],
        ),
        table(
            ["类型转换方向", "会不会溢出？", "会不会舍入丢精度？", "常见真题判断题结论"],
            [
                [ic("int -> float"), r"<strong>不会</strong>（$2^{31} \lt 2^{127}$）", "<strong>会</strong>（31 位 > 24 位尾数）", ic("(int)(float)x == x") + " <strong>不一定为真</strong>"],
                [ic("int -> double"), "<strong>不会</strong>", "<strong>不会</strong>（31 位 < 53 位尾数）", ic("(int)(double)x == x") + " <strong>恒为真</strong>"],
                [ic("float -> double"), "<strong>不会</strong>", "<strong>不会</strong>（全范围精确包含）", ic("(float)(double)f == f") + " <strong>恒为真</strong>"],
                [ic("double -> float"), r"<strong>可能溢出为 $\pm\infty$</strong>", "<strong>可能舍入</strong>", ic("d == (double)(float)d") + " 不一定为真"],
                [ic("float/double -> int"), r"<strong>可能溢出</strong>（返回 $T_{\min}$）", "<strong>向零截断小数</strong>", "浮点加法满足交换律但<strong>不满足结合律</strong>"],
            ],
        ),
        example(
            "真题演算 1：IEEE 754 单精度解码与翻倍编码（2024 A 卷计算题原题）",
            r"已知 IEEE 754 单精度浮点数二进制位模式为："
            + ic("1 10000011 11000000000000000000000")
            + r"。<br>（1）求它对应的十进制数值；<br>（2）将该十进制数乘以 $-2$，写出结果的 IEEE 754 单精度二进制表示。",
            r"先按 1-8-23 切三刀：看阶码是否全 0 或全 1 确认是规格化数，再套 $V = (-1)^s \times (1+f) \times 2^{e-127}$；第（2）问乘以 $-2$ 其实根本不需要重头拆数，直接把符号位翻转、阶码 $+1$ 即可秒杀并验算！",
            [
                r"<strong>切分三段</strong>：符号位 $s = 1$（负数）；阶码字段 $exp = (10000011)_2 = 128 + 2 + 1 = 131$；小数字段 $frac = 1100\dots 0_2$。",
                r"<strong>计算第（1）问</strong>：因 $0 \lt 131 \lt 255$，为<strong>规格化数</strong>。<br>阶码 $E = 131 - 127 = 4$；<br>尾数 $M = 1 + 0.11_2 = 1 + \frac{1}{2} + \frac{1}{4} = 1.75$；<br>数值 $V = (-1)^1 \times 1.75 \times 2^4 = -1.75 \times 16 = \mathbf{-28}$。",
                r"<strong>计算第（2）问</strong>：$-28 \times (-2) = +56$。<br>法一（常规编码）：$56 = 32 + 16 + 8 = (111000)_2 = 1.11_2 \times 2^5$。符号位 $s = 0$，阶码 $e = E + 127 = 5 + 127 = 132 = (10000100)_2$，小数 $frac = 11000000000000000000000$。<br>法二（秒杀验算）：乘以 $-2 = (-1) \times 2^1$，即符号位 $1 \to 0$，阶码 $131 \to 132$，尾数完全不变！<br>最终结果：<strong>"
                + ic("0 10000100 11000000000000000000000")
                + r"</strong>。",
            ],
            r"核验技巧：十进制数 $28 = 7 \times 4 = (1.75) \times 16$，二进制尾数必然只有两个 1（"
            + ic("11")
            + r"）；若乘以 $-0.5$ 则符号翻转、阶码减 1（$131 \to 130$）。",
            tag="2024 A 卷真题",
        ),
        example(
            "真题演算 2：迷你浮点格式转换与向偶数舍入（2023 A 卷选择题原题）",
            r"给定 7 位无符号 IEEE 浮点格式 A（$k=3$ 位阶码，$n=4$ 位小数）的位模式 "
            + ic("011 1011")
            + r"，将其转换为 7 位格式 B（$k=4$ 位阶码，$n=3$ 位小数），采用<strong>向偶数舍入</strong>，求格式 B 的 7 位位模式。",
            r"格式转换四步走：① 算格式 A 的 $\text{Bias}_A$ 并写出真值 $M \times 2^E$；② 把 $M$ 从 4 位小数向偶数舍入到 3 位小数（若产生进位导致 $M=2.0$ 要右规使 $E+1$）；③ 用格式 B 的 $\text{Bias}_B$ 算新阶码 $e_B = E + \text{Bias}_B$；④ 拼接结果。",
            [
                r"<strong>解析格式 A</strong>：$k_A = 3 \Rightarrow \text{Bias}_A = 2^{3-1} - 1 = 3$。阶码 $exp_A = (011)_2 = 3$（规格化），故 $E = 3 - 3 = 0$。尾数 $M = 1.1011_2$。",
                r"<strong>向偶数舍入到 $n_B = 3$ 位小数</strong>：保留 3 位小数为 $1.101$，残余位是单个 "
                + ic("1")
                + r"（恰好等于一半 $0.0001_2$！）。查看最低保留位（第 3 位小数），当前是 <strong>"
                + ic("1")
                + r"（奇数）</strong>，按向偶数舍入必须<strong>向上进 1</strong>：$1.101_2 + 0.001_2 = 1.110_2$！",
                r"<strong>编码到格式 B</strong>：$k_B = 4 \Rightarrow \text{Bias}_B = 2^{4-1} - 1 = 7$。因舍入未满 2.0，指数仍为 $E = 0$，故新阶码 $e_B = 0 + 7 = 7 = (0111)_2$，新小数字段 $frac_B = 110$。",
                r"<strong>拼接输出</strong>：格式 B 位模式为 <strong>"
                + ic("0111 110")
                + r"</strong>。",
            ],
            r"对比 2024 A 卷真题：二进制小数 "
            + ic("0.11010")
            + r" 舍入到 3 位小数，保留部分为 "
            + ic("0.110")
            + r"，残余位是 "
            + ic("10")
            + r"（恰好一半），但此时最低保留位已经是偶数 "
            + ic("0")
            + r"，所以<strong>直接舍去</strong>得 "
            + ic("0.110")
            + r"！一进一舍，全看最低保留位奇偶性！",
            tag="2023 A 卷真题",
        ),
        warn(
            "浮点考场高频陷阱清单",
            [
                r"<strong>陷阱 1：浮点加法不满足结合律！</strong>例如 "
                + ic("(3.14 + 1e20) - 1e20")
                + r" 结果是 "
                + ic("0.0")
                + r"（$3.14$ 在对阶时被大数吞没），而 "
                + ic("3.14 + (1e20 - 1e20)")
                + r" 结果是 "
                + ic("3.14")
                + r"。因此编译器默认<strong>绝不能</strong>随意重排浮点运算顺序！",
                r"<strong>陷阱 2：非规格化数忘记改 $E = 1 - \text{Bias}$ 或误加隐含 1</strong>。只要看到阶码全为 0，立刻条件反射：<strong>无隐含 1（$M = 0.frac$），阶码多加 1（$E = 1 - \text{Bias}$）</strong>。",
                r"<strong>陷阱 3：把 "
                + ic("(1.1111)_2")
                + r" 向上舍入忘记规格化</strong>。若 $1.111_2$ 进位变成 $10.000_2 = 1.000_2 \times 2^1$，必须把小数段置 "
                + ic("000")
                + r" 并把<strong>阶码 $e$ 加 1</strong>！",
            ],
        ),
        tip(
            "九曲阑干浮点速记口诀",
            r"<strong>单精一八二三，偏置一百二七；全零去一补一阶，全一零穷非零南（NaN）；半途舍入看末位，奇进偶舍零偏差！</strong>",
        ),
    ),
]


# ==============================================================================
# 第 3 章（ch=1）：程序的机器级表示（x86-64 汇编）
# ==============================================================================

CSAPP_CH1 = [
    section(
        "csapp-ch1-s1",
        "3.1 x86-64 寄存器约定、数据传送、寻址模式与 leaq 算术魔法",
        "必考汇编",
        intuition(
            "零基础直觉：把 CPU 想象成书桌，寄存器就是手边的 16 个便签格",
            [
                r"为什么 C 语言变量最后都要翻译成 "
                + ic("%rax")
                + r"、"
                + ic("%rdi")
                + r" 这些晦涩的名字？把内存想象成一栋巨大的图书馆，而 CPU 是你的书桌：每次跑去图书馆拿数据要几百个时钟周期，而直接读写书桌上 <strong>16 个 64 位通用寄存器</strong>只需不到 1 个周期！",
                r"x86-64 汇编有两种风格，CSAPP 和 GCC 默认用的是 <strong>AT&T 语法</strong>。记住唯一铁律：<strong>数据永远是从左流向右（源操作数在前，目的操作数在后）</strong>！比如 "
                + ic("movq %rdi, %rax")
                + r" 表示 <code>%rax = %rdi</code>；最致命的是减法 "
                + ic("subq S, D")
                + r"，它计算的是 <strong><code>D = D - S</code>（右减左！）</strong>，千万别按日常阅读习惯算成左减右！",
                r"而初学者最容易上当的指令叫 "
                + ic("leaq")
                + r"（Load Effective Address）。它虽然长得像内存读取指令（带括号），但它其实是个<strong>挂羊头卖狗肉的算术计算器</strong>——只把括号里的地址表达式算出来塞给目的寄存器，<strong>根本不去访问内存</strong>！",
            ],
        ),
        principle(
            "底层机理：16 个通用寄存器分工、操作数后缀与寻址公式",
            [
                r"<strong>函数传参 6 大金刚与返回值寄存器（期末读汇编第一秒就要画在草稿纸上！）</strong>：调用 C 函数时，前 6 个整型/指针参数严格依次放入 "
                + ic("%rdi")
                + r"（第1参）、"
                + ic("%rsi")
                + r"（第2参）、"
                + ic("%rdx")
                + r"（第3参）、"
                + ic("%rcx")
                + r"（第4参）、"
                + ic("%r8")
                + r"（第5参）、"
                + ic("%r9")
                + r"（第6参）；<strong>函数返回值永远放在 "
                + ic("%rax")
                + r"</strong>；<strong>栈顶指针永远是 "
                + ic("%rsp")
                + r"</strong>。",
                r"<strong>指令后缀决定操作数据宽度</strong>："
                + ic("b")
                + r"（byte，1 字节）、"
                + ic("w")
                + r"（word，2 字节）、"
                + ic("l")
                + r"（long/double word，4 字节）、"
                + ic("q")
                + r"（quad word，8 字节）。因此 "
                + ic("movq")
                + r" 单次传送 8 字节数据量最大。",
                r"<strong>32 位操作自动清零高 32 位铁律</strong>：向 32 位寄存器（如 "
                + ic("%eax")
                + r"）写结果时，CPU 会自动把 64 位寄存器 "
                + ic("%rax")
                + r" 的<strong>高 32 位全部清零</strong>（因此 GCC 常用 5 字节短指令 "
                + ic("movl $0, %eax")
                + r" 替代 "
                + ic("movq $0, %rax")
                + r" 来把整个 64 位返回值清零）；而写 8 位或 16 位寄存器（"
                + ic("%al / %ax")
                + r"）则保持高位不变。",
                r"<strong>数据扩展传送</strong>："
                + ic("movzXY")
                + r" 做零扩展（高位补 0，用于无符号数）；"
                + ic("movsXY")
                + r" 做符号扩展（高位复制符号位，用于有符号数）。例如 "
                + ic("movslq %eax, %rax")
                + r" 把 32 位 "
                + ic("int")
                + r" 符号扩展为 64 位 "
                + ic("long")
                + r"。",
            ],
        ),
        table(
            ["64 位寄存器", "32 位低半部", "核心约定角色", "调用者/被调用者保存"],
            [
                [ic("%rax"), ic("%eax"), "<strong>函数返回值</strong>", "调用者保存 (Caller-saved)"],
                [ic("%rdi"), ic("%edi"), "<strong>第 1 参数</strong>", "调用者保存"],
                [ic("%rsi"), ic("%esi"), "<strong>第 2 参数</strong>", "调用者保存"],
                [ic("%rdx"), ic("%edx"), "<strong>第 3 参数</strong>（兼 128 位乘除高位）", "调用者保存"],
                [ic("%rcx"), ic("%ecx"), "<strong>第 4 参数</strong>", "调用者保存"],
                [ic("%r8 / %r9"), ic("%r8d / %r9d"), "<strong>第 5 / 第 6 参数</strong>", "调用者保存"],
                [ic("%rsp"), ic("%esp"), "<strong>栈顶指针（永远指向栈顶元素）</strong>", "特殊固定"],
                [ic("%rbx, %rbp, %r12-%r15"), ic("%ebx, %ebp..."), "通用持久寄存器（跨函数调用不丢）", "<strong>被调用者保存 (Callee-saved)</strong>"],
            ],
        ),
        diagram(
            "x86-64 寄存器 64/32/16/8 位嵌套结构 & leaq vs movq 数据通路图",
            r"""
64位寄存器嵌套切片 (以 %rax 为例):
  63                           31             15       7       0
 +-----------------------------+--------------+--------+--------+
 |           高 32 位           |              |  %ah   |  %al   |  <-- 写 %al/%ax 高位不变
 +-----------------------------+--------------+--------+--------+
                               |<--------- %eax (32位) -------->|  <-- 写 %eax 高32位自动清零!
 |<======================= %rax (64位) =======================>|

movq vs leaq 本质区别 (设 %rax = 0x100, 内存 M[0x106] = 0x33):
  movq 6(%rax), %rdx :  算 EA=0x106 ──> 访问内存 M[0x106] ──> 写入 %rdx = 0x33
  leaq 6(%rax), %rdx :  算 EA=0x106 ────(绝不访存!)────────> 写入 %rdx = 0x106
""",
            r"AT&amp;T 语法永远从左向右流动；特别牢记 <code>subq S, D</code> 计算的是 <code>D = D - S</code>（右减左）！",
        ),
        formula(
            "x86-64 最通用内存寻址公式（比例变址寻址）",
            [
                r"对于 AT&T 内存操作数 "
                + ic("Imm(rb, ri, s)")
                + r"，其有效地址（Effective Address）严格等于：",
                r"$$\text{EA} = \text{Imm} + R[r_b] + R[r_i] \times s \qquad (s \in \{1,\ 2,\ 4,\ 8\})$$",
                r"• 在普通指令（如 "
                + ic("movq Imm(rb,ri,s), %rax")
                + r"）中，CPU 先算 $\text{EA}$，再去内存读 $M[\text{EA}]$ 写入 "
                + ic("%rax")
                + r"（<strong>会访存</strong>）；<br>• 在 <strong>"
                + ic("leaq Imm(rb,ri,s), %rax")
                + r"</strong> 中，CPU 算出 $\text{EA}$ 后<strong>直接把 $\text{EA}$ 本身写入 "
                + ic("%rax")
                + r"</strong>（<strong>绝不访存，且不修改任何条件码</strong>）！",
            ],
        ),
        derivation(
            "一步步拆解：GCC 如何用一条 leaq 替代乘法和多次加法？",
            [
                r"为什么 GCC 看到 C 代码 <code>long t = 5 * x + 3;</code> 不生成 "
                + ic("imulq")
                + r" 乘法指令，反而生成 "
                + ic("leaq 3(%rdi, %rdi, 4), %rax")
                + r"？因为 "
                + ic("leaq")
                + r" 只需要 <strong>1 个时钟周期</strong>，还能一口气完成“基址 + 变址 × 比例 + 偏移”三步运算！",
                r"按公式逐项套入（设 "
                + ic("x")
                + r" 在 "
                + ic("%rdi")
                + r"，"
                + ic("y")
                + r" 在 "
                + ic("%rsi")
                + r"）：<br>"
                + r"① "
                + ic("leaq (%rdx, %rdx, 2), %rdi")
                + r" $\Rightarrow \text{EA} = c + 2c = \mathbf{3c}$（2023 A 卷 switch 填空原题！）；<br>"
                + r"② "
                + ic("leaq 5(, %rdi, 4), %rax")
                + r" $\Rightarrow$ 注意括号里逗号前基址留空代表 $0$，所以 $\text{EA} = 5 + 0 + 4x = \mathbf{4x + 5}$（2021 A 卷填空原题！）；<br>"
                + r"③ "
                + ic("leaq 3(%rdi, %rsi, 2), %rdi")
                + r" $\Rightarrow \text{EA} = 3 + a + 2b = \mathbf{a + 2b + 3}$（2024 A 卷 switch 填空原题！）。",
            ],
        ),
        example(
            "真题演算：leaq 与 movq 的天壤之别（2022 A 卷经典原题 + 扩展追踪）",
            r"已知内存地址 "
            + ic("0x100")
            + r" 存放 8 字节值 "
            + ic("0x56")
            + r"，地址 "
            + ic("0x106")
            + r" 存放 "
            + ic("0x33")
            + r"，地址 "
            + ic("0x10C")
            + r" 存放 "
            + ic("0xFF")
            + r"；初始寄存器 "
            + ic("%rax = 0x100")
            + r"，"
            + ic("%rcx = 0x3")
            + r"，"
            + ic("%rdx = 0x3")
            + r"。<br>分别执行以下三条独立指令（均从初始状态开始），写出执行后目的寄存器的值：<br>(1) "
            + ic("leaq 6(%rax), %rdx")
            + r"　(2) "
            + ic("movq 6(%rax), %rdx")
            + r"　(3) "
            + ic("movq (%rax, %rcx, 4), %rdx"),
            r"看到括号先算有效地址 $\text{EA}$；然后死盯指令名：如果是 "
            + ic("leaq")
            + r"，到此为止直接交卷（绝不查内存表！）；如果是 "
            + ic("movq")
            + r"，拿 $\text{EA}$ 去内存表里取值！",
            [
                r"<strong>(1) "
                + ic("leaq 6(%rax), %rdx")
                + r"</strong>：有效地址 $\text{EA} = 6 + R[\text{\%rax}] = 6 + \text{0x100} = \text{0x106}$。因为是 "
                + ic("leaq")
                + r"，<strong>不解引用访存</strong>，直接把 "
                + ic("0x106")
                + r" 写入 "
                + ic("%rdx")
                + r"！且源寄存器 "
                + ic("%rax")
                + r" 保持 "
                + ic("0x100")
                + r" 不变。",
                r"<strong>(2) "
                + ic("movq 6(%rax), %rdx")
                + r"</strong>：有效地址同样是 $\text{EA} = \text{0x106}$，但 "
                + ic("movq")
                + r" 会解引用读内存 $M[\text{0x106}] = \mathbf{0x33}$，写入 "
                + ic("%rdx")
                + r"。",
                r"<strong>(3) "
                + ic("movq (%rax, %rcx, 4), %rdx")
                + r"</strong>：有效地址 $\text{EA} = \text{0x100} + 3 \times 4 = \text{0x100} + 12 = \text{0x10C}$（十进制 12 即十六进制 "
                + ic("0xC")
                + r"），读内存 $M[\text{0x10C}] = \mathbf{0xFF}$ 写入 "
                + ic("%rdx")
                + r"。",
            ],
            r"再检验一条极易写反的算术指令：若初始 "
            + ic("%rdi = 10, %rsi = 3")
            + r"，执行 "
            + ic("subq %rsi, %rdi")
            + r" 后，结果存放在右边的 "
            + ic("%rdi")
            + r" 中，且值为 <code>%rdi - %rsi = 10 - 3 = 7</code>（不是 <code>3 - 10</code>！）。",
            tag="2022 A 卷真题",
        ),
        warn(
            "x86-64 汇编基础 4 大考场红线",
            [
                r"<strong>红线 1：内存到内存不能直接 "
                + ic("mov")
                + r"</strong>！一条 "
                + ic("movq")
                + r" 的两个操作数不能同时是内存地址（如 "
                + ic("movq (%rax), (%rdx)")
                + r" 非法），必须借道寄存器中转。",
                r"<strong>红线 2：比例因子 $s$ 只能是 1、2、4、8</strong>。想算 $3x$ 不能写 "
                + ic("(,%rdi,3)")
                + r"，必须拆成 $x + 2x$ 写为 "
                + ic("(%rdi, %rdi, 2)")
                + r"。",
                r"<strong>红线 3：AT&T 语法减法顺序</strong>。"
                + ic("subq S, D")
                + r" 算的是 <strong><code>D - S</code></strong> 存入 <code>D</code>；位移指令 "
                + ic("salq k, D")
                + r" 把 <code>D</code> 左移 <code>k</code> 位。",
                r"<strong>红线 4：指针数组大小</strong>。在 x86-64 机器中，无论指向什么类型（"
                + ic("char*")
                + r" 还是 "
                + ic("double*")
                + r"），每个指针一律占 <strong>8 字节</strong>！故 "
                + ic("char *B[4]")
                + r" 单元素 8B、总大小 32B（2023 A 卷原题）。",
            ],
        ),
        tip(
            "九曲阑干汇编开篇口诀",
            r"<strong>参数六侠记心间：迪(rdi)西(rsi)得(rdx)死(rcx)八(r8)九(r9)连；返回值住 rax，栈顶永远 rsp；AT&amp;T 从左流向右，唯有减法右减左；leaq 只算地址不访存！</strong>",
        ),
    ),
    section(
        "csapp-ch1-s2",
        "3.2 条件码、栈帧布局、缓冲区溢出与结构体内存对齐",
        "必考计算",
        intuition(
            "零基础直觉：为什么 x86 的栈要“倒着长”，以及黑客怎么靠 26 个字符劫持电脑？",
            [
                r"想像往一个倒挂在天花板上的弹簧桶里塞盘子：<strong>x86 的运行时栈是从高地址向低地址增长的</strong>！所以压栈（"
                + ic("pushq")
                + r"）不是把栈顶指针加 8，而是先把 "
                + ic("%rsp")
                + r" <strong>减 8</strong>，再把数据放进新的 "
                + ic("(%rsp)")
                + r"。",
                r"这就埋下了一个载入计算机史册的安全隐患：栈帧是向下（低地址）生长的，但 C 语言数组（如 "
                + ic("char buf[8]")
                + r"）写入数据时却是<strong>向上（从低地址向高地址）</strong>逐字节填充的！如果程序员用了不检查长度的 "
                + ic("gets(buf)")
                + r"，输入的字符串超过数组边界后，就会像洪水一样一路往高地址漫灌，先把紧挨着的<strong>被调用者保存寄存器（如 "
                + ic("%rbx")
                + r"）</strong>冲毁，再往上就把<strong>函数返回地址（Return Address）</strong>改成黑客指定的恶意代码入口！等函数执行 "
                + ic("ret")
                + r" 弹出返回地址时，CPU 就乖乖跳进黑客陷阱了。",
                r"而<strong>结构体内存对齐</strong>的直觉同样简单：现代 CPU 每次按 8 字节总线块去抓内存。如果一个 8 字节 "
                + ic("double")
                + r" 横跨两个 8 字节边界，CPU 就要做两次访存再拼装，性能腰斩。所以编译器宁愿在结构体中间插几个空白填充字节（Padding），也要保证每个成员的起始地址是自身大小的整数倍。",
            ],
        ),
        principle(
            "底层机理：四大条件码、栈帧与过程调用机制、结构体对齐双法则",
            [
                r"<strong>四大核心条件码（1 bit 硬件标志寄存器）</strong>：算术/逻辑指令（如 "
                + ic("addq, subq, andq")
                + r"）会自动刷新它们，而 <strong>"
                + ic("leaq")
                + r" 与 "
                + ic("movq")
                + r" 绝不改条件码</strong>：<br>• <strong>CF（Carry Flag）</strong>：无符号数溢出（最高位产生进位或借位）；<br>• <strong>ZF（Zero Flag）</strong>：最近操作结果为 0 时置 1；<br>• <strong>SF（Sign Flag）</strong>：最近操作结果为负（最高位为 1）时置 1；<br>• <strong>OF（Overflow Flag）</strong>：有符号补码溢出（正+正变负 或 负+负变正）时置 1。",
                r"<strong>只改条件码、不写结果的“侦察兵”指令</strong>：<br>• <strong>"
                + ic("cmpq S1, S2")
                + r"</strong>：在后台算 <strong><code>S2 - S1</code></strong>（注意又是右减左！）并刷新标志位，不改任何寄存器；<br>• <strong>"
                + ic("testq S1, S2")
                + r"</strong>：在后台算 <strong><code>S1 & S2</code></strong> 并刷新 ZF/SF（常写 "
                + ic("testq %rdi, %rdi")
                + r" 来测试 "
                + ic("%rdi")
                + r" 是正、负还是 0）。",
                r"<strong>过程调用的 "
                + ic("callq")
                + r" 与 "
                + ic("ret")
                + r" 对称舞步</strong>：<br>• "
                + ic("callq Label")
                + r" = 两步合体：① 把<strong>下一条指令地址（返回地址）</strong>压入栈（<code>%rsp -= 8; M[%rsp] = next_RIP</code>）；② 把 <code>%rip</code> 设为目标函数入口地址。<br>• "
                + ic("ret")
                + r" = 反向拆包：从栈顶弹出返回地址装入 <code>%rip</code>（<code>%rip = M[%rsp]; %rsp += 8</code>）。",
                r"<strong>结构体内存对齐双铁律（x86-64 Linux）</strong>：<br>• <strong>法则 1（成员内部对齐）</strong>：每个基本成员的起始偏移量（offset）必须是其自身对齐要求 $K$ 的整数倍（"
                + ic("char")
                + r"=1、"
                + ic("short")
                + r"=2、"
                + ic("int/float")
                + r"=4、"
                + ic("long/double/指针")
                + r"=8）；<br>• <strong>法则 2（整体尾对齐）</strong>：整个结构体的总大小（"
                + ic("sizeof(struct)")
                + r"）必须是其<strong>所有基本成员中最大对齐值 $K_{\max}$</strong> 的整数倍（确保结构体数组里第 2 个元素也对齐！）。",
            ],
        ),
        diagram(
            "x86-64 栈帧高低地址布局与 gets() 缓冲区溢出冲毁路径（2023/2021 真题同款）",
            r"""
            高地址 (High Address)
       +-----------------------------+
       |   调用者 (Caller) 栈帧       |
       +-----------------------------+
       |   返回地址 (Return Addr, 8B) |  <-- callq 自动压入；溢出超24B就改写这里！
       +-----------------------------+  (+24)
       |   保存的 %rbx (8B)           |  <-- pushq %rbx 压入；第17~24字节覆写这里！
       +-----------------------------+  (+16)
       |   buf[8..15]  (高 8 字节)    |
       |   buf[0..7]   (低 8 字节)    |  <-- subq $0x10, %rsp 分配 16B
 %rsp->+-----------------------------+  (+0)  gets(buf) 从这里开始往高地址写 ↑↑↑
            低地址 (Low Address)
""",
            r"栈向低地址生长（<code>pushq</code> 使 <code>%rsp</code> 减小），而数组 <code>buf[0], buf[1], ...</code> 向<strong>高地址</strong>增长，因此数组越界一定会向上击穿保存的寄存器和返回地址！",
        ),
        formula(
            "有符号 vs 无符号条件跳转与对齐偏移计算公式",
            [
                r"执行 "
                + ic("cmpq S1, S2")
                + r"（计算 $S_2 - S_1$）后的跳转逻辑：",
                r"$$\text{相等/不等：}\ je\ (ZF=1),\quad jne\ (ZF=0)$$",
                r"$$\text{有符号比较：}\ jl\ (S_2 \lt S_1),\ jle\ (S_2 \le S_1),\ jg\ (S_2 \gt S_1),\ jge\ (S_2 \ge S_1)$$",
                r"$$\text{无符号比较：}\ jb\ (S_2 \lt S_1),\ jbe\ (S_2 \le S_1),\ ja\ (S_2 \gt S_1),\ jae\ (S_2 \ge S_1)$$",
                r"结构体对齐最小向上取整偏移：若当前累计偏移为 $p$，下一成员对齐要求为 $K$，则该成员起始偏移为 $\lceil p / K \rceil \times K$。",
            ],
        ),
        derivation(
            "一步步推演：为什么 C 语言字符串溢出计数一定要多算 1 个字节？",
            [
                r"考察 2023 A 卷与 2021 A 卷高频原题：函数 "
                + ic("get_line")
                + r" 的汇编开头为 "
                + ic("push %rbx; sub $0x10, %rsp; mov %rsp, %rdi; callq gets")
                + r"。",
                r"<strong>步骤 1（画栈帧算距离）</strong>："
                + ic("sub $0x10, %rsp")
                + r" 说明 "
                + ic("buf")
                + r" 占 $0\text{x}10 = 16$ 字节（偏移 $+0 \sim +15$）；正上方是 "
                + ic("push %rbx")
                + r" 存的 8 字节旧 "
                + ic("%rbx")
                + r"（偏移 $+16 \sim +23$）；再上方是 "
                + ic("callq")
                + r" 压入的 8 字节返回地址（偏移 $+24 \sim +31$）。",
                r"<strong>步骤 2（绝不能漏掉结尾 '\0'！）</strong>：C 语言 "
                + ic("gets()")
                + r" 读完 $N$ 个输入字符后，必定在末尾再写入 <strong>1 个字节的空终止符 <code>'\0'</code>（<code>0x00</code>）</strong>，总写入字节数 $= N + 1$！",
                r"<strong>步骤 3（分情况精准定性）</strong>：<br>• 若输入 <strong>23 个字符</strong>（2023 A 卷）：总写入 $23 + 1 = 24$ 字节，刚好填满偏移 $+0 \sim +23$，结果是<strong>覆写了保存的 <code>%rbx</code>，尚未触及返回地址</strong>，所以函数仍能正常返回，但调用者的 <code>%rbx</code> 被破坏！<br>• 若输入 <strong>25 个字符</strong>（2021 A 卷）：总写入 $25 + 1 = 26$ 字节，第 $25 \sim 26$ 字节已经击穿偏移 $+24 \sim +25$，<strong>破坏了返回地址</strong>，执行 <code>ret</code> 时跳到非法地址引发段错误（<code>SIGSEGV</code>）！",
            ],
        ),
        example(
            "经典演算：结构体成员重排如何把内存省掉近一半？",
            r"在 64 位 Linux（x86-64）上定义两个仅字段顺序不同的结构体，请逐字段写出偏移量、填充字节与总大小："
            + code_block(
                r"""struct S1 {
    char  c1;   // 1B
    double d;   // 8B
    char  c2;   // 1B
    int   i;    // 4B
};

struct S2 {
    double d;   // 8B
    int   i;    // 4B
    char  c1;   // 1B
    char  c2;   // 1B
};""",
                "结构体对齐对比代码",
            ),
            r"严格按双铁律逐个往下排：每个成员先对齐到自身字节数的倍数，排完所有成员后再把总大小向上补齐到最大成员对齐值 $K_{\max} = 8$ 的倍数！",
            [
                r"<strong>计算 "
                + ic("struct S1")
                + r"（最大对齐 $K_{\max} = 8$）</strong>：<br>• "
                + ic("c1")
                + r"（1B）：偏移 <strong>0</strong>（占 0）；<br>• "
                + ic("d")
                + r"（8B）：需 8 的倍数，补 7B 填充（1~7），偏移 <strong>8</strong>（占 8~15）；<br>• "
                + ic("c2")
                + r"（1B）：偏移 <strong>16</strong>（占 16）；<br>• "
                + ic("i")
                + r"（4B）：需 4 的倍数，补 3B 填充（17~19），偏移 <strong>20</strong>（占 20~23）；<br>• 当前总长 24，已是 $K_{\max}=8$ 的倍数，无需尾填充 → <strong><code>sizeof(struct S1) = 24</code> 字节</strong>！",
                r"<strong>计算 "
                + ic("struct S2")
                + r"（按成员从大到小降序排列，$K_{\max} = 8$）</strong>：<br>• "
                + ic("d")
                + r"（8B）：偏移 <strong>0</strong>（占 0~7）；<br>• "
                + ic("i")
                + r"（4B）：偏移 <strong>8</strong>（占 8~11）；<br>• "
                + ic("c1")
                + r"（1B）：偏移 <strong>12</strong>（占 12）；<br>• "
                + ic("c2")
                + r"（1B）：偏移 <strong>13</strong>（占 13）；<br>• 当前总长 14，必须向上补齐到 $K_{\max}=8$ 的倍数（补 2B 尾填充 14~15） → <strong><code>sizeof(struct S2) = 16</code> 字节</strong>！",
            ],
            r"工程启示：仅仅把结构体成员<strong>从大到小排列</strong>，就能把内存开销从 24B 压缩到 16B（节省 33%），且如果结构体嵌套了数组 "
            + ic("int a[5]")
            + r"，它的对齐要求是<strong>元素类型</strong>的对齐（4B），而不是整个数组长度（20B）！",
            tag="高频计算母题",
        ),
        warn(
            "栈帧、溢出与对齐 4 大易错点",
            [
                r"<strong>易错 1：把 "
                + ic("cmpq %rsi, %rdi; jle .L2")
                + r" 读反！</strong>"
                + ic("cmpq S1, S2")
                + r" 算的是 <code>S2 - S1</code>，所以这里算的是 <code>%rdi - %rsi</code>（即 <code>x - y</code>），紧跟 "
                + ic("jle")
                + r" 表示 <strong><code>x &lt;= y</code> 时跳转</strong>！",
                r"<strong>易错 2：缓冲区溢出防御三大机制（了解必会）</strong>：① <strong>栈随机化（ASLR）</strong>让每次运行栈地址不同；② <strong>栈破坏检测（Stack Canary 金丝雀哨兵值）</strong>在缓冲区和返回地址间插随机值，返回前校验；③ <strong>限制可执行代码区域（NX 位）</strong>使栈区只可读写不可执行。",
                r"<strong>易错 3：加大物理内存不能防止缓冲区溢出！</strong>缓冲区溢出是数组越界覆写相邻栈帧的软件逻辑缺陷，与内存条多大毫无关系（2022 A 卷原题）。",
                r"<strong>易错 4：有符号用 g/l，无符号用 a/b</strong>。记住英语单词：greater/less（有符号），above/below（无符号）。"
                + ic("ja")
                + r"（jump above）常被编译器用来一次性判断 "
                + ic("x < 0 || x > N")
                + r"（负数转无符号变成极大正数，一条无符号 <code>ja</code> 全拦截！）。",
            ],
        ),
        tip(
            "九曲阑干栈帧与比较口诀",
            r"<strong>栈往低处压，数组高处爬；gets 少算 '\0'，错位全白搭！cmp 右减左，有符 gl 无符 ab；对齐看最大，从大排到小最省家！</strong>",
        ),
    ),
    section(
        "csapp-ch1-s3",
        "3.3 控制流汇编逆向全攻略：if-else、cmov、循环模板与 switch 跳转表",
        "20分填空必杀",
        intuition(
            "零基础直觉：汇编里根本没有 if、while、switch，全靠“比较 + 跳走”硬拼！",
            [
                r"华农 CSAPP 期末卷面有整整 <strong>20 分（2 大题 × 10 空）的汇编与 C 代码互译填空</strong>，占总分五分之一！很多同学看到满屏 "
                + ic(".L2")
                + r"、"
                + ic(".L3")
                + r"、"
                + ic("jmp *.L4(,%rdi,8)")
                + r" 就发懵。其实 GCC 编译器是个死板的“八股文写手”，它把 C 语言结构翻成汇编只有<strong>固定 4 套模板</strong>！",
                r"核心直觉只有一句话：C 语言的 <code>if (条件) { A } else { B }</code> 在汇编里几乎总是<strong>“取反跳过 A，去执行 B”</strong>（因为顺序执行紧跟在后面的 A 最省一条跳转指令）；而 <code>switch</code> 语句像<strong>查字典目录</strong>——先把 <code>case</code> 编号平移成从 0 开始的下标，越界就跳 <code>default</code>，没越界就拿下标去跳转表里 <code>O(1)</code> 查出目标代码块地址直接飞过去！",
            ],
        ),
        principle(
            "底层机理：GCC 控制流翻译四大铁板模板与 PC 相对寻址",
            [
                r"<strong>模板 1：条件分支（if-else）反向跳逻辑</strong>。若 C 代码为 <code>if (x &gt; y) { A; } else { B; }</code>，汇编先 <code>cmpq %rsi, %rdi</code>（算 <code>x - y</code>），紧接着写<strong>相反条件跳转 <code>jle .L2</code></strong> 跳往 else 分支 <code>.L2</code>；不跳则顺着执行 if 分支 <code>A</code> 并直接 <code>ret</code>。",
                r"<strong>模板 2：条件传送（cmov）无分支优化</strong>。现代 CPU 遇到分支预测失败会损失 15~30 个周期，因此简单 <code>if-else</code> 会被 GCC 翻成<strong>两边都先算出来</strong>，最后用一条 "
                + ic("cmovl %rdx, %rax")
                + r"（当满足 <code>&lt;</code> 时把 <code>%rdx</code> 拷进 <code>%rax</code>）决定留哪个值——全程零跳转！",
                r"<strong>模板 3：while / for 循环的“跳到中间（Jump-to-Middle）”模板</strong>。这是华农 2021、2024 A 卷的绝对宠儿！汇编开局先把循环变量初始化，然后<strong>无条件 <code>jmp .L2</code> 直接飞到循环体末尾的条件测试处</strong>；在 <code>.L2</code> 测试条件成立再跳回上方循环体 <code>.L3</code>！好处是整个循环体每次迭代只需 <strong>1 次跳转</strong>，且首次进入就能拦住 0 次执行的情况。",
                r"<strong>模板 4：switch 跳转表三板斧</strong>：<br>① <strong>平移起点</strong>：<code>subq $MIN, %rdi</code>（把最小 case 值减去，使下标从 0 开始；若最小 case 为 0 则省略这句）；<br>② <strong>无符号单边越界检测</strong>：<code>cmpq $MAX_IDX, %rdi; ja .L_def</code>（负索引转成极大无符号数一并被 <code>ja</code> 踢给 <code>default</code>）；<br>③ <strong>查表间接跳转</strong>：<code>jmp *.L4(, %rdi, 8)</code>（表中每个代码地址占 8 字节，查第 <code>%rdi</code> 项标签跳过去；注意 <strong>没有 <code>break</code> 的 case 在汇编里就是顺序往下掉进下一个标签，不写 <code>jmp .L_done</code></strong>！）。",
                r"<strong>PC 相对跳转地址计算（2023 A 卷单选必考）</strong>：x86-64 跳转指令编码存的是相对于<strong>下一条指令起始地址（执行时 PC 已指向下一条！）</strong>的有符号偏移量。",
            ],
        ),
        formula(
            "PC 相对寻址与 switch 跳转表下标还原公式",
            [
                r"$$\text{跳转目标地址} = \text{下一条指令地址（不是当前指令！）} + \text{有符号偏移量}$$",
                r"$$\text{真实 case 值} = \text{跳转表下标 } k + \text{首行 } \text{subq 减去的偏置 } \text{MIN}$$",
            ],
        ),
        diagram(
            "while/for “跳到中间”汇编控制流 vs switch 跳转表索引映射图",
            r"""
[模板3: 跳到中间 Jump-to-Middle]         [模板4: switch 跳转表 .L4]
  movl $0, %eax   ; result = 0            subq $100, %rdi    ; idx = a - 100
  jmp  .L2        ; 首次先跳去判条件!      cmpq $7, %rdi      ; idx > 7 (无符号)?
.L3:              ; <--- 循环体入口        ja   .L2           ; 越界 -> default
  addq %rdi, %rax ; result += x           jmp  *.L4(,%rdi,8) ; 查表飞跃!
  subq $1, %rdi   ; x--
.L2:              ; <--- 条件测试入口      .L4[0] (a=100) --> .L7 (无jmp穿透到.L3!)
  testq %rdi,%rdi ; 判断 x 与 0           .L4[1] (a=101) --> .L6
  jg   .L3        ; x > 0 就回循环体!      .L4[2] (a=102) --> .L2 (default)
  rep; ret        ; 否则返回 %rax         .L4[3] (a=103) --> .L3
                                          .L4[4] (a=104) --> .L5
                                          .L4[7] (a=107) --> .L5 (共享代码块!)
""",
            r"做 switch 汇编填空题时，立刻在草稿纸上写出 <code>下标 k -> (k + MIN) -> 标签</code> 三列对照表，所有空 30 秒内全亮答案！",
        ),
        derivation(
            "一步步演示：PC 相对跳转地址计算（2023 A 卷单选真题）",
            [
                r"给出反汇编两行：<br><code>4005d3: 74 02       je  ******</code><br><code>4005d5: ff d0       callq *%rax</code>",
                r"<strong>步骤 1</strong>：看机器码 <code>74 02</code>，<code>74</code> 是 <code>je</code> 操作码，<code>02</code> 是 1 字节有符号相对偏移 $+2$。",
                r"<strong>步骤 2</strong>：找到<strong>下一条指令</strong>的起始地址（因为 CPU 取完 2 字节指令 <code>74 02</code> 后，<code>%rip</code> 已经自动加 2 指向了 <code>0x4005d5</code>！）。",
                r"<strong>步骤 3</strong>：目标地址 $= \text{0x4005d5} + \text{0x02} = \mathbf{0x4005d7}$！（常见错解是错用 <code>0x4005d3 + 2 = 0x4005d5</code>，务必避坑！）。",
            ],
        ),
        example(
            "真题演算 1：if-else + cmov 条件传送逆向填空（2023 A 卷 10 分真题）",
            r"补全以下 C 代码与 GCC 汇编中的 [1]~[5]（参数 <code>x</code> 在 <code>%rdi</code>，<code>y</code> 在 <code>%rsi</code>）："
            + code_block(
                r"""// (a) 条件控制
long test(long x, long y) {
    long val = x;
    if (x > 8)      val = x - y;
    else if (x > 2) val = x + y;
    return val;
}
/* 汇编 (a):
test:
    leaq (%rdi), %rax
    [1]
    jle  .L2
    subq %rsi, %rax
    ret
.L2:
    [2]
    jle  .L3
    [3]
.L3:
    rep; ret
*/

// (b) 条件传送 cmovl
long test2(long x, long y) {
    long val;
    if ( [4] ) val = x - y;
    else       [5] ;
    return val;
}
/* 汇编 (b):
test2:
    leaq (%rdi), %rax;  subq %rsi, %rax   # %rax = x - y
    leaq (%rsi), %rdx;  subq %rdi, %rdx   # %rdx = y - x
    cmpq %rsi, %rdi                       # 计算 x - y
    cmovl %rdx, %rax                      # 若 x < y，则 %rax = %rdx (y - x)
    ret
*/""",
                "2023 A 卷汇编代码填空 1",
            ),
            r"对 (a) 段按“条件取反跳下一块”对照每条 <code>jle</code> 推回 <code>cmpq</code>；对 (b) 段紧盯 <code>cmovl %rdx, %rax</code>：先看默认装在返回值 <code>%rax</code> 里的是谁，再看满足什么条件时被 <code>%rdx</code> 替换！",
            [
                r"<strong>解 [1]</strong>：C 代码先判 <code>if (x &gt; 8)</code>，汇编紧接着是 <code>jle .L2</code>（取反即 <code>x &lt;= 8</code> 跳走），所以比较指令是算 <code>%rdi - 8</code>，即 <strong>"
                + ic("cmpq $8, %rdi")
                + r"</strong>（记住立即数放左边，<code>%rdi</code> 放右边！）。",
                r"<strong>解 [2]</strong>：<code>.L2</code> 对应 <code>else if (x &gt; 2)</code>，紧接着 <code>jle .L3</code>（<code>x &lt;= 2</code> 跳走），故填 <strong>"
                + ic("cmpq $2, %rdi")
                + r"</strong>。",
                r"<strong>解 [3]</strong>：不跳 <code>.L3</code> 则进入 <code>val = x + y</code>，而此时 <code>%rax</code> 里已经是 <code>x</code>，故只需累加 <code>y</code>：<strong>"
                + ic("addq %rsi, %rax")
                + r"</strong>。",
                r"<strong>解 [4] 与 [5]</strong>：汇编先算出 <code>%rax = x - y</code>、<code>%rdx = y - x</code>。然后 <code>cmpq %rsi, %rdi</code>（算 <code>x - y</code>），紧接 <code>cmovl %rdx, %rax</code>：当 <code>x &lt; y</code> 时，返回值 <code>%rax</code> 被覆写为 <code>y - x</code>；否则（当 <strong><code>x &gt;= y</code></strong> 时）保留 <code>x - y</code>！因此 [4] 填 <strong>"
                + ic("x >= y")
                + r"</strong>，[5] 填 <strong>"
                + ic("val = y - x")
                + r"</strong>。",
            ],
            r"核验顺序坑：如果你把 [1] 误写成 <code>cmpq %rdi, $8</code>，不仅算反成 <code>8 - x</code>，而且 x86 规定立即数绝对不能作第二个操作数，会直接编译报错！",
            tag="2023 A 卷真题",
        ),
        example(
            "真题演算 2：switch 跳转表完整逆向（2024 A 卷 10 分压轴填空）",
            r"参数 <code>a</code> 在 <code>%rdi</code>，<code>b</code> 在 <code>%rsi</code>，<code>c</code> 在 <code>%rdx</code>，<code>dest</code> 在 <code>%rcx</code>，根据汇编与跳转表补全 [1]~[5]："
            + code_block(
                r"""void switcher(long a, long b, long c, long *dest) {
    long val;
    switch(a) {
        case [1]: c = b + 8;
        case 103: val = [2]; break;
        case 104:
        case [3]: val = (a + b*2) + 3; break;
        case 101: val = a; break;
        default:  val = c;
    }
    *dest = val;
}
/* 汇编与跳转表:
switcher:
    subq $100, %rdi
    cmpq $7, %rdi
    ja   .L2
    jmp  *.L4(, %rdi, 8)
.L7:  addq $8, %rsi; movq %rsi, %rdx
.L3:  subq $100, %rdx; [4]; jmp .L6
.L5:  [5]; jmp .L6
.L2:  movq %rdx, %rdi
.L6:  movq %rdi, (%rcx); ret
# 跳转表 .L4[0..7] 依次为: .L7, .L6, .L2, .L3, .L5, .L2, .L2, .L5
*/""",
                "2024 A 卷 switch 跳转表逆向",
            ),
            r"第一步看首行 <code>subq $100, %rdi</code> 锁定偏移基数 <code>MIN = 100</code>！第二步把 <code>.L4[0..7]</code> 全部加上 100 列出 <code>a = 100..107</code> 与标签的对应表，穿透、共享、<code>default</code> 一目了然！",
            [
                r"<strong>建表映射</strong>：<code>k=0(a=100)->.L7</code>，<code>k=1(a=101)->.L6</code>，<code>k=2(a=102)->.L2(default)</code>，<code>k=3(a=103)->.L3</code>，<code>k=4(a=104)->.L5</code>，<code>k=5,6->.L2</code>，<code>k=7(a=107)->.L5</code>。",
                r"<strong>解 [1]</strong>：<code>.L7</code> 执行 <code>b+8</code> 赋给 <code>c</code>（<code>%rdx</code>），且<strong>没有 <code>jmp</code> 直接穿透到 <code>.L3</code></strong>，对应 <code>case [1]: c = b + 8;</code>！查表 <code>.L7</code> 对应 <code>k=0</code>，加偏移 100 得 <strong>"
                + ic("100")
                + r"</strong>。",
                r"<strong>解 [2] 与 [4]</strong>：<code>.L3</code>（<code>a=103</code>）执行 <code>subq $100, %rdx</code>（即 <code>c - 100</code>），然后跳去 <code>.L6</code> 把 <code>%rdi</code> 存入 <code>*dest</code>！所以 [2] 填 <strong>"
                + ic("c - 100")
                + r"</strong>，[4] 必须把算好的 <code>%rdx</code> 搬到 <code>%rdi</code>，填 <strong>"
                + ic("movq %rdx, %rdi")
                + r"</strong>。",
                r"<strong>解 [3]</strong>：<code>case 104</code> 与 <code>case [3]</code> 共享代码块 <code>.L5</code>。查表指向 <code>.L5</code> 的下标是 <code>k=4</code> 和 <code>k=7</code>，故 [3] $= 7 + 100 =$ <strong>"
                + ic("107")
                + r"</strong>。",
                r"<strong>解 [5]</strong>：<code>.L5</code> 要把 <code>(a + b*2) + 3</code> 算出来放进 <code>%rdi</code>（注：本题按寄存器直接表达 <code>%rdi + 2*%rsi + 3</code>），用一条 <code>leaq</code> 秒杀：<strong>"
                + ic("leaq 3(%rdi, %rsi, 2), %rdi")
                + r"</strong>。",
            ],
            r"核验技巧：观察 <code>.L6</code>，只要把收尾出口 <code>movq %rdi, (%rcx)</code> 看清楚，就知道所有分支结束前最终结果都必须汇集到哪个寄存器（本题是 <code>%rdi</code>）！",
            tag="2024 A 卷真题",
        ),
        warn(
            "汇编逆向填空 3 大失分重灾区",
            [
                r"<strong>失分 1：漏看 <code>subq $100, %rdi</code> 偏移量</strong>，直接把跳转表下标 0、7 填进 <code>case</code>，白白扣光！",
                r"<strong>失分 2：分不清 <code>testq %rdi, %rdi; jg .L3</code> 的含义</strong>。<code>testq</code> 算 <code>x & x = x</code>，紧跟 <code>jg</code> 就是判 <strong><code>x &gt; 0</code></strong>；若紧跟 <code>jne</code> 就是判 <strong><code>x != 0</code></strong>。",
                r"<strong>失分 3：忘记写 AT&T 立即数前缀 <code>$</code> 和寄存器前缀 <code>%</code></strong>。写汇编空时，常数必须带 <code>$</code>（如 <code>cmpq $15, %rdi</code>），寄存器必须带 <code>%</code>，否则语义就变成从内存地址 15 读数！",
            ],
        ),
        tip(
            "汇编逆向 20 分满分心法",
            r"<strong>先标六参归属谁，再找出口返哪位；if 汇编常取反，循环先跳尾部追；switch 列表加基数，没写 jmp 是穿透，一表画清全拿分！</strong>",
        ),
    ),
]


# ==============================================================================
# 第 5 章（ch=2）：优化程序性能
# ==============================================================================

CSAPP_CH2 = [
    section(
        "csapp-ch2-s1",
        "5.1 CPE 性能度量、编译器优化的“两座大山”与三类代码级优化",
        "高频考点",
        intuition(
            "零基础直觉：编译器已经很聪明了，为什么还要程序员手动优化？",
            [
                r"很多同学以为写 C 代码时随便开个 <code>gcc -O3</code>，编译器就能把慢代码全自动变成光速代码。错！编译器遵守一条不可逾越的宪法——<strong>“绝对保守原则”</strong>：只要存在哪怕 0.0001% 的可能改变程序语义，编译器就<strong>宁可不优化，也绝不冒险</strong>！",
                r"挡在编译器面前的有<strong>两座大山（Optimization Blockers）</strong>：<br>① <strong>内存别名使用（Memory Aliasing）</strong>：两个指针可能指向同一块内存！编译器不敢把内存读写挪到寄存器里缓存，生怕改了一个指针，另一个指针读出过期数据；<br>② <strong>函数调用副作用（Side Effects）</strong>：一个函数可能悄悄修改全局变量或打印日志！编译器不敢把循环里重复调用的函数挪出循环外，哪怕它每次返回的结果一模一样。",
                r"因此，程序员只要帮编译器把这两座大山移开（代码移动、减少调用、用局部变量消除内存引用），不需要懂任何汇编，就能让程序快出 <strong>5 倍到 1000 倍</strong>！",
            ],
        ),
        principle(
            "底层机理：CPE 性能指标与 CSAPP 第 5 章经典三板斧（5.4 / 5.5 / 5.6）",
            [
                r"<strong>每元素周期数 CPE（Cycles Per Element）</strong>：处理长度为 $n$ 的数组总耗时可线性拟合为 $T(n) = \text{CPE} \cdot n + C$（斜率就是 CPE，截距 $C$ 是循环启动固定开销）。<strong>CPE 越小，程序跑得越快</strong>！用周期数而不是秒，可以消除不同 CPU 主频差异。",
                r"<strong>5.4 消除循环的低效率（代码移动 Code Motion）</strong>：最著名的反面教材就是 <code>for (i = 0; i &lt; strlen(s); i++)</code>！每次迭代都要重新扫描整个字符串算 <code>strlen(s)</code>，时间复杂度直接从 $O(n)$ 退化成灾难性的 <strong>$O(n^2)$</strong>！因为编译器担心循环体改了字符串内容（甚至 <code>s[i] = '\0'</code>），不敢擅自挪出 <code>strlen(s)</code>。手动在循环外先存 <code>size_t len = strlen(s);</code>，立刻降回 $O(n)$！",
                r"<strong>5.5 减少过程调用</strong>：循环内反复调用访问函数（如 <code>get_vec_element(v, i, &amp;val)</code>）不仅每次都要压栈/跳转/边界检查，还阻断了后续优化。把数据指针 <code>data_t *data = get_vec_start(v);</code> 提到循环外直接数组下标访问，大幅消减调用开销。",
                r"<strong>5.6 消除不必要的内存引用</strong>：循环内反复写 <code>*dest = *dest OP data[i];</code> 时，由于指针 <code>dest</code> 可能和 <code>data</code> 存在<strong>内存别名</strong>，编译器每次迭代都必须老老实实<strong>从内存读一次 <code>*dest</code>、算完再写回内存 <code>*dest</code></strong>！改成循环内用局部寄存器变量 <code>acc = acc OP data[i];</code> 累积，循环结束后再一次性 <code>*dest = acc;</code>，直接砍掉每次循环的两次内存访问！",
            ],
        ),
        diagram(
            "5.6 消除不必要内存引用前后对比：为何内存别名锁死了编译器？",
            r"""
优化前 (combine3): *dest = *dest * data[i]       优化后 (combine4): acc = acc * data[i]
  每轮循环都要反复跑内存总线!                      全程留在高速寄存器 %xmm0 里!
  +--------+   读 *dest    +--------+              +----------------+
  | 内存   | ------------> | 运算器  |              | 寄存器 acc     | <---+
  | *dest  | <------------ |  OP    |              +-------+--------+     | 仅 1 周期!
  +--------+   写 *dest    +--------+                      |              |
       ^--- 因 dest 可能指向 data[k]，                      v              |
            GCC 不敢把 *dest 放寄存器!                  [ 运算器 OP ] -----+
                                                   循环结束才写回 1 次: *dest = acc
""",
            r"仅靠引入一个局部变量 <code>acc</code> 告诉编译器“不存在内存别名”，CSAPP 经典实测中 CPE 就直接腰斩甚至降到原来的 1/4！",
        ),
        formula(
            "CPE 线性耗时模型与代码移动复杂度对比",
            [
                r"$$T(n) = \text{CPE} \cdot n + T_{\text{overhead}} \implies \text{CPE} = \frac{\Delta T}{\Delta n}$$",
                r"$$\text{未移出 } \texttt{strlen(s)}:\quad T(n) = \sum_{i=0}^{n-1} O(n) = O(n^2) \quad\xrightarrow{\text{代码移动}}\quad O(n)$$",
            ],
        ),
        derivation(
            "一步步反证：内存别名（Memory Aliasing）到底是怎么骗过编译器的？",
            [
                r"看两段看似等价的 C 函数：<br>函数 A：<code>void twiddle1(long *xp, long *yp) { *xp += *yp; *xp += *yp; }</code><br>函数 B：<code>void twiddle2(long *xp, long *yp) { *xp += 2 * (*yp); }</code>",
                r"<strong>常态情况（<code>xp != yp</code>）</strong>：设 <code>*xp = 1, *yp = 2</code>。函数 A 算两次加 2 得 <code>5</code>；函数 B 加 <code>2*2</code> 也得 <code>5</code>，且少 2 次内存访问！",
                r"<strong>别名雷区（<code>xp == yp</code>，指向同一个变量 <code>a = 3</code>！）</strong>：<br>• 函数 A：第一句 <code>a += a</code> 得 <code>6</code>，第二句 <code>a += a</code> 得 <strong><code>12</code></strong>（变成 4 倍！）；<br>• 函数 B：<code>a += 2 * a</code> 得 <strong><code>9</code></strong>（只有 3 倍！）。",
                r"<strong>结论</strong>：因为 C 语言允许任意两个同类型指针指向同一地址，GCC <strong>绝对不敢</strong>自动把函数 A 优化成函数 B！同理，面对循环体里的 <code>*dest</code>，编译器也不敢擅自消除内存读写。",
            ],
        ),
        table(
            ["优化阻碍 / 手段", "典型真题代码特征", "编译器能否自动做？", "对应章节与本质原因"],
            [
                ["<strong>5.4 代码移动</strong>（消除循环低效率）", ic("for (i=0; i<strlen(s); i++)") + " 移出 " + ic("len=strlen(s)"), "<strong>不能</strong>（怕函数副作用）", "将 $O(n^2)$ 降为 $O(n)$（2022 A 卷原题）"],
                ["<strong>5.5 减少过程调用</strong>", "循环内调用 " + ic("get_vec_element") + " 改为直接读数组", "<strong>通常不能</strong>（2024 A 卷原题）", "函数调用可能有全局状态副作用"],
                ["<strong>5.6 消除不必要内存引用</strong>", ic("*dest = *dest OP val") + " 改为局部 " + ic("acc") + " 累积", "<strong>不能</strong>（内存别名障碍）", "砍掉每轮读/写内存，转寄存器累积（2021 A 卷原题）"],
                ["<strong>常量折叠/死代码消除</strong>", ic("x = 3 + 5;") + " 或永不执行分支", "<strong>能自动完成</strong>", "无别名与副作用风险的纯局部变换"],
            ],
        ),
        example(
            "真题演算：逐行改造一段“龟速”字符串转小写函数（CSAPP 5.4 + 5.6 经典）",
            r"分析下面 <code>lower1</code> 函数的性能灾难，写出优化版本 <code>lower2</code> 并说明每一步优化的学名（2022/2021 真题综合）："
            + code_block(
                r"""// 龟速原版：处理 100,000 字符竟需数秒！
void lower1(char *s) {
    for (size_t i = 0; i < strlen(s); i++) {
        if (s[i] >= 'A' && s[i] <= 'Z')
            s[i] -= ('A' - 'a');
    }
}

// 极速优化版：毫秒级完成！
void lower2(char *s) {
    size_t len = strlen(s);            // 【优化1：代码移动】只算 1 次长度！
    for (size_t i = 0; i < len; i++) {
        if (s[i] >= 'A' && s[i] <= 'Z')
            s[i] -= ('A' - 'a');
    }
}""",
                "5.4 代码移动优化对比",
            ),
            r"遇到循环性能题，三步体检：① 检查循环条件里有没有<strong>隐藏的 $O(n)$ 函数调用</strong>；② 检查循环体里有没有<strong>可外提的过程调用</strong>；③ 检查循环体里有没有对<strong>输出指针 <code>*dest</code> 的重复读写</strong>！",
            [
                r"<strong>诊断 <code>lower1</code></strong>：<code>strlen(s)</code> 内部会从 <code>s[0]</code> 一直扫描到 <code>'\0'</code>，耗时 $O(n)$。当字符串长 $n = 10^5$ 时，循环条件执行 $10^5$ 次，总扫描字符数达到 $10^{10}$ 次，耗时暴涨！",
                r"<strong>为何 GCC 不帮忙</strong>：C 语言字符串允许在循环体中被修改（若某次把 <code>s[k]</code> 改成 <code>'\0'</code>，长度就变短了），编译器无法证明 <code>strlen(s)</code> 在每轮都不变，因此拒绝将其移出循环。",
                r"<strong>优化定性</strong>：将 <code>strlen(s)</code> 提前到循环外存入局部变量 <code>len</code>，属于<strong>消除循环的低效率（代码移动，Code Motion）</strong>，直接把 $O(n^2)$ 降为 $O(n)$。",
            ],
            r"延伸真题（2021 A 卷）：若把循环内 <code>*dest = *dest + data[i];</code> 改成循环内 <code>acc = acc + data[i];</code>、循环外 <code>*dest = acc;</code>，优化学名是<strong>消除不必要的内存引用</strong>（破除内存别名障碍）！",
            tag="2021/2022 真题母题",
        ),
        warn(
            "第 5 章选择题高频避坑",
            [
                r"<strong>避坑 1：增加函数调用绝不是性能优化！</strong>（2023 A 卷原题）函数调用会带来压栈、跳转、返回和阻断内联开销，优化方向永远是<strong>减少</strong>（或内联）热循环内的过程调用。",
                r"<strong>避坑 2：编译器不能自动消除过程调用！</strong>（2024 A 卷原题）即使函数看起来很简单，只要在外部模块定义或可能修改全局状态，编译器就不会擅自去掉它。",
                r"<strong>避坑 3：先选好算法，再做底层微调</strong>。把冒泡排序 $O(n^2)$ 换成归并排序 $O(n\log n)$ 永远比抠几个指令周期收益大得多。",
            ],
        ),
        tip(
            "第 5 章优化铁律口诀",
            r"<strong>编译器怕两山：内存别名、副作用；手写提速三板斧：移出不变减调用，局部累积少访存，CPE 越低跑越快！</strong>",
        ),
    ),
    section(
        "csapp-ch2-s2",
        "5.2 现代超标量处理器、循环展开、多路累加与分支预测惩罚",
        "进阶提分",
        intuition(
            "零基础直觉：厨房里有 4 口锅，为什么一次只炒一道菜反而慢？",
            [
                r"把现代超标量 CPU 想象成一个拥有 <strong>多口并行炒锅（多个流水线功能单元）</strong> 的大厨房：同一秒钟可以同时切菜（加载内存）、炒两道菜（两个乘法器）、再算一次账（整型加法器），这叫<strong>指令级并行（ILP）</strong>。",
                r"但如果你写的代码是 <code>acc = acc * a[i];</code>，下一轮乘法必须苦等上一轮 <code>acc</code> 算完才能开始——4 口锅里永远只有 1 口在干活，其余 3 口干瞪眼！这就碰到了<strong>延迟界限（Latency Bound）</strong>。",
                r"怎么把所有炒锅全开起来？<strong>把一锅大菜拆成两口锅同时炒（2×2 多路累加）</strong>：偶数下标全乘进 <code>acc0</code>，奇数下标全乘进 <code>acc1</code>，最后把 <code>acc0 * acc1</code> 一合！两条计算链互不依赖，速度瞬间翻倍，逼近硬件极限——<strong>吞吐量界限（Throughput Bound）</strong>！",
            ],
        ),
        principle(
            "底层机理：延迟界限 vs 吞吐量界限、循环展开与分支预测",
            [
                r"<strong>两个性能硬边界</strong>：<br>• <strong>延迟界限（Latency Bound）</strong>：当操作之间存在严格数据依赖链（关键路径）时，每元素最少周期数受限于单个运算的<strong>延迟 $L$</strong>（如浮点乘 $L=5$、浮点加 $L=3$），此时 $\text{CPE} \ge L$；<br>• <strong>吞吐量界限（Throughput Bound）</strong>：所有功能单元满负荷流水线运转时的理论极限，若某运算有 $C$ 个并行单元、发射时间（Issue Time）为 $I$，则极限 $\text{CPE} \ge I / C$（如 2 个乘法单元每周期各发射 1 次，极限 $\text{CPE} = 0.5$）。",
                r"<strong>循环展开（Loop Unrolling，$k \times 1$）</strong>：每次迭代处理 $k$ 个元素（步长 $+k$），能大幅减少循环索引递增和条件分支的次数，但<strong>单独的 $k \times 1$ 展开打破不了延迟界限</strong>（因为还是全往同一个 <code>acc</code> 上连环乘）。",
                r"<strong>多路累加（$k \times k$）与重新结合变换（$k \times 1a$）</strong>：<br>• <strong>$k \times k$ 多路累加</strong>：引入 $k$ 个独立累加器 <code>acc0, acc1, ..., acc_{k-1}</code>，把一条长依赖链切分成 $k$ 条并行短链；<br>• <strong>重新结合（Reassociation）</strong>：把 <code>(acc * d[i]) * d[i+1]</code> 改成 <code>acc * (d[i] * d[i+1])</code>，先把当前两项相乘（不依赖上轮 <code>acc</code>），再乘进 <code>acc</code>，同样能减半关键路径长度！（注意：浮点乘因不满足结合律需确认精度可接受）。",
                r"<strong>分支预测错误惩罚与条件传送</strong>：超标量 CPU 遇到 <code>if</code> 分支不等条件算完就提前<strong>投机执行（Speculative Execution）</strong>预测路径；若猜错，必须清空整条流水线重来，付出 <strong>15~30 个周期的惨痛惩罚</strong>！对于随机不可预测的数据（如随机数组求最大值），改用<strong>条件数据传送（三目运算符触发 <code>cmov</code>）</strong>可以彻底消除分支惩罚。",
            ],
        ),
        diagram(
            "1×1 串行依赖链 vs 2×2 多路并行累加（打破延迟界限的秘密）",
            r"""
[1x1 串行: 卡死在延迟界限 L]             [2x2 多路累加: 两条并行链，吞吐翻倍!]
  acc ──> (*) ──> (*) ──> (*) ──> ...     acc0 ──> (*) ──> (*) ──> ...
           ^       ^       ^                        ^       ^
         d[0]    d[1]    d[2]                     d[0]    d[2]
  每次乘法必须苦等上一次结果(L=5周期)        acc1 ──> (*) ──> (*) ──> ...
                                                    ^       ^
                                                  d[1]    d[3]
                                          循环结束后合并 1 次: acc = acc0 * acc1
""",
            r"当并行累加器路数 $k \ge L \times C$（延迟 × 单元数）时，整个流水线被完全填满，CPE 就能触及 CPU 的物理吞吐量天花板！",
        ),
        formula(
            "打破延迟界限所需的最小并行路数",
            [
                r"设运算延迟为 $L$ 周期，每周期最多可发射 $C$ 条该运算（发射时间 $I = 1/C$），则打满流水线所需并行累加器个数：",
                r"$$k_{\min} = \lceil L \times C \rceil = \left\lceil \frac{L}{I} \right\rceil$$",
                r"例如某 CPU 浮点加法延迟 $L = 3$、有 $C = 1$ 个流水线单元（$I=1$），则至少需要 $k = 3$ 路累加器才能把 CPE 从 $3.0$ 压到吞吐量极限 $1.0$。",
            ],
        ),
        derivation(
            "一步步推导：为何多路累加不能无限加路数（比如开 20 个累加器）？",
            [
                r"既然 2 路比 1 路快、4 路比 2 路快，那我干脆开 20 个累加器 <code>acc0..acc19</code> 是不是更快？",
                r"<strong>寄存器溢出（Register Spilling）陷阱！</strong>x86-64 一共只有 16 个整型寄存器和 16 个浮点 YMM/XMM 寄存器。如果你开的累加器数量超过了可用寄存器上限，编译器被迫把多余的累加器<strong>倒腾回栈内存里反复读写</strong>！",
                r"一旦发生寄存器溢出，每轮迭代又冒出额外的 Load/Store 内存访问，CPE 非但不会降，反而会断崖式暴涨！因此并行路数只需刚刚够填满 $L \times C$ 即可，绝不可贪多。",
            ],
        ),
        example(
            "经典实战：将普通连乘循环改写为 2×2 多路累加展开（附尾部收尾处理）",
            r"将下列数组连乘函数优化为 <strong>2×2 循环展开 + 双路累加</strong>，并保证数组长度为奇数时结果依然正确："
            + code_block(
                r"""// 原始版本：受限于浮点乘法延迟 L=5，CPE ≈ 5.0
void combine_orig(double *data, long len, double *dest) {
    double acc = 1.0;
    for (long i = 0; i < len; i++) {
        acc = acc * data[i];
    }
    *dest = acc;
}

// 2x2 多路累加优化版：两条独立数据流，CPE 降至 ≈ 2.5！
void combine_2x2(double *data, long len, double *dest) {
    long i;
    long limit = len - 1;
    double acc0 = 1.0, acc1 = 1.0;
    for (i = 0; i < limit; i += 2) {
        acc0 = acc0 * data[i];
        acc1 = acc1 * data[i + 1];
    }
    // 处理奇数长度剩余的最后 1 个元素！
    for (; i < len; i++) {
        acc0 = acc0 * data[i];
    }
    *dest = acc0 * acc1;
}""",
                "2x2 循环展开与双路累加标准写法",
            ),
            r"循环展开三要素：① 循环上限必须改为 <code>limit = len - k + 1</code>（防越界访问 <code>data[i+1]</code>）；② 展开体中拆成互不依赖的 <code>acc0</code> 与 <code>acc1</code>；③ <strong>千万别漏掉收尾清理循环（Cleanup Loop）</strong>处理剩余不足 $k$ 个的元素！",
            [
                r"<strong>步骤 1（主循环并行发射）</strong>：每轮步长 <code>i += 2</code>，<code>acc0 * data[i]</code> 与 <code>acc1 * data[i+1]</code> 之间零数据依赖，超标量 CPU 的乱序执行引擎把它们同时送入浮点乘法流水线。",
                r"<strong>步骤 2（边界安全检查）</strong>：设 <code>len = 5</code>，则 <code>limit = 4</code>。主循环执行 <code>i = 0</code>（乘 0、1）和 <code>i = 2</code>（乘 2、3），退出时 <code>i = 4</code>。",
                r"<strong>步骤 3（收尾与合并）</strong>：第二个短循环处理剩余的 <code>i = 4</code>，最后把双路结果 <code>acc0 * acc1</code> 一次性写回 <code>*dest</code>。",
            ],
            r"如果题目考的是整数求和，且硬件乘法/加法吞吐率为每周期 2 次，还可以进一步扩展到 4×4，但注意<strong>浮点数重排可能因舍入误差与原结果差最后 1 个 bit</strong>，考试问“为何编译器不自动对浮点做多路累加”时，标准答案就是：<strong>浮点运算不满足结合律</strong>！",
            tag="性能工程母题",
        ),
        warn(
            "超标量与分支预测常见误区",
            [
                r"<strong>误区 1：循环展开本身就能突破延迟界限</strong>。错！单纯 <code>k×1</code> 展开只减少循环开销，不打破数据相关链；必须配合<strong>多路累加（<code>k×k</code>）或重新结合</strong>才能突破延迟界限！",
                r"<strong>误区 2：所有 if-else 都应该改写成条件传送 <code>cmov</code></strong>。错！<code>cmov</code> 会同时计算两个分支，如果某个分支可能<strong>解引用空指针（<code>p ? *p : 0</code>）</strong>或计算量极大，强行用 <code>cmov</code> 会直接引发段错误崩溃或拖慢速度！",
            ],
        ),
        tip(
            "超标量并行速记口诀",
            r"<strong>单链卡延迟，多路逼吞吐；展开省分支，溢出反倒输；随机分支用 cmov，浮点不结合莫乱挪！</strong>",
        ),
    ),
]
