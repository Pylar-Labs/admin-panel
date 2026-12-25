-- Feature panel-multi-template (S7): campos del template profesional en `site_config`. SOLO CAMBIOS ADITIVOS: no se toca ningún dato
-- existente. Idempotente. Las RLS y los permisos son por tabla (spec 004), sin permisos por columna: las columnas nuevas los heredan.
-- La especialidad reutiliza `profession`.
--
-- REVERSA (manual; borra lo cargado en esos campos; los CHECK caen con sus columnas):
--   alter table public.site_config
--     drop column if exists hero_image_alt, drop column if exists about_education, drop column if exists about_experience,
--     drop column if exists calcom_url, drop column if exists pages;

alter table public.site_config
  add column if not exists hero_image_alt text,
  add column if not exists about_education jsonb not null default '[]'::jsonb,
  add column if not exists about_experience jsonb not null default '[]'::jsonb,
  add column if not exists calcom_url text,
  add column if not exists pages jsonb not null default '{}'::jsonb;

do $$ begin
  alter table public.site_config
    add constraint site_config_about_education_check check (jsonb_typeof(about_education) = 'array');
exception when duplicate_object then null; end $$;

do $$ begin
  alter table public.site_config
    add constraint site_config_about_experience_check check (jsonb_typeof(about_experience) = 'array');
exception when duplicate_object then null; end $$;

do $$ begin
  alter table public.site_config
    add constraint site_config_pages_check check (jsonb_typeof(pages) = 'object');
exception when duplicate_object then null; end $$;
