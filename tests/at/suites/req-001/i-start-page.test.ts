import { expect } from 'vitest';
import { stackFromEnv } from '../../harness/live-stack.ts';
import { eventually, useScreenDriver, VIEWPORT_SIZE, type ScreenPage } from '../../harness/screen.ts';
import { atTest, TIER } from './_bind.ts';

const stack = TIER === 'integration' ? stackFromEnv() : null;
const driver = useScreenDriver({
  viteConfig: 'design/astra/vite.config.ts',
  enabled: true,
  appEnv: stack
    ? { VITE_SUPABASE_URL: stack.apiUrl, VITE_SUPABASE_PUBLISHABLE_KEY: stack.anonKey }
    : { VITE_SUPABASE_URL: 'http://127.0.0.1:9', VITE_SUPABASE_PUBLISHABLE_KEY: 'loop-tier-no-backend' },
});

const HEADING = 'Software for nonprofits, built by volunteer developers';
const STEPS = ['Describe what you need', 'A volunteer builds it', 'The app is yours'];

async function shows(page: ScreenPage, testId: string): Promise<void> {
  await eventually(`${testId} shows`, () => page.visible([{ testId }]), (visible) => visible, 15_000);
}

async function chosen(page: ScreenPage, testId: string): Promise<boolean> {
  return (await page.attribute([{ testId }, { role: 'radio' }], 'aria-checked')) === 'true';
}

async function signUpOpens(page: ScreenPage, as: 'ngo' | 'volunteer'): Promise<void> {
  await page.click([{ testId: `start-signup-${as}` }]);
  await shows(page, 'signup-form');
  const url = new URL(await page.url());
  expect(url.pathname).toBe('/sign-in');
  expect(url.searchParams.get('step')).toBe('sign-up');
  await eventually(`type-${as} is chosen`, () => chosen(page, `type-${as}`), (value) => value);
  expect(await chosen(page, as === 'ngo' ? 'type-volunteer' : 'type-ngo')).toBe(false);
}

atTest(
  'AT-001.52',
  'the start page says what ai4good does and opens sign-up with the account type chosen',
  { surface: 'ui', timeoutMs: { loop: 120_000, integration: 120_000 } },
  async (ctx) => {
    await ctx.open();
    for (const viewport of ['phone', 'desktop'] as const) {
      const visit = async (body: (page: ScreenPage) => Promise<void>) => {
        const tab = await driver.open({ viewport, url: (base) => `${base}/` });
        try {
          await body(tab.page);
        } finally {
          await tab.close();
        }
      };

      await visit(async (page) => {
        await eventually('the heading shows', () => page.count([{ role: 'heading', name: HEADING, exact: true }]), (count) => count === 1, 15_000);
        const steps = await page.text([{ testId: 'start-steps' }]);
        for (const step of STEPS) expect(steps).toContain(step);
        expect(await page.count([{ testId: 'start-steps' }, { role: 'listitem' }])).toBe(3);

        for (const role of ['button', 'link']) {
          const total = await page.count([{ role }]);
          for (let index = 0; index < total; index += 1) {
            const box = await page.box([{ role, position: index }]);
            if (box) expect(box.height, `${viewport} ${role} ${index} is at least 44 px high`).toBeGreaterThanOrEqual(44);
          }
        }
        const scrolled = await page.scrollPage(1000, 0);
        expect(scrolled.scrollX, `${viewport} does not scroll sideways`).toBe(0);
        expect(scrolled.scrollWidth).toBeLessThanOrEqual(VIEWPORT_SIZE[viewport].width);

        await signUpOpens(page, 'ngo');
        await shows(page, 'ngo-privacy-note');
      });

      await visit(async (page) => {
        await signUpOpens(page, 'volunteer');
        await shows(page, 'volunteer-github-note');
        await page.click([{ testId: 'type-ngo' }]);
        await eventually('the type can still change', () => chosen(page, 'type-ngo'), (value) => value);
        expect(await page.count([{ testId: 'volunteer-github-note' }])).toBe(0);
      });

      if (viewport === 'phone') {
        const tab = await driver.open({ viewport, url: (base) => `${base}/sign-in?step=sign-up&as=admin` });
        try {
          await shows(tab.page, 'signup-form');
          expect(await chosen(tab.page, 'type-ngo')).toBe(false);
          expect(await chosen(tab.page, 'type-volunteer')).toBe(false);
          await tab.page.click([{ testId: 'signup-submit' }]);
          await eventually(
            'the type picker is marked invalid',
            () => tab.page.attribute([{ testId: 'type-ngo' }, { role: 'radio' }], 'aria-invalid'),
            (value) => value === 'true',
          );
        } finally {
          await tab.close();
        }
      }

      for (const testId of ['start-sign-in', 'start-sign-in-bottom']) {
        await visit(async (page) => {
          await page.click([{ testId }]);
          await shows(page, 'signin-form');
          expect(new URL(await page.url()).pathname).toBe('/sign-in');
        });
      }
    }
  },
);
