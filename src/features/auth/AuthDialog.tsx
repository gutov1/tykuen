import { useEffect, useState, type FormEvent } from 'react';
import { AppIcon } from '../../components/Icons';
import { KBR_SETTLEMENTS } from '../../constants/settlements';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';

interface AuthDialogProps {
  open: boolean;
  initialMode?: 'login' | 'register' | 'reset' | 'new-password';
  promptNotice?: string;
  onClose: () => void;
  onAuthenticated: () => void;
  onPasswordRecovered?: () => void;
}

type AuthMode = 'login' | 'register' | 'reset' | 'new-password';

function getAuthError(message: string): string {
  const normalized = message.toLocaleLowerCase('ru');
  if (normalized.includes('invalid login credentials')) return 'Неверная почта или пароль.';
  if (normalized.includes('user already registered')) {
    return 'Аккаунт с такой почтой уже существует. Войди в него.';
  }
  if (normalized.includes('password should be at least')) {
    return 'Пароль должен содержать не менее 6 символов.';
  }
  if (normalized.includes('email not confirmed')) {
    return 'Подтверждение почты включено в настройках Supabase. Отключи его для проекта Тыкуэн.';
  }
  if (normalized.includes('rate limit')) return 'Слишком много попыток. Попробуй немного позже.';
  if (normalized.includes('invalid email')) return 'Проверь формат электронной почты.';
  if (
    normalized.includes('failed to fetch') ||
    normalized.includes('network') ||
    normalized.includes('aborted') ||
    normalized.includes('timed out') ||
    normalized.includes('timeout')
  ) {
    return 'Нет связи с сервером Supabase. Проверь интернет и настройки VITE_SUPABASE_URL в .env.local.';
  }
  return 'Не удалось выполнить запрос. Проверь данные и попробуй ещё раз.';
}

