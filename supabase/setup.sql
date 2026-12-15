CREATE TABLE "accommodations" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name_ar" text NOT NULL,
	"city" text NOT NULL,
	"province" text NOT NULL,
	"description_ar" text NOT NULL,
	"monthly_price_zar" integer NOT NULL,
	"room_type" text NOT NULL,
	"furnished" boolean DEFAULT true NOT NULL,
	"distance_to_airport" text,
	"wifi" boolean DEFAULT true NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	CONSTRAINT "accommodations_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "applications" (
	"id" text PRIMARY KEY NOT NULL,
	"full_name" text NOT NULL,
	"nationality" text NOT NULL,
	"phone" text NOT NULL,
	"whatsapp" text,
	"email" text NOT NULL,
	"current_license" text,
	"desired_license" text NOT NULL,
	"estimated_budget" text,
	"preferred_start" text,
	"notes" text,
	"status" text DEFAULT 'new' NOT NULL,
	"flight_school_id" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "flight_schools" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name_ar" text NOT NULL,
	"name_en" text NOT NULL,
	"province" text NOT NULL,
	"city" text NOT NULL,
	"airport_name" text NOT NULL,
	"airport_code" text NOT NULL,
	"description_ar" text NOT NULL,
	"short_description_ar" text NOT NULL,
	"licenses" text NOT NULL,
	"training_type" text NOT NULL,
	"price_min_zar" integer NOT NULL,
	"price_max_zar" integer NOT NULL,
	"duration_months_min" integer NOT NULL,
	"duration_months_max" integer NOT NULL,
	"accepts_international" boolean DEFAULT true NOT NULL,
	"has_accommodation" boolean DEFAULT false NOT NULL,
	"aircraft_fleet" text NOT NULL,
	"rating" real DEFAULT 4.5 NOT NULL,
	"nino_ranking" integer DEFAULT 0 NOT NULL,
	"website_url" text,
	"hero_image_url" text,
	"status" text DEFAULT 'draft' NOT NULL,
	"last_pricing_update" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	CONSTRAINT "flight_schools_slug_unique" UNIQUE("slug")
);
INSERT INTO flight_schools (id, slug, name_ar, name_en, province, city, airport_name, airport_code, description_ar, short_description_ar, licenses, training_type, price_min_zar, price_max_zar, duration_months_min, duration_months_max, accepts_international, has_accommodation, aircraft_fleet, rating, nino_ranking, website_url, hero_image_url, status, last_pricing_update, created_at, updated_at) VALUES ('e04512cc-0535-41be-b761-25d7621b71c7', 'highveld-flight-academy', 'أكاديمية هايفيلد للطيران', 'Highveld Flight Academy', 'غاوتنغ', 'كروغرسدورب', 'مطار كيتي هوك', 'FAKT', 'تقدم أكاديمية هايفيلد للطيران برامج تدريب متكاملة من الرخصة الخاصة حتى رخصة الطيار التجاري، مع أسطول حديث وتركيز خاص على استقبال الطلاب الدوليين. تقع المدرسة على بعد 40 دقيقة من مطار أو.آر.تامبو الدولي.', 'مدرسة تدريب متكاملة قرب جوهانسبرغ، تستقبل طلابًا دوليين منذ أكثر من 15 عامًا.', 'PPL,CPL,IR,ME,ATPL_THEORY', 'integrated', 480000, 720000, 12, 18, true, true, 'Cessna 172,Piper Seneca,Cirrus SR20', 4.6, 1, NULL, NULL, 'published', '2026-09-05T13:25:15.796Z', '2026-09-05T13:25:15.796Z', '2026-09-05T13:25:15.796Z') ON CONFLICT (slug) DO NOTHING;
INSERT INTO flight_schools (id, slug, name_ar, name_en, province, city, airport_name, airport_code, description_ar, short_description_ar, licenses, training_type, price_min_zar, price_max_zar, duration_months_min, duration_months_max, accepts_international, has_accommodation, aircraft_fleet, rating, nino_ranking, website_url, hero_image_url, status, last_pricing_update, created_at, updated_at) VALUES ('97fb8d1e-6c45-4f02-b8fa-13536ba4574b', 'wonderboom-aviation-college', 'كلية وندربوم للطيران', 'Wonderboom Aviation College', 'غاوتنغ', 'بريتوريا', 'مطار وندربوم', 'FAWB', 'كلية وندربوم للطيران معروفة بمرونة برامجها المعيارية، مما يتيح للطالب البدء بالرخصة الخاصة ثم إكمال بقية الرخص حسب ميزانيته ووقته. تناسب الطلاب الذين يفضلون التحكم في وتيرة تدريبهم.', 'خيار اقتصادي بالقرب من بريتوريا مع برامج تدريب معيارية مرنة.', 'PPL,CPL,IR', 'modular', 350000, 520000, 10, 20, true, false, 'Cessna 152,Cessna 172', 4.3, 2, NULL, NULL, 'published', '2026-09-05T13:25:15.796Z', '2026-09-05T13:25:15.796Z', '2026-09-05T13:25:15.796Z') ON CONFLICT (slug) DO NOTHING;
INSERT INTO flight_schools (id, slug, name_ar, name_en, province, city, airport_name, airport_code, description_ar, short_description_ar, licenses, training_type, price_min_zar, price_max_zar, duration_months_min, duration_months_max, accepts_international, has_accommodation, aircraft_fleet, rating, nino_ranking, website_url, hero_image_url, status, last_pricing_update, created_at, updated_at) VALUES ('d9c8bdba-4668-4187-9c0a-02ef5c78d097', 'cape-winds-flight-training', 'كيب ويندز للتدريب الجوي', 'Cape Winds Flight Training', 'الكيب الغربية', 'كيب تاون', 'مطار فيشوك', 'FAFK', 'تجمع كيب ويندز بين جودة تدريب عالية وموقع ساحلي مميز قرب كيب تاون. تشتهر ببرنامج القياس الآلي القوي (Instrument Rating) وبيئة طيران متنوعة المناخ تُعِد الطالب لظروف تشغيل حقيقية.', 'تدريب في بيئة ساحلية بمعايير طيران عالية على أطراف كيب تاون.', 'PPL,CPL,IR,ME', 'integrated', 560000, 810000, 13, 17, true, true, 'Cessna 172,Beechcraft Duchess', 4.7, 3, NULL, NULL, 'published', '2026-09-05T13:25:15.796Z', '2026-09-05T13:25:15.796Z', '2026-09-05T13:25:15.796Z') ON CONFLICT (slug) DO NOTHING;
INSERT INTO flight_schools (id, slug, name_ar, name_en, province, city, airport_name, airport_code, description_ar, short_description_ar, licenses, training_type, price_min_zar, price_max_zar, duration_months_min, duration_months_max, accepts_international, has_accommodation, aircraft_fleet, rating, nino_ranking, website_url, hero_image_url, status, last_pricing_update, created_at, updated_at) VALUES ('fff3f99c-1b87-436e-83d6-e21acb997b78', 'eastern-cape-wings', 'إيسترن كيب وينغز', 'Eastern Cape Wings', 'الكيب الشرقية', 'بورت إليزابيث', 'مطار بورت إليزابيث', 'FAPE', 'بفضل انخفاض الازدحام الجوي في المنطقة، يحصل طلاب إيسترن كيب وينغز على ساعات طيران فعلية أكثر خلال فترة تدريب أقصر نسبيًا. المدرسة تدعم مسار بناء الساعات (Hour Building) بشكل خاص.', 'أجواء تدريب هادئة بازدحام جوي منخفض، مثالية لبناء الساعات بسرعة.', 'PPL,CPL', 'both', 310000, 470000, 9, 14, true, false, 'Cessna 152,Cessna 172', 4.1, 4, NULL, NULL, 'published', '2026-09-05T13:25:15.796Z', '2026-09-05T13:25:15.796Z', '2026-09-05T13:25:15.796Z') ON CONFLICT (slug) DO NOTHING;
INSERT INTO flight_schools (id, slug, name_ar, name_en, province, city, airport_name, airport_code, description_ar, short_description_ar, licenses, training_type, price_min_zar, price_max_zar, duration_months_min, duration_months_max, accepts_international, has_accommodation, aircraft_fleet, rating, nino_ranking, website_url, hero_image_url, status, last_pricing_update, created_at, updated_at) VALUES ('a1d78354-abb4-41a1-b77b-27abbb3918c9', 'rand-executive-aviation', 'راند إكزيكيوتيف للطيران', 'Rand Executive Aviation', 'غاوتنغ', 'جوهانسبرغ', 'مطار راند', 'FAGM', 'تقع راند إكزيكيوتيف داخل مجمع مطار راند التاريخي، وتوفر تدريبًا على مستوى عالٍ من الاحترافية مع أسطول يشمل طائرات تدريب متعددة المحركات لمرحلة الرخصة التجارية وما بعدها.', 'مدرسة تدريب رفيعة المستوى قرب وسط جوهانسبرغ بأسطول حديث نسبيًا.', 'PPL,CPL,IR,ME,ATPL_THEORY', 'integrated', 610000, 890000, 14, 19, true, true, 'Cessna 172,Piper Seneca,Beechcraft Baron', 4.8, 5, NULL, NULL, 'published', '2026-09-05T13:25:15.796Z', '2026-09-05T13:25:15.796Z', '2026-09-05T13:25:15.796Z') ON CONFLICT (slug) DO NOTHING;
INSERT INTO flight_schools (id, slug, name_ar, name_en, province, city, airport_name, airport_code, description_ar, short_description_ar, licenses, training_type, price_min_zar, price_max_zar, duration_months_min, duration_months_max, accepts_international, has_accommodation, aircraft_fleet, rating, nino_ranking, website_url, hero_image_url, status, last_pricing_update, created_at, updated_at) VALUES ('1a7be076-0e99-4e48-bbfd-1c57d53dbe54', 'sunbird-flying-school', 'صنبيرد لتعليم الطيران', 'Sunbird Flying School', 'مبومالانغا', 'نيلسبرويت', 'مطار نيلسبرويت', 'FANS', 'خيار ميسور التكلفة نسبيًا لمن يريد البدء برخصة الطيران الخاصة (PPL) دون التزام مالي كبير في البداية، مع إمكانية الانتقال لاحقًا إلى مدرسة أخرى لإكمال الرخصة التجارية.', 'أرخص خيار متاح حاليًا لبرنامج الرخصة الخاصة، بدون سكن مدمج.', 'PPL', 'modular', 180000, 260000, 4, 8, true, false, 'Cessna 152', 3.9, 6, NULL, NULL, 'published', '2026-09-05T13:25:15.796Z', '2026-09-05T13:25:15.796Z', '2026-09-05T13:25:15.796Z') ON CONFLICT (slug) DO NOTHING;
INSERT INTO accommodations (id, slug, name_ar, city, province, description_ar, monthly_price_zar, room_type, furnished, distance_to_airport, wifi, status, created_at, updated_at) VALUES ('bb4dd249-fd8e-4b36-9c58-259970b160fc', 'kroon-student-residence', 'سكن كرون للطلاب', 'كروغرسدورب', 'غاوتنغ', 'غرف مفروشة قريبة من مطار كيتي هوك، مع مطبخ ومناطق مشتركة.', 6500, 'private', true, '10 دقائق بالسيارة', true, 'published', '2026-09-05T13:25:15.796Z', '2026-09-05T13:25:15.796Z') ON CONFLICT (slug) DO NOTHING;
INSERT INTO accommodations (id, slug, name_ar, city, province, description_ar, monthly_price_zar, room_type, furnished, distance_to_airport, wifi, status, created_at, updated_at) VALUES ('c3851701-dd67-4233-8da5-553a5672968b', 'wonderboom-shared-house', 'منزل مشترك - وندربوم', 'بريتوريا', 'غاوتنغ', 'غرف مشتركة اقتصادية لطلاب الطيران، على بعد دقائق من المدرسة.', 3800, 'shared', true, '8 دقائق بالسيارة', true, 'published', '2026-09-05T13:25:15.796Z', '2026-09-05T13:25:15.796Z') ON CONFLICT (slug) DO NOTHING;
INSERT INTO accommodations (id, slug, name_ar, city, province, description_ar, monthly_price_zar, room_type, furnished, distance_to_airport, wifi, status, created_at, updated_at) VALUES ('b84949b6-20f5-4ae4-9625-c140b8c9b220', 'fish-hoek-seaview-studio', 'استوديو فيشوك بإطلالة بحرية', 'كيب تاون', 'الكيب الغربية', 'استوديو مستقل قريب من الساحل، مناسب لطالب واحد.', 8200, 'studio', true, '12 دقيقة بالسيارة', true, 'published', '2026-09-05T13:25:15.796Z', '2026-09-05T13:25:15.796Z') ON CONFLICT (slug) DO NOTHING;

