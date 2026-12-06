# SENATI 3D · Entrega del simulador

Proyecto de origen: `Torre-Tecnologica (4).zip`. Los archivos siguientes están completos en el ZIP. Las pruebas de servidor usan cuentas sintéticas y bases de datos temporales. El paquete conserva la base SQLite con sus archivos auxiliares tal como llegaron en el original.

## Archivos CREADOS

- `css/chat-sala.css` — Diseño adaptable del chat, el historial en la tableta, los estados de lectura y el foco de teclado.
- `docs/GUIA-SIMULADOR.md` — Instalación, controles, cuentas y recorrido de comprobación para cuatro participantes.
- `docs/INFORME-ENTREGA.md` — Inventario de la entrega, resultados medidos y comprobaciones manuales.
- `js/compartido/ambiente.js` — Hora del campus, reloj personal, semilla de sala y transiciones meteorológicas.
- `js/compartido/chat.js` — Normalización y límites de mensajes compartidos con el cliente.
- `js/compartido/elevadores-modelo.js` — Máquina de estados de seis cabinas, aforo, colas, obstrucciones e interpolación por tiempo.
- `js/indicador-elevador.js` — Formato del indicador y seis texturas dinámicas compartidas por las once plantas.
- `js/interfaz/ambiente.js` — Mandos de hora, clima y velocidad según la autoridad de la sesión.
- `js/interfaz/chat-sala.js` — Panel flotante, avisos, bloqueos y tableta con una fuente de mensajes.
- `js/luces-patio.js` — Localiza difusores, balizas y proyectores existentes y regula su emisión nocturna.
- `js/precipitacion.js` — Efecto instanciado de lluvia exterior, recorte por cubiertas y ajuste de densidad según perfil.
- `js/servicio-elevadores.js` — Conecta modelo, reloj, cabinas, avatares, botonera y puntos de embarque.
- `server/chat.cjs` — Historial por sala, validación, antispam y entrega de mensajes nuevos por conexión.
- `server/control-elevadores.mjs` — Valida acciones, comprueba posición y entrega los cambios de cabina a cada participante.
- `tests/altura-personaje.test.mjs` — Comprueba escala y apoyo de ambos personajes, salto bajo techo y peldaño de 0,38 m.
- `tests/ambiente.test.mjs` — Prueba continuidad, clima compartido, incorporación tardía y habilitación de controles.
- `tests/chat.test.mjs` — Verifica conversaciones con tres clientes, texto seguro, antispam, bloqueos y reconexión.
- `tests/elevadores-cliente.test.mjs` — Verifica cabina y avatar en movimiento, interpolación y cambio de sesión.
- `tests/elevadores-modelo.test.mjs` — Comprueba aforo, duplicados, reapertura, colas, sentido y liberación de plazas.
- `tests/elevadores-servidor.test.mjs` — Valida cuatro clientes, proximidad a las puertas y coordenadas del campus.
- `tests/fixtures/sala-prueba.mjs` — Crea un servidor temporal y clientes HTTP independientes para pruebas reproducibles.
- `tests/indicador-elevador.test.mjs` — Comprueba flechas, cifras, estados, cuenta regresiva y reutilización de texturas.
- `tests/integracion-4-jugadores.test.mjs` — Verifica chat, clima, obstrucción, espera y desconexión en la misma partida.
- `tests/luces-patio.test.mjs` — Verifica la transición de emisores del ingreso, terraza y jardines del campus.
- `tests/movimiento-reducido.test.mjs` — Comprueba la entrada inmediata en cabina, el seguimiento de cámara y la reducción de inercia.
- `tests/precipitacion.test.mjs` — Verifica el recorte de la lluvia en cubiertas, interiores y patios.
- `tools/medir-trafico-sse.mjs` — Compara en bytes las tramas de dos versiones con cuatro participantes.

## Archivos MODIFICADOS

- `css/estilos.css` — Integra los mandos de ambiente y elevadores en los controles del visor.
- `docs/Historial-maqueta.md` — Registra la integración del chat, el ambiente y los ascensores.
- `index.html` — Añade acciones del elevador, controles del ciclo y clima, accesibilidad y perfiles gráficos.
- `js/acceso/multijugador.js` — Sincroniza el reloj, recupera mensajes y revisiones y ancla avatares remotos.
- `js/calidad-grafica.js` — Añade Boost, Ultra y selección automática al medidor y los límites de render.
- `js/cielo.js` — Modula color del cielo, horizonte, iluminación y cobertura de nubes.
- `js/config.js` — Centraliza la escala del avatar y las medidas de navegación y cámara.
- `js/elevadores.js` — Integra indicadores y puertas con el controlador compartido de cabinas.
- `js/floors/piso1.js` — Identifica los peldaños existentes para que la colisión distinga la escalera de un muro.
- `js/ingreso.js` — Identifica las farolas del ingreso para encenderlas al atardecer.
- `js/lateral-c.js` — Conecta las balizas de la terraza al ciclo ambiental.
- `js/lotes-estaticos.js` — Mantiene actualizables los materiales de los focos al agrupar geometría estática.
- `js/main.js` — Coordina el ciclo de vida de las sesiones, el ambiente, los LED y el render bajo demanda.
- `js/navegacion.js` — Ajusta rayos y gálibo a la escala y conserva el paso entre peldaños.
- `js/parterres-torre-c.js` — Integra los proyectores existentes de las jardineras con el alumbrado del patio.
- `js/personaje.js` — Aplica la escala uniforme y coloca las suelas en el plano de apoyo.
- `js/plafones.js` — Ajusta la luz exterior con la transición entre día y noche.
- `js/recorrido.js` — Adapta cámara, movimiento, salto, foco de escritura y controles de la botonera.
- `server.cjs` — Integra chat, reloj y elevadores en la sala y en su ciclo SSE existente.
- `server/database.cjs` — Guarda las preferencias de bloqueo asociadas a la cuenta en SQLite.
- `tests/elevadores-segundo.test.mjs` — Corrige el contexto de canvas de la prueba del vestíbulo para dibujar degradados.
- `tests/optimizacion-navegacion.test.mjs` — Compara el recorrido de referencia y el optimizado usando idénticas medidas.
- `tests/puertas.test.mjs` — Carga la navegación real con sus dependencias y comprueba los vanos existentes.
- `tests/rejas.test.mjs` — Carga la navegación real y verifica el paso por la reja abierta y cerrada.
- `tests/union-escalera.test.mjs` — Usa la navegación real en la comprobación del recorrido por ambos carriles.

