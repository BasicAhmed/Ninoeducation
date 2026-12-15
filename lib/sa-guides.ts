// Search pages for South Africans training at home (under /become-a-pilot).
// Figures are planning ranges with their sources; school fees come live
// from the schools on Nino.

type L = { ar: string; en: string };
export type SaGuide = {
  slug: string;
  title: L;
  metaTitle: L;
  description: L;
  intro: L;
  sections: { h: L; p?: L[]; list?: L[] }[];
  faq: { q: L; a: L }[];
  prompt: L;
  sources?: { label: string; url: string }[];
};

export const SA_GUIDES: SaGuide[] = [
  {
    slug: "bursaries",
    title: { ar: "منح دراسة الطيران في جنوب أفريقيا", en: "Pilot bursaries in South Africa" },
    metaTitle: { ar: "منح الطيران في جنوب أفريقيا 2027: SACAA وTETA وبرامج الطيارين", en: "Pilot Bursaries in South Africa 2027: SACAA, TETA and Cadet Programmes" },
    description: {
      ar: "كل طرق تمويل دراسة الطيران للجنوب أفريقيين: منحة SACAA، منح TETA، برامج الطيارين المتدربين، والقروض. الشروط وكيف تتقدم.",
      en: "Every way South Africans fund pilot training: the SACAA cadet bursary, TETA-funded places, airline cadet programmes and loans. Who qualifies and how to apply.",
    },
    intro: {
      ar: "المنح موجودة لكنها تنافسية جدًا. أغلب الطلاب يجمعون بين أكثر من طريقة: منحة، قرض، تمويل عائلي، أو الدراسة الجزئية.",
      en: "Bursaries exist, but they are very competitive. Most students combine routes: a bursary attempt, a loan, family funding, or training part-time.",
    },
    sections: [
      {
        h: { ar: "منحة SACAA للطيارين المتدربين", en: "SACAA cadet pilot bursary" },
        list: [
          { ar: "للمواطنين الجنوب أفريقيين من 18 إلى 35 سنة.", en: "South African citizens aged 18 to 35." },
          { ar: "شهادة ثانوية (Matric) مع رياضيات وعلوم فيزيائية بمستوى 5 فما فوق.", en: "Matric with Mathematics and Physical Science at level 5 or higher." },
          { ar: "إثبات الحاجة المالية.", en: "Proven financial need." },
          { ar: "تفتح تقريبًا مرة في السنة. تابع موقع sacaa.co.za وقدّم مبكرًا.", en: "Opens roughly once a year. Watch sacaa.co.za and apply early." },
        ],
      },
      {
        h: { ar: "TETA ومنح صناديق المهارات", en: "TETA and other SETA/NSF funding" },
        p: [
          {
            ar: "هيئة التعليم والتدريب في قطاع النقل (TETA) وصناديق المهارات الأخرى تموّل أحيانًا مقاعد تدريب، غالبًا عبر مدارس طيران محددة. اسأل نينو أي المدارس لديها مقاعد ممولة حاليًا.",
            en: "The Transport Education Training Authority (TETA) and other skills funds sometimes pay for training places, usually run through specific flight schools. Ask Nino which schools have funded places right now.",
          },
          {
            ar: "ملاحظة: NSFAS عادةً لا يموّل مدارس الطيران الخاصة.",
            en: "Note: NSFAS generally doesn't fund private flight schools.",
          },
        ],
      },
      {
        h: { ar: "برامج الطيارين المتدربين لدى الشركات", en: "Airline and operator cadet programmes" },
        p: [
          {
            ar: "تفتح شركات الطيران والمشغلون برامج للطيارين المتدربين في بعض السنوات فقط، وتكون المنافسة عالية مع اختبارات قدرات ومقابلات.",
            en: "Airlines and operators open cadet programmes only in some years, with aptitude tests and interviews and heavy competition.",
          },
        ],
      },
      {
        h: { ar: "إذا لم تحصل على منحة", en: "If you don't get a bursary" },
        list: [
          { ar: "قرض طالب أو قرض شخصي من البنك، غالبًا بضمان أحد الوالدين.", en: "A student or personal bank loan, often with a parent as surety." },
          { ar: "ابدأ بـ PPL أثناء العمل، ثم ابنِ الساعات على مراحل.", en: "Start with a PPL while working, then build hours in stages." },
          { ar: "قارن المدارس: الفرق في الأسعار بين المدارس كبير.", en: "Compare schools: the price difference between schools is large." },
        ],
      },
    ],
    faq: [
      {
        q: { ar: "هل توجد منحة تغطي كل التكلفة؟", en: "Is there a bursary that covers everything?" },
        a: { ar: "منحة SACAA وبعض برامج الشركات تغطي جزءًا كبيرًا، لكن عددها قليل جدًا. خطط دائمًا لطريق بديل.", en: "The SACAA bursary and some cadet programmes cover most costs, but places are very few. Always plan a second route." },
      },
      {
        q: { ar: "ما المستندات المطلوبة عادةً؟", en: "What documents are usually needed?" },
        a: { ar: "الهوية، شهادة الثانوية بالدرجات، إثبات الدخل، وأحيانًا الفحص الطبي.", en: "Your ID, matric certificate with results, proof of household income, and sometimes a medical." },
      },
    ],
    prompt: { ar: "أنا من جنوب أفريقيا وأبحث عن منحة لدراسة الطيران. ما خياراتي وأي المدارس عندها مقاعد ممولة؟", en: "I'm South African and looking for a pilot training bursary. What are my options and which schools have funded places?" },
    sources: [{ label: "SACAA cadet bursary criteria (StudentRoom)", url: "https://www.studentroom.co.za/sacaa-fixed-wing-cadet-pilot-bursaries-2026/" }],
  },
  {
    slug: "ppl-cost",
    title: { ar: "تكلفة رخصة الطيار الخاص PPL بالراند", en: "PPL cost in South Africa (in rand)" },
    metaTitle: { ar: "تكلفة PPL في جنوب أفريقيا 2026 بالراند", en: "How Much Does a PPL Cost in South Africa? 2026 Prices in Rand" },
    description: {
      ar: "تكلفة رخصة الطيار الخاص في جنوب أفريقيا: من R180,000 إلى R280,000، مع تفصيل الساعات والاختبارات والفحص الطبي.",
      en: "A private pilot licence in South Africa costs about R180,000 to R280,000. Breakdown of flying hours, ground school, exams and medical, and how to pay less.",
    },
    intro: {
      ar: "رخصة الطيار الخاص (PPL) هي أول خطوة لكل طيار. التكلفة الإجمالية حوالي R180,000 إلى R280,000 من أول درس حتى إصدار الرخصة.",
      en: "The Private Pilot Licence (PPL) is every pilot's first step. Expect roughly R180,000 to R280,000 from your first lesson to the licence in your hand.",
    },
    sections: [
      {
        h: { ar: "تفصيل التكلفة", en: "Where the money goes" },
        list: [
          { ar: "الطائرة والمدرب (45 ساعة حد أدنى): R130,000 – R190,000", en: "Aircraft and instructor (45-hour minimum): R130,000 – R190,000" },
          { ar: "ساعات إضافية (أغلب الطلاب يحتاجون 60–80 ساعة): R20,000 – R60,000", en: "Extra hours (most students need 60–80): R20,000 – R60,000" },
          { ar: "الدراسة النظرية والاختبارات والرسوم: R8,000 – R20,000", en: "Ground school, exams and admin: R8,000 – R20,000" },
          { ar: "الفحص الطبي واللاسلكي والمعدات: R5,000 – R15,000", en: "Medical, radio licence and equipment: R5,000 – R15,000" },
        ],
      },
      {
        h: { ar: "كيف تدفع أقل", en: "How to pay less" },
        list: [
          { ar: "طِر بانتظام (2–3 مرات أسبوعيًا) حتى لا تنسى وتعيد الدروس.", en: "Fly often (2–3 times a week) so you don't lose skills and repeat lessons." },
          { ar: "ادرس النظري بنفسك قبل الدروس.", en: "Study theory before lessons so flight time isn't spent on briefings." },
          { ar: "قارن سعر الساعة ونوع الطائرة بين المدارس.", en: "Compare hourly rates and aircraft types between schools." },
          { ar: "الفحص الطبي أولًا: لا تدفع قبل أن تتأكد من لياقتك.", en: "Do your medical first: don't pay for training before you know you're fit." },
        ],
      },
      {
        h: { ar: "بعد PPL", en: "After the PPL" },
        p: [
          {
            ar: "لتصبح طيارًا محترفًا تحتاج CPL (200 ساعة إجمالًا). البرنامج الكامل من الصفر حتى CPL أوفر غالبًا من الدفع بالساعة.",
            en: "To fly for a living you need a CPL (200 hours total). A full zero-to-CPL programme is usually cheaper than paying hour by hour.",
          },
        ],
      },
    ],
    faq: [
      {
        q: { ar: "كم ساعة تحتاج PPL؟", en: "How many hours does a PPL take?" },
        a: { ar: "الحد الأدنى 45 ساعة طيران، وأغلب الطلاب يكملون بين 60 و80 ساعة.", en: "The SACAA minimum is 45 flying hours; most students finish between 60 and 80." },
      },
      {
        q: { ar: "كم يستغرق؟", en: "How long does it take?" },
        a: { ar: "من 3 إلى 6 أشهر بدوام كامل، أو 6 إلى 12 شهرًا في عطلات نهاية الأسبوع.", en: "3 to 6 months full-time, or 6 to 12 months flying on weekends." },
      },
    ],
    prompt: { ar: "أنا من جنوب أفريقيا وأريد أبدأ PPL. أي مدرسة أرخص وكم التكلفة الحقيقية؟", en: "I'm South African and want to start a PPL. Which school is best value and what's the real cost?" },
    sources: [
      { label: "FlyAway Simulation: PPL cost in South Africa (2026)", url: "https://flyawaysimulation.com/ask/answers/private-pilot-licence-cost-south-africa/" },
      { label: "RotatePilot: PPL cost in South Africa", url: "https://rotatepilot.com/private-pilot-cost/south-africa" },
    ],
  },
  {
    slug: "part-time",
    title: { ar: "ادرس الطيران بدوام جزئي أثناء العمل", en: "Train to be a pilot part-time while working" },
    metaTitle: { ar: "دراسة الطيران بدوام جزئي في جنوب أفريقيا", en: "Part-Time Pilot Training in South Africa: Keep Your Job, Spread the Cost" },
    description: {
      ar: "طريق الدراسة الجزئية: PPL في عطلات نهاية الأسبوع، بناء الساعات، ثم CPL، مع توزيع التكلفة على سنوات.",
      en: "The part-time route: PPL on weekends, hour-building, then the CPL, spreading the cost over two to four years while you keep earning.",
    },
    intro: {
      ar: "لا تملك المبلغ كاملًا؟ كثير من الطيارين في جنوب أفريقيا وصلوا للرخصة التجارية وهم يعملون، خطوة بخطوة.",
      en: "Don't have the full amount? Many South African pilots reached their commercial licence while working, one stage at a time.",
    },
    sections: [
      {
        h: { ar: "الطريق خطوة بخطوة", en: "The route, stage by stage" },
        list: [
          { ar: "الفحص الطبي Class 1 أولًا.", en: "Class 1 medical first." },
          { ar: "PPL في عطلات نهاية الأسبوع (6–12 شهرًا).", en: "PPL on weekends (6–12 months)." },
          { ar: "بناء الساعات تدريجيًا حتى 200 ساعة إجمالًا.", en: "Build hours gradually towards 200 total." },
          { ar: "اختبارات CPL النظرية الثمانية بالدراسة عن بعد أو مسائيًا.", en: "The 8 CPL theory exams by distance or evening classes." },
          { ar: "تدريب CPL العملي والتقييم بالأجهزة في كتلة واحدة عندما يجهز المبلغ.", en: "CPL flight training and instrument rating in one block once the money is ready." },
        ],
      },
      {
        h: { ar: "المميزات والعيوب", en: "Pros and cons" },
        list: [
          { ar: "✓ تحتفظ بدخلك وتدفع على مراحل.", en: "✓ Keep your income and pay in stages." },
          { ar: "✓ تتأكد أن الطيران لك قبل الالتزام بالمبلغ كاملًا.", en: "✓ Make sure flying is for you before committing the full amount." },
          { ar: "✗ أبطأ: من سنتين إلى أربع سنوات.", en: "✗ Slower: two to four years." },
          { ar: "✗ الفجوات الطويلة بين الدروس ترفع التكلفة.", en: "✗ Long gaps between lessons push the cost up." },
        ],
      },
    ],
    faq: [
      {
        q: { ar: "هل تقبل شركات الطيران طيارين درسوا جزئيًا؟", en: "Do airlines accept pilots who trained part-time?" },
        a: { ar: "نعم. الرخصة واحدة؛ المهم الساعات والخبرة والأداء في الاختبارات.", en: "Yes. The licence is the same; hours, experience and test performance are what count." },
      },
    ],
    prompt: { ar: "أنا من جنوب أفريقيا وأعمل، وأريد أدرس الطيران بدوام جزئي. ساعدني أخطط المراحل والتكلفة.", en: "I'm South African and working. I want to train part-time. Help me plan the stages and the cost." },
  },
  {
    slug: "requirements",
    title: { ar: "شروط دراسة الطيران للجنوب أفريقيين", en: "Pilot requirements in South Africa" },
    metaTitle: { ar: "شروط أن تصبح طيارًا في جنوب أفريقيا: المواد والعمر والفحص الطبي", en: "Pilot Requirements in South Africa: Matric Subjects, Age, Medical" },
    description: {
      ar: "ما تحتاجه لتصبح طيارًا في جنوب أفريقيا: الثانوية والمواد، العمر، الفحص الطبي SACAA، ومستوى الإنجليزية.",
      en: "What you need to become a pilot in South Africa: matric and subjects, minimum age, SACAA medical class, and English level.",
    },
    intro: {
      ar: "الشروط واضحة. أهم خطوة قبل أن تدفع أي شيء: الفحص الطبي.",
      en: "The requirements are clear. The most important step before you pay anything: the medical.",
    },
    sections: [
      {
        h: { ar: "الشروط", en: "The requirements" },
        list: [
          { ar: "العمر: 17 سنة لرخصة PPL، و18 سنة لرخصة CPL.", en: "Age: 17 for the PPL, 18 for the CPL." },
          { ar: "الثانوية (Matric). الرياضيات والعلوم الفيزيائية موصى بها بشدة، ومطلوبة في أغلب المنح وشركات الطيران.", en: "Matric. Mathematics and Physical Science are strongly recommended and required by most bursaries and airlines." },
          { ar: "الفحص الطبي SACAA: Class 2 للرخصة الخاصة، وClass 1 للتجارية، عند طبيب طيران معتمد.", en: "SACAA medical: Class 2 for the PPL, Class 1 for the CPL, from an approved aviation medical examiner." },
          { ar: "الإنجليزية: مستوى ICAO 4 على الأقل.", en: "English: at least ICAO Level 4." },
        ],
      },
      {
        h: { ar: "إذا لم تدرس الرياضيات أو العلوم", en: "If you didn't take Maths or Physical Science" },
        p: [
          {
            ar: "يمكنك الحصول على الرخصة، لكن المنح وشركات الطيران تطلبها غالبًا. يمكنك إعادة المادة أو أخذ دورة تقوية قبل التقديم.",
            en: "You can still get licensed, but bursaries and airlines usually ask for them. You can rewrite the subject or take a bridging course before applying.",
          },
        ],
      },
    ],
    faq: [
      {
        q: { ar: "هل أحتاج شهادة جامعية؟", en: "Do I need a degree?" },
        a: { ar: "لا. الثانوية كافية للرخصة.", en: "No. Matric is enough for the licence." },
      },
      {
        q: { ar: "هل النظارة تمنعني؟", en: "Can I fly if I wear glasses?" },
        a: { ar: "غالبًا نعم، طالما الرؤية المصححة ضمن المعايير. الفحص الطبي يحدد.", en: "Usually yes, as long as corrected vision meets the standard. The medical decides." },
      },
    ],
    prompt: { ar: "أنا من جنوب أفريقيا. هل أستوفي شروط دراسة الطيران؟ هذه موادي في الثانوية:", en: "I'm South African. Do I meet the requirements to train as a pilot? Here are my matric subjects:" },
  },
];

export const getSaGuide = (slug: string) => SA_GUIDES.find((g) => g.slug === slug);
