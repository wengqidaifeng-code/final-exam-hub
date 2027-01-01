import { esc, renderRich } from '../core/render.js';
import { extractUnderlinedTerms } from '../core/studyTools.js';

function buildProbabilitySheet() {
  const phiRows = [
    ['0.0', '0.5000', '1.0', '0.8413', '2.0', '0.9772'],
    ['0.2', '0.5793', '1.2', '0.8849', '2.33', '0.9901'],
    ['0.5', '0.6915', '1.5', '0.9332', '2.5', '0.9938'],
    ['0.8', '0.7881', '1.645', '0.9500', '2.58', '0.9951'],
    ['0.9', '0.8159', '1.96', '0.9750', '3.0', '0.9987']
  ];
  const distRows = [
    ['0-1 分布 $B(1,p)$', '$P(X=k)=p^k(1-p)^{1-k}$', '$p$', '$p(1-p)$'],
    ['二项分布 $B(n,p)$', '$\\binom{n}{k}p^k(1-p)^{n-k}$', '$np$', '$np(1-p)$'],
    ['泊松分布 $P(\\lambda)$', '$\\frac{\\lambda^k}{k!}e^{-\\lambda}$', '$\\lambda$', '$\\lambda$'],
    ['均匀分布 $U(a,b)$', '$\\frac{1}{b-a}\\;(a<x<b)$', '$\\frac{a+b}{2}$', '$\\frac{(b-a)^2}{12}$'],
    ['指数分布 $E(\\lambda)$', '$\\lambda e^{-\\lambda x}\\;(x>0)$', '$\\frac{1}{\\lambda}$', '$\\frac{1}{\\lambda^2}$'],
    ['正态分布 $N(\\mu,\\sigma^2)$', '$\\frac{1}{\\sqrt{2\\pi}\\sigma}e^{-\\frac{(x-\\mu)^2}{2\\sigma^2}}$', '$\\mu$', '$\\sigma^2$']
  ];

  return `
    <h3>① 六大常用分布速查表</h3>
    <div class="cheatTableWrap">
      <table class="cheatTable">
        <thead><tr><th>分布</th><th>分布律 / 密度</th><th>${renderRich('$E(X)$')}</th><th>${renderRich('$D(X)$')}</th></tr></thead>
        <tbody>
          ${distRows
            .map((r) => `<tr>${r.map((c) => `<td>${renderRich(c)}</td>`).join('')}</tr>`)
            .join('')}
        </tbody>
      </table>
    </div>
    <h3>${renderRich('② 标准正态分布常用分位值 $\\Phi(x)$（$\\Phi(-x)=1-\\Phi(x)$）')}</h3>
    <div class="cheatTableWrap">
      <table class="cheatTable">
        <thead><tr><th>${renderRich('$x$')}</th><th>${renderRich('$\\Phi(x)$')}</th><th>${renderRich('$x$')}</th><th>${renderRich('$\\Phi(x)$')}</th><th>${renderRich('$x$')}</th><th>${renderRich('$\\Phi(x)$')}</th></tr></thead>
        <tbody>
          ${phiRows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}
        </tbody>
      </table>
    </div>
    <h3>③ 高频核心公式</h3>
    <ul class="cheatList">
      <li>${renderRich('全概率：$P(B)=\\sum P(A_i)P(B\\mid A_i)$；贝叶斯：$P(A_k\\mid B)=\\frac{P(A_k)P(B\\mid A_k)}{P(B)}$')}</li>
      <li>${renderRich('方差与协方差：$D(X)=E(X^2)-[E(X)]^2$；$D(aX\\pm bY)=a^2D(X)+b^2D(Y)\\pm 2ab\\operatorname{Cov}(X,Y)$')}</li>
      <li>${renderRich('切比雪夫：$P(|X-\\mu|\\ge\\varepsilon)\\le\\frac{\\sigma^2}{\\varepsilon^2}$；CLT：$\\frac{\\sum X_i - n\\mu}{\\sqrt{n}\\sigma}\\sim N(0,1)$')}</li>
    </ul>
  `;
}

