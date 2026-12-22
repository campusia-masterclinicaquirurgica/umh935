/* ══ umh935 · los siete simuladores. Dibujos en SVG a mano; los números salen de src/nucleo.js ══ */
const SIM = {};
const CL = {rojo: '#BD2A34', rosa: '#E7A9AD', azul: '#1D6A9C', verde: '#2B7157', ambar: '#A66A00', gris: '#5F5759', tinta: '#1F1B1C', claro: '#E9E2E1', morado: '#6A4C93'};
const r1 = v => Math.round(v * 10) / 10;
const esc1 = (lo, hi, a, b) => v => a + (v - lo) / (hi - lo) * (b - a);
const dec = (v, d = 2) => isFinite(v) ? v.toLocaleString(locale(), {minimumFractionDigits: d, maximumFractionDigits: d}) : '∞';
const por = (v, d = 1) => dec(v * 100, d) + ' %';
const pval = p => p < 0.001 ? '< ' + dec(0.001, 3) : dec(p, 3);
const lectura = pares => `<div class="fa-read">${pares.map(([k, v]) => `<div><small>${esc(k)}</small><b>${v}</b></div>`).join('')}</div>`;
const sl = (id, k, v, min, max, step, lbl, unidad = '') => `<label>${esc(lbl)} <output id="o-${id}-${k}">${fmtN(v)} ${unidad}</output><input type="range" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${v}" aria-label="${esc(lbl)}"></label>`;
const segB = (k, ops, val, et = '') => `<div class="seg" role="group"${et ? ` aria-label="${esc(et)}"` : ''}>${ops.map(([v, txt]) => `<button type="button" data-k="${k}" data-v="${v}" aria-pressed="${String(val) === String(v)}">${esc(txt)}</button>`).join('')}</div>`;
const svgT = (w, h, tit, dentro) => `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(tit)}"><title>${esc(tit)}</title>${dentro}</svg>`;
/* enlaza controles: los deslizadores repintan solo lo calculado; los botones, todo el simulador */
function enlaza(id, box, recalcula) {
  const Sm = lab(id).sim;
  box.querySelectorAll('input[type=range][data-k]').forEach(i => i.oninput = () => { Sm[i.dataset.k] = +i.value; recalcula(); experimento(id); });
  box.querySelectorAll('button[data-k][data-v]').forEach(b => b.onclick = () => { const {k, v} = b.dataset; Sm[k] = isNaN(+v) ? v : +v; experimento(id); pintaSim(id); const q = $('sim-' + id).querySelector(`[data-k="${k}"][data-v="${v}"]`); if (q) q.focus({preventScroll: true}); });
}
const salida = (id, k, v, u = '') => { const o = $('o-' + id + '-' + k); if (o) o.textContent = (typeof v === 'string' ? v : fmtN(v)) + (u ? ' ' + u : ''); };
const ini = (Sm, o) => { Object.keys(o).forEach(k => { if (Sm[k] === undefined) Sm[k] = o[k]; }); return Sm; };
const barH = (v, max, c) => `<span class="fa-barh"><i style="width:${Math.max(0.5, Math.min(100, v / max * 100))}%;background:${c}"></i></span>`;

