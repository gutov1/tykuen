import type { DealType } from '../types/marketplace';

export type CategoryIconName =
  | 'all'
  | 'apparel'
  | 'electronics'
  | 'home'
  | 'furniture'
  | 'car'
  | 'moto'
  | 'gaming'
  | 'books'
  | 'kids'
  | 'pets'
  | 'sport'
  | 'music'
  | 'beauty'
  | 'tools'
  | 'garden'
  | 'box'
  | 'construction'
  | 'education'
  | 'beauty_care'
  | 'photo_video'
  | 'auto_service'
  | 'it_tech'
  | 'delivery'
  | 'tailoring'
  | 'services_other'
  | 'default';

export type AppIconName =
  | 'pin'
  | 'search'
  | 'arrowUpRight'
  | 'arrowDownRight'
  | 'arrowLeft'
  | 'arrowRight'
  | 'chevronLeft'
  | 'chevronRight'
  | 'close'
  | 'plus'
  | 'check'
  | 'flag'
  | 'message'
  | 'user'
  | 'grid'
  | 'settings'
  | 'loader'
  | 'smile'
  | 'sparkles'
  | 'sun'
  | 'package'
  | 'tag'
  | 'alert';

interface HeartIconProps {
  filled?: boolean;
  size?: number;
  className?: string;
}

/** Математически симметричная векторная иконка сердца для избранного. */
export function HeartIcon({ filled = false, size = 16, className }: HeartIconProps) {
  return (
    <svg
      className={className ? `ui-svg ${className}` : 'ui-svg'}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 20.25C11.6 20.25 4.2 14.95 3.35 10.3C2.8 7.3 4.85 4.75 7.85 4.75C9.7 4.75 11.2 5.75 12 7.15C12.8 5.75 14.3 4.75 16.15 4.75C19.15 4.75 21.2 7.3 20.65 10.3C19.8 14.95 12.4 20.25 12 20.25Z" />
    </svg>
  );
}

interface CategoryIconProps {
  icon: CategoryIconName;
  size?: number;
  className?: string;
}

/** Векторные иконки категорий товаров и услуг в единой линейной стилистике. */
export function CategoryIcon({ icon, size = 15, className }: CategoryIconProps) {
  return (
    <svg
      className={className ? `ui-svg ${className}` : 'ui-svg'}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {renderCategoryPath(icon)}
    </svg>
  );
}

