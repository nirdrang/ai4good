import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AiUnavailable } from "../discovery/AiUnavailable";
import type { ProjectId } from "./port";
import { testIds } from "./testids";
import { BUTTON, MAIN, OUTLINE, type ViewProps } from "./ui";

const DOT_DELAYS = ["[animation-delay:0ms]", "[animation-delay:150ms]", "[animation-delay:300ms]"];

export function DiscoveryStart({
  state,
  actions,
  chat,
  onPastChat,
}: ViewProps & {
  chat?: (projectId: ProjectId) => ReactNode;
  onPastChat: (projectId: ProjectId) => void;
}) {
  const project = state.projects.find((item) => item.id === state.current);
  const opening = state.current ? state.openings[state.current] : undefined;
  const declined = project !== undefined && project.decline !== null;
  return (
    <div className={MAIN}>
      <div data-testid={testIds.discoveryStart} className="flex flex-col gap-2.5">
        <h2 tabIndex={-1} className="m-0 text-xl leading-7 font-bold outline-none wrap-anywhere">
          Planning chat · {project?.title}
        </h2>
        <span className="text-sm text-muted-foreground">
          Private: your organisation's admins and the ai4good team.
        </span>
        {declined ? null : state.justPosted ? (
          <div
            data-testid={testIds.intakePostedBanner}
            role="status"
            className="flex flex-col gap-2 rounded-xl border border-green-600 bg-green-50 px-3.5 py-3"
          >
            <span className="text-[15px] leading-[22px] font-semibold text-green-900">
              Posted. Your request card is now public on the ai4good project list.
            </span>
            <Button
              type="button"
              variant="outline"
              data-testid={testIds.intakeCardLink}
              onClick={actions.openCard}
              className={cn(
                BUTTON,
                "self-start border-green-600 bg-background text-green-900 shadow-none",
              )}
            >
              See it on the public list
            </Button>
          </div>
        ) : (
          <Button
            type="button"
            variant="outline"
            data-testid={testIds.projectCardLink}
            onClick={actions.openCard}
            className={cn(BUTTON, OUTLINE, "self-start")}
          >
            View your public card
          </Button>
        )}
        {opening === undefined ? (
          <div role="status" aria-label="The AI is writing" className="flex gap-1 px-1 py-1.5">
            {DOT_DELAYS.map((delay) => (
              <span
                key={delay}
                className={cn(
                  "size-1.5 animate-pulse rounded-full bg-muted-foreground motion-reduce:animate-none",
                  delay,
                )}
              />
            ))}
          </div>
        ) : opening.kind === "ai-unavailable" ? (
          <AiUnavailable onRetry={() => project && actions.askOpening(project.id)} />
        ) : (
          <div className="max-w-[92%] self-start rounded-[14px] rounded-bl-[4px] border border-border bg-card px-3.5 py-3 text-[15px] leading-[22px] whitespace-pre-wrap wrap-anywhere">
            {opening.text}
          </div>
        )}
        {declined ? (
          <Button
            type="button"
            variant="outline"
            data-testid={testIds.projectReadChat}
            onClick={() => onPastChat(project.id)}
            className={cn(BUTTON, OUTLINE, "self-start")}
          >
            Read the past planning chat
          </Button>
        ) : state.current && chat ? (
          chat(state.current)
        ) : null}
      </div>
    </div>
  );
}
