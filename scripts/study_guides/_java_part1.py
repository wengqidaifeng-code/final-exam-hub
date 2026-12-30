# -*- coding: utf-8 -*-
"""
OOP-Java Study Guide — Part 1: Chapters 1, 2, 3 (ch = 0, 1, 2)
融合尚硅谷（宋红康）+ 黑马程序员 Java 零基础精讲与 JVM 内存三区图解教学法。
覆盖第 1 章概述、第 2 章语言基础（8 大类型、溢出回绕、运算符、String 常量池）与第 3 章流程控制与数组。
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
    """Safe inline <code> tag with automatic HTML escaping (&, <, >) and KaTeX $ protection."""
    return f"<code>{esc_code(text)}</code>"


# ==============================================================================
# 第 1 章（ch=0）：Java 语言概述
# ==============================================================================

JAVA_CH0 = [
    section(
        "java-ch0-s1",
        "1.1 JDK / JRE / JVM 三层架构与跨平台原理",
        "必考概念",
        intuition(
            "零基础直觉：为什么一份 Java 代码“一次编译，到处运行”，而 C 语言换个系统就要重新编译？",
            [
                r"把 Windows、macOS、Linux 想象成说三种不同方言（各自 CPU 指令集与系统调用不同）的三个国家。C 语言是<strong>直接把源码翻译成当地土话（本地机器码 <code>.exe</code>）</strong>，所以 Windows 编出来的 <code>.exe</code> 拿到 Linux 上直接懵圈打不开。",
                r"Java 的发明者用了计算机科学最经典的一招——<strong>加一层中间翻译官</strong>！第一步，你用 <code>javac</code> 把 <code>.java</code> 源码编译成一份全世界通用的“世界语剧本”——<strong>字节码（<code>.class</code> 文件）</strong>；第二步，在 Windows、Linux、macOS 上分别安装当地专属的<strong>同声传译员——Java 虚拟机（JVM）</strong>！不管走到哪台电脑，只要把同一份 <code>.class</code> 交给当地的 JVM，它就现场翻译给本地操作系统执行！",
                r"因此千万别被绕晕：<strong>跨平台的是 Java 字节码程序，而 JVM 本身是分平台的（不跨平台！）</strong>——就像同一本英语剧本可以在中日法三国演，是因为各国配了各自的翻译员！",
            ],
        ),
        principle(
            "底层机理：JDK / JRE / JVM 包含关系、Java 执行两阶段与多线程常识",
            [
                r"<strong>三层俄罗斯套娃架构（从大到小严格包含）</strong>：<br>• <strong>JDK（Java Development Kit，开发工具包）</strong> = <strong>JRE + 开发工具</strong>（<code>javac</code> 编译器、<code>java</code> 运行器、<code>javadoc</code>、<code>jdb</code> 调试器等）——写代码的程序员必须装 JDK；<br>• <strong>JRE（Java Runtime Environment，运行环境）</strong> = <strong>JVM + 核心类库</strong>（如 <code>java.lang</code>、<code>java.util</code>、<code>java.io</code>）——普通用户只需运行 Java 程序装 JRE 即可；<br>• <strong>JVM（Java Virtual Machine，虚拟机）</strong>：负责把 <code>.class</code> 字节码加载进内存（类加载器）、做安全校验、用<strong>解释器 + JIT 即时编译器</strong>执行代码，并自动执行<strong>垃圾回收（GC, Garbage Collection）</strong>，让程序员摆脱 C/C++ 手动 <code>free()</code> 的内存泄漏噩梦！",
                r"<strong>Java 程序生命周期两步走</strong>：<br>① <strong>编译期（Compile Time）</strong>：执行 <code>javac Hello.java</code>，检查语法错误并生成与平台无关的字节码 <code>Hello.class</code>；<br>② <strong>运行期（Runtime）</strong>：执行 <code>java Hello</code>（注意<strong>绝对不要加 <code>.class</code> 后缀！</strong>），JVM 加载类、在方法区存类元信息，从 <code>main</code> 方法压栈开跑！",
                r"<strong>JVM 内存三大核心区（贯穿全书的“三区图解法”预告）</strong>：<br>• <strong>方法区（Method Area / 元空间 Metaspace）</strong>：存放类结构、方法字节码、<code>static</code> 静态变量与运行时常量池；<br>• <strong>虚拟机栈（JVM Stack）</strong>：每个线程独享，每调用一个方法就压入一个<strong>栈帧</strong>（存局部变量与对象引用地址），方法结束自动弹栈销毁；<br>• <strong>堆（Heap）</strong>：所有线程共享，凡是 <code>new</code> 出来的对象实体与数组本体全部住在这里，由 GC 自动回收！",
                r"<strong>考纲高频补充：Java 线程启动状态（2023 A 卷单选原题！）</strong>：调用线程对象的 <code>t.start()</code> 方法后，该线程并不会立刻抢到 CPU 开始跑，而是进入<strong>就绪（Runnable）状态</strong>，排队等待操作系统线程调度器分配 CPU 时间片！且直接调用 <code>t.run()</code> 只是普通同步方法调用，<strong>根本不会开启新线程</strong>！",
            ],
        ),
        diagram(
            "JDK / JRE / JVM 包含关系与“一次编译，到处运行”全流程图",
            r"""
+---------------------------------------------------------------+
|  JDK (Java 开发工具包)                                         |
|  +-------------------------+  +-----------------------------+ |
|  | 开发工具: javac, java,   |  | JRE (Java 运行环境)          | |
|  | javadoc, javap, jar...  |  | +-----------+ +-----------+ | |
|  +-------------------------+  | | 核心类库   | |   JVM     | | |
|                               | | lang/util | | 类加载/GC | | |
|                               | +-----------+ +-----------+ | |
|                               +-----------------------------+ |
+---------------------------------------------------------------+

[跨平台流水线]
  Hello.java ──(javac 编译)──> Hello.class (统一字节码, 与平台无关!)
                                   |
            +----------------------+----------------------+
            v                      v                      v
     [Windows 版 JVM]       [Linux 版 JVM]         [macOS 版 JVM]
            |                      |                      |
            v                      v                      v
       Windows 机器码          Linux 机器码           macOS 机器码