-- Added: social_posts table (Instagram feed section, manually curated)
CREATE TABLE "social_posts" (
	"id" text PRIMARY KEY NOT NULL,
	"image_url" text NOT NULL,
	"caption" text NOT NULL,
	"permalink" text NOT NULL,
	"likes" integer,
	"display_order" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);

-- Added: storage policies for the "social" bucket (Instagram photo uploads).
-- First create the bucket in the dashboard: Storage -> New bucket -> name
-- it "social" -> toggle "Public bucket" on. Then run this to allow the
-- admin panel (using the anon key) to upload into it:
create policy "Public read access on social bucket"
on storage.objects for select
using ( bucket_id = 'social' );

create policy "Allow uploads to social bucket"
on storage.objects for insert
with check ( bucket_id = 'social' );

-- Added: optional intake-date / seats-available fields on flight_schools
-- (real urgency signals — leave NULL until a school confirms actual data;
-- the UI only shows these when they're set, never invented numbers)
ALTER TABLE "flight_schools" ADD COLUMN "next_intake_date" text;
ALTER TABLE "flight_schools" ADD COLUMN "seats_available" integer;

-- Added: trackable "flight number" reference code per application
-- (nullable so it migrates safely onto existing rows — every new
-- submission from now on always sets one)
ALTER TABLE "applications" ADD COLUMN "reference_code" text;
ALTER TABLE "applications" ADD CONSTRAINT "applications_reference_code_unique" UNIQUE("reference_code");

-- Added: deeper lead-qualification fields on applications (all
-- nullable — safe on existing rows)
ALTER TABLE "applications" ADD COLUMN "current_residence" text;
ALTER TABLE "applications" ADD COLUMN "english_level" text;
ALTER TABLE "applications" ADD COLUMN "funding_source" text;
ALTER TABLE "applications" ADD COLUMN "accommodation_budget_ok" text;
ALTER TABLE "applications" ADD COLUMN "medical_concern" text;

-- Added: accommodation assignment on applications + a proper audit
-- trail table (application_events) — every status change, school
-- assignment, and accommodation assignment logs a row here. This is
-- the foundation for future automation (e.g. an automated email when
-- status changes to "accepted"), not just a display feature.
CREATE TABLE "application_events" (
	"id" text PRIMARY KEY NOT NULL,
	"application_id" text NOT NULL,
	"type" text NOT NULL,
	"message" text NOT NULL,
	"created_at" text NOT NULL
);
ALTER TABLE "applications" ADD COLUMN "accommodation_id" text;
ALTER TABLE "application_events" ADD CONSTRAINT "application_events_application_id_applications_id_fk" FOREIGN KEY ("application_id") REFERENCES "public"."applications"("id") ON DELETE cascade ON UPDATE no action;

-- Added: who's applying, age group, and current education status
-- (all nullable, safe on existing rows)
ALTER TABLE "applications" ADD COLUMN "applicant_type" text;
ALTER TABLE "applications" ADD COLUMN "age_group" text;
ALTER TABLE "applications" ADD COLUMN "education_status" text;

-- Added: the language the applicant used on the apply form, so
-- status-update emails match (nullable, safe on existing rows)
ALTER TABLE "applications" ADD COLUMN "preferred_lang" text;

-- Accommodation refinement: price range (min/max instead of a single
-- monthly figure) + a photo gallery. Safe migration — backfills
-- min=max=old value for any existing rows before dropping the old
-- column, so nothing existing breaks.
ALTER TABLE "accommodations" ADD COLUMN "price_min_zar" integer;
ALTER TABLE "accommodations" ADD COLUMN "price_max_zar" integer;
ALTER TABLE "accommodations" ADD COLUMN "image_urls" text;
UPDATE "accommodations" SET "price_min_zar" = "monthly_price_zar", "price_max_zar" = "monthly_price_zar" WHERE "price_min_zar" IS NULL;
ALTER TABLE "accommodations" ALTER COLUMN "price_min_zar" SET NOT NULL;
ALTER TABLE "accommodations" ALTER COLUMN "price_max_zar" SET NOT NULL;
ALTER TABLE "accommodations" DROP COLUMN "monthly_price_zar";

-- Migrate school and accommodation prices from ZAR to USD (admin now
-- enters/sees USD directly, matching how prices are already shown on
-- the public site — no more mental conversion). Safe migration:
-- backfills the USD columns from the existing ZAR values at the
-- current conversion rate before dropping the old ZAR columns.
ALTER TABLE "accommodations" ADD COLUMN "price_min_usd" integer;
ALTER TABLE "accommodations" ADD COLUMN "price_max_usd" integer;
ALTER TABLE "flight_schools" ADD COLUMN "price_min_usd" integer;
ALTER TABLE "flight_schools" ADD COLUMN "price_max_usd" integer;
UPDATE "accommodations" SET "price_min_usd" = ROUND("price_min_zar" * 0.054), "price_max_usd" = ROUND("price_max_zar" * 0.054) WHERE "price_min_usd" IS NULL;
UPDATE "flight_schools" SET "price_min_usd" = ROUND("price_min_zar" * 0.054), "price_max_usd" = ROUND("price_max_zar" * 0.054) WHERE "price_min_usd" IS NULL;
ALTER TABLE "accommodations" ALTER COLUMN "price_min_usd" SET NOT NULL;
ALTER TABLE "accommodations" ALTER COLUMN "price_max_usd" SET NOT NULL;
ALTER TABLE "flight_schools" ALTER COLUMN "price_min_usd" SET NOT NULL;
ALTER TABLE "flight_schools" ALTER COLUMN "price_max_usd" SET NOT NULL;
ALTER TABLE "accommodations" DROP COLUMN "price_min_zar";
ALTER TABLE "accommodations" DROP COLUMN "price_max_zar";
ALTER TABLE "flight_schools" DROP COLUMN "price_min_zar";
ALTER TABLE "flight_schools" DROP COLUMN "price_max_zar";

-- Abandoned application recovery: captures an in-progress apply-wizard
-- session once the visitor has given contact info, so incomplete
-- applications can be followed up on instead of silently vanishing.
CREATE TABLE "application_drafts" (
	"id" text PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"full_name" text,
	"nationality" text,
	"phone" text,
	"whatsapp" text,
	"desired_license" text,
	"estimated_budget" text,
	"last_step" integer NOT NULL,
	"preferred_lang" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	CONSTRAINT "application_drafts_email_unique" UNIQUE("email")
);

-- Student dashboard: magic-link login tokens (passwordless, matching
-- the site's existing email infrastructure).
CREATE TABLE "login_tokens" (
	"id" text PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"token" text NOT NULL,
	"expires_at" text NOT NULL,
	"used_at" text,
	"created_at" text NOT NULL,
	CONSTRAINT "login_tokens_token_unique" UNIQUE("token")
);

-- Real, admin-manageable student testimonials (replacing the 3
-- hardcoded text quotes), with optional video support.
CREATE TABLE "testimonials" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"origin" text NOT NULL,
	"quote" text,
	"video_url" text,
	"display_order" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);

-- South African visa checkpoint feature: per-country embassy/VFS info
-- (admin-managed, verified — never populated with guessed data) and
-- per-student progress tracking through the checkpoint flow.
CREATE TABLE "visa_countries" (
	"id" text PRIMARY KEY NOT NULL,
	"country_name_ar" text NOT NULL,
	"country_name_en" text NOT NULL,
	"country_code" text,
	"has_embassy" boolean DEFAULT false NOT NULL,
	"embassy_name" text,
	"embassy_email" text,
	"embassy_address" text,
	"embassy_maps_url" text,
	"uses_vfs" boolean DEFAULT false NOT NULL,
	"vfs_website" text,
	"vfs_address" text,
	"vfs_maps_url" text,
	"no_direct_option" boolean DEFAULT false NOT NULL,
	"alternative_country_note" text,
	"additional_documents_note" text,
	"status" text DEFAULT 'draft' NOT NULL,
	"last_verified_at" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);

CREATE TABLE "visa_progress" (
	"id" text PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"country_id" text,
	"step1_appointment_booked" boolean DEFAULT false NOT NULL,
	"step2_location_confirmed" boolean DEFAULT false NOT NULL,
	"documents_checked" text DEFAULT '[]' NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	CONSTRAINT "visa_progress_email_unique" UNIQUE("email")
);

-- Consultation call booking system — links to an existing
-- application by reference code ("flight number") or email when
-- available, so admin sees the applicant's context immediately.
CREATE TABLE "consultation_bookings" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"whatsapp" text NOT NULL,
	"reference_code" text,
	"application_id" text,
	"preferred_date" text NOT NULL,
	"preferred_time" text NOT NULL,
	"topic" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"admin_notes" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);

