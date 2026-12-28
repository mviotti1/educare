# Modelo de Datos
![DER](der.png)

# Base de Datos

### ¿Por qué Express y no Developer?

Developer Edition es gratis pero su licencia prohíbe uso en producción. Express es gratis en producción, con estos límites en SQL Server 2025:

- 50 GB por base de datos
- 1410 MB de buffer pool
- El menor entre 1 socket o 4 cores

Express **no tiene SQL Server Agent**, así que los backups automáticos van por cron del host.

## Puesta en marcha

### 1. Crear las carpetas y ajustar permisos

```bash
sudo mkdir -p /srv/educare/mssql/{data,log,secrets}
sudo mkdir -p /srv/educare/backups
sudo mkdir -p /srv/educare/sql

# UID 10001 = usuario mssql dentro de la imagen oficial
sudo chown -R 10001:0 /srv/educare/mssql/{data,log,secrets}
sudo chown -R 10001:0 /srv/educare/backups
```

### 2. Configurar sysctl del host

SQL Server necesita valores de kernel por encima de los defaults de Ubuntu y lo que me limitaba mi proveedor del VPS, Contabo. Crear `/etc/sysctl.d/99-mssql.conf`:

```ini
vm.max_map_count = 262144
fs.aio-max-nr   = 1048576
fs.file-max      = 2097152
```

Aplicar:

```bash
sudo sysctl --system
```

### 3. Crear el `.env`

Crear `/srv/educare/.env` con permisos `600`:

```bash
sudo touch /srv/educare/.env
sudo chmod 600 /srv/educare/.env
```

Contenido (reemplazar los valores):

```env
MSSQL_SA_PASSWORD=<contraseña-segura-del-sa>
APP_DB_PASSWORD=<contraseña-del-usuario-de-app>
```

### 4. Copiar las migraciones

Copiar los archivos SQL del repositorio, que viven en `backend/src/database/migrations/`, a
`/srv/educare/sql/`:
- 001_initial.sql
- 002_app_user.sql

### 5. Levantar el contenedor

```bash
cd /srv/educare
docker compose up -d
```

Esperar unos segundos a que SQL Server termine de inicializar. Verificar que esté corriendo:

```bash
docker logs educare-db --tail 50
```

Buscar el mensaje `SQL Server is now ready for client connections`.

### 6. Aplicar las migraciones

```bash
# 001: Crear la base de datos y las 48 tablas
docker exec -i educare-db /opt/mssql-tools18/bin/sqlcmd \
  -S localhost -U sa -P "$MSSQL_SA_PASSWORD" -C -b \
  -i /sql/001_initial.sql

# 002: Crear el login y usuario de la aplicación
source /srv/educare/.env
docker exec -i educare-db /opt/mssql-tools18/bin/sqlcmd \
  -S localhost -U sa -P "$MSSQL_SA_PASSWORD" -C -b \
  -v APP_DB_PASSWORD="$APP_DB_PASSWORD" \
  -i /sql/002_app_user.sql
```

### 7. Configurar backups

