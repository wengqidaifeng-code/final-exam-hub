# -*- coding: utf-8 -*-
"""
CSAPP Study Guide — Part 3: Chapters 8 & 9 (ch = 5, 6)
覆盖第 8 章异常控制流（四类异常、并发流判定、fork/execve/exit/waitpid、进程图拓扑排序、Linux 信号）
与第 9 章虚拟内存（三大角色、VA->TLB->PTE->PA->Cache 硬件流水线、多级页表、缺页重执、动态内存分配 malloc、
以及 2024/2023 A 卷 13 分压轴地址翻译逐位演算全攻略）。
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
# 第 8 章（ch=5）：异常控制流（进程与信号）
# ==============================================================================

CSAPP_CH5 = [
    section(
        "csapp-ch5-s1",
        "8.1 异常控制流四大分类、逻辑控制流并发判定与进程上下文切换",
        "必考表格",
        intuition(
            "零基础直觉：程序平时乖乖顺序跑，突然按了键盘或内存缺页，CPU 怎么瞬间暂停去干别的事？",
            [
                r"平时我们的代码靠 <code>if</code>、<code>for</code>、函数调用改变执行流，但它们只能响应<strong>程序内部变量的变化</strong>。如果突然间网卡收到一个数据包、用户按下了 <code>Ctrl+C</code>、程序不小心除以 0、或者访问的内存页还在硬盘上躺着，CPU 怎么办？这就需要硬件和操作系统联手构建<strong>异常控制流（ECF, Exceptional Control Flow）</strong>！",
                r"把 CPU 想象成正在书桌前写作业的你，<strong>异常（Exception）</strong>就是突发的打断事件：<br>• <strong>中断（Interrupt）</strong>：手机突然响了（外部 I/O 触发，异步）——接完电话回来接着写<strong>下一题</strong>；<br>• <strong>陷阱（Trap）</strong>：你主动举手问老师借字典（<code>syscall</code> 系统调用，有意同步）——借完回来接着写<strong>下一题</strong>；<br>• <strong>故障（Fault）</strong>：笔没墨了（缺页异常，潜在可恢复同步错误）——换完笔芯必须<strong>重新写刚才没写完的那一题（重执当前指令！）</strong>；<br>• <strong>终止（Abort）</strong>：突然停电烧主板（硬件致命错误，不可恢复）——直接收工，<strong>永不返回</strong>！",
                r"而操作系统给每个正在运行的程序发了一副“VR 眼镜”，让它产生两大幻觉——① <strong>独占 CPU</strong>（靠定时器中断快速轮流<strong>上下文切换</strong>实现）；② <strong>独占整个内存</strong>（靠虚拟内存实现）。这个被戴上 VR 眼镜的执行中程序实例，就是<strong>进程（Process）</strong>！",
            ],
        ),
        principle(
            "底层机理：四类异常对比、并发流判定与用户态/内核态隔离",
            [
                r"<strong>异常处理的底层机制</strong>：系统为每种异常分配一个唯一的非负整数<strong>异常号（Exception Number）</strong>，启动时操作系统在内存中初始化一张<strong>异常表（Exception Table）</strong>。异常发生时，CPU 硬件自动把当前指令或下条指令地址压栈、切换到<strong>内核模式（Kernel Mode）</strong>、查异常表跳到对应异常处理程序，处理完后通过特殊指令 <code>iret</code> 返回用户态。",
                r"<strong>四类异常的核心差异（期末单选高频铁律！）</strong>：<br>• <strong>中断（Interrupt）</strong>：唯一由<strong>处理器外部 I/O 设备引脚信号</strong>产生的<strong>异步</strong>异常（如时钟中断、键盘按下、磁盘读写完成），处理完总是返回<strong>下一条指令 $I_{\text{next}}$</strong>；<br>• <strong>陷阱（Trap）</strong>：<strong>有意的、同步</strong>异常，最主要用途是提供<strong>系统调用（System Call）</strong>接口（如 <code>read</code>、<code>fork</code>、<code>execve</code>、<code>exit</code>），处理完返回<strong>下一条指令 $I_{\text{next}}$</strong>；<br>• <strong>故障（Fault）</strong>：由<strong>错误情况引起的同步异常</strong>，可能被处理程序修复（最经典例子：<strong>缺页异常 Page Fault</strong>！）。若修复成功则<strong>返回并重新执行引起故障的当前指令 $I_{\text{curr}}$</strong>；若无法修复（如非法访问保护内存触发 <code>SIGSEGV</code>）则终止程序；<br>• <strong>终止（Abort）</strong>：不可恢复的致命硬件错误（如 DRAM 奇偶校验位损坏），从不返回应用程序，直接交由终止例程杀死当前进程。",
                r"<strong>逻辑控制流与并发流（Concurrent Flows）精准判定（2023 & 2024 A 卷连续两年必考！）</strong>：把每个进程 $P_i$ 在时间轴上的生命周期记为闭区间 $[s_i, e_i]$。只要两个逻辑流 $A$ 和 $B$ 的执行时间在时间上<strong>有重叠</strong>（即 $[s_A, e_A] \cap [s_B, e_B] \ne \varnothing$，不需要同时刻真正占用两颗核！），就称 $A$ 和 $B$ 是<strong>并发流</strong>；反之完全错开（前一个结束之后后一个才开始）则不是并发流！注意：<strong>并发性不具有传递性</strong>（P1 与 P2 并发、P2 与 P3 并发，绝不代表 P1 与 P3 并发！）。",
                r"<strong>用户模式 vs 内核模式与上下文切换</strong>：CPU 通过控制寄存器里的 1 个<strong>模式位（Mode Bit）</strong>区分权限。用户态不能执行特权指令（如停机、改页表、直接读写磁盘），必须通过<strong>陷阱（系统调用）</strong>进入内核态。操作系统内核调度另一个进程时，保存当前进程的<strong>上下文</strong>（通用寄存器、PC、栈指针、页表基址等），恢复新进程上下文并移交控制权，这叫<strong>上下文切换（Context Switch）</strong>。",
            ],
        ),
        table(
            ["异常类别", "触发源与同步/异步", "典型例子", "处理完成后的返回行为"],
            [
                ["<strong>中断 (Interrupt)</strong>", "来自 I/O 设备的信号（<strong>异步</strong>）", "时钟中断、网卡收包、磁盘完成、键盘按键", "总是返回到<strong>下一条指令 $I_{\\text{next}}$</strong>"],
                ["<strong>陷阱 (Trap)</strong>", "有意的指令执行（<strong>同步</strong>）", "<strong>系统调用（syscall）</strong>、调试断点指令", "总是返回到<strong>下一条指令 $I_{\\text{next}}$</strong>"],
                ["<strong>故障 (Fault)</strong>", "潜在可恢复的错误（<strong>同步</strong>）", "<strong>缺页异常（Page Fault）</strong>、保护故障、除零", "修复成功则<strong>重新执行当前指令 $I_{\\text{curr}}$</strong>；否则终止"],
                ["<strong>终止 (Abort)</strong>", "不可恢复的致命错误（<strong>同步</strong>）", "DRAM/SRAM 硬件奇偶校验错误、机器检查", "<strong>绝不返回</strong>，直接中止当前程序"],
            ],
        ),
        diagram(
            "并发流时间区间判定图（2024 A 卷真题同款模型）",
            r"""
时间轴 t:  0    1    2    3    4    5    6    7    8    9
           +----+----+----+----+----+----+----+----+----+
进程 P1:        [===================]                     [1, 6]
进程 P2:             [=========]                          [2, 4]
进程 P3:                            [===================] [5, 9]

两两交集检验:
  • P1 [1,6] ∩ P2 [2,4] = [2,4] ≠ ∅  ==>  P1 与 P2 并发!
  • P1 [1,6] ∩ P3 [5,9] = [5,6] ≠ ∅  ==>  P1 与 P3 并发!
  • P2 [2,4] ∩ P3 [5,9] =  ∅         ==>  P2 与 P3 不并发! (P2在t=4已结束，P3到t=5才开始)