function buildProbStatSheet() {
  const ciRows = [
    ['均值 $\\mu$（$\\sigma^2$ 已知）', '$U=\\frac{\\bar{X}-\\mu}{\\sigma/\\sqrt{n}}\\sim N(0,1)$', '$\\bar{X}\\pm u_{\\alpha/2}\\frac{\\sigma}{\\sqrt{n}}$'],
    ['均值 $\\mu$（$\\sigma^2$ 未知）', '$T=\\frac{\\bar{X}-\\mu}{S/\\sqrt{n}}\\sim t(n-1)$', '$\\bar{X}\\pm t_{\\alpha/2}(n-1)\\frac{S}{\\sqrt{n}}$'],
    ['方差 $\\sigma^2$（$\\mu$ 已知）', '$\\chi^2=\\frac{\\sum(X_i-\\mu)^2}{\\sigma^2}\\sim\\chi^2(n)$', '$\\left[\\frac{\\sum(X_i-\\mu)^2}{\\chi^2_{\\alpha/2}(n)},\\;\\frac{\\sum(X_i-\\mu)^2}{\\chi^2_{1-\\alpha/2}(n)}\\right]$'],
    ['方差 $\\sigma^2$（$\\mu$ 未知）', '$\\chi^2=\\frac{(n-1)S^2}{\\sigma^2}\\sim\\chi^2(n-1)$', '$\\left[\\frac{(n-1)S^2}{\\chi^2_{\\alpha/2}(n-1)},\\;\\frac{(n-1)S^2}{\\chi^2_{1-\\alpha/2}(n-1)}\\right]$']
  ];
  const htRows = [
    ['均值 $\\mu$（$\\sigma^2$ 已知）', '$U=\\frac{\\bar{X}-\\mu_0}{\\sigma/\\sqrt{n}}$', '$|U|\\ge u_{\\alpha/2}$', '$U\\ge u_\\alpha$ / $U\\le -u_\\alpha$'],
    ['均值 $\\mu$（$\\sigma^2$ 未知）', '$T=\\frac{\\bar{X}-\\mu_0}{S/\\sqrt{n}}$', '$|T|\\ge t_{\\alpha/2}(n-1)$', '$T\\ge t_\\alpha(n-1)$ / $T\\le -t_\\alpha(n-1)$'],
    ['方差 $\\sigma^2$（$\\mu$ 已知）', '$\\chi^2=\\frac{\\sum(X_i-\\mu)^2}{\\sigma_0^2}$', '$\\chi^2\\le\\chi^2_{1-\\alpha/2}(n)$ 或 $\\ge\\chi^2_{\\alpha/2}(n)$', '右 $\\ge\\chi^2_\\alpha(n)$ / 左 $\\le\\chi^2_{1-\\alpha}(n)$'],
    ['方差 $\\sigma^2$（$\\mu$ 未知）', '$\\chi^2=\\frac{(n-1)S^2}{\\sigma_0^2}$', '$\\chi^2\\le\\chi^2_{1-\\alpha/2}(n-1)$ 或 $\\ge\\chi^2_{\\alpha/2}(n-1)$', '右 $\\ge\\chi^2_\\alpha(n-1)$ / 左 $\\le\\chi^2_{1-\\alpha}(n-1)$']
  ];
  return `
    <h3>① 单正态总体区间估计速查（第7章）</h3>
    <div class="cheatTableWrap">
      <table class="cheatTable">
        <thead><tr><th>估计参数与条件</th><th>枢轴量与分布</th><th>${renderRich('$1-\\alpha$ 置信区间')}</th></tr></thead>
        <tbody>${ciRows.map((r) => `<tr>${r.map((c) => `<td>${renderRich(c)}</td>`).join('')}</tr>`).join('')}</tbody>
      </table>
    </div>
    <h3>② 单正态总体假设检验拒绝域速查（第8章）</h3>
    <div class="cheatTableWrap">
      <table class="cheatTable">
        <thead><tr><th>检验情形</th><th>统计量</th><th>双侧拒绝域</th><th>单侧（右 / 左）拒绝域</th></tr></thead>
        <tbody>${htRows.map((r) => `<tr>${r.map((c) => `<td>${renderRich(c)}</td>`).join('')}</tr>`).join('')}</tbody>
      </table>
    </div>
    <h3>③ 三大抽样分布与高频临界值</h3>
    <ul class="cheatList">
      <li>${renderRich('常用正态临界值：$u_{0.05}=1.645,\\;u_{0.025}=1.96,\\;u_{0.01}=2.326,\\;u_{0.005}=2.576$')}</li>
      <li>${renderRich('三大分布性质：$E(\\chi^2(n))=n,\\;D=2n$；$T\\sim t(n)\\Rightarrow T^2\\sim F(1,n)$；$F_{1-\\alpha}(n_1,n_2)=\\frac{1}{F_\\alpha(n_2,n_1)}$')}</li>
      <li>${renderRich('任意总体无偏结论：$E(\\bar{X})=\\mu,\\;D(\\bar{X})=\\frac{\\sigma^2}{n},\\;E(S^2)=\\sigma^2$')}</li>
    </ul>
    ${buildProbabilitySheet()}
  `;
}

