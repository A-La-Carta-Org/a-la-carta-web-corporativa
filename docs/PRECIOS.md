# Precios: tarifa de lanzamiento

**Estado**: tarifa cerrada el 29-12-2026 (INF-1308). Sustituye a la oferta del piloto (49/99/159 €,
INF-969). Las cifras viven en `src/data/pricing.ts`, la cuenta del configurador en
`src/lib/quote.ts`, y la API factura lo mismo con la tarifa `lanzamiento`
(`entremesas/api/src/comun/licencias/modulos.ts`).

## 1. La tarifa (sin IVA, por local y mes)

| Plan | Precio | Qué lleva | Dispositivos |
| --- | --- | --- | --- |
| Esencial | 29 € | TPV, comandero, pantalla de cocina, carta QR de consulta, backoffice, informes y cierre | 4 por local, los que sean |
| Completo | 59 € | Esencial + reservas, pedidos online y en mesa, clientes, almacén y escandallos | sin límite |
| Total (en camino) | 99 € | Completo + Equipo y RRHH, app propia, llamadas con IA (200 min) y ERP (1 empresa) | sin límite |
| Grupos | a medida, desde 3 locales | Completo + Equipo y RRHH en cada local, carta maestra, roles centrales, gestor de cuenta | sin límite |

| Módulo suelto sobre el Esencial | Precio |
| --- | --- |
| Reservas | 15 € |
| Pedidos online y en mesa | 19 € |
| Clientes y fidelización | 9 € |
| Almacén y escandallos | 15 € |

Esencial con los cuatro: 87 €. El Completo sale a cuenta desde el segundo o tercer módulo.

| Complemento | Precio | Estado | Sin plan |
| --- | --- | --- | --- |
| Equipo y RRHH | 19 € por local hasta 20 personas; +1 € por persona más | disponible | sí |
| Web y presencia en Google | 15 €/mes + 290 € de alta | disponible | sí |
| App propia | 15 € (previsto) | en camino | no |
| Llamadas con IA | 39 € con 200 minutos (previsto) | en camino | no |
| ERP | 29 € por empresa (previsto) | en camino | sí, cuando esté |

Servicios: puesta en marcha remota incluida; formación presencial desde 290 € más desplazamiento;
migración a medida. Hardware y placas QR, en la propuesta hasta cerrar proveedor.

Condiciones: 14 días de prueba sin tarjeta, sin permanencia, 0 % de comisión, usuarios sin límite,
sin coste por dispositivo y **precio garantizado 24 meses** desde el alta. Los 20 locales
fundadores lo mantienen mientras sigan con la suscripción.

## 2. Por qué estas cifras

- **29 € de entrada.** Por debajo de Ágora (34 € con 1 dispositivo) y Last.app (50 € más 500 € de
  alta), y por encima de los TPV gratis que viven de la comisión. Con comandero y cocina dentro, que
  es lo que casi todos cobran aparte, el plan sirve para trabajar desde el primer día.
- **59 € para el Completo.** Lo equivalente cuesta 95-175 € en Last.app, 141-169 € en Qamarero y
  79 € en Mesero. Es el que se recomienda.
- **99 € para el Total**, frente a 161 € por separado. Se enseña y no se vende: tres de sus piezas
  están en camino.
- **Llamadas con IA sube de 29 a 39 €**: el mercado con 200 minutos está en 49-99 € y el minuto
  tiene coste real. Antes de abrir la venta hay que revisar el margen con el proveedor de voz.
- **Equipo y RRHH a 19 €** hasta 20 personas: Sesame cobra 4,75 € por persona con un mínimo de 15.
- **Sin pago anual.** La API factura mes a mes; se quita de la web en lugar de prometer algo que no
  se puede cobrar.
- **Sin precio por dispositivo.** La API tampoco lo cobra, y contar aparatos genera rechazo. El
  límite de 4 del Esencial es lo que separa un bar de un restaurante con varias zonas.

**Sin comprobar**: el coste real por local (servidores, soporte, pasarela). No hay clientes todavía;
se revisa con los primeros locales fundadores. Si hay que subir, se crea otra tarifa: las altas
hechas conservan la suya 24 meses.

## 3. Mercado (precios públicos consultados el 29-12-2026, sin IVA)

| Quién | Precio | Fuente |
| --- | --- | --- |
| Qamarero | Basic 99 anual/119 mensual; Growth, Delivery y Control 141/169; Dúo 166/199; Total 208 anual | <https://qamarero.com/precio/> |
| Last.app | 50/95/175 € + 500 € de alta; cocina 35; tienda hasta 40 y QR hasta 25, más 4 % + 0,20 € por venta | <https://last.app/precios> |
| Ágora | 34 (1 dispositivo), 62 (4), 90 (8); Bookings 64/82 | <https://www.agorapos.com/pricing/> |
| Camarero10 | 39,90/49,90/89,90 + 275-600 € de alta; cocina 24; reservas 59,90 | <https://www.camarero10.com/> |
| Mesero | 19/39/79/149, sin alta | <https://mesero-tpv.es/comparativa-tpv> |
| Square | 0/59 + comisión; cocina 15 por dispositivo; stock 89 | <https://squareup.com/es/es/point-of-sale/restaurants/pricing> |
| haddock | 149/198/248/299 | <https://www.haddock.app/precios> |
| tSpoonLab | 110/250 | <https://www.tspoonlab.com/precios/> |
| Sesame | 4,75 por empleado, mínimo 15 | <https://www.sesamehr.es/precios/> |
| Turnozo | 1,99 por persona | <https://turnozo.com/es/blog/cuanto-cuesta-software-control-horario> |
| fonio (voz) | 119 mensual/99 anual con 1.000 min | <https://www.fonio.ai/es/precios/> |
| Flipdish | 49-79 anual, 69-99 mensual | <https://www.flipdish.com/es/precios> |
| Recafy (carta QR) | 0/12,99/25,98; pedir desde la mesa, en el de 25,98 | <https://www.recafy.com/precios/> |
| Eat App (reservas) | 0/99/199/389 $ | <https://restaurant.eatapp.co/pricing> |

No publican precio o no se pudo leer: TheFork, Gstock, CoverManager, Revo, SumUp, Zenchef. Más
detalle y consultas anteriores en `investigacion/`.

## 4. Ejemplos de cuenta

| Caso | Cálculo | Total/mes |
| --- | --- | --- |
| Bar con 1 TPV, 2 comanderos y cocina | Esencial | 29 € |
| Cafetería con puntos | Esencial + Clientes | 38 € |
| Take away con tienda propia | Esencial + Pedidos online | 48 € |
| Restaurante con 5 o más dispositivos | Completo | 59 € |
| Restaurante con reservas, almacén y 15 personas | Completo + Equipo y RRHH | 78 € |
| Solo fichaje para 12 personas, con su TPV | Equipo y RRHH sin plan | 19 € |

La lógica se comprueba en `scripts/check-quote.mjs` (`npm run check:quote`).

## 5. Cómo se cambia un precio

1. Tarifa nueva en la API (las usadas no se editan) y `TARIFA_VIGENTE`.
2. `src/data/pricing.ts` en la web y, si cambia la lógica, `src/lib/quote.ts`.
3. Cuando una pieza deja de estar en camino: `status` en `solutions.ts`, `available` en
   `pricing.ts` y `EN_CAMINO` en la API. `check:quote` falla si web y catálogo no coinciden.

**Solo en propuesta**: descuento por volumen de Grupos, migración, hardware y acuerdos de servicio.
