import { pgTable, text, integer, real, boolean, jsonb, index, uniqueIndex } from "drizzle-orm/pg-core";

export const flightSchools = pgTable("flight_schools", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  nameAr: text("name_ar").notNull(),
  nameEn: text("name_en").notNull(),
  province: text("province").notNull(),
  city: text("city").notNull(),
  airportName: text("airport_name").notNull(),
  airportCode: text("airport_code").notNull(),
  descriptionAr: text("description_ar").notNull(),
  shortDescriptionAr: text("short_description_ar").notNull(),
  licenses: text("licenses").notNull(), // comma-separated: PPL,CPL,IR,ME,ATPL_THEORY
  trainingType: text("training_type").notNull(), // integrated | modular | both
  priceMinUsd: integer("price_min_usd").notNull(),
  priceMaxUsd: integer("price_max_usd").notNull(),
  durationMonthsMin: integer("duration_months_min").notNull(),
  durationMonthsMax: integer("duration_months_max").notNull(),
  acceptsInternational: boolean("accepts_international").notNull().default(true),
  hasAccommodation: boolean("has_accommodation").notNull().default(false),
  aircraftFleet: text("aircraft_fleet").notNull(), // comma-separated
  rating: real("rating").notNull().default(4.5),
  ninoRanking: integer("nino_ranking").notNull().default(0),
  websiteUrl: text("website_url"),
  heroImageUrl: text("hero_image_url"),
  status: text("status").notNull().default("draft"), // draft | published
  lastPricingUpdate: text("last_pricing_update").notNull(),
  nextIntakeDate: text("next_intake_date"), // optional — only shown if the school confirms a real date
  seatsAvailable: integer("seats_available"), // optional — only shown if the school confirms a real count
  contactEmail: text("contact_email"), // admissions inbox that receives Nino referrals; referrals are skipped for schools without one
  phone: text("phone"),
  contactName: text("contact_name"),
  // AI school-info finder: what it found, from where, and when.
  aiFindings: jsonb("ai_findings"),
  infoCheckedAt: text("info_checked_at"),
  // School self-service link (/s/[token]) for reports and updating their info.
  portalToken: text("portal_token"),
  emailOptOut: boolean("email_opt_out").notNull().default(false),
  // Part of the Egypt offer (first month's accommodation free).
  offerEligible: boolean("offer_eligible").notNull().default(false),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const accommodations = pgTable("accommodations", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  nameAr: text("name_ar").notNull(),
  city: text("city").notNull(),
  province: text("province").notNull(),
  descriptionAr: text("description_ar").notNull(),
  priceMinUsd: integer("price_min_usd").notNull(),
  priceMaxUsd: integer("price_max_usd").notNull(),
  roomType: text("room_type").notNull(), // private | shared | studio
  furnished: boolean("furnished").notNull().default(true),
  distanceToAirport: text("distance_to_airport"),
  wifi: boolean("wifi").notNull().default(true),
  imageUrls: text("image_urls"), // comma-separated gallery image URLs, first is the cover
  status: text("status").notNull().default("draft"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const applications = pgTable("applications", {
  id: text("id").primaryKey(),
  fullName: text("full_name").notNull(),
  nationality: text("nationality").notNull(),
  phone: text("phone").notNull(),
  whatsapp: text("whatsapp"),
  email: text("email").notNull(),
  currentLicense: text("current_license"),
  desiredLicense: text("desired_license").notNull(),
  estimatedBudget: text("estimated_budget"),
  preferredStart: text("preferred_start"),
  notes: text("notes"),
  status: text("status").notNull().default("new"),
  flightSchoolId: text("flight_school_id"),
  accommodationId: text("accommodation_id"), // assigned by admin from the real accommodations list
  referenceCode: text("reference_code").unique(), // e.g. NE26-4821 — the applicant's trackable "flight number". Nullable so this migrates safely onto existing rows; every new insert always sets it.
  currentResidence: text("current_residence"), // city/country they currently live in — distinct from nationality
  englishLevel: text("english_level"), // beginner | intermediate | good | fluent
  fundingSource: text("funding_source"), // personal_savings | family_support | loan | undecided
  accommodationBudgetOk: text("accommodation_budget_ok"), // yes | no | unsure — does their budget also cover accommodation
  medicalConcern: text("medical_concern"), // no | unsure | yes — self-reported flag for aviation medical fitness, not details
  applicantType: text("applicant_type"), // student | parent — who is filling out the form
  ageGroup: text("age_group"), // under_18 | 18_24 | 25_34 | 35_plus
  educationStatus: text("education_status"), // high_school_student | high_school_grad | university_student | university_grad
  preferredLang: text("preferred_lang"), // ar | en — the language they filled out the apply form in, so status-update emails match
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

// Audit trail per application — every status change, school/accommodation
// assignment, and creation gets a row here. This is the foundation for
// future automation (e.g. an automated email triggered when status
// changes to "accepted"), not just a display feature: anything that
// wants to react to application changes can read from this table
// instead of polling for diffs.
export const applicationEvents = pgTable("application_events", {
  id: text("id").primaryKey(),
  applicationId: text("application_id")
    .notNull()
    .references(() => applications.id, { onDelete: "cascade" }),
  type: text("type").notNull(), // created | status_change | school_assigned | accommodation_assigned
  message: text("message").notNull(),
  createdAt: text("created_at").notNull(),
});

// Captures an in-progress apply-wizard session once the visitor has
// given us enough to act on (contact info), before they necessarily
// finish. This is deliberately a separate table from `applications`
// rather than relaxing that table's NOT NULL constraints — a draft
// is a fundamentally different kind of record (transient, partial,
// pre-conversion) and shouldn't weaken the integrity guarantees the
// admin panel relies on for real submitted applications. One row per
// email (upserted as the wizard progresses); deleted the moment the
// visitor actually completes submitApplication, so this table always
// represents "currently abandoned, not yet submitted" — no separate
// converted/abandoned flag needed.
export const applicationDrafts = pgTable("application_drafts", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  fullName: text("full_name"),
  nationality: text("nationality"),
  phone: text("phone"),
  whatsapp: text("whatsapp"),
  desiredLicense: text("desired_license"),
  estimatedBudget: text("estimated_budget"),
  lastStep: integer("last_step").notNull(), // wizard step index reached, for admin context ("got to step 4 of 7")
  preferredLang: text("preferred_lang"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

// Magic-link tokens for the student dashboard's passwordless login.
// A token is single-use (usedAt gets set on consumption) and
// short-lived (expiresAt) — the dashboard itself only ever trusts the
// signed session cookie set after a token is verified, never the
// token itself past that point.
export const loginTokens = pgTable("login_tokens", {
  id: text("id").primaryKey(),
  email: text("email").notNull(),
  token: text("token").notNull().unique(),
  expiresAt: text("expires_at").notNull(),
  usedAt: text("used_at"),
  createdAt: text("created_at").notNull(),
});

// Real student testimonials — video-first where possible, since a
// short video from a real student in their own words is far harder
// to dismiss as marketing copy than a text quote, and is the single
// biggest visible gap found when reviewing what comparable
// international-student aviation platforms do well. videoUrl holds a
// plain YouTube watch/share link (not an embed URL) — the display
// component derives the embed and thumbnail from it.
export const testimonials = pgTable("testimonials", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  origin: text("origin").notNull(), // e.g. "الرياض، السعودية"
  quote: text("quote"), // nullable — a video testimonial may stand alone without a written quote
  videoUrl: text("video_url"), // nullable — a plain YouTube link; null means text-only
  displayOrder: integer("display_order").notNull().default(0),
  status: text("status").notNull().default("draft"), // draft | published
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

// Per-country South African student visa procedure info, entered and
// verified by Ahmed's team — deliberately NOT populated with
// AI-guessed embassy emails/addresses, since a wrong one could cause
// a student to miss an appointment or send documents to the wrong
// place. lastVerifiedAt exists so admin (and future-admin) can see at
// a glance how stale a country's info might be, since embassy
// procedures and VFS arrangements do change over time.
export const visaCountries = pgTable("visa_countries", {
  id: text("id").primaryKey(),
  countryNameAr: text("country_name_ar").notNull(),
  countryNameEn: text("country_name_en").notNull(),
  // ISO 3166-1 alpha-2 code (e.g. "QA" for Qatar) — matches the
  // x-vercel-ip-country header Vercel sets automatically on every
  // request, which is what lets the student's country be detected
  // without asking them to pick it manually. Nullable so existing
  // rows aren't broken by the migration; auto-detection just can't
  // match a row that doesn't have one yet.
  countryCode: text("country_code"),
  // How this country's applicants actually reach SA visa processing —
  // exactly one of these three paths applies:
  hasEmbassy: boolean("has_embassy").notNull().default(false),
  embassyName: text("embassy_name"),
  embassyEmail: text("embassy_email"),
  embassyAddress: text("embassy_address"),
  embassyMapsUrl: text("embassy_maps_url"),
  usesVfs: boolean("uses_vfs").notNull().default(false),
  vfsWebsite: text("vfs_website"),
  vfsAddress: text("vfs_address"),
  vfsMapsUrl: text("vfs_maps_url"),
  // Neither of the above — applicants from this country must apply
  // through a named neighboring country instead.
  noDirectOption: boolean("no_direct_option").notNull().default(false),
  alternativeCountryNote: text("alternative_country_note"),
  additionalDocumentsNote: text("additional_documents_note"),
  status: text("status").notNull().default("draft"), // draft | published
  lastVerifiedAt: text("last_verified_at").notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

// A student's progress through the visa checkpoint flow — one row
// per student email (matches the dashboard's own passwordless-login
// identity), not tied to a specific application, since a student
// might revisit this after re-logging in.
export const visaProgress = pgTable("visa_progress", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  countryId: text("country_id"), // references visaCountries.id, nullable until chosen
  step1AppointmentBooked: boolean("step1_appointment_booked").notNull().default(false),
  step2LocationConfirmed: boolean("step2_location_confirmed").notNull().default(false),
  documentsChecked: text("documents_checked").notNull().default("[]"), // JSON array of document ids
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

// A request for a consultation call — deliberately a "request a time"
// form rather than a full self-serve calendar (no availability/
// conflict system to keep in sync), matching how every other
// human-touchpoint on this site already works: the visitor proposes
// a time, Ahmed's team confirms it personally via WhatsApp/email,
// same as the existing abandoned-application follow-up pattern.
// referenceCode/applicationId let a booking made by an existing
// applicant show their application context directly in admin,
// instead of admin needing to search for it separately.
export const consultationBookings = pgTable("consultation_bookings", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  whatsapp: text("whatsapp").notNull(),
  referenceCode: text("reference_code"), // the "flight number" as typed by the visitor, nullable — not everyone has applied yet
  applicationId: text("application_id"), // resolved match against applications.id by reference code or email, nullable
  preferredDate: text("preferred_date").notNull(),
  preferredTime: text("preferred_time").notNull(), // e.g. "morning" | "afternoon" | "evening"
  topic: text("topic"), // nullable — what they want to talk about
  status: text("status").notNull().default("pending"), // pending | confirmed | completed | cancelled
  adminNotes: text("admin_notes"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const socialPosts = pgTable("social_posts", {
  id: text("id").primaryKey(),
  imageUrl: text("image_url").notNull(),
  caption: text("caption").notNull(),
  permalink: text("permalink").notNull(), // link to the actual Instagram post
  likes: integer("likes"),
  displayOrder: integer("display_order").notNull().default(0),
  status: text("status").notNull().default("draft"), // draft | published
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

// ---------------------------------------------------------------
// Nino AI enrolment system
// ---------------------------------------------------------------

// One chat with the AI advisor. `messages` is the raw conversation in
// the Claude API's format (so it can be replayed to the model as-is);
// `profile` is what the advisor has learned about the student so far,
// and `score` is the readiness score computed from it.
export const advisorSessions = pgTable("advisor_sessions", {
  id: text("id").primaryKey(),
  lang: text("lang").notNull().default("ar"),
  messages: jsonb("messages").notNull().default([]),
  profile: jsonb("profile").notNull().default({}),
  score: integer("score").notNull().default(0),
  tier: text("tier").notNull().default("cold"), // hot | warm | cold
  messageCount: integer("message_count").notNull().default(0),
  applicationId: text("application_id"),
  planId: text("plan_id"),
  ipHash: text("ip_hash"),
  sourcePage: text("source_page"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

// The personalised Pilot Plan the advisor builds. `id` is a long random
// token: the plan link is the student's (and their parents') access to
// it, so it must not be guessable.
export const pilotPlans = pgTable("pilot_plans", {
  id: text("id").primaryKey(),
  sessionId: text("session_id"),
  applicationId: text("application_id"),
  lang: text("lang").notNull().default("ar"),
  studentName: text("student_name").notNull(),
  profile: jsonb("profile").notNull().default({}),
  schools: jsonb("schools").notNull().default([]), // [{ slug, reason }]
  summary: text("summary"),
  nextSteps: jsonb("next_steps").notNull().default([]),
  // The student's (or parent's) signed representation agreement.
  studentSignedAt: text("student_signed_at"),
  studentSignedName: text("student_signed_name"),
  studentSignedRelation: text("student_signed_relation"), // student | parent
  studentSignedIp: text("student_signed_ip"),
  studentSignaturePng: text("student_signature_png"),
  studentAgreementHash: text("student_agreement_hash"),
  welcomeSentAt: text("welcome_sent_at"),
  remindersSent: integer("reminders_sent").notNull().default(0),
  // Seriousness declaration made when sending to schools (see lib/advisor/serious.ts).
  sendCommitment: jsonb("send_commitment"),
  // active | suspended: the team can stop supporting a student who wastes schools' time.
  supportStatus: text("support_status").notNull().default("active"),
  supportNote: text("support_note"),
  // Student referral programme: this plan's own invite code, who invited
  // them (plan id), and the reward status owed to the inviter.
  inviteCode: text("invite_code"),
  referredBy: text("referred_by"),
  rewardStatus: text("reward_status"), // null | pending | payable | paid
  // After a school accepts: deposit and arrival details.
  afterAcceptance: jsonb("after_acceptance"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

// Uploaded identity documents. The image itself lives in the private
// "passports" storage bucket; only the checks and the few fields
// needed for matching are kept here.
export const studentDocuments = pgTable("student_documents", {
  id: text("id").primaryKey(),
  planId: text("plan_id").notNull(),
  applicationId: text("application_id"),
  type: text("type").notNull().default("passport"),
  storagePath: text("storage_path").notNull(),
  status: text("status").notNull(), // verified | review | rejected
  checks: jsonb("checks").notNull().default({}),
  createdAt: text("created_at").notNull(),
});

// A student profile sent to a school. `token` is the school's private
// link to respond. Contact details stay hidden until the school
// accepts the commission terms on that page, and the acceptance is
// recorded with a timestamp, IP and name as evidence of the referral.
export const referrals = pgTable("referrals", {
  id: text("id").primaryKey(),
  token: text("token").notNull().unique(),
  planId: text("plan_id").notNull(),
  applicationId: text("application_id"),
  schoolId: text("school_id").notNull(),
  referenceCode: text("reference_code"),
  commissionPct: real("commission_pct").notNull(),
  commissionBreakdown: jsonb("commission_breakdown").notNull().default([]),
  status: text("status").notNull().default("sent"), // sent | viewed | interested | needs_info | declined | enrolled | paid | invoiced
  schoolNote: text("school_note"),
  termsAcceptedAt: text("terms_accepted_at"),
  termsAcceptedBy: text("terms_accepted_by"),
  termsAcceptedIp: text("terms_accepted_ip"),
  // Digital signature on the referral agreement: drawn signature (PNG
  // data URL), signer details, and a SHA-256 fingerprint of exactly
  // what was signed so the signed PDF can be proven unaltered later.
  signerRole: text("signer_role"),
  signerEmail: text("signer_email"),
  signaturePng: text("signature_png"),
  agreementHash: text("agreement_hash"),
  viewedAt: text("viewed_at"),
  firstTuitionUsd: integer("first_tuition_usd"),
  commissionUsd: integer("commission_usd"),
  remindersSent: integer("reminders_sent").notNull().default(0),
  sentAt: text("sent_at").notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

// Demand signals per school: every time a student sees, gets matched
// with, shortlists or is referred to a school. Powers the schools'
// monthly reports and campaign numbers.
export const schoolSignals = pgTable(
  "school_signals",
  {
    id: text("id").primaryKey(),
    schoolSlug: text("school_slug").notNull(),
    kind: text("kind").notNull(), // profile_view | matched | in_plan | referral_sent | referral_viewed | enrolled
    planId: text("plan_id"),
    verified: boolean("verified").notNull().default(false), // passport-verified student
    country: text("country"),
    createdAt: text("created_at").notNull(),
  },
  (t) => [index("school_signals_slug_created").on(t.schoolSlug, t.createdAt)],
);

// Every automated or campaign email sent to a school. The unique key
// stops the same report or campaign going twice.
export const schoolEmails = pgTable(
  "school_emails",
  {
    id: text("id").primaryKey(),
    schoolSlug: text("school_slug").notNull(),
    kind: text("kind").notNull(), // monthly_report | info_request | campaign
    period: text("period").notNull(), // e.g. 2026-11, or a campaign id
    subject: text("subject").notNull(),
    toEmail: text("to_email").notNull(),
    status: text("status").notNull(), // sent | failed
    error: text("error"),
    createdAt: text("created_at").notNull(),
  },
  (t) => [uniqueIndex("school_emails_once").on(t.schoolSlug, t.kind, t.period)],
);

// Campaigns written in the admin and sent to all schools.
export const schoolCampaigns = pgTable("school_campaigns", {
  id: text("id").primaryKey(),
  template: text("template").notNull(), // demand | info_update | custom
  subject: text("subject").notNull(),
  body: text("body").notNull(),
  sentCount: integer("sent_count").notNull().default(0),
  createdAt: text("created_at").notNull(),
});

// Flight schools asking to join Nino (from /for-schools).
export const partnerRequests = pgTable("partner_requests", {
  id: text("id").primaryKey(),
  schoolName: text("school_name").notNull(),
  contactName: text("contact_name").notNull(),
  role: text("role"),
  email: text("email").notNull(),
  phone: text("phone"),
  city: text("city"),
  website: text("website"),
  message: text("message"),
  status: text("status").notNull().default("new"), // new | contacted | onboarded | declined
  createdAt: text("created_at").notNull(),
});

// Commission invoices to schools (one per enrolled referral).
export const invoices = pgTable("invoices", {
  id: text("id").primaryKey(),
  number: text("number").notNull().unique(), // NINO-INV-2026-0001
  referralId: text("referral_id").notNull().unique(),
  schoolId: text("school_id").notNull(),
  planId: text("plan_id").notNull(),
  studentName: text("student_name").notNull(),
  referenceCode: text("reference_code"),
  firstTuitionUsd: integer("first_tuition_usd").notNull(),
  commissionPct: real("commission_pct").notNull(),
  amountUsd: integer("amount_usd").notNull(),
  status: text("status").notNull().default("sent"), // sent | paid | void
  issuedAt: text("issued_at").notNull(),
  dueAt: text("due_at").notNull(),
  paidAt: text("paid_at"),
  remindersSent: integer("reminders_sent").notNull().default(0),
  lastReminderAt: text("last_reminder_at"),
  toEmail: text("to_email"),
});

// Documents a student uploads after a school accepts them (offer letter,
// proof of funds, deposit receipt…). Private storage, admin-reviewed.
export const planFiles = pgTable("plan_files", {
  id: text("id").primaryKey(),
  planId: text("plan_id").notNull(),
  kind: text("kind").notNull(),
  storagePath: text("storage_path").notNull(),
  fileName: text("file_name").notNull(),
  status: text("status").notNull().default("received"), // received | accepted | rejected
  note: text("note"),
  createdAt: text("created_at").notNull(),
});

// Site visits (one per browser session), the top of the admin funnel.
export const visits = pgTable(
  "visits",
  {
    id: text("id").primaryKey(),
    landing: text("landing"),
    country: text("country"),
    source: text("source"),
    lang: text("lang"),
    createdAt: text("created_at").notNull(),
  },
  (t) => [index("visits_created").on(t.createdAt)],
);