/* 1 · intención de tratar frente a protocolo */
SIM.ensayo = {pinta(box) {
  const Sm = ini(lab('ensayo').sim, {inc: 20, grave: 1, rr: 0.6}), B = LABS.ensayo;
  box.innerHTML = `<h3>${ico('route')} ${esc(t('Un ensayo con 2000 pacientes'))}</h3><div class="fa-ctl">${sl('ensayo', 'inc', Sm.inc, 0, 50, 5, t('No cumplen en el grupo de intervención'), '%')}${sl('ensayo', 'rr', Sm.rr, 0.3, 1, 0.05, t('Riesgo relativo real en quien lo toma'))}</div>
    ${segB('grave', [[1, t('Incumplen los más graves')], [0, t('Incumplen al azar')]], Sm.grave, t('Quién incumple'))}<div id="enOut"></div>`;
  const calc = () => {
    salida('ensayo', 'inc', Sm.inc, '%'); salida('ensayo', 'rr', dec(Sm.rr, 2)); const R = ensayoSim(hashStr('en' + S.pid), {inc: Sm.inc / 100, rr: Sm.rr, grave: !!Sm.grave});
    const fil = [['itt', R.itt], ['pp', R.pp], ['at', R.at]], mx = 1.2;
    $('enOut').innerHTML = `<div class="fa-tw"><table class="fa-res"><thead><tr><th scope="col">${esc(t('Análisis'))}</th><th scope="col">${esc(t('Pacientes'))}</th><th scope="col">${esc(t('Riesgo'))}</th><th scope="col">RR</th></tr></thead><tbody>
      ${fil.map(([k, x]) => `<tr><th scope="row">${esc(L(B.an[k]))}<br><small>${esc(L(B.anDef[k]))}</small></th><td>${nf(x.n1)} / ${nf(x.n2)}</td><td>${por(x.r1)} / ${por(x.r2)}</td><td>${dec(x.rr, 2)} ${barH(x.rr, mx, k === 'itt' ? CL.azul : CL.ambar)}</td></tr>`).join('')}
      <tr><th scope="row">${esc(L(B.an.real))}</th><td></td><td></td><td>${dec(Sm.rr, 2)} ${barH(Sm.rr, mx, CL.verde)}</td></tr></tbody></table></div>
      <p class="help">${esc(Sm.grave ? t('Los que abandonan tienen peor pronóstico. Al quitarlos (por protocolo) o pasarlos al control (según tratamiento), el grupo de intervención parece mejor de lo que es.') : t('Si incumplen al azar, el análisis por protocolo se acerca al efecto real y el de intención de tratar sigue diluido.'))} ${esc(t('Riesgo de los dos grupos comparados en cada análisis.'))}</p>`;
  };
  enlaza('ensayo', box, calc); calc();
}};

/* 2 · aleatorización: mil repartos */
SIM.aleatoriza = {pinta(box) {
  const Sm = ini(lab('aleatoriza').sim, {n: 20, met: 'simple'}), B = LABS.aleatoriza;
  box.innerHTML = `<h3>${ico('layers')} ${esc(t('Mil ensayos repartidos por azar'))}</h3>${segB('met', Object.keys(B.met).map(k => [k, L(B.met[k])]), Sm.met, t('Método'))}<div class="fa-ctl">${sl('aleatoriza', 'n', Sm.n, 12, 200, 4, t('Pacientes en el ensayo'))}</div><div id="alOut"></div>
    <div class="fa-tw"><table class="fa-res"><thead><tr><th scope="col">${esc(t('Paso'))}</th><th scope="col">${esc(t('Qué evita'))}</th></tr></thead><tbody>
    <tr><th scope="row">${esc(L(B.elem.sec))}</th><td>${esc(t('Que alguien elija el grupo'))}</td></tr><tr><th scope="row">${esc(L(B.elem.ocul))}</th><td>${esc(t('Que se sepa el grupo antes de incluir al paciente'))}</td></tr><tr><th scope="row">${esc(L(B.elem.ceg))}</th><td>${esc(t('Que saber el grupo cambie el trato o la medida'))}</td></tr></tbody></table></div>`;
  const calc = () => {
    salida('aleatoriza', 'n', Sm.n); const R = desequilibrio(hashStr('al' + S.pid + Sm.n), {n: Sm.n, metodo: Sm.met});
    $('alOut').innerHTML = `<div class="fa-barras"><div><span>${esc(t('Grupos de tamaño desigual (diferencia > 10 % del total)'))}</span>${barH(R.tam, 1, CL.azul)}<b>${por(R.tam, 0)}</b></div><div><span>${esc(t('Diferencia de 10 puntos o más en el porcentaje de mujeres'))}</span>${barH(R.sexo, 1, CL.rojo)}<b>${por(R.sexo, 0)}</b></div></div>
      <p class="help">${esc(t('Con pocos pacientes, el azar desequilibra a menudo. Los bloques igualan el tamaño; estratificar iguala además el factor elegido (aquí, el sexo).'))}</p>`;
  };
  enlaza('aleatoriza', box, calc); calc();
}};

