-- PullUp schema. Run once in the Supabase SQL editor, then enable
-- Authentication > Sign In / Providers > Anonymous sign-ins.
-- Privacy model: GPS is never stored. Strangers only ever see aggregate counts.

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,20}$'),
  school text not null default 'eastlake' check (school in (
    'eastlake','skyline','juanita','lwhs','redmond','tesla','ics','emerson',
    'issaquah','liberty','gibsonek',
    'bellevue','interlake','newport','sammamish','intl',
    'inglemoor','bothell'
  )),
  ghost_mode boolean not null default true,
  scout_points integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.spots (
  id text primary key,
  name text not null,
  lat double precision not null,
  lng double precision not null,
  category text not null,
  price_tier text not null check (price_tier in ('Free','$','$$')),
  transit_info jsonb not null default '[]',
  deal_text text
);

create table public.checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  spot_id text not null,
  verified boolean not null default false,
  status_note text check (char_length(status_note) <= 140),
  wait text check (wait in ('none','short','long')),
  noise text check (noise in ('quiet','buzzing','loud')),
  linger boolean,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '2 hours'
);
create index on public.checkins (spot_id, created_at);
create index on public.checkins (user_id, expires_at);
create index on public.checkins (user_id, spot_id, verified, created_at);

create table public.spot_reactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  spot_id text not null,
  reaction text not null check (reaction in ('packed','fast','study','strict')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '2 hours'
);
create index on public.spot_reactions (spot_id, expires_at);

create table public.friendships (
  requester uuid not null references public.profiles on delete cascade,
  addressee uuid not null references public.profiles on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted')),
  created_at timestamptz not null default now(),
  primary key (requester, addressee),
  check (requester <> addressee)
);
create unique index friendships_pair on public.friendships (least(requester, addressee), greatest(requester, addressee));

create table public.squad_drops (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  spot_id text not null,
  message text not null default '' check (char_length(message) <= 60),
  expires_at timestamptz not null default now() + interval '2 hours'
);

-- Content-free "something changed" rows, safe to broadcast over Realtime.
create table public.spot_ticks (spot_id text primary key, bumped_at timestamptz not null default now());

-- New auth user -> profile with a random handle.
create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, username) values (new.id, 'scout_' || substr(md5(new.id::text), 1, 12));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Remote "Heading There" RSVP: server owns timestamps; does NOT award Scout Points or Turf Wars.
create function public.before_checkin() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform 1 from profiles where id = new.user_id for update; -- serialize per user
  if (select count(*) from checkins where user_id = new.user_id and created_at > now() - interval '1 hour') >= 12 then
    raise exception 'Too many check-ins. Try again later.';
  end if;
  new.created_at := now();
  new.expires_at := now() + interval '2 hours';
  new.verified := coalesce(current_setting('pullup.allow_verified', true) = 'on' and new.verified, false);
  new.wait := null; new.noise := null; new.linger := null;
  update checkins set expires_at = now() where user_id = new.user_id and expires_at > now();
  insert into spot_ticks (spot_id) values (new.spot_id) on conflict (spot_id) do update set bumped_at = now();
  return new;
end $$;
create trigger checkin_rules before insert on public.checkins for each row execute function public.before_checkin();

create function public.are_friends(a uuid, b uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from friendships where status = 'accepted'
    and ((requester = a and addressee = b) or (requester = b and addressee = a)));
$$;

-- Row level security
alter table public.profiles enable row level security;
alter table public.spots enable row level security;
alter table public.checkins enable row level security;
alter table public.spot_reactions enable row level security;
alter table public.friendships enable row level security;
alter table public.squad_drops enable row level security;
alter table public.spot_ticks enable row level security;

create policy "own or friend profile" on public.profiles for select to authenticated using (id = auth.uid() or are_friends(auth.uid(), id));
create policy "edit own profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "spots readable" on public.spots for select to anon, authenticated using (true);
create policy "ticks readable" on public.spot_ticks for select to authenticated using (true);
create policy "own or visible friend checkins" on public.checkins for select to authenticated using (
  user_id = auth.uid() or (expires_at > now() and are_friends(auth.uid(), user_id)
    and exists (select 1 from profiles p where p.id = user_id and not p.ghost_mode)));
