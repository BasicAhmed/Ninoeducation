import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { flightSchools } from "@/db/schema";
import { resubscribeSchool, unsubscribeSchool } from "@/lib/school-ops/portal-actions";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false }, title: "Email preferences — Nino Education" };

export default async function Unsubscribe({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{16,40}$/.test(token)) notFound();
  const [school] = await db.select().from(flightSchools).where(eq(flightSchools.portalToken, token)).limit(1);
  if (!school) notFound();
  const off = school.emailOptOut;
  return (
    <main className="flex min-h-screen items-center justify-center bg-nino-cream px-5" dir="ltr" lang="en">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 text-center">
        <h1 className="font-display text-2xl">{school.nameEn || school.nameAr}</h1>
        <p className="mt-3 text-sm text-nino-ink/70">
          {off
            ? "You won't receive monthly reports or news from Nino. Student referrals will still reach you."
            : "Stop monthly demand reports and news from Nino? Student referrals will still reach you."}
        </p>
        <form action={off ? resubscribeSchool.bind(null, token) : unsubscribeSchool.bind(null, token)} className="mt-5">
          <button className="rounded-full bg-nino-ink px-6 py-3 text-sm font-medium text-white">{off ? "Subscribe again" : "Unsubscribe"}</button>
        </form>
        <a href={`/s/${token}`} className="mt-4 block text-sm text-nino-orange">
          Back to your dashboard
        </a>
      </div>
    </main>
  );
}
