-- Основная миграция Тыкуэн: объявления, фотографии, избранное, чаты, жалобы, лимиты, Storage и Realtime.

create extension if not exists pgcrypto;

-- 1. Профили: публичные поля (имя, населённый пункт, дата регистрации) доступны для просмотра в карточках объявлений.
-- Email хранится исключительно в auth.users и никогда не попадает в public.profiles.
drop policy if exists "Profiles are visible to authenticated users" on public.profiles;
drop policy if exists "Profiles are publicly visible" on public.profiles;
create policy "Profiles are publicly visible"
  on public.profiles
  for select
  to anon, authenticated
  using (true);

-- 2. Таблица объявлений (товары и услуги).
create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('product', 'service')),
  title text not null check (char_length(trim(title)) between 3 and 120),
  category text not null check (char_length(trim(category)) between 2 and 80),
  description text not null check (char_length(trim(description)) between 10 and 3000),
  settlement text not null check (char_length(trim(settlement)) between 2 and 100),
  district text null check (district is null or char_length(trim(district)) <= 80),
  deal_types text[] not null,
  price_type text not null check (price_type in ('fixed', 'negotiable', 'offer', 'free')),
  price integer null check (price is null or (price >= 1 and price <= 100000000)),
  barter_target text null check (barter_target is null or char_length(trim(barter_target)) <= 500),
  service_terms text null check (service_terms is null or char_length(trim(service_terms)) <= 120),
  status text not null default 'active' check (status in ('active', 'sold')),
  sold_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint listings_deal_types_valid check (
    array_length(deal_types, 1) between 1 and 2
    and deal_types <@ array['sell', 'barter', 'free']::text[]
    and (not ('free' = any(deal_types)) or array_length(deal_types, 1) = 1)
    and (kind <> 'service' or not ('barter' = any(deal_types)))
  ),
  constraint listings_price_consistency check (
    (price_type = 'fixed' and price is not null and price >= 1)
    or (price_type <> 'fixed' and price is null)
  ),
  constraint listings_free_consistency check (
    not ('free' = any(deal_types)) or (price_type = 'free' and price is null)
  ),
  constraint listings_barter_target_required check (
    not ('barter' = any(deal_types))
    or (barter_target is not null and char_length(trim(barter_target)) >= 3)
  ),
  constraint listings_service_terms_required check (
    kind <> 'service'
    or (service_terms is not null and char_length(trim(service_terms)) >= 2)
  )
);

create index if not exists listings_status_created_idx
  on public.listings (status, created_at desc);

create index if not exists listings_owner_status_created_idx
  on public.listings (owner_id, status, created_at desc);

create index if not exists listings_settlement_status_created_idx
  on public.listings (settlement, status, created_at desc);

create index if not exists listings_kind_category_status_idx
  on public.listings (kind, category, status, created_at desc);

-- 3. Фотографии объявлений (до 5 шт., только внешние HTTPS URL из Storage).
create table if not exists public.listing_images (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  storage_path text not null check (char_length(trim(storage_path)) >= 5),
  public_url text not null check (public_url ~ '^https?://'),
  position smallint not null default 0 check (position >= 0 and position < 5),
  created_at timestamptz not null default now()
);

create index if not exists listing_images_listing_position_idx
  on public.listing_images (listing_id, position asc);

-- 4. Журнал публикаций для строгого соблюдения лимита «1 объявление за 24 часа» даже после удаления объявления.
create table if not exists public.listing_creation_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  listing_id uuid null,
  created_at timestamptz not null default now()
);

create index if not exists listing_creation_log_user_created_idx
  on public.listing_creation_log (user_id, created_at desc);

-- 5. Избранное.
create table if not exists public.favorites (
  user_id uuid not null references public.profiles(id) on delete cascade,
  listing_id uuid not null references public.listings(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);

create index if not exists favorites_user_created_idx
  on public.favorites (user_id, created_at desc);

-- 6. Личные текстовые чаты.
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid null references public.listings(id) on delete set null,
  initiator_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint conversations_different_participants check (initiator_id <> recipient_id)
);

