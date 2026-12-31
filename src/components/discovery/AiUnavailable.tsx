import { Button } from "@/components/ui/button";
import { TEXT } from "./a11y";

export function AiUnavailable({ onRetry = () => location.reload() }: { onRetry?: () => void }) {
  return (
    <section role="alert" className="mx-auto flex max-w-md flex-col gap-3 py-8">
      <h1 className="m-0 text-xl font-semibold">{TEXT.aiUnavailable.title}</h1>
      <p className="m-0 text-sm">{TEXT.aiUnavailable.body}</p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" className="min-h-11" onClick={onRetry}>
          {TEXT.aiUnavailable.retry}
        </Button>
        <Button asChild variant="outline" className="min-h-11">
          <a href="/">{TEXT.refused.home}</a>
        </Button>
      </div>
    </section>
  );
}
