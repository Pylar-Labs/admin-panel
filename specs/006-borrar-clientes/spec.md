# Spec 006 — Borrar un cliente desde el panel
> Solo el QUÉ y el POR QUÉ. Nada de stack, arquitectura ni nombres de archivos (eso va en plan.md).

## Contexto y objetivo
La agencia da de alta clientes desde el panel (spec 005), pero no puede darlos de baja: los clientes de prueba que se crean para verificar flujos quedan para siempre, y hoy solo se podrían quitar a mano en el servicio de datos, tocando varias cosas por separado (el usuario de acceso, los archivos de imágenes y los datos del sitio). Eso es lento y propenso a dejar restos, y con el tiempo ensucia la lista y la base. El objetivo es que el administrador de la agencia pueda borrar un cliente completo desde el panel, de forma segura (confirmación fuerte, sin tocar a nadie más) y recuperable ante fallos a medias (se avisa qué quedó y se puede reintentar).

## Usuarios / actores
- **Administrador de la agencia** (cuenta con rol de administrador, designada fuera del panel): único actor que puede borrar un cliente.
- **Cliente** (dueño de un sitio): no puede borrar nada, ni a sí mismo. Sufre el borrado si ocurre mientras lo usa.

## Historias de usuario
- H1: Como administrador quiero borrar un cliente desde la lista de clientes para limpiar los de prueba sin entrar al servicio de datos.
- H2: Como administrador quiero que borrar exija escribir el nombre del negocio, y ver su email, para no borrar el cliente equivocado, ni siquiera entre dos con el mismo nombre.
- H3: Como administrador quiero que, si el borrado falla a medias, se me diga exactamente qué quedó y pueda reintentar desde el mismo lugar, para no dejar restos ocultos.
- H4: Como administrador quiero que el aviso deje claro que borrar no despublica la web del cliente y me diga dónde quedaron su repositorio y su proyecto de despliegue, para poder limpiarlos a mano.

