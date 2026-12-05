# Glosario

La app y el firmware usan palabras en español; el código y parte de la documentación técnica, en inglés. Los nombres de etapa en `MAYÚSCULAS` son los que envía el controlador en los mensajes `STATE:`. En la barra de progreso de la app, las etapas aparecen como *Inicio*, *Elevando*, *Dosificando*, *Pesando*, *Transfiriendo*, *Moliendo*, *Descargando*, *Cerrando* y *Listo*.

## La máquina y el proceso

| Español | English | Significado |
| --- | --- | --- |
| lote | batch | Una tanda de la máquina: una cantidad de pastillas dosificadas, pesadas y pasadas a un frasco, que luego se muelen y se tapan |
| número de lote | batch number | Texto libre que se escribe al iniciar un lote. Da nombre al reporte CSV. |
| pastilla, píldora | pill | Los controles de la app dicen *pastilla*. El reporte CSV dice *píldora*. |
| frasco | jar | El recipiente sobre el elevador que recibe las pastillas |
| tapa | cap | La tapa del frasco, que se coloca en la etapa `CIERRE` |
| rueda dosificadora | dosing wheel | Rueda con compartimentos que deja caer una pastilla cada vez que avanza un compartimento |
| compartimento | slot | Cada hueco de la rueda dosificadora |
| elevador, ascensor | elevator | Sube el frasco hasta el molinillo y lo baja. El firmware llama `ASCENSOR` a la etapa de subida. |
| balanza | scale | Donde se pesa cada pastilla |
| celda de carga | load cell | El sensor de la balanza. Su señal pasa por un amplificador HX711. |
| molinillo | grinder | Motor de red con una cuchilla que muele las pastillas en el frasco |
| empuja pastilla | pill pusher | Solenoide que empuja la pastilla de la balanza al frasco |
| empuja tapa | cap pusher | Solenoide que presiona la tapa |
| solenoide | solenoid | Electroimán que empuja un vástago |
| relé | relay | Interruptor que enciende y apaga la red del molinillo |
| sensor de distancia | distance sensor | VL53L0X encima del elevador. Menos distancia significa más arriba. |
| botón de emergencia | emergency button | Botón de la máquina que detiene todo. Ver [Seguridad](../guide/safety). |
| protecciones | protections, safety checks | Los límites del firmware: topes del elevador, molinillo solo arriba, tiempos máximos. `RESTRICTIONS` en los comandos. |
| controlador | controller | El Arduino Mega y su firmware |

## Etapas de un lote

| Español | English | Significado |
| --- | --- | --- |
| `INICIO` | start | Espera un lote |
| `ASCENSOR` | lift | El elevador sube el frasco |
| `DOSIF`, dosificación | dose, dosing | La rueda deja caer una pastilla en la balanza |
| `PESAJE` | weighing | La balanza pesa la pastilla |
| `TRASPASO` | transfer | La pastilla se empuja al frasco |
| `MOLIENDA` | grinding | Funciona el molinillo |
| `DESCARGA` | lowering | El elevador baja el frasco |
| `CIERRE` | capping | Se coloca la tapa |
| `RETIRO` | removal | Espera que alguien retire el frasco y restablezca |
| `ERROR` | fault | Detenida por un problema, espera que se restablezca |

Ver [Las etapas de un lote](../guide/how-it-works).

## Balanza

| Español | English | Significado |
| --- | --- | --- |
| tara, tarar | tare | Poner la balanza en cero sin nada encima |
| poner en cero | set to zero | El botón de la app para la tara |
| factor de calibración | calibration factor | Número que convierte la señal de la celda de carga a gramos |
| cambio mínimo | smallest change, deadband | Se ignoran los cambios de peso menores que este valor |
| peso | weight | |
| estable | stable | El peso dejó de cambiar |

Ver [Calibración](../maintenance/calibration).

## La app

| Español | English | Significado |
| --- | --- | --- |
| Auto, Manual | auto, manual mode | Auto hace lotes. Manual mueve las partes a mano. |
| Iniciar lote | start batch | Abre el diálogo del lote. Al confirmarlo, la máquina arranca. |
| Pausar, Reanudar | pause, resume | Detienen el lote y lo continúan desde el inicio de la etapa actual |
| Cancelar lote | cancel batch | Termina el lote y ofrece guardar el reporte |
| Restablecer | reset | Borra una parada, un error o un lote terminado. Nada se mueve. `RESET` en los comandos. |
| PARAR TODO | stop everything | Envía `EMERGENCY_STOP` por USB. No es una parada de emergencia. |
| Reconectar | reconnect | Vuelve a abrir el puerto después de perder la conexión |
| Desconectar | disconnect | Cierra el puerto. La máquina sigue funcionando. |
| Configuración | settings | Panel con todos los ajustes. Ver [Ajustes](./settings). |
| Registro | log | Todas las líneas enviadas y recibidas. Ahí se pueden escribir comandos. |
| Alarmas | alarms | Historial de alarmas |
| Reconocer | acknowledge | Confirma que se vio la alarma más reciente, que deja de mostrarse arriba |
| Exportar | export | Guarda el reporte CSV. Ver [Formato del CSV](./csv-format). |
| Subir, Bajar | raise, lower | Botones del elevador en **Manual** |
| Girar | turn | Gira la rueda mientras se mantiene presionado |
| Encender, Apagar | turn on, turn off | Botones del molinillo en **Manual** |
| Tiempo máximo encendido | longest time on | Una parte se apaga después de este tiempo |
| Sin comunicación | no communication | La app no recibe nada del controlador desde hace 7 s |
| Simulador | simulator | La app funcionando en el navegador contra un modelo del controlador |
| Cubierta | cover | La carcasa de la máquina, que se ve en el simulador |
