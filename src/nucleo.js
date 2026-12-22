/* ══ Núcleo de umh935: lógica pura, sin DOM. Se prueba contra SciPy y statsmodels (tests/contraste.py) y contra PSPP (tests/practica_test.py).
   Todo lo que la app afirma con números sale de aquí, no de la IA. El estudio y sus pacientes son FICTICIOS. ══ */

/* PRNG reproducible (mulberry32): misma semilla → mismos datos, mismos retos */
function prng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let x = Math.imul(a ^ a >>> 15, 1 | a); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
}
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const redondea = (x, d = 2) => { const f = 10 ** d; return Math.round(x * f) / f; };

/* ── 1. Distribuciones: normal, t de Student y ji cuadrado (sin librerías; precisión ≈ 1e-12) ── */
const _LG = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
function lgamma(x) {
  if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lgamma(1 - x);
  x -= 1; let a = _LG[0]; const t = x + 7.5; for (let i = 1; i < 9; i++) a += _LG[i] / (x + i);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
}
function gammp(a, x) {                                   // gamma incompleta regularizada inferior P(a, x)
  if (x <= 0) return 0;
  const g = Math.exp(-x + a * Math.log(x) - lgamma(a));
  if (x < a + 1) { let ap = a, sum = 1 / a, del = sum; for (let n = 0; n < 1000; n++) { ap++; del *= x / ap; sum += del; if (Math.abs(del) < Math.abs(sum) * 1e-16) break; } return sum * g; }
  let b = x + 1 - a, c = 1e300, d = 1 / b, h = d;
  for (let i = 1; i < 1000; i++) { const an = -i * (i - a); b += 2; d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300; c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-16) break; }
  return 1 - g * h;
}
const erf = x => x < 0 ? -gammp(0.5, x * x) : gammp(0.5, x * x);
const normCdf = z => 0.5 * (1 + erf(z / Math.SQRT2));
function normInv(p) {                                    // bisección sobre normCdf
  if (!(p > 0 && p < 1)) return p <= 0 ? -Infinity : Infinity;
  let lo = -12, hi = 12; for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; if (normCdf(m) < p) lo = m; else hi = m; } return (lo + hi) / 2;
}
function betacf(a, b, x) {
  const FP = 1e-300; let c = 1, d = 1 - (a + b) * x / (a + 1); if (Math.abs(d) < FP) d = FP; d = 1 / d; let h = d;
  for (let m = 1; m <= 500; m++) {
    const m2 = 2 * m; let aa = m * (b - m) * x / ((a - 1 + m2) * (a + m2));
    d = 1 + aa * d; if (Math.abs(d) < FP) d = FP; c = 1 + aa / c; if (Math.abs(c) < FP) c = FP; d = 1 / d; h *= d * c;
    aa = -(a + m) * (a + b + m) * x / ((a + m2) * (a + 1 + m2));
    d = 1 + aa * d; if (Math.abs(d) < FP) d = FP; c = 1 + aa / c; if (Math.abs(c) < FP) c = FP; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-16) break;
  }
  return h;
}
function betai(x, a, b) {                                // beta incompleta regularizada I_x(a, b)
  if (x <= 0) return 0; if (x >= 1) return 1;
  const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b;
}
const tCdf = (t, df) => { const p = 0.5 * betai(df / (df + t * t), df / 2, 0.5); return t > 0 ? 1 - p : p; };
const pT2 = (t, df) => betai(df / (df + t * t), df / 2, 0.5);        // p-valor bilateral
function tInv(p, df) { let lo = -1e5, hi = 1e5; for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (tCdf(m, df) < p) lo = m; else hi = m; } return (lo + hi) / 2; }
const tCrit = (df, nivel = 0.95) => tInv(1 - (1 - nivel) / 2, df);
const chi2Cdf = (x, df) => gammp(df / 2, x / 2);

/* ── 2. Estadística descriptiva (cuantiles como el tipo 7 de R, que es el valor por defecto de quantile()) ── */
const suma = a => a.reduce((x, y) => x + y, 0);
const media = a => a.length ? suma(a) / a.length : NaN;
const varianza = a => { const m = media(a); return a.length > 1 ? suma(a.map(x => (x - m) ** 2)) / (a.length - 1) : NaN; };
const dt = a => Math.sqrt(varianza(a));
function cuantil(a, p) { const b = a.slice().sort((x, y) => x - y), h = (b.length - 1) * p, i = Math.floor(h); return b[i] + (h - i) * ((i + 1 < b.length ? b[i + 1] : b[i]) - b[i]); }
const mediana = a => cuantil(a, 0.5);
function normal(r) { let u = 0; while (u === 0) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); }

