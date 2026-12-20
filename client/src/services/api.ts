// One function per documented operation. UI components never call fetch directly.
import { request } from './http';
import type {
  AdminUserCreate,
  AdminUserUpdate,
  AuthClaims,
  AuthTokenResponse,
  AuthUser,
  ChangePasswordRequest,
  CheckinWithAlertsResponse,
  CheckUsernameResponse,
  CoachDashboardResponse,
  DailyCheckinCreate,
  DailyCheckinRead,
  DailyRecoveryPrescriptionRequest,
  DevTokenRequest,
  FatigueAlertRead,
  GenerateNutritionPlanRequest,
  HydrationLogCreate,
  HydrationLogRead,
  LoginRequest,
  MatchCreate,
  MatchRead,
  NutritionPlanCoachUpdate,
  NutritionPlanRead,
  NutritionProfileRead,
  NutritionProfileUpsert,
  PerformanceTestCreate,
  PerformanceTestRead,
  PilotEvaluationCreate,
  PilotEvaluationRead,
  PlayerDashboardResponse,
  PlayerSupplementPlanCreate,
  PlayerSupplementPlanRead,
  ProfileCreate,
  ProfileRead,
  ProfileUpdate,
  ProtocolCategory,
  RecoveryPrescriptionRead,
  RecoveryProtocolCreate,
  RecoveryProtocolRead,
  RecoveryProtocolUpdate,
  RefreshRequest,
  SeasonCreate,
  SeasonDigitalFile,
  SeasonRead,
  SmartDosageTimeRequest,
  SmartDosageTimeResponse,
  SpecialistDashboardResponse,
  SignupRequest,
  SupplementAssessmentCreate,
  SupplementAssessmentRead,
  SupplementInteractionRead,
  SupplementRead,
  TeamCreate,
  TeamMembershipCreate,
  TeamMembershipRead,
  TeamRead,
  TokenResponse,
  TrainingSessionCreate,
  TrainingSessionRead,
  VideoAnalysisCreate,
  VideoAnalysisRead,
} from '../types/api';

export const authApi = {
  /** Public: creates a coach or nutritionist account and returns tokens. */
  signup: (body: SignupRequest) =>
    request<AuthTokenResponse>('/api/v1/auth/signup', { method: 'POST', body }),
  /** Public: username may be the username or the email. */
  login: (body: LoginRequest) =>
    request<AuthTokenResponse>('/api/v1/auth/login', { method: 'POST', body }),
  /** Public: returns a rotated access + refresh token pair. */
  refresh: (body: RefreshRequest) =>
    request<AuthTokenResponse>('/api/v1/auth/refresh', { method: 'POST', body }),
  /** Public: tokens are stateless, so this only tells the server to log the event. */
  logout: () =>
    request<void>('/api/v1/auth/logout', { method: 'POST' }),
  /** Protected: claims only (no SQL). */
  me: (signal?: AbortSignal) =>
    request<AuthClaims>('/api/v1/auth/me', { signal }),
  /** Protected: returns the full DB profile (minus password_hash). */
  updateMe: (body: ProfileUpdate) =>
    request<AuthUser>('/api/v1/auth/me', { method: 'PATCH', body }),
  /** Convenience: PATCH with an empty body to read the full DB profile. */
  fullProfile: (signal?: AbortSignal) =>
    request<AuthUser>('/api/v1/auth/me', { method: 'PATCH', body: {}, signal }),
  changePassword: (body: ChangePasswordRequest) =>
    request<{ detail: string }>('/api/v1/auth/change-password', { method: 'POST', body }),
  checkUsername: (username: string, signal?: AbortSignal) =>
    request<CheckUsernameResponse>('/api/v1/auth/check-username', { query: { username }, signal }),
  listUsers: (signal?: AbortSignal) =>
    request<AuthUser[]>('/api/v1/auth/users', { signal }),
  createUser: (body: AdminUserCreate) =>
    request<AuthUser>('/api/v1/auth/users', { method: 'POST', body }),
  updateUser: (userId: string, body: AdminUserUpdate) =>
    request<AuthUser>(`/api/v1/auth/users/${encodeURIComponent(userId)}`, { method: 'PATCH', body }),

  /** Legacy dev/test only. */
  devToken: (body: DevTokenRequest) =>
    request<TokenResponse>('/api/v1/auth/token/dev', { method: 'POST', body }),
  /** Legacy, now admin-only. */
  createProfile: (body: ProfileCreate) =>
    request<ProfileRead>('/api/v1/auth/profiles', { method: 'POST', body }),
};

