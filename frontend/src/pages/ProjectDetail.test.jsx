import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import ProjectDetail from './ProjectDetail';
import { vi } from 'vitest';

vi.mock('../services/api', () => ({
  getProjectById: vi.fn(),
  updateProject: vi.fn(),
  updateChecklistStep: vi.fn(),
  addChecklistStep: vi.fn(),
  uploadProjectImage: vi.fn(),
  getProjectImages: vi.fn(),
  getProjectImageContent: vi.fn(),
  deleteProjectImage: vi.fn(),
  getRoles: vi.fn(),
  getStaffProgress: vi.fn(),
  updateStaffProgress: vi.fn(),
  updateStaffChecklistStep: vi.fn(),
  getUsers: vi.fn(),
  getCurrentUser: vi.fn(),
  login: vi.fn(),
}));

import * as api from '../services/api';
import { AuthProvider } from '../context/AuthContext';
import { ThemeProvider } from '../context/ThemeContext';

const mockProject = {
  id: 1,
  projectCode: 'UPG-2026-001',
  title: 'Test Dual Progress Project',
  description: 'Test description',
  status: 'INPROCESS',
  priority: 'MEDIUM',
  category: 'UPGRADATION',
  projectType: 'UPGRADE_APPLICATION',
  domain: 'APPLICATION',
  maintenanceWindowStart: '2026-12-25T00:00:00',
  maintenanceWindowEnd: '2026-12-31T23:59:00',
  expectedDowntimeMinutes: 0,
  rollbackPlan: 'Test rollback',
  assignedStaff: [
    { id: 1, fullName: 'Engineer One', title: 'Senior Engineer', avatar: 'EO', role: 'STAFF' },
    { id: 2, fullName: 'Engineer Two', title: 'Junior Engineer', avatar: 'ET', role: 'STAFF' }
  ],
  assignedStaffIds: [1, 2],
  primaryStaffIds: [1, 2],
  assignedStaffRoles: { '1': 'ENGINEER', '2': 'ENGINEER' },
  linkedAssets: [],
  linkedLocationIds: [],
  checklists: [
    { id: 10, stepNumber: 1, stage: 'PRE_CHECKS', taskDescription: 'Verify backup integrity', isCompleted: false, notes: '' },
    { id: 11, stepNumber: 2, stage: 'PRE_CHECKS', taskDescription: 'Check disk space', isCompleted: false, notes: '' },
    { id: 12, stepNumber: 3, stage: 'IMPLEMENTATION', taskDescription: 'Deploy application', isCompleted: false, notes: '' },
  ],
  totalSteps: 3,
  completedSteps: 0,
  activityLogs: [],
};

const mockStaffProgress = {
  1: { checklistSteps: { 10: { isCompleted: false }, 11: { isCompleted: false }, 12: { isCompleted: false } } },
  2: { checklistSteps: { 10: { isCompleted: false }, 11: { isCompleted: false }, 12: { isCompleted: false } } },
};

const mockRoles = [
  { roleKey: 'ADMIN', name: 'Administrator', permissions: ['change_project_status', 'complete_checklist_and_notes', 'add_checklist_steps', 'upload_project_documents'], isActive: true },
  { roleKey: 'ENGINEER', name: 'Engineer', permissions: ['complete_checklist_and_notes', 'add_checklist_steps', 'upload_project_documents'], isActive: true },
];

