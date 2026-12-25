-- Feature seo-y-analitica (S10, S11): identificadores de Google Analytics 4 y Meta Pixel por sitio. SOLO CAMBIOS
-- ADITIVOS: no se toca ningún dato existente. Idempotente. Las RLS y los permisos son por tabla (spec 004): las columnas
-- nuevas los heredan.
--
-- Los carga la agencia, con una guarda PROPIA como la del plan: un cliente no puede cambiarlos por UPDATE. Por INSERT
-- tampoco: la política `site_config_insert` (20261123010000) solo deja crear configuraciones al admin.
-- Los formatos son los del contrato (los valores acaban dentro de un script de la web).
--
-- REVERSA (manual; borra los identificadores cargados; los CHECK caen con sus columnas). Primero la guarda:
--   drop trigger if exists site_config_analytics_guard on public.site_config;
--   drop function if exists public.site_config_analytics_guard();
--   alter table public.site_config drop column if exists ga4_id, drop column if exists meta_pixel_id;

alter table public.site_config
  add column if not exists ga4_id text,
  add column if not exists meta_pixel_id text;

do $$ begin
  alter table public.site_config
    add constraint site_config_ga4_id_check check (ga4_id ~ '^G-[A-Z0-9]{4,20}$');
exception when duplicate_object then null; end $$;

do $$ begin
  alter table public.site_config
    add constraint site_config_meta_pixel_id_check check (meta_pixel_id ~ '^[0-9]{5,20}$');
exception when duplicate_object then null; end $$;

create or replace function public.site_config_analytics_guard() returns trigger
language plpgsql security invoker set search_path = public as $$
begin
  if (new.ga4_id is distinct from old.ga4_id or new.meta_pixel_id is distinct from old.meta_pixel_id)
    and current_user in ('anon', 'authenticated') then
    raise exception 'La analítica del sitio solo la cambia la agencia' using errcode = '42501';
  end if;
  return new;
end $$;

drop trigger if exists site_config_analytics_guard on public.site_config;
create trigger site_config_analytics_guard before update of ga4_id, meta_pixel_id on public.site_config
  for each row execute function public.site_config_analytics_guard();
