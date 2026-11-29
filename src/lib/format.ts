import { DEAL_META } from '../constants/categories';
import type { DealType, ListingSummary } from '../types/marketplace';

const MONTHS_GENITIVE = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
];

const MONTHS_SHORT = [
  'янв',
  'фев',
  'мар',
  'апр',
  'мая',
  'июн',
  'июл',
  'авг',
  'сен',
  'окт',
  'ноя',
  'дек',
];

/** Форматирует цену в рублях: 25000 -> «25 000 ₽». */
export function formatPrice(value: number): string {
  return `${new Intl.NumberFormat('ru-RU').format(Math.round(value))} ₽`;
}

/** Возвращает человекочитаемую цену или условие сделки для карточки и детальной страницы. */
export function formatListingPrice(
  listing: Pick<ListingSummary, 'price_type' | 'price' | 'deal_types' | 'kind'>,
): string {
  if (listing.deal_types.includes('free') || listing.price_type === 'free') {
    return '🎁 Бесплатно';
  }
  if (listing.price_type === 'fixed' && listing.price !== null) {
    return formatPrice(listing.price);
  }
  if (listing.price_type === 'offer') {
    return 'Предлагайте цену';
  }
  if (!listing.deal_types.includes('sell') && listing.deal_types.includes('barter')) {
    return '🔄 Бартер';
  }
  return 'Цена договорная';
}

/** Возвращает текст для бейджа способа сделки. */
export function formatDealLabel(dealType: DealType): string {
  return DEAL_META[dealType].badge;
}

/** Форматирует населённый пункт и необязательный ориентир без точного адреса. */
export function formatLocation(settlement: string, district?: string | null): string {
  const cleanDistrict = district?.trim();
  return cleanDistrict ? `${settlement}, ${cleanDistrict}` : settlement;
}

/** Форматирует дату публикации в компактном виде для ленты. */
export function formatRelativeDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';

  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startDate = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const diffDays = Math.round((startToday - startDate) / (24 * 60 * 60 * 1000));

  if (diffDays === 0) return 'Сегодня';
  if (diffDays === 1) return 'Вчера';
  return `${date.getDate()} ${MONTHS_SHORT[date.getMonth()] ?? ''}`;
}

/** Форматирует дату регистрации пользователя: «с октября 2026». */
export function formatRegistrationDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return 'Недавно';
  return `с ${MONTHS_GENITIVE[date.getMonth()] ?? ''} ${date.getFullYear()}`;
}

/** Форматирует время сообщения в чате. */
export function formatMessageTime(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  const time = date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  if (sameDay) return time;
  return `${date.getDate()} ${MONTHS_SHORT[date.getMonth()] ?? ''}, ${time}`;
}

/** Проверяет, что URL использует безопасный протокол HTTP/HTTPS. */
export function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/** Переводит технические ошибки Supabase/PostgreSQL в понятные сообщения на русском. */
export function extractErrorMessage(error: unknown, fallback: string): string {
  const message =
    typeof error === 'object' && error !== null && 'message' in error
      ? String((error as { message: unknown }).message)
      : error instanceof Error
        ? error.message
        : '';

  if (message) {
    console.error('Supabase/App error:', error);
  }

  const normalized = message.toLocaleLowerCase('ru');
  if (normalized.includes('daily_listing_limit')) {
    return 'Новое объявление можно публиковать 1 раз в 24 часа (удаление объявления не сбрасывает лимит).';
  }
  if (normalized.includes('active_listings_limit')) {
    return 'Достигнут лимит в 50 активных объявлений. Отметьте завершённые как «Продано».';
  }
  if (normalized.includes('max_listing_images')) {
    return 'К одному объявлению можно загрузить не более 5 фотографий.';
  }
  if (normalized.includes('row-level security') || normalized.includes('permission denied')) {
    return 'Недостаточно прав для выполнения этого действия. Попробуйте войти заново.';
  }
  if (normalized.includes('42p01') || normalized.includes('does not exist')) {
    return 'Таблицы базы данных ещё не созданы. Примените миграцию из supabase/migrations/.';
  }
  if (normalized.includes('duplicate key') && normalized.includes('reports')) {
    return 'Вы уже отправляли жалобу на это объявление.';
  }
  if (
    normalized.includes('failed to fetch') ||
    normalized.includes('network') ||
    normalized.includes('aborted') ||
    normalized.includes('timed out') ||
    normalized.includes('timeout')
  ) {
    return 'Нет связи с сервером Supabase. Проверь интернет и адрес VITE_SUPABASE_URL в .env.local (проект Supabase должен существовать и быть активным).';
  }

  return fallback;
}
