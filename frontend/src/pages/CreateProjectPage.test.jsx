import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, vi } from 'vitest';
import CreateProjectPage from './CreateProjectPage';
import { createProject, getCategories, getLocations, getRoles, getServices, getUsers } from '../services/api';

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ currentUser: { id: 99, role: 'ADMIN' } })
}));

vi.mock('../services/api', () => ({
  createProject: vi.fn(),
  uploadProjectImage: vi.fn(),
  getCategories: vi.fn(),
  getLocations: vi.fn(),
  getServices: vi.fn(),
  getUsers: vi.fn(),
  getRoles: vi.fn()
}));

const response = data => ({ data: { success: true, data } });
const users = [
  { id: 1, fullName: 'First Engineer', role: 'STAFF' },
  { id: 2, fullName: 'Second Engineer', role: 'STAFF' },
  { id: 3, fullName: 'Third Engineer', role: 'STAFF' }
];

beforeEach(() => {
  vi.clearAllMocks();
  getCategories.mockResolvedValue(response([]));
  getLocations.mockResolvedValue(response([]));
  getServices.mockResolvedValue(response([]));
  getUsers.mockResolvedValue(response(users));
  getRoles.mockResolvedValue(response([
    { roleKey: 'ENGINEER', name: 'Engineer', isActive: true, categoryKeys: [], serviceKeys: [] }
  ]));
  createProject.mockResolvedValue(response({ id: 10 }));
});

async function openWizard() {
  const onBack = vi.fn();
  render(<CreateProjectPage onBack={onBack} />);
  await screen.findByText('Select Work Order Category');
  fireEvent.click(screen.getByRole('button', { name: /Scope & Timeline Title/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Use suggested title template' }));
  fireEvent.change(screen.getByLabelText('Window Start Time'), { target: { value: '2027-01-01T10:00' } });
  fireEvent.change(screen.getByLabelText('Window End Time'), { target: { value: '2027-01-01T11:00' } });
  return onBack;
}

function openResources() {
  fireEvent.click(screen.getByRole('button', { name: /Resources Staff, locations & attachments/ }));
}

function openReview() {
  fireEvent.click(screen.getByRole('button', { name: /Review & Create Confirm & submit/ }));
}

test('requires the end time to be after the start even if review is opened directly', async () => {
  await openWizard();
  const start = screen.getByLabelText('Window Start Time');
  const end = screen.getByLabelText('Window End Time');
  expect(end).toHaveAttribute('min', '2027-01-01T10:00');
  for (const value of ['2027-01-01T09:59', '2027-01-01T10:00']) {
    fireEvent.change(end, { target: { value } });
    expect(screen.getByRole('alert')).toHaveTextContent('Window end time must be after the start time.');
    expect(screen.getByRole('button', { name: 'Proceed to Resources' })).toBeDisabled();
  }
  openReview();
  fireEvent.click(screen.getByRole('button', { name: 'Create Work Order' }));
  expect(screen.getByText(/Enter valid maintenance window times in Scope/)).toBeInTheDocument();
  expect(createProject).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: /Scope & Timeline Title/ }));
  fireEvent.change(screen.getByLabelText('Window End Time'), { target: { value: '2027-01-01T11:00' } });
  expect(screen.queryByText(/Enter valid maintenance window times in Scope/)).not.toBeInTheDocument();
});

test('accepts a later end on the next day and revalidates if the start changes', async () => {
  await openWizard();
  const start = screen.getByLabelText('Window Start Time');
  const end = screen.getByLabelText('Window End Time');
  fireEvent.change(end, { target: { value: '2027-01-02T00:00' } });
  expect(screen.getByRole('button', { name: 'Proceed to Resources' })).toBeEnabled();
  fireEvent.change(start, { target: { value: '2027-01-02T00:01' } });
  expect(screen.getByRole('button', { name: 'Proceed to Resources' })).toBeDisabled();
  expect(end).toHaveAttribute('min', '2027-01-02T00:01');
});

test('requires two primary selections even when navigating directly to review', async () => {
  await openWizard();
  openReview();
  fireEvent.click(screen.getByRole('button', { name: 'Create Work Order' }));
  expect(screen.getByText(/Select exactly 2 assigned Primary Engineers in Resources/)).toBeInTheDocument();
  expect(createProject).not.toHaveBeenCalled();
});

test('submits two selected primary staff and keeps selections in sync with assignments', async () => {
  const onBack = await openWizard();
  openResources();
  fireEvent.click(screen.getAllByRole('button', { name: 'All' })[0]);
  fireEvent.click(screen.getByRole('checkbox', { name: 'First Engineer' }));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Second Engineer' }));
  expect(screen.getByRole('checkbox', { name: 'Third Engineer' })).toBeDisabled();

  fireEvent.click(screen.getByRole('button', { name: /First Engineer/ }));
  expect(screen.queryByRole('checkbox', { name: 'First Engineer' })).not.toBeInTheDocument();
  expect(screen.getByRole('checkbox', { name: 'Third Engineer' })).toBeEnabled();
  fireEvent.click(screen.getByRole('checkbox', { name: 'Third Engineer' }));
  openReview();
  fireEvent.click(screen.getByRole('button', { name: 'Create Work Order' }));

  await waitFor(() => expect(createProject).toHaveBeenCalledWith(expect.objectContaining({
    assignedStaffIds: [2, 3],
    primaryStaffIds: [2, 3],
    assignedStaffRoles: { 2: 'ENGINEER', 3: 'ENGINEER' }
  })));
  expect(onBack).toHaveBeenCalled();
});

test('clearing assigned staff also clears primary selections', async () => {
  await openWizard();
  openResources();
  fireEvent.click(screen.getAllByRole('button', { name: 'All' })[0]);
  fireEvent.click(screen.getByRole('checkbox', { name: 'First Engineer' }));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Second Engineer' }));
  fireEvent.click(screen.getAllByRole('button', { name: 'Clear' })[0]);
  fireEvent.click(screen.getAllByRole('button', { name: 'All' })[0]);
  expect(screen.getByRole('checkbox', { name: 'First Engineer' })).not.toBeChecked();
  expect(screen.getByRole('checkbox', { name: 'Second Engineer' })).not.toBeChecked();
});
