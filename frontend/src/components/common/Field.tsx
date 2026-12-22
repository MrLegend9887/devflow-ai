import type { ReactNode } from "react";

interface FieldProps {
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}

export function Field({ label, error, hint, children }: FieldProps) {
  return (
    <div className="grid gap-1.5">
      <label className="text-sm font-medium text-foreground">
        {label}
      </label>

      {children}

      {error && (
        <p className="text-xs text-red-400">{error}</p>
      )}

      {!error && hint && (
        <p className="text-xs text-muted-foreground">{hint}</p>
      )}
    </div>
  );
}
