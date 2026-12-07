import { useEffect, useState } from 'react';
import { AppIcon, HeartIcon } from '../../components/Icons';
import { ListingCard } from '../../components/ListingCard';
import { extractErrorMessage } from '../../lib/format';
import { fetchFavoriteListings } from '../../services/favoritesService';
import type { Listing } from '../../types/marketplace';

interface FavoritesPageProps {
  userId: string;
  favoriteIds: Set<string>;
  onBack: () => void;
  onOpenListing: (listing: Listing) => void;
  onToggleFavorite: (listingId: string) => void;
}

export function FavoritesPage({
  userId,
  favoriteIds,
  onBack,
  onOpenListing,
  onToggleFavorite,
}: FavoritesPageProps) {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    fetchFavoriteListings(userId)
      .then((rows) => {
        if (active) setListings(rows);
      })
      .catch((caught) => {
        if (active) setError(extractErrorMessage(caught, 'Не удалось загрузить избранное.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userId]);

  const visibleListings = listings.filter((item) => favoriteIds.has(item.id));

  return (
    <section className="subpage">
      <div className="page-top-bar">
        <button className="back-pill" type="button" onClick={onBack}>
          <AppIcon name="arrowLeft" size={14} />
          <span>К ленте</span>
        </button>
      </div>

      <div className="subpage-header">
        <div>
          <div className="eyebrow">СОХРАНЁННОЕ</div>
          <h1>Избранное</h1>
        </div>
        <span className="count-pill">{visibleListings.length}</span>
      </div>

      {loading ? (
        <div className="state-card">Загружаем сохранённые объявления…</div>
      ) : error ? (
        <div className="state-card error">{error}</div>
      ) : visibleListings.length === 0 ? (
        <div className="empty-state">
          <span className="empty-state-icon" aria-hidden="true">
            <HeartIcon size={30} />
          </span>
          <h3>В избранном пока пусто</h3>
          <p>Нажимай на сердечко на понравившихся объявлениях, чтобы вернуться к ним позже.</p>
          <button type="button" onClick={onBack}>
            Перейти в ленту
          </button>
        </div>
      ) : (
        <div className="listing-grid">
          {visibleListings.map((item) => (
            <ListingCard
              key={item.id}
              listing={item}
              isFavorite={favoriteIds.has(item.id)}
              onOpen={onOpenListing}
              onToggleFavorite={onToggleFavorite}
            />
          ))}
        </div>
      )}
    </section>
  );
}
