# -*- coding: utf-8 -*-
"""
OOP-Java Study Guide — Part 2: Chapters 4 & 5 (ch = 3, 4)
覆盖第 4 章对象和类（JVM 三区模型、构造与 this、值传递与重载、static 与初始化顺序、四权限）
与第 5 章继承多态抽象类（super 构造链、Override 规则、多态动态绑定 vtable、final/抽象类/Object 与 10 分标准类模板）。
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
# 第 4 章（ch=3）：对象和类
# ==============================================================================

JAVA_CH3 = [
    section(
        "java-ch3-s1",
        "4.1 类与对象 JVM 三区内存模型、构造方法与 this 关键字",
        "核心基础",
        intuition(
            "零基础直觉：类是汽车设计图纸，对象才是开出工厂的实体车；而构造方法千万不能乱加 void！",
            [
                r"把 <strong>类（Class）</strong>想象成汽车工程师画在白纸上的<strong>蓝图图纸</strong>（规定了车有颜色、里程字段和启动方法），它本身不能开上路；只有当你按下 <strong><code>new Car()</code></strong> 这颗工厂按钮，JVM 才在<strong>堆内存</strong>里照着图纸造出一辆实打实的<strong>对象（Object / 实例）</strong>，并把这辆车的“车钥匙（内存地址）”交给你栈上的局部变量 <code>c</code>！",
                r"<strong>构造方法（Constructor）</strong>就是新对象刚出厂时的“装潢工”：名字必须与类名一模一样，<strong>绝不写任何返回类型（连 <code>void</code> 都绝对不能写！）</strong>。一旦你在构造方法前手滑加了 <code>void</code>（比如 <code>public void Student()</code>），编译器并不会报错，而是默默把它降格成了一个<strong>和类重名的普通方法</strong>——这是华农 2023 & 2024 连续两年必考的单选陷阱！",
                r"而 <strong><code>this</code></strong> 关键字直觉超级简单：站在对象内部，<strong><code>this</code> 就是指向“我自己这辆车”的隐藏遥控器</strong>！用来化解“形参名 <code>name</code> 与成员变量名 <code>name</code> 撞车”的尴尬，或者在构造方法第一行转发去调用本类的另一个构造方法 <code>this(...)</code>。",
            ],
        ),
        principle(
            "底层机理：JVM 三区对象创建全过程、构造方法五大铁律与 this 三大用法",
            [
                r'<strong><code>Student s = new Student("张三", 20);</code> 在 JVM 三区干的 4 件事</strong>：<br>① <strong>方法区</strong>：首次用到 <code>Student</code> 时加载 <code>Student.class</code> 字节码与方法元数据；<br>② <strong>堆区</strong>：<code>new</code> 在堆里开辟一块对象空间，先把所有实例成员变量<strong>赋予零值默认值</strong>（<code>name = null, age = 0</code>）；<br>③ <strong>执行初始化</strong>：按顺序执行显式赋值、实例初始化块，最后压栈执行构造方法把 <code>"张三", 20</code> 填进堆对象；<br>④ <strong>栈区</strong>：把堆对象首地址（如 <code>0x1020</code>）赋给 <code>main</code> 栈帧里的引用变量 <code>s</code>！',
                r"<strong>构造方法（Constructor）五大铁律（2023 & 2024 必考！）</strong>：<br>• <strong>铁律 1</strong>：方法名必须与类名<strong>完全一致</strong>（区分大小写）；<br>• <strong>铁律 2</strong>：<strong>不能写任何返回类型（包括 <code>void</code>！）</strong>，也不能写 <code>static / final / abstract</code>；<br>• <strong>铁律 3（默认构造消失陷阱！）</strong>：如果类里一个构造方法都没写，编译器自动送一个无参构造 <code>public 类名() {}</code>；<strong>一旦你手动写了哪怕 1 个有参构造，编译器立刻收回免费赠送的无参构造！</strong>（若还要 <code>new 类名()</code> 必须手写补回无参构造！）；<br>• <strong>铁律 4</strong>：多个构造方法之间构成重载；<br>• <strong>铁律 5</strong>：不能被子类继承，但子类构造可用 <code>super(...)</code> 调用。",
                r"<strong><code>this</code> 关键字的三大用法（2023 A 卷单选原题！）</strong>：<br>① <strong>区分同名成员变量与局部变量</strong>：<code>this.name = name;</code>；<br>② <strong>调用本类其他实例方法</strong>：<code>this.show();</code>（可省略 <code>this.</code>）；<br>③ <strong>在构造方法内调用本类另一个重载构造方法</strong>：<code>this(0, 0);</code>——<strong>死规矩：必须写在构造方法体的第一条可执行语句！</strong>且不能形成递归死循环（不能 A 调 B 又 B 调 A），也不能和 <code>super(...)</code> 同时出现（因为俩人都抢第一行！）。",
            ],
        ),
        diagram(
            "Student s = new Student(\"张三\", 20) 的 JVM 三区内存联动图",
            r"""
  [ 方法区 Method Area ]       [ 虚拟机栈 Stack ]           [ 堆内存 Heap ]
 +----------------------+     +------------------+     +--------------------------+
 | Student.class 元数据  |     | main() 栈帧       |     | [0x1020] Student 实例对象 |
 |  - 字段: name, age   |     |   s = 0x1020 ----+---->|   类指针 --> Student.class|
 |  - 方法: Student(..) |     +------------------+     |   name = "张三" (0x88)    |
 |  - 方法: getName()   |     | Student() 栈帧    |     |   age  = 20              |
 +----------------------+     |   this = 0x1020 -+---->+--------------------------+
                              |   name = "张三"   |
                              |   age  = 20      |   (构造方法执行完，此栈帧立刻弹出销毁!)
                              +------------------+
