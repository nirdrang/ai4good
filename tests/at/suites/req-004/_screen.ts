import {
  eventually,
  shellUrl,
  useScreenDriver,
  VIEWPORT_SIZE,
  type LocatorStep,
  type ScreenFile,
  type ScreenPage,
  type Viewport,
} from '../../harness/screen.ts';
import { NAME, SCREEN, TEXT } from '../../../../src/components/discovery/a11y.ts';
import { GIVEN, MODEL_CALL_PROBE, type ScreenScenario } from '../../../../design/astra/src/givens.ts';
import { CapabilityPending, TIER } from './_bind.ts';
import { AWAITED } from './_pending.ts';
import { stackFromEnv } from '../../harness/live-stack.ts';
import { seedDiscoveryScreen } from './_screen-live.ts';
import type { DiscoveryState } from '../../../../src/lib/discovery-stream.ts';
import type { DiscoverySut } from './_contract.ts';

export type ScreenGiven = {
  scenario: ScreenScenario;
  viewport: Viewport;
  colorScheme?: 'light' | 'dark';
  pace?: 'test' | 'demo' | 'slow';
  vetted?: boolean;
  storedOpening?: boolean;
};

type Box = { x: number; y: number; width: number; height: number };

type QuestionGroupObject = {
  pick(label: string): Promise<void>;
  isAsked(): Promise<boolean>;
  isPressed(label: string): Promise<boolean>;
  suggestedCount(): Promise<number>;
  text(): Promise<string>;
  headingBox(): Promise<Box>;
  tag(): Promise<string | null>;
  hasFocus(): Promise<boolean>;
  saveChange(): Promise<void>;
  writeOwn(): Promise<void>;
  ownVisible(): Promise<boolean>;
  fillOwn(answer: string): Promise<void>;
  ownValue(): Promise<string>;
};

function landmark(role: string, name: string, position?: LocatorStep['position']): LocatorStep {
  return position === undefined ? { role, name } : { role, name, position };
}

async function readText(page: ScreenPage, chain: LocatorStep[]): Promise<string> {
  try {
    return await page.text(chain, 500);
  } catch {
    return '';
  }
}

async function waitBox(page: ScreenPage, chain: LocatorStep[], what: string): Promise<Box> {
  const box = await eventually(what, () => page.box(chain), (value) => value !== null && value.width > 0 && value.height > 0);
  if (box === null) throw new Error(`${what} has no box`);
  return box;
}

function questionGroup(page: ScreenPage, text: string): QuestionGroupObject {
  const root = [landmark(SCREEN.conversation.role, SCREEN.conversation.name), landmark('group', text)];
  async function option(label: string): Promise<LocatorStep[]> {
    const suggested = [...root, landmark('button', NAME.option(label, true))];
    if ((await page.count(suggested)) > 0) return suggested;
    const plain = [...root, landmark('button', label)];
    if ((await page.count(plain)) > 0) return plain;
    throw new Error(`no option named ${label}`);
  }
  return {
    async pick(label) {
      const button = await option(label);
      await page.click(button);
      await eventually(`option ${label} is pressed`, () => page.attribute(button, 'aria-pressed'), (value) => value === 'true');
    },
    isAsked: () => page.visible(root),
    async isPressed(label) {
      const button = await option(label);
      return (await page.attribute(button, 'aria-pressed')) === 'true';
    },
    suggestedCount: () => page.count([...root, { text: TEXT.suggested }]),
    text: () => page.text(root),
    headingBox: () => waitBox(page, [...root, { role: 'heading', position: 0 }], `the heading of ${text}`),
    async tag() {
      const body = await page.text(root);
      if (body.includes(TEXT.changing)) return TEXT.changing;
      if (body.includes(TEXT.carried)) return TEXT.carried;
      return null;
    },
    hasFocus: () => page.focused([...root, { role: 'button', position: 0 }]),
    saveChange: () => page.click([...root, landmark('button', TEXT.saveChange)]),
    async writeOwn() {
      await page.click([...root, landmark('button', NAME.writeOwn)]);
    },
    ownVisible: () => page.visible([...root, landmark('textbox', NAME.ownAnswer(text))]),
    fillOwn: (answer) => page.fill([...root, landmark('textbox', NAME.ownAnswer(text))], answer),
    ownValue: () => page.value([...root, landmark('textbox', NAME.ownAnswer(text))]),
  };
}

export class DiscoveryPage {
  constructor(
    private readonly page: ScreenPage,
    readonly viewport: Viewport,
    readonly backend?: Awaited<ReturnType<typeof seedDiscoveryScreen>>,
  ) {}

  get width(): number {
    return VIEWPORT_SIZE[this.viewport].width;
  }

  get height(): number {
    return VIEWPORT_SIZE[this.viewport].height;
  }

  modelCalls(): Promise<readonly string[]> {
    return this.page.modelCalls();
  }