""",
            r"做并发流选择题时，立刻在草稿纸上画三条平行线段，哪两条在竖直方向上有交错，哪两条就并发，10 秒拿满分！",
        ),
        formula(
            "两个逻辑控制流并发的充要数学判据",
            [
                r"设进程 $A$ 的开始/结束时刻为 $[s_A, e_A]$，进程 $B$ 为 $[s_B, e_B]$，则 $A$ 与 $B$ 互为并发流当且仅当：",
                r"$$\max(s_A,\ s_B) \le \min(e_A,\ e_B) \quad \text{（即：没有出现 } e_A \lt s_B \text{ 或 } e_B \lt s_A \text{）}$$",
            ],
        ),
        derivation(
            "一步步辨析：为什么“缺页异常”处理完后必须重执当前指令，而不是跳去下一条？",
            [
                r"假设程序正在执行指令 $I_{\text{curr}}$：<code>movq (%rax), %rdx</code>（试图从虚拟地址 <code>%rax</code> 读一个数进 <code>%rdx</code>）。",
                r"MMU 查页表发现该页还在磁盘上（有效位 $V=0$），立刻抛出<strong>缺页故障（Fault）</strong>！此时这条 <code>movq</code> 根本<strong>还没读到数据</strong>，<code>%rdx</code> 里还是垃圾旧值。",
                r"内核缺页处理程序把对应页从磁盘搬进物理内存、更新页表后，如果傻傻返回<strong>下一条指令 $I_{\text{next}}$</strong>，那 <code>%rdx</code> 就永远漏读了这个数据，整个程序计算结果全错！所以故障处理成功后，CPU 必须<strong>把 PC 指回刚才那条 <code>movq</code> 指令重新执行一遍</strong>——这一次页已经在内存里了，顺畅命中继续跑！",
            ],
        ),
        example(
            "真题演算：并发流两两关系精准判定（2023 & 2024 A 卷真题连击）",
            r"（1）【2024 A 卷】三个进程起止时刻为 <code>P1: [1, 6]</code>、<code>P2: [2, 4]</code>、<code>P3: [5, 9]</code>，哪些进程对是并发的？<br>（2）【2023 A 卷】三个进程起止时刻为 <code>P1: [1, 3]</code>、<code>P2: [2, 7]</code>、<code>P3: [5, 8]</code>，哪些进程对是并发的？",
            r"切忌凭感觉以为“三个连在一起就是三个互相都并发”！必须严格做三对区间两两求交集：<code>(P1,P2)</code>、<code>(P1,P3)</code>、<code>(P2,P3)</code>。",
            [
                r"<strong>解（1）2024 A 卷</strong>：<br>• <code>P1[1,6]</code> 与 <code>P2[2,4]</code>：$\max(1,2)=2 \le \min(6,4)=4 \Rightarrow$ <strong>并发</strong>；<br>• <code>P1[1,6]</code> 与 <code>P3[5,9]</code>：$\max(1,5)=5 \le \min(6,9)=6 \Rightarrow$ <strong>并发</strong>；<br>• <code>P2[2,4]</code> 与 <code>P3[5,9]</code>：$4 \lt 5$（无重叠）$\Rightarrow$ <strong>不并发</strong>！<br>结论：<strong>P1 与 P2 并发，P1 与 P3 并发，但 P2 与 P3 不并发</strong>。",
                r"<strong>解（2）2023 A 卷</strong>：<br>• <code>P1[1,3]</code> 与 <code>P2[2,7]</code>：交集 $[2,3] \Rightarrow$ <strong>并发</strong>；<br>• <code>P2[2,7]</code> 与 <code>P3[5,8]</code>：交集 $[5,7] \Rightarrow$ <strong>并发</strong>；<br>• <code>P1[1,3]</code> 与 <code>P3[5,8]</code>：$3 \lt 5$（无重叠）$\Rightarrow$ <strong>不并发</strong>！<br>结论：<strong>P1 与 P2 并发，P2 与 P3 并发，但 P1 与 P3 不并发</strong>。",
            ],
            r"顺带区分概念：<strong>并行流（Parallel Flows）</strong>是并发流的真子集——要求两个流真正在<strong>不同处理器核上同一瞬间同时运行</strong>；而单核 CPU 分时轮流跑两个时间区间重叠的进程，依然叫<strong>并发流</strong>！",
            tag="2023/2024 连考真题",
        ),
        warn(
            "第 8 章基础概念 3 大避坑点",
            [
                r"<strong>避坑 1：系统调用（如 <code>read/fork/exit</code>）属于“陷阱 Trap”，不是中断！</strong>虽然口语里常混称“软中断”，但在 CSAPP 严谨分类中，<strong>只有外部 I/O 硬件事件才是异步中断</strong>，程序主动发起的系统调用叫同步陷阱！",
                r"<strong>避坑 2：缺页属于“故障 Fault”，绝不会“忽略缺页继续执行”！</strong>（2024/2021 A 卷原题）合法缺页调页重执，非法越界发 <code>SIGSEGV</code> 杀死。",
                r"<strong>避坑 3：上下文切换只发生在内核模式</strong>，由操作系统调度器完成，用户程序无法自己直接切去别的进程。",
            ],
        ),
        tip(
            "异常分类与并发流速记口诀",
            r"<strong>外设异步叫中断，系统调用同步陷，二者归来跑下条；缺页可修叫故障，归来重跑当前条；致命终止永不返，区间重叠才并发！</strong>",
        ),
    ),
    section(
        "csapp-ch5-s2",
        "8.2 进程控制原语（fork / execve / exit / waitpid）、进程图拓扑排序与 Linux 信号",
        "阅读程序必考",
        intuition(
            "零基础直觉：fork() 像细胞有丝分裂——一刀下去变成两个一模一样的自己，连局部变量都各自独立！",
            [
                r"全书最神奇、也是华农期末 8~9 分综合大题年年必考的函数就是 <strong><code>fork()</code></strong>！普通函数调用一次只返回一次，而 <code>fork()</code> 是<strong>调用一次、返回两次</strong>！",
                r"把它想象成细胞分裂：母细胞（父进程）调用 <code>fork()</code> 的那一瞬间，操作系统克隆出一个<strong>几乎 100% 一模一样的子细胞（子进程）</strong>——拥有完全独立但初始值相同的栈、堆、全局变量副本，甚至连下一行要执行的代码位置都一模一样！为了让他俩区分“我是爸还是我是儿子”，操作系统在返回值上做了手脚：<strong>父进程拿到儿子的学号（子进程 PID &gt; 0），子进程永远拿到 <code>0</code></strong>！",
                r"从 <code>fork()</code> 返回的那一微秒起，父子进程就像两条在双车道上赛跑的赛车——你永远不知道操作系统先让谁跑一步、让谁等一步！但只要出现 <strong><code>waitpid()</code></strong>，就相当于在父进程车道上拉起了一道<strong>收费站栏杆</strong>：父进程跑到栏杆前必须死等，直到子进程冲过终点线 <code>exit()</code>，栏杆才会抬起放行父进程！",
            ],
        ),
        principle(
            "底层机理：进程控制四大金刚、进程图 DAG 拓扑排序与 Linux 信号机制",
            [
                r"<strong>四大进程控制原语返回值铁律（选择题送分王，2021–2024 连考！）</strong>：<br>• <strong><code>pid_t fork(void)</code></strong>：<strong>调用 1 次，返回 2 次</strong>（父进程返回子进程 PID，子进程返回 <code>0</code>；出错返回 <code>-1</code>）。父子进程拥有<strong>相同但彼此独立的私有地址空间</strong>（改子进程的 <code>a++</code> 绝不影响父进程的 <code>a</code>！），但共享打开的文件描述符（如标准输出 <code>stdout</code>）；<br>• <strong><code>void exit(int status)</code></strong>：<strong>调用 1 次，从不返回（0 次）</strong>，以退出状态码终止当前进程；<br>• <strong><code>int execve(filename, argv, envp)</code></strong>：在<strong>当前进程上下文中</strong>加载并运行一个全新程序，彻底覆盖原代码、数据和栈（PID 不变！）。<strong>调用 1 次，成功时从不返回（0 次）</strong>，只有在找不到文件或出错时才返回 <code>-1</code>；<br>• <strong><code>pid_t waitpid(pid, &amp;status, options)</code></strong>：默认（<code>options=0</code>）挂起当前父进程，直到指定子进程终止（<code>pid=-1</code> 表示等待任意一个子进程）并<strong>回收僵死进程（Zombie）</strong>。",
                r"<strong>僵死进程（Zombie）与孤儿进程</strong>：子进程终止后不会立刻灰飞烟灭，而是保留退出状态等待父进程调用 <code>waitpid</code> 替它收尸，这段时间它叫<strong>僵死进程</strong>；如果父进程先死了，内核会安排 <code>init</code>（PID=1）进程收养并回收这些孤儿进程。",
                r"<strong>进程图（Process Graph）与拓扑排序法则</strong>：把每条语句画成一个有向图节点：<br>• 同一进程内顺序执行的语句画一条<strong>水平向右箭头</strong> <code>A -&gt; B</code>；<br>• <code>fork()</code> 节点分叉出<strong>两条箭头</strong>（一条向右继续父进程，一条向右下开启子进程）；<br>• 若有 <code>waitpid</code>，从子进程的 <code>exit</code> 节点画一条<strong>同步约束箭头</strong>指向父进程的 <code>waitpid</code> 节点！<br><strong>任何合法的输出序列，就是该有向无环图（DAG）的一条合法拓扑排序（每条箭头起点必须出现在终点之前）</strong>！",
                r"<strong>Linux 信号（Signal）高频必记清单</strong>：信号是内核或进程发给另一进程的“短短信通知”：<br>• <strong><code>SIGINT</code>（编号 2）</strong>：用户在终端按下 <strong><code>Ctrl+C</code></strong>，默认<strong>终止</strong>前台进程组（2023 & 2024 连续两年必考！）；<br>• <strong><code>SIGTSTP</code>（编号 20）</strong>：用户按下 <strong><code>Ctrl+Z</code></strong>，默认<strong>停止（暂停）</strong>前台进程组；<br>• <strong><code>SIGKILL</code>（编号 9）</strong>：强制杀死进程，<strong>既不能被捕获也不能被忽略或阻塞</strong>；<br>• <strong><code>SIGSEGV</code>（编号 11）</strong>：段错误（非法内存访问），默认终止并转储核心；<br>• <strong><code>SIGCHLD</code>（编号 17）</strong>：子进程停止或终止时由内核发给父进程，默认忽略（可用信号处理程序在循环中 <code>waitpid</code> 回收多个子进程，因为<strong>同类型待处理信号不会排队，最多只记 1 个位</strong>！）。",
            ],
        ),
        table(
            ["系统调用 / 函数", "调用次数与返回次数", "返回给调用者的值", "核心考点提醒"],
            [
                [ic("fork()"), "调用 1 次，<strong>返回 2 次</strong>", "父得子 PID (&gt;0)，子得 0", "父子变量副本独立；$n$ 次连续无条件 fork 产生 $2^n$ 进程"],
                [ic("exit(status)"), "调用 1 次，<strong>返回 0 次</strong>", "永不返回", "终止进程并等待父进程回收（否则成僵尸）"],
                [ic("execve(...)"), "调用 1 次，<strong>成功返回 0 次</strong>", "仅失败时返回 -1", "覆盖当前地址空间运行新程序，<strong>不创建新进程</strong>（PID 不变）"],
                [ic("waitpid(...)"), "调用 1 次，返回 1 次", "返回被回收的子进程 PID", "建立跨进程同步边：子 <code>exit</code> $\\to$ 父 <code>waitpid</code>"],
            ],
        ),
        diagram(
            "2024 A 卷综合题 2（fork + waitpid）进程图 DAG 与拓扑排序推演",
            r"""
