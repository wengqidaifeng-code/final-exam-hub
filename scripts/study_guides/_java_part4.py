# -*- coding: utf-8 -*-
"""
OOP-Java Study Guide — Part 4: Chapters 8 & 10 (ch = 7, 8)
覆盖第 8 章泛型程序设计（泛型类/泛型方法、多边界限定类在前、类型擦除与禁区、通配符与 PECS 原则）
与第 10 章 I/O 流与集合框架（四大抽象基类、装饰者模式、File、序列化 Serializable、List/Set/Map 与 HashMap 底层）。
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
# 第 8 章（ch=7）：泛型程序设计
# ==============================================================================

JAVA_CH7 = [
    section(
        "java-ch7-s1",
        "8.1 泛型类、泛型方法、多边界限定与编译期类型擦除机制",
        "核心重难点",
        intuition(
            "零基础直觉：泛型就像“贴在储物箱外的透明类型标签”——装错东西在编译期就被保安拦下来，绝不等运行期才炸！",
            [
                r"JDK 5 以前没有泛型，<code>ArrayList</code> 只能装万能的 <code>Object</code>。结果你往“苹果箱”里不小心塞进了一只“香蕉”，编译一路绿灯，直到程序上线取出来强转 <code>(Apple) list.get(1)</code> 时才轰然炸出 <code>ClassCastException</code>！",
                r"<strong>泛型（Generics）</strong>就是把“具体数据类型”参数化（写成占位符 <code>&lt;T&gt;</code>、<code>&lt;E&gt;</code>、<code>&lt;K, V&gt;</code>）：你在箱子上贴好标签 <code>ArrayList&lt;Apple&gt;</code>，编译器立刻在<strong>编译期把关类型安全</strong>，而且取出元素时<strong>再也不用手写强转</strong>！",
                r"但 Java 为了兼容 JDK 1.4 以前的十亿行老字节码，采取了一种非常聪明的折中实现——<strong>编译期类型擦除（Type Erasure）</strong>：<code>javac</code> 在编译检查完类型安全后，会把字节码里的 <code>&lt;T&gt;</code> 全部“擦皮擦掉”还原成 <code>Object</code>（或上界父类），JVM 压根不知道什么叫 <code>ArrayList&lt;String&gt;</code> 和 <code>ArrayList&lt;Integer&gt;</code>！这也直接解释了为什么 Java 绝对不允许 <code>new T()</code> 和 <code>new T[10]</code>！",
            ],
        ),
        principle(
            "底层机理：泛型类与泛型方法语法、多边界限定铁律与类型擦除五大禁区",
            [
                r"<strong>泛型类 vs 泛型方法（语法位置千万别写反！）</strong>：<br>• <strong>泛型类</strong>：类型参数写在类名后面，如 <code>public class TwoValue&lt;T&gt; { private T data1, data2; ... }</code>（2024 编程题 3 原题！）；实例化时支持 JDK 7+ 菱形推导 <code>TwoValue&lt;Integer&gt; tv = new TwoValue&lt;&gt;();</code>；<br>• <strong>泛型方法（特别是静态泛型方法！）</strong>：<strong>静态方法不能使用所属类的类型参数 <code>T</code>！</strong>必须把自己的类型参数声明 <code>&lt;T ...&gt;</code> <strong>写在修饰符（<code>public static</code>）之后、返回类型之前</strong>！例如 2024 填空 1 原题："
                + ic("public static <T extends Comparable<T>> T[] mergeSortedArray(T[] a, T[] b)")
                + r"！调用时通常由编译器自动推断，也可显式写 <code>Tools.&lt;Integer&gt;getMinMax(arr)</code>。",
                r"<strong>泛型多边界限定铁律（2024 A 卷单选必考原题！）</strong>：<br>当要求类型参数 <code>T</code> 同时继承某个类且实现多个接口时，语法为：<br><strong>"
                + ic("class Player<T extends Media & Decodable & Playable>")
                + r"</strong><br>死守三条硬规定：① <strong>无论限定的是类还是接口，关键字一律统一用 <code>extends</code>，绝对不能写 <code>implements</code>！</strong>② 多个边界之间用 <strong><code>&amp;</code></strong> 连接；③ <strong>若同时存在类和接口，唯一的“类”必须排在最前面</strong>（因为 Java 单继承，最多只能限定 1 个类，放在首位，接口依次跟在后面！）。",
                r"<strong>编译期类型擦除（Type Erasure）机制</strong>：<br>• 无边界 <code>&lt;T&gt;</code> 在编译后的字节码中被擦除为 <strong><code>Object</code></strong>；<br>• 有边界 <code>&lt;T extends Media &amp; Decodable&gt;</code> 被擦除为<strong>第一个边界类型（最左边的 <code>Media</code>）</strong>，这就是为什么类必须放最前面！<br>• 因此运行时 <code>new ArrayList&lt;String&gt;().getClass() == new ArrayList&lt;Integer&gt;().getClass()</code> 竟然返回 <strong><code>true</code></strong>（两者运行时都是同一个裸类型 <code>ArrayList.class</code>）！",
                r"<strong>类型擦除引出的五大泛型禁区（OOP-DRILL 单选原题！）</strong>：<br>① <strong>不能用基本类型作类型实参</strong>：只能写 <code>ArrayList&lt;Integer&gt;</code>，严禁 <code>ArrayList&lt;int&gt;</code>；<br>② <strong>不能直接实例化类型参数</strong>：严禁 <code>new T()</code>（擦除成 <code>new Object()</code> 会出错！）；<br>③ <strong>不能直接创建泛型数组</strong>：严禁 <code>new T[10]</code> 或 <code>new ArrayList&lt;String&gt;[10]</code>（需像 2024 填空 1 那样借助反射 <code>(T[]) Array.newInstance(cls, len)</code>！）；<br>④ <strong>不能在 <code>static</code> 字段或静态方法中引用类的泛型参数 <code>T</code></strong>（静态成员被所有泛型实例共享，不能既当 String 又当 Integer！）；<br>⑤ <strong>运行时不能用 <code>instanceof</code> 检查带泛型的具体类型</strong>（如 <code>if (obj instanceof ArrayList&lt;String&gt;)</code> 编译报错，只能写 <code>obj instanceof ArrayList&lt;?&gt;</code>）。",
            ],
        ),
        diagram(
            "Java 泛型编译期类型擦除全过程（javac 编译前后字节码对比图）",
            r"""
[源码 .java (写给人类与编译器看)]              [编译后字节码 .class (JVM 真正运行的)]
  class Box<T> {                                 class Box {
      private T val;          ── 类型擦除 ──>        private Object val;
      public T get() {                               public Object get() {
          return val;                                    return val;
      }                                              }
  }                                              }

  class Player<T extends Media & Decodable>      class Player {
      T item;                 ── 擦除为首界 ──>      Media item;  // 类必须放最前面!
                                                 }

  Box<String> b = new Box<>();                   Box b = new Box();
  String s = b.get();         ── 自动插强转 ──>  String s = (String) b.get(); // 编译器暗补!