  readonly chat = {
    question: (text: string): QuestionGroupObject => questionGroup(this.page, text),
    lastAssistantText: (): Promise<string> => this.messageText(NAME.aiReply),
    yourText: (): Promise<string> => this.messageText(NAME.yourTurn),
    fileReport: (name: string): Promise<string> => readText(this.page, this.fileReportRoot(name)),
    fileReportShown: (name: string): Promise<boolean> => this.page.visible(this.fileReportRoot(name)),
    addOrCorrect: (name: string): Promise<void> => this.page.click([...this.fileReportRoot(name), landmark('button', NAME.addOrCorrect(name))]),
    fileReportSmallControls: (name: string): Promise<string[]> => this.smallControls(this.fileReportRoot(name)),
    fileReportBox: (name: string): Promise<Box> => waitBox(this.page, this.fileReportRoot(name), NAME.fileReport(name)),
    logText: (): Promise<string> => this.page.text([landmark(SCREEN.conversation.role, SCREEN.conversation.name)]),
    requestChanged: (): Promise<string> => readText(this.page, [{ testId: 'request-changed' }]),
    requestChangedCount: (): Promise<number> => this.page.count([{ testId: 'request-changed' }]),
    closedNoteVisible: (): Promise<boolean> => this.page.visible([{ text: TEXT.finishedClosed }]),
    openBriefFromRequest: (): Promise<void> =>
      this.page.click([{ testId: 'request-changed' }, landmark('button', TEXT.openYourBrief)]),
    oneAtATime: (): Promise<void> =>
      this.page.click([
        landmark(SCREEN.conversation.role, SCREEN.conversation.name),
        landmark('button', TEXT.oneAtATime),
      ]),
    showTogether: (): Promise<void> =>
      this.page.click([
        landmark(SCREEN.conversation.role, SCREEN.conversation.name),
        landmark('button', TEXT.showTogether),
      ]),
    showTogetherVisible: (): Promise<boolean> =>
      this.page.visible([
        landmark(SCREEN.conversation.role, SCREEN.conversation.name),
        landmark('button', TEXT.showTogether),
      ]),
    nextQuestion: (): Promise<void> =>
      this.page.click([
        landmark(SCREEN.conversation.role, SCREEN.conversation.name),
        landmark('button', TEXT.nextQuestion),
      ]),
    previousQuestion: (): Promise<void> =>
      this.page.click([
        landmark(SCREEN.conversation.role, SCREEN.conversation.name),
        landmark('button', TEXT.previousQuestion),
      ]),
    scrollToTop: (): Promise<void> =>
      this.page.scroll([landmark(SCREEN.conversation.role, SCREEN.conversation.name)], 0),
    scrollToEnd: (): Promise<void> =>
      this.page.scroll([landmark(SCREEN.conversation.role, SCREEN.conversation.name)], 100_000),
    answerCurrent: (answer: string): Promise<string | null> =>
      this.page.attribute(
        [landmark(SCREEN.conversation.role, SCREEN.conversation.name), { text: answer }],
        'aria-current',
      ),
    answerStyle: (answer: string, cssName: string): Promise<string> =>
      this.page.style(
        [landmark(SCREEN.conversation.role, SCREEN.conversation.name), { text: answer }],
        cssName,
      ),
  };

  readonly composer = {
    send: async (): Promise<string> => {
      const before = await this.chat.lastAssistantText();
      const calls = this.backend ? await this.backend.modelCalls() : [];
      const replies = [landmark(SCREEN.conversation.role, SCREEN.conversation.name), landmark('article', NAME.aiReply)];
      const replyCount = this.backend ? await this.page.count(replies) : 0;
      await this.page.click([landmark(SCREEN.composer.role, SCREEN.composer.name), landmark('button', TEXT.send)]);
      const article = [
        landmark(SCREEN.conversation.role, SCREEN.conversation.name),
        landmark('article', NAME.aiReply, 'last'),
      ];
      if (this.backend) {
        await eventually('the real reply settles', async () => {
          const next = await this.backend!.modelCalls();
          const rows = await this.backend!.sql`select status from public.discovery_turns where project_id = ${this.backend!.projectId}::uuid order by seq desc limit 1` as { status: string }[];
          if (rows[0]?.status === 'failed') throw new Error(`The real model turn failed: ${await readText(this.page, [{ role: 'alert' }])}`);
          return next;
        }, (next) => next.filter((kind) => kind === 'chat-turn').length > calls.filter((kind) => kind === 'chat-turn').length, 180_000);
        await eventually('the saved reply appears in the chat', () => this.page.count(replies), (count) => count > replyCount, 10_000);
        return readText(this.page, article);
      }
      return eventually('the next AI reply', () => readText(this.page, article), (text) => text.trim().length > 0 && text !== before, 5_000);
    },
    press: (): Promise<void> => this.page.click([{ testId: 'send' }]),
    formText: (): Promise<string> => this.page.text([landmark(SCREEN.composer.role, SCREEN.composer.name)]),
    fill: (text: string): Promise<void> =>
      this.page.fill(
        [landmark(SCREEN.composer.role, SCREEN.composer.name), landmark(SCREEN.messageBox.role, SCREEN.messageBox.name)],
        text,
      ),
    value: (): Promise<string> =>
      this.page.value([
        landmark(SCREEN.composer.role, SCREEN.composer.name),
        landmark(SCREEN.messageBox.role, SCREEN.messageBox.name),
      ]),
    messageBox: (): Promise<Box> =>
      waitBox(
        this.page,
        [landmark(SCREEN.composer.role, SCREEN.composer.name), landmark(SCREEN.messageBox.role, SCREEN.messageBox.name)],
        'the message box',
      ),
    formCount: (): Promise<number> => this.page.count([landmark(SCREEN.composer.role, SCREEN.composer.name)]),
    messageCount: (): Promise<number> => this.page.count([landmark(SCREEN.messageBox.role, SCREEN.messageBox.name)]),
    sendCount: (): Promise<number> => this.page.count([landmark('button', TEXT.send)]),
    sendText: (): Promise<string> => this.page.text([{ testId: 'send' }]),
    sendNote: (): Promise<string> => readText(this.page, [{ testId: 'send-note' }]),
    answering: (): Promise<string> => readText(this.page, [{ testId: 'answering' }]),
    about: (): Promise<string> => readText(this.page, [{ testId: 'about-file' }]),
    cancelAbout: (name: string): Promise<void> => this.page.click([landmark('button', NAME.cancelAbout(name))]),
    focused: (): Promise<boolean> =>
      this.page.focused([
        landmark(SCREEN.composer.role, SCREEN.composer.name),
        landmark(SCREEN.messageBox.role, SCREEN.messageBox.name),
      ]),
    sendDisabled: async (): Promise<boolean> =>
      (await this.page.attribute(
        [landmark(SCREEN.composer.role, SCREEN.composer.name), landmark('button', TEXT.send)],
        'disabled',
      )) !== null,
    oneLineLimit: async (): Promise<number> => {
      const chain = [
        landmark(SCREEN.composer.role, SCREEN.composer.name),
        landmark(SCREEN.messageBox.role, SCREEN.messageBox.name),
      ];
      const length = async (name: string): Promise<number> => {
        const raw = await this.page.style(chain, name);
        const value = Number.parseFloat(raw);
        if (!Number.isFinite(value)) throw new Error(`${name} is ${raw}`);
        return value;
      };
      const line = await length('line-height');
      const padding = (await length('padding-top')) + (await length('padding-bottom'));
      const border = (await length('border-top-width')) + (await length('border-bottom-width'));
      return line * 2 + padding + border;
    },
  };

