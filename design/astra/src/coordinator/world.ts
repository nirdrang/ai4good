import type {
  Action,
  BoardCard,
  ChatEntry,
  Command,
  CoordinatorWorld,
  Effect,
  LogRow,
  MemoryLine,
  Message,
  QuestionRow,
  RichPart,
  Thread,
  ThreadState,
  ThreadStatus,
  Tone,
  Viewer,
  View,
} from "../../../../src/components/coordinator/port";
import {
  ASK_DRAFT,
  ASK_DRAFT_CHOICES,
  BASE,
  CREDITS,
  DECISION,
  DEFAULT_STEPS,
  DONE_STEPS,
  HOURS_EXPORT,
  NGO_THREAD_LOGS,
  OUTPUT_COUNT,
  OUTPUTS,
  PREVIEW_SEEDED,
  PREVIEWS,
  PROJECT,
  STEPS,
  THREAD_LOGS,
  type Ask,
  type BaseThread,
  type ChatLine,
  type EventTag,
  type LogEvent,
  type MayaKind,
  type MayaMsg,
  type Pend,
  type ServerState,
  type ThreadLine,
} from "./sample";

type Mutable<T> = { -readonly [K in keyof T]: T[K] };

type Patch = Partial<Mutable<ServerState>> & {
  view?: View;
  tid?: string;
  confirmStop?: string | null;
  confirmMerge?: boolean;
  askDraftOpen?: boolean;
  logRows?: LogEvent[];
};

const LABEL: Record<ThreadState, string> = {
  you: "Waiting on you",
  ngo: "Waiting on Maya",
  answered: "Maya answered",
  working: "Working",
  paused: "Paused",
  review: "Ready for review",
  done: "Done",
  stopped: "Stopped",
};

const NGO_LABEL: Record<ThreadState, string> = {
  you: "Waiting on Priya",
  answered: "Waiting on Priya",
  ngo: "Waiting on you",
  working: "Being built",
  paused: "Paused",
  review: "Being checked",
  done: "Done",
  stopped: "Stopped",
};

const open = (view: View, tid?: string): Action => ({
  kind: "open",
  to: tid ? { view, tid } : { view },
});
const run = (command: Command): Action => ({ kind: "command", command });
const openReq = (req: string): Action => ({ kind: "open", to: { view: "pm", highlight: [req] } });
const OFFER_QUESTION =
  "I do not have a plain answer for that, and I sent nothing to Priya. Do you want me to ask her? Say yes and I send her this: ";
const OFFER_REQUEST =
  "Say yes and I send it to her. She decides with you whether it goes in, and only then the 100% changes.";
