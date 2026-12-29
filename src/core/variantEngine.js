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
    const rawUc = vcc - icMa * rcK;
    const isSat = rawUc <= 0.5;
    const uc = isSat ? 0.3 : rawUc;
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
    // Only pick engineering-valid parameter combinations strictly inside the constant-current region (U_DSQ >= U_GSQ - U_GS(th) + 2V)
    const validCombos = [];
    for (const vdd of [12, 15, 20]) {
      for (const uth of [1, 2]) {
        for (const dv of [1, 2]) {
          const vgg = uth + dv;
          for (const ido of [1, 2]) {
            const idq = ido * (vgg / uth - 1) ** 2;
            for (const rdK of [2, 3, 4]) {
              const uds = vdd - idq * rdK;
              if (uds >= dv + 2) validCombos.push({ vdd, uth, vgg, ido, rdK, idq, uds });
            }
          }
        }
      }
    }
    const { vdd, uth, vgg, ido, rdK, idq, uds } = pick(validCombos);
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
      title: '统计母题 2 · 方差未知均值 t 置信区间（换数训练）',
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
      title: '统计母题 3 · 单正态双侧 T 假设检验（换数训练）',
      prompt: `正态总体 $X\\sim N(\\mu,\\sigma^2)$ 方差未知，抽 $n=${c.n}$ 个样本测得 $\\bar{x}=${xbar},\\;s=${c.s}$。\n在 $\\alpha=0.05$ 下检验 $H_0:\\mu=${c.mu0}$ vs $H_1:\\mu\\ne ${c.mu0}$（参考：$t_{0.025}(${c.df})=${c.tcrit}$）。\n请算出 $|t|$ 观测值并作判断（填“拒绝”或“接受”）。`,
      blanks: [
        { label: '检验统计量 $|t|$', answer: String(tAbs), aliases: makeNumericAliases(tAbs, '', 2) },
        { label: '检验结论（拒绝/接受）', answer: reject ? '拒绝' : '接受', aliases: reject ? ['拒绝', '拒绝H0', '拒绝 H0'] : ['接受', '接受H0', '接受 H0'] }
      ],
      solution: `$|t|=\\frac{|${xbar}-${c.mu0}|}{${c.s}/\\sqrt{${c.n}}}=${tAbs}$，与双侧临界值 $t_{0.025}(${c.df})=${c.tcrit}$ 比较：$|t|${reject ? '\\ge' : '<'}${c.tcrit}$，故【${reject ? '拒绝' : '接受'}】$H_0$。`
    };
  }
};