/* ══ DOMINIO DE LA ASIGNATURA ══ */
const Z95 = 1.959963984540054;

/* ── 3. Medidas a partir de una tabla 2×2: a = expuestos con el desenlace, b = expuestos sin, c = no expuestos con, d = no expuestos sin ── */
function medidas({a, b, c, d}) {
  const n1 = a + b, n0 = c + d, r1 = a / n1, r0 = c / n0, rr = r1 / r0, or = a * d / (b * c), dr = r1 - r0, N = n1 + n0, rt = (a + c) / N;
  const eRR = Math.sqrt(1 / a - 1 / n1 + 1 / c - 1 / n0), eOR = Math.sqrt(1 / a + 1 / b + 1 / c + 1 / d), ic = (x, e) => [Math.exp(Math.log(x) - Z95 * e), Math.exp(Math.log(x) + Z95 * e)];
  return {r1, r0, rr, or, dr, rt, n1, n0, N, rrIC: ic(rr, eRR), orIC: ic(or, eOR), nn: dr === 0 ? Infinity : 1 / Math.abs(dr), fae: (r1 - r0) / r1, fap: (rt - r0) / rt};
}
/* tabla esperada de una población: N personas, proporción expuesta px y riesgos r1 (expuestos) y r0 (no expuestos) */
const tablaDe = ({N, px, r1, r0}) => { const n1 = Math.round(N * px), n0 = N - n1, a = Math.round(n1 * r1), c = Math.round(n0 * r0); return {a, b: n1 - a, c, d: n0 - c}; };

/* ── 4. Prueba diagnóstica en N personas (frecuencias naturales) ── */
function diagnostico({prev, sens, esp, N = 1000}) {
  const enf = N * prev, sanos = N - enf, vp = enf * sens, fn = enf - vp, vn = sanos * esp, fp = sanos - vn;
  return {N, enf, sanos, vp, fn, vn, fp, vpp: vp + fp > 0 ? vp / (vp + fp) : null, vpn: vn + fn > 0 ? vn / (vn + fn) : null, cpPos: esp < 1 ? sens / (1 - esp) : Infinity, cpNeg: esp > 0 ? (1 - sens) / esp : Infinity};
}

/* ── 5. Tamaño de muestra (aproximación normal, bilateral) ── */
const nProporcion = ({p, e}) => Math.ceil(Z95 * Z95 * p * (1 - p) / (e * e) - 1e-9);
/* dos proporciones; k = no expuestos (o controles) por cada expuesto (o caso); sin corrección de continuidad */
function nDosProp({p1, p2, alfa = 0.05, pot = 0.8, k = 1}) {
  const za = normInv(1 - alfa / 2), zb = normInv(pot), pm = (p1 + k * p2) / (1 + k);
  const n1 = Math.ceil((za * Math.sqrt((1 + 1 / k) * pm * (1 - pm)) + zb * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2) / k)) ** 2 / (p1 - p2) ** 2 - 1e-9);
  return {n1, n2: Math.ceil(k * n1 - 1e-9), total: n1 + Math.ceil(k * n1 - 1e-9)};
}
/* ── 9. El ensayo ficticio de la práctica: hierro intravenoso frente a hierro oral antes de cirugía colorrectal en pacientes con anemia ──
   Desenlace principal: transfusión perioperatoria. Hay incumplimiento (más en el grupo oral) para comparar intención de tratar y protocolo.
   Se buscan semillas hasta que la base cumpla lo que la práctica necesita enseñar. ══ */
