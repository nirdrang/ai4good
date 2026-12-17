import { useEffect, useId, useRef, useState, type ReactNode, type RefObject } from "react";
import * as CheckboxPrimitive from "@radix-ui/react-checkbox";
import { Check } from "lucide-react";
import type { DiscoveryState, Importance } from "@/lib/discovery-stream";
import { AccountDialog } from "@/components/account/AccountDialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { IMPORTANCE, NAME, SCREEN, TEXT } from "./a11y";
import { DiscoveryDocument } from "./DiscoveryDocument";
import {
  confirmationCurrent,
  dataTierOf,
  fileTookLine,
  quotedList,
  type OpenReviewItem,
  type ReviewSection,
} from "./model";
import type { DiscoveryPort } from "./port";
import { Refused } from "./Refused";
import { AccountLimits, LimitsDialog, LimitsSide } from "./ReplyLimits";
import type { DiscoveryAccount } from "./DiscoveryScreen";
import { useBackCloses } from "./use-back-closes";
import { useIsPhone } from "./use-is-phone";
import { useDiscoveryReview, type DiscoveryReviewController } from "./use-discovery";

export function DiscoveryReview({
  port,
  account,
  onBackToChat,
  onBuyFuel,
  showLimits = null,
  showPreview = false,
  draftKey = null,
}: {
  port: DiscoveryPort;
  account: DiscoveryAccount;
  onBackToChat(questionId: string | null): void;
  onBuyFuel?: () => void;
  showLimits?: number | null;
  showPreview?: boolean;
  draftKey?: string | null;
}) {
  const [loaded, setLoaded] = useState<DiscoveryState | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    port.load().then(
      (result) => {
        if (!live) return;
        if (result.ok) setLoaded(result.value);
        else setFailure(result.refusal.reason);
      },
      (error: unknown) => {
        if (!live) return;
        setFailure(error instanceof Error ? error.message : "The planning chat did not load.");
      },
    );
    return () => {
      live = false;
    };
  }, [port]);
  if (failure) return <Refused />;
  if (!loaded) return <p>Loading the planning chat.</p>;
  return (
    <Loaded
      port={port}
      account={account}
      initial={loaded}
      onBackToChat={onBackToChat}
      onBuyFuel={onBuyFuel}
      showLimits={showLimits}
      showPreview={showPreview}
      draftKey={draftKey}
    />
  );
}

