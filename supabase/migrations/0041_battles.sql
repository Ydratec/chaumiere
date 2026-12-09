-- Battle : une question ouverte (« Quel est le meilleur fruit ? »), 2 jours pour proposer (on voit les propositions
-- des autres et on peut changer la sienne), puis un arbre à élimination directe : un duel par jour jusqu'à la finale.
-- Les propositions identiques (même `key`, voir src/modules/battle/engine.ts) ne font qu'une entrée.
-- On vote (et on peut changer d'avis) tant que le duel du jour est ouvert, on argumente dans la discussion du duel,
-- et on peut miser des pièces sur un camp : elles départagent une égalité de voix (sinon tirage au sort).
-- Tout le déroulé se calcule à partir de starts_at et de l'arbre figé (bracket) : pas de tâche planifiée.
-- La battle suivante (question tirée au hasard) commence à la fin de la précédente.

create table battles (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references rooms on delete cascade,
  question text not null,
  starts_at timestamptz not null,
  bracket jsonb, -- figé à la fin des propositions : clés dans l'ordre de l'arbre, null = qualifié d'office
  created_at timestamptz not null default now(),
  unique (room_id, starts_at)
);

create table battle_proposals (
  battle_id uuid not null references battles on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  label text not null check (char_length(label) between 1 and 60),
  key text not null,
  updated_at timestamptz not null default now(),
  primary key (battle_id, user_id)
);

create table battle_votes (
  battle_id uuid not null references battles on delete cascade,
  duel int not null,
  user_id uuid not null references auth.users on delete cascade,
  key text not null,
  primary key (battle_id, duel, user_id)
);

create table battle_stakes (
  battle_id uuid not null references battles on delete cascade,
  duel int not null,
  user_id uuid not null references auth.users on delete cascade,
  key text not null,
  coins int not null check (coins > 0),
  primary key (battle_id, duel, user_id, key)
);

-- Discussion : duel = -1 pendant les propositions, sinon le numéro du duel.
create table battle_messages (
  id bigint generated always as identity primary key,
  battle_id uuid not null references battles on delete cascade,
  duel int not null default -1,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  content text not null check (char_length(content) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index on battle_messages (battle_id, duel, id);

create function battle_room(b uuid) returns uuid
  language sql stable security definer set search_path = public as
$$ select room_id from battles where id = b $$;

alter table battles enable row level security;
alter table battle_proposals enable row level security;
alter table battle_votes enable row level security;
alter table battle_stakes enable row level security;
alter table battle_messages enable row level security;

-- Lecture pour les membres de la salle ; les écritures passent par le serveur (règles de temps vérifiées là-bas),
-- sauf les messages, écrits directement par la discussion.
create policy "lire" on battles for select using (is_member(room_id));
create policy "lire" on battle_proposals for select using (is_member(battle_room(battle_id)));
create policy "lire" on battle_votes for select using (is_member(battle_room(battle_id)));
create policy "lire" on battle_stakes for select using (is_member(battle_room(battle_id)));
create policy "lire" on battle_messages for select using (is_member(battle_room(battle_id)));
create policy "écrire" on battle_messages for insert
  with check (user_id = auth.uid() and is_member(battle_room(battle_id)));

alter publication supabase_realtime add table battle_proposals, battle_votes, battle_stakes, battle_messages;

-- Mise : retire les pièces et les ajoute au camp choisi, en une seule transaction.
create function battle_stake(r uuid, u uuid, b uuid, d int, k text, n int) returns void
  language plpgsql as
$$
begin
  perform farm_add_items(r, u, jsonb_build_object('coins', -n));
  insert into battle_stakes (battle_id, duel, user_id, key, coins) values (b, d, u, k, n)
  on conflict (battle_id, duel, user_id, key) do update set coins = battle_stakes.coins + excluded.coins;
end
$$;

revoke execute on function battle_stake(uuid, uuid, uuid, int, text, int) from public, anon, authenticated;
