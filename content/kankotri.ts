/**
 * Shared, client-safe copy for the invitation page, in English and Gujarati.
 *
 * Ceremony details (venues, muhurats) live in ./ceremonies.server.ts so they
 * are only ever sent to guests invited to that ceremony.
 *
 * Provenance markers:
 *   (card p.N)  copied from page N of the printed Kankotri
 *   VERIFY      written for the website, needs family / native-speaker review
 */

export type Lang = "en" | "gu";
export type L = { en: string; gu: string };

export type EventKind =
  | "mangalik"
  | "sangeet"
  | "parinay"
  | "mehendi"
  | "kankotri"
  | "other";

export type IconName =
  | "bhojan"
  | "couple-garland"
  | "dhol-shehnai"
  | "doli"
  | "durga"
  | "footprint"
  | "ganesh-om"
  | "ganesh-red"
  | "ganesh-seated"
  | "hands"
  | "hast-melap"
  | "havan-kund"
  | "havan"
  | "kalash-small"
  | "kalash"
  | "khodiyar"
  | "namaste"
  | "raas-pair"
  | "rings"
  | "shehnai-player"
  | "shubh-vivah"
  | "thali";

export type Muhurat = {
  time: string; // HH:mm, Asia/Kolkata
  title: L;
  note: L;
  icon: IconName;
};

export type EventTheme = {
  accent: string;
  accentDeep: string;
  art: string;
  artPosition: string;
  icon: IconName;
};

export const couple = {
  bride: { en: "Nishita", gu: "નિશિતા" },
  groom: { en: "Mayur", gu: "મયુર" },
};

export const ui = {
  openInvite: { en: "Open the invitation", gu: "નિમંત્રણ ખોલો" }, // VERIFY
  soundHint: { en: "Plays soft music", gu: "હળવું સંગીત વાગશે" }, // VERIFY
  /** Shown instead of a name on an open link, which isn't addressed to anyone. */
  openGreeting: { en: "You & your family", gu: "આપ સહપરિવાર" }, // VERIFY
  familyInvites: {
    en: "The Thaker family invites",
    gu: "ઠાકર પરિવાર તરફથી સ્નેહભર્યું નિમંત્રણ", // VERIFY
  },
  datesLine: {
    en: "14 & 15 February 2027 · Mumbai",
    gu: "૧૪ અને ૧૫ ફેબ્રુઆરી ૨૦૨૭ · મુંબઈ",
  },
  scroll: { en: "Scroll", gu: "આગળ વધો" }, // VERIFY
  rsvp: { en: "RSVP", gu: "જવાબ આપો" }, // VERIFY
  nav: {
    invitation: { en: "Invitation", gu: "નિમંત્રણ" },
    celebrations: { en: "Celebrations", gu: "પ્રસંગો" },
    saptapadi: { en: "Saptapadi", gu: "સપ્તપદી" },
    family: { en: "Family", gu: "પરિવાર" },
    rsvp: { en: "RSVP", gu: "જવાબ" },
    kankotri: { en: "The card", gu: "કંકોત્રી" },
  },
  directions: { en: "Directions", gu: "રસ્તો જુઓ" }, // VERIFY
  addToCalendar: { en: "Add to calendar", gu: "કેલેન્ડરમાં ઉમેરો" }, // VERIFY
  seeOnCard: { en: "See it on the card", gu: "કંકોત્રીમાં જુઓ" }, // VERIFY
  dressCode: { en: "Dress code", gu: "પહેરવેશ" },
  note: { en: "Note", gu: "નોંધ" },
  dateTbd: { en: "Date to be announced", gu: "તારીખ હવે પછી જણાવીશું" }, // VERIFY
  timeTbd: { en: "Time to be announced", gu: "સમય હવે પછી જણાવીશું" }, // VERIFY
  venueTbd: { en: "Venue to be announced", gu: "સ્થળ હવે પછી જણાવીશું" }, // VERIFY
  noEvents: {
    en: "The family will share the details of your celebrations with you personally.",
    gu: "આપના પ્રસંગોની વિગતો પરિવાર આપને રૂબરૂ જણાવશે.", // VERIFY
  },
  musicOn: { en: "Pause music", gu: "સંગીત બંધ કરો" },
  musicOff: { en: "Play music", gu: "સંગીત વગાડો" },
  backToTop: { en: "Back to the beginning", gu: "શરૂઆતમાં પાછા જાઓ" }, // VERIFY
  skip: { en: "Skip", gu: "આગળ" },
};

