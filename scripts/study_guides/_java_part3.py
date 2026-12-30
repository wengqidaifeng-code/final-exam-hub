# -*- coding: utf-8 -*-
"""
OOP-Java Study Guide — Part 3: Chapters 6 & 7 (ch = 5, 6)
覆盖第 6 章接口、内部类与 Lambda（抽象类 vs 接口、JDK 8 static/default 陷阱、Comparable vs Comparator、
四种内部类 .class 命名、匿名内部类、@FunctionalInterface 与 Lambda 回调）
与第 7 章异常、断言和日志（Throwable 继承树、必检 vs 免检、try-catch-finally 返回值槽位机制与 throw/throws）。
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
# 第 6 章（ch=5）：接口、内部类和 Lambda 表达式
# ==============================================================================

JAVA_CH5 = [
    section(
        "java-ch5-s1",
        "6.1 抽象类 vs 接口（JDK 8+ 默认/静态方法）与 Comparable/Comparator",
        "必考对比表",
        intuition(
            "零基础直觉：抽象类表达“你是什么物种（is-a）”，接口表达“你会什么扩展技能（can-do / USB 通用插槽）”！",
            [
                r"为什么 Java 已经有了抽象类，还要单独发明<strong>接口（Interface）</strong>？因为类只能单继承（一个人只能有一个亲生父亲）：麻雀 <code>extends Bird</code>，大疆无人机 <code>extends Machine</code>，俩人血缘八竿子打不着，但<strong>都会飞</strong>！这时候你就可以定义一个 <code>interface Flyable { void fly(); }</code>，让麻雀和无人机各自 <code>implements Flyable</code>——就像电脑上的 <strong>Type-C 通用接口</strong>，不管插键盘、硬盘还是显示器，只要符合插口标准就能即插即用！",
                r"而在 JDK 8 升级后，接口里新加了 <code>default</code> 默认方法和 <code>static</code> 静态方法。这里藏着华农 <strong>2023 & 2024 连续两年 A 卷单选必考的“头号绝杀考点”</strong>：<strong>接口里的 <code>static</code> 方法只属于接口自己，绝对不会被实现类或子接口继承！</strong>——只能写 <code>接口名.静态方法()</code>，绝不能写 <code>实现类名.静态方法()</code> 或 <code>对象.静态方法()</code>！",
            ],
        ),
        principle(
            "底层机理：接口成员隐式修饰符、JDK 8+ 新特性、多实现冲突与两大比较器接口",
            [
                r"<strong>接口成员的默认隐式修饰符（写不写编译器都自动补全！）</strong>：<br>• <strong>成员变量</strong>：永远隐式自带 <strong><code>public static final</code></strong>（只能是全局静态常量，定义时必须赋初值，绝对不能改！）；<br>• <strong>普通抽象方法</strong>：永远隐式自带 <strong><code>public abstract</code></strong>（因此实现类重写时<strong>必须写 <code>public</code></strong>，漏写变成缺省权限会因权限缩小直接编译报错！）；<br>• <strong>无构造方法、无静态/实例初始化块</strong>，不能直接 <code>new</code>。",
                r"<strong>JDK 8+ 接口两大新方法（连续两年真题核心！）</strong>：<br>① <strong><code>default</code> 默认方法</strong>（带方法体）：为了在不破坏旧实现类的前提下给老接口升级新功能（如 <code>List.sort</code>）。<strong>会被实现类继承</strong>，实现类既可直接用，也可重写！若一个类同时实现了两个接口且二者有同名同参的 <code>default</code> 方法，产生菱形冲突，实现类<strong>必须显式重写该方法</strong>并用 <code>接口名.super.方法名()</code> 指定调用哪一个；若亲爹类与接口撞了同名方法，遵循<strong>“类优先原则（亲爹赢过干爹）”</strong>！<br>② <strong><code>static</code> 静态方法</strong>（带方法体）：<strong>绝不被实现类继承，也不被子接口继承！</strong>唯一合法调用方式就是 <strong><code>接口名.静态方法()</code></strong>（如 2024 原题：<code>Processor.clear()</code> 合法，<code>Foo.clear()</code> 或 <code>foo.clear()</code> 均直接编译报错！；2023 原题：<code>Readable.close()</code> 不被 <code>Man</code> 继承！）。",
                r"<strong>多继承规则</strong>：类只能单继承一个父类，但可以同时 <code>implements</code> <strong>多个接口</strong>；<strong>接口与接口之间用 <code>extends</code> 且支持多继承</strong>（<code>interface C extends A, B {}</code>）！",
                r"<strong>排序双雄：<code>Comparable&lt;T&gt;</code> vs <code>Comparator&lt;T&gt;</code>（OOP-DRILL 原题！）</strong>：<br>• <strong><code>java.lang.Comparable&lt;T&gt;</code>（内部自然排序）</strong>：让类自己实现 <code>int compareTo(T o)</code>，决定对象天生的默认顺序（<code>Arrays.sort(students)</code> 直接调它）；<br>• <strong><code>java.util.Comparator&lt;T&gt;</code>（外部定制比较器）</strong>：独立函数式接口 <code>int compare(T a, T b)</code>，无需修改原类源码即可随时按姓名/成绩/年龄传入不同 Lambda 排序规则（如 <code>Arrays.sort(students, (a, b) -&gt; a.getAge() - b.getAge())</code>）！",
            ],
        ),
        table(
            ["核心对比维度", "抽象类（<code>abstract class</code>）", "接口（<code>interface</code>, JDK 8+）"],
            [
                ["<strong>设计语义</strong>", "<code>is-a</code>（共同血统模板，代码复用）", "<code>can-do / like-a</code>（能力契约，解耦扩展）"],
                ["<strong>继承/实现数量</strong>", "类只能<strong>单继承</strong> 1 个抽象类", "类可<strong>多实现</strong>多个接口；接口可<strong>多继承</strong>接口"],
                ["<strong>成员变量</strong>", "普通/私有/静态/final 字段皆可", "<strong>只能是 <code>public static final</code> 常量</strong>"],
                ["<strong>构造方法与代码块</strong>", "<strong>有构造方法</strong>（供子类 <code>super()</code> 用）和代码块", "<strong>绝对没有</strong>构造方法，也没有初始化块"],
                ["<strong>方法形态</strong>", "抽象方法 + 任意权限具体方法 + 静态方法", "<code>public abstract</code> + <code>default</code> + <strong><code>static</code>（不被继承！）</strong> + JDK 9 <code>private</code>"],
            ],
        ),
        diagram(
            "JDK 8+ 接口成员继承与调用权限全景图（2023 & 2024 A 卷单选绝杀图！）",
            r"""
  interface Processor {
      int NUMBER = 100;                         // 隐式 public static final (可被继承访问)
      void process(int n);                      // 隐式 public abstract     (实现类必须重写!)
      default void process() { process(NUMBER);} // default 默认方法         (被实现类继承!)
      static void clear() { ... }               // static  静态方法         (绝不被继承!!)
  }

  class Foo implements Processor {
      @Override public void process(int n) { ... }
  }

  调用合法性瞬间判定:
    Foo f = new Foo();
    f.process(10);      // ✅ 合法: 调用 Foo 重写的抽象方法
    f.process();        // ✅ 合法: 继承自接口的 default 方法
    Processor.clear();  // ✅ 合法: 接口静态方法必须通过【接口名】调用!
    Foo.clear();        // ❌ 编译报错!! 实现类不继承接口的 static 方法!
    f.clear();          // ❌ 编译报错!! 对象也不能调接口的 static 方法!
