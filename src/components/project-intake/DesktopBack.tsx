import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { testIds } from "./testids";

export function DesktopBack({ onBack, disabled }: { onBack: () => void; disabled: boolean }) {
  return (
    <Button
      type="button"
      variant="ghost"
      data-testid={testIds.desktopBack}
      onClick={onBack}
      disabled={disabled}
      className="-ml-1.5 h-11 gap-1 self-start px-1.5 pr-3 text-[15px] font-semibold hover:bg-transparent [&_svg]:size-[18px]"
    >
      <ChevronLeft aria-hidden="true" />
      Your projects
    </Button>
  );
}
