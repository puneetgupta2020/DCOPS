import React from 'react';
import {
  Rocket,
  Server,
  Network,
  Cpu,
  KeyRound,
  Layers,
  Wifi,
  Cable,
  Wrench,
  ShieldCheck
} from 'lucide-react';

export const projectCategories = {
  IMPLEMENTATION: {
    id: 'IMPLEMENTATION',
    label: 'Implementation Project',
    shortLabel: 'Implementation',
    badge: 'New Deployment',
    color: 'text-purple-400 bg-purple-950/40 border-purple-800/50',
    accentColor: 'purple',
    activeStyle: 'border-purple-500 bg-purple-950/40 ring-2 ring-purple-500/60 shadow-lg shadow-purple-950/50',
    icon: Rocket,
    desc: 'New bare-metal/VM servers, application stacks, network fabrics, switches, wireless APs & cabling'
  },
  UPGRADATION: {
    id: 'UPGRADATION',
    label: 'Upgradation Project',
    shortLabel: 'Upgradation',
    badge: 'Upgrade & Scale',
    color: 'text-blue-400 bg-blue-950/40 border-blue-800/50',
    accentColor: 'blue',
    activeStyle: 'border-blue-500 bg-blue-950/40 ring-2 ring-blue-500/60 shadow-lg shadow-blue-950/50',
    icon: Cpu,
    desc: 'Hardware expansion (RAM/CPU/NVMe), switch NOS upgrades, 100G uplinks, wireless modernizations & cabling revamp'
  },
  MAINTENANCE: {
    id: 'MAINTENANCE',
    label: 'Scheduled Maintenance Services',
    shortLabel: 'Scheduled Maintenance',
    badge: 'Service & Health',
    color: 'text-emerald-400 bg-emerald-950/40 border-emerald-800/50',
    accentColor: 'emerald',
    activeStyle: 'border-emerald-500 bg-emerald-950/40 ring-2 ring-emerald-500/60 shadow-lg shadow-emerald-950/50',
    icon: Wrench,
    desc: 'Preventive servicing, thermal/PSU inspection, cable dressing & OTDR testing, RF surveys & system health audits'
  }
};

export const projectServices = {
  SERVER: {
    id: 'SERVER',
    label: 'Server',
    icon: Server
  },
  APPLICATION: {
    id: 'APPLICATION',
    label: 'Application',
    icon: Rocket
  },
  NETWORK: {
    id: 'NETWORK',
    label: 'Network',
    icon: Network
  },
  SWITCH: {
    id: 'SWITCH',
    label: 'Switch',
    icon: Layers
  },
  WIRELESS: {
    id: 'WIRELESS',
    label: 'Wireless',
    icon: Wifi
  },
  CABLE_WORK: {
    id: 'CABLE_WORK',
    label: 'Cable Work',
    icon: Cable
  }
};

