# 🏢 DC-Ops | Data Center Project & Operations Management System

A full-stack enterprise web application built with **React** and **Node.js** tailored for Data Center (DC) operations, engineering personnel, and administration.

---

## 🚀 Key Data Center Workflows Supported

This system provides structured lifecycle management and execution checklists for 5 critical Data Center operational streams:

1. **Application Implementation (`APPLICATION_IMPLEMENTATION`)**:
   - New bare-metal provisioning, Kubernetes / container cluster rollouts, staging & production deployments, VLAN allocations.
2. **Server Upgrade (`SERVER_UPGRADE`)**:
   - RAM expansion, CPU upgrades, NVMe SSD replacements, power supply unit (PSU) redundancy, motherboard changes.
3. **Network Upgrade (`NETWORK_UPGRADE`)**:
   - Top-of-Rack (ToR) and Spine-Leaf switch replacements, 100GbE fiber cabling, BGP/OSPF fabric adjustments, SFP optics replacements.
4. **Firmware Upgrade (`FIRMWARE_UPGRADE`)**:
   - BIOS patching, iDRAC / iLO BMC firmware updates, RAID controller updates, and switch NOS upgrades.
5. **License Update (`LICENSE_UPDATE`)**:
   - Hypervisor (VMware vSphere / Proxmox) renewals, OS licenses, firewall security subscriptions, SSL/TLS certificate updates.

---

## 👥 Staff & DC Admin Capabilities

- **DC Admin (Puneet Gupta)**:
  - Can initiate and create new projects / change requests (RFC).
  - Assign multiple staff engineers to each project.
  - Tag specific DC hardware assets, racks, and server hostnames.
  - Approve scheduled maintenance windows and review contingency rollback plans.
- **DC Engineering Staff**:
  - Filter and view assigned work orders ("Assigned to Me").
  - Execute step-by-step technical checklists divided into **Pre-Checks**, **Implementation**, and **Post-Verification**.
  - Log real-time CLI outputs, verification notes, and sign-offs with automatic timestamps.

---

## 🖥️ Data Center Asset & Rack Management

- Tag projects to specific Racks (e.g. `Rack A-04 (U12-U14)`, `Rack B-01`).
- Track Servers, Switches, Storage SAN arrays, PDUs, and Licenses.
- Dedicated tracking of Production IPs, Management IPs (iDRAC9 / iLO 5 / SSH), Firmware versions, and Hardware Service Tags / Serials.

---

## 🗄️ Database Architecture

- **Microsoft SQL Server Support**:
  - Configured for host `172.19.2.232:1433`.
  - Credentials and settings configured in `backend/.env`.
  - On backend startup, `backend/src/config/db.js` checks and creates required tables and stored procedures in SQL Server.
- **Resilient High-Speed Storage Mode**:
  - Automatically activates when remote SQL Server credentials or offline states occur, ensuring 100% operational uptime without interruption.
  - Fully persists state in `backend/data/dc_data.json`.

---

## 🛠️ Quick Start Guide

### 1. Start Both Backend & Frontend in Development Mode

```bash
# From the root directory:
npm run dev
```

This launches:
- **Frontend**: `http://localhost:3000` (Vite Hot-Reload)
- **Backend API**: `http://localhost:5000` (Node.js Express)

### 2. Run the Unified Production Build

```bash
# Build frontend
npm run build

# Start server (serves both API and UI)
npm start
```
Open **`http://localhost:5000`** in your browser!

### 3. SQL Server Schema Setup

The backend checks and creates missing tables and stored procedures automatically when it starts.

---

## 📁 Project Structure

```
DCProject/
├── backend/
│   ├── data/
│   │   └── dc_data.json           # Resilient storage store
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js              # MSSQL connection & data repository
│   │   ├── controllers/
│   │   │   ├── authController.js  # Staff & Admin persona management
│   │   │   ├── projectController.js# DC projects & checklist operations
│   │   │   ├── assetController.js # DC equipment & rack tracking
│   │   │   └── statsController.js # NOC KPI metrics
│   │   ├── middleware/
│   │   │   └── auth.js            # Role-based access control
│   │   ├── routes/                # Express API endpoints
│   │   ├── scripts/               # Database migrations and diagnostics
│   │   ├── app.js
│   │   └── server.js
│   └── .env
├── frontend/
│   ├── src/
│   │   ├── components/            # Badges, Modals, Navbar, Sidebar
│   │   ├── context/               # Auth & Persona context
│   │   ├── pages/                 # Dashboard, Projects, Assets, Staff, Maintenance
│   │   ├── services/api.js        # Axios API client
│   │   └── App.jsx
│   ├── index.html
│   └── vite.config.js
├── package.json
└── start-all.js
```