const COLS = ['id', 'grupo', 'edad', 'sexo', 'asa34', 'hb0', 'hb1', 'cumple', 'transf', 'ish', 'estancia'];
function ensayoBase(seed, n = 300) {
  for (let g = 0; g < 600; g++) {
    const r = prng((seed + g * 7919) >>> 0), F = [];
    for (let i = 1; i <= n; i++) {
      const grupo = Math.floor((i - 1) / 4) % 2 === 0 ? ((i - 1) % 4 < 2 ? 1 : 2) : ((i - 1) % 4 < 2 ? 2 : 1);   // bloques de 4 permutados de forma fija
      const sev = r() < 0.35, sexo = r() < 0.5 ? 1 : 2, hb0 = redondea(clamp((sexo === 1 ? 11.2 : 10.4) - (sev ? 0.5 : 0) + 0.8 * normal(r), 7.5, 12.9), 1);
      const cumple = r() < (grupo === 1 ? 0.92 : (sev ? 0.6 : 0.8)), sube = grupo === 1 ? (cumple ? 1.6 : 0.5) : (cumple ? 0.8 : 0.1);
      const hb1 = redondea(clamp(hb0 + sube + 0.7 * normal(r), 7, 16), 1), pt = 1 / (1 + Math.exp(1.25 * (hb1 - 10.6) + (sev ? -0.6 : 0.4))), transf = r() < pt;
      const ish = r() < (sev ? 0.16 : 0.08) * (transf ? 1.4 : 1);
      F.push({id: i, grupo, edad: Math.round(clamp(68 + (sev ? 5 : 0) + 9 * normal(r), 40, 92)), sexo, asa34: sev ? 1 : 2, hb0, hb1, cumple: cumple ? 1 : 2, transf: transf ? 1 : 2, ish: ish ? 1 : 2,
        estancia: Math.max(2, Math.round(Math.exp(Math.log(6) + 0.35 * normal(r)) * (ish ? 1.8 : 1) * (transf ? 1.2 : 1)))});
    }
    const itt = medidas(tabla22(F, 'grupo', 'transf')), pp = medidas(tabla22(F.filter(f => f.cumple === 1), 'grupo', 'transf')), tt = tStudent(F, 'hb1', 'grupo'), ci = cruzada(F, 'grupo', 'ish');
    if (itt.rr > 0.5 && itt.rr < 0.78 && itt.rrIC[1] < 0.97 && pp.rr < itt.rr - 0.04 && tt.dif > 0.5 && tt.pIgual < 0.001 && ci.p > 0.1 && tt.levP > 0.05) return F;
  }
  return null;
}
/* tablas 2×2 (1 = sí, 2 = no) en cada nivel de una variable */
const tabla22 = (F, x, y) => { const k = (i, j) => F.filter(f => f[x] === i && f[y] === j).length; return {a: k(1, 1), b: k(1, 2), c: k(2, 1), d: k(2, 2)}; };
const estratos = (F, x, y, z) => [...new Set(F.map(f => f[z]))].sort((p, q) => p - q).map(v => ({v, ...tabla22(F.filter(f => f[z] === v), x, y)}));
const sumaT = T => T.reduce((s, t) => ({a: s.a + t.a, b: s.b + t.b, c: s.c + t.c, d: s.d + t.d}), {a: 0, b: 0, c: 0, d: 0});

/* ── 10. Análisis estratificado ── */
function mhRR(T) { let p = 0, q = 0; T.forEach(({a, b, c, d}) => { const N = a + b + c + d; p += a * (c + d) / N; q += c * (a + b) / N; }); return p / q; }
/* OR común de Mantel-Haenszel con la varianza de Robins, Breslow y Greenland (1986) */
function mhOR(T) {
  let R = 0, S = 0, PR = 0, PSQR = 0, QS = 0;
  T.forEach(({a, b, c, d}) => { const N = a + b + c + d, r = a * d / N, s = b * c / N, P = (a + d) / N, Q = (b + c) / N; R += r; S += s; PR += P * r; PSQR += P * s + Q * r; QS += Q * s; });
  const or = R / S, ee = Math.sqrt(PR / (2 * R * R) + PSQR / (2 * R * S) + QS / (2 * S * S)), z = Math.log(or) / ee;
  return {or, ln: Math.log(or), ee, lo: Math.exp(Math.log(or) - Z95 * ee), hi: Math.exp(Math.log(or) + Z95 * ee), p: 2 * (1 - normCdf(Math.abs(z)))};
}
/* homogeneidad de las OR: Breslow-Day y corrección de Tarone */
function homogeneidad(T) {
  const {or} = mhOR(T); let x = 0, dif = 0, V = 0;
  T.forEach(({a, b, c, d}) => {
    const n1 = a + b, n0 = c + d, m = a + c, A = 1 - or, B = n0 - m + or * (n1 + m), C = -or * n1 * m; let e;
    if (Math.abs(A) < 1e-9) e = -C / B; else { const q = Math.sqrt(B * B - 4 * A * C), e1 = (-B + q) / (2 * A), e2 = (-B - q) / (2 * A); e = e1 > Math.max(0, m - n0) && e1 < Math.min(n1, m) ? e1 : e2; }
    const v = 1 / (1 / e + 1 / (n1 - e) + 1 / (m - e) + 1 / (n0 - m + e)); x += (a - e) ** 2 / v; dif += a - e; V += v;
  });
  const gl = T.length - 1, ta = x - dif * dif / V; return {x, gl, p: 1 - chi2Cdf(x, gl), tarone: ta, pT: 1 - chi2Cdf(ta, gl)};
}
/* independencia condicional: Mantel-Haenszel con corrección de continuidad y Cochran sin ella */
function indCondicional(T) {
  let D = 0, V = 0, Vc = 0; T.forEach(({a, b, c, d}) => { const N = a + b + c + d, n1 = a + b, n0 = c + d, m1 = a + c, m0 = b + d; D += a - n1 * m1 / N; V += n1 * n0 * m1 * m0 / (N * N * (N - 1)); Vc += n1 * n0 * m1 * m0 / (N * N * N); });
  const mh = Math.max(0, Math.abs(D) - 0.5) ** 2 / V, co = D * D / Vc; return {mh, pMH: 1 - chi2Cdf(mh, 1), cochran: co, pC: 1 - chi2Cdf(co, 1)};
}
/* lectura docente: cambio del 10 % o más entre bruto y ajustado → confusión; razón entre los RR de los estratos de 1,5 o más → modificación del efecto */
function lecturaEstratos(T) {
  const M = T.map(medidas), cr = medidas(sumaT(T)), aj = mhRR(T), cambio = (cr.rr - aj) / aj * 100, rs = M.map(m => m.rr), razon = Math.max(...rs) / Math.min(...rs);
  return {crudo: cr.rr, ajustado: aj, porEstrato: rs, cambio, razon, confusion: Math.abs(cambio) >= 10, interaccion: razon >= 1.5};
}