""",
            r"真相大白：Java 泛型是<strong>编译期安全检查 + 自动类型擦除 + 取出处自动插强转</strong>的完美组合，在运行期几乎零额外性能开销！",
        ),
        table(
            ["泛型写法样例", "是否编译通过？", "原因分析与真题对应"],
            [
                [ic("class Player<T extends Media & Decodable>"), "<strong>✅ 合法</strong>", "类排最前、接口在后、全用 <code>extends</code> 和 <code>&amp;</code>（2024 A 卷原题！）"],
                [ic("class Player<T extends Decodable & Media>"), "<strong>❌ 编译报错</strong>", "接口排在了类的前面！"],
                [ic("class Player<T extends Media implements Decodable>"), "<strong>❌ 编译报错</strong>", "泛型边界绝不允许写 <code>implements</code>"],
                [ic("ArrayList<int> list = new ArrayList<>();"), "<strong>❌ 编译报错</strong>", "不支持基本类型，必须用包装类 <code>Integer</code>"],
                [ic("T obj = new T(); / T[] arr = new T[10];"), "<strong>❌ 编译报错</strong>", "类型擦除后运行时不知道 <code>T</code> 的真实类（OOP-DRILL 原题！）"],
            ],
        ),
        formula(
            "类型擦除映射函数 $\\text{Erase}(\\cdot)$",
            [
                r"$$\text{Erase}(\langle \texttt{T} \rangle) = \texttt{Object}, \qquad \text{Erase}(\langle \texttt{T extends } C \mathbin{\&} I_1 \mathbin{\&} \dots \rangle) = C$$",
            ],
        ),
        derivation(
            "一步步拆解：为什么 2024 A 卷填空 1 归并数组不用 new T[] 而用 Array.newInstance？",
            [
                r"在 2024-12 期末 A 卷程序填空 1 中，要求写泛型静态方法 <code>mergeSortedArray(T[] array1, T[] array2)</code> 返回合并后的 <code>T[]</code> 数组。",
                r"如果方法里直接写 <code>T[] result = new T[array1.length + array2.length];</code>，会直接因为<strong>泛型类型擦除</strong>导致编译报错！",
                r"因此题目巧妙利用了数组运行时自带元素类型元数据（<code>array1.getClass().getComponentType()</code>），通过反射 <code>(T[]) Array.newInstance(..., len)</code> 在运行期精准造出真正的 <code>T[]</code> 数组——这正是工程级泛型数组创建的标准教科书写法！",
            ],
        ),
        example(
            "真题演算：泛型归并填空（2024 填空 1）+ 泛型类求最值（2024 编程 3 满分范本）",
            r"（1）【2024 填空 1】补全泛型静态方法 <code>mergeSortedArray</code> 合并两个升序数组（元素须实现 <code>Comparable</code>）；<br>"
            + r"（2）【2024 编程 3 核心】定义泛型类 <code>TwoValue&lt;T&gt;</code> 及泛型静态方法 <code>getMinMax</code> 返回数组最小值与最大值："
            + code_block(
                r"""// (1) 2024 A 卷程序填空 1（4 空全解）
public class ArrayUtils {
    public static <T extends Comparable<T>> T[] mergeSortedArray(T[] array1, T[] array2) { // 空(1)
        @SuppressWarnings("unchecked")
        T[] result = (T[]) java.lang.reflect.Array.newInstance(
            array1.getClass().getComponentType(), array1.length + array2.length);
        int i = 0, j = 0, k = 0;
        while (i < array1.length && j < array2.length) {
            if (array1[i].compareTo(array2[j]) < 0) {     // 空(2): 用 compareTo 比较!
                result[k++] = array1[i++];
            } else {
                result[k++] = array2[j++];
            }
        }
        while (i < array1.length) {                       // 空(3): 拷贝 array1 剩余元素
            result[k++] = array1[i++];
        }
        while (j < array2.length) {
            result[k++] = array2[j++];                    // 空(4): 拷贝 array2 剩余元素
        }
        return result;
    }
}

