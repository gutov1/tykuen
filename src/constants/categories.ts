import type { DealType, ReportReason } from '../types/marketplace';

export interface CategoryMeta {
  label: string;
  icon: string;
  tone: 'peach' | 'mint' | 'lilac' | 'yellow' | 'blue' | 'pink';
}

export const MAX_IMAGES_PER_LISTING = 5;
export const MAX_DAILY_LISTINGS = 5;
export const MAX_ACTIVE_LISTINGS = 50;

export const PRODUCT_CATEGORIES: readonly CategoryMeta[] = [
  { label: 'Одежда и обувь', icon: '🧥', tone: 'peach' },
  { label: 'Электроника', icon: '📱', tone: 'blue' },
  { label: 'Для дома', icon: '🪴', tone: 'mint' },
  { label: 'Мебель', icon: '🪑', tone: 'yellow' },
  { label: 'Авто', icon: '🚗', tone: 'blue' },
  { label: 'Мото', icon: '🏍️', tone: 'pink' },
  { label: 'Игры и приставки', icon: '🎮', tone: 'lilac' },
  { label: 'Книги', icon: '📚', tone: 'yellow' },
  { label: 'Детское', icon: '🧸', tone: 'peach' },
  { label: 'Животные и товары для животных', icon: '🐾', tone: 'mint' },
  { label: 'Спорт', icon: '🚲', tone: 'mint' },
  { label: 'Музыка и инструменты', icon: '🎸', tone: 'lilac' },
  { label: 'Красота', icon: '✨', tone: 'pink' },
  { label: 'Инструменты', icon: '🛠️', tone: 'yellow' },
  { label: 'Сад и дача', icon: '🌿', tone: 'mint' },
  { label: 'Другое', icon: '📦', tone: 'peach' },
];

export const SERVICE_CATEGORIES: readonly CategoryMeta[] = [
  { label: 'Ремонт и строительство', icon: '🔨', tone: 'yellow' },
  { label: 'Репетиторство и обучение', icon: '📖', tone: 'blue' },
  { label: 'Красота и уход', icon: '💇', tone: 'pink' },
  { label: 'Фото и видео', icon: '📷', tone: 'lilac' },
  { label: 'Автоуслуги', icon: '🔧', tone: 'blue' },
  { label: 'IT и настройка техники', icon: '💻', tone: 'mint' },
  { label: 'Перевозки и помощь', icon: '🚐', tone: 'peach' },
  { label: 'Пошив и уход за вещами', icon: '🪡', tone: 'pink' },
  { label: 'Другие услуги', icon: '✦', tone: 'mint' },
];

export const ALL_CATEGORIES: readonly CategoryMeta[] = [
  ...PRODUCT_CATEGORIES,
  ...SERVICE_CATEGORIES,
];

export const SERVICE_PAYMENT_PRESETS: readonly string[] = [
  'Фиксированная цена',
  'За час работы',
  'За услугу целиком',
  'По договорённости',
  'Оплата после выполнения',
];

export const DEAL_META: Record<DealType, { label: string; badge: string; short: string }> = {
  sell: { label: 'Продам', badge: '💰 Продам', short: 'Продам' },
  barter: { label: 'Обменяю', badge: '🔄 Обменяю', short: 'Бартер' },
  free: { label: 'Отдам бесплатно', badge: '🎁 Бесплатно', short: 'Бесплатно' },
};

export const REPORT_REASONS: readonly { value: ReportReason; label: string }[] = [
  { value: 'prohibited', label: 'Запрещённый товар или услуга' },
  { value: 'fraud', label: 'Мошенничество или обман' },
  { value: 'spam', label: 'Спам или дубликаты' },
  { value: 'wrong_info', label: 'Неправильная информация' },
  { value: 'offensive', label: 'Оскорбительный контент' },
  { value: 'other', label: 'Другое' },
];

export function getCategoryMeta(category: string): CategoryMeta {
  return (
    ALL_CATEGORIES.find((item) => item.label === category) ?? {
      label: category,
      icon: '✳',
      tone: 'mint',
    }
  );
}
