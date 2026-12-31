# Diseño de la web

**La guía es común a toda la plataforma y manda sobre este documento:**
[`docs/DISENO.md` de `entremesas`](https://github.com/A-La-Carta-Org/entremesas/blob/main/docs/DISENO.md)
(versión 3.0.0): colores, letra, radios, tono y marca. Aquí solo está lo propio de la web.
`docs/auditoria/14-identidad-visual.md` queda como historia: describe la identidad anterior.

## 1. De dónde sale cada cosa

- `src/styles/tokens.css` repite los valores de `entremesas/docs/diseno/tokens.css`. Si la guía
  cambia, se cambia allí primero.
- Letra: Funnel Display en titulares (peso 500) y Funnel Sans en el resto, en `public/fonts`, sin
  peticiones a terceros.
- Marca: `src/components/ui/Logo.astro` y `npm run build:brand` (favicon, iconos, Open Graph).
- Fotos: `src/assets/fotos` y `src/data/fotos.ts`. Solo entran las que se pueden usar en una web
  comercial sin citar autoría (hoy, todas de Unsplash). Se pintan con `<Foto>`, que las optimiza.
  Las miniaturas de las demos están en `src/assets/platos`.
- PDF de tarifas y comparativa: `npm run build:pdf -- <carpeta>`, con los precios de `pricing.ts`.

## 2. Lo que se decide en cada página

1. **Fotos reales y piezas del producto**, juntas. Es lo que da carácter; el resto es blanco, gris
   y tinta.
2. **Un botón coral por vista.** El de la cabecera va en tinta (`.is-ink`).
3. **El color dice algo**: verde, plato listo; ocre, algo espera o está en camino; coral, la acción
   principal. La luz coral (`--glow`) aparece una vez y del tamaño de una foto.
4. **Sin antetítulos** encima de cada sección, sin mayúsculas, sin palabras en cursiva de color y
   sin flechas añadidas a botones o enlaces.
5. **Las secciones no empiezan todas igual**: cabecera a la izquierda, partida (`align="split"`) o
   dentro de una rejilla con foto.
6. **Lo que no existe se dice.** Si un producto está en camino lleva su etiqueta y no suma en el
   precio. Antes de prometer algo, se comprueba en el código de la API.

## 3. Piezas

| Pieza                        | Uso                                                             |
| ---------------------------- | --------------------------------------------------------------- |
| `.btn` + `.is-primary`       | La acción principal; también `.is-ink`, `.is-secondary`, `.is-lg` |
| `.link-arrow`                | Enlace secundario subrayado (conserva el nombre, sin flecha)    |
| `.chip.is-status`            | «En camino», en ocre                                            |
| `.card`, `.column`           | Un objeto; varias cosas en paralelo con filete arriba           |
| `SectionHeader`              | Título y texto; `left`, `center` o `split`                      |
| `PageHero`                   | Cabecera de página: `split`, `compact` o `center`               |
| `CtaBand`                    | Cierre de página, con foto y tres salidas                       |

**Estilos entre componentes:** un `<style>` con ámbito no alcanza el HTML que pinta un componente
hijo (`Icon`, `Mockup`, `DeviceFrame`…) aunque se le pase `class`. Usar
`.padre :global(.clase)` y, si compite con los estilos del hijo, subir especificidad
(`:global(.device.clase)`).

## 4. Movimiento e interacción (`src/styles/motion.css`, `src/scripts/`)

Todo lo que se toca responde con suavidad y con las mismas curvas (`--ease` quint de salida,
`--ease-in-out`) y tiempos (`--dur-fast` 160, `--dur` 260, `--dur-slow` 520, `--dur-press` 90 ms).

- **Interacción**: transiciones por defecto en controles (con `:where`, especificidad 0), subrayado
  de enlaces en fundido, botones que ceden al pulsar (`scale: 0.97`), anillo de foco que se asienta.
- **Acordeones**: cualquier `<details>` anima su altura (`smooth-details.ts`), respetando los
  grupos exclusivos (`name`). `data-instant` lo desactiva en uno concreto.
- **Menús**: megamenú con fundido, escala mínima y columnas escalonadas; menú móvil con apertura
  y cierre animados.
- **Scroll suave**: Lenis (`smooth-scroll.ts`) con rueda y trackpad; el táctil sigue nativo. Los
  anclajes respetan `scroll-padding-top`. `data-lenis-prevent` para contenedores con scroll propio.
- **Cursor**: círculo blanco con `mix-blend-mode: difference` pegado al puntero (`cursor.ts`), que
  se encoge sobre lo que se puede pulsar y desaparece en campos de texto. Se mueve con la propiedad
  `translate` (nunca `transform`, que `scale` desplazaría). Solo con ratón.
- **Entre páginas**: View Transitions entre documentos (fundido; la cabecera no parpadea).
- **Islas Vue**: `<Transition name="t-fade | t-rise | t-step | t-pop | t-collapse">`,
  `<TransitionGroup name="t-list">`, `.t-flash` y `useTweened` (`src/lib/tween.ts`) para cifras.
- **Reducir movimiento**: sin cursor, sin Lenis, sin animación de acordeones; duraciones a cero.

## 5. Las maquetas del producto

Son HTML y CSS (`src/components/mockups`), no imágenes, y **se parecen a las aplicaciones de
verdad**: si una pantalla cambia en el producto, se cambia aquí.

- TPV, comandero y cocina llevan barra superior (`MkTop`); el backoffice, menú lateral (`MkSide`).
- Tinta para lo seleccionado, coral para la acción principal (`.mk-btn.is-main`) y las cantidades
  por enviar, y color de estado solo cuando una mesa o un plato pide atención.
- Los platos llevan su foto cuando la hay; si no, se quedan sin ella.
- Modo noche: se envuelve la maqueta en un contenedor que redefine `--white`, `--gray-*`, `--black`
  y los estados (ver `.home-why__night` en `index.astro`).
- `Mockup` elige la maqueta y su marco (ventana o móvil). Las islas de demo usan las mismas clases.

## 6. Accesibilidad

- Contraste AA en todo el texto. El coral 450 y el gris 400 no llegan: solo en iconos, filetes y
  puntos. El texto coral va en 500 o 600; sobre negro, en 400.
- Foco visible de 2 px con separación de 3 px.
- Menús con teclado (`aria-expanded`, cierre con Escape), acordeones nativos (`<details>`),
  formularios con etiquetas y errores asociados.
- Enlace «Saltar al contenido», `lang="es"`, jerarquía de encabezados y `prefers-reduced-motion`.
- La foto que solo adorna va con `alt` vacío.

## 7. Lo que no se hace

- Bloques grandes de coral, ni color puesto por adornar.
- Logotipos o colores de otras marcas, blobs, degradados de plantilla.
- Bordes de más de 16 px, salvo el marco de un móvil. Píldoras solo en interruptores y puntos.
- Testimonios, cifras de clientes o logotipos que no existan.
