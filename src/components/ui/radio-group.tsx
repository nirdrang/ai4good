import * as React from "react";
import * as RadioGroupPrimitive from "@radix-ui/react-radio-group";
import { Circle } from "lucide-react";

import { cn } from "@/lib/utils";

const ARROWS = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);

const ArrowMove = React.createContext<React.MutableRefObject<boolean> | null>(null);

// Radix checks an item on focus only while the arrow key is still down, but it moves focus in a
// timer that can run after the key is released, so the focus moves without the selection.
const RadioGroup = React.forwardRef<
  React.ElementRef<typeof RadioGroupPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Root>
>(({ className, onKeyDown, ...props }, ref) => {
  const arrowed = React.useRef(false);
  return (
    <ArrowMove.Provider value={arrowed}>
      <RadioGroupPrimitive.Root
        className={cn("grid gap-2", className)}
        onKeyDown={(event) => {
          arrowed.current =
            ARROWS.has(event.key) &&
            !event.shiftKey &&
            !event.ctrlKey &&
            !event.altKey &&
            !event.metaKey;
          onKeyDown?.(event);
        }}
        {...props}
        ref={ref}
      />
    </ArrowMove.Provider>
  );
});
RadioGroup.displayName = RadioGroupPrimitive.Root.displayName;

const RadioGroupItem = React.forwardRef<
  React.ElementRef<typeof RadioGroupPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Item>
>(({ className, onFocus, ...props }, ref) => {
  const arrowed = React.useContext(ArrowMove);
  return (
    <RadioGroupPrimitive.Item
      ref={ref}
      className={cn(
        "aspect-square h-4 w-4 rounded-full border border-primary text-primary shadow cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      onFocus={(event) => {
        onFocus?.(event);
        if (!arrowed?.current) return;
        arrowed.current = false;
        if (event.currentTarget.getAttribute("aria-checked") !== "true")
          event.currentTarget.click();
      }}
      {...props}
    >
      <RadioGroupPrimitive.Indicator className="flex items-center justify-center">
        <Circle className="h-3.5 w-3.5 fill-primary" />
      </RadioGroupPrimitive.Indicator>
    </RadioGroupPrimitive.Item>
  );
});
RadioGroupItem.displayName = RadioGroupPrimitive.Item.displayName;

export { RadioGroup, RadioGroupItem };
