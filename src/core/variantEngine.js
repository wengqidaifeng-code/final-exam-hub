/**
 * Parametric Variant Generator Engine ("改数重算引擎")
 * Prevents rote-memorizing fixed textbook numbers by generating fresh,
 * engineering-realistic parameters with exact derivations and auto-graded blanks.
 * Covers:
 * - Analog Electronics: 14 core blue-circle homework calculation motifs
 * - Probability: 6 high-frequency 2021-2026 past-paper calculation motifs
 */

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function round(val, digits = 2) {
  const f = 10 ** digits;
  return Math.round(val * f) / f;
}

function fmt(val, digits = 2) {
  return String(round(val, digits));
}

function makeNumericAliases(val, unit = '', digits = 2) {
  const r2 = round(val, digits);
  const r1 = round(val, Math.max(0, digits - 1));
  const set = new Set([String(r2), String(r1)]);
  if (unit) {
    set.add(`${r2}${unit}`);
    set.add(`${r2} ${unit}`);
    set.add(`${r1}${unit}`);
  }
  return [...set];
}

/* ==================== ANALOG ELECTRONICS (14 BLUE-CIRCLE MOTIFS) ==================== */

const ANALOG_VARIANTS = {
  'ae-hw-1': () => {
    const ib1 = pick([10, 12, 15, 20]);
    const dib = pick([10, 15, 20, 25]);
    const ib2 = ib1 + dib;
    const beta = pick([60, 80, 100, 120, 150]);
    const ic1 = round((ib1 * beta) / 1000, 2);
    const dic = round((dib * beta) / 1000, 2);
    const ic2 = round(ic1 + dic, 2);
    return {
      title: '习题 1.1 · BJT 交流电流放大系数 β（改数版）',
      prompt: `工作在放大区的某双极型晶体管，当基极电流 $I_B$ 从 $${ib1}\\mu\\text{A}$ 增大到 $${ib2}\\mu\\text{A}$ 时，集电极电流 $I_C$ 从 $${ic1}\\text{mA}$ 增大到 $${ic2}\\text{mA}$。求该晶体管的交流电流放大系数 $\\beta$。`,
      blanks: [{ label: '$\\beta =$', answer: String(beta), aliases: makeNumericAliases(beta, '', 1) }],
      solution: `$$\\Delta I_B = ${ib2}-${ib1} = ${dib}\\mu\\text{A} = ${dib / 1000}\\text{mA}, \\quad \\Delta I_C = ${ic2}-${ic1} = ${dic}\\text{mA}$$\n$$\\beta = \\frac{\\Delta I_C}{\\Delta I_B} = \\frac{${dic}\\text{mA}}{${dib / 1000}\\text{mA}} = ${beta}$$`
    };
  },

  'ae-hw-3': () => {
    const vcc = pick([5, 6, 9, 12]);
    const rK = pick([1, 2, 2.2, 3.3, 4.7]);
    const uiMv = pick([10, 15, 20, 26]);
    const ud = 0.7;
    const idMa = (vcc - ud) / rK;
    const rd = 26 / idMa;
    const idAcMa = uiMv / rd;
    return {
      title: '习题 1.4 · 二极管静态电流与微变等效交流电流（改数版）',
      prompt: `二极管直流回路电源 $V=${vcc}\\text{V}$、限流电阻 $R=${rK}\\text{k}\\Omega$，二极管导通压降 $U_D=0.7\\text{V}$，常温 $U_T\\approx 26\\text{mV}$。耦合电容对交流短路，输入正弦交流电压有效值 $U_i=${uiMv}\\text{mV}$。\n求：(1) 静态电流 $I_D$（$\\text{mA}$）；(2) 微变电阻 $r_D$（$\\Omega$）；(3) 流过二极管的交流电流有效值 $I_d$（$\\text{mA}$）。`,
      blanks: [
        { label: '$I_D\\;(\\text{mA})$', answer: fmt(idMa), aliases: makeNumericAliases(idMa, 'mA', 2) },
        { label: '$r_D\\;(\\Omega)$', answer: fmt(rd, 1), aliases: makeNumericAliases(rd, 'Ω', 1) },
        { label: '$I_d\\;(\\text{mA})$', answer: fmt(idAcMa), aliases: makeNumericAliases(idAcMa, 'mA', 2) }
      ],
      solution: `(1) 直流通路：$I_D = \\frac{V - U_D}{R} = \\frac{${vcc} - 0.7}{${rK}\\text{k}\\Omega} \\approx ${fmt(idMa)}\\text{mA}$\n(2) 微变电阻：$r_D \\approx \\frac{U_T}{I_D} = \\frac{26\\text{mV}}{${fmt(idMa)}\\text{mA}} \\approx ${fmt(rd, 1)}\\Omega$\n(3) 交流通路：$I_d = \\frac{U_i}{r_D} = \\frac{${uiMv}\\text{mV}}{${fmt(rd, 1)}\\Omega} \\approx ${fmt(idAcMa)}\\text{mA}$`
    };
  },

  'ae-hw-4': () => {
    const uz = pick([5, 6, 8, 9]);
    const rK = pick([0.5, 1]);
    const rlK = pick([0.5, 1, 2]);
    const izMin = 5;
    const izMax = 30;
    const ilMa = uz / rlK;
    const uiLow = round(uz * 1.1, 1);
    const uiMid = round(uz + rK * (ilMa + 12), 1);
    const uoLow = (uiLow * rlK) / (rK + rlK);
    const irMid = (uiMid - uz) / rK;
    const izMid = irMid - ilMa;
    return {
      title: '习题 1.6 · 稳压管限流与稳压区间校验（改数版）',
      prompt: `稳压管稳定电压 $U_Z=${uz}\\text{V}$，$I_{Z\\min}=${izMin}\\text{mA}$，$I_{Z\\max}=${izMax}\\text{mA}$，限流电阻 $R=${rK}\\text{k}\\Omega$，负载电阻 $R_L=${rlK}\\text{k}\\Omega$。\n(1) 当 $U_I=${uiLow}\\text{V}$ 时，求输出电压 $U_O$（$\\text{V}$）；\n(2) 当 $U_I=${uiMid}\\text{V}$ 时，求稳压管电流 $I_Z$（$\\text{mA}$）及输出电压 $U_O$（$\\text{V}$）。`,
      blanks: [
        { label: '(1) $U_O\\;(\\text{V})$', answer: fmt(uoLow), aliases: makeNumericAliases(uoLow, 'V', 2) },
        { label: '(2) $I_Z\\;(\\text{mA})$', answer: fmt(izMid, 1), aliases: makeNumericAliases(izMid, 'mA', 1) },
        { label: '(2) $U_O\\;(\\text{V})$', answer: String(uz), aliases: makeNumericAliases(uz, 'V', 1) }
      ],
      solution: `(1) 开路分压 $U_O' = ${uiLow}\\times\\frac{${rlK}}{${rK}+${rlK}} \\approx ${fmt(uoLow)}\\text{V} < U_Z=${uz}\\text{V}$，稳压管截止，故 $U_O \\approx ${fmt(uoLow)}\\text{V}$。\n(2) 总电流 $I_R = \\frac{${uiMid}-${uz}}{${rK}\\text{k}\\Omega}=${fmt(irMid, 1)}\\text{mA}$，负载电流 $I_L = \\frac{${uz}}{${rlK}\\text{k}\\Omega}=${fmt(ilMa, 1)}\\text{mA}$，故 $I_Z = I_R - I_L = ${fmt(izMid, 1)}\\text{mA} \\in [${izMin},${izMax}]\\text{mA}$，正常稳压，$U_O=${uz}\\text{V}$。`
    };
  },

  'ae-hw-5': () => {
    const vcc = pick([12, 15, 18]);
    const rbK = pick([200, 300, 400, 500]);
    const rcK = pick([2, 3, 4]);
    const beta = pick([50, 60, 80, 100]);
    const ibUa = ((vcc - 0.7) / rbK) * 1000;
    const icMa = (beta * ibUa) / 1000;
    const uc = Math.max(0.3, vcc - icMa * rcK);
    const isSat = vcc - icMa * rcK <= 0.5;
    return {
      title: '习题 2.6 · 共射电路静态电位与故障三态计算（改数版）',
      prompt: `固定偏置 NPN 共射电路：$V_{CC}=${vcc}\\text{V}$，$R_b=${rbK}\\text{k}\\Omega$，$R_c=${rcK}\\text{k}\\Omega$，$\\beta=${beta}$，$U_{BE}=0.7\\text{V}$，$U_{CES}=0.3\\text{V}$。\n求：(1) 正常时集电极静态电位 $U_C$（$\\text{V}$）；(2) 若 $R_b$ 开路，测得 $U_C$ 为多少 $\\text{V}$？`,
      blanks: [
        { label: '(1) 正常 $U_C\\;(\\text{V})$', answer: fmt(uc), aliases: makeNumericAliases(uc, 'V', 2) },
        { label: '(2) $R_b$ 开路 $U_C\\;(\\text{V})$', answer: String(vcc), aliases: makeNumericAliases(vcc, 'V', 1) }
      ],
      solution: `(1) $I_{BQ}=\\frac{${vcc}-0.7}{${rbK}\\text{k}\\Omega}\\approx ${fmt(ibUa, 1)}\\mu\\text{A}$，$\\beta I_{BQ}\\approx ${fmt(icMa)}\\text{mA}$。${
        isSat
          ? `因为 $V_{CC}-\\beta I_{BQ}R_c \\le U_{CES}$，管子饱和，故 $U_C = U_{CES} = 0.3\\text{V}$。`
          : `故 $U_C = V_{CC}-I_{CQ}R_c = ${vcc}-${fmt(icMa)}\\times ${rcK}\\approx ${fmt(uc)}\\text{V}$（处于放大区）。`
      }\n(2) $R_b$ 开路时 $I_B=0$，晶体管截止，$U_C = V_{CC} = ${vcc}\\text{V}$。`
    };
  },

  'ae-hw-6': () => {
    const vcc = pick([12, 15]);
    const rbK = pick([150, 200, 300]);
    const reK = pick([2, 3, 4]);
    const rlK = pick([2, 3, 6]);
    const rsK = pick([1, 2]);
    const beta = pick([60, 80, 100]);
    const rbeK = 1;
    const ibUa = ((vcc - 0.7) / (rbK + (1 + beta) * reK)) * 1000;
    const ieMa = ((1 + beta) * ibUa) / 1000;
    const uce = vcc - ieMa * reK;
    const rlPrimeK = (reK * rlK) / (reK + rlK);
    const riBranch = rbeK + (1 + beta) * rlPrimeK;
    const riK = (rbK * riBranch) / (rbK + riBranch);
    const au = ((1 + beta) * rlPrimeK) / riBranch;
    const rbParRs = (rbK * rsK) / (rbK + rsK);
    const roOhm = ((reK * 1000) * (((rbeK + rbParRs) * 1000) / (1 + beta))) / (reK * 1000 + ((rbeK + rbParRs) * 1000) / (1 + beta));
    return {
      title: '习题 2.12 · 共集放大电路（射随器）静动态重算（改数版）',
      prompt: `共集放大电路：$V_{CC}=+${vcc}\\text{V}$，$R_b=${rbK}\\text{k}\\Omega$，$R_e=${reK}\\text{k}\\Omega$，$R_L=${rlK}\\text{k}\\Omega$，$R_s=${rsK}\\text{k}\\Omega$，$\\beta=${beta}$，$r_{be}=1\\text{k}\\Omega$，$U_{BEQ}=0.7\\text{V}$。\n求：(1) $I_{EQ}$（$\\text{mA}$）；(2) 带载输入电阻 $R_i$（$\\text{k}\\Omega$）；(3) 输出电阻 $R_o$（$\\Omega$）。`,
      blanks: [
        { label: '$I_{EQ}\\;(\\text{mA})$', answer: fmt(ieMa), aliases: makeNumericAliases(ieMa, 'mA', 2) },
        { label: '$R_i\\;(\\text{k}\\Omega)$', answer: fmt(riK, 1), aliases: makeNumericAliases(riK, 'kΩ', 1) },
        { label: '$R_o\\;(\\Omega)$', answer: fmt(roOhm, 1), aliases: makeNumericAliases(roOhm, 'Ω', 1) }
      ],
      solution: `(1) $I_{BQ}=\\frac{${vcc}-0.7}{${rbK}+${1 + beta}\\times ${reK}}\\approx ${fmt(ibUa, 1)}\\mu\\text{A}$，$I_{EQ}=(1+\\beta)I_{BQ}\\approx ${fmt(ieMa)}\\text{mA}$，$U_{CEQ}\\approx ${fmt(uce)}\\text{V}$。\n(2) $R_L'=R_e\\parallel R_L=${fmt(rlPrimeK)}\\text{k}\\Omega$，$R_i=R_b\\parallel[r_{be}+(1+\\beta)R_L']\\approx ${fmt(riK, 1)}\\text{k}\\Omega$，$A_u\\approx ${fmt(au, 3)}$。\n(3) $R_o=R_e\\parallel\\frac{r_{be}+R_b\\parallel R_s}{1+\\beta}\\approx ${fmt(roOhm, 1)}\\Omega$。`
    };
  },

  'ae-hw-7': () => {
    const vdd = pick([12, 15, 20]);
    const uth = pick([1, 2]);
    const vgg = uth + pick([1, 2]);
    const ido = pick([1, 2]);
    const rdK = pick([2, 3, 4]);
    const idq = ido * (vgg / uth - 1) ** 2;
    const uds = vdd - idq * rdK;
    const gm = (2 / uth) * Math.sqrt(ido * idq);
    const au = -gm * rdK;
    return {
      title: '习题 2.16 · 增强型 NMOS 共源放大电路（改数版）',
      prompt: `增强型 NMOS 共源电路：$V_{DD}=${vdd}\\text{V}$，$R_d=${rdK}\\text{k}\\Omega$，$V_{GG}=${vgg}\\text{V}$，管子参数 $U_{GS(\\text{th})}=${uth}\\text{V}$，$I_{DO}=${ido}\\text{mA}$（$i_D=I_{DO}(\\frac{u_{GS}}{U_{GS(\\text{th})}}-1)^2$）。\n求：(1) 静态漏极电流 $I_{DQ}$（$\\text{mA}$）；(2) 跨导 $g_m$（$\\text{mS}$）；(3) 电压放大倍数 $A_u$（别忘负号）。`,
      blanks: [
        { label: '$I_{DQ}\\;(\\text{mA})$', answer: fmt(idq), aliases: makeNumericAliases(idq, 'mA', 2) },
        { label: '$g_m\\;(\\text{mS})$', answer: fmt(gm), aliases: makeNumericAliases(gm, 'mS', 2) },
        { label: '$A_u$', answer: fmt(au), aliases: makeNumericAliases(au, '', 2) }
      ],
      solution: `(1) $U_{GSQ}=V_{GG}=${vgg}\\text{V}$，$I_{DQ}=${ido}\\times(${vgg}/${uth}-1)^2=${fmt(idq)}\\text{mA}$，$U_{DSQ}=${vdd}-${fmt(idq)}\\times ${rdK}=${fmt(uds)}\\text{V}$（在恒流区）。\n(2) $g_m=\\frac{2}{U_{GS(\\text{th})}}\\sqrt{I_{DO}I_{DQ}}=\\frac{2}{${uth}}\\sqrt{${ido}\\times ${fmt(idq)}}=${fmt(gm)}\\text{mS}$。\n(3) $A_u=-g_m R_d = -${fmt(gm)}\\times ${rdK} = ${fmt(au)}$。`
    };
  },

  'ae-hw-12': () => {
    const beta = pick([80, 100, 120, 140]);
    const rbeK = pick([2, 2.5, 4]);
    const rcK = pick([5, 8, 10]);
    const ui1 = pick([20, 30, 40]);
    const ui2 = pick([10, 15, 20]);
    const uid = ui1 - ui2;
    const uic = (ui1 + ui2) / 2;
    const ad = -(beta * rcK) / (2 * rbeK);
    const duoV = (ad * uid) / 1000;
    return {
      title: '习题 3.6 · 恒流源差分放大电路双入单出（改数版）',
      prompt: `对称恒流源差分放大电路：$T_1,T_2$ 参数 $\\beta=${beta}$，$r_{be}=${rbeK}\\text{k}\\Omega$，$R_c=${rcK}\\text{k}\\Omega$，理想恒流源。输入 $u_{I1}=${ui1}\\text{mV}$，$u_{I2}=${ui2}\\text{mV}$，从 $T_1$ 集电极单端输出。\n求：(1) 差模输入 $u_{Id}$（$\\text{mV}$）；(2) 双入单出差模增益 $A_d$；(3) 输出动态电压 $\\Delta u_O$（$\\text{V}$）。`,
      blanks: [
        { label: '$u_{Id}\\;(\\text{mV})$', answer: fmt(uid, 1), aliases: makeNumericAliases(uid, 'mV', 1) },
        { label: '$A_d$', answer: fmt(ad, 1), aliases: makeNumericAliases(ad, '', 1) },
        { label: '$\\Delta u_O\\;(\\text{V})$', answer: fmt(duoV), aliases: makeNumericAliases(duoV, 'V', 2) }
      ],
      solution: `(1) $u_{Id}=u_{I1}-u_{I2}=${ui1}-${ui2}=${uid}\\text{mV}$，$u_{Ic}=\\frac{${ui1}+${ui2}}{2}=${uic}\\text{mV}$。\n(2) 理想恒流源 $A_c=0$；双入单出 $A_d=-\\frac{\\beta R_c}{2r_{be}}=-\\frac{${beta}\\times ${rcK}}{2\\times ${rbeK}}=${fmt(ad, 1)}$。\n(3) $\\Delta u_O = A_d u_{Id} = ${fmt(ad, 1)}\\times ${uid}\\text{mV} = ${fmt(duoV)}\\text{V}$。`
    };
  },

  'ae-hw-13': () => {
    const beta = pick([80, 100, 120]);
    const ioMa = pick([1, 2, 4]);
    const rcK = pick([4, 5.6, 6.8]);
    const reOhm = pick([100, 150, 200]);
    const ieMa = ioMa / 2;
    const rbeOhm = 200 + (1 + beta) * (26 / ieMa);
    const riK = (2 * (rbeOhm + (1 + beta) * reOhm)) / 1000;
    const adDouble = -(beta * rcK * 1000) / (rbeOhm + (1 + beta) * reOhm);
    return {
      title: '作业 7.2.7 · 带射极电阻恒流源差分放大（改数版）',
      prompt: `带射极电阻的对称恒流源差分电路：$I_O=${ioMa}\\text{mA}$，$R_c=${rcK}\\text{k}\\Omega$，$R_{e1}=R_{e2}=${reOhm}\\Omega$，$\\beta=${beta}$，$r_{bb'}=200\\Omega$。\n求：(1) 单管 $r_{be}$（$\\Omega$）；(2) 双端输入电阻 $R_{id}$（$\\text{k}\\Omega$）；(3) 双端输出差模增益 $A_{ud}$。`,
      blanks: [
        { label: '$r_{be}\\;(\\Omega)$', answer: fmt(rbeOhm, 0), aliases: makeNumericAliases(rbeOhm, 'Ω', 0) },
        { label: '$R_{id}\\;(\\text{k}\\Omega)$', answer: fmt(riK, 1), aliases: makeNumericAliases(riK, 'kΩ', 1) },
        { label: '$A_{ud}$', answer: fmt(adDouble, 1), aliases: makeNumericAliases(adDouble, '', 1) }
      ],
      solution: `(1) $I_{EQ}=\\frac{I_O}{2}=${ieMa}\\text{mA}$，$r_{be}=200+(1+${beta})\\frac{26}{${ieMa}}\\approx ${fmt(rbeOhm, 0)}\\Omega$。\n(2) $R_{id}=2[r_{be}+(1+\\beta)R_e]=2[${fmt(rbeOhm, 0)}+${1 + beta}\\times ${reOhm}]\\approx ${fmt(riK, 1)}\\text{k}\\Omega$。\n(3) $A_{ud}=-\\frac{\\beta R_c}{r_{be}+(1+\\beta)R_e}\\approx ${fmt(adDouble, 1)}$。`
    };
  },

  'ae-hw-21': () => {
    const r1K = pick([10, 20]);
    const r2K = pick([40, 60, 80, 90]);
    const uom = pick([12, 14]);
    const ui = pick([1, 2, 3]);
    const auf = 1 + r2K / r1K;
    const rawUo = auf * ui;
    const uo = Math.min(uom, rawUo);
    return {
      title: '习题 5.10 · 同相负反馈运放与限幅计算（改数版）',
      prompt: `理想运放同相比例电路：$R_1=${r1K}\\text{k}\\Omega$，$R_2=${r2K}\\text{k}\\Omega$，最大输出幅值 $\\pm U_{OM}=\\pm ${uom}\\text{V}$，输入 $u_I=+${ui}\\text{V}$。\n求：(1) 闭环电压增益 $A_{uf}$；(2) 实际输出电压 $u_O$（$\\text{V}$，注意饱和限幅！）；(3) 若 $R_1$ 开路，$u_O$ 为多少 $\\text{V}$？`,
      blanks: [
        { label: '$A_{uf}$', answer: fmt(auf, 1), aliases: makeNumericAliases(auf, '', 1) },
        { label: '$u_O\\;(\\text{V})$', answer: fmt(uo, 1), aliases: makeNumericAliases(uo, 'V', 1) },
        { label: '$R_1$ 开路 $u_O\\;(\\text{V})$', answer: String(ui), aliases: makeNumericAliases(ui, 'V', 1) }
      ],
      solution: `(1) $A_{uf}=1+\\frac{R_2}{R_1}=1+\\frac{${r2K}}{${r1K}}=${fmt(auf, 1)}$。\n(2) 线性计算值 ${fmt(rawUo, 1)}\\text{V}${rawUo > uom ? ` > U_{OM}=${uom}\\text{V}，故饱和限幅 u_O = ${uom}\\text{V}` : ` \\le U_{OM}，故 u_O = ${fmt(uo, 1)}\\text{V}`}。\n(3) $R_1$ 开路退化为电压跟随器，$u_O = u_I = ${ui}\\text{V}$。`
    };
  },

  'ae-hw-22': () => {
    const auf = pick([10, 20, 25, 50]);
    const dA = pick([1, 2, 5]);
    const depth = pick([50, 100, 200]);
    const dAuf = round(dA / depth, 4);
    const au = auf * depth;
    const f = (depth - 1) / au;
    return {
      title: '习题 5.11 · 负反馈增益稳定性反求 Au 与 F（改数版）',
      prompt: `电压串联负反馈放大电路闭环增益 $A_{uf}=${auf}$，当开环增益 $A_u$ 相对变化率为 $${dA}\\%$ 时，闭环增益 $A_{uf}$ 相对变化率为 $${dAuf}\\%$。\n求：(1) 反馈深度 $1+A_u F$；(2) 开环放大倍数 $A_u$；(3) 反馈系数 $F$（保留 4 位小数）。`,
      blanks: [
        { label: '$1+A_u F$', answer: String(depth), aliases: makeNumericAliases(depth, '', 0) },
        { label: '$A_u$', answer: String(au), aliases: makeNumericAliases(au, '', 0) },
        { label: '$F$', answer: fmt(f, 4), aliases: makeNumericAliases(f, '', 4) }
      ],
      solution: `(1) 由 $\\frac{\\mathrm{d}A_{uf}}{A_{uf}}=\\frac{1}{1+A_u F}\\frac{\\mathrm{d}A_u}{A_u}$，得 $1+A_u F = \\frac{${dA}\\%}{${dAuf}\\%}=${depth}$。\n(2) $A_u = A_{uf}(1+A_u F) = ${auf}\\times ${depth} = ${au}$。\n(3) $F = \\frac{(1+A_u F)-1}{A_u} = \\frac{${depth - 1}}{${au}} \\approx ${fmt(f, 4)}$。`
    };
  },

  'ae-hw-25': () => {
    const rK = pick([50, 100, 200]);
    const cUf = pick([0.1, 0.2]);
    const rcMs = round(rK * cUf, 1);
    const uiAmp = pick([2, 4, 5]);
    const t1 = pick([5, 10]);
    const t2 = t1 + pick([10, 20]);
    const u1 = -(uiAmp / rcMs) * t1;
    const u2 = u1 + (uiAmp / rcMs) * (t2 - t1);
    return {
      title: '习题 6.11 · 反相积分运算电路分段计算（改数版）',
      prompt: `反相积分电路：$R=${rK}\\text{k}\\Omega$，$C=${cUf}\\mu\\text{F}$，$t=0$ 时 $u_O(0)=0$。输入方波在 $0\\sim ${t1}\\text{ms}$ 为 $+${uiAmp}\\text{V}$，在 $${t1}\\sim ${t2}\\text{ms}$ 为 $-${uiAmp}\\text{V}$。\n求：(1) 时间常数 $RC$（$\\text{ms}$）；(2) $t=${t1}\\text{ms}$ 时的 $u_O$（$\\text{V}$）；(3) $t=${t2}\\text{ms}$ 时的 $u_O$（$\\text{V}$）。`,
      blanks: [
        { label: '$RC\\;(\\text{ms})$', answer: fmt(rcMs, 1), aliases: makeNumericAliases(rcMs, 'ms', 1) },
        { label: `$u_O(${t1}\\text{ms})\\;(\\text{V})$`, answer: fmt(u1), aliases: makeNumericAliases(u1, 'V', 2) },
        { label: `$u_O(${t2}\\text{ms})\\;(\\text{V})$`, answer: fmt(u2), aliases: makeNumericAliases(u2, 'V', 2) }
      ],
      solution: `(1) $RC = ${rK}\\text{k}\\Omega \\times ${cUf}\\mu\\text{F} = ${rcMs}\\text{ms}$。\n(2) $u_O(${t1})=0-\\frac{${uiAmp}}{${rcMs}}\\times ${t1}=${fmt(u1)}\\text{V}$。\n(3) $u_O(${t2})=${fmt(u1)}-\\frac{-${uiAmp}}{${rcMs}}\\times (${t2}-${t1})=${fmt(u2)}\\text{V}$。`
    };
  },

  'ae-hw-30': () => {
    const r1K = pick([10, 15, 20]);
    const r2K = pick([20, 30, 40]);
    const cUf = pick([0.1, 0.2]);
    const uom = pick([10, 12, 14]);
    const ut = uom * 0.5; // F = 1/2 -> ln(3)
    const ln3 = Math.log(3);
    const t1Ms = r1K * cUf * ln3;
    const t2Ms = r2K * cUf * ln3;
    const tMs = t1Ms + t2Ms;
    const duty = (t1Ms / tMs) * 100;
    return {
      title: '习题 7.17 · 占空比可调矩形波发生器（配姬清影 P162 三要素法）',
      prompt: `占空比可调矩形波发生器：$R_1=${r1K}\\text{k}\\Omega$，$R_2=${r2K}\\text{k}\\Omega$，$C=${cUf}\\mu\\text{F}$，同相端两分压电阻相等（$F=0.5$），运放最大输出 $\\pm U_{OM}=\\pm ${uom}\\text{V}$（忽略二极管压降）。\n求：(1) 上门限电压 $+U_T$（$\\text{V}$）；(2) 振荡周期 $T$（$\\text{ms}$，提示 $\\ln 3\\approx 1.1$）；(3) 占空比 $q$（$\\%$）。`,
      blanks: [
        { label: '$+U_T\\;(\\text{V})$', answer: fmt(ut, 1), aliases: makeNumericAliases(ut, 'V', 1) },
        { label: '$T\\;(\\text{ms})$', answer: fmt(tMs, 2), aliases: makeNumericAliases(tMs, 'ms', 1) },
        { label: '$q\\;(\\%)$', answer: fmt(duty, 1), aliases: makeNumericAliases(duty, '%', 1) }
      ],
      solution: `(1) $\\pm U_T = \\pm F U_{OM} = \\pm 0.5\\times ${uom} = \\pm ${ut}\\text{V}$。\n(2) 姬清影 P162 三要素简便法：$T_1 = R_1 C\\ln\\frac{1+F}{1-F} = ${r1K}\\times ${cUf}\\times \\ln 3 \\approx ${fmt(t1Ms)}\\text{ms}$，$T_2 = R_2 C\\ln 3 \\approx ${fmt(t2Ms)}\\text{ms}$，周期 $T=T_1+T_2\\approx ${fmt(tMs)}\\text{ms}$。\n(3) 占空比 $q = \\frac{T_1}{T_1+T_2} = \\frac{R_1}{R_1+R_2} = \\frac{${r1K}}{${r1K + r2K}} \\approx ${fmt(duty, 1)}\\%$。`
    };
  },

  'ae-hw-34': () => {
    const vcc = pick([12, 15, 18, 20]);
    const rl = pick([4, 8]);
    const pom = (vcc * vcc) / (2 * rl);
    const pt1Max = 0.2 * pom;
    const ubrMin = 2 * vcc;
    return {
      title: '第 8 章例 4.3.1 · 理想 OCL 功放功率与选管三红线（改数版）',
      prompt: `理想甲乙类双电源 OCL 功放：$\\pm V_{CC}=\\pm ${vcc}\\text{V}$，$R_L=${rl}\\Omega$，忽略饱和压降。\n求：(1) 最大不失真输出功率 $P_{om}$（$\\text{W}$）；(2) 单管最大管耗 $P_{T1\\max}$（$\\text{W}$）；(3) 功放管耐压 $|U_{(BR)CEO}|$ 至少需大于多少 $\\text{V}$？`,
      blanks: [
        { label: '$P_{om}\\;(\\text{W})$', answer: fmt(pom, 2), aliases: makeNumericAliases(pom, 'W', 1) },
        { label: '$P_{T1\\max}\\;(\\text{W})$', answer: fmt(pt1Max, 2), aliases: makeNumericAliases(pt1Max, 'W', 1) },
        { label: '$|U_{(BR)CEO}|>\\;(\\text{V})$', answer: String(ubrMin), aliases: makeNumericAliases(ubrMin, 'V', 0) }
      ],
      solution: `(1) $P_{om}=\\frac{V_{CC}^2}{2R_L}=\\frac{${vcc}^2}{2\\times ${rl}}=${fmt(pom, 2)}\\text{W}$。\n(2) $P_{T1\\max}\\approx 0.2 P_{om}=${fmt(pt1Max, 2)}\\text{W}$。\n(3) 选管耐压红线：$|U_{(BR)CEO}| > 2V_{CC} = ${ubrMin}\\text{V}$。`
    };
  },

  'ae-hw-35': () => {
    const vcc = pick([12, 15, 18]);
    const uces = pick([1, 2]);
    const r3 = pick([0.5, 1]);
    const rl = pick([4, 8]);
    const uomax = ((vcc - uces) * rl) / (r3 + rl);
    const pom = (uomax * uomax) / (2 * rl);
    const eta = (Math.PI / 4) * (uomax / vcc) * 100;
    return {
      title: '第 8 章例 4.3.2 · 计入 UCES 与射极电阻的 OCL（改数版）',
      prompt: `甲乙类 OCL 功放：$V_{CC}=${vcc}\\text{V}$，$|U_{CES}|=${uces}\\text{V}$，射极电阻 $R_3=R_4=${r3}\\Omega$，$R_L=${rl}\\Omega$。\n求：(1) 负载最大不失真输出电压峰值 $U_{omax}$（$\\text{V}$）；(2) 最大输出功率 $P_{om}$（$\\text{W}$）；(3) 最高效率 $\\eta_{\\max}$（$\\%$）。`,
      blanks: [
        { label: '$U_{omax}\\;(\\text{V})$', answer: fmt(uomax), aliases: makeNumericAliases(uomax, 'V', 1) },
        { label: '$P_{om}\\;(\\text{W})$', answer: fmt(pom), aliases: makeNumericAliases(pom, 'W', 1) },
        { label: '$\\eta_{\\max}\\;(\\%)$', answer: fmt(eta, 1), aliases: makeNumericAliases(eta, '%', 1) }
      ],
      solution: `(1) $U_{omax}=\\frac{V_{CC}-|U_{CES}|}{R_3+R_L}R_L=\\frac{${vcc}-${uces}}{${r3}+${rl}}\\times ${rl}\\approx ${fmt(uomax)}\\text{V}$。\n(2) $P_{om}=\\frac{U_{omax}^2}{2R_L}\\approx ${fmt(pom)}\\text{W}$。\n(3) $\\eta_{\\max}=\\frac{\\pi}{4}\\frac{U_{omax}}{V_{CC}}\\approx ${fmt(eta, 1)}\\%$。`
    };
  }
};

