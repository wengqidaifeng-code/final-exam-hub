# -*- coding: utf-8 -*-
"""数据库原理（王珊/萨师煊版 + 哈工大战德臣 MOOC）第 2 章（ch=1）：关系数据库。"""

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

DB_CH1_SECTIONS = [
    section(
        "db-ch1-s1",
        "本章考试地位与考纲定位",
        "考情总览",
        r"""<div class="sgMeta">
<strong>考试范围：</strong>2.1–2.5（<strong>2.5.1 元组关系演算</strong> 和 <strong>2.5.2 域关系演算</strong> 本次考试不考）<br/>
<strong>主要题型：</strong>计算题、选择题、判断题、问答题<br/>
<strong>整理说明：</strong>完整覆盖关系模型数学定义、三大完整性与违约处理表（与第 4 章深度衔接）以及 <strong>2.4 关系代数核心计算大题</strong>。
</div>""",
        intuition(
            "本章零基础学习地图：把“一张普通的二维表”，升级成严谨的集合代数运算机器！",
            [
                r"""第 2 章《关系数据库》是整门课的<strong>数学地基</strong>——后面你写的所有 SQL 查询、建表约束、范式分解，底层全建立在这一章的 3 块基石上：<br/>
• <strong>基石 1（表怎么定义？2.1）</strong>：域 → 笛卡尔积 → 扁平二维表（关系）→ 模式（静态）vs 实例（动态）→ 超码 / 候选码 / 主码 / 外码；<br/>
• <strong>基石 2（表怎么不存脏数据？2.2）</strong>：<strong>三大完整性</strong>（实体完整性主码非空唯一 + 参照完整性外码对应主码或空 + 用户自定义完整性）与 4 种违约处理策略；<br/>
• <strong>基石 3（怎么用数学公式查表？2.4 关系代数——期末计算题重中之重！）</strong>：4 种传统集合运算（$\cup, -, \cap, \times$）+ 4 种专门关系运算（选择 $\sigma$、投影 $\Pi$、连接 $\bowtie$、<strong>除法 $\div$</strong>）！吃透这一章，第 3 章 SQL 查询立刻降维打击！""",
            ],
        ),
        diagram(
            "第 2 章《关系数据库》核心架构与运算全景",
            r"""  关系模型三要素
  ├── 1. 关系数据结构 (2.1): 域 → 笛卡尔积 → 扁平二维表(关系) ｜ 码: 超码 ⊇ 候选码 ⊇ 主码 + 外码
  ├── 2. 关系完整性   (2.2): ① 实体完整性(主码非空唯一) ② 参照完整性(外码引主码或NULL) ③ 用户自定义
  └── 3. 关系数据操作 (2.4): 关系代数 8 大运算符（期末必考写式/读式/算结果!）
         ├── 传统集合(要求同构): 并(∪) ｜ 差(−) ｜ 交(∩) ｜ 笛卡尔积(×,无同构限制)
         └── 专门关系运算:       选择(σ行) ｜ 投影(Π列去重) ｜ 连接(⋈自然/等值/外连接) ｜ 除法(÷“全部”!)""",
            "高能提示：2.5.1 元组关系演算与 2.5.2 域关系演算本次不考，把 80% 精力砸在【2.2 三大完整性】和【2.4 关系代数（尤其是自然连接、差和除法÷）】上！",
        ),
    ),
    section(
        "db-ch1-s2",
        "一、2.1 关系模型的基本概念",
        "核心考点",
        intuition(
            "战德臣式生活类比：“笛卡尔积是所有可能搭配的巨型菜单，关系只是真正成交的订单子集！”",
            [
                r"""假设宿舍里男生集合 $D_1 = \{\text{张三}, \text{李四}\}$、女生集合 $D_2 = \{\text{小红}, \text{小美}, \text{小丽}\}$。把男生和女生两两穷举配对，一共能配出 $2 \times 3 = 6$ 对组合——这就是数学上的<strong>笛卡尔积（$D_1 \times D_2$）</strong>！""",
                r"""但现实世界里并不是每对都成了情侣，可能只有 <code>(张三, 小红)</code> 和 <code>(李四, 小丽)</code> 这 2 对有真实语义——从笛卡尔积里挑出这有意义的 2 行装进一张二维表，就叫一个<strong>关系（Relation）</strong>！而每张表就像一份极度规矩的 Excel：<strong>表头只能 1 行、不能合并单元格、不能表里套小表</strong>！""",
            ],
        ),
        principle(
            "核心概念：关系三要素、数学定义、模式 vs 实例与四类码（超/候选/主/外码）",
            [
                r"""<strong>一、关系模型的三要素</strong>：① <strong>关系数据结构</strong>（静态特性：扁平二维表）；② <strong>关系数据操作</strong>（动态特性：查询与增、删、改）；③ <strong>关系完整性约束</strong>（限定合法状态及状态变化，保证正确、有效、相容）。""",
                r"""<strong>二、数学定义四连击</strong>：<br/>
• <strong>域（Domain）</strong>：一组具有相同数据类型的值的集合（如性别域 $\{\text{男}, \text{女}\}$）；域中允许的不同取值个数称为<strong>域的基数</strong>（如性别域基数为 2）。<br/>
• <strong>笛卡尔积</strong>：若干域 $D_1 \times D_2 \times \dots \times D_n$ 的所有有序组合，其中每个元素 $(d_1, d_2, \dots, d_n)$ 称为 <strong>$n$ 元组</strong>（表中一行），每个值 $d_i$ 称为<strong>分量</strong>；笛卡尔积总行数等于各域基数的连乘积 $\prod_{i=1}^n |D_i|$！<br/>
• <strong>关系（Relation）</strong>：笛卡尔积的有意义<strong>子集</strong>，表现为一个<strong>“扁平”的二维表</strong>，必须满足三条铁律：① <strong>表头只有一行</strong>；② <strong>不能表中套表（满足第一范式 1NF 原子性）</strong>；③ <strong>每行每列交叉处只能有单一不可再分的数据</strong>！（补充：因为关系本质是集合，所以<strong>任意两行不能完全相同、行序无关、列序无关、同一列必须来自同一域</strong>！）""",
                r"""<strong>三、模式（Schema）vs 实例（Instance）</strong>：<br/>
• <strong>关系模式</strong> $R(U)$ 或 $R(A_1, A_2, \dots, A_n)$：对关系逻辑结构的描述（即表名 + 列名与类型约束），是<strong>静态、相对稳定</strong>的；<br/>
• <strong>关系实例（关系状态）</strong>：关系在某一时刻所包含元组的具体集合（表中实际行数据），是<strong>动态、随增删改不断变化</strong>的！<br/>
• 同理，<strong>关系数据库模式</strong>（所有表结构的集合）是静态的，<strong>关系数据库实例</strong>（所有表某时刻行数据的集合）是动态的！""",
                r"""<strong>四、四类“码（Key）”精准区分（贯穿全书的核心！）</strong>：<br/>
• <strong>超码（Superkey）</strong>：能唯一标识一个元组的一个或多个属性的集合（哪怕塞了多余属性，如 <code>(学号, 姓名)</code> 也是超码！）；<br/>
• <strong>候选码（Candidate Key）</strong>：<strong>不含多余属性的极小超码</strong>——即不存在能唯一识别元组的真子集的超码（一张表可有多个候选码，如学生表里的 <code>学号</code> 和 <code>身份证号</code>！）；<br/>
• <strong>主码（Primary Key）</strong>：从多个候选码中人为选定<strong>唯一一个</strong>作为日常标识元组的码（书写时加下划线）；<br/>
• <strong>外码（Foreign Key）</strong>：若关系 $R$ 中的属性集 $F$ 引用（对应）关系 $S$ 的主码（或候选码）$K_S$，则称 $F$ 是 $R$ 的<strong>外码</strong>——称 <strong>$R$ 为参照关系（子表）</strong>，<strong>$S$ 为被参照关系/目标关系（父表）</strong>！<strong>超高频考点</strong>：① $F$ 与 $K_S$ <strong>必须定义在同一个域上</strong>（数据类型语义一致）；② <strong>属性名不一定相同</strong>（例如员工表 <code>MgrNo</code> 可以引用员工表自身的主码 <code>EmpNo</code>——同一张表也可自参照！）。""",
            ],
        ),
        table(
            ["概念", "数学/逻辑含义", "核心特征与常见考点"],
            [
                [r"<strong>关系模式</strong> $R(A_1,\dots,A_n)$", "对关系逻辑结构的描述（型）", "<strong>静态、稳定</strong>"],
                ["<strong>关系实例</strong>", "关系在某一时刻包含元组的集合（值）", "<strong>动态、不断变化</strong>"],
                ["<strong>超码</strong>", "能唯一确定元组的属性集（可含多余列）", "所有候选码的超集都是超码；全属性集 $U$ 必是超码"],
                ["<strong>候选码</strong>", "<strong>极小超码</strong>（真子集均不能唯一标识）", "一张表可有多组；候选码中的属性称<strong>主属性</strong>"],
                ["<strong>主码</strong>", "从候选码中选定的一个", "一张表<strong>只能有 1 个主码</strong>，主码可由多列复合构成"],
                ["<strong>外码</strong>", "参照关系 $R$ 中引用被参照关系 $S$ 主码的属性集", "<strong>必须同域，列名可不同</strong>；$R$ 与 $S$ 可以是同一张表！"],
            ],
        ),
        diagram(
            "超码、候选码、主码包含关系 & 外码参照方向示意",
            r"""  【码的集合层级】                            【外码参照方向 (子表 → 父表)】
  ┌─────────────────────────────────┐        参照关系 R (子表: SC)          被参照关系 S (父表: Student)
  │ 超码: {Sno}, {ID}, {Sno,Sname}  │        ┌──────┬─────┬───────┐        ┌──────┬───────┬──────┐
  │  ┌───────────────────────────┐  │        │ Sno* │ Cno │ Grade │───────►│ Sno  │ Sname │ Dept │
  │  │ 候选码: {Sno}, {ID}       │  │        │(外码)│     │       │ 引用    │(主码)│       │      │
  │  │  ┌─────────────────────┐  │  │        └──────┴─────┴───────┘        └──────┴───────┴──────┘
  │  │  │ 主码: {Sno} (唯一)  │  │  │        ★ 关键: SC.Sno 与 Student.Sno 必须【同域】, 列名可不同!
  │  │  └─────────────────────┘  │  │
  │  └───────────────────────────┘  │""",
            "记住主从方向：含外码的表是【参照关系（子表）】，被外码指向主码的表是【被参照关系（父表）】！",
        ),
        formula(
            "笛卡尔积规模计算公式",
            [
                r"""设域 $D_1, D_2, \dots, D_n$ 的基数分别为 $m_1, m_2, \dots, m_n$，则笛卡尔积 $D_1 \times D_2 \times \dots \times D_n$ 的<strong>元组总数（行数）</strong>与<strong>目/度（列数）</strong>为：""",
                r"""$$\text{列数（目/度）} = n, \qquad \text{元组总数（基数）} = \prod_{i=1}^{n} m_i = m_1 \times m_2 \times \dots \times m_n$$""",
            ],
        ),
        example(
            "高频辨析例题：超码/候选码/主码/外码与笛卡尔积计算",
            r"""（1）【概念辨析】已知学生表 <code>Student(Sno, IDCard, Sname, Age, DeptNo)</code>（其中学号 <code>Sno</code> 和身份证号 <code>IDCard</code> 均唯一且非空，院系号 <code>DeptNo</code> 引用学院表 <code>Dept(Dno, Dname)</code> 的主码 <code>Dno</code>）。请指出该表的：① 候选码；② 举 2 个不是候选码的超码；③ 若选 <code>Sno</code> 作主码，外码是什么？参照关系和被参照关系分别是谁？列名 <code>DeptNo</code> 与 <code>Dno</code> 不同是否合法？<br/>
（2）【判断】关系模式是静态的，关系实例是动态的；在一个合法的关系实例中，允许出现两行完全相同的元组。（ ）""",
            r"""紧扣“候选码=极小超码”“超码=含候选码的任何属性集”“外码只要求同域、不要求同名”“关系是集合、绝不能有重复行”四条铁律！""",
            [
                r"""<strong>（1）四类码精准解析</strong>：<br/>
• ① <strong>候选码</strong>：<code>{Sno}</code> 和 <code>{IDCard}</code>（各自都能唯一确定一个学生，且单属性无非空真子集）；<br/>
• ② <strong>非候选码的超码</strong>：例如 <code>{Sno, Sname}</code>、<code>{Sno, IDCard}</code>、<code>{IDCard, Age}</code>（能唯一标识元组，但删掉多余属性后仍能唯一标识，故不是极小超码！）；<br/>
• ③ <strong>外码与参照方向</strong>：<code>DeptNo</code> 是 <code>Student</code> 表的外码；<strong>参照关系</strong>是 <code>Student</code>，<strong>被参照关系</strong>是 <code>Dept</code>；<br/>
• ④ <strong>列名不同合法！</strong>外码只要求与被参照主码定义在<strong>同一个域</strong>上，<strong>不要求属性名相同</strong>！""",
                r"""<strong>（2）错误（×）</strong>：前半句“模式静态、实例动态”完全正确；后半句错——关系在数学上是元组的<strong>集合</strong>，集合具有互异性，<strong>绝不允许存在两个完全相同的元组</strong>（因为存在候选码唯一标识每一行）！""",
            ],
            r"""易错核验：如果问“一个关系的外码，能不能引用本关系自己的主码？”答：<strong>完全可以！</strong>典型例子是员工表 <code>Emp(Eno, Ename, ManagerNo)</code> 中的 <code>ManagerNo</code> 引用本表的主码 <code>Eno</code>，或者课程表的“先修课号 <code>Cpno</code>”引用本表主码 <code>Cno</code>！""",
            tag="概念核心必考题",
        ),
        warn(
            "高频考场避坑清单",
            [
                r"""<strong>坑 1（超码 vs 候选码）</strong>：候选码<strong>一定是</strong>超码，但超码<strong>不一定是</strong>候选码（候选码必须是<strong>极小</strong>超码！）。""",
                r"""<strong>坑 2（外码列名相同？）</strong>：外码与被参照主码<strong>必须同域，但不必同名</strong>！且外码<strong>允许取空值 <code>NULL</code></strong>（除非它同时又是本表主码的一部分！）。""",
                r"""<strong>坑 3（关系能否有表套表？）</strong>：<strong>不能！</strong>关系模型要求二维表必须扁平，每格数据必须原子不可再分！""",
            ],
        ),
        tip(
            "战德臣速记口诀",
            r"""<strong>“域是值集笛乘积，扁平子集叫关系；模式静态实例动，表里无重无嵌套；超码能定可冗余，极小超码是候选，选一为主外引父，同域不求名相同！”</strong>""",
        ),
    ),
    section(
        "db-ch1-s3",
        "二、2.2 关系模型的完整性",
        "融合参考 PDF 第五章",
        intuition(
            "战德臣式生活类比：“门卫三道安检门”——没身份证不准进（实体）、查无此人不准挂靠（参照）、年龄不能 -5 岁（自定义）！",
            [
                r"""数据库里如果随便乱填数据——比如插入一个<strong>没有学号</strong>的学生、给一个<strong>根本不存在的学号 999999</strong> 录入成绩、把学生年龄写成 <strong>-20 岁</strong>——整个系统瞬间变成垃圾场！""",
                r"""于是关系模型立下<strong>三大完整性铁律</strong>，像三道硬核安检门：<br/>
• <strong>安检门 1（实体完整性）</strong>：每个实体必须有唯一身份牌——<strong>主码既不能重复，也不能有任何一列为空（NULL）</strong>！（注意：复合主码只要有一列为空就违规！）；<br/>
• <strong>安检门 2（参照完整性）</strong>：成绩表（子表）里的学号（外码），要么老老实实在学生表（父表）里<strong>确有其人</strong>，要么干脆留空 <code>NULL</code>（如果允许的话），绝不能编造幽灵学号！<br/>
• <strong>安检门 3（用户自定义完整性）</strong>：各行各业自己的业务规矩，比如性别只能男/女、成绩必须在 0~100 之间、结束日期必须晚于开始日期！""",
            ],
        ),
        principle(
            "核心概念：完整性定义、三大功能与三大完整性（含参照完整性 4 种违约表）",
            [
                r"""<strong>数据库完整性的精确定义（试卷判断原题！）</strong>：指数据的<strong>正确性</strong>（数据符合现实世界语义、反映当前实际状况）和<strong>相容性</strong>（同一对象在不同表中的数据符合逻辑、不互相矛盾）。<strong>注意排雷：千万不要把“相容性”看成“隔离性”或“安全性”！</strong>""",
                r"""<strong>DBMS 维护完整性必须提供的三大功能</strong>：① <strong>提供定义完整性约束条件的机制</strong>（如 SQL 中的 <code>PRIMARY KEY / FOREIGN KEY / CHECK</code>）；② <strong>提供完整性检查的方法</strong>；③ <strong>进行违约处理</strong>（发现违约时拒绝执行或触发级联操作）。""",
                r"""<strong>① 实体完整性（必须满足）</strong>：若属性（组）$K$ 是基本关系 $R$ 的<strong>主码</strong>，则 $K$ 的<strong>每一个主属性都不能取空值 <code>NULL</code></strong>，且主码属性取值的组合<strong>必须唯一（不能重复）</strong>。<br/>
• <strong>检查与违约处理</strong>：插入或修改主码时，检查主码是否唯一、是否含空值；只要不唯一或任一主属性为空，直接<strong>拒绝</strong>！""",
                r"""<strong>② 参照完整性（必须满足）</strong>：若属性（组）$F$ 是参照关系 $R$（子表，如 <code>SC</code>）的外码，它与被参照关系 $S$（父表，如 <code>Student</code>）的主码 $K_S$ 相对应，则对 $R$ 中每个元组在 $F$ 上的取值，<strong>必须满足以下两者之一</strong>：① <strong>等于 $S$ 中某个元组的主码值</strong>；② <strong>或者取空值 <code>NULL</code></strong>（若 $F$ 本身同时也是 $R$ 的主码组成部分，受实体完整性限制此时不能为 <code>NULL</code>！）。""",
                r"""<strong>③ 用户自定义完整性</strong>：针对某一具体关系数据库的业务语义约束。<br/>
• <strong>属性上的约束（列级）</strong>：非空 <code>NOT NULL</code>、列值唯一 <code>UNIQUE</code>、条件检查 <code>CHECK</code>；<br/>
• <strong>元组上的约束（表级）</strong>：在 <code>CREATE TABLE</code> 中用 <code>CHECK</code> 定义同一元组内<strong>多个不同属性之间</strong>的相互约束（如 <code>CHECK (end_date &gt;= start_date)</code>）；<br/>
• <strong>检查与违约处理</strong>：插入元组或修改属性值时自动检查，不满足一律<strong>拒绝</strong>！""",
            ],
        ),
        table(
            ["被参照表 / 父表（如 Student）", "参照表 / 子表（如 SC）", "破坏风险说明", "违约处理策略（必背！）"],
            [
                ["（无操作，但可能找不到对应主码）", "<strong>插入元组</strong>", "子表插了一个父表里根本不存在的学号", "<strong>一律拒绝！</strong>"],
                ["（无操作，但新外码可能找不到对应主码）", "<strong>修改外码值</strong>", "子表把外码改成了父表里不存在的值", "<strong>一律拒绝！</strong>"],
                ["<strong>删除元组</strong>", "（子表里还有行引用着被删父行）", "删掉父表某学生，导致子表选课记录变“孤儿”", "<strong>拒绝（默认）/ 级联删除 / 设置为空值</strong>"],
                ["<strong>修改主码值</strong>", "（子表里还有行引用着旧主码值）", "改了父表某学生学号，子表外码悬空", "<strong>拒绝（默认）/ 级联修改 / 设置为空值</strong>"],
            ],
        ),
        diagram(
            "参照完整性 4 种违约情形“子表一律拒绝、父表三种选择”记忆图",
            r"""  【子表（参照表 SC）动手】                   【父表（被参照表 Student）动手】
   ① 插入新行 (外码无效) ──► ❌ 拒绝!          ③ 删除老行 (被子表引用) ──► ① 拒绝 (RESTRICT,默认)
   ② 修改外码 (新值无效) ──► ❌ 拒绝!          ④ 修改主码 (被子表引用) ──► ② 级联 (CASCADE)
                                                                        ③ 置空 (SET NULL, 需允许空)""",
            "秒记诀窍：子表胡乱造外码？没商量，直接【拒绝】！父表要删/改自己主码影响子表？给父表三条路：【拒绝、级联、置空】！",
        ),
        derivation(
            "深度思考：为什么 SC(Sno, Cno, Grade) 里的外码 Sno 不能取 NULL，而 Student(Sno, Sname, DeptNo) 里的外码 DeptNo 却可以取 NULL？",
            [
                r"""在 <code>Student</code> 表中，主码是 <code>Sno</code>，外码 <code>DeptNo</code> 是非主属性。一名刚录取还未分配学院的新生，暂时把 <code>DeptNo</code> 设为 <code>NULL</code>，既满足实体完整性（<code>Sno</code> 非空唯一），也满足参照完整性（外码可为空）！""",
                r"""但在选课表 <code>SC(Sno, Cno, Grade)</code> 中，主码是复合主码 <strong><code>(Sno, Cno)</code></strong>，外码 <code>Sno</code> 同时也是主码的一部分！""",
                r"""由于<strong>实体完整性优先且强制要求主码的每一个属性都不能为空</strong>，所以 <code>SC.Sno</code> 绝对不允许取 <code>NULL</code>！这也意味着如果在父表 <code>Student</code> 删人时给 <code>SC.Sno</code> 配 <code>ON DELETE SET NULL</code> 会与实体完整性冲突报错！""",
            ],
        ),
        example(
            "高频判断 + 违约分析实战题",
            r"""（1）【试卷真题判断】数据库的完整性是指数据的正确性和隔离性。（ ）<br/>
（2）【场景分析】已知部门表 <code>Dept(Dno, Dname)</code>（主码 <code>Dno</code>）与员工表 <code>Emp(Eno, Ename, Dno)</code>（主码 <code>Eno</code>，外码 <code>Dno</code> 参照 <code>Dept.Dno</code>，且 <code>Emp.Dno</code> 允许为空）。判断以下 4 个操作是否可能破坏参照完整性，若破坏应如何处理：<br/>
① 向 <code>Dept</code> 表插入一个新部门 <code>('D09', 'AI研究院')</code>；<br/>
② 向 <code>Emp</code> 表插入员工 <code>('E100', '张三', NULL)</code>；<br/>
③ 将 <code>Emp</code> 表中员工 <code>'E001'</code> 的 <code>Dno</code> 修改为不存在的 <code>'D99'</code>；<br/>
④ 删除 <code>Dept</code> 表中仍有员工所属的部门 <code>'D01'</code>。""",
            r"""第（1）题死盯“正确性 + 相容性”；第（2）题逐一对照“父表插不管子表、子表外码可为空但不可胡编、父表删引三策略”精准判断！""",
            [
                r"""<strong>（1）错误（×）</strong>：数据库的完整性是指数据的<strong>正确性和相容性</strong>（隔离性是第 11 章事务并发控制的 ACID 特性之一，与完整性概念不同！）。""",
                r"""<strong>（2）4 个操作逐一判别</strong>：<br/>
• ① <strong>不破坏</strong>：往父表新增一条部门记录，不会让子表任何已有外码悬空！<br/>
• ② <strong>不破坏！</strong>因为 <code>Emp.Dno</code> 不是主码且允许为空，按参照完整性定义，外码可以取 <code>NULL</code>（代表暂未定岗的新员工）！<br/>
• ③ <strong>破坏参照完整性！</strong>属于“修改子表外码值”违约，处理策略为<strong>拒绝执行</strong>！<br/>
• ④ <strong>破坏参照完整性！</strong>属于“删除父表被引元组”违约，处理策略可设为<strong>拒绝（默认 RESTRICT）/ 级联删除（CASCADE）/ 将对应员工的 <code>Dno</code> 设为 <code>NULL</code>（SET NULL）</strong>！""",
            ],
            r"""补充辨析：<strong>数据库完整性 vs 数据库安全性</strong>怎么区分？<br/>
• <strong>完整性</strong>：防<strong>合法用户</strong>不小心录入不合语义的<strong>脏数据/错误数据</strong>（正确性+相容性）；<br/>
• <strong>安全性</strong>：防<strong>非法/越权用户</strong>故意窃取、篡改或破坏数据（防黑客与越权访问）！""",
            tag="真题+违约分析题",
        ),
        warn(
            "三大完整性高频避坑清单",
            [
                r"""<strong>坑 1</strong>：完整性 = <strong>正确性 + 相容性</strong>（绝不是“正确性 + 隔离性”或“正确性 + 安全性”！）。""",
                r"""<strong>坑 2</strong>：实体完整性要求复合主码中<strong>每一个主属性</strong>都不可为空（不是“只要不全为空就行”！）。""",
                r"""<strong>坑 3</strong>：参照完整性中，外码<strong>可以取 <code>NULL</code></strong>（前提是该外码不属于本表主码且未加 <code>NOT NULL</code>），并不是“必须等于父表某个主码值”！""",
            ],
        ),
        tip(
            "名师速记口诀",
            r"""<strong>“完整正确又相容，定义检查带违约；实体主码非空唯，参照外码引父或留空；子插子改一律拒，父删父改三选一（拒/级/空）；自定义靠 CHECK 管列与行！”</strong>""",
        ),
    ),
    section(
        "db-ch1-s4",
        "三、2.4 关系代数",
        "计算题核心",
        intuition(
            "战德臣封神类比：“选行用剪刀 σ，选列用竖刀 Π，两表拼一起用胶水 ⋈，遇到‘全部/所有’祭出终极神器除法 ÷！”",
            [
                r"""关系代数就是用<strong>数学符号公式</strong>操作二维表！很多零基础同学一看到希腊字母 $\sigma、\Pi、\bowtie、\div$ 就头皮发麻，其实它们全是 SQL 查询的“数学原型”：<br/>
• <strong>选择 $\sigma_p(R)$</strong> ＝横着切（对应 SQL 的 <code>WHERE</code>，筛掉不满足条件 $p$ 的行）；<br/>
• <strong>投影 $\Pi_A(R)$</strong> ＝竖着切（对应 SQL 的 <code>SELECT DISTINCT</code>，只留下你想要的列，<strong>并自动删掉重复行！</strong>）；<br/>
• <strong>自然连接 $R \bowtie S$</strong> ＝自动找两张表<strong>同名列值相等</strong>的行粘成一行，<strong>并把重复的同名列合并成 1 列</strong>（如果某些行死活找不到对象就会被扔掉，叫<strong>悬浮元组</strong>；想挽留悬浮元组就用<strong>外连接</strong>补 <code>NULL</code>！）；<br/>
• <strong>除法 $R \div S$</strong> ＝专门解决<strong>“查选修了【全部】课程的学生”</strong>这类全称量词难题——把谁的“选课清单（象集）”完完整整包住了全部课程表 $S$，谁就是胜利者！""",
            ],
        ),
        principle(
            "核心概念：三大考核方式、传统集合 4 运算、专门关系 4 运算及更名/赋值",
            [
                r"""<strong>期末三大考核方式</strong>：① 根据中文题意写出关系代数表达式；② 读懂给定表达式并用自然语言解释其语义；③ 给定具体数据表，手算列出表达式的最终输出表！""",
                r"""<strong>一、传统集合运算（$\cup, -, \cap$ 必须满足“相容/同构条件”：两关系属性数相同且对应属性来自同一域；笛卡尔积 $\times$ 无此限制！）</strong>：<br/>
• <strong>并 $R \cup S$</strong>：属于 $R$ 或属于 $S$ 的元组（自动去重）；<br/>
• <strong>差 $R - S$</strong>：属于 $R$ 但不属于 $S$ 的元组（<strong>不满足交换律：$R - S \ne S - R$</strong>；查询“<strong>没有……的</strong>”必用差运算！）；<br/>
• <strong>交 $R \cap S$</strong>：同时属于 $R$ 和 $S$ 的元组（可用差表示：$R \cap S = R - (R - S)$）；<br/>
• <strong>广义笛卡尔积 $R \times S$</strong>：若 $R$ 为 $N$ 列 $x$ 行、$S$ 为 $M$ 列 $y$ 行，结果固定为 <strong>$(N + M)$ 列、$(x \times y)$ 行</strong>！""",
                r"""<strong>二、专门关系运算（4 大核心 + 外连接）</strong>：<br/>
• <strong>选择 $\sigma_F(R)$</strong>：水平方向按逻辑条件 $F$ 筛选行（列数不变，行数减少或不变）；<br/>
• <strong>投影 $\Pi_A(R)$</strong>：垂直方向抽取指定列 $A$，<strong>并自动去除重复元组</strong>（列数减少，行数也可能减少！）；<br/>
• <strong>$\theta$ 连接与等值连接 $R \bowtie_{A=B} S$</strong>：先做笛卡尔积 $R \times S$，再按 $A=B$ 选行——<strong>保留两侧参与连接的重复属性列</strong>（若 $R$ 有 $N$ 列、$S$ 有 $M$ 列，等值连接结果仍为 <strong>$N + M$ 列</strong>！）；<br/>
• <strong>自然连接 $R \bowtie S$</strong>：最特殊的等值连接！自动按两表<strong>所有同名公共属性全部相等</strong>进行连接，<strong>并且去掉重复属性列</strong>（设公共属性有 $k$ 列，结果列数为 <strong>$N + M - k$ 列</strong>！特例：若两表<strong>没有任何公共属性</strong>，自然连接直接退化为<strong>笛卡尔积 $R \times S$</strong>！）；<br/>
• <strong>外连接（左外 ⟕ / 右外 ⟖ / 全外 ⟗）</strong>：自然连接中被抛弃的未匹配行称<strong>悬浮元组</strong>——左外保留左表全部悬浮元组、右外保留右表、全外保留两边，缺失列一律填 <code>NULL</code>！<br/>
• <strong>除运算 $R \div S$</strong>：设 $R(X, Y)$、$S(Y, Z)$（$Y$ 为两表公共属性组），则 $R \div S$ 的结果属性列为 <strong>$X$（在 $R$ 中但不在 $S$ 中的属性）</strong>，元组 $x$ 入选当且仅当：$x$ 在 $R$ 中的<strong>象集 $Y_x$ 包含 $S$ 在 $Y$ 上的投影 $\Pi_Y(S)$</strong>！""",
                r"""<strong>三、更名与赋值运算</strong>：① <strong>更名 $\rho_x(E)$</strong>（为表达式结果或属性重命名，<strong>自身连接</strong>时如“找先修课的先修课”必须先更名防列名冲突！）；② <strong>赋值 $\leftarrow$</strong>（把中间步骤赋给临时关系变量，让复杂大题层次分明！）。<br/>
★ <strong>五种基本运算（完备集，客观题必考！）</strong>：<strong>并（$\cup$）、差（$-$）、笛卡尔积（$\times$）、选择（$\sigma$）、投影（$\Pi$）</strong>——其余交、连接、除全都能由这 5 种基本运算推导出来！""",
            ],
        ),
        table(
            ["运算名称", "符号", "结果列数 / 去重规则", "SQL 语义直觉 / 题眼关键词"],
            [
                ["<strong>并 / 交 / 差</strong>", r"$R \cup S,\ R \cap S,\ R - S$", "列数不变；集合自动去重", "并=或；交=既…又…；<strong>差=没做过…/至少不…</strong>"],
                ["<strong>笛卡尔积</strong>", r"$R \times S$", r"$N+M$ 列，$x\times y$ 行", "穷举所有行组合（无连接条件）"],
                ["<strong>选择</strong>", r"$\sigma_p(R)$", "列数不变（切行）", "对应 SQL <code>WHERE</code>"],
                ["<strong>投影</strong>", r"$\Pi_A(R)$", "仅留 $A$ 列，<strong>自动去重行</strong>", "对应 SQL <code>SELECT DISTINCT</code>"],
                ["<strong>等值连接</strong>", r"$R \bowtie_{A=B} S$", r"<strong>保留重复列</strong>（$N+M$ 列）", "<code>JOIN ... ON R.A = S.B</code>"],
                ["<strong>自然连接</strong>", r"$R \bowtie S$", r"按所有同名列相等连接并<strong>去重列</strong>", "<code>NATURAL JOIN</code>"],
                ["<strong>外连接</strong>", "左外 / 右外 / 全外", "保留对应侧<strong>悬浮元组</strong>，空位填 <code>NULL</code>", "<code>LEFT / RIGHT / FULL OUTER JOIN</code>"],
                ["<strong>除法</strong>", r"$R \div S$", "仅留 $R$ 独有属性 $X$", "题干出现<strong>“全部 / 所有 / 至少选修了某人所选全部”</strong>！"],
            ],
        ),
        formula(
            "除法（÷）象集定义与用五种基本运算推导关系除法的精确公式",
            [
                r"""设 $R$ 的属性集为 $(X, Y)$，$S$ 的属性集为 $(Y, Z)$（公共属性集为 $Y$）：<br/>
① <strong>象集（Image Set）定义</strong>：对于 $R$ 中任意一个 $X$ 值 $x$，它在 $R$ 中对应的所有 $Y$ 值构成的集合称为 $x$ 的象集：$$Y_x = \{ y \mid (x, y) \in R \}$$""",
                r"""② <strong>除运算 $R \div S$ 的精确判定公式</strong>：$$R \div S = \{ x \mid x \in \Pi_X(R) \land \Pi_Y(S) \subseteq Y_x \}$$""",
                r"""③ <strong>用基本运算等价展开（理解本质！）</strong>：$$R \div S = \Pi_X(R) - \Pi_X\Big((\Pi_X(R) \times \Pi_Y(S)) - \Pi_{X,Y}(R)\Big)$$（大白话：<strong>所有候选人 − 漏选了至少一门课的“缺席者” = 全选的学霸！</strong>）""",
            ],
        ),
        derivation(
            "一步步手算关系除法 R ÷ S（象集四步法，绝对零失误！）",
            [
                r"""设选课表 $R(\text{Sno}, \text{Cno}) = \{(S1,C1),(S1,C2),(S1,C3),(S2,C1),(S2,C3),(S3,C1),(S3,C2)\}$，目标课程表 $S(\text{Cno}, \text{Tname}) = \{(C1, T1), (C2, T2)\}$。求 $R \div S$！""",
                r"""<strong>第 1 步（找公共属性 $Y$ 与结果属性 $X$）</strong>：公共属性 $Y = \{\text{Cno}\}$；结果属性 $X = R - S = \{\text{Sno}\}$（注意：$S$ 里的非公共列 <code>Tname</code> 完全不参与除法！）。""",
                r"""<strong>第 2 步（算除数的目标清单 $\Pi_Y(S)$）</strong>：$$\Pi_{\text{Cno}}(S) = \{C1,\ C2\}$$""",
                r"""<strong>第 3 步（逐个列出 $R$ 中每个 $X$ 值的象集 $Y_x$）</strong>：<br/>
• $S1$ 的象集：$Y_{S1} = \{C1,\ C2,\ C3\}$；<br/>
• $S2$ 的象集：$Y_{S2} = \{C1,\ C3\}$；<br/>
• $S3$ 的象集：$Y_{S3} = \{C1,\ C2\}$。""",
                r"""<strong>第 4 步（逐个检验是否满足 $\Pi_Y(S) \subseteq Y_x$）</strong>：<br/>
• $\{C1, C2\} \subseteq \{C1, C2, C3\}$ → <strong>$S1$ 入选！</strong><br/>
• $\{C1, C2\} \not\subseteq \{C1, C3\}$（缺 $C2$）→ $S2$ 淘汰！<br/>
• $\{C1, C2\} \subseteq \{C1, C2\}$ → <strong>$S3$ 入选！</strong><br/>
⇒ 最终输出二维表：$R \div S = \{(\text{Sno}: S1),\ (\text{Sno}: S3)\}$！""",
            ],
        ),
        example(
            "期末必考关系代数大题：四大经典查询模板一网打尽（含差、自身连接、除法！）",
            r"""已知教学数据库三张表：<br/>
• <code>Student(Sno, Sname, Ssex, Sage, Sdept)</code><br/>
• <code>Course(Cno, Cname, Cpno, Ccredit)</code>（<code>Cpno</code> 为先修课号）<br/>
• <code>SC(Sno, Cno, Grade)</code><br/>
请用<strong>关系代数表达式</strong>写出以下 4 个高频查询：<br/>
（1）查询选修了 <code>'C2'</code> 号课程的学生学号和姓名；<br/>
（2）查询<strong>没有</strong>选修 <code>'C2'</code> 号课程的学生学号；<br/>
（3）查询选修了<strong>全部</strong>课程的学生学号和姓名；<br/>
（4）查询至少选修了学号为 <code>'S1'</code> 的学生所选修的<strong>全部</strong>课程的学生学号。""",
            r"""记住关系代数四大题眼速配：① 普通条件筛选连接 → $\Pi(\sigma(R \bowtie S))$；② “没有做过某事” → <strong>全集 − 做过的人（差运算 $-$）</strong>（绝不能直接写 $\sigma_{\text{Cno} \ne \text{'C2'}}(SC)$！）；③ “全部/所有” → <strong>除法 $\div$</strong>！""",
            [
                r"""<strong>（1）选修了 'C2' 的学生学号和姓名</strong>：<br/>
先在 <code>SC</code> 中选出 <code>Cno='C2'</code> 再与 <code>Student</code> 自然连接（先选择后连接效率高），最后投影：$$\Pi_{\text{Sno, Sname}}\big(\sigma_{\text{Cno='C2'}}(SC) \bowtie Student\big)$$""",
                r"""<strong>（2）没有选修 'C2' 的学生学号（超大高频陷阱！）</strong>：<br/>
用全部学生学号减去选修了 <code>'C2'</code> 的学生学号：$$\Pi_{\text{Sno}}(Student) - \Pi_{\text{Sno}}\big(\sigma_{\text{Cno='C2'}}(SC)\big)$$（⚠️ <strong>千万别写 $\Pi_{\text{Sno}}(\sigma_{\text{Cno} \ne \text{'C2'}}(SC))$</strong>！因为如果 S1 同时选了 C1 和 C2，他的 <code>(S1, C1)</code> 行满足 $\text{Cno} \ne \text{'C2'}$，就会把选过 C2 的 S1 错误查出来，还会漏掉一门课都没选的学生！）""",
                r"""<strong>（3）选修了全部课程的学生学号和姓名</strong>：<br/>
第一步先投影出二元关系 <code>(Sno, Cno)</code> 除以全部课程号 <code>Π_Cno(Course)</code>（⚠️ <strong>不能直接用含 <code>Grade</code> 的 <code>SC</code> 去除！</strong>），再自然连接 <code>Student</code> 取姓名：$$\Pi_{\text{Sno, Sname}}\Big(\big(\Pi_{\text{Sno, Cno}}(SC) \div \Pi_{\text{Cno}}(Course)\big) \bowtie Student\Big)$$""",
                r"""<strong>（4）至少选修了 S1 所选全部课程的学生学号</strong>：<br/>
除数换为“S1 所选课程号集合” $\Pi_{\text{Cno}}(\sigma_{\text{Sno='S1'}}(SC))$ 即可：$$\Pi_{\text{Sno, Cno}}(SC) \div \Pi_{\text{Cno}}\big(\sigma_{\text{Sno='S1'}}(SC)\big)$$""",
            ],
            r"""<strong>两大必杀避坑复核</strong>：① 第（3）问为什么一定要先写 $\Pi_{\text{Sno, Cno}}(SC)$ 再做除法，而不能直接写 $SC \div \Pi_{\text{Cno}}(Course)$？因为 <code>SC</code> 还有第三列 <code>Grade</code>！如果不先投影去掉 <code>Grade</code>，结果属性 $X$ 会变成 <code>(Sno, Grade)</code>，那就变成要求“同一个学生用<strong>完全相同的分数</strong>考完所有课”了——荒谬透顶！② 记住第（2）问“没有……”一律用<strong>差运算（全集 − 反面）</strong>！""",
            tag="期末必考压轴母题",
        ),
        warn(
            "关系代数 5 大高发扣分雷区",
            [
                r"""<strong>雷区 1（除法忘了先投影去掉无关列！）</strong>：用 <code>SC(Sno, Cno, Grade)</code> 做除法前，<strong>必须先 $\Pi_{\text{Sno, Cno}}(SC)$ 剥掉 <code>Grade</code> 列</strong>！""",
                r"""<strong>雷区 2（“没选 C2”错写成 $\sigma_{\text{Cno}\ne \text{'C2'}}$！）</strong>：否定全称条件必须用<strong>差运算（$-$）</strong>！""",
                r"""<strong>雷区 3（自然连接 vs 等值连接列数）</strong>：等值连接<strong>保留重复列</strong>（$N+M$ 列），自然连接自动按所有同名列相等连接并<strong>去掉重复列</strong>！""",
                r"""<strong>雷区 4（投影不去重）</strong>：手算 $\Pi_A(R)$ 的结果表时，一定要划掉<strong>完全重复的行</strong>！""",
                r"""<strong>雷区 5（五种基本运算漏背）</strong>：基本完备集是 <strong>$\{\cup, -, \times, \sigma, \Pi\}$</strong>（并、差、笛卡尔积、选择、投影）；交、连接、除都是导出运算！""",
            ],
        ),
        tip(
            "战德臣终极速记口诀",
            r"""<strong>“五基（并差笛选投）打天下；选择横切行，投影竖切去重行；自然连接去重列，外连补 NULL 留悬浮；见到‘没有’全减反（差），见到‘全部’用除法，除法先甩无关列，象集包住除数列！”</strong>""",
        ),
    ),
    section(
        "db-ch1-s5",
        "四、2.5 其他关系数据操作",
        "了解概念即可",
        intuition(
            "战德臣式通俗比喻：“菜谱步骤（关系代数）”vs“只报菜名（关系演算）”——殊途同归的等价表达力！",
            [
                r"""除了上一节像数学公式一样指明“先选行、再连接、再投影”的<strong>关系代数</strong>（偏过程化），关系数据库之父科德还提出过另一派“完全只管提需求、不管怎么算”的逻辑派语言——<strong>关系演算</strong>（基于数理逻辑的谓词演算），又分<strong>元组关系演算</strong>（以一行元组为变量）和<strong>域关系演算</strong>（以单个列属性值为变量）。""",
                r"""本次期末考试已明确说明 <strong>2.5.1 元组关系演算</strong> 和 <strong>2.5.2 域关系演算</strong> 不考具体书写，只需 10 秒记牢它们在客观题中的<strong>三大核心结论</strong>即可稳拿满分！""",
            ],
        ),
        principle(
            "核心概念：三大关系数据语言的等价性与实用语言对应",
            [
                r"""<strong>① 表达能力完全等价（科德关系完备性定理，高频单选/判断！）</strong>：<strong>关系代数</strong>、<strong>安全的元组关系演算</strong>和<strong>安全的域关系演算</strong>三者在表达能力上是<strong>完全等价</strong>的——凡是关系代数能查出来的，两种关系演算也一定能表达，反之亦然！""",
                r"""<strong>② 理论模型与现实实用语言的对应关系（必背！）</strong>：<br/>
• <strong>SQL（Structured Query Language）</strong>：以<strong>关系代数</strong>和元组关系演算为基础的实用数据库语言（教材重点强调：<strong>SQL 是基于关系代数的实用数据库语言</strong>，兼具过程化直觉与声明式简洁）；<br/>
• <strong>QBE（Query By Example，按例查询）</strong>：基于<strong>域关系演算</strong>的表格式图形化查询语言（用户直接在空表格模板里填示例条件，数据库自动反推结果）。""",
                r"""<strong>③ 本次考纲免考说明</strong>：<code>2.5.1 元组关系演算</code> 与 <code>2.5.2 域关系演算</code> 的谓词公式书写<strong>本次考试不考</strong>！""",
            ],
        ),
        table(
            ["理论查询语言", "操作对象 / 风格", "对应经典实用语言", "本次考纲要求"],
            [
                ["<strong>关系代数</strong>", "以<strong>关系（集合）</strong>为运算对象（集合代数）", "<strong>SQL</strong>（结构化查询语言）", "<strong>★ 核心必考大题！</strong>"],
                ["<strong>元组关系演算</strong>", "以<strong>元组（行）</strong>为谓词变量（非过程化）", "ALPHA / QUEL", "2.5.1 书写不考，仅记等价结论"],
                ["<strong>域关系演算</strong>", "以<strong>域（列分量）</strong>为谓词变量（非过程化）", "<strong>QBE</strong>（按例查询）", "2.5.2 书写不考，仅记对应 QBE"],
            ],
        ),
        derivation(
            "桥接预习：从第 2 章“关系代数”无缝过渡到第 3 章“SQL 查询”",
            [
                r"""记住下面这张“翻译词典”，你学第 3 章 SQL 会觉得像复习第 2 章一样轻松：<br/>
• 关系代数 $\Pi_{A_1, A_2}(\dots)$ $\longleftrightarrow$ SQL <code>SELECT DISTINCT A1, A2</code>；<br/>
• 关系代数 $\sigma_p(\dots)$ $\longleftrightarrow$ SQL <code>WHERE p</code>；<br/>
• 关系代数 $R \bowtie S$ $\longleftrightarrow$ SQL <code>R NATURAL JOIN S</code>；<br/>
• 关系代数 $R - S$ $\longleftrightarrow$ SQL <code>EXCEPT</code> / <code>NOT IN</code> / <code>NOT EXISTS</code>；<br/>
• 关系代数 $R \div S$（全部/所有） $\longleftrightarrow$ SQL <strong>双重否定 <code>NOT EXISTS (... NOT EXISTS ...)</code></strong>！""",
            ],
        ),
        example(
            "客观题速练：三大语言等价性与实用语言配对",
            r"""【单选】以下关于关系数据操作语言的叙述中，<strong>正确</strong>的是（ ）。<br/>
A. 关系代数的表达能力强于元组关系演算和域关系演算<br/>
B. SQL 是基于域关系演算的表格式查询语言<br/>
C. QBE（按例查询）是基于域关系演算的实用查询语言，且三者表达能力等价<br/>
D. 关系代数、元组关系演算和域关系演算均属于过程化语言""",
            r"""直接核对“三者等价”“SQL ↔ 关系代数”“QBE ↔ 域关系演算”和“关系演算是非过程化”四个要点！""",
            [
                r"""<strong>逐项解析</strong>：<br/>
• A 错：关系代数、元组关系演算、域关系演算三者<strong>表达能力完全等价</strong>；<br/>
• B 错：SQL 是基于关系代数的实用语言，QBE 才是基于域关系演算的表格式查询语言；<br/>
• <strong>C 对</strong>：精准命中两个核心考点！<br/>
• D 错：关系演算高度非过程化（只说“要什么”，不说“怎么算”）。""",
            ],
            r"""<strong>答案：选 C。</strong>""",
            tag="客观常识送分题",
        ),
        warn(
            "考场避坑提醒",
            [
                r"""<strong>坑 1</strong>：别被“代数/演算”名字迷惑而以为某一种更强——<strong>三者表达能力完全等价</strong>！""",
                r"""<strong>坑 2</strong>：<strong>QBE = 域关系演算</strong>（表格式按例查询），别选成元组关系演算！""",
            ],
        ),
        tip(
            "速记一句话",
            r"""<strong>“代数、元组、域演算，三者能力全等价；实用配对莫记岔：SQL 对关系代数，QBE 对域演算！”</strong>""",
        ),
    ),
]