  readonly files = {
    addVisible: (): Promise<boolean> => this.page.visible([landmark('button', SCREEN.addFile.name)]),
    text: (): Promise<string> => this.page.text([this.filesRoot()]),
    addDisabled: (): Promise<string | null> =>
      this.page.attribute([landmark('button', SCREEN.addFile.name)], 'aria-disabled'),
    attachDisabled: (): Promise<string | null> => this.page.attribute([{ testId: 'attach' }], 'aria-disabled'),
    attachDescription: async (): Promise<string> => {
      const describedBy = await this.page.attribute([{ testId: 'attach' }], 'aria-describedby');
      if (describedBy === null || (await this.page.count([{ testId: 'attach-limit' }])) === 0) return '';
      if ((await this.page.attribute([{ testId: 'attach-limit' }], 'id')) !== describedBy) return '';
      return this.page.text([{ testId: 'attach-limit' }]);
    },
    addBox: (): Promise<Box> => waitBox(this.page, [landmark('button', SCREEN.addFile.name)], SCREEN.addFile.name),
    openAdd: async (): Promise<void> => {
      await this.page.click([landmark('button', SCREEN.addFile.name)]);
      await eventually('Add a file opens the chooser', () => this.page.visible([this.chooserRoot()]), (open) => open);
    },
    choose: (file: ScreenFile): Promise<void> => this.page.setFiles([this.chooserRoot()], [file]),
    row: (name: string): Promise<string> =>
      readText(this.page, [this.filesRoot(), landmark('listitem', name)]),
    has: (name: string): Promise<boolean> =>
      this.page.visible([this.filesRoot(), landmark('listitem', name)]),
    reopen: (name: string): Promise<void> =>
      this.page.click([this.filesRoot(), landmark('button', NAME.openFile(name))]),
  };

  readonly filesPage = {
    open: async (): Promise<void> => {
      await this.page.click([{ testId: 'open-files' }]);
      await eventually('Your files opens', () => this.page.visible([this.filesPageRoot()]), (open) => open);
    },
    visible: (): Promise<boolean> => this.page.visible([this.filesPageRoot()]),
    text: (): Promise<string> => this.page.text([this.filesPageRoot()]),
    row: (name: string): Promise<string> => readText(this.page, [this.filesPageRoot(), landmark('listitem', name)]),
    choose: (file: ScreenFile): Promise<void> => this.page.setFiles([this.filesPageRoot()], [file]),
    openFile: (name: string): Promise<void> => this.page.click([this.filesPageRoot(), landmark('button', NAME.openFile(name))]),
    fileFocused: (name: string): Promise<boolean> =>
      this.page.focused([this.filesPageRoot(), landmark('button', NAME.openFile(name))]),
    addDisabled: (): Promise<string | null> =>
      this.page.attribute([this.filesPageRoot(), landmark('button', SCREEN.addFile.name)], 'aria-disabled'),
    addBox: (): Promise<Box> => waitBox(this.page, [this.filesPageRoot(), landmark('button', SCREEN.addFile.name)], SCREEN.addFile.name),
    warningBox: (): Promise<Box> => waitBox(this.page, [this.filesPageRoot(), { text: TEXT.sampleData }], 'the sample-data warning'),
    warningColor: (): Promise<string> => this.page.style([this.filesPageRoot(), { text: TEXT.sampleData }], 'color'),
    normalColor: (): Promise<string> => this.page.style([this.filesPageRoot()], 'color'),
    back: (): Promise<void> => this.leaveFilesPage(SCREEN.backToChat.name),
    close: (): Promise<void> => this.leaveFilesPage(TEXT.closeFile),
    openerFocused: (): Promise<boolean> => this.page.focused([{ testId: 'open-files' }]),
  };

  private async leaveFilesPage(button: string): Promise<void> {
    await this.page.click([this.filesPageRoot(), landmark('button', button)]);
    await eventually(`${button} closes Your files`, () => this.page.visible([this.filesPageRoot()]), (open) => open === false);
  }

  readonly chooser = {
    visible: (): Promise<boolean> => this.page.visible([this.chooserRoot()]),
    dropVisible: (): Promise<boolean> => this.page.visible([this.chooserRoot(), { text: TEXT.dropHere }]),
    text: (): Promise<string> => this.page.text([this.chooserRoot()]),
    chooseCount: (): Promise<number> =>
      this.page.count([this.chooserRoot(), landmark('button', SCREEN.chooseFile.name)]),
    addHeldDisabled: async (): Promise<boolean> =>
      (await this.page.attribute([this.chooserRoot(), landmark('button', SCREEN.addHeldFile.name)], 'disabled')) !== null,
    addHeld: (): Promise<void> => this.page.click([this.chooserRoot(), landmark('button', SCREEN.addHeldFile.name)]),
    chooseAnother: (): Promise<void> => this.page.click([this.chooserRoot(), landmark('button', SCREEN.chooseAnotherFile.name)]),
    checkboxCount: (): Promise<number> => this.page.count([this.chooserRoot(), { role: 'checkbox' }]),
    ticked: async (name: string): Promise<boolean> =>
      (await this.page.attribute([this.chooserRoot(), landmark('checkbox', name)], 'aria-checked')) === 'true',
    tick: (name: string): Promise<void> => this.page.click([this.chooserRoot(), landmark('checkbox', name)]),
    cancel: async (): Promise<void> => {
      await this.page.click([this.chooserRoot(), landmark('button', SCREEN.cancelAdding.name)]);
      await eventually('Cancel closes the chooser', () => this.page.visible([this.chooserRoot()]), (open) => open === false);
    },
    escape: async (): Promise<void> => {
      await this.page.press([landmark('button', SCREEN.addFile.name)], 'Escape');
      await eventually('Escape closes the chooser', () => this.page.visible([this.chooserRoot()]), (open) => open === false);
    },
    buttonBox: (name: string): Promise<Box> =>
      waitBox(this.page, [this.chooserRoot(), landmark('button', name)], name),
    textBox: (phrase: string): Promise<Box> => waitBox(this.page, [this.chooserRoot(), { text: phrase }], phrase),
  };

