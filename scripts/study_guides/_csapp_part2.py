# -*- coding: utf-8 -*-
"""
CSAPP Study Guide — Part 2: Chapters 6 & 7 (ch = 3, 4)
覆盖第 6 章存储器层次结构（磁盘时间、高速缓存 t+s+b、写策略、3C 不命中、冲突抖动）
与第 7 章链接（ELF、强弱符号解析、foo5/bar5 漏洞、PC相对与绝对重定位、静态/动态库）。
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
    return f"<code>{esc_code(text)}</code>"


# ==============================================================================
# 第 6 章（ch=3）：存储器层次结构与高速缓存
# ==============================================================================

CSAPP_CH3 = [
    section(
        "csapp-ch3-s1",
        "6.1 存储器金字塔、磁盘容量与访问时间计算、Cache 地址划分（t + s + b）",
        "必考大题",
        intuition(
            "零基础直觉：为什么电脑既有几 KB 的贵价缓存，又有几 TB 的便宜硬盘？",
            [
                r"造存储器有一个残酷的物理铁三角：<strong>越快的东西越贵、容量越小</strong>（SRAM 缓存纳秒级但天价，DRAM 主存便宜但慢百倍，机械硬盘容量巨大但慢几百万倍！）。那为什么我们感觉电脑既容量超大又飞快？答案是人类利用了程序的<strong>局部性原理（Locality）</strong>搭了一座<strong>存储器金字塔</strong>！",
                r"打个生活比方：CPU 寄存器是你<strong>手里正在翻的 1 页纸</strong>（0 周期）；L1/L2/L3 Cache 是<strong>摊在书桌上的几本常用书</strong>（4~40 周期）；主存 DRAM 是<strong>宿舍书架</strong>（200 周期）；机械硬盘则是<strong>几公里外的市图书馆</strong>（上千万周期）！只要你正在读的书 95% 都能直接从书桌上拿到，你的平均读书速度就无限接近于“书桌速度”，而总藏书量却等同于“市图书馆”！",
                r"而机械硬盘（HDD）就像一台古老的<strong>黑胶唱片机</strong>：磁头臂得先左右挪动对准目标圆环（<strong>寻道时间</strong>），再苦等盘片转到目标扇区底下（<strong>旋转延迟</strong>），最后才能扫过扇区读出数据（<strong>传输时间</strong>）。因此顺序连读 100 个扇区只需要挪 1 次臂、等 1 次转，而随机读 100 个扇区却要苦等 100 遍——慢出 100 倍！",
            ],
        ),
        principle(
            "底层机理：局部性双维、磁盘几何参数与高速缓存四元组 (S, E, B, m)",
            [
                r"<strong>存储器层次访问顺序</strong>：CPU 访存永远按 <strong>寄存器 → L1 Cache → L2 Cache → L3 Cache → 主存 DRAM → 本地磁盘</strong> 从快到慢逐层向下查找（2024/2023 A 卷单选必送分）。",
                r"<strong>局部性两大支柱</strong>：<br>• <strong>时间局部性（Temporal Locality）</strong>：刚刚访问过的数据/指令，不久之后很可能再次被访问（例如循环累加变量 <code>sum</code> 和循环体指令）；<br>• <strong>空间局部性（Spatial Locality）</strong>：刚刚访问过地址 $A$，它紧挨着的邻居 $A+1, A+2$ 很快也会被访问（例如步长为 1 的数组顺序遍历）。",
                r"<strong>高速缓存（Cache）硬件结构四元组 $(S, E, B, m)$</strong>：把整个缓存想象成一个<strong>按组编号的文件柜</strong>：<br>• $S = 2^s$ 个<strong>高速缓存组（Set）</strong>（文件柜的抽屉数）；<br>• 每组含 $E$ 个<strong>高速缓存行（Line）</strong>（每个抽屉里能塞几个文件夹：$E=1$ 叫<strong>直接映射</strong>，$1 \lt E \lt C/B$ 叫<strong>$E$ 路组相联</strong>，$S=1$ 叫<strong>全相联</strong>）；<br>• 每行存储 1 个有效位 $V$（1 bit）、$t$ 位标记（Tag）和 1 个大小为 $B = 2^b$ 字节的<strong>数据块（Block）</strong>；<br>• 缓存总数据容量 $C = S \times E \times B$（注意：有效位和标记位<strong>不计入</strong>标称数据容量！）。",
                r"<strong>硬件查 Cache 三步曲</strong>：给定一个 $m$ 位内存地址，硬件像切香肠一样从低到高切成 <strong>CO（低 $b$ 位块偏移）</strong>、<strong>CI（中间 $s$ 位组索引）</strong>、<strong>CT（高 $t = m - s - b$ 位标记）</strong>：① 用 <strong>CI</strong> 选中唯一的目标组；② 在该组全部 $E$ 行里并行比对“<strong>有效位 $V=1$ 且行标记 == CT</strong>”；③ 命中后用 <strong>CO</strong> 从该行数据块里精确挑出目标字节！",
            ],
        ),
        diagram(
            "m 位内存地址切分（CT | CI | CO）与高速缓存硬件检索图",
            r"""
m 位物理/内存地址:
+-------------------------+-------------------+-------------------+
|      标记 Tag (CT)       |   组索引 Set (CI)  |  块偏移 Offset(CO) |
|      t = m - s - b 位    |    s = log2(S)位   |    b = log2(B)位   |
+-------------------------+-------------------+-------------------+
            |                       |                     |
            |                       v                     |
            |           [ 1. 选定第 CI 个组 ]              |
            |           +---+--------+----------------+   |
            |           | V |  Tag   | B0 B1 ... B_k  |   |
            +---------> |==?|  ==?   |                |   |  (组内 E 行并行比对)
            |  2. 判V=1 |---+--------+----------------+   |
            |  且Tag相等 | V |  Tag   | B0 B1 ... B_k  |   |
            |           +---+--------+----------------+   |
            |                                 |           |
            +---------------------------------+-----------+---> 3. 按 CO 取出目标字节!