const ANALOG_OPTO_VARIANTS = {
  'aeo-s-17': () => {
    const vcc = pick([12, 15, 18]);
    const irMa = pick([1, 2, 2.5]);
    const rK = round((vcc - 0.7) / irMa, 2);
    const beta = pick([50, 80, 100]);
    const icMirror = round((beta / (beta + 2)) * irMa, 2);
    const re0 = pick([100, 200, 300]);
    const ratio = pick([2, 4, 5]);
    const re1 = re0 * ratio;
    const icProp = round(irMa / ratio, 2);
    return {
      title: '光信第3章 · 镜像与比例电流源输出计算（改数版）',
      prompt: `硅管电流源供电 $V_{CC}=${vcc}\\text{V}$，基准支路电阻 $R=${rK}\\text{k}\\Omega$（$U_{BE}=0.7\\text{V}$，$\\beta=${beta}$）。\n(1) 构成基本镜像电流源时，精确求输出电流 $I_{C1}$（$\\text{mA}$）；\n(2) 改构成比例电流源，设 $R_{e0}=${re0}\\Omega$，$R_{e1}=${re1}\\Omega$，按 $I_{C1}\\approx I_R\\frac{R_{e0}}{R_{e1}}$ 估算输出电流 $I_{C1}$（$\\text{mA}$）。`,
      blanks: [
        { label: '(1) 镜像 $I_{C1}\\;(\\text{mA})$', answer: fmt(icMirror), aliases: makeNumericAliases(icMirror, 'mA', 2) },
        { label: '(2) 比例 $I_{C1}\\;(\\text{mA})$', answer: fmt(icProp), aliases: makeNumericAliases(icProp, 'mA', 2) }
      ],
      solution: `$I_R=\\frac{${vcc}-0.7}{${rK}\\text{k}\\Omega}=${irMa}\\text{mA}$。\n(1) 镜像电流源：$I_{C1}=\\frac{\\beta}{\\beta+2}I_R=\\frac{${beta}}{${beta + 2}}\\times ${irMa}\\approx ${fmt(icMirror)}\\text{mA}$。\n(2) 比例电流源：$I_{C1}\\approx I_R\\frac{R_{e0}}{R_{e1}}=${irMa}\\times\\frac{${re0}}{${re1}}=${fmt(icProp)}\\text{mA}$。`
    };
  },
  'aeo-s-40': () => {
    const uz = pick([6, 8, 9]);
    const uiNom = uz * 2;
    const uiMin = round(uiNom * 0.9, 1);
    const uiMax = round(uiNom * 1.1, 1);
    const izMin = 5;
    const izMax = pick([45, 50, 60]);
    const ilMax = pick([15, 20]);
    const rMin = round(((uiMax - uz) / izMax) * 1000, 1);
    const rMax = round(((uiMin - uz) / (izMin + ilMax)) * 1000, 1);
    return {
      title: '光信第7章 · 稳压管限流电阻 R 上下限设计（改数版）',
      prompt: `稳压管稳压电路参数：$U_Z=${uz}\\text{V}$，$I_{Z\\min}=${izMin}\\text{mA}$，$I_{Z\\max}=${izMax}\\text{mA}$，直流输入 $U_I=${uiNom}\\text{V}\\pm 10\\%$（即 $${uiMin}\\sim ${uiMax}\\text{V}$），负载电流 $I_L=0\\sim ${ilMax}\\text{mA}$。\n求限流电阻 $R$ 的下限 $R_{\\min}$（$\\Omega$）与上限 $R_{\\max}$（$\\Omega$）。`,
      blanks: [
        { label: '$R_{\\min}\\;(\\Omega)$', answer: fmt(rMin, 1), aliases: makeNumericAliases(rMin, 'Ω', 1) },
        { label: '$R_{\\max}\\;(\\Omega)$', answer: fmt(rMax, 1), aliases: makeNumericAliases(rMax, 'Ω', 1) }
      ],
      solution: `$R_{\\min}=\\frac{U_{I\\max}-U_Z}{I_{Z\\max}+I_{L\\min}}=\\frac{${uiMax}-${uz}}{${izMax}\\text{mA}}=${fmt(rMin, 1)}\\Omega$；\n$R_{\\max}=\\frac{U_{I\\min}-U_Z}{I_{Z\\min}+I_{L\\max}}=\\frac{${uiMin}-${uz}}{(${izMin}+${ilMax})\\text{mA}}=${fmt(rMax, 1)}\\Omega$。`
    };
  }
};

const ANALOG_OPTO_SHARED_KEYS = new Set([
  'aeo-hw-1', 'aeo-hw-3', 'aeo-hw-4', 'aeo-hw-5', 'aeo-hw-6', 'aeo-hw-7',
  'aeo-hw-12', 'aeo-hw-13', 'aeo-hw-21', 'aeo-hw-22', 'aeo-hw-25', 'aeo-hw-30', 'aeo-hw-34'
]);

function mapOptoToAnalogKey(key) {
  if (!ANALOG_OPTO_SHARED_KEYS.has(key)) return '';
  return 'ae-' + key.slice(4);
}

