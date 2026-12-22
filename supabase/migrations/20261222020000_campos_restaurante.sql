-- Feature panel-multi-template (S12): campos del template restaurante y plan por sitio. SOLO CAMBIOS ADITIVOS: no se toca ningún dato
-- existente. Idempotente. Las RLS y los permisos son por tabla (spec 004): las columnas nuevas los heredan.
--
-- El plan lo fija la agencia, con una guarda como la de `template` pero PROPIA (reaplicar la 20261218010000 no la quita): un
-- cliente no puede cambiarlo por UPDATE. Por INSERT tampoco: la política `site_config_insert` (20261123010000) solo deja crear
-- configuraciones al admin.
--
-- REVERSA (manual; borra lo cargado en esos campos; los CHECK caen con sus columnas). Primero la guarda del plan:
--   drop trigger if exists site_config_plan_guard on public.site_config;
--   drop function if exists public.site_config_plan_guard();
--   alter table public.site_config
--     drop column if exists plan, drop column if exists about_image_url, drop column if exists about_image_alt,
--     drop column if exists menu_button_mode, drop column if exists directions_url, drop column if exists extra_page;
--   alter table public.products drop column if exists image_alt, drop column if exists featured;

alter table public.site_config
  add column if not exists plan text,
  add column if not exists about_image_url text,
  add column if not exists about_image_alt text,
  add column if not exists menu_button_mode text,
  add column if not exists directions_url text,
  add column if not exists extra_page jsonb;

alter table public.products
  add column if not exists image_alt text,
  add column if not exists featured boolean not null default false;

do $$ begin
  alter table public.site_config
    add constraint site_config_plan_check check (plan in ('esencial', 'catalogo', 'negocio'));
exception when duplicate_object then null; end $$;

do $$ begin
  alter table public.site_config
    add constraint site_config_menu_button_mode_check check (menu_button_mode in ('reservar', 'pedir', 'consultar'));
exception when duplicate_object then null; end $$;

do $$ begin
  alter table public.site_config
    add constraint site_config_extra_page_check check (jsonb_typeof(extra_page) = 'object');
exception when duplicate_object then null; end $$;

create or replace function public.site_config_plan_guard() returns trigger
language plpgsql security invoker set search_path = public as $$
begin
  if new.plan is distinct from old.plan and current_user in ('anon', 'authenticated') then
    raise exception 'El plan del sitio solo lo cambia la agencia' using errcode = '42501';
  end if;
  return new;
end $$;

drop trigger if exists site_config_plan_guard on public.site_config;
create trigger site_config_plan_guard before update of plan on public.site_config
  for each row execute function public.site_config_plan_guard();
