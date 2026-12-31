import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import type { AccountType } from "@/components/sign-in";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ai4good" },
      {
        name: "description",
        content:
          "Software for nonprofits, built by volunteer developers. Tell us what your organisation needs. A volunteer developer builds it for you with AI tools.",
      },
    ],
  }),
  component: Index,
});

const STEPS = [
  {
    title: "Describe what you need",
    text: "Answer questions in a planning chat. AI helps turn your answers into a clear plan.",
  },
  {
    title: "A volunteer builds it",
    text: "A volunteer developer takes on your project and builds the app.",
  },
  {
    title: "The app is yours",
    text: "The code is open source, and your organisation owns it.",
  },
];

const SIGN_UPS: { as: AccountType; label: string; sub: string }[] = [
  { as: "ngo", label: "Sign up as a nonprofit", sub: "Get software built for your organisation." },
  {
    as: "volunteer",
    label: "Sign up as a volunteer developer",
    sub: "Build software for nonprofits.",
  },
];

const textLink =
  "inline-flex min-h-11 items-center text-[15px] font-semibold text-foreground underline underline-offset-4 focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

function Index() {
  return (
    <div className="min-h-dvh bg-muted/50 text-foreground">
      <header className="flex h-15 items-center border-b border-border bg-background px-4 md:px-10">
        <span className="text-base font-bold tracking-wide text-green-800">ai4good</span>
        <Link to="/sign-in" data-testid="start-sign-in" className={`${textLink} ml-auto px-1`}>
          Sign in
        </Link>
      </header>
      <main className="mx-auto box-border flex w-full max-w-[560px] flex-col gap-8 px-4 pt-8 pb-12 md:px-10 md:pt-14 md:pb-16">
        <div className="flex flex-col gap-3">
          <h1 className="text-[28px] leading-9 font-bold md:text-[34px] md:leading-[42px]">
            Software for nonprofits, built by volunteer developers
          </h1>
          <p className="text-[17px] leading-[26px] text-muted-foreground">
            Tell us what your organisation needs. A volunteer developer builds it for you with AI
            tools.
          </p>
        </div>

        <section aria-labelledby="how-it-works" className="flex flex-col gap-4">
          <h2 id="how-it-works" className="text-xl font-bold">
            How it works
          </h2>
          <ol data-testid="start-steps" className="flex flex-col gap-3">
            {STEPS.map((step, index) => (
              <li
                key={step.title}
                className="flex gap-3.5 rounded-xl border border-border bg-background p-4"
              >
                <span
                  aria-hidden="true"
                  className="flex size-8 shrink-0 items-center justify-center rounded-full bg-green-800 text-[15px] font-bold text-white"
                >
                  {index + 1}
                </span>
                <span className="flex flex-col gap-1">
                  <span className="text-base font-semibold">{step.title}</span>
                  <span className="text-[15px] leading-[22px] text-muted-foreground">
                    {step.text}
                  </span>
                </span>
              </li>
            ))}
          </ol>
          <p className="text-[15px] leading-[22px] text-muted-foreground">
            ai4good is run as a nonprofit. Volunteers give their time, so we can&rsquo;t promise a
            finish date.
          </p>
        </section>

        <div className="flex flex-col gap-3">
          {SIGN_UPS.map((entry) => {
            const primary = entry.as === "ngo";
            return (
              <Button
                key={entry.as}
                asChild
                variant={primary ? "default" : "outline"}
                className={`h-auto min-h-16 w-full flex-col gap-0.5 rounded-lg px-4 py-3 whitespace-normal ${
                  primary ? "" : "border-muted-foreground bg-background"
                }`}
              >
                <Link
                  to="/sign-in"
                  search={{ step: "sign-up", as: entry.as }}
                  data-testid={`start-signup-${entry.as}`}
                >
                  <span className="text-base font-semibold">{entry.label}</span>
                  <span
                    className={`text-sm font-normal ${
                      primary ? "text-primary-foreground/85" : "text-muted-foreground"
                    }`}
                  >
                    {entry.sub}
                  </span>
                </Link>
              </Button>
            );
          })}
          <p className="text-center text-[15px] text-muted-foreground">
            Already have an account?{" "}
            <Link to="/sign-in" data-testid="start-sign-in-bottom" className={textLink}>
              Sign in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
