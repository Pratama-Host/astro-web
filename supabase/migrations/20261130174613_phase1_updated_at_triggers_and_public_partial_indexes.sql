CREATE OR REPLACE FUNCTION backup_private.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $function$
BEGIN
  NEW.updated_at := pg_catalog.now();
  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION backup_private.set_updated_at() FROM PUBLIC, anon, authenticated, service_role;

DO $block$
DECLARE
  v_table text;
BEGIN
  FOREACH v_table IN ARRAY ARRAY[
    'site_settings',
    'anggota',
    'site_page_drafts',
    'announcements',
    'agenda_events',
    'site_pages',
    'site_sections',
    'site_navigation',
    'media_assets',
    'guru',
    'skills',
    'galeri',
    'admin_users'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS %I ON public.%I', v_table || '_set_updated_at', v_table);
    EXECUTE format(
      'CREATE TRIGGER %I BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION backup_private.set_updated_at()',
      v_table || '_set_updated_at',
      v_table
    );
  END LOOP;
END;
$block$;

CREATE INDEX IF NOT EXISTS anggota_public_visible_order_idx
  ON public.anggota (urutan, nama)
  WHERE visible IS TRUE;

CREATE INDEX IF NOT EXISTS galeri_public_visible_order_idx
  ON public.galeri (urutan)
  WHERE visible IS TRUE;
