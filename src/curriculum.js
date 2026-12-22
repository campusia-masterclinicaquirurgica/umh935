/* ══ Currículo como datos (modo asignatura de Forja). Otra universidad adapta la app cambiando ESTE fichero y labs.js, no el código.
   Fuente: ficha UMH 935, curso 2026-27 (get_dataJson.py, ES/EN). Los objetivos con literal:true se copian de la guía sin cambios en español e inglés
   (el portugués es traducción propia). Temas, medibles, textos y retos son PROPUESTAS pendientes de revisión por el profesorado. ══ */
const CURSO = {codigo: '935', ects: 7.5, horas: 187.5, sede: 'UMH · Facultad de Medicina', semestre: 1, anio: 1,
  titulo: {es: 'Metodología de la investigación II', en: 'Research methodology II', pt: 'Metodologia da investigação II'},
  /* examen según la guía: 25 preguntas de cuatro opciones, una correcta; 50 % de la nota. La guía da dos penalizaciones (0,33 en «características» y 0,25 en «criterios»)
     y dos duraciones (un minuto por pregunta, y entre 45 y 60 minutos): la app usa 0,33 y 25 minutos y lo dice */
  examen: {n: 25, penal: 0.33, peso: 50, min: 25}};
const _ra = (id, es, en, pt, mes, men, mpt) => ({id, literal: true, fuente: 'UMH 935', txt: {es, en, pt}, medible: {es: mes, en: men, pt: mpt}});
/* los cinco objetivos de la guía */
const RA = [
  _ra('Obj. 1', 'Conocer los tipos de estudios especiales que existen en investigación clínica', 'Knowing the types of special studies that exist in clinical research', 'Conhecer os tipos de estudos especiais que existem em investigação clínica',
    'Reconocer el diseño, la aleatorización y el enmascaramiento de un ensayo, y las medidas de impacto que da.', 'Recognise the design, randomisation and blinding of a trial, and the impact measures it yields.', 'Reconhecer o desenho, a aleatorização e a ocultação de um ensaio, e as medidas de impacto que fornece.'),
  _ra('Obj. 2', 'Analizar las particularidades de los ensayos clínicos y los diseños para la evaluación de tecnologías sanitarias', 'Analyze the characteristics of clinical trials and designs for health technology assessment', 'Analisar as particularidades dos ensaios clínicos e dos desenhos para a avaliação de tecnologias de saúde',
    'Calcular el efecto por intención de tratar y por protocolo, y la sensibilidad, los cocientes de probabilidad y la probabilidad posprueba de una prueba diagnóstica.', 'Calculate the intention-to-treat and per-protocol effect, and the sensitivity, likelihood ratios and post-test probability of a diagnostic test.', 'Calcular o efeito por intenção de tratar e por protocolo, e a sensibilidade, as razões de verosimilhança e a probabilidade pós-teste de uma prova diagnóstica.'),
  _ra('Obj. 3', 'Determinar la selección de la población a incluir en una investigación, incluida la determinación del tamaño muestral necesario.', 'Determine the selection of the population to be included in an investigation, including determining the sample size needed.', 'Determinar a seleção da população a incluir numa investigação, incluindo a determinação do tamanho amostral necessário.',
    'Calcular el tamaño para comparar dos medias o dos proporciones y corregirlo por pérdidas.', 'Calculate the size needed to compare two means or two proportions and correct it for losses.', 'Calcular o tamanho para comparar duas médias ou duas proporções e corrigi-lo por perdas.'),
  _ra('Obj. 4', 'Conocer los conceptos de validez interna y externa de un estudio y cómo pueden afectar a los resultados de un estudio.', 'To understand the concepts of internal and external validity of a study and how they can affect the results of a study.', 'Conhecer os conceitos de validade interna e externa de um estudo e como podem afetar os resultados de um estudo.',
    'Predecir hacia dónde mueven el resultado los errores de clasificación y de selección, y medir la fiabilidad de un cuestionario.', 'Predict which way classification and selection errors move the result, and measure the reliability of a questionnaire.', 'Prever para onde os erros de classificação e de seleção deslocam o resultado, e medir a fiabilidade de um questionário.'),
  _ra('Obj. 5', 'Saber analizar una base de datos de investigación clínica y presentar dichos resultados', 'To know analyze a database of clinical research and present these results', 'Saber analisar uma base de dados de investigação clínica e apresentar esses resultados',
    'Analizar la base de un ensayo con menús como los de SPSS y redactar sus resultados como en un artículo.', 'Analyse a trial database with SPSS-like menus and write up its results as in a paper.', 'Analisar a base de um ensaio com menus como os do SPSS e redigir os resultados como num artigo.')
];
/* temas por unidad de la guía: 1 Diseño de estudios II · 2 Población de estudio · 3 Instrumentos de medición · 4 Errores y validez · 5 Análisis de datos y presentación de resultados II */
const _tm = (id, es, en, pt) => ({id, mod: id[0], t: {es, en, pt}});
const TEMAS = [
  _tm('1.1', 'Ensayos clínicos', 'Clinical trials', 'Ensaios clínicos'),
  _tm('1.2', 'Medidas de impacto', 'Impact measures', 'Medidas de impacto'),
  _tm('1.3', 'Evaluación de pruebas diagnósticas', 'Diagnostic test evaluation', 'Avaliação de provas diagnósticas'),
  _tm('2.1', 'Tamaño muestral', 'Sample size', 'Tamanho amostral'),
  _tm('3.1', 'Cuestionarios: fiabilidad y validez', 'Questionnaires: reliability and validity', 'Questionários: fiabilidade e validade'),
  _tm('4.1', 'Validez interna y externa', 'Internal and external validity', 'Validade interna e externa'),
  _tm('5.1', 'Análisis de una base de datos', 'Analysing a database', 'Análise de uma base de dados'),
  _tm('5.2', 'Presentación de resultados', 'Presenting results', 'Apresentação de resultados')
];
const _mi = (id, hub, ico, c, temas, t, d) => ({id, hub, ico, c, temas, t, d});
const MISIONES = [
  _mi('ensayo', 'Intención de tratar', 'route', '#BD2A34', ['1.1'], {es: 'Analizar un ensayo: intención de tratar', en: 'Analysing a trial: intention to treat', pt: 'Analisar um ensaio: intenção de tratar'}, {es: 'Haz que algunos pacientes no cumplan y compara el análisis por intención de tratar con el análisis por protocolo.', en: 'Make some patients not adhere and compare the intention-to-treat analysis with the per-protocol one.', pt: 'Faça com que alguns doentes não cumpram e compare a análise por intenção de tratar com a análise por protocolo.'}),
  _mi('aleatoriza', 'Aleatorizar y enmascarar', 'layers', '#1D6A9C', ['1.1'], {es: 'Aleatorizar y enmascarar', en: 'Randomising and blinding', pt: 'Aleatorizar e ocultar'}, {es: 'Reparte pacientes por azar mil veces y mira cuándo quedan desequilibrados los grupos.', en: 'Allocate patients by chance a thousand times and see when the groups end up unbalanced.', pt: 'Distribua doentes ao acaso mil vezes e veja quando os grupos ficam desequilibrados.'}),
  _mi('impacto', 'Medidas de impacto', 'users', '#2B7157', ['1.2'], {es: 'Medidas de impacto: NNT y compañía', en: 'Impact measures: NNT and friends', pt: 'Medidas de impacto: NNT e companhia'}, {es: 'El mismo riesgo relativo con riesgos basales distintos: mira cómo cambia el número necesario a tratar.', en: 'The same relative risk with different baseline risks: see how the number needed to treat changes.', pt: 'O mesmo risco relativo com riscos basais diferentes: veja como muda o número necessário tratar.'}),
  _mi('diagnostica', 'Pruebas diagnósticas', 'target', '#A66A00', ['1.3'], {es: 'Evaluar una prueba diagnóstica', en: 'Evaluating a diagnostic test', pt: 'Avaliar uma prova diagnóstica'}, {es: 'Mueve el punto de corte y la prevalencia, y sigue la curva ROC y la probabilidad posprueba.', en: 'Move the cut-off and the prevalence, and follow the ROC curve and the post-test probability.', pt: 'Mova o ponto de corte e a prevalência, e siga a curva ROC e a probabilidade pós-teste.'}),
  _mi('tamano', 'Tamaño muestral', 'chart', '#6A4C93', ['2.1'], {es: '¿Cuántos pacientes necesito?', en: 'How many patients do I need?', pt: 'De quantos doentes preciso?'}, {es: 'Cambia la diferencia que quieres detectar, la variabilidad y la potencia, y mira el tamaño y la curva de potencia.', en: 'Change the difference you want to detect, the variability and the power, and watch the size and the power curve.', pt: 'Mude a diferença que quer detetar, a variabilidade e a potência, e veja o tamanho e a curva de potência.'}),
  _mi('cuestionario', 'Cuestionarios', 'form', '#34457F', ['3.1'], {es: 'Cuestionarios: alfa y kappa', en: 'Questionnaires: alpha and kappa', pt: 'Questionários: alfa e kappa'}, {es: 'Añade ítems, estropea uno y pon a dos observadores a clasificar: mira qué le pasa a la fiabilidad.', en: 'Add items, spoil one and have two observers classify: see what happens to reliability.', pt: 'Acrescente itens, estrague um e ponha dois observadores a classificar: veja o que acontece à fiabilidade.'}),
  _mi('sesgos', 'Validez interna y externa', 'scale', '#4A4345', ['4.1'], {es: 'Validez interna y externa', en: 'Internal and external validity', pt: 'Validade interna e externa'}, {es: 'Clasifica mal la exposición o deja fuera a algunos pacientes y mira hacia dónde se mueve la odds ratio.', en: 'Misclassify the exposure or leave some patients out and see which way the odds ratio moves.', pt: 'Classifique mal a exposição ou deixe de fora alguns doentes e veja para onde se move a odds ratio.'})
];
const REFS = [
  {k: 'guia', txt: 'Universidad Miguel Hernández de Elche. Guía docente de la asignatura 935, curso 2026-27. https://www.umh.es/contenido/Estudios/:asi_m_935/datos_es.html'},
  {k: 'consort', txt: 'Hopewell, S. et al. (2025). CONSORT 2025 explanation and elaboration. BMJ, 389, e081124.', doi: '10.1136/bmj-2024-081124'},
  {k: 'stard', txt: 'Bossuyt, P. M. et al. (2015). STARD 2015: an updated list of essential items for reporting diagnostic accuracy studies. BMJ, 351, h5527.', doi: '10.1136/bmj.h5527'},
  {k: 'strobe', txt: 'von Elm, E. et al. (2007). STROBE statement: guidelines for reporting observational studies. BMJ, 335, 806–808.', doi: '10.1136/bmj.39335.541782.AD'},
  {k: 'sesgo', txt: 'Grimes, D. A. & Schulz, K. F. (2002). Bias and causal associations in observational research. The Lancet, 359, 248–252.', doi: '10.1016/S0140-6736(02)07451-2'},
  {k: 'charan', txt: 'Charan, J. & Biswas, T. (2013). How to calculate sample size for different study designs in medical research? Indian Journal of Psychological Medicine, 35, 121–126.', doi: '10.4103/0253-7176.116232'},
  {k: 'deeks', txt: 'Deeks, J. J. & Altman, D. G. (2004). Diagnostic tests 4: likelihood ratios. BMJ, 329, 168–169.', doi: '10.1136/bmj.329.7458.168'},
  {k: 'hollis', txt: 'Hollis, S. & Campbell, F. (1999). What is meant by intention to treat analysis? Survey of published randomised controlled trials. BMJ, 319, 670–674.', doi: '10.1136/bmj.319.7211.670'},
  {k: 'secuencia', txt: 'Schulz, K. F. & Grimes, D. A. (2002). Generation of allocation sequences in randomised trials: chance, not choice. The Lancet, 359, 515–519.', doi: '10.1016/S0140-6736(02)07683-3'},
  {k: 'ocultacion', txt: 'Schulz, K. F. & Grimes, D. A. (2002). Allocation concealment in randomised trials: defending against deciphering. The Lancet, 359, 614–618.', doi: '10.1016/S0140-6736(02)07750-4'},
  {k: 'cegamiento', txt: 'Schulz, K. F. & Grimes, D. A. (2002). Blinding in randomised trials: hiding who got what. The Lancet, 359, 696–700.', doi: '10.1016/S0140-6736(02)07816-9'},
  {k: 'laupacis', txt: 'Laupacis, A., Sackett, D. L. & Roberts, R. S. (1988). An assessment of clinically useful measures of the consequences of treatment. New England Journal of Medicine, 318, 1728–1733.', doi: '10.1056/NEJM198806303182605'},
  {k: 'nnt', txt: 'Cook, R. J. & Sackett, D. L. (1995). The number needed to treat: a clinically useful measure of treatment effect. BMJ, 310, 452–454.', doi: '10.1136/bmj.310.6977.452'},
  {k: 'hanley', txt: 'Hanley, J. A. & McNeil, B. J. (1982). The meaning and use of the area under a receiver operating characteristic (ROC) curve. Radiology, 143, 29–36.', doi: '10.1148/radiology.143.1.7063747'},
  {k: 'fagan', txt: 'Fagan, T. J. (1975). Nomogram for Bayes’s theorem. New England Journal of Medicine, 293, 257.', doi: '10.1056/NEJM197507312930513'},
  {k: 'noordzij', txt: 'Noordzij, M. et al. (2010). Sample size calculations: basic principles and common pitfalls. Nephrology Dialysis Transplantation, 25, 1388–1393.', doi: '10.1093/ndt/gfp732'},
  {k: 'cronbach', txt: 'Cronbach, L. J. (1951). Coefficient alpha and the internal structure of tests. Psychometrika, 16, 297–334.', doi: '10.1007/BF02310555'},
  {k: 'tavakol', txt: 'Tavakol, M. & Dennick, R. (2011). Making sense of Cronbach’s alpha. International Journal of Medical Education, 2, 53–55.', doi: '10.5116/ijme.4dfb.8dfd'},
  {k: 'cohen', txt: 'Cohen, J. (1960). A coefficient of agreement for nominal scales. Educational and Psychological Measurement, 20, 37–46.', doi: '10.1177/001316446002000104'},
  {k: 'landis', txt: 'Landis, J. R. & Koch, G. G. (1977). The measurement of observer agreement for categorical data. Biometrics, 33, 159–174.', doi: '10.2307/2529310'},
  {k: 'cosmin', txt: 'Mokkink, L. B. et al. (2010). The COSMIN study reached international consensus on taxonomy, terminology, and definitions of measurement properties. Journal of Clinical Epidemiology, 63, 737–745.', doi: '10.1016/j.jclinepi.2010.02.006'},
  {k: 'hofler', txt: 'Höfler, M. (2005). The effect of misclassification on the estimation of association: a review. International Journal of Methods in Psychiatric Research, 14, 92–101.', doi: '10.1002/mpr.20'},
  {k: 'rothwell', txt: 'Rothwell, P. M. (2005). External validity of randomised controlled trials: “to whom do the results of this trial apply?”. The Lancet, 365, 82–93.', doi: '10.1016/S0140-6736(04)17670-8'},
  {k: 'kestin', txt: 'Kestin, G. et al. (2025). AI tutoring outperforms in-class active learning. Scientific Reports, 15, 17458.', doi: '10.1038/s41598-025-97652-6'},
  {k: 'roediger', txt: 'Roediger, H. L. & Karpicke, J. D. (2006). Test-enhanced learning. Psychological Science, 17, 249–255.', doi: '10.1111/j.1467-9280.2006.01693.x'},
  {k: 'cepeda', txt: 'Cepeda, N. J. et al. (2006). Distributed practice in verbal recall tasks. Psychological Bulletin, 132, 354–380.', doi: '10.1037/0033-2909.132.3.354'},
  {k: 'corbett', txt: 'Corbett, A. T. & Anderson, J. R. (1994). Knowledge tracing. User Modeling and User-Adapted Interaction, 4, 253–278.', doi: '10.1007/BF01099821'},
  {k: 'hake', txt: 'Hake, R. R. (1998). Interactive-engagement versus traditional methods. American Journal of Physics, 66, 64–74.', doi: '10.1119/1.18809'}
];