/* ==================== PROBABILITY (7 HIGH-FREQ MOTIFS, ALIGNED WITH probabilityMotifs.js) ==================== */

const PROB_VARIANTS = {
  'bayes': () => {
    const p1 = pick([0.2, 0.25, 0.3, 0.4]);
    const p2 = pick([0.3, 0.35, 0.4]);
    const p3 = round(1 - p1 - p2, 2);
    const d1 = pick([0.02, 0.04, 0.05]);
    const d2 = pick([0.02, 0.03, 0.04]);
    const d3 = pick([0.01, 0.02, 0.03]);
    const pb = p1 * d1 + p2 * d2 + p3 * d3;
    const post1 = (p1 * d1) / pb;
    return {
      title: '母题 1 · 全概率与贝叶斯公式（换数快算）',
      prompt: `甲、乙、丙三台机器产量占比分别为 $${Math.round(p1 * 100)}\\%,\\;${Math.round(p2 * 100)}\\%,\\;${Math.round(p3 * 100)}\\%$，次品率分别为 $${Math.round(d1 * 100)}\\%,\\;${Math.round(d2 * 100)}\\%,\\;${Math.round(d3 * 100)}\\%$。\n求：(1) 任取一件为次品的概率 $P(B)$（保留 4 位小数）；(2) 已知为次品，来自甲机器的概率 $P(A_1\\mid B)$（保留 3 位小数）。`,
      blanks: [
        { label: '$P(B)$', answer: fmt(pb, 4), aliases: makeNumericAliases(pb, '', 3) },
        { label: '$P(A_1\\mid B)$', answer: fmt(post1, 3), aliases: makeNumericAliases(post1, '', 2) }
      ],
      solution: `(1) 全概率：$P(B)=${p1}\\times ${d1}+${p2}\\times ${d2}+${p3}\\times ${d3}=${fmt(pb, 4)}$。\n(2) 贝叶斯：$P(A_1\\mid B)=\\frac{${p1}\\times ${d1}}{${fmt(pb, 4)}}\\approx ${fmt(post1, 3)}$。`
    };
  },

  'density-const': () => {
    const k = pick([1, 2, 3]);
    const b = pick([1, 2]);
    const c = (k + 1) / b ** (k + 1);
    const ex = ((k + 1) / (k + 2)) * b;
    return {
      title: '母题 2 · 连续型密度定常数 c 与期望（换数快算）',
      prompt: `设连续型随机变量 $X$ 密度为 $f(x)=cx^${k}\\;(0<x<${b})$，其余处为 $0$。求：(1) 常数 $c$；(2) 数学期望 $E(X)$（支持分数或保留 2 位小数）。`,
      blanks: [
        { label: '$c$', answer: `${k + 1}/${b ** (k + 1)}`, aliases: makeNumericAliases(c, '', 3) },
        { label: '$E(X)$', answer: `${(k + 1) * b}/${k + 2}`, aliases: makeNumericAliases(ex, '', 2) }
      ],
      solution: `(1) 由 $\\int_0^{${b}} cx^${k}\\,\\mathrm{d}x = c\\frac{${b}^{${k + 1}}}{${k + 1}} = 1$ 得 $c = \\frac{${k + 1}}{${b ** (k + 1)}} = ${fmt(c, 3)}$。\n(2) $E(X)=\\int_0^{${b}} cx^{${k + 1}}\\,\\mathrm{d}x = \\frac{${k + 1}}{${k + 2}}\\times ${b} \\approx ${fmt(ex, 2)}$。`
    };
  },

  'func-dist': () => {
    const a = pick([2, 3, 4]);
    const b = pick([1, 2, 3]);
    const uLow = 0;
    const uHigh = pick([2, 4]);
    // X ~ U(0, uHigh), Y = aX + b -> Y ~ U(b, a*uHigh + b)
    const yMin = b;
    const yMax = a * uHigh + b;
    const fy = 1 / (yMax - yMin);
    const midY = (yMin + yMax) / 2;
    const pLess = 0.5;
    return {
      title: '母题 3 · 随机变量函数分布 Y=aX+b（换数快算）',
      prompt: `设随机变量 $X\\sim U(${uLow},\\;${uHigh})$，令 $Y=${a}X+${b}$。\n利用分布函数法求：(1) $Y$ 的有效取值上界 $y_{\\max}$；(2) $Y$ 在区间 $(${yMin},\\;y_{\\max})$ 内的概率密度常数值 $f_Y(y)$；(3) $P(Y\\le ${midY})$。`,
      blanks: [
        { label: '$y_{\\max}$', answer: String(yMax), aliases: [String(yMax)] },
        { label: '$f_Y(y)$', answer: `1/${yMax - yMin}`, aliases: makeNumericAliases(fy, '', 4) },
        { label: `$P(Y\\le ${midY})$`, answer: '0.5', aliases: ['1/2', '0.5'] }
      ],
      solution: `(1) 当 $0<x<${uHigh}$ 时，${yMin} < y = ${a}x+${b} < ${yMax}$，故 $y_{\\max}=${yMax}$。\n(2) 分布函数法：$F_Y(y)=P(${a}X+${b}\\le y)=P\\left(X\\le \\frac{y-${b}}{${a}}\\right)=F_X\\left(\\frac{y-${b}}{${a}}\\right)$。求导得 $f_Y(y)=\\frac{1}{${a}}f_X\\left(\\frac{y-${b}}{${a}}\\right)=\\frac{1}{${a}}\\cdot\\frac{1}{${uHigh}}=\\frac{1}{${yMax - yMin}}\\approx ${fmt(fy, 4)}$（${yMin}<y<${yMax}$）。\n(3) $Y$ 在 $(${yMin},${yMax})$ 上服从均匀分布，中点处 $P(Y\\le ${midY})=${pLess}$。`
    };
  },

  '2d-uniform': () => {
    const a = pick([2, 3, 4]);
    const area = (a * a) / 2;
    const c = 1 / area;
    return {
      title: '母题 4 · 二维三角形区域均匀分布（换数快算）',
      prompt: `设 $(X,Y)$ 在三角形区域 $D=\\{(x,y)\\mid 0<y<x<${a}\\}$ 上服从均匀分布。求：(1) 联合密度常数值 $f(x,y)$；(2) $P(X<${a / 2})$。`,
      blanks: [
        { label: '$f(x,y)$', answer: `1/${area}`, aliases: makeNumericAliases(c, '', 3) },
        { label: `$P(X<${a / 2})$`, answer: '0.25', aliases: ['1/4', '0.25'] }
      ],
      solution: `(1) 区域面积 $S_D=\\frac{1}{2}\\times ${a}\\times ${a}=${area}$，故区域内 $f(x,y)=\\frac{1}{${area}}\\approx ${fmt(c, 3)}$。\n(2) 相似三角形边长比为 $1:2$，面积比为 $1:4$，故 $P(X<${a / 2})=\\frac{1}{4}=0.25$。`
    };
  },

  'binomial': () => {
    const n = pick([10, 20, 25, 50]);
    const p = pick([0.2, 0.3, 0.4, 0.6]);
    const ex = n * p;
    const dx = n * p * (1 - p);
    const ex2 = dx + ex * ex;
    return {
      title: '母题 5 · 二项分布期望、方差与 E(X²)（换数快算）',
      prompt: `设随机变量 $X\\sim B(${n},\\;${p})$，求 $E(X)$、$D(X)$ 与 $E(X^2)$。`,
      blanks: [
        { label: '$E(X)$', answer: fmt(ex, 2), aliases: makeNumericAliases(ex, '', 1) },
        { label: '$D(X)$', answer: fmt(dx, 2), aliases: makeNumericAliases(dx, '', 1) },
        { label: '$E(X^2)$', answer: fmt(ex2, 2), aliases: makeNumericAliases(ex2, '', 1) }
      ],
      solution: `$E(X)=np=${n}\\times ${p}=${fmt(ex, 2)}$；$D(X)=np(1-p)=${fmt(dx, 2)}$；$E(X^2)=D(X)+[E(X)]^2=${fmt(dx, 2)}+${fmt(ex * ex, 2)}=${fmt(ex2, 2)}$。`
    };
  },

  'poisson': () => {
    const k = pick([2, 3, 4, 5]);
    const lam = k;
    return {
      title: '母题 6 · 泊松分布参数反求与 E(X²)（换数快算）',
      prompt: `设 $X\\sim P(\\lambda)$（$\\lambda>0$），已知 $P(X=${k - 1})=P(X=${k})$，求参数 $\\lambda$ 及 $E(X^2)$。`,
      blanks: [
        { label: '$\\lambda$', answer: String(lam), aliases: [String(lam)] },
        { label: '$E(X^2)$', answer: String(lam + lam * lam), aliases: [String(lam + lam * lam)] }
      ],
      solution: `由相邻项比值 $\\frac{P(X=${k})}{P(X=${k - 1})}=\\frac{\\lambda}{${k}}=1$ 得 $\\lambda=${lam}$；泊松分布 $E(X)=D(X)=\\lambda=${lam}$，故 $E(X^2)=\\lambda+\\lambda^2=${lam + lam * lam}$。`
    };
  },

  'clt': () => {
    const n = pick([36, 64, 100]);
    const mu = pick([50, 100, 150]);
    const sigma = pick([6, 8, 10]);
    const zVal = pick([1, 2]);
    const bound = mu * n + zVal * Math.sqrt(n) * sigma;
    const phi = zVal === 1 ? 0.8413 : 0.9772;
    return {
      title: '母题 7 · 中心极限定理正态近似（换数快算）',
      prompt: `设独立同分布 $X_1,\\dots,X_{${n}}$ 的均值 $\\mu=${mu}$、标准差 $\\sigma=${sigma}$，记 $S_{${n}}=\\sum_{i=1}^{${n}}X_i$。\n利用中心极限定理求 $P(S_{${n}}\\le ${bound})$（已知 $\\Phi(1)=0.8413,\\;\\Phi(2)=0.9772$）。`,
      blanks: [
        { label: '标准化 $z$ 值', answer: String(zVal), aliases: [String(zVal)] },
        { label: `$P(S_{${n}}\\le ${bound})$`, answer: String(phi), aliases: makeNumericAliases(phi, '', 3) }
      ],
      solution: `标准化：$z=\\frac{${bound}-${n}\\times ${mu}}{\\sqrt{${n}}\\times ${sigma}}=\\frac{${bound - n * mu}}{${Math.sqrt(n) * sigma}}=${zVal}$，故 $P(S_{${n}}\\le ${bound})\\approx \\Phi(${zVal})=${phi}$。`
    };
  }
};

