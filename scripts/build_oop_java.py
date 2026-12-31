#!/usr/bin/env python3
"""
Build structured subject JSON bank for:
  面向对象程序设计（Java） (oop-java)
College: 数学与信息学院 (math-info)

Sources:
  - 2025秋-面向对象程序设计-期末考试说明.pdf
  - 华南农业大学《面向对象程序设计》期末考试A卷 (2024-12) + 参考答案及评分标准
  - 华南农业大学《面向对象程序设计》期末考试A卷 (2023-12) + 参考答案及评分标准
"""
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT_PATH = ROOT / 'public' / 'data' / 'subjects' / 'oop-java.json'


def esc_dollar(s: str) -> str:
    return re.sub(r'(?<!\\)\$', r'\\$', s or '')


def build():
    chapters = [
        {
            'ch': 0, 'code': '第1章', 'title': 'Java 语言概述',
            'summary': 'Java 技术体系与平台（JDK/JRE/JVM）、跨平台字节码执行机制与源程序文件命名规范。',
            'focus': [
                '一个 `.java` 源文件至多含一个 `public` 类/接口/枚举，且文件名必须与该 `public` 类型完全同名',
                '一个源文件编译后会为其中每个类（含内部类、匿名类）各生成一个独立 `.class` 字节码文件',
                '`package` 语句必须位于源文件首行，其后为 `import` 语句，再后为类型定义'
            ],
            'difficult': ['局部内部类编译名为 `外部类\\$1内部类名.class`，成员内部类为 `外部类\\$内部类名.class`']
        },
        {
            'ch': 1, 'code': '第2章', 'title': 'Java 语言基础',
            'summary': '基本数据类型、溢出与转换、运算符、String/StringBuilder/StringBuffer 字符串类及 Scanner 控制台输入。',
            'focus': [
                '8 种基本类型（byte/short/int/long/float/double/char/boolean）的字长、范围与整型溢出回绕',
                '`String` 不可变性与常量池，`StringBuilder`（非线程安全、快）与 `StringBuffer`（线程安全）区别',
                '`Scanner` 读取基本类型与字符串（`next()` vs `nextLine()`）及 `System.out.printf` 格式化输出'
            ],
            'difficult': ['`int temp = -10; while (temp < 0) temp--;` 会因 `int` 下溢回绕到 `Integer.MAX_VALUE`（正数）而在确定次数后停止！']
        },
        {
            'ch': 2, 'code': '第3章', 'title': 'Java 语言进阶（流程控制与数组）',
            'summary': '分支循环语句、一维数组与不规则二维数组（锯齿数组）的动态创建与初始化、可变参数 `int...`。',
            'focus': [
                '数组创建：`new int[10]`（默认全 0）、`new int[]{...}`，绝不能同时写长度与初始化列表 `new int[10]{0}`',
                '不规则二维数组先建外层 `new String[groups][]`，再逐行分配 `names[i] = new String[n]`',
                '可变参数 `void add(int... nums)` 可传 `()`、`(1,2,3)`、`(new int[]{1,2,3})`，但不能直接传 `({1,2,3})`'
            ],
            'difficult': ['静态初始化简写 `{1, 2, 3}` 仅可用于数组变量声明处，不能直接作为方法实参！']
        },
        {
            'ch': 3, 'code': '第4章', 'title': '对象和类',
            'summary': '类与对象封装、构造方法与 `this(...)`、方法重载（Overload）、访问修饰符、静态成员（static）与初始化块。',
            'focus': [
                '构造方法与类同名、无返回类型（加 `void` 变成普通方法）；`this(...)` 调用同类构造必须放第一行',
                '方法重载：同类中方法名相同、**参数列表（个数/类型/顺序）不同**；仅返回类型或修饰符不同不构成重载',
                '静态成员（`static`）属于类，可通过 `类名.方法()` 直接调用，静态方法不能直接访问实例成员和 `this`'
            ],
            'difficult': ['访问修饰符范围：`private`（本类）< 缺省（同包）< `protected`（同包+异包子类）< `public`（全局）']
        },
        {
            'ch': 4, 'code': '第5章', 'title': '继承、多态与抽象类',
            'summary': '单继承、`super(...)` 构造链、方法覆盖（Override）、向上/向下转型与多态、Object 常用方法（toString/equals/hashCode/clone）与抽象类。',
            'focus': [
                '方法覆盖“两同两小一大”：方法名与参数列表相同；返回值协变（子类或相同）、抛出异常更小；访问权限更大或相等',
                '子类不继承父类 `private` 成员、构造方法及跨包缺省成员；静态方法被隐藏（Hide）而非多态覆盖',
                '覆盖 `equals(Object o)` 必须同步覆盖 `hashCode()` 使用相同字段；`clone()` 需实现 `Cloneable` 并调用 `super.clone()`'
            ],
            'difficult': ['抽象类可以没有抽象方法，也可以有构造方法（供子类 `super()` 调用），只是不能直接 `new` 实例化；`final` 方法不可被子类覆盖']
        },
        {
            'ch': 5, 'code': '第6章', 'title': '接口、内部类和 Lambda 表达式',
            'summary': 'Java 8+ 接口（常量/抽象/default/static 方法）、函数式接口 `@FunctionalInterface`、Comparable/Comparator、内部类/匿名类与 Lambda。',
            'focus': [
                '接口中 `static` 方法仅属于接口本身（用 `接口名.方法()` 调用），**不会被实现类或子接口继承**',
                '`@FunctionalInterface` 注解在编译期检查接口是否恰好有 1 个抽象方法，配合 Lambda 表达式使用',
                '匿名内部类可实现任意接口、继承抽象类或非 `final` 普通类，不仅限于函数式接口'
            ],
            'difficult': ['`Comparable<T>` 在类内部定义自然排序 `compareTo(T o)`；`Comparator<T>` 在外部定义定制比较器 `compare(T a, T b)`']
        },
        {
            'ch': 6, 'code': '第7章', 'title': '异常、断言和日志',
            'summary': 'Throwable 层次（Error/Exception/RuntimeException）、必检异常与免检异常、`try-catch-finally` 与 `throw`/`throws`。',
            'focus': [
                '必检异常（Checked Exception）：`Exception` 及其除 `RuntimeException` 以外的子类，必须 `try-catch` 或 `throws` 声明',
                '免检异常：`Error` 和 `RuntimeException` 及其子类（如 `NullPointerException`, `ArrayIndexOutOfBoundsException`）',
                '`finally` 块无论是否抛出异常都会执行，常用于释放资源或收尾输出'
            ],
            'difficult': ['`throw` 在方法体内抛出具体异常对象；`throws` 在方法头声明可能抛出的异常类型']
        },
        {
            'ch': 7, 'code': '第8章', 'title': '泛型程序设计',
            'summary': '泛型类、泛型接口、泛型方法、类型参数限定（`extends` 多边界）与通配符（`? extends T` / `? super T`）。',
            'focus': [
                '多边界限定语法：`<T extends 父类 & 接口1 & 接口2>`——**类必须写在最前面**，且统一用 `extends` 不能用 `implements`',
                '静态泛型方法语法：`public static <T extends Comparable<T>> ReturnType method(T[] arr)`',
                '上界通配符 `ArrayList<? extends Number>` 可接收 `Number` 及其子类（如 `Integer`、`Double`）的集合'
            ],
            'difficult': ['泛型方法调用时可显式指定类型参数 `Tools.<Integer>getMinMax(arr)` 或由编译器自动推断']
        },
        {
            'ch': 8, 'code': '第10章', 'title': '输入输出（I/O 流）与集合框架',
            'summary': '字节流（InputStream/OutputStream）与字符流（Reader/Writer）、对象序列化（Serializable）、File 类及常用集合（ArrayList/HashSet/HashMap）。',
            'focus': [
                '文本文件逐字符读写用字符流 `FileReader` / `FileWriter`；二进制文件读写用字节流 `FileInputStream` / `FileOutputStream`',
                '对象序列化须实现标记接口 `java.io.Serializable`（配合 `ObjectOutputStream` / `ObjectInputStream`）',
                '第 9 章集合框架可在编程题中直接选用：`ArrayList`、`HashSet`、`HashMap` 与 `Iterator`'
            ],
            'difficult': ['区分 `Cloneable`（对象克隆）、`Serializable`（对象序列化）与 `Iterable`（增强 for 遍历）三大标记/核心接口']
        }
    ]

    questions = []

    # =========================================================================
    # 2024-2025 学年第 1 学期 A 卷（202412）
    # =========================================================================
    mcq_2024 = [
        (3, 1, '给出类 `Choice01` 的代码如下：\n```java\npublic class Choice01 {\n    private String name;\n}\n```\n下列选项中，是该类合法构造方法的是（ ）。',
         ['`public Choice01(String name) { this.name = name; }`',
          '`public void Choice01(String name) { this.name = name; }`',
          '`public new(String name) { this.name = name; }`',
          '`public Constructor(String name) { this.name = name; }`'], 'A',
         '答案：A。构造方法必须与类名完全相同且不能写任何返回类型（B 加了 `void` 变成普通方法；C/D 名称错误）。',
         '构造方法命名与返回类型规则'),
        (3, 2, '给出类 `Choice02` 的代码如下：\n```java\npublic class Choice02 {\n    public int process(int x, int y) { return x + y; }\n}\n```\n下列选项中定义的方法添加到类 `Choice02` 中，没有语法错误的是（ ）。',
         ['`public double process(int x, int y) { return x+y; }`',
          '`private static int process(int x, int y) { return x + y; }`',
          '`private double process(int a, int b) { return a+b; }`',
          '`public static double process(double x, double y) { return x + y; }`'], 'D',
         '答案：D。方法重载要求参数列表（类型/个数/顺序）不同。A/B/C 参数均为 `(int, int)` 与原方法签名冲突，仅改返回类型、修饰符或形参名均编译报错；D 参数为 `(double, double)` 合法重载。',
         '方法重载（Overload）判定条件'),
        (2, 3, 'Java 程序中创建数组对象，要求元素类型为 `int`，长度为 10，所有元素的初始值均为 0。则下面选项的语句中不能实现要求的是（ ）。',
         ['`int[] a1 = new int[10];`',
          '`int[] a2 = {0, 0, 0, 0, 0, 0, 0, 0, 0, 0};`',
          '`int[] a3 = new int[10] {0};`',
          '`int[] a4 = new int[] {0, 0, 0, 0, 0, 0, 0, 0, 0, 0};`'], 'C',
         '答案：C。Java 数组初始化不允许同时指定维数长度 `[10]` 和花括号初始值列表 `{0}`，会直接报语法错误。',
         'Java 数组动态与静态初始化语法'),
        (4, 4, '给出父类 `Parent` 和子类 `Child` 的代码如下：\n```java\npackage choice.c4;\npublic class Parent {\n    private void method1() { }\n    void method2() { }\n    protected void method3() { }\n    public void method4() { }\n    public static void method5() { }\n}\npackage choice.c4;\npublic class Child extends Parent { }\n```\n则子类继承父类的实例方法的个数是（ ）。',
         ['1', '2', '3', '4'], 'C',
         '答案：C。两类在同包 `choice.c4` 中：`method1` 为 `private` 不继承；`method5` 为 `static` 类方法不是实例方法；同包下缺省 `method2`、`protected` 的 `method3` 与 `public` 的 `method4` 共 3 个实例方法被继承。',
         '同包继承与访问控制 + 静态方法辨析'),
        (4, 5, '给出父类 `Base` 和子类 `Derived` 的代码如下：\n```java\npublic class Base {\n    public Base getObject() { return new Base(); }\n}\npublic class Derived extends Base { }\n```\n如果要在子类中覆盖（override）父类的 `getObject` 方法，下面选项中正确的是（ ）。',
         ['`@Override protected Base getObject() { return new Base(); }`',
          '`@Override public Derived getObject() { return new Derived(); }`',
          '`@Override public Base getObject(Base base) { return base; }`',
          '`@Override public Object getObject() { return new Base(); }`'], 'B',
         '答案：B。覆盖须满足访问权限不缩小（A 从 `public` 降为 `protected` 错）、参数列表相同（C 多了参数是重载不是覆盖）、返回类型协变（须为 `Base` 或其子类 `Derived`，D 返回 `Object` 变大错）。',
         '方法覆盖协变返回类型与权限规则'),
        (4, 6, '给出如下类的定义：\n```java\nclass Emp { }\nclass FullTimeEmp extends Emp { }\nclass PartTimeEmp extends Emp { }\nclass Staff extends FullTimeEmp { }\n```\n下面选项中给出的赋值语句中，错误的是（ ）。',
         ['`Emp emp1 = new Staff();`',
          '`FullTimeEmp emp3 = new Staff();`',
          '`PartTimeEmp emp2 = new Staff();`',
          '`Staff emp = new Staff();`'], 'C',
         '答案：C。`Staff` 继承自 `FullTimeEmp` 和 `Emp`，与 `PartTimeEmp` 无继承关系，不能向上转型赋值给 `PartTimeEmp`。',
         '继承层次与引用向上转型'),
        (4, 7, '下面关于 Java 语言抽象类的说法中正确的是（ ）。',
         ['抽象类中至少要定义一个抽象方法',
          '抽象类不能用 `new` 运算符创建对象，因此没有构造方法',
          '抽象类的父类也必须是抽象类',
          '抽象类的子类可以是抽象类也可以不是抽象类'], 'D',
         '答案：D。抽象类可以没有抽象方法（A 错）；抽象类有构造方法供子类 `super()` 调用（B 错）；抽象类可以继承普通非抽象类如 `Object`（C 错）；子类若不实现全部抽象方法则仍是抽象类，全部实现则可为具体类（D 对）。',
         '抽象类四大核心性质'),
        (5, 8, '给出如下接口和实现类的代码：\n```java\ninterface Processor {\n    int NUMBER = 100;\n    void process(int n);\n    default void process() { process(NUMBER); }\n    static void clear() { }\n}\nclass Foo implements Processor {\n    @Override public void process(int n) { }\n}\n```\n则下面选项给出的语句中有错误的是（ ）。',
         ['`Foo foo = new Foo(); foo.process(10);`',
          '`Foo foo = new Foo(); foo.process();`',
          '`Foo.clear();`',
          '`int n = Foo.NUMBER;`'], 'C',
         '答案：C。Java 8+ 中接口的 `static` 方法不会被实现类继承，只能通过接口名 `Processor.clear()` 调用，不能写 `Foo.clear()`。',
         '接口 static / default 方法继承规则'),
        (5, 9, '给出如下类定义的代码：\n```java\npublic class Demo {\n    public void test() {\n        class Task { }\n        System.out.println(new Task());\n    }\n}\n```\n上面代码中类 `Task` 编译后的目标文件名是（ ）。',
         ['`Demo\\$1Task.class`', '`Demo.test\\$Task.class`', '`Task.class`', '`Demo\\$Task.class`'], 'A',
         '答案：A。定义在方法内的局部内部类编译命名规则为 `外部类名\\$序号内部类名.class`，故为 `Demo\\$1Task.class`（成员内部类才是 `Demo\\$Task.class`）。',
         '局部内部类编译后的 .class 文件名'),
        (7, 10, '要定义泛型类 `Player`，要求其类型参数 `T` 接收的类必须是 `Media` 类或其后代类并且实现了接口 `Decodable`，则下面选项中的类头部正确的是（ ）。',
         ['`class Player<T extends Decodable & Media>`',
          '`class Player<T extends Media & Decodable>`',
          '`class Player<T extends Media implements Decodable>`',
          '`class Player<T implements Decodable extends Media>`'], 'B',
         '答案：B。泛型多边界限定统一使用 `extends` 和 `&`，且当同时有类和接口时，**类必须排在最前面**，故为 `<T extends Media & Decodable>`。',
         '泛型类型参数多边界限定语法'),
        (8, 11, '如果希望逐个字符读取文本文件 `readme.txt`，则创建流对象打开文件时，下面选项中最适合的是（ ）。',
         ['`FileInputStream input1 = new FileInputStream("readme.txt");`',
          '`FileOutputStream input2 = new FileOutputStream("readme.txt");`',
          '`FileReader input3 = new FileReader("readme.txt");`',
          '`FileWriter input4 = new FileWriter("readme.txt");`'], 'C',
         '答案：C。逐字符读取文本文件应使用字符输入流 `FileReader`（`FileInputStream` 是字节输入流，`Writer`/`OutputStream` 是输出流）。',
         '字节流与字符流选型'),
        (0, 12, '给定如下 Java 源程序代码：\n```java\npackage choice.c12;\npublic class Problem { }\nclass Main { }\n```\n则该源程序代码保存为源程序文件的文件名应该是（ ）。',
         ['扩展名是 `java` 的任意名称', '`Main.java`', '`Problem.java`', '`c12.java`'], 'C',
         '答案：C。Java 规定源文件若包含 `public` 类，则文件名必须与该 `public` 类名完全一致，故必须保存为 `Problem.java`。',
         'Java 源文件命名规范'),
        (1, 13, '给出循环语句如下：\n```java\nint temp = -10;\nwhile (temp < 0) temp--;\n```\n对于该循环语句的执行，下面说法中正确的是（ ）。',
         ['循环开始后不会停止',
          '循环开始后会停止，且循环次数确定',
          '循环开始后会停止，但循环次数不确定',
          '循环不会开始'], 'B',
         '答案：B。`int` 为 32 位有符号补码整型，`temp` 从 `-10` 一直递减到 `Integer.MIN_VALUE`（$-2^{31}$）后再减 1 会发生整型下溢回绕为 `Integer.MAX_VALUE`（$2^{31}-1 > 0$），循环终止，且迭代次数完全确定。',
         '32 位 int 整型下溢回绕机制'),
        (8, 14, '如果要让 Java 对象可序列化，则定义类时需要实现的接口是（ ）。',
         ['`java.lang.Cloneable`', '`java.util.RandomAccess`', '`java.io.Serializable`', '`java.lang.Iterable`'], 'C',
         '答案：C。对象序列化须实现标记接口 `java.io.Serializable`；`Cloneable` 用于对象克隆，`Iterable` 用于增强 for 循环。',
         'Java 对象序列化标记接口'),
        (2, 15, '给定如下类的代码：\n```java\npublic class Utils {\n    public static void add(int... numbers) { }\n}\n```\n则下列对方法 `add` 调用的选项中错误的是（ ）。',
         ['`Utils.add();`', '`Utils.add(1, 2, 3);`', '`Utils.add(new int[]{1, 2, 3});`', '`Utils.add({1, 2, 3});`'], 'D',
         '答案：D。可变参数底层等价于数组，支持 0 个参数、多个散列参数或匿名数组 `new int[]{...}`，但简化数组字面量 `{1, 2, 3}` 不能直接做方法参数。',
         '可变参数方法（varargs）合法调用方式')
    ]

    for ch_idx, n, q_txt, opts, ans_l, explain, key_t in mcq_2024:
        questions.append({
            'id': f'oop-24-mcq-{n}', 'ch': ch_idx, 'chCode': chapters[ch_idx]['code'],
            'paper': 'OOP-2024-A', 'paperLabel': '2024-12 期末A卷', 'origType': '单项选择题',
            't': '单选题', 'n': n, 'w': 2, 'q': q_txt, 'o': opts, 'a': [ans_l], 'ans': explain, 'key': key_t
        })

    # 2024-12 程序填空 (3 题共 10 空，支持逐空自动判分)
    fill_2024 = [
        (7, 1, 8,
         '【2024-12 程序填空 1】定义一个泛型静态方法，把两个升序数组合并为一个升序数组，要求数组元素类型必须实现 `Comparable` 接口：\n```java\npublic class ArrayUtils {\n    public static <T  （1） > T[] mergeSortedArray(T[] array1, T[] array2) {\n        T[] result = (T[]) Array.newInstance(\n            array1.getClass().getComponentType(), array1.length + array2.length);\n        int i = 0, j = 0, k = 0;\n        while (i < array1.length && j < array2.length) {\n            if ( （2） < 0) { result[k++] = array1[i++]; }\n            else { result[k++] = array2[j++]; }\n        }\n        while ( （3） ) { result[k++] = array1[i++]; }\n        while (j < array2.length) { （4） ; }\n        return result;\n    }\n}\n```\n请依次填写（1）~（4）空：',
         ['extends Comparable<T>', 'array1[i].compareTo(array2[j])', 'i < array1.length', 'result[k++] = array2[j++]'],
         {'extends Comparable<T>': ['extends Comparable<? super T>', 'extends Comparable'],
          'i < array1.length': ['i<array1.length'],
          'result[k++] = array2[j++]': ['result[k++]=array2[j++]']},
         '参考答案：\n(1) `extends Comparable<T>`\n(2) `array1[i].compareTo(array2[j])`\n(3) `i < array1.length`\n(4) `result[k++] = array2[j++]`\n解析：泛型上界用 `extends Comparable<T>`，调用 `compareTo` 比较元素大小，随后按归并排序逻辑拷贝两数组剩余元素。',
         '泛型方法边界 + Comparable + 归并数组'),
        (5, 2, 8,
         '【2024-12 程序填空 2】按要求填空：编译时检查 `Compressible` 是否符合函数式接口；`AbstractFile` 定义为抽象类且 `process` 方法不能被子类覆盖；`TarFile` 构造方法调用父类构造方法初始化 `fileName`。\n```java\n（1）\npublic interface Compressible {\n    void compress();\n}\npublic （2） class AbstractFile implements Compressible {\n    private String fileName;\n    public AbstractFile(String fileName) { this.fileName = fileName; }\n    public （3） void process() { compress(); }\n}\npublic class TarFile extends AbstractFile {\n    public TarFile(String fileName) { （4） ; }\n    @Override public void compress() { }\n}\n```\n请依次填写（1）~（4）空：',
         ['@FunctionalInterface', 'abstract', 'final', 'super(fileName)'],
         {},
         '参考答案：\n(1) `@FunctionalInterface`\n(2) `abstract`\n(3) `final`\n(4) `super(fileName)`\n解析：函数式接口注解为 `@FunctionalInterface`；不可被覆盖的方法用 `final` 修饰；子类构造首行用 `super(fileName)` 调用父类有参构造。',
         '@FunctionalInterface / abstract / final / super'),
        (2, 3, 4,
         '【2024-12 程序填空 3】方法 `inputNames` 输入学生名单存储到分组名单（每组人数不同）并返回：\n```java\npublic String[][] inputNames() {\n    Scanner scanner = new Scanner(System.in);\n    int numberOfGroups = scanner.nextInt();\n    String[][] names = （1） ;\n    for (int i = 0; i < names.length; i++) {\n        int n = scanner.nextInt();\n        names[i] = （2） ;\n        for (int j = 0; j < n; j++) names[i][j] = scanner.next();\n    }\n    return names;\n}\n```\n请依次填写（1）~（2）空：',
         ['new String[numberOfGroups][]', 'new String[n]'],
         {},
         '参考答案：\n(1) `new String[numberOfGroups][]`\n(2) `new String[n]`\n解析：Java 二维数组本质上是“数组的数组”，不规则数组先分配外层一维数组长度，内层留空，再在循环中逐行 `new String[n]`。',
         '不规则二维数组（锯齿数组）动态创建')
    ]
    for ch_idx, n, w, q_txt, ans_list, aliases, explain, key_t in fill_2024:
        questions.append({
            'id': f'oop-24-fill-{n}', 'ch': ch_idx, 'chCode': chapters[ch_idx]['code'],
            'paper': 'OOP-2024-A', 'paperLabel': '2024-12 期末A卷', 'origType': '程序填空题',
            't': '填空题', 'n': n, 'w': w, 'q': q_txt, 'o': [], 'a': ans_list,
            'aliases': aliases, 'caseSensitive': True, 'ans': explain, 'key': key_t
        })

    # 2024-12 阅读程序 (4 题)
    read_2024 = [
        (4, 1, '【2024-12 阅读程序 1】写出以下程序的运行结果：\n```java\npublic class Node implements Cloneable {\n    private int x, y;\n    public Node(int x, int y) { this.x = x; this.y = y; }\n    @Override protected Object clone() {\n        try { return super.clone(); }\n        catch (CloneNotSupportedException e) { return null; }\n    }\n    // getters & setters 略\n}\npublic class Main {\n    public static void move(Node node, int xOffset, int yOffset) {\n        node.setX(node.getX() + xOffset);\n        node.setY(node.getY() + yOffset);\n    }\n    public static void main(String[] args) {\n        Node node1 = new Node(1, 1);\n        Node node2 = (Node) node1.clone();\n        System.out.println(node1 == node2);\n        move(node2, 10, 10);\n        System.out.println(node1 == node2);\n        System.out.printf("node1:x=%d,y=%d\\n", node1.getX(), node1.getY());\n        System.out.printf("node2:x=%d,y=%d\\n", node2.getX(), node2.getY());\n    }\n}\n```',
         '运行结果：\n```\nfalse\nfalse\nnode1:x=1,y=1\nnode2:x=11,y=11\n```\n解析：`clone()` 创建了独立的新对象，故 `node1 == node2` 恒为 `false`；修改 `node2` 的基本类型字段 `x, y` 不影响 `node1`。',
         'Object.clone() 独立对象与引用比较'),
        (6, 2, '【2024-12 阅读程序 2】写出以下程序的运行结果：\n```java\npublic class RegularPolygon {\n    private double length; private int number;\n    public RegularPolygon(double length, int number) throws Exception {\n        if (length <= 0) throw new Exception("边长必须大于0");\n        if (number < 3) throw new Exception("边数必须大于等于3");\n        this.length = length; this.number = number;\n    }\n    @Override public String toString() {\n        return String.format("正%d边形的边长%.2f", number, length);\n    }\n}\npublic class Main {\n    public static void main(String[] args) {\n        double[] lengths = {10.56, 6.0, 0.0};\n        int[] numbers = {4, 2, 10};\n        for (int i = 0; i < numbers.length; i++) {\n            try { System.out.println(new RegularPolygon(lengths[i], numbers[i])); }\n            catch (Exception e) { System.out.println(e.getMessage()); }\n            finally { System.out.printf("i=%d\\n", i); }\n        }\n    }\n}\n```',
         '运行结果：\n```\n正4边形的边长10.56\ni=0\n边数必须大于等于3\ni=1\n边长必须大于0\ni=2\n```\n解析：`i=0` 正常构造；`i=1` 边数 `2 < 3` 抛异常；`i=2` 边长 `0.0 <= 0` 先触发异常；每次循环 `finally` 均执行。',
         'try-catch-finally 执行顺序与构造抛异常'),
        (4, 3, '【2024-12 阅读程序 3】写出以下程序的运行结果：\n```java\npublic abstract class Vehicle {\n    public static String info() { return "运输车辆"; }\n    public abstract String transfer();\n}\npublic class Bus extends Vehicle {\n    private int number;\n    public Bus(int number) { this.number = number; }\n    @Override public String transfer() { return "载客数:" + number; }\n    public static String info() { return "公共汽车"; }\n}\npublic class Truck extends Vehicle {\n    private int weight;\n    public Truck(int weight) { this.weight = weight; }\n    @Override public String transfer() { return "最大载重:" + weight; }\n    public static String info() { return "卡车"; }\n}\npublic class Main {\n    public static void main(String[] args) {\n        Vehicle[] vehicles = {new Bus(50), new Truck(55)};\n        for (Vehicle vehicle : vehicles) {\n            System.out.println(Vehicle.info());\n            System.out.println(vehicle.transfer());\n        }\n    }\n}\n```',
         '运行结果：\n```\n运输车辆\n载客数:50\n运输车辆\n最大载重:55\n```\n解析：`Vehicle.info()` 静态绑定调用父类静态方法；`vehicle.transfer()` 动态绑定（多态）分别调用 `Bus` 和 `Truck` 的重写方法。',
         '静态方法绑定 vs 实例方法多态分派'),
        (5, 4, '【2024-12 阅读程序 4】写出以下程序的运行结果：\n```java\npublic interface Action { String check(int n); }\npublic class Main {\n    public static void process(int[] array, Action action) {\n        for (int n : array) System.out.println(n + ":" + action.check(n));\n    }\n    public static void main(String[] args) {\n        int[] arr = {1, 2, 3, 4, 5};\n        process(arr, item -> { return item % 2 == 0 ? "偶数" : "奇数"; });\n    }\n}\n```',
         '运行结果：\n```\n1:奇数\n2:偶数\n3:奇数\n4:偶数\n5:奇数\n```\n解析：`Action` 是函数式接口，Lambda 表达式实现 `check(int n)` 回调判断奇偶性。',
         '函数式接口回调与 Lambda 表达式')
    ]
    for ch_idx, n, q_txt, ans_t, key_t in read_2024:
        questions.append({
            'id': f'oop-24-read-{n}', 'ch': ch_idx, 'chCode': chapters[ch_idx]['code'],
            'paper': 'OOP-2024-A', 'paperLabel': '2024-12 期末A卷', 'origType': '阅读程序题',
            't': '阅读程序题', 'n': n, 'w': 5, 'ex': True, 'q': q_txt, 'o': [], 'a': [], 'ans': ans_t, 'key': key_t
        })

    # 2024-12 程序设计 (3 题)
    prog_2024 = [
        (2, 1, '【2024-12 程序设计 1 · 基础编程（10分）】编写程序查找两个数组中不同的数：\n(1) 从键盘输入整数 `n`；\n(2) 输入 `n` 个不相同的正整数存放到数组 `a`；\n(3) 把这 `n` 个正整数和 1 个不同的正整数以不同顺序输入并存放到数组 `b`；\n(4) 从数组 `b` 中找到在数组 `a` 中不存在的整数并输出；\n(5) 类放在 `prog.p01` 包中（注意不要把所有功能逻辑都塞在 `main` 中，否则扣 0.5 分）。',
         '参考程序（求和相减法 O(n)，也可用双重循环或异或）：\n```java\npackage prog.p01;\nimport java.util.Scanner;\n\npublic class FindNumber {\n    public static int sum(int[] array) {\n        int result = 0;\n        for (int v : array) result += v;\n        return result;\n    }\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        int n = sc.nextInt();\n        int[] a = new int[n];\n        int[] b = new int[n + 1];\n        for (int i = 0; i < n; i++) a[i] = sc.nextInt();\n        for (int i = 0; i < n + 1; i++) b[i] = sc.nextInt();\n        System.out.println(sum(b) - sum(a));\n    }\n}\n```\n评分要点：包声明 0.5 分；拆分功能方法避免全写 `main`；输入输出与核心逻辑正确。',
         '数组输入输出与功能方法拆分'),
        (4, 2, '【2024-12 程序设计 2 · 类的定义（10分）】定义绘图程序“标签”类 `Label`：\n(1) 位于 `prog.p02` 包中；\n(2) 3 个私有成员变量：`int x, y`、`String text`，并提供封装（get/set）；\n(3) 有参构造方法初始化 `x, y, text`，若 `text == null` 抛出 `Exception("文本不能为null")`；\n(4) 无参构造方法创建 `(0, 0)`、文本为 `"label"` 的对象；\n(5) 覆盖 `equals` 和 `hashCode`，按 `x, y, text` 判等并保持契约一致；\n(6) 覆盖 `toString` 返回 `"文本@(x,y)"`。',
         '参考程序：\n```java\npackage prog.p02;\nimport java.util.Objects;\n\npublic class Label {\n    private int x;\n    private int y;\n    private String text;\n\n    public Label(int x, int y, String text) throws Exception {\n        if (text == null) throw new Exception("文本不能为null");\n        this.x = x;\n        this.y = y;\n        this.text = text;\n    }\n    public Label() throws Exception {\n        this(0, 0, "label");\n    }\n    @Override\n    public boolean equals(Object o) {\n        if (this == o) return true;\n        if (o == null || getClass() != o.getClass()) return false;\n        Label label = (Label) o;\n        return x == label.x && y == label.y && Objects.equals(text, label.text);\n    }\n    @Override\n    public int hashCode() {\n        return Objects.hash(x, y, text);\n    }\n    @Override\n    public String toString() {\n        return String.format("%s@(%d,%d)", text, x, y);\n    }\n    public int getX() { return x; }\n    public void setX(int x) { this.x = x; }\n    public int getY() { return y; }\n    public void setY(int y) { this.y = y; }\n    public String getText() { return text; }\n    public void setText(String text) { this.text = text; }\n}\n```\n评分避坑：`equals` 形参必须是 `Object`；`hashCode` 必须与 `equals` 使用完全相同的字段，否则扣 1.5 分！',
         '标准 JavaBean + 构造异常 + equals/hashCode/toString 模板'),
        (7, 3, '【2024-12 程序设计 3 · 泛型综合编程（10分）】在 `prog.p03` 包中编写程序查找数组最小值与最大值：\n(1) 定义泛型类 `TwoValue<T>` 存储 2 个 `T` 类型数据 `data1`、`data2` 及构造/get/set；\n(2) 定义工具类 `Tools`，含静态泛型方法 `getMinMax`：类型参数 `T` 要求实现 `Comparable<T>`，形参为 `T[] array`，返回 `TwoValue<T>`（`data1` 为最小值，`data2` 为最大值）。',
         '参考程序：\n```java\npackage prog.p03;\npublic class TwoValue<T> {\n    private T data1;\n    private T data2;\n    public TwoValue(T data1, T data2) {\n        this.data1 = data1; this.data2 = data2;\n    }\n    public T getData1() { return data1; }\n    public void setData1(T data1) { this.data1 = data1; }\n    public T getData2() { return data2; }\n    public void setData2(T data2) { this.data2 = data2; }\n}\n\npackage prog.p03;\npublic class Tools {\n    public static <T extends Comparable<T>> TwoValue<T> getMinMax(T[] array) {\n        T min = array[0], max = array[0];\n        for (int i = 1; i < array.length; i++) {\n            if (array[i].compareTo(min) < 0) min = array[i];\n            if (array[i].compareTo(max) > 0) max = array[i];\n        }\n        return new TwoValue<>(min, max);\n    }\n}\n```',
         '泛型类 + 有界静态泛型方法标准模板')
    ]
    for ch_idx, n, q_txt, ans_t, key_t in prog_2024:
        questions.append({
            'id': f'oop-24-prog-{n}', 'ch': ch_idx, 'chCode': chapters[ch_idx]['code'],
            'paper': 'OOP-2024-A', 'paperLabel': '2024-12 期末A卷', 'origType': '程序设计题',
            't': '程序设计题', 'n': n, 'w': 10, 'ex': True, 'q': q_txt, 'o': [], 'a': [], 'ans': ans_t, 'key': key_t
        })

    # =========================================================================
    # 2023-2024 学年第 1 学期 A 卷（202312）
    # =========================================================================
    mcq_2023 = [
        (0, 1, '下列关于 Java Application 的源程序文件的说法中错误的是（ ）。',
         ['一个源程序文件中只能定义一个使用 `public` 修饰的类、接口或枚举等',
          '如果使用 `package` 语句，它必须是源程序文件的第一条语句',
          '一个源程序文件中可以有 0 个或多个 `import` 语句，它们必须位于 `package` 语句之后、类/接口/枚举定义之前',
          '一个源程序文件编译后只能生成一个目标文件（`.class` 文件）'], 'D',
         '答案：D。一个 `.java` 源文件可以包含多个类（含内部类、匿名类），编译时会为**每一个类**各生成一个 `.class` 文件。',
         '源文件与 .class 字节码文件对应关系'),
        (3, 2, '如下所示的 `Choice02` 类中构造方法的个数是（ ）。\n```java\npublic class Choice02 {\n    private int data;\n    public Choice02() { this.data = 1; }\n    public void Choice02(int data) { this.data = data; }\n    public Choice02(String s) { this.data = Integer.valueOf(s); }\n}\n```',
         ['0', '1', '2', '3'], 'C',
         '答案：C。带 `void` 的 `public void Choice02(int data)` 是普通方法不是构造方法，因此构造方法仅有无参和 `String` 参数共 2 个。',
         '构造方法不能有返回类型'),
        (3, 3, '如下所示的 `Choice03` 类中定义了 `public static double sum(int x, double d) { return x + d; }`。下面选项中添加到 `Choice03` 类中，是对原 `sum` 方法重载（overload）的是（ ）。',
         ['`private double sum(double x, int d) { return x + d; }`',
          '`private static double sum(int y, double e) { return y + e; }`',
          '`public int sum(int x, double d) { return (int)(x + d); }`',
          '`public static int sums(double x, int d) { return (int)(x + d); }`'], 'A',
         '答案：A。A 方法名同为 `sum` 且参数顺序变为 `(double, int)` 合法重载（重载不限制修饰符与返回类型）；B/C 参数列表未变报错；D 方法名不同。',
         '方法重载参数顺序区别'),
        (3, 4, '给出 `Choice04(int x, int y)` 构造方法。如果定义一个无参构造方法，其中调用有参构造方法初始化成员变量 `x` 和 `y`，下列选项中正确的定义是（ ）。',
         ['`public Choice04() { new Choice04(10,100); System.out.println("无参"); }`',
          '`public Choice04() { this(10,100); System.out.println("无参"); }`',
          '`public Choice04() { System.out.println("无参"); this(10,100); }`',
          '`public Choice04() { Choice04(10,100); System.out.println("无参"); }`'], 'B',
         '答案：B。在构造方法内调用同类其他构造方法必须使用 `this(...)` 且必须位于方法体**第一条语句**。',
         'this(...) 构造委托规则'),
        (4, 5, '类 `Choice05` 位于包 `choice`，含 `private m1`、缺省 `m2`、`protected m3`、`public m4` 四个方法。子类 `Child` 位于**不同包** `choice.pkg` 并 `extends Choice05`，则 `Child` 继承的方法个数是（ ）。',
         ['1', '2', '3', '4'], 'B',
         '答案：B。跨包继承时，`private`（`m1`）和包级缺省（`m2`）均不可继承，仅 `protected`（`m3`）和 `public`（`m4`）共 2 个被继承。',
         '跨包继承权限对比（对比 2024 第 4 题同包继承！）'),
        (4, 6, '父类 `class A`（同包）有方法 `protected String getObject(int d) { return null; }`，子类继承 `A` 并加 `@Override` 覆盖该方法，没有语法错误的是（ ）。',
         ['`@Override protected Object getObject(int d)`',
          '`@Override public String getObject(int d)`',
          '`@Override protected String getObject(double d)`',
          '`@Override String getObject(int d)`'], 'B',
         '答案：B。A 返回 `Object` 变宽错；C 参数变为 `double` 不是覆盖，`@Override` 报错；D 缺省权限比 `protected` 更窄报错；B 权限扩大为 `public` 且签名匹配正确。',
         '方法覆盖权限与签名检查'),
        (4, 7, '给定 `class A {}`、`class B extends A`、`class C extends B`，在 `B` 类方法 `B getObject()` 中填写 `return` 语句，有语法错误的是（ ）。',
         ['`return null;`', '`return new C();`', '`return new B();`', '`return new A();`'], 'D',
         '答案：D。方法声明返回 `B`，可返回 `null`、`B` 或其子类 `C` 对象，但不能返回父类 `A` 对象。',
         '返回类型多态兼容规则'),
        (3, 8, '在类 `Choice08` 中定义方法 `void method() {}`，希望程序中任何类的方法中都可以使用 `Choice08.method();` 调用，则修饰符应为（ ）。',
         ['`public final`', '`final`', '`public static`', '`static`'], 'C',
         '答案：C。任何类均可访问需 `public`，直接通过类名调用需 `static`。',
         'public static 静态方法'),
        (5, 9, '接口 `Readable` 定义了 `static final int MAX_TIME = 1000`、`void read()`、`default void start() {}`、`static void close() {}`，抽象类 `Man implements Readable`。类 `Man` 没有继承接口 `Readable` 中的（ ）。',
         ['`MAX_TIME`', '`read`', '`start`', '`close`'], 'D',
         '答案：D。接口中的 `static` 方法仅属于接口本身，不被实现类继承（2023 & 2024 连续两年必考！）。',
         '接口 static 方法不被继承'),
        (5, 10, '给出 `package choice; class Person { class Address {} }`，编译后成员内部类 `Address` 产生的目标文件名是（ ）。',
         ['`Person\\$Address.class`', '`Address.class`', '`Person\\$1.class`', '`Person.Address.class`'], 'A',
         '答案：A。成员内部类编译名为 `外部类\\$内部类.class`（注意对比 2024 局部内部类 `Demo\\$1Task.class`！）。',
         '成员内部类编译后的 .class 命名'),
        (7, 11, '对于泛型变量声明 `ArrayList<(1)> list = new ArrayList<(2)>();`，如果限制在 `(2)` 处只能填写类 `Number` 或其子类，则在 `(1)` 处需要填写（ ）。',
         ['`Number`', '`?`', '`? extends Number`', '`? super Number`'], 'C',
         '答案：C。上界通配符 `? extends Number` 允许接收 `Number` 及其任意子类的 `ArrayList`（如 `Integer`、`Double`）。',
         '泛型上界通配符 ? extends T'),
        (8, 12, '如果希望以二进制方式向磁盘文件 `D:\\number.dat` 写入数据，则应该创建的节点流对象是（ ）。',
         ['`new FileReader("D:\\\\number.dat")`',
          '`new FileInputStream("D:\\\\number.dat")`',
          '`new FileWriter("D:\\\\number.dat")`',
          '`new FileOutputStream("D:\\\\number.dat")`'], 'D',
         '答案：D。二进制写入使用字节输出流 `FileOutputStream`。',
         '二进制字节输出流选型'),
        (6, 13, 'Java 中必须在方法中以 `try` 语句捕获或在方法头中以 `throws` 声明的异常对象类是（ ）。',
         ['`Throwable` 及其子类',
          '`RuntimeException` 及其子类',
          '`Exception` 及其除 `RuntimeException` 以外的子类',
          '`Error` 及其子类'], 'C',
         '答案：C。必检异常（Checked Exception）指 `Exception` 及其除 `RuntimeException` 以外的子类。',
         '必检异常（Checked Exception）定义'),
        (0, 14, '对于 Java 语言线程的描述中正确的是（ ）。',
         ['创建一个线程对象并调用其 `start()` 方法后，线程不会立即进入运行状态',
          '定义一个类实现 `java.lang.Runnable` 接口，则该类的对象是一个线程对象',
          '假设有两个线程 a 和 b，在 a 中执行 `b.join()` 方法是指在 a 结束后立即执行 b',
          '一个线程调用 `sleep()` 方法，线程调度程序根据实际情况决定该线程是否休眠'], 'A',
         '答案：A。调用 `start()` 后线程进入**就绪（Runnable）状态**等待调度器分配 CPU，不会立即进入运行状态。（B 错：`Runnable` 是任务对象需包装进 `Thread`；C 错：`b.join()` 是 a 阻塞等 b 结束）。',
         '线程生命周期与 start() 状态转换'),
        (5, 15, '关于 Java 的匿名内部类及其对象创建的描述中，错误的是（ ）。',
         ['必须通过实现函数式接口的方式',
          '可以通过实现任意接口的方式',
          '可以通过继承抽象类的方式',
          '可以通过继承任何非 `final` 类的方式'], 'A',
         '答案：A。Lambda 表达式才要求函数式接口；匿名内部类可以实现任意接口、继承抽象类或非 `final` 普通类。',
         '匿名内部类 vs Lambda 适用范围')
    ]
    for ch_idx, n, q_txt, opts, ans_l, explain, key_t in mcq_2023:
        questions.append({
            'id': f'oop-23-mcq-{n}', 'ch': ch_idx, 'chCode': chapters[ch_idx]['code'],
            'paper': 'OOP-2023-A', 'paperLabel': '2023-12 期末A卷', 'origType': '单项选择题',
            't': '单选题', 'n': n, 'w': 2, 'q': q_txt, 'o': opts, 'a': [ans_l], 'ans': explain, 'key': key_t
        })

    # 2023-12 程序填空 (3 题共 10 空)
    fill_2023 = [
        (5, 1, 8,
         '【2023-12 程序填空 1】(1) 编译时检查 `Readable` 符合函数式接口；(2) `AbstractData` 为抽象类且 `output` 不可被覆盖；(3) `Data` 构造方法调用父类构造方法。\n```java\n（1）\npublic interface Readable { void read(); }\npublic （2） class AbstractData implements Readable {\n    private int data;\n    public AbstractData(int data) { this.data = data; }\n    public （3） void output() { System.out.println("输出数据"); }\n}\npublic class Data extends AbstractData {\n    public （4） (int data) { super(data); }\n    @Override public void read() { System.out.println("读取数据"); }\n}\n```\n请依次填写（1）~（4）空：',
         ['@FunctionalInterface', 'abstract', 'final', 'Data'],
         {},
         '参考答案：(1) `@FunctionalInterface`  (2) `abstract`  (3) `final`  (4) `Data`。\n注意：与 2024 年填空第 2 题几乎原题复现！',
         '高频复现母题：@FunctionalInterface / abstract / final'),
        (2, 2, 6,
         '【2023-12 程序填空 2】递归方法 `DecToOct` 将正整数转换为 8 进制字符串：\n```java\npublic static String DecToOct(int number) {\n    String result = "";\n    if ( （1） ) {\n        result = String.valueOf(number);\n    } else {\n        int curOctDigit = （2） ;\n        int nextNumber = number / 8;\n        result = （3） + String.valueOf(curOctDigit);\n    }\n    return result;\n}\n```\n请依次填写（1）~（3）空：',
         ['number < 8', 'number % 8', 'DecToOct(nextNumber)'],
         {'number < 8': ['number<8', 'number <= 7', 'number<=7'], 'number % 8': ['number%8']},
         '参考答案：(1) `number < 8`  (2) `number % 8`  (3) `DecToOct(nextNumber)`。',
         '递归进制转换'),
        (4, 3, 6,
         '【2023-12 程序填空 3】`Ball` 类直接调用父类的克隆方法实现对象克隆：\n```java\npublic class Ball implements （1） {\n    private double radius;\n    public Ball(double radius) { this.radius = radius; }\n    @Override\n    public （2） clone() throws CloneNotSupportedException {\n        return （3） ;\n    }\n}\n```\n请依次填写（1）~（3）空：',
         ['Cloneable', 'Object', 'super.clone()'],
         {'Object': ['Ball'], 'super.clone()': ['(Ball)super.clone()', '(Ball) super.clone()']},
         '参考答案：(1) `Cloneable`  (2) `Object`（或协变 `Ball`）  (3) `super.clone()`。',
         'Cloneable 接口与 Object.clone() 重写')
    ]
    for ch_idx, n, w, q_txt, ans_list, aliases, explain, key_t in fill_2023:
        questions.append({
            'id': f'oop-23-fill-{n}', 'ch': ch_idx, 'chCode': chapters[ch_idx]['code'],
            'paper': 'OOP-2023-A', 'paperLabel': '2023-12 期末A卷', 'origType': '程序填空题',
            't': '填空题', 'n': n, 'w': w, 'q': q_txt, 'o': [], 'a': ans_list,
            'aliases': aliases, 'caseSensitive': True, 'ans': explain, 'key': key_t
        })

    # 2023-12 阅读程序 (4 题)
    read_2023 = [
        (4, 1, '【2023-12 阅读程序 1】写出以下程序运行结果：\n```java\npublic interface Action {\n    void perform();\n    static void info() { System.out.println("It is Interface Action."); }\n}\npublic class Button implements Action {\n    protected String text;\n    public Button(String text) { this.text = text; }\n    @Override public void perform() { System.out.printf("[%s] is pressed!\\n", text); }\n    public static void info() { System.out.println("It is Class Button."); }\n}\npublic class MenuButton extends Button {\n    public MenuButton(String text) { super(text); }\n    public static void info() { System.out.println("It is Class MenuButton."); }\n}\npublic class CheckButton extends Button {\n    public CheckButton(String text) { super(text); }\n    @Override public void perform() { System.out.printf("[%s] is selected!\\n", text); }\n}\npublic class Main {\n    public static void main(String[] args) {\n        Object[] buttons = { new Button("OK"), new MenuButton("Open"), new CheckButton("Remember") };\n        for (Object obj : buttons) ((Action) obj).perform();\n        MenuButton.info();\n        CheckButton.info();\n    }\n}\n```',
         '运行结果：\n```\n[OK] is pressed!\n[Open] is pressed!\n[Remember] is selected!\nIt is Class MenuButton.\nIt is Class Button.\n```\n解析：`CheckButton` 未重定义静态 `info()`，故沿类继承链调用父类 `Button.info()`。',
         '多态分派 + 静态方法继承与隐藏'),
        (6, 2, '【2023-12 阅读程序 2】写出以下程序运行结果：\n```java\npublic class Main {\n    public static String check(String password) throws Exception {\n        String result = null;\n        if (password == null) throw new Exception("密码不能为null.");\n        else if (password.trim().length() <= 8) throw new Exception("密码长度不够.");\n        else result = "合法的密码.";\n        System.out.printf("对密码[%s]进行了检测.\\n", password);\n        return result;\n    }\n    public static void main(String[] args) {\n        String[] passwords = {"1234", null, "123456789"};\n        String msg = null;\n        for (String pwd : passwords) {\n            try { msg = check(pwd); }\n            catch (Exception e) { msg = e.getMessage(); }\n            finally { System.out.printf("[%s]检测完成，结果：%s\\n", pwd, msg); }\n        }\n        System.out.println("所有密码检测完成.");\n    }\n}\n```',
         '运行结果：\n```\n[1234]检测完成，结果：密码长度不够.\n[null]检测完成，结果：密码不能为null.\n对密码[123456789]进行了检测.\n[123456789]检测完成，结果：合法的密码.\n所有密码检测完成.\n```\n解析：前两次在 `check` 中途 `throw` 跳出，未执行 `对密码[...]进行了检测.`；第三次正常执行完再进 `finally`。',
         '异常提前中断 + finally 必执行'),
        (4, 3, '【2023-12 阅读程序 3】写出以下程序运行结果：\n```java\npublic class A {\n    public A() { System.out.println("A"); }\n    public A(String s) { System.out.println("A with " + s); }\n}\npublic class B extends A {\n    public B() { this("None"); }\n    public B(String s) { System.out.println("B with " + s); }\n}\npublic class C extends B {\n    public C() { System.out.println("C"); }\n    public C(String s) { super(s); System.out.println("C with " + s); }\n}\npublic class Main {\n    public static void main(String[] args) { new C("Hello"); }\n}\n```',
         '运行结果：\n```\nA\nB with Hello\nC with Hello\n```\n解析：`new C("Hello")` 显式 `super("Hello")` 调 `B(String)`；`B(String)` 首行未显式写 `super(...)`，编译器自动插入 `super()` 调 `A()` 无参构造！',
         '继承链构造顺序与隐式 super()'),
        (3, 4, '【2023-12 阅读程序 4】写出以下程序运行结果：\n```java\npublic class Main {\n    public static Data modify(Data data) {\n        data.setX(data.getX() + 10);\n        data.setY(data.getY() + 10);\n        return data;\n    }\n    public static void main(String[] args) {\n        Data d1 = new Data(10, 10);\n        Data d2 = modify(d1);\n        System.out.println(d1 == d2);\n        System.out.printf("d1.x=%d,d1.y=%d\\n", d1.getX(), d1.getY());\n        System.out.printf("d2.x=%d,d2.y=%d\\n", d2.getX(), d2.getY());\n    }\n}\n```',
         '运行结果：\n```\ntrue\nd1.x=20,d1.y=20\nd2.x=20,d2.y=20\n```\n解析：Java 对象参数按引用值传递，`d1` 和 `d2` 指向堆中同一个 `Data` 对象，故 `d1 == d2` 为 `true` 且双方坐标均为 20。',
         '对象引用传递与同一对象别名效应')
    ]
    for ch_idx, n, q_txt, ans_t, key_t in read_2023:
        questions.append({
            'id': f'oop-23-read-{n}', 'ch': ch_idx, 'chCode': chapters[ch_idx]['code'],
            'paper': 'OOP-2023-A', 'paperLabel': '2023-12 期末A卷', 'origType': '阅读程序题',
            't': '阅读程序题', 'n': n, 'w': 5, 'ex': True, 'q': q_txt, 'o': [], 'a': [], 'ans': ans_t, 'key': key_t
        })

    # 2023-12 程序设计 (3 题)
    prog_2023 = [
        (3, 1, '【2023-12 程序设计 1 · 基础编程（10分）】编写 Java 应用程序，统计二维坐标系中位于给定圆内部的坐标个数：\n(1) 第 1 行输入 3 个实数表示圆心 `(cx, cy)` 和半径 `r`；第 2 行输入整数 `n`；接下来 `n` 行每行 2 个实数表示点坐标；\n(2) 输出格式：`圆内共有XX 个坐标.`（建议封装 `Coord` / `Circle` 或独立方法，避免全部写在 `main` 里）。',
         '参考程序：\n```java\npackage prog.q01;\nimport java.util.Scanner;\n\npublic class Main {\n    public static boolean inCircle(double cx, double cy, double r, double x, double y) {\n        return Math.hypot(x - cx, y - cy) < r;\n    }\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        double cx = sc.nextDouble(), cy = sc.nextDouble(), r = sc.nextDouble();\n        int n = sc.nextInt(), count = 0;\n        for (int i = 0; i < n; i++) {\n            if (inCircle(cx, cy, r, sc.nextDouble(), sc.nextDouble())) count++;\n        }\n        System.out.printf("圆内共有%d 个坐标.", count);\n    }\n}\n```',
         '面向对象/方法封装 + Scanner 实数输入'),
        (4, 2, '【2023-12 程序设计 2 · 类的定义（10分）】定义 `prog.q02` 包中可串行化的 `User` 类：\n(1) 实现 `java.io.Serializable`；\n(2) 私有成员：`String username`、`String password`、`java.util.Date createTime`、`boolean activated`；\n(3) 有参构造接收 `username, password, activated`，`createTime` 取当前时间；若 `username == null` 抛出 `Exception("用户名不能为null")`；\n(4) 封装成员：`createTime` 只读（不提供 `setCreateTime`），`boolean` 的 getter 命名为 `isActivated()`；\n(5) 覆盖 `equals` 与 `hashCode`（按 `username` 判等）；覆盖 `toString` 包含 `username, createTime, activated`。',
         '参考程序：\n```java\npackage prog.q02;\nimport java.io.Serializable;\nimport java.util.Date;\nimport java.util.Objects;\n\npublic class User implements Serializable {\n    private String username;\n    private String password;\n    private Date createTime;\n    private boolean activated;\n\n    public User(String username, String password, boolean activated) throws Exception {\n        if (username == null) throw new Exception("用户名不能为null");\n        this.username = username;\n        this.password = password;\n        this.activated = activated;\n        this.createTime = new Date();\n    }\n    @Override public boolean equals(Object o) {\n        if (this == o) return true;\n        if (o == null || getClass() != o.getClass()) return false;\n        User u = (User) o;\n        return Objects.equals(this.username, u.username);\n    }\n    @Override public int hashCode() { return Objects.hashCode(username); }\n    @Override public String toString() {\n        return "User{username=\'" + username + "\', activated=" + activated + ", createTime=" + createTime + "}";\n    }\n    public String getUsername() { return username; }\n    public void setUsername(String username) { this.username = username; }\n    public String getPassword() { return password; }\n    public void setPassword(String password) { this.password = password; }\n    public boolean isActivated() { return activated; }\n    public void setActivated(boolean activated) { this.activated = activated; }\n    public Date getCreateTime() { return createTime; }\n}\n```\n评分避坑：`boolean` getter 须用 `isActivated()`；给 `createTime` 写 setter 会倒扣 0.5 分！',
         'Serializable + 只读属性 + isXxx getter + equals/hashCode'),
        (5, 3, '【2023-12 程序设计 3 · 泛型与 Lambda（10分）】已知 `Circle`（含 `getArea()`）和 `Utils.sum(T[] array, Calculator<T> calc)`，在 `prog.q03` 包中完成：\n(1) 定义泛型接口 `Calculator<T>`（含抽象方法 `double calculate(T obj)`）；\n(2) 定义 `CircleAreaCalculator` 实现 `Calculator<Circle>` 计算圆面积；\n(3) 在 `Main` 中定义 `sumWithAnonymous(Circle[] array)` 用匿名内部类调用 `Utils.sum`；\n(4) 定义 `sumWithLambda(Circle[] array)` 用 Lambda 表达式调用 `Utils.sum`。',
         '参考程序：\n```java\npackage prog.q03;\npublic interface Calculator<T> {\n    double calculate(T obj);\n}\n\npublic class CircleAreaCalculator implements Calculator<Circle> {\n    @Override public double calculate(Circle c) { return c.getArea(); }\n}\n\n// Main 中的两个静态方法：\npublic static double sumWithAnonymous(Circle[] array) {\n    return Utils.<Circle>sum(array, new Calculator<Circle>() {\n        @Override public double calculate(Circle c) { return c.getArea(); }\n    });\n}\npublic static double sumWithLambda(Circle[] array) {\n    return Utils.<Circle>sum(array, c -> c.getArea());\n}\n```',
         '泛型接口 + 匿名内部类 + Lambda 三合一标准题')
    ]
    for ch_idx, n, q_txt, ans_t, key_t in prog_2023:
        questions.append({
            'id': f'oop-23-prog-{n}', 'ch': ch_idx, 'chCode': chapters[ch_idx]['code'],
            'paper': 'OOP-2023-A', 'paperLabel': '2023-12 期末A卷', 'origType': '程序设计题',
            't': '程序设计题', 'n': n, 'w': 10, 'ex': True, 'q': q_txt, 'o': [], 'a': [], 'ans': ans_t, 'key': key_t
        })

    # =========================================================================
    # 12 道考纲高频单选精选（补齐第 2/4/6/7/8/10 章常考知识点）
    # =========================================================================
    drills = [
        (1, '关于 Java 中 `String`、`StringBuilder` 与 `StringBuffer` 的说法中，正确的是（ ）。',
         ['`String` 对象内容可原地修改',
          '`StringBuilder` 线程安全且性能低于 `StringBuffer`',
          '`StringBuffer` 线程安全，`StringBuilder` 非线程安全但单线程拼接更快',
          '三者均继承自 `Object` 且都重写了 `equals` 按字符内容比较'], 'C',
         '答案：C。`String` 不可变；`StringBuffer` 方法加了 `synchronized` 线程安全，`StringBuilder` 非线程安全更快；注意 `StringBuilder`/`StringBuffer` 并未重写 `Object.equals()`。',
         'String / StringBuilder / StringBuffer 对比'),
        (3, '下列关于 Java 初始化块与构造方法执行顺序的说法，正确的是（ ）。',
         ['构造方法 → 实例初始化块 → 静态初始化块',
          '静态初始化块（类加载时仅一次）→ 实例初始化块 → 构造方法',
          '实例初始化块 → 静态初始化块 → 构造方法',
          '静态初始化块在每次 `new` 对象时都会执行'], 'B',
         '答案：B。类首次加载执行静态初始化块（仅一次）；每次 `new` 对象先执行实例初始化块，再执行对应构造方法。',
         '对象生命周期与初始化顺序'),
        (4, '在 Java 中，关于 `equals()` 与 `hashCode()` 契约的描述正确的是（ ）。',
         ['若 `a.equals(b)` 为 `true`，则 `a.hashCode() == b.hashCode()` 必须成立',
          '若 `a.hashCode() == b.hashCode()`，则 `a.equals(b)` 必须为 `true`',
          '只要重写了 `equals()`，就不需要重写 `hashCode()`',
          '`equals()` 的参数类型应当声明为本类类型而不是 `Object`'], 'A',
         '答案：A。相等对象必有相同哈希码；不同对象允许哈希冲突（B 错）；`equals` 参数必须是 `Object` 才构成覆盖（D 错）。',
         'equals 与 hashCode 契约'),
        (5, '要在 `Arrays.sort(students)` 中为自定义类 `Student` 定义默认自然排序规则，`Student` 类应实现的接口及方法是（ ）。',
         ['`Comparator<Student>` 接口的 `compare(Student a, Student b)`',
          '`Comparable<Student>` 接口的 `compareTo(Student other)`',
          '`Cloneable` 接口的 `clone()`',
          '`Serializable` 接口的 `sort()`'], 'B',
         '答案：B。自然排序由类自身实现 `Comparable<T>` 的 `compareTo(T)`；外部定制排序用 `Comparator<T>` 的 `compare(T, T)`。',
         'Comparable vs Comparator'),
        (6, '下列异常中，属于**免检异常（Unchecked Exception）**、无需强制 `try-catch` 或 `throws` 声明的是（ ）。',
         ['`IOException`', '`FileNotFoundException`', '`NullPointerException`', '`ClassNotFoundException`'], 'C',
         '答案：C。`NullPointerException` 继承自 `RuntimeException`，属于免检异常；其余三项均为必检异常。',
         '常见必检与免检异常辨析'),
        (7, '以下关于 Java 泛型的说法中，**错误**的是（ ）。',
         ['泛型类型参数不能直接用基本类型（如 `int`），须使用包装类 `Integer`',
          '运行时因类型擦除，`ArrayList<String>` 与 `ArrayList<Integer>` 的 `.getClass()` 相同',
          '可以在泛型类中直接执行 `new T()` 创建泛型参数实例',
          '泛型方法可以在普通非泛型类中定义'], 'C',
         '答案：C。由于 Java 泛型在编译期进行类型擦除，运行时不知道 `T` 的具体类型，因此不允许直接 `new T()` 或 `new T[10]`。',
         'Java 泛型类型擦除限制'),
        (8, '下列哪个类不属于 Java I/O 流的四个抽象基类（`InputStream`、`OutputStream`、`Reader`、`Writer`）体系，而是用于表示文件或目录路径元信息？',
         ['`BufferedReader`', '`ObjectInputStream`', '`java.io.File`', '`DataOutputStream`'], 'C',
         '答案：C。`java.io.File` 用于描述文件/目录路径并执行创建、删除、判存在、列目录等操作，本身不负责读写文件内容。',
         'java.io.File 的定位'),
        (8, '在 Java 集合框架中，需要存储“键值对（Key-Value）”映射并支持按 Key 快速查找，最常用的实现类是（ ）。',
         ['`ArrayList`', '`HashSet`', '`HashMap`', '`LinkedList`'], 'C',
         '答案：C。`HashMap<K, V>` 实现 `Map<K, V>` 接口；`ArrayList`/`LinkedList` 实现 `List`；`HashSet` 实现 `Set`。',
         'Java 集合框架核心接口与实现类')
    ]
    for idx, (ch_idx, q_txt, opts, ans_l, explain, key_t) in enumerate(drills, 1):
        questions.append({
            'id': f'oop-drill-{idx}', 'ch': ch_idx, 'chCode': chapters[ch_idx]['code'],
            'paper': 'OOP-DRILL', 'paperLabel': '2025考纲高频精选', 'origType': '单项选择题',
            't': '单选题', 'n': idx, 'w': 2, 'q': q_txt, 'o': opts, 'a': [ans_l], 'ans': explain, 'key': key_t
        })

    # Examples linked to classic big problems
    ex_ids = ['oop-24-prog-2', 'oop-24-prog-3', 'oop-23-prog-2', 'oop-23-prog-3', 'oop-24-fill-1', 'oop-24-read-3', 'oop-23-read-3', 'oop-24-read-2']
    qmap = {q['id']: q for q in questions}
    examples = []
    for i, qid in enumerate(ex_ids, 1):
        q = qmap[qid]
        examples.append({
            'id': f'oop-ex{i}',
            'kind': f'{q["t"]}母题 · {q["chCode"]}',
            'score': f'{q["w"]} 分',
            'source': q['paperLabel'],
            'linkId': qid,
            'title': q['key'],
            'teacherKeys': q['key'],
            'subQ': q['q'][:260],
            'ans': q['ans'][:400]
        })

    # 22 High-yield Flashcards
    cards_raw = [
        ('语法与数组', 'Java 源文件与 `.class` 文件规则', '一个 `.java` 源文件至多一个 `public` 类型且须与文件名完全同名；编译时为源文件中**每个类（含内部类/匿名类）**各生成一个 `.class` 文件。', '成员内部类：`Outer\\$Inner.class`；局部内部类：`Outer\\$1Local.class`。'),
        ('语法与数组', 'Java 数组初始化与可变参数陷阱', '• `new int[10]` 合法（全 0）；`new int[10]{0}` **语法错**！\n• 不规则二维数组：`String[][] a = new String[m][]; a[i] = new String[n];`\n• 可变参数 `add(int... nums)` 支持 `()`、`(1,2)`、`(new int[]{1,2})`，不支持 `({1,2})`。', '2024 A 卷连考数组初始化与 varargs！'),
        ('语法与数组', 'int 整型溢出循环陷阱', '`int temp = -10; while (temp < 0) temp--;` 会停止！因为 32 位补码减到 `Integer.MIN_VALUE` 再减 1 下溢回绕为 `Integer.MAX_VALUE > 0`。', '2024 A 卷单选第 13 题原题！'),
        ('类与封装', '构造方法与 `this(...)` 规则', '• 与类同名、无返回类型（加 `void` 变普通方法）；\n• `this(...)` 调用同类其他构造方法必须写在**第一行**；\n• 无任何构造方法时编译器才自动提供默认无参构造。', '2023 & 2024 连续两年考“加 `void` 不是构造方法”！'),
        ('类与封装', '方法重载（Overload）vs 方法覆盖（Override）', '• 重载（同类）：方法名同、**参数列表（个数/类型/顺序）不同**，与返回类型/权限无关；\n• 覆盖（父子类）：方法名与参数列表相同、返回类型协变（相同或更小）、访问权限更大或相等、抛出必检异常更小。', '静态方法不能被多态覆盖，只能被子类同名静态方法隐藏（Hide）。'),
        ('继承与多态', '4 种访问修饰符继承可见性', '• `private`：仅本类（子类永不继承）；\n• 缺省（default）：同包可继承，**跨包子类不可继承**；\n• `protected`：同包 + 异包子类均可继承；\n• `public`：全局可继承。', '做题必看 `package` 语句是同包还是跨包！'),
        ('继承与多态', '继承链构造器调用顺序', '创建子类对象时，构造器首行若未写 `this(...)` 或 `super(...)`，编译器自动插入无参 `super()`；从 `Object` 顶层父类一路向下执行构造方法。', '2023 阅读程序 3：`new C("Hello")` → `super("Hello")` → `B(String)` 隐式调 `A()` → 输出 `A / B with Hello / C with Hello`。'),
        ('继承与多态', '标准类定义编程题（10分）满分 9 步清单', '① `package` 语句；② `implements Serializable`（若要求串行化）；③ `private` 成员变量；④ 有参构造 + 参数校验 `throw new Exception(...)`；⑤ 无参构造 `this(...)`；⑥ `@Override equals(Object o)`；⑦ `@Override hashCode()`（与 `equals` 用相同字段！）；⑧ `@Override toString()`；⑨ `get/set`（`boolean` 用 `isXxx()`，只读字段不写 `set`）。', '2023 `User` 与 2024 `Label` 均按此 9 步逐项给分！'),
        ('继承与多态', 'Object.clone() 对象克隆标准写法', '① 类实现标记接口 `Cloneable`；\n② 覆盖 `public Object clone() throws CloneNotSupportedException { return super.clone(); }`。\n克隆产生独立对象，`a == b` 为 `false`。', '2023 填空 3 + 2024 阅读程序 1 连续两年必考！'),
        ('抽象与接口', '抽象类（abstract）四大特征', '① 不能用 `new` 直接实例化，但**有构造方法**供子类 `super()` 调用；\n② 可以有 0 个或多个抽象方法；\n③ 父类可以是普通具体类；\n④ 子类可以是抽象类（未全实现）或具体类（全实现）。', '`abstract` 与 `final` 互斥不能同时修饰类或方法。'),
        ('抽象与接口', 'Java 8+ 接口成员规则（连续两年必考）', '• 字段默认 `public static final` 常量；\n• 普通方法默认 `public abstract`；\n• `default` 方法可被实现类继承与重写；\n• **`static` 方法仅属于接口本身，不被实现类继承**，只能用 `接口名.方法()` 调用！', '2023 第 9 题 & 2024 第 8 题反复考查！'),
        ('抽象与接口', '@FunctionalInterface 与 Lambda / 匿名类', '• `@FunctionalInterface` 在编译期检查接口是否恰好只有 1 个抽象方法；\n• Lambda 仅适用于函数式接口；\n• 匿名内部类可实现任意接口、继承抽象类或非 `final` 普通类。', '2023 & 2024 填空题连续原题考 `@FunctionalInterface / abstract / final`！'),
        ('异常与泛型', '必检异常 vs 免检异常与 try-catch-finally', '• 必检异常：`Exception` 及其除 `RuntimeException` 外的子类（如 `IOException`），必须捕获或 `throws`；\n• 免检异常：`Error` 和 `RuntimeException` 及其子类；\n• `finally` 无论是否发生异常都会执行。', '`throw` 抛对象，`throws` 在方法头声明异常类型。'),
        ('异常与泛型', '泛型多边界限定与通配符语法', '• 多边界：`<T extends 父类 & 接口1 & 接口2>`（类必须在最前，统一用 `extends`）；\n• 静态泛型方法：`public static <T extends Comparable<T>> TwoValue<T> getMinMax(T[] arr)`；\n• 上界通配符：`ArrayList<? extends Number>`（可接收 `Number` 及其子类列表）。', '不能 `new T()`，不能用基本类型做泛型实参。'),
        ('I/O与集合', 'Java 字节流、字符流与对象序列化', '• 文本逐字符读写：`FileReader` / `FileWriter`（字符流）；\n• 二进制文件读写：`FileInputStream` / `FileOutputStream`（字节流）；\n• 对象序列化：实现 `java.io.Serializable`，配合 `ObjectInputStream`/`ObjectOutputStream`；\n• 文件路径与目录元数据：`java.io.File`。', '编程题可直接借用 `ArrayList`、`HashSet`、`HashMap`！')
    ]
    cards = [
        {'id': f'fc{i}', 'cat': cat, 'ask': ask, 'back': back, 'tip': tip}
        for i, (cat, ask, back, tip) in enumerate(cards_raw, 1)
    ]

    data = {
        'id': 'oop-java',
        'version': 1,
        'meta': {
            'title': '面向对象程序设计（Java）',
            'subtitle': f'华南农大 2023 & 2024 两年完整期末 A 卷 + 考纲精选共 {len(questions)} 题 · 含程序填空自动判分',
            'heroTitle': '面向对象程序设计 · Java 真题自习室',
            'examNotice': f'<b>数学与信息学院《面向对象程序设计（Java）》真题库（共 {len(questions)} 题）：</b>完整收录华南农大 2024-12 与 2023-12 两套完整期末 A 卷（每套均含 15 单选 + 3 程序填空[10空] + 4 阅读程序 + 3 程序设计，共 50 道原题）及 8 道 2025 考纲高频精选，附官方参考答案与逐项评分标准！',
            'examStrategyHtml': '<b>Java 面向对象期末拿分主线（对照 2023 & 2024 两年真题高度重合规律）：</b><br>1. <b>单项选择（30 分，15×2）</b>：年年必考构造方法（加 `void` 陷阱）、方法重载/覆盖、同包 vs 跨包继承个数、接口 `static` 方法不被继承、内部类 `.class` 命名、泛型边界/通配符、字节流 vs 字符流、`Serializable`。<br>2. <b>程序填空（20 分，10×2）</b>：两年均考 `@FunctionalInterface` + `abstract` + `final` + `super(...)` 组合，另考泛型归并/递归/`Cloneable`。<br>3. <b>阅读程序（20 分，4×5）</b>：固定考 `clone()` 引用比较、`try-catch-finally` 异常流、继承链构造与静态/多态绑定、Lambda 回调。<br>4. <b>程序设计（30 分，3×10）</b>：固定 3 题——① 基础数组/循环封装（勿全写 `main`）；② 标准类定义（`package` + 构造抛异常 + `equals/hashCode/toString` + `isXxx`/只读属性）；③ 泛型类/接口 + 匿名类 + Lambda。',
            'examSummaryLine': f'共收录 {len(questions)} 题（含 2023 & 2024 两套原卷 100% 全题）与 {len(cards)} 张 Java 核心速记卡',
            'types': ['单选题', '填空题', '阅读程序题', '程序设计题'],
            'typeMeta': {
                '单选题': {'exam': '38 题（30 原题 + 8 精选）· 闭卷 30 分主力', 'desc': '覆盖构造方法、重载覆盖、访问控制、接口 static、内部类、泛型边界、异常与 I/O 流'},
                '填空题': {'exam': '6 大题（共 20 空）· 支持逐空输入自动判分', 'desc': '原汁原味还原 2023 & 2024 程序填空原卷（@FunctionalInterface、abstract、final、Cloneable、泛型归并、锯齿数组）'},
                '阅读程序题': {'exam': '8 题 · 闭卷 20 分核心（每题 5 分）', 'desc': '训练逐行追踪 clone、try-catch-finally、构造链 super()、静态绑定 vs 多态与 Lambda 输出'},
                '程序设计题': {'exam': '6 题 · 闭卷 30 分压轴（附官方采分点）', 'desc': '完整对照华农评分标准练习基础编程、标准类定义（Label/User）与泛型+Lambda 综合编程'}
            },
            'examOverview': [
                {'type': '单选题', 'countText': '38 题', 'exam': '试卷 15 题 × 2 分'},
                {'type': '填空题', 'countText': '6 题(20空)', 'exam': '试卷 10 空 × 2 分'},
                {'type': '阅读程序题', 'countText': '8 题', 'exam': '试卷 4 题 × 5 分'},
                {'type': '程序设计题', 'countText': '6 题', 'exam': '试卷 3 题 × 10 分'}
            ],
            'sourceFilters': [
                {'id': 'all', 'label': f'全部题库 ({len(questions)}题)'},
                {'id': 'paper:OOP-2024-A', 'label': '2024-12 期末 A 卷 (25题)'},
                {'id': 'paper:OOP-2023-A', 'label': '2023-12 期末 A 卷 (25题)'},
                {'id': 'paper:OOP-DRILL', 'label': '2025 考纲精选 (8题)'},
                {'id': 'example', 'label': '仅阅读与程序设计'},
                {'id': 'wrong', 'label': '仅待巩固错题'}
            ],
            'examTemplates': [
                {
                    'id': 'oop-2024-a',
                    'badge': '最新真题原卷 · 强烈推荐',
                    'title': '华农《面向对象程序设计》2024-12 期末 A 卷（100 分）',
                    'desc': '100% 还原 2024-2025 学年 A 卷：15 单选(30分) + 3 程序填空(20分) + 4 阅读程序(20分) + 3 程序设计(30分)。',
                    'cardMin': 120,
                    'rules': [{'paper': 'OOP-2024-A', 'keepOrder': True}]
                },
                {
                    'id': 'oop-2023-a',
                    'badge': '往年真题原卷 · 100 分',
                    'title': '华农《面向对象程序设计》2023-12 期末 A 卷（100 分）',
                    'desc': '100% 还原 2023-2024 学年 A 卷：15 单选(30分) + 3 程序填空(20分) + 4 阅读程序(20分) + 3 程序设计(30分)。',
                    'cardMin': 120,
                    'rules': [{'paper': 'OOP-2023-A', 'keepOrder': True}]
                },
                {
                    'id': 'oop-mix-sim',
                    'badge': '随机组卷 · 120 分钟',
                    'title': '2025 秋考纲随机仿真模拟卷（100 分）',
                    'desc': '按 2025 秋期末考试说明题型配比，从两年真题与精选中随机抽卷模拟。',
                    'cardMin': 120,
                    'rules': [
                        {'type': '单选题', 'count': 15, 'weight': 2},
                        {'type': '填空题', 'count': 2, 'weight': 7},
                        {'type': '填空题', 'count': 1, 'weight': 6},
                        {'type': '阅读程序题', 'count': 4, 'weight': 5},
                        {'type': '程序设计题', 'count': 3, 'weight': 10}
                    ]
                }
            ],
            'cardCategories': list(dict.fromkeys(c['cat'] for c in cards)),
            'tabLabels': {
                'types': '分题型题库',
                'examples': '必考编程模板',
                'subjective': '阅读与编程',
                'cards': 'Java语法卡',
                'chapters': '全9章考纲要点'
            }
        },
        'chapters': chapters,
        'questions': questions,
        'examples': examples,
        'cards': cards,
        'wiki': {
            'teacher': '',
            'major': '数学与信息学院 · 大二',
            'studyDuration': '',
            'difficulty': '',
            'examFormat': '闭卷笔试 120 分钟、满分 100 分：1. 单项选择 30 分（15×2）；2. 程序填空 20 分（10空×2）；3. 阅读程序 20 分（4×5）；4. 程序编写 30 分（3×10）。',
            'scopeSummary': '严格对照《2025秋-面向对象程序设计-期末考试说明》第 1–8、10 章考纲（第 9 章集合框架可用于编程题），完整收录 2023-12 与 2024-12 两年华农 A 卷真题及评分标准共 58 题与 15 张速记卡。',
            'tips': [
                {
                    'title': '2023 与 2024 两年卷面结构与高频考点高度一致！',
                    'tag': '真题规律总结',
                    'content': '程序设计第 2 题连续两年考“标准类定义（包 + 构造判 null 抛 Exception + equals/hashCode/toString + get/set 封装）”，第 3 题连续考泛型接口/泛型方法 + Lambda；填空题连续两年考 `@FunctionalInterface` + `abstract` + `final`。把两年真题吃透，85+ 非常稳！',
                    'author': '真题归纳',
                    'date': '2026-12'
                }
            ],
            'contributors': ['数学与信息学院真题整理'],
            'updatedAt': '2026-12-27'
        }
    }

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding='utf-8')
    print(f'[OK] oop-java.json: {len(chapters)} ch, {len(questions)} Qs, {len(cards)} cards')


if __name__ == '__main__':
    build()