export const invocation = {
  eyebrow: { en: "Shri Ganeshay Namah", gu: "॥ શ્રી ગણેશાય નમઃ ॥" }, // (card p.4–6)
  // (card p.7) Reproduced exactly as printed. Standard spellings would be
  // "सूर्यकोटि" and "सर्वकार्येषु" - VERIFY which the family prefers.
  shloka: [
    "वक्रतुण्ड महाकाय सुर्यकोटि समप्रभ ।",
    "निर्विघ्नं कुरु मे देव सर्व कार्येषु सर्वदा ॥",
  ],
  meaning: {
    en: "O Lord of the curved trunk, mighty and radiant as a million suns, keep every obstacle away from all that we begin, always.",
    gu: "હે વક્રતુંડ, મહાકાય, કરોડો સૂર્ય સમાન તેજસ્વી દેવ, અમારાં સર્વ શુભ કાર્યો સદાય નિર્વિઘ્ને પાર પાડજો.", // VERIFY
  },
};

/** (card p.6) The "Mangal Parinay" announcement. English is a translation. */
export const letter = {
  eyebrow: { en: "Mangal Parinay", gu: "મંગલ પરિણય" },
  dear: { en: "Dear", gu: "સ્નેહી શ્રી," },
  /** The name line on an open link, which isn't addressed to anyone. */
  openName: { en: "Family & Friends", gu: "સ્નેહીજનો" }, // VERIFY
  grace: {
    en: "By the boundless grace of Shri Shamaliya Bhagwan and Shri Ahoj Mataji,",
    gu: "સહર્ષ જણાવવાનું કે દેવગદાધર શ્રી શામળિયા ભગવાન તથા શ્રી અહોજ માતાજીની અસીમ કૃપાથી",
  },
  brideParents: {
    en: "Hemaben & Lineshbhai Narayanbhai Thaker",
    gu: "અ.સૌ. હેમાબેન તથા લિનેશભાઈ નારાયણભાઈ ઠાકર", // as printed (card p.6)
  },
  invite: {
    en: "joyfully invite you to the wedding of their daughter",
    gu: "ની સુપુત્રી",
  },
  bride: { en: "Nishita", gu: "ચિ. નિશિતા" },
  with: { en: "with", gu: "ના શુભ લગ્ન" },
  groom: { en: "Mayur", gu: "ચિ. મયુર" },
  groomParents: {
    en: "son of Narmadaben & Dhanjibhai Ramjibhai Gami",
    gu: "(અ.સૌ. નર્મદાબેન તથા શ્રી ધનજીભાઈ રામજીભાઈ ગામીના સુપુત્ર)",
  },
  fixedOn: {
    en: "on Monday, 15 February 2027, Maha Sud Nom, Samvat 2083.",
    gu: "સાથે સંવત ૨૦૮૩ ના મહા સુદ નોમને સોમવાર તા. ૧૫-૦૨-૨૦૨૭ ના શુભદિને નિર્ધાર્યા છે.",
  },
  /*
   * For a guest who isn't invited to the wedding itself (Mangal Parinay): the
   * couple is still announced, but the wedding date and the request to attend
   * it are replaced by their own ceremonies.
   */
  inviteOther: {
    en: "joyfully share the wedding of their daughter",
    gu: "ની સુપુત્રી",
  },
  /** Followed by the guest's ceremony titles, joined. */
  joinUs: {
    en: "and request the pleasure of your company at the",
    gu: "સાથે નિર્ધાર્યા છે. આ શુભ અવસરે", // VERIFY
  },
  joinUsEnd: {
    en: ".",
    gu: "માં પધારવા આપને સ્નેહભર્યું આમંત્રણ છે.", // VERIFY
  },
  requestOther: {
    en: "Please come and celebrate with the couple.",
    gu: "આપની હાજરીથી પ્રસંગની શોભા વધારશોજી.", // VERIFY
  },
  request: {
    en: "Please come and bless the couple as they take their first steps together.",
    gu: "આ શુભ પ્રસંગે પ્રભુતામાં પગલા ભરતા નવદંપતીને આશીર્વાદ આપવા પધારી શોભામાં અભિવૃદ્ધિ કરશોજી.",
  },
  verse: {
    en: "Leaving her father's courtyard to light up her beloved's home. Today two hands join to build a new life.", // VERIFY translation
    gu: "“પિતા ના આંગણેથી નીકળી પિયુ ના ઘર ને અજવાળવા, આજે બે હાથ જોડાય છે એક નવુ જીવન સજાવવા”",
  },
};