/* 3 · medidas de impacto con una cuadrícula de 100 personas */
SIM.impacto = {pinta(box) {
  const Sm = ini(lab('impacto').sim, {r0: 20, rr: 0.5});
  box.innerHTML = `<h3>${ico('users')} ${esc(t('Cien pacientes sin tratar y cien tratados'))}</h3><div class="fa-ctl">${sl('impacto', 'r0', Sm.r0, 1, 60, 1, t('Riesgo sin tratamiento'), '%')}${sl('impacto', 'rr', Sm.rr, 0.1, 1.5, 0.05, t('Riesgo relativo'))}</div><div id="imOut"></div>`;
  const calc = () => {
    salida('impacto', 'r0', Sm.r0, '%'); salida('impacto', 'rr', dec(Sm.rr, 2)); const I = impacto({r0: Sm.r0 / 100, rr: Sm.rr}), n0 = Math.round(Sm.r0), n1 = Math.round(I.r1 * 100);
    const rej = (k, c, x0) => Array.from({length: 100}, (_, i) => `<rect x="${x0 + (i % 10) * 14}" y="${24 + Math.floor(i / 10) * 14}" width="11" height="11" rx="2" fill="${i < k ? c : '#D9D2D1'}"/>`).join('');
    $('imOut').innerHTML = svgT(600, 170, t('{0} de cada 100 sin tratar y {1} de cada 100 tratados tienen el evento', n0, n1), `<text x="20" y="16" font-size="13" font-weight="700" fill="${CL.tinta}">${esc(t('Sin tratamiento'))}</text>${rej(n0, CL.rojo, 20)}<text x="320" y="16" font-size="13" font-weight="700" fill="${CL.tinta}">${esc(t('Con tratamiento'))}</text>${rej(n1, CL.azul, 320)}`)
      + lectura([[t('Reducción absoluta'), dec(I.rar * 100, 1) + ' ' + t('puntos')], [t('Reducción relativa'), por(I.rrr, 0)], [I.dana ? t('Número necesario para dañar') : t('Número necesario a tratar'), isFinite(I.nnt) ? dec(Math.ceil(I.nnt - 1e-9), 0) : '∞']])
      + `<p class="help">${esc(t('Deja el riesgo relativo quieto y baja el riesgo sin tratamiento: la reducción relativa no cambia, pero hay que tratar a muchas más personas para evitar un evento.'))}</p>`;
  };
  enlaza('impacto', box, calc); calc();
}};

/* 4 · prueba diagnóstica: dos campanas, un corte y la curva ROC */
SIM.diagnostica = {pinta(box) {
  const Sm = ini(lab('diagnostica').sim, {c: 1, d: 1.6, prev: 20});
  box.innerHTML = `<h3>${ico('target')} ${esc(t('Un marcador en sanos y enfermos'))}</h3><div class="fa-ctl">${sl('diagnostica', 'c', Sm.c, -1.5, 3.5, 0.1, t('Punto de corte'))}${sl('diagnostica', 'd', Sm.d, 0, 3, 0.1, t('Separación entre sanos y enfermos'))}${sl('diagnostica', 'prev', Sm.prev, 1, 60, 1, t('Prevalencia'), '%')}</div><div id="dgOut"></div>`;
  const calc = () => {
    salida('diagnostica', 'c', dec(Sm.c, 1)); salida('diagnostica', 'd', dec(Sm.d, 1)); salida('diagnostica', 'prev', Sm.prev, '%');
    const B = binormal({d: Sm.d, c: Sm.c}), D = diagnostico({prev: Sm.prev / 100, sens: B.sens, esp: B.esp}), X = esc1(-3, 6, 20, 380), Y = v => 140 - v * 300, dens = (m, z) => Math.exp(-((z - m) ** 2) / 2) / Math.sqrt(2 * Math.PI);
    const curva = m => Array.from({length: 91}, (_, i) => { const z = -3 + i * 0.1; return `${r1(X(z))},${r1(Y(dens(m, z)))}`; }).join(' ');
    const rx = v => 420 + v * 160, ry = v => 160 - v * 150, roc = Array.from({length: 61}, (_, i) => { const b = binormal({d: Sm.d, c: 4 - i * 0.12}); return `${r1(rx(1 - b.esp))},${r1(ry(b.sens))}`; }).join(' ');
    $('dgOut').innerHTML = svgT(600, 180, t('Sensibilidad {0}, especificidad {1}, área bajo la curva ROC {2}', por(B.sens, 0), por(B.esp, 0), dec(aucBinormal(Sm.d), 2)),
      `<polyline points="${curva(0)}" fill="none" stroke="${CL.azul}" stroke-width="2.5"/><polyline points="${curva(Sm.d)}" fill="none" stroke="${CL.rojo}" stroke-width="2.5"/><line x1="${r1(X(Sm.c))}" x2="${r1(X(Sm.c))}" y1="10" y2="145" stroke="${CL.tinta}" stroke-width="2" stroke-dasharray="5 4"/><line x1="20" x2="380" y1="141" y2="141" stroke="${CL.gris}"/>
      <text x="${r1(X(Sm.c)) + 4}" y="22" font-size="12" fill="${CL.tinta}">${esc(t('Corte'))}</text><rect x="420" y="10" width="160" height="150" fill="none" stroke="${CL.gris}"/><line x1="420" y1="160" x2="580" y2="10" stroke="${CL.claro}" stroke-dasharray="4 3"/><polyline points="${roc}" fill="none" stroke="${CL.verde}" stroke-width="2.5"/><circle cx="${r1(rx(1 - B.esp))}" cy="${r1(ry(B.sens))}" r="6" fill="${CL.tinta}"/><text x="425" y="176" font-size="11.5" fill="${CL.gris}">${esc(t('1 − especificidad'))}</text>`)
      + `<div class="fa-leyenda"><span><i style="background:${CL.azul}"></i>${esc(t('Sanos'))}</span><span><i style="background:${CL.rojo}"></i>${esc(t('Enfermos'))}</span><span><i style="background:${CL.verde}"></i>${esc(t('Curva ROC'))}</span></div>`
      + lectura([[t('Sensibilidad'), por(B.sens)], [t('Especificidad'), por(B.esp)], [t('Valor predictivo positivo'), por(D.vpp)], [t('Valor predictivo negativo'), por(D.vpn)], [t('Cociente de probabilidad +'), dec(B.cpPos, 1)], [t('Cociente de probabilidad −'), dec(B.cpNeg, 2)], [t('Área bajo la curva'), dec(aucBinormal(Sm.d), 2)]])
      + `<p class="help">${esc(t('Valores positivos a la derecha del corte. Mover el corte desplaza el punto por la curva ROC; la prevalencia solo cambia los valores predictivos.'))}</p>`;
  };
  enlaza('diagnostica', box, calc); calc();
}};

