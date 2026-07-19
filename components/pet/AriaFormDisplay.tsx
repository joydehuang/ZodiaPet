import { AriaElement, ARIA_FORMS } from "@/data/aria-forms";
import { cn } from "@/lib/utils";

export function AriaFormDisplay({
  ariaImage = "/pets/aria/aria-transparent.png",
  ariaName = "Aria",
  element,
  className,
  showLabel = true,
}: {
  ariaImage?: string;
  ariaName?: string;
  element: AriaElement;
  className?: string;
  showLabel?: boolean;
}) {
  const form = ARIA_FORMS[element];

  return (
    <div
      className={cn(
        "relative isolate overflow-hidden bg-brand-cosmic",
        className,
      )}
    >
      <img
        src={form.backgroundImage}
        alt=""
        aria-hidden
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-brand-cosmic/70 via-transparent to-brand-cosmic/10" />
      <img
        src={ariaImage}
        alt={`${ariaName} in ${form.formName}`}
        className="relative z-10 h-full w-full object-cover drop-shadow-[0_18px_22px_rgba(5,8,26,.55)]"
      />
      {showLabel && (
        <span
          className="absolute bottom-3 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full border border-white/15 bg-brand-cosmic/70 px-3 py-1.5 text-[9px] font-bold uppercase tracking-[.14em] backdrop-blur-lg"
          style={{ color: form.accent }}
        >
          {form.symbol} {form.formName}
        </span>
      )}
    </div>
  );
}
