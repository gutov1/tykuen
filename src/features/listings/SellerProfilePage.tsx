import { useEffect, useState } from 'react';
import { AppIcon } from '../../components/Icons';
import { ListingCard } from '../../components/ListingCard';
import { extractErrorMessage, formatRegistrationDate } from '../../lib/format';
import { fetchUserListings } from '../../services/listingsService';
import type { Listing, Profile } from '../../types/marketplace';

interface SellerProfilePageProps {
  seller: Profile;
  currentUserId: string | null;
  favoriteIds: Set<string>;
  onBack: () => void;
  onOpenListing: (listing: Listing) => void;
  onToggleFavorite: (listingId: string) => void;
  onStartDirectChat: (sellerId: string) => void;
  onRequireAuth: (message: string) => void;
}

export function SellerProfilePage({
  seller,
  currentUserId,
  favoriteIds,
  onBack,
  onOpenListing,
  onToggleFavorite,
  onStartDirectChat,
  onRequireAuth,
}: SellerProfilePageProps) {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    fetchUserListings(seller.id, 'active')
      .then((rows) => {
        if (active) setListings(rows);
      })
      .catch((caught) => {
        if (active)
          setError(extractErrorMessage(caught, 'Не удалось загрузить объявления автора.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [seller.id]);

  const isSelf = currentUserId === seller.id;

  return (
    <section className="subpage">
      <div className="page-top-bar">
        <button className="back-pill" type="button" onClick={onBack}>
          <AppIcon name="arrowLeft" size={14} />
          <span>Назад</span>
        </button>
      </div>

      <div className="seller-hero-card">
        <div className="seller-hero-avatar" aria-hidden="true">
          {seller.full_name.slice(0, 1).toLocaleUpperCase('ru')}
        </div>
        <div className="seller-hero-info">
          <div className="eyebrow">ПРОФИЛЬ ПОЛЬЗОВАТЕЛЯ</div>
          <h1>{seller.full_name}</h1>
          <p className="inline-icon-text">
            <AppIcon name="pin" size={13} />
            <span>
              {seller.settlement} · На Тыкуэн {formatRegistrationDate(seller.created_at)}
            </span>
          </p>
        </div>
        {!isSelf && (
          <button
            className="btn-primary-dark"
            type="button"
            onClick={() => {
              if (!currentUserId) {
                onRequireAuth('Войди в аккаунт, чтобы написать пользователю.');
                return;
              }
              onStartDirectChat(seller.id);
            }}
          >
            <span>Написать сообщение</span>
            <AppIcon name="arrowUpRight" size={15} />
          </button>
        )}
      </div>

      <h2 className="subpage-section-title">Активные объявления ({listings.length})</h2>

      {loading ? (
        <div className="state-card">Загружаем объявления…</div>
      ) : error ? (
        <div className="state-card error">{error}</div>
      ) : listings.length === 0 ? (
        <div className="empty-state">
          <span className="empty-state-icon" aria-hidden="true">
            <AppIcon name="package" size={30} />
          </span>
          <h3>Активных объявлений пока нет</h3>
          <p>Когда пользователь разместит новое объявление, оно появится здесь.</p>
        </div>
      ) : (
        <div className="listing-grid">
          {listings.map((item) => (
            <ListingCard
              key={item.id}
              listing={item}
              isFavorite={favoriteIds.has(item.id)}
              isOwner={isSelf}
              onOpen={onOpenListing}
              onToggleFavorite={onToggleFavorite}
            />
          ))}
        </div>
      )}
    </section>
  );
}