export const teamsApi = {
  create: (body: TeamCreate) =>
    request<TeamRead>('/api/v1/auth/teams', { method: 'POST', body }),
  list: (signal?: AbortSignal) =>
    request<TeamRead[]>('/api/v1/auth/teams', { signal }),
  createSeason: (body: SeasonCreate) =>
    request<SeasonRead>('/api/v1/auth/seasons', { method: 'POST', body }),
  addMembership: (body: TeamMembershipCreate) =>
    request<TeamMembershipRead>('/api/v1/auth/memberships', { method: 'POST', body }),
  players: (teamId: string, signal?: AbortSignal) =>
    request<ProfileRead[]>(`/api/v1/auth/teams/${encodeURIComponent(teamId)}/players`, { signal }),
};

export const recoveryApi = {
  listProtocols: (query?: { category?: ProtocolCategory }, signal?: AbortSignal) =>
    request<RecoveryProtocolRead[]>('/api/v1/recovery/protocols', { query, signal }),
  createProtocol: (body: RecoveryProtocolCreate) =>
    request<RecoveryProtocolRead>('/api/v1/recovery/protocols', { method: 'POST', body }),
  updateProtocol: (protocolId: string, body: RecoveryProtocolUpdate) =>
    request<RecoveryProtocolRead>(`/api/v1/recovery/protocols/${encodeURIComponent(protocolId)}`, { method: 'PATCH', body }),
  generateDaily: (body: DailyRecoveryPrescriptionRequest) =>
    request<RecoveryPrescriptionRead>('/api/v1/recovery/prescriptions/daily', { method: 'POST', body }),
  listPrescriptions: (playerId: string, signal?: AbortSignal) =>
    request<RecoveryPrescriptionRead[]>(`/api/v1/recovery/prescriptions/${encodeURIComponent(playerId)}`, { signal }),
  completePrescription: (prescriptionId: string) =>
    request<RecoveryPrescriptionRead>(`/api/v1/recovery/prescriptions/${encodeURIComponent(prescriptionId)}/complete`, { method: 'POST' }),
};

export const nutritionApi = {
  upsertProfile: (playerId: string, body: NutritionProfileUpsert) =>
    request<NutritionProfileRead>(`/api/v1/nutrition/profiles/${encodeURIComponent(playerId)}`, { method: 'PUT', body }),
  getProfile: (playerId: string, signal?: AbortSignal) =>
    request<NutritionProfileRead>(`/api/v1/nutrition/profiles/${encodeURIComponent(playerId)}`, { signal }),
  generatePlan: (body: GenerateNutritionPlanRequest) =>
    request<NutritionPlanRead>('/api/v1/nutrition/plans/generate', { method: 'POST', body }),
  coachUpdatePlan: (planId: string, body: NutritionPlanCoachUpdate) =>
    request<NutritionPlanRead>(`/api/v1/nutrition/plans/${encodeURIComponent(planId)}`, { method: 'PATCH', body }),
  listPlans: (playerId: string, signal?: AbortSignal) =>
    request<NutritionPlanRead[]>(`/api/v1/nutrition/plans/${encodeURIComponent(playerId)}`, { signal }),
  logHydration: (body: HydrationLogCreate) =>
    request<HydrationLogRead>('/api/v1/nutrition/hydration', { method: 'POST', body }),
};