-- ---------------------------------------------------------------
-- Nino AI enrolment system: advisor chats, Pilot Plans, passport
-- checks and school referrals (with commission tracking).
-- ---------------------------------------------------------------
CREATE TABLE "advisor_sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"lang" text DEFAULT 'ar' NOT NULL,
	"messages" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"profile" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"score" integer DEFAULT 0 NOT NULL,
	"tier" text DEFAULT 'cold' NOT NULL,
	"message_count" integer DEFAULT 0 NOT NULL,
	"application_id" text,
	"plan_id" text,
	"ip_hash" text,
	"source_page" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);

CREATE TABLE "pilot_plans" (
	"id" text PRIMARY KEY NOT NULL,
	"session_id" text,
	"application_id" text,
	"lang" text DEFAULT 'ar' NOT NULL,
	"student_name" text NOT NULL,
	"profile" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"schools" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"summary" text,
	"next_steps" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"welcome_sent_at" text,
	"reminders_sent" integer DEFAULT 0 NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);

CREATE TABLE "referrals" (
	"id" text PRIMARY KEY NOT NULL,
	"token" text NOT NULL,
	"plan_id" text NOT NULL,
	"application_id" text,
	"school_id" text NOT NULL,
	"reference_code" text,
	"commission_pct" real NOT NULL,
	"commission_breakdown" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"status" text DEFAULT 'sent' NOT NULL,
	"school_note" text,
	"terms_accepted_at" text,
	"terms_accepted_by" text,
	"terms_accepted_ip" text,
	"viewed_at" text,
	"first_tuition_usd" integer,
	"commission_usd" integer,
	"reminders_sent" integer DEFAULT 0 NOT NULL,
	"sent_at" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	CONSTRAINT "referrals_token_unique" UNIQUE("token")
);

