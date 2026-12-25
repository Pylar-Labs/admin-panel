-- Feature panel-multi-template (S1): template por sitio + campos de portfolio. SOLO CAMBIOS ADITIVOS: no se toca ningún dato existente
-- (los sitios actuales quedan `landing`). Idempotente. Las RLS y los permisos por tabla no se tocan: las columnas nuevas los heredan.
--
-- REVERSA (manual; borra lo cargado en esos campos):
--   drop trigger if exists site_config_template_guard on public.site_config;
--   drop function if exists public.site_config_template_guard();
--   alter table public.products drop column if exists link;
--   alter table public.site_config drop constraint if exists site_config_template_check;
--   alter table public.site_config drop column if exists template, drop column if exists profession, drop column if exists cv_url;

alter table public.site_config
  add column if not exists template text not null default 'landing',
  add column if not exists profession text,
  add column if not exists cv_url text;

do $$ begin
  alter table public.site_config
    add constraint site_config_template_check check (template in ('landing', 'portfolio', 'profesional', 'restaurante'));
exception when duplicate_object then null; end $$;

alter table public.products
  add column if not exists link text;

-- Trigger y no permisos por columna: el cliente sigue con UPDATE de tabla (RLS por site_id) y solo se le veta esta columna;
-- se decide por el rol de base de datos (PostgREST hace SET LOCAL ROLE; invoker, si no current_user sería el dueño): service_role y postgres pasan.
create or replace function public.site_config_template_guard() returns trigger
language plpgsql security invoker set search_path = public as $$
begin
  if new.template is distinct from old.template and current_user in ('anon', 'authenticated') then
    raise exception 'El template del sitio solo lo cambia la agencia' using errcode = '42501';
  end if;
  return new;
end $$;

drop trigger if exists site_config_template_guard on public.site_config;
create trigger site_config_template_guard before update of template on public.site_config
  for each row execute function public.site_config_template_guard();
