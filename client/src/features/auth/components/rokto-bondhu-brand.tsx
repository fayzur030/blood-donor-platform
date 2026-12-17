export function RoktoBondhuBrand() {
  return (
    <div className="flex items-center gap-3.5">
      <span className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-[0_8px_20px_-8px_color-mix(in_oklab,var(--primary)_70%,transparent)]">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="size-8">
          <path
            d="M12 2.2C12 2.2 5 9.9 5 14.4a7 7 0 1 0 14 0C19 9.9 12 2.2 12 2.2Z"
            fill="currentColor"
          />
          <path
            d="M12 17.6c-1.85-1.6-3.05-2.75-3.05-4.2a1.75 1.75 0 0 1 3.05-1 1.75 1.75 0 0 1 3.05 1c0 1.45-1.2 2.6-3.05 4.2Z"
            className="fill-primary"
          />
        </svg>
      </span>
      <span className="min-w-0">
        <span className="block font-heading text-[1.75rem] font-bold leading-none tracking-[-0.02em] text-foreground">
          Rokto<span className="text-primary">Bondhu</span>
        </span>
        <span className="mt-1.5 block text-sm text-muted-foreground">
          Give Blood. Save Lives.
        </span>
      </span>
    </div>
  );
}