function buildAnalogSheet() {
  const bjtRows = [
    ['共射（CE）', '反相（负号）', '大（电流电压均放大）', '中（$R_b\\parallel r_{be}$）', '中大（$R_c$）', '主放大级'],
    ['共集（CC / 射随）', '同相', '$A_u\\approx 1$（仅放大电流）', '高', '低', '输入/输出缓冲隔离'],
    ['共基（CB）', '同相', '电压大、电流 $\\alpha\\approx 1$', '低', '高', '高频/宽带放大']
  ];
  const fbRows = [
    ['电压串联', '稳定 $u_o$', '增大 $R_i$', '减小 $R_o$', '$A_{uf}\\approx \\frac{1}{F_u}$'],
    ['电压并联', '稳定 $u_o$', '减小 $R_i$', '减小 $R_o$', '$A_{rf}\\approx \\frac{1}{F_g}$'],
    ['电流串联', '稳定 $i_o$', '增大 $R_i$', '增大 $R_o$', '$A_{gf}\\approx \\frac{1}{F_r}$'],
    ['电流并联', '稳定 $i_o$', '减小 $R_i$', '增大 $R_o$', '$A_{if}\\approx \\frac{1}{F_i}$']
  ];

  return `
    <h3>① BJT 三种基本组态对比</h3>
    <div class="cheatTableWrap">
      <table class="cheatTable">
        <thead><tr><th>组态</th><th>相位</th><th>增益特点</th><th>${renderRich('$R_i$')}</th><th>${renderRich('$R_o$')}</th><th>典型用途</th></tr></thead>
        <tbody>
          ${bjtRows.map((r) => `<tr>${r.map((c) => `<td>${renderRich(c)}</td>`).join('')}</tr>`).join('')}
        </tbody>
      </table>
    </div>
    <h3>${renderRich('② 负反馈八字口诀：串增并减 $R_i$，压降流升 $R_o$')}</h3>
    <div class="cheatTableWrap">
      <table class="cheatTable">
        <thead><tr><th>组态</th><th>稳定量</th><th>输入电阻</th><th>输出电阻</th><th>深度负反馈</th></tr></thead>
        <tbody>
          ${fbRows.map((r) => `<tr>${r.map((c) => `<td>${renderRich(c)}</td>`).join('')}</tr>`).join('')}
        </tbody>
      </table>
    </div>
    <h3>③ 必背高频公式速查</h3>
    <ul class="cheatList">
      <li>${renderRich('微变输入电阻：$r_{be}\\approx r_{bb\'}+(1+\\beta)\\frac{26\\text{mV}}{I_{EQ}}$（硅管 $U_{BEQ}\\approx 0.7\\text{V}$；NPN 共射：截顶饱底）')}</li>
      <li>${renderRich('共射相位与 $-3\\text{dB}$ 点：中频 $-180^\\circ$，$f_L$ 处 $-135^\\circ$，$f_H$ 处 $-225^\\circ$，幅值均降为 $0.707$ 倍')}</li>
      <li>${renderRich('理想运放线性区：虚短 $u_+=u_-$、虚断 $i_+=i_-=0$；反相 $u_o=-\\frac{R_f}{R_1}u_i$，同相 $u_o=\\left(1+\\frac{R_f}{R_1}\\right)u_i$，积分 $u_o=-\\frac{1}{RC}\\int u_i\\,\\mathrm{d}t$')}</li>
      <li>${renderRich('正弦振荡与波形：$|\\dot{A}\\dot{F}|=1,\\;\\varphi_A+\\varphi_F=2n\\pi$；RC 文氏桥 $f_0=\\frac{1}{2\\pi RC}$，$A_u>3$；7.17 矩形波 $T=(R_1+R_2)C\\ln 3$；全波整流 $u_o=|u_i|$')}</li>
      <li>${renderRich('OCL 功放：$P_{om}=\\frac{V_{CC}^2}{2R_L}$（含饱和压降用 $(V_{CC}-U_{CES})^2$），$\\eta_{\\max}=78.5\\%$，$P_{T1\\max}\\approx 0.2P_{om}$，$U_{(BR)CEO}>2V_{CC}$')}</li>
    </ul>
    <h3>④ 复习手册 · 经典作业原题标准结果速查</h3>
    <div class="cheatTableWrap">
      <table class="cheatTable">
        <thead><tr><th>原题</th><th>标准参考结果（考前速核）</th><th>原题</th><th>标准参考结果（考前速核）</th></tr></thead>
        <tbody>
          <tr><td><b>1.4</b></td><td>${renderRich('$I_D=2.6\\text{mA},\\; r_d=10\\Omega,\\; I_{ac}=1\\text{mA}$')}</td><td><b>5.10</b></td><td>${renderRich('$u_o=11\\text{V}$；故障 $1/14/14/1\\text{V}$')}</td></tr>
          <tr><td><b>1.6</b></td><td>${renderRich('$U_o=3.33\\text{V},\\; 5\\text{V},\\; 6\\text{V}$')}</td><td><b>5.11</b></td><td>${renderRich('$F=0.05,\\; A=2000$')}</td></tr>
          <tr><td><b>2.4</b></td><td>${renderRich('$U_{om}\\approx 3.75\\text{V}\\;(R_L=\\infty),\\; 1.63\\text{V}\\;(3\\text{k}\\Omega)$')}</td><td><b>6.11</b></td><td>${renderRich('$u_o=\\pm 2.5\\text{V}$ 三角波')}</td></tr>
          <tr><td><b>2.7</b></td><td>${renderRich('$A_u\\approx -308,\\; -115$；$R_i\\approx 1.3\\text{k}\\Omega$')}</td><td><b>7.17</b></td><td>${renderRich('$T=3.3\\text{ms},\\; T_1=1.1\\text{ms}\\;(\\ln 3)$')}</td></tr>
          <tr><td><b>3.6</b></td><td>${renderRich('$A_d=-175,\\; \\Delta u_o=-1.75\\text{V}$')}</td><td><b>T1.5</b></td><td>${renderRich('$U_o=2\\text{V}$；临界饱和 $R_b\\approx 45.5\\text{k}\\Omega$')}</td></tr>
        </tbody>
      </table>
    </div>
    <h3>⑤ 十大高频扣分避坑清单</h3>
    <ul class="cheatList">
      <li><b>不算 ${renderRich('$U_{CE}$')} 直接写放大</b>：${renderRich('三极管必做三连——假设放大 → 算 $I_C, U_{CE}$ → $U_{CE}\\le U_{CES}$ 即饱和。')}</li>
      <li><b>稳压管不算 ${renderRich('$I_Z$')}</b>：${renderRich('$I_Z<I_{Z\\min}$ 时未击穿，按开路分压计算。')}</li>
      <li><b>2.4 / 2.7 把直接耦合 ${renderRich('$R_L$')} 当隔直</b>：${renderRich('无隔直电容时 $R_L$ 会改变 $Q$ 点，必须先做戴维南等效！')}</li>
      <li><b>差分单端输出漏分母 2</b>：${renderRich('$A_d=-\\frac{\\beta R_c}{2r_{be}}$；积分器忘负号：$u_i>0\\Rightarrow u_o$ 下降；7.17 勿把 $\\ln 3$ 写成 $\\ln 2$。')}</li>
      <li><b>5.10 / 6.2 故障与限幅</b>：${renderRich('电阻开/短路先查负反馈是否还在；算完理论值务必按 $\\pm U_{OM}$ 限幅，波形图必标幅值与单位。')}</li>
    </ul>
  `;
}