""",
            r"为什么用<strong>中间位做组索引 CI</strong>，而不用最高位做组索引？因为相邻的内存块具有不同的中间位，用中间位做 CI 能把连续数组均匀打散铺满所有 Cache 组，极大减少冲突不命中！",
        ),
        formula(
            "磁盘容量、磁盘访问时间与 Cache 地址位数核心公式（期末必考计算！）",
            [
                r"<strong>1. 磁盘总容量（按盘片厂商十进制 $1\text{ GB} = 10^9\text{ B}$）</strong>：",
                r"$$\text{容量} = \text{字节/扇区} \times \text{平均扇区/磁道} \times \text{磁道(柱面)/表面} \times \text{表面/盘片} \times \text{盘片数}$$",
                r"<strong>2. 磁盘访问时间三件套（单位统一换算为 ms！）</strong>：",
                r"$$T_{\text{avg rotation}} = \frac{1}{2} \times \frac{60}{\text{RPM}} \times 1000\text{ ms}, \qquad T_{\text{avg transfer(1扇区)}} = \frac{60}{\text{RPM}} \times \frac{1}{\text{平均扇区/磁道}} \times 1000\text{ ms}$$",
                r"$$T_{\text{单扇区}} = T_{\text{avg seek}} + T_{\text{avg rotation}} + T_{\text{transfer(1)}}$$",
                r"$$T_{\text{连续 } k \text{ 扇区}} = T_{\text{avg seek}} + T_{\text{avg rotation}} + k \cdot T_{\text{transfer(1)}}, \qquad T_{\text{随机 } k \text{ 扇区}} = k \cdot T_{\text{单扇区}}$$",
                r"<strong>3. Cache 地址三段位数</strong>：",
                r"$$b = \log_2 B\ (\text{CO}), \qquad s = \log_2 S = \log_2\left(\frac{C}{E \cdot B}\right)\ (\text{CI}), \qquad t = m - s - b\ (\text{CT})$$",
            ],
        ),
        derivation(
            "一步步推导：为何平均旋转延迟有系数 1/2，而传输时间没有 1/2？",
            [
                r"设磁盘转速为 $\text{RPM}$ 转/分钟，则转完整一圈（$360^\circ$）耗时 $T_{\text{max rotation}} = \frac{60}{\text{RPM}}\text{ 秒} = \frac{60000}{\text{RPM}}\text{ ms}$。",
                r"<strong>旋转延迟为什么乘 $1/2$？</strong>当磁头抵达目标磁道时，目标扇区可能在磁头正下方（等 0 圈），也可能刚溜过去（苦等 1 整圈）。均匀随机平均下来恰好等<strong>半圈</strong>，所以 $T_{\text{avg rotation}} = \frac{1}{2} T_{\text{max rotation}}$！",
                r"<strong>单扇区传输时间为什么不乘 $1/2$？</strong>因为磁头必须实打实地从扇区开头扫到扇区末尾（转过一整条扇区的弧长 $\frac{1}{\text{每道扇区数}}$ 圈），一微秒都不能少，所以 $T_{\text{transfer(1)}} = T_{\text{max rotation}} \div (\text{每道扇区数})$！",
                r"<strong>连续读 vs 随机读的惊天差距</strong>：连续 100 个扇区在同一磁道首尾相接，只需<strong>1 次寻道 + 1 次旋转延迟 + 100 次扇区传输</strong>；而完全随机的 100 个扇区分散在盘面天南海北，每读 1 个都要重新寻道、重新等旋转，所以直接等于 <strong>$100 \times T_{\text{单扇区}}$</strong>！",
            ],
        ),
        example(
            "真题演算 1：磁盘容量与顺序/随机访问时间完整计算（2024 A 卷 10 分原题）",
            r"已知某磁盘参数：旋转速率 <code>5000 RPM</code>、每磁道平均 <code>800</code> 扇区、盘片数 <code>4</code>、每盘片 <code>2</code> 个记录表面、每表面 <code>5000</code> 个柱面（磁道）、每扇区 <code>512 字节</code>、平均寻道时间 $T_{\text{avg seek}} = 10\text{ ms}$。<br>（1）计算该磁盘总容量（以 GB 为单位）；<br>（2）分别计算访问 1 个扇区、连续 100 个扇区、完全随机 100 个扇区的平均访问时间（ms）。",
            r"把所有数字先列成乘法连式算容量（注意柱面数 = 每表面磁道数，且磁盘厂商 1 GB = $10^9$ B）；再算单圈耗时 $60000 / \text{RPM}$，半圈就是旋转延迟，除以 800 就是单扇区传输时间！",
            [
                r"<strong>（1）计算磁盘容量</strong>：<br>$\text{容量} = 512\text{ B/扇区} \times 800\text{ 扇区/磁道} \times 5000\text{ 磁道/表面} \times 2\text{ 表面/盘片} \times 4\text{ 盘片}$<br>$= 512 \times 800 \times 40000 = 512 \times 32{,}000{,}000 = 16{,}384{,}000{,}000\text{ B} = \mathbf{16.384\text{ GB}}$。",
                r"<strong>（2）拆解三项基础时间</strong>：<br>• <strong>平均寻道时间</strong>：$T_{\text{avg seek}} = 10\text{ ms}$；<br>• <strong>转一圈总时间</strong>：$T_{\text{max rot}} = \frac{60}{5000} \times 1000 = 12\text{ ms}$；<br>• <strong>平均旋转延迟</strong>：$T_{\text{avg rot}} = \frac{1}{2} \times 12 = \mathbf{6\text{ ms}}$；<br>• <strong>单扇区传输时间</strong>：$T_{\text{transfer(1)}} = \frac{12}{800} = \mathbf{0.015\text{ ms}}$。",
                r"<strong>汇总三种访问模式</strong>：<br>• <strong>1 个扇区</strong>：$10 + 6 + 0.015 = \mathbf{16.015\text{ ms}}$；<br>• <strong>连续 100 个扇区</strong>：$10 + 6 + 100 \times 0.015 = 16 + 1.5 = \mathbf{17.5\text{ ms}}$；<br>• <strong>完全随机 100 个扇区</strong>：$100 \times 16.015 = \mathbf{1601.5\text{ ms}}$（比顺序读慢了整整 <strong>91.5 倍</strong>！）。",
            ],
            r"核验 2023 A 卷同类原题：<code>15000 RPM</code>、<code>1000</code> 扇区/道、$T_{\text{seek}} = 4\text{ ms}$ → 转一圈 $4\text{ ms}$，半圈 $2\text{ ms}$，单扇区传输 $0.004\text{ ms}$ → 单扇区 $6.004\text{ ms}$，连续 100 扇区 $6.4\text{ ms}$！一眼看透套路！",
            tag="2024 A 卷 10 分真题",
        ),
        warn(
            "第 6 章计算高频避坑清单",
            [
                r"<strong>避坑 1：忘乘 1000 换算毫秒！</strong>$\frac{60}{\text{RPM}}$ 算出来的单位是<strong>秒（s）</strong>，而寻道时间通常给的是<strong>毫秒（ms）</strong>，务必统一乘 1000 变成 ms 再相加！",
                r"<strong>避坑 2：算单扇区传输时间多乘了 1/2</strong>。再强调一遍：<strong>只有旋转延迟乘 $1/2$，传输时间绝不乘 $1/2$</strong>！",
                r"<strong>避坑 3：CPU 主频不影响 Cache 命中率！</strong>（2024 A 卷单选原题）命中率只由程序局部性、缓存容量 $C$、块大小 $B$、相联度 $E$ 与替换策略决定，与主频 GHz 无关。",
            ],
        ),
        tip(
            "磁盘与缓存地址速记口诀",
            r"<strong>寻道加半圈，传输一圈除扇数；连续读乘末项，随机读乘全项！缓存切三段：低位块偏移 b，中位组索引 s，高位全归标记 t！</strong>",
        ),
    ),
    section(
        "csapp-ch3-s2",
        "6.2 高速缓存写策略、3C 不命中模型与矩阵遍历局部性优化",
        "必考对比",
        intuition(
            "零基础直觉：书桌上改了笔记，要不要立刻跑回书架同步改原书？",
            [
                r"读数据很简单，但<strong>写数据（Store）</strong>就面临一致性难题：CPU 改了 Cache 里的一行数据，主存里还存着旧版本。怎么同步？有两种工程哲学：<br>① <strong>写直达（Write-Through）</strong>：强迫症模式——每次改完桌上的草稿，<strong>立刻同步</strong>抄回书架原书（实现简单，但总线流量巨大）；<br>② <strong>写回（Write-Back）</strong>：懒人高效模式——先只在桌上改，并在文件夹上贴一张<strong>脏位（Dirty Bit = 1）</strong>便签；直到以后抽屉满了不得不把这个文件夹扔回书架时，才一次性把修改写回主存！现代高性能 CPU 几乎清一色采用<strong>写回 + 写分配</strong>。",
                r"而同样是对二维数组求和，仅仅把两层 <code>for</code> 循环的 <code>i</code> 和 <code>j</code> 顺序颠倒一下，运行时间就能相差 <strong>10~30 倍</strong>！原因在于 C 语言二维数组在内存中是<strong>按行连续铺开（Row-Major）</strong>的，按行扫步长为 1（空间局部性拉满），按列扫每次跳过一整行，把刚刚辛辛苦苦搬进 Cache 的一整块数据全浪费了！",
            ],
        ),
        principle(
            "底层机理：写命中/写不命中策略组合、3C 不命中分类与局部性评估",
            [
                r"<strong>写命中（Write Hit）两种策略</strong>：<br>• <strong>写直达（Write-Through）</strong>：同时更新本层 Cache 和下一层主存；优点是逻辑简单、主存永远最新；缺点是每次写都占用总线带宽。<br>• <strong>写回（Write-Back）</strong>：只更新本层 Cache，置位修改标志（Dirty Bit），直到该行被驱逐替换时才写回下一层；极大减少总线写流量。",
                r"<strong>写不命中（Write Miss）两种策略</strong>：<br>• <strong>写分配（Write-Allocate）</strong>：先把目标数据块从下层<strong>加载进 Cache</strong>，然后再改 Cache 里的块（利用后续局部性，通常与<strong>写回</strong>配对）；<br>• <strong>非写分配（No-Write-Allocate）</strong>：直接绕过 Cache 写到下层主存，不加载进 Cache（通常与<strong>写直达</strong>配对）。",
                r"<strong>高速缓存不命中三大成因（3C 模型）</strong>：<br>① <strong>冷不命中（Compulsory / Cold Miss）</strong>：缓存初始为空，任何数据块第一次被访问必然不命中（不可避免，增大块大小可分摊）；<br>② <strong>冲突不命中（Conflict Miss）</strong>：缓存总容量其实够大，但多个热点数据块不幸映射到<strong>同一个组</strong>互相把对方踢出去（提高相联度 $E$ 或调整数组布局可根治）；<br>③ <strong>容量不命中（Capacity Miss）</strong>：程序当前活跃的工作集（Working Set）彻底超过了整个缓存的总容量 $C$（即使全相联也装不下，只能扩大缓存或做分块 Blocking）。",
                r"<strong>步长-$k$ 引用模式（Stride-$k$ Reference Pattern）</strong>：在 C 语言中，数组 <code>a[M][N]</code> 按<strong>行优先</strong>存放：<code>a[i][j]</code> 的下一个相邻地址是 <code>a[i][j+1]</code>（步长 1），而 <code>a[i+1][j]</code> 与之相距 $N$ 个元素（步长 $N$）。若每块可装 $B / \text{sizeof(elem)}$ 个元素，步长 1 的不命中率仅为 $\text{sizeof(elem)} / B$，而步长超过块大小时每次访问都可能不命中（100% Miss）！",
            ],
        ),
        table(
            ["比较维度", "主流高性能组合：写回 + 写分配", "简洁低复杂度组合：写直达 + 非写分配"],
            [
                ["<strong>写命中行为</strong>", "只改 Cache 并置 <strong>Dirty=1</strong>，驱逐时才写回下层", "同时写 Cache 与下层主存"],
                ["<strong>写不命中行为</strong>", "先将块从下层调入 Cache，再修改", "绕过 Cache 直接写入下层主存"],
                ["<strong>总线流量</strong>", "极低（多次写入同块只写回 1 次）", "很高（每次写都触发下层写）"],
                ["<strong>典型应用场景</strong>", "现代 CPU L1/L2/L3 Cache、操作系统页缓存", "嵌入式微控制器、部分写合并缓冲"],
            ],
        ),
        diagram(
            "C 语言二维数组 a[4][4] 内存布局：行优先（步长1）vs 列优先（步长4）",
            r"""
