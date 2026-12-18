-- New clients persist a random owner credential before the first POST.
-- Legacy nys_create_sky and all existing skies stay usable.
create index if not exists nys_owner_lookup on nys.skies(owner_hash);
create index if not exists nys_hit_lookup on nys.hits(ip_hash,kind,at);

create or replace function nys.allow_device(action text, device text, short_limit int, day_limit int)
returns boolean language plpgsql set search_path='' as $$
declare bucket text := action || ':' || nys.sha(device);
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(action || nys.ip_hash(), 12));
  if not nys.allow(bucket,short_limit,day_limit) then return false; end if;
  return nys.allow(action,short_limit*6,day_limit*6);
end $$;
revoke all on function nys.allow_device(text,text,int,int) from public,anon,authenticated;

create or replace function public.nys_create_once(p_name text,p_lang text,p_key text,p_device text)
returns json language plpgsql security definer set search_path='' as $$
declare nm text := nys.clean(p_name,12); sky text;
begin
  if p_key is null or p_key !~ '^[a-f0-9]{48}$' or p_device is null or char_length(p_device) not between 32 and 128
    or p_key=p_device then return json_build_object('error','bad_key'); end if;
  if p_lang is null or p_lang not in ('zh','en') then return json_build_object('error','bad_lang'); end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_key, 13));
  select id into sky from nys.skies where owner_hash=nys.sha(p_key) and not is_test;
  if found then return json_build_object('id',sky); end if;
  if nm is null then return json_build_object('error','name_required'); end if;
  if char_length(nm)>12 then return json_build_object('error','too_long'); end if;
  if nys.is_blocked(nm) then return json_build_object('error','blocked'); end if;
  if not nys.allow_device('create',p_device,4,20) then return json_build_object('error','rate_limited'); end if;
  loop
    sky := nys.new_id();
    insert into nys.skies(id,owner_hash,owner_name,lang,is_test)
      values(sky,nys.sha(p_key),nm,p_lang,false) on conflict(id) do nothing;
    exit when found;
  end loop;
  return json_build_object('id',sky);
end $$;
revoke all on function public.nys_create_once(text,text,text,text) from public,anon,authenticated;
grant execute on function public.nys_create_once(text,text,text,text) to anon,authenticated;

CREATE OR REPLACE FUNCTION public.nys_add_firework(p_id text, p_friend_key text, p_tube integer, p_shape text, p_message text, p_signer text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s nys.skies; v_msg text := nys.clean(p_message, 60); v_sig text := nys.clean(p_signer, 12); v_fid uuid;
begin
  select * into s from nys.skies where id = p_id for update;
  if not found then return json_build_object('error', 'not_found'); end if;
  if p_friend_key is null or char_length(p_friend_key) < 32 or char_length(p_friend_key) > 128 then return json_build_object('error', 'bad_key'); end if;
  if nys.sha(p_friend_key) = s.owner_hash then return json_build_object('error', 'is_owner'); end if;
  if p_tube is null or p_tube < 0 or p_tube > 4 then return json_build_object('error', 'bad_tube'); end if;
  if p_shape is null or p_shape not in ('ju', 'xin', 'xing') then return json_build_object('error', 'bad_shape'); end if;
  if v_msg is null then return json_build_object('error', 'message_required'); end if;
  v_sig := coalesce(v_sig, '');
  if char_length(v_msg) > 60 or char_length(v_sig) > 12 then return json_build_object('error', 'too_long'); end if;
  if exists (select 1 from nys.fireworks where sky_id = s.id and friend_hash = nys.sha(p_friend_key)) then
    return json_build_object('error', 'already_sent');
  end if;
  if now() > s.unlock_at + interval '14 days' then return json_build_object('error', 'closed'); end if;
  if (select count(*) from nys.fireworks where sky_id = s.id) >= 300 then return json_build_object('error', 'full'); end if;
  if nys.is_blocked(v_msg) or nys.is_blocked(v_sig) then return json_build_object('error', 'blocked'); end if;
  if not s.is_test and not nys.allow_device('add', p_friend_key, 6, 40) then return json_build_object('error', 'rate_limited'); end if;
  insert into nys.fireworks (sky_id, friend_hash, tube, shape, message, signer)
    values (s.id, nys.sha(p_friend_key), p_tube, p_shape, v_msg, v_sig) returning id into v_fid;
  return json_build_object('ok', true, 'count', (select count(*) from nys.fireworks where sky_id = s.id),
    'mine', json_build_object('id', v_fid, 'tube', p_tube, 'shape', p_shape, 'signer', v_sig, 'message', v_msg));
end $function$;
revoke all on function public.nys_add_firework(text,text,int,text,text,text) from public,anon,authenticated;
grant execute on function public.nys_add_firework(text,text,int,text,text,text) to anon,authenticated;
notify pgrst, 'reload schema';