/* ==================== STATISTICS (48H PROBABILITY & STATISTICS VARIANTS) ==================== */

const STAT_VARIANTS = {
  'mle-param': () => {
    const k = pick([1, 2, 3]); // Gamma(k, lambda) -> E(X) = k / lambda, MLE = k / xbar
    const xbar = pick([0.5, 1, 2, 4, 5]);
    const est = Number((k / xbar).toFixed(4));
    const density =
      k === 1
        ? '\\lambda e^{-\\lambda x}'
        : k === 2
        ? '\\lambda^2 x e^{-\\lambda x}'
        : '\\frac{\\lambda^3}{2} x^2 e^{-\\lambda x}';
    return {
      title: '统计母题 1 · 矩估计与最大似然估计（换数训练）',
      prompt: `设总体 $X$ 的概率密度为 $f(x)=\\begin{cases}${density}, & x>0\\\\ 0, & x\\le 0\\end{cases}\\;(\\lambda>0)$，测得样本均值 $\\bar{x}=${xbar}$。\n求：（1）总体期望 $E(X)$ 中 $\\frac{c}{\\lambda}$ 的分子常数 $c$；（2）未知参数 $\\lambda$ 的最大似然估计值 $\\hat{\\lambda}$。`,
      blanks: [
        { label: '分子常数 $c$（满足 $E(X)=c/\\lambda$）', answer: String(k), aliases: [String(k)] },
        { label: '$\\hat{\\lambda}$', answer: String(est), aliases: makeNumericAliases(est, '', 3) }
      ],
      solution: `由 Gamma 分布积分得 $E(X)=\\frac{${k}}{\\lambda}$；对数似然 $\\ln L(\\lambda)=${k}n\\ln\\lambda-\\lambda\\sum x_i+C$，求导令 $0$ 得 $\\hat{\\lambda}=\\frac{${k}}{\\bar{x}}=\\frac{${k}}{${xbar}}=${est}$。`
    };
  },

  'ci-mean-t': () => {
    const cases = [
      { n: 9, df: 8, tcrit: 2.306, xbar: pick([100, 120, 150]), s: pick([3, 6, 9]) },
      { n: 16, df: 15, tcrit: 2.131, xbar: pick([80, 200, 500]), s: pick([4, 8, 12]) },
      { n: 25, df: 24, tcrit: 2.064, xbar: pick([50, 100, 300]), s: pick([5, 10, 15]) }
    ];
    const c = pick(cases);
    const half = Number(((c.tcrit * c.s) / Math.sqrt(c.n)).toFixed(3));
    const low = Number((c.xbar - half).toFixed(3));
    const high = Number((c.xbar + half).toFixed(3));
    return {
      title: '统计母题 2 · 方差未知均值 $t$ 置信区间（换数训练）',
      prompt: `从正态总体 $N(\\mu,\\sigma^2)$（$\\sigma^2$ 未知）随机抽取 $n=${c.n}$ 个样本，测得 $\\bar{x}=${c.xbar},\\;s=${c.s}$。\n求 $\\mu$ 的 $95\\%$ 置信区间（参考：$t_{0.025}(${c.df})=${c.tcrit}$）。`,
      blanks: [
        { label: '自由度 $\\mathrm{df}$', answer: String(c.df), aliases: [String(c.df)] },
        { label: '区间下限', answer: String(low), aliases: makeNumericAliases(low, '', 2) },
        { label: '区间上限', answer: String(high), aliases: makeNumericAliases(high, '', 2) }
      ],
      solution: `方差未知采用 $T$ 枢轴量，自由度 $n-1=${c.df}$。半宽 $=t_{0.025}(${c.df})\\frac{s}{\\sqrt{n}}=${c.tcrit}\\times\\frac{${c.s}}{${Math.sqrt(c.n)}}=${half}$，置信区间为 $[${low},\\;${high}]$。`
    };
  },

  'hyp-test-t': () => {
    const cases = [
      { n: 9, df: 8, tcrit: 2.306, mu0: 10, s: 1.2, diff: pick([0.6, 0.8, 1.2]) },
      { n: 16, df: 15, tcrit: 2.131, mu0: 50, s: 4, diff: pick([1.5, 2.5, 3.0]) },
      { n: 25, df: 24, tcrit: 2.064, mu0: 100, s: 5, diff: pick([1.5, 2.5]) }
    ];
    const c = pick(cases);
    const xbar = Number((c.mu0 + c.diff).toFixed(2));
    const tAbs = Number((c.diff / (c.s / Math.sqrt(c.n))).toFixed(3));
    const reject = tAbs >= c.tcrit;
    return {
      title: '统计母题 3 · 单正态双侧 $T$ 假设检验（换数训练）',
      prompt: `正态总体 $X\\sim N(\\mu,\\sigma^2)$ 方差未知，抽 $n=${c.n}$ 个样本测得 $\\bar{x}=${xbar},\\;s=${c.s}$。\n在 $\\alpha=0.05$ 下检验 $H_0:\\mu=${c.mu0}$ vs $H_1:\\mu\\ne ${c.mu0}$（参考：$t_{0.025}(${c.df})=${c.tcrit}$）。\n请算出 $|t|$ 观测值并作判断（填“拒绝”或“接受”）。`,
      blanks: [
        { label: '检验统计量 $|t|$', answer: String(tAbs), aliases: makeNumericAliases(tAbs, '', 2) },
        { label: '检验结论（拒绝/接受）', answer: reject ? '拒绝' : '接受', aliases: reject ? ['拒绝', '拒绝H0', '拒绝 H0'] : ['接受', '接受H0', '接受 H0'] }
      ],
      solution: `$|t|=\\frac{|${xbar}-${c.mu0}|}{${c.s}/\\sqrt{${c.n}}}=${tAbs}$，与双侧临界值 $t_{0.025}(${c.df})=${c.tcrit}$ 比较：$|t|${reject ? '\\ge' : '<'}${c.tcrit}$，故**${reject ? '拒绝' : '接受'}** $H_0$。`
    };
  }
};

