#!/usr/bin/env python3
"""
Build structured subject JSON banks and cleaned standalone HTML handbooks for
three Mathematics & Informatics (数学与信息学院) sophomore courses:
  1. computer-networks (计算机网络)
  2. linux-os (Linux 操作系统)
  3. database-principles (数据库原理)

Strictly strips all personal sprint/study-plan sections per original author's request.
"""
import json
import pathlib
import re
import sys
from bs4 import BeautifulSoup, NavigableString

ROOT = pathlib.Path(__file__).resolve().parent.parent
PUBLIC_DIR = ROOT / 'public'
SUBJECTS_DIR = PUBLIC_DIR / 'data' / 'subjects'
HANDBOOKS_DIR = PUBLIC_DIR / 'handbooks'

DEFAULT_INPUT_DIR = pathlib.Path(
    r'C:\Users\翁志豪\.gemini\antigravity\brain\3408b53c-4bb1-42bc-943d-b31ec1dd9c86\scratch\inputs'
)


def escape_literal_dollars(text: str) -> str:
    """Escape literal '$' signs as '\\$' so KaTeX parser & validator never misparse shell/code '$'."""
    if not text:
        return ''
    return re.sub(r'(?<!\\)\$', r'\\$', text)


def html_fragment_to_text(html_str: str) -> str:
    """Convert an HTML answer/question fragment to clean readable plain text with code blocks preserved."""
    if not html_str:
        return ''
    soup = BeautifulSoup(html_str, 'lxml')
    body = soup.body or soup
    return node_to_text(body)


def node_to_text(node) -> str:
    """Recursively convert BeautifulSoup node into clean formatted text."""
    lines = []

    def walk(el):
        if isinstance(el, NavigableString):
            s = str(el)
            # Collapse internal newlines/spaces in inline text
            s = re.sub(r'[ \t\r\n]+', ' ', s)
            return s

        name = (el.name or '').lower()
        if name in ('script', 'style', 'svg'):
            return ''
        if name == 'br':
            return '\n'
        if name == 'pre':
            code_txt = el.get_text()
            code_txt = code_txt.strip('\r\n')
            return f'\n```\n{code_txt}\n```\n'
        if name == 'code':
            txt = el.get_text()
            if '\n' in txt:
                return f'\n```\n{txt.strip()}\n```\n'
            return f'`{txt.strip()}`'
        if name == 'sup':
            return f'^{el.get_text(strip=True)}'
        if name == 'sub':
            return f'_{el.get_text(strip=True)}'
        if name == 'table':
            rows = []
            for tr in el.find_all('tr'):
                cells = [re.sub(r'\s+', ' ', td.get_text(' ', strip=True)) for td in tr.find_all(['th', 'td'])]
                if any(cells):
                    rows.append(' | '.join(cells))
            return '\n' + '\n'.join(rows) + '\n'
        if name in ('ol', 'ul'):
            items = []
            for idx, li in enumerate(el.find_all('li', recursive=False), 1):
                content = ''.join(walk(c) for c in li.children).strip()
                prefix = f'{idx}. ' if name == 'ol' else '• '
                items.append(prefix + content)
            return '\n' + '\n'.join(items) + '\n'
        if name in ('p', 'div', 'h1', 'h2', 'h3', 'h4', 'h5', 'blockquote', 'section', 'article'):
            cls = el.get('class') or []
            if 'sql-block' in cls or 'code-block' in cls or 'ex-code' in cls:
                raw = el.get_text('\n').strip()
                return f'\n```\n{raw}\n```\n'
            content = ''.join(walk(c) for c in el.children).strip()
            return f'\n{content}\n' if content else ''

        return ''.join(walk(c) for c in el.children)

    out = walk(node)
    # Clean excessive blank lines and spaces around newlines
    out = re.sub(r'[ \t]+\n', '\n', out)
    out = re.sub(r'\n[ \t]+', '\n', out)
    out = re.sub(r'\n{3,}', '\n\n', out)
    return out.strip()


def clean_text_safe(text: str) -> str:
    """Normalize whitespace and escape literal '$' outside math."""
    text = text.replace('\u00a0', ' ').strip()
    text = re.sub(r'\n{3,}', '\n\n', text)
    return escape_literal_dollars(text)


