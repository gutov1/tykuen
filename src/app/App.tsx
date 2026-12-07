import { useCallback, useEffect, useMemo, useState } from 'react';
import { FeedFilters } from '../components/FeedFilters';
import { AppIcon, HeartIcon, HeroToteIllustration } from '../components/Icons';
import { ListingCard } from '../components/ListingCard';
import { ALL_KBR_SETTLEMENTS } from '../constants/settlements';
import { AuthDialog } from '../features/auth/AuthDialog';
import { useAuth } from '../features/auth/useAuth';
import { MessagesPage } from '../features/chat/MessagesPage';
import { FavoritesPage } from '../features/favorites/FavoritesPage';
import { ListingDetailPage } from '../features/listings/ListingDetailPage';
import { ListingFormPage } from '../features/listings/ListingFormPage';
import { SellerProfilePage } from '../features/listings/SellerProfilePage';
import { ProfilePage } from '../features/profile/ProfilePage';
import { extractErrorMessage } from '../lib/format';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  fetchConversations,
  getOrCreateConversation,
  subscribeToUserInbox,
} from '../services/chatService';
import { addFavorite, fetchFavoriteIds, removeFavorite } from '../services/favoritesService';
import {
  deleteListing,
  fetchActiveListings,
  fetchListingById,
  filterListings,
  markListingAsSold,
} from '../services/listingsService';
import type { AppView, Listing, ListingFilters, Profile } from '../types/marketplace';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DEFAULT_FILTERS: ListingFilters = {
  query: '',
  kind: 'all',
  category: 'Все',
  settlement: ALL_KBR_SETTLEMENTS,
  dealType: 'all',
  minPrice: '',
  maxPrice: '',
};