export const tithi = {
  eyebrow: { en: "Two days, one forever", gu: "બે દિવસ, એક જીવનભરનો સાથ" }, // VERIFY
  eyebrowOne: { en: "Save the date", gu: "તારીખ યાદ રાખજો" }, // VERIFY
  days: [
    {
      date: { en: "Sunday, 14 February", gu: "રવિવાર, ૧૪ ફેબ્રુઆરી" },
      day: "14",
      iso: "2027-02-14",
      tithi: { en: "Maha Sud Atham", gu: "મહા સુદ આઠમ" }, // (card p.4–5)
    },
    {
      date: { en: "Monday, 15 February", gu: "સોમવાર, ૧૫ ફેબ્રુઆરી" },
      day: "15",
      iso: "2027-02-15",
      tithi: { en: "Maha Sud Nom", gu: "મહા સુદ નોમ" }, // (card p.6)
    },
  ],
  samvat: { en: "Samvat 2083 · 2027", gu: "સંવત ૨૦૮૩ · ૨૦૨૭" },
  until: { en: "until", gu: "બાકી" },
  units: {
    days: { en: "Days", gu: "દિવસ" },
    hours: { en: "Hours", gu: "કલાક" },
    minutes: { en: "Minutes", gu: "મિનિટ" },
    seconds: { en: "Seconds", gu: "સેકન્ડ" },
  },
  begun: { en: "The celebrations have begun", gu: "ઉજવણી શરૂ થઈ ગઈ છે" }, // VERIFY
};

export const eventThemes: Record<EventKind, EventTheme> = {
  mangalik: {
    accent: "#1d6a5f",
    accentDeep: "#0d3a34",
    art: "/kankotri/chhatri-left.jpg",
    artPosition: "50% 50%",
    icon: "kalash",
  },
  sangeet: {
    accent: "#7a6a22",
    accentDeep: "#3b3310",
    art: "/kankotri/peacock-garden.jpg",
    artPosition: "50% 50%",
    icon: "raas-pair",
  },
  parinay: {
    accent: "#8c1c2e",
    accentDeep: "#4f0c18",
    art: "/kankotri/arch-centre.jpg",
    artPosition: "50% 50%",
    icon: "couple-garland",
  },
  mehendi: {
    accent: "#3f5a2c",
    accentDeep: "#1f2f14",
    art: "/kankotri/chhatri-right.jpg",
    artPosition: "50% 50%",
    icon: "hands",
  },
  kankotri: {
    accent: "#a0521d",
    accentDeep: "#4a230a",
    art: "/kankotri/cover.jpg",
    artPosition: "50% 70%",
    icon: "ganesh-om",
  },
  other: {
    accent: "#175250",
    accentDeep: "#0a2625",
    art: "/kankotri/chhatri-right.jpg",
    artPosition: "50% 50%",
    icon: "kalash",
  },
};

export const eventNamesGu: Partial<Record<EventKind, string>> = {
  mehendi: "મહેંદી",
  kankotri: "કંકોત્રી લેખન",
};

export const saptapadi = {
  eyebrow: { en: "The seven steps", gu: "સાત પગલાં" },
  title: { en: "Saptapadi", gu: "સપ્તપદી" },
  intro: {
    en: "Around the sacred fire, the couple take seven steps together, one promise with each.", // VERIFY
    gu: "પવિત્ર અગ્નિની સાક્ષીએ સાત પગલાં, અને દરેક પગલે એક વચન.", // VERIFY
  },
  hint: { en: "Scroll to walk the seven steps", gu: "સાત પગલાં ભરવા આગળ વધો" }, // VERIFY
  step: { en: "Step", gu: "પગલું" },
  // (card p.7) English vows verbatim. The card arranges them in a circle with no
  // numbering, so this order is ours - VERIFY. Gujarati is our translation - VERIFY.
  vows: [
    { en: "to nourish each other", gu: "એકબીજાનું પોષણ કરવા" },
    { en: "to grow together in strength", gu: "સાથે મળીને શક્તિમાં વધવા" },
    { en: "to preserve our wealth", gu: "આપણી સંપત્તિ સાચવવા" },
    { en: "to share our joys and sorrows", gu: "સુખ-દુઃખ વહેંચવા" },
    { en: "to care for our children & parents", gu: "સંતાનો અને માતા-પિતાની સંભાળ રાખવા" },
    { en: "to remain friends lifelong", gu: "જીવનભર મિત્રો બની રહેવા" },
    { en: "to be together forever", gu: "સદાય સાથે રહેવા" },
  ] as L[],
  signature: { en: "Nishita with Mayur", gu: "નિશિતા સંગ મયુર" }, // (card p.7, p.5 "સંગ")
};

