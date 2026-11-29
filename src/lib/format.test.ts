import { describe, expect, it } from 'vitest';
import {
  extractErrorMessage,
  formatListingPrice,
  formatLocation,
  formatPrice,
  isSafeHttpUrl,
} from './format';

describe('format helpers', () => {
  it('formats prices in rubles with grouping', () => {
    expect(formatPrice(25000)).toMatch(/25[\s\u00a0]000 ₽/);
  });

  it('formats deal price labels accurately', () => {
    expect(
      formatListingPrice({
        kind: 'product',
        price_type: 'free',
        price: null,
        deal_types: ['free'],
      }),
    ).toBe('🎁 Бесплатно');

    expect(
      formatListingPrice({
        kind: 'product',
        price_type: 'negotiable',
        price: null,
        deal_types: ['barter'],
      }),
    ).toBe('🔄 Бартер');

    expect(
      formatListingPrice({
        kind: 'product',
        price_type: 'offer',
        price: null,
        deal_types: ['sell'],
      }),
    ).toBe('Предлагайте цену');
  });

  it('formats settlement with optional district without exact address', () => {
    expect(formatLocation('Нальчик', null)).toBe('Нальчик');
    expect(formatLocation('Нальчик', 'Центр')).toBe('Нальчик, Центр');
  });

  it('validates safe HTTP(S) URLs and rejects javascript URLs', () => {
    expect(isSafeHttpUrl('https://example.supabase.co/storage/v1/object/public/a.webp')).toBe(true);
    expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeHttpUrl('data:image/png;base64,AAA')).toBe(false);
  });

  it('maps database limit errors into Russian messages', () => {
    expect(extractErrorMessage(new Error('DAILY_LISTING_LIMIT: exceeded'), 'fallback')).toMatch(
      /5 объявлений за 24 часа/,
    );
    expect(extractErrorMessage(new Error('ACTIVE_LISTINGS_LIMIT: exceeded'), 'fallback')).toMatch(
      /50 активных объявлений/,
    );
  });
});