""",
            r"细看：构造方法执行时，JVM 偷偷把刚建好的堆地址 <code>0x1020</code> 当作隐含第 0 个参数 <strong><code>this</code></strong> 传进了构造方法栈帧！",
        ),
        table(
            ["对比项", "成员变量（实例字段）", "局部变量（方法内/形参）"],
            [
                ["<strong>存放内存区</strong>", "<strong>堆内存（Heap）</strong>随对象而生", "<strong>虚拟机栈（Stack）</strong>随栈帧而生"],
                ["<strong>有无默认值</strong>", "<strong>有</strong>（<code>0 / 0.0 / false / null</code>）", "<strong>无！</strong>使用前必须显式赋值，否则编译报错"],
                ["<strong>权限修饰符</strong>", "可用 <code>private/protected/public/static</code>", "<strong>禁止</strong>权限修饰符和 <code>static</code>（仅可用 <code>final</code>）"],
                ["<strong>生命周期</strong>", "随对象创建而存在，随对象被 GC 回收而消亡", "随方法调用入栈存在，方法结束弹栈即销毁"],
            ],
        ),
        formula(
            "构造方法与 this(...) 调用合法性速检式",
            [
                r"$$\text{合法构造} \iff (\text{方法名} \equiv \text{类名}) \land (\text{无返回类型且无 }\texttt{void}), \qquad \texttt{this(...)}\ \text{必须位于首行第 1 句}$$",
            ],
        ),
        derivation(
            "一步步排雷：为什么 Choice02 里写着 3 个同名方法，构造方法却只有 2 个？（2023 A 卷单选原题）",
            [
                r"看 2023 A 卷原题代码：<code>public class Choice02 { private int data; public Choice02() { this.data = 1; } public void Choice02(int data) { this.data = data; } public Choice02(String s) { this.data = Integer.parseInt(s); } }</code>。",
                r"<strong>逐个验明正身</strong>：<br>• <code>public Choice02()</code>：与类同名、无返回类型 → <strong>是构造方法（第 1 个）</strong>；<br>• <code>public void Choice02(int data)</code>：<strong>前面多了一个 <code>void</code>！</strong>虽然语法允许普通方法与类重名，但它绝不是构造方法！如果此时写 <code>new Choice02(10)</code> 会直接编译报错！<br>• <code>public Choice02(String s)</code>：与类同名、无返回类型 → <strong>是构造方法（第 2 个）</strong>。",
                r"<strong>结论</strong>：构造方法个数只有 <strong>2 个</strong>！考场遇到“数构造方法个数”题，眼睛直接扫描每个签名里有没有藏着 <code>void</code>！",
            ],
        ),
        example(
            "真题演练：构造方法辨析与 this(...) 构造链复用（2023 & 2024 A 卷真题合并）",
            r"已知类 <code>Point</code> 有如下定义，请补全无参构造方法（要求调用有参构造初始化为 <code>(0, 0)</code>），并判断注释中的语句是否合法："
            + code_block(
                r"""public class Point {
    private int x, y;
    public Point(int x, int y) {
        this.x = x;
        this.y = y;
    }
    // 要求：定义无参构造，内部调用有参构造初始化 x=0, y=0
    public Point() {
        this(0, 0);                 // 必须位于构造方法体第一条语句！
        // Point(0, 0);             // ❌ 语法错误！不能直接用类名调构造方法
    }
    public void Point(int x) { }    // ⚠️ 合法语法，但它是普通方法，不是构造方法！
}""",
                "构造方法与 this(...) 链式调用标准写法",
            ),
            r"记住两个唯一：在构造方法内复用同类构造，<strong>只能写 <code>this(实参)</code>，绝不能写 <code>类名(实参)</code>，且必须霸占第 1 行！</strong>",
            [
                r"<strong>核验 <code>this(0, 0);</code></strong>：无参构造首行直接调用 <code>Point(int, int)</code>，将 <code>x, y</code> 初始化为 <code>0</code>，完全符合 2023 A 卷单选原题要求。",
                r'<strong>排错常见干扰项</strong>：<code>System.out.println("init"); this(0, 0);</code> 编译报错（<code>this(...)</code> 不在第一行）；<code>Point(0, 0);</code> 编译报错（构造方法不能像普通方法直接调）。',
            ],
            r"面向对象封装好习惯：把所有字段设为 <code>private</code>，对外提供 <code>public</code> 的 <code>getXxx()</code> / <code>setXxx()</code>（其中 <code>boolean</code> 类型的 getter 规范命名为 <strong><code>isXxx()</code></strong>，例如 2023 编程题 <code>User.isActivated()</code>！）。",
            tag="2023/2024 真题必考",
        ),
        warn(
            "类与构造方法 3 大考场陷阱",
            [
                r"<strong>陷阱 1：加了 <code>void</code> 变成普通方法！</strong>2023 与 2024 连续两年 A 卷单选第一题都考了这个陷阱，睁大眼睛看返回类型位！",
                r"<strong>陷阱 2：写了有参构造后忘记手补无参构造</strong>，导致子类默认调用 <code>super()</code> 或外部写 <code>new Foo()</code> 直接编译报错！",
                r"<strong>陷阱 3：在 <code>static</code> 静态方法里使用 <code>this</code></strong>。静态方法属于类而不是具体对象，方法体里<strong>绝对不能出现 <code>this</code> 或 <code>super</code></strong>！",
            ],
        ),
        tip(
            "宋红康类与构造速记口诀",
            r"<strong>构造同名不写返，加了 void 变普汉；手写有参默无散，this 调构霸首行；封装私有加 get/set，布尔取值 is 打头！</strong>",
        ),
    ),
    section(
        "java-ch3-s2",
        "4.2 参数传递机制（Java 只有值传递！）与方法重载（Overload）规则",
        "必考易错",
        intuition(
            "零基础直觉：为什么传 int 进方法改不动外面的值，传对象进方法却能改对象属性，但“换个新对象”又改不动？",
            [
                r"无数初学者背错了结论，以为“Java 基本类型是值传递，对象是引用传递”。<strong>错！Java 语言规范铁板钉钉地规定：Java 中永远只有唯一一种参数传递机制——按值传递（Pass-by-Value）！</strong>",
                r"把<strong>“基本类型”</strong>想象成一张写着数字 <code>10</code> 的便签纸，把<strong>“对象引用”</strong>想象成一台电视机的<strong>遥控器（上面刻着电视机地址 <code>0x200</code>）</strong>：<br>• 传基本类型时，把数字 <code>10</code> 复印一份交给方法——方法把复印件涂改成 <code>99</code>，外面的原便签依然是 <code>10</code>；<br>• 传对象时，把<strong>遥控器复制一把一模一样的</strong>交给方法（两把遥控器对着同一台电视机 <code>0x200</code>）！<br>  ① 如果方法拿着复制遥控器<strong>按频道键</strong>（<code>d.setX(20)</code>）→ 电视机本体被改了，外面看电视当然变成 <code>20</code>！<br>  ② 如果方法把手里那把复制遥控器<strong>重新配对到另一台新电视 <code>0x999</code></strong>（<code>d = new Data(99, 99)</code>）→ 外面那把原遥控器依然死死指着老电视 <code>0x200</code>，毫发无损！",
                r"这就是为什么叫<strong>“按引用值传递”</strong>——拷贝的是地址值，而不是变量本身的别名！",
            ],
        ),
        principle(
            "底层机理：按值传递双场景剖析与方法重载（Overload）精准判定",
            [
                r"<strong>参数按值传递的三种考场经典模型</strong>：<br>① <strong>基本类型形参（<code>int, double...</code>）</strong>：方法内怎么改形参，外部实参<strong>永远不变</strong>；<br>② <strong>对象引用形参——修改内部状态（如 <code>data.setX(...)</code>、<code>arr[0] = 9</code>）</strong>：形参和实参存着相同的堆地址，修改堆中对象/数组内容，<strong>外部立即可见</strong>（2023 A 卷阅读程序 4 原题！）；<br>③ <strong>对象引用形参——重新指向新对象（如 <code>data = new Data(...)</code> 或 <code>swap(a, b)</code> 交换两引用）</strong>：只改了形参局部变量里存的地址，<strong>外部实参指向纹丝不动</strong>！（因此 Java 写不出能直接交换两个外部引用变量或两个 <code>int</code> 的 <code>swap(a, b)</code> 方法！）。",
                r"<strong>方法重载（Overload）判定铁律（2023 & 2024 A 卷连续两年必考单选！）</strong>：<br>在<strong>同一个类（或继承体系）中</strong>，允许存在多个<strong>同名方法</strong>，充要条件只有一句话——<strong>两同两不同？不！是“一名同，参表异”！</strong><br>• <strong>必须相同</strong>：方法名完全相同；<br>• <strong>必须不同（至少满足其一）</strong>：参数列表的<strong>① 参数个数不同</strong>，或 <strong>② 参数类型不同</strong>，或 <strong>③ 不同类型参数的顺序不同</strong>（如 <code>(int, double)</code> vs <code>(double, int)</code>，2023 原题！）；<br>• <strong>绝对无关（不能用来区分重载！）</strong>：<strong>返回值类型、访问权限修饰符（<code>public/private</code>）、<code>static</code>、形参变量名（如 <code>(int a, int b)</code> vs <code>(int x, int y)</code>）</strong>！如果参数列表一模一样，仅改返回类型或权限修饰符，直接<strong>编译报错（方法重复定义）</strong>！",
            ],
        ),
        diagram(
            "2023 A 卷阅读程序 4：modify(Data d1) 按引用值传递 JVM 栈+堆全景追踪图",
            r"""
源码: Data d1 = new Data(10, 10);   Data d2 = modify(d1);
      static Data modify(Data data) { data.setX(20); data.setY(20); return data; }

  [ 虚拟机栈 Stack ]                       [ 堆内存 Heap ]
 +-----------------------+
 | modify() 栈帧          |                +------------------------+
 |   data = 0x500 -------+-------+------->| [0x500] Data 实例对象   |
 |   return 0x500        |       |        |   x: 10  ===>  20      |
 +-----------------------+       |        |   y: 10  ===>  20      |
 | main() 栈帧            |       |        +------------------------+
 |   d1 = 0x500 ---------+-------+             ^
 |   d2 = 0x500 ---------+---------------------+ (接收 modify 返回的 0x500!)
 +-----------------------+

  结果瞬间秒杀:
    d1 == d2  --> 0x500 == 0x500 --> true!
    d1.x=20, d1.y=20  且  d2.x=20, d2.y=20! (俩遥控器指着同一台电视机!)
