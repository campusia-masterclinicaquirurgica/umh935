"""Prueba de la interfaz de umh935 con Chromium, IA simulada y Pyodide local:
AXE=/ruta/axe.min.js PYODIDE=/ruta/node_modules/pyodide python3 tests/smoke_test.py [carpeta_capturas]"""
import asyncio, json, os, pathlib, sys, zipfile
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from forja_test import Harness
ROOT = pathlib.Path(__file__).resolve().parent.parent; CAP = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
AXE = pathlib.Path(os.environ.get('AXE', '/tmp/ax/node_modules/axe-core/axe.min.js')); PYO = pathlib.Path(os.environ.get('PYODIDE', '/tmp/py/node_modules/pyodide')); LABS = ['ensayo', 'aleatoriza', 'impacto', 'diagnostica', 'tamano', 'cuestionario', 'sesgos']; ok = True
def check(n, c, x=''):
    global ok; ok &= bool(c); print('✓' if c else '✕', n, x if not c else '')
FUGA = ''
EXPL = {'ensayo': 'Cada paciente se analiza en el grupo asignado, así se conserva la comparabilidad que da la aleatorización; es conservador, hacia 1. Por protocolo se excluye a los graves que incumplen y aparece un sesgo.',
  'aleatoriza': 'Los bloques igualan el tamaño de los grupos; estratificar por sexo equilibra ese factor pronóstico. La ocultación de la secuencia impide prever el grupo; el enmascaramiento con placebo llega después.',
  'impacto': 'Depende del riesgo basal: la diferencia absoluta (RAR) cambia aunque el riesgo relativo sea igual, y el NNT es su inverso. El porcentaje relativo da una impresión exagerada.',
  'diagnostica': 'Al bajar el corte sube la sensibilidad y baja la especificidad. Los valores predictivos (VPP, VPN) dependen de la prevalencia; los cocientes de probabilidad no. La curva ROC y su área resumen la discriminación.',
  'tamano': 'Hacen falta la diferencia relevante, la desviación típica, el alfa y la potencia. Si la diferencia es la mitad, el tamaño se multiplica por cuatro porque depende del cuadrado.',
  'cuestionario': 'El alfa mide la consistencia interna; sube con el número de items aunque sean redundantes. Fiable no es lo mismo que válido. El kappa corrige el acuerdo esperado por azar.',
  'sesgos': 'La validez interna es que el resultado sea verdad en el estudio; la externa, que se generalice a otros pacientes. Un error no diferencial lleva la OR hacia 1; uno diferencial, en cualquier sentido.'}
async def reply(prov, system, user, info): return ('t', 'Piensa en el desenlace. ' + FUGA + ' ¿De dónde partirías?')
async def axe(p, donde):
    await p.wait_for_timeout(500)
    if not AXE.exists(): return print('  (sin axe-core: accesibilidad no comprobada)')
    if not await p.evaluate("typeof axe!=='undefined'"): await p.evaluate(AXE.read_text())
    v = await p.evaluate("axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}).then(r=>r.violations.map(v=>v.id+': '+v.nodes.slice(0,3).map(n=>n.target.join(' ')+' '+(n.any[0]?.message||'')).join(' | ')))")
    check('accesibilidad AA: ' + donde, not v, '\n     ' + '\n     '.join(v))