// (2) 2024 A 卷程序设计 3：TwoValue<T> + 泛型方法求最值
package prog.p03;
public class TwoValue<T> {
    private T data1;
    private T data2;
    public TwoValue(T data1, T data2) { this.data1 = data1; this.data2 = data2; }
    public T getData1() { return data1; }
    public void setData1(T data1) { this.data1 = data1; }
    public T getData2() { return data2; }
    public void setData2(T data2) { this.data2 = data2; }
}
class Tools {
    public static <T extends Comparable<T>> TwoValue<T> getMinMax(T[] arr) {
        T min = arr[0], max = arr[0];
        for (int i = 1; i < arr.length; i++) {
            if (arr[i].compareTo(min) < 0) min = arr[i];
            if (arr[i].compareTo(max) > 0) max = arr[i];
        }
        return new TwoValue<>(min, max);
    }
}""",
                "2024 A 卷泛型填空 + 10 分泛型编程压轴满分范本",
            ),
            r"抓牢泛型比较核心：<strong>泛型对象之间绝对不能写 <code>array1[i] &lt; array2[j]</code>！</strong>必须先给类型参数加边界 <strong><code>&lt;T extends Comparable&lt;T&gt;&gt;</code></strong>，再用 <strong><code>a.compareTo(b) &lt; 0</code></strong> 比较大小！",
            [
                r"<strong>复盘填空（1）~（4）</strong>：空(1) 限定上界 <code>extends Comparable&lt;T&gt;</code>；空(2) 比较大小 <code>array1[i].compareTo(array2[j])</code>；空(3) 补全左数组收尾条件 <code>i &lt; array1.length</code>；空(4) 补全右数组拷贝语句 <code>result[k++] = array2[j++]</code>。",
                r"<strong>复盘编程题 3</strong>：<code>TwoValue&lt;T&gt;</code> 封装两字段及构造/get/set；<code>Tools.getMinMax</code> 声明为静态泛型方法 <code>&lt;T extends Comparable&lt;T&gt;&gt; TwoValue&lt;T&gt;</code>，一趟扫描更新 <code>min</code> 和 <code>max</code> 并打包返回！",
            ],
            r"考场防漏：写泛型方法签名时，<code>&lt;T extends Comparable&lt;T&gt;&gt;</code> 一定要放在 <code>static</code> 后面、返回类型 <code>TwoValue&lt;T&gt;</code> 前面，顺序颠倒直接编译报错！",
            tag="2024 A 卷真题",
        ),
        warn(
            "泛型定义 3 大常见失分点",
            [
                r"<strong>失分 1：多边界把接口写在类前面，或者手滑写了 <code>implements</code></strong>！记住永远是 <code>&lt;T extends 唯一父类 &amp; 接口1 &amp; 接口2&gt;</code>。",
                r"<strong>失分 2：静态方法忘记重新声明 <code>&lt;T&gt;</code></strong>。类头写了 <code>class Box&lt;T&gt;</code>，但类里的 <code>public static void print(T x)</code> 直接报错——静态方法必须自己声明 <code>public static &lt;T&gt; void print(T x)</code>！",
                r"<strong>失分 3：忘记擦除引发的重载冲突</strong>。同一个类里同时写 <code>void f(List&lt;String&gt; a)</code> 和 <code>void f(List&lt;Integer&gt; b)</code> 会直接<strong>编译报错</strong>，因为擦除后两个方法签名都是 <code>f(List)</code>！",
            ],
        ),
        tip(
            "泛型基础与擦除口诀",
            r"<strong>泛型本是编译糖，擦除之后变首界（无界变 Object）；多界全用 extends 与 &amp;，父类老大排最前；不可基型不 new T，不建数组不静引！</strong>",
        ),
    ),
    section(
        "java-ch7-s2",
        "8.2 泛型通配符（? / ? extends / ? super）与 PECS 原则",
        "必考区分",
        intuition(
            "零基础直觉：Integer 明明是 Number 的儿子，为什么 ArrayList&lt;Integer&gt; 却绝不是 ArrayList&lt;Number&gt; 的儿子？",
            [
                r"这是泛型里最反直觉却最精彩的设计——<strong>泛型是不变的（Invariant）</strong>！用“水果盘子”一秒想通：<br>假设允许把一盘苹果 <code>ArrayList&lt;Apple&gt;</code> 赋值给 <code>ArrayList&lt;Fruit&gt;</code>（就像普通数组允许的那样）。那别人拿着这个 <code>Fruit</code> 盘子的引用，顺手就能往里面放一根香蕉 <code>list.add(new Banana())</code>——于是你的纯苹果盘子里就混进了香蕉，类型安全彻底崩盘！",
                r"为了让方法既能兼容 <code>ArrayList&lt;Integer&gt;</code>、<code>ArrayList&lt;Double&gt;</code> 等不同子类集合，又不破坏类型安全，Java 引入了<strong>通配符（Wildcard）<code>?</code></strong>：<br>• <strong>上界通配符 <code>? extends Number</code></strong>（“某一种数字箱，具体是 Integer 还是 Double 未知”）：只敢往外<strong>读（Producer）</strong>成 <code>Number</code>，绝不敢往里乱塞（防往 Integer 箱里塞 Double！）；<br>• <strong>下界通配符 <code>? super Integer</code></strong>（“能装得下 Integer 的大箱子，如 Integer/Number/Object”）：可以放心往里<strong>写（Consumer）</strong> <code>Integer</code> 及其子类，但往外读时只能当最兜底的 <code>Object</code>！",
            ],
        ),
        principle(
            "底层机理：泛型不变性、三种通配符读写权限与 PECS 黄金法则",
            [
                r"<strong>数组的协变隐患 vs 泛型的不变安全</strong>：<br>• Java 数组是<strong>协变的</strong>：<code>Number[] arr = new Integer[5];</code> 编译通过，但如果执行 <code>arr[0] = 3.14;</code> 会在运行期炸出 <code>ArrayStoreException</code>；<br>• Java 泛型是<strong>不变的</strong>：<code>ArrayList&lt;Number&gt; list = new ArrayList&lt;Integer&gt;();</code> <strong>直接在编译期就拒绝报错！</strong>彻底杜绝隐患！",
                r"<strong>三大通配符精准定义与读写权限（2023 A 卷单选原题！）</strong>：<br>① <strong>无界通配符 <code>List&lt;?&gt;</code></strong>：可以接收<strong>任意类型</strong>的 <code>List</code>；<strong>只读（读出均为 <code>Object</code>）</strong>，不能 <code>add</code> 任何非 <code>null</code> 元素；<br>② <strong>上界通配符 <code>List&lt;? extends T&gt;</code></strong>（2023 A 卷原题：<code>ArrayList&lt;? extends Number&gt; list = new ArrayList&lt;Integer&gt;();</code>）：接收 <code>T</code> 及其任意<strong>子类</strong>的集合；<strong>可读不可写</strong>——读出的元素必定是 <code>T</code>（安全），但<strong>禁止 <code>add</code> 除 <code>null</code> 以外的任何元素</strong>（哪怕是 <code>add(new Integer(1))</code> 也不行，因为箱子实际可能是 <code>ArrayList&lt;Double&gt;</code>！）；<br>③ <strong>下界通配符 <code>List&lt;? super T&gt;</code></strong>：接收 <code>T</code> 及其任意<strong>父类</strong>的集合（如 <code>List&lt;Integer&gt; / List&lt;Number&gt; / List&lt;Object&gt;</code>）；<strong>可写难读</strong>——可以安全 <code>add</code> 任何 <code>T</code> 及其子类对象，但 <code>get</code> 读出来只能用 <strong><code>Object</code></strong> 接收（不知道具体是哪一层父类！）。",
                r"<strong>Effective Java 镇山之宝——PECS 原则（Producer Extends, Consumer Super）</strong>：<br>• 如果一个泛型集合主要用来<strong>向外提供数据（你只从它里面 <code>get</code> 读取，它是生产者 Producer）</strong> → 用 <strong><code>? extends T</code></strong>！<br>• 如果一个泛型集合主要用来<strong>接收写入数据（你往它里面 <code>add</code> 塞元素，它是消费者 Consumer）</strong> → 用 <strong><code>? super T</code></strong>！<br>• 如果既要读又要写 → <strong>不要用通配符</strong>，直接用精确类型 <code>List&lt;T&gt;</code>！",
            ],
        ),
        diagram(
            "通配符继承树范围与 PECS 读写流向图（以 Object <- Number <- Integer 为例）",
            r"""
               Object  <--- 合法匹配 ? super Integer (下界: 含自己及全部祖先)
                 ^
               Number  <--- 同时匹配 ? extends Number 与 ? super Integer
               /    \
         Integer    Double  <--- 合法匹配 ? extends Number (上界: 含自己及全部后代)

[JDK 标准库 Collections.copy() 教科书级 PECS 应用]
  public static <T> void copy(List<? super T> dest, List<? extends T> src)
                                    ^                     ^
                              消费者 (只写 dest.set)   生产者 (只读 src.get)
    数据流向:  src (? extends T)  === 读出 T ===>  dest (? super T)