CREATE TABLE "student_documents" (
	"id" text PRIMARY KEY NOT NULL,
	"plan_id" text NOT NULL,
	"application_id" text,
	"type" text DEFAULT 'passport' NOT NULL,
	"storage_path" text NOT NULL,
	"status" text NOT NULL,
	"checks" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" text NOT NULL
);

ALTER TABLE "flight_schools" ADD COLUMN "contact_email" text;
-- Private bucket for passport images (never public; the app reads it
-- with the service role key and shows admins 2-minute signed links).
INSERT INTO storage.buckets (id, name, public) VALUES ('passports', 'passports', false) ON CONFLICT (id) DO NOTHING;

-- Digital signatures: student representation agreement + school referral agreement
ALTER TABLE "pilot_plans" ADD COLUMN "student_signed_at" text;
ALTER TABLE "pilot_plans" ADD COLUMN "student_signed_name" text;
ALTER TABLE "pilot_plans" ADD COLUMN "student_signed_relation" text;
ALTER TABLE "pilot_plans" ADD COLUMN "student_signed_ip" text;
ALTER TABLE "pilot_plans" ADD COLUMN "student_signature_png" text;
ALTER TABLE "pilot_plans" ADD COLUMN "student_agreement_hash" text;
ALTER TABLE "referrals" ADD COLUMN "signer_role" text;
ALTER TABLE "referrals" ADD COLUMN "signer_email" text;
ALTER TABLE "referrals" ADD COLUMN "signature_png" text;
ALTER TABLE "referrals" ADD COLUMN "agreement_hash" text;
-- Nino: school operations (AI school finder, demand signals, reports, campaigns)
ALTER TABLE flight_schools ADD COLUMN IF NOT EXISTS phone text;
ALTER TABLE flight_schools ADD COLUMN IF NOT EXISTS contact_name text;
ALTER TABLE flight_schools ADD COLUMN IF NOT EXISTS ai_findings jsonb;
ALTER TABLE flight_schools ADD COLUMN IF NOT EXISTS info_checked_at text;
ALTER TABLE flight_schools ADD COLUMN IF NOT EXISTS portal_token text;
ALTER TABLE flight_schools ADD COLUMN IF NOT EXISTS email_opt_out boolean NOT NULL DEFAULT false;
CREATE TABLE IF NOT EXISTS school_signals (
  id text PRIMARY KEY, school_slug text NOT NULL, kind text NOT NULL, plan_id text,
  verified boolean NOT NULL DEFAULT false, country text, created_at text NOT NULL
);
CREATE INDEX IF NOT EXISTS school_signals_slug_created ON school_signals (school_slug, created_at);
CREATE TABLE IF NOT EXISTS school_emails (
  id text PRIMARY KEY, school_slug text NOT NULL, kind text NOT NULL, period text NOT NULL,
  subject text NOT NULL, to_email text NOT NULL, status text NOT NULL, error text, created_at text NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS school_emails_once ON school_emails (school_slug, kind, period);
CREATE TABLE IF NOT EXISTS school_campaigns (
  id text PRIMARY KEY, template text NOT NULL, subject text NOT NULL, body text NOT NULL,
  sent_count integer NOT NULL DEFAULT 0, created_at text NOT NULL
);

CREATE TABLE IF NOT EXISTS partner_requests (
  id text PRIMARY KEY, school_name text NOT NULL, contact_name text NOT NULL, role text, email text NOT NULL,
  phone text, city text, website text, message text, status text NOT NULL DEFAULT 'new', created_at text NOT NULL
);

ALTER TABLE pilot_plans ADD COLUMN IF NOT EXISTS send_commitment jsonb;
ALTER TABLE pilot_plans ADD COLUMN IF NOT EXISTS support_status text NOT NULL DEFAULT 'active';
ALTER TABLE pilot_plans ADD COLUMN IF NOT EXISTS support_note text;

CREATE TABLE IF NOT EXISTS invoices (
  id text PRIMARY KEY, number text NOT NULL UNIQUE, referral_id text NOT NULL UNIQUE, school_id text NOT NULL, plan_id text NOT NULL,
  student_name text NOT NULL, reference_code text, first_tuition_usd integer NOT NULL, commission_pct real NOT NULL, amount_usd integer NOT NULL,
  status text NOT NULL DEFAULT 'sent', issued_at text NOT NULL, due_at text NOT NULL, paid_at text,
  reminders_sent integer NOT NULL DEFAULT 0, last_reminder_at text, to_email text
);
CREATE TABLE IF NOT EXISTS plan_files (
  id text PRIMARY KEY, plan_id text NOT NULL, kind text NOT NULL, storage_path text NOT NULL, file_name text NOT NULL,
  status text NOT NULL DEFAULT 'received', note text, created_at text NOT NULL
);
CREATE TABLE IF NOT EXISTS visits (id text PRIMARY KEY, landing text, country text, source text, lang text, created_at text NOT NULL);
CREATE INDEX IF NOT EXISTS visits_created ON visits (created_at);
ALTER TABLE pilot_plans ADD COLUMN IF NOT EXISTS invite_code text;
ALTER TABLE pilot_plans ADD COLUMN IF NOT EXISTS referred_by text;
ALTER TABLE pilot_plans ADD COLUMN IF NOT EXISTS reward_status text;
ALTER TABLE pilot_plans ADD COLUMN IF NOT EXISTS after_acceptance jsonb;

ALTER TABLE flight_schools ADD COLUMN IF NOT EXISTS offer_eligible boolean NOT NULL DEFAULT false;