/* 5 · tamaño muestral para dos medias y curva de potencia */
SIM.tamano = {pinta(box) {
  const Sm = ini(lab('tamano').sim, {d: 1, sd: 1.5, pot: 80, alfa: 5, perd: 10});
  box.innerHTML = `<h3>${ico('chart')} ${esc(t('Comparar la hemoglobina de dos grupos'))}</h3><div class="fa-ctl">${sl('tamano', 'd', Sm.d, 0.2, 2, 0.1, t('Diferencia que quieres detectar (g/dl)'))}${sl('tamano', 'sd', Sm.sd, 0.5, 3, 0.1, t('Desviación típica (g/dl)'))}${sl('tamano', 'pot', Sm.pot, 50, 95, 5, t('Potencia'), '%')}${sl('tamano', 'perd', Sm.perd, 0, 40, 5, t('Pérdidas previstas'), '%')}</div>
    ${segB('alfa', [[5, 'α = 0,05'], [1, 'α = 0,01']], Sm.alfa, t('Nivel alfa'))}<div id="taOut"></div>`;
  const calc = () => {
    salida('tamano', 'd', dec(Sm.d, 1)); salida('tamano', 'sd', dec(Sm.sd, 1)); salida('tamano', 'pot', Sm.pot, '%'); salida('tamano', 'perd', Sm.perd, '%');
    const a = Sm.alfa / 100, n = nDosMedias({d: Sm.d, sd: Sm.sd, alfa: a, pot: Sm.pot / 100}), nP = conPerdidas(n, Sm.perd / 100), nmax = Math.max(40, Math.ceil(n * 2 / 10) * 10), X = esc1(2, nmax, 30, 580), Y = v => 150 - v * 135;
    const pts = Array.from({length: 80}, (_, i) => { const m = 2 + i * (nmax - 2) / 79; return `${r1(X(m))},${r1(Y(potenciaMedias({n: m, d: Sm.d, sd: Sm.sd, alfa: a})))}`; }).join(' ');
    $('taOut').innerHTML = lectura([[t('Pacientes por grupo'), nf(n)], [t('Incluyendo pérdidas'), nf(nP)], [t('Total a incluir'), nf(2 * nP)]])
      + svgT(600, 175, t('Curva de potencia: con {0} pacientes por grupo se alcanza el {1}', n, Sm.pot + ' %'), `<polyline points="${pts}" fill="none" stroke="${CL.morado}" stroke-width="2.5"/><line x1="${r1(X(n))}" x2="${r1(X(n))}" y1="12" y2="150" stroke="${CL.tinta}" stroke-dasharray="4 3"/><line x1="30" x2="580" y1="${r1(Y(Sm.pot / 100))}" y2="${r1(Y(Sm.pot / 100))}" stroke="${CL.claro}"/><line x1="30" x2="580" y1="150" y2="150" stroke="${CL.gris}"/><text x="30" y="168" font-size="11.5" fill="${CL.gris}">${esc(t('Pacientes por grupo'))}: 2 – ${nmax}</text><text x="34" y="${r1(Y(1)) + 10}" font-size="11.5" fill="${CL.gris}">${esc(t('Potencia'))} 100 %</text>`)
      + `<p class="help">${esc(t('Aproximación normal para dos grupos iguales y contraste bilateral. Programas como G*Power usan la t de Student y pueden dar uno o dos pacientes más.'))}</p>`;
  };
  enlaza('tamano', box, calc); calc();
}};