""",
            r"对比记牢：类的静态方法<strong>可以</strong>通过子类名或对象调用（虽不推荐）；但<strong>接口的 <code>static</code> 方法彻底锁死在接口本身，只能 <code>接口名.方法()</code>！</strong>",
        ),
        formula(
            "compareTo / compare 返回值符号约定（决定升序还是降序！）",
            [
                r"$$\texttt{cmp}(a, b) \begin{cases} \lt 0, & a \text{ 排在 } b \text{ 前面（升序即 } a \lt b \text{）} \\ = 0, & a \text{ 与 } b \text{ 相等} \\ \gt 0, & a \text{ 排在 } b \text{ 后面（升序即 } a \gt b \text{）} \end{cases}$$",
            ],
        ),
        derivation(
            "一步步拆解：为什么 2023 阅读程序 1 中 Action.info() 与多态 perform() 一起考？",
            [
                r"在 2023-12 期末 A 卷阅读程序 1 中，接口 <code>Action</code> 定义了抽象方法 <code>void perform()</code> 和静态方法 <code>static void info()</code>，类 <code>Button</code> 和 <code>CheckBox</code> 各自实现 <code>Action</code> 并重写 <code>perform()</code>（而且 <code>Button</code> 自己也写了一个同名的 <code>static void info()</code>）。",
                r"主方法把两个 <code>Button</code> 和一个 <code>CheckBox</code> 装进 <code>Action[]</code> 数组遍历调用 <code>action.perform()</code> → 触发<strong>接口多态动态绑定</strong>，分别输出 <code>[OK] is pressed!</code>、<code>[Open] is pressed!</code>、<code>[Remember] is selected!</code>；",
                r"而最后调用 <code>Button.info()</code>（调用类自己的静态方法）和 <code>Action.info()</code>（调用接口自己的静态方法）则井水不犯河水、各自独立输出！",
            ],
        ),
        example(
            "真题演算：接口 static/default 继承陷阱 + Comparable 排序实现（2024 & 2023 连考）",
            r"（1）【2024 A 卷单选】已知接口 <code>Processor</code> 含常量 <code>NUMBER</code>、抽象 <code>process(int n)</code>、默认 <code>default void process()</code> 与静态 <code>static void clear()</code>，类 <code>Foo implements Processor</code>。判断 <code>Foo.clear()</code> 与 <code>new Foo().process()</code> 哪个报错？<br>（2）为 <code>Student(String name, int score)</code> 实现按成绩<strong>降序</strong>自然排序，避免整数相减溢出！",
            r"（1）直击“接口 <code>static</code> 不被继承、<code>default</code> 会被继承”铁律；（2）实现 <code>Comparable&lt;Student&gt;</code>，优先用 <code>Integer.compare(other.score, this.score)</code> 既实现降序又杜绝大数相减溢出！",
            [
                r"<strong>解（1）</strong>：<code>new Foo().process()</code> 调用继承下来的 <code>default</code> 方法，<strong>完全合法</strong>；而 <strong><code>Foo.clear()</code> 编译报错</strong>，因为接口中的 <code>static</code> 方法仅属于 <code>Processor</code> 自身，不被实现类 <code>Foo</code> 继承，只能写 <code>Processor.clear()</code>！",
                r"<strong>解（2）完整可运行实现</strong>："
                + code_block(
                    r"""public class Student implements Comparable<Student> {
    private String name;
    private int score;
    public Student(String name, int score) { this.name = name; this.score = score; }

    @Override
    public int compareTo(Student other) {
        // 降序：把 other 放前面，this 放后面；使用 Integer.compare 避免整数减法溢出！
        return Integer.compare(other.score, this.score);
    }
}""",
                    "Comparable 自然排序标准写法",
                ),
            ],
            r"细节延伸：如果 <code>Student</code> 是第三方 jar 包里的类改不了源码，怎么按姓名字典序排？用外部比较器：<code>Arrays.sort(students, (a, b) -&gt; a.getName().compareTo(b.getName()))</code>！",
            tag="2023/2024 连考真题",
        ),
        warn(
            "接口使用 3 大考场红线",
            [
                r"<strong>红线 1：接口静态方法绝不被实现类或子接口继承！</strong>2023 与 2024 连续两年考单选原题，务必刻进 DNA！",
                r"<strong>红线 2：实现接口方法忘加 <code>public</code>！</strong>接口抽象方法默认 <code>public</code>，实现类里如果不写 <code>public</code>（变成包级缺省权限），会立刻报“正在尝试分配更低的访问权限”编译错误！",
                r"<strong>红线 3：接口之间用 <code>extends</code> 而不是 <code>implements</code>！</strong>类 <code>implements</code> 接口，接口 <code>extends</code> 接口（可多继承）。",
            ],
        ),
        tip(
            "接口核心考点速记口诀",
            r"<strong>接口常量公静终，抽法默认公且空；default 默认能继承，static 静态只认亲（接口名调！）；类用 implements 多实现，接口 extends 多继承；内排 Comparable，外排 Comparator！</strong>",
        ),
    ),
    section(
        "java-ch5-s2",
        "6.2 四种内部类、.class 命名规则、匿名内部类与 Lambda 表达式",
        "编程高频",
        intuition(
            "零基础直觉：Lambda 表达式就是“把只会用一次的匿名小工具类，扒掉啰嗦外壳只留参数和箭头”！",
            [
                r"假设你写了一个排序或回调方法，需要传一个只干一件事的“小动作”（比如判断整数是奇数还是偶数）。JDK 7 以前，你不得不大费周章写一个只用一次的<strong>匿名内部类</strong>："
                + ic("new Action() { public String check(int n) { return n % 2 == 0 ? \"偶数\" : \"奇数\"; } }")
                + r"——真正干活的逻辑只有十几个字，外面的架子代码却占了三行！",
                r'JDK 8 引入的 <strong>Lambda 表达式</strong>一刀切掉了所有冗余样板：既然接口 <code>Action</code> 里<strong>有且只有 1 个抽象方法</strong>（即<strong>函数式接口 <code>@FunctionalInterface</code></strong>），编译器早就知道你要实现哪个方法、参数类型是什么！所以你只需写 <strong><code>item -&gt; item % 2 == 0 ? "偶数" : "奇数"</code></strong>——清爽优雅，一步到位！',
                r"但记住一个必考边界：<strong>Lambda 只能替代“函数式接口（唯一抽象方法）”</strong>；而<strong>匿名内部类</strong>神通广大，既能实现任意多方法接口，也能继承抽象类甚至普通非 <code>final</code> 类（2023 A 卷单选原题！）！",
            ],
        ),
        principle(
            "底层机理：四种内部类分类与 .class 命名、匿名内部类与 Lambda 语法精简规则",
            [
                r"<strong>四大内部类分类与编译产物 <code>.class</code> 命名规律（2023 & 2024 连考单选！）</strong>：<br>① <strong>成员内部类</strong>（写在外部类体里、无 <code>static</code>）：持有外部类实例引用（可访问外部类所有含 <code>private</code> 成员），编译生成 <strong>"
                + ic("外部类$内部类.class")
                + r"</strong>（2023 A 卷：<code>Person</code> 里的 <code>Address</code> 编译为 "
                + ic("Person$Address.class")
                + r"）；<br>② <strong>静态内部类</strong>（<code>static class</code>）：不依赖外部类实例，只能直接访问外部类静态成员，编译名同为 <strong>"
                + ic("外部类$内部类.class")
                + r"</strong>；<br>③ <strong>局部内部类</strong>（写在外部类的<strong>方法体内部</strong>！）：作用域仅限该方法内，编译时会在美元符号后加序号防重名——生成 <strong>"
                + ic("外部类$1内部类.class")
                + r"</strong>（2024 A 卷原题：<code>Demo.test()</code> 里的 <code>class Task{}</code> 编译为 "
                + ic("Demo$1Task.class")
                + r"！）；<br>④ <strong>匿名内部类</strong>（<code>new 父类/接口() { ... }</code> 边定义边 <code>new</code>）：没有名字，编译生成 <strong>"
                + ic("外部类$1.class")
                + r"</strong>、"
                + ic("外部类$2.class")
                + r"。",
                r"<strong>局部/匿名内部类与 Lambda 捕获外部局部变量的“<code>effectively final</code>”规则</strong>：如果在内部类或 Lambda 里读取外层方法的局部变量，该局部变量必须是 <strong><code>final</code> 或事实上最终不变（初始化后从未再被重新赋值）</strong>——因为内部类对象可能比外层方法活得更久，为了防止栈销毁后数据不一致，JVM 只能把该变量的值拷贝进内部类，因此禁止修改它！",
                r"<strong>函数式接口（<code>@FunctionalInterface</code>）与 Lambda 语法糖（2023 & 2024 程序填空必考！）</strong>：<br>• <strong>函数式接口定义</strong>：有且仅有 <strong>1 个抽象方法</strong>的接口（可以额外包含任意多个 <code>default</code>、<code>static</code> 方法，以及从 <code>Object</code> 继承的 <code>equals/toString</code>！）。加上注解 <strong><code>@FunctionalInterface</code></strong> 后，编译器会在编译期严格核查是否恰好只有 1 个抽象方法；<br>• <strong>Lambda 标准语法</strong>：<code>(参数列表) -&gt; { 方法体 }</code>，支持 4 级渐进简写：① <strong>参数类型可全部省略</strong>（编译器从接口上下文推断）；② <strong>仅 1 个参数时小括号可省</strong>（<code>x -&gt; ...</code>，0 个或 2 个以上参数小括号必留！）；③ <strong>方法体只有 1 条语句时大括号和分号可省</strong>；④ <strong>唯一语句是 <code>return expr;</code> 时 <code>return</code> 关键字也必须随大括号一起省</strong>（注意：若留了大括号 <code>{ return ...; }</code> 则 <code>return</code> 和分号不能省！2024 阅读程序 4 原题考了带大括号写法！）。",
            ],
        ),
        diagram(
            "从具名实现类 → 匿名内部类 → Lambda → 方法引用的四级演进（2023 编程题 3 原型！）",
            r"""
