# -*- coding: utf-8 -*-
"""数据库原理（王珊/萨师煊版 + 哈工大战德臣 MOOC）第 11 章（ch=8）：事务处理技术。"""

from __future__ import annotations

from .builder import (
    derivation,
    diagram,
    example,
    formula,
    intuition,
    p,
    principle,
    section,
    table,
    tip,
    ul,
    warn,
)

DB_CH8_SECTIONS = [
    section(
        "db-ch8-s1",
        "本章考试地位与考纲定位",
        "考情总览",
        intuition(
            r"零基础视角：如果银行转账转到一半机房突然停电，或者两个人同时抢最后一张火车票，数据库怎么做到“钱一分不丢、票绝不超卖”？",
            [
                p(
                    r"<strong>考试地位：</strong>第 11 章对应期末卷<strong>第六大题（事务操作压轴题，满分 6 分）</strong>以及大量高分选择、判断与简答题！"
                ),
                p(
                    r"整章只有<strong>两条生死主线</strong>：① <strong>并发控制（Concurrency Control）</strong>——成千上万个用户同时读写同一张表，如何既保持高吞吐并发、又保证最终结果像排好队一个接一个执行一样正确（<strong>冲突可串行化 + 封锁协议 2PL</strong>）；② <strong>故障恢复（Recovery）</strong>——系统突然蓝屏断电或磁盘宕机，怎么把半吊子转账退回去（<strong>UNDO</strong>）、把已经承诺成功但还没落盘的转账补做完（<strong>REDO</strong>）！"
                ),
            ],
        ),
        diagram(
            "第 11 章《事务处理技术》双主线知识地图",
            r"""                   [ 事务 Transaction：ACID 四大特性 ]
                         │                         │
          ┌──────────────┴─────────────┐    ┌──────┴──────────────────────┐
          │ 主线一：并发控制 (保隔离性 I) │    │ 主线二：故障恢复 (保原子性 A/持久性 D) │
          ├────────────────────────────┤    ├─────────────────────────────┤
          │ • 4 类并发异常 & 4 级隔离   │    │ • 故障分类 (事务/系统/介质)  │
          │ • 冲突可串行化 → 【前趋图】 │    │ • WAL 先写日志原则           │
          │ • X/S 锁、意向锁、死锁处理  │    │ • 【检查点 + 日志恢复算法】   │
          │ • 【两阶段锁协议 2PL】加锁  │    │   → REDO 列表 vs UNDO 列表   │
          └────────────────────────────┘    └─────────────────────────────┘""",
            "期末第六大题最爱二选一或组合考：【前趋图判冲突可串行化 + 按 2PL 加 Lock/Unlock】或【给定检查点与日志序列求 REDO/UNDO 列表及恢复后数据值】！",
        ),
    ),
    section(
        "db-ch8-s2",
        "一、考纲与核心考法总览",
        "核心考点",
        principle(
            "第 11 章四大考纲模块与对应必考题型",
            [
                table(
                    ["考纲模块", "核心考点明细", "期末常见出题形式"],
                    [
                        [
                            r"<strong>1. 事务与 ACID、并发异常、隔离级别</strong>",
                            r"ACID 四特性各自由谁保障；丢失修改、脏读、不可重复读、幻读；SQL 四级隔离级别解决矩阵",
                            r"选择、判断、简答（极高频考“C 由谁保障”、“隔离级别能否防幻读”！）",
                        ],
                        [
                            r"<strong>2. 冲突可串行化与前趋图</strong>",
                            r"找不同事务对同一数据项的冲突操作对（R-W, W-R, W-W）→ 画有向边 → 判有无环 → 拓扑排序写等价串行调度",
                            r"<strong>第六大题必考操作（3–4 分）</strong>！",
                        ],
                        [
                            r"<strong>3. 封锁协议与 2PL</strong>",
                            r"X 锁（排他锁）/ S 锁（共享锁）相容矩阵；多粒度锁与意向锁（IS/IX/SIX）；按 <strong>2PL（生长阶段只加锁、衰退阶段只解锁）</strong> 给事务插 <code>Lock/Unlock</code>",
                            r"<strong>第六大题必考操作（3 分）</strong> + 选择/判断（2PL 是冲突可串行化的充分非必要条件！）",
                        ],
                        [
                            r"<strong>4. 日志与检查点恢复技术</strong>",
                            r"WAL 先写日志；给定日志序列 + <code>&lt;checkpoint L&gt;</code> + 崩溃点，列出 <strong>REDO 列表、UNDO 列表</strong>并算出恢复后各数据项终值",
                            r"计算大题 / 综合应用题（掌握“正扫 REDO、逆扫 UNDO”满分秒杀！）",
                        ],
                    ],
                ),
            ],
        ),
    ),
    section(
        "db-ch8-s3",
        "二、核心知识点梳理（ACID、隔离级别、前趋图、2PL 与日志恢复）",
        "核心考点",
        intuition(
            r"零基础直觉：把“A 给 B 转账 500 元”看懂，ACID、四种并发灾难和 UNDO/REDO 就全通了！",
            [
                p(
                    r"转账由两步组成：① A 账户扣 500 元；② B 账户加 500 元。如果扣完 A 的钱电脑死机了，这笔转账绝不能“只扣不加”——要么两步全成功、要么两步全撤回（<strong>原子性 A</strong>）；转账前后两人总金额守恒（<strong>一致性 C</strong>）；转账中途银行查总账时，绝不能看到“A 已扣钱但 B 还没到账”的半成品（<strong>隔离性 I</strong>）；一旦提示转账成功，哪怕 1 秒后机房着火断电，这笔钱也必须永久记牢不丢失（<strong>持久性 D</strong>）！"
                ),
            ],
        ),
        principle(
            "一、ACID 四大特性与各自“责任人” + 四种并发异常与 SQL 四级隔离级别",
            [
                table(
                    ["特性", "英文与核心含义", "到底由谁保障？（超高频单选坑！）"],
                    [
                        [
                            r"<strong>原子性（A）</strong>",
                            r"Atomicity：事务是不可分割的逻辑单元，要么全做，要么全不做",
                            r"DBMS 的<strong>恢复子系统（日志 UNDO 技术）</strong>保障",
                        ],
                        [
                            r"<strong>一致性（C）</strong>",
                            r"Consistency：事务必须使数据库从一个一致状态转换到另一个一致状态",
                            r"由<strong>应用开发者在划分事务逻辑时</strong>（配合完整性约束 + A/I/D）共同保障！",
                        ],
                        [
                            r"<strong>隔离性（I）</strong>",
                            r"Isolation：并发事务之间互不干扰，仿佛彼此串行独立执行",
                            r"DBMS 的<strong>并发控制子系统（封锁机制 / 2PL / MVCC）</strong>保障",
                        ],
                        [
                            r"<strong>持久性（D）</strong>",
                            r"Durability：事务一旦 <code>COMMIT</code> 提交，对数据库的修改就永久生效，故障不丢",
                            r"DBMS 的<strong>恢复子系统（日志 REDO + 持久化技术）</strong>保障",
                        ],
                    ],
                ),
                table(
                    ["SQL 标准隔离级别（从低到高）", "脏读（读到未提交数据）", "不可重复读（同事务两次读同一行值变了）", "幻读（同事务两次范围查询行数变了）", "并发度 vs 安全"],
                    [
                        [r"<strong>1. 读未提交（Read Uncommitted）</strong>", r"可能发生", r"可能发生", r"可能发生", r"并发最高、最不安全"],
                        [r"<strong>2. 读已提交（Read Committed）</strong>", r"<strong>已消除 ✓</strong>", r"可能发生", r"可能发生", r"Oracle / PostgreSQL 默认"],
                        [r"<strong>3. 可重复读（Repeatable Read）</strong>", r"<strong>已消除 ✓</strong>", r"<strong>已消除 ✓</strong>", r"标准 SQL 中可能发生*", r"MySQL InnoDB 默认"],
                        [r"<strong>4. 可串行化（Serializable）</strong>", r"<strong>已消除 ✓</strong>", r"<strong>已消除 ✓</strong>", r"<strong>已消除 ✓</strong>", r"最安全、并发度最低"],
                    ],
                ),
                p(
                    r"<strong>四大并发异常精准辨析：</strong>① <strong>丢失修改（Lost Update）</strong>：T1 和 T2 同时读到 $A=100$，T1 减 10 写回 90，T2 减 20 写回 80，直接覆盖抹杀了 T1 的修改！② <strong>脏读（Dirty Read）</strong>：T1 改了 $A$ 还没提交，T2 读走了这个未提交的脏值，随后 T1 回滚撤销，T2 拿着假数据算错账！③ <strong>不可重复读</strong>：T1 两次读同一行 $A$，中间被 T2 <code>UPDATE/DELETE</code> 并提交了，两次读出值不一致！④ <strong>幻读（Phantom Read）</strong>：T1 两次按条件 <code>WHERE age > 20</code> 查总数，中间被 T2 <strong><code>INSERT</code> 新行</strong>并提交，第二次凭空多出“幽灵行”！（记区别：<strong>不可重复读针对已有行的修改/删除，幻读针对范围查询的新增行！</strong>）"
                ),
            ],
        ),
        derivation(
            "三大压轴核心算法：冲突可串行化（前趋图）、两阶段锁协议（2PL）与检查点日志恢复",
            [
                r"<strong>算法 1：冲突可串行化判定（画前趋图 Precedence Graph）—— 必考满分 3 步！</strong><br>• <strong>什么是冲突操作对？</strong>满足三个条件：① 属于<strong>不同事务</strong>（$T_i \ne T_j$）；② 操作<strong>同一个数据项 $Q$</strong>；③ 至少有一个是<strong>写操作 $W$</strong>（即只有 <strong>R-W、W-R、W-W</strong> 冲突，<strong>R-R 永远不冲突！</strong>）。<br>• <strong>画图法则：</strong>把每个事务画成一个圆点；按数据项 $A, B, C\dots$ 逐个扫描调度序列，凡是 $T_i$ 对数据项 $X$ 的操作排在 $T_j$ 对 $X$ 的冲突操作之前，立刻画一条有向边 <strong>$T_i \to T_j$</strong>（含义：在任何等价串行顺序中，$T_i$ 必须排在 $T_j$ 前面！）。<br>• <strong>终极判据：</strong><br>  - 前趋图<strong>无环（DAG）</strong> $\iff$ <strong>冲突可串行化！</strong>对其做<strong>拓扑排序</strong>（每次挑入度为 0 的节点输出并删边），即得所有等价串行调度！<br>  - 前趋图<strong>有环</strong>（如 $T_1 \to T_2 \to T_1$） $\iff$ <strong>非冲突可串行化！</strong>",
                r"<strong>算法 2：基于锁的并发控制与两阶段锁协议（2PL）</strong><br>• <strong>基本锁相容性：</strong><strong>S 锁（共享锁/读锁）</strong>之间互相相容（可多个事务同时读）；<strong>X 锁（排他锁/写锁）</strong>与任何锁（X 或 S）都不相容（写时独占）！<br>• <strong>三级封锁协议速记：</strong>① <strong>一级</strong>（写前加 X 锁至事务结束）→ 防丢失修改；② <strong>二级</strong>（一级 + 读前加 S 锁、读完即释）→ 防丢失修改 + 脏读；③ <strong>三级</strong>（一级 + 读前加 S 锁至事务结束）→ 防丢失修改 + 脏读 + 不可重复读！<br>• <strong>两阶段锁协议（2PL）铁律：</strong>把一个事务的生命周期严格切成两段——<strong>① 增长（加锁）阶段：只能申请锁（<code>Lock-S / Lock-X</code>），绝不能释放任何锁；② 衰退（解锁）阶段：一旦释放了第一把锁（<code>Unlock</code>），就再也不能申请任何新锁！</strong><br>  <strong>【核心考点】</strong>满足 2PL 的调度<strong>一定是冲突可串行化的</strong>（<strong>充分条件</strong>）；但 2PL <strong>不能防止死锁</strong>（如 $T_1$ 拿 A 等 B、$T_2$ 拿 B 等 A），且冲突可串行化不一定遵守 2PL（<strong>非必要条件</strong>）！严格 2PL（所有 X 锁保持到提交才放）还可防止级联回滚。<br>• <strong>多粒度锁与意向锁（IS / IX / SIX）：</strong>给某张表里的某一行加 X 锁之前，必须先从根结点（库 → 表）自顶向下依次加上 <strong>IX（意向排他锁）</strong>，这样别的事务想锁整张表时只需瞄一眼表头有没有 IX 锁，瞬间知道底下有人在改行，无需扫全表！",
                r"<strong>算法 3：基于日志（WAL）与检查点（Checkpoint）的崩溃恢复算法（必考手算！）</strong><br>• <strong>WAL（Write-Ahead Logging 先写日志原则）：</strong>修改数据页写入磁盘之前，必须先把对应的日志记录 <code>&lt;T_i, X, old_val, new_val&gt;</code> 刷写到稳定存储的日志文件里！<br>• <strong>系统崩溃后 3 步恢复铁律（以最后一个 <code>&lt;checkpoint L&gt;</code> 为锚点）：</strong><br>  ① <strong>分类（从检查点往后扫至崩溃点）：</strong><br>     - <strong>REDO 列表（重做集合）：</strong>在崩溃前已经出现 <code>&lt;T_i commit&gt;</code> 的事务（含检查点列表 $L$ 中后来提交的 + 检查点后开始并提交的）——<strong>已承诺成功，必须重做保持久性 D！</strong><br>     - <strong>UNDO 列表（撤销集合）：</strong>在崩溃时既没 <code>commit</code> 也没 <code>abort</code> 的活跃未完成事务（含 $L$ 中直到崩溃还没提交的 + 检查点后开始且崩溃前没提交的）——<strong>半途而废，必须撤销保原子性 A！</strong><br>     - （检查点<strong>之前就已经提交</strong>的事务，脏页已在检查点强制落盘，<strong>既不 REDO 也不 UNDO！</strong>）<br>  ② <strong>执行 UNDO（必须【从崩溃点往回倒着扫】！）：</strong>对所有在 UNDO 列表中的事务日志 <code>&lt;T_i, X, V_old, V_new&gt;</code>，把数据项 $X$ 恢复为<strong>旧值 $V_{\text{old}}$</strong>（倒序扫描保证同一数据被改多次时准确还原回最初旧值！）。<br>  ③ <strong>执行 REDO（必须【从检查点往崩溃点正向扫】！）：</strong>对所有在 REDO 列表中的事务日志 <code>&lt;T_i, X, V_old, V_new&gt;</code>，把数据项 $X$ 重新写为<strong>新值 $V_{\text{new}}$</strong>（正序扫描保证同一数据被改多次时落到最后一次新值！）。",
            ],
        ),
        diagram(
            "检查点（Checkpoint）崩溃恢复 5 类事务分类神图（一眼分清 REDO / UNDO / 忽略！）",
            r"""  时间轴 ──────────────────┬─────────────────────────────┬──────────────►
                      检查点 Checkpoint               系统崩溃 Crash
  T1: ───[start]───[commit]│                             │   ⇒ 【忽略】(检查点前已落盘！)
  T2: ───────[start]───────┼────────[commit]─────────────┤   ⇒ 【REDO】(跨检查点且崩溃前提交)
  T3: ────────────[start]──┼─────────────────────────────┼─► ⇒ 【UNDO】(跨检查点但崩溃时未完)
  T4:                      │   [start]─────[commit]      │   ⇒ 【REDO】(检查点后开始并提交)
  T5:                      │           [start]───────────┼─► ⇒ 【UNDO】(检查点后开始未提交)

  ★ 记忆铁律：只看【提交点】落在哪一段！
    • 崩溃前没提交 (T3, T5)        ──► UNDO (从后往前倒扫，写旧值 V_old)
    • 检查点后、崩溃前提交 (T2, T4) ──► REDO (从前往后正扫，写新值 V_new)
    • 检查点之前就提交 (T1)        ──► 不管它 (已在检查点落盘)！""",
            "注意：如果日志中存在检查点前的修改记录属于 T2（跨检查点且后来提交）或 T3（跨检查点未提交），扫描时要一直回溯覆盖到 T2/T3 的起始记录！",
        ),
        example(
            "经典例题：隔离级别与意向锁高频辨析 + 死锁预防（Wait-Die vs Wound-Wait）",
            r"（1）某数据库并发事务中，事务 $T_1$ 先执行 <code>SELECT COUNT(*) FROM orders WHERE amt > 100;</code> 得 5 条；此时 $T_2$ 执行 <code>INSERT INTO orders VALUES (99, 200); COMMIT;</code>；随后 $T_1$ 再次执行同一句统计查出 6 条。这属于哪类并发异常？标准 SQL 中至少需要哪一隔离级别才能彻底避免？<br>（2）在多粒度封锁中，事务 $T$ 想要修改表 <code>Student</code> 中的某一条记录，它必须先对数据库和表 <code>Student</code> 加什么锁？",
            r"看清异常特征：不是改旧行，而是<strong>新插了符合条件的行导致行数变化</strong> → <strong>幻读</strong>！多粒度封锁遵循“自顶向下先加意向锁，再加目标锁；释放锁则自底向上”！",
            [
                r"<strong>第（1）问：</strong>同一事务两次按相同范围条件查询，因其他事务插入新元组并提交而导致结果集行数变化，属于<strong>幻读（Phantom Read）</strong>。按 SQL-92 标准，只有最高级别 <strong>可串行化（Serializable）</strong> 才能彻底消除幻读！（注：MySQL InnoDB 借助间隙锁在 Repeatable Read 下做了额外增强，但<strong>教材与期末考试一律以 SQL 标准 4 级矩阵为准</strong>！）。",
                r"<strong>第（2）问：</strong>要给某条记录加排他锁 <strong>X 锁</strong>，必须先自顶向下依次对<strong>数据库加 IX 锁</strong>、对<strong>表 <code>Student</code> 加 IX 锁</strong>，最后再对该<strong>记录加 X 锁</strong>！释放锁时严格逆序（自底向上：先放记录 X 锁 → 再放表 IX 锁 → 最后放库 IX 锁）。",
            ],
            r"顺带记死锁两大时间戳预防协议（选择高频）：设老事务时间戳小（$TS(T_{\text{老}}) \lt TS(T_{\text{新}})$）：<br>• <strong>Wait-Die（非抢占）：</strong>老等新，新自杀（老事务可等新事务，新事务遇到老事务直接回滚）；<br>• <strong>Wound-Wait（抢占）：</strong>老杀新，新等老（老事务直接把新事务抢占打回滚，新事务乖乖等老事务）！",
            tag="高频核心辨析",
        ),
        warn(
            "第 11 章概念五大扣分雷区",
            [
                r"<strong>错把“一致性 C”归功于 DBMS 单独保障：</strong>日志保 A 和 D，并发控制保 I，<strong>一致性 C 的根源是应用逻辑正确划分事务</strong>（比如转账代码自己写错成只扣不加，DBMS 再强也救不了）！",
                r"<strong>漏掉“R-R 不冲突”：</strong>画前趋图时，两个事务都只是读同一个数据项（$R_1(A)$ 和 $R_2(A)$），<strong>绝不要画边</strong>！",
                r"<strong>UNDO 与 REDO 扫描方向写反：</strong>死记 <strong>UNDO 倒着扫（写旧值）</strong>，<strong>REDO 正着扫（写新值）</strong>！如果倒反方向，同一数据项被连续改两次时结果必错！",
                r"<strong>2PL 不防死锁！</strong>判断题常出“遵守两阶段锁协议的事务调度一定不会发生死锁”——<strong>大错！</strong>2PL 保证冲突可串行化，但依然可能死锁！",
            ],
        ),
        tip(
            "第 11 章总口诀",
            r"<strong>“AD 日志 I 封锁，C 靠应用来把关；前趋图只找写冲突，无环拓扑即串行；2PL 先全加后全放，保串行但防不住死锁；恢复记倒 UNDO 写旧值、正 REDO 写新值！”</strong>",
        ),
    ),
    section(
        "db-ch8-s4",
        "三、试卷真题与经典大题精讲（第六大题前趋图/2PL + 日志恢复满分解法）",
        "核心考点",
        intuition(
            r"期末第六大题（6 分）实弹演练：把 2025–2026 完整期末真题和教材压轴日志恢复例题一步不跳讲透！",
            [
                p(
                    r"做并发调度大题最怕眼花漏掉某一对冲突！掌握<strong>“按数据项分栏扫描法”</strong>（先只看所有涉及 $A$ 的操作，再只看 $B$，再只看 $C$），一对都不会漏，3 分钟稳拿满分 6 分！"
                ),
            ],
        ),
        principle(
            "第六大题（6 分）考场满分双路线解题规范",
            [
                ul(
                    [
                        r"<strong>路线 A（冲突可串行化 + 2PL）：</strong>按数据项分栏找冲突对（忽略 R-R）→ 画前趋图判环（无环必写拓扑等价串行序列）→ 为目标事务加锁时所有 <code>Lock</code> 严格排在第一个 <code>Unlock</code> 之前。",
                        r"<strong>路线 B（检查点日志恢复）：</strong>以最后一个检查点为界划定 <strong>REDO</strong>（崩溃前已提交）与 <strong>UNDO</strong>（崩溃时未提交）列表 → <strong>倒序 UNDO 写旧值</strong> → <strong>正序 REDO 写新值</strong>。",
                    ]
                )
            ],
        ),
        example(
            "真题 1：2025–2026 期末试卷第六大题（完整真题 6 分：前趋图判冲突可串行化 + 2PL 加锁）",
            r"假设调度 $S$ 包含 3 个并发事务 $T_1, T_2, T_3$，操作执行序列如下：<br><code>R1(A) R2(B) W1(C) R3(A) R2(C) R3(A) W2(B) R1(B) W1(B) R3(B) W3(B) W3(C)</code><br>（1）判断调度 $S$ 是否是冲突可串行化调度？若不是请说明原因；若是请写出等价的串行调度。（3 分）<br>（2）按<strong>两阶段锁协议（2PL）</strong>为事务 $T_3$ 加上 <code>Lock</code> 和 <code>Unlock</code> 操作。（3 分）",
            r"第（1）问用“按数据项 $A \to B \to C$ 分栏抓冲突对”画前趋图，检查有没有有向环；第（2）问先把属于 $T_3$ 的所有操作单独摘出来，看它读了谁、写了谁，确保<strong>最后一把锁加完之后才开始释放任何锁</strong>！",
            [
                r"<strong>第（1）问（按数据项分栏扫描找全部冲突对）：</strong><br>• <strong>数据项 $A$ 的操作序列：</strong><code>R1(A) → R3(A) → R3(A)</code><br>  全是读操作（R-R 不冲突！）→ <strong>产生 0 条边</strong>！<br>• <strong>数据项 $B$ 的操作序列：</strong><code>R2(B) → W2(B) → R1(B) → W1(B) → R3(B) → W3(B)</code><br>  - $T_2$ 在前（含读/写 $B$）、$T_1$ 在后（含读/写 $B$）→ 有向边 <strong>$T_2 \to T_1$</strong>；<br>  - $T_2$ 在前、$T_3$ 在后 → 有向边 <strong>$T_2 \to T_3$</strong>；<br>  - $T_1$ 在前、$T_3$ 在后 → 有向边 <strong>$T_1 \to T_3$</strong>！<br>• <strong>数据项 $C$ 的操作序列：</strong><code>W1(C) → R2(C) → W3(C)</code><br>  - <code>W1(C)</code> 在 <code>R2(C)</code> 前（W-R 冲突！）→ 有向边 <strong>$T_1 \to T_2$</strong>！<br>  - <code>W1(C)</code> 在 <code>W3(C)</code> 前 → $T_1 \to T_3$；<code>R2(C)</code> 在 <code>W3(C)</code> 前 → $T_2 \to T_3$。<br>• <strong>合并前趋图判环：</strong>图中同时存在 <strong>$T_2 \to T_1$</strong>（由 $B$ 引起）与 <strong>$T_1 \to T_2$</strong>（由 $C$ 引起），形成了有向环 <strong>$T_1 \leftrightarrow T_2$</strong>！<br><strong>结论：前趋图存在环路（$T_1 \to T_2 \to T_1$），故调度 $S$ 不是冲突可串行化调度！</strong>",
                r"<strong>第（2）问（按 2PL 为事务 $T_3$ 加锁与解锁）：</strong><br>先从 $S$ 中完整摘出 $T_3$ 的自身操作序列：<code>R3(A) → R3(A) → R3(B) → W3(B) → W3(C)</code>。<br>• 对 $A$ 只读不写 → 需 <strong>S 锁</strong>（<code>Lock-S(A)</code>）；<br>• 对 $B$ 先读后写 → 直接申请 <strong>X 锁</strong>（<code>Lock-X(B)</code>，或先 <code>Lock-S(B)</code> 再在写前升级为 <code>Lock-X(B)</code>，但注意锁升级仍属增长阶段！）；<br>• 对 $C$ 只写 → 需 <strong>X 锁</strong>（<code>Lock-X(C)</code>）。<br>• <strong>严格 2PL 标准满分方案（最后一把锁 <code>Lock-X(C)</code> 加上之后才允许 <code>Unlock</code>！）：</strong><br><code>Lock-S(A) → R3(A) → R3(A) → Lock-X(B) → R3(B) → W3(B) → Lock-X(C) → W3(C) → Unlock(A) → Unlock(B) → Unlock(C)</code><br>（检查 2PL 合法性：前 3 个全为 <code>Lock</code>（增长阶段），后 3 个全为 <code>Unlock</code>（衰退阶段），增长与衰退绝不交叉，且所有 X 锁保持到最后，完美满足严格 2PL！）",
            ],
            r"核验超级细节：如果粗心在 <code>R3(A)</code> 之后立刻写了 <code>Unlock(A)</code>，后面才去申请 <code>Lock-X(B)</code> 和 <code>Lock-X(C)</code>，这就叫<strong>“释放后又加锁”</strong>，<strong>直接违反 2PL 原则，3 分全扣！</strong>记住口诀：宁可把所有 <code>Unlock</code> 统一放到事务最后，也绝不能提前放锁再加新锁！",
            tag="2025–2026 期末真题",
        ),
        example(
            "真题 2：日志与检查点故障恢复逐行手算演练（教材例 11-6 经典压轴）",
            r"设数据库中数据项初值为 $A=100,\; B=200,\; C=300,\; D=400$。系统采用即时修改（Immediate Update）日志恢复，崩溃前日志序列如下：<br>1. <code>&lt;T1 start&gt;</code> &emsp; 2. <code>&lt;T1, A, 100, 150&gt;</code> &emsp; 3. <code>&lt;T1 commit&gt;</code><br>4. <code>&lt;T2 start&gt;</code> &emsp; 5. <code>&lt;T2, B, 200, 250&gt;</code> &emsp; 6. <code>&lt;T3 start&gt;</code><br>7. <code>&lt;checkpoint {T2, T3}&gt;</code><br>8. <code>&lt;T2, C, 300, 350&gt;</code> &emsp; 9. <code>&lt;T2 commit&gt;</code> &emsp; 10. <code>&lt;T3, B, 250, 280&gt;</code><br>11. <code>&lt;T4 start&gt;</code> &emsp; 12. <code>&lt;T4, D, 400, 460&gt;</code> &emsp; 13. <strong>【系统崩溃 Crash】</strong><br>试写出恢复时的 <strong>REDO 列表</strong>、<strong>UNDO 列表</strong>，逐条写出 UNDO 和 REDO 执行动作，并给出恢复完毕后 $A, B, C, D$ 的最终值。",
            r"死守三步走：① 划清 T1（忽略）/ T2（REDO）/ T3, T4（UNDO）；② 先<strong>从第 12 条倒着扫回起点</strong>撤销 T3, T4（写旧值）；③ 再<strong>正向扫过 T2 全部记录</strong>重做 T2（写新值）！",
            [
                r"<strong>步骤 1（定 REDO / UNDO 列表）：</strong><br>• <strong>$T_1$</strong>：在第 7 条检查点之前已 <code>commit</code> → 数据 $A=150$ 已落盘，<strong>忽略（不在 REDO 也不在 UNDO）</strong>！<br>• <strong>$T_2$</strong>：在检查点活跃集合 $\{T_2, T_3\}$ 中，且在崩溃前第 9 条已 <code>commit</code> → 加入 <strong>REDO 列表</strong>！<br>• <strong>$T_3$</strong>：在检查点活跃集合中，崩溃前未 <code>commit</code> → 加入 <strong>UNDO 列表</strong>！<br>• <strong>$T_4$</strong>：检查点后启动，崩溃前未 <code>commit</code> → 加入 <strong>UNDO 列表</strong>！<br><strong>结论：<code>REDO = {T2}</code>，<code>UNDO = {T3, T4}</code>！</strong>",
                r"<strong>步骤 2（倒序扫描执行 UNDO 列表 $\{T_3, T_4\}$——写旧值）：</strong><br>• 扫到第 12 条 <code>&lt;T4, D, 400, 460&gt;</code> → 撤销：将 <strong>$D$ 恢复为旧值 $400$</strong>；<br>• 扫到第 10 条 <code>&lt;T3, B, 250, 280&gt;</code> → 撤销：将 <strong>$B$ 恢复为旧值 $250$</strong>！<br>（继续回溯至 $T_3$ 起点无更多 $T_3$ 修改记录，为 $T_4, T_3$ 写入补偿/abort 日志结束撤销。）",
                r"<strong>步骤 3（正向扫描执行 REDO 列表 $\{T_2\}$——写新值）：</strong><br>• 扫到第 5 条 <code>&lt;T2, B, 200, 250&gt;</code> → 重做：将 <strong>$B$ 置为新值 $250$</strong>；<br>• 扫到第 8 条 <code>&lt;T2, C, 300, 350&gt;</code> → 重做：将 <strong>$C$ 置为新值 $350$</strong>！",
                r"<strong>步骤 4（最终恢复结果汇总）：</strong><br><strong>$A = 150$</strong>（来自检查点前已提交的 $T_1$）、<strong>$B = 250$</strong>（$T_2$ 保留，$T_3$ 已撤）、<strong>$C = 350$</strong>（$T_2$ 保留）、<strong>$D = 400$</strong>（$T_4$ 已撤）！",
            ],
            r"核验超级易错细节：看看第 10 条 <code>&lt;T3, B, 250, 280&gt;</code>！如果 $T_2$ 在检查点前改了 $B$ 为 $250$ 还没来得及写盘、检查点把 $B=250$ 刷了盘，然后 $T_3$ 把 $B$ 改成了 $280$，最后崩溃：倒序 UNDO $T_3$ 把 $B$ 退回 $250$，正向 REDO $T_2$ 再确保 $B=250, C=350$ 全部到位——最终结果精确等价于“只有 $T_1, T_2$ 成功执行、$T_3, T_4$ 从未发生过”！",
            tag="经典日志恢复大题",
        ),
        warn(
            "第六大题临场两大细节防扣分",
            [
                r"<strong>2PL 加锁题别漏写“锁类型 S 还是 X”：</strong>只读用 <code>Lock-S</code>，涉及写（或先读后写）用 <code>Lock-X</code>；如果题目问“是否冲突可串行化”，<strong>当无环时千万别忘了把等价的串行调度（如 $T_2 \to T_1 \to T_3$）一并写出来</strong>！",
                r"<strong>日志恢复题看清“检查点活跃列表 $L$”：</strong>即便 $T_2$ 的第一条修改写在检查点<strong>之前</strong>，只要它提交在检查点<strong>之后</strong>，它就属于 REDO 集合，它的提交结果绝不能丢！",
            ],
        ),
        tip(
            "第六大题满分核验清单",
            r"<strong>“前趋图按数据项逐一扫，有环即否、无环拓扑写串行；2PL 锁全加完再解锁；恢复题先分表、倒撤旧、正重做，最后逐个变量核终值！”</strong>",
        ),
    ),
]