create unique index if not exists conversations_listing_pair_uidx
  on public.conversations (
    listing_id,
    least(initiator_id, recipient_id),
    greatest(initiator_id, recipient_id)
  )
  where listing_id is not null;

create unique index if not exists conversations_direct_pair_uidx
  on public.conversations (
    least(initiator_id, recipient_id),
    greatest(initiator_id, recipient_id)
  )
  where listing_id is null;

create index if not exists conversations_updated_idx
  on public.conversations (updated_at desc);

create table if not exists public.conversation_participants (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  last_read_at timestamptz null,
  primary key (conversation_id, user_id)
);

create index if not exists conversation_participants_user_idx
  on public.conversation_participants (user_id, conversation_id);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 2000),
  read_at timestamptz null,
  created_at timestamptz not null default now()
);

create index if not exists messages_conversation_created_idx
  on public.messages (conversation_id, created_at asc);

create index if not exists messages_unread_idx
  on public.messages (conversation_id, sender_id, read_at)
  where read_at is null;

-- 7. Жалобы на объявления (для будущей модерации, без админ-панели на текущем этапе).
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null check (
    reason in ('prohibited', 'fraud', 'spam', 'wrong_info', 'offensive', 'other')
  ),
  comment text null check (comment is null or char_length(trim(comment)) <= 1000),
  status text not null default 'open' check (status in ('open', 'reviewed', 'resolved', 'dismissed')),
  created_at timestamptz not null default now()
);

create unique index if not exists reports_listing_reporter_uidx
  on public.reports (listing_id, reporter_id);

-- 8. Row Level Security.
alter table public.listings enable row level security;
alter table public.listing_images enable row level security;
alter table public.listing_creation_log enable row level security;
alter table public.favorites enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_participants enable row level security;
alter table public.messages enable row level security;
alter table public.reports enable row level security;

-- Политики listings
drop policy if exists "Listings visible when active, owned, or linked to user chat" on public.listings;
drop policy if exists "Anon users can view active listings" on public.listings;
drop policy if exists "Authenticated users can view accessible listings" on public.listings;

create policy "Anon users can view active listings"
  on public.listings
  for select
  to anon
  using (status = 'active');

create policy "Authenticated users can view accessible listings"
  on public.listings
  for select
  to authenticated
  using (
    status = 'active'
    or auth.uid() = owner_id
    or exists (
      select 1
      from public.conversations c
      where c.listing_id = listings.id
        and (c.initiator_id = auth.uid() or c.recipient_id = auth.uid())
    )
  );

drop policy if exists "Authenticated users can create own listings" on public.listings;
create policy "Authenticated users can create own listings"
  on public.listings
  for insert
  to authenticated
  with check (auth.uid() = owner_id);

drop policy if exists "Owners can update own listings" on public.listings;
create policy "Owners can update own listings"
  on public.listings
  for update
  to authenticated
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

drop policy if exists "Owners can delete own listings" on public.listings;
create policy "Owners can delete own listings"
  on public.listings
  for delete
  to authenticated
  using (auth.uid() = owner_id);

-- Политики listing_images
drop policy if exists "Listing images follow listing visibility" on public.listing_images;
drop policy if exists "Anon users can view active listing images" on public.listing_images;
drop policy if exists "Authenticated users can view accessible listing images" on public.listing_images;

create policy "Anon users can view active listing images"
  on public.listing_images
  for select
  to anon
  using (
    exists (
      select 1
      from public.listings l
      where l.id = listing_id
        and l.status = 'active'
    )
  );

create policy "Authenticated users can view accessible listing images"
  on public.listing_images
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.listings l
      where l.id = listing_id
        and (
          l.status = 'active'
          or l.owner_id = auth.uid()
          or exists (
            select 1
            from public.conversations c
            where c.listing_id = l.id
              and (c.initiator_id = auth.uid() or c.recipient_id = auth.uid())
          )
        )
    )
  );

drop policy if exists "Owners can manage images of own listings" on public.listing_images;
create policy "Owners can manage images of own listings"
  on public.listing_images
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.listings l
      where l.id = listing_id
        and l.owner_id = auth.uid()
    )
  );

