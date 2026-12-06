# Guía del simulador SENATI

## Abrir el campus

1. Extrae el ZIP completo en una carpeta en la que puedas guardar archivos.
2. En Windows abre **Iniciar-Simulador.cmd**. Requiere Node.js 24 o posterior. También puedes abrir una terminal en la carpeta de `server.cjs` y ejecutar `node server.cjs`.
3. Mantén abierta la terminal y entra en [Abrir el campus local](http://127.0.0.1:5500/).
4. Pulsa **Crear cuenta**, completa el formulario, elige tu personaje y entra en el modo deseado. En los siguientes accesos podrás usar la misma cuenta y recuperar tu elección. El servidor guarda los usuarios en `.data/campus.sqlite`. Conserva esa carpeta al actualizar tu copia.
5. Usa **Cambiar modo** para volver a la selección o **Cerrar sesión** para regresar al acceso.

Para jugar desde varios equipos de la misma red, en el equipo anfitrión ejecuta en PowerShell las dos líneas siguientes desde la carpeta del proyecto. Cada participante debe abrir la dirección IP local del anfitrión en el puerto 5500. Por ejemplo, si la IP de ese equipo es 192.168.1.20, la dirección será `http://192.168.1.20:5500/`. Si Windows solicita permiso de red para Node, selecciona la red privada en la que se realiza la prueba.

```powershell
$env:HOST = '0.0.0.0'
node server.cjs
```

## Recorrer y observar

En **Solitario** recorres el campus con tu personaje. En **Multijugador** compartes la sala, las cabinas, el reloj y el clima con quienes se conecten al mismo servidor. En **Espectador** puedes observar el modelo con la cámara libre. La rueda acerca o aleja, arrastrar gira la vista y arrastrar con el botón derecho la desplaza.

| Acción en el recorrido | Control |
| --- | --- |
| Caminar | W, A, S, D o flechas |
| Correr | Mantener Mayús mientras caminas |
| Saltar | Espacio |
| Saludar | E |
| Usar el elevador cercano | F |
| Salir del recorrido | Esc |
| Ir al vestíbulo de elevadores | Botón **Ir a elevadores** |
| Abrir el chat multijugador | T o el botón de chat |

También puedes usar los botones de dirección y acción en pantalla. Para inspeccionar un salón, selecciona su torre y su piso en el visor y pulsa el ambiente. La escala del personaje se redujo un 10 %. Puedes apreciar la proporción al detenerte junto al marco de una puerta y comparar la altura con la de otro jugador. La cámara de seguimiento acompaña la nueva altura.

## Chat de la partida

Pulsa **T**, escribe y pulsa **Enter** para enviar. **Mayús + Enter** inserta otra línea. Cada mensaje admite hasta 220 caracteres. Mientras estás escribiendo, las teclas de movimiento actúan sobre el texto. **Minimizar** te devuelve al recorrido y muestra el contador de mensajes pendientes. **Tableta** abre la misma conversación en una vista más amplia. Puedes alternar entre ambas sin volver a enviar mensajes.

Cada mensaje muestra su autor y la hora. El botón **Silenciar** junto al nombre de otra persona oculta sus mensajes para tu cuenta. Puedes volver a escucharlo desde **Jugadores silenciados**. Si aparece un aviso por repetir mensajes o enviarlos demasiado rápido, espera el tiempo indicado antes de volver a enviar.

## Viajar en un elevador

1. Usa **Ir a elevadores** o camina al vestíbulo de la Torre B. Acércate a la puerta de la cabina que quieras usar y pulsa **F**.
2. Observa el panel exterior. Indica piso, dirección, estado y ocupación. Una llamada pendiente se atiende al llegar el turno de esa parada. Cada una de las seis cabinas tiene espacio para tres jugadores.
3. Al entrar, elige tu destino en el panel interior. Los pisos del 1 al 11 están disponibles en Torre B. Varios pasajeros pueden solicitar paradas diferentes. Sigue el indicador de piso hasta que se abran las puertas en tu destino.
4. Pulsa **Salir al piso** cuando llegues. Al abrirse por completo, la puerta tiene una espera de cinco segundos antes de intentar cerrar. Deja libre el umbral para que continúe el viaje.

## Luz, clima y rendimiento

En solitario, **Día**, **Atardecer** y **Noche** fijan la iluminación. **Ciclo** inicia el paso del tiempo. **Hora del día**, **Pausar** y **Velocidad** permiten revisar una escena a la hora elegida. Para ver las diferencias de clima, mira un patio desde el exterior y alterna **Despejado**, **Nublado**, **Garúa / niebla costera** y **Lluvia ligera**.

En multijugador el servidor mantiene el mismo ciclo para la sala. A velocidad normal se completan diez minutos reales de día y cinco de noche. Una persona que entra después recibe la hora y la fase meteorológica de esa partida. El perfil gráfico y **Reducir movimiento** se ajustan localmente. La densidad visible de los efectos puede variar entre perfiles.

## Prueba manual de cuatro jugadores en diez minutos

Usa cuatro cuentas y cuatro perfiles de navegador independientes, o cuatro equipos. Las pestañas normales de un mismo perfil comparten la sesión. Crea las cuentas antes de empezar el cronómetro, abre la misma dirección en los cuatro perfiles y entra en multijugador con tres de ellos. Deja al cuarto en la selección de modo. Designa a los participantes A, B, C y D.

| Tiempo | Acciones | Qué comprobar |
| --- | --- | --- |
| 0 a 2 min | A, B y C se reúnen junto a los elevadores. A escribe en el chat. B responde desde la tableta. C minimiza el chat antes de la respuesta y lo vuelve a abrir. | Cada mensaje aparece una vez, con el mismo autor y orden. C ve el aviso de mensajes pendientes. |
| 2 a 4 min | D entra en multijugador. Los cuatro comparan el reloj y la vista del mismo patio. A y B se detienen junto a la misma puerta. C prueba marcha, carrera y salto. | D se incorpora a la fase del día en curso. Los avatares se ven proporcionados desde ambas cámaras y atraviesan el vano. |
| 4 a 6 min | Lleva a los cuatro a la misma cabina de Torre B. A, B y C entran. D intenta entrar cuando el indicador marca tres ocupantes. A elige el piso 4 y B el 7. | El cuarto jugador ve el aviso de capacidad. Los pasajeros comparten los indicadores y las paradas. El panel exterior refleja el desplazamiento. |
| 6 a 8 min | B baja en su parada. D vuelve a solicitar la cabina desde el vestíbulo. A envía otro mensaje durante el trayecto. C silencia a A, comprueba con un mensaje nuevo y después retira el silencio. | La cabina libera plaza tras la salida. D recibe el siguiente mensaje permitido. C vuelve a recibir los mensajes posteriores al quitar el silencio. |
| 8 a 10 min | D recarga y vuelve a la sala si aparece la selección de modo. A y B comparan el mismo exterior desde perfiles gráficos distintos. C cambia a espectador para observar el edificio. | D recupera la hora, el clima y el estado actual de las cabinas. Los otros jugadores pueden seguir el recorrido. En espectador se puede mover la cámara libremente. |

Para comprobar las transiciones que queden fuera de esos diez minutos, entra después en solitario, activa **Ciclo** y aumenta **Velocidad**. Para ejecutar las comprobaciones automáticas del proyecto, abre una terminal en su carpeta y usa `npm test`.
