import { Button } from "@/components/ui/button";

export function VolunteersOnly({ organisation }: { organisation: string }) {
  return (
    <main className="min-h-dvh bg-muted/40 p-4 text-foreground">
      <section
        data-testid="volunteers-only"
        className="mx-auto flex max-w-[560px] flex-col gap-3 rounded-[14px] border border-border bg-card p-5 [overflow-wrap:anywhere]"
      >
        <h1 className="text-[22px] font-bold leading-7">This page is for volunteers</h1>
        <p className="text-[15px] leading-[22px] text-foreground/80">
          You are signed in as {organisation}, an organisation account.
        </p>
        <Button
          asChild
          className="h-12 self-start rounded-[10px] bg-funds-ok px-5 text-base font-semibold text-white hover:bg-funds-ok/90"
        >
          <a data-testid="volunteers-only-home" href="/home">
            Go to your projects
          </a>
        </Button>
      </section>
    </main>
  );
}