## Requisitos funcionales (criterios de aceptación en EARS)
- RF-1: MIENTRAS el usuario es administrador, EL SISTEMA muestra una acción «Eliminar» en cada cliente de la lista de clientes (cualquier cliente, tenga o no usuario, haya publicado o no).
- RF-2: CUANDO el administrador elige «Eliminar» en un cliente, EL SISTEMA muestra un diálogo de confirmación con: el nombre del negocio; el email del cliente (o «sin usuario» si no tiene); la advertencia de que el borrado es irreversible; la advertencia de que NO despublica su web, NO borra su repositorio ni su proyecto de despliegue, y de que los datos ya publicados siguen en el repositorio de su web; y el nombre del repositorio y el identificador del proyecto de despliegue si el cliente los tiene cargados (nunca el enlace de despliegue ni claves). El botón de confirmar permanece deshabilitado.
- RF-3: CUANDO el administrador escribe en el diálogo el nombre del negocio, EL SISTEMA habilita el botón de confirmar. La comparación ignora diferencias de mayúsculas y minúsculas, los espacios en los extremos y la cantidad de espacios entre palabras, y trata igual las dos formas de escribir una misma letra acentuada; las tildes SÍ cuentan («Café» y «Cafe» no coinciden). SI lo escrito no coincide, ENTONCES el botón sigue deshabilitado.
- RF-4: SI el cliente no tiene nombre de negocio (vacío), ENTONCES EL SISTEMA pide escribir la palabra «eliminar» en lugar del nombre, con la misma comparación del RF-3, de modo que confirmar nunca queda habilitado sin escribir nada.
- RF-5: CUANDO el administrador confirma, EL SISTEMA borra el cliente completo en este orden: (1) todos los usuarios de acceso asignados a ese sitio, (2) todos los archivos de imágenes de la carpeta de ese sitio, incluidas sus subcarpetas y sin importar la cantidad, y (3) por último los datos del negocio y los que dependen de él (galería, servicios, catálogo, testimonios y datos de entrega). El cliente sigue en la lista hasta que el paso 3 termina bien.
- RF-6: SI un paso del borrado falla, ENTONCES EL SISTEMA se detiene en ese paso (no intenta los siguientes) y avisa con claridad qué quedó sin borrar.
- RF-7: CUANDO el borrado termina bien (un paso sin nada que borrar cuenta como bien hecho), EL SISTEMA avisa que el cliente fue eliminado, recuerda el repositorio y el identificador del proyecto de despliegue que el cliente tenía cargados (si los tenía) para que el administrador los borre a mano, lo quita de la lista y cierra el diálogo.
- RF-8: EL SISTEMA borra solo lo que pertenece al cliente elegido: ningún dato, archivo ni usuario de otro cliente, ni la cuenta de ningún administrador. Qué cliente se borra lo determina la fila elegida, nunca lo escrito en la confirmación.
- RF-9: SI el borrado falla a medias, ENTONCES EL SISTEMA mantiene al cliente en la lista (marcado «sin usuario» si su usuario ya se borró) y el administrador puede volver a elegir «Eliminar» para reintentar.
- RF-10: CUANDO el administrador reintenta el borrado de un cliente que ya se borró en parte, EL SISTEMA completa lo que falta sin error por lo que ya no existe y exige otra vez la confirmación.
- RF-11: SI el cliente indicado ya no existe (por ejemplo, se borró en otra pestaña o por otro administrador), ENTONCES EL SISTEMA avisa con un mensaje claro y actualiza la lista, sin borrar nada más.
- RF-12: SI alguno de los usuarios asignados al sitio resulta ser administrador, ENTONCES EL SISTEMA no borra nada y avisa del problema.
- RF-13: CUANDO se borra el cliente que el administrador tenía elegido como cliente activo en ese navegador, EL SISTEMA deja de tenerlo como activo y el administrador vuelve a ver la lista de clientes sin cliente activo.
- RF-14: EL SISTEMA solo permite borrar a quien es administrador; cualquier otro intento (incluida una llamada directa fuera de la interfaz o sin sesión) se rechaza sin borrar nada.
- RF-15: EL SISTEMA borra el cliente aunque esté en uso (con la sesión abierta o con una publicación en curso), sin esperas ni bloqueos.
- RF-16: EL SISTEMA no guarda constancia propia del borrado (ningún registro creado por el panel): el resultado se muestra solo en pantalla.
- RF-17: MIENTRAS un borrado está en curso, EL SISTEMA mantiene deshabilitado el botón de confirmar de ese diálogo y muestra que está trabajando. SI se lanzan dos borrados del mismo cliente a la vez (dos pestañas), ENTONCES el resultado final no deja restos y cada administrador recibe un mensaje coherente (borrado, o «ya no existe»).

## Requisitos no funcionales
- **Seguridad**: la autorización la hace el servidor (rol de administrador que solo puede fijar la agencia, nunca datos que edita el propio usuario); las claves privadas no llegan al navegador (principios 3 y 4). El enlace de despliegue y las claves no se muestran en el diálogo ni en los avisos (RF-2).
- **Aislamiento**: el borrado se acota siempre al cliente elegido y recibe solo la identificación de ese cliente. Como el borrado usa privilegios de servidor, el aislamiento (RF-8) se garantiza con pruebas que comparan el estado de otro cliente y de un administrador antes y después (principio 3).
- **Tiempo y volumen**: el borrado de un cliente típico (decenas de archivos) debe terminar dentro del tiempo que permite el servidor. SI la operación se corta o no responde, ENTONCES el administrador debe poder recargar la lista y reintentar (RF-9, RF-10), porque nunca se borra la fila del negocio antes de terminar los demás pasos.
- **Accesibilidad y móvil**: el diálogo se puede usar con teclado y lector de pantalla (foco en el campo de confirmación, advertencias asociadas) y es utilizable en pantalla de 375 px.
- **Idioma**: interfaz y avisos en español, con el tono de voseo del resto del panel.
- **Verificable**: se prueba contra la base real de desarrollo con clientes de prueba propios de cada prueba, sin tocar los demás.

