/* XO Games Studio — قائمة الألعاب.
   لإضافة لعبة جديدة: انسخ بلوكاً كاملاً وضعه في أعلى القائمة (الأحدث أولاً) وعدّل قيمه.
   الحقول:
     id       اسم مجلد اللعبة على الموقع
     title    اسم اللعبة بالعربي والإنجليزي
     genre    مفتاح النوع من XO_GENRES بالأسفل
     tagline  وصف قصير (سطران على الأكثر)
     status   "live" متاحة  |  "beta" تجريبية (تُلعب من المتصفح قبل المتاجر)  |  "soon" قريباً
     added    تاريخ الإضافة YYYY-MM-DD (تظهر شارة «جديد» لمدة 14 يوماً). اختياري
     icon     أيقونة صغيرة (160×160)
     cover    صورة الغلاف (16:10)
     slide    صورة السلايدر في أعلى الصفحة (640×312)
     page     صفحة اللعبة
     play     رابط اللعب من المتصفح (اختياري: يظهر زر «العب الآن»)
     ios / android  روابط المتاجر (اختياري)
*/
window.XO_GENRES = {
  action:  { ar: "أكشن",    en: "Action"  },
  defense: { ar: "دفاع",    en: "Defense" },
  merge:   { ar: "دمج",     en: "Merge"   },
  puzzle:  { ar: "ألغاز",   en: "Puzzle"  },
  memory:  { ar: "ذاكرة",   en: "Memory"  },
  words:   { ar: "كلمات",   en: "Words"   },
  casual:  { ar: "خفيفة",   en: "Casual"  }
};

window.XO_GAMES = [
  {
    id: "duck-flood",
    title:   { ar: "فيضان البط", en: "Duck Flood" },
    genre: "casual",
    tagline: {
      ar: "اغرف البط بالشبكة قبل أن يفيض الحوض، ورمّم الحديقة، واجمع البط في 60 مرحلة.",
      en: "Scoop the ducks before the tub overflows, restore the garden and collect ducks in 60 levels."
    },
    status: "live",
    added: "2026-12-24",
    icon:  "thumbs/duck-flood-icon.jpg",
    cover: "thumbs/duck-flood-cover.jpg",
    slide: "slides/duck-flood.jpg",
    page:  "duck-flood/index.html",
    play:  "duck-flood/play/index.html",
    ios:   "https://apps.apple.com/app/id6852782733",
    android: "https://play.google.com/store/apps/details?id=com.xogames.duckflood"
  },
  {
    id: "living-isle",
    title:   { ar: "الجزيرة الحيّة", en: "Living Isle" },
    genre: "casual",
    tagline: {
      ar: "ابنِ قرية على ظهر سلحفاة عملاقة، واستقبل التائهين، واحمِ الجميع في الليل.",
      en: "Build a village on a giant turtle, welcome castaways and protect everyone at night."
    },
    status: "live",
    added: "2026-12-24",
    icon:  "thumbs/living-isle-icon.jpg",
    cover: "thumbs/living-isle-cover.jpg",
    slide: "slides/living-isle.jpg",
    page:  "living-isle/index.html",
    play:  "living-isle/play/index.html",
    ios:   "https://apps.apple.com/app/id6852690617",
    android: "https://play.google.com/store/apps/details?id=com.xogames.livingisle"
  },
  {
    id: "captain-bahri",
    title:   { ar: "كابتن بحري", en: "Captain Bahri" },
    genre: "puzzle",
    tagline: {
      ar: "رتّب الحاويات على سفنها، وابنِ ميناءك مع كابتن بحري في 80 مرحلة و4 موانئ.",
      en: "Sort the containers onto their ships and build your port with Captain Bahri in 80 levels and 4 ports."
    },
    status: "live",
    added: "2026-12-16",
    icon:  "thumbs/captain-bahri-icon.jpg",
    cover: "thumbs/captain-bahri-cover.jpg",
    slide: "slides/captain-bahri.jpg",
    page:  "captain-bahri/index.html",
    play:  "captain-bahri/play/index.html",
    ios:   "https://apps.apple.com/app/id6848594055",
    android: "https://play.google.com/store/apps/details?id=com.xogames.captainbahri"
  },
  {
    id: "neighbors-building",
    title:   { ar: "عمارة الجيران", en: "Neighbors Building" },
    genre: "puzzle",
    tagline: {
      ar: "سكّن الجيران في العمارة حتى يرضى الجميع. لغز منطقي هادئ ومضحك في 40 مرحلة.",
      en: "Find every neighbor a home where nobody fights. A cozy, funny logic puzzle in 40 levels."
    },
    status: "live",
    added: "2026-12-08",
    icon:  "thumbs/neighbors-building-icon.jpg",
    cover: "thumbs/neighbors-building-cover.jpg",
    slide: "slides/neighbors-building.jpg",
    page:  "neighbors-building/index.html",
    play:  "neighbors-building/play/index.html",
    android: "https://play.google.com/store/apps/details?id=com.Xogamesstudio.NeighborsBuilding"
  },
  {
    id: "umm-bakery",
    title:   { ar: "تنّور أم محمد", en: "Umm Mohammed’s Bakery" },
    genre: "merge",
    tagline: {
      ar: "ادمج المخبوزات، وساعد أم محمد تكبّر تنّورها لمخبز من جديد، واكتشف وصفات الدفتر في 10 فصول.",
      en: "Merge breads and treats, rebuild Umm Mohammed's bakery and uncover family recipes across 10 chapters."
    },
    status: "live",
    added: "2026-11-30",
    icon:  "thumbs/umm-bakery-icon.jpg",
    cover: "thumbs/umm-bakery-cover.jpg",
    slide: "slides/umm-bakery.jpg",
    page:  "umm-bakery/index.html",
    play:  "umm-bakery/play/index.html",
    ios:   "https://apps.apple.com/app/id6843952394",
    android: "https://play.google.com/store/apps/details?id=com.xogamesstudio.ummbakery"
  },
  {
    id: "farmpa",
    title:   { ar: "فارمبا: جدّو لا يتقاعد!", en: "Farmpa: Grandpa Won't Retire" },
    genre: "defense",
    tagline: {
      ar: "احمِ مزرعة الجد من الأرانب والغربان والثعالب بإبهام واحد، وازرع دفاعاتك.",
      en: "Defend Grandpa's farm from rabbits, crows and foxes with one thumb, and plant your defenses."
    },
    status: "live",
    added: "2026-11-30",
    icon:  "thumbs/farmpa-icon.jpg",
    cover: "thumbs/farmpa-cover.jpg",
    slide: "slides/farmpa.jpg",
    page:  "farmpa/index.html",
    ios:   "https://apps.apple.com/app/id6840628037",
    android: "https://play.google.com/store/apps/details?id=com.Xogamesstudio.Farmpa"
  },
  {
    id: "twelve-hearts",
    title:   { ar: "Twelve Hearts", en: "Twelve Hearts" },
    genre: "action",
    tagline: {
      ar: "اختر واحداً من خمسة أبطال، واصمد أمام الموجات، واهزم الزعيم لتستعيد القلوب الاثني عشر.",
      en: "Pick one of five heroes, survive the waves and beat each boss to win back the twelve hearts."
    },
    status: "live",
    icon:  "thumbs/twelve-hearts-icon.jpg",
    cover: "thumbs/twelve-hearts-cover.jpg",
    slide: "slides/twelve-hearts.jpg",
    page:  "twelve-hearts/index.html",
    ios:     "https://apps.apple.com/app/id6836787292",
    android: "https://play.google.com/store/apps/details?id=com.Xogamesstudio.Twelvehearts"
  }
];