function buildAnalogOptoSheet() {
  const curSrcRows = [
    ['镜像电流源', '$I_{C1}=\\frac{\\beta}{\\beta+2}I_R\\approx I_R$', '结构最简；小电流需超大电阻'],
    ['比例电流源', '$I_{C1}\\approx I_R\\frac{R_{e0}}{R_{e1}}$', '调节发射极电阻比值按比例缩放'],
    ['微电流源', '$I_{C1}\\approx\\frac{U_T}{R_e}\\ln\\frac{I_R}{I_{C1}}$', '小电阻即可产生 $\\mu\\text{A}$ 级微弱电流'],
    ['威尔逊电流源', '$I_{C2}=\\left(1-\\frac{2}{\\beta^2+2\\beta+2}\\right)I_R$', '误差降至 $O(1/\\beta^2)$，温稳性极高']
  ];
  const rectRows = [
    ['单相桥式（纯阻）', '$0.9U_2$', '$\\frac{1}{2}I_L$', '$\\sqrt{2}U_2$'],
    ['单相桥式 + 电容滤波（带载）', '$\\approx 1.2U_2$', '导通角 $<180^\\circ$、冲击电流大', '$\\sqrt{2}U_2$'],
    ['单相桥式 + 电容滤波（空载）', '$\\sqrt{2}U_2$', '$0$', '$\\sqrt{2}U_2$']
  ];
  return `
    <h3>① 光信 1–7 章必背核心公式速查</h3>
    <ul class="cheatList">
      <li>${renderRich('**第1章器件：**正偏扩散电容 $C_D$ 主导、反偏势垒电容 $C_B$ 主导；齐纳击穿（$<4\\text{V}$ 负温系）vs 雪崩击穿（$>7\\text{V}$ 正温系）；$r_d=\\frac{26\\text{mV}}{I_D}$；光电三极管仅引出 C、E 极由光强 $E$ 控 $i_C$')}</li>
      <li>${renderRich('**第2章放大：**$r_{be}=r_{bb\'}+(1+\\beta)\\frac{26\\text{mV}}{I_{EQ}}$；共射 $A_u=-\\frac{\\beta R_L\'}{r_{be}}$（无 $C_e$ 分母加 $(1+\\beta)R_e$）；FET 自给偏压仅出负 $U_{GS}$，分压偏置通用，共源 $A_u=-g_m(R_d\\parallel R_L)$')}</li>
      <li>${renderRich('**第3章运放差分：**双出 $A_{ud}=-\\frac{\\beta(R_c\\parallel R_L/2)}{R_b+r_{be}}, R_o=2R_c$；单出增益减半 $R_o=R_c$；有源负载差分使单出增益翻倍；OCL $P_{om}=\\frac{V_{CC}^2}{2R_L}, \\eta_{\\max}=78.5\\%$')}</li>
      <li>${renderRich('**第4章负反馈：**八字口诀“**串增并减 $R_i$，压降流升 $R_o$**”；深度估算 $A_{xf}\\approx 1/F$；稳定性判据：一级/两级不自激，三级易自激，$f_0<f_c$ 起振，$f_0>f_c$ 稳定')}</li>
      <li>${renderRich('**第5章运算与乘法器：**T 形网络 $A_u=-\\frac{R_2+R_4+R_2R_4/R_3}{R_1}$；对数（管在反馈）vs 指数（管在输入）；模拟乘法器开方须 $u_I$ 与 $k$ 异号，串联乘方不超 3 个')}</li>
      <li>${renderRich('**第6章波形与转换：**文氏桥 $f_0=\\frac{1}{2\\pi RC}, A_u>3$；LC 三点式“射同余异”；矩形波 $T=2R_3C\\ln(1+\\frac{2R_1}{R_2})$；精密整流消死区；V-F 将直流电压转为频率')}</li>
      <li>${renderRich('**第7章直流电源：**稳压管限流电阻 $\\frac{U_{I\\max}-U_Z}{I_{Z\\max}+I_{L\\min}} < R < \\frac{U_{I\\min}-U_Z}{I_{Z\\min}+I_{L\\max}}$；串联稳压 $U_O=(1+\\frac{R_1}{R_2})U_Z$；W7800 大 $C_o$ 反并保护二极管')}</li>
    </ul>
    <h3>② 五大电流源速查（第3章 3.3.2）</h3>
    <div class="cheatTableWrap">
      <table class="cheatTable">
        <thead><tr><th>类型</th><th>核心公式</th><th>工程特点</th></tr></thead>
        <tbody>${curSrcRows.map((r) => `<tr>${r.map((c) => `<td>${renderRich(c)}</td>`).join('')}</tr>`).join('')}</tbody>
      </table>
    </div>
    <h3>③ 单相桥式整流与电容滤波速查（第7章）</h3>
    <div class="cheatTableWrap">
      <table class="cheatTable">
        <thead><tr><th>工况</th><th>${renderRich('输出均值 $U_L$')}</th><th>二极管电流特点</th><th>${renderRich('最大反压 $U_{RM}$')}</th></tr></thead>
        <tbody>${rectRows.map((r) => `<tr>${r.map((c) => `<td>${renderRich(c)}</td>`).join('')}</tr>`).join('')}</tbody>
      </table>
    </div>
  `;
}

