#!/usr/bin/env node
/**
 * Seed a large, deterministic set of fake test users + related demo data into
 * the live PostgreSQL database pointed to by DATABASE_URL.
 *
 * Usage:
 *   node --env-file=.env scripts/seed-fake-users.mjs
 *
 * The script is idempotent: every generated row uses a deterministic UUID
 * derived from its natural key, so re-running it does not duplicate data.
 */
import { createHash, randomBytes, scrypt as nodeScrypt } from "node:crypto";
import pg from "pg";

const { Client } = pg;

const N = 16384;
const R = 8;
const P = 1;

/* -------------------------------------------------------------------------- */
/* helpers                                                                    */
/* -------------------------------------------------------------------------- */

function hashPassword(password) {
  return new Promise((resolve, reject) => {
    const salt = randomBytes(16);
    nodeScrypt(password, salt, 64, { N, r: R, p: P, maxmem: 64 * 1024 * 1024 }, (error, key) => {
      if (error) return reject(error);
      resolve(["scrypt", N, R, P, salt.toString("base64url"), key.toString("base64url")].join("$"));
    });
  });
}

const NS = Buffer.from("6ba7b8119dad11d180b400c04fd430c8", "hex");
const uuidCache = new Map();
function uuid(key) {
  if (uuidCache.has(key)) return uuidCache.get(key);
  const hash = createHash("sha1").update(Buffer.concat([NS, Buffer.from(key)])).digest();
  const b = Buffer.from(hash.subarray(0, 16));
  b[6] = (b[6] & 0x0f) | 0x50;
  b[8] = (b[8] & 0x3f) | 0x80;
  const hex = b.toString("hex");
  const value = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  uuidCache.set(key, value);
  return value;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(20261210);
const rint = (min, max) => min + Math.floor(rand() * (max - min + 1));
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const j = (value) => JSON.stringify(value);
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

function isoDaysFromNow(days) {
  return new Date(Date.now() + days * 86400000).toISOString();
}

function dateDaysFromNow(days) {
  return new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
}

async function bulkInsert(client, table, columns, rows, conflict = "ON CONFLICT DO NOTHING", chunk = 150) {
  if (rows.length === 0) return;
  const quoted = columns.map((c) => `"${c}"`).join(", ");
  for (let offset = 0; offset < rows.length; offset += chunk) {
    const batch = rows.slice(offset, offset + chunk);
    const params = [];
    const values = [];
    let p = 1;
    for (const row of batch) {
      values.push(`(${row.map(() => `$${p++}`).join(", ")})`);
      params.push(...row);
    }
    await client.query(`INSERT INTO ${table} (${quoted}) VALUES ${values.join(", ")} ${conflict}`, params);
  }
}

/* -------------------------------------------------------------------------- */
/* definitions                                                                */
/* -------------------------------------------------------------------------- */

const FIRST_NAMES = [
  "Yacine", "Riyad", "Ismael", "Ramy", "Nabil", "Amine", "Karim", "Sofiane", "Bilal", "Adel",
  "Mehdi", "Anis", "Walid", "Hakim", "Zineddine", "Farid", "Samir", "Oussama", "Ayoub", "Ilyes",
  "Mounir", "Tarek", "Rachid", "Djamel", "Fares", "Nassim", "Reda", "Brahim", "Lounes", "Salah",
];
const LAST_NAMES = [
  "Benali", "Mansouri", "Brahimi", "Zaki", "Haddad", "Bouzid", "Cherif", "Belaid", "Taleb", "Saidi",
  "Khelifi", "Mebarki", "Bensalem", "Aitouali", "Hamdi", "Lounis", "Belkacem", "Boudiaf", "Merabet", "Slimani",
  "Ghezali", "Rahmani", "Djebbar", "Ferhat", "Ouali", "Zerrouki", "Kaci", "Bachir", "Mahrez", "Bennacer",
];
const POSITIONS = ["GK", "CB", "FB", "CDM", "CM", "CAM", "WINGER", "ST"];
const PHASES = ["pre_season", "in_season", "in_season", "recovery", "off_season"];
const GOALS = ["performance", "muscle_gain", "fat_loss", "recovery", "maintenance"];
const INTENSITIES = ["low", "moderate", "high", "match"];
const SESSION_TYPES = ["pitch_training", "strength", "conditioning", "tactical", "recovery", "match_simulation"];

const TEAMS = [
  { slug: "senior-a", name: "Senior A Squad", category: "Senior Pro" },
  { slug: "u21", name: "U21 Elite", category: "U21" },
  { slug: "u19", name: "U19 Academy", category: "U19" },
  { slug: "u17", name: "U17 Academy", category: "U17" },
  { slug: "reserve", name: "Reserve Team", category: "Reserve" },
  { slug: "women", name: "Women First Team", category: "Senior Women" },
];
const CLUB = "BetterFit Test Academy";

const COACH_COUNT = 6;
const SPECIALIST_COUNT = 4;
const PLAYER_COUNT = 60;
const PLAYERS_PER_TEAM = Math.ceil(PLAYER_COUNT / TEAMS.length);
const EMAIL_DOMAIN = "seed.betterfit.test";

const PASSWORDS = {
  admin: process.env.SEED_ADMIN_PASSWORD,
  coach: process.env.SEED_COACH_PASSWORD,
  specialist: process.env.SEED_SPECIALIST_PASSWORD,
  player: process.env.SEED_PLAYER_PASSWORD,
};

if (Object.values(PASSWORDS).some((password) => !password)) {
  console.error("Set SEED_ADMIN_PASSWORD, SEED_COACH_PASSWORD, SEED_SPECIALIST_PASSWORD and SEED_PLAYER_PASSWORD");
  process.exit(1);
}

/* -------------------------------------------------------------------------- */
/* connection                                                                 */
/* -------------------------------------------------------------------------- */

const connectionString = (process.env.DATABASE_URL ?? "")
  .replace(/^postgresql\+psycopg:\/\//, "postgresql://")
  .replace(/[?&]sslmode=[^&]*/g, "");

if (!connectionString.startsWith("postgres")) {
  console.error("DATABASE_URL must point to PostgreSQL");
  process.exit(1);
}

const client = new Client({
  connectionString,
  ssl: /supabase|pooler|amazonaws/.test(connectionString) ? { rejectUnauthorized: false } : undefined,
});

await client.connect();

try {
  await client.query("BEGIN");

  /* ----------------------------- password hashes ---------------------------- */
  const hashes = {
    admin: await hashPassword(PASSWORDS.admin),
    coach: await hashPassword(PASSWORDS.coach),
    specialist: await hashPassword(PASSWORDS.specialist),
    player: await hashPassword(PASSWORDS.player),
  };

  /* -------------------------------- profiles ------------------------------- */
  const users = [];
  users.push({
    username: "admin.demo",
    role: "admin",
    full_name: "Demo Admin",
    email: `admin.demo@${EMAIL_DOMAIN}`,
    password: PASSWORDS.admin,
  });

  for (let i = 1; i <= COACH_COUNT; i += 1) {
    const fullName = `${FIRST_NAMES[i % FIRST_NAMES.length]} ${LAST_NAMES[(i * 3) % LAST_NAMES.length]}`;
    users.push({
      username: `coach.demo${i}`,
      role: "coach",
      full_name: `Coach ${fullName}`,
      email: `coach.demo${i}@${EMAIL_DOMAIN}`,
      password: PASSWORDS.coach,
    });
  }

  for (let i = 1; i <= SPECIALIST_COUNT; i += 1) {
    const fullName = `${FIRST_NAMES[(i + 5) % FIRST_NAMES.length]} ${LAST_NAMES[(i * 5) % LAST_NAMES.length]}`;
    users.push({
      username: `spec.demo${i}`,
      role: "specialist",
      full_name: `Dr ${fullName}`,
      email: `spec.demo${i}@${EMAIL_DOMAIN}`,
      password: PASSWORDS.specialist,
    });
  }

  for (let i = 1; i <= PLAYER_COUNT; i += 1) {
    const n = String(i).padStart(3, "0");
    const fullName = `${FIRST_NAMES[(i - 1) % FIRST_NAMES.length]} ${LAST_NAMES[(i * 7) % LAST_NAMES.length]}`;
    users.push({
      username: `player.demo${n}`,
      role: "player",
      full_name: fullName,
      email: `player.demo${n}@${EMAIL_DOMAIN}`,
      password: PASSWORDS.player,
    });
  }

  const profileRows = users.map((u) => {
    const id = uuid(`profile:${u.username}`);
    u.id = id;
    return [
      id,
      u.username,
      u.email,
      hashes[u.role],
      u.full_name,
      u.role,
      `+2136${String(rint(10000000, 99999999))}`,
      "fr",
      true,
    ];
  });

  await bulkInsert(
    client,
    "public.profiles",
    ["id", "username", "email", "password_hash", "full_name", "role", "phone", "preferred_language", "is_active"],
    profileRows,
    "ON CONFLICT (id) DO NOTHING",
  );

  const adminId = users.find((u) => u.role === "admin").id;
  const coaches = users.filter((u) => u.role === "coach");
  const specialists = users.filter((u) => u.role === "specialist");
  const players = users.filter((u) => u.role === "player");
  const specialistFor = (p) => specialists[players.indexOf(p) % specialists.length];

  /* --------------------------------- teams --------------------------------- */
  const teamRecords = TEAMS.map((t, index) => ({
    ...t,
    id: uuid(`team:${t.slug}`),
    seasonId: uuid(`season:${t.slug}:2026-2027`),
    coachId: coaches[index % coaches.length].id,
  }));

  await bulkInsert(
    client,
    "public.teams",
    ["id", "name", "club_name", "category", "country", "coach_id"],
    teamRecords.map((t) => [t.id, t.name, CLUB, t.category, "DZ", t.coachId]),
    "ON CONFLICT (id) DO NOTHING",
  );

  await bulkInsert(
    client,
    "public.seasons",
    ["id", "team_id", "name", "start_date", "end_date", "is_active"],
    teamRecords.map((t) => [t.seasonId, t.id, "2026-2027 Test Season", "2026-08-01", "2027-06-30", true]),
    "ON CONFLICT (id) DO NOTHING",
  );

  /* ------------------------------ memberships ------------------------------ */
  const membershipByPlayer = new Map();
  const membershipRows = players.map((p, i) => {
    const team = teamRecords[Math.floor(i / PLAYERS_PER_TEAM) % teamRecords.length];
    const position = POSITIONS[i % POSITIONS.length];
    const jersey = (i % 40) + 1;
    const id = uuid(`membership:${team.slug}:${p.username}`);
    membershipByPlayer.set(p.username, { team, position, jersey });
    return [id, team.id, p.id, team.seasonId, jersey, position, true];
  });

  await bulkInsert(
    client,
    "public.team_memberships",
    ["id", "team_id", "player_id", "season_id", "jersey_number", "position", "is_active"],
    membershipRows,
    "ON CONFLICT (id) DO NOTHING",
  );

  /* --------------------------- reference ids ------------------------------- */
  const protocolRes = await client.query("SELECT id FROM public.recovery_protocols ORDER BY id");
  const protocolIds = protocolRes.rows.map((r) => r.id);
  const supplementRes = await client.query("SELECT id, slug FROM public.supplements ORDER BY slug");
  const supplements = supplementRes.rows;

  /* ---------------------------- nutrition profiles ------------------------- */
  const nutritionProfileRows = [];
  const nutritionByPlayer = new Map();
  for (const p of players) {
    const m = membershipByPlayer.get(p.username);
    const age = rint(17, 34);
    const weight = rint(60, 92);
    const height = rint(168, 193);
    const weekly = rint(3, 7);
    const protein = Math.round(weight * 1.8);
    const fat = Math.round(weight * 1.0);
    const calories = Math.round(weight * 36 + weekly * 90);
    const carbs = Math.max(120, Math.round((calories - protein * 4 - fat * 9) / 4));
    const hydration = Math.round(weight * 40);
    const profileId = uuid(`nutrition-profile:${p.username}`);
    nutritionByPlayer.set(p.username, { calories, carbs, protein, fat, hydration, age });
    nutritionProfileRows.push([
      profileId,
      p.id,
      m.team.coachId,
      age,
      weight,
      height,
      m.position,
      weekly,
      dateDaysFromNow(-rint(30, 120)),
      pick(PHASES),
      isoDaysFromNow(rint(2, 12)),
      pick(GOALS),
      pick(["balanced Mediterranean diet", "high-carb football diet", "lean protein focus", "plant-forward with dairy"]),
      j(pick([["chicken", "rice", "olive oil"], ["fish", "couscous", "vegetables"], ["eggs", "oats", "banana"], ["beef", "potatoes", "salad"]])),
      j(rand() < 0.2 ? [pick(["lactose", "gluten", "nuts"])] : []),
      calories,
      carbs,
      protein,
      fat,
      hydration,
      m.team.coachId,
    ]);
  }

  await bulkInsert(
    client,
    "public.nutrition_profiles",
    [
      "id", "player_id", "managed_by_coach_id", "age", "weight_kg", "height_cm", "position",
      "weekly_sessions", "training_load_start_date", "training_phase", "next_match_at", "athletic_goal",
      "dietary_habits", "food_preferences", "allergies", "daily_calorie_target", "carbs_target_g",
      "protein_target_g", "fat_target_g", "hydration_target_ml", "updated_by",
    ],
    nutritionProfileRows,
    "ON CONFLICT (id) DO NOTHING",
  );

  /* ------------------------------ daily checkins --------------------------- */
  const checkinRows = [];
  const checkinsByPlayer = new Map();
  for (const p of players) {
    const list = [];
    for (let d = 0; d < 21; d += 1) {
      const date = dateDaysFromNow(-d);
      const sleepHours = Number((rint(45, 95) / 10).toFixed(2));
      const sleepQuality = rint(3, 10);
      const fatigue = rint(1, 9);
      const doms = rint(1, 9);
      const hydration = rint(3, 10);
      const stress = rint(1, 8);
      const readiness = clamp(
        Math.round(20 + sleepQuality * 3.5 + hydration * 2 - fatigue * 3 - doms * 2.5 - stress * 1.5),
        5,
        99,
      );
      const status =
        readiness >= 80 ? "optimal" : readiness >= 65 ? "moderate" : readiness >= 50 ? "caution" : "rest_recommended";
      const id = uuid(`checkin:${p.username}:${date}`);
      list.push({ id, date, readiness, status });
      checkinRows.push([
        id,
        p.id,
        date,
        "08:00:00",
        sleepHours,
        sleepQuality,
        fatigue,
        doms,
        hydration,
        stress,
        pick(["felt good", "heavy legs", "slept well", "a bit stressed", "ready to train", null]),
        readiness,
        status,
        j({ sleep: sleepQuality, fatigue, doms, hydration, stress }),
      ]);
    }
    checkinsByPlayer.set(p.username, list);
  }

  await bulkInsert(
    client,
    "public.daily_checkins",
    [
      "id", "player_id", "checkin_date", "checkin_time", "sleep_hours", "sleep_quality", "fatigue_score",
      "doms_score", "hydration_score", "stress_score", "mood_notes", "readiness_score", "readiness_status",
      "readiness_breakdown",
    ],
    checkinRows,
    "ON CONFLICT (player_id, checkin_date) DO NOTHING",
  );

  /* ------------------------------ hydration logs --------------------------- */
  const hydrationRows = [];
  for (const p of players) {
    for (let i = 0; i < 14; i += 1) {
      const when = isoDaysFromNow(-rint(0, 20));
      hydrationRows.push([
        uuid(`hydration:${p.username}:${i}`),
        p.id,
        when,
        rint(150, 750),
        pick(["water", "water", "electrolyte_drink", "tea", "juice"]),
        rand() < 0.4,
        rand() < 0.3 ? "post-session" : null,
      ]);
    }
  }
  await bulkInsert(
    client,
    "public.hydration_logs",
    ["id", "player_id", "logged_at", "amount_ml", "beverage_type", "electrolytes_included", "notes"],
    hydrationRows,
    "ON CONFLICT (id) DO NOTHING",
  );

  /* ---------------------------- training sessions -------------------------- */
  const sessionRows = [];
  for (const p of players) {
    const m = membershipByPlayer.get(p.username);
    for (let i = 0; i < 15; i += 1) {
      const duration = rint(45, 110);
      const rpe = Number((rint(30, 95) / 10).toFixed(1));
      sessionRows.push([
        uuid(`session:${p.username}:${i}`),
        m.team.id,
        p.id,
        m.team.seasonId,
        isoDaysFromNow(-rint(1, 60)),
        pick(SESSION_TYPES),
        pick(INTENSITIES),
        duration,
        rpe,
        Number((duration * rpe).toFixed(2)),
        pick(["sharp in duels", "watch hamstring load", "good intensity", "reduced volume", null]),
      ]);
    }
  }
  await bulkInsert(
    client,
    "public.training_sessions",
    [
      "id", "team_id", "player_id", "season_id", "session_date", "session_type", "intensity",
      "duration_minutes", "rpe", "internal_load_au", "coach_notes",
    ],
    sessionRows,
    "ON CONFLICT (id) DO NOTHING",
  );

  /* --------------------------- performance tests --------------------------- */
  const testRows = [];
  for (const p of players) {
    const m = membershipByPlayer.get(p.username);
    for (let i = 0; i < 4; i += 1) {
      testRows.push([
        uuid(`test:${p.username}:${i}`),
        p.id,
        m.team.seasonId,
        m.team.coachId,
        isoDaysFromNow(-rint(1, 90)),
        rint(3500, 6000) / 100,
        rint(160, 200) / 100,
        rint(290, 340) / 100,
        rint(120, 220),
        Number((rint(40, 90) / 10).toFixed(1)),
        Number((rint(10, 80) / 10).toFixed(1)),
        Number((rint(40, 95) / 10).toFixed(1)),
        "Pilot test battery",
      ]);
    }
  }
  await bulkInsert(
    client,
    "public.performance_tests",
    [
      "id", "player_id", "season_id", "recorded_by", "tested_at", "vertical_jump_cm", "sprint_10m_sec",
      "sprint_20m_sec", "strength_score", "rpe", "doms", "sleep_quality", "notes",
    ],
    testRows,
    "ON CONFLICT (id) DO NOTHING",
  );

  /* ------------------------- recovery prescriptions ------------------------ */
  const prescriptionRows = [];
  if (protocolIds.length > 0) {
    for (const p of players) {
      const m = membershipByPlayer.get(p.username);
      const checkins = checkinsByPlayer.get(p.username);
      for (let i = 0; i < protocolIds.length; i += 1) {
        const checkin = checkins[i % checkins.length];
        prescriptionRows.push([
          uuid(`prescription:${p.username}:${i}`),
          p.id,
          protocolIds[i],
          m.team.coachId,
          dateDaysFromNow(-i),
          checkin.readiness,
          8.5,
          3000,
          pick(["glycogen restoration", "anti-inflammatory", "protein timing", "sleep support"]),
          j([pick(["10 min cooldown", "foam rolling", "contrast shower", "breathing drill"])]),
          checkin.readiness < 50 ? "Reduce load tomorrow" : null,
          i < 2,
          i < 2 ? isoDaysFromNow(-i) : null,
        ]);
      }
    }
  }
  await bulkInsert(
    client,
    "public.player_recovery_prescriptions",
    [
      "id", "player_id", "protocol_id", "prescribed_by", "prescription_date", "readiness_score_snapshot",
      "sleep_target_hours", "hydration_target_ml", "nutrition_focus", "movement_recovery_plan",
      "coach_notes", "is_completed", "completed_at",
    ],
    prescriptionRows,
    "ON CONFLICT (id) DO NOTHING",
  );

  /* ----------------------------- nutrition plans --------------------------- */
  const planRows = [];
  for (const p of players) {
    const m = membershipByPlayer.get(p.username);
    const n = nutritionByPlayer.get(p.username);
    for (let i = 0; i < 3; i += 1) {
      planRows.push([
        uuid(`plan:${p.username}:${i}`),
        p.id,
        m.team.coachId,
        dateDaysFromNow(-i),
        pick(INTENSITIES),
        isoDaysFromNow(rint(0, 1)),
        null,
        n.calories,
        n.carbs,
        n.protein,
        n.fat,
        n.hydration,
        j([
          { timing: "pre_training", items: ["oats", "banana", "coffee"] },
          { timing: "post_training", items: ["whey shake", "rice", "chicken"] },
        ]),
        false,
        null,
      ]);
    }
  }
  await bulkInsert(
    client,
    "public.nutrition_plans",
    [
      "id", "player_id", "created_by", "plan_date", "session_type", "session_time", "match_time",
      "total_calories", "carbs_g", "protein_g", "fat_g", "hydration_target_ml", "meal_recommendations",
      "coach_modified", "coach_notes",
    ],
    planRows,
    "ON CONFLICT (id) DO NOTHING",
  );

  /* ------------------------------ fatigue alerts --------------------------- */
  const alertRows = [];
  players.forEach((p, index) => {
    if (index % 2 !== 0) return;
    const checkins = checkinsByPlayer.get(p.username);
    const worst = [...checkins].sort((a, b) => a.readiness - b.readiness)[0];
    const severity = worst.readiness < 40 ? "critical" : worst.readiness < 50 ? "high" : worst.readiness < 65 ? "medium" : "low";
    const m = membershipByPlayer.get(p.username);
    alertRows.push([
      uuid(`alert:${p.username}`),
      p.id,
      worst.id,
      worst.date,
      severity,
      j([pick(["low_sleep", "high_doms", "high_fatigue", "high_acwr"])]),
      Number((rint(100, 180) / 100).toFixed(2)),
      pick(["Reduce training load 24h", "Add recovery protocol", "Check sleep hygiene", "Seek medical review"]),
      index % 4 === 0 ? m.team.coachId : null,
      index % 4 === 0 ? isoDaysFromNow(-1) : null,
    ]);
  });
  await bulkInsert(
    client,
    "public.fatigue_alerts",
    [
      "id", "player_id", "checkin_id", "alert_date", "severity", "trigger_reasons", "acwr_ratio",
      "recommended_action", "acknowledged_by", "acknowledged_at",
    ],
    alertRows,
    "ON CONFLICT (id) DO NOTHING",
  );

  /* -------------------------- supplement assessments ----------------------- */
  const assessmentRows = [];
  const assessmentIdByPlayer = new Map();
  players.forEach((p, index) => {
    const n = nutritionByPlayer.get(p.username);
    const id = uuid(`assessment:${p.username}`);
    assessmentIdByPlayer.set(p.username, id);
    assessmentRows.push([
      id,
      p.id,
      specialistFor(p).id,
      n.age,
      "football",
      Number((rint(40, 120) / 10).toFixed(1)),
      pick(GOALS),
      "balanced football diet",
      j([pick(["whey-protein", "creatine-monohydrate", "none"])]),
      j(rand() < 0.2 ? [pick(["lactose", "nuts"])] : []),
      j([]),
      j([]),
      j({ vitamin_d_ng_ml: rint(15, 45), ferritin_ng_ml: rint(20, 120) }),
      j(["whey-protein", "creatine-monohydrate", "omega-3", "magnesium"].slice(0, rint(2, 4))),
      j([]),
      index % 5 === 0,
      "Continue evidence-based protocol",
    ]);
  });
  await bulkInsert(
    client,
    "public.supplement_assessments",
    [
      "id", "player_id", "assessed_by", "age", "sport_type", "weekly_training_volume_hours",
      "athletic_goal", "current_diet_summary", "current_supplements", "allergies", "medications",
      "health_conditions", "blood_tests", "recommended_supplements", "interactions_detected",
      "requires_specialist_review", "specialist_notes",
    ],
    assessmentRows,
    "ON CONFLICT (id) DO NOTHING",
  );

  /* ------------------------- player supplement plans ----------------------- */
  const supplementPlanRows = [];
  if (supplements.length > 0) {
    players.forEach((p, index) => {
      const m = membershipByPlayer.get(p.username);
      const count = 2 + (index % 2);
      for (let i = 0; i < count; i += 1) {
        const supplement = supplements[(index + i) % supplements.length];
        supplementPlanRows.push([
          uuid(`supp-plan:${p.username}:${i}`),
          p.id,
          supplement.id,
          assessmentIdByPlayer.get(p.username),
          specialistFor(p).id,
          pick(["3-5 g/day", "0.35 g/kg per serving", "2000-3000 mg/day", "300-400 mg evening"]),
          pick(["oral", "powder in water", "softgel with meal"]),
          rand() < 0.3,
          j([{ time: "08:00", dose: "1 serving" }, { time: "20:00", dose: "1 serving" }]),
          rint(4, 12),
          j([]),
          true,
        ]);
      }
    });
  }
  await bulkInsert(
    client,
    "public.player_supplement_plans",
    [
      "id", "player_id", "supplement_id", "assessment_id", "prescribed_by", "calculated_dose",
      "administration_method", "loading_phase_active", "scheduled_times", "duration_weeks",
      "caution_flags", "is_active",
    ],
    supplementPlanRows,
    "ON CONFLICT (id) DO NOTHING",
  );

  /* ------------------------------ video analyses --------------------------- */
  const videoRows = [];
  players.forEach((p, index) => {
    if (index % 3 !== 0) return;
    const m = membershipByPlayer.get(p.username);
    videoRows.push([
      uuid(`video:${p.username}`),
      p.id,
      m.team.coachId,
      m.team.seasonId,
      `Biomechanics review — ${p.full_name}`,
      `https://videos.betterfit.test/${p.username}.mp4`,
      "biomechanics",
      j({ sprint_mechanics: pick(["good", "needs work"]), landing: pick(["stable", "valgus risk"]) }),
      pick(["Keep chest tall on acceleration", "Improve single-leg deceleration", "Good arm-drive mechanics"]),
      isoDaysFromNow(-rint(1, 40)),
    ]);
  });
  await bulkInsert(
    client,
    "public.video_analyses",
    [
      "id", "player_id", "uploaded_by", "season_id", "title", "video_url", "analysis_type",
      "findings", "coach_feedback", "recorded_at",
    ],
    videoRows,
    "ON CONFLICT (id) DO NOTHING",
  );

  /* --------------------------------- matches ------------------------------- */
  const matchRows = [];
  for (const team of teamRecords) {
    const roster = players.filter((p) => membershipByPlayer.get(p.username).team.id === team.id);
    for (let i = 0; i < 2; i += 1) {
      const minutes = {};
      for (const p of roster) minutes[p.id] = rint(0, 90);
      matchRows.push([
        uuid(`match:${team.slug}:${i}`),
        team.id,
        team.seasonId,
        pick(["USM Test", "MC Fakeville", "AS Demo", "JS Pilote", "CR Exemple"]),
        isoDaysFromNow(-rint(3, 45)),
        rand() < 0.5,
        pick(["League", "Cup", "Friendly"]),
        j(minutes),
      ]);
    }
  }
  await bulkInsert(
    client,
    "public.matches",
    ["id", "team_id", "season_id", "opponent", "match_datetime", "is_home", "competition", "minutes_played_by_player"],
    matchRows,
    "ON CONFLICT (id) DO NOTHING",
  );

  /* --------------------------- pilot evaluations --------------------------- */
  const pilotRows = teamRecords.map((team) => [
    uuid(`pilot:${team.slug}`),
    team.id,
    adminId,
    dateDaysFromNow(-rint(1, 30)),
    rint(30, 120),
    Number((rint(6000, 9800) / 100).toFixed(2)),
    true,
    rint(6, 10),
    pick(["Strong adoption across the squad", "Players plan recovery faster", "Players adhere well to plans"]),
    j({ readiness_avg: rint(60, 90), sessions_logged: rint(10, 60) }),
  ]);
  await bulkInsert(
    client,
    "public.pilot_evaluations",
    [
      "id", "team_id", "evaluator_id", "evaluation_date", "coach_time_saved_minutes",
      "player_adherence_rate", "pre_match_decisions_improved", "technology_adoption_score",
      "coach_feedback", "metrics_snapshot",
    ],
    pilotRows,
    "ON CONFLICT (id) DO NOTHING",
  );

  await client.query("COMMIT");

  /* -------------------------------- summary -------------------------------- */
  console.log(`Created/ensured ${users.length} login accounts and related fake data:\n`);
  for (const role of ["admin", "coach", "specialist", "player"]) {
    const list = users.filter((u) => u.role === role);
    console.log(`  ${role.padEnd(10)} x${String(list.length).padStart(2)}  password: ${PASSWORDS[role]}`);
  }
  console.log("\nCoach usernames:      coach.demo1 ... coach.demo6");
  console.log("Specialist usernames: spec.demo1 ... spec.demo4");
  console.log("Player usernames:     player.demo001 ... player.demo060");
  console.log("Admin:                admin.demo");
  console.log(`\nEmails use the @${EMAIL_DOMAIN} domain.`);
  console.log("\nRows seeded: teams/seasons, memberships, nutrition profiles/plans, daily check-ins,");
  console.log("hydration logs, training sessions, performance tests, recovery prescriptions,");
  console.log("fatigue alerts, supplement assessments/plans, videos, matches, pilot evaluations.");
} catch (error) {
  await client.query("ROLLBACK").catch(() => {});
  console.error("Seed failed:", error.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