""",
            r"细品 <code>Collections.copy</code> 签名：源列表 <code>src</code> 生产数据给别人读（<code>extends</code>），目标列表 <code>dest</code> 消费数据往里写（<code>super</code>）——比如把 <code>List&lt;Integer&gt;</code> 拷贝进 <code>List&lt;Number&gt;</code> 或 <code>List&lt;Object&gt;</code> 丝滑兼容！",
        ),
        table(
            ["通配符形态", "可接收的集合实参", "能否 <code>get()</code> 读取？", "能否 <code>add(x)</code> 写入？", "记忆角色"],
            [
                [ic("List<?>"), "任意 <code>List&lt;X&gt;</code>", "✅ 读出为 <code>Object</code>", "❌ 仅允许 <code>add(null)</code>", "通用只读视图"],
                [ic("List<? extends Number>"), "<code>Number</code> 及<strong>子类</strong>（<code>Integer/Double</code>）", "✅ <strong>安全读出为 <code>Number</code></strong>", "❌ <strong>禁写非 <code>null</code></strong>", "<strong>Producer (只读)</strong>"],
                [ic("List<? super Integer>"), "<code>Integer</code> 及<strong>父类</strong>（<code>Number/Object</code>）", "⚠️ 只能读出为 <code>Object</code>", "✅ <strong>安全写入 <code>Integer</code> 及子类</strong>", "<strong>Consumer (只写)</strong>"],
            ],
        ),
        formula(
            "泛型不变性 vs 上下界通配符子类型关系",
            [
                r"设 $\texttt{Integer} \preceq \texttt{Number} \preceq \texttt{Object}$：",
                r"$$\texttt{List}\langle\texttt{Integer}\rangle \not\preceq \texttt{List}\langle\texttt{Number}\rangle, \quad \texttt{List}\langle\texttt{Integer}\rangle \preceq \texttt{List}\langle\texttt{? extends Number}\rangle, \quad \texttt{List}\langle\texttt{Number}\rangle \preceq \texttt{List}\langle\texttt{? super Integer}\rangle$$",
            ],
        ),
        derivation(
            "一步步反证：为什么 List&lt;? extends Number&gt; 连 add(Integer.valueOf(1)) 都要编译报错？",
            [
                r"假设代码写着 <code>List&lt;? extends Number&gt; list = new ArrayList&lt;Double&gt;();</code>（完全合法，因为 <code>Double</code> 是 <code>Number</code> 的子类！）。",
                r"下一行你试图写 <code>list.add(Integer.valueOf(1));</code>。注意：站在编译器的视角，它只知道 <code>list</code> 的声明类型是 <code>List&lt;? extends Number&gt;</code>，<strong>根本不知道右边实际装的是 <code>ArrayList&lt;Double&gt;</code> 还是 <code>ArrayList&lt;Integer&gt;</code></strong>！",
                r"如果编译器放行 <code>add(1)</code>，就会把一个 <code>Integer</code> 塞进 <code>ArrayList&lt;Double&gt;</code> 里，彻底破坏类型安全！所以编译器干脆一刀切：<strong>对 <code>? extends T</code> 禁止写入任何非 <code>null</code> 对象</strong>（因为 <code>null</code> 属于任何引用类型，唯独 <code>add(null)</code> 永远安全）！",
            ],
        ),
        example(
            "真题演练：上界通配符赋值（2023 A 卷单选原题）+ PECS 求和与批量写入实战",
            r"（1）【2023 A 卷单选】对于声明 <code>ArrayList&lt;(1)&gt; list = new ArrayList&lt;(2)&gt;();</code>，若限制 <code>(2)</code> 处只能填写 <code>Number</code> 或其子类，则 <code>(1)</code> 处必须填写什么？<br>"
            + r"（2）写出两个工具方法：<code>sumOfList</code> 计算任意 <code>Number</code> 子类列表之和；<code>addIntegers</code> 向任意能装整数的集合追加 <code>1, 2, 3</code>："
            + code_block(
                r"""import java.util.*;

public class PecsDemo {
    // 生产者只读 -> 用 ? extends Number，通吃 List<Integer>、List<Double>!
    public static double sumOfList(List<? extends Number> list) {
        double sum = 0.0;
        for (Number n : list) {        // 安全读出为 Number！
            sum += n.doubleValue();
        }
        // list.add(10);               // ❌ 编译报错！上界通配符禁写非 null
        return sum;
    }

    // 消费者只写 -> 用 ? super Integer，通吃 List<Integer>、List<Number>、List<Object>!
    public static void addIntegers(List<? super Integer> list) {
        list.add(1);                   // ✅ 安全写入 Integer！
        list.add(2);
        list.add(3);
    }