create policy "check in as self" on public.checkins for insert to authenticated with check (user_id = auth.uid());
create policy "own reactions" on public.spot_reactions for select to authenticated using (user_id = auth.uid());
create policy "see own friendships" on public.friendships for select to authenticated using (auth.uid() in (requester, addressee));
create policy "addressee accepts" on public.friendships for update to authenticated using (addressee = auth.uid()) with check (addressee = auth.uid() and status = 'accepted');
create policy "either side removes" on public.friendships for delete to authenticated using (auth.uid() in (requester, addressee));
create policy "squads for friends" on public.squad_drops for select to authenticated using (user_id = auth.uid() or are_friends(auth.uid(), user_id));
create policy "drop own squad" on public.squad_drops for insert to authenticated with check (user_id = auth.uid() and expires_at <= now() + interval '2 hours');
create policy "end own squad" on public.squad_drops for delete to authenticated using (user_id = auth.uid());

-- Column-level grants: clients can never write points, verified flags, timestamps or reports directly.
revoke all on public.profiles, public.spots, public.checkins, public.spot_reactions, public.friendships, public.squad_drops, public.spot_ticks from anon, authenticated;
grant select on public.spots to anon, authenticated;
grant select on public.profiles, public.checkins, public.spot_reactions, public.friendships, public.squad_drops, public.spot_ticks to authenticated;
grant update (username, school, ghost_mode) on public.profiles to authenticated;
grant insert (spot_id, status_note) on public.checkins to authenticated;
grant update (status) on public.friendships to authenticated;
grant delete on public.friendships, public.squad_drops to authenticated;
grant insert (spot_id, message) on public.squad_drops to authenticated;

-- Aggregates and friend views
create function public.spot_pulse() returns table (spot_id text, school text, now_count int, hour_ago_count int)
language sql stable security definer set search_path = public as $$
  select c.spot_id, p.school,
    count(distinct c.user_id) filter (where c.expires_at > now())::int,
    count(distinct c.user_id) filter (where c.created_at <= now() - interval '1 hour' and c.expires_at > now() - interval '1 hour')::int
  from checkins c join profiles p on p.id = c.user_id
  where c.created_at > now() - interval '4 hours'
  group by 1, 2;
$$;

create function public.spot_reports() returns table (spot_id text, wait_none int, wait_short int, wait_long int, quiet int, buzzing int, loud int, linger_yes int, total int)
language sql stable security definer set search_path = public as $$
  select spot_id,
    count(*) filter (where wait = 'none')::int, count(*) filter (where wait = 'short')::int, count(*) filter (where wait = 'long')::int,
    count(*) filter (where noise = 'quiet')::int, count(*) filter (where noise = 'buzzing')::int, count(*) filter (where noise = 'loud')::int,
    count(*) filter (where linger)::int, count(*)::int
  from checkins where wait is not null and created_at > now() - interval '2 hours' group by spot_id;
$$;

create function public.spot_vibe_reactions() returns table (spot_id text, reaction text, total int)
language sql stable security definer set search_path = public as $$
  select spot_id, reaction, count(distinct user_id)::int
  from spot_reactions where expires_at > now()
  group by 1, 2;
$$;

-- GPS-verified check-in: checks <= 200 m Haversine distance, max 1 verified check-in per spot per 12h, +10 pts.
create function public.verify_checkin(
  p_spot text,
  p_lat double precision,
  p_lng double precision,
  p_spot_lat double precision default null,
  p_spot_lng double precision default null
) returns void language plpgsql security definer set search_path = public as $$
declare
  s_lat double precision;
  s_lng double precision;
  d_m double precision;