""",
            r"对比：如果 <code>modify</code> 里写的是 <code>data = new Data(20, 20); return data;</code>，那么 <code>d1</code> 仍指 <code>0x500 (10,10)</code>，<code>d2</code> 指向新对象 <code>0x600 (20,20)</code>，此时 <code>d1 == d2</code> 就变成 <strong><code>false</code></strong>！",
        ),
        table(
            ["已有方法 <code>public int process(int x, int y)</code>", "新增候选方法签名", "能否构成合法重载？", "核心原因"],
            [
                ["改参数个数", ic("public int process(int x)"), "<strong>合法重载</strong>", "参数个数不同（1 vs 2）"],
                ["改参数类型", ic("public void process(double x, double y)"), "<strong>合法重载</strong>", "参数类型不同（返回类型顺便改无所谓）"],
                ["改异类参数顺序", ic("public double sum(double d, int x)") + " vs " + ic("(int, double)"), "<strong>合法重载</strong>", "不同类型参数顺序不同（2023 A 卷原题！）"],
                ["仅改返回类型", ic("public double process(int x, int y)"), "<strong>编译报错！</strong>", "参数列表完全相同，调用 <code>process(1,2)</code> 有歧义"],
                ["仅改形参名/修饰符", ic("private static int process(int a, int b)"), "<strong>编译报错！</strong>", "形参名与修饰符不属于方法签名（2024 A 卷原题！）"],
            ],
        ),
        formula(
            "Java 编译器识别方法重载的唯一方法签名（Method Signature）",
            [
                r"$$\text{Method Signature} = \langle\ \text{方法名},\ (\text{参数}_1\text{类型},\ \text{参数}_2\text{类型},\ \dots,\ \text{参数}_k\text{类型})\ \rangle$$",
                r"记住：<strong>返回类型、修饰符、异常列表、形参名全都不在方法签名之内！</strong>",
            ],
        ),
        derivation(
            "一步步辨析：重载方法匹配优先级（精确匹配 → 自动类型提升 → 装箱 → 可变参数）",
            [
                r"如果类里同时有 <code>void f(int x)</code>、<code>void f(long x)</code>、<code>void f(Integer x)</code>、<code>void f(int... x)</code>，调用 <code>f(5)</code> 进哪一个？",
                r"<strong>JVM 编译期静态绑定优先级（从高到低）</strong>：<br>1. <strong>精确匹配</strong> <code>f(int)</code>（命中！）；<br>2. 若无 <code>int</code>，按基本类型<strong>自动宽化</strong>选最近的 <code>f(long)</code>；<br>3. 若无宽化，选<strong>自动装箱</strong> <code>f(Integer)</code>；<br>4. <strong>可变参数 <code>f(int...)</code> 永远垫底！</strong>",
            ],
        ),
        example(
            "真题演算：参数传递追踪 + 重载陷阱判定（2023 & 2024 A 卷原题）",
            r"写出下面 2023-12 A 卷阅读程序 4 的精确运行结果，并回答：如果再给 <code>Main</code> 类增加 <code>public static void modify(Data d)</code> 能否通过编译？"
            + code_block(
                r"""class Data {
    private int x, y;
    public Data(int x, int y) { this.x = x; this.y = y; }
    public int getX() { return x; }
    public int getY() { return y; }
    public void setX(int x) { this.x = x; }
    public void setY(int y) { this.y = y; }
}
public class Main {
    public static Data modify(Data data) {
        data.setX(data.getX() + 10);
        data.setY(data.getY() + 10);
        return data;
    }
    public static void main(String[] args) {
        Data d1 = new Data(10, 10);
        Data d2 = modify(d1);
        System.out.println(d1 == d2);
        System.out.printf("d1.x=%d,d1.y=%d\n", d1.getX(), d1.getY());
        System.out.printf("d2.x=%d,d2.y=%d\n", d2.getX(), d2.getY());
    }
}""",
                "2023 A 卷阅读程序 4 原题",
            ),
            r"画栈+堆指针图：<code>d1</code>、形参 <code>data</code>、返回值 <code>d2</code> 全程都是同一个堆地址 <code>0x500</code>！另外检查重载只看签名 <code>modify(Data)</code>，不看返回值！",
            [
                r"<strong>步骤 1</strong>：<code>new Data(10, 10)</code> 在堆中创建对象 <code>0x500</code>，<code>d1 = 0x500</code>。",
                r"<strong>步骤 2</strong>：<code>modify(d1)</code> 把 <code>0x500</code> 传给 <code>data</code>，调用 <code>setX(20)</code>、<code>setY(20)</code> 修改了 <code>0x500</code> 内部字段，并原封不动返回 <code>0x500</code> 赋给 <code>d2</code>。",
                r"<strong>步骤 3（精准输出）</strong>：<br><code>true</code><br><code>d1.x=20,d1.y=20</code><br><code>d2.x=20,d2.y=20</code>",
                r"<strong>附加重载问答题</strong>：<strong>不能通过编译！</strong>因为原方法与新增方法签名完全相同（都是 <code>modify(Data)</code>），仅返回类型从 <code>Data</code> 改为 <code>void</code> <strong>绝对不构成重载</strong>！",
            ],
            r"对比 2024 A 卷阅读程序 1（<code>Node node2 = (Node) node1.clone();</code>）：因为 <code>clone()</code> 在堆上新建了独立对象 <code>0x600</code>，所以 <code>node1 == node2</code> 为 <strong><code>false</code></strong>，修改 <code>node2</code> 绝不影响 <code>node1</code>！两道真题一对比，引用机制彻底通透！",
            tag="2023 A 卷 5 分真题",
        ),
        warn(
            "值传递与重载 3 大考场避坑",
            [
                r"<strong>避坑 1：认为“改了参数对象属性就说明是引用传递”</strong>。错！Java 只有值传递，传对象时传递的是“对象引用地址的副本”。",
                r"<strong>避坑 2：误把仅改返回类型当成方法重载</strong>。2024 A 卷单选直接考了 <code>public int process(int x, int y)</code> 改成 <code>double</code> 返回值或改 <code>private</code> 权限，统统编译报错！",
                r"<strong>避坑 3：重载是编译期静态绑定（看形参声明类型）</strong>，而重写（Override）才是运行期动态绑定（看实际对象类型）！",
            ],
        ),
        tip(
            "值传递与重载速记口诀",
            r"<strong>Java 只有值传递：基本拷数值，对象拷地址；改堆内属性外面见，换新指向外面不变！重载只看名与参（个数类型顺序异），返回修饰名皆无关！</strong>",
        ),
    ),
    section(
        "java-ch3-s3",
        "4.3 static 静态成员、类/对象初始化顺序与四大访问权限",
        "必考表格",
        intuition(
            "零基础直觉：static 成员像宿舍楼的“公共饮水机”，全楼同学共享这一台；而普通成员是每人床头自己的水杯！",
            [
                r'假设一个班有 50 个 <code>Student</code> 对象：每个人的姓名 <code>name</code>、成绩 <code>score</code> 都不一样，必须各自存一份在堆里的对象本体中（<strong>实例成员</strong>）；但“学校名称 <code>school = "华南农业大学"</code>”和“全班总人数计数器 <code>count</code>”是全班共享的！如果 50 个对象各存一份，既浪费内存又难以同步。',
                r"加上 <strong><code>static</code></strong> 修饰后，它就脱离了具体对象，直接住进<strong>方法区</strong>里属于<strong>整个类</strong>，哪怕你一个对象都还没 <code>new</code>，都能直接通过 <strong><code>类名.静态方法()</code></strong> 调用（比如 <code>Math.sqrt(9)</code>、<code>Arrays.sort(a)</code>）！",
                r"正因为“公共饮水机”在还没学生入住（对象诞生）前就造好了，所以记住一条天然逻辑：<strong>静态方法里绝不能直接用非静态成员或 <code>this</code></strong>（饮水机根本不知道你说的是哪个同学的水杯！），但非静态方法里可以随便访问静态成员（每个同学都知道楼道饮水机在哪！）。",
            ],
        ),
        principle(
            "底层机理：static 三大特性、初始化执行铁律顺序与四大访问权限矩阵",
            [
                r"<strong><code>static</code> 静态成员四大核心规则（2023 A 卷单选原题！）</strong>：<br>① <strong>归属与存储</strong>：属于类本身，存放在方法区，随类加载而诞生（只加载一次！），所有实例对象共享同一份；<br>② <strong>推荐调用方式</strong>：<strong><code>类名.静态成员</code></strong>（如 2023 原题：想让任何类都能 <code>Choice08.method();</code> 调用，修饰符必须同时加 <strong><code>public static</code></strong>！）；<br>③ <strong>访问边界</strong>：静态上下文（<code>static</code> 方法/静态块）<strong>只能直接访问静态成员</strong>，不能直接访问实例字段/实例方法，也<strong>禁用 <code>this</code> 和 <code>super</code></strong>；实例方法则可自由访问静态与实例成员；<br>④ <strong>生命周期</strong>：静态变量常驻直到类卸载；<code>static</code> <strong>不能修饰局部变量</strong>！",
                r"<strong>单类与继承体系的初始化执行绝对顺序（高频阅读程序杀手！）</strong>：<br>• <strong>单个类首次 <code>new</code> 时</strong>：<code>静态变量/静态代码块（按代码上下顺序，全生命周期仅执行 1 次！）</code> → <code>实例变量显式赋值 / 实例初始化块（每次 new 都执行）</code> → <code>构造方法体</code>；<br>• <strong>存在父子类继承关系 <code>new Child()</code> 时（口诀：先静后实，先父后子！）</strong>：<br>  ① <strong>父类静态</strong>变量 &amp; 静态代码块（仅首次加载）<br>  ② <strong>子类静态</strong>变量 &amp; 静态代码块（仅首次加载）<br>  ③ <strong>父类实例</strong>变量 &amp; 实例代码块 → ④ <strong>父类构造方法</strong><br>  ⑤ <strong>子类实例</strong>变量 &amp; 实例代码块 → ⑥ <strong>子类构造方法</strong>！<br>  （若第 2 次 <code>new Child()</code>，①② 静态阶段<strong>不再执行</strong>，直接从 ③→④→⑤→⑥ 开始！）",
                r"<strong>四大访问权限修饰符（由严到宽严格递增，必背矩阵！）</strong>：<br>"
                + ic("private（仅本类） < 缺省 default（本类 + 同包） < protected（本类 + 同包 + 异包子类） < public（全宇宙任意类）")
                + r"<br>注意顶层外部类本身只能用 <strong><code>public</code> 或 缺省（不写）</strong> 修饰，绝对不能用 <code>private</code> 或 <code>protected</code> 修饰顶层类！",
            ],
        ),
        table(
            ["访问修饰符", "本类内部", "同包其他类/子类", "不同包的子类", "不同包的非子类"],
            [
                [ic("private"), "✅", "❌", "❌", "❌"],
                ["缺省（不写 / package-private）", "✅", "✅", "❌", "❌"],
                [ic("protected"), "✅", "✅", "✅", "❌"],
                [ic("public"), "✅", "✅", "✅", "✅"],
            ],
        ),
        diagram(
            "父子类继承初始化顺序时间轴（首次 new Child() vs 第二次 new Child()）",
            r"""
