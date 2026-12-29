const fs = require('fs');
const path = require('path');
const sql = require('mssql');
const bcrypt = require('bcryptjs');
const { DEFAULT_ROLE_SEEDS } = require('../utils/projectRoles');
const envPath = fs.existsSync(path.join(__dirname, '../../.env'))
  ? path.join(__dirname, '../../.env')
  : path.join(__dirname, '../.env');
require('dotenv').config({ path: envPath });

const sqlConfig = {
  server: process.env.DB_SERVER,
  port: parseInt(process.env.DB_PORT || '1433', 10),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  options: {
    encrypt: false,
    trustServerCertificate: true,
    connectTimeout: 15000,
    requestTimeout: 30000,
    enableArithAbort: true
  },
  pool: {
    max: 25,
    min: 0,
    idleTimeoutMillis: 60000,
    acquireTimeoutMillis: 15000
  }
};

let mssqlPool = null;
let connectingPromise = null;

async function getPool() {
  if (mssqlPool && mssqlPool.connected) {
    return mssqlPool;
  }

  if (connectingPromise) {
    return connectingPromise;
  }

  connectingPromise = (async () => {
    try {
      const missingConfig = ['DB_SERVER', 'DB_USER', 'DB_PASSWORD', 'DB_NAME']
        .filter((name) => !process.env[name]);
      if (missingConfig.length) {
        throw new Error(`Missing SQL Server configuration: ${missingConfig.join(', ')}`);
      }

      if (mssqlPool) {
        try { await mssqlPool.close(); } catch (_) {}
        mssqlPool = null;
      }
      console.log(`[DC-OPS] Connecting to Microsoft SQL Server (${sqlConfig.server}:${sqlConfig.port}/${sqlConfig.database})...`);
      const pool = new sql.ConnectionPool(sqlConfig);
      pool.on('error', (err) => {
        console.error('[DC-OPS] SQL Pool error:', err.message);
        if (mssqlPool === pool) {
          mssqlPool = null;
        }
      });
      await pool.connect();
      mssqlPool = pool;
      console.log(`[DC-OPS] Connected to Microsoft SQL Server successfully!`);
      return mssqlPool;
    } catch (err) {
      console.error(`[DC-OPS] SQL connection error: ${err.message}`);
      mssqlPool = null;
      throw err;
    } finally {
      connectingPromise = null;
    }
  })();

  return connectingPromise;
}

function requireMssql() {
  return mssqlPool;
}

async function initDbConnection() {
  console.log('[DC-OPS] Initializing Database subsystem...');
  try {
    await getPool();
    await ensureMssqlTables();
    await ensureDualProgressSchema();
    await seedInitialData();
  } catch (err) {
    console.error(`[DC-OPS] Database initialization failed: ${err.message}`);
    throw err;
  }
}

