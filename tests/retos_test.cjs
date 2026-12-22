/* Pruebas de los retos, del simulacro y del panel:  node tests/retos_test.cjs */
const fs = require('fs'), vm = require('vm'), path = require('path');
const src = ['curriculum.js', 'labs.js', 'nucleo.js', 'retos.js'].map(f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8')).join('\n;\n');
const ctx = vm.createContext({module: {exports: {}}, Math, Number, String, JSON, Object, Array, Set, Date, isFinite, Infinity, NaN, parseFloat, Error, console});
vm.runInContext(src + '\n;globalThis.X = {LABS, MISIONES, TEMAS, RA, CURSO, REFS, PLANTILLAS, TEMA_PL, nuevoReto, corrige, generaExamen, PL_EXAMEN, notaExamen, ensayoBase, ensayoSim, desequilibrio, impacto, binormal, alfaCronbach, itemsSim, malClasificado, medidas, tabla22, tStudent, diagnostico, validaLabs, agrega, prePost, ESQUEMA};', ctx);
const X = ctx.X; let fallos = 0; const ok = (c, m) => { if (!c) fallos++; console.log(c ? '✓' : '✕', m); };
const rt = (x, l) => x === null || x === undefined ? '' : typeof x === 'number' ? String(x) : typeof x === 'string' ? x : Array.isArray(x) ? x.map(y => rt(y, l)).join(' · ') : x.t ? fill(x.t[l], x.a, l) : x[l] !== undefined ? x[l] : JSON.stringify(x);
const fill = (s, a, l) => String(s).replace(/\{(\d+)\}/g, (m, i) => a && a[+i] !== undefined ? rt(a[+i], l) : m);
const labs = Object.keys(X.PLANTILLAS), temas = new Set(X.TEMAS.map(t => t.id)), P = [], N = 300; let total = 0;
ok(labs.length === 7 && labs.every(l => X.MISIONES.some(m => m.id === l)), 'siete laboratorios, uno por misión');
for (const lab of labs) {
  ok(JSON.stringify(Object.keys(X.LABS[lab].retos).sort()) === JSON.stringify(['pre', ...X.PLANTILLAS[lab]].sort()), lab + ': cada plantilla tiene textos y viceversa');
  for (const pl of ['pre', ...X.PLANTILLAS[lab]]) for (let s = 1; s <= N; s++) {
    total++; const r = X.nuevoReto(lab, pl, s * 7919), T = X.LABS[lab].retos[pl], q = m => P.push(`${lab}.${pl}#${s} ${m}`);
    if (JSON.stringify(r) !== JSON.stringify(X.nuevoReto(lab, pl, s * 7919))) q('no determinista');
    if (!temas.has(r.tema) || !X.MISIONES.find(m => m.id === lab).temas.includes(r.tema)) q('tema ' + r.tema);
    for (const l of ['es', 'en', 'pt']) for (const tx of [fill(T.enun[l], r.a, l), fill(T.sol[l], r.solA, l), ...T.pistas.map(p => fill(p[l], r.pistaA, l)), ...(r.opc || []).map(o => rt(o, l))]) if (!tx || /\{\d\}|undefined|NaN|\[object/.test(tx)) q(l + ' hueco: ' + tx);
    if (r.tipo === 'om') { if (new Set(r.opc.map(o => rt(o, 'es'))).size !== r.opc.length) q('opciones repetidas'); if (r.opc.length < 3) q('pocas opciones'); if (!X.corrige(r, r.ok).ok) q('correcta no pasa'); r.opc.forEach((_o, i) => { if (i !== r.ok && X.corrige(r, i).ok) q('mala pasa'); }); }
    else if (r.tipo === 'vf') { if (!X.corrige(r, r.ok).ok || X.corrige(r, !r.ok).ok) q('vf'); }
    else if (!isFinite(r.ok) || !X.corrige(r, String(r.ok).replace('.', ',')).ok || X.corrige(r, r.ok * 1.2 + 3).ok) q('num ' + r.ok);
  }
}
ok(!P.length, `${total} retos generados: deterministas, sin huecos en 3 idiomas, la correcta pasa y las demás no`); P.slice(0, 12).forEach(x => console.log('   ', x));
/* la posición de la correcta no delata la respuesta */
const pos = [0, 0, 0, 0]; for (let s = 1; s < 800; s++) pos[X.nuevoReto('aleatoriza', 'elemento', s * 31).ok]++; ok(Math.min(...pos) > 140, 'la correcta se reparte entre las cuatro posiciones: ' + pos);
/* las predicciones de cada laboratorio, frente al cálculo */
const E = X.ensayoSim(1, {inc: 0.3, rr: 0.6, grave: true}); ok(E.itt.rr > 0.6 && E.pp.rr < E.itt.rr && E.at.rr < E.itt.rr, 'Ensayo: intención de tratar más cerca de 1; protocolo y según tratamiento más lejos');
const A0 = X.desequilibrio(3, {n: 20, metodo: 'simple'}), A1 = X.desequilibrio(3, {n: 20, metodo: 'bloques'}), A2 = X.desequilibrio(3, {n: 20, metodo: 'estrat'}); ok(A0.tam > 0.3 && A1.tam === 0 && A2.sexo < A1.sexo, 'Aleatorizar: con 20 pacientes, la simple desequilibra; los bloques igualan el tamaño y estratificar, el sexo');
ok(Math.round(X.impacto({r0: 0.2, rr: 0.5}).nnt) === 10 && Math.round(X.impacto({r0: 0.02, rr: 0.5}).nnt) === 100, 'Impacto: NNT de 10 y de 100 con el mismo RR');
ok(X.binormal({d: 1.5, c: 0.5}).sens > X.binormal({d: 1.5, c: 1}).sens && X.binormal({d: 1.5, c: 0.5}).esp < X.binormal({d: 1.5, c: 1}).esp, 'Diagnóstica: bajar el corte sube la sensibilidad y baja la especificidad');
const M = X.itemsSim(4, {k: 10, r: 0.3}), M2 = M.map(f => [...f, ...f.map(v => v)]); ok(X.alfaCronbach(M2) > X.alfaCronbach(M), 'Cuestionario: duplicar los ítems sube el alfa');
const MC = X.malClasificado({a: 120, b: 80, c: 180, d: 320}, {seCa: 0.8, esCa: 0.9, seCo: 0.8, esCo: 0.9}).or; ok(MC > 1 && MC < 120 * 320 / (80 * 180), 'Sesgos: error no diferencial lleva la OR hacia 1');
let malD = 0; for (let s = 1; s <= 200; s++) { const F = X.ensayoBase(s * 991 >>> 0); if (!F || F.length !== 300) { malD++; continue; } const i = X.medidas(X.tabla22(F, 'grupo', 'transf')), p = X.medidas(X.tabla22(F.filter(f => f.cumple === 1), 'grupo', 'transf')); if (!(i.rrIC[1] < 1 && p.rr < i.rr && X.tStudent(F, 'hb1', 'grupo').dif > 0.5 && F.filter(f => f.grupo === 1).length === 150)) malD++; }
ok(!malD, '200 bases del ensayo: 300 pacientes, 150 por grupo, efecto por intención de tratar y protocolo más extremo');
/* examen */
let malEx = 0; for (let s = 1; s <= 40; s++) { const e = X.generaExamen(s * 101, 25), q = e.map(x => X.nuevoReto(x.lab, x.pl, x.seed)), k = new Set(q.map(x => x.lab + x.pl + JSON.stringify(x.a) + (x.a.length ? '' : rt(x.opc[x.ok], 'es')))); if (e.length !== 25 || k.size !== 25 || q.some(x => x.opc.length !== 4) || new Set(q.map(x => x.lab)).size !== 7) malEx++; }
ok(!malEx, '40 simulacros: 25 preguntas distintas, de 4 opciones y de los 7 laboratorios'); 
ok(X.notaExamen(Array(25).fill(true), 0.33).nota === 10 && Math.abs(X.notaExamen([...Array(15).fill(true), ...Array(10).fill(false)], 0.33).nota - 4.68) < 1e-9 && X.notaExamen(Array(25).fill(false), 0.33).nota === 0, 'nota con −0,33 por fallo');
/* panel */
ok(X.validaLabs(JSON.parse(JSON.stringify(X.LABS))).length === 0, 'labs.json original válido'); const roto = JSON.parse(JSON.stringify(X.LABS)); roto.aleatoriza.retos.elemento.enun.en = 'x'; ok(X.validaLabs(roto).length > 0, 'labs.json sin huecos se rechaza');
const reg = {esquema: X.ESQUEMA, pid: 'a', eventos: [{v: 'respuesta', lab: 'ensayo', pl: 'pre', ok: true}], resumen: {pre: 50, post: 80, g: 0.6, dominio: {'1.1': 0.5}}}; const A = X.agrega([reg, reg, {x: 1}]); ok(A.n === 2 && A.descartados === 1 && A.post === 80, 'agregación de registros');
ok(X.RA.length === 5 && X.RA.every(r => r.literal) && X.TEMAS.filter(t => t.mod !== '5').every(t => X.MISIONES.some(m => m.temas.includes(t.id))), 'los cinco objetivos literales y todos los temas de las unidades 1 a 4 tienen laboratorio');
console.log(fallos ? fallos + ' FALLOS' : 'Todo correcto'); process.exit(fallos ? 1 : 0);