首次执行 new Child():
  [类加载阶段 - 仅触发1次]
    (1) Parent 静态变量 & static{}  ===>  (2) Child 静态变量 & static{}
                                                    |
  [对象实例化阶段 - 每次 new 都跑一遍]                 v
    (3) Parent 实例变量 & {}  ===>  (4) Parent() 构造方法
                                                    |
                                                    v
    (5) Child  实例变量 & {}  ===>  (6) Child()  构造方法

第二次执行 new Child():
    直接跳过 (1)(2)，只跑: (3) -> (4) -> (5) -> (6) !!
""",
            r"做类加载顺序阅读题时，拿笔在代码旁边标出 <code>1静父、2静子、3实父、4构父、5实子、6构子</code> 六个数字，一行不漏稳拿满分！",
        ),
        formula(
            "四大访问权限可见集合严格偏序关系",
            [
                r"$$\texttt{private} \subsetneq \texttt{default(同包)} \subsetneq \texttt{protected} \subsetneq \texttt{public}$$",
            ],
        ),
        derivation(
            "一步步追踪：连续两次 new Sub() 的精准打印顺序（静态块 vs 实例块 vs 构造）",
            [
                r'看代码：<code>Base</code> 含 <code>static{print("1");}</code>、<code>{print("2");}</code>、<code>Base(){print("3");}</code>；<code>Sub extends Base</code> 含 <code>static{print("4");}</code>、<code>{print("5");}</code>、<code>Sub(){print("6");}</code>。',
                r"<strong>执行第 1 次 <code>new Sub()</code></strong>：<br>• 先触发类加载（父静 → 子静）：打印 <strong><code>1</code></strong> → <strong><code>4</code></strong>；<br>• 再初始化父类对象（父实 → 父构）：打印 <strong><code>2</code></strong> → <strong><code>3</code></strong>；<br>• 最后初始化子类对象（子实 → 子构）：打印 <strong><code>5</code></strong> → <strong><code>6</code></strong>；<br>第 1 次输出：<strong><code>142356</code></strong>！",
                r"<strong>紧接着执行第 2 次 <code>new Sub()</code></strong>：<br>• 两个类都已经加载过，静态块永不重跑！直接跑父实→父构→子实→子构，输出：<strong><code>2356</code></strong>！",
            ],
        ),
        example(
            "真题演练：static 调用权限 + 代码块初始化顺序追踪（含 2023 A 卷与考纲精选）",
            r"写出下面完整 Java 程序的运行结果，并说明为什么 <code>Choice08.method()</code> 必须加 <code>public static</code>："
            + code_block(
                r"""class Counter {
    private static int total = 0;
    private int id;

    static {
        total = 100;
        System.out.println("Static Block: total=" + total);
    }
    {
        total++;
        id = total;
        System.out.println("Instance Block: id=" + id);
    }
    public Counter() {
        System.out.println("Constructor: id=" + id);
    }
    public static int getTotal() { return total; }
}
public class InitDemo {
    public static void main(String[] args) {
        new Counter();
        new Counter();
        System.out.println("Final total=" + Counter.getTotal());
    }
}""",
                "静态块、实例块与构造方法执行顺序完整追踪",
            ),
            r"死守铁律：<strong>静态块只在首次加载类时跑 1 次；每次 <code>new</code> 先跑实例块再跑构造方法；<code>static</code> 字段 <code>total</code> 被所有对象共享累加！</strong>",
            [
                r"<strong>第 1 次 <code>new Counter()</code></strong>：<br>① 类首次加载，静态块把 <code>total</code> 设为 100 → 输出 <code>Static Block: total=100</code>；<br>② 实例块执行 <code>total++</code>（变 101）、<code>id = 101</code> → 输出 <code>Instance Block: id=101</code>；<br>③ 构造方法执行 → 输出 <code>Constructor: id=101</code>。",
                r"<strong>第 2 次 <code>new Counter()</code></strong>：<br>① 静态块不再执行！<br>② 实例块执行 <code>total++</code>（共享变量变 102！）、<code>id = 102</code> → 输出 <code>Instance Block: id=102</code>；<br>③ 构造方法执行 → 输出 <code>Constructor: id=102</code>。",
                r"<strong>最后一句</strong>：通过类名直接调用 <code>Counter.getTotal()</code>，输出 <code>Final total=102</code>！",
            ],
            r"回扣 2023 A 卷单选：要让程序中<strong>任何类</strong>都能直接用 <code>Choice08.method();</code> 调用，访问权限必须选最大 <strong><code>public</code></strong>，无需创建对象就能通过类名调必须加 <strong><code>static</code></strong>，组合即 <strong><code>public static</code></strong>！",
            tag="初始化顺序必考",
        ),
        warn(
            "static 与访问权限 3 大高频陷阱",
            [
                r"<strong>陷阱 1：误以为不同包的子类可以继承父类的“缺省（不写修饰符）”成员！</strong>错！缺省权限仅限<strong>同包</strong>；不同包的子类只能继承 <strong><code>protected</code> 和 <code>public</code></strong>（2023 A 卷单选原题考了跨包继承个数！）。",
                r"<strong>陷阱 2：用 <code>null</code> 对象引用调用静态方法竟然不报空指针！</strong>例如 <code>Counter c = null; c.getTotal();</code> 能正常运行，因为编译器在编译期就把它直接翻译成了 <code>Counter.getTotal()</code>（但工程中严禁这样写，必须用类名调用！）。",
                r"<strong>陷阱 3：静态变量未赋初值时的默认值也是 <code>0 / false / null</code></strong>，与普通成员变量一致。",
            ],
        ),
        tip(
            "static 与初始化顺序速记口诀",
            r"<strong>静态属类方法区，不能直接碰实例；初始化顺序六字真言：先静后实、先父后子，静态一生只一次！权限从小排到大：私(本) 缺(包) 保(包+异子) 公(全)！</strong>",
        ),
    ),
]


# ==============================================================================
# 第 5 章（ch=4）：继承、多态与抽象类
# ==============================================================================

JAVA_CH4 = [
    section(
        "java-ch4-s1",
        "5.1 继承边界、super 构造链与方法重写（Override）规则",
        "核心大题",
        intuition(
            "零基础直觉：儿子出生前必须先把老爸的骨架搭好（super 构造链），而“重写”就是儿子升级老爸的旧技能！",
            [
                r"Java 中类之间采用<strong>单继承</strong>（一个亲爹，<code>extends</code> 后面只能写 1 个父类；不写父类时默认亲爹是万物始祖 <strong><code>java.lang.Object</code></strong>），为什么不允许像 C++ 那样多继承类？为了彻底消灭“两个亲爹都有同名 <code>eat()</code> 方法到底听谁的”菱形继承灾难！（想要多能力扩展，Java 专门提供了可以多实现的<strong>接口</strong>！）",
                r"创建一个子类对象 <code>new Child()</code> 时，内存里并不是两块分开的空间，而是在<strong>同一个堆对象里，先铺好父类的私有+公有字段地基，再在上面盖子类的扩展楼层</strong>！因此子类的每一个构造方法第一行，都必须先调一次父类构造方法 <strong><code>super(...)</code></strong> 把地基打牢——哪怕你一行 <code>super()</code> 都没写，<code>javac</code> 编译器也会偷偷在第一行帮你插一句隐式的 <strong><code>super();</code></strong>！",
            ],
        ),
        principle(
            "底层机理：继承可见性计数、super 构造链规则与 Override“两同两小一大”",
            [
                r"<strong>子类到底继承了父类哪些成员？（2023 & 2024 A 卷连续两年必考“数继承方法个数”！）</strong>：<br>• <strong>绝对不继承</strong>：① 父类的 <strong><code>private</code> 成员</strong>（虽然占子类堆对象空间，但子类无权直接访问，只能通过父类的 <code>public/protected</code> getter/setter 间接访问）；② 父类的<strong>构造方法</strong>（只能 <code>super(...)</code> 调用，不叫继承！）；③ 父类的 <strong><code>static</code> 静态方法</strong>（静态方法属于父类，不被多态覆盖，只可隐藏）；<br>• <strong>同包继承（2024 A 卷）</strong>：继承父类的 <strong>缺省 + <code>protected</code> + <code>public</code></strong> 非静态实例方法；<br>• <strong>跨包继承（2023 A 卷）</strong>：连缺省也不可见！仅继承父类的 <strong><code>protected</code> + <code>public</code></strong> 非静态实例方法！",
                r"<strong><code>super(...)</code> 构造链三大死规矩（2023 A 卷阅读程序 3 必杀考点！）</strong>：<br>① 子类构造方法第一行，若未显式写 <code>super(...)</code> 也未写 <code>this(...)</code>，编译器<strong>必定自动插入无参的 <code>super();</code></strong>！<br>② 如果父类只写了有参构造、没写无参构造，而子类也没显式写 <code>super(实参)</code>，编译器插入的 <code>super();</code> 找不到父类无参构造，<strong>立刻编译报错！</strong><br>③ <code>super(...)</code> 与 <code>this(...)</code> 都要抢占构造方法体第一行，因此<strong>二者绝不能同时出现在同一个构造方法里</strong>！",
                r"<strong>方法重写/覆盖（Override）“两同两小一大”铁律（2023 & 2024 连考单选！）</strong>：<br>• <strong>两同</strong>：<strong>方法名</strong>必须相同、<strong>参数列表</strong>必须完全相同（参数变了就成了重载 Overload，加 <code>@Override</code> 会直接报错！）；<br>• <strong>两小</strong>：① <strong>返回值类型更小或相等</strong>（基本类型/<code>void</code> 必须一模一样；引用类型允许<strong>协变返回</strong>——子类重写返回的类型可以是父类返回类型的子类，如父返 <code>Base</code> 子可返 <code>Derived</code>，但绝不能父返 <code>String</code> 子返 <code>Object</code>！）；② <strong>抛出的必检异常类型更小或相等</strong>（或不抛异常）；<br>• <strong>一大</strong>：<strong>访问权限必须更大或相等</strong>（如父为 <code>protected</code>，子可为 <code>protected</code> 或 <code>public</code>，绝不能降级为缺省或 <code>private</code>！）。<br>• <strong>三大不可重写禁区</strong>：<code>private</code> 方法、<code>final</code> 方法、<code>static</code> 方法（均不能被 Override！）。",
            ],
        ),
        diagram(
            "2023 A 卷阅读程序 3：A -> B -> C 三层构造链隐式 super() 逐层调用图",
            r"""
