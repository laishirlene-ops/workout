import { useEffect, useRef, useState } from "react";
import { Button } from "../ui/Button";

const STEPS = [
  { icon: "📱", title: "Prop up your phone", text: "Lean it against something steady so the front camera can see all of you, from head to toe." },
  { icon: "↔️", title: "Give yourself room", text: "Step back about two metres and clear the space around you. Warm up gently, and stop if anything hurts." },
  { icon: "🏃", title: "Move to play", text: "Run on the spot, hop, duck, step sideways, flap your arms. Your camera video stays on your device." },
];

export function Onboarding({ onDone, onBack }: { onDone: () => void; onBack: () => void }) {
  const [i, setI] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const last = i === STEPS.length - 1;
  const s = STEPS[i];
  useEffect(() => { heading.current?.focus(); }, [i]); // keep keyboard and screen reader users oriented

  return (
    <main className="mx-auto flex h-full max-w-[480px] flex-col gap-5 p-4 pb-[max(16px,env(safe-area-inset-bottom))]">
      <button className="self-end rounded-pill px-3 py-2 text-sm outline-none focus-visible:ring-4 focus-visible:ring-focus-ring" onClick={onDone}>Skip</button>
      <section aria-roledescription="step" aria-label={`Step ${i + 1} of ${STEPS.length}`} className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
        <div aria-hidden className="text-[72px]">{s.icon}</div>
        <h1 ref={heading} tabIndex={-1} className="text-xl outline-none">{s.title}</h1>
        <p className="text-base font-normal text-text-muted">{s.text}</p>
        <p aria-hidden className="text-sm text-text-muted">{i + 1} / {STEPS.length}</p>
      </section>
      <Button size="lg" onClick={() => (last ? onDone() : setI(i + 1))}>{last ? "Let's go" : "Next"}</Button>
      <Button size="lg" variant="ghost" onClick={() => (i === 0 ? onBack() : setI(i - 1))}>Back</Button>
    </main>
  );
}