/* escenario docente de dos estratos (20 000 personas): riesgo de base 8 % en el estrato 1 y rz veces más en el 2; pz1 y pz0 = proporción de expuestos y de no expuestos que están en el estrato 2 */

/* ── 11. Tablas como las de SPSS ── */
const validos = (F, v) => F.map(f => f[v]).filter(x => x !== null && x !== undefined && !Number.isNaN(x));
function frecuencias(x) { const N = x.length, k = [...new Set(x)].sort((a, b) => a - b); let ac = 0; return {N, filas: k.map(v => { const n = x.filter(y => y === v).length; ac += n; return {v, n, pct: n / N * 100, acum: ac / N * 100}; })}; }
/* percentiles con el método de SPSS (promedio ponderado, HAVERAGE: posición p·(n+1); tipo 6 de R, «weibull» en NumPy) */
function percentil(x, p) { const b = x.slice().sort((u, v) => u - v), h = p * (b.length + 1), i = Math.floor(h); return i < 1 ? b[0] : i >= b.length ? b[b.length - 1] : b[i - 1] + (h - i) * (b[i] - b[i - 1]); }
function explorar(x) {
  const n = x.length, m = media(x), s = dt(x), ee = s / Math.sqrt(n), t = tInv(0.975, n - 1), z3 = suma(x.map(v => ((v - m) / s) ** 3)), z4 = suma(x.map(v => ((v - m) / s) ** 4));
  const g1 = n / ((n - 1) * (n - 2)) * z3, g2 = n * (n + 1) / ((n - 1) * (n - 2) * (n - 3)) * z4 - 3 * (n - 1) ** 2 / ((n - 2) * (n - 3)), e1 = Math.sqrt(6 * n * (n - 1) / ((n - 2) * (n + 1) * (n + 3)));
  const q1 = percentil(x, 0.25), q3 = percentil(x, 0.75);
  return {n, media: m, ee, lo: m - t * ee, hi: m + t * ee, mediana: percentil(x, 0.5), varianza: s * s, dt: s, min: Math.min(...x), max: Math.max(...x), q1, q3, ric: q3 - q1, asim: g1, eeAsim: e1, curt: g2, eeCurt: 2 * e1 * Math.sqrt((n * n - 1) / ((n - 3) * (n + 5)))};
}
function cruzada(F, x, y) {
  const vx = [...new Set(validos(F, x))].sort((a, b) => a - b), vy = [...new Set(validos(F, y))].sort((a, b) => a - b), O = vx.map(i => vy.map(j => F.filter(f => f[x] === i && f[y] === j).length));
  const fi = O.map(suma), co = vy.map((_, j) => suma(O.map(r => r[j]))), N = suma(fi); let chi = 0, lr = 0, min = Infinity, bajos = 0;
  O.forEach((r, i) => r.forEach((o, j) => { const e = fi[i] * co[j] / N; chi += (o - e) ** 2 / e; if (o) lr += 2 * o * Math.log(o / e); min = Math.min(min, e); if (e < 5) bajos++; }));
  const gl = (vx.length - 1) * (vy.length - 1), R = {vx, vy, O, fi, co, N, chi, gl, p: 1 - chi2Cdf(chi, gl), lr, pLR: 1 - chi2Cdf(lr, gl), min, bajos};
  if (vx.length === 2 && vy.length === 2) { const [[a, b], [c, d]] = O, det = Math.max(0, Math.abs(a * d - b * c) - N / 2); R.cc = N * det * det / (fi[0] * fi[1] * co[0] * co[1]); R.pCC = 1 - chi2Cdf(R.cc, 1); R.fisher = fisher2(a, b, c, d); R.m = medidas({a, b, c, d}); }
  return R;
}
/* prueba T para muestras independientes, como la de SPSS: Levene (centrada en la media), varianzas iguales y Welch; grupos 1 y 2 */
function tStudent(F, v, g) {
  const X = [1, 2].map(k => validos(F.filter(f => f[g] === k), v)), n = X.map(x => x.length), m = X.map(media), s2 = X.map(varianza), dif = m[0] - m[1];
  const Z = X.map((x, i) => x.map(y => Math.abs(y - m[i]))), zm = Z.map(media), zg = media(Z.flat()), N = n[0] + n[1];
  const entre = suma(Z.map((z, i) => z.length * (zm[i] - zg) ** 2)), dentro = suma(Z.map((z, i) => suma(z.map(y => (y - zm[i]) ** 2)))), levF = (N - 2) * entre / dentro;
  const sp2 = ((n[0] - 1) * s2[0] + (n[1] - 1) * s2[1]) / (N - 2), ee = Math.sqrt(sp2 * (1 / n[0] + 1 / n[1])), gl = N - 2, tI = dif / ee;
  const eeW = Math.sqrt(s2[0] / n[0] + s2[1] / n[1]), glW = (s2[0] / n[0] + s2[1] / n[1]) ** 2 / ((s2[0] / n[0]) ** 2 / (n[0] - 1) + (s2[1] / n[1]) ** 2 / (n[1] - 1)), tW = dif / eeW;
  const ic = (e, df) => [dif - tCrit(df) * e, dif + tCrit(df) * e];
  return {n, m, dt: s2.map(Math.sqrt), ees: s2.map((x, i) => Math.sqrt(x / n[i])), dif, levF, levP: 1 - fCdf(levF, 1, N - 2), tI, gl, pIgual: pT2(tI, gl), eeI: ee, icI: ic(ee, gl), tW, glW, pW: pT2(tW, glW), eeW, icW: ic(eeW, glW)};
}
const fCdf = (f, d1, d2) => f <= 0 ? 0 : 1 - betai(d2 / (d2 + d1 * f), d2 / 2, d1 / 2);
/* prueba exacta de Fisher, bilateral (suma de las tablas no más probables que la observada) */
function fisher2(a, b, c, d) {
  const n1 = a + b, n0 = c + d, m = a + c, N = n1 + n0, lf = x => lgamma(x + 1), K = lf(n1) + lf(n0) + lf(m) + lf(N - m) - lf(N), P = x => Math.exp(K - lf(x) - lf(n1 - x) - lf(m - x) - lf(n0 - m + x)), p0 = P(a); let s = 0;
  for (let x = Math.max(0, m - n0); x <= Math.min(n1, m); x++) { const p = P(x); if (p <= p0 * (1 + 1e-7)) s += p; } return Math.min(1, s);
}