源码关键:
  class A { A(){ print("A"); }   A(String s){ print("A with "+s); } }
  class B extends A { B(){ this("None"); }  B(String s){ /* 隐式插入 super()! */ print("B with "+s); } }
  class C extends B { C(){ print("C"); }    C(String s){ super(s); print("C with "+s); } }

执行 new C("Hello") 的栈帧压栈与打印顺序:
  1. 进入 C(String "Hello")
       |── 首行显式调用 super("Hello") ──> 2. 进入 B(String "Hello")
                                                |── 首行未写 super/this! 编译器暗插 super()!
                                                v
                                           3. 进入 A() 无参构造 ──> 打印 "A"  (不是 A with Hello!)
                                                | (返回 B)
                                                v
                                           4. B(String) 继续执行 ──> 打印 "B with Hello"
       | (返回 C)
       v
  5. C(String) 继续执行 ──────────────────> 打印 "C with Hello"
""",
            r'最毒的坑就在 <code>B(String s)</code> 里：虽然传了参数 <code>"Hello"</code> 给 <code>B</code>，但 <code>B</code> 没显式写 <code>super(s)</code>，所以编译器偷偷插的是<strong>无参 <code>super()</code></strong>，调的是 <code>A()</code> 而不是 <code>A(String)</code>！',
        ),
        table(
            ["对比维度", "方法重载 (Overload)", "方法重写 / 覆盖 (Override)"],
            [
                ["<strong>发生位置</strong>", "同一个类内（或父子类间）", "<strong>必须发生在父子类继承/实现关系中</strong>"],
                ["<strong>方法名与参数列表</strong>", "方法名同，<strong>参数列表必须不同</strong>", "方法名同，<strong>参数列表必须完全相同</strong>"],
                ["<strong>返回值类型</strong>", "无任何限制", "基本类型须相同；引用类型须<strong>协变（≤父类）</strong>"],
                ["<strong>访问权限</strong>", "无任何限制", "必须<strong>大于或等于</strong>父类被重写方法权限"],
                ["<strong>绑定时机</strong>", "编译期静态绑定", "<strong>运行期动态绑定（多态基石！）</strong>"],
            ],
        ),
        formula(
            "重写方法合法性的“两同两小一大”形式化核验",
            [
                r"$$\text{Sig}_{\text{sub}} = \text{Sig}_{\text{super}}, \quad \text{Ret}_{\text{sub}} \preceq \text{Ret}_{\text{super}}, \quad \text{Throws}_{\text{sub}} \subseteq \text{Throws}_{\text{super}}, \quad \text{Access}_{\text{sub}} \ge \text{Access}_{\text{super}}$$",
            ],
        ),
        derivation(
            "一步步核验：同包 vs 跨包“子类继承了父类几个方法？”（2024 & 2023 A 卷对比）",
            [
                r"假设父类 <code>Parent</code> 定义了 5 个方法：<code>private m1()</code>、缺省 <code>m2()</code>、<code>protected m3()</code>、<code>public m4()</code>、<code>public static m5()</code>。",
                r"<strong>情况 A（同包继承，2024 A 卷）</strong>：剔除 <code>private m1</code>（私有不继承）和 <code>static m5</code>（类静态方法非实例继承）→ 子类继承了 <code>m2, m3, m4</code> 共 <strong>3 个</strong>实例方法！",
                r"<strong>情况 B（跨包继承，2023 A 卷：父类在 <code>choice</code>，子类在 <code>choice.pkg</code>）</strong>：注意 <strong><code>choice.pkg</code> 和 <code>choice</code> 在 Java 里是完全不同的两个包（包之间没有父子包容关系！）</strong>，再剔除包级缺省 <code>m2</code> → 子类仅继承了 <code>m3 (protected)</code> 和 <code>m4 (public)</code> 共 <strong>2 个</strong>实例方法！",
            ],
        ),
        example(
            "真题演算：@Override 合法性四选一精讲（2024 & 2023 A 卷原题）",
            r"已知父类 <code>Base</code> 定义如下（同包）：<code>public Base getObject() { return new Base(); }</code>，子类 <code>Derived extends Base</code> 中打算重写该方法，判断以下 4 个写法哪个唯一合法："
            + code_block(
                r"""// A: protected Derived getObject() { return new Derived(); }
