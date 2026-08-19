-- ==========================================
-- 0. NETTOYAGE (DROP TABLES) - A executer pour le MVP
-- ==========================================
DROP TABLE IF EXISTS listings CASCADE;
DROP TABLE IF EXISTS user_items CASCADE;
DROP TABLE IF EXISTS products CASCADE;
DROP TABLE IF EXISTS categories CASCADE;
-- On ne drop pas profiles sinon ça casse les utilisateurs Auth existants,
-- mais si tu veux un full reset tu peux décommenter la ligne ci-dessous :
-- DROP TABLE IF EXISTS profiles CASCADE;

-- ==========================================
-- 1. CATEGORIES (Table de référence)
-- ==========================================
-- ==========================================
create table categories (
  id text primary key,
  name text not null,
  description text
);

alter table categories enable row level security;

create policy "Categories are viewable by everyone" on categories
  for select using (true);
-- 2. PROFILES (Utilisateurs)
-- ==========================================
create table if not exists profiles (
  id uuid references auth.users on delete cascade not null primary key,
  updated_at timestamp with time zone,
  username text unique,
  full_name text,
  avatar_url text,
  website text,
  reputation_score int default 0, -- Pour la marketplace future
  constraint username_length check (char_length(username) >= 3)
);

alter table profiles enable row level security;

drop policy if exists "Public profiles are viewable by everyone." on profiles;
create policy "Public profiles are viewable by everyone." on profiles
  for select using (true);

drop policy if exists "Users can insert their own profile." on profiles;
create policy "Users can insert their own profile." on profiles
  for insert with check (auth.uid() = id);

drop policy if exists "Users can update own profile." on profiles;
create policy "Users can update own profile." on profiles
  for update using (auth.uid() = id);


-- ==========================================
-- 3. PRODUCTS (Le Catalogue de référence)
-- ==========================================
create table products (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  category_id text references categories(id), -- Lien strict vers la table categories
  name text not null,       -- ex: "RTX 3080"
  brand text not null,      -- ex: "ASUS"
  model text not null,      -- ex: "ROG Strix"
  specs jsonb default '{}'::jsonb, -- Stocke VRAM, Clock, Socket, etc.
  market_price_min numeric, -- Estimation basse
  market_price_max numeric, -- Estimation haute
  image_url text
);

alter table products enable row level security;

create policy "Products are viewable by everyone." on products
  for select using (true);
  
-- Note: Pour le MVP, seul l'admin/script peut insérer des produits.


-- ==========================================
-- 4. USER ITEMS (Inventaire personnel "Mon Rig")
-- ==========================================
create table user_items (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  user_id uuid references profiles(id) on delete cascade not null,
  product_id uuid references products(id) on delete cascade not null,
  condition text check (condition in ('new', 'used_like_new', 'used_good', 'used_fair', 'broken')),
  purchase_date date,
  notes text
);

alter table user_items enable row level security;

create policy "Users can view their own items." on user_items
  for select using (auth.uid() = user_id);

create policy "Users can insert their own items." on user_items
  for insert with check (auth.uid() = user_id);

create policy "Users can update their own items." on user_items
  for update using (auth.uid() = user_id);

create policy "Users can delete their own items." on user_items
  for delete using (auth.uid() = user_id);


-- ==========================================
-- 5. LISTINGS (La Marketplace)
-- ==========================================
create table listings (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  user_id uuid references profiles(id) on delete cascade not null,
  product_id uuid references products(id) on delete cascade not null, -- Pour faciliter la recherche
  user_item_id uuid references user_items(id) on delete cascade, -- L'objet réel vendu
  price numeric not null,
  title text not null,
  description text,
  status text default 'active' check (status in ('active', 'sold', 'archived')),
  images text[] -- Tableau d'URLs d'images
);

alter table listings enable row level security;

create policy "Listings are viewable by everyone." on listings
  for select using (true);

create policy "Users can insert their own listings." on listings
  for insert with check (auth.uid() = user_id);

create policy "Users can update their own listings." on listings
  for update using (auth.uid() = user_id);

create policy "Users can delete their own listings." on listings
  for delete using (auth.uid() = user_id);


-- ==========================================
-- 6. AUTOMATION (Création profil auto)
-- ==========================================
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, avatar_url, username)
  values (
    new.id, 
    new.raw_user_meta_data->>'full_name', 
    new.raw_user_meta_data->>'avatar_url',
    new.raw_user_meta_data->>'email' -- Fallback temporaire pour le username
  );
  return new;
end;
$$ language plpgsql security definer;

-- Trigger déclenché à chaque inscription
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();