ALTER TABLE "pilot_plans" ADD COLUMN "send_commitment" jsonb;--> statement-breakpoint
ALTER TABLE "pilot_plans" ADD COLUMN "support_status" text DEFAULT 'active' NOT NULL;--> statement-breakpoint
ALTER TABLE "pilot_plans" ADD COLUMN "support_note" text;