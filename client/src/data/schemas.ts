// Generated from the request schemas of the OpenAPI document. Regenerate rather than hand-edit.
export interface Field {
  name: string;
  kind: 'string' | 'email' | 'password' | 'uuid' | 'date' | 'datetime' | 'time' | 'integer' | 'number' | 'boolean' | 'enum' | 'lines' | 'json';
  required: boolean;
  nullable?: boolean;
  default?: unknown;
  options?: string[];
  json?: 'object' | 'array';
  min?: number;
  max?: number;
  gt?: number;
  minLength?: number;
  maxLength?: number;
  hint?: string;
}

export const schemas = {
 "ChangePasswordRequest": [
  {
   "name": "current_password",
   "required": true,
   "kind": "password",
   "minLength": 8,
   "maxLength": 128
  },
  {
   "name": "new_password",
   "required": true,
   "kind": "password",
   "minLength": 8,
   "maxLength": 128
  }
 ],
 "DevTokenRequest": [
  {
   "name": "user_id",
   "required": true,
   "kind": "uuid",
   "hint": "Profile UUID to issue a local Supabase-compatible JWT for testing"
  }
 ],
 "ProfileCreate": [
  {
   "name": "email",
   "required": true,
   "kind": "email"
  },
  {
   "name": "full_name",
   "required": true,
   "kind": "string",
   "minLength": 2,
   "maxLength": 255
  },
  {
   "name": "role",
   "required": false,
   "default": "player",
   "kind": "enum",
   "options": [
    "player",
    "coach",
    "specialist",
    "nutritionist",
    "admin"
   ]
  },
  {
   "name": "phone",
   "required": false,
   "nullable": true,
   "kind": "string"
  },
  {
   "name": "preferred_language",
   "required": false,
   "default": "fr",
   "kind": "string",
   "hint": "ar | fr | en"
  }
 ],
 "ProfileUpdate": [
  {
   "name": "full_name",
   "required": false,
   "nullable": true,
   "kind": "string",
   "minLength": 2,
   "maxLength": 255
  },
  {
   "name": "phone",
   "required": false,
   "nullable": true,
   "kind": "string"
  },
  {
   "name": "preferred_language",
   "required": false,
   "nullable": true,
   "kind": "string"
  },
  {
   "name": "avatar_url",
   "required": false,
   "nullable": true,
   "kind": "string"
  }
 ],
 "TeamCreate": [
  {
   "name": "name",
   "required": true,
   "kind": "string",
   "minLength": 2,
   "maxLength": 255
  },
  {
   "name": "club_name",
   "required": true,
   "kind": "string",
   "minLength": 2,
   "maxLength": 255
  },
  {
   "name": "category",
   "required": false,
   "default": "Senior",
   "kind": "string"
  },
  {
   "name": "country",
   "required": false,
   "default": "DZ",
   "kind": "string"
  }
 ],
 "SeasonCreate": [
  {
   "name": "team_id",
   "required": true,
   "kind": "uuid"
  },
  {
   "name": "name",
   "required": true,
   "kind": "string"
  },
  {
   "name": "start_date",
   "required": true,
   "kind": "date"
  },
  {
   "name": "end_date",
   "required": true,
   "kind": "date"
  },
  {
   "name": "is_active",
   "required": false,
   "default": true,
   "kind": "boolean"
  }
 ],
 "TeamMembershipCreate": [
  {
   "name": "team_id",
   "required": true,
   "kind": "uuid"
  },
  {
   "name": "player_id",
   "required": true,
   "kind": "uuid"
  },
  {
   "name": "season_id",
   "required": false,
   "nullable": true,
   "kind": "uuid"
  },
  {
   "name": "jersey_number",
   "required": false,
   "nullable": true,
   "kind": "integer",
   "min": 1.0,
   "max": 99.0
  },
  {
   "name": "position",
   "required": false,
   "nullable": true,
   "kind": "enum",
   "options": [
    "GK",
    "CB",
    "FB",
    "CDM",
    "CM",
    "CAM",
    "WINGER",
    "ST"
   ]
  }
 ],
 "RecoveryProtocolCreate": [
  {
   "name": "title",
   "required": true,
   "kind": "string",
   "minLength": 3,
   "maxLength": 255
  },
  {
   "name": "title_ar",
   "required": false,
   "nullable": true,
   "kind": "string"
  },
  {
   "name": "title_fr",
   "required": false,
   "nullable": true,
   "kind": "string"
  },
  {
   "name": "category",
   "required": true,
   "kind": "enum",
   "options": [
    "high_intensity_session",
    "post_match",
    "strength_training",
    "endurance_training",
    "high_fatigue"
   ]
  },
  {
   "name": "description",
   "required": true,
   "kind": "string"
  },
  {
   "name": "duration_minutes",
   "required": false,
   "default": 30,
   "kind": "integer",
   "min": 5.0,
   "max": 180.0
  },
  {
   "name": "modalities",
   "required": false,
   "kind": "lines"
  },
  {
   "name": "steps",
   "required": false,
   "kind": "lines"
  },
  {
   "name": "hydration_advice",
   "required": false,
   "nullable": true,
   "kind": "string"
  },
  {
   "name": "nutrition_advice",
   "required": false,
   "nullable": true,
   "kind": "string"
  },
  {
   "name": "sleep_advice",
   "required": false,
   "nullable": true,
   "kind": "string"
  },
  {
   "name": "contraindications",
   "required": false,
   "kind": "lines"
  },
  {
   "name": "team_id",
   "required": false,
   "nullable": true,
   "kind": "uuid"
  },
  {
   "name": "is_template",
   "required": false,
   "default": false,
   "kind": "boolean"
  }
 ],
 "RecoveryProtocolUpdate": [
  {
   "name": "title",
   "required": false,
   "nullable": true,
   "kind": "string"
  },
  {
   "name": "description",
   "required": false,
   "nullable": true,
   "kind": "string"
  },
  {
   "name": "duration_minutes",
   "required": false,
   "nullable": true,
   "kind": "integer",
   "min": 5.0,
   "max": 180.0
  },
  {
   "name": "modalities",
   "required": false,
   "nullable": true,
   "kind": "lines"
  },
  {
   "name": "steps",
   "required": false,
   "nullable": true,
   "kind": "lines"
  },
  {
   "name": "hydration_advice",
   "required": false,
   "nullable": true,
   "kind": "string"
  },
  {
   "name": "nutrition_advice",
   "required": false,
   "nullable": true,
   "kind": "string"
  },
  {
   "name": "sleep_advice",
   "required": false,
   "nullable": true,
   "kind": "string"
  },
  {
   "name": "contraindications",
   "required": false,
   "nullable": true,
   "kind": "lines"
  }
 ],
 "DailyRecoveryPrescriptionRequest": [
  {
   "name": "player_id",
   "required": true,
   "kind": "uuid"
  },
  {
   "name": "prescription_date",
   "required": false,
   "kind": "date"
  },
  {
   "name": "session_intensity",
   "required": false,
   "default": "high",
   "kind": "enum",
   "options": [
    "low",
    "moderate",
    "high",
    "match"
   ]
  },
  {
   "name": "is_match_day_plus_one",
   "required": false,
   "default": false,
   "kind": "boolean"
  },
  {
   "name": "coach_notes",
   "required": false,
   "nullable": true,
   "kind": "string"
  }
 ],
 "NutritionProfileUpsert": [
  {
   "name": "age",
   "required": true,
   "kind": "integer",
   "min": 12.0,
   "max": 60.0
  },
  {
   "name": "weight_kg",
   "required": true,
   "kind": "number",
   "gt": 30.0
  },
  {
   "name": "height_cm",
   "required": true,
   "kind": "number",
   "gt": 120.0
  },
  {
   "name": "position",
   "required": false,
   "default": "CM",
   "kind": "enum",
   "options": [
    "GK",
    "CB",
    "FB",
    "CDM",
    "CM",
    "CAM",
    "WINGER",
    "ST"
   ]
  },
  {
   "name": "weekly_sessions",
   "required": false,
   "default": 5,
   "kind": "integer",
   "min": 0.0,
   "max": 21.0
  },
  {
   "name": "training_load_start_date",
   "required": false,
   "nullable": true,
   "kind": "date"
  },
  {
   "name": "training_phase",
   "required": false,
   "default": "in_season",
   "kind": "enum",
   "options": [
    "pre_season",
    "in_season",
    "recovery",
    "off_season"
   ]
  },
  {
   "name": "next_match_at",
   "required": false,
   "nullable": true,
   "kind": "datetime"
  },
  {
   "name": "athletic_goal",
   "required": false,
   "default": "performance",
   "kind": "enum",
   "options": [
    "performance",
    "muscle_gain",
    "fat_loss",
    "recovery",
    "maintenance"
   ]
  },
  {
   "name": "dietary_habits",
   "required": false,
   "nullable": true,
   "kind": "string"
  },
  {
   "name": "food_preferences",
   "required": false,
   "kind": "lines"
  },
  {
   "name": "allergies",
   "required": false,
   "kind": "lines"
  }
 ],
 "GenerateNutritionPlanRequest": [
  {
   "name": "player_id",
   "required": true,
   "kind": "uuid"
  },
  {
   "name": "plan_date",
   "required": false,
   "kind": "date"
  },
  {
   "name": "session_type",
   "required": false,
   "default": "moderate",
   "kind": "enum",
   "options": [
    "low",
    "moderate",
    "high",
    "match"
   ]
  },
  {
   "name": "session_time",
   "required": false,
   "nullable": true,
   "kind": "datetime"
  },
  {
   "name": "match_time",
   "required": false,
   "nullable": true,
   "kind": "datetime"
  },
  {
   "name": "coach_notes",
   "required": false,
   "nullable": true,
   "kind": "string"
  }
 ],
 "NutritionPlanCoachUpdate": [
  {
   "name": "total_calories",
   "required": false,
   "nullable": true,
   "kind": "integer",
   "min": 1200.0,
   "max": 7000.0
  },
  {
   "name": "carbs_g",
   "required": false,
   "nullable": true,
   "kind": "integer",
   "min": 50.0,
   "max": 1200.0
  },
  {
   "name": "protein_g",
   "required": false,
   "nullable": true,
   "kind": "integer",
   "min": 40.0,
   "max": 400.0
  },
  {
   "name": "fat_g",
   "required": false,
   "nullable": true,
   "kind": "integer",
   "min": 20.0,
   "max": 300.0
  },
  {
   "name": "hydration_target_ml",
   "required": false,
   "nullable": true,
   "kind": "integer",
   "min": 1000.0,
   "max": 10000.0
  },
  {
   "name": "meal_recommendations",
   "required": false,
   "nullable": true,
   "kind": "json",
   "json": "array"
  },
  {
   "name": "coach_notes",
   "required": false,
   "nullable": true,
   "kind": "string"
  }
 ],
 "HydrationLogCreate": [
  {
   "name": "player_id",
   "required": false,
   "nullable": true,
   "kind": "uuid"
  },
  {
   "name": "amount_ml",
   "required": true,
   "kind": "integer",
   "max": 5000.0,
   "gt": 0.0
  },
  {
   "name": "beverage_type",
   "required": false,
   "default": "water",
   "kind": "string"
  },
  {
   "name": "electrolytes_included",
   "required": false,
   "default": false,
   "kind": "boolean"
  },
  {
   "name": "notes",
   "required": false,
   "nullable": true,
   "kind": "string"
  }
 ],
 "TrainingSessionCreate": [
  {
   "name": "player_id",
   "required": true,
   "kind": "uuid"
  },
  {
   "name": "team_id",
   "required": false,
   "nullable": true,
   "kind": "uuid"
  },
  {
   "name": "season_id",
   "required": false,
   "nullable": true,
   "kind": "uuid"
  },
  {
   "name": "session_date",
   "required": false,
   "kind": "datetime"
  },
  {
   "name": "session_type",
   "required": true,
   "kind": "string"
  },
  {
   "name": "intensity",
   "required": false,
   "default": "moderate",
   "kind": "enum",
   "options": [
    "low",
    "moderate",
    "high",
    "match"
   ]
  },
  {
   "name": "duration_minutes",
   "required": true,
   "kind": "integer",
   "max": 300.0,
   "gt": 5.0
  },
  {
   "name": "rpe",
   "required": true,
   "kind": "number",
   "min": 1.0,
   "max": 10.0
  },
  {
   "name": "coach_notes",
   "required": false,
   "nullable": true,
   "kind": "string"
  }
 ],
 "MatchCreate": [
  {
   "name": "team_id",
   "required": true,
   "kind": "uuid"
  },
  {
   "name": "season_id",
   "required": false,
   "nullable": true,
   "kind": "uuid"
  },
  {
   "name": "opponent",
   "required": true,
   "kind": "string"
  },
  {
   "name": "match_datetime",
   "required": true,
   "kind": "datetime"
  },
  {
   "name": "is_home",
   "required": false,
   "default": true,
   "kind": "boolean"
  },
  {
   "name": "competition",
   "required": false,
   "default": "League",
   "kind": "string"
  },
  {
   "name": "minutes_played_by_player",
   "required": false,
   "kind": "json",
   "json": "object"
  }
 ],
 "PerformanceTestCreate": [
  {
   "name": "player_id",
   "required": true,
   "kind": "uuid"
  },
  {
   "name": "season_id",
   "required": false,
   "nullable": true,
   "kind": "uuid"
  },
  {
   "name": "tested_at",
   "required": false,
   "kind": "datetime"
  },
  {
   "name": "vertical_jump_cm",
   "required": false,
   "nullable": true,
   "kind": "number",
   "gt": 10.0
  },
  {
   "name": "sprint_10m_sec",
   "required": false,
   "nullable": true,
   "kind": "number",
   "gt": 1.0
  },
  {
   "name": "sprint_20m_sec",
   "required": false,
   "nullable": true,
   "kind": "number",
   "gt": 2.0
  },
  {
   "name": "strength_score",
   "required": false,
   "nullable": true,
   "kind": "number",
   "gt": 0.0
  },
  {
   "name": "rpe",
   "required": false,
   "nullable": true,
   "kind": "number",
   "min": 1.0,
   "max": 10.0
  },
  {
   "name": "doms",
   "required": false,
   "nullable": true,
   "kind": "number",
   "min": 1.0,
   "max": 10.0
  },
  {
   "name": "sleep_quality",
   "required": false,
   "nullable": true,
   "kind": "number",
   "min": 1.0,
   "max": 10.0
  },
  {
   "name": "notes",
   "required": false,
   "nullable": true,
   "kind": "string"
  }
 ],
 "VideoAnalysisCreate": [
  {
   "name": "player_id",
   "required": true,
   "kind": "uuid"
  },
  {
   "name": "season_id",
   "required": false,
   "nullable": true,
   "kind": "uuid"
  },
  {
   "name": "title",
   "required": true,
   "kind": "string"
  },
  {
   "name": "video_url",
   "required": true,
   "kind": "string"
  },
  {
   "name": "analysis_type",
   "required": false,
   "default": "biomechanics",
   "kind": "string"
  },
  {
   "name": "findings",
   "required": false,
   "kind": "json",
   "json": "object"
  },
  {
   "name": "coach_feedback",
   "required": false,
   "nullable": true,
   "kind": "string"
  }
 ],
 "DailyCheckinCreate": [
  {
   "name": "player_id",
   "required": false,
   "nullable": true,
   "kind": "uuid"
  },
  {
   "name": "checkin_date",
   "required": false,
   "kind": "date"
  },
  {
   "name": "checkin_time",
   "required": false,
   "kind": "time"
  },
  {
   "name": "sleep_hours",
   "required": true,
   "kind": "number",
   "min": 0.0,
   "max": 24.0
  },
  {
   "name": "sleep_quality",
   "required": true,
   "kind": "integer",
   "min": 1.0,
   "max": 10.0
  },
  {
   "name": "fatigue_score",
   "required": true,
   "kind": "integer",
   "min": 1.0,
   "max": 10.0,
   "hint": "1 = fresh, 10 = extreme fatigue"
  },
  {
   "name": "doms_score",
   "required": true,
   "kind": "integer",
   "min": 1.0,
   "max": 10.0,
   "hint": "1 = no soreness, 10 = severe muscle soreness"
  },
  {
   "name": "hydration_score",
   "required": false,
   "default": 7,
   "kind": "integer",
   "min": 1.0,
   "max": 10.0
  },
  {
   "name": "stress_score",
   "required": false,
   "default": 3,
   "kind": "integer",
   "min": 1.0,
   "max": 10.0
  },
  {
   "name": "mood_notes",
   "required": false,
   "nullable": true,
   "kind": "string"
  }
 ],
 "SmartDosageTimeRequest": [
  {
   "name": "supplement_slug",
   "required": true,
   "kind": "string"
  },
  {
   "name": "weight_kg",
   "required": true,
   "kind": "number",
   "gt": 30.0
  },
  {
   "name": "training_time",
   "required": false,
   "nullable": true,
   "default": "17:00",
   "kind": "string",
   "hint": "HH:MM 24h local time"
  },
  {
   "name": "match_time",
   "required": false,
   "nullable": true,
   "kind": "string",
   "hint": "HH:MM 24h local time if match day"
  },
  {
   "name": "sleep_time",
   "required": false,
   "default": "23:00",
   "kind": "string",
   "hint": "HH:MM 24h local time"
  },
  {
   "name": "include_loading_phase",
   "required": false,
   "default": false,
   "kind": "boolean"
  }
 ],
 "SupplementAssessmentCreate": [
  {
   "name": "player_id",
   "required": true,
   "kind": "uuid"
  },
  {
   "name": "age",
   "required": true,
   "kind": "integer",
   "min": 12.0,
   "max": 60.0
  },
  {
   "name": "weight_kg",
   "required": false,
   "default": 72.0,
   "kind": "number",
   "gt": 30.0
  },
  {
   "name": "sport_type",
   "required": false,
   "default": "football",
   "kind": "string"
  },
  {
   "name": "weekly_training_volume_hours",
   "required": true,
   "kind": "number",
   "min": 0.0,
   "max": 40.0
  },
  {
   "name": "athletic_goal",
   "required": false,
   "default": "performance",
   "kind": "enum",
   "options": [
    "performance",
    "muscle_gain",
    "fat_loss",
    "recovery",
    "maintenance"
   ]
  },
  {
   "name": "current_diet_summary",
   "required": false,
   "nullable": true,
   "kind": "string"
  },
  {
   "name": "current_supplements",
   "required": false,
   "kind": "lines"
  },
  {
   "name": "allergies",
   "required": false,
   "kind": "lines"
  },
  {
   "name": "medications",
   "required": false,
   "kind": "lines"
  },
  {
   "name": "health_conditions",
   "required": false,
   "kind": "lines"
  },
  {
   "name": "blood_tests",
   "required": false,
   "kind": "json",
   "json": "object",
   "hint": "Optional biomarkers e.g. {'vitamin_d_ng_ml': 22.0, 'ferritin_ng_ml': 28.0, 'magnesium_mmol_l': 0.72}"
  },
  {
   "name": "training_time",
   "required": false,
   "default": "17:00",
   "kind": "string"
  },
  {
   "name": "sleep_time",
   "required": false,
   "default": "23:00",
   "kind": "string"
  }
 ],
 "PlayerSupplementPlanCreate": [
  {
   "name": "player_id",
   "required": true,
   "kind": "uuid"
  },
  {
   "name": "supplement_id",
   "required": true,
   "kind": "uuid"
  },
  {
   "name": "assessment_id",
   "required": false,
   "nullable": true,
   "kind": "uuid"
  },
  {
   "name": "calculated_dose",
   "required": true,
   "kind": "string"
  },
  {
   "name": "administration_method",
   "required": true,
   "kind": "string"
  },
  {
   "name": "loading_phase_active",
   "required": false,
   "default": false,
   "kind": "boolean"
  },
  {
   "name": "scheduled_times",
   "required": false,
   "kind": "json",
   "json": "array"
  },
  {
   "name": "duration_weeks",
   "required": false,
   "nullable": true,
   "default": 8,
   "kind": "integer"
  },
  {
   "name": "caution_flags",
   "required": false,
   "kind": "lines"
  }
 ],
 "PilotEvaluationCreate": [
  {
   "name": "team_id",
   "required": true,
   "kind": "uuid"
  },
  {
   "name": "evaluation_date",
   "required": false,
   "kind": "date"
  },
  {
   "name": "coach_time_saved_minutes",
   "required": true,
   "kind": "integer",
   "min": 0.0
  },
  {
   "name": "player_adherence_rate",
   "required": true,
   "kind": "number",
   "min": 0.0,
   "max": 100.0
  },
  {
   "name": "pre_match_decisions_improved",
   "required": false,
   "default": true,
   "kind": "boolean"
  },
  {
   "name": "technology_adoption_score",
   "required": true,
   "kind": "integer",
   "min": 1.0,
   "max": 10.0
  },
  {
   "name": "coach_feedback",
   "required": false,
   "nullable": true,
   "kind": "string"
  }
 ]
} satisfies Record<string, Field[]>;

export type SchemaName = keyof typeof schemas;