export function hasVariantGenerator(subjectId, key) {
  if (subjectId === 'analog-electronics') return Boolean(ANALOG_VARIANTS[key]);
  if (subjectId === 'probability') return Boolean(PROB_VARIANTS[key]);
  if (subjectId === 'probability-statistics') return Boolean(STAT_VARIANTS[key] || (key !== 'clt' && PROB_VARIANTS[key]));
  return false;
}

export function listVariantKeys(subjectId) {
  if (subjectId === 'analog-electronics') return Object.keys(ANALOG_VARIANTS);
  if (subjectId === 'probability') return Object.keys(PROB_VARIANTS);
  if (subjectId === 'probability-statistics') {
    return [...Object.keys(STAT_VARIANTS), ...Object.keys(PROB_VARIANTS).filter((k) => k !== 'clt')];
  }
  return [];
}

export function generateVariant(subjectId, key) {
  if (subjectId === 'analog-electronics' && ANALOG_VARIANTS[key]) return ANALOG_VARIANTS[key]();
  if (subjectId === 'probability' && PROB_VARIANTS[key]) return PROB_VARIANTS[key]();
  if (subjectId === 'probability-statistics') {
    if (STAT_VARIANTS[key]) return STAT_VARIANTS[key]();
    if (key !== 'clt' && PROB_VARIANTS[key]) return PROB_VARIANTS[key]();
  }
  return null;
}