async function ensureMssqlTables() {
  try {
    const pool = await getPool();
    const req = pool.request();
    await req.query(`
      IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'DC_Users')
      CREATE TABLE DC_Users (
        id INT IDENTITY(1,1) PRIMARY KEY,
        username VARCHAR(100) NOT NULL UNIQUE,
        full_name NVARCHAR(150) NOT NULL,
        email VARCHAR(150) NOT NULL,
        role VARCHAR(50) NOT NULL,
        title NVARCHAR(150),
        phone VARCHAR(50),
        avatar VARCHAR(10),
        status VARCHAR(50) DEFAULT 'ACTIVE'
      );

      IF COL_LENGTH('DC_Users', 'password_hash') IS NULL
      ALTER TABLE DC_Users ADD password_hash VARCHAR(255) NULL;

      IF COL_LENGTH('DC_Users', 'default_project_role_key') IS NULL
      ALTER TABLE DC_Users ADD default_project_role_key VARCHAR(100) NULL;

      IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'DC_Roles')
      CREATE TABLE DC_Roles (
        id INT IDENTITY(1,1) PRIMARY KEY,
        role_key VARCHAR(100) NOT NULL UNIQUE,
        name NVARCHAR(100) NOT NULL,
        description NVARCHAR(500),
        permissions_json NVARCHAR(MAX) NOT NULL,
        category_keys_json NVARCHAR(MAX) NOT NULL,
        service_keys_json NVARCHAR(MAX) NOT NULL,
        is_active BIT NOT NULL DEFAULT 1,
        created_by INT NULL,
        created_at DATETIME NOT NULL DEFAULT GETDATE(),
        updated_at DATETIME NOT NULL DEFAULT GETDATE()
      );

      IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'DC_Assets')
      CREATE TABLE DC_Assets (
        id INT IDENTITY(1,1) PRIMARY KEY,
        asset_tag VARCHAR(100) NOT NULL UNIQUE,
        name NVARCHAR(150) NOT NULL,
        asset_type VARCHAR(50) NOT NULL,
        rack_location NVARCHAR(100) NOT NULL,
        ip_address VARCHAR(100),
        management_ip VARCHAR(100),
        os_firmware_version NVARCHAR(100),
        serial_number VARCHAR(100),
        specs NVARCHAR(MAX),
        status VARCHAR(50) DEFAULT 'ACTIVE'
      );

      IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'DC_Projects')
      CREATE TABLE DC_Projects (
        id INT IDENTITY(1,1) PRIMARY KEY,
        project_code VARCHAR(50) NOT NULL UNIQUE,
        title NVARCHAR(255) NOT NULL,
        description NVARCHAR(MAX),
        project_type VARCHAR(50) NOT NULL,
        category VARCHAR(50),
        category_key VARCHAR(50),
        domain VARCHAR(50),
        priority VARCHAR(20) DEFAULT 'MEDIUM',
        status VARCHAR(50) DEFAULT 'PLANNED',
        maintenance_window_start DATETIME,
        maintenance_window_end DATETIME,
        expected_downtime_minutes INT DEFAULT 0,
        rollback_plan NVARCHAR(MAX),
        assigned_staff_ids VARCHAR(255),
        primary_staff_ids VARCHAR(255),
        assigned_staff_roles NVARCHAR(MAX),
        linked_asset_ids VARCHAR(255),
        linked_location_ids VARCHAR(255),
        created_by INT,
        created_at DATETIME DEFAULT GETDATE(),
        updated_at DATETIME DEFAULT GETDATE()
      );

      -- Add linked_location_ids column if not exists (for existing databases)
      IF NOT EXISTS (SELECT * FROM sys.columns WHERE name = 'linked_location_ids' AND object_id = OBJECT_ID('DC_Projects'))
      ALTER TABLE DC_Projects ADD linked_location_ids VARCHAR(255);

      -- Add assigned_staff_ids column if not exists (for existing databases)
      IF NOT EXISTS (SELECT * FROM sys.columns WHERE name = 'assigned_staff_ids' AND object_id = OBJECT_ID('DC_Projects'))
      ALTER TABLE DC_Projects ADD assigned_staff_ids VARCHAR(255);

      IF NOT EXISTS (SELECT * FROM sys.columns WHERE name = 'primary_staff_ids' AND object_id = OBJECT_ID('DC_Projects'))
      ALTER TABLE DC_Projects ADD primary_staff_ids VARCHAR(255);

      IF NOT EXISTS (SELECT * FROM sys.columns WHERE name = 'assigned_staff_roles' AND object_id = OBJECT_ID('DC_Projects'))
      ALTER TABLE DC_Projects ADD assigned_staff_roles NVARCHAR(MAX);

      -- Add domain column if not exists (for existing databases)
      IF NOT EXISTS (SELECT * FROM sys.columns WHERE name = 'domain' AND object_id = OBJECT_ID('DC_Projects'))
      ALTER TABLE DC_Projects ADD domain VARCHAR(50);

      -- Add category column if not exists (for existing databases)
      IF NOT EXISTS (SELECT * FROM sys.columns WHERE name = 'category' AND object_id = OBJECT_ID('DC_Projects'))
      ALTER TABLE DC_Projects ADD category VARCHAR(50);

      IF NOT EXISTS (SELECT * FROM sys.columns WHERE name = 'category_key' AND object_id = OBJECT_ID('DC_Projects'))
      ALTER TABLE DC_Projects ADD category_key VARCHAR(50);

      -- Add priority column if not exists (for existing databases)
      IF NOT EXISTS (SELECT * FROM sys.columns WHERE name = 'priority' AND object_id = OBJECT_ID('DC_Projects'))
      ALTER TABLE DC_Projects ADD priority VARCHAR(20);

      -- Add status column if not exists (for existing databases)
      IF NOT EXISTS (SELECT * FROM sys.columns WHERE name = 'status' AND object_id = OBJECT_ID('DC_Projects'))
      ALTER TABLE DC_Projects ADD status VARCHAR(50);

      -- Add maintenance_window_start column if not exists (for existing databases)
      IF NOT EXISTS (SELECT * FROM sys.columns WHERE name = 'maintenance_window_start' AND object_id = OBJECT_ID('DC_Projects'))
      ALTER TABLE DC_Projects ADD maintenance_window_start DATETIME;

      -- Add maintenance_window_end column if not exists (for existing databases)
      IF NOT EXISTS (SELECT * FROM sys.columns WHERE name = 'maintenance_window_end' AND object_id = OBJECT_ID('DC_Projects'))
      ALTER TABLE DC_Projects ADD maintenance_window_end DATETIME;

      -- Add expected_downtime_minutes column if not exists (for existing databases)
      IF NOT EXISTS (SELECT * FROM sys.columns WHERE name = 'expected_downtime_minutes' AND object_id = OBJECT_ID('DC_Projects'))
      ALTER TABLE DC_Projects ADD expected_downtime_minutes INT DEFAULT 0;

      -- Add rollback_plan column if not exists (for existing databases)
      IF NOT EXISTS (SELECT * FROM sys.columns WHERE name = 'rollback_plan' AND object_id = OBJECT_ID('DC_Projects'))
      ALTER TABLE DC_Projects ADD rollback_plan NVARCHAR(MAX);

      -- Add project_code column if not exists (for existing databases)
      IF NOT EXISTS (SELECT * FROM sys.columns WHERE name = 'project_code' AND object_id = OBJECT_ID('DC_Projects'))
      ALTER TABLE DC_Projects ADD project_code VARCHAR(50);

      -- Add created_by column if not exists (for existing databases)
      IF NOT EXISTS (SELECT * FROM sys.columns WHERE name = 'created_by' AND object_id = OBJECT_ID('DC_Projects'))
      ALTER TABLE DC_Projects ADD created_by INT;

      IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'DC_Checklists')
      CREATE TABLE DC_Checklists (
        id INT IDENTITY(1,1) PRIMARY KEY,
        project_id INT NOT NULL,
        step_number INT NOT NULL,
        stage VARCHAR(50) NOT NULL,
        task_description NVARCHAR(MAX) NOT NULL,
        assigned_to INT NULL,
        is_completed BIT DEFAULT 0,
        completed_by INT NULL,
        completed_at DATETIME NULL,
        notes NVARCHAR(MAX) NULL
      );

      IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'DC_ChecklistTemplates')
      CREATE TABLE DC_ChecklistTemplates (
        id INT IDENTITY(1,1) PRIMARY KEY,
        project_type VARCHAR(50) NULL,
        category_key VARCHAR(50) NULL,
        service_key VARCHAR(50) NULL,
        step_number INT NOT NULL,
        stage VARCHAR(50) NOT NULL,
        task_description NVARCHAR(MAX) NOT NULL,
        assignee_role VARCHAR(20) NOT NULL,
        is_active BIT NOT NULL DEFAULT 1,
        created_at DATETIME NOT NULL DEFAULT GETDATE()
      );

      IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'DC_ActivityLogs')
      CREATE TABLE DC_ActivityLogs (
        id INT IDENTITY(1,1) PRIMARY KEY,
        project_id INT NULL,
        user_id INT NULL,
        action VARCHAR(100) NOT NULL,
        details NVARCHAR(MAX) NULL,
        created_at DATETIME DEFAULT GETDATE()
      );

      IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'DC_Categories')
      CREATE TABLE DC_Categories (
        id INT IDENTITY(1,1) PRIMARY KEY,
        category_key VARCHAR(50) NOT NULL UNIQUE,
        name NVARCHAR(100) NOT NULL,
        short_label NVARCHAR(50) NOT NULL,
        code_prefix VARCHAR(20) NOT NULL,
        category_type VARCHAR(50) NULL,
        service_key VARCHAR(50) NULL,
        badge NVARCHAR(50),
        description NVARCHAR(MAX),
        color VARCHAR(100) DEFAULT 'blue',
        icon VARCHAR(50) DEFAULT 'Layers',
        display_order INT DEFAULT 0,
        is_active BIT DEFAULT 1,
        created_at DATETIME DEFAULT GETDATE(),
        updated_at DATETIME DEFAULT GETDATE()
      );

      IF COL_LENGTH('DC_Categories', 'category_type') IS NULL
      ALTER TABLE DC_Categories ADD category_type VARCHAR(50) NULL;

      IF COL_LENGTH('DC_Categories', 'service_key') IS NULL
      ALTER TABLE DC_Categories ADD service_key VARCHAR(50) NULL;

      IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'DC_CategoryDocuments')
      CREATE TABLE DC_CategoryDocuments (
        id INT IDENTITY(1,1) PRIMARY KEY,
        category_id INT NOT NULL,
        tag_name NVARCHAR(100) NOT NULL,
        file_name NVARCHAR(255) NOT NULL,
        file_path NVARCHAR(500) NOT NULL,
        mime_type VARCHAR(100),
        file_size INT,
        caption NVARCHAR(255),
        uploaded_by INT,
        created_at DATETIME DEFAULT GETDATE(),
        CONSTRAINT FK_CategoryDocuments_Category FOREIGN KEY (category_id) REFERENCES DC_Categories(id) ON DELETE CASCADE
      );

      IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'DC_Services')
      CREATE TABLE DC_Services (
        id INT IDENTITY(1,1) PRIMARY KEY,
        service_key VARCHAR(50) NOT NULL UNIQUE,
        name NVARCHAR(100) NOT NULL,
        icon VARCHAR(50) DEFAULT 'Server',
        description NVARCHAR(MAX),
        display_order INT DEFAULT 0,
        is_active BIT DEFAULT 1,
        created_at DATETIME DEFAULT GETDATE(),
        updated_at DATETIME DEFAULT GETDATE()
      );

      IF COL_LENGTH('DC_Services', 'updated_at') IS NULL
      ALTER TABLE DC_Services ADD updated_at DATETIME DEFAULT GETDATE();

      IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'DC_Locations')
      CREATE TABLE DC_Locations (
        id INT IDENTITY(1,1) PRIMARY KEY,
        location_key VARCHAR(50) NOT NULL UNIQUE,
        name NVARCHAR(100) NOT NULL,
        short_label NVARCHAR(50) NOT NULL,
        building NVARCHAR(100) NOT NULL,
        floor VARCHAR(50) NOT NULL,
        room VARCHAR(50) NOT NULL,
        rack NVARCHAR(100),
        description NVARCHAR(MAX),
        color VARCHAR(100) DEFAULT 'blue',
        icon VARCHAR(50) DEFAULT 'MapPin',
        display_order INT DEFAULT 0,
        is_active BIT DEFAULT 1,
        created_at DATETIME DEFAULT GETDATE(),
        updated_at DATETIME DEFAULT GETDATE()
      );

      IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'DC_ProjectImages')
      CREATE TABLE DC_ProjectImages (
        id INT IDENTITY(1,1) PRIMARY KEY,
        project_id INT NOT NULL,
        file_name NVARCHAR(255) NOT NULL,
        file_path NVARCHAR(500) NOT NULL,
        mime_type VARCHAR(100),
        file_size INT,
        caption NVARCHAR(255),
        uploaded_by INT,
        created_at DATETIME DEFAULT GETDATE(),
        CONSTRAINT FK_ProjectImages_Projects FOREIGN KEY (project_id) REFERENCES DC_Projects(id) ON DELETE CASCADE
      );
    `);

    await req.query(fs.readFileSync(path.join(__dirname, '../scripts/migrateChecklistTemplateScopes.sql'), 'utf8'));
    await req.query(fs.readFileSync(path.join(__dirname, '../scripts/migrateChecklistTemplateIndexes.sql'), 'utf8'));
    await req.query(fs.readFileSync(path.join(__dirname, '../scripts/seedChecklistTemplates.sql'), 'utf8'));

    await req.query(`
      CREATE OR ALTER PROCEDURE sp_GetCategories
      AS
      BEGIN
        SET NOCOUNT ON;
        SELECT * FROM DC_Categories WHERE is_active = 1 ORDER BY display_order ASC, id ASC;
      END;
    `);

    await req.query(`
      CREATE OR ALTER PROCEDURE sp_CreateCategory
        @category_key VARCHAR(50),
        @name NVARCHAR(100),
        @short_label NVARCHAR(50),
        @code_prefix VARCHAR(20),
        @badge NVARCHAR(50) = NULL,
        @description NVARCHAR(MAX) = NULL,
        @color VARCHAR(100) = 'blue',
        @icon VARCHAR(50) = 'Layers'
      AS
      BEGIN
        SET NOCOUNT ON;
        INSERT INTO DC_Categories (category_key, name, short_label, code_prefix, badge, description, color, icon, display_order)
        VALUES (UPPER(@category_key), @name, @short_label, UPPER(@code_prefix), @badge, @description, @color, @icon,
          (SELECT ISNULL(MAX(display_order), 0) + 1 FROM DC_Categories));
        SELECT * FROM DC_Categories WHERE id = SCOPE_IDENTITY();
      END;
    `);

    await req.query(`
      CREATE OR ALTER PROCEDURE sp_UpdateCategory
        @id INT,
        @name NVARCHAR(100),
        @short_label NVARCHAR(50),
        @code_prefix VARCHAR(20),
        @badge NVARCHAR(50) = NULL,
        @description NVARCHAR(MAX) = NULL,
        @color VARCHAR(100) = 'blue',
        @icon VARCHAR(50) = 'Layers'
      AS
      BEGIN
        SET NOCOUNT ON;
        UPDATE DC_Categories
        SET name = @name, short_label = @short_label, code_prefix = UPPER(@code_prefix),
            badge = @badge, description = @description, color = @color, icon = @icon, updated_at = GETDATE()
        WHERE id = @id;
        SELECT * FROM DC_Categories WHERE id = @id;
      END;
    `);

    await req.query(`
      CREATE OR ALTER PROCEDURE sp_DeleteCategory
        @id INT
      AS
      BEGIN
        SET NOCOUNT ON;
        UPDATE DC_Categories SET is_active = 0, updated_at = GETDATE() WHERE id = @id;
        SELECT @@ROWCOUNT as affected;
      END;
    `);

    // Stored Procedures for Category Documents
    await req.query(`
      CREATE OR ALTER PROCEDURE sp_GetCategoryDocuments
        @category_id INT
      AS
      BEGIN
        SET NOCOUNT ON;
        SELECT * FROM DC_CategoryDocuments WHERE category_id = @category_id ORDER BY created_at DESC;
      END;
    `);

    await req.query(`
      CREATE OR ALTER PROCEDURE sp_CreateCategoryDocument
        @category_id INT,
        @tag_name NVARCHAR(100),
        @file_name NVARCHAR(255),
        @file_path NVARCHAR(500),
        @mime_type VARCHAR(100),
        @file_size INT,
        @caption NVARCHAR(255),
        @uploaded_by INT
      AS
      BEGIN
        SET NOCOUNT ON;
        INSERT INTO DC_CategoryDocuments (category_id, tag_name, file_name, file_path, mime_type, file_size, caption, uploaded_by)
        VALUES (@category_id, @tag_name, @file_name, @file_path, @mime_type, @file_size, @caption, @uploaded_by);
        SELECT * FROM DC_CategoryDocuments WHERE id = SCOPE_IDENTITY();
      END;
    `);

    await req.query(`
      CREATE OR ALTER PROCEDURE sp_DeleteCategoryDocument
        @id INT
      AS
      BEGIN
        SET NOCOUNT ON;
        DELETE FROM DC_CategoryDocuments WHERE id = @id;
        SELECT @@ROWCOUNT as affected;
      END;
    `);

    await req.query(`
      CREATE OR ALTER PROCEDURE sp_GenerateCategoryUID
        @category_key VARCHAR(50),
        @year INT = NULL
      AS
      BEGIN
        SET NOCOUNT ON;
        IF @year IS NULL SET @year = YEAR(GETDATE());
        DECLARE @prefix VARCHAR(20);
        SELECT TOP 1 @prefix = code_prefix FROM DC_Categories WHERE category_key = @category_key;
        IF @prefix IS NULL SET @prefix = LEFT(@category_key, 3);
        
        DECLARE @count INT;
        SELECT @count = COUNT(*) FROM DC_Projects 
        WHERE project_code LIKE @prefix + '-' + CAST(@year AS VARCHAR) + '-%';

        SELECT @prefix + '-' + CAST(@year AS VARCHAR) + '-' + RIGHT('000' + CAST(@count + 1 AS VARCHAR), 3) AS project_code;
      END;
    `);

    // Stored Procedures for Services
    await req.query(`
      CREATE OR ALTER PROCEDURE sp_GetServices
      AS
      BEGIN
        SET NOCOUNT ON;
        SELECT * FROM DC_Services WHERE is_active = 1 ORDER BY display_order ASC, id ASC;
      END;
    `);

    await req.query(`
      CREATE OR ALTER PROCEDURE sp_CreateService
        @service_key VARCHAR(50),
        @name NVARCHAR(100),
        @icon VARCHAR(50) = 'Server',
        @description NVARCHAR(MAX) = NULL
      AS
      BEGIN
        SET NOCOUNT ON;
        INSERT INTO DC_Services (service_key, name, icon, description, display_order)
        VALUES (UPPER(@service_key), @name, @icon, @description,
          (SELECT ISNULL(MAX(display_order), 0) + 1 FROM DC_Services));
        SELECT * FROM DC_Services WHERE id = SCOPE_IDENTITY();
      END;
    `);

    await req.query(`
      CREATE OR ALTER PROCEDURE sp_UpdateService
        @id INT,
        @service_key VARCHAR(50),
        @name NVARCHAR(100),
        @icon VARCHAR(50) = 'Server',
        @description NVARCHAR(MAX) = NULL
      AS
      BEGIN
        SET NOCOUNT ON;
        UPDATE DC_Services
        SET service_key = UPPER(@service_key), name = @name, icon = @icon,
            description = @description, updated_at = GETDATE()
        WHERE id = @id;
        SELECT * FROM DC_Services WHERE id = @id;
      END;
    `);

    await req.query(`
      CREATE OR ALTER PROCEDURE sp_DeleteService
        @id INT
      AS
      BEGIN
        SET NOCOUNT ON;
        UPDATE DC_Services SET is_active = 0, updated_at = GETDATE() WHERE id = @id;
        SELECT @@ROWCOUNT as affected;
      END;
    `);

    // Stored Procedures for Locations
    await req.query(`
      CREATE OR ALTER PROCEDURE sp_GetLocations
      AS
      BEGIN
        SET NOCOUNT ON;
        SELECT * FROM DC_Locations WHERE is_active = 1 ORDER BY display_order ASC, id ASC;
      END;
    `);

    await req.query(`
      CREATE OR ALTER PROCEDURE sp_CreateLocation
        @location_key VARCHAR(50),
        @name NVARCHAR(100),
        @short_label NVARCHAR(50),
        @building NVARCHAR(100),
        @floor VARCHAR(50),
        @room VARCHAR(50),
        @rack NVARCHAR(100) = NULL,
        @description NVARCHAR(MAX) = NULL,
        @color VARCHAR(100) = 'blue',
        @icon VARCHAR(50) = 'MapPin'
      AS
      BEGIN
        SET NOCOUNT ON;
        INSERT INTO DC_Locations (location_key, name, short_label, building, floor, room, rack, description, color, icon, display_order)
        VALUES (UPPER(@location_key), @name, @short_label, @building, @floor, @room, @rack, @description, @color, @icon,
          (SELECT ISNULL(MAX(display_order), 0) + 1 FROM DC_Locations));
        SELECT * FROM DC_Locations WHERE id = SCOPE_IDENTITY();
      END;
    `);

    await req.query(`
      CREATE OR ALTER PROCEDURE sp_UpdateLocation
        @id INT,
        @location_key VARCHAR(50),
        @name NVARCHAR(100),
        @short_label NVARCHAR(50),
        @building NVARCHAR(100),
        @floor VARCHAR(50),
        @room VARCHAR(50),
        @rack NVARCHAR(100) = NULL,
        @description NVARCHAR(MAX) = NULL,
        @color VARCHAR(100) = 'blue',
        @icon VARCHAR(50) = 'MapPin'
      AS
      BEGIN
        SET NOCOUNT ON;
        UPDATE DC_Locations
        SET location_key = UPPER(@location_key), name = @name, short_label = @short_label,
            building = @building, floor = @floor, room = @room, rack = @rack,
            description = @description, color = @color, icon = @icon, updated_at = GETDATE()
        WHERE id = @id;
        SELECT * FROM DC_Locations WHERE id = @id;
      END;
    `);

    await req.query(`
      CREATE OR ALTER PROCEDURE sp_DeleteLocation
        @id INT
      AS
      BEGIN
        SET NOCOUNT ON;
        UPDATE DC_Locations SET is_active = 0, updated_at = GETDATE() WHERE id = @id;
        SELECT @@ROWCOUNT as affected;
      END;
    `);

    // Stored Procedures for Users
    await req.query(`
      CREATE OR ALTER PROCEDURE sp_GetUsers
      AS
      BEGIN
        SET NOCOUNT ON;
        SELECT id, username, full_name, email, role, title, phone, avatar, status, default_project_role_key
        FROM DC_Users ORDER BY id ASC;
      END;
    `);

    await req.query(`
      CREATE OR ALTER PROCEDURE sp_GetUserById
        @id INT
      AS
      BEGIN
        SET NOCOUNT ON;
        SELECT id, username, full_name, email, role, title, phone, avatar, status, default_project_role_key
        FROM DC_Users WHERE id = @id;
      END;
    `);

    await req.query(`
      CREATE OR ALTER PROCEDURE sp_CreateUser
        @username VARCHAR(100),
        @full_name NVARCHAR(150),
        @email VARCHAR(150),
        @role VARCHAR(50),
        @title NVARCHAR(150),
        @phone VARCHAR(50),
        @avatar VARCHAR(10),
        @status VARCHAR(50),
        @password_hash VARCHAR(255),
        @default_project_role_key VARCHAR(100)
      AS
      BEGIN
        SET NOCOUNT ON;
        INSERT INTO DC_Users (username, full_name, email, role, title, phone, avatar, status, password_hash, default_project_role_key)
        VALUES (@username, @full_name, @email, @role, @title, @phone, @avatar, @status, @password_hash, @default_project_role_key);
        SELECT id, username, full_name, email, role, title, phone, avatar, status, default_project_role_key
        FROM DC_Users WHERE id = SCOPE_IDENTITY();
      END;
    `);

    await req.query(`
      CREATE OR ALTER PROCEDURE sp_UpdateUser
        @id INT,
        @username VARCHAR(100),
        @full_name NVARCHAR(150),
        @email VARCHAR(150),
        @role VARCHAR(50),
        @title NVARCHAR(150),
        @phone VARCHAR(50),
        @password_hash VARCHAR(255),
        @default_project_role_key VARCHAR(100)
      AS
      BEGIN
        SET NOCOUNT ON;
        UPDATE DC_Users
        SET username = @username, full_name = @full_name, email = @email, role = @role,
            title = @title, phone = @phone, default_project_role_key = @default_project_role_key,
            password_hash = CASE WHEN @password_hash IS NULL THEN password_hash ELSE @password_hash END
        WHERE id = @id;
        SELECT id, username, full_name, email, role, title, phone, avatar, status, default_project_role_key
        FROM DC_Users WHERE id = @id;
      END;
    `);

    await req.query(`
      CREATE OR ALTER PROCEDURE sp_DeleteUser
        @id INT
      AS
      BEGIN
        SET NOCOUNT ON;
        DELETE FROM DC_Users WHERE id = @id;
        SELECT @@ROWCOUNT as affected;
      END;
    `);

    // Stored Procedures for Assets
    await req.query(`
      CREATE OR ALTER PROCEDURE sp_GetAssets
      AS
      BEGIN
        SET NOCOUNT ON;
        SELECT * FROM DC_Assets ORDER BY id ASC;
      END;
    `);

    await req.query(`
      CREATE OR ALTER PROCEDURE sp_GetAssetById
        @id INT
      AS
      BEGIN
        SET NOCOUNT ON;
        SELECT * FROM DC_Assets WHERE id = @id;
      END;
    `);

    await req.query(`
      CREATE OR ALTER PROCEDURE sp_CreateAsset
        @asset_tag VARCHAR(100),
        @name NVARCHAR(150),
        @asset_type VARCHAR(50),
        @rack_location NVARCHAR(100),
        @ip_address VARCHAR(100),
        @management_ip VARCHAR(100),
        @os_firmware_version NVARCHAR(100),
        @serial_number VARCHAR(100),
        @specs NVARCHAR(MAX),
        @status VARCHAR(50)
      AS
      BEGIN
        SET NOCOUNT ON;
        INSERT INTO DC_Assets (asset_tag, name, asset_type, rack_location, ip_address, management_ip, os_firmware_version, serial_number, specs, status)
        VALUES (@asset_tag, @name, @asset_type, @rack_location, @ip_address, @management_ip, @os_firmware_version, @serial_number, @specs, @status);
        SELECT * FROM DC_Assets WHERE id = SCOPE_IDENTITY();
      END;
    `);

    await req.query(`
      CREATE OR ALTER PROCEDURE sp_UpdateAsset
        @id INT,
        @asset_tag VARCHAR(100),
        @name NVARCHAR(150),
        @asset_type VARCHAR(50),
        @rack_location NVARCHAR(100),
        @ip_address VARCHAR(100),
        @management_ip VARCHAR(100),
        @os_firmware_version NVARCHAR(100),
        @serial_number VARCHAR(100),
        @specs NVARCHAR(MAX),
        @status VARCHAR(50)
      AS
      BEGIN
        SET NOCOUNT ON;
        UPDATE DC_Assets
        SET asset_tag = @asset_tag, name = @name, asset_type = @asset_type, rack_location = @rack_location,
            ip_address = @ip_address, management_ip = @management_ip, os_firmware_version = @os_firmware_version,
            serial_number = @serial_number, specs = @specs, status = @status
        WHERE id = @id;
        SELECT * FROM DC_Assets WHERE id = @id;
      END;
    `);

    await req.query(`
      CREATE OR ALTER PROCEDURE sp_DeleteAsset
        @id INT
      AS
      BEGIN
        SET NOCOUNT ON;
        DELETE FROM DC_Assets WHERE id = @id;
        SELECT @@ROWCOUNT as affected;
      END;
    `);

    // Stored Procedures for Projects
    await req.query(`
      CREATE OR ALTER PROCEDURE sp_GetProjects
      AS
      BEGIN
        SET NOCOUNT ON;
        SELECT * FROM DC_Projects ORDER BY created_at DESC;
      END;
    `);

    await req.query(`
      CREATE OR ALTER PROCEDURE sp_GetProjectById
        @id INT
      AS
      BEGIN
        SET NOCOUNT ON;
        SELECT * FROM DC_Projects WHERE id = @id;
      END;
    `);

    await req.query(`
      CREATE OR ALTER PROCEDURE sp_CreateProject
        @project_code VARCHAR(50),
        @title NVARCHAR(255),
        @description NVARCHAR(MAX),
        @project_type VARCHAR(50),
        @category VARCHAR(50),
        @domain VARCHAR(50),
        @priority VARCHAR(20),
        @status VARCHAR(50),
        @maintenance_window_start DATETIME,
        @maintenance_window_end DATETIME,
        @expected_downtime_minutes INT,
        @rollback_plan NVARCHAR(MAX),
        @assigned_staff_ids VARCHAR(255),
        @linked_location_ids VARCHAR(255),
        @created_by INT
      AS
      BEGIN
        SET NOCOUNT ON;
        INSERT INTO DC_Projects (project_code, title, description, project_type, category, domain, priority, status,
          maintenance_window_start, maintenance_window_end, expected_downtime_minutes, rollback_plan,
          assigned_staff_ids, linked_location_ids, created_by)
        VALUES (@project_code, @title, @description, @project_type, @category, @domain, @priority, @status,
          @maintenance_window_start, @maintenance_window_end, @expected_downtime_minutes, @rollback_plan,
          @assigned_staff_ids, @linked_location_ids, @created_by);
        SELECT * FROM DC_Projects WHERE id = SCOPE_IDENTITY();
      END;
    `);

    await req.query(`
      CREATE OR ALTER PROCEDURE sp_UpdateProject
        @id INT,
        @title NVARCHAR(255),
        @description NVARCHAR(MAX),
        @project_type VARCHAR(50),
        @category VARCHAR(50),
        @domain VARCHAR(50),
        @priority VARCHAR(20),
        @status VARCHAR(50),
        @maintenance_window_start DATETIME,
        @maintenance_window_end DATETIME,
        @expected_downtime_minutes INT,
        @rollback_plan NVARCHAR(MAX),
        @assigned_staff_ids VARCHAR(255),
        @linked_location_ids VARCHAR(255)
      AS
      BEGIN
        SET NOCOUNT ON;
        UPDATE DC_Projects
        SET title = @title, description = @description, project_type = @project_type, category = @category,
            domain = @domain, priority = @priority, status = @status,
            maintenance_window_start = @maintenance_window_start, maintenance_window_end = @maintenance_window_end,
            expected_downtime_minutes = @expected_downtime_minutes, rollback_plan = @rollback_plan,
            assigned_staff_ids = @assigned_staff_ids, linked_location_ids = @linked_location_ids, updated_at = GETDATE()
        WHERE id = @id;
        SELECT * FROM DC_Projects WHERE id = @id;
      END;
    `);

    await req.query(`
      CREATE OR ALTER PROCEDURE sp_DeleteProject
        @id INT
      AS
      BEGIN
        SET NOCOUNT ON;
        DELETE FROM DC_Projects WHERE id = @id;
        SELECT @@ROWCOUNT as affected;
      END;
    `);

    // Stored Procedures for Checklists
    await req.query(`
      CREATE OR ALTER PROCEDURE sp_GetChecklistsByProject
        @project_id INT
      AS
      BEGIN
        SET NOCOUNT ON;
        SELECT * FROM DC_Checklists WHERE project_id = @project_id ORDER BY step_number ASC;
      END;
    `);

    await req.query(`
      CREATE OR ALTER PROCEDURE sp_AddChecklistStep
        @project_id INT,
        @step_number INT,
        @stage VARCHAR(50),
        @task_description NVARCHAR(MAX),
        @assigned_to INT,
        @is_completed BIT,
        @completed_by INT,
        @completed_at DATETIME,
        @notes NVARCHAR(MAX)
      AS
      BEGIN
        SET NOCOUNT ON;
        INSERT INTO DC_Checklists (project_id, step_number, stage, task_description, assigned_to, is_completed, completed_by, completed_at, notes)
        VALUES (@project_id, @step_number, @stage, @task_description, @assigned_to, @is_completed, @completed_by, @completed_at, @notes);
        SELECT * FROM DC_Checklists WHERE id = SCOPE_IDENTITY();
      END;
    `);

    await req.query(`
      CREATE OR ALTER PROCEDURE sp_UpdateChecklistStep
        @id INT,
        @is_completed BIT,
        @notes NVARCHAR(MAX),
        @completed_by INT,
        @completed_at DATETIME
      AS
      BEGIN
        SET NOCOUNT ON;
        UPDATE DC_Checklists
        SET is_completed = @is_completed, notes = @notes, completed_by = @completed_by, completed_at = @completed_at
        WHERE id = @id;
        SELECT * FROM DC_Checklists WHERE id = @id;
      END;
    `);

    // Stored Procedures for Activity Logs
    await req.query(`
      CREATE OR ALTER PROCEDURE sp_CreateActivityLog
        @project_id INT,
        @user_id INT,
        @action VARCHAR(100),
        @details NVARCHAR(MAX)
      AS
      BEGIN
        SET NOCOUNT ON;
        INSERT INTO DC_ActivityLogs (project_id, user_id, action, details)
        VALUES (@project_id, @user_id, @action, @details);
      END;
    `);

    await req.query(`
      CREATE OR ALTER PROCEDURE sp_GetActivityLogsByProject
        @project_id INT
      AS
      BEGIN
        SET NOCOUNT ON;
        SELECT * FROM DC_ActivityLogs WHERE project_id = @project_id ORDER BY created_at DESC;
      END;
    `);

    // Stored Procedures for Project Images
    await req.query(`
      CREATE OR ALTER PROCEDURE sp_GetProjectImages
        @project_id INT
      AS
      BEGIN
        SET NOCOUNT ON;
        SELECT * FROM DC_ProjectImages WHERE project_id = @project_id ORDER BY created_at DESC;
      END;
    `);

    await req.query(`
      CREATE OR ALTER PROCEDURE sp_CreateProjectImage
        @project_id INT,
        @file_name NVARCHAR(255),
        @file_path NVARCHAR(500),
        @mime_type VARCHAR(100),
        @file_size INT,
        @caption NVARCHAR(255),
        @uploaded_by INT
      AS
      BEGIN
        SET NOCOUNT ON;
        INSERT INTO DC_ProjectImages (project_id, file_name, file_path, mime_type, file_size, caption, uploaded_by)
        VALUES (@project_id, @file_name, @file_path, @mime_type, @file_size, @caption, @uploaded_by);
        SELECT * FROM DC_ProjectImages WHERE id = SCOPE_IDENTITY();
      END;
    `);

    await req.query(`
      CREATE OR ALTER PROCEDURE sp_DeleteProjectImage
        @id INT
      AS
      BEGIN
        SET NOCOUNT ON;
        DELETE FROM DC_ProjectImages WHERE id = @id;
        SELECT @@ROWCOUNT as affected;
      END;
    `);

    // Stored Procedures for Stats
    await req.query(`
      CREATE OR ALTER PROCEDURE sp_GetStats
      AS
      BEGIN
        SET NOCOUNT ON;
        SELECT
          (SELECT COUNT(*) FROM DC_Projects) as total_projects,
          (SELECT COUNT(*) FROM DC_Projects WHERE status IN ('IN_PROGRESS', 'INPROCESS')) as in_progress_projects,
          (SELECT COUNT(*) FROM DC_Projects WHERE status IN ('PLANNED', 'PLANNING')) as planned_projects,
          (SELECT COUNT(*) FROM DC_Projects WHERE status = 'COMPLETED') as completed_projects,
          (SELECT COUNT(*) FROM DC_Projects WHERE priority = 'CRITICAL' AND status != 'COMPLETED') as critical_projects,
          (SELECT COUNT(*) FROM DC_Assets) as total_assets,
          (SELECT COUNT(*) FROM DC_Users) as total_staff;
      END;
    `);

    await req.query(`
      CREATE OR ALTER PROCEDURE sp_GetStatsByCategory
      AS
      BEGIN
        SET NOCOUNT ON;
        SELECT category, COUNT(*) as count FROM DC_Projects GROUP BY category;
      END;
    `);

    await req.query(`
      CREATE OR ALTER PROCEDURE sp_GetStatsByService
      AS
      BEGIN
        SET NOCOUNT ON;
        SELECT domain, COUNT(*) as count FROM DC_Projects GROUP BY domain;
      END;
    `);

    await req.query(`
      CREATE OR ALTER PROCEDURE sp_GetStatsByType
      AS
      BEGIN
        SET NOCOUNT ON;
        SELECT project_type, COUNT(*) as count FROM DC_Projects GROUP BY project_type;
      END;
    `);

    await req.query(`
      CREATE OR ALTER PROCEDURE sp_GetUpcomingMaintenanceWindows
      AS
      BEGIN
        SET NOCOUNT ON;
        SELECT TOP 5 * FROM DC_Projects
        WHERE category = 'MAINTENANCE' AND maintenance_window_start IS NOT NULL AND status != 'COMPLETED'
        ORDER BY maintenance_window_start ASC;
      END;
    `);

    await req.query(`
      CREATE OR ALTER PROCEDURE sp_GetRecentActivities
      AS
      BEGIN
        SET NOCOUNT ON;
        SELECT TOP 8 * FROM DC_ActivityLogs ORDER BY created_at DESC;
      END;
    `);

    console.log('[DC-OPS] MSSQL tables verified/created successfully.');
  } catch (e) {
    console.error('[DC-OPS] MSSQL table initialization warning:', e.message);
    throw e;
  }
}

