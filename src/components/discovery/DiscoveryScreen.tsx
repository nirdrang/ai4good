import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { flushSync } from "react-dom";
import type { BriefQuestion, DiscoveryState } from "@/lib/discovery-stream";
import { AccountDialog } from "@/components/account/AccountDialog";
import { SCREEN, TEXT } from "./a11y";
import { BriefCard, BriefDialog, BriefSide } from "./BriefPanel";
import { Composer } from "./Composer";
import { Conversation } from "./Conversation";
import { FileOverlay } from "./FilePanel";
import { FilesCard } from "./FilesCard";
import { FrozenDiscovery } from "./FrozenDiscovery";
import {
  changeSavable,
  confirmationCurrent,
  currentQuestions,
  fileRows,
  fuelLeft,
  importanceText,
  progressOf,
  questionRows,
  resetClock,
  reviewReadiness,
  reviewReason,
  usageLine,
} from "./model";
import type { DiscoveryPort } from "./port";
import { ProgressStrip } from "./ProgressStrip";
import { isAiFailure } from "../../../supabase/functions/_shared/ai-unavailable";
import { AiFailed } from "./AiFailed";
import { Refused } from "./Refused";
import { QuestionsCard, QuestionsDialog } from "./QuestionsCard";
import { FuelNotice, LimitsDialog, LimitsSide, UsageLine } from "./ReplyLimits";
import { useBackCloses } from "./use-back-closes";
import { useDiscovery } from "./use-discovery";
import { useIsPhone } from "./use-is-phone";
import { useLoadedDiscovery } from "./use-loaded-discovery";

export type DiscoveryAccount = { name: string; email: string; onSignOut(): void; onOrgProfile(): void };

export function DiscoveryScreen(props: ComponentProps<typeof ProjectScreen>) {
  return <ProjectScreen key={props.draftKey ?? ""} {...props} />;
}

function ProjectScreen({
  port,
  account,
  onOpenReview,
  onOpenPlan,
  active = true,
  returnFocus = null,
  showLimits = null,
  draftKey = null,
}: {
  port: DiscoveryPort;
  account: DiscoveryAccount;
  onOpenReview(): void;
  onOpenPlan(): void;
  active?: boolean;
  returnFocus?: { questionId: string; nonce: number } | null;
  showLimits?: number | null;
  draftKey?: string | null;
}) {
  const { state, failure } = useLoadedDiscovery(port);
  if (failure) return isAiFailure(failure) ? <AiFailed failure={failure} /> : <Refused />;
  if (!state) return <p>Loading the planning chat.</p>;
  if (state.frozen) return <FrozenDiscovery state={state} account={account} onOpenPlan={onOpenPlan} />;
  return (
    <Loaded
      port={port}
      account={account}
      initial={state}
      onOpenReview={onOpenReview}
      active={active}
      returnFocus={returnFocus}
      showLimits={showLimits}
      draftKey={draftKey}
    />
  );
}

function tagFor(
  question: BriefQuestion,
  discovery: ReturnType<typeof useDiscovery>,
): "carried" | "changing" | "review" | null {
  if (discovery.reopened.includes(question.id)) return "changing";
  const topic = discovery.brief.topics.find((item) => item.id === question.topicId);
  if (topic?.needsReview === true) return "review";
  if (topic?.state.kind === "open" && question.askedInRound < discovery.assistantCount) return "carried";
  return null;
}

