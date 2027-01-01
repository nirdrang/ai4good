import { Button } from "@/components/ui/button";
import type { AiFailure } from "../../../supabase/functions/_shared/ai-unavailable";
import { TEXT } from "./a11y";

export function TryAgain({ title, body, onRetry }: { title: string; body: string; onRetry: () => void }) {
  return (
    <section role="alert" className="mx-auto flex max-w-md flex-col gap-3 py-8">
      <h1 className="m-0 text-xl font-semibold">{title}</h1>
      <p className="m-0 text-sm">{body}</p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" className="min-h-11" onClick={onRetry}>
          {TEXT.aiFailure.retry}
        </Button>
        <Button asChild variant="outline" className="min-h-11">
          <a href="/">{TEXT.refused.home}</a>
        </Button>
      </div>
    </section>
  );
}

export function AiFailed({ failure, onRetry = () => location.reload() }: { failure: AiFailure; onRetry?: () => void }) {
  return <TryAgain title={TEXT.aiFailure.title} body={TEXT.aiFailure.body[failure]} onRetry={onRetry} />;
}
