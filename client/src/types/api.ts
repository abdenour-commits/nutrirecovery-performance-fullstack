// Generated from the NutriRecovery OpenAPI 3.1 document (v1.0.0). Regenerate rather than hand-edit.

export type AlertSeverity = 'low' | 'medium' | 'high' | 'critical';

export type AthleticGoal = 'performance' | 'muscle_gain' | 'fat_loss' | 'recovery' | 'maintenance';

export interface CheckinWithAlertsResponse {
  checkin: DailyCheckinRead;
  triggered_alert?: FatigueAlertRead | null;
  coach_decision_hint: string;
}

export interface CoachDashboardResponse {
  team_id: string;
  team_name: string;
  date: string;
  total_players: number;
  checkin_compliance_rate: number;
  average_readiness_score?: number | null;
  players_needing_attention: number;
  player_cards: CoachPlayerCard[];
}

export interface CoachPlayerCard {
  player_id: string;
  full_name: string;
  position?: string | null;
  jersey_number?: number | null;
  latest_readiness_score?: number | null;
  readiness_status?: ReadinessStatus | null;
  sleep_hours?: number | null;
  hydration_progress_pct: number;
  weekly_load_au: number;
  open_alert_severity?: AlertSeverity | null;
  match_starter_recommendation: string;
}

export interface DailyCheckinCreate {
  player_id?: string | null;
  checkin_date?: string;
  checkin_time?: string;
  sleep_hours: number;
  sleep_quality: number;
  fatigue_score: number;
  doms_score: number;
  hydration_score?: number;
  stress_score?: number;
  mood_notes?: string | null;
}

export interface DailyCheckinRead {
  id: string;
  player_id: string;
  checkin_date: string;
  checkin_time: string;
  sleep_hours: number;
  sleep_quality: number;
  fatigue_score: number;
  doms_score: number;
  hydration_score: number;
  stress_score: number;
  mood_notes?: string | null;
  readiness_score: number;
  readiness_status: ReadinessStatus;
  readiness_breakdown: Record<string, unknown>;
  created_at: string;
}

export interface DailyRecoveryPrescriptionRequest {
  player_id: string;
  prescription_date?: string;
  session_intensity?: SessionIntensity;
  is_match_day_plus_one?: boolean;
  coach_notes?: string | null;
}

export interface DevTokenRequest {
  user_id: string;
}

export type EvidenceGrade = 'A' | 'B' | 'C' | 'D';

export interface FatigueAlertRead {
  id: string;
  player_id: string;
  checkin_id?: string | null;
  alert_date: string;
  severity: AlertSeverity;
  trigger_reasons: string[];
  acwr_ratio?: number | null;
  recommended_action: string;
  acknowledged_by?: string | null;
  acknowledged_at?: string | null;
  created_at: string;
}

export type FootballPosition = 'GK' | 'CB' | 'FB' | 'CDM' | 'CM' | 'CAM' | 'WINGER' | 'ST';

export interface GenerateNutritionPlanRequest {
  player_id: string;
  plan_date?: string;
  session_type?: SessionIntensity;
  session_time?: string | null;
  match_time?: string | null;
  coach_notes?: string | null;
}

export interface HTTPValidationError {
  detail?: ValidationError[];
}

export interface HydrationLogCreate {
  player_id?: string | null;
  amount_ml: number;
  beverage_type?: string;
  electrolytes_included?: boolean;
  notes?: string | null;
}

export interface HydrationLogRead {
  id: string;
  player_id: string;
  logged_at: string;
  amount_ml: number;
  beverage_type: string;
  electrolytes_included: boolean;
  notes?: string | null;
}

export interface MatchCreate {
  team_id: string;
  season_id?: string | null;
  opponent: string;
  match_datetime: string;
  is_home?: boolean;
  competition?: string;
  minutes_played_by_player?: Record<string, number>;
}

export interface MatchRead {
  id: string;
  team_id: string;
  season_id?: string | null;
  opponent: string;
  match_datetime: string;
  is_home: boolean;
  competition: string;
  minutes_played_by_player: Record<string, number>;
  created_at: string;
}

export interface NutritionPlanCoachUpdate {
  total_calories?: number | null;
  carbs_g?: number | null;
  protein_g?: number | null;
  fat_g?: number | null;
  hydration_target_ml?: number | null;
  meal_recommendations?: Record<string, unknown>[] | null;
  coach_notes?: string | null;
}