async function ensureDualProgressSchema() {
  const pool = await getPool();
  await pool.request().query(`
    IF OBJECT_ID(N'dbo.DC_Staff_Checklist_Progress', N'U') IS NULL
    BEGIN
      CREATE TABLE dbo.DC_Staff_Checklist_Progress (
        project_id INT NOT NULL,
        staff_id INT NOT NULL,
        step_id INT NOT NULL,
        is_completed BIT NOT NULL CONSTRAINT DF_DC_Staff_Checklist_Progress_is_completed DEFAULT 0,
        completed_at DATETIME NULL,
        CONSTRAINT PK_DC_Staff_Checklist_Progress PRIMARY KEY (project_id, staff_id, step_id),
        CONSTRAINT FK_DC_Staff_Checklist_Progress_Projects
          FOREIGN KEY (project_id) REFERENCES dbo.DC_Projects(id) ON DELETE CASCADE,
        CONSTRAINT FK_DC_Staff_Checklist_Progress_Users
          FOREIGN KEY (staff_id) REFERENCES dbo.DC_Users(id) ON DELETE CASCADE,
        CONSTRAINT FK_DC_Staff_Checklist_Progress_Checklists
          FOREIGN KEY (step_id) REFERENCES dbo.DC_Checklists(id) ON DELETE CASCADE
      );
    END;

    IF NOT EXISTS (
      SELECT 1
      FROM sys.columns
      WHERE object_id = OBJECT_ID(N'dbo.DC_Projects')
        AND name = N'primary_staff_ids'
    )
    BEGIN
      ALTER TABLE dbo.DC_Projects ADD primary_staff_ids VARCHAR(255) NULL;
    END;

    IF COL_LENGTH('dbo.DC_Projects', 'checklist_approved_by') IS NULL
      ALTER TABLE dbo.DC_Projects ADD checklist_approved_by INT NULL;
  `);

  await pool.request().query(`
    ;WITH AssignedStaff AS (
      SELECT
        project.id,
        COUNT(*) AS assigned_count,
        COUNT(DISTINCT TRY_CONVERT(INT, staff.value)) AS valid_staff_count,
        MAX(CASE WHEN staff.[key] = '0' THEN TRY_CONVERT(INT, staff.value) END) AS first_staff_id,
        MAX(CASE WHEN staff.[key] = '1' THEN TRY_CONVERT(INT, staff.value) END) AS second_staff_id
      FROM dbo.DC_Projects AS project
      CROSS APPLY OPENJSON(
        CASE WHEN ISJSON(project.assigned_staff_ids) = 1 THEN project.assigned_staff_ids ELSE '[]' END
      ) AS staff
      WHERE project.primary_staff_ids IS NULL
      GROUP BY project.id
    )
    UPDATE project
    SET primary_staff_ids = CONCAT(assigned.first_staff_id, ',', assigned.second_staff_id)
    FROM dbo.DC_Projects AS project
    INNER JOIN AssignedStaff AS assigned ON assigned.id = project.id
    WHERE project.primary_staff_ids IS NULL
      AND assigned.assigned_count = 2
      AND assigned.valid_staff_count = 2
      AND assigned.first_staff_id <> assigned.second_staff_id;
  `);

  await pool.request().query(`
    INSERT INTO dbo.DC_Staff_Checklist_Progress
      (project_id, staff_id, step_id, is_completed, completed_at)
    SELECT checklist.project_id, checklist.completed_by, checklist.id, 1, checklist.completed_at
    FROM dbo.DC_Checklists AS checklist
    INNER JOIN dbo.DC_Projects AS project ON project.id = checklist.project_id
    INNER JOIN dbo.DC_Users AS users ON users.id = checklist.completed_by AND users.role <> 'ADMIN'
    CROSS APPLY STRING_SPLIT(ISNULL(project.primary_staff_ids, ''), ',') AS staff
    WHERE checklist.is_completed = 1
      AND checklist.completed_by IS NOT NULL
      AND TRY_CONVERT(INT, staff.value) = checklist.completed_by
      AND NOT EXISTS (
        SELECT 1
        FROM dbo.DC_Staff_Checklist_Progress AS progress
        WHERE progress.project_id = checklist.project_id
          AND progress.staff_id = checklist.completed_by
          AND progress.step_id = checklist.id
      );
  `);

  await pool.request().query(`
    CREATE OR ALTER PROCEDURE dbo.sp_GetStaffProgress
      @project_id INT
    AS
    BEGIN
      SET NOCOUNT ON;

      SELECT
        staff.staff_id,
        staff.user_role,
        checklist.id AS step_id,
        ISNULL(progress.is_completed, CASE
          WHEN staff.user_role <> 'ADMIN' AND checklist.is_completed = 1 AND checklist.completed_by = staff.staff_id THEN 1 ELSE 0
        END) AS is_completed,
        CASE WHEN progress.staff_id IS NOT NULL THEN progress.completed_at
          WHEN staff.user_role <> 'ADMIN' AND checklist.is_completed = 1 AND checklist.completed_by = staff.staff_id THEN checklist.completed_at
          ELSE NULL END AS completed_at
      FROM dbo.DC_Projects AS project
      CROSS APPLY (
        SELECT DISTINCT users.id AS staff_id, users.role AS user_role
        FROM OPENJSON(CASE WHEN ISJSON(project.assigned_staff_ids) = 1 THEN project.assigned_staff_ids ELSE '[]' END) AS assigned
        INNER JOIN dbo.DC_Users AS users ON users.id = TRY_CONVERT(INT, assigned.value)
      ) AS staff
      INNER JOIN dbo.DC_Checklists AS checklist
        ON checklist.project_id = project.id
      LEFT JOIN dbo.DC_Staff_Checklist_Progress AS progress
        ON progress.project_id = project.id
        AND progress.staff_id = staff.staff_id
        AND progress.step_id = checklist.id
      WHERE project.id = @project_id
      ORDER BY staff.staff_id, checklist.step_number, checklist.id;
    END;
  `);

  await pool.request().query(`
    CREATE OR ALTER PROCEDURE dbo.sp_UpdateStaffChecklistStep
      @project_id INT,
      @staff_id INT,
      @step_id INT,
      @is_completed BIT,
      @completed_at DATETIME = NULL
    AS
    BEGIN
      SET NOCOUNT ON;

      IF NOT EXISTS (
        SELECT 1 FROM dbo.DC_Users AS users
        WHERE users.id = @staff_id AND EXISTS (
            SELECT 1
            FROM dbo.DC_Projects AS project
            CROSS APPLY OPENJSON(CASE WHEN ISJSON(project.assigned_staff_ids) = 1 THEN project.assigned_staff_ids ELSE '[]' END) AS staff
            WHERE project.id = @project_id AND TRY_CONVERT(INT, staff.value) = @staff_id
        )
      )
      BEGIN
        RAISERROR('User is not assigned to this project', 16, 1);
        RETURN;
      END;

      IF NOT EXISTS (
        SELECT 1
        FROM dbo.DC_Checklists
        WHERE id = @step_id AND project_id = @project_id
      )
      BEGIN
        RAISERROR('Checklist step does not belong to this project', 16, 1);
        RETURN;
      END;

      SET XACT_ABORT ON;
      BEGIN TRANSACTION;
      MERGE dbo.DC_Staff_Checklist_Progress AS target
      USING (
        SELECT @project_id AS project_id, @staff_id AS staff_id, @step_id AS step_id
      ) AS source
      ON target.project_id = source.project_id
        AND target.staff_id = source.staff_id
        AND target.step_id = source.step_id
      WHEN MATCHED THEN
        UPDATE SET
          is_completed = @is_completed,
          completed_at = CASE WHEN @is_completed = 1 THEN @completed_at ELSE NULL END
      WHEN NOT MATCHED THEN
        INSERT (project_id, staff_id, step_id, is_completed, completed_at)
        VALUES (
          @project_id,
          @staff_id,
          @step_id,
          @is_completed,
          CASE WHEN @is_completed = 1 THEN @completed_at ELSE NULL END
        );
      UPDATE dbo.DC_Projects SET checklist_approved_by = NULL WHERE id = @project_id;
      COMMIT TRANSACTION;
    END;
  `);

  console.log('[DC-OPS] Dual-progress table and stored procedures verified/created successfully.');
}

