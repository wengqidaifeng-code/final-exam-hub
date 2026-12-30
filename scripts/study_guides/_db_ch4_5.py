# -*- coding: utf-8 -*-
"""数据库原理（王珊/萨师煊版 + 哈工大战德臣 MOOC）第 5–6 章（ch=4, 5）：数据库安全与数据库设计。"""

from __future__ import annotations

from .builder import (
    code_block,
    derivation,
    diagram,
    example,
    intuition,
    principle,
    section,
    table,
    tip,
    warn,
)

DB_CH4_SECTIONS = [
    section(
        "db-ch4-s1",
        "一、考纲范围与考法总览",
        "核心考点",
        table(
            ["章节", "考试范围", "考核题型", "核心考法"],
            [
                [
                    "<strong>第 5 章</strong>",
                    "5.1–5.4",
                    "计算题、选择、<br/>判断、问答",
                    "• <strong>SQL 语句只考 5.2 节</strong>（用户管理、权限管理）；<br/>• 其余章节（5.1 安全概述、5.3 加密与审计、5.4 转储与恢复）<strong>仅考概念与原理</strong>。",
                ],
                [
                    "<strong>第 6 章</strong>",
                    "6.1–6.6",
                    "数据库设计题（10 分）、<br/>选择、判断、问答",
                    "• <strong>客观/简答题：</strong>设计步骤及各阶段产出（数据字典、概念/逻辑/物理阶段区分）；<br/>• <strong>数据库设计大题：</strong>给定需求，画 <strong>E-R 图 → 转换为关系模式（标明主码、外码）→ 写建表/改表 SQL 语句</strong>。",
                ],
            ],
        ),
        intuition(
            "本章零基础学习地图：守住数据库大门的“五道防线”与 SQL 授权唯一语法考点",
            [
                r"""第 4 章防的是“好人输错数据（完整性）”，第 5 章防的是“坏人或越权者偷看/毁坏数据（安全性）”以及“天灾硬件损坏后数据救得回来（转储恢复）”。""",
                r"""<strong>极简抓重点策略</strong>：整章只有 <strong>5.2 节（<code>GRANT / REVOKE / CREATE USER / CREATE ROLE</code>）考写 SQL 语句</strong>，其余 5.1（DAC/RBAC/安全标准）、5.3（视图/加密/审计）、5.4（静态动态转储、全量/增量/差异转储）全以客观题和简答题为主！""",
            ],
        ),
        diagram(
            "第 5 章《数据库安全与保护》五道立体防线全景图",
            r"""  [ 外部用户 / 应用程序 ]
             │
             ▼ 防线1: 身份鉴别 (MySQL 连接核实: mysql.user 的 Host/User/密码)
             ▼ 防线2: 存取控制 (DAC 自主授权 GRANT/REVOKE + RBAC 角色权限) ◄── 唯一 SQL 考点!
             ▼ 防线3: 视图机制 (按外模式隐藏敏感列与行)
             ▼ 防线4: 审计与加密 (审计日志事后追踪 + 关键敏感字段加密)
             ▼ 防线5: 转储与恢复 (静/动态 × 海量/增量/差异转储 + 日志/镜像)""",
            "牢记核心区分：GRANT 语序永远是【GRANT 权限 ON 对象 TO 用户】；REVOKE 语序永远是【REVOKE 权限 ON 对象 FROM 用户】！",
        ),
    ),
    section(
        "db-ch4-s2",
        "二、第 5 章《数据库安全与保护》核心知识点",
        "核心考点",
        intuition(
            "战德臣式生活类比：“门禁刷卡（连接核实）”→“进楼查科室权限（请求核实）”→“按岗位发通行证套包（RBAC 角色）”！",
            [
                r"""如果一所大学有 3 万名学生，教务员每来一个新生就要手工执行 20 条 <code>GRANT</code> 授权语句，光敲键盘手就废了！""",
                r"""怎么办？引入<strong>角色（Role）</strong>——把“本科生应有的 20 条查询选课权限”先统一打包塞进一个叫 <code>R_Student</code> 的权限套包里，以后每来一名新生，只需一句 <strong><code>GRANT R_Student TO 新生;</code></strong> 就全部搞定；毕业时收回角色或给角色改权限，3 万人生效只在一瞬间！这就是现代企业通用的<strong>基于角色的访问控制（RBAC）</strong>！""",
            ],
        ),
        principle(
            "核心概念全解：5.1 安全概述、5.2 SQL 安全管理（必写 SQL）、5.3–5.4 加密/审计/转储",
            [
                r"""<strong>一、5.1 数据库安全概述（考概念）</strong>：<br/>
• <strong>两大安全问题</strong>：① <strong>系统运行安全</strong>（硬件、操作系统与网络安全，靠防火墙、入侵检测、防病毒）；② <strong>系统信息安全</strong>（<strong>外部安全威胁</strong>如黑客窃取、网络侦听、SQL 注入 → 身份鉴别与加密；<strong>内部信息泄露</strong>如内部员工越权偷看 → 用户和角色权限控制）。<br/>
• <strong>四大国际安全评估标准</strong>：美国 <strong>TCSEC</strong>（橘皮书，C1 自主安全、C2 受控存取、B1 强制存取）、欧洲 <strong>ITSEC</strong>、加拿大 <strong>CTCPEC</strong>、美国联邦标准 <strong>FC</strong>。<br/>
• <strong>自主存取控制（DAC）vs 角色管理（RBAC）</strong>：<br/>
  – 通过 <code>GRANT</code>（授权）和 <code>REVOKE</code>（收回）实现权限自主传递与回收，属于<strong>自主存取控制（DAC）</strong>方法！（补充：按密级绝密/机密/秘密/公开严格划定“下读上写”的是强制存取控制 MAC）。<br/>
  – <strong>角色（Role）</strong>是权限的命名集合；一个用户的最终权限 = <strong>用户自身权限</strong> $\cup$ <strong>所属全部角色的权限</strong>。<br/>
  – 角色分类：<strong>数据库角色</strong>（分固定数据库角色、自定义数据库角色）和<strong>服务器角色</strong>（<strong>只有固定服务器角色，不允许用户创建，权限也不能修改！</strong>）。""",
                r"""<strong>二、5.2 SQL 中的安全管理（本章唯一 SQL 考点！必须滚瓜烂熟！）</strong>：<br/>
• <strong>MySQL 权限核实两阶段</strong>：① <strong>连接核实阶段</strong>（核查 <code>mysql.user</code> 表里的 <code>Host</code>、<code>User</code>、<code>authentication_string</code>，验不通过直接拒绝登录）；② <strong>请求核实阶段</strong>（登录成功后每发一条 SQL，按 <strong><code>user</code> 全局级 → <code>db</code> 数据库级 → <code>tables_priv</code> 表级 → <code>columns_priv</code> 列级</strong> 由粗到细依次核查权限，任一级通过即放行！）。<br/>
• <strong>创建用户及三大默认权限级别</strong>：<code>CREATE USER 用户名 [WITH DBA | RESOURCE | CONNECT];</code><br/>
  – <strong><code>DBA</code></strong>：超级管理员，拥有所有权限，可建用户、建模式、建表；<br/>
  – <strong><code>RESOURCE</code></strong>：可创建基本表和视图，但<strong>不能创建模式和新用户</strong>；<br/>
  – <strong><code>CONNECT</code>（默认级别！）</strong>：只能登录数据库，并在被显式授权的范围内操作，不能建新用户、模式或基本表。<br/>
• <strong>授予权限（<code>GRANT</code>）</strong>：<code>GRANT 权限[(列名...)] ON 对象类型 对象名 TO 用户名/PUBLIC [WITH GRANT OPTION];</code><br/>
  – 权限层级：全局（<code>ON *.*</code>）、库级（<code>ON db_name.*</code>）、表级（<code>ON [TABLE] tbl_name</code>）、列级（如 <code>UPDATE(Sno)</code>）及子程序级。<br/>
  – <strong><code>WITH GRANT OPTION</code></strong>：允许被授权者继续把该权限<strong>转授（传播）</strong>给其他用户；未指定则只能自己用、不能转授！<strong>铁律：SQL 严禁循环授权</strong>（不能再把权限授回给原授权者或其祖先！）。<br/>
• <strong>查看与收回权限（<code>SHOW GRANTS</code> / <code>REVOKE</code>）</strong>：<br/>
  – <code>SHOW GRANTS FOR 'user'@'host';</code><br/>
  – <code>REVOKE 权限[(列名)] ON 对象类型 对象名 FROM 用户名 [CASCADE | RESTRICT];</code><br/>
  – <code>REVOKE ALL PRIVILEGES, GRANT OPTION FROM 'username'@'hostname';</code><br/>
  – <strong><code>CASCADE</code> vs <code>RESTRICT</code>（超高频考点！）</strong>：当被收回者此前曾将该权限转授给下游用户时——<strong><code>CASCADE</code>（级联回收）</strong>会把传播出去的下游权限一并连根拔起；<strong><code>RESTRICT</code>（受限回收）</strong>检测到存在下游传播时会直接<strong>拒绝回收并报错失败</strong>！<br/>
• <strong>角色管理 SQL 三步曲</strong>：<code>CREATE ROLE 角色名;</code> → <code>GRANT 权限 ON 对象 TO 角色;</code>（或 <code>REVOKE ... FROM 角色;</code>）→ <code>GRANT 角色 TO 用户/其他角色 [WITH ADMIN OPTION];</code>（注意：角色转授选项是 <code>WITH ADMIN OPTION</code>！）。""",
                r"""<strong>三、5.3 其他安全措施 &amp; 5.4 数据库保护（考概念与对比！）</strong>：<br/>
• <strong>视图机制</strong>：按外模式把敏感字段（如薪资）对普通用户隐藏，既防越权又防误操作；<br/>
• <strong>数据加密</strong>：把明文加密为密文防硬盘窃取/网络窃听，但<strong>会显著降低数据存取效率</strong>，故通常只对用户名、密码、证件号等关键敏感属性加密；<br/>
• <strong>数据库审计（Audit）</strong>：开启审计后，DBMS 将用户对数据库的所有操作自动记录到<strong>审计日志</strong>中，事后通过审查日志追查非法入侵或内部越权行为（同样有性能开销，可按需开关）；<br/>
• <strong>数据库转储与恢复（5.4）</strong>：见下表精确对比！<strong>核心恢复原理</strong>：重装后备副本只能把数据库恢复到<strong>转储那一刻</strong>的状态，要恢复到故障发生前的最新一致状态，必须结合<strong>日志文件</strong>（重做已提交事务）或<strong>数据库镜像</strong>！""",
            ],
        ),
        code_block(
            r"""-- 1. 授权 + 允许传播 (DAC)
GRANT SELECT, UPDATE(Salary) ON TABLE Emp TO U1 WITH GRANT OPTION;

-- 2. 查看与级联收回权限
SHOW GRANTS FOR 'U1'@'localhost';
REVOKE UPDATE(Salary) ON TABLE Emp FROM U1 CASCADE;

-- 3. 角色管理三步曲 (RBAC)
CREATE ROLE R_Teacher;
GRANT SELECT, UPDATE ON TABLE SC TO R_Teacher;
GRANT R_Teacher TO T01, T02 WITH ADMIN OPTION;""",
            "5.2 节 SQL 安全管理必背核心语句模板",
        ),
        table(
            ["转储分类维度", "具体转储方式", "核心特点与优缺点对比"],
            [
                ["<strong>按系统运行状态</strong>", "<strong>静态转储（脱机）</strong>", "转储期间<strong>不允许任何用户访问/修改</strong>数据库；得到的副本绝对一致、<strong>速度较快</strong>，但降低数据库可用性。"],
                ["<strong>按系统运行状态</strong>", "<strong>动态转储（在线）</strong>", "转储期间<strong>允许用户并发存取和修改</strong>，不中断业务；但必须配合<strong>日志文件</strong>，转储与恢复速度较慢、过程较复杂。"],
                ["<strong>按转储数据范围</strong>", "<strong>海量转储（全转储）</strong>", "每次转储<strong>全部</strong>数据库数据；最耗时间与磁盘空间，但恢复最简单快捷。"],
                ["<strong>按转储数据范围</strong>", "<strong>增量转储</strong>", "只转储<strong>自上一次转储（无论全量还是增量）以来</strong>更新的数据；最省时间与空间，但<strong>恢复最复杂</strong>（须按序重放全部增量）。"],
                ["<strong>按转储数据范围</strong>", "<strong>差异转储</strong>", "只转储<strong>自上一次全转储以来</strong>变化的所有数据；占用空间介于两者之间，<strong>恢复比增量转储简单得多</strong>（只需全量 + 最新一次差异）！"],
            ],
        ),
        derivation(
            "权限传递图推导：如果 U1 从两个不同渠道同时获得了 SELECT 权限，收回其中一个渠道，U1 还有权吗？",
            [
                r"""假设 DBA 同时给 U1 和 U2 授予了 <code>Student</code> 表的 <code>SELECT ... WITH GRANT OPTION</code>；随后 U1 把 <code>SELECT</code> 转授给 U3，同时 U2 也把 <code>SELECT</code> 转授给了 U3！""",
                r"""此时如果 DBA 执行 <code>REVOKE SELECT ON Student FROM U1 CASCADE;</code>：U1 的权限被收回，U1 传给 U3 的那条路径也失效——但是因为 <strong>U3 还有来自 U2 的另一条独立有效授权路径</strong>，所以 <strong>U3 依然保留 <code>SELECT</code> 权限！</strong>（只有彻底失去一切来自 DBA 的有效授权路径时，下游权限才会真正被级联收回！）""",
            ],
        ),
        example(
            "SQL 权限管理综合演练：创建角色 + 授权传播 + 级联回收判断",
            r"""已知数据库有 <code>Student(Sno, Sname, Sdept)</code> 与 <code>SC(Sno, Cno, Grade)</code> 两张表，写出以下操作的 SQL 语句：<br/>
（1）创建角色 <code>R_TA</code>（助教角色），授予该角色对 <code>Student</code> 表的查询权以及对 <code>SC</code> 表 <code>Grade</code> 列的查询和修改权；<br/>
（2）把角色 <code>R_TA</code> 授予用户 <code>U_Zhang</code>，且允许其将该角色转授给其他助教；<br/>
（3）假设此前 DBA 将 <code>Student</code> 的 <code>INSERT</code> 权带 <code>WITH GRANT OPTION</code> 授给了 <code>U1</code>，<code>U1</code> 又授给了 <code>U2</code>。写出从 <code>U1</code> 收回该权限并连同 <code>U2</code> 一并收回的 SQL 语句；若把末尾关键字换成 <code>RESTRICT</code> 会发生什么？""",
            r"""（1）先 <code>CREATE ROLE</code>，再分别对两张表写 <code>GRANT ... ON ... TO R_TA</code>（列级权限写成 <code>UPDATE(Grade)</code>）；（2）授角色加 <code>WITH ADMIN OPTION</code>；（3）收回用 <code>FROM</code>（绝不是 <code>TO</code>！）+ <code>CASCADE</code>！""",
            [
                r"""<strong>（1）创建角色并给角色赋权</strong>："""
                + code_block(
                    r"""CREATE ROLE R_TA;
GRANT SELECT ON TABLE Student TO R_TA;
GRANT SELECT, UPDATE(Grade) ON TABLE SC TO R_TA;"""
                ),
                r"""<strong>（2）把角色授给用户并允许转授</strong>："""
                + code_block(r"""GRANT R_TA TO U_Zhang WITH ADMIN OPTION;"""),
                r"""<strong>（3）级联回收与 <code>RESTRICT</code> 效果对比</strong>："""
                + code_block(r"""REVOKE INSERT ON TABLE Student FROM U1 CASCADE;"""),
                r"""若把 <code>CASCADE</code> 改为 <code>RESTRICT</code>：因为系统检测到 <code>U1</code> 已把该 <code>INSERT</code> 权限传播给了 <code>U2</code>，<code>RESTRICT</code> 会直接<strong>拒绝执行本次回收操作并报错失败</strong>！""",
            ],
            r"""核验提醒：注意一个微妙语法差异——授予<strong>表/列权限</strong>允许传播用 <code>WITH GRANT OPTION</code>；授予<strong>角色</strong>允许传播在标准 SQL 中用 <code>WITH ADMIN OPTION</code>！""",
            tag="5.2 SQL 核心实战题",
        ),
        warn(
            "第 5 章高频考场避坑清单",
            [
                r"""<strong>坑 1（GRANT / REVOKE 语序写反！）</strong>：永远是 <strong><code>ON 对象</code> 在前，<code>TO / FROM 用户</code> 在后</strong>！（真题专门拿 <code>GRANT SELECT TO Alice ON user</code> 钓鱼！）""",
                r"""<strong>坑 2（<code>REVOKE</code> 错写成 <code>TO</code>！）</strong>：授权是 <code>TO 用户</code>，收回是 <strong><code>FROM 用户</code></strong>！""",
                r"""<strong>坑 3（服务器角色能否自定义？）</strong>：<strong>不能！</strong>服务器角色只有固定服务器角色，不允许用户创建，权限也不能修改！""",
                r"""<strong>坑 4（增量 vs 差异转储别记反！）</strong>：增量是“距<strong>上次转储</strong>”（省空间、恢复最慢）；差异是“距<strong>上次全转储</strong>”（空间中等、恢复比增量快）！""",
            ],
        ),
        tip(
            "名师速记口诀",
            r"""<strong>“GRANT 权 ON 表 TO 人，REVOKE 权 ON 表 FROM 人；传权加 GRANT OPTION，级联收回 CASCADE，受限报错 RESTRICT；增量比上次、差异比全量，静态脱机快、动态在线配日志！”</strong>""",
        ),
    ),
    section(
        "db-ch4-s4",
        "四、真题与典型例题精讲",
        "核心考点",
        intuition(
            "真题复盘视角：第 5 章和第 6 章的期末客观题，专考“语法语序”和“阶段/主码精准归属”！",
            [
                r"""下面完整复盘试卷真题及教材必考 SQL 授权回收例题，再追加一道极易出错的“多用户权限传播回收图”辨析题，帮你把第 5、6 章客观题与小问一分不丢地装进口袋！""",
            ],
        ),
        principle(
            "真题高频核心考点映射",
            [
                r"""<strong>四大真题命题靶点</strong>：① <code>GRANT / REVOKE</code> 标准语序；② <code>CREATE TABLE / GRANT</code> 列级权限语法（如 <code>UPDATE(Sno)</code>）；③ E-R 模型转关系模型属于<strong>逻辑结构设计</strong>阶段；④ 1:n 联系的主码永远取 <strong>n 端实体的主码</strong>（绝不是 1 端，也不是两端合并）！""",
            ],
        ),
        example(
            "第 5 章试卷真题与教材必背 SQL 授权例题",
            r"""（1）【单选题 · 试卷真题】下面的（ ）语句能够把表 <code>user</code> 的查询权限授权给用户 <code>Alice</code>。<br/>
A. <code>GRANT SELECT TO Alice ON user</code> &nbsp;&nbsp; B. <code>GRANT SELECT ON user TO Alice</code><br/>
C. <code>GRANT SELECT TO user ON Alice</code> &nbsp;&nbsp; D. <code>REVOKE SELECT ON Alice TO user</code><br/><br/>
（2）【教材重点 SQL 授权与收回】<br/>
① 把查询 <code>Student</code> 表的权限授给用户 <code>U1</code>，并允许其继续授权给其他用户；<br/>
② 收回用户 <code>U4</code> 修改 <code>Student</code> 表 <code>Sno</code> 列的权限。""",
            r"""牢记固定语序骨架：<code>GRANT &lt;权限&gt; ON &lt;对象&gt; TO &lt;用户&gt;</code>，<code>REVOKE &lt;权限&gt; ON &lt;对象&gt; FROM &lt;用户&gt;</code>！""",
            [
                r"""<strong>（1）选 B</strong>：先写 <code>ON user</code>（对象），再写 <code>TO Alice</code>（用户）。A、C 语序颠倒，D 连关键字都写成了 <code>REVOKE</code> 且对象用户全反！""",
                r"""<strong>（2）教材标准参考 SQL</strong>："""
                + code_block(
                    r"""-- ① 授查询权并允许转授
GRANT SELECT ON TABLE Student TO U1 WITH GRANT OPTION;

-- ② 收回指定列修改权
REVOKE UPDATE(Sno) ON TABLE Student FROM U4;"""
                ),
            ],
            r"""核验：授予所有用户查询权时，目标用户名写成关键字 <strong><code>PUBLIC</code></strong>（即 <code>TO PUBLIC</code>）！""",
            tag="第5章真题+教材例题",
        ),
        example(
            "第 6 章试卷真题两连杀：设计阶段定位 + 1:n 联系主码推导",
            r"""（1）【单选题 · 试卷真题】将 E-R 模型转换成关系模型发生在数据库设计的（ ）阶段。<br/>
A. 概念结构设计 &nbsp;&nbsp; B. 逻辑结构设计 &nbsp;&nbsp; C. 物理结构设计 &nbsp;&nbsp; D. 需求分析<br/><br/>
（2）【单选题 · 试卷真题】如果队长实体与队员实体之间是一对多的联系，这个联系的主码应该是（ ）。<br/>
A. 队长实体的主码 &nbsp;&nbsp; B. 队员实体的主码 &nbsp;&nbsp; C. 队长和队员主码合在一起 &nbsp;&nbsp; D. 以上都不对""",
            r"""第（1）题牢记“需求→数据字典，概念→E-R图，逻辑→E-R转关系模式，物理→存储索引”；第（2）题用“一个队员只属于一个队长，知道队员号就能唯一锁定队长”一秒推导主码！""",
            [
                r"""<strong>（1）选 B（逻辑结构设计）</strong>：概念结构设计产出 E-R 模型；<strong>逻辑结构设计</strong>负责将 E-R 模型转换为具体 DBMS 支持的逻辑模型（关系模式）并做规范化优化与视图设计。""",
                r"""<strong>（2）选 B（队员实体的主码）</strong>：队长（1 端）与队员（n 端）为 1:n 联系，转换成关系模式时是将 1 端主码（队长号）放入 n 端（队员表）作为外码；在联系中存在函数依赖 <code>队员号 → 队长号</code>，因此 <strong>n 端（队员）的主码</strong>本身就能唯一决定该联系（若选 C 把两者拼在一起就成了含多余列的超码，不是候选码/主码！）。""",
            ],
            r"""举一反三对比（必背！）：<br/>
• <strong>1 : 1 联系</strong>：联系主码可以是<strong>任意一方实体的主码</strong>；<br/>
• <strong>1 : n 联系</strong>：联系主码必须是 <strong>n 端实体的主码</strong>；<br/>
• <strong>m : n 联系</strong>：联系主码必须是<strong>两端实体主码的组合</strong>！""",
            tag="第6章试卷真题",
        ),
        warn(
            "真题易错反思",
            [
                r"""<strong>反思 1</strong>：1:n 联系中千万不要误选“两端主码合在一起”！只有 <strong>m:n 联系</strong>才需要把两端主码合并当联合主码！""",
                r"""<strong>反思 2</strong>：别把“生成 E-R 图（概念设计）”和“把 E-R 图转成关系表（逻辑设计）”搞混！""",
            ],
        ),
        tip(
            "真题秒杀口诀",
            r"""<strong>“授权 ON 表 TO 谁，回收 ON 表 FROM 谁；概念画 E-R，逻辑转关系；1:1 任选端，1:n 选 n 端，m:n 两端拼！”</strong>""",
        ),
    ),
]

