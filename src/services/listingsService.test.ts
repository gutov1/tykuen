import { describe, expect, it } from 'vitest';
import { ALL_KBR_SETTLEMENTS } from '../constants/settlements';
import type { Listing, ListingFilters } from '../types/marketplace';
import { filterListings } from './listingsService';

const BASE_FILTERS: ListingFilters = {
  query: '',
  kind: 'all',
  category: 'Все',
  settlement: ALL_KBR_SETTLEMENTS,
  dealType: 'all',
  minPrice: '',
  maxPrice: '',
};

const SAMPLE_LISTINGS: Listing[] = [
  {
    id: '1',
    owner_id: 'u1',
    kind: 'product',
    title: 'Велосипед горный',
    category: 'Спорт',
    description: 'Отличный велосипед для прогулок по парку в Нальчике',
    settlement: 'Нальчик',
    district: 'Центр',
    deal_types: ['sell', 'barter'],
    price_type: 'fixed',
    price: 15000,
    barter_target: 'Самокат',
    service_terms: null,
    status: 'active',
    sold_at: null,
    created_at: '2026-11-29T10:00:00Z',
    updated_at: '2026-11-29T10:00:00Z',
    images: [],
    owner: null,
  },
  {
    id: '2',
    owner_id: 'u2',
    kind: 'service',
    title: 'Репетитор по английскому',
    category: 'Репетиторство и обучение',
    description: 'Готовлю к экзаменам и разговорной практике',
    settlement: 'Баксан',
    district: null,
    deal_types: ['sell'],
    price_type: 'fixed',
    price: 700,
    barter_target: null,
    service_terms: 'За час работы',
    status: 'active',
    sold_at: null,
    created_at: '2026-11-29T09:00:00Z',
    updated_at: '2026-11-29T09:00:00Z',
    images: [],
    owner: null,
  },
  {
    id: '3',
    owner_id: 'u3',
    kind: 'product',
    title: 'Деревянный стул',
    category: 'Мебель',
    description: 'Крепкий стул, отдаю за самовывоз',
    settlement: 'Чегем',
    district: null,
    deal_types: ['free'],
    price_type: 'free',
    price: null,
    barter_target: null,
    service_terms: null,
    status: 'active',
    sold_at: null,
    created_at: '2026-11-29T08:00:00Z',
    updated_at: '2026-11-29T08:00:00Z',
    images: [],
    owner: null,
  },
];

describe('filterListings', () => {
  it('searches across title, description, and category for goods and services', () => {
    expect(filterListings(SAMPLE_LISTINGS, { ...BASE_FILTERS, query: 'репетитор' })).toHaveLength(
      1,
    );
    expect(filterListings(SAMPLE_LISTINGS, { ...BASE_FILTERS, query: 'парку' })).toHaveLength(1);
    expect(filterListings(SAMPLE_LISTINGS, { ...BASE_FILTERS, query: 'Мебель' })).toHaveLength(1);
  });

  it('filters by kind, settlement, dealType, and price bounds', () => {
    expect(filterListings(SAMPLE_LISTINGS, { ...BASE_FILTERS, kind: 'service' })).toHaveLength(1);
    expect(filterListings(SAMPLE_LISTINGS, { ...BASE_FILTERS, settlement: 'Чегем' })).toHaveLength(
      1,
    );
    expect(filterListings(SAMPLE_LISTINGS, { ...BASE_FILTERS, dealType: 'barter' })).toHaveLength(
      1,
    );
    expect(
      filterListings(SAMPLE_LISTINGS, { ...BASE_FILTERS, minPrice: '1000', maxPrice: '20000' }),
    ).toHaveLength(1);
  });
});
