import { describe, expect, it } from "vitest";

import {
  buildHonkVCard,
  buildReviewDraft,
  HONK_CARD,
  HONK_VCARD_FILENAME,
} from "@/lib/honk-digital-card";

describe("HONK digital card details", () => {
  it("uses the official booking page", () => {
    expect(HONK_CARD.bookingUrl).toBe("https://honklimousineservice.com/booking");
  });

  it("uses the supplied official social links and leaves the unverified review link unset", () => {
    expect(HONK_CARD.googleReviewUrl).toBeNull();
    expect(HONK_CARD.instagramUrl).toBe(
      "https://www.instagram.com/honklimousineservice?dmpr=MTdzdHV5MDd6aGVweg==",
    );
    expect(HONK_CARD.facebookUrl).toBe(
      "https://www.facebook.com/share/1CzSqQXS9m/?mibextid=wwXIfr",
    );
  });

  it("creates the requested importable contact file contents", () => {
    const vCard = buildHonkVCard();
    expect(HONK_VCARD_FILENAME).toBe("HONK-Limousine-Service.vcf");
    expect(vCard).toContain("BEGIN:VCARD\r\nVERSION:3.0");
    expect(vCard).toContain("FN:HONK Limousine Service");
    expect(vCard).toContain("TEL;TYPE=WORK,VOICE:+1 843 929 6113");
    expect(vCard).toContain("EMAIL;TYPE=WORK:HonkLimoservice@gmail.com");
    expect(vCard).toContain("URL:https://honklimousineservice.com/");
    expect(vCard).toContain("ADR;TYPE=WORK:;;Chicago;Chicago;Illinois;;USA");
    expect(vCard).toContain("NOTE:Professional chauffeur and luxury transportation services.");
    expect(vCard.endsWith("END:VCARD")).toBe(true);
  });

  it("builds a review draft only from the rider's own details", () => {
    expect(buildReviewDraft("an airport transfer", "The driver arrived on time."))
      .toBe("I used HONK Limousine Service for an airport transfer. The driver arrived on time.");
    expect(buildReviewDraft("", "")).toBe("");
  });
});