function renderCategoryPath(icon: CategoryIconName) {
  switch (icon) {
    case 'all':
      return (
        <>
          <rect x="4" y="4" width="6.5" height="6.5" rx="1.75" />
          <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.75" />
          <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.75" />
          <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.75" />
        </>
      );
    case 'apparel':
      return <path d="M9 4.5Q12 7.8 15 4.5L20.5 7l-2 4.2-2.5-1V19.5H8V10.2l-2.5 1L3.5 7 9 4.5Z" />;
    case 'electronics':
      return (
        <>
          <rect x="7" y="2.75" width="10" height="18.5" rx="2.2" />
          <path d="M10.5 5.5h3M11.5 18.25h1" />
        </>
      );
    case 'home':
      return (
        <>
          <path d="M3.5 10.75 12 3.75l8.5 7" />
          <path d="M5.5 9.25V19.5a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V9.25" />
          <path d="M9.75 20.5v-5.75a1 1 0 0 1 1-1h2.5a1 1 0 0 1 1 1v5.75" />
        </>
      );
    case 'furniture':
      return (
        <>
          <path d="M5 11V7.5A2.5 2.5 0 0 1 7.5 5h9A2.5 2.5 0 0 1 19 7.5V11" />
          <path d="M3.5 11.5A1.5 1.5 0 0 1 5 10a1.5 1.5 0 0 1 1.5 1.5V14h11v-2.5A1.5 1.5 0 0 1 19 10a1.5 1.5 0 0 1 1.5 1.5V17a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 17v-5.5Z" />
          <path d="M6.5 18.5V20M17.5 18.5V20" />
        </>
      );
    case 'car':
      return (
        <>
          <path d="M5 11.5 6.8 6.4A2 2 0 0 1 8.7 5h6.6a2 2 0 0 1 1.9 1.4L19 11.5" />
          <rect x="3.5" y="11.5" width="17" height="5.5" rx="1.8" />
          <path d="M5.5 17v2M18.5 17v2" />
          <circle cx="7" cy="14.25" r="0.9" fill="currentColor" stroke="none" />
          <circle cx="17" cy="14.25" r="0.9" fill="currentColor" stroke="none" />
        </>
      );
    case 'moto':
      return (
        <>
          <circle cx="6.25" cy="16.5" r="3" />
          <circle cx="17.75" cy="16.5" r="3" />
          <path d="M6.25 16.5H11l3-6h2.75l1 6M14 10.5l-1.5-2.5H10M15.5 7.5h2.25M8.5 11.5h3.5" />
        </>
      );
    case 'gaming':
      return (
        <>
          <path d="M6.5 7.5h11a3.5 3.5 0 0 1 3.4 4.3l-.9 4A2.5 2.5 0 0 1 17.5 18c-.9 0-1.7-.45-2.15-1.2l-.85-1.3h-5l-.85 1.3A2.5 2.5 0 0 1 6.5 18a2.5 2.5 0 0 1-2.5-2.2l-.9-4a3.5 3.5 0 0 1 3.4-4.3Z" />
          <path d="M7.5 10.5v3M6 12h3" />
          <circle cx="15.5" cy="11.25" r="0.85" fill="currentColor" stroke="none" />
          <circle cx="17.75" cy="12.75" r="0.85" fill="currentColor" stroke="none" />
        </>
      );
    case 'books':
      return (
        <>
          <path d="M12 6.5c-1.8-1.4-4.6-2-8-2v13c3.4 0 6.2.6 8 2 1.8-1.4 4.6-2 8-2v-13c-3.4 0-6.2.6-8 2Z" />
          <path d="M12 6.5v13" />
        </>
      );
    case 'kids':
      return (
        <>
          <circle cx="8" cy="18.75" r="1.75" />
          <circle cx="16.5" cy="18.75" r="1.75" />
          <path d="M5.5 10.5h13a1.5 1.5 0 0 1 1.4 2l-1.2 3.2A2 2 0 0 1 16.8 17H8.2a2 2 0 0 1-1.9-1.4L4.8 7.5H3" />
          <path d="M12 10.5V5.25a5.25 5.25 0 0 1 5.25 5.25" />
        </>
      );
    case 'pets':
      return (
        <>
          <circle cx="6.25" cy="10.25" r="1.5" />
          <circle cx="9.75" cy="6.75" r="1.5" />
          <circle cx="14.25" cy="6.75" r="1.5" />
          <circle cx="17.75" cy="10.25" r="1.5" />
          <path d="M12 11.25c-2.6 0-4.75 2.2-4.75 4.45 0 1.45 1.05 2.55 2.45 2.55.8 0 1.5-.35 2.3-.35s1.5.35 2.3.35c1.4 0 2.45-1.1 2.45-2.55 0-2.25-2.15-4.45-4.75-4.45Z" />
        </>
      );
    case 'sport':
      return (
        <>
          <circle cx="5.75" cy="16.25" r="3.25" />
          <circle cx="18.25" cy="16.25" r="3.25" />
          <path d="M5.75 16.25 10 9.5h5.25l3 6.75M10 9.5l2 6.75h6.25M9 7.5h2.5M14.75 7.5h2" />
        </>
      );
    case 'music':
      return (
        <>
          <path d="M9 17.5V6.25l10-1.75v11.25" />
          <circle cx="6.75" cy="17.5" r="2.25" />
          <circle cx="16.75" cy="15.75" r="2.25" />
          <path d="M9 9.75 19 8" />
        </>
      );
    case 'beauty':
      return (
        <>
          <path d="M6.5 4.5h11l3 4.5L12 19.5 3.5 9l3-4.5Z" />
          <path d="M3.5 9h17M8.5 4.5 7.25 9 12 19.5 16.75 9 15.5 4.5" />
        </>
      );
    case 'tools':
      return (
        <path d="M17.2 3.7 15 5.9 18.1 9l2.2-2.2a4.5 4.5 0 0 1-6.5 5L7.1 18.5a1.75 1.75 0 0 1-2.5-2.5l6.7-6.7a4.5 4.5 0 0 1 5.9-5.6Z" />
      );
    case 'garden':
      return (
        <>
          <path d="M5 19C5 10.5 11.5 5 19.5 4.5 19 12.5 13.5 19 5 19Z" />
          <path d="M4 20 13.5 10.5" />
        </>
      );
    case 'box':
      return (
        <>
          <path d="M12 3.25 20 7.5v9L12 20.75 4 16.5v-9L12 3.25Z" />
          <path d="M4 7.5 12 11.75 20 7.5M12 11.75v9M8 5.4l8 4.25" />
        </>
      );
    case 'construction':
      return (
        <>
          <path d="M6.5 5h7.25c2.25 0 3.75 1.1 4.5 2.75-1.15-.25-2.2.15-2.75 1H6.5V5Z" />
          <path d="M10 8.75V19a1.5 1.5 0 0 0 3 0V8.75" />
        </>
      );
    case 'education':
      return (
        <>
          <path d="M3 9.5 12 5l9 4.5-9 4.5-9-4.5Z" />
          <path d="M7 11.5v4.75c0 1.4 2.25 2.75 5 2.75s5-1.35 5-2.75V11.5M20 10.25v5.5" />
        </>
      );
    case 'beauty_care':
      return (
        <>
          <circle cx="6.5" cy="7" r="2.5" />
          <circle cx="6.5" cy="17" r="2.5" />
          <path d="M8.5 8.5 19.5 16.5M8.5 15.5 19.5 7.5" />
        </>
      );
    case 'photo_video':
      return (
        <>
          <path d="M4.5 7.5h3l1.75-2.25h5.5L16.5 7.5h3a1.75 1.75 0 0 1 1.75 1.75v8.5a1.75 1.75 0 0 1-1.75 1.75h-15a1.75 1.75 0 0 1-1.75-1.75v-8.5A1.75 1.75 0 0 1 4.5 7.5Z" />
          <circle cx="12" cy="13.25" r="3.25" />
        </>
      );
    case 'auto_service':
      return (
        <>
          <circle cx="12" cy="12" r="8.5" />
          <circle cx="12" cy="12" r="2" />
          <path d="M4 10.5 10.1 11.6M20 10.5l-6.1 1.1M12 14v6.5" />
        </>
      );
    case 'it_tech':
      return (
        <>
          <rect x="4.5" y="5" width="15" height="10.5" rx="1.5" />
          <path d="M2.5 18.5h19" />
        </>
      );
    case 'delivery':
      return (
        <>
          <path d="M5 16.5H3V7h11v9.5H9M14 10h4.2l2.8 3v3.5h-1.75M14 16.5h1.25" />
          <circle cx="7" cy="17.5" r="2" />
          <circle cx="17.25" cy="17.5" r="2" />
        </>
      );
    case 'tailoring':
      return (
        <>
          <path d="M19.5 4.5 5.5 18.5" />
          <path d="M16.5 7.5c3.5 3 1.5 6.5-2.5 6.5s-5 2.5-3 5" />
        </>
      );
    case 'services_other':
    case 'default':
      return (
        <path d="M12 3c.65 4.75 4.25 8.35 9 9-4.75.65-8.35 4.25-9 9-.65-4.75-4.25-8.35-9-9 4.75-.65 8.35-4.25 9-9Z" />
      );
  }
}