""",
            r"一句话抓本质：<strong>字节码统一，JVM 分平台</strong>；Java 既是编译型（先编译为 <code>.class</code>）又是解释型（JVM 边解释边 JIT 编译执行）的混合语言。",
        ),
        table(
            ["层级 / 工具", "英文全称", "核心组成与职责", "适用人群与典型命令"],
            [
                ["<strong>JDK</strong>", "Java Development Kit", "JRE + 编译器/调试器等开发工具", "开发者；<code>javac App.java</code> 编译"],
                ["<strong>JRE</strong>", "Java Runtime Environment", "JVM + Java 标准核心类库（<code>rt.jar</code> / 模块）", "仅运行程序者；<code>java App</code> 启动"],
                ["<strong>JVM</strong>", "Java Virtual Machine", "加载 <code>.class</code>、管理三区内存、执行字节码、自动 GC", "按操作系统区分版本（不跨平台）"],
                ["<strong>字节码</strong>", "Bytecode (<code>.class</code>)", "面向 JVM 的中间指令集，与硬件 OS 无关", "跨平台的真正基石"],
            ],
        ),
        formula(
            "三层架构严格包含关系式",
            [
                r"$$\text{JVM} \subsetneq \text{JRE} = (\text{JVM} + \text{核心类库}) \subsetneq \text{JDK} = (\text{JRE} + \text{开发工具集})$$",
            ],
        ),
        derivation(
            "一步步追踪：从敲下 javac 到屏幕打印 Hello World，JVM 后台干了哪 4 件事？",
            [
                r"<strong>第 1 步（编译检查）</strong>：<code>javac Main.java</code> 扫描词法、语法、静态类型（如泛型检查、必检异常检查），全部合法后生成 <code>Main.class</code> 二进制字节码。",
                r"<strong>第 2 步（类加载）</strong>：执行 <code>java Main</code> 后，JVM 的类加载子系统把 <code>Main.class</code> 读入<strong>方法区</strong>，校验字节码安全性，并初始化静态字段。",
                r"<strong>第 3 步（主线程压栈）</strong>：JVM 创建主线程，在<strong>虚拟机栈</strong>中为 <code>public static void main(String[] args)</code> 压入第一个栈帧。",
                r"<strong>第 4 步（执行与回收）</strong>：执行引擎解释（对高频热点代码触发 JIT 编译为本地机器码）打印输出；若在堆上 <code>new</code> 了对象且不再被任何引用指向，后台 GC 线程会在合适时机自动回收其内存。",
            ],
        ),
        example(
            "真题演练：JDK/JVM 架构与线程启动状态综合辨析（含 2023 A 卷原题）",
            r"判断以下 4 个关于 Java 平台与线程的说法，指出唯一正确的一项并逐项排错：<br>"
            + r"A. JVM 本身是跨平台的，同一个 JVM 安装包可直接运行在 Windows 和 Linux 上<br>"
            + r"B. 运行 <code>Hello.class</code> 时在命令行输入 <code>java Hello.class</code><br>"
            + r"C. 调用线程对象 <code>t.start()</code> 后，线程进入<strong>就绪（Runnable）状态</strong>等待调度器分配 CPU<br>"
            + r"D. Java 只要实现了 <code>Runnable</code> 接口并调用 <code>run()</code> 方法就会自动启动一个新线程",
            r"紧扣两个铁律：① 跨平台的是 <code>.class</code> 不是 JVM；② 启动线程必须用 <code>start()</code>，且进的是<strong>就绪态</strong>不是立刻运行态！",
            [
                r"<strong>排除 A</strong>：JVM 负责对接底层操作系统，每个 OS 必须安装自己专属的 JVM（Windows 版、Linux 版各不相同），所以 <strong>JVM 本身不跨平台</strong>。",
                r"<strong>排除 B</strong>：<code>java</code> 命令接收的是<strong>全限定类名</strong>而不是文件名，正确命令是 <code>java Hello</code>（加 <code>.class</code> 会把 <code>Hello</code> 当包名去寻找 <code>Hello/class</code> 导致 <code>ClassNotFoundException</code>！）。",
                r"<strong>排除 D</strong>：直接调用 <code>run()</code> 只是普通方法在当前线程顺序执行，必须把 <code>Runnable</code> 交给 <code>new Thread(r).start()</code> 才能真正创建新线程。",
                r"<strong>锁定正解 C</strong>：调用 <code>start()</code> 只是把线程交给操作系统调度队列进入<strong>就绪状态</strong>，何时获得 CPU 取决于调度器，完全正确（2023 A 卷原题结论）！",
            ],
            r"加餐记忆：如果把类放进了 <code>package prog.p01;</code> 包里，运行时必须退到包根目录执行全限定类名：<code>java prog.p01.Main</code>！",
            tag="2023 A 卷真题",
        ),
        warn(
            "第 1.1 节高频易错避坑",
            [
                r"<strong>避坑 1：把 JRE 和 JVM 混为一谈</strong>。JVM 是空壳执行引擎，没有 <code>String</code>、<code>System</code> 等核心类库根本跑不了任何程序，<strong>JVM + 核心类库 = JRE</strong>！",
                r"<strong>避坑 2：以为 Java 的 GC 能杜绝一切内存溢出（OOM）</strong>。错！如果程序不断往全局 <code>static List</code> 里塞对象且永不移除，它们一直保持强引用，GC 无权回收，照样会抛出 <code>OutOfMemoryError</code>！",
            ],
        ),
        tip(
            "尚硅谷名师开篇口诀",
            r"<strong>JDK 包 JRE，JRE 包 JVM；字节码跨平台，JVM 分系统；javac 编带后缀，java 跑去后缀；线程 start 进就绪，直接 run 变单行！</strong>",
        ),
    ),
    section(
        "java-ch0-s2",
        "1.2 源文件命名规则、包结构与 main 方法签名",
        "高频易错",
        intuition(
            "零基础直觉：为什么一个 .java 文件里只能有一个 public 类，而且必须和文件名长得一模一样？",
            [
                r"想象一栋图书馆，每个书架按书名编号摆放。当 <code>A.java</code> 里用到了外部类 <code>Student</code> 时，<code>javac</code> 编译器需要第一时间在硬盘上找到 <code>Student</code> 的源码。如果允许一个叫 <code>Test.java</code> 的文件里藏着 5 个 <code>public</code> 类，编译器就得把文件夹里所有几千个 <code>.java</code> 文件全打开扫一遍才知道 <code>Student</code> 躲在哪！",
                r"为了实现 <strong>$O(1)$ 瞬间定位外部公开类</strong>，Java 语言规范定下死规矩：<strong>一个 <code>.java</code> 源文件里至多只能有 1 个 <code>public</code> 顶层类型（类/接口/枚举），且源文件名必须与这个 <code>public</code> 类型名（含大小写！）一字不差地相同</strong>！",
                r"但是，一个源文件里完全可以顺手再写几个<strong>不带 <code>public</code>（包级默认访问）的辅助类</strong>甚至内部类——编译完成后，<code>javac</code> 会极其公平地为源文件里的<strong>每一个类各生成一个独立的 <code>.class</code> 文件</strong>！",
            ],
        ),
        principle(
            "底层机理：源文件顶层结构顺序、多类编译产物与 main 方法入口铁律",
            [
                r"<strong>源文件三大元素的严格先后顺序（颠倒即编译报错！）</strong>：<br>① <strong><code>package</code> 声明</strong>：若存在，<strong>必须写在整个文件第一条有效代码行</strong>（前面只能放注释），且全文件至多 1 条；<br>② <strong><code>import</code> 导入语句</strong>：紧跟 <code>package</code> 之后、所有类定义之前（注意 <code>java.lang.*</code> 如 <code>String</code>、<code>System</code>、<code>Math</code>、<code>Object</code> 由编译器默认自动导入，无需手写！）；<br>③ <strong>类/接口定义</strong>：至多 1 个 <code>public</code> 顶层类型，可以有任意多个非 <code>public</code> 顶层类型。",
                r"<strong>文件名与 <code>.class</code> 生成规则（2023 & 2024 A 卷连考！）</strong>：<br>• 若源文件含 <code>public class Problem</code> 和默认 <code>class Main</code> → 文件名<strong>必须保存为 <code>Problem.java</code></strong>（绝对不是 <code>Main.java</code>！2024 A 卷原题！）；<br>• 若源文件里所有类都不是 <code>public</code> → 文件名可以取任意合法标识符（如 <code>Hello.java</code>）；<br>• <strong>编译输出个数</strong>：一个 <code>.java</code> 源文件编译后<strong>不是只生成 1 个 <code>.class</code></strong>，而是给里面的每一个顶层类、成员内部类、局部内部类、匿名内部类<strong>各生成一个独立 <code>.class</code> 文件</strong>（2023 A 卷原题！）！",
                r"<strong>Java 程序唯一标准入口：<code>main</code> 方法签名</strong>：<br>"
                + ic("public static void main(String[] args)")
                + r"<br>逐词拆解为什么缺一不可：<br>• <code>public</code>：JVM 在类外部调用，必须最大权限；<br>• <code>static</code>：程序刚启动还没 <code>new</code> 任何对象，JVM 必须能直接用 <code>类名.main(...)</code> 调起；<br>• <code>void</code>：JVM 不接收 <code>main</code> 的返回值（不同于 C 的 <code>int main</code>）；<br>• <code>String[] args</code>（也可写成 <code>String args[]</code> 或可变参数 <code>String... args</code>）：接收命令行传入的字符串参数数组，形参名 <code>args</code> 可改成任意合法名（如 <code>a</code>）。",
                r"<strong>标识符命名合法性规则</strong>：只能由<strong>字母（含 Unicode 中文）、数字、下划线 <code>_</code>、美元符 <code>$</code></strong> 组成，<strong>绝对不能以数字开头</strong>，且不能是 Java 关键字（如 <code>class, int, goto, const</code>）或保留字面量（<code>true, false, null</code>）。",
            ],
        ),
        diagram(
            "一个 .java 源文件编译产生多个 .class 字节码文件的全景图",
            r"""
源文件: Problem.java (因 public class 名为 Problem，文件名必须叫 Problem.java!)
+---------------------------------------------------+
| package choice.c12;                               |  <-- 必须在第 1 行!
| import java.util.Scanner;                         |  <-- 紧跟 package 之后
|                                                   |
| public class Problem {                            |  ──> 生成 Problem.class
|     class Inner {}                                |  ──> 生成 Problem$Inner.class
|     void test() {                                 |
|         class Task {}                             |  ──> 生成 Problem$1Task.class
|         Runnable r = new Runnable() { ... };      |  ──> 生成 Problem$1.class
|     }                                             |
| }                                                 |
| class Main {                                      |  ──> 生成 Main.class
|     public static void main(String[] args) {}     |      (可作为入口: java choice.c12.Main)
| }                                                 |
+---------------------------------------------------+
""",
            r"细看右边的 5 个 <code>.class</code> 文件名！尤其是成员内部类 "
            + ic("Problem$Inner.class")
            + r" 与局部内部类 "
            + ic("Problem$1Task.class")
            + r" 的 <code>1</code> 编号差别——2023 与 2024 连续两年考了单选题！",
        ),
        table(
            ["类定义形态", "编译生成的 <code>.class</code> 文件名规则", "高频真题示例"],
            [
                ["普通顶层类 <code>Problem</code>", ic("Problem.class"), "2024 A 卷：含 <code>public class Problem</code> 必存为 <code>Problem.java</code>"],
                ["同文件非 public 类 <code>Main</code>", ic("Main.class"), "2023 A 卷：1 个 <code>.java</code> 为每个类各生 1 个 <code>.class</code>"],
                ["成员内部类（定义在类体内）", ic("外部类$内部类.class"), "2023 A 卷：" + ic("Person$Address.class")],
                ["局部内部类（定义在方法体内）", ic("外部类$序号内部类.class"), "2024 A 卷：" + ic("Demo$1Task.class")],
                ["匿名内部类（无类名）", ic("外部类$序号.class"), "第 1 个匿名类：" + ic("Main$1.class")],
            ],
        ),
        formula(
            "源文件合法性核心约束关系",
            [
                r"$$\text{同文件内 }\texttt{public}\text{ 顶层类型个数} \in \{0,\ 1\}, \qquad \text{若为 } 1 \implies \text{文件名} \equiv \texttt{public}\text{类名}\texttt{.java}$$",
            ],
        ),
        derivation(
            "一步步排雷：哪些看似“合法”的 main 方法写法会导致运行直接报错？",
            [
                r"<strong>变体 1：<code>static public void main(String... a)</code></strong> → <strong>完全合法！</strong>修饰符 <code>public</code> 和 <code>static</code> 可以互换顺序，<code>String...</code> 底层等价于 <code>String[]</code>，形参名可随意改。",
                r"<strong>变体 2：<code>public void main(String[] args)</code></strong> → 编译能通过（它只是个普通实例方法），但执行 <code>java 类名</code> 时 JVM 报运行错：<strong>找不到 <code>static main</code> 入口方法！</strong>",
                r"<strong>变体 3：<code>public static int main(String[] args)</code></strong> → 编译也能通过，但同样<strong>不是 JVM 认可的程序入口</strong>（返回类型必须是 <code>void</code>）！",
                r"<strong>变体 4：把 <code>main</code> 写在非 <code>public</code> 类里</strong> → <strong>完全可以运行！</strong>比如上图的 <code>Problem.java</code> 中 <code>main</code> 写在 <code>class Main</code> 里，只要执行 <code>java choice.c12.Main</code> 就能正常运行！",
            ],
        ),
        example(
            "真题演练：源文件命名与多类编译辨析（2024 & 2023 A 卷真题双拼）",
            r"（1）【2024 A 卷原题】给定如下源程序，保存时的文件名必须是什么？"
            + code_block(
                r"""package choice.c12;
