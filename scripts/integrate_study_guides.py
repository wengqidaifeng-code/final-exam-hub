#!/usr/bin/env python3
"""
Integrate original HTML handbooks (Computer Networks, Database Principles, Linux OS)
natively into `chapters[].studySections` of each subject JSON, and enrich OOP Java & CSAPP
with equally detailed, structured chapter study guides (tables, code blocks, pitfalls).

Also removes external `handbookUrl` / `handbookLabel` links from subject JSON metadata so
learners study inside the unified interactive Knowledge Study Workbench.
"""

import json
import os
import re
import subprocess
from bs4 import BeautifulSoup, Comment, NavigableString, Tag

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SUBJECTS_DIR = os.path.join(ROOT, "public", "data", "subjects")
HANDBOOKS_DIR = os.path.join(ROOT, "public", "handbooks")


def read_handbook_html(filename):
    disk_path = os.path.join(HANDBOOKS_DIR, filename)
    if os.path.exists(disk_path):
        return open(disk_path, encoding="utf-8").read()
    # Fallback to git HEAD when standalone public/handbooks/ has been retired
    return subprocess.check_output(
        ["git", "show", f"HEAD:public/handbooks/{filename}"],
        cwd=ROOT,
        encoding="utf-8"
    )

ALLOWED_TAGS = {
    "div", "p", "h3", "h4", "h5", "ul", "ol", "li",
    "table", "thead", "tbody", "tfoot", "tr", "th", "td",
    "pre", "code", "strong", "b", "em", "i", "u", "mark", "sup", "sub",
    "blockquote", "span", "br", "hr", "details", "summary", "dl", "dt", "dd"
}

CLASS_MAP = {
    "syllabus-box": "sgSyllabus",
    "syllabus": "sgSyllabus",
    "meta-bar": "sgMeta",
    "tip-box": "sgTip",
    "tip": "sgTip",
    "warn-box": "sgWarn",
    "warning-box": "sgWarn",
    "pitfall": "sgWarn",
    "trap-box": "sgWarn",
    "alert": "sgWarn",
    "note-box": "sgCallout",
    "callout": "sgCallout",
    "highlight-box": "sgCallout",
    "summary-box": "sgCallout",
    "formula-box": "sgFormula",
    "formula": "sgFormula",
    "flow-box": "sgFlow",
    "diagram-row": "sgFlow",
    "diagram": "sgFlow",
    "code-block": "sgCodeWrap",
    "badge": "sgBadge",
    "tag": "sgBadge",
    "pill": "sgBadge",
    "kp-badge": "sgBadge",
    "exam-tag": "sgBadge",
    "key-point": "sgCallout",
    "compare-grid": "sgGrid",
    "grid-2": "sgGrid",
    "two-col": "sgGrid",
    "card-grid": "sgGrid",
}


def sanitize_fragment(node):
    """Sanitize a BeautifulSoup Tag into clean, theme-adaptive semantic HTML."""
    frag = BeautifulSoup(str(node), "html.parser")

    # Strip all HTML comments (<!-- ... -->) so they never leak as text
    for cmt in frag.find_all(string=lambda s: isinstance(s, Comment)):
        cmt.extract()

    # Remove unwanted interactive/script elements completely
    for bad in frag.find_all(["script", "style", "iframe", "button", "input", "textarea", "select", "form", "svg"]):
        bad.decompose()

    # Clean every remaining tag
    for tag in list(frag.find_all(True)):
        if tag.name not in ALLOWED_TAGS:
            tag.unwrap()
            continue

        # Map semantic classes, drop everything else (especially inline colors/styles)
        orig_classes = tag.get("class") or []
        mapped = []
        for cls in orig_classes:
            lc = cls.lower()
            if cls in CLASS_MAP:
                mapped.append(CLASS_MAP[cls])
            else:
                for k, v in CLASS_MAP.items():
                    if k in lc and v not in mapped:
                        mapped.append(v)

        # Keep colspan/rowspan for tables
        new_attrs = {}
        if mapped:
            new_attrs["class"] = list(dict.fromkeys(mapped))
        if tag.name in ("td", "th"):
            if tag.get("colspan"):
                new_attrs["colspan"] = tag["colspan"]
            if tag.get("rowspan"):
                new_attrs["rowspan"] = tag["rowspan"]
        if tag.name == "details" and tag.has_attr("open"):
            new_attrs["open"] = ""
        tag.attrs = new_attrs

    # Wrap every <table> in .sgTableWrap for mobile horizontal scrolling
    for tbl in list(frag.find_all("table")):
        parent = tbl.parent
        if not (isinstance(parent, Tag) and "sgTableWrap" in (parent.get("class") or [])):
            wrapper = frag.new_tag("div", attrs={"class": "sgTableWrap"})
            tbl.wrap(wrapper)

    # Remove empty divs/spans/p
    for _ in range(2):
        for tag in list(frag.find_all(["div", "span", "p"])):
            if not tag.get_text(strip=True) and not tag.find(["table", "pre", "hr", "br"]):
                tag.decompose()

    html = str(frag).strip()
    html = re.sub(r"\n{3,}", "\n\n", html)
    return html


def extract_heading_and_badge(heading_tag):
    """Extract clean title and optional badge from a section heading."""
    if not heading_tag:
        return ("核心考点精讲", "")
    clone = BeautifulSoup(str(heading_tag), "html.parser")
    badges = []
    for sp in clone.find_all("span"):
        t = sp.get_text(" ", strip=True)
        if t and len(t) <= 22:
            badges.append(t)
            sp.decompose()
    title = re.sub(r"\s+", " ", clone.get_text(" ", strip=True)).strip()
    badge = " · ".join(badges[:2])
    if not title and badge:
        title, badge = badge, ""
    return (title, badge)


def extract_computer_networks():
    """Extract 7 chapters' syllabus + kp-section guides from computer-networks.html."""
    soup = BeautifulSoup(read_handbook_html("computer-networks.html"), "html.parser")
    result = {}
    for ch_idx in range(7):
        sec = soup.find(id=f"ch{ch_idx + 1}")
        if not sec:
            continue
        sections = []
        # 1. Syllabus box
        syl = sec.find("div", class_="syllabus-box", recursive=False)
        if syl:
            sections.append({
                "id": f"cn-ch{ch_idx}-syl",
                "title": "本章考试大纲原话与考法定位",
                "badge": "考纲原话",
                "html": sanitize_fragment(syl)
            })
        # 2. Each kp-section
        for k_idx, kp in enumerate(sec.find_all("div", class_="kp-section", recursive=False), start=1):
            kp_clone = BeautifulSoup(str(kp), "html.parser")
            root_kp = kp_clone.find("div", class_="kp-section")
            h = root_kp.find(["h3", "h2", "h4"])
            title, badge = extract_heading_and_badge(h)
            if h:
                h.decompose()
            sections.append({
                "id": f"cn-ch{ch_idx}-kp{k_idx}",
                "title": title,
                "badge": badge or "核心考点",
                "html": sanitize_fragment(root_kp)
            })
        result[ch_idx] = sections
    return result


