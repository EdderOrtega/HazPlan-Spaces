# Catálogo de demostración

Requiere MySQL 8.0.16 o posterior, Java 22 y Node.js. Usa una instalación nueva y una cuenta de MySQL con permiso para crear la base. Ejecuta los pasos desde la raíz del repositorio.

## 1. Importar una sola vez

Comprueba que `hazplan_spaces_demo` todavía no exista. En **Símbolo del sistema (cmd)**, sustituye `TU_USUARIO` por tu usuario de MySQL. Introduce la contraseña cuando se solicite.

```bat
mysql --default-character-set=utf8mb4 -u TU_USUARIO -p < database\demo.sql
```

El script crea la base, las tablas y los datos. Si aparece un error, detente. Evita `--force` y las importaciones repetidas. Las fechas se calculan al importar según el día de Monterrey. Hay 14 reservaciones finalizadas con reseña y 6 futuras que ocupan fechas del calendario.

## 2. Preparar el backend y las imágenes

En **PowerShell**, compila y copia las imágenes una sola vez a una carpeta independiente. El comando se detiene si ya hay una carpeta de imágenes en el destino.

```powershell
Push-Location backend
.\mvnw.cmd -DskipTests package
Pop-Location
if ($LASTEXITCODE -ne 0) { throw 'Falló la compilación' }

$demo = Join-Path $env:LOCALAPPDATA 'HazPlanSpacesDemo'
New-Item -ItemType Directory -Path $demo -Force | Out-Null
$destino = Join-Path $demo 'uploads'
if (Test-Path -LiteralPath $destino) { throw 'Ya existe uploads. Conserva esa carpeta.' }
Copy-Item -LiteralPath database\images -Destination $destino -Recurse
```

Spring busca las fotos en `uploads/` y `uploads/categories/` respecto de su directorio de ejecución. Conserva los nombres UUID y usa las copias de la demo para que los cambios administrativos nunca afecten a los originales.

## 3. Iniciar la aplicación

En cada arranque, abre una terminal de PowerShell en la raíz. Indica las credenciales locales de MySQL en el cuadro de diálogo. Ajusta el puerto si corresponde.

```powershell
$jar = (Resolve-Path 'backend\target\spaces-0.0.1-SNAPSHOT.jar').Path
$credencial = Get-Credential -Message 'Usuario y contraseña de MySQL'
$env:MYSQL_USER = $credencial.UserName
$env:MYSQL_PASSWORD = $credencial.GetNetworkCredential().Password
$env:SPRING_DATASOURCE_URL = 'jdbc:mysql://localhost:3306/hazplan_spaces_demo'
$env:MAIL_ENABLED = 'false'
Set-Location (Join-Path $env:LOCALAPPDATA 'HazPlanSpacesDemo')
java -jar $jar
```

La selección de base solo afecta a esa terminal. Ciérrala al terminar. En otra terminal, desde la raíz, ejecuta `cd frontend`, `npm ci` la primera vez y `npm run dev`. Abre [HazPlan Spaces](http://localhost:5173).

## 4. Acceso administrativo opcional

Las cuatro cuentas ficticias tienen rol USER y contraseñas aleatorias descartadas tras generar los hashes BCrypt. Crea tu cuenta en **Crear cuenta**. En MySQL, sustituye el correo por el de tu cuenta recién registrada y ejecuta únicamente en la demo.

```sql
UPDATE hazplan_spaces_demo.users
SET role = 'ADMIN'
WHERE email = 'tu-cuenta@example.invalid';
```

Comprueba que cambió una sola fila. Cierra sesión y vuelve a entrar para actualizar los permisos.

## Procedencia de las imágenes

Las 18 escenas se generaron con OpenAI para esta demostración a partir de descripciones de espacios ficticios y detalles de cada actividad, sin fotos de referencia. Los [términos de uso de OpenAI, apartado Ownership of content](https://openai.com/policies/terms-of-use/#content) describen los derechos sobre el contenido generado.

Cada espacio tiene una portada propia y una vista de detalle ilustrativa de su categoría. Cada categoría reutiliza una portada. Se distribuyen 30 archivos JPEG independientes para que borrar una imagen del catálogo no afecte a otro registro.
