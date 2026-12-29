# Data Center Projects & Operations - Comprehensive Project Registry

**Generated:** 2026-12-04  
**System:** DC-Ops Platform v2.0.0 Enterprise  
**Database:** DataCenterOps @ 172.19.2.232:1433 (MSSQL 2022)  
**Total Projects:** 3

---

## Executive Summary

This document provides a complete registry of all Data Center Work Orders and Projects managed through the DC-Ops Platform. The system implements enterprise-grade change management with multi-stage checklists, dual-progress tracking for assigned engineers, automated UID generation, and comprehensive audit trails.

### System Architecture Overview

```
┌────────────────────────────────────────────────────────────────────────┐
│                        React Frontend (Vite)                           │
│  - 3-Step Work Order Wizard  - Dual-Progress Tracking                  │
│  - Kanban Board              - Asset & Rack Manager                    │
│  - System Settings Tabs      - Staff Directory & RBAC                  │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ HTTP / REST (/api/*)
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                        Node.js / Express Backend                       │
│  - Auto-reconnecting MSSQL Pool (acquireTimeout: 15s)                  │
│  - 15+ Native Stored Procedures with Transaction Safety                │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ TDS Protocol (Port 1433)
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                   Microsoft SQL Server 2022                            │
│  Host: 172.19.2.232:1433 | DB: DataCenterOps                           │
│  - DC_Projects, DC_Roles, DC_Categories, DC_Services, DC_Locations     │
│  - DC_Assets, DC_Users, DC_Checklists, DC_ActivityLogs                 │
└────────────────────────────────────────────────────────────────────────┘
```

---

## Project Registry

### 1. Upgrade UMS Application Server

| Field | Value |
|-------|-------|
| **Project Code** | IMP-2026-001 |
| **Status** | ✅ Completed |
| **Category** | Implementation |
| **Type** | IMPLEMENTATION_SERVER |
| **Priority** | 🔴 Critical |
| **Start Date** | Nov 30, 2026 |
| **End Date** | Nov 30, 2026 |
| **Expected Downtime** | 0 minutes (Hitless) |
| **Maintenance Window** | Nov 30, 2026 00:00 - 23:59 |
| **Assigned Staff** | None |
| **Primary Engineers** | Not configured (Legacy project) |
| **Description** | Migration Server 2008 to 2022 for Better Performance |
| **Rollback Plan** | Standard failover procedures and backup configs before execution |

#### Checklist Progress
- **Total Steps:** 6
- **Completed:** 6 (100%)
- **Stages:** Pre-Checks ✓, Implementation ✓, Post-Verification ✓

#### Timeline
- **Nov 30, 2026** - Project Created & Completed

---

### 2. UMS Application Update

| Field | Value |
|-------|-------|
| **Project Code** | UPG-2026-001 |
| **Status** | ✅ Completed |
| **Category** | Upgradation |
| **Type** | UPGRADE_APPLICATION |
| **Priority** | 🟡 Medium |
| **Start Date** | Dec 2, 2026 |
| **End Date** | Dec 4, 2026 |
| **Expected Downtime** | 0 minutes (Hitless) |
| **Maintenance Window** | Dec 2-4, 2026 |
| **Assigned Staff** | 2 Staff Members |
| **Primary Engineers** | Dual-progress tracking enabled (2 engineers) |
| **Description** | Application update for UMS platform |
| **Rollback Plan** | Snapshot restore and secondary node failover |

#### Checklist Progress (Dual-Progress Tracking)
- **Total Steps:** 4 per engineer (8 total with dual-progress)
- **Engineer 1:** 4/4 (100%) ✓
- **Engineer 2:** 4/4 (100%) ✓
- **Combined:** 8/8 (100%)

#### Timeline
- **Dec 2, 2026** - Project Started
- **Dec 4, 2026** - Project Completed

---

### 3. ggg (UPG-2026-002)

| Field | Value |
|-------|-------|
| **Project Code** | UPG-2026-002 |
| **Status** | 🟠 InProcess |
| **Category** | Upgradation |
| **Type** | UPGRADE_APPLICATION |
| **Priority** | 🟡 Medium |
| **Start Date** | Dec 25, 2026 |
| **End Date** | Dec 31, 2026 |
| **Expected Downtime** | 0 minutes (Hitless) |
| **Maintenance Window** | Dec 25-31, 2026 |
| **Assigned Staff** | 1 Staff Member |
| **Primary Engineers** | Dual-progress tracking enabled (2 engineers required) |
| **Description** | Generic project for testing dual-progress workflow |
| **Rollback Plan** | Standard rollback procedures |

#### Checklist Progress (Dual-Progress Tracking)
- **Total Steps:** 3 per engineer (6 total with dual-progress)
- **Engineer 1:** 0/3 (0%)
- **Engineer 2:** 0/3 (0%)
- **Combined:** 0/6 (0%)
- **Status:** Awaiting both engineers to begin