begin
  if auth.uid() is null then raise exception 'Sign in first.'; end if;
  perform 1 from profiles where id = auth.uid() for update;
  select lat, lng into s_lat, s_lng from spots where id = p_spot;
  s_lat := coalesce(s_lat, p_spot_lat);
  s_lng := coalesce(s_lng, p_spot_lng);
  if s_lat is null or s_lng is null then raise exception 'Spot location unavailable.'; end if;

  d_m := 12742000 * asin(least(1.0, sqrt(
    power(sin(radians((p_lat - s_lat) / 2)), 2) +
    cos(radians(s_lat)) * cos(radians(p_lat)) * power(sin(radians((p_lng - s_lng) / 2)), 2)
  )));
  if d_m > 200 then
    raise exception 'You are too far from this spot (% m). Get within 200 m (650 ft) to verify.', round(d_m);
  end if;

  if exists (
    select 1 from checkins
    where user_id = auth.uid() and spot_id = p_spot and verified and created_at > now() - interval '12 hours'
  ) then
    raise exception 'Already verified at this spot in the last 12 hours.';
  end if;

  perform set_config('pullup.allow_verified', 'on', true);
  insert into checkins (user_id, spot_id, verified) values (auth.uid(), p_spot, true);
  perform set_config('pullup.allow_verified', 'off', true);
  update profiles set scout_points = scout_points + 10 where id = auth.uid();
end $$;

create function public.file_report(p_spot text, p_wait text, p_noise text, p_linger boolean) returns void
language plpgsql security definer set search_path = public as $$
declare c checkins;
begin
  select * into c from checkins where user_id = auth.uid() and spot_id = p_spot and expires_at > now() for update;
  if c.id is null then raise exception 'Tap Heading There or Verify Here before reporting on this spot.'; end if;
  update checkins set wait = p_wait, noise = p_noise, linger = p_linger where id = c.id;
  if c.wait is null then update profiles set scout_points = scout_points + 3 where id = auth.uid(); end if;
  insert into spot_ticks (spot_id) values (p_spot) on conflict (spot_id) do update set bumped_at = now();
end $$;

create function public.react_vibe(p_spot text, p_reaction text) returns void
language plpgsql security definer set search_path = public as $$
declare
  w text; n text; l boolean;
  had_recent boolean;
begin
  if auth.uid() is null then raise exception 'Sign in first.'; end if;
  if p_reaction = 'packed' then w := 'long'; n := 'loud'; l := false;
  elsif p_reaction = 'fast' then w := 'none'; n := 'buzzing'; l := true;
  elsif p_reaction = 'study' then w := 'none'; n := 'quiet'; l := true;
  elsif p_reaction = 'strict' then w := 'short'; n := 'quiet'; l := false;
  else raise exception 'Invalid vibe reaction.';
  end if;

  select exists (select 1 from spot_reactions where user_id = auth.uid() and spot_id = p_spot and expires_at > now()) into had_recent;
  delete from spot_reactions where user_id = auth.uid() and spot_id = p_spot and expires_at > now();
  insert into spot_reactions (user_id, spot_id, reaction) values (auth.uid(), p_spot, p_reaction);
  update checkins set wait = w, noise = n, linger = l
  where user_id = auth.uid() and spot_id = p_spot and expires_at > now();
  if not had_recent then
    update profiles set scout_points = scout_points + 3 where id = auth.uid();
  end if;
  insert into spot_ticks (spot_id) values (p_spot) on conflict (spot_id) do update set bumped_at = now();
end $$;

create function public.end_checkin() returns void language plpgsql security definer set search_path = public as $$
begin
  with ended as (update checkins set expires_at = now() where user_id = auth.uid() and expires_at > now() returning spot_id)
  insert into spot_ticks (spot_id) select distinct spot_id from ended on conflict (spot_id) do update set bumped_at = now();
end $$;

create function public.friends_out() returns table (username text, school text, spot_id text)
language sql stable security definer set search_path = public as $$
  select p.username, p.school, c.spot_id from checkins c join profiles p on p.id = c.user_id
  where c.expires_at > now() and not p.ghost_mode and are_friends(auth.uid(), p.id);
$$;

-- Leaderboards expose only handle, school and totals. Ghost Mode users are left off by name.
create function public.top_scouts() returns table (username text, school text, points int, checkins int, reports int)
language sql stable security definer set search_path = public as $$
  select p.username, p.school, p.scout_points,
    count(c.id) filter (where c.verified)::int,
    count(c.wait)::int
  from profiles p left join checkins c on c.user_id = p.id
  where p.scout_points > 0 and (not p.ghost_mode or p.id = auth.uid())
  group by p.id order by p.scout_points desc limit 20;
