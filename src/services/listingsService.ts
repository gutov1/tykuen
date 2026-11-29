import {
  MAX_ACTIVE_LISTINGS,
  MAX_DAILY_LISTINGS,
  MAX_IMAGES_PER_LISTING,
} from '../constants/categories';
import { ALL_KBR_SETTLEMENTS } from '../constants/settlements';
import type { ProcessedImage } from '../lib/imageProcessor';
import { supabase } from '../lib/supabase';
import type {
  Listing,
  ListingFilters,
  ListingImage,
  ListingPayload,
  ListingStatus,
  Profile,
  PublishQuota,
} from '../types/marketplace';

const STORAGE_BUCKET = 'listing-images';
const DAY_MS = 24 * 60 * 60 * 1000;

export interface EditablePhotoItem {
  key: string;
  existing?: ListingImage;
  added?: ProcessedImage;
}

interface RawListingRow {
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
}

function assertClient() {
  if (!supabase) {
    throw new Error('Supabase не настроен. Заполните .env.local.');
  }
  return supabase;
}

function normalizeListingRow(row: RawListingRow): Listing {
  const images = [...(row.listing_images ?? [])].sort((a, b) => a.position - b.position);
  const ownerRaw = Array.isArray(row.profiles) ? (row.profiles[0] ?? null) : (row.profiles ?? null);

  return {
    id: row.id,
    owner_id: row.owner_id,
    kind: row.kind,
    title: row.title,
    category: row.category,
    description: row.description,
    settlement: row.settlement,
    district: row.district,
    deal_types: row.deal_types,
    price_type: row.price_type,
    price: row.price,
    barter_target: row.barter_target,
    service_terms: row.service_terms,
    status: row.status,
    sold_at: row.sold_at,
    created_at: row.created_at,
    updated_at: row.updated_at,
    images,
    owner: ownerRaw,
  };
}

const LISTING_SELECT = `
  id, owner_id, kind, title, category, description, settlement, district,
  deal_types, price_type, price, barter_target, service_terms, status, sold_at,
  created_at, updated_at,
  listing_images (id, listing_id, storage_path, public_url, position, created_at),
  profiles!listings_owner_id_fkey (id, full_name, settlement, created_at, updated_at)
`;

