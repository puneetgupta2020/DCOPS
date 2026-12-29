import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { vi } from 'vitest';
import Projects from './Projects';
import { getProjectImages } from '../services/api';

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ currentUser: { id: 1 }, isAdmin: false })
}));
vi.mock('../services/api', () => ({
  getProjectImages: vi.fn()
}));

test('keeps priority visible in the project table and filters by priority', async () => {
  getProjectImages.mockResolvedValue({ data: { success: true, data: [] } });
  const projects = [
    { id: 1, title: 'First project', projectCode: 'P-1', projectType: 'UPGRADE_APPLICATION', priority: 'MEDIUM', status: 'INPROCESS' },
    { id: 2, title: 'Second project', projectCode: 'P-2', projectType: 'UPGRADE_APPLICATION', priority: 'HIGH', status: 'INPROCESS' }
  ];

  await act(async () => {
    render(<Projects projects={projects} />);
  });

  const header = screen.getByRole('columnheader', { name: 'Priority' });
  const firstRow = screen.getByRole('row', { name: /First project/ });
  const priorityCell = within(firstRow).getByText('Medium').closest('td');
  expect(header).not.toHaveClass('hidden');
  expect(priorityCell).not.toHaveClass('hidden');

  fireEvent.change(screen.getByDisplayValue('All Priorities'), { target: { value: 'HIGH' } });
  expect(screen.queryByText('First project')).not.toBeInTheDocument();
  expect(screen.getByText('Second project')).toBeInTheDocument();
});

test('counts document proof separately for each assigned person in project progress', async () => {
  getProjectImages.mockResolvedValue({
    data: { success: true, data: [{ uploadedBy: 1 }, { uploadedBy: 1 }, { uploadedBy: 9 }] }
  });
  const project = {
    id: 1, title: 'Separate proof', projectCode: 'P-1', projectType: 'UPGRADE_APPLICATION',
    priority: 'MEDIUM', status: 'INPROCESS', assignedStaffIds: [1, 2],
    totalSteps: 6, completedSteps: 6
  };
  await act(async () => {
    render(<Projects projects={[project]} />);
  });
  expect(within(screen.getByRole('row', { name: /Separate proof/ })).getByText('7 / 8')).toBeInTheDocument();
});