    public static void main(String[] args) {
        ArrayList<? extends Number> list = new ArrayList<Integer>(); // 2023 原题正解！
        List<Double> ds = Arrays.asList(1.5, 2.5);
        System.out.println(sumOfList(ds));  // 输出 4.0

        List<Number> nums = new ArrayList<>();
        addIntegers(nums);
        System.out.println(nums);           // 输出 [1, 2, 3]
    }
}""",
                "2023 A 卷通配符原题 + PECS 读写完整代码",
            ),
            r"看到“限制为某类及其子类”立刻反射 <strong><code>? extends 父类</code></strong>；看到“限制为某类及其父类”立刻反射 <strong><code>? super 子类</code></strong>！",
            [
                r"<strong>解（1）2023 A 卷原题</strong>：要求右侧 <code>(2)</code> 只能填 <code>Number</code> 或其子类（如 <code>Integer</code>、<code>Double</code>、<code>Number</code>），故左侧 <code>(1)</code> 必须填写上界通配符 <strong><code>? extends Number</code></strong>！（干扰项 <code>? super Number</code> 只能接 <code>Number/Object</code>；<code>Number</code> 只能接 <code>Number</code> 不能接 <code>Integer</code>！）。",
                r"<strong>解（2）核验 PECS</strong>：<code>sumOfList</code> 只从 <code>list</code> 读数（生产者）故用 <code>? extends Number</code>；<code>addIntegers</code> 只往 <code>list</code> 写 <code>Integer</code>（消费者）故用 <code>? super Integer</code>。",
            ],
            r"辨析区分：<strong>类型参数定义 <code>&lt;T extends Number&gt;</code></strong> 用在类/方法声明处（必须给个名字 <code>T</code> 以便多处复用，且支持 <code>&amp;</code> 多界，不支持 <code>super</code>）；<strong>通配符 <code>&lt;? extends Number&gt;</code></strong> 用在变量/形参使用处（只能单界，同时支持 <code>extends</code> 和 <code>super</code>）！",
            tag="2023 A 卷真题",
        ),
        warn(
            "泛型通配符 3 大考场易错点",
            [
                r"<strong>易错 1：在 <code>new ArrayList&lt;? extends Number&gt;()</code> 右侧实例化时写通配符！</strong>绝对非法！通配符只能写在<strong>左侧变量/形参声明处</strong>，右侧 <code>new</code> 时必须给出确定类型（如 <code>new ArrayList&lt;Integer&gt;()</code>）！",
                r"<strong>易错 2：把 <code>? super T</code> 误以为能从集合直接读出 <code>T</code></strong>。错！<code>List&lt;? super Integer&gt;</code> 可能装着 <code>List&lt;Object&gt;</code>，读出来的元素静态类型只能是 <strong><code>Object</code></strong>！",
                r"<strong>易错 3：混淆 <code>List&lt;?&gt;</code> 与 <code>List&lt;Object&gt;</code></strong>。<code>List&lt;String&gt;</code> 可以传给 <code>List&lt;?&gt;</code>，但<strong>绝不能</strong>传给 <code>List&lt;Object&gt;</code>！",
            ],
        ),
        tip(
            "通配符与 PECS 速记口诀",
            r"<strong>泛型天生不协变，通配符来解僵局；extends 限上界（子类），PECS 记心间：Producer 生产只读 extends，Consumer 消费只写 super；右侧 new 禁写问号，读写全要别用问！</strong>",
        ),
    ),
]


# ==============================================================================
# 第 10 章（ch=8）：输入输出（I/O 流）与集合框架
# ==============================================================================

JAVA_CH8 = [
    section(
        "java-ch8-s1",
        "10.1 Java I/O 流四大抽象基类、装饰者模式、File 与对象序列化",
        "必考体系",
        intuition(
            "零基础直觉：把 I/O 流想象成一根“自来水管”，字节流运万能原材料，字符流专运中文文本，而缓冲流就是给水管套上的“加压加速外套”！",
            [
                r"程序在内存里算完数据一断电就没了，想存进硬盘文件或发到网络上，就得接一根管道——<strong>I/O 流（Input/Output Stream）</strong>！记住方向永远以<strong>“我的 Java 内存程序”为中心</strong>：数据从硬盘<strong>流进内存</strong>叫<strong>输入流（Input / Reader）</strong>；数据从内存<strong>流出到硬盘</strong>叫<strong>输出流（Output / Writer）</strong>！",
                r"为什么 Java 要同时设计“字节流”和“字符流”两套管子？<br>• 图片、视频、音频、<code>.dat</code> 二进制文件里全是冷冰冰的原始字节，必须用<strong>字节流（1 字节 = 8 bit 原样搬运，一比特不乱改）</strong>；<br>• 而 <code>.txt</code> 纯文本文件里藏着 UTF-8 汉字（1 个汉字占 3 字节），如果用字节流一个个字节切开读，汉字直接劈成乱码！所以 Java 专门造了懂编码表的<strong>字符流（按 <code>char</code> 字符读写文本）</strong>！",
                r"而 Java I/O 最著名的设计模式叫<strong>装饰者模式（Decorator Pattern）</strong>：如果直接从硬盘每次只读 1 个字节，磁盘慢如蜗牛；于是你拿一个<strong>处理流（外套，如 <code>BufferedReader</code>）</strong>把底层的<strong>节点流（裸管，如 <code>FileReader</code>）</strong>套起来——瞬间自带 8KB 内存缓冲区和好用的 <code>readLine()</code> 按行读取功能，想叠几层功能就套几层外套！",
            ],
        ),
        principle(
            "底层机理：四大抽象基类矩阵、File 类辨析、序列化 Serializable 与三大接口对比",
            [
                r"<strong>Java I/O 流的四大抽象基类（2023 & 2024 连续两年必考选型！）</strong>：记住“二乘二”铁律——看<strong>数据单位（字节 vs 字符）</strong> × <strong>流向（输入 vs 输出）</strong>：<br>• <strong>字节输入流</strong>：<code>InputStream</code>（常见节点流：<code>FileInputStream</code>，用于读图片/音频/<code>.dat</code> 二进制文件）；<br>• <strong>字节输出流</strong>：<code>OutputStream</code>（常见节点流：<strong><code>FileOutputStream</code></strong>，2023 A 卷原题：以二进制方式写 <code>D:\number.dat</code> 必选它！）；<br>• <strong>字符输入流</strong>：<code>Reader</code>（常见节点流：<strong><code>FileReader</code></strong>，2024 A 卷原题：逐个字符读取文本文件 <code>readme.txt</code> 必选它！）；<br>• <strong>字符输出流</strong>：<code>Writer</code>（常见节点流：<code>FileWriter</code>，用于写文本文件）。",
                r"<strong>节点流 vs 处理流（装饰者链）</strong>：<br>• <strong>节点流（低级流）</strong>：直接插在数据源/文件上的裸管（如 <code>FileInputStream / FileReader</code>）；<br>• <strong>处理流（包装流/装饰流）</strong>：不直接连文件，专门套在已有流外面增强功能——① <strong>缓冲流</strong>（<code>BufferedInputStream / BufferedReader</code>）提速并提供 <code>readLine()</code>；② <strong>转换流</strong>（<code>InputStreamReader / OutputStreamWriter</code>）充当字节流与字符流之间的桥梁并指定字符集（如 <code>UTF-8</code>）；③ <strong>对象流</strong>（<code>ObjectOutputStream / ObjectInputStream</code>）负责对象序列化与反序列化！<br>• <strong>关闭流原则</strong>：套了多层外套时，只需关闭<strong>最外层处理流</strong>，它会自动顺带 <code>flush()</code> 刷新缓冲区并关闭内层节点流（推荐用 <code>try-with-resources</code> 自动关闭！）。",
                r"<strong><code>java.io.File</code> 类的独立身份（OOP-DRILL 原题！）</strong>：<code>File</code> <strong>不属于四大 I/O 流抽象基类体系</strong>！它只代表硬盘上文件或目录的<strong>路径与元信息</strong>（用于新建文件 <code>createNewFile()</code>、建目录 <code>mkdirs()</code>、判存在 <code>exists()</code>、删文件 <code>delete()</code>、查大小 <code>length()</code>、列子文件 <code>listFiles()</code>），<strong>它本身绝不负责读写文件里面的内容！</strong>",
                r"<strong>对象序列化与三大核心标记/能力接口终极辨析（2024 A 卷单选 + 2023 编程 2 必考！）</strong>：<br>• <strong>序列化（Serialization）</strong>：把堆里的 Java 对象拍扁成二进制字节流存进硬盘或发往网络（<code>ObjectOutputStream.writeObject</code>），反序列化再把字节流复活成堆对象（<code>ObjectInputStream.readObject</code>）。想让一个类支持序列化，<strong>必须实现空标记接口 <code>java.io.Serializable</code></strong>（否则抛 <code>NotSerializableException</code>！）；不想被序列化的敏感字段（如密码）用 <strong><code>transient</code></strong> 关键字修饰（注意 <code>static</code> 字段天然不参与序列化！）；<br>• <strong>三大高频接口一眼分清</strong>：<code>Serializable</code>（对象序列化） vs <code>Cloneable</code>（对象克隆 <code>super.clone()</code>） vs <code>Iterable&lt;T&gt;</code>（支持增强 <code>for-each</code> 遍历）！",
            ],
        ),
        diagram(
            "Java I/O 四大抽象基类家族与装饰者模式嵌套链路图",
            r"""
                    +--------------------------+--------------------------+
                    |       输入 (读入内存)      |       输出 (写出外部)     |
    +---------------+--------------------------+--------------------------+
    | 字节流 (8bit)  |  InputStream (抽象基类)    |  OutputStream (抽象基类)  |
    | 二进制/音视频  |   |- FileInputStream     |   |- FileOutputStream    |
    |               |   |- BufferedInputStream |   |- BufferedOutputStream|
    |               |   `- ObjectInputStream   |   `- ObjectOutputStream  |
    +---------------+--------------------------+--------------------------+
    | 字符流 (16bit) |  Reader (抽象基类)         |  Writer (抽象基类)        |
    | 纯文本/汉字    |   |- FileReader          |   |- FileWriter          |
    |               |   |- InputStreamReader   |   |- OutputStreamWriter  |
    |               |   `- BufferedReader      |   `- BufferedWriter      |
    +---------------+--------------------------+--------------------------+

[装饰者模式套娃链路示例: 字节流 -> 转换流(指定UTF-8) -> 缓冲流(readLine)]
  硬盘文件 --> [FileInputStream] --> [InputStreamReader(UTF-8)] --> [BufferedReader] --> 内存 String
                  (节点流裸管)             (字节转字符桥)               (8KB缓冲加速外套)