/* 6 · cuestionarios: alfa de Cronbach y kappa */
SIM.cuestionario = {pinta(box) {
  const Sm = ini(lab('cuestionario').sim, {k: 6, r: 35, malo: 0, ac: 85, pos: 20});
  box.innerHTML = `<h3>${ico('form')} ${esc(t('Un cuestionario de 200 pacientes'))}</h3><div class="fa-ctl">${sl('cuestionario', 'k', Sm.k, 2, 20, 1, t('Número de ítems'))}${sl('cuestionario', 'r', Sm.r, 5, 80, 5, t('Parecido entre ítems (correlación)'), '%')}</div>
    ${segB('malo', [[0, t('Todos los ítems miden lo mismo')], [1, t('El último ítem mide otra cosa')]], Sm.malo, t('Último ítem'))}<div id="cuOut"></div>
    <h3>${ico('users')} ${esc(t('Dos observadores, 100 pacientes'))}</h3><div class="fa-ctl">${sl('cuestionario', 'ac', Sm.ac, 50, 100, 1, t('Acuerdo observado'), '%')}${sl('cuestionario', 'pos', Sm.pos, 5, 50, 5, t('Pacientes con el diagnóstico'), '%')}</div><div id="kaOut"></div>`;
  const calc = () => {
    ['k', 'r', 'ac', 'pos'].forEach(k => salida('cuestionario', k, Sm[k], k === 'k' ? '' : '%'));
    const M = itemsSim(hashStr('cu' + S.pid), {k: Sm.k, r: Sm.r / 100, malo: !!Sm.malo}), a = alfaCronbach(M), sin = Sm.k > 2 ? alfaSinItem(M, Sm.k - 1) : null;
    $('cuOut').innerHTML = lectura([[t('Alfa de Cronbach'), dec(a, 2)], [t('Alfa estandarizado esperado'), dec(alfaEst(Sm.k, Sm.r / 100), 2)], ...(sin !== null ? [[t('Alfa sin el último ítem'), dec(sin, 2)]] : [])])
      + `<p class="help">${esc(t('Más ítems o ítems más parecidos suben el alfa. Si quitar un ítem sube el alfa, ese ítem probablemente mide otra cosa. Un alfa alto no prueba que el cuestionario mida lo que quieres.'))}</p>`;
    /* tabla con el acuerdo y la frecuencia pedidos: los desacuerdos se reparten a partes iguales */
    const pos = Sm.pos, desac = 100 - Sm.ac, b = desac / 2, c = desac / 2, A = Math.max(0, pos - b), D = Math.max(0, 100 - A - b - c), K = kappa({a: A, b, c, d: D});
    $('kaOut').innerHTML = lectura([[t('Acuerdo observado'), por(K.po, 0)], [t('Acuerdo esperado por azar'), por(K.pe, 0)], ['Kappa', dec(K.k, 2)]])
      + `<p class="help">${esc(t('Con el mismo acuerdo observado, baja el porcentaje de pacientes con el diagnóstico: el acuerdo por azar sube y el kappa baja.'))}</p>`;
  };
  enlaza('cuestionario', box, calc); calc();
}};