export const family = {
  eyebrow: { en: "With blessings", gu: "આશીર્વાદ" },
  title: { en: "Our families", gu: "અમારો પરિવાર" },
  blessingsTitle: { en: "Divya Ashish", gu: "દિવ્ય આશિષ" }, // (card p.6)
  blessingsNote: {
    en: "Their blessings are with us always",
    gu: "સ્વર્ગસ્થ વડીલોના આશીર્વાદ", // VERIFY
  },
  // (card p.6, under દિવ્ય આશિષ)
  elders: [
    { en: "Late Urmilaben Narayanbhai Thaker", gu: "સ્વ. ઉર્મિલાબેન નારાયણભાઈ ઠાકર" },
    { en: "Late Narayanbhai Kirpashankar Thaker", gu: "સ્વ. નારાયણભાઈ કિરપાશંકર ઠાકર" },
  ] as L[],
  brideSide: { en: "Bride's parents", gu: "કન્યાના માતા-પિતા" },
  groomSide: { en: "Groom's parents", gu: "વરના માતા-પિતા" },
  brideBrother: { en: "Bride's brother", gu: "કન્યાના ભાઈ" }, // VERIFY
  brideBrotherName: { en: "Harsh Thaker", gu: "હર્ષ ઠાકર" }, // VERIFY
  groomBrothers: { en: "Groom's brothers", gu: "વરના ભાઈઓ" }, // VERIFY
  groomBrotherNames: [
    { en: "Aniket Gami", gu: "અનિકેત ગામી" }, // VERIFY
    { en: "Hiren Gami", gu: "હિરેન ગામી" }, // VERIFY
  ] as L[],
  brideParents: {
    en: "Hemaben & Lineshbhai Narayanbhai Thaker",
    gu: "અ.સૌ. હેમાબેન તથા શ્રી લિનેશભાઈ નારાયણભાઈ ઠાકર",
  },
  groomParents: {
    en: "Narmadaben & Dhanjibhai Ramjibhai Gami",
    gu: "અ.સૌ. નર્મદાબેન તથા શ્રી ધનજીભાઈ રામજીભાઈ ગામી",
  },
  // (card p.4–6 headers)
  deities: [
    { en: "Shri Ganeshay Namah", gu: "શ્રી ગણેશાય નમઃ" },
    { en: "Shri Khodiyar Mata Prasanna", gu: "શ્રી ખોડિયાર માતા પ્રસન્ન" },
    { en: "Shri Ahoj Mata Prasanna", gu: "શ્રી અહોજ માતા પ્રસન્ન" },
    { en: "Shri Gayatri Mata Prasanna", gu: "શ્રી ગાયત્રી માતા પ્રસન્ન" },
  ] as L[],
};

export const keepsake = {
  eyebrow: { en: "The Kankotri", gu: "કંકોત્રી" },
  title: { en: "The printed card", gu: "છાપેલી કંકોત્રી" },
  intro: {
    en: "Swipe through the card, or tap a page to see it up close.",
    gu: "કંકોત્રીનાં પાનાં ફેરવો, અથવા નજીકથી જોવા પાના પર ટેપ કરો.", // VERIFY
  },
  pages: {
    2: { en: "Cover", gu: "મુખપૃષ્ઠ" },
    3: { en: "Shubh Vivah", gu: "શુભ વિવાહ" },
    4: { en: "Mangalik Prasang", gu: "માંગલિક પ્રસંગો" },
    5: { en: "Sangeet & Raas Garba", gu: "સંગીત સંધ્યા" },
    6: { en: "Mangal Parinay", gu: "મંગલ પરિણય" },
    7: { en: "Saptapadi", gu: "સપ્તપદી" },
  } as Record<number, L>,
  close: { en: "Close", gu: "બંધ કરો" },
  next: { en: "Next page", gu: "આગળનું પાનું" },
  prev: { en: "Previous page", gu: "પાછળનું પાનું" },
  loading: { en: "Loading page…", gu: "પાનું ખુલી રહ્યું છે…" },
};

