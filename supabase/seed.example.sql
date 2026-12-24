-- Your ceremonies. Edit this, then run it once after schema.sql.
--
-- The admin can edit ceremonies but not add them, so every one must be created
-- here. Leave a value null if it isn't decided: guests see "to be announced",
-- or what content/ceremonies.server.ts says for the three card ceremonies.
--
-- Keep these slugs unless you also change SLUG_KINDS in
-- content/ceremonies.server.ts. `name` shows on /live and in the admin. On the
-- invitation, the three card ceremonies use their titles from that file instead.
--
--   slug                  design
--   kankotri              kankotri
--   mehendi               mehendi
--   pre-wedding-rituals   mangalik (card page 4)
--   engagement-sangeet    sangeet  (card page 5)
--   marriage              parinay  (card page 6, the wedding itself)

insert into public.events
  (sort_order, slug, name, date, start_time, location_name, venue_name, address)
values
  (1, 'kankotri',            'Kankotri Lekhan',     null,         null,    'Area, City', null,         null),
  (2, 'mehendi',             'Mehendi',             null,         null,    'Area, City', null,         null),
  (3, 'pre-wedding-rituals', 'Pre-wedding rituals', '2030-01-01', '09:00', 'Area, City', 'Venue One', 'Full address of venue one'),
  (4, 'engagement-sangeet',  'Engagement & Sangeet','2030-01-01', '18:00', 'Area, City', 'Venue One', 'Full address of venue one'),
  (5, 'marriage',            'Wedding',             '2030-01-02', '17:30', 'Area, City', 'Venue Two', 'Full address of venue two');
