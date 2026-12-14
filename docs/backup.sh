#!/usr/bin/env bash
set -euo pipefail # aborta al primer error

source /srv/educare/.env

TIMESTAMP=$(date +%d-%m-%Y_%Hh%M)
BACKUP_FILE="educare_${TIMESTAMP}.bak"
CONTAINER_PATH="/var/opt/mssql/backups/${BACKUP_FILE}"
LOCAL_BACKUP_DIR="/srv/educare/backups"
RCLONE="/usr/bin/rclone"
RCLONE_CONF="/root/.config/rclone/rclone.conf" # dependiendo el entorno donde se ejecutaba daba error, por las dudas lo hice asi

echo "=== Backup iniciado: $(date) ==="

# 1. Backup de la base de datos
# COMPRESSION no está soportado en Express, me daba error.
docker exec educare-db /opt/mssql-tools18/bin/sqlcmd \
  -S localhost -U sa -P "$MSSQL_SA_PASSWORD" -C -b -Q \
  "BACKUP DATABASE educare TO DISK = N'${CONTAINER_PATH}' WITH INIT, CHECKSUM, STATS = 25;"

echo "Backup completado: ${BACKUP_FILE}"

# 2. Verificar integridad del backup
docker exec educare-db /opt/mssql-tools18/bin/sqlcmd \
  -S localhost -U sa -P "$MSSQL_SA_PASSWORD" -C -b -Q \
  "RESTORE VERIFYONLY FROM DISK = N'${CONTAINER_PATH}' WITH CHECKSUM;"

echo "Verificación OK"

# 3. Copiar a Google Drive
# copy (no sync): sync borraría en Drive lo que la retención local ya borró
$RCLONE copy "$LOCAL_BACKUP_DIR" gdrive: \
  --config "$RCLONE_CONF"

echo "Copia a Drive completada"

# 4. Retención local: borrar backups de más de 14 días
# Va DESPUÉS del copy para que un fallo de subida no borre el .bak del VPS
find "$LOCAL_BACKUP_DIR" -name "*.bak" -mtime +14 -delete

echo "Retención local aplicada (>14 días)"

# 5. Retención en Drive: borrar backups de más de 60 días
$RCLONE delete gdrive: --min-age 60d \
  --config "$RCLONE_CONF"

echo "Retención en Drive aplicada (>60 días)"

echo "=== Backup finalizado: $(date) ==="