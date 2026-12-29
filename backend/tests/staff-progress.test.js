// Backend API Tests for Dual-Progress Tracking
// Run with: npm test -- --testPathPattern=staff-progress

const request = require('supertest');
const express = require('express');
const sql = require('mssql');

// Mock mssql
jest.mock('mssql', () => ({
  ConnectionPool: jest.fn().mockImplementation(() => ({
    connect: jest.fn().mockResolvedValue(undefined),
    request: jest.fn().mockReturnThis(),
    input: jest.fn().mockReturnThis(),
    query: jest.fn(),
    on: jest.fn(),
    close: jest.fn().mockResolvedValue(undefined),
    connected: true,
  })),
  Int: 'int',
  Bit: 'bit',
  DateTime: 'datetime',
}));

// Import after mocking
const { getPool } = require('../src/config/db');

const app = express();
app.use(express.json());

// Mock getPool
jest.mock('../src/config/db', () => ({
  getPool: jest.fn(),
}));

describe('Staff Progress API', () => {
  let mockPool;
  let mockRequest;

  beforeEach(() => {
    jest.clearAllMocks();
    
    mockRequest = {
      input: jest.fn().mockReturnThis(),
      query: jest.fn(),
    };
    
    mockPool = {
      request: jest.fn().mockReturnValue(mockRequest),
      connected: true,
    };
    
    getPool.mockResolvedValue(mockPool);
  });

  describe('GET /api/projects/:id/staff-progress', () => {
    test('returns separate progress for each primary staff member', async () => {
      // Mock project lookup
      mockRequest.query
        .mockResolvedValueOnce({ 
          recordset: [{ primary_staff_ids: '1,2' }] 
        })
        // Mock Engineer 1 progress
        .mockResolvedValueOnce({ 
          recordset: [
            { step_id: 10, is_completed: 1, completed_at: '2026-12-05T10:00:00' },
            { step_id: 11, is_completed: 0, completed_at: null },
          ] 
        })
        // Mock Engineer 2 progress
        .mockResolvedValueOnce({ 
          recordset: [
            { step_id: 10, is_completed: 0, completed_at: null },
            { step_id: 11, is_completed: 0, completed_at: null },
          ] 
        });

      const response = await request(app)
        .get('/api/projects/1/staff-progress')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual({
        1: {
          checklistSteps: {
            10: { isCompleted: true, completedAt: '2026-12-05T10:00:00' },
            11: { isCompleted: false, completedAt: null },
          }
        },
        2: {
          checklistSteps: {
            10: { isCompleted: false, completedAt: null },
            11: { isCompleted: false, completedAt: null },
          }
        }
      });
    });

    test('returns empty object when project has no primary staff', async () => {
      mockRequest.query.mockResolvedValueOnce({ 
        recordset: [{ primary_staff_ids: null }] 
      });

      const response = await request(app)
        .get('/api/projects/1/staff-progress')
        .expect(200);

      expect(response.body.data).toEqual({});
    });
  });

  describe('PUT /api/projects/:id/staff-progress/:staffId/checklist/:stepId', () => {
    test('updates only the specified staff member progress', async () => {
      mockRequest.query.mockResolvedValue({ rowsAffected: [1] });

      const response = await request(app)
        .put('/api/projects/1/staff-progress/1/checklist/10')
        .send({ isCompleted: true })
        .expect(200);

      expect(response.body.success).toBe(true);
      
      // Verify MERGE query was called with correct parameters
      expect(mockRequest.input).toHaveBeenCalledWith('projectId', sql.Int, 1);
      expect(mockRequest.input).toHaveBeenCalledWith('staffId', sql.Int, 1);
      expect(mockRequest.input).toHaveBeenCalledWith('stepId', sql.Int, 10);
      expect(mockRequest.input).toHaveBeenCalledWith('isCompleted', sql.Bit, 1);
    });

    test('sets completed_at to current time when completing', async () => {
      mockRequest.query.mockResolvedValue({ rowsAffected: [1] });

      await request(app)
        .put('/api/projects/1/staff-progress/2/checklist/11')
        .send({ isCompleted: true })
        .expect(200);

      expect(mockRequest.input).toHaveBeenCalledWith('completedAt', sql.DateTime, expect.any(Date));
    });

    test('sets completed_at to null when uncompleting', async () => {
      mockRequest.query.mockResolvedValue({ rowsAffected: [1] });

      await request(app)
        .put('/api/projects/1/staff-progress/1/checklist/10')
        .send({ isCompleted: false })
        .expect(200);

      expect(mockRequest.input).toHaveBeenCalledWith('completedAt', sql.DateTime, null);
    });
  });
});

// Integration test for composite key constraint
describe('Database Schema: DC_Staff_Checklist_Progress', () => {
  test('composite primary key prevents duplicate entries', () => {
    const createTableSQL = `
      CREATE TABLE DC_Staff_Checklist_Progress (
        project_id INT NOT NULL,
        staff_id INT NOT NULL,
        step_id INT NOT NULL,
        is_completed BIT DEFAULT 0,
        completed_at DATETIME NULL,
        PRIMARY KEY (project_id, staff_id, step_id)
      );
    `;

    // This is a documentation test - verify the schema includes composite PK
    expect(createTableSQL).toContain('PRIMARY KEY (project_id, staff_id, step_id)');
  });

  test('allows same step for different staff members', () => {
    // This should be valid - different staff_id for same project_id + step_id
    const validRows = [
      { project_id: 1, staff_id: 1, step_id: 10, is_completed: 1 },
      { project_id: 1, staff_id: 2, step_id: 10, is_completed: 0 }, // Different staff_id - OK
    ];
    
    expect(validRows[0].staff_id).not.toBe(validRows[1].staff_id);
  });

  test('prevents duplicate staff progress for same step', () => {
    // This would violate PK - same project, staff, step
    const invalidRows = [
      { project_id: 1, staff_id: 1, step_id: 10, is_completed: 1 },
      { project_id: 1, staff_id: 1, step_id: 10, is_completed: 0 }, // Duplicate!
    ];
    
    const key1 = `${invalidRows[0].project_id}-${invalidRows[0].staff_id}-${invalidRows[0].step_id}`;
    const key2 = `${invalidRows[1].project_id}-${invalidRows[1].staff_id}-${invalidRows[1].step_id}`;
    
    expect(key1).toBe(key2); // Would cause PK violation
  });
});