源码: a=1; if(fork()==0){ a++; printf("%d",a); printf("b"); exit(0); }
           else         { a--; printf("%d",a); waitpid(-1,NULL,0); }
      printf("c"); exit(0);

进程图 (有向无环图 DAG):
  父进程: [a=1] --> [fork] --> [a=0] --> (打印 "0") --> [waitpid] --> (打印 "c") --> [exit]
                      |                                    ^
                      | (克隆出子进程, 独立副本 a=1)         |  <-- 同步强约束边!
                      v                                    |      c 必须在 exit(子) 之后!
  子进程:            [a=2] --> (打印 "2") --> (打印 "b") --> [exit]

合法偏序关系:  "2" 必须在 "b" 之前;  "0"、"2"、"b" 全部必须在 "c" 之前!
枚举所有拓扑排序 (把 "0" 插进 "2 -> b" 的 3 个空隙中，再接上 "c"):
  1) 0 2 b c    (0 在最前)
  2) 2 0 b c    (0 在 2 和 b 之间)
  3) 2 b 0 c    (0 在 b 之后、c 之前)
""",
            r"记住口诀：看到 <code>waitpid</code>，直接从子进程终点拉一条实心箭头锁住父进程后续输出，所有不满足箭头方向的序列统统非法！",
        ),
        formula(
            "连续 fork 进程数与常见无约束输出排列计数公式",
            [
                r"1. 连续无条件执行 $n$ 次 <code>fork()</code>（无 <code>if</code> 过滤、无中途 <code>exit</code>），最终总进程数为：",
                r"$$N_{\text{process}} = 2^n$$",
                r"2. 若两条并发路径分别独立输出 $p$ 个和 $q$ 个字符（中间无 <code>waitpid</code> 同步），则所有合法交错输出序列总数为组合数 $\binom{p+q}{p}$！例如上面 <code>{0}</code>（1 个）与 <code>{2, b}</code>（2 个）在 <code>c</code> 前自由交错，总数恰好是 $\binom{1+2}{1} = 3$ 种！",
            ],
        ),
        derivation(
            "一步步拆解：嵌套函数里的连续 fork 会打印多少个 hello 和 bye？（2023 A 卷 8 分真题）",
            [
                r"看 2023 A 卷综合题 1 代码："
                + code_block(
                    r"""void doit2() {
    fork();
    fork();
    printf("hello\n");
    return;
}
int main() {
    doit2();
    printf("bye\n");
    exit(0);
}""",
                    "2023 A 卷 fork 进程分裂计数原题",
                ),
                r"<strong>步骤 1（画分裂树）</strong>：初始 1 个进程 <code>P0</code> 进入 <code>doit2()</code>。<br>• 第 1 次 <code>fork()</code> 后：分裂成 2 个进程（<code>P0, P1</code>），且两者都准备执行第 2 次 <code>fork()</code>；<br>• 第 2 次 <code>fork()</code> 后：2 个进程各自再分裂一次，变成 <strong>$2^2 = 4$ 个进程</strong>（<code>P0, P1, P2, P3</code>）！",
                r'<strong>步骤 2（跟踪 <code>hello</code> 输出）</strong>：这 4 个进程全都紧接着执行 <code>printf("hello\n");</code>，所以一共输出 <strong>4 个 <code>"hello"</code></strong>。',
                r'<strong>步骤 3（千万别漏掉 <code>return</code> 后的 <code>main</code>！）</strong>：很多同学以为子进程走出 <code>doit2()</code> 就结束了——大错特错！子进程完整复制了父进程的<strong>调用栈（包括返回地址）</strong>，所以 4 个进程执行 <code>return;</code> 后会<strong>全部返回到 <code>main()</code> 里继续执行 <code>printf("bye\n");</code></strong>！因此也会输出 <strong>4 个 <code>"bye"</code></strong>！',
            ],
        ),
        example(
            "真题演算：带变量修改与 waitpid 同步的进程图全解（2024 A 卷 9 分原题）",
            r"已知每次 <code>printf</code> 后立刻清空缓冲区，请画出下方程序的进程图并列出全部合法输出序列："
            + code_block(
                r"""int main() {
    int a = 1;
    if (fork() == 0) {
        a++;
        printf("%d", a);
        printf("b");
        exit(0);
    } else {
        a--;
        printf("%d", a);
        waitpid(-1, NULL, 0);
    }
    printf("c");
    exit(0);
}""",
                "2024 A 卷 fork + waitpid 综合题",
            ),
            r'第一步分别追踪父子进程各自私有变量 <code>a</code> 的最终值（互不干扰！）；第二步找出谁调用了 <code>exit(0)</code>（子进程直接退出了，根本走不到最后的 <code>printf("c")</code>！）；第三步画出带 <code>waitpid</code> 同步箭头的 DAG 做拓扑排序！',
            [
                r"<strong>跟踪子进程（<code>fork() == 0</code> 分支）</strong>：继承副本 <code>a = 1</code> → <code>a++</code> 变为 <strong><code>2</code></strong> → 依次打印 <strong><code>2</code></strong>、<strong><code>b</code></strong> → 执行 <code>exit(0)</code> 立即终止（绝不会打印 <code>c</code>！）。",
                r"<strong>跟踪父进程（<code>else</code> 分支）</strong>：继承副本 <code>a = 1</code> → <code>a--</code> 变为 <strong><code>0</code></strong> → 打印 <strong><code>0</code></strong> → 调用 <code>waitpid(-1, NULL, 0)</code> 阻塞等待子进程终止 → 子进程结束后解除阻塞，走出 <code>if-else</code> 打印 <strong><code>c</code></strong> → <code>exit(0)</code>。",
                r"<strong>列举全部拓扑排序</strong>：约束为 <code>2 -&gt; b -&gt; c</code> 且 <code>0 -&gt; c</code>。因为 <code>c</code> 被锁死在最末尾，只需把单个字符 <code>0</code> 插入有序串 <code>2b</code> 的 3 个合法位置：<br>① <strong><code>02bc</code></strong>（父先印 0，子再印 2b，父最后印 c）；<br>② <strong><code>20bc</code></strong>（子先印 2，父插队印 0 后阻塞，子印 b 退出，父印 c）；<br>③ <strong><code>2b0c</code></strong>（子一口气印完 2b 退出，父再印 0 和 c）。<br>共 <strong>3 种</strong>可能输出！",
            ],
            r"变式思考：如果把 <code>else</code> 分支里的 <code>waitpid(-1, NULL, 0);</code> 删掉，答案会变几个？此时父进程输出 <code>0 -&gt; c</code>，子进程输出 <code>2 -&gt; b</code>，两条长度为 2 的独立链自由交错，总输出种数变为 $\binom{2+2}{2} = 6$ 种（<code>0c2b, 02cb, 02bc, 20cb, 20bc, 2b0c</code>）！",
            tag="2024 A 卷 9 分真题",
        ),
        warn(
            "fork 与信号 3 大高频失分陷阱",
            [
                r"<strong>陷阱 1：以为父子进程共享局部变量 <code>a</code></strong>。错！<code>fork()</code> 创建的是<strong>完全独立的私有地址空间副本</strong>（写时复制 COW），子进程 <code>a++</code> 绝不会改变父进程的 <code>a</code>！",
                r'<strong>陷阱 2：漏看子进程有没有 <code>exit(0)</code></strong>。如果子进程分支末尾没有 <code>exit(0)</code>，它会走出 <code>if</code> 继续执行后面的公共语句（如 <code>printf("c")</code>），输出会多出一个 <code>c</code>！',
                r"<strong>陷阱 3：混淆 <code>SIGINT</code>（Ctrl+C 终止）与 <code>SIGTSTP</code>（Ctrl+Z 暂停）</strong>。且记住 <strong>同类型待处理信号不排队</strong>——连发 5 个 <code>SIGCHLD</code> 内核的待处理位向量（pending bit vector）也只记 1 个 1，所以信号处理函数里回收子进程必须用 <code>while (waitpid(...) &gt; 0)</code> 而不是 <code>if</code>！",
            ],
        ),
        tip(
            "ECF 进程控制满分口诀",
            r"<strong>fork 一调返两回，父得子号子得零；exit、execve 成不回；变量独立图画准，waitpid 箭头锁终点；Ctrl+C 是 SIGINT，Ctrl+Z 停 SIGTSTP！</strong>",
        ),
    ),
]


# ==============================================================================
# 第 9 章（ch=6）：虚拟内存与地址翻译（压轴必考！）
# ==============================================================================

CSAPP_CH6 = [
    section(
        "csapp-ch6-s1",
        "9.1 虚拟内存三大角色与地址翻译硬件流水线（VA → TLB → 页表 → PA → Cache）",
        "压轴必考",
        intuition(
            "零基础直觉：为什么我的电脑只有 8GB 内存，却能同时打开占 15GB 内存的几十个程序而且互不打架？",
            [
                r"如果没有虚拟内存，所有程序直接读写物理内存条地址：微信写了地址 <code>0x1000</code>，浏览器也写地址 <code>0x1000</code>，两个程序瞬间把对方内存砸烂蓝屏！而且一旦程序总大小超过 8GB 物理内存条，直接打不开。",
                r"操作系统发明了计算机科学史上最伟大的抽象之一——<strong>虚拟内存（Virtual Memory, VM）</strong>！直觉极其通透：<strong>给每个进程发一套“从 0 开始、假装独占几百 TB 的假门牌号（虚拟地址 VA）”</strong>，并在 CPU 内部安插一名极速翻译官——<strong>内存管理单元（MMU）</strong>，手持每个进程专属的<strong>门牌对照本（页表 Page Table）</strong>，在每次访存的瞬间悄悄把“假门牌号 VA”翻译成内存条上的“真门牌号（物理地址 PA）”！",
                r"但翻纸质对照本（查主存里的页表）太慢了！于是 MMU 在自己脑子里背了一张<strong>高频门牌小抄（快表 TLB, Translation Lookaside Buffer）</strong>：99% 的常用虚拟页号直接 1 周期秒查出物理页号 PPN，拼上原封不动的页内偏移 VPO=PPO 得到真物理地址 PA，再拿 PA 去查 L1 高速缓存取字节——这就是华农期末 <strong>12~13 分压轴大题</strong>的完整硬件流水线！",
            ],
        ),
        principle(
            "底层机理：虚拟内存三大核心工具、地址切分全链与硬件协作步骤",
            [
                r"<strong>虚拟内存的三大角色（必背概念）</strong>：<br>① <strong>作为缓存的工具</strong>：把主存 DRAM 当作磁盘上巨大虚拟地址空间的<strong>全相联、写回</strong>缓存，按固定大小的<strong>页（Page，如 4KB）</strong>在主存与磁盘间换入换出（虚拟页分三态：未分配、已缓存、未缓存）；<br>② <strong>作为内存管理的工具</strong>：为每个进程提供统一、连续、独立的私有地址空间，极大简化链接、加载、共享库（不同进程的虚拟页指向同一物理页！）与内存分配；<br>③ <strong>作为内存保护的工具</strong>：在每个页表条目（PTE）里附加权限位（<code>SUP</code> 内核态、<code>READ</code> 读、<code>WRITE</code> 写、<code>EXEC</code> 执行），用户进程越界或写只读代码段时硬件瞬间拦截触发段错误！",
                r"<strong>重要概念辨析（2022 A 卷单选原题）</strong>：虚拟地址空间大小 $N = 2^n$ 只由 CPU 虚拟地址位数 $n$ 决定，物理内存大小 $M = 2^m$ 由实际安装的内存条决定，<strong>二者大小没有必然约束关系</strong>（通常 $N \gt M$，但也可以 $N \le M$！）。",
                r"<strong>从 VA 到 Cache 返回字节的 5 步硬件黄金流水线</strong>：<br>• <strong>第 1 步（切分虚拟地址 VA）</strong>：按页面大小 $P = 2^p$，把 $n$ 位虚拟地址切为 <strong>低 $p$ 位页内偏移 VPO</strong> 和 <strong>高 $(n-p)$ 位虚拟页号 VPN</strong>。因为虚拟页和物理页大小完全相同，所以 <strong><code>PPO = VPO</code>（原样照抄，一比特都不变！）</strong>；<br>• <strong>第 2 步（切分 VPN 查快表 TLB）</strong>：设 TLB 共有 $S_{\text{TLB}} = 2^t$ 个组，把 VPN 切成 <strong>低 $t$ 位组索引 TLBI</strong> 和 <strong>高位标记 TLBT</strong>。查 TLB 第 TLBI 组：若有条目满足 <strong><code>V = 1</code> 且 <code>Tag == TLBT</code></strong> → <strong>TLB 命中</strong>，直接读出物理页号 <strong>PPN</strong>！<br>• <strong>第 3 步（TLB 未命中则查页表）</strong>：用完整的 <strong>VPN</strong> 作下标去主存页表查第 <code>VPN</code> 个条目（PTE）：若 <strong><code>V = 1</code></strong> → <strong>不缺页</strong>，读出 <strong>PPN</strong>（并顺手填回 TLB）；若 <strong><code>V = 0</code></strong> → <strong>触发缺页异常（Page Fault）</strong>，本次硬件翻译中止，交由内核从磁盘调页！<br>• <strong>第 4 步（拼接物理地址 PA）</strong>：将得到的 <strong>PPN</strong> 放高位、<strong>PPO（= VPO）</strong> 放低位，拼成完整的 $m$ 位物理地址 <strong><code>PA = PPN || PPO</code></strong>！<br>• <strong>第 5 步（切分 PA 查 L1 Cache）</strong>：把 $m$ 位物理地址 PA 按 L1 Cache 的块大小 $B = 2^b$ 和组数 $S = 2^s$ 重新切分成 <strong>CT（高 $m-s-b$ 位）| CI（中 $s$ 位）| CO（低 $b$ 位）</strong>，查 L1 第 CI 组比对 <code>V=1</code> 与 <code>Tag == CT</code>，命中后按偏移 <strong>CO</strong> 从数据块里取出那个字节返回 CPU！",
            ],
        ),
        diagram(
            "全书皇冠：VA → VPN/VPO → TLBT/TLBI → PPN → PA → CT/CI/CO → 字节 全景图",
            r"""
                       n 位虚拟地址 (VA)
  +-------------------------------------+-------------------------+
  |         VPN (n - p 位)              |      VPO (p = log2 P)   |
  +-------------------+-----------------+------------+------------+
  |    TLBT (标记)     | TLBI (log2 S_t)|             | (原封不动!)
  +---------+---------+--------+--------+             |
            |                  |                      |
            v                  v                      |
      +----------------------------+                  |
      |   查 TLB 第 TLBI 组         |                  |
      |   匹配 V=1 且 Tag == TLBT? |                  |
      +-----+----------------+-----+                  |
            | Hit            | Miss                   |
            |                v                        |
            |       +------------------+              |
            |       | 查页表 PTE[VPN]   |              |
            |       | V=1 得PPN;V=0缺页 |              |
            |       +--------+---------+              |
            |                |                        |
            +-------+--------+                        |
                    v                                 v
            +---------------+-------------------------+
            |  PPN (m - p位)|      PPO (= VPO, p位)   |  <== m 位物理地址 (PA)
            +-------+-------+---------+---------------+
            |      CT (标记)           |  CI   |  CO   |  <== 重新按 L1 Cache 切三刀!
            +-----------+-------------+---+---+---+---+
                        |                 |       |
                        v                 v       v
                 [ 查 L1 Cache 第 CI 组 -> 验 V=1 & Tag==CT -> 按 CO 取 1 字节返回 CPU! ]
