# Eaton xComfort

Controle desde Gladys sus luces, interruptores y sensores de habitación inalámbricos Eaton xComfort, en local, mediante el puente xComfort.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **Eaton xComfort** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Abra la pestaña **Configuración** y rellene:

- **Dirección IP del puente**: la dirección local de su puente xComfort (asígnele una dirección fija en el router);
- **Clave de autenticación**: la clave de la etiqueta del puente.

Guarde y use **Probar la conexión**. Todo permanece en su red local: no se usa ninguna cuenta en la nube.

## Uso

Una vez conectado, los dispositivos del puente aparecen en la pestaña **Descubrimiento**: actuadores de conmutación (interruptor), reguladores (luz con brillo) y habitaciones con sensor de temperatura (temperatura, humedad). Añádalos y úselos en paneles y escenas.

## Escenas y paneles

- **Disparador** _Estado del puente modificado_: se activa cuando el puente pasa a ser accesible o inaccesible (variable `status`).
- **Acción** _Apagar todo_: apaga todas las luces e interruptores xComfort encendidos (salida `count`).
- **Acción** _Reconectar el puente_: abre una nueva sesión.
- **Widget** _Puente xComfort_: conexión, número de dispositivos, dispositivos encendidos y un botón de reconexión.

## Límites conocidos

La comunicación con el puente sigue la documentación comunitaria del protocolo xComfort y aún no se ha validado con hardware real: comunique cualquier problema. Las persianas y la calefacción aún no son compatibles.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-eaton-xcomfort/issues).
