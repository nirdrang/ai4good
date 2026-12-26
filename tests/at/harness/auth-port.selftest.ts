import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { authPort, type RealAuthPort } from "../../../src/lib/auth-port.ts";
import { fixtureGithubIdFor } from "./github-fixture.ts";
import {
  followLink,
  sqlClient,
  stackFromEnv,
  STACK_ENV,
  verifyLinksFor,
  type Stack,
} from "./live-stack.ts";

const live = Boolean(process.env[STACK_ENV.dbUrl]) && "Bun" in globalThis;
const REDIRECT = "http://127.0.0.1:8080/sign-in";
const PASSWORD = "correct horse battery staple";
const NEW_PASSWORD = "a different passphrase 42";

type Sql = ReturnType<typeof sqlClient>;

function openPort(stack: Stack): RealAuthPort {
  const client = createClient(stack.apiUrl, stack.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return authPort(client, { redirectTo: REDIRECT });
}

function emailFor(slug: string): string {
  return `auth-port-${slug}-${crypto.randomUUID().slice(0, 8)}@example.org`;
}

async function openLink(stack: Stack, email: string, kind: "signup" | "recovery"): Promise<string> {
  const [link] = await verifyLinksFor(stack, email, kind);
  expect(link, `a ${kind} mail reached ${email}`).toBeTruthy();
  const opened = await followLink(link);
  expect(opened.status).toBeGreaterThanOrEqual(300);
  expect(opened.location.startsWith(REDIRECT), "the link returns to the app").toBe(true);
  return opened.location;
}

async function signedUp(
  port: RealAuthPort,
  type: "ngo" | "volunteer",
  email: string,
): Promise<void> {
  expect(await port.signUp({ type, email, password: PASSWORD })).toEqual({
    ok: true,
    value: { kind: "awaiting-confirmation", email, type },
  });
}

async function confirmedSignUp(
  stack: Stack,
  type: "ngo" | "volunteer",
  email: string,
): Promise<RealAuthPort> {
  const port = openPort(stack);
  await signedUp(port, type, email);
  await openLink(stack, email, "signup");
  return port;
}

async function linkGithub(sql: Sql, email: string, handle: string): Promise<void> {
  await sql`
    insert into auth.identities (id, provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    select gen_random_uuid(), ${fixtureGithubIdFor(handle)}, u.id,
           ${JSON.stringify({ sub: fixtureGithubIdFor(handle), user_name: handle, provider_id: fixtureGithubIdFor(handle) })}::text::jsonb,
           'github', now(), now(), now()
      from auth.users u where u.email = ${email}`;
}

describe.skipIf(!live)("the real AuthPort on the local stack", () => {
  let stack: Stack;
  let sql: Sql;

  beforeAll(() => {
    stack = stackFromEnv();
    sql = sqlClient(stack);
  });

  afterAll(async () => {
    await sql?.close();
  });

  it("signs up by email, waits before a second mail, confirms, and finishes as an NGO", async () => {
    const email = emailFor("ngo");
    const port = openPort(stack);
    await signedUp(port, "ngo", email);

    for (const again of [
      await port.signUp({ type: "ngo", email, password: PASSWORD }),
      await port.resendConfirmation(email),
    ]) {
      expect(again.ok).toBe(false);
      if (again.ok) return;
      expect(again.refusal.kind).toBe("too-soon");
      if (again.refusal.kind !== "too-soon") return;
      expect(again.refusal.retryInSeconds).toBeGreaterThan(40);
      expect(again.refusal.retryInSeconds).toBeLessThanOrEqual(60);
    }

    await openLink(stack, email, "signup");
    expect(
      await openPort(stack).signUp({ type: "volunteer", email, password: PASSWORD }),
      "a sign-up for a confirmed email answers as for a new one",
    ).toEqual({ ok: true, value: { kind: "awaiting-confirmation", email, type: "volunteer" } });

    expect(await port.signIn({ email, password: "not the password" })).toEqual({
      ok: false,
      refusal: { kind: "wrong-credentials" },
    });

    const signedIn = await port.signIn({ email, password: PASSWORD });
    expect(signedIn).toMatchObject({
      ok: true,
      value: { kind: "unfinished", account: { email, type: "ngo", via: "email", who: null } },
    });

    const finished = await port.finishNgo({
      orgName: "Harbor Kitchen",
      fullName: "Dana Okonkwo",
      title: "Director",
      authority: true,
      terms: true,
    });
    expect(finished).toMatchObject({
      ok: true,
      value: {
        kind: "signed-in",
        justFinished: true,
        account: {
          type: "ngo",
          name: "Dana Okonkwo",
          who: `Dana Okonkwo · Harbor Kitchen (${email})`,
        },
      },
    });
    expect((await port.status())?.organizationId).toMatch(/^[0-9a-f-]{36}$/);
    expect(await port.session()).toMatchObject({ kind: "signed-in", justFinished: false });

    const [row] = (await sql`
      select a.signer_title, a.authority_attestation from public.acknowledgments a
        join auth.users u on u.id = a.account_id where u.email = ${email}`) as {
      signer_title: string;
      authority_attestation: string;
    }[];
    expect(row.signer_title).toBe("Director");
    expect(row.authority_attestation).toMatch(/authority/);

    expect(await port.signOut()).toEqual({ ok: true, value: undefined });
    expect(await port.session()).toEqual({ kind: "signed-out" });
  });

  it("refuses a sign-in before the email is confirmed", async () => {
    const email = emailFor("unconfirmed");
    const port = openPort(stack);
    await port.signUp({ type: "ngo", email, password: PASSWORD });
    expect(await port.signIn({ email, password: PASSWORD })).toEqual({
      ok: false,
      refusal: { kind: "unconfirmed", email },
    });
  });

  it("finishes a volunteer with the linked GitHub identity and the terms only", async () => {
    const email = emailFor("volunteer");
    const handle = `auth-port-${crypto.randomUUID().slice(0, 8)}`;
    const port = await confirmedSignUp(stack, "volunteer", email);
    expect(await port.signIn({ email, password: PASSWORD })).toMatchObject({
      ok: true,
      value: { kind: "unfinished", account: { type: "volunteer", github: null } },
    });

    const early = await port.finishVolunteer({ terms: true });
    expect(early.ok, "a volunteer with no GitHub link cannot finish").toBe(false);

    await linkGithub(sql, email, handle);
    const linked = await port.linkGithub();
    expect(linked).toMatchObject({ ok: true, value: { handle } });

    const zone = Intl.DateTimeFormat.prototype.resolvedOptions;
    const browser = vi
      .spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions")
      .mockImplementation(function (this: Intl.DateTimeFormat) {
        return { ...zone.call(this), timeZone: "Pacific/Honolulu" };
      });
    const finished = await port.finishVolunteer({ terms: true }).finally(() => browser.mockRestore());
    expect(finished).toMatchObject({
      ok: true,
      value: {
        kind: "signed-in",
        justFinished: true,
        account: {
          type: "volunteer",
          github: { handle },
          who: `${handle} · @${handle} (${email})`,
        },
      },
    });
    const rows = (await sql`
      select a.signer_name, a.signer_title, a.authority_attestation from public.acknowledgments a
        join auth.users u on u.id = a.account_id where u.email = ${email}`) as {
      signer_name: string;
      signer_title: string | null;
      authority_attestation: string | null;
    }[];
    expect([...rows]).toEqual([
      { signer_name: handle, signer_title: null, authority_attestation: null },
    ]);
    const zones = (await sql`
      select p.time_zone from public.volunteer_profiles p
        join auth.users u on u.id = p.account_id where u.email = ${email}`) as { time_zone: string }[];
    expect([...zones], "sign-up records the browser's time zone").toEqual([
      { time_zone: "Pacific/Honolulu" },
    ]);
  });

  it("answers a reset request the same way for an unknown email", async () => {
    const known = emailFor("reset-known");
    const port = await confirmedSignUp(stack, "ngo", known);
    const unknown = emailFor("reset-unknown");

    expect(await port.requestReset(unknown)).toEqual({ ok: true, value: undefined });
    expect(await port.requestReset(known)).toEqual({ ok: true, value: undefined });
    for (const email of [unknown, known]) {
      const again = await port.requestReset(email);
      expect(again, `a second request for ${email} waits`).toMatchObject({
        ok: false,
        refusal: { kind: "too-soon" },
      });
    }
    expect(await openPort(stack).requestReset(known), "another page gets the same answer").toEqual({
      ok: true,
      value: undefined,
    });
  });

  it("opens the reset link, refuses the same password, and saves a new one", async () => {
    const email = emailFor("recovery");
    const setup = await confirmedSignUp(stack, "ngo", email);
    expect(await setup.requestReset(email)).toEqual({ ok: true, value: undefined });
    const landing = new URL(await openLink(stack, email, "recovery"));
    const params = new URLSearchParams(landing.hash.slice(1));
    expect(params.get("type")).toBe("recovery");

    const global = globalThis as { location?: unknown };
    global.location = { hash: landing.hash };
    const client = createClient(stack.apiUrl, stack.anonKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    const port = authPort(client, { redirectTo: REDIRECT });
    delete global.location;
    await client.auth.setSession({
      access_token: params.get("access_token") ?? "",
      refresh_token: params.get("refresh_token") ?? "",
    });

    expect(await port.session()).toEqual({ kind: "recovering", email });
    expect(await port.saveNewPassword(PASSWORD)).toEqual({
      ok: false,
      refusal: { kind: "same-password" },
    });
    expect(await port.saveNewPassword(NEW_PASSWORD)).toEqual({ ok: true, value: undefined });
    expect(await port.session()).toEqual({ kind: "signed-out" });

    const fresh = openPort(stack);
    expect(await fresh.signIn({ email, password: PASSWORD })).toEqual({
      ok: false,
      refusal: { kind: "wrong-credentials" },
    });
    expect(await fresh.signIn({ email, password: NEW_PASSWORD })).toMatchObject({
      ok: true,
      value: { kind: "unfinished" },
    });
  });
});
