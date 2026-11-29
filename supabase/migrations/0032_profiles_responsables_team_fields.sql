alter table public.profiles
  add column if not exists telephone text,
  add column if not exists date_naissance date,
  add column if not exists photo_path text;