async function seedInitialData() {
  try {
    const pool = await getPool();
    const usersCount = await pool.request().query('SELECT COUNT(*) as count FROM DC_Users');
    if (usersCount.recordset[0].count === 0) {
      console.log('[DC-OPS] Seeding initial users...');
      const adminHash = bcrypt.hashSync('admin123', 12);
      const engineerHash = bcrypt.hashSync('engineer123', 12);
      await (await getPool()).request().query(`
        INSERT INTO DC_Users (username, full_name, email, role, title, phone, avatar, status, password_hash) VALUES
        ('admin', 'Puneet Gupta', 'puneet.gupta@datacenter.local', 'ADMIN', 'DC Operations Administrator & Lead Architect', '+91 98765 43210', 'PG', 'ACTIVE', '${adminHash}'),
        ('rahul.s', 'Rahul Sharma', 'rahul.sharma@datacenter.local', 'STAFF', 'Senior Network Infrastructure Engineer', '+91 98111 22334', 'RS', 'ACTIVE', '${engineerHash}'),
        ('priya.n', 'Priya Nair', 'priya.nair@datacenter.local', 'STAFF', 'Virtualization & Hypervisor Specialist', '+91 98222 33445', 'PN', 'ACTIVE', '${engineerHash}'),
        ('amit.v', 'Amit Verma', 'amit.verma@datacenter.local', 'STAFF', 'Data Center Hardware & Field Tech', '+91 98333 44556', 'AV', 'ACTIVE', '${engineerHash}'),
        ('neha.p', 'Neha Patel', 'neha.patel@datacenter.local', 'STAFF', 'Systems & Firmware Compliance Specialist', '+91 98444 55667', 'NP', 'ACTIVE', '${engineerHash}')
      `);
    }

    const usersWithoutHashes = await pool.request().query(`
      SELECT id, username, role FROM DC_Users
      WHERE password_hash IS NULL OR LTRIM(RTRIM(password_hash)) = ''
    `);
    for (const user of usersWithoutHashes.recordset) {
      const password = String(user.role).toUpperCase() === 'ADMIN' ? 'admin123' : 'engineer123';
      await (await getPool()).request()
        .input('id', sql.Int, user.id)
        .input('password_hash', sql.VarChar(255), bcrypt.hashSync(password, 12))
        .query('UPDATE DC_Users SET password_hash = @password_hash WHERE id = @id');
    }

    const assetsCount = await (await getPool()).request().query('SELECT COUNT(*) as count FROM DC_Assets');
    if (assetsCount.recordset[0].count === 0) {
      console.log('[DC-OPS] Seeding initial assets...');
      await (await getPool()).request().query(`
        INSERT INTO DC_Assets (asset_tag, name, asset_type, rack_location, ip_address, management_ip, os_firmware_version, serial_number, specs, status) VALUES
        ('SRV-R04-U12', 'Dell PowerEdge R750 (App-Cluster-Node01)', 'SERVER', 'Rack A-04 (U12-U14)', '172.19.10.45', '172.19.100.45 (iDRAC9)', 'ESXi 8.0U2 / BIOS 1.9.2', 'CN-0ABC12-48220', '2x Xeon Gold 6330, 512GB RAM, 8x 3.84TB NVMe SSD', 'ACTIVE'),
        ('SRV-R04-U15', 'HPE ProLiant DL380 Gen10 (DB-Cluster-Primary)', 'SERVER', 'Rack A-04 (U15-U17)', '172.19.10.50', '172.19.100.50 (iLO 5)', 'RHEL 9.3 / BIOS 2.72', 'HP-890219-G10', '2x Xeon Platinum 8280, 1TB RAM, 24x 1.92TB SAS SSD', 'MAINTENANCE'),
        ('SW-SPINE-01', 'Cisco Nexus 9336C-FX2 (Spine Switch 01)', 'SWITCH', 'Rack B-01 (U40-U41)', '172.19.1.1', '172.19.100.1 (SSH Console)', 'NX-OS 10.3(4a)', 'FOC240801AB', '36-Port 40/100G QSFP28 Core Fabric', 'ACTIVE'),
        ('SW-LEAF-04', 'Cisco Nexus 93180YC-FX (ToR Leaf Switch)', 'SWITCH', 'Rack A-04 (U41-U42)', '172.19.1.14', '172.19.100.14 (SSH Console)', 'NX-OS 9.3(8) [Upgrade Required]', 'FOC231904CD', '48-Port 10/25G SFP28 + 6-Port 100G QSFP28 Uplinks', 'ACTIVE'),
        ('SAN-PURE-X50', 'Pure Storage FlashArray //X50 R3', 'STORAGE_SAN', 'Rack C-02 (U18-U21)', '172.19.20.10', '172.19.100.20 (Pure1 Mgmt)', 'Purity//FA 6.4.11', 'PURA-X50-8871', '147TB Raw NVMe Flash, 4x 32Gbps FC Ports per controller', 'ACTIVE'),
        ('LIC-VMW-VSPHERE', 'VMware vSphere Enterprise Plus (16 CPUs)', 'LICENSE', 'Virtual Fabric / DC License Server', '172.19.5.10', 'vCenter Server 8.0', 'vSphere 8.0 Key v8-ENT-PLUS-9901', 'LIC-VMW-2025-9982', 'Expires in 35 days (Renewal ticket DCP-2026-004 required)', 'WARNING')
      `);
    }

    const catCount = await (await getPool()).request().query('SELECT COUNT(*) as count FROM DC_Categories');
    if (catCount.recordset[0].count === 0) {
      console.log('[DC-OPS] Seeding initial categories...');
      await (await getPool()).request().query(`
        INSERT INTO DC_Categories (category_key, name, short_label, code_prefix, badge, description, color, icon, display_order) VALUES
        ('IMPLEMENTATION', 'Implementation Project', 'Implementation', 'IMP', 'New Deployment', 'New bare-metal/VM servers, application stacks, network fabrics, switches, wireless APs & cabling', 'purple', 'Rocket', 1),
        ('UPGRADATION', 'Upgradation Project', 'Upgradation', 'UPG', 'Upgrade & Scale', 'Hardware expansion (RAM/CPU/NVMe), switch NOS upgrades, 100G uplinks, wireless modernizations & cabling revamp', 'blue', 'Cpu', 2),
        ('MAINTENANCE', 'Maintenance of Services', 'Maintenance', 'MNT', 'Service & Health', 'Preventive servicing, thermal/PSU inspection, cable dressing & OTDR testing, RF surveys & system health audits', 'emerald', 'Wrench', 3);
      `);
    }

    const serviceCount = await (await getPool()).request().query('SELECT COUNT(*) as count FROM DC_Services');
    if (serviceCount.recordset[0].count === 0) {
      console.log('[DC-OPS] Seeding initial services...');
      await (await getPool()).request().query(`
        INSERT INTO DC_Services (service_key, name, icon, description, display_order) VALUES
        ('SERVER', 'Server', 'Server', 'Bare-metal, hypervisors & compute hardware', 1),
        ('APPLICATION', 'Application', 'Rocket', 'Enterprise apps, Kubernetes & software', 2),
        ('NETWORK', 'Network', 'Network', 'Core routing, spine-leaf & subnets', 3),
        ('SWITCH', 'Switch', 'Layers', 'ToR switches, port-channels & VLAN trunks', 4),
        ('WIRELESS', 'Wireless', 'Wifi', 'Wi-Fi APs, WLC & IoT telemetry', 5),
        ('CABLE_WORK', 'Cable Work', 'Cable', 'Fiber MPO/LC trunking & Cat6A patching', 6);
      `);
    }

    const locCount = await (await getPool()).request().query('SELECT COUNT(*) as count FROM DC_Locations');
    if (locCount.recordset[0].count === 0) {
      console.log('[DC-OPS] Seeding initial locations...');
      await (await getPool()).request().query(`
        INSERT INTO DC_Locations (location_key, name, short_label, building, floor, room, rack, description, color, icon, display_order) VALUES
        ('DC-A-R04', 'Data Center Row A Rack 04', 'DC-A-R04', 'Building A', '4', 'R04', 'Rack A-04', 'Primary server rack row A position 04', 'purple', 'MapPin', 1),
        ('DC-A-R05', 'Data Center Row A Rack 05', 'DC-A-R05', 'Building A', '4', 'R05', 'Rack A-05', 'Secondary server rack row A position 05', 'blue', 'MapPin', 2),
        ('DC-B-R01', 'Data Center Row B Rack 01', 'DC-B-R01', 'Building B', '1', 'R01', 'Rack B-01', 'Network switch rack row B position 01', 'emerald', 'MapPin', 3),
        ('DC-C-R02', 'Data Center Row C Rack 02', 'DC-C-R02', 'Building C', '2', 'R02', 'Rack C-02', 'Storage SAN rack row C position 02', 'cyan', 'MapPin', 4);
      `);
    }

    for (const role of DEFAULT_ROLE_SEEDS) {
      const existingRole = await pool.request()
        .input('role_key', sql.VarChar(100), role.roleKey)
        .query('SELECT id FROM DC_Roles WHERE role_key = @role_key');
      if (existingRole.recordset.length === 0) {
        await pool.request()
          .input('role_key', sql.VarChar(100), role.roleKey)
          .input('name', sql.NVarChar(100), role.name)
          .input('description', sql.NVarChar(500), role.description)
          .input('permissions_json', sql.NVarChar(sql.MAX), JSON.stringify(role.permissions))
          .input('category_keys_json', sql.NVarChar(sql.MAX), JSON.stringify(role.categoryKeys))
          .input('service_keys_json', sql.NVarChar(sql.MAX), JSON.stringify(role.serviceKeys))
          .query(`
            INSERT INTO DC_Roles
              (role_key, name, description, permissions_json, category_keys_json, service_keys_json)
            VALUES
              (@role_key, @name, @description, @permissions_json, @category_keys_json, @service_keys_json)
          `);
      }
    }
  } catch (e) {
    console.error('[DC-OPS] Seeding warning:', e.message);
  }
}

function parseJsonArray(str) {
  if (!str) return [];
  try {
    return JSON.parse(str);
  } catch {
    return [];
  }
}

function parseCsvIntArray(value) {
  if (!value) return [];
  return String(value)
    .split(',')
    .map((id) => Number(id.trim()))
    .filter((id) => Number.isInteger(id) && id > 0);
}

function stringifyArray(arr) {
  return JSON.stringify(arr || []);
}

function parseJsonObject(value) {
  if (!value) return {};
  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch (error) {
    return {};
  }
}

function toCamelUser(u) {
  return {
    id: u.id,
    username: u.username,
    fullName: u.full_name,
    email: u.email,
    role: u.role,
    title: u.title,
    phone: u.phone,
    avatar: u.avatar,
    status: u.status,
    defaultProjectRole: u.default_project_role_key || null,
    ...(u.password_hash ? { passwordHash: u.password_hash } : {})
  };
}

function toCamelRole(role) {
  return {
    id: role.id,
    roleKey: role.role_key,
    name: role.name,
    description: role.description,
    permissions: parseJsonArray(role.permissions_json),
    categoryKeys: parseJsonArray(role.category_keys_json),
    serviceKeys: parseJsonArray(role.service_keys_json),
    isActive: role.is_active === true || role.is_active === 1,
    createdBy: role.created_by,
    createdAt: role.created_at,
    updatedAt: role.updated_at
  };
}