""",
            r"请把这张全景图刻在脑子里！注意最关键的转折点：<strong>PA 拼出来之后，忘记原来的 PPN/PPO 分界线，全部重新从低到高按 L1 的 CO、CI、CT 切三刀！</strong>",
        ),
        formula(
            "虚拟内存与 TLB/页表/Cache 位数全套公式（100% 考前必核对）",
            [
                r"设虚拟内存 $N = 2^n$ 字节、物理内存 $M = 2^m$ 字节、页面大小 $P = 2^p$ 字节、TLB 有 $S_{\text{TLB}}$ 组、L1 Cache 有 $S$ 组且块大小 $B = 2^b$：",
                r"$$\text{VPO} = \text{PPO} = p = \log_2 P, \qquad \text{VPN 位数} = n - p, \qquad \text{PPN 位数} = m - p$$",
                r"$$\text{页表总条目数（PTE 数）} = \frac{\text{虚拟地址空间}}{\text{页面大小}} = \frac{2^n}{2^p} = 2^{n-p}$$",
                r"$$\text{TLBI} = \log_2 S_{\text{TLB}} = \log_2\!\left(\frac{\text{TLB 总条目数}}{\text{TLB 相联度 } E_{\text{TLB}}}\right), \qquad \text{TLBT} = \text{VPN 位数} - \text{TLBI}$$",
                r"$$\text{CO} = \log_2 B, \qquad \text{CI} = \log_2 S, \qquad \text{CT} = m - \text{CI} - \text{CO}$$",
            ],
        ),
        derivation(
            "一步步核对：页表条目 PTE 数量只取决于虚拟内存还是物理内存？（2023 A 卷单选原题）",
            [
                r"真题原问：假设虚拟地址大小 $n = 16$ 位，页面大小 $P = 16\text{ KB}$，需要多少个页表条目 PTE？",
                r"<strong>思维本质</strong>：页表是一个以<strong>虚拟页号 VPN</strong> 为下标的数组 <code>PTE[0 .. 2^(n-p)-1]</code>！每一个虚拟页（无论当前在内存里还是在磁盘上，甚至未分配）都必须在单级页表里占一个固定坑位，MMU 才能做到 $O(1)$ 下标直查！",
                r"<strong>代入算术</strong>：虚拟地址空间 $= 2^{16}\text{ B} = 64\text{ KB}$；页面大小 $P = 16\text{ KB}$；故总虚拟页数（即 PTE 数量）$= \frac{64\text{ KB}}{16\text{ KB}} = \mathbf{4\text{ 个}}$！（和物理内存有多大毫无关系！）",
            ],
        ),
        example(
            "热身演算：快速算出全套地址位数（为压轴大题扫清障碍）",
            r"已知小内存系统参数（2024 A 卷压轴题参数）：虚拟内存 1MB，物理内存 64KB，页面大小 2KB；TLB 为 2 路组相联共 16 条目；L1 d-cache 为 4 路组相联、4 组、块大小 2B。求全部 9 个字段位宽：<code>n, m, VPO, VPN, PPN, TLBI, TLBT, CO, CI, CT</code>。",
            r"把所有字节容量统统先化成 <strong>$2^k$</strong>（记住锚点：$1\text{ KB} = 2^{10}, 1\text{ MB} = 2^{20}$），指数直接就是位数！",
            [
                r"<strong>虚拟与物理总位数</strong>：$1\text{ MB} = 2^{20} \Rightarrow \mathbf{n = 20}$ 位 VA；$64\text{ KB} = 2^6 \times 2^{10} = 2^{16} \Rightarrow \mathbf{m = 16}$ 位 PA。",
                r"<strong>页面划分</strong>：$P = 2\text{ KB} = 2^{11} \Rightarrow \mathbf{\text{VPO} = \text{PPO} = 11}$ 位；因此 $\mathbf{\text{VPN}} = 20 - 11 = \mathbf{9}$ 位，$\mathbf{\text{PPN}} = 16 - 11 = \mathbf{5}$ 位。",
                r"<strong>TLB 划分（切分 VPN 的 9 位！）</strong>：TLB 组数 $S_{\text{TLB}} = 16 / 2 = 8 = 2^3 \Rightarrow \mathbf{\text{TLBI} = 3}$ 位；$\mathbf{\text{TLBT}} = 9 - 3 = \mathbf{6}$ 位。",
                r"<strong>L1 Cache 划分（切分 PA 的 16 位！）</strong>：$B = 2\text{ B} = 2^1 \Rightarrow \mathbf{\text{CO} = 1}$ 位；$S = 4 = 2^2 \Rightarrow \mathbf{\text{CI} = 2}$ 位；$\mathbf{\text{CT}} = 16 - 2 - 1 = \mathbf{13}$ 位。",
            ],
            r"自检等式（考场必验 3 条）：① <code>TLBT + TLBI + VPO = 6 + 3 + 11 = 20 = n</code>（吻合！）；② <code>PPN + PPO = 5 + 11 = 16 = m</code>（吻合！）；③ <code>CT + CI + CO = 13 + 2 + 1 = 16 = m</code>（吻合！）。三条全对才能继续算地址！",
            tag="2024 A 卷位数拆解",
        ),
        warn(
            "地址翻译体系 3 大致命误区",
            [
                r"<strong>误区 1：把 <code>TLBT + TLBI</code> 当成切分整个 VA！</strong>错！TLB 缓存的是 <code>VPN -&gt; PPN</code> 映射，所以 <strong>TLBT 和 TLBI 切的是高位的 VPN（绝对不包含低位的 VPO！）</strong>！",
                r"<strong>误区 2：把 L1 Cache 的 <code>CT + CI + CO</code> 切在 VA 上！</strong>物理寻址的 L1 Cache 必须先翻译出 <strong>物理地址 PA（PPN || PPO）</strong>，再把 PA 重新按 CT/CI/CO 切开！",
                r"<strong>误区 3：错把 TLB 条目数直接取对数当 TLBI！</strong>如果题目给的是“4 路组相联共 16 条目”（2023 A 卷原题），必须先算<strong>组数 $S_{\text{TLB}} = 16 / 4 = 4$</strong>，再取对数得 $\text{TLBI} = \log_2 4 = 2$ 位！",
            ],
        ),
        tip(
            "虚拟内存翻译流水线口诀",
            r"<strong>虚址先切 VPN 与 VPO，VPO 照抄变 PPO；VPN 再切 TLBT 与 TLBI，TLB 不中查页表；PPN 拼上 PPO 成物址，重切 CT、CI、CO 查缓存！</strong>",
        ),
    ),
    section(
        "csapp-ch6-s2",
        "9.2 多级页表压缩原理、缺页异常处理全过程与动态内存分配（malloc）",
        "高频考点",
        intuition(
            "零基础直觉：为什么 64 位电脑不能用单级页表？——因为一张表就能吃光几百万 GB 内存！",
            [
                r"算一笔吓人的账：就算只是老式的 32 位系统（4GB 虚拟空间，4KB 页面），单级页表也需要 $4\text{ GB} / 4\text{ KB} = 100\text{ 万}$ 个条目，每条 4B 就是 <strong>4MB</strong>——而且是<strong>每个进程</strong>不管只用 10KB 还是 1GB 都要常驻 4MB 连续物理内存！换成 64 位（48 位 VA，4KB 页），单级页表更是高达 <strong>512 GB</strong>，连内存条都塞不下！",
                r"解法极其生活化——<strong>像书的“总目录 → 章目录 → 页码”一样分层建多级页表（Multi-Level Page Table）</strong>！如果一个程序根本没用第 2 章到第 99 章，总目录（一级页表）里直接标个“空（NULL）”，对应的二级页表<strong>连建都不用建、一字节内存都不花</strong>！只有真正用到的那几块代码/堆/栈，才按需分配二级页表，内存占用直接暴降 99.9%！",
                r"而堆区的 <strong><code>malloc / free</code> 动态内存分配器</strong>就像宿舍管理员管理一整排连体床位：有人来要 24 字节就切一块分出去，用完还回来时必须把左右相邻的空床位<strong>合并（Coalescing）</strong>，否则一排床位全碎成 4 字节小缝隙，总空位明明有 100 字节却连 1 个 16 字节大块都塞不进——这就是<strong>外部碎片</strong>！",
            ],
        ),
        principle(
            "底层机理：多级页表翻译、缺页处理五步走与堆分配器核心设计",
            [
                r"<strong>$k$ 级页表压缩的两大核心秘密</strong>：<br>① 如果一级页表中的第 $i$ 个 PTE 是空的，那么对应的整张二级页表根本<strong>无需存在</strong>（绝大多数虚拟地址空间都是未分配的）；<br>② 只有<strong>一级页表</strong>必须常驻主存，其余二级~四级页表可以像普通数据页一样按需创建，甚至换出到磁盘！翻译时把 VPN 切为 $\text{VPN}_1, \text{VPN}_2, \dots, \text{VPN}_k$ 逐级索引，最终拿到 PPN（配合 TLB 命中时依然只需 1 周期！）。",
                r"<strong>缺页异常（Page Fault）硬件与内核协同 5 步全流程</strong>：<br>① 处理器生成虚拟地址 VA 送 MMU；<br>② MMU 查页表（PTE），发现该虚拟页<strong>有效位 $V = 0$</strong>，触发<strong>缺页故障异常</strong>，控制权转交操作系统内核缺页处理程序；<br>③ 内核先检查地址合法性与访问权限（若非法越界或写只读页，立刻发送 <code>SIGSEGV</code> 段错误终止进程！）；<br>④ 合法缺页时，内核在物理内存中选定一个<strong>牺牲页（Victim Page）</strong>（若牺牲页脏位=1，先写回磁盘），再把所需新页面从磁盘读入该物理页帧，并更新页表（新 PTE 置 $V=1$、填新 PPN）；<br>⑤ 缺页处理程序返回原进程，CPU <strong>重新执行刚才引起缺页的那条指令</strong>！这一次 MMU 顺畅命中！",
                r"<strong>动态内存分配器（<code>malloc</code> / <code>free</code>）四大核心机制</strong>：<br>• <strong>内部碎片 vs 外部碎片</strong>：<strong>内部碎片</strong>指已分配块内部因对齐填充或头部开销浪费的空间（只取决于先前请求模式，易量化）；<strong>外部碎片</strong>指空闲内存总量足够，但分散成太多不连续小块，无法满足一次大块请求（取决于未来请求模式，最难消除）；<br>• <strong>隐式空闲链表（Implicit Free List）</strong>：每个块带 4 字节头部（高 29 位存 8 字节对齐后的块大小，最低 3 位借用 1 位存<strong>已分配位 a=1/0</strong>），顺着当前块大小相加就能跳到下一个块；<br>• <strong>放置策略对比</strong>：<strong>首次适配（First Fit）</strong>从头找第一个够大的块（头部易留小碎片）；<strong>下一次适配（Next Fit）</strong>从上次停下的地方接着找（快但利用率略低）；<strong>最佳适配（Best Fit）</strong>扫全表找最贴合的最小空闲块（利用率高但慢）；<br>• <strong>边界标记合并（Boundary Tags）</strong>：为了在 <code>free(p)</code> 时用 <strong>$O(1)$ 时间</strong>立刻检查并合并<strong>前一个相邻空闲块</strong>，Knuth 天才地在每个块尾部加了一份与头部一模一样的<strong>脚部（Footer）</strong>，往回退 4 字节就能瞬间知道前一块是否空闲及有多大！",
            ],
        ),
        diagram(
            "带边界标记（Header + Footer）的堆内存块结构与四种合并情形",
            r"""