C 数组内存线性排布 (假设每个 Cache 块装 4 个 int，恰好一整行):
  块 0: [ a[0][0]  a[0][1]  a[0][2]  a[0][3] ]
  块 1: [ a[1][0]  a[1][1]  a[1][2]  a[1][3] ]
  块 2: [ a[2][0]  a[2][1]  a[2][2]  a[2][3] ]
  块 3: [ a[3][0]  a[3][1]  a[3][2]  a[3][3] ]

  行优先 (外i内j): a[0][0](Miss!) -> a[0][1](Hit) -> a[0][2](Hit) -> a[0][3](Hit)  不命中率 = 25%
  列优先 (外j内i): a[0][0](Miss!) -> a[1][0](Miss!) -> a[2][0](Miss!) -> a[3][0](Miss!)  极易 100% Miss!
""",
            r"工程铁律：编写矩阵运算（包括矩阵乘法 <code>kij/ikj</code> 优于 <code>ijk/jik</code> 优于 <code>jki/kji</code>）时，让<strong>最内层循环变量紧贴最右侧的数组下标</strong>！",
        ),
        formula(
            "步长-$k$ 遍历与平均内存访问时间 AMAT 评估公式",
            [
                r"设单个元素占 $d$ 字节，Cache 块大小为 $B$ 字节（一块装 $B/d$ 个元素），步长为 $k$ 个元素时的冷不命中率：",
                r"$$\text{Miss Rate} = \min\!\left(1,\ \frac{k \cdot d}{B}\right)$$",
                r"$$\text{AMAT} = T_{\text{hit}} + \text{Miss Rate} \times T_{\text{miss penalty}}$$",
                r"感受量级：若 $T_{\text{hit}} = 1$ 周期，$T_{\text{miss penalty}} = 100$ 周期，不命中率仅从 $1\%$ 恶化到 $10\%$，平均访存时间就会从 $2$ 周期暴增到 $11$ 周期（慢 5.5 倍）！",
            ],
        ),
        derivation(
            "一步步推导：为何矩阵乘法 C = A × B 中 kij 顺序比 ijk 更快？",
            [
                r"标准三重循环计算 $C[i][j] \mathrel{+}= A[i][k] \times B[k][j]$，共有 $3! = 6$ 种循环嵌套顺序，重点看最内层循环对三个矩阵的步长：",
                r"<strong>顺序 1（教科书最常用的 <code>ijk</code>）</strong>：最内层变 <code>k</code> → 读 <code>A[i][k]</code>（步长 1，好），读 <code>B[k][j]</code>（<strong>步长 $N$，灾难！</strong>），写 <code>C[i][j]</code>（步长 0，留在寄存器）。每次内层循环总计 <strong>1.25 次不命中</strong>。",
                r"<strong>顺序 2（高手最爱的 <code>kij</code> 或 <code>ikj</code>）</strong>：最内层变 <code>j</code> → 读 <code>A[i][k]</code>（步长 0，提到外层放寄存器 <code>r = A[i][k]</code>！），读 <code>B[k][j]</code>（<strong>步长 1，极佳！</strong>），读写 <code>C[i][j]</code>（<strong>步长 1，极佳！</strong>）。两个数组全是步长 1，单次内层循环不命中暴降至 <strong>0.5 次</strong>，性能遥遥领先！",
            ],
        ),
        example(
            "经典实战：判断三段数组求和代码的局部性优劣并估算不命中率",
            r"已知 32 位 <code>int</code> 占 4 字节，L1 Cache 块大小 $B = 32\text{ B}$（每块存 8 个 <code>int</code>），数组 <code>int a[1024][1024]</code> 起始于块对齐地址。对比下面两个求和函数的不命中率："
            + code_block(
                r"""// 函数 1：按行遍历（i 在外，j 在内）
int sum_rows(int a[1024][1024]) {
    int sum = 0;
    for (int i = 0; i < 1024; i++)
        for (int j = 0; j < 1024; j++)
            sum += a[i][j];
    return sum;
}