接口定义:  @FunctionalInterface
          public interface Calculator<T> { double calculate(T obj); }

[第1级: 具名实现类]
  class CircleAreaCalculator implements Calculator<Circle> {
      @Override public double calculate(Circle c) { return c.getArea(); }
  }
  Utils.sum(arr, new CircleAreaCalculator());

[第2级: 匿名内部类 (2023 编程题3 要求1)]
  Utils.sum(arr, new Calculator<Circle>() {
      @Override public double calculate(Circle c) { return c.getArea(); }
  });

[第3级: Lambda 表达式 (2023 编程题3 要求2)]
  Utils.sum(arr, c -> c.getArea());

[第4级: 方法引用 (极简终态)]
  Utils.sum(arr, Circle::getArea);
""",
            r"细品上面 4 级代码：<strong>它们传给 <code>Utils.sum</code> 的核心行为 100% 等价</strong>，掌握这四级无缝切换，2023 编程题 3 与 2024 阅读题 4 全套通杀！",
        ),
        table(
            ["对比维度", "匿名内部类", "Lambda 表达式"],
            [
                ["<strong>适用目标类型</strong>", "<strong>任意接口</strong>（哪怕有 10 个抽象方法）、<strong>抽象类、非 final 普通类</strong>", "<strong>仅限函数式接口</strong>（恰好 1 个抽象方法）"],
                ["<strong>编译产物</strong>", "生成独立字节码文件 " + ic("Outer$1.class"), "不生成独立 <code>.class</code>，底层靠 <code>invokedynamic</code> 动态生成"],
                ["<strong>内部的 <code>this</code> 指向</strong>", "指向<strong>匿名内部类实例自身</strong>", "指向<strong>外围类的 <code>this</code></strong>（无独立作用域）"],
                ["<strong>代码简洁度</strong>", "较冗长，但表达力更广", "极度简洁，回调/流式计算首选"],
            ],
        ),
        formula(
            "内部类编译字节码文件名速记映射",
            [
                r"$$\text{成员/静态内部类} \to \texttt{Outer\$Inner.class}, \quad \text{局部内部类} \to \texttt{Outer\$1Local.class}, \quad \text{匿名内部类} \to \texttt{Outer\$1.class}$$",
            ],
        ),
        derivation(
            "一步步对照：2023 & 2024 连续两年“惊人撞题”的程序填空 4 空连击！",
            [
                r"对比 2024-12 程序填空 2 与 2023-12 程序填空 1，考点一字不差：<br>• <strong>空 (1)</strong>：要求“编译时检查接口是否符合函数式接口” → 填 <strong><code>@FunctionalInterface</code></strong>（注意大小写和开头 <code>@</code>！）；<br>• <strong>空 (2)</strong>：要求定义抽象类 → 填 <strong><code>abstract</code></strong>；<br>• <strong>空 (3)</strong>：要求父类模板方法不能被子类覆盖 → 填 <strong><code>final</code></strong>；<br>• <strong>空 (4)</strong>：要求子类构造方法调用父类有参构造初始化私有字段 <code>fileName</code> → 填 <strong><code>super(fileName)</code></strong>（2023 题问的是子类构造名 <code>Data</code>）。",
                r"这两道真题把第 5、6 章的核心关键词 <code>@FunctionalInterface / abstract / final / super(...)</code> 串成了一条黄金设计模式——<strong>模板方法模式 + 策略回调</strong>！",
            ],
        ),
        example(
            "真题演练：Lambda 回调阅读程序 + 匿名类/Lambda 综合编程（2024 & 2023 真题）",
            r"（1）【2024 阅读程序 4】写出下列程序精确输出；<br>（2）【2023 编程题 3 核心段】已知 <code>Utils.sum(T[] array, Calculator&lt;T&gt; calc)</code>，写出用匿名内部类与 Lambda 两种方式求圆数组总面积的方法："
            + code_block(
                r"""// (1) 2024 A 卷阅读程序 4