def extract_linux_os():
    """Extract 10 chapters' syllabus, exam overview, and detailed knowledge points from linux-os.html."""
    soup = BeautifulSoup(read_handbook_html("linux-os.html"), "html.parser")
    vg = soup.find(id="view-guide")
    blocks = vg.find_all("div", class_="chapter-block", recursive=False)
    result = {}
    for ch_idx, blk in enumerate(blocks):
        sections = []
        # Syllabus box if present
        syl = blk.find("div", class_="syllabus-box", recursive=False)
        if syl:
            sections.append({
                "id": f"lnx-ch{ch_idx}-syl",
                "title": "本章考纲范围与高频焦点",
                "badge": "考纲定位",
                "html": sanitize_fragment(syl)
            })
        for s_idx, card in enumerate(blk.find_all("section", class_="card", recursive=False), start=1):
            cid = card.get("id", "")
            if "quiz" in cid:
                continue  # Past exam items are already in the interactive question bank
            card_clone = BeautifulSoup(str(card), "html.parser")
            croot = card_clone.find("section")
            h2 = croot.find("h2")
            h2_title, _ = extract_heading_and_badge(h2)
            if h2:
                h2.decompose()
            # If this is the detailed knowledge card with multiple h3 subsections, split by h3 for granular mastery tracking!
            h3s = croot.find_all("h3", recursive=False)
            if len(h3s) >= 2:
                children = [
                    c for c in croot.children
                    if not isinstance(c, Comment) and not (isinstance(c, NavigableString) and not str(c).strip())
                ]
                buckets = []
                cur_title = h2_title or "知识梳理"
                cur_badge = "考点精讲"
                cur_nodes = []
                for child in children:
                    if isinstance(child, Tag) and child.name == "h3":
                        if cur_nodes:
                            buckets.append((cur_title, cur_badge, cur_nodes))
                        cur_title, cur_badge = extract_heading_and_badge(child)
                        cur_badge = cur_badge or "知识精讲"
                        cur_nodes = []
                    else:
                        cur_nodes.append(child)
                if cur_nodes:
                    buckets.append((cur_title, cur_badge, cur_nodes))
                for b_idx, (bt, bb, bnodes) in enumerate(buckets, start=1):
                    wrapper = BeautifulSoup("<div></div>", "html.parser").div
                    for bn in bnodes:
                        wrapper.append(BeautifulSoup(str(bn), "html.parser"))
                    html = sanitize_fragment(wrapper)
                    if html:
                        sections.append({
                            "id": f"lnx-ch{ch_idx}-s{s_idx}-{b_idx}",
                            "title": bt,
                            "badge": bb,
                            "html": html
                        })
            else:
                html = sanitize_fragment(croot)
                if html:
                    sections.append({
                        "id": f"lnx-ch{ch_idx}-s{s_idx}",
                        "title": h2_title or f"考点精讲 {s_idx}",
                        "badge": "考情定位" if "overview" in cid else "知识精讲",
                        "html": html
                    })
        result[ch_idx] = sections
    return result


def split_db_card_by_h2(card):
    """Split a database-principles chapter-card into [(title, badge, html), ...] by h2."""
    children = [
        c for c in card.children
        if not isinstance(c, Comment) and not (isinstance(c, NavigableString) and not str(c).strip())
    ]
    out = []
    meta_nodes = []
    cur_title = None
    cur_badge = ""
    cur_nodes = []

    for child in children:
        if isinstance(child, Tag) and "chapter-title" in (child.get("class") or []):
            continue
        if isinstance(child, Tag) and child.name == "h2":
            if cur_title is not None:
                out.append((cur_title, cur_badge, cur_nodes))
            elif meta_nodes:
                out.append(("本章考试地位与考纲定位", "考情总览", meta_nodes))
                meta_nodes = []
            cur_title, cur_badge = extract_heading_and_badge(child)
            cur_nodes = []
        else:
            if cur_title is None:
                meta_nodes.append(child)
            else:
                cur_nodes.append(child)
    if cur_title is not None:
        out.append((cur_title, cur_badge, cur_nodes))
    elif meta_nodes:
        out.append(("本章考试地位与考纲定位", "考情总览", meta_nodes))

    cleaned = []
    for title, badge, nodes in out:
        wrapper = BeautifulSoup("<div></div>", "html.parser").div
        for n in nodes:
            wrapper.append(BeautifulSoup(str(n), "html.parser"))
        html = sanitize_fragment(wrapper)
        if html:
            cleaned.append((title, badge or "核心考点", html))
    return cleaned


def extract_database_principles():
    """Extract 9 chapters of Database Principles from database-principles.html."""
    soup = BeautifulSoup(read_handbook_html("database-principles.html"), "html.parser")
    result = {i: [] for i in range(9)}

    direct_map = {
        "ch1": 0,
        "ch2": 1,
        "ch7": 6,
        "ch8": 7,
        "ch11": 8,
    }
    for card_id, ch_idx in direct_map.items():
        card = soup.find(id=card_id)
        if not card:
            continue
        for idx, (title, badge, html) in enumerate(split_db_card_by_h2(card), start=1):
            result[ch_idx].append({
                "id": f"db-ch{ch_idx}-s{idx}",
                "title": title,
                "badge": badge,
                "html": html
            })

    # Split ch34 -> ch=2 (SQL) and ch=3 (Integrity)
    card34 = soup.find(id="ch34")
    if card34:
        for idx, (title, badge, html) in enumerate(split_db_card_by_h2(card34), start=1):
            if "第 4 章" in title or "完整性" in title:
                result[3].append({"id": f"db-ch3-s{idx}", "title": title, "badge": badge, "html": html})
            elif "考法与范围总览" in title or "考试地位" in title:
                result[2].append({"id": f"db-ch2-s{idx}", "title": title, "badge": badge, "html": html})
                result[3].append({"id": f"db-ch3-ov{idx}", "title": title, "badge": badge, "html": html})
            else:
                result[2].append({"id": f"db-ch2-s{idx}", "title": title, "badge": badge, "html": html})

    # Split ch56 -> ch=4 (Security) and ch=5 (Design)
    card56 = soup.find(id="ch56")
    if card56:
        for idx, (title, badge, html) in enumerate(split_db_card_by_h2(card56), start=1):
            if "第 6 章" in title or "数据库设计" in title:
                result[5].append({"id": f"db-ch5-s{idx}", "title": title, "badge": badge, "html": html})
            elif "考纲范围" in title or "考试地位" in title:
                result[4].append({"id": f"db-ch4-s{idx}", "title": title, "badge": badge, "html": html})
                result[5].append({"id": f"db-ch5-ov{idx}", "title": title, "badge": badge, "html": html})
            else:
                result[4].append({"id": f"db-ch4-s{idx}", "title": title, "badge": badge, "html": html})

    return result


