-- ============================================================================
-- DC-Ops Database: Dual-Progress Tracking Tables & Stored Procedures
-- Run this directly in SQL Server Management Studio (SSMS) or sqlcmd
-- ============================================================================
-- Database: DataCenterOps
-- Server: 172.19.2.232:1433
-- ============================================================================

USE [DataCenterOps];
GO

IF COL_LENGTH('dbo.DC_Projects', 'checklist_approved_by') IS NULL
    ALTER TABLE dbo.DC_Projects ADD checklist_approved_by INT NULL;
GO

-- ============================================================================
-- 1. Create Per-Engineer Checklist Progress Table
-- ============================================================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'DC_Staff_Checklist_Progress')
BEGIN
    CREATE TABLE DC_Staff_Checklist_Progress (
        project_id INT NOT NULL,
        staff_id INT NOT NULL,
        step_id INT NOT NULL,
        is_completed BIT DEFAULT 0,
        completed_at DATETIME NULL,
        PRIMARY KEY (project_id, staff_id, step_id),  -- Composite key isolates each engineer
        FOREIGN KEY (project_id) REFERENCES DC_Projects(id) ON DELETE CASCADE,
        FOREIGN KEY (staff_id) REFERENCES DC_Users(id) ON DELETE CASCADE,
        FOREIGN KEY (step_id) REFERENCES DC_Checklists(id) ON DELETE CASCADE
    );
    PRINT 'Created table: DC_Staff_Checklist_Progress';
END
ELSE
BEGIN
    PRINT 'Table DC_Staff_Checklist_Progress already exists';
END
GO

-- ============================================================================
-- 2. Add primary_staff_ids column to DC_Projects if not exists
-- ============================================================================
IF NOT EXISTS (SELECT * FROM sys.columns WHERE name = 'primary_staff_ids' AND object_id = OBJECT_ID('DC_Projects'))
BEGIN
    ALTER TABLE DC_Projects ADD primary_staff_ids VARCHAR(255);
    PRINT 'Added column: primary_staff_ids to DC_Projects';
END
ELSE
BEGIN
    PRINT 'Column primary_staff_ids already exists in DC_Projects';
END
GO

-- ============================================================================
-- 3. Stored Procedure: Get Staff Progress for a Project
-- Returns separate progress for every assigned user.
-- ============================================================================
CREATE OR ALTER PROCEDURE sp_GetStaffProgress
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
GO

-- ============================================================================
-- 4. Stored Procedure: Update Specific Staff Member's Checklist Step
-- Uses MERGE to upsert only that engineer's progress
-- ============================================================================
CREATE OR ALTER PROCEDURE sp_UpdateStaffChecklistStep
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
    END

    IF NOT EXISTS (
        SELECT 1
        FROM dbo.DC_Checklists
        WHERE id = @step_id AND project_id = @project_id
    )
    BEGIN
        RAISERROR('Checklist step does not belong to this project', 16, 1);
        RETURN;
    END

    SET XACT_ABORT ON;
    BEGIN TRANSACTION;
    MERGE dbo.DC_Staff_Checklist_Progress AS target
    USING (SELECT @project_id AS project_id, @staff_id AS staff_id, @step_id AS step_id) AS source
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
GO

-- ============================================================================
-- 5. Optional: Migrate existing completed checklist data to per-engineer table
-- Run this once to preserve history (only for steps already marked completed)
-- ============================================================================
/*
INSERT INTO dbo.DC_Staff_Checklist_Progress
    (project_id, staff_id, step_id, is_completed, completed_at)
SELECT checklist.project_id, checklist.completed_by, checklist.id, 1, checklist.completed_at
FROM dbo.DC_Checklists AS checklist
INNER JOIN dbo.DC_Projects AS project ON project.id = checklist.project_id
INNER JOIN dbo.DC_Users AS users ON users.id = checklist.completed_by AND users.role <> 'ADMIN'
CROSS APPLY STRING_SPLIT(ISNULL(project.primary_staff_ids, ''), ',') AS staff
WHERE checklist.is_completed = 1
  AND checklist.completed_by IS NOT NULL
  AND TRY_CAST(staff.value AS INT) = checklist.completed_by
  AND NOT EXISTS (
    SELECT 1
    FROM dbo.DC_Staff_Checklist_Progress AS progress
    WHERE progress.project_id = checklist.project_id
      AND progress.staff_id = checklist.completed_by
      AND progress.step_id = checklist.id
  );
*/

-- ============================================================================
-- VERIFICATION QUERIES
-- ============================================================================

-- Check table exists
SELECT * FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'DC_Staff_Checklist_Progress';

-- Check stored procedures
SELECT ROUTINE_NAME FROM INFORMATION_SCHEMA.ROUTINES 
WHERE ROUTINE_NAME IN ('sp_GetStaffProgress', 'sp_UpdateStaffChecklistStep');

-- Test: Get progress for project 1
-- EXEC sp_GetStaffProgress @project_id = 1;

-- Test: Update engineer 1's progress for step 10
-- EXEC sp_UpdateStaffChecklistStep @project_id = 1, @staff_id = 1, @step_id = 10, @is_completed = 1, @completed_at = GETDATE();

PRINT '============================================================';
PRINT 'Dual-Progress Tracking Schema Deployed Successfully';
PRINT '============================================================';
PRINT 'Table: DC_Staff_Checklist_Progress (composite PK: project_id, staff_id, step_id)';
PRINT 'Proc:  sp_GetStaffProgress (@project_id)';
PRINT 'Proc:  sp_UpdateStaffChecklistStep (@project_id, @staff_id, @step_id, @is_completed, @completed_at)';
PRINT '============================================================';