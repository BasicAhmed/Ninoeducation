CREATE TABLE "invoices" (
	"id" text PRIMARY KEY NOT NULL,
	"number" text NOT NULL,
	"referral_id" text NOT NULL,
	"school_id" text NOT NULL,
	"plan_id" text NOT NULL,
	"student_name" text NOT NULL,
	"reference_code" text,
	"first_tuition_usd" integer NOT NULL,
	"commission_pct" real NOT NULL,
	"amount_usd" integer NOT NULL,
	"status" text DEFAULT 'sent' NOT NULL,
	"issued_at" text NOT NULL,
	"due_at" text NOT NULL,
	"paid_at" text,
	"reminders_sent" integer DEFAULT 0 NOT NULL,
	"last_reminder_at" text,
	"to_email" text,
	CONSTRAINT "invoices_number_unique" UNIQUE("number"),
	CONSTRAINT "invoices_referral_id_unique" UNIQUE("referral_id")
);
--> statement-breakpoint
CREATE TABLE "plan_files" (
	"id" text PRIMARY KEY NOT NULL,
	"plan_id" text NOT NULL,
	"kind" text NOT NULL,
	"storage_path" text NOT NULL,
	"file_name" text NOT NULL,
	"status" text DEFAULT 'received' NOT NULL,
	"note" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "visits" (
	"id" text PRIMARY KEY NOT NULL,
	"landing" text,
	"country" text,
	"source" text,
	"lang" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "pilot_plans" ADD COLUMN "invite_code" text;--> statement-breakpoint
ALTER TABLE "pilot_plans" ADD COLUMN "referred_by" text;--> statement-breakpoint
ALTER TABLE "pilot_plans" ADD COLUMN "reward_status" text;--> statement-breakpoint
ALTER TABLE "pilot_plans" ADD COLUMN "after_acceptance" jsonb;--> statement-breakpoint
CREATE INDEX "visits_created" ON "visits" USING btree ("created_at");