const SIGNALS_VARIANTS = {
  'ss-hw1-3': () => {
    const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
    const [p, q] = pick([
      [3, 4],
      [5, 6],
      [7, 8],
      [3, 5],
      [2, 7]
    ]);
    const N = (2 * q) / gcd(p, 2 * q);
    const amp = pick([2, 4, 6, 8]);
    const pwr = (amp * amp) / 2;
    return {
      title: '第1章 · 离散周期判定与连续正弦功率（改数版）',
      prompt: `(1) 求离散时间信号 $x[n]=\\cos\\left(\\frac{${p}\\pi}{${q}}n\\right)$ 的基波周期 $N$；\n(2) 求连续时间周期信号 $g(t)=${amp}\\cos(5t+\\frac{\\pi}{4})$ 的平均功率 $P_\\infty$。`,
      blanks: [
        { label: '(1) 离散基波周期 $N$', answer: String(N), aliases: [String(N)] },
        { label: '(2) 连续平均功率 $P_\\infty$', answer: String(pwr), aliases: makeNumericAliases(pwr, '', 1) }
      ],
      solution: `(1) $\\frac{\\omega_0}{2\\pi}=\\frac{${p}\\pi/${q}}{2\\pi}=\\frac{${p}}{${2 * q}}$，化为既约分数后分母即为基波周期 $N=${N}$。\n(2) 正弦信号 $A\\cos(\\omega_0 t+\\phi)$ 的平均功率为 $P_\\infty=\\frac{A^2}{2}=\\frac{${amp}^2}{2}=${pwr}$。`
    };
  },
  'ss-hw2-1': () => {
    const b = pick([2, 3, 4]);
    const c = pick([2, 3, 5]);
    const d = pick([1, 2, 4]);
    const y1 = d + b * c;
    const y2 = b * d;
    const area = (1 + b) * (c + d);
    return {
      title: '第2章 · 离散有限长卷积与面积性质（改数版）',
      prompt: `已知离散 LTI 系统输入 $x[n]=\\delta[n]+${b}\\delta[n-1]$，单位脉冲响应 $h[n]=${c}\\delta[n]+${d}\\delta[n-1]$，输出 $y[n]=x[n]*h[n]$。\n求 $y[1]$、$y[2]$ 以及输出序列之和 $\\sum_{n=-\\infty}^{\\infty}y[n]$。`,
      blanks: [
        { label: '$y[1]$', answer: String(y1), aliases: [String(y1)] },
        { label: '$y[2]$', answer: String(y2), aliases: [String(y2)] },
        { label: '面积 $\\sum y[n]$', answer: String(area), aliases: [String(area)] }
      ],
      solution: `展开卷积：$y[n]=(1\\cdot ${c})\\delta[n]+(${d}+${b}\\times ${c})\\delta[n-1]+(${b}\\times ${d})\\delta[n-2]=${c}\\delta[n]+${y1}\\delta[n-1]+${y2}\\delta[n-2]$。\n由卷积面积性质：$\\sum y[n]=(\\sum x[n])(\\sum h[n])=(1+${b})(${c}+${d})=${area}$。`
    };
  },
  'ss-hw3-1': () => {
    const t1 = pick([1, 2]);
    const dutyDen = pick([2, 4]);
    const t0 = 2 * t1 * dutyDen;
    const amp = pick([4, 8, 12]);
    const a0 = amp / dutyDen;
    const pwr = (amp * amp) / dutyDen;
    return {
      title: '第3章 · 周期矩形脉冲直流分量与平均功率（改数版）',
      prompt: `周期矩形脉冲 $x(t)$ 周期 $T_0=${t0}$，在 $|t|<${t1}$ 内幅值为 $${amp}$，周期其余区间为 $0$。\n求其傅里叶级数直流系数 $a_0$ 与由 Parseval 关系决定的周期平均功率 $P$。`,
      blanks: [
        { label: '直流系数 $a_0$', answer: fmt(a0), aliases: makeNumericAliases(a0, '', 2) },
        { label: '平均功率 $P$', answer: fmt(pwr), aliases: makeNumericAliases(pwr, '', 2) }
      ],
      solution: `占空比 $\\frac{2T_1}{T_0}=\\frac{${2 * t1}}{${t0}}=\\frac{1}{${dutyDen}}$。\n直流分量 $a_0=\\frac{1}{T_0}\\int_{-T_1}^{T_1}${amp}\\,\\mathrm{d}t=${amp}\\times\\frac{1}{${dutyDen}}=${fmt(a0)}$；\n平均功率 $P=\\frac{1}{T_0}\\int_{-T_1}^{T_1}${amp}^2\\,\\mathrm{d}t=${amp * amp}\\times\\frac{1}{${dutyDen}}=${fmt(pwr)}$。`
    };
  },
  'ss-hw4-3': () => {
    const a = pick([1, 2]);
    const k = pick([2, 4]);
    const m = pick([1, 2]);
    const amp = a * k * m;
    const x0 = 2 * k * m;
    const g0 = 2 * m;
    const energy = k * k * a * m * m;
    return {
      title: '第4章 · CTFT 尺度变换与 Parseval 能量（改数版）',
      prompt: `已知双边指数信号 $x(t)=${amp}e^{-${a}|t|}$。\n(1) 求频谱在零频处的值 $X(j0)$；\n(2) 设 $g(t)=x(${k}t)$，利用尺度变换性质求 $G(j0)$；\n(3) 求信号 $x(t)$ 的总能量 $E=\\int_{-\\infty}^{\\infty}|x(t)|^2\\mathrm{d}t$。`,
      blanks: [
        { label: '(1) $X(j0)$', answer: String(x0), aliases: [String(x0)] },
        { label: '(2) $G(j0)$', answer: String(g0), aliases: [String(g0)] },
        { label: '(3) 总能量 $E$', answer: String(energy), aliases: [String(energy)] }
      ],
      solution: `由 $e^{-a|t|}\\leftrightarrow\\frac{2a}{a^2+\\omega^2}$ 得 $X(j\\omega)=\\frac{${2 * a * amp}}{${a * a}+\\omega^2}$。\n(1) $X(j0)=\\frac{2\\times ${amp}}{${a}}=${x0}$；\n(2) $G(j\\omega)=\\frac{1}{${k}}X(j\\frac{\\omega}{${k}})\\implies G(j0)=\\frac{${x0}}{${k}}=${g0}$；\n(3) $E=2\\int_0^\\infty ${amp}^2 e^{-${2 * a}t}\\mathrm{d}t=\\frac{${amp}^2}{${a}}=${energy}$。`
    };
  },
  'ss-hw5-1': () => {
    const wc = pick([10, 20, 50, 100]);
    const tau = round(1 / wc, 3);
    const kDb = pick([0, 20, 40]);
    const kGain = Math.pow(10, kDb / 20);
    const dbAtWc = kDb - 3;
    const alpha = pick([2, 3, 5, 8]);
    return {
      title: '第6章 · 一阶系统 Bode 图与线性相位群时延（改数版）',
      prompt: `(1) 一阶系统 $H_1(j\\omega)=\\frac{${kGain}}{1+j\\omega(${tau})}$，求其折转角频率 $\\omega_c\\;(\\text{rad/s})$ 及该点处精确幅频增益（$\\text{dB}$，$-3\\text{dB}$ 近似）；\n(2) 某理想延时系统 $H_2(j\\omega)=e^{-j${alpha}\\omega}$，求其群时延 $\\tau(\\omega)$。`,
      blanks: [
        { label: '(1) 折转角频率 $\\omega_c$', answer: String(wc), aliases: makeNumericAliases(wc, 'rad/s', 1) },
        { label: '(1) $\\omega_c$ 处增益 ($\\text{dB}$)', answer: String(dbAtWc), aliases: [String(dbAtWc), `${dbAtWc}dB`, String(round(kDb - 3.01, 2))] },
        { label: '(2) 群时延 $\\tau(\\omega)$', answer: String(alpha), aliases: [String(alpha)] }
      ],
      solution: `(1) $\\omega_c=\\frac{1}{\\tau}=\\frac{1}{${tau}}=${wc}\\text{ rad/s}$；直流增益 $20\\lg ${kGain}=${kDb}\\text{ dB}$，在 $\\omega_c$ 处下降 $3\\text{ dB}$ 得 $${dbAtWc}\\text{ dB}$。\n(2) $\\angle H_2(j\\omega)=-${alpha}\\omega\\implies \\tau(\\omega)=-\\frac{\\mathrm{d}}{\\mathrm{d}\\omega}(-${alpha}\\omega)=${alpha}$。`
    };
  },
  'ss-hw6-2': () => {
    const fNyq = pick([4, 6, 8, 10]);
    const fM = fNyq / 2;
    const k = pick([1, 2]);
    const f0 = k * fNyq;
    const nyqMod = (2 * k + 1) * fNyq;
    const nyqSq = 2 * fNyq;
    return {
      title: '第7章 · 调制与平方信号的奈奎斯特率（改数版）',
      prompt: `已知带限连续信号 $x(t)$ 的**奈奎斯特率**为 $${fNyq}\\text{ kHz}$。\n(1) 求 $x(t)$ 的最高频率（奈奎斯特频率）$f_M\\;(\\text{kHz})$；\n(2) 求调制信号 $y_1(t)=x(t)\\cos(2\\pi\\cdot ${f0}t)$（$f_0=${f0}\\text{ kHz}$）的奈奎斯特率（$\\text{kHz}$）；\n(3) 求平方信号 $y_2(t)=x^2(t)$ 的奈奎斯特率（$\\text{kHz}$）。`,
      blanks: [
        { label: '(1) $f_M\\;(\\text{kHz})$', answer: String(fM), aliases: makeNumericAliases(fM, 'kHz', 1) },
        { label: '(2) $y_1$ 奈奎斯特率 (kHz)', answer: String(nyqMod), aliases: makeNumericAliases(nyqMod, 'kHz', 1) },
        { label: '(3) $y_2$ 奈奎斯特率 (kHz)', answer: String(nyqSq), aliases: makeNumericAliases(nyqSq, 'kHz', 1) }
      ],
      solution: `(1) 奈奎斯特率 $=2f_M=${fNyq}\\implies f_M=${fM}\\text{ kHz}$。\n(2) 调制搬移至 $\\pm ${f0}\\text{ kHz}$，最高频率 ${f0}+${fM}=${f0 + fM}\\text{ kHz}$，奈奎斯特率 $=2(${f0 + fM})=${nyqMod}\\text{ kHz}$。\n(3) 时域相乘对应频域卷积，最高频率加倍为 $2f_M=${fNyq}\\text{ kHz}$，奈奎斯特率 $=2\\times ${fNyq}=${nyqSq}\\text{ kHz}$。`
    };
  },
  'ss-hw7-1': () => {
    const fM = pick([4, 8]);
    const fc = pick([50, 80, 100]);
    const bwDsb = 2 * fM;
    const fHigh = fc + fM;
    const fs = 2.5 * fM;
    const bits = pick([8, 10, 12]);
    const rb = fs * bits;
    return {
      title: '第8章 · DSB-SC 调制频谱与 PCM 比特率（改数版）',
      prompt: `基带信号 $x(t)$ 最高频率 $f_M=${fM}\\text{ kHz}$，用载波 $f_c=${fc}\\text{ kHz}$ 进行 DSB-SC 调制。\n(1) 求 DSB-SC 已调信号的传输带宽 $B_{\\text{DSB}}\\;(\\text{kHz})$ 与上边带最高频率（$\\text{kHz}$）；\n(2) 若改对 $x(t)$ 以 $f_s=${fs}\\text{ kHz}$ 采样并做 ${bits}\\text{ bit}$ 均匀 PCM 量化编码，求输出比特率 $R_b\\;(\\text{kbit/s})$。`,
      blanks: [
        { label: '(1) $B_{\\text{DSB}}\\;(\\text{kHz})$', answer: String(bwDsb), aliases: makeNumericAliases(bwDsb, 'kHz', 1) },
        { label: '(1) 上边带最高频 (kHz)', answer: String(fHigh), aliases: makeNumericAliases(fHigh, 'kHz', 1) },
        { label: '(2) PCM $R_b\\;(\\text{kbit/s})$', answer: String(rb), aliases: makeNumericAliases(rb, 'kbit/s', 1) }
      ],
      solution: `(1) DSB-SC 频谱分布在 $[f_c-f_M, f_c+f_M]=[${fc - fM},${fHigh}]\\text{ kHz}$，带宽 $B_{\\text{DSB}}=2f_M=${bwDsb}\\text{ kHz}$，上边带最高频为 $${fHigh}\\text{ kHz}$。\n(2) PCM 速率 $R_b=f_s\\cdot b=${fs}\\times ${bits}=${rb}\\text{ kbit/s}$。`
    };
  },
  'ss-hw8-5': () => {
    const a = pick([2, 3, 4, 5]);
    const k = pick([1, 2, 3]);
    const delta = pick([1, 2, 3]);
    const A = k + delta;
    const B = a * k;
    return {
      title: '第9章 · 初值/终值定理与部分分式反变换（改数版）',
      prompt: `已知因果信号 $x(t)$ 的拉普拉斯变换为 $X(s)=\\frac{${A}s+${B}}{s(s+${a})}$（ROC：$\\operatorname{Re}\\{s\\}>0$）。\n(1) 核验定理条件后，求初值 $x(0^+)$ 与终值 $\\lim_{t\\to\\infty}x(t)$；\n(2) 将 $X(s)$ 做部分分式展开，写出时域 $x(t)$ 中指数项 $e^{-${a}t}u(t)$ 的系数。`,
      blanks: [
        { label: '(1) 初值 $x(0^+)$', answer: String(A), aliases: [String(A)] },
        { label: '(1) 终值 $x(\\infty)$', answer: String(k), aliases: [String(k)] },
        { label: `(2) $e^{-${a}t}u(t)$ 系数`, answer: String(delta), aliases: [String(delta)] }
      ],
      solution: `极点为 $s=0$（单阶）与 $s=-${a}$（左半平面），且为真分式，满足初/终值定理条件：\n(1) $x(0^+)=\\lim_{s\\to\\infty}\\frac{${A}s+${B}}{s+${a}}=${A}$；$x(\\infty)=\\lim_{s\\to 0}\\frac{${A}s+${B}}{s+${a}}=\\frac{${B}}{${a}}=${k}$。\n(2) $X(s)=\\frac{${k}}{s}+\\frac{${delta}}{s+${a}}\\implies x(t)=(${k}+${delta}e^{-${a}t})u(t)$，故系数为 $${delta}$。`
    };
  }
};

