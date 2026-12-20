-- ============================================================================
-- Add the Nutritionist role for public website self-registration.
-- Existing accounts and role values (including legacy 'specialist') are
-- preserved untouched.
-- ============================================================================

ALTER TYPE public.user_role ADD VALUE IF NOT EXISTS 'nutritionist';
