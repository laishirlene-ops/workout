import { forwardRef, type ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "reward";
type Size = "md" | "lg";

const variants: Record<Variant, string> = {
  primary: "bg-accent text-on-accent hover:bg-accent-hover",
  secondary: "bg-surface text-text border border-border hover:bg-border",
  ghost: "bg-transparent text-accent hover:bg-surface",
  danger: "bg-danger text-white hover:opacity-90",
  reward: "bg-reward text-on-reward hover:brightness-95",
};
const sizes: Record<Size, string> = { md: "h-12 px-6 text-base", lg: "h-14 px-8 text-lg w-full" };

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant; size?: Size; loading?: boolean; onDark?: boolean;
};

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { variant = "primary", size = "md", loading = false, onDark = false, disabled, className = "", children, ...rest },
  ref
) {
  const ring = onDark ? "focus-visible:ring-focus-ring-hud" : "focus-visible:ring-focus-ring";
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={[
        "inline-flex items-center justify-center gap-2 rounded-pill font-sans",
        "transition duration-fast active:scale-[.98] outline-none focus-visible:ring-4",
        "disabled:opacity-50 disabled:cursor-not-allowed",
        variants[variant], sizes[size], ring, className,
      ].join(" ")}
      {...rest}
    >
      {loading && <span aria-hidden className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />}
      {children}
    </button>
  );
});