// B: public Derived getObject()    { return new Derived(); }
// C: public Base getObject(int x)  { return new Base(); }
// D: public Object getObject()     { return new Object(); }""",
                "方法重写两同两小一大逐项排错",
            ),
            r"套用“两同两小一大”逐条打勾打叉：权限能不能缩？参数能不能加？返回能不能变宽成 Object？",
            [
                r"<strong>排 A（❌ 权限缩小）</strong>：父类是 <code>public</code>，子类降为 <code>protected</code>，违反“一大”！",
                r"<strong>排 C（❌ 参数变了）</strong>：多了 <code>int x</code>，这是<strong>重载（Overload）</strong>而不是重写（Override）！",
                r"<strong>排 D（❌ 返回变宽）</strong>：返回 <code>Object</code> 比 <code>Base</code> 更大，违反“两小（协变返回）”！",
                r"<strong>选 B（✅ 完全合法！）</strong>：方法名和参数列表全同、权限同为 <code>public</code>、返回类型 <code>Derived</code> 是 <code>Base</code> 的子类（合法协变返回）！",
            ],
            r"同时掌握 2023 A 卷同款变形：父类 <code>protected String getObject(int d)</code>，子类合法重写可以是 <code>public String getObject(int d)</code>（权限扩大到 <code>public</code> 允许！）但绝不能是返回 <code>Object</code> 或缺省权限！",
            tag="2023/2024 连考真题",
        ),
        warn(
            "继承与重写 3 大考场死穴",
            [
                r"<strong>死穴 1：以为 <code>choice.pkg</code> 是 <code>choice</code> 的“子包”所以能访问缺省成员！</strong>大错特错！Java 中包层次完全独立，<code>choice.pkg</code> 和 <code>choice</code> 属于<strong>不同包</strong>，缺省成员跨包不可见！",
                r"<strong>死穴 2：忘记写 <code>super(...)</code> 时编译器插入的是无参 <code>super()</code>，绝不会帮你把子类的参数传上去！</strong>（2023 阅读程序 3 最大失分点！）",
                r"<strong>死穴 3：方法返回声明为 <code>B getObject()</code>（已知 <code>C extends B extends A</code>）</strong>，方法体内可以 <code>return null;</code>、<code>new B()</code>、<code>new C()</code>，但<strong>绝不能 <code>return new A();</code></strong>（父类对象不能隐式塞给子类返回类型，2023 A 卷原题）！",
            ],
        ),
        tip(
            "继承重写必背口诀",
            r"<strong>单继承多实现，私有构造静不传；子类构造先调父，没写暗插无参 super；重写口诀两同两小一大：名参同，返异小，权限只能大或平！</strong>",
        ),
    ),
    section(
        "java-ch4-s2",
        "5.2 多态动态绑定（编译看左边，运行看右边）与静态隐藏陷阱",
        "阅读程序必考",
        intuition(
            "零基础直觉：同样叫“按下播放键”，对着音响按就唱歌，对着投影仪按就放电影——这就是多态！",
            [
                r"面向对象最灵魂的特性叫<strong>多态（Polymorphism）</strong>：用<strong>父类类型的遥控器（引用）指向不同子类实体对象</strong>——比如 <code>Vehicle v = new Bus(50);</code>（<strong>向上转型</strong>）。当你按 <code>v.transfer()</code> 时，虽然你手里握的是写着 <code>Vehicle</code> 的通用遥控器，但 JVM 在运行时会顺着地址跑到堆里一看：“哟，里面装的其实是 <code>Bus</code>！”于是自动去执行 <code>Bus</code> 重写的 <code>transfer()</code> 打印“载客数:50”；下一秒把遥控器对准 <code>new Truck(55)</code>，同样一行 <code>v.transfer()</code> 就打印“最大载重:55”！",
                r"但有一个在 2024 A 卷阅读程序 3 里一击致命的反转：<strong>并不是所有东西都享受多态！</strong>只有<strong>非静态、非私有、非 final 的实例方法</strong>才会去堆里找真身（<strong>动态绑定</strong>）；而 <strong><code>static</code> 静态方法</strong>和<strong>成员变量</strong>压根不看堆里的真身，编译期就死死绑在左边的声明类型上（<strong>静态绑定 / 隐藏</strong>）！",
            ],
        ),
        principle(
            "底层机理：多态三前提、JVM 虚方法表（vtable）派发与“看左看右”总表",
            [
                r"<strong>多态发生的三大必要前提</strong>：① 存在<strong>继承或接口实现</strong>关系；② 子类<strong>重写（Override）</strong>了父类的实例方法；③ <strong>父类引用指向子类对象</strong>（向上转型：<code>Parent p = new Child();</code>）。",
                r"<strong>JVM 虚方法表（vtable）动态派发机理</strong>：每个类在方法区都有一张“方法通讯录（vtable）”。子类加载时会复制父类的 vtable，并把自己<strong>重写过的实例方法地址覆写到对应槽位</strong>！运行时执行 <code>invokevirtual</code> 指令，JVM 通过对象头里的类指针找到<strong>实际子类（右侧 <code>new</code> 的类）</strong>的 vtable，直接跳到最新覆写的子类方法！这就是“运行看右边”的底层物理真相！",
                r'<strong>黄金终极口诀：“编译全看左，运行分情况！”</strong>：<br>• <strong>非静态实例方法（支持多态！）</strong>：<strong>编译看左边</strong>（父类必须声明了该方法，否则编译报错），<strong>运行看右边</strong>（动态绑定到堆里实际子类的重写方法！）；<br>• <strong><code>static</code> 静态方法（无多态！叫隐藏 Hiding）</strong>：<strong>编译看左边，运行还是看左边！</strong>（2024 A 卷阅读程序 3 原题：<code>v.info()</code> 无论指向 <code>Bus</code> 还是 <code>Truck</code>，一律调 <code>Vehicle.info()</code> 输出 <code>"运输车辆"</code>！）；<br>• <strong>成员变量/字段（无多态！叫隐藏）</strong>：<strong>编译看左边，运行还是看左边！</strong>',
                r"<strong>向上转型 vs 向下转型与 <code>instanceof</code> 防爆盾</strong>：<br>• <strong>向上转型（自动安全）</strong>：<code>Emp e = new Staff();</code>（必须是继承树上的“祖先 ← 后代”关系！2024 A 卷原题：<code>Staff extends FullTimeEmp extends Emp</code>，兄弟类 <code>PartTimeEmp extends Emp</code>，所以 <code>PartTimeEmp p = new Staff();</code> <strong>直接编译报错</strong>！）；<br>• <strong>向下转型（必须强转，有风险！）</strong>：想调用子类独有方法时需强转 <code>Bus b = (Bus) v;</code>；如果 <code>v</code> 实际装的是 <code>Truck</code>，运行期立刻炸出 <strong><code>ClassCastException</code></strong>！安全写法必须先用 <strong><code>if (v instanceof Bus)</code></strong> 验明正身（JDK 16+ 支持模式匹配 <code>if (v instanceof Bus b)</code>）。",
            ],
        ),
        diagram(
            "JVM 虚方法表（vtable）动态派发 vs 静态方法编译期绑定（2024 阅读程序 3 图解）",
            r"""
源码: Vehicle v = new Bus(50);   v.info();   v.transfer();

  [栈 Stack]        [堆 Heap]                    [方法区 Method Area]
 +------------+    +-------------------+        +----------------------------------+
 | v = 0x300 -+--->| [0x300] Bus 对象   |        | Vehicle 类元数据                  |
 | (声明类型:  |    |  类指针 ──────────┼───────>|  static info() ──> "运输车辆"     |
 |  Vehicle)  |    |  number = 50      |   |    +----------------------------------+
 +------------+    +-------------------+   |    | Bus 类 vtable (虚方法表)          |
                                           +--->|  [slot 0] transfer() ─> Bus版本!  |
                                                |  static info() ─> "公共汽车"(隐藏) |
                                                +----------------------------------+

  两条调用的迥异命运:
   1) v.info()     --> invokestatic (编译期直接写死 Vehicle.info!) ==> 输出 "运输车辆"!
   2) v.transfer() --> invokevirtual (运行期查 0x300 的 Bus vtable!) ==> 输出 "载客数:50"!
""",
            r"一眼看穿 2024 A 卷阅读程序 3 的全部套路：<code>invokestatic</code> 死盯左边声明类型，<code>invokevirtual</code> 顺着堆对象找右边真身！",
        ),
        table(
            ["成员访问形态（设 <code>Parent p = new Child();</code>）", "编译期检查谁？", "运行期执行谁？", "是否体现多态？"],
            [
                ["<strong>非静态实例方法</strong> <code>p.show()</code>", "看左边 <code>Parent</code>", "<strong>看右边 <code>Child</code></strong>（动态绑定）", "<strong>✅ 是（真多态）</strong>"],
                ["<strong><code>static</code> 静态方法</strong> <code>p.info()</code>", "看左边 <code>Parent</code>", "<strong>看左边 <code>Parent</code></strong>（静态绑定）", "<strong>❌ 否（方法隐藏）</strong>"],
                ["<strong>成员变量</strong> <code>p.x</code>", "看左边 <code>Parent</code>", "<strong>看左边 <code>Parent</code></strong>（字段隐藏）", "<strong>❌ 否（字段隐藏）</strong>"],
                ["<strong>子类独有方法</strong> <code>p.childOnly()</code>", "<strong>直接编译报错！</strong>", "—", "需先 <code>instanceof</code> 再向下强转"],
            ],
        ),
        formula(
            "多态类型赋值合法性（里氏替换子类型关系）",
            [
                r"设 $A \preceq B$ 表示“$A$ 是 $B$ 的子类或实现类”，则 <code>B ref = new A();</code> 合法当且仅当 $A \preceq B$（兄弟类之间无 $\preceq$ 关系，互不可赋！）。",
            ],
        ),
        derivation(
            "一步步追踪：如果父类构造方法里调用了一个被子类重写的方法，会发生什么诡异现象？",
            [
                r"设 <code>Parent()</code> 构造里调用了 <code>show();</code>，子类 <code>Child</code> 重写了 <code>show()</code> 打印字段 <code>int x = 10;</code>。",
                r"执行 <code>new Child()</code> 时：先跑 <code>Parent()</code> 构造 → 遇到 <code>show()</code> 依然发生<strong>动态绑定</strong>，跑进了 <code>Child.show()</code>！",
                r"<strong>惊悚结果</strong>：此时 <code>Child</code> 自己的实例初始化还没来得及执行，堆里 <code>Child.x</code> 还是零值默认值 <strong><code>0</code></strong>，所以打印的是 <strong><code>0</code></strong> 而不是 <code>10</code>！——这也是为什么名著《Effective Java》严厉警告：<strong>绝不要在构造方法里调用可被子类重写的非 final 方法！</strong>",
            ],
        ),
        example(
            "真题演算：静态绑定 vs 多态动态绑定终极检验（2024 A 卷阅读程序 3 原题）",
            r"写出下面 2024-12 期末 A 卷阅读程序 3 的精确运行结果："
            + code_block(
                r"""public abstract class Vehicle {
    public static String info() { return "运输车辆"; }
    public abstract String transfer();
}
public class Bus extends Vehicle {
    private int number;
    public Bus(int number) { this.number = number; }
    @Override public String transfer() { return "载客数:" + number; }
    public static String info() { return "公共汽车"; }
}
public class Truck extends Vehicle {
    private int weight;
    public Truck(int weight) { this.weight = weight; }
    @Override public String transfer() { return "最大载重:" + weight; }
    public static String info() { return "卡车"; }
}
public class Main {
    public static void main(String[] args) {
        Vehicle[] vs = { new Bus(50), new Truck(55) };
        for (Vehicle v : vs) {
            System.out.println(v.info());
            System.out.println(v.transfer());
        }
    }
}""",
                "2024 A 卷阅读程序 3 原题",
            ),
            r"看见父类引用 <code>Vehicle v</code> 同时调用了 <code>static info()</code> 和非静态重写 <code>transfer()</code>，立刻拉响警报：<strong><code>info()</code> 无多态（死看左边 <code>Vehicle</code>！），<code>transfer()</code> 真多态（看右边 <code>Bus/Truck</code>！）</strong>！",
            [
                r"<strong>第 1 轮循环（<code>v</code> 声明类型为 <code>Vehicle</code>，堆中实际对象为 <code>Bus(50)</code>）</strong>：<br>• <code>v.info()</code>：静态方法无多态，静态绑定到 <code>Vehicle.info()</code> → 打印 <strong><code>运输车辆</code></strong>（千万别写成“公共汽车”！）；<br>• <code>v.transfer()</code>：非静态抽象方法动态绑定到 <code>Bus.transfer()</code> → 打印 <strong><code>载客数:50</code></strong>。",
                r"<strong>第 2 轮循环（<code>v</code> 声明类型为 <code>Vehicle</code>，堆中实际对象为 <code>Truck(55)</code>）</strong>：<br>• <code>v.info()</code>：依然静态绑定到 <code>Vehicle.info()</code> → 打印 <strong><code>运输车辆</code></strong>；<br>• <code>v.transfer()</code>：动态绑定到 <code>Truck.transfer()</code> → 打印 <strong><code>最大载重:55</code></strong>。",
            ],
            r"标准答案（4 行一字不差）：<br><code>运输车辆</code><br><code>载客数:50</code><br><code>运输车辆</code><br><code>最大载重:55</code>",
            tag="2024 A 卷 5 分真题",
        ),
        warn(
            "多态考场 3 大失分重灾区",
            [
                r"<strong>灾区 1：把子类的同名 <code>static</code> 方法当成多态重写！</strong>静态方法上面如果加 <code>@Override</code> 会直接编译报错，它只叫“隐藏”，绝不参与动态绑定！",
                r"<strong>灾区 2：兄弟类之间试图转型</strong>。<code>FullTimeEmp</code> 与 <code>PartTimeEmp</code> 同继承 <code>Emp</code>，但彼此毫无继承关系，不能互相赋值或强转（2024 A 卷原题）。",
                r"<strong>灾区 3：成员变量也无多态！</strong>如果父子都定义了 <code>int num</code>，通过父类引用 <code>p.num</code> 永远读的是父类的 <code>num</code>！",
            ],
        ),
        tip(
            "多态动态绑定满分口诀",
            r"<strong>实例方法真多态：编译看左边，运行看右边！静态方法与字段：无多态，编译运行全看左边！向下转型防爆炸，instanceof 先验身！</strong>",
        ),
    ),
    section(
        "java-ch4-s3",
        "5.3 final 关键字、抽象类、Object 核心方法与 10 分标准类定义满分模板",
        "必考大题模板",
        intuition(
            "零基础直觉：final 是“焊死封条”，抽象类是“留白的半成品模板”，而 Object 则是每个 Java 对象的基因老祖！",
            [
                r"<strong><code>final</code></strong> 就像贴在门上的封条，贴在哪儿就锁死哪儿：贴类上（如 <code>String</code>）→ <strong>断子绝孙不能被继承</strong>；贴方法上 → <strong>不能被子类重写</strong>；贴基本变量上 → <strong>值改不了</strong>；贴引用变量上 → <strong>遥控器焊死只能指这台电视（不能重新 <code>new</code>），但电视机内部频道照样能调</strong>！",
                r"<strong>抽象类（<code>abstract class</code>）</strong>就像一份“带填空题的标准试卷模板”：它把所有子类共有的字段、构造方法、通用逻辑先写好，只把每个子类各干各的那几个方法留白写成 <code>abstract</code> 抽象方法，逼着具体子类必须填空实现——正因为试卷还没填完，所以<strong>抽象类不能直接 <code>new</code> 实例化</strong>，但它<strong>有构造方法</strong>（专门留给子类 <code>super(...)</code> 初始化公共地基用！2024 A 卷单选原题！）。",
                r"最后注意：华农 2023（<code>User</code> 类）与 2024（<code>Label</code> 类）期末卷面的 <strong>10 分程序设计第 2 题</strong>，年年考“按规格定义一个完整的 Java 标准类（包声明 + 私有封装 + 构造抛异常 + 只读/布尔 getter + 重写 <code>equals/hashCode/toString</code> + <code>Serializable/Cloneable</code>）”——本讲直接给你一套一字不丢的满分模板！",
            ],
        ),
        principle(
            "底层机理：final 三用法、抽象类四大特性、Object 四大核心方法与克隆深浅拷贝",
            [
                r"<strong><code>final</code> 修饰三大目标（2023 & 2024 程序填空必考！）</strong>：<br>• <code>final class</code>：不能被继承（如 <code>String, Math, Integer</code>）；<br>• <code>final method</code>：不能被子类重写（2024 填空 2 <code>public final void process()</code>、2023 填空 1 <code>public final void output()</code> 连续两年原封不动考！）；<br>• <code>final variable</code>：只能赋值一次（基本类型值不可变；引用类型<strong>引用地址不可改，但所指对象内部属性依然可变</strong>！）。",
                r"<strong>抽象类（<code>abstract class</code>）四大必考特性（2024 A 卷单选原题！）</strong>：<br>① 含抽象方法的类<strong>必须</strong>声明为抽象类，但<strong>抽象类里可以一个抽象方法都没有</strong>（纯粹为了禁止直接 <code>new</code>！）；<br>② 抽象类<strong>不能直接 <code>new</code> 实例化</strong>（除非用匿名子类补全所有抽象方法），但<strong>绝对有构造方法</strong>供子类 <code>super(...)</code> 调用；<br>③ 抽象类<strong>可以继承普通非抽象类</strong>（默认就继承非抽象类 <code>Object</code>！）；<br>④ <code>abstract</code> <strong>绝不能与 <code>private</code>、<code>final</code>、<code>static</code> 同时修饰同一个方法</strong>（逻辑全冲突：一个逼子类重写，三个不让重写！）。",
                r"<strong><code>java.lang.Object</code> 四大高频重写方法</strong>：<br>① <strong><code>toString()</code></strong>：默认返回 <code>类名@十六进制哈希</code>，业务类必重写返回可读属性串；<br>② <strong><code>equals(Object obj)</code></strong>：默认等价于 <code>==</code>（比地址）；<strong>注意形参类型必须是 <code>Object</code> 才构成重写！</strong>若误写成 <code>equals(Label other)</code> 只是重载，放进集合全部失效！<br>③ <strong><code>hashCode()</code> 与 <code>equals()</code> 铁血契约（OOP-DRILL 原题！）</strong>：<strong>若 <code>a.equals(b) == true</code>，则必须保证 <code>a.hashCode() == b.hashCode()</code>！</strong>（反之哈希相等不一定 <code>equals</code> 为真，允许哈希冲突）。因此<strong>只要重写了 <code>equals</code>，就必须用完全相同的核心字段同步重写 <code>hashCode</code></strong>（直接调 <code>Objects.hash(f1, f2)</code> 一行搞定！）；<br>④ <strong><code>clone()</code>（2023 填空 3 + 2024 阅读程序 1 连续两年必考！）</strong>：想克隆对象必须做到两步——<strong>类实现标记接口 <code>Cloneable</code></strong>（否则运行抛 <code>CloneNotSupportedException</code>），并重写 <code>clone()</code> 在内部调用 <strong><code>super.clone()</code></strong>！注意 <code>Object.clone()</code> 默认是<strong>浅拷贝</strong>：基本类型字段独立复制，但引用类型字段只复制了地址（新旧对象共享同一个内部引用对象）！",
            ],
        ),
        diagram(
            "Object.clone() 浅拷贝 vs 深拷贝的 JVM 堆内存真相（2024 阅读程序 1 图解）",
            r"""
[2024 阅读程序 1: Node 仅含基本类型 int x, y]
  node1 (0x100) --> [0x100] Node { x=1,  y=1  }   <-- 互不干扰!
  node2 (0x200) --> [0x200] Node { x=11, y=11 }   <-- super.clone() 造了新对象!
  结果: node1 == node2 ==> false!  改 node2.x 不影响 node1.x!

[若类含引用类型字段 Date createTime (浅拷贝隐患!)]
  浅拷贝: u1 (0x100) { createTime -> [0x800] Date }
                                         ^
          u2 (0x200) { createTime -------+ }  <-- 俩对象共用同一个 Date! 改一个另一个也变!

  深拷贝修复: 在 clone() 内再克隆引用字段 -> copy.createTime = (Date) this.createTime.clone();
""",
            r"做 <code>clone()</code> 阅读题先看两件事：① <code>a == b</code> 永远是 <strong><code>false</code></strong>（因为 <code>super.clone()</code> 必开新对象）；② 被修改的字段是基本类型/不可变 <code>String</code>（互不影响），还是可变引用对象（浅拷贝会联动）！",
        ),
        table(
            ["修饰符冲突组合", "合法吗？", "一句话秒懂原因"],
            [
                [ic("abstract + final"), "<strong>❌ 非法</strong>", "<code>abstract</code> 逼着子类继承重写，<code>final</code> 禁止继承重写，自相矛盾"],
                [ic("abstract + private"), "<strong>❌ 非法</strong>", "子类根本看不见 <code>private</code> 方法，怎么重写？"],
                [ic("abstract + static"), "<strong>❌ 非法</strong>", "<code>static</code> 方法归类直接调用，没有方法体怎么执行？"],
                ["抽象类无抽象方法", "<strong>✅ 合法</strong>", "允许！常用于防止外部直接 <code>new</code> 基类（2024 A 卷真题！）"],
                ["抽象类定义构造方法", "<strong>✅ 合法</strong>", "必须允许！用于子类构造链 <code>super(...)</code> 初始化公共字段"],
            ],
        ),
        formula(
            "equals 与 hashCode 契约的蕴含逻辑（单向非双向！）",
            [
                r"$$a.\texttt{equals}(b) \implies a.\texttt{hashCode}() = b.\texttt{hashCode}() \qquad (\text{逆命题不成立！允许哈希碰撞})$$",
            ],
        ),
        derivation(
            "一步步拆解：为什么 2023 A 卷填空 3（Ball 克隆）只需 3 个空就能搞定对象克隆？",
            [
                r"题目给出 <code>public class Ball implements (1) { private double radius; ... @Override public (2) clone() throws CloneNotSupportedException { return (3); } }</code>。",
                r"<strong>空 (1)</strong>：JVM 执行 <code>Object.clone()</code> 前会检查当前类是否贴了“允许克隆”标签，即标记接口 <strong><code>Cloneable</code></strong>；",
                r"<strong>空 (2)</strong>：重写 <code>Object</code> 的 <code>protected Object clone()</code>，返回类型写 <strong><code>Object</code></strong>（或利用协变返回写 <code>Ball</code> 并将返回值强转）；",
                r"<strong>空 (3)</strong>：直接委托老祖宗 <code>Object</code> 的本地方法完成按位浅拷贝，填 <strong><code>super.clone()</code></strong>！",
            ],
        ),
        example(
            "压轴实战：华农 10 分程序设计第 2 题满分标准类模板（融合 2024 Label & 2023 User 真题）",
            r'按 2023 A 卷 <code>User</code> 类规格（含 2024 <code>Label</code> 全部同款采分点）写出满分代码：位于 <code>prog.q02</code> 包、实现 <code>Serializable</code>、含私有字段 <code>username, password, createTime(只读Date), activated(boolean)</code>、构造中若 <code>username == null</code> 抛 <code>Exception("用户名不能为null")</code>、重写 <code>equals/hashCode</code>（按 <code>username</code> 判等）及 <code>toString</code>：'
            + code_block(
                r"""package prog.q02;                              // [采分点1] 严格按题写包名

import java.io.Serializable;
import java.util.Date;
import java.util.Objects;

public class User implements Serializable {    // [采分点2] 实现序列化接口
    private String username;                   // [采分点3] 全部私有封装
    private String password;
    private Date createTime;
    private boolean activated;

    public User(String username, String password, boolean activated) throws Exception {
        if (username == null) {                // [采分点4] 判空抛必检异常 + throws声明!
            throw new Exception("用户名不能为null");
        }
        this.username = username;
        this.password = password;
        this.activated = activated;
        this.createTime = new Date();          // 当前系统时间
    }

    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }
    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }
    public Date getCreateTime() { return createTime; } // [采分点5] 只读: 不提供 setCreateTime!
    public boolean isActivated() { return activated; } // [采分点6] boolean 的 getter 用 isXxx!
    public void setActivated(boolean activated) { this.activated = activated; }

    @Override
    public boolean equals(Object o) {          // [采分点7] 参数必须是 Object!
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        User other = (User) o;
        return Objects.equals(this.username, other.username); // 防 null 空指针安全判等!
    }

    @Override
    public int hashCode() {                    // [采分点8] 与 equals 用相同字段!
        return Objects.hash(username);
    }

    @Override
    public String toString() {                 // [采分点9] 按题目要求包含指定字段
        return "User{username='" + username + "', createTime=" + createTime
                + ", activated=" + activated + "}";
    }
}""",
                "华农 10 分标准类定义满分万能模板",
            ),
            r"把上面 9 个采分点当成考场清单逐项打勾——2024 年考的 <code>Label</code> 类（<code>x, y, text</code> 判空抛异常 + <code>equals/hashCode/toString</code>）和 2023 年考的 <code>User</code> 类结构 95% 重合，背熟这套模板直接稳拿 10 分！",
            [
                r"<strong>亮点 1（构造抛必检异常）</strong>：因为 <code>new Exception(...)</code> 是必检异常，构造方法头<strong>千万别忘了加 <code>throws Exception</code></strong>，否则直接编译不通过！",
                r"<strong>亮点 2（<code>Objects.equals</code> 与 <code>Objects.hash</code>）</strong>：<code>java.util.Objects</code> 工具类自动处理 <code>null</code> 判断，既优雅又彻底杜绝 <code>NullPointerException</code>！",
                r"<strong>亮点 3（细节控分点）</strong>：只读属性严禁写 <code>setter</code>；<code>boolean</code> 类型的 getter 按 JavaBean 规范写成 <code>isActivated()</code>（不是 <code>getActivated()</code>）！",
            ],
            r"附 2024 阅读程序 1（<code>Node.clone()</code>）核验：<code>Node n2 = (Node) n1.clone();</code> 后输出 <code>n1 == n2</code> 为 <code>false</code>，移位 <code>n2</code> 后两者仍不等，<code>n1</code> 坐标不变仍为 <code>(1,1)</code>，<code>n2</code> 变为 <code>(11,11)</code>！",
            tag="10 分编程满分模板",
        ),
        warn(
            "final / 抽象类 / Object 3 大易错雷区",
            [
                r"<strong>雷区 1：<code>equals</code> 形参写成 <code>equals(User o)</code>！</strong>没有写 <code>@Override</code> 时编译器不报错，但它根本没重写 <code>Object.equals(Object)</code>！养成<strong>凡重写必写 <code>@Override</code></strong> 的铁习惯，让编译器帮你抓错！",
                r'<strong>雷区 2：以为 <code>final</code> 修饰的对象内容完全不能改</strong>。错！<code>final StringBuilder sb = new StringBuilder("a"); sb.append("b");</code> <strong>完全合法</strong>，<code>final</code> 只锁死 <code>sb = new ...</code> 换引用指向！',
                r"<strong>雷区 3：抽象类可以有 <code>main</code> 方法和普通具体方法</strong>，只是不能直接 <code>new AbstractClass()</code> 而已。",
            ],
        ),
        tip(
            "final 与标准类模板口诀",
            r"<strong>final 锁类禁继承，锁法禁重写，锁变禁改址；抽象类可有构造无抽法，唯独不能直接 new；标准大题九件套：包私构异读与布，equals 参 Object，hashCode 同字段！</strong>",
        ),
    ),
]