export const projectTypeDetails = {
  // ================= IMPLEMENTATION CATEGORY =================
  IMPLEMENTATION_SERVER: {
    key: 'IMPLEMENTATION_SERVER',
    category: 'IMPLEMENTATION',
    service: 'SERVER',
    label: 'Server Implementation',
    shortLabel: 'Server Impl',
    color: 'text-purple-400 bg-purple-950/40 border-purple-800/50',
    activeBorder: 'border-purple-500 bg-purple-950/40 ring-1 ring-purple-500',
    icon: Server,
    desc: 'New bare-metal/VM host deployment, rack rail mounting, hypervisor setup & provisioning',
    placeholder: 'e.g. Dell PowerEdge R750 Cluster Deployment & ESXi 8.0 Provisioning',
    scopePlaceholder: 'Detail rack RU assignment, dual PDU power draw, IPMI/iDRAC static IPs, and baseline OS image...'
  },
  APPLICATION_IMPLEMENTATION: {
    key: 'APPLICATION_IMPLEMENTATION',
    category: 'IMPLEMENTATION',
    service: 'APPLICATION',
    label: 'Application Implementation',
    shortLabel: 'App Impl',
    color: 'text-purple-400 bg-purple-950/40 border-purple-800/50',
    activeBorder: 'border-purple-500 bg-purple-950/40 ring-1 ring-purple-500',
    icon: Rocket,
    desc: 'New enterprise app stack, database cluster, Kubernetes container platform & microservices',
    placeholder: 'e.g. High-Performance Kubernetes Bare-Metal Cluster Deployment',
    scopePlaceholder: 'Specify master/worker node topology, persistent storage mount, ingress routing VIPs, and namespace configs...'
  },
  IMPLEMENTATION_APPLICATION: {
    // Alias to APPLICATION_IMPLEMENTATION
    key: 'APPLICATION_IMPLEMENTATION',
    category: 'IMPLEMENTATION',
    service: 'APPLICATION',
    label: 'Application Implementation',
    shortLabel: 'App Impl',
    color: 'text-purple-400 bg-purple-950/40 border-purple-800/50',
    activeBorder: 'border-purple-500 bg-purple-950/40 ring-1 ring-purple-500',
    icon: Rocket,
    desc: 'New enterprise app stack, database cluster, Kubernetes container platform & microservices',
    placeholder: 'e.g. High-Performance Kubernetes Bare-Metal Cluster Deployment',
    scopePlaceholder: 'Specify master/worker node topology, persistent storage mount, ingress routing VIPs, and namespace configs...'
  },
  IMPLEMENTATION_NETWORK: {
    key: 'IMPLEMENTATION_NETWORK',
    category: 'IMPLEMENTATION',
    service: 'NETWORK',
    label: 'Network Implementation',
    shortLabel: 'Network Impl',
    color: 'text-purple-400 bg-purple-950/40 border-purple-800/50',
    activeBorder: 'border-purple-500 bg-purple-950/40 ring-1 ring-purple-500',
    icon: Network,
    desc: 'Core routing architecture, spine-leaf fabric deployment, VLAN segmentation & IPAM subnets',
    placeholder: 'e.g. Data Center Spine-Leaf 100G Fabric Installation & BGP Peering',
    scopePlaceholder: 'Outline core routing topology, ASN allocations, VRF instances, upstream transit peers, and ACLs...'
  },
  IMPLEMENTATION_SWITCH: {
    key: 'IMPLEMENTATION_SWITCH',
    category: 'IMPLEMENTATION',
    service: 'SWITCH',
    label: 'Switch Implementation',
    shortLabel: 'Switch Impl',
    color: 'text-purple-400 bg-purple-950/40 border-purple-800/50',
    activeBorder: 'border-purple-500 bg-purple-950/40 ring-1 ring-purple-500',
    icon: Layers,
    desc: 'Top-of-Rack / Distribution switch racking, port-channel provisioning & trunk allocation',
    placeholder: 'e.g. Cisco Nexus 93180YC ToR Switch Deployment in Rack Row B',
    scopePlaceholder: 'Specify switch mounting location, 48x25G SFP28 breakout ports, LACP bonding, and management console...'
  },
  IMPLEMENTATION_WIRELESS: {
    key: 'IMPLEMENTATION_WIRELESS',
    category: 'IMPLEMENTATION',
    service: 'WIRELESS',
    label: 'Wireless Implementation',
    shortLabel: 'Wireless Impl',
    color: 'text-purple-400 bg-purple-950/40 border-purple-800/50',
    activeBorder: 'border-purple-500 bg-purple-950/40 ring-1 ring-purple-500',
    icon: Wifi,
    desc: 'Data center Wi-Fi access points, wireless controllers & IoT environmental telemetry sensors',
    placeholder: 'e.g. Enterprise Wi-Fi 6E Access Points Deployment in DC Halls',
    scopePlaceholder: 'Detail ceiling/strut AP mounts, PoE+ switch port budgets, SSID VLAN mapping, and WLC join credentials...'
  },
  IMPLEMENTATION_CABLE_WORK: {
    key: 'IMPLEMENTATION_CABLE_WORK',
    category: 'IMPLEMENTATION',
    service: 'CABLE_WORK',
    label: 'Cable Work Implementation',
    shortLabel: 'Cable Impl',
    color: 'text-purple-400 bg-purple-950/40 border-purple-800/50',
    activeBorder: 'border-purple-500 bg-purple-950/40 ring-1 ring-purple-500',
    icon: Cable,
    desc: 'Structured fiber MPO/LC trunking, Cat6A patch panel runs & rack cable management looms',
    placeholder: 'e.g. High-Density MPO/MTP Fiber Trunk Installation & Row A-B Patching',
    scopePlaceholder: 'Specify overhead tray pathways, OM4 multi-mode trunk lengths, patch panel port map, and bend radius constraints...'
  },

  // ================= UPGRADATION CATEGORY =================
  SERVER_UPGRADE: {
    key: 'SERVER_UPGRADE',
    category: 'UPGRADATION',
    service: 'SERVER',
    label: 'Server Upgrade',
    shortLabel: 'Server Upgrade',
    color: 'text-blue-400 bg-blue-950/40 border-blue-800/50',
    activeBorder: 'border-blue-500 bg-blue-950/40 ring-1 ring-blue-500',
    icon: Server,
    desc: 'RAM, CPU, NVMe SSD, PSU or motherboard hardware replacement and capacity expansion',
    placeholder: 'e.g. Database Cluster RAM & NVMe Storage Capacity Upgrade',
    scopePlaceholder: 'List replacement component serials, DIMM channel slots, thermal paste application, and pre-failover steps...'
  },
  UPGRADE_SERVER: {
    // Alias to SERVER_UPGRADE
    key: 'SERVER_UPGRADE',
    category: 'UPGRADATION',
    service: 'SERVER',
    label: 'Server Upgrade',
    shortLabel: 'Server Upgrade',
    color: 'text-blue-400 bg-blue-950/40 border-blue-800/50',
    activeBorder: 'border-blue-500 bg-blue-950/40 ring-1 ring-blue-500',
    icon: Server,
    desc: 'RAM, CPU, NVMe SSD, PSU or motherboard hardware replacement and capacity expansion',
    placeholder: 'e.g. Database Cluster RAM & NVMe Storage Capacity Upgrade',
    scopePlaceholder: 'List replacement component serials, DIMM channel slots, thermal paste application, and pre-failover steps...'
  },
  UPGRADE_APPLICATION: {
    key: 'UPGRADE_APPLICATION',
    category: 'UPGRADATION',
    service: 'APPLICATION',
    label: 'Application Upgrade',
    shortLabel: 'App Upgrade',
    color: 'text-blue-400 bg-blue-950/40 border-blue-800/50',
    activeBorder: 'border-blue-500 bg-blue-950/40 ring-1 ring-blue-500',
    icon: Rocket,
    desc: 'Application stack upgrade, database major/minor version migration & runtime patch',
    placeholder: 'e.g. Enterprise App Stack 4.0 & PostgreSQL Major Version Upgrade',
    scopePlaceholder: 'Document schema migrations, binary upgrade commands, database dump verification, and rollback snapshots...'
  },
  NETWORK_UPGRADE: {
    key: 'NETWORK_UPGRADE',
    category: 'UPGRADATION',
    service: 'NETWORK',
    label: 'Network Upgrade',
    shortLabel: 'Network Upgrade',
    color: 'text-blue-400 bg-blue-950/40 border-blue-800/50',
    activeBorder: 'border-blue-500 bg-blue-950/40 ring-1 ring-blue-500',
    icon: Network,
    desc: 'Spine/Leaf switch replacement, 100G uplinks, VLAN expansion & BGP routing revamp',
    placeholder: 'e.g. Data Center Spine-Leaf 100GbE Uplink Cabling & Transceiver Expansion',
    scopePlaceholder: 'Specify port-channel 100G interfaces, optics swap (QSFP28 SR4), MTU 9216 changes, and BGP convergence tests...'
  },
  UPGRADE_NETWORK: {
    // Alias to NETWORK_UPGRADE
    key: 'NETWORK_UPGRADE',
    category: 'UPGRADATION',
    service: 'NETWORK',
    label: 'Network Upgrade',
    shortLabel: 'Network Upgrade',
    color: 'text-blue-400 bg-blue-950/40 border-blue-800/50',
    activeBorder: 'border-blue-500 bg-blue-950/40 ring-1 ring-blue-500',
    icon: Network,
    desc: 'Spine/Leaf switch replacement, 100G uplinks, VLAN expansion & BGP routing revamp',
    placeholder: 'e.g. Data Center Spine-Leaf 100GbE Uplink Cabling & Transceiver Expansion',
    scopePlaceholder: 'Specify port-channel 100G interfaces, optics swap (QSFP28 SR4), MTU 9216 changes, and BGP convergence tests...'
  },
  SWITCH_UPGRADE: {
    key: 'SWITCH_UPGRADE',
    category: 'UPGRADATION',
    service: 'SWITCH',
    label: 'Switch Upgrade',
    shortLabel: 'Switch Upgrade',
    color: 'text-blue-400 bg-blue-950/40 border-blue-800/50',
    activeBorder: 'border-blue-500 bg-blue-950/40 ring-1 ring-blue-500',
    icon: Layers,
    desc: 'Switch NOS upgrade, supervisor module replacement & 100G optics transition',
    placeholder: 'e.g. Core Leaf Switch OS Upgradation (NX-OS 9.3 -> 10.3)',
    scopePlaceholder: 'Detail current NOS version, target image SHA-256 hash, ISSU non-disruptive command, and reload window...'
  },
  FIRMWARE_UPGRADE: {
    // Legacy mapping for SWITCH_UPGRADE
    key: 'SWITCH_UPGRADE',
    category: 'UPGRADATION',
    service: 'SWITCH',
    label: 'Switch Upgrade',
    shortLabel: 'Switch Upgrade',
    color: 'text-blue-400 bg-blue-950/40 border-blue-800/50',
    activeBorder: 'border-blue-500 bg-blue-950/40 ring-1 ring-blue-500',
    icon: Layers,
    desc: 'Switch NOS / BIOS firmware upgrade & supervisor hardware replacement',
    placeholder: 'e.g. Core Leaf Switch OS Upgradation (NX-OS 9.3 -> 10.3)',
    scopePlaceholder: 'Detail current NOS version, target image SHA-256 hash, ISSU non-disruptive command, and reload window...'
  },
  UPGRADE_WIRELESS: {
    key: 'UPGRADE_WIRELESS',
    category: 'UPGRADATION',
    service: 'WIRELESS',
    label: 'Wireless Upgrade',
    shortLabel: 'Wireless Upgrade',
    color: 'text-blue-400 bg-blue-950/40 border-blue-800/50',
    activeBorder: 'border-blue-500 bg-blue-950/40 ring-1 ring-blue-500',
    icon: Wifi,
    desc: 'Wi-Fi 6E/7 AP upgrades, high-gain antenna swap & wireless controller firmware update',
    placeholder: 'e.g. DC Wireless Controller HA Pair Firmware Upgrade to 8.10',
    scopePlaceholder: 'Specify primary/standby controller failover, AP pre-download firmware steps, and client connection retest...'
  },
  UPGRADE_CABLE_WORK: {
    key: 'UPGRADE_CABLE_WORK',
    category: 'UPGRADATION',
    service: 'CABLE_WORK',
    label: 'Cable Work Upgrade',
    shortLabel: 'Cable Upgrade',
    color: 'text-blue-400 bg-blue-950/40 border-blue-800/50',
    activeBorder: 'border-blue-500 bg-blue-950/40 ring-1 ring-blue-500',
    icon: Cable,
    desc: 'Fiber backbone upgrade, MPO 100G trunk replacement & patch cord revamp',
    placeholder: 'e.g. Spine-to-Leaf OM3 to OM4 High-Speed Fiber Backbone Upgrade',
    scopePlaceholder: 'Outline link downtime window, transceiver unseating, optical fiber inspection, and insertion loss validation...'
  },

  // ================= MAINTENANCE CATEGORY =================
  MAINTENANCE_SERVER: {
    key: 'MAINTENANCE_SERVER',
    category: 'MAINTENANCE',
    service: 'SERVER',
    label: 'Server Maintenance',
    shortLabel: 'Server Maint',
    color: 'text-emerald-400 bg-emerald-950/40 border-emerald-800/50',
    activeBorder: 'border-emerald-500 bg-emerald-950/40 ring-1 ring-emerald-500',
    icon: Server,
    desc: 'Preventive chassis cleaning, thermal paste, fan/PSU inspection & diagnostics',
    placeholder: 'e.g. Quarterly Server Rack Physical Dusting, Thermal Paste & PSU Check',
    scopePlaceholder: 'Detail live node drain/vMotion, chassis rail slide-out, HEPA vacuum cleaning, and BMC diagnostic logs review...'
  },
  MAINTENANCE_APPLICATION: {
    key: 'MAINTENANCE_APPLICATION',
    category: 'MAINTENANCE',
    service: 'APPLICATION',
    label: 'Application Maintenance',
    shortLabel: 'App Maint',
    color: 'text-emerald-400 bg-emerald-950/40 border-emerald-800/50',
    activeBorder: 'border-emerald-500 bg-emerald-950/40 ring-1 ring-emerald-500',
    icon: Rocket,
    desc: 'Database index rebuild, cache cleanup, license key renewal & log truncation',
    placeholder: 'e.g. Production Database Index Maintenance, Vacuum & Health Check',
    scopePlaceholder: 'Specify database maintenance tasks, VACUUM ANALYZE, query plan evaluation, and service restart procedures...'
  },
  LICENSE_UPDATE: {
    // Legacy mapping for MAINTENANCE_APPLICATION
    key: 'MAINTENANCE_APPLICATION',
    category: 'MAINTENANCE',
    service: 'APPLICATION',
    label: 'Application Maintenance / License',
    shortLabel: 'License Maint',
    color: 'text-emerald-400 bg-emerald-950/40 border-emerald-800/50',
    activeBorder: 'border-emerald-500 bg-emerald-950/40 ring-1 ring-emerald-500',
    icon: KeyRound,
    desc: 'Enterprise license keys, hypervisor certificates & subscription renewals',
    placeholder: 'e.g. Annual Enterprise VMware vSphere & vSAN License Renewal',
    scopePlaceholder: 'Detail license inventory count, expiration timestamps, vendor portal verification, and license pool updates...'
  },
  MAINTENANCE_NETWORK: {
    key: 'MAINTENANCE_NETWORK',
    category: 'MAINTENANCE',
    service: 'NETWORK',
    label: 'Network Maintenance',
    shortLabel: 'Network Maint',
    color: 'text-emerald-400 bg-emerald-950/40 border-emerald-800/50',
    activeBorder: 'border-emerald-500 bg-emerald-950/40 ring-1 ring-emerald-500',
    icon: Network,
    desc: 'Interface CRC error clearing, routing table audit, BGP health check & ping sweep',
    placeholder: 'e.g. Biannual DC Core Route Audit, MTU Verification & Error Clearing',
    scopePlaceholder: 'List core and distribution routers, routing table peer comparisons, port counter resets, and latency benchmarks...'
  },
  MAINTENANCE_SWITCH: {
    key: 'MAINTENANCE_SWITCH',
    category: 'MAINTENANCE',
    service: 'SWITCH',
    label: 'Switch Maintenance',
    shortLabel: 'Switch Maint',
    color: 'text-emerald-400 bg-emerald-950/40 border-emerald-800/50',
    activeBorder: 'border-emerald-500 bg-emerald-950/40 ring-1 ring-emerald-500',
    icon: Layers,
    desc: 'Switch reload, PSU redundant failover test, config backup & port buffer test',
    placeholder: 'e.g. Top-of-Rack Switch Redundant Power Supply Failover Drill',
    scopePlaceholder: 'Outline AC power whip disconnect simulation, log monitoring for dual PSU alarm, and golden config archive...'
  },
  MAINTENANCE_WIRELESS: {
    key: 'MAINTENANCE_WIRELESS',
    category: 'MAINTENANCE',
    service: 'WIRELESS',
    label: 'Wireless Maintenance',
    shortLabel: 'Wireless Maint',
    color: 'text-emerald-400 bg-emerald-950/40 border-emerald-800/50',
    activeBorder: 'border-emerald-500 bg-emerald-950/40 ring-1 ring-emerald-500',
    icon: Wifi,
    desc: 'RF signal survey, AP channel recalibration, rogue AP detection & interference check',
    placeholder: 'e.g. Annual DC Floor RF Heatmap Survey & AP Calibration',
    scopePlaceholder: 'Detail spectrum analysis walk-through, rogue wireless containment test, and channel power adjustments...'
  },
  MAINTENANCE_CABLE_WORK: {
    key: 'MAINTENANCE_CABLE_WORK',
    category: 'MAINTENANCE',
    service: 'CABLE_WORK',
    label: 'Cable Work Maintenance',
    shortLabel: 'Cable Maint',
    color: 'text-emerald-400 bg-emerald-950/40 border-emerald-800/50',
    activeBorder: 'border-emerald-500 bg-emerald-950/40 ring-1 ring-emerald-500',
    icon: Cable,
    desc: 'Fiber OTDR attenuation testing, cable dressing, retagging & tone tracing',
    placeholder: 'e.g. Structured Cabling Patch Cord Dressing, Retagging & OTDR Audit',
    scopePlaceholder: 'Detail optical end-face inspection with fiberscope, patch cord velcros retightening, and ANSI/TIA label checks...'
  }
};

