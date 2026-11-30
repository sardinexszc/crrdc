import type { ReactNode } from "react";
import { ui } from "./styles";

// Label + control + optional hint, with a consistent required marker.
export function FormField({
  id,
  label,
  required,
  hint,
  children,
  className = "",
}: {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className={ui.label}>
        {label}
        {required && (
          <>
            <span aria-hidden="true" className="ml-0.5 text-red-700">*</span>
            <span className="sr-only"> (required)</span>
          </>
        )}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-ink-muted">{hint}</p>}
    </div>
  );
}
