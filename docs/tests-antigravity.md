# Evidencia de pruebas unitarias con Antigravity

## 1. Autenticación Web SSR (`tests/webAuth.test.js`)
**Prompt utilizado:**
> "Crea los tests unitarios y de integración con mocks (Jest + Supertest) para F1 (Auth SSR) y F7 (Dashboard Admin). IMPORTANTE: Agrega los archivos directamente dentro de la carpeta ya existente `tests/` (junto a `tests/auth.test.js` y `tests/cart.test.js`). NO crees ninguna carpeta ni subcarpeta nueva (ni `__tests__`, ni `unit/`, ni nada dentro de `tests/e2e/`). Revisa `middlewares/webAuth.js`, `controllers/web/auth.js`, `controllers/web/admin.js` y sigue el patrón de mocks con `jest.spyOn` y `afterEach(() => jest.restoreAllMocks())` de `tests/cart.test.js` (sin conexión real a PostgreSQL ni MongoDB). En `tests/webAuth.test.js` cubre `GET /login`, `POST /login` y `POST /logout`, y al terminar ejecuta `npx jest tests/webAuth.test.js tests/adminDashboard.test.js` y `npm test` para confirmar que todo pasa en verde."

**Resultado del agente**
Se ha creado la suite de pruebas unitarias y de integración con mocks para el flujo de autenticación web SSR (F1) en `tests/webAuth.test.js` siguiendo el patrón de aislamiento mediante `jest.spyOn` y `afterEach(() => jest.restoreAllMocks())` establecido en `tests/cart.test.js`, ejecutable con `npm test`.
### Aspectos cubiertos en la suite:
1. Renderizado y Redirección de Acceso (`GET /login`):
   - Renderizado del formulario HTML de inicio de sesión (`200 OK`) cuando no existe una sesión activa.
   - Redirección automática hacia `/admin` (`302 Found`) cuando el usuario ya cuenta con una cookie `access_token` con un JWT válido y activo.
2. Validación y Emisión de Cookies (`POST /login`):
   - Validación de formulario (`400 Bad Request`): Bloqueo sin emitir cookie `access_token` cuando se envían campos vacíos o con formato inválido mediante `express-validator`.
   - Control de credenciales y estado (`400 Bad Request`): Rechazo sin emitir cookie cuando el correo no existe, la contraseña no coincide o el usuario se encuentra inactivo (`active: false`).
   - Autenticación exitosa (`302 Found`): Emisión de la cookie `access_token` configurada con banderas `HttpOnly` y `SameSite=Lax`, y redirección hacia la ruta indicada en `returnTo` (o `/admin` por defecto).
3. Cierre de Sesión (`POST /logout`):
   - Limpieza explícita de la cookie `access_token` en las cabeceras `Set-Cookie` y redirección hacia la raíz `/` (`302 Found`).

---

   ## 2. Inicio y Catálogo de Productos (`tests/storeCatalog.test.js`)
**Prompt utilizado:**
> "Crea los tests unitarios y de integración con mocks (Jest + Supertest) para F2 (Inicio y Catálogo) y F3 (Detalle de Producto). IMPORTANTE: Agrega los archivos directamente dentro de la carpeta ya existente `tests/` (junto a `tests/cart.test.js`, `tests/webAuth.test.js` y `tests/adminDashboard.test.js`). NO crees ninguna carpeta ni subcarpeta nueva (ni `__tests__`, ni `unit/`, ni nada dentro de `tests/e2e/`). Revisa `routes/web/store.js`, `controllers/web/store.js`, el servicio de productos/categorías en `services/`, y las vistas Pug correspondientes (`views/store/home.pug`, `views/store/catalog.pug`, `views/store/detail.pug`). Sigue el patrón de mocks con `jest.spyOn` y `afterEach(() => jest.restoreAllMocks())` de `tests/cart.test.js` (sin conexión real a PostgreSQL ni MongoDB). En `tests/storeCatalog.test.js` (F2) cubre `GET /`, `GET /products`, filtros (`?q=&category=&page=`), estado vacío e internacionalización (`es`/`en`)."

**Resultado del agente**
Se ha creado la suite de pruebas unitarias y de integración con mocks para las vistas públicas de Inicio y Catálogo (F2) en `tests/storeCatalog.test.js` siguiendo el patrón de aislamiento mediante `jest.spyOn` y `afterEach(() => jest.restoreAllMocks())` establecido en `tests/cart.test.js`, ejecutable con `npm test`.
### Aspectos cubiertos en la suite:
1. Página de Inicio (`GET /`):
   - Renderizado SSR (`200 OK` con `Content-Type: text/html`) mostrando los productos activos destacados retornados por el servicio simulado.
2. Catálogo, Filtros y Paginación (`GET /products`):
   - Listado general de productos activos (`200 OK`) y renderizado del estado vacío traducido cuando no existen coincidencias.
   - Procesamiento de parámetros en query string (`?q=...&category=...&page=...`) reflejando búsqueda, categoría seleccionada y controles de paginación en el HTML.