/* ══ LABORATORIOS DE 935 ══ */
/* ── 12a. Ensayo con incumplimiento: intención de tratar, por protocolo y según tratamiento recibido ──
   grave: los pacientes de peor pronóstico incumplen más en el grupo de intervención. El riesgo basal medio es r0. */
function ensayoSim(seed, {n = 1000, r0 = 0.3, rr = 0.6, inc = 0.2, grave = true}) {
  const r = prng(seed), P = [];
  for (const g of [1, 2]) for (let i = 0; i < n; i++) {
    const sev = r() < 0.4, pInc = g === 1 ? (grave ? clamp(inc * (sev ? 1.9 : 0.4), 0, 1) : inc) : 0, cumple = r() >= pInc, recibe = g === 1 && cumple;
    P.push({g, sev, cumple, recibe, ev: r() < clamp(r0 * (sev ? 1.6 : 0.6) * (recibe ? rr : 1), 0, 1)});
  }
  const rs = (A, B) => { const r1 = A.filter(p => p.ev).length / A.length, r2 = B.filter(p => p.ev).length / B.length; return {r1, r2, rr: r1 / r2, n1: A.length, n2: B.length}; };
  const G1 = P.filter(p => p.g === 1), G2 = P.filter(p => p.g === 2);
  return {itt: rs(G1, G2), pp: rs(G1.filter(p => p.cumple), G2), at: rs(P.filter(p => p.recibe), P.filter(p => !p.recibe)), inc: G1.filter(p => !p.cumple).length / n};
}