DB_CH5_SECTIONS = [
    section(
        "db-ch5-ov1",
        "一、考纲范围与考法总览",
        "核心考点",
        table(
            ["章节", "考试范围", "考核题型", "核心考法"],
            [
                [
                    "<strong>第 5 章</strong>",
                    "5.1–5.4",
                    "计算题、选择、<br/>判断、问答",
                    "• <strong>SQL 语句只考 5.2 节</strong>（用户管理、权限管理）；<br/>• 其余章节（5.1 安全概述、5.3 加密与审计、5.4 转储与恢复）<strong>仅考概念与原理</strong>。",
                ],
                [
                    "<strong>第 6 章</strong>",
                    "6.1–6.6",
                    "数据库设计题（10 分）、<br/>选择、判断、问答",
                    "• <strong>客观/简答题：</strong>设计步骤及各阶段产出（数据字典、概念/逻辑/物理阶段区分）；<br/>• <strong>数据库设计大题：</strong>给定需求，画 <strong>E-R 图 → 转换为关系模式（标明主码、外码）→ 写建表/改表 SQL 语句</strong>。",
                ],
            ],
        ),
        intuition(
            "本章零基础学习地图：期末 10 分设计大题的固定三部曲——“画 E-R → 转关系模式 → 写 SQL”！",
            [
                r"""第 6 章《数据库设计》是一道<strong>套路极其固定、只要按步操作必拿满分 10 分</strong>的黄金大题！考官给你一段真实业务文字（比如图书馆借阅、医院挂号、电商订单），你按三步流水线交卷：<br/>
<strong>第 1 步（概念设计）</strong>：圈出名词变<strong>实体（矩形）</strong>、圈出特征变<strong>属性（椭圆，主码加下划线）</strong>、圈出动词变<strong>联系（菱形，标明 1:1 / 1:n / m:n 及联系属性）</strong>；<br/>
<strong>第 2 步（逻辑设计）</strong>：严格按 1:1 / 1:n / m:n 铁律把 E-R 图翻译成一组<strong>关系模式</strong>，用下划线标清每张表的<strong>主码</strong>，并逐表注明<strong>外码</strong>参照谁；<br/>
<strong>第 3 步（实施建表）</strong>：把关系模式直接翻译成带 <code>PRIMARY KEY</code> 和 <code>FOREIGN KEY</code> 的 <code>CREATE TABLE</code> 语句！""",
            ],
        ),
        diagram(
            "数据库规范设计 5 大阶段流水线与核心产物（必背顺序！）",
            r"""  1.需求分析 ────► 2.概念结构设计 ────► 3.逻辑结构设计 ────► 4.物理结构设计 ────► 5.实施与维护
  [数据字典]        [全局 E-R 图]       [关系模式 + 视图]     [存储结构与索引]     [DDL建库/入库/
  (最小:数据项)     (消3冲突去冗余)     (主外码+规范化)       (时间/空间/维护)     重组 vs 重构]
                    (对应概要设计)       (对应详细设计)""",
            "牢记两句常考概念：需求分析产出【数据字典（最小单位是数据项）】；运维中【重组不改逻辑物理结构，重构会修改模式和内模式】！",
        ),
    ),
    section(
        "db-ch5-s3",
        "三、第 6 章《数据库设计》核心知识点",
        "核心考点",
        intuition(
            "战德臣式生活类比：设计数据库就像给一家新医院建信息系统——先调研需求，再画业务关系图，再拆成标准化表格，最后买服务器建索引上线！",
            [
                r"""为什么不能一上来直接打开 MySQL 狂敲 <code>CREATE TABLE</code>？因为业务需求千头万绪，直接建表往往漏掉实体、混淆主外码、塞进大量冗余字段！""",
                r"""规范设计法把复杂工程切分成 <strong>5 个层层递进的阶段</strong>，最精妙的设计是把<strong>第 2 阶段（概念结构设计：E-R 图）</strong>独立出来——完全不依赖 MySQL 还是 Oracle，只把现实世界的人、物、事和联系画明白，哪怕将来换数据库软件，E-R 图都一字不用改！""",
            ],
        ),
        principle(
            "核心概念全覆盖：5 大阶段、E-R 图建模与三类冲突、E-R 转关系模式四大铁律",
            [
                r"""<strong>一、数据库设计的 5 个阶段（必背顺序、工作与产出！）</strong>：数据库设计须同时兼顾<strong>信息管理要求（静态，数据结构）</strong>和<strong>数据操作要求（动态，操作与约束）</strong>，按规范设计法分为 5 个阶段（详见下表）。<br/>
• <strong>必背高频区分——运维中的“重组” vs “重构”</strong>：<br/>
  – <strong>数据库重组</strong>：重新组织存储空间（清理碎片、调整存储位置、回收空闲块），<strong>不修改数据库的逻辑模式和物理结构（或仅调存储空间不改结构）</strong>；<br/>
  – <strong>数据库重构</strong>：因业务变化不得不<strong>部分修改数据库的模式（逻辑结构）和内模式（物理结构）</strong>（如增删属性、拆分合并表、修改索引结构）！""",
                r"""<strong>二、概念结构设计：E-R 模型（大题第 1 问核心！）</strong>：<br/>
• <strong>三大基本图形元素</strong>：<br/>
  ① <strong>实体（矩形）</strong>：现实中可区分的对象集；<strong>弱实体</strong>（双线矩形）的存在必须以强实体为前提，其主码全部或部分从依赖的强实体获得（如“员工家属”依赖“员工”）；<br/>
  ② <strong>属性（椭圆形）</strong>：描述实体或联系的特征，<strong>主码属性必须加下划线</strong>！细分：简单 vs 复合属性、单值 vs <strong>多值属性（双线椭圆）</strong>、<strong>派生属性（虚线椭圆</strong>，可由其他属性算出，如由出生日期算出年龄）。<strong>设计黄金原则</strong>：<strong>能作为属性对待的尽量作为属性；属性不能再与其他实体具有联系（只要需要与别的实体发生联系，就必须升级为实体！）</strong>；<br/>
  ③ <strong>联系（菱形）</strong>：实体之间的关联，包括<strong>一元联系</strong>（同一实体集内部，如课程的“先修”、员工的“领导”）、<strong>二元联系（1:1、1:n、m:n）</strong>和<strong>三元联系</strong>。<strong>注意：联系本身也可以拥有属性！</strong>（如“选课”联系拥有属性“成绩”）。<br/>
• <strong>局部 E-R 图集成全局 E-R 图——必消除的三大冲突（简答/单选必背！）</strong>：<br/>
  ① <strong>属性冲突</strong>（属性域/数据类型冲突、属性取值单位冲突，如身高一个用 cm 一个用 m）；<br/>
  ② <strong>命名冲突</strong>（<strong>同名异义</strong>或<strong>异名同义</strong>，如“学号”和“学生编号”指同一件事）；<br/>
  ③ <strong>结构冲突</strong>（同一对象在某分图中作实体、在另一分图中作属性；或同一实体在不同分图里属性组成不同；或联系基数在不同分图不同）。集成后还需<strong>消除冗余数据和冗余联系</strong>！""",
                r"""<strong>三、逻辑结构设计：E-R 图转关系模型四大铁律（大题第 2 问满分核心！）</strong>：<br/>
① <strong>实体转换</strong>：每个实体转换为一个独立的关系模式，实体的属性即关系的属性，实体的标识符即该关系的<strong>主码</strong>。<br/>
② <strong>1 : 1 联系</strong>：有两种等价转换法——<strong>常用合并法</strong>：在<strong>任意一方</strong>的关系模式中加入另一方的主码（作为<strong>外码</strong>）以及联系本身的属性（也可单独建关系模式，主码任选一方主码）。<br/>
③ <strong>1 : n 联系</strong>：<strong>将 1 端的主码加入到 n 端的关系模式中作为外码</strong>，同时将联系的属性也加入 n 端！（也可单独建表，主码为 n 端主码；工程与考试首选<strong>并入 n 端</strong>，最简洁无多余表！）。<br/>
④ <strong>m : n 联系</strong>：<strong>必须将联系本身单独转换为一个新的关系模式</strong>！其属性 = 两端实体的主码 + 联系本身的属性；其<strong>主码 = 两端实体主码的组合</strong>（且两端主码各自作为<strong>外码</strong>分别参照对应实体表！注：若是三元 m:n:p 联系，同样单独建表，主码为三端主码组合）。""",
            ],
        ),
        table(
            ["设计阶段", "核心任务与常用策略", "关键产出 / 对应关系"],
            [
                ["<strong>1. 需求分析</strong>（起点）", "调查业务组织，收集分析信息需求与处理需求。", "<strong>数据字典</strong>（最小描述单位是<strong>数据项</strong>）、用户需求说明书"],
                ["<strong>2. 概念结构设计</strong>（关键）", "不依赖具体 DBMS，将需求抽象为概念模型；4 策略：自顶向下、自底向上、逐步扩张、混合。", "<strong>全局 E-R 图</strong>（消除属性/命名/结构冲突与冗余；对应概要设计）"],
                ["<strong>3. 逻辑结构设计</strong>", "将 E-R 图转为具体 DBMS 的逻辑模型（关系模型），结合规范化优化并设计视图（外模式）。", "<strong>关系模式（标明主外码）、视图</strong>（对应详细设计）"],
                ["<strong>4. 物理结构设计</strong>", "确定物理存储结构与存取方法（聚簇、索引、存放位置、系统参数），评判时间/空间/维护代价。", "物理存储结构与索引方案"],
                ["<strong>5. 数据库实施与维护</strong>", "DDL 建库、数据入库（筛选/转格式/输入/校验）、试运行；运维含转储恢复、安全完整、<strong>重组与重构</strong>。", "正式运行并持续调优的数据库系统"],
            ],
        ),
        table(
            ["E-R 转换对象", "转换成的关系模式结构", "主码（PK）确定规则", "外码（FK）确定规则"],
            [
                ["<strong>强实体</strong>", "独立建 1 张关系表", "实体自身的标识符", "—"],
                ["<strong>1 : 1 联系</strong>", "并入<strong>任意一方</strong>实体表（含联系属性）", "保留原表主码不变", "并入的那一列对方主码作<strong>外码</strong>"],
                ["<strong>1 : n 联系</strong>", "并入 <strong>n 端</strong>实体表（含联系属性）", "保留 <strong>n 端原主码</strong>不变", "并入的 1 端主码作 <strong>n 端外码</strong>"],
                ["<strong>m : n 联系</strong>", "<strong>必须单独建 1 张新关系表</strong>（含联系属性）", "<strong>两端实体主码的组合</strong>", "两端主码各自作为<strong>外码</strong>参照原表"],
            ],
        ),
        derivation(
            "教材经典三类 E-R 转换示范逐一验证（为什么 1:n 绝不能把 n 端主码塞进 1 端？）",
            [
                r"""<strong>示范 1（1 : 1 联系：班级 — 管理 — 班长）</strong>：<br/>
<code>班级(<u>班级号</u>, 人数, 班长学号)</code>（外码：<code>班长学号</code> 参照 <code>班长.学号</code>） 与 <code>班长(<u>学号</u>, 姓名, 联系电话)</code>；或者反过来把 <code>班级号</code> 放入 <code>班长</code> 表，二者均合法！""",
                r"""<strong>示范 2（1 : n 联系：学院 — 属于 — 学生）</strong>：<br/>
1 个学院有 $n$ 个学生，1 个学生只属 1 个学院 → 必须把 1 端 <code>学院编号</code> 放入 n 端 <code>学生</code> 表：<br/>
<code>学院(<u>学院编号</u>, 学院名称, 联系电话, 地址)</code>；<br/>
<code>学生(<u>学号</u>, 姓名, 生日, 性别, 专业, 学院编号)</code>（外码：<code>学院编号</code> 参照 <code>学院.学院编号</code>）。<br/>
★ <strong>反证</strong>：如果把 n 端的 <code>学号</code> 塞进 1 端 <code>学院</code> 表，1 个学院对应 2000 个学号，一个单元格塞 2000 个值瞬间违背 1NF 原子性！所以 <strong>1:n 永远只能把 1 端放进 n 端</strong>！""",
                r"""<strong>示范 3（m : n 联系：教师 — 选课/授课 — 学生，带联系属性：学年、学期、课程编号、课程名称）</strong>：<br/>
<code>教师(<u>工号</u>, 姓名, ...)</code>、<code>学生(<u>学号</u>, 姓名, ...)</code>、<br/>
<code>选课(<u>工号, 学号</u>, 学年, 学期, 课程编号, 课程名称)</code>（主码为两端主码组合，若同一对师生多学期上课则需再把 <code>学年, 学期, 课程编号</code> 纳入主码；<code>工号</code>、<code>学号</code> 各自作外码引用原表！）。""",
            ],
        ),
        example(
            "期末 10 分压轴数据库设计大题一条龙：需求 → E-R 图 → 关系模式 → SQL 建表",
            r"""某高校实验室设备管理系统业务需求如下：<br/>
• 共有若干<strong>学院（Dept）</strong>，属性有学院号（Dno）、学院名（Dname）、电话（Tel）；<br/>
• 每个学院下设多个<strong>实验室（Lab）</strong>，每个实验室只属于 1 个学院，属性有实验室号（Lno）、实验室名（Lname）、面积（Area）；<br/>
• 系统记录多个<strong>项目（Project）</strong>，属性有项目号（Pno）、项目名（Pname）、经费（Budget）；<br/>
• 一个实验室可以承接多个项目，一个项目也可以在多个实验室开展，需记录该项目在该实验室的<strong>开始日期（StartDate）</strong>和<strong>占用工位数（Seats）</strong>。<br/>
请完成：（1）画出概念设计 E-R 图（标明实体、属性、主码及联系基数）；（2）转换为逻辑关系模式，标出全部主码与外码；（3）写出其中“实验室表”和“承接联系表”的建表 SQL 语句。""",
            r"""一步步拆解基数：学院 vs 实验室 = <strong>1 : n</strong>（并入 n 端实验室表！）；实验室 vs 项目 = <strong>m : n</strong>（必须单独建联系表 <code>Undertake</code>，带两个联系属性！）。""",
            [
                r"""<strong>（1）概念结构设计——E-R 图</strong>（下划线为主码）："""
                + diagram(
                    "实验室设备管理系统全局 E-R 图",
                    r""" (Dno*, Dname, Tel)          (Lno*, Lname, Area)            (Pno*, Pname, Budget)
  ┌────────────┐      1    ┌──────┐    n      ┌────────────┐   m    ┌──────┐   n    ┌────────────┐
  │ 学院 Dept  ├───────────◇ 下设 ◇───────────┤ 实验室 Lab ├────────◇ 承接 ◇────────┤ 项目Project│
  └────────────┘           └──────┘           └────────────┘        └──┬───┘        └────────────┘
                                                                       │ (联系属性)
                                                             (StartDate, Seats)
  注: 带 * 号的属性为主码属性（卷面手绘时请用椭圆形加下划线表示）""",
                ),
                r"""<strong>（2）逻辑结构设计——转换为 4 个关系模式（含主码与外码）</strong>：<br/>
• <code>Dept(<u>Dno</u>, Dname, Tel)</code> —— 主码：<code>Dno</code>，无外码；<br/>
• <code>Lab(<u>Lno</u>, Lname, Area, Dno)</code> —— 主码：<code>Lno</code>；外码：<code>Dno</code> 参照 <code>Dept(Dno)</code>（将 1:n 的 1 端主码并入 n 端！）；<br/>
• <code>Project(<u>Pno</u>, Pname, Budget)</code> —— 主码：<code>Pno</code>，无外码；<br/>
• <code>Undertake(<u>Lno, Pno</u>, StartDate, Seats)</code> —— 主码：<code>(Lno, Pno)</code>；外码：<code>Lno</code> 参照 <code>Lab(Lno)</code>，<code>Pno</code> 参照 <code>Project(Pno)</code>（m:n 联系单独成表！）。""",
                r"""<strong>（3）<code>Lab</code> 表与 <code>Undertake</code> 表建表 SQL</strong>："""
                + code_block(
                    r"""CREATE TABLE Lab (
    Lno CHAR(8) PRIMARY KEY,
    Lname VARCHAR(40) NOT NULL,
    Area NUMERIC(8, 2),
    Dno CHAR(6) NOT NULL,
    FOREIGN KEY (Dno) REFERENCES Dept(Dno)
);

CREATE TABLE Undertake (
    Lno CHAR(8),
    Pno CHAR(10),
    StartDate DATE,
    Seats INT CHECK (Seats > 0),
    PRIMARY KEY (Lno, Pno),
    FOREIGN KEY (Lno) REFERENCES Lab(Lno),
    FOREIGN KEY (Pno) REFERENCES Project(Pno)
);"""
                ),
            ],
            r"""<strong>满分自检 4 项</strong>：① E-R 图里有没有给联系标清 <code>1:n</code> 和 <code>m:n</code>？✅ ② 联系属性 <code>StartDate, Seats</code> 是不是挂在菱形上而不是错挂到实体上？✅ ③ 关系模式是否漏标外码参照关系？✅ ④ <code>Undertake</code> 复合主码是否写在表级？✅""",
            tag="期末10分设计压轴大题",
        ),
        warn(
            "第 6 章数据库设计高频避坑",
            [
                r"""<strong>坑 1（数据字典的产出阶段与最小单位）</strong>：数据字典是<strong>需求分析阶段</strong>的核心产物，其最小描述单位是<strong>数据项</strong>！""",
                r"""<strong>坑 2（E-R 集成三大冲突漏背）</strong>：<strong>属性冲突、命名冲突、结构冲突</strong>（简答/选择超高频！）。""",
                r"""<strong>坑 3（多值属性 / 派生属性画法）</strong>：多值属性画<strong>双线椭圆</strong>，派生属性画<strong>虚线椭圆</strong>，弱实体画<strong>双线矩形</strong>！""",
                r"""<strong>坑 4（重组 vs 重构记反！）</strong>：<strong>重组</strong>仅调物理存储空间、<strong>不改逻辑和物理结构</strong>；<strong>重构</strong>会部分修改模式和内模式！""",
            ],
        ),
        tip(
            "战德臣速记口诀",
            r"""<strong>“需概逻物实五步走：需求出字典，概念画 E-R（消属名结三冲突），逻辑转表定主外（1:1 任并、1:n 并 n 端、m:n 单建表），物理调索引，运维重组不动构、重构改模式！”</strong>""",
        ),
    ),
]