$$;

-- Weekly turf: ONLY GPS-verified visits count; one per person, spot and local day; week starts Monday.
create function public.school_turf() returns table (school text, spot_id text, visits int)
language sql stable security definer set search_path = public as $$
  select p.school, c.spot_id, count(distinct (c.user_id, (c.created_at at time zone 'America/Los_Angeles')::date))::int
  from checkins c join profiles p on p.id = c.user_id
  where c.verified and c.created_at >= date_trunc('week', now() at time zone 'America/Los_Angeles') at time zone 'America/Los_Angeles'
  group by 1, 2;
$$;

create function public.squad_feed() returns table (id uuid, spot_id text, host text, message text, expires_at timestamptz, mine boolean)
language sql stable security definer set search_path = public as $$
  select q.id, q.spot_id, p.username, q.message, q.expires_at, q.user_id = auth.uid()
  from squad_drops q join profiles p on p.id = q.user_id
  where q.expires_at > now() and (q.user_id = auth.uid() or are_friends(auth.uid(), q.user_id));
$$;

create function public.send_friend_request(p_username text) returns void language plpgsql security definer set search_path = public as $$
declare target uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first.'; end if;
  select id into target from profiles where username = lower(trim(p_username));
  if target is null or target = auth.uid() then raise exception 'No one found with that handle.'; end if;
  insert into friendships (requester, addressee) values (auth.uid(), target) on conflict do nothing;
end $$;

create function public.friend_requests() returns table (id uuid, username text) language sql stable security definer set search_path = public as $$
  select p.id, p.username from friendships f join profiles p on p.id = f.requester where f.addressee = auth.uid() and f.status = 'pending';
$$;

revoke execute on all functions in schema public from public, anon;
grant execute on function public.are_friends(uuid, uuid), public.spot_pulse(), public.spot_reports(), public.spot_vibe_reactions(),
  public.verify_checkin(text, double precision, double precision, double precision, double precision),
  public.file_report(text, text, text, boolean), public.react_vibe(text, text),
  public.end_checkin(), public.friends_out(), public.top_scouts(), public.school_turf(), public.squad_feed(),
  public.send_friend_request(text), public.friend_requests() to authenticated;

alter publication supabase_realtime add table public.spot_ticks;

-- Seed spots (mirrors lib/spots.ts; deal text is sample copy, so it is left empty here)
insert into public.spots (id, name, lat, lng, category, price_tier, transit_info, deal_text) values
  ('town-center', 'Sammamish Town Center', 47.6021, -122.0356, 'Commons & plaza', 'Free', '[{"route":"269","walkMin":4,"stop":"228th Ave"}]', null),
  ('met-market', 'Metropolitan Market', 47.607, -122.0343, 'Grocery & deli', '$', '[{"route":"269","walkMin":3,"stop":"228th Ave"}]', null),
  ('pine-lake', 'Pine Lake Park', 47.5879, -122.0388, 'Lake & fields', 'Free', '[{"route":"269","walkMin":8,"stop":"Pine Lake"}]', null),
  ('highlands', 'Issaquah Highlands', 47.5434, -122.015, 'Shops & movies', '$$', '[{"route":"269","walkMin":6,"stop":"Highlands Park & Ride"},{"route":"556","walkMin":6,"stop":"Highlands Park & Ride"}]', null),
  ('pagliacci', 'Pagliacci Pizza', 47.6178, -122.0323, 'Pizza', '$', '[{"route":"269","walkMin":3,"stop":"NE 8th St"}]', null),
  ('zeeks', 'Zeeks Pizza', 47.6058, -122.0384, 'Pizza', '$$', '[{"route":"269","walkMin":4,"stop":"SE 4th St"}]', null),
  ('tea-talk', 'Tea Talk', 47.6166, -122.0357, 'Boba', '$', '[{"route":"269","walkMin":2,"stop":"228th Ave NE"}]', null),
  ('mercurys', 'Mercury''s Coffee', 47.6188, -122.0372, 'Coffee', '$', '[{"route":"269","walkMin":3,"stop":"Inglewood Hill Rd"}]', null);
