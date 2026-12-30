-- Questions en direct : une personne lance son questionnaire, toute la salle répond en même temps, le résultat
-- s'affiche dès que tout le monde a répondu (ou à la fin du chrono, ou quand l'animateur le demande).
-- Règles : src/modules/live/engine.ts. Tout est écrit par le serveur (app/api/live/[roomId]).
--
-- Seule live_sessions est lisible par les membres (temps réel) : les questions à venir, les réponses et les
-- questionnaires des autres ne sortent que par le serveur, au bon moment.

create table live_sets (                       -- les questionnaires (brouillons compris)
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references rooms on delete cascade,
  owner uuid not null references auth.users on delete cascade,
  title text not null default '',
  seconds int not null default 0,              -- chrono par question ; 0 = sans chrono
  questions jsonb not null default '[]',       -- [{ kind, text, options?, answer? }]
  updated_at timestamptz not null default now()
);
create index live_sets_owner on live_sets (room_id, owner, updated_at desc);

create table live_sessions (                   -- une partie en direct
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references rooms on delete cascade,
  host uuid not null references auth.users on delete cascade,
  title text not null,
  n int not null,
  seconds int not null default 0,
  status text not null default 'lobby' check (status in ('lobby', 'question', 'results', 'done')),
  idx int not null default 0,                  -- question en cours
  closes_at timestamptz,                       -- fin du chrono de la question en cours
  players uuid[] not null default '{}',
  answered uuid[] not null default '{}',       -- qui a répondu à la question en cours (pas quoi)
  rev int not null default 0,                  -- change quand une bonne réponse est désignée
  created_at timestamptz not null default now()
);
create index live_sessions_room on live_sessions (room_id, created_at desc);

create table live_questions (                  -- copie des questions au lancement
  session_id uuid not null references live_sessions on delete cascade,
  idx int not null,
  q jsonb not null,
  correct jsonb not null default '[]',         -- bonnes réponses (clés), souvent vide ; peut être désignée bien plus tard
  primary key (session_id, idx)
);

create table live_answers (
  session_id uuid not null references live_sessions on delete cascade,
  idx int not null,
  user_id uuid not null references auth.users on delete cascade,
  content text not null check (char_length(content) between 1 and 1000),
  at timestamptz not null default now(),
  primary key (session_id, idx, user_id)
);

alter table live_sets enable row level security;
alter table live_sessions enable row level security;
alter table live_questions enable row level security;
alter table live_answers enable row level security;
create policy "membres" on live_sessions for select using (is_member(room_id));

alter publication supabase_realtime add table live_sessions;

-- Lancer : la partie et la copie de ses questions, d'un seul coup.
create function live_launch(r uuid, u uuid, t text, secs int, qs jsonb) returns uuid
  language plpgsql set search_path = public as $$
declare s uuid;
begin
  insert into live_sessions (room_id, host, title, n, seconds, players)
  values (r, u, t, jsonb_array_length(qs), secs, array[u]) returning id into s;
  insert into live_questions (session_id, idx, q, correct)
  select s, (e.n - 1)::int, e.x - 'answer', case when e.x ? 'answer' then jsonb_build_array(e.x->'answer') else '[]' end
  from jsonb_array_elements(qs) with ordinality as e(x, n);
  return s;
end $$;

create function live_join(s uuid, u uuid) returns void language sql set search_path = public as $$
  update live_sessions set players = array_append(players, u) where id = s and status <> 'done' and not (u = any(players));
$$;

-- Répondre (ou changer sa réponse tant que la question est ouverte). Le verrou sur la partie évite que deux dernières
-- réponses simultanées s'ignorent : la question se ferme dès que tous les joueurs ont répondu.
create function live_answer(s uuid, u uuid, i int, c text) returns boolean
  language plpgsql set search_path = public as $$
declare ls live_sessions;
begin
  select * into ls from live_sessions where id = s for update;
  if not found or ls.status <> 'question' or ls.idx <> i or (ls.closes_at is not null and now() > ls.closes_at + interval '1 second') then
    return false;
  end if;
  insert into live_answers (session_id, idx, user_id, content) values (s, i, u, c)
  on conflict (session_id, idx, user_id) do update set content = excluded.content, at = now();
  if not (u = any(ls.players)) then ls.players := array_append(ls.players, u); end if;
  if not (u = any(ls.answered)) then ls.answered := array_append(ls.answered, u); end if;
  update live_sessions set players = ls.players, answered = ls.answered,
    status = case when ls.answered @> ls.players then 'results' else 'question' end
  where id = s;
  return true;
end $$;

-- Désigner (ou retirer) une bonne réponse.
create function live_mark(s uuid, i int, k text) returns void language plpgsql set search_path = public as $$
begin
  update live_questions set correct = case when correct ? k then correct - k else correct || to_jsonb(k) end
  where session_id = s and idx = i;
  update live_sessions set rev = rev + 1 where id = s;
end $$;

revoke all on function live_launch(uuid, uuid, text, int, jsonb) from public, anon, authenticated;
revoke all on function live_join(uuid, uuid) from public, anon, authenticated;
revoke all on function live_answer(uuid, uuid, int, text) from public, anon, authenticated;
revoke all on function live_mark(uuid, int, text) from public, anon, authenticated;
grant execute on function live_launch(uuid, uuid, text, int, jsonb) to service_role;
grant execute on function live_join(uuid, uuid) to service_role;
grant execute on function live_answer(uuid, uuid, int, text) to service_role;
grant execute on function live_mark(uuid, int, text) to service_role;