function toCamelAsset(a) {
  return {
    id: a.id,
    assetTag: a.asset_tag,
    name: a.name,
    assetType: a.asset_type,
    rackLocation: a.rack_location,
    ipAddress: a.ip_address,
    managementIp: a.management_ip,
    osFirmwareVersion: a.os_firmware_version,
    serialNumber: a.serial_number,
    specs: a.specs,
    status: a.status
  };
}

function toCamelCategory(c) {
  return {
    id: c.id,
    categoryKey: c.category_key,
    name: c.name,
    shortLabel: c.short_label,
    codePrefix: c.code_prefix,
    category: c.category_type || null,
    service: c.service_key || null,
    badge: c.badge,
    description: c.description,
    color: c.color,
    icon: c.icon,
    displayOrder: c.display_order,
    isActive: c.is_active,
    createdAt: c.created_at,
    updatedAt: c.updated_at
  };
}

function toCamelCategoryDocument(d) {
  return {
    id: d.id,
    categoryId: d.category_id,
    tagName: d.tag_name,
    fileName: d.file_name,
    filePath: d.file_path,
    mimeType: d.mime_type,
    fileSize: d.file_size,
    caption: d.caption,
    uploadedBy: d.uploaded_by,
    createdAt: d.created_at
  };
}

function toCamelService(s) {
  return {
    id: s.id,
    serviceKey: s.service_key,
    name: s.name,
    icon: s.icon,
    description: s.description,
    displayOrder: s.display_order,
    isActive: s.is_active,
    createdAt: s.created_at
  };
}

function toCamelLocation(l) {
  return {
    id: l.id,
    locationKey: l.location_key,
    name: l.name,
    shortLabel: l.short_label,
    building: l.building,
    floor: l.floor,
    room: l.room,
    rack: l.rack,
    description: l.description,
    color: l.color,
    icon: l.icon,
    displayOrder: l.display_order,
    isActive: l.is_active,
    createdAt: l.created_at,
    updatedAt: l.updated_at
  };
}

function toCamelImage(i) {
  return {
    id: i.id,
    projectId: i.project_id,
    fileName: i.file_name,
    filePath: i.file_path,
    mimeType: i.mime_type,
    fileSize: i.file_size,
    caption: i.caption,
    uploadedBy: i.uploaded_by,
    createdAt: i.created_at
  };
}

