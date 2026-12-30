# -*- coding: utf-8 -*-
"""数据库原理（王珊/萨师煊版 + 哈工大战德臣 MOOC）第 8 章（ch=7）：数据库编程。"""

from __future__ import annotations

from .builder import (
    code_block,
    derivation,
    diagram,
    example,
    intuition,
    p,
    principle,
    section,
    table,
    tip,
    ul,
    warn,
)

DB_CH7_SECTIONS = [
    section(
        "db-ch7-s1",
        "本章考试地位与考纲定位",
        "考情总览",
        intuition(
            r"零基础视角：标准 SQL 只能一句句查改表，为什么还需要“数据库编程”？",
            [
                p(
                    r"<strong>考试地位：</strong>第 8 章通常不单独设 10 分大题（四大主观大题由第 2–3 章、第 6 章、第 7 章、第 11 章瓜分），却是<strong>选择题、判断题、填空题和简答题的超级高频区</strong>，且偶尔在综合题里要求写出一段触发器或存储过程！"
                ),
                p(
                    r"标准 SQL 是“声明式集合语言”——你只能说“帮我查出所有成绩大于 90 的同学”，却没法写 <code>if/else</code> 分支、<code>while</code> 循环、异常捕获，也没法直接和 Java/Python 网页交互！第 8 章正是打通<strong>“在数据库内部写过程化程序（存储过程/函数/触发器）”</strong>与<strong>“在外部宿主语言里调用数据库（嵌入式 SQL / ODBC / JDBC）”</strong>两座桥梁！"
                ),
            ],
        ),
        diagram(
            "第 8 章《数据库编程》四大知识板块全景图",
            r"""  ┌────────────────────────── 数据库内部编程 (服务端) ──────────────────────────┐
  │  8.1 SQL 编程基础 (变量、IF/CASE/WHILE 流程控制、游标四步曲)                 │
  │  8.2 存储过程 (CALL 调用、IN/OUT/INOUT) vs 存储函数 (RETURN 标量、表达式调用) │
  │  8.3 触发器 (BEFORE/AFTER + INSERT/UPDATE/DELETE + NEW/OLD 虚拟表)           │
  └─────────────────────────────────────────────────────────────────────────────┘
  ┌────────────────────────── 应用程序接口 (客户端) ────────────────────────────┐
  │  8.4 嵌入式 SQL (预编译 EXEC SQL + 主变量 :var + 指示变量 + SQLCA/SQLCODE)   │
  │      ODBC (C 接口、跨数据库)  vs  JDBC (Java 接口、跨平台且跨数据库)          │
  └─────────────────────────────────────────────────────────────────────────────┘""",
            "复习抓大放小：重点吃透【存储过程 vs 函数对比表】【触发器 NEW/OLD 矩阵】【游标四步曲】【嵌入式 SQL 阻抗失配与 SQLCODE=0】！",
        ),
    ),
    section(
        "db-ch7-s2",
        "一、8.1 SQL 编程基础（变量、流程控制与游标四步曲）",
        "以 MySQL 为例",
        intuition(
            r"零基础直觉：为什么 SQL 查询返回一整张表，却必须发明“游标（Cursor）”一行一行慢慢读？",
            [
                p(
                    r"想象数据库是一台一次性倾倒出 1000 个苹果（<strong>面向集合</strong>）的卡车，而过程化程序变量（如 <code>v_score</code>）是一只每次只能握住 1 个苹果（<strong>面向单条记录</strong>）的小手！直接把一车苹果倒进小手里肯定溢出——这就是数据库界著名的<strong>“阻抗失配（Impedance Mismatch）”</strong>！<strong>游标（Cursor）</strong>就是卡车和手之间的传送带，让你用 <code>FETCH</code> 每次稳稳接住 1 行记录逐条处理！"
                ),
            ],
        ),
        principle(
            "一、SQL 过程化扩展、变量分类与控制流语法精要（MySQL 体系）",
            [
                p(
                    r"各大主流 DBMS 对标准 SQL 的过程化扩展名称（高频选择）：Oracle 叫 <strong>PL/SQL</strong>，SQL Server 叫 <strong>Transact-SQL（T-SQL）</strong>，MySQL 使用标准 <strong>SQL/PSM 风格</strong>过程化语句。"
                ),
                table(
                    ["变量类型", "声明 / 赋值语法（MySQL）", "作用域与高频考点"],
                    [
                        [
                            r"<strong>局部变量</strong>（存储程序内部）",
                            r"<code>DECLARE var_name TYPE [DEFAULT val];</code><br>赋值：<code>SET var = expr;</code> 或 <code>SELECT col INTO var FROM ...</code>",
                            r"仅在 <code>BEGIN...END</code> 语句块内有效，未赋默认值时为 <strong><code>NULL</code></strong>；<strong>必须声明在代码块最开头</strong>（在所有可执行语句和游标之前）！",
                        ],
                        [
                            r"<strong>会话用户变量</strong>",
                            r"<code>SET @x = 10;</code> 或 <code>SELECT @x := col ...</code>",
                            r"以 <strong><code>@</code></strong> 开头以区分列名；对当前客户端整个连接会话有效，无需提前 <code>DECLARE</code>",
                        ],
                        [
                            r"<strong>系统变量</strong>",
                            r"<code>@@GLOBAL.var</code>（全局） / <code>@@SESSION.var</code>（会话）",
                            r"全局影响整个服务器（修改需特权）；会话仅影响当前连接（初值复制自全局）",
                        ],
                    ],
                ),
                p(
                    r"<strong>三大类流程控制语句：</strong><br>• <strong>分支：</strong><code>IF ... THEN ... ELSEIF ... THEN ... ELSE ... END IF;</code> 与 <code>CASE ... WHEN ... THEN ... END CASE;</code>；<br>• <strong>三种循环（注意退出条件差异！）：</strong><br>  ① <code>WHILE 条件 DO ... END WHILE;</code>（<strong>先判后做</strong>，条件为真才循环）；<br>  ② <code>REPEAT ... UNTIL 条件 END REPEAT;</code>（<strong>先做后判</strong>，至少执行一次，<strong>条件为真时退出</strong>！）；<br>  ③ <code>LOOP ... END LOOP;</code>（无条件死循环，靠 <code>LEAVE 标签</code> 跳出、<code>ITERATE 标签</code> 跳过本次继续下次）！"
                ),
            ],
        ),
        derivation(
            "游标（Cursor）标准四步曲与“防死循环结束标志”固定模板",
            [
                r"<strong>第 1 步（声明游标 <code>DECLARE</code>）：</strong>将游标名与一条 <code>SELECT</code> 查询绑定（此时尚未真正执行查询！）：<code>DECLARE cur_stu CURSOR FOR SELECT sno, grade FROM sc;</code>",
                r"<strong>第 2 步（声明结束处理器 <code>HANDLER</code>）：</strong>在 MySQL 中，游标读到末尾再 <code>FETCH</code> 会触发 <code>NOT FOUND</code> 条件，必须绑定标志位：<code>DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = 1;</code>",
                r"<strong>第 3 步（打开游标 <code>OPEN</code>）：</strong>执行查询并把结果集装入内存缓冲区，指针停在第一行之前：<code>OPEN cur_stu;</code>",
                r"<strong>第 4 步（循环提取 <code>FETCH</code> 并最终关闭 <code>CLOSE</code>）：</strong>在循环里执行 <code>FETCH cur_stu INTO v_sno, v_grade;</code> 把当前行送入变量，先判 <code>IF done = 1 THEN LEAVE ...</code> 再处理数据；结束后务必 <code>CLOSE cur_stu;</code> 释放内存资源！",
            ],
        ),
        example(
            "经典例题：用游标 + LOOP 循环统计及格人数（MySQL 标准写法与避坑演示）",
            r"写出在存储过程中使用游标遍历 <code>sc(sno, cno, grade)</code> 表、统计某门课程 <code>p_cno</code> 及格（<code>grade >= 60</code>）人数的核心片段，并指出 <code>DECLARE</code> 语句的法定先后顺序。",
            r"死守游标四步曲：<strong>DECLARE（变量 → 游标 → HANDLER，顺序不能乱！）→ OPEN → LOOP + FETCH + 判 done → CLOSE</strong>！",
            [
                code_block(
                    """DECLARE v_grade INT;
DECLARE done INT DEFAULT 0;
DECLARE cur_g CURSOR FOR SELECT grade FROM sc WHERE cno = p_cno;
DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = 1;

SET out_cnt = 0;
OPEN cur_g;
read_loop: LOOP
    FETCH cur_g INTO v_grade;
    IF done = 1 THEN
        LEAVE read_loop;      -- 必须在 FETCH 之后立刻判断，防止最后一行被重复统计一次！
    END IF;
    IF v_grade >= 60 THEN
        SET out_cnt = out_cnt + 1;
    END IF;
END LOOP;
CLOSE cur_g;""",
                    "MySQL 游标四步曲标准模板",
                ),
                r"<strong>逐行核查关键顺序：</strong>MySQL 语法严格强制 <code>DECLARE</code> 声明顺序必须是：<strong>① 普通局部变量 → ② 游标（CURSOR）→ ③ 异常/结束处理器（HANDLER）</strong>，颠倒顺序直接报编译语法错误！",
            ],
            r"注意 <code>IF done = 1 THEN LEAVE read_loop;</code> 绝不能写在 <code>FETCH</code> 之前！如果写在 <code>FETCH</code> 之前，当最后一行刚读完时 <code>done</code> 还是 0，下一轮再 <code>FETCH</code> 失败时 <code>v_grade</code> 保留着上一行的旧值，会导致最后一行被多统计一次！",
            tag="游标标准写法",
        ),
        warn(
            "SQL 编程基础三大高频考坑",
            [
                r"<strong><code>DELIMITER //</code> 定界符作用（必考！）：</strong>客户端默认遇到分号 <code>;</code> 就把命令发给服务器执行；写存储过程/触发器内部包含很多分号，必须先用 <code>DELIMITER //</code> 临时改结束符，定义完后再改回 <code>DELIMITER ;</code>！",
                r"<strong><code>REPEAT ... UNTIL</code> 是条件为真退出，<code>WHILE</code> 是条件为真继续：</strong>正好相反！不要混淆！",
                r"<strong>游标是只读、单向（向后滚动）且不可跳跃的（MySQL 默认）：</strong>处理完一定要 <code>CLOSE</code> 释放服务器内存。",
            ],
        ),
        tip(
            "速记口诀",
            r"<strong>“游标解阻抗，四步不能忘：声明、打开、提取、关闭（变→游→处定顺序）；FETCH 后立判 done，防止末行算两遍！”</strong>",
        ),
    ),
    section(
        "db-ch7-s3",
        "二、8.2 存储过程与存储函数（核心对比与实战）",
        "高频考点",
        intuition(
            r"零基础直觉：为什么不把所有 SQL 全写在 Java/Python 后端里，反而要把一段代码直接存进数据库里跑？",
            [
                p(
                    r"设想一次“月末结账”需要连续查 10 张表、算汇总再写回 3 张表。如果代码在客户端，数据要通过网络来回跑 13 趟，又慢又暴露底层表结构；把它封装成<strong>存储过程（Stored Procedure）</strong>或<strong>存储函数（Stored Function）</strong>提前编译存在数据库服务器内部，客户端只需发一句 <code>CALL settle_month();</code>，<strong>一次网络往返、预编译高速执行、代码复用且屏蔽底层表权限</strong>！"
                ),
            ],
        ),
        principle(
            "一、存储过程 vs 存储函数全维度对比表（期末选择/判断/简答头号常客！）",
            [
                table(
                    ["对比维度", "存储过程（Stored Procedure）", "存储函数（Stored Function）"],
                    [
                        [
                            r"创建关键词",
                            r"<code>CREATE PROCEDURE proc_name(...)</code>",
                            r"<code>CREATE FUNCTION func_name(...) RETURNS 数据类型</code>",
                        ],
                        [
                            r"<strong>参数模式（极高频！）</strong>",
                            r"支持 <strong><code>IN</code>（默认输入）、<code>OUT</code>（输出）、<code>INOUT</code>（输入输出）</strong>三种模式！",
                            r"<strong>只能有输入参数</strong>（且不能写 <code>IN/OUT/INOUT</code> 关键字！）",
                        ],
                        [
                            r"<strong>返回值机制</strong>",
                            r"<strong>无 <code>RETURN</code> 返回值</strong>（靠多个 <code>OUT/INOUT</code> 参数带回 0 个、1 个或多个值，也可直接返回查询结果集！）",
                            r"<strong>必须有且仅有 1 个标量返回值</strong>（头部声明 <code>RETURNS type</code>，体内必须执行 <code>RETURN expr;</code>！）",
                        ],
                        [
                            r"<strong>调用方式（必考！）</strong>",
                            r"必须用独立语句 <strong><code>CALL proc_name(...);</code></strong> 调用，<strong>不能</strong>嵌在 <code>SELECT</code> / <code>WHERE</code> 表达式里！",
                            r"像内置函数一样直接嵌入 SQL 表达式调用（如 <code>SELECT func_name(sno) FROM student;</code>）！",
                        ],
                        [
                            r"<strong>事务控制能力</strong>",
                            r"内部允许包含 <code>COMMIT / ROLLBACK</code> 等事务控制语句",
                            r"内部一般<strong>不允许</strong>显式提交或回滚事务（防破坏外层 SQL 原子性）",
                        ],
                        [
                            r"管理命令",
                            r"<code>DROP PROCEDURE [IF EXISTS] p;</code> / <code>SHOW PROCEDURE STATUS;</code>",
                            r"<code>DROP FUNCTION [IF EXISTS] f;</code> / <code>SHOW FUNCTION STATUS;</code>",
                        ],
                    ],
                ),
            ],
        ),
        derivation(
            "IN / OUT / INOUT 三种参数传递语义剖析",
            [
                r"<strong><code>IN</code>（默认，值传入）：</strong>调用者把值传给过程内部使用；过程内部就算修改了这个参数，<strong>外部实参不受影响</strong>（相当于值传递）。",
                r"<strong><code>OUT</code>（只输出）：</strong>进入过程时该参数初值为 <code>NULL</code>（不接收外部原值），过程内部给它赋值后，<strong>把结果带回给外部会话变量</strong>（调用时必须传变量如 <code>@cnt</code>，不能传常量！）。",
                r"<strong><code>INOUT</code>（双向传）：</strong>既把外部变量当前值带进来参与运算，又把修改后的新值带回外部变量（同样必须传变量如 <code>@val</code>！）。",
            ],
        ),
        example(
            "经典例题：编写带 IN/OUT 参数的存储过程 vs 返回标量的存储函数（教材习题 8-1 同款）",
            r"在 <code>teaching</code> 数据库中有选课表 <code>takes(ID, course_id, grade)</code>。<br>（1）编写一个存储过程 <code>sp_stu_stat</code>：输入学生学号 <code>p_id</code>（IN），通过两个输出参数返回该生的选课门数 <code>p_cnt</code>（OUT）和平均分 <code>p_avg</code>（OUT），并写出调用语句；<br>（2）编写一个存储函数 <code>fn_grade_level</code>：输入百分制成绩 <code>score</code>，返回等级字符串（<code>>=90</code> 返回 <code>'优秀'</code>，<code>>=60</code> 返回 <code>'及格'</code>，否则返回 <code>'不及格'</code>），并写出在 <code>SELECT</code> 中调用它的语句。",
            r"记清两者最显眼的骨架差异：过程用 <code>CREATE PROCEDURE ... IN/OUT</code> + <code>CALL</code>；函数用 <code>CREATE FUNCTION ... RETURNS</code> + <code>RETURN</code> + <code>SELECT</code>！",
            [
                code_block(
                    """DELIMITER //
-- (1) 存储过程：返回多个统计结果
CREATE PROCEDURE sp_stu_stat(
    IN  p_id  VARCHAR(10),
    OUT p_cnt INT,
    OUT p_avg DECIMAL(5,2)
)
BEGIN
    SELECT COUNT(*), AVG(grade)
      INTO p_cnt, p_avg
      FROM takes
     WHERE ID = p_id;
END //

-- (2) 存储函数：返回单个等级标量
CREATE FUNCTION fn_grade_level(score INT)
RETURNS VARCHAR(10)
DETERMINISTIC
BEGIN
    IF score >= 90 THEN RETURN '优秀';
    ELSEIF score >= 60 THEN RETURN '及格';
    ELSE RETURN '不及格';
    END IF;
END //
DELIMITER ;

-- 调用方式对比：
CALL sp_stu_stat('2025001', @cnt, @avg);
SELECT @cnt AS 选课数, @avg AS 平均分;

SELECT ID, course_id, grade, fn_grade_level(grade) AS 等级 FROM takes;""",
                    "存储过程与存储函数完整对照代码",
                ),
            ],
            r"核验语法细节：存储函数头部的关键字是复数 <strong><code>RETURNS</code></strong>（声明返回类型），函数体内部返回语句是单数 <strong><code>RETURN</code></strong>（返回具体值），一字之差经常在填空和改错里考！",
            tag="过程 vs 函数编程",
        ),
        warn(
            "存储过程与函数两大高频判断题陷阱",
            [
                r"<strong>陷阱 1（试卷原题！）：</strong>“MySQL 存储过程或存储函数只能使用 <code>CALL</code> 语句来调用”——<strong>大错！</strong>只有<strong>存储过程</strong>使用 <code>CALL</code> 调用，<strong>存储函数</strong>是在 SQL 表达式（如 <code>SELECT</code>）里直接调用的！",
                r"<strong>陷阱 2：</strong>“存储过程可以有多个 <code>OUT</code> 参数，但不能有 <code>RETURN</code> 返回值；存储函数必须有 <code>RETURN</code> 且不能有 <code>OUT</code> 参数”——<strong>正确！</strong>",
            ],
        ),
        tip(
            "速记口诀",
            r"<strong>“过程用 CALL 没 RETURN，三参 IN/OUT/INOUT 随便传；函数 RETURNS 加 RETURN，只能入参嵌 SELECT！”</strong>",
        ),
    ),
    section(
        "db-ch7-s4",
        "三、8.3 触发器（BEFORE / AFTER 与 NEW / OLD 虚拟表）",
        "高频考点",
        intuition(
            r"零基础直觉：触发器和存储过程有什么区别？一句话：存储过程是“你喊它才干活”，触发器是“埋在表上的隐形地雷，一碰就自动引爆”！",
            [
                p(
                    r"很多业务规则单靠 <code>CHECK</code> 或外键写不出来——比如“每当给学生插入一条新选课成绩时，自动帮学生表的已修总学分加上这门课的学分”“每当修改员工工资时，禁止降薪并把前后工资自动记进审计日志表”！<strong>触发器（Trigger）</strong>就像给表装上自动感应门：它<strong>永远依附于某一张基本表</strong>，一旦表上发生 <code>INSERT</code>、<code>UPDATE</code> 或 <code>DELETE</code> 事件，DBMS <strong>自动隐式激活执行</strong>，用户根本不能用 <code>CALL</code> 手动调用它！"
                ),
            ],
        ),
        principle(
            "一、触发器四大要素与 NEW / OLD 虚拟表可用性矩阵（必背！）",
            [
                ul(
                    [
                        r"<strong>1. 触发事件（Event）：</strong><code>INSERT</code>、<code>UPDATE</code>、<code>DELETE</code>（<strong>注意：<code>SELECT</code> 查询绝不会激活触发器！</strong>）。",
                        r"<strong>2. 触发时机（Timing）：</strong><code>BEFORE</code>（数据写入前触发，常用于<strong>数据校验或现场篡改 <code>NEW.col</code> 的值</strong>！） vs <code>AFTER</code>（数据成功写入后触发，常用于<strong>联动更新其他表或记录审计日志</strong>！）。",
                        r"<strong>3. 触发粒度（Granularity）：</strong><strong>行级触发器</strong>（<code>FOR EACH ROW</code>，改 10 行触发 10 次，MySQL 仅支持行级！） vs <strong>语句级触发器</strong>（<code>FOR EACH STATEMENT</code>，一条语句哪怕改 100 行也只触发 1 次）。",
                        r"<strong>4. 关键限制：</strong>触发器只能建在<strong>永久基本表</strong>上，不能建在视图（View）或临时表上！",
                    ]
                ),
                table(
                    ["触发事件", "<code>NEW</code> 虚拟表（代表新数据行）", "<code>OLD</code> 虚拟表（代表旧数据行）", "常见实战用途"],
                    [
                        [
                            r"<strong><code>INSERT</code></strong>",
                            r"<strong>可用</strong>（正在插入的新行；<code>BEFORE</code> 中可修改 <code>SET NEW.col=...</code>）",
                            r"<strong>不可用</strong>（插入前原本没有行！）",
                            r"自动校验/填充默认值、同步增加汇总表计数",
                        ],
                        [
                            r"<strong><code>DELETE</code></strong>",
                            r"<strong>不可用</strong>（删完就没有新行了！）",
                            r"<strong>可用</strong>（被删除的旧行，<strong>只读不可改</strong>）",
                            r"模拟外键 <code>ON DELETE CASCADE</code>、写入删除回收站/日志",
                        ],
                        [
                            r"<strong><code>UPDATE</code></strong>",
                            r"<strong>可用</strong>（修改后的新行；<code>BEFORE</code> 中可改）",
                            r"<strong>可用</strong>（修改前的旧行，<strong>只读不可改</strong>）",
                            r"对比 <code>NEW.sal < OLD.sal</code> 禁止降薪、差额更新汇总表！",
                        ],
                    ],
                ),
            ],
        ),
        derivation(
            "BEFORE vs AFTER 的黄金选择逻辑 & 触发器实现自定义外键级联删除",
            [
                r"<strong>什么时候选 <code>BEFORE</code>？</strong>当你要<strong>“拦截非法数据”</strong>或<strong>“修改即将入库的字段值（<code>SET NEW.col = ...</code>）”</strong>时，必须在真正落盘前动手 → 选 <strong><code>BEFORE</code></strong>！（若在 <code>AFTER</code> 里写 <code>SET NEW.col = ...</code> 会直接报错，因为行已经写进去了！）",
                r"<strong>什么时候选 <code>AFTER</code>？</strong>当你要确保本表主操作已经通过了所有主码/唯一性/非空约束<strong>真正成功之后</strong>，再去同步更新另一张统计表或写审计日志 → 选 <strong><code>AFTER</code></strong>（避免主操作失败却误写了联动表）。",
                r"<strong>在触发器里主动拒绝对表修改（MySQL 标准写法）：</strong>用 <code>SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = '禁止降薪！';</code> 抛出自定义错误，整条触发语句连同触发器效果一起回滚！",
            ],
        ),
        example(
            "经典例题：用触发器实现外键 ON DELETE CASCADE 与选课学分同步更新（教材习题 8-2 / 8-4）",
            r"（1）表 <code>s(a, b, c)</code> 主码为 <code>a</code>，表 <code>r(d, e, f, a)</code> 主码为 <code>d</code>，其中 <code>r.a</code> 参照 <code>s.a</code>。请编写 MySQL 触发器 <code>trg_s_del_cascade</code>，在删除 <code>s</code> 中记录时自动级联删除 <code>r</code> 中所有引用它的元组。<br>（2）选课表 <code>takes(ID, course_id, grade)</code>、课程表 <code>course(course_id, credits)</code>、学生学分统计表 <code>stu_credit(ID, total_credits)</code>。写出在 <code>takes</code> 上插入一条及格成绩（<code>grade >= 60</code>）时自动累加 <code>stu_credit.total_credits</code> 的触发器。",
            r"第（1）问删父表 <code>s</code> 用 <code>OLD.a</code> 定位子表 <code>r</code> 的相关行；第（2）问插新记录用 <code>AFTER INSERT</code> 读取 <code>NEW.ID, NEW.course_id, NEW.grade</code>，先查出该课学分再更新统计表！",
            [
                code_block(
                    """DELIMITER //
-- (1) 用触发器模拟 ON DELETE CASCADE
CREATE TRIGGER trg_s_del_cascade
AFTER DELETE ON s
FOR EACH ROW
BEGIN
    DELETE FROM r WHERE a = OLD.a;
END //

-- (2) 插入及格选课记录后自动累加学生总学分
CREATE TRIGGER trg_takes_add_credit
AFTER INSERT ON takes
FOR EACH ROW
BEGIN
    DECLARE v_cred INT DEFAULT 0;
    IF NEW.grade >= 60 THEN
        SELECT credits INTO v_cred
          FROM course
         WHERE course_id = NEW.course_id;
        UPDATE stu_credit
           SET total_credits = total_credits + v_cred
         WHERE ID = NEW.ID;
    END IF;
END //
DELIMITER ;""",
                    "两道经典教材触发器实战代码",
                ),
            ],
            r"思考扩展：如果学生在 <code>takes</code> 表里的成绩被 <code>UPDATE</code> 从 55 分（不及格）改成了 75 分（及格），应该怎么判断？在 <code>AFTER UPDATE ON takes</code> 触发器里同时利用 <code>OLD.grade</code> 和 <code>NEW.grade</code>：<code>IF OLD.grade < 60 AND NEW.grade >= 60 THEN ...</code> 补加学分！",
            tag="教材经典编程题",
        ),
        warn(
            "触发器四大高频考试陷阱",
            [
                r"<strong>陷阱 1（真题原题！）：</strong>“触发器在数据库空闲时自动执行”——<strong>绝对错误！</strong>触发器只在指定表发生 <code>INSERT / UPDATE / DELETE</code> 事件时才被激活！",
                r"<strong>陷阱 2：</strong>“触发器可以像存储过程一样用 <code>CALL</code> 手动调用，也可以带参数”——<strong>大错！</strong>触发器<strong>无参数</strong>且<strong>不能手动调用</strong>，由事件隐式触发！",
                r"<strong>陷阱 3：</strong>“<code>OLD</code> 里的列在 <code>BEFORE DELETE</code> 中可以修改”——<strong>错！</strong><code>OLD</code> 永远是<strong>只读</strong>的；只有 <code>NEW</code> 在 <code>BEFORE INSERT/UPDATE</code> 中可改！",
                r"<strong>陷阱 4：</strong>避免写出会导致<strong>无限递归</strong>的触发器（如 A 表的 UPDATE 触发器又 UPDATE 了 A 表自己！MySQL 直接禁止触发器修改正在触发它的那张表）。",
            ],
        ),
        tip(
            "速记口诀",
            r"<strong>“触发器靠表生，增删改自动崩（SELECT 不触发）；插只用 NEW 删只 OLD，修改两表全都有；BEFORE 改新防脏入，AFTER 联动记日志！”</strong>",
        ),
    ),
    section(
        "db-ch7-s5",
        "四、8.4 在程序中使用数据库（嵌入式 SQL、ODBC 与 JDBC）",
        "核心考点",
        intuition(
            r"零基础直觉：平时我们打开的手机 App 和购物网站都是用 Java/C++/Python 写的，它们怎么跟后台的 MySQL/Oracle 对话？",
            [
                p(
                    r"为了让高级通用编程语言（<strong>宿主语言 / 主语言</strong>，如 C、Java）既能发挥自己强大的计算与界面能力，又能顺滑读写数据库，历史上发展出两大路线：<br>① <strong>嵌入式 SQL（Embedded SQL）</strong>：直接把带 <code>EXEC SQL</code> 前缀的 SQL 句子硬插进 C 代码里，先靠<strong>预编译器</strong>翻译成 C 函数调用，再交给普通 C 编译器编译；<br>② <strong>现代调用级接口 CLI（ODBC / JDBC）</strong>：不用改编译器，直接引入标准驱动库，通过 API 建立连接、发送 SQL 字符串、用结果集游标逐行取数！"
                ),
            ],
        ),
        principle(
            "一、嵌入式 SQL 四大核心机制 & ODBC vs JDBC 对比",
            [
                diagram(
                    "嵌入式 SQL 两阶段编译运行流程",
                    r"""  [ 含 EXEC SQL 的源码 (.pc/.ec) ]
                 │
                 ▼  第 1 步：SQL 预编译器 (Precompiler)
                     • 识别 EXEC SQL 前缀，检查 SQL 语法与主变量
                     • 将 SQL 替换为 DBMS 运行库的函数调用
  [ 纯宿主语言源码 (.c) ]
                 │
                 ▼  第 2 步：宿主语言编译器 (如 GCC) + 链接 DBMS 库
  [ 可执行程序 ] ──► 运行时访问数据库，通过 SQLCA/SQLCODE 返回执行状态！""",
                    "核心特征：因为普通 C 编译器根本不认识 SQL，所以嵌入式 SQL 必须多出一道【预编译】环节！",
                ),
                table(
                    ["核心组件 / 接口", "关键语法与标识", "核心作用（高频选择/填空！）"],
                    [
                        [
                            r"<strong>前缀与分界</strong>",
                            r"<code>EXEC SQL ... ;</code>",
                            r"告诉预编译器哪一行是 SQL 语句、不是普通宿主语言代码",
                        ],
                        [
                            r"<strong>主变量（共享变量）</strong>",
                            r"在 <code>EXEC SQL BEGIN/END DECLARE SECTION</code> 中声明；在 SQL 内引用时<strong>必须加冒号前缀 <code>:var</code></strong>！",
                            r"在宿主语言和 SQL 之间双向传递数据的桥梁（输入查询条件、接收查询结果）",
                        ],
                        [
                            r"<strong>指示变量（Indicator）</strong>",
                            r"整型变量，紧跟主变量后（如 <code>:v_grade :ind_grade</code>）",
                            r"用来表示主变量是否为 <strong><code>NULL</code> 空值</strong>（负值表示 NULL，0 表示正常，正值表示字符串截断）！",
                        ],
                        [
                            r"<strong>SQL 通信区（SQLCA）</strong>",
                            r"<code>SQLCODE</code> 状态码（<strong><code>0</code> 表示成功</strong>，<code>100</code> 表示未找到/游标到末尾，负值表示出错！）",
                            r"DBMS 向主语言报告每条 SQL 语句执行成败与错误原因的反馈区",
                        ],
                        [
                            r"<strong>游标（Cursor）</strong>",
                            r"<code>DECLARE / OPEN / FETCH / CLOSE</code>",
                            r"<strong>解决 SQL 面向集合与主语言面向单条记录之间的阻抗失配！</strong>",
                        ],
                        [
                            r"<strong>ODBC vs JDBC</strong>",
                            r"ODBC（微软推出，基于 <strong>C 语言</strong>）<br>JDBC（Sun/Oracle 推出，基于 <strong>Java</strong>）",
                            r"两者都屏蔽了不同厂商 DBMS 差异（<strong>跨数据库</strong>）；<strong>JDBC 更进一步实现“一次编写、跨操作系统平台运行”</strong>！",
                        ],
                    ],
                ),
            ],
        ),
        derivation(
            "Java JDBC 访问数据库标准六步曲（常考简答与代码阅读！）",
            [
                r"<strong>第 1 步（加载并注册数据库驱动）：</strong><code>Class.forName(\"com.mysql.cj.jdbc.Driver\");</code>（JDBC 4.0+ 可 SPI 自动发现）。",
                r"<strong>第 2 步（建立数据库连接 <code>Connection</code>）：</strong><code>Connection conn = DriverManager.getConnection(url, user, pwd);</code>",
                r"<strong>第 3 步（创建语句对象 <code>Statement</code> / <code>PreparedStatement</code>）：</strong>强烈推荐 <strong><code>PreparedStatement</code></strong>——使用 <code>?</code> 占位符预编译，既提速又能<strong>彻底防止 SQL 注入攻击</strong>！（调用存储过程则用 <code>CallableStatement</code>！）",
                r"<strong>第 4 步（执行 SQL）：</strong>查询用 <code>ResultSet rs = pstmt.executeQuery();</code>；增删改（INSERT/UPDATE/DELETE）用 <code>int rows = pstmt.executeUpdate();</code>！",
                r"<strong>第 5 步（遍历结果集 <code>ResultSet</code>）：</strong><code>while (rs.next()) { ... rs.getString(\"name\"); }</code>（注意 <code>ResultSet</code> 本质就是客户端游标，初始指针在第一行之前，第一次 <code>next()</code> 才移到第 1 行！）。",
                r"<strong>第 6 步（逆序释放资源）：</strong>按 <strong><code>rs.close() → pstmt.close() → conn.close()</code></strong> 的逆序关闭（或使用 Java <code>try-with-resources</code> 自动关闭），严防连接泄漏！",
            ],
        ),
        example(
            "经典例题：嵌入式 SQL 冒号/SQLCODE 识别 + JDBC PreparedStatement 代码剖析",
            r"（1）判断下列嵌入式 SQL 片段的含义与作用：<br><code>EXEC SQL SELECT Sname, Grade INTO :v_name, :v_grade :v_ind FROM Student, SC WHERE Student.Sno = SC.Sno AND SC.Sno = :in_sno;</code><br>（2）写出使用 Java JDBC 的 <code>PreparedStatement</code> 安全查询某学号成绩的核心步骤，并说明为什么它比拼接字符串的 <code>Statement</code> 更安全。",
            r"看清嵌入式 SQL 中带冒号 <code>:</code> 的全都是主变量（紧随其后的 <code>:v_ind</code> 是判 NULL 的指示变量），JDBC 中用 <code>?</code> 绑定参数与 <code>while(rs.next())</code> 遍历！",
            [
                r"<strong>第（1）问解析：</strong><br>• <code>EXEC SQL</code> 标识嵌入式 SQL 语句供预编译器识别；<br>• <code>:in_sno</code> 是<strong>输入主变量</strong>（把 C 变量里的学号送进 WHERE 条件）；<br>• <code>:v_name, :v_grade</code> 是<strong>输出主变量</strong>（接收查出的单行姓名和成绩）；<br>• <code>:v_ind</code> 是附属于 <code>:v_grade</code> 的<strong>指示变量</strong>——因为成绩可能为空（<code>NULL</code>），而 C 的 <code>int</code> 没法表示 <code>NULL</code>，若查出 <code>NULL</code> 则 DBMS 把 <code>v_ind</code> 置为负数（如 <code>-1</code>）通知主程序！<br>• 执行完毕后程序检查 <code>SQLCODE == 0</code> 确认成功；若该查询可能返回<strong>多行</strong>，则不能直接用 <code>SELECT ... INTO</code>，必须改用<strong>游标</strong>！",
                code_block(
                    """String sql = "SELECT course_id, grade FROM takes WHERE ID = ?";
try (Connection conn = DriverManager.getConnection(url, user, pwd);
     PreparedStatement ps = conn.prepareStatement(sql)) {
    ps.setString(1, "2025001");           // 参数下标从 1 开始，严格当纯数据绑定，绝不拼接为 SQL 语法！
    try (ResultSet rs = ps.executeQuery()) {
        while (rs.next()) {
            System.out.println(rs.getString("course_id") + ": " + rs.getInt("grade"));
        }
    }
}""",
                    "JDBC PreparedStatement 防 SQL 注入标准范例",
                ),
            ],
            r"安全原理解密：若用 <code>Statement</code> 直接拼串 <code>\"... WHERE ID = '\" + input + \"'\"</code>，攻击者输入 <code>' OR '1'='1</code> 就能窃取全表数据（SQL 注入）；而 <code>PreparedStatement</code> 先把带 <code>?</code> 的语法树编译定死，再把用户输入当纯字符串值填入，彻底杜绝 SQL 注入！",
            tag="高频原题+JDBC",
        ),
        warn(
            "8.4 节常见失分细节",
            [
                r"<strong>忘记区分 <code>SELECT ... INTO</code> 与游标：</strong>嵌入式 SQL 中 <code>SELECT ... INTO</code> 只能处理<strong>至多返回 1 行</strong>的查询；只要查询结果可能有多行，就必须用<strong>游标</strong>！",
                r"<strong>主变量冒号漏写或写错地方：</strong>在 <code>EXEC SQL</code> 语句里引用主变量<strong>必须加冒号 <code>:</code></strong>；在普通 C 语言代码和 <code>DECLARE SECTION</code> 里<strong>不加冒号</strong>！",
                r"<strong>JDBC 三种语句对象分工别混：</strong><code>Statement</code>（普通静态 SQL）、<code>PreparedStatement</code>（带 <code>?</code> 参数预编译防注入）、<code>CallableStatement</code>（专门调用<strong>存储过程</strong>）！",
            ],
        ),
        tip(
            "速记口诀",
            r"<strong>“嵌入式 SQL 先预编，主变量前带冒号，指示变量判 NULL 值，SQLCODE 零代表通，多行必用游标拉；JDBC 六步走，Prepared 防注入，关闭资源倒着来！”</strong>",
        ),
    ),
    section(
        "db-ch7-s6",
        "五、试卷真题与典型例题精讲（第 8 章高频单选与判断排雷）",
        "核心考点",
        intuition(
            r"考场冲刺视角：把历年期末卷里第 8 章最爱“挖坑”的选择与判断题一网打尽！",
            [
                p(
                    r"第 8 章的客观题极具规律性，核心全部围绕四个辨析点出题：① <strong>触发器触发条件与事件</strong>；② <strong>存储过程 vs 存储函数的调用与参数差异</strong>；③ <strong>嵌入式 SQL 游标/SQLCODE/主变量作用</strong>；④ <strong>游标与变量声明顺序</strong>。下面直接通过原题母题逐一拆雷！"
                ),
            ],
        ),
        principle(
            "第 8 章高频客观题四大必考辨析锚点",
            [
                ul(
                    [
                        r"<strong>触发器触发条件：</strong>只因基本表上的 <code>INSERT / UPDATE / DELETE</code> 激活，绝不是定时或空闲执行，也不可手动 <code>CALL</code>。",
                        r"<strong>过程 vs 函数调用：</strong>存储过程必须用 <code>CALL</code>，可带 <code>IN/OUT/INOUT</code>；存储函数用 <code>RETURNS/RETURN</code>，直接嵌在 SQL 表达式调用。",
                        r"<strong>嵌入式 SQL 机制：</strong>用<strong>游标</strong>解决集合与记录阻抗失配，主变量加 <code>:</code>，指示变量判 <code>NULL</code>，<code>SQLCODE = 0</code> 表示执行成功。",
                    ]
                )
            ],
        ),
        example(
            "真题 1：触发器与存储过程/函数高频客观母题三连击（试卷原题）",
            r"<strong>【题 1 · 单选】</strong>关于触发器的说法，以下<strong>错误</strong>的是（ ）。<br>A. 当表中的数据发生指定事件时，系统自动执行预定义的操作<br>B. 触发器可以按行级或语句级触发<br>C. 触发器可以在数据事件发生前（BEFORE）或发生后（AFTER）执行<br>D. 触发器在数据库空闲时自动执行<br><br><strong>【题 2 · 判断】</strong>MySQL 存储过程或存储函数只能使用 <code>CALL</code> 语句来调用。（ ）<br><br><strong>【题 3 · 单选】</strong>在嵌入式 SQL 中，为了协调 SQL 面向集合与主语言面向记录的不同处理方式，通常引入（ ）；当执行某条嵌入式 SQL 语句后，<code>SQLCODE = 0</code> 表示（ ）。<br>A. 游标；执行成功 &emsp; B. 触发器；未找到数据 &emsp; C. 指示变量；执行成功 &emsp; D. 视图；发生错误",
            r"每道题直接对号入座核心概念：触发器=增删改事件激活；存储过程用 CALL、存储函数嵌 SQL 表达式；游标解阻抗失配、<code>SQLCODE = 0</code> 代表成功！",
            [
                r"<strong>题 1 解析：选 D！</strong>触发器必须依附于基本表，且仅在表上发生 <code>INSERT</code>、<code>UPDATE</code>、<code>DELETE</code> 事件时自动触发执行，绝不是“在数据库空闲时执行”（那是定时任务/事件调度器 <code>EVENT</code> 的功能！）。A、B、C 全部正确。",
                r"<strong>题 2 解析：判错（×）！</strong>存储过程使用 <code>CALL proc_name(...)</code> 独立调用；而<strong>存储函数</strong>是在 <code>SELECT</code>、<code>WHERE</code> 等 SQL 表达式中直接调用的（如 <code>SELECT fn_xxx(col) FROM t;</code>），绝不是用 <code>CALL</code> 调用！",
                r"<strong>题 3 解析：选 A！</strong>游标（Cursor）专门解决 SQL 集合处理与主语言单记录处理之间的阻抗失配；在 SQL 通信区 SQLCA 中，<strong><code>SQLCODE = 0</code> 表示执行成功</strong>，<code>SQLCODE = 100</code>（或 <code>+100</code>）表示未找到满足条件的元组或游标已到末尾，负值表示出错。",
            ],
            r"顺手加练一个易错变形：如果在 MySQL <code>BEFORE INSERT</code> 触发器里想把用户误输的负成绩 <code>-5</code> 自动修正成 <code>0</code>，怎么写？答：<code>IF NEW.grade < 0 THEN SET NEW.grade = 0; END IF;</code>（注意必须用 <code>BEFORE INSERT</code>，不能用 <code>AFTER INSERT</code>！）。",
            tag="历年真题精讲",
        ),
        warn(
            "第 8 章考前最终排雷表",
            [
                r"<strong>混淆“事件调度器（Event）”与“触发器（Trigger）”：</strong>按时间周期（如每天凌晨 2 点）自动执行的叫事件/定时任务；由表上 <code>INSERT/UPDATE/DELETE</code> 瞬间激活的才叫触发器！",
                r"<strong>混淆“主变量”与“指示变量”：</strong>主变量存真正的字段数据值，指示变量（整型）专门指示主变量是不是 <code>NULL</code>！",
            ],
        ),
        tip(
            "第 8 章一句话押题口诀",
            r"<strong>“触发靠增删改不靠空闲，过程 CALL 调函数 SELECT 嵌；游标化集为行，SQLCODE 零是成功百是空！”</strong>",
        ),
    ),
]
