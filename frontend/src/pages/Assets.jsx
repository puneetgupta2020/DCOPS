import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  Server,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Cpu,
  Network,
  HardDrive,
  KeyRound,
  ShieldAlert,
  Trash2
} from 'lucide-react';

const typeIcons = {
  SERVER: Server,
  SWITCH: Network,
  STORAGE_SAN: HardDrive,
  LICENSE: KeyRound,
  FIREWALL: ShieldAlert,
  PDU: Cpu
};

export default function Assets({ assets = [], onOpenNewAsset, onDeleteAsset }) {
  const { isAdmin } = useAuth();
  const [search, setSearch] = useState('');
  const [selectedType, setSelectedType] = useState('ALL');

  const filtered = assets.filter(a => {
    if (selectedType !== 'ALL' && a.assetType !== selectedType) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const matchName = a.name.toLowerCase().includes(q);
      const matchTag = a.assetTag.toLowerCase().includes(q);
      const matchRack = a.rackLocation.toLowerCase().includes(q);
      const matchIp = a.ipAddress && a.ipAddress.toLowerCase().includes(q);
      const matchSerial = a.serialNumber && a.serialNumber.toLowerCase().includes(q);
      if (!matchName && !matchTag && !matchRack && !matchIp && !matchSerial) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-white">Data Center Asset & Rack Inventory</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Physical racks, blade servers, ToR switches, SAN arrays, and software license entitlements
          </p>
        </div>
        <button
          onClick={onOpenNewAsset}
          className="flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white shadow-md shadow-cyan-600/30 transition active:scale-95 self-start md:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Register DC Asset</span>
        </button>
      </div>

      {/* Filter Tabs by Asset Type */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-gray-800 scrollbar-none">
        {['ALL', 'SERVER', 'SWITCH', 'STORAGE_SAN', 'LICENSE', 'FIREWALL', 'PDU'].map((typeKey) => {
          const count = typeKey === 'ALL' ? assets.length : assets.filter(a => a.assetType === typeKey).length;
          const isSelected = selectedType === typeKey;

          return (
            <button
              key={typeKey}
              onClick={() => setSelectedType(typeKey)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition flex items-center gap-1.5 ${
                isSelected
                  ? 'bg-cyan-500 text-black font-semibold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <span>{typeKey.replace('_', ' ')}</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${isSelected ? 'bg-cyan-950 text-white' : 'bg-slate-800 text-slate-300'}`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search Input */}
      <div className="relative w-full">
        <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter assets by tag (SRV-R04-U12), rack location, IP address, serial number, or vendor model..."
          className="w-full pl-9 pr-4 py-2 rounded-lg bg-slate-900 border border-slate-800 text-white text-xs placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 transition"
        />
      </div>

      {/* Assets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((asset) => {
          const Icon = typeIcons[asset.assetType] || Server;

          return (
            <div
              key={asset.id}
              className="p-5 rounded-2xl bg-[#111827] border border-gray-800 hover:border-gray-700 transition shadow-sm flex flex-col justify-between group"
            >
              <div>
                {/* Header Tag and Type */}
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <div className="p-2 rounded-lg bg-cyan-950/60 border border-cyan-800/60 text-cyan-400">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-mono text-xs font-bold text-cyan-300">{asset.assetTag}</div>
                      <div className="text-[10px] text-slate-500 uppercase font-semibold">{asset.assetType}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold uppercase border ${
                      asset.status === 'ACTIVE'
                        ? 'bg-emerald-950/70 text-emerald-300 border-emerald-800/60'
                        : asset.status === 'WARNING'
                        ? 'bg-amber-950/70 text-amber-300 border-amber-800/60'
                        : 'bg-slate-800 text-slate-300 border-slate-700'
                    }`}>
                      {asset.status}
                    </span>
                    {isAdmin && (
                      <button
                        onClick={() => {
                          if (confirm(`Remove asset ${asset.assetTag} from DC Inventory?`)) {
                            onDeleteAsset(asset.id);
                          }
                        }}
                        className="p-1 rounded text-slate-500 hover:text-rose-400 hover:bg-rose-950/40 transition opacity-0 group-hover:opacity-100"
                        title="Delete Asset"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Name */}
                <h3 className="text-sm font-bold text-white line-clamp-1">{asset.name}</h3>

                {/* Hardware Specs */}
                {asset.specs && (
                  <p className="text-xs text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                    {asset.specs}
                  </p>
                )}
              </div>

              {/* Technical Details Footer */}
              <div className="mt-4 pt-3 border-t border-gray-800/80 space-y-1.5 text-xs font-mono">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-slate-500">Rack Location:</span>
                  <span className="text-white font-medium">{asset.rackLocation}</span>
                </div>
                {asset.ipAddress && (
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="text-slate-500">Production IP:</span>
                    <span className="text-cyan-400">{asset.ipAddress}</span>
                  </div>
                )}
                {asset.managementIp && (
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="text-slate-500">Mgmt (BMC):</span>
                    <span className="text-slate-300 truncate max-w-[170px]">{asset.managementIp}</span>
                  </div>
                )}
                {asset.osFirmwareVersion && (
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="text-slate-500">OS/Firmware:</span>
                    <span className="text-slate-300 truncate max-w-[170px]">{asset.osFirmwareVersion}</span>
                  </div>
                )}
                {asset.serialNumber && (
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="text-slate-500">Serial/Tag:</span>
                    <span className="text-slate-400">{asset.serialNumber}</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
