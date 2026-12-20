-- NutriRecovery Performance (BetterFit) — Seed Data

-- 1. Core MVP Supplements (Whey Protein, Creatine, Omega-3, Magnesium) + Evidence-Based Football Additions
INSERT INTO public.supplements (
    id, slug, name, name_ar, category, athletic_goals, default_timing,
    suggested_dose_formula, standard_dose_description, administration_method,
    requires_loading, loading_protocol, timing_windows, studied_duration,
    caution_conditions, evidence_grade, scientific_references, is_mvp_core
) VALUES
(
    '11111111-1111-1111-1111-111111111101',
    'whey-protein',
    'Whey Protein Isolate',
    'بروتين مصل اللبن المعزول',
    'protein_recovery',
    '["muscle_gain", "recovery", "performance"]'::jsonb,
    'Within 30-45 minutes post-training or post-match',
    '0.35 g/kg per serving (typically 20-35g)',
    '25-30g high-leucine whey isolate per serving to meet daily protein targets (1.6-2.2 g/kg/day)',
    'Mix 1 scoop (25-30g) in 250-300ml cold water or milk immediately post-session',
    false,
    null,
    '[{"anchor": "post_training", "offset_minutes": 30, "label": "Post-training recovery shake"}, {"anchor": "post_match", "offset_minutes": 30, "label": "Post-match muscle repair"}]'::jsonb,
    '12-24 weeks in team sport athletes',
    '["cow_milk_allergy", "lactose_intolerance", "severe_renal_impairment"]'::jsonb,
    'A',
    '["ISSN Position Stand: Protein and Exercise (Jäger et al., 2017)", "UEFA Expert Group Statement on Nutrition in Elite Football (Collins et al., 2021)"]'::jsonb,
    true
),
(
    '11111111-1111-1111-1111-111111111102',
    'creatine-monohydrate',
    'Creatine Monohydrate',
    'كرياتين مونوهيدرات',
    'power_sprint',
    '["performance", "muscle_gain", "recovery"]'::jsonb,
    'Daily post-training with carbohydrates/protein or with a meal',
    '0.05 g/kg/day maintenance (3-5g/day)',
    '3-5 g/day daily; optional loading: 0.3 g/kg/day split into 4 doses for 5-7 days',
    'Dissolve 3-5g in 300ml water or post-workout shake; maintain hydration (+500ml/day)',
    true,
    'Optional 5-7 day loading: 20g/day split as 4 x 5g doses, then 3-5g/day maintenance',
    '[{"anchor": "post_training", "offset_minutes": 30, "label": "Post-training with carbs/protein"}, {"anchor": "morning", "offset_minutes": 0, "label": "Rest day morning with meal"}]'::jsonb,
    '4-12 weeks (safe for multi-season continuous use)',
    '["chronic_kidney_disease", "dehydration_risk"]'::jsonb,
    'A',
    '["ISSN Position Stand: Safety and efficacy of creatine supplementation (Kreider et al., 2017)", "UEFA Football Nutrition Consensus (2021)"]'::jsonb,
    true
),
(
    '11111111-1111-1111-1111-111111111103',
    'omega-3',
    'Omega-3 EPA/DHA',
    'أوميغا 3 (EPA/DHA)',
    'anti_inflammatory',
    '["recovery", "performance", "maintenance"]'::jsonb,
    'With main fat-containing meal (lunch or dinner)',
    '2000-3000 mg combined EPA+DHA/day',
    '2-3 g/day combined EPA/DHA (approx. 2:1 EPA:DHA ratio) to support muscle soreness & inflammation control',
    'Take softgels with a meal containing dietary fat to maximize absorption and reduce reflux',
    false,
    null,
    '[{"anchor": "dinner", "offset_minutes": 0, "label": "Evening meal with healthy fats"}]'::jsonb,
    '6-12 weeks for membrane incorporation and DOMS attenuation',
    '["anticoagulant_therapy", "bleeding_disorder", "fish_shellfish_allergy"]'::jsonb,
    'B',
    '["Philpott et al., Omega-3 fatty acids and soccer recovery (2018)", "IOC Consensus Statement on Dietary Supplements (Maughan et al., 2018)"]'::jsonb,
    true
),
(
    '11111111-1111-1111-1111-111111111104',
    'magnesium',
    'Magnesium Bisglycinate',
    'مغنيسيوم بيسغليسينات',
    'sleep_neuromuscular',
    '["recovery", "sleep", "maintenance"]'::jsonb,
    '45-60 minutes before sleep',
    '4-6 mg/kg/day elemental magnesium (typically 300-400 mg)',
    '300-400 mg elemental magnesium (bisglycinate or citrate) in the evening to support sleep & cramp prevention',
    'Take 300-400mg with 200ml water 45-60 minutes prior to bedtime; separate from high-dose zinc/calcium if needed',
    false,
    null,
    '[{"anchor": "bedtime", "offset_minutes": -60, "label": "60 min before sleep"}]'::jsonb,
    '4-8 weeks',
    '["renal_insufficiency", "severe_bradycardia", "tetracycline_antibiotics"]'::jsonb,
    'B',
    '["Nielsen & Lukaski, Update on the relationship between magnesium and exercise (2006)", "Zhang et al., Magnesium supplementation and sleep quality (2022)"]'::jsonb,
    true
),
(
    '11111111-1111-1111-1111-111111111105',
    'caffeine',
    'Caffeine Anhydrous',
    'كافيين',
    'ergogenic_focus',
    '["performance"]'::jsonb,
    '45-60 minutes before kickoff or high-intensity session',
    '3-5 mg/kg body weight (avoid >6 mg/kg or late-evening matches)',
    '3 mg/kg (e.g., 210mg for 70kg player) 45-60 min pre-match; avoid within 8h of sleep if sleep-sensitive',
    'Ingest capsule, gum (15 min pre-match), or espresso 45-60 min before kickoff',
    false,
    null,
    '[{"anchor": "pre_match", "offset_minutes": -50, "label": "50 min before match kickoff"}]'::jsonb,
    'Acute single-dose ergogenic aid',
    '["hypertension", "arrhythmia", "severe_anxiety", "insomnia", "evening_kickoff_sleep_sensitivity"]'::jsonb,
    'A',
    '["IOC Consensus Statement (Maughan et al., 2018)", "ISSN Position Stand: Caffeine and Exercise Performance (Guest et al., 2021)"]'::jsonb,
    false
),
(
    '11111111-1111-1111-1111-111111111106',
    'vitamin-d3',
    'Vitamin D3 + K2',
    'فيتامين د3',
    'immune_bone',
    '["recovery", "maintenance", "performance"]'::jsonb,
    'Morning with breakfast containing fat',
    '2000-4000 IU/day based on serum 25(OH)D blood test',
    '2000 IU/day maintenance; 4000 IU/day for 8 weeks if serum 25(OH)D < 30 ng/mL',
    'Take with morning meal containing fat; re-test blood levels after 8-12 weeks',
    false,
    null,
    '[{"anchor": "breakfast", "offset_minutes": 0, "label": "With morning meal"}]'::jsonb,
    '8-12 weeks with blood biomarker monitoring',
    '["hypercalcemia", "sarcoidosis", "warfarin_if_k2"]'::jsonb,
    'A',
    '["Close et al., Vitamin D status in professional football players (2013)"]'::jsonb,
    false
)
ON CONFLICT (slug) DO NOTHING;