/**
 * Determine the Type Key for a Category and Service
 */
export function getTypeKey(category, service) {
  if (category === 'IMPLEMENTATION' && service === 'APPLICATION') {
    return 'APPLICATION_IMPLEMENTATION';
  }
  if (category === 'UPGRADATION' && service === 'SERVER') {
    return 'SERVER_UPGRADE';
  }
  if (category === 'UPGRADATION' && service === 'NETWORK') {
    return 'NETWORK_UPGRADE';
  }
  if (category === 'UPGRADATION' && service === 'SWITCH') {
    return 'SWITCH_UPGRADE';
  }
  if (category === 'UPGRADATION') {
    return `UPGRADE_${service}`;
  }
  return `${category}_${service}`;
}

/**
 * Resolve Category for a given Project Type
 */
export function getCategoryForType(type) {
  const detail = projectTypeDetails[type];
  if (detail?.category) return detail.category;
  if (!type) return 'IMPLEMENTATION';
  if (type.includes('IMPLEMENTATION')) return 'IMPLEMENTATION';
  if (type.includes('UPGRADE')) return 'UPGRADATION';
  if (type.includes('MAINTENANCE') || type === 'LICENSE_UPDATE') return 'MAINTENANCE';
  return 'IMPLEMENTATION';
}

/**
 * Resolve Service for a given Project Type
 */
