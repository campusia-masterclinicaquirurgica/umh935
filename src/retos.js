/* ══ Retos de los 7 laboratorios de umh935: se GENERAN y se CORRIGEN por código (lógica pura, sin DOM; se prueba en Node: tests/retos_test.cjs).
   Un reto guarda DATOS, no frases: el enunciado es una referencia a LABS[lab].retos[plantilla] y sus huecos ({0}, {1}…) son números,
   textos {es,en,pt} o plantillas anidadas {t, a}. La interfaz lo traduce al pintar, en el idioma del momento.
   Misma semilla → mismo reto (el profesorado puede reproducir cualquier variante). ══ */

/* semilla a partir de un texto (FNV-1a de 32 bits) */
function hashStr(s) { let h = 0x811c9dc5; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; }
const elige = (r, a) => a[Math.floor(r() * a.length)];
function mezcla(a, r) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }
/* opción múltiple: la correcta y los distractores, mezclados; devuelve {opc, ok} */
function om(r, buena, malas) { const o = mezcla([buena, ...malas], r); return {opc: o, ok: o.indexOf(buena)}; }
const entre = (r, a, b, paso = 1) => a + Math.floor(r() * (Math.floor((b - a) / paso) + 1)) * paso;

/* formato de números dentro de los retos: cadenas ya con la coma o el punto de cada idioma, para que la interfaz no redondee */
const fx = (x, d = 1) => { const s = Number(x).toFixed(d); return {es: s.replace('.', ','), en: s, pt: s.replace('.', ',')}; };
const nfr = (x, d = 1) => Math.abs(x - Math.round(x)) < 1e-9 ? Math.round(x) : fx(x, d);
const num2 = x => { const s = String(+Number(x).toPrecision(6)); return {es: s.replace('.', ','), en: s, pt: s.replace('.', ',')}; };

/* plantillas de post-test de cada laboratorio (la «pre» es el reto de predicción, siempre el primero) */
const PLANTILLAS = {ensayo: ['itt', 'analisis', 'pp', 'afirma'], aleatoriza: ['elemento', 'bloque', 'afirma'], impacto: ['nnt', 'medida', 'rrr', 'fae', 'afirma'],
  diagnostica: ['cp', 'uso', 'post', 'vpp', 'afirma'], tamano: ['medias', 'efecto', 'perdidas', 'afirma'], cuestionario: ['alfa', 'propiedad', 'kappa', 'afirma'], sesgos: ['tipo', 'seleccion', 'afirma']};
/* tema del programa que trabaja cada plantilla */
const _T = (lab, tema) => Object.fromEntries(['pre', ...PLANTILLAS[lab]].map(p => [p, tema]));
const TEMA_PL = {ensayo: _T('ensayo', '1.1'), aleatoriza: _T('aleatoriza', '1.1'), impacto: _T('impacto', '1.2'), diagnostica: _T('diagnostica', '1.3'), tamano: _T('tamano', '2.1'), cuestionario: _T('cuestionario', '3.1'), sesgos: _T('sesgos', '4.1')};

const tpl = (t, ...a) => ({t, a});                        // plantilla anidada: se rellena al pintar
const VF = v => v ? LABS.meta.vf.v : LABS.meta.vf.f;
/* reto de clasificación a partir de un banco [{k, txt, …}] y un diccionario de categorías; n = número de opciones */
function deBanco(r, banco, cats, n = 4, por = null) {
  const x = elige(r, banco), otras = mezcla(Object.keys(cats).filter(k => k !== x.k), r).slice(0, n - 1);
  return {tipo: 'om', ...om(r, cats[x.k], otras.map(k => cats[k])), a: [x.txt], solA: [x.txt, cats[x.k], por ? x[por] : ''], clave: [cats[x.k]], data: {i: banco.indexOf(x), k: x.k}};
}
const deAfirma = (r, lista) => { const x = elige(r, lista); return {tipo: 'vf', ok: x.v, a: [x.txt], solA: [x.txt, VF(x.v), x.por], clave: [], data: {i: lista.indexOf(x)}}; };
/* tabla que acompaña a un reto: cabecera y filas con textos traducibles o números */
const tabla2 = (cab, filas) => ({cab, filas});

/* generadores: cada uno recibe el PRNG de su semilla y devuelve el reto como datos. Las cifras salen de src/nucleo.js.
   «clave» y «numeros» son lo que el tutor no puede decir. */
