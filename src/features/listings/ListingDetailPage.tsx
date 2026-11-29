import { useEffect, useState } from 'react';
import { DEAL_META, getCategoryMeta } from '../../constants/categories';
import {
  extractErrorMessage,
  formatListingPrice,
  formatLocation,
  formatRegistrationDate,
  formatRelativeDate,
  isSafeHttpUrl,
} from '../../lib/format';
import { hasUserReported } from '../../services/reportsService';
import type { Listing, Profile } from '../../types/marketplace';
import { ReportModal } from './ReportModal';

interface ListingDetailPageProps {
  listing: Listing;
  currentUserId: string | null;
  isFavorite: boolean;
  onBack: () => void;
  onToggleFavorite: (listingId: string) => void;
  onStartChat: (listing: Listing) => void;
  onEdit: (listing: Listing) => void;
  onMarkSold: (listingId: string) => Promise<void>;
  onDelete: (listing: Listing) => Promise<void>;
  onOpenSeller: (seller: Profile) => void;
  onRequireAuth: (message: string) => void;
}

export function ListingDetailPage({
  listing,
  currentUserId,
  isFavorite,
  onBack,
  onToggleFavorite,
  onStartChat,
  onEdit,
  onMarkSold,
  onDelete,
  onOpenSeller,
  onRequireAuth,
}: ListingDetailPageProps) {
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [alreadyReported, setAlreadyReported] = useState(false);
  const [confirmAction, setConfirmAction] = useState<'sold' | 'delete' | null>(null);
  const [busyAction, setBusyAction] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const isOwner = Boolean(currentUserId && currentUserId === listing.owner_id);
  const safeImages = listing.images.filter((img) => isSafeHttpUrl(img.public_url));
  const activeImage = safeImages[activePhotoIndex] ?? safeImages[0];
  const categoryMeta = getCategoryMeta(listing.category);

  useEffect(() => {
    setActivePhotoIndex(0);
    setConfirmAction(null);
    setFeedback('');
    setError('');
  }, [listing.id]);

  useEffect(() => {
    let mounted = true;
    if (!currentUserId || isOwner) {
      setAlreadyReported(false);
      return;
    }
    void hasUserReported(currentUserId, listing.id)
      .then((reported) => {
        if (mounted) setAlreadyReported(reported);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [currentUserId, isOwner, listing.id]);

  async function handleShare() {
    const shareUrl = `${window.location.origin}${import.meta.env.BASE_URL}?listing=${encodeURIComponent(listing.id)}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: listing.title,
          text: `${listing.title} — ${formatListingPrice(listing)} на Тыкуэн`,
          url: shareUrl,
        });
        return;
      }
    } catch {
      // Игнорируем отмену системного диалога и пробуем скопировать ссылку.
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setFeedback('Ссылка на объявление скопирована.');
    } catch {
      setFeedback(`Ссылка: ${shareUrl}`);
    }
  }

  async function executeOwnerAction(action: 'sold' | 'delete') {
    setBusyAction(true);
    setError('');
    try {
      if (action === 'sold') {
        await onMarkSold(listing.id);
        setConfirmAction(null);
        setFeedback('Объявление отмечено как проданное и перенесено в «Проданные».');
      } else {
        await onDelete(listing);
      }
    } catch (caught) {
      setError(extractErrorMessage(caught, 'Не удалось выполнить действие.'));
    } finally {
      setBusyAction(false);
    }
  }

  return (
    <section className="detail-page">
      <div className="page-top-bar">
        <button className="back-pill" type="button" onClick={onBack}>
          ← К ленте объявлений
        </button>
        <div className="page-top-meta">
          <span>{listing.kind === 'service' ? 'Услуга' : 'Товар'}</span>
          <span>·</span>
          <span>{listing.category}</span>
          <span>·</span>
          <span>{formatRelativeDate(listing.created_at)}</span>
        </div>
      </div>

      <div className="detail-layout">
        <div className="detail-gallery-col">
          <div className={`detail-main-frame ${categoryMeta.tone}`}>
            {activeImage ? (
              <img
                src={activeImage.public_url}
                alt={`${listing.title} — фото ${activePhotoIndex + 1}`}
                onClick={() => setLightboxOpen(true)}
              />
            ) : (
              <div className="detail-empty-visual">
                <span>{categoryMeta.icon}</span>
                <p>Фотографии не добавлены</p>
              </div>
            )}

            {listing.status === 'sold' && <span className="detail-sold-ribbon">Продано</span>}

            {safeImages.length > 1 && (
              <>
                <button
                  className="gallery-arrow prev"
                  type="button"
                  aria-label="Предыдущее фото"
                  onClick={() =>
                    setActivePhotoIndex(
                      (prev) => (prev - 1 + safeImages.length) % safeImages.length,
                    )
                  }
                >
                  ‹
                </button>
                <button
                  className="gallery-arrow next"
                  type="button"
                  aria-label="Следующее фото"
                  onClick={() => setActivePhotoIndex((prev) => (prev + 1) % safeImages.length)}
                >
                  ›
                </button>
              </>
            )}
          </div>

          {safeImages.length > 1 && (
            <div className="detail-thumbs" role="list" aria-label="Миниатюры фотографий">
              {safeImages.map((img, index) => (
                <button
                  key={img.id}
                  type="button"
                  className={index === activePhotoIndex ? 'detail-thumb active' : 'detail-thumb'}
                  aria-label={`Показать фото ${index + 1}`}
                  onClick={() => setActivePhotoIndex(index)}
                >
                  <img src={img.public_url} alt="" />
                </button>
              ))}
            </div>
          )}

          <div className="detail-description-card">
            <h2>Описание</h2>
            <p className="detail-description-text">{listing.description}</p>
          </div>
        </div>

        <aside className="detail-side-col">
          <div className="detail-summary-card">
            <div className="detail-deals">
              {listing.deal_types.map((deal) => (
                <span className="deal-badge" key={deal}>
                  {DEAL_META[deal].badge}
                </span>
              ))}
              {listing.status === 'sold' && <span className="deal-badge sold">Продано</span>}
            </div>

            <h1>{listing.title}</h1>
            <div className="detail-price">{formatListingPrice(listing)}</div>

            {listing.kind === 'service' && listing.service_terms && (
              <div className="detail-info-box">
                <strong>Условие оплаты</strong>
                <span>{listing.service_terms}</span>
              </div>
            )}

            {listing.deal_types.includes('barter') && listing.barter_target && (
              <div className="detail-info-box barter">
                <strong>Готов обменять на</strong>
                <span>{listing.barter_target}</span>
              </div>
            )}

            <div className="detail-location-line">
              <span>📍 {formatLocation(listing.settlement, listing.district)}</span>
            </div>

            {feedback && (
              <p className="inline-notice success" role="status">
                {feedback}
              </p>
            )}
            {error && (
              <p className="inline-notice error" role="alert">
                {error}
              </p>
            )}

            {isOwner ? (
              <div className="detail-actions">
                {listing.status === 'active' && (
                  <button
                    className="btn-primary-dark"
                    type="button"
                    disabled={busyAction}
                    onClick={() => setConfirmAction('sold')}
                  >
                    ✓ Отметить как «Продано»
                  </button>
                )}
                <button
                  className="btn-secondary"
                  type="button"
                  disabled={busyAction}
                  onClick={() => onEdit(listing)}
                >
                  Редактировать объявление
                </button>
                <div className="detail-secondary-row">
                  <button className="btn-ghost" type="button" onClick={handleShare}>
                    Поделиться
                  </button>
                  <button
                    className="btn-danger-ghost"
                    type="button"
                    disabled={busyAction}
                    onClick={() => setConfirmAction('delete')}
                  >
                    Удалить
                  </button>
                </div>

                {confirmAction && (
                  <div className="confirm-inline-box" role="alertdialog">
                    <p>
                      {confirmAction === 'sold'
                        ? 'Объявление исчезнет из активной ленты и перейдёт в «Проданные». Чаты сохранятся.'
                        : 'Удалить объявление навсегда? Суточный лимит публикаций при этом не сбрасывается.'}
                    </p>
                    <div className="confirm-inline-actions">
                      <button
                        className={confirmAction === 'delete' ? 'btn-danger' : 'btn-primary-lime'}
                        type="button"
                        disabled={busyAction}
                        onClick={() => void executeOwnerAction(confirmAction)}
                      >
                        {busyAction ? 'Подожди…' : 'Подтвердить'}
                      </button>
                      <button
                        className="btn-ghost"
                        type="button"
                        disabled={busyAction}
                        onClick={() => setConfirmAction(null)}
                      >
                        Отмена
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="detail-actions">
                <button
                  className="btn-primary-dark"
                  type="button"
                  onClick={() => {
                    if (!currentUserId) {
                      onRequireAuth('Войди или зарегистрируйся, чтобы написать владельцу.');
                      return;
                    }
                    onStartChat(listing);
                  }}
                >
                  Написать владельцу <span aria-hidden="true">↗</span>
                </button>

                <div className="detail-secondary-row">
                  <button
                    className={isFavorite ? 'btn-secondary is-favorite' : 'btn-secondary'}
                    type="button"
                    onClick={() => {
                      if (!currentUserId) {
                        onRequireAuth('Войди, чтобы сохранять объявления в избранное.');
                        return;
                      }
                      onToggleFavorite(listing.id);
                    }}
                  >
                    {isFavorite ? '♥ В избранном' : '♡ В избранное'}
                  </button>
                  <button className="btn-ghost" type="button" onClick={handleShare}>
                    Поделиться
                  </button>
                </div>

                <button
                  className="report-link-btn"
                  type="button"
                  disabled={alreadyReported}
                  onClick={() => {
                    if (!currentUserId) {
                      onRequireAuth('Войди в аккаунт, чтобы отправить жалобу.');
                      return;
                    }
                    setReportOpen(true);
                  }}
                >
                  {alreadyReported ? 'Жалоба уже отправлена' : '⚑ Пожаловаться на объявление'}
                </button>
              </div>
            )}
          </div>

          {listing.owner && (
            <div className="seller-card">
              <div className="seller-avatar" aria-hidden="true">
                {listing.owner.full_name.slice(0, 1).toLocaleUpperCase('ru')}
              </div>
              <div className="seller-meta">
                <strong>{listing.owner.full_name}</strong>
                <span>📍 {listing.owner.settlement}</span>
                <span>На Тыкуэн {formatRegistrationDate(listing.owner.created_at)}</span>
              </div>
              {!isOwner && (
                <button
                  className="btn-ghost seller-profile-btn"
                  type="button"
                  onClick={() => {
                    if (listing.owner) onOpenSeller(listing.owner);
                  }}
                >
                  Профиль ↗
                </button>
              )}
            </div>
          )}

          <div className="offline-deal-note">
            <strong>Договорённость напрямую</strong>
            <p>
              Тыкуэн помогает найти вещи и услуги рядом. Встречайтесь в удобном месте и
              договаривайтесь об условиях в чате без комиссий и посредников.
            </p>
          </div>
        </aside>
      </div>

      {lightboxOpen && activeImage && (
        <div
          className="lightbox-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Просмотр фотографии"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            className="lightbox-close"
            type="button"
            aria-label="Закрыть просмотр"
            onClick={() => setLightboxOpen(false)}
          >
            ×
          </button>
          <img
            src={activeImage.public_url}
            alt={listing.title}
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      )}

      {currentUserId && (
        <ReportModal
          open={reportOpen}
          listingId={listing.id}
          listingTitle={listing.title}
          reporterId={currentUserId}
          onClose={() => setReportOpen(false)}
          onSubmitted={() => {
            setAlreadyReported(true);
            setFeedback('Спасибо! Жалоба сохранена.');
          }}
        />
      )}
    </section>
  );
}
