const { db } = require('../config/db');

const ASSET_TAG_PREFIXES = {
  SERVER: 'SRV',
  SWITCH: 'SW',
  STORAGE_SAN: 'SAN',
  FIREWALL: 'FW',
  PDU: 'PDU',
  LICENSE: 'LIC'
};

function getNextAssetTag(assetType, assets) {
  const prefix = ASSET_TAG_PREFIXES[assetType];
  if (!prefix) return null;

  const tagPattern = new RegExp(`^${prefix}-(\\d+)$`, 'i');
  const highestSequence = assets.reduce((highest, asset) => {
    const match = tagPattern.exec(asset.assetTag || '');
    return match ? Math.max(highest, Number(match[1])) : highest;
  }, 0);
  const sequence = Math.max(highestSequence, assets.filter(asset => asset.assetType === assetType).length) + 1;
  return `${prefix}-${String(sequence).padStart(3, '0')}`;
}

exports.getAssets = async (req, res) => {
  try {
    const { type, rack, status, search } = req.query;
    let assets = await db.getAssets();

    if (type && type !== 'ALL') {
      assets = assets.filter(a => a.assetType === type);
    }
    if (status && status !== 'ALL') {
      assets = assets.filter(a => a.status === status);
    }
    if (rack) {
      assets = assets.filter(a => a.rackLocation.toLowerCase().includes(rack.toLowerCase()));
    }
    if (search) {
      const q = search.toLowerCase();
      assets = assets.filter(a =>
        a.name.toLowerCase().includes(q) ||
        a.assetTag.toLowerCase().includes(q) ||
        (a.ipAddress && a.ipAddress.toLowerCase().includes(q)) ||
        (a.serialNumber && a.serialNumber.toLowerCase().includes(q))
      );
    }

    res.json({ success: true, count: assets.length, data: assets });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getAssetById = async (req, res) => {
  try {
    const asset = await db.getAssetById(req.params.id);
    if (!asset) {
      return res.status(404).json({ success: false, message: 'Asset not found' });
    }
    res.json({ success: true, data: asset });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createAsset = async (req, res) => {
  try {
    const { name, assetType = 'SERVER', rackLocation, ipAddress, managementIp, osFirmwareVersion, serialNumber, specs, status } = req.body;
    if (!name || !rackLocation) {
      return res.status(400).json({ success: false, message: 'Name and Rack Location are required' });
    }
    const normalizedAssetType = String(assetType).toUpperCase();
    const assetTag = getNextAssetTag(normalizedAssetType, await db.getAssets());
    if (!assetTag) {
      return res.status(400).json({ success: false, message: 'Unsupported asset type.' });
    }

    const newAsset = await db.createAsset({
      assetTag,
      name,
      assetType: normalizedAssetType,
      rackLocation,
      ipAddress,
      managementIp,
      osFirmwareVersion,
      serialNumber,
      specs,
      status
    });
    res.status(201).json({ success: true, message: 'Asset registered in DC Inventory', data: newAsset });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateAsset = async (req, res) => {
  try {
    const updated = await db.updateAsset(req.params.id, req.body);
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Asset not found' });
    }
    res.json({ success: true, message: 'Asset updated successfully', data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteAsset = async (req, res) => {
  try {
    const deleted = await db.deleteAsset(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Asset not found' });
    }
    res.json({ success: true, message: 'Asset removed from inventory' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
