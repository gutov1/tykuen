import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Listing } from '../types/marketplace';
import { FeedFilters } from './FeedFilters';
import { ListingCard } from './ListingCard';
import { ALL_KBR_SETTLEMENTS } from '../constants/settlements';

afterEach(cleanup);

const SAMPLE_LISTING: Listing = {
  id: 'listing-1',
  owner_id: 'user-1',
  kind: 'product',
  title: 'Горный велосипед',
  category: 'Спорт',
  description: 'Отличное состояние, катался один сезон',
  settlement: 'Нальчик',
  district: 'Центр',
  deal_types: ['sell', 'barter'],
  price_type: 'fixed',
  price: 18000,
  barter_target: 'Электросамокат',
  service_terms: null,
  status: 'active',
  sold_at: null,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  images: [],
  owner: null,
};

describe('ListingCard and FeedFilters icons', () => {
  it('renders symmetric SVG heart and category medallion without emojis', () => {
    const { container } = render(
      <ListingCard
        listing={SAMPLE_LISTING}
        isFavorite={false}
        onOpen={vi.fn()}
        onToggleFavorite={vi.fn()}
      />,
    );

    const favButton = screen.getByRole('button', {
      name: /Добавить в избранное: Горный велосипед/i,
    });
    const heartSvg = favButton.querySelector('svg');
    expect(heartSvg).not.toBeNull();
    expect(heartSvg).toHaveAttribute('viewBox', '0 0 24 24');
    expect(favButton.textContent).toBe('');

    const medallion = container.querySelector('.listing-icon-medallion svg');
    expect(medallion).not.toBeNull();
    expect(container.textContent).not.toMatch(/[\u{1F300}-\u{1FAFF}]/u);
  });

  it('renders category filter chips with vector icons and no emojis', () => {
    const { container } = render(
      <FeedFilters
        filters={{
          query: '',
          kind: 'all',
          category: 'Все',
          settlement: ALL_KBR_SETTLEMENTS,
          dealType: 'all',
          minPrice: '',
          maxPrice: '',
        }}
        totalFound={3}
        onChange={vi.fn()}
        onReset={vi.fn()}
      />,
    );

    const categoryButtons = container.querySelectorAll('.category-chip');
    expect(categoryButtons.length).toBeGreaterThan(10);
    categoryButtons.forEach((button) => {
      expect(button.querySelector('.category-chip-icon svg')).not.toBeNull();
    });
    expect(container.textContent).not.toMatch(/[\u{1F300}-\u{1FAFF}]/u);
  });
});