public class Problem { }
class Main {
    public static void main(String[] args) {
        System.out.println("Hi");
    }
}""",
                "2024 A 卷源文件命名真题",
            )
            + r"（2）【2023 A 卷原题】“一个 Java 源文件编译后最多只能生成一个 <code>.class</code> 字节码文件”这句话对吗？",
            r"做第（1）题绝不被 <code>class Main</code> 和里面的 <code>main</code> 方法带偏！文件名只认 <strong><code>public</code> 顶层类</strong>，根本不管 <code>main</code> 写在谁里面！",
            [
                r"<strong>解（1）</strong>：源文件中唯一的 <code>public</code> 类是 <code>Problem</code>（<code>Main</code> 没有 <code>public</code> 修饰），根据 Java 语法强制要求，源文件<strong>必须命名为 <code>Problem.java</code></strong>！如果保存为 <code>Main.java</code>，<code>javac</code> 会直接编译报错 <code>class Problem is public, should be declared in a file named Problem.java</code>！",
                r"<strong>解（2）</strong>：<strong>错误！</strong>以上面这份 <code>Problem.java</code> 为例，执行 <code>javac Problem.java</code> 后，会同时生成 <strong><code>Problem.class</code> 和 <code>Main.class</code> 两个字节码文件</strong>！源文件里有 $k$ 个类（含内部类/匿名类），就会生成 $k$ 个 <code>.class</code> 文件。",
            ],
            r"编程大题采分提醒：华农 2023/2024 三道程序设计大题都明确要求写出包名（如 <code>package prog.p02;</code>），如果忘了把 <code>package</code> 写在第一行，会白白丢掉包声明分！",
            tag="2023/2024 连考真题",
        ),
        warn(
            "源文件与注释高频避坑",
            [
                r"<strong>避坑 1：文件名看 <code>public</code> 类，不看 <code>main</code> 方法在哪！</strong>哪怕 <code>main</code> 写在 <code>class Main</code> 里，只要存在 <code>public class Problem</code>，文件名就是 <code>Problem.java</code>。",
                r"<strong>避坑 2：<code>import java.util.*;</code> 不会递归导入子包！</strong>它只导入 <code>java.util</code> 这一层里的类，不会导入 <code>java.util.concurrent</code> 里的类。",
                r"<strong>避坑 3：Java 三种注释</strong>：单行 <code>//</code>、多行 <code>/* ... */</code>（不可嵌套！）、文档注释 <code>/** ... */</code>（可被 <code>javadoc</code> 提取成 HTML 文档）。",
            ],
        ),
        tip(
            "黑马零基础源文件口诀",
            r"<strong>首行 package 次 import，一个文件一 public；文件名跟 public 走，不管 main 住哪一屋；一类生一字节码，内部美元来拼图！</strong>",
        ),
    ),
]


# ==============================================================================
# 第 2 章（ch=1）：Java 语言基础
# ==============================================================================

JAVA_CH1 = [
    section(
        "java-ch1-s1",
        "2.1 八大基本数据类型、字节长度、字面量后缀与补码溢出回绕",
        "必考表格",
        intuition(
            "零基础直觉：为什么 Java 里把一个负数一直减 1，最后竟然会变成一个超级大的正数停下来？",
            [
                r"先看一道在 2024 A 卷里让半数同学直接掉坑的“神题”：<code>int temp = -10; while (temp &lt; 0) temp--;</code> 请问这个循环会死循环吗？直觉好像会一直减到负无穷？<strong>大错特错！它会正常结束！</strong>",
                r"因为 Java 的 4 种整型全部采用<strong>固定位宽的二进制补码</strong>（和我们在 CSAPP 第 2 章学的一模一样！），而且 Java 为了跨平台，<strong>强制规定了 8 大基本类型在全世界所有电脑上的字节数永远不变</strong>（不像 C 语言的 <code>long</code> 在 Windows 是 4 字节、Linux 是 8 字节）！",
                r"想象一个汽车里程表：<code>int</code> 的最小值是 <code>-2147483648</code>（二进制 <code>1000...0000</code>）。当你给它再减 1 时，硬件发生<strong>补码下溢回绕</strong>，里程表瞬间倒转回正的最大值 <code>+2147483647</code>（二进制 <code>0111...1111</code>）！此时 <code>temp &lt; 0</code> 瞬间变假，循环稳稳结束！",
            ],
        ),
        principle(
            "底层机理：四类八种基本类型全景、自动类型提升与强制转换规则",
            [
                r"<strong>四类八种基本数据类型（与平台彻底无关！）</strong>：<br>• <strong>整型（4 种，全为有符号补码）</strong>：<code>byte</code>（1B）、<code>short</code>（2B）、<code>int</code>（4B，<strong>默认整数字面量类型</strong>）、<code>long</code>（8B，字面量必须加后缀 <strong><code>L</code></strong>）；<br>• <strong>浮点型（2 种，IEEE 754）</strong>：<code>float</code>（4B，字面量必须加后缀 <strong><code>F/f</code></strong>，否则报错！）、<code>double</code>（8B，<strong>默认小数字面量类型</strong>）；<br>• <strong>字符型（1 种，无符号 16 位 Unicode）</strong>：<code>char</code>（<strong>2 字节！</strong>可存 1 个汉字，范围 $0 \sim 65535$，采用 UTF-16 编码）；<br>• <strong>布尔型（1 种）</strong>：<code>boolean</code>（<strong>只有 <code>true</code> 和 <code>false</code> 两个值，绝对不能与整数 0/1 互转！</strong>）。",
                r"<strong>自动类型转换（宽化，容量小 → 容量大）链条</strong>：<br>"
                + ic("byte / short / char  -->  int  -->  long  -->  float  -->  double")
                + r"<br>注意两大惊人细节：① <strong><code>byte</code>、<code>short</code>、<code>char</code> 三者之间绝不自动互转</strong>，且只要它们参与任意算术运算（哪怕是 <code>byte b = b1 + b2;</code>），都会先自动提升为 <strong><code>int</code></strong>！② 4 字节的 <code>float</code> 排在 8 字节的 <code>long</code> 右边，因为 IEEE 754 浮点指数范围（$10^{38}$）远大于 <code>long</code>（$9 \times 10^{18}$）！",
                r"<strong>强制类型转换（窄化）与复合赋值隐藏强转</strong>：把大范围赋值给小范围必须显式强转（如 <code>int x = (int) 3.9;</code> 直接向零截断小数得 <code>3</code>）。但 <strong>复合赋值运算符（<code>+=</code>、<code>-=</code>、<code>*=</code>）和自增（<code>++</code>）底层自带隐式强转</strong>！例如 <code>short s = 1; s = s + 1;</code> <strong>编译报错</strong>（右端是 <code>int</code>），而 <code>s += 1;</code> <strong>编译通过</strong>（等价于 <code>s = (short)(s + 1);</code>）！",
            ],
        ),
        table(
            ["基本类型", "字节 / 位数", "取值范围", "类成员默认值", "字面量与高频陷阱"],
            [
                [ic("byte"), "1B (8 bit)", "$-128 \\sim 127$（$-2^7 \\sim 2^7-1$）", ic("0"), "参与运算必先提升为 <code>int</code>"],
                [ic("short"), "2B (16 bit)", "$-32768 \\sim 32767$", ic("0"), ic("s = s + 1") + " 报错；" + ic("s += 1") + " 合法"],
                [ic("int"), "4B (32 bit)", "$-2^{31} \\sim 2^{31}-1$（约 $\\pm 21$ 亿）", ic("0"), "默认整型；<code>MIN_VALUE - 1 == MAX_VALUE</code>"],
                [ic("long"), "8B (64 bit)", "$-2^{63} \\sim 2^{63}-1$", ic("0L"), "超 <code>int</code> 范围必须加 <strong><code>L</code></strong>（如 <code>3000000000L</code>）"],
                [ic("float"), "4B (32 bit)", "IEEE 754 单精度（~6–7 位有效数字）", ic("0.0f"), "必须加 <strong><code>f/F</code></strong>：<code>float f = 3.14;</code> 报错！"],
                [ic("double"), "8B (64 bit)", "IEEE 754 双精度（~15 位有效数字）", ic("0.0d"), "默认浮点型；<code>0.1 + 0.2 != 0.3</code>"],
                [ic("char"), "<strong>2B (16 bit)</strong>", "$0 \\sim 65535$（无符号 Unicode）", ic("'\\u0000'"), "可存中文字符；<code>'a' + 1</code> 得 <code>int</code> 98"],
                [ic("boolean"), "JVM 规范未硬定（单变量常 4B/数组 1B）", "仅 <code>true</code> / <code>false</code>", ic("false"), "<strong>严禁写 <code>if (1)</code> 或 <code>(int)true</code>！</strong>"],
            ],
        ),
        diagram(
            "32 位 int 补码圆环模型：解释 2024 A 卷 while (temp < 0) temp-- 为何必定终止！",
            r"""
                          0 (0x0000_0000)
                        /                 \
            -1 (0xFFFF_FFFF)             +1 (0x0000_0001)
                  |                           |
         temp-- 逆时针递减               (正数区: temp >= 0)
                  |                           |
         -10 ---> ...                         |
                  v                           ^
     Integer.MIN_VALUE (-2^31)  ====>  Integer.MAX_VALUE (+2^31 - 1)
         (0x8000_0000)      再减 1 跨越边界!     (0x7FFF_FFFF)
                            下溢回绕成正数 -> 循环条件 temp < 0 为 false -> 终止!
""",
            r"精确计算循环次数：从 <code>-10</code> 递减到 <code>-2147483648</code> 再减 1 变正，共执行了 $2^{31} - 9 = 2{,}147{,}483{,}639$ 次（在现代 CPU 上不到 1 秒就跑完停下）！",
        ),
        formula(
            "有符号整型 $w$ 位取值边界与回绕公式",
            [
                r"对 $w$ 位整型（$w \in \{8, 16, 32, 64\}$）：",
                r"$$\text{范围} = \left[-2^{w-1},\ 2^{w-1} - 1\right], \qquad \texttt{MIN\_VALUE} - 1 = \texttt{MAX\_VALUE}, \qquad \texttt{MAX\_VALUE} + 1 = \texttt{MIN\_VALUE}$$",
            ],
        ),
        derivation(
            "一步步拆解：为什么 byte b = 10 + 20 合法，而 byte b = b1 + b2 却编译报错？",
            [
                r"看两段极易混淆的代码：<br>① <code>byte b = 10 + 20;</code> → <strong>编译通过！</strong><br>② <code>byte b1 = 10, b2 = 20; byte b = b1 + b2;</code> → <strong>编译报错（从 int 转换到 byte 可能会有损失）！</strong>",
                r"<strong>底层原理（编译期常量优化 vs 运行期变量提升）</strong>：<br>• 情况①中 <code>10</code> 和 <code>20</code> 都是<strong>编译期常量</strong>，<code>javac</code> 在编译阶段就直接算出 <code>30</code>，并检查 <code>30</code> 在 <code>[-128, 127]</code> 范围内，自动完成窄化赋值！<br>• 情况②中 <code>b1</code> 和 <code>b2</code> 是<strong>运行期变量</strong>，编译器不知道运行期它们会不会溢出，因此严格执行“<code>byte/short/char</code> 运算自动提升为 <code>int</code>”规则，结果类型为 <code>int</code>，不能隐式塞回 <code>byte</code>！",
            ],
        ),
        example(
            "真题演练：整型下溢回绕循环判定（2024 A 卷单选原题 + 陷阱对比）",
            r"分析下面 Java 循环的执行结果（2024 A 卷真题）："
            + code_block(
                r"""int temp = -10;
