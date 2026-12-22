"""Contrasta el motor de tablas de la app (src/nucleo.js) con SciPy, statsmodels y, si está instalado, PSPP.
Uso: python3 tests/contraste.py   (necesita node, numpy, pandas, scipy y statsmodels)"""
import json, pathlib, shutil, subprocess, sys, tempfile
import numpy as np, pandas as pd
from scipy import stats
from statsmodels.stats.contingency_tables import StratifiedTable, Table2x2
R = pathlib.Path(__file__).resolve().parent.parent; ok = n = 0
JS = r'''const N=require(process.argv[1]);const out=[];for(const s of [11,222,3333,44444,555555]){const F=N.ensayoBase(s),T=N.estratos(F,'grupo','transf','asa34');
out.push({F,C:N.cruzada(F,'grupo','transf'),C2:N.cruzada(F,'sexo','ish'),E:N.explorar(F.map(f=>f.estancia)),E2:N.explorar(F.filter(f=>f.transf===1).map(f=>f.hb1)),MH:N.mhOR(T),RR:N.mhRR(T),BD:N.homogeneidad(T),IC:N.indCondicional(T),TT:N.tStudent(F,'hb1','grupo'),TT2:N.tStudent(F,'estancia','grupo')})}
const extra={n:[[0.5,1,0.05,0.8],[1,1.5,0.05,0.9],[0.8,2,0.01,0.8]].map(([d,sd,a,p])=>({d,sd,a,p,n:N.nDosMedias({d,sd,alfa:a,pot:p}),pot:N.potenciaMedias({n:50,d,sd,alfa:a})})),
 bn:[[1.5,0.8],[0.5,-0.3],[2.5,1.7]].map(([d,c])=>({d,c,...N.binormal({d,c}),auc:N.aucBinormal(d)})),k:[{a:40,b:10,c:5,d:45},{a:8,b:3,c:4,d:85}].map(x=>({...x,...N.kappa(x)})),
 al:(()=>{const M=N.itemsSim(5,{k:7,r:0.4});return {M,a:N.alfaCronbach(M)}})()};
console.log(JSON.stringify({out,extra}))'''
J = json.loads(subprocess.run(['node', '-e', JS, str(R/'src/nucleo.js')], capture_output=True, text=True, check=True).stdout); D = J['out']
def eq(nombre, a, b, tol=1e-6):
    global ok, n; n += 1
    if abs(a-b) <= tol*max(1, abs(b)): ok += 1
    else: print('✕', nombre, a, b)
for d in D:
    F = pd.DataFrame(d['F']); t = pd.crosstab(F.grupo, F.transf).to_numpy(); C = d['C']
    x = stats.chi2_contingency(t, correction=False); y = stats.chi2_contingency(t); g = stats.chi2_contingency(t, correction=False, lambda_='log-likelihood')
    eq('chi2', C['chi'], x[0]); eq('p', C['p'], x[1]); eq('yates', C['cc'], y[0]); eq('pY', C['pCC'], y[1]); eq('LR', C['lr'], g[0]); eq('pLR', C['pLR'], g[1]); eq('Fisher', C['fisher'], stats.fisher_exact(t)[1])
    T = Table2x2(t); m = C['m']; eq('OR', m['or'], T.oddsratio); eq('RR', m['rr'], T.riskratio)
    for a, b in zip(m['orIC'], T.oddsratio_confint()): eq('IC OR', a, b)
    for a, b in zip(m['rrIC'], T.riskratio_confint()): eq('IC RR', a, b)
    x = stats.chi2_contingency(pd.crosstab(F.sexo, F.ish).to_numpy(), correction=False); eq('chi2 sexo', d['C2']['chi'], x[0]); eq('p sexo', d['C2']['p'], x[1])
    for E, v in ((d['E'], F.estancia), (d['E2'], F.hb1[F.transf == 1])):
        eq('media', E['media'], v.mean()); eq('dt', E['dt'], v.std()); eq('asim', E['asim'], v.skew()); eq('curt', E['curt'], v.kurt()); lo, hi = stats.t.interval(.95, len(v)-1, v.mean(), v.sem()); eq('lo', E['lo'], lo); eq('hi', E['hi'], hi)
        for k, q in (('q1', 25), ('mediana', 50), ('q3', 75)): eq(k, E[k], np.percentile(v, q, method='weibull'))
    S = StratifiedTable([pd.crosstab(G.grupo, G.transf).to_numpy() for _, G in F.groupby('asa34')])
    eq('MH OR', d['MH']['or'], S.oddsratio_pooled); lo, hi = S.oddsratio_pooled_confint(); eq('MH lo', d['MH']['lo'], lo); eq('MH hi', d['MH']['hi'], hi); eq('MH RR', d['RR'], S.riskratio_pooled)
    b = S.test_equal_odds(); eq('BD', d['BD']['x'], b.statistic); eq('pBD', d['BD']['p'], b.pvalue); b = S.test_equal_odds(adjust=True); eq('Tarone', d['BD']['tarone'], b.statistic)
    b = S.test_null_odds(correction=True); eq('MH χ²', d['IC']['mh'], b.statistic); eq('pMH', d['IC']['pMH'], b.pvalue)
    for k, v in (('TT', 'hb1'), ('TT2', 'estancia')):
        g1, g2 = F[v][F.grupo == 1], F[v][F.grupo == 2]; T = d[k]; lv = stats.levene(g1, g2, center='mean'); eq('Levene', T['levF'], lv.statistic); eq('p Levene', T['levP'], lv.pvalue)
        for iguales, tt, gl, pp, ic in ((True, 'tI', 'gl', 'pIgual', 'icI'), (False, 'tW', 'glW', 'pW', 'icW')):
            r = stats.ttest_ind(g1, g2, equal_var=iguales); c = r.confidence_interval(0.95); eq('t', T[tt], r.statistic); eq('gl t', T[gl], r.df); eq('p t', T[pp], r.pvalue, 1e-5); eq('IC t lo', T[ic][0], c.low); eq('IC t hi', T[ic][1], c.high)
from statsmodels.stats.power import NormalIndPower
X = J['extra']
for e in X['n']:
    m = NormalIndPower().solve_power(effect_size=e['d'] / e['sd'], alpha=e['a'], power=e['p'], ratio=1); eq('n medias', e['n'], np.ceil(m - 1e-9)); eq('potencia', e['pot'], NormalIndPower().power(effect_size=e['d'] / e['sd'], nobs1=50, alpha=e['a']), 1e-3)
for e in X['bn']: eq('sens', e['sens'], stats.norm.sf(e['c'] - e['d'])); eq('esp', e['esp'], stats.norm.cdf(e['c'])); eq('AUC', e['auc'], stats.norm.cdf(e['d'] / np.sqrt(2)))
for e in X['k']:
    y1 = [1] * (e['a'] + e['b']) + [0] * (e['c'] + e['d']); y2 = [1] * e['a'] + [0] * e['b'] + [1] * e['c'] + [0] * e['d']
    from sklearn.metrics import cohen_kappa_score; eq('kappa', e['k'], cohen_kappa_score(y1, y2))
M = np.array(X['al']['M'], float); k = M.shape[1]; eq('alfa', X['al']['a'], k / (k - 1) * (1 - M.var(axis=0, ddof=1).sum() / M.sum(axis=1).var(ddof=1)))
print(f'{ok}/{n} comprobaciones coinciden con SciPy y statsmodels'); sys.exit(ok != n)
