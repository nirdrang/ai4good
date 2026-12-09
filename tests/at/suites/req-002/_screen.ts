import { crc32, deflateSync } from "node:zlib";
import { expect } from "vitest";
import {
  eventually,
  shellUrl,
  useScreenDriver,
  VIEWPORT_SIZE,
  type LocatorStep,
  type ScreenFile,
  type ScreenPage,
  type Viewport,
} from "../../harness/screen.ts";
import type { OrgHomeScenario } from "../../../../design/astra/src/org-home-givens.ts";
import { testIds, type TestId } from "../../../../src/components/org-home/testids.ts";
import { AtPending, TIER, type AtContext } from "./_bind.ts";

export const DRAFT_TITLE = "Food donation log";

export { testIds };

export const TOUCH = 44;

const PNG =
  "iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAYAAACp8Z5+AAAAJElEQVR4AYTIMQ0AAAwCwQYRVVJL9S8BVsLCJ78c9o8+JuogAAAA//+1mPAfAAAABklEQVQDAIxXBsHCJw94AAAAAElFTkSuQmCC";
const JPEG =
  "/9j/4AAQSkZJRgABAQAAAQABAAD/4gHYSUNDX1BST0ZJTEUAAQEAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADb/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAEAAQDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAf/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAABAb/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCaABJZ/9k=";
const WEBP =
  "UklGRhYCAABXRUJQVlA4WAoAAAAgAAAAAwAAAwAASUNDUMgBAAAAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADZWUDggKAAAAHABAJ0BKgQABAABQCYloAJ0AUAAAP70iIZZnCvZf/yDH+hr/BXdgAA=";

function pngChunk(type: string, data: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const check = Buffer.alloc(4);
  check.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, check]);
}

function largePng(width: number, height: number): string {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 2;
  const row = Buffer.alloc(1 + width * 3, 0x2a);
  row[0] = 0;
  const pixels = Buffer.concat(Array.from({ length: height }, () => row));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", header),
    pngChunk("IDAT", deflateSync(pixels, { level: 0 })),
    pngChunk("IEND", Buffer.alloc(0)),
  ]).toString("base64");
}

export const LOGO_STORED_MAX_BYTES = 2 * 1024 * 1024;

export const IMAGES = {
  png: { name: "harbor-logo.png", mimeType: "image/png", base64: PNG },
  jpeg: { name: "harbor-logo.jpg", mimeType: "image/jpeg", base64: JPEG },
  webp: { name: "harbor-logo.webp", mimeType: "image/webp", base64: WEBP },
  large: { name: "harbor-poster.png", mimeType: "image/png", base64: largePng(1400, 700) },
  gif: { name: "harbor-logo.gif", mimeType: "image/gif", base64: PNG },
  gifNamedPng: {
    name: "harbor-logo.png",
    mimeType: "image/png",
    base64: "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",
  },
  notAPicture: {
    name: "harbor-logo.png",
    mimeType: "image/png",
    base64: Buffer.from("this text is not a picture").toString("base64"),
  },
} as const satisfies Record<string, ScreenFile>;

export function wiringPending(atId: string): () => Promise<void> {
  return async () => {
    throw new AtPending(
      atId,
      "sut-missing",
      "The organisation profile route and its edge functions ship at screen wiring.",
    );
  };
}

export function id(testId: TestId, extra: Omit<LocatorStep, "testId"> = {}): LocatorStep[] {
  return [{ testId, ...extra }];
}

export function inCard(title: string, testId: TestId): LocatorStep[] {
  const card = title === DRAFT_TITLE ? testIds.projectDraftCard : testIds.projectCard;
  return [{ testId: card, text: title }, { testId }];
}

export class OrgHomePage {
  constructor(
    readonly page: ScreenPage,
    readonly viewport: Viewport,
  ) {}

  get phone(): boolean {
    return this.viewport !== "desktop";
  }

  get width(): number {
    return VIEWPORT_SIZE[this.viewport].width;
  }

  shows(chain: LocatorStep[], what: string, timeoutMs = 5_000): Promise<number> {
    return eventually(
      what,
      () => this.page.count(chain),
      (count) => count > 0,
      timeoutMs,
    );
  }