def build_oop_java_guides():
    """Rich, granular chapter-by-chapter study guides for OOP Java (9 chapters)."""
    return {
        0: [
            {
                "id": "java-ch0-s1",
                "title": "1.1 JDK / JRE / JVM 三层架构与跨平台原理",
                "badge": "必考概念",
                "html": """
<p>Java 实现「<strong>一次编译，到处运行（Write Once, Run Anywhere）</strong>」的核心在于 <strong>字节码（.class）+ 平台相关的 JVM</strong>：</p>
<div class="sgTableWrap"><table>
<thead><tr><th>层级</th><th>英文全称</th><th>包含内容</th><th>典型用途</th></tr></thead>
<tbody>
<tr><td><strong>JVM</strong></td><td>Java Virtual Machine</td><td>字节码解释器、JIT 即时编译器、垃圾回收器（GC）</td><td>屏蔽不同操作系统差异，真正执行 <code>.class</code> 字节码</td></tr>
<tr><td><strong>JRE</strong></td><td>Java Runtime Environment</td><td><strong>JVM + 核心类库</strong>（如 <code>java.lang</code>、<code>java.util</code>）</td><td>仅运行已编译好的 Java 程序</td></tr>
<tr><td><strong>JDK</strong></td><td>Java Development Kit</td><td><strong>JRE + 开发工具</strong>（<code>javac</code>、<code>java</code>、<code>javadoc</code>、<code>jdb</code>）</td><td>编写、编译、调试 Java 程序</td></tr>
</tbody></table></div>
<div class="sgCallout"><strong>编译运行完整链路：</strong><code>Hello.java</code>（源代码） → <code>javac Hello.java</code>（编译为与平台无关的字节码 <code>Hello.class</code>） → <code>java Hello</code>（由 JVM 加载并解释/JIT 编译执行，注意<strong>运行时不加 <code>.class</code> 后缀</strong>）。</div>"""
            },
            {
                "id": "java-ch0-s2",
                "title": "1.2 源文件命名规则与 main 方法签名",
                "badge": "高频易错",
                "html": """
<ul>
<li>一个 <code>.java</code> 源文件中<strong>最多只能有一个 <code>public class</code></strong>，且该类名必须与文件名<strong>严格一致（区分大小写）</strong>；非 public 类可以有多个，编译后每个类都会生成一个独立的 <code>.class</code> 文件。</li>
<li>程序唯一合法入口签名：<code>public static void main(String[] args)</code>（<code>public</code> 与 <code>static</code> 顺序可互换，参数名 <code>args</code> 可改，也可写成 <code>String... args</code>）。</li>
<li>Java 支持三种注释：单行 <code>//</code>、多行 <code>/* ... */</code>、文档注释 <code>/** ... */</code>（可用 <code>javadoc</code> 生成 API 文档）。</li>
</ul>
<div class="sgWarn"><strong>易错排雷：</strong>Java <strong>不是纯编译型也不是纯解释型</strong>，而是「先编译为字节码，再由 JVM 解释 + JIT 即时编译执行」；且 JVM 本身是<strong>平台相关</strong>的，字节码才是平台无关的！</div>"""
            }
        ],
        1: [
            {
                "id": "java-ch1-s1",
                "title": "2.1 八大基本数据类型、字节长度与字面量后缀",
                "badge": "必考表格",
                "html": """
<div class="sgTableWrap"><table>
<thead><tr><th>类别</th><th>类型</th><th>位数/字节</th><th>取值范围 / 说明</th><th>类成员默认值</th></tr></thead>
<tbody>
<tr><td rowspan="4">整型</td><td><code>byte</code></td><td>8 bit (1B)</td><td><code>-128 ~ 127</code>（$-2^7 \\sim 2^7-1$）</td><td><code>0</code></td></tr>
<tr><td><code>short</code></td><td>16 bit (2B)</td><td><code>-32768 ~ 32767</code></td><td><code>0</code></td></tr>
<tr><td><code>int</code></td><td>32 bit (4B)</td><td>约 $\\pm 2.1\\times 10^9$（<strong>整型字面量默认类型</strong>）</td><td><code>0</code></td></tr>
<tr><td><code>long</code></td><td>64 bit (8B)</td><td>字面量必须加后缀 <code>L</code>（如 <code>100L</code>）</td><td><code>0L</code></td></tr>
<tr><td rowspan="2">浮点</td><td><code>float</code></td><td>32 bit (4B)</td><td>单精度，字面量必须加 <code>f/F</code>（否则 <code>float x = 3.14;</code> 编译报错！）</td><td><code>0.0f</code></td></tr>
<tr><td><code>double</code></td><td>64 bit (8B)</td><td>双精度（<strong>浮点字面量默认类型</strong>）</td><td><code>0.0d</code></td></tr>
<tr><td>字符</td><td><code>char</code></td><td>16 bit (2B)</td><td><strong>无符号</strong> UTF-16（<code>0 ~ 65535</code>），单引号 <code>'A'</code></td><td><code>'\\u0000'</code></td></tr>
<tr><td>布尔</td><td><code>boolean</code></td><td>JVM 依赖</td><td>只能取 <code>true</code> / <code>false</code>，<strong>绝不能与 0/1 互转</strong></td><td><code>false</code></td></tr>
</tbody></table></div>
<div class="sgWarn"><strong>高频三大坑：</strong><br>1. <strong>局部变量没有默认值</strong>，使用前必须显式初始化，否则编译错误；只有类的成员变量（实例变量/静态变量）才有默认值。<br>2. <code>byte/short/char</code> 参与算术运算时自动提升为 <code>int</code>：<code>byte b = 1; b = b + 1;</code> <strong>编译报错</strong>，但复合赋值 <code>b += 1;</code> 隐含强转 <code>(byte)(b + 1)</code>，<strong>编译通过</strong>！<br>3. 浮点数存在精度误差（<code>0.1 + 0.2 != 0.3</code>），金融/精确运算应使用 <code>BigDecimal</code>。</div>"""
            },
            {
                "id": "java-ch1-s2",
                "title": "2.2 运算符优先级、短路逻辑与自增陷阱",
                "badge": "阅读程序高频",
                "html": """
<ul>
<li><strong>短路与 <code>&amp;&amp;</code> vs 按位/逻辑与 <code>&amp;</code></strong>：当左操作数为 <code>false</code> 时，<code>&amp;&amp;</code> <strong>不再计算右操作数</strong>（避免空指针或除零，如 <code>s != null &amp;&amp; s.length() &gt; 0</code>）；<code>&amp;</code> 两侧都会求值。同理 <code>||</code> 在左侧为 <code>true</code> 时短路。</li>
<li><strong>整数除法与取模</strong>：<code>5 / 2 == 2</code>（向零截断）；取模 <code>%</code> 结果的符号<strong>与被除数（左操作数）一致</strong>（<code>-7 % 3 == -1</code>，<code>7 % -3 == 1</code>）。</li>
<li><strong>移位运算符</strong>：<code>&lt;&lt;</code> 左移（低位补 0）；<code>&gt;&gt;</code> <strong>算术右移</strong>（高位补符号位）；<code>&gt;&gt;&gt;</code> <strong>无符号/逻辑右移</strong>（高位一律补 0，负数右移变正数）。</li>
<li><strong>字符串拼接 <code>+</code></strong>：从左到右结合，遇到 <code>String</code> 后变为拼接：<code>1 + 2 + "3"</code> 结果为 <code>"33"</code>，而 <code>"3" + 1 + 2</code> 结果为 <code>"312"</code>！</li>
</ul>"""
            },
            {
                "id": "java-ch1-s3",
                "title": "2.3 String 不可变性、常量池与 StringBuilder",
                "badge": "必考对比",
                "html": """
<div class="sgTableWrap"><table>
<thead><tr><th>特性</th><th><code>String</code></th><th><code>StringBuilder</code></th><th><code>StringBuffer</code></th></tr></thead>
<tbody>
<tr><td>可变性</td><td><strong>不可变</strong>（<code>final char[]/byte[]</code>）</td><td>可变字符序列</td><td>可变字符序列</td></tr>
<tr><td>线程安全</td><td>天然安全</td><td>非线程安全（<strong>单线程最快</strong>）</td><td>线程安全（方法带 <code>synchronized</code>）</td></tr>
</tbody></table></div>
<pre><code>String a = "abc";               // 放入字符串常量池
String b = "abc";               // 复用常量池同一引用 → a == b 为 true
String c = new String("abc");   // 堆上新建对象 → a == c 为 false，a.equals(c) 为 true</code></pre>
<div class="sgTip"><strong>考场口诀：</strong><code>==</code> 比基本类型值或<strong>对象引用地址</strong>；比较字符串内容一律用 <code>.equals()</code>！</div>"""
            }
        ],
        2: [
            {
                "id": "java-ch2-s1",
                "title": "3.1 流程控制：switch 穿透与带标签 break/continue",
                "badge": "阅读程序必考",
                "html": """
<ul>
<li><strong><code>switch</code> 允许的表达式类型</strong>：<code>byte</code>、<code>short</code>、<code>char</code>、<code>int</code>（及包装类）、<code>enum</code> 枚举、<strong><code>String</code></strong>（JDK 7+）。<strong>不支持 <code>long</code>、<code>float</code>、<code>double</code>、<code>boolean</code></strong>！</li>
<li><strong>case 穿透（Fall-through）</strong>：若某 <code>case</code> 分支未写 <code>break</code>，匹配成功后会<strong>无条件顺着往下执行后续 case 语句块</strong>，直到遇到 <code>break</code> 或 switch 结束。</li>
<li><strong>带标签跳转</strong>：在嵌套循环外标注 <code>outer: for (...)</code>，内层 <code>break outer;</code> 直接跳出外层循环，<code>continue outer;</code> 跳到外层下一次迭代。</li>
</ul>"""
            },
            {
                "id": "java-ch2-s2",
                "title": "3.2 一维/多维数组内存模型与 Arrays 工具类",
                "badge": "高频考点",
                "html": """
<ul>
<li>Java 中<strong>数组是引用类型对象</strong>，长度在创建时固定并通过只读属性 <code>arr.length</code> 获取（注意：字符串用 <code>s.length()</code> 带括号，数组用 <code>a.length</code> 不带括号，集合用 <code>list.size()</code>！）。</li>
<li><strong>动态初始化 vs 静态初始化</strong>：<code>int[] a = new int[5];</code>（默认全 0）；<code>int[] b = {1, 2, 3};</code>（不能写成 <code>new int[3]{1,2,3}</code>，指定初值时不可写长度！）。</li>
<li><strong>不规则二维数组</strong>：Java 二维数组本质是「数组的数组」，每行长度可以不同：<code>int[][] m = new int[3][]; m[0] = new int[2]; m[1] = new int[5];</code>。</li>
<li><strong>数组拷贝坑</strong>：直接 <code>b = a</code> 只是复制引用（指向同一堆数组）；真正复制内容需用 <code>Arrays.copyOf(a, a.length)</code> 或 <code>System.arraycopy(...)</code>。</li>
</ul>"""
            }
        ],
        3: [
            {
                "id": "java-ch3-s1",
                "title": "4.1 类与对象、构造方法与 this 关键字",
                "badge": "核心基础",
                "html": """
<ul>
<li><strong>构造方法特征</strong>：与类名完全相同、<strong>没有返回值类型（连 <code>void</code> 都不能写！）</strong>、不能被继承但可被子类 <code>super(...)</code> 调用。</li>
<li><strong>默认无参构造陷阱</strong>：若类中未写任何构造方法，编译器自动赠送无参构造；<strong>一旦手动写了任意带参构造，编译器不再自动生成无参构造</strong>！</li>
<li><strong><code>this</code> 的三大用法</strong>：① 区分成员变量与同名形参（<code>this.name = name</code>）；② 调用本类成员方法；③ 在构造方法<strong>第一行</strong>调用本类重载的其它构造方法 <code>this(...)</code>（不能与 <code>super(...)</code> 同时出现）。</li>
</ul>"""
            },
            {
                "id": "java-ch3-s2",
                "title": "4.2 参数传递机制（Java 只有值传递！）与方法重载",
                "badge": "必考易错",
                "html": """
<div class="sgCallout"><strong>铁律：Java 中所有方法参数都是「按值传递（Pass by Value）」！</strong><br>
- 传递<strong>基本类型</strong>：拷贝数值副本，方法内修改形参不影响实参。<br>
- 传递<strong>引用类型</strong>：拷贝的是<strong>对象引用的地址副本</strong>！因此在方法内通过引用修改对象的<strong>字段内容</strong>（如 <code>p.age = 20</code>、<code>arr[0] = 9</code>）会影响实参；但若让形参重新指向新对象（<code>p = new Person()</code>），实参引用<strong>不受影响</strong>！</div>
<ul>
<li><strong>方法重载（Overload）</strong>：同一类中，方法名相同、<strong>参数列表不同</strong>（个数/类型/顺序不同）。<strong>仅返回值类型不同不构成重载</strong>（直接编译报错）。</li>
</ul>"""
            },
            {
                "id": "java-ch3-s3",
                "title": "4.3 static 静态成员、初始化顺序与四大访问权限",
                "badge": "必考表格",
                "html": """
<div class="sgTableWrap"><table>
<thead><tr><th>修饰符</th><th>本类内</th><th>同包其他类</th><th>不同包子类</th><th>不同包非子类</th></tr></thead>
<tbody>
<tr><td><code>private</code></td><td>✓</td><td>✗</td><td>✗</td><td>✗</td></tr>
<tr><td>默认（package）</td><td>✓</td><td>✓</td><td>✗</td><td>✗</td></tr>
<tr><td><code>protected</code></td><td>✓</td><td>✓</td><td>✓</td><td>✗</td></tr>
<tr><td><code>public</code></td><td>✓</td><td>✓</td><td>✓</td><td>✓</td></tr>
</tbody></table></div>
<div class="sgTip"><strong>类实例化加载顺序口诀（阅读程序压轴高频）：</strong><br>
<code>父类静态代码块/静态变量</code> → <code>子类静态代码块/静态变量</code>（仅首次加载执行一次） → <code>父类实例初始化/代码块</code> → <code>父类构造方法</code> → <code>子类实例初始化/代码块</code> → <code>子类构造方法</code>。</div>
<p><strong>static 限制</strong>：静态方法属于类，内部<strong>不能使用 <code>this</code> 或 <code>super</code></strong>，也不能直接访问非静态成员变量/方法。</p>"""
            }
        ],
        4: [
            {
                "id": "java-ch4-s1",
                "title": "5.1 继承、super 与方法重写（Override）规则",
                "badge": "核心大题",
                "html": """
<ul>
<li>Java 类是<strong>单继承</strong>（一个类只能 <code>extends</code> 一个直接父类），所有类默认直接或间接继承 <code>java.lang.Object</code>。</li>
<li>子类构造方法第一行若未显式写 <code>super(...)</code> 或 <code>this(...)</code>，编译器默认插入 <code>super()</code>；若父类没有无参构造则<strong>子类编译报错</strong>！</li>
<li><strong>重写（Override）两同两小一大口诀</strong>：方法名相同、参数列表相同；子类返回类型 $\\le$ 父类（协变返回）、抛出检查异常 $\\le$ 父类；<strong>访问权限 $\\ge$ 父类</strong>。</li>
<li><strong>不能被重写的方法</strong>：<code>private</code> 方法、<code>final</code> 方法、<code>static</code> 方法（子类写同名 static 属于隐藏而非多态重写）。</li>
</ul>"""
            },
            {
                "id": "java-ch4-s2",
                "title": "5.2 多态动态绑定（编译看左边，运行看右边）",
                "badge": "阅读程序必考",
                "html": """
<pre><code>Animal a = new Dog();  // 向上转型（自动安全）
a.speak();             // 实例方法：动态绑定，执行 Dog.speak()！
System.out.println(a.name); // 成员变量：静态绑定，取 Animal.name！
if (a instanceof Dog) { Dog d = (Dog) a; } // 向下转型前先 instanceof 防 ClassCastException</code></pre>
<div class="sgWarn"><strong>极易失分对比：</strong><br>
- <strong>非静态成员方法</strong>：<strong>编译看左边（父类），运行看右边（实际子类对象）</strong>（动态绑定）。<br>
- <strong>成员变量 &amp; 静态方法</strong>：<strong>编译看左边，运行也看左边</strong>（静态绑定，不存在多态！）。</div>"""
            },
            {
                "id": "java-ch4-s3",
                "title": "5.3 final 关键字、抽象类与 Object 核心方法",
                "badge": "必考对比",
                "html": """
<ul>
<li><strong><code>final</code> 三大作用</strong>：修饰类 → 不能被继承（如 <code>String</code>）；修饰方法 → 不能被重写；修饰变量 → 成为常量，基本类型值不可变，引用类型<strong>指向地址不可变但对象内部属性可变</strong>。</li>
<li><strong>抽象类（<code>abstract class</code>）</strong>：可以有构造方法（供子类 <code>super()</code> 调用）、普通成员变量和具体方法；<strong>不能直接 <code>new</code> 实例化</strong>；含抽象方法的类必须声明为抽象类，但抽象类可以没有抽象方法。</li>
<li><strong>Object 必背方法</strong>：<code>equals(Object)</code> 与 <code>hashCode()</code> 必须满足契约——<strong>两个对象 <code>equals</code> 为 true，则 <code>hashCode</code> 必须相等</strong>（反之不一定）；<code>toString()</code> 默认输出 <code>类名@十六进制哈希</code>。</li>
</ul>"""
            }
        ],
        5: [
            {
                "id": "java-ch5-s1",
                "title": "6.1 抽象类 vs 接口（JDK 8+ 默认/静态方法）",
                "badge": "必考对比表",
                "html": """
<div class="sgTableWrap"><table>
<thead><tr><th>维度</th><th>抽象类（<code>abstract class</code>）</th><th>接口（<code>interface</code>）</th></tr></thead>
<tbody>
<tr><td>继承/实现</td><td>类只能单继承一个抽象类（<code>extends</code>）</td><td>类可<strong>多实现</strong>多个接口（<code>implements</code>），接口可多继承接口</td></tr>
<tr><td>成员变量</td><td>任意权限、可变实例/静态变量</td><td>默认且只能是 <strong><code>public static final</code></strong> 常量</td></tr>
<tr><td>方法</td><td>抽象方法 + 任意具体方法</td><td>默认 <code>public abstract</code>；JDK 8+ 允许 <strong><code>default</code> 默认方法</strong>与 <code>static</code> 静态方法</td></tr>
<tr><td>构造方法</td><td>有构造方法（供子类初始化）</td><td><strong>没有构造方法</strong></td></tr>
<tr><td>设计语义</td><td>is-a 关系（模板/共性抽取）</td><td>has-a / can-do 能力契约（如 <code>Comparable</code>、<code>Runnable</code>）</td></tr>
</tbody></table></div>
<div class="sgTip"><strong>接口冲突解决：</strong>类同时实现两个接口且均有同名 <code>default</code> 方法时，实现类必须显式重写该方法（可用 <code>InterfaceName.super.method()</code> 指定调用哪一个）。</div>"""
            },
            {
                "id": "java-ch5-s2",
                "title": "6.2 内部类、匿名内部类与 Lambda 表达式",
                "badge": "编程高频",
                "html": """
<ul>
<li><strong>成员内部类</strong>依赖外部类实例（<code>Outer.Inner in = new Outer().new Inner();</code>），<strong>静态内部类</strong>不依赖外部类实例（<code>new Outer.StaticInner()</code>），不能直接访问外部类非静态成员。</li>
<li><strong>局部/匿名内部类与 Lambda 捕获局部变量</strong>：所访问的外部局部变量必须是 <strong><code>final</code> 或事实最终变量（effectively final，即初始化后不再被修改）</strong>。</li>
<li><strong>函数式接口（<code>@FunctionalInterface</code>）</strong>：<strong>有且仅有一个抽象方法</strong>的接口（如 <code>Comparator</code>、<code>Runnable</code>、<code>Predicate</code>），可用 Lambda <code>(a, b) -&gt; a - b</code> 或方法引用 <code>System.out::println</code> 简洁实现。</li>
<li><strong><code>Comparable</code> vs <code>Comparator</code></strong>：<code>Comparable</code> 实现在类内部（重写 <code>compareTo(T o)</code>，自然排序）；<code>Comparator</code> 定义在类外部（重写 <code>compare(T o1, T o2)</code>，定制多策略排序）。</li>
</ul>"""
            }
        ],
        6: [
            {
                "id": "java-ch6-s1",
                "title": "7.1 Throwable 异常继承树与检查/非检查异常",
                "badge": "必考分类",
                "html": """
<div class="sgTableWrap"><table>
<thead><tr><th>分支</th><th>是否编译期强制处理</th><th>典型代表</th></tr></thead>
<tbody>
<tr><td><code>Error</code></td><td>否（严重系统错误，程序通常不捕获）</td><td><code>OutOfMemoryError</code>、<code>StackOverflowError</code></td></tr>
<tr><td><code>RuntimeException</code>（非检查异常）</td><td>否（逻辑编程错误）</td><td><code>NullPointerException</code>、<code>ArrayIndexOutOfBoundsException</code>、<code>ArithmeticException</code>、<code>ClassCastException</code></td></tr>
<tr><td>其他 <code>Exception</code>（检查异常 Checked）</td><td><strong>必须 <code>try-catch</code> 或 <code>throws</code> 声明</strong></td><td><code>IOException</code>、<code>FileNotFoundException</code>、<code>SQLException</code>、<code>ClassNotFoundException</code></td></tr>
</tbody></table></div>"""
            },
            {
                "id": "java-ch6-s2",
                "title": "7.2 try-catch-finally 执行顺序与 throw/throws 辨析",
                "badge": "阅读程序压轴",
                "html": """
<ul>
<li><strong>多 <code>catch</code> 顺序铁律</strong>：<strong>子类异常必须写在父类异常前面</strong>（如先 <code>FileNotFoundException</code> 再 <code>IOException</code>），否则编译报错（不可达代码）。</li>
<li><strong><code>finally</code> 与 <code>return</code> 的经典陷阱</strong>：
  <ol>
  <li>无论是否发生异常、无论 <code>try/catch</code> 中是否有 <code>return</code>，<code>finally</code> 都会执行（除非执行了 <code>System.exit(0)</code>）。</li>
  <li>若 <code>try</code> 返回基本类型 <code>x</code>，<code>finally</code> 中修改 <code>x++</code> 但无 <code>return</code>，<strong>返回值仍是修改前缓存的值</strong>；但若 <code>finally</code> 中直接写了 <code>return</code>，则会覆盖 <code>try/catch</code> 的返回值与异常！</li>
  </ol>
</li>
<li><strong><code>throw</code> vs <code>throws</code></strong>：<code>throw</code> 用在方法体内部，实际抛出一个异常对象；<code>throws</code> 用在方法签名后，声明该方法可能向上抛出的异常类型列表。</li>
<li><strong><code>try-with-resources</code></strong>：实现 <code>AutoCloseable</code> 的资源（如文件流）写在 <code>try (BufferedReader br = ...)</code> 括号内，退出时自动关闭，无需手写繁琐的 <code>finally { close(); }</code>。</li>
</ul>"""
            }
        ],
        7: [
            {
                "id": "java-ch7-s1",
                "title": "8.1 泛型类、泛型方法与类型擦除机制",
                "badge": "核心重难点",
                "html": """
<ul>
<li><strong>泛型核心价值</strong>：将类型检查提前到<strong>编译期</strong>，消除运行期 <code>ClassCastException</code> 和繁琐的强制类型转换。</li>
<li><strong>类型擦除（Type Erasure）</strong>：Java 泛型是<strong>伪泛型（仅存在于编译期）</strong>，编译后字节码中无界类型参数 <code>T</code> 擦除为 <code>Object</code>，有界 <code>&lt;T extends Comparable&gt;</code> 擦除为第一个限定类型 <code>Comparable</code>。</li>
<li><strong>类型擦除导致的五大编译禁止</strong>：
  <ol>
  <li>不能用基本类型实例化类型参数（必须用 <code>ArrayList&lt;Integer&gt;</code>，不能 <code>ArrayList&lt;int&gt;</code>）；</li>
  <li>不能 <code>new T()</code> 或 <code>new T[10]</code>（不能创建泛型数组）；</li>
  <li>不能 <code>instanceof Box&lt;String&gt;</code>（运行时都是原始类型 <code>Box</code>）；</li>
  <li>静态字段和静态方法不能引用类的类型参数 <code>T</code>（泛型静态方法必须自己声明 <code>public static &lt;E&gt; void f(E x)</code>）；</li>
  <li>不能抛出或捕获泛型类异常。</li>
  </ol>
</li>
</ul>"""
            },
            {
                "id": "java-ch7-s2",
                "title": "8.2 泛型通配符与 PECS 原则（extends vs super）",
                "badge": "必考区分",
                "html": """
<div class="sgTableWrap"><table>
<thead><tr><th>通配符</th><th>含义</th><th>读/写权限（PECS 原则）</th></tr></thead>
<tbody>
<tr><td><code>&lt;?&gt;</code></td><td>无界通配符</td><td>只能作为 <code>Object</code> 读；不能写入（<code>null</code> 除外）</td></tr>
<tr><td><code>&lt;? extends T&gt;</code></td><td>上界通配符（<code>T</code> 或其子类）</td><td><strong>Producer Extends</strong>：可安全读取为 <code>T</code>，<strong>不能写入</strong>（<code>null</code> 除外）</td></tr>
<tr><td><code>&lt;? super T&gt;</code></td><td>下界通配符（<code>T</code> 或其父类）</td><td><strong>Consumer Super</strong>：可安全写入 <code>T</code> 及其子类，读出只能当 <code>Object</code></td></tr>
</tbody></table></div>
<div class="sgWarn"><strong>泛型不变性：</strong>即使 <code>Dog</code> 是 <code>Animal</code> 的子类，<code>List&lt;Dog&gt;</code> <strong>也不是</strong> <code>List&lt;Animal&gt;</code> 的子类（但数组是协变的：<code>Dog[]</code> 是 <code>Animal[]</code> 的子类）。</div>"""
            }
        ],
        8: [
            {
                "id": "java-ch8-s1",
                "title": "10.1 Java I/O 流的四大抽象基类与装饰者模式",
                "badge": "必考体系",
                "html": """
<div class="sgTableWrap"><table>
<thead><tr><th>按数据单位 \\ 方向</th><th>输入流（读）</th><th>输出流（写）</th><th>适用场景</th></tr></thead>
<tbody>
<tr><td><strong>字节流（8 bit）</strong></td><td><code>InputStream</code></td><td><code>OutputStream</code></td><td>图片、音频、视频、任意二进制文件</td></tr>
<tr><td><strong>字符流（16 bit Unicode）</strong></td><td><code>Reader</code></td><td><code>Writer</code></td><td>纯文本文件（自动处理字符编码）</td></tr>
</tbody></table></div>
<ul>
<li><strong>节点流 vs 包装/处理流（装饰者模式）</strong>：<code>FileInputStream</code> / <code>FileReader</code> 直接连文件；<code>BufferedReader</code>（提供 <code>readLine()</code>）、<code>BufferedWriter</code>（提供 <code>newLine()</code>）提供缓冲区大幅提速；<code>InputStreamReader</code> / <code>OutputStreamWriter</code> 是字节流与字符流之间的<strong>转换桥</strong>（可指定 UTF-8 编码）。</li>
<li><strong>对象序列化</strong>：类实现标记接口 <code>Serializable</code>，用 <code>ObjectOutputStream</code> / <code>ObjectInputStream</code> 读写；不想被序列化的字段用 <strong><code>transient</code></strong> 修饰（<code>static</code> 字段也不会被序列化）。</li>
</ul>"""
            },
            {
                "id": "java-ch8-s2",
                "title": "10.2 集合框架总览（List / Set / Map 核心对比）",
                "badge": "必考表格",
                "html": """
<div class="sgTableWrap"><table>
<thead><tr><th>接口</th><th>核心实现类</th><th>底层结构</th><th>有序 / 去重 / 特点</th></tr></thead>
<tbody>
<tr><td rowspan="2"><code>List</code><br>（有序可重复）</td><td><code>ArrayList</code></td><td>动态数组</td><td>随机访问 $O(1)$，中间增删 $O(n)$；默认容量 10，扩容 1.5 倍</td></tr>
<tr><td><code>LinkedList</code></td><td>双向链表</td><td>头尾增删 $O(1)$，随机访问 $O(n)$，兼实现 <code>Deque</code> 队列/栈</td></tr>
<tr><td rowspan="2"><code>Set</code><br>（不可重复）</td><td><code>HashSet</code></td><td>基于 <code>HashMap</code></td><td>无序，$O(1)$ 去重（依赖 <code>hashCode</code> + <code>equals</code>）</td></tr>
<tr><td><code>TreeSet</code></td><td>红黑树</td><td>自动排序（依赖 <code>Comparable</code> 或 <code>Comparator</code>），$O(\\log n)$</td></tr>
<tr><td rowspan="2"><code>Map</code><br>（键值对，键唯一）</td><td><code>HashMap</code></td><td>数组+链表+红黑树</td><td>允许 <code>null</code> 键和 <code>null</code> 值，非线程安全，$O(1)$ 查找</td></tr>
<tr><td><code>TreeMap</code></td><td>红黑树</td><td>按键自然顺序或比较器排序，不允许 <code>null</code> 键</td></tr>
</tbody></table></div>
<div class="sgWarn"><strong>迭代器避坑：</strong>使用增强 for 循环或 <code>Iterator</code> 遍历集合时，直接调用 <code>list.remove(x)</code> 会触发 <strong><code>ConcurrentModificationException</code></strong>，安全删除必须调用 <strong><code>iterator.remove()</code></strong>！</div>"""
            }
        ]
    }