""",
            r"做选择题盯紧名字后缀规律：以 <code>InputStream/OutputStream</code> 结尾全是<strong>字节流</strong>；以 <code>Reader/Writer</code> 结尾全是<strong>字符流</strong>！",
        ),
        table(
            ["考场需求描述（真题原话）", "最佳选用类", "所属基类与原理"],
            [
                ["逐个字符读取文本文件 <code>readme.txt</code>（2024 原题）", ic("FileReader"), "<code>Reader</code> 子类（字符输入流）"],
                ["以二进制方式向磁盘文件 <code>D:\\number.dat</code> 写数据（2023 原题）", ic("FileOutputStream"), "<code>OutputStream</code> 子类（字节输出流）"],
                ["高速按行读取大文本文件并指定 UTF-8 编码", ic("BufferedReader") + " 套 " + ic("InputStreamReader"), "装饰者模式缓冲 + 字符集转换"],
                ["让自定义类对象可序列化存盘（2024 原题 &amp; 2023 <code>User</code>）", "实现 " + ic("java.io.Serializable") + " + " + ic("ObjectOutputStream"), "标记接口 + 对象输出流"],
                ["判断文件是否存在、删除文件、列出目录下所有文件（OOP-DRILL）", ic("java.io.File"), "仅操作路径元信息，<strong>不属于 I/O 流</strong>"],
            ],
        ),
        formula(
            "字节/字符流读取循环的标准终止判据",
            [
                r"<code>read()</code> 读到文件末尾（EOF）时返回 <strong><code>-1</code></strong>；<code>BufferedReader.readLine()</code> 读到文件末尾时返回 <strong><code>null</code></strong>！",
            ],
        ),
        derivation(
            "一步步辨析：为什么读文本不能无脑用 FileInputStream，而复制图片又绝对不能用 FileReader？",
            [
                r"<strong>场景 1（用字节流逐字节读含中文的 UTF-8 文本）</strong>：汉字“农”占 3 个字节（<code>0xE5 0x86 0x9C</code>），逐字节强转 <code>(char)</code> 打印会把 1 个汉字劈成 3 个乱码符号；改用 <code>FileReader</code> 就能完整读出 1 个字符 <code>'农'</code>！",
                r"<strong>场景 2（用字符流复制 <code>photo.jpg</code> 图片）</strong>：<code>FileReader</code> 会自作聪明地把图片的二进制字节按字符编码表强行解码，遇到不合法的字节组合就悄悄替换成占位符 <code>'?'</code>（<code>0xEF 0xBF 0xBD</code>），写出去的图片彻底损坏打不开！<strong>非纯文本文件必须 100% 用字节流！</strong>",
            ],
        ),
        example(
            "实战范本：try-with-resources 安全读写文本文件与拷贝二进制文件",
            r"写出两段规范的现代 Java I/O 代码：（1）用 <code>BufferedReader</code> 套 <code>FileReader</code> 逐行读取 <code>readme.txt</code>；（2）用带缓冲区的字节流高效拷贝二进制文件 <code>a.dat</code> 到 <code>b.dat</code>："
            + code_block(
                r"""import java.io.*;

public class IoDemo {
    // (1) 字符缓冲流按行读取文本文件（try-with-resources 自动关流，零泄漏！）
    public static void readText(String path) throws IOException {
        try (BufferedReader br = new BufferedReader(new FileReader(path))) {
            String line;
            while ((line = br.readLine()) != null) {   // 判 null 结束！
                System.out.println(line);
            }
        }
    }

