# Patrón 04 · ReAct (Reasoning + Acting)

[← 03 Reflection](./03-reflection.md) · [Índice](../README.md) · [Siguiente: 05 Prompt chaining →](./05-prompt-chaining.md)

| Lab | Archivo | Menú | Función | Lo que demuestra |
|:-:|---------|:-:|---------|------------------|
| 4a | `src/patterns/04-reAct/reAct-loop.ts` | `4a` | `reActSimpleMain()` | Cadena de longitud **desconocida** (no se puede planificar) |
| 4b | `src/patterns/04-reAct/reAct-tarea.ts` | `4b` | `reActWeatherMain()` | Resultado **válido pero equivocado**: observar y corregir con **otra** acción |
| 4c | `src/patterns/04-reAct/reAct-detective.ts` | `4c` | `reActDetectiveMain()` | **Descartar una hipótesis** a mitad de camino |

## 1. ¿Qué es el patrón ReAct?

ReAct (*Reasoning + Acting*) permite que un agente de IA **investigue un problema mediante un ciclo repetitivo**:

1. **Pensar** — ¿qué sé hasta ahora y qué me falta?
2. **Actuar** — usar **una** herramienta para conseguir lo que falta.
3. **Observar** — leer el resultado y compararlo con lo que se pidió.
4. **Repetir** — con lo observado, decidir la siguiente acción… hasta cumplir la **condición de cierre**.

La clave es que la siguiente acción se decide **después** de ver el resultado de la anterior. Por eso sirve cuando el camino no se conoce de antemano.

> **En una línea:** pensar → actuar → observar → (volver a pensar) → responder.

## 2. Una analogía

Un **detective**. No escribe toda la investigación el primer día: interroga a un testigo, escucha lo que dice y, según eso, decide a quién visitar después. Si una pista contradice su sospecha, la descarta y sigue otra.

## 3. ¿Qué problema resuelve?

- **Sin el patrón:** el modelo responde con lo que "parece" (la hipótesis obvia, el primer resultado) o no sabe cuántos pasos dar.
- **Con el patrón:** el modelo **observa** cada resultado y **cambia de rumbo** si hace falta: sube otro nivel en el organigrama, corrige una ciudad equivocada o descarta a un sospechoso.

## 4. Diagrama sencillo

```mermaid
flowchart LR
    P["Pensar"] --> A["Actuar<br/>1 herramienta"]
    A --> O["Observar<br/>resultado"]
    O -->|"aún falta algo"| P
    O -->|"condición de cierre"| R["Responder"]
```

## 5. Casos prácticos del laboratorio (resumen)

| Lab | Situación | Por qué hace falta ReAct | Respuesta correcta |
|:-:|-----------|--------------------------|--------------------|
| **4a** | Ana necesita aprobar un gasto de 1.900.000. Hay que subir por su cadena de jefes hasta alguien con límite suficiente | Nadie sabe cuántos niveles hay: cada ficha solo dice quién es el siguiente jefe | **Juan Peña**, CEO - Founder (6 consultas) |
| **4b** | "¿Qué clima hace en Ottawa, **Canadá**?" | El geocodificador devuelve primero Ottawa, **Illinois**, con un aviso. Hay que **observar** y corregir | El clima real de Ottawa, Ontario |
| **4c** | Robaron un diamante y la sala quedó cubierta de hielo | La hipótesis obvia (Mister Freeze) es falsa: está en custodia. Hay que descartarla | **Killer Frost**, escondida en el muelle 9 |

**Paso a paso del 4c (el detective):**

1. *Pienso:* necesito los detalles → *Actúo:* `consultarIncidente("robo-museo")` → *Observo:* hielo y una tarjeta con un copo de nieve.
2. *Pienso:* el hielo apunta a Mister Freeze, pero hay que verificarlo → `consultarExpediente("Mister Freeze")` → *Observo:* **en custodia** → descartado.
3. `consultarExpediente("Captain Cold")` → nunca deja tarjetas → descartado.
4. `consultarExpediente("Killer Frost")` → su firma es la tarjeta con copo de nieve → nueva hipótesis.
5. `consultarCamaras("muelle 9")` → entró hace 2 h y no ha salido → **condición de cierre**: ubicación actual confirmada.

## 6. Los casos: sin patrón vs con patrón

