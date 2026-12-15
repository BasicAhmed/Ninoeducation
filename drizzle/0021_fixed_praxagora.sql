CREATE TABLE "partner_requests" (
	"id" text PRIMARY KEY NOT NULL,
	"school_name" text NOT NULL,
	"contact_name" text NOT NULL,
	"role" text,
	"email" text NOT NULL,
	"phone" text,
	"city" text,
	"website" text,
	"message" text,
	"status" text DEFAULT 'new' NOT NULL,
	"created_at" text NOT NULL
);