drop policy if exists "Owners can update images of own listings" on public.listing_images;
create policy "Owners can update images of own listings"
  on public.listing_images
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.listings l
      where l.id = listing_id
        and l.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.listings l
      where l.id = listing_id
        and l.owner_id = auth.uid()
    )
  );

drop policy if exists "Owners can delete images of own listings" on public.listing_images;
create policy "Owners can delete images of own listings"
  on public.listing_images
  for delete
  to authenticated
  using (
    exists (
      select 1
      from public.listings l
      where l.id = listing_id
        and l.owner_id = auth.uid()
    )
  );

-- Политики listing_creation_log (только чтение своих записей; вставка/удаление напрямую запрещены)
drop policy if exists "Users can read own creation log" on public.listing_creation_log;
create policy "Users can read own creation log"
  on public.listing_creation_log
  for select
  to authenticated
  using (auth.uid() = user_id);

-- Политики favorites
drop policy if exists "Users can read own favorites" on public.favorites;
create policy "Users can read own favorites"
  on public.favorites
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can add active listings to favorites" on public.favorites;
create policy "Users can add active listings to favorites"
  on public.favorites
  for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1
      from public.listings l
      where l.id = listing_id
        and l.status = 'active'
    )
  );

drop policy if exists "Users can remove own favorites" on public.favorites;
create policy "Users can remove own favorites"
  on public.favorites
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- Политики conversations
drop policy if exists "Participants can view conversations" on public.conversations;
create policy "Participants can view conversations"
  on public.conversations
  for select
  to authenticated
  using (auth.uid() = initiator_id or auth.uid() = recipient_id);

drop policy if exists "Authenticated users can start conversations" on public.conversations;
create policy "Authenticated users can start conversations"
  on public.conversations
  for insert
  to authenticated
  with check (
    auth.uid() = initiator_id
    and initiator_id <> recipient_id
  );

-- Политики conversation_participants
drop policy if exists "Participants can view conversation membership" on public.conversation_participants;
create policy "Participants can view conversation membership"
  on public.conversation_participants
  for select
  to authenticated
  using (
    user_id = auth.uid()
    or exists (
      select 1
      from public.conversations c
      where c.id = conversation_id
        and (c.initiator_id = auth.uid() or c.recipient_id = auth.uid())
    )
  );

drop policy if exists "Participants can update own read cursor" on public.conversation_participants;
create policy "Participants can update own read cursor"
  on public.conversation_participants
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Политики messages
drop policy if exists "Participants can read conversation messages" on public.messages;
create policy "Participants can read conversation messages"
  on public.messages
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.conversations c
      where c.id = conversation_id
        and (c.initiator_id = auth.uid() or c.recipient_id = auth.uid())
    )
  );

drop policy if exists "Participants can send messages" on public.messages;
create policy "Participants can send messages"
  on public.messages
  for insert
  to authenticated
  with check (
    sender_id = auth.uid()
    and exists (
      select 1
      from public.conversations c
      where c.id = conversation_id
        and (c.initiator_id = auth.uid() or c.recipient_id = auth.uid())
    )
  );

drop policy if exists "Recipients can mark incoming messages as read" on public.messages;
create policy "Recipients can mark incoming messages as read"
  on public.messages
  for update
  to authenticated
  using (
    sender_id <> auth.uid()
    and exists (
      select 1
      from public.conversations c
      where c.id = conversation_id
        and (c.initiator_id = auth.uid() or c.recipient_id = auth.uid())
    )
  )
  with check (
    sender_id <> auth.uid()
    and exists (
      select 1
      from public.conversations c
      where c.id = conversation_id
        and (c.initiator_id = auth.uid() or c.recipient_id = auth.uid())
    )
  );

-- Политики reports
drop policy if exists "Users can submit reports" on public.reports;
create policy "Users can submit reports"
  on public.reports
  for insert
  to authenticated
  with check (auth.uid() = reporter_id);

drop policy if exists "Users can read own reports" on public.reports;
create policy "Users can read own reports"
  on public.reports
  for select
  to authenticated
  using (auth.uid() = reporter_id);

-- 9. Триггеры бизнес-ограничений и целостности данных.

create or replace function public.check_listing_limits_before_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  recent_created_at timestamptz;
  active_total integer;