const renderProjectDetail = (overrides = {}) => {
  const {
    project = mockProject,
    staffProgress = mockStaffProgress,
    currentUser = { id: 9, role: 'ADMIN', fullName: 'Test Admin' },
    images = []
  } = overrides;

  localStorage.setItem('dc_ops_session_token', 'test-token');
  localStorage.getItem.mockImplementation(key => key === 'dc_ops_session_token' ? 'test-token' : null);
  api.getProjectById.mockResolvedValue({ data: { success: true, data: project } });
  api.getProjectImages.mockResolvedValue({ data: { success: true, data: images } });
  api.getRoles.mockResolvedValue({ data: { success: true, data: mockRoles } });
  api.getStaffProgress.mockResolvedValue({ data: { success: true, data: staffProgress } });
  api.updateStaffChecklistStep.mockResolvedValue({ data: { success: true } });
  api.updateChecklistStep.mockResolvedValue({ data: { success: true } });
  api.updateProject.mockResolvedValue({ data: { success: true } });
  api.getCurrentUser.mockResolvedValue({ data: { success: true, data: currentUser } });
  api.getUsers.mockResolvedValue({ data: { success: true, data: [{ id: 1, role: 'ADMIN', fullName: 'Test Admin', permissions: ['complete_checklist_and_notes'] }] } });

  return render(
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <ProjectDetail projectId={1} staffMembers={project.assignedStaff} />
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
};

describe('Dual-Progress Tracking - Frontend Logic', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  test('provides navigation to each project workspace section', async () => {
    renderProjectDetail();
    const navigation = await screen.findByRole('navigation', { name: 'Project sections' });
    for (const [label, id] of [
      ['Checklist', 'project-checklist'],
      ['Team & equipment', 'project-team'],
      ['Documents', 'project-documents'],
      ['Activity', 'project-activity']
    ]) {
      expect(within(navigation).getByRole('link', { name: label })).toHaveAttribute('href', `#${id}`);
      expect(document.getElementById(id)).toBeInTheDocument();
    }
    expect(screen.getByRole('progressbar', { name: 'Work progress' })).toHaveAttribute('aria-valuenow', '0');
  });

  test('renders only assigned engineers when the administrator is not assigned', async () => {
    renderProjectDetail();
    
    await waitFor(() => {
      expect(screen.getByText('Individual checklist progress')).toBeInTheDocument();
      expect(screen.getAllByText('Engineer One')).toHaveLength(2);
      expect(screen.getAllByText('Engineer Two')).toHaveLength(2);
      expect(screen.queryByText('Test Admin (Admin)')).not.toBeInTheDocument();
      expect(screen.queryByTitle('Mark complete for Test Admin (Admin)')).not.toBeInTheDocument();
    });
  });

  test('shows separate checkboxes for each engineer on each checklist step', async () => {
    renderProjectDetail();
    
    await waitFor(() => {
      expect(screen.getByText('Step #1: Verify backup integrity')).toBeInTheDocument();
      
      const engineerOneCheckboxes = screen.getAllByTitle('Engineer One: pending');
      const engineerTwoCheckboxes = screen.getAllByTitle('Engineer Two: pending');
      expect(engineerOneCheckboxes.length).toBeGreaterThan(0);
      expect(engineerTwoCheckboxes.length).toBeGreaterThan(0);
    });
  });

  test('shows per-engineer progress bars in dual-progress section', async () => {
    const progressWithData = {
      1: { checklistSteps: { 10: { isCompleted: true }, 11: { isCompleted: true }, 12: { isCompleted: false } }, completedSteps: 2, totalSteps: 3, percentage: 67 },
      2: { checklistSteps: { 10: { isCompleted: false }, 11: { isCompleted: false }, 12: { isCompleted: false } }, completedSteps: 0, totalSteps: 3, percentage: 0 },
    };
    
    renderProjectDetail({ staffProgress: progressWithData });
    
    await waitFor(() => {
      expect(screen.getByText('2/3 (67%)')).toBeInTheDocument();
      expect(screen.getAllByText('0/3 (0%)')).toHaveLength(1);
    });
  });

  test('stage progress includes only assigned engineers', async () => {
    renderProjectDetail();
    
    await waitFor(() => {
      expect(screen.getByText('(0/4)')).toBeInTheDocument();
    });
  });

  test('a single assigned engineer has individual progress without an unassigned admin', async () => {
    const singleStaffProject = {
      ...mockProject,
      primaryStaffIds: [1],
      assignedStaffIds: [1],
      assignedStaff: [mockProject.assignedStaff[0]],
    };
    
    renderProjectDetail({ project: singleStaffProject });
    
    await waitFor(() => {
      expect(screen.getByText('Individual checklist progress')).toBeInTheDocument();
      expect(screen.getAllByTitle('Engineer One: pending')).toHaveLength(3);
      expect(screen.queryByTitle('Mark complete for Test Admin (Admin)')).not.toBeInTheDocument();
    });
  });

  test('progress calculation uses per-staff data for dual-progress projects', async () => {
    const progressData = {
      1: { checklistSteps: { 10: { isCompleted: true }, 11: { isCompleted: false }, 12: { isCompleted: false } } },
      2: { checklistSteps: { 10: { isCompleted: false }, 11: { isCompleted: true }, 12: { isCompleted: false } } },
    };
    
    renderProjectDetail({ staffProgress: progressData });
    
    await waitFor(() => {
      const progressText = screen.getByText(/(\d+)\s*\/\s*(\d+)\s*Done/);
      expect(progressText).toBeInTheDocument();
    });
  });

  test('staff with a filtered primary list updates their own dual-progress checklist', async () => {
    const project = {
      ...mockProject,
      isDualProgress: true,
      primaryStaffIds: [1],
      assignedStaff: [mockProject.assignedStaff[0]]
    };
    renderProjectDetail({ project, currentUser: { id: 1, role: 'STAFF', fullName: 'Engineer One' } });

    const [button] = await screen.findAllByTitle('Mark complete for Engineer One');
    await waitFor(() => expect(button).toBeEnabled());
    fireEvent.click(button);
    await waitFor(() => expect(api.updateStaffChecklistStep).toHaveBeenCalledWith(
      1, 1, 10, { isCompleted: true }
    ));
    expect(api.updateChecklistStep).not.toHaveBeenCalled();
  });

  test('engineer can read a completed project but cannot edit its checklist, notes, or proof', async () => {
    const project = {
      ...mockProject,
      status: 'COMPLETED',
      assignedStaffIds: [1],
      assignedStaff: [mockProject.assignedStaff[0]],
      checklists: mockProject.checklists.map((step, index) => index === 0 ? { ...step, notes: 'Existing note' } : step)
    };
    renderProjectDetail({ project, currentUser: { id: 1, role: 'STAFF', fullName: 'Engineer One' } });
    expect(await screen.findByText(/This completed project is read-only/)).toBeInTheDocument();
    expect(screen.getByText('Existing note')).toBeInTheDocument();
    expect(screen.getAllByTitle('Engineer One: pending')[0]).toBeDisabled();
    expect(screen.queryByPlaceholderText('Execution notes...')).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText('Add technical step...')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Select your document / image')).not.toBeInTheDocument();
  });

  test('admin sees engineer progress and can approve only after every sign-off', async () => {
    const allDone = Object.fromEntries([1, 2].map(id => [id, {
      checklistSteps: Object.fromEntries([10, 11, 12].map(step => [step, { isCompleted: true }]))
    }]));
    renderProjectDetail({ staffProgress: allDone, images: [
      { id: 1, fileName: 'first.pdf', uploadedBy: 1 },
      { id: 2, fileName: 'second.pdf', uploadedBy: 2 }
    ] });

    await waitFor(() => {
      expect(screen.getAllByText('3/3 (100%)')).toHaveLength(2);
      expect(screen.getByRole('button', { name: 'Complete' })).toBeEnabled();
    });
    expect(screen.getByText('8 / 8 Done')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Complete' }));
    await waitFor(() => expect(api.updateProject).toHaveBeenCalledWith(1, { status: 'COMPLETED' }));
  });

  test('one engineer finishing does not complete the project for admin', async () => {
    const oneDone = {
      ...mockStaffProgress,
      1: { checklistSteps: Object.fromEntries([10, 11, 12].map(step => [step, { isCompleted: true }])) }
    };
    renderProjectDetail({ staffProgress: oneDone });

    await waitFor(() => {
      expect(screen.getByText('3/3 (100%)')).toBeInTheDocument();
      expect(screen.getAllByText('0/3 (0%)')).toHaveLength(1);
    });
    expect(screen.getByText('InProcess')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Uncomplete' })).not.toBeInTheDocument();
  });

  test('admin can sign off only their own checklist, not an engineer’s', async () => {
      const project = {
        ...mockProject,
        assignedStaffIds: [1, 2, 9],
        assignedStaff: [...mockProject.assignedStaff, { id: 9, role: 'ADMIN', fullName: 'Test Admin' }]
      };
      renderProjectDetail({ project });
      const [engineerButton] = await screen.findAllByTitle('Engineer One: pending');
      const [adminButton] = screen.getAllByTitle('Mark complete for Test Admin (Admin)');
      expect(engineerButton).toBeDisabled();
      expect(adminButton).toBeEnabled();
      fireEvent.click(adminButton);
      await waitFor(() => expect(api.updateStaffChecklistStep).toHaveBeenCalledWith(
        1, 9, 10, { isCompleted: true }
      ));
  });

  test('an assigned admin must also sign off before approval', async () => {
    const engineerDone = Object.fromEntries([1, 2].map(id => [id, {
      checklistSteps: Object.fromEntries([10, 11, 12].map(step => [step, { isCompleted: true }]))
    }]));
    const project = {
      ...mockProject,
      assignedStaffIds: [1, 2, 9],
      assignedStaff: [...mockProject.assignedStaff, { id: 9, role: 'ADMIN', fullName: 'Test Admin' }]
    };
    renderProjectDetail({ project, staffProgress: engineerDone, images: [{ id: 1, fileName: 'proof.pdf' }] });
    await waitFor(() => expect(screen.getAllByText('3/3 (100%)')).toHaveLength(2));
    expect(screen.getByRole('button', { name: 'Complete' })).toBeDisabled();
  });

  test('each assigned person needs separate proof before approval', async () => {
    const allDone = Object.fromEntries([1, 2].map(id => [id, {
      checklistSteps: Object.fromEntries([10, 11, 12].map(step => [step, { isCompleted: true }]))
    }]));
    renderProjectDetail({ staffProgress: allDone, images: [
      { id: 1, fileName: 'first.pdf', uploadedBy: 1 },
      { id: 2, fileName: 'another-first.pdf', uploadedBy: 1 },
      { id: 3, fileName: 'admin.pdf', uploadedBy: 9 }
    ] });
    await screen.findByText('first.pdf');
    expect(screen.getByText('Engineer One - proof')).toBeInTheDocument();
    expect(screen.getByText('Engineer Two - proof')).toBeInTheDocument();
    expect(screen.getByText('Proof required')).toBeInTheDocument();
    expect(screen.getByText(/Other or uncredited uploads/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Complete' })).toBeDisabled();
  });

  test('an engineer sees only their own proof group', async () => {
    const project = {
      ...mockProject,
      assignedStaffIds: [1],
      assignedStaff: [mockProject.assignedStaff[0]]
    };
    renderProjectDetail({
      project,
      currentUser: { id: 1, role: 'STAFF', fullName: 'Engineer One' },
      images: [
        { id: 1, fileName: 'own.pdf', uploadedBy: 1 },
        { id: 2, fileName: 'other.pdf', uploadedBy: 2 }
      ]
    });
    expect(await screen.findByText('own.pdf')).toBeInTheDocument();
    expect(screen.getByText('Your proof')).toBeInTheDocument();
    expect(screen.queryByText('other.pdf')).not.toBeInTheDocument();
  });

  test('an assigned engineer uploads their own document proof', async () => {
    const project = {
      ...mockProject,
      assignedStaffIds: [1],
      assignedStaff: [mockProject.assignedStaff[0]]
    };
    api.uploadProjectImage.mockResolvedValue({ data: { success: true } });
    renderProjectDetail({ project, currentUser: { id: 1, role: 'STAFF', fullName: 'Engineer One' } });
    const input = await screen.findByLabelText('Select your document / image');
    const file = new File(['proof'], 'own-proof.pdf', { type: 'application/pdf' });
    api.getProjectImages.mockResolvedValue({
      data: { success: true, data: [{ id: 5, fileName: 'own-proof.pdf', uploadedBy: 1 }] }
    });
    fireEvent.change(input, { target: { files: [file] } });
    await waitFor(() => expect(api.uploadProjectImage).toHaveBeenCalledTimes(1));
    const [projectId, formData] = api.uploadProjectImage.mock.calls[0];
    expect(projectId).toBe(1);
    expect(formData.get('image')).toBe(file);
    expect(await screen.findByText('own-proof.pdf')).toBeInTheDocument();
  });

  test('an assigned different admin has a separate checklist and cannot be signed off by the viewer', async () => {
    const project = {
      ...mockProject,
      assignedStaffIds: [1, 2, 10],
      assignedStaff: [...mockProject.assignedStaff, { id: 10, role: 'ADMIN', fullName: 'Other Admin' }]
    };
    renderProjectDetail({ project, images: [{ id: 1, fileName: 'proof.pdf' }] });
    const [otherAdminStep] = await screen.findAllByTitle('Other Admin (Admin): pending');
    expect(otherAdminStep).toBeDisabled();
    expect(screen.queryByTitle('Mark complete for Test Admin (Admin)')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Complete' })).toBeDisabled();
  });

  test('completed legacy project is flagged for review without reopening it', async () => {
      renderProjectDetail({ project: { ...mockProject, status: 'COMPLETED', requiresReview: true } });
      expect(await screen.findByText('Completed - review required')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Approve completion' })).toBeDisabled();
      expect(api.updateProject).not.toHaveBeenCalled();
  });
});