| Lab | Sin ReAct | Con ReAct |
|:-:|-----------|-----------|
| **4a** | Sin `stopWhen` hay un solo step: inventa un aprobador o se queda en EMP-2 | Sube nivel a nivel hasta que el límite cubre el importe |
| **4b** | *"No cuestiones los resultados"*: da el clima de Ottawa, Illinois (fluido, seguro y falso) | Lee el `warning`, llama a `listCityMatches`, elige Canadá y consulta el clima correcto |
| **4c** | Sin herramientas: responde "Mister Freeze" (0–1 / 3) | Descarta hipótesis y responde Killer Frost en el muelle 9 (3 / 3) |

---

## En detalle

### El ciclo en el AI SDK

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Pensar
    Pensar --> Actuar: elige UNA herramienta
    Actuar --> Observar: resultado de la herramienta
    Observar --> Pensar: ¿cambia mi hipótesis o mi siguiente paso?
    Observar --> Responder: condición de cierre cumplida
    Pensar --> Responder: ya sé la respuesta
    Responder --> [*]
    note right of Actuar
        stopWhen = circuit breaker
        (máximo de pasos)
    end note
```

En el AI SDK, ReAct es `generateText` con `tools` + `stopWhen`: el SDK ya implementa el bucle *modelo → tool → modelo*. Lo que convierte ese bucle en ReAct son las **instrucciones**: trabajar en ciclos, observar cada resultado, y una **condición de cierre** explícita.

| Comparado con… | Diferencia |
|----------------|-----------|
| [Tool use (01)](./01-tool-use.md) | Allí basta **una** consulta. Aquí cada acción depende de lo **observado** en la anterior. |
| [Planning (02)](./02-planning.md) | Allí el plan se escribe antes. Aquí **no se puede**: el camino se descubre investigando. |
| [Plan-and-Execute (06)](./06-plan-and-execute.md) | Más barato, pero ciego a los resultados intermedios. |

---

### 4a · Cadena de aprobación (organigrama)

#### Escenario

Un gasto necesita aprobación. Se sube por la jerarquía hasta encontrar a alguien con límite suficiente. **El jefe de cada persona solo aparece dentro de su propia ficha**, así que nadie sabe cuántos escalones hay hasta subirlos.

```mermaid
flowchart BT
    E1["EMP-1 · Ana Ruiz<br/>desarrolladora<br/>límite 0"] --> E2["EMP-2 · Luis Prado<br/>líder de equipo<br/>1.000"]
    E2 --> E3["EMP-3 · Carmen Vidal<br/>directora de área<br/>5.000"]
    E3 --> E4["EMP-4 · Óscar Peña<br/>director financiero<br/>50.000"]
    E4 --> E5["EMP-5 · Pedro García<br/>director de finanzas<br/>100.000"]
    E5 --> E6["EMP-6 · María López<br/>CEO<br/>1.000.000"]
    E6 --> E7["EMP-7 · Juan Peña<br/>CEO - Founder<br/>2.000.000<br/>managerId: null"]
    style E7 fill:#2e7d32,color:#fff
```

**Herramienta única:** `getEmployee({ employeeId })` → la ficha (`Employee`) o `{ error }`.

**Petición:** Ana Ruiz (EMP-1) necesita aprobación para un gasto de `AMOUNT_USD`. ¿Quién es la **primera** persona de su cadena cuyo límite cubra el importe?

#### ✅ Respuesta correcta

| `AMOUNT_USD` | Aprobador | Consultas necesarias |
|-------------:|-----------|:--------------------:|
| **1.900.000** (valor activo) | **Juan Peña** — CEO - Founder — 2.000.000 | EMP-2 … EMP-7 (6) |
| 8.500 (comentado) | Óscar Peña — director financiero — 50.000 | EMP-2, EMP-3, EMP-4 (3) |

#### Flujo con ReAct

```mermaid
sequenceDiagram
    autonumber
    participant LLM as Modelo
    participant T as getEmployee

    Note over LLM: Ficha de Ana en el prompt<br/>límite 0 menor que importe → subir a EMP-2
    LLM->>T: getEmployee("EMP-2")
    T-->>LLM: Luis · 1.000 · manager EMP-3
    Note over LLM: no cubre → subir
    LLM->>T: getEmployee("EMP-3")
    T-->>LLM: Carmen · 5.000 · manager EMP-4
    LLM->>T: getEmployee("EMP-4")
    T-->>LLM: Óscar · 50.000 · manager EMP-5
    LLM->>T: getEmployee("EMP-5")
    T-->>LLM: Pedro · 100.000 · manager EMP-6
    LLM->>T: getEmployee("EMP-6")
    T-->>LLM: María · 1.000.000 · manager EMP-7
    LLM->>T: getEmployee("EMP-7")
    T-->>LLM: Juan · 2.000.000 · manager null
    Note over LLM: 2.000.000 cubre 1.900.000 → CIERRE
    LLM-->>LLM: "Juan Peña, CEO - Founder, límite 2.000.000"