单个堆块格式 (x86 8字节对齐，大小必为8的倍数，低3位恒为0，借最低位作分配标志 a):
  +-----------------------------------+-------+
  |       块总大小 (含头脚, 高29位)    | 0 0 a |  <-- 头部 Header (4B)
  +-----------------------------------+-------+
  |           有效载荷 Payload                |  <-- malloc() 返回此指针 p!
  |           (+ 可选对齐填充 Padding)         |
  +-----------------------------------+-------+
  |       块总大小 (与头部完全相同)    | 0 0 a |  <-- 脚部 Footer (4B，支持 O(1) 向前合并!)
  +-----------------------------------+-------+

free(p) 时的 4 种邻块合并情况:
  情况1: [已用] [刚释放] [已用]  --> 无法合并，仅置当前头脚 a=0
  情况2: [已用] [刚释放] [空闲]  --> 与后块合并（看当前块之后紧接的 Header）
  情况3: [空闲] [刚释放] [已用]  --> 与前块合并（往回看 4B 读前块的 Footer!）
  情况4: [空闲] [刚释放] [空闲]  --> 前中后三块合体成一个超大空闲块!
""",
            r"工程小优化：只有<strong>空闲块</strong>才真正需要脚部 Footer（因为合并时只需要查前一块是不是空闲）；若在当前块头部多借 1 位记录“前一块是否已分配”，已分配块就能省掉 4 字节脚部，大幅减少小对象的内部碎片！",
        ),
        formula(
            "多级页表寻址拆分与块对齐大小计算",
            [
                r"1. $k$ 级页表将虚拟页号 VPN 拆为 $k$ 段：$\text{VPN} = \text{VPN}_1 \parallel \text{VPN}_2 \parallel \dots \parallel \text{VPN}_k$（例如 x86-64 48 位 VA 采用 4 级页表：<code>9 + 9 + 9 + 9 + 12(VPO) = 48</code> 位，每级页表正好 $2^9 = 512$ 项 $\times 8\text{ B} = 4\text{ KB}$，严丝合缝塞满 1 个物理页！）。",
                r"2. 带 4B 头 + 4B 脚、按 8B 双字对齐的最小块大小：若请求 $r$ 字节载荷，实际分配块大小为：",
                r"$$\text{BlockSize}(r) = 8 \times \left\lceil \frac{r + 8}{8} \right\rceil$$",
            ],
        ),
        derivation(
            "一步步推导：为何 x86-64 的 4 级页表刚好是 9+9+9+9+12 = 48 位？",
            [
                r"x86-64 页面大小 $P = 4\text{ KB} = 2^{12}\text{ B}$，故页内偏移 $\text{VPO} = 12$ 位。",
                r"每个页表条目 PTE 占 <strong>8 字节（64 位）</strong>，为了不浪费空间，让每一级的一整张小页表恰好塞满 <strong>1 个 4KB 物理页</strong>！那么每张小页表能装多少个 PTE？$\frac{4096\text{ B}}{8\text{ B}} = 512 = 2^9$ 个！",
                r"因此每一级索引刚好需要 <strong>9 位</strong>！4 级加起来 $9 \times 4 = 36$ 位 VPN，再加上 12 位 VPO，恰好构成当前主流 x86-64 处理器标准的 <strong>48 位虚拟地址（256 TB 地址空间）</strong>！每个数字严丝合缝，堪称艺术品。",
            ],
        ),
        example(
            "经典辨析：缺页异常 vs 段错误（2024 A 卷单选原题精讲）",
            r"假设 MMU 在翻译虚拟地址 <code>A</code> 时发现页表条目有效位 <code>V = 0</code> 触发了缺页异常，以下四种后续行为中，哪一种<strong>绝对不可能</strong>发生？<br>A. 操作系统从磁盘加载对应页面到物理内存，更新页表并重新执行原指令<br>B. 若内存已满，内核先将某个已修改的牺牲页写回磁盘，再调入新页<br>C. 处理器忽略本次缺页，直接跳过当前指令继续执行下一条指令<br>D. 操作系统检查发现地址 <code>A</code> 属于非法越界区域，向进程发送 <code>SIGSEGV</code> 终止进程",
            r"抓住核心因果链：缺页异常发生后只有两大合法结局——<strong>① 合法缺页：调页（可能伴随写回牺牲页）→ 更新页表 → 重执原指令</strong>；<strong>② 非法访问：发 <code>SIGSEGV</code> 杀进程</strong>！绝不存在“假装没看见跳过这条指令”！",
            [
                r"<strong>核查 A</strong>：标准合法缺页恢复流程，完全正确；",
                r"<strong>核查 B</strong>：物理内存无空闲页帧时，按替换算法选牺牲页（脏页先写回磁盘）再调入新页，完全正确；",
                r"<strong>核查 D</strong>：若地址 <code>A</code> 不在进程的合法虚拟内存区域（<code>vm_area_struct</code>）内或权限不符，内核发 <code>SIGSEGV</code> 段错误杀死进程，完全正确；",
                r"<strong>锁定错误项 C</strong>：缺页意味着当前访存指令根本没完成，<strong>绝不可能忽略并跳过该指令</strong>！故选 <strong>C</strong>。",
            ],
            r"关联记忆：如果某页面刚被换入内存且程序只读不写，当以后它被选为牺牲页时，因为脏位 <code>Dirty = 0</code>，直接丢弃覆盖即可，<strong>无需写回磁盘</strong>！",
            tag="2024 A 卷原题",
        ),
        warn(
            "多级页表与 malloc 常见易错点",
            [
                r"<strong>易错 1：认为多级页表比单级页表“访问更快”</strong>。错！多级页表是为了<strong>极大压缩页表占用的物理内存空间</strong>，单看页表遍历其实从 1 次访存变成了 $k$ 次访存；真正提速靠的是 <strong>TLB 快表</strong>！",
                r"<strong>易错 2：混淆 C 语言 <code>malloc</code> 常见内存 Bug</strong>：① <strong>内存泄漏（Memory Leak）</strong>：只 <code>malloc</code> 不 <code>free</code>；② <strong>悬空指针/释放后使用（Use-After-Free）</strong>；③ <strong>双重释放（Double Free）</strong>破坏空闲链表；④ <strong>返回栈局部变量地址</strong>（函数返回后栈帧被覆写）。",
                r"<strong>易错 3：C 语言虚拟内存布局顺序</strong>（从低地址到高地址）：代码段 <code>.text</code> → 已初始化数据 <code>.data</code> → <code>.bss</code> → <strong>堆（向高地址增长）</strong> → 共享库映射区 → <strong>用户栈（向低地址增长）</strong> → 内核虚拟内存。",
            ],
        ),
        tip(
            "多级页表与缺页速记口诀",
            r"<strong>多级页表省内存，未用分支空不建；缺页先查合不法，非法段错 SIGSEGV；合法调页改页表，归来重执当前条；堆靠边界脚合并，内碎对齐外碎散！</strong>",
        ),
    ),
    section(
        "csapp-ch6-s3",
        "9.3 压轴大题实战：TLB + 页表 + L1 Cache 逐位端到端翻译满分解法",
        "13分压轴必拿",
        intuition(
            "零基础直觉：为什么 90% 的同学这道 13 分压轴大题只丢在“算错 1 个二进制位”？",
            [
                r"翻开华农 2021、2022、2023、2024 连续四年的期末 A 卷，最后一道 <strong>12~13 分的绝对压轴大题</strong>几乎一模一样：给你一套虚拟内存 + TLB + 页表 + L1 Cache 的表项，再丢给你一个十六进制虚拟地址（比如 2024 年的 <code>0x04B8D</code> 或 2023 年的 <code>0x0AD4</code>），让你一步步填表回答 <code>VPN / VPO / TLBI / TLBT / TLB命中? / 缺页? / PPN / PPO / CO / CI / CT / Cache命中? / 返回字节值</code>！",
                r"这道题没有任何超纲思维难度，全是<strong>纯机械流水线送分题</strong>！但为什么考场上丢分惨重？因为很多人喜欢<strong>偷懒直接用十六进制心算切位</strong>——只要页面大小不是 16 的幂（例如 2024 年的 <code>VPO = 11 位</code>、<code>TLBI = 3 位</code>、<code>CO = 1 位</code>、<code>CI = 2 位</code>），切刀根本不在 4 位十六进制边界上，心算十有八九切偏 1 位，导致后面 8 个空连环雪崩！",
                r"所以本讲只教你一招<strong>“五步零错位二进制展开切刀法”</strong>：老老实实把 20 位二进制横着排开画竖线切刀，再用 <strong>4 位一组右对齐</strong>转回十六进制——100% 拿满这 13 分！",
            ],
        ),
        principle(
            "考场标准作业程序（SOP）：五步零错位二进制切分法",
            [
                r"<strong>第 1 步（先算位数并三式自检）</strong>：从题干容量算出 <code>n, m, VPO(p), VPN(n-p), PPN(m-p), TLBI, TLBT, CO, CI, CT</code>，立刻验证 <code>TLBT+TLBI+VPO == n</code>、<code>PPN+PPO == m</code>、<code>CT+CI+CO == m</code>。",
                r"<strong>第 2 步（虚拟地址全展开，从右往左画两把竖刀）</strong>：将虚拟地址 VA 按 4 位十六进制展开为精确的 <strong>$n$ 位二进制</strong>（高位不足补 0，超过截断！）。<strong>从最右边（第 0 位）开始</strong>：先数 <code>VPO</code> 位画第 1 把大刀（右边是 VPO，左边是 VPN）；再在 VPN 内部从右数 <code>TLBI</code> 位画第 2 把刀（右边是 TLBI，左边是 TLBT）。各段<strong>独立从右往左 4 位分节</strong>转十六进制！",
                r"<strong>第 3 步（先查 TLB，未中再查页表得 PPN）</strong>：<br>• 拿 <code>TLBI</code> 找到 TLB 对应组，在组内所有路中寻找 <code>V = 1</code> 且 <code>Tag == TLBT</code>：找到即 <strong>TLB 命中 = 是，缺页 = 否</strong>，抄出 <code>PPN</code>；<br>• 没找到（或对应项 <code>V = 0</code>！）即 <strong>TLB 命中 = 否</strong>，改用完整 <code>VPN</code> 查页表：若 <code>V = 1</code> 则 <strong>缺页 = 否</strong>，抄出 <code>PPN</code>；若 <code>V = 0</code> 则 <strong>缺页 = 是</strong>（翻译到此终止，后面的物理地址和 Cache 全部填“无/不适用”！）。",
                r"<strong>第 4 步（重新拼接 $m$ 位物理地址 PA 二进制串）</strong>：把查到的 <code>PPN</code> 写成精确的 <strong>$(m-p)$ 位二进制</strong>（高位不足务必补 0！），后面紧贴刚才的 <code>p</code> 位二进制 <code>VPO(=PPO)</code>，拼成一条完整无断层的 <strong>$m$ 位二进制串 PA</strong>！",
                r"<strong>第 5 步（对 PA 从右往左重新画两把竖刀查 L1 Cache）</strong>：彻底忘掉刚才的 PPN/PPO 分界！对这条 $m$ 位 PA <strong>从最右边</strong>数 <code>CO</code> 位画刀，再向左数 <code>CI</code> 位画刀，剩下的全归 <code>CT</code>！各自 <strong>从右往左 4 位分节</strong>转十六进制，查 L1 第 <code>CI</code> 组里 <code>V = 1</code> 且 <code>Tag == CT</code> 的缓存行，按 <code>CO</code> 偏移读出字节 <code>B[CO]</code> 交卷！",
            ],
        ),
        diagram(
            "2024 A 卷 13 分压轴真题：VA = 0x04B8D 逐位二进制切刀实景演练图",
            r"""
