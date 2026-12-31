-- =============================================================================
-- Our Little Universe — Complete Supabase PostgreSQL Schema & Verified Seed Data
-- Safe to re-run (idempotent). No passwords are stored in this SQL file.
-- After running: create your admin account (admin@am.com) in
-- Supabase Dashboard -> Authentication -> Users.
-- =============================================================================

create extension if not exists "pgcrypto";

create table if not exists public.admin_users (
  email text primary key,
  created_at timestamptz not null default now()
);

insert into public.admin_users (email) values ('admin@am.com') on conflict (email) do nothing;

create or replace function public.is_admin()
returns boolean language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.admin_users where lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;

create table if not exists public.site_settings (
  id text primary key default 'main',
  title text not null default 'Our Little Universe',
  dedication text not null default 'For Ashu — New Year 2027',
  status text not null default 'published' check (status in ('draft', 'published', 'unpublished')),
  version_number integer not null default 1,
  relationship_start_date text not null default '31 July 2023',
  reduced_motion_default boolean not null default false,
  auto_advance_default boolean not null default false,
  show_end_screen boolean not null default true,
  film_grain_default boolean not null default false,
  passcode_enabled boolean not null default false,
  passcode_hint text not null default 'The day we started talking (DDMMYY)',
  countdown_label text not null default 'Until New Year 2027',
  countdown_target text not null default '2027-01-01T00:00:00+05:00',
  time_capsule_date text not null default '2027-01-01T00:00:00+05:00',
  voice_note_url text not null default '',
  voice_note_title text not null default 'A Midnight Note for Ashu',
  scratch_secret_text text not null default '',
  global_voice_enabled boolean not null default false,
  global_voice_url text not null default '',
  global_voice_title text not null default 'Our Story Voice',
  global_voice_start_sec numeric not null default 0,
  global_voice_end_sec numeric not null default 0,
  global_voice_volume numeric not null default 0.75,
  global_voice_loop boolean not null default true,
  global_audio_track_id text not null default 'synth_piano_nocturne',
  global_audio_volume numeric not null default 0.45,
  global_audio_crossfade_ms integer not null default 1200,
  letter_config jsonb not null default '{}'::jsonb,
  published_at timestamptz,
  updated_at timestamptz not null default now()
);

-- Idempotent migrations for existing Supabase projects
alter table public.site_settings add column if not exists global_voice_enabled boolean not null default false;
alter table public.site_settings add column if not exists global_voice_url text not null default '';
alter table public.site_settings add column if not exists global_voice_title text not null default 'Our Story Voice';
alter table public.site_settings add column if not exists global_voice_start_sec numeric not null default 0;
alter table public.site_settings add column if not exists global_voice_end_sec numeric not null default 0;
alter table public.site_settings add column if not exists global_voice_volume numeric not null default 0.75;
alter table public.site_settings add column if not exists global_voice_loop boolean not null default true;

