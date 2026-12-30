# AgentAutopsy
**v2** · [Validación y límites / Validation and limits](VALIDATION.md). Traza única exige estado de error. Se omitieron 204/250 fallos. Single mode requires error status and missed 204/250 faults. Paired mode is exploratory.
![Synthetic demo](demo.png)

## Español
Descomprime y ejecuta desde esta carpeta con Python 3. Abre http://127.0.0.1:8094/ y pulsa una hipótesis para saltar al evento. Next flag recorre las diferencias en orden temporal. El ejemplo de inventario es sintético. En el paso 3 falla la lectura y en el 4 falta la reserva.

    python -m http.server 8094 --bind 127.0.0.1

Import JSON admite demo.json, un array de eventos o un objeto con trace.spans. Para comparar usa reference y observed, cada uno en uno de esos formatos. Solo name es obligatorio. Usa type (tool o a2a), duration_ms, start_time ISO, level o status y output opcionales. Máximo 16 MB y 2000 eventos por traza. Los nombres se sustituyen por alias y los índices originales empiezan en cero. No se ejecutan acciones ni se envían trazas. Mantén los datos privados fuera de la carpeta servida y cierra con Ctrl+C.

La alineación usa subsecuencia común más larga de tipo y nombre por inicio, con desempate por orden original. Los eventos sin fecha van al final. La primera diferencia es la primera señal detectable. En modo individual solo se señalan anomalías. Las tres hipótesis como máximo se ordenan por prioridad fija y después por aparición. No son probabilidades. Las repeticiones y la concurrencia pueden desalinear pasos. Cambios de contenido del mismo tamaño pueden pasar inadvertidos.

## English
Unzip, run the Python command above in this folder and visit http://127.0.0.1:8094/. Select a hypothesis or use Next flag. The synthetic inventory demo shows a failed read followed by a missing reservation. Import demo.json for paired mode or an event array for single mode. A trace.spans object also works on either side of a reference/observed pair or alone. Each event needs a name. Optional fields are type (tool or a2a), duration_ms, ISO start_time, level or status and output. Limit 16 MB and 2000 events per trace. Names become aliases with original zero-based indices. No trace actions or uploads. Keep private files outside the served directory. Stop with Ctrl+C.

Longest common subsequence matches type and name in start order, stable on ties, undated events last. Repetition and concurrency can make alignment ambiguous. First divergence means earliest flagged row, single mode only ranks anomalies. Up to three distinct causes by priority then earliest evidence. Error 9, fourth repeated call 8, latency 7 (>10 s alone or >3× reference +500 ms), deletion 6, insertion 5, serialized output length shift 4 (>35% and >8 characters). Equal lengths can conceal changes. Scores are heuristic, never probabilities.

## Reproducción / Reproduction
Node 24. Para smoke.py usa Python Playwright y Chromium en Linux con el servidor activo. Run smoke.py with Python Playwright and Linux Chromium while serving.

    node test.js
    python smoke.py
    git clone https://github.com/kevinzck8k/agentic-fault-diagnosis ../ac
    git -C ../ac checkout 04a8a46d32be12dea1f020b7eed8c7e84e5f30ed
    node bench.js ../ac > rerun.json
    diff results.json rerun.json

[AgentChaosBench source and pairing documentation](https://github.com/kevinzck8k/agentic-fault-diagnosis/tree/04a8a46d32be12dea1f020b7eed8c7e84e5f30ed) · [MIT](https://github.com/kevinzck8k/agentic-fault-diagnosis/blob/04a8a46d32be12dea1f020b7eed8c7e84e5f30ed/LICENSE). Datos externos excluidos / external traces excluded. LICENSE covers original code.

## v1 · Referencia inicial / Original baseline

| Mode | Top 1 | Top 3 | Location | First tool/A2A baseline |
|---|---:|---:|---:|---:|
| Single |38/250|100/250|19/225|53/225|
| Paired |43/250|107/250|26/225|53/225|

ES · results.json contiene recuentos por sistema. Reglas sin entrenamiento, aisladas de etiquetas, rutas e identificadores de caso. Se inspeccionó el esquema y las clases antes de evaluar. No hubo prueba prospectiva independiente. Cada sistema tiene cinco fallos por clase, diez clases. Una lista fija de tres clases distintas obtiene 10% y 30% en top 1 y 3. La localización compara tipo y nombre de la primera hipótesis, sin número de llamada. Excluye ubicaciones ausentes. La referencia simple toma la primera herramienta o delegación observada. El modo individual alertó en 25/25 controles sanos. Se evita emparejar un control consigo mismo. Solo SQL permite verificar la pregunta, los demás dependen de source_case. No hay etiqueta de primera divergencia.

EN · results.json reports per-system counts. Each system is evaluated separately with no fitting. Inference receives normalized events only. Labels, paths and case IDs stay outside the predictor. Schema and classes were inspected beforehand, so this is not a prospective blind trial. Five faults per class per system across ten classes give a fixed three-class list 10% top-1 and 30% top-3. Location compares top hypothesis kind and name ignoring call ordinal, excluding absent targets. Baseline uses first observed tool or delegation. Single flagged all 25 healthy controls. Paired excludes self-controls. Pairing relies on source_case, with nonempty questions independently checked only for SQL. No gold first-divergence labels. Treat as exploratory triage.