    // (2) 字节流 + 8KB 字节数组批量拷贝二进制文件（图片/音频/.dat 通用！）
    public static void copyBinary(String src, String dst) throws IOException {
        try (InputStream in = new FileInputStream(src);
             OutputStream out = new FileOutputStream(dst)) {
            byte[] buf = new byte[8192];
            int len;
            while ((len = in.read(buf)) != -1) {       // 判 -1 结束！
                out.write(buf, 0, len);                // 极其关键：只写实际读到的 len 字节！
            }
        }
    }
}""",
                "字符流读文本 + 字节流拷贝二进制标准范本",
            ),
            r"紧盯两处满分细节：① <code>try (...)</code> 括号里声明流，离开块无论是否抛异常都会<strong>自动关闭流</strong>；② 拷贝字节数组时务必写 <strong><code>out.write(buf, 0, len)</code></strong>，绝不能写成 <code>out.write(buf)</code>（否则最后一块未填满时，会把上一轮残留的脏数据也多写进目标文件！）。",
            [
                r"<strong>复盘真题 2024 单选</strong>：逐字符读文本 <code>readme.txt</code> → 选 <strong><code>FileReader</code></strong>；让对象可序列化 → 实现 <strong><code>Serializable</code></strong>。",
                r'<strong>复盘真题 2023 单选</strong>：二进制写磁盘 <code>D:\number.dat</code> → 选 <strong><code>FileOutputStream</code></strong>（注意 Windows 路径在 Java 字符串里反斜杠要转义写成 <code>"D:\\number.dat"</code>！）。',
            ],
            r"顺带记住 <code>FileOutputStream(path, true)</code> 第二个参数 <code>true</code> 表示<strong>追加写入（Append）</strong>；不写默认 <code>false</code> 会直接清空覆盖原文件！",
            tag="I/O 真题全覆盖",
        ),
        warn(
            "I/O 流 3 大考场易错陷阱",
            [
                r"<strong>陷阱 1：把 <code>java.io.File</code> 归入 I/O 流四大基类！</strong><code>File</code> 只管路径元信息，不读写内容。",
                r"<strong>陷阱 2：忘记 <code>FileWriter / BufferedWriter</code> 有缓冲区</strong>，写完不调用 <code>flush()</code> 或 <code>close()</code> 时，数据可能还停留在内存缓冲区里，打开硬盘文件发现是空的！",
                r"<strong>陷阱 3：混淆 <code>Serializable</code>（序列化）、<code>Cloneable</code>（克隆）与 <code>Iterable</code>（增强 for）</strong>。三者都是接口，其中前两者是连一个方法都没有的<strong>标记接口（Marker Interface）</strong>！",
            ],
        ),
        tip(
            "I/O 流体系速记口诀",
            r"<strong>流向永远看内存，进读出写莫搞晕；图片二进制走 Stream，纯文本汉字找 Reader/Writer；套上 Buffered 飞速跑，File 只管路径不读写；对象存盘 Serializable，敏感字段 transient 隐！</strong>",
        ),
    ),
    section(
        "java-ch8-s2",
        "10.2 集合框架全景（List / Set / Map）、ArrayList 扩容与 HashMap 底层原理",
        "必考表格",
        intuition(
            "零基础直觉：数组长度一旦 new 出来就焊死了改不了，集合框架就是为你量身定做的“可自动伸缩的超级容器军团”！",
            [
                r'普通数组 <code>int[10]</code> 有两大痛点：① <strong>长度定死</strong>，来了第 11 个学生装不下；② <strong>只会按数字下标找</strong>，想按学号 <code>"2024001"</code> 秒查学生成绩，或者想自动去重，自己手写非常痛苦！',
                r"Java 集合框架（<code>java.util.*</code>）把世间所有数据容器清晰划分为<strong>两大独立阵营</strong>：<br>• <strong>单列集合阵营 <code>Collection&lt;E&gt;</code></strong>（每次存 1 个元素）：<br>  ① <strong><code>List</code>（像排队队伍）</strong>：<strong>有序、可重复、带下标索引</strong>（<code>ArrayList</code> 查得飞快，<code>LinkedList</code> 头尾增删飞快）；<br>  ② <strong><code>Set</code>（像数学集合）</strong>：<strong>不可重复（自动去重！）</strong>，没有下标索引（<code>HashSet</code> 去重最快，<code>TreeSet</code> 自动排序）；<br>• <strong>双列映射阵营 <code>Map&lt;K, V&gt;</code></strong>（每次存 1 对 <strong><code>Key -&gt; Value</code> 键值对</strong>，像新华字典）：<strong>Key 不可重复</strong>，Value 可重复，拿着 Key 就能在 <strong>$O(1)$ 瞬间</strong>直达对应的 Value（代表：<strong><code>HashMap</code></strong>）！",
            ],
        ),
        principle(
            "底层机理：集合框架继承树、ArrayList vs LinkedList、HashSet 去重与 JDK 8 HashMap 底层",
            [
                r"<strong><code>Collection</code> 与 <code>Map</code> 顶层结构（极其重要：<code>Map</code> 不继承 <code>Collection</code>！）</strong>：<code>Collection&lt;E&gt;</code> 继承自 <code>Iterable&lt;E&gt;</code>（因此所有 <code>List</code> 和 <code>Set</code> 都能用 <code>Iterator</code> 迭代器和增强 <code>for-each</code> 遍历）；而 <code>Map&lt;K, V&gt;</code> 是平级独立的顶层接口，遍历时需转为 <code>entrySet()</code> 或 <code>keySet()</code>！",
                r"<strong><code>List</code> 双雄底层对决：<code>ArrayList</code> vs <code>LinkedList</code></strong>：<br>• <strong><code>ArrayList</code>（底层：动态 <code>Object[]</code> 数组）</strong>：支持 $O(1)$ 随机下标访问 <code>get(i)</code>，尾插均摊 $O(1)$；中间插入/删除需挪动后续元素为 $O(n)$。默认初始容量 <strong>10</strong>，装满后按 <strong>1.5 倍（<code>old + (old &gt;&gt; 1)</code>）</strong> 自动扩容拷贝！日常开发 95% 场景首选；<br>• <strong><code>LinkedList</code>（底层：双向链表）</strong>：头尾插入/删除 $O(1)$（天然可当队列 <code>Queue</code> / 双端队列 <code>Deque</code> / 栈使用），但按索引随机查找 <code>get(i)</code> 需从头或尾遍历为 $O(n)$！",
                r"<strong><code>Set</code> 家族去重底层真相</strong>：<br>• <strong><code>HashSet&lt;E&gt;</code></strong>：掀开源码一看竟然极其简单——<strong>底层内部就是包了一层 <code>HashMap&lt;E, Object&gt;</code></strong>，把你的元素当作 <code>HashMap</code> 的 <strong>Key</strong> 存进去（Value 填一个共享哑对象 <code>PRESENT</code>）！因此往 <code>HashSet</code> 放自定义对象（如 <code>User</code>）想正确去重，<strong>必须同时重写 <code>hashCode()</code> 和 <code>equals()</code></strong>！<br>• <strong><code>LinkedHashSet</code></strong>：在哈希表基础上多串一条双向链表，兼顾去重与<strong>保持插入顺序</strong>；<br>• <strong><code>TreeSet</code></strong>（底层：红黑树）：按元素自然顺序（<code>Comparable</code>）或定制比较器（<code>Comparator</code>）<strong>自动升序排列</strong>，查插删均为 $O(\log n)$！",
                r"<strong><code>HashMap&lt;K, V&gt;</code> 底层原理（JDK 8+ 必懂精华，OOP-DRILL 真题核心！）</strong>：<br>• <strong>底层数据结构</strong>：<strong>数组（哈希桶 Table）+ 单向链表 + 红黑树</strong>！<br>• <strong>核心参数</strong>：默认初始容量 <strong>16</strong>（永远保持 <strong>2 的幂次</strong>，这样定位桶下标可直接用高速位运算 <code>(n - 1) &amp; hash</code> 替代取模！）、默认负载因子 <strong><code>0.75</code></strong>（当元素数超过 <code>容量 × 0.75</code> 如 12 时触发 <strong>2 倍扩容</strong>）；<br>• <strong>树化防退化机制</strong>：当某一个桶里的哈希冲突链表长度达到 <strong>8</strong> 且整个数组容量达到 <strong>64</strong> 时，链表自动升级为<strong>红黑树</strong>，把最坏查找复杂度从 $O(n)$ 拯救回 $O(\log n)$！<br>• <strong>空键支持</strong>：<code>HashMap</code> 允许 <strong>1 个 <code>null</code> 键和多个 <code>null</code> 值</strong>（非线程安全、速度极快）；对比老古董 <code>Hashtable</code> 线程安全但禁 <code>null</code> 且慢（高并发现代首选 <code>ConcurrentHashMap</code>）。",
                r"<strong><code>Iterator</code> 迭代器与快速失败（Fail-Fast）陷阱</strong>：在增强 <code>for-each</code> 遍历集合的过程中，如果直接调用集合自身的 <code>list.remove(x)</code> 删除元素，会瞬间炸出 <strong><code>ConcurrentModificationException</code></strong>！安全删除必须通过迭代器的 <strong><code>it.remove()</code></strong>（或 JDK 8 的 <code>list.removeIf(...)</code>）！",
            ],
        ),
        diagram(
            "Java 集合框架完整继承树 & JDK 8 HashMap（数组 + 链表 + 红黑树）内存结构图",
            r"""