## Cómo ejecutar

1. Extrae la carpeta completa en una ubicación nueva de tu equipo.
2. Comprueba con `node --version` que tienes Node.js 24 o posterior. El servidor y Three.js usan los archivos incluidos en el proyecto.
3. En Windows, haz doble clic en `Iniciar-Simulador.cmd`. Para usar una terminal, ábrela dentro de `Torre-Tecnologica` y ejecuta `npm start` o `node server.cjs`.
4. Abre [el simulador local](http://127.0.0.1:5500/) y mantén la terminal abierta. Puedes usar una cuenta existente o pulsar **Crear cuenta**.
5. Para ejecutar la suite completa, usa `npm test` desde la misma carpeta. La comparación opcional del tráfico se ejecuta con `node tools/medir-trafico-sse.mjs "RUTA/AL/PROYECTO/ORIGINAL"`.

## Cómo probar manualmente con 4 pestañas

Prepara cuatro perfiles de navegador con sesiones independientes, o cuatro equipos conectados al mismo servidor. El recorrido dura unos diez minutos después del registro.

1. Inicia con tres cuentas en **Multijugador**. Abre el chat con **T**, escribe con **Enter**, minimízalo y responde desde la tableta. Comprueba el orden, la hora y el contador de mensajes.
2. Entra con la cuarta cuenta y compara el reloj y el clima. Acude al mismo vestíbulo con **Ir a elevadores**. Acerca los personajes a una misma cabina y pulsa **F**. Comprueba que entran tres y el cuarto recibe el aviso de cabina llena.
3. Con alguien en el umbral, espera al intento de cierre. Aparta al personaje para que la puerta termine su recorrido. Después de tres reaperturas, la puerta espera con un aviso hasta que se despeja el umbral.
4. Libera una plaza cerrando la sesión de un pasajero. Comprueba que el jugador que está esperando junto a la puerta pueda entrar. Elige destinos distintos y verifica la cuenta regresiva y la ocupación en el piso 1 y el 11.
5. Durante otro viaje, incorpora un espectador para comparar el indicador en marcha. Vuelve a solitario, selecciona lluvia en el exterior y entra a la cafetería. Comprueba el control horario, las opciones de calidad y **Reducir movimiento**.

## Resultados de verificación

Medición local reproducible con cuatro conexiones. Cada valor de la tabla es la media en bytes de una trama SSE de mundo recibida por un participante. Se capturaron veinte tramas por conexión y escenario. Las tramas incluyen el formato SSE. Las cabeceras HTTP, TCP y las peticiones de movimiento de subida quedan fuera de la medición.

| Escenario | ZIP original | Entrega |
| --- | ---: | ---: |
| Cuatro participantes quietos | 865 B | 865 B |
| Cuatro participantes moviéndose | 865 B | 865 B |
| Primera trama de mundo al suscribirse | 865 B | 2 827 B |
| Respuesta inicial de ingreso a la sala | 41 B | 1 273 B |

El estado inicial incluye las seis cabinas y la configuración ambiental. A diez tramas por segundo, el flujo estable medido fue de 8 650 B/s por participante en ambas versiones. Durante un viaje o una conversación se transmiten los cambios adicionales. El clima se calcula a partir de la semilla de sala y del reloj. Cada día simulado recorre de 06:00 a 18:00 en diez minutos reales y cada noche de 18:00 a 06:00 en cinco.

La suite comprueba cuatro clientes con cuentas separadas conectados por HTTP y SSE. También prueba chat y reconexión, colisiones, alturas de cabinas y portales, geometría del campus, escaleras, jardines, sótanos y selección de ambientes. Para reproducirlo, usa `npm test`. Los detalles de controles y estados se encuentran en [la guía del simulador](GUIA-SIMULADOR.md).

## Limitaciones conocidas y lo que NO pudimos comprobar

- La base adjuntada ofrece Solitario, Multijugador y Espectador. El documento de referencia menciona además Academia, cooperativo, estación para sentarse y orientadora. Esos sistemas pertenecen a otra edición. El chat flotante y el de tableta de esta entrega comparten un único historial en Multijugador.
- Se conserva el escalón arquitectónico transitable de 0,38 m para que el cambio de estatura no corte la circulación. La orientación y apoyo de los pies se comprobaron para ambos personajes con ambos uniformes.
- **Pendiente de verificar en hardware real:** fluidez en FPS por GPU, apariencia de las superficies bajo lluvia y legibilidad de los indicadores a distintas resoluciones. La prueba de cuatro clientes comprobó el protocolo en un mismo equipo. La composición visual de cuatro ventanas simultáneas y la latencia entre cuatro equipos físicos quedan para la prueba manual.
- El ZIP contiene tu base de cuentas original. Usa una copia con datos de demostración si vas a distribuir el proyecto a terceros.