const PROB_VARIANT_ALIASES = {
  'piecewise-pdf': 'density-const',
  'joint-uniform': '2d-uniform',
  'exp-var': 'binomial',
  'poisson-param': 'poisson'
};

const PROB_QUESTION_VARIANT_MAP = Object.freeze({
  // 母题 1: 全概率与贝叶斯公式
  'prob-p2526a-15': 'bayes', 'prob-p2425a-11': 'bayes', 'prob-p2324a-13': 'bayes',
  'prob-p2324b-13': 'bayes', 'prob-p2223a-22': 'bayes', 'prob-p2122a-14': 'bayes',
  'prob-hw1-18': 'bayes', 'prob-hw1-19': 'bayes', 'prob-hw1-20': 'bayes',
  'prob-hw1-21': 'bayes', 'prob-hw1-22': 'bayes', 'prob-hw1-26': 'bayes',
  'prob-hw1-28': 'bayes', 'prob-hw1-29': 'bayes', 'prob-hw1-30': 'bayes',
  // 母题 2: 连续型密度定常数与期望
  'prob-p2526a-12': 'density-const', 'prob-p2526a-13': 'density-const',
  'prob-p2425a-12': 'density-const', 'prob-p2324b-15': 'density-const',
  // 母题 3: 随机变量函数分布
  'prob-p2425a-13': 'func-dist', 'prob-p2324a-16': 'func-dist',
  'prob-p2223a-16': 'func-dist', 'prob-p2122a-16': 'func-dist',
  'prob-hw1-8': 'func-dist', 'prob-hw2-24': 'func-dist', 'prob-hw4-9': 'func-dist',
  'prob-s-2017-2018-a-9': 'func-dist', 'prob-s-2017-2018-a-13': 'func-dist',
  'prob-s-2020-2021-a-3': 'func-dist', 'prob-s-2020-2021-a-16': 'func-dist',
  // 母题 4: 二维联合分布与区域均匀分布
  'prob-p2526a-14': '2d-uniform', 'prob-p2425a-14': '2d-uniform',
  'prob-p2324a-17': '2d-uniform', 'prob-p2223a-19': '2d-uniform',
  'prob-p2223a-20': '2d-uniform', 'prob-p2122a-17': '2d-uniform',
  'prob-p2122a-18': '2d-uniform', 'prob-hw3-7': '2d-uniform',
  'prob-hw3-8': '2d-uniform', 'prob-hw3-10': '2d-uniform',
  'prob-hw3-11': '2d-uniform', 'prob-hw3-19': '2d-uniform',
  'prob-s-2016-2017-a-14': '2d-uniform', 'prob-s-2017-2018-a-15': '2d-uniform',
  'prob-s-2018-2019-a-6': '2d-uniform', 'prob-s-2018-2019-a-16': '2d-uniform',
  'prob-s-2020-2021-a-17': '2d-uniform',
  // 母题 5: 二项分布期望、方差与二阶矩
  'prob-p2425a-17': 'binomial', 'prob-hw4-5': 'binomial', 'prob-hw4-7': 'binomial',
  'prob-hw4-19': 'binomial', 'prob-hw4-22': 'binomial',
  'prob-s-2016-2017-a-9': 'binomial', 'prob-s-2017-2018-a-4': 'binomial',
  // 母题 6: 泊松分布参数反求与 E(X^2)
  'prob-p2526a-8': 'poisson', 'prob-p2425a-10': 'poisson', 'prob-p2324a-9': 'poisson',
  'prob-p2324b-12': 'poisson', 'prob-p2223a-7': 'poisson',
  'prob-hw2-8': 'poisson', 'prob-hw4-6': 'poisson', 'prob-course26-16': 'poisson',
  // 母题 7: 中心极限定理正态近似
  'prob-p2526a-17': 'clt', 'prob-p2425a-16': 'clt', 'prob-p2324a-18': 'clt',
  'prob-p2324b-18': 'clt', 'prob-p2223a-21': 'clt', 'prob-p2122a-19': 'clt',
  'prob-ex5-1': 'clt', 'prob-ex5-2': 'clt', 'prob-ex5-3': 'clt',
  'prob-s-2016-2017-a-17': 'clt', 'prob-s-2017-2018-a-16': 'clt',
  'prob-s-2018-2019-a-17': 'clt', 'prob-s-2019-2020-a-16': 'clt',
  'prob-s-2020-2021-a-18': 'clt', 'prob-s-ex5-1': 'clt',
  'prob-course26-17': 'clt', 'prob-course26-18': 'clt',
  'prob-course26-19': 'clt', 'prob-course26-20': 'clt'
});