function buildSignalsSheet() {
  const ctftRows = [
    ['$\\delta(t)$', '$1$', '$1$', '$2\\pi\\delta(\\omega)$'],
    ['$u(t)$', '$\\frac{1}{j\\omega}+\\pi\\delta(\\omega)$', '$e^{j\\omega_0 t}$', '$2\\pi\\delta(\\omega-\\omega_0)$'],
    ['$e^{-at}u(t)\\;(a>0)$', '$\\frac{1}{a+j\\omega}$', '$t^{n-1}\\frac{e^{-at}}{(n-1)!}u(t)$', '$\\frac{1}{(a+j\\omega)^n}$'],
    ['$e^{-a|t|}\\;(a>0)$', '$\\frac{2a}{a^2+\\omega^2}$', '$\\cos(\\omega_0 t)$', '$\\pi[\\delta(\\omega-\\omega_0)+\\delta(\\omega+\\omega_0)]$'],
    ['矩形 $|t|<T_1$', '$2T_1\\operatorname{Sa}(\\omega T_1)$', '$\\frac{\\sin(Wt)}{\\pi t}$', '$|\\omega|<W$ 理想低通'],
    ['$\\sum_{n}\\delta(t-nT)$', '$\\frac{2\\pi}{T}\\sum_k\\delta(\\omega-k\\omega_s)$', '$\\sum_k a_k e^{jk\\omega_0 t}$', '$2\\pi\\sum_k a_k\\delta(\\omega-k\\omega_0)$']
  ];
  const laplaceRows = [
    ['$\\delta(t)$', '$1$', '全 $s$ 平面'],
    ['$u(t)$ / $-u(-t)$', '$\\frac{1}{s}$', '$\\sigma>0$ / $\\sigma<0$'],
    ['$e^{-at}u(t)$ / $-e^{-at}u(-t)$', '$\\frac{1}{s+a}$', '$\\sigma>-a$ / $\\sigma<-a$'],
    ['$\\frac{t^{n-1}}{(n-1)!}e^{-at}u(t)$', '$\\frac{1}{(s+a)^n}$', '$\\sigma>-a$'],
    ['$e^{-at}\\cos(\\omega_0 t)u(t)$', '$\\frac{s+a}{(s+a)^2+\\omega_0^2}$', '$\\sigma>-a$'],
    ['$e^{-at}\\sin(\\omega_0 t)u(t)$', '$\\frac{\\omega_0}{(s+a)^2+\\omega_0^2}$', '$\\sigma>-a$']
  ];
  return `
    <h3>① 连续时间傅里叶变换（CTFT）常用变换对速查（表 4.2）</h3>
    <div class="cheatTableWrap">
      <table class="cheatTable">
        <thead><tr><th>${renderRich('$x(t)$')}</th><th>${renderRich('$X(j\\omega)$')}</th><th>${renderRich('$x(t)$')}</th><th>${renderRich('$X(j\\omega)$')}</th></tr></thead>
        <tbody>${ctftRows.map((r) => `<tr>${r.map((c) => `<td>${renderRich(c)}</td>`).join('')}</tr>`).join('')}</tbody>
      </table>
    </div>
    <h3>② 拉普拉斯变换常用变换对与收敛域（表 9.2）</h3>
    <div class="cheatTableWrap">
      <table class="cheatTable">
        <thead><tr><th>${renderRich('$x(t)$')}</th><th>${renderRich('$X(s)$')}</th><th>收敛域（ROC）</th></tr></thead>
        <tbody>${laplaceRows.map((r) => `<tr>${r.map((c) => `<td>${renderRich(c)}</td>`).join('')}</tr>`).join('')}</tbody>
      </table>
    </div>
    <h3>③ 全 8 章高频核心性质与判定口诀</h3>
    <ul class="cheatList">
      <li>${renderRich('**第1–2章（信号与LTI）：**自变量复合变换“先时移、后尺度/反转”；离散 $e^{j\\omega_0 n}$ 周期 $\\iff \\frac{\\omega_0}{2\\pi}\\in\\mathbb{Q}$；LTI 因果 $\\iff h(t)=0\\;(t<0)$，稳定 $\\iff \\int|h(t)|\\mathrm{d}t<\\infty$；$s(t)=\\int_{-\\infty}^t h(\\tau)\\mathrm{d}\\tau$')}</li>
      <li>${renderRich('**第3–4章（傅里叶）：**CTFS $a_k=\\frac{1}{T}\\int_T x(t)e^{-jk\\omega_0 t}\\mathrm{d}t$，DTFS 仅 $N$ 项且无 Gibbs；CTFT 尺度 $x(at)\\leftrightarrow\\frac{1}{|a|}X(j\\frac{\\omega}{a})$、对偶 $X(jt)\\leftrightarrow 2\\pi x(-\\omega)$、卷积 $x_1*x_2\\leftrightarrow X_1X_2$、相乘 $x_1x_2\\leftrightarrow\\frac{1}{2\\pi}X_1*X_2$')}</li>
      <li>${renderRich('**第6章（时频与Bode）：**无失真 $H(j\\omega)=ke^{-j\\omega t_0}$；群时延 $\\tau(\\omega)=-\\frac{\\mathrm{d}}{\\mathrm{d}\\omega}\\angle H(j\\omega)$；一阶 $H(j\\omega)=\\frac{1}{1+j\\omega\\tau}$ 在 $\\omega=1/\\tau$ 处 $-3\\text{dB}$、$-45^\\circ$，高频斜率 $-20\\text{dB/dec}$')}</li>
      <li>${renderRich('**第7章（采样）：**$X_p(j\\omega)=\\frac{1}{T}\\sum_k X(j(\\omega-k\\omega_s))$；奈奎斯特率 $=2\\omega_M$、奈奎斯特频率 $=\\omega_M$；C/D 映射 $\\Omega=\\omega T$；有理倍重采样“先增采样、再减采样”')}</li>
      <li>${renderRich('**第8章（通信）：**DSB-SC 同步解调相位差 $\\Delta\\phi$ 乘 $\\cos\\Delta\\phi$；AM 包络检波 $A\\ge|x(t)|_{\\max}$ 且 $\\frac{1}{f_c}\\le RC\\le\\frac{1}{f_M}$；SSB 移相法用 $90^\\circ$ Hilbert；PCM 速率 $R_b=f_s\\cdot b$')}</li>
      <li>${renderRich('**第9章（拉普拉斯）：**有理 $H(s)$ 因果且稳定 $\\iff$ 全极点严格在左半开平面（警惕非有理反例 $\\frac{e^s}{s+1}$）；初值 $x(0^+)=\\lim_{s\\to\\infty}sX(s)$，终值 $x(\\infty)=\\lim_{s\\to 0}sX(s)$（除 $s=0$ 单极点外其余极点全在左半平面）；单边拉氏微分 $s^2\\mathcal{Y}-sy(0^-)-y\'(0^-)$')}</li>
    </ul>
  `;
}