while (temp < 0) {
    temp--;
}
System.out.println("结束! temp = " + temp);""",
                "2024 A 卷整型下溢回绕真题",
            ),
            r"见到整数无限制自增或自减循环，立刻警觉：<strong>Java 整数没有“负无穷”也不会抛溢出异常</strong>，它会默默地按补码时钟绕回另一端！",
            [
                r"<strong>步骤 1</strong>：<code>temp</code> 为 32 位有符号 <code>int</code>，初值 <code>-10 &lt; 0</code>，进入循环不断执行 <code>temp--</code>。",
                r"<strong>步骤 2</strong>：当 <code>temp</code> 递减到 <code>Integer.MIN_VALUE</code>（即 $-2^{31} = -2147483648$，十六进制 <code>0x80000000</code>）时，仍然满足 <code>temp &lt; 0</code>，再次执行 <code>temp--</code>。",
                r"<strong>步骤 3</strong>：补码减法 <code>0x80000000 - 1 = 0x7FFFFFFF</code>，即 <strong><code>+2147483647</code>（<code>Integer.MAX_VALUE</code>）</strong>！",
                r"<strong>步骤 4</strong>：下一轮检查循环条件 <code>2147483647 &lt; 0</code> 为 <code>false</code>，循环在<strong>确定次数后正常终止</strong>，并打印 <code>结束! temp = 2147483647</code>！",
            ],
            r"反例警惕：如果题目把 <code>int</code> 换成了 <strong><code>double temp = -10.0;</code></strong>，由于 IEEE 754 浮点数尾数只有 53 位，当 <code>temp</code> 减到 $-2^{53}$ 时，<code>temp - 1.0</code> 舍入后依然等于 <code>temp</code> 本身（“大数吃小数”），此时就会真正变成<strong>死循环</strong>！",
            tag="2024 A 卷真题",
        ),
        warn(
            "基本数据类型 4 大考场雷区",
            [
                r"<strong>雷区 1：<code>float f = 3.14;</code> 直接编译报错！</strong>小数默认是 <code>double</code>，必须写成 <code>3.14f</code> 或 <code>3.14F</code>。",
                r"<strong>雷区 2：局部基本变量没有默认值！</strong>上表的默认值（<code>0 / false / null</code>）仅适用于<strong>类的成员变量和数组元素</strong>；方法体里的局部变量使用前必须显式初始化，否则编译报错！",
                r"<strong>雷区 3：<code>char</code> 占 2 字节不是 1 字节！</strong>与 C 语言不同，Java 的 <code>char</code> 是 16 位无符号 UTF-16 字符，可以存 <code>char c = '农';</code>。",
                r"<strong>雷区 4：比较浮点数相等严禁直接用 <code>==</code>！</strong>如 <code>0.1 + 0.2 == 0.3</code> 为 <code>false</code>（实际约 <code>0.30000000000000004</code>），工程上用 <code>Math.abs(a - b) &lt; 1e-9</code> 或金融场景用 <code>BigDecimal</code>。",
            ],
        ),
        tip(
            "宋红康八大类型速记口诀",
            r"<strong>整四浮二字布一，字节一二四八记；char 是两字无符号，float 加 F long 加 L；byte/short/char 运算升 int，复合赋值隐强转；int 减爆绕正极，真假绝不转零一！</strong>",
        ),
    ),
    section(
        "java-ch1-s2",
        "2.2 运算符优先级、短路逻辑、自增陷阱与 Scanner 输入",
        "阅读程序高频",
        intuition(
            "零基础直觉：为什么 i = i++ 执行完 i 居然还是原值？看懂 JVM 操作数栈就秒通！",
            [
                r"C/C++ 里写 <code>i = i++</code> 属于“未定义行为”，不同编译器算出不同结果；但 Java 的规范把每一步字节码动作焊死了——在 Java 里 <strong><code>int i = 1; i = i++;</code> 运行完 <code>i</code> 铁定还是 <code>1</code></strong>！",
                r"把 JVM 执行一行算术表达式想象成<strong>“桌面上有两个地方：左边的抽屉（局部变量表）和右手托盘（操作数栈）”</strong>：执行 <code>i++</code> 时，JVM 先把抽屉里的旧值 <code>1</code> 端上托盘备用，再悄悄把抽屉里的 <code>i</code> 加成 <code>2</code>；最后执行赋值号 <code>=</code> 时，又把托盘上留着的旧值 <code>1</code> 拍回抽屉，把刚加好的 <code>2</code> 给盖掉了！",
                r"而<strong>短路逻辑（<code>&amp;&amp;</code> / <code>||</code>）</strong>就像串联/并联电路的防爆保险丝：写 <code>if (str != null &amp;&amp; str.length() &gt; 0)</code> 时，只要左边 <code>str != null</code> 为假，右侧直接<strong>短路跳过不执行</strong>，完美防止空指针异常（<code>NullPointerException</code>）！",
            ],
        ),
        principle(
            "底层机理：核心运算符行为、短路与非短路对比、Scanner 缓冲机制",
            [
                r'<strong>整除、取模与字符串拼接 <code>+</code></strong>：<br>• <strong>整数相除向零截断</strong>：<code>5 / 2 == 2</code>，<code>-5 / 2 == -2</code>；想要浮点商必须至少一边是浮点：<code>5.0 / 2 == 2.5</code>；<br>• <strong>取模 <code>%</code> 符号永远跟被除数（左边）走</strong>：<code>-7 % 3 == -1</code>，<code>7 % -3 == 1</code>；<br>• <strong><code>+</code> 号的变色龙特性</strong>：从左向右计算，<strong>一旦遇到 <code>String</code>，后面的 <code>+</code> 全部变成字符串拼接！</strong>例如 <code>1 + 2 + "a"</code> 先算加法得 <code>"3a"</code>，而 <code>"a" + 1 + 2</code> 从左开始就拼接，得 <code>"a12"</code>！',
                r"<strong>逻辑短路 <code>&amp;&amp; / ||</code> vs 逻辑非短路 <code>&amp; / |</code></strong>：<br>• <code>&amp;&amp;</code>（短路与）：左为 <code>false</code> 时右侧<strong>绝不求值</strong>；<br>• <code>||</code>（短路或）：左为 <code>true</code> 时右侧<strong>绝不求值</strong>；<br>• <code>&amp;</code>、<code>|</code> 用于 <code>boolean</code> 时<strong>永远强行把左右两边都执行完</strong>（常在阅读程序题里放右侧 <code>x++</code> 考你 <code>x</code> 到底加没加！）；用于整数时则是按位与/按位或。",
                r"<strong>三目运算符的类型对齐坑</strong>：表达式 <code>cond ? expr1 : expr2</code> 要求两个分支类型统一；若一边是 <code>int</code>、一边是 <code>double</code>（如 <code>true ? 1 : 2.0</code>），编译器会把 <code>1</code> 自动提升为 <code>double</code> 输出 <strong><code>1.0</code></strong>！",
                r"<strong>移位运算符 3 兄弟</strong>：<code>&lt;&lt;</code>（左移补 0）、<code>&gt;&gt;</code>（有符号算术右移，高位补符号位）、<strong><code>&gt;&gt;&gt;</code>（Java 独有的无符号逻辑右移，高位一律补 0！）</strong>。",
                r'<strong>期末程序设计必用输入输出：<code>Scanner</code> 与 <code>printf</code></strong>：<br>• <code>sc.nextInt()</code> / <code>sc.nextDouble()</code> / <code>sc.next()</code> 均以空白符（空格/Tab/回车）分隔，且读完后<strong>会把末尾的回车符 <code>\n</code> 留在输入缓冲区里</strong>！<br>• <code>sc.nextLine()</code> 读取一整行直到回车符并吞掉回车。因此紧接在 <code>nextInt()</code> 后面调 <code>nextLine()</code> 会直接读到一个<strong>空字符串 <code>""</code></strong>（必须先多写一句 <code>sc.nextLine();</code> 吃掉残留回车！）。<br>• <code>System.out.printf("正%d边形的边长%.2f\n", n, len)</code>：<code>%.2f</code> 自动四舍五入保留 2 位小数。',
            ],
        ),
        diagram(
            "JVM 局部变量表 vs 操作数栈：一步步看穿 i = i++ 为何等于 1！",
            r"""
源码: int i = 1;  i = i++;

  字节码指令           局部变量表 [slot1: i]       操作数栈 (临时托盘)
  ---------------------------------------------------------------------
  1) iconst_1; istore_1    [ i = 1 ]                  (空)
  2) iload_1               [ i = 1 ]               -> [ 1 ]  (先把旧值1端上盘!)
  3) iinc 1 by 1           [ i = 2 ]               -> [ 1 ]  (原地把抽屉里i加到2!)
  4) istore_1              [ i = 1 ]               -> (空)   (把盘子里的1拍回抽屉, 覆盖2!)

  最终结果: i == 1 !! (若是 i = ++i，第2步和第3步调换，先把i加到2再端上盘，最终 i == 2!)