export interface NutritionPlanRead {
  id: string;
  player_id: string;
  created_by?: string | null;
  plan_date: string;
  session_type: SessionIntensity;
  session_time?: string | null;
  match_time?: string | null;
  total_calories: number;
  carbs_g: number;
  protein_g: number;
  fat_g: number;
  hydration_target_ml: number;
  meal_recommendations: Record<string, unknown>[];
  coach_modified: boolean;
  coach_notes?: string | null;
  created_at: string;
}

export interface NutritionProfileRead {
  id: string;
  player_id: string;
  managed_by_coach_id?: string | null;
  age: number;
  weight_kg: number;
  height_cm: number;
  position: FootballPosition;
  weekly_sessions: number;
  training_load_start_date?: string | null;
  training_phase: TrainingPhase;
  next_match_at?: string | null;
  athletic_goal: AthleticGoal;
  dietary_habits?: string | null;
  food_preferences: string[];
  allergies: string[];
  daily_calorie_target?: number | null;
  carbs_target_g?: number | null;
  protein_target_g?: number | null;
  fat_target_g?: number | null;
  hydration_target_ml?: number | null;
  updated_at: string;
}

export interface NutritionProfileUpsert {
  age: number;
  weight_kg: number;
  height_cm: number;
  position?: FootballPosition;
  weekly_sessions?: number;
  training_load_start_date?: string | null;
  training_phase?: TrainingPhase;
  next_match_at?: string | null;
  athletic_goal?: AthleticGoal;
  dietary_habits?: string | null;
  food_preferences?: string[];
  allergies?: string[];
}

export interface PerformanceTestCreate {
  player_id: string;
  season_id?: string | null;
  tested_at?: string;
  vertical_jump_cm?: number | null;
  sprint_10m_sec?: number | null;
  sprint_20m_sec?: number | null;
  strength_score?: number | null;
  rpe?: number | null;
  doms?: number | null;
  sleep_quality?: number | null;
  notes?: string | null;
}

export interface PerformanceTestRead {
  id: string;
  player_id: string;
  season_id?: string | null;
  recorded_by?: string | null;
  tested_at: string;
  vertical_jump_cm?: number | null;
  sprint_10m_sec?: number | null;
  sprint_20m_sec?: number | null;
  strength_score?: number | null;
  rpe?: number | null;
  doms?: number | null;
  sleep_quality?: number | null;
  notes?: string | null;
}

export interface PilotEvaluationCreate {
  team_id: string;
  evaluation_date?: string;
  coach_time_saved_minutes: number;
  player_adherence_rate: number;
  pre_match_decisions_improved?: boolean;
  technology_adoption_score: number;
  coach_feedback?: string | null;
}

export interface PilotEvaluationRead {
  id: string;
  team_id?: string | null;
  evaluator_id?: string | null;
  evaluation_date: string;
  coach_time_saved_minutes: number;
  player_adherence_rate: number;
  pre_match_decisions_improved: boolean;
  technology_adoption_score?: number | null;
  coach_feedback?: string | null;
  metrics_snapshot: Record<string, unknown>;
  created_at: string;
}

export interface PlayerDashboardResponse {
  player_id: string;
  full_name: string;
  today: string;
  latest_checkin?: DailyCheckinRead | null;
  today_hydration_ml: number;
  hydration_target_ml: number;
  today_nutrition_plan?: NutritionPlanRead | null;
  today_recovery_prescription?: RecoveryPrescriptionRead | null;
  active_supplements: PlayerSupplementPlanRead[];
  open_fatigue_alerts: FatigueAlertRead[];
}

export interface PlayerSupplementPlanCreate {
  player_id: string;
  supplement_id: string;
  assessment_id?: string | null;
  calculated_dose: string;
  administration_method: string;
  loading_phase_active?: boolean;
  scheduled_times?: Record<string, unknown>[];
  duration_weeks?: number | null;
  caution_flags?: string[];
}

export interface PlayerSupplementPlanRead {
  id: string;
  player_id: string;
  supplement_id: string;
  assessment_id?: string | null;
  prescribed_by?: string | null;
  calculated_dose: string;
  administration_method: string;
  loading_phase_active: boolean;
  scheduled_times: Record<string, unknown>[];
  duration_weeks?: number | null;
  caution_flags: string[];
  is_active: boolean;
  created_at: string;
}

export interface ProfileCreate {
  email: string;
  full_name: string;
  role?: UserRole;
  phone?: string | null;
  preferred_language?: string;
}