export function getServiceForType(type) {
  const detail = projectTypeDetails[type];
  if (detail?.service) return detail.service;
  if (!type) return 'SERVER';
  if (type.includes('SERVER')) return 'SERVER';
  if (type.includes('APPLICATION') || type.includes('APP') || type === 'LICENSE_UPDATE') return 'APPLICATION';
  if (type.includes('NETWORK')) return 'NETWORK';
  if (type.includes('SWITCH') || type === 'FIRMWARE_UPGRADE') return 'SWITCH';
  if (type.includes('WIRELESS')) return 'WIRELESS';
  if (type.includes('CABLE')) return 'CABLE_WORK';
  return 'SERVER';
}

function getCustomProjectTypeLabel(type) {
  const value = String(type || '');
  const serviceKey = Object.keys(projectServices)
    .sort((a, b) => b.length - a.length)
    .find(key => value.endsWith(`_${key}`));
  if (!serviceKey) return value || 'DC Work Order';

  const categoryKey = value.slice(0, -(serviceKey.length + 1));
  const categoryLabel = categoryKey
    .split('_')
    .filter(Boolean)
    .map(word => `${word.charAt(0)}${word.slice(1).toLowerCase()}`)
    .join(' ');
  return `${projectServices[serviceKey].label} ${categoryLabel}`.trim();
}

/**
 * Badge Component with clear visuals and category indicators
 */
export default function ProjectTypeBadge({ type, showShort = false, showCategory = false }) {
  const info = projectTypeDetails[type] || {
    label: getCustomProjectTypeLabel(type),
    shortLabel: getCustomProjectTypeLabel(type),
    color: 'text-slate-400 bg-slate-800 border-slate-700',
    icon: Server
  };
  const Icon = info.icon || Server;
  const category = projectTypeDetails[type] ? getCategoryForType(type) : null;
  const catInfo = projectCategories[category];

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-md border ${info.color}`}>
      <Icon className="w-3.5 h-3.5 flex-shrink-0" />
      <span>{showShort ? info.shortLabel : info.label}</span>
      {showCategory && catInfo && (
        <span className="text-[10px] font-semibold opacity-75 ml-0.5 px-1 py-0.2 bg-black/30 rounded">
          {catInfo.shortLabel}
        </span>
      )}
    </span>
  );
}