3. Internacionalización (`es` / `en`):
   - Verificación de renderizado bilingüe mediante `?lang=es` y `?lang=en` en textos de interfaz y etiquetas del catálogo.

---

## 3. Detalle de Producto (`tests/storeDetail.test.js`)
**Prompt utilizado:**
> "Crea los tests unitarios y de integración con mocks (Jest + Supertest) para F2 (Inicio y Catálogo) y F3 (Detalle de Producto). IMPORTANTE: Agrega los archivos directamente dentro de la carpeta ya existente `tests/` (junto a `tests/cart.test.js`, `tests/webAuth.test.js` y `tests/adminDashboard.test.js`). NO crees ninguna carpeta ni subcarpeta nueva (ni `__tests__`, ni `unit/`, ni nada dentro de `tests/e2e/`). En `tests/storeDetail.test.js` (F3) cubre `GET /products/:id` con variantes y disponibilidad (`stock - reserved`), respuesta `404` cuando el producto no existe o está inactivo, e internacionalización (`es`/`en`), ejecutando `npx jest tests/storeCatalog.test.js tests/storeDetail.test.js` y `npm test` al finalizar."

**Resultado del agente**
Se ha creado la suite de pruebas unitarias y de integración con mocks para la vista de Detalle de Producto (F3) en `tests/storeDetail.test.js` aislando los servicios de producto e inventario, ejecutable con `npm test`.
### Aspectos cubiertos en la suite:
1. Consulta de Producto Activo (`GET /products/:id`):
   - Respuesta `200 OK` con `Content-Type: text/html` y etiqueta `<title>` dinámica con el nombre del producto.
   - Renderizado SSR de variantes (talla y color) junto con la disponibilidad calculada en servidor (`stock - reserved`).
2. Manejo de Recursos Inexistentes o Inactivos (`404 Not Found`):
   - Respuesta con código HTTP real `404` y plantilla `errors/404.pug` cuando el identificador no existe o el producto tiene `active: false`.
3. Internacionalización (`es` / `en`):
   - Comprobación de etiquetas y textos traducidos en la vista de detalle al alternar entre `?lang=es` y `?lang=en`.

---
   
## 7. Dashboard Administrativo y RBAC (`tests/adminDashboard.test.js`)
**Prompt utilizado:**
> "Crea los tests unitarios y de integración con mocks (Jest + Supertest) para F1 (Auth SSR) y F7 (Dashboard Admin). IMPORTANTE: Agrega los archivos directamente dentro de la carpeta ya existente `tests/` (junto a `tests/auth.test.js` y `tests/cart.test.js`). NO crees ninguna carpeta ni subcarpeta nueva (ni `__tests__`, ni `unit/`, ni nada dentro de `tests/e2e/`). Revisa `middlewares/webAuth.js`, `controllers/web/auth.js`, `controllers/web/admin.js` y sigue el patrón de mocks con `jest.spyOn` y `afterEach(() => jest.restoreAllMocks())` de `tests/cart.test.js` (sin conexión real a PostgreSQL ni MongoDB). En `tests/adminDashboard.test.js` cubre protección de `GET /admin`, métricas combinadas PG + MongoDB para `admin`, filtrado RBAC en el sidebar para `user` y resiliencia ante fallos de MongoDB, ejecutando `npm test` al finalizar."

**Resultado del agente**
Se ha creado la suite de pruebas unitarias y de integración con mocks para el Dashboard Administrativo (F7) y su control de acceso en vistas en `tests/adminDashboard.test.js`, aislando los modelos relacionales (`User`, `Product`, `Inventory`), documentales (`Order`, `Customer`) y `AccessControl`, ejecutable con `npm test`.
### Aspectos cubiertos en la suite:
1. Protección de Ruta y Manejo de Sesión (`GET /admin`):
   - Sin sesión (`302 Found`): Redirección automática hacia `/login?returnTo=%2Fadmin` cuando no se envía la cookie `access_token`.
   - Token inválido o corrupto (`302 Found`): Limpieza de la cookie `access_token` y redirección hacia `/login?returnTo=%2Fadmin`.
2. Métricas Híbridas PostgreSQL + MongoDB (Rol `admin`):
   - Renderizado completo (`200 OK`) combinando conteos de productos activos (`Product`), alertas de bajo inventario (`Inventory`), usuarios (`User`), clientes registrados (`Customer`) y pedidos recientes (`Order`).
3. Control de Acceso en Navegación RBAC (Rol `user`):
   - Filtrado dinámico de la barra lateral mediante el helper `can()`, manteniendo visibles únicamente los módulos autorizados (`/admin/products`) y ocultando enlaces restringidos (`/admin/users`, `/admin/roles`, `/admin/orders`).
4. Resiliencia ante Fallos de MongoDB:
   - Degradación controlada (`200 OK`): Comprobación de que el panel administrativo continúa renderizando las métricas relacionales de PostgreSQL cuando las consultas a MongoDB rechazan la promesa.