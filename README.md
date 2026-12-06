# Torres Tecnológicas SENATI · Campus 3D integrado

## Ejecutar en Windows

Extrae la carpeta completa e instala Node.js 24 o posterior. Abre `Iniciar-Simulador.cmd` o ejecuta `npm start` en la carpeta que contiene `package.json`. Con el servidor en marcha, abre [el simulador](http://127.0.0.1:5500/). Three.js y los recursos del campus están incluidos.

Pulsa **Crear cuenta**, elige tu personaje y selecciona un modo. En **Solitario** puedes recorrer el campus con WASD o las flechas. En **Espectador** puedes explorar las plantas con cámara libre. El multijugador requiere que los participantes usen el mismo servidor. Las cuentas se guardan en SQLite y se crea `.data/campus.sqlite` la primera vez que se inicia el proyecto.

## Explorar el modelo

- En **Pisos por torre** están los pisos 1 a 11 de las torres A, B y C y los cortes de los dos sótanos.
- En **Torre C · Primer piso** se encuentran las vistas de cafetería C-100, terraza, servicios y jardineras del pasadizo. La escalera junto a servicios sube hasta la puerta del segundo piso y continúa hasta el undécimo. Los accesos a los sótanos parten del patio.
- En la Torre B funcionan seis elevadores con paradas del piso 1 al 11. Los puentes conectan los pisos superiores de B y C.
- Puedes seleccionar los ambientes desde el visor o el explorador para ver su ficha. El control de calidad gráfica permite ajustar la resolución y los reflejos.

## Archivos

| Parte | Ruta |
| --- | --- |
| Registro, personajes y selección de modo | `js/acceso/` |
| Servidor y base de datos | `server.cjs` y `server/` |
| Escena y selección de plantas | `js/main.js` y `js/corte-piso.js` |
| Torres A y B, elevadores | `js/floors/` y `js/elevadores.js` |
| Plantas superiores de C | `js/nucleo-c.js` |
| Primera planta de C y enlace de escalera | `js/planta-c1/` |
| Encuentro de las torres, jardines y sótanos | `js/ajuste-estudio.js`, `js/jardines-adosados-bc.js` y `js/sotanos-campus.js` |

Ejecuta `npm test` para comprobar geometría, recorridos, puertas, elevadores, sesiones y sincronización. La guía de despliegue y de cuentas está en [Integración del acceso](docs/INTEGRACION-ACCESO.txt). Las notas del primer prototipo están en [Historial de la maqueta](docs/Historial-maqueta.md).