/* ── 12b. Aleatorización: simple, por bloques de 4 o estratificada por sexo (bloques dentro de cada sexo) ──
   Devuelve la proporción de repeticiones en que los grupos difieren en tamaño ≥ 10 % del total o en ≥ 10 puntos de mujeres */
function desequilibrio(seed, {n, metodo, reps = 1000}) {
  const r = prng(seed); let des = 0, desS = 0;
  for (let k = 0; k < reps; k++) {
    const sexo = Array.from({length: n}, () => r() < 0.5), asig = Array(n); const bloque = () => mezcla2([1, 1, 2, 2], r);
    if (metodo === 'simple') for (let i = 0; i < n; i++) asig[i] = r() < 0.5 ? 1 : 2;
    else if (metodo === 'bloques') { let b = []; for (let i = 0; i < n; i++) { if (!b.length) b = bloque(); asig[i] = b.pop(); } }
    else { const B = {true: [], false: []}; for (let i = 0; i < n; i++) { const s = sexo[i]; if (!B[s].length) B[s] = bloque(); asig[i] = B[s].pop(); } }
    const n1 = asig.filter(a => a === 1).length, n2 = n - n1; if (Math.abs(n1 - n2) > 0.1 * n) des++;
    const m1 = sexo.filter((s, i) => s && asig[i] === 1).length / Math.max(1, n1), m2 = sexo.filter((s, i) => s && asig[i] === 2).length / Math.max(1, n2); if (Math.abs(m1 - m2) >= 0.1) desS++;
  }
  return {tam: des / reps, sexo: desS / reps};
}
function mezcla2(a, r) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }
/* bloques de tamaño b: ya asignados a pacientes al grupo A y m al B dentro del bloque; probabilidad de que el siguiente vaya a B */
const probSiguienteB = (b, a, m) => (b / 2 - m) / (b - a - m);

/* ── 12c. Medidas de impacto a partir del riesgo basal r0 y el riesgo relativo rr (o de la proporción de expuestos pe) ── */
function impacto({r0, rr, pe = 0.3}) {
  const r1 = r0 * rr, rar = r0 - r1;
  return {r1, rar, rrr: 1 - rr, nnt: rar === 0 ? Infinity : 1 / Math.abs(rar), dana: rar < 0, fae: rr > 1 ? (rr - 1) / rr : null, fap: rr > 1 ? pe * (rr - 1) / (1 + pe * (rr - 1)) : null};
}

/* ── 12d. Prueba diagnóstica binormal: sanos N(0, 1) y enfermos N(d, 1); positivo si el valor supera el corte c ── */
function binormal({d, c}) { const sens = 1 - normCdf(c - d), esp = normCdf(c); return {sens, esp, cpPos: esp < 1 ? sens / (1 - esp) : Infinity, cpNeg: esp > 0 ? (1 - sens) / esp : Infinity}; }
const aucBinormal = d => normCdf(d / Math.SQRT2);
const postPrueba = (pre, cp) => { const o = pre / (1 - pre) * cp; return o / (1 + o); };

/* ── 12e. Tamaño muestral para comparar dos medias (aproximación normal, bilateral, grupos iguales) y potencia ── */
function nDosMedias({d, sd, alfa = 0.05, pot = 0.8}) { const za = normInv(1 - alfa / 2), zb = normInv(pot); return Math.ceil(2 * (za + zb) ** 2 * sd * sd / (d * d) - 1e-9); }
const potenciaMedias = ({n, d, sd, alfa = 0.05}) => normCdf(Math.abs(d) / (sd * Math.sqrt(2 / n)) - normInv(1 - alfa / 2));
const conPerdidas = (n, p) => Math.ceil(n / (1 - p) - 1e-9);

/* ── 12f. Fiabilidad: alfa de Cronbach (filas = personas, columnas = ítems), alfa estandarizado y kappa de Cohen (tabla 2 × 2 de dos observadores) ── */
function alfaCronbach(M) { const k = M[0].length, vi = suma(Array.from({length: k}, (_, j) => varianza(M.map(f => f[j])))), vt = varianza(M.map(suma)); return k / (k - 1) * (1 - vi / vt); }
const alfaSinItem = (M, j) => alfaCronbach(M.map(f => f.filter((_, i) => i !== j)));
const alfaEst = (k, r) => k * r / (1 + (k - 1) * r);
function itemsSim(seed, {n = 200, k = 6, r = 0.35, malo = false}) {
  const rr = prng(seed), carga = Math.sqrt(r);
  return Array.from({length: n}, () => { const f = normal(rr); return Array.from({length: k}, (_, j) => { const z = (malo && j === k - 1) ? normal(rr) : carga * f + Math.sqrt(1 - r) * normal(rr); return clamp(Math.round(3 + z * 1.1), 1, 5); }); });
}
function kappa({a, b, c, d}) { const N = a + b + c + d, po = (a + d) / N, pe = ((a + b) * (a + c) + (c + d) * (b + d)) / (N * N); return {po, pe, k: (po - pe) / (1 - pe)}; }