-- 2. Supplement Interactions
INSERT INTO public.supplement_interactions (id, supplement_id, interacts_with, interaction_type, severity, clinical_note, requires_specialist_review) VALUES
('22222222-2222-2222-2222-222222222201', '11111111-1111-1111-1111-111111111103', 'anticoagulants', 'medication', 'high', 'High-dose Omega-3 (>3g/day) may potentiate bleeding risk with warfarin, aspirin, or DOACs.', true),
('22222222-2222-2222-2222-222222222202', '11111111-1111-1111-1111-111111111104', 'fluoroquinolones', 'medication', 'medium', 'Magnesium chelates fluoroquinolone and tetracycline antibiotics; separate dosing by at least 2-4 hours.', true),
('22222222-2222-2222-2222-222222222203', '11111111-1111-1111-1111-111111111102', 'nsaids', 'medication', 'medium', 'Concurrent chronic NSAID use and creatine warrants renal function & hydration monitoring.', true),
('22222222-2222-2222-2222-222222222204', '11111111-1111-1111-1111-111111111105', 'beta_blockers', 'medication', 'high', 'Caffeine may counteract hemodynamic control or provoke palpitations with cardiac medications.', true)
ON CONFLICT (id) DO NOTHING;

-- 3. System 1: Recovery Protocol Templates (All 5 Categories)
INSERT INTO public.recovery_protocols (
    id, title, title_ar, title_fr, category, description, duration_minutes,
    modalities, steps, hydration_advice, nutrition_advice, sleep_advice, contraindications, is_template
) VALUES
(
    '33333333-3333-3333-3333-333333333301',
    'Post High-Intensity Session Recovery',
    'بروتوكول الاستشفاء بعد الحصة عالية الشدة',
    'Protocole de récupération post-séance haute intensité',
    'high_intensity_session',
    'Targeted neuromuscular and glycogen recovery protocol after high-RPE or sprint-heavy pitch sessions.',
    35,
    '["active_cooldown", "contrast_shower", "foam_rolling", "electrolytes"]'::jsonb,
    '["8 min low-intensity bike or walk cooldown", "10 min lower-body foam rolling & dynamic mobility", "12 min contrast water therapy (2 min warm / 1 min cool x4)", "5 min parasympathetic diaphragmatic breathing"]'::jsonb,
    'Consume 150% of fluid sweat loss over next 3 hours with sodium electrolytes (500-700 mg/L).',
    'Within 30 min: 1.0-1.2 g/kg fast carbs + 0.35 g/kg whey protein.',
    'Target 8.5+ hours; keep bedroom cool (18-19°C) and dark.',
    '["Avoid ice bath immediately if primary session goal is hypertrophy adaptation"]'::jsonb,
    true
),
(
    '33333333-3333-3333-3333-333333333302',
    'Post-Match Comprehensive Recovery (MD+1 / MD+2)',
    'بروتوكول الاستشفاء بعد المباراة',
    'Protocole de récupération post-match',
    'post_match',
    'Full 48-hour post-90-minute match restoration addressing glycogen depletion, EIMD, and central fatigue.',
    45,
    '["cold_water_immersion", "compression_garments", "soft_tissue_flush", "sleep_extension"]'::jsonb,
    '["10 min light flush walk/cycle immediately post-match", "10 min cold water immersion (10-12°C)", "Compression boots/garments 20 min", "MD+1 morning mobility & pool recovery 25 min"]'::jsonb,
    '750 ml electrolyte drink immediately post-match + steady intake to pale urine.',
    'High-carb recovery meal (1.2 g/kg carbs + 30-40g protein + tart cherry / omega-3).',
    'Prioritize 9 hours sleep; optional 20-30 min afternoon nap on MD+1.',
    '["Avoid deep tissue painful massage within 24h of severe muscle soreness"]'::jsonb,
    true
),
(
    '33333333-3333-3333-3333-333333333303',
    'Strength & Power Session Recovery',
    'بروتوكول الاستشفاء بعد تمارين القوة',
    'Protocole de récupération post-musculation',
    'strength_training',
    'Supports muscle protein synthesis and tendon remodeling without blunting hypertrophic signaling.',
    25,
    '["static_mobility", "warm_shower", "protein_timing"]'::jsonb,
    '["10 min hip/ankle mobility and thoracic decompression", "10 min warm shower (no immediate cold immersion)", "5 min box breathing"]'::jsonb,
    '500 ml water with meal.',
    '0.4 g/kg high-leucine protein + 0.8 g/kg carbs within 45 min; casein or Greek yogurt pre-sleep.',
    'Minimum 8 hours for growth hormone nocturnal pulse.',
    '["Do NOT apply immediate ice bath within 4h of strength hypertrophy sessions"]'::jsonb,
    true
),
(
    '33333333-3333-3333-3333-333333333304',
    'Endurance & Aerobic Conditioning Recovery',
    'بروتوكول الاستشفاء بعد تدريبات التحمل',
    'Protocole de récupération post-endurance',
    'endurance_training',
    'Repletes muscle glycogen and restores plasma volume and electrolyte balance after high-volume aerobic runs.',
    30,
    '["rehydration", "elevation", "light_stretching"]'::jsonb,
    '["10 min legs-up-the-wall venous return", "12 min gentle hamstring/calf/quad stretching", "8 min lukewarm shower"]'::jsonb,
    'Replace sweat sodium & potassium aggressively over 4 hours.',
    'Carb-dominant recovery (1.2 g/kg) + 25g protein + antioxidant-rich berries.',
    '8-8.5 hours uninterrupted sleep.',
    '[]'::jsonb,
    true
),
(
    '33333333-3333-3333-3333-333333333305',
    'High Fatigue & Red-Zone Intervention',
    'بروتوكول الاستشفاء عند ارتفاع التعب',
    'Protocole d''intervention fatigue élevée',
    'high_fatigue',
    'Triggered automatically when readiness drops below 50 or DOMS/fatigue/ACWR flags elevate.',
    40,
    '["load_deload", "parasympathetic_reset", "sleep_hygiene", "magnesium_support"]'::jsonb,
    '["Replace pitch high-speed running with 20 min low-impact mobility", "15 min guided breathing / HRV biofeedback", "Coach review of next 48h training load"]'::jsonb,
    'Target 40 ml/kg bodyweight fluids + electrolytes.',
    'Anti-inflammatory emphasis: Omega-3, colorful polyphenols, adequate energy availability (no deficit).',
    'Target 9+ hours sleep; screen-off 60 min pre-bed; evening magnesium 300-400mg if cleared.',
    '["Do not schedule maximal sprint or 1RM testing until readiness > 65"]'::jsonb,
    true
)
ON CONFLICT (id) DO NOTHING;

-- 4. Demo Coach, Specialist, Player, Team, Season
INSERT INTO public.profiles (id, email, full_name, role, preferred_language) VALUES
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'coach@nutrirecovery.app', 'Coach Karim Benali', 'coach', 'fr'),
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2', 'specialist@nutrirecovery.app', 'Dr. Amine Mansouri', 'specialist', 'fr'),
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3', 'player@nutrirecovery.app', 'Yacine Brahimi Jr', 'player', 'ar')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.teams (id, name, club_name, category, country, coach_id) VALUES
('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', 'First Team', 'BetterFit FC', 'Senior Pro', 'DZ', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.seasons (id, team_id, name, start_date, end_date, is_active) VALUES
('cccccccc-cccc-cccc-cccc-ccccccccccc1', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', '2026-2027 Season', '2026-08-01', '2027-06-30', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.team_memberships (id, team_id, player_id, season_id, jersey_number, position, is_active) VALUES
('dddddddd-dddd-dddd-dddd-ddddddddddd1', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3', 'cccccccc-cccc-cccc-cccc-ccccccccccc1', 10, 'CAM', true)
ON CONFLICT (id) DO NOTHING;