export interface ProfileRead {
  id: string;
  email: string;
  username?: string;
  full_name: string;
  role: UserRole;
  phone?: string | null;
  preferred_language: string;
  avatar_url?: string | null;
  is_active?: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProfileUpdate {
  full_name?: string | null;
  phone?: string | null;
  preferred_language?: string | null;
  avatar_url?: string | null;
}

/** Account profile returned by signup/login. Never includes password_hash. */
export interface AuthUser {
  id: string;
  username: string;
  email: string;
  full_name: string;
  role: UserRole;
  phone?: string | null;
  preferred_language?: string | null;
  avatar_url?: string | null;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

/** GET /api/v1/auth/me: identity read from the token claims only. */
export interface AuthClaims {
  id: string;
  email: string;
  username: string;
  role: UserRole;
  full_name: string;
}

export interface AuthTokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  refresh_expires_in: number;
  user: AuthUser;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface SignupRequest {
  username: string;
  password: string;
  role: SignupRole;
  email?: string;
  full_name?: string;
  phone?: string;
  preferred_language?: string;
}

export interface RefreshRequest {
  refresh_token: string;
}

export interface ChangePasswordRequest {
  current_password: string;
  new_password: string;
}

export interface CheckUsernameResponse {
  username: string;
  available: boolean;
}

export interface AdminUserCreate {
  username: string;
  password: string;
  role: UserRole;
  email?: string;
  full_name?: string;
  phone?: string;
  preferred_language?: string;
}

export interface AdminUserUpdate {
  full_name?: string | null;
  phone?: string | null;
  preferred_language?: string | null;
  role?: UserRole;
  is_active?: boolean;
}

export type ProtocolCategory = 'high_intensity_session' | 'post_match' | 'strength_training' | 'endurance_training' | 'high_fatigue';

export type ReadinessStatus = 'optimal' | 'moderate' | 'caution' | 'rest_recommended';

export interface RecoveryPrescriptionRead {
  id: string;
  player_id: string;
  protocol_id?: string | null;
  prescribed_by?: string | null;
  prescription_date: string;
  readiness_score_snapshot?: number | null;
  sleep_target_hours: number;
  hydration_target_ml: number;
  nutrition_focus: string;
  movement_recovery_plan: Record<string, unknown>[];
  coach_notes?: string | null;
  is_completed: boolean;
  completed_at?: string | null;
  created_at: string;
}

export interface RecoveryProtocolCreate {
  title: string;
  title_ar?: string | null;
  title_fr?: string | null;
  category: ProtocolCategory;
  description: string;
  duration_minutes?: number;
  modalities?: string[];
  steps?: string[];
  hydration_advice?: string | null;
  nutrition_advice?: string | null;
  sleep_advice?: string | null;
  contraindications?: string[];
  team_id?: string | null;
  is_template?: boolean;
}

export interface RecoveryProtocolRead {
  id: string;
  title: string;
  title_ar?: string | null;
  title_fr?: string | null;
  category: ProtocolCategory;
  description: string;
  duration_minutes: number;
  modalities: string[];
  steps: string[];
  hydration_advice?: string | null;
  nutrition_advice?: string | null;
  sleep_advice?: string | null;
  contraindications: string[];
  is_template: boolean;
  team_id?: string | null;
  created_by?: string | null;
  created_at: string;
}

export interface RecoveryProtocolUpdate {
  title?: string | null;
  description?: string | null;
  duration_minutes?: number | null;
  modalities?: string[] | null;
  steps?: string[] | null;
  hydration_advice?: string | null;
  nutrition_advice?: string | null;
  sleep_advice?: string | null;
  contraindications?: string[] | null;
}

export interface SeasonCreate {
  team_id: string;
  name: string;
  start_date: string;
  end_date: string;
  is_active?: boolean;
}

export interface SeasonDigitalFile {
  player_id: string;
  season_id?: string | null;
  total_sessions: number;
  weekly_average_load_au: number;
  acwr_ratio?: number | null;
  latest_vertical_jump_cm?: number | null;
  best_sprint_10m_sec?: number | null;
  best_sprint_20m_sec?: number | null;
  latest_strength_score?: number | null;
  average_readiness_score?: number | null;
  checkin_compliance_rate: number;
  tests: PerformanceTestRead[];
  video_analyses: VideoAnalysisRead[];
}

export interface SeasonRead {
  id: string;
  team_id: string;
  name: string;
  start_date: string;
  end_date: string;
  is_active: boolean;
  created_at: string;
}

export type SessionIntensity = 'low' | 'moderate' | 'high' | 'match';

export interface SmartDosageTimeRequest {
  supplement_slug: string;
  weight_kg: number;
  training_time?: string | null;
  match_time?: string | null;
  sleep_time?: string;
  include_loading_phase?: boolean;
}

export interface SmartDosageTimeResponse {
  supplement_name: string;
  slug: string;
  suggested_dose: string;
  administration_method: string;
  requires_loading: boolean;
  loading_protocol?: string | null;
  scheduled_times: Record<string, string>[];
  studied_duration: string;
  caution_conditions: string[];
  evidence_grade: EvidenceGrade;
  scientific_references: string[];
}

export interface SpecialistDashboardResponse {
  pending_reviews_count: number;
  flagged_assessments: Record<string, unknown>[];
  open_critical_alerts: FatigueAlertRead[];
}

export interface SupplementAssessmentCreate {
  player_id: string;
  age: number;
  weight_kg?: number;
  sport_type?: string;
  weekly_training_volume_hours: number;
  athletic_goal?: AthleticGoal;
  current_diet_summary?: string | null;
  current_supplements?: string[];
  allergies?: string[];
  medications?: string[];
  health_conditions?: string[];
  blood_tests?: Record<string, number>;
  training_time?: string;
  sleep_time?: string;
}

export interface SupplementAssessmentRead {
  id: string;
  player_id: string;
  assessed_by?: string | null;
  age: number;
  sport_type: string;
  weekly_training_volume_hours: number;
  athletic_goal: AthleticGoal;
  current_diet_summary?: string | null;
  current_supplements: string[];
  allergies: string[];
  medications: string[];
  health_conditions: string[];
  blood_tests: Record<string, unknown>;
  recommended_supplements: Record<string, unknown>[];
  interactions_detected: Record<string, unknown>[];
  requires_specialist_review: boolean;
  specialist_notes?: string | null;
  created_at: string;
}

export interface SupplementInteractionRead {
  id: string;
  supplement_id: string;
  interacts_with: string;
  interaction_type: string;
  severity: AlertSeverity;
  clinical_note: string;
  requires_specialist_review: boolean;
}

export interface SupplementRead {
  id: string;
  slug: string;
  name: string;
  name_ar?: string | null;
  category: string;
  athletic_goals: string[];
  default_timing: string;
  suggested_dose_formula: string;
  standard_dose_description: string;
  administration_method: string;
  requires_loading: boolean;
  loading_protocol?: string | null;
  timing_windows: Record<string, unknown>[];
  studied_duration: string;
  caution_conditions: string[];
  evidence_grade: EvidenceGrade;
  scientific_references: string[];
  is_mvp_core: boolean;
}

export interface TeamCreate {
  name: string;
  club_name: string;
  category?: string;
  country?: string;
}

export interface TeamMembershipCreate {
  team_id: string;
  player_id: string;
  season_id?: string | null;
  jersey_number?: number | null;
  position?: FootballPosition | null;
}

export interface TeamMembershipRead {
  id: string;
  team_id: string;
  player_id: string;
  season_id?: string | null;
  jersey_number?: number | null;
  position?: FootballPosition | null;
  is_active: boolean;
  joined_at: string;
}

export interface TeamRead {
  id: string;
  name: string;
  club_name: string;
  category: string;
  country: string;
  coach_id?: string | null;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  token_type?: string;
  expires_in?: number;
  profile: ProfileRead;
}

export type TrainingPhase = 'pre_season' | 'in_season' | 'recovery' | 'off_season';

export interface TrainingSessionCreate {
  player_id: string;
  team_id?: string | null;
  season_id?: string | null;
  session_date?: string;
  session_type: string;
  intensity?: SessionIntensity;
  duration_minutes: number;
  rpe: number;
  coach_notes?: string | null;
}

export interface TrainingSessionRead {
  id: string;
  team_id?: string | null;
  player_id: string;
  season_id?: string | null;
  session_date: string;
  session_type: string;
  intensity: SessionIntensity;
  duration_minutes: number;
  rpe: number;
  internal_load_au: number;
  coach_notes?: string | null;
  created_at: string;
}

export type UserRole = 'player' | 'coach' | 'specialist' | 'nutritionist' | 'admin';
export type SignupRole = 'coach' | 'nutritionist';

export interface ValidationError {
  loc: (string | number)[];
  msg: string;
  type: string;
  input?: unknown;
  ctx?: Record<string, unknown>;
}

export interface VideoAnalysisCreate {
  player_id: string;
  season_id?: string | null;
  title: string;
  video_url: string;
  analysis_type?: string;
  findings?: Record<string, unknown>;
  coach_feedback?: string | null;
}

export interface VideoAnalysisRead {
  id: string;
  player_id: string;
  uploaded_by?: string | null;
  season_id?: string | null;
  title: string;
  video_url: string;
  analysis_type: string;
  findings: Record<string, unknown>;
  coach_feedback?: string | null;
  recorded_at: string;
}