def build_csapp_guides():
    """Rich, granular chapter-by-chapter study guides for CSAPP (7 chapters)."""
    return {
        0: [
            {
                "id": "csapp-ch0-s1",
                "title": "2.1 字节序（大小端）与补码表示、位运算",
                "badge": "必考计算",
                "html": """
<ul>
<li><strong>大端法（Big Endian）</strong>：最高有效字节（MSB）存在<strong>低地址</strong>（符合人类阅读顺序，网络字节序采用大端）。</li>
<li><strong>小端法（Little Endian）</strong>：最低有效字节（LSB）存在<strong>低地址</strong>（x86-64 采用小端，如 <code>0x12345678</code> 从低地址到高地址依次存放 <code>78 56 34 12</code>）。</li>
<li><strong>$w$ 位补码核心公式</strong>：范围 $[-2^{w-1},\\;2^{w-1}-1]$（不对称！$|T_{\\min}| = T_{\\max} + 1$，因此 <code>-TMin == TMin</code>！）。</li>
<li><strong>补码转无符号（T2U）与逆转换</strong>：当 $x < 0$ 时，$T2U_w(x) = x + 2^w$（位模式不变，只是重新解释最高位权重从 $-2^{w-1}$ 变为 $+2^{w-1}$）。</li>
<li><strong>C 语言混合运算陷阱</strong>：当有符号数与无符号数一起比较或运算时（如 <code>-1 &lt; 0U</code>），C 语言<strong>隐式将有符号数转换为无符号数</strong>（<code>-1</code> 变为 $2^{32}-1$），结果竟为 <strong>false</strong>！</li>
</ul>"""
            },
            {
                "id": "csapp-ch0-s2",
                "title": "2.2 IEEE 754 浮点数编码（单精度 32 位 / 双精度 64 位）",
                "badge": "必考大题",
                "html": """
<div class="sgTableWrap"><table>
<thead><tr><th>类型</th><th>符号位 $s$</th><th>阶码 $exp$（$k$ 位）</th><th>尾数 $frac$（$n$ 位）</th><th>偏置值 $Bias=2^{k-1}-1$</th></tr></thead>
<tbody>
<tr><td>单精度 <code>float</code>（32 位）</td><td>1 位</td><td>8 位</td><td>23 位</td><td><strong>127</strong></td></tr>
<tr><td>双精度 <code>double</code>（64 位）</td><td>1 位</td><td>11 位</td><td>52 位</td><td><strong>1023</strong></td></tr>
</tbody></table></div>
<div class="sgCallout"><strong>三类编码值分类（必须背熟）：</strong><br>
1. <strong>规格化数</strong>（$exp$ 非全 0 且非全 1）：$E = e - Bias$，$M = 1 + f$（隐含前导 1），值 $V = (-1)^s \\times M \\times 2^E$。<br>
2. <strong>非规格化数</strong>（$exp$ 全 0）：$E = 1 - Bias$（注意是 $1-Bias$ 而非 $-Bias$，保证平滑过渡！），$M = f$（无前导 1），用于表示 $\\pm 0$ 和极小下溢数。<br>
3. <strong>特殊值</strong>（$exp$ 全 1）：$frac$ 全 0 表示 $\\pm\\infty$；$frac$ 非 0 表示 <code>NaN</code>。</div>
<p><strong>默认舍入规则</strong>：向偶数舍入（Round-to-Even）——恰好一半（<code>...1000...</code>）时向最低有效位为偶数（0）的方向舍入，消除统计偏差。</p>"""
            }
        ],
        1: [
            {
                "id": "csapp-ch1-s1",
                "title": "3.1 x86-64 寄存器约定、寻址模式与 leaq 陷阱",
                "badge": "必考汇编",
                "html": """
<div class="sgTableWrap"><table>
<thead><tr><th>寄存器</th><th>核心用途</th><th>保存者约定</th></tr></thead>
<tbody>
<tr><td><code>%rax</code></td><td><strong>函数返回值</strong></td><td>调用者保存</td></tr>
<tr><td><code>%rdi, %rsi, %rdx, %rcx, %r8, %r9</code></td><td><strong>第 1 ~ 6 个整型/指针参数</strong>（口诀：Di Si D C 8 9）</td><td>调用者保存</td></tr>
<tr><td><code>%rsp</code></td><td><strong>栈指针</strong>（始终指向栈顶，栈向低地址增长）</td><td>被调用者保存</td></tr>
<tr><td><code>%rbx, %rbp, %r12–%r15</code></td><td>跨函数调用持久变量</td><td><strong>被调用者保存</strong></td></tr>
</tbody></table></div>
<div class="sgWarn"><strong><code>leaq S, D</code> vs <code>movq S, D</code>（年年必考）：</strong><br>
<code>movq (%rdi,%rsi,4), %rax</code> 会<strong>访问内存</strong>读取地址 <code>%rdi + 4*%rsi</code> 处的值；<br>
<code>leaq (%rdi,%rsi,4), %rax</code> <strong>绝不访问内存</strong>，仅做有效地址计算 <code>%rax = %rdi + 4*%rsi</code>，编译器常拿它做快速乘法和加法（如 <code>leaq (%rdi,%rdi,2), %rax</code> 计算 <code>3*x</code>），且<strong>不改变任何条件码</strong>！</div>"""
            },
            {
                "id": "csapp-ch1-s2",
                "title": "3.2 条件码、栈帧结构与结构体内存对齐",
                "badge": "必考计算",
                "html": """
<ul>
<li><strong>四大条件码</strong>：<code>CF</code>（无符号进/借位）、<code>ZF</code>（结果为零）、<code>SF</code>（结果为负）、<code>OF</code>（有符号补码溢出）。<code>cmpq S1, S2</code> 计算 <strong><code>S2 - S1</code></strong>（AT&amp;T 语法<strong>第二减第一</strong>！），<code>testq S1, S2</code> 计算 <code>S1 &amp; S2</code>。</li>
<li><strong><code>call</code> 与 <code>ret</code></strong>：<code>call</code> 将下一条指令地址（返回地址）压栈（<code>%rsp -= 8</code>）并跳转；<code>ret</code> 从栈顶弹出返回地址写入 <code>%rip</code>（<code>%rsp += 8</code>）。</li>
<li><strong>结构体对齐双原则（必考 sizeof）</strong>：
  <ol>
  <li>每个成员的起始偏移量必须是<strong>其自身大小（对齐要求）的整数倍</strong>；</li>
  <li>结构体总大小必须是<strong>其内部最大成员对齐要求的整数倍</strong>（尾部补齐 padding）。</li>
  </ol>
</li>
</ul>"""
            }
        ],
        2: [
            {
                "id": "csapp-ch2-s1",
                "title": "5.1 妨碍编译器优化的障碍与 CPE 性能指标",
                "badge": "高频考点",
                "html": """
<ul>
<li><strong>CPE（Cycles Per Element，每元素周期数）</strong>：衡量循环处理数组每个元素的平均时钟周期数，由数据依赖图的<strong>关键路径（Critical Path）</strong>下界和处理器功能单元<strong>吞吐量界限（Throughput Bound）</strong>共同决定。</li>
<li><strong>两大优化妨碍因素</strong>：
  <ol>
  <li><strong>内存别名使用（Memory Aliasing）</strong>：编译器无法确定两个指针是否指向同一内存地址，因而不能随意消除重复内存读写（例：<code>twiddle1</code> 与 <code>twiddle2</code> 当 <code>xp == yp</code> 时结果不同！）；</li>
  <li><strong>函数副作用（Side Effects）</strong>：循环条件反复调用 <code>strlen(s)</code>，编译器不敢外提，导致 $O(n)$ 退化为 $O(n^2)$！</li>
  </ol>
</li>
<li><strong>五大经典优化手段</strong>：代码移动（外提循环不变量）、减少过程调用、消除不必要内存引用（引入临时局部变量累积）、<strong>循环展开（$k\\times 1$）与多路累积变量（$k\\times k$ 打破关键路径数据相关）</strong>、条件传送 <code>cmov</code> 消除分支预测惩罚。</li>
</ul>"""
            }
        ],
        3: [
            {
                "id": "csapp-ch3-s1",
                "title": "6.1 局部性原理与高速缓存地址划分（t + s + b）",
                "badge": "必考大题",
                "html": """
<div class="sgCallout"><strong>Cache 核心三元组 $(S, E, B)$ 与 $m$ 位物理地址拆分：</strong><br>
- <strong>总容量</strong> $C = S \\times E \\times B$（不含标记位和有效位！）<br>
- <strong>块偏移位数</strong> $b = \\log_2 B$（决定块内字节位置）<br>
- <strong>组索引位数</strong> $s = \\log_2 S$（直接映射 $E=1$；$E$ 路组相联 $S = C/(E\\cdot B)$；全相联 $S=1, s=0$）<br>
- <strong>标记位数</strong> $t = m - s - b$（位于地址最高位！绝不能把组索引放高位，否则相邻数据会全映射到同一组导致疯狂冲突不命中！）</div>
<div class="sgTip"><strong>考场四步查 Cache 法：</strong>① 写出二进制地址；② 从低位切出 $b$ 位块偏移、中间 $s$ 位组索引、高位 $t$ 位标记；③ 去第 $s$ 组找 <code>valid == 1</code> 且 <code>tag == t</code> 的行；④ 命中读第 $b$ 字节，不命中则按 LRU 替换。</div>"""
            },
            {
                "id": "csapp-ch3-s2",
                "title": "6.2 写策略、三类不命中与矩阵遍历局部性",
                "badge": "必考对比",
                "html": """
<ul>
<li><strong>写命中策略</strong>：<strong>直写（Write-through）</strong>立即写回下层（总线流量大）；<strong>写回（Write-back）</strong>推迟到块被替换时才写回，需额外维护 1 位<strong>脏位（Dirty bit）</strong>。</li>
<li><strong>写不命中策略</strong>：<strong>写分配（Write-allocate）</strong>加载块进 Cache 再写（常配写回）；<strong>非写分配（Not-write-allocate）</strong>直接写低层内存（常配直写）。</li>
<li><strong>三类不命中（3C）</strong>：冷不命中（强制性，空 Cache 首次访问）、冲突不命中（多块映射到同一组，如数组步长为 2 的幂引发抖动）、容量不命中（工作集超过总容量 $C$）。</li>
<li><strong>局部性判断</strong>：C 语言二维数组按<strong>行优先（Row-major）</strong>存储，内层循环沿行（步长 1）空间局部性最佳；分块矩阵乘法（Blocking）同时优化时间与空间局部性。</li>
</ul>"""
            }
        ],
        4: [
            {
                "id": "csapp-ch4-s1",
                "title": "7.1 强弱符号解析三大规则与 ELF 节区",
                "badge": "必考简答",
                "html": """
<div class="sgCallout"><strong>强符号 vs 弱符号：</strong><br>
- <strong>强符号</strong>：函数、<strong>已初始化的全局变量</strong>（包括初始化为 0 的全局变量 <code>int x = 0;</code>！）。<br>
- <strong>弱符号</strong>：<strong>未初始化的全局变量</strong>（如 <code>int x;</code>）。</div>
<p><strong>链接器多重定义符号解析三大铁律（必背）：</strong></p>
<ol>
<li><strong>不允许有多个同名的强符号</strong>（直接链接报错 Multiple definition）；</li>
<li>如果有一个强符号和多个弱符号同名，<strong>选择强符号</strong>；</li>
<li>如果有多个弱符号同名，<strong>任意选择其中一个</strong>（极易引发跨文件类型不一致覆盖相邻变量的隐蔽 Bug！）。</li>
</ol>
<ul>
<li><strong>ELF 关键节区</strong>：<code>.text</code>（机器代码）、<code>.rodata</code>（只读数据/跳转表）、<code>.data</code>（已初始化全局/静态变量）、<code>.bss</code>（未初始化或初值为 0 的全局/静态变量，<strong>目标文件中不占磁盘空间</strong>）。</li>
<li><strong>静态库链接顺序坑</strong>：命令行中<strong>把库放在目标文件后面</strong>（<code>gcc main.o libfoo.a</code>），若 <code>liba.a</code> 依赖 <code>libb.a</code> 则 <code>liba.a</code> 放前面！</li>
</ul>"""
            }
        ],
        5: [
            {
                "id": "csapp-ch5-s1",
                "title": "8.1 四类异常分类对比与进程状态",
                "badge": "必考表格",
                "html": """
<div class="sgTableWrap"><table>
<thead><tr><th>类别</th><th>触发原因</th><th>同步/异步</th><th>返回行为</th></tr></thead>
<tbody>
<tr><td><strong>中断（Interrupt）</strong></td><td>来自外部 I/O 设备的硬件信号</td><td><strong>异步</strong></td><td>总是返回到<strong>下一条指令</strong></td></tr>
<tr><td><strong>陷阱（Trap）</strong></td><td>有意的异常（系统调用 <code>syscall</code>、断点）</td><td>同步</td><td>总是返回到<strong>下一条指令</strong></td></tr>
<tr><td><strong>故障（Fault）</strong></td><td>潜在可恢复的错误（<strong>缺页异常 Page Fault</strong>）</td><td>同步</td><td>修复后<strong>重新执行当前指令</strong>，否则终止</td></tr>
<tr><td><strong>终止（Abort）</strong></td><td>不可恢复的致命硬件错误</td><td>同步</td><td>不会返回，直接终止程序</td></tr>
</tbody></table></div>"""
            },
            {
                "id": "csapp-ch5-s2",
                "title": "8.2 fork()、execve()、waitpid() 与信号处理",
                "badge": "阅读程序必考",
                "html": """
<ul>
<li><strong><code>fork()</code> 核心特征「调用一次，返回两次」</strong>：在父进程中返回<strong>子进程 PID（&gt;0）</strong>，在子进程中返回 <strong><code>0</code></strong>；父子进程拥有<strong>相同但独立的私有虚拟地址空间</strong>（写时拷贝 Copy-on-Write）并共享打开文件表。</li>
<li><strong><code>execve()</code> 核心特征「调用一次，从不返回」</strong>（除非出错返回 -1）：在当前进程上下文中加载并运行新程序，覆盖代码/数据/栈，<strong>PID 保持不变</strong>。</li>
<li><strong>僵尸进程（Zombie）与回收</strong>：子进程终止但父进程尚未调用 <code>wait/waitpid</code> 回收时成为僵尸进程；若父进程先终止，孤儿进程由 <code>init/systemd</code>（PID 1）领养回收。</li>
<li><strong>待处理信号不排队！</strong>：同种类型的信号最多只记录 1 个 pending 位，因此信号处理程序中必须用 <strong><code>while ((pid = waitpid(-1, ...)) &gt; 0)</code> 循环回收</strong>所有已终止子进程，切忌只 <code>waitpid</code> 一次！</li>
</ul>"""
            }
        ],
        6: [
            {
                "id": "csapp-ch6-s1",
                "title": "9.1 虚拟内存地址翻译全流程（TLB + 页表 + Cache）",
                "badge": "压轴必考",
                "html": """
<div class="sgCallout"><strong>地址位拆分公式（考场第一步必写）：</strong><br>
设页大小 $P = 2^p$，虚拟地址 $n$ 位，物理地址 $m$ 位：<br>
- <strong>页偏移</strong> $VPO = PPO = p = \\log_2 P$（低 $p$ 位在翻译中<strong>原封不动照抄</strong>！）<br>
- <strong>虚拟页号</strong> $VPN$ 占高 $n - p$ 位；再拆分为 <strong>TLB 标记（TLBT）</strong> + <strong>TLB 组索引（TLBI）</strong>（低 $\\log_2 S_{\\text{TLB}}$ 位）<br>
- <strong>物理页号</strong> $PPN$ 占高 $m - p$ 位，查 TLB 或页表得 $PPN$ 后与 $PPO$ 拼接得物理地址 $PA$，再按 $(CT, CI, CO)$ 去查物理高速缓存！</div>
<div class="sgTip"><strong>翻译三问速检：</strong>① 查 TLB（用 TLBI 和 TLBT）→ 命中直接拿 PPN；② TLB 不命中则用 VPN 查页表（PTE 有效位=1 则拿 PPN，有效位=0 则触发<strong>缺页故障 Page Fault</strong>）；③ 拼出物理地址 $PA = PPN \\Vert PPO$，拆出 $(CT, CI, CO)$ 查 Cache 取字节！</div>"""
            },
            {
                "id": "csapp-ch6-s2",
                "title": "9.2 多级页表、缺页处理与动态内存分配（malloc）",
                "badge": "高频考点",
                "html": """
<ul>
<li><strong>多级页表（如 x86-64 四级页表）的核心作用</strong>：<strong>压缩页表占用的主存空间</strong>——未分配的虚拟地址区域对应的一级页表项为空，根本不必为其创建二级/下级页表！</li>
<li><strong>动态内存分配器碎片</strong>：<strong>内部碎片</strong>（已分配块大于有效载荷，由对齐与头部开销导致）；<strong>外部碎片</strong>（空闲内存总量够，但没有单个足够大的连续空闲块）。</li>
<li><strong>空闲块合并与边界标记（Boundary Tag）</strong>：在每个块的尾部加上与头部相同的脚部（Footer），使 <code>free()</code> 能在 <strong>$O(1)$ 常数时间</strong>内检查并合并前一个物理相邻的空闲块（优化：已分配块其实不需要脚部，只需在下一块头部借 1 bit 记录前块是否已分配）。</li>
</ul>"""
            }
        ]
    }


def apply_guides(subject_id, guides_map):
    path = os.path.join(SUBJECTS_DIR, f"{subject_id}.json")
    data = json.load(open(path, "r", encoding="utf-8"))

    # Remove external handbook links from metadata
    meta = data.get("meta", {})
    meta.pop("handbookUrl", None)
    meta.pop("handbookLabel", None)

    total_sections = 0
    total_chars = 0
    for ch in data.get("chapters", []):
        idx = ch["ch"]
        if idx in guides_map and guides_map[idx]:
            ch["studySections"] = guides_map[idx]
            total_sections += len(guides_map[idx])
            total_chars += sum(len(s["html"]) for s in guides_map[idx])

    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

    print(f"[OK] {subject_id:22} -> {total_sections:2} studySections ({total_chars:6} HTML chars)")


def main():
    apply_guides("computer-networks", extract_computer_networks())
    apply_guides("linux-os", extract_linux_os())
    apply_guides("database-principles", extract_database_principles())
    apply_guides("oop-java", build_oop_java_guides())
    apply_guides("csapp", build_csapp_guides())


if __name__ == "__main__":
    main()
