ALTER TABLE "pilot_plans" ADD COLUMN "student_signed_at" text;--> statement-breakpoint
ALTER TABLE "pilot_plans" ADD COLUMN "student_signed_name" text;--> statement-breakpoint
ALTER TABLE "pilot_plans" ADD COLUMN "student_signed_relation" text;--> statement-breakpoint
ALTER TABLE "pilot_plans" ADD COLUMN "student_signed_ip" text;--> statement-breakpoint
ALTER TABLE "pilot_plans" ADD COLUMN "student_signature_png" text;--> statement-breakpoint
ALTER TABLE "pilot_plans" ADD COLUMN "student_agreement_hash" text;--> statement-breakpoint
ALTER TABLE "referrals" ADD COLUMN "signer_role" text;--> statement-breakpoint
ALTER TABLE "referrals" ADD COLUMN "signer_email" text;--> statement-breakpoint
ALTER TABLE "referrals" ADD COLUMN "signature_png" text;--> statement-breakpoint
ALTER TABLE "referrals" ADD COLUMN "agreement_hash" text;