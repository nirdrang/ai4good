import { Button } from "@/components/ui/button";

export function WrongAccount({
  testId,
  heading,
  line,
  home,
}: {
  testId: string;
  heading: string;
  line: string;
  home: { href: string; label: string };
}) {
  return (
    <main className="min-h-dvh bg-muted/40 p-4 text-foreground">
      <section
        data-testid={testId}
        className="mx-auto flex max-w-[560px] flex-col gap-3 rounded-[14px] border border-border bg-card p-5 [overflow-wrap:anywhere]"
      >
        <h1 className="text-[22px] font-bold leading-7">{heading}</h1>
        <p className="text-[15px] leading-[22px] text-foreground/80">{line}</p>
        <Button
          asChild
          className="h-12 self-start rounded-[10px] bg-funds-ok px-5 text-base font-semibold text-white hover:bg-funds-ok/90"
        >
          <a data-testid={`${testId}-home`} href={home.href}>
            {home.label}
          </a>
        </Button>
      </section>
    </main>
  );
}