  readonly usage = {
    barCount: (): Promise<number> => this.withLimits(() => this.page.count([this.usageRoot(), { role: 'img' }])),
    barLabel: (): Promise<string> =>
      this.withLimits(async () => (await this.page.attribute([this.usageRoot(), { role: 'img' }], 'aria-label')) ?? ''),
    text: (): Promise<string> => this.withLimits(() => this.page.text([this.usageRoot()])),
    labelBox: (label: string): Promise<Box> => waitBox(this.page, [this.usageRoot(), { text: label }], label),
    freeShare: async (): Promise<number> => {
      const track = await waitBox(this.page, [this.usageRoot(), { testId: 'bar-free' }], 'the free part of the bar');
      const fill = await this.page.box([this.usageRoot(), { testId: 'bar-free-fill' }]);
      return (fill?.width ?? 0) / track.width;
    },
    partsGap: async (): Promise<number> => {
      const free = await waitBox(this.page, [this.usageRoot(), { testId: 'bar-free' }], 'the free part of the bar');
      const fuel = await waitBox(this.page, [this.usageRoot(), { testId: 'bar-fuel' }], 'the fuel part of the bar');
      return fuel.x - (free.x + free.width);
    },
    inChat: (): Promise<number> => this.page.count([this.chatRoot(), this.usageRoot()]),
    line: (): Promise<string> => readText(this.page, [{ testId: 'usage-line' }]),
    lineCount: (): Promise<number> => this.page.count([{ testId: 'usage-line' }]),
    lineBox: (): Promise<Box> => waitBox(this.page, [{ testId: 'usage-line' }], 'the usage line'),
    fuelBarCount: (): Promise<number> => this.page.count([{ testId: 'fuel-bar' }]),
    fuelBarLabel: async (): Promise<string> => (await this.page.attribute([{ testId: 'fuel-bar' }], 'aria-label')) ?? '',
    limitsLinkBox: (): Promise<Box> => waitBox(this.page, [{ testId: 'open-limits' }], 'Reply limits'),
    useFuel: (): Promise<void> => this.page.click([landmark('button', TEXT.usageLine.useFuel)]),
  };

  readonly fuelNotice = {
    visible: (): Promise<boolean> => this.page.visible([landmark(SCREEN.fuelSwitch.role, SCREEN.fuelSwitch.name)]),
    text: (): Promise<string> => readText(this.page, [landmark(SCREEN.fuelSwitch.role, SCREEN.fuelSwitch.name)]),
    wait: (): Promise<void> => this.closeFuelNotice(TEXT.fuelSwitch.wait),
    go: (): Promise<void> => this.closeFuelNotice(TEXT.fuelSwitch.go),
  };

  private async closeFuelNotice(button: string): Promise<void> {
    const root = landmark(SCREEN.fuelSwitch.role, SCREEN.fuelSwitch.name);
    await this.page.click([root, landmark('button', button)]);
    await eventually(`${button} closes the notice`, () => this.page.visible([root]), (open) => open === false);
  }

  readonly limits = {
    openFromLine: async (): Promise<void> => {
      await this.page.click([{ testId: 'open-limits' }]);
      await eventually('Reply limits opens', () => this.page.visible([this.limitsRoot()]), (open) => open);
    },
    visible: (): Promise<boolean> => this.page.visible([this.limitsRoot()]),
    box: (): Promise<Box> => waitBox(this.page, [this.limitsRoot()], 'Reply limits'),
    text: (): Promise<string> => this.page.text([this.limitsRoot()]),
    back: async (): Promise<void> => {
      await this.page.click([this.limitsRoot(), { testId: 'limits-back' }]);
      await eventually('Reply limits closes', () => this.page.visible([this.limitsRoot()]), (open) => open === false);
    },
  };

  readonly account = {
    open: async (): Promise<void> => {
      const root = (await this.page.visible([this.chatRoot()])) ? this.chatRoot() : this.reviewRoot();
      await this.page.click([root, { testId: 'account-button' }]);
      await eventually('the account menu opens', () => this.page.visible([landmark('dialog', 'Settings')]), (open) => open);
    },
    openHeader: async (): Promise<void> => {
      await this.page.click([{ testId: 'header-account' }]);
      await eventually('the header account menu opens', () => this.page.visible([landmark('dialog', 'Settings')]), (open) => open);
    },
    text: (): Promise<string> => this.page.text([landmark('dialog', 'Settings')]),
    close: async (): Promise<void> => {
      await this.page.click([{ testId: 'account-close' }]);
      await eventually('the account menu closes', () => this.page.visible([landmark('dialog', 'Settings')]), (open) => open === false);
    },
    offersLimits: async (): Promise<boolean> => (await this.page.count([{ testId: 'account-limits' }])) > 0,
    signOut: (): Promise<void> => this.page.click([{ testId: 'sign-out' }]),
  };

  readonly header = {
    visible: (testId: string): Promise<boolean> => this.page.visible([{ testId }]),
    box: (testId: string): Promise<Box> => waitBox(this.page, [{ testId }], testId),
    text: (testId: string): Promise<string> => this.page.text([{ testId }]),
    style: (testId: string, cssName: string): Promise<string> => this.page.style([{ testId }], cssName),
  };

  readonly card = {
    count: (): Promise<number> => this.page.count([{ testId: 'answer-card' }]),
    text: (): Promise<string> => this.page.text([this.firstCard()]),
    choiceBox: (testId: string): Promise<Box> => waitBox(this.page, [this.firstCard(), { testId }], testId),
    tap: (testId: string): Promise<void> => this.page.click([this.firstCard(), { testId }]),
  };

  readonly thinking = {
    visible: (): Promise<boolean> => this.page.visible([{ testId: 'thinking' }]),
    text: (): Promise<string> => readText(this.page, [{ testId: 'thinking' }]),
  };

