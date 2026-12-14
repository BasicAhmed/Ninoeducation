// Data behind the city and nationality landing pages.
//
// Every page is built from facts specific to that city or country, so
// no two pages share the same body text. Only add a fact here if it is
// stable and checkable (an airport code, a regulator's name, a currency
// peg). Anything that moves (exchange rates for floating currencies,
// visa fees, airline routes) is left out or worded as "check".

import type { Lang } from "@/lib/i18n/dictionaries";

type T = Record<Lang, string>;

// ---------------------------------------------------------------
// Cities
// ---------------------------------------------------------------

export type City = {
  slug: string;
  name: T;
  province: T;
  /** Arabic city names as stored on school records that belong here. */
  matchAr: string[];
  airfields: T;
  altitude: T;
  weather: T;
  living: T;
  arrival: T;
};

export const CITIES: City[] = [
  {
    slug: "johannesburg",
    name: { ar: "جوهانسبرغ", en: "Johannesburg" },
    province: { ar: "غاوتنغ", en: "Gauteng" },
    matchAr: ["جوهانسبرغ", "جوهانسبورغ", "جيرمستون", "ميدراند", "لانسيريا", "كروغرسدورب", "سبرينغز", "فيرينيجينغ"],
    airfields: {
      ar: "أهم مطارات التدريب حول جوهانسبرغ: مطار راند (FAGM) في جيرمستون، مطار لانسيريا (FALA)، مطار جراند سنترال (FAGC) في ميدراند، ومطار كروغرسدورب. كثرة المطارات تعني خيارات أكثر من المدارس والأسعار في منطقة واحدة.",
      en: "The main training airfields around Johannesburg are Rand Airport (FAGM) in Germiston, Lanseria (FALA), Grand Central (FAGC) in Midrand, and Krugersdorp. Many airfields in one area means more schools and more price competition.",
    },
    altitude: {
      ar: "جوهانسبرغ على ارتفاع حوالي 5,500 قدم فوق سطح البحر. التدريب في الارتفاع العالي يعلمك أداء الطائرة في الهواء الخفيف، وهي خبرة مفيدة لاحقًا في أي مكان في العالم.",
      en: "Johannesburg sits at around 5,500 ft above sea level. Training at high altitude teaches you aircraft performance in thin air, a skill that carries over anywhere in the world.",
    },
    weather: {
      ar: "الشتاء (مايو إلى أغسطس) جاف وصافٍ تقريبًا كل يوم، وهو أفضل وقت للطيران. الصيف (أكتوبر إلى مارس) فيه عواصف رعدية بعد الظهر، فأغلب الطيران يتم صباحًا.",
      en: "Winter (May to August) is dry and clear almost every day, the best flying season. Summer (October to March) brings afternoon thunderstorms, so most flying happens in the morning.",
    },
    living: {
      ar: "أكبر مدينة في جنوب أفريقيا، فيها كل الخدمات، ومطاعم حلال ومساجد بسهولة، خصوصًا في مناطق مثل فوردسبرغ ومايفير.",
      en: "South Africa's largest city, with every service you need and easy access to halal food and mosques, especially around Fordsburg and Mayfair.",
    },
    arrival: {
      ar: "تصل عبر مطار أو آر تامبو الدولي (JNB)، أكبر مطار في أفريقيا، وأغلب المدارس على بعد 30 إلى 60 دقيقة منه.",
      en: "You arrive at O.R. Tambo International (JNB), Africa's busiest airport, and most schools are 30–60 minutes away.",
    },
  },
  {
    slug: "pretoria",
    name: { ar: "بريتوريا", en: "Pretoria" },
    province: { ar: "غاوتنغ", en: "Gauteng" },
    matchAr: ["بريتوريا", "بيتوريا", "سنتوريون", "بريتس"],
    airfields: {
      ar: "مطار وندربوم (FAWB) في شمال بريتوريا هو مركز التدريب الرئيسي في المدينة، ويضم عددًا كبيرًا من مدارس الطيران، إضافة لمطارات صغيرة حول بريتس.",
      en: "Wonderboom Airport (FAWB) in north Pretoria is the city's main training hub and home to many flight schools, with smaller airfields around Brits.",
    },
    altitude: {
      ar: "بريتوريا على ارتفاع حوالي 4,000 قدم، أقل من جوهانسبرغ لكنها ما زالت مرتفعة، فتتعلم حسابات الأداء في ظروف حقيقية.",
      en: "Pretoria sits at around 4,000 ft, lower than Johannesburg but still high enough that you learn real performance planning.",
    },
    weather: {
      ar: "طقس الهضبة العالية: شتاء جاف وصافٍ مثالي للطيران، وصيف دافئ فيه عواصف بعد الظهر. عدد أيام الطيران في السنة من الأعلى في البلد.",
      en: "Highveld weather: dry, clear winters ideal for flying and warm summers with afternoon storms. One of the highest counts of flyable days in the country.",
    },
    living: {
      ar: "العاصمة الإدارية، أهدأ وأرخص قليلًا من جوهانسبرغ، وفيها السفارات، وهذا يسهّل أي إجراء رسمي.",
      en: "The administrative capital: calmer and slightly cheaper than Johannesburg, and home to the embassies, which makes paperwork easier.",
    },
    arrival: {
      ar: "تصل عبر مطار أو آر تامبو (JNB)، وبريتوريا على بعد حوالي 45 إلى 60 دقيقة بالسيارة، أو بقطار جوترين.",
      en: "You arrive at O.R. Tambo (JNB). Pretoria is about 45–60 minutes by car, or by Gautrain.",
    },
  },
  {
    slug: "cape-town",
    name: { ar: "كيب تاون", en: "Cape Town" },
    province: { ar: "الكيب الغربية", en: "Western Cape" },
    matchAr: ["كيب تاون", "ستيلينبوش", "جورج", "موسل باي"],
    airfields: {
      ar: "التدريب في منطقة كيب تاون يتم من مطار ستيلينبوش (FASH) ومطارات قريبة، مع إمكانية التدريب قرب مطار كيب تاون الدولي (FACT) وتجربة مجال جوي مزدحم.",
      en: "Training around Cape Town runs from Stellenbosch (FASH) and nearby airfields, with exposure to the busy airspace around Cape Town International (FACT).",
    },
    altitude: {
      ar: "قريبة من مستوى سطح البحر، فأداء الطائرة أفضل، والتحدي الحقيقي هنا هو الرياح وليس الارتفاع.",
      en: "Close to sea level, so aircraft perform better. The real challenge here is wind, not altitude.",
    },
    weather: {
      ar: "مناخ متوسطي: الشتاء (يونيو إلى أغسطس) ممطر، والصيف جاف لكن فيه رياح جنوبية شرقية قوية. تتعلم الهبوط في رياح جانبية، وقد يتأخر التدريب أيامًا في الشتاء.",
      en: "Mediterranean climate: rainy winters (June to August) and dry summers with strong south-easterly wind. You learn crosswind landings, but winter can cost you flying days.",
    },
    living: {
      ar: "من أجمل مدن العالم، لكنها عادة أغلى في السكن من غاوتنغ. فيها جالية مسلمة كبيرة ومطاعم حلال كثيرة.",
      en: "One of the world's most beautiful cities, but usually pricier for housing than Gauteng. It has a large Muslim community and plenty of halal food.",
    },
    arrival: {
      ar: "تصل مباشرة لمطار كيب تاون الدولي (CPT)، أو عبر جوهانسبرغ برحلة داخلية مدتها ساعتان تقريبًا.",
      en: "You arrive at Cape Town International (CPT) directly, or via Johannesburg on a roughly two-hour domestic flight.",
    },
  },
  {
    slug: "eastern-cape",
    name: { ar: "الكيب الشرقية (بورت إليزابيث وبورت ألفريد)", en: "Eastern Cape (Gqeberha & Port Alfred)" },
    province: { ar: "الكيب الشرقية", en: "Eastern Cape" },
    matchAr: ["بورت إليزابيث", "غكيبيرها", "بورت ألفريد", "إيست لندن"],
    airfields: {
      ar: "أشهر مطارات التدريب: مطار بورت ألفريد (FAPA)، أحد أكبر مراكز تدريب الطيارين في البلد، ومطار تشيف داويد ستورمان الدولي (FAPE) في بورت إليزابيث (غكيبيرها).",
      en: "Key training airfields are Port Alfred (FAPA), one of the country's largest pilot training centres, and Chief Dawid Stuurman International (FAPE) in Gqeberha (Port Elizabeth).",
    },
    altitude: {
      ar: "ساحلية وعلى مستوى سطح البحر تقريبًا، فالطائرات تؤدي بشكل ممتاز، والرياح الساحلية تبني مهارتك.",
      en: "Coastal and near sea level, so aircraft perform well, and the coastal wind builds your handling skills.",
    },
    weather: {
      ar: "طقس معتدل على مدار السنة بدون موسم أمطار قوي، لكن المنطقة معروفة بالرياح.",
      en: "Mild weather year-round without a heavy rainy season, though the region is known for wind.",
    },
    living: {
      ar: "تكلفة المعيشة أقل من جوهانسبرغ وكيب تاون، والمدن أهدأ، فيقل التشتت وتركز على التدريب.",
      en: "Living costs are lower than Johannesburg or Cape Town and the towns are quieter, so there are fewer distractions from training.",
    },
    arrival: {
      ar: "تصل عبر جوهانسبرغ أو كيب تاون ثم رحلة داخلية إلى بورت إليزابيث (PLZ).",
      en: "You arrive via Johannesburg or Cape Town, then take a domestic flight to Gqeberha (PLZ).",
    },
  },
  {
    slug: "mpumalanga",
    name: { ar: "مبومالانغا (نيلسبرويت)", en: "Mpumalanga (Nelspruit)" },
    province: { ar: "مبومالانغا", en: "Mpumalanga" },
    matchAr: ["نيلسبرويت", "مبومبيلا"],
    airfields: {
      ar: "مطار كروجر مبومالانغا الدولي (FAKN) قرب نيلسبرويت (مبومبيلا)، ومطارات صغيرة في المنطقة، مع مجال جوي أهدأ من غاوتنغ.",
      en: "Kruger Mpumalanga International (FAKN) near Nelspruit (Mbombela) and smaller local airfields, with quieter airspace than Gauteng.",
    },
    altitude: {
      ar: "ارتفاع متوسط وتضاريس متنوعة بين الجبال والسهول، وهذا يعطيك خبرة ملاحة ممتازة.",
      en: "Moderate altitude and varied terrain between mountains and lowveld, which makes for excellent navigation training.",
    },
    weather: {
      ar: "مناخ شبه استوائي دافئ، صيف ممطر وشتاء جاف ودافئ مناسب للطيران.",
      en: "Warm subtropical climate: rainy summers and dry, mild winters that suit flying.",
    },
    living: {
      ar: "مدينة أصغر وأرخص، قريبة من حديقة كروجر الوطنية، ومناسبة لمن يفضّل الهدوء.",
      en: "A smaller, cheaper city near Kruger National Park, good for students who prefer a quiet base.",
    },
    arrival: {
      ar: "تصل عبر جوهانسبرغ، ثم رحلة داخلية قصيرة أو حوالي 4 ساعات بالسيارة.",
      en: "You arrive via Johannesburg, then a short domestic flight or about four hours by road.",
    },
  },
];

