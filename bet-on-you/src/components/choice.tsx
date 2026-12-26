"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { cn } from "@/lib/utils";

/** A row of big tappable options. Behaves as a radio group. */
export function Choice<T extends string | number>({ label, value, options, onChange, className }: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <RadioGroup aria-label={label} value={value} onValueChange={(v) => onChange(v as T)} className={cn("flex flex-wrap gap-2", className)}>
      {options.map((o) => (
        <Radio.Root
          key={o.value}
          value={o.value}
          nativeButton
          render={<button type="button" />}
          className="min-h-11 min-w-12 rounded-lg border border-input px-3.5 font-bold transition-colors hover:bg-felt-raised data-checked:border-slip data-checked:bg-slip data-checked:text-slip-ink data-checked:hover:bg-slip-shade"
        >
          {o.label}
        </Radio.Root>
      ))}
    </RadioGroup>
  );
}
