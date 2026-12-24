const STEPS = [
  { key: "PENDING_PAYMENT", label: "Pedido feito" },
  { key: "PAID", label: "Pago" },
  { key: "IN_PRODUCTION", label: "Na agulha" },
  { key: "SHIPPED", label: "A caminho" },
  { key: "DELIVERED", label: "Entregue" },
];

export function OrderTimeline({ status, className = "" }: { status: string; className?: string }) {
  const current = STEPS.findIndex((s) => s.key === status);
  return (
    <ol className={`grid grid-cols-5 gap-1 ${className}`}>
      {STEPS.map((step, i) => {
        const done = i <= current;
        return (
          <li key={step.key} className="flex flex-col items-center gap-2 text-center">
            <div className="relative flex w-full items-center justify-center">
              {i > 0 && (
                <span
                  className={`absolute right-1/2 left-[-50%] top-1/2 -translate-y-1/2 border-t-[3px] ${
                    i <= current ? "border-solid border-plum" : "border-dashed border-plum/25"
                  }`}
                  aria-hidden="true"
                />
              )}
              <span
                className={`relative z-10 grid size-10 place-items-center rounded-full border-2 text-sm font-black ${
                  done ? "border-plum bg-lilac-300" : "border-plum/25 bg-cream text-plum/40"
                } ${i === current ? "shadow-pop-sm" : ""}`}
              >
                {done ? "✓" : i + 1}
              </span>
            </div>
            <span className={`text-xs font-bold sm:text-sm ${done ? "" : "text-plum/40"}`}>{step.label}</span>
          </li>
        );
      })}
    </ol>
  );
}