const db = {
  getRoles: async (includeInactive = false) => {
    const request = (await getPool()).request();
    const result = await request.query(`
      SELECT * FROM DC_Roles
      ${includeInactive ? '' : 'WHERE is_active = 1'}
      ORDER BY name ASC
    `);
    return result.recordset.map(toCamelRole);
  },
  getRoleById: async (id) => {
    const result = await (await getPool()).request()
      .input('id', sql.Int, Number(id))
      .query('SELECT * FROM DC_Roles WHERE id = @id');
    return result.recordset[0] ? toCamelRole(result.recordset[0]) : null;
  },
  getRoleByKey: async (roleKey) => {
    const result = await (await getPool()).request()
      .input('role_key', sql.VarChar(100), roleKey)
      .query('SELECT * FROM DC_Roles WHERE role_key = @role_key');
    return result.recordset[0] ? toCamelRole(result.recordset[0]) : null;
  },
  createRole: async (role, createdBy) => {
    const result = await (await getPool()).request()
      .input('role_key', sql.VarChar(100), role.roleKey)
      .input('name', sql.NVarChar(100), role.name)
      .input('description', sql.NVarChar(500), role.description || '')
      .input('permissions_json', sql.NVarChar(sql.MAX), JSON.stringify(role.permissions))
      .input('category_keys_json', sql.NVarChar(sql.MAX), JSON.stringify(role.categoryKeys))
      .input('service_keys_json', sql.NVarChar(sql.MAX), JSON.stringify(role.serviceKeys))
      .input('created_by', sql.Int, Number(createdBy))
      .query(`
        INSERT INTO DC_Roles
          (role_key, name, description, permissions_json, category_keys_json, service_keys_json, created_by)
        OUTPUT INSERTED.*
        VALUES
          (@role_key, @name, @description, @permissions_json, @category_keys_json, @service_keys_json, @created_by)
      `);
    return toCamelRole(result.recordset[0]);
  },
  updateRole: async (id, role) => {
    const result = await (await getPool()).request()
      .input('id', sql.Int, Number(id))
      .input('name', sql.NVarChar(100), role.name)
      .input('description', sql.NVarChar(500), role.description || '')
      .input('permissions_json', sql.NVarChar(sql.MAX), JSON.stringify(role.permissions))
      .input('category_keys_json', sql.NVarChar(sql.MAX), JSON.stringify(role.categoryKeys))
      .input('service_keys_json', sql.NVarChar(sql.MAX), JSON.stringify(role.serviceKeys))
      .query(`
        UPDATE DC_Roles
        SET name = @name, description = @description, permissions_json = @permissions_json,
            category_keys_json = @category_keys_json, service_keys_json = @service_keys_json,
            is_active = 1, updated_at = GETDATE()
        WHERE id = @id;
        SELECT * FROM DC_Roles WHERE id = @id;
      `);
    return result.recordset[0] ? toCamelRole(result.recordset[0]) : null;
  },
  deactivateRole: async (id) => {
    const result = await (await getPool()).request()
      .input('id', sql.Int, Number(id))
      .query('UPDATE DC_Roles SET is_active = 0, updated_at = GETDATE() WHERE id = @id');
    return result.rowsAffected[0] > 0;
  },
  getUsers: async () => {
    const pool = await getPool();
    const result = await (await getPool()).request().execute('sp_GetUsers');
    return result.recordset.map(toCamelUser);
  },
  getUserById: async (id) => {
    const pool = await getPool();
    const result = await (await getPool()).request()
      .input('id', sql.Int, Number(id))
      .execute('sp_GetUserById');
    const u = result.recordset[0];
    if (!u) return null;
    return toCamelUser(u);
  },
  getUserByUsername: async (username) => {
    const pool = await getPool();
    const result = await (await getPool()).request()
      .input('username', sql.VarChar(100), username)
      .query('SELECT * FROM DC_Users WHERE LOWER(username) = LOWER(@username)');
    const u = result.recordset[0];
    if (!u) return null;
    return toCamelUser(u);
  },
  createUser: async (user) => {
    const pool = await getPool();
    const avatar = (user.fullName || 'ST').split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    const passwordHash = bcrypt.hashSync(user.password || 'engineer123', 12);
    const result = await (await getPool()).request()
      .input('username', sql.VarChar(100), user.username)
      .input('full_name', sql.NVarChar(150), user.fullName)
      .input('email', sql.VarChar(150), user.email)
      .input('role', sql.VarChar(50), user.role || 'STAFF')
      .input('title', sql.NVarChar(150), user.title || 'Data Center Engineer')
      .input('phone', sql.VarChar(50), user.phone || '')
      .input('avatar', sql.VarChar(10), avatar)
      .input('status', sql.VarChar(50), 'ACTIVE')
      .input('password_hash', sql.VarChar(255), passwordHash)
      .input('default_project_role_key', sql.VarChar(100), user.defaultProjectRole || null)
      .execute('sp_CreateUser');
    return toCamelUser(result.recordset[0]);
  },

  updateUser: async (id, userData) => {
    const pool = await getPool();
    const result = await (await getPool()).request()
      .input('id', sql.Int, Number(id))
      .execute('sp_GetUserById');
    const existing = result.recordset[0];
    if (!existing) return null;

    const updated = { ...existing, ...userData };
    const defaultProjectRole = Object.prototype.hasOwnProperty.call(userData, 'defaultProjectRole')
      ? userData.defaultProjectRole
      : existing.default_project_role_key;
    await (await getPool()).request()
      .input('id', sql.Int, Number(id))
      .input('username', sql.VarChar(100), updated.username)
      .input('full_name', sql.NVarChar(150), updated.fullName)
      .input('email', sql.VarChar(150), updated.email)
      .input('role', sql.VarChar(50), updated.role || 'STAFF')
      .input('title', sql.NVarChar(150), updated.title || 'Data Center Engineer')
      .input('phone', sql.VarChar(50), updated.phone || '')
      .input('password_hash', sql.VarChar(255), userData.password ? bcrypt.hashSync(userData.password, 12) : null)
      .input('default_project_role_key', sql.VarChar(100), defaultProjectRole || null)
      .execute('sp_UpdateUser');

    const updatedResult = await (await getPool()).request()
      .input('id', sql.Int, Number(id))
      .execute('sp_GetUserById');
    return toCamelUser(updatedResult.recordset[0]);
  },

  deleteUser: async (id) => {
    const pool = await getPool();
    const result = await (await getPool()).request()
      .input('id', sql.Int, Number(id))
      .execute('sp_DeleteUser');
    return result.recordset[0]?.affected > 0;
  },

  getAssets: async () => {
    const pool = await getPool();
    const result = await (await getPool()).request().execute('sp_GetAssets');
    return result.recordset.map(toCamelAsset);
  },
  getAssetById: async (id) => {
    const pool = await getPool();
    const result = await (await getPool()).request()
      .input('id', sql.Int, Number(id))
      .execute('sp_GetAssetById');
    const a = result.recordset[0];
    if (!a) return null;
    return toCamelAsset(a);
  },
  createAsset: async (asset) => {
    const pool = await getPool();
    const result = await (await getPool()).request()
      .input('asset_tag', sql.VarChar(100), asset.assetTag)
      .input('name', sql.NVarChar(150), asset.name)
      .input('asset_type', sql.VarChar(50), asset.assetType || 'SERVER')
      .input('rack_location', sql.NVarChar(100), asset.rackLocation)
      .input('ip_address', sql.VarChar(100), asset.ipAddress || '')
      .input('management_ip', sql.VarChar(100), asset.managementIp || '')
      .input('os_firmware_version', sql.NVarChar(100), asset.osFirmwareVersion || '')
      .input('serial_number', sql.VarChar(100), asset.serialNumber || '')
      .input('specs', sql.NVarChar(sql.MAX), asset.specs || '')
      .input('status', sql.VarChar(50), asset.status || 'ACTIVE')
      .execute('sp_CreateAsset');
    return toCamelAsset(result.recordset[0]);
  },
  updateAsset: async (id, assetData) => {
    const pool = await getPool();
    const result = await (await getPool()).request()
      .input('id', sql.Int, Number(id))
      .execute('sp_GetAssetById');
    const existing = result.recordset[0];
    if (!existing) return null;

    const updated = { ...existing, ...assetData };
    await (await getPool()).request()
      .input('id', sql.Int, Number(id))
      .input('asset_tag', sql.VarChar(100), updated.asset_tag)
      .input('name', sql.NVarChar(150), updated.name)
      .input('asset_type', sql.VarChar(50), updated.asset_type)
      .input('rack_location', sql.NVarChar(100), updated.rack_location)
      .input('ip_address', sql.VarChar(100), updated.ip_address || '')
      .input('management_ip', sql.VarChar(100), updated.management_ip || '')
      .input('os_firmware_version', sql.NVarChar(100), updated.os_firmware_version || '')
      .input('serial_number', sql.VarChar(100), updated.serial_number || '')
      .input('specs', sql.NVarChar(sql.MAX), updated.specs || '')
      .input('status', sql.VarChar(50), updated.status || 'ACTIVE')
      .execute('sp_UpdateAsset');

    const updatedResult = await (await getPool()).request()
      .input('id', sql.Int, Number(id))
      .execute('sp_GetAssetById');
    return toCamelAsset(updatedResult.recordset[0]);
  },
  deleteAsset: async (id) => {
    const pool = await getPool();
    const result = await (await getPool()).request()
      .input('id', sql.Int, Number(id))
      .execute('sp_DeleteAsset');
    return result.recordset[0]?.affected > 0;
  },

  getProjects: async () => {
    const pool = await getPool();
    const projectsResult = await (await getPool()).request().query('SELECT * FROM DC_Projects');
    const usersResult = await (await getPool()).request().query('SELECT * FROM DC_Users');
    const assetsResult = await (await getPool()).request().query('SELECT * FROM DC_Assets');
    const checklistsResult = await (await getPool()).request().query('SELECT * FROM DC_Checklists');

    const users = usersResult.recordset
      .map(toCamelUser)
      .map(({ passwordHash, ...user }) => user);
    const assets = assetsResult.recordset.map(toCamelAsset);
    const allChecklists = checklistsResult.recordset;

    return projectsResult.recordset.map(p => {
      const assignedStaffIds = parseJsonArray(p.assigned_staff_ids);
      const primaryStaffIds = parseCsvIntArray(p.primary_staff_ids);
      const assignedStaffRoles = parseJsonObject(p.assigned_staff_roles);
      const linkedLocationIds = parseJsonArray(p.linked_location_ids);
      const assignedStaff = users
        .filter(u => assignedStaffIds.includes(u.id))
        .map(user => ({ ...user, projectRole: assignedStaffRoles[String(user.id)] || 'ENGINEER' }));
      const pChecklists = allChecklists.filter(c => c.project_id === p.id);
      const completedSteps = pChecklists.filter(c => c.is_completed).length;
      const totalSteps = pChecklists.length;
      return {
        id: p.id,
        projectCode: p.project_code,
        title: p.title,
        description: p.description,
        projectType: p.project_type,
        category: p.category,
        categoryKey: p.category_key,
        domain: p.domain,
        priority: p.priority,
        status: p.status,
        checklistApprovedBy: p.checklist_approved_by,
        maintenanceWindowStart: p.maintenance_window_start,
        maintenanceWindowEnd: p.maintenance_window_end,
        expectedDowntimeMinutes: p.expected_downtime_minutes,
        rollbackPlan: p.rollback_plan,
        assignedStaffIds,
        primaryStaffIds,
        assignedStaffRoles,
        linkedLocationIds,
        createdBy: p.created_by,
        createdAt: p.created_at,
        updatedAt: p.updated_at,
        assignedStaff,
        totalSteps,
        completedSteps,
        progressPercentage: totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0
      };
    });
  },
  getProjectById: async (id) => {
    const result = await (await getPool()).request()
      .input('id', sql.Int, Number(id))
      .query('SELECT * FROM DC_Projects WHERE id = @id');
    const project = result.recordset[0];
    if (!project) return null;

    const usersResult = await (await getPool()).request().query('SELECT * FROM DC_Users');
    const assetsResult = await (await getPool()).request().query('SELECT * FROM DC_Assets');
    const users = usersResult.recordset
      .map(toCamelUser)
      .map(({ passwordHash, ...user }) => user);
    const assets = assetsResult.recordset.map(toCamelAsset);

    const checklistsResult = await (await getPool()).request()
      .input('project_id', sql.Int, Number(id))
      .query('SELECT * FROM DC_Checklists WHERE project_id = @project_id ORDER BY step_number');
    const activityLogsResult = await (await getPool()).request()
      .input('project_id', sql.Int, Number(id))
      .query('SELECT * FROM DC_ActivityLogs WHERE project_id = @project_id ORDER BY created_at DESC');

    const assignedStaffIds = parseJsonArray(project.assigned_staff_ids);
    const primaryStaffIds = parseCsvIntArray(project.primary_staff_ids);
    const assignedStaffRoles = parseJsonObject(project.assigned_staff_roles);
    const linkedLocationIds = parseJsonArray(project.linked_location_ids);
    const assignedStaff = users
      .filter(u => assignedStaffIds.includes(u.id))
      .map(user => ({ ...user, projectRole: assignedStaffRoles[String(user.id)] || 'ENGINEER' }));
    const checklists = checklistsResult.recordset.map(c => ({
      id: c.id,
      projectId: c.project_id,
      stepNumber: c.step_number,
      stage: c.stage,
      taskDescription: c.task_description,
      assignedTo: c.assigned_to,
      isCompleted: c.is_completed === 1 || c.is_completed === true,
      completedBy: c.completed_by,
      completedAt: c.completed_at,
      notes: c.notes
    }));
    const activityLogs = activityLogsResult.recordset.map(log => ({
      id: log.id,
      projectId: log.project_id,
      userId: log.user_id,
      action: log.action,
      details: log.details,
      timestamp: log.created_at
    }));
    const completedSteps = checklists.filter(c => c.isCompleted).length;
    const totalSteps = checklists.length;

    return {
      id: project.id,
      projectCode: project.project_code,
      title: project.title,
      description: project.description,
      projectType: project.project_type,
      category: project.category,
      categoryKey: project.category_key,
      domain: project.domain,
      priority: project.priority,
      status: project.status,
      checklistApprovedBy: project.checklist_approved_by,
      maintenanceWindowStart: project.maintenance_window_start,
      maintenanceWindowEnd: project.maintenance_window_end,
      expectedDowntimeMinutes: project.expected_downtime_minutes,
      rollbackPlan: project.rollback_plan,
      assignedStaffIds,
      primaryStaffIds,
      assignedStaffRoles,
      linkedLocationIds,
      createdBy: project.created_by,
      createdAt: project.created_at,
      updatedAt: project.updated_at,
      assignedStaff,
      checklists,
      activityLogs,
      totalSteps,
      completedSteps,
      progressPercentage: totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0
    };
  },
  createProject: async (projectData) => {
    const categoryKey = projectData.categoryKey || projectData.category;
    const projectCode = projectData.projectCode || await db.generateCategoryUID(categoryKey);
    const projectType = projectData.projectType || 'APPLICATION_IMPLEMENTATION';
    const assignedStaffIds = projectData.assignedStaffIds || [];
    const checklistTemplates = await getChecklistTemplates(
      projectType,
      categoryKey,
      projectData.domain
    );
    const leadStaff = assignedStaffIds.length ? assignedStaffIds[0] : 1;
    const secondaryStaff = assignedStaffIds.length > 1 ? assignedStaffIds[1] : leadStaff;

    const result = await (await getPool()).request()
      .input('project_code', sql.VarChar(50), projectCode)
      .input('title', sql.NVarChar(255), projectData.title)
      .input('description', sql.NVarChar(sql.MAX), projectData.description || '')
      .input('project_type', sql.VarChar(50), projectType)
      .input('category', sql.VarChar(50), projectData.category)
      .input('category_key', sql.VarChar(50), categoryKey || null)
      .input('domain', sql.VarChar(50), projectData.domain)
      .input('priority', sql.VarChar(20), projectData.priority || 'MEDIUM')
      .input('status', sql.VarChar(50), projectData.status || 'PLANNING')
      .input('maintenance_window_start', sql.DateTime, projectData.maintenanceWindowStart || null)
      .input('maintenance_window_end', sql.DateTime, projectData.maintenanceWindowEnd || null)
      .input('expected_downtime_minutes', sql.Int, Number(projectData.expectedDowntimeMinutes || 0))
      .input('rollback_plan', sql.NVarChar(sql.MAX), projectData.rollbackPlan || '')
      .input('assigned_staff_ids', sql.VarChar(255), stringifyArray(projectData.assignedStaffIds || []))
      .input('primary_staff_ids', sql.VarChar(255), (projectData.primaryStaffIds || []).join(','))
      .input('assigned_staff_roles', sql.NVarChar(sql.MAX), JSON.stringify(projectData.assignedStaffRoles || {}))
      .input('linked_location_ids', sql.VarChar(255), stringifyArray(projectData.linkedLocationIds || []))
      .input('created_by', sql.Int, Number(projectData.createdBy || 1))
      .query(`
        INSERT INTO DC_Projects (project_code, title, description, project_type, category, category_key, domain, priority, status,
          maintenance_window_start, maintenance_window_end, expected_downtime_minutes, rollback_plan,
          assigned_staff_ids, primary_staff_ids, assigned_staff_roles, linked_location_ids, created_by)
        OUTPUT INSERTED.*
        VALUES (@project_code, @title, @description, @project_type, @category, @category_key, @domain, @priority, @status,
          @maintenance_window_start, @maintenance_window_end, @expected_downtime_minutes, @rollback_plan,
          @assigned_staff_ids, @primary_staff_ids, @assigned_staff_roles, @linked_location_ids, @created_by)
      `);

    const project = result.recordset[0];
    const newProject = {
      id: project.id,
      projectCode: project.project_code,
      title: project.title,
      description: project.description,
      projectType: project.project_type,
      category: projectData.category,
      categoryKey,
      domain: projectData.domain,
      priority: project.priority,
      status: project.status,
      maintenanceWindowStart: project.maintenance_window_start,
      maintenanceWindowEnd: project.maintenance_window_end,
      expectedDowntimeMinutes: project.expected_downtime_minutes,
      rollbackPlan: project.rollback_plan,
      assignedStaffIds: parseJsonArray(project.assigned_staff_ids),
      primaryStaffIds: parseCsvIntArray(project.primary_staff_ids),
      assignedStaffRoles: parseJsonObject(project.assigned_staff_roles),
      linkedLocationIds: parseJsonArray(project.linked_location_ids),
      createdBy: project.created_by,
      createdAt: project.created_at,
      updatedAt: project.updated_at
    };

    for (const template of checklistTemplates) {
      await (await getPool()).request()
        .input('project_id', sql.Int, project.id)
        .input('step_number', sql.Int, template.step_number)
        .input('stage', sql.VarChar(50), template.stage)
        .input('task_description', sql.NVarChar(sql.MAX), template.task_description)
        .input('assigned_to', sql.Int, template.assignee_role === 'SECONDARY' ? secondaryStaff : leadStaff)
        .input('is_completed', sql.Bit, 0)
        .input('completed_by', sql.Int, null)
        .input('completed_at', sql.DateTime, null)
        .input('notes', sql.NVarChar(sql.MAX), '')
        .query(`
          INSERT INTO DC_Checklists (project_id, step_number, stage, task_description, assigned_to, is_completed, completed_by, completed_at, notes)
          VALUES (@project_id, @step_number, @stage, @task_description, @assigned_to, @is_completed, @completed_by, @completed_at, @notes)
        `);
    }

    await (await getPool()).request()
      .input('project_id', sql.Int, project.id)
      .input('user_id', sql.Int, newProject.createdBy)
      .input('action', sql.VarChar(100), 'PROJECT_CREATED')
      .input('details', sql.NVarChar(sql.MAX), `Project ${projectCode} (${newProject.title}) created by DC Admin`)
      .query(`
        INSERT INTO DC_ActivityLogs (project_id, user_id, action, details)
        VALUES (@project_id, @user_id, @action, @details)
      `);

    return newProject;
  },
  updateProject: async (id, updateData) => {
    const result = await (await getPool()).request()
      .input('id', sql.Int, Number(id))
      .query('SELECT * FROM DC_Projects WHERE id = @id');
    const existing = result.recordset[0];
    if (!existing) return null;

    const oldStatus = existing.status;

    await (await getPool()).request()
      .input('id', sql.Int, Number(id))
      .input('title', sql.NVarChar(255), updateData.title || existing.title)
      .input('description', sql.NVarChar(sql.MAX), updateData.description !== undefined ? updateData.description : existing.description)
      .input('project_type', sql.VarChar(50), updateData.projectType || existing.project_type)
      .input('category', sql.VarChar(50), updateData.category || existing.category)
      .input('domain', sql.VarChar(50), updateData.domain || existing.domain)
      .input('priority', sql.VarChar(20), updateData.priority || existing.priority)
      .input('status', sql.VarChar(50), updateData.status || existing.status)
      .input('maintenance_window_start', sql.DateTime, updateData.maintenanceWindowStart !== undefined ? updateData.maintenanceWindowStart : existing.maintenance_window_start)
      .input('maintenance_window_end', sql.DateTime, updateData.maintenanceWindowEnd !== undefined ? updateData.maintenanceWindowEnd : existing.maintenance_window_end)
      .input('expected_downtime_minutes', sql.Int, updateData.expectedDowntimeMinutes !== undefined ? Number(updateData.expectedDowntimeMinutes) : existing.expected_downtime_minutes)
      .input('rollback_plan', sql.NVarChar(sql.MAX), updateData.rollbackPlan !== undefined ? updateData.rollbackPlan : existing.rollback_plan)
      .input('assigned_staff_ids', sql.VarChar(255), stringifyArray(updateData.assignedStaffIds !== undefined ? updateData.assignedStaffIds : parseJsonArray(existing.assigned_staff_ids)))
      .input('primary_staff_ids', sql.VarChar(255), (updateData.primaryStaffIds !== undefined
        ? updateData.primaryStaffIds
        : parseCsvIntArray(existing.primary_staff_ids)).join(','))
      .input('assigned_staff_roles', sql.NVarChar(sql.MAX), JSON.stringify(
        updateData.assignedStaffRoles !== undefined
          ? updateData.assignedStaffRoles
          : parseJsonObject(existing.assigned_staff_roles)
      ))
      .input('linked_location_ids', sql.VarChar(255), stringifyArray(updateData.linkedLocationIds !== undefined ? updateData.linkedLocationIds : parseJsonArray(existing.linked_location_ids)))
      .input('approved_by', sql.Int, updateData.status === 'COMPLETED' ? Number(updateData.updatedBy) : null)
      .input('reset_approval', sql.Bit, (updateData.status && updateData.status !== 'COMPLETED') || updateData.assignedStaffIds !== undefined ? 1 : 0)
      .query(`
        UPDATE DC_Projects
        SET title = @title, description = @description, project_type = @project_type, category = @category,
            domain = @domain, priority = @priority, status = @status,
            maintenance_window_start = @maintenance_window_start, maintenance_window_end = @maintenance_window_end,
            expected_downtime_minutes = @expected_downtime_minutes, rollback_plan = @rollback_plan,
            assigned_staff_ids = @assigned_staff_ids, primary_staff_ids = @primary_staff_ids,
            assigned_staff_roles = @assigned_staff_roles,
            linked_location_ids = @linked_location_ids,
            checklist_approved_by = CASE WHEN @approved_by IS NOT NULL THEN @approved_by
              WHEN @reset_approval = 1 THEN NULL ELSE checklist_approved_by END,
            updated_at = GETDATE()
        WHERE id = @id
      `);

    if (updateData.status && (updateData.status !== oldStatus || updateData.status === 'COMPLETED')) {
      await (await getPool()).request()
        .input('project_id', sql.Int, Number(id))
        .input('user_id', sql.Int, Number(updateData.updatedBy || 1))
        .input('action', sql.VarChar(100), 'STATUS_UPDATED')
        .input('details', sql.NVarChar(sql.MAX), `Project status changed from ${oldStatus} to ${updateData.status}`)
        .query(`
          INSERT INTO DC_ActivityLogs (project_id, user_id, action, details)
          VALUES (@project_id, @user_id, @action, @details)
        `);
    }

    const updatedResult = await (await getPool()).request()
      .input('id', sql.Int, Number(id))
      .query('SELECT * FROM DC_Projects WHERE id = @id');
    const updatedProject = updatedResult.recordset[0];

    return {
      id: updatedProject.id,
      projectCode: updatedProject.project_code,
      title: updatedProject.title,
      description: updatedProject.description,
      projectType: updatedProject.project_type,
      category: updatedProject.category,
      categoryKey: updatedProject.category_key,
      domain: updatedProject.domain,
      priority: updatedProject.priority,
      status: updatedProject.status,
      maintenanceWindowStart: updatedProject.maintenance_window_start,
      maintenanceWindowEnd: updatedProject.maintenance_window_end,
      expectedDowntimeMinutes: updatedProject.expected_downtime_minutes,
      rollbackPlan: updatedProject.rollback_plan,
      assignedStaffIds: parseJsonArray(updatedProject.assigned_staff_ids),
      primaryStaffIds: parseCsvIntArray(updatedProject.primary_staff_ids),
      assignedStaffRoles: parseJsonObject(updatedProject.assigned_staff_roles),
      linkedLocationIds: parseJsonArray(updatedProject.linked_location_ids),
      createdBy: updatedProject.created_by,
      createdAt: updatedProject.created_at,
      updatedAt: updatedProject.updated_at
    };
  },
  deleteProject: async (id) => {
    const result = await (await getPool()).request()
      .input('id', sql.Int, Number(id))
      .query('DELETE FROM DC_Projects WHERE id = @id');
    return result.rowsAffected[0] > 0;
  },

  // Project Image CRUD
  getProjectImages: async (projectId) => {
    const result = await (await getPool()).request()
      .input('project_id', sql.Int, Number(projectId))
      .query('SELECT * FROM DC_ProjectImages WHERE project_id = @project_id ORDER BY created_at DESC');
    return result.recordset.map(toCamelImage);
  },
  getProjectImagesAll: async () => {
    const result = await (await getPool()).request()
      .query('SELECT * FROM DC_ProjectImages ORDER BY created_at DESC');
    return result.recordset.map(toCamelImage);
  },
  getProjectImageById: async (id) => {
    const result = await (await getPool()).request()
      .input('id', sql.Int, Number(id))
      .query('SELECT * FROM DC_ProjectImages WHERE id = @id');
    const img = result.recordset[0];
    if (!img) return null;
    return toCamelImage(img);
  },
  isPublicCategoryDocument: async (filePath, fileName) => {
    const result = await (await getPool()).request()
      .input('file_path', sql.NVarChar(500), filePath)
      .input('file_name', sql.NVarChar(255), fileName)
      .query(`
        SELECT TOP 1 1 AS allowed
        FROM dbo.DC_CategoryDocuments AS document
        WHERE LOWER(REPLACE(document.file_path, CHAR(92), '/')) = LOWER(@file_path)
          AND NOT EXISTS (
            SELECT 1 FROM dbo.DC_ProjectImages AS image
            WHERE LOWER(image.file_name) = LOWER(@file_name)
              OR LOWER(REPLACE(image.file_path, CHAR(92), '/')) = LOWER(@file_path)
          )
      `);
    return result.recordset.length > 0;
  },
  createProjectImage: async (imageData) => {
    const result = await (await getPool()).request()
      .input('project_id', sql.Int, Number(imageData.projectId))
      .input('file_name', sql.NVarChar(255), imageData.fileName)
      .input('file_path', sql.NVarChar(500), imageData.filePath)
      .input('mime_type', sql.VarChar(100), imageData.mimeType || '')
      .input('file_size', sql.Int, Number(imageData.fileSize || 0))
      .input('caption', sql.NVarChar(255), imageData.caption || '')
      .input('uploaded_by', sql.Int, Number(imageData.uploadedBy))
      .query(`
        SET XACT_ABORT ON;
        BEGIN TRANSACTION;
        INSERT INTO DC_ProjectImages (project_id, file_name, file_path, mime_type, file_size, caption, uploaded_by)
        OUTPUT INSERTED.*
        VALUES (@project_id, @file_name, @file_path, @mime_type, @file_size, @caption, @uploaded_by)
        UPDATE DC_Projects SET checklist_approved_by = NULL WHERE id = @project_id;
        COMMIT TRANSACTION;
      `);
    return toCamelImage(result.recordset[0]);
  },
  deleteProjectImage: async (id) => {
    const result = await (await getPool()).request()
      .input('id', sql.Int, Number(id))
      .query(`
        UPDATE DC_Projects SET checklist_approved_by = NULL
        WHERE id = (SELECT project_id FROM DC_ProjectImages WHERE id = @id);
        DELETE FROM DC_ProjectImages WHERE id = @id;
        SELECT @@ROWCOUNT AS affected;
      `);
    return result.recordset[0].affected > 0;
  },

  updateChecklistStep: async (id, { isCompleted, notes, completedBy }) => {
    const result = await (await getPool()).request()
      .input('id', sql.Int, Number(id))
      .query('SELECT * FROM DC_Checklists WHERE id = @id');
    const step = result.recordset[0];
    if (!step) return null;

    await (await getPool()).request()
      .input('id', sql.Int, Number(id))
      .input('is_completed', sql.Bit, isCompleted === undefined ? step.is_completed : (isCompleted ? 1 : 0))
      .input('notes', sql.NVarChar(sql.MAX), notes !== undefined ? notes : step.notes)
      .input('completed_by', sql.Int, isCompleted === undefined ? step.completed_by : (isCompleted ? Number(completedBy || 1) : null))
      .input('completed_at', sql.DateTime, isCompleted === undefined ? step.completed_at : (isCompleted ? new Date().toISOString() : null))
      .query(`
        UPDATE DC_Checklists
        SET is_completed = @is_completed, notes = @notes, completed_by = @completed_by, completed_at = @completed_at
        WHERE id = @id
      `);

    if (isCompleted !== undefined) await (await getPool()).request()
      .input('project_id', sql.Int, step.project_id)
      .input('user_id', sql.Int, Number(completedBy || 1))
      .input('action', sql.VarChar(100), isCompleted ? 'STEP_COMPLETED' : 'STEP_REOPENED')
      .input('details', sql.NVarChar(sql.MAX), `${isCompleted ? 'Completed' : 'Reopened'} checklist step #${step.step_number}: "${step.task_description.slice(0, 60)}..."`)
      .query(`
        INSERT INTO DC_ActivityLogs (project_id, user_id, action, details)
        VALUES (@project_id, @user_id, @action, @details)
      `);

    const updatedResult = await (await getPool()).request()
      .input('id', sql.Int, Number(id))
      .query('SELECT * FROM DC_Checklists WHERE id = @id');
    const updatedStep = updatedResult.recordset[0];

    return {
      id: updatedStep.id,
      projectId: updatedStep.project_id,
      stepNumber: updatedStep.step_number,
      stage: updatedStep.stage,
      taskDescription: updatedStep.task_description,
      assignedTo: updatedStep.assigned_to,
      isCompleted: updatedStep.is_completed === 1 || updatedStep.is_completed === true,
      completedBy: updatedStep.completed_by,
      completedAt: updatedStep.completed_at,
      notes: updatedStep.notes
    };
  },
  addChecklistStep: async (projectId, stepData) => {
    const existingSteps = await (await getPool()).request()
      .input('project_id', sql.Int, Number(projectId))
      .query('SELECT * FROM DC_Checklists WHERE project_id = @project_id');
    const nextStepNum = existingSteps.recordset.length ? Math.max(...existingSteps.recordset.map(s => s.step_number)) + 1 : 1;

    const result = await (await getPool()).request()
      .input('project_id', sql.Int, Number(projectId))
      .input('step_number', sql.Int, nextStepNum)
      .input('stage', sql.VarChar(50), stepData.stage || 'IMPLEMENTATION')
      .input('task_description', sql.NVarChar(sql.MAX), stepData.taskDescription)
      .input('assigned_to', sql.Int, stepData.assignedTo ? Number(stepData.assignedTo) : null)
      .input('is_completed', sql.Bit, 0)
      .input('completed_by', sql.Int, null)
      .input('completed_at', sql.DateTime, null)
      .input('notes', sql.NVarChar(sql.MAX), '')
      .query(`
        INSERT INTO DC_Checklists (project_id, step_number, stage, task_description, assigned_to, is_completed, completed_by, completed_at, notes)
        OUTPUT INSERTED.*
        VALUES (@project_id, @step_number, @stage, @task_description, @assigned_to, @is_completed, @completed_by, @completed_at, @notes)
      `);

    await (await getPool()).request()
      .input('project_id', sql.Int, Number(projectId))
      .query('UPDATE DC_Projects SET checklist_approved_by = NULL WHERE id = @project_id');

    const newStep = result.recordset[0];
    return {
      id: newStep.id,
      projectId: newStep.project_id,
      stepNumber: newStep.step_number,
      stage: newStep.stage,
      taskDescription: newStep.task_description,
      assignedTo: newStep.assigned_to,
      isCompleted: newStep.is_completed === 1 || newStep.is_completed === true,
      completedBy: newStep.completed_by,
      completedAt: newStep.completed_at,
      notes: newStep.notes
    };
  },

  getChecklistTemplateConfigs: async () => {
    const result = await (await getPool()).request().query(`
      SELECT template.id, template.project_type, template.category_key, template.service_key,
        template.step_number, template.stage, template.task_description, template.assignee_role,
        template.is_active, categoryRow.name AS category_name, serviceRow.name AS service_name
      FROM DC_ChecklistTemplates template
      LEFT JOIN DC_Categories categoryRow ON categoryRow.category_key = template.category_key
      LEFT JOIN DC_Services serviceRow ON serviceRow.service_key = template.service_key
      WHERE template.is_active = 1
      ORDER BY COALESCE(categoryRow.name, template.project_type), template.service_key, template.step_number
    `);
    return result.recordset.map(toCamelChecklistTemplate);
  },
  createChecklistTemplateConfig: async (template) => {
    const result = await (await getPool()).request()
      .input('category_key', sql.VarChar(50), template.categoryKey)
      .input('service_key', sql.VarChar(50), template.serviceKey || null)
      .input('step_number', sql.Int, template.stepNumber)
      .input('stage', sql.VarChar(50), template.stage)
      .input('task_description', sql.NVarChar(sql.MAX), template.taskDescription)
      .input('assignee_role', sql.VarChar(20), template.assigneeRole)
      .query(`
        INSERT INTO DC_ChecklistTemplates
          (project_type, category_key, service_key, step_number, stage, task_description, assignee_role)
        OUTPUT INSERTED.*
        VALUES (NULL, @category_key, @service_key, @step_number, @stage, @task_description, @assignee_role)
      `);
    return toCamelChecklistTemplate(result.recordset[0]);
  },
  updateChecklistTemplateConfig: async (id, template) => {
    const result = await (await getPool()).request()
      .input('id', sql.Int, Number(id))
      .input('category_key', sql.VarChar(50), template.categoryKey)
      .input('service_key', sql.VarChar(50), template.serviceKey || null)
      .input('step_number', sql.Int, template.stepNumber)
      .input('stage', sql.VarChar(50), template.stage)
      .input('task_description', sql.NVarChar(sql.MAX), template.taskDescription)
      .input('assignee_role', sql.VarChar(20), template.assigneeRole)
      .query(`
        UPDATE DC_ChecklistTemplates
        SET category_key = @category_key, service_key = @service_key, step_number = @step_number,
            stage = @stage, task_description = @task_description, assignee_role = @assignee_role
        OUTPUT INSERTED.*
        WHERE id = @id AND category_key IS NOT NULL
      `);
    return result.recordset[0] ? toCamelChecklistTemplate(result.recordset[0]) : null;
  },
  deleteChecklistTemplateConfig: async (id) => {
    const result = await (await getPool()).request()
      .input('id', sql.Int, Number(id))
      .query('DELETE FROM DC_ChecklistTemplates WHERE id = @id AND category_key IS NOT NULL');
    return result.rowsAffected[0] > 0;
  },

  getStats: async () => {
    requireMssql();
    const safeCount = async (query) => {
      try {
        const r = await (await getPool()).request().query(query);
        return Number(r.recordset[0]?.count || 0);
      } catch {
        return 0;
      }
    };
    const safeQuery = async (query) => {
      try {
        const r = await (await getPool()).request().query(query);
        return r.recordset || [];
      } catch {
        return [];
      }
    };

    const totalProjects = await safeCount('SELECT COUNT(*) as count FROM DC_Projects');
    const inProgressProjects = await safeCount("SELECT COUNT(*) as count FROM DC_Projects WHERE status IN ('IN_PROGRESS', 'INPROCESS')");
    const plannedProjects = await safeCount("SELECT COUNT(*) as count FROM DC_Projects WHERE status IN ('PLANNED', 'PLANNING')");
    const completedProjects = await safeCount("SELECT COUNT(*) as count FROM DC_Projects WHERE status = 'COMPLETED'");
    const criticalProjects = await safeCount("SELECT COUNT(*) as count FROM DC_Projects WHERE priority = 'CRITICAL' AND status != 'COMPLETED'");
    const totalAssets = await safeCount('SELECT COUNT(*) as count FROM DC_Assets');
    const totalStaff = await safeCount('SELECT COUNT(*) as count FROM DC_Users');

    const categoryResult = await safeQuery('SELECT category, COUNT(*) as count FROM DC_Projects GROUP BY category');
    const projectsByCategory = { IMPLEMENTATION: 0, UPGRADATION: 0, MAINTENANCE: 0 };
    categoryResult.forEach(row => {
      if (projectsByCategory[row.category] !== undefined) projectsByCategory[row.category] = Number(row.count);
    });

    const serviceResult = await safeQuery('SELECT domain, COUNT(*) as count FROM DC_Projects GROUP BY domain');
    const projectsByService = { SERVER: 0, APPLICATION: 0, NETWORK: 0, SWITCH: 0, WIRELESS: 0, CABLE_WORK: 0 };
    serviceResult.forEach(row => {
      if (projectsByService[row.domain] !== undefined) projectsByService[row.domain] = Number(row.count);
    });

    const typeResult = await safeQuery('SELECT project_type, COUNT(*) as count FROM DC_Projects GROUP BY project_type');
    const projectsByType = {};
    typeResult.forEach(row => { projectsByType[row.project_type] = Number(row.count); });

    const upcomingWindows = await safeQuery(`
      SELECT TOP 5 * FROM DC_Projects
      WHERE maintenance_window_start IS NOT NULL AND status != 'COMPLETED'
      ORDER BY maintenance_window_start ASC
    `);

    const recentActivities = await safeQuery(`
      SELECT TOP 8 * FROM DC_ActivityLogs
      ORDER BY created_at DESC
    `);

    return {
      totalProjects,
      inProgressProjects,
      plannedProjects,
      completedProjects,
      criticalProjects,
      totalAssets,
      totalStaff,
      projectsByCategory,
      projectsByService,
      projectsByType,
      upcomingWindows,
      recentActivities,
      isMssqlConnected: true,
      dbMode: 'Microsoft SQL Server'
    };
  },

  generateCategoryUID: async (categoryKey, yearParam) => {
    const year = yearParam || new Date().getFullYear();
    const cats = await db.getCategories();
    const cat = cats.find(c => (c.categoryKey || c.id) === categoryKey || c.categoryKey === (categoryKey || '').toUpperCase());
    const prefix = cat?.codePrefix || (categoryKey ? categoryKey.substring(0, 3).toUpperCase() : 'DCP');

    const prefixRegex = new RegExp(`^${prefix}-${year}-(\\d+)`, 'i');
    let maxSeq = 0;
    const projects = await (await getPool()).request().query('SELECT project_code FROM DC_Projects');
    projects.recordset.forEach(p => {
      if (p.project_code) {
        const match = p.project_code.match(prefixRegex);
        if (match) {
          const seq = parseInt(match[1], 10);
          if (seq > maxSeq) maxSeq = seq;
        }
      }
    });

    const nextSeq = String(maxSeq + 1).padStart(3, '0');
    return `${prefix}-${year}-${nextSeq}`;
  },

  getCategories: async () => {
    const result = await (await getPool()).request().query("SELECT * FROM DC_Categories WHERE is_active = 1 ORDER BY display_order ASC, id ASC");
    return result.recordset.map(toCamelCategory);
  },
  getCategoryById: async (id) => {
    const result = await (await getPool()).request()
      .input('id', sql.Int, Number(id))
      .query('SELECT * FROM DC_Categories WHERE id = @id');
    const c = result.recordset[0];
    if (!c) return null;
    return toCamelCategory(c);
  },
  getCategoryByKey: async (key) => {
    const result = await (await getPool()).request()
      .input('key', sql.VarChar(50), (key || '').toUpperCase())
      .query('SELECT * FROM DC_Categories WHERE UPPER(category_key) = @key');
    const c = result.recordset[0];
    if (!c) return null;
    return toCamelCategory(c);
  },
  createCategory: async (catData) => {
    const result = await (await getPool()).request()
      .input('category_key', sql.VarChar(50), (catData.categoryKey || catData.name.replace(/[^a-zA-Z0-9]/g, '_')).toUpperCase())
      .input('name', sql.NVarChar(100), catData.name)
      .input('short_label', sql.NVarChar(50), catData.shortLabel || catData.name)
      .input('code_prefix', sql.VarChar(20), (catData.codePrefix || catData.name.substring(0, 3)).toUpperCase())
      .input('category_type', sql.VarChar(50), catData.category || null)
      .input('service_key', sql.VarChar(50), catData.service || null)
      .input('badge', sql.NVarChar(50), catData.badge || 'Custom Work')
      .input('description', sql.NVarChar(sql.MAX), catData.description || '')
      .input('color', sql.VarChar(100), catData.color || 'blue')
      .input('icon', sql.VarChar(50), catData.icon || 'Layers')
      .query(`
        INSERT INTO DC_Categories (category_key, name, short_label, code_prefix, category_type, service_key, badge, description, color, icon, display_order)
        OUTPUT INSERTED.*
        VALUES (@category_key, @name, @short_label, @code_prefix, @category_type, @service_key, @badge, @description, @color, @icon,
          (SELECT ISNULL(MAX(display_order), 0) + 1 FROM DC_Categories))
      `);
    return toCamelCategory(result.recordset[0]);
  },
  updateCategory: async (id, catData) => {
    const result = await (await getPool()).request()
      .input('id', sql.Int, Number(id))
      .query('SELECT * FROM DC_Categories WHERE id = @id');
    const existing = result.recordset[0];
    if (!existing) return null;

    const updated = { ...existing, ...catData };
    await (await getPool()).request()
      .input('id', sql.Int, Number(id))
      .input('name', sql.NVarChar(100), updated.name)
      .input('short_label', sql.NVarChar(50), updated.shortLabel)
      .input('code_prefix', sql.VarChar(20), updated.codePrefix.toUpperCase())
      .input('category_type', sql.VarChar(50), catData.category !== undefined ? catData.category : existing.category_type)
      .input('service_key', sql.VarChar(50), catData.service !== undefined ? catData.service : existing.service_key)
      .input('badge', sql.NVarChar(50), updated.badge)
      .input('description', sql.NVarChar(sql.MAX), updated.description)
      .input('color', sql.VarChar(100), updated.color)
      .input('icon', sql.VarChar(50), updated.icon)
      .query(`
        UPDATE DC_Categories
        SET name = @name, short_label = @short_label, code_prefix = @code_prefix,
            category_type = @category_type, service_key = @service_key,
            badge = @badge, description = @description, color = @color, icon = @icon, updated_at = GETDATE()
        WHERE id = @id
      `);

    const updatedResult = await (await getPool()).request()
      .input('id', sql.Int, Number(id))
      .query('SELECT * FROM DC_Categories WHERE id = @id');
    return toCamelCategory(updatedResult.recordset[0]);
  },
  deleteCategory: async (id) => {
    const result = await (await getPool()).request()
      .input('id', sql.Int, Number(id))
      .query('UPDATE DC_Categories SET is_active = 0, updated_at = GETDATE() WHERE id = @id');
    return result.rowsAffected[0] > 0;
  },

  // Category Document CRUD
  getCategoryDocuments: async (categoryId) => {
    const result = await (await getPool()).request()
      .input('category_id', sql.Int, Number(categoryId))
      .execute('sp_GetCategoryDocuments');
    return result.recordset.map(toCamelCategoryDocument);
  },
  createCategoryDocument: async (docData) => {
    const result = await (await getPool()).request()
      .input('category_id', sql.Int, Number(docData.categoryId))
      .input('tag_name', sql.NVarChar(100), docData.tagName)
      .input('file_name', sql.NVarChar(255), docData.fileName)
      .input('file_path', sql.NVarChar(500), docData.filePath)
      .input('mime_type', sql.VarChar(100), docData.mimeType || '')
      .input('file_size', sql.Int, Number(docData.fileSize || 0))
      .input('caption', sql.NVarChar(255), docData.caption || '')
      .input('uploaded_by', sql.Int, Number(docData.uploadedBy || 1))
      .execute('sp_CreateCategoryDocument');
    return toCamelCategoryDocument(result.recordset[0]);
  },
  deleteCategoryDocument: async (id) => {
    const result = await (await getPool()).request()
      .input('id', sql.Int, Number(id))
      .execute('sp_DeleteCategoryDocument');
    return result.rowsAffected[0] > 0;
  },

  getCategoryDocumentById: async (id) => {
    const result = await (await getPool()).request()
      .input('id', sql.Int, Number(id))
      .query('SELECT * FROM DC_CategoryDocuments WHERE id = @id');
    const doc = result.recordset[0];
    if (!doc) return null;
    return toCamelCategoryDocument(doc);
  },

  getServices: async () => {
    const pool = await getPool();
    const result = await (await getPool()).request().query('SELECT * FROM DC_Services WHERE is_active = 1 ORDER BY display_order ASC, id ASC');
    return result.recordset.map(toCamelService);
  },
  createService: async (domData) => {
    const pool = await getPool();
    const result = await (await getPool()).request()
      .input('service_key', sql.VarChar(50), (domData.serviceKey || domData.name.replace(/[^a-zA-Z0-9]/g, '_')).toUpperCase())
      .input('name', sql.NVarChar(100), domData.name)
      .input('icon', sql.VarChar(50), domData.icon || 'Server')
      .input('description', sql.NVarChar(sql.MAX), domData.description || '')
      .query(`
        INSERT INTO DC_Services (service_key, name, icon, description, display_order)
        OUTPUT INSERTED.*
        VALUES (@service_key, @name, @icon, @description,
          (SELECT ISNULL(MAX(display_order), 0) + 1 FROM DC_Services))
      `);
    return toCamelService(result.recordset[0]);
  },
  getServiceById: async (id) => {
    const pool = await getPool();
    const result = await (await getPool()).request()
      .input('id', sql.Int, Number(id))
      .query('SELECT * FROM DC_Services WHERE id = @id');
    const s = result.recordset[0];
    if (!s) return null;
    return toCamelService(s);
  },
  updateService: async (id, serviceData) => {
    const pool = await getPool();
    const existing = await db.getServiceById(id);
    if (!existing) return null;
    const updated = { ...existing, ...serviceData };
    await (await getPool()).request()
      .input('id', sql.Int, Number(id))
      .input('name', sql.NVarChar(100), updated.name)
      .input('icon', sql.VarChar(50), updated.icon || 'Server')
      .input('description', sql.NVarChar(sql.MAX), updated.description || '')
      .input('service_key', sql.VarChar(50), (updated.serviceKey || updated.name.replace(/[^a-zA-Z0-9]/g, '_')).toUpperCase())
      .query(`
        UPDATE DC_Services
        SET name = @name, icon = @icon, description = @description, service_key = @service_key, updated_at = GETDATE()
        WHERE id = @id
      `);
    return db.getServiceById(id);
  },
  deleteService: async (id) => {
    const pool = await getPool();
    const result = await (await getPool()).request()
      .input('id', sql.Int, Number(id))
      .query('UPDATE DC_Services SET is_active = 0, updated_at = GETDATE() WHERE id = @id');
    return result.rowsAffected[0] > 0;
  },

  getLocations: async () => {
    const pool = await getPool();
    const result = await (await getPool()).request().query("SELECT * FROM DC_Locations WHERE is_active = 1 ORDER BY display_order ASC, id ASC");
    return result.recordset.map(toCamelLocation);
  },
  getLocationById: async (id) => {
    const pool = await getPool();
    const result = await (await getPool()).request()
      .input('id', sql.Int, Number(id))
      .query('SELECT * FROM DC_Locations WHERE id = @id');
    const l = result.recordset[0];
    if (!l) return null;
    return toCamelLocation(l);
  },
  createLocation: async (locData) => {
    const pool = await getPool();
    const result = await (await getPool()).request()
      .input('location_key', sql.VarChar(50), (locData.locationKey || locData.name.replace(/[^a-zA-Z0-9]/g, '_')).toUpperCase())
      .input('name', sql.NVarChar(100), locData.name)
      .input('short_label', sql.NVarChar(50), locData.shortLabel || locData.name)
      .input('building', sql.NVarChar(100), locData.building)
      .input('floor', sql.NVarChar(50), locData.floor)
      .input('room', sql.NVarChar(50), locData.room)
      .input('rack', sql.NVarChar(100), locData.rack || '')
      .input('description', sql.NVarChar(sql.MAX), locData.description || '')
      .input('color', sql.VarChar(100), locData.color || 'blue')
      .input('icon', sql.VarChar(50), locData.icon || 'MapPin')
      .query(`
        INSERT INTO DC_Locations (location_key, name, short_label, building, floor, room, rack, description, color, icon, display_order)
        OUTPUT INSERTED.*
        VALUES (@location_key, @name, @short_label, @building, @floor, @room, @rack, @description, @color, @icon,
          (SELECT ISNULL(MAX(display_order), 0) + 1 FROM DC_Locations))
      `);
    return toCamelLocation(result.recordset[0]);
  },
  updateLocation: async (id, locData) => {
    const pool = await getPool();
    const result = await (await getPool()).request()
      .input('id', sql.Int, Number(id))
      .query('SELECT * FROM DC_Locations WHERE id = @id');
    const existing = result.recordset[0];
    if (!existing) return null;

    const updated = { ...existing, ...locData };
    await (await getPool()).request()
      .input('id', sql.Int, Number(id))
      .input('name', sql.NVarChar(100), updated.name)
      .input('short_label', sql.NVarChar(50), updated.shortLabel)
      .input('building', sql.NVarChar(100), updated.building)
      .input('floor', sql.NVarChar(50), updated.floor)
      .input('room', sql.NVarChar(50), updated.room)
      .input('rack', sql.NVarChar(100), updated.rack || '')
      .input('description', sql.NVarChar(sql.MAX), updated.description)
      .input('color', sql.VarChar(100), updated.color)
      .input('icon', sql.VarChar(50), updated.icon)
      .query(`
        UPDATE DC_Locations
        SET name = @name, short_label = @short_label, building = @building,
            floor = @floor, room = @room, rack = @rack, description = @description,
            color = @color, icon = @icon, updated_at = GETDATE()
        WHERE id = @id
      `);

    const updatedResult = await (await getPool()).request()
      .input('id', sql.Int, Number(id))
      .query('SELECT * FROM DC_Locations WHERE id = @id');
    return toCamelLocation(updatedResult.recordset[0]);
  },
  deleteLocation: async (id) => {
    const pool = await getPool();
    const result = await (await getPool()).request()
      .input('id', sql.Int, Number(id))
      .query('UPDATE DC_Locations SET is_active = 0, updated_at = GETDATE() WHERE id = @id');
    return result.rowsAffected[0] > 0;
  },

  // Staff Progress (Dual-Progress Tracking) - Uses Stored Procedures
  getStaffProgressSummaries: async (staffId = null) => {
    const result = await (await getPool()).request()
      .input('staff_id', sql.Int, staffId)
      .query(`
        SELECT project.id AS project_id, staff.staff_id, staff.user_role,
          COUNT(*) AS total_steps,
          SUM(CASE WHEN ISNULL(progress.is_completed, CASE
            WHEN staff.user_role <> 'ADMIN' AND checklist.is_completed = 1 AND checklist.completed_by = staff.staff_id THEN 1 ELSE 0
          END) = 1 THEN 1 ELSE 0 END) AS completed_steps
        FROM dbo.DC_Projects AS project
        CROSS APPLY (
          SELECT DISTINCT users.id AS staff_id, users.role AS user_role
          FROM OPENJSON(CASE WHEN ISJSON(project.assigned_staff_ids) = 1 THEN project.assigned_staff_ids ELSE '[]' END) AS assigned
          INNER JOIN dbo.DC_Users AS users ON users.id = TRY_CONVERT(INT, assigned.value)
        ) AS staff
        INNER JOIN dbo.DC_Checklists AS checklist ON checklist.project_id = project.id
        LEFT JOIN dbo.DC_Staff_Checklist_Progress AS progress
          ON progress.project_id = project.id AND progress.staff_id = staff.staff_id
          AND progress.step_id = checklist.id
        WHERE @staff_id IS NULL OR staff.staff_id = @staff_id
        GROUP BY project.id, staff.staff_id, staff.user_role
      `);
    return result.recordset;
  },

  getStaffProgress: async (projectId) => {
    const pool = await getPool();
    const result = await pool.request()
      .input('project_id', sql.Int, Number(projectId))
      .execute('sp_GetStaffProgress');

    const progress = {};
    result.recordset.forEach(row => {
      if (!progress[row.staff_id]) progress[row.staff_id] = { role: row.user_role, checklistSteps: {} };
      progress[row.staff_id].checklistSteps[row.step_id] = {
        isCompleted: row.is_completed === 1 || row.is_completed === true,
        completedAt: row.completed_at
      };
    });
    return progress;
  },

  updateStaffChecklistStep: async (projectId, staffId, stepId, isCompleted, completedAt) => {
    const pool = await getPool();
    
    const completedAtValue = isCompleted ? (completedAt || new Date().toISOString()) : null;
    
    await pool.request()
      .input('project_id', sql.Int, Number(projectId))
      .input('staff_id', sql.Int, Number(staffId))
      .input('step_id', sql.Int, Number(stepId))
      .input('is_completed', sql.Bit, isCompleted ? 1 : 0)
      .input('completed_at', sql.DateTime, completedAtValue)
      .execute('sp_UpdateStaffChecklistStep');

    return { projectId: Number(projectId), staffId: Number(staffId), stepId: Number(stepId), isCompleted, completedAt: completedAtValue };
  },
};