const PROB_STAT_QUESTION_VARIANT_MAP = Object.freeze({
  // 数理统计 3 大核心母题（矩估计/MLE、t 置信区间、假设检验）
  'ps-2223-14': 'mle-param', 'ps-1819-11': 'mle-param', 'ps-1819-18': 'mle-param',
  'ps-ex7-2': 'mle-param', 'ps-ex7-3': 'mle-param', 'ps-ex7-4': 'mle-param',
  'ps-ex7-5': 'mle-param', 'ps-ex7-6': 'mle-param',
  'ps-1819-12': 'ci-mean-t', 'ps-ex7-8': 'ci-mean-t', 'ps-ex7-9': 'ci-mean-t',
  'ps-2223-17': 'hyp-test-t', 'ps-1819-19': 'hyp-test-t',
  'ps-ex8-1': 'hyp-test-t', 'ps-ex8-2': 'hyp-test-t', 'ps-ex8-3': 'hyp-test-t',
  'ps-ex8-4': 'hyp-test-t', 'ps-ex8-5': 'hyp-test-t', 'ps-ex8-6': 'hyp-test-t',
  'ps-ex8-7': 'hyp-test-t', 'ps-ex8-8': 'hyp-test-t',
  // 第 1–4 章概率母题（严格排除 48 学时不考的 clt）
  'ps-2223-11': 'bayes', 'ps-1819-13': 'bayes', 'ps-p2526a-15': 'bayes',
  'ps-p2425a-11': 'bayes', 'ps-p2324a-13': 'bayes', 'ps-p2324b-13': 'bayes',
  'ps-p2223a-22': 'bayes', 'ps-p2122a-14': 'bayes',
  'ps-p2526a-12': 'density-const', 'ps-p2526a-13': 'density-const',
  'ps-p2425a-12': 'density-const', 'ps-p2324b-15': 'density-const',
  'ps-2223-12': 'func-dist', 'ps-1819-16': 'func-dist',
  'ps-p2425a-13': 'func-dist', 'ps-p2324a-16': 'func-dist',
  'ps-p2223a-16': 'func-dist', 'ps-p2122a-16': 'func-dist',
  'ps-1819-17': '2d-uniform', 'ps-p2526a-14': '2d-uniform',
  'ps-p2425a-14': '2d-uniform', 'ps-p2324a-17': '2d-uniform',
  'ps-p2223a-19': '2d-uniform', 'ps-p2223a-20': '2d-uniform',
  'ps-p2122a-17': '2d-uniform', 'ps-p2122a-18': '2d-uniform',
  'ps-p2425a-17': 'binomial',
  'ps-2223-9': 'poisson', 'ps-1819-8': 'poisson', 'ps-p2526a-8': 'poisson',
  'ps-p2425a-10': 'poisson', 'ps-p2324a-9': 'poisson', 'ps-p2324b-12': 'poisson',
  'ps-p2223a-7': 'poisson'
});