public interface Action { String check(int n); }
public class Main {
    public static void process(int[] array, Action action) {
        for (int n : array) {
            System.out.println(n + ":" + action.check(n));
        }
    }
    public static void main(String[] args) {
        int[] arr = {1, 2, 3, 4, 5};
        process(arr, item -> { return item % 2 == 0 ? "偶数" : "奇数"; });
    }
}

// (2) 2023 A 卷程序设计 3：匿名内部类 vs Lambda
public static double sumWithAnonymous(Circle[] array) {
    return Utils.sum(array, new Calculator<Circle>() {
        @Override
        public double calculate(Circle c) {
            return c.getArea();
        }
    });
}
public static double sumWithLambda(Circle[] array) {
    return Utils.sum(array, c -> c.getArea());
}""",
                "Lambda 回调阅读与匿名类/Lambda 编程双真题",
            ),
            r"看懂 <strong>回调（Callback）机制</strong>：调用 <code>process(arr, Lambda)</code> 时并不会立刻执行 Lambda，而是把这段代码打包成一个实现了 <code>Action</code> 接口的对象传进 <code>process</code>，由 <code>for</code> 循环每次调用 <code>action.check(n)</code> 时再逐个回调执行！",
            [
                r'<strong>追踪（1）输出</strong>：数组 <code>{1, 2, 3, 4, 5}</code> 依次送入 <code>item -&gt; { return item % 2 == 0 ? "偶数" : "奇数"; }</code>：<br><code>1:奇数</code><br><code>2:偶数</code><br><code>3:奇数</code><br><code>4:偶数</code><br><code>5:奇数</code>',
                r"<strong>核验（2）编程采分点</strong>：匿名内部类必须写全 <code>new Calculator&lt;Circle&gt;() { @Override public double calculate(Circle c) { return c.getArea(); } }</code>（切记末尾大括号后加分号，且重写方法必须写 <code>public</code>！）；Lambda 版本直接 <code>c -&gt; c.getArea()</code> 干净拿满分！",
            ],
            r"常见语法小陷阱：在 Lambda 里写 <code>item -&gt; return item * 2;</code> 会编译报错！去掉大括号就必须同时去掉 <code>return</code>（写 <code>item -&gt; item * 2</code>）；保留 <code>return</code> 就必须配齐大括号和分号（<code>item -&gt; { return item * 2; }</code>）！",
            tag="2023/2024 真题必考",
        ),
        warn(
            "内部类与 Lambda 3 大易错坑",
            [
                r"<strong>坑 1：混淆成员内部类与局部内部类的 <code>.class</code> 文件名！</strong>成员内部类直接 <code>外部$内部.class</code>（2023 原题 "
                + ic("Person$Address.class")
                + r"），方法体里的局部内部类中间多一个序号 <code>1</code>：<code>外部$1内部.class</code>（2024 原题 "
                + ic("Demo$1Task.class")
                + r"）！",
                r"<strong>坑 2：误以为“匿名内部类只能实现函数式接口”！</strong>（2023 A 卷单选原题反例！）那是 Lambda 的限制，匿名内部类可以实现任意接口或继承任意非 final 类！",
                r"<strong>坑 3：在 Lambda 中试图修改外层局部变量 <code>int sum = 0;</code></strong>。编译报错“从 lambda 表达式引用的本地变量必须是最终变量或实际上的最终变量”！",
            ],
        ),
        tip(
            "内部类与 Lambda 满分口诀",
            r"<strong>成员美元直接连，局部美元带编号，匿名只有美元号！单抽接口函数式，注解 FunctionalInterface 验；Lambda 简写四可省，大括 return 同留删；匿名类本领大，抽类多法都能担！</strong>",
        ),
    ),
]


# ==============================================================================
# 第 7 章（ch=6）：异常、断言和日志
# ==============================================================================

JAVA_CH6 = [
    section(
        "java-ch6-s1",
        "7.1 Throwable 异常继承树、必检 vs 免检异常与断言/日志",
        "必考分类",
        intuition(
            "零基础直觉：为什么写 FileReader 打开文件时编译器逼着你 try-catch，而写 1 / 0 编译器却一声不吭？",
            [
                r"Java 把程序运行中可能出的幺蛾子分为<strong>“天灾（<code>Error</code>）”、“外部意外（必检异常）”和“程序员自己的低级 Bug（免检运行时异常）”</strong>三类：",
                r"• <strong><code>Error</code>（天灾，免检）</strong>：比如内存条炸了（<code>OutOfMemoryError</code>）、递归死循环撑爆栈（<code>StackOverflowError</code>），程序自己根本救不了，只能崩溃；<br>• <strong>必检异常（Checked Exception）</strong>：比如打开硬盘文件找不到（<code>FileNotFoundException</code>）、网络断开（<code>IOException</code>）、数据库连接失败（<code>SQLException</code>）。这不是代码写错了，而是外部环境天生不可控——Java 编译器像严格的教练一样在<strong>编译期就强制逼你写应急预案（<code>try-catch</code> 捕获或 <code>throws</code> 上报）</strong>，否则不给通过编译！<br>• <strong>免检异常（<code>RuntimeException</code> 及其子类，Unchecked）</strong>：比如空指针（<code>NullPointerException</code>）、数组越界（<code>ArrayIndexOutOfBoundsException</code>）、除零（<code>ArithmeticException</code>）、强转失败（<code>ClassCastException</code>）。这些全是程序员逻辑写糙了导致的 Bug，如果每行数组访问都强迫 <code>try-catch</code> 代码就没法看了，所以编译器不强制检查，靠你写代码时自己判空、判边界修好！",
            ],
        ),
        principle(
            "底层机理：Throwable 完整家族树、必检/免检边界、自定义异常与断言日志",
            [
                r"<strong><code>java.lang.Throwable</code> 唯一顶层老祖宗</strong>：只有继承自 <code>Throwable</code> 的对象才能被 <code>throw</code> 抛出或被 <code>catch</code> 捕获！它直接分出两大子分支：<strong><code>Error</code></strong> 和 <strong><code>Exception</code></strong>。",
                r"<strong>必检异常（Checked）vs 免检异常（Unchecked）唯一精准分界（2023 A 卷单选 + OOP-DRILL 原题！）</strong>：<br>• <strong>免检异常（Unchecked，编译器不强制处理）</strong> = <strong><code>Error</code> 及其全部子类</strong> + <strong><code>RuntimeException</code> 及其全部子类</strong>；<br>• <strong>必检异常（Checked，编译器强制 <code>try-catch</code> 或 <code>throws</code>！）</strong> = <strong><code>Exception</code> 本身及除 <code>RuntimeException</code> 之外的所有 <code>Exception</code> 子类</strong>（如 <code>IOException</code>、<code>FileNotFoundException</code>、<code>SQLException</code>、<code>ClassNotFoundException</code>、<code>CloneNotSupportedException</code>、<code>ParseException</code>）！",
                r"<strong>自定义异常标准套路</strong>：想定义必检业务异常就 <code>extends Exception</code>；想定义免检业务异常就 <code>extends RuntimeException</code>，并在构造方法里调用 <code>super(message)</code> 把错误提示传给父类以便 <code>e.getMessage()</code> 读取！",
                r"<strong>断言（<code>assert</code>）与日志（Logging）核心概念</strong>：<br>• <strong>断言语法</strong>：<code>assert 条件;</code> 或 <code>assert 条件 : 失败提示信息;</code>。仅用于<strong>开发测试阶段</strong>验证“绝不该发生的内部不变量”（绝不能用来替代正式对外参数校验！），<strong>JVM 默认关闭断言</strong>，运行时必须加虚拟机参数 <strong><code>java -ea 类名</code></strong>（Enable Assertions）才会生效，条件为假时抛出 <code>AssertionError</code>（属于 <code>Error</code>！）；<br>• <strong>日志（<code>java.util.logging.Logger</code> 等）</strong>：替代散落的 <code>System.out.println</code>，支持按严重级别（<code>SEVERE &gt; WARNING &gt; INFO &gt; FINE</code>）开关过滤并输出到文件或控制台。",
            ],
        ),
        diagram(
            "Java Throwable 异常完整继承树（考场分类单选题直接照图秒选！）",
            r"""
                            java.lang.Throwable (根类)
                          /                            \
         java.lang.Error (免检!)                 java.lang.Exception (必检!)
           |-- OutOfMemoryError                    |-- IOException (必检)
           |-- StackOverflowError                  |     `-- FileNotFoundException (必检)
           `-- AssertionError                      |-- SQLException (必检)
                                                   |-- ClassNotFoundException (必检)
                                                   |-- CloneNotSupportedException (必检)
                                                   `-- RuntimeException (免检分水岭!!)
                                                         |-- NullPointerException (NPE)
                                                         |-- ArrayIndexOutOfBoundsException
                                                         |-- ArithmeticException (如 1/0)
                                                         |-- ClassCastException
                                                         |-- IllegalArgumentException
                                                         `-- NumberFormatException