export async function fetchActiveListings(preferredSettlement?: string | null): Promise<Listing[]> {
  if (!supabase) return [];

  const { data, error } = await supabase
    .from('listings')
    .select(LISTING_SELECT)
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(120);

  if (error) throw error;
  const rows = ((data as RawListingRow[] | null) ?? []).map(normalizeListingRow);

  if (preferredSettlement && preferredSettlement !== ALL_KBR_SETTLEMENTS) {
    // Объявления населённого пункта пользователя показываем первыми, сохраняя порядок свежести.
    return [...rows].sort((a, b) => {
      const aMatch = a.settlement === preferredSettlement ? 0 : 1;
      const bMatch = b.settlement === preferredSettlement ? 0 : 1;
      if (aMatch !== bMatch) return aMatch - bMatch;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }

  return rows;
}

export async function fetchListingById(listingId: string): Promise<Listing | null> {
  if (!supabase) return null;

  const { data, error } = await supabase
    .from('listings')
    .select(LISTING_SELECT)
    .eq('id', listingId)
    .maybeSingle();

  if (error) throw error;
  return data ? normalizeListingRow(data as RawListingRow) : null;
}

export async function fetchUserListings(
  userId: string,
  status?: ListingStatus,
): Promise<Listing[]> {
  if (!supabase) return [];

  let query = supabase
    .from('listings')
    .select(LISTING_SELECT)
    .eq('owner_id', userId)
    .order('created_at', { ascending: false });

  if (status) {
    query = query.eq('status', status);
  }

  const { data, error } = await query;
  if (error) throw error;
  return ((data as RawListingRow[] | null) ?? []).map(normalizeListingRow);
}

export async function fetchPublishQuota(userId: string): Promise<PublishQuota> {
  if (!supabase) {
    return {
      canPublish: false,
      nextAvailableAt: null,
      dailyCount: 0,
      maxDailyCount: MAX_DAILY_LISTINGS,
      activeCount: 0,
      maxActiveCount: MAX_ACTIVE_LISTINGS,
    };
  }

  const sinceIso = new Date(Date.now() - DAY_MS).toISOString();

  const [logRes, activeRes] = await Promise.all([
    supabase
      .from('listing_creation_log')
      .select('created_at')
      .eq('user_id', userId)
      .gte('created_at', sinceIso)
      .order('created_at', { ascending: true }),
    supabase
      .from('listings')
      .select('id', { count: 'exact', head: true })
      .eq('owner_id', userId)
      .eq('status', 'active'),
  ]);

  if (logRes.error) throw logRes.error;
  if (activeRes.error) throw activeRes.error;

  const logRows = logRes.data ?? [];
  const dailyCount = logRows.length;
  const activeCount = activeRes.count ?? 0;
  const oldestInWindow = logRows[0]?.created_at ?? null;
  const nextAvailableAt =
    dailyCount >= MAX_DAILY_LISTINGS && oldestInWindow
      ? new Date(new Date(oldestInWindow).getTime() + DAY_MS).toISOString()
      : null;

  return {
    canPublish: dailyCount < MAX_DAILY_LISTINGS && activeCount < MAX_ACTIVE_LISTINGS,
    nextAvailableAt,
    dailyCount,
    maxDailyCount: MAX_DAILY_LISTINGS,
    activeCount,
    maxActiveCount: MAX_ACTIVE_LISTINGS,
  };
}

async function uploadPhotoBatch(
  ownerId: string,
  listingId: string,
  files: ProcessedImage[],
): Promise<{ storage_path: string; public_url: string }[]> {
  const client = assertClient();
  const uploaded: { storage_path: string; public_url: string }[] = [];

  try {
    for (const file of files) {
      const fileName = `${crypto.randomUUID()}.${file.extension}`;
      const storagePath = `${ownerId}/${listingId}/${fileName}`;
      const { error: uploadError } = await client.storage
        .from(STORAGE_BUCKET)
        .upload(storagePath, file.blob, {
          contentType: file.mimeType,
          cacheControl: '31536000',
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { data: urlData } = client.storage.from(STORAGE_BUCKET).getPublicUrl(storagePath);
      uploaded.push({
        storage_path: storagePath,
        public_url: urlData.publicUrl,
      });
    }
    return uploaded;
  } catch (error) {
    if (uploaded.length > 0) {
      await client.storage.from(STORAGE_BUCKET).remove(uploaded.map((item) => item.storage_path));
    }
    throw error;
  }
}

export async function createListing(
  ownerId: string,
  payload: ListingPayload,
  photos: ProcessedImage[],
): Promise<Listing> {
  const client = assertClient();
  if (photos.length > MAX_IMAGES_PER_LISTING) {
    throw new Error(`Можно прикрепить не более ${MAX_IMAGES_PER_LISTING} фотографий.`);
  }

  const listingId = crypto.randomUUID();
  const uploadedPhotos =
    photos.length > 0 ? await uploadPhotoBatch(ownerId, listingId, photos) : [];

  try {
    const { error: insertError } = await client.from('listings').insert({
      id: listingId,
      owner_id: ownerId,
      kind: payload.kind,
      title: payload.title.trim(),
      category: payload.category,
      description: payload.description.trim(),
      settlement: payload.settlement,
      district: payload.district?.trim() || null,
      deal_types: payload.deal_types,
      price_type: payload.price_type,
      price: payload.price_type === 'fixed' ? payload.price : null,
      barter_target: payload.deal_types.includes('barter')
        ? payload.barter_target?.trim() || null
        : null,
      service_terms: payload.kind === 'service' ? payload.service_terms?.trim() || null : null,
      status: 'active',
    });

    if (insertError) throw insertError;

    if (uploadedPhotos.length > 0) {
      const imageRows = uploadedPhotos.map((photo, index) => ({
        listing_id: listingId,
        storage_path: photo.storage_path,
        public_url: photo.public_url,
        position: index,
      }));
      const { error: imagesError } = await client.from('listing_images').insert(imageRows);
      if (imagesError) throw imagesError;
    }

    const created = await fetchListingById(listingId);
    if (!created) {
      throw new Error('Объявление создано, но не удалось загрузить обновлённые данные.');
    }
    return created;
  } catch (error) {
    if (uploadedPhotos.length > 0) {
      await client.storage
        .from(STORAGE_BUCKET)
        .remove(uploadedPhotos.map((item) => item.storage_path));
    }
    throw error;
  }
}

export async function updateListing(
  ownerId: string,
  existingListing: Listing,
  payload: ListingPayload,
  orderedPhotos: EditablePhotoItem[],
): Promise<Listing> {
  const client = assertClient();
  if (orderedPhotos.length > MAX_IMAGES_PER_LISTING) {
    throw new Error(`Можно прикрепить не более ${MAX_IMAGES_PER_LISTING} фотографий.`);
  }

  const newFiles = orderedPhotos
    .map((item) => item.added)
    .filter((file): file is ProcessedImage => Boolean(file));

  const uploadedBatch =
    newFiles.length > 0 ? await uploadPhotoBatch(ownerId, existingListing.id, newFiles) : [];

  try {
    const { error: updateError } = await client
      .from('listings')
      .update({
        kind: payload.kind,
        title: payload.title.trim(),
        category: payload.category,
        description: payload.description.trim(),
        settlement: payload.settlement,
        district: payload.district?.trim() || null,
        deal_types: payload.deal_types,
        price_type: payload.price_type,
        price: payload.price_type === 'fixed' ? payload.price : null,
        barter_target: payload.deal_types.includes('barter')
          ? payload.barter_target?.trim() || null
          : null,
        service_terms: payload.kind === 'service' ? payload.service_terms?.trim() || null : null,
      })
      .eq('id', existingListing.id)
      .eq('owner_id', ownerId);

    if (updateError) throw updateError;

    const retainedIds = new Set(
      orderedPhotos.map((item) => item.existing?.id).filter((id): id is string => Boolean(id)),
    );
    const removedImages = existingListing.images.filter((img) => !retainedIds.has(img.id));

    if (removedImages.length > 0) {
      const { error: deleteImagesError } = await client
        .from('listing_images')
        .delete()
        .in(
          'id',
          removedImages.map((img) => img.id),
        );
      if (deleteImagesError) throw deleteImagesError;

      await client.storage
        .from(STORAGE_BUCKET)
        .remove(removedImages.map((img) => img.storage_path));
    }

    let uploadCursor = 0;
    const toInsert: {
      listing_id: string;
      storage_path: string;
      public_url: string;
      position: number;
    }[] = [];

    for (let position = 0; position < orderedPhotos.length; position += 1) {
      const item = orderedPhotos[position];
      if (item.existing) {
        if (item.existing.position !== position) {
          const { error: reorderError } = await client
            .from('listing_images')
            .update({ position })
            .eq('id', item.existing.id);
          if (reorderError) throw reorderError;
        }
      } else if (item.added) {
        const uploaded = uploadedBatch[uploadCursor];
        uploadCursor += 1;
        if (uploaded) {
          toInsert.push({
            listing_id: existingListing.id,
            storage_path: uploaded.storage_path,
            public_url: uploaded.public_url,
            position,
          });
        }
      }
    }

    if (toInsert.length > 0) {
      const { error: insertImagesError } = await client.from('listing_images').insert(toInsert);
      if (insertImagesError) throw insertImagesError;
    }

    const updated = await fetchListingById(existingListing.id);
    if (!updated) {
      throw new Error('Не удалось загрузить обновлённое объявление.');
    }
    return updated;
  } catch (error) {
    if (uploadedBatch.length > 0) {
      await client.storage
        .from(STORAGE_BUCKET)
        .remove(uploadedBatch.map((item) => item.storage_path));
    }
    throw error;
  }
}

export async function markListingAsSold(ownerId: string, listingId: string): Promise<void> {
  const client = assertClient();
  const { error } = await client
    .from('listings')
    .update({ status: 'sold' })
    .eq('id', listingId)
    .eq('owner_id', ownerId);

  if (error) throw error;
}

export async function deleteListing(ownerId: string, listing: Listing): Promise<void> {
  const client = assertClient();
  const paths = listing.images.map((img) => img.storage_path).filter(Boolean);
  if (paths.length > 0) {
    await client.storage.from(STORAGE_BUCKET).remove(paths);
  }

  const { error } = await client
    .from('listings')
    .delete()
    .eq('id', listing.id)
    .eq('owner_id', ownerId);

  if (error) throw error;
}

/** Локальная фильтрация объявлений по тексту, разделу, категории, городу, сделке и цене. */
export function filterListings(listings: Listing[], filters: ListingFilters): Listing[] {
  const normalizedQuery = filters.query.trim().toLocaleLowerCase('ru');
  const minPriceNum = filters.minPrice.trim() ? Number(filters.minPrice) : null;
  const maxPriceNum = filters.maxPrice.trim() ? Number(filters.maxPrice) : null;
  const hasMin = minPriceNum !== null && !Number.isNaN(minPriceNum);
  const hasMax = maxPriceNum !== null && !Number.isNaN(maxPriceNum);

  return listings.filter((listing) => {
    if (filters.kind !== 'all' && listing.kind !== filters.kind) {
      return false;
    }

    if (filters.category !== 'Все' && listing.category !== filters.category) {
      return false;
    }

    if (filters.settlement !== ALL_KBR_SETTLEMENTS && listing.settlement !== filters.settlement) {
      return false;
    }

    if (filters.dealType !== 'all' && !listing.deal_types.includes(filters.dealType)) {
      return false;
    }

    if (hasMin || hasMax) {
      const effectivePrice = listing.price_type === 'free' ? 0 : listing.price;
      if (effectivePrice === null) return false;
      if (hasMin && effectivePrice < minPriceNum) return false;
      if (hasMax && effectivePrice > maxPriceNum) return false;
    }

    if (normalizedQuery) {
      const searchableFields = [
        listing.title,
        listing.description,
        listing.category,
        listing.settlement,
        listing.district ?? '',
        listing.barter_target ?? '',
        listing.service_terms ?? '',
      ];
      const matchesQuery = searchableFields.some((value) =>
        value.toLocaleLowerCase('ru').includes(normalizedQuery),
      );
      if (!matchesQuery) return false;
    }

    return true;
  });
}
