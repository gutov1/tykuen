import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { AppIcon, HeartIcon } from '../../components/Icons';
import { ListingCard } from '../../components/ListingCard';
import { KBR_SETTLEMENTS } from '../../constants/settlements';
import { extractErrorMessage, formatRegistrationDate } from '../../lib/format';
import { supabase } from '../../lib/supabase';
import { fetchFavoriteListings } from '../../services/favoritesService';
import { fetchUserListings, markListingAsSold } from '../../services/listingsService';
import {
  deleteOwnAccount,
  updateProfile,
  updateUserEmail,
  updateUserPassword,
} from '../../services/profilesService';
import type { Listing, Profile } from '../../types/marketplace';

interface ProfilePageProps {
  userId: string;
  userEmail: string;
  profile: Profile | null;
  favoriteIds: Set<string>;
  unreadMessagesCount: number;
  onBack: () => void;
  onOpenCreate: () => void;
  onOpenListing: (listing: Listing) => void;
  onEditListing: (listing: Listing) => void;
  onOpenMessages: () => void;
  onToggleFavorite: (listingId: string) => void;
  onProfileUpdated: () => Promise<void>;
  onListingsChanged: () => Promise<void>;
  onSignedOut: () => void;
}

type ProfileTab = 'active' | 'sold' | 'favorites' | 'settings';

