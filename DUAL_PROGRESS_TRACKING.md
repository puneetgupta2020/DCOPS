# Dual-Progress Tracking Implementation

## Overview
This feature tracks checklist progress independently for every assigned user. New projects require exactly two assigned Primary Engineers, but additional assigned users, including administrators, must also complete their own checklists and upload their own proof. An administrator separately approves completion after all assigned users finish.

---

## Problem Solved
**Before**: Single shared `is_completed` column in `DC_Checklists` - when Engineer 1 checked a step, it appeared checked for Engineer 2.

**After**: Separate `DC_Staff_Checklist_Progress` table with composite primary key `(project_id, staff_id, step_id)` - each engineer has their own independent progress record.

---

## Database Schema

### New Table: `DC_Staff_Checklist_Progress`
```sql
CREATE TABLE DC_Staff_Checklist_Progress (
    project_id INT NOT NULL,
    staff_id INT NOT NULL,
    step_id INT NOT NULL,
    is_completed BIT DEFAULT 0,
    completed_at DATETIME NULL,
    PRIMARY KEY (project_id, staff_id, step_id),  -- Composite key = isolation
    FOREIGN KEY (project_id) REFERENCES DC_Projects(id) ON DELETE CASCADE,
    FOREIGN KEY (staff_id) REFERENCES DC_Users(id) ON DELETE CASCADE,
    FOREIGN KEY (step_id) REFERENCES DC_Checklists(id) ON DELETE CASCADE
);
```

### Modified Table: `DC_Projects`
```sql
-- New column for dual-progress tracking
ALTER TABLE DC_Projects ADD primary_staff_ids VARCHAR(255);
-- Stores comma-separated list of exactly 2 engineer IDs (e.g., "1,2")
```

---

## Stored Procedures

### `sp_GetStaffProgress`
```sql
EXEC sp_GetStaffProgress @project_id = 1;

-- Returns:
-- staff_id | step_id | is_completed | completed_at
-- 1        | 10      | 1            | 2026-12-08 10:00:00
-- 1        | 11      | 0            | NULL
-- 2        | 10      | 0            | NULL
-- 2        | 11      | 0            | NULL
```

### `sp_UpdateStaffChecklistStep`
```sql
EXEC sp_UpdateStaffChecklistStep 
    @project_id = 1, 
    @staff_id = 1, 
    @step_id = 10, 
    @is_completed = 1, 
    @completed_at = GETDATE();
```

---

## API Endpoints

### Get Per-Engineer Progress
```http
GET /api/projects/:id/staff-progress
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "1": {
      "checklistSteps": {
        "10": { "isCompleted": true, "completedAt": "2026-12-08T10:00:00" },
        "11": { "isCompleted": false, "completedAt": null },
        "12": { "isCompleted": false, "completedAt": null }
      }
    },
    "2": {
      "checklistSteps": {
        "10": { "isCompleted": false, "completedAt": null },
        "11": { "isCompleted": false, "completedAt": null },
        "12": { "isCompleted": false, "completedAt": null }
      }
    }
  }
}
```

### Update Engineer's Step Progress
```http
PUT /api/projects/:id/staff-progress/:staffId/checklist/:stepId
Authorization: Bearer <token>
Content-Type: application/json

{
  "isCompleted": true
}
```

**Authorization Rules:**
- **All users, including administrators**: Can update only their own progress, and only while assigned to the project (`req.user.id === staffId`).

---

## Frontend Implementation

### Project Creation (`CreateProjectPage.jsx`)
- Requires **exactly 2 Primary Engineers** to be selected
- Select primary engineers from the assigned staff in Resources
- Validation prevents project creation without 2 primary engineers

### Project Detail (`ProjectDetail.jsx`)
- **Individual Progress**: Shows progress bars and separate checklist controls for assigned users
- **Stage Progress**: Shows the combined count for assigned users
- **Completion Gate**: An administrator may approve only after every assigned user finishes and uploads their own document proof

