# -*- coding: utf-8 -*-
"""数据库原理（王珊/萨师煊版 + 哈工大战德臣 MOOC）第 7 章（ch=6）：关系数据库规范化理论。"""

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

DB_CH6_SECTIONS = [
    section(
        "db-ch6-s1",
        "本章考试地位与考纲定位",
        "考情总览",
        intuition(
            r"零基础视角：为什么已经学会画 E-R 图建表了，还要单开一章学“关系数据库规范化理论”？",
            [
                p(
                    r"<strong>考试地位：</strong>第 7 章是期末考试的<strong>绝对压轴重点</strong>！既在选择题、判断题里高频考查基本概念，更单独作为<strong>第五大题（模式分解与规范化大题，满分 10 分）</strong>出完整证明与计算！"
                ),
                p(
                    r"如果你凭直觉把“学生、学院、系主任、课程、成绩”全塞进一张大宽表，立刻会爆发<strong>三大灾难</strong>：① <strong>数据冗余</strong>（同一个学院的系主任名字重复存上千遍）；② <strong>更新异常</strong>（换一个系主任要改上千行，漏一行数据就互相打架）；③ <strong>插入/删除异常</strong>（新成立一个学院还没招生居然录不进系主任，最后一个学生退学竟把整个学院信息全删没了！）。<strong>规范化理论就是用严格的数学（函数依赖与范式），把一张“烂大表”科学拆成几张“干净不冗余且拼回来一字不差”的好表！</strong>"
                ),
                p(
                    r"<strong>免考提示：</strong>4NF（多值依赖）及更高级别范式未列入大题考核范围，客观题了解“4NF 消除非平凡且非函数依赖的多值依赖”即可，把 95% 精力死磕 <strong>Armstrong 公理、候选码、1NF→BCNF 判定、极小覆盖、无损连接与 3NF/BCNF 分解</strong>！"
                ),
            ],
        ),
        diagram(
            "第 7 章《规范化理论》从零到满分的 5 步通关路线图",
            r"""  [ 给定关系模式 R(U) 与函数依赖集 F ]
           │
           ├──► 第 1 关：Armstrong 公理推导 & 属性集闭包 X⁺（一切算法的发动机！）
           ├──► 第 2 关：L / R / LR / N 四类分类法，100% 找全所有【候选码】与【主属性】
           ├──► 第 3 关：逐级验身【1NF → 2NF → 3NF → BCNF】，精准写出破坏范式的具体 FD
           ├──► 第 4 关：求【极小覆盖 F_min】（拆右边 → 删冗余 FD → 删左边冗余属性）
           └──► 第 5 关：模式分解与双指标验算（【无损连接】必保 + 【保持依赖】尽量保）
                         ├─ 3NF 合成算法（保无损 + 保依赖，一步到位！）
                         └─ BCNF 递归分解算法（必保无损，但不一定保持依赖！）""",
            "记住核心哲学：规范化就是“一步步把坏依赖踢出表外”，每升一级范式，数据冗余和异常就少一大截！",
        ),
    ),
    section(
        "db-ch6-s2",
        "一、考纲题型与核心考法",
        "核心考点",
        principle(
            "期末第五大题（10 分模式分解大题）五大必考操作清单",
            [
                table(
                    ["考法编号", "高频设问方式", "标准拿分工具", "必防失分点"],
                    [
                        [
                            r"<strong>考法 1</strong>",
                            r"用 Armstrong 公理证明推理规则（如分解律 F5、伪传递律 F6）或验证某 FD 是否被 $F$ 逻辑蕴涵",
                            r"F1 自反律、F2 增广律、F3 传递律；或算属性闭包 $\alpha^+$ 看 $\beta \subseteq \alpha^+$",
                            r"题目要求“用 Armstrong 公理证明”时，<strong>必须只用 F1/F2/F3 写明每步依据</strong>，不能只靠闭包蒙混！",
                        ],
                        [
                            r"<strong>考法 2</strong>",
                            r"给定一张具体二维表实例，判断是否满足某函数依赖 $X \to Y$",
                            r"扫描表中任意两行：若 $X$ 相同但 $Y$ 不同，立刻举反例判“不成立”！",
                            r"表里<strong>没有重复 $X$</strong> 时，该函数依赖在当前实例上“暂时成立”（不能随便判错）！",
                        ],
                        [
                            r"<strong>考法 3</strong>",
                            r"求关系模式 $R$ 的<strong>所有候选码</strong>、主属性与非主属性",
                            r"L/R/LR/N 分类法 + 求闭包验证极小性",
                            r"最易漏掉<strong>第二个候选码</strong>（特别是属性出现在某 FD 右边又在左边出现，属于 LR 类！）",
                        ],
                        [
                            r"<strong>考法 4</strong>",
                            r"判断 $R$ 最高属于第几范式（1NF/2NF/3NF/BCNF）并说明理由",
                            r"按 <strong>BCNF ← 3NF ← 2NF ← 1NF</strong> 逐条核查每个非平凡 FD",
                            r"必须写出<strong>具体是哪条函数依赖破坏了高一级范式</strong>（如“存在非主属性 $D$ 部分依赖于候选码 $(A,B)$，故不满足 2NF”）！",
                        ],
                        [
                            r"<strong>考法 5</strong>",
                            r"将 $R$ 分解为 3NF（保无损且保依赖）或 BCNF（含“只进行一轮分解”）",
                            r"极小覆盖 + 3NF 合成法 / 违例 FD 拆表法 + 二元无损公式检验",
                            r"3NF 合成完<strong>必须检查是否已有子模式包含原候选码</strong>，若无必须补一个候选码子模式确保无损！",
                        ],
                    ],
                ),
            ],
        ),
    ),
    section(
        "db-ch6-s3",
        "二、第 7 章核心知识点梳理（函数依赖、闭包、候选码与四大范式）",
        "核心考点",
        intuition(
            r"零基础直觉：到底什么是“函数依赖 $X \to Y$”？一句话就能秒懂！",
            [
                p(
                    r"回忆中学函数 $y = f(x)$：<strong>只要给定一个自变量 $x$，就唯一确定一个函数值 $y$</strong>（同一个 $x$ 绝不能对应两个不同的 $y$）！放到数据库表里，<strong>函数依赖 $X \to Y$（读作 $X$ 函数决定 $Y$）</strong>意思完全一样：在这张表任何合法状态里，<strong>只要两行记录的 $X$ 列取值一模一样，它们的 $Y$ 列取值就必须一模一样！</strong>"
                ),
                p(
                    r"例如学生选课表 <code>(学号, 姓名, 课程号, 成绩)</code>：知道 <code>学号</code> 就能唯一查出 <code>姓名</code>，记作 <code>学号 → 姓名</code>；单看 <code>学号</code> 或单看 <code>课程号</code> 都定不了 <code>成绩</code>，必须合起来 <code>(学号, 课程号) → 成绩</code>！而 <code>(学号, 课程号) → 姓名</code> 虽然也成立，但其实是“拿着大炮打蚊子”（单靠真子集 <code>学号</code> 就够了），这就叫<strong>部分函数依赖</strong>——正是破坏 2NF 的罪魁祸首！"
                ),
            ],
        ),
        principle(
            "一、函数依赖分类、Armstrong 公理系统与候选码分类求法",
            [
                table(
                    ["核心概念", "严格数学定义", "一眼识别示例与意义"],
                    [
                        [
                            r"<strong>平凡 vs 非平凡 FD</strong>",
                            r"若 $Y \subseteq X$ 称<strong>平凡 FD</strong>；若 $Y \not\subseteq X$ 称<strong>非平凡 FD</strong>",
                            r"$AB \to A$ 是废话（平凡）；$AB \to C$ 才有约束力（非平凡）。判范式时只查非平凡 FD！",
                        ],
                        [
                            r"<strong>完全 vs 部分 FD</strong>",
                            r"若 $X \to Y$ 且对任意真子集 $X' \subsetneq X$ 均有 $X' \not\to Y$，称<strong>完全函数依赖</strong>（$X \xrightarrow{F} Y$）；否则称<strong>部分函数依赖</strong>（$X \xrightarrow{P} Y$）",
                            r"$(Sno, Cno) \xrightarrow{F} Grade$；$(Sno, Cno) \xrightarrow{P} Sname$（因为真子集 $Sno \to Sname$）。<strong>只有复合码（$\ge 2$ 列）才可能出现部分依赖！</strong>",
                        ],
                        [
                            r"<strong>传递函数依赖</strong>",
                            r"若 $X \to Y$（$Y \not\subseteq X$），$Y \not\to X$，且 $Y \to Z$（$Z \not\subseteq Y$），则称 $Z$ <strong>传递函数依赖</strong>于 $X$",
                            r"$Sno \to Dept \to Dean$（且 $Dept \not\to Sno$），系主任传递依赖于学号，破坏 3NF！",
                        ],
                        [
                            r"<strong>主属性 vs 非主属性</strong>",
                            r"包含在<strong>任意一个候选码</strong>中的属性叫<strong>主属性</strong>；不出现在任何候选码中的属性叫<strong>非主属性</strong>",
                            r"若候选码有 $AB$ 和 $BC$，则主属性是 $\{A, B, C\}$，其余全是非主属性！",
                        ],
                    ],
                ),
                formula(
                    "Armstrong 三大基本公理 + 三大导出规则（证明题必背！）",
                    [
                        ul(
                            [
                                r"<strong>F1 自反律（Reflexivity）：</strong>若 $Y \subseteq X \subseteq U$，则 $X \to Y$。",
                                r"<strong>F2 增广律（Augmentation）：</strong>若 $X \to Y$，且 $Z \subseteq U$，则 $XZ \to YZ$。",
                                r"<strong>F3 传递律（Transitivity）：</strong>若 $X \to Y$ 且 $Y \to Z$，则 $X \to Z$。",
                                r"<strong>导出规则 F4 合并律（Union）：</strong>若 $X \to Y$ 且 $X \to Z$，则 $X \to YZ$。",
                                r"<strong>导出规则 F5 分解律（Decomposition）：</strong>若 $X \to YZ$，则 $X \to Y$ 且 $X \to Z$。（<strong>单右部等价定律：</strong>$X \to A_1 A_2 \dots A_k \iff X \to A_i$ 对每个 $i$ 成立！）",
                                r"<strong>导出规则 F6 伪传递律（Pseudotransitivity）：</strong>若 $X \to Y$ 且 $WY \to Z$，则 $WX \to Z$。",
                            ]
                        ),
                    ],
                ),
            ],
        ),
        derivation(
            "两大压轴核心算法：属性集闭包 $X^+$ 算法 & 候选码“L / R / LR / N 四分法”",
            [
                r"<strong>算法 1（属性集闭包 $X_F^+$ 迭代法——30 秒查清 $X$ 能推出哪些列）：</strong><br>① 令 $X^{(0)} = X$；<br>② 扫描 $F$ 中每一条 $A \to B$：只要它的<strong>左部 $A$ 已全部落入当前集合 $X^{(k)}$ 中（$A \subseteq X^{(k)}$）</strong>，就把右部 $B$ 并进来：$X^{(k+1)} = X^{(k)} \cup B$；<br>③ 重复第 ② 步，直到跑完一整轮再也没有新属性加入为止，最终集合就是 $X_F^+$！<br><strong>两大神用：</strong>① 判 $X \to Y$ 是否成立 $\iff$ 查 $Y \subseteq X_F^+$；② 判 $X$ 是否是超码 $\iff$ 查 $X_F^+ = U$（全属性集）！",
                r"<strong>算法 2（候选码 100% 不重不漏“L / R / LR / N 四类分类法”）：</strong>把关系模式 $R(U)$ 中所有属性按它们在<strong>非平凡 $F$</strong> 中出现的位置分成 4 类：<br>• <strong>L 类（只出现在左边）：</strong>没有任何规则能推出它，<strong>必是每个候选码的成员！</strong><br>• <strong>N 类（左右都不出现，孤立属性）：</strong>也没人能推出它，<strong>必是每个候选码的成员！</strong><br>• <strong>R 类（只出现在右边）：</strong>它只能被别人推出来、自己不推任何人，<strong>绝不会出现在任何候选码中！</strong><br>• <strong>LR 类（左右都出现）：</strong>可能有它也可能没它，作为<strong>候选补丁</strong>逐个拼上去试！<br><strong>三步出全码：</strong><br>① 先把必选核心 $K_0 = L \cup N$ 抓出来，算闭包 $(K_0)^+$：<br>② 若 $(K_0)^+ = U$，游戏结束！<strong>$K_0$ 就是唯一的候选码！</strong><br>③ 若 $(K_0)^+ \ne U$，从 <strong>LR 类</strong>中先每次挑 1 个属性拼到 $K_0$ 上算闭包；找到是超码的就收进候选码表（之后不再拿它的超集去试，保证极小性！）；如果单个 LR 还不够，再挑 2 个 LR 组合，依此类推，必能 100% 找全所有候选码！",
            ],
        ),
        principle(
            "二、1NF → 2NF → 3NF → BCNF 四级范式严格判定标准（必背对比表！）",
            [
                table(
                    ["范式级别", r"严格定义（针对所有非平凡 FD $X \to Y$）", "一句话白话排雷标准", "彻底消除了什么病症？"],
                    [
                        [
                            r"<strong>1NF</strong>（第一范式）",
                            r"每个属性的分量都是<strong>不可再分的原子值</strong>",
                            r"不能表中有表、不能一格塞“数学:90,英语:85”",
                            r"所有合法关系数据库表的最低门槛",
                        ],
                        [
                            r"<strong>2NF</strong>（第二范式）",
                            r"满足 1NF，且每个<strong>非主属性</strong>都<strong>完全函数依赖</strong>于每一个候选码",
                            r"<strong>不允许“非主属性对复合候选码产生部分依赖”！</strong>（注意：若所有候选码都是单属性，或没有非主属性，则自动满足 2NF！）",
                            r"消除<strong>非主属性</strong>对码的部分依赖",
                        ],
                        [
                            r"<strong>3NF</strong>（第三范式）",
                            r"对每个非平凡 $X \to Y$，满足以下两条<strong>之一</strong>即可：<br>① <strong>$X$ 是超码</strong>；或<br>② <strong>$Y$ 中每个属性都是主属性</strong>！",
                            r"在 2NF 基础上，再消灭<strong>“非主属性对码的传递依赖”</strong>（即左非超码、右含非主属性就违规！）",
                            r"消除<strong>非主属性</strong>对码的部分依赖与传递依赖",
                        ],
                        [
                            r"<strong>BCNF</strong>（巴斯-科德范式）",
                            r"对每个非平凡 $X \to Y$，<strong>左部 $X$ 必须全都是超码！</strong>",
                            r"<strong>铁血唯一条：箭头左边不是超码，直接判死刑（不是 BCNF）！</strong>",
                            r"同时消除<strong>主属性</strong>与非主属性对码的一切部分与传递依赖！",
                        ],
                    ],
                ),
            ],
        ),
        example(
            "经典例题：用 L/R/LR/N 法求全部候选码 + 精准判别最高范式",
            r"已知关系模式 $R(A, B, C, D, E)$，函数依赖集 $F = \{A \to C,\; BC \to D,\; CD \to E,\; E \to A\}$。<br>（1）求 $R$ 的全部候选码，并指出主属性与非主属性；<br>（2）判断 $R$ 最高属于第几范式（1NF / 2NF / 3NF / BCNF），并给出严格理由。",
            r"千万别一眼瞎猜候选码！先老老实实把 $A,B,C,D,E$ 归入 L / R / LR / N 四类，发现 $B$ 是唯一 L 类属性，再逐个拼 LR 类算闭包！",
            [
                r"<strong>第（1）问（L/R/LR/N 分类求全部候选码）：</strong><br>• 观察每条 FD 左右部：左边出现 $\{A, B, C, D, E\}$，右边出现 $\{A, C, D, E\}$。<br>• 分类结果：<strong>L 类 $= \{B\}$</strong>（必在每个候选码中！）；<strong>N 类 $= \emptyset$</strong>；<strong>R 类 $= \emptyset$</strong>；<strong>LR 类 $= \{A, C, D, E\}$</strong>！<br>• 先测核心 $B^+ = \{B\} \ne U$（还差 $A,C,D,E$），于是给 $B$ 逐个拼 1 个 LR 属性：<br>  - $(BA)^+ = \{B, A, C, D, E\} = U$ → <strong>$AB$ 是候选码！</strong><br>  - $(BC)^+ = \{B, C, D, E, A\} = U$ → <strong>$BC$ 是候选码！</strong><br>  - $(BD)^+ = \{B, D\} \ne U$（不够！）<br>  - $(BE)^+ = \{B, E, A, C, D\} = U$ → <strong>$BE$ 是候选码！</strong><br>• 剩下未包含已有候选码的 2-LR 组合只剩含 $D$ 的，但拼上 $A, C, E$ 任何之一都会变成已有码 $AB, BC, BE$ 的超集（非极小），故搜索彻底结束！<br><strong>全部候选码共 3 个：$AB,\; BC,\; BE$！</strong><br>• <strong>主属性：</strong>$\{A, B, C, E\}$；<strong>非主属性：</strong>仅 $\{D\}$！",
                r"<strong>第（2）问（逐级判范式）：</strong><br>• 先查 <strong>BCNF</strong>：$A \to C$ 的左部 $A$ 不是超码（$A^+ = \{A,C\} \ne U$）→ <strong>不是 BCNF</strong>。<br>• 再查 <strong>3NF</strong>（每条非平凡 FD 要么左部是超码、要么右部全为主属性）：<br>  - $A \to C$：右部 $C$ 是主属性（合规）；<br>  - $BC \to D$：左部 $BC$ 是候选码即超码（合规）；<br>  - $CD \to E$：右部 $E$ 是主属性（合规）；<br>  - $E \to A$：右部 $A$ 是主属性（合规）！<br><strong>四条 FD 全部通过 3NF 审核！故 $R$ 最高属于 3NF！</strong>",
            ],
            r"细品这道题的绝杀坑点：很多人漏找了候选码 $BC$，误以为 $BC \to D$ 的左部不是超码而判错成 2NF！用 <strong>L/R/LR/N 分类法</strong>把 3 个候选码全捞出来后，3NF 判定一眼清晰！",
            tag="候选码+范式压轴",
        ),
        warn(
            "规范化概念四大失分深坑",
            [
                r"<strong>以为“没有非主属性”就一定是 BCNF：</strong><strong>大错！</strong>“全码”或“没有非主属性”只能保证自动满足 <strong>3NF</strong>（因为任何 FD 的右部必然都是主属性），但<strong>不一定是 BCNF</strong>！（反例：$R(S, J, T)$，$SJ \to T, T \to J$，候选码为 $SJ$ 和 $ST$，无非主属性，满足 3NF，但 $T \to J$ 的左部 $T$ 不是超码，故不是 BCNF！）",
                r"<strong>2NF 陷阱——只查“当前主码”漏查“其他候选码”：</strong>2NF 要求非主属性对<strong>每一个候选码</strong>都是完全依赖！只要对任意一个候选码存在部分依赖，就立刻判为 1NF！",
                r"<strong>写 3NF 理由时漏写主属性定义：</strong>$X \to Y$ 左非超码时，若 $Y$ 是<strong>主属性</strong>，它<strong>并不破坏 3NF</strong>（它只破坏 BCNF）！只有当 $Y$ 含<strong>非主属性</strong>时才破坏 3NF！",
            ],
        ),
        tip(
            "战德臣 & 规范化速记口诀",
            r"<strong>“找码先分四阵营，L 与 N 必打底，R 类永不入码门，LR 逐个补上验；判范式看四句：1NF 原子值，2NF 消非主部分依，3NF 消非主传递依（左超码或右主属），BCNF 最绝情——所有左部全超码！”</strong>",
        ),
    ),
    section(
        "db-ch6-s4",
        "三、模式分解核心专题：无损分解 · 保持依赖 · 极小覆盖 · 3NF / BCNF 算法",
        "核心考点",
        intuition(
            r"零基础直觉：拆表不是拿菜刀乱砍！拆完之后必须守住哪两条底线？",
            [
                p(
                    r"假如你把一张表 $R(A,B,C)$ 随便拆成 $R_1(A,B)$ 和 $R_2(B,C)$，然后把两张子表自然连接 $R_1 \bowtie R_2$ 拼回去，结果居然多出一堆原本根本不存在的“虚假幽灵行”（叫<strong>信息失真 / 有损分解</strong>），那数据就彻底毁了！所以拆表有两条金科玉律："
                ),
                ul(
                    [
                        r"<strong>底线 1（必须无条件保证！）：无损连接性（Lossless Join）</strong>——把子表自然连接拼回来，必须和原表一模一样，不多一行假元组也不少一行真元组！",
                        r"<strong>底线 2（尽可能保证！）：保持函数依赖性（Dependency Preservation）</strong>——原表里的每一条业务规则（函数依赖）都能在各个子表里单独检查，不用每次插数据都做昂贵的跨表连接！",
                    ]
                ),
                p(
                    r"<strong>全章最著名的定理权衡：</strong>任何关系模式都<strong>一定能分解到 3NF 且同时做到“无损连接 + 保持依赖”</strong>；任何关系模式都<strong>一定能无损分解到 BCNF，但分解到 BCNF 时有时鱼与熊掌不可兼得，可能牺牲“保持依赖”！</strong>"
                ),
            ],
        ),
        principle(
            "一、无损分解判定两大神器 & 保持依赖验证",
            [
                formula(
                    r"神器 1：二元分解 $R \to \{R_1, R_2\}$ 无损连接充要条件（考场 5 秒秒杀！）",
                    [
                        p(
                            r"分解 $\rho = \{R_1, R_2\}$ 具有无损连接性 $\iff$ 两表的公共属性（交集 $R_1 \cap R_2$）能够函数决定其中至少一张子表的全部属性："
                        ),
                        p(
                            r"$$(R_1 \cap R_2) \to (R_1 - R_2) \in F^+ \qquad \text{或} \qquad (R_1 \cap R_2) \to (R_2 - R_1) \in F^+$$"
                        ),
                        p(
                            r"白话记忆：<strong>求交集 $I = R_1 \cap R_2$ 的闭包 $I_F^+$，只要 $R_1 \subseteq I_F^+$ 或 $R_2 \subseteq I_F^+$ 成立，就 100% 无损！</strong>（注意：此公式<strong>仅适用于拆成 2 张表</strong>；若拆成 3 张及以上，必须用 <strong>Chase 表格法</strong>！）"
                        ),
                    ],
                ),
                table(
                    ["核心专题", "操作步骤", "核心判断 / 停止条件"],
                    [
                        [
                            r"<strong>神器 2：多表无损检验（Chase 表格法）</strong>",
                            r"① 建表：列为全部属性 $A_1\dots A_n$，行为各子模式 $R_1\dots R_m$；<br>② 填初值：若 $A_j \in R_i$ 填 <strong>$a_j$</strong>，否则填 <strong>$b_{ij}$</strong>；<br>③ 反复按每条 FD $\alpha \to \beta$ 改写：若某两行在 $\alpha$ 列值全相等，就把它们在 $\beta$ 列的值改一致（<strong>优先改为 $a_j$</strong>，无 $a_j$ 则统一为行号小的 $b$）！",
                            r"只要出现<strong>某一行全部变成 $a_1, a_2, \dots, a_n$</strong> → <strong>无损分解！</strong>若扫完再无可改写且无全 $a$ 行 → <strong>有损分解！</strong>",
                        ],
                        [
                            r"<strong>保持函数依赖验证</strong>",
                            r"对每个子模式 $R_i$，找出落在 $R_i$ 内部的投影依赖集 $F_i = \pi_{R_i}(F)$，令 $G = \bigcup F_i$；对原 $F$ 的每条 $\alpha \to \beta$，算<strong>在 $G$ 下的闭包 $\alpha_G^+$</strong>（或循环扩张法）",
                            r"若原 $F$ 中每条 $\alpha \to \beta$ 都满足 <strong>$\beta \subseteq \alpha_G^+$</strong> → <strong>保持依赖！</strong>只要有一条推不出来 → <strong>不保持依赖！</strong>",
                        ],
                    ],
                ),
            ],
        ),
        derivation(
            "三大核心标准算法（背熟步骤，10 分模式分解大题零失误！）",
            [
                r"<strong>算法 A：求极小覆盖（正则覆盖 / 最小函数依赖集 $F_{\min}$）标准三步曲（顺序绝对不能乱！）</strong><br>① <strong>第一步（右部单属性化）：</strong>用分解律把每条 $X \to A_1 A_2 \dots A_k$ 全部拆成右部只有 1 个属性的 $X \to A_1,\; X \to A_2,\; \dots$<br>② <strong>第二步（删去冗余函数依赖）：</strong>逐条测试 $X \to A$：暂时把它从当前 $F$ 中拿掉（记剩集为 $F'$），算 $X_{F'}^+$；如果 $A \in X_{F'}^+$，说明靠别人就能推出它，<strong>永久删掉它！</strong><br>③ <strong>第三步（删去左部冗余属性）：</strong>对左部含 $\ge 2$ 个属性的每条 $XY \to A$，试着删掉左部某属性 $X$（测试剩下的 $Y$ 在当前 $F$ 下的闭包 $Y_F^+$）：如果 <strong>$A \in Y_F^+$</strong>，说明 $X$ 多余，<strong>把 $XY \to A$ 简化为 $Y \to A$！</strong>（删完后顺手去重）。",
                r"<strong>算法 B：3NF 分解合成算法（同时保证无损连接 + 保持依赖！）</strong><br>① 求出 $F$ 的极小覆盖 $F_{\min}$；<br>② 把 $F_{\min}$ 中<strong>左部完全相同</strong>的依赖合并回一条 $X \to Y_1 Y_2 \dots$，为每一组生成一张子表 $R_i(X Y_1 Y_2 \dots)$；<br>③ 若有某个子表被另一个子表真包含，删掉被包含的小子表；<br>④ <strong>【最关键防丢分步！】</strong>检查现有子表中，是否已经存在某一张子表完整包含了原模式 $R$ 的<strong>任意一个候选码 $K$</strong>：如果已有，结束！如果<strong>都没有包含候选码</strong>，则<strong>必须额外追加一张只含候选码的子表 $R_{\text{key}}(K)$</strong>（否则无法保证无损连接！）。",
                r"<strong>算法 C：BCNF 递归分解算法（保证无损连接，不一定保依赖）</strong><br>① 令当前分解集 $\rho = \{R\}$；<br>② 只要 $\rho$ 中还有某张表 $R_i$ 不满足 BCNF（即存在投影在 $R_i$ 上的非平凡依赖 $X \to Y$，其中 $X$ 不是 $R_i$ 的超码，且 $X \cap Y = \emptyset$）：<br>③ 立刻一刀把 $R_i$ 拆成两张表：<strong>$R_{i1} = X \cup Y$</strong>（把违规规则单独拎出去成新表！）和 <strong>$R_{i2} = R_i - Y$</strong>（原表删掉右部 $Y$，保留左部 $X$ 作连接桥梁！）；<br>④ 重复步骤 ②③，直到每张表都满足 BCNF！（注意：若考题写<strong>“只进行一轮分解”</strong>，执行一次步骤 ③ 立刻停止并写出结果！）。",
            ],
        ),
        example(
            "经典例题：极小覆盖 + 3NF 分解 + BCNF 分解全流程对比实战",
            r"已知关系模式 $R(A, B, C, D)$，函数依赖集 $F = \{A \to B,\; B \to C,\; A \to C,\; AB \to D\}$。<br>（1）求 $F$ 的极小覆盖 $F_{\min}$；<br>（2）将 $R$ 分解为保持函数依赖且无损连接的 3NF；<br>（3）检验将 $R$ 拆为 $R_1(A, B, D)$ 与 $R_2(B, C)$ 是否为 BCNF 且无损连接？",
            r"严格按“右部单属性 → 删冗余 FD → 删左部多余属性”三步求 $F_{\min}$，再用合成法建 3NF，最后用二元无损充要条件秒验！",
            [
                r"<strong>第（1）问（求极小覆盖 $F_{\min}$）：</strong><br>• <strong>步骤 1（右部单化）：</strong>原 $F$ 四条右部均已为单属性。<br>• <strong>步骤 2（删冗余 FD）：</strong><br>  - 测 $A \to B$：去掉后 $A^+ = \{A, C\}$ 不含 $B$ → 保留；<br>  - 测 $B \to C$：去掉后 $B^+ = \{B\}$ 不含 $C$ → 保留；<br>  - 测 $A \to C$：去掉后剩余 $\{A \to B, B \to C, AB \to D\}$，算 $A^+ = \{A, B, C, D\}$ <strong>包含 $C$！</strong> → <strong>删掉 $A \to C$！</strong><br>  - 测 $AB \to D$：去掉后 $(AB)^+ = \{A, B, C\}$ 不含 $D$ → 保留。<br>  此时剩 $F_1 = \{A \to B,\; B \to C,\; AB \to D\}$。<br>• <strong>步骤 3（删左部冗余属性）：</strong>仅 $AB \to D$ 左部有 2 个属性：<br>  - 试删 $B$（看 $A$ 单独行不行）：在 $F_1$ 下算 $A^+ = \{A, B, C, D\}$ <strong>包含 $D$！</strong>说明 $B$ 多余 → <strong>把 $AB \to D$ 化简为 $A \to D$！</strong><br>  最终极小覆盖：<strong>$F_{\min} = \{A \to B,\; B \to C,\; A \to D\}$</strong>！",
                r"<strong>第（2）问（3NF 合成算法）：</strong><br>• 合并同左部：$\{A \to BD,\; B \to C\}$；<br>• 生成两张子表：$R_1(A, B, D)$ 和 $R_2(B, C)$；<br>• 检查候选码：原模式 $R$ 的唯一候选码为 $A$（$A^+ = ABCD$），而 $R_1(A, B, D)$ <strong>已经包含候选码 $A$</strong>，无需补表！<br>故 3NF 无损保依赖分解为 <strong>$\rho = \{R_1(A, B, D),\; R_2(B, C)\}$</strong>！",
                r"<strong>第（3）问（验 BCNF 与无损连接）：</strong><br>• 验 BCNF：$R_1(A, B, D)$ 投影依赖仅 $A \to B, A \to D$，左部 $A$ 是 $R_1$ 超码 → BCNF；$R_2(B, C)$ 投影依赖仅 $B \to C$，左部 $B$ 是 $R_2$ 超码 → BCNF！<br>• 验无损连接：交集 $R_1 \cap R_2 = \{B\}$，而 $B \to C$ 使 $B^+ = \{B, C\} \supseteq R_2$，满足二元无损充要条件 → <strong>无损连接！</strong>",
            ],
            r"核验超级易错点：求极小覆盖时，<strong>必须先删冗余 FD 再删左部冗余属性（或删完左部后再复查一遍是否新产生冗余 FD）</strong>！特别记住：关系模式的极小覆盖不一定唯一，只要三条件（等价、右单属性、无冗余 FD、无左冗余属性）全满足就得满分！",
            tag="极小覆盖+分解全流程",
        ),
        warn(
            "模式分解四大高频失分雷区",
            [
                r"<strong>3NF 合成算法忘记补候选码表：</strong>比如 $R(A,B,C,D)$ 仅 $A \to B$，极小覆盖只生成 $R_1(A,B)$，没包含候选码 $ACD$，如果不补上 $R_2(A,C,D)$，连属性 $C,D$ 都丢了、必然有损！",
                r"<strong>BCNF 分解时误丢连接桥梁 $X$：</strong>拆违规依赖 $X \to Y$ 时，两张表是 <strong>$(X \cup Y)$</strong> 和 <strong>$(R - Y)$</strong>——注意 $X$ 在两张表里<strong>都要保留</strong>（$X$ 就是保证无损连接的交集桥梁！）！",
                r"<strong>错把二元无损公式拿去套三表分解：</strong>拆成 3 张表 $\{R_1, R_2, R_3\}$ 时，必须用 <strong>Chase 表格法</strong>（或依次证明两步无损合成），绝不能只看两两交集！",
            ],
        ),
        tip(
            "模式分解终极速记口诀",
            r"<strong>“极小覆盖三板斧：拆右、删条、砍左赘；3NF 合并同左部，查码缺码补一张（无损保依全都有）；BCNF 见违就切，$X \cup Y$ 配 $R - Y$，必无损但可能丢依赖！”</strong>",
        ),
    ),
    section(
        "db-ch6-s5",
        "四、典型例题与试卷真题精讲（10 分模式分解压轴满分演练）",
        "核心考点",
        intuition(
            r"零基础实战视角：期末第五大题 10 分怎么一分不丢地写进答题卡？",
            [
                p(
                    r"本节把本校真实期末试卷第五大题（10 分）以及《大题解题方法》经典难题完整搬上黑板，手把手演示<strong>踩分步骤格式</strong>：阅卷老师评 10 分模式分解大题时，极度看重<strong>公理编号（F1/F2/F3）、候选码求证闭包过程、破坏范式的具体依赖引用、以及分解后子模式的规范书写</strong>！"
                ),
            ],
        ),
        principle(
            "第五大题（10 分）阅卷踩分标准模板",
            [
                ul(
                    [
                        r"<strong>公理证明（3 分）：</strong>只能调用 F1（自反）、F2（增广）、F3（传递），每步写清依据公理编号。",
                        r"<strong>找候选码（2 分）：</strong>写出 L/R/LR/N 分类与闭包验证 $K^+ = U$，同时写清主属性集合。",
                        r"<strong>范式判定（2 分）：</strong>明确指出破坏高一级范式的具体函数依赖及类型（部分依赖 / 传递依赖 / 左部非超码）。",
                        r"<strong>模式分解（3 分）：</strong>写清每轮拆出的子模式集合与对应码，若需检验无损则补上交集闭包或 Chase 结论。",
                    ]
                )
            ],
        ),
        example(
            "真题 1：期末试卷第五大题全真 10 分演练（Armstrong 证明 + 候选码 + 范式判定 + BCNF 一轮分解）",
            r"（1）用 Armstrong 公理系统证明<strong>分解律（F5）</strong>：若 $\alpha \to \beta\gamma$ 被 $F$ 逻辑蕴涵，则 $\alpha \to \beta$ 和 $\alpha \to \gamma$ 均被 $F$ 逻辑蕴涵。（3 分）<br>（2）已知关系模式 $R(A, B, C, D, E, G)$，函数依赖集 $F = \{A \to B,\; BC \to D,\; D \to E,\; A \to G\}$。<br>① 求 $R$ 的候选码与主属性；（2 分）<br>② 判断 $R$ 最高属于第几范式，并说明理由；（2 分）<br>③ 给出 $R$ 的一个 BCNF 分解（若只需一轮分解请写清违规依赖，并给出最终彻底 BCNF 分解结果）。（3 分）",
            r"第（1）问严格限定只能用三大公理 F1（自反）、F2（增广）、F3（传递），严禁跳步！第（2）问用 L/R/LR/N 分类法找码 → 逐级查范式 → 按 BCNF 违规 FD 逐轮拆表！",
            [
                r"<strong>第（1）问（Armstrong 公理证明分解律 F5，满分标准格式）：</strong><br>① 因为 $\beta \subseteq \beta\gamma$ 且 $\gamma \subseteq \beta\gamma$，由 <strong>F1（自反律）</strong> 得：$\beta\gamma \to \beta$ 与 $\beta\gamma \to \gamma$ 被 $F$ 逻辑蕴涵；<br>② 已知 $\alpha \to \beta\gamma$ 被 $F$ 逻辑蕴涵，对 $\alpha \to \beta\gamma$ 与 $\beta\gamma \to \beta$ 应用 <strong>F3（传递律）</strong>，得 $\alpha \to \beta$ 被 $F$ 逻辑蕴涵；<br>③ 同理，对 $\alpha \to \beta\gamma$ 与 $\beta\gamma \to \gamma$ 应用 <strong>F3（传递律）</strong>，得 $\alpha \to \gamma$ 被 $F$ 逻辑蕴涵。证毕！",
                r"<strong>第（2）问 ①（求候选码与主属性）：</strong><br>观察 $F = \{A \to B,\; BC \to D,\; D \to E,\; A \to G\}$ 左右部：<br>• <strong>L 类 $= \{A, C\}$</strong>（$A, C$ 从未在右边出现，必在所有候选码中！）；<br>• <strong>R 类 $= \{E, G\}$</strong>（绝不在候选码中）；<strong>LR 类 $= \{B, D\}$</strong>；<strong>N 类 $= \emptyset$</strong>。<br>• 算核心闭包 $(AC)^+$：$AC \xrightarrow{A\to B} ABC \xrightarrow{BC\to D} ABCD \xrightarrow{D\to E} ABCDE \xrightarrow{A\to G} ABCDEG = U$！<br>因为 $(AC)^+ = U$，故 <strong>唯一候选码为 $AC$</strong>，<strong>主属性为 $\{A, C\}$</strong>，非主属性为 $\{B, D, E, G\}$！",
                r"<strong>第（2）问 ②（最高范式判定与踩分理由）：</strong><br>观察非主属性 $B, G$ 与候选码 $AC$ 的关系：存在 $A \to B$ 和 $A \to G$，而 $A$ 是候选码 $AC$ 的<strong>真子集</strong>，因此非主属性 $B, G$ <strong>部分函数依赖</strong>于候选码 $AC$！<br><strong>结论：不满足 2NF，故 $R$ 最高仅属于 1NF！</strong>",
                r"<strong>第（2）问 ③（BCNF 逐轮拆表）：</strong><br>• <strong>第 1 轮分解：</strong>选违规依赖 $A \to BG$（左部 $A$ 非超码），拆成：$R_1(A, B, G)$（满足 BCNF，码 $A$）和 $R_2(A, C, D, E)$（剩余属性 $R - \{B,G\}$，注意此时原 $BC \to D$ 因 $B$ 已被拆出，在 $R_2$ 内仍成立投影依赖 $AC \to D$ 和 $D \to E$！）。<br>• <strong>第 2 轮分解（继续拆 $R_2$ 至彻底 BCNF）：</strong>在 $R_2(A, C, D, E)$ 中，候选码仍为 $AC$，而 $D \to E$ 的左部 $D$ 不是 $R_2$ 超码！再拆成：$R_{21}(D, E)$（BCNF，码 $D$）和 $R_{22}(A, C, D)$（BCNF，码 $AC$）！<br><strong>最终无损 BCNF 分解：$\rho = \{R_1(A, B, G),\; R_{21}(D, E),\; R_{22}(A, C, D)\}$！</strong>（提示：注意此 BCNF 分解丢失了跨表依赖 $BC \to D$；若改按 $BC \to D$ 先拆，或先做 3NF 分解则得到 $\{R_1(A,B,G), R_2(B,C,D), R_3(D,E), R_4(A,C)\}$——同时满足无损、保依赖且竟然也是 BCNF！）",
            ],
            r"神级技巧对比：看到最后括号里的两种拆法了吗？同样是 BCNF 分解，拆的顺序不同，结果可能完全不同！如果先拆 $D \to E$ 得 $(DE, ABCDG)$，再拆 $BC \to D$ 得 $(DE, BCD, ABCG)$，最后拆 $A \to BG$ 得 <strong>$\{R_1(D,E),\; R_2(B,C,D),\; R_3(A,B,G),\; R_4(A,C)\}$</strong>，不仅全员 BCNF，还连 $BC \to D$ 都完美保持了！考试里优先拆“右部不再推别人”的尾巴依赖（如 $D\to E$）往往更不容易丢依赖！",
            tag="10 分期末真题",
        ),
        example(
            "真题 2：Armstrong 证明伪传递律（F6）+ Chase 表格法验三表无损连接",
            r"（1）用 Armstrong 公理证明<strong>伪传递律（F6）</strong>：若 $X \to Y$ 且 $WY \to Z$，则 $WX \to Z$。<br>（2）已知 $R(A, B, C, D)$，$F = \{A \to B,\; C \to D\}$，判断分解 $\rho = \{R_1(A, B),\; R_2(C, D),\; R_3(A, C)\}$ 是否为无损分解（用 Chase 表格法演示）。",
            r"伪传递律的诀窍是用 <strong>F2（增广律）</strong> 给 $X \to Y$ 两边同时贴上 $W$，立刻变出 $WX \to WY$，再和 $WY \to Z$ 接力用 F3（传递律）！Chase 表格法只需建 3 行 4 列表格照 FD 改字母！",
            [
                r"<strong>第（1）问（证明 F6 伪传递律）：</strong><br>① 已知 $X \to Y$，对两边同时应用 <strong>F2（增广律）</strong> 增广属性 $W$，得：$WX \to WY$；<br>② 已知 $WY \to Z$，对 $WX \to WY$ 与 $WY \to Z$ 应用 <strong>F3（传递律）</strong>，得：$WX \to Z$。证毕！",
                r"<strong>第（2）问（Chase 表格法逐行演练）：</strong><br>① 初始表格（属于该子模式填 $a_j$，不属于填 $b_{ij}$）：<br>• $R_1(A,B)$：$(a_1,\; a_2,\; b_{13},\; b_{14})$<br>• $R_2(C,D)$：$(b_{21},\; b_{22},\; a_3,\; a_4)$<br>• $R_3(A,C)$：$(a_1,\; b_{32},\; a_3,\; b_{34})$<br>② 应用 $A \to B$：$R_1$ 与 $R_3$ 在 $A$ 列同为 $a_1$，故将 $R_3$ 的 $B$ 列 $b_{32}$ 改为 <strong>$a_2$</strong>！此时 $R_3 = (a_1,\; a_2,\; a_3,\; b_{34})$。<br>③ 应用 $C \to D$：$R_2$ 与 $R_3$ 在 $C$ 列同为 $a_3$，故将 $R_3$ 的 $D$ 列 $b_{34}$ 改为 <strong>$a_4$</strong>！此时 $R_3 = (a_1,\; a_2,\; a_3,\; a_4)$！<br>④ 第 3 行出现<strong>全 $a$ 行 $(a_1, a_2, a_3, a_4)$</strong> → <strong>结论：该三表分解具有无损连接性！</strong>",
            ],
            r"直觉验证：$R_3(A,C)$ 恰好是原模式的候选码！在 3NF 合成算法里，正因为补上了候选码表 $R_3(A,C)$，才把原本毫无交集的 $R_1(A,B)$ 和 $R_2(C,D)$ 像拉链一样无缝接成无损分解！",
            tag="证明+Chase 实战",
        ),
        warn(
            "考场书写规范避坑提醒",
            [
                r"<strong>证明题绝不能漏写公理名称：</strong>每次推导务必在括号里标注“由 F1（自反律）/ F2（增广律）/ F3（传递律）”，评卷按步骤给分！",
                r"<strong>判断关系实例是否合法时看清“同左必同右”：</strong>两行 $X$ 不同时根本不违背 $X \to Y$；只有出现“两行 $X$ 相同但 $Y$ 不同”才能一票否决！",
            ],
        ),
        tip(
            "第五大题 10 分速胜心法",
            r"<strong>“公理证明只用一二三（自反增广传递），找码分类不漏项，范式判定写具体违例 FD，拆表记得查码保无损！”</strong>",
        ),
    ),
]