function App() {
  const {
    user,
    profile,
    loading: authLoading,
    isPasswordRecovery,
    refreshProfile,
    clearPasswordRecovery,
  } = useAuth();

  const [view, setView] = useState<AppView>('feed');
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);
  const [editingListing, setEditingListing] = useState<Listing | null>(null);
  const [selectedSeller, setSelectedSeller] = useState<Profile | null>(null);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);

  const [listings, setListings] = useState<Listing[]>([]);
  const [feedLoading, setFeedLoading] = useState(isSupabaseConfigured);
  const [feedError, setFeedError] = useState('');
  const [filters, setFilters] = useState<ListingFilters>(DEFAULT_FILTERS);

  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(() => new Set());
  const [unreadMessagesCount, setUnreadMessagesCount] = useState(0);

  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'reset' | 'new-password'>(
    'login',
  );
  const [authPromptNotice, setAuthPromptNotice] = useState('');

  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  const displayName =
    profile?.full_name ??
    String(user?.user_metadata?.full_name ?? user?.email?.split('@')[0] ?? '');

  const loadFeed = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setListings([]);
      setFeedLoading(false);
      return;
    }

    setFeedLoading(true);
    setFeedError('');
    try {
      const rows = await fetchActiveListings(profile?.settlement ?? null);
      setListings(rows);
    } catch (caught) {
      setFeedError(extractErrorMessage(caught, 'Не удалось загрузить объявления.'));
    } finally {
      setFeedLoading(false);
    }
  }, [profile?.settlement]);

  const loadUserMeta = useCallback(async () => {
    if (!user || !isSupabaseConfigured) {
      setFavoriteIds(new Set());
      setUnreadMessagesCount(0);
      return;
    }

    try {
      const [favIds, convs] = await Promise.all([
        fetchFavoriteIds(user.id),
        fetchConversations(user.id),
      ]);
      setFavoriteIds(new Set(favIds));
      setUnreadMessagesCount(convs.reduce((sum, item) => sum + item.unreadCount, 0));
    } catch (caught) {
      console.warn('Не удалось обновить избранное или счётчик сообщений:', caught);
    }
  }, [user]);

  useEffect(() => {
    void loadFeed();
  }, [loadFeed]);

  useEffect(() => {
    void loadUserMeta();
  }, [loadUserMeta]);

  useEffect(() => {
    if (!user || !isSupabaseConfigured) return;
    return subscribeToUserInbox(user.id, () => {
      void loadUserMeta();
    });
  }, [loadUserMeta, user]);

  useEffect(() => {
    if (isPasswordRecovery) {
      setAuthMode('new-password');
      setAuthPromptNotice('');
      setAuthOpen(true);
    }
  }, [isPasswordRecovery]);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    };
  }, []);

  // Возврат на ленту, если пользователь вышел из защищённого раздела.
  useEffect(() => {
    if (
      !authLoading &&
      !user &&
      (view === 'create' ||
        view === 'edit' ||
        view === 'favorites' ||
        view === 'messages' ||
        view === 'profile')
    ) {
      setView('feed');
    }
  }, [authLoading, user, view]);

  // Поддержка прямых ссылок ?listing=<id> для кнопки «Поделиться».
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const params = new URLSearchParams(window.location.search);
    const listingId = params.get('listing');
    if (listingId) {
      void fetchListingById(listingId).then((item) => {
        if (item) {
          setSelectedListing(item);
          setView('listing');
        }
      });
    }
  }, []);

  function syncListingUrl(listingId: string | null) {
    const url = new URL(window.location.href);
    if (listingId) {
      url.searchParams.set('listing', listingId);
    } else {
      url.searchParams.delete('listing');
    }
    window.history.replaceState({}, '', url.toString());
  }

  function requireAuth(message: string) {
    setAuthMode('login');
    setAuthPromptNotice(message);
    setAuthOpen(true);
  }

  function navigateTo(nextView: AppView) {
    if (nextView !== 'listing') {
      syncListingUrl(null);
    }
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openListing(listing: Listing) {
    setSelectedListing(listing);
    syncListingUrl(listing.id);
    setView('listing');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function openListingById(listingId: string) {
    const fromCache = listings.find((item) => item.id === listingId);
    if (fromCache) {
      openListing(fromCache);
      return;
    }
    try {
      const loaded = await fetchListingById(listingId);
      if (loaded) openListing(loaded);
    } catch (caught) {
      console.error('Не удалось открыть объявление:', caught);
    }
  }

  async function handleToggleFavorite(listingId: string) {
    if (!user) {
      requireAuth('Войди или зарегистрируйся, чтобы добавлять объявления в избранное.');
      return;
    }

    const currentlyFav = favoriteIds.has(listingId);
    setFavoriteIds((prev) => {
      const next = new Set(prev);
      if (currentlyFav) next.delete(listingId);
      else next.add(listingId);
      return next;
    });

    try {
      if (currentlyFav) {
        await removeFavorite(user.id, listingId);
      } else {
        await addFavorite(user.id, listingId);
      }
    } catch (caught) {
      setFavoriteIds((prev) => {
        const rollback = new Set(prev);
        if (currentlyFav) rollback.add(listingId);
        else rollback.delete(listingId);
        return rollback;
      });
      console.error('Ошибка избранного:', caught);
      window.alert(extractErrorMessage(caught, 'Не удалось обновить избранное.'));
    }
  }

  async function handleStartListingChat(listing: Listing) {
    if (!user) {
      requireAuth('Войди или зарегистрируйся, чтобы написать владельцу.');
      return;
    }
    try {
      const conversationId = await getOrCreateConversation(listing.owner_id, listing.id);
      setActiveConversationId(conversationId);
      navigateTo('messages');
    } catch (caught) {
      window.alert(extractErrorMessage(caught, 'Не удалось открыть чат.'));
    }
  }

  async function handleStartDirectChat(sellerId: string) {
    if (!user) {
      requireAuth('Войди в аккаунт, чтобы начать диалог.');
      return;
    }
    try {
      const conversationId = await getOrCreateConversation(sellerId, null);
      setActiveConversationId(conversationId);
      navigateTo('messages');
    } catch (caught) {
      window.alert(extractErrorMessage(caught, 'Не удалось открыть чат.'));
    }
  }

  async function handleMarkSold(listingId: string) {
    if (!user) return;
    await markListingAsSold(user.id, listingId);
    const updated = await fetchListingById(listingId);
    if (updated) setSelectedListing(updated);
    await loadFeed();
  }

  async function handleDeleteListing(listing: Listing) {
    if (!user) return;
    await deleteListing(user.id, listing);
    setSelectedListing(null);
    await loadFeed();
    navigateTo('feed');
  }

  async function handleInstallPwa() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setInstallPrompt(null);
    }
  }

  const visibleListings = useMemo(() => filterListings(listings, filters), [listings, filters]);

  return (
    <div className="site-shell">
      {!isOnline && (
        <div className="offline-banner" role="status">
          Нет подключения к интернету. Для загрузки свежих объявлений и чатов нужна сеть.
        </div>
      )}

      <header className="topbar">
        <a
          className="brand"
          href={import.meta.env.BASE_URL}
          aria-label="Тыкуэн — главная"
          onClick={(event) => {
            event.preventDefault();
            navigateTo('feed');
          }}
        >
          <span className="brand-mark" aria-hidden="true">
            т
          </span>
          <span>
            Тыкуэн<span className="brand-period">.</span>
          </span>
        </a>

        <nav className="top-nav" aria-label="Главная навигация">
          <button
            type="button"
            className={view === 'feed' ? 'nav-link active' : 'nav-link'}
            onClick={() => navigateTo('feed')}
          >
            Объявления
          </button>
          <button
            type="button"
            className={view === 'favorites' ? 'nav-link active' : 'nav-link'}
            onClick={() => {
              if (!user) {
                requireAuth('Войди, чтобы посмотреть сохранённые объявления.');
                return;
              }
              navigateTo('favorites');
            }}
          >
            Избранное{favoriteIds.size > 0 ? ` (${favoriteIds.size})` : ''}
          </button>
          <button
            type="button"
            className={view === 'messages' ? 'nav-link active' : 'nav-link'}
            onClick={() => {
              if (!user) {
                requireAuth('Войди, чтобы читать и отправлять сообщения.');
                return;
              }
              navigateTo('messages');
            }}
          >
            Сообщения
            {unreadMessagesCount > 0 && (
              <span className="nav-badge" aria-label={`Непрочитанных: ${unreadMessagesCount}`}>
                {unreadMessagesCount}
              </span>
            )}
          </button>
        </nav>

        <div className="topbar-actions">
          {installPrompt && (
            <button
              className="install-pwa-button"
              type="button"
              onClick={() => void handleInstallPwa()}
            >
              Установить
            </button>
          )}
          <button
            className="publish-cta-button"
            type="button"
            onClick={() => {
              if (!user) {
                requireAuth('Войди или зарегистрируйся, чтобы разместить объявление.');
                return;
              }
              setEditingListing(null);
              navigateTo('create');
            }}
          >
            + Разместить
          </button>
          <button
            className="profile-button"
            type="button"
            disabled={authLoading}
            onClick={() => {
              if (user) {
                navigateTo('profile');
              } else {
                setAuthMode('login');
                setAuthPromptNotice('');
                setAuthOpen(true);
              }
            }}
          >
            <span className="profile-icon" aria-hidden="true">
              {user ? (
                (displayName.slice(0, 1) || 'П').toLocaleUpperCase('ru')
              ) : (
                <AppIcon name="arrowUpRight" size={13} />
              )}
            </span>
            <span>{authLoading ? 'Загрузка…' : user ? displayName || 'Профиль' : 'Войти'}</span>
          </button>
        </div>
      </header>

      <main className="main-content">
        {view === 'feed' && (
          <>
            <section className="hero">
              <div className="hero-copy">
                <div className="eyebrow">
                  <span className="eyebrow-dot" /> СВОЁ СООБЩЕСТВО В КБР
                </div>
                <h1>
                  Своё
                  <br />
                  <span>рядом.</span>
                </h1>
                <p className="hero-description">
                  Продавай, отдавай бесплатно, меняйся и находи услуги в Кабардино-Балкарии —
                  напрямую, без комиссий и доставки.
                </p>
                <div className="hero-cta-row">
                  <a className="hero-cta" href="#listings">
                    Смотреть объявления{' '}
                    <span aria-hidden="true">
                      <AppIcon name="arrowDownRight" size={16} />
                    </span>
                  </a>
                  <button
                    className="hero-secondary-cta"
                    type="button"
                    onClick={() => {
                      if (!user) {
                        requireAuth('Создай аккаунт за минуту, чтобы разместить объявление.');
                        return;
                      }
                      setEditingListing(null);
                      navigateTo('create');
                    }}
                  >
                    + Разместить
                  </button>
                </div>
                <div className="hero-note">
                  <span className="note-avatars" aria-hidden="true">
                    <i>
                      <AppIcon name="sun" size={11} />
                    </i>
                    <i>
                      <AppIcon name="sparkles" size={11} />
                    </i>
                    <i>
                      <AppIcon name="pin" size={11} />
                    </i>
                  </span>
                  <span>
                    {profile?.settlement
                      ? `Первыми показываем объявления: ${profile.settlement}`
                      : 'Нальчик, Баксан, Прохладный и вся КБР'}
                  </span>
                </div>
              </div>

              <div className="hero-art" aria-label="Иллюстрация вещей для обмена">
                <div className="art-sun" />
                <div className="art-spark spark-one" aria-hidden="true">
                  <AppIcon name="sparkles" size={28} />
                </div>
                <div className="art-spark spark-two" aria-hidden="true">
                  <AppIcon name="sparkles" size={20} />
                </div>
                <div className="art-card art-card-back">
                  <span>ОТДАЮ</span>
                  <strong>
                    <HeartIcon size={36} />
                  </strong>
                </div>
                <div className="art-bag">
                  <HeroToteIllustration />
                </div>
                <div className="art-card art-card-front">
                  <span>НАХОДИ СВОЁ</span>
                  <strong>
                    <AppIcon name="sparkles" size={34} />
                  </strong>
                </div>
                <div className="art-caption">
                  <span className="caption-pin" aria-hidden="true">
                    <AppIcon name="pin" size={14} />
                  </span>
                  <span>
                    Начинается
                    <br />с твоего района
                  </span>
                </div>
              </div>

              <div className="hero-stamp">
                <span>СОСЕДИ</span>
                <strong>
                  <AppIcon name="arrowUpRight" size={19} />
                </strong>
                <span>ПО СОСЕДСТВУ</span>
              </div>
            </section>

            <section className="browse-section" id="listings">
              <div className="section-heading">
                <div>
                  <div className="eyebrow section-eyebrow">ЛЕНТА ОБЪЯВЛЕНИЙ КБР</div>
                  <h2>
                    Что ищем <span>сегодня?</span>
                  </h2>
                </div>
                <p>
                  Свежие объявления со всей республики.
                  <br />
                  Договаривайтесь в чате и встречайтесь рядом.
                </p>
              </div>

              <FeedFilters
                filters={filters}
                totalFound={visibleListings.length}
                onChange={setFilters}
                onReset={() => setFilters(DEFAULT_FILTERS)}
              />

              {!isSupabaseConfigured ? (
                <div className="empty-state">
                  <span className="empty-state-icon" aria-hidden="true">
                    <AppIcon name="settings" size={30} />
                  </span>
                  <h3>База данных ещё не подключена</h3>
                  <p>
                    Добавь <code>VITE_SUPABASE_URL</code> и <code>VITE_SUPABASE_ANON_KEY</code> в{' '}
                    <code>.env.local</code>, чтобы загружать и публиковать реальные объявления.
                  </p>
                </div>
              ) : feedLoading ? (
                <div className="listing-grid" aria-busy="true">
                  {[1, 2, 3, 4, 5, 6].map((idx) => (
                    <div className="listing-skeleton" key={idx} />
                  ))}
                </div>
              ) : feedError ? (
                <div className="empty-state">
                  <span className="empty-state-icon" aria-hidden="true">
                    <AppIcon name="alert" size={30} />
                  </span>
                  <h3>Не удалось загрузить ленту</h3>
                  <p>{feedError}</p>
                  <button type="button" onClick={() => void loadFeed()}>
                    Попробовать снова
                  </button>
                </div>
              ) : visibleListings.length === 0 ? (
                <div className="empty-state">
                  <span className="empty-state-icon" aria-hidden="true">
                    <AppIcon name="search" size={30} />
                  </span>
                  <h3>
                    {listings.length === 0
                      ? 'В ленте пока нет объявлений'
                      : 'По этим фильтрам ничего не нашлось'}
                  </h3>
                  <p>
                    {listings.length === 0
                      ? 'Стань первым — размести вещь, обмен или услугу в своём городе.'
                      : 'Попробуй изменить поисковый запрос, город или категорию.'}
                  </p>
                  {listings.length === 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (!user) {
                          requireAuth('Войди, чтобы разместить первое объявление.');
                          return;
                        }
                        setEditingListing(null);
                        navigateTo('create');
                      }}
                    >
                      Разместить объявление
                    </button>
                  ) : (
                    <button type="button" onClick={() => setFilters(DEFAULT_FILTERS)}>
                      Сбросить фильтры
                    </button>
                  )}
                </div>
              ) : (
                <div className="listing-grid" aria-live="polite">
                  {visibleListings.map((listing) => (
                    <ListingCard
                      key={listing.id}
                      listing={listing}
                      isFavorite={favoriteIds.has(listing.id)}
                      isOwner={Boolean(user && user.id === listing.owner_id)}
                      onOpen={openListing}
                      onToggleFavorite={(id) => void handleToggleFavorite(id)}
                    />
                  ))}
                </div>
              )}
            </section>

            <section className="community-strip" id="how-it-works">
              <div className="community-icon" aria-hidden="true">
                <AppIcon name="sparkles" size={22} />
              </div>
              <div>
                <h2>
                  Не просто вещи. <span>Свои люди.</span>
                </h2>
                <p>
                  Без комиссий, платных поднятий и рекламы — договорились в чате и встретились
                  офлайн.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!user) {
                    requireAuth('Зарегистрируйся, чтобы разместить своё объявление.');
                    return;
                  }
                  setEditingListing(null);
                  navigateTo('create');
                }}
              >
                Разместить объявление{' '}
                <span aria-hidden="true">
                  <AppIcon name="arrowUpRight" size={15} />
                </span>
              </button>
            </section>
          </>
        )}

        {view === 'listing' && selectedListing && (
          <ListingDetailPage
            listing={selectedListing}
            currentUserId={user?.id ?? null}
            isFavorite={favoriteIds.has(selectedListing.id)}
            onBack={() => navigateTo('feed')}
            onToggleFavorite={(id) => void handleToggleFavorite(id)}
            onStartChat={(item) => void handleStartListingChat(item)}
            onEdit={(item) => {
              setEditingListing(item);
              navigateTo('edit');
            }}
            onMarkSold={handleMarkSold}
            onDelete={handleDeleteListing}
            onOpenSeller={(seller) => {
              setSelectedSeller(seller);
              navigateTo('seller');
            }}
            onRequireAuth={requireAuth}
          />
        )}

        {view === 'seller' && selectedSeller && (
          <SellerProfilePage
            seller={selectedSeller}
            currentUserId={user?.id ?? null}
            favoriteIds={favoriteIds}
            onBack={() => (selectedListing ? navigateTo('listing') : navigateTo('feed'))}
            onOpenListing={openListing}
            onToggleFavorite={(id) => void handleToggleFavorite(id)}
            onStartDirectChat={(sellerId) => void handleStartDirectChat(sellerId)}
            onRequireAuth={requireAuth}
          />
        )}

        {(view === 'create' || view === 'edit') && user && (
          <ListingFormPage
            userId={user.id}
            defaultSettlement={profile?.settlement ?? 'Нальчик'}
            editingListing={view === 'edit' ? editingListing : null}
            onCancel={() => {
              if (view === 'edit' && editingListing) {
                openListing(editingListing);
              } else {
                navigateTo('feed');
              }
            }}
            onSaved={(saved) => {
              setEditingListing(null);
              void loadFeed();
              openListing(saved);
            }}
          />
        )}

        {view === 'favorites' && user && (
          <FavoritesPage
            userId={user.id}
            favoriteIds={favoriteIds}
            onBack={() => navigateTo('feed')}
            onOpenListing={openListing}
            onToggleFavorite={(id) => void handleToggleFavorite(id)}
          />
        )}

        {view === 'messages' && user && (
          <MessagesPage
            userId={user.id}
            initialConversationId={activeConversationId}
            onBack={() => navigateTo('feed')}
            onOpenListingById={(id) => void openListingById(id)}
            onOpenSeller={(seller) => {
              setSelectedSeller(seller);
              navigateTo('seller');
            }}
            onUnreadChanged={() => void loadUserMeta()}
          />
        )}

        {view === 'profile' && user && (
          <ProfilePage
            userId={user.id}
            userEmail={user.email ?? ''}
            profile={profile}
            favoriteIds={favoriteIds}
            unreadMessagesCount={unreadMessagesCount}
            onBack={() => navigateTo('feed')}
            onOpenCreate={() => {
              setEditingListing(null);
              navigateTo('create');
            }}
            onOpenListing={openListing}
            onEditListing={(item) => {
              setEditingListing(item);
              navigateTo('edit');
            }}
            onOpenMessages={() => navigateTo('messages')}
            onToggleFavorite={(id) => void handleToggleFavorite(id)}
            onProfileUpdated={async () => {
              await refreshProfile();
              await loadFeed();
            }}
            onListingsChanged={loadFeed}
            onSignedOut={() => navigateTo('feed')}
          />
        )}
      </main>

      <footer className="footer">
        <a
          className="brand footer-brand"
          href={import.meta.env.BASE_URL}
          onClick={(event) => {
            event.preventDefault();
            navigateTo('feed');
          }}
        >
          <span className="brand-mark" aria-hidden="true">
            т
          </span>
          <span>
            Тыкуэн<span className="brand-period">.</span>
          </span>
        </a>
        <span>Локальная площадка Кабардино-Балкарии · Без комиссий и рекламы</span>
        <span>© Тыкуэн 2026</span>
      </footer>

      <nav className="mobile-bottom-nav" aria-label="Мобильная навигация">
        <button
          type="button"
          className={view === 'feed' ? 'mobile-nav-item active' : 'mobile-nav-item'}
          onClick={() => navigateTo('feed')}
        >
          <span className="mobile-nav-icon" aria-hidden="true">
            <AppIcon name="grid" size={19} />
          </span>
          <span>Лента</span>
        </button>
        <button
          type="button"
          className={view === 'favorites' ? 'mobile-nav-item active' : 'mobile-nav-item'}
          onClick={() => {
            if (!user) {
              requireAuth('Войди, чтобы открыть избранное.');
              return;
            }
            navigateTo('favorites');
          }}
        >
          <span className="mobile-nav-icon" aria-hidden="true">
            <HeartIcon filled={view === 'favorites'} size={19} />
          </span>
          <span>Избранное</span>
        </button>
        <button
          type="button"
          className="mobile-nav-item publish"
          onClick={() => {
            if (!user) {
              requireAuth('Войди, чтобы разместить объявление.');
              return;
            }
            setEditingListing(null);
            navigateTo('create');
          }}
        >
          <span className="mobile-nav-icon" aria-hidden="true">
            <AppIcon name="plus" size={18} />
          </span>
          <span>Подать</span>
        </button>
        <button
          type="button"
          className={view === 'messages' ? 'mobile-nav-item active' : 'mobile-nav-item'}
          onClick={() => {
            if (!user) {
              requireAuth('Войди, чтобы открыть сообщения.');
              return;
            }
            navigateTo('messages');
          }}
        >
          <span className="mobile-nav-icon" aria-hidden="true">
            <AppIcon name="message" size={19} />
            {unreadMessagesCount > 0 && <i className="mobile-badge">{unreadMessagesCount}</i>}
          </span>
          <span>Чаты</span>
        </button>
        <button
          type="button"
          className={view === 'profile' ? 'mobile-nav-item active' : 'mobile-nav-item'}
          onClick={() => {
            if (!user) {
              setAuthMode('login');
              setAuthPromptNotice('');
              setAuthOpen(true);
              return;
            }
            navigateTo('profile');
          }}
        >
          <span className="mobile-nav-icon" aria-hidden="true">
            <AppIcon name="user" size={19} />
          </span>
          <span>{user ? 'Профиль' : 'Войти'}</span>
        </button>
      </nav>

      <AuthDialog
        open={authOpen}
        initialMode={authMode}
        promptNotice={authPromptNotice}
        onClose={() => {
          setAuthOpen(false);
          clearPasswordRecovery();
        }}
        onAuthenticated={() => {
          setAuthOpen(false);
          clearPasswordRecovery();
          void loadFeed();
          void loadUserMeta();
        }}
        onPasswordRecovered={() => clearPasswordRecovery()}
      />
    </div>
  );
}

export default App;