""",
            r'死死盯住那条红色分水岭：<strong><code>Error</code> 分支 + <code>RuntimeException</code> 分支 = 免检；<code>Exception</code> 其余分支 = 必检！</strong>（特别注意：<code>Exception</code> 本身是<strong>必检异常</strong>，所以 2023/2024 编程题 <code>throw new Exception("...")</code> 时方法头必须写 <code>throws Exception</code>！）',
        ),
        table(
            ["异常类名", "父类归属", "必检 / 免检", "典型触发场景"],
            [
                [ic("NullPointerException"), ic("RuntimeException"), "<strong>免检</strong>", "对 <code>null</code> 引用调用方法或访问字段"],
                [ic("ArrayIndexOutOfBoundsException"), ic("RuntimeException"), "<strong>免检</strong>", "数组下标 <code>&lt; 0</code> 或 <code>&gt;= length</code>"],
                [ic("ArithmeticException"), ic("RuntimeException"), "<strong>免检</strong>", "<strong>整数</strong>除以 0（注意浮点 <code>1.0 / 0.0</code> 得 <code>Infinity</code> 不抛异常！）"],
                [ic("ClassCastException"), ic("RuntimeException"), "<strong>免检</strong>", "非法向下强转（如把 <code>Truck</code> 强转为 <code>Bus</code>）"],
                [ic("IOException / FileNotFoundException"), ic("Exception"), "<strong>必检</strong>", "文件不存在、磁盘/网络 I/O 读写失败"],
                [ic("CloneNotSupportedException"), ic("Exception"), "<strong>必检</strong>", "未实现 <code>Cloneable</code> 却调用 <code>super.clone()</code>"],
                [ic("StackOverflowError / OutOfMemoryError"), ic("Error"), "<strong>免检</strong>", "无限递归爆栈 / 堆内存耗尽"],
            ],
        ),
        formula(
            "必检异常集合的精确集合差定义",
            [
                r"$$\text{Checked} = \text{Sub}(\texttt{Exception}) \setminus \text{Sub}(\texttt{RuntimeException}), \qquad \text{Unchecked} = \text{Sub}(\texttt{Error}) \cup \text{Sub}(\texttt{RuntimeException})$$",
            ],
        ),
        derivation(
            "一步步辨析：为什么浮点除以 0 不抛 ArithmeticException，而整数除以 0 会抛？",
            [
                r"在 Java 中运行 <code>System.out.println(5 / 0);</code> → 立刻炸出免检异常 <strong><code>ArithmeticException: / by zero</code></strong>；",
                r"但运行 <code>System.out.println(5.0 / 0.0);</code> → <strong>完全不抛异常！</strong>因为 Java 严格遵循 IEEE 754 浮点标准，直接返回特殊值 <strong><code>Infinity</code></strong>（正无穷）；而 <code>0.0 / 0.0</code> 返回 <strong><code>NaN</code></strong>！",
            ],
        ),
        example(
            "真题演练：必检与免检异常精准识别（2023 A 卷单选 + OOP-DRILL 双题）",
            r"（1）【2023 A 卷单选】Java 中必须在方法中用 <code>try-catch</code> 捕获或在方法头用 <code>throws</code> 声明的异常类属于哪一类？<br>"
            + r"（2）【考纲精选】下列 4 个异常中，属于免检异常、无需强制处理的是：<br>A. <code>IOException</code>　B. <code>SQLException</code>　C. <code>NullPointerException</code>　D. <code>ClassNotFoundException</code>",
            r"脑海立刻调出 Throwable 继承树：凡是属于 <code>Error</code> 或 <code>RuntimeException</code> 家族的都是免检，其余 <code>Exception</code> 子类全都是必检！",
            [
                r"<strong>解（1）</strong>：必须由编译器强制要求 <code>try-catch</code> 或 <code>throws</code> 声明的是 <strong>必检异常（Checked Exception）</strong>，即 <strong><code>Exception</code> 及其除 <code>RuntimeException</code> 之外的所有子类</strong>！",
                r"<strong>解（2）</strong>：<code>IOException</code>、<code>SQLException</code>、<code>ClassNotFoundException</code> 均为外部资源不可控的必检异常；只有 <strong>C. <code>NullPointerException</code></strong> 继承自 <code>RuntimeException</code>，属于免检异常！",
            ],
            r'顺带防坑：<code>IllegalArgumentException</code>（参数非法）和 <code>NumberFormatException</code>（如 <code>Integer.parseInt("abc")</code>）都是 <code>RuntimeException</code> 的子类，属于<strong>免检异常</strong>！',
            tag="2023 A 卷真题",
        ),
        warn(
            "异常分类 3 大高频避坑",
            [
                r"<strong>避坑 1：误以为 <code>Exception</code> 下的所有子类都是必检异常！</strong>漏排了特例 <code>RuntimeException</code> 及其子类！",
                r"<strong>避坑 2：在 <code>try-catch</code> 里把父类 <code>catch (Exception e)</code> 写在子类 <code>catch (IOException e)</code> 前面！</strong>这会导致后面的子类 <code>catch</code> 永远不可达，<strong>直接编译报错！</strong>记住铁律：<strong>多 catch 块必须“先子类、后父类”</strong>！",
                r"<strong>避坑 3：忘记 <code>assert</code> 默认关闭</strong>，切勿把带副作用的业务代码（如 <code>assert list.remove(x);</code>）塞进 <code>assert</code> 表达式里，否则上线关闭断言时业务代码直接消失！",
            ],
        ),
        tip(
            "异常分类速记口诀",
            r"<strong>Throwable 分两家：Error 天灾救不了，Exception 异常可抓捕；Runtime 家族全免检（空指越界除零转），其余 Exception 皆必检（IO/SQL/Clone 必处理）；多 catch 块先小后大排，assert 调试 -ea 开！</strong>",
        ),
    ),
    section(
        "java-ch6-s2",
        "7.2 try-catch-finally 执行顺序、返回值暂存槽位与 throw/throws 辨析",
        "阅读程序压轴",
        intuition(
            "零基础直觉：finally 就像机场安检的“必经通道”——哪怕你在 try 里已经举着 return 准备登机，也得先把行李寄存在暂存柜，走完 finally 再飞！",
            [
                r"<code>try-catch-finally</code> 是华农 <strong>2023 & 2024 连续两年 A 卷阅读程序第 2 题的固定压轴常客</strong>！核心直觉只有两条：<br>① <code>try</code> 块里某一行一旦抛出异常，<strong>这一行之后 <code>try</code> 块剩下的所有代码瞬间作废不再执行</strong>，控制流立刻跳进匹配的 <code>catch</code> 块；<br>② 无论 <code>try</code> 里是否抛出异常、无论有没有 <code>catch</code> 住、甚至无论 <code>try/catch</code> 里有没有执行 <code>return</code>，<strong><code>finally</code> 块在方法真正退出前几乎 100% 必定执行</strong>（唯一能阻止 <code>finally</code> 的极端情况是提前调用 <code>System.exit(0)</code> 直接拔掉 JVM 电源！）。",
                r"最迷人也最容易踩坑的是<strong>“<code>try</code> 里 <code>return x;</code>，然后 <code>finally</code> 里把 <code>x++</code>”到底返回几</strong>？JVM 字节码底层有一个<strong>“返回值暂存槽位”</strong>：<code>try</code> 执行到 <code>return x;</code> 时，会先拍一张快照把当前 <code>x</code> 存进暂存槽，再跑去执行 <code>finally</code>！所以 <code>finally</code> 里改基本类型变量 <code>x</code> <strong>改不动暂存槽里的快照</strong>——除非 <code>finally</code> 里自己也霸道地写了一句 <code>return</code> 把暂存槽直接覆盖掉！",
            ],
        ),
        principle(
            "底层机理：throw vs throws 区别、try-catch-finally 执行流与 return 暂存机制",
            [
                r'<strong><code>throw</code> vs <code>throws</code> 五维精准辨析（必考对比！）</strong>：<br>• <strong><code>throw</code>（动词，干实事）</strong>：写在<strong>方法体内部</strong>，后面跟<strong>1 个具体异常对象实例</strong>（<code>throw new Exception("边长必须大于0");</code>），执行到它立刻引爆异常中断当前流程；<br>• <strong><code>throws</code>（声明，贴免责警示牌）</strong>：写在<strong>方法签名头部</strong>（小括号和大括号之间），后面跟<strong>1 个或多个异常类名（逗号分隔）</strong>（<code>throws IOException, SQLException</code>），表示“本方法可能抛出这些异常但我不处理，甩锅给调用者去处理”！',
                r"<strong><code>try-catch-finally</code> 完整执行路径</strong>：<br>① <strong>无异常路径</strong>：执行完整 <code>try</code> → 跳过全部 <code>catch</code> → 执行 <code>finally</code> → 执行 <code>finally</code> 后面的正常代码；<br>② <strong>有异常且被 <code>catch</code> 捕获</strong>：<code>try</code> 在抛异常那一行立即中断 → 跳入首个类型匹配的 <code>catch</code> 执行 → 执行 <code>finally</code> → <strong>异常已被消化，继续执行 <code>finally</code> 后面的代码</strong>（在循环中会继续下一轮循环！）；<br>③ <strong>有异常但未匹配任何 <code>catch</code></strong>：<code>try</code> 中断 → 仍先执行 <code>finally</code> → 将未捕获的异常继续向上抛给调用者（<code>finally</code> 之后的代码不执行！）。",
                r'<strong><code>try / finally</code> 与 <code>return</code> 交织的 3 条铁律（高阶必考！）</strong>：<br>• <strong>铁律 1（基本类型快照）</strong>：<code>try { int x = 1; return x; } finally { x = 2; }</code> → 返回 <strong><code>1</code></strong>！（暂存槽早已锁存数值 <code>1</code>，<code>finally</code> 改局部变量 <code>x</code> 不影响返回值）；<br>• <strong>铁律 2（可变引用对象内容修改）</strong>：<code>try { sb.append("A"); return sb; } finally { sb.append("B"); }</code> → 返回 <strong><code>"AB"</code></strong>！（暂存槽锁存的是堆地址，<code>finally</code> 顺着同一地址改了堆中对象内容！）；<br>• <strong>铁律 3（<code>finally</code> 内强行 <code>return</code>）</strong>：如果 <code>finally</code> 里自己写了 <code>return 99;</code>，它会<strong>直接覆盖 <code>try/catch</code> 的返回值，甚至把 <code>try</code> 里抛出的未捕获异常直接吞掉</strong>（工程中严禁在 <code>finally</code> 里写 <code>return</code>！）！',
                r'<strong>JDK 7+ <code>try-with-resources</code> 自动关流语法</strong>：<code>try (FileReader fr = new FileReader("a.txt")) { ... }</code>，凡是实现了 <code>AutoCloseable</code> 接口的资源，退出 <code>try</code> 时由编译器自动生成 <code>finally</code> 安全关闭，杜绝资源泄漏。',
            ],
        ),
        diagram(
            "JVM 字节码揭秘：try { return x; } finally { x = 2; } 为什么依然返回 1？",
            r"""
