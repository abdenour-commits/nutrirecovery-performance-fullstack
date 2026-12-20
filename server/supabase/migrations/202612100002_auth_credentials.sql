-- ============================================================================
-- Own (stateless) authentication credentials
-- Adds username/password login to public.profiles. JWT validation is
-- stateless: after login every request is authenticated from token claims,
-- with no database round-trip on the auth path.
-- ============================================================================

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS username TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS password_hash TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ;

-- Case-insensitive uniqueness for usernames (NULLs allowed for legacy rows).
CREATE UNIQUE INDEX IF NOT EXISTS profiles_username_lower_key
    ON public.profiles (lower(username))
    WHERE username IS NOT NULL;

COMMENT ON COLUMN public.profiles.username IS 'Login identifier, stored lower-case, unique case-insensitively.';
COMMENT ON COLUMN public.profiles.password_hash IS 'scrypt hash in the form scrypt$N$r$p$salt$hash. NULL means no password login.';
COMMENT ON COLUMN public.profiles.is_active IS 'When false, login and token issuance are refused.';
