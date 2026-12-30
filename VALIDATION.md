# Abstención / Abstention · v2

## Español
Resultado mixto. Se evitan las alertas en esta muestra sana, pero se omiten 204 fallos y la primera causa solo acierta una vez. No usar para descartar fallos. La abstención no significa salud. La interfaz mantiene las señales para inspección manual y oculta el ranking al abstenerse.

Cada ronda retira un sistema con sus 55 ejecuciones. En los cuatro restantes, cada sistema es un bloque de validación interna. El detector es fijo, sin parámetros que entrenar en los otros tres. Se evalúan los cortes 7 (incluye lentitud), 8 (repetición o error), 9 (estado de error) y 10 (abstención total). Se maximiza la media por sistema de sensibilidad menos tasa de falsos positivos, con desempate por mayor corte. La selección no consulta el sistema retirado. Se aplica el corte al máximo, conservando todas las hipótesis originales si se supera o iguala. Las cinco selecciones dieron 9. Para uso posterior, la selección independiente sobre los cinco grupos también da 9. No se usa ese ajuste final para las métricas.

La versión anterior ya había visto resultados agregados de estos sistemas. Esta reevaluación retrospectiva no sustituye una prueba externa. Las comparaciones emparejadas conservan v1. Solo hay un control por entrada. Compararlo consigo mismo produciría una estimación engañosa. No estimamos falsos positivos emparejados.

## English
No observed false alarms, at the cost of missing 204 faults and getting the first cause right once. Abstention cannot establish health. Raw signals remain available for inspection. Rankings are withheld on abstention.

Each outer fold holds out all 55 runs of one system. Inside the remaining four, score each cutoff on each validation system separately. Rules are frozen, so there is nothing to fit on the other three. Cutoffs 7 (including slow calls), 8 (repeat or error), 9 (error status), 10 (always abstain) maximize macro mean sensitivity minus false positive rate, ties favor higher thresholds. No held-out system contributes to its threshold. Gate the whole ranking on the maximum score meeting the cutoff. All five folds selected 9. A separate all-group fit for future UI use also yields 9 and is excluded from evaluation.

The initial experiment already exposed aggregate outcomes. This retrospective comparison still needs an external test. Paired analysis remains at v1, with no false positive estimate because only one healthy control exists per input. Self-pairing would bias results.

## Single · pooled outer tests / pruebas externas agrupadas
|Metric / Métrica|v1|v2|
|---|---:|---:|
|Coverage / Cobertura|275/275|46/275 (16.73%)|
|False positives / Falsos positivos|25/25|0/25|
|Sensitivity / Sensibilidad|250/250|46/250 (18.4%)|
|Alert precision / Precisión de alerta|250/275|46/46|
|Top 1 given alerted fault / sobre fallos alertados|38/250|1/46|
|Top 3 given alerted fault / sobre fallos alertados|100/250|25/46|
|Top 1 all faults / todos|38/250|1/250|
|Top 3 all faults / todos|100/250|25/250|

|Held out / Excluido|Cut|FP v1 → v2 (/5)|Coverage v2 (/55)|Top 1 v1 → v2 (/50)|Top 3 v1 → v2 (/50)|
|---|---:|---:|---:|---:|---:|
|SQL|9|5 → 0|6|7 → 0|20 → 5|
|Bookwriter|9|5 → 0|10|5 → 0|20 → 5|
|Landingpage|9|5 → 0|10|11 → 1|20 → 5|
|Recruitment|9|5 → 0|10|10 → 0|20 → 5|
|Socialmedia|9|5 → 0|10|5 → 0|20 → 5|

Precision = TP / (TP + FP). Coverage = (TP + FP) / N. TP counts alerted faults regardless of cause. Solo cinco controles por sistema y prevalencia artificial de fallos de 10/11. La precisión de alerta no predice el rendimiento en producción. Only five controls per system and artificial 10/11 fault prevalence. Alert precision cannot be extrapolated to production.

## Reproducir / Reproduce
Use README setup and pinned data revision. Ejecutar con la revisión indicada en README.

    node bench.js ../ac > original.json
    diff results.json original.json
    node bench.js ../ac --cv > validation.json
    diff cv-results.json validation.json
    node test.js

cv-results.json includes inner validation scores, outer counts and ratios. Undefined ratios are null. Incluye puntuaciones internas, recuentos y tasas externas. Los cocientes indefinidos son null.
