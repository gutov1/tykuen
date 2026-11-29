import { supabase } from '../lib/supabase';
import type { ReportReason } from '../types/marketplace';

function assertClient() {
  if (!supabase) {
    throw new Error('Supabase не настроен. Заполните .env.local.');
  }
  return supabase;
}

export async function hasUserReported(reporterId: string, listingId: string): Promise<boolean> {
  if (!supabase) return false;
  const { data, error } = await supabase
    .from('reports')
    .select('id')
    .eq('reporter_id', reporterId)
    .eq('listing_id', listingId)
    .maybeSingle();

  if (error) throw error;
  return Boolean(data);
}

export async function submitReport(
  reporterId: string,
  listingId: string,
  reason: ReportReason,
  comment: string | null,
): Promise<void> {
  const client = assertClient();
  const { error } = await client.from('reports').insert({
    reporter_id: reporterId,
    listing_id: listingId,
    reason,
    comment: comment?.trim() || null,
  });

  if (error) throw error;
}
