-- NutriRecovery Performance (BetterFit) — Initial Supabase PostgreSQL Schema
-- Covers:
-- 1. Profiles, Teams, Seasons & RBAC (Player, Coach, Specialist, Admin)
-- 2. System 1: Muscle Recovery Protocols & Personalized Daily Prescriptions
-- 3. System 2: Sports Nutrition Profiles, Session-Based Plans & Hydration Logs
-- 4. System 3: Performance Lab Tests, Training Sessions, Matches & Video Analyses
-- 5. System 4: Sleep, Daily Morning Check-ins (8:00), Smart Readiness & Fatigue Alerts
-- 6. Module 4: BetterFit Supplement Intelligence, Smart Dosage Time Engine & Interactions
-- 7. Pilot Study & Coach Evaluation Metrics

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- ENUMS
-- ============================================================================
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('player', 'coach', 'specialist', 'admin');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE football_position AS ENUM ('GK', 'CB', 'FB', 'CDM', 'CM', 'CAM', 'WINGER', 'ST');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE training_phase AS ENUM ('pre_season', 'in_season', 'recovery', 'off_season');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE athletic_goal AS ENUM ('performance', 'muscle_gain', 'fat_loss', 'recovery', 'maintenance');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE protocol_category AS ENUM (
        'high_intensity_session',
        'post_match',
        'strength_training',
        'endurance_training',
        'high_fatigue'
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE meal_timing_type AS ENUM (
        'pre_training',
        'intra_training',
        'post_training',
        'pre_match',
        'daily_hydration',
        'supplements'
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE readiness_status AS ENUM ('optimal', 'moderate', 'caution', 'rest_recommended');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE alert_severity AS ENUM ('low', 'medium', 'high', 'critical');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE evidence_grade AS ENUM ('A', 'B', 'C', 'D');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE session_intensity AS ENUM ('low', 'moderate', 'high', 'match');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ============================================================================
-- HELPER TRIGGERS
-- ============================================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- 1. PROFILES, TEAMS, SEASONS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    auth_user_id UUID UNIQUE,
    email TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    role user_role NOT NULL DEFAULT 'player',
    phone TEXT,
    preferred_language TEXT NOT NULL DEFAULT 'fr',
    avatar_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.teams (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    club_name TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Senior',
    country TEXT NOT NULL DEFAULT 'DZ',
    coach_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.seasons (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.team_memberships (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
    player_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    season_id UUID REFERENCES public.seasons(id) ON DELETE SET NULL,
    jersey_number INTEGER,
    position football_position,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (team_id, player_id, season_id)
);

-- ============================================================================
-- 2. SYSTEM 2: SPORTS NUTRITION PROFILES & PLANS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.nutrition_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    player_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
    managed_by_coach_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    age INTEGER NOT NULL CHECK (age >= 12 AND age <= 60),
    weight_kg NUMERIC(5,2) NOT NULL CHECK (weight_kg > 30 AND weight_kg < 200),
    height_cm NUMERIC(5,2) NOT NULL CHECK (height_cm > 120 AND height_cm < 230),
    position football_position NOT NULL DEFAULT 'CM',
    weekly_sessions INTEGER NOT NULL DEFAULT 5 CHECK (weekly_sessions >= 0 AND weekly_sessions <= 21),
    training_load_start_date DATE,
    training_phase training_phase NOT NULL DEFAULT 'in_season',
    next_match_at TIMESTAMPTZ,
    athletic_goal athletic_goal NOT NULL DEFAULT 'performance',
    dietary_habits TEXT,
    food_preferences JSONB NOT NULL DEFAULT '[]'::jsonb,
    allergies JSONB NOT NULL DEFAULT '[]'::jsonb,
    daily_calorie_target INTEGER,
    carbs_target_g INTEGER,
    protein_target_g INTEGER,
    fat_target_g INTEGER,
    hydration_target_ml INTEGER,
    updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.nutrition_plans (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    player_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    plan_date DATE NOT NULL,
    session_type session_intensity NOT NULL DEFAULT 'moderate',
    session_time TIMESTAMPTZ,
    match_time TIMESTAMPTZ,
    total_calories INTEGER NOT NULL,
    carbs_g INTEGER NOT NULL,
    protein_g INTEGER NOT NULL,
    fat_g INTEGER NOT NULL,
    hydration_target_ml INTEGER NOT NULL,
    meal_recommendations JSONB NOT NULL DEFAULT '[]'::jsonb,
    coach_modified BOOLEAN NOT NULL DEFAULT FALSE,
    coach_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.hydration_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    player_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    logged_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    amount_ml INTEGER NOT NULL CHECK (amount_ml > 0 AND amount_ml <= 5000),
    beverage_type TEXT NOT NULL DEFAULT 'water',
    electrolytes_included BOOLEAN NOT NULL DEFAULT FALSE,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 3. SYSTEM 1: MUSCLE RECOVERY PROTOCOLS & PRESCRIPTIONS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.recovery_protocols (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    title_ar TEXT,
    title_fr TEXT,
    category protocol_category NOT NULL,
    description TEXT NOT NULL,
    duration_minutes INTEGER NOT NULL DEFAULT 30,
    modalities JSONB NOT NULL DEFAULT '[]'::jsonb,
    steps JSONB NOT NULL DEFAULT '[]'::jsonb,
    hydration_advice TEXT,
    nutrition_advice TEXT,
    sleep_advice TEXT,
    contraindications JSONB NOT NULL DEFAULT '[]'::jsonb,
    is_template BOOLEAN NOT NULL DEFAULT TRUE,
    team_id UUID REFERENCES public.teams(id) ON DELETE CASCADE,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.player_recovery_prescriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    player_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    protocol_id UUID REFERENCES public.recovery_protocols(id) ON DELETE SET NULL,
    prescribed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    prescription_date DATE NOT NULL,
    readiness_score_snapshot NUMERIC(5,2),
    sleep_target_hours NUMERIC(3,1) NOT NULL DEFAULT 8.5,
    hydration_target_ml INTEGER NOT NULL DEFAULT 3000,
    nutrition_focus TEXT NOT NULL,
    movement_recovery_plan JSONB NOT NULL DEFAULT '[]'::jsonb,
    coach_notes TEXT,
    is_completed BOOLEAN NOT NULL DEFAULT FALSE,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 4. SYSTEM 3: PERFORMANCE LAB, TRAINING SESSIONS, MATCHES & VIDEO
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.training_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    team_id UUID REFERENCES public.teams(id) ON DELETE SET NULL,
    player_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    season_id UUID REFERENCES public.seasons(id) ON DELETE SET NULL,
    session_date TIMESTAMPTZ NOT NULL,
    session_type TEXT NOT NULL,
    intensity session_intensity NOT NULL DEFAULT 'moderate',
    duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
    rpe NUMERIC(3,1) NOT NULL CHECK (rpe >= 1 AND rpe <= 10),
    internal_load_au NUMERIC(8,2) NOT NULL,
    coach_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.matches (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
    season_id UUID REFERENCES public.seasons(id) ON DELETE SET NULL,
    opponent TEXT NOT NULL,
    match_datetime TIMESTAMPTZ NOT NULL,
    is_home BOOLEAN NOT NULL DEFAULT TRUE,
    competition TEXT NOT NULL DEFAULT 'League',
    minutes_played_by_player JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.performance_tests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    player_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    season_id UUID REFERENCES public.seasons(id) ON DELETE SET NULL,
    recorded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    tested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    vertical_jump_cm NUMERIC(5,2),
    sprint_10m_sec NUMERIC(4,2),
    sprint_20m_sec NUMERIC(4,2),
    strength_score NUMERIC(6,2),
    rpe NUMERIC(3,1) CHECK (rpe >= 1 AND rpe <= 10),
    doms NUMERIC(3,1) CHECK (doms >= 1 AND doms <= 10),
    sleep_quality NUMERIC(3,1) CHECK (sleep_quality >= 1 AND sleep_quality <= 10),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.video_analyses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    player_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    uploaded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    season_id UUID REFERENCES public.seasons(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    video_url TEXT NOT NULL,
    analysis_type TEXT NOT NULL DEFAULT 'biomechanics',
    findings JSONB NOT NULL DEFAULT '{}'::jsonb,
    coach_feedback TEXT,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 5. SYSTEM 4: SLEEP, DAILY CHECK-INS (08:00), READINESS & FATIGUE ALERTS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.daily_checkins (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    player_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    checkin_date DATE NOT NULL,
    checkin_time TIME NOT NULL DEFAULT '08:00:00',
    sleep_hours NUMERIC(4,2) NOT NULL CHECK (sleep_hours >= 0 AND sleep_hours <= 24),
    sleep_quality INTEGER NOT NULL CHECK (sleep_quality >= 1 AND sleep_quality <= 10),
    fatigue_score INTEGER NOT NULL CHECK (fatigue_score >= 1 AND fatigue_score <= 10),
    doms_score INTEGER NOT NULL CHECK (doms_score >= 1 AND doms_score <= 10),
    hydration_score INTEGER NOT NULL DEFAULT 7 CHECK (hydration_score >= 1 AND hydration_score <= 10),
    stress_score INTEGER NOT NULL DEFAULT 3 CHECK (stress_score >= 1 AND stress_score <= 10),
    mood_notes TEXT,
    readiness_score NUMERIC(5,2) NOT NULL,
    readiness_status readiness_status NOT NULL,
    readiness_breakdown JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (player_id, checkin_date)
);

CREATE TABLE IF NOT EXISTS public.fatigue_alerts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    player_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    checkin_id UUID REFERENCES public.daily_checkins(id) ON DELETE SET NULL,
    alert_date DATE NOT NULL,
    severity alert_severity NOT NULL,
    trigger_reasons JSONB NOT NULL DEFAULT '[]'::jsonb,
    acwr_ratio NUMERIC(4,2),
    recommended_action TEXT NOT NULL,
    acknowledged_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    acknowledged_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 6. MODULE 4: BETTERFIT SUPPLEMENT INTELLIGENCE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.supplements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    name_ar TEXT,
    category TEXT NOT NULL,
    athletic_goals JSONB NOT NULL DEFAULT '[]'::jsonb,
    default_timing TEXT NOT NULL,
    suggested_dose_formula TEXT NOT NULL,
    standard_dose_description TEXT NOT NULL,
    administration_method TEXT NOT NULL,
    requires_loading BOOLEAN NOT NULL DEFAULT FALSE,
    loading_protocol TEXT,
    timing_windows JSONB NOT NULL DEFAULT '[]'::jsonb,
    studied_duration TEXT NOT NULL,
    caution_conditions JSONB NOT NULL DEFAULT '[]'::jsonb,
    evidence_grade evidence_grade NOT NULL DEFAULT 'A',
    scientific_references JSONB NOT NULL DEFAULT '[]'::jsonb,
    is_mvp_core BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.supplement_interactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    supplement_id UUID NOT NULL REFERENCES public.supplements(id) ON DELETE CASCADE,
    interacts_with TEXT NOT NULL,
    interaction_type TEXT NOT NULL DEFAULT 'medication',
    severity alert_severity NOT NULL DEFAULT 'medium',
    clinical_note TEXT NOT NULL,
    requires_specialist_review BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.supplement_assessments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    player_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    assessed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    age INTEGER NOT NULL,
    sport_type TEXT NOT NULL DEFAULT 'football',
    weekly_training_volume_hours NUMERIC(4,1) NOT NULL,
    athletic_goal athletic_goal NOT NULL,
    current_diet_summary TEXT,
    current_supplements JSONB NOT NULL DEFAULT '[]'::jsonb,
    allergies JSONB NOT NULL DEFAULT '[]'::jsonb,
    medications JSONB NOT NULL DEFAULT '[]'::jsonb,
    health_conditions JSONB NOT NULL DEFAULT '[]'::jsonb,
    blood_tests JSONB NOT NULL DEFAULT '{}'::jsonb,
    recommended_supplements JSONB NOT NULL DEFAULT '[]'::jsonb,
    interactions_detected JSONB NOT NULL DEFAULT '[]'::jsonb,
    requires_specialist_review BOOLEAN NOT NULL DEFAULT FALSE,
    specialist_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.player_supplement_plans (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    player_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    supplement_id UUID NOT NULL REFERENCES public.supplements(id) ON DELETE CASCADE,
    assessment_id UUID REFERENCES public.supplement_assessments(id) ON DELETE SET NULL,
    prescribed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    calculated_dose TEXT NOT NULL,
    administration_method TEXT NOT NULL,
    loading_phase_active BOOLEAN NOT NULL DEFAULT FALSE,
    scheduled_times JSONB NOT NULL DEFAULT '[]'::jsonb,
    duration_weeks INTEGER,
    caution_flags JSONB NOT NULL DEFAULT '[]'::jsonb,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 7. PILOT STUDY & COACH FEEDBACK METRICS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.pilot_evaluations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    team_id UUID REFERENCES public.teams(id) ON DELETE CASCADE,
    evaluator_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    evaluation_date DATE NOT NULL DEFAULT CURRENT_DATE,
    coach_time_saved_minutes INTEGER NOT NULL DEFAULT 0,
    player_adherence_rate NUMERIC(5,2) NOT NULL DEFAULT 0,
    pre_match_decisions_improved BOOLEAN NOT NULL DEFAULT TRUE,
    technology_adoption_score INTEGER CHECK (technology_adoption_score >= 1 AND technology_adoption_score <= 10),
    coach_feedback TEXT,
    metrics_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- INDEXES
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_team_memberships_team ON public.team_memberships(team_id);
CREATE INDEX IF NOT EXISTS idx_team_memberships_player ON public.team_memberships(player_id);
CREATE INDEX IF NOT EXISTS idx_daily_checkins_player_date ON public.daily_checkins(player_id, checkin_date DESC);
CREATE INDEX IF NOT EXISTS idx_training_sessions_player_date ON public.training_sessions(player_id, session_date DESC);
CREATE INDEX IF NOT EXISTS idx_performance_tests_player_date ON public.performance_tests(player_id, tested_at DESC);
CREATE INDEX IF NOT EXISTS idx_fatigue_alerts_player_date ON public.fatigue_alerts(player_id, alert_date DESC);
CREATE INDEX IF NOT EXISTS idx_hydration_logs_player_date ON public.hydration_logs(player_id, logged_at DESC);
CREATE INDEX IF NOT EXISTS idx_player_supplement_plans_player ON public.player_supplement_plans(player_id, is_active);

-- ============================================================================
-- UPDATED_AT TRIGGERS
-- ============================================================================
DO $$
DECLARE
    t TEXT;
BEGIN
    FOREACH t IN ARRAY ARRAY[
        'profiles', 'teams', 'seasons', 'nutrition_profiles', 'nutrition_plans',
        'recovery_protocols', 'player_recovery_prescriptions', 'training_sessions',
        'matches', 'daily_checkins', 'supplements', 'player_supplement_plans'
    ]
    LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', t, t);
        EXECUTE format('CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();', t, t);
    END LOOP;
END $$;

-- ============================================================================
-- SUPABASE AUTH USER SYNC TRIGGER (auth.users -> public.profiles)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, auth_user_id, email, full_name, role)
    VALUES (
        NEW.id,
        NEW.id,
        COALESCE(NEW.email, ''),
        COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(COALESCE(NEW.email, 'player@nutrirecovery.app'), '@', 1)),
        COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'player')
    )
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Attach trigger only if auth.users exists (Supabase environment)
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'auth' AND table_name = 'users'
    ) THEN
        DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
        CREATE TRIGGER on_auth_user_created
            AFTER INSERT ON auth.users
            FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();
    END IF;
END $$;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seasons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nutrition_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nutrition_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hydration_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recovery_protocols ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.player_recovery_prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.training_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.performance_tests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.video_analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_checkins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fatigue_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.supplements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.supplement_interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.supplement_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.player_supplement_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pilot_evaluations ENABLE ROW LEVEL SECURITY;

-- Public read access to evidence-based supplement catalog & template recovery protocols
CREATE POLICY "Supplements catalog readable by authenticated users"
    ON public.supplements FOR SELECT TO authenticated USING (true);

CREATE POLICY "Supplement interactions readable by authenticated users"
    ON public.supplement_interactions FOR SELECT TO authenticated USING (true);

CREATE POLICY "Template recovery protocols readable by authenticated users"
    ON public.recovery_protocols FOR SELECT TO authenticated USING (is_template = true OR created_by = auth.uid());

-- Player self-access and coach/specialist team access policies
CREATE POLICY "Users can view own profile"
    ON public.profiles FOR SELECT TO authenticated
    USING (id = auth.uid() OR auth_user_id = auth.uid());

CREATE POLICY "Users can update own profile"
    ON public.profiles FOR UPDATE TO authenticated
    USING (id = auth.uid() OR auth_user_id = auth.uid());

CREATE POLICY "Players and assigned coaches can view daily checkins"
    ON public.daily_checkins FOR SELECT TO authenticated
    USING (
        player_id = auth.uid()
        OR EXISTS (
            SELECT 1 FROM public.team_memberships tm
            JOIN public.teams t ON t.id = tm.team_id
            WHERE tm.player_id = daily_checkins.player_id
              AND t.coach_id = auth.uid()
        )
    );

CREATE POLICY "Players can insert own daily checkins"
    ON public.daily_checkins FOR INSERT TO authenticated
    WITH CHECK (player_id = auth.uid());

CREATE POLICY "Players and coaches manage nutrition profiles"
    ON public.nutrition_profiles FOR ALL TO authenticated
    USING (
        player_id = auth.uid()
        OR managed_by_coach_id = auth.uid()
    );
