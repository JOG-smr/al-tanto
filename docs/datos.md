# Formato de los datos

Fechas con hora en ISO 8601 con zona. Fechas sin hora, `AAAA-MM-DD`: valen hasta las 23:59 de ese día en Madrid. Los campos sin valor van a `null`, no se omiten.

Temas, siempre en este orden: `ofertas`, `ia`, `repos`, `informatica`, `geopolitica`, `leyes`, `economia`, `precios`, `sucesos`, `otros`.

## `datos/informes/AAAA-MM-DD.json` (a mano, cada noche)

```json
{
  "fecha": "2026-12-22",
  "generado": "2026-12-23T00:12:00+01:00",
  "completo": true,
  "resumen": "Una o dos frases con lo más importante del día.",
  "noticias": [
    {
      "id": "la-dgt-sufre-un-ciberataque-y-cae",
      "tema": "informatica",
      "titulo": "La DGT sufre un ciberataque y cae miDGT",
      "enlace": "https://…",
      "resumen": "Qué ha pasado, en 2 a 4 frases.",
      "importancia": "critica | alta | media | informativa",
      "para_ti": "¿Te afecta? ¿Puedes hacerlo ya? En 1 a 3 frases.",
      "ya": "si | condiciones | no | null",
      "fiabilidad": "oficial | alta | media | baja",
      "tipo_fuente": "oficial | periodico | redes",
      "fuente": "Ministerio del Interior y Xataka",
      "caduca": "2026-12-25T08:59:00+01:00 | 2026-12-25 | null"
    }
  ]
}
```

`completo: false` es un informe provisional que se termina a las 00:00. Las noticias ya vienen en el orden en que se muestran.

## `datos/avisos.json` (a mano, cuando hay uno)

```json
{ "avisos": [ { "id": "2026-12-22-1345", "fecha": "2026-12-22T13:45:00+01:00", "hasta": "2026-12-23T23:59:00+01:00",
  "titulo": "…", "texto": "Qué pasa, en una o dos frases.", "que_hacer": "Qué hacer y hasta cuándo.",
  "fiabilidad": "oficial", "fuente": "AESAN", "enlace": "https://…" } ] }
```

Del más nuevo al más antiguo. Un aviso está activo si ahora está entre `fecha` y `hasta`.

## `datos/precios.json` (historial, un punto por día y serie)

```json
{ "series": [ { "id": "gasolina95", "nombre": "Gasolina 95", "unidad": "€/l", "decimales": 3,
  "fuente": "Ministerio para la Transición Ecológica", "enlace": "https://…", "nota": null,
  "puntos": [["2026-12-21", 1.432], ["2026-12-22", 1.433]] } ] }
```

Series: `euro` ($, 4), `gasolina95` y `diesel` (€/l, 3), `luz` (€/kWh, 4), `ram_ddr5_32` (€, 0), `chip_ddr5` y `chip_ddr4` ($, 2), `cobre` y `aluminio` (€/t, 0), `oro` (€/onza, 0). Automáticas: `euro`, `gasolina95`, `diesel` y `luz`. El resto las escribe el informe de la noche.

## Lo que genera GitHub cada hora (no se guarda en git)

`indice.json` (de `construir.mjs`):

```json
{ "generado": "…", "dias": [ { "fecha": "2026-12-22", "total": 52, "criticas": 5, "resumen": "…", "completo": false, "temas": { "ofertas": 12 } } ],
  "plazos": [ { "dia": "2026-12-22", "id": "…", "titulo": "…", "enlace": "https://…", "tema": "ofertas", "caduca": "…" } ] }
```

`dias`, del más nuevo al más antiguo. `plazos`: noticias con `caduca` futura de los informes de los últimos 60 días, sin repetir enlace (gana el informe más nuevo), de lo que antes caduca a lo que más tarda.

`busqueda.json` (de `construir.mjs`): `[ { "dia": "2026-12-22", "id": "…", "tema": "ia", "titulo": "…", "texto": "resumen recortado a 200 letras" } ]`.

`directo.json` (de `recoger.mjs`):

```json
{ "actualizado": "2026-12-22T13:17:05Z",
  "noticias": [ { "id": "9f2c1a", "titulo": "…", "enlace": "https://…", "medio": "Xataka", "tipo": "periodico", "tema": "informatica",
    "fecha": "2026-12-22T12:50:00Z", "idioma": "es", "detalle": null, "caduca": null,
    "tambien": [ { "medio": "El País", "enlace": "https://…" } ] } ] }
```

`detalle`: dato corto que da la propia API, como "Ahora 14,99 €, antes 59,99 €" o "3.200 estrellas, Python, licencia MIT". `tambien`: otros medios que cuentan lo mismo.

`luz.json`: `{ "hoy": { "fecha": "2026-12-22", "horas": [ { "hora": 0, "precio": 0.1512 } ] }, "manana": null }` en €/kWh (PVPC). `manana` tiene la misma forma cuando ya se conoce (hacia las 20:30).

`fuentes.json`: `{ "actualizado": "…", "fuentes": [ { "id": "xataka", "nombre": "Xataka", "tipo": "periodico", "tema": "informatica", "web": "https://www.xataka.com", "ok": true, "titulares": 14, "ms": 512, "error": null } ] }`.