const deLista = (r, ops) => om(r, ops[0], ops.slice(1));     // la primera opción es la correcta
const preDe = lab => r => { const O = LABS[lab].preOp; return {tipo: 'om', ...om(r, O[0], O.slice(1)), clave: [O[0]]}; };
const pc = x => redondea(x * 100, 1);
const GEN = {
  ensayo: {
    pre: preDe('ensayo'),
    itt: r => { const n1 = entre(r, 100, 300, 10), n2 = entre(r, 100, 300, 10), e2 = Math.round(n2 * entre(r, 20, 40) / 100), e1 = Math.round(n1 * entre(r, 10, 22) / 100), inc = entre(r, 2, Math.max(3, Math.round(e1 / 3))), v = redondea(e1 / n1 / (e2 / n2), 2);
      return {tipo: 'num', ok: v, tolAbs: 0.011, unidad: '', a: [n1, e1, inc, n2, e2], solA: [n1, e1, inc, n2, e2, fx(v, 2)], numeros: [v], data: {n1, e1, inc, n2, e2}}; },
    pp: r => { const n1 = entre(r, 120, 300, 10), nc = entre(r, 10, 40), n2 = entre(r, 120, 300, 10), e2 = Math.round(n2 * entre(r, 20, 40) / 100), e1 = Math.round((n1 - nc) * entre(r, 8, 18) / 100), v = redondea(e1 / (n1 - nc) / (e2 / n2), 2);
      return {tipo: 'num', ok: v, tolAbs: 0.011, unidad: '', a: [n1, nc, e1, n2, e2], solA: [n1, nc, e1, n2, e2, n1 - nc, fx(v, 2)], numeros: [v], data: {n1, nc, e1, n2, e2}}; },
    analisis: r => { const A = LABS.ensayo.an; return deBanco(r, LABS.ensayo.anCasos, {itt: A.itt, pp: A.pp, at: A.at, mitt: A.mitt}, 4, 'por'); },
    afirma: r => deAfirma(r, LABS.ensayo.afirma)
  },
  aleatoriza: {
    pre: preDe('aleatoriza'),
    bloque: r => { const b = elige(r, [4, 6, 8]); let a, m; do { a = entre(r, 0, b / 2); m = entre(r, 0, b / 2); } while (a + m >= b || a + m < 1); const v = redondea(probSiguienteB(b, a, m) * 100, 1);
      return {tipo: 'num', ok: v, tolAbs: 0.6, unidad: '%', a: [b, a, m], solA: [b, a, m, b / 2 - m, b - a - m, nfr(v)], numeros: [v], data: {b, a, m}}; },
    elemento: r => deBanco(r, LABS.aleatoriza.elemCasos, LABS.aleatoriza.elem, 4, 'por'),
    afirma: r => deAfirma(r, LABS.aleatoriza.afirma)
  },
  impacto: {
    pre: preDe('impacto'),
    nnt: r => { let r0, r1; do { r0 = entre(r, 8, 45); r1 = entre(r, 3, r0 - 2); } while ((r0 - r1) < 2); const d = (r0 - r1) / 100, v = Math.ceil(1 / d - 1e-9);
      return {tipo: 'num', ok: v, tolAbs: 0.01, unidad: '', a: [r0, r1], solA: [r0, r1, num2(d), fx(1 / d, 2), v], numeros: [v, redondea(1 / d, 2)], data: {r0, r1}}; },
    rrr: r => { const r0 = entre(r, 10, 40), r1 = entre(r, 3, r0 - 3), v = redondea((r0 - r1) / r0 * 100, 1);
      return {tipo: 'num', ok: v, tolAbs: 0.6, unidad: '%', a: [r0, r1], solA: [r0, r1, nfr(v)], numeros: [v], data: {r0, r1}}; },
    fae: r => { const rr = entre(r, 12, 40) / 10, v = redondea((rr - 1) / rr * 100, 1);
      return {tipo: 'num', ok: v, tolAbs: 0.6, unidad: '%', a: [fx(rr, 1)], solA: [fx(rr, 1), nfr(v)], numeros: [v], data: {rr}}; },
    medida: r => deBanco(r, LABS.impacto.medCasos, LABS.impacto.medida, 4, 'por'),
    afirma: r => deAfirma(r, LABS.impacto.afirma)
  },
  diagnostica: {
    pre: preDe('diagnostica'),
    cp: r => { const se = entre(r, 60, 98), es = entre(r, 60, 97), v = redondea(se / (100 - es), 2);
      return {tipo: 'num', ok: v, tolAbs: 0.011, unidad: '', a: [se, es], solA: [se, es, num2(se / 100), num2(es / 100), fx(v, 2)], numeros: [v], data: {se, es}}; },
    post: r => { const pre = entre(r, 5, 50), cp = elige(r, [2, 3, 4, 5, 6, 8, 10]), o = pre / (100 - pre), o2 = o * cp, v = redondea(o2 / (1 + o2) * 100, 1);
      return {tipo: 'num', ok: v, tolAbs: 0.6, unidad: '%', a: [pre, cp], solA: [pre, cp, fx(o, 3), fx(o2, 3), nfr(v)], numeros: [v], data: {pre, cp}}; },
    vpp: r => { const prev = elige(r, [1, 2, 5, 10, 20, 30]), se = entre(r, 70, 98), es = entre(r, 80, 98), D = diagnostico({prev: prev / 100, sens: se / 100, esp: es / 100}), v = redondea(D.vpp * 100, 1);
      return {tipo: 'num', ok: v, tolAbs: 0.6, unidad: '%', a: [prev, se, es], solA: [prev, se, es, nfr(redondea(D.vp, 1)), nfr(redondea(D.fp, 1)), nfr(v)], numeros: [v], data: {prev, se, es}}; },
    uso: r => deBanco(r, LABS.diagnostica.usoCasos, LABS.diagnostica.uso, 4, 'por'),
    afirma: r => deAfirma(r, LABS.diagnostica.afirma)
  },
  tamano: {
    pre: preDe('tamano'),
    medias: r => { const d = elige(r, [0.5, 0.6, 0.8, 1, 1.2, 1.5]), sd = elige(r, [1, 1.2, 1.5, 2]), pot = elige(r, [80, 90]), zb = pot === 80 ? 0.84 : 1.28, x = 2 * (1.96 + zb) ** 2 * sd * sd / (d * d), v = Math.ceil(x - 1e-9);
      return {tipo: 'num', ok: v, tolAbs: 1, unidad: '', a: [fx(d, 1), fx(sd, 1), pot], solA: [fx(d, 1), fx(sd, 1), pot, fx(zb, 2), fx(x, 1), v], numeros: [v], data: {d, sd, pot}}; },
    perdidas: r => { const n = entre(r, 40, 200), p = elige(r, [10, 15, 20, 25]), x = n / (1 - p / 100), v = Math.ceil(x - 1e-9);
      return {tipo: 'num', ok: v, tolAbs: 0.01, unidad: '', a: [n, p], solA: [n, p, num2(p / 100), fx(x, 1), v], numeros: [v], data: {n, p}}; },
    efecto: r => deBanco(r, LABS.tamano.efCasos, LABS.tamano.efecto, 4, 'por'),
    afirma: r => deAfirma(r, LABS.tamano.afirma)
  },
  cuestionario: {
    pre: preDe('cuestionario'),
    alfa: r => { const k = entre(r, 4, 20), rr = entre(r, 15, 60) / 100, v = redondea(alfaEst(k, rr), 2);
      return {tipo: 'num', ok: v, tolAbs: 0.011, unidad: '', a: [k, num2(rr)], solA: [k, num2(rr), k - 1, fx(v, 2)], numeros: [v], data: {k, rr}}; },
    kappa: r => { let a, b, c, d; do { a = entre(r, 5, 50); b = entre(r, 1, 15); c = entre(r, 1, 15); d = 100 - a - b - c; } while (d < 10); const K = kappa({a, b, c, d}), v = redondea(K.k, 2);
      return {tipo: 'num', ok: v, tolAbs: 0.011, unidad: '', a: [a, d, b, c], solA: [a, d, b, c, num2(K.po), fx(K.pe, 4), fx(v, 2)], numeros: [v], data: {a, b, c, d}}; },
    propiedad: r => deBanco(r, LABS.cuestionario.propCasos, LABS.cuestionario.prop, 4, 'por'),
    afirma: r => deAfirma(r, LABS.cuestionario.afirma)
  },
  sesgos: {
    pre: preDe('sesgos'),
    seleccion: r => { const a = entre(r, 40, 120), b = entre(r, 40, 120), c = entre(r, 40, 120), d = entre(r, 100, 300), p = elige(r, [40, 50, 60, 70, 80]), D = Math.round(d * p / 100), o = redondea(a * d / (b * c), 2), v = redondea(a * D / (b * c), 2);
      return {tipo: 'num', ok: v, tolAbs: 0.011, unidad: '', a: [a, b, c, d, p], solA: [a, b, c, d, p, fx(o, 2), D, fx(v, 2)], numeros: [v], data: {a, b, c, d, p}}; },
    tipo: r => deBanco(r, LABS.sesgos.tipoCasos, LABS.sesgos.tipo, 4, 'por'),
    afirma: r => deAfirma(r, LABS.sesgos.afirma)
  }
};

