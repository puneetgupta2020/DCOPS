import { fireEvent, render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import Navbar from './Navbar';
import { useAuth } from '../context/AuthContext';

vi.mock('../context/AuthContext', () => ({ useAuth: vi.fn() }));
vi.mock('../context/ThemeContext', () => ({
  useTheme: () => ({ isDark: true, toggleTheme: vi.fn() })
}));

test('admin notification displays the review count and opens the review queue', () => {
  useAuth.mockReturnValue({ isAdmin: true, currentUser: {}, logout: vi.fn() });
  const onOpenReviews = vi.fn();
  const { rerender } = render(<Navbar reviewCount={2} onOpenReviews={onOpenReviews} />);
  fireEvent.click(screen.getByRole('button', { name: 'Projects awaiting approval: 2' }));
  expect(onOpenReviews).toHaveBeenCalledTimes(1);
  rerender(<Navbar reviewCount={1} onOpenReviews={onOpenReviews} />);
  expect(screen.getByRole('button', { name: 'Projects awaiting approval: 1' })).toBeInTheDocument();
  useAuth.mockReturnValue({ isAdmin: false, currentUser: {}, logout: vi.fn() });
  rerender(<Navbar reviewCount={1} onOpenReviews={onOpenReviews} />);
  expect(screen.queryByRole('button', { name: /Projects awaiting approval/ })).not.toBeInTheDocument();
});
