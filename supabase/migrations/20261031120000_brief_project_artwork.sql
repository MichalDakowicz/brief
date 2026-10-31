begin;
-- One icon vocabulary for every client: the unprefixed keys the phone draws.
update public.projects set icon = case icon
  when 'terminal' then 'term'
  when 'sparkles' then 'spark'
  when 'file' then 'note'
  when 'audio' then 'sonar'
  when 'map' then 'lidar'
  when 'square' then 'globe'
  else regexp_replace(icon, '^p-', '')
end
where icon in ('terminal','sparkles','file','audio','map','square') or icon like 'p-%';
alter table public.projects alter column icon set default 'term';

-- Custom project artwork lives in the private bucket, never inline in a row.
alter table public.projects
  add column art_kind text check (art_kind in ('svg','picture')),
  add column art_path text,
  add column art_original_path text,
  add column art_name text,
  add column art_crop jsonb,
  add constraint projects_art_complete check (
    (art_kind is null and art_path is null and art_original_path is null and art_name is null and art_crop is null)
    or (art_kind is not null and art_path is not null and art_name is not null)
  ),
  add constraint projects_art_owner check (
    (art_path is null or art_path like user_id::text || '/%')
    and (art_original_path is null or art_original_path like user_id::text || '/%')
  ),
  add constraint projects_art_crop check (
    art_crop is null or (
      jsonb_typeof(art_crop) = 'object'
      and (art_crop->>'x')::numeric >= 0 and (art_crop->>'y')::numeric >= 0 and (art_crop->>'size')::numeric > 0
    )
  );

-- Hex colours the user added to the project colour picker.
alter table public.user_settings
  add column project_colours text[] not null default '{}'
  check (cardinality(project_colours) <= 12
    and array_to_string(project_colours, ',') ~ '^(#[0-9A-Fa-f]{6}(,#[0-9A-Fa-f]{6})*)?$');

-- Carry the web-only preference keys across, then drop them.
update public.user_settings set project_colours = coalesce((
  select array_agg(upper(c)) from (
    select distinct c from jsonb_array_elements_text(preferences->'webProjectColours') c where c ~ '^#[0-9A-Fa-f]{6}$' limit 12
  ) t), '{}')
where jsonb_typeof(preferences->'webProjectColours') = 'array';
update public.user_settings set preferences = preferences - 'webProjectColours';
notify pgrst, 'reload schema';
commit;
