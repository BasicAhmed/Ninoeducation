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
--> statement-breakpoint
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
--> statement-breakpoint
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
--> statement-breakpoint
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
--> statement-breakpoint
ALTER TABLE "flight_schools" ADD COLUMN "contact_email" text;