/* ── Simulacro con el formato de la guía: n preguntas de 4 opciones de las unidades 1 a 3, todas distintas y repartidas entre los laboratorios ── */
const PL_EXAMEN = () => Object.keys(PLANTILLAS).flatMap(l => ['pre', ...PLANTILLAS[l]].map(p => [l, p])).filter(([l, p]) => { const g = nuevoReto(l, p, 1); return g.tipo === 'om' && g.opc.length === 4; });
function generaExamen(seed, n = 40) {
  const r = prng(seed), pls = PL_EXAMEN(), labs = [...new Set(pls.map(x => x[0]))], vistos = new Set(), out = []; let i = 0, fallos = 0;
  while (out.length < n && fallos < 4000) {
    const l = labs[i % labs.length], mias = pls.filter(x => x[0] === l), [, p] = elige(r, mias), q = nuevoReto(l, p, Math.floor(r() * 4294967295)), k = l + p + JSON.stringify(q.a) + (q.a.length ? '' : JSON.stringify(q.opc[q.ok]));
    if (vistos.has(k)) { fallos++; if (fallos % 25 === 0) i++; continue; } vistos.add(k); out.push({lab: l, pl: p, seed: q.seed}); i++;
  }
  return mezcla(out, r);
}

/* reto completo a partir de laboratorio, plantilla y semilla */
function nuevoReto(lab, pl, seed) {
  const s = seed >>> 0, g = GEN[lab][pl](prng(s), s);
  return {id: `${lab}.${pl}#${s}`, lab, pl, seed: s, pre: pl === 'pre', tema: g.tema || TEMA_PL[lab][pl], tipo: g.tipo, a: g.a || [], opc: g.opc, ok: g.ok,
    tolAbs: g.tolAbs, tolRel: g.tolRel, unidad: g.unidad || '', pares: g.pares, orden: g.orden, pistaA: g.pistaA || g.a || [], solA: g.solA || g.a || [],
    clave: g.clave || [], numeros: g.numeros || [], data: g.data || {}};
}
/* corrección: el código decide; devuelve si es correcta y la puntuación con la penalización del programa (para el simulacro) */
function corrige(reto, resp) { const p = puntuaItem(reto, resp); return {ok: p === 1, p}; }