# ============================================================================
# 1. COMPUTER NETWORKS (计算机网络)
# ============================================================================
def build_computer_networks(input_dir: pathlib.Path):
    raw_html = (input_dir / 'net.html').read_text(encoding='utf-8')
    soup = BeautifulSoup(raw_html, 'lxml')

    # --- A. Clean standalone HTML handbook (strip personal 44h sprint plan) ---
    clean_soup = BeautifulSoup(raw_html, 'lxml')
    # Remove plan tab button & activate study tab
    plan_tab = clean_soup.select_one('button.tab-btn[data-tab="plan"]')
    if plan_tab:
        plan_tab.decompose()
    study_tab = clean_soup.select_one('button.tab-btn[data-tab="study"]')
    if study_tab:
        cls = study_tab.get('class', [])
        if 'active' not in cls:
            study_tab['class'] = cls + ['active']
    # Remove #page-plan panel & activate #page-study
    plan_panel = clean_soup.find(id='page-plan')
    if plan_panel:
        plan_panel.decompose()
    study_panel = clean_soup.find(id='page-study')
    if study_panel:
        cls = study_panel.get('class', [])
        if 'active' not in cls:
            study_panel['class'] = cls + ['active']
    # Remove jump-to-plan button if any inside study page
    for el in clean_soup.select('[onclick*="switchTab(\'plan\')"]'):
        el.decompose()
    # Safely guard JS references to page-plan so zero console errors occur
    for sc in clean_soup.find_all('script'):
        if sc.string and 'page-plan' in sc.string:
            js = sc.string
            js = js.replace(
                "document.getElementById('page-plan').classList.toggle('active', tab === 'plan');",
                "document.getElementById('page-plan')?.classList.toggle('active', tab === 'plan');"
            )
            js = js.replace("switchTab('plan')", "switchTab('study')")
            js = js.replace(
                "const p = document.getElementById('planProgress');",
                "const p = document.getElementById('planProgress'); if (!p) return;"
            )
            sc.string = js

    HANDBOOKS_DIR.mkdir(parents=True, exist_ok=True)
    (HANDBOOKS_DIR / 'computer-networks.html').write_text(str(clean_soup), encoding='utf-8')

    # --- B. Extract Chapters from #ch1..#ch7 ---
    ch_names = [
        (0, '第1章', '概述'),
        (1, '第2章', '物理层'),
        (2, '第3章', '数据链路层'),
        (3, '第4章', '网络层'),
        (4, '第5章', '运输层'),
        (5, '第6章', '应用层'),
        (6, '第7章', '网络安全'),
    ]
    chapters = []
    for ch_idx, code, title in ch_names:
        sec = soup.find(id=f'ch{ch_idx + 1}')
        kps = []
        if sec:
            for h3 in sec.select('.kp-section h3'):
                t = re.sub(r'\s+', ' ', h3.get_text(' ', strip=True))
                t = re.sub(r'★.*$', '', t).strip()
                if t:
                    kps.append(escape_literal_dollars(t))
        warns = []
        if sec:
            for wb in sec.select('.warn-box, .pitfall-box, .trap-box'):
                wt = re.sub(r'\s+', ' ', wb.get_text(' ', strip=True))
                if wt:
                    warns.append(escape_literal_dollars(wt[:140]))
        summary_map = {
            0: '互联网组成、电路/报文/分组交换、性能指标（带宽、吞吐量、发送/传播/处理/排队时延、时延带宽积、利用率）与五层体系结构。',
            1: '物理层四大特性、奈氏准则与香农公式极限传输速率、曼彻斯特/差分曼彻斯特编码、双绞线/光纤与 FDM/TDM/WDM/CDM（CDMA 正交码片计算）。',
            2: '封装成帧、透明传输（零比特填充/字节填充）、CRC 循环冗余检验、CSMA/CD 与最短帧长计算、以太网 MAC 帧、VLAN 与交换机自学习表。',
            3: '虚电路 vs 数据报、分类 IP 地址、ARP 协议、IP 数据报首部与分片计算、子网划分与 CIDR 路由聚合、最长前缀匹配、ICMP、RIP 距离向量更新、NAT 与 IPv6。',
            4: '熟知端口号、UDP 首部十六进制解析、停止等待/GBN/SR 可靠传输、TCP 首部与滑动窗口流量控制、慢开始/拥塞避免/快重传/快恢复拥塞控制、三次握手与四次挥手。',
            5: 'DNS 层次域名与递归/迭代解析过程、FTP 控制连接(21)与数据连接(20)、TFTP/TELNET、HTTP 持续/非持续连接、Cookie/Session、SMTP/POP3/IMAP 与 DHCP。',
            6: '主动/被动攻击与四大安全威胁、对称密钥（DES/AES）vs 公钥密码（RSA）、数字签名与报文鉴别、KDC/CA 证书、防火墙（分组过滤/应用网关）与 SSL/TLS/IPsec。'
        }
        difficult_map = {
            0: ['区分发送时延 $L/B$ 与传播时延 $d/v$，注意单位换算（$1\\text{kbit}=10^3\\text{bit}$ vs $1\\text{KB}=2^{10}\\text{B}$）', '协议是水平的（对等实体之间），服务是垂直的（下层通过 SAP 向上层提供）'],
            1: ['奈氏准则（理想无噪声，只看带宽 $W$ 与离散电平数）与香农公式（有噪声，注意 $\\text{dB}$ 与比值 $S/N$ 换算：$10\\lg(S/N)$）', 'CDMA 规格化内积：值为 $+1$ 发比特 1，$-1$ 发比特 0，$0$ 未发送'],
            2: ['CSMA/CD 争用期 $2\\tau$ 与最小帧长 $L_{\\min}=2\\tau \\times R$（10M 以太网 64B，100M 缩短缆长保持 64B）', '交换机自学习“记源查目的”：收到帧登记（源 MAC, 入口），查目的 MAC 决定转发/丢弃/广播'],
            3: ['IP 分片片偏移以 8 字节为单位，数据部分长度必须为 8 的整数倍，仅最后一片 $MF=0$', 'RIP 路由表更新三规则：原下一跳相同直接更新、新目的直接加入、不同下一跳仅距离更短才更新（跳数均先 $+1$，16 不可达）'],
            4: ['TCP 拥塞窗口：超时重置 $cwnd=1$ 且 $ssthresh=cwnd/2$；收到 3 个重复 ACK（快重传/快恢复）$ssthresh=cwnd/2$ 且 $cwnd=ssthresh$', '三次握手消耗 1 个序号（SYN），四次挥手 FIN 消耗 1 个序号，TIME-WAIT 等待 $2MSL$'],
            5: ['DNS 权威/顶级/根域名服务器查询次序：主机→本地域名服务器一般用递归，本地域名服务器→根/顶级/权限一般用迭代', 'FTP 使用两条 TCP 连接：控制连接 21 端口全程保持，数据连接 20 端口传完即关'],
            6: ['公钥加密用“接收方公钥加密、接收方私钥解密”（保密性）；数字签名用“发送方私钥签名、发送方公钥核验”（鉴别+不可否认）', '防火墙主要防外部入侵，无法防范内部攻击及绕过防火墙的病毒携带']
        }
        chapters.append({
            'ch': ch_idx,
            'code': code,
            'title': title,
            'summary': summary_map[ch_idx],
            'focus': kps[:8] if kps else [summary_map[ch_idx]],
            'difficult': difficult_map[ch_idx]
        })

    # --- C. Extract QUIZ_DATA (245 questions) ---
    m = re.search(r'const QUIZ_DATA\s*=\s*(\{.*?\});', raw_html, re.S)
    if not m:
        raise RuntimeError('QUIZ_DATA not found in net.html')
    qd = json.loads(m.group(1))

    questions = []
    # 1. MCQ (109)
    for idx, item in enumerate(qd.get('mcq', []), 1):
        ch_idx = max(0, min(6, int(item.get('ch', 1)) - 1))
        opts_dict = item.get('options') or {}
        opts = [clean_text_safe(str(opts_dict[k])) for k in ('A', 'B', 'C', 'D') if k in opts_dict]
        ans_letter = str(item.get('answer', 'A')).strip().upper()
        explain = clean_text_safe(item.get('explain', '') or item.get('hint', '') or f'正确答案为 {ans_letter}。')
        hint = clean_text_safe(item.get('hint', '') or item.get('kp', ''))
        questions.append({
            'id': f'cn-mcq-{idx}',
            'ch': ch_idx,
            'chCode': f'第{ch_idx + 1}章',
            'paper': 'CN-2026-BANK',
            'paperLabel': '2026秋考点题库',
            'origType': '单项选择题',
            't': '单选题',
            'n': idx,
            'w': 2,
            'q': clean_text_safe(item.get('q', '')),
            'o': opts,
            'a': [ans_letter],
            'ans': explain,
            'key': hint or f'第{ch_idx + 1}章核心客观考点'
        })

    # 2. TF (102)
    for idx, item in enumerate(qd.get('tf', []), 1):
        ch_idx = max(0, min(6, int(item.get('ch', 1)) - 1))
        raw_ans = str(item.get('answer', 'T')).strip().upper()
        judge_val = '对' if raw_ans in ('T', 'TRUE', '对', '正确', 'Y') else '错'
        explain = clean_text_safe(item.get('explain', '') or item.get('hint', '') or f'判断结果：{judge_val}。')
        hint = clean_text_safe(item.get('hint', '') or item.get('kp', ''))
        questions.append({
            'id': f'cn-tf-{idx}',
            'ch': ch_idx,
            'chCode': f'第{ch_idx + 1}章',
            'paper': 'CN-2026-BANK',
            'paperLabel': '2026秋考点题库',
            'origType': '判断题',
            't': '判断题',
            'n': idx,
            'w': 1,
            'q': clean_text_safe(item.get('q', '')),
            'o': [],
            'a': [judge_val],
            'ans': explain,
            'key': hint or f'第{ch_idx + 1}章概念排雷'
        })

    # 3. SA (12)
    for idx, item in enumerate(qd.get('sa', []), 1):
        ch_idx = max(0, min(6, int(item.get('ch', 1)) - 1))
        ans_txt = clean_text_safe(html_fragment_to_text(item.get('answerHtml', '')))
        hint = clean_text_safe(item.get('hint', '') or item.get('kp', ''))
        questions.append({
            'id': f'cn-sa-{idx}',
            'ch': ch_idx,
            'chCode': f'第{ch_idx + 1}章',
            'paper': 'CN-2026-EXAM',
            'paperLabel': '必背高频简答',
            'origType': '简答题',
            't': '简答题',
            'n': idx,
            'w': 5,
            'ex': True,
            'q': clean_text_safe(item.get('q', '')),
            'o': [],
            'a': [],
            'ans': ans_txt,
            'key': hint or f'第{ch_idx + 1}章必背简答要点'
        })

    # 4. AP (22)
    CN_AP_DIAGRAMS = {
        5: ('如下图所示', '如【图1】所示', './images/computer-networks/cn_ap_5.svg'),
        15: ('如图所示', '如【图1】所示', './images/computer-networks/cn_ap_15.svg'),
    }
    for idx, item in enumerate(qd.get('ap', []), 1):
        ch_idx = max(0, min(6, int(item.get('ch', 1)) - 1))
        q_txt = clean_text_safe(html_fragment_to_text(item.get('qHtml', '') or item.get('q', '')))
        ans_txt = clean_text_safe(html_fragment_to_text(item.get('answerHtml', '')))
        hint = clean_text_safe(item.get('hint', '') or item.get('kp', ''))
        q_obj = {
            'id': f'cn-ap-{idx}',
            'ch': ch_idx,
            'chCode': f'第{ch_idx + 1}章',
            'paper': 'CN-2026-EXAM',
            'paperLabel': '必考综合计算',
            'origType': '综合应用题',
            't': '综合应用题',
            'n': idx,
            'w': 10,
            'ex': True,
            'q': q_txt,
            'o': [],
            'a': [],
            'ans': ans_txt,
            'key': hint or f'第{ch_idx + 1}章经典综合应用题'
        }
        if idx in CN_AP_DIAGRAMS:
            old_phrase, new_phrase, img_path = CN_AP_DIAGRAMS[idx]
            q_obj['q'] = q_obj['q'].replace(old_phrase, new_phrase, 1)
            q_obj['img'] = [img_path]
        questions.append(q_obj)

    # --- D. Curated Examples linked to real AP questions ---
    ap_qs = [q for q in questions if q['t'] == '综合应用题']
    examples = []
    for i, aq in enumerate(ap_qs[:10], 1):
        first_line = aq['q'].split('\n')[0][:46]
        examples.append({
            'id': f'cn-ex{i}',
            'kind': f'必考综合模板 · {aq["chCode"]}',
            'score': '8–12 分',
            'source': f'{aq["paperLabel"]} · {aq["chCode"]}',
            'linkId': aq['id'],
            'title': first_line,
            'teacherKeys': aq['key'][:100],
            'subQ': aq['q'][:260],
            'ans': aq['ans'][:400]
        })

    # --- E. High-yield Flashcards (36 cards) ---
    cards_raw = [
        ('性能指标与公式', '发送时延、传播时延与时延带宽积公式', '发送时延 $= \\frac{\\text{数据帧长度 (bit)}}{\\text{发送速率 (bit/s)}}$；\n传播时延 $= \\frac{\\text{信道长度 (m)}}{\\text{电磁波传播速率 (m/s)}}$；\n时延带宽积 $= \\text{传播时延} \\times \\text{带宽}$。', '发送速率在节点内部决定；传播速率取决于媒体（铜线/光纤约 $2\\times 10^8\\text{ m/s}$）。'),
        ('性能指标与公式', '信道利用率 $U$ 与时延 $D$ 的关系', '$D = \\frac{D_0}{1 - U}$，其中 $D_0$ 为网络空闲时的时延。', '利用率并非越高越好：当 $U \\to 1$ 时时延急剧趋向无穷大，一般主干网控制在 50% 以下。'),
        ('体系结构与层次', 'OSI 七层、TCP/IP 四层与五层教学体系对照', '五层：物理层 → 数据链路层 → 网络层 → 运输层 → 应用层。\nOSI 多出会话层与表示层；TCP/IP 将物理+链路合并为网络接口层。', '各层 PDU 名称：比特 → 帧 → 分组(IP数据报) → 报文段(TCP)/用户数据报(UDP) → 报文。'),
        ('体系结构与层次', '各层典型互联设备与隔离域', '物理层：转发器、集线器（不隔离冲突域和广播域）；\n链路层：网桥、交换机（隔离冲突域，不隔离广播域；VLAN 可隔离广播域）；\n网络层：路由器（既隔离冲突域也隔离广播域）。', '集线器工作在半双工，所有端口共享带宽；交换机每端口独占带宽。'),
        ('物理层与编码', '奈氏准则（无噪声极限码元速率）', '理想低通信道最高码元传输速率 $= 2W\\text{ Baud}$（$W$ 为信道带宽，Hz）。\n若每个码元携带 $n=\\log_2 M$ 比特，则极限比特率 $= 2W\\log_2 M\\text{ bit/s}$。', '奈氏准则指出：信道频带越宽，能传输的最高码元速率越高，且受码间串扰限制。'),
        ('物理层与编码', '香农公式（有噪声极限信息传输速率）', '$C = W\\log_2(1 + S/N)\\text{ bit/s}$。\n信噪比换算：$\\text{SNR(dB)} = 10\\lg(S/N)$，例如 $30\\text{ dB} \\Rightarrow S/N = 1000$。', '同时给出 $W, M, S/N$ 时，真实极限速率取 $\\min(\\text{奈氏}, \\text{香农})$。'),
        ('物理层与编码', '曼彻斯特编码与差分曼彻斯特编码', '曼彻斯特：每个码元中间必然跳变（既传时钟又传数据），如高→低表示 1、低→高表示 0（或反之）；\n差分曼彻斯特：码元中间必跳变（同步），码元开始处有跳变表示 0、无跳变表示 1。', '二者调制速率（波特率）均为比特率的 2 倍，所需带宽加倍但具有自同步能力。'),
        ('物理层与编码', 'CDMA 码分多址正交解码原理', '各站分配互相正交的 $m$ 位码片序列 $S$；发 1 传 $+S$，发 0 传 $-S$。\n接收端用某站码片与合成信号做规格化内积：$+1$ 为发 1，$-1$ 为发 0，$0$ 为未发送。', '注意把码片中的 0 写成 $-1$ 再做点积并除以码片长度 $m$！'),
        ('数据链路层', '数据链路层三个基本问题', '1. 封装成帧（加首部 SOH 与尾部 EOT）；\n2. 透明传输（字节填充 ESC 或零比特填充“5 个 1 插 1 个 0”）；\n3. 差错检测（CRC 循环冗余检验，注意无纠错仅检错）。', 'PPP 异步传输用字节填充，同步 SONET/SDH 用零比特填充。'),
        ('数据链路层', 'CRC 循环冗余检验计算步骤', '若生成多项式 $P(x)$ 最高次幂为 $r$：\n① 数据 $M$ 后补 $r$ 个 0；\n② 用模 2 除法（按位异或 XOR，不借位）除以 $P$；\n③ 得 $r$ 位余数即 FCS，拼到原数据 $M$ 后发送。', '接收端用收到帧除以 $P$，余数为 0 接收，非 0 丢弃；仅保证无比特差错，不保证无丢帧/失序。'),
        ('数据链路层', 'CSMA/CD 协议要点与最短帧长', '先听后说、边说边听、冲突停发、随机重发（截断二进制指数退避）。\n最短帧长 $L_{\\min} = 2\\tau \\times R$（争用期 $2\\tau$ 内必须能检测到碰撞）。', '10Mbps 以太网争用期 $51.2\\mu\\text{s}$，最短帧长 $512\\text{ bit} = 64\\text{ B}$。'),
        ('数据链路层', '以太网交换机自学习算法口诀', '“记源查目的”：\n① 收到帧先将（源 MAC，入端口）写入/刷新转发表；\n② 查目的 MAC：表中无记录→向除入端口外所有端口广播；表中有记录且端口≠入端口→单播转发；端口=入端口→丢弃。', '交换机工作在链路层，不修改帧的源/目的 MAC，且具备表项老化时间。'),
        ('网络层与路由', '虚电路服务 vs 数据报服务核心区别', '虚电路：面向连接、可靠由网络保证、分组只带虚电路号、按序到达、全网沿同一路径；\n数据报：无连接、可靠由端主机保证、每个分组带完整目的 IP、独立选路可能失序。', '互联网网络层采用数据报服务（尽最大努力交付），简化核心路由器设计。'),
        ('网络层与路由', 'IP 地址分类（A/B/C/D/E）范围与私有地址', 'A类 1–126（/8），B类 128–191（/16），C类 192–223（/24），D类 224–239 多播，127 环回。\n私有地址：`10.0.0.0/8`、`172.16.0.0/12`、`192.168.0.0/16`。', '主机号全 0 为网络地址，全 1 为直接广播地址，可用主机数 $= 2^h - 2$。'),
        ('网络层与路由', 'ARP 地址解析协议工作原理', '将已知的 IP 地址解析为同一局域网内的 MAC 硬件地址。\n过程：先查本机 ARP 高速缓存 → 未命中则局域网内**广播** ARP 请求 → 目标主机**单播** ARP 响应。', '跨网段通信时，ARP 解析的是**下一跳默认网关（路由器）的 MAC**，不是最终目的主机 MAC！'),
        ('网络层与路由', 'IP 数据报分片核心规则', '分片条件：总长度 $>$ 出链路 MTU。\n每片数据长度必须是 8 字节整数倍；片偏移 $= \\text{该片首字节偏移量} / 8$；除最后一片 $MF=0$ 外，其余 $MF=1$；同组标识（Identification）相同。', '首部长度字段以 4B 为单位（常规 20B 值为 5），总长度以 1B 为单位，片偏移以 8B 为单位！'),
        ('网络层与路由', 'CIDR 路由聚合与最长前缀匹配', '路由聚合：将多个连续子网 IP 写成二进制，取公共前缀长度作为聚合掩码；\n转发查找：若路由表多条表项均匹配目的 IP，选择**前缀最长（掩码 1 最多、最具体）**的一条。', '默认路由 `0.0.0.0/0` 前缀最短，仅在无其他匹配时兜底。'),
        ('网络层与路由', 'RIP vs OSPF vs BGP 三大路由协议对比', 'RIP：内部网关 IGP、距离向量（Bellman-Ford）、跳数最大 15（16 不可达）、基于 UDP(520)、与相邻交换全部路由表；\nOSPF：内部网关 IGP、链路状态（Dijkstra）、洪泛发送链路状态、直接封装在 IP(协议号 89)；\nBGP：外部网关 EGP、路径向量、基于 TCP(179)。', 'RIP 存在“坏消息传播慢（计数到无穷）”问题；OSPF 收敛快且无环路。'),
        ('网络层与路由', 'NAT 与 NAPT（网络地址端口转换）', 'NAT 将内网私有 IP 映射为公网 IP；NAPT 同时转换 IP 与运输层端口号，使多台内网主机共享同一个公网 IP 上网。', 'NAPT 打破了端到端分层原则（网络层路由器读写了运输层端口号）。'),
        ('运输层与TCP', '常见应用层协议与熟知端口号汇总', 'FTP: TCP 21(控制)/20(数据)；TELNET: TCP 23；SMTP: TCP 25；DNS: UDP/TCP 53；DHCP: UDP 67/68；TFTP: UDP 69；HTTP: TCP 80；POP3: TCP 110；HTTPS: TCP 443；SNMP: UDP 161。', '端口题在单选中极高频，务必分清 TCP 还是 UDP！'),
        ('运输层与TCP', 'UDP 首部格式（8 字节）与伪首部', '共 4 个 16 位字段：源端口(2B) + 目的端口(2B) + 长度(2B，首部+数据) + 检验和(2B)。\n计算检验和时临时加上 12 字节伪首部（含源/目的 IP、协议号 17、UDP 长度）。', '十六进制解析题直接每 4 个 hex 字符拆 1 个字段转十进制即可！'),
        ('运输层与TCP', 'GBN（回退 N）与 SR（选择重传）窗口上限', '设序号位数为 $n$：\n停等协议：$W_T=1, W_R=1$；\nGBN：$W_T \\le 2^n - 1,\\ W_R = 1$（累计确认）；\nSR：$W_T + W_R \\le 2^n$，通常 $W_T = W_R \\le 2^{n-1}$。', '防止新旧分组序号混淆是窗口大小受限的根本原因。'),
        ('运输层与TCP', 'TCP 流量控制 vs 拥塞控制的区别', '流量控制：端到端（点对点），通过接收方通告窗口 `rwnd` 防止发送方淹没接收方缓存；\n拥塞控制：全局性过程，通过发送方维护拥塞窗口 `cwnd` 防止过多数据注入网络导致路由器过载。\n实际发送窗口 $= \\min(rwnd, cwnd)$。', '慢开始每 RTT 加倍（指数增长）至 `ssthresh`；拥塞避免每 RTT 加 1（线性增长）。'),
        ('运输层与TCP', 'TCP 三报文握手与四报文挥手', '握手：SYN(seq=x) → SYN+ACK(seq=y, ack=x+1) → ACK(seq=x+1, ack=y+1)（防止已失效连接请求报文段突然到达）。\n挥手：FIN → ACK → FIN → ACK（客户端进入 TIME-WAIT 等 $2MSL$ 后关闭）。', '为什么需要等待 $2MSL$？① 保证最后一个 ACK 能到达服务器（若丢失可重传）；② 使本连接所有报文段从网络中消失。'),
        ('应用层', 'DNS 域名解析：递归查询 vs 迭代查询', '主机 → 本地域名服务器通常采用**递归查询**（代替请求并直接返回结果）；\n本地域名服务器 → 根/顶级/权限域名服务器通常采用**迭代查询**（对方告诉下一跳该问谁）。', '采用高速缓存可大幅减轻根域名服务器负担。'),
        ('应用层', 'HTTP/1.0 非持续连接 vs HTTP/1.1 持续连接', '非持续连接：每个对象建一次 TCP 连接，总耗时 $2RTT + \\text{文件传输时间}$；\n持续连接（Keep-Alive）：同一 TCP 连接可连续传送多个对象（分非流水线与流水线两种）。', 'HTTP 本身是无状态的，借助 Cookie 与 Session 实现用户状态保持。'),
        ('应用层', '电子邮件协议：SMTP、POP3、IMAP', '发送邮件（用户代理→发送方服务器、发送方服务器→接收方服务器）：SMTP（TCP 25，仅支持 ASCII，附件需 MIME 编码）；\n读取邮件：POP3（TCP 110，“下载并删除”模式为主）或 IMAP（TCP 143，支持服务器端文件夹管理与部分读取）。', '浏览器收发 WebMail 时，浏览器与邮件服务器之间使用 HTTP/HTTPS，服务器之间仍用 SMTP。'),
        ('网络安全', '被动攻击 vs 主动攻击与四大威胁', '被动攻击（截获）：窃听与流量分析，难检测重在加密预防；\n主动攻击：中断（可用性）、篡改（完整性）、伪造（真实性），难完全预防重在检测与恢复。', '安全服务的五大目标：保密性、端点鉴别、报文完整性、不可否认性、访问控制。'),
        ('网络安全', '对称密钥密码 vs 公钥（非对称）密码', '对称密钥（DES/AES）：加解密同密钥、速度快适合大数据量，但密钥分配与管理困难（$n$ 人需 $n(n-1)/2$ 个密钥）；\n公钥密码（RSA）：公钥公开、私钥保密，解决密钥分配并支持数字签名，但计算开销大。', '实战（如 TLS/HTTPS）采用混合加密：用公钥密码协商会话密钥，用对称密钥加密实际通信数据。'),
        ('网络安全', '数字签名的三大特性与实现', '发送方用自己的**私钥**对报文摘要加密（签名），接收方用发送方**公钥**解密核验。\n三大特性：报文鉴别（确为发送方所发）、报文的完整性（未被篡改）、不可否认性（发送方无法抵赖）。', '先 Hash 摘要再私钥签名可大幅提升效率。')
    ]
    cards = [
        {'id': f'fc{i}', 'cat': cat, 'ask': ask, 'back': back, 'tip': tip}
        for i, (cat, ask, back, tip) in enumerate(cards_raw, 1)
    ]

    data = {
        'id': 'computer-networks',
        'version': 1,
        'meta': {
            'title': '计算机网络',
            'subtitle': f'谢希仁第 8 版全 7 章核心考点 · 共 {len(questions)} 题（单选/判断/简答/综合计算）+ 交互式图解手册',
            'heroTitle': '计算机网络 · 考点题库与计算自习室',
            'examNotice': '<b>数学与信息学院《计算机网络》2026 秋考点定制题库（共 245 题）：</b>按谢希仁第 8 版考纲精准提炼第 1–7 章高频考点（已剔除非考点与个人规划），覆盖 109 道单选、102 道判断、12 道必背简答与 22 道经典综合计算大题（CRC、CSMA/CD、交换机自学习、IP 分片、CIDR/子网划分、RIP、UDP 十六进制、TCP 拥塞控制）。',
            'examStrategyHtml': '<b>计网期末高分主线（全 7 章性价比攻略）：</b><br>1. <b>网络层（分值最高，25–30 分）</b>：必拿 IP 分片、子网划分 / CIDR 聚合、最长前缀匹配与 RIP 路由表更新计算。<br>2. <b>运输层（20–25 分）</b>：必背熟知端口、UDP 首部十六进制解析、TCP 拥塞控制曲线（慢开始/拥塞避免/快重传/快恢复）与三次握手/四次挥手。<br>3. <b>数据链路层（15–20 分）</b>：必拿 CRC 模 2 除、CSMA/CD 最短帧长 $2\\tau R$ 与交换机自学习填表。<br>4. <b>物理层 & 概述（15 分）</b>：送信/传播时延与时延带宽积、奈氏准则与香农公式、CDMA 正交解码。<br>5. <b>应用层 & 网络安全（15 分）</b>：DNS 递归/迭代、FTP 双连接、对称 vs 公钥密码、数字签名与防火墙。',
            'examSummaryLine': f'共收录 {len(questions)} 题（单选 109 · 判断 102 · 简答 12 · 综合应用 22）与 {len(cards)} 张速记卡',
            'handbookUrl': './handbooks/computer-networks.html',
            'handbookLabel': '📘 打开原版交互式计网复习手册（含 SVG 原理图）',
            'types': ['单选题', '判断题', '简答题', '综合应用题'],
            'typeMeta': {
                '单选题': {'exam': '共 109 题 · 全 7 章核心概念与端口协议辨析', 'desc': '覆盖 OSI/TCP-IP 分层、编码复用、以太网、IP/CIDR、TCP/UDP、DNS/HTTP 与网络安全'},
                '判断题': {'exam': '共 102 题 · 高频易错概念精准排雷', 'desc': '逐条扫清 ARP 作用范围、分片偏移单位、TCP 窗口、DNS 递归迭代等常见扣分陷阱'},
                '简答题': {'exam': '共 12 题 · 期末必背标准得分点模板', 'desc': '按谢希仁教材原话分条整理协议分层好处、虚电路 vs 数据报、流量 vs 拥塞控制、公钥 vs 对称加密等'},
                '综合应用题': {'exam': '共 22 题 · 计网压轴计算与分析大题', 'desc': '涵盖时延计算、香农/奈氏、CDMA、CRC、CSMA/CD、交换机自学习、IP 分片、子网规划、RIP、UDP 首部与 TCP 拥塞控制'}
            },
            'examOverview': [
                {'type': '单选题', 'countText': '109 题', 'exam': '概念与协议辨析'},
                {'type': '判断题', 'countText': '102 题', 'exam': '易错点快速排雷'},
                {'type': '简答题', 'countText': '12 题', 'exam': '核心原理分点作答'},
                {'type': '综合应用题', 'countText': '22 题', 'exam': '必考计算与填表大题'}
            ],
            'sourceFilters': [
                {'id': 'all', 'label': f'全部题库 ({len(questions)}题)'},
                {'id': 'paper:CN-2026-BANK', 'label': '2026秋客观题库 (211题)'},
                {'id': 'paper:CN-2026-EXAM', 'label': '必背简答与综合大题 (34题)'},
                {'id': 'example', 'label': '仅必考主观母题'},
                {'id': 'wrong', 'label': '仅待巩固错题'}
            ],
            'examTemplates': [
                {
                    'id': 'cn-scau-sim',
                    'badge': '期末全真结构 · 强烈推荐',
                    'title': '《计算机网络》期末闭卷全真模拟（100 分）',
                    'desc': '模拟真实期末卷面分布：15 道单选(30分) + 10 道判断(10分) + 4 道简答(20分) + 4 道综合计算应用(40分)。',
                    'cardMin': 120,
                    'rules': [
                        {'type': '单选题', 'count': 15, 'weight': 2},
                        {'type': '判断题', 'count': 10, 'weight': 1},
                        {'type': '简答题', 'count': 4, 'weight': 5},
                        {'type': '综合应用题', 'count': 4, 'weight': 10}
                    ]
                },
                {
                    'id': 'cn-obj-sprint',
                    'badge': '客观题速刷 · 45 分钟',
                    'title': '客观题高频排雷冲刺卷（50 题）',
                    'desc': '随机抽取 25 道单选 + 25 道判断，快速检验全 7 章概念与端口协议盲区。',
                    'cardMin': 45,
                    'rules': [
                        {'type': '单选题', 'count': 25, 'weight': 2},
                        {'type': '判断题', 'count': 25, 'weight': 2}
                    ]
                },
                {
                    'id': 'cn-calc-drill',
                    'badge': '大题突破 · 60 分钟',
                    'title': '综合计算与协议分析专训（8 题 · 100 分）',
                    'desc': '集中演练 6 道综合计算（IP 分片、子网划分、CRC、交换机自学习、RIP、TCP 拥塞控制）+ 2 道核心简答。',
                    'cardMin': 60,
                    'rules': [
                        {'type': '综合应用题', 'count': 6, 'weight': 15},
                        {'type': '简答题', 'count': 2, 'weight': 5}
                    ]
                }
            ],
            'cardCategories': list(dict.fromkeys(c['cat'] for c in cards)),
            'tabLabels': {
                'types': '分题型题库',
                'examples': '必考计算模板',
                'subjective': '简答与大题',
                'cards': '协议与公式卡',
                'chapters': '第1–7章要点'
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
            'examFormat': '闭卷笔试 120 分钟、满分 100 分（常规结构：单选题 + 判断题 + 简答题 + 综合计算/协议分析大题）。',
            'scopeSummary': '依据谢希仁《计算机网络》（第 8 版）2026 秋考纲整理的考点定制精简版，覆盖第 1–7 章全部核心考点（非考点已剔除），共收录 245 题、30 张高频协议/公式闪卡，并附去除了个人时间规划的原版交互式图解复习手册。',
            'tips': [
                {
                    'title': '网络层与运输层占大头，计算题套路非常固定',
                    'tag': '数信同学经验',
                    'content': 'IP 分片（偏移量除以 8）、子网划分 / CIDR 路由聚合、RIP 跳数更新表、交换机自学习表、CRC 模 2 除法和 TCP 拥塞控制曲线几乎年年必考。先把这几个母题步骤练熟，大题基本稳拿高分。',
                    'author': 'violet（数信学院）',
                    'date': '2026-12'
                }
            ],
            'contributors': ['violet（数学与信息学院）'],
            'updatedAt': '2026-12-27'
        }
    }

    (SUBJECTS_DIR / 'computer-networks.json').write_text(
        json.dumps(data, ensure_ascii=False, indent=2), encoding='utf-8'
    )
    print(f'[OK] computer-networks.json: {len(chapters)} ch, {len(questions)} Qs, {len(cards)} cards')
    return data


# ============================================================================
# 2. LINUX OS (Linux 操作系统)
# ============================================================================
def parse_linux_chapter_from_kp(kp_text: str) -> int:
    m = re.search(r'第\s*(\d+)\s*章', kp_text or '')
    if m:
        val = int(m.group(1))
        if 1 <= val <= 10:
            return val - 1
    return 2  # default ch3 commands


def build_linux_os(input_dir: pathlib.Path):
    raw_html = (input_dir / 'linux.html').read_text(encoding='utf-8')
    soup = BeautifulSoup(raw_html, 'lxml')

    # --- A. Clean standalone HTML handbook (strip personal 24->25 sprint plan) ---
    clean_soup = BeautifulSoup(raw_html, 'lxml')
    if clean_soup.title:
        clean_soup.title.string = 'Linux 期末复习总手册（第 1–10 章合集 + 三套真题解析）'
    hero = clean_soup.select_one('.hero')
    if hero:
        hero['id'] = 'top'
        for p in hero.find_all(['p', 'span', 'div', 'h1']):
            txt = p.get_text()
            if '24 日' in txt or '救急' in txt or '复习规划' in txt:
                if p.name == 'h1':
                    p.string = 'Linux 期末复习总手册（第 1–10 章合集）'
                elif p.name == 'p':
                    p.string = '面向华南农大期末考纲整理 · 覆盖第 1–10 章核心考点与三套历年真题全解析。'
    plan_pill = clean_soup.select_one('a.plan-pill')
    if plan_pill:
        plan_pill.decompose()
    study_plan = clean_soup.find(id='study-plan')
    if study_plan:
        study_plan.decompose()
    for a in clean_soup.select('a.ch-top-link[href="#study-plan"]'):
        a['href'] = '#top'
        a.string = '↑ 顶部'
    # Guard plan checklist JS so it never crashes on missing DOM nodes
    for sc in clean_soup.find_all('script'):
        if sc.string and 'linux_final_plan_checks_v1' in sc.string:
            js = sc.string
            js = js.replace(
                "document.getElementById('progressText').textContent",
                "const _pt = document.getElementById('progressText'); if (_pt) _pt.textContent"
            )
            js = js.replace(
                "document.getElementById('progressBar').style.width",
                "const _pb = document.getElementById('progressBar'); if (_pb) _pb.style.width"
            )
            sc.string = js

    HANDBOOKS_DIR.mkdir(parents=True, exist_ok=True)
    (HANDBOOKS_DIR / 'linux-os.html').write_text(str(clean_soup), encoding='utf-8')

    # --- B. Extract 10 Chapters ---
    ch_defs = [
        (0, '第1章', '软件类型与基础概念', '商业、共享、自由与免费软件的区别与联系，Linux 起源、GNU 与 GPL 协议及主流发行版。'),
        (1, '第2章', '体系结构、常见目录与开关机', 'Linux 内核空间与用户空间结构、FHS 常见根目录用途（/etc /var /dev /proc /usr 等）、关机重启命令与运行级别。'),
        (2, '第3章', '重定向、管道与核心文件命令', '标准输入/输出/错误重定向（> >> 2>&1 1>&2）、管道 |、more 与 less 区别、文件类型及 ls/cp/mv/rm/grep/wc/cut/sort/uniq 等 16 核心命令。'),
        (3, '第4章', '用户、权限、软硬链接与查找', '/etc/passwd 与 /etc/shadow 结构、useradd/usermod/passwd、chmod 数字与符号权限、chown、软链接与硬链接对比、find 与 tar 打包压缩。'),
        (4, '第5章', 'VI/VIM 三模式切换与格式转换', 'VI 命令模式、插入模式与末行（底线）模式的切换与常用编辑/查找替换命令，以及 unix2dos / dos2unix 换行符转换。'),
        (5, '第6章', '网络诊断命令与 systemctl', 'systemctl 服务管理（start/stop/restart/enable/disable/status）、ifconfig/ip、ping、netstat/ss 端口查看与网络基础排错。'),
        (6, '第7章', 'stand-alone 与 xinetd 网络服务模式', '独立守护进程（stand-alone）与超级守护进程（xinetd）的工作原理、响应速度与内存占用对比及选型原则。'),
        (7, '第8章', 'Shell 程序设计（脚本阅读与编写）', 'Shell 执行方式、单/双/反引号区别、变量与位置参数（\\$0 \\$1 \\$# \\$@ \\$?）、test/[ ] 条件判断、if/for/while/case 控制流与函数。'),
        (8, '第9章', 'GCC 编译、Makefile、GDB 与动静态库', 'gcc -c/-o/-I/-L/-l/-g/-Wall 选项、Makefile 规则与依赖层次图互转、gdb 常用调试命令、静态库(.a)与动态库(.so)制作与对比。'),
        (9, '第10章', '磁盘命名、VFS、进程与 crontab 定时任务', '磁盘与分区命名（sda1/sdb2）、VFS 虚拟文件系统、systemd/init(PID=1)、前后台作业控制（& jobs fg bg Ctrl+Z）、ps/kill 与 crontab 定时表达式。')
    ]

    chapters = []
    for ch_idx, code, title, summary in ch_defs:
        # Extract H3 focus titles from guide
        focus = []
        ov = soup.find(id=f'ch{ch_idx + 1}-sec-overview')
        if ov:
            # Look at sibling sections until next ch
            nxt = ov.find_next_sibling('section')
            if nxt:
                for h3 in nxt.find_all('h3'):
                    ht = re.sub(r'\s+', ' ', h3.get_text(' ', strip=True))
                    ht = re.sub(r'★.*$', '', ht).strip()
                    if ht:
                        focus.append(escape_literal_dollars(ht))
        if not focus:
            focus = [summary]

        diff_map = {
            0: ['自由软件强调“自由使用/修改/分发源码”（GPL），不等于免费；共享软件（Shareware）通常先试用后付费且不开源'],
            1: ['`/etc` 放系统配置、`/var` 放日志与可变数据、`/dev` 放设备文件、`/proc` 为内存虚拟文件系统；运行级别 `0` 关机、`3` 多用户字符、`5` 图形、`6` 重启'],
            2: ['`2>&1` 必须写在 `> file` 之后才能把标准错误合并到同一文件；`more` 只能向后翻页，`less` 支持前后翻页与查找'],
            3: ['硬链接共用 inode 不能跨文件系统、不能链目录、删原文件仍可读；软链接独立 inode、可跨文件系统和目录、删原文件变死链'],
            4: ['VI 三模式切换：插入模式与末行模式不能直接互转，必须先按 `Esc` 回到命令模式！'],
            5: ['`systemctl start` 立即启动当前生效，`systemctl enable` 设置开机自启不立即启动'],
            6: ['高频、大并发服务（如 httpd/sshd）用 stand-alone（常驻内存、响应快）；低频服务用 xinetd（按需唤醒、省内存）'],
            7: ['Shell 变量赋值 `=` 两侧严禁空格；单引号原样输出不展开变量，双引号展开变量，反引号/`\\$(...)` 执行命令替换；`[ ]` 内侧必须留空格'],
            8: ['Makefile 命令行前必须是 Tab 键不能是空格；头文件不在当前目录用 `-I` 指定，链接库用 `-L` 路径和 `-l` 库名'],
            9: ['crontab 五字段顺序：`分 时 日 月 周 命令`（注意日期与星期是“或”关系，脚本内尽量写绝对路径）']
        }
        chapters.append({
            'ch': ch_idx,
            'code': code,
            'title': title,
            'summary': summary,
            'focus': focus[:8],
            'difficult': diff_map[ch_idx]
        })

    # --- C. Extract all 97 real SCAU exam questions from paper3, paper1, paper2 ---
    papers_meta = [
        ('paper3', 'SCAU-LINUX-A-NEW', '最新版 A 卷（优先刷）'),
        ('paper1', 'SCAU-LINUX-2021-B', '2020-2021 B 卷'),
        ('paper2', 'SCAU-LINUX-2018-B', '2017-2018 B 卷'),
    ]

    questions = []
    q_counter = 0

    for pid, paper_code, paper_label in papers_meta:
        pb = soup.find(id=pid)
        if not pb:
            continue
        for item in pb.select('.q-item'):
            qid_raw = item.get('id', f'{pid}-{q_counter + 1}')
            q_counter += 1
            stem_el = item.select_one('.q-stem')
            stem_txt = node_to_text(stem_el) if stem_el else ''
            # Strip leading numbering like "1、"
            stem_clean = re.sub(r'^\d+\s*[、.．]\s*', '', stem_txt).strip()

            # Check for <pre> code blocks directly inside .q-item (outside .q-analysis)
            extra_code_parts = []
            for child in item.children:
                if getattr(child, 'name', None) == 'pre':
                    extra_code_parts.append(node_to_text(child))
            if extra_code_parts:
                stem_clean = stem_clean + '\n' + '\n'.join(extra_code_parts)

            # Determine chapter from .kp-link
            kp_el = item.select_one('.kp-link')
            kp_txt = kp_el.get_text(' ', strip=True) if kp_el else ''
            ch_idx = parse_linux_chapter_from_kp(kp_txt)

            # Determine question type from id prefix (pX-q*, pX-s*, pX-c*, pX-a*)
            id_suffix = qid_raw.split('-')[-1]
            m_num = re.search(r'(\d+)$', id_suffix)
            num_val = int(m_num.group(1)) if m_num else q_counter

            opts_el = item.select_one('.q-opts')
            if opts_el:
                # Multiple choice
                opts = []
                for sp in opts_el.find_all('span', recursive=False):
                    ot = re.sub(r'^[A-D]\s*[、.．\s]\s*', '', sp.get_text(' ', strip=True)).strip()
                    opts.append(clean_text_safe(ot))
                # Extract answer letter
                ans_badge = item.select_one('.q-analysis .ans-badge')
                ans_line = item.select_one('.q-analysis .ans-line')
                hint_line = item.select_one('.q-analysis .hint-line')
                ans_raw = (ans_badge.get_text(' ', strip=True) if ans_badge else '') + ' ' + (ans_line.get_text(' ', strip=True) if ans_line else '')
                m_ans = re.search(r'答案[：:\s]*([A-D])', ans_raw)
                letter = m_ans.group(1) if m_ans else 'A'
                hint_txt = ''
                if hint_line:
                    # remove badge text
                    hl_clone = BeautifulSoup(str(hint_line), 'lxml')
                    for b in hl_clone.select('.hint-badge'):
                        b.decompose()
                    hint_txt = node_to_text(hl_clone)
                ans_full = f'答案：{letter}。' + (f'\n{hint_txt}' if hint_txt else '')
                questions.append({
                    'id': f'lx-{qid_raw}',
                    'ch': ch_idx,
                    'chCode': f'第{ch_idx + 1}章',
                    'paper': paper_code,
                    'paperLabel': paper_label,
                    'origType': '单项选择题',
                    't': '单选题',
                    'n': num_val,
                    'w': 1,
                    'q': clean_text_safe(stem_clean),
                    'o': opts,
                    'a': [letter],
                    'ans': clean_text_safe(ans_full),
                    'key': clean_text_safe(kp_txt.replace('↗', '').strip() or f'第{ch_idx + 1}章核心概念')
                })
            else:
                # Subjective: 简答题 (s*), 代码题 (c*), 综合应用题 (a*)
                if id_suffix.startswith('s'):
                    q_type, orig_type, weight = '简答题', '简答题', 6
                elif id_suffix.startswith('c'):
                    c_weight = {'p3-c1': 6, 'p3-c2': 7, 'p3-c3': 7}.get(qid_raw, 8)
                    q_type, orig_type, weight = '代码题', '代码阅读/编程题', c_weight
                else:
                    q_type, orig_type, weight = '综合应用题', '综合应用题', 10

                # Handle sub-q-list (e.g., 10 command sub-questions in a1)
                sub_list = item.select('.sub-q')
                if sub_list:
                    sub_q_texts = []
                    sub_a_texts = []
                    for sq in sub_list:
                        top_sp = sq.select_one('.sub-q-top span')
                        ans_ln = sq.select_one('.ans-line')
                        qt = node_to_text(top_sp) if top_sp else ''
                        at = ''
                        if ans_ln:
                            al_clone = BeautifulSoup(str(ans_ln), 'lxml')
                            for b in al_clone.select('.ans-badge'):
                                b.decompose()
                            at = node_to_text(al_clone)
                        if qt:
                            sub_q_texts.append(qt)
                            sub_a_texts.append(f'{qt}\n→ {at}')
                    full_q = stem_clean + '\n' + '\n'.join(sub_q_texts)
                    full_ans = '\n\n'.join(sub_a_texts)
                    hint_txt = '逐条写出标准 Linux 命令，注意管道、权限数字与选项参数。'
                else:
                    analysis = item.select_one('.q-analysis')
                    hint_txt = ''
                    ans_parts = []
                    if analysis:
                        hl = analysis.select_one('.hint-line')
                        if hl:
                            hl_c = BeautifulSoup(str(hl), 'lxml')
                            for b in hl_c.select('.hint-badge'):
                                b.decompose()
                            hint_txt = node_to_text(hl_c)
                        # collect everything in analysis except hint-line
                        an_c = BeautifulSoup(str(analysis), 'lxml')
                        for b in an_c.select('.hint-line, .ans-badge'):
                            b.decompose()
                        ans_parts.append(node_to_text(an_c))
                    full_q = stem_clean
                    full_ans = '\n'.join(p for p in ans_parts if p).strip() or '详见教材与复习手册标准答案。'

                questions.append({
                    'id': f'lx-{qid_raw}',
                    'ch': ch_idx,
                    'chCode': f'第{ch_idx + 1}章',
                    'paper': paper_code,
                    'paperLabel': paper_label,
                    'origType': orig_type,
                    't': q_type,
                    'n': num_val,
                    'w': weight,
                    'ex': True,
                    'q': clean_text_safe(full_q),
                    'o': [],
                    'a': [],
                    'ans': clean_text_safe(full_ans),
                    'key': clean_text_safe(hint_txt or kp_txt.replace('↗', '').strip() or f'第{ch_idx + 1}章必考大题')
                })

    # --- D. Curated Examples ---
    subj_qs = [q for q in questions if q['t'] != '单选题']
    examples = []
    for i, sq in enumerate(subj_qs[:10], 1):
        first_line = sq['q'].split('\n')[0][:46]
        examples.append({
            'id': f'lx-ex{i}',
            'kind': f'{sq["t"]}母题 · {sq["chCode"]}',
            'score': f'{sq["w"]} 分',
            'source': sq['paperLabel'],
            'linkId': sq['id'],
            'title': first_line,
            'teacherKeys': sq['key'][:100],
            'subQ': sq['q'][:260],
            'ans': sq['ans'][:400]
        })

    # --- E. High-yield Linux Flashcards (32 cards) ---
    cards_raw = [
        ('基础与目录', '商业、共享、自由、免费软件的核心区别', '• 商业软件：闭源收费、受版权保护；\n• 共享软件(Shareware)：免费试用但闭源，高级功能或到期需付费；\n• 自由软件(Free Software)：遵循 GPL，强调使用/研究/修改/再分发源码的自由（可收费）；\n• 免费软件(Freeware)：免费使用但不一定开源。', '“自由软件”强调自由(Free as in freedom)，不等于免费！'),
        ('基础与目录', 'Linux 核心根目录用途速查', '• `/etc`：系统与服务配置文件；\n• `/var`：日志文件、邮件、缓存等动态变化数据；\n• `/dev`：设备文件；\n• `/proc`：内存虚拟文件系统（进程与内核状态）；\n• `/usr`：用户程序与共享库；`/bin` `/sbin`：基础/管理员命令；`/home`：普通用户主目录；`/root`：超级用户主目录。', '配置文件必在 `/etc`，日志必在 `/var/log`。'),
        ('基础与目录', 'Linux 系统运行级别（Runlevel）', '• `0`：关机（halt）；\n• `1`：单用户维护模式；\n• `3`：完全多用户命令行模式（无图形界面）；\n• `5`：多用户图形界面模式（X11）；\n• `6`：重启（reboot）。', '千万不能把默认运行级别设为 0 或 6！'),
        ('命令与管道', '标准输入/输出/错误重定向符号', '• `0` stdin、`1` stdout、`2` stderr；\n• `>` 覆盖输出、`>>` 追加输出；\n• `2>` 重定向错误输出；\n• `cmd > out.log 2>&1` 或 `&>`：将标准输出和错误合并输出到同一文件；\n• `|` 管道：将前一条命令的 stdout 传给后一条命令的 stdin。', '顺序口诀：`> file 2>&1` 先定向文件再合并 stderr！'),
        ('命令与管道', 'more 与 less 命令的区别', '`more` 仅支持向下（向后）翻页查看文件，到文件末尾自动退出；\n`less` 支持上下（前后）自由滚动、关键词前后查找（`/`、`?`），需按 `q` 退出且启动时不一次读入整个大文件。', '选择题高频陷阱：“less is more” 功能更强。'),
        ('命令与管道', 'ls -l 首字符代表的文件类型', '• `-` 普通文件；`d` 目录；`l` 符号（软）链接；\n• `b` 块设备（硬盘）；`c` 字符设备（键盘/终端）；\n• `s` 套接字（socket）；`p` 命名管道（FIFO）。', '统计 `/dev` 下 socket 文件：`ls -l /dev | grep "^s" | wc -l`。'),
        ('用户与权限', '/etc/passwd 与 /etc/shadow 的分工', '`/etc/passwd` 所有用户可读，保存用户名、UID、GID、家目录、默认 Shell，密码位用 `x` 占位；\n`/etc/shadow` 仅 root 可读，真正保存加密后的口令哈希与密码过期策略。', 'shadow 影子口令机制大大提升了系统密码安全性。'),
        ('用户与权限', 'chmod 权限数字换算与默认权限', '`r=4, w=2, x=1`，按 属主(u)/属组(g)/其他人(o) 三位组合：\n• `755` = `rwxr-xr-x`（目录/可执行脚本常用）；\n• `644` = `rw-r--r--`（普通文件常用）；\n• `400` = `r--------`（仅拥有者只读）；\n• `700` = `rwx------`。', '修改属主与属组用 `chown user:group file`；递归加 `-R`。'),
        ('用户与权限', '软链接（符号链接）与硬链接的 6 大区别', '① 命令：硬 `ln`，软 `ln -s`；\n② 对象：硬仅限文件，软支持文件与目录；\n③ inode：硬共用同一 inode，软独立新 inode；\n④ 跨分区：硬不可跨文件系统，软可以；\n⑤ 删原文件：硬仍可正常访问（链接数减 1），软失效成死链；\n⑥ 大小：硬与原文件一致，软仅为路径字符串长度。', '简答题高频必背，至少写出 5 条即可稳拿满分！'),
        ('用户与权限', 'tar 打包压缩与 find 查找常用组合', '• 打包 gzip：`tar -czvf a.tar.gz dir/`；\n• 解压 gzip：`tar -xzvf a.tar.gz -C /dest`；\n• 打包 bzip2：`tar -cjvf a.tar.bz2 dir/`；\n• 查找：`find /path -name "*.log" -mtime +7 -exec rm -f {} \\;`。', '记字母：`c` 创建、`x` 解压、`z` gzip、`j` bzip2、`v` 详细、`f` 文件名（放最后）。'),
        ('VI与服务', 'VI/VIM 三种工作模式及切换方式', '1. **命令模式**（默认进入）：移动光标、复制 `yy`、删除 `dd`、粘贴 `p`、撤销 `u`；\n2. **插入模式**（按 `i/a/o` 进入）：输入文本；按 `Esc` 回命令模式；\n3. **末行模式**（按 `:` 进入）：保存 `:w`、退出 `:q`、强退 `:q!`、保存退出 `:wq`、替换 `:%s/old/new/g`、显示行号 `:set nu`。', '插入模式与末行模式不能直接切换，必须经 `Esc` 返回命令模式！'),
        ('VI与服务', 'stand-alone 与 xinetd 网络服务模式对比', '• **stand-alone**：独立守护进程常驻内存，响应快、适合高并发高频访问（如 httpd/sshd），但闲时仍占内存；\n• **xinetd**：由超级守护进程统一监听端口，有请求时按需启动目标服务并处理完毕释放，省内存且可统一做访问控制，但首次启动稍慢，适合低频服务。', '三套真题卷每套必考简答题！'),
        ('VI与服务', 'systemctl 与网络诊断常用命令', '• `systemctl start/stop/restart/status/enable/disable svc`；\n• `netstat -tunlp`（或 `ss -tunlp`）查看监听端口与对应进程；\n• `ping` 测试连通性；`ifconfig`/`ip addr` 查看网卡 IP。', '`enable` 仅管开机自启，不立即启动服务；`start` 立即启动。'),
        ('Shell编程', 'Shell 单引号、双引号与反引号区别', '• 单引号 `\'...\'`：强引用，原样输出，内部变量和转义符均不解释；\n• 双引号 `"..."`：弱引用，允许展开 `\\$var` 与命令替换；\n• 反引号 `` `cmd` `` 或 `\\$(cmd)`：命令替换，先执行命令再将输出替换到此处。', '示例：`a=5; echo \'\\$a\'` 输出 `\\$a`；`echo "\\$a"` 输出 `5`。'),
        ('Shell编程', 'Shell 特殊位置变量速查', '• `\\$0`：脚本自身文件名；\n• `\\$1`~`\\$9`：第 1~9 个传入参数；\n• `\\$#`：参数个数；\n• `\\$@` / `\\$*`：所有参数列表（遍历参数优先用 `"\\$@"`）；\n• `\\$?`：上一条命令的退出状态码（`0` 表示成功，非 0 失败）；\n• `\\$\\$`：当前 Shell 进程 PID。', '选择题几乎必考 `\\$@`、`\\$#`、`\\$?`！'),
        ('Shell编程', 'Shell 数值比较与文件测试运算符', '数值比较：`-eq`(==)、`-ne`(!=)、`-gt`(>)、`-ge`(>=)、`-lt`(<)、`-le`(<=)；\n字符串：`=`、`!=`、`-z`(空串)、`-n`(非空)；\n文件测试：`-e`(存在)、`-f`(普通文件)、`-d`(目录)、`-r/-w/-x`(可读/写/执行)。', '记住：`[ \\$a -gt \\$b ]` 中括号内部首尾必须有空格！'),
        ('Shell编程', 'Shell case 与 for/while 循环模板', '```bash\nfor ((i=1; i<=100; i++)); do\n  sum=\\$((sum + i))\ndone\n```\n`case \\$x in pat1) cmd ;; *) default ;; esac`（每个分支末尾必写双分号 `;;`）。', '算术运算推荐 `\\$((a + b))` 或 `expr \\$a + \\$b`（expr 运算符两侧必须有空格）。'),
        ('C工具链与进程', 'GCC 常用编译选项', '• `-E` 仅预处理；`-S` 生成汇编；`-c` 只编译生成 `.o` 不链接；\n• `-o file` 指定输出可执行文件名；\n• `-g` 加入 GDB 调试信息；\n• `-I dir` 指定头文件搜索目录；\n• `-L dir` 指定库目录，`-l name` 链接库；`-Wall` 开启全部警告。', '多文件构建时头文件不在同目录必考 `-I`！'),
        ('C工具链与进程', 'Makefile 核心规则与自动变量', '格式：\n```makefile\n目标: 依赖文件列表\n\t生成命令（行首必须是 Tab）\n```\n常用自动变量：`\\$@` 目标名、`\\$^` 所有依赖、`\\$<` 第一个依赖。', '画依赖层次图：最终可执行文件在最顶层，向下连各 `.o`，再向下连 `.c` 与 `.h`。'),
        ('C工具链与进程', 'GDB 常用调试命令（简答至少背 6 个）', '• `l` (list) 查看源码；`b` (break) 设断点；`r` (run) 启动运行；\n• `n` (next) 单步跳过函数；`s` (step) 单步进入函数；\n• `c` (continue) 继续运行至下个断点；`p` (print) 打印变量值；`bt` 查看调用栈；`q` 退出。', '使用 GDB 前编译必须带 `gcc -g`！'),
        ('C工具链与进程', '静态库 (.a) 与动态库 (.so) 区别', '• 静态库：`ar rcs libfoo.a foo.o`，编译链接时整份拷进可执行文件，体积大、不依赖外部库、更新需重新编译；\n• 动态/共享库：`gcc -shared -fPIC -o libfoo.so foo.c`，运行时动态加载，体积小、多进程共享内存、易升级维护。', '制作动态库必考 `-fPIC`（位置无关代码）与 `-shared`！'),
        ('C工具链与进程', '进程管理与前后台作业控制', '• 系统第一个进程 `systemd`（旧版 `init`）PID 恒为 `1`；\n• `cmd &` 后台运行；`Ctrl+C` 终止前台进程；`Ctrl+Z` 挂起前台进程至后台暂停；\n• `jobs` 查看作业；`bg %n` 后台继续；`fg %n` 调回前台；`kill -9 PID` 强制杀死。', '`ps -ef` 或 `ps aux` 查看进程快照，`top` 实时动态监控。'),
        ('C工具链与进程', 'Linux 磁盘与分区命名规则', 'SATA/SCSI/USB 硬盘命名 `/dev/sd[a-z][1-N]`：\n• `sda` 第 1 块硬盘、`sdb` 第 2 块硬盘；\n• `1~4` 保留给主分区和扩展分区，`5` 及以上为逻辑分区。', '如 `/dev/sdb1` 表示第 2 块 SCSI/SATA 硬盘的第 1 个主分区。'),
        ('C工具链与进程', 'crontab 定时任务 5 字段语法', '格式：`分(0-59) 时(0-23) 日(1-31) 月(1-12) 周(0-7) 命令`\n• `30 2 1 * * /home/oracle/exportdata.sh`：每月 1 号 02:30；\n• `0 2 * * 1 /tmp/count.sh`：每周一 02:00；\n• `*/5 * * * *`：每 5 分钟。', '管理命令：`crontab -e` 编辑、`-l` 查看、`-r` 删除、`-u user` 指定用户。')
    ]
    cards = [
        {'id': f'fc{i}', 'cat': cat, 'ask': ask, 'back': back, 'tip': tip}
        for i, (cat, ask, back, tip) in enumerate(cards_raw, 1)
    ]

    data = {
        'id': 'linux-os',
        'version': 1,
        'meta': {
            'title': 'Linux 操作系统',
            'subtitle': f'华南农大三套期末真题全解析（共 {len(questions)} 题）· 第 1–10 章核心考点 + 速记卡',
            'heroTitle': 'Linux 操作系统 · 真题与命令自习室',
            'examNotice': '<b>数学与信息学院《Linux 操作系统》期末真题库（共 97 题）：</b>完整收录华南农大三套期末真题（最新版 A 卷 31 题、2020-2021 B 卷 28 题、2017-2018 B 卷 38 题），含 70 道单选、12 道必考简答、5 道 Shell 代码题与 10 道命令/Makefile/crontab 综合应用题（原手册个人冲刺规划已按作者要求移除）。',
            'examStrategyHtml': '<b>Linux 期末高分主线（三套真题规律总结）：</b><br>1. <b>选择题（20–30 分）</b>：高频覆盖软件分类、运行级别与目录、重定向/管道、权限数字与软硬链接、Shell 位置变量（`\\$@`/`\\$#`/`\\$?`）、gcc 选项、磁盘命名与 `systemd` PID=1。<br>2. <b>必考简答题（30–40 分）</b>：stand-alone vs xinetd（三套卷全考！）、软硬链接 5 大区别、VI 三模式切换图、Linux 系统体系结构、GDB 常用调试命令、动静态库区别。<br>3. <b>Shell 代码题（20 分）</b>：阅读 `case`/`for`/`while` 脚本写结果 + 编写统计/求和/批量处理脚本。<br>4. <b>综合应用题（30 分）</b>：10 条操作命令速写 + Makefile 与依赖关系图互转 + `crontab` 定时备份/日志清理任务设计。',
            'examSummaryLine': f'共收录 {len(questions)} 道华农真题（3 套完整试卷）与 {len(cards)} 张命令速记卡',
            'handbookUrl': './handbooks/linux-os.html',
            'handbookLabel': '📘 打开原版 Linux 第1–10章复习总手册',
            'types': ['单选题', '简答题', '代码题', '综合应用题'],
            'typeMeta': {
                '单选题': {'exam': '共 70 题 · 三套真题全量客观题', 'desc': '覆盖命令选项、目录结构、权限、Shell 变量、GCC/GDB、进程与磁盘命名'},
                '简答题': {'exam': '共 12 题 · 高频重复必背简答', 'desc': '涵盖软硬链接对比、stand-alone vs xinetd、VI 三模式、GDB 命令、动静态库与系统架构'},
                '代码题': {'exam': '共 5 题 · Shell 脚本阅读与编写', 'desc': '训练 case 分支、位置参数、循环统计与 awk/cut/sort/uniq 文本处理脚本'},
                '综合应用题': {'exam': '共 10 题 · 实战命令、Makefile 与 crontab 大题', 'desc': '含 10 小题命令集合、Makefile 与依赖层次图互转、定时备份与权限管理方案'}
            },
            'examOverview': [
                {'type': '单选题', 'countText': '70 题', 'exam': '命令与概念送分'},
                {'type': '简答题', 'countText': '12 题', 'exam': '高频原题重复考'},
                {'type': '代码题', 'countText': '5 题', 'exam': 'Shell 阅读与手写'},
                {'type': '综合应用题', 'countText': '10 题', 'exam': '命令/Makefile/cron'}
            ],
            'sourceFilters': [
                {'id': 'all', 'label': f'全部三套真题 ({len(questions)}题)'},
                {'id': 'paper:SCAU-LINUX-A-NEW', 'label': '最新版 A 卷 · 优先刷 (31题)'},
                {'id': 'paper:SCAU-LINUX-2021-B', 'label': '2020-2021 B 卷 (28题)'},
                {'id': 'paper:SCAU-LINUX-2018-B', 'label': '2017-2018 B 卷 (38题)'},
                {'id': 'example', 'label': '仅大题与简答'},
                {'id': 'wrong', 'label': '仅待巩固错题'}
            ],
            'examTemplates': [
                {
                    'id': 'lx-paper-new',
                    'badge': '最新版 A 卷 · 强烈推荐',
                    'title': '华农 Linux 期末真题（最新版 A 卷 · 31 题）',
                    'desc': '完整还原最新版 A 卷结构：20 单选 + 5 简答 + 3 代码题 + 3 综合应用题（满分 100 分）。',
                    'cardMin': 120,
                    'rules': [
                        {'paper': 'SCAU-LINUX-A-NEW', 'keepOrder': True}
                    ]
                },
                {
                    'id': 'lx-paper-2021',
                    'badge': '2020-2021 B 卷',
                    'title': '华农 Linux 2020-2021 期末 B 卷（28 题）',
                    'desc': '20 单选 + 3 简答 + 2 编程题 + 3 综合应用题，限时 120 分钟自测。',
                    'cardMin': 120,
                    'rules': [
                        {'paper': 'SCAU-LINUX-2021-B', 'keepOrder': True}
                    ]
                },
                {
                    'id': 'lx-paper-2018',
                    'badge': '2017-2018 B 卷',
                    'title': '华农 Linux 2017-2018 期末 B 卷（38 题）',
                    'desc': '30 单选 + 4 简答 + 4 综合应用题，覆盖经典常考命令与脚本题。',
                    'cardMin': 120,
                    'rules': [
                        {'paper': 'SCAU-LINUX-2018-B', 'keepOrder': True}
                    ]
                }
            ],
            'cardCategories': list(dict.fromkeys(c['cat'] for c in cards)),
            'tabLabels': {
                'types': '分题型题库',
                'examples': '高频大题母题',
                'subjective': '简答与代码',
                'cards': '命令速记卡',
                'chapters': '第1–10章要点'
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
            'examFormat': '闭卷笔试 120 分钟、满分 100 分（常规结构：选择题 20–30 分 + 简答题 30 分 + Shell 代码题 20 分 + 命令/Makefile/crontab 综合应用题 30 分）。',
            'scopeSummary': '面向数学与信息学院期末考纲整理的定制考点版，涵盖第 1–10 章核心知识点与三套华农历年真题共 97 题、24 张高频命令速记卡（原手册中的个人复习计划已移除）。',
            'tips': [
                {
                    'title': '三套真题重复率极高，先啃透最新版 A 卷与固定简答',
                    'tag': '数信同学经验',
                    'content': 'stand-alone 与 xinetd 对比在三套真题里全考了！软硬链接区别、VI 三模式、Makefile 与依赖关系图互转、crontab 定时备份任务都是绝对送分大题，务必亲手默写一遍。',
                    'author': 'violet（数学与信息学院）',
                    'date': '2026-12'
                }
            ],
            'contributors': ['violet（数学与信息学院）'],
            'updatedAt': '2026-12-27'
        }
    }

    (SUBJECTS_DIR / 'linux-os.json').write_text(
        json.dumps(data, ensure_ascii=False, indent=2), encoding='utf-8'
    )
    print(f'[OK] linux-os.json: {len(chapters)} ch, {len(questions)} Qs, {len(cards)} cards')
    return data


# ============================================================================
# 3. DATABASE PRINCIPLES (数据库原理)
# ============================================================================
def split_inline_options(opt_text: str):
    """Split 'A. xxx  B. yyy  C. zzz  D. www' into 4 clean option strings."""
    s = opt_text.replace('\u00a0', ' ').replace('\n', ' ')
    parts = re.split(r'(?:^|\s)([A-D])\s*[.．、]\s*', s)
    # parts looks like ['', 'A', 'optA', 'B', 'optB', ...]
    opts = []
    i = 1
    while i + 1 < len(parts):
        val = re.sub(r'\s+', ' ', parts[i + 1]).strip()
        opts.append(val)
        i += 2
    return opts


def build_database_principles(input_dir: pathlib.Path):
    raw_html = (input_dir / 'db.html').read_text(encoding='utf-8')
    soup = BeautifulSoup(raw_html, 'lxml')

    # --- A. Copy clean standalone HTML handbook (no personal study plan present) ---
    HANDBOOKS_DIR.mkdir(parents=True, exist_ok=True)
    (HANDBOOKS_DIR / 'database-principles.html').write_text(raw_html, encoding='utf-8')

    # --- B. 9 Chapters (第1–8、11章) ---
    ch_defs = [
        (0, '第1章', '绪论', '数据/DB/DBMS/DBS 概念、数据管理三阶段、数据模型三要素与三级模式两级映像（逻辑独立性与物理独立性）。',
         ['数据模型三要素：数据结构、数据操作、数据约束', '三级模式：外模式（用户模式）、模式（逻辑模式）、内模式（物理模式）', '两级映像：外模式/模式映像保证逻辑独立性；模式/内模式映像保证物理独立性'],
         ['常考因果反转陷阱：内模式变化时改“模式/内模式映像”使逻辑模式不变（物理独立性），而非逻辑模式变使物理模式不变']),
        (1, '第2章', '关系数据库', '关系模型三要素、域/笛卡尔积/关系/元组/属性、候选码/主码/外码、三大完整性约束与关系代数（选择/投影/连接/除）。',
         ['超码、候选码（最小超码）、主码、主属性与非主属性、外码定义', '实体完整性（主属性非空）、参照完整性（外码为空或等于被参照主码）、用户自定义完整性', '五种基本关系代数运算：$\\cup, -, \\times, \\sigma, \\pi$；组合运算：$\\cap, \\bowtie, \\div$'],
         ['除法运算 $R \\div S$ 表示“查询选修了全部课程的学生”类全称量词问题，与 SQL 双重 `NOT EXISTS` 对应']),
        (2, '第3章', '结构化查询语言（SQL）', 'DDL 建表改表建视图、单表与多表连接查询、聚集函数与 GROUP BY / HAVING、嵌套子查询（IN/EXISTS/ALL/ANY）与 DML 增删改。',
         ['`SELECT ... FROM ... WHERE ... GROUP BY ... HAVING ... ORDER BY ...` 执行顺序与聚集函数规则', '`IN` 等价于 `=SOME` / `=ANY`；`EXISTS` 相关子查询实现“全部/没有”逻辑', '视图仅保存定义不存数据，查询时动态生成；`INSERT/UPDATE/DELETE` 语法'],
         ['`WHERE` 子句中不能使用聚集函数（如 `COUNT/AVG`），分组筛选必须写在 `HAVING` 中']),
        (3, '第4章', '数据库完整性', '实体完整性（PRIMARY KEY）、参照完整性（FOREIGN KEY 与违约处理 NO ACTION / CASCADE / SET NULL）及用户自定义完整性（NOT NULL / UNIQUE / CHECK）。',
         ['列级与表级 `PRIMARY KEY` 定义（复合主码必须用表级约束）', '`FOREIGN KEY (...) REFERENCES ... ON DELETE/UPDATE CASCADE | SET NULL | NO ACTION`', '用户自定义完整性：`NOT NULL`、`UNIQUE`、`CHECK` 与 `DEFAULT`'],
         ['参照完整性违约的 4 种触发操作：子表插入/修改外码、主表删除/修改主码']),
        (4, '第5章', '数据库安全与保护', '自主存取控制（DAC）与强制存取控制（MAC）、SQL 授权与收回（GRANT / REVOKE / WITH GRANT OPTION / CASCADE）、视图与审计。',
         ['标准授权语法：`GRANT <权限> ON <对象> TO <用户> [WITH GRANT OPTION]`', '标准收回语法：`REVOKE <权限> ON <对象> FROM <用户> [CASCADE | RESTRICT]`', '用户标识鉴别、自主/强制存取控制、角色（ROLE）、视图保护与审计跟踪'],
         ['`GRANT` 语序易混：先 `ON 表名`，后 `TO 用户名`；级联收回用 `CASCADE`']),
        (5, '第6章', '数据库设计', '数据库设计 5 个阶段（需求分析→概念结构设计→逻辑结构设计→物理结构设计→实施与维护）、E-R 图绘制及 E-R 转关系模式规则。',
         ['概念结构设计产出 E-R 图；逻辑结构设计将 E-R 图转为关系模式', '1:1 联系可并入任一端或独立建表；1:n 联系将 1 端主码并入 n 端作外码（主码为 n 端主码）', 'm:n 联系必须独立转为关系模式，主码为两端主码组合'],
         ['多实体联系（三元联系）与弱实体集转换时注意主码构成与外码标注']),
        (6, '第7章', '关系数据库规范化理论', '函数依赖、阿姆斯特朗公理系统、属性闭包与候选码求解、极小覆盖、1NF/2NF/3NF/BCNF 判定及无损分解与保持函数依赖的 3NF/BCNF 分解算法。',
         ['求候选码四类属性法（L/R/LR/N 类：N 类和 L 类必在候选码中）', '1NF→2NF（消非主属性对码的部分依赖）→3NF（消非主属性对码的传递依赖）→BCNF（消所有决定因素不含超码的依赖）', '二元分解无损充要条件：$R_1 \\cap R_2 \\to (R_1 - R_2)$ 或 $R_1 \\cap R_2 \\to (R_2 - R_1)$'],
         ['3NF 分解可同时保证无损连接与保持函数依赖；BCNF 分解保证无损连接，但不一定保持函数依赖']),
        (7, '第8章', '数据库编程', 'MySQL 流程控制与变量、存储过程与存储函数（IN/OUT/INOUT 参数）、触发器（BEFORE/AFTER INSERT/UPDATE/DELETE）与嵌入式 SQL / 游标 / JDBC。',
         ['存储过程支持 `IN`、`OUT`、`INOUT` 参数，用 `CALL` 调用；存储函数仅支持输入参数且必有 `RETURN`', '触发器依附于表，由 `INSERT/UPDATE/DELETE` 事件在 `BEFORE` 或 `AFTER` 自动触发，可用 `NEW`/`OLD` 引用行', '嵌入式 SQL 通过游标（Cursor）协调面向集合与主语言面向记录的阻抗失配，`SQLSTATE=00000` 表示成功'],
         ['区分触发器行级 `FOR EACH ROW` 与语句级触发，级联删除在有外码约束时常需 `BEFORE DELETE`']),
        (8, '第11章', '事务处理技术', '事务 ACID 特性、并发三大不一致（丢失修改/不可重复读/读脏数据）、封锁协议（一级/二级/三级与两段锁 2PL）、冲突可串行化与基于日志的故障恢复（UNDO/REDO）。',
         ['事务 ACID：原子性(Atomicity)、一致性(Consistency)、隔离性(Isolation)、持久性(Durability)', '排他锁(X)与共享锁(S)相容矩阵；遵守两段锁协议（2PL）是可串行化调度的充分条件（非必要，仍可能死锁）', '故障恢复三类日志策略：事务故障（逆向 UNDO）、系统故障（正向扫描分 UNDO/REDO 队列，先 REDO 后 UNDO）、介质故障（重装后备+REDO）'],
         ['判断调度是否冲突可串行化：画优先图（前驱图），有环则非冲突可串行化，无环则可串行化且拓扑序即等价串行序'])
    ]

    chapters = [
        {'ch': idx, 'code': code, 'title': title, 'summary': summary, 'focus': focus, 'difficult': diff}
        for idx, code, title, summary, focus, diff in ch_defs
    ]

    questions = []
    sec_to_ch = {'ch1': 0, 'ch2': 1, 'ch34': 2, 'ch56': 5, 'ch7': 6, 'ch8': 7, 'ch11': 8}

    # --- C. Extract in-chapter .q-block questions (19) ---
    qb_idx = 0
    for qb in soup.select('section.chapter-card:not(.ex-card-wrap) .q-block'):
        qb_idx += 1
        sec = qb.find_parent('section')
        sid = sec.get('id', 'ch1') if sec else 'ch1'
        ch_idx = sec_to_ch.get(sid, 0)

        t_el = qb.select_one('.q-title')
        o_el = qb.select_one('.q-options')
        a_el = qb.select_one('.q-ans')
        sql_els = qb.select('.sql-block')

        title_txt = node_to_text(t_el) if t_el else ''
        # Refine chapter for ch34 (ch3 vs ch4) and ch56 (ch5 vs ch6)
        if sid == 'ch34' and any(k in title_txt for k in ('完整性', '创建 section 表', 'CHECK', 'FOREIGN KEY')):
            ch_idx = 3
        if sid == 'ch56' and any(k in title_txt for k in ('授权', 'GRANT', 'REVOKE', '安全')):
            ch_idx = 4

        ch_code = chapters[ch_idx]['code']
        clean_title = re.sub(r'^\d+\s*[.．、]\s*', '', title_txt).strip()

        if o_el:
            opts = split_inline_options(o_el.get_text(' '))
            ans_txt = node_to_text(a_el) if a_el else ''
            m_ans = re.search(r'选\s*([A-D])', ans_txt)
            letter = m_ans.group(1) if m_ans else 'A'
            questions.append({
                'id': f'db-zt-{qb_idx}',
                'ch': ch_idx,
                'chCode': ch_code,
                'paper': 'DB-ZHENTI',
                'paperLabel': '真题与核心例题',
                'origType': '单项选择题',
                't': '单选题',
                'n': qb_idx,
                'w': 2,
                'q': clean_text_safe(clean_title),
                'o': [clean_text_safe(x) for x in opts],
                'a': [letter],
                'ans': clean_text_safe(ans_txt or f'正确答案为 {letter}。'),
                'key': f'{ch_code}高频真题考点'
            })
        elif '判断题' in clean_title:
            ans_txt = node_to_text(a_el) if a_el else ''
            is_wrong = any(k in ans_txt for k in ('×', '错', '错误'))
            val = '错' if is_wrong else '对'
            questions.append({
                'id': f'db-zt-{qb_idx}',
                'ch': ch_idx,
                'chCode': ch_code,
                'paper': 'DB-ZHENTI',
                'paperLabel': '真题与核心例题',
                'origType': '判断题',
                't': '判断题',
                'n': qb_idx,
                'w': 2,
                'q': clean_text_safe(clean_title),
                'o': [],
                'a': [val],
                'ans': clean_text_safe(ans_txt),
                'key': f'{ch_code}高频判断排雷'
            })
        else:
            # SQL / Design / Trigger / Embedded SQL big question
            # Include any sibling list/note before sql-block in question stem
            stem_parts = [clean_title]
            for child in qb.children:
                if not getattr(child, 'name', None):
                    continue
                cls = child.get('class') or []
                if any(c in cls for c in ('q-title', 'q-options', 'q-ans', 'sql-block')):
                    continue
                txt = node_to_text(child)
                if txt:
                    stem_parts.append(txt)
            # If ch34 SQL calc items (6..10), add schema context
            if sid == 'ch34' and any(k in clean_title for k in ('顾客', '商品', 'Product')):
                stem_parts.insert(0, '【背景模式】Customer(cid, cname, city), Product(pid, pname, price), Orders(oid, cid, pid, qty)')
            ans_parts = []
            for sb in sql_els:
                ans_parts.append(f'```sql\n{sb.get_text().strip()}\n```')
            if a_el:
                ans_parts.append(node_to_text(a_el))
            full_ans = '\n'.join(p for p in ans_parts if p).strip() or '参考教材标准 SQL / 设计答案。'
            q_type = 'SQL与设计大题' if (sql_els or any(k in clean_title for k in ('查询', '创建', '授权', '打八折', '触发器'))) else '简答与推导题'
            questions.append({
                'id': f'db-zt-{qb_idx}',
                'ch': ch_idx,
                'chCode': ch_code,
                'paper': 'DB-ZHENTI',
                'paperLabel': '真题与核心例题',
                'origType': q_type,
                't': q_type,
                'n': qb_idx,
                'w': 8,
                'ex': True,
                'q': clean_text_safe('\n'.join(stem_parts)),
                'o': [],
                'a': [],
                'ans': clean_text_safe(full_ans),
                'key': f'{ch_code}真题核心大题'
            })

    # --- D. Extract worked .ex-card exam problems from ch7 & ch11 ---
    ec_idx = 0
    for ec in soup.select('section.chapter-card:not(.ex-card-wrap) .ex-card'):
        hd = ec.select_one('.ex-header')
        hd_txt = hd.get_text(' ', strip=True) if hd else ''
        if '例题' not in hd_txt:
            continue
        ec_idx += 1
        sec = ec.find_parent('section')
        sid = sec.get('id', 'ch7') if sec else 'ch7'
        ch_idx = sec_to_ch.get(sid, 6)
        ch_code = chapters[ch_idx]['code']
        full_txt = node_to_text(ec)
        subs = [node_to_text(x) for x in ec.select('.ex-sub')]
        q_stem = hd_txt + ('\n' + '\n'.join(subs) if subs else '')
        questions.append({
            'id': f'db-case-{ec_idx}',
            'ch': ch_idx,
            'chCode': ch_code,
            'paper': 'DB-ZHENTI',
            'paperLabel': '真题完整演练',
            'origType': '真题综合大题',
            't': '简答与推导题',
            'n': ec_idx,
            'w': 10,
            'ex': True,
            'q': clean_text_safe(q_stem),
            'o': [],
            'a': [],
            'ans': clean_text_safe(full_txt),
            'key': f'{ch_code}期末压轴真题演练'
        })

    # --- E. Extract 68 end-of-chapter textbook exercises (ex-ch1..ex-ch11) ---
    ex_sec_map = {
        'ex-ch1': 0, 'ex-ch2': 1, 'ex-ch3': 2, 'ex-ch4': 3,
        'ex-ch5': 4, 'ex-ch6': 5, 'ex-ch7': 6, 'ex-ch8': 7, 'ex-ch11': 8
    }
    for sec in soup.select('section.ex-card-wrap'):
        sid = sec.get('id', '')
        if sid not in ex_sec_map:
            continue
        ch_idx = ex_sec_map[sid]
        ch_code = chapters[ch_idx]['code']
        children = [el for el in sec.children if getattr(el, 'name', None)]
        local_n = 0
        i = 0
        while i < len(children):
            el = children[i]
            cls = el.get('class') or []
            if 'ex-q-box' in cls:
                local_n += 1
                q_txt = node_to_text(el)
                q_txt = re.sub(r'^\d+\s*[.．、]\s*', '', q_txt).strip()
                ans_parts = []
                j = i + 1
                while j < len(children) and 'ex-q-box' not in (children[j].get('class') or []):
                    if 'ex-ans-box' in (children[j].get('class') or []):
                        ans_parts.append(node_to_text(children[j]))
                    j += 1
                ans_txt = '\n\n'.join(ans_parts).strip() or '详见教材课后参考答案。'
                is_sql_design = ch_idx in (2, 3, 4, 5, 7) and any(
                    k in q_txt or k in ans_txt for k in ('SQL', 'SELECT', 'CREATE', 'GRANT', 'E-R', '关系模式', '触发器', '存储过程')
                )
                q_type = 'SQL与设计大题' if is_sql_design else '简答与推导题'
                questions.append({
                    'id': f'db-ex-{sid.replace("ex-", "")}-{local_n}',
                    'ch': ch_idx,
                    'chCode': ch_code,
                    'paper': 'DB-EXERCISES',
                    'paperLabel': '教材课后习题',
                    'origType': '课后习题',
                    't': q_type,
                    'n': local_n,
                    'w': 8 if is_sql_design else 6,
                    'q': clean_text_safe(q_txt),
                    'o': [],
                    'a': [],
                    'ans': clean_text_safe(ans_txt),
                    'key': f'{ch_code}教材课后重点习题'
                })
                i = j
            else:
                i += 1

    # --- F. Add 16 high-yield objective drill questions (covering all 9 chapters' tested traps) ---
    obj_drills = [
        (0, '单选题', '当数据库的物理存储结构（内模式）发生改变时，可以通过修改（ ），使逻辑模式和应用程序保持不变，这称为物理数据独立性。',
         ['外模式/模式映像', '模式/内模式映像', '外模式/内模式映像', '概念模式本身'], ['B'],
         '解析：选 B。模式/内模式映像定义逻辑模式与内模式的对应关系，修改该映像即可保证物理独立性；修改外模式/模式映像保证逻辑独立性。',
         '三级模式与两级映像'),
        (1, '单选题', '关系代数中，从两个关系的笛卡尔积中选取满足属性间一定条件的元组，该运算是（ ）。',
         ['投影（π）', '选择（σ）', '连接（⋈）', '除（÷）'], ['C'],
         '解析：选 C。θ 连接定义为从 R×S 中选取满足连接条件 A θ B 的元组；投影选列、选择选行、除用于全称量词查询。',
         '关系代数专门运算'),
        (1, '判断题', '关系模型中的候选码可以包含多余属性，只要能唯一标识元组即可。（ ）',
         [], ['错'],
         '解析：错误。能唯一标识元组的属性组叫超码（Superkey），候选码是“最小超码”，其任何真子集都不能唯一标识元组。',
         '超码与候选码区分'),
        (1, '单选题', '若关系 R 的某属性组是主码，则主码中的任何属性均不能为空值，这一规则称为（ ）。',
         ['参照完整性', '实体完整性', '用户自定义完整性', '域完整性'], ['B'],
         '解析：选 B。实体完整性规定基本关系的主属性不能取空值（NULL），保证每个实体都可唯一标识。',
         '关系模型三大完整性'),
        (2, '单选题', '在 SQL 查询中，若要对 GROUP BY 分组后的统计结果（如 AVG(grade) > 80）进行筛选，应使用的子句是（ ）。',
         ['WHERE', 'HAVING', 'ORDER BY', 'DISTINCT'], ['B'],
         '解析：选 B。WHERE 在分组前过滤元组且不能直接包含聚集函数；HAVING 在 GROUP BY 分组之后对分组结果进行条件筛选。',
         'WHERE 与 HAVING 区别'),
        (2, '判断题', 'SQL 中聚合函数 COUNT(*) 会忽略包含 NULL 值的行，与 COUNT(列名) 结果完全相同。（ ）',
         [], ['错'],
         '解析：错误。COUNT(*) 统计所有元组行数（包含 NULL）；COUNT(列名) 只统计该列非 NULL 值的个数。',
         'SQL 聚集函数 NULL 规则'),
        (3, '单选题', '当被参照表（主表）删除某条记录时，希望参照表（子表）中对应的外码记录也自动一并删除，应在定义外码时指定（ ）。',
         ['ON DELETE NO ACTION', 'ON DELETE SET NULL', 'ON DELETE CASCADE', 'ON DELETE RESTRICT'], ['C'],
         '解析：选 C。ON DELETE CASCADE 表示级联删除；SET NULL 将子表外码置空；NO ACTION / RESTRICT 拒绝违约删除。',
         '参照完整性违约处理'),
        (4, '单选题', '在 SQL 中，若要收回用户 U1 对表 Student 的查询权限，且同时级联收回 U1 转授给其他用户的该权限，正确语句是（ ）。',
         ['REVOKE SELECT ON Student FROM U1 CASCADE;', 'REVOKE SELECT FROM U1 ON Student CASCADE;', 'DELETE SELECT ON Student FROM U1;', 'REVOKE SELECT ON Student TO U1 RESTRICT;'], ['A'],
         '解析：选 A。标准 REVOKE 语序为 `REVOKE <权限> ON <对象> FROM <用户> [CASCADE | RESTRICT]`。',
         'SQL 权限收回语法'),
        (5, '单选题', '在将 E-R 图转换为关系模式时，两个实体之间的 m:n（多对多）联系应（ ）。',
         ['将任意一端主码加入另一端作为外码', '必须单独转换为一个独立的关系模式，主码为两端实体主码的组合', '合并为一个大关系模式', '无需处理直接忽略'], ['B'],
         '解析：选 B。m:n 联系必须独立建表，属性包含两端主码及联系自身属性，主码为两端主码之和。',
         'E-R 图转关系模式'),
        (6, '单选题', '如果关系模式 R 属于 2NF，且不存在非主属性对任何候选码的传递函数依赖，则 R 至少属于（ ）。',
         ['1NF', '2NF', '3NF', 'BCNF'], ['C'],
         '解析：选 C。3NF 的核心定义即在 2NF 基础上消除了非主属性对码的传递函数依赖；若所有非平凡依赖的决定因素均包含码则为 BCNF。',
         '范式层级判定'),
        (6, '判断题', '任何一个关系模式都可以分解为既具有无损连接性又保持函数依赖的 BCNF 模式集。（ ）',
         [], ['错'],
         '解析：错误。分解到 3NF 可以同时保证无损连接与保持函数依赖；但分解到 BCNF 只能保证无损连接，不一定能保持全部函数依赖。',
         '3NF 与 BCNF 分解性质'),
        (6, '单选题', '关系模式 $R(A, B, C)$ 分解为 $R_1(A, B)$ 和 $R_2(B, C)$，该分解具有无损连接性的充要条件是（ ）。',
         ['$A \\to B$ 或 $C \\to B$', '$B \\to A$ 或 $B \\to C$', '$A \\to C$', '$B$ 是 $R$ 的非主属性'], ['B'],
         '解析：选 B。一分为二的无损分解充要条件为公共属性 $R_1 \\cap R_2 = B$ 函数决定 $R_1 - R_2 = A$ 或 $R_2 - R_1 = C$，即 $B \\to A$ 或 $B \\to C$。',
         '二元无损分解判定'),
        (7, '单选题', '在 MySQL 触发器中，对于 UPDATE 触发事件，引用修改前旧行数据与修改后新行数据的关键字分别是（ ）。',
         ['BEFORE 和 AFTER', 'PRE 和 POST', 'OLD 和 NEW', 'IN 和 OUT'], ['C'],
         '解析：选 C。INSERT 中仅有 NEW，DELETE 中仅有 OLD，UPDATE 中同时提供 OLD（更新前）和 NEW（更新后）。',
         '触发器 OLD/NEW 引用'),
        (8, '单选题', '事务的 ACID 特性中，保证一个事务内部的操作要么全部完成、要么全部不做的是（ ）。',
         ['原子性（Atomicity）', '一致性（Consistency）', '隔离性（Isolation）', '持久性（Durability）'], ['A'],
         '解析：选 A。原子性由恢复子系统保证；隔离性由并发控制子系统保证；持久性指提交后修改永久生效。',
         '事务 ACID 特性'),
        (8, '单选题', '事务 T1 读取了事务 T2 修改但尚未提交的数据，随后 T2 回滚撤销了修改，导致 T1 读到无效数据，这种并发不一致现象称为（ ）。',
         ['丢失修改', '不可重复读', '读“脏”数据', '幻读'], ['C'],
         '解析：选 C。读取未提交（随后回滚）数据属于读“脏”数据；二级封锁协议可防止丢失修改和读脏数据，三级封锁协议还可防止不可重复读。',
         '并发三大不一致'),
        (8, '判断题', '遵守两段锁协议（2PL）的并发调度一定是可串行化的，因此也一定不会发生死锁。（ ）',
         [], ['错'],
         '解析：错误。两段锁协议（2PL）是可串行化调度的充分条件（非必要条件），但遵守 2PL 仍然可能发生死锁（两事务互相等待对方持有的锁）。',
         '两段锁协议与死锁')
    ]
    for idx, (ch_idx, q_type, q_txt, opts, ans_arr, explain, key_txt) in enumerate(obj_drills, 1):
        questions.append({
            'id': f'db-drill-{idx}',
            'ch': ch_idx,
            'chCode': chapters[ch_idx]['code'],
            'paper': 'DB-DRILL',
            'paperLabel': '高频客观精选',
            'origType': q_type,
            't': q_type,
            'n': idx,
            'w': 2,
            'q': q_txt,
            'o': opts,
            'a': ans_arr,
            'ans': explain,
            'key': key_txt
        })

    # --- G. Curated Examples ---
    ex_candidates = [q for q in questions if q.get('ex')][:10]
    examples = []
    for i, eq in enumerate(ex_candidates, 1):
        first_line = eq['q'].split('\n')[0][:46]
        examples.append({
            'id': f'db-ex{i}',
            'kind': f'高频真题母题 · {eq["chCode"]}',
            'score': f'{eq["w"]} 分',
            'source': eq['paperLabel'],
            'linkId': eq['id'],
            'title': first_line,
            'teacherKeys': eq['key'],
            'subQ': eq['q'][:260],
            'ans': eq['ans'][:400]
        })

    # --- H. High-yield Flashcards (28 cards) ---
    cards_raw = [
        ('基础与模型', '数据模型的三要素', '1. **数据结构**（静态特征）；\n2. **数据操作**（动态特征，如增删改查）；\n3. **数据完整性约束**（正确性与相容性规则）。', '试卷高频单选原题，切勿选成“数据存储结构”！'),
        ('基础与模型', '数据库三级模式与两级映像', '三级模式：外模式（用户模式）— 模式（逻辑模式）— 内模式（物理模式）。\n• 外模式/模式映像 → 保证**逻辑独立性**（模式变、程序不变）；\n• 模式/内模式映像 → 保证**物理独立性**（内模式变、逻辑模式不变）。', '一个数据库只有一个模式和一个内模式，但可以有多个外模式。'),
        ('关系代数', '关系代数的 5 种基本运算与组合运算', '5 种基本运算：并($\\cup$)、差($-$)、笛卡尔积($\\times$)、选择($\\sigma$，选行)、投影($\\pi$，选列)。\n组合运算：交($R\\cap S = R-(R-S)$)、连接($\\bowtie$)、除($\\div$)。', '自然连接自动按同名属性等值连接并去掉重复列。'),
        ('关系代数', '关系模型三大完整性约束', '1. **实体完整性**：主属性不能取空值（NULL）；\n2. **参照完整性**：外码要么为空，要么等于被参照关系某元组的主码值；\n3. **用户自定义完整性**：针对具体应用语义的约束（如性别、成绩范围）。', '完整性保证数据的正确性与相容性；安全性防止非法访问。'),
        ('SQL与约束', 'SQL SELECT 完整执行顺序', '`FROM` → `WHERE`（行过滤）→ `GROUP BY`（分组）→ `HAVING`（组过滤）→ `SELECT`（投影/去重）→ `ORDER BY`（排序）。', '因此 `WHERE` 不能用聚集函数，`HAVING` 才能用 `COUNT/AVG/SUM`！'),
        ('SQL与约束', 'SQL 嵌套查询：IN / SOME / ALL / EXISTS', '• `IN` 等价于 `=SOME`（或 `=ANY`）；`NOT IN` 等价于 `<>ALL`；\n• `EXISTS` 只返回真假，双重 `NOT EXISTS` 可实现“选修了全部课程”类全称量词查询。', '视图只保存定义，查询时动态生成数据。'),
        ('SQL与约束', '参照完整性外码违约处理策略', '定义 `FOREIGN KEY (x) REFERENCES T(y)` 后可跟：\n• `NO ACTION` / `RESTRICT`：拒绝违约操作（默认）；\n• `CASCADE`：级联删除或级联更新；\n• `SET NULL`：将子表外码置空。', '常与建表 DDL 结合考查！'),
        ('安全与设计', 'SQL 授权与收回标准语句', '授权：`GRANT <权限> ON <表/视图> TO <用户> [WITH GRANT OPTION];`\n收回：`REVOKE <权限> ON <表/视图> FROM <用户> [CASCADE | RESTRICT];`', '先 `ON 对象`，再 `TO/FROM 用户`，语序别写反！'),
        ('安全与设计', '数据库设计的 5 个阶段（必背顺序）', '1. 需求分析（数据流图、数据字典）→\n2. 概念结构设计（**E-R 模型**）→\n3. 逻辑结构设计（**E-R 转关系模式**、规范化）→\n4. 物理结构设计（存取方法、索引、存储结构）→\n5. 数据库实施与运行维护。', '考频极高：E-R 图在概念设计产出，在逻辑设计转换为关系模式。'),
        ('安全与设计', 'E-R 图转换为关系模式规则', '• 实体 → 独立关系，实体码即主码；\n• 1:1 联系 → 可合并到任一端或独立建表；\n• 1:n 联系 → 将 1 端主码并入 n 端作外码，主码为 n 端主码；\n• m:n 联系 → 必须独立建表，主码为两端主码组合。', '联系自身的属性跟随联系所在的关系模式。'),
        ('规范化理论', '阿姆斯特朗公理系统（3 基本 + 3 推论）', '基本公理：自反律($Y\\subseteq X \\Rightarrow X\\to Y$)、增广律($X\\to Y \\Rightarrow XZ\\to YZ$)、传递律($X\\to Y, Y\\to Z \\Rightarrow X\\to Z$)。\n推论：合并律、分解律、伪传递律。', '常考证明题（如用基本公理证分解律/合并律）！'),
        ('规范化理论', '1NF / 2NF / 3NF / BCNF 判定标准', '• **1NF**：所有属性均为不可再分的原子值；\n• **2NF**：1NF + 消除非主属性对码的**部分依赖**；\n• **3NF**：2NF + 消除非主属性对码的**传递依赖**（等价：每个非平凡 $X\\to A$ 中 $X$ 是超码或 $A$ 是主属性）；\n• **BCNF**：每个非平凡 $X\\to Y$ 的决定因素 $X$ 都是超码。', '若候选码均为单属性，则 1NF 自动满足 2NF。'),
        ('规范化理论', '求候选码与无损分解充要条件', '求候选码：N 类（未出现）与 L 类（仅左部出现）必属候选码；先求 $(N\\cup L)^+$，若已覆盖全部属性则唯一候选码，否则再与 LR 类组合测试。\n二元分解 $\\langle R_1, R_2 \\rangle$ 无损 $\\iff R_1\\cap R_2 \\to (R_1-R_2)$ 或 $R_1\\cap R_2 \\to (R_2-R_1)$。', '分解到 3NF 可同时无损且保持依赖；BCNF 保证无损但不一定保持依赖。'),
        ('编程与事务', '存储过程、存储函数与触发器对比', '• 存储过程：支持 `IN/OUT/INOUT`，用 `CALL` 调用；\n• 存储函数：仅支持输入参数，必有 `RETURN`，可在 SQL 表达式中调用；\n• 触发器：由 `INSERT/UPDATE/DELETE` 在 `BEFORE/AFTER` 自动触发，使用 `NEW`/`OLD` 访问行。', '嵌入式 SQL 用游标（Cursor）解决集合 vs 记录阻抗失配。'),
        ('编程与事务', '事务 ACID 特性', '• **A 原子性**：要么全做要么全不做；\n• **C 一致性**：事务前后数据库保持一致状态；\n• **I 隔离性**：并发事务互不干扰；\n• **D 持久性**：提交后修改永久保存。', '原子性与持久性靠日志恢复实现，隔离性靠并发控制（封锁）实现。'),
        ('编程与事务', '并发三大不一致与三级封锁协议', '三大不一致：丢失修改、读“脏”数据、不可重复读。\n• 一级封锁：写前加 X 锁至结束（防丢失修改）；\n• 二级封锁：一级 + 读前加 S 锁读完即放（再防读脏数据）；\n• 三级封锁：一级 + 读前加 S 锁至结束（再防不可重复读）。', 'S 锁与 S 锁相容；X 锁与任何锁互斥。'),
        ('编程与事务', '两段锁协议（2PL）与冲突可串行化', '2PL：所有加锁操作必须在第一个解锁操作之前（扩展阶段 + 收缩阶段）。\n• 遵守 2PL $\\implies$ 调度必为冲突可串行化（充分非必要），但仍可能死锁；\n• 判冲突可串行化：画优先图（读-写、写-读、写-写冲突连有向边），无环即可串行化。', '大题必考：画优先图并写出等价串行调度序列！'),
        ('编程与事务', '基于日志的故障恢复（UNDO 与 REDO）', '• **事务故障**：逆向扫描日志做 `UNDO`；\n• **系统故障（含检查点）**：正向扫描确定故障时已提交事务入 `REDO` 队列、未提交事务入 `UNDO` 队列 → 对 REDO 正向重做、对 UNDO 逆向撤销；\n• **介质故障**：装入最新后备副本 + 重做已提交事务（REDO）。', '遵循“先写日志原则（WAL）”：日志记录必须在数据写入磁盘前落盘。')
    ]
    cards = [
        {'id': f'fc{i}', 'cat': cat, 'ask': ask, 'back': back, 'tip': tip}
        for i, (cat, ask, back, tip) in enumerate(cards_raw, 1)
    ]

    data = {
        'id': 'database-principles',
        'version': 1,
        'meta': {
            'title': '数据库原理',
            'subtitle': f'第 1–8、11 章全书核心真题 + 课后习题共 {len(questions)} 题 · SQL / E-R / 规范化 / 事务恢复',
            'heroTitle': '数据库原理 · 考点与 SQL 刷题自习室',
            'examNotice': f'<b>数学与信息学院《数据库原理》考点定制题库（共 {len(questions)} 题）：</b>完整覆盖第 1–8、11 章考纲（第 9、10 章不考已剔除），包含真题单选/判断/SQL/规范化/日志恢复大题、16 道高频客观精选与 68 道教材课后习题全解析，并附全书知识点汇总原版手册。',
            'examStrategyHtml': '<b>数据库原理期末高分主线（第 1–8、11 章）：</b><br>1. <b>客观题稳拿（25–30 分）</b>：数据模型三要素、三级模式两级映像、关系三大完整性、SQL `IN/HAVING`/视图、`GRANT/REVOKE` 语序、E-R 转换阶段、范式等级与 ACID/2PL。<br>2. <b>SQL 查询与 DDL 大题（20–25 分）</b>：多表连接、分组聚合 `GROUP BY + HAVING`、嵌套子查询 `NOT EXISTS`、`CREATE TABLE` 主外码与级联约束。<br>3. <b>E-R 图与逻辑设计（15 分）</b>：画 E-R 图标明联系基数（1:1/1:n/m:n），严格按规则转为关系模式并标出主码与外码。<br>4. <b>规范化与模式分解（15 分）</b>：求属性闭包与候选码、判范式（1NF/2NF/3NF/BCNF）、极小覆盖与无损/保持依赖 3NF 分解。<br>5. <b>事务与恢复（10–15 分）</b>：画冲突优先图判可串行化、检查点日志确定 UNDO/REDO 队列。',
            'examSummaryLine': f'共收录 {len(questions)} 题（单选/判断/SQL设计/推导习题）与 {len(cards)} 张核心速记卡',
            'handbookUrl': './handbooks/database-principles.html',
            'handbookLabel': '📘 打开原版《数据库原理》全书知识点汇总手册',
            'types': ['单选题', '判断题', 'SQL与设计大题', '简答与推导题'],
            'typeMeta': {
                '单选题': {'exam': '高频真题与客观精选 · 概念与 SQL 语法秒杀', 'desc': '覆盖三级模式、关系代数、SQL 子句、外码级联、授权语序、范式与事务并发'},
                '判断题': {'exam': '概念排雷 · 区分易混术语与定理条件', 'desc': '精准排雷完整性 vs 隔离性、超码 vs 候选码、COUNT(*) 与 NULL、BCNF 保持依赖及 2PL 死锁'},
                'SQL与设计大题': {'exam': 'SQL 增删改查、建表约束、授权、E-R 转换与触发器', 'desc': '含试卷真实 SQL 计算题、建表完整性约束、存储过程/触发器与教材课后设计题'},
                '简答与推导题': {'exam': '概念简答、阿姆斯特朗推导、模式分解与日志恢复', 'desc': '含真题压轴大题演练与全 9 章教材课后习题完整参考答案'}
            },
            'examOverview': [
                {'type': '单选题', 'countText': f'{sum(1 for q in questions if q["t"]=="单选题")} 题', 'exam': '概念与语法辨析'},
                {'type': '判断题', 'countText': f'{sum(1 for q in questions if q["t"]=="判断题")} 题', 'exam': '易错定理排雷'},
                {'type': 'SQL与设计大题', 'countText': f'{sum(1 for q in questions if q["t"]=="SQL与设计大题")} 题', 'exam': 'SQL/E-R/触发器'},
                {'type': '简答与推导题', 'countText': f'{sum(1 for q in questions if q["t"]=="简答与推导题")} 题', 'exam': '范式分解/恢复/习题'}
            ],
            'sourceFilters': [
                {'id': 'all', 'label': f'全部题库 ({len(questions)}题)'},
                {'id': 'paper:DB-ZHENTI', 'label': '试卷真题与完整演练'},
                {'id': 'paper:DB-DRILL', 'label': '高频客观精选 (16题)'},
                {'id': 'paper:DB-EXERCISES', 'label': '教材课后习题 (68题)'},
                {'id': 'example', 'label': '仅真题必考大题'},
                {'id': 'wrong', 'label': '仅待巩固错题'}
            ],
            'examTemplates': [
                {
                    'id': 'db-scau-sim',
                    'badge': '期末全真结构 · 强烈推荐',
                    'title': '《数据库原理》期末闭卷全真模拟（100 分）',
                    'desc': '模拟期末真实卷面：12 单选(24分) + 6 判断(12分) + 4 道 SQL/设计大题(32分) + 4 道规范化/事务推导大题(32分)。',
                    'cardMin': 120,
                    'rules': [
                        {'type': '单选题', 'count': 12, 'weight': 2},
                        {'type': '判断题', 'count': 6, 'weight': 2},
                        {'type': 'SQL与设计大题', 'count': 4, 'weight': 8},
                        {'type': '简答与推导题', 'count': 4, 'weight': 8}
                    ]
                },
                {
                    'id': 'db-zhenti-drill',
                    'badge': '真题专练 · 60 分钟',
                    'title': '试卷真题与核心大题集中演练',
                    'desc': '精选原卷客观真题、SQL 五连问、规范化推导与检查点日志恢复大题。',
                    'cardMin': 60,
                    'rules': [
                        {'paper': 'DB-ZHENTI', 'keepOrder': True}
                    ]
                }
            ],
            'cardCategories': list(dict.fromkeys(c['cat'] for c in cards)),
            'tabLabels': {
                'types': '分题型题库',
                'examples': '真题大题模板',
                'subjective': 'SQL与推导',
                'cards': '核心速记卡',
                'chapters': '第1–8、11章要点'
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
            'examFormat': '闭卷笔试 120 分钟、满分 100 分（常规结构：单选/判断客观题 + SQL 查询与建表大题 + E-R 图转关系设计 + 规范化/模式分解 + 事务并发/日志恢复）。',
            'scopeSummary': '针对数学与信息学院期末考纲整理的考点定制版，完整覆盖第 1–8、11 章核心知识点与教材课后习题（第 9、10 章非考点已剔除），共收录 107 题与 18 张高频速记卡，并附全书知识点汇总原版手册。',
            'tips': [
                {
                    'title': 'SQL、E-R 转换、范式分解与日志恢复是四大核心得分块',
                    'tag': '数信同学经验',
                    'content': '第 3–4 章 SQL 嵌套查询与建表约束、第 6 章 E-R 图转关系模式、第 7 章求候选码/范式判定/无损分解、第 11 章冲突优先图与检查点 UNDO/REDO 几乎是固定压轴大题，对照真题演练逐一过关即可。',
                    'author': 'violet（数学与信息学院）',
                    'date': '2026-12'
                }
            ],
            'contributors': ['violet（数学与信息学院）'],
            'updatedAt': '2026-12-27'
        }
    }

    (SUBJECTS_DIR / 'database-principles.json').write_text(
        json.dumps(data, ensure_ascii=False, indent=2), encoding='utf-8'
    )
    print(f'[OK] database-principles.json: {len(chapters)} ch, {len(questions)} Qs, {len(cards)} cards')
    return data


def main():
    in_dir = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_INPUT_DIR
    SUBJECTS_DIR.mkdir(parents=True, exist_ok=True)
    HANDBOOKS_DIR.mkdir(parents=True, exist_ok=True)
    build_computer_networks(in_dir)
    build_linux_os(in_dir)
    build_database_principles(in_dir)


if __name__ == '__main__':
    main()
