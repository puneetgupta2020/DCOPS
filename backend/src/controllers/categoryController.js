const { db, sql } = require('../config/db');

exports.getCategories = async (req, res) => {
  try {
    const categories = await db.getCategories();
    res.json({
      success: true,
      data: categories
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message || 'Failed to retrieve categories'
    });
  }
};

exports.getCategoryById = async (req, res) => {
  try {
    const category = await db.getCategoryById(req.params.id);
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }
    res.json({ success: true, data: category });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createCategory = async (req, res) => {
  try {
    const { name, shortLabel, codePrefix, badge, description, color, icon, categoryKey, category, service } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Category Name is required'
      });
    }

    const created = await db.createCategory({
      name: name.trim(),
      shortLabel: (shortLabel || name).trim(),
      codePrefix: (codePrefix || name.substring(0, 3)).trim().toUpperCase(),
      categoryKey: categoryKey || name.trim().replace(/[^a-zA-Z0-9]/g, '_').toUpperCase(),
      category: category ? category.trim().toUpperCase() : null,
      service: service ? service.trim().toUpperCase() : null,
      badge: badge || 'Custom Work',
      description: description || '',
      color: color || 'blue',
      icon: icon || 'Layers'
    });

    res.status(201).json({
      success: true,
      message: 'Category created successfully',
      data: created
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message || 'Failed to create category'
    });
  }
};

exports.updateCategory = async (req, res) => {
  try {
    const updated = await db.updateCategory(req.params.id, req.body);
    if (!updated) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    res.json({
      success: true,
      message: 'Category updated successfully',
      data: updated
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message || 'Failed to update category'
    });
  }
};

exports.deleteCategory = async (req, res) => {
  try {
    const success = await db.deleteCategory(req.params.id);
    if (!success) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    res.json({
      success: true,
      message: 'Category removed successfully'
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message || 'Failed to delete category'
    });
  }
};

exports.getNextCategoryUID = async (req, res) => {
  try {
    const category = req.query.category || 'IMPLEMENTATION';
    const year = req.query.year ? parseInt(req.query.year, 10) : new Date().getFullYear();
    const uid = await db.generateCategoryUID(category, year);

    res.json({
      success: true,
      data: {
        uid,
        category,
        year
      }
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message || 'Failed to generate category UID'
    });
  }
};

exports.getServices = async (req, res) => {
  try {
    const services = await db.getServices();
    res.json({
      success: true,
      data: services
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message || 'Failed to retrieve services'
    });
  }
};

exports.createService = async (req, res) => {
  try {
    const { name, icon, description, serviceKey } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Service name is required' });
    }

    const created = await db.createService({
      name: name.trim(),
      serviceKey: serviceKey || name.trim().replace(/[^a-zA-Z0-9]/g, '_').toUpperCase(),
      icon: icon || 'Server',
      description: description || ''
    });

    res.status(201).json({
      success: true,
      message: 'Service created successfully',
      data: created
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message || 'Failed to create service'
    });
  }
};

exports.updateService = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, icon, description, serviceKey } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Service name is required' });
    }

    const existing = await db.getServiceById(Number(id));
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Service not found' });
    }

    const updated = await db.updateService(Number(id), {
      name: name.trim(),
      icon: icon || existing.icon,
      description: description !== undefined ? description : existing.description,
      serviceKey: serviceKey || existing.serviceKey
    });

    res.json({
      success: true,
      message: 'Service updated successfully',
      data: updated
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message || 'Failed to update service'
    });
  }
};

exports.deleteService = async (req, res) => {
  try {
    const { id } = req.params;

    const existing = await db.getServiceById(Number(id));
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Service not found' });
    }

    // Check if any projects reference this service
    const projects = await db.getProjects();
    const inUse = projects.some(p => p.domain === existing.serviceKey || p.domain === existing.name);
    if (inUse) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete service: one or more projects are using it'
      });
    }

    await db.deleteService(Number(id));

    res.json({
      success: true,
      message: 'Service deleted successfully'
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message || 'Failed to delete service'
    });
  }
};