#### Timeline
- **Dec 25, 2026** - Scheduled Start
- **Dec 31, 2026** - Scheduled End

---

## Summary Statistics

### Status Overview
| Status | Count | Percentage |
|--------|-------|-----------|
| ✅ Completed | 2 | 66.7% |
| 🟠 InProcess | 1 | 33.3% |
| **Total** | **3** | **100%** |

### Priority Distribution
| Priority | Count | Percentage |
|----------|-------|-----------|
| 🔴 Critical | 1 | 33.3% |
| 🟡 Medium | 2 | 66.7% |
| **Total** | **3** | **100%** |

### Category Distribution
| Category | Count |
|----------|-------|
| Implementation | 1 |
| Upgradation | 2 |
| **Total** | **3** |

### Type Distribution
| Type | Count |
|------|-------|
| IMPLEMENTATION_SERVER | 1 |
| UPGRADE_APPLICATION | 2 |
| **Total** | **3** |

---

## Timeline

### November 2026
- **Nov 30**: 
  - 🟢 **Upgrade UMS Application Server** (Start & End)
  - Category: Implementation | Status: Completed | Code: IMP-2026-001

### December 2026
- **Dec 2-4**: 
  - 🟢 **UMS Application Update**
  - Category: Upgradation | Status: Completed | Code: UPG-2026-001

- **Dec 25-31**: 
  - 🟠 **ggg (In Progress)**
  - Category: Upgradation | Status: InProcess | Code: UPG-2026-002

---

## Key Metrics

| Metric | Value |
|--------|-------|
| **Average Duration** | ~1.33 days (excluding in-progress projects) |
| **Completed Projects** | 2 |
| **On-Going Projects** | 1 |
| **Total Expected Downtime** | 0 minutes |
| **Critical Priority Projects** | 1 |
| **Medium Priority Projects** | 2 |
| **Projects with Dual-Progress** | 2 (UPG-2026-001, UPG-2026-002) |
| **Projects Requiring Both Engineers** | 2 |

---

## Dual-Progress Tracking Feature

### Overview
Projects with **exactly 2 Primary Engineers** enabled require **both engineers to independently complete all checklist steps** before the project can be marked as "Completed".

### Implementation Details

#### Project Creation
- Exactly 2 Primary Engineers must be selected during project creation
- Visual indicators: ★ Primary Engineer badge (amber)
- Validation prevents creation without 2 primary engineers

#### Per-Engineer Checklist Tracking
```
Step #1: Verify backup integrity
  ├─ Engineer A: ☐ Pending
  └─ Engineer B: ☐ Pending

Step #2: Deploy application update
  ├─ Engineer A: ☐ Pending
  └─ Engineer B: ☐ Pending
```

#### Progress Calculation
- **Single Progress:** `completedSteps / totalSteps`
- **Dual Progress:** `Σ(engineerStepsCompleted) / (totalSteps × 2)`

#### Completion Gate
The "Complete" button is **disabled** until:
1. ✅ All checklist steps completed by **Engineer A**
2. ✅ All checklist steps completed by **Engineer B**
3. ✅ All required documents uploaded
4. ✅ All required fields filled (title, description, maintenance window)
5. ✅ Staff assigned and assets linked

---

## Engineering Personnel

| Name | Role | Title | Default Project Role |
|------|------|-------|---------------------|
| **Puneet Gupta** | ADMIN | DC Operations Administrator & Lead Architect | ADMIN |
| **Rahul Sharma** | STAFF | Senior Network Infrastructure Engineer | ENGINEER |
| **Priya Nair** | STAFF | Virtualization & Hypervisor Specialist | ENGINEER |
| **Amit Verma** | STAFF | Data Center Hardware & Field Tech | ENGINEER |
| **Neha Patel** | STAFF | Systems & Firmware Compliance Specialist | ENGINEER |

---

## Project Roles & Permissions (RBAC)

| Role Key | Name | Capabilities |
|----------|------|--------------|
| `ADMIN` | Project Administrator | All permissions + role management |
| `LEAD_ENGINEER` | Lead Engineer | Change status, complete checklists, add steps, upload docs |
| `ENGINEER` | Field Engineer | Complete own checklist steps, add notes, upload docs |
| `VIEWER` | Read-Only | View project details and checklists |

---

## API Endpoints Reference

