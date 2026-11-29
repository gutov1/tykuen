import { supabase } from '../lib/supabase';
import type { Listing, ListingImage, Profile } from '../types/marketplace';

interface RawFavoriteListingRow {
  listing_id: string;
  listings: {
    id: string;
    owner_id: string;
    kind: Listing['kind'];
    title: string;
    category: string;
    description: string;
    settlement: string;
    district: string | null;
    deal_types: Listing['deal_types'];
    price_type: Listing['price_type'];
    price: number | null;
    barter_target: string | null;
    service_terms: string | null;
    status: Listing['status'];
    sold_at: string | null;
    created_at: string;
    updated_at: string;
    listing_images?: ListingImage[] | null;
    profiles?: Profile | Profile[] | null;
  } | null;
}

function assertClient() {
  if (!supabase) {
    throw new Error('Supabase не настроен. Заполните .env.local.');
  }
  return supabase;
}

export async function fetchFavoriteIds(userId: string): Promise<string[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('favorites')
    .select('listing_id')
    .eq('user_id', userId);

  if (error) throw error;
  return (data ?? []).map((row) => String(row.listing_id));
}

export async function fetchFavoriteListings(userId: string): Promise<Listing[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('favorites')
    .select(
      `
      listing_id,
      listings!favorites_listing_id_fkey (
        id, owner_id, kind, title, category, description, settlement, district,
        deal_types, price_type, price, barter_target, service_terms, status, sold_at,
        created_at, updated_at,
        listing_images (id, listing_id, storage_path, public_url, position, created_at),
        profiles!listings_owner_id_fkey (id, full_name, settlement, created_at, updated_at)
      )
    `,
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;

  const rows = (data as unknown as RawFavoriteListingRow[] | null) ?? [];
  const listings: Listing[] = [];

  for (const row of rows) {
    const l = row.listings;
    if (!l) continue;
    const owner = Array.isArray(l.profiles) ? (l.profiles[0] ?? null) : (l.profiles ?? null);
    listings.push({
      id: l.id,
      owner_id: l.owner_id,
      kind: l.kind,
      title: l.title,
      category: l.category,
      description: l.description,
      settlement: l.settlement,
      district: l.district,
      deal_types: l.deal_types,
      price_type: l.price_type,
      price: l.price,
      barter_target: l.barter_target,
      service_terms: l.service_terms,
      status: l.status,
      sold_at: l.sold_at,
      created_at: l.created_at,
      updated_at: l.updated_at,
      images: [...(l.listing_images ?? [])].sort((a, b) => a.position - b.position),
      owner,
    });
  }

  return listings;
}

export async function addFavorite(userId: string, listingId: string): Promise<void> {
  const client = assertClient();
  const { error } = await client
    .from('favorites')
    .insert({ user_id: userId, listing_id: listingId });

  // Код 23505 означает, что объявление уже в избранном — повторная вставка не является ошибкой.
  if (error && error.code !== '23505') {
    throw error;
  }
}

export async function removeFavorite(userId: string, listingId: string): Promise<void> {
  const client = assertClient();
  const { error } = await client
    .from('favorites')
    .delete()
    .eq('user_id', userId)
    .eq('listing_id', listingId);

  if (error) throw error;
}