/**
 * Resolve a question ID, alias key, or direct motif key to its canonical variant generator key.
 */
export function resolveVariantKey(subjectId, key) {
  if (!subjectId || !key) return '';
  if (subjectId === 'analog-electronics') {
    return ANALOG_VARIANTS[key] ? key : '';
  }
  if (subjectId === 'analog-electronics-opto') {
    if (ANALOG_OPTO_VARIANTS[key]) return key;
    return ANALOG_VARIANTS[mapOptoToAnalogKey(key)] ? key : '';
  }
  if (subjectId === 'signals-and-systems') {
    return SIGNALS_VARIANTS[key] ? key : '';
  }
  if (subjectId === 'probability') {
    const k = PROB_QUESTION_VARIANT_MAP[key] || PROB_VARIANT_ALIASES[key] || key;
    return PROB_VARIANTS[k] ? k : '';
  }
  if (subjectId === 'probability-statistics') {
    const k = PROB_STAT_QUESTION_VARIANT_MAP[key] || PROB_VARIANT_ALIASES[key] || key;
    if (STAT_VARIANTS[k]) return k;
    if (k !== 'clt' && PROB_VARIANTS[k]) return k;
    return '';
  }
  return '';
}

export function hasVariantGenerator(subjectId, key) {
  return Boolean(resolveVariantKey(subjectId, key));
}

