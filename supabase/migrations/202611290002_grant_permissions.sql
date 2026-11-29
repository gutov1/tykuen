-- Выдача явных табличных прав и разделение политик anon / authenticated для корректного чтения ленты.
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