interface DealIconProps {
  deal: DealType;
  size?: number;
  className?: string;
}

/** Иконки способов сделки (продажа, обмен, бесплатно) без эмодзи. */
export function DealIcon({ deal, size = 12, className }: DealIconProps) {
  return (
    <svg
      className={className ? `ui-svg ${className}` : 'ui-svg'}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {deal === 'sell' && (
        <>
          <path d="M12.5 3.5H5.5a2 2 0 0 0-2 2v7l8.2 8.2a1.8 1.8 0 0 0 2.55 0l6.45-6.45a1.8 1.8 0 0 0 0-2.55L12.5 3.5Z" />
          <circle cx="7.75" cy="7.75" r="1.15" fill="currentColor" stroke="none" />
        </>
      )}
      {deal === 'barter' && (
        <>
          <path d="M16.5 4.5 20 8l-3.5 3.5M4 8h16" />
          <path d="M7.5 19.5 4 16l3.5-3.5M20 16H4" />
        </>
      )}
      {deal === 'free' && (
        <>
          <rect x="3.5" y="8" width="17" height="4" rx="1" />
          <path d="M5 12v7.5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V12M12 8v12.5" />
          <path d="M12 8H8.75a2.25 2.25 0 1 1 0-4.5C11 3.5 12 8 12 8ZM12 8h3.25a2.25 2.25 0 1 0 0-4.5C13 3.5 12 8 12 8Z" />
        </>
      )}
    </svg>
  );
}

interface AppIconProps {
  name: AppIconName;
  size?: number;
  className?: string;
}

/** Базовые интерфейсные иконки приложения в единой линейной стилистике. */
export function AppIcon({ name, size = 16, className }: AppIconProps) {
  return (
    <svg
      className={className ? `ui-svg ${className}` : 'ui-svg'}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {renderAppIconPath(name)}
    </svg>
  );
}