/* ── 12g. Validez: error de clasificación de la exposición en casos y controles, y selección distinta por casilla ──
   tabla: a = expuestos casos, b = expuestos controles, c = no expuestos casos, d = no expuestos controles */
function malClasificado({a, b, c, d}, {seCa, esCa, seCo, esCo}) {
  const A = a * seCa + c * (1 - esCa), C = a + c - A, B = b * seCo + d * (1 - esCo), D = b + d - B;
  return {a: A, b: B, c: C, d: D, or: A * D / (B * C)};
}
const seleccionado = ({a, b, c, d}, {pa, pb, pc, pd}) => { const A = a * pa, B = b * pb, C = c * pc, D = d * pd; return {a: A, b: B, c: C, d: D, or: A * D / (B * C)}; };

/* ── 13. Examen con las reglas de la guía: +1 acierto, −penal fallo, 0 en blanco; nota sobre 10 (mínimo 0) ── */
function notaExamen(oks, penal = 0.25) {                  // oks: true, false o null (en blanco)
  const bien = oks.filter(x => x === true).length, mal = oks.filter(x => x === false).length, puntos = bien - penal * mal;
  return {bien, mal, blanco: oks.length - bien - mal, puntos, nota: oks.length ? Math.max(0, puntos / oks.length * 10) : 0};
}

/* ── 14. Puntuación de los retos ──
   V/F: +1 acierto, −1 error, 0 sin responder. Opción múltiple con n opciones: +1, −1/(n−1), 0 (como los exámenes de opción múltiple con penalización).
   Emparejar: +1 / 0. «num» (respuesta numérica con tolerancia): +1 / 0. «pos»: +1 / 0. */
const nOpc = item => Array.isArray(item.opc) ? item.opc.length : item.opc && item.opc.es ? item.opc.es.length : 0;
function numOk(item, resp) {
  const v = typeof resp === 'number' ? resp : parseFloat(String(resp).replace(',', '.'));
  if (!isFinite(v)) return false;
  const tol = item.tolAbs !== undefined ? item.tolAbs : Math.abs(item.ok) * (item.tolRel !== undefined ? item.tolRel : 0.05);
  return Math.abs(v - item.ok) <= tol + 1e-9;
}
function puntuaItem(item, resp) {
  if (resp === null || resp === undefined || resp === '') return 0;
  if (item.tipo === 'vf') return resp === item.ok ? 1 : -1;
  if (item.tipo === 'om') return resp === item.ok ? 1 : -1 / (nOpc(item) - 1);
  if (item.tipo === 'emp') { const tot = item.pares.length, bien = item.pares.filter((p, i) => resp[i] === i).length; return bien === tot ? 1 : 0; }
  if (item.tipo === 'comp' || item.tipo === 'pos') return resp === item.ok ? 1 : 0;
  if (item.tipo === 'num') return numOk(item, resp) ? 1 : 0;
  return 0;
}
const esCorrecta = (item, resp) => puntuaItem(item, resp) === 1;

/* ── 15. Modelo de dominio por tema: BKT simplificado con olvido ──
   p = probabilidad de dominio. Acierto/fallo actualizan con deslizamiento (S) y adivinanza (G) del tipo de ítem; luego aprendizaje (T).
   Olvido: con el paso de los días p decae hacia el valor inicial (semivida de 14 días). */
