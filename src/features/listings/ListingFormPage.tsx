import { useEffect, useState, type FormEvent } from 'react';
import { AppIcon, CategoryIcon, DealIcon } from '../../components/Icons';
import {
  DEAL_META,
  MAX_ACTIVE_LISTINGS,
  MAX_DAILY_LISTINGS,
  PRODUCT_CATEGORIES,
  SERVICE_CATEGORIES,
  SERVICE_PAYMENT_PRESETS,
  getCategoryMeta,
} from '../../constants/categories';
import { KBR_SETTLEMENTS } from '../../constants/settlements';
import { extractErrorMessage } from '../../lib/format';
import {
  createListing,
  fetchPublishQuota,
  updateListing,
  type EditablePhotoItem,
} from '../../services/listingsService';
import type {
  DealType,
  Listing,
  ListingKind,
  ListingPayload,
  PriceType,
  PublishQuota,
} from '../../types/marketplace';
import { PhotoUploader } from './PhotoUploader';

interface ListingFormPageProps {
  userId: string;
  defaultSettlement: string;
  editingListing?: Listing | null;
  onCancel: () => void;
  onSaved: (listing: Listing) => void;
}

export function ListingFormPage({
  userId,
  defaultSettlement,
  editingListing = null,
  onCancel,
  onSaved,
}: ListingFormPageProps) {
  const isEdit = Boolean(editingListing);

  const [kind, setKind] = useState<ListingKind>(editingListing?.kind ?? 'product');
  const [title, setTitle] = useState(editingListing?.title ?? '');
  const [category, setCategory] = useState(editingListing?.category ?? PRODUCT_CATEGORIES[0].label);
  const [dealTypes, setDealTypes] = useState<DealType[]>(editingListing?.deal_types ?? ['sell']);
  const [priceType, setPriceType] = useState<PriceType>(editingListing?.price_type ?? 'fixed');
  const [price, setPrice] = useState(
    editingListing?.price !== null && editingListing?.price !== undefined
      ? String(editingListing.price)
      : '',
  );
  const [barterTarget, setBarterTarget] = useState(editingListing?.barter_target ?? '');
  const [serviceTerms, setServiceTerms] = useState(
    editingListing?.service_terms ?? SERVICE_PAYMENT_PRESETS[0],
  );
  const [description, setDescription] = useState(editingListing?.description ?? '');
  const [settlement, setSettlement] = useState(
    editingListing?.settlement || defaultSettlement || KBR_SETTLEMENTS[0],
  );
  const [district, setDistrict] = useState(editingListing?.district ?? '');
  const [photos, setPhotos] = useState<EditablePhotoItem[]>(() =>
    (editingListing?.images ?? []).map((img) => ({
      key: `existing-${img.id}`,
      existing: img,
    })),
  );

  const [quota, setQuota] = useState<PublishQuota | null>(null);
  const [quotaLoading, setQuotaLoading] = useState(!isEdit);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isEdit) return;
    let active = true;
    setQuotaLoading(true);
    fetchPublishQuota(userId)
      .then((result) => {
        if (active) setQuota(result);
      })
      .catch(() => {
        if (active) {
          setQuota({
            canPublish: true,
            nextAvailableAt: null,
            dailyCount: 0,
            maxDailyCount: MAX_DAILY_LISTINGS,
            activeCount: 0,
            maxActiveCount: MAX_ACTIVE_LISTINGS,
          });
        }
      })
      .finally(() => {
        if (active) setQuotaLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isEdit, userId]);

  const categories = kind === 'product' ? PRODUCT_CATEGORIES : SERVICE_CATEGORIES;
  const selectedCategoryMeta = getCategoryMeta(category);
  const isFree = dealTypes.includes('free');
  const hasSell = dealTypes.includes('sell');
  const hasBarter = dealTypes.includes('barter');

  function handleKindSwitch(nextKind: ListingKind) {
    setKind(nextKind);
    setError('');
    if (nextKind === 'product') {
      setCategory(PRODUCT_CATEGORIES[0].label);
      if (dealTypes.length === 0) setDealTypes(['sell']);
    } else {
      setCategory(SERVICE_CATEGORIES[0].label);
      const cleanDeals = dealTypes.filter((item) => item !== 'barter');
      setDealTypes(cleanDeals.length > 0 ? cleanDeals : ['sell']);
      if (!serviceTerms.trim()) setServiceTerms(SERVICE_PAYMENT_PRESETS[0]);
    }
  }

  function toggleProductDeal(target: DealType) {
    if (target === 'free') {
      setDealTypes(['free']);
      setPriceType('free');
      setPrice('');
      return;
    }

    const withoutFree = dealTypes.filter((item) => item !== 'free');
    const exists = withoutFree.includes(target);
    let next: DealType[];
    if (exists) {
      next = withoutFree.filter((item) => item !== target);
    } else {
      next = [...withoutFree, target].slice(0, 2);
    }

    if (next.length === 0) {
      next = [target];
    }

    setDealTypes(next);
    if (!next.includes('sell')) {
      setPriceType('negotiable');
      setPrice('');
    } else if (priceType === 'free') {
      setPriceType('fixed');
    }
  }

  function toggleServiceDeal(freeMode: boolean) {
    if (freeMode) {
      setDealTypes(['free']);
      setPriceType('free');
      setPrice('');
    } else {
      setDealTypes(['sell']);
      if (priceType === 'free') setPriceType('fixed');
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    const cleanTitle = title.trim();
    const cleanDesc = description.trim();
    const cleanBarter = barterTarget.trim();
    const cleanServiceTerms = serviceTerms.trim();

    if (cleanTitle.length < 3) {
      setError('Название должно содержать не менее 3 символов.');
      return;
    }
    if (cleanDesc.length < 10) {
      setError('Опиши подробнее — не менее 10 символов.');
      return;
    }
    if (hasBarter && cleanBarter.length < 3) {
      setError('Укажи, на что готов обменять вещь.');
      return;
    }
    if (kind === 'service' && cleanServiceTerms.length < 2) {
      setError('Укажи условие или формат оплаты услуги.');
      return;
    }

    const effectivePriceType: PriceType = isFree
      ? 'free'
      : hasSell
        ? priceType === 'free'
          ? 'fixed'
          : priceType
        : 'negotiable';

    let numericPrice: number | null = null;
    if (effectivePriceType === 'fixed') {
      const parsed = Number(price);
      if (!Number.isFinite(parsed) || parsed < 1 || parsed > 100_000_000) {
        setError('Укажи корректную цену от 1 ₽.');
        return;
      }
      numericPrice = Math.round(parsed);
    }

    const payload: ListingPayload = {
      kind,
      title: cleanTitle,
      category,
      description: cleanDesc,
      settlement,
      district: district.trim() || null,
      deal_types: dealTypes,
      price_type: effectivePriceType,
      price: numericPrice,
      barter_target: hasBarter ? cleanBarter : null,
      service_terms: kind === 'service' ? cleanServiceTerms : null,
    };

    setBusy(true);
    try {
      let saved: Listing;
      if (editingListing) {
        saved = await updateListing(userId, editingListing, payload, photos);
      } else {
        const newImages = photos
          .map((item) => item.added)
          .filter((img): img is NonNullable<typeof img> => Boolean(img));
        saved = await createListing(userId, payload, newImages);
      }
      onSaved(saved);
    } catch (caught) {
      setError(extractErrorMessage(caught, 'Не удалось сохранить объявление. Попробуй ещё раз.'));
    } finally {
      setBusy(false);
    }
  }

  const limitBlocked = Boolean(!isEdit && quota && !quota.canPublish);

  return (
    <section className="subpage form-page">
      <div className="page-top-bar">
        <button className="back-pill" type="button" onClick={onCancel}>
          <AppIcon name="arrowLeft" size={14} />
          <span>Отмена</span>
        </button>
      </div>

      <div className="form-shell">
        <div className="eyebrow">{isEdit ? 'РЕДАКТИРОВАНИЕ' : 'НОВОЕ ОБЪЯВЛЕНИЕ'}</div>
        <h1>{isEdit ? 'Редактировать объявление' : 'Разместить на Тыкуэн'}</h1>
        <p className="form-subtitle">
          {isEdit
            ? 'Изменения сохранятся без поднятия объявления вверх ленты и не тратят суточный лимит.'
            : 'Опиши вещь или услугу честно и понятно — соседи договорятся с тобой напрямую в чате.'}
        </p>

        {!isEdit && quota && (
          <div className={quota.canPublish ? 'quota-banner' : 'quota-banner blocked'} role="status">
            <div>
              <strong>
                {quota.canPublish
                  ? `Сегодня доступно ещё ${quota.maxDailyCount - quota.dailyCount} из ${quota.maxDailyCount} публикаций`
                  : 'Суточный лимит публикации уже использован'}
              </strong>
              <p>
                {quota.canPublish
                  ? `Опубликовано за 24 часа: ${quota.dailyCount} из ${quota.maxDailyCount}. Активных объявлений: ${quota.activeCount} из ${quota.maxActiveCount}.`
                  : quota.activeCount >= quota.maxActiveCount
                    ? `Достигнут предел ${quota.maxActiveCount} активных объявлений. Отметь завершённые как «Продано».`
                    : `Можно публиковать до ${quota.maxDailyCount} объявлений за 24 часа (удаление не сбрасывает лимит). Следующее станет доступно после ${
                        quota.nextAvailableAt
                          ? new Date(quota.nextAvailableAt).toLocaleString('ru-RU', {
                              day: '2-digit',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : 'истечения 24 часов'
                      }.`}
              </p>
            </div>
          </div>
        )}

        <form className="listing-form" onSubmit={handleSubmit}>
          <div className="form-block">
            <span className="form-label">Что вы размещаете?</span>
            <div className="kind-tabs" role="tablist" aria-label="Тип объявления">
              <button
                type="button"
                role="tab"
                aria-selected={kind === 'product'}
                className={kind === 'product' ? 'kind-tab active' : 'kind-tab'}
                onClick={() => handleKindSwitch('product')}
              >
                Товар / вещь
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={kind === 'service'}
                className={kind === 'service' ? 'kind-tab active' : 'kind-tab'}
                onClick={() => handleKindSwitch('service')}
              >
                Услуга
              </button>
            </div>
          </div>

          <div className="form-grid-2">
            <label className="form-field">
              <span>Название *</span>
              <input
                type="text"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder={
                  kind === 'product'
                    ? 'Например: Велосипед Stels или iPhone 13'
                    : 'Например: Репетитор по математике или ремонт техники'
                }
                minLength={3}
                maxLength={120}
                required
              />
            </label>

            <label className="form-field">
              <span>{kind === 'service' ? 'Категория услуги *' : 'Категория *'}</span>
              <div className="form-select-with-icon">
                <span
                  className={`category-chip-icon ${selectedCategoryMeta.tone}`}
                  aria-hidden="true"
                >
                  <CategoryIcon icon={selectedCategoryMeta.icon} size={14} />
                </span>
                <select
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  required
                >
                  {categories.map((cat) => (
                    <option key={cat.label} value={cat.label}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>
            </label>
          </div>

          <PhotoUploader items={photos} onChange={setPhotos} />

          <div className="form-block">
            <span className="form-label">
              {kind === 'product'
                ? 'Способ сделки * (можно выбрать «Продам» и «Обменяю» вместе или только «Отдам бесплатно»)'
                : 'Условия и оплата *'}
            </span>

            {kind === 'product' ? (
              <div className="deal-toggle-row">
                {(['sell', 'barter', 'free'] as const).map((deal) => {
                  const selected = dealTypes.includes(deal);
                  return (
                    <button
                      key={deal}
                      type="button"
                      className={selected ? 'deal-toggle active' : 'deal-toggle'}
                      aria-pressed={selected}
                      onClick={() => toggleProductDeal(deal)}
                    >
                      <DealIcon deal={deal} size={14} />
                      <span>{DEAL_META[deal].badge}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <>
                <div className="deal-toggle-row">
                  <button
                    type="button"
                    className={!isFree ? 'deal-toggle active' : 'deal-toggle'}
                    onClick={() => toggleServiceDeal(false)}
                  >
                    <AppIcon name="tag" size={14} />
                    <span>Платная услуга / договорная</span>
                  </button>
                  <button
                    type="button"
                    className={isFree ? 'deal-toggle active' : 'deal-toggle'}
                    onClick={() => toggleServiceDeal(true)}
                  >
                    <DealIcon deal="free" size={14} />
                    <span>Бесплатно / взаимопомощь</span>
                  </button>
                </div>

                <div className="preset-chips">
                  {SERVICE_PAYMENT_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      className={serviceTerms === preset ? 'preset-chip active' : 'preset-chip'}
                      onClick={() => setServiceTerms(preset)}
                    >
                      {preset}
                    </button>
                  ))}
                </div>

                <label className="form-field">
                  <span>Способ получения оплаты / условие *</span>
                  <input
                    type="text"
                    value={serviceTerms}
                    onChange={(event) => setServiceTerms(event.target.value)}
                    placeholder="Например: За час работы, наличными или переводом после выполнения"
                    maxLength={120}
                    required
                  />
                </label>
              </>
            )}

            {hasSell && !isFree && (
              <div className="price-mode-block">
                <div className="price-type-pills">
                  {(
                    [
                      { id: 'fixed', label: 'Точная цена' },
                      { id: 'negotiable', label: 'Цена договорная' },
                      { id: 'offer', label: 'Предлагайте цену' },
                    ] as const
                  ).map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      className={priceType === option.id ? 'preset-chip active' : 'preset-chip'}
                      onClick={() => setPriceType(option.id)}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>

                {priceType === 'fixed' && (
                  <label className="form-field price-number-field">
                    <span>Цена в рублях (₽) *</span>
                    <input
                      type="number"
                      min={1}
                      max={100000000}
                      inputMode="numeric"
                      placeholder="Например: 2500"
                      value={price}
                      onChange={(event) => setPrice(event.target.value)}
                      required
                    />
                  </label>
                )}
              </div>
            )}

            {hasBarter && (
              <label className="form-field">
                <span>На что готовы обменять? *</span>
                <input
                  type="text"
                  value={barterTarget}
                  onChange={(event) => setBarterTarget(event.target.value)}
                  placeholder="Например: Обменяю на велосипед или игровую приставку"
                  minLength={3}
                  maxLength={500}
                  required
                />
              </label>
            )}
          </div>

          <label className="form-field">
            <span>Описание * ({description.length}/3000)</span>
            <textarea
              rows={5}
              minLength={10}
              maxLength={3000}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Расскажи важные детали, размеры, комплектацию и как удобнее встретиться."
              required
            />
          </label>

          <div className="form-grid-2">
            <label className="form-field">
              <span>Населённый пункт КБР *</span>
              <select
                value={settlement}
                onChange={(event) => setSettlement(event.target.value)}
                required
              >
                {KBR_SETTLEMENTS.map((place) => (
                  <option key={place} value={place}>
                    {place}
                  </option>
                ))}
              </select>
            </label>

            <label className="form-field">
              <span>Район или ориентир (необязательно)</span>
              <input
                type="text"
                value={district}
                onChange={(event) => setDistrict(event.target.value)}
                placeholder="Например: Центр, Стрелка (без точного адреса)"
                maxLength={80}
              />
            </label>
          </div>

          {error && (
            <p className="auth-message error" role="alert">
              {error}
            </p>
          )}

          <div className="form-submit-row">
            <button className="btn-ghost" type="button" onClick={onCancel} disabled={busy}>
              Отмена
            </button>
            <button
              className="btn-primary-dark"
              type="submit"
              disabled={busy || quotaLoading || limitBlocked}
            >
              {busy ? 'Сохраняем…' : isEdit ? 'Сохранить изменения' : 'Опубликовать объявление'}
              <AppIcon name="arrowUpRight" size={15} />
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
