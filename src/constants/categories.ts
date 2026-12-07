import type { CategoryIconName } from '../components/Icons';
import type { DealType, ReportReason } from '../types/marketplace';

export interface CategoryMeta {
  label: string;
  icon: CategoryIconName;
  tone: 'peach' | 'mint' | 'lilac' | 'yellow' | 'blue' | 'pink';
}

export const MAX_IMAGES_PER_LISTING = 5;
export const MAX_DAILY_LISTINGS = 5;
export const MAX_ACTIVE_LISTINGS = 50;

export const PRODUCT_CATEGORIES: readonly CategoryMeta[] = [
  { label: 'Одежда и обувь', icon: 'apparel', tone: 'peach' },
  { label: 'Электроника', icon: 'electronics', tone: 'blue' },
  { label: 'Для дома', icon: 'home', tone: 'mint' },
  { label: 'Мебель', icon: 'furniture', tone: 'yellow' },
  { label: 'Авто', icon: 'car', tone: 'blue' },
  { label: 'Мото', icon: 'moto', tone: 'pink' },
  { label: 'Игры и приставки', icon: 'gaming', tone: 'lilac' },
  { label: 'Книги', icon: 'books', tone: 'yellow' },
  { label: 'Детское', icon: 'kids', tone: 'peach' },
  { label: 'Животные и товары для животных', icon: 'pets', tone: 'mint' },
  { label: 'Спорт', icon: 'sport', tone: 'mint' },
  { label: 'Музыка и инструменты', icon: 'music', tone: 'lilac' },
  { label: 'Красота', icon: 'beauty', tone: 'pink' },
  { label: 'Инструменты', icon: 'tools', tone: 'yellow' },
  { label: 'Сад и дача', icon: 'garden', tone: 'mint' },
  { label: 'Другое', icon: 'box', tone: 'peach' },
];

export const SERVICE_CATEGORIES: readonly CategoryMeta[] = [
  { label: 'Ремонт и строительство', icon: 'construction', tone: 'yellow' },
  { label: 'Репетиторство и обучение', icon: 'education', tone: 'blue' },
  { label: 'Красота и уход', icon: 'beauty_care', tone: 'pink' },
  { label: 'Фото и видео', icon: 'photo_video', tone: 'lilac' },
  { label: 'Автоуслуги', icon: 'auto_service', tone: 'blue' },
  { label: 'IT и настройка техники', icon: 'it_tech', tone: 'mint' },
  { label: 'Перевозки и помощь', icon: 'delivery', tone: 'peach' },
  { label: 'Пошив и уход за вещами', icon: 'tailoring', tone: 'pink' },
  { label: 'Другие услуги', icon: 'services_other', tone: 'mint' },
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
  sell: { label: 'Продам', badge: 'Продам', short: 'Продам' },
  barter: { label: 'Обменяю', badge: 'Обменяю', short: 'Бартер' },
  free: { label: 'Отдам бесплатно', badge: 'Бесплатно', short: 'Бесплатно' },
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
      icon: 'default',
      tone: 'mint',
    }
  );
}
