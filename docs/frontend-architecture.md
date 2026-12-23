# Interfaz compartida y rendimiento

## Componentes

Los módulos activos utilizan los componentes de `src/components/ui`:

- `DataTable`: conserva las columnas y acciones de cada pantalla. A 768 px o menos convierte tablas simples en tarjetas con etiquetas tomadas del encabezado. Las tablas con encabezados combinados mantienen desplazamiento horizontal dentro de su contenedor.
- `Form` y `Select`: controles con tamaños, bordes, foco y colores comunes, definidos en `src/styles/UiKit.css` mediante variables de tema.
- `ModalShell`: portal, ancho máximo, desplazamiento interno, bloqueo del fondo, Escape y navegación por teclado. Los diálogos anidados comparten una pila y restauran el foco al cerrar. Se conserva la lógica de validación y guardado de cada formulario.
- `lazyDialog`: descarga e inicializa cada diálogo al abrirlo. Los indicadores `estaAbierto`, `isOpen`, `abierto` y `show` evitan montar diálogos ocultos.

Los estilos específicos de cada modal se limitan a su `data-ui-component`. Para añadir un modal nuevo, usar `ModalShell owner="nombre-unico"` y limitar sus reglas específicas a ese propietario. La geometría del overlay y los controles comunes pertenecen a `UiKit.css`; evitar volver a declararlos en cada archivo.

## Carga y actualizaciones

`App.jsx` carga las pantallas con `React.lazy`. `ApplicationLayout` conserva navegación, tema y notificaciones entre rutas. Los cuatro apartados de pagos y los diálogos se descargan por separado. Los estilos globales del área autenticada se cargan con ese layout.

El viewport comparte una suscripción y agrupa eventos por fotograma. Las tablas memoizan filtros/paginación; se eliminaron doce intervalos de animación que actualizaban tablas completas cada 500 ms. Las notificaciones evitan solicitudes solapadas y suspenden su consulta periódica cuando la pestaña está oculta. Clientes cancela la consulta anterior al cambiar filtros y descarta respuestas obsoletas.

El coordinador de Axios comparte únicamente GET JSON idénticos que estén pendientes y dirigidos a esta API. La identidad, filtros, tiempo límite y credenciales forman parte de la clave. No guarda respuestas completadas ni comparte peticiones cancelables, binarios o escrituras; una escritura invalida las lecturas pendientes para futuras consultas. Para un GET con comportamiento especial se puede pasar `deduplicate:false`.

## Medición

En desarrollo, la consola permite consultar:

```js
window.rolanRequestMetrics()
window.rolanRenderMetrics()
```

El primer resultado incluye contadores de solicitudes reales, solicitudes compartidas, errores y duración. El segundo usa React Profiler para contar commits y duración por ruta en el módulo y en la aplicación completa. Ambas mediciones conservan como máximo los últimos 200 eventos; no registran cuerpos, tokens ni cabeceras. Los tiempos del Profiler son de desarrollo y los contadores de los dos niveles se solapan: no sumarlos como tiempo total. Comparar el mismo recorrido y los mismos datos antes y después de un cambio. Estas interfaces no se exponen en producción.

```sh
pnpm test
pnpm analyze:build
```

El análisis suma la entrada y sus dependencias estáticas desde el manifiesto de Vite. Excluye módulos diferidos, imágenes y fuentes. En esta revisión la entrada pasó de 2,737.39 a aproximadamente 421 kB de JavaScript y de 1,197.28 a aproximadamente 46 kB de CSS sin comprimir. La descarga total de todas las pantallas sigue existiendo, repartida según su uso.

## Validación de esta revisión

Compilación de producción y pruebas del coordinador/viewport completadas. Se recorrieron las veinte rutas principales y las cuatro vistas de pagos con respuestas simuladas; se revisaron tabla y modal de Usuarios en móvil y modo oscuro. No se realizaron escrituras reales. El lint completo conserva incidencias anteriores; la comparación con la versión inicial no detectó errores nuevos. La librería diferida html2canvas mantiene un aviso de tamaño de Vite.

## Corrección de regresiones visuales

Los estilos de la página de Servicios y las acciones de leads en Clientes se separaron de los estilos de sus modales. No deben limitarse con `data-ui-component`, porque esos listados están fuera del portal. Los estilos específicos del formulario viven en `ModalServicio.css`. El tema oscuro debe anteceder al propietario del portal (`body.modo-oscuro :where([data-ui-component="…"])`), y cada archivo de modal utiliza nombres de animación propios para evitar que otro módulo los sobrescriba.

`DataTable` admite `minWidth` para listados extensos: mantiene columnas legibles con desplazamiento interno en escritorio y lo elimina al convertir la tabla en tarjetas en móvil. Clientes reserva espacio para leads y sus acciones; Servicios conserva la separación de conceptos, proveedores y documentos. Las reglas geométricas de `TablasGestion.css` se aplican únicamente a tablas antiguas que no usan `.ui-table`.

Para repetir la revisión con registros ficticios:

```sh
pnpm test:ui
```

Abrir `http://127.0.0.1:5174/tests/browser/index.html`. Esta entrada intercepta las solicitudes y rechaza escrituras; usa una sesión ficticia en un puerto separado. Se probaron los veinte módulos a 390, 768 y 1280 px, incluyendo Clientes con varios leads y Servicios con partidas. Se corrigieron también el ancho del buscador de Mantenimiento y el margen fijo del título de Dashboard. Se abrieron los formularios de alta de Roles, Usuarios, Operadores, Guías, Coordinadores, Vehículos, Proveedores, Transporte, Tours, Restaurantes y Hospedaje, además de consulta/edición/eliminación de Usuarios y creación/edición de cliente y lead, creación del conjunto de servicios y apertura del formulario de generación de documentos. Los cambios de etapa se comprobaron con campos obligatorios faltantes, sin enviar escrituras al CRM.

`pnpm test` incluye una comprobación de colisiones de animaciones y selectores de tema inalcanzables, además de verificar que las acciones de leads no dependan de descargar un diálogo.
