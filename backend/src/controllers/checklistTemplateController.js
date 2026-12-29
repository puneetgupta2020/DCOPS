const { db } = require('../config/db');

const VALID_STAGES = new Set(['PRE_CHECKS', 'IMPLEMENTATION', 'POST_VERIFICATION']);
const VALID_ASSIGNEES = new Set(['LEAD', 'SECONDARY']);

function parseTemplateInput(body) {
  body = body || {};
  const categoryKey = String(body.categoryKey || '').trim().toUpperCase();
  const serviceKey = body.serviceKey ? String(body.serviceKey).trim().toUpperCase() : null;
  const stepNumber = Number(body.stepNumber);
  const stage = String(body.stage || '').trim().toUpperCase();
  const taskDescription = String(body.taskDescription || '').trim();
  const assigneeRole = String(body.assigneeRole || '').trim().toUpperCase();

  if (!categoryKey) return { error: 'Category is required.' };
  if (!Number.isSafeInteger(stepNumber) || stepNumber < 1) {
    return { error: 'Step number must be a positive whole number.' };
  }
  if (!VALID_STAGES.has(stage)) return { error: 'Select a valid checklist stage.' };
  if (!taskDescription) return { error: 'Task description is required.' };
  if (taskDescription.length > 4000) return { error: 'Task description cannot exceed 4,000 characters.' };
  if (!VALID_ASSIGNEES.has(assigneeRole)) return { error: 'Select LEAD or SECONDARY as the assignee.' };

  return {
    data: { categoryKey, serviceKey, stepNumber, stage, taskDescription, assigneeRole }
  };
}

async function validateScope(template) {
  const [categories, services] = await Promise.all([db.getCategories(), db.getServices()]);
  if (!categories.some(category => category.categoryKey.toUpperCase() === template.categoryKey)) {
    return 'Selected category is not active.';
  }
  if (template.serviceKey && !services.some(service => service.serviceKey.toUpperCase() === template.serviceKey)) {
    return 'Selected service is not active.';
  }
  return null;
}

function sendError(res, error) {
  const isConflict = error.number === 2601 || error.number === 2627;
  res.status(isConflict ? 409 : 500).json({
    success: false,
    message: isConflict
      ? 'A checklist step already uses that number for this category and service.'
      : error.message || 'Checklist template operation failed.'
  });
}

exports.getTemplates = async (req, res) => {
  try {
    const templates = await db.getChecklistTemplateConfigs();
    res.json({ success: true, data: templates });
  } catch (error) {
    sendError(res, error);
  }
};

exports.createTemplate = async (req, res) => {
  const parsed = parseTemplateInput(req.body);
  if (parsed.error) return res.status(400).json({ success: false, message: parsed.error });

  try {
    const scopeError = await validateScope(parsed.data);
    if (scopeError) return res.status(400).json({ success: false, message: scopeError });

    const template = await db.createChecklistTemplateConfig(parsed.data);
    res.status(201).json({ success: true, data: template });
  } catch (error) {
    sendError(res, error);
  }
};

exports.updateTemplate = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    return res.status(400).json({ success: false, message: 'Checklist template ID is invalid.' });
  }
  const parsed = parseTemplateInput(req.body);
  if (parsed.error) return res.status(400).json({ success: false, message: parsed.error });

  try {
    const scopeError = await validateScope(parsed.data);
    if (scopeError) return res.status(400).json({ success: false, message: scopeError });

    const template = await db.updateChecklistTemplateConfig(id, parsed.data);
    if (!template) return res.status(404).json({ success: false, message: 'Checklist template not found.' });
    res.json({ success: true, data: template });
  } catch (error) {
    sendError(res, error);
  }
};

exports.deleteTemplate = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    return res.status(400).json({ success: false, message: 'Checklist template ID is invalid.' });
  }

  try {
    const deleted = await db.deleteChecklistTemplateConfig(id);
    if (!deleted) return res.status(404).json({ success: false, message: 'Checklist template not found.' });
    res.json({ success: true, message: 'Checklist template deleted.' });
  } catch (error) {
    sendError(res, error);
  }
};
