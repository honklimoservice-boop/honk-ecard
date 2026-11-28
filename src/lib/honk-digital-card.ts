export const HONK_CARD = {
  name: "HONK Limousine Service",
  tagline: "Your Journey. Our Priority.",
  phone: "+1 (843) 929-6113",
  phoneHref: "tel:+18439296113",
  email: "HonkLimoservice@gmail.com",
  emailHref: "mailto:HonkLimoservice@gmail.com",
  website: "https://honklimousineservice.com/",
  bookingUrl: "https://honklimousineservice.com/booking",
  serviceArea: "Chicago, Illinois",
  instagramUrl: "https://www.instagram.com/honklimousineservice?dmpr=MTdzdHV5MDd6aGVweg==",
  facebookUrl: "https://www.facebook.com/share/1CzSqQXS9m/?mibextid=wwXIfr",
  googleReviewUrl: null,
} as const;

export const HONK_VCARD_FILENAME = "HONK-Limousine-Service.vcf";

export function buildHonkVCard() {
  return [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${HONK_CARD.name};;;;`,
    `FN:${HONK_CARD.name}`,
    `ORG:${HONK_CARD.name}`,
    "TEL;TYPE=WORK,VOICE:+1 843 929 6113",
    `EMAIL;TYPE=WORK:${HONK_CARD.email}`,
    `URL:${HONK_CARD.website}`,
    "ADR;TYPE=WORK:;;Chicago;Chicago;Illinois;;USA",
    "NOTE:Professional chauffeur and luxury transportation services.",
    "END:VCARD",
  ].join("\r\n");
}

export const HONK_SERVICES = [
  { title: "Airport Transfers", icon: "plane" },
  { title: "Corporate Travel", icon: "briefcase" },
  { title: "Weddings & Events", icon: "sparkles" },
  { title: "Group Transportation", icon: "users" },
  { title: "Hourly / As Directed", icon: "clock" },
  { title: "Concerts & Sports", icon: "ticket" },
] as const;

export function buildReviewDraft(purpose: string, experience: string) {
  const cleanedPurpose = purpose.trim();
  const cleanedExperience = experience.trim();
  const lines = [
    cleanedPurpose ? `I used HONK Limousine Service for ${cleanedPurpose}.` : "",
    cleanedExperience,
  ];

  return lines.filter(Boolean).join(" ");
}