const text = (t: string): RichPart => ({ kind: "text", text: t });
const OFFER_YES = /^(yes|yes please|ok|okay|sure|please do|do it|go ahead)[.!]*$/i;
const OFFER_NO = /^(no|no thanks|cancel|don't|dont|do not)( do it| send it)?[.!]*$/i;
const SEND_IT =
  /^(please |ok,? |yes,? )*(send|post) (it|them|the (reminder|invitation|question|note))( now)?( to maya)?[.!]*$/i;
const NOW = "19:10";
const REMEMBERED = /^(remember( that)?|note that|from now on)\W*\s*/i;
const directs = (body: string) =>
  /^(please )?(ask|always|never|only|do not|don't|dont|no|stop|wait|check|keep|avoid|make sure)\b/i.test(
    body,
  ) ||
  /\b(ask|tell|check with) me\b|\b(before|after) (you|starting|you start)\b|\byou\b.*\b(never|always|only|not|must|should)\b|\b(never|always|only|do not|don't|dont)( \w+)? (start|message|send|merge|remind|ask|spend|use|post|invite|tell|push|pause|stop)\b/i.test(
    body,
  );
const ANSWER_WORD = new RegExp(
  "^(" + DECISION.options.map(([label]) => label.split(/\W/)[0]).join("|") + ")\\b",
  "i",
);
const instructionOf = (clause: string) => {
  const c = clause.replace(
    /^((please|ok|okay|yes|so|now|just|also|then|and|can you|could you|i want you to),?\s+)+/i,
    "",
  );
  const all = /^(stop|pause|hold) (all|every|everything)\b|^stop everything\b/i.test(c)
    ? "off"
    : /^(resume|restart|start|unpause) (all|every|everything)\b/i.test(c)
      ? "on"
      : "";
  if (all) return "all-" + all;
  if (ANSWER_WORD.test(c)) return "answer";
  if (/^((pause|stop|hold) (the |my )?push|(turn|switch) off (the |my )?push)/i.test(c))
    return "push-off";
  if (/^((resume|restart|start) (the |my )?push|(turn|switch) on (the |my )?push)/i.test(c))
    return "push-on";
  const v = c.match(
    /^(pause|stop|resume|restart|unpause|continue|start|merge|push|tell(?! me)|message|email|text|remind(?! me)|invite|ask(?! me)|send|post|accept|dismiss|pull|add|make|change|fix|remove|delete|rename|move|show(?! me)|hide|put|replace|build|create|use|connect)\b/i,
  );
  if (!v) return null;
  return /^(add|make|change|fix|remove|delete|rename|move|show|hide|put|replace|build|create|use|connect)$/i.test(
    v[1],
  )
    ? "work"
    : v[1].toLowerCase();
};
const twoInstructions = (t: string) => {
  if (/\?$|^(always|never|rule\b|remember|note that|from now on|do not|don't|dont)/i.test(t))
    return false;
  if (
    /\b(but|except|unless)\b/i.test(t) &&
    !/^(add|ask)\b/i.test(t) &&
    /\b(push|pushing|pause|stop|resume|start|merge|remind|tell)\b/i.test(t)
  )
    return true;
  const parts = t.split(/\s*(?:[,;]|[.!](?=\s)|\b(?:and then|and|then|also|plus)\b)\s*/i);
  const kinds = parts
    .map((p, i) => (i > 0 && /\bto \w+$/i.test(parts[i - 1]) ? null : instructionOf(p)))
    .filter((k): k is string => !!k);
  const distinct = kinds.filter(
    (k, i) =>
      (k !== "work" || kinds.indexOf(k) === i) &&
      !(k === "push-off" && kinds.includes("all-off")) &&
      !(k === "push-on" && kinds.includes("all-on")),
  );
  return distinct.length > 1;
};
const PAID_SERVICE =
  /\b(whatsapp|sms|text messages?|twilio|sendgrid|mailgun|mailchimp|postmark|vonage|messagebird|stripe|paypal|square|braintree|google maps|maps api|openai|firebase|aws|zapier)\b|\bapi[- ]?keys?\b|\b(paid|pay|pays|paying|payments?|subscriptions?|billing|billed|buy|purchase|fees?|charge)\b|\b(through|via|using|connect(ed)? (it )?(to|with)|integrate( it)?( with)?) (?!Maya\b|Priya\b)[A-Z]\w+/i;
const paidService = (t: string) =>
  PAID_SERVICE.test(t) && !/\?$|^(do not|don't|dont|no|never|without)\b/i.test(t);
const NEXT_CHECK = "20:02";
const mins = (h: string) => Number(h.slice(0, -3)) * 60 + Number(h.slice(-2));

const clock = (x: string) => {
  const hh = (h: number | string, m?: string) => String(h).padStart(2, "0") + ":" + (m || "00");
  return x
    .replace(/\b(past|later than)(?= \d)/gi, "after")
    .replace(/\b(earlier than|until|till|til)(?= \d)/gi, "before")
    .replace(/\b(\d{1,2})[.h](\d{2})\b/gi, "$1:$2")
    .replace(/\b(1[0-2]|0?[1-9])(?:[:.](\d{2}))? ?([ap])\.?m\b\.?/gi, (_, h, m, a) =>
      hh((Number(h) % 12) + (a.toLowerCase() === "p" ? 12 : 0), m),
    )
    .replace(/\b(after|before|between|and) (\d{1,2})(?![\d:.]\d|\d)/gi, (all, w, h) =>
      Number(h) > 23
        ? all
        : w + " " + hh(Number(h) < 12 && /after|and/i.test(w) ? Number(h) + 12 : h),
    );
};
const negRule = (x: string) => /\b(never|do not|don't|dont|don’t|no|not|nothing)\b/i.test(x);
const hoursOf = (rules: ServerState["rules"]) =>
  rules
    .map((x) => ({ text: clock(x.text) }))
    .reduce(
      (o, x) => {
        const neg = negRule(x.text);
        const between = x.text.match(/maya\b.*\bbetween (\d{1,2}:\d{2}) and (\d{1,2}:\d{2})/i);
        const put = (k: "from" | "to", h: string) => o[k].push(h.padStart(5, "0"));
        if (between) {
          if (!neg) {
            put("from", between[1]);
            put("to", between[2]);
          }
          return o;
        }
        if (/\bmaya\b/i.test(x.text))
          Array.from(x.text.matchAll(/\b(after|before) (\d{1,2}:\d{2})/gi)).forEach((m) =>
            put((m[1].toLowerCase() === "after") === neg ? "to" : "from", m[2]),
          );
        return o;
      },
      { from: ["08:00"], to: [] as string[] },
    );
const holdOf = (rules: ServerState["rules"], now: string) => {
  const hours = hoursOf(rules);
  const from = hours.from.sort().pop() as string;
  const cut = hours.to.length ? hours.to.sort()[0] : "";
  const hold: { at: string; day: "today" | "tomorrow"; why: string } | null =
    cut && mins(now) >= mins(cut)
      ? { at: from, day: "tomorrow", why: "nothing goes to Maya after " + cut }
      : mins(now) < mins(from)
        ? { at: from, day: "today", why: "nothing goes to Maya before " + from }
        : null;
  return { from, cut, hold };
};
const MAYA_ACTS = {
  message: /\b(messages?|messaging|contact\w*|write|text|send|email|ask|tell)\b/i,
  remind: /\b(remind\w*)\b/i,
  invite: /\b(invit\w*)\b/i,
  post: /\b(post\w*)\b/i,
};
type MayaAct = keyof typeof MAYA_ACTS;
const barRule = (rules: ServerState["rules"], act: MayaAct) =>
  rules.find((r) => {
    const c = clock(r.text);
    if (/\b(after|before|between) \d/i.test(c) || !/\bmaya\b/i.test(c)) return false;
    const neg = c.match(/\b(never|do not|don't|dont|no)\b/i);
    if (!neg) return false;
    const rest = c
      .slice((neg.index || 0) + neg[0].length)
      .replace(
        /\b(send|write|text|email|ask|tell|give)\b(?=[^,.;]*\b(reminders?|invit\w*)\b)/gi,
        "",
      );
    return MAYA_ACTS[act].test(rest) || (act !== "message" && MAYA_ACTS.message.test(rest));
  });
const reviewsMaya = (text: string) => {
  const r = [{ text, when: "" }];
  const hours = hoursOf(r);
  const known =
    hours.to.length > 0 ||
    hours.from.length > 1 ||
    (Object.keys(MAYA_ACTS) as MayaAct[]).some((act) => !!barRule(r, act));
  return (
    !known &&
    /\b(maya|ngo|messag\w*|drafts?|posts?|posting|invit\w*|remind\w*)\b/i.test(
      text.replace(/\breminder emails?\b/gi, ""),
    )
  );
};
const ACT: Record<MayaKind, MayaAct> = {
  remind: "remind",
  post: "post",
  invite: "invite",
  accept: "message",
  tell: "message",
};

export type MayaStatus =
  | { readonly state: "sent"; readonly at: string }
  | { readonly state: "barred"; readonly rule: string; readonly word: MayaAct }
  | {
      readonly state: "held";
      readonly at: string;
      readonly day: "today" | "tomorrow";
      readonly why: string;
    }
  | { readonly state: "free" };

export function mayaStatus(
  m: MayaMsg,
  rules: ServerState["rules"],
  exception: boolean,
  now: string,
): MayaStatus {
  if (m.sent) return { state: "sent", at: m.sent };
  const bar =
    barRule(rules, "message") || (ACT[m.kind] !== "message" && barRule(rules, ACT[m.kind]));
  if (bar && !exception)
    return {
      state: "barred",
      rule: bar.text,
      word: barRule(rules, "message") ? "message" : ACT[m.kind],
    };
  const { hold } = holdOf(rules, now);
  return hold ? { state: "held", ...hold } : { state: "free" };
}

function session(s: ServerState, viewer: Viewer) {
  const isDev = viewer === "volunteer";
  let acc: Partial<Mutable<ServerState>> = {};
  const fx: Mutable<Effect> = {};

  const base: Record<string, BaseThread> = { ...BASE };
  s.extra.forEach((e) => {
    base[e.id] = e;
  });
  const ids = Object.keys(base);
  const prNo = (id: string) => "#" + (base[id] && base[id].pr);
  const tname = (id: string) =>
    (base[id] || s.extra.find((e) => e.id === id) || { title: "" }).title;
  const st = (id: string): ThreadState =>
    s.paused[id] && ["working", "you", "ngo", "answered"].indexOf(s.status[id]) >= 0
      ? "paused"
      : s.status[id];
  const gst = (id: string): ThreadState =>
    ["you", "ngo", "answered"].indexOf(s.status[id]) >= 0 ? s.status[id] : st(id);
  const live = (id: string) => ["done", "stopped"].indexOf(s.status[id]) < 0;
  const holds = (id: string) => live(id) && s.status[id] !== "review";
  const running = ids.filter((id) => s.status[id] === "working" && !s.paused[id]);
  const runLine = running.length
    ? " Still running and using credits: " + running.map((id) => base[id].title).join(", ") + "."
    : "";
  const pausedLive = ids.filter((id) => s.paused[id] && live(id));
  const pauseAll = () => {
    const pz = { ...s.paused };
    ids.filter(holds).forEach((id) => {
      pz[id] = true;
    });
    return pz;
  };
  const allText =
    "Done. The push is paused and I paused " +
    (running.length
      ? "every running thread: " + running.map((id) => base[id].title).join(", ")
      : "no running thread, because none was running") +
    ". Nothing spends credits until you resume. Threads that wait for an answer are paused too: if you or Maya answer one, I record the answer and the thread stays paused. In Threads they stay under the person they wait for, marked paused.";
  const stillText = pausedLive.length
    ? " Still paused by you: " +
      pausedLive.map((id) => base[id].title).join(", ") +
      '. Say "resume all" to resume them too.'
    : "";
  const factRows0: MemoryLine[] = s.facts.map((r) => {
    const st3 = s.status.t3;
    if (!/#12, who is coming page, (waits|is being)/.test(r.text) || st3 === "review") return r;
    const w =
      st3 === "done"
        ? "merged by you"
        : st3 === "stopped"
          ? "stopped by you. It is not merged"
          : /is being/.test(r.text)
            ? "is being changed at your request"
            : "is being worked on again";
    return { when: "Today", text: "Pull request #12, who is coming page, " + w + "." };
  });
  const resumedText = (id: string) =>
    ({
      you: "Resumed. I still wait for your decision on the question above, so nothing starts and nothing is spent.",
      ngo: "Resumed. I still wait for Maya’s answer, so nothing starts and nothing is spent.",
      answered: "Resumed. Press Use answer and resume the thread to carry on with Maya’s answer.",
    })[s.status[id] as "you" | "ngo" | "answered"] ||
    "Resumed. I carry on with the current step and it uses credits.";
  const addLog = (tlog: ServerState["tlog"], id: string, entries: ThreadLine[]) => ({
    ...tlog,
    [id]: (tlog[id] || []).concat(entries),
  });
  const restartedByYou = (id: string) =>
    (s.tlog[id] || []).some((l) => l.text.startsWith("Restarted from your pull"));
  const stepsOf = (id: string) => STEPS[id] || DEFAULT_STEPS;
  const doneCount = (id: string) => (s.step[id] !== undefined ? s.step[id] : DONE_STEPS[id] || 0);
  const pctFree = Math.round(((CREDITS.total - CREDITS.settled) / CREDITS.total) * 100);
  const level = pctFree > 20 ? "green" : pctFree > 5 ? "yellow" : "red";
  const fuelWord = pctFree > 20 ? "plenty left" : pctFree > 5 ? "getting low" : "almost empty";
  const t1st = s.status.t1;

  const { cut, hold: mayaHold } = holdOf(s.rules, NOW);
  const lateRule = !!cut;
  const barred = (act: MayaAct) => !!barRule(s.rules, act);
  const barWord = (act: MayaAct) => (barred("message") ? "message" : barred(act) ? act : "");
  const noRemind = !!barWord("remind");
  const noMsg = barred("message");
  const reviewRule = s.rules.map((x) => x.text).find(reviewsMaya);
  const acceptWords = (title: string) =>
    "I accept this as new work: " +
    title +
    ". It uses the project’s credits and can move the finish date.";
  const acceptWarn = (g: { id: string; title: string }) =>
    noMsg && s.mayaOk === g.id
      ? "Not accepted yet. Your rule in Memory says not to message Maya, and accepting posts your yes in that discussion. Press Accept again to make one exception."
      : 'Accept also posts your yes in that discussion, where Maya can read it: "' +
        acceptWords(g.title) +
        '"';
  const holdStart = (t0: string) => {
    const t = t0.replace(/^(rule|remember|note)( that)?\W*\s*/i, "");
    if (
      !/\?$/.test(t) &&
      /\b(ask|tell|check with) me\b.*\bbefore\b|\b(get|have|wait for) my (ok|okay|yes|approval|go-ahead)\b/i.test(
        t,
      ) &&
      /\b(before|for) (you )?((start|begin)(ning|ing)?( (any|a|new|the|each|every|all|more))*( (work|threads?|items?|things?|anything|something|one))*|(any|each|every|a|all)( new)? (threads?|items?|work))[.! ]*$/i.test(
        t,
      )
    )
      return true;
    if (/\b(more|less) than\b|\b(on|per|for) (one|a|each|any|every) (thread|item)\b/i.test(t))
      return false;
    if (
      /\b(use|using|spend|spending)\b.*\bcredits?\b.*\b(until|unless|without)\b|\b(ask|tell|check with) me\b.*\bbefore\b.*\b(using|use|spend|spending)\b.*\bcredits?\b/i.test(
        t,
      ) &&
      !/\?$/.test(t)
    )
      return true;
    return (
      !/\?$|^(please )?ask maya/i.test(t) &&
      /\b(until|unless|without|ask|tell|check with)\b/i.test(t) &&
      /\b(start|starting|begin|beginning)( any| a| an| all| new| the| more| another| other)*( work| anything| threads?| items?| something| things?)?( new| else)*(\s*$|[.,;!]|\s+(until|unless|without|before|and)\b)/i.test(
        t,
      )
    );
  };
  const NAMED: Record<string, RegExp> = {
    t1: /sign-?up/i,
    t2: /reminder|\bemails?\b/i,
    t3: /who.?s? is coming|#12|\bd-?8\b/i,
    t4: /\broles?\b/i,
    t5: /sign-?in|google/i,
    t6: /\bhours\b|export/i,
  };
  const named = (t: string) => ids.filter((id) => (NAMED[id] || /$^/).test(t));
  const startish = (x: string) =>
    /\b(start\w*|begin\w*|new (threads?|work|items?)|spend\w*|credits?)\b/i.test(x) &&
    !/\bmaya\b/i.test(x) &&
    !holdStart(x);
  const unclearRule = (x: string) =>
    startish(x) && !/\d/.test(x) && !named(x).length && !/swap/i.test(x);
  const holdsHours = (x: string) =>
    startish(x) &&
    !/\d/.test(x) &&
    NAMED.t6.test(x) &&
    /\b(ask|tell|check with) me\b|\bmy (ok|okay|yes|approval|go-ahead)\b|\buntil i\b|\b(never|do not|don't|dont|no)\b/i.test(
      x,
    );
  const hoursHold = s.rules.map((x) => x.text).find(holdsHours);
  const hrsRule = s.rules
    .map((x) => x.text)
    .filter((x) => !/^Start every unblocked/i.test(x))
    .find(startish);
  const startHeldAt = (at: string) =>
    s.rules
      .map((x) => x.text)
      .filter((x) => !/^Start every unblocked/i.test(x) && startish(x))
      .map((x) => {
        const c = clock(x);
        if (!negRule(c)) return null;
        const after = c.match(/\bafter (\d{1,2}:\d{2})/i);
        if (after && mins(at) >= mins(after[1])) return { rule: x, from: null };
        const before = c.match(/\bbefore (\d{1,2}:\d{2})/i);
        if (before && mins(at) < mins(before[1]))
          return { rule: x, from: before[1].padStart(5, "0") };
        return null;
      })
      .find((x) => x !== null);
  const startHold = startHeldAt(NEXT_CHECK);
  const hrsNote = hrsRule ? ' Your rule still holds: "' + hrsRule.replace(/[.!]+$/, "") + '".' : "";
  const d9pulled = s.extra.some((e) => e.item === "D-9");
  const ngoAskOpen = s.asks.find((a) => a.tid === "t4" && a.state === "open");
  const openAsks = s.asks.filter((a) => a.state === "open");
  const rolesGone = s.asks.some((a) => a.id === "a1" && a.state === "withdrawn");
  const stOf = (m: MayaMsg, rules: ServerState["rules"] = s.rules) =>
    mayaStatus(m, rules, m.exception, NOW);
  const liveMsg = (m: MayaMsg, asks: readonly Ask[] = s.asks) =>
    m.kind === "remind" || m.kind === "post"
      ? asks.some((a) => a.id === m.ref && a.state === "open")
      : m.kind === "invite"
        ? live(m.ref)
        : true;
  const queuedOf = (outbox: readonly MayaMsg[], asks: readonly Ask[] = s.asks) =>
    outbox.filter((m) => !m.sent && liveMsg(m, asks));
  const queued = queuedOf(s.outbox);
  const freeMsgs = queued.filter((m) => stOf(m).state === "free");
  const newMsg = (kind: MayaKind, ref: string, exception: boolean): MayaMsg => ({
    id: "m" + (s.outbox.length + 1),
    kind,
    ref,
    asked: NOW,
    exception,
    sent: null,
  });
  const queue = (m: MayaMsg) => {
    const x = stOf(m);
    return { x, outbox: s.outbox.concat([x.state === "free" ? { ...m, sent: NOW } : m]) };
  };
  const msgFor = (kind: MayaKind, ref: string) =>
    s.outbox.filter((m) => m.kind === kind && m.ref === ref).pop();
  const remMsg = msgFor("remind", "a1");
  const remSt = remMsg ? stOf(remMsg) : null;
  const reminded = !remSt ? null : remSt.state === "sent" ? "sent" : "queued";
  const invitedTo = (id: string) => !!msgFor("invite", id);
  const inThread = (id: string) => {
    const m = msgFor("invite", id);
    return !!m && !!m.sent;
  };
  const postSent = (a: Ask) => {
    const m = msgFor("post", a.id);
    return !m || !!m.sent;
  };
  const postQueued = (a: Pick<Ask, "id">) => {
    const m = msgFor("post", a.id);
    return !!m && !m.sent;
  };
  const agoOf = (a: Ask) => {
    const m = msgFor("post", a.id);
    return m && !m.sent ? "This " + goes(stOf(m)) : "Asked " + a.ago;
  };
  const goes = (x: MayaStatus) =>
    x.state === "sent"
      ? "went to Maya at " + x.at
      : x.state === "held"
        ? "goes to Maya at " + x.at + " " + x.day
        : x.state === "barred"
          ? 'is held by your rule "' + x.rule.replace(/[.!]+$/, "") + '"'
          : "can go to Maya now";
  const whatOf = (m: MayaMsg) => {
    const a = s.asks.find((q) => q.id === m.ref);
    const g = s.suggestions.find((q) => q.id === m.ref);
    return m.kind === "remind"
      ? "your reminder about D-5"
      : m.kind === "post"
        ? 'your question "' + (a ? a.q : "") + '"'
        : m.kind === "invite"
          ? "your invitation to " + tname(m.ref)
          : m.kind === "accept"
            ? "your acceptance of " + m.ref + (g ? " " + g.title : "")
            : "your note about " + m.ref + (g ? " " + g.title : "");
  };
  const homeOf = (m: MayaMsg) => {
    const a = s.asks.find((q) => q.id === m.ref);
    const g = s.suggestions.find((q) => q.id === m.ref);
    return m.kind === "remind"
      ? "t4"
      : m.kind === "post"
        ? a && base[a.tid]
          ? a.tid
          : null
        : m.kind === "invite"
          ? m.ref
          : g && g.tid
            ? g.tid
            : m.kind === "tell"
              ? "t2"
              : null;
  };
  const postToMaya = () => {
    const m = msgFor("post", "a2");
    const x = m ? stOf(m) : null;
    return !x || x.state === "sent"
      ? "Posted to Maya as a question. The thread waits for her answer."
      : "Your question to Maya " +
          (x.state === "barred"
            ? 'is held by your rule "' +
              x.rule.replace(/[.!]+$/, "") +
              '". It goes only if you make one exception. The thread waits.'
            : x.state === "held"
              ? "goes to her at " + x.at + " " + x.day + ". The thread waits for her answer."
              : "is not sent yet. It goes when you send it. The thread waits.");
  };
  const goesShort = (x: MayaStatus) =>
    x.state === "sent"
      ? "sent " + x.at
      : x.state === "held"
        ? "at " + x.at + " " + x.day
        : x.state === "barred"
          ? "held by your rule"
          : "can go now";
  const sendText =
    'Say "send it", or press Send it now, and it goes. Nothing goes to Maya until you do.';
  const queuedLine = queued.length
    ? " Waiting to go to Maya: " +
      queued
        .map((m) => {
          const x = stOf(m);
          return (
            whatOf(m) +
            (x.state === "held"
              ? ", at " + x.at + " " + x.day + " (your rule)"
              : x.state === "barred"
                ? ', held by your rule "' + x.rule.replace(/[.!]+$/, "") + '"'
                : ", which nothing holds now: it goes when you send it")
          );
        })
        .join("; ") +
      "."
    : "";
  const remindNote =
    noRemind && s.mayaOk === "remind" && (!remSt || remSt.state === "barred")
      ? "Not sent. Your rule in Memory says not to " +
        (noMsg ? "message" : "remind") +
        " Maya. Press Send reminder again to make one exception."
      : "";
  const threadOf: Record<string, string> = {
    "D-4": "t1",
    "D-6": "t2",
    "D-8": "t3",
    "D-5": "t4",
    "D-2": "t5",
  };

  const evs = (o: Patch): LogEvent[] => {
    const out: LogEvent[] = [];
    const was = s.status;
    const now = o.status || was;
    const pz = o.paused || s.paused;
    Object.keys(now).forEach((id) => {
      const a = was[id];
      const b = now[id];
      const it = (base[id] || { item: "" }).item;
      if (!a || a === b) return;
      if (b === "stopped")
        out.push([
          "ask",
          "Stopped",
          "You stopped " +
            tname(id) +
            ". The push never restarts an item you stopped; start it again from the dev board when you want.",
          id,
        ]);
      else if (a === "stopped")
        out.push([
          "start",
          "Restarted",
          "You started " + tname(id) + " again from the dev board.",
          id,
        ]);
      else if (b === "done")
        out.push([
          "move",
          "Moved",
          it +
            " " +
            tname(id) +
            " merged: Done on the dev board. Its requirement moves to Done on the PM board once its acceptance checks pass.",
          id,
        ]);
      else if (a === "review")
        out.push([
          "start",
          "Resumed",
          "You asked for a change to " + tname(id) + ", so " + it + " left review.",
          id,
        ]);
      else if (b === "ngo") out.push(["ask", "Blocked", it + " now waits on Maya’s answer.", id]);
      else if (b === "working")
        out.push(
          pz[id]
            ? ["move", "Answered", it + " has the answer and stays paused until you resume it.", id]
            : [
                "start",
                "Resumed",
                "The answer unblocked " +
                  it +
                  ". The thread carried on." +
                  (id === "t1"
                    ? (o.handoff || s.handoff) === "auto"
                      ? " D-7 Shift swap starts when D-4 merges" +
                        (hrsRule ? ", if your start rule allows it" : "") +
                        "."
                      : " D-7 Shift swap waits for D-4, and I ask you before I start it."
                    : ""),
                id,
              ],
        );
    });
    if (o.decision && s.decision && o.decision !== s.decision)
      out.push([
        "move",
        "Answered",
        "You changed your answer on D-4 to: " + o.decision + ".",
        "t1",
      ]);
    if (o.paused) {
      const after = o.paused;
      Object.keys({ ...s.paused, ...after }).forEach((id) => {
        if (!!after[id] !== !!s.paused[id])
          out.push(
            after[id]
              ? [
                  "ask",
                  "Paused",
                  "You paused " + tname(id) + ". It spends nothing while it is paused.",
                  id,
                ]
              : ["start", "Resumed", "You resumed " + tname(id) + ".", id],
          );
      });
    }
    if (o.handoff && !s.fresh && (o.handoff === "auto") !== (s.handoff === "auto"))
      out.push(
        o.handoff === "auto"
          ? ["check", "Push on", "You resumed the push. I start every unblocked item again.", null]
          : [
              "ask",
              "Push paused",
              o.rules
                ? "I paused the push to match your new rule. Nothing new starts until you resume it."
                : "You paused the push. Nothing new starts until you resume it.",
              null,
            ],
      );
    (o.outbox || []).forEach((m) => {
      const old = s.outbox.find((x) => x.id === m.id);
      if (!old && m.kind === "remind")
        out.push([
          "ask",
          "Reminder",
          m.sent
            ? "I sent Maya your reminder about D-5."
            : "Your reminder about D-5 " +
              goes(stOf(m, o.rules || s.rules)) +
              ", because of your rule.",
          "t4",
        ]);
    });
    (o.suggestions || []).forEach((g) => {
      const old = s.suggestions.find((x) => x.id === g.id);
      if (!old)
        out.push([
          "file",
          "Added",
          "You added " + g.id + " " + g.title + " to the PM board as a suggestion.",
          null,
        ]);
      if (old && old.state !== g.state)
        out.push([
          "move",
          g.state === "accepted" ? "Accepted" : "Dismissed",
          "You " + g.state + " " + g.id + " " + g.title + " on the PM board.",
          null,
        ]);
    });
    return out;
  };

  const moveHeld = (rules: ServerState["rules"], o: Partial<Mutable<ServerState>>) => {
    const moved = queuedOf(o.outbox || s.outbox, o.asks || s.asks)
      .map((m) => ({ m, was: stOf(m), now: stOf(m, rules) }))
      .filter((x) => JSON.stringify(x.was) !== JSON.stringify(x.now));
    if (!moved.length) return null;
    const say = (m: MayaMsg, now: MayaStatus) =>
      now.state === "held"
        ? "Your rules changed, so " +
          whatOf(m) +
          " now goes to Maya at " +
          now.at +
          " " +
          now.day +
          "."
        : now.state === "barred"
          ? 'Your rule "' +
            now.rule.replace(/[.!]+$/, "") +
            '" now holds ' +
            whatOf(m) +
            ". It goes only if you make one exception."
          : "No rule holds " + whatOf(m) + " now. It stays with me until you send it.";
    const free = moved.filter((x) => x.now.state === "free");
    const rows: LogEvent[] = moved.map((x) => [
      "ask",
      x.now.state === "held" ? "Moved" : x.now.state === "barred" ? "Held" : "Ready",
      say(x.m, x.now),
      homeOf(x.m),
    ]);
    const patch: Partial<Mutable<ServerState>> = {
      tlog: moved.reduce((tlog, x) => {
        const home = homeOf(x.m);
        if (!home || !base[home]) return tlog;
        return addLog(
          tlog,
          home,
          x.m.kind !== "invite"
            ? [{ who: "AI", text: say(x.m, x.now), own: true }]
            : [
                {
                  who: "AI",
                  text:
                    x.now.state === "held"
                      ? "Your rules changed, so Maya gets the invitation at " +
                        x.now.at +
                        " " +
                        x.now.day +
                        "."
                      : x.now.state === "barred"
                        ? 'Your rule "' +
                          x.now.rule.replace(/[.!]+$/, "") +
                          '" now holds the invitation. Maya gets it only if you make one exception.'
                        : "No rule holds the invitation now. Maya gets it when you send it.",
                },
              ],
        );
      }, o.tlog || s.tlog),
      chat: (o.chat || s.chat).concat([
        {
          k: "ai",
          text: moved.map((x) => say(x.m, x.now)).join(" ") + (free.length ? " " + sendText : ""),
        },
      ]),
      ...(free.length && !o.pend ? { pend: { where: "chat", kind: "send" as const } } : {}),
    };
    return { patch, rows };
  };

  const set = (p: Patch) => {
    const { view, tid, confirmStop, confirmMerge, askDraftOpen, logRows, ...o0 } = p;
    if (view) fx.open = tid ? { view, tid } : { view };
    if (confirmStop !== undefined || confirmMerge !== undefined)
      fx.confirm = confirmStop ? "stop" : confirmMerge ? "merge" : null;
    if (askDraftOpen) fx.askDraft = true;
    const o: Partial<Mutable<ServerState>> =
      isDev && s.mayaOk && !("mayaOk" in o0) ? { mayaOk: null, ...o0 } : { ...o0 };
    const after = o.paused;
    if (after && !o.status)
      Object.keys(s.status).forEach((id) => {
        if (!!after[id] !== !!s.paused[id] && (o.tlog || s.tlog)[id] === s.tlog[id])
          o.tlog = addLog(o.tlog || s.tlog, id, [
            {
              who: "AI",
              text: after[id]
                ? "Paused. Nothing runs or uses credits here until it is resumed."
                : resumedText(id),
            },
          ]);
      });
    const moved = o.rules ? moveHeld(o.rules, o) : null;
    if (moved) Object.assign(o, moved.patch);
    const sent = (o.outbox || []).filter((m) => {
      const old = s.outbox.find((x) => x.id === m.id);
      return !!old && !old.sent && !!m.sent;
    });
    const sentRows: LogEvent[] = sent.map((m) => [
      "ask",
      "Sent",
      "You asked me to send " +
        whatOf(m) +
        ", and no rule holds it, so I sent it to Maya at " +
        m.sent +
        ".",
      homeOf(m),
    ]);
    sent.forEach((m) => {
      const home = homeOf(m);
      if (home && base[home])
        o.tlog = addLog(
          o.tlog || s.tlog,
          home,
          m.kind === "invite"
            ? [{ who: "AI", text: "Maya got the invitation at " + m.sent + " and can reply here." }]
            : [
                {
                  who: "AI",
                  text: "Sent. Maya got " + whatOf(m) + " at " + m.sent + ".",
                  own: true,
                },
              ],
        );
    });
    const e = evs(o).concat(moved ? moved.rows : [], sentRows, logRows || []);
    acc = { ...acc, ...(e.length ? { ...o, log: e.concat(acc.log || s.log) } : o) };
  };

  const reviewFirst = (msg: NonNullable<Pend["msg"]>, said: string) => {
    if (!reviewRule) return false;
    const why =
      'Your rule "' +
      reviewRule.replace(/[.!]+$/, "") +
      '" asks me to show you each message to Maya before it goes, so I have not sent it. Its exact words are above the message box.';
    set({
      pend: { where: "chat", kind: "review", msg },
      chat: s.chat.concat(said ? [{ k: "me" as const, text: said }] : [], [{ k: "ai", text: why }]),
    });
    return true;
  };

  const inviteWords = (tid: string) => "Priya invited you to a discussion: " + tname(tid);

  const remindWords = () =>
    'Priya sent you a reminder about her question: "' + (ngoAskOpen ? ngoAskOpen.q : "") + '"';

  const remind = (force?: boolean, said?: string, shown = false) => {
    if (!ngoAskOpen || reminded === "sent" || (remSt && remSt.state === "held")) return;
    const me = shown
      ? []
      : [{ k: "me" as const, text: typeof said === "string" ? said : "Yes, remind Maya." }];
    if (
      !shown &&
      noRemind &&
      force !== true &&
      (typeof said === "string" || s.mayaOk !== "remind")
    ) {
      set({
        mayaOk: "remind",
        chat: s.chat.concat([
          {
            k: "ai",
            text:
              "Your rule in Memory says not to " +
              (noMsg ? "message" : "remind") +
              ' Maya, so I did not send it. Say "remind Maya anyway", or press Send reminder again, to make one exception.',
          },
        ]),
      });
      return;
    }
    if (
      !shown &&
      said !== undefined &&
      reviewFirst({ kind: "remind", ref: "a1", words: remindWords() }, said)
    )
      return;
    const m = remMsg ? { ...remMsg, exception: noRemind } : newMsg("remind", "a1", noRemind);
    const x = stOf(m);
    const outbox = remMsg
      ? s.outbox.map((q) => (q.id === m.id ? (x.state === "free" ? { ...m, sent: NOW } : m) : q))
      : queue(m).outbox;
    if (x.state === "held") {
      set({
        outbox,
        chat: s.chat.concat(me, [
          {
            k: "ai",
            text:
              "Your rule says " +
              x.why +
              ", so the reminder waits until " +
              x.day +
              " " +
              x.at +
              ". I will tell you when it goes.",
          },
        ]),
      });
      return;
    }
    set({
      outbox,
      chat: s.chat.concat(me, [
        {
          k: "ai",
          text:
            "Done. I sent Maya a reminder from you about the Shift roles question at " +
            NOW +
            (lateRule ? ", before her " + cut + " limit" : "") +
            ". I will tell you when she answers.",
        },
      ]),
    });
  };

  const freshPush = (t: string, resume = false) => {
    const resumed = resume ? pausedLive : [];
    const nowHold = startHeldAt(NOW);
    const first = !s.extra.length && !nowHold && !hoursHold;
    const nid = "t6";
    const extra = first ? [HOURS_EXPORT] : s.extra;
    const holdText = nowHold
      ? 'Your rule "' +
        nowHold.rule.replace(/[.!]+$/, "") +
        '" holds new starts now, so I started nothing: D-9 Hours export waits in the backlog. I start it under your push at the first board check your rule allows' +
        (nowHold.from ? ", after " + nowHold.from : "") +
        "."
      : hoursHold && !s.extra.length
        ? 'Your rule "' +
          hoursHold.replace(/[.!]+$/, "") +
          '" needs your yes first, so I did not start D-9 Hours export: it waits in the backlog. When you agree, press Start a thread now under D-9 on the dev board.'
        : "";
    set({
      handoff: "auto",
      extra,
      status: { ...s.status, ...(first ? { [nid]: "working" as const } : {}) },
      step: { ...s.step, ...(first ? { [nid]: 0 } : {}) },
      ...(resumed.length ? { paused: {} } : {}),
      tlog: resumed.reduce(
        (tlog, id) => addLog(tlog, id, [{ who: "AI", text: resumedText(id) }]),
        first
          ? addLog(s.tlog, nid, [
              {
                who: "AI",
                text: "Started by your coordinator under your push: D-9 had no open blockers. Reading the item and its checks now.",
              },
            ])
          : s.tlog,
      ),
      logRows: first
        ? [
            [
              "start",
              "Started",
              "D-9 Hours export was already in the backlog under R-5 and nothing blocks it, so I started a thread for it.",
              nid,
            ],
            [
              "move",
              "Moved",
              "R-5 Export hours: your push pulled it for you. In Progress on the PM board, bound to you.",
              null,
            ],
          ]
        : [
            [
              "check",
              "Checked",
              holdText
                ? "Push on. " + holdText
                : "Push resumed. Both boards read again: nothing new is unblocked. D-7 waits on D-4.",
              null,
            ],
          ],
      chat: s.chat.concat([
        ...(t ? [{ k: "me" as const, text: t }] : []),
        {
          k: "ai",
          text:
            (first
              ? "Push is on. Here is what I did on your boards: pulled R-5 Export hours for you (In Progress, bound to you) and started a thread for D-9 Hours export, which was already in the backlog under it. I keep starting work as items unblock. I stop and ask you for merges, product questions, deploys, deletes and anything beyond the project credits."
              : holdText
                ? "Push is on. " + holdText
                : "Push is on again. I read both boards: nothing new is unblocked right now. D-7 Shift swap starts as soon as D-4 merges." +
                  hrsNote) +
            (resumed.length ? " I also resumed " + resumed.map(tname).join(", ") + "." : ""),
        },
      ]),
    });
  };

  const pull = (id: string, title: string) => {
    const old = threadOf[id] || (s.extra.find((e) => e.item === id) || { id: "" }).id;
    if (old && s.status[old] === "stopped") {
      const wd =
        old === "t1" && s.decision
          ? []
          : s.asks.filter((a) => a.tid === old && a.state === "withdrawn");
      const reopen = old === "t1" && !s.decision;
      const back: ThreadStatus = wd.length ? "ngo" : reopen ? "you" : "working";
      set({
        asks: s.asks.map((a) => (wd.indexOf(a) >= 0 ? { ...a, state: "open" } : a)),
        status: { ...s.status, [old]: back },
        paused: { ...s.paused, [old]: false },
        view: "thread",
        tid: old,
        tlog: addLog(s.tlog, old, [
          {
            who: "AI",
            text: wd.length
              ? "Restarted from your pull. Maya’s question is open again, so I wait for her answer before I spend credits."
              : reopen
                ? "Restarted from your pull. The overlapping shifts question is open again, so I wait for the answer before I spend credits."
                : "Restarted from your pull. I kept the work from before the stop and hold credits for it again.",
          },
        ]),
        chat: s.chat.concat([
          {
            k: "event",
            text:
              "Now · " +
              tname(old) +
              " started again by you. " +
              (back === "working"
                ? "It uses credits."
                : "It waits for an answer and spends nothing yet."),
          },
        ]),
      });
      return;
    }
    if (old || s.extra.some((e) => e.item === id)) return;
    const nid = "t" + (6 + s.extra.length);
    const extra = s.extra.concat([
      {
        id: nid,
        title,
        item: id,
        pm: HOURS_EXPORT.pm,
        goal: HOURS_EXPORT.goal,
        used: 0,
        budget: 2,
      },
    ]);
    set({
      extra,
      status: { ...s.status, [nid]: "working" },
      step: { ...s.step, [nid]: 0 },
      view: "thread",
      tid: nid,
      tlog: addLog(s.tlog, nid, [
        { who: "AI", text: "Thread started from your pull. Reading the item and its checks now." },
      ]),
      chat: s.chat.concat([
        { k: "event", text: "Now · Priya pulled " + id + " Hours export. A thread started." },
      ]),
    });
  };

  const resolveT1 = (label: string, how: string, pre?: ChatLine[]) => {
    const tlog = addLog(s.tlog, "t1", [
      { who: "Priya", text: how + label },
      {
        who: "AI",
        text: s.paused.t1
          ? "Thanks. I will " +
            label.toLowerCase() +
            ". The thread stays paused until you resume it, then I move on to the pull request."
          : "Thanks. I will warn the volunteer and let them choose, then move on to the pull request.".replace(
              "warn the volunteer and let them choose",
              label.toLowerCase(),
            ),
      },
    ]);
    set({
      status: { ...s.status, t1: "working" },
      decision: label,
      tlog,
      chat: s.chat.concat(pre || [], [
        {
          k: "event",
          text: s.paused.t1
            ? "Now · Shift sign-up form has your answer and stays paused until you resume it"
            : "Now · Shift sign-up form resumed with your answer",
        },
      ]),
    });
  };

  const addIdea = (i: number) => {
    const m = s.mayaAsks[i];
    if (!m || s.mayaAskDone[i]) return;
    set({
      mayaAskDone: { ...s.mayaAskDone, [i]: "added" },
      suggestions: s.suggestions.concat([
        {
          id: "S-" + (s.suggestions.length + 1),
          title: m.text.replace(/\?$/, ""),
          state: "open",
          by: "Maya",
          tid: m.tid,
        },
      ]),
      chat: s.chat.concat([
        {
          k: "ai",
          text:
            "Added Maya’s idea to the PM board as suggestion S-" +
            (s.suggestions.length + 1) +
            ": " +
            m.text.replace(/\?$/, "") +
            '. It becomes work only when you accept it there. I have not told Maya; say "tell Maya" if you want her to know.',
        },
      ]),
    });
  };

  const unsure = (t: string) =>
    /not (ready|sure|certain|decided)|n't (sure|decided|know)|unsure|undecided|maybe|think about it/i.test(
      t,
    );
  type Parsed = { lab?: string; ask?: string } | null;
  const parseDec0 = (t: string): Parsed => {
    if (/\?$/.test(t)) return null;
    if (!/\b(block|warn|allow)/i.test(t))
      return /^(ok,? )?(go with|use|take|do) (your|the) (suggestion|recommendation|recommended)/i.test(
        t,
      )
        ? { lab: "Warn, then let the volunteer choose" }
        : null;
    const all = ["block", "warn", "allow"];
    const neg = all.filter((w) =>
      new RegExp("(do not|don't|dont|not|never|no)\\s+(the\\s+)?" + w, "i").test(t),
    );
    const pos = all.filter((w) => new RegExp("\\b" + w, "i").test(t) && neg.indexOf(w) < 0);
    if (unsure(t)) return { ask: "I recorded nothing. The question stays open until you choose." };
    if (pos.length !== 1)
      return {
        ask:
          "Which one then: " +
          all.filter((w) => neg.indexOf(w) < 0).join(" or ") +
          "? I wait for a clear answer before the thread goes on.",
      };
    return {
      lab: (
        {
          block: "Block the second sign-up",
          warn: "Warn, then let the volunteer choose",
          allow: "Allow it with no warning",
        } as Record<string, string>
      )[pos[0]],
    };
  };
  const parseDec = (t: string): Parsed => {
    const pd = parseDec0(t);
    return pd && pd.lab && pd.lab === s.decision
      ? { ask: "That is already your recorded answer: " + s.decision + "." }
      : pd;
  };
  const decText = (lab: string) =>
    t1st === "ngo"
      ? 'I read that as your answer: "' + lab + '". Record it, and withdraw the question to Maya?'
      : s.decision
        ? 'Change your answer from "' +
          s.decision +
          '" to "' +
          lab +
          '"?' +
          (s.paused.t1 ? " The thread stays paused until you resume it." : "")
        : 'I read that as your answer: "' +
          lab +
          '". Record it?' +
          (s.paused.t1
            ? " The thread stays paused until you resume it."
            : " The thread then resumes and uses credits.");
  const canDecide = (t: string) =>
    t1st === "you" ||
    t1st === "ngo" ||
    (!!s.decision &&
      t1st === "working" &&
      (/\b(change|instead|rather|actually)\b/i.test(t) ||
        /^(no,? |please |ok,? |let’s |let's |just |then )*(block|warn|allow)\b/i.test(t)));
  const postAsk = (q: string) => {
    const id = "a" + (s.asks.length + 1);
    const { x, outbox } = queue(newMsg("post", id, !!barWord("post")));
    set({
      pend: null,
      outbox,
      asks: s.asks.concat([
        {
          id,
          tid: "pc",
          ago: "just now",
          blocks: "nothing yet",
          q,
          opts: /many/i.test(q) ? ["1 or 2", "3 to 5", "More than 5"] : ["Yes", "No"],
          rec: -1,
          pick: null,
          note: "",
          state: "open",
        },
      ]),
      chat: s.chat.concat([
        {
          k: "ai",
          text:
            'I asked Maya: "' +
            q +
            '" It is in her Questions and updates' +
            (x.state === "held" ? ", and your rule holds it until " + x.at + " " + x.day : "") +
            ". Her answer shows in Questions, and I tell you here.",
        },
      ]),
    });
  };
  const recordDec = (lab: string) => {
    if (t1st === "you") {
      resolveT1(lab, "Decision: ");
      return;
    }
    const wasNgo = t1st === "ngo";
    set({
      decision: lab,
      status: { ...s.status, t1: "working" },
      asks: wasNgo
        ? s.asks.map((a) =>
            a.tid === "t1" && a.state === "open" ? { ...a, state: "withdrawn" } : a,
          )
        : s.asks,
      tlog: addLog(s.tlog, "t1", [
        { who: "Priya", text: (wasNgo ? "Decision: " : "Changed decision: ") + lab },
        {
          who: "AI",
          text: wasNgo
            ? "Thanks. I withdrew the question to Maya" +
              (s.paused.t1
                ? ". The thread stays paused until you resume it, then I build it your way."
                : " and build it your way.")
            : s.paused.t1
              ? "Thanks. The thread stays paused until you resume it, then I rework this step to your new answer."
              : "Thanks. I rework this step to your new answer.",
        },
      ]),
      chat: s.chat.concat([
        {
          k: "event",
          text:
            "Now · Shift sign-up form has your " + (wasNgo ? "answer" : "new answer") + ": " + lab,
        },
      ]),
    });
  };

  const reviewLive = (m: NonNullable<Pend["msg"]>) =>
    m.kind === "remind"
      ? !!ngoAskOpen && reminded !== "sent" && !(remSt && remSt.state === "held")
      : true;
  const sendShown = (m: NonNullable<Pend["msg"]>) =>
    m.kind === "remind" ? remind(true, undefined, true) : tellMaya("", true);
  const p = s.pend;
  const pd0: Partial<Pend> =
    p &&
    (["ask", "sug"].indexOf(p.kind) >= 0 ||
      (p.kind === "pause" && s.handoff === "auto") ||
      (p.kind === "all" && (s.handoff === "auto" || running.length > 0)) ||
      (p.kind === "chg" && s.status.t3 === "review") ||
      (p.kind === "note" && s.status[p.where] === "working" && !s.paused[p.where]) ||
      (p.kind === "dec" && p.was === t1st && p.dec === s.decision) ||
      (p.kind === "send" && freeMsgs.length > 0) ||
      (p.kind === "review" && !!p.msg && reviewLive(p.msg)))
      ? p
      : {};
  const offerAnswer = (place: string, raw: string): "yes" | "no" | null => {
    const t = raw.trim().replace(/[‘’]/g, "'");
    const where = isDev ? pd0.where : s.mayaOffer ? "chat" : undefined;
    if (!where || place !== where) return null;
    if (OFFER_NO.test(t)) return "no";
    const sends = !isDev || pd0.kind === "send" || pd0.kind === "review" || pd0.kind === "ask";
    return OFFER_YES.test(t) ||
      (sends && SEND_IT.test(t)) ||
      (!isDev && /^ask (her|priya)[.!]*$/i.test(t))
      ? "yes"
      : null;
  };
  const sayAi = (x: string) => s.chat.concat([{ k: "ai", text: x }]);
  const pauseText =
    "Push paused. I start nothing new until you resume it." +
    runLine +
    (running.length ? ' Say "stop all" to pause them too.' : "");
  const sendOut = (ms: readonly MayaMsg[]): Patch => ({
    pend: null,
    outbox: s.outbox.map((m) => (ms.indexOf(m) >= 0 ? { ...m, sent: NOW } : m)),
  });
  const sentText = (ms: readonly MayaMsg[]) =>
    "Sent. Maya got " + ms.map(whatOf).join(" and ") + " at " + NOW + ".";
  const more = pd0.kind
    ? (
        {
          send: {
            text:
              "No rule holds " +
              freeMsgs.map(whatOf).join(" and ") +
              " now. Send " +
              (freeMsgs.length > 1 ? "them" : "it") +
              " to Maya now?",
            label: "Send it now",
            go: (): Patch => ({ ...sendOut(freeMsgs), chat: sayAi(sentText(freeMsgs)) }),
          },
          sug: {
            text:
              'I read that as new work: "' +
              (pd0.title || "") +
              '". Put it on the PM board as a suggestion?',
            label: "Add the suggestion",
            go: (): Patch => ({
              suggestions: s.suggestions.concat([
                { id: "S-" + (s.suggestions.length + 1), title: pd0.title || "", state: "open" },
              ]),
              chat: sayAi(
                "I added this to the PM board as a suggestion (S-" +
                  (s.suggestions.length + 1) +
                  "). It becomes work only when you accept it there.",
              ),
            }),
          },
          pause: {
            text:
              "Do you want me to pause the push?" +
              (running.length ? " Threads that are already running keep going." : ""),
            label: "Pause the push",
            go: (): Patch => ({ handoff: "ask", chat: sayAi(pauseText) }),
          },
          all: {
            text: "Do you want me to pause the push and every running thread?",
            label: "Pause everything",
            go: (): Patch => ({ handoff: "ask", paused: pauseAll(), chat: sayAi(allText) }),
          },
          note: {
            text:
              'I read that as a change to this work: "' +
              (pd0.title || "") +
              '". Add it to the current step?',
            label: "Add it to this step",
            go: (): Patch => ({
              tlog: addLog(s.tlog, pd0.where || "", [
                {
                  who: "AI",
                  text: "I added this to the current step. It shows in the pull request you review.",
                },
              ]),
            }),
          },
          chg: {
            text:
              "I read that as a change to pull request " +
              prNo("t3") +
              ". Make it now? The thread leaves review and uses credits, and I ask you to review it again.",
            label: "Make this change",
            go: (): Patch => ({
              confirmMerge: false,
              facts: s.facts.map((x) =>
                /#12/.test(x.text)
                  ? {
                      when: "Today",
                      text:
                        "Pull request " +
                        prNo("t3") +
                        ", who is coming page, is being changed at your request.",
                    }
                  : x,
              ),
              status: { ...s.status, t3: "working" },
              tlog: addLog(s.tlog, "t3", [
                {
                  who: "AI",
                  text: "Understood. I will make that change, run the checks again and ask you to review once more. The pull request is not merged.",
                },
              ]),
            }),
          },
        } as Partial<Record<Pend["kind"], { text: string; label: string; go: () => Patch }>>
      )[pd0.kind]
    : undefined;
  const draftHold = stOf(newMsg("post", "", true));
  const pend = {
    text:
      pd0.kind === "review" && pd0.msg
        ? 'This goes to Maya under your name: "' +
          pd0.msg.words +
          '" Send it?' +
          (reviewRule
            ? ' Your rule "' +
              reviewRule.replace(/[.!]+$/, "") +
              '" asks me to show you each message to Maya first.'
            : "")
        : pd0.kind === "ask"
          ? 'Send this to Maya? "' +
            pd0.q +
            '"' +
            (barWord("post")
              ? " Your rule in Memory says not to " +
                (barWord("post") === "post" ? "post to" : "message") +
                " her, so this is one exception."
              : "") +
            (draftHold.state === "held"
              ? " Your rule holds it until " + draftHold.at + " " + draftHold.day + "."
              : "")
          : more
            ? more.text
            : pd0.lab
              ? decText(pd0.lab)
              : "",
    yesLabel:
      pd0.kind === "review"
        ? "Send to Maya"
        : pd0.kind === "ask"
          ? "Post to Maya"
          : more
            ? more.label
            : "Record this answer",
    yes: (choice?: string) => {
      if (pd0.kind === "review" && pd0.msg) {
        set({ pend: null });
        sendShown(pd0.msg);
        return;
      }
      if (more) {
        set({ pend: null, ...more.go() });
        return;
      }
      set({ pend: null });
      if (pd0.kind === "ask") postAsk(pd0.q || "");
      else recordDec(choice || pd0.lab || "");
    },
    no: () => {
      const said = pd0.kind === "review" ? "I sent nothing to Maya." : "I did nothing with that.";
      set({
        pend: null,
        chat: pd0.where === "chat" ? s.chat.concat([{ k: "ai", text: said }]) : s.chat,
        tlog:
          pd0.where && pd0.where !== "chat"
            ? addLog(s.tlog, pd0.where, [{ who: "AI", text: said, own: true }])
            : s.tlog,
      });
    },
  };

  const otherChoices: readonly string[] =
    pd0.kind === "dec"
      ? DECISION.options.map(([label]) => label).filter((l) => l !== pd0.lab && l !== s.decision)
      : [];

  const holdRule = s.rules.map((x) => x.text).filter(holdStart)[0];
  const timed = (t: string) =>
    !/\?$/.test(t) &&
    !/^(always|never|rule|remember|note that|do not|don't|dont|ask|add|from now|(please )?remind me)\b/i.test(
      t,
    ) &&
    /\b(remind|send|tell|invite|pause|stop|resume|start|restart|turn|switch|push|merge|make|change|fix|move|rename|remove|show|put|hide|replace)\b/i.test(
      t,
    ) &&
    /(^|[^l] )(tomorrow|later|next (week|month|day)|(on )?(mon|tues|wednes|thurs|fri|satur|sun)day)\b|\b(at|after|before) (\d|noon|midnight|dinner|lunch)|\bin (\d+|an?|one|two|a few|half an) (min|hour|day|week)|\b(after|when|once|as soon as|before) .+ (is|are|has|have|gets?|finish(es|ed)?|merges?d?|done|answers?|ends?)\b|\b(if|unless|provided|only (after|when|with|once))\b/i.test(
      t.replace(/\b(until|till|for) .*$/i, ""),
    );
  const musing = (t: string) =>
    /^((well|hmm+|so|ok),? )*(maybe|perhaps|i (might|may|could|think|guess|wonder|was going to|am going to|will|am thinking)|i.(m|ll|d) (thinking|going to|probably|maybe|rather|like to)|(we|you) (might|may|could|should))\b/i.test(
      t,
    ) && /\b(remind|send|tell|pause|stop|resume|start|push|merge)\b/i.test(t);
  const timedText =
    "I changed nothing. I cannot do it at a later time or on a condition from here. Say it without that and I do it now.";
  const twoText =
    "I changed nothing, because I read two instructions in that. Send them one at a time.";
  const mergeOther = (t: string) => {
    const n = named(t);
    if (!n.length || n.indexOf("t3") >= 0) return "";
    const x = n[0];
    return s.status[x] === "done"
      ? tname(x) + " is already merged."
      : tname(x) + " has no pull request yet, so there is nothing to merge.";
  };
  const idleText = (id: string) =>
    ({
      review:
        "Nothing runs here while it waits for your review, so it spends nothing and there is nothing to pause or resume.",
      done: "This work is merged, so nothing runs here.",
      stopped: "You stopped this thread, so it spends nothing. Start it again from the dev board.",
    })[s.status[id] as "review" | "done" | "stopped"];
  const ruleText = (hold: boolean) =>
    hold
      ? "Saved as a rule in your words, and I paused the push to match it. I start nothing new until you resume the push." +
        runLine +
        (running.length ? ' Say "stop all" to pause them too.' : "")
      : "Saved as a rule in your words. Every new thread brief and every turn of mine starts from it.";
  const unsureText =
    "I am not sure if this rule holds back the work I start now. Pause the push if it does.";
  const ruleSaved = (rule: string, said?: string): Patch => {
    const hold = holdStart(rule);
    const hours = !hold && holdsHours(rule);
    const unsure = !hold && (hours || unclearRule(rule));
    const review = reviewsMaya(rule);
    if (!said && !hold && !unsure && !review) return {};
    return {
      chat: s.chat.concat(
        said ? [{ k: "me" as const, text: said }] : [],
        [{ k: "mem", text: ruleText(hold) }],
        hours
          ? [
              {
                k: "ai" as const,
                text: d9pulled
                  ? "D-9 Hours export started before this rule and keeps running. Stop it from its thread if your rule covers it."
                  : "I will not start D-9 Hours export until you say so. When you agree, press Start a thread now under D-9 on the dev board.",
              },
            ]
          : [],
        unsure && s.handoff === "auto" ? [{ k: "ai" as const, text: unsureText }] : [],
        review
          ? [
              {
                k: "ai" as const,
                text:
                  "I cannot tell exactly how this rule applies, so I will show you each message to Maya before it goes." +
                  (queued.length
                    ? " What already waits to go keeps the words you approved: " +
                      queued.map(whatOf).join("; ") +
                      "."
                    : ""),
              },
            ]
          : [],
      ),
      ...(hold
        ? { handoff: "ask" as const }
        : unsure && s.handoff === "auto"
          ? { pend: { where: "chat", kind: "pause" as const } }
          : {}),
    };
  };
  const saveRule = (rule: string, said: string) =>
    set({
      rules: s.rules.concat([
        { text: rule.charAt(0).toUpperCase() + rule.slice(1), when: "today" },
      ]),
      ...ruleSaved(rule, said),
    });
  const setPush = (on: boolean) => {
    if (on === (s.handoff === "auto")) return;
    set({
      handoff: on ? "auto" : "ask",
      chat: s.chat.concat([
        {
          k: "ai",
          text: on
            ? "Push is on again. I start every unblocked item while project credits last and tell you after." +
              stillText
            : pauseText,
        },
      ]),
    });
  };
  const now = "( again| now| please)*[.!]*$";
  const tail = "( again| now| please| tonight| for tonight)*[.!]*$";
  const command = (body: string, end = now) =>
    new RegExp("^(please |ok,? |yes,? )*" + body + end, "i");
  const stopsAll =
    /(stop|pause) (all|every)|(and|plus|also) (all|every)( the)?( running)? threads|stop everything|spend(s)? no|no credits|(stop|no more|don.t|do not) spend/i;
  const plain = (t: string) =>
    !t
      .replace(/\b(until|till|because|so that|while|without)\b.*$/i, "")
      .replace(
        /\b(please|ok|okay|yes|just|now|no|can|could|would|you|the|all|any|every|everything|anything|nothing|new|more|other|another|work|threads?|items?|running|push|pushing|project|credits?|spend|spending|using|use|stop|pause|do|not|don't|dont|never|start|starting|hold|off|up|for|tonight|today|this|evening|and|also|plus|too|my|of|me|keep|leave|things?|turn|switch|on|right|away|at|moment|a|it|to|kitchen's|kitchen|money)\b/gi,
        "",
      )
      .replace(/[\s.,!'’-]+/g, "");
  const pushOn = command(
    "((turn|switch|put) (the |my )?push (back )?on|(turn|switch|put) on (the |my )?push|push( (back )?on)?|(resume|start|restart)( (the |my )?push(ing)?)?|keep (on )?pushing|push (the |this |my )?([a-z]+ ){0,3}project)",
  );
  const allOn = command("(resume|start|restart) (all|everything)( of it| (the |my )?work)?");
  const threadsOff = command("(pause|stop) (the |my )*(running )?threads?", tail);
  const threadsOn = command(
    "(resume|restart|unpause|start) (all |every |each |the |my |of )*(paused |stopped |running )*threads?( too| as well)?",
  );
  const resumeThis = command("(resume|continue|go on|carry on)( this)?( thread)?");
  const resumeWord = command("(resume|continue|go on|carry on|restart|unpause)\\b", "");
  const notResumed = (t: string) =>
    timed(t)
      ? timedText
      : /\b(credits?|spend|spending|cost|budget|limit)\b/i.test(t)
        ? "I changed nothing. I cannot set a spending limit from here. What is paused stays paused and spends nothing."
        : /\b(and|then|but|except|unless|also|plus)\b|[,;]/i.test(t)
          ? twoText
          : 'I changed nothing. Resuming uses credits, so I resume only when you say "resume" and nothing else.';
  const phr = (id: string) =>
    ({
      you: "waits on your decision",
      ngo: "waits on Maya’s answer",
      answered: "has Maya’s answer and waits for you to use it",
      working:
        id === "t3"
          ? "is being changed at your request"
          : "is being built, with " + doneCount(id) + " of " + stepsOf(id).length + " steps done",
      paused: "is paused by you",
      review: "waits for your review",
      done: "is merged",
      stopped: "is stopped by you",
    })[st(id)];
  const standing =
    ["t1", "t4", "t2", "t3", "t6"]
      .filter((id) => base[id])
      .map((id) => base[id].title + " " + phr(id))
      .join(". ") + ".";
  const meaning = (t: string) =>
    !/\bmean|what is|what.s an?\b|explain/i.test(t)
      ? null
      : /pull request|\bmerge|\bpr\b/i.test(t)
        ? "A pull request is finished work that Priya checks before it goes into your app. Merge means she approved it. You do not need to do anything for either."
        : /100|percent|%/.test(t)
          ? "100% means the 5 things you asked for are built and checked. Priya split them into 7 parts and 25 steps, and 10 steps are done, so we are at 40%."
          : /\br-?\d|requirement/i.test(t)
            ? "A requirement is one thing you asked for. R-2 is the reminder email that goes to each volunteer before a shift."
            : /\bstep|\bpart\b/i.test(t)
              ? "A part is one piece of your app, for example the sign-up form. A step is one piece of work inside that part."
              : /credit/i.test(t)
                ? "Credits pay for the AI that builds your app. The bar shows how much is left."
                : null;
  const optionMeaning = (t: string) => {
    for (const ask of s.asks)
      for (const opt of ask.opts) {
        const [label, rest] = opt.split(/:\s*/);
        if (
          !rest ||
          !/\bmean|what is|explain|\?/i.test(t) ||
          !new RegExp("\\b" + label + "\\b", "i").test(t)
        )
          continue;
        return (
          "In Priya’s question, “" +
          label +
          "” means " +
          rest +
          "." +
          (/change/i.test(rest)
            ? " So yes: after sign-up you can still move a volunteer to another role from the who is coming page, and the volunteer gets a message."
            : "") +
          " This is only an explanation; I sent nothing to Priya. You can pick an answer on Questions and updates."
        );
      }
    return null;
  };
  const startAskMaya = () => set({ view: "thread", tid: "t1", askDraftOpen: true });
  const chatWith = (t: string, reply: string, extra: Patch = {}) =>
    set({
      chat: s.chat.concat([
        { k: "me", text: t },
        { k: "ai", text: reply },
      ]),
      ...extra,
    });

  const resumeAll = (t: string) => {
    if (s.fresh) {
      freshPush(t, true);
      return;
    }
    const was = Object.keys(s.paused).filter((id) => s.paused[id]);
    const reply =
      "Push is on and I resumed " +
      (was.length ? was.map(tname).join(", ") : "nothing else, because no thread was paused") +
      ".";
    const change: Patch = { handoff: "auto", paused: {} };
    if (t) chatWith(t, reply, change);
    else set({ ...change, chat: sayAi(reply) });
  };

  const ngoChatReply = (t: string, about: string, quote: (x: string) => string) =>
    /(change|wrong|mistake|undo|fix).*(answer|picked|choice)|(answer|picked|choice).*(change|wrong|mistake|undo|fix)/i.test(
      t,
    )
      ? s.asks.some((a) => a.state === "answered")
        ? "You can change it until Priya uses it. Open Questions and updates and press Change my answer."
        : openAsks.length
          ? "You have not sent an answer yet. Pick one on Questions and updates."
          : "Priya has already used your answer. Tell me here what should be different, and she decides with you."
      : meaning(t)
        ? (meaning(t) as string)
        : optionMeaning(t)
          ? (optionMeaning(t) as string)
          : /\bmean\b|what is an? /i.test(t)
            ? OFFER_QUESTION + quote(t) + "."
            : /^(thanks|thank you|great|ok|okay)\b/i.test(t)
              ? "You are welcome."
              : /remind/i.test(t) && /when|ready|start/i.test(t)
                ? "The reminder emails are being built: 2 of 5 steps are done. Priya checks them before they go into your app. There is no fixed date yet."
                : /\b(add|another|extra)\b.*(app|feature|thing|new)|something new/i.test(t)
                  ? "Tell me here what you want to add, in your own words. Priya decides with you whether it goes in, and only then the 100% changes."
                  : /^(please |can you |could you |can we |could we |we need |we want |i want |i need )*(to )?(add|include|have|get|make)\b/i.test(
                        t,
                      ) && !/\?$/.test(t)
                    ? "I can pass this request to Priya: " +
                      quote(t.replace(/[.!]+$/, "")) +
                      ". " +
                      OFFER_REQUEST
                    : /finish|complete|done by|end date/i.test(t) && /when|date|\bby\b/i.test(t)
                      ? "There is no fixed date yet. 10 of the 25 steps are done, and at this pace the rest takes about 3 weeks. Priya gives you a date once the open questions are settled."
                      : /^Priya’s question/.test(about) &&
                          openAsks.length &&
                          /role|pick|assign|choice|choose|option|differen|which|easier|better|recommend|suggest|mean/i.test(
                            t,
                          )
                        ? "The choices are: " +
                          openAsks[0].opts.join("; ") +
                          ". Priya suggests: " +
                          openAsks[0].opts[openAsks[0].rec] +
                          ". She thinks it fits how the kitchen works today. Priya reads this chat too and can add to that. You can pick an answer or write your own on Questions and updates."
                        : /money|fuel|credit|cost|spent|spend|budget|used/i.test(t)
                          ? "Credits are green: plenty left. At this pace it lasts about 3 more weeks. The planning chats with you and the shift sign-up used the most so far. You get a heads-up when it turns yellow."
                          : /waiting (on|for) me|from me|my answer|do i need|anything for me|need me|me to decide|should i decide/i.test(
                                t,
                              )
                            ? openAsks.length
                              ? "Yes, one question waits for you: " +
                                openAsks[0].q +
                                " It holds up " +
                                openAsks[0].blocks +
                                ". Open Questions and updates in the menu to answer it."
                              : "Nothing waits on you right now. Thank you for your answers."
                            : /this week|changed|new\b/i.test(t)
                              ? "This week: Google sign-in is done, the who is coming page is ready for Priya to check, and reminder emails and the grant hours export are being built. Project progress in the menu shows every part."
                              : /swap/i.test(t)
                                ? "Shift swap is not started yet. It starts after the sign-up form is finished; Project progress shows it as not started."
                                : /40|100|percent|how close|finished|how far|progress|steps|along/i.test(
                                      t,
                                    )
                                  ? "We are 40% done: 10 of the 25 steps. 100% means the 5 things you asked for are built and checked. Project progress shows each part."
                                  : /\btry\b|sign(ing)? up myself|when can|when will|start using|ready|christmas/i.test(
                                        t,
                                      )
                                    ? "The shift sign-up form " +
                                      (t1st === "you"
                                        ? "waits on a decision Priya makes about overlapping shifts"
                                        : t1st === "working"
                                          ? "is being built now"
                                          : "waits on an answer") +
                                      (openAsks.some((a) => a.tid === "t4")
                                        ? ", and on your answer about roles"
                                        : "") +
                                      ". At this pace the 15 steps left take about 3 weeks. Priya gives you a date once " +
                                      (openAsks.some((a) => a.tid === "t4")
                                        ? "both are settled"
                                        : "that is settled") +
                                      "."
                                    : /(switch|change|move|swap).*(driver|cook|server|role)|(driver|cook|server).*(to|into) (a )?(driver|cook|server)/i.test(
                                          t,
                                        )
                                      ? "That is what Priya’s question decides. If the coordinator may change roles (her suggestion), you change a volunteer’s role from the who is coming page, and the volunteer gets a message. If volunteers pick their own role, they change it themselves at sign-up. Your answer on Questions and updates settles it."
                                      : /cook|shift|saturday|lunch|who is coming|short/i.test(t)
                                        ? "The who is coming page will show each shift and the roles still open, so a missing cook shows there. It is ready for Priya to check now."
                                        : /(without|not|n.t|never)\b.*(tell|send|ask|messag|pass|shar)/i.test(
                                              t,
                                            )
                                          ? "I did not pass this on. Priya can still read this chat."
                                          : "Thanks, Maya. Priya reads this chat too. If it changes what we build, she decides with you here.";

  const sendChat = (raw: string, about: string) => {
    const t = raw.trim().replace(/[‘’]/g, "'");
    if (!t) return;
    if (!isDev) {
      const offer = s.mayaOffer;
      const answer = offerAnswer("chat", t);
      const topicAsk = s.asks.find((a) => "Priya’s question on " + a.blocks === about);
      const quote = (x: string) =>
        '"' +
        x +
        '"' +
        (topicAsk ? ', about her question "' + topicAsk.q + '"' : about ? ", about " + about : "");
      const yes = offer && answer === "yes";
      const no = offer && answer === "no";
      const reply = yes
        ? offer.kind === "question"
          ? "I sent your question to Priya: " + offer.text + ". She answers you here."
          : "I sent your request to Priya: " +
            offer.text +
            ". She decides with you whether it goes in, and only then the 100% changes."
        : no
          ? "I sent nothing to Priya."
          : ngoChatReply(t, about, quote);
      set({
        mayaOffer:
          yes || no
            ? null
            : reply.startsWith(OFFER_QUESTION)
              ? { kind: "question", text: quote(t) }
              : reply.endsWith(OFFER_REQUEST)
                ? { kind: "request", text: quote(t.replace(/[.!]+$/, "")) }
                : null,
        chat: s.chat.concat([
          { k: "maya", text: t },
          { k: "aiMaya", text: reply },
        ]),
      });
      return;
    }
    if (twoInstructions(t)) {
      chatWith(t, twoText);
      return;
    }
    if (SEND_IT.test(t)) {
      chatWith(
        t,
        freeMsgs.length
          ? "I sent nothing yet."
          : queued.length
            ? "I sent nothing. A rule still holds every message that waits for Maya." + queuedLine
            : "I sent nothing. Nothing waits to go to Maya.",
        freeMsgs.length ? { pend: { where: "chat", kind: "send" } } : {},
      );
      return;
    }
    if (/(cost|price|pay)/i.test(t) && (/whatsapp/i.test(t) || /Reminder emails/.test(about))) {
      chatWith(
        t,
        "WhatsApp needs a paid messaging service, billed per message outside project credits. I do not know the price yet. If you accept the idea, I check prices first and ask you before anything paid starts.",
      );
      return;
    }
    if (
      /suggest|recommend|what would you|what do you think/i.test(t) ||
      (about && /\?$/.test(t) && /Shift sign-up/.test(about))
    ) {
      const ans = /Reminder emails/.test(about)
        ? "My suggestion for Maya’s WhatsApp idea: keep email for now, and accept WhatsApp only after I bring you the price of the messaging service."
        : /Shift roles/.test(about)
          ? "My suggestion: wait for Maya’s answer on roles; the kitchen knows how it assigns them. You can send her a reminder from Questions."
          : t1st === "you"
            ? "My suggestion for the overlapping shifts question: warn, then let the volunteer choose. It keeps sign-up fast and still catches mistakes. Answer with block, warn or allow, here or in the thread."
            : t1st === "ngo"
              ? "The overlapping shifts question now waits on Maya, so there is nothing for you to decide. I tell you when she answers."
              : null;
      if (ans) {
        chatWith(t, ans);
        return;
      }
    }
    if (!timed(t) && musing(t)) {
      chatWith(
        t,
        'I changed nothing. When you decide, say it as an instruction, for example "stop all" or "pause the push".',
      );
      return;
    }
    if (timed(t)) {
      chatWith(t, timedText);
      return;
    }
    if (
      /^((yes|ok|okay|please),? )*(add|put) (it|this|that|maya.s (idea|question|request))( (to|on) (the )?(pm )?board)?[.!]?$/i.test(
        t,
      )
    ) {
      const mi =
        /Reminder emails/.test(about) || /maya/i.test(t)
          ? s.mayaAsks.findIndex((_, i) => !s.mayaAskDone[i])
          : -1;
      const m = s.mayaAsks[mi];
      const id = "S-" + (s.suggestions.length + 1);
      chatWith(
        t,
        m
          ? "Added Maya’s idea to the PM board as suggestion " +
              id +
              ": " +
              m.text.replace(/\?$/, "") +
              '. It becomes work only when you accept it there. I have not told Maya; say "tell Maya" if you want her to know.'
          : 'I added nothing, because I do not know what to add. Write it after "add", for example: add a list of regular volunteers.',
        m
          ? {
              mayaAskDone: { ...s.mayaAskDone, [mi]: "added" },
              suggestions: s.suggestions.concat([
                { id, title: m.text.replace(/\?$/, ""), state: "open", by: "Maya", tid: m.tid },
              ]),
            }
          : {},
      );
      return;
    }
    if (/^(please )?ask maya\b/i.test(t)) {
      const q = t
        .replace(/^(please )?ask maya( instead)?\s*[:,]?\s*/i, "")
        .replace(/[.?!\s]+$/, "");
      const about1 = !about || /overlap|sign-up/i.test(about);
      const vague =
        !q ||
        /^((about|for|on) )?(this|that|it|her|why|what (do|does) (you|she) think|what she (thinks|wants|prefers)|what to do)( (one|question|instead|please))*$/i.test(
          q,
        );
      if (t1st !== "you" && (/overlap|same time/i.test(q) || (!!about && about1 && vague))) {
        chatWith(
          t,
          t1st === "ngo"
            ? "The overlapping shifts question already waits on Maya, so I sent nothing again."
            : t1st === "stopped"
              ? "You stopped Shift sign-up form, so its overlap question is withdrawn. I sent nothing to Maya."
              : "You already answered the overlapping shifts question: " +
                (s.decision || "Maya’s answer") +
                ". I sent nothing to Maya.",
        );
        return;
      }
      if (t1st === "you" && (/overlap|same time/i.test(q) || (about1 && vague))) {
        chatWith(
          t,
          "I opened a draft of the overlap question for Maya in the Shift sign-up form thread. Check the words, then press Post to Maya.",
        );
        startAskMaya();
        return;
      }
      if (vague) {
        chatWith(
          t,
          'What should I ask Maya? Write it after "ask Maya", for example: ask Maya how many cooks a shift needs.',
        );
        return;
      }
      const qq =
        /^about\b/i.test(q) || /^(if|whether)\b/i.test(q)
          ? "Can you tell us " + q + "?"
          : q.charAt(0).toUpperCase() + q.slice(1) + "?";
      set({
        pend: { where: "chat", kind: "ask", q: qq },
        chat: s.chat.concat([{ k: "me", text: t }]),
      });
      return;
    }
    const asks0 = /\?$|^(what|how|why|when|which|who|is|are|did|does|can|could|has|have)\b/i.test(
      t,
    );
    const ruled = /^(always|never|rule:|remember|note that|from now on)/i.test(t);
    if (
      !asks0 &&
      !holdStart(t) &&
      !/\b(that|which|needs?|after|swap|roles?)\b/i.test(t) &&
      /\b(do not|don't|dont|stop|never|no)\b.*\bstart(ing)?( (up|anything|any|new|more|work|threads?|items?))+|\bstart nothing|^hold off/i.test(
        t,
      )
    ) {
      if (!plain(t)) {
        set({
          pend: { where: "chat", kind: "pause" },
          chat: s.chat.concat(
            [{ k: "me", text: t }],
            s.handoff === "auto"
              ? []
              : [{ k: "ai", text: "The push is already paused, so I changed nothing." }],
          ),
        });
        return;
      }
      chatWith(t, pauseText, { handoff: "ask" });
      return;
    }
    if (/^is the push/i.test(t)) {
      chatWith(
        t,
        s.handoff === "auto"
          ? "Yes, the push is on." + stillText
          : "No, the push is paused. I start nothing new." + runLine,
      );
      return;
    }
    if (/\?$|^(who|did|show|list|tell me)\b/i.test(t) && /approv|without asking/i.test(t)) {
      chatWith(
        t,
        "One thread started without a separate yes from you: Hours export, at 06:12. You accepted R-5 yesterday and your push was on, and that is the approval I used. Nothing was merged or deployed without you. Every message to Maya under your name was one you asked for. I also answered the two questions she asked, in chats you can read." +
          (st("t6") === "working" ? " You can pause or stop it from its thread." : ""),
      );
      return;
    }
    if (!asks0 && !ruled && !holdStart(t) && !stopsAll.test(t)) {
      const keep = /\b(keep|stay|stays|remain|remains|leave)\b.*\b(off|paused|stopped)\b/i.test(t);
      const noStop = /(\bnot|n't|\bnever|dont)\b.*\b(pause|stop)/i.test(t);
      if (
        keep ||
        (/\bpush/i.test(t) &&
          !noStop &&
          (/\b(off|pause|paused|stop|stopped)\b/i.test(t) ||
            /(\bnot|n't|\bnever|dont|\bno)\b/i.test(t)))
      ) {
        const on = s.handoff === "auto";
        if (on && !keep && /(\bnot|n.t|\bnever|dont)\b.*\bresum/i.test(t)) {
          chatWith(
            t,
            'I changed nothing. The push is on now, so there is nothing to resume. To stop new work, say "pause the push".',
          );
          return;
        }
        if (
          on &&
          !/^((please|ok|okay|yes|just|now|no),? |can you |could you )*(stop|pause|hold|don't|don’t|dont|do not|no|turn|switch|push|spend|keep|leave)\b/i.test(
            t,
          )
        ) {
          set({
            pend: { where: "chat", kind: "pause" },
            chat: s.chat.concat([{ k: "me", text: t }]),
          });
          return;
        }
        chatWith(
          t,
          on
            ? pauseText
            : "Understood. The push stays paused, and every paused thread stays paused, until you resume it yourself." +
                runLine,
          { handoff: on ? "ask" : s.handoff },
        );
        return;
      }
      if (noStop) {
        chatWith(
          t,
          "I changed nothing. " +
            (s.handoff === "auto" ? "The push is on." : "The push is paused."),
        );
        return;
      }
    }
    if (/while i was away|what did you do|what happened/i.test(t)) {
      if (s.fresh) {
        const done = s.log
          .slice()
          .reverse()
          .map((r) => r[2]);
        chatWith(
          t,
          "At 19:02 I checked the boards: D-9 Hours export was unblocked and waited for you, and your push was off, so I started nothing." +
            (done.length ? " Since then: " + done.join(" ") : "") +
            " Now: " +
            standing +
            " Every action is in What I did on your boards.",
        );
        return;
      }
      chatWith(
        t,
        "While you were away: at 06:11 I filed D-9 Hours export under R-5, which you accepted yesterday, and at 06:12 I started a thread for it under your push. At 06:40 the Shift sign-up form paused on a question for you. Now: " +
          standing +
          " Every action is in What I did on your boards.",
      );
      return;
    }
    if (/\bmean\b/i.test(t) && meaning(t)) {
      chatWith(
        t,
        /pull request|merge|\bpr\b/i.test(t)
          ? "A pull request is a thread’s finished work, ready for you to check. Merging it adds the work to the app. I never merge without your confirm."
          : (meaning(t) as string),
      );
      return;
    }
    if (/what do you (remember|know)/i.test(t)) {
      set({
        chat: s.chat.concat([
          { k: "me", text: t },
          {
            k: "mem",
            text:
              "I remember " +
              s.facts.length +
              " facts and " +
              s.rules.length +
              " rules in your words. You can read and change them in Memory.",
          },
        ]),
      });
      return;
    }
    if (/^(please )?(start|build) .*(swap|d-7)/i.test(t)) {
      chatWith(
        t,
        "D-7 Shift swap is blocked by D-4 Shift sign-up form, so I did not start it. It can start when D-4 merges.",
      );
      return;
    }
    if (/^(please )?(accept|dismiss)\b/i.test(t)) {
      chatWith(
        t,
        "I did nothing yet. Accept and Dismiss are on the suggestion’s card on the PM board.",
      );
      return;
    }
    if (/^how (do|can|should) i (stop|pause)|^how to (stop|pause)/i.test(t)) {
      chatWith(
        t,
        'Two ways. Say "stop all" here, and I pause the push and every running thread, so nothing spends credits until you resume. Or press Push on at the top to pause only the push; threads that are already running keep going, and each thread has its own Pause.',
      );
      return;
    }
    if (/^why\b/i.test(t) && /hours|start/i.test(t)) {
      if (s.fresh) {
        const d9 = s.extra[0];
        chatWith(
          t,
          !d9
            ? "I started nothing. D-9 Hours export is unblocked and waits for you, because your push is off."
            : d9.byCoordinator
              ? "You turned the push on, and D-9 Hours export was unblocked, so I started it. It is in What I did on your boards."
              : "You started D-9 Hours export yourself. Your push did not start it.",
        );
        return;
      }
      chatWith(
        t,
        "Because your push was on, you accepted R-5 yesterday, and nothing blocked it. I filed D-9 Hours export at 06:11 and started it at 06:12. Both are in What I did on your boards.",
      );
      return;
    }
    if (
      /\b(do not|don't|dont|no need to)\s+(save|store|keep|remember|record|note|add|make|write)\b/i.test(
        t,
      ) &&
      (/\b(rules?|memory)\b/i.test(t) ||
        /\b(save|store|remember|record|note)\s+(this|that|it|anything|any of (this|that))\b/i.test(
          t,
        ))
    ) {
      chatWith(
        t,
        "I saved nothing. To take out a rule that is already saved, open Memory and press Remove.",
      );
      return;
    }
    if (holdStart(t)) {
      saveRule(t.replace(/^rule:\s*|^(remember( that)?|note that)\W*\s*/i, ""), t);
      return;
    }
    {
      const pd = canDecide(t) && (!about || /Shift sign-up/.test(about)) && parseDec(t);
      if (pd) {
        set({
          pend: pd.lab
            ? { where: "chat", kind: "dec", lab: pd.lab, was: t1st, dec: s.decision }
            : null,
          chat: s.chat.concat([{ k: "me", text: t }], pd.ask ? [{ k: "ai", text: pd.ask }] : []),
        });
        return;
      }
    }
    if (
      /\?$/.test(t) ||
      /^(what|how|which|when|who|where|why|is|are|did|does|do(?! not)|can|could|has|have)\b/i.test(
        t,
      )
    ) {
      const ans = /fuel|credit|money|cost|spend|spent|left|budget/i.test(t)
        ? "Credits: " +
          fuelWord +
          ". The Discovery and PRD chats used the most so far. Of the threads, the who is coming page and the sign-up form used the most. Open Credits at the top for every row."
        : /block|next|start|wait|stuck|on me\b|need(s)? me/i.test(t)
          ? "Blocked or waiting: " +
            (t1st === "you"
              ? "D-4 Shift sign-up form waits on your decision (overlapping shifts). "
              : "") +
            (ngoAskOpen ? "D-5 Shift roles waits on Maya (roles question, 2 days). " : "") +
            (t1st === "ngo" ? "D-4 Shift sign-up form waits on Maya. " : "") +
            (s.status.t3 === "review"
              ? "Pull request " + prNo("t3") + " waits for your review. "
              : "") +
            (t1st === "stopped"
              ? "D-7 Shift swap is blocked by D-4, which you stopped."
              : "D-7 Shift swap is blocked by D-4 and is the next item I start, as soon as D-4 merges." +
                hrsNote) +
            (ids.some((id) => s.paused[id])
              ? " Paused by you: " +
                ids
                  .filter((id) => s.paused[id])
                  .map(tname)
                  .join(", ") +
                ". They stay paused until you resume them."
              : ids.some((id) => s.status[id] === "stopped")
                ? ""
                : " Nothing unblocked is idle.") +
            (ids.some((id) => s.status[id] === "stopped")
              ? " Stopped by you: " +
                ids
                  .filter((id) => s.status[id] === "stopped")
                  .map(tname)
                  .join(", ") +
                ". Only you start that again, from the dev board."
              : "") +
            (s.handoff === "auto" ? "" : " Your push is paused, so I will ask before starting D-7.")
          : /review/i.test(t)
            ? s.status.t3 === "review"
              ? "One thing waits for your review: the who is coming page, pull request " +
                prNo("t3") +
                ", checks green. It is item 2 on Tonight."
              : "Nothing waits for your review right now."
            : /maya|roles|answer/i.test(t)
              ? ngoAskOpen
                ? "Maya has not answered the shift roles question yet. It was asked 2 days ago." +
                  (remSt
                    ? remSt.state === "sent"
                      ? " You reminded her at " + remSt.at + "."
                      : " Your reminder " + goes(remSt) + "."
                    : ' I can remind her if you say "remind Maya".')
                : rolesGone
                  ? "No. You stopped Shift roles, so its question to Maya was withdrawn. She did not answer it."
                  : "Maya answered the shift roles question. See the Shift roles thread."
              : "Here is where things stand: " + standing;
      chatWith(t, ans);
      return;
    }
    if (!ruled && /\bmerge/i.test(t) && /\b(not|never|don't|dont|hold|wait)\b|n't/i.test(t)) {
      chatWith(
        t,
        s.status.t3 === "done"
          ? "You already merged pull request " +
              prNo("t3") +
              ", and that stands. I merge nothing more without your Confirm merge."
          : "Nothing is merged. " +
              (s.status.t3 === "review"
                ? "Pull request " + prNo("t3") + " stays ready for your review."
                : "I never merge without your Confirm merge."),
      );
      return;
    }
    if (!ruled && !asks0 && /\bmerge\b/i.test(t) && mergeOther(t)) {
      chatWith(t, mergeOther(t));
      return;
    }
    if (!ruled && /\bmerge\b/i.test(t) && s.status.t3 === "review") {
      chatWith(
        t,
        "I opened the who is coming page. Press Confirm merge of " +
          prNo("t3") +
          " to merge it; I never merge without that.",
        {
          view: "thread",
          tid: "t3",
          confirmMerge: true,
        },
      );
      return;
    }
    {
      const hit = /^(please )?(stop|pause) (the )?(.+?)( thread)?\.?$/i.exec(t);
      const tg =
        hit && threadRefs.find((x) => x.title.toLowerCase().indexOf(hit[4].toLowerCase()) >= 0);
      if (hit && tg && !/push|all|every|everything/i.test(hit[4])) {
        const stop = /stop/i.test(hit[2]);
        if (idleText(tg.id) && !(stop && s.status[tg.id] === "review")) {
          chatWith(t, tg.title + ": " + idleText(tg.id));
          return;
        }
        chatWith(
          t,
          stop
            ? "I opened " +
                tg.title +
                ". Press Confirm stop to stop it; I never stop a thread without that."
            : "Paused " + tg.title + ". Nothing is spent while it is paused.",
          {
            view: "thread",
            tid: tg.id,
            confirmStop: stop ? tg.id : null,
            paused: stop ? s.paused : { ...s.paused, [tg.id]: true },
          },
        );
        return;
      }
    }
    if (/^tell maya\b/i.test(t) && noMsg && !/anyway/i.test(t)) {
      chatWith(
        t,
        'Your rule in Memory says not to message Maya, so I told her nothing. Say "tell Maya anyway" to make one exception.',
      );
      return;
    }
    if (/^tell maya\b/i.test(t)) {
      if (!s.suggestions.length) chatWith(t, "There is nothing new to tell Maya right now.");
      else tellMaya(t);
      return;
    }
    if (threadsOn.test(t)) {
      const pushNow =
        s.handoff === "auto"
          ? " The push stays on."
          : " The push stays " +
            (s.handoff === "off" ? "off" : "paused") +
            ", so nothing new starts.";
      chatWith(
        t,
        pausedLive.length
          ? "I resumed " + pausedLive.map(tname).join(", ") + "." + pushNow
          : "No thread is paused, so I changed nothing." + pushNow,
        pausedLive.length ? { paused: {} } : {},
      );
      return;
    }
    if (threadsOff.test(t)) {
      const pushNow =
        s.handoff === "auto"
          ? ' The push stays on, so new work can still start. Say "pause the push" to stop that too.'
          : " The push stays " + (s.handoff === "off" ? "off" : "paused") + ".";
      chatWith(
        t,
        running.length
          ? "I paused " + running.map(tname).join(", ") + "." + pushNow
          : "No thread is running, so I changed nothing." + pushNow,
        running.length
          ? { paused: { ...s.paused, ...Object.fromEntries(running.map((id) => [id, true])) } }
          : {},
      );
      return;
    }
    if (allOn.test(t)) {
      resumeAll(t);
      return;
    }
    if (stopsAll.test(t)) {
      if (/(\bnot|n't|n’t|\bnever|\bdont)\b.*\b(stop|pause)/i.test(t)) {
        chatWith(
          t,
          "I changed nothing. " +
            (s.handoff === "auto" ? "The push is on" : "The push is paused") +
            (running.length
              ? " and these threads keep running: " +
                running.map((id) => tname(id)).join(", ") +
                "."
              : "."),
        );
        return;
      }
      if (/too much|(more|less) than|half|at most|\d+ ?%|limit|budget/i.test(t)) {
        chatWith(
          t,
          'I changed nothing. I cannot set a spending limit from here. Say "pause the push" to start nothing new, or "stop all" to stop all spending now.',
        );
        return;
      }
      if (
        !plain(t) ||
        !/^((please|ok|okay|yes|just|now|no),? |can you |could you )*(stop|pause|hold|don't|dont|do not|no|turn|switch|push|spend|keep|leave)\b/i.test(
          t,
        )
      ) {
        set({
          pend: { where: "chat", kind: "all" },
          chat: s.chat.concat(
            [{ k: "me", text: t }],
            s.handoff === "auto" || running.length
              ? []
              : [
                  {
                    k: "ai",
                    text: "The push and every thread are already paused, so I changed nothing.",
                  },
                ],
          ),
        });
        return;
      }
      chatWith(t, allText, { handoff: "ask", paused: pauseAll() });
      return;
    }
    if (/^(please )?pause[.!]?$/i.test(t)) {
      chatWith(t, pauseText, { handoff: "ask" });
      return;
    }
    if (s.fresh && pushOn.test(t)) {
      freshPush(t);
      return;
    }
    if (pushOn.test(t)) {
      chatWith(
        t,
        s.extra.length
          ? "Push is on. Nothing else is unblocked right now; I start the next item as soon as one is." +
              hrsNote +
              stillText
          : "Push is on. I am starting the next unblocked item." + hrsNote,
        { handoff: "auto" },
      );
      return;
    }
    if (resumeWord.test(t)) {
      chatWith(t, notResumed(t));
      return;
    }
    if (REMEMBERED.test(t) && directs(t.replace(REMEMBERED, ""))) {
      saveRule(t.replace(REMEMBERED, ""), t);
      return;
    }
    if (/^(remember|note that|from now on|i prefer|prefer)\b/i.test(t)) {
      set({
        facts: s.facts.concat([
          { when: "Today", text: t.replace(/^(remember( that)?|note that)\W*\s*/i, "") },
        ]),
        chat: s.chat.concat([
          { k: "me", text: t },
          {
            k: "mem",
            text: "Got it, I will remember that. It is in this project's memory, in your words.",
          },
        ]),
      });
      return;
    }
    if (/^rule:/i.test(t)) {
      saveRule(t.replace(/^rule:\s*/i, ""), t);
      return;
    }
    if (/^(please )?(remind (maya|her)|send maya a reminder)\b/i.test(t)) {
      if (
        /sign-?up|overlap|who is coming|export/i.test(about + " " + t) &&
        !/\broles?\b/i.test(t)
      ) {
        chatWith(
          t,
          t1st === "ngo" && /sign-?up|overlap/i.test(about + " " + t)
            ? 'I sent nothing. The Shift sign-up form question went to Maya just now, so it is too early for a reminder. The Shift roles question is older: say "remind Maya about shift roles" to send that one.'
            : 'I sent nothing. That question is not with Maya. The Shift roles question is: say "remind Maya about shift roles" to send that one.',
        );
        return;
      }
      if (ngoAskOpen && (!remSt || remSt.state === "free" || remSt.state === "barred")) {
        remind(/anyway/i.test(t), t);
        return;
      }
      chatWith(
        t,
        rolesGone
          ? "I sent nothing. You stopped Shift roles, so its question to Maya was withdrawn and there is nothing to remind her about."
          : remSt && remSt.state === "held"
            ? "A reminder to Maya already waits for " +
              remSt.at +
              " " +
              remSt.day +
              ", so I will not add another one."
            : remSt
              ? "Maya already has a reminder from tonight, so I will not send another one."
              : "I sent nothing. Maya has answered, so there is nothing to remind her about.",
      );
      return;
    }
    if (/^(please )?remind\b/i.test(t)) {
      chatWith(
        t,
        'I sent nothing. I cannot set a reminder for you; open work stays on Tonight until it is done. To remind Maya, say "remind Maya".',
      );
      return;
    }
    if (
      !/^never ?mind/i.test(t) &&
      /^(please\s+)?(always|never|don't|do not|from now)|^ask (me )?before\b/i.test(t)
    ) {
      saveRule(t, t);
      return;
    }
    if (
      /^(please )?(show|let|give|tell) me\b|^list\b|^i (want|need) to (know|see)\b|need to (know|see)\b/i.test(
        t,
      )
    ) {
      chatWith(
        t,
        "I read that as a question, so I added nothing to a board. What I did on your boards lists every action with its reason, the Threads tab shows each piece of work with its preview, and Memory shows what I remember.",
      );
      return;
    }
    if (/^(thanks|thank you|good night|never mind|ok|okay|great)\b.{0,12}$/i.test(t)) {
      chatWith(t, "All right. I changed nothing.");
      return;
    }
    if (/^(please )?(stop|wait|hold on|stop it|stop now)[.!]*$/i.test(t)) {
      set({
        pend: { where: "chat", kind: "all" },
        chat: s.chat.concat(
          [{ k: "me", text: t }],
          s.handoff === "auto" || running.length
            ? []
            : [
                {
                  k: "ai",
                  text: "The push and every thread are already paused, so I changed nothing.",
                },
              ],
        ),
      });
      return;
    }
    if (/^(add|build|make|create|need)[.!]?$|\bnothing\b/i.test(t)) {
      chatWith(t, "I changed nothing.");
      return;
    }
    if (!/^(add|build|make|we need|need|create|let|allow|show|support)\b/i.test(t)) {
      chatWith(
        t,
        'I did nothing with that. If it is new work, start it with "add" and I will put it on the PM board as a suggestion. If it is a rule, start it with "always", "never" or "rule:".',
      );
      return;
    }
    set({
      pend: { where: "chat", kind: "sug", title: t.length > 60 ? t.slice(0, 57) + "..." : t },
      chat: s.chat.concat([{ k: "me", text: t }]),
    });
  };

  const threadRefs = ids
    .filter((id) => isDev || inThread(id))
    .map((id) => ({ id, title: base[id].title }));

  const ngoSay = (tid: string, t: string) =>
    isDev
      ? null
      : meaning(t) ||
        optionMeaning(t) ||
        (/\bmean\b|what is an? /i.test(t)
          ? "I do not have a plain answer for that. Priya reads this discussion and can answer you here."
          : /^(thanks|thank you|great|ok|okay)\b/i.test(t)
            ? "You are welcome."
            : /when/i.test(t) && /ready|finish|done|complete|start using/i.test(t)
              ? tname(tid) +
                " is not finished yet: " +
                doneCount(tid) +
                " of " +
                stepsOf(tid).length +
                " steps are done. There is no fixed date. Priya checks it before it goes into your app."
              : /waiting on me|need me|from me|do i need/i.test(t)
                ? "Nothing in this discussion waits on you." +
                  (openAsks.length
                    ? " One question from Priya waits on Questions and updates."
                    : "")
                : /credit/i.test(t)
                  ? "Credits are green: plenty left, about 3 more weeks at this pace. ai4good gives you these credits during the pilot."
                  : null);

  const sendSteer = (tid0: string, raw: string, confirming?: "stop" | "merge") => {
    const tid = base[tid0] ? tid0 : "t1";
    const rawSt = s.status[tid];
    const t = raw.trim().replace(/[‘’]/g, "'");
    if (!t) return;
    const log = (entries: ThreadLine[], extra: Patch = {}) =>
      set({ tlog: addLog(s.tlog, tid, entries), ...extra });
    if (isDev && twoInstructions(t)) {
      log([
        { who: "Priya", text: t },
        { who: "AI", text: twoText },
      ]);
      return;
    }
    {
      const pd = isDev && tid === "t1" && canDecide(t) && parseDec(t);
      if (pd) {
        log(
          [{ who: "Priya", text: t }, ...(pd.ask ? [{ who: "AI" as const, text: pd.ask }] : [])],
          {
            pend: pd.lab
              ? { where: "t1", kind: "dec", lab: pd.lab, was: t1st, dec: s.decision }
              : null,
          },
        );
        return;
      }
    }
    if (isDev && timed(t)) {
      log([
        { who: "Priya", text: t },
        { who: "AI", text: timedText },
      ]);
      return;
    }
    if (
      isDev &&
      /\bmerge/i.test(t) &&
      !/\?$/.test(t) &&
      named(t).length &&
      named(t).indexOf(tid) < 0
    ) {
      log([
        { who: "Priya", text: t },
        { who: "AI", text: "I did nothing. That is about another thread. " + mergeOther(t) },
      ]);
      return;
    }
    if (isDev && /\bmerge/i.test(t) && !/\?$/.test(t)) {
      const no = /\b(not|never|don't|dont|hold|wait)\b|n't/i.test(t);
      const rv = s.status[tid] === "review";
      log(
        [
          { who: "Priya", text: t },
          {
            who: "AI",
            text: no
              ? "Nothing is merged." + (rv ? " It stays ready for your review." : "")
              : rv
                ? "Press Confirm merge of " +
                  prNo(tid) +
                  " at the top to merge it, or Cancel. I never merge without that."
                : "I cannot merge now. This thread is not ready for review. I ask you again when it is, and you merge it with Approve and merge.",
          },
        ],
        { confirmMerge: rv && !no },
      );
      return;
    }
    if (
      isDev &&
      ["review", "done", "stopped"].indexOf(s.status[tid]) >= 0 &&
      /^(please )?(pause|resume)( this)?( thread)?\.?$/i.test(t)
    ) {
      log([
        { who: "Priya", text: t },
        { who: "AI", text: idleText(tid) as string },
      ]);
      return;
    }
    if (isDev && /^(please )?pause( this)?( thread)?\.?$/i.test(t)) {
      log(
        [
          { who: "Priya", text: t },
          {
            who: "AI",
            text: "Paused. Nothing is spent while it is paused; press Resume to go on.",
          },
        ],
        {
          paused: { ...s.paused, [tid]: true },
        },
      );
      return;
    }
    if (isDev && /^(please )?stop( this)?( thread)?\.?$/i.test(t)) {
      log(
        [
          { who: "Priya", text: t },
          {
            who: "AI",
            text: "Press Confirm stop at the top to stop this thread, or Cancel to keep it.",
          },
        ],
        { confirmStop: tid },
      );
      return;
    }
    if (isDev && /\b(cost|credits?|spend|spent)\b/i.test(t) && /\?$|^(how much|what)/i.test(t)) {
      log([
        { who: "Priya", text: t },
        {
          who: "AI",
          text:
            "This thread has used " +
            ((base[tid] || { used: 0 }).used / CREDITS.maxUsed > 0.5
              ? "a good share"
              : "a small share") +
            " of the project credits so far. " +
            (st(tid) === "you" || st(tid) === "paused" || st(tid) === "ngo"
              ? "It spends nothing while it waits. "
              : "") +
            "Credits shows what each piece of work used.",
        },
      ]);
      return;
    }
    const reply = (a: string, extra?: Patch) =>
      log(
        [
          { who: "Priya", text: t },
          { who: "AI", text: a },
        ],
        extra,
      );
    if (isDev && confirming && /^(yes|yes please|ok|okay|no|cancel)[.!]?$/i.test(t)) {
      if (/^(no|cancel)/i.test(t))
        reply("Cancelled. Nothing changed.", { confirmStop: null, confirmMerge: false });
      else
        reply(
          "Nothing changed yet. Press " +
            (confirming === "merge" ? "Confirm merge of " + prNo(tid) : "Confirm stop") +
            " at the top; I never do that from a message.",
        );
      return;
    }
    if (
      isDev &&
      /^(please )?((ask|tell|message|email|text|remind|contact|write to) (maya|her|the ngo)|let (maya|her|the ngo) know)\b/i.test(
        t,
      )
    ) {
      if (tid === "t1" && rawSt === "you" && /^(please )?ask maya\b/i.test(t))
        reply(
          "I opened the question as a draft for Maya. Check the words, then press Post to Maya.",
          { askDraftOpen: true },
        );
      else
        reply(
          inThread(tid)
            ? "Maya is in this discussion, so she can read your message here. I sent her nothing else."
            : 'I sent nothing to Maya. Write it in Project chat after "ask Maya", and I show you the words before they go.',
        );
      return;
    }
    {
      const cmd = isDev && /^(please )?(stop|pause|resume|start) (the )?(.{3,})$/i.exec(t);
      const other =
        cmd &&
        (/\bd-?\d/i.test(cmd[4]) ||
          ids.some(
            (id) =>
              id !== tid &&
              base[id].title.toLowerCase().indexOf(cmd[4].toLowerCase().replace(/[.!]$/, "")) >= 0,
          ));
      if (other) {
        reply(
          "I did nothing. That is about another thread or item. Say it in Project chat, or open that thread.",
        );
        return;
      }
    }
    if (
      isDev &&
      !/\?$/.test(t) &&
      (/\b(pm board|dev board|the board|(to|in|from) memory|the push|project chat)\b/i.test(t) ||
        /^(always|never|rule:|remember|from now on)\b/i.test(t))
    ) {
      reply(
        "I did nothing. This box is for this thread only. Say it in Project chat, where I can change the push, the boards and Memory.",
      );
      return;
    }
    const own = named(t).length === 0 || named(t).indexOf(tid) >= 0;
    const liveNow = ["done", "stopped"].indexOf(s.status[tid]) < 0;
    if (isDev && liveNow && own && s.paused[tid] && resumeWord.test(t)) {
      if (!resumeThis.test(t)) {
        reply(notResumed(t));
        return;
      }
      reply(
        rawSt === "you"
          ? "Resumed. I still wait for your decision on the question above, so nothing starts and nothing is spent."
          : rawSt === "ngo"
            ? "Resumed. I still wait for Maya’s answer, so nothing starts and nothing is spent."
            : rawSt === "answered"
              ? "Resumed. Press Use answer and resume the thread to carry on with Maya’s answer."
              : "Resumed. I carry on with the current step and it uses credits.",
        { paused: { ...s.paused, [tid]: false } },
      );
      return;
    }
    if (
      isDev &&
      liveNow &&
      own &&
      !/\?$|^(what|why|how|when|who)\b/i.test(t) &&
      !/(do not|don't|don’t|dont|never|not) (stop|cancel)/i.test(t) &&
      /\b(stop|cancel|halt|abort|quit)\b|did(n't|n’t| not) approve|(do not|don't|don’t|dont) (start|continue|go on|carry on|work)/i.test(
        t,
      )
    ) {
      reply(
        "If you want me to stop this thread, press Confirm stop at the top. Cancel keeps it going. I added nothing to the work.",
        { confirmStop: tid },
      );
      return;
    }
    if (isDev && paidService(t)) {
      reply(
        'I added nothing. That needs a paid service, and I never start one from a message in a thread. Say "add" and the idea in Project chat to put it on the PM board, where you decide.',
      );
      return;
    }
    const okd =
      /\b(approve|approved|looks good|lgtm|ship it|go live|live)\b/i.test(t) &&
      !/n't|\bnot\b/i.test(t);
    const wants =
      !okd &&
      !/\b(nothing|no changes?)\b/i.test(t) &&
      !/^move on\b/i.test(t) &&
      !/^(please )?(do not|don't|dont|never)\b/i.test(t) &&
      (/^(ok,? |please |can you |could you |yes,? |no,? |but )*(change|make|add|fix|remove|rename|move|shorten|hide|put|replace|show(?! me))\b/i.test(
        t,
      ) ||
        (!/\?$|^(what|why|how|which|when|who|is|are|does|do|did)\b/i.test(t) &&
          /\b(should|needs? to|must|bigger|smaller|missing|too (small|big|long|wide|short))\b/i.test(
            t,
          )));
    if (
      isDev &&
      !(s.status[tid] === "review" && wants) &&
      (/\?$/.test(t) ||
        /^(why|what|how|which|when|who|is|are|does|did|can)\b/i.test(t) ||
        /^(please )?(show me|tell me|explain|list|give me|walk me)\b/i.test(t) ||
        /^(please )?show (the|its|all) (checks|steps|changes)/i.test(t))
    ) {
      const ans =
        tid === "t1" && t1st === "you"
          ? "Two shifts can overlap for the same volunteer, and the requirement does not say what the form should do then. I paused instead of guessing. My suggestion is to warn, then let the volunteer choose: sign-up stays fast and mistakes are caught."
          : s.status[tid] === "review"
            ? /\b(name|names|phone|see|private|privacy|show|shows|email|emails)\b/i.test(t) &&
              !/check|change/i.test(t)
              ? "The page lists each shift with the names of the people signed up. Only the kitchen coordinator can open it, and it shows no phone numbers or emails. Open the preview to see it yourself."
              : !/check|test|green|merge|change|happen|approve/i.test(t)
                ? "I cannot answer that from this thread, and I changed nothing. Open the preview to look, or tell me what to check before you merge."
                : "The 4 checks are the unit tests, the page on a phone screen, an accessibility check and the preview build. All 4 are green. Merging closes D-8, and R-3 moves to Done once its acceptance checks pass. Nothing new starts because of it."
            : "This thread is " +
              (st(tid) === "paused"
                ? "paused"
                : "on step " +
                  Math.min(doneCount(tid) + 1, stepsOf(tid).length) +
                  " of " +
                  stepsOf(tid).length) +
              ". Its progress list above shows each step.";
      reply(ans);
      return;
    }
    if (isDev && s.status[tid] === "review" && !wants) {
      reply(
        okd
          ? "Good. Press Approve and merge at the top to merge it. I never merge from a message alone."
          : /hold|wait/i.test(t)
            ? "Holding. I will not merge or change anything; it stays ready for review until you say so."
            : "Noted. It stays ready for review. Use Approve and merge when you are ready, or tell me what to change.",
      );
      return;
    }
    if (isDev && s.status[tid] === "review") {
      log([{ who: "Priya", text: t }], { pend: { where: tid, kind: "chg" } });
      return;
    }
    if (
      isDev &&
      rawSt === "working" &&
      st(tid) !== "paused" &&
      !/^(\S+|hi there|thank you|thanks a lot)$/i.test(t)
    ) {
      log([{ who: "Priya", text: t }], { pend: { where: tid, kind: "note", title: t } });
      return;
    }
    const forNgo =
      ngoSay(tid, t) ||
      (/when.*(email|get|send)|how early|24/i.test(t)
        ? "Each volunteer gets the email 24 hours before their shift. That is already decided, so nothing waits on Priya for it."
        : /cost|price|how much|pay/i.test(t)
          ? "WhatsApp needs a paid messaging service. Priya is checking the price, and nothing paid starts until you say yes."
          : /(has|did) priya|decided|priya.*(answer|decide)/i.test(t)
            ? "Priya has not decided yet. Her answer shows here."
            : /how far|along|progress|steps|done yet|how long/i.test(t)
              ? tname(tid) +
                ": " +
                Math.min(doneCount(tid), stepsOf(tid).length) +
                " of " +
                stepsOf(tid).length +
                " steps are done. " +
                (stepsOf(tid)[doneCount(tid)]
                  ? "Now: " + stepsOf(tid)[doneCount(tid)].toLowerCase() + "."
                  : "All steps are done.")
              : "Thanks, Maya. Priya reads this discussion. Nothing changes in the work until she decides with you.");
    set({
      tlog: addLog(
        s.tlog,
        tid,
        isDev
          ? [
              { who: "Priya", text: t },
              {
                who: "AI",
                text:
                  st(tid) === "paused"
                    ? "Noted. I stay paused and spend nothing until you press Resume. Then I take this into the next step."
                    : rawSt === "ngo"
                      ? "Noted. I still wait for Maya’s answer, so nothing starts and nothing is spent. This is not recorded as her answer."
                      : rawSt === "you"
                        ? "Noted. I still wait for your decision on the question above, so nothing starts."
                        : rawSt === "answered"
                          ? "Noted. Press Use answer and resume the thread to carry on with Maya’s answer."
                          : /^(\S+|hi there|thank you|thanks a lot)$/i.test(t)
                            ? "I changed nothing. Tell me in a sentence what to do differently in this step."
                            : 'Noted. I add this to the current step: "' +
                              t +
                              '". It shows in the pull request you review.',
              },
            ]
          : [
              { who: "Maya", text: t },
              { who: "AI", text: forNgo },
            ],
      ),
      mayaAsks:
        isDev ||
        ngoSay(tid, t) ||
        /when.*(email|get|send)|how early|24|cost|price|how much|pay|how far|along|progress|steps|done yet|how long|pull request|merge|mean\b|what is/i.test(
          t,
        )
          ? s.mayaAsks
          : s.mayaAsks.concat([{ tid, text: t }]),
    });
  };

  const postAskMaya = (askText: string) => {
    if (!askText.trim()) return;
    if (barWord("post") && s.mayaOk !== "post") {
      set({
        mayaOk: "post",
        tlog: addLog(s.tlog, "t1", [
          {
            who: "AI",
            text:
              "Your rule in Memory says not to " +
              (barWord("post") === "post" ? "post to" : "message") +
              " Maya, so I did not post it. Press Post to Maya again to make one exception.",
          },
        ]),
      });
      return;
    }
    const { x, outbox } = queue(newMsg("post", "a2", !!barWord("post")));
    const asks = s.asks.concat([
      {
        id: "a2",
        tid: "t1",
        ago: "just now",
        blocks: "the shift sign-up form",
        q: askText.trim(),
        opts: ASK_DRAFT_CHOICES,
        rec: 1,
        pick: null,
        note: "",
        state: "open",
      },
    ]);
    set({
      status: { ...s.status, t1: "ngo" },
      asks,
      outbox,
      askDraftOpen: false,
      tlog: addLog(s.tlog, "t1", [
        { who: "Priya", text: "Question for Maya: " + askText.trim() },
        {
          who: "AI",
          text:
            "I will wait for Maya’s answer. It shows here and in Questions. Nothing is spent while I wait." +
            (x.state === "held"
              ? " Your rule says " + x.why + ", so she sees it at " + x.at + " " + x.day + "."
              : ""),
        },
      ]),
      chat: s.chat.concat([
        {
          k: "event",
          text:
            x.state === "held"
              ? "Now · Priya queued a question to Maya from Shift sign-up form. Your rule holds it until " +
                x.at +
                " " +
                x.day +
                "."
              : "Now · Priya posted a question to Maya from Shift sign-up form",
        },
      ]),
    });
  };

  const invite = (tid: string) => {
    if (barWord("invite") && s.mayaOk !== "invite:" + tid) {
      set({
        mayaOk: "invite:" + tid,
        tlog: addLog(s.tlog, tid, [
          {
            who: "AI",
            text:
              "Your rule in Memory says not to " +
              barWord("invite") +
              " Maya, so I did not invite her. Press Invite Maya (NGO) again to make one exception.",
          },
        ]),
      });
      return;
    }
    const { x, outbox } = queue(newMsg("invite", tid, !!barWord("invite")));
    set({
      mayaOk: null,
      outbox,
      tlog: addLog(s.tlog, tid, [
        {
          who: "AI",
          text:
            x.state === "held"
              ? "Priya invited Maya to this discussion. Your rule says " +
                x.why +
                ", so she gets the invitation at " +
                x.at +
                " " +
                x.day +
                " and can reply then."
              : "Priya invited Maya to this discussion. Maya sees it in plain words and can reply here.",
        },
      ]),
    });
  };

  const stop = (tid: string) =>
    set({
      confirmStop: null,
      status: { ...s.status, [tid]: "stopped" },
      asks: s.asks.map((a) =>
        a.tid === tid && a.state === "open" ? { ...a, state: "withdrawn" } : a,
      ),
      tlog: addLog(s.tlog, tid, [{ who: "Priya", text: "Stopped this thread." }]),
      chat: s.chat.concat([
        { k: "event", text: "Now · " + tname(tid) + " stopped. It spends nothing more." },
      ]),
    });

  const mergeNow = (tid: string) =>
    set({
      confirmMerge: false,
      status: { ...s.status, [tid]: "done" },
      step: { ...s.step, [tid]: stepsOf(tid).length },
      tlog: addLog(s.tlog, tid, [
        { who: "Priya", text: "Approved and merged." },
        {
          who: "AI",
          text: "Merged. I moved the dev item to Done and checked the boards for what this unblocks.",
        },
      ]),
    });

  const applyAnswer = (tid: string) => {
    const ans = s.asks.find((a) => a.tid === tid && a.state === "answered");
    if (!ans) return;
    const n = doneCount(tid);
    set({
      asks: s.asks.map((a) => (a === ans ? { ...a, state: "used" } : a)),
      status: { ...s.status, [tid]: "working" },
      step: { ...s.step, [tid]: tid === "t1" ? n : n + 1 },
      tlog: addLog(s.tlog, tid, [
        { who: "Priya", text: "Use Maya’s answer: " + ans.answerText },
        { who: "AI", text: "Got it. I am building it that way now." },
      ]),
    });
  };

  const tellWords = (last: ServerState["suggestions"][number]) =>
    'Priya put "' +
    last.title +
    '" on the project’s list as a suggestion. ' +
    (last.state === "accepted"
      ? "It is accepted and will be planned."
      : last.state === "dismissed"
        ? "It is set aside for now."
        : "She decides whether it is built.");

  const tellMaya = (said: string, shown = false) => {
    const last = s.suggestions[s.suggestions.length - 1];
    if (!last) return;
    if (!shown && reviewFirst({ kind: "tell", ref: last.id, words: tellWords(last) }, said)) return;
    const m = newMsg("tell", last.id, noMsg);
    const { x, outbox } = queue(m);
    set({
      outbox,
      tlog: addLog(s.tlog, "t2", [{ who: "AI", text: tellWords(last), out: m.id }]),
      chat: s.chat.concat(shown ? [] : [{ k: "me" as const, text: said }], [
        {
          k: "ai",
          text:
            x.state === "held"
              ? "Your rule says " +
                x.why +
                ", so I tell her at " +
                x.at +
                " " +
                x.day +
                " that " +
                last.id +
                " (" +
                last.title +
                ") " +
                (last.state === "accepted"
                  ? "was accepted."
                  : last.state === "dismissed"
                    ? "was dismissed for now."
                    : "is on the PM board as a suggestion.")
              : "Done. I told Maya in her discussion that " +
                last.id +
                " (" +
                last.title +
                ") " +
                (last.state === "accepted"
                  ? "was accepted and will be planned."
                  : last.state === "dismissed"
                    ? "was dismissed for now."
                    : "is on the PM board as a suggestion, and that you decide whether it is built."),
        },
      ]),
    });
  };

  const acceptSuggestion = (id: string) => {
    const g = s.suggestions.find((x) => x.id === id);
    if (!g) return;
    if (g.tid && noMsg && s.mayaOk !== g.id) {
      set({ mayaOk: g.id });
      return;
    }
    const m = newMsg("accept", g.id, noMsg);
    const { x, outbox } = queue(m);
    set({
      mayaOk: null,
      ...(g.tid ? { outbox } : {}),
      tlog: g.tid
        ? addLog(s.tlog, g.tid, [
            {
              who: "Priya",
              text: acceptWords(g.title),
              out: m.id,
            },
          ])
        : s.tlog,
      suggestions: s.suggestions.map((x) => (x.id === g.id ? { ...x, state: "accepted" } : x)),
      chat: s.chat.concat([
        {
          k: "ai",
          text:
            "You accepted " +
            g.id +
            " " +
            g.title +
            ". It is now a requirement on the PM board in your name" +
            (g.tid
              ? ", and your acceptance is in the " +
                tname(g.tid) +
                " discussion, where Maya " +
                (x.state === "held"
                  ? "sees it at " + x.at + " " + x.day + ", because of your rule"
                  : "can read it") +
                ". It may need a paid service: I bring you the price before anything paid starts"
              : "") +
            ". I split it into build items first, and file them on the dev board at the 20:02 check, not before" +
            (s.handoff !== "auto"
              ? ". Your push is paused, so I will ask before starting them."
              : startHold
                ? '. Your rule "' +
                  startHold.rule.replace(/[.!]+$/, "") +
                  '" holds the start, so I do not start the first one at 20:02. I start it under your push at the first board check your rule allows' +
                  (startHold.from ? ", after " + startHold.from : "") +
                  "."
                : ". I start the first one under your push then." + hrsNote),
        },
      ]),
    });
  };

  const addRule = (raw: string) => {
    const t = raw.trim().replace(/[‘’]/g, "'");
    if (!t) return;
    set({
      rules: s.rules.concat([{ text: t, when: "today" }]),
      ...ruleSaved(t),
    });
  };

  const editMemory = (list: "facts" | "rules", i: number, draft: string) => {
    if (!draft.trim()) return;
    if (list === "rules") {
      const r = s.rules[i];
      if (!r || draft.trim() === r.text) return;
      set({
        rules: s.rules.map((x, j) =>
          j === i ? { text: draft.trim().replace(/[‘’]/g, "'"), when: "edited today" } : x,
        ),
        ...ruleSaved(draft.trim()),
      });
      return;
    }
    const r = factRows0[i];
    if (!r || draft.trim() === r.text) return;
    set({
      facts: s.facts.map((x, j) => (j === i ? { text: draft.trim(), when: "Edited today" } : x)),
    });
  };

  const ngoAnswer = (askId: string, pick: number, words: string) => {
    const a = s.asks.find((x) => x.id === askId);
    if (!a || (a.state !== "open" && !(a.state === "answered" && a.before))) return;
    const other = pick === a.opts.length;
    if (pick < 0 || pick > a.opts.length || (other && !words.trim())) return;
    const answerText = other
      ? words.trim()
      : a.opts[pick] + (words.trim() ? " (" + words.trim() + ")" : "");
    set({
      asks: s.asks.map((x) =>
        x.id === a.id
          ? {
              ...x,
              pick,
              note: other ? "" : words,
              own: other ? words : "",
              state: "answered",
              answerText,
              before: null,
            }
          : x,
      ),
      status: base[a.tid] ? { ...s.status, [a.tid]: "answered" } : s.status,
      chat: s.chat.concat([
        {
          k: "event",
          text:
            (a.answerText ? "Now · Maya changed her answer" : "Now · Maya answered your question") +
            (base[a.tid] ? " on " + base[a.tid].title : ""),
        },
      ]),
    });
  };

  const handle = (c: Command) => {
    if (isDev && s.mayaOk) acc = { mayaOk: null };
    const answer =
      c.type === "check" ? c.answer : c.type === "say" ? offerAnswer(c.place, c.text) : null;
    if (!answer) acc = { ...acc, ...(isDev ? { pend: null } : { mayaOffer: null }) };
    else if (isDev && c.type === "say") {
      if (answer === "yes") pend.yes();
      else pend.no();
      return;
    }
    switch (c.type) {
      case "push":
        if (!isDev) return;
        if (s.fresh) {
          const on = s.handoff === "auto";
          if (on && !c.on)
            set({
              handoff: "ask",
              chat: s.chat.concat([{ k: "ai", text: pauseText }]),
              logRows: [
                [
                  "check",
                  "Paused",
                  "You paused the push. Nothing new starts until you resume it.",
                  null,
                ],
              ],
            });
          else if (!on && c.on) freshPush("");
          return;
        }
        setPush(c.on);
        return;
      case "running-threads": {
        if (!isDev) return;
        const on = s.handoff === "auto";
        const allOff = !on && running.length > 0;
        if (c.action === "pause" && allOff)
          set({ paused: pauseAll(), chat: s.chat.concat([{ k: "ai", text: allText }]) });
        if (c.action === "resume" && !allOff && pausedLive.length)
          set({
            paused: {},
            chat: s.chat.concat([
              {
                k: "ai",
                text:
                  "I resumed " +
                  pausedLive.map(tname).join(", ") +
                  "." +
                  (on ? "" : " The push stays paused, so nothing new starts."),
              },
            ]),
          });
        return;
      }
      case "everything":
        if (!isDev) return;
        if (c.action === "resume") resumeAll("");
        else if (s.handoff === "auto" || running.length)
          set({ handoff: "ask", paused: pauseAll(), chat: sayAi(allText) });
        return;
      case "thread-pause":
        if (
          !isDev ||
          !base[c.tid] ||
          !live(c.tid) ||
          s.status[c.tid] === "review" ||
          !!s.paused[c.tid] === c.paused
        )
          return;
        set({
          paused: { ...s.paused, [c.tid]: c.paused },
          chat: s.chat.concat([
            {
              k: "event",
              text: "Now · " + tname(c.tid) + (c.paused ? " paused by you" : " resumed by you"),
            },
          ]),
        });
        return;
      case "stop":
        if (isDev && base[c.tid] && live(c.tid)) stop(c.tid);
        return;
      case "merge":
        if (isDev && s.status[c.tid] === "review") mergeNow(c.tid);
        return;
      case "decide":
        if (isDev && t1st === "you" && DECISION.options.some(([label]) => label === c.option))
          resolveT1(c.option, "Decision: ");
        return;
      case "use-answer":
        if (isDev) applyAnswer(c.tid);
        return;
      case "say":
        if (c.place === "chat") sendChat(c.text, c.about || "");
        else if (base[c.place] && (isDev || inThread(c.place)))
          sendSteer(c.place, c.text, c.confirming);
        return;
      case "check":
        if (!isDev || !pd0.kind || (c.choice !== undefined && !otherChoices.includes(c.choice)))
          return;
        if (c.answer === "yes") pend.yes(c.choice);
        else pend.no();
        return;
      case "pull":
        if (isDev) pull(c.item, c.title);
        return;
      case "invite":
        if (isDev && base[c.tid] && live(c.tid) && !invitedTo(c.tid)) invite(c.tid);
        return;
      case "ask-ngo":
        if (isDev && t1st === "you") postAskMaya(c.text);
        return;
      case "remind":
        if (isDev) remind();
        return;
      case "mark-read":
        if (isDev)
          set({
            asks: s.asks.map((a) =>
              a.id === c.askId && a.tid === "pc" && a.state === "answered"
                ? { ...a, state: "used" }
                : a,
            ),
          });
        return;
      case "add-idea":
        if (isDev) addIdea(c.index);
        return;
      case "suggestion":
        if (!isDev) return;
        if (c.action === "accept") acceptSuggestion(c.id);
        else
          set({
            suggestions: s.suggestions.map((x) =>
              x.id === c.id ? { ...x, state: "dismissed" } : x,
            ),
          });
        return;
      case "memory-add":
        if (isDev) addRule(c.text);
        return;
      case "memory-edit":
        if (isDev) editMemory(c.list, c.index, c.text);
        return;
      case "memory-remove":
        if (!isDev) return;
        if (c.list === "rules") set({ rules: s.rules.filter((_, j) => j !== c.index) });
        else set({ facts: s.facts.filter((_, j) => j !== c.index) });
        return;
      case "memory-restore": {
        if (!isDev) return;
        const l = s[c.list].slice();
        l.splice(c.index, 0, c.line);
        if (c.list === "rules") set({ rules: l });
        else set({ facts: l });
        return;
      }
      case "ngo-answer":
        if (!isDev) ngoAnswer(c.askId, c.pick, c.words);
        return;
      case "ngo-change":
        if (!isDev)
          set({
            asks: s.asks.map((x) =>
              x.id === c.askId && x.state === "answered"
                ? { ...x, before: { pick: x.pick, note: x.note, own: x.own } }
                : x,
            ),
          });
        return;
      case "ngo-keep":
        if (!isDev)
          set({
            asks: s.asks.map((x) =>
              x.id === c.askId && x.before ? { ...x, ...x.before, before: null } : x,
            ),
          });
        return;
    }
  };

  const apply = (c: Command): { state: ServerState; effect: Effect | null } => {
    handle(c);
    return { state: { ...s, ...acc }, effect: Object.keys(fx).length ? fx : null };
  };

  const arrives = (x: MayaStatus) =>
    x.state === "held"
      ? "Maya gets it at " + x.at + " " + x.day + ", Toronto time, because " + x.why + "."
      : "Maya gets it now, at " + NOW + " Toronto time.";
  const delivery = (m: MayaMsg, armed: boolean) => {
    const x = stOf(m);
    if (x.state !== "barred") return arrives(x);
    return (
      'Your rule "' +
      x.rule.replace(/[.!]+$/, "") +
      '" holds it. ' +
      (armed
        ? "Sending makes one exception. "
        : "If you send, I ask you first to make one exception. Then ") +
      arrives(mayaStatus(m, s.rules, true, NOW))
    );
  };
  const outbox = (): CoordinatorWorld["outbox"] => {
    if (!isDev) return { remind: null, post: null, invite: {}, accept: {} };
    const canRemind =
      !!ngoAskOpen && (!remSt || remSt.state === "free" || remSt.state === "barred");
    return {
      remind: canRemind
        ? {
            words: remindWords(),
            audience: "Only Maya sees it, in her Questions and updates.",
            when: delivery(remMsg || newMsg("remind", "a1", false), s.mayaOk === "remind"),
          }
        : null,
      post:
        t1st === "you"
          ? {
              audience:
                "Maya sees it with its choices in her Questions and updates. You see it in Questions.",
              when: delivery(newMsg("post", "a2", false), s.mayaOk === "post"),
            }
          : null,
      invite: Object.fromEntries(
        ids
          .filter((id) => live(id) && !invitedTo(id))
          .map((id) => [
            id,
            {
              words: inviteWords(id),
              audience: "Only Maya gets it. Then she can read this discussion and reply in it.",
              when: delivery(newMsg("invite", id, false), s.mayaOk === "invite:" + id),
            },
          ]),
      ),
      accept: Object.fromEntries(
        s.suggestions
          .filter((g) => g.state === "open" && g.tid)
          .map((g) => [
            g.id,
            {
              words: acceptWords(g.title),
              audience:
                "It goes in the " +
                tname(g.tid || "") +
                " discussion, where Maya and you can read it.",
              when: delivery(newMsg("accept", g.id, false), s.mayaOk === g.id),
            },
          ]),
      ),
    };
  };

  const project = (effect: Effect | null): CoordinatorWorld => {
    const meta = (id: string) => (isDev ? LABEL[st(id)] : NGO_LABEL[st(id)]);
    const postWait = (id: string) => {
      const a = s.asks.find((q) => q.tid === id && q.state === "open");
      const m = a && msgFor("post", a.id);
      return m && !m.sent ? " · question " + goesShort(stOf(m)) : "";
    };
    const tcardEntry = (id: string, t: string): ChatEntry => ({
      kind: "thread",
      tid: id,
      title: tname(id),
      statusLabel: LABEL[st(id)],
      state: st(id),
      text: t,
    });
    const chip = (id: string, label?: string): RichPart => ({
      kind: "thread",
      tid: id,
      label: label || tname(id),
    });
    const msg = (
      from: "volunteer" | "ngo" | "coordinator",
      parts: RichPart[] | string,
    ): ChatEntry => ({
      kind: "message",
      from,
      parts: typeof parts === "string" ? [text(parts)] : parts,
    });

    const welcome: RichPart[] = s.fresh
      ? [
          text("Hi Priya. I read the PM board and the dev board. "),
          chip("t3", "Who is coming page"),
          text(" waits for your review and "),
          chip("t1", "Shift sign-up form"),
          text(
            ' waits on your decision. Ready to start: D-9 Hours export under R-5. Your push is off, so I start nothing until you ask. Say "push the project" when you want me to keep the boards moving.' +
              queuedLine,
          ),
        ]
      : [
          text("Welcome back, Priya. While you were away, "),
          chip("t3", "Who is coming page"),
          text(" opened a pull request, "),
          chip("t2", "Reminder emails"),
          text(" finished step 2, and "),
          chip("t1", "Shift sign-up form"),
          text(" paused on a question for you. I started "),
          chip("t6", "Hours export"),
          text(
            (s.handoff === "auto"
              ? " during your push when it became unblocked."
              : " during your push. The push is paused now.") +
              queuedLine +
              " Tonight, in this order:",
          ),
        ];
    const history: ChatEntry[] = [
      { kind: "day", text: "Wednesday, Dec 10" },
      msg("volunteer", "Push the volunteer scheduling project. I have about an hour a night."),
      msg("coordinator", [
        text("Pushing. Three items are unblocked, so I started them: "),
        chip("t5"),
        text(", "),
        chip("t1"),
        text(" and "),
        chip("t3"),
        text(". "),
        chip("t2"),
        text(" waits for sign-in, and "),
        chip("t4"),
        text(" needs a product answer first. I will bring you only decisions, reviews and merges."),
      ]),
      {
        kind: "thread",
        tid: "t5",
        title: "Google sign-in",
        statusLabel: "Ready for review",
        state: "review",
        text: "Opened pull request " + prNo("t5") + ". All 3 checks are green. A preview is ready.",
      },
      msg("coordinator", [
        text("Ready to merge "),
        chip("t5"),
        text("? It unblocks "),
        chip("t2"),
        text("."),
      ]),
      msg("volunteer", "merge"),
      msg("coordinator", [
        text(
          "You pressed Confirm merge of " +
            prNo("t5") +
            " in the thread, so it is merged. I started ",
        ),
        chip("t2"),
        text(" now that sign-in is in."),
      ]),
      { kind: "day", text: "Thursday, Dec 11" },
      {
        kind: "thread",
        tid: "t4",
        title: "Shift roles",
        statusLabel: "Asked a question",
        state: "you",
        text: "The requirement does not say whether volunteers pick a role, or the coordinator assigns it. I cannot guess this one.",
      },
      msg(
        "coordinator",
        'This is a kitchen question, not a technical one. I suggest asking Maya, with "both: they pick, the coordinator can change it" as your suggestion. Post it to her?',
      ),
      msg("volunteer", "yes ask maya"),
      msg("coordinator", [
        text("Posted to Maya in plain words. "),
        chip("t4"),
        text(
          " waits for her answer; nothing is spent while it waits. You can work on other items meanwhile. ",
        ),
        { kind: "questions" },
      ]),
      msg("volunteer", "Rule: never message Maya after 20:00"),
      msg("coordinator", [text("Saved as a rule in your words. "), { kind: "memory" }]),
      msg("volunteer", "Going to bed. Keep pushing."),
      msg("coordinator", [
        text(
          "Will do. From memory: you have about an hour a night, and Maya gets nothing after 20:00 (your rule from today). I will hold updates for one summary when you are back. ",
        ),
        { kind: "memory" },
      ]),
    ];
    const lineEntry = (c: ChatLine): ChatEntry =>
      c.k === "event"
        ? { kind: "event", text: c.text }
        : c.k === "mem"
          ? msg("coordinator", [text(c.text + " "), { kind: "memory" }])
          : msg(c.k === "me" ? "volunteer" : c.k === "maya" ? "ngo" : "coordinator", c.text);
    const threadCards: ChatEntry[] = [
      tcardEntry("t3", "Opened pull request " + prNo("t3") + " with a preview. Checks are green."),
      tcardEntry("t2", "Finished step 2 of 5. Now scheduling the sends."),
      tcardEntry(
        "t1",
        t1st === "you"
          ? "Paused on a question for you: overlapping shifts."
          : t1st === "ngo"
            ? postQueued({ id: "a2" })
              ? postToMaya()
              : "Waiting on Maya’s answer to the overlapping shifts question."
            : t1st === "stopped"
              ? "Stopped by you. Its question was withdrawn."
              : s.paused.t1
                ? "Has your answer and stays paused until you resume it."
                : "Your decision reached the thread; it carried on.",
      ),
      ...s.extra
        .filter((e) => e.id === "t6")
        .map((e) =>
          tcardEntry(
            "t6",
            e.byCoordinator
              ? s.fresh
                ? "You turned the push on, and it started this item, which was waiting with nothing blocking it."
                : "I started this during your push when it became unblocked."
              : "You started this yourself. It reports back here.",
          ),
        ),
    ];
    const feed: ChatEntry[] = isDev
      ? [
          { kind: "event", text: "Yesterday 18:02 · Who is coming page opened a pull request" },
          { kind: "event", text: "Today 08:00 · Daily check: 1 question older than 48 hours" },
          msg(
            "ngo",
            "Will volunteers get a reminder the day before? That is what our paper rota does now.",
          ),
          msg(
            "coordinator",
            "Yes, Maya. The reminder emails Priya is building go out 24 hours before each shift.",
          ),
          ...threadCards,
          { kind: "actions" },
          { kind: "decision" },
          ...s.chat.map(lineEntry),
        ]
      : [
          msg(
            "coordinator",
            "Hi Maya. This is the project chat. Ask me anything about the project, or tell Priya and me what matters to the kitchen. I explain the technical parts in plain words.",
          ),
          msg(
            "ngo",
            "Will volunteers get a reminder the day before? That is what our paper rota does now.",
          ),
          msg(
            "coordinator",
            "Yes. The reminder emails Priya is building go out 24 hours before each shift.",
          ),
          ...s.chat
            .filter((c) => c.k === "maya" || c.k === "aiMaya")
            .map((c) => msg(c.k === "maya" ? "ngo" : "coordinator", c.text)),
        ];
    const chatActions = [
      {
        key: "remind" as const,
        label: !remSt
          ? "Remind Maya"
          : remSt.state === "sent"
            ? "Reminder sent"
            : rolesGone
              ? "Reminder cancelled"
              : remSt.state === "held"
                ? "Reminder at " + remSt.at
                : remSt.state === "barred"
                  ? "Reminder held by your rule"
                  : "Send the reminder now",
        action: run({ type: "remind" }),
        disabled: !ngoAskOpen || (!!remSt && remSt.state !== "free" && remSt.state !== "barred"),
      },
      {
        key: "pull" as const,
        label:
          s.status.t6 === "stopped"
            ? "D-9 stopped"
            : d9pulled
              ? "D-9 started"
              : "Pull D-9 Hours export",
        action: run({ type: "pull", item: "D-9", title: "Hours export" }),
        disabled: d9pulled,
      },
      {
        key: "review" as const,
        label: "Open the review",
        action: open("thread", "t3"),
        disabled: s.status.t3 !== "review",
      },
    ];

    const decideT1: Action = { kind: "open", to: { view: "thread", tid: "t1", focus: "ask" } };
    const items: CoordinatorWorld["plan"]["items"][number][] = [];
    const item = (
      key: string,
      title: string,
      sub: string,
      cta: string | null,
      action: Action | null,
      primary = false,
      done = false,
    ) => items.push({ key, title, sub, cta, action, primary, done });
    if (t1st === "you")
      item(
        "decide",
        "Decide: overlapping shifts on the sign-up form",
        "Blocks D-4. I recommend a warning.",
        "Decide",
        decideT1,
        true,
      );
    ids
      .filter((id) => s.status[id] === "answered")
      .forEach((id) =>
        item(
          "use-" + id,
          "Use Maya’s answer on " + base[id].title,
          "She answered. The thread resumes when you use it.",
          "Use answer",
          open("thread", id),
          true,
        ),
      );
    if (s.status.t3 === "review")
      item(
        "review",
        "Review the who is coming page",
        "Pull request " + prNo("t3") + " and a preview are ready. Waiting since yesterday 18:02.",
        "Review",
        open("thread", "t3"),
      );
    if (ngoAskOpen)
      item(
        "remind",
        !remSt
          ? "Maya has not answered your roles question for 2 days"
          : remSt.state === "sent"
            ? "Reminder sent to Maya at " + remSt.at
            : remSt.state === "held"
              ? "Reminder to Maya goes at " + remSt.at + " " + remSt.day + " (your rule)"
              : remSt.state === "barred"
                ? "Your reminder to Maya is held by your rule"
                : "Your reminder to Maya can go now",
        remindNote
          ? remindNote
          : !remSt
            ? "It holds up D-5. A reminder goes from you" +
              (mayaHold
                ? ". Your rule holds it until " + mayaHold.day + " " + mayaHold.at + "."
                : lateRule
                  ? ", before " + cut + " (your rule, in memory)."
                  : ".")
            : remSt.state === "barred"
              ? 'Your rule "' +
                remSt.rule.replace(/[.!]+$/, "") +
                '" holds it. It goes only if you make one exception.'
              : remSt.state === "free"
                ? "No rule holds it now. It goes when you press Send reminder."
                : "I will tell you when she answers.",
        remSt && remSt.state !== "free" && remSt.state !== "barred" ? null : "Send reminder",
        remSt && remSt.state !== "free" && remSt.state !== "barred"
          ? null
          : run({ type: "remind" }),
        false,
        !!remSt && (remSt.state === "sent" || remSt.state === "held"),
      );
    const d9auto =
      s.extra.some((e) => e.item === "D-9" && e.byCoordinator) &&
      s.status.t6 !== "stopped" &&
      !s.paused.t6;
    if (d9auto)
      item(
        "next",
        s.fresh ? "Your push started Hours export" : "I started Hours export while you were away",
        (s.fresh
          ? "You turned the push on, and it started D-9 Hours export, which was waiting in the backlog with nothing blocking it." +
            (s.handoff === "auto"
              ? ""
              : " The push is paused now, but this thread keeps running and using credits.")
          : s.handoff === "auto"
            ? "It became unblocked during your push."
            : "Pausing the push starts nothing new, but this thread keeps running and using credits.") +
          " Stop it from its thread if you do not want it.",
        "Open",
        open("thread", "t6"),
      );
    if (!d9pulled)
      item(
        "next",
        "Next item nobody has started: D-9 Hours export",
        "It is the only ready item under R-5 (export hours for grant reports).",
        "Pull and start",
        run({ type: "pull", item: "D-9", title: "Hours export" }),
      );
    s.mayaAsks.forEach((m, i) => {
      if (s.mayaAskDone[i]) return;
      item(
        "maya" + i,
        "Maya asked: " + m.text,
        "In " +
          tname(m.tid) +
          ". It would be new work, and it may need a paid service. Add it to the PM board?",
        "Add to PM board",
        run({ type: "add-idea", index: i }),
      );
    });

    const seen = (m: ThreadLine) =>
      isDev || (!m.own && (!m.out || s.outbox.some((o) => o.id === m.out && !!o.sent)));
    const pvOf = (id: string): readonly [string, string] => {
      const lg = (s.tlog[id] || []).filter(seen);
      const seeded = id === "t6" && s.fresh ? 0 : PREVIEW_SEEDED[id] || 0;
      const last = lg.length > seeded ? lg[lg.length - 1] : null;
      const pv = PREVIEWS[id] || (["", ""] as const);
      return last ? [(last.who === "AI" ? "" : last.who + ": ") + last.text, "now"] : pv;
    };
    const prOf: Record<string, { st: "open" | "merged"; checks?: string }> = {
      t3: s.status.t3 === "done" ? { st: "merged" } : { st: "open", checks: "4/4 checks" },
      t5: { st: "merged" },
    };
    const threadOut = (id: string): Thread => {
      const cb = base[id];
      const rawSt = s.status[id];
      const ans = s.asks.find((a) => a.tid === id && a.state === "answered");
      const n = doneCount(id);
      const lines = (!isDev && NGO_THREAD_LOGS[id]) || THREAD_LOGS[id] || [];
      const messages: Message[] = lines
        .map((l): Message => {
          const cut0 = l.indexOf(" · ");
          return cut0 > 0
            ? {
                from: "coordinator",
                when: l.slice(0, cut0),
                text: l.split(" · ").slice(1).join(" · "),
              }
            : { from: "coordinator", text: l };
        })
        .concat(
          (s.tlog[id] || []).filter(seen).map(
            (m): Message => ({
              from: m.who === "AI" ? "coordinator" : m.who === "Maya" ? "ngo" : "volunteer",
              text: m.text,
            }),
          ),
        );
      const waitStep = rawSt === "you" || rawSt === "ngo" ? n : -1;
      const steps = stepsOf(id)
        .map((x) => (isDev ? x : x.replace("Open a pull request", "Send it to Priya to check")))
        .map((label, i) => ({
          label,
          state: (rawSt === "done" || i < n
            ? "done"
            : i === waitStep
              ? "wait"
              : i === n && rawSt !== "stopped"
                ? "now"
                : "todo") as Thread["steps"][number]["state"],
        }));
      const prn = cb && cb.pr;
      const pr =
        isDev && prOf[id] && prn
          ? {
              number: prn,
              state: prOf[id].st,
              ...(prOf[id].checks ? { checks: prOf[id].checks } : {}),
            }
          : null;
      const pv = pvOf(id);
      return {
        id,
        title: cb.title,
        item: cb.item,
        requirement: cb.pm,
        goal: cb.goal,
        status: rawSt,
        paused: !!s.paused[id],
        state: st(id),
        group: gst(id),
        statusLabel: meta(id) + (isDev && st(id) === "ngo" ? postWait(id) : ""),
        steps,
        doneSteps: rawSt === "done" ? stepsOf(id).length : Math.min(n, stepsOf(id).length),
        pr,
        outputs: OUTPUTS[id] || [],
        outputCount: OUTPUT_COUNT[id] || 0,
        messages,
        preview: { text: pv[0], when: pv[1] },
        needsVolunteer: ["you", "answered", "review"].indexOf(st(id)) >= 0,
        byCoordinator: !!cb.byCoordinator,
        invited: invitedTo(id),
        crumb: isDev
          ? "Dev board " + cb.item + " · under PM requirement " + cb.pm
          : "Part of: " + cb.pm.replace(/^R-\d+ /, ""),
        brief: {
          title: isDev ? "Brief from your coordinator" : "What the AI was asked to do",
          when:
            cb.item !== "D-9"
              ? id === "t2"
                ? "Dec 10 21:52"
                : "Dec 10 20:15"
              : cb.byCoordinator && !s.fresh
                ? "today 06:12"
                : "today",
          rows: [
            { label: "Goal", text: cb.goal },
            {
              label: "From",
              text: !isDev
                ? "Priya asked the AI to build this."
                : cb.item === "D-9" && !cb.byCoordinator
                  ? "You started D-9 Hours export yourself."
                  : cb.byCoordinator && s.fresh
                    ? "Your push, turned on today."
                    : 'Your push on Dec 10: "Push the volunteer scheduling project."',
            },
            {
              label: "Limits",
              text: isDev
                ? "Uses the project credits. Stop and ask at any product question, merge or paid service."
                : "Uses the project credits. It stops and asks Priya at any open question and before anything paid.",
            },
          ],
        },
        origin: !isDev
          ? "Priya invited you to this discussion. Write in your own words; the AI explains the technical parts."
          : cb.byCoordinator
            ? "Started by your coordinator during your push. It reports back in the project chat."
            : s.extra.some((e) => e.id === id)
              ? "Started by you. Reports and questions go to your coordinator in the project chat."
              : "Started from the dev board. Reports and questions go to your coordinator in the project chat.",
        outputsTitle: isDev ? "Outputs" : "Results",
        canControl: live(id) && rawSt !== "review" && isDev,
        canStopInReview: rawSt === "review" && isDev,
        canInvite: isDev && live(id) && !invitedTo(id),
        canMerge: rawSt === "review" && isDev,
        canSteer: live(id),
        endedText: live(id)
          ? null
          : rawSt === "done"
            ? "This thread is merged and closed."
            : "This thread is stopped. The push never restarts it; start it again from the dev board when you want.",
        ngoAnswer: ans && isDev ? { question: ans.q, answer: ans.answerText || "" } : null,
        showDecision: isDev && id === "t1" && rawSt === "you",
        searchText:
          cb.title + " " + (isDev ? cb.item + " " : "") + pv[0] + " " + (pr ? "#" + pr.number : ""),
      };
    };

    const grp = (
      key: CoordinatorWorld["overview"][number]["key"],
      label: string,
      states: ThreadState[],
      subFn: (id: string) => string,
    ) => ({
      key,
      label,
      items: ids
        .filter((id) => states.indexOf(gst(id)) >= 0)
        .map((id) => ({
          tid: id,
          title: base[id].title,
          sub:
            subFn(id) +
            (s.paused[id] && gst(id) !== "paused" && live(id) ? " · paused by you" : ""),
        })),
    });
    const stepSub = (id: string) =>
      Math.min(doneCount(id), stepsOf(id).length) + " of " + stepsOf(id).length + " steps";
    const overview = [
      grp("you", "Waiting on you", ["you", "answered"], (id) =>
        s.status[id] === "answered" ? "Maya answered" : "A decision",
      ),
      grp("ngo", "Waiting on Maya", ["ngo"], (id) => {
        const a = s.asks.find((q) => q.tid === id && q.state === "open");
        return a ? agoOf(a) : "Asked today";
      }),
      grp("working", "Working", ["working"], stepSub),
      grp("paused", "Paused", ["paused"], () => "Paused by you. Nothing is spent while paused."),
      grp("review", "Ready for review", ["review"], () => "Pull request ready"),
      grp("ended", "Done or stopped", ["done", "stopped"], (id) =>
        s.status[id] === "done" ? "Merged" : "Stopped. It spends nothing more.",
      ),
    ];

    const qr = (o: {
      key: string;
      tid: string;
      meta: string;
      q: string;
      answer?: string;
      act?: { label: string; action: Action } | null;
      note?: string;
      suggestion?: string;
    }): QuestionRow => ({
      key: o.key,
      thread: o.tid === "pc" ? null : { id: o.tid, title: tname(o.tid) },
      meta: o.meta,
      question: o.q,
      answer: o.answer || null,
      note: o.note || null,
      act: o.act || null,
      suggestion: o.suggestion || null,
      chatTopic: o.tid === "pc" ? "" : "the " + tname(o.tid) + " question",
    });
    const forPriya: QuestionRow[] = [
      ...(t1st === "you"
        ? [
            qr({
              key: "decide-t1",
              tid: "t1",
              meta: "From the thread · today 06:40 · blocks the sign-up form",
              q: DECISION.q,
              act: { label: "Decide", action: decideT1 },
            }),
          ]
        : []),
      ...s.asks
        .filter((a) => a.state === "answered")
        .map((a) =>
          qr({
            key: a.id,
            tid: a.tid,
            meta: a.tid === "pc" ? "Maya answered" : "Maya answered · use it to resume the thread",
            q: a.q,
            answer: a.answerText,
            act:
              a.tid === "pc"
                ? { label: "Mark as read", action: run({ type: "mark-read", askId: a.id }) }
                : { label: "Use answer", action: open("thread", a.tid) },
          }),
        ),
      ...s.mayaAsks.flatMap((m, i) =>
        s.mayaAskDone[i]
          ? []
          : [
              qr({
                key: "idea-" + i,
                tid: m.tid,
                meta: "From Maya · new work that may need a paid service",
                q: m.text,
                act: { label: "Add to PM board", action: run({ type: "add-idea", index: i }) },
              }),
            ],
      ),
    ];
    const forMaya = s.asks
      .filter((a) => a.state === "open")
      .map((a) =>
        qr({
          key: a.id,
          tid: a.tid,
          meta:
            agoOf(a) +
            " · holds up " +
            a.blocks +
            (a.id === "a1" && remSt
              ? remSt.state === "sent"
                ? " · reminded"
                : " · reminder " + goesShort(remSt)
              : ""),
          q: a.q,
          act:
            a.id === "a1" && (!remSt || remSt.state === "free" || remSt.state === "barred")
              ? { label: "Send reminder", action: run({ type: "remind" }) }
              : null,
          note: a.tid === "t4" ? remindNote : "",
        }),
      );
    const settledQ = [
      ...s.asks
        .filter((a) => a.state === "used" || a.state === "withdrawn")
        .map((a) =>
          qr({
            key: a.id,
            tid: a.tid,
            meta: a.state === "used" ? "Answered by Maya and used" : "Withdrawn",
            q: a.q,
            answer: a.answerText,
          }),
        ),
      ...(s.decision
        ? [
            qr({
              key: "decided-t1",
              tid: "t1",
              meta: "You decided",
              q: DECISION.q,
              answer: s.decision,
            }),
          ]
        : []),
      ...s.suggestions
        .filter((g) => g.by === "Maya" && g.state !== "open")
        .map((g) =>
          qr({
            key: g.id,
            tid: "t2",
            meta: "Maya’s idea, added to the PM board as " + g.id,
            q: g.title,
            answer:
              g.state === "accepted"
                ? "Accepted"
                : g.state === "dismissed"
                  ? "Dismissed"
                  : "Waiting for your Accept or Dismiss on the PM board",
          }),
        ),
    ];
    s.suggestions
      .filter((g) => g.by === "Maya" && g.state === "open")
      .forEach((g) =>
        forPriya.push(
          qr({
            key: g.id,
            tid: "t2",
            meta: "Maya’s idea, on the PM board as " + g.id + " · waits for your Accept or Dismiss",
            q: g.title,
            act: { label: "Open PM board", action: open("pm") },
            suggestion: g.id,
            note: acceptWarn(g),
          }),
        ),
      );

    const openAskRows: string[] = [];
    if (t1st === "you")
      openAskRows.push("Priya · decide overlapping shifts · since 06:40 today · blocks D-4");
    openAsks.forEach((a) =>
      openAskRows.push(
        "Maya · " +
          a.q.slice(0, 60) +
          "... · " +
          (postQueued(a) ? agoOf(a) : "since " + a.ago) +
          (base[a.tid] ? " · blocks " + base[a.tid].item : "") +
          (a.id === "a1" && remSt
            ? remSt.state === "sent"
              ? " · reminded " + remSt.at
              : " · reminder " + goesShort(remSt)
            : ""),
      ),
    );
    ids
      .filter((id) => s.status[id] === "answered")
      .forEach((id) =>
        openAskRows.push(
          "Priya · use Maya’s answer on " + base[id].title + " · blocks " + base[id].item,
        ),
      );
    if (s.status.t3 === "review")
      openAskRows.push(
        "Priya · review pull request " + prNo("t3") + " · since yesterday 18:02 · blocks R-3",
      );

    const nameOf = (x: ThreadState) => (isDev ? LABEL[x] : NGO_LABEL[x]);
    const pmUse = ids
      .map((id) => base[id].pm)
      .filter((x, i, a) => a.indexOf(x) === i)
      .map((pm) => {
        const ts = ids.filter((id) => base[id].pm === pm);
        const n = ts.reduce((a, id) => a + base[id].used, 0);
        const sts = ts.map((id) => nameOf(st(id)));
        return {
          title: pm.replace(/^R-\d+ /, ""),
          state:
            [
              "Waiting on you",
              "Waiting on Priya",
              "Being built",
              "Being checked",
              "Paused",
              "Done",
              "Stopped",
            ].find((x) => sts.indexOf(x) >= 0) || "",
          share: Math.max(2, Math.round((n / CREDITS.maxUsed) * 100)) + "%",
          action: openReq(pm.split(" ")[0]),
          n,
        };
      });
    const fuelRows: {
      title: string;
      state: string;
      share: string;
      action: Action | null;
      n?: number;
    }[] = [
      {
        title: isDev ? "Discovery and PRD chats" : "Planning chats with you",
        state: "Finished",
        share: "100%",
        action: null,
      },
      ...(!isDev
        ? pmUse
        : ids.map((id) => ({
            title: base[id].title,
            state:
              nameOf(st(id)) +
              (restartedByYou(id)
                ? " · started again by you"
                : base[id].byCoordinator
                  ? " · started by the coordinator"
                  : ""),
            share: Math.max(2, Math.round((base[id].used / CREDITS.maxUsed) * 100)) + "%",
            action: open("thread", id),
            n: base[id].used,
          }))),
    ];
    fuelRows.sort((a, b) => (b.n === undefined ? 99 : b.n) - (a.n === undefined ? 99 : a.n));

    const bw = (id: string) =>
      (
        ({
          stopped: "stopped by Priya",
          paused: "paused",
          review: "being checked",
          done: "done",
        }) as Partial<Record<ThreadState, string>>
      )[st(id)] || "being built";
    const bx = (id: string) =>
      ["stopped", "paused", "done"].indexOf(st(id)) >= 0 ? " (" + bw(id) + ")" : "";
    type Card = Mutable<BoardCard> & { col: string };
    const card = (id: string, title: string, sub: string, col: string): Card => ({
      id,
      tag: isDev ? id : "",
      title,
      sub,
      col,
      note: null,
      link: null,
      pull: null,
      suggestion: null,
    });
    const pmCards: Card[] = [
      card(
        "R-5",
        "Export hours for grant reports",
        d9pulled ? "1 dev item, " + bw("t6") : "Not started",
        d9pulled && s.status.t6 !== "stopped" ? "In progress" : "To do",
      ),
      card(
        "R-1",
        "Volunteers sign up for shifts",
        "3 dev items: sign-up form" +
          bx("t1") +
          ", shift roles" +
          bx("t4") +
          ", shift swap (not started)",
        "In progress",
      ),
      card("R-2", "Reminders before a shift", "1 dev item, " + bw("t2"), "In progress"),
      card(
        "R-3",
        "Coordinator sees who is coming",
        s.status.t3 === "done"
          ? isDev
            ? "Merged, checks running"
            : "Finished, last checks running"
          : s.status.t3 === "review"
            ? "1 dev item, being checked"
            : "1 dev item, " + bw("t3"),
        "In progress",
      ),
      card("R-4", "Sign in", isDev ? "Verified and closed" : "Finished and checked", "Done"),
      ...s.suggestions
        .filter((g) => g.state !== "dismissed")
        .map((g) => ({
          ...card(
            g.id,
            g.title,
            g.state === "accepted"
              ? "Accepted by Priya. Your coordinator splits it into build items first, and files them on the dev board at the 20:02 check, not before."
              : g.by === "Maya"
                ? "Suggested by Maya in a discussion. It may need a paid service." +
                  (isDev ? " " + acceptWarn(g) : "")
                : "Suggested by Priya in the project chat",
            "To do",
          ),
          suggestion: { id: g.id, open: g.state === "open" && isDev },
        })),
    ];
    const reqThreads: Record<string, string[]> = {
      "R-1": ["t1", "t4"],
      "R-2": ["t2"],
      "R-3": ["t3"],
      "R-4": ["t5"],
      "R-5": s.extra.map((e) => e.id),
    };
    const reqSteps = (r: string) => {
      const ts = reqThreads[r] || [];
      const tot = ts.reduce((a, id) => a + stepsOf(id).length, 0) + (r === "R-1" ? 3 : 0);
      const dn = ts.reduce(
        (a, id) =>
          a +
          (s.status[id] === "done"
            ? stepsOf(id).length
            : Math.min(doneCount(id), stepsOf(id).length)),
        0,
      );
      return tot ? { dn, tot } : null;
    };
    pmCards.forEach((c) => {
      const x = reqSteps(c.id);
      if (x)
        c.note = {
          text: x.dn + " of " + x.tot + " steps · " + Math.round((x.dn / x.tot) * 100) + "%",
          tone: "progress",
        };
    });
    if (!isDev)
      pmCards.forEach((c) => {
        c.sub = c.sub
          .replace(/^1 dev item/, "1 part")
          .replace(/^(\d) dev items/, "$1 parts")
          .replace(
            "Your coordinator splits it into build items first, and files them on the dev board at the 20:02 check, not before.",
            "Priya plans it next.",
          );
        const ts = reqThreads[c.id] || [];
        const wk = ts.map(st);
        const whose =
          wk.indexOf("ngo") >= 0
            ? wk.indexOf("you") >= 0
              ? "waiting on your answer and on Priya"
              : "waiting on your answer"
            : wk.indexOf("answered") >= 0
              ? "your answer is with Priya"
              : wk.indexOf("you") >= 0
                ? "waiting on Priya"
                : "";
        if (whose) c.note = { text: (c.note ? c.note.text + " · " : "") + whose, tone: "waiting" };
        const mine = openAsks.find((a) => ts.indexOf(a.tid) >= 0);
        const inv = ts.find(inThread);
        if (!mine && inv)
          c.link = { label: "Open the discussion", tone: "progress", action: open("thread", inv) };
      });
    if (isDev)
      pmCards.forEach((c) => {
        const ds = Object.keys(threadOf)
          .filter((d) => (reqThreads[c.id] || []).indexOf(threadOf[d]) >= 0)
          .concat(c.id === "R-1" ? ["D-7"] : [], c.id === "R-5" ? s.extra.map((e) => e.item) : []);
        if (ds.length)
          c.link = {
            label: "Dev items: " + ds.sort().join(", "),
            tone: "muted",
            action: { kind: "open", to: { view: "dev", highlight: ds } },
          };
      });
    const threadOfAll: Record<string, string> = { ...threadOf };
    s.extra.forEach((e) => {
      threadOfAll[e.item] = e.id;
    });
    const colOf = (t: string) => {
      const x = s.status[t];
      return x === "done"
        ? "Done"
        : x === "review"
          ? "Review"
          : x === "stopped"
            ? "Backlog"
            : "In a thread";
    };
    const toneOf = (x: ThreadState): Tone =>
      x === "you" || x === "ngo" || x === "answered"
        ? "waiting"
        : x === "working" || x === "review"
          ? "progress"
          : "muted";
    const devCard = (id: string, title: string, sub: string): Card => {
      const t = threadOfAll[id];
      return {
        ...card(id, title, sub, t ? colOf(t) : "Backlog"),
        link: t
          ? { label: "Thread: " + LABEL[st(t)], tone: toneOf(st(t)), action: open("thread", t) }
          : null,
        pull: (!t || s.status[t] === "stopped") && isDev ? { type: "pull", item: id, title } : null,
      };
    };
    const d9 = devCard("D-9", "Hours export", "Under R-5");
    const devAll: Card[] = [
      threadOfAll["D-9"]
        ? {
            ...d9,
            note: {
              text: !base[threadOfAll["D-9"]].byCoordinator
                ? "Started by you"
                : restartedByYou(threadOfAll["D-9"])
                  ? "Started by your coordinator, then stopped and started again by you"
                  : s.fresh
                    ? "Started by your coordinator under your push"
                    : "Filed and started by your coordinator today 06:12",
              tone: "coordinator",
            },
          }
        : d9,
      {
        ...devCard("D-7", "Shift swap", "Under R-1"),
        pull: null,
        note: {
          text:
            s.status.t1 === "done"
              ? "Unblocked: starts at the 20:02 board check"
              : s.status.t1 === "stopped"
                ? "Blocked by D-4, which you stopped"
                : s.handoff === "auto"
                  ? "Blocked by D-4 · starts when D-4 merges" +
                    (hrsRule ? ", if your start rule allows it" : "")
                  : "Blocked by D-4 · your push is paused, so I ask you first",
          tone: "waiting",
        },
      },
      devCard("D-4", "Shift sign-up form", "Under R-1"),
      devCard("D-5", "Shift roles", "Under R-1"),
      devCard("D-6", "Reminder emails", "Under R-2"),
      devCard("D-8", "Who is coming page", "Under R-3"),
      devCard("D-2", "Google sign-in", "Under R-4"),
    ];
    const strip = (c: Card): BoardCard => ({
      id: c.id,
      tag: c.tag,
      title: c.title,
      sub: c.sub,
      note: c.note,
      link: c.link,
      pull: c.pull,
      suggestion: c.suggestion,
    });
    const columns = (labels: string[], cards: Card[], rename?: Record<string, string>) =>
      labels.map((label) => ({
        label: (rename && rename[label]) || label,
        cards: cards.filter((c) => c.col === label).map(strip),
      }));

    const allIds = ids;
    const tot = allIds.reduce((a, id) => a + stepsOf(id).length, 0) + 3;
    const dn = allIds.reduce(
      (a, id) =>
        a +
        (s.status[id] === "done"
          ? stepsOf(id).length
          : Math.min(doneCount(id), stepsOf(id).length)),
      0,
    );
    const by = (ks: ThreadState[]) => allIds.filter((id) => ks.indexOf(st(id)) >= 0).length;
    const left = (ks: ThreadState[]) =>
      allIds
        .filter((id) => ks.indexOf(st(id)) >= 0)
        .reduce((a, id) => a + stepsOf(id).length - Math.min(doneCount(id), stepsOf(id).length), 0);

    const youCount = ids.filter(
      (id) => ["you", "answered", "review"].indexOf(s.status[id]) >= 0,
    ).length;
    const on = s.handoff === "auto";
    const allOff = !on && running.length > 0;
    const row = (
      time: string,
      tag: EventTag,
      label: string,
      t: string,
      tid: string | null,
    ): LogRow => ({
      time,
      tag,
      label,
      text: t,
      thread: tid ? { id: tid, title: tname(tid) } : null,
    });
    const rows: LogRow[] = [
      row(
        "19:02",
        "check",
        "Checked",
        "PM board: 5 requirements. Dev board: 7 items. D-4 waits on you, D-5 waits on Maya, D-7 is blocked by D-4. " +
          (s.fresh
            ? "D-9 Hours export is unblocked and waits for you: your push is off, so I started nothing."
            : "Nothing unblocked is idle."),
        null,
      ),
      row(
        "06:40",
        "ask",
        "Blocked",
        "D-4 paused on a product question: marked blocked on the dev board and asked you.",
        "t1",
      ),
      row(
        "06:12",
        "start",
        "Started",
        "Nothing blocks D-9, so I started a thread for it.",
        s.extra.length ? s.extra[0].id : null,
      ),
      row(
        "06:11",
        "file",
        "Filed",
        "You accepted R-5 Export hours yesterday. It had no build items, so I filed D-9 Hours export under it on the dev board.",
        s.extra.length ? s.extra[0].id : null,
      ),
      row(
        "Dec 10",
        "move",
        "Moved",
        "D-2 Google sign-in merged: Done on the dev board. All of R-4 Sign in is done, so R-4 moved to Done on the PM board.",
        "t5",
      ),
    ];
    if (s.fresh) rows.splice(1);
    s.log
      .slice()
      .reverse()
      .forEach((r) => rows.unshift(row("now", r[0], r[1], r[2], r[3])));

    const shownThreads = ids.filter((id) => isDev || inThread(id));
    const progressPercent = Math.round((dn / tot) * 100);
    const nWork = by(["working", "review", "paused"]);
    const nWait = by(["you", "ngo", "answered"]);

    return {
      viewer,
      project: PROJECT,
      fresh: s.fresh,
      push: {
        state: on ? "on" : s.handoff === "off" ? "off" : "paused",
        running: running.map((id) => ({ id, title: base[id].title })),
        pausedByHand: pausedLive.map((id) => ({ id, title: base[id].title })),
        rows,
        next: on
          ? "I start every item whose blockers are done." +
            hrsNote +
            " Next check: on the next change, or at 20:02."
          : "Paused: I keep watching but start nothing.",
        all: allOff
          ? { label: "Pause running threads too", action: "pause" }
          : pausedLive.length
            ? { label: "Resume paused threads", action: "resume" }
            : null,
      },
      plan: {
        items,
        pushLine:
          s.handoff === "auto"
            ? "Your push is on: I start every unblocked item while project credits last and stop only at a major decision." +
              stillText
            : "Your push is paused: I start nothing without you." + runLine,
        creditsLine: "Credits: " + fuelWord + ". At this week’s pace it lasts about 3 more weeks.",
      },
      decision: {
        tid: "t1",
        question: DECISION.q,
        why: DECISION.why,
        open: t1st === "you",
        result: s.decision
          ? "You chose: " +
            s.decision +
            (s.paused.t1
              ? ". The thread stays paused until you resume it."
              : ". The thread resumed.")
          : t1st === "ngo"
            ? postToMaya()
            : t1st === "stopped"
              ? "Withdrawn: you stopped this thread."
              : "Answered with Maya’s help.",
        options: DECISION.options.map(([label, cost], i) => ({
          label,
          cost,
          recommended: i === 1,
        })),
        draft: ASK_DRAFT,
        draftChoices: ASK_DRAFT_CHOICES,
      },
      threads: shownThreads.map(threadOut),
      chat: { welcome, history, feed, actions: chatActions },
      check:
        isDev && pd0.kind && pd0.where
          ? {
              place: pd0.where,
              text: pend.text,
              yesLabel: pend.yesLabel,
              choices: otherChoices,
            }
          : null,
      outbox: outbox(),
      overview,
      questions: [
        { key: "you", label: "Waiting on you", rows: forPriya },
        { key: "ngo", label: "Waiting on Maya", rows: forMaya },
        { key: "settled", label: "Settled", rows: settledQ },
      ],
      memory: {
        facts: factRows0,
        rules: s.rules,
        pushNote:
          s.handoff === "auto"
            ? holdRule
              ? 'Your push is on, because you resumed it after your rule "' +
                holdRule +
                '". Remove the rule if you no longer want it.'
              : "Your push is on." +
                (hrsRule && (unclearRule(hrsRule) || holdsHours(hrsRule))
                  ? ' I am not sure if your rule "' +
                    hrsRule.replace(/[.!]+$/, "") +
                    '" holds back the work I start now. Pause the push if it does.'
                  : "")
            : "Your push is paused" +
              (holdRule ? ', to match your rule "' + holdRule + '"' : "") +
              ". I start nothing new." +
              runLine,
        handoff: [
          {
            key: "auto",
            label:
              "Keep pushing: start every unblocked item while project credits last, and tell me after",
            on: s.handoff === "auto",
          },
          {
            key: "ask",
            label: "Pause the push: ask me before starting any thread",
            on: s.handoff === "ask",
          },
        ],
        openAsks: openAskRows,
      },
      credits: {
        level,
        leftPercent: pctFree,
        label: fuelWord,
        sub:
          pctFree > 20
            ? "At this pace it lasts about 3 more weeks. " +
              (isDev
                ? (s.handoff === "auto"
                    ? "The push can keep going. "
                    : "Your push is paused, so nothing new starts. ") +
                  "Your coordinator warns early if this turns yellow. ai4good gives these credits during the pilot."
                : "ai4good gives you these credits during the pilot. You are told early if this turns yellow.")
            : "Your coordinator has told the NGO.",
        whoWarned: isDev ? "the NGO is told" : "you are told",
        rows: fuelRows.map(({ title, state, share, action }) => ({ title, state, share, action })),
      },
      pm: {
        title: isDev ? "PM board" : "Project progress",
        sub: isDev
          ? "Requirements in the NGO’s words. Maya sees this board as Project progress."
          : "The parts of your app and how far along each one is.",
        columns: columns(
          ["To do", "In progress", "Done"],
          pmCards,
          isDev
            ? undefined
            : {
                "To do": "Not started yet",
                "In progress": "Being built or waiting on an answer",
                Done: "Done",
              },
        ),
      },
      dev: {
        title: "Dev board",
        sub: "Build items under each requirement. During your push the coordinator starts every item whose blockers are done; you can also start one yourself.",
        columns: columns(["Backlog", "In a thread", "Review", "Done"], devAll),
      },
      ngo: {
        asks: s.asks
          .filter(
            (a) => (a.state === "open" && postSent(a)) || (a.state === "answered" && !!a.before),
          )
          .map((a: Ask) => ({
            id: a.id,
            tid: a.tid,
            ago: a.ago,
            blocks: a.blocks,
            question: a.q,
            options: a.opts,
            recommended: a.rec,
            pick: a.pick,
            note: a.note,
            own: a.own || "",
            reminded: a.id === "a1" && reminded === "sent",
            changing: !!a.answerText,
            canOpenThread: inThread(a.tid),
            chatTopic: "Priya’s question on " + a.blocks,
          })),
        sent: s.asks
          .filter((a) => (a.state === "answered" && !a.before) || a.state === "used")
          .map((a) => ({
            id: a.id,
            question: a.q,
            answer: a.answerText || "",
            used: a.state === "used",
          })),
        invites: isDev ? [] : ids.filter(inThread).map((id) => ({ id, title: tname(id) })),
        weekly: [
          "Volunteers can sign in with Google. Done.",
          s.status.t3 === "done"
            ? "The page that shows who is coming is finished."
            : "The page that shows who is coming is ready for Priya to check.",
          s.status.t2 === "stopped"
            ? "Reminder emails were stopped by Priya."
            : "Reminder emails are being built.",
          ...(d9pulled && s.status.t6 !== "stopped"
            ? ["Work started on exporting volunteer hours for grant reports."]
            : []),
          "Credits: " + fuelWord + ", about 3 more weeks at this pace.",
        ],
        progress: {
          percent: progressPercent,
          doneSteps: dn,
          totalSteps: tot,
          requests: 5,
          parts: allIds.length + 1,
          widths: {
            done: progressPercent,
            building: Math.round((left(["working", "review", "paused"]) / tot) * 100),
            waiting: Math.round((left(["you", "ngo", "answered"]) / tot) * 100),
          },
          counts: {
            done: by(["done"]),
            building: nWork,
            waiting: nWait,
            notStarted: 1 + by(["stopped"]),
          },
          questionsForNgo: openAsks.length,
          questionsForVolunteer: ids.filter((id) => ["you", "answered"].indexOf(st(id)) >= 0)
            .length,
          setOn: "Dec 10",
          lastWeekLabel: "Dec 8",
          lastWeek: 4,
          thisWeek: dn - 4,
          paceLine: "Faster than last week. " + (tot - dn) + " steps left.",
        },
      },
      badges: {
        chat: isDev && t1st === "you" ? 1 : 0,
        overview: isDev ? youCount : 0,
        questions: isDev ? forPriya.length : 0,
        ngoHome: isDev ? 0 : openAsks.length,
      },
      effect,
    };
  };

  return { apply, project };
}

export function applyCommand(
  state: ServerState,
  viewer: Viewer,
  command: Command,
): { state: ServerState; effect: Effect | null } {
  return session(state, viewer).apply(command);
}

export function projectWorld(
  state: ServerState,
  viewer: Viewer,
  effect: Effect | null = null,
): CoordinatorWorld {
  return session(state, viewer).project(effect);
}