function renderAppIconPath(name: AppIconName) {
  switch (name) {
    case 'pin':
      return (
        <>
          <path d="M12 20.5s6-5.5 6-10.5a6 6 0 1 0-12 0c0 5 6 10.5 6 10.5Z" />
          <circle cx="12" cy="10" r="2.2" />
        </>
      );
    case 'search':
      return (
        <>
          <circle cx="11" cy="11" r="6.75" />
          <path d="m16 16 4.25 4.25" />
        </>
      );
    case 'arrowUpRight':
      return <path d="M7 17 17 7M9 7h8v8" />;
    case 'arrowDownRight':
      return <path d="M7 7l10 10M17 9v8H9" />;
    case 'arrowLeft':
      return <path d="M19 12H5M11 6l-6 6 6 6" />;
    case 'arrowRight':
      return <path d="M5 12h14M13 6l6 6-6 6" />;
    case 'chevronLeft':
      return <path d="M14.5 6 8.5 12l6 6" />;
    case 'chevronRight':
      return <path d="M9.5 6l6 6-6 6" />;
    case 'close':
      return <path d="M6.5 6.5 17.5 17.5M17.5 6.5l-11 11" />;
    case 'plus':
      return <path d="M12 5v14M5 12h14" />;
    case 'check':
      return <path d="M5.5 12.5 10 17l8.5-9.5" />;
    case 'flag':
      return (
        <>
          <path d="M5 20.5V4.5" />
          <path d="M5 5h12.5l-2.25 3.75L17.5 12.5H5" />
        </>
      );
    case 'message':
      return <path d="M5 6.5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H9.5l-4.5 3.5V6.5Z" />;
    case 'user':
      return (
        <>
          <circle cx="12" cy="8.25" r="3.5" />
          <path d="M5.25 19.5c.9-3.25 3.5-5 6.75-5s5.85 1.75 6.75 5" />
        </>
      );
    case 'grid':
      return (
        <>
          <rect x="4" y="4" width="6.5" height="6.5" rx="1.75" />
          <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.75" />
          <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.75" />
          <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.75" />
        </>
      );
    case 'settings':
      return (
        <>
          <circle cx="12" cy="12" r="3" />
          <path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6 18 18M18 6l-1.4 1.4M7.4 16.6 6 18" />
        </>
      );
    case 'loader':
      return <path d="M12 4a8 8 0 1 1-6.93 4" />;
    case 'smile':
      return (
        <>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M9 14.5a4 4 0 0 0 6 0" />
          <circle cx="9.25" cy="10" r="0.85" fill="currentColor" stroke="none" />
          <circle cx="14.75" cy="10" r="0.85" fill="currentColor" stroke="none" />
        </>
      );
    case 'sparkles':
      return (
        <path d="M12 3c.65 4.75 4.25 8.35 9 9-4.75.65-8.35 4.25-9 9-.65-4.75-4.25-8.35-9-9 4.75-.65 8.35-4.25 9-9Z" />
      );
    case 'sun':
      return (
        <>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4" />
        </>
      );
    case 'package':
      return (
        <>
          <path d="M12 3.25 20 7.5v9L12 20.75 4 16.5v-9L12 3.25Z" />
          <path d="M4 7.5 12 11.75 20 7.5M12 11.75v9M8 5.4l8 4.25" />
        </>
      );
    case 'tag':
      return (
        <>
          <path d="M12.5 3.5H5.5a2 2 0 0 0-2 2v7l8.2 8.2a1.8 1.8 0 0 0 2.55 0l6.45-6.45a1.8 1.8 0 0 0 0-2.55L12.5 3.5Z" />
          <circle cx="7.75" cy="7.75" r="1.15" fill="currentColor" stroke="none" />
        </>
      );
    case 'alert':
      return (
        <>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M12 8v4.5M12 16h.01" />
        </>
      );
  }
}

/** Минималистичная фирменная векторная иллюстрация сумки-шоппера для главного экрана. */
export function HeroToteIllustration() {
  return (
    <svg className="hero-tote-svg" viewBox="0 0 220 220" fill="none" aria-hidden="true">
      <path
        d="M80 76V55c0-16.5 13.5-30 30-30s30 13.5 30 30v21"
        stroke="#20271f"
        strokeWidth="8.5"
        strokeLinecap="round"
      />
      <path
        d="M92 76V59c0-10.5 8-19 18-19s18 8.5 18 19v17"
        stroke="#7ba52b"
        strokeWidth="4"
        strokeLinecap="round"
        opacity="0.45"
      />
      <path
        d="M46 76h128l11 102c1.2 11.2-7.5 21-18.8 21H53.8c-11.3 0-20-9.8-18.8-21L46 76Z"
        fill="#ffffff"
        stroke="#20271f"
        strokeWidth="7.5"
        strokeLinejoin="round"
      />
      <path
        d="M48.5 154h123l2.6 24c.9 8.2-5.5 15-13.8 15H59.7c-8.3 0-14.7-6.8-13.8-15l2.6-24Z"
        fill="#e9f4d6"
      />
      <rect
        x="72"
        y="102"
        width="76"
        height="56"
        rx="12"
        fill="#c7f36b"
        stroke="#20271f"
        strokeWidth="5.5"
      />
      <path d="M96 122h28M110 122v22" stroke="#20271f" strokeWidth="6.5" strokeLinecap="round" />
      <circle cx="125" cy="141" r="4" fill="#20271f" />
    </svg>
  );
}
