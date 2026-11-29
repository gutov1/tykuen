# Настройка Supabase для Тыкуэн

## 1. Создай проект

Создай проект в Supabase и открой Project Settings → API. Скопируй Project URL и publishable key (или legacy anon key).

В корне проекта создай файл `.env.local` на основе `.env.example`:

```text
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
```

После изменения переменных перезапусти Vite. Файл `.env.local` не следует коммитить. Не используй service role key в браузере.

## 2. Настрой регистрацию

В Supabase открой Authentication → Providers → Email. Для соответствия требованиям проекта отключи подтверждение email (`Confirm email`). Тогда пользователь сможет зарегистрироваться и войти сразу после создания аккаунта.

В Authentication → URL Configuration укажи адрес локальной разработки `http://localhost:5173` в Site URL и Redirect URLs (для восстановления пароля). Для опубликованного сайта добавь его домен отдельно.

## 3. Примени миграции базы данных, RLS, Storage и Realtime

Открой **SQL Editor** в Supabase и последовательно выполни:

1. `supabase/migrations/202610120001_profiles.sql` — таблица `public.profiles`, базовые политики RLS и триггер создания профиля при регистрации.
2. `supabase/migrations/202611290001_marketplace_core.sql` — таблицы `listings`, `listing_images`, `listing_creation_log`, `favorites`, `conversations`, `conversation_participants`, `messages`, `reports`, триггеры ограничений («до 5 объявлений за 24 часа» даже при удалении и «до 50 активных объявлений»), RPC `get_or_create_conversation` и `delete_own_account`, публичный бакет `listing-images` в Storage с политиками RLS и публикация `supabase_realtime` для чата.
3. _(По желанию для презентации)_ Зарегистрируй хотя бы одного пользователя в интерфейсе и выполни `supabase/seed_demo.sql` — скрипт добавит 6 демонстрационных объявлений по городам КБР.

## 4. Проверь работу

1. Запусти `npm run dev`.
2. Нажми «Войти» и открой вкладку «Регистрация».
3. Введи имя, населённый пункт, email, пароль (не менее 6 символов) и повтор пароля.
4. Размести объявление с фотографиями, добавь чужое объявление в избранное, открой чат в реальном времени и проверь отметку «Продано».

## Важные ограничения

- Для входа, данных, Storage и чата используется реальный Supabase, а не локальная имитация.
- В браузере используется только publishable/anon key с включённым RLS.
- Ограничения публикаций (до 5 объявлений за 24 часа, 50 активных) и запрет редактирования чужих данных проверяются триггерами и RLS-политиками на уровне PostgreSQL.
