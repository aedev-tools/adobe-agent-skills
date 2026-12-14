

# Adobe Suite Skills

Habilidades para agentes de IA destinadas a herramientas creativas. Comienza con la automatización de After Effects: describe lo que necesitas en lenguaje natural y Claude Code (u otros agentes) generará y ejecutará el código por ti.

Desarrollado por [aedev.tools](https://aedev.tools)

![Demo de Habilidades para AE](assets/demo.gif)

```bash
npx skills add aedev-tools/adobe-agent-skills
```

---

## Qué hace

- **Lee tu proyecto** — comprende tus composiciones, capas, propiedades, fotogramas clave y expresiones
- **Genera y ejecuta ExtendScript** — describes lo que quieres y escribe y ejecuta el código
- **Cubre todo el flujo de trabajo de AE** — capas, fotogramas clave, expresiones, efectos, composiciones, activos y renderizado
- **Siempre deshacible** — cada acción se envuelve en un grupo de deshacer, Cmd+Z siempre funciona

## Ejemplos de prompts

```
"Anima las filas de la tabla una por una con un deslizamiento hacia arriba y desvanecimiento, escalonadas con un retraso de 0,12s"
```

```
"Agrega una sombra proyectada a cada capa de texto en esta composición y establece el modo de fusión de todas en Multiply"
```

```
"Crea un tercer inferior con una barra de fondo, texto y un acento de línea — anímalo deslizándose desde la izquierda"
```

```
"Encuentra todos los metrajes faltantes en este proyecto y dime qué composiciones se ven afectadas"
```

```
"Precompón todas las capas de iconos en una sola composición y haz que se repitan en bucle"
```

```
"Agrega controles de expresión a este nulo para poder controlar todos los colores de texto desde un solo lugar"
```

## Configuración

1. **Instala la habilidad:**

   ```bash
   npx skills add aedev-tools/adobe-agent-skills
   ```

2. **Habilita la scripting en After Effects:**

   Preferencias > Scripting & Expressiones > **"Permitir que los scripts escriban archivos y accedan a la red"**

3. **Comienza a usar prompts.** Abre tu proyecto de AE, abre tu agente de código y describe lo que necesitas.

## Requisitos

- Adobe After Effects (cualquier versión reciente)
- macOS (el soporte para Windows llegará pronto)
- Un agente de codificación que soporte [Agent Skills](https://agentskills.io) (Claude Code, Cursor, etc.)

## Qué incluye

La habilidad incluye conocimiento específico y herramientas que abarcan toda la API de scripting de After Effects:

| Dominio | Cobertura |
|---|---|
| Capas | Crear, eliminar, duplicar, reordenar, establecer padre, configurar |
| Fotogramas clave y animación | Establecer fotogramas clave, suavizado, interpolación, control temporal/espacial |
| Expresiones | Escribir, enlazar y depurar expresiones |
| Efectos | Agregar y configurar efectos por matchName |
| Composiciones | Crear, precomponer, anidar, configurar |
| Activos y metrajes | Importar, reemplazar y organizar metrajes |
| Renderizado | Cola de renderizado, módulos de salida, exportación |
| Operaciones por lotes | Modificaciones masivas en capas y composiciones |

**34 scripts integrados** que manejan tareas comunes sin generar código:

| Script | Qué hace |
|---|---|
| Recortar composición al contenido | Ajustar la duración de la composición al contenido de la capa |
| Nulos desde capas | Crear nulos controladores, auto-asignar padres |
| Ajustar a composición | Escalar capas para encajar/llenar/estirar en la composición |
| Etiquetar capas | Establecer colores de etiquetas por lotes según tipo o nombre |
| Establecer modo de fusión | Configurar modo de fusión en capas seleccionadas |
| Dividir capa | Dividir capas en la posición del playhead |
| Escalonar capas | Desfase temporal entre capas |
| Renombrar por lotes | Renombrar masivamente capas, composiciones o elementos |
| Presets de suavizado | Aplicar suavizado suave, rápido o con rebote |
| Precomponer inteligente | Precomponer con duración recortada automáticamente |
| Duplicador exacto de composiciones | Clonar profundamente composiciones con subcomposiciones independientes |
| …y 23 más | Puntos de anclaje, expresiones, fuentes, renderizado, limpieza, etc. |

Además, incluye scripts de consulta que leen el estado de tu proyecto sin robar el foco — desde un resumen ligero hasta propiedades individuales de capas — para que el agente solo cargue el contexto que necesita.

## Comentarios e incidencias

¿Encontraste un error? ¿Tienes una solicitud de función o una idea?
[Abre una incidencia](https://github.com/aedev-tools/adobe-agent-skills/issues) — construyamos esto juntos.

## Historial de estrellas

[![Gráfico de historial de estrellas](https://api.star-history.com/svg?repos=aedev-tools/adobe-agent-skills&type=date&legend=top-left)](https://www.star-history.com/)

## Licencia

Apache 2.0 — consulta [LICENSE](LICENSE) para más detalles.

---

**Desarrollado por [aedev.tools](https://aedev.tools)**
