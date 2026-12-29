import { fireEvent, render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import Navbar from '../components/Navbar';
import { ThemeProvider } from './ThemeContext';

vi.mock('./AuthContext', () => ({
  useAuth: () => ({ currentUser: null, isAdmin: false, logout: vi.fn() })
}));

describe('theme switching', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    document.documentElement.classList.remove('dark', 'light');
  });

  test('switches themes and saves the selection', () => {
    render(<ThemeProvider><Navbar /></ThemeProvider>);

    expect(document.documentElement).toHaveClass('dark');
    fireEvent.click(screen.getByRole('button', { name: 'Switch to light mode' }));
    expect(document.documentElement).toHaveClass('light');
    expect(document.documentElement).not.toHaveClass('dark');
    expect(localStorage.setItem).toHaveBeenLastCalledWith('dc_theme', 'light');

    fireEvent.click(screen.getByRole('button', { name: 'Switch to dark mode' }));
    expect(document.documentElement).toHaveClass('dark');
    expect(document.documentElement).not.toHaveClass('light');
    expect(localStorage.setItem).toHaveBeenLastCalledWith('dc_theme', 'dark');
  });

  test('restores a saved light preference', () => {
    localStorage.getItem.mockReturnValue('light');
    render(<ThemeProvider><Navbar /></ThemeProvider>);

    expect(document.documentElement).toHaveClass('light');
    expect(screen.getByRole('button', { name: 'Switch to dark mode' })).toBeEnabled();
    expect(localStorage.setItem).toHaveBeenLastCalledWith('dc_theme', 'light');
  });
});
