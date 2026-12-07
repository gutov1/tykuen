import { DEAL_META, getCategoryMeta } from '../constants/categories';
import {
  formatListingPrice,
  formatLocation,
  formatRelativeDate,
  isSafeHttpUrl,
} from '../lib/format';
import type { Listing } from '../types/marketplace';
import { AppIcon, CategoryIcon, DealIcon, HeartIcon } from './Icons';

interface ListingCardProps {
  listing: Listing;
  isFavorite: boolean;
  isOwner?: boolean;
  onOpen: (listing: Listing) => void;
  onToggleFavorite: (listingId: string) => void;
}

export function ListingCard({
  listing,
  isFavorite,
  isOwner = false,
  onOpen,
  onToggleFavorite,
}: ListingCardProps) {
  const categoryMeta = getCategoryMeta(listing.category);
  const coverImage = listing.images[0];
  const hasSafePhoto = Boolean(coverImage && isSafeHttpUrl(coverImage.public_url));
  const priceText = formatListingPrice(listing);
  const locationText = formatLocation(listing.settlement, listing.district);
  const dateText = formatRelativeDate(listing.created_at);

  return (
    <article
      className={listing.status === 'sold' ? 'listing-card is-sold' : 'listing-card'}
      onClick={() => onOpen(listing)}
    >
      <div className={`listing-visual ${categoryMeta.tone}`}>
        <span className="listing-type">
          <CategoryIcon
            icon={listing.kind === 'service' ? 'services_other' : categoryMeta.icon}
            size={11}
          />
          <span className="listing-type-label">
            {listing.kind === 'service' ? 'Услуга' : listing.category}
          </span>
        </span>

        {hasSafePhoto && coverImage ? (
          <img
            className="listing-photo"
            src={coverImage.public_url}
            alt={listing.title}
            loading="lazy"
          />
        ) : (
          <>
            <span className="visual-orbit" aria-hidden="true" />
            <span className="listing-icon-medallion" aria-hidden="true">
              <CategoryIcon icon={categoryMeta.icon} size={36} />
            </span>
          </>
        )}

        {listing.status === 'sold' ? (
          <span className="listing-sold-badge">Продано</span>
        ) : (
          !isOwner && (
            <button
              className={isFavorite ? 'favorite-button is-favorite' : 'favorite-button'}
              type="button"
              aria-pressed={isFavorite}
              aria-label={
                isFavorite
                  ? `Убрать из избранного: ${listing.title}`
                  : `Добавить в избранное: ${listing.title}`
              }
              onClick={(event) => {
                event.stopPropagation();
                onToggleFavorite(listing.id);
              }}
            >
              <HeartIcon filled={isFavorite} size={15} />
            </button>
          )
        )}

        {listing.images.length > 1 && (
          <span className="listing-photo-count" aria-label={`${listing.images.length} фото`}>
            {listing.images.length} фото
          </span>
        )}
      </div>

      <div className="listing-info">
        <div className="listing-meta">
          <span className="listing-location-meta">
            <AppIcon name="pin" size={11} />
            <span>{locationText}</span>
          </span>
          <span>{dateText}</span>
        </div>
        <h3>{listing.title}</h3>
        <div className="listing-deals-inline">
          {listing.deal_types.map((deal) => (
            <span className={`deal-pill-mini deal-${deal}`} key={deal}>
              <DealIcon deal={deal} size={11} />
              <span>{DEAL_META[deal].badge}</span>
            </span>
          ))}
        </div>
        <p className="listing-snippet">
          {listing.deal_types.includes('barter') && listing.barter_target
            ? `Обмен: ${listing.barter_target}`
            : listing.kind === 'service' && listing.service_terms
              ? `${listing.category} · ${listing.service_terms}`
              : listing.description}
        </p>
        <div className="listing-bottom">
          <strong>{priceText}</strong>
          <button
            type="button"
            aria-label={`Открыть объявление: ${listing.title}`}
            onClick={(event) => {
              event.stopPropagation();
              onOpen(listing);
            }}
          >
            <AppIcon name="arrowUpRight" size={14} />
          </button>
        </div>
      </div>
    </article>
  );
}