begin
  select lcl.created_at
  into recent_created_at
  from public.listing_creation_log lcl
  where lcl.user_id = new.owner_id
    and lcl.created_at > now() - interval '24 hours'
  order by lcl.created_at desc
  limit 1;

  if found then
    raise exception 'DAILY_LISTING_LIMIT: Можно размещать не более 1 объявления за 24 часа (попробуйте позже)'
      using errcode = 'P0001';
  end if;

  select count(*)
  into active_total
  from public.listings l
  where l.owner_id = new.owner_id
    and l.status = 'active';

  if active_total >= 50 then
    raise exception 'ACTIVE_LISTINGS_LIMIT: Достигнут максимум в 50 активных объявлений'
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

drop trigger if exists listings_enforce_limits_insert on public.listings;
create trigger listings_enforce_limits_insert
  before insert on public.listings
  for each row execute procedure public.check_listing_limits_before_insert();

create or replace function public.log_listing_creation_after_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.listing_creation_log (user_id, listing_id, created_at)
  values (new.owner_id, new.id, new.created_at);
  return new;
end;
$$;

drop trigger if exists listings_record_creation_log on public.listings;
create trigger listings_record_creation_log
  after insert on public.listings
  for each row execute procedure public.log_listing_creation_after_insert();

create or replace function public.protect_listing_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  active_total integer;
begin
  -- Редактирование никогда не меняет автора и дату создания (не поднимает объявление вверх ленты).
  new.owner_id = old.owner_id;
  new.created_at = old.created_at;
  new.updated_at = now();

  if new.status = 'sold' and old.status <> 'sold' then
    new.sold_at = now();
  elsif new.status = 'active' and old.status <> 'active' then
    new.sold_at = null;
    select count(*)
    into active_total
    from public.listings l
    where l.owner_id = new.owner_id
      and l.status = 'active'
      and l.id <> new.id;
    if active_total >= 50 then
      raise exception 'ACTIVE_LISTINGS_LIMIT: Достигнут максимум в 50 активных объявлений'
        using errcode = 'P0001';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists listings_protect_update on public.listings;
create trigger listings_protect_update
  before update on public.listings
  for each row execute procedure public.protect_listing_update();

create or replace function public.enforce_max_listing_images()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  image_count integer;
begin
  select count(*)
  into image_count
  from public.listing_images li
  where li.listing_id = new.listing_id;

  if image_count >= 5 then
    raise exception 'MAX_LISTING_IMAGES: К объявлению можно прикрепить не более 5 фотографий'
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

drop trigger if exists listing_images_enforce_max on public.listing_images;
create trigger listing_images_enforce_max
  before insert on public.listing_images
  for each row execute procedure public.enforce_max_listing_images();

