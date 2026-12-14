/*
Bootstrap de una instancia de SQL Server para desarrollo local (Windows, SQL Server Express).
Se corre UNA sola vez, con Windows Authentication y un usuario sysadmin:

    sqlcmd -S .\SQLEXPRESS -E -C -b ^
      -v MSSQL_SA_PASSWORD="..." -v APP_DB_PASSWORD="..." ^
      -i scripts/bootstrap_local.sql

No esta en scripts/migrations/ a proposito: no es una migracion del esquema y el migrador no
tiene que aplicarlo. En el VPS este paso no existe, porque la imagen de SQL Server ya arranca
con sa habilitado (MSSQL_SA_PASSWORD del compose).

Requisitos previos en la instancia (SQL Server Configuration Manager, necesita admin):
  - Protocolo TCP/IP habilitado, IPAll con TCP Port 1433.
  - Modo de autenticacion mixto (LoginMode = 2): educare_app es un login SQL.
*/

SET QUOTED_IDENTIFIER ON;
SET ANSI_NULLS ON;
GO

USE master;
GO

-- sa queda habilitado SOLO para las migraciones (npm run db:migrate hace el DDL).
-- La API no puede usarlo: getPool() en src/db.js corta el arranque si DB_USER es sa.
ALTER LOGIN sa WITH PASSWORD = '$(MSSQL_SA_PASSWORD)';
ALTER LOGIN sa ENABLE;
GO

-- Si el login de la app ya existia con otra clave, se sincroniza con la del .env.
-- (La migracion 002 hace lo mismo; esto cubre el caso de probar antes de migrar.)
IF EXISTS (SELECT 1 FROM sys.server_principals WHERE name = 'educare_app')
    ALTER LOGIN educare_app WITH PASSWORD = '$(APP_DB_PASSWORD)';
GO

-- Privilegio minimo: la API solo lee y escribe filas. db_ddladmin (que permite crear y dropear
-- tablas) no esta en la migracion 002, asi que si alguien se lo dio a mano, se le saca.
IF DB_ID('educare') IS NOT NULL
BEGIN
    EXEC educare.sys.sp_executesql N'
        IF EXISTS (
            SELECT 1 FROM sys.database_role_members m
            JOIN sys.database_principals r ON r.principal_id = m.role_principal_id
            JOIN sys.database_principals u ON u.principal_id = m.member_principal_id
            WHERE r.name = ''db_ddladmin'' AND u.name = ''educare_app'')
            ALTER ROLE db_ddladmin DROP MEMBER educare_app;';
END
GO