export function getCity(slug: string) {
  return CITIES.find((c) => c.slug === slug) ?? null;
}

// ---------------------------------------------------------------
// Nationalities
// ---------------------------------------------------------------

export type Nationality = {
  slug: string;
  country: T;
  /** "for Saudis" / "للسعوديين" */
  forPeople: T;
  /** Pegged currencies only. Floating currencies stay in USD. */
  peg?: { code: string; nameAr: string; perUsd: number };
  authority: T;
  airlines: T;
  route: T;
  salary?: T;
  arab: boolean;
};

export const NATIONALITIES: Nationality[] = [
  {
    slug: "saudi-arabia",
    country: { ar: "السعودية", en: "Saudi Arabia" },
    forPeople: { ar: "للسعوديين", en: "for Saudi Students" },
    peg: { code: "SAR", nameAr: "ريال", perUsd: 3.75 },
    authority: {
      ar: "الهيئة العامة للطيران المدني (GACA) هي الجهة التي تحوّل رخصتك الأجنبية إلى رخصة سعودية. رخصة SACAA معتمدة وفق ICAO، لكن التحويل يتطلب اختبارات ومتطلبات من GACA، فاسأل عنها قبل أن تبدأ.",
      en: "The General Authority of Civil Aviation (GACA) converts a foreign licence to a Saudi one. A SACAA licence meets ICAO standards, but conversion involves GACA exams and requirements, so check them before you start.",
    },
    airlines: {
      ar: "الخطوط السعودية، طيران ناس، طيران أديل، وطيران الرياض الجديدة التي تتوسع بسرعة وتحتاج طيارين.",
      en: "Saudia, flynas, flyadeal, and the fast-growing Riyadh Air, which is hiring pilots.",
    },
    route: {
      ar: "أغلب الرحلات من الرياض وجدة إلى جوهانسبرغ تكون بتوقف واحد عبر دبي أو الدوحة أو أديس أبابا.",
      en: "Most trips from Riyadh or Jeddah to Johannesburg have one stop via Dubai, Doha or Addis Ababa.",
    },
    salary: {
      ar: "حسب الأرقام المنشورة: الطيار المساعد في الخطوط السعودية بين 18,000 و30,000 ريال شهريًا، وفي طيران الرياض بين 60,000 و65,000 ريال. الكابتن في طيران الرياض بين 92,000 و120,000 ريال.",
      en: "Reported figures: Saudia first officers earn SAR 18,000–30,000 a month and Riyadh Air first officers SAR 60,000–65,000. Riyadh Air captains earn SAR 92,000–120,000.",
    },
    arab: true,
  },
  {
    slug: "uae",
    country: { ar: "الإمارات", en: "the UAE" },
    forPeople: { ar: "للإماراتيين والمقيمين في الإمارات", en: "for UAE Students" },
    peg: { code: "AED", nameAr: "درهم", perUsd: 3.6725 },
    authority: {
      ar: "الهيئة العامة للطيران المدني (GCAA) هي جهة تحويل الرخص الأجنبية في الإمارات. تحقق من متطلبات التحويل الحالية قبل التسجيل.",
      en: "The General Civil Aviation Authority (GCAA) handles foreign licence conversion in the UAE. Check its current conversion requirements before you enrol.",
    },
    airlines: {
      ar: "طيران الإمارات، الاتحاد، فلاي دبي، والعربية للطيران، ولكل منها برامج توظيف وبرامج Cadet.",
      en: "Emirates, Etihad, flydubai and Air Arabia, each with recruitment and cadet programmes.",
    },
    route: {
      ar: "طيران الإمارات تطير مباشرة من دبي إلى جوهانسبرغ وكيب تاون، والرحلة حوالي 8 ساعات.",
      en: "Emirates flies direct from Dubai to Johannesburg and Cape Town, about 8 hours.",
    },
    salary: {
      ar: "طيران الإمارات تنشر رسميًا: حوالي 32,100 درهم شهريًا للطيار المساعد و48,000 درهم للكابتن، معفاة من الضرائب.",
      en: "Emirates publishes about AED 32,100 a month for first officers and AED 48,000 for captains, tax-free.",
    },
    arab: true,
  },
  {
    slug: "egypt",
    country: { ar: "مصر", en: "Egypt" },
    forPeople: { ar: "للمصريين", en: "for Egyptian Students" },
    authority: {
      ar: "سلطة الطيران المدني المصري (ECAA) هي جهة اعتماد الرخص الأجنبية. كثير من الطلاب المصريين يتدربون في جنوب أفريقيا ثم يعملون في الخليج مباشرة، لذلك فكّر في البلد الذي ستعمل فيه قبل أن تختار.",
      en: "The Egyptian Civil Aviation Authority (ECAA) validates foreign licences. Many Egyptian students train in South Africa and then work in the Gulf, so decide where you want to work before you choose.",
    },
    airlines: {
      ar: "مصر للطيران، إير كايرو، ونايل إير، إضافة لشركات الخليج التي توظف طيارين مصريين بكثرة.",
      en: "EgyptAir, Air Cairo and Nile Air, plus the Gulf carriers that hire many Egyptian pilots.",
    },
    route: {
      ar: "مصر للطيران تشغّل رحلات من القاهرة إلى جوهانسبرغ، والرحلة حوالي 8 ساعات. تحقق من الجدول الحالي.",
      en: "EgyptAir operates Cairo to Johannesburg, about 8 hours. Check the current schedule.",
    },
    arab: true,
  },
  {
    slug: "jordan",
    country: { ar: "الأردن", en: "Jordan" },
    forPeople: { ar: "للأردنيين", en: "for Jordanian Students" },
    peg: { code: "JOD", nameAr: "دينار", perUsd: 0.709 },
    authority: {
      ar: "هيئة تنظيم الطيران المدني الأردني (CARC) هي جهة تحويل الرخص. تحقق منها من متطلبات التحويل قبل التسجيل.",
      en: "Jordan's Civil Aviation Regulatory Commission (CARC) handles licence conversion. Confirm its requirements before you enrol.",
    },
    airlines: {
      ar: "الملكية الأردنية وشركات الخليج.",
      en: "Royal Jordanian and the Gulf carriers.",
    },
    route: {
      ar: "من عمّان إلى جوهانسبرغ عادة بتوقف واحد عبر دبي أو الدوحة أو القاهرة أو أديس أبابا.",
      en: "Amman to Johannesburg usually has one stop via Dubai, Doha, Cairo or Addis Ababa.",
    },
    arab: true,
  },
  {
    slug: "kuwait",
    country: { ar: "الكويت", en: "Kuwait" },
    forPeople: { ar: "للكويتيين", en: "for Kuwaiti Students" },
    authority: {
      ar: "الإدارة العامة للطيران المدني (DGCA) في الكويت هي جهة اعتماد الرخص الأجنبية.",
      en: "Kuwait's Directorate General of Civil Aviation (DGCA) validates foreign licences.",
    },
    airlines: {
      ar: "الخطوط الجوية الكويتية وطيران الجزيرة، وشركات الخليج الأخرى.",
      en: "Kuwait Airways, Jazeera Airways and the wider Gulf carriers.",
    },
    route: {
      ar: "من الكويت إلى جوهانسبرغ بتوقف واحد عادة عبر دبي أو الدوحة.",
      en: "Kuwait to Johannesburg usually has one stop via Dubai or Doha.",
    },
    arab: true,
  },
  {
    slug: "qatar",
    country: { ar: "قطر", en: "Qatar" },
    forPeople: { ar: "للقطريين والمقيمين في قطر", en: "for Qatar Students" },
    peg: { code: "QAR", nameAr: "ريال قطري", perUsd: 3.64 },
    authority: {
      ar: "هيئة الطيران المدني القطرية (QCAA) هي جهة اعتماد الرخص الأجنبية.",
      en: "The Qatar Civil Aviation Authority (QCAA) validates foreign licences.",
    },
    airlines: {
      ar: "الخطوط الجوية القطرية، ولديها برنامج Cadet خاص.",
      en: "Qatar Airways, which runs its own cadet programme.",
    },
    route: {
      ar: "الخطوط القطرية تطير مباشرة من الدوحة إلى جوهانسبرغ وكيب تاون، حوالي 8 ساعات.",
      en: "Qatar Airways flies direct from Doha to Johannesburg and Cape Town, about 8 hours.",
    },
    arab: true,
  },
  {
    slug: "oman",
    country: { ar: "عُمان", en: "Oman" },
    forPeople: { ar: "للعمانيين", en: "for Omani Students" },
    peg: { code: "OMR", nameAr: "ريال عماني", perUsd: 0.3845 },
    authority: {
      ar: "هيئة الطيران المدني في سلطنة عمان (CAA) هي جهة اعتماد الرخص الأجنبية.",
      en: "Oman's Civil Aviation Authority (CAA) validates foreign licences.",
    },
    airlines: {
      ar: "الطيران العماني وطيران السلام.",
      en: "Oman Air and SalamAir.",
    },
    route: {
      ar: "من مسقط إلى جوهانسبرغ بتوقف واحد عادة عبر دبي أو الدوحة.",
      en: "Muscat to Johannesburg usually has one stop via Dubai or Doha.",
    },
    arab: true,
  },
  {
    slug: "bahrain",
    country: { ar: "البحرين", en: "Bahrain" },
    forPeople: { ar: "للبحرينيين", en: "for Bahraini Students" },
    peg: { code: "BHD", nameAr: "دينار بحريني", perUsd: 0.376 },
    authority: {
      ar: "شؤون الطيران المدني في البحرين هي جهة اعتماد الرخص الأجنبية.",
      en: "Bahrain's Civil Aviation Affairs validates foreign licences.",
    },
    airlines: {
      ar: "طيران الخليج وشركات الخليج الأخرى.",
      en: "Gulf Air and the wider Gulf carriers.",
    },
    route: {
      ar: "من البحرين إلى جوهانسبرغ بتوقف واحد عادة عبر دبي أو الدوحة.",
      en: "Bahrain to Johannesburg usually has one stop via Dubai or Doha.",
    },
    arab: true,
  },
  {
    slug: "iraq",
    country: { ar: "العراق", en: "Iraq" },
    forPeople: { ar: "للعراقيين", en: "for Iraqi Students" },
    authority: {
      ar: "سلطة الطيران المدني العراقي هي جهة اعتماد الرخص الأجنبية. تأكد من متطلباتها قبل التسجيل.",
      en: "The Iraqi Civil Aviation Authority validates foreign licences. Confirm its requirements before you enrol.",
    },
    airlines: {
      ar: "الخطوط الجوية العراقية وفلاي بغداد، وشركات الخليج.",
      en: "Iraqi Airways, Fly Baghdad and the Gulf carriers.",
    },
    route: {
      ar: "من بغداد أو أربيل إلى جوهانسبرغ بتوقف واحد أو أكثر، غالبًا عبر دبي أو الدوحة أو إسطنبول.",
      en: "Baghdad or Erbil to Johannesburg has one or more stops, often via Dubai, Doha or Istanbul.",
    },
    arab: true,
  },
  {
    slug: "libya",
    country: { ar: "ليبيا", en: "Libya" },
    forPeople: { ar: "لليبيين", en: "for Libyan Students" },
    authority: {
      ar: "مصلحة الطيران المدني الليبية هي جهة اعتماد الرخص الأجنبية.",
      en: "The Libyan Civil Aviation Authority validates foreign licences.",
    },
    airlines: {
      ar: "الخطوط الليبية والأفريقية للطيران، وشركات الخليج.",
      en: "Libyan Airlines, Afriqiyah Airways and the Gulf carriers.",
    },
    route: {
      ar: "من طرابلس أو بنغازي إلى جوهانسبرغ بتوقف أو أكثر، غالبًا عبر إسطنبول أو القاهرة.",
      en: "Tripoli or Benghazi to Johannesburg has one or more stops, often via Istanbul or Cairo.",
    },
    arab: true,
  },
  {
    slug: "sudan",
    country: { ar: "السودان", en: "Sudan" },
    forPeople: { ar: "للسودانيين", en: "for Sudanese Students" },
    authority: {
      ar: "سلطة الطيران المدني السودانية هي جهة اعتماد الرخص الأجنبية. كثير من الطيارين السودانيين يعملون لاحقًا في الخليج، فخطط لبلد العمل مبكرًا.",
      en: "The Sudan Civil Aviation Authority validates foreign licences. Many Sudanese pilots go on to work in the Gulf, so plan for your target country early.",
    },
    airlines: {
      ar: "شركات الخليج والشركات الأفريقية الإقليمية هي الوجهة الأكثر شيوعًا.",
      en: "Gulf carriers and regional African airlines are the most common destinations.",
    },
    route: {
      ar: "إلى جوهانسبرغ عادة عبر أديس أبابا أو القاهرة أو دبي.",
      en: "To Johannesburg usually via Addis Ababa, Cairo or Dubai.",
    },
    arab: true,
  },
  {
    slug: "india",
    country: { ar: "الهند", en: "India" },
    forPeople: { ar: "للطلاب الهنود", en: "for Indian Students" },
    authority: {
      ar: "المديرية العامة للطيران المدني (DGCA) هي جهة تحويل الرخص في الهند. التحويل يتطلب اجتياز اختبارات DGCA، وكثير من الطلاب يدرسون مواد DGCA أثناء التدريب في جنوب أفريقيا لتسريع ذلك.",
      en: "India's Directorate General of Civil Aviation (DGCA) converts foreign licences. Conversion requires passing DGCA exams, and many students study DGCA subjects while training in South Africa to speed it up.",
    },
    airlines: {
      ar: "إنديغو، إير إنديا، وأكاسا إير، وكلها تتوسع وتوظف طيارين.",
      en: "IndiGo, Air India and Akasa Air, all expanding and hiring pilots.",
    },
    route: {
      ar: "من مومباي أو دلهي إلى جوهانسبرغ عادة بتوقف واحد عبر دبي أو الدوحة أو أديس أبابا أو نيروبي.",
      en: "Mumbai or Delhi to Johannesburg usually has one stop via Dubai, Doha, Addis Ababa or Nairobi.",
    },
    salary: {
      ar: "حسب الأرقام المنشورة: الطيار المساعد في إنديغو بين 1.8 و3.5 لاك روبية شهريًا، والكابتن بين 6 و8 لاك.",
      en: "Reported figures: IndiGo first officers earn ₹1.8–3.5 lakh a month and captains ₹6–8 lakh.",
    },
    arab: false,
  },
];

export function getNationality(slug: string) {
  return NATIONALITIES.find((n) => n.slug === slug) ?? null;
}

/** Training cost bands from the cost guide, in USD. */
export const COST_USD = {
  ppl: [15000, 25000] as const,
  cpl: [40000, 100000] as const,
};