[步骤2: 20位 VA = 0x04B8D 展开并切刀 (TLBT=6 | TLBI=3 | VPO=11)]
位号:  19 18 17 16 | 15 14 13 12 | 11 10  9  8 |  7  6  5  4 |  3  2  1  0
原码:   0  0  0  0    0  1  0  0    1  0  1  1    1  0  0  0    1  1  0  1
切刀:  |<----- TLBT(6) ----->|<TLBI>|<------------- VPO (11) ------------->|
       | 0  0  0  0  0  1    | 0 0 1| 0  1  1    1  0  0  0    1  1  0  1  |
转Hex:    00_0001 = 0x01      001=0x1     011(3)     1000(8)      1101(D)
       |<-------- VPN (9) --------->|          VPO = 0x38D (= PPO)
        0_0000_1001 = 0x09

[步骤3: 查表]
  • TLB 组 0x1: (Tag=03,V=1), (Tag=02,V=0) --> 无 Tag=0x01 --> TLB 命中: 否!
  • 页表 PTE[0x09]: V=1, PPN=0x06          --> 缺页: 否! 得 PPN = 0x06 (5位: 00110)

[步骤4 & 5: 拼接 16位 PA = PPN(5位) || PPO(11位)，再按 CT=13 | CI=2 | CO=1 重切!]
位号:  15 14 13 12  11 | 10  9  8  7  6  5  4  3  2  1  0
原码:   0  0  1  1   0 |  0  1  1  1  0  0  0  1  1  0  1   ==> PA = 0011_0011_1000_1101 = 0x338D
切刀:  |<------------------ CT (13位) ---------------->|CI |CO|
       | 0 | 0  1  1  0 | 0  1  1  1 | 0  0  0  1 | 1  0 | 1 |