/* siguiente plantilla dentro de un laboratorio: primero las que tocan repaso (Leitner), luego la caja más baja y la más antigua;
   nunca la misma dos veces seguidas (práctica intercalada). Devuelve también el motivo, para enseñarlo. */
function eligePlantilla(lab, cajas, ultima, ahora = Date.now()) {
  const pls = PLANTILLAS[lab], est = pls.map((pl, i) => { const c = cajas[lab + '.' + pl]; return {pl, i, nueva: !c, toca: tocaRepasar(c, ahora), caja: c ? c.caja : 0, ts: c ? c.ts : 0}; });
  const cand = est.filter(e => e.pl !== ultima || pls.length === 1);
  cand.sort((a, b) => (b.toca - a.toca) || (a.caja - b.caja) || (a.ts - b.ts) || (a.i - b.i));
  const e = cand[0]; return {pl: e.pl, motivo: e.nueva ? 'nueva' : e.toca ? 'toca_repaso' : 'menor_caja'};
}
/* repasos pendientes en todos los laboratorios (plantillas ya vistas a las que les toca según su caja) */
const pendientesRepaso = (cajas, ahora = Date.now()) => Object.keys(cajas).filter(k => tocaRepasar(cajas[k], ahora)).sort((a, b) => cajas[a].caja - cajas[b].caja || cajas[a].ts - cajas[b].ts);