""",
            r"记住这个三字诀：<strong><code>i++</code> 先端盘再加抽屉，<code>++i</code> 先加抽屉再端盘</strong>！任何嵌套自增式子画这两列必百发百中！",
        ),
        table(
            ["优先级档次（从高到低）", "代表运算符", "结合方向", "考场经典易错例"],
            [
                ["1（最高）", "<code>() [] .</code>", "左 → 右", "不确定优先级时一律加小括号"],
                ["2（一元）", "<code>++ -- ! ~ (类型)</code>", "右 → 左", "<code>!a &amp;&amp; b</code> 等价于 <code>(!a) &amp;&amp; b</code>"],
                ["3（乘除模）", "<code>* / %</code>", "左 → 右", "<code>-7 % 3 == -1</code>"],
                ["4（加减拼接）", "<code>+ -</code>", "左 → 右", "<code>\"a\" + 1 + 2</code> 是 <code>\"a12\"</code> 不是 <code>\"a3\"</code>"],
                ["5（移位 / 关系）", "<code>&lt;&lt; &gt;&gt; &gt;&gt;&gt;</code> → <code>&lt; &gt; &lt;= &gt;= instanceof</code>", "左 → 右", "<code>1 &lt; x &lt; 5</code> <strong>语法错误</strong>！需写 <code>1 &lt; x &amp;&amp; x &lt; 5</code>"],
                ["6（判等 / 位 / 逻辑）", "<code>== !=</code> → <code>&amp;</code> → <code>^</code> → <code>|</code> → <code>&amp;&amp;</code> → <code>||</code>", "左 → 右", "<code>&amp;&amp;</code> 优先级高于 <code>||</code>！"],
                ["7（三目 / 赋值，最低）", "<code>? :</code> → <code>= += -=</code>", "右 → 左", "<code>a = b = 5</code> 从右往左赋值"],
            ],
        ),
        formula(
            "短路求值副作用判定规则",
            [
                r"设表达式含副作用 <code>E2</code>（如 <code>++y &gt; 0</code>）：",
                r"$$\texttt{false \&\& E2} \implies \texttt{E2 不执行}, \qquad \texttt{true || E2} \implies \texttt{E2 不执行}$$",
                r"$$\texttt{false \& E2} \implies \texttt{E2 必执行}, \qquad \texttt{true | E2} \implies \texttt{E2 必执行}$$",
            ],
        ),
        derivation(
            "一步步追踪：一道集齐自增、短路、字符串拼接的“魔鬼阅读题”",
            [
                r"给定初值 <code>int x = 1, y = 1;</code>，依次求值：<br>① <code>boolean b1 = (x++ == 2) &amp;&amp; (++y == 2);</code><br>② <code>boolean b2 = (++x == 3) | (y++ == 1);</code>",
                r"<strong>追踪①</strong>：先算左边 <code>x++ == 2</code>——<code>x++</code> 先拿出旧值 <code>1</code> 比较（<code>1 == 2</code> 为 <strong><code>false</code></strong>），紧接着 <code>x</code> 自增为 <code>2</code>；因运算符是<strong>短路 <code>&amp;&amp;</code></strong> 且左边已为假，右边 <code>++y == 2</code> <strong>彻底跳过不执行！</strong>此时结果：<code>b1 = false, x = 2, y = 1</code>。",
                r"<strong>追踪②</strong>：先算左边 <code>++x == 3</code>——<code>x</code> 先自增为 <code>3</code> 再比较（<code>3 == 3</code> 为 <strong><code>true</code></strong>）；注意运算符是<strong>单竖线非短路 <code>|</code></strong>，虽然左边已经为真，右边 <code>y++ == 1</code> <strong>仍然强制执行！</strong><code>y</code> 先用 <code>1</code> 比较（真），再自增为 <code>2</code>！最终状态：<code>b2 = true, x = 3, y = 2</code>。",
            ],
        ),
        example(
            "经典实战：追踪完整代码输出（自增 + 短路 + 拼接 + 三目类型提升）",
            r"写出下面 Java 程序的精确打印输出："
            + code_block(
                r"""public class OpTrace {
    public static void main(String[] args) {
        int a = 5, b = 5;
        int r1 = a++ + ++a;          // 从左到右求值！
        boolean flag = (b > 10) && (++b > 5);
        System.out.println("r1=" + r1 + ", a=" + a);
        System.out.println("flag=" + flag + ", b=" + b);
        System.out.println(1 + 2 + "Java" + 3 + 4);
        System.out.println(true ? 10 : 9.9);
    }
}""",
                "运算符全套追踪例题",
            ),
            r"Java 严格规定表达式操作数<strong>从左向右依次求值</strong>（这一点和 C/C++ 的未定义顺序完全不同！），按顺序逐步更新抽屉和托盘的值即可零失误！",
            [
                r"<strong>第 4 行 <code>r1 = a++ + ++a;</code></strong>：<br>• 先算左操作数 <code>a++</code>：取出旧值 <code>5</code> 放盘子，<code>a</code> 变 <code>6</code>；<br>• 再算右操作数 <code>++a</code>：<code>a</code> 先变 <code>7</code>，取出新值 <code>7</code> 放盘子；<br>• 相加：<code>r1 = 5 + 7 = 12</code>，最终 <strong><code>a = 7</code></strong>！",
                r"<strong>第 5 行 <code>(b &gt; 10) &amp;&amp; (++b &gt; 5)</code></strong>：<code>5 &gt; 10</code> 为 <code>false</code>，触发 <code>&amp;&amp;</code> 短路，右侧 <code>++b</code> 不执行！故 <code>flag = false</code>，<strong><code>b</code> 保持 <code>5</code></strong>。",
                r'<strong>第 8 行 <code>1 + 2 + "Java" + 3 + 4</code></strong>：先算 <code>1 + 2 = 3</code>，遇 <code>"Java"</code> 变拼接得 <code>"3Java"</code>，再依次拼接 <code>3</code>、<code>4</code> → <strong><code>3Java34</code></strong>。',
                r"<strong>第 9 行 <code>true ? 10 : 9.9</code></strong>：两分支为 <code>int</code> 与 <code>double</code>，统一提升为 <code>double</code>，输出 <strong><code>10.0</code></strong>（不是 <code>10</code>！）！",
            ],
            r"完整输出：<br><code>r1=12, a=7</code><br><code>flag=false, b=5</code><br><code>3Java34</code><br><code>10.0</code>",
            tag="高频阅读程序",
        ),
        warn(
            "运算符与 Scanner 3 大易错点",
            [
                r"<strong>易错 1：<code>if (a = 3)</code> 在 Java 中直接编译报错！</strong>（不会像 C 语言那样悄悄把 3 当真！）因为 Java 的 <code>if</code> 条件只接受 <code>boolean</code>（注意 <code>if (flag = true)</code> 仍合法且是经典坑，<code>flag</code> 必须是 <code>boolean</code>）。",
                r"<strong>易错 2：<code>Scanner</code> 混用 <code>nextInt()</code> 和 <code>nextLine()</code> 漏吞换行符</strong>。如果题目只读单词或数字，统一用 <code>next()</code> / <code>nextInt()</code> 最稳妥；必须读含空格的整行时，先补一个 <code>sc.nextLine()</code> 清掉上一个数字后的回车。",
                r"<strong>易错 3：<code>a / b</code> 整除丢精度</strong>。计算平均值或比率时务必写成 <code>(double) sum / n</code>，不能写成 <code>(double) (sum / n)</code>（括号里已经先整除砍掉小数了！）。",
            ],
        ),
        tip(
            "运算符速记口诀",
            r"<strong>Java 求值从左起，前加先改后加留；双与双或会短路，单与单或全跑透；加号见串变拼接，三目类型向大凑！</strong>",
        ),
    ),
    section(
        "java-ch1-s3",
        "2.3 String 不可变性、字符串常量池与 StringBuilder",
        "必考对比",
        intuition(
            "零基础直觉：为什么 String 号称“不可变”，但我明明可以写 s = \"abc\"; s = \"xyz\"; 呀？",
            [
                r'这是 90% Java 新手的第一个思维误区！把 <code>String s</code> 想象成你手里的<strong>“遥控器（引用变量）”</strong>，把堆内存里的 <code>"abc"</code> 想象成一台<strong>“焊死外壳的电视机（对象本体）”</strong>。',
                r'当你写 <code>s = "xyz";</code> 时，你<strong>根本没有撬开 <code>"abc"</code> 那台电视机把里面的字符改掉</strong>——而是 JVM 在旁边另外摆了一台叫 <code>"xyz"</code> 的新电视机，再让你手里的遥控器 <code>s</code> <strong>换个方向指向新电视机</strong>！原来的 <code>"abc"</code> 纹丝不动！',
                r'因为字符串在程序里太常用（比如 1000 个地方都写了 <code>"OK"</code>），又因为不可变（大家共享绝不会被谁偷偷改坏），JVM 在堆内存里专门划出了一块<strong>“共享单车停放区”——字符串常量池（String Pool）</strong>：凡是双引号字面量直接写出来的字符串，先去池里看有没有同款，有就直接复用同一地址，极大节省内存！',
            ],
        ),
        principle(
            "底层机理：String 底层实现、常量池 vs new 内存差异与 StringBuilder/StringBuffer 选型",
            [
                r"<strong><code>String</code> 不可变的源码根基</strong>：<code>public final class String</code>（类被 <code>final</code> 修饰不可被继承），内部字符存储数组 <code>private final byte[] value</code>（JDK 9+ 压缩为 <code>byte[]</code>，JDK 8 为 <code>char[]</code>）既是 <code>private</code> 又是 <code>final</code>，且 String 不提供任何修改数组元素的方法——所有看似“修改”的方法（<code>concat</code>、<code>substring</code>、<code>replace</code>、<code>toUpperCase</code>）全都是<strong>新建并返回一个新的 <code>String</code> 对象</strong>！",
                r'<strong>两种创建方式的内存真相（必考 <code>==</code> 陷阱！）</strong>：<br>• <strong>字面量 <code>String s1 = "abc"; String s2 = "abc";</code></strong>：只进字符串常量池，<code>s1</code> 和 <code>s2</code> 拿到的是<strong>同一个地址</strong> → <code>s1 == s2</code> 为 <strong><code>true</code></strong>！<br>• <strong>构造方法 <code>String s3 = new String("abc");</code></strong>：每次 <code>new</code> 都会强制在<strong>堆普通区</strong>造一个全新对象壳子（如果池里原本没有 <code>"abc"</code>，还会顺便在池里造 1 个，共 1 或 2 个对象）→ <code>s1 == s3</code> 为 <strong><code>false</code></strong>，必须用 <strong><code>s1.equals(s3)</code></strong> 比较内容（返回 <code>true</code>）！',
                r'<strong>编译期常量折叠 vs 运行期变量拼接（超级高频考点！）</strong>：<br>• <code>"a" + "b"</code>（全都是字面量或 <code>final</code> 常量）：<code>javac</code> 编译器直接在编译期合并成 <code>"ab"</code>，指向常量池 → <code>("a" + "b") == "ab"</code> 为 <strong><code>true</code></strong>！<br>• <code>s1 + "b"</code>（只要参与拼接的有一边是<strong>普通变量</strong>）：运行期底层会创建 <code>new StringBuilder().append(s1).append("b").toString()</code>，在<strong>堆普通区</strong>返回全新 <code>String</code> → <code>(s1 + "b") == "ab"</code> 为 <strong><code>false</code></strong>！',
                r"<strong>三大字符串类终极对比（OOP-DRILL 真题核心！）</strong>：<br>• <strong><code>String</code></strong>：不可变字符序列；在循环里反复用 <code>+=</code> 拼接字符串会疯狂产生大量临时废弃对象，性能极差；<br>• <strong><code>StringBuilder</code></strong>（JDK 5+）：<strong>可变</strong>字符序列，<strong>非线程安全、无锁开销、速度最快</strong>——单线程循环拼串（如算法/期末编程题）<strong>首选它</strong>！<br>• <strong><code>StringBuffer</code></strong>（JDK 1.0）：<strong>可变</strong>字符序列，所有关键方法加了 <code>synchronized</code> 锁，<strong>线程安全、效率略低</strong>——多线程共享拼串用它。",
            ],
        ),
        diagram(
            "JVM 栈 + 堆（含字符串常量池）内存图：一眼看透 == 为什么有时 true 有时 false！",
            r"""
   [ 虚拟机栈 Stack ]                 [ 堆内存 Heap ]
  +------------------+      +-------------------------------------------+
  | s1  (0x100) -----+---+  |  +--- 字符串常量池 (String Pool) ---+     |
  | s2  (0x100) -----+---+--+->|  [0x100]  "abc"                  |     |
  | s3  (0x200) -----+---+  |  +----------------------------------+     |
  | s4  (0x300) -----+-+ |  |            ^                              |
  +------------------+ | |  |            | (底层共享 value 字节数组)     |
                       | +->|  [0x200] new String("abc")   <-- 独立外壳! |
                       +--->|  [0x300] (a + "bc") 运行期新对象           |
                            +-------------------------------------------+

  结论秒判:
    s1 == s2         ==> true   (同指常量池 0x100)
    s1 == s3         ==> false  (0x100 != 0x200)
    s1 == s4         ==> false  (含变量拼接在堆新建 0x300)
    s1.equals(s3)    ==> true   (String 重写了 equals，逐字符比内容!)
    s3.intern() == s1 ==> true  (intern() 拉回常量池引用 0x100!)
