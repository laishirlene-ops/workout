import { describe, expect, it } from "vitest";
import { PRIVACY, TERMS } from "./content";
import { CONTACT_EMAIL, APP_NAME } from "../brand";

const all = (d: typeof PRIVACY) => d.sections.flatMap((s) => [s.h, ...s.p]).join("\n");

describe("legal text", () => {
  it("LG-H1 every section has a heading and text, and nothing is left as a template marker", () => {
    for (const d of [PRIVACY, TERMS]) {
      expect(d.sections.length).toBeGreaterThan(7);
      for (const s of d.sections) { expect(s.h.length).toBeGreaterThan(2); expect(s.p.length).toBeGreaterThan(0); s.p.forEach((t) => expect(t.trim().length).toBeGreaterThan(5)); }
      expect(all(d)).not.toMatch(/\{\{|undefined|\[object/);
    }
  });
  it("LG-H2 the privacy policy matches what the free app really does (nothing collected, no accounts)", () => {
    const t = all(PRIVACY);
    for (const word of ["never uploaded", "Netlify", "no accounts", "under 13", CONTACT_EMAIL]) expect(t.toLowerCase()).toContain(word.toLowerCase());
    expect(t).not.toMatch(/Stripe|Supabase|subscription/i);
  });
  it("LG-H3 the terms cover safety, free use, governing law and contact", () => {
    const t = all(TERMS);
    for (const word of ["Play safely", "free to use", "Governing law", "not medical", CONTACT_EMAIL, APP_NAME]) expect(t.toLowerCase()).toContain(word.toLowerCase());
  });
});