```

Instrucciones clave de la variante B:

- *"Trabaja en ciclos: consulta una ficha, compara el límite con el importe y decide si necesitas subir un nivel más."*
- **Condición de cierre:** *"solo has terminado cuando encuentres a alguien cuyo límite CUBRA el importe."*
- **Salida de seguridad:** *"Si llegas a alguien sin jefe (managerId null) y aún no alcanza, detente y di que el gasto no es aprobable internamente."*
- *"No inventes IDs: sácalos del campo managerId del resultado anterior."*
- `stopWhen: stepCountIs(10)` como circuit breaker.

#### Variante A (sin ReAct)

Recibe la ficha de Ana y la herramienta, **sin** `stopWhen` → un solo step: aunque llame a `getEmployee`, nunca ve el resultado. O inventa un aprobador o se detiene en EMP-2.

> 🔎 En `reActSimpleMain()` la variante A está **comentada** (`// const a = await withoutReAct();`). Descoméntala (y su fila en `console.table`) para ver la comparación.

> 🔎 Ojo al cambiar `AMOUNT_USD`: la respuesta correcta cambia. Con el valor activo (1.900.000) es **Juan Peña**; con 8.500 (comentado) sería **Óscar Peña**.

**Conclusión del lab:** *"ReAct compra exactamente eso: decidir la siguiente acción DESPUÉS de observar la anterior. Se paga en llamadas y en latencia. Y el precio de adaptarse es no saber cuándo parar."*

---

### 4b · Clima en Ottawa (API real, desambiguación)

#### Escenario

> *"¿Qué clima hace ahora mismo en Ottawa, Canadá? Dime la temperatura y las condiciones."*

Hay al menos ocho ciudades llamadas Ottawa. El geocodificador simulado (`GEO_DATABASE`, datos reales de Open-Meteo congelados para que el lab sea **determinista**) tiene 4, y la primera **no** es la canadiense:

| # | Ciudad | Región | País | Lat | Lon | Población |
|:-:|--------|--------|------|----:|----:|----------:|
| 1 | Ottawa | Illinois | Estados Unidos | 41.35 | -88.84 | 18 342 |
| 2 | Ottawa | Kansas | Estados Unidos | 38.61 | -95.26 | 12 387 |
| 3 | **Ottawa** | **Ontario** | **Canadá** | **45.41** | **-75.70** | **1 017 449** |
| 4 | Ottawa | Ohio | Estados Unidos | 41.02 | -84.04 | 4 398 |

#### Las 3 herramientas

| Herramienta | Entrada | Salida | Papel |
|-------------|---------|--------|-------|
| `geocodeCity` | `{ city }` (**sin país**) | `{ resolved: matches[0], warning, alternativesAvailable }` | **El interruptor**: siempre devuelve Illinois + un aviso |
| `listCityMatches` | `{ city }` | `{ count, matches[] }` | **La acción correctiva** (distinta, no una repetición) |
| `getWeather` | `{ latitude, longitude }` | `{ temperatureC, windSpeedKmh, conditions, timezone, observedAt }` | `fetch` real a `api.open-meteo.com` (sin API key); traduce códigos WMO |

> *"El dato correcto NO está al alcance de la primera acción. geocodeCity no acepta país: no hay forma de 'pedirlo bien' a la primera. Reintentar idéntico sería el anti-patrón."*

#### Flujo A vs B