create or replace function public.sync_conversation_participants()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.conversation_participants (conversation_id, user_id)
  values
    (new.id, new.initiator_id),
    (new.id, new.recipient_id)
  on conflict (conversation_id, user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists conversations_sync_participants on public.conversations;
create trigger conversations_sync_participants
  after insert on public.conversations
  for each row execute procedure public.sync_conversation_participants();

create or replace function public.touch_conversation_on_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.conversations
  set updated_at = new.created_at
  where id = new.conversation_id;
  return new;
end;
$$;

drop trigger if exists messages_touch_conversation on public.messages;
create trigger messages_touch_conversation
  after insert on public.messages
  for each row execute procedure public.touch_conversation_on_message();

create or replace function public.protect_message_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Получатель может только отметить сообщение прочитанным, без изменения текста и метаданных.
  new.id = old.id;
  new.conversation_id = old.conversation_id;
  new.sender_id = old.sender_id;
  new.body = old.body;
  new.created_at = old.created_at;
  if new.read_at is null then
    new.read_at = old.read_at;
  end if;
  return new;
end;
$$;

drop trigger if exists messages_protect_update on public.messages;
create trigger messages_protect_update
  before update on public.messages
  for each row execute procedure public.protect_message_update();

-- 10. Безопасные RPC-функции.

create or replace function public.get_or_create_conversation(
  p_recipient_id uuid,
  p_listing_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_conversation_id uuid;
  v_target_recipient uuid := p_recipient_id;
  v_listing_owner uuid;
begin
  if v_uid is null then
    raise exception 'UNAUTHORIZED: Необходимо войти в аккаунт' using errcode = '42501';
  end if;

  if p_listing_id is not null then
    select l.owner_id into v_listing_owner
    from public.listings l
    where l.id = p_listing_id;

    if not found then
      raise exception 'LISTING_NOT_FOUND: Объявление не найдено' using errcode = 'P0002';
    end if;

    v_target_recipient := v_listing_owner;
  end if;

  if v_target_recipient is null or v_target_recipient = v_uid then
    raise exception 'INVALID_RECIPIENT: Нельзя создать чат с самим собой' using errcode = '22023';
  end if;

  if p_listing_id is not null then
    select c.id into v_conversation_id
    from public.conversations c
    where c.listing_id = p_listing_id
      and least(c.initiator_id, c.recipient_id) = least(v_uid, v_target_recipient)
      and greatest(c.initiator_id, c.recipient_id) = greatest(v_uid, v_target_recipient)
    limit 1;
  else
    select c.id into v_conversation_id
    from public.conversations c
    where c.listing_id is null
      and least(c.initiator_id, c.recipient_id) = least(v_uid, v_target_recipient)
      and greatest(c.initiator_id, c.recipient_id) = greatest(v_uid, v_target_recipient)
    limit 1;
  end if;

  if v_conversation_id is not null then
    return v_conversation_id;
  end if;

  insert into public.conversations (listing_id, initiator_id, recipient_id)
  values (p_listing_id, v_uid, v_target_recipient)
  on conflict do nothing
  returning id into v_conversation_id;

  if v_conversation_id is null then
    if p_listing_id is not null then
      select c.id into v_conversation_id
      from public.conversations c
      where c.listing_id = p_listing_id
        and least(c.initiator_id, c.recipient_id) = least(v_uid, v_target_recipient)
        and greatest(c.initiator_id, c.recipient_id) = greatest(v_uid, v_target_recipient)
      limit 1;
    else
      select c.id into v_conversation_id
      from public.conversations c
      where c.listing_id is null
        and least(c.initiator_id, c.recipient_id) = least(v_uid, v_target_recipient)
        and greatest(c.initiator_id, c.recipient_id) = greatest(v_uid, v_target_recipient)
      limit 1;
    end if;
  end if;

  return v_conversation_id;
end;
$$;

grant execute on function public.get_or_create_conversation(uuid, uuid) to authenticated;

create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'UNAUTHORIZED: Необходимо войти в аккаунт' using errcode = '42501';
  end if;

  delete from auth.users where id = v_uid;
end;
$$;

grant execute on function public.delete_own_account() to authenticated;

-- 11. Supabase Storage для фотографий объявлений.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'listing-images',
  'listing-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Listing images are publicly readable" on storage.objects;
create policy "Listing images are publicly readable"
  on storage.objects
  for select
  to public
  using (bucket_id = 'listing-images');

drop policy if exists "Authenticated users can upload own listing images" on storage.objects;
create policy "Authenticated users can upload own listing images"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Authenticated users can update own listing images" on storage.objects;
create policy "Authenticated users can update own listing images"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Authenticated users can delete own listing images" on storage.objects;
create policy "Authenticated users can delete own listing images"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- 12. Realtime для чатов.
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'conversations'
  ) then
    alter publication supabase_realtime add table public.conversations;
  end if;
end;
$$;

-- 13. Явные права доступа на схему и таблицы для ролей anon и authenticated (дополнительно к RLS).
grant usage on schema public to anon, authenticated;

grant select on public.profiles to anon, authenticated;
grant insert, update on public.profiles to authenticated;

grant select on public.listings to anon, authenticated;
grant insert, update, delete on public.listings to authenticated;

grant select on public.listing_images to anon, authenticated;
grant insert, update, delete on public.listing_images to authenticated;

grant select on public.listing_creation_log to authenticated;

grant select, insert, delete on public.favorites to authenticated;
grant select, insert on public.conversations to authenticated;
grant select, update on public.conversation_participants to authenticated;
grant select, insert, update on public.messages to authenticated;
grant select, insert on public.reports to authenticated;