## Casos límite
- Cliente sin usuario (el alta se interrumpió, o el usuario ya se borró en un intento anterior): se puede borrar igual.
- Cliente con usuario que aún no aceptó la invitación (estado «pendiente»): se borra igual, junto con su usuario.
- Cliente sin imágenes, o con muchas y en subcarpetas (galería, catálogo): se borran todas; el listado de archivos no puede dejar archivos sin recorrer por la cantidad.
- Cliente sin nombre de negocio: se confirma escribiendo «eliminar» (RF-4).
- Dos clientes con el mismo nombre: el diálogo muestra el email; se borra el de la fila elegida (RF-8).
- Nombre con tildes, eñes o mayúsculas distintas: ver RF-3.
- El cliente cambia su nombre mientras el diálogo está abierto: la confirmación se compara con el nombre mostrado al abrir el diálogo.
- Fallo a medias en cualquier paso: ver RF-6, RF-9 y RF-10. Un cliente con borrado fallido y uno cuya alta se interrumpió se ven igual en la lista («sin usuario»); lo que quedó sin borrar lo dice el aviso del fallo.
- Borrado concurrente del mismo cliente: ver RF-17.
- Falla la recarga de la lista tras un borrado exitoso: se muestra el aviso de éxito y un mensaje de que la lista no se pudo actualizar.
- La web publicada del cliente conserva datos y enlaces a imágenes que ya no existen: puede mostrar imágenes rotas hasta que esa web se borre o actualice por fuera del panel. Aceptado: basta con la advertencia del RF-2.
- Cliente con la sesión abierta al borrarlo: no puede renovar la sesión, pero mientras su sesión actual siga vigente (hasta alrededor de una hora) podría subir algún archivo a la carpeta ya borrada. Es una limitación aceptada: esos archivos sueltos no se limpian automáticamente.
- Publicación en curso al borrarlo: la que ya se envió termina por fuera del panel y puede dejar un cambio en el repositorio de la web; el panel no lo detiene ni lo deshace. Aceptado.
- El administrador tiene el cliente activo en otra pestaña o dispositivo: no se limpia; esa vista mostrará errores al actuar sobre un cliente que ya no existe.

## Fuera de alcance
- Despublicar la web del cliente, o borrar su repositorio, su proyecto de despliegue o los datos ya publicados en él (se hace a mano fuera del panel).
- Limpiar restos que ya no tienen fila de negocio (usuarios o archivos sueltos, por ejemplo de un alta cuyo deshacer falló): no aparecen en la lista y se arreglan a mano.
- Limpiar archivos subidos por un cliente después de su borrado (sesión todavía vigente).
- Registro persistente de borrados / auditoría; los registros propios de la plataforma de datos y del servidor quedan fuera de lo que el panel controla.
- Deshacer o papelera: el borrado es definitivo.
- Marcar clientes como «de prueba» o impedir el borrado de los publicados.
- Borrado masivo o de varios clientes a la vez.
- Que el propio cliente pueda darse de baja.
- Distinguir en la lista un borrado fallido de un alta interrumpida.
- Borrar clientes concretos como parte de esta spec: «Instinto Canino» y «Prueba Producción» se conservan hasta que el usuario pida expresamente borrarlos.

## Criterios de finalización
- Todos los RF que se pueden probar sin interfaz con test en verde, contra la base de desarrollo y con limpieza propia: borrado completo (usuario, archivos con subcarpetas, fila y datos dependientes), que no toca a otro cliente ni a un administrador, fallo a medias reintentable, cliente inexistente, rechazo a quien no es administrador, y la regla de comparación del nombre (RF-3 y RF-4) con test propio.
- La puerta de calidad de `AGENTS.md` (lint, build y las dos baterías de pruebas) en verde.
- Demo manual en el navegador (escritorio y 375 px, consola sin errores): borrar un cliente de prueba creado para la ocasión, comprobar que desaparece de la lista y que no queda usuario, archivos ni filas; probar el diálogo (botón deshabilitado hasta escribir el nombre, uso con teclado) y el caso de dos clientes con el mismo nombre.
- `AGENTS.md` y `MEMORY.md` actualizados.

## Dudas abiertas
- Ninguna sobre el comportamiento. El texto exacto y literal de las advertencias del diálogo (RF-2) se redacta en el plan y lo aprueba el usuario antes de implementar.
