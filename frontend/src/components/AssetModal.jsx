import React, { useEffect, useState } from 'react';
import { X, Server, AlertTriangle } from 'lucide-react';

const ASSET_TAG_PREFIXES = {
  SERVER: 'SRV',
  SWITCH: 'SW',
  STORAGE_SAN: 'SAN',
  FIREWALL: 'FW',
  PDU: 'PDU',
  LICENSE: 'LIC'
};

function getNextAssetTag(assetType, assets) {
  const prefix = ASSET_TAG_PREFIXES[assetType] || 'AST';
  const tagPattern = new RegExp(`^${prefix}-(\\d+)$`, 'i');
  const highestSequence = assets.reduce((highest, asset) => {
    const match = tagPattern.exec(asset.assetTag || '');
    return match ? Math.max(highest, Number(match[1])) : highest;
  }, 0);
  const sequence = Math.max(highestSequence, assets.filter(asset => asset.assetType === assetType).length) + 1;
  return `${prefix}-${String(sequence).padStart(3, '0')}`;
}

export default function AssetModal({ isOpen, onClose, onAssetCreated, assets = [] }) {
  const [form, setForm] = useState({
    assetTag: '',
    name: '',
    assetType: 'SERVER',
    rackLocation: '',
    ipAddress: '',
    managementIp: '',
    osFirmwareVersion: '',
    serialNumber: '',
    specs: '',
    status: 'ACTIVE'
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setForm(current => ({
      ...current,
      assetTag: getNextAssetTag(current.assetType, assets)
    }));
  }, [isOpen, assets]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.assetTag || !form.name || !form.rackLocation) {
      setError('Asset Tag, Name, and Rack Location are required.');
      return;
    }

    try {
      setLoading(true);
      await onAssetCreated(form);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to add asset');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-[#111827] border border-gray-800 rounded-2xl w-full max-w-xl flex flex-col shadow-2xl overflow-hidden my-6">
        <div className="px-6 py-4 border-b border-gray-800 flex items-center justify-between bg-[#0E1526]">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-cyan-600/20 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <Server className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">Register Data Center Asset</h2>
              <p className="text-xs text-slate-400">Add physical server, switch, rack equipment, or license</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-rose-950/60 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Asset Tag (Auto-assigned)</label>
              <input
                type="text"
                readOnly
                value={form.assetTag}
                aria-label="Automatically assigned asset tag"
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-cyan-300 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Asset Type</label>
              <select
                value={form.assetType}
                onChange={e => {
                  const assetType = e.target.value;
                  setForm(current => ({
                    ...current,
                    assetType,
                    assetTag: getNextAssetTag(assetType, assets)
                  }));
                }}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:border-cyan-500"
              >
                <option value="SERVER">Server / Bare-Metal</option>
                <option value="SWITCH">Network Switch / Router</option>
                <option value="STORAGE_SAN">SAN / NAS Storage</option>
                <option value="FIREWALL">Firewall / Security Appliance</option>
                <option value="PDU">PDU / UPS Power</option>
                <option value="LICENSE">Software License / Subscription</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Device Name / Model *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Dell PowerEdge R750 or Cisco Nexus 9336C"
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:border-cyan-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Rack Location *</label>
              <input
                type="text"
                required
                value={form.rackLocation}
                onChange={e => setForm({ ...form, rackLocation: e.target.value })}
                placeholder="e.g. Rack A-04 (U12-U14)"
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:border-cyan-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Production IP</label>
              <input
                type="text"
                value={form.ipAddress}
                onChange={e => setForm({ ...form, ipAddress: e.target.value })}
                placeholder="e.g. 172.19.10.45"
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-mono focus:border-cyan-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Management IP (iDRAC / iLO / Console)</label>
              <input
                type="text"
                value={form.managementIp}
                onChange={e => setForm({ ...form, managementIp: e.target.value })}
                placeholder="e.g. 172.19.100.45 (iDRAC9)"
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-mono focus:border-cyan-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">OS / Current Firmware</label>
              <input
                type="text"
                value={form.osFirmwareVersion}
                onChange={e => setForm({ ...form, osFirmwareVersion: e.target.value })}
                placeholder="e.g. ESXi 8.0U2 / BIOS 1.9.2"
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:border-cyan-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Serial Number / Service Tag</label>
            <input
              type="text"
              value={form.serialNumber}
              onChange={e => setForm({ ...form, serialNumber: e.target.value })}
              placeholder="e.g. CN-0ABC12-48220"
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-mono focus:border-cyan-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Hardware Specs / Notes</label>
            <input
              type="text"
              value={form.specs}
              onChange={e => setForm({ ...form, specs: e.target.value })}
              placeholder="e.g. 2x Xeon Gold, 512GB RAM, 8x NVMe SSD"
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:border-cyan-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-gray-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white transition disabled:opacity-50"
            >
              {loading ? 'Adding...' : 'Save Asset to DC'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