源码: static int test() { int x = 1; try { return x; } finally { x = 2; } }

  执行步骤              局部变量 x        JVM 返回值暂存槽 (returnSlot)
  --------------------------------------------------------------------
  1. int x = 1;            1                    (未写入)
  2. 进入 try -> return x: 1   ==拷贝快照==>       [ 1 ]  (已锁定!)
  3. 暂停返回，转去执行 finally:
       x = 2;              2   (只改了x!)         [ 1 ]  (纹丝不动!)
  4. finally 结束，真正弹栈返回 returnSlot 中的值  ==>  返回 1 !!
""",
            r"如果第 3 步的 <code>finally</code> 里写了 <code>return 2;</code>，JVM 会直接用 <code>2</code> 砸掉 <code>returnSlot</code> 里的 <code>1</code> 并提前返回 <code>2</code>！",
        ),
        table(
            ["对比维度", ic("throw"), ic("throws")],
            [
                ["<strong>书写位置</strong>", "<strong>方法体内部</strong>（可执行语句）", "<strong>方法签名头部</strong>（参数列表之后）"],
                ["<strong>后面跟什么</strong>", "<strong>1 个具体异常对象</strong>（如 <code>new Exception(...)</code>）", "<strong>1 个或多个异常类名</strong>（如 <code>IOException, Exception</code>）"],
                ["<strong>运行时含义</strong>", "<strong>真真切切在此处抛出异常</strong>，中断后续代码", "仅向编译器<strong>声明可能抛出</strong>，未必真的发生"],
                ["<strong>复数结尾记忆</strong>", "单数：一次只能抛 1 个对象", "复数 s：一次可声明多个异常类型"],
            ],
        ),
        formula(
            "for 循环包裹 try-catch-finally 的三段执行不变量",
            [
                r"对循环体 <code>try { A; B; } catch (E e) { C; } finally { D; }</code>：每轮迭代要么走 $A \to B \to D$（正常），要么走 $A(\text{抛异常中断}) \to C \to D$（异常），<strong>$D$（<code>finally</code>）在每一轮都必执行恰好 1 次</strong>！",
            ],
        ),
        derivation(
            "一步步追踪：2023 A 卷阅读程序 2 密码校验为何第 3 次多印了一行字？",
            [
                r'在 2023-12 期末 A 卷阅读程序 2 中，<code>check(String password)</code> 校验顺序为：① 若 <code>password == null</code> 抛 <code>"密码不能为null"</code>；② 若长度 <code>&lt; 6</code> 抛 <code>"密码长度不够"</code>；③ 校验通过才执行 <code>System.out.println("对密码[" + password + "]进行了检测.");</code> 并返回 <code>"密码有效"</code>！',
                r'主方法循环测试 <code>{"1234", null, "123456789"}</code>，每次在 <code>try</code> 里接住返回值，<code>catch</code> 接异常消息，<code>finally</code> 统一打印 <code>[pwd]检测完成，结果：...</code>。',
                r'<strong>核心抓手</strong>：前两次（<code>"1234"</code> 和 <code>null</code>）在 <code>check</code> 开头就 <code>throw</code> 提前中止了，<strong>根本没走到 <code>check</code> 末尾那句 <code>"对密码[...]进行了检测."</code></strong>；只有第 3 次 <code>"123456789"</code> 通过全部校验，先在 <code>try</code> 里印出 <code>对密码[123456789]进行了检测.</code>，再进 <code>finally</code> 印出 <code>[123456789]检测完成，结果：密码有效.</code>！',
            ],
        ),
        example(
            "真题演算：构造抛异常 + for 循环内 try-catch-finally 逐行追踪（2024 A 卷阅读程序 2 原题）",
            r"写出下面 2024-12 期末 A 卷阅读程序 2 的精确运行输出（注意每行标点与顺序！）："
            + code_block(
                r"""public class RegularPolygon {
    private double length;
    private int number;
    public RegularPolygon(double length, int number) throws Exception {
        if (length <= 0) throw new Exception("边长必须大于0");
        if (number < 3)  throw new Exception("边数必须大于等于3");
        this.length = length;
        this.number = number;
    }
    @Override
    public String toString() {
        return String.format("正%d边形的边长%.2f", number, length);
    }
}
public class Main {
    public static void main(String[] args) {
        double[] lengths = {10.56, 6.0, 0.0};
        int[] numbers    = {4,     2,   10};
        for (int i = 0; i < numbers.length; i++) {
            try {
                System.out.println(new RegularPolygon(lengths[i], numbers[i]));
            } catch (Exception e) {
                System.out.println(e.getMessage());
            } finally {
                System.out.println("i=" + i);
            }
        }
    }
}""",
                "2024 A 卷阅读程序 2 原题",
            ),
            r"逐轮追踪 <code>i = 0, 1, 2</code>，紧盯构造方法里的<strong>两个 <code>if</code> 先后检查顺序</strong>（先查 <code>length &lt;= 0</code>，再查 <code>number &lt; 3</code>），并牢记每一轮 <code>finally</code> 都会雷打不动打印 <code>i=...</code>！",
            [
                r"<strong>第 1 轮（<code>i = 0</code>：<code>length = 10.56, number = 4</code>）</strong>：<br>• 两个 <code>if</code> 均为假，构造成功，<code>toString()</code> 格式化输出 → <strong><code>正4边形的边长10.56</code></strong>；<br>• 跳过 <code>catch</code>，进入 <code>finally</code> → <strong><code>i=0</code></strong>。",
                r"<strong>第 2 轮（<code>i = 1</code>：<code>length = 6.0, number = 2</code>）</strong>：<br>• <code>6.0 &lt;= 0</code> 假；<code>2 &lt; 3</code> 为真！立刻抛出异常中断 <code>println</code>，跳入 <code>catch</code> 打印 <code>e.getMessage()</code> → <strong><code>边数必须大于等于3</code></strong>；<br>• 进入 <code>finally</code> → <strong><code>i=1</code></strong>。",
                r"<strong>第 3 轮（<code>i = 2</code>：<code>length = 0.0, number = 10</code>）</strong>：<br>• <code>0.0 &lt;= 0</code> 为真！立刻抛出异常跳入 <code>catch</code> → <strong><code>边长必须大于0</code></strong>；<br>• 进入 <code>finally</code> → <strong><code>i=2</code></strong>。",
            ],
            r"标准完整 6 行输出：<br><code>正4边形的边长10.56</code><br><code>i=0</code><br><code>边数必须大于等于3</code><br><code>i=1</code><br><code>边长必须大于0</code><br><code>i=2</code><br>思考变式：如果第 3 轮数据是 <code>(0.0, 2)</code> 同时违法呢？因为构造里先判断 <code>length &lt;= 0</code>，所以<strong>只会触发第一个异常 <code>边长必须大于0</code></strong>，根本走不到第二个 <code>if</code>！",
            tag="2024 A 卷 5 分真题",
        ),
        warn(
            "try-catch-finally 3 大考场坑",
            [
                r"<strong>坑 1：认为 <code>try</code> 后面必须跟 <code>catch</code></strong>。错！<code>try</code> 后面可以只跟 <code>finally</code>（无 <code>catch</code>），即 <code>try-finally</code> 完全合法（异常照常向上抛，但在抛之前先把 <code>finally</code> 清理干完）！",
                r"<strong>坑 2：<code>finally</code> 里修改基本类型变量不会改变 <code>try</code> 里早已暂存的 <code>return</code> 返回值！</strong>只有 <code>finally</code> 自己写 <code>return</code> 才会覆盖返回值。",
                r"<strong>坑 3：子类重写父类方法时，声明 <code>throws</code> 的必检异常不能比父类更宽泛！</strong>（若父类方法没写 <code>throws</code>，子类重写绝对不能 <code>throws</code> 任何必检异常，只能内部 <code>try-catch</code> 消化掉或抛免检异常！）。",
            ],
        ),
        tip(
            "异常处理流满分口诀",
            r"<strong>throw 体里抛对象，throws 头上挂清单；异常一炸 try 立断，匹配 catch 再进 fin；finally 几乎永必走，唯有 System.exit 断电停；暂存快照锁基本，finally 莫乱写 return！</strong>",
        ),
    ),
]