/* 7 · validez: error de clasificación y selección en un estudio de casos y controles */
const TREAL = {a: 120, b: 80, c: 180, d: 320};
SIM.sesgos = {pinta(box) {
  const Sm = ini(lab('sesgos').sim, {seCa: 100, esCa: 100, seCo: 100, esCo: 100, igual: 1, part: 100});
  const ctl = Sm.igual ? sl('sesgos', 'seCa', Sm.seCa, 50, 100, 5, t('Sensibilidad de la clasificación'), '%') + sl('sesgos', 'esCa', Sm.esCa, 50, 100, 5, t('Especificidad de la clasificación'), '%')
    : sl('sesgos', 'seCa', Sm.seCa, 50, 100, 5, t('Sensibilidad en los casos'), '%') + sl('sesgos', 'esCa', Sm.esCa, 50, 100, 5, t('Especificidad en los casos'), '%') + sl('sesgos', 'seCo', Sm.seCo, 50, 100, 5, t('Sensibilidad en los controles'), '%') + sl('sesgos', 'esCo', Sm.esCo, 50, 100, 5, t('Especificidad en los controles'), '%');
  box.innerHTML = `<h3>${ico('scale')} ${esc(t('Un estudio de casos y controles'))}</h3>${segB('igual', [[1, t('Mismo error en casos y controles')], [0, t('Error distinto (diferencial)')]], Sm.igual, t('Tipo de error'))}<div class="fa-ctl">${ctl}${sl('sesgos', 'part', Sm.part, 20, 100, 5, t('Participan los controles no expuestos'), '%')}</div><div id="sgOut"></div>`;
  const calc = () => {
    ['seCa', 'esCa', 'seCo', 'esCo', 'part'].forEach(k => salida('sesgos', k, Sm[k], '%'));
    const s = Sm.igual ? {seCa: Sm.seCa / 100, esCa: Sm.esCa / 100, seCo: Sm.seCa / 100, esCo: Sm.esCa / 100} : {seCa: Sm.seCa / 100, esCa: Sm.esCa / 100, seCo: Sm.seCo / 100, esCo: Sm.esCo / 100};
    const real = TREAL.a * TREAL.d / (TREAL.b * TREAL.c), M = malClasificado(TREAL, s), F = seleccionado(M, {pa: 1, pb: 1, pc: 1, pd: Sm.part / 100}), X = esc1(0, 4, 20, 580);
    const tab = T => `<div class="fa-tw"><table class="fa-2x2"><thead><tr><th scope="col"></th><th scope="col">${esc(t('Casos'))}</th><th scope="col">${esc(t('Controles'))}</th></tr></thead><tbody><tr><th scope="row">${esc(t('Expuestos'))}</th><td>${nf(Math.round(T.a))}</td><td>${nf(Math.round(T.b))}</td></tr><tr><th scope="row">${esc(t('No expuestos'))}</th><td>${nf(Math.round(T.c))}</td><td>${nf(Math.round(T.d))}</td></tr></tbody></table></div>`;
    $('sgOut').innerHTML = `<div class="grid2"><div><p class="fa-sub">${esc(t('Lo que pasa en realidad'))}</p>${tab(TREAL)}</div><div><p class="fa-sub">${esc(t('Lo que observa el estudio'))}</p>${tab(F)}</div></div>`
      + svgT(600, 60, t('Odds ratio real {0} y observada {1}', dec(real, 2), dec(F.or, 2)), `<line x1="20" x2="580" y1="30" y2="30" stroke="${CL.gris}"/><line x1="${r1(X(1))}" x2="${r1(X(1))}" y1="18" y2="42" stroke="${CL.tinta}"/><text x="${r1(X(1)) - 4}" y="56" font-size="11.5" fill="${CL.gris}">1</text><circle cx="${r1(X(Math.min(4, real)))}" cy="30" r="8" fill="${CL.verde}"/><circle cx="${r1(X(Math.min(4, F.or)))}" cy="30" r="8" fill="${CL.rojo}" opacity=".85"/>`)
      + `<div class="fa-leyenda"><span><i style="background:${CL.verde}"></i>${esc(t('Odds ratio real'))} ${dec(real, 2)}</span><span><i style="background:${CL.rojo}"></i>${esc(t('Odds ratio observada'))} ${dec(F.or, 2)}</span></div>`
      + `<p class="help">${esc(t('Si el error es igual en casos y controles, la odds ratio se acerca a 1. Si es diferencial o si participan menos controles no expuestos, puede moverse en cualquier sentido.'))}</p>`;
  };
  enlaza('sesgos', box, calc); calc();
}};
