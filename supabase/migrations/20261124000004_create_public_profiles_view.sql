-- ArcadeHub: Restricted Public Profiles View
-- Migration: 20261124000004_create_public_profiles_view.sql
-- Description: Exposes a restricted view of user profiles without revealing internal account roles

CREATE OR REPLACE VIEW public.public_profiles AS
SELECT
    id,
    username,
    display_name,
    avatar_url,
    created_at
FROM public.profiles;

-- Grant public read access to the sanitized view
GRANT SELECT ON public.public_profiles TO anon, authenticated;