  readonly status = {
    visible: (): Promise<boolean> => this.page.visible([this.statusRoot()]),
    text: (): Promise<string> => this.page.text([this.statusRoot()]),
    findVolunteer: async (): Promise<void> => {
      await this.page.click([{ testId: 'find-volunteer' }]);
      await eventually('the publish preview opens', () => this.page.visible([{ testId: 'publish-preview' }]), (open) => open);
    },
    previewText: (): Promise<string> => this.page.text([{ testId: 'publish-preview' }]),
    has: (testId: string): Promise<boolean> => this.page.visible([{ testId }]),
    publishBack: async (): Promise<void> => {
      await this.page.click([{ testId: 'publish-back' }]);
      await eventually('Not yet closes the preview', () => this.page.visible([{ testId: 'publish-preview' }]), (open) => open === false);
    },
    publish: async (): Promise<void> => {
      await this.page.click([{ testId: 'publish-confirm' }]);
      await eventually('Publish brief publishes', () => this.page.visible([{ testId: 'published' }]), (open) => open);
    },
    publishRefused: async (): Promise<string> => {
      await this.page.click([{ testId: 'publish-confirm' }]);
      return eventually('the publish refusal shows', () => readText(this.page, [this.statusRoot(), { role: 'alert' }]), (text) => text.length > 0);
    },
    seeBrief: async (): Promise<void> => {
      await this.page.click([{ testId: 'see-brief' }]);
      await eventually('See your brief reopens the brief', () => this.page.visible([{ testId: 'saved-banner' }]), (open) => open);
    },
    bannerText: (): Promise<string> => this.page.text([{ testId: 'saved-banner' }]),
    backToStatus: async (): Promise<void> => {
      await this.page.click([{ testId: 'back-to-status' }]);
      await eventually('Back to project status returns', () => this.page.visible([this.statusRoot()]), (open) => open);
    },
  };

  readonly alert = {
    text: (): Promise<string> => eventually('an alert shows', () => readText(this.page, [{ role: 'alert' }]), (text) => text.length > 0),
    count: (): Promise<number> => this.page.count([{ role: 'alert' }]),
    box: (): Promise<Box> => waitBox(this.page, [{ role: 'alert' }], 'the alert'),
    buttonBox: (name: string): Promise<Box> => waitBox(this.page, [{ role: 'alert' }, landmark('button', name)], name),
    press: (name: string): Promise<void> => this.page.click([{ role: 'alert' }, landmark('button', name)]),
  };

  readonly match = {
    open: async (): Promise<void> => {
      if (!(await this.page.visible([{ testId: 'nav-publish' }]))) await this.page.click([{ testId: 'toggle-navigation' }]);
      await this.page.click([{ testId: 'nav-publish' }]);
      await eventually('Volunteer match opens', () => this.page.visible([{ testId: 'publish-view-scope' }]), (open) => open);
    },
    text: (): Promise<string> => this.page.text([{ role: 'main' }]),
    viewBrief: async (): Promise<void> => {
      await this.page.click([{ testId: 'publish-view-scope' }]);
      await eventually('View your brief opens the review', () => this.page.visible([this.reviewRoot()]), (open) => open);
    },
  };

  readonly phoneReview = {
    jumpText: (): Promise<string> => this.page.text([{ testId: 'open-jump' }]),
    jump: (): Promise<void> => this.page.click([{ testId: 'open-jump' }]),
    openHeadingBox: (): Promise<Box> => waitBox(this.page, [this.openRoot(), { role: 'heading', position: 0 }], 'the open questions heading'),
    toastText: (): Promise<string> => readText(this.page, [{ text: TEXT.review.added(''), exact: false }]),
    undo: (): Promise<void> => this.page.click([landmark('button', TEXT.review.undo)]),
    undoVisible: (): Promise<boolean> => this.page.visible([landmark('button', TEXT.review.undo)]),
  };

  readonly signIn = {
    visible: (): Promise<boolean> => this.page.visible([{ testId: 'signin-form' }]),
  };

  async smallControls(root: LocatorStep[]): Promise<string[]> {
    let last = '';
    let same = 0;
    await eventually('the screen settles', async () => {
      const box = JSON.stringify(await this.page.box(root));
      same = box === last ? same + 1 : 0;
      last = box;
      return same;
    }, (count) => count >= 3);
    const small: string[] = [];
    for (const role of ['button', 'link', 'textbox', 'combobox', 'checkbox']) {
      const count = await this.page.count([...root, { role }]);
      for (let index = 0; index < count; index += 1) {
        const chain = [...root, { role, position: index }];
        const box = await this.page.box(chain);
        if (box === null || box.width <= 1) continue;
        if (box.height < 44 - 0.5) small.push(`${role} "${(await readText(this.page, chain)).trim() || (await this.page.attribute(chain, 'aria-label'))}" is ${box.height} px`);
      }
    }
    return small;
  }

  readonly steps = {
    done: (label: string): Promise<boolean> => this.page.visible([{ role: 'link', name: `${label}, done` }]),
    text: (route: string): Promise<string> => this.page.text([{ testId: `nav-${route}` }]),
  };

  readonly questions = {
    row: async (question: string): Promise<string> => {
      const root = await this.questionsRoot();
      return this.page.text([root, landmark('listitem', question)]);
    },
    answer: async (question: string): Promise<void> => {
      const root = await this.questionsRoot();
      await this.page.click([root, landmark('listitem', question), landmark('button', NAME.answerRow(question))]);
    },
    view: async (question: string): Promise<void> => {
      const root = await this.questionsRoot();
      await this.page.click([root, landmark('listitem', question), landmark('button', NAME.viewRow(question))]);
    },
    viewCount: async (question: string): Promise<number> => {
      const root = await this.questionsRoot();
      return this.page.count([root, landmark('listitem', question), landmark('button', NAME.viewRow(question))]);
    },
    close: async (): Promise<void> => {
      if (this.viewport === 'desktop') return;
      const dialog = landmark(SCREEN.questionsFull.role, SCREEN.questionsFull.name);
      if (!(await this.page.visible([dialog]))) return;
      await this.page.click([dialog, landmark('button', SCREEN.backToChat.name)]);
      await eventually('the questions dialog closes', () => this.page.visible([dialog]), (open) => open === false);
    },
  };