function Loaded({
  port,
  account,
  initial,
  onOpenReview,
  active,
  returnFocus,
  showLimits,
  draftKey,
}: {
  port: DiscoveryPort;
  account: DiscoveryAccount;
  initial: DiscoveryState;
  onOpenReview(): void;
  active: boolean;
  returnFocus: { questionId: string; nonce: number } | null;
  showLimits: number | null;
  draftKey: string | null;
}) {
  const phone = useIsPhone();
  const discovery = useDiscovery(port, initial, active, returnFocus, draftKey, phone);
  const briefOpenerRef = useRef<HTMLButtonElement>(null);
  const questionsOpenerRef = useRef<HTMLButtonElement>(null);
  const filesOpenerRef = useRef<HTMLButtonElement>(null);
  const addOpenerRef = useRef<HTMLButtonElement>(null);
  const pageAddRef = useRef<HTMLButtonElement>(null);
  const replyRef = useRef<HTMLTextAreaElement>(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const [reviewAfterReply, setReviewAfterReply] = useState(false);
  useBackCloses(phone && (discovery.panel !== null || accountOpen), () => {
    setAccountOpen(false);
    discovery.closePanel();
  });
  useBackCloses(
    phone && discovery.panel?.kind === "file" && discovery.panel.onFiles,
    discovery.closeFile,
  );
  useEffect(() => {
    const token = discovery.restore;
    if (!token) return;
    const timer = window.setTimeout(() => {
      const opener = token.opener;
      if (opener === "brief") briefOpenerRef.current?.focus();
      else if (opener === "questions") questionsOpenerRef.current?.focus();
      else if (opener === "limits") return;
      else if (opener === "files") filesOpenerRef.current?.focus();
      else if (opener === "add") (token.onFiles ? pageAddRef : addOpenerRef).current?.focus();
      else {
        const list = token.onFiles ? "files-page" : "discovery";
        document.getElementById(`${list}-file-${opener.fileId}`)?.focus();
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [discovery.restore]);
  useEffect(() => {
    if (active && showLimits !== null) discovery.openPanel("limits");
  }, [active, showLimits]);
  useEffect(() => {
    if (active) return;
    setAccountOpen(false);
    if (discovery.panel !== null) discovery.closePanel();
  }, [active]);
  useEffect(() => {
    if (phone || discovery.panel === null) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) discovery.closePanel();
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [phone, discovery.panel]);
  const confirmation = discovery.confirmation;
  const finished = confirmationCurrent(discovery.brief, confirmation);
  const asked = currentQuestions(discovery.brief, discovery.ask);
  const questions = finished
    ? asked.filter(
        (question) => discovery.reopened.includes(question.id) || discovery.pinned.includes(question.id),
      )
    : asked;
  const progress = progressOf(discovery.brief);
  const readiness = reviewReadiness(discovery.brief);
  const readyToFinish = !finished && questions.length === 0 && progress.total > 0 && readiness.ready;
  const visible = discovery.oneAtATime ? questions.slice(discovery.questionIndex, discovery.questionIndex + 1) : questions;
  const offerSave = (questionId: string) =>
    discovery.reopened.includes(questionId) || (finished && discovery.pinned.includes(questionId));
  const editPending = questions.some(
    (question) => offerSave(question.id) && changeSavable(discovery.brief, question, discovery.drafts[question.id]),
  );
  const reviewButton = phone ? TEXT.headerReview : SCREEN.finish.name;
  const blocked = editPending ? TEXT.finishBlocked.edit(reviewButton) : null;
  const replyDone = !discovery.replying && discovery.waiting === null;
  useEffect(() => {
    if (!reviewAfterReply || !replyDone) return;
    setReviewAfterReply(false);
    if (active && !editPending && !discovery.refusal) onOpenReview();
  }, [reviewAfterReply, replyDone]);
  const saveState = discovery.saving
    ? TEXT.saveState.saving
    : editPending
      ? TEXT.saveState.unsaved
      : discovery.unsent
        ? TEXT.saveState.unsent
        : TEXT.saveState.saved;
  const tags = Object.fromEntries(visible.map((question) => [question.id, tagFor(question, discovery)]));
  const reasons = Object.fromEntries(
    visible.map((question) => [
      question.id,
      reviewReason(discovery.brief, discovery.brief.topics.find((topic) => topic.id === question.topicId)),
    ]),
  );
  const importances = Object.fromEntries(
    visible.map((question) => {
      const topic = discovery.brief.topics.find((item) => item.id === question.topicId);
      return [question.id, importanceText(topic?.key === true, question.importance)];
    }),
  );
  const lastMessage = discovery.messages[discovery.messages.length - 1];
  const thinking =
    discovery.waiting !== null && lastMessage?.role !== "assistant"
      ? discovery.waiting === "brief"
        ? TEXT.thinking.brief
        : TEXT.thinking.next
      : null;
  const untouched = discovery.brief.topics.every((topic) => topic.state.kind === "open");
  const intro = phone && untouched && !thinking ? TEXT.intro(discovery.brief.topics.length) : null;
  const { about } = discovery;
  const declined = discovery.brief.fit?.verdict === "declined";
  const line = usageLine(discovery.usage, discovery.charged, discovery.fuelGate === "wait");
  const reset = discovery.usage.nextResetAt ? resetClock(discovery.usage.nextResetAt) : "";
  const openLimits = () => {
    setAccountOpen(false);
    discovery.openPanel("limits");
  };
  const accountMenu = (
    <AccountDialog
      viewer={{ name: account.name, email: account.email, orgName: discovery.project.organizationName }}
      open={accountOpen}
      disabled={false}
      onOpenChange={setAccountOpen}
      onSignOut={account.onSignOut}
      onOrgProfile={account.onOrgProfile}
    />
  );
  const messageIds = new Set(discovery.messages.map((message) => message.id));
  const rows = questionRows(
    discovery.brief,
    discovery.drafts,
    messageIds,
    (questionId) => phone && !finished && discovery.bound !== questionId,
  );
  const fileLimit = fileRows(discovery.files, discovery.project.funded);
  const onFilesPage = phone && discovery.panel?.kind === "files";
  const showFile =
    onFilesPage || discovery.panel?.kind === "chooser" || discovery.panel?.kind === "file";
  const choosing = onFilesPage && !discovery.heldFile ? "files" : "chooser";
  const openFileId = discovery.panel?.kind === "file" ? discovery.panel.key : null;
  const files = (
    <FilesCard
      files={discovery.files}
      funded={discovery.project.funded}
      finished={finished}
      dense={showFile && !phone}
      addRef={addOpenerRef}
      onAdd={discovery.openChooser}
      onOpen={discovery.openFile}
    />
  );
  const fileOverlay = showFile ? (
    <FileOverlay
      phone={phone}
      mode={discovery.panel?.kind === "file" ? "file" : choosing}
      filesPage={{
        files: discovery.files,
        funded: discovery.project.funded,
        finished,
        addRef: pageAddRef,
        onOpen: discovery.openFile,
      }}
      view={discovery.fileView}
      notice={discovery.fileNotice}
      held={discovery.heldFile}
      sending={discovery.sendingFile}
      onChoose={(file) => void discovery.chooseFile(file)}
      onAgree={discovery.agreeToHeldFile}
      onAddHeld={() => void discovery.addHeldFile()}
      onReleaseHeld={discovery.releaseHeldFile}
      onRemove={openFileId && !finished ? () => void discovery.removeFile(openFileId) : undefined}
      onClose={discovery.closeFile}
    />
  ) : null;
  const conversation = (
    <Conversation
      messages={discovery.messages}
      questions={visible}
      drafts={discovery.drafts}
      bound={discovery.bound}
      target={discovery.answering?.id ?? null}
      settled={!discovery.replying && discovery.waiting === null}
      replyBox={phone && !finished}
      highlight={discovery.highlight}
      focusId={discovery.focus?.id ?? null}
      focusNonce={discovery.focus?.nonce ?? 0}
      tags={tags}
      reasons={reasons}
      importances={importances}
      oneAtATime={discovery.oneAtATime}
      canToggle={!phone && (discovery.oneAtATime || questions.length > 1)}
      compact={phone}
      canAdvance={discovery.oneAtATime && discovery.questionIndex < questions.length - 1}
      canGoBack={discovery.oneAtATime && discovery.questionIndex > 0}
      tail={phone ? files : null}
      intro={intro}
      closing={finished && confirmation ? TEXT.chatClosed(confirmation.acceptedGaps.length > 0) : null}
      thinking={thinking}
      boxEmpty={discovery.composerText.trim().length === 0}
      waitingCorrections={finished ? discovery.unsentCorrections : discovery.waitingCorrections}
      correction={
        finished || declined
          ? null
          : {
              cost: TEXT.fileReport.cost[discovery.fuelGate === "wait" ? "unavailable" : discovery.usage.nextReply],
              onStart(fileId) {
                flushSync(() => discovery.startAbout(fileId));
                replyRef.current?.focus();
              },
            }
      }
      requestChanged={discovery.brief.need.source.kind === "edit"}
      onOpenBrief={() => discovery.openPanel("brief")}
      onPick={discovery.pick}
      onWriteOwn={
        phone && !finished
          ? (questionId) => {
              discovery.writeOwn(questionId);
              replyRef.current?.focus();
            }
          : undefined
      }
      offerSave={offerSave}
      onSave={(questionId) => void discovery.saveChange(questionId)}
      onCancel={discovery.cancelChange}
      canSave={(questionId) => {
        const question = visible.find((item) => item.id === questionId);
        return question !== undefined && changeSavable(discovery.brief, question, discovery.drafts[question.id]);
      }}
      onShowOne={discovery.showOne}
      onShowTogether={discovery.showTogether}
      onNext={discovery.nextQuestion}
      onPrevious={discovery.previousQuestion}
    />
  );
  const readyInvite = (
    <div role={SCREEN.readyInvite.role} aria-label={SCREEN.readyInvite.name} className="shrink-0">
      <p className="m-0 text-sm">{TEXT.readyInvite(reviewButton)}</p>
    </div>
  );
  const waitingText = (text: string) =>
    text.trim() ? <p className="m-0 max-h-24 shrink-0 overflow-y-auto whitespace-pre-line text-sm text-muted-foreground">{TEXT.waitingText(text)}</p> : null;
  const replyArea = finished && confirmation ? (
    <div className="flex flex-col gap-1">
      <p className="m-0 text-sm font-semibold">{confirmation.acceptedGaps.length > 0 ? TEXT.finishedOpen : TEXT.finished}</p>
      <p className="m-0 text-sm">{TEXT.finishedClosed}</p>
      {waitingText(discovery.unsentNote)}
      {discovery.published ? <p className="m-0 text-sm font-semibold">{TEXT.review.statusPublishedChip}</p> : null}
    </div>
  ) : declined ? (
    <p className="m-0 shrink-0 text-sm">{TEXT.fit.declined}</p>
  ) : readyToFinish && !about && discovery.composerText.trim().length === 0 ? (
    readyInvite
  ) : (
    <div className="flex w-full min-w-0 shrink-0 flex-col gap-1">
      {readyToFinish && !about ? readyInvite : null}
      {waitingText(discovery.parkedNote)}
      {discovery.fuelGate === "notice" ? (
        <FuelNotice
          grant={discovery.usage.dailyGrant}
          fuel={fuelLeft(discovery.usage)}
          onWait={() => discovery.chooseFuel("wait")}
          onGo={() => discovery.chooseFuel("fuel")}
        />
      ) : (
        <UsageLine line={line} reset={reset} onOpen={openLimits} onUseFuel={() => discovery.chooseFuel("fuel")} />
      )}
      <Composer
        text={discovery.composerText}
        canSend={discovery.canSend}
        sendNote={
          !discovery.canSend
            ? null
            : discovery.heldBack > 0
              ? TEXT.keptOpenOnly(discovery.heldBack)
              : discovery.keptOpenFree
                ? TEXT.keptOpenFree
                : null
        }
        answering={discovery.answering?.text ?? null}
        about={
          about
            ? {
                fileName: about.fileName,
                onCancel() {
                  flushSync(discovery.cancelAbout);
                  document.getElementById(`discovery-correct-${about.fileId}`)?.focus({ preventScroll: true });
                },
              }
            : null
        }
        placeholder={about ? TEXT.aboutFile.placeholder : phone ? TEXT.replyPlaceholder : TEXT.notePlaceholder}
        onText={discovery.setComposerText}
        onSend={() => void discovery.send()}
        onAttach={phone && !finished ? discovery.openChooser : undefined}
        attachBlocked={fileLimit.canAdd ? null : fileLimit.limitText}
        fieldRef={replyRef}
      />
    </div>
  );
  const composer = (
    <>
      {discovery.refusal ? (
        <p role="alert" className="m-0 shrink-0 text-sm font-semibold">
          {discovery.refusal.reason}
        </p>
      ) : null}
      {replyArea}
    </>
  );
  return (
    <div
      role={SCREEN.chat.role}
      aria-label={SCREEN.chat.name}
      className={`flex min-h-0 min-w-0 max-w-full flex-1 flex-col overflow-hidden ${phone ? "gap-2" : "gap-3"}`}
    >
      <ProgressStrip
        brief={discovery.brief}
        projectTitle={discovery.project.title}
        organizationName={discovery.project.organizationName}
        stage={finished ? TEXT.stage.finished : TEXT.stage.open}
        saveState={saveState}
        blocked={blocked}
        notice={reviewAfterReply ? TEXT.reviewAfterReply(reviewButton) : null}
        ready={readiness.ready}
        phone={phone}
        account={accountMenu}
        currentTopicId={visible[0]?.topicId ?? null}
        briefRef={briefOpenerRef}
        questionsRef={questionsOpenerRef}
        filesRef={filesOpenerRef}
        onOpenBrief={() => discovery.openPanel("brief")}
        onOpenQuestions={() => discovery.openPanel("questions")}
        onOpenFiles={discovery.openFiles}
        onOpenReview={replyDone ? onOpenReview : () => setReviewAfterReply(true)}
      />
      {phone ? (
        <PhoneColumn conversation={conversation} composer={composer} />
      ) : (
        <div className="grid min-h-0 min-w-0 flex-1 grid-cols-[minmax(0,1fr)_22rem] gap-4">
          <div className="flex min-h-0 min-w-0 flex-col gap-3">
            {conversation}
            {composer}
          </div>
          <div className="flex min-h-0 min-w-0 flex-col gap-3 overflow-hidden">
            {showFile ? (
              fileOverlay
            ) : discovery.panel?.kind === "limits" ? (
              <LimitsSide usage={discovery.usage} back={SCREEN.backToChat.name} onClose={discovery.closePanel} />
            ) : (
              <>
                {discovery.panel?.kind === "brief" ? (
                  <BriefSide
                    brief={discovery.brief}
                    files={discovery.files}
                    onClose={discovery.closePanel}
                    onEdit={discovery.reopen}
                    onSaveText={discovery.saveSection}
                  />
                ) : (
                  <BriefCard
                    brief={discovery.brief}
                    buttonRef={briefOpenerRef}
                    onOpen={() => discovery.openPanel("brief")}
                  />
                )}
                {discovery.panel?.kind === "brief" ? null : (
                  <QuestionsCard rows={rows} onAnswer={discovery.focusQuestion} onView={discovery.viewAnswer} />
                )}
              </>
            )}
            {files}
          </div>
        </div>
      )}
      {phone && showFile ? fileOverlay : null}
      {phone && discovery.panel?.kind === "brief" ? (
        <BriefDialog
          brief={discovery.brief}
          files={discovery.files}
          onClose={discovery.closePanel}
          onEdit={discovery.reopen}
          onSaveText={discovery.saveSection}
        />
      ) : null}
      {phone && discovery.panel?.kind === "limits" ? (
        <LimitsDialog usage={discovery.usage} back={SCREEN.backToChat.name} onClose={discovery.closePanel} />
      ) : null}
      {phone && discovery.panel?.kind === "questions" ? (
        <QuestionsDialog
          rows={rows}
          onAnswer={discovery.focusQuestion}
          onView={discovery.viewAnswer}
          onClose={discovery.closePanel}
        />
      ) : null}
    </div>
  );
}

function PhoneColumn({ conversation, composer }: { conversation: ReactNode; composer: ReactNode }) {
  return (
    <div className="flex min-h-0 min-w-0 max-w-full flex-1 flex-col gap-2">
      {conversation}
      <div className="flex w-full min-w-0 shrink-0 flex-col gap-2 border-t border-border pb-1 pt-1.5">{composer}</div>
    </div>
  );
}
