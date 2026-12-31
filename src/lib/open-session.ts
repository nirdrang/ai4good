import {
  OrganisationAccount,
  VolunteerAccount,
  type OnSessionEnded,
  type OpenSession,
} from "../components/account/session";
import { getSupabase } from "./supabase";

let signingOutHere = false;

export async function signOutHere(): Promise<void> {
  signingOutHere = true;
  try {
    await getSupabase().auth.signOut();
  } finally {
    signingOutHere = false;
  }
}

export const onSessionEnded: OnSessionEnded = (listener) => {
  const { data } = getSupabase().auth.onAuthStateChange((event) => {
    if (event === "SIGNED_OUT" && !signingOutHere) setTimeout(listener, 0);
  });
  return () => data.subscription.unsubscribe();
};

export function openSession<Edits>(page: string): OpenSession<Edits> {
  const key = `ai4good.kept-edits:${page}`;
  return {
    onEnded: onSessionEnded,
    keep(email, edits) {
      try {
        sessionStorage.setItem(key, JSON.stringify({ email, edits }));
      } catch (error) {
        console.error("the unsaved edits could not be kept", error);
      }
    },
    take(email) {
      const stored = sessionStorage.getItem(key);
      if (stored === null) return null;
      sessionStorage.removeItem(key);
      const kept = JSON.parse(stored) as { email: string; edits: Edits };
      return kept.email === email ? kept.edits : null;
    },
  };
}

async function finishedAccount(type: "ngo" | "volunteer") {
  const { data } = await getSupabase().functions.invoke("account-status", { body: {} });
  return data?.ok === true && data.finished === true && data.type === type ? data : null;
}

export async function refuseOrganisationAccount(): Promise<void> {
  const account = await finishedAccount("ngo");
  if (account) throw new OrganisationAccount(String(account.organizationName));
}

export async function refuseVolunteerAccount(): Promise<void> {
  const account = await finishedAccount("volunteer");
  if (account) throw new VolunteerAccount(String(account.name ?? account.email));
}