Ver la sección [Backups](#backups) más abajo.

## `compose.yaml`

```yaml
services:
  educare-db:
    image: mcr.microsoft.com/mssql/server:2025-CU9-ubuntu-22.04 # La latest me daba errores constantemente, fijando esta levanto bien
    container_name: educare-db
    restart: unless-stopped
    environment:
      ACCEPT_EULA: "Y"
      MSSQL_PID: Express
      MSSQL_SA_PASSWORD: ${MSSQL_SA_PASSWORD}
      MSSQL_MEMORY_LIMIT_MB: 2048
      MSSQL_COLLATION: Modern_Spanish_CI_AS
      TZ: America/Argentina/Buenos_Aires
    ports:
      - "127.0.0.1:1433:1433" # No se va a exponer a internet, mi servidor esta en el ismo VPS
    volumes:
      - /srv/educare/mssql/data:/var/opt/mssql/data
      - /srv/educare/mssql/log:/var/opt/mssql/log
      - /srv/educare/mssql/secrets:/var/opt/mssql/secrets
      - /srv/educare/backups:/var/opt/mssql/backups
      - /srv/educare/sql:/sql:ro # para ejecutar los .sql
    ulimits:
      core: 0
      nofile:           # Gemini me recomendó subirlas y fijarlas.
        soft: 65536
        hard: 65536
    logging:            # Cuando tenía los errores que comento por la imágen, hacia docker compose up y docker compose down repetidas veces porque a veces arrancaba
                        # y a veces no, era un error ya reportado que tenía ciertas chances de ocurrir. El VPS tiene 75GB y yo me quedaba sin espacio por tener 50GB de logs.
      driver: json-file
      options:
        max-size: "10m"
        max-file: "3"
```

### Notas sobre la configuración

**No usar `MSSQL_DB`/`MSSQL_USER`/`MSSQL_PASSWORD`.** Con esas variables, el PID 1 del contenedor es un script de setup que sobrevive a la muerte del motor. El contenedor figura `Up` con la base caída y `restart: unless-stopped` no la recupera. Sin ellas, el PID 1 es el motor y el reinicio automático funciona.

**`ulimits: core: 0`** evita que el kernel genere core dumps ante un crash. Sin esto, un crash puede llenar el disco con volcados de varios GB en `/var/opt/mssql/log/core.sqlservr.*`.

## Estructura de directorios

```
/srv/educare/
├── compose.yaml
├── .env                          # credenciales
├── sql/
│   ├── 001_initial.sql           # crea la BD y las 48 tablas
│   └── 002_app_user.sql          # crea el login/usuario de la app
├── backup.sh                     # script de backup (chmod 700)
├── backups/                      # .bak locales (chown 10001:0)
├── mssql/
│   ├── data/                     # archivos de datos (chown 10001:0)
│   ├── log/                      # transaction log (chown 10001:0)
│   └── secrets/                  # secretos internos de SQL Server (chown 10001:0)
└── uploads/                      # comprobantes de pago. No se almacenan para no sobrecargar el .bak diario. Node los guarda, la BD almacena la ruta relativa tipo `2026/12/06/jfkahfioajg.pdf`
    └── comprobantes/
        └── <año>/<mes>/<uuid>.<ext>
```

## Migraciones

### `001_initial.sql`

Crea la base de datos y las 48 tablas. Es reejecutable.

```bash
docker exec -i educare-db /opt/mssql-tools18/bin/sqlcmd \
  -S localhost -U sa -P "$MSSQL_SA_PASSWORD" -C -b \
  -i /sql/001_initial.sql
```

### `002_app_user.sql`

Crea el login `educare_app` en `master` y el usuario homónimo en `educare`, con los permisos:

- `db_datareader`
- `db_datawriter`
- `GRANT EXECUTE ON SCHEMA::dbo` (necesario para `sp_getapplock` en la reserva de clases)

La contraseña se inyecta con `sqlcmd -v` para no commitearla:

```bash
source /srv/educare/.env
docker exec -i educare-db /opt/mssql-tools18/bin/sqlcmd \
  -S localhost -U sa -P "$MSSQL_SA_PASSWORD" -C -b \
  -v APP_DB_PASSWORD="$APP_DB_PASSWORD" \
  -i /sql/002_app_user.sql
```

Aplicado con `npm run db:migrate` es lo mismo: el migrador expande los `$(VAR)` de los `.sql`
con las variables del entorno antes de mandarlos al driver, porque `mssql` no entiende la
sintaxis de `sqlcmd` y el login quedaría con la contraseña literal `$(APP_DB_PASSWORD)`.

La aplicación se conecta como `educare_app`, nunca como `sa`:

| Quién | Login | Variable |
| --- | --- | --- |
| API (`backend/src/database/db.js`) | `educare_app` | `APP_DB_PASSWORD` |
| Migraciones (`npm run db:migrate`, DDL) | `sa` | `MSSQL_SA_PASSWORD` |
| Contenedor de SQL Server y su healthcheck | `sa` | `MSSQL_SA_PASSWORD` |
| Backups ([backup.sh](./backup.sh)) | `sa` | `MSSQL_SA_PASSWORD` |

`getPool()` corta el arranque si `DB_USER` es `sa` o si falta `APP_DB_PASSWORD`, así que la API
no puede terminar corriendo con permisos de sysadmin por un `.env` mal armado.

## Backups

Express no tiene SQL Server Agent, así que los backups se ejecutan por cron del host.

- [script_backup](./backup.sh)

Permisos:

```bash
sudo chmod 700 /srv/educare/backup.sh
sudo chmod 600 /srv/educare/.env
```

### Crontab

```bash
sudo crontab -e
```

```cron
# Backup diario a las 2 AM
0 2 * * * /srv/educare/backup.sh >> /var/log/educare-backup.log 2>&1

# Limpieza de imágenes Docker huérfanas, domingos a las 4 AM
0 4 * * 0 /usr/bin/docker image prune -af >> /var/log/educare-backup.log 2>&1
```

### Logrotate

```bash
sudo tee /etc/logrotate.d/educare-backup <<'EOF'
/var/log/educare-backup.log /var/log/educare-rclone.log {
    weekly
    rotate 8
    compress
    missingok
    notifempty
}
EOF
```

## Backups a Google Drive (rclone con service account)

El `client_id` compartido de rclone se retira durante 2026, así que la conexión a Drive se hace por service account.

### Configuración

1. En el proyecto de GCP, habilitar la **Google Drive API**.

2. Crear una service account y descargar su clave JSON:

   ```bash
   sudo mkdir -p /root/.config/rclone
   # Copiar la clave JSON descargada
   sudo cp gdrive-sa.json /root/.config/rclone/gdrive-sa.json
   sudo chmod 600 /root/.config/rclone/gdrive-sa.json
   ```

3. En Google Drive de la cuenta de Workspace del instituto, crear una carpeta para backups y compartirla con el email de la service account como **Administrador de contenido**.

4. Escribir el remote en `/root/.config/rclone/rclone.conf`:

   ```ini
   [gdrive]
   type = drive
   scope = drive
   service_account_file = /root/.config/rclone/gdrive-sa.json
   root_folder_id = <id-de-la-carpeta-de-drive>
   ```