// 函数 2：按列遍历（j 在外，i 在内）
int sum_cols(int a[1024][1024]) {
    int sum = 0;
    for (int j = 0; j < 1024; j++)
        for (int i = 0; i < 1024; i++)
            sum += a[i][j];
    return sum;
}""",
                "行优先 vs 列优先局部性对比",
            ),
            r"直接看最内层变量 <code>j</code> 还是 <code>i</code> 出现在方括号最右侧！并计算相邻两次访存的字节跨越步长 $k \cdot d$ 与块大小 $B = 32\text{ B}$ 的比值。",
            [
                r"<strong>分析函数 1（<code>sum_rows</code>）</strong>：最内层变 <code>j</code>，连续访问 <code>a[i][0], a[i][1], ..., a[i][7]</code>，步长 $k=1$（4 字节）。每加载 1 个 32B 缓存块带来 8 个元素，第 1 个冷不命中，后 7 个全部命中！不命中率 $= \frac{1}{8} = \mathbf{12.5\%}$。",
                r"<strong>分析函数 2（<code>sum_cols</code>）</strong>：最内层变 <code>i</code>，连续访问 <code>a[0][j], a[1][j], a[2][j]...</code>，相邻两次访问跨度 $1024 \times 4 = 4096\text{ B} \gg 32\text{ B}$！每读一个元素都要把一整块 32B 搬进来却只用其中 4B；而且因为一行占 4KB（$2^{12}$ 字节），不同行的同一列甚至可能反复撞进同一个 Cache 组，不命中率高达 <strong>$\mathbf{100\%}$</strong>！",
            ],
            r"总结规律：写出好缓存代码的黄金两句话——① <strong>反复引用局部标量变量</strong>（好时间局部性，放寄存器）；② <strong>数组按步长 1 顺序扫描</strong>（好空间局部性，吃满整个 Cache 块）。",
            tag="局部性核心母题",
        ),
        warn(
            "3C 与写策略 3 大考场易错点",
            [
                r"<strong>易错 1：混淆“冲突不命中”与“容量不命中”</strong>。判断标准：假设把整个缓存改成<strong>同样总容量的全相联缓存（$S=1$）</strong>，如果这次不命中消失了，它就是<strong>冲突不命中</strong>；如果全相联依然装不下而发生不命中，才是<strong>容量不命中</strong>！",
                r"<strong>易错 2：认为增大块大小 $B$ 一定能无限提高命中率</strong>。错！在总容量 $C$ 固定时，块变大意味着缓存行数变少（可能加剧冲突不命中），且每次不命中搬运大块的惩罚时间更长。",
                r"<strong>易错 3：局部性评估不仅看数据，还看指令</strong>。紧凑的 <code>for</code> 循环体代码反复执行，本身就拥有极佳的<strong>指令时间局部性与空间局部性</strong>。",
            ],
        ),
        tip(
            "局部性与写策略口诀",
            r"<strong>写回配写分配，脏位标改驱逐回；冷冲容三不命中，数组步长一最肥；最内循环扫末维，矩阵乘选 kij 飞！</strong>",
        ),
    ),
    section(
        "csapp-ch3-s3",
        "6.3 组相联冲突抖动（Thrashing）与缓存命中率逐次访存演算",
        "压轴计算",
        intuition(
            "零基础直觉：明明有 2 个空抽屉，为什么两个数组偏偏挤进同一个抽屉互相把对方扔出去？",
            [
                r"这是 CSAPP 第 6 章最经典、也是华农 2023 A 卷整整 10 分的综合大题原型！想象一个直接映射 Cache（$E=1$，每组只有 1 个位置），总大小 16 字节、分成 2 个组（组 0 和组 1）。",
                r"现在你要把数组 <code>src</code>（地址 0~15）拷贝到紧挨着的数组 <code>dst</code>（地址 16~31）：<br>• <code>src[0][0]</code> 在地址 0，算完组索引落在 <strong>组 0</strong>；<br>• <code>dst[0][0]</code> 在地址 16，因为 $16$ 恰好是缓存总大小 $16$ 的整数倍，算完组索引也落在 <strong>组 0</strong>！",
                r"惨剧发生了：刚把 <code>src</code> 的块搬进组 0，紧接着写 <code>dst[0][0]</code> 就把 <code>src</code> 一脚踹出组 0；下一轮读 <code>src[0][1]</code> 时发现组 0 里全是 <code>dst</code>，又把 <code>dst</code> 一脚踹出去重新搬 <code>src</code>……明明两个元素就挨在同一个块里，结果却变成了 <strong>100% 全部不命中</strong>！这种“互相反复驱逐”的现象就叫做<strong>缓存抖动（Thrashing）</strong>！",
            ],
        ),
        principle(
            "底层机理：2 的幂次偏移冲突根源与三大破解抖动方案",
            [
                r"<strong>为何 2 的幂次距离必撞车？</strong>在直接映射缓存中，地址 $A$ 所属的组号为 $\text{CI}(A) = \lfloor A / B \rfloor \bmod S$。如果两个数组首地址之差 $\Delta = \text{addr}(\text{dst}) - \text{addr}(\text{src})$ 恰好是缓存总大小 $C = S \cdot B$ 的整数倍，那么对任意下标 $(i, j)$，都有 $\text{CI}(\text{src}[i][j]) \equiv \text{CI}(\text{dst}[i][j])$，必然次次撞车！",
                r"<strong>破解冲突抖动的 4 种标准武器（常考对比计算！）</strong>：<br>① <strong>增加组数 $S$（如容量翻倍、块大小不变）</strong>：让缓存总大小 $C$ 超过两个数组偏移差，<code>src</code> 映组 0~1，<code>dst</code> 映组 2~3，彻底分道扬镳；<br>② <strong>增大块大小 $B$（如容量翻倍、组数不变）</strong>：不仅打破了原有的 $S \cdot B$ 周期对齐，而且单块容纳更多元素，冷不命中次数也随之减半（效果往往比单纯加组数更猛！）；<br>③ <strong>提高相联度 $E$（改为 2 路组相联）</strong>：即使 <code>src</code> 和 <code>dst</code> 仍然映到同一组，但每组有 2 个坑位，两人和平共处谁也不用踹谁！<br>④ <strong>软件数组填充（Padding）</strong>：不改硬件，把数组声明从 <code>int a[2][2]</code> 改成 <code>int a[2][3]</code> 或中间加填充，人为错开 2 的幂次间距！",
            ],
        ),
        diagram(
            "直接映射 Cache 抖动（16B, B=8B, S=2）逐次踢出可视化",
            r"""
地址分布 (sizeof(int)=4B):
  src[0][0]:0   src[0][1]:4  --> 内存块 0 (0..7)   --> 组 0 (0 mod 2 = 0)
  src[1][0]:8   src[1][1]:12 --> 内存块 1 (8..15)  --> 组 1 (1 mod 2 = 1)
  dst[0][0]:16  dst[0][1]:20 --> 内存块 2 (16..23) --> 组 0 (2 mod 2 = 0)  <-- 和块0撞组0!
  dst[1][0]:24  dst[1][1]:28 --> 内存块 3 (24..31) --> 组 1 (3 mod 2 = 1)  <-- 和块1撞组1!

第1轮 (i=0, j=0):
  读 src[0][0] (块0->组0): [冷不命中!] 组0装入块0
  写 dst[0][0] (块2->组0): [冷不命中!] 块2把块0踢出组0!
第2轮 (i=0, j=1):
  读 src[0][1] (块0->组0): [冲突不命中!] 刚被踢走，块0又把块2踢出组0!
  写 dst[0][1] (块2->组0): [冲突不命中!] 刚被踢走，块2又把块0踢出组0!
