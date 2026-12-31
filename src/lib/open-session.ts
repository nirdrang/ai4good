import {
  OrganisationAccount,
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

export async function refuseOrganisationAccount(): Promise<void> {
  const { data } = await getSupabase().functions.invoke("account-status", { body: {} });
  if (data?.ok === true && data.finished === true && data.type === "ngo")
    throw new OrganisationAccount(String(data.organizationName));
}