function Loaded({
  port,
  account,
  initial,
  onBackToChat,
  onBuyFuel,
  showLimits,
  showPreview,
  draftKey,
}: {
  port: DiscoveryPort;
  account: DiscoveryAccount;
  initial: DiscoveryState;
  onBackToChat(questionId: string | null): void;
  onBuyFuel?: () => void;
  showLimits: number | null;
  showPreview: boolean;
  draftKey: string | null;
}) {
  const phone = useIsPhone();
  const review = useDiscoveryReview(port, initial, draftKey);
  const [seenRevision, setSeenRevision] = useState<number | null>(null);
  const [previewing, setPreviewing] = useState(showPreview);
  const [limitsOpen, setLimitsOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  useBackCloses(phone && (limitsOpen || accountOpen), () => {
    setAccountOpen(false);
    setLimitsOpen(false);
  });
  useEffect(() => {
    if (showLimits !== null) setLimitsOpen(true);
  }, [showLimits]);
  const finished = confirmationCurrent(review.brief, review.confirmation);
  const accountMenu = (
    <AccountMenu
      account={account}
      organizationName={review.project.organizationName}
      freeLeft={review.usage.dailyLeft}
      open={accountOpen}
      onOpenChange={setAccountOpen}
      onOpenLimits={() => setLimitsOpen(true)}
    />
  );
  const showStatus = finished && seenRevision !== review.confirmation?.revision;
  const limitsProps = {
    usage: review.usage,
    back: SCREEN.backToReview.name,
    onBuyFuel,
    onClose: () => setLimitsOpen(false),
  };
  const limitsSide = limitsOpen && !phone && !showStatus ? <LimitsSide {...limitsProps} /> : null;
  const limitsDialog = limitsOpen && !limitsSide ? <LimitsDialog {...limitsProps} /> : null;
  const banner = finished ? <SavedBanner published={review.published} onBack={() => setSeenRevision(null)} /> : null;
  const notice = !finished && review.published ? <PublishedChange /> : null;
  return (
    <>
      {showStatus ? (
        <Finished
          review={review}
          account={accountMenu}
          previewing={previewing}
          onPreview={setPreviewing}
          onBackToChat={onBackToChat}
          onSeeBrief={() => setSeenRevision(review.confirmation?.revision ?? null)}
        />
      ) : phone ? (
        <PhoneReview review={review} account={accountMenu} banner={banner ?? notice} confirm={!banner} onBackToChat={onBackToChat} />
      ) : (
        <DesktopReview
          review={review}
          account={accountMenu}
          banner={banner ?? notice}
          confirm={!banner}
          side={limitsSide}
          onBackToChat={onBackToChat}
        />
      )}
      {limitsDialog}
    </>
  );
}

function AccountMenu({
  account,
  organizationName,
  freeLeft,
  open,
  onOpenChange,
  onOpenLimits,
}: {
  account: DiscoveryAccount;
  organizationName: string;
  freeLeft: number;
  open: boolean;
  onOpenChange(open: boolean): void;
  onOpenLimits(): void;
}) {
  return (
    <AccountDialog
      viewer={{ name: account.name, email: account.email, orgName: organizationName }}
      open={open}
      disabled={false}
      onOpenChange={onOpenChange}
      onSignOut={account.onSignOut}
    >
      <AccountLimits
        left={freeLeft}
        onOpen={() => {
          onOpenChange(false);
          onOpenLimits();
        }}
      />
    </AccountDialog>
  );
}

function headingOf(review: DiscoveryReviewController): string {
  if (review.published) return TEXT.review.heading.published;
  return confirmationCurrent(review.brief, review.confirmation) ? TEXT.review.heading.saved : TEXT.review.heading.open;
}

function SavedBanner({ published, onBack }: { published: boolean; onBack(): void }) {
  return (
    <div data-testid="saved-banner" className="flex flex-col gap-2 rounded-lg bg-usage-ok/15 p-3">
      <p className="m-0 text-sm">{published ? TEXT.review.publishedBanner : TEXT.review.savedBanner}</p>
      <Button
        type="button"
        variant="outline"
        data-testid="back-to-status"
        className="h-auto min-h-11 self-start whitespace-normal"
        onClick={onBack}
      >
        {TEXT.review.backToStatus}
      </Button>
    </div>
  );
}

function PublishedChange() {
  return (
    <p data-testid="published-change" role="status" className="m-0 rounded-lg bg-usage-ok/15 p-3 text-sm">
      {TEXT.review.publishedChange(SCREEN.finish.name)}
    </p>
  );
}

function DesktopReview({
  review,
  account,
  banner,
  confirm,
  side,
  onBackToChat,
}: {
  review: DiscoveryReviewController;
  account: ReactNode;
  banner: ReactNode;
  confirm: boolean;
  side: ReactNode;
  onBackToChat(questionId: string | null): void;
}) {
  return (
    <div
      role="main"
      aria-label={headingOf(review)}
      data-testid="review"
      className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
    >
      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_22rem] gap-4">
        <article className="min-h-0 min-w-0 overflow-y-auto overflow-x-hidden rounded-xl border border-border p-4">
          {banner}
          <DocumentHead review={review} account={account} />
          <ReviewBody review={review} phone={false} onBackToChat={onBackToChat} />
        </article>
        <aside className="flex min-h-0 min-w-0 flex-col gap-3 overflow-y-auto overflow-x-hidden">
          {side ?? (
            <>
              {confirm ? <ConfirmCard review={review} /> : null}
              <div className="flex flex-col gap-2 rounded-xl border border-border p-4">
                <h2 className="text-sm font-semibold">{TEXT.review.nextTitle}</h2>
                <p className="text-sm">{TEXT.review.nextBody}</p>
                <BackButton onBackToChat={onBackToChat} />
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}

function PhoneReview({
  review,
  account,
  banner,
  confirm,
  onBackToChat,
}: {
  review: DiscoveryReviewController;
  account: ReactNode;
  banner: ReactNode;
  confirm: boolean;
  onBackToChat(questionId: string | null): void;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const [card, setCard] = useState<HTMLDivElement | null>(null);
  const openRef = useRef<HTMLElement>(null);
  const inView = useConfirmInView(scroller, card);
  return (
    <div
      role="main"
      aria-label={headingOf(review)}
      data-testid="review"
      className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
    >
      <header className="flex shrink-0 flex-col gap-2 border-b border-border pb-2">
        <div className="flex items-center justify-between gap-2">
          <Button
            type="button"
            variant="outline"
            data-testid="review-back"
            className="h-auto min-h-11 shrink-0 whitespace-normal"
            onClick={() => onBackToChat(null)}
          >
            {SCREEN.reviewBack.name}
          </Button>
          {account}
        </div>
        <div className="flex min-w-0 flex-col">
          <h1 data-testid="review-title" className="m-0 break-words text-[17px] font-bold leading-6">
            {headingOf(review)}
          </h1>
          <span className="break-words text-[13px] text-muted-foreground">
            {review.project.title} · <span className="whitespace-nowrap">{TEXT.revision(review.brief.revision)}</span>
          </span>
        </div>
      </header>
      <div ref={scroller} className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overflow-x-hidden pt-3">
        {banner}
        <p className="m-0 text-[15px] leading-[22px] text-muted-foreground">{TEXT.review.phoneIntro}</p>
        {review.open.length > 0 ? (
          <Button
            type="button"
            variant="outline"
            data-testid="open-jump"
            className="h-auto min-h-11 justify-start whitespace-normal border-usage-warn bg-usage-warn/10 text-left"
            onClick={() => openRef.current?.scrollIntoView({ block: "start" })}
          >
            {TEXT.review.openJump(review.open.length)}
          </Button>
        ) : null}
        <ReviewBody review={review} phone openRef={openRef} onBackToChat={onBackToChat} />
        {confirm ? (
          <div ref={setCard} className="scroll-mt-2 pt-3">
            <ConfirmCard review={review} />
          </div>
        ) : null}
      </div>
      {!confirm || inView ? null : (
        <div className="shrink-0 border-t border-border bg-background p-3">
          <Button
            type="button"
            className="h-auto min-h-11 w-full whitespace-normal"
            onClick={() => card?.scrollIntoView({ block: "start", inline: "nearest" })}
          >
            {TEXT.review.goToFinish}
          </Button>
        </div>
      )}
    </div>
  );
}

function Finished({
  review,
  account,
  previewing,
  onPreview,
  onBackToChat,
  onSeeBrief,
}: {
  review: DiscoveryReviewController;
  account: ReactNode;
  previewing: boolean;
  onPreview(previewing: boolean): void;
  onBackToChat(questionId: string | null): void;
  onSeeBrief(): void;
}) {
  const confirmation = review.confirmation;
  if (!confirmation) return null;
  const open = confirmation.acceptedGaps.length;
  const published = review.published;
  return (
    <div
      role="main"
      aria-label={headingOf(review)}
      data-testid="review"
      className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
    >
      <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
        <div className="flex min-w-0 flex-col gap-4 pb-4">
          <header className="flex flex-col gap-2">
            <div className="flex items-start gap-2">
              <p data-testid="review-title" className="min-w-0 flex-1 text-sm font-semibold">
                {headingOf(review)} · <span className="whitespace-nowrap">{TEXT.revision(review.brief.revision)}</span>
              </p>
              {account}
            </div>
            <BackButton onBackToChat={onBackToChat} />
          </header>
          <section
            role={SCREEN.status.role}
            aria-label={SCREEN.status.name}
            className="mx-auto flex w-full min-w-0 max-w-xl flex-col gap-3 rounded-xl border border-border p-4"
          >
            <div className="flex flex-wrap gap-2">
              <span className="rounded-full bg-usage-ok/15 px-2.5 py-1 text-[13px] font-semibold">
                {open > 0 ? TEXT.finishedOpen : TEXT.finished}
              </span>
              {published ? (
                <span className="rounded-full bg-usage-ok/15 px-2.5 py-1 text-[13px] font-semibold">
                  {TEXT.review.statusPublishedChip}
                </span>
              ) : null}
            </div>
            <h2 className="m-0 text-[22px] font-bold leading-7">
              {published ? TEXT.review.statusPublished : TEXT.review.statusSaved}
            </h2>
            <p className="m-0 text-base">
              {TEXT.review.doneBody(confirmation.revision)} {TEXT.review.statusOpen(open)}
            </p>
            {!published && !previewing ? (
              <>
                <div className="flex flex-col gap-1.5 rounded-xl border border-border bg-muted/40 p-3.5">
                  <h3 className="m-0 text-[15px] font-bold">{TEXT.review.nextVolunteer}</h3>
                  <p className="m-0 text-[15px] leading-[22px] text-muted-foreground">{TEXT.review.nextVolunteerBody}</p>
                </div>
                <Button
                  type="button"
                  data-testid="find-volunteer"
                  className="h-auto min-h-12 w-full whitespace-normal"
                  onClick={() => onPreview(true)}
                >
                  {SCREEN.findVolunteer.name}
                </Button>
              </>
            ) : null}
            {previewing && !published ? (
              <>
                <PublishPreview review={review} />
                <p className="m-0 text-[15px] leading-[22px] text-muted-foreground">{TEXT.review.publishNote(open)}</p>
                <Button
                  type="button"
                  data-testid="publish-confirm"
                  className="h-auto min-h-12 w-full whitespace-normal"
                  onClick={() => void review.publish().then((done) => { if (done) onPreview(false); })}
                >
                  {TEXT.review.publish}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  data-testid="publish-back"
                  className="h-auto min-h-12 w-full whitespace-normal"
                  onClick={() => onPreview(false)}
                >
                  {TEXT.review.notYet}
                </Button>
              </>
            ) : null}
            {published ? (
              <div data-testid="published" className="flex flex-col gap-1.5 rounded-xl border border-border bg-muted/40 p-3.5">
                <h3 className="m-0 text-[15px] font-bold">{TEXT.review.publishedTitle}</h3>
                <p className="m-0 text-[15px] leading-[22px] text-muted-foreground">{TEXT.review.publishedBody}</p>
              </div>
            ) : null}
            {review.publishError ? (
              <p role="alert" className="m-0 text-sm">
                {review.publishError}
              </p>
            ) : null}
            <Button
              type="button"
              variant="outline"
              data-testid="see-brief"
              className="h-auto min-h-12 w-full whitespace-normal"
              onClick={onSeeBrief}
            >
              {TEXT.review.seeBrief}
            </Button>
          </section>
          <DiscoveryDocument projectTitle={review.project.title} brief={review.brief} files={review.files} />
        </div>
      </div>
    </div>
  );
}

function PublishPreview({ review }: { review: DiscoveryReviewController }) {
  return (
    <section
      role={SCREEN.publishPreview.role}
      aria-label={SCREEN.publishPreview.name}
      data-testid="publish-preview"
      className="flex flex-col gap-2.5 rounded-xl border border-border p-3.5"
    >
      <h3 className="m-0 text-[17px] font-bold">{SCREEN.publishPreview.name}</h3>
      <p className="m-0 text-sm text-muted-foreground">
        {TEXT.review.previewTitle(review.project.title, review.project.organizationName)}
      </p>
      {review.sections.map((section) => (
        <div key={section.id} className="flex flex-col gap-0.5 border-t border-border pt-2">
          <span className="text-sm font-semibold">{section.title}</span>
          <span className="whitespace-pre-line break-words text-sm text-muted-foreground">{section.text}</span>
        </div>
      ))}
      {review.open.map((item) => (
        <div key={item.topicId} className="flex flex-col gap-0.5 border-t border-border pt-2">
          <span className="text-sm font-semibold">{item.topicTitle}</span>
          <span className="text-sm text-usage-warn">{TEXT.review.previewOpen}</span>
        </div>
      ))}
      {review.files.length > 0 ? (
        <div className="flex flex-col gap-0.5 border-t border-border pt-2">
          <span className="text-sm font-semibold">{SCREEN.files.name}</span>
          {review.files.map((file) => (
            <span key={file.id} className="break-words text-sm text-muted-foreground">
              {fileTookLine(file)}
            </span>
          ))}
        </div>
      ) : null}
    </section>
  );
}

function DocumentHead({ review, account }: { review: DiscoveryReviewController; account: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 pb-4">
      <p data-testid="review-title" className="text-xs text-muted-foreground">{TEXT.review.crumb(headingOf(review))}</p>
      <div className="flex flex-wrap items-baseline gap-2">
        <h1 className="min-w-0 flex-1 text-xl font-semibold">{TEXT.review.title(review.project.title)}</h1>
        <span className="text-xs">{TEXT.revision(review.brief.revision)}</span>
        {account}
      </div>
      <p className="text-sm text-muted-foreground">{TEXT.review.intro}</p>
    </div>
  );
}

function ReviewBody({
  review,
  phone,
  openRef,
  onBackToChat,
}: {
  review: DiscoveryReviewController;
  phone: boolean;
  openRef?: RefObject<HTMLElement | null>;
  onBackToChat(questionId: string | null): void;
}) {
  const open = <OpenList review={review} phone={phone} openRef={openRef} onBackToChat={onBackToChat} />;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {review.change && review.change.revision === review.brief.revision ? (
        <p className="rounded-md bg-accent px-3 py-2 text-sm">
          {TEXT.review.changeNote(review.change.revision, review.change.title, review.toTick)}
        </p>
      ) : null}
      {phone ? null : open}
      {review.sections.map((section) => (
        <BriefSection key={section.id} section={section} review={review} phone={phone} />
      ))}
      {phone ? open : null}
      {review.lastUse ? (
        <div role="status" className="flex items-center gap-2 rounded-lg bg-foreground py-1.5 pl-3.5 pr-1.5 text-sm text-background">
          <span className="min-w-0 flex-1">{TEXT.review.added(review.lastUse.title)}</span>
          <Button type="button" variant="secondary" className="h-auto min-h-11" onClick={() => void review.undoUse()}>
            {TEXT.review.undo}
          </Button>
        </div>
      ) : null}
      <FilesBlock files={review.files} />
      <CauseBlock review={review} />
    </div>
  );
}

function OpenList({
  review,
  phone,
  openRef,
  onBackToChat,
}: {
  review: DiscoveryReviewController;
  phone: boolean;
  openRef?: RefObject<HTMLElement | null>;
  onBackToChat(questionId: string | null): void;
}) {
  if (review.open.length === 0) return null;
  return (
    <section
      ref={openRef}
      aria-label={SCREEN.reviewOpen.name}
      className="flex min-w-0 scroll-mt-2 flex-col gap-2 rounded-xl border border-usage-warn bg-usage-warn/10 p-3"
    >
      <h2 className="text-base font-semibold">{TEXT.review.openTitle(review.open.length)}</h2>
      <p className="text-sm text-muted-foreground">
        {review.missingKey.length > 0
          ? TEXT.review.keyIntro(quotedList(review.missingKey))
          : TEXT.review.openNote(review.open.length)}
      </p>
      <ul className="flex flex-col">
        {review.open.map((item) => (
          <OpenItem key={item.topicId} item={item} phone={phone} review={review} onBackToChat={onBackToChat} />
        ))}
      </ul>
    </section>
  );
}

function OpenItem({
  item,
  phone,
  review,
  onBackToChat,
}: {
  item: OpenReviewItem;
  phone: boolean;
  review: DiscoveryReviewController;
  onBackToChat(questionId: string | null): void;
}) {
  const titleId = useId();
  return (
    <li aria-labelledby={titleId} className="flex min-w-0 flex-col gap-2 border-t border-usage-warn/40 py-3">
      <div className={phone ? "flex min-w-0 flex-col gap-2" : "flex min-w-0 items-start gap-3"}>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 id={titleId} className="text-sm font-semibold">
              {item.topicTitle}
            </h3>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-semibold ${item.key ? "bg-usage-warn text-foreground" : "bg-usage-warn/20 text-foreground"}`}
            >
              {item.key ? TEXT.review.neededToFinish : TEXT.review.stillToDecide}
            </span>
            {item.key ? null : (
              <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${importanceClass(item.importance)}`}>
                {IMPORTANCE[item.importance]}
              </span>
            )}
          </div>
          {item.reopenedBy ? <p className="break-words text-sm font-semibold">{item.reopenedBy}</p> : null}
          <p className="break-words text-sm text-muted-foreground">{item.why}</p>
          {item.suggestion ? <p className="break-words text-sm">{TEXT.review.suggestedLine(item.suggestion)}</p> : null}
        </div>
        <div className={phone ? "grid grid-cols-1 gap-2" : "flex shrink-0 flex-col gap-2"}>
          {item.suggestion ? (
            <Button
              type="button"
              variant={phone ? "outline" : "default"}
              className="h-auto min-h-11 whitespace-normal"
              onClick={() => void review.accept(item.topicId, item.topicTitle)}
            >
              {NAME.useSuggestion}
            </Button>
          ) : null}
          <Button
            type="button"
            variant="outline"
            className="h-auto min-h-11 whitespace-normal"
            onClick={() => {
              if (item.questionId) {
                onBackToChat(item.questionId);
                return;
              }
              void review.askTopic(item.topicId).then((questionId) => {
                if (questionId) onBackToChat(questionId);
              });
            }}
          >
            {NAME.answerInChat}
          </Button>
        </div>
      </div>
      {review.acceptError[item.topicId] ? (
        <p role="alert" className="text-sm">
          {review.acceptError[item.topicId]}
        </p>
      ) : null}
      {review.askError[item.topicId] ? (
        <p role="alert" className="text-sm">
          {review.askError[item.topicId]}
        </p>
      ) : null}
    </li>
  );
}

