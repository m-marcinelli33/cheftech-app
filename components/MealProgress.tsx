import Link from "next/link";

const steps = [
  { key: "star", label: "Star", href: "/search" },
  { key: "recipe", label: "Recipe", href: "/search" },
  { key: "sides", label: "Sides", href: "/meal" },
  { key: "shop", label: "Shop", href: "" },
  { key: "cook", label: "Cook", href: "" },
] as const;

export type MealStep = (typeof steps)[number]["key"];

export default function MealProgress({ current }: { current: MealStep }) {
  const currentIndex = steps.findIndex((s) => s.key === current);

  return (
    <nav aria-label="Meal progress" className="mb-7">
      <ol className="flex items-center">
        {steps.map((step, index) => {
          const done = index < currentIndex;
          const active = index === currentIndex;
          const circle =
            "flex h-9 w-9 items-center justify-center border text-sm font-bold transition " +
            (active
              ? "border-[var(--gold)] bg-[var(--gold)] text-[var(--ink)]"
              : done
                ? "border-[var(--gold)] text-[var(--gold-light)]"
                : "border-[var(--border-strong)] text-[var(--subtle)]");
          const body = (
            <span className="flex flex-col items-center gap-1.5">
              <span className={circle}>{done ? "\u2713" : index + 1}</span>
              <span className={"text-[13px] " + (active ? "font-bold text-[var(--ivory)]" : "text-[var(--muted)]")}>
                {step.label}
              </span>
            </span>
          );
          return (
            <li key={step.key} className="flex flex-1 items-center">
              {done && step.href ? (
                <Link href={step.href} className="mx-auto" aria-label={"Back to " + step.label}>
                  {body}
                </Link>
              ) : (
                <span className="mx-auto" aria-current={active ? "step" : undefined}>
                  {body}
                </span>
              )}
              {index < steps.length - 1 && (
                <span aria-hidden="true" className={"mb-6 h-px flex-1 " + (done ? "bg-[var(--gold)]" : "bg-[var(--border-strong)]")} />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
