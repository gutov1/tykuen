# Тыкуэн

Локальная PWA-платформа для жителей Кабардино-Балкарской Республики: продать, отдать бесплатно или обменять вещи, предложить услуги и договориться напрямую.

> Люди помогают людям находить вещи и услуги рядом — без комиссий, доставки и лишней сложности.

Проект выполняется в рамках дисциплины «Основы технологии командной разработки программного обеспечения».

## Стек

TypeScript · React · Vite · Supabase (PostgreSQL, Auth, Storage, Realtime) · PWA · ESLint · Prettier · Vitest · Docker · GitHub Actions

## Запуск

Требуется Node.js 20+.

```bash
npm install
cp .env.example .env.local   # заполнить ключи Supabase, см. docs/SUPABASE_SETUP.md
npm run dev
```

Запуск через Docker Compose (`http://localhost:8080`):

```bash
docker compose up -d --build
```

| Команда                | Что делает                  |
| ---------------------- | --------------------------- |
| `npm run dev`          | Сервер разработки           |
| `npm run build`        | Production-сборка в `dist/` |
| `npm run lint`         | Проверка ESLint             |
| `npm run typecheck`    | Проверка типов TypeScript   |
| `npm test`             | Unit-тесты (Vitest)         |
| `npm run format`       | Форматирование Prettier     |
| `npm run format:check` | Проверка форматирования     |

## Структура репозитория

```
src/                  исходный код приложения и unit-тесты
tests/                интеграционные тесты
supabase/migrations/  миграции базы данных, RLS, триггеры, Storage и Realtime
docs/                 документация, решения, отчёты по лабораторным
public/               статические файлы, PWA manifest, иконки и Service Worker
.github/              шаблоны PR и issues, CI/CD (GitHub Actions)
PROJECT_CONTEXT.md    требования к продукту
CONTRIBUTING.md       правила командной разработки
```

## Как участвовать

Перед началом работы прочитайте [CONTRIBUTING.md](CONTRIBUTING.md): ветки, коммиты, стиль кода и code review.

## Команда

| Участник   | Роль                            |
| ---------- | ------------------------------- |
| Гутов Амир | Тимлид / Frontend               |
| Ахмат      | Backend / PostgreSQL / Supabase |
| Динара     | Тестировщик / Аналитик          |
| Амин       | UI/UX Дизайнер / Frontend       |
