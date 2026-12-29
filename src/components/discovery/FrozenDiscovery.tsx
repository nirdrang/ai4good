import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { AccountDialog } from "@/components/account/AccountDialog";
import { Button } from "@/components/ui/button";
import type { DiscoveryState } from "@/lib/discovery-stream";
import { SCREEN, TEXT } from "./a11y";
import { ChatMessage } from "./Conversation";
import { DiscoveryDocument } from "./DiscoveryDocument";
import type { DiscoveryAccount } from "./DiscoveryScreen";
import { presentMessages, shownMessages } from "./model";
import { useBackCloses } from "./use-back-closes";
import { useIsPhone } from "./use-is-phone";

export function FrozenDiscovery({
  state,
  account,
  onOpenPlan,
}: {
  state: DiscoveryState;
  account: DiscoveryAccount;
  onOpenPlan(): void;
}) {
  const phone = useIsPhone();
  const [accountOpen, setAccountOpen] = useState(false);
  useBackCloses(phone && accountOpen, () => setAccountOpen(false));
  const { project, brief } = state;
  return (
    <div
      role={SCREEN.chat.role}
      aria-label={SCREEN.chat.name}
      className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
    >
      <header className="flex shrink-0 items-center gap-2 border-b border-border pb-2">
        <p className="m-0 min-w-0 flex-1 break-words text-sm text-muted-foreground">
          {`${project.title} · ${project.organizationName}`}
        </p>
        <AccountDialog
          viewer={{ name: account.name, email: account.email, orgName: project.organizationName }}
          open={accountOpen}
          disabled={false}
          onOpenChange={setAccountOpen}
          onSignOut={account.onSignOut}
          onOrgProfile={account.onOrgProfile}
        />
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
        <div className="mx-auto flex w-full min-w-0 max-w-3xl flex-col gap-6 py-4">
          <section
            role={SCREEN.closed.role}
            aria-label={SCREEN.closed.name}
            className="flex min-w-0 flex-col gap-3 rounded-xl border border-border p-4"
          >
            <div role="status" className="flex flex-col gap-2">
              <p className="m-0 text-[22px] font-bold leading-7">{TEXT.closed.title}</p>
              <p className="m-0 text-base">{TEXT.closed.body(brief.revision)}</p>
              {state.frozen?.laterChanges ? (
                <p className="m-0 text-base">{TEXT.closed.laterChanges(brief.revision)}</p>
              ) : null}
            </div>
            {state.frozen?.planReady ? (
              <Button
                type="button"
                data-testid="open-plan"
                className="h-auto min-h-12 w-full whitespace-normal md:w-auto md:self-start"
                onClick={onOpenPlan}
              >
                {TEXT.closed.openPlan}
              </Button>
            ) : (
              <p className="m-0 text-base">{TEXT.closed.planPending}</p>
            )}
          </section>
          <DiscoveryDocument projectTitle={project.title} brief={brief} files={state.files} />
          <details className="group min-w-0">
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1 text-base font-semibold [&::-webkit-details-marker]:hidden">
              <ChevronRight
                aria-hidden="true"
                className="size-4 transition-transform group-open:rotate-90"
              />
              {TEXT.closed.history}
            </summary>
            <div className="flex min-w-0 flex-col gap-3 pt-2">
              {presentMessages(shownMessages(state.transcript, state.files)).map((message) => (
                <ChatMessage key={message.id} message={message} compact />
              ))}
            </div>
          </details>
        </div>
      </div>
    </div>
  );
}
