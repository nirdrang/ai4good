import * as CheckboxPrimitive from "@radix-ui/react-checkbox";
import { Check } from "lucide-react";

export function Ack({
  sentence,
  checked,
  disabled = false,
  onChange,
}: {
  sentence: string;
  checked: boolean;
  disabled?: boolean;
  onChange(checked: boolean): void;
}) {
  return (
    <CheckboxPrimitive.Root
      checked={checked}
      disabled={disabled}
      onCheckedChange={(value) => onChange(value === true)}
      className="group flex min-h-11 w-full min-w-0 cursor-pointer items-start gap-2 rounded-md py-1 text-left text-sm leading-5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
    >
      <span
        aria-hidden="true"
        className="mt-0.5 grid size-4 shrink-0 place-content-center rounded-sm border border-primary shadow group-data-[state=checked]:bg-primary group-data-[state=checked]:text-primary-foreground"
      >
        <CheckboxPrimitive.Indicator>
          <Check className="size-4" />
        </CheckboxPrimitive.Indicator>
      </span>
      <span className="min-w-0 flex-1">{sentence}</span>
    </CheckboxPrimitive.Root>
  );
}