### Projects & Work Orders
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/projects` | List all projects (filters: `?category=`, `?status=`, `?assignedStaffId=`) |
| GET | `/api/projects/:id` | Get project details with checklists, assets, staff, activity logs |
| POST | `/api/projects` | Create new work order |
| PUT | `/api/projects/:id` | Update project details, maintenance window, or status |
| DELETE | `/api/projects/:id` | Delete project |

### Dual-Progress Tracking (New)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/projects/:id/staff-progress` | Get per-staff progress `{ staffId: { checklistSteps: { stepId: { isCompleted } } } }` |
| PUT | `/api/projects/:id/staff-progress/:staffId/checklist/:stepId` | Update specific engineer's step completion |

### Checklist Management
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/projects/:id/checklist` | Add custom checklist step |
| PUT | `/api/projects/:id/checklist/:stepId` | Toggle step completion (legacy - single progress) |

### Categories & Dynamic UIDs
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/categories` | List active work order categories |
| GET | `/api/categories/next-uid?category=IMPLEMENTATION` | Preview next sequential UID |
| POST | `/api/categories` | Create new category |
| PUT | `/api/categories/:id` | Update category details |
| DELETE | `/api/categories/:id` | Deactivate category |

### Infrastructure Services
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/categories/services` | List all active services |
| POST | `/api/categories/services` | Create service |
| PUT | `/api/categories/services/:id` | Update service |
| DELETE | `/api/categories/services/:id` | Delete service |

### Data Center Locations
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/categories/locations` | List all active locations and racks |
| POST | `/api/categories/locations` | Create location |
| PUT | `/api/categories/locations/:id` | Update location |
| DELETE | `/api/categories/locations/:id` | Deactivate location |

### Hardware Assets
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/assets` | List all hardware assets |
| POST | `/api/assets` | Create asset record |
| PUT | `/api/assets/:id` | Update asset |
| DELETE | `/api/assets/:id` | Delete asset |

### Staff & Users
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/auth/users` | Get engineering staff directory |
| POST | `/api/auth/users` | Register new staff member |
| PUT | `/api/auth/users/:id` | Update staff member |
| DELETE | `/api/auth/users/:id` | Remove staff member |

### Dashboard Statistics
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/stats` | Total projects, counts by status, priority breakdown, category distribution, upcoming windows, recent activities |

---

## Database Schema Reference

### Core Tables

#### DC_Projects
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
  assigned_staff_ids VARCHAR(255),          -- Legacy comma-separated
  assigned_staff_roles NVARCHAR(MAX),       -- JSON: { "staffId": "roleKey" }
  primary_staff_ids VARCHAR(255),           -- New: Exactly 2 for dual-progress
  linked_asset_ids VARCHAR(255),
  linked_location_ids VARCHAR(255),
  created_by INT,
  created_at DATETIME DEFAULT GETDATE(),
  updated_at DATETIME DEFAULT GETDATE()
);
```

#### DC_Checklists
```sql
CREATE TABLE DC_Checklists (
  id INT IDENTITY(1,1) PRIMARY KEY,
  project_id INT NOT NULL,
  step_number INT NOT NULL,
  stage VARCHAR(50) NOT NULL,  -- PRE_CHECKS, IMPLEMENTATION, POST_VERIFICATION
  task_description NVARCHAR(MAX) NOT NULL,
  assigned_to INT NULL,
  is_completed BIT DEFAULT 0,
  completed_by INT NULL,
  completed_at DATETIME NULL,
  notes NVARCHAR(MAX) NULL
);
```

#### DC_Staff_Checklist_Progress (New - Dual Progress)
```sql
CREATE TABLE DC_Staff_Checklist_Progress (
  project_id INT NOT NULL,
  staff_id INT NOT NULL,
  step_id INT NOT NULL,
  is_completed BIT DEFAULT 0,
  completed_at DATETIME NULL,
  PRIMARY KEY (project_id, staff_id, step_id)
);
```

#### DC_Roles
```sql
CREATE TABLE DC_Roles (
  id INT IDENTITY(1,1) PRIMARY KEY,
  role_key VARCHAR(100) NOT NULL UNIQUE,
  name NVARCHAR(100) NOT NULL,
  description NVARCHAR(500),
  permissions_json NVARCHAR(MAX) NOT NULL,    -- e.g., ["change_project_status", "complete_checklist_and_notes"]
  category_keys_json NVARCHAR(MAX) NOT NULL,  -- e.g., ["IMPLEMENTATION", "UPGRADATION"]
  service_keys_json NVARCHAR(MAX) NOT NULL,   -- e.g., ["SERVER", "APPLICATION"]
  is_active BIT NOT NULL DEFAULT 1,
  created_by INT NULL,
  created_at DATETIME NOT NULL DEFAULT GETDATE(),
  updated_at DATETIME NOT NULL DEFAULT GETDATE()
);
```

