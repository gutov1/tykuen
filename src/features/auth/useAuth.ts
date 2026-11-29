import { useCallback, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '../../lib/supabase';
import { fetchProfile } from '../../services/profilesService';
import type { Profile } from '../../types/marketplace';

interface AuthState {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  isPasswordRecovery: boolean;
}

const SESSION_BOOT_TIMEOUT_MS = 2000;

function hasCachedSessionOrRecoveryUrl(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (
      window.location.hash.includes('access_token=') ||
      window.location.search.includes('code=') ||
      window.location.hash.includes('type=recovery')
    ) {
      return true;
    }
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith('sb-') && key.endsWith('-auth-token')) {
        return true;
      }
    }
  } catch {
    return false;
  }
  return false;
}

function buildFallbackProfile(user: User | null): Profile | null {
  if (!user) return null;
  const metaName = String(user.user_metadata?.full_name ?? user.email?.split('@')[0] ?? 'Сосед');
  const metaSettlement = String(user.user_metadata?.settlement ?? 'Нальчик');
  const createdAt = user.created_at ?? new Date().toISOString();

  return {
    id: user.id,
    full_name: metaName,
    settlement: metaSettlement,
    created_at: createdAt,
    updated_at: createdAt,
  };
}

export function useAuth() {
  const [state, setState] = useState<AuthState>({
    session: null,
    user: null,
    profile: null,
    loading: Boolean(supabase) && hasCachedSessionOrRecoveryUrl(),
    isPasswordRecovery: false,
  });

  const loadProfile = useCallback(async (user: User | null): Promise<Profile | null> => {
    if (!user || !supabase) return null;
    try {
      const profile = await fetchProfile(user.id);
      if (profile) return profile;
    } catch (error) {
      console.error('Не удалось загрузить профиль:', error);
    }
    return buildFallbackProfile(user);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!state.user) return;
    const profile = await loadProfile(state.user);
    setState((prev) => ({ ...prev, profile }));
  }, [loadProfile, state.user]);

  const clearPasswordRecovery = useCallback(() => {
    setState((prev) => ({ ...prev, isPasswordRecovery: false }));
  }, []);

  useEffect(() => {
    if (!supabase) return;

    let active = true;

    const timeoutPromise = new Promise<{ data: { session: Session | null }; error: Error }>(
      (resolve) => {
        setTimeout(() => {
          resolve({
            data: { session: null },
            error: new Error('Превышено время ожидания ответа авторизации'),
          });
        }, SESSION_BOOT_TIMEOUT_MS);
      },
    );

    Promise.race([supabase.auth.getSession(), timeoutPromise])
      .then(({ data, error }) => {
        if (!active) return;
        if (error) console.error('Не удалось восстановить сессию', error.message);

        const user = data.session?.user ?? null;
        // Сразу разблокируем интерфейс, не дожидаясь сетевого запроса к таблице profiles.
        setState((prev) => ({
          ...prev,
          session: data.session,
          user,
          profile: buildFallbackProfile(user),
          loading: false,
        }));

        if (user) {
          void loadProfile(user).then((profile) => {
            if (!active) return;
            setState((prev) => ({ ...prev, profile }));
          });
        }
      })
      .catch((error) => {
        if (!active) return;
        console.error('Ошибка инициализации сессии:', error);
        setState((prev) => ({ ...prev, loading: false }));
      });

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      const user = session?.user ?? null;
      setState((prev) => ({
        ...prev,
        session,
        user,
        profile: user
          ? prev.profile?.id === user.id
            ? prev.profile
            : buildFallbackProfile(user)
          : null,
        loading: false,
        isPasswordRecovery: event === 'PASSWORD_RECOVERY' ? true : prev.isPasswordRecovery,
      }));

      if (user) {
        void loadProfile(user).then((profile) => {
          if (!active) return;
          setState((prev) => ({ ...prev, profile }));
        });
      }
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, [loadProfile]);

  return {
    ...state,
    refreshProfile,
    clearPasswordRecovery,
  };
}