function BriefSection({
  section,
  review,
  phone,
}: {
  section: ReviewSection;
  review: DiscoveryReviewController;
  phone: boolean;
}) {
  const headingId = useId();
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const editing = review.editingId === section.id;
  const blank = review.draft.trim().length === 0;
  useEffect(() => {
    if (!editing) return;
    fieldRef.current?.focus();
  }, [editing]);
  return (
    <section aria-labelledby={headingId} className="flex min-w-0 flex-col gap-2 border-b border-border pb-3">
      <div className="flex flex-wrap items-center gap-2">
        <h3 id={headingId} aria-label={section.title} className="grid min-w-0 flex-1 text-sm font-semibold tracking-wide">
          <span className="col-start-1 row-start-1 text-transparent">{section.title}</span>
          <span aria-hidden="true" className="col-start-1 row-start-1 uppercase">
            {section.title}
          </span>
        </h3>
        <span className="text-xs text-muted-foreground">{section.source}</span>
        {section.editable && !editing ? (
          <Button
            type="button"
            variant="outline"
            className="h-auto min-h-11 whitespace-normal"
            aria-label={NAME.editSection(section.title)}
            onClick={() => review.beginEdit(section.id, section.text)}
          >
            {TEXT.review.edit}
          </Button>
        ) : null}
      </div>
      {editing ? (
        <>
          <Textarea
            ref={fieldRef}
            aria-label={section.title}
            value={review.draft}
            rows={4}
            className="w-full min-w-0"
            onChange={(event) => review.setDraft(event.target.value)}
          />
          <div className={phone ? "grid grid-cols-2 gap-2" : "flex flex-wrap justify-end gap-2"}>
            <Button type="button" variant="outline" className="min-h-11" onClick={() => review.cancelEdit()}>
              {TEXT.review.cancel}
            </Button>
            <Button type="button" className="min-h-11" disabled={blank} onClick={() => void review.saveEdit(section.title)}>
              {TEXT.review.save}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">{blank ? TEXT.review.emptyEdit : TEXT.review.saveNote}</p>
          {review.editError ? (
            <p role="alert" className="text-sm">
              {review.editError}
            </p>
          ) : null}
        </>
      ) : (
        <p className="whitespace-pre-line break-words text-sm">{section.text}</p>
      )}
    </section>
  );
}