const BKT = {p0: 0.2, T: 0.15, S: 0.1, semivida: 14};
const adivina = item => item.tipo === 'vf' ? 0.5 : item.tipo === 'om' ? 1 / nOpc(item) : item.tipo === 'pos' ? 1 / 8 : item.tipo === 'num' ? 0.02 : 0.1;
function bkt(p, ok, G) {
  const S = BKT.S, post = ok ? p * (1 - S) / (p * (1 - S) + (1 - p) * G) : p * S / (p * S + (1 - p) * (1 - G));
  return clamp(post + (1 - post) * BKT.T, 0.01, 0.99);
}
function conOlvido(p, dias) { if (!(dias > 0)) return p; const f = 0.5 ** (dias / BKT.semivida); return BKT.p0 + (p - BKT.p0) * f; }
/* dominio actual de cada tema a partir del historial de respuestas [{tema, ok, G, ts}] (ordenado por ts) */
function dominios(hist, temas, ahora = Date.now()) {
  const d = {}; temas.forEach(t => d[t] = {p: BKT.p0, n: 0, ultimo: 0});
  for (const h of hist) { const x = d[h.tema]; if (!x) continue; if (x.ultimo) x.p = conOlvido(x.p, (h.ts - x.ultimo) / 864e5); x.p = bkt(x.p, h.ok, h.G); x.n++; x.ultimo = h.ts; }
  for (const k in d) if (d[k].ultimo) d[k].p = conOlvido(d[k].p, (ahora - d[k].ultimo) / 864e5);
  return d;
}
/* siguiente misión: la del tema con menos dominio entre las no completadas; si todas están hechas, la de dominio más bajo (repaso espaciado).
   Devuelve el motivo para enseñárselo al estudiante. */
function siguienteMision(misiones, dom, hechas) {
  const pend = misiones.filter(m => !hechas.includes(m.id)), base = pend.length ? pend : misiones;
  const conP = base.map(m => ({m, p: Math.min(...m.temas.map(t => dom[t] ? dom[t].p : BKT.p0))})).sort((a, b) => a.p - b.p || misiones.indexOf(a.m) - misiones.indexOf(b.m));
  if (!conP.length) return null;
  return {id: conP[0].m.id, p: conP[0].p, motivo: pend.length ? 'pendiente_menor_dominio' : 'repaso_menor_dominio'};
}
/* reparto Leitner para el entrenador: caja 1..5, intervalos en días */
const LEITNER = [0, 1, 2, 4, 8, 16];
function cajaNueva(caja, ok) { return ok ? Math.min(5, (caja || 1) + 1) : 1; }
function tocaRepasar(c, ahora = Date.now()) { return !c || (ahora - c.ts) / 864e5 >= LEITNER[c.caja]; }

/* ── 16. Tutor: filtro de chivatazos. Se eliminan las frases que contengan la respuesta (término o cifra) ── */
const _n = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
function filtraChivatazo(texto, prohibidos = [], numeros = []) {
  const frases = String(texto || '').split(/(?<=[.!?¿¡\n])\s+/);
  let quitadas = 0;
  const ok = frases.filter(f => {
    const nf = _n(f);
    const malT = prohibidos.some(p => p && _n(p).length > 2 && nf.includes(_n(p)));
    const malN = numeros.some(x => { const v = Number(x); if (!isFinite(v) || v === 0) return false; return (f.match(/\d+(?:[.,]\d+)?/g) || []).some(m => Math.abs(parseFloat(m.replace(',', '.')) - v) / Math.abs(v) < 0.02); });
    const malO = /\b(opci[oó]n|option|op[cç][aã]o)\s*[a-e1-5]\b|\b(la|the|a)\s+respuesta\s+(correcta\s+)?es\b|\bthe\s+(correct\s+)?answer\s+is\b|\ba\s+resposta\s+(correta\s+)?[eé]\b/i.test(f);
    if (malT || malN || malO) { quitadas++; return false; } return true;
  });
  return {texto: ok.join(' ').trim(), quitadas};
}

/* ── 17. Ganancia de aprendizaje normalizada (Hake): g = (post − pre) / (máx − pre) ── */
function gananciaNorm(pre, post, max) { if (max - pre <= 0) return null; return redondea((post - pre) / (max - pre), 2); }

if (typeof module !== 'undefined') module.exports = {prng, clamp, redondea, lgamma, normCdf, normInv, tCdf, tInv, chi2Cdf, fCdf, suma, media, varianza, dt, cuantil, mediana, normal, Z95, medidas, tablaDe, diagnostico, nProporcion, nDosProp, COLS, ensayoBase, tabla22, estratos, sumaT, mhRR, mhOR, homogeneidad, indCondicional, lecturaEstratos, validos, frecuencias, percentil, explorar, cruzada, tStudent, fisher2, ensayoSim, desequilibrio, probSiguienteB, impacto, binormal, aucBinormal, postPrueba, nDosMedias, potenciaMedias, conPerdidas, alfaCronbach, alfaSinItem, alfaEst, itemsSim, kappa, malClasificado, seleccionado, notaExamen, nOpc, numOk, puntuaItem, esCorrecta, BKT, adivina, bkt, conOlvido, dominios, siguienteMision, LEITNER, cajaNueva, tocaRepasar, filtraChivatazo, gananciaNorm};