  readonly brief = {
    open: async (): Promise<void> => {
      await this.page.click([this.briefOpener()]);
      const root = this.briefRoot();
      await eventually('the live brief opens', () => this.page.visible([root]), (open) => open);
    },
    text: (): Promise<string> => this.page.text([this.briefRoot()]),
    hasEdit: (title: string): Promise<boolean> =>
      this.page.visible([this.briefRoot(), landmark('button', NAME.editSection(title))]),
    edit: (title: string): Promise<void> =>
      this.page.click([this.briefRoot(), landmark('button', NAME.editSection(title))]),
    fill: (title: string, text: string): Promise<void> => this.page.fill([this.briefRoot(), landmark('textbox', title)], text),
    save: (): Promise<void> => this.page.click([this.briefRoot(), landmark('button', TEXT.review.save)]),
    back: async (): Promise<void> => {
      await this.page.click([this.briefRoot(), landmark('button', SCREEN.backToChat.name)]);
      await eventually('the live brief closes', () => this.page.visible([this.briefRoot()]), (open) => open === false);
    },
    box: (): Promise<Box> => waitBox(this.page, [this.briefRoot()], 'the live brief'),
    openVisible: (): Promise<boolean> => this.page.visible([this.briefRoot()]),
    openerFocused: (): Promise<boolean> => this.page.focused([this.briefOpener()]),
  };

  readonly ready = {
    visible: (): Promise<boolean> =>
      this.page.visible([landmark(SCREEN.readyInvite.role, SCREEN.readyInvite.name)]),
    text: (): Promise<string> => this.page.text([landmark(SCREEN.readyInvite.role, SCREEN.readyInvite.name)]),
  };

  readonly progress = {
    finishBox: (): Promise<Box> => waitBox(this.page, [this.reviewOpener()], SCREEN.finish.name),
    text: (): Promise<string> => this.page.text([landmark(SCREEN.progress.role, SCREEN.progress.name)]),
  };

  readonly review = {
    readyVisible: (): Promise<boolean> => this.page.visible([this.reviewRoot()]),
    ready: (): Promise<boolean> =>
      eventually('the review page is open', () => this.page.visible([this.reviewRoot()]), (open) => open),
    tapOpener: (): Promise<void> => this.page.click([this.reviewOpener()]),
    text: (): Promise<string> => this.page.text([this.reviewRoot()]),
    title: (): Promise<string> => this.page.text([this.reviewRoot(), { testId: 'review-title' }]),
    landmark: (): Promise<string | null> => this.page.attribute([this.reviewRoot()], 'aria-label'),
    openText: (): Promise<string> => readText(this.page, [this.openRoot()]),
    openItem: (title: string): Promise<string> => readText(this.page, [this.openRoot(), landmark('listitem', title)]),
    sectionText: (title: string): Promise<string> => readText(this.page, [this.sectionRoot(title)]),
    hasEdit: (title: string): Promise<boolean> =>
      this.page.visible([this.sectionRoot(title), landmark('button', NAME.editSection(title))]),
    openBox: (): Promise<Box> => waitBox(this.page, [this.openRoot()], SCREEN.reviewOpen.name),
    sectionBox: (title: string): Promise<Box> => waitBox(this.page, [this.sectionRoot(title)], title),
    useSuggestion: (title: string): Promise<void> =>
      this.page.click([this.openRoot(), landmark('listitem', title), landmark('button', NAME.useSuggestion)]),
    removeLabel: (label: string): Promise<void> => this.page.click([landmark('button', TEXT.review.removeLabel(label))]),
    answerInChat: (title: string): Promise<void> =>
      this.page.click([this.openRoot(), landmark('listitem', title), landmark('button', NAME.answerInChat)]),
    edit: async (title: string): Promise<void> => {
      await this.page.click([this.sectionRoot(title), landmark('button', NAME.editSection(title))]);
      await eventually(
        `the edit box for ${title} is open`,
        () => this.page.visible([this.sectionRoot(title), landmark('textbox', title)]),
        (open) => open,
      );
    },
    fill: (title: string, text: string): Promise<void> =>
      this.page.fill([this.sectionRoot(title), landmark('textbox', title)], text),
    save: (title: string): Promise<void> =>
      this.page.click([this.sectionRoot(title), landmark('button', TEXT.review.save)]),
    tick: async (name: string): Promise<void> => {
      const box = this.check(name);
      if ((await this.page.attribute(box, 'aria-checked')) !== 'true') await this.page.click(box);
      await eventually(`${name} is ticked`, () => this.page.attribute(box, 'aria-checked'), (value) => value === 'true');
    },
    ticked: async (name: string): Promise<boolean> => (await this.page.attribute(this.check(name), 'aria-checked')) === 'true',
    finishDisabled: async (): Promise<boolean> =>
      (await this.page.attribute([this.confirmRoot(), landmark('button', SCREEN.finish.name)], 'aria-disabled')) === 'true',
    finish: async (): Promise<void> => {
      await this.page.click([this.confirmRoot(), landmark('button', SCREEN.finish.name)]);
      await eventually(
        'Finish Discovery confirms the document',
        () => readText(this.page, [this.reviewRoot()]),
        (text) => text.includes('Planning chat finished'),
      );
    },
    backVisible: (): Promise<boolean> => this.page.visible([landmark('button', SCREEN.reviewBack.name)]),
    back: async (): Promise<void> => {
      await this.page.click([landmark('button', SCREEN.reviewBack.name)]);
      await eventually(
        'Back to the chat shows the conversation',
        () => this.page.visible([landmark(SCREEN.conversation.role, SCREEN.conversation.name)]),
        (open) => open,
      );
    },
    open: async (): Promise<void> => {
      await this.page.click([this.reviewOpener()]);
      await eventually('Finish Discovery opens the review', () => this.page.visible([this.reviewRoot()]), (open) => open);
    },
    jumpVisible: (): Promise<boolean> => this.page.visible([landmark('button', TEXT.review.goToFinish)]),
    scrollAreaBox: (): Promise<Box> => waitBox(this.page, [this.reviewRoot(), { testId: 'review-scroll' }], 'the scroll area of the review'),
    goToFinish: async (): Promise<void> => {
      await this.page.click([landmark('button', TEXT.review.goToFinish)]);
      await eventually(
        'the jump bar hides when the confirm card is in view',
        () => this.page.visible([landmark('button', TEXT.review.goToFinish)]),
        (open) => open === false,
      );
    },
    buttonCount: (fragment: string): Promise<number> => this.page.count([{ role: 'button', name: fragment, exact: false }]),
    backBox: (): Promise<Box> => this.fitBox([landmark('button', SCREEN.reviewBack.name)], SCREEN.reviewBack.name),
    suggestionBox: (): Promise<Box> =>
      this.fitBox([this.openRoot(), landmark('button', NAME.useSuggestion, 0)], NAME.useSuggestion),
    answerBox: (): Promise<Box> =>
      this.fitBox([this.openRoot(), landmark('button', NAME.answerInChat, 0)], NAME.answerInChat),
    jumpBox: (): Promise<Box> => this.fitBox([landmark('button', TEXT.review.goToFinish)], TEXT.review.goToFinish),
    finishBox: (): Promise<Box> =>
      this.fitBox([this.confirmRoot(), landmark('button', SCREEN.finish.name)], SCREEN.finish.name),
    checkBox: (name: string): Promise<Box> => this.fitBox(this.check(name), name),
    editBox: (title: string): Promise<Box> => this.fitBox([this.sectionRoot(title), landmark('textbox', title)], title),
    saveBox: (title: string): Promise<Box> =>
      this.fitBox([this.sectionRoot(title), landmark('button', TEXT.review.save)], TEXT.review.save),
    cancelBox: (title: string): Promise<Box> =>
      this.fitBox([this.sectionRoot(title), landmark('button', TEXT.review.cancel)], TEXT.review.cancel),
  };