export function AuthDialog({
  open,
  initialMode = 'login',
  promptNotice = '',
  onClose,
  onAuthenticated,
  onPasswordRecovered,
}: AuthDialogProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [settlement, setSettlement] = useState(KBR_SETTLEMENTS[0]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setError('');
      setNotice(promptNotice);
    }
  }, [open, initialMode, promptNotice]);

  if (!open) return null;

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode);
    setError('');
    setNotice('');
    setPassword('');
    setConfirmPassword('');
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setNotice('');

    if (!supabase) {
      setError('Сначала подключи Supabase: добавь URL проекта и anon key в файл .env.local.');
      return;
    }

    if (mode === 'reset') {
      const trimmedEmail = email.trim();
      if (!trimmedEmail) {
        setError('Укажи электронную почту, на которую зарегистрирован аккаунт.');
        return;
      }

      setBusy(true);
      try {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
          redirectTo: window.location.origin,
        });
        if (resetError) throw resetError;
        setNotice(
          'Письмо со ссылкой для восстановления пароля отправлено. Проверь входящие и папку «Спам».',
        );
      } catch (caught) {
        setError(getAuthError(caught instanceof Error ? caught.message : 'unknown'));
      } finally {
        setBusy(false);
      }
      return;
    }

    if (mode === 'new-password') {
      if (password.length < 6) {
        setError('Пароль должен содержать не менее 6 символов.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Пароли не совпадают.');
        return;
      }

      setBusy(true);
      try {
        const { error: updateError } = await supabase.auth.updateUser({ password });
        if (updateError) throw updateError;
        onPasswordRecovered?.();
        onAuthenticated();
        onClose();
      } catch (caught) {
        setError(getAuthError(caught instanceof Error ? caught.message : 'unknown'));
      } finally {
        setBusy(false);
      }
      return;
    }

    if (mode === 'register') {
      if (fullName.trim().length < 2) {
        setError('Укажи имя не короче двух символов.');
        return;
      }
      if (password.length < 6) {
        setError('Пароль должен содержать не менее 6 символов.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Пароли не совпадают.');
        return;
      }
    } else if (password.length < 6) {
      setError('Пароль должен содержать не менее 6 символов.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'register') {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim(),
              settlement,
            },
          },
        });

        if (signUpError) throw signUpError;

        if (data.session) {
          onAuthenticated();
          onClose();
        } else {
          setNotice(
            'Аккаунт создан. Если вход не выполнился автоматически, проверь настройку подтверждения email в Supabase.',
          );
          setMode('login');
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) throw signInError;
        onAuthenticated();
        onClose();
      }
    } catch (caught) {
      console.error('Ошибка авторизации:', caught);
      setError(getAuthError(caught instanceof Error ? caught.message : 'unknown'));
    } finally {
      setBusy(false);
    }
  }

  const titleByMode: Record<AuthMode, string> = {
    login: 'С возвращением!',
    register: 'Добро пожаловать',
    reset: 'Восстановление пароля',
    'new-password': 'Новый пароль',
  };

  const introByMode: Record<AuthMode, string> = {
    login: 'Войди, чтобы находить своё и общаться с соседями.',
    register: 'Создай аккаунт, чтобы размещать объявления и писать владельцам.',
    reset: 'Введи email от аккаунта — мы отправим ссылку для смены пароля.',
    'new-password': 'Придумай новый пароль длиной не менее 6 символов.',
  };

  return (
    <div
      className="auth-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <section className="auth-dialog" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <button className="auth-close" type="button" aria-label="Закрыть" onClick={onClose}>
          <AppIcon name="close" size={17} />
        </button>
        <div className="auth-mark" aria-hidden="true">
          т
        </div>
        <div className="eyebrow auth-eyebrow">СВОИ ЛЮДИ РЯДОМ</div>
        <h2 id="auth-title">{titleByMode[mode]}</h2>
        <p className="auth-intro">{introByMode[mode]}</p>

        {!isSupabaseConfigured && (
          <div className="auth-config-note" role="status">
            Авторизация подготовлена, но ещё не подключена к базе. Добавь{' '}
            <code>VITE_SUPABASE_URL</code> и <code>VITE_SUPABASE_ANON_KEY</code> в{' '}
            <code>.env.local</code>.
          </div>
        )}

        {(mode === 'login' || mode === 'register') && (
          <div className="auth-tabs" role="tablist" aria-label="Способ входа">
            <button
              className={mode === 'login' ? 'auth-tab active' : 'auth-tab'}
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => switchMode('login')}
            >
              Войти
            </button>
            <button
              className={mode === 'register' ? 'auth-tab active' : 'auth-tab'}
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => switchMode('register')}
            >
              Регистрация
            </button>
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === 'register' && (
            <>
              <label>
                Как тебя зовут?
                <input
                  autoComplete="name"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  placeholder="Имя"
                  required
                  minLength={2}
                />
              </label>
              <label>
                Твой населённый пункт
                <select
                  value={settlement}
                  onChange={(event) => setSettlement(event.target.value)}
                  required
                >
                  {KBR_SETTLEMENTS.map((place) => (
                    <option key={place} value={place}>
                      {place}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}

          {mode !== 'new-password' && (
            <label>
              Электронная почта
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                required
              />
            </label>
          )}

          {mode !== 'reset' && (
            <label>
              {mode === 'new-password' ? 'Новый пароль' : 'Пароль'}
              <input
                type="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Не менее 6 символов"
                minLength={6}
                required
              />
            </label>
          )}

          {(mode === 'register' || mode === 'new-password') && (
            <label>
              Повтори пароль
              <input
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Введи пароль ещё раз"
                minLength={6}
                required
              />
            </label>
          )}

          {mode === 'login' && (
            <div className="auth-forgot-row">
              <button className="auth-text-link" type="button" onClick={() => switchMode('reset')}>
                Забыли пароль?
              </button>
            </div>
          )}

          {mode === 'reset' && (
            <div className="auth-forgot-row">
              <button className="auth-text-link" type="button" onClick={() => switchMode('login')}>
                ← Вернуться ко входу
              </button>
            </div>
          )}

          {error && (
            <p className="auth-message error" role="alert">
              {error}
            </p>
          )}
          {notice && (
            <p className="auth-message success" role="status">
              {notice}
            </p>
          )}

          <button className="auth-submit" type="submit" disabled={busy}>
            {busy
              ? 'Подожди…'
              : mode === 'login'
                ? 'Войти в Тыкуэн'
                : mode === 'register'
                  ? 'Создать аккаунт'
                  : mode === 'reset'
                    ? 'Отправить ссылку'
                    : 'Сохранить новый пароль'}
            <span aria-hidden="true">
              <AppIcon name="arrowUpRight" size={16} />
            </span>
          </button>
        </form>
        <p className="auth-terms">
          Продолжая, ты соглашаешься использовать платформу уважительно и безопасно.
        </p>
      </section>
    </div>
  );
}
