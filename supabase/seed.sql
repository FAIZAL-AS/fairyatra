insert into public.places (name, slug, place_type, country_code)
values ('India', 'india', 'country', 'IN')
on conflict (slug) do nothing;

insert into public.places (parent_id, name, slug, place_type, country_code)
select id, 'Tamil Nadu', 'tamil-nadu', 'state', 'IN' from public.places where slug = 'india'
on conflict (slug) do nothing;

insert into public.places (parent_id, name, slug, place_type, country_code, state_name)
select id, 'Ooty', 'ooty', 'destination', 'IN', 'Tamil Nadu' from public.places where slug = 'tamil-nadu'
on conflict (slug) do nothing;

insert into public.categories (slug, name_en, name_ta, freshness_days) values
  ('stay', 'Stay', 'தங்குமிடம்', 90),
  ('travel', 'Travel', 'போக்குவரத்து', 60),
  ('food', 'Food', 'உணவு', 45)
on conflict (slug) do update set name_en = excluded.name_en, name_ta = excluded.name_ta;

insert into public.items (category_id, name, name_ta, slug, item_type)
select c.id, v.name_en, v.name_ta, v.slug, v.item_type
from (values
  ('stay','Hotel room','ஹோட்டல் அறை','hotel-room','accommodation'),
  ('stay','Homestay room','ஹோம்ஸ்டே அறை','homestay-room','accommodation'),
  ('travel','Auto-rickshaw ride','ஆட்டோ பயணம்','auto-rickshaw-ride','transport'),
  ('travel','Taxi ride','டாக்சி பயணம்','taxi-ride','transport'),
  ('food','Local meal','உள்ளூர் உணவு','local-meal','food'),
  ('food','Tea or coffee','தேநீர் அல்லது காபி','tea-or-coffee','food')
) as v(category_slug, name_en, name_ta, slug, item_type)
join public.categories c on c.slug = v.category_slug
on conflict (category_id, slug) do nothing;