""",
            r"注意：写策略默认按现代 CPU 的<strong>写分配（Write-Allocate）</strong>分析，即写不命中时也会把目标块调入 Cache，从而驱逐同组旧块！",
        ),
        formula(
            "缓存块号、组号与不命中率标准计算式",
            [
                r"对字节地址 $A$，块大小 $B$，组数 $S$：",
                r"$$\text{内存块号} = \left\lfloor \frac{A}{B} \right\rfloor, \qquad \text{组索引 CI} = \left\lfloor \frac{A}{B} \right\rfloor \bmod S, \qquad \text{标记 CT} = \left\lfloor \frac{A}{B \cdot S} \right\rfloor$$",
                r"$$\text{总不命中率} = \frac{\text{读不命中数} + \text{写不命中数}}{\text{总读次数} + \text{总写次数}} \times 100\%$$",
            ],
        ),
        derivation(
            "一步步演示：面对“缓存扩容一倍”的两大方案，怎么零失误算出各自不命中率？",
            [
                r"紧接 2023 A 卷 10 分真题条件：原 Cache 直接映射（$E=1$），$C = 16\text{ B}, B = 8\text{ B}, S = 2$。数组 <code>src</code>（0~15）与 <code>dst</code>（16~31）各有 4 个 <code>int</code>（共 4 读 + 4 写 = 8 次访存）。现在把总容量 $C$ 翻倍到 <strong>32 B</strong>（仍为直接映射 $E=1$），对比两种改法：",
                r"<strong>方案 1：块大小 $B$ 不变（8B），组数 $S$ 加倍为 4 组（组 0, 1, 2, 3）</strong>：<br>• 块 0（<code>src[0][0..1]</code>，0~7）→ $0 \bmod 4 = 0$（<strong>组 0</strong>）；<br>• 块 1（<code>src[1][0..1]</code>，8~15）→ $1 \bmod 4 = 1$（<strong>组 1</strong>）；<br>• 块 2（<code>dst[0][0..1]</code>，16~23）→ $2 \bmod 4 = 2$（<strong>组 2</strong>）；<br>• 块 3（<code>dst[1][0..1]</code>，24~31）→ $3 \bmod 4 = 3$（<strong>组 3</strong>）。<br>四个块独享四个组，零冲突！每个块含 2 个 <code>int</code>，首次访问冷不命中、第 2 个必命中 → 共 4 次不命中 / 8 次访存 = <strong>$50\%$</strong>！",
                r"<strong>方案 2：组数 $S$ 不变（2 组），块大小 $B$ 加倍为 16 B（每块装 4 个 <code>int</code>！）</strong>：<br>• 整个 <code>src</code>（0~15，共 16B）恰好塞进<strong>内存块 0</strong> → $0 \bmod 2 =$ <strong>组 0</strong>；<br>• 整个 <code>dst</code>（16~31，共 16B）恰好塞进<strong>内存块 1</strong> → $1 \bmod 2 =$ <strong>组 1</strong>！<br>两人竟然分居组 0 和组 1 零冲突，而且每块装满 4 个元素！只有第 1 次读 <code>src[0][0]</code> 和第 1 次写 <code>dst[0][0]</code> 各冷不命中 1 次，后面 6 次访存<strong>100% 全部命中</strong>！总不命中率 $= \frac{2}{8} = \mathbf{25\%}$！",
            ],
        ),
        example(
            "真题演算：直接映射 Cache 逐次访存追踪表（2023 A 卷综合题 3 全解）",
            r"32 位字节寻址机，直接映射 L1 d-cache 总容量 $C=16\text{ B}$，块大小 $B=8\text{ B}$，初始为空。执行 <code>copy1</code>（<code>src</code> 始于地址 0，<code>dst</code> 始于地址 16）："
            + code_block(
                r"""typedef int array[2][2]; // sizeof(int) = 4
void copy1(array dst, array src) {
    for (int i = 0; i < 2; i++)
        for (int j = 0; j < 2; j++)
            dst[i][j] = src[i][j];
}""",
                "2023 A 卷 Cache 抖动原题代码",
            )
            + r"（1）写出 32 位地址的 CT、CI、CO 位数；<br>（2）逐次追踪 8 次访存并计算原缓存的不命中率，以及扩容一倍两种方式的不命中率。",
            r"画一张标准五列表：<strong>访存操作 → 字节地址 → 块号与组号 → 命中/不命中 → 操作后组内留存块</strong>，一行一行推演绝不会漏算！",
            [
                r"<strong>（1）地址切分位数</strong>：<br>• 块大小 $B = 8 = 2^3 \Rightarrow \mathbf{\text{CO} = 3\text{ 位}}$；<br>• 组数 $S = \frac{C}{E \cdot B} = \frac{16}{1 \times 8} = 2 = 2^1 \Rightarrow \mathbf{\text{CI} = 1\text{ 位}}$；<br>• 标记位 $\mathbf{\text{CT}} = 32 - 1 - 3 = \mathbf{28\text{ 位}}$。",
                r"<strong>（2）原 Cache（16B, B=8B, S=2）逐次追踪（全 8 次均不命中！）</strong>：<br>"
                + table(
                    ["序号", "访存动作", "字节地址", "块号 → 组号", "结果（类型）", "操作后组内容"],
                    [
                        ["1", "读 <code>src[0][0]</code>", "0", "块 0 → 组 0", "<strong>Miss</strong> (冷)", "组0: 块0"],
                        ["2", "写 <code>dst[0][0]</code>", "16", "块 2 → 组 0", "<strong>Miss</strong> (冷)", "组0: 块2（踢块0）"],
                        ["3", "读 <code>src[0][1]</code>", "4", "块 0 → 组 0", "<strong>Miss</strong> (冲突!)", "组0: 块0（踢块2）"],
                        ["4", "写 <code>dst[0][1]</code>", "20", "块 2 → 组 0", "<strong>Miss</strong> (冲突!)", "组0: 块2（踢块0）"],
                        ["5", "读 <code>src[1][0]</code>", "8", "块 1 → 组 1", "<strong>Miss</strong> (冷)", "组1: 块1"],
                        ["6", "写 <code>dst[1][0]</code>", "24", "块 3 → 组 1", "<strong>Miss</strong> (冷)", "组1: 块3（踢块1）"],
                        ["7", "读 <code>src[1][1]</code>", "12", "块 1 → 组 1", "<strong>Miss</strong> (冲突!)", "组1: 块1（踢块3）"],
                        ["8", "写 <code>dst[1][1]</code>", "28", "块 3 → 组 1", "<strong>Miss</strong> (冲突!)", "组1: 块3（踢块1）"],
                    ],
                )
                + r"汇总：读 4 次（4 Miss）、写 4 次（4 Miss），总计 8 次访存、8 次不命中，不命中率 = <strong>$100\%$</strong>！",
                r"<strong>（3）扩容一倍（至 32B）结果</strong>：<br>• 方式 1（组数加倍 $S=4, B=8\text{ B}$）：不命中 4 次 / 8 次 = <strong>$50\%$</strong>；<br>• 方式 2（块大小加倍 $S=2, B=16\text{ B}$）：不命中 2 次 / 8 次 = <strong>$25\%$</strong>！",
            ],
            r"思考变式：如果硬件总容量仍保持 16B 不变、块大小仍是 8B，但改为<strong>2 路组相联（$S=1, E=2$，即全相联）</strong>呢？因为唯一一组有 2 个行位，块 0 和块 2 同时呆在缓存里不再互相驱逐，不命中率瞬间从 $100\%$ 暴跌到 $50\%$！",
            tag="2023 A 卷 10 分真题",
        ),
        warn(
            "缓存命中率大题 3 大失分坑",
            [
                r"<strong>坑 1：把 <code>dst[i][j] = src[i][j]</code> 当成 1 次访存！</strong>错！先读右值 <code>src[i][j]</code>（1 次读），再写左值 <code>dst[i][j]</code>（1 次写），每次赋值循环是 <strong>2 次独立访存</strong>！循环变量 <code>i, j</code> 默认保存在 CPU 寄存器中，不计入内存访存。",
                r"<strong>坑 2：忘记区分读/写顺序</strong>。执行 <code>dst[i][j] = src[i][j]</code> 时，CPU 必须<strong>先读 <code>src</code>，后写 <code>dst</code></strong>！顺序画反会导致替换状态错乱。",
                r"<strong>坑 3：算组数 $S$ 时漏除以相联度 $E$</strong>。务必死守 $S = \frac{C}{E \cdot B}$，直接映射 $E=1$，4 路组相联要除以 4！",
            ],
        ),
        tip(
            "缓存抖动分析必胜口诀",
            r"<strong>先算 CO、CI、CT，块号除以组数取余；赋值拆成一读一写，画表跟踪谁踢谁；加组破冲突，加块双降冷与冲！</strong>",
        ),
    ),
]


# ==============================================================================
# 第 7 章（ch=4）：链接（符号解析与重定位）
# ==============================================================================

CSAPP_CH4 = [
    section(
        "csapp-ch4-s1",
        "7.1 ELF 目标文件结构与强弱符号解析三大铁律",
        "必考简答",
        intuition(
            "零基础直觉：多文件 C 程序是怎么拼成一个可执行文件的？为什么两个文件同名变量会悄悄覆盖邻居内存？",
            [
                r"写大型 C 项目时，我们把代码拆成 <code>main.c</code>、<code>sum.c</code> 等几十个文件独立编译成 <code>.o</code> 目标文件。但 <code>main.c</code> 里调用了 <code>sum()</code>、引用了全局数组 <code>array</code>，编译 <code>main.c</code> 的时候它根本不知道 <code>sum()</code> 在最终程序里的门牌号（内存地址）是多少！",
                r"这时<strong>链接器（Linker, <code>ld</code>）</strong>闪亮登场，干两件大事：<br>① <strong>符号解析（Symbol Resolution）</strong>：把每个文件里的“欠条”（引用）与别的文件提供的“真身”（定义）一一配对连线；<br>② <strong>重定位（Relocation）</strong>：把所有 <code>.o</code> 拼成最终可执行文件，给每个函数和全局变量发真实门牌号，再回头把代码里原先填着 <code>0x00000000</code> 的占位坑全部改成真实地址！",
                r"而 C 语言允许不同文件定义同名全局变量（只要不全是强符号），这就像公司里两个同名员工共享一张银行卡——如果张三觉得卡里是 4 字节 <code>int</code>，李四却把它当 8 字节 <code>double</code> 往里刷卡，多出来的 4 字节就会直接<strong>冲毁旁边工位同事的内存</strong>！这就是 CSAPP 史上最著名的 <code>foo5.c / bar5.c</code> 链接灾难！",
            ],
        ),
        principle(
            "底层机理：ELF 核心节区、三类符号与强弱符号解析三大铁律",
            [
                r"<strong>ELF 可重定位目标文件核心节（Sections）</strong>：<br>• <strong><code>.text</code></strong>：已编译程序的机器代码；<br>• <strong><code>.rodata</code></strong>：只读数据（如 <code>printf</code> 格式串、<code>switch</code> 跳转表）；<br>• <strong><code>.data</code></strong>：<strong>已初始化</strong>的全局变量和静态（<code>static</code>）变量；<br>• <strong><code>.bss</code></strong>：<strong>未初始化</strong>（以及初始化为 0！）的全局变量和静态变量——在磁盘目标文件中<strong>不占实际空间</strong>（Better Save Space），仅记录大小占位！<br>• <strong><code>.symtab</code></strong>：符号表（只放函数和全局/静态变量，<strong>绝不放非静态局部变量</strong>）；<br>• <strong><code>.rel.text</code> / <code>.rel.data</code></strong>：重定位条目清单。",
                r"<strong>链接器眼中的三类符号</strong>：<br>① <strong>全局符号（Global）</strong>：本模块定义的非 <code>static</code> 函数与非 <code>static</code> 全局变量，可被其他模块引用；<br>② <strong>外部符号（External）</strong>：由其他模块定义、本模块通过 <code>extern</code> 引用的全局符号；<br>③ <strong>局部符号（Local）</strong>：带 <strong><code>static</code> 关键字</strong>的模块内私有函数/变量（注意：<strong>函数内部普通的非 <code>static</code> 局部变量在运行时由栈管理，链接器根本看不见它！</strong>）。",
                r"<strong>强符号（Strong）vs 弱符号（Weak）的绝对边界</strong>：<br>• <strong>强符号</strong>：<strong>函数</strong> 和 <strong>已初始化的全局变量</strong>（哪怕初始化为 <code>0</code>，如 <code>int x = 0;</code> 也是强符号！）；<br>• <strong>弱符号</strong>：<strong>未初始化的全局变量</strong>（如 <code>int x;</code> 或 <code>double x;</code>）；<br>• <strong>既非强也非弱（高频送命陷阱！）</strong>：函数体内的普通<strong>局部变量</strong>（无论是否赋初值），根本不参与链接器强弱符号解析！",
                r"<strong>多重定义全局符号解析三大铁律（必背！）</strong>：<br>• <strong>规则 1</strong>：不允许有多个同名的强符号 → <strong>链接器直接报错</strong>；<br>• <strong>规则 2</strong>：如果有一个强符号和多个同名弱符号 → <strong>选择强符号</strong>（所有对弱符号的引用都绑定到这个强符号！）；<br>• <strong>规则 3</strong>：如果有多个同名的弱符号 → <strong>从这些弱符号中任意选择一个</strong>。",
            ],
        ),
        table(
            ["C 语言声明示例", "所属作用域 / 链接器分类", "强/弱属性", "存放 ELF 节区"],
            [
                [ic("int g = 5;"), "全局符号（外部可见）", "<strong>强符号</strong>", ic(".data")],
                [ic("int g0 = 0;"), "全局符号（外部可见）", "<strong>强符号</strong>（已初始化！）", ic(".bss") + "（省磁盘空间）"],
                [ic("int u;"), "全局符号（外部可见）", "<strong>弱符号</strong>（未初始化）", ic("COMMON") + "（链接后入 .bss）"],
                [ic("void foo() {}"), "全局符号（外部可见）", "<strong>强符号</strong>（函数皆强）", ic(".text")],
                [ic("static int s = 1;"), "模块局部符号（仅本文件可见）", "不参与跨模块冲突", ic(".data")],
                [ic("void f() { int loc = 3; }"), "<strong>非链接器符号（运行时栈变量！）</strong>", "<strong>既非强也非弱！</strong>", "运行时栈帧（不在 .symtab）"],
            ],
        ),
        diagram(
            "CSAPP 经典链接漏洞（foo5.c + bar5.c，2021 A 卷 8 分压轴原题）内存踩踏图",
            r"""