function buildEnglishSheet(questions = []) {
  const terms = extractUnderlinedTerms(questions);
  return `
    <h3>① 翻译理论名家与高频规则速查</h3>
    <div class="cheatTableWrap">
      <table class="cheatTable">
        <thead><tr><th>考点类别</th><th>核心记忆</th></tr></thead>
        <tbody>
          <tr><td><b>名家标准</b></td><td>严复：信达雅｜傅雷：重神似不重形似｜钱钟书：化境｜奈达：功能对等（动态对等）｜韦努蒂：异化与归化</td></tr>
          <tr><td><b>选词三依据</b></td><td>① 构词法 ② 上下文语境或词语搭配 ③ 不同学科或专业类型</td></tr>
          <tr><td><b>英汉差异</b></td><td>英语重形合（静态、多抽象名词/介词/被动）；汉语重意合（动态、多动词/流水短句/无主句）</td></tr>
          <tr><td><b>定语从句</b></td><td>基本三法：合并法（前置“的”）· 分译法（拆句）· 替换法（破除定语）；另可兼作五类状语（因 / 果 / 让 / 条 / 目）</td></tr>
          <tr><td><b>含蓄否定信号</b></td><td><code>far from</code> / <code>fail to</code> / <code>free from</code> / <code>beyond</code> / <code>anything but</code> / <code>too...to...</code></td></tr>
        </tbody>
      </table>
    </div>
    <h3>② 课内高频划线词速背表（自动汇总 ${terms.length} 词条）</h3>
    <div class="row" style="margin-bottom:8px">
      <input type="search" id="cheatTermSearch" placeholder="筛选划线词或释义..." style="flex:1;min-width:160px">
      <button type="button" class="miniBtn" id="cheatHideMean">遮住中文释义自测</button>
    </div>
    <div class="cheatTableWrap" id="cheatTermWrap">
      <table class="cheatTable">
        <thead><tr><th>单元</th><th>划线词 / 短语</th><th>语境译法</th><th>要点</th></tr></thead>
        <tbody>
          ${terms
            .map(
              (t) =>
                `<tr data-term-row="${esc((t.term + ' ' + t.correctOpt + ' ' + t.chCode).toLowerCase())}">
                  <td><small>${esc(t.chCode)}</small></td>
                  <td><u class="ulTerm">${esc(t.term)}</u></td>
                  <td class="cheatMean">${renderRich(t.correctOpt || '—')}</td>
                  <td><small>${renderRich(t.key)}</small></td>
                </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>
  `;
}

function buildEnglishIvSheet(questions = []) {
  const vocabItems = questions
    .filter((q) => q.t === '词汇填空' && Array.isArray(q.o) && q.a?.length)
    .map((q) => {
      const idx = 'ABCDEFGH'.indexOf(q.a[0]);
      const term = idx >= 0 ? q.o[idx] : '';
      const meanMatch = String(q.ans || '').match(/中文释义：([^。]+)/);
      const mean = meanMatch ? meanMatch[1].trim() : q.key || '';
      const sent = String(q.q || '').replace(/^【[^】]+】/, '').trim();
      return { chCode: q.chCode || '', term, mean, sent };
    })
    .filter((v) => v.term);

  return `
    <h3>① 报刊版面四术语与阅读核心速查</h3>
    <div class="cheatTableWrap">
      <table class="cheatTable">
        <thead><tr><th>板块 / 术语</th><th>核心记忆</th></tr></thead>
        <tbody>
          <tr><td><b>报刊结构</b></td><td><code>headline</code> 主标题（常用一般现在时） · <code>byline</code> 署名行 · <code>deck</code> 副标题/导语提要 · <code>caption</code> 图注；硬新闻采用<b>倒金字塔</b>结构</td></tr>
          <tr><td><b>ITW 唯一多选</b></td><td><b>Chapter 3 · 第 4 题</b>，正确答案为 <b>BC</b>（one of the hardest working + never quit in the middle）</td></tr>
          <tr><td><b>简答四组配对</b></td><td>Ch.3 Wayne Westerberg（Carthage 粮仓） · Ch.5 George Dreeszen（Bullhead City 麦当劳） · Ch.6 Ronald Franz（Salton City 教制皮带/欲收养） · Ch.7 临别弹琴（Carthage）</td></tr>
          <tr><td><b>10 段高频译法</b></td><td><code>a magnet for</code> 对……有吸引力 · <code>as he saw it</code> 插入语 · <code>No longer</code> 前置倒装 · <code>keep...at arm's length</code> 保持距离 · <code>didn't...everyone</code> 部分否定</td></tr>
        </tbody>
      </table>
    </div>
    <h3>② 报刊核心词汇速背表（共 ${vocabItems.length} 词）</h3>
    <div class="row" style="margin-bottom:8px">
      <input type="search" id="cheatTermSearch" placeholder="筛选核心词或释义..." style="flex:1;min-width:160px">
      <button type="button" class="miniBtn" id="cheatHideMean">遮住中文释义自测</button>
    </div>
    <div class="cheatTableWrap" id="cheatTermWrap">
      <table class="cheatTable">
        <thead><tr><th>单元</th><th>核心词 / 短语</th><th>语境释义</th><th>例句线索</th></tr></thead>
        <tbody>
          ${vocabItems
            .map(
              (t) =>
                `<tr data-term-row="${esc((t.term + ' ' + t.mean + ' ' + t.chCode).toLowerCase())}">
                  <td><small>${esc(t.chCode)}</small></td>
                  <td><u class="ulTerm">${esc(t.term)}</u></td>
                  <td class="cheatMean">${esc(t.mean)}</td>
                  <td><small>${esc(t.sent)}</small></td>
                </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>
  `;
}

function buildMaogaiSheet() {
  const confusable = [
    ['马克思主义中国化', '1938 年党的六届六中全会，毛泽东《论新阶段》首次正式提出'],
    ['毛泽东思想活的灵魂', '实事求是（精髓/根本思想路线）、群众路线（根本工作路线）、独立自主'],
    ['新民主主义革命三大法宝', '统一战线、武装斗争、党的建设（《〈共产党人〉发刊词》）'],
    ['邓小平理论精髓 & 首要基本问题', '精髓：解放思想、实事求是｜首要问题：什么是社会主义、怎样建设社会主义'],
    ['“三个代表”关键/核心/本质', '关键在坚持与时俱进 · 核心在坚持党的先进性 · 本质在坚持执政为民'],
    ['科学发展观第一要义/核心/基本要求/根本方法', '第一要义：发展 · 核心立场：以人为本 · 基本要求：全面协调可持续 · 根本方法：统筹兼顾'],
    ['“两个结合”', '把马克思主义基本原理同中国具体实际相结合、同中华优秀传统文化相结合']
  ];
  return `
    <h3>① 50 分钟闭卷涂卡节奏提醒</h3>
    <div class="hint" style="margin:8px 0">
      <b>单选 30（16 min）+ 多选 15（15 min）+ 判断 15（10 min）+ 涂卡复核（9 min）= 50 min 收卡！</b><br>
      收卡后专攻论述题（20 分）+ 材料分析题（20 分），先写总论点再分点结合材料。
    </div>
    <h3>② 多选/单选高频易混“定位词”对照表</h3>
    <div class="cheatTableWrap">
      <table class="cheatTable">
        <thead><tr><th>高频概念</th><th>精准定位（防混淆）</th></tr></thead>
        <tbody>
          ${confusable.map((r) => `<tr><td><b>${esc(r[0])}</b></td><td>${esc(r[1])}</td></tr>`).join('')}
        </tbody>
      </table>
    </div>
  `;
}

export function openCheatsheetModal({ meta, data }) {
  const old = document.getElementById('cheatsheetDialog');
  if (old) {
    old.close();
    return;
  }

  let bodyHtml = '';
  if (meta.id === 'probability') bodyHtml = buildProbabilitySheet();
  else if (meta.id === 'probability-statistics') bodyHtml = buildProbStatSheet();
  else if (meta.id === 'analog-electronics') bodyHtml = buildAnalogSheet();
  else if (meta.id === 'analog-electronics-opto') bodyHtml = buildAnalogOptoSheet();
  else if (meta.id === 'signals-and-systems') bodyHtml = buildSignalsSheet();
  else if (meta.id === 'english-translation') bodyHtml = buildEnglishSheet(data.questions || []);
  else if (meta.id === 'english-iv') bodyHtml = buildEnglishIvSheet(data.questions || []);
  else if (meta.id === 'maogai') bodyHtml = buildMaogaiSheet();
  else {
    bodyHtml = (data.cards || [])
      .map(
        (c) =>
          `<div class="cardDirItem"><b>${renderRich(c.ask)}</b><div class="txt cardDirBack">${renderRich(c.back)}</div></div>`
      )
      .join('');
  }

  const dlg = document.createElement('dialog');
  dlg.id = 'cheatsheetDialog';
  dlg.className = 'cheatsheetDialog';
  dlg.innerHTML = `
    <div class="between" style="margin-bottom:8px">
      <div>
        <span class="pill gold">考场速查抽屉 · 快捷键 Shift+C</span>
        <h2 style="margin:4px 0 0">${esc(meta.name)} · 公式与核心速查表</h2>
      </div>
      <button type="button" id="closeCheatBtn">关闭</button>
    </div>
    <div class="cheatBody">${bodyHtml}</div>
  `;

  dlg.querySelector('#closeCheatBtn').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (ev) => {
    if (ev.target === dlg) dlg.close();
  });
  dlg.addEventListener('close', () => dlg.remove());

  // English underlined terms search & conceal toggles
  const search = dlg.querySelector('#cheatTermSearch');
  if (search) {
    search.addEventListener('input', (e) => {
      const kw = e.target.value.trim().toLowerCase();
      dlg.querySelectorAll('[data-term-row]').forEach((tr) => {
        tr.hidden = Boolean(kw) && !tr.dataset.termRow.includes(kw);
      });
    });
  }
  const hideBtn = dlg.querySelector('#cheatHideMean');
  if (hideBtn) {
    hideBtn.addEventListener('click', () => {
      const wrap = dlg.querySelector('#cheatTermWrap');
      const on = wrap.classList.toggle('hideMean');
      hideBtn.classList.toggle('on', on);
      hideBtn.textContent = on ? '✓ 已遮住释义（点击单元格显示）' : '遮住中文释义自测';
    });
    dlg.querySelector('#cheatTermWrap')?.addEventListener('click', (e) => {
      const td = e.target.closest('.cheatMean');
      if (td) td.classList.toggle('peeked');
    });
  }

  document.body.append(dlg);
  dlg.showModal();
}