  gone(chain: LocatorStep[], what: string, timeoutMs = 5_000): Promise<number> {
    return eventually(
      what,
      () => this.page.count(chain),
      (count) => count === 0,
      timeoutMs,
    );
  }

  isFocused(chain: LocatorStep[], what: string): Promise<boolean> {
    return eventually(
      what,
      () => this.page.focused(chain),
      (focused) => focused,
    );
  }

  async ready(): Promise<void> {
    await eventually(
      "the screen finished loading",
      async () =>
        (await this.page.count(id(testIds.orgProfileForm))) +
        (await this.page.count(id(testIds.homeHeading))) +
        (await this.page.count(id(testIds.signedOutSignIn))),
      (count) => count > 0,
      10_000,
    );
  }

  async chooseCountry(country: string): Promise<void> {
    const select = id(testIds.orgCountry);
    for (const letter of country) await this.page.press(select, letter === " " ? "Space" : letter);
    expect(await this.page.value(select), `the country list chose ${country}`).toBe(country);
  }

  async fillProfile(fields: {
    name?: string;
    mission?: string;
    country?: string;
    website?: string;
  }): Promise<void> {
    if (fields.name !== undefined) await this.page.fill(id(testIds.orgName), fields.name);
    if (fields.mission !== undefined) await this.page.fill(id(testIds.orgMission), fields.mission);
    if (fields.country !== undefined) await this.chooseCountry(fields.country);
    if (fields.website !== undefined) await this.page.fill(id(testIds.orgWebsite), fields.website);
  }

  async save(): Promise<void> {
    await this.page.click(id(testIds.orgProfileSave));
  }

  async saveAndLand(landing: TestId): Promise<void> {
    await this.save();
    await this.shows(id(landing), `the save lands on ${landing}`, 8_000);
  }

  async openOrgDetails(): Promise<void> {
    if (!this.phone) return;
    const open = await this.page.attribute(id(testIds.orgDetails), "open");
    if (open === null)
      await this.page.click([{ testId: testIds.orgDetails }, { text: "Organisation profile" }]);
  }

  async orgCardText(): Promise<string> {
    await this.openOrgDetails();
    return this.page.text(id(testIds.orgCard));
  }

  async openEdit(): Promise<void> {
    await this.openOrgDetails();
    await this.page.click(id(testIds.orgEdit));
    await this.shows(id(testIds.orgProfileForm), "the edit form opens");
  }

  async openAccount(): Promise<void> {
    await this.page.click(id(testIds.accountButton));
    await this.shows(id(testIds.accountDialog), "the Account dialog opens");
  }

  async withinWidth(chain: LocatorStep[], what: string): Promise<void> {
    const box = await this.page.box(chain);
    if (!box) return;
    expect(box.x, `${what} starts on the screen`).toBeGreaterThanOrEqual(-0.5);
    expect(box.x + box.width, `${what} ends inside ${this.width} px`).toBeLessThanOrEqual(
      this.width + 0.5,
    );
  }

  async everyRole(
    role: string,
    check: (chain: LocatorStep[], index: number) => Promise<void>,
  ): Promise<number> {
    const all: LocatorStep[] = [{ role }];
    const total = await this.page.count(all);
    for (let index = 0; index < total; index += 1) await check([{ role, position: index }], index);
    return total;
  }
}

type Given = { scenario: OrgHomeScenario; viewport: Viewport };

function useOrgHomeScreens() {
  const driver = useScreenDriver({
    viteConfig: "design/astra/vite.config.ts",
    enabled: TIER === "loop",
  });
  return async function withOrgHome(
    ctx: AtContext,
    given: Given,
    body: (screen: OrgHomePage) => Promise<void>,
  ) {
    await ctx.open();
    const opened = await driver.open({
      viewport: given.viewport,
      url: (base) => shellUrl(base, given.scenario, "org-home"),
    });
    try {
      const screen = new OrgHomePage(opened.page, given.viewport);
      await screen.ready();
      await body(screen);
    } finally {
      await opened.close();
    }
  };
}

export const orgHomeScreens = useOrgHomeScreens;
