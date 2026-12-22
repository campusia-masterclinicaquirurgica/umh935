# umh935 · Metodología de la investigación II

App de aprendizaje para la asignatura 935 (Metodología de la investigación II) del Máster Universitario en Investigación Clínica y Quirúrgica (UMH). Un solo `index.html`, en español, inglés y portugués. No es una web oficial del máster.

**Abrir la app:** https://campusia-masterclinicaquirurgica.github.io/umh935/

## Qué contiene
- **Siete laboratorios** (predecir, experimentar, explicar y practicar): intención de tratar frente a protocolo, aleatorización y enmascaramiento, medidas de impacto (RAR, RRR, NNT, fracciones atribuibles), evaluación de pruebas diagnósticas (cocientes de probabilidad, curva ROC, probabilidad posprueba), tamaño muestral para dos medias con curva de potencia, cuestionarios (alfa de Cronbach y kappa) y validez interna y externa (error de clasificación y de selección).
- **Práctica de datos**: un ensayo ficticio de 300 pacientes (hierro intravenoso frente a oral), distinto para cada persona, con tablas como las de SPSS (frecuencias, descriptivos, explorar, prueba T, tablas cruzadas y análisis estratificado), su sintaxis y el mismo análisis en Python dentro del navegador (Pyodide).
- **Mis resultados**: redactar los resultados como en un artículo; el código comprueba que las cifras coinciden con la base y recuerda los puntos de CONSORT. Descarga en Word con la tabla 1.
- **Simulacro de examen**: 25 preguntas de cuatro opciones con penalización por fallo.
- **Panel del profesorado** para corregir los textos (`labs.json`) y analizar registros anónimos.

## Autoría
- Fernando Borrás Rocher · Universidad Miguel Hernández de Elche · ORCID [0000-0002-5519-4573](https://orcid.org/0000-0002-5519-4573)
- Blanca Juana Lumbreras Lacarra · Universidad Miguel Hernández de Elche · ORCID [0000-0003-1665-0860](https://orcid.org/0000-0003-1665-0860)
- Lucy Anne Parker · Universidad Miguel Hernández de Elche · ORCID [0000-0002-2362-4057](https://orcid.org/0000-0002-2362-4057)
- Javier Muriel Serrano · Universidad Miguel Hernández de Elche · ORCID [0000-0003-0048-9451](https://orcid.org/0000-0003-0048-9451)
- Elisa Chilet Rosell · Universidad Miguel Hernández de Elche · ORCID [0000-0002-9091-7255](https://orcid.org/0000-0002-9091-7255)
- Marta Puig García · Universidad Miguel Hernández de Elche · ORCID [0000-0003-3259-9524](https://orcid.org/0000-0003-3259-9524)

Todos aceptan publicar su aportación con licencia MIT.

## Límites
- Los objetivos son literales de la guía; el resto de textos docentes está pendiente de revisión por el profesorado.
- La guía da dos penalizaciones por fallo (0,33 y 0,25) y dos duraciones del examen. La app usa 0,33 y 25 minutos y lo dice.
- La guía no permite usar IA generativa en los trabajos. El tutor de IA es opcional, solo para practicar con los laboratorios, y la app lo advierte.
- Los cálculos se han contrastado con SciPy, statsmodels, scikit-learn y PSPP, no con SPSS. El tamaño muestral usa la aproximación normal.
- El tutor de IA se ha probado con respuestas simuladas, no con una clave real.
- No se ha probado con estudiantes: no hay datos de su efecto en el aprendizaje.

## Desarrollo
```bash
python3 build.py                     # monta index.html
node tests/retos_test.cjs            # retos, simulacro y predicciones de los laboratorios
python3 tests/contraste.py           # núcleo frente a SciPy, statsmodels y scikit-learn
python3 tests/practica_test.py       # Python y sintaxis de SPSS (PSPP) frente al núcleo
AXE=… PYODIDE=… python3 tests/smoke_test.py   # interfaz, accesibilidad, idiomas, móvil y sin red
```
Licencia MIT.
