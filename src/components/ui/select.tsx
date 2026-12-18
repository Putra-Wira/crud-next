"use client";

import { useId, type ReactNode, type SelectHTMLAttributes } from "react";
import { cn } from "@/utils/cn";

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  error?: string;
  children: ReactNode;
}

export function Select({
  label,
  error,
  id,
  required,
  className,
  children,
  ...props
}: SelectProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const errorId = `${selectId}-error`;

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={selectId}
        className="text-sm font-medium text-slate-700"
      >
        {label}{" "}
        {required ? (
          <span className="text-rose-600" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>

      <select
        id={selectId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={cn(
          "min-h-11 w-full rounded-lg border bg-white px-3 py-2 text-base sm:text-sm text-slate-900",
          "transition-colors focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-indigo-600",
          error
            ? "border-rose-500 focus-visible:outline-rose-600"
            : "border-slate-300 hover:border-slate-400",
          className
        )}
        {...props}
      >
        {children}
      </select>

      {error ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-rose-600">
          {error}
        </p>
      ) : null}
    </div>
  );
}