foo5.c:  int y = 15212;  int x = 15213;  (x 是强符号 int，占 4B)
bar5.c:  double x;  void f() { x = -0.0; }  (x 是弱符号 double，绑定到 foo5.c 的 x!)

执行 f() 前 (.data 节，小端序):
  地址 0x601020 (x, 4B)       地址 0x601024 (y, 4B)
 +-------------------------+-------------------------+
 |  0x00003b6d (15213)     |  0x00003b6c (15212)     |
 +-------------------------+-------------------------+

执行 x = -0.0 (IEEE 754 双精度 8B = 0x80000000_00000000，按小端序写入 0x601020~0x601027!):
  地址 0x601020 (低 4 字节)    地址 0x601024 (高 4 字节，越界踩烂了 y!!)
 +-------------------------+-------------------------+
 |  0x00000000 (x 变 0x0!) |  0x80000000 (y 被覆写!) |
 +-------------------------+-------------------------+
""",
            r"最恐怖的是：链接器在“一强一弱”合并时甚至<strong>默认不报任何错误</strong>，直到程序跑起来输出诡异的 <code>x = 0x0 y = 0x80000000</code> 才让人百思不得其解！",
        ),
        formula(
            "多重定义符号解析记号（2023 A 卷综合题标准答题格式）",
            [
                r"记 <code>REF(x.i) --&gt; DEF(x.k)</code> 表示“模块 $i$ 中对符号 $x$ 的引用被解析到模块 $k$ 中 $x$ 的定义”（若触发规则 1 冲突则写 <code>DEF(错误)</code>）。",
            ],
        ),
        derivation(
            "一步步拆解：为什么 bar5.c 写 x = -0.0 会精准把 y 变成 0x80000000？",
            [
                r"<strong>步骤 1（判定强弱）</strong>：<code>foo5.c</code> 中 <code>int x = 15213;</code> 是已初始化全局变量 → <strong>强符号</strong>；<code>bar5.c</code> 中 <code>double x;</code> 是未初始化全局变量 → <strong>弱符号</strong>。",
                r"<strong>步骤 2（应用规则 2）</strong>：一强一弱选强符号！于是 <code>bar5.c</code> 对 <code>x</code> 的引用指向 <code>foo5.c</code> 中 <code>x</code> 的地址 <code>0x601020</code>。",
                r"<strong>步骤 3（双精度位模式 + 小端序写入）</strong>：IEEE 754 双精度 <code>-0.0</code> 的 64 位（8 字节）编码是符号位 1、其余全 0，即 <code>0x80000000_00000000</code>。在 x86-64 <strong>小端序</strong>下：<br>• <strong>低 4 字节 <code>0x00000000</code></strong> 写入低地址 <code>0x601020 ~ 0x601023</code> → 覆盖了 <code>x</code>，故 <code>x</code> 打印 <code>0x0</code>；<br>• <strong>高 4 字节 <code>0x80000000</code></strong> 写入高地址 <code>0x601024 ~ 0x601027</code> → 越界踩烂了紧邻的 <code>y</code>，故 <code>y</code> 打印 <code>0x80000000</code>！",
                r"<strong>步骤 4（不改变量名如何彻底修复？）</strong>：在 <code>bar5.c</code> 中把 <code>double x;</code> 改为 <strong><code>static double x;</code></strong>（限制为本模块局部符号，绝不与外界冲突），或者把 <code>double x;</code> 挪进函数 <code>f()</code> 内部变成栈局部变量！",
            ],
        ),
        example(
            "真题演算：多重定义符号解析标准作答（2023 A 卷综合题 2 原题）",
            r"请使用 <code>REF(x.i) --&gt; DEF(x.k)</code> 记号说明链接器如何解析以下两个示例中的符号 <code>temp</code>（若链接错误则写“错误”）并说明理由：<br>• <strong>示例 A</strong>：模块 1 含全局 <code>int temp;</code>；模块 2 含全局 <code>double temp = 2.0;</code><br>• <strong>示例 B</strong>：模块 1 含全局 <code>int temp = 1;</code>；模块 2 含全局 <code>double temp = 2.0;</code>",
            r"第一步标清两个模块中 <code>temp</code> 的强弱身份（看有没有初始化赋值号 <code>=</code>），第二步对照三大规则直接套用！",
            [
                r"<strong>示例 A 解答</strong>：<br>• 映射关系：<code>REF(temp.1) --&gt; DEF(temp.2)</code>，<code>REF(temp.2) --&gt; DEF(temp.2)</code>。<br>• 原因分析：模块 1 的全局 <code>int temp;</code> 未初始化，为<strong>弱符号</strong>；模块 2 的全局 <code>double temp = 2.0;</code> 已初始化，为<strong>强符号</strong>。根据多重定义<strong>规则 2（一强多弱选强符号）</strong>，链接器将两个模块的引用均解析到模块 2 的强符号定义。",
                r"<strong>示例 B 解答</strong>：<br>• 映射关系：<code>REF(temp.1) --&gt; DEF(错误)</code>，<code>REF(temp.2) --&gt; DEF(错误)</code>。<br>• 原因分析：模块 1 的 <code>int temp = 1;</code> 和模块 2 的 <code>double temp = 2.0;</code> 均已初始化，都是<strong>强符号</strong>。根据<strong>规则 1（不允许多个同名强符号）</strong>，链接阶段直接报错（multiple definition）。",
            ],
            r"追问防坑：如果模块 1 是 <code>int temp;</code>，模块 2 是在函数体里写的 <code>void f() { int temp = 2; }</code>，会发生什么？函数体里的 <code>temp</code> 是<strong>非静态局部变量</strong>，不进入链接符号表，两者完全互不干扰！",
            tag="2023 A 卷 8 分真题",
        ),
        warn(
            "第 7 章符号解析 3 大死穴",
            [
                r"<strong>死穴 1：已赋初值的局部变量既不是强符号，也不是弱符号！</strong>（2024 A 卷单选原题，无数考生秒选“强符号”惨遭团灭！）强弱符号概念<strong>仅针对全局符号</strong>（非 static 函数与全局变量）。",
                r"<strong>死穴 2：<code>int x = 0;</code> 是强符号，放在 <code>.bss</code> 节！</strong>很多人误以为放在 <code>.bss</code> 里的都是弱符号——错！只要你显式写了 <code>= 0</code>，它就是<strong>强符号</strong>，只是编译器为了省磁盘空间把它归进 <code>.bss</code> 而已。",
                r"<strong>死穴 3：函数内部声明的 <code>static int cnt = 0;</code> 怎么存？</strong>它虽然只能在函数内访问，但生命周期贯穿整个程序，编译器会给它起一个唯一内部名（如 <code>cnt.1</code>）放进 <code>.bss/.data</code> 并在 <code>.symtab</code> 记为局部符号，不在栈上！",
            ],
        ),
        tip(
            "强弱符号速记口诀",
            r"<strong>函数全强、初值全强，未初全局才是弱；局部变量压根不在表，既非强来也非弱！双强报错、一强吃弱、多弱任挑；static 锁门最安全！</strong>",
        ),
    ),
    section(
        "csapp-ch4-s2",
        "7.2 符号重定位（绝对地址与 PC 相对寻址计算）、静态库与动态链接",
        "必考计算",
        intuition(
            "零基础直觉：目标文件里的“空白支票”，链接器是怎么按门牌号精准填数的？",
            [
                r"打开未链接的 <code>main.o</code> 反汇编，你会看到像 <code>mov $0x0, %edi</code> 和 <code>callq 0x0</code> 这样满是零的“空白支票”。因为在单独编译 <code>main.c</code> 时，编译器根本不知道全局数组 <code>array</code> 和外部函数 <code>sum</code> 最终会被摆在内存的哪个地址。",
                r"于是编译器在 <code>.rel.text</code> 里附了一张<strong>“待填支票清单”（重定位条目）</strong>，每条清清楚楚写着：① 支票空白处在第几个字节（<code>offset</code>）；② 要填谁的地址（<code>symbol</code>）；③ 填绝对门牌号还是填“距下一条指令的相对距离”（<code>type</code>）；④ 修正偏移（<code>addend</code>）。等链接器把所有代码和数据都分配好最终运行地址后，照着公式一算、往空白坑里按<strong>小端序</strong>一填，可执行文件就活了！",
            ],
        ),
        principle(
            "底层机理：两种核心重定位类型、静态库链接顺序与动态共享库",
            [
                r"<strong>x86-64 必考两种重定位类型（2024 A 卷计算题 3 原题！）</strong>：<br>① <strong>绝对地址重定位（<code>R_X86_64_32</code>）</strong>：常用于数据引用（如把全局数组 <code>array</code> 的首地址传给 <code>%edi</code>）。链接器直接把目标符号的最终运行时地址 <code>ADDR(symbol)</code> 填进指令的 4 字节空位；<br>② <strong>PC 相对地址重定位（<code>R_X86_64_PC32</code>）</strong>：常用于 <code>call</code> 函数调用（如调用 <code>sum</code>）。CPU 执行 <code>call</code> 时，<code>%rip</code> 已经指向<strong>下一条指令的地址</strong>，所以空位里要填的是<strong>目标函数入口地址减去下一条指令地址的差值</strong>！",
                r"<strong>重定位引用的“地址”如何找？</strong>看指令机器码字节序列！例如 <code>4004d9: bf 00 00 00 00  mov $0x0, %edi</code> 中，第 1 字节 <code>bf</code> 是操作码（位于 <code>0x4004d9</code>），后面 4 个 <code>00</code> 才是等待重定位回填的空位，因此重定位引用地址是 <strong><code>0x4004d9 + 1 = 0x4004da</code></strong>！",
                r"<strong>静态库（<code>.a</code> 归档文件）的从左到右扫描铁律</strong>：链接器按命令行顺序从左到右扫描 <code>.o</code> 和 <code>.a</code>，维护 3 个集合：已纳入目标文件集合 $E$、未解析符号集合 $U$、已定义符号集合 $D$。每遇到一个 <code>.a</code>，只提取能消掉当前 $U$ 中未解析符号的成员模块！<strong>因此静态库必须放在命令行的最末尾</strong>（如 <code>gcc main.o libfoo.a</code>）；如果写成 <code>gcc libfoo.a main.o</code>，扫描 <code>libfoo.a</code> 时 $U$ 还是空的，库被直接跳过，最后报 <code>undefined reference</code>！",
                r"<strong>动态链接共享库（<code>.so</code> / Windows <code>.dll</code>）</strong>：把公共库（如 <code>libc.so</code>）留到程序加载或运行时才映射到内存，全系统所有进程共享同一份物理代码页（极大节省磁盘和内存！），并通过<strong>位置无关代码（PIC）+ 全局偏移表（GOT）+ 过程链接表（PLT）</strong>实现延迟绑定。",
            ],
        ),
        diagram(
            "main.o 重定位前（填满0）vs 可执行文件 prog 重定位后（精确填值，小端序）",
            r"""
