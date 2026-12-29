IF COL_LENGTH('dbo.DC_ChecklistTemplates', 'category_key') IS NULL
  ALTER TABLE dbo.DC_ChecklistTemplates ADD category_key VARCHAR(50) NULL;

IF COL_LENGTH('dbo.DC_ChecklistTemplates', 'service_key') IS NULL
  ALTER TABLE dbo.DC_ChecklistTemplates ADD service_key VARCHAR(50) NULL;
