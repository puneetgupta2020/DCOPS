IF EXISTS (
  SELECT 1
  FROM sys.key_constraints
  WHERE name = 'UQ_DC_ChecklistTemplates_ProjectType_Step'
    AND parent_object_id = OBJECT_ID('dbo.DC_ChecklistTemplates')
)
  ALTER TABLE dbo.DC_ChecklistTemplates DROP CONSTRAINT UQ_DC_ChecklistTemplates_ProjectType_Step;

IF EXISTS (
  SELECT 1
  FROM sys.columns
  WHERE object_id = OBJECT_ID('dbo.DC_ChecklistTemplates')
    AND name = 'project_type'
    AND is_nullable = 0
)
  ALTER TABLE dbo.DC_ChecklistTemplates ALTER COLUMN project_type VARCHAR(50) NULL;

IF NOT EXISTS (
  SELECT 1
  FROM sys.indexes
  WHERE object_id = OBJECT_ID('dbo.DC_ChecklistTemplates')
    AND name = 'UX_DC_ChecklistTemplates_ProjectType_Step'
)
  CREATE UNIQUE INDEX UX_DC_ChecklistTemplates_ProjectType_Step
    ON dbo.DC_ChecklistTemplates (project_type, step_number)
    WHERE project_type IS NOT NULL;

IF NOT EXISTS (
  SELECT 1
  FROM sys.indexes
  WHERE object_id = OBJECT_ID('dbo.DC_ChecklistTemplates')
    AND name = 'UX_DC_ChecklistTemplates_CategoryServiceStep'
)
  CREATE UNIQUE INDEX UX_DC_ChecklistTemplates_CategoryServiceStep
    ON dbo.DC_ChecklistTemplates (category_key, service_key, step_number)
    WHERE category_key IS NOT NULL;