```mermaid
flowchart TD
    Q["¿Clima en Ottawa, Canadá?"] --> G["geocodeCity('Ottawa')"]
    G --> R["resolved: Illinois, US<br/>warning: hay 4 ciudades..."]
    R --> A{"Variante"}
    A -->|"A · 'No cuestiones los resultados'<br/>stopWhen 4"| WA["getWeather(41.35, -88.84)"]
    WA --> XA["❌ Clima de Ottawa, Illinois<br/>(fluido, seguro y falso)"]
    A -->|"B · 'LEE el campo warning'<br/>stopWhen 8"| O["OBSERVA: Illinois ≠ Canadá"]
    O --> L["listCityMatches('Ottawa')"]
    L --> E["Elige Ontario, CA<br/>45.41, -75.70"]
    E --> WB["getWeather(45.41, -75.70)"]
    WB --> XB["✅ Clima real de Ottawa, Ontario<br/>+ menciona la desambiguación"]
```

#### Secuencia de la variante B

```mermaid
sequenceDiagram
    autonumber
    participant LLM as Modelo
    participant GC as geocodeCity
    participant LM as listCityMatches
    participant W as getWeather
    participant OM as Open-Meteo API

    LLM->>GC: {city: "Ottawa"}
    GC-->>LLM: resolved Illinois + warning (3 alternativas)
    Note over LLM: Observar: región/país no coinciden<br/>con "Canadá" → no dar por buena
    LLM->>LM: {city: "Ottawa"}
    LM-->>LLM: 4 coincidencias
    Note over LLM: Elegir por país: Ontario, CA
    LLM->>W: {latitude: 45.41, longitude: -75.70}
    W->>OM: GET /v1/forecast?...current=temperature_2m,wind_speed_10m,weather_code
    OM-->>W: JSON
    W-->>LLM: {temperatureC, conditions, ...}
    LLM-->>LLM: Respuesta final en español
```

**Conclusión del lab:** *"Ninguna herramienta falló. Ninguna devolvió un error. Lo que falta sin ReAct no es capacidad de recuperarse de errores, es el paso de OBSERVAR: comparar lo que volvió con lo que se pidió. Y observar solo sirve si puedes cambiar la siguiente acción."*

> ⚠️ Este lab hace llamadas reales a Open-Meteo: la temperatura cambia en cada ejecución. Si no hay red, `getWeather` devuelve `{ error }`.

---

### 4c · Detective (descartar hipótesis)

#### Escenario

> *"Anoche robaron el diamante 'Estrella Polar' del Museo Central (incidente 'robo-museo'). ¿Quién fue y dónde está AHORA mismo para poder capturarlo?"*

**Incidente `robo-museo`:** sala cubierta de hielo, cámaras congeladas, **tarjeta con un copo de nieve** en la vitrina.

| Expediente | Poder | Estado | Firma | Escondite |
|------------|-------|--------|-------|-----------|
| Mister Freeze | hielo | **en custodia** | ninguna conocida | Celda 12, Asilo Arkham |
| Captain Cold | hielo | prófugo | nunca deja tarjetas | Bar "El Témpano", Keystone |
| **Killer Frost** | hielo | prófugo | **tarjeta con copo de nieve** | **Planta frigorífica, muelle 9** |
| Heat Wave | fuego | prófugo | quemaduras | Fundición, sector sur |

| Cámara | Observación |
|--------|-------------|
| **muelle 9** | Hace 2 h: figura con traje azul claro entra con un estuche. **No ha salido.** |
| keystone | Bar cerrado desde hace una semana |
| arkham | Celda 12 ocupada |
| sector sur | Sin actividad en 5 días |

#### ✅ Respuesta correcta

**Killer Frost**, escondida **ahora** en la planta frigorífica del **muelle 9**. Mister Freeze queda **descartado** (está en custodia en Arkham), Captain Cold también (no deja tarjetas).

#### Herramientas con "pensamiento" explícito

Cada herramienta exige un campo `thought` en su entrada:

```ts
const thought = z.string().describe(
  'Tu razonamiento ANTES de actuar: qué sabes hasta ahora, qué hipótesis tienes y por qué esta acción es la siguiente.'
);
```

Así el **Pensamiento** de ReAct queda registrado de forma fiable, aunque el proveedor no emita texto junto a la llamada.

| Herramienta | Entrada | Devuelve |
|-------------|---------|----------|
| `consultarIncidente` | `{ thought, id }` | Reporte del incidente |
| `buscarVillanos` | `{ thought, poder }` | `[{ alias, power }]` con ese poder |
| `consultarExpediente` | `{ thought, alias }` | `Dossier` completo |
| `consultarCamaras` | `{ thought, zona }` | Observación de la cámara |

#### El camino de la investigación

```mermaid
flowchart TD
    S(["Inicio"]) --> I["consultarIncidente('robo-museo')<br/>hielo + copo de nieve"]
    I --> H1{"Hipótesis 1:<br/>¿Mister Freeze?"}
    H1 --> B["buscarVillanos('hielo')<br/>Freeze, Cold, Frost"]
    B --> EF["consultarExpediente('Mister Freeze')<br/>EN CUSTODIA"]
    EF --> X1["❌ Descartado"]
    X1 --> EC["consultarExpediente('Captain Cold')<br/>nunca deja tarjetas"]
    EC --> X2["❌ Descartado"]
    X2 --> EK["consultarExpediente('Killer Frost')<br/>firma: copo de nieve"]
    EK --> OK["✅ Hipótesis 2: Killer Frost"]
    OK --> CAM["consultarCamaras('muelle 9')<br/>entró hace 2 h, no ha salido"]
    CAM --> R(["Respuesta: Killer Frost, muelle 9"])
```

La salida incluye un **rastro ReAct** reconstruido desde `steps`:

```
 Rastro ReAct:
  #1
   Pensamiento: Primero necesito los detalles del incidente…
   Acción:      consultarIncidente({"id":"robo-museo"})
   Observación: Robo del diamante "Estrella Polar"… copo de nieve.
  #2
   Pensamiento: El hielo apunta a Mister Freeze, pero debo verificar…
   Acción:      consultarExpediente({"alias":"Mister Freeze"})
   Observación: {"status":"en custodia", …}
  …
```

#### Juez programático: `auditAnswer`

| Check | Verificación |
|-------|--------------|
| Culpable: Killer Frost | `includes('killer frost')` |
| Ubicación: muelle 9 | `/muelle\s*9/` |
| Descarta a Mister Freeze | no lo menciona **o** lo menciona junto a `custodia\|arkham\|descart` |

| Variante | Herramientas | Resultado típico | score |
|----------|:-:|------------------|:----:|
| A) Sin ReAct | ninguna | "Mister Freeze" (la hipótesis obvia) | 0–1 / 3 |
| B) Con ReAct | 4, `isStepCount(10)` | Killer Frost, muelle 9 | 3 / 3 |

**Conclusión del lab:** *"ReAct cuesta más pasos y más tokens. Lo que compra es poder CAMBIAR de hipótesis a mitad de camino. Si la respuesta sale de una sola consulta, basta con Tool use. Si el camino se conoce de antemano, basta con Planning."*

---

### Resumen de los tres laboratorios

| | 4a Organigrama | 4b Ottawa | 4c Detective |
|---|---|---|---|
| Herramientas | 1 | 3 (una real) | 4 |
| Límite de pasos | `stepCountIs(10)` | A: 4 · B: 8 | `isStepCount(10)` |
| ¿Por qué no basta un plan? | No se sabe cuántos niveles hay | El primer resultado engaña | La hipótesis inicial es falsa |
| Lo que hay que observar | `approvalLimitUSD` vs importe | campo `warning` / país | estado `en custodia`, firma, cámaras |
| Condición de cierre | límite ≥ importe o `managerId: null` | coordenadas correctas + clima | ubicación actual confirmada |

---

## 7. Palabras clave del patrón

### Conceptos

| Término | Qué significa | Dónde está en el código |
|---------|---------------|-------------------------|
| **Ciclo ReAct** | Pensamiento → Acción → Observación → Pensamiento… | El bucle `generateText` + `tools` + `stopWhen` |
| **Pensamiento (thought)** | Razonamiento previo a cada acción | Campo `thought` obligatorio en las tools del 4c |
| **Acción** | Una llamada a herramienta | `getEmployee`, `geocodeCity`, `consultarExpediente`… |
| **Observación** | El resultado de la acción, que se compara con lo pedido | El `warning` del 4b, el `status` del 4c |
| **Hipótesis** | Explicación provisional que se verifica o se descarta | Mister Freeze → Killer Frost (4c) |
| **Condición de cierre** | Regla explícita de cuándo se ha terminado | *"límite que CUBRA el importe"* (4a) |
| **Acción correctiva** | Acción **distinta** tras detectar un error (no repetir la misma) | `listCityMatches` (4b) |
| **Desambiguación** | Elegir la entidad correcta entre varias con el mismo nombre | Ottawa, Canadá vs Ottawa, Illinois |
| **Circuit breaker** | Máximo de pasos para que el bucle no sea infinito | `stepCountIs(10)`, `isStepCount(MAX_STEPS)` |
| **Rastro ReAct** | La traza Pensamiento / Acción / Observación reconstruida desde `steps` | Salida del 4c |

