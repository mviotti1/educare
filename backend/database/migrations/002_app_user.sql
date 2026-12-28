SET QUOTED_IDENTIFIER ON;
SET ANSI_NULLS ON;
GO

USE master;
GO

-- Idempotente a proposito: si el login ya existe (instancia de desarrollo donde se creo a mano,
-- o reejecucion), se le sincroniza la contrasena con APP_DB_PASSWORD en vez de dejarlo como
-- estaba. Si no, la API no puede entrar porque su .env tiene otra clave.
IF NOT EXISTS (SELECT 1 FROM sys.server_principals WHERE name = 'educare_app')
    CREATE LOGIN educare_app WITH PASSWORD = '$(APP_DB_PASSWORD)',
        CHECK_POLICY = ON, DEFAULT_DATABASE = educare;
ELSE
    ALTER LOGIN educare_app WITH PASSWORD = '$(APP_DB_PASSWORD)';
GO

USE educare;
GO

IF NOT EXISTS (SELECT 1 FROM sys.database_principals WHERE name = 'educare_app')
    CREATE USER educare_app FOR LOGIN educare_app;
GO

-- Los ALTER ROLE van guardados para que reejecutar la migracion no falle por membresia repetida.
IF NOT EXISTS (
    SELECT 1 FROM sys.database_role_members m
    JOIN sys.database_principals r ON r.principal_id = m.role_principal_id
    JOIN sys.database_principals u ON u.principal_id = m.member_principal_id
    WHERE r.name = 'db_datareader' AND u.name = 'educare_app')
    ALTER ROLE db_datareader ADD MEMBER educare_app;

IF NOT EXISTS (
    SELECT 1 FROM sys.database_role_members m
    JOIN sys.database_principals r ON r.principal_id = m.role_principal_id
    JOIN sys.database_principals u ON u.principal_id = m.member_principal_id
    WHERE r.name = 'db_datawriter' AND u.name = 'educare_app')
    ALTER ROLE db_datawriter ADD MEMBER educare_app;
GO

GRANT EXECUTE ON SCHEMA::dbo TO educare_app;
GO
