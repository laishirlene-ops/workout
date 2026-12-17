import { PRIVACY, TERMS } from "../legal/content";
import { LEGAL_EFFECTIVE_DATE } from "../brand";

export type LegalPage = "terms" | "privacy";

export function Legal({ page, onBack }: { page: LegalPage; onBack: () => void }) {
  const doc = page === "terms" ? TERMS : PRIVACY;
  const other = page === "terms" ? { href: "/privacy", label: "Privacy Policy" } : { href: "/terms", label: "Terms of Service" };
  return (
    <main className="mx-auto h-full max-w-[640px] overflow-y-auto p-4 pb-[max(24px,env(safe-area-inset-bottom))]">
      <button className="rounded-pill px-3 py-2 text-sm outline-none focus-visible:ring-4 focus-visible:ring-focus-ring" onClick={onBack}>← Back to the game</button>
      <h1 className="mt-2 text-xl">{doc.title}</h1>
      <p className="text-sm text-text-muted">Last updated: {LEGAL_EFFECTIVE_DATE}</p>
      {doc.sections.map((s) => (
        <section key={s.h} className="mt-5">
          <h2 className="text-lg">{s.h}</h2>
          {s.p.map((t, i) => <p key={i} className="mt-2 text-base font-normal leading-relaxed">{t}</p>)}
        </section>
      ))}
      <p className="mt-8"><a className="underline" href={other.href}>{other.label}</a></p>
    </main>
  );
}
