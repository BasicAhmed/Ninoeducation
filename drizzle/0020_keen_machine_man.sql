CREATE TABLE "school_campaigns" (
	"id" text PRIMARY KEY NOT NULL,
	"template" text NOT NULL,
	"subject" text NOT NULL,
	"body" text NOT NULL,
	"sent_count" integer DEFAULT 0 NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "school_emails" (
	"id" text PRIMARY KEY NOT NULL,
	"school_slug" text NOT NULL,
	"kind" text NOT NULL,
	"period" text NOT NULL,
	"subject" text NOT NULL,
	"to_email" text NOT NULL,
	"status" text NOT NULL,
	"error" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "school_signals" (
	"id" text PRIMARY KEY NOT NULL,
	"school_slug" text NOT NULL,
	"kind" text NOT NULL,
	"plan_id" text,
	"verified" boolean DEFAULT false NOT NULL,
	"country" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "flight_schools" ADD COLUMN "phone" text;--> statement-breakpoint
ALTER TABLE "flight_schools" ADD COLUMN "contact_name" text;--> statement-breakpoint
ALTER TABLE "flight_schools" ADD COLUMN "ai_findings" jsonb;--> statement-breakpoint
ALTER TABLE "flight_schools" ADD COLUMN "info_checked_at" text;--> statement-breakpoint
ALTER TABLE "flight_schools" ADD COLUMN "portal_token" text;--> statement-breakpoint
ALTER TABLE "flight_schools" ADD COLUMN "email_opt_out" boolean DEFAULT false NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "school_emails_once" ON "school_emails" USING btree ("school_slug","kind","period");--> statement-breakpoint
CREATE INDEX "school_signals_slug_created" ON "school_signals" USING btree ("school_slug","created_at");