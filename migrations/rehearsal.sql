-- Only shared helpers (validation, hashing and rate limits). No production sky or letter access.
create schema nys_rehearsal;
revoke all on schema nys_rehearsal from public,anon,authenticated;
create table nys_rehearsal.skies(
 id text primary key, owner_hash text unique not null, owner_name text not null, lang text not null,
 unlock_at timestamptz not null default '2027-01-01 00:00:00+08', created_at timestamptz default now());
create table nys_rehearsal.letters(
 id uuid primary key default gen_random_uuid(), sky text references nys_rehearsal.skies on delete cascade,
 sender text not null, tube int not null, shape text not null, message text not null, signer text not null,
 opened boolean default false, created_at timestamptz default now(), unique(sky,sender));
alter table nys_rehearsal.skies enable row level security;
alter table nys_rehearsal.letters enable row level security;
revoke all on all tables in schema nys_rehearsal from public,anon,authenticated;

create function nys_rehearsal.dispatch(op text, args jsonb) returns json
language plpgsql security definer set search_path='' as $$
declare
 s nys_rehearsal.skies;
 k text := args->>'p_key'; device text := args->>'p_device';
 who text := args->>'p_friend_key'; owner_key text := args->>'p_owner_key';
 nm text; msg text; sig text; mine json; items json; n int; owner boolean; unlocked boolean;
begin
 if now() >= '2027-01-01 00:00:00+08'::timestamptz then return json_build_object('error','closed'); end if;
 if op='nys_create_once' then
   if k is null or k !~ '^[a-f0-9]{48}$' or device is null or device !~ '^[a-f0-9]{48}$' or k=device then
     return json_build_object('error','bad_key'); end if;
   nm := nys.clean(args->>'p_name',12);
   if nm is null then return json_build_object('error','name_required'); end if;
   if length(nm)>12 then return json_build_object('error','too_long'); end if;
   if nys.is_blocked(nm) then return json_build_object('error','blocked'); end if;
   perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(k,27));
   select * into s from nys_rehearsal.skies where owner_hash=nys.sha(k);
   if not found then
     if not nys.allow_device('rehearse_create',device,8,40) then return json_build_object('error','rate_limited'); end if;
     insert into nys_rehearsal.skies(id,owner_hash,owner_name,lang)
       values(nys.new_id(),nys.sha(k),nm,case when args->>'p_lang'='en' then 'en' else 'zh' end) returning * into s;
   end if;
   return json_build_object('id',s.id);
 end if;
 if op in ('nys_add_firework','advance') then
   select * into s from nys_rehearsal.skies where id=args->>'p_id' for update;
 else
   select * into s from nys_rehearsal.skies where id=args->>'p_id';
 end if;
 if s.id is null then return json_build_object('error','not_found'); end if;
 owner := coalesce(nys.sha(owner_key)=s.owner_hash,false);
 unlocked := now()>=s.unlock_at;
 if op='advance' then
   if not owner then return json_build_object('error','forbidden'); end if;
   if args->>'mode'='one' and s.unlock_at>now()-interval '1 hour' then
     update nys_rehearsal.skies set unlock_at=now()-interval '1 hour' where id=s.id;
   elsif args->>'mode'='count' and s.unlock_at>now()+interval '10 seconds' then
     update nys_rehearsal.skies set unlock_at=now()+interval '10 seconds' where id=s.id;
   end if;
   return json_build_object('ok',true);
 elsif op='nys_mark_opened' then
   if not owner or not unlocked then return json_build_object('error','forbidden'); end if;
   update nys_rehearsal.letters set opened=true where sky=s.id and id::text=args->>'p_firework';
   return json_build_object('ok',true);
 end if;
 select count(*) into n from nys_rehearsal.letters where sky=s.id;
 if op='nys_add_firework' then
   if who is null or who !~ '^[a-f0-9]{48}$' or nys.sha(who)=s.owner_hash then return json_build_object('error','bad_key'); end if;
   if exists(select 1 from nys_rehearsal.letters where sky=s.id and sender=nys.sha(who)) then return json_build_object('error','already_sent'); end if;
   if n>=300 then return json_build_object('error','full'); end if;
   if coalesce(args->>'p_tube','') !~ '^[0-4]$' or coalesce(args->>'p_shape','') not in ('ju','xin','xing') then return json_build_object('error','bad_shape'); end if;
   msg:=nys.clean(args->>'p_message',60); sig:=coalesce(nys.clean(args->>'p_signer',12),'');
   if msg is null then return json_build_object('error','message_required'); end if;
   if length(msg)>60 or length(sig)>12 then return json_build_object('error','too_long'); end if;
   if nys.is_blocked(msg) or nys.is_blocked(sig) then return json_build_object('error','blocked'); end if;
   if not nys.allow_device('rehearse_add',who,12,60) then return json_build_object('error','rate_limited'); end if;
   insert into nys_rehearsal.letters(sky,sender,tube,shape,message,signer)
     values(s.id,nys.sha(who),(args->>'p_tube')::int,args->>'p_shape',msg,sig);
   n:=n+1;
 elsif op is distinct from 'nys_get_sky' then return json_build_object('error','unknown');
 end if;
 if owner and op='nys_get_sky' then
   select coalesce(json_agg(case when unlocked then json_build_object('id',id,'tube',tube,'shape',shape,'opened',opened,'message',message,'signer',signer)
     else json_build_object('id',id,'tube',tube,'shape',shape,'opened',false) end order by created_at,id),'[]'::json)
    into items from nys_rehearsal.letters where sky=s.id;
 elsif who is not null then
   select json_build_object('id',id,'tube',tube,'shape',shape,'message',message,'signer',signer) into mine
     from nys_rehearsal.letters where sky=s.id and sender=nys.sha(who);
 end if;
 return json_build_object('id',s.id,'owner_name',s.owner_name,'lang',s.lang,'role',case when owner then 'owner' else 'friend' end,
   'now',now(),'unlock_at',s.unlock_at,'unlocked',unlocked,'count',n,'items',items,'mine',mine,'is_test',true);
end $$;
revoke all on function nys_rehearsal.dispatch(text,jsonb) from public,anon,authenticated;
grant usage on schema nys_rehearsal to anon;
grant execute on function nys_rehearsal.dispatch(text,jsonb) to anon;
create function public.nys_rehearsal_rpc(op text,args jsonb) returns json
language sql security invoker set search_path='' as $$ select nys_rehearsal.dispatch(op,args) $$;
revoke all on function public.nys_rehearsal_rpc(text,jsonb) from public,anon,authenticated;
grant execute on function public.nys_rehearsal_rpc(text,jsonb) to anon;
notify pgrst, 'reload schema';