export const rsvpCopy = {
  eyebrow: { en: "RSVP", gu: "આપનો જવાબ" },
  title: { en: "Will you join us?", gu: "આપ પધારશો ને?" }, // VERIFY
  intro: {
    en: "Let the family know so we can plan with love.",
    gu: "આપના આગમનની જાણ કરશો, જેથી અમે સ્નેહથી તૈયારી કરી શકીએ.", // VERIFY
  },
  yes: { en: "Joyfully accept", gu: "જરૂર આવીશું" }, // VERIFY
  yesSub: { en: "Count me in", gu: "અમે હાજર રહીશું" }, // VERIFY
  no: { en: "Regretfully decline", gu: "આવી શકીશું નહીં" }, // VERIFY
  noSub: { en: "Sending blessings", gu: "શુભેચ્છાઓ મોકલીએ છીએ" }, // VERIFY
  saving: { en: "Saving your response…", gu: "આપનો જવાબ સાચવી રહ્યા છીએ…" },
  savedYes: { en: "We can't wait to see you.", gu: "આપની રાહ જોઈશું." }, // VERIFY
  savedYesSub: { en: "That just made our day.", gu: "આપના જવાબથી અમે ખુશ છીએ." }, // VERIFY
  savedNo: { en: "You'll be missed.", gu: "આપની ખોટ સાલશે." }, // VERIFY
  savedNoSub: { en: "Thank you for letting us know.", gu: "જાણ કરવા બદલ આભાર." },
  change: { en: "Change my response", gu: "જવાબ બદલો" },
  keep: { en: "Keep my current response", gu: "હાલનો જવાબ રાખો" },
  error: {
    en: "We couldn't save your response. Please check your connection and try again.",
    gu: "આપનો જવાબ સાચવી શકાયો નહીં. કૃપા કરી ફરી પ્રયાસ કરો.",
  },
};

export const finale = {
  // (card p.3) Durga stuti, as printed in Gujarati script
  shloka: "શરણાગત દીનાર્ત પરિત્રાણ પરાયણે ।\nસર્વસ્યાર્તિ હરે દેવિ નારાયણિ નમોસ્તુતે ॥",
  line: { en: "With love, the Thaker & Gami families", gu: "સ્નેહાધીન, ઠાકર અને ગામી પરિવાર" }, // VERIFY
  dates: { en: "14 · 15 February 2027", gu: "૧૪ · ૧૫ ફેબ્રુઆરી ૨૦૨૭" },
};

/* ------------------------------------------------------------------ */

const GU_DIGITS = "૦૧૨૩૪૫૬૭૮૯";

/**
 * The cover and closing date lines, for only the days this guest is invited
 * on. No dated ceremony (or both days) gives the full "14 & 15 February".
 */
export function invitedDates(isoDates: string[]): { line: L; short: L; plain: string } {
  const mine = tithi.days.filter((d) => isoDates.includes(d.iso));
  const days = mine.length > 0 ? mine : tithi.days;
  const en = days.map((d) => d.day).join(" & ");
  const gu = days.map((d) => toGujaratiDigits(d.day)).join(" અને ");
  const enShort = days.map((d) => d.day).join(" · ");
  const guShort = days.map((d) => toGujaratiDigits(d.day)).join(" · ");
  return {
    line: { en: `${en} February 2027 · Mumbai`, gu: `${gu} ફેબ્રુઆરી ૨૦૨૭ · મુંબઈ` },
    short: { en: `${enShort} February 2027`, gu: `${guShort} ફેબ્રુઆરી ૨૦૨૭` },
    plain: `${en} February 2027`,
  };
}

export function toGujaratiDigits(value: string): string {
  return value.replace(/[0-9]/g, (d) => GU_DIGITS[Number(d)]);
}

/** 17:39 -> "5:39 pm" / "સાંજે ૫.૩૯" (the card's own style). */
export function formatMuhurat(time: string, lang: Lang): string {
  const [h, m] = time.split(":").map(Number);
  const hour12 = ((h + 11) % 12) + 1;
  if (lang === "en") {
    return `${hour12}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
  }
  const part = h < 12 ? "સવારે" : h < 16 ? "બપોરે" : h < 20 ? "સાંજે" : "રાત્રે";
  return `${part} ${toGujaratiDigits(`${hour12}.${String(m).padStart(2, "0")}`)}`;
}
