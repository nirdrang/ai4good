import { useEffect, useState } from "react";
import {
  ArrowRight,
  Check,
  FileText,
  Leaf,
  Plus,
  ShieldCheck,
  Upload,
  X,
} from "lucide-react";
import type { DiscoveryPort } from "@/components/discovery";
import { SCREEN, TEXT } from "@/components/discovery/a11y";
import { confirmationCurrent, fileTookLine, topicSettled } from "@/components/discovery/model";
import type { BriefSnapshot, DiscoveryFile, DiscoveryState, DiscoveryUsage } from "@/lib/discovery-stream";
import {
  Badge,
  Button,
  Empty,
  Next,
  PageTitle,
  Stages,
  phaseLabel,
  type Route,
  type ScreenProps,
} from "./components";
import { SAMPLE_ACCOUNT } from "./givens";
import { invalidateApproval, usd } from "./model";

export function Dashboard({
  state,
  navigate,
  discovery,
}: ScreenProps & { discovery: DiscoveryState }) {
  const submitted = state.phase === "under-review";
  const finished = confirmationCurrent(discovery.brief, discovery.confirmation);
  const next = submitted || finished ? "publish" : state.phase === "intake" ? "intake" : "discovery";
  return (
    <>
      <PageTitle
        eyebrow="Harbor Community Kitchen"
        title={`Good morning, ${SAMPLE_ACCOUNT.name.split(" ")[0]}.`}
        action={
          <Button testId="dashboard-continue" variant="primary" onClick={() => navigate(next)}>
            <Next>{submitted ? "View review status" : "Continue your project"}</Next>
          </Button>
        }
      >
        Small tools. More time for the people you help.
      </PageTitle>
      <div className="summary-grid">
        <div className="summary-stat">
          <span>Your projects</span>
          <strong>1</strong>
          <small>
            {submitted ? "Waiting for a person to review" : "Taking shape, one step at a time"}
          </small>
        </div>
        <div className="summary-stat">
          <span>Needs your attention</span>
          <strong>{submitted ? "0" : "1"}</strong>
          <small>
            {submitted
              ? "You're up to date"
              : finished
                ? "Find a volunteer match"
                : "Continue shaping your first version"}
          </small>
        </div>
        <div className="summary-stat">
          <span>Project credit available</span>
          <strong>{usd(discovery.usage.availableMicros)}</strong>
          <small>Free Discovery turns are used first</small>
        </div>
      </div>
      <div className="dashboard-grid">
        <section>
          <div className="section-heading">
            <h2>Your project</h2>
            <button
              className="text-button"
              data-testid="view-all-projects"
              onClick={() => navigate("projects")}
            >
              View all
              <ArrowRight size={14} />
            </button>
          </div>
          <article
            className="panel project-card"
            data-testid="project-card"
            data-testkey="volunteer-scheduling"
          >
            <div className="project-card-top">
              <span className="project-icon">
                <Leaf size={24} />
              </span>
              <Badge tone={submitted ? "amber" : "green"}>{phaseLabel[state.phase]}</Badge>
            </div>
            <h2>{state.intake.title || "Your new project"}</h2>
            <p>{state.intake.outcome || "Describe the change you want to make."}</p>
            <div className="project-meta">
              <span>
                <span className="status-dot" />
                Community support
              </span>
              <span>Harbor Community Kitchen</span>
            </div>
            <div className="project-next">
              <div>
                <span className="small muted">NEXT STEP</span>
                <h3>
                  {submitted
                    ? "A person reviews your scope"
                    : finished
                      ? "Find a volunteer match"
                      : state.phase === "intake"
                        ? "Tell us about the need"
                        : "Shape the first version"}
                </h3>
                <p className="small muted">
                  {submitted
                    ? "Your project becomes public only after approval."
                    : "Your answers help define a useful, manageable tool."}
                </p>
              </div>
              <Button testId="continue-project-card" onClick={() => navigate(next)}>
                <Next>{submitted ? "View status" : "Continue"}</Next>
              </Button>
            </div>
          </article>
          <section className="panel quiet-panel">
            <div className="section-heading">
              <h2>A small first version goes a long way.</h2>
              <span className="line-art">
                <Leaf size={48} strokeWidth={1} />
              </span>
            </div>
            <p>
              Start with the process that takes the most time. A volunteer can help turn a clear,
              small scope into a tool your team owns.
            </p>
            <button
              className="text-button"
              data-testid="dashboard-review-intake"
              onClick={() => navigate("intake")}
            >
              Review your project need
              <ArrowRight size={14} />
            </button>
          </section>
        </section>
        <aside className="panel next-steps">
          <h2>What happens next</h2>
          <ol>
            {[
              { title: "Describe your need", body: "Tell us what your team does today." },
              { title: "Shape a clear scope", body: "Answer questions and confirm the brief." },
              { title: "Get a human review", body: "A person checks fit before publication." },
              { title: "Meet a volunteer", body: "We help coordinate a match for your project." },
            ].map((step, i) => (
              <li key={step.title}>
                <span
                  className={
                    i === 0 && state.phase !== "intake" ? "step-bullet complete" : "step-bullet"
                  }
                >
                  {i === 0 && state.phase !== "intake" ? <Check size={13} /> : i + 1}
                </span>
                <div>
                  <h3>{step.title}</h3>
                  <p>{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="small muted footnote">
            <ShieldCheck size={18} />
            <p>
              You keep ownership of your tool. The code is public and open source. Delivery is not
              guaranteed.
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}

export function Projects({ state, navigate }: ScreenProps) {
  return (
    <>
      <PageTitle eyebrow="Your workspace" title="My projects">
        Every project, including completed and cancelled work, belongs here.
      </PageTitle>
      <div className="panel project-list" data-testid="project-list">
        <div
          className="project-row"
          data-testid="project-list-item"
          data-testkey="volunteer-scheduling"
        >
          <span className="project-icon">
            <Leaf size={22} />
          </span>
          <div className="grow">
            <h2>{state.intake.title || "Untitled project"}</h2>
            <p className="small muted">Harbor Community Kitchen · Private until approved</p>
          </div>
          <Badge tone="green">{phaseLabel[state.phase]}</Badge>
          <Button
            testId="open-project"
            onClick={() =>
              navigate(
                state.phase === "intake"
                  ? "intake"
                  : state.phase === "under-review"
                    ? "publish"
                    : "discovery",
              )
            }
          >
            <Next>Open project</Next>
          </Button>
        </div>
      </div>
      <p className="small muted">One sample project is available in this first design pass.</p>
    </>
  );
}

export function Intake({ state, setState, navigate, notify }: ScreenProps) {
  function field(name: keyof typeof state.intake, value: string) {
    setState((current) => ({
      ...invalidateApproval(current),
      phase: current.phase === "intake" ? "intake" : "discovery",
      intake: { ...current.intake, [name]: value },
      answers: {},
      drafts: {},
      summary: null,
    }));
  }
  return (
    <>
      <PageTitle eyebrow="Your project / Intake" title="What could work better?">
        Describe the need in your own words. You don't need a technical specification.
      </PageTitle>
      <Stages current={0} />
      <div className="form-grid">
        <form
          className="panel intake-form"
          onSubmit={(event) => {
            event.preventDefault();
            setState((current) => ({
              ...invalidateApproval(current),
              answers: {},
              drafts: {},
              history: [],
              summary: null,
            }));
            navigate("discovery");
            notify("Project need saved. Discovery is ready.");
          }}
        >
          <h2>Tell us about the work</h2>
          <label className="field">
            Project name
            <input
              data-testid="project-title"
              required
              maxLength={80}
              value={state.intake.title}
              onChange={(e) => field("title", e.target.value)}
            />
            <span className="field-help">A short name your team will recognise.</span>
          </label>
          <label className="field">
            What problem do you want to solve?
            <textarea
              data-testid="project-need"
              required
              minLength={20}
              rows={5}
              value={state.intake.need}
              onChange={(e) => field("need", e.target.value)}
            />
            <span className="field-help">
              How do you do this today? Where does it take too much time?
            </span>
          </label>
          <label className="field">
            Who will use the tool?
            <textarea
              data-testid="project-users"
              required
              rows={2}
              value={state.intake.users}
              onChange={(e) => field("users", e.target.value)}
            />
          </label>
          <label className="field">
            What would a useful first version change?
            <textarea
              data-testid="project-outcome"
              required
              rows={2}
              value={state.intake.outcome}
              onChange={(e) => field("outcome", e.target.value)}
            />
          </label>
          {state.history.length > 0 && (
            <p className="callout warning">
              Starting Discovery again replaces the sample conversation and reopens the brief.
              Previous usage stays recorded.
            </p>
          )}
          <div className="form-footer">
            <span className="small muted">Saved in this browser</span>
            <Button testId="start-discovery" variant="primary" type="submit">
              <Next>{state.history.length ? "Restart Discovery" : "Continue to Discovery"}</Next>
            </Button>
          </div>
        </form>
        <aside>
          <section className="panel">
            <h2>A useful starting point</h2>
            <p>
              A small internal tool, such as a scheduling tool, directory, or tracker, is a good
              place to start.
            </p>
            <p className="small muted">
              Leave payments, complex integrations, and sensitive beneficiary data out of your first
              scope.
            </p>
          </section>
          <section className="panel reference-panel">
            <h2>
              Reference files <span className="muted small">Optional</span>
            </h2>
            <p className="small muted">
              Share a blank form or a sample spreadsheet. Use fictional data in this mock.
            </p>
            <label className="upload-control">
              <Upload size={18} />
              Choose sample files
              <input
                data-testid="reference-file-upload"
                type="file"
                multiple
                onChange={(event) => {
                  const files = Array.from(event.target.files ?? []).map((file) => ({
                    name: file.name,
                    size: file.size,
                  }));
                  setState((current) => ({ ...current, files: [...current.files, ...files] }));
                  event.target.value = "";
                  notify("File names added to the fixture. File contents are not uploaded.");
                }}
              />
            </label>
            <ul className="file-list" data-testid="reference-files">
              {state.files.map((file, index) => (
                <li key={`${file.name}-${index}`}>
                  <FileText size={15} />
                  <span className="grow">
                    {file.name}
                    <small>{Math.max(1, Math.round(file.size / 1024))} KB</small>
                  </span>
                  <button
                    type="button"
                    className="icon-button"
                    data-testid="remove-reference-file"
                    data-testkey={String(index)}
                    aria-label={`Remove ${file.name}`}
                    onClick={() =>
                      setState((current) => ({
                        ...current,
                        files: current.files.filter((_, i) => i !== index),
                      }))
                    }
                  >
                    <X size={14} />
                  </button>
                </li>
              ))}
            </ul>
            <p className="small muted">Attachments use no AI turns.</p>
          </section>
        </aside>
      </div>
    </>
  );
}

function briefLines(brief: BriefSnapshot, files: readonly DiscoveryFile[]): string[] {
  const lines = [brief.need.text];
  if (brief.usersToday) lines.push(brief.usersToday.text);
  for (const topic of brief.topics) {
    lines.push(
      topic.state.kind === "agreed" && topicSettled(topic)
        ? `${topic.title}: ${topic.state.answer}`
        : `${topic.title}: ${TEXT.review.stillToDecide}`,
    );
  }
  if (brief.successMeasure) lines.push(brief.successMeasure.text);
  for (const file of files) lines.push(fileTookLine(file));
  return lines;
}

export function Publish({
  state,
  navigate,
  port,
  onFindVolunteer,
}: ScreenProps & { port: DiscoveryPort; onFindVolunteer(): void }) {
  const [discovery, setDiscovery] = useState<DiscoveryState | null>(null);
  useEffect(() => {
    let live = true;
    port.load().then(
      (result) => {
        if (!live || !result.ok) return;
        setDiscovery(result.value);
      },
      () => {
        /* The screen keeps the loading line. */
      },
    );
    return () => {
      live = false;
    };
  }, [port]);
  const confirmed = discovery !== null && confirmationCurrent(discovery.brief, discovery.confirmation);
  const published = discovery?.published === true;
  const shown = published ? discovery?.publishedBrief : discovery?.brief;
  return (
    <>
      <PageTitle
        eyebrow="Your project / Volunteer match"
        title={published ? TEXT.review.statusPublished : SCREEN.findVolunteer.name}
      >
        {published ? TEXT.review.publishedBanner : TEXT.review.nextVolunteerBody}
      </PageTitle>
      <Stages current={confirmed || published ? 2 : 1} />
      <div className="review-layout">
        <section className="panel publish-card">
          <span className="large-status">
            <ShieldCheck size={30} />
          </span>
          <Badge tone={published || confirmed ? "green" : "amber"}>
            {!discovery
              ? "Loading Discovery"
              : published
                ? TEXT.review.statusPublishedChip
                : confirmed
                  ? TEXT.review.statusSaved
                  : "Planning chat not finished"}
          </Badge>
          <h2>{discovery ? discovery.project.title : state.intake.title || "Your project"}</h2>
          {shown && (confirmed || published) ? (
            briefLines(shown, discovery?.files ?? []).map((line, index) => (
              <p key={`${index}:${line}`} style={{ whiteSpace: "pre-wrap" }}>
                {line}
              </p>
            ))
          ) : (
            <p>{state.intake.outcome}</p>
          )}
          <div className="publish-checks">
            <p>
              <Check size={16} />
              Your organisation keeps ownership of the tool.
            </p>
            <p>
              <Check size={16} />
              The project code will be public under the MIT licence.
            </p>
            <p>
              <Check size={16} />A person at ai4good reviews the project after it is published.
            </p>
          </div>
          {published && !confirmed ? <p className="callout">{TEXT.review.publishedChange(SCREEN.finish.name)}</p> : null}
          {published ? (
            <div className="callout" data-testid="publish-status">
              <strong>{TEXT.review.publishedTitle}</strong>
              <p>{TEXT.review.publishedBody}</p>
            </div>
          ) : confirmed ? (
            <Button testId="publish-find-volunteer" variant="primary" onClick={onFindVolunteer}>
              <Next>{SCREEN.findVolunteer.name}</Next>
            </Button>
          ) : discovery ? (
            <p className="callout warning">Finish the planning chat before a volunteer can see your project.</p>
          ) : null}
          <Button testId="publish-view-scope" variant="quiet" onClick={() => navigate("discovery-review")}>
            View your brief
          </Button>
        </section>
      </div>
    </>
  );
}

export function Funding({
  usage,
  navigate,
  notify,
  onPurchase,
  returnTo,
}: {
  usage: DiscoveryUsage;
  navigate: (next: Route) => void;
  notify: (message: string) => void;
  onPurchase: (amountMicros: number) => void;
  returnTo: Route;
}) {
  const [amount, setAmount] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [receipt, setReceipt] = useState<number | null>(null);
  const [purchases, setPurchases] = useState<{ id: number; amount: number }[]>([]);
  return (
    <>
      <PageTitle eyebrow="Your project / Credit" title="Credit for your project">
        Free Discovery turns are always used first. Paid credit covers actual AI usage after that.
      </PageTitle>
      <div className="form-grid">
        <form
          className="panel credit-form"
          onSubmit={(event) => {
            event.preventDefault();
            const value = Number(amount);
            if (!Number.isFinite(value) || value < 50 || !agreed) return;
            const micros = Math.round(value * 1_000_000);
            onPurchase(micros);
            setPurchases((current) => [...current, { id: current.length + 1, amount: micros }]);
            setReceipt(micros);
            setAmount("");
            setAgreed(false);
            notify("Sample credit added. No payment was taken.");
          }}
        >
          <Badge>Simulated checkout</Badge>
          <h2>Add project credit</h2>
          <p>
            Start small. Credit can be fully spent without a finished tool. Unused project credit stays
            in the platform for your projects.
          </p>
          <label className="field">
            Amount in USD
            <div className="amount-field">
              <span>$</span>
              <input
                data-testid="credit-amount"
                type="number"
                inputMode="decimal"
                min="50"
                max="1000"
                step="0.01"
                required
                placeholder="Enter amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            <span className="field-help">
              $50 minimum. This mock supports purchases up to $1,000.
            </span>
          </label>
          <label className="checkbox-field">
            <input
              data-testid="credit-acknowledgment"
              type="checkbox"
              required
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
            />
            <span>
              I understand that credit is not refundable as cash and does not guarantee delivery.
            </span>
          </label>
          <Button
            testId="confirm-demo-top-up"
            variant="primary"
            type="submit"
            disabled={!agreed || Number(amount) < 50}
          >
            <Plus size={16} />
            Add sample credit
          </Button>
          <p className="small muted">
            This checkout uses fixtures. It takes no payment and asks for no card details.
          </p>
          {receipt !== null && (
            <div className="callout success" role="status" data-testid="credit-purchase-receipt">
              <strong>{usd(receipt)} added to the sample balance.</strong>
            <p>Daily free turns stay unchanged.</p>
            </div>
          )}
          <Button
            testId="credit-return-to-project"
            variant="quiet"
            onClick={() => navigate(returnTo)}
          >
            <Next>Return to your project</Next>
          </Button>
        </form>
        <aside className="panel credit-overview">
          <h2>Current project credit</h2>
          <p className="large-balance">{usd(usage.availableMicros)}</p>
          <dl className="balance-list">
            <div>
              <dt>Available in Discovery</dt>
              <dd>{usd(usage.availableMicros)}</dd>
            </div>
            <div>
              <dt>Usage pending</dt>
              <dd>{usd(usage.reservedMicros)}</dd>
            </div>
          </dl>
          <hr />
          <h3>Recent sample purchases</h3>
          {purchases.length ? (
            <ul className="purchase-list">
              {purchases.map((p) => (
                <li key={p.id}>
                  <span>Sample top-up {p.id}</span>
                  <strong>{usd(p.amount)}</strong>
                </li>
              ))}
            </ul>
          ) : (
            <Empty title="No purchases yet">The initial $10 is a remaining sample balance.</Empty>
          )}
        </aside>
      </div>
    </>
  );
}