/* pre/post por laboratorio: pre = reto de predicción; post = primeros 3 retos de práctica. Solo cuentan los laboratorios con los dos. */
function prePost(labs) {
  const pares = Object.keys(labs || {}).map(k => labs[k]).filter(l => l && l.pre && l.post && l.post.length).map(l => ({pre: l.pre.ok ? 1 : 0, post: media(l.post.slice(0, 3).map(x => x.ok ? 1 : 0))}));
  if (!pares.length) return {n: 0, pre: null, post: null, g: null};
  const pre = media(pares.map(x => x.pre)), post = media(pares.map(x => x.post));
  return {n: pares.length, pre: redondea(pre * 100, 0), post: redondea(post * 100, 0), g: gananciaNorm(pre * 100, post * 100, 100)};
}

/* ── registro exportado y panel del profesorado ── */
const ESQUEMA = 'umh935-registro';
const DICCIONARIO = [
  ['esquema', 'texto', 'Siempre «umh935-registro»'], ['version', 'entero', 'Versión del formato'], ['app', 'texto', 'Identificador de la app (umh935)'],
  ['pid', 'texto', 'Seudónimo aleatorio creado en el navegador; no identifica a la persona'], ['dia', 'fecha', 'Día de la exportación (AAAA-MM-DD), sin hora'], ['idioma', 'texto', 'Idioma de la interfaz (es, en, pt)'],
  ['eventos[].t', 'entero', 'Segundos desde el primer evento registrado'], ['eventos[].v', 'texto', 'Tipo: respuesta, pista, solucion, tutor, explicacion, experimento, examen'],
  ['eventos[].lab', 'texto', 'Laboratorio (ensayo, aleatoriza, impacto, diagnostica, tamano, cuestionario, sesgos) o «datos» (práctica de datos)'], ['eventos[].pl', 'texto', 'Plantilla del reto (pre = predicción)'],
  ['eventos[].tema', 'texto', 'Tema del programa (1.1–1.3, 2.1–2.2, 3.1–3.4, 4.1)'], ['eventos[].ok', 'lógico', 'Respuesta correcta (solo en «respuesta»)'], ['eventos[].pre', 'lógico', 'Es el reto de predicción (pre-test)'],
  ['eventos[].ms', 'entero', 'Milisegundos desde que se mostró el reto hasta la respuesta'], ['eventos[].pistas', 'entero', 'Pistas vistas antes de responder'],
  ['eventos[].conf', 'entero', 'Confianza declarada en la predicción (1 = poca, 3 = mucha)'], ['eventos[].conceptos', 'entero', 'Conceptos clave detectados en la explicación (no se exporta el texto salvo que la persona lo marque)'],
  ['eventos[].texto', 'texto', 'Solo si la persona lo autoriza: texto de su explicación'], ['eventos[].nota', 'número', 'Nota del simulacro sobre 10 (solo en «examen»)'], ['eventos[].n', 'entero', 'Preguntas del simulacro'], ['resumen.pre', 'número', '% de acierto en las predicciones (laboratorios con pre y post)'],
  ['resumen.post', 'número', '% de acierto en los 3 primeros retos de práctica de esos laboratorios'], ['resumen.g', 'número', 'Ganancia normalizada de Hake: (post − pre) / (100 − pre)'],
  ['resumen.dominio', 'objeto', 'Probabilidad de dominio (BKT con olvido) por tema al exportar']
];
function validaRegistro(j) { return !!(j && j.esquema === ESQUEMA && Array.isArray(j.eventos) && typeof j.pid === 'string'); }
const pearson = (x, y) => { const n = x.length; if (n < 3) return null; const mx = media(x), my = media(y); let sxy = 0, sx = 0, sy = 0; for (let i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sx += (x[i] - mx) ** 2; sy += (y[i] - my) ** 2; } return sx && sy ? redondea(sxy / Math.sqrt(sx * sy), 2) : null; };
/* agrega los registros de varios estudiantes: dificultad (p) y discriminación (correlación ítem-resto) por plantilla, dominio por tema y propuestas */
function agrega(regs) {
  const ok = regs.filter(validaRegistro), por = {}, est = [];
  ok.forEach(j => { const resp = j.eventos.filter(e => e.v === 'respuesta'), m = {}; resp.forEach(e => { const k = e.lab + '.' + e.pl; (m[k] = m[k] || []).push(e.ok ? 1 : 0); }); est.push({m, todos: resp.map(e => e.ok ? 1 : 0)}); });
  const claves = [...new Set(est.flatMap(e => Object.keys(e.m)))].sort();
  claves.forEach(k => {
    const con = est.filter(e => e.m[k]), it = con.map(e => media(e.m[k])), resto = con.map(e => { const o = Object.keys(e.m).filter(x => x !== k).flatMap(x => e.m[x]); return o.length ? media(o) : null; });
    const v = it.map((x, i) => [x, resto[i]]).filter(x => x[1] !== null);
    por[k] = {n: con.length, intentos: con.reduce((s, e) => s + e.m[k].length, 0), p: con.length ? redondea(media(it), 2) : null, disc: pearson(v.map(x => x[0]), v.map(x => x[1]))};
  });
  const res = ok.map(j => j.resumen || {}), num = a => a.filter(x => typeof x === 'number');
  const dom = {}; ok.forEach(j => Object.entries((j.resumen || {}).dominio || {}).forEach(([t, p]) => (dom[t] = dom[t] || []).push(p)));
  const domM = {}; Object.keys(dom).sort().forEach(t => domM[t] = redondea(media(dom[t]), 2));
  const propuestas = [];
  Object.entries(por).forEach(([k, x]) => {
    if (x.n >= 3 && x.p !== null && x.p < 0.3) propuestas.push({tipo: 'dificil', k, v: x.p});
    if (x.n >= 5 && x.p !== null && x.p > 0.95) propuestas.push({tipo: 'facil', k, v: x.p});
    if (x.n >= 5 && x.disc !== null && x.disc < 0.1) propuestas.push({tipo: 'discrimina', k, v: x.disc});
  });
  Object.entries(domM).forEach(([t, p]) => { if (dom[t].length >= 3 && p < 0.4) propuestas.push({tipo: 'tema', k: t, v: p}); });
  const pre = num(res.map(x => x.pre)), post = num(res.map(x => x.post)), g = num(res.map(x => x.g));
  return {n: ok.length, descartados: regs.length - ok.length, pre: pre.length ? redondea(media(pre), 1) : null, post: post.length ? redondea(media(post), 1) : null,
    g: g.length ? redondea(media(g), 2) : null, nG: g.length, items: por, dominio: domM, propuestas};
}

