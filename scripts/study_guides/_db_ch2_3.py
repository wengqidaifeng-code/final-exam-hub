# -*- coding: utf-8 -*-
"""数据库原理（王珊/萨师煊版 + 哈工大战德臣 MOOC）第 3–4 章（ch=2, 3）：SQL 与数据库完整性。"""

from __future__ import annotations

from .builder import (
    code_block,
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

DB_CH2_SECTIONS = [
    section(
        "db-ch2-s1",
        "一、考法与范围总览",
        "核心考点",
        table(
            ["章节", "考试范围", "考核题型", "核心考法"],
            [
                [
                    "<strong>第 3 章</strong>",
                    "3.1–3.5",
                    "计算题、选择、<br/>判断、问答",
                    "<strong>1. 写语句：</strong>模式操作（库、表、视图、索引的创建/修改/删除）与数据操作（<code>SELECT</code>、<code>INSERT</code>、<code>DELETE</code>、<code>UPDATE</code>）；<br/><strong>2. 读语句：</strong>解释给定 SQL 的含义；<br/><strong>3. 推结果：</strong>根据给定数据列出 SQL 的执行结果。",
                ],
                [
                    "<strong>第 4 章</strong>",
                    "4.1–4.4<br/>（4.5 不考）",
                    "计算题、选择、<br/>判断、问答",
                    "<strong>1. 概念原理</strong>（选填/问答）：完整性含义、三大完整性的检查与违约处理；<br/><strong>2. SQL 实现</strong>（与第 3 章合并）：在 <code>CREATE TABLE</code> / <code>ALTER TABLE</code> 中定义或删除主码、外码、级联策略及 <code>CHECK</code> 等约束。",
                ],
            ],
        ),
        intuition(
            "本章零基础学习地图：先刻进 DNA 的一条真理——SQL 的“书写顺序”≠“执行顺序”！",
            [
                r"""第 3 章《SQL》占期末总分 <strong>20–25 分</strong>（几乎稳出一整道 5 连问 SQL 大题 + 多道客观题）。零基础写 SQL 最容易卡壳的两个地方：① 为什么 <code>WHERE</code> 里不能写 <code>SUM(quantity) &gt; 10</code>，而必须写到 <code>HAVING</code> 里？② 为什么 <code>GROUP BY</code> 里没出现的普通列不能直接塞进 <code>SELECT</code>？""",
                r"""一切迷惑的终极解药都在下面这张<strong>SQL 引擎真实执行流水线图</strong>里——只要记住 <strong><code>FROM → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY</code></strong>，你就能像 MySQL 内核一样一眼看穿任何复杂查询！""",
            ],
        ),
        diagram(
            "SQL SELECT 语句“书写顺序” vs “底层真正执行顺序”（必背！）",
            r"""【你写 SQL 的顺序】                    【DBMS 引擎真正执行的顺序】
  SELECT [DISTINCT] 列/聚集函数          ① FROM / JOIN   (先拉表、做笛卡尔积或连接)
  FROM 表1 [JOIN 表2 ON ...]             ② WHERE         (分组前逐行筛选! 此时还没算聚集函数!)
  WHERE 行过滤条件                       ③ GROUP BY      (按分组列把剩余行分成若干小组)
  GROUP BY 分组列                        ④ HAVING        (对每个小组算聚集函数并筛掉不达标的小组!)
  HAVING 分组过滤条件                    ⑤ SELECT        (挑出要输出的列和聚集结果, 起别名 AS)
  ORDER BY 排序列 [ASC|DESC];            ⑥ DISTINCT      (去除重复结果行)
                                         ⑦ ORDER BY      (对最终结果集排序输出!)""",
            "秒懂两个经典疑问：① WHERE 在第②步执行，此时还没分组、还没算 SUM/AVG，所以 WHERE 绝对禁止放聚集函数！② HAVING 在第④步，专为筛选分组而生！",
        ),
    ),
    section(
        "db-ch2-s2",
        "二、第 3 章《结构化查询语言》核心知识点",
        "核心考点",
        intuition(
            "战德臣式直觉：“你只管点菜（声明式 SQL），后厨自己决定怎么切菜炒菜！”",
            [
                r"""写 C/Java 代码是<strong>过程化</strong>的（你得亲手写 <code>for</code> 循环遍历数组、<code>if</code> 判断）；而 <strong>SQL 是高度非过程化的声明式语言</strong>——你不需要告诉数据库文件存在哪个磁道、用不用 B+ 树索引，只需要优雅地声明“我要从哪几张表、按什么条件、要哪些列”，DBMS 的查询优化器会自动帮你找出最快执行方案！""",
            ],
        ),
        principle(
            "核心概念全覆盖：DDL（库/表/索引/视图）、DML（查询/连接/分组/嵌套/更新）",
            [
                r"""<strong>1、SQL 定位与三大子语言（3.1）</strong>：SQL 属于<strong>声明式语言</strong>，集成了 <strong>DDL（数据定义）</strong>、<strong>DML（数据操纵）</strong>、<strong>DCL（数据控制）</strong> 全部核心功能。""",
                r"""<strong>2、模式操作 / 数据定义（3.2 &amp; 3.5）</strong>：<br/>
• <strong>数据库</strong>：<code>CREATE DATABASE [IF NOT EXISTS] 库名;</code> 与 <code>DROP DATABASE [IF EXISTS] 库名;</code>。<strong>高频考点：标准 SQL 没有提供修改数据库的命令！</strong><br/>
• <strong>基本表</strong>：<code>CREATE TABLE 表名 (列名 类型 [列级约束], ..., [表级约束]);</code>、<code>ALTER TABLE 表名 ADD / DROP / ALTER COLUMN / RENAME ...;</code>、<code>DROP TABLE 表名 [RESTRICT | CASCADE];</code>。<br/>
  – 常用数据类型：定长串 <code>CHAR(n)</code>、变长串 <code>VARCHAR(n)</code>、精确数值 <code>NUMERIC(p,d)</code> / <code>DECIMAL(p,d)</code>、整型 <code>INT</code> / <code>SMALLINT</code>、日期时间 <code>DATE</code> / <code>TIME</code> / <code>TIMESTAMP</code>、大对象 <code>CLOB</code>（字符大对象）/ <code>BLOB</code>（二进制大对象）。<strong>所有类型默认均可取 <code>NULL</code></strong>（表示“不知道”或“不存在”）。<br/>
• <strong>索引（加速查询的物理结构）</strong>：声明主码（<code>PRIMARY KEY</code>）和唯一性约束（<code>UNIQUE</code>）时，DBMS 会<strong>自动创建唯一性索引</strong>；普通索引可用 <code>CREATE [UNIQUE] INDEX 索引名 ON 表名(列名 [ASC|DESC]);</code>，删除索引可用 <code>DROP INDEX 索引名;</code>。<br/>
• <strong>视图（3.5，高频客观 + 简答题！）</strong>：<br/>
  – <strong>本质</strong>：由一个或多个基本表（或其他视图）导出的<strong>虚拟表</strong>，对应三级模式中的<strong>外模式（用户模式）</strong>；<strong>数据字典中只保存视图的定义（SQL 查询），绝不保存实际数据，查询时动态生成！</strong><br/>
  – <strong>定义与删除</strong>：<code>CREATE VIEW 视图名[(列名...)] AS SELECT ... [WITH CHECK OPTION];</code>（<strong>必须显式指定全部视图列名的 3 种情形</strong>：① 目标列包含<strong>聚集函数或算术表达式</strong>；② 多表连接选出了<strong>重名列</strong>；③ 希望给列起新名字）。<code>WITH CHECK OPTION</code> 表示通过视图增删改数据时，必须强制检查新数据仍满足视图定义的 <code>WHERE</code> 谓词！级联删除视图（连同由它导出的其他视图）：<code>DROP VIEW 视图名 CASCADE;</code>。<br/>
  – <strong>视图消解（View Resolution）</strong>：查询视图时，DBMS 自动把对视图的查询转换为等价的<strong>对基本表的查询</strong>后再执行。<br/>
  – <strong>可更新视图（行列子集视图）的 4 个条件（简答/判断必背！）</strong>：① <code>FROM</code> 子句<strong>只含单个基本表</strong>；② <code>SELECT</code> <strong>只含原始属性列</strong>（不含表达式、聚集函数、<code>DISTINCT</code>）；③ 视图中未显示的基本表其他属性<strong>允许取 <code>NULL</code></strong>（或有默认值）；④ <strong>不含 <code>GROUP BY</code>、<code>HAVING</code> 或 <code>ORDER BY</code></strong>！""",
                r"""<strong>3、数据查询（3.3，计算大题核心！）</strong>：<br/>
• <strong>连接查询</strong>：等值连接、<strong>自身连接</strong>（同一张表在 <code>FROM</code> 中出现两次，必须起不同别名如 <code>Course c1, Course c2</code>，且 <code>SELECT/WHERE</code> 中加表前缀防二义性！）、自然连接（<code>NATURAL JOIN</code>，自动按同名列相等连接并去重列）、外连接（<code>LEFT/RIGHT/FULL OUTER JOIN</code>）。<br/>
• <strong>聚集函数与 <code>NULL</code> 陷阱（超高频！）</strong>：<code>COUNT(*)</code>、<code>COUNT([DISTINCT] 列)</code>、<code>SUM</code>、<code>AVG</code>、<code>MAX</code>、<code>MIN</code>。<br/>
  – <strong>除 <code>COUNT(*)</code> 统计总行数（含全 NULL 行）外，所有其他聚集函数均自动忽略 <code>NULL</code>！</strong><br/>
  – <strong>若某列全为 <code>NULL</code>（或空结果集）</strong>：<code>COUNT(col)</code> 返回 <strong><code>0</code></strong>，而 <code>SUM/AVG/MAX/MIN</code> 均返回 <strong><code>NULL</code></strong>！<br/>
  – <strong><code>GROUP BY</code> 铁律</strong>：使用 <code>GROUP BY</code> 后，<code>SELECT</code> 列表中<strong>凡未包在聚集函数里的普通属性，必须全部出现在 <code>GROUP BY</code> 子句中</strong>！<code>WHERE</code> 管分组前筛行（<strong>禁放聚集函数</strong>），<code>HAVING</code> 管分组后筛组（可放聚集函数）。<br/>
• <strong>集合操作</strong>：<code>UNION</code>（并，自动去重；<code>UNION ALL</code> 保留重复）、<code>INTERSECT</code>（交）、<code>EXCEPT</code>（差）；<strong>高频考点：MySQL 传统标准只支持 <code>UNION</code>，不支持 <code>INTERSECT</code> 和 <code>EXCEPT</code></strong>（需用 <code>IN/EXISTS</code> 与 <code>NOT IN/NOT EXISTS</code> 改写！）。<br/>
• <strong>嵌套子查询四大战场</strong>：<br/>
  – <code>WHERE</code> 中：<code>IN</code>（<strong>完全等价于 <code>=SOME</code> 或 <code>=ANY</code>！</strong>）、<code>&gt;SOME</code>（大于任意一个，即大于最小值）、<code>&gt;ALL</code>（大于全部，即大于最大值）、<code>EXISTS / NOT EXISTS</code>（只返回真/假，不返回实际数据，常用于相关子查询与全称量词！）、<code>UNIQUE</code>；<br/>
  – <code>FROM</code> 中：派生表子查询（<strong>必须给派生表起别名</strong>！）；<br/>
  – <code>SELECT</code> 中：标量子查询（<strong>最多只能返回单个元组/单值</strong>，返回多行直接报错！）。""",
                r"""<strong>4、数据更新（3.4）</strong>：<br/>
• <strong>插入</strong>：<code>INSERT INTO 表名[(列...)] VALUES(值...);</code> 或批量子查询插入 <code>INSERT INTO 表名[(列...)] SELECT ...;</code>；<br/>
• <strong>修改</strong>：<code>UPDATE 表名 SET 列=表达式 [, ...] [WHERE 条件];</code>（⚠️ 省略 <code>WHERE</code> 将修改<strong>全表所有行</strong>！）；<br/>
• <strong>删除</strong>：<code>DELETE FROM 表名 [WHERE 条件];</code>（⚠️ 省略 <code>WHERE</code> 清空全表所有元组，但<strong>保留表结构定义</strong>；删表结构用 <code>DROP TABLE</code>！）。<br/>
• <strong>MySQL 实战避坑</strong>：MySQL <strong>不支持</strong>在 <code>UPDATE / DELETE</code> 的 <code>WHERE</code> 子句中直接子查询同一张正在修改的目标表（若需使用，必须再包一层派生表别名绕开）。""",
            ],
        ),
        table(
            ["易混 SQL 对比组", "左边规则", "右边规则"],
            [
                ["<strong><code>WHERE</code> vs <code>HAVING</code></strong>", "作用对象是<strong>基本表/视图的每一行</strong>；<strong>禁止</strong>使用聚集函数", "作用对象是 <strong><code>GROUP BY</code> 后的每一个分组</strong>；<strong>可以</strong>使用聚集函数"],
                ["<strong><code>COUNT(*)</code> vs <code>COUNT(col)</code></strong>", "统计所有行（<strong>含 <code>NULL</code></strong>）", "<strong>忽略 <code>NULL</code></strong>；列全空时仍返回 <code>0</code>（而 SUM/AVG 返回 <code>NULL</code>）"],
                ["<strong><code>IN</code> vs <code>=SOME</code> vs <code>=ALL</code></strong>", "<code>IN</code> <strong>严格等价于 <code>=SOME</code>（<code>=ANY</code>）</strong>；<code>NOT IN</code> 等价于 <code>&lt;&gt;ALL</code>", "<code>&lt;&gt;SOME</code> 不等价于 <code>NOT IN</code>！（只要不等于其中某一个就为真！）"],
                ["<strong><code>DELETE FROM T</code> vs <code>DROP TABLE T</code></strong>", "仅删除表内全部元组，<strong>表结构与索引仍在</strong>", "把表内数据连同<strong>表定义结构彻底抹除</strong>"],
            ],
        ),
        derivation(
            "终极难点打通：SQL 没有“全称量词 ∀（全部/所有）”，如何用双重 NOT EXISTS 优雅推导出来？",
            [
                r"""题目：<strong>“查询选修了【全部】课程的学生姓名（<code>Student</code>, <code>Course</code>, <code>SC</code>）”</strong>。""",
                r"""<strong>第 1 步（逻辑等价转化——德摩根律！）</strong>：<br/>
“学生 $s$ 选修了<strong>全部</strong>课程” $\iff$ <strong>“不存在这样一门课程 $c$，使得学生 $s$ 没有选修过课程 $c$！”</strong>""",
                r"""<strong>第 2 步（逐字直译成 SQL 双重 <code>NOT EXISTS</code>！）</strong>：<br/>
• 外层遍历每个学生 <code>s</code>：<code>SELECT s.Sname FROM Student s WHERE NOT EXISTS ( ... )</code>；<br/>
• 中层寻找“让 <code>s</code> 漏选的课程 <code>c</code>”：<code>SELECT * FROM Course c WHERE NOT EXISTS ( ... )</code>；<br/>
• 内层检查“学生 <code>s</code> 确实选了课程 <code>c</code>”：<code>SELECT * FROM SC WHERE SC.Sno = s.Sno AND SC.Cno = c.Cno</code>！""",
                r"""<strong>第 3 步（备选分组计数捷径）</strong>：如果题目保证 <code>(Sno, Cno)</code> 为主码无重复选课，也可以用更直观的 <code>GROUP BY</code> + <code>HAVING COUNT(DISTINCT Cno) = (SELECT COUNT(*) FROM Course)</code> 写出（注意：若课程表为空或要查“至少选修了 S1 所选全部课程”，还是双重 <code>NOT EXISTS</code> 最严谨通用！）。""",
            ],
        ),
        code_block(
            r"""-- 万能模板：用双重 NOT EXISTS 实现关系除法“查询选修了全部课程的学生姓名”
SELECT s.Sname
FROM Student s
WHERE NOT EXISTS (
    SELECT *
    FROM Course c
    WHERE NOT EXISTS (
        SELECT *
        FROM SC
        WHERE SC.Sno = s.Sno AND SC.Cno = c.Cno
    )
);""",
            "双重 NOT EXISTS 经典模板（期末压轴 SQL 神器）",
        ),
        example(
            "SQL 核心语法精讲：自身连接 + 聚集分组 + 视图可更新判定",
            r"""已知课程表 <code>Course(Cno, Cname, Cpno, Ccredit)</code>（<code>Cpno</code> 为直接先修课号）与选课表 <code>SC(Sno, Cno, Grade)</code>：<br/>
（1）写出 SQL 查询每门课的<strong>间接先修课</strong>（即先修课的先修课），输出 <code>(课程号, 间接先修课号)</code>；<br/>
（2）写出 SQL 查询<strong>平均成绩高于 85 分且选课门数不少于 3 门</strong>的学生学号及平均成绩，按平均成绩降序排列；<br/>
（3）判断视图 <code>CREATE VIEW V_Avg(Sno, AvgGrade) AS SELECT Sno, AVG(Grade) FROM SC GROUP BY Sno;</code> 能否执行 <code>UPDATE V_Avg SET AvgGrade = 90 WHERE Sno = 'S1';</code>？为什么？""",
            r"""（1）同表连同表必起两个别名做<strong>自身连接</strong>；（2）分组统计后筛选两组聚集条件用 <code>GROUP BY + HAVING</code>，绝不能写进 <code>WHERE</code>；（3）对照可更新视图 4 条件一眼毙掉含聚集与分组的视图！""",
            [
                r"""<strong>（1）自身连接查间接先修课</strong>：把 <code>Course</code> 拆成两份别名 <code>FIRST</code>（当前课）与 <code>SECOND</code>（它的直接先修课），令 <code>FIRST.Cpno = SECOND.Cno</code>，则 <code>SECOND.Cpno</code> 就是间接先修课！"""
                + code_block(
                    r"""SELECT FIRST.Cno, SECOND.Cpno AS Indirect_Cpno
FROM Course FIRST, Course SECOND
WHERE FIRST.Cpno = SECOND.Cno AND SECOND.Cpno IS NOT NULL;"""
                ),
                r"""<strong>（2）分组聚合 + HAVING 双条件筛选 + 降序</strong>："""
                + code_block(
                    r"""SELECT Sno, AVG(Grade) AS AvgGrade
FROM SC
GROUP BY Sno
HAVING AVG(Grade) > 85 AND COUNT(*) >= 3
ORDER BY AvgGrade DESC;"""
                ),
                r"""<strong>（3）不能更新！</strong>视图 <code>V_Avg</code> 的定义同时包含<strong>聚集函数 <code>AVG(Grade)</code></strong> 和 <strong><code>GROUP BY</code> 分组子句</strong>，严重违反“可更新视图”的条件②和条件④——DBMS 无法把“把平均分改成 90”唯一反推回具体哪一门课改多少分，因此是<strong>只读（不可更新）视图</strong>！""",
            ],
            r"""核验提醒：判断字段是否为空必须写 <strong><code>IS NULL</code> / <code>IS NOT NULL</code></strong>，绝对不能写 <code>= NULL</code> 或 <code>&lt;&gt; NULL</code>（因为任何值与 <code>NULL</code> 比较结果都是 <code>UNKNOWN</code>，不是 <code>TRUE</code>！）。""",
            tag="SQL 综合核心例题",
        ),
        warn(
            "SQL 考场 5 大丢分陷阱",
            [
                r"""<strong>坑 1（空值判断写成 <code>= NULL</code>）</strong>：SQL 三值逻辑中 <code>NULL = NULL</code> 结果为 <code>UNKNOWN</code>，必须写 <strong><code>IS NULL</code> / <code>IS NOT NULL</code></strong>！""",
                r"""<strong>坑 2（<code>NOT IN</code> 遇上子查询含 <code>NULL</code> 返回空集！）</strong>：如果子查询结果里混进了一个 <code>NULL</code>，<code>x NOT IN (1, 2, NULL)</code> 恒为 <code>UNKNOWN</code>，整条查询 1 行都查不出来！写 <code>NOT IN</code> 务必确认子查询列非空或改用更安全的 <code>NOT EXISTS</code>！""",
                r"""<strong>坑 3（<code>GROUP BY</code> 漏写非聚集列）</strong>：按姓名统计某顾客购买总量时，必须写 <code>GROUP BY c.CId, c.CName</code>（带主码防同名顾客被合并，又满足未聚集列 <code>c.CName</code> 出现在 <code>GROUP BY</code> 中！）。""",
                r"""<strong>坑 4（<code>IN</code> 等价陷阱）</strong>：<code>IN</code> 等价于 <strong><code>=SOME</code></strong>（选 D），<code>NOT IN</code> 等价于 <strong><code>&lt;&gt;ALL</code></strong>，千万别把 <code>NOT IN</code> 选成 <code>&lt;&gt;SOME</code>！""",
                r"""<strong>坑 5（标准 SQL 没有 <code>ALTER DATABASE</code>）</strong>：库只有 <code>CREATE DATABASE</code> 和 <code>DROP DATABASE</code>！""",
            ],
        ),
        tip(
            "战德臣 SQL 速记口诀",
            r"""<strong>“执行顺序记心间：FROM→WHERE→GROUP→HAVING→SELECT→DISTINCT→ORDER！WHERE 筛行禁聚集，HAVING 筛组用聚集；空值必用 IS NULL，视图虚表动态生，聚集分组不可更；见到‘全部’双 NOT EXISTS！”</strong>""",
        ),
    ),
    section(
        "db-ch2-s4",
        "四、真题与典型例题精讲",
        "核心考点",
        intuition(
            "真题实战视角：把 2025–2026 期末原卷 SQL 五连大题 + 客观题 + 教材建表大题逐行吃透！",
            [
                r"""期末考试的 SQL 大题套路高度稳定——往往围绕 3 张关联表（如 <code>Customer</code>、<code>Product</code>、<code>Purchase</code>），连续考查 <strong>5 个层层递进的小问</strong>：① 否定查询（没买过…）；② 三表连接+去重；③ 标量子查询求极值（最贵商品）；④ 分组聚合（每位顾客总数量）；⑤ <code>UPDATE</code> 数据更新！再加一道结合第 4 章的 <strong><code>CREATE TABLE</code> 主外码+CHECK+级联建表大题</strong>，这就是整整 20–25 分的实打实大块肉！""",
            ],
        ),
        principle(
            "本节收录真题与高分答题规范",
            [
                r"""<strong>写 SQL 大题阅卷给分四原则</strong>：① 题目问“顾客姓名/编号”但可能因买了多件商品产生重复行时，务必加 <strong><code>DISTINCT</code></strong>；② 多表连接推荐给表起简短别名并写明全部连接条件（避免笛卡尔积爆炸）；③ 按每个实体统计时 <code>GROUP BY</code> 务必同时带上<strong>主码 + 输出的名称列</strong>（防同名合并 + 符合 SQL 严格模式）；④ 建表语句中<strong>复合主码和外码必须写在表级约束</strong>，别忘记末尾分号！""",
            ],
        ),
        example(
            "真题演练 1：2025–2026 期末试卷客观题三连杀",
            r"""1.【单选题】在 SQL 中，等价于运算符 <code>IN</code> 的是（ ）。<br/>
A. <code>&lt;&gt;ALL</code> &nbsp;&nbsp; B. <code>&lt;&gt;SOME</code> &nbsp;&nbsp; C. <code>=ALL</code> &nbsp;&nbsp; D. <code>=SOME</code><br/><br/>
2.【单选题】视图的数据（ ）。<br/>
A. 在查询时根据视图的定义动态生成 &nbsp;&nbsp; B. 在创建视图时存储在数据库中<br/>
C. 在更新基本表时自动生成并永久保存 &nbsp;&nbsp; D. 独立于基本表单独存储和维护<br/><br/>
3.【判断题】数据库的完整性是指数据的正确性和隔离性。（ ）""",
            r"""逐题对照核心定义：<code>IN</code> = 等于集合中某一个；视图是虚表、数据字典只存定义；完整性 = 正确性 + 相容性！""",
            [
                r"""<strong>1. 选 D（<code>=SOME</code>）</strong>：<code>x IN (v1, v2, ..., vn)</code> 等价于 <code>x = v1 OR x = v2 OR ... OR x = vn</code>，与 <code>=SOME</code>（或 <code>=ANY</code>）完全等价！（注：<code>&lt;&gt;ALL</code> 等价于 <code>NOT IN</code>）。""",
                r"""<strong>2. 选 A</strong>：视图是虚拟表，数据库中只存放视图的 <code>SELECT</code> 定义而不存储数据，查询时通过视图消解动态生成数据。""",
                r"""<strong>3. 错误（×）</strong>：完整性是指数据的<strong>正确性和相容性</strong>；隔离性属于第 11 章事务的 ACID 特性。""",
            ],
            r"""自检：若第 1 题问“等价于 <code>NOT IN</code> 的是哪一项？”，立刻选 <strong>A（<code>&lt;&gt;ALL</code>）</strong>！""",
            tag="2025-2026 试卷真题",
        ),
        example(
            "真题演练 2：2025–2026 期末试卷第三大题（SQL 五连问完整精讲）",
            r"""已知关系模式（下划线为主码，<code>Purchase</code> 中的 <code>CId</code>、<code>PId</code> 分别为外码）：<br/>
• <code>Customer(<u>CId</u>, CName, city, age)</code><br/>
• <code>Product(<u>PId</u>, PName, category, price)</code><br/>
• <code>Purchase(<u>CId, PId</u>, p_date, quantity, discount)</code><br/>
按要求写出以下 5 条 SQL 语句：<br/>
1. 查询那些没有购买过任何商品的顾客的 ID；<br/>
2. 查询购买过价格低于 500 的商品的顾客姓名；<br/>
3. 查询购买了 <code>Product</code> 表中价格最高的商品的顾客姓名；<br/>
4. 对于每一位有购买过商品的顾客，输出其姓名以及该顾客购买所有商品的总数量；<br/>
5. 将所有价格高于 2000 的商品进行打八折处理（价格修改为原来的 80%）。""",
            r"""5 小问精准对应 SQL 五大核心招式：① <code>NOT IN / NOT EXISTS</code> 否定子查询；② 三表连接 + <code>DISTINCT</code> 去重；③ <code>= (SELECT MAX(...))</code> 标量极值子查询；④ 两表连接 + <code>GROUP BY c.CId, c.CName</code> + <code>SUM</code>；⑤ <code>UPDATE ... SET ... WHERE ...</code>！""",
            [
                r"""<strong>第 1 问（没买过任何商品的顾客 ID）</strong>：用 <code>NOT IN</code>（或更稳健的 <code>NOT EXISTS</code>）："""
                + code_block(
                    r"""SELECT CId
FROM Customer
WHERE CId NOT IN (SELECT CId FROM Purchase);
-- 等价稳健写法（推荐）：
-- SELECT c.CId FROM Customer c
-- WHERE NOT EXISTS (SELECT * FROM Purchase p WHERE p.CId = c.CId);"""
                ),
                r"""<strong>第 2 问（买过价格低于 500 的商品的顾客姓名）</strong>：三表等值连接，因同一顾客可能买过多件低于 500 的商品，<strong>必须加 <code>DISTINCT</code> 去重</strong>："""
                + code_block(
                    r"""SELECT DISTINCT c.CName
FROM Customer c, Purchase pu, Product pr
WHERE c.CId = pu.CId AND pu.PId = pr.PId AND pr.price < 500;"""
                ),
                r"""<strong>第 3 问（买了价格最高商品的顾客姓名）</strong>：先用标量子查询求出最高价 <code>SELECT MAX(price) FROM Product</code>，再做三表连接（支持并列最贵的多件商品！）："""
                + code_block(
                    r"""SELECT DISTINCT c.CName
FROM Customer c, Purchase pu, Product pr
WHERE c.CId = pu.CId AND pu.PId = pr.PId
  AND pr.price = (SELECT MAX(price) FROM Product);"""
                ),
                r"""<strong>第 4 问（每位买过商品的顾客姓名及购买总数量）</strong>：内连接自动过滤掉没买过的顾客；<strong>按 <code>c.CId, c.CName</code> 双列分组</strong>既防止同名顾客被错误合并，又严格满足 SQL 分组规范："""
                + code_block(
                    r"""SELECT c.CName, SUM(pu.quantity) AS total_quantity
FROM Customer c, Purchase pu
WHERE c.CId = pu.CId
GROUP BY c.CId, c.CName;"""
                ),
                r"""<strong>第 5 问（高于 2000 的商品打八折）</strong>：别忘了写 <code>WHERE price &gt; 2000</code>，否则全表商品都打折就完蛋了！"""
                + code_block(
                    r"""UPDATE Product
SET price = price * 0.8
WHERE price > 2000;"""
                ),
            ],
            r"""<strong>举一反三变式加练</strong>：如果第 4 问改成“对于<strong>所有顾客</strong>（含没买过任何商品的顾客，其总数量显示为 0）”，该怎么改？→ 把内连接改为 <strong><code>LEFT OUTER JOIN</code></strong> 并用 <code>COALESCE(SUM(pu.quantity), 0)</code>！""",
            tag="2025-2026 试卷第三大题",
        ),
        example(
            "真题演练 3：第 3 章与第 4 章合并必考——建表与完整约束定义（教材例 4-8）",
            r"""创建 <code>section</code> 表，包含属性 <code>course_id</code>、<code>sec_id</code>、<code>semester</code>、<code>year</code>、<code>building</code>、<code>room_number</code>。要求：<br/>
1. <code>(course_id, sec_id, semester, year)</code> 为主码；<br/>
2. <code>semester</code> 只能取 <code>'Fall'</code> 或 <code>'Spring'</code>，<code>year</code> 必须大于 <code>1701</code> 且小于 <code>2100</code>；<br/>
3. <code>(building, room_number)</code> 为外码，参照 <code>classroom(building, room_number)</code>，当删除 <code>classroom</code> 表记录时采取 <code>SET NULL</code> 策略。""",
            r"""审题三大约束：① 4 列复合主码 → 必须放<strong>表级</strong> <code>PRIMARY KEY (...)</code>；② <code>semester</code> 与 <code>year</code> 单列取值范围 → 列级 <code>CHECK (...)</code>；③ 双列复合外码 + 删除置空 → 表级 <code>FOREIGN KEY (...) REFERENCES ... ON DELETE SET NULL</code>！""",
            [
                r"""<strong>标准满分参考 SQL</strong>："""
                + code_block(
                    r"""CREATE TABLE section (
    course_id VARCHAR(8),
    sec_id VARCHAR(8),
    semester VARCHAR(6) CHECK (semester IN ('Fall', 'Spring')),
    year NUMERIC(4,0) CHECK (year > 1701 AND year < 2100),
    building VARCHAR(15),
    room_number VARCHAR(7),
    PRIMARY KEY (course_id, sec_id, semester, year),
    FOREIGN KEY (building, room_number)
        REFERENCES classroom(building, room_number)
        ON DELETE SET NULL
);"""
                ),
            ],
            r"""扣分点核验：① <code>building</code> 和 <code>room_number</code> 不能加 <code>NOT NULL</code>，否则和 <code>ON DELETE SET NULL</code> 冲突！② 多属性主码/外码绝对不能在每列后面各写一个 <code>PRIMARY KEY</code>，必须统一写在表级括号里！""",
            tag="第3+4章合并建表大题",
        ),
        warn(
            "SQL 写题最后检查清单",
            [
                r"""<strong>查 1</strong>：查人名/ID 做多表连接时，是否漏加 <strong><code>DISTINCT</code></strong>？""",
                r"""<strong>查 2</strong>：<code>GROUP BY</code> 是否包含了 <code>SELECT</code> 中所有非聚集列，且加上了主码防重名？""",
                r"""<strong>查 3</strong>：<code>UPDATE / DELETE</code> 是否漏写 <code>WHERE</code>？""",
                r"""<strong>查 4</strong>：复合主码、复合外码是否写成了<strong>表级约束</strong>？字符串值是否加了单引号 <code>'...'</code>？""",
            ],
        ),
        tip(
            "SQL 大题抢分口诀",
            r"""<strong>“没做用 NOT EXISTS，买过连表加去重（DISTINCT）；求最值套标量（MAX/MIN），分组必带主码名；改删切记带 WHERE，复合主外放表级！”</strong>""",
        ),
    ),
]

DB_CH3_SECTIONS = [
    section(
        "db-ch3-ov1",
        "一、考法与范围总览",
        "核心考点",
        table(
            ["章节", "考试范围", "考核题型", "核心考法"],
            [
                [
                    "<strong>第 3 章</strong>",
                    "3.1–3.5",
                    "计算题、选择、<br/>判断、问答",
                    "<strong>1. 写语句：</strong>模式操作（库、表、视图、索引的创建/修改/删除）与数据操作（<code>SELECT</code>、<code>INSERT</code>、<code>DELETE</code>、<code>UPDATE</code>）；<br/><strong>2. 读语句：</strong>解释给定 SQL 的含义；<br/><strong>3. 推结果：</strong>根据给定数据列出 SQL 的执行结果。",
                ],
                [
                    "<strong>第 4 章</strong>",
                    "4.1–4.4<br/>（4.5 不考）",
                    "计算题、选择、<br/>判断、问答",
                    "<strong>1. 概念原理</strong>（选填/问答）：完整性含义、三大完整性的检查与违约处理；<br/><strong>2. SQL 实现</strong>（与第 3 章合并）：在 <code>CREATE TABLE</code> / <code>ALTER TABLE</code> 中定义或删除主码、外码、级联策略及 <code>CHECK</code> 等约束。",
                ],
            ],
        ),
        intuition(
            "本章零基础学习地图：把第 2 章“三大完整性理论”，落地成 SQL 的四大硬约束武器！",
            [
                r"""第 4 章《数据库完整性》（考 4.1–4.4，<strong>4.5 断言不考</strong>）和第 2 章 2.2 节是亲兄弟——第 2 章讲“道理”，第 4 章教你怎么用 SQL 语句（<code>PRIMARY KEY</code>、<code>FOREIGN KEY ... ON DELETE/UPDATE ...</code>、<code>NOT NULL</code>、<code>UNIQUE</code>、<code>CHECK</code>）把道理变成数据库里铁打的防线！""",
            ],
        ),
        diagram(
            "第 4 章《数据库完整性》SQL 落地全景图（4.1–4.4）",
            r"""                  数据库完整性（数据的【正确性】+【相容性】）
       ┌───────────────────────────────┼───────────────────────────────┐
       ▼ 4.2 实体完整性                 ▼ 4.3 参照完整性                ▼ 4.4 用户自定义完整性
  PRIMARY KEY (主码)               FOREIGN KEY ... REFERENCES       • NOT NULL (非空)
  • 单列: 列级或表级                • 子表插/改违约 → 一律拒绝!       • UNIQUE (唯一,允许NULL,可多个!)
  • 复合主码: 必须表级!             • 父表删/改(ON DELETE/UPDATE):   • CHECK (列级单列 / 表级多列元组约束)
  • 违约: 拒绝 (空或重复均拒)          - RESTRICT / NO ACTION (默认) • 违约: 拒绝
                                     - CASCADE (级联删/改)
                                     - SET NULL / SET DEFAULT""",
            "提示：记住【完整性约束命名子句 CONSTRAINT 约束名】语法，方便后续用 ALTER TABLE ... DROP CONSTRAINT 精准删除！",
        ),
    ),
    section(
        "db-ch3-s3",
        "三、第 4 章《数据库完整性》核心知识点",
        "4.1–4.4（4.5 不考）",
        intuition(
            "战德臣式生活类比：“建表时就把违约条款写进合同（DDL 约束），比事后到处写 if 校验省心一万倍！”",
            [
                r"""如果没有数据库完整性机制，每个前端程序员、后端程序员、数据分析脚本在往表里插数据前，都得自己手写一堆 <code>if (age &lt; 0) throw Error</code>——只要有一个脚本忘写了，脏数据就会溜进数据库！""",
                r"""由 <strong>DBMS 统一在表模式层面定义、自动检查并执行违约处理</strong>，相当于把法律刻进数据库底座：不管谁通过什么程序来插改数据，敢违规一律当场拦截或按约定级联善后！""",
            ],
        ),
        principle(
            "核心概念全解（4.1 概述、4.2 实体、4.3 参照、4.4 用户自定义完整性）",
            [
                r"""<strong>1、完整性概述（4.1）</strong>：<br/>
• <strong>精确定义</strong>：数据的<strong>正确性</strong>（符合现实世界语义，如年龄不能为负）和<strong>相容性</strong>（同一实体在不同表中的数据一致不矛盾，如出货量不超过库存）；<br/>
• <strong>DBMS 维护完整性的三大功能</strong>：① 提供定义完整性约束条件的机制；② 提供完整性检查的方法；③ 进行违约处理；<br/>
• <strong>三种分类维度</strong>：按对象分（<strong>实体、参照、用户自定义</strong>）；按范围分（<strong>列级、元组、表级</strong>）；按状态分（<strong>静态约束</strong>［限制某时刻数据取值］、<strong>动态约束</strong>［限制状态变迁规则，如工资只能上调］）。""",
                r"""<strong>2、实体完整性（4.2）</strong>：<br/>
• <strong>SQL 定义</strong>：用 <code>PRIMARY KEY</code> 定义主码。单属性主码既可定义为<strong>列级约束</strong>，也可定义为<strong>表级约束</strong>；<strong>多属性复合主码必须定义为表级约束！</strong><br/>
• <strong>检查与违约处理</strong>：插入或修改主码时，检查主码各个属性<strong>是否为空</strong>，以及主码组合<strong>是否唯一</strong>（DBMS 自动在主码上建<strong>唯一索引</strong>以加速查重，不用全表扫描！）；任一不满足即<strong>直接拒绝</strong>！""",
                r"""<strong>3、参照完整性（4.3，高频大题考点！）</strong>：<br/>
• <strong>SQL 定义</strong>：通过 <code>FOREIGN KEY (列名...) REFERENCES 被参照表(列名...) [ON DELETE 策略] [ON UPDATE 策略]</code> 定义外码（多属性复合外码必须表级定义，且<strong>被参照列在父表中必须先建有主码或唯一性约束/索引</strong>！）。<br/>
• <strong>违约处理规则</strong>：<strong>子表（参照表）</strong>插入元组或修改外码值违约时，<strong>一律拒绝</strong>；<strong>父表（被参照表）</strong>删除元组（<code>ON DELETE</code>）或修改主码值（<code>ON UPDATE</code>）导致子表外码失配时，按 4 种显式关键字策略处理（见下表）！""",
                r"""<strong>4、用户自定义完整性（4.4）</strong>：<br/>
• <strong>非空约束</strong>：<code>NOT NULL</code>（只能定义在列级）；<br/>
• <strong>唯一性约束</strong>：<code>UNIQUE</code>（可列级或表级，自动建唯一索引）。<strong>超高频对比：<code>UNIQUE</code> vs <code>PRIMARY KEY</code> 的 3 大区别</strong>：① <strong><code>UNIQUE</code> 允许取空值 <code>NULL</code></strong>，而 <code>PRIMARY KEY</code> 严禁 <code>NULL</code>；② <strong>一张表可以建多个 <code>UNIQUE</code></strong>，但只能有 <strong>1 个</strong> <code>PRIMARY KEY</code>；③ <code>PRIMARY KEY</code> 是实体的唯一主标识，<code>UNIQUE</code> 用于候选码或其他防重列（如手机号、邮箱）；<br/>
• <strong><code>CHECK</code> 约束</strong>：列级 <code>CHECK</code> 限定单列取值（如 <code>CHECK (sex IN ('男', '女'))</code>）；<strong>表级（元组级）<code>CHECK</code></strong> 限定同一行中<strong>多个不同属性之间</strong>的相互约束（如 <code>CHECK (sex = '女' OR sname NOT LIKE 'Ms.%')</code>、<code>CHECK (end_time &gt;= start_time)</code>）！<br/>
• <strong>命名约束与修改删除</strong>：用 <code>CONSTRAINT 约束名 约束定义</code> 命名约束，后续可用 <code>ALTER TABLE 表名 ADD CONSTRAINT ...</code> / <code>DROP CONSTRAINT 约束名</code> 动态维护！""",
            ],
        ),
        table(
            ["参照违约关键字策略", "触发时机（父表删/改）", "违约处理具体行为", "前置条件 / 备注"],
            [
                ["<code>RESTRICT</code> / <code>NO ACTION</code>", "<code>ON DELETE</code> / <code>ON UPDATE</code>", "若父表该行仍被子表外码引用，则<strong>拒绝</strong>删除或修改操作", "<strong>默认策略！</strong>（不写即默认拒绝）"],
                ["<code>CASCADE</code>", "<code>ON DELETE</code> / <code>ON UPDATE</code>", "<strong>级联</strong>删除或同步修改子表中所有引用该行的对应记录", "联动维护一致性"],
                ["<code>SET NULL</code>", "<code>ON DELETE</code> / <code>ON UPDATE</code>", "将子表对应行的外码字段全部设为 <code>NULL</code>", "子表外码列<strong>必须允许为 NULL</strong>（不能是主码！）"],
                ["<code>SET DEFAULT</code>", "<code>ON DELETE</code> / <code>ON UPDATE</code>", "将子表对应行的外码字段设为预先定义的<strong>默认值</strong>", "该列需有 <code>DEFAULT</code> 值且在父表合法"],
            ],
        ),
        derivation(
            "实战细节推演：列级 CHECK 与表级（元组级）CHECK 什么时候绝不能混用？",
            [
                r"""如果约束只涉及<strong>单个字段</strong>（如 <code>age INT CHECK (age &gt;= 0 AND age &lt;= 150)</code>），写在列级和表级效果相同。""",
                r"""但如果约束涉及<strong>同一行中两个及以上字段的联动关系</strong>（如要求订单表的 <code>ship_date &gt;= order_date</code>，或要求“男性员工工资不低于 5000”），在标准 SQL 中<strong>必须写成表级（元组级）<code>CHECK</code> 约束</strong>——因为修改其中任意一列都可能触犯该规则，DBMS 必须在整行提交时联合检查两列！""",
            ],
        ),
        example(
            "第 4 章综合建表与改表约束演练（涵盖主码、外码级联、UNIQUE、元组 CHECK 与命名约束）",
            r"""某高校教务系统已有系部表 <code>Dept(Dno, Dname)</code>（<code>Dno</code> 为主码），现要求编写 SQL 创建教师表 <code>Teacher</code> 并随后追加约束：<br/>
（1）建表 <code>Teacher(Tno, Tname, Email, Gender, HireDate, LeaveDate, Salary, Dno)</code>，要求：① <code>Tno</code> 为主码；② <code>Tname</code> 非空；③ <code>Email</code> 唯一但允许为空；④ <code>Gender</code> 只能取 <code>'男'</code> 或 <code>'女'</code>；⑤ 离职日期 <code>LeaveDate</code> 若非空必须晚于或等于入职日期 <code>HireDate</code>（元组级约束，命名 <code>ck_dates</code>）；⑥ <code>Dno</code> 为外码参照 <code>Dept(Dno)</code>，当 <code>Dept</code> 删除系部时将教师 <code>Dno</code> 置空，修改系部号时级联更新；<br/>
（2）写出 <code>ALTER TABLE</code> 语句：先为 <code>Teacher</code> 表增加薪资约束 <code>ck_sal</code>（要求 <code>Salary &gt;= 3000</code>），再演示如何删除名为 <code>ck_dates</code> 的约束。""",
            r"""逐条把业务需求翻译成列级/表级 SQL 关键字：单列主码/非空/唯一/单列 CHECK 放列级，跨列日期比较放表级 <code>CONSTRAINT ck_dates CHECK(...)</code>，外码同时写全 <code>ON DELETE SET NULL ON UPDATE CASCADE</code>！""",
            [
                r"""<strong>（1）<code>CREATE TABLE Teacher</code> 完整满分 SQL</strong>："""
                + code_block(
                    r"""CREATE TABLE Teacher (
    Tno CHAR(8) PRIMARY KEY,
    Tname VARCHAR(20) NOT NULL,
    Email VARCHAR(50) UNIQUE,
    Gender CHAR(2) CHECK (Gender IN ('男', '女')),
    HireDate DATE NOT NULL,
    LeaveDate DATE,
    Salary NUMERIC(10, 2),
    Dno CHAR(4),
    CONSTRAINT ck_dates CHECK (LeaveDate IS NULL OR LeaveDate >= HireDate),
    FOREIGN KEY (Dno) REFERENCES Dept(Dno)
        ON DELETE SET NULL
        ON UPDATE CASCADE
);"""
                ),
                r"""<strong>（2）用 <code>ALTER TABLE</code> 新增与删除约束</strong>："""
                + code_block(
                    r"""ALTER TABLE Teacher
    ADD CONSTRAINT ck_sal CHECK (Salary >= 3000);

ALTER TABLE Teacher
    DROP CONSTRAINT ck_dates;"""
                ),
            ],
            r"""核验亮点：注意 <code>ck_dates</code> 中专门写了 <code>LeaveDate IS NULL OR LeaveDate &gt;= HireDate</code>，在职教师 <code>LeaveDate</code> 为 <code>NULL</code> 时也能顺利通过检查！另外确认 <code>Dno</code> 没有写 <code>NOT NULL</code>，与 <code>ON DELETE SET NULL</code> 完美兼容！""",
            tag="DDL 约束实战大题",
        ),
        warn(
            "第 4 章高频客观题避坑",
            [
                r"""<strong>坑 1（<code>UNIQUE</code> 与 <code>PRIMARY KEY</code> 区别）</strong>：<code>UNIQUE</code> <strong>允许取 <code>NULL</code></strong>，且一张表可以建<strong>多个</strong> <code>UNIQUE</code> 约束；<code>PRIMARY KEY</code> 绝不允许 <code>NULL</code> 且全表唯一！""",
                r"""<strong>坑 2（默认参照违约策略）</strong>：写外码时不加 <code>ON DELETE</code> 子句，默认执行的是 <strong><code>RESTRICT / NO ACTION</code>（拒绝）</strong>，绝不是级联删除！""",
                r"""<strong>坑 3（复合主码写法错误）</strong>：<code>CREATE TABLE SC(Sno CHAR(8) PRIMARY KEY, Cno CHAR(4) PRIMARY KEY);</code> 会<strong>直接语法报错</strong>！复合主码必须写成表级 <code>PRIMARY KEY (Sno, Cno)</code>！""",
            ],
        ),
        tip(
            "名师速记口诀",
            r"""<strong>“实体主码非空唯，复合必放表级尾；参照默认拒（RESTRICT），级联（CASCADE）置空（SET NULL）任你配；UNIQUE 允空可建多，跨列联动表级 CHECK！”</strong>""",
        ),
    ),
]