""",
            r"记住 JVM 黄金铁律：<strong><code>==</code> 对引用类型永远只比遥控器里的地址编号；比较字符串内容，永远用 <code>equals()</code>！</strong>",
        ),
        table(
            ["对比维度", ic("String"), ic("StringBuilder"), ic("StringBuffer")],
            [
                ["<strong>可变性</strong>", "<strong>不可变</strong>（每次改都建新对象）", "<strong>可变</strong>（原地扩容修改）", "<strong>可变</strong>（原地扩容修改）"],
                ["<strong>线程安全</strong>", "天然线程安全（因不可变）", "<strong>非线程安全</strong>（无锁）", "<strong>线程安全</strong>（<code>synchronized</code>）"],
                ["<strong>单线程拼串性能</strong>", "极慢（$O(n^2)$ 大量垃圾对象）", "<strong>最快</strong>（首选推荐）", "较快（略慢于 Builder）"],
                ["<strong>是否重写 <code>equals</code></strong>", "<strong>已重写</strong>（按字符内容比）", "<strong>未重写！</strong>（继承 Object 按地址比）", "<strong>未重写！</strong>"],
            ],
        ),
        formula(
            "循环拼接 $n$ 次单字符的时间复杂度差距",
            [
                r"$$T_{\texttt{String +=}}(n) = \sum_{k=1}^{n} O(k) = O(n^2), \qquad T_{\texttt{StringBuilder.append}}(n) = O(n)\ \text{（均摊 } O(1)/\text{次）}$$",
            ],
        ),
        derivation(
            "一步步追踪：String 作为参数传入方法修改，为什么外面原字符串纹丝不动？",
            [
                r'看高频陷阱代码：<code>void change(String s) { s = "world"; }</code>，主方法调用 <code>String str = "hello"; change(str); System.out.println(str);</code>。',
                r'<strong>第 1 步</strong>：<code>str</code> 指向常量池 <code>"hello"</code>（地址 <code>0x100</code>）。',
                r"<strong>第 2 步</strong>：调用 <code>change(str)</code> 按<strong>值传递</strong>把地址 <code>0x100</code> 复制一份放进形参 <code>s</code>。",
                r'<strong>第 3 步</strong>：<code>s = "world";</code> 只是让形参 <code>s</code> 自己改指向 <code>0x200</code>，对主方法里的 <code>str</code>（依然指着 <code>0x100</code>）和 <code>"hello"</code> 对象本体秋毫无犯！所以主方法打印的依然是 <strong><code>hello</code></strong>！',
            ],
        ),
        example(
            "经典实战：String 常量池拼接 + 常用 API 逐行精讲",
            r"写出下面程序的精确运行结果，并说明每一行 <code>true/false</code> 的底层原因："
            + code_block(
                r"""public class StringDemo {
    public static void main(String[] args) {
        String s1 = "java";
        String s2 = "ja" + "va";           // 纯字面量拼接
        String p = "ja";
        String s3 = p + "va";              // 含普通变量拼接
        final String fp = "ja";
        String s4 = fp + "va";             // 含 final 常量拼接
        String s5 = new String("java");

        System.out.println(s1 == s2);      // (1)
        System.out.println(s1 == s3);      // (2)
        System.out.println(s1 == s4);      // (3)
        System.out.println(s1 == s5);      // (4)
        System.out.println(s1.equals(s5)); // (5)
    }
}""",
                "String 常量池与编译期折叠全解",
            ),
            r"只盯一条判据：<strong>右侧是不是在编译期就能彻底确定成一个常量字符串？</strong>纯字面量或 <code>final</code> 常量 → 进常量池；含普通变量或 <code>new</code> → 在堆普通区新建对象！",
            [
                r'<strong>(1) <code>s1 == s2</code> → <code>true</code></strong>：<code>"ja" + "va"</code> 在编译期被直接折叠为字面量 <code>"java"</code>，与 <code>s1</code> 共享常量池同一地址。',
                r"<strong>(2) <code>s1 == s3</code> → <code>false</code></strong>：<code>p</code> 是普通变量，运行期通过 <code>StringBuilder</code> 拼出全新堆对象，地址不同于常量池。",
                r'<strong>(3) <code>s1 == s4</code> → <code>true</code></strong>：<code>fp</code> 被 <code>final</code> 修饰且在编译期直接赋常量字面量，编译器视其为编译期常量，直接折叠成 <code>"java"</code>！',
                r'<strong>(4) <code>s1 == s5</code> → <code>false</code></strong>：<code>new String("java")</code> 强制在堆普通区创建新对象，地址不同。',
                r"<strong>(5) <code>s1.equals(s5)</code> → <code>true</code></strong>：<code>String</code> 重写了 <code>equals</code>，逐字符比较完全一致。",
            ],
            r"高频 API 顺带记牢：<code>length()</code>（注意 String 是方法带括号，数组是属性 <code>arr.length</code> 不带括号！）、<code>charAt(i)</code>、<code>substring(begin, end)</code>（左闭右开 <code>[begin, end)</code>）、<code>indexOf(...)</code>、<code>split(...)</code>、<code>trim()</code>。",
            tag="常量池必考母题",
        ),
        warn(
            "String 实战 3 大防坑要点",
            [
                r'<strong>防坑 1：空指针防卫写法</strong>。判断字符串相等永远把常量放前面：写 <strong><code>"admin".equals(username)</code></strong>，不要写 <code>username.equals("admin")</code>（万一 <code>username == null</code> 直接炸出 <code>NullPointerException</code>！）。',
                r'<strong>防坑 2：<code>StringBuilder</code> 没重写 <code>equals</code>！</strong><code>new StringBuilder("a").equals(new StringBuilder("a"))</code> 返回的是 <strong><code>false</code></strong>！要比较内容必须先 <code>.toString().equals(...)</code>。',
                r"<strong>防坑 3：<code>String</code> 长度是 <code>s.length()</code>，数组长度是 <code>arr.length</code>，集合长度是 <code>list.size()</code></strong>——三大“长度写法”考试写编程题切忌写串！",
            ],
        ),
        tip(
            "String 三兄弟速记口诀",
            r"<strong>String 不可变，常池共字面；见 new 或变量，堆中起新院；判等用 equals，常量摆前免空险；单线拼串用 Builder，多线安全 Buffer 选！</strong>",
        ),
    ),
]


# ==============================================================================
# 第 3 章（ch=2）：Java 语言进阶（流程控制与数组）
# ==============================================================================

JAVA_CH2 = [
    section(
        "java-ch2-s1",
        "3.1 流程控制：switch 穿透、带标签 break/continue 与递归编程",
        "阅读程序必考",
        intuition(
            "零基础直觉：为什么 switch 里忘了写 break，程序会像推倒多米诺骨牌一样一路往下执行？",
            [
                r"把 <code>switch</code> 语句想象成一栋按楼层标号的公寓，每个 <code>case</code> 只是电梯停靠的<strong>入口门牌</strong>，而不是隔音墙！电梯把你送到匹配的那一层后，如果你没写 <code>break</code>（出口门），程序就会顺着楼梯<strong>一路往下跌穿后面所有 <code>case</code> 和 <code>default</code> 的代码（连后面的 <code>case</code> 条件都不再判断！）</strong>，直到撞到第一个 <code>break</code> 或大括号末尾！这叫 <strong>switch 穿透（Fall-Through）</strong>。",
                r"而 Java 虽然废弃了 C 语言臭名昭著的 <code>goto</code>，却留了一招优雅的<strong>带标签 <code>break label;</code></strong>：在嵌套 3 层 <code>for</code> 循环里，普通 <code>break</code> 只能逃出最里面那 1 层，而贴上标签 <code>outer:</code> 后写 <code>break outer;</code>，就能一键直接弹射跳出最外层整座迷宫！",
            ],
        ),
        principle(
            "底层机理：switch 支持类型、穿透规则、三大循环差异与递归三要素",
            [
                r"<strong><code>switch(expr)</code> 允许的表达式类型（高频单选考点！）</strong>：<br>• 整型（仅限能隐式转 <code>int</code> 的）：<strong><code>byte, short, char, int</code></strong>（及其包装类）；<br>• <strong>枚举 <code>enum</code></strong>（JDK 5+）与 <strong><code>String</code></strong>（JDK 7+）；<br>• <strong>绝对禁止</strong>：<strong><code>long</code>、<code>float</code>、<code>double</code>、<code>boolean</code></strong> 一律编译报错！",
                r"<strong><code>switch</code> 穿透与 <code>default</code> 位置陷阱</strong>：① 一旦命中某个 <code>case</code>（或全不命中进了 <code>default</code>），从该行起顺序向下执行，<strong>无视后续所有 <code>case</code> 标签</strong>，直到遇见 <code>break</code> / <code>return</code> / <code>}</code>；② <code>default</code> 可以写在任意位置（哪怕写在最开头！），但只有所有 <code>case</code> 都不匹配时才会先跳去 <code>default</code>，且如果 <code>default</code> 在前面又没写 <code>break</code>，它照样会往下穿透进后面的 <code>case</code>！",
                r"<strong><code>while</code> vs <code>do-while</code> vs 增强 <code>for-each</code></strong>：<br>• <code>do-while</code> 至少执行 1 次循环体（注意末尾必须带分号 <code>;</code>）；<br>• 增强 <code>for (int x : arr)</code> 只适合<strong>只读遍历</strong>：循环变量 <code>x</code> 是数组元素的<strong>临时拷贝</strong>，在循环体里改 <code>x = 99;</code> <strong>绝对不会改变原数组 <code>arr</code> 里的元素</strong>！",
                r"<strong>递归程序设计三要素（2023 A 卷程序填空 2 原题核心！）</strong>：<br>① <strong>递归基准出口（Base Case）</strong>：最小规模直接返回，防栈溢出（<code>StackOverflowError</code>）；<br>② <strong>规模严格缩小</strong>：每次递归调用必须把参数推向出口（如十进制转八进制不断 <code>number / 8</code>）；<br>③ <strong>子结果拼接顺序</strong>：十进制转 $k$ 进制余数需要<strong>倒序输出</strong>（先算出的低位余数放右边），所以递归表达式必须是 <strong><code>递归调用(n / k) + (n % k)</code></strong>！",
            ],
        ),
        diagram(
            "递归调用栈（JVM Stack）压栈与回溯过程：以 2023 真题 DecToOct(100) 为例",
            r"""