/* ¿un labs.json cargado por el profesorado tiene la misma forma que el original? (mismas claves y textos en los tres idiomas) */
function validaLabs(nuevo, base = LABS) {
  const errores = [];
  const recorre = (a, b, ruta) => {
    if (errores.length > 20) return;
    if (b && typeof b === 'object' && !Array.isArray(b) && 'es' in b && typeof b.es === 'string') {
      ['es', 'en', 'pt'].forEach(l => { if (!a || typeof a[l] !== 'string' || !a[l].trim()) errores.push(ruta + '.' + l); });
      const hu = s => [...new Set(String(s).match(/\{\d+\}/g) || [])].sort().join();
      if (a && ['es', 'en', 'pt'].some(l => typeof a[l] === 'string' && a[l].trim() && hu(a[l]) !== hu(b.es))) errores.push(ruta + ' {n}'); return;
    }
    if (Array.isArray(b)) { if (!Array.isArray(a) || a.length !== b.length) { errores.push(ruta + '[]'); return; } b.forEach((x, i) => recorre(a[i], x, ruta + '[' + i + ']')); return; }
    if (b && typeof b === 'object') { if (!a || typeof a !== 'object') { errores.push(ruta); return; } Object.keys(b).forEach(k => recorre(a[k], b[k], ruta ? ruta + '.' + k : k)); return; }
    if (typeof a !== typeof b) errores.push(ruta);
  };
  recorre(nuevo, base, ''); return errores;
}

if (typeof module !== 'undefined') module.exports = {hashStr, mezcla, om, generaExamen, PL_EXAMEN, PLANTILLAS, TEMA_PL, GEN, nuevoReto, corrige, eligePlantilla, pendientesRepaso, prePost, ESQUEMA, DICCIONARIO, validaRegistro, agrega, validaLabs, pearson};