  text(): Promise<string> {
    return this.page.text([this.chatRoot()]);
  }

  async resize(viewport: Viewport): Promise<void> {
    await this.page.resize(viewport);
    await eventually(`the ${viewport} layout shows`, () => this.page.count([{ testId: 'open-brief' }]), (shown) => (shown > 0) === (viewport === 'phone'));
  }

  reload(): Promise<void> {
    return this.page.reload();
  }

  reloadAndLoadState(): Promise<void> {
    return this.page.reload({ path: '/functions/v1/discovery-conversation', responses: 2 });
  }

  browserBack(): Promise<void> {
    return this.page.back();
  }

  url(): Promise<string> {
    return this.page.url();
  }

  async nextUtcDay(): Promise<void> {
    await this.page.installClock();
    const now = Date.now();
    await this.page.fastForward(Math.ceil((now + 1) / 86_400_000) * 86_400_000 - now + 60_000);
  }

  readonly frozen = {
    ready: (): Promise<boolean> => eventually('the closed planning chat shows', () => this.page.visible([landmark(SCREEN.closed.role, SCREEN.closed.name)]), (open) => open, 20_000),
    text: (): Promise<string> => this.page.text([this.chatRoot()]),
    notice: (): Promise<string> => this.page.text([landmark(SCREEN.closed.role, SCREEN.closed.name)]),
    noticeBox: (): Promise<Box> => waitBox(this.page, [landmark(SCREEN.closed.role, SCREEN.closed.name)], SCREEN.closed.name),
    controls: async (): Promise<string[]> => {
      const found: string[] = [];
      for (const role of ['button', 'textbox', 'checkbox']) {
        const count = await this.page.count([this.chatRoot(), { role }]);
        for (let index = 0; index < count; index += 1) {
          found.push((await this.page.attribute([this.chatRoot(), { role, position: index }], 'data-testid')) ?? role);
        }
      }
      return found;
    },
    small: (): Promise<string[]> => this.smallControls([this.chatRoot()]),
    openPlan: (): Promise<void> => this.page.click([landmark('button', TEXT.closed.openPlan)]),
  };

  readonly document = {
    text: (): Promise<string> =>
      eventually(
        'the Discovery document',
        () => readText(this.page, [this.documentRoot()]),
        (text) => text.trim().length > 0,
      ),
    box: (): Promise<Box> => waitBox(this.page, [this.documentRoot()], SCREEN.document.name),
  };

  async sendBox(): Promise<Box> {
    return waitBox(this.page, [landmark(SCREEN.composer.role, SCREEN.composer.name), landmark('button', TEXT.send)], TEXT.send);
  }

  filePanel(name: string) {
    const root = this.viewport === 'desktop' ? landmark('region', name) : landmark('dialog', name);
    const button = (label: string): LocatorStep[] => [root, landmark('button', label)];
    return {
      visible: (): Promise<boolean> => this.page.visible([root]),
      text: (): Promise<string> => this.page.text([root]),
      answerCount: (): Promise<number> => this.page.count([root, { role: 'textbox' as const }]),
      sendCount: (): Promise<number> => this.page.count(button(TEXT.send)),
      remove: async (): Promise<void> => {
        await this.page.click(button(TEXT.removeFile));
        await this.page.click(button(TEXT.removeYes));
        await eventually('removing the file closes its panel', () => this.page.visible([root]), (open) => open === false, 15_000);
      },
      closeBox: (): Promise<Box> => waitBox(this.page, button(TEXT.closeFile), TEXT.closeFile),
      textBox: (phrase: string, exact = true): Promise<Box> =>
        waitBox(this.page, [root, { text: phrase, exact }], phrase),
      close: async (): Promise<void> => {
        await this.page.click(button(TEXT.closeFile));
        await eventually('the file panel closes', () => this.page.visible([root]), (open) => open === false);
      },
      escape: async (): Promise<void> => {
        await this.page.press(button(TEXT.closeFile), 'Escape');
        await eventually('Escape closes the file panel', () => this.page.visible([root]), (open) => open === false);
      },
    };
  }

  firstReplyBox(): Promise<Box> {
    return waitBox(
      this.page,
      [landmark(SCREEN.conversation.role, SCREEN.conversation.name), landmark('article', NAME.aiReply, 0)],
      'the first AI message',
    );
  }

  introBox(): Promise<Box> {
    return waitBox(
      this.page,
      [landmark(SCREEN.conversation.role, SCREEN.conversation.name), { testId: 'intro' }],
      'the intro line',
    );
  }

  chatText(): Promise<string> {
    return this.page.text([this.chatRoot()]);
  }

  conversationBox(): Promise<Box> {
    return waitBox(
      this.page,
      [landmark(SCREEN.conversation.role, SCREEN.conversation.name)],
      SCREEN.conversation.name,
    );
  }

  private async withLimits<T>(read: () => Promise<T>): Promise<T> {
    if (await this.page.visible([this.usageRoot()])) return read();
    await this.limits.openFromLine();
    try {
      return await read();
    } finally {
      await this.limits.back();
    }
  }