function FilesBlock({ files }: { files: DiscoveryReviewController["files"] }) {
  if (files.length === 0) return null;
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <h2 className="grid text-sm font-semibold tracking-wide">
        <span className="col-start-1 row-start-1 text-transparent">Your files</span>
        <span aria-hidden="true" className="col-start-1 row-start-1 uppercase">
          Your files
        </span>
      </h2>
      {files.map((file) => (
        <p key={file.id} className="break-words text-sm">
          {fileTookLine(file)}
        </p>
      ))}
    </div>
  );
}

function CauseBlock({ review }: { review: DiscoveryReviewController }) {
  const labels = review.brief.causeLabels;
  const removable = !confirmationCurrent(review.brief, review.confirmation);
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <h2 className="grid text-sm font-semibold tracking-wide">
        <span className="col-start-1 row-start-1 text-transparent">{TEXT.review.cause}</span>
        <span aria-hidden="true" className="col-start-1 row-start-1 uppercase">
          {TEXT.review.cause}
        </span>
      </h2>
      {labels.length === 0 ? (
        <p className="text-sm text-muted-foreground">{TEXT.review.noCause}</p>
      ) : (
        <>
          <ul className="flex flex-wrap gap-2">
            {labels.map((label) => (
              <li key={label} className="inline-flex max-w-full items-center gap-1 rounded-full bg-muted py-1 pl-3 pr-1 text-sm">
                <span className="break-words">{label}</span>
                {removable ? (
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-11 min-w-11 px-2"
                    aria-label={TEXT.review.removeLabel(label)}
                    onClick={() => void review.removeLabel(label)}
                  >
                    ×
                  </Button>
                ) : null}
                {review.labelError[label] ? (
                  <p role="alert" className="text-sm">
                    {review.labelError[label]}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
          {removable ? <p className="text-sm text-muted-foreground">{TEXT.review.causeNote}</p> : null}
        </>
      )}
    </div>
  );
}

function ConfirmCard({ review }: { review: DiscoveryReviewController }) {
  const open = review.open.length;
  const reviewed = review.ticks.reviewedRevision === review.brief.revision;
  const tier = dataTierOf(review.brief);
  const dataSentence = tier === 2 ? TEXT.ack.dataSensitive : tier === 1 ? TEXT.ack.data : null;
  return (
    <section aria-label={SCREEN.confirmation.name} className="flex min-w-0 flex-col gap-3 rounded-xl border border-border p-4">
      <h2 className="text-base font-semibold">{SCREEN.finish.name}</h2>
      <p className="text-sm">{TEXT.review.confirmLead}</p>
      <Ack sentence={TEXT.ack.reviewed(review.brief.revision)} checked={reviewed} onChange={review.setReviewed} />
      {open > 0 ? (
        <Ack sentence={TEXT.ack.gaps(open)} checked={review.ticks.openGapsCount === open} onChange={review.setOpenGaps} />
      ) : null}
      {dataSentence ? (
        <>
          <Ack sentence={dataSentence} checked={review.ticks.data} onChange={review.setData} />
          <p className="text-xs text-muted-foreground">{TEXT.review.dataPractice}</p>
        </>
      ) : null}
      <Button
        type="button"
        aria-disabled={!review.gate.canFinish}
        className={`min-h-12 w-full whitespace-normal ${review.gate.canFinish ? "bg-usage-ok text-primary-foreground hover:bg-usage-ok/90" : "opacity-60"}`}
        onClick={() => void review.finish()}
      >
        {SCREEN.finish.name}
      </Button>
      <p className="text-xs text-muted-foreground">{review.gate.hint}</p>
      {review.finishError ? (
        <p role="alert" className="text-sm">
          {review.finishError}
        </p>
      ) : null}
    </section>
  );
}

function Ack({
  sentence,
  checked,
  onChange,
}: {
  sentence: string;
  checked: boolean;
  onChange(checked: boolean): void;
}) {
  return (
    <CheckboxPrimitive.Root
      checked={checked}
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

function BackButton({ onBackToChat }: { onBackToChat(questionId: string | null): void }) {
  return (
    <Button type="button" variant="outline" className="h-auto min-h-11 w-full whitespace-normal" onClick={() => onBackToChat(null)}>
      {SCREEN.reviewBack.name}
    </Button>
  );
}

function importanceClass(importance: Importance): string {
  if (importance === "needed") return "bg-usage-stop/15 text-usage-stop";
  if (importance === "suggested") return "bg-accent text-accent-foreground";
  return "bg-muted text-muted-foreground";
}

function useConfirmInView(root: RefObject<HTMLDivElement | null>, card: HTMLDivElement | null): boolean {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const scroller = root.current;
    if (!scroller || !card) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        setInView(entry.isIntersecting && entry.intersectionRatio >= 0.25);
      },
      { root: scroller, threshold: [0, 0.25, 0.5, 1] },
    );
    observer.observe(card);
    return () => observer.disconnect();
  }, [root, card]);
  return inView;
}