#### DC_ActivityLogs
```sql
CREATE TABLE DC_ActivityLogs (
  id INT IDENTITY(1,1) PRIMARY KEY,
  project_id INT NULL,
  user_id INT NULL,
  action VARCHAR(100) NOT NULL,   -- PROJECT_CREATED, STATUS_UPDATED, STEP_COMPLETED, STEP_REOPENED
  details NVARCHAR(MAX) NULL,
  created_at DATETIME DEFAULT GETDATE()
);
```

---

## Stored Procedures Reference

| Stored Procedure | Description |
| :--- | :--- |
| `sp_GetProjects` | Retrieves all projects with optional filters |
| `sp_GetProjectById` | Gets full project details with checklists, assets, staff |
| `sp_CreateProject` | Inserts new project with auto-generated UID |
| `sp_UpdateProject` | Updates project fields including `primary_staff_ids` |
| `sp_DeleteProject` | Removes project and associated checklists |
| `sp_GetStaffProgress` | Returns per-staff checklist completion data |
| `sp_UpdateStaffChecklistStep` | Updates single engineer's step completion |
| `sp_GenerateCategoryUID` | Calculates next sequence for category prefix |
| `sp_GetCategories` | Retrieves all active work order categories |
| `sp_CreateCategory` | Inserts new category with UID prefix |
| `sp_UpdateCategory` | Updates category definition |
| `sp_DeleteCategory` | Soft-deletes category (`is_active = 0`) |
| `sp_GetServices` | Retrieves all active infrastructure services |
| `sp_CreateService` | Inserts new infrastructure service |
| `sp_UpdateService` | Updates service details |
| `sp_DeleteService` | Soft-deletes service |
| `sp_GetLocations` | Retrieves all active DC locations |
| `sp_CreateLocation` | Inserts new location with building/floor/room/rack |
| `sp_UpdateLocation` | Updates location details |
| `sp_DeleteLocation` | Soft-deletes location |
| `sp_GetAssets` | Retrieves all hardware assets |
| `sp_CreateAsset` | Inserts new asset with tag, rack, IPs |
| `sp_UpdateAsset` | Updates asset telemetry/status/firmware |
| `sp_DeleteAsset` | Removes asset from inventory |
| `sp_GetUsers` | Retrieves all engineering personnel |
| `sp_CreateUser` | Registers new staff member |
| `sp_UpdateUser` | Updates staff role, title, phone, email |
| `sp_DeleteUser` | Removes staff member |

---

## Development & Operations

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

### Database Initialization
```bash
# Verify SQL Server connectivity
node backend/src/scripts/testConnection.js

# Tables and stored procedures are checked/created automatically when the backend starts.
```

### Environment Configuration
```env
# Backend .env
DB_HOST=172.19.2.232
DB_PORT=1433
DB_NAME=DataCenterOps
DB_USER=your_username
DB_PASSWORD=your_password
JWT_SECRET=your_jwt_secret
PORT=5000

# Frontend .env
VITE_API_BASE_URL=http://localhost:5000/api
```

---

## Recent Enhancements (v2.0.0)

### 1. Dual-Progress Tracking (New)
- **Feature:** Two primary engineers must independently complete all checklist steps
- **UI:** Per-engineer checkboxes on each checklist item
- **API:** `GET/PUT /api/projects/:id/staff-progress/:staffId/checklist/:stepId`
- **DB:** `DC_Staff_Checklist_Progress` table with composite PK

### 2. Auto-Reconnecting MSSQL Pool
- Eliminates "Database connection not available" errors
- Intelligent connection reuse with `connectingPromise` pattern

### 3. Dynamic Category-Wise UIDs
- Pattern: `[PREFIX]-[YYYY]-[SEQUENCE]` (e.g., `IMP-2026-001`, `UPG-2026-002`)
- Live sequence generation without collisions

### 4. 3-Step Work Order Wizard
- Step 1: Classification & Domain
- Step 2: Technical Scope & Maintenance Windows
- Step 3: Priority, Contingency & Automated Checklists

### 5. RBAC with Project Roles
- Configurable roles scoped by category/service
- Permissions: `change_project_status`, `complete_checklist_and_notes`, `add_checklist_steps`, `upload_project_documents`

### 6. Theme Engine
- Dark/Light mode with `localStorage` persistence
- Tailwind `darkMode: 'class'` integration

---

## Notes

- All projects are accounted for in the system
- 2 out of 3 projects (66.7%) are completed
- 1 project is currently in progress (UPG-2026-002)
- Expected downtime is 0 minutes for all projects (hitless maintenance)
- Most projects are categorized as "Upgradation" (2 out of 3)
- **2 projects use dual-progress tracking** requiring both engineers to complete checklists
- Legacy project (IMP-2026-001) predates dual-progress feature

---

*This document is generated from the DC-Ops Platform project registry as of 2026-12-04. For real-time data, access the platform at http://localhost:3000 (frontend) or http://localhost:5000/api (backend).*