源码逻辑: DecToOct(n): 若 n < 8 直接返回 "" + n; 否则返回 DecToOct(n / 8) + (n % 8)

  [向下递推压栈]                               [向上回溯拼串返回]
  DecToOct(100) --> 商=12, 余=4  --+           return "14" + "4"  ==> "144" (最终结果!)
    |                              |              ^
    v                              |              |
  DecToOct(12)  --> 商=1,  余=4  --+           return "1"  + "4"  ==> "14"
    |                              |              ^
    v                              |              |
  DecToOct(1)   --> 1 < 8 触发出口! ----------> return "1"

  验算: 八进制 (144)_8 = 1*64 + 4*8 + 4 = 100 (十进制)!
""",
            r"细看回溯方向：每次递推都在 JVM 栈顶压入一个新栈帧，直到 <code>n &lt; 8</code> 触底反弹，按“先栈顶高位、后栈底低位”完美拼出正确八进制串！",
        ),
        table(
            ["跳转语句", "作用范围", "常见应用场景"],
            [
                [ic("break;"), "立刻终止<strong>当前最内层</strong>循环或 <code>switch</code>", "找到目标提前退出单层循环"],
                [ic("continue;"), "跳过本轮剩余代码，进入<strong>当前最内层</strong>循环下一轮", "过滤掉非法/偶数项（注意 <code>while</code> 里防漏更新 <code>i++</code> 死循环！）"],
                [ic("break outer;"), "直接跳出带标签 <code>outer:</code> 的<strong>外层循环</strong>", "二维矩阵搜索找到元素立刻退出两层循环"],
                [ic("continue outer;"), "跳过外层当前轮剩余代码，直接开启<strong>外层下一轮</strong>", "跳到矩阵下一行继续搜索"],
                [ic("return;"), "直接结束<strong>整个当前方法</strong>", "方法级提前返回"],
            ],
        ),
        formula(
            "十进制正整数转 $r$ 进制的递归关系式",
            [
                r"$$f_r(n) = \begin{cases} \text{str}(n), & 0 \le n \lt r \\ f_r(\lfloor n / r \rfloor) \mathbin{\Vert} \text{str}(n \bmod r), & n \ge r \end{cases}$$",
            ],
        ),
        derivation(
            "一步步追踪：带 default 置顶的 switch 穿透与带标签 continue 执行流",
            [
                r"追踪代码：<code>int k = 5, sum = 0; switch (k) { default: sum += 1; case 1: sum += 2; case 2: sum += 3; break; case 3: sum += 4; }</code>。",
                r"<strong>步骤 1（匹配判断）</strong>：<code>k = 5</code> 与 <code>case 1, 2, 3</code> 全部不匹配，因此跳入 <code>default</code>，执行 <code>sum += 1</code>（此时 <code>sum = 1</code>）。",
                r"<strong>步骤 2（无 break 发生穿透！）</strong>：<code>default</code> 后没有 <code>break</code>！程序顺流穿透进 <code>case 1</code>（执行 <code>sum += 2</code> → <code>3</code>），依然没有 <code>break</code>，继续穿透进 <code>case 2</code>（执行 <code>sum += 3</code> → <code>6</code>），撞到 <code>break;</code> 立刻跳出 <code>switch</code>！",
                r"<strong>结论</strong>：最终 <code>sum = 6</code>（绝不是 <code>1</code>！）。",
            ],
        ),
        example(
            "真题演算：递归十进制转八进制程序填空（2023 A 卷程序填空 2 原题）",
            r"补全递归方法 <code>DecToOct</code>，将正整数 <code>number</code> 转换为 8 进制字符串返回（2023-12 期末 A 卷原题）："
            + code_block(
                r"""public static String DecToOct(int number) {
    String result = "";
    if ( （1） ) {
        result = Integer.toString(number);
    } else {
        int remainder = （2） ;
        int nextNumber = number / 8;
        result = （3） + remainder;
    }
    return result;
}""",
                "2023 A 卷递归程序填空",
            ),
            r"紧盯 <code>else</code> 里已经写好的提示 <code>int nextNumber = number / 8;</code> 和 <code>result = (3) + remainder;</code>：出口就是不需要再除以 8 的单个八进制位（<code>number &lt; 8</code>），余数就是 <code>number % 8</code>，高位串就是递归调用 <code>DecToOct(nextNumber)</code>！",
            [
                r"<strong>填（1）递归出口</strong>：当正整数只剩 1 位八进制数（0~7）时直接转字符串返回，故填 <strong><code>number &lt; 8</code></strong>。",
                r"<strong>填（2）求当前最低位余数</strong>：除以 8 取余，故填 <strong><code>number % 8</code></strong>。",
                r"<strong>填（3）递归求高位八进制串</strong>：用商 <code>nextNumber</code> 递归调用自身，并拼在 <code>remainder</code> 左边（高位移左、余数放右），故填 <strong><code>DecToOct(nextNumber)</code></strong>。",
            ],
            r'代值核验：<code>DecToOct(10)</code> → <code>remainder=2, nextNumber=1</code> → <code>DecToOct(1) + 2 = "1" + 2 = "12"</code>（$(12)_8 = 10$，100% 精准！）。',
            tag="2023 A 卷真题",
        ),
        warn(
            "流程控制 3 大考场失分点",
            [
                r"<strong>失分 1：以为 <code>switch</code> 支持 <code>long</code> 或 <code>double</code></strong>。绝不允许！只支持 <code>byte/short/char/int</code>、<code>enum</code>、<code>String</code>（JDK 14+ 虽有增强 switch 箭头语法防穿透，但传统冒号 <code>case:</code> 穿透仍是期末必考！）。",
                r"<strong>失分 2：用增强 <code>for-each</code> 修改基本类型数组</strong>。<code>for (int v : a) v = 0;</code> 跑完后数组 <code>a</code> 纹丝不动！改元素必须用普通下标循环 <code>for (int i = 0; i &lt; a.length; i++) a[i] = 0;</code>。",
                r"<strong>失分 3：递归漏写出口或写错参数缩减</strong>。若把 <code>DecToOct(nextNumber)</code> 误写成 <code>DecToOct(number)</code>，JVM 栈帧无限压栈瞬间炸出 <code>StackOverflowError</code>！",
            ],
        ),
        tip(
            "流程控制与递归口诀",
            r"<strong>switch 拒 long 拒浮点，漏写 break 穿到底；标签 break 破多层，for-each 改值全是假；递归必抓两件事：基准出口、规模缩！</strong>",
        ),
    ),
    section(
        "java-ch2-s2",
        "3.2 一维/不规则二维数组 JVM 内存模型、可变参数与 Arrays 工具类",
        "高频考点",
        intuition(
            "零基础直觉：Java 里根本没有真正的“矩形二维数组”，只有“装着遥控器的一维数组”！",
            [
                r"学过 C 语言的同学容易以为二维数组 <code>int a[3][4]</code> 是一块整整齐齐连续排开的 12 个整数。<strong>在 Java 里完全不是这样！</strong>",
                r"Java 的数组本身就是<strong>堆上的对象</strong>，而二维数组 <code>String[][] names</code> 本质上是<strong>“数组的数组”</strong>：外层数组是一个装着若干根“遥控器（一维数组引用）”的盒子，每根遥控器可以分别指向一个<strong>长度完全不同的独立一维数组</strong>！比如第 0 组有 3 个学生、第 1 组有 5 个学生、第 2 组有 2 个学生——这就是 2024 A 卷程序填空 3 考的<strong>锯齿状不规则二维数组（Ragged Array）</strong>！",
                r"而 Java 5 引入的<strong>可变参数 <code>void add(int... numbers)</code></strong>，掀开语法糖外衣一看：<strong>底层 100% 就是一个普通一维数组 <code>int[] numbers</code></strong>！",
            ],
        ),
        principle(
            "底层机理：数组初始化语法红线、锯齿数组分配、可变参数与 Arrays 工具",
            [
                r"<strong>一维数组创建三大合法写法 vs 唯一致命禁区（2024 A 卷单选原题！）</strong>：<br>• <strong>动态初始化</strong>：<code>int[] a = new int[10];</code>（堆上分配 10 个槽位，JVM 自动赋予类型默认值：整型 <code>0</code>、浮点 <code>0.0</code>、<code>boolean</code> <code>false</code>、引用 <code>null</code>！）；<br>• <strong>完整静态初始化</strong>：<code>int[] a = new int[]{0, 0, 0};</code>（可用于任何地方，包括方法实参！）；<br>• <strong>简写静态初始化</strong>：<code>int[] a = {0, 0, 0};</code>（<strong>只能在声明数组变量的同时使用！</strong>绝不能先声明再 <code>a = {1,2};</code>，也<strong>绝不能直接传给方法形参 <code>add({1,2,3})</code></strong>！）；<br>• <strong>绝对语法红线</strong>：<strong>绝不能同时写数组长度和花括号初始值</strong>！<code>new int[10]{0}</code> 直接编译报错！",
                r"<strong>不规则二维数组（锯齿数组）两步创建法（2024 A 卷填空 3 原题！）</strong>：<br>① 先分配外层行数，列数留空：<strong><code>String[][] names = new String[groups][];</code></strong>（此时每个 <code>names[i]</code> 默认都是 <code>null</code>，绝对不能省略左括号长度写 <code>new String[][5]</code>！）；<br>② 再在循环里逐行按各自人数 <code>n</code> 分配内层数组：<strong><code>names[i] = new String[n];</code></strong>。",
                r"<strong>可变参数（Varargs）铁律（2024 A 卷单选原题！）</strong>：方法定义为 <code>public static void add(int... numbers)</code>：<br>• 一个方法<strong>至多只能有 1 个可变参数，且必须放在参数列表最末尾</strong>；<br>• 合法调用：<code>add()</code>（传空数组）、<code>add(1, 2, 3)</code>、<code>add(new int[]{1, 2, 3})</code>、<code>add(existingArr)</code>；<br>• <strong>非法调用</strong>：<code>add({1, 2, 3})</code> 直接编译报错！（因为简写花括号只能用在变量声明初始化处！）。",
                r"<strong><code>java.util.Arrays</code> 必背高频工具方法</strong>：<br>• <code>Arrays.toString(arr)</code>：打印一维数组内容（直接打印 <code>arr</code> 只会输出类似 <code>[I@1b6d3586</code> 的哈希地址！）；<code>Arrays.deepToString(arr2d)</code> 打印二维数组；<br>• <code>Arrays.sort(arr)</code>：原地升序排序；<br>• <code>Arrays.copyOf(arr, newLen)</code>：新建数组拷贝（不共享底层内存）；<br>• <code>Arrays.equals(a, b)</code>：逐元素比较内容相等；<code>Arrays.binarySearch(arr, key)</code>：需先排序再二分查找。",
            ],
        ),
        diagram(
            "不规则二维数组 String[][] names = new String[3][] 的 JVM 栈+堆内存实景图",
            r"""
   [ 虚拟机栈 Stack ]              [ 堆内存 Heap ]
  +------------------+      +-----------------------------------+
  | names (0x100) ---+----->| [0x100] 外层 String[][] (length=3)|
  +------------------+      |   [0]: 0x200 ---------------------+--> [0x200] String[2]: {"张三", "李四"}
                            |   [1]: 0x300 ---------------------+--> [0x300] String[3]: {"王五", "赵六", "孙七"}
                            |   [2]: 0x400 ---------------------+--> [0x400] String[1]: {"周八"}
                            +-----------------------------------+

  关键属性:
    names.length    == 3  (外层行数)
    names[0].length == 2  (第0行独立长度)
    names[1].length == 3  (第1行独立长度，与第0行互不影响!)
