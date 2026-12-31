import { describe, expect, it } from "vitest";
import { initialState, type ServerState } from "../../../design/astra/src/coordinator/sample.ts";
import { applyCommand, projectWorld } from "../../../design/astra/src/coordinator/world.ts";
import type {
  Command,
  CoordinatorWorld,
  Effect,
  Viewer,
} from "../../../src/components/coordinator/port.ts";

function sample(scenario: "away" | "push" = "away") {
  let state: ServerState = initialState(scenario);
  let effect: Effect | null = null;
  const as = (viewer: Viewer, command: Command): CoordinatorWorld => {
    const next = applyCommand(state, viewer, command);
    state = next.state;
    effect = next.effect;
    return projectWorld(state, viewer, effect);
  };
  return {
    act: (command: Command) => as("volunteer", command),
    ngo: (command: Command) => as("ngo", command),
    say: (text: string, place = "chat") => as("volunteer", { type: "say", place, text }),
    view: (viewer: Viewer = "volunteer") => projectWorld(state, viewer),
    effect: () => effect,
  };
}

const lastReply = (world: CoordinatorWorld): string => {
  const entry = [...world.chat.feed]
    .reverse()
    .find((e) => e.kind === "message" && e.from === "coordinator");
  return entry && entry.kind === "message"
    ? entry.parts
        .map((p) => (p.kind === "text" ? p.text : ""))
        .join("")
        .trim()
    : "";
};

const lastThreadReply = (world: CoordinatorWorld, tid: string): string => {
  const thread = world.threads.find((t) => t.id === tid);
  return thread ? thread.messages[thread.messages.length - 1].text : "";
};