[重定位前 main.o (.text 偏移 0x0 起始)]
  e:  bf 00 00 00 00    mov  $0x0, %edi        <-- R_X86_64_32   array (offset=0xf)
 13:  e8 00 00 00 00    callq 18 <main+0x18>   <-- R_X86_64_PC32 sum   (offset=0x14, addend=-4)
 18:  48 83 c4 08       add  $0x8, %rsp

        || 链接器分配最终运行时地址:
        || ADDR(.text)=0x4004cb, ADDR(array)=0x601018, ADDR(sum)=0x4004e8
        vv

[重定位后可执行文件 prog]
 4004d9: bf 18 10 60 00   mov  $0x601018, %edi <-- 引用地址 0x4004da，填入绝对值 0x601018 (小端: 18 10 60 00)
 4004de: e8 05 00 00 00   callq 4004e8 <sum>   <-- 引用地址 0x4004df，填入相对值 0x5      (小端: 05 00 00 00)
 4004e3: 48 83 c4 08      add  $0x8, %rsp      <-- 注意: callq 的下一条指令地址是 0x4004e3!
 ...                                                验证: 0x4004e3 + 0x5 = 0x4004e8 = ADDR(sum)!
 4004e8 <sum>: ...
""",
            r"肉眼秒核验公式：看 <code>callq</code> 机器码 <code>e8 05 00 00 00</code>，小端读出 <code>0x00000005</code>，加上紧接着的下一行地址 <code>0x4004e3</code>，恰好等于 <code>sum</code> 的入口地址 <code>0x4004e8</code>！",
        ),
        formula(
            "链接器重定位精确计算公式（绝对寻址 vs PC 相对寻址）",
            [
                r"记 <code>refaddr = ADDR(s) + r.offset</code> 为待回填 4 字节空位的运行时地址：",
                r"<strong>1. 绝对引用（<code>R_X86_64_32</code>）</strong>：",
                r"$$\text{回填值} = \text{ADDR}(r.\text{symbol}) + r.\text{addend}$$",
                r"<strong>2. PC 相对引用（<code>R_X86_64_PC32</code>）</strong>（记住 $r.\text{addend} = -4$，即 4 字节操作数本身的长度！）：",
                r"$$\text{回填值} = \text{ADDR}(r.\text{symbol}) + r.\text{addend} - \text{refaddr} = \text{ADDR}(\text{目标符号}) - \text{ADDR}(\text{下一条指令})$$",
            ],
        ),
        derivation(
            "一步步推导：为什么 R_X86_64_PC32 的 r.addend 总是等于 -4？",
            [
                r"很多人死背公式却搞不懂 <code>r.addend = -4</code> 从哪冒出来的！看指令 <code>4004de: e8 [00 00 00 00]</code>（总长 5 字节），紧接的下一条指令在 <code>4004e3</code>。",
                r"待填的 4 字节空位起始地址是 <code>refaddr = 0x4004de + 1 = 0x4004df</code>。而 CPU 执行完这条 5 字节指令时，PC（<code>%rip</code>）已经滑到了空位末尾之后，也就是 <strong><code>refaddr + 4 = 0x4004e3</code></strong>（下一条指令地址）！",
                r"所以 <code>ADDR(sum) - ADDR(下一条指令) = ADDR(sum) - (refaddr + 4) = ADDR(sum) + (-4) - refaddr</code>！这正是 <code>r.addend = -4</code> 的物理来源——它用来把 <code>refaddr</code> 修正成 <code>下一条指令地址</code>！",
            ],
        ),
        example(
            "真题演算：可执行文件重定位引用地址与重定位值计算（2024 A 卷计算题 3 原题）",
            r"在某可执行目标文件中，已知已重定位后的关键地址如下：<br>• <code>.text</code> 中第 4 行：<code>4004d9: bf 18 10 60 00   mov $0x601018, %edi</code>（引用全局数组 <code>array</code>，<code>ADDR(array) = 0x601018</code>）；<br>• <code>.text</code> 中第 5 行：<code>4004de: e8 05 00 00 00   callq 4004e8 &lt;sum&gt;</code>（调用函数 <code>sum</code>，<code>ADDR(sum) = 0x4004e8</code>）；<br>• 第 6 行下一条指令地址为 <code>0x4004e3</code>。<br>（1）求第 4 行对 <code>array</code> 的重定位引用地址及填入的值；<br>（2）求第 5 行对 <code>sum</code> 的重定位引用地址及填入的值。",
            r"先找“操作码之后第 1 个空位字节”作为重定位引用地址（1 字节操作码就加 1！）；再判类型——数据地址用绝对值，<code>callq</code> 用“目标地址减下一条指令地址”！",
            [
                r"<strong>（1）解析对 <code>array</code> 的重定位引用</strong>：<br>• 指令起始于 <code>0x4004d9</code>，操作码 <code>bf</code> 占 1 字节，后 4 字节为地址字段，故<strong>重定位引用地址</strong> $= \text{0x4004d9} + 1 = \mathbf{0x4004da}$；<br>• 属于 <code>R_X86_64_32</code> 绝对寻址（$r.\text{addend} = 0$），<strong>填入的重定位值</strong> $= \text{ADDR}(\text{array}) = \mathbf{0x601018}$（在机器码中以小端序存放为 <code>18 10 60 00</code>）。",
                r"<strong>（2）解析对 <code>sum</code> 的重定位引用</strong>：<br>• 指令起始于 <code>0x4004de</code>，操作码 <code>e8</code> 占 1 字节，故<strong>重定位引用地址</strong> $= \text{0x4004de} + 1 = \mathbf{0x4004df}$；<br>• 属于 <code>R_X86_64_PC32</code> PC 相对寻址（$r.\text{addend} = -4$），<strong>填入的重定位值</strong>：<br>$\text{val} = \text{ADDR}(\text{sum}) - \text{ADDR}(\text{下一条指令}) = \text{0x4004e8} - \text{0x4004e3} = \mathbf{0x5}$<br>（用教材原公式验算：$\text{0x4004e8} + (-4) - \text{0x4004df} = \text{0x4004e4} - \text{0x4004df} = \mathbf{0x5}$，完全吻合！小端序写入 <code>05 00 00 00</code>）。",
            ],
            r"若题目给出的是负数偏移（例如调用位于当前指令<strong>之前</strong>的函数），差值会变成负补码（如 <code>-0x10 = 0xFFFFFFF0</code>），小端序写入 <code>f0 ff ff ff</code>，切记别算错十六进制借位！",
            tag="2024 A 卷真题",
        ),
        warn(
            "重定位与库链接 3 大高频陷阱",
            [
                r"<strong>陷阱 1：把指令起始地址错当成重定位引用地址！</strong><code>bf</code> 和 <code>e8</code> 是 1 字节操作码，重定位填的是操作码<strong>后面</strong>的 4 字节，所以引用地址必须 <strong><code>+ 1</code></strong>（如 <code>0x4004d9 + 1 = 0x4004da</code>）！",
                r"<strong>陷阱 2：PC 相对重定位忘了减“下一条指令地址”</strong>，错减了当前指令地址 <code>0x4004de</code>，结果会凭空多出 5！",
                r"<strong>陷阱 3：静态库依赖顺序写反</strong>。如果 <code>libA.a</code> 依赖 <code>libB.a</code>，命令行必须写 <code>gcc main.o libA.a libB.a</code>（调用者在前，被调用者在后）；若相互依赖则要重复列出 <code>libA.a libB.a libA.a</code>。",
            ],
        ),
        tip(
            "重定位满分口诀",
            r"<strong>操作码后才是坑（起址加一别忘增）；绝对引用直填址，PC 相对“目标减下行”；填进字节按小端，静态库放命令行尾端！</strong>",
        ),
    ),
]