""",
            r"注意：如果只写了 <code>String[][] names = new String[3][];</code> 却忘了给 <code>names[0] = new String[2];</code>，此时 <code>names[0]</code> 是 <code>null</code>，直接访问 <code>names[0][0]</code> 会立刻引爆 <code>NullPointerException</code>！",
        ),
        table(
            ["数组/可变参数写法", "是否合法？", "底层说明与真题出处"],
            [
                [ic("int[] a = new int[10];"), "<strong>合法</strong>", "自动默认初始化 10 个 <code>0</code>（2024 A 卷）"],
                [ic("int[] a = new int[10]{0};"), "<strong>编译报错！</strong>", "严禁动静混写（同时写长度和初始值列表，2024 原题）"],
                [ic("String[][] s = new String[3][];"), "<strong>合法</strong>", "外层定长、内层留空建锯齿数组（2024 填空 3 原题）"],
                [ic("String[][] s = new String[][3];"), "<strong>编译报错！</strong>", "高维（第一维）长度绝不可省"],
                [ic("Utils.add(new int[]{1, 2, 3});"), "<strong>合法</strong>", "匿名数组传给 <code>int...</code> 可变参数（2024 原题）"],
                [ic("Utils.add({1, 2, 3});"), "<strong>编译报错！</strong>", "简写 <code>{...}</code> 绝不能直接作实参（2024 原题）"],
            ],
        ),
        formula(
            "数组合法下标边界与 2024 编程题 1 差值法公式",
            [
                r"长度为 $n$ 的数组合法下标为 $0 \le i \le n - 1$，越界在运行期抛出 <code>ArrayIndexOutOfBoundsException</code>。",
                r"2024 程序设计 1（从多出 1 个数的乱序数组 <code>b[0..n]</code> 中找不在 <code>a[0..n-1]</code> 里的正整数）：求和相减法或全员异或法均可做到 $O(n)$ 时间、$O(1)$ 空间：",
                r"$$\text{diff} = \sum_{j=0}^{n} b[j] - \sum_{i=0}^{n-1} a[i] \qquad \text{或} \qquad \text{diff} = \left(\bigoplus_{i=0}^{n-1} a[i]\right) \oplus \left(\bigoplus_{j=0}^{n} b[j]\right)$$",
            ],
        ),
        derivation(
            "一步步拆解：数组引用赋值 b = a 为什么改了 b[0] 连 a[0] 也会变？",
            [
                r"执行 <code>int[] a = {10, 20}; int[] b = a; b[0] = 99;</code>。",
                r"<strong>步骤 1</strong>：<code>a</code> 是栈里的遥控器，存着堆数组地址 <code>0x500</code>。",
                r"<strong>步骤 2</strong>：<code>int[] b = a;</code> 并没有在堆里复制新数组，只是把地址 <code>0x500</code> 抄给了遥控器 <code>b</code>——现在 <code>a</code> 和 <code>b</code> 指向<strong>堆中同一个数组实体</strong>！",
                r"<strong>步骤 3</strong>：通过 <code>b[0] = 99</code> 改写 <code>0x500</code> 处第一个元素，再读 <code>a[0]</code> 自然变成 <strong><code>99</code></strong>！想要真正拷贝独立副本，必须用 <code>int[] b = Arrays.copyOf(a, a.length);</code> 或 <code>a.clone()</code>。",
            ],
        ),
        example(
            "真题演算：锯齿数组程序填空 + 编程题 1 满分模块化范本（2024 A 卷真题双杀）",
            r"（1）【2024 填空 3】补全不规则分组学生名单输入方法 <code>inputNames</code>；<br>"
            + r"（2）【2024 编程 1】写程序找出乱序数组 <code>b</code>（长 $n+1$）比数组 <code>a</code>（长 $n$）多出的那个正整数（要求放入 <code>prog.p01</code> 包且<strong>不要把逻辑全塞在 <code>main</code> 里</strong>）："
            + code_block(
                r"""// (1) 2024 填空 3：不规则二维数组
public String[][] inputNames() {
    Scanner scanner = new Scanner(System.in);
    int numberOfGroups = scanner.nextInt();
    String[][] names = new String[numberOfGroups][]; // 空(1)
    for (int i = 0; i < names.length; i++) {
        int n = scanner.nextInt();
        names[i] = new String[n];                    // 空(2)
        for (int j = 0; j < n; j++) {
            names[i][j] = scanner.next();
        }
    }
    return names;
}

// (2) 2024 编程 1：独立封装业务方法（满分防扣分范本！）
package prog.p01;
import java.util.Scanner;

public class FindNumber {
    public static long sum(int[] array) { // 用 long 防大量正整数求和溢出！
        long total = 0;
        for (int v : array) total += v;
        return total;
    }
    public static int findExtra(int[] a, int[] b) {
        return (int) (sum(b) - sum(a));
    }
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int[] a = new int[n];
        int[] b = new int[n + 1];
        for (int i = 0; i < n; i++) a[i] = sc.nextInt();
        for (int i = 0; i < n + 1; i++) b[i] = sc.nextInt();
        System.out.println(findExtra(a, b));
    }
}""",
                "2024 A 卷数组填空 + 基础编程满分范本",
            ),
            r"牢记华农 Java 编程题 1 的隐藏采分标准：① 首行写对题目要求的 <code>package</code>；② <strong>把核心算法抽成独立方法（如 <code>sum</code>、<code>findExtra</code>）</strong>，不要把所有逻辑一股脑堆进 <code>main</code>（评分标准明确写“全写 main 扣 0.5 分”！）！",
            [
                r"<strong>解析填空（1）与（2）</strong>：先用 <code>new String[numberOfGroups][]</code> 创建外层数组存放各组引用；再在每组读入人数 <code>n</code> 后，用 <code>new String[n]</code> 为第 <code>i</code> 组分配恰好容纳 <code>n</code> 个名字的内层数组。",
                r"<strong>解析编程题 1 亮点</strong>：用 <code>long</code> 类型累加 <code>sum(b) - sum(a)</code>，既把时间复杂度从暴力双重循环的 $O(n^2)$ 优化到 <strong>$O(n)$</strong>，又防止了大整数求和溢出 <code>int</code> 上限！",
            ],
            r"举一反三：2023 A 卷编程 1（统计圆内点个数）同样要拆出独立方法 <code>inCircle(cx, cy, r, x, y)</code> 返回 <code>Math.hypot(x - cx, y - cy) &lt; r</code>，并在 <code>main</code> 中按题干要求的精确中文格式输出！",
            tag="2024 A 卷真题",
        ),
        warn(
            "数组与可变参数 3 大高频雷区",
            [
                r"<strong>雷区 1：<code>int[] a = new int[5]{1,2,3,4,5};</code> 非法！</strong>有花括号就不能写数字长度，有数字长度就不能写花括号。",
                r"<strong>雷区 2：直接 <code>System.out.println(arr)</code> 打印不出数组元素！</strong>数组没重写 <code>toString()</code>，直接打印出来的是类型签名加哈希值（如 <code>[I@4eec7777</code>），必须调用 <code>Arrays.toString(arr)</code>！",
                r"<strong>雷区 3：可变参数 <code>int...</code> 不能与 <code>int[]</code> 同名重载！</strong>因为两者编译后的字节码方法签名完全一样，放在同一个类里会直接报重复定义编译错！",
            ],
        ),
        tip(
            "黑马数组与可变参口诀",
            r"<strong>动静初始化莫混搭，简写花括只认声明家；二维本质是套娃，高维定长低维拉；可变参数放尾吧，底层其实一维架！</strong>",
        ),
    ),
]