describe("the coordinator sample world does what the canvas does", () => {
  it("pauses the push from the header and names the threads that still run", () => {
    const w = sample().act({ type: "push", on: false, from: "header" });
    expect(w.push.state).toBe("paused");
    expect(w.push.running.map((t) => t.title)).toEqual(["Reminder emails", "Hours export"]);
    expect(lastReply(w)).toBe(
      'Push paused. I start nothing new until you resume it. Still running and using credits: Reminder emails, Hours export. Say "stop all" to pause them too.',
    );
    expect(w.push.rows[0]).toMatchObject({
      label: "Push paused",
      text: "You paused the push. Nothing new starts until you resume it.",
    });
    expect(w.push.all).toEqual({ label: "Pause running threads too", action: "pause" });
  });

  it("stops all when typed, and a log entry is added for each pause without removing earlier ones", () => {
    const s = sample();
    const before = s.view().push.rows.length;
    const w = s.say("stop all");
    expect(w.push.state).toBe("paused");
    expect(w.push.running).toEqual([]);
    expect(lastReply(w)).toBe(
      "Done. The push is paused and I paused every running thread: Reminder emails, Hours export. Nothing spends credits until you resume. Threads that wait for an answer are paused too: if you or Maya answer one, I record the answer and the thread stays paused. In Threads they stay under the person they wait for, marked paused.",
    );
    expect(w.push.rows.length).toBeGreaterThan(before);
    expect(w.threads.find((t) => t.id === "t1")).toMatchObject({ state: "paused", group: "you" });
  });

  it("stops all when the push pause and stop all come in one message", () => {
    const w = sample().say("Pause the push and stop all");
    expect(w.push.state).toBe("paused");
    expect(w.push.running).toEqual([]);
  });

  it("changes nothing when told not to stop all", () => {
    const w = sample().say("Don't stop all threads");
    expect(w.push.state).toBe("on");
    expect(w.push.running.length).toBe(2);
    expect(lastReply(w)).toMatch(/^I changed nothing\./);
  });

  it("tells what it did from the board log before the first push", () => {
    const s = sample("push");
    s.act({ type: "pull", item: "D-9", title: "Hours export" });
    const reply = lastReply(s.say("What did you do on my boards?"));
    expect(reply).not.toMatch(/06:1[12]/);
    expect(reply).toMatch(/your push was off, so I started nothing/);
  });

  it("records a decision picked on the card and resumes the thread", () => {
    const w = sample().act({ type: "decide", option: "Warn, then let the volunteer choose" });
    expect(w.threads.find((t) => t.id === "t1")?.status).toBe("working");
    expect(w.decision.result).toBe(
      "You chose: Warn, then let the volunteer choose. The thread resumed.",
    );
    expect(w.push.rows[0]).toMatchObject({
      label: "Resumed",
      text: "The answer unblocked D-4. The thread carried on. D-7 Shift swap starts when D-4 merges.",
    });
    expect(w.questions.find((g) => g.key === "settled")?.rows.map((r) => r.meta)).toContain(
      "You decided",
    );
  });

  it("shows a typed answer back first and records it only after the confirm press", () => {
    const s = sample();
    const read = s.say("warn them");
    expect(read.check).toEqual({
      place: "chat",
      text: 'I read that as your answer: "Warn, then let the volunteer choose". Record it? The thread then resumes and uses credits.',
      yesLabel: "Record this answer",
      choices: ["Block the second sign-up", "Allow it with no warning"],
    });
    expect(read.decision.open).toBe(true);
    const done = s.act({ type: "check", answer: "yes" });
    expect(done.check).toBeNull();
    expect(done.decision.open).toBe(false);
    expect(done.threads.find((t) => t.id === "t1")?.status).toBe("working");
    expect(s.say("maybe block, not sure").check).toBeNull();
  });

  it("records another choice from the check in one press, and only a listed one", () => {
    const s = sample();
    s.say("warn them");
    expect(s.act({ type: "check", answer: "yes", choice: "Maybe later" }).check).not.toBeNull();
    const done = s.act({ type: "check", answer: "yes", choice: "Allow it with no warning" });
    expect(done.check).toBeNull();
    expect(done.decision.result).toBe("You chose: Allow it with no warning. The thread resumed.");
  });

  it("pauses everything in one press and resumes both, as stop all and resume all do", () => {
    const typed = sample();
    typed.say("stop all");
    const s = sample();
    const paused = s.act({ type: "everything", action: "pause" });
    expect(paused.push).toEqual(typed.view().push);
    expect(lastReply(paused)).toBe(lastReply(typed.view()));
    expect(paused.push.running).toEqual([]);
    typed.say("resume all");
    const resumed = s.act({ type: "everything", action: "resume" });
    expect(resumed.push).toEqual(typed.view().push);
    expect(lastReply(resumed)).toBe(lastReply(typed.view()));
  });

  it("shows what goes to Maya, who sees it and when, before it is sent", () => {
    const s = sample();
    expect(s.view().outbox.remind).toEqual({
      words:
        'Priya sent you a reminder about her question: "When a volunteer signs up, do they pick a role (cook, driver, server), or does the coordinator assign it later?"',
      audience: "Only Maya sees it, in her Questions and updates.",
      when: "Maya gets it now, at 19:10 Toronto time.",
    });
    expect(s.view().outbox.invite.t3?.words).toBe(
      "Priya invited you to a discussion: Who is coming page",
    );
    s.act({ type: "memory-add", text: "Never message Maya after 19:00" });
    expect(s.view().outbox.post?.when).toBe(
      "Maya gets it at 08:00 tomorrow, Toronto time, because nothing goes to Maya after 19:00.",
    );
    s.act({ type: "memory-add", text: "Never message Maya" });
    expect(s.view().outbox.remind?.when).toBe(
      'Your rule "Never message Maya" holds it. If you send, I ask you first to make one exception. Then Maya gets it at 08:00 tomorrow, Toronto time, because nothing goes to Maya after 19:00.',
    );
    s.act({ type: "remind" });
    expect(s.view().outbox.remind?.when).toMatch(
      /Sending makes one exception\. Maya gets it at 08:00/,
    );
  });

  it("asks for the confirm press before a typed stop, then stops on the press", () => {
    const s = sample();
    const asked = s.say("stop", "t2");
    expect(s.effect()).toEqual({ confirm: "stop" });
    expect(lastThreadReply(asked, "t2")).toBe(
      "Press Confirm stop at the top to stop this thread, or Cancel to keep it.",
    );
    expect(asked.threads.find((t) => t.id === "t2")?.status).toBe("working");
    const stopped = s.act({ type: "stop", tid: "t2" });
    expect(stopped.threads.find((t) => t.id === "t2")?.status).toBe("stopped");
    expect(stopped.push.rows[0]).toMatchObject({
      label: "Stopped",
      thread: { id: "t2", title: "Reminder emails" },
    });
  });

  it("holds a reminder under a rule against messages until a second press", () => {
    const s = sample();
    s.act({ type: "memory-add", text: "Never message Maya" });
    const held = s.act({ type: "remind" });
    expect(lastReply(held)).toBe(
      'Your rule in Memory says not to message Maya, so I did not send it. Say "remind Maya anyway", or press Send reminder again, to make one exception.',
    );
    expect(held.plan.items.find((i) => i.key === "remind")?.sub).toBe(
      "Not sent. Your rule in Memory says not to message Maya. Press Send reminder again to make one exception.",
    );
    const sent = s.act({ type: "remind" });
    expect(lastReply(sent)).toBe(
      "Done. I sent Maya a reminder from you about the Shift roles question at 19:10, before her 20:00 limit. I will tell you when she answers.",
    );
  });

  it("turns an NGO idea into a suggestion and records the acceptance in its discussion", () => {
    const s = sample();
    s.act({ type: "add-idea", index: 0 });
    const w = s.act({ type: "suggestion", id: "S-1", action: "accept" });
    expect(lastReply(w)).toBe(
      "You accepted S-1 Could the reminder also go by WhatsApp. It is now a requirement on the PM board in your name, and your acceptance is in the Reminder emails discussion, where Maya can read it. It may need a paid service: I bring you the price before anything paid starts. I split it into build items first, and file them on the dev board at the 20:02 check, not before. I start the first one under your push then.",
    );
    expect(lastThreadReply(w, "t2")).toBe(
      "I accept this as new work: Could the reminder also go by WhatsApp. It uses the project’s credits and can move the finish date.",
    );
  });

  it("lets the volunteer use an answer the NGO sent", () => {
    const s = sample();
    const sent = s.ngo({ type: "ngo-answer", askId: "a1", pick: 2, words: "" });
    expect(sent.ngo.sent).toEqual([
      {
        id: "a1",
        question: expect.stringContaining("do they pick a role"),
        answer: "Both: they pick, and the coordinator can change it",
        used: false,
      },
    ]);
    expect(s.view().threads.find((t) => t.id === "t4")?.ngoAnswer?.answer).toBe(
      "Both: they pick, and the coordinator can change it",
    );
    const used = s.act({ type: "use-answer", tid: "t4" });
    expect(used.threads.find((t) => t.id === "t4")).toMatchObject({
      status: "working",
      doneSteps: 2,
    });
    expect(lastThreadReply(used, "t4")).toBe("Got it. I am building it that way now.");
  });

  it("lets the NGO change a sent answer or keep the old one", () => {
    const s = sample();
    s.ngo({ type: "ngo-answer", askId: "a1", pick: 0, words: "cooks only" });
    const changing = s.ngo({ type: "ngo-change", askId: "a1" });
    expect(changing.ngo.asks.map((a) => [a.id, a.changing, a.pick, a.note])).toEqual([
      ["a1", true, 0, "cooks only"],
    ]);
    expect(changing.ngo.sent).toEqual([]);
    const kept = s.ngo({ type: "ngo-keep", askId: "a1" });
    expect(kept.ngo.asks).toEqual([]);
    expect(kept.ngo.sent[0].answer).toBe("They pick a role when they sign up (cooks only)");
    s.ngo({ type: "ngo-change", askId: "a1" });
    const changed = s.ngo({ type: "ngo-answer", askId: "a1", pick: 1, words: "" });
    expect(changed.ngo.sent[0].answer).toBe("The coordinator assigns roles later");
    const events = s
      .view()
      .chat.feed.filter((e) => e.kind === "event")
      .map((e) => (e.kind === "event" ? e.text : ""));
    expect(events.slice(-2)).toEqual([
      "Now · Maya answered your question on Shift roles",
      "Now · Maya changed her answer on Shift roles",
    ]);
  });

  it("words the credits bar for each side, with no amounts", () => {
    const s = sample();
    expect(s.view().credits).toMatchObject({
      level: "green",
      leftPercent: 71,
      label: "plenty left",
      whoWarned: "the NGO is told",
      sub: "At this pace it lasts about 3 more weeks. The push can keep going. Your coordinator warns early if this turns yellow. ai4good gives these credits during the pilot.",
    });
    const ngo = s.view("ngo").credits;
    expect(ngo.sub).toBe(
      "At this pace it lasts about 3 more weeks. ai4good gives you these credits during the pilot. You are told early if this turns yellow.",
    );
    expect(ngo.rows.map((r) => r.title)).toContain("Volunteers sign up for shifts");
    expect(ngo.rows.map((r) => r.title)).not.toContain("Shift sign-up form");
  });

  it("starts the push in the fresh scenario and files the next item", () => {
    const s = sample("push");
    expect(s.view().push.state).toBe("off");
    const w = s.say("push the project");
    expect(w.push.state).toBe("on");
    expect(w.threads.map((t) => t.id)).toContain("t6");
    expect(w.push.rows.slice(0, 3).map((r) => r.label)).toEqual(["Started", "Moved", "Checked"]);
  });

  it("derives a held message's status from the current rules and sends it only when asked", () => {
    const s = sample();
    s.act({ type: "memory-add", text: "Never message Maya after 19:00" });
    s.act({ type: "remind" });
    const later = s.act({ type: "memory-add", text: "Never message Maya before 10:00" });
    expect(later.chat.actions[0].label).toBe("Reminder at 10:00");
    expect(later.chat.welcome.map((p) => (p.kind === "text" ? p.text : "")).join("")).toContain(
      "your reminder about D-5, at 10:00 tomorrow (your rule)",
    );
    const before = later.push.rows.length;
    s.act({ type: "memory-add", text: "Never message Maya" });
    const barred = s.act({ type: "memory-remove", list: "rules", index: 3 });
    expect(barred.push.rows.length).toBe(before + 1);
    expect(barred.plan.items.find((i) => i.key === "remind")?.title).toBe(
      "Your reminder to Maya is held by your rule",
    );
    expect(s.view("ngo").ngo.asks.find((a) => a.id === "a1")?.reminded).toBe(false);

    const t = sample();
    t.act({ type: "memory-add", text: "Never message Maya after 19:00" });
    t.act({ type: "remind" });
    const removed = t.act({ type: "memory-remove", list: "rules", index: 3 });
    expect(removed.check?.yesLabel).toBe("Send it now");
    expect(removed.chat.actions[0].label).toBe("Send the reminder now");
    const undone = t.act({
      type: "memory-restore",
      list: "rules",
      index: 3,
      line: { text: "Never message Maya after 19:00", when: "today" },
    });
    expect(undone.check).toBeNull();
    expect(undone.chat.actions[0].label).toBe("Reminder at 08:00");
    expect(t.view("ngo").ngo.asks.find((a) => a.id === "a1")?.reminded).toBe(false);
    t.act({ type: "memory-remove", list: "rules", index: 3 });
    const sent = t.say("send it");
    expect(lastReply(sent)).toBe("Sent. Maya got your reminder about D-5 at 19:10.");
    expect(t.view("ngo").ngo.asks.find((a) => a.id === "a1")?.reminded).toBe(true);
  });

  it("shows a typed message to Maya first under a rule it cannot read exactly, and sends a pressed one from its box", () => {
    const s = sample();
    const saved = s.say("Always show me a draft before messaging Maya");
    expect(lastReply(saved)).toBe(
      "I cannot tell exactly how this rule applies, so I will show you each message to Maya before it goes.",
    );
    const shown = s.say("remind Maya about shift roles");
    expect(shown.check).toMatchObject({ place: "chat", yesLabel: "Send to Maya" });
    expect(shown.check?.text).toContain(
      'This goes to Maya under your name: "Priya sent you a reminder about her question:',
    );
    expect(lastReply(shown)).toContain("so I have not sent it");
    expect(s.view("ngo").ngo.asks.find((a) => a.id === "a1")?.reminded).toBe(false);
    expect(lastReply(s.act({ type: "check", answer: "no" }))).toBe("I sent nothing to Maya.");
    expect(s.view("ngo").ngo.asks.find((a) => a.id === "a1")?.reminded).toBe(false);

    const sent = s.act({ type: "remind" });
    expect(sent.check).toBeNull();
    expect(lastReply(sent)).toBe(
      "Done. I sent Maya a reminder from you about the Shift roles question at 19:10, before her 20:00 limit. I will tell you when she answers.",
    );
    expect(s.view("ngo").ngo.asks.find((a) => a.id === "a1")?.reminded).toBe(true);

    s.act({ type: "add-idea", index: 0 });
    const told = s.say("tell Maya");
    expect(told.check?.yesLabel).toBe("Send to Maya");
    expect(
      s
        .view("ngo")
        .threads.find((t) => t.id === "t2")
        ?.messages.map((m) => m.text),
    ).not.toContain(
      'Priya put "Could the reminder also go by WhatsApp" on the project’s list as a suggestion. She decides whether it is built.',
    );
    s.act({ type: "check", answer: "no" });

    const accepted = s.act({ type: "suggestion", id: "S-1", action: "accept" });
    expect(accepted.check).toBeNull();
    expect(
      accepted.pm.columns.flatMap((c) => c.cards).find((c) => c.id === "S-1")?.suggestion?.open,
    ).toBe(false);

    const invited = s.act({ type: "invite", tid: "t1" });
    expect(invited.check).toBeNull();
    expect(s.view("ngo").ngo.invites).toContainEqual({ id: "t1", title: "Shift sign-up form" });

    const posted = s.act({ type: "ask-ngo", text: "Should a volunteer be warned?" });
    expect(posted.check).toBeNull();
    expect(posted.threads.find((t) => t.id === "t1")?.status).toBe("ngo");
  });

  it("shows the acceptance words on Questions and on the PM board from one source", () => {
    const s = sample();
    const w = s.act({ type: "add-idea", index: 0 });
    const warn =
      'Accept also posts your yes in that discussion, where Maya can read it: "I accept this as new work: Could the reminder also go by WhatsApp. It uses the project’s credits and can move the finish date."';
    const row = w.questions.flatMap((g) => g.rows).find((r) => r.suggestion === "S-1");
    expect(row?.note).toBe(warn);
    expect(w.pm.columns.flatMap((c) => c.cards).find((c) => c.id === "S-1")?.sub).toContain(warn);
  });

  it("says in the thread when a new rule holds a queued question to Maya", () => {
    const s = sample();
    s.act({ type: "memory-add", text: "Never message Maya after 18:00" });
    const queued = s.act({ type: "ask-ngo", text: "Should a volunteer be warned?" });
    expect(queued.decision.result).toBe(
      "Your question to Maya goes to her at 08:00 tomorrow. The thread waits for her answer.",
    );
    expect(queued.threads.find((t) => t.id === "t1")?.statusLabel).toBe(
      "Waiting on Maya · question at 08:00 tomorrow",
    );
    const before = queued.threads.find((t) => t.id === "t1")?.messages.map((m) => m.text) ?? [];
    const held = s.say("Never message Maya");
    expect(held.decision.result).toBe(
      'Your question to Maya is held by your rule "Never message Maya". It goes only if you make one exception. The thread waits.',
    );
    expect(held.threads.find((t) => t.id === "t1")?.statusLabel).toBe(
      "Waiting on Maya · question held by your rule",
    );
    const after = held.threads.find((t) => t.id === "t1")?.messages.map((m) => m.text) ?? [];
    expect(after.slice(0, before.length)).toEqual(before);
    expect(after[after.length - 1]).toBe(
      'Your rule "Never message Maya" now holds your question "Should a volunteer be warned?". It goes only if you make one exception.',
    );
  });

  it("names the dev board button as it is labelled when a rule holds Hours export", () => {
    const s = sample("push");
    s.say("Never start Hours export without my approval");
    const w = s.act({ type: "push", on: true, from: "card" });
    expect(lastReply(w)).toContain("press Start a thread now under D-9 on the dev board");
    expect(w.dev.columns.flatMap((c) => c.cards).find((c) => c.id === "D-9")?.pull).not.toBeNull();
  });

  it("says the volunteer started Hours export again after a stop and a pull", () => {
    const s = sample();
    const card = () => s.view().dev.columns.flatMap((c) => c.cards).find((c) => c.id === "D-9");
    const link = card()?.link?.action;
    const tid = link && link.kind === "open" ? link.to.tid : undefined;
    expect(tid).toBeDefined();
    s.act({ type: "stop", tid: tid as string });
    const w = s.act({ type: "pull", item: "D-9", title: "Hours export" });
    expect(w.credits.rows.find((r) => r.title === "Hours export")?.state).toContain(
      "started again by you",
    );
    expect(card()?.note?.text).toBe(
      "Started by your coordinator, then stopped and started again by you",
    );
  });

  it("acts on an offer only while it is current: anything else ends it", () => {
    const s = sample();
    s.act({ type: "memory-add", text: "Never message Maya after 18:00" });
    s.act({ type: "remind" });
    expect(s.act({ type: "memory-remove", list: "rules", index: 3 }).check?.yesLabel).toBe(
      "Send it now",
    );
    expect(s.act({ type: "check", answer: "no" }).check).toBeNull();
    expect(s.say("add a calendar view").check?.yesLabel).toBe("Add the suggestion");
    const later = s.say("send it");
    expect(lastReply(later)).toBe("I sent nothing yet.");
    expect(later.check?.yesLabel).toBe("Send it now");
    expect(s.view("ngo").ngo.asks.find((a) => a.id === "a1")?.reminded).toBe(false);
    s.act({ type: "thread-pause", tid: "t2", paused: true });
    const yes = s.say("yes");
    expect(yes.check).toBeNull();
    expect(s.view("ngo").ngo.asks.find((a) => a.id === "a1")?.reminded).toBe(false);
    s.say("send it");
    expect(lastReply(s.say("do it"))).toBe("Sent. Maya got your reminder about D-5 at 19:10.");
    expect(s.view("ngo").ngo.asks.find((a) => a.id === "a1")?.reminded).toBe(true);
  });

  it("adds a thread entry when a held message is sent, from the same change as chat and Questions", () => {
    const s = sample();
    s.act({ type: "memory-add", text: "Never message Maya after 18:00" });
    s.act({ type: "remind" });
    const freed = s.act({ type: "memory-remove", list: "rules", index: 3 });
    expect(lastThreadReply(freed, "t4")).toContain("It stays with me until you send it.");
    const sent = s.act({ type: "check", answer: "yes" });
    expect(lastReply(sent)).toBe("Sent. Maya got your reminder about D-5 at 19:10.");
    expect(lastThreadReply(sent, "t4")).toBe("Sent. Maya got your reminder about D-5 at 19:10.");
    expect(sent.push.rows[0]).toMatchObject({ label: "Sent" });
  });

  it("resumes a paused thread only on a message that is wholly a resume, in the thread and in chat", () => {
    const running = (w: CoordinatorWorld) => w.push.running.map((t) => t.title);
    const cases: [string, string][] = [
      [
        "Resume?",
        'I changed nothing. Resuming uses credits, so I resume only when you say "resume" and nothing else.',
      ],
      [
        "Resume tonight",
        'I changed nothing. Resuming uses credits, so I resume only when you say "resume" and nothing else.',
      ],
      [
        "Resume only with my approval",
        "I changed nothing. I cannot do it at a later time or on a condition from here. Say it without that and I do it now.",
      ],
      [
        "Continue without spending credits",
        "I changed nothing. I cannot set a spending limit from here. What is paused stays paused and spends nothing.",
      ],
      [
        "Resume and stop",
        "I changed nothing, because I read two instructions in that. Send them one at a time.",
      ],
    ];
    for (const [text, reply] of cases) {
      const s = sample();
      s.act({ type: "thread-pause", tid: "t2", paused: true });
      const w = s.say(text, "t2");
      expect(running(w), text).toEqual(["Hours export"]);
      expect(lastThreadReply(w, "t2"), text).toBe(reply);
    }
    const chat = sample();
    chat.act({ type: "thread-pause", tid: "t2", paused: true });
    for (const [text, reply] of cases.slice(1)) {
      const w = chat.say(text);
      expect(running(w), text).toEqual(["Hours export"]);
      expect(lastReply(w), text).toBe(reply);
    }
    for (const text of ["Resume", "please resume this thread now."]) {
      const s = sample();
      s.act({ type: "thread-pause", tid: "t2", paused: true });
      expect(running(s.say(text, "t2")), text).toEqual(["Reminder emails", "Hours export"]);
    }
  });

  it("changes nothing when one message holds two instructions, in chat and in a thread", () => {
    const twoText =
      "I changed nothing, because I read two instructions in that. Send them one at a time.";
    for (const text of [
      "pause the push and merge #12",
      "stop all and merge the who is coming page",
      "stop reminder emails and merge #12",
      "block them and pause the push",
    ]) {
      const s = sample();
      const before = s.view();
      const w = s.say(text);
      expect(s.effect(), text).toBeNull();
      expect(w.push.state, text).toBe(before.push.state);
      expect(w.push.running, text).toEqual(before.push.running);
      expect(w.check, text).toBeNull();
      expect(lastReply(w), text).toBe(twoText);
      const t = sample().say(text, "t3");
      expect(t.push.state, text).toBe("on");
      expect(lastThreadReply(t, "t3"), text).toBe(twoText);
    }
    const one = sample().say("stop all, and pause the push");
    expect(one.push.state).toBe("paused");
    expect(one.push.running).toEqual([]);
  });

  it("keeps the board log newest first when push entries follow other entries", () => {
    const s = sample("push");
    s.say("pause the push");
    s.act({ type: "stop", tid: "t2" });
    const before = s.view().push.rows;
    const after = s.say("resume all").push.rows;
    expect(after.slice(after.length - before.length)).toEqual(before);
    expect(after.slice(0, 3).map((r) => r.label)).toEqual(["Started", "Moved", "Stopped"]);
  });

  it("never adds a paid service from a message in a thread, in any state", () => {
    for (const text of [
      "add stripe payments",
      "add a Google Maps API key for the address field",
      "send the reminders through SendGrid",
    ])
      for (const tid of ["t1", "t2", "t3", "t5"]) {
        const s = sample();
        const was = s.view().threads.find((t) => t.id === tid)?.state;
        const said = s.say(text, tid);
        expect(said.check, text + " in " + tid).toBeNull();
        expect(lastThreadReply(said, tid), text + " in " + tid).toMatch(
          /^I added nothing\. That needs a paid service.*Project chat/,
        );
        const w = s.act({ type: "check", answer: "yes" });
        expect(w.threads.find((t) => t.id === tid)?.state, text + " in " + tid).toBe(was);
      }
  });

  it("says that nothing went to Maya when a thread message asks to tell her", () => {
    const s = sample();
    const w = s.say("tell Maya the form is ready", "t3");
    expect(lastThreadReply(w, "t3")).toBe(
      'I sent nothing to Maya. Write it in Project chat after "ask Maya", and I show you the words before they go.',
    );
    expect(s.view("ngo").ngo).toEqual(sample().view("ngo").ngo);
  });

  it("keeps a one-use exception to the thread whose invitation the rule held", () => {
    const s = sample();
    s.act({ type: "memory-add", text: "Never message Maya" });
    s.act({ type: "invite", tid: "t1" });
    const other = s.view();
    expect(other.outbox.invite.t3?.when).toContain("If you send, I ask you first");
    expect(other.outbox.invite.t1?.when).toContain("Sending makes one exception");
    const held = s.act({ type: "invite", tid: "t3" });
    expect(lastThreadReply(held, "t3")).toBe(
      "Your rule in Memory says not to message Maya, so I did not invite her. Press Invite Maya (NGO) again to make one exception.",
    );
    expect(s.view("ngo").ngo.invites.map((t) => t.id)).toEqual(["t2"]);
    s.act({ type: "invite", tid: "t3" });
    expect(s.view("ngo").ngo.invites.map((t) => t.id)).toEqual(["t2", "t3"]);
    expect(s.view().outbox.invite.t1?.when).toContain("If you send, I ask you first");
  });

  it("reads each pull request number in the earlier messages from its thread", () => {
    const history = sample()
      .view()
      .chat.history.flatMap((e) =>
        e.kind === "message"
          ? e.parts.map((p) => (p.kind === "text" ? p.text : ""))
          : e.kind === "thread"
            ? [e.text]
            : [],
      )
      .join(" ");
    expect(history).toContain("Opened pull request #9.");
    expect(history).toContain("Confirm merge of #9");
    expect(history).not.toContain("#12");
  });
});