export function ProfilePage({
  userId,
  userEmail,
  profile,
  favoriteIds,
  unreadMessagesCount,
  onBack,
  onOpenCreate,
  onOpenListing,
  onEditListing,
  onOpenMessages,
  onToggleFavorite,
  onProfileUpdated,
  onListingsChanged,
  onSignedOut,
}: ProfilePageProps) {
  const [tab, setTab] = useState<ProfileTab>('active');
  const [myListings, setMyListings] = useState<Listing[]>([]);
  const [favListings, setFavListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Поля настроек профиля
  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [settlement, setSettlement] = useState(profile?.settlement ?? KBR_SETTLEMENTS[0]);
  const [emailInput, setEmailInput] = useState(userEmail);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [settingsBusy, setSettingsBusy] = useState(false);
  const [settingsMessage, setSettingsMessage] = useState('');
  const [settingsError, setSettingsError] = useState('');

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name);
      setSettlement(profile.settlement);
    }
  }, [profile]);

  useEffect(() => {
    setEmailInput(userEmail);
  }, [userEmail]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [userRows, favRows] = await Promise.all([
        fetchUserListings(userId),
        fetchFavoriteListings(userId),
      ]);
      setMyListings(userRows);
      setFavListings(favRows);
    } catch (caught) {
      setError(extractErrorMessage(caught, 'Не удалось загрузить данные профиля.'));
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const activeListings = myListings.filter((item) => item.status === 'active');
  const soldListings = myListings.filter((item) => item.status === 'sold');
  const visibleFavorites = favListings.filter((item) => favoriteIds.has(item.id));

  async function handleMarkSold(listingId: string) {
    try {
      await markListingAsSold(userId, listingId);
      await loadData();
      await onListingsChanged();
    } catch (caught) {
      setError(extractErrorMessage(caught, 'Не удалось отметить объявление как проданное.'));
    }
  }

  async function handleSaveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSettingsError('');
    setSettingsMessage('');

    if (fullName.trim().length < 2) {
      setSettingsError('Имя должно содержать минимум 2 символа.');
      return;
    }

    setSettingsBusy(true);
    try {
      await updateProfile(userId, { full_name: fullName, settlement });
      await onProfileUpdated();
      setSettingsMessage('Имя и населённый пункт обновлены.');
    } catch (caught) {
      setSettingsError(extractErrorMessage(caught, 'Не удалось обновить профиль.'));
    } finally {
      setSettingsBusy(false);
    }
  }

  async function handleSaveEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSettingsError('');
    setSettingsMessage('');

    const clean = emailInput.trim();
    if (!clean || clean === userEmail) {
      setSettingsError('Укажи новый адрес электронной почты.');
      return;
    }

    setSettingsBusy(true);
    try {
      await updateUserEmail(clean);
      setSettingsMessage(
        'Запрос на смену email отправлен. Проверь почту, если Supabase требует подтверждения нового адреса.',
      );
    } catch (caught) {
      setSettingsError(extractErrorMessage(caught, 'Не удалось изменить email.'));
    } finally {
      setSettingsBusy(false);
    }
  }

  async function handleSavePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSettingsError('');
    setSettingsMessage('');

    if (newPassword.length < 6) {
      setSettingsError('Новый пароль должен быть не короче 6 символов.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setSettingsError('Пароли не совпадают.');
      return;
    }

    setSettingsBusy(true);
    try {
      await updateUserPassword(newPassword);
      setNewPassword('');
      setConfirmPassword('');
      setSettingsMessage('Пароль успешно обновлён.');
    } catch (caught) {
      setSettingsError(extractErrorMessage(caught, 'Не удалось обновить пароль.'));
    } finally {
      setSettingsBusy(false);
    }
  }

  async function handleDeleteAccount() {
    setSettingsError('');
    setSettingsMessage('');
    if (deleteConfirmText.trim().toLocaleUpperCase('ru') !== 'УДАЛИТЬ') {
      setSettingsError('Для подтверждения введи слово УДАЛИТЬ.');
      return;
    }

    setSettingsBusy(true);
    try {
      await deleteOwnAccount(userId);
      onSignedOut();
    } catch (caught) {
      setSettingsError(extractErrorMessage(caught, 'Не удалось удалить аккаунт.'));
    } finally {
      setSettingsBusy(false);
    }
  }

  const displayName = profile?.full_name ?? 'Мой профиль';
  const displaySettlement = profile?.settlement ?? 'Нальчик';

  return (
    <section className="subpage profile-page">
      <div className="page-top-bar">
        <button className="back-pill" type="button" onClick={onBack}>
          <AppIcon name="arrowLeft" size={14} />
          <span>К ленте</span>
        </button>
        <button
          className="btn-ghost"
          type="button"
          onClick={() => {
            void supabase?.auth.signOut().then(() => onSignedOut());
          }}
        >
          Выйти из аккаунта
        </button>
      </div>

      <div className="seller-hero-card">
        <div className="seller-hero-avatar" aria-hidden="true">
          {displayName.slice(0, 1).toLocaleUpperCase('ru')}
        </div>
        <div className="seller-hero-info">
          <div className="eyebrow">ЛИЧНЫЙ КАБИНЕТ</div>
          <h1>{displayName}</h1>
          <p className="inline-icon-text">
            <AppIcon name="pin" size={13} />
            <span>
              {displaySettlement}
              {profile ? ` · На Тыкуэн ${formatRegistrationDate(profile.created_at)}` : ''}
            </span>
          </p>
        </div>
        <div className="profile-hero-actions">
          <button className="btn-secondary" type="button" onClick={onOpenMessages}>
            Сообщения{unreadMessagesCount > 0 ? ` (${unreadMessagesCount})` : ''}
          </button>
          <button className="btn-primary-dark" type="button" onClick={onOpenCreate}>
            + Разместить объявление
          </button>
        </div>
      </div>

      <div className="profile-tabs" role="tablist" aria-label="Разделы профиля">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'active'}
          className={tab === 'active' ? 'kind-tab active' : 'kind-tab'}
          onClick={() => setTab('active')}
        >
          Активные ({activeListings.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'sold'}
          className={tab === 'sold' ? 'kind-tab active' : 'kind-tab'}
          onClick={() => setTab('sold')}
        >
          Проданные ({soldListings.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'favorites'}
          className={tab === 'favorites' ? 'kind-tab active' : 'kind-tab'}
          onClick={() => setTab('favorites')}
        >
          Избранное ({visibleFavorites.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'settings'}
          className={tab === 'settings' ? 'kind-tab active' : 'kind-tab'}
          onClick={() => setTab('settings')}
        >
          Настройки
        </button>
      </div>

      {error && <div className="state-card error">{error}</div>}

      {tab === 'active' && (
        <>
          {loading ? (
            <div className="state-card">Загружаем ваши объявления…</div>
          ) : activeListings.length === 0 ? (
            <div className="empty-state">
              <span className="empty-state-icon" aria-hidden="true">
                <AppIcon name="package" size={30} />
              </span>
              <h3>У вас пока нет активных объявлений</h3>
              <p>Опубликуйте вещь, обмен или услугу — это займёт пару минут.</p>
              <button type="button" onClick={onOpenCreate}>
                Разместить объявление
              </button>
            </div>
          ) : (
            <div className="profile-listings-stack">
              <div className="listing-grid">
                {activeListings.map((item) => (
                  <div className="owner-card-wrap" key={item.id}>
                    <ListingCard
                      listing={item}
                      isFavorite={false}
                      isOwner
                      onOpen={onOpenListing}
                      onToggleFavorite={onToggleFavorite}
                    />
                    <div className="owner-card-actions">
                      <button
                        type="button"
                        className="btn-ghost"
                        onClick={() => onEditListing(item)}
                      >
                        Редактировать
                      </button>
                      <button
                        type="button"
                        className="btn-primary-lime"
                        onClick={() => void handleMarkSold(item.id)}
                      >
                        <AppIcon name="check" size={14} />
                        <span>Продано</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {tab === 'sold' && (
        <>
          {loading ? (
            <div className="state-card">Загружаем историю…</div>
          ) : soldListings.length === 0 ? (
            <div className="empty-state">
              <span className="empty-state-icon" aria-hidden="true">
                <AppIcon name="check" size={30} />
              </span>
              <h3>Проданных объявлений пока нет</h3>
              <p>Когда отметите объявление как «Продано», оно перейдёт сюда, а чаты сохранятся.</p>
            </div>
          ) : (
            <div className="listing-grid">
              {soldListings.map((item) => (
                <ListingCard
                  key={item.id}
                  listing={item}
                  isFavorite={false}
                  isOwner
                  onOpen={onOpenListing}
                  onToggleFavorite={onToggleFavorite}
                />
              ))}
            </div>
          )}
        </>
      )}

      {tab === 'favorites' && (
        <>
          {visibleFavorites.length === 0 ? (
            <div className="empty-state">
              <span className="empty-state-icon" aria-hidden="true">
                <HeartIcon size={30} />
              </span>
              <h3>Избранное пусто</h3>
              <p>Отмечайте понравившиеся объявления в ленте, чтобы не потерять их.</p>
              <button type="button" onClick={onBack}>
                В ленту
              </button>
            </div>
          ) : (
            <div className="listing-grid">
              {visibleFavorites.map((item) => (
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
        </>
      )}

      {tab === 'settings' && (
        <div className="settings-grid">
          {settingsMessage && (
            <p className="inline-notice success settings-banner" role="status">
              {settingsMessage}
            </p>
          )}
          {settingsError && (
            <p className="inline-notice error settings-banner" role="alert">
              {settingsError}
            </p>
          )}

          <form className="settings-card" onSubmit={handleSaveProfile}>
            <h2>Основные данные</h2>
            <label className="form-field">
              <span>Имя</span>
              <input
                type="text"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                minLength={2}
                required
              />
            </label>
            <label className="form-field">
              <span>Населённый пункт КБР</span>
              <select value={settlement} onChange={(event) => setSettlement(event.target.value)}>
                {KBR_SETTLEMENTS.map((place) => (
                  <option key={place} value={place}>
                    {place}
                  </option>
                ))}
              </select>
            </label>
            <button className="btn-primary-dark" type="submit" disabled={settingsBusy}>
              Сохранить данные
            </button>
          </form>

          <form className="settings-card" onSubmit={handleSaveEmail}>
            <h2>Электронная почта</h2>
            <p className="settings-hint">
              Email виден только вам и не показывается другим пользователям.
            </p>
            <label className="form-field">
              <span>Email</span>
              <input
                type="email"
                value={emailInput}
                onChange={(event) => setEmailInput(event.target.value)}
                required
              />
            </label>
            <button className="btn-secondary" type="submit" disabled={settingsBusy}>
              Изменить email
            </button>
          </form>

          <form className="settings-card" onSubmit={handleSavePassword}>
            <h2>Смена пароля</h2>
            <label className="form-field">
              <span>Новый пароль</span>
              <input
                type="password"
                minLength={6}
                placeholder="Не менее 6 символов"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                required
              />
            </label>
            <label className="form-field">
              <span>Повторите пароль</span>
              <input
                type="password"
                minLength={6}
                placeholder="Повторите новый пароль"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                required
              />
            </label>
            <button className="btn-secondary" type="submit" disabled={settingsBusy}>
              Обновить пароль
            </button>
          </form>

          <div className="settings-card danger-zone">
            <h2>Удаление аккаунта</h2>
            <p className="settings-hint">
              Все ваши объявления, фотографии, избранное и переписки будут безвозвратно удалены.
            </p>
            <label className="form-field">
              <span>Введите слово УДАЛИТЬ для подтверждения</span>
              <input
                type="text"
                placeholder="УДАЛИТЬ"
                value={deleteConfirmText}
                onChange={(event) => setDeleteConfirmText(event.target.value)}
              />
            </label>
            <button
              className="btn-danger"
              type="button"
              disabled={settingsBusy}
              onClick={() => void handleDeleteAccount()}
            >
              Удалить аккаунт навсегда
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