[左阵营: Collection<E> (单列)]                   [右阵营: Map<K, V> (双列键值对, 不继承Collection!)]
  Iterable<E>                                       Map<K, V>
    `-- Collection<E>                                 |-- HashMap<K, V>      (数组+链表+红黑树, 无序, O(1))
          |-- List<E> (有序可重复有下标)                |-- LinkedHashMap<K,V> (保持插入顺序)
          |     |-- ArrayList  (动态数组, 1.5x扩容)    `-- TreeMap<K, V>      (红黑树按Key排序, O(log n))
          |     `-- LinkedList (双向链表, 头尾O(1))
          |-- Set<E>  (不可重复无下标)
          |     |-- HashSet    (底层就是 HashMap!)
          |     `-- TreeSet    (红黑树自动排序)
          `-- Queue<E> / Deque<E> (ArrayDeque / PriorityQueue)

[JDK 8 HashMap 底层存储示意图 (默认16桶, idx = (n - 1) & hash)]
  table[0] -> [K1:V1]
  table[1] -> null
  table[2] -> [K2:V2] -> [K5:V5] -> [K9:V9]   <-- 哈希冲突拉链法 (长度>=8且桶>=64转红黑树!)
  ...
  table[15]-> [K3:V3]
""",
            r"牢记 <code>HashMap.put(k, v)</code> 寻址两步走：① 算 <code>k.hashCode()</code> 定位桶下标；② 若桶里已有节点，用 <code>equals()</code> 逐个比对：<strong>Key 相等就覆盖旧 Value，不等就挂到链表/红黑树末尾</strong>——这就是为什么重写 <code>equals</code> 必须同步重写 <code>hashCode</code> 的终极硬件级理由！",
        ),
        table(
            ["核心实现类", "底层数据结构", "有序性 / 唯一性", "查 / 增删时间复杂度", "典型选用场景"],
            [
                [ic("ArrayList"), "动态 <code>Object[]</code> 数组", "插入有序 / <strong>可重复</strong>", "随机查 $O(1)$，尾插均摊 $O(1)$，中间改 $O(n)$", "绝大多数动态列表（首选）"],
                [ic("LinkedList"), "双向链表", "插入有序 / <strong>可重复</strong>", "头尾增删 $O(1)$，下标查 $O(n)$", "频繁首尾增删、队列/双端队列"],
                [ic("HashSet"), "底层 <code>HashMap</code> 哈希表", "无序 / <strong>元素唯一</strong>", "查增删均摊 $O(1)$", "快速去重与成员判存在"],
                [ic("TreeSet"), "红黑树（平衡 BST）", "<strong>按大小有序</strong> / 元素唯一", "查增删稳定 $O(\\log n)$", "去重且需要自动排序/范围查询"],
                [ic("HashMap"), "数组 + 链表 + 红黑树", "无序 / <strong>Key 唯一</strong>", "按 Key 查改增删均摊 $O(1)$", "键值对统计、词频计数、缓存映射"],
            ],
        ),
        formula(
            "HashMap 桶定位位运算恒等式（当容量 $n = 2^k$ 时）",
            [
                r"$$\text{bucketIndex} = \text{hash} \bmod 2^k \equiv (n - 1) \mathbin{\&} \text{hash}, \qquad \text{扩容阈值} = \text{capacity} \times 0.75$$",
            ],
        ),
        derivation(
            "一步步反证：如果自定义类只重写了 equals 而忘了重写 hashCode，塞进 HashSet 会出什么怪事？",
            [
                r"假设 <code>User</code> 只重写了按 <code>username</code> 判等的 <code>equals</code>，但忘了重写 <code>hashCode</code>（于是继承了 <code>Object.hashCode()</code>——不同 <code>new</code> 对象的内存哈希值各不相同！）。",
                r'执行 <code>set.add(new User("alice")); set.add(new User("alice"));</code>：',
                r'<strong>第 1 次 add</strong>：假设第一个 <code>"alice"</code> 的默认 <code>hashCode</code> 落在了 <strong>3 号桶</strong>；<br><strong>第 2 次 add</strong>：第二个 <code>"alice"</code> 是新 <code>new</code> 的对象，默认 <code>hashCode</code> 落在了 <strong>11 号桶</strong>！<code>HashSet</code> 一看 11 号桶是空的，<strong>压根连 <code>equals()</code> 都不调就直接塞进去了</strong>！',
                r'<strong>灾难后果</strong>：本该去重的 <code>HashSet</code> 里竟然同时躺着两个一模一样的 <code>"alice"</code>！<strong>因此：重写 <code>equals</code> 必重写 <code>hashCode</code> 是 Java 集合框架不可违背的铁律！</strong>',
            ],
        ),
        example(
            "综合实战：HashMap 词频统计 + Iterator 安全删元素完整代码（期末编程万能加分武器！）",
            r"编写代码完成两项高频任务：（1）用 <code>HashMap&lt;String, Integer&gt;</code> 统计字符串数组中每个单词出现的次数并按 <code>entrySet()</code> 遍历打印；（2）用 <code>Iterator</code> 安全删除 <code>ArrayList&lt;Integer&gt;</code> 中所有偶数而不抛异常："
            + code_block(
                r"""import java.util.*;

public class CollectionDemo {
    public static void main(String[] args) {
        // (1) HashMap 经典词频统计（getOrDefault 一行优雅搞定！）
        String[] words = {"java", "csapp", "java", "oop", "java", "csapp"};
        Map<String, Integer> freq = new HashMap<>();
        for (String w : words) {
            freq.put(w, freq.getOrDefault(w, 0) + 1);
        }
        // 推荐用 entrySet() 遍历 Map，一次拿到 Key 和 Value（避免二次查表！）
        for (Map.Entry<String, Integer> e : freq.entrySet()) {
            System.out.println(e.getKey() + " => " + e.getValue());
        }

        // (2) 使用 Iterator 安全删除集合元素（杜绝 ConcurrentModificationException！）
        List<Integer> nums = new ArrayList<>(Arrays.asList(1, 2, 3, 4, 5, 6));
        Iterator<Integer> it = nums.iterator();
        while (it.hasNext()) {
            if (it.next() % 2 == 0) {
                it.remove();               // ✅ 必须调迭代器的 remove()，绝不能调 nums.remove()！
            }
        }
        System.out.println("保留奇数: " + nums); // 输出 [1, 3, 5]
    }
}""",
                "HashMap 统计 + Iterator 安全删除标准写法",
            ),
            r"背熟两个黄金 API：① <code>map.getOrDefault(key, 0) + 1</code> 写计数统计题省掉繁琐 <code>if (containsKey)</code>；② 遍历删元素认准 <code>Iterator.remove()</code> 或 <code>nums.removeIf(x -&gt; x % 2 == 0)</code>！",
            [
                r"<strong>追踪（1）词频输出</strong>：<code>java =&gt; 3</code>、<code>csapp =&gt; 2</code>、<code>oop =&gt; 1</code>（注意 <code>HashMap</code> 输出顺序不保证与插入一致；若想保持插入顺序直接把 <code>new HashMap&lt;&gt;()</code> 换成 <code>new LinkedHashMap&lt;&gt;()</code>！）。",
                r"<strong>追踪（2）安全删除</strong>：迭代器边走边删偶数 <code>2, 4, 6</code>，同步维护内部修改计数器 <code>expectedModCount</code>，零异常输出 <code>[1, 3, 5]</code>。",
            ],
            r"实用提醒：期末编程题（如 2024 编程 1 找两数组差异元素）完全可以直接 <code>import java.util.*;</code> 用 <code>HashSet</code> 或 <code>HashMap</code> 优雅降维打击！",
            tag="集合实战必会",
        ),
        warn(
            "集合框架 3 大考场易错点",
            [
                r"<strong>易错 1：在增强 <code>for-each</code> 循环里调用 <code>list.remove(x)</code>！</strong>运行期立即抛出 <code>ConcurrentModificationException</code>（快速失败机制）！",
                r"<strong>易错 2：把 <code>Arrays.asList(1, 2, 3)</code> 返回的列表当成普通 <code>ArrayList</code> 去调用 <code>add/remove</code>！</strong><code>Arrays.asList</code> 返回的是定长内部视图，调 <code>add/remove</code> 会抛出 <code>UnsupportedOperationException</code>！需套一层 <code>new ArrayList&lt;&gt;(Arrays.asList(...))</code> 才能自由增删！",
                r"<strong>易错 3：<code>List.remove(int index)</code> vs <code>List.remove(Object o)</code> 重载坑！</strong>对 <code>List&lt;Integer&gt; list</code> 调用 <code>list.remove(1)</code> 会优先精确匹配 <code>int</code>，删的是<strong>下标 1 的元素</strong>而不是数值 <code>1</code>！删数值 <code>1</code> 必须写 <code>list.remove(Integer.valueOf(1))</code>！",
            ],
        ),
        tip(
            "尚硅谷集合框架终极口诀",
            r"<strong>单列 Collection，双列 Map 独立门；List 有序可重复（数组查快链表改），Set 去重无下标（Hash 靠图 Tree 靠树）；Map 键值唯一查 O(1)，数组链表红黑树（容16载0.75、八六四树化）；遍历删元素认准迭代器，equals 必配 hashCode！</strong>",
        ),
    ),
]