create table if not exists public.scenes (
  id text primary key,
  scene_type text not null default 'custom',
  chapter_label text not null default '',
  title text not null default '',
  subtitle text not null default '',
  lines jsonb not null default '[]'::jsonb,
  body_text text not null default '',
  alignment text not null default 'center',
  background_color text not null default '#08050d',
  background_url text not null default '',
  background_type text not null default 'image',
  order_index integer not null default 0,
  duration_sec integer not null default 14,
  transition_type text not null default 'dissolve',
  transition_duration_sec numeric not null default 1.2,
  animation_preset text not null default 'gentle',
  text_entrance_sec numeric not null default 0.6,
  text_exit_sec numeric not null default 0.6,
  audio_track_id text not null default '',
  audio_volume numeric not null default 0.45,
  enabled boolean not null default true,
  media_ids jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.memories (
  id text primary key,
  title text not null,
  date_label text not null,
  sort_date text not null default '',
  year_known boolean not null default true,
  custom_label text not null default '',
  location text not null default '',
  description text not null default '',
  order_index integer not null default 0,
  highlight_in_meetings boolean not null default false,
  media_ids jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.collections (
  id text primary key,
  title text not null,
  description text not null default '',
  order_index integer not null default 0,
  is_default boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.media_assets (
  id text primary key,
  file_name text not null,
  storage_path text not null default '',
  url text not null,
  storage_provider text not null default 'supabase',
  media_type text not null default 'image' check (media_type in ('image', 'video')),
  mime_type text not null default 'image/jpeg',
  size_bytes bigint not null default 0,
  width integer not null default 0,
  height integer not null default 0,
  duration_sec numeric not null default 0,
  caption text not null default '',
  date_label text not null default '',
  location text not null default '',
  alt_text text not null default '',
  focal_x numeric not null default 50,
  focal_y numeric not null default 50,
  display_mode text not null default 'cover',
  tags jsonb not null default '[]'::jsonb,
  collection_ids jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.audio_tracks (
  id text primary key,
  title text not null,
  category text not null default 'romantic-piano',
  url text not null,
  storage_path text not null default '',
  storage_provider text not null default 'synthesized',
  mime_type text not null default 'audio/mpeg',
  size_bytes bigint not null default 0,
  duration_sec numeric not null default 0,
  volume numeric not null default 0.45,
  fade_in_sec numeric not null default 1.5,
  fade_out_sec numeric not null default 2,
  start_offset_sec numeric not null default 0,
  end_offset_sec numeric not null default 0,
  loop boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.audio_tracks add column if not exists end_offset_sec numeric not null default 0;

create table if not exists public.couple_bucket_list (
  id text primary key,
  title text not null,
  category text not null default '2027 Dream',
  completed boolean not null default false,
  order_index integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.love_reasons (
  id text primary key,
  text text not null,
  order_index integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.quiz_questions (
  id text primary key,
  question text not null,
  options jsonb not null default '[]'::jsonb,
  correct_index integer not null default 0,
  reward_note text not null default '',
  order_index integer not null default 0
);

create table if not exists public.time_capsule_messages (
  id text primary key,
  title text not null,
  message text not null,
  unlock_at timestamptz not null default '2027-01-01T00:00:00+05:00',
  created_at timestamptz not null default now()
);

create table if not exists public.wish_lanterns (
  id text primary key,
  text text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.bouquet_notes (
  id text primary key,
  flowers jsonb not null default '[]'::jsonb,
  note text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id text primary key,
  title text not null,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.site_versions (
  id text primary key,
  version_number integer not null,
  label text not null default '',
  published_by text not null default '',
  snapshot jsonb not null,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security
alter table public.admin_users enable row level security;
drop policy if exists "public_read" on public.admin_users;
drop policy if exists "admin_all" on public.admin_users;
drop policy if exists "public_insert" on public.admin_users;
drop policy if exists "public_update" on public.admin_users;
alter table public.site_settings enable row level security;
drop policy if exists "public_read" on public.site_settings;
drop policy if exists "admin_all" on public.site_settings;
drop policy if exists "public_insert" on public.site_settings;
drop policy if exists "public_update" on public.site_settings;
alter table public.scenes enable row level security;
drop policy if exists "public_read" on public.scenes;
drop policy if exists "admin_all" on public.scenes;
drop policy if exists "public_insert" on public.scenes;
drop policy if exists "public_update" on public.scenes;
alter table public.memories enable row level security;
drop policy if exists "public_read" on public.memories;
drop policy if exists "admin_all" on public.memories;
drop policy if exists "public_insert" on public.memories;
drop policy if exists "public_update" on public.memories;
alter table public.collections enable row level security;
drop policy if exists "public_read" on public.collections;
drop policy if exists "admin_all" on public.collections;
drop policy if exists "public_insert" on public.collections;
drop policy if exists "public_update" on public.collections;
alter table public.media_assets enable row level security;
drop policy if exists "public_read" on public.media_assets;
drop policy if exists "admin_all" on public.media_assets;
drop policy if exists "public_insert" on public.media_assets;
drop policy if exists "public_update" on public.media_assets;
alter table public.audio_tracks enable row level security;
drop policy if exists "public_read" on public.audio_tracks;
drop policy if exists "admin_all" on public.audio_tracks;
drop policy if exists "public_insert" on public.audio_tracks;
drop policy if exists "public_update" on public.audio_tracks;
alter table public.couple_bucket_list enable row level security;
drop policy if exists "public_read" on public.couple_bucket_list;
drop policy if exists "admin_all" on public.couple_bucket_list;
drop policy if exists "public_insert" on public.couple_bucket_list;
drop policy if exists "public_update" on public.couple_bucket_list;
alter table public.love_reasons enable row level security;
drop policy if exists "public_read" on public.love_reasons;
drop policy if exists "admin_all" on public.love_reasons;
drop policy if exists "public_insert" on public.love_reasons;
drop policy if exists "public_update" on public.love_reasons;
alter table public.quiz_questions enable row level security;
drop policy if exists "public_read" on public.quiz_questions;
drop policy if exists "admin_all" on public.quiz_questions;
drop policy if exists "public_insert" on public.quiz_questions;
drop policy if exists "public_update" on public.quiz_questions;
alter table public.time_capsule_messages enable row level security;
drop policy if exists "public_read" on public.time_capsule_messages;
drop policy if exists "admin_all" on public.time_capsule_messages;
drop policy if exists "public_insert" on public.time_capsule_messages;
drop policy if exists "public_update" on public.time_capsule_messages;
alter table public.wish_lanterns enable row level security;
drop policy if exists "public_read" on public.wish_lanterns;
drop policy if exists "admin_all" on public.wish_lanterns;
drop policy if exists "public_insert" on public.wish_lanterns;
drop policy if exists "public_update" on public.wish_lanterns;
alter table public.bouquet_notes enable row level security;
drop policy if exists "public_read" on public.bouquet_notes;
drop policy if exists "admin_all" on public.bouquet_notes;
drop policy if exists "public_insert" on public.bouquet_notes;
drop policy if exists "public_update" on public.bouquet_notes;
alter table public.notifications enable row level security;
drop policy if exists "public_read" on public.notifications;
drop policy if exists "admin_all" on public.notifications;
drop policy if exists "public_insert" on public.notifications;
drop policy if exists "public_update" on public.notifications;
alter table public.site_versions enable row level security;
drop policy if exists "public_read" on public.site_versions;
drop policy if exists "admin_all" on public.site_versions;
drop policy if exists "public_insert" on public.site_versions;
drop policy if exists "public_update" on public.site_versions;
create policy "admin_all" on public.admin_users for all using (public.is_admin()) with check (public.is_admin());
create policy "admin_all" on public.site_versions for all using (public.is_admin()) with check (public.is_admin());
create policy "public_read" on public.site_settings for select using (true);
create policy "admin_all" on public.site_settings for all using (public.is_admin()) with check (public.is_admin());
create policy "public_read" on public.scenes for select using (true);
create policy "admin_all" on public.scenes for all using (public.is_admin()) with check (public.is_admin());
create policy "public_read" on public.memories for select using (true);
create policy "admin_all" on public.memories for all using (public.is_admin()) with check (public.is_admin());
create policy "public_read" on public.collections for select using (true);
create policy "admin_all" on public.collections for all using (public.is_admin()) with check (public.is_admin());
create policy "public_read" on public.media_assets for select using (true);
create policy "admin_all" on public.media_assets for all using (public.is_admin()) with check (public.is_admin());
create policy "public_read" on public.audio_tracks for select using (true);
create policy "admin_all" on public.audio_tracks for all using (public.is_admin()) with check (public.is_admin());
create policy "public_read" on public.quiz_questions for select using (true);
create policy "admin_all" on public.quiz_questions for all using (public.is_admin()) with check (public.is_admin());
create policy "public_read" on public.time_capsule_messages for select using (true);
create policy "admin_all" on public.time_capsule_messages for all using (public.is_admin()) with check (public.is_admin());
create policy "public_read" on public.notifications for select using (true);
create policy "admin_all" on public.notifications for all using (public.is_admin()) with check (public.is_admin());
create policy "public_read" on public.love_reasons for select using (true);
create policy "public_insert" on public.love_reasons for insert with check (true);
create policy "admin_all" on public.love_reasons for all using (public.is_admin()) with check (public.is_admin());
create policy "public_read" on public.wish_lanterns for select using (true);
create policy "public_insert" on public.wish_lanterns for insert with check (true);
create policy "admin_all" on public.wish_lanterns for all using (public.is_admin()) with check (public.is_admin());
create policy "public_read" on public.bouquet_notes for select using (true);
create policy "public_insert" on public.bouquet_notes for insert with check (true);
create policy "admin_all" on public.bouquet_notes for all using (public.is_admin()) with check (public.is_admin());
create policy "public_read" on public.couple_bucket_list for select using (true);
create policy "public_insert" on public.couple_bucket_list for insert with check (true);
create policy "public_update" on public.couple_bucket_list for update using (true) with check (true);
create policy "admin_all" on public.couple_bucket_list for all using (public.is_admin()) with check (public.is_admin());

insert into storage.buckets (id, name, public) values ('universe-media', 'universe-media', true) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('universe-audio', 'universe-audio', true) on conflict (id) do nothing;
drop policy if exists "universe_media_read" on storage.objects;
drop policy if exists "universe_media_admin_write" on storage.objects;
create policy "universe_media_read" on storage.objects for select using (bucket_id in ('universe-media', 'universe-audio'));
create policy "universe_media_admin_write" on storage.objects for all using (bucket_id in ('universe-media', 'universe-audio') and public.is_admin()) with check (bucket_id in ('universe-media', 'universe-audio') and public.is_admin());

do $$ declare tbl text; begin
  foreach tbl in array array['site_settings','scenes','memories','media_assets','audio_tracks','notifications','couple_bucket_list','love_reasons'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = tbl) then
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    end if;
  end loop;
end $$;

insert into public.site_settings (id, title, dedication, status, version_number, relationship_start_date, global_audio_track_id, global_audio_volume, global_audio_crossfade_ms, letter_config, scratch_secret_text, voice_note_title, countdown_label, countdown_target, time_capsule_date) values ('main', 'Our Little Universe', 'For Ashu — New Year 2027', 'published', 1, '31 July 2023', 'synth_piano_nocturne', 0.45, 1200, '{"heading":"A Letter for Ashu","salutation":"Dear Ashu,","body":"On 31 July 2023, one conversation began our story — and we are still here, still choosing each other.\n\nThrough long distance, from Islamabad to Bahawalnagar and Bahawalpur, from our online Nikah on 18 April to every trip that brought us closer, my heart always found its home with you.\n\nWe saw difficult phases in the beginning, and it wasn’t always easy. But we stayed patient, we grew, and look at us now — things are calmer, warmer, and better than before.\n\nMy favourite memories are simple and real: meeting you again and again from our 1st meetup to our 7th, going to Murree, the day you came to Islamabad on 12 August 2026 for the first time, and all our late-night moments out together.\n\nIn 2027, my biggest dream is our Nikah and beginning life side by side, InshaAllah. I promise to keep listening, to keep showing up through every distance, and to protect the peace we have built.\n\nThank you for being my favourite part of every year.\nHappy New Year 2027, Ashu.","signature":"With all my heart,\nAlways yours","fontFamily":"hand","alignment":"left","textColor":"#2b212e","paperColor":"#f7f0e3","revealSpeedMs":34,"sealInitials":"A"}'::jsonb, 'InshaAllah 2027 brings our Nikah, a calm home full of laughter, late-night chai without watching the clock, and every dream we prayed for together. — Yours always', 'A Midnight Note for Ashu', 'Until New Year 2027', '2027-01-01T00:00:00+05:00', '2027-01-01T00:00:00+05:00') on conflict (id) do nothing;
insert into public.scenes (id, scene_type, chapter_label, title, subtitle, lines, body_text, alignment, background_color, background_url, background_type, order_index, duration_sec, transition_type, transition_duration_sec, animation_preset, text_entrance_sec, text_exit_sec, audio_track_id, audio_volume, enabled, media_ids) values ('scene_01_beginning', 'beginning', 'Chapter 01', 'The Beginning', '31 July 2023', '["Some stories begin with a conversation…","Ours began on 31 July 2023.","And one conversation became my favourite journey."]'::jsonb, '', 'center', '#08050d', '/src/assets/images/backdrop_universe_stars_1798736822033.jpg', 'image', 0, 12, 'cinematic-reveal', 1.4, 'gentle', 0.8, 0.8, 'synth_piano_nocturne', 0.45, true, '[]'::jsonb) on conflict (id) do nothing;
insert into public.scenes (id, scene_type, chapter_label, title, subtitle, lines, body_text, alignment, background_color, background_url, background_type, order_index, duration_sec, transition_type, transition_duration_sec, animation_preset, text_entrance_sec, text_exit_sec, audio_track_id, audio_volume, enabled, media_ids) values ('scene_02_two_cities', 'two_cities', 'Chapter 02', 'Two Cities, One Story', 'Islamabad to Bahawalnagar', '["31 July 2023 to today — still us.","Real miles on the map, never far in the heart."]'::jsonb, '', 'center', '#0e0817', '/src/assets/images/backdrop_two_cities_1798736822116.jpg', 'image', 1, 16, 'dissolve', 1.2, 'parallax', 0.7, 0.7, '', 0.45, true, '[]'::jsonb) on conflict (id) do nothing;
insert into public.scenes (id, scene_type, chapter_label, title, subtitle, lines, body_text, alignment, background_color, background_url, background_type, order_index, duration_sec, transition_type, transition_duration_sec, animation_preset, text_entrance_sec, text_exit_sec, audio_track_id, audio_volume, enabled, media_ids) values ('scene_03_first_meetings', 'first_meetings', 'Chapter 03', 'Our Meetups & Dates', '1st to 7th Meetup · Nov 2025 – Aug 2026', '["Every date turned distance into something real.","Every hour together passed too quietly."]'::jsonb, '', 'center', '#0b0612', '/src/assets/images/backdrop_universe_stars_1798736822033.jpg', 'image', 2, 18, 'fade', 1.1, 'gentle', 0.6, 0.6, '', 0.45, true, '[]'::jsonb) on conflict (id) do nothing;
insert into public.scenes (id, scene_type, chapter_label, title, subtitle, lines, body_text, alignment, background_color, background_url, background_type, order_index, duration_sec, transition_type, transition_duration_sec, animation_preset, text_entrance_sec, text_exit_sec, audio_track_id, audio_volume, enabled, media_ids) values ('scene_04_journeys', 'journeys', 'Chapter 04', 'Our Favourite Memories', 'Murree · Islamabad · Bahawalpur · Late Nights', '["Meeting you, going to Murree, your first visit to Islamabad…","And all those late-night outings I never wanted to end."]'::jsonb, '', 'center', '#110a1c', '/src/assets/images/backdrop_mountain_journey_1798736822684.jpg', 'image', 3, 14, 'soft-zoom', 1.2, 'parallax', 0.6, 0.6, '', 0.45, true, '[]'::jsonb) on conflict (id) do nothing;
insert into public.scenes (id, scene_type, chapter_label, title, subtitle, lines, body_text, alignment, background_color, background_url, background_type, order_index, duration_sec, transition_type, transition_duration_sec, animation_preset, text_entrance_sec, text_exit_sec, audio_track_id, audio_volume, enabled, media_ids) values ('scene_05_islamabad', 'islamabad_visit', 'Chapter 05', '12 August 2026', 'Your first time in Islamabad', '["12 August 2026","The day you came to Islamabad for the first time.","Having you here made everything feel a little more special."]'::jsonb, '', 'center', '#120b1a', '/src/assets/images/backdrop_islamabad_evening_1798736822910.jpg', 'image', 4, 13, 'dissolve', 1.2, 'parallax', 0.6, 0.6, '', 0.45, true, '[]'::jsonb) on conflict (id) do nothing;
insert into public.scenes (id, scene_type, chapter_label, title, subtitle, lines, body_text, alignment, background_color, background_url, background_type, order_index, duration_sec, transition_type, transition_duration_sec, animation_preset, text_entrance_sec, text_exit_sec, audio_track_id, audio_volume, enabled, media_ids) values ('scene_06_memory_world', 'memory_world', 'Chapter 06', 'Our Little World', 'Captured moments & filmstrip', '["Late-night outings, quiet laughter, and everything between."]'::jsonb, '', 'center', '#0c0714', '/src/assets/images/backdrop_universe_stars_1798736822033.jpg', 'image', 5, 18, 'fade', 1, 'gentle', 0.6, 0.6, '', 0.45, true, '[]'::jsonb) on conflict (id) do nothing;
insert into public.scenes (id, scene_type, chapter_label, title, subtitle, lines, body_text, alignment, background_color, background_url, background_type, order_index, duration_sec, transition_type, transition_duration_sec, animation_preset, text_entrance_sec, text_exit_sec, audio_track_id, audio_volume, enabled, media_ids) values ('scene_07_challenges', 'challenges', 'Chapter 07', 'Through Every Difficult Phase', 'Things are calm and good now', '["We saw many difficult phases in the beginning.","There were days that tested our patience and distance…","Alhamdulillah, we stayed — and everything is so much better now."]'::jsonb, '', 'center', '#100918', '/src/assets/images/backdrop_two_cities_1798736822116.jpg', 'image', 6, 13, 'dissolve', 1.4, 'gentle', 0.8, 0.8, '', 0.4, true, '[]'::jsonb) on conflict (id) do nothing;
insert into public.scenes (id, scene_type, chapter_label, title, subtitle, lines, body_text, alignment, background_color, background_url, background_type, order_index, duration_sec, transition_type, transition_duration_sec, animation_preset, text_entrance_sec, text_exit_sec, audio_track_id, audio_volume, enabled, media_ids) values ('scene_08_letter', 'letter', 'Chapter 08', 'A Letter for Ashu', 'Tap the wax seal to open', '["Some things are meant to be read slowly."]'::jsonb, 'On 31 July 2023, one conversation began our story — and we are still here, still choosing each other.

Through long distance, from Islamabad to Bahawalnagar and Bahawalpur, from our online Nikah on 18 April to every trip that brought us closer, my heart always found its home with you.

We saw difficult phases in the beginning, and it wasn’t always easy. But we stayed patient, we grew, and look at us now — things are calmer, warmer, and better than before.

My favourite memories are simple and real: meeting you again and again from our 1st meetup to our 7th, going to Murree, the day you came to Islamabad on 12 August 2026 for the first time, and all our late-night moments out together.

In 2027, my biggest dream is our Nikah and beginning life side by side, InshaAllah. I promise to keep listening, to keep showing up through every distance, and to protect the peace we have built.

Thank you for being my favourite part of every year.
Happy New Year 2027, Ashu.', 'left', '#0b0612', '/src/assets/images/backdrop_universe_stars_1798736822033.jpg', 'image', 7, 25, 'cinematic-reveal', 1.3, 'gentle', 0.7, 0.7, 'synth_soft_ambient', 0.4, true, '[]'::jsonb) on conflict (id) do nothing;
insert into public.scenes (id, scene_type, chapter_label, title, subtitle, lines, body_text, alignment, background_color, background_url, background_type, order_index, duration_sec, transition_type, transition_duration_sec, animation_preset, text_entrance_sec, text_exit_sec, audio_track_id, audio_volume, enabled, media_ids) values ('scene_09_dream_2027', 'dream_2027', 'Chapter 09', 'Our 2027 Dream & Promises', 'Hoping for our Nikah in 2027, InshaAllah', '["2027…","A new year. A new chapter.","My prayer for 2027 is our Nikah and starting life together.","Every promise here is yours to keep."]'::jsonb, '', 'center', '#140c1b', '/src/assets/images/backdrop_sunrise_2027_1798736823847.jpg', 'image', 8, 14, 'soft-zoom', 1.4, 'parallax', 0.8, 0.8, 'synth_cinematic_horizon', 0.5, true, '[]'::jsonb) on conflict (id) do nothing;
insert into public.scenes (id, scene_type, chapter_label, title, subtitle, lines, body_text, alignment, background_color, background_url, background_type, order_index, duration_sec, transition_type, transition_duration_sec, animation_preset, text_entrance_sec, text_exit_sec, audio_track_id, audio_volume, enabled, media_ids) values ('scene_10_finale', 'finale', 'Finale', 'Happy New Year 2027', 'My Ashu', '["Happy New Year 2027, My Ashu","From 31 July 2023…","To every tomorrow ahead.","You’re my favourite part of every year.","Forever has a beautiful beginning."]'::jsonb, '', 'center', '#08050d', '/src/assets/images/backdrop_universe_stars_1798736822033.jpg', 'image', 9, 18, 'cinematic-reveal', 1.5, 'gentle', 0.8, 0.8, 'synth_cinematic_horizon', 0.58, true, '[]'::jsonb) on conflict (id) do nothing;
insert into public.memories (id, title, date_label, sort_date, year_known, custom_label, location, description, order_index, highlight_in_meetings, media_ids) values ('mem_start_talking', 'We Started Talking — Still Together', '31 July 2023', '2023-07-31', true, 'Beginning', 'Long Distance', 'We started talking on 31 July 2023 and we are still together in this relationship today.', 0, false, '[]'::jsonb) on conflict (id) do nothing;
insert into public.memories (id, title, date_label, sort_date, year_known, custom_label, location, description, order_index, highlight_in_meetings, media_ids) values ('mem_online_nikah', 'Our Online Nikah', '18 April', '', false, 'Online Nikah', 'Online · Long Distance', 'Our online Nikah milestone — two cities, one bond. Year intentionally left open until confirmed.', 1, false, '[]'::jsonb) on conflict (id) do nothing;
insert into public.memories (id, title, date_label, sort_date, year_known, custom_label, location, description, order_index, highlight_in_meetings, media_ids) values ('mem_nov_3_bwn', 'Came to Bahawalnagar (BWN)', '3 November 2025', '2025-11-03', true, 'Arrival', 'Bahawalnagar (BWN)', 'I came to Bahawalnagar to turn distance into real time together.', 2, false, '[]'::jsonb) on conflict (id) do nothing;
insert into public.memories (id, title, date_label, sort_date, year_known, custom_label, location, description, order_index, highlight_in_meetings, media_ids) values ('mem_meetup_1', '1st Meetup', '4 November 2025', '2025-11-04', true, '1st Meetup', 'Bahawalnagar (BWN)', 'Our very first meetup — 4 November 2025.', 3, true, '[]'::jsonb) on conflict (id) do nothing;
insert into public.memories (id, title, date_label, sort_date, year_known, custom_label, location, description, order_index, highlight_in_meetings, media_ids) values ('mem_meetup_2', '2nd Meetup', '5 November 2025', '2025-11-05', true, '2nd Meetup', 'Bahawalnagar (BWN)', 'Our second meetup — 5 November 2025.', 4, true, '[]'::jsonb) on conflict (id) do nothing;
insert into public.memories (id, title, date_label, sort_date, year_known, custom_label, location, description, order_index, highlight_in_meetings, media_ids) values ('mem_meetup_3', '3rd Meetup', '10 November 2025', '2025-11-10', true, '3rd Meetup', 'Bahawalnagar (BWN)', 'Our third meetup — 10 November 2025.', 5, true, '[]'::jsonb) on conflict (id) do nothing;
insert into public.memories (id, title, date_label, sort_date, year_known, custom_label, location, description, order_index, highlight_in_meetings, media_ids) values ('mem_meetup_4', '4th Meetup', '14 November 2025', '2025-11-14', true, '4th Meetup', 'Bahawalnagar (BWN)', 'Our fourth meetup — 14 November 2025.', 6, true, '[]'::jsonb) on conflict (id) do nothing;
insert into public.memories (id, title, date_label, sort_date, year_known, custom_label, location, description, order_index, highlight_in_meetings, media_ids) values ('mem_bwp_days', 'Time in Bahawalpur (BWP)', '16–18 November 2025', '2025-11-16', true, 'Journey', 'Bahawalpur (BWP)', 'Days spent together in Bahawalpur.', 7, false, '[]'::jsonb) on conflict (id) do nothing;
insert into public.memories (id, title, date_label, sort_date, year_known, custom_label, location, description, order_index, highlight_in_meetings, media_ids) values ('mem_nov_23_isb', '6th Meetup & Back to Islamabad', '23 November 2025', '2025-11-23', true, '6th Meetup', 'Islamabad', '23 November 2025 — our 6th meetup and heading back to Islamabad.', 8, true, '[]'::jsonb) on conflict (id) do nothing;
insert into public.memories (id, title, date_label, sort_date, year_known, custom_label, location, description, order_index, highlight_in_meetings, media_ids) values ('mem_dec_12_bwn', 'Came to Bahawalnagar Again', '12 December 2025', '2025-12-12', true, 'Arrival', 'Bahawalnagar (BWN)', 'Came to Bahawalnagar again on 12 December 2025.', 9, false, '[]'::jsonb) on conflict (id) do nothing;
insert into public.memories (id, title, date_label, sort_date, year_known, custom_label, location, description, order_index, highlight_in_meetings, media_ids) values ('mem_dec_13_meetup', '7th Meetup', '13 December 2025', '2025-12-13', true, '7th Meetup', 'Bahawalnagar (BWN)', '13 December 2025 — our 7th meetup together.', 10, true, '[]'::jsonb) on conflict (id) do nothing;
insert into public.memories (id, title, date_label, sort_date, year_known, custom_label, location, description, order_index, highlight_in_meetings, media_ids) values ('mem_dec_14_return', 'Again Back to Islamabad', '14 December 2025', '2025-12-14', true, 'Return', 'Islamabad', 'Returned to Islamabad again on 14 December 2025.', 11, false, '[]'::jsonb) on conflict (id) do nothing;
insert into public.memories (id, title, date_label, sort_date, year_known, custom_label, location, description, order_index, highlight_in_meetings, media_ids) values ('mem_aug_12_2026', 'Ashu’s First Visit to Islamabad', '12 August 2026', '2026-08-12', true, 'First Visit', 'Islamabad', 'In 2026, Ashu came to Islamabad for the very first time — visiting Murree and enjoying late-night outings together.', 12, true, '[]'::jsonb) on conflict (id) do nothing;
insert into public.collections (id, title, description, order_index, is_default) values ('col_beginning', 'Our Beginning', 'Conversations and early days from 31 July 2023.', 0, true) on conflict (id) do nothing;
insert into public.collections (id, title, description, order_index, is_default) values ('col_first_meetups', 'First Meetups', 'Memories from our first meetings together.', 1, true) on conflict (id) do nothing;
insert into public.collections (id, title, description, order_index, is_default) values ('col_nov_2025', 'November 2025', 'Bahawalnagar, Bahawalpur and returning to Islamabad.', 2, true) on conflict (id) do nothing;
insert into public.collections (id, title, description, order_index, is_default) values ('col_dec_2025', 'December 2025', 'Our December trip and special meetup.', 3, true) on conflict (id) do nothing;
insert into public.collections (id, title, description, order_index, is_default) values ('col_islamabad', 'Islamabad Memories', 'Quiet evenings and 12 August 2026 in Islamabad.', 4, true) on conflict (id) do nothing;
insert into public.collections (id, title, description, order_index, is_default) values ('col_murree', 'Murree Memories', 'Moments spent in Murree hills.', 5, true) on conflict (id) do nothing;
insert into public.collections (id, title, description, order_index, is_default) values ('col_special', 'Special Moments', 'Late-night outings and favourite days.', 6, true) on conflict (id) do nothing;
insert into public.collections (id, title, description, order_index, is_default) values ('col_nikah', 'Nikah Memories', 'Our 18 April online Nikah milestone.', 7, true) on conflict (id) do nothing;
insert into public.collections (id, title, description, order_index, is_default) values ('col_future', 'Our Future', 'Dreams and hopes heading into 2027.', 8, true) on conflict (id) do nothing;
insert into public.audio_tracks (id, title, category, url, storage_path, storage_provider, mime_type, size_bytes, duration_sec, volume, fade_in_sec, fade_out_sec, start_offset_sec, loop) values ('synth_piano_nocturne', 'Midnight Piano Nocturne (Built-in)', 'romantic-piano', 'synth://piano-nocturne', '', 'synthesized', 'audio/synthesized', 0, 0, 0.45, 2, 2, 0, true) on conflict (id) do nothing;
insert into public.audio_tracks (id, title, category, url, storage_path, storage_provider, mime_type, size_bytes, duration_sec, volume, fade_in_sec, fade_out_sec, start_offset_sec, loop) values ('synth_soft_ambient', 'Velvet Starlight Pad (Built-in)', 'soft-ambient', 'synth://soft-ambient', '', 'synthesized', 'audio/synthesized', 0, 0, 0.4, 2.5, 2.5, 0, true) on conflict (id) do nothing;
insert into public.audio_tracks (id, title, category, url, storage_path, storage_provider, mime_type, size_bytes, duration_sec, volume, fade_in_sec, fade_out_sec, start_offset_sec, loop) values ('synth_cinematic_horizon', '2027 Horizon Crescendo (Built-in)', 'cinematic-instrumental', 'synth://cinematic-horizon', '', 'synthesized', 'audio/synthesized', 0, 0, 0.55, 2, 3, 0, true) on conflict (id) do nothing;
insert into public.couple_bucket_list (id, title, category, completed, order_index) values ('bl_nikah', 'Begin our life together — Nikah 2027 InshaAllah', '2027 Dream', false, 0) on conflict (id) do nothing;
insert into public.couple_bucket_list (id, title, category, completed, order_index) values ('bl_northern', 'Plan a Northern Areas road trip together', 'Travel', false, 1) on conflict (id) do nothing;
insert into public.couple_bucket_list (id, title, category, completed, order_index) values ('bl_murree', 'Return to Murree on a chilly morning', 'Memory', false, 2) on conflict (id) do nothing;
insert into public.couple_bucket_list (id, title, category, completed, order_index) values ('bl_chai', 'Late-night chai & long drive with no rush', 'Date Night', false, 3) on conflict (id) do nothing;
insert into public.couple_bucket_list (id, title, category, completed, order_index) values ('bl_matching', 'Wear matching outfits & take a Polaroid set', 'Fun', false, 4) on conflict (id) do nothing;
insert into public.couple_bucket_list (id, title, category, completed, order_index) values ('bl_sunrise', 'Watch a quiet sunrise side by side', 'Forever', false, 5) on conflict (id) do nothing;
insert into public.quiz_questions (id, question, options, correct_index, reward_note, order_index) values ('q_01', 'When did our very first conversation begin?', '["18 April","31 July 2023","3 November 2025","12 August 2026"]'::jsonb, 1, '31 July 2023 — the day everything changed.', 0) on conflict (id) do nothing;
insert into public.quiz_questions (id, question, options, correct_index, reward_note, order_index) values ('q_02', 'When was our 1st meetup in Bahawalnagar?', '["3 November 2025","4 November 2025","5 November 2025","10 November 2025"]'::jsonb, 1, '4 November 2025 — finally face to face!', 1) on conflict (id) do nothing;
insert into public.quiz_questions (id, question, options, correct_index, reward_note, order_index) values ('q_03', 'Where did we spend 16–18 November 2025 together?', '["Murree","Islamabad","Bahawalpur (BWP)","Lahore"]'::jsonb, 2, 'Those unforgettable days in Bahawalpur.', 2) on conflict (id) do nothing;
insert into public.quiz_questions (id, question, options, correct_index, reward_note, order_index) values ('q_04', 'Which date was our 7th meetup?', '["23 November 2025","12 December 2025","13 December 2025","14 December 2025"]'::jsonb, 2, '13 December 2025 — right before heading back to Islamabad.', 3) on conflict (id) do nothing;
insert into public.quiz_questions (id, question, options, correct_index, reward_note, order_index) values ('q_05', 'When did Ashu visit Islamabad for the very first time?', '["18 April","14 November 2025","13 December 2025","12 August 2026"]'::jsonb, 3, '12 August 2026 — one of my favourite chapters.', 4) on conflict (id) do nothing;
insert into public.time_capsule_messages (id, title, message, unlock_at) values ('capsule_2027', 'Open on New Year 2027', 'My dear Ashu, thank you for walking through every mile, every prayer, and every season with me. May 2027 bring our Nikah, endless calm, and a home built on love and patience. Always yours.', '2027-01-01T00:00:00+05:00') on conflict (id) do nothing;
insert into public.notifications (id, title, body) values ('notif_welcome', 'Welcome to Our Little Universe', 'Every chapter, map route, and promise here is made especially for Ashu — Happy New Year 2027.') on conflict (id) do nothing;

-- All 100 Love Reasons (revealed 10 at a time on /magic)
insert into public.love_reasons (id, text, order_index) values ('r_001', 'Because one conversation on 31 July 2023 turned into my favourite part of life.', 0) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_002', 'Because you stayed patient through every difficult phase early on.', 1) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_003', 'Because even miles apart between Islamabad and Bahawalnagar, you feel closest.', 2) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_004', 'Because our late-night outings make time slow down completely.', 3) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_005', 'Because going to Murree with you felt like stepping into a peaceful dream.', 4) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_006', 'Because the day you came to Islamabad on 12 August 2026 lit up the whole city.', 5) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_007', 'Because from our 1st meetup to our 7th, every hello still feels special.', 6) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_008', 'Because you make ordinary moments worth keeping forever.', 7) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_009', 'Because your quiet strength brings calm even on hard days.', 8) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_010', 'Because I still want every New Year after 2027 right next to you.', 9) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_011', 'Because your laugh can instantly fix the heaviest day.', 10) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_012', 'Because you never let distance turn into emotional silence.', 11) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_013', 'Because our 18 April online Nikah felt like the start of our real home.', 12) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_014', 'Because every road trip from ISB to BWN feels shorter when I am going to see you.', 13) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_015', 'Because those days in Bahawalpur from 16–18 November 2025 felt effortless.', 14) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_016', 'Because you listen to what I say — and what I forget to say.', 15) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_017', 'Because you choose kindness even when things feel stressful.', 16) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_018', 'Because thinking about our future together gives me real peace.', 17) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_019', 'Because you turned a phone screen into my favourite place to be.', 18) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_020', 'Because you remember the small details nobody else notices.', 19) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_021', 'Because late-night talks with you never feel tiring.', 20) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_022', 'Because 4 November 2025 finally turned waiting into seeing you.', 21) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_023', 'Because you stayed beside me when things were uncertain.', 22) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_024', 'Because your prayers feel like a shield around us.', 23) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_025', 'Because even a simple chai with you feels like a whole celebration.', 24) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_026', 'Because you never fake who you are.', 25) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_027', 'Because our 2nd meetup on 5 November 2025 felt even warmer than the first.', 26) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_028', 'Because your honesty keeps us grounded and real.', 27) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_029', 'Because you celebrate my tiny wins like they are huge.', 28) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_030', 'Because leaving after a meetup only makes me appreciate you more.', 29) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_031', 'Because 10 November 2025 proved how natural we feel together.', 30) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_032', 'Because you have a way of calming my overthinking in seconds.', 31) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_033', 'Because you make me want to be a steadier, better person.', 32) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_034', 'Because 14 November 2025 gave us memories I still replay.', 33) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_035', 'Because you know how to make me smile even from another city.', 34) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_036', 'Because your warmth stays with me long after a call ends.', 35) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_037', 'Because you respected every step of our journey with grace.', 36) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_038', 'Because 23 November 2025 — our 6th meetup — stayed close in my heart all the way back to ISB.', 37) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_039', 'Because your messages are still the first thing I look for.', 38) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_040', 'Because you bring softness to a fast, noisy world.', 39) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_041', 'Because 12 December 2025 felt like coming home all over again.', 40) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_042', 'Because our 7th meetup on 13 December 2025 made the cold feel warm.', 41) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_043', 'Because you never stop believing in what we are building.', 42) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_044', 'Because your care shows in quiet actions, not just big words.', 43) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_045', 'Because every goodbye on 14 December 2025 carried a promise to return.', 44) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_046', 'Because you fit right into my city the day you visited Islamabad.', 45) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_047', 'Because you never made me feel like I had to pretend.', 46) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_048', 'Because sharing dreams with you feels exciting instead of scary.', 47) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_049', 'Because you turned patience into something beautiful.', 48) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_050', 'Because halfway through 100 reasons, I still have so many left.', 49) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_051', 'Because the hills of Murree looked brighter just because you were there.', 50) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_052', 'Because you understand my moods before I explain them.', 51) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_053', 'Because you forgive with a big heart and move forward gently.', 52) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_054', 'Because hearing your voice resets my entire week.', 53) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_055', 'Because your loyalty is one of the rarest things I have ever known.', 54) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_056', 'Because you make late nights feel safe, cozy, and endless.', 55) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_057', 'Because you inspire me to work harder for our shared tomorrow.', 56) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_058', 'Because you treat love as something sacred, not casual.', 57) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_059', 'Because we laughed our way past the hardest chapters.', 58) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_060', 'Because even sitting quietly beside you feels complete.', 59) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_061', 'Because you never let ego win over us.', 60) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_062', 'Because you keep our memories alive with so much warmth.', 61) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_063', 'Because you remind me that good things take time and duaa.', 62) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_064', 'Because you carry dignity in everything you do.', 63) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_065', 'Because planning 2027 with you is my favourite daydream.', 64) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_066', 'Because you make Islamabad and Bahawalnagar feel like one home.', 65) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_067', 'Because you are gentle without ever being weak.', 66) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_068', 'Because your smile shows up in my mind at random hours.', 67) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_069', 'Because you never gave up when early days tested us.', 68) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_070', 'Because you make simple drives feel like movie scenes.', 69) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_071', 'Because I trust you with my quietest thoughts.', 70) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_072', 'Because you bring light into the rooms you walk into.', 71) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_073', 'Because you know how to turn stress into soft jokes.', 72) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_074', 'Because you love with sincerity and patience.', 73) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_075', 'Because every photo of us makes me grateful for timing.', 74) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_076', 'Because you are the answer to prayers I whispered quietly.', 75) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_077', 'Because your presence makes unfamiliar places feel familiar.', 76) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_078', 'Because you respect our families, values, and future.', 77) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_079', 'Because you never let a hard day erase how far we have come.', 78) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_080', 'Because your heart is genuinely rare.', 79) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_081', 'Because waiting for our 2027 Nikah feels full of hope.', 80) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_082', 'Because you are my calm in busy weeks.', 81) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_083', 'Because you make every season feel warmer.', 82) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_084', 'Because our inside jokes still make me laugh out loud.', 83) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_085', 'Because you stand by the truth even when it is quiet.', 84) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_086', 'Because you notice when my energy drops and check in.', 85) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_087', 'Because you make me grateful for every mile travelled.', 86) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_088', 'Because sharing life updates with you is my favourite habit.', 87) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_089', 'Because you make forever sound peaceful, not overwhelming.', 88) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_090', 'Because you stayed consistent from July 2023 until right now.', 89) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_091', 'Because you turn ordinary evenings into stories worth telling.', 90) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_092', 'Because your kindness stays gentle even under pressure.', 91) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_093', 'Because I admire how strongly you care for the people you love.', 92) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_094', 'Because you make every return trip feel worth it.', 93) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_095', 'Because you bring balance to my mind and joy to my days.', 94) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_096', 'Because dreaming about our own home makes me smile every time.', 95) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_097', 'Because you are effortlessly special without even trying.', 96) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_098', 'Because even after all this time, you still give me butterflies.', 97) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_099', 'Because if I had to start over from 31 July 2023, I would still pick you.', 98) on conflict (id) do nothing;
insert into public.love_reasons (id, text, order_index) values ('r_100', 'Because you are Ashu — and my favourite story is simply us.', 99) on conflict (id) do nothing;
