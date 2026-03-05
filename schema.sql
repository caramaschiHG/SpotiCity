-- 1. Profiles (Update existing table or create if missing)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE
);

DO $$ 
BEGIN 
  ALTER TABLE public.profiles ADD COLUMN spotify_id TEXT UNIQUE;
EXCEPTION WHEN duplicate_column THEN END; $$;

DO $$ 
BEGIN 
  ALTER TABLE public.profiles ADD COLUMN display_name TEXT;
EXCEPTION WHEN duplicate_column THEN END; $$;

DO $$ 
BEGIN 
  ALTER TABLE public.profiles ADD COLUMN avatar_url TEXT;
EXCEPTION WHEN duplicate_column THEN END; $$;

DO $$ 
BEGIN 
  ALTER TABLE public.profiles ADD COLUMN position_x FLOAT DEFAULT random() * 200 - 100;
EXCEPTION WHEN duplicate_column THEN END; $$;

DO $$ 
BEGIN 
  ALTER TABLE public.profiles ADD COLUMN position_z FLOAT DEFAULT random() * 200 - 100;
EXCEPTION WHEN duplicate_column THEN END; $$;

DO $$ 
BEGIN 
  ALTER TABLE public.profiles ADD COLUMN building_data JSONB DEFAULT '{}';
EXCEPTION WHEN duplicate_column THEN END; $$;

DO $$ 
BEGIN 
  ALTER TABLE public.profiles ADD COLUMN created_at TIMESTAMPTZ DEFAULT now();
EXCEPTION WHEN duplicate_column THEN END; $$;

DO $$ 
BEGIN 
  ALTER TABLE public.profiles ADD COLUMN updated_at TIMESTAMPTZ DEFAULT now();
EXCEPTION WHEN duplicate_column THEN END; $$;

-- XP System columns
DO $$ 
BEGIN 
  ALTER TABLE public.profiles ADD COLUMN xp INT DEFAULT 0;
EXCEPTION WHEN duplicate_column THEN END; $$;

DO $$ 
BEGIN 
  ALTER TABLE public.profiles ADD COLUMN level INT DEFAULT 1;
EXCEPTION WHEN duplicate_column THEN END; $$;

DO $$ 
BEGIN 
  ALTER TABLE public.profiles ADD COLUMN total_listening_hours FLOAT DEFAULT 0;
EXCEPTION WHEN duplicate_column THEN END; $$;


-- Spotify token persistence (server-side polling + refresh)
DO $$
BEGIN
  ALTER TABLE public.profiles ADD COLUMN spotify_access_token TEXT;
EXCEPTION WHEN duplicate_column THEN END; $$;

DO $$
BEGIN
  ALTER TABLE public.profiles ADD COLUMN spotify_refresh_token TEXT;
EXCEPTION WHEN duplicate_column THEN END; $$;

DO $$
BEGIN
  ALTER TABLE public.profiles ADD COLUMN spotify_token_expires_at TIMESTAMPTZ;
EXCEPTION WHEN duplicate_column THEN END; $$;


-- 2. Listening Stats
CREATE TABLE IF NOT EXISTS public.listening_stats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  total_minutes INT DEFAULT 0,
  top_genres TEXT[] DEFAULT '{}',
  top_artists JSONB DEFAULT '[]',
  top_tracks JSONB DEFAULT '[]',
  unique_artists INT DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id)
);

-- 3. Now Playing
CREATE TABLE IF NOT EXISTS public.now_playing (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  track_name TEXT,
  artist_name TEXT,
  album_art_url TEXT,
  bpm FLOAT DEFAULT 120,
  energy FLOAT DEFAULT 0.5,
  is_playing BOOLEAN DEFAULT false,
  genre TEXT,
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 4. Enable Realtime
-- This might fail if the table is already in the publication, so we wrap it
DO $$ 
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.now_playing;
EXCEPTION WHEN duplicate_object THEN END; $$;

-- 5. RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listening_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.now_playing ENABLE ROW LEVEL SECURITY;

-- 6. Policies (ignore if existing)
DO $$ BEGIN
  CREATE POLICY "Public read profiles" ON public.profiles FOR SELECT USING (true);
EXCEPTION WHEN duplicate_object THEN END $$;

DO $$ BEGIN
  CREATE POLICY "Public read stats" ON public.listening_stats FOR SELECT USING (true);
EXCEPTION WHEN duplicate_object THEN END $$;

DO $$ BEGIN
  CREATE POLICY "Public read now_playing" ON public.now_playing FOR SELECT USING (true);
EXCEPTION WHEN duplicate_object THEN END $$;

DO $$ BEGIN
  CREATE POLICY "Owner update profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
EXCEPTION WHEN duplicate_object THEN END $$;

DO $$ BEGIN
  CREATE POLICY "Owner upsert stats" ON public.listening_stats FOR ALL USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN END $$;

DO $$ BEGIN
  CREATE POLICY "Owner upsert now_playing" ON public.now_playing FOR ALL USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN END $$;

-- 7. XP/Level System Functions
-- Calculate level from XP (formula: level = floor(sqrt(xp / 100)) + 1)
CREATE OR REPLACE FUNCTION calculate_level(xp_amount INT)
RETURNS INT AS $$
BEGIN
  RETURN floor(sqrt(xp_amount::float / 100)) + 1;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Calculate XP needed for next level
CREATE OR REPLACE FUNCTION xp_to_next_level(current_level INT)
RETURNS INT AS $$
BEGIN
  RETURN (current_level * current_level) * 100;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Update user XP and level based on listening hours
CREATE OR REPLACE FUNCTION update_user_xp_from_listening()
RETURNS TRIGGER AS $$
DECLARE
  new_xp INT;
  new_level INT;
BEGIN
  -- 1 hour = 10 XP
  new_xp := floor(NEW.total_minutes / 60.0 * 10)::INT;
  new_level := calculate_level(new_xp);
  
  UPDATE public.profiles 
  SET 
    xp = new_xp,
    level = new_level,
    total_listening_hours = NEW.total_minutes / 60.0,
    updated_at = now()
  WHERE id = NEW.user_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to auto-update XP when listening_stats changes
DROP TRIGGER IF EXISTS update_xp_on_listening ON public.listening_stats;
CREATE TRIGGER update_xp_on_listening
  AFTER INSERT OR UPDATE ON public.listening_stats
  FOR EACH ROW
  EXECUTE FUNCTION update_user_xp_from_listening();
