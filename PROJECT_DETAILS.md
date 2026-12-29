# 🏢 Data Center Project & Operations Management System (DC-Ops)
## Comprehensive Technical Documentation & Implemented Features Specification

> **Version:** 2.0.0 Enterprise  
> **Environment:** Node.js (v18+), Express, React (Vite), Tailwind CSS, Microsoft SQL Server 2022  
> **Database Host:** `172.19.2.232:1433` | **Database Name:** `DataCenterOps`  
> **Documentation Date:** November 2026  

---

## 📑 Table of Contents
1. [Executive Summary & Architecture](#1-executive-summary--architecture)
2. [Technology Stack](#2-technology-stack)
3. [Key Implemented Features](#3-key-implemented-features)
   - [3.1 Dark and Light Theme Engine](#31-dark-and-light-theme-engine)
   - [3.2 Dynamic Category-Wise Work Order UIDs](#32-dynamic-category-wise-work-order-uids)
   - [3.3 Redesigned 3-Step Work Order Wizard](#33-redesigned-3-step-work-order-wizard)
   - [3.4 Infrastructure Target Services Management](#34-infrastructure-target-services-management)
   - [3.5 Data Center Locations, Buildings & Racks](#35-data-center-locations-buildings--racks)
   - [3.6 Hardware Asset & Server Inventory](#36-hardware-asset--server-inventory)
   - [3.7 Project Lifecycle & Interactive Kanban Board](#37-project-lifecycle--interactive-kanban-board)
   - [3.8 Multi-Stage Technical Checklists & Sign-Off](#38-multi-stage-technical-checklists--sign-off)
   - [3.9 Engineering Personnel Directory & RBAC](#39-engineering-personnel-directory--rbac)
   - [3.10 Real-Time Activity Logs & Audit Trail](#310-real-time-activity-logs--audit-trail)
4. [Database Architecture & Schema](#4-database-architecture--schema)
   - [4.1 Tables Schema](#41-tables-schema)
   - [4.2 Stored Procedures](#42-stored-procedures)
   - [4.3 Auto-Reconnecting MSSQL Pool](#43-auto-reconnecting-mssql-pool)
5. [API Endpoints Reference](#5-api-endpoints-reference)
6. [Development & Operations Guide](#6-development--operations-guide)

---

## 1. Executive Summary & Architecture

The **DC-Ops Platform** is an enterprise-grade Data Center Work Order and Operations Management System designed for data center managers, infrastructure architects, and field engineers. It automates change management (RFC), equipment lifecycle tracking, scheduled maintenance windows, downtime minimization, and engineering verification checklists.

### High-Level Architecture

```
┌────────────────────────────────────────────────────────────────────────┐
│                        React Frontend (Vite)                           │
│  - ThemeContext (Dark/Light)  - 3-Step Project Wizard Modal             │
│  - Kanban Board               - Asset & Rack Manager                   │
│  - System Settings Tabs       - Staff Directory & Persona Switcher     │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ HTTP / REST (/api/*)
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                        Node.js / Express Backend                       │
│  - Express Server with --watch auto-reload                             │
│  - Auto-reconnecting MSSQL Connection Pool (acquireTimeout: 15s)       │
│  - Category, Service, Location, Project, Asset & Auth Controllers      │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ TDS Protocol (Port 1433)
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                   Microsoft SQL Server 2022                            │
│  Host: 172.19.2.232:1433 | DB: DataCenterOps                           │
│  - DC_Projects, DC_Roles, DC_Categories, DC_Services, DC_Locations     │
│  - DC_Assets, DC_Users, DC_Checklists, DC_ActivityLogs                 │
│  - 15+ Native Stored Procedures with Transaction Safety                │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Technology Stack

### Frontend
- **Framework:** React 18 with Vite for lightning-fast HMR
- **Styling:** Tailwind CSS with custom dark mode variants (`dark:*`)
- **Icons:** Lucide React (over 40+ specialized infrastructure and status icons)
- **HTTP Client:** Axios with request interceptors for Authorization bearer tokens
- **State & Theme:** React Context API (`ThemeContext`) with `localStorage` persistence

### Backend
- **Runtime:** Node.js (v18+) with native ES module and CommonJS compatibility
- **Framework:** Express.js 4.x
- **Database Driver:** `mssql` (v11.x) with Tedious driver
- **Security & Utilities:** `cors`, `dotenv`, `bcryptjs`, `jsonwebtoken`
- **Development Tooling:** Node `--watch` for automatic server hot-reloading

### Database
- **Engine:** Microsoft SQL Server 2022 (RTM) - 16.0.1000.6 (X64)
- **Connection Model:** Managed Connection Pool with automatic idle re-establishment
- **Stored Procedures:** Modular T-SQL procedures for all standard CRUD operations

---

## 3. Key Implemented Features

### 3.1 Dark and Light Theme Engine
- **Global Theme Switching:** Seamlessly toggles between sleek Deep Data Center Dark Mode and crisp Clean Light Mode.
- **Persistence:** User preference is saved under `dc_theme` in local storage and applied before rendering to prevent flickering. Dark mode is the default.
- **Tailwind Integration:** Configured with `darkMode: 'class'`, enabling classes like `bg-slate-900 dark:bg-[#0b1329]`, `text-slate-900 dark:text-white`, and custom border styles.
- **UI Components Themed:**
  - Navigation bar with quick-toggle sun/moon pill
  - Wizard modals and dropdown dialogs
  - System settings and configuration panels
  - Project cards, Kanban columns, and metric charts

### 3.2 Dynamic Category-Wise Work Order UIDs
- **Pattern:** `[PREFIX]-[YYYY]-[SEQUENCE]`
  - Implementation: `IMP-2026-001`, `IMP-2026-002`
  - Upgradation: `UPG-2026-001`, `UPG-2026-002`
  - Maintenance: `MNT-2026-001`, `MNT-2026-002`
  - Custom Categories: Dynamically generates prefixes from category name or custom 3-4 letter code (e.g. `NET-2026-001`, `SEC-2026-001`).
- **Live Sequence Generation:** Evaluates existing project codes in SQL Server and increments the sequence dynamically without collisions.
- **Category Management CRUD:**
  - Create, view, edit, and deactivate categories.
  - Configurable attributes: Name, Short Label, Code Prefix, Badge label, Color theme, and Icon.
  - Full persistence in `DC_Categories` table via stored procedures.

### 3.3 Redesigned 3-Step Work Order Wizard
The modal for creating work orders (`ProjectModal.jsx`) has been completely overhauled into a guided 3-step wizard:

#### Step 1: Work Order Classification & Domain
- **Visual Category Cards:** Select between Implementation, Upgradation, Maintenance, or Custom categories with live badge indicators.
- **Dynamic UID Display:** Displays the auto-calculated project code with a lock indicator to guarantee compliance.
- **Target Infrastructure Domain:** Selection cards for Server, Application, Network, Switch, Wireless, and Cable Work.
- **Quick Title Templates:** Pre-populated title buttons (e.g., `Deploy Bare-Metal Host Cluster`, `Top-of-Rack Switch Replacement`, `Firmware Baseline Patching`) to reduce manual data entry.

#### Step 2: Technical Scope & Maintenance Windows
- **Maintenance Window Picker:** Start and end timestamps with datetime-local inputs.
- **Calculated Downtime:** Automatically computes downtime duration in hours and minutes with alert badges for extended outages.
- **Hardware Asset Selector:** Multiselect search bar to link specific hardware assets (e.g. `SRV-R1-04`, `SW-CORE-01`) directly to the project.
- **Data Center Location Selector:** Select the primary building, floor, room, and rack where work takes place.
- **Assigned Engineering Personnel:** Select lead and assisting staff members with avatar pills and job titles.

#### Step 3: Priority, Contingency & Automated Checklists
- **Priority Selector:** Low, Medium, High, and Critical cards with color-coded risk indicators.
- **Contingency Rollback Plan:** Detailed textarea with one-click rollback presets (e.g., `Snapshot Restore`, `Cable Reversion`, `Secondary Node Failover`).
- **Automated Multi-Stage Checklist Preview:** Dynamically renders the technical tasks that will be generated for the project across 3 stages:
  - **Stage 1: Pre-Checks:** Resource validation, backups, IPAM reservations, fiber inspection.
  - **Stage 2: Implementation:** Physical mounting, firmware pushing, config deployment, cabling.
  - **Stage 3: Post-Verification:** Failover testing, telemetry checks, ping sweep, asset tagging.

### 3.4 Infrastructure Target Services Management
- Dedicated System Settings tab for managing Data Center Services (Infrastructure domains).
- Enables defining new service types beyond defaults (e.g., Internet, Storage SAN, Cloud Gateway).
- Integrated with Project filtering and automated checklist template generators.
- Backed by `DC_Services` and stored procedures.

### 3.5 Data Center Locations, Buildings & Racks
- Hierarchical location model: `Building` → `Floor` → `Room` → `Rack`.
- Dedicated UI in System Settings to add, edit, and inspect rack locations.
- Allows projects and assets to be mapped to exact physical coordinates in the facility.
- Backed by `DC_Locations` table with unique location keys.

### 3.6 Hardware Asset & Server Inventory
- Complete inventory management for data center equipment.
- Attributes tracked:
  - Asset Tag (e.g. `SRV-DELL-R750-01`)
  - Asset Type (`SERVER`, `SWITCH`, `ROUTER`, `STORAGE`, `PDU`, `FIREWALL`)
  - Rack Coordinates (e.g. `Rack A-04 (U12-U14)`)
  - Production IP and Out-of-band Management IP (iDRAC9 / iLO 5 / BMC)
  - Operating System / NOS firmware version
  - Serial Number & Hardware Specs
  - Operational Status (`ACTIVE`, `MAINTENANCE`, `DECOMMISSIONED`)

### 3.7 Project Lifecycle & Interactive Kanban Board
- Projects follow a structured lifecycle:
  - `PLANNING` → `PLANNED` → `IN_PROGRESS` → `TESTING` → `COMPLETED` (or `CANCELLED`)
- Interactive Kanban view with drag-and-drop or column buttons to transition states.
- Automatic activity log recording whenever project status changes.
- Administrators create and manage project roles in Settings & Config. Roles can be scoped to categories and services and are assigned per project.
- Role capabilities control project visibility, checklist and note updates, checklist creation, status changes, and document uploads.
- Project assignments are stored in `DC_Projects.assigned_staff_roles`; role definitions and permissions are stored in `DC_Roles`.
- Project creation and role configuration are Admin-only. Engineers can access only projects assigned to them when their active role applies to the project's category and service.
- When creating a project, assign staff in Resources and select exactly two assigned Primary Engineers for dual-progress tracking. Every assigned user completes their own checklist, including any assigned administrator.
- API sessions use signed, expiring JWTs; client-side persona switching does not grant another user's access.

### 3.8 Multi-Stage Technical Checklists & Sign-Off
- Every work order automatically initializes with specialized checklists tailored to the Category + Service combination.
- Staff members can check off steps as they complete them.
- Optional step notes to log CLI commands, optical dBm readings, or test results.
- Each assigned user completes their own checklist. An administrator has a checklist only when assigned; only the logged-in user can change their own sign-offs, and project role permissions still apply.
- Each assigned user must upload their own document proof. Administrators can view all project uploads; other users can view only their own. An administrator can mark a project `COMPLETED` only after all assigned users have signed off every step and uploaded proof. Approval is separate from task assignment; later sign-off, proof, assignment, or checklist changes require a fresh approval.
- The administrator dashboard and notification count show projects ready for review once all assigned users have completed their checklists and uploaded proof. The queue refreshes automatically and opens the project for review; an administrator must still approve completion.
- When a maintenance window is supplied, its end must be later than its start; a window may cross midnight.
- Completed projects are read-only for engineers, including checklist changes, notes, new steps, uploads, and status changes. An administrator can reopen a project to allow engineer changes again.
- Previously completed projects without the required sign-offs or approval are marked **review required** without changing their saved status. An administrator can approve them after the missing work is completed.

### 3.9 Engineering Personnel Directory & RBAC
- System roles: `ADMIN` (Lead Architect / DC Admin) and `STAFF` (DC Field Engineer).
- Project roles are configured in Settings & Config and may be restricted by category, service, and individual project capabilities.
- Staff accounts may have an optional default project role. It is only preselected for a new project assignment when its category/service scope applies; the system account role remains separate.
- Built-in roles are seeded for existing project assignments; administrators may create, edit, and deactivate roles. Assigned roles must be reassigned before deactivation.
- Personas:
  - **Puneet Gupta** - DC Operations Administrator & Lead Architect
  - **Rahul Sharma** - Senior Network Infrastructure Engineer
  - **Priya Nair** - Virtualization & Hypervisor Specialist
  - **Amit Verma** - Data Center Hardware & Field Tech
  - **Neha Patel** - Systems & Firmware Compliance Specialist

### 3.10 Real-Time Activity Logs & Audit Trail
- Audits all key events: `PROJECT_CREATED`, `STATUS_UPDATED`, `STEP_COMPLETED`, `STEP_REOPENED`.
- Detailed timestamps, affected project codes, and actor IDs.
- Visible in the Project Details timeline view and Dashboard.

---

## 4. Database Architecture & Schema

### 4.1 Tables Schema

#### 1. `DC_Users`
Stores engineering personnel and administrator profiles.
```sql
CREATE TABLE DC_Users (
  id INT IDENTITY(1,1) PRIMARY KEY,
  username VARCHAR(100) NOT NULL UNIQUE,
  full_name NVARCHAR(150) NOT NULL,
  email VARCHAR(150) NOT NULL,
  role VARCHAR(50) NOT NULL,
  default_project_role_key VARCHAR(100) NULL,
  title NVARCHAR(150),
  phone VARCHAR(50),
  avatar VARCHAR(10),
  status VARCHAR(50) DEFAULT 'ACTIVE'
);
```

#### 2. `DC_Categories`
Defines work order categories and their dynamic UID prefixes.
```sql
CREATE TABLE DC_Categories (
  id INT IDENTITY(1,1) PRIMARY KEY,
  category_key VARCHAR(50) NOT NULL UNIQUE,
  name NVARCHAR(100) NOT NULL,
  short_label NVARCHAR(50) NOT NULL,
  code_prefix VARCHAR(20) NOT NULL,
  badge NVARCHAR(50),
  description NVARCHAR(MAX),
  color VARCHAR(100) DEFAULT 'blue',
  icon VARCHAR(50) DEFAULT 'Layers',
  display_order INT DEFAULT 0,
  is_active BIT DEFAULT 1,
  created_at DATETIME DEFAULT GETDATE(),
  updated_at DATETIME DEFAULT GETDATE()
);
```

#### 3. `DC_Services`
Defines target infrastructure domains.
```sql
CREATE TABLE DC_Services (
  id INT IDENTITY(1,1) PRIMARY KEY,
  service_key VARCHAR(50) NOT NULL UNIQUE,
  name NVARCHAR(100) NOT NULL,
  icon VARCHAR(50) DEFAULT 'Server',
  description NVARCHAR(MAX),
  display_order INT DEFAULT 0,
  is_active BIT DEFAULT 1,
  created_at DATETIME DEFAULT GETDATE(),
  updated_at DATETIME DEFAULT GETDATE()
);
```

#### 4. `DC_Locations`
Defines facility locations down to the rack level.
```sql
CREATE TABLE DC_Locations (
  id INT IDENTITY(1,1) PRIMARY KEY,
  location_key VARCHAR(50) NOT NULL UNIQUE,
  name NVARCHAR(100) NOT NULL,
  short_label NVARCHAR(50) NOT NULL,
  building NVARCHAR(100) NOT NULL,
  floor VARCHAR(50) NOT NULL,
  room VARCHAR(50) NOT NULL,
  rack NVARCHAR(100),
  description NVARCHAR(MAX),
  color VARCHAR(100) DEFAULT 'blue',
  icon VARCHAR(50) DEFAULT 'MapPin',
  display_order INT DEFAULT 0,
  is_active BIT DEFAULT 1,
  created_at DATETIME DEFAULT GETDATE(),
  updated_at DATETIME DEFAULT GETDATE()
);
```

#### 5. `DC_Projects`
Core work orders and projects.
```sql
CREATE TABLE DC_Projects (
  id INT IDENTITY(1,1) PRIMARY KEY,
  project_code VARCHAR(50) NOT NULL UNIQUE,
  title NVARCHAR(255) NOT NULL,
  description NVARCHAR(MAX),
  project_type VARCHAR(50) NOT NULL,
  category VARCHAR(50),
  domain VARCHAR(50),
  priority VARCHAR(20) DEFAULT 'MEDIUM',
  status VARCHAR(50) DEFAULT 'PLANNED',
  maintenance_window_start DATETIME,
  maintenance_window_end DATETIME,
  expected_downtime_minutes INT DEFAULT 0,
  rollback_plan NVARCHAR(MAX),
  assigned_staff_ids VARCHAR(255),
  assigned_staff_roles NVARCHAR(MAX),
  linked_asset_ids VARCHAR(255),
  linked_location_ids VARCHAR(255),
  created_by INT,
  created_at DATETIME DEFAULT GETDATE(),
  updated_at DATETIME DEFAULT GETDATE()
);
```

#### Project role definitions: `DC_Roles`
Administrator-managed roles define the available project capabilities and optional category/service scopes.
```sql
CREATE TABLE DC_Roles (
  id INT IDENTITY(1,1) PRIMARY KEY,
  role_key VARCHAR(100) NOT NULL UNIQUE,
  name NVARCHAR(100) NOT NULL,
  description NVARCHAR(500),
  permissions_json NVARCHAR(MAX) NOT NULL,
  category_keys_json NVARCHAR(MAX) NOT NULL,
  service_keys_json NVARCHAR(MAX) NOT NULL,
  is_active BIT NOT NULL DEFAULT 1,
  created_by INT NULL,
  created_at DATETIME NOT NULL DEFAULT GETDATE(),
  updated_at DATETIME NOT NULL DEFAULT GETDATE()
);
```

#### 6. `DC_Assets`
Hardware server, network, and storage inventory.
```sql
CREATE TABLE DC_Assets (
  id INT IDENTITY(1,1) PRIMARY KEY,
  asset_tag VARCHAR(100) NOT NULL UNIQUE,
  name NVARCHAR(150) NOT NULL,
  asset_type VARCHAR(50) NOT NULL,
  rack_location NVARCHAR(100) NOT NULL,
  ip_address VARCHAR(100),
  management_ip VARCHAR(100),
  os_firmware_version NVARCHAR(100),
  serial_number VARCHAR(100),
  specs NVARCHAR(MAX),
  status VARCHAR(50) DEFAULT 'ACTIVE'
);
```

#### 7. `DC_Checklists`
Execution checklist steps for projects.
```sql
CREATE TABLE DC_Checklists (
  id INT IDENTITY(1,1) PRIMARY KEY,
  project_id INT NOT NULL,
  step_number INT NOT NULL,
  stage VARCHAR(50) NOT NULL,
  task_description NVARCHAR(MAX) NOT NULL,
  assigned_to INT NULL,
  is_completed BIT DEFAULT 0,
  completed_by INT NULL,
  completed_at DATETIME NULL,
  notes NVARCHAR(MAX) NULL
);
```

#### 8. `DC_ActivityLogs`
Audit logs and system activities.
```sql
CREATE TABLE DC_ActivityLogs (
  id INT IDENTITY(1,1) PRIMARY KEY,
  project_id INT NULL,
  user_id INT NULL,
  action VARCHAR(100) NOT NULL,
  details NVARCHAR(MAX) NULL,
  created_at DATETIME DEFAULT GETDATE()
);
```

---

### 4.2 Stored Procedures

| Stored Procedure | Description |
| :--- | :--- |
| `sp_GetCategories` | Retrieves all active work order categories ordered by display order. |
| `sp_CreateCategory` | Inserts a new category with key, name, prefix, badge, and icon. |
| `sp_UpdateCategory` | Updates an existing category definition and sets `updated_at`. |
| `sp_DeleteCategory` | Soft-deletes a category (`is_active = 0`). |
| `sp_GenerateCategoryUID` | Queries project code patterns and calculates the next sequence number. |
| `sp_GetServices` | Retrieves all active infrastructure target services. |
| `sp_CreateService` | Inserts a new infrastructure target service. |
| `sp_UpdateService` | Updates service name, icon, and description. |
| `sp_DeleteService` | Soft-deletes a service (`is_active = 0`). |
| `sp_GetLocations` | Retrieves all active data center locations. |
| `sp_CreateLocation` | Inserts a new location record with building, floor, room, and rack. |
| `sp_UpdateLocation` | Updates location details and rack numbers. |
| `sp_DeleteLocation` | Soft-deletes a location record. |
| `sp_GetUsers` | Retrieves all registered engineering personnel. |
| `sp_GetUserById` | Retrieves user profile by numeric ID. |
| `sp_CreateUser` | Registers a new engineering staff member. |
| `sp_UpdateUser` | Updates staff member role, title, phone, or email. |
| `sp_DeleteUser` | Removes a staff member from the directory. |
| `sp_GetAssets` | Retrieves all DC assets. |
| `sp_GetAssetById` | Retrieves an asset by ID. |
| `sp_CreateAsset` | Inserts a new asset with tag, rack location, and IPs. |
| `sp_UpdateAsset` | Updates asset telemetry, status, or firmware version. |
| `sp_DeleteAsset` | Removes an asset from the inventory. |

---

### 4.3 Auto-Reconnecting MSSQL Pool

To prevent disconnected socket errors (`Database connection not available` or `Connection closed`), `backend/src/config/db.js` implements an intelligent auto-reconnecting pool:

```javascript
let mssqlPool = null;
let connectingPromise = null;

async function getPool() {
  if (mssqlPool && mssqlPool.connected) {
    return mssqlPool;
  }

  if (connectingPromise) {
    return connectingPromise;
  }

  connectingPromise = (async () => {
    try {
      if (mssqlPool) {
        try { await mssqlPool.close(); } catch (_) {}
        mssqlPool = null;
      }
      const pool = new sql.ConnectionPool(sqlConfig);
      pool.on('error', (err) => {
        console.error('[DC-OPS] SQL Pool error:', err.message);
        if (mssqlPool === pool) mssqlPool = null;
      });
      await pool.connect();
      mssqlPool = pool;
      return mssqlPool;
    } catch (err) {
      mssqlPool = null;
      throw err;
    } finally {
      connectingPromise = null;
    }
  })();

  return connectingPromise;
}
```
**Benefits:**
- Transparent reconnection if the network or SQL Server terminates idle TCP sockets.
- Zero race conditions: concurrent requests share the single `connectingPromise`.
- Zero raw `!mssqlPool` failures across all controllers.

---

## 5. API Endpoints Reference

### Projects & Work Orders
- `GET /api/projects` - List all projects (supports `?category=`, `?status=`, `?assignedStaffId=`)
- `GET /api/projects/:id` - Get project details with checklists, assets, staff, and activity logs
- `POST /api/projects` - Create a new work order
- `PUT /api/projects/:id` - Update project details, maintenance window, or status
- `DELETE /api/projects/:id` - Delete project
- `POST /api/projects/:id/checklist` - Add custom checklist step
- `PUT /api/projects/:id/checklist/:stepId` - Save shared step notes
- `GET /api/projects/:id/staff-progress` - Retrieve visible individual checklist progress
- `PUT /api/projects/:id/staff-progress/:staffId/checklist/:stepId` - Update the logged-in user's own sign-off

### Categories & Dynamic UIDs
- `GET /api/categories` - List active work order categories
- `GET /api/categories/next-uid?category=IMPLEMENTATION` - Preview next sequential UID
- `GET /api/categories/:id` - Get category by ID
- `POST /api/categories` - Create new category
- `PUT /api/categories/:id` - Update category details
- `DELETE /api/categories/:id` - Deactivate category

### Infrastructure Services
- `GET /api/categories/services` - List all active services
- `POST /api/categories/services` - Create service
- `PUT /api/categories/services/:id` - Update service
- `DELETE /api/categories/services/:id` - Delete service (validates that no projects are actively using it)

### Data Center Locations
- `GET /api/categories/locations` - List all active locations and racks
- `POST /api/categories/locations` - Create location
- `PUT /api/categories/locations/:id` - Update location
- `DELETE /api/categories/locations/:id` - Deactivate location

### Hardware Assets
- `GET /api/assets` - List all hardware assets
- `GET /api/assets/:id` - Get asset details
- `POST /api/assets` - Create asset record
- `PUT /api/assets/:id` - Update asset
- `DELETE /api/assets/:id` - Delete asset

### Staff & Users
- `GET /api/auth/users` - Get engineering staff directory
- `GET /api/auth/me` - Get active persona profile
- `POST /api/auth/users` - Register new staff member
- `PUT /api/auth/users/:id` - Update staff member
- `DELETE /api/auth/users/:id` - Remove staff member

### Dashboard Statistics
- `GET /api/stats` - Total projects, counts by status, priority breakdown, category distribution, upcoming windows, recent activities

---

## 6. Development & Operations Guide

### Starting the Application

#### One-Command Dev Mode (Recommended)
```bash
node start-all.js
```
*Starts backend with `--watch` on port `5000` and frontend Vite dev server on port `3000`.*

#### Starting Individually
```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend
npm run dev
```

### Running Database Migrations & Diagnostics
```bash
# Verify SQL Server connectivity
node backend/src/scripts/testConnection.js

# Tables and stored procedures are checked/created automatically when the backend starts.
```

---

## 7. Summary of Solved Issues & Hardening

1. **Category & Service Route Ordering:** Fixed route collision where `/services/:id` could conflict with `/:id` by properly ordering static subpaths before wildcard parameters.
2. **Auto-Reconnecting MSSQL Connection:** Completely eliminated `"Database connection not available"` errors by introducing an on-demand async `getPool()` manager that auto-reconnects if sockets idle out.
3. **Async Query Resolution:** Fixed missing `await` expressions across all database queries ensuring recordsets always resolve cleanly.
4. **Theme Persistence:** Fully stabilized dark/light theme switching with CSS class application and `localStorage` synchronization.
5. **Dynamic Category UID Format:** Implemented end-to-end category-based prefixing and sequence calculations both in the frontend wizard and SQL stored procedures.
