import { CITIES } from "@/lib/landing-data";
import { getPublishedSchools } from "@/lib/schools";
import { libraryNames, photoUrl } from "@/lib/pdf/photos";
import { PhotoUploader } from "@/components/admin/PhotoUploader";
import { PhotoDelete } from "@/components/admin/PhotoDelete";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export default async function PhotosPage() {
  const [names, schools] = await Promise.all([libraryNames().catch(() => []), getPublishedSchools()]);
  return (
    <div>
      <h1 className="font-display text-3xl">صور الخطط والاتفاقيات</h1>
      <p className="mt-1 text-sm text-nino-ink/60">
        صور حقيقية من جنوب أفريقيا تظهر في خطة الطيار والاتفاقيات. صوّرها بنفسك في المطارات والمدارس، أو اطلب صور المدارس بإذنها. تُصغّر تلقائيًا.
      </p>
      <div className="mt-6">
        <PhotoUploader cities={CITIES.map((c) => ({ slug: c.slug, name: c.name.ar }))} schools={schools.map((s) => ({ slug: s.slug, name: s.nameAr }))} />
      </div>
      <p className="mt-6 text-sm text-nino-ink/60">{names.length} صورة</p>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {names.map((n) => (
          <div key={n} className="relative overflow-hidden rounded-xl bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photoUrl(n) ?? ""} alt="" className="aspect-[4/3] w-full object-cover" loading="lazy" />
            <p className="truncate px-2 py-1 text-xs text-nino-ink/60" dir="ltr">
              {n.replace(/-[a-z0-9]+\.jpg$/, "")}
            </p>
            <PhotoDelete name={n} />
          </div>
        ))}
      </div>
    </div>
  );
}
