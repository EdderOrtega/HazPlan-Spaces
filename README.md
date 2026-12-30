# HazPlan Spaces

Aplicación web para buscar y reservar por día canchas deportivas, quintas, salones y terrazas en Monterrey y su área metropolitana.

[Visitar HazPlan Spaces](https://haz-plan-spaces.vercel.app/)

## Tecnologías

- Backend con Java 22, Spring Boot, Spring Security y Spring Data JPA.
- Base de datos MySQL 8.
- Frontend con React, React Router, Vite, JavaScript y CSS.

## Funcionalidades

- Registro, inicio de sesión y administración de usuarios.
- Gestión de espacios, fotografías, categorías, características y políticas de uso.
- Búsqueda por nombre, ubicación, categoría y fechas.
- Calendario de disponibilidad, reservaciones e historial personal.
- Favoritos, calificaciones y reseñas.
- Contacto por WhatsApp y confirmación de reservaciones por correo.

## Instalación en Windows

Instala el JDK 22, MySQL Server 8.0.16 o posterior, MySQL Workbench y Node.js 22.12 o posterior con npm.
Configura `JAVA_HOME` con la carpeta del JDK 22 e inicia el servicio de MySQL.

### 1. Preparar los datos

En MySQL Workbench abre tu conexión local y selecciona **File → Open SQL Script**.
Abre `database/demo.sql` y ejecuta el archivo completo una sola vez. Necesitas permiso para crear la base `hazplan_spaces_demo`.

Al iniciar con `hazplan_spaces_demo`, el backend copia automáticamente las fotografías que faltan desde `database/images` a `backend/uploads` sin sobrescribir archivos existentes.

### 2. Configurar la conexión

Crea el archivo `backend/application-local.properties` junto a `pom.xml`.
Copia estas líneas y completa los dos últimos valores con tu usuario y contraseña de MySQL.

```properties
spring.datasource.url=jdbc:mysql://localhost:3306/hazplan_spaces_demo
spring.datasource.username=
spring.datasource.password=
```

Si MySQL utiliza otro puerto, cambia `3306` por el de tu conexión. El archivo es local y está excluido de Git. Solo necesitas configurarlo una vez.

### 3. Iniciar el backend

Abre PowerShell en la raíz del proyecto. El repositorio incluye Maven Wrapper.

```powershell
cd backend
.\mvnw.cmd -v
.\mvnw.cmd spring-boot:run
```

Comprueba que Maven indique Java 22. Cuando aparezca `Started HazPlanSpacesApplication`, abre el [catálogo de la API](http://localhost:8080/api/spaces). En una instalación nueva verás 12 espacios.

### 4. Iniciar el frontend

Abre el Símbolo del sistema (CMD) en la raíz del proyecto.

```bat
cd frontend
npm install
npm run dev
```

Abre [HazPlan Spaces](http://localhost:5173). En los siguientes arranques puedes omitir `npm install` si las dependencias no han cambiado. Para detener cada servidor pulsa Ctrl+C en su terminal.

## Administración

Registra una cuenta en **Crear cuenta**. En MySQL Workbench, sustituye el correo de ejemplo por el de tu cuenta y ejecuta la consulta.

```sql
UPDATE hazplan_spaces_demo.users
SET role = 'ADMIN'
WHERE email = 'tu-cuenta@example.invalid';
```

Cierra sesión si ya habías entrado y vuelve a iniciar sesión. Abre el [panel administrativo](http://localhost:5173/administracion) desde una computadora.

## Configuración opcional

Por defecto, las fotos se guardan en `backend/uploads`. Para usar Cloudinary, configura `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` y `CLOUDINARY_API_SECRET` como variables de entorno del backend. Conserva las claves fuera de Git y del frontend.

La demo utiliza como identificador público de cada foto el nombre del archivo sin extensión ni prefijo de carpeta. Antes de activar Cloudinary en otra cuenta, sube los 30 archivos de `database/images` con esos identificadores.



El correo de confirmación de reservaciones requiere un servidor SMTP con STARTTLS. Configura las variables de correo indicadas en `backend/src/main/resources/application.properties` y activa `MAIL_ENABLED` con el valor `true`.

Para habilitar WhatsApp, copia `frontend/.env.example` a `frontend/.env.local` y completa `VITE_WHATSAPP_NUMBER` con el código internacional y el número, solo con dígitos.

Ambos servicios pueden permanecer desactivados durante la ejecución local.

## Datos de demostración

Los establecimientos son ficticios. Las imágenes de la demostración se generaron con OpenAI.
