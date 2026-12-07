import { ALL_CATEGORIES, PRODUCT_CATEGORIES, SERVICE_CATEGORIES } from '../constants/categories';
import { ALL_KBR_SETTLEMENTS, KBR_SETTLEMENTS } from '../constants/settlements';
import type { DealType, ListingFilters, ListingKind } from '../types/marketplace';
import { AppIcon, CategoryIcon } from './Icons';

interface FeedFiltersProps {
  filters: ListingFilters;
  totalFound: number;
  onChange: (next: ListingFilters) => void;
  onReset: () => void;
}

export function FeedFilters({ filters, totalFound, onChange, onReset }: FeedFiltersProps) {
  const categoryOptions =
    filters.kind === 'product'
      ? PRODUCT_CATEGORIES
      : filters.kind === 'service'
        ? SERVICE_CATEGORIES
        : ALL_CATEGORIES;

  const hasActiveFilters =
    filters.query.trim() !== '' ||
    filters.kind !== 'all' ||
    filters.category !== 'Все' ||
    filters.settlement !== ALL_KBR_SETTLEMENTS ||
    filters.dealType !== 'all' ||
    filters.minPrice !== '' ||
    filters.maxPrice !== '';

  function handleKindChange(kind: 'all' | ListingKind) {
    onChange({
      ...filters,
      kind,
      category: 'Все',
    });
  }

  return (
    <div className="feed-filters">
      <div className="search-row">
        <label className="search-box">
          <span className="search-symbol" aria-hidden="true">
            <AppIcon name="search" size={17} />
          </span>
          <input
            aria-label="Поиск"
            type="search"
            placeholder="Что ищете? Например: велосипед, репетитор, фотоаппарат..."
            value={filters.query}
            onChange={(event) => onChange({ ...filters, query: event.target.value })}
          />
          {filters.query ? (
            <button
              className="search-clear"
              type="button"
              aria-label="Очистить поиск"
              onClick={() => onChange({ ...filters, query: '' })}
            >
              <AppIcon name="close" size={12} />
            </button>
          ) : (
            <kbd>↵</kbd>
          )}
        </label>

        <label className="location-select-wrap">
          <span className="location-select-icon" aria-hidden="true">
            <AppIcon name="pin" size={16} />
          </span>
          <select
            aria-label="Населённый пункт"
            value={filters.settlement}
            onChange={(event) => onChange({ ...filters, settlement: event.target.value })}
          >
            <option value={ALL_KBR_SETTLEMENTS}>{ALL_KBR_SETTLEMENTS}</option>
            {KBR_SETTLEMENTS.map((place) => (
              <option key={place} value={place}>
                {place}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="filter-bar">
        <div className="kind-tabs" role="tablist" aria-label="Тип объявлений">
          {(
            [
              { id: 'all', label: 'Всё подряд' },
              { id: 'product', label: 'Товары' },
              { id: 'service', label: 'Услуги' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              className={filters.kind === tab.id ? 'kind-tab active' : 'kind-tab'}
              type="button"
              role="tab"
              aria-selected={filters.kind === tab.id}
              onClick={() => handleKindChange(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="advanced-filters">
          <label className="compact-filter">
            <span>Сделка</span>
            <select
              aria-label="Способ сделки"
              value={filters.dealType}
              onChange={(event) =>
                onChange({ ...filters, dealType: event.target.value as 'all' | DealType })
              }
            >
              <option value="all">Любая</option>
              <option value="sell">Продам</option>
              <option value="barter">Обменяю</option>
              <option value="free">Бесплатно</option>
            </select>
          </label>

          <label className="compact-filter price-input">
            <span>От ₽</span>
            <input
              aria-label="Цена от"
              type="number"
              min={0}
              inputMode="numeric"
              placeholder="0"
              value={filters.minPrice}
              onChange={(event) => onChange({ ...filters, minPrice: event.target.value })}
            />
          </label>

          <label className="compact-filter price-input">
            <span>До ₽</span>
            <input
              aria-label="Цена до"
              type="number"
              min={0}
              inputMode="numeric"
              placeholder="Любая"
              value={filters.maxPrice}
              onChange={(event) => onChange({ ...filters, maxPrice: event.target.value })}
            />
          </label>
        </div>
      </div>

      <div className="category-row" aria-label="Категории объявлений">
        <button
          className={filters.category === 'Все' ? 'category-chip selected' : 'category-chip'}
          type="button"
          aria-pressed={filters.category === 'Все'}
          onClick={() => onChange({ ...filters, category: 'Все' })}
        >
          <span className="category-chip-icon neutral" aria-hidden="true">
            <CategoryIcon icon="all" size={13} />
          </span>
          <span>Все категории</span>
        </button>
        {categoryOptions.map((category) => (
          <button
            className={
              filters.category === category.label ? 'category-chip selected' : 'category-chip'
            }
            key={category.label}
            type="button"
            aria-pressed={filters.category === category.label}
            onClick={() => onChange({ ...filters, category: category.label })}
          >
            <span className={`category-chip-icon ${category.tone}`} aria-hidden="true">
              <CategoryIcon icon={category.icon} size={13} />
            </span>
            <span>{category.label}</span>
          </button>
        ))}
      </div>

      <div className="filter-status-row">
        <span>Найдено объявлений: {totalFound}</span>
        {hasActiveFilters && (
          <button className="reset-filters-link" type="button" onClick={onReset}>
            Сбросить все фильтры
          </button>
        )}
      </div>
    </div>
  );
}
