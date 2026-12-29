import { fireEvent, render, screen, within } from '@testing-library/react';
import { vi } from 'vitest';
import Dashboard from './Dashboard';
import { getCategories } from '../services/api';

vi.mock('../services/api', () => ({ getCategories: vi.fn() }));

beforeEach(() => {
  getCategories.mockResolvedValue({ data: { success: true, data: [] } });
});

test('admin review notification updates with ready projects and opens the selected project', async () => {
  const onSelectProject = vi.fn();
  const projects = [
    { id: 1, title: 'Ready project', projectCode: 'P-1', readyForApproval: true },
    { id: 2, title: 'Waiting project', projectCode: 'P-2', readyForApproval: false }
  ];
  const props = { isAdmin: true, onSelectProject, onFilterType: vi.fn(), onOpenNewProject: vi.fn() };
  const { rerender } = render(<Dashboard {...props} projects={projects} />);
  await screen.findByText('No project categories have been configured yet.');
  const queue = screen.getByRole('region', { name: 'Projects awaiting approval' });
  expect(within(queue).getByText('1 ready for review')).toBeInTheDocument();
  expect(within(queue).queryByText('Waiting project')).not.toBeInTheDocument();
  fireEvent.click(within(queue).getByRole('button', { name: 'Review project' }));
  expect(onSelectProject).toHaveBeenCalledWith(1);
  rerender(<Dashboard {...props} projects={projects.map(project => ({ ...project, readyForApproval: false }))} />);
  expect(within(queue).getByText('0 ready for review')).toBeInTheDocument();
  expect(within(queue).getByText('No projects are currently ready for approval.')).toBeInTheDocument();
});

test('review queue is only visible to admins and reports refresh failures', async () => {
  const { rerender } = render(<Dashboard isAdmin={false} projects={[{ id: 1, readyForApproval: true }]} />);
  await screen.findByText('No project categories have been configured yet.');
  expect(screen.queryByRole('region', { name: 'Projects awaiting approval' })).not.toBeInTheDocument();
  rerender(<Dashboard isAdmin projects={[]} projectRefreshError="Unable to refresh project notifications." />);
  expect(screen.getByRole('alert')).toHaveTextContent('Unable to refresh project notifications.');
});
