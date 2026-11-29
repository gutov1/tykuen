-- Увеличение суточного лимита публикаций с 1 до 5 объявлений за 24 часа.
create or replace function public.check_listing_limits_before_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  recent_count integer;
  active_total integer;
begin
  select count(*)
  into recent_count
  from public.listing_creation_log lcl
  where lcl.user_id = new.owner_id
    and lcl.created_at > now() - interval '24 hours';

  if recent_count >= 5 then
    raise exception 'DAILY_LISTING_LIMIT: Можно размещать не более 5 объявлений за 24 часа (попробуйте позже)'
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