exports.getLocations = async (req, res) => {
  try {
    const locations = await db.getLocations();
    res.json({ success: true, data: locations });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createLocation = async (req, res) => {
  try {
    const { name, shortLabel, building, floor, room, rack, description, color, icon, locationKey } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Location name is required' });
    }
    if (!building || !building.trim()) {
      return res.status(400).json({ success: false, message: 'Building is required' });
    }
    if (!floor || !floor.trim()) {
      return res.status(400).json({ success: false, message: 'Floor is required' });
    }
    if (!room || !room.trim()) {
      return res.status(400).json({ success: false, message: 'Room is required' });
    }

    const created = await db.createLocation({
      name: name.trim(),
      locationKey: locationKey || '',
      shortLabel: shortLabel || name.trim(),
      building: building.trim(),
      floor: floor.trim(),
      room: room.trim(),
      rack: rack || '',
      description: description || '',
      color: color || 'blue',
      icon: icon || 'MapPin'
    });

    res.status(201).json({
      success: true,
      message: 'Location created successfully',
      data: created
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message || 'Failed to create location'
    });
  }
};

exports.updateLocation = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, shortLabel, building, floor, room, rack, description, color, icon, locationKey } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Location name is required' });
    }

    const existing = await db.getLocationById(Number(id));
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Location not found' });
    }

    const updated = await db.updateLocation(Number(id), {
      name: name.trim(),
      locationKey: locationKey || existing.locationKey,
      shortLabel: shortLabel || existing.shortLabel,
      building: building.trim(),
      floor: floor.trim(),
      room: room.trim(),
      rack: rack || '',
      description: description || '',
      color: color || 'blue',
      icon: icon || 'MapPin'
    });

    res.json({
      success: true,
      message: 'Location updated successfully',
      data: updated
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message || 'Failed to update location'
    });
  }
};

exports.deleteLocation = async (req, res) => {
  try {
    const { id } = req.params;

    const existing = await db.getLocationById(Number(id));
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Location not found' });
    }

    await db.deleteLocation(Number(id));

    res.json({
      success: true,
      message: 'Location deleted successfully'
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message || 'Failed to delete location'
    });
  }
};

// Category Document CRUD
exports.getCategoryDocuments = async (req, res) => {
  try {
    const images = await db.getCategoryDocuments(req.params.id);
    res.json({ success: true, data: images });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createCategoryDocument = async (req, res) => {
  try {
    const { tagName, caption, userId, serviceName, categoryKey, uploadPath } = req.body;
    const file = req.file;
    if (!file) {
      return res.status(400).json({ success: false, message: 'Document file is required' });
    }

    // Resolve category key for the upload path
    let resolvedCategoryKey = categoryKey || 'general';
    if (!categoryKey) {
      const category = await db.getCategoryById(req.params.id);
      resolvedCategoryKey = category?.categoryKey || category?.name?.replace(/[^a-zA-Z0-9]/g, '_').toUpperCase() || 'GENERAL';
    }

    const document = await db.createCategoryDocument({
      categoryId: req.params.id,
      tagName: tagName || '',
      fileName: file.filename,
      filePath: `/uploads/${uploadPath || 'categories'}/${resolvedCategoryKey}/${file.filename}`,
      mimeType: file.mimetype,
      fileSize: file.size,
      caption: caption || '',
      uploadedBy: userId || 1
    });

    res.status(201).json({ success: true, message: 'Document uploaded successfully', data: document });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteCategoryDocument = async (req, res) => {
  try {
    const document = await db.getCategoryDocumentById(req.params.id);
    if (!document) {
      return res.status(404).json({ success: false, message: 'Document not found' });
    }

    const fs = require('fs');
    const path = require('path');
    const fullPath = path.join(__dirname, '../../', document.filePath);
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }

    const deleted = await db.deleteCategoryDocument(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Document not found' });
    }

    res.json({ success: true, message: 'Document deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

