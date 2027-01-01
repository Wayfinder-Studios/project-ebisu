import { cn } from "@/lib/utils";

/** Campus booth awning & ticket-notch mark in current theme tokens. */
function EbisuMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className={cn("size-7 shrink-0", className)}
    >
      <rect width="28" height="28" rx="7" className="fill-primary" />
      <path
        d="M5.5 10.5C5.5 9.67157 6.17157 9 7 9H21C21.8284 9 22.5 9.67157 22.5 10.5V12C22.5 13.1046 21.6046 14 20.5 14C19.3954 14 18.5 13.1046 18.5 12C18.5 13.1046 17.6046 14 16.5 14C15.3954 14 14.5 13.1046 14.5 12C14.5 13.1046 13.6046 14 12.5 14C11.3954 14 10.5 13.1046 10.5 12C10.5 13.1046 9.60457 14 8.5 14C7.39543 14 6.5 13.1046 6.5 12H5.5V10.5Z"
        className="fill-primary-foreground"
      />
      <path
        d="M7.5 16.25H20.5V19.5C20.5 20.0523 20.0523 20.5 19.5 20.5H8.5C7.94772 20.5 7.5 20.0523 7.5 19.5V16.25Z"
        className="fill-primary-foreground/90"
      />
      <circle cx="20.5" cy="7.5" r="2" className="fill-brand-accent" />
    </svg>
  );
}

export { EbisuMark };
