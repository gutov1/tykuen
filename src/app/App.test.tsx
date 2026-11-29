import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from './App';

vi.mock('../features/auth/useAuth', () => ({
  useAuth: () => ({
    session: null,
    user: null,
    profile: null,
    loading: false,
    isPasswordRecovery: false,
    refreshProfile: vi.fn(),
    clearPasswordRecovery: vi.fn(),
  }),
}));

vi.mock('../lib/supabase', () => ({
  isSupabaseConfigured: false,
  supabase: null,
}));

afterEach(cleanup);

describe('App', () => {
  it('renders the Тыкуэн homepage', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: /Своё рядом/i })).toBeInTheDocument();
    expect(screen.getByRole('searchbox', { name: /Поиск/i })).toBeInTheDocument();
  });

  it('opens the sign-in, registration and password recovery dialog', () => {
    render(<App />);

    const loginButtons = screen.getAllByRole('button', { name: /Войти/i });
    fireEvent.click(loginButtons[0]);

    expect(screen.getByRole('dialog', { name: /с возвращением/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /регистрация/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /регистрация/i }));
    expect(screen.getByPlaceholderText(/Введи пароль ещё раз/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Войти/i }));
    fireEvent.click(screen.getByRole('button', { name: /Забыли пароль/i }));
    expect(screen.getByRole('heading', { name: /Восстановление пароля/i })).toBeInTheDocument();
  });

  it('explains how to configure Supabase when credentials are missing', () => {
    render(<App />);
    const loginButtons = screen.getAllByRole('button', { name: /Войти/i });
    fireEvent.click(loginButtons[0]);

    expect(screen.getByRole('status')).toHaveTextContent(
      /VITE_SUPABASE_URL.*VITE_SUPABASE_ANON_KEY.*\.env\.local/i,
    );
  });
});