转Hex:   0     0110(6)     0111(7)      0001(1)     10=2  1=1
       ==> CT = 0x0671,  CI = 0x2 (组2),  CO = 0x1 (字节 B1)!

[查 L1 Cache 组 2]
  组2包含: (Tag=1671, V=1, B0=15, B1=A7), (Tag=0671, V=1, B0=25, B1=AA), ...
  匹配 Tag=0x0671 且 V=1 --> 缓存命中: 是!  取偏移 CO=1 (B1) --> 返回字节: 0xAA!
""",
            r"细品上面 <code>CT = 0x0671</code> 的转法：13 位二进制 <code>0 0110 0111 0001</code> 一定要<strong>从最右边开始每 4 位一划</strong>（<code>0 | 0110 | 0111 | 0001</code>），才能零失误读出 <code>0x0671</code>！如果你从左往右划，就会惨烈地划成错误数值！",
        ),
        formula(
            "任意 $k$ 位二进制串转十六进制的唯一防错铁律",
            [
                r"设切出某字段共 $k$ 位二进制 $b_{k-1}\dots b_1 b_0$，转换十六进制时<strong>永远从低位 $b_0$（最右侧）向左每 4 位分一组，最左侧不足 4 位在最高位补 0</strong>！",
                r"$$\text{例：13 位 } \texttt{0011001110001}_2 = \texttt{0000}\_\texttt{0110}\_\texttt{0111}\_\texttt{0001}_2 = \texttt{0x0671}$$",
            ],
        ),
        derivation(
            "双路径演练：如果题目考 2 个地址（一个 TLB 命中、一个 TLB 未命中），怎么秒解？（2023 A 卷 12 分原题）",
            [
                r"2023 A 卷综合题 4 参数：虚拟内存 16KB（14 位 VA）、物理内存 4KB（12 位 PA）、页面 64B（<code>VPO=6</code>，<code>VPN=8</code>，<code>PPN=6</code>）、TLB 为 4 路组相联共 16 条目（4 组，<code>TLBI=2</code>，<code>TLBT=6</code>）。<br>已知：TLB 组 3 含 <code>(Tag=0A, PPN=34, V=1)</code>；TLB 组 0 含 <code>(Tag=00, PPN=—, V=0)</code>；页表 <code>VPN=0x00 -&gt; PPN=0x28, V=1</code>。",
                r"<strong>地址 1：<code>VA = 0x0AD4</code>（14 位展开）</strong>：<br>16 位 <code>0000 1010 1101 0100</code> 取低 14 位 → <code>001010 | 11 | 010100</code>。<br>• <code>TLBT = 001010 = 0x0A</code>，<code>TLBI = 11 = 3</code>，<code>VPO = 010100 = 0x14</code>。<br>• 查 TLB 组 3：找到 <code>Tag=0x0A, V=1</code> → <strong>TLB 命中：是！缺页：否！</strong>得 <code>PPN = 0x34 = 110100</code>。<br>• 拼 12 位 PA：<code>110100 || 010100 = 1101 0001 0100 = 0xD14</code>！",
                r"<strong>地址 2：<code>VA = 0x0020</code>（14 位展开）</strong>：<br>低 14 位 → <code>000000 | 00 | 100000</code>。<br>• <code>TLBT = 0x00</code>，<code>TLBI = 0</code>，<code>VPN = 0x00</code>，<code>VPO = 100000 = 0x20</code>。<br>• 查 TLB 组 0：虽然有 <code>Tag=00</code>，但它的 <strong><code>V = 0</code>（无效！）</strong> → <strong>TLB 命中：否！</strong><br>• 查页表 <code>VPN = 0x00</code>：<code>V = 1, PPN = 0x28 = 101000</code> → <strong>缺页：否！</strong><br>• 拼 12 位 PA：<code>101000 || 100000 = 1010 0010 0000 = 0xA20</code>！",
            ],
        ),
        example(
            "真题完整答题模板：2024 A 卷 13 分压轴题规范卷面写法",
            r"按 2024 A 卷综合题 3 条件（20 位 VA <code>0x04B8D</code>，16 位 PA，页大小 2KB，TLB 8 组 2 路，L1 4 组 4 路块 2B；TLB 组 1 含 <code>(03, 02, V=1)</code> 与 <code>(02, —, V=0)</code>；页表 <code>VPN=0x09 -&gt; PPN=0x06, V=1</code>；L1 组 2 含 <code>(Tag=1671, V=1, B0=15, B1=A7)</code> 与 <code>(Tag=0671, V=1, B0=25, B1=AA)</code>），按阅卷采分点写出标准答案。",
            r"把答案分（1）虚拟地址翻译表与（2）物理地址及 L1 缓存表两段工整列清，每一项都标出十六进制前缀 <code>0x</code>，让阅卷老师 5 秒给满 13 分！",
            [
                r"<strong>（1）地址翻译结果</strong>（<code>0x04B8D = 0000 0100 1011 1000 1101</code>，VPO=11 位，VPN=9 位，TLBI=3 位，TLBT=6 位）：<br>• <code>VPO</code> = <code>011 1000 1101</code> = <strong><code>0x38D</code></strong>；<br>• <code>VPN</code> = <code>0000 0100 1</code> = <strong><code>0x09</code></strong>；<br>• <code>TLBI</code> = <code>001</code> = <strong><code>0x1</code></strong>（组 1）；<br>• <code>TLBT</code> = <code>000001</code> = <strong><code>0x01</code></strong>；<br>• <strong>TLB 命中</strong>：<strong>否</strong>（TLB 组 1 中无 <code>Tag=0x01</code> 的有效项）；<br>• <strong>缺页</strong>：<strong>否</strong>（页表 <code>VPN=0x09</code> 对应 <code>V=1</code>）；<br>• <code>PPN</code> = <strong><code>0x06</code></strong>；<code>PPO</code> = <code>VPO</code> = <strong><code>0x38D</code></strong>。",
                r"<strong>（2）物理地址与 L1 Cache 访问结果</strong>（16 位 PA = <code>00110 || 011 1000 1101</code> = <code>0011 0011 1000 1101</code> = <strong><code>0x338D</code></strong>；CO=1 位，CI=2 位，CT=13 位）：<br>• <code>CO</code> = <code>1</code> = <strong><code>0x1</code></strong>；<br>• <code>CI</code> = <code>10</code> = <strong><code>0x2</code></strong>（组 2）；<br>• <code>CT</code> = <code>0 0110 0111 0001</code> = <strong><code>0x0671</code></strong>；<br>• <strong>Cache 命中</strong>：<strong>是</strong>（L1 组 2 中存在 <code>Tag=0x0671</code> 且 <code>V=1</code> 的缓存行）；<br>• <strong>返回的字节值</strong>：取该行偏移 <code>CO = 1</code>（即 <code>B1</code>）处字节 = <strong><code>0xAA</code></strong>。",
            ],
            r"细心看 L1 组 2 里的干扰项 <code>Tag=1671, B1=A7</code>！如果你拼接 PPN 时不小心多补或漏补一位，或者转十六进制从左往右划错了，就极容易掉进 <code>0x1671</code> 的陷阱里选错 <code>0xA7</code>！二进制右对齐 4 位分节法就是防这个坑的护身符！",
            tag="2024 A 卷 13 分压轴",
        ),
        warn(
            "压轴大题考场交卷前必查 4 项自检清单",
            [
                r"<strong>自检 1：看清楚 <code>V</code>（有效位）！</strong>哪怕 <code>Tag</code> 完全对得上，只要 <code>V = 0</code>，照样是<strong>未命中 / 缺页</strong>（2023 A 卷 <code>0x0020</code> 就在这里挖了坑）！",
                r"<strong>自检 2：二进制转十六进制必须从右往左 4 位分节！</strong>特别是 <code>VPN</code>（9 位）、<code>VPO</code>（11 位）、<code>CT</code>（13 位）这种非 4 的倍数的字段！",
                r"<strong>自检 3：拼接 PA 时 PPN 位数不能少写前导 0！</strong>例如 5 位 <code>PPN = 0x06</code> 必须写成 <strong><code>00110</code></strong>（5 位），绝不能偷懒写成 <code>110</code>（3 位），否则拼出来的 PA 位数直接崩塌！",
                r"<strong>自检 4：看清偏移下标是从 <code>B0</code> 开始的！</strong><code>CO = 0</code> 取 <code>B0</code>，<code>CO = 1</code> 取 <code>B1</code>，以此类推。",
            ],
        ),
        tip(
            "13 分压轴题考场零失误口诀",
            r"<strong>先算位宽三式验，二进展开右起切；TLB 查组先看 V，不中页表再寻 PPN；PPN 补足前导零，紧拼 PPO 成真址；忘掉页界重切三，右起四位稳拿分！</strong>",
        ),
    ),
]