export function listVariantKeys(subjectId) {
  if (subjectId === 'analog-electronics') return Object.keys(ANALOG_VARIANTS);
  if (subjectId === 'analog-electronics-opto') {
    return [...Object.keys(ANALOG_OPTO_VARIANTS), ...ANALOG_OPTO_SHARED_KEYS];
  }
  if (subjectId === 'signals-and-systems') return Object.keys(SIGNALS_VARIANTS);
  if (subjectId === 'probability') return Object.keys(PROB_VARIANTS);
  if (subjectId === 'probability-statistics') {
    return [...Object.keys(STAT_VARIANTS), ...Object.keys(PROB_VARIANTS).filter((k) => k !== 'clt')];
  }
  return [];
}

export function generateVariant(subjectId, key) {
  const canonical = resolveVariantKey(subjectId, key);
  if (!canonical) return null;
  if (subjectId === 'analog-electronics') return ANALOG_VARIANTS[canonical]?.() || null;
  if (subjectId === 'analog-electronics-opto') {
    if (ANALOG_OPTO_VARIANTS[canonical]) return ANALOG_OPTO_VARIANTS[canonical]();
    const mapped = mapOptoToAnalogKey(canonical);
    return mapped && ANALOG_VARIANTS[mapped] ? ANALOG_VARIANTS[mapped]() : null;
  }
  if (subjectId === 'signals-and-systems') return SIGNALS_VARIANTS[canonical]?.() || null;
  if (subjectId === 'probability') return PROB_VARIANTS[canonical]?.() || null;
  if (subjectId === 'probability-statistics') {
    if (STAT_VARIANTS[canonical]) return STAT_VARIANTS[canonical]();
    if (canonical !== 'clt' && PROB_VARIANTS[canonical]) return PROB_VARIANTS[canonical]();
  }
  return null;
}