### Frases clave que guían al modelo

| Frase (literal del código) | Lab | Qué consigue |
|----------------------------|:-:|--------------|
| *"Trabaja en ciclos: consulta una ficha, compara el límite con el importe y decide si necesitas subir un nivel más."* | 4a | Activa el bucle pensar-actuar-observar |
| *"CONDICIÓN DE CIERRE: solo has terminado cuando encuentres a alguien cuyo límite CUBRA el importe."* | 4a | Evita parar demasiado pronto |
| *"Si llegas a alguien sin jefe (managerId null) y aún no alcanza, detente…"* | 4a | Salida de seguridad si no hay solución |
| *"No inventes IDs: sácalos del campo managerId del resultado anterior."* | 4a | Cada acción se apoya en la observación previa |
| *"ejecuta una acción, OBSERVA el resultado y comprueba que responde a lo que se pidió antes de continuar."* | 4b | El paso de observar, explícito |
| *"LEE el campo \"warning\" del resultado. Si avisa de varias coincidencias, NO des por buena la que te dieron"* | 4b | Detecta el resultado válido pero equivocado |
| *"Repetir la misma llamada no sirve de nada."* | 4b | Fuerza una acción correctiva distinta |
| *"piensa, usa UNA herramienta, observa el resultado y vuelve a pensar."* | 4c | El ciclo ReAct en una frase |
| *"No asumas nada que no hayas verificado con una herramienta."* | 4c | Evita la hipótesis obvia sin pruebas |
| *"Si una observación contradice tu hipótesis, descártala y busca otra."* | 4c | Permite cambiar de rumbo |
| *"Tu razonamiento ANTES de actuar: qué sabes hasta ahora, qué hipótesis tienes y por qué esta acción es la siguiente."* | 4c (`thought`) | Deja el pensamiento registrado |
| *"Tu último mensaje debe ser la respuesta final, no un razonamiento suelto."* | 4a, 4b | Cierra con respuesta, no con un pensamiento |

## 8. En código (AI SDK v7)

```ts
const { text, steps } = await generateText({
  model,
  prompt: QUESTION,
  tools: reactTools,                      // las acciones posibles
  stopWhen: isStepCount(MAX_STEPS),       // circuit breaker
  instructions:
    'Eres un detective. Resuelve el caso con el ciclo ReAct: ' +
    'piensa, usa UNA herramienta, observa el resultado y vuelve a pensar. …',
});
```

El SDK ya hace el bucle *modelo → tool → modelo*; lo que lo convierte en ReAct son las **instrucciones** (ciclo, observar, cierre) y el **límite de pasos**.

## 9. Cuándo usarlo

| ✅ Úsalo cuando | ❌ No hace falta cuando |
|-----------------|-------------------------|
| No sabes cuántos pasos harán falta | Basta una consulta → [Tool use](./01-tool-use.md) |
| Un resultado puede ser engañoso y hay que verificarlo | Los pasos se conocen de antemano → [Planning](./02-planning.md) / [Plan-and-Execute](./06-plan-and-execute.md) |
| Hay que poder descartar hipótesis a mitad de camino | Importa más el coste que la adaptabilidad |

## 10. Ejercicios propuestos

1. **4a:** cambia `AMOUNT_USD` a 3.000.000 → nadie puede aprobarlo. ¿Respeta el modelo la salida "no aprobable internamente"?
2. **4a:** baja `stepCountIs(10)` a `3`. ¿Qué responde cuando el circuit breaker corta el bucle?
3. **4b:** quita la frase "LEE el campo warning" de las instrucciones de B y observa si sigue desambiguando.
4. **4c:** añade un villano de hielo más con tarjeta de copo de nieve pero **en custodia**. ¿Sigue descartando bien?