  private fileReportRoot(name: string): LocatorStep[] {
    return [landmark(SCREEN.conversation.role, SCREEN.conversation.name), landmark('article', NAME.fileReport(name))];
  }

  private firstCard(): LocatorStep {
    return { testId: 'answer-card', position: 0 };
  }

  private statusRoot(): LocatorStep {
    return landmark(SCREEN.status.role, SCREEN.status.name);
  }

  chatRoot(): LocatorStep {
    return landmark(SCREEN.chat.role, SCREEN.chat.name);
  }

  private limitsRoot(): LocatorStep {
    return this.viewport === 'desktop'
      ? landmark(SCREEN.limits.role, SCREEN.limits.name)
      : landmark(SCREEN.limitsFull.role, SCREEN.limitsFull.name);
  }

  private briefOpener(): LocatorStep {
    return this.viewport === 'desktop' ? landmark('button', SCREEN.openBrief.name) : { testId: 'open-brief' };
  }

  private reviewOpener(): LocatorStep {
    return this.viewport === 'desktop' ? landmark('button', SCREEN.finish.name) : { testId: 'header-review' };
  }

  private filesRoot(): LocatorStep {
    return landmark(SCREEN.files.role, SCREEN.files.name);
  }

  private filesPageRoot(): LocatorStep {
    return landmark(SCREEN.filesFull.role, SCREEN.filesFull.name);
  }

  private chooserRoot(): LocatorStep {
    return landmark(SCREEN.chooser.role, SCREEN.chooser.name);
  }

  private usageRoot(): LocatorStep {
    return landmark(SCREEN.usage.role, SCREEN.usage.name);
  }

  private briefRoot(): LocatorStep {
    return this.viewport === 'desktop'
      ? landmark(SCREEN.briefSide.role, SCREEN.briefSide.name)
      : landmark(SCREEN.briefFull.role, SCREEN.briefFull.name);
  }

  private async fitBox(chain: LocatorStep[], what: string): Promise<Box> {
    await this.page.scrollIntoView(chain);
    return waitBox(this.page, chain, what);
  }

  private check(name: string): LocatorStep[] {
    return [this.confirmRoot(), landmark('checkbox', name)];
  }

  private reviewRoot(): LocatorStep {
    return { testId: 'review' };
  }

  private openRoot(): LocatorStep {
    return landmark(SCREEN.reviewOpen.role, SCREEN.reviewOpen.name);
  }

  private confirmRoot(): LocatorStep {
    return landmark(SCREEN.confirmation.role, SCREEN.confirmation.name);
  }

  private sectionRoot(title: string): LocatorStep {
    return landmark('region', title);
  }

  private documentRoot(): LocatorStep {
    return landmark(SCREEN.document.role, SCREEN.document.name);
  }

  private async questionsRoot(): Promise<LocatorStep> {
    if (this.viewport === 'desktop') return landmark(SCREEN.questions.role, SCREEN.questions.name);
    const dialog = landmark(SCREEN.questionsFull.role, SCREEN.questionsFull.name);
    if (await this.page.visible([dialog])) return dialog;
    await this.page.click([{ role: 'button', name: 'Questions', exact: false }]);
    await eventually('the questions dialog opens', () => this.page.visible([dialog]), (open) => open);
    return dialog;
  }

  private messageText(name: string): Promise<string> {
    const article = [
      landmark(SCREEN.conversation.role, SCREEN.conversation.name),
      landmark('article', name, 'last'),
    ];
    return eventually(`the message named ${name}`, () => readText(this.page, article), (text) => text.trim().length > 0);
  }
}

export function discoveryScreens() {
  const stack = TIER === 'integration' ? stackFromEnv() : null;
  const driver = useScreenDriver({ viteConfig: 'design/astra/vite.config.ts', enabled: TIER === 'loop' || TIER === 'integration',
    ...(stack ? { appEnv: { VITE_SUPABASE_URL: stack.apiUrl, VITE_SUPABASE_PUBLISHABLE_KEY: stack.anonKey } } : {}) });

  return async function withDiscovery(
    ctx: { open(): Promise<{ w: { email(name: string): string }; sut: DiscoverySut }> },
    given: ScreenGiven,
    body: (screen: DiscoveryPage) => Promise<void>,
  ): Promise<void> {
    if (TIER !== 'loop' && TIER !== 'integration') throw new CapabilityPending([AWAITED.discoverySurface]);
    const { w, sut } = await ctx.open();
    const seed = stack ? await seedDiscoveryScreen(sut, w.email('screen'), given.scenario, { email: w.email('screen-admin'), vetted: given.vetted === true }, given.storedOpening === true) : null;
    const start = GIVEN[given.scenario].start === 'review' ? 'review' : 'chat';
    const route = start === 'review' ? 'discovery-review' : 'discovery';
    const opened = await driver.open({
      viewport: given.viewport,
      colorScheme: given.colorScheme,
      probeName: MODEL_CALL_PROBE,
      url: (base) => seed ? `${base}/discovery/${seed.scope.organizationId}/${seed.projectId}${start === 'review' ? '#review' : ''}` : shellUrl(base, given.scenario, route, given.pace ?? 'test'),
      ...(seed ? { storageState: (base: string) => ({ cookies: [] as never[], origins: [{ origin: base, localStorage: [{ name: `sb-${new URL(stack!.apiUrl).hostname.split('.')[0]}-auth-token`, value: JSON.stringify(seed.authSession) }] }] }) } : {}),
    });
    try {
      if (seed) {
        await eventually('the real Discovery brief loads', async () => {
          const state = await seed.read();
          if (state.brief === null) {
            const alert = await readText(opened.page, [{ role: 'alert' }]);
            if (alert) throw new Error(`The real opening failed: ${alert}`);
          }
          return state;
        }, (state) => state.brief !== null, 180_000);
        const ready = start === 'review' ? { testId: 'review' } : landmark(SCREEN.progress.role, SCREEN.progress.name);
        await eventually('the real Discovery screen renders', () => opened.page.visible([ready]), (visible) => visible, 30_000);
      }
      await body(new DiscoveryPage(seed ? { ...opened.page, modelCalls: seed.modelCalls } : opened.page, given.viewport, seed ?? undefined));
    } finally {
      await opened.close();
      await seed?.sql.close();
    }
  };
}