export const performanceApi = {
  logSession: (body: TrainingSessionCreate) =>
    request<TrainingSessionRead>('/api/v1/performance/sessions', { method: 'POST', body }),
  createMatch: (body: MatchCreate) =>
    request<MatchRead>('/api/v1/performance/matches', { method: 'POST', body }),
  recordTest: (body: PerformanceTestCreate) =>
    request<PerformanceTestRead>('/api/v1/performance/tests', { method: 'POST', body }),
  addVideo: (body: VideoAnalysisCreate) =>
    request<VideoAnalysisRead>('/api/v1/performance/videos', { method: 'POST', body }),
  seasonFile: (playerId: string, query?: { season_id?: string }, signal?: AbortSignal) =>
    request<SeasonDigitalFile>(`/api/v1/performance/season-file/${encodeURIComponent(playerId)}`, { query, signal }),
};

export const wellnessApi = {
  submitCheckin: (body: DailyCheckinCreate) =>
    request<CheckinWithAlertsResponse>('/api/v1/wellness/checkins', { method: 'POST', body }),
  listCheckins: (playerId: string, signal?: AbortSignal) =>
    request<DailyCheckinRead[]>(`/api/v1/wellness/checkins/${encodeURIComponent(playerId)}`, { signal }),
  listAlerts: (playerId: string, signal?: AbortSignal) =>
    request<FatigueAlertRead[]>(`/api/v1/wellness/alerts/${encodeURIComponent(playerId)}`, { signal }),
  acknowledgeAlert: (alertId: string) =>
    request<FatigueAlertRead>(`/api/v1/wellness/alerts/${encodeURIComponent(alertId)}/acknowledge`, { method: 'POST' }),
};

export const supplementsApi = {
  list: (query?: { mvp_only?: boolean }, signal?: AbortSignal) =>
    request<SupplementRead[]>('/api/v1/supplements', { query, signal }),
  interactions: (slug: string, signal?: AbortSignal) =>
    request<SupplementInteractionRead[]>(`/api/v1/supplements/${encodeURIComponent(slug)}/interactions`, { signal }),
  smartDosageTime: (body: SmartDosageTimeRequest) =>
    request<SmartDosageTimeResponse>('/api/v1/supplements/smart-dosage-time', { method: 'POST', body }),
  createAssessment: (body: SupplementAssessmentCreate) =>
    request<SupplementAssessmentRead>('/api/v1/supplements/assessments', { method: 'POST', body }),
  createPlan: (body: PlayerSupplementPlanCreate) =>
    request<PlayerSupplementPlanRead>('/api/v1/supplements/plans', { method: 'POST', body }),
  listPlans: (playerId: string, signal?: AbortSignal) =>
    request<PlayerSupplementPlanRead[]>(`/api/v1/supplements/plans/${encodeURIComponent(playerId)}`, { signal }),
};

export const dashboardApi = {
  player: (playerId: string, signal?: AbortSignal) =>
    request<PlayerDashboardResponse>(`/api/v1/dashboard/player/${encodeURIComponent(playerId)}`, { signal }),
  coach: (teamId: string, signal?: AbortSignal) =>
    request<CoachDashboardResponse>(`/api/v1/dashboard/coach/${encodeURIComponent(teamId)}`, { signal }),
  specialist: (signal?: AbortSignal) =>
    request<SpecialistDashboardResponse>('/api/v1/dashboard/specialist', { signal }),
  createPilotEvaluation: (body: PilotEvaluationCreate) =>
    request<PilotEvaluationRead>('/api/v1/dashboard/pilot-evaluations', { method: 'POST', body }),
};

export const systemApi = {
  verifyDatabase: (signal?: AbortSignal) =>
    request<Record<string, unknown>>('/api/v1/automap/verify', { signal }),
  reflectDatabase: (signal?: AbortSignal) =>
    request<Record<string, unknown>>('/api/v1/automap/reflect', { signal }),
  typescriptTypes: (signal?: AbortSignal) =>
    request<Record<string, string>>('/api/v1/automap/typescript-types', { signal }),
  health: (signal?: AbortSignal) =>
    request<Record<string, string>>('/health', { signal }),
};