function toCamelChecklistTemplate(template) {
  return {
    id: template.id,
    projectType: template.project_type,
    categoryKey: template.category_key,
    serviceKey: template.service_key,
    stepNumber: template.step_number,
    stage: template.stage,
    taskDescription: template.task_description,
    assigneeRole: template.assignee_role,
    isActive: template.is_active === 1 || template.is_active === true,
    categoryName: template.category_name || (template.project_type ? template.project_type.replace(/_/g, ' ') : null),
    serviceName: template.service_name
  };
}

async function getChecklistTemplates(projectType, categoryKey, serviceKey) {
  const pool = await getPool();

  if (categoryKey) {
    const normalizedCategoryKey = String(categoryKey).toUpperCase();
    if (serviceKey) {
      const serviceTemplates = await pool.request()
        .input('category_key', sql.VarChar(50), normalizedCategoryKey)
        .input('service_key', sql.VarChar(50), String(serviceKey).toUpperCase())
        .query(`
          SELECT step_number, stage, task_description, assignee_role
          FROM DC_ChecklistTemplates
          WHERE category_key = @category_key AND service_key = @service_key AND is_active = 1
          ORDER BY step_number
        `);
      if (serviceTemplates.recordset.length) return serviceTemplates.recordset;
    }

    const categoryTemplates = await pool.request()
      .input('category_key', sql.VarChar(50), normalizedCategoryKey)
      .query(`
        SELECT step_number, stage, task_description, assignee_role
        FROM DC_ChecklistTemplates
        WHERE category_key = @category_key AND service_key IS NULL AND is_active = 1
        ORDER BY step_number
      `);
    if (categoryTemplates.recordset.length) return categoryTemplates.recordset;
  }

  const templatesForType = await pool.request()
    .input('project_type', sql.VarChar(50), projectType)
    .query(`
      SELECT step_number, stage, task_description, assignee_role
      FROM DC_ChecklistTemplates
      WHERE project_type = @project_type AND is_active = 1
      ORDER BY step_number
    `);

  if (templatesForType.recordset.length) return templatesForType.recordset;

  const defaults = await pool.request().query(`
    SELECT step_number, stage, task_description, assignee_role
    FROM DC_ChecklistTemplates
    WHERE project_type = 'DEFAULT' AND is_active = 1
    ORDER BY step_number
  `);
  if (!defaults.recordset.length) {
    throw new Error('No active checklist templates are configured for this project type or DEFAULT.');
  }
  return defaults.recordset;
}

module.exports = {
  initDbConnection,
  ensureDualProgressSchema,
  getPool,
  db,
  sql,
  get mssqlPool() { return mssqlPool; },
  sqlConfig
};