async def rango(p, sel, v): await p.evaluate("([s,v])=>{const i=document.querySelector(s);i.value=v;i.dispatchEvent(new Event('input'))}", [sel, v])
async def main():
    global FUGA
    async with Harness(ROOT/'index.html', reply) as h:
        p = h.page; cap = lambda n: h.shot(str(CAP/(n + '.png'))) if CAP else asyncio.sleep(0)
        if CAP: CAP.mkdir(parents=True, exist_ok=True)
        async def pyo(r):
            f = PYO/r.request.url.split('?')[0].rsplit('/', 1)[1]; h.pyodide = True
            await (r.fulfill(path=str(f), headers={'access-control-allow-origin': '*', 'content-type': {'.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json'}.get(f.suffix, 'application/octet-stream')}) if f.exists() else r.fulfill(status=404, body=''))
        h.pyodide = False; await h.ctx.route('https://cdn.jsdelivr.net/pyodide/**', pyo)
        check('CSP bloquea otros orígenes', await h.csp_bloquea()); check('español por defecto', await p.evaluate('LANG') == 'es'); f = await h.faltan_traducciones(); check('no faltan traducciones', f == [], str(f))
        check('figuran los seis autores con ORCID', await p.locator('.fa-autor .fa-orcid').count() == 6); await cap('inicio'); await axe(p, 'inicio')
        await h.ctx.set_offline(True)                                   # todo lo que sigue, sin red
        for i, l in enumerate(LABS):
            await p.evaluate(f"go(hubDe('{l}'))"); check(f'{l}: simulador bloqueado hasta predecir', await p.locator(f'#sim-{l} .fa-velo').count() == 1)
            await p.locator(f'#reto-{l} [data-r]').first.click(); await p.click(f'#reto-{l} [data-conf="2"]'); await p.click(f'#reto-{l} [data-act=predice]')
            S = f'#sim-{l} '; tx = lambda: p.inner_text(S)
            if l == 'ensayo':
                r0 = await p.evaluate("ensayoSim(hashStr('en'+S.pid),{inc:0.2,rr:0.6,grave:true})"); check('ensayo: protocolo más lejos de 1 que intención de tratar', r0['pp']['rr'] < r0['itt']['rr'] and 'Intención de tratar' in await tx())
                await rango(p, S + '[data-k=inc]', 0); r1 = await p.evaluate("ensayoSim(hashStr('en'+S.pid),{inc:0,rr:0.6,grave:true})"); check('ensayo: sin incumplimiento, los tres análisis coinciden', abs(r1['itt']['rr'] - r1['pp']['rr']) < 1e-9 and abs(r1['pp']['rr'] - r1['at']['rr']) < 1e-9)
            elif l == 'aleatoriza':
                a0 = await p.inner_text('#alOut'); await p.click(S + '[data-v=bloques]'); check('aleatorizar: con bloques no hay grupos desiguales', '0 %' in (await p.inner_text('#alOut')).split('\n')[1] or (await p.inner_text('#alOut')).count('0 %') >= 1, await p.inner_text('#alOut'))
            elif l == 'impacto':
                await rango(p, S + '[data-k=r0]', 20); await rango(p, S + '[data-k=rr]', 0.5); check('impacto: NNT 10 con 20 % y RR 0,5', '\n10' in await p.inner_text('#imOut'))
                await rango(p, S + '[data-k=r0]', 2); check('impacto: NNT 100 con 2 %', '\n100' in await p.inner_text('#imOut'))
            elif l == 'diagnostica':
                s1 = await p.evaluate("binormal({d:lab('diagnostica').sim.d,c:lab('diagnostica').sim.c}).sens"); await rango(p, S + '[data-k=c]', 0); s2 = await p.evaluate("binormal({d:lab('diagnostica').sim.d,c:0}).sens"); check('diagnóstica: bajar el corte sube la sensibilidad', s2 > s1 and 'ÁREA BAJO LA CURVA' in (await tx()).upper())
            elif l == 'tamano':
                await rango(p, S + '[data-k=d]', 1); await rango(p, S + '[data-k=sd]', 1.5); n1 = await p.evaluate("nDosMedias({d:1,sd:1.5,alfa:0.05,pot:0.8})"); await rango(p, S + '[data-k=d]', 0.5); n2 = await p.evaluate("nDosMedias({d:0.5,sd:1.5,alfa:0.05,pot:0.8})"); check('tamaño: la mitad de diferencia, unas cuatro veces más pacientes', 3.8 < n2 / n1 < 4.2 and str(n2) in await p.inner_text('#taOut'))
            elif l == 'cuestionario':
                a1 = await p.evaluate("alfaCronbach(itemsSim(hashStr('cu'+S.pid),{k:6,r:0.35}))"); await rango(p, S + '[data-k=k]', 12); a2 = await p.evaluate("alfaCronbach(itemsSim(hashStr('cu'+S.pid),{k:12,r:0.35}))"); check('cuestionario: más ítems, más alfa', a2 > a1 and 'KAPPA' in (await tx()).upper())
            elif l == 'sesgos':
                await rango(p, S + '[data-k=seCa]', 70); o = await p.evaluate("malClasificado(TREAL,{seCa:.7,esCa:1,seCo:.7,esCo:1}).or"); check('sesgos: error no diferencial acerca la OR a 1', 1 < o < 120 * 320 / (80 * 180))
            await cap(f'lab{i+1}_{l}'); await axe(p, l + ' (simulador)')
            await p.click(f'#reto-{l} [data-act=comprobado]'); await p.fill(f'#expl-{l}', EXPL[l]); await p.click(f'#reto-{l} [data-act=guardaExpl]')
            n = await p.locator(f'#exc-{l} .fa-chip.ok').count(); check(f'{l}: detecta los conceptos de una buena explicación', n >= 3, str(n)); await p.click(f'#reto-{l} [data-act=aPractica]')
            for k in range(6):
                tipo, sol = await p.evaluate(f"[lab('{l}').cur.reto.tipo, lab('{l}').cur.reto.ok]")
                if tipo == 'num': await p.fill(f'#num-{l}', str(sol).replace('.', ','))
                else: await p.click(f'#reto-{l} [data-r="{str(sol).lower()}"]')
                await p.click(f'#reto-{l} [data-act=responde]')
                if not await p.locator(f'#reto-{l} .fa-fb.ok').count(): check(f'{l}: reto {k} aceptado', False)
                if k < 5: await p.click(f'#reto-{l} [data-act=siguiente]')
            await axe(p, l + ' (práctica)')
        check('42 retos acertados y laboratorios completados', await p.evaluate('hechas().length') == 7)
        # práctica de datos, sin red
        await p.evaluate('go(HDAT)'); await cap('datos_frec'); await axe(p, 'práctica: frecuencias'); await p.select_option('#pdProc', 'expl'); await axe(p, 'práctica: explorar'); await cap('datos_expl')
        await p.select_option('#pdProc', 'cruz'); await p.select_option('#pdX', 'grupo'); await p.select_option('#pdY', 'transf'); o = await p.inner_text('#pdOut'); rr = await p.evaluate("dec(medidas(tabla22(base(),'grupo','transf')).rr,3)"); check('tablas cruzadas: el RR está en la tabla de riesgo', rr in o and 'Pearson' in o); await axe(p, 'práctica: tablas cruzadas'); await cap('datos_cruz')
        await p.select_option('#pdProc', 'ttest'); await p.select_option('#pdY', 'grupo'); o = await p.inner_text('#pdOut'); d = await p.evaluate("dec(tStudent(base(),'hb1','grupo').dif,3)"); check('prueba T con Levene y las dos filas', d in o and 'LEVENE' in o.upper() and 'T-TEST GROUPS=grupo(1 2)' in await p.inner_text('#pdCode')); await axe(p, 'práctica: prueba T'); await cap('datos_ttest')
        await p.select_option('#pdProc', 'cruz'); await p.click('#pdPrep summary'); await p.select_option('#pdRv', 'hb1'); await p.select_option('#pdX', 'corte'); check('recodificar crea la variable nueva', 'RECODE hb1 (11 THRU HIGHEST=1)' in await p.inner_text('#pdCode')); await p.select_option('#pdFv', 'cumple'); await p.select_option('#pdRv', ''); check('el filtro sale en la sintaxis y en el aviso', 'FILTER BY filtro' in await p.inner_text('#pdCode') and 'Filtro activo' in await p.inner_text('#pdBox'))
        await p.select_option('#pdFv', ''); await p.select_option('#pdProc', 'estr'); await p.select_option('#pdX', 'grupo'); await p.select_option('#pdZ', 'asa34'); await p.click('[data-ver=py]'); check('estratificado con su Python', 'RR ajustado' in await p.inner_text('#pdCode') and 'Breslow-Day' in await p.inner_text('#pdOut'))
        for proc in ('frec', 'desc', 'expl', 'ttest', 'cruz', 'estr'):             # ninguna combinación rompe la pantalla
            await p.select_option('#pdProc', proc); mal = await p.evaluate("""(()=>{const P0=JSON.stringify(PR()),m=[],P=PR(),V=vars(P),D=PROC[P.proc];for(const x of opciones(D.x,V))for(const y of D.y?opciones(D.y,V):[''])for(const z of D.z?opciones(D.z,V):[''])for(const sp of P.proc==='estr'?['']:['','sexo'])for(const fv of ['','asa']){Object.assign(P,{x,y,z,sp,fv,fc:4});ajustaP(P);const h=salidaP(P)+sintaxis(P)+python(P);if(/undefined|NaN|\\[object/.test(h.replace(/NaN de/g,'')))m.push([x,y,z,sp,fv].join())}S.datos=JSON.parse(P0);return m})()"""); check(f'práctica: {proc}, todas las combinaciones de variables', not mal, str(mal[:5]))
        await p.evaluate("ajustaP(PR());pintaPractica()"); await p.click('[data-tar=frec]'); await p.fill('#ta-frec', '1'); await p.click('[data-tar=frec]'); check('tarea: un error se señala', 'Todavía no' in await p.inner_text('#pdTareas'))
        for k in ('frec', 'media', 'dif', 'rr', 'nnt', 'pp', 'p'): await p.fill('#ta-' + k, await p.evaluate(f"solT(TAREAS['{k}'],base()).split(' ')[0]")); await p.click(f'[data-tar={k}]')
        await p.select_option('#ta-lee', '0'); await p.click('[data-tar=lee]'); check('ocho tareas correctas con el valor que enseña la pantalla', '8 de 8' in await p.inner_text('#pdTareas h3'), await p.inner_text('#pdTareas')); await cap('datos_tareas')
        await p.click('[data-vista=datos]'); await cap('datos_datos'); await axe(p, 'práctica: datos'); await h.descarga('#pdSps', '/tmp/umh935_datos.sps'); s = pathlib.Path('/tmp/umh935_datos.sps').read_text('utf-8-sig'); check('el .sps lleva 300 filas y etiquetas', s.count('\n') > 310 and 'VALUE LABELS' in s)
        # Python: sin red avisa; con red ejecuta en el propio navegador
        check('«Detener» solo se ve mientras se ejecuta', not await p.evaluate("pintaPractica()||[...document.querySelectorAll('#pyStop')].some(b=>b.offsetParent)"))
        check('Pyodide no se descarga hasta que se pide', not h.pyodide); await h.ctx.set_offline(False)
        await p.click('[data-vista=python]'); await axe(p, 'práctica: Python')
        await p.fill('#pyCode', 'import csv\nF = list(csv.DictReader(open("datos.csv")))\nprint(len(F), "pacientes;", sum(f["transf"] == "1" for f in F), "transfundidos")'); await p.click('#pyRun')
        if PYO.exists():
            await h.esp('!pyRun', 240); o = await p.inner_text('#pyOut'); an = await p.evaluate('base().filter(f=>f.transf===1).length'); check('Python corre dentro de la app con la CSP puesta', f'300 pacientes; {an} transfundidos' in o, o); await cap('datos_python')
            await p.fill('#pyCode', 'x = 1 / 0'); await p.click('#pyRun'); await h.esp('!pyRun'); check('un error de Python se muestra', 'ZeroDivisionError' in await p.inner_text('#pyOut'))
            await p.fill('#pyCode', 'while True: pass'); await p.click('#pyRun'); await p.wait_for_timeout(600); await p.click('#pyStop'); check('un bucle infinito se puede detener', 'detenida' in await p.inner_text('#pyOut') and not await p.evaluate('pyRun'))
        await p.click('#pyReset'); check('se recupera el código del análisis', 'pandas' in await p.input_value('#pyCode'))
        # mis resultados: el código comprueba las cifras
        await h.ctx.set_offline(True); await p.evaluate('go(HRES)'); await axe(p, 'resultados'); check('tabla 1 por grupo', 'Tabla 1' in await p.inner_text('#reBox') and '(n = 150)' in await p.inner_text('#reBox'))
        txt = await p.evaluate("(()=>{const F=base(),I=ITT(F),T=tStudent(F,'hb1','grupo');return `Se asignaron 150 pacientes al hierro intravenoso y 150 al oral. En el análisis por intención de tratar, la transfusión fue menos frecuente con hierro intravenoso (RR ${I.rr.toFixed(2).replace('.',',')}; IC 95 %: ${I.rrIC[0].toFixed(2).replace('.',',')} a ${I.rrIC[1].toFixed(2).replace('.',',')}). La hemoglobina preoperatoria fue ${T.dif.toFixed(2).replace('.',',')} g/dl mayor (p < 0,001).`})()")
        await p.fill('#re-txt', txt); ch = await p.inner_text('#reChk'); check('resultados: seis comprobaciones superadas con cifras correctas', ch.count('✓') == 6, ch)
        await p.fill('#re-txt', txt.replace('p < 0,001', 'p = 0,000').replace('RR 0', 'RR 9')); ch = await p.inner_text('#reChk'); check('resultados: detecta un RR erróneo y «p = 0,000»', ch.count('✓') == 4, ch); await p.fill('#re-txt', txt); await cap('resultados')
        await h.descarga('#reWord', '/tmp/umh935_resultados.docx'); x = zipfile.ZipFile('/tmp/umh935_resultados.docx').read('word/document.xml').decode(); check('resultados en Word con el texto y la tabla 1', 'intención de tratar' in x and 'Hemoglobina basal' in x and '<w:tbl>' in x)
        # examen
        await p.evaluate('go(HEX)'); await p.click('#exIni'); await cap('examen'); await axe(p, 'examen')
        for i in range(25):
            okk = await p.evaluate("preguntaEx(S.examen.qs[S.examen.i]).ok")
            if i < 21: await p.click(f'[data-ex="{okk if i < 15 else (okk+1)%4}"]')
            if i < 24: await p.click('#exSig')
            if i == 10: await p.evaluate('guardaYa()'); await p.reload(); await p.wait_for_timeout(500); await p.evaluate('go(HEX)'); check('el examen continúa tras recargar', await p.evaluate('S.examen.i') == 11)
        await p.click('#exAnt'); check('se puede volver atrás', 'PREGUNTA 24' in (await p.inner_text('#exBox')).upper()); await p.click('#exFin'); check('avisa de las que faltan', not await p.evaluate('!!S.examen.fin')); await p.click('#exFin')
        check('nota: 15 bien, 6 mal, 4 en blanco con −0,33 = 5,208', abs(await p.evaluate('S.examen.nota') - 5.208) < 1e-9, await p.inner_text('#exNota')); await cap('nota'); await axe(p, 'nota')
        await p.click('#exNuevo'); await p.click('#exIni'); await p.evaluate('S.examen.t0-=CURSO.examen.min*60e3-1e3'); await p.wait_for_timeout(2600); check('al acabar el tiempo se entrega solo', await p.evaluate('S.examen.tiempo===true') and 'Se acabó' in await p.inner_text('#exBox'))
        for n, i in (('ruta', 1), ('progreso', 2), ('profesorado', 'HPROF')): await p.evaluate(f'go({i})'); await cap(n); await axe(p, n)
        await h.ctx.set_offline(False)
        # tutor: la IA intenta revelar la respuesta
        await p.evaluate("localStorage.setItem('ia_openai_key','sk-test');localStorage.setItem(APP+'_prov','openai');const L0=lab('aleatoriza');L0.cur={reto:nuevoReto('aleatoriza','elemento',77),motivo:'nueva',shown:Date.now(),pistas:0,resp:null,res:null};go(hubDe('aleatoriza'))")
        FUGA = 'La respuesta es ' + await p.evaluate("okTxt(lab('aleatoriza').cur.reto)") + '.'
        await p.fill('#tin-aleatoriza', 'No sé, mi correo es ana@umh.es'); await p.click('#tutor-aleatoriza [data-tut=envia]'); await p.wait_for_selector('#mEnvio.on'); await p.check('#envioOk'); await p.click('#envioSi'); await h.esp("S.tutor.aleatoriza&&S.tutor.aleatoriza.msgs.length===2")
        tx = await p.inner_text('#tmsgs-aleatoriza'); check('el código quita la frase que revela la respuesta', 'La respuesta es' not in tx and 'desenlace' in tx, tx); check('el correo sale enmascarado', 'ana@umh.es' not in h.seen[-1]['user']); check('el tutor no hace la tarea evaluable', 'no permite usar IA generativa' in h.seen[-1]['system'])
        # idiomas: todas las pantallas y vistas
        for l in ('en', 'pt', 'es'):
            await h.idioma(l); mal = []
            for i in range(await p.evaluate('HPROF') + 1):
                await p.evaluate(f'go({i})')
                for v in (('datos', 'analizar', 'python') if i == 10 else ('',)):
                    if v: await p.click(f'[data-vista={v}]')
                    tx = await p.evaluate("document.querySelector('.screen.on').innerText")
                    if 'undefined' in tx or '[object' in tx or 'NaN' in tx: mal.append((i, v))
                    malas = {'en': (' paciente', 'Laboratorio', 'Siguiente', ' los ', ' una ', 'Infección'), 'pt': (' los ', ' una ', 'Siguiente', 'Infección', 'ción ')}.get(l, ())
                    w = [x for x in malas if x in tx]
                    if w and i != 2 and not (i in (0,) and l == 'pt'): mal.append((i, v, w))
            check(f'todas las pantallas en {l}', not mal, str(mal)); f = await h.faltan_traducciones(); check(f'sin huecos de traducción ({l})', f == [], str(f))
        await h.idioma('en'); await p.evaluate("go(HDAT)"); await p.click('[data-vista=analizar]'); await cap('en_datos'); await h.idioma('es')
        await p.set_viewport_size({'width': 375, 'height': 800}); mal = []
        for i in range(await p.evaluate('HPROF') + 1):
            await p.evaluate(f'go({i})'); await p.wait_for_timeout(80); w = await p.evaluate('document.documentElement.scrollWidth')
            if w > 376: mal.append((i, w))
            await cap(f'movil_{i}')
        check('sin desborde en móvil (375 px)', not mal, str(mal))
        await p.evaluate("S.labs={};guarda();go(0)"); await p.click('#btnEjemplo'); await p.wait_for_timeout(500); check('ejemplo de demostración', await p.evaluate('MODO_DEMO')); await cap('movil_demo')
        check('sin errores de página', not h.errors, str(h.errors[:5]))
        cdp = await h.ctx.new_cdp_session(p); await cdp.send('Emulation.setCPUThrottlingRate', {'rate': 4}); await p.reload(); t = await p.evaluate("performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd"); check(f'gama baja (CPU ×4): lista en {t/1000:.1f} s', t < 3000)
    print('TODO CORRECTO' if ok else 'HAY FALLOS'); sys.exit(0 if ok else 1)
asyncio.run(main())
