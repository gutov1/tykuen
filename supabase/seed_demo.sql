-- Необязательный скрипт наполнения демо-объявлениями КБР для презентации.
-- Выполнять ПОСЛЕ миграций и регистрации хотя бы одного пользователя в приложении.

do $$
declare
  v_owner_id uuid;
begin
  select id into v_owner_id
  from public.profiles
  order by created_at asc
  limit 1;

  if v_owner_id is null then
    raise notice 'Профили не найдены. Сначала зарегистрируй хотя бы одного пользователя через UI Тыкуэн.';
    return;
  end if;

  -- Временно отключаем суточный лимит только на время вставки стартового каталога.
  alter table public.listings disable trigger listings_enforce_limits_insert;

  insert into public.listings (
    owner_id, kind, title, category, description, settlement, district,
    deal_types, price_type, price, barter_target, service_terms, status
  )
  values
    (
      v_owner_id,
      'product',
      'Плёночный фотоаппарат Зенит-Е',
      'Электроника',
      'Полностью рабочий советский фотоаппарат с объективом Гелиос-44-2. Выдержки отрабатывает чётко, чехол в комплекте.',
      'Нальчик',
      'Центр',
      array['sell', 'barter'],
      'fixed',
      2500,
      'Обменяю на объектив М42 или штатив',
      null,
      'active'
    ),
    (
      v_owner_id,
      'product',
      'Комнатные растения: монстера и фикус',
      'Сад и дача',
      'Переезжаю и отдаю ухоженные домашние цветы в горшках. Самовывоз в районе центрального парка.',
      'Чегем',
      null,
      array['free'],
      'free',
      null,
      null,
      null,
      'active'
    ),
    (
      v_owner_id,
      'product',
      'Беспроводные наушники Sony WH-CH720N',
      'Электроника',
      'Отличный звук и шумоподавление, использовались пару месяцев. Коробка и кабель сохранились.',
      'Нальчик',
      'Стрелка',
      array['barter'],
      'negotiable',
      null,
      'Обменяю на механическую клавиатуру или электронную книгу',
      null,
      'active'
    ),
    (
      v_owner_id,
      'service',
      'Репетитор по английскому языку (ОГЭ / ЕГЭ / разговорный)',
      'Репетиторство и обучение',
      'Помогаю школьникам и студентам подтянуть грамматику, аудирование и разговорную практику. Индивидуальная программа.',
      'Прохладный',
      null,
      array['sell'],
      'fixed',
      600,
      null,
      'За 60 минут занятия',
      'active'
    ),
    (
      v_owner_id,
      'product',
      'Городской рюкзак 22 л для учёбы и ноутбука',
      'Одежда и обувь',
      'Плотная водоотталкивающая ткань, отделение под ноутбук 15.6 дюймов. Состояние аккуратное, молнии все целые.',
      'Баксан',
      null,
      array['sell'],
      'fixed',
      1200,
      null,
      null,
      'active'
    ),
    (
      v_owner_id,
      'product',
      'Настольные игры: Колонизаторы и Имаджинариум',
      'Игры и приставки',
      'Все карточки и фишки на месте, играли пару раз с друзьями. Отдам тому, кто будет собирать компанию.',
      'Нарткала',
      null,
      array['free'],
      'free',
      null,
      null,
      null,
      'active'
    );

  alter table public.listings enable trigger listings_enforce_limits_insert;
end;
$$;