### API Service (`api.js`)
```javascript
export const getStaffProgress = (projectId) =>
  api.get(`/projects/${projectId}/staff-progress`);

export const updateStaffChecklistStep = (projectId, staffId, stepId, data) =>
  api.put(`/projects/${projectId}/staff-progress/${staffId}/checklist/${stepId}`, data);
```

---

## How It Works

### Data Flow
```
Engineer 1 clicks checkbox for Step 10
       │
       ▼
Frontend calls PUT /api/projects/1/staff-progress/1/checklist/10 { isCompleted: true }
       │
       ▼
Backend calls sp_UpdateStaffChecklistStep(1, 1, 10, 1, GETDATE())
       │
       ▼
SQL MERGE into DC_Staff_Checklist_Progress (project_id=1, staff_id=1, step_id=10)
       │
       ▼
Engineer 2's view calls GET /api/projects/1/staff-progress
       │
       ▼
Backend calls sp_GetStaffProgress(1) → Returns only Engineer 2's rows (none for step 10)
       │
       ▼
Engineer 2 sees Step 10 as UNCHECKED ✓
```

### Composite Key Isolation
| Engineer | Table Row | Visible To |
|----------|-----------|------------|
| Engineer 1 (staff_id=1) | `(1, 1, 10, 1, timestamp)` | Engineer 1 only |
| Engineer 2 (staff_id=2) | No row for step 10 | Engineer 2 sees unchecked |

The **composite primary key** `(project_id, staff_id, step_id)` physically prevents cross-contamination.

---

## Deployment

### 1. Start or Restart the Backend

On startup, `backend/src/config/db.js` checks SQL Server for the dual-progress table, project column, and stored procedures, and creates any that are missing. SQL Server connection settings must be configured in `backend/.env`.

### 2. Verify Installation
```sql
-- Check table
SELECT * FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'DC_Staff_Checklist_Progress';

-- Check stored procedures
SELECT ROUTINE_NAME FROM INFORMATION_SCHEMA.ROUTINES 
WHERE ROUTINE_NAME IN ('sp_GetStaffProgress', 'sp_UpdateStaffChecklistStep');

-- Test
EXEC sp_GetStaffProgress @project_id = 1;
```

---

## Testing

### Frontend Tests (`ProjectDetail.test.jsx`)
- ✅ Renders dual-progress section when 2 primary staff assigned
- ✅ Shows separate checkboxes for each engineer on each step
- ✅ Per-engineer progress bars display correctly
- ✅ Stage progress shows combined count (steps × engineers)
- ✅ Non-dual-progress projects hide dual-progress section
- ✅ Progress calculation uses per-staff data

```bash
cd frontend && npm run test:run
```

---

## Files Structure

```
backend/
├── database/
│   └── dual-progress-tracking.sql      # Optional manual SQL reference
├── src/
│   ├── config/
│   │   └── db.js                       # SQL Server schema checks and stored procedures
│   ├── controllers/
│   │   └── projectController.js        # getStaffProgress, updateStaffChecklistStep
│   └── routes/
│       └── projectRoutes.js            # /staff-progress routes

frontend/
├── src/
│   ├── pages/
│   │   ├── CreateProjectPage.jsx       # Requires 2 primary engineers
│   │   ├── ProjectDetail.jsx           # Dual-progress UI & logic
│   │   └── ProjectDetail.test.jsx      # 6 passing tests
│   └── services/
│       └── api.js                      # getStaffProgress, updateStaffChecklistStep
```

---

## Key Points

| Aspect | Implementation |
|--------|----------------|
| **Isolation** | Composite PK `(project_id, staff_id, step_id)` |
| **Storage** | SQL Server table `DC_Staff_Checklist_Progress` |
| **API** | REST endpoints with `staffId` in URL path |
| **Auth** | Assigned users may update only their own progress |
| **UI** | Separate checkboxes and progress bars per assigned user |
| **Completion** | All assigned users finish and upload their own proof; an administrator then approves |
| **Schema** | Verified at backend startup; SQL file is an optional manual reference |

---

## Migration Note
On startup, existing projects with exactly two assigned engineers and no saved primary engineers are initialized with those two engineers as primary. Completed legacy checklist steps are carried over only for the engineer recorded in `completed_by`; they are not copied to both engineers.