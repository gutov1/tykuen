import { supabase } from '../lib/supabase';
import type { Profile } from '../types/marketplace';

const STORAGE_BUCKET = 'listing-images';

function assertClient() {
  if (!supabase) {
    throw new Error('Supabase не настроен. Заполните .env.local.');
  }
  return supabase;
}

export async function fetchProfile(userId: string): Promise<Profile | null> {
  const client = assertClient();
  const { data, error } = await client
    .from('profiles')
    .select('id, full_name, settlement, created_at, updated_at')
    .eq('id', userId)
    .maybeSingle();

  if (error) throw error;
  return (data as Profile | null) ?? null;
}

export async function updateProfile(
  userId: string,
  updates: { full_name: string; settlement: string },
): Promise<Profile> {
  const client = assertClient();
  const trimmedName = updates.full_name.trim();
  const trimmedSettlement = updates.settlement.trim();

  const { data, error } = await client
    .from('profiles')
    .update({
      full_name: trimmedName,
      settlement: trimmedSettlement,
    })
    .eq('id', userId)
    .select('id, full_name, settlement, created_at, updated_at')
    .single();

  if (error) throw error;

  const { error: authError } = await client.auth.updateUser({
    data: {
      full_name: trimmedName,
      settlement: trimmedSettlement,
    },
  });
  if (authError) {
    console.warn(
      'Профиль обновлён в БД, но не удалось обновить метаданные Auth:',
      authError.message,
    );
  }

  return data as Profile;
}

export async function updateUserEmail(email: string): Promise<void> {
  const client = assertClient();
  const { error } = await client.auth.updateUser({ email: email.trim() });
  if (error) throw error;
}

export async function updateUserPassword(password: string): Promise<void> {
  const client = assertClient();
  const { error } = await client.auth.updateUser({ password });
  if (error) throw error;
}

/** Удаляет загруженные файлы пользователя в Storage и затем удаляет аккаунт через RPC. */
export async function deleteOwnAccount(userId: string): Promise<void> {
  const client = assertClient();

  try {
    const { data: folders } = await client.storage
      .from(STORAGE_BUCKET)
      .list(userId, { limit: 100 });
    if (folders && folders.length > 0) {
      const pathsToRemove: string[] = [];
      for (const entry of folders) {
        if (entry.id) {
          pathsToRemove.push(`${userId}/${entry.name}`);
        } else {
          const { data: nested } = await client.storage
            .from(STORAGE_BUCKET)
            .list(`${userId}/${entry.name}`, { limit: 100 });
          if (nested) {
            for (const file of nested) {
              if (file.name) {
                pathsToRemove.push(`${userId}/${entry.name}/${file.name}`);
              }
            }
          }
        }
      }
      if (pathsToRemove.length > 0) {
        await client.storage.from(STORAGE_BUCKET).remove(pathsToRemove);
      }
    }
  } catch (cleanupError) {
    console.warn('Не удалось очистить файлы в Storage перед удалением аккаунта:', cleanupError);
  }

  const { error } = await client.rpc('delete_own_account');
  if (error) throw error;

  await client.auth.signOut();
}
