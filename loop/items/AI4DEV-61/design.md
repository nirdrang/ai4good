# Design for AI4DEV-61 (sign-in screen wiring)

Goal: the sign-up, sign-in, check-email, finish and reset screens in src/components/sign-in/ run on real Supabase Auth and edge functions, behind the same AuthPort, with no change to the screen components or the screen tests.

## Data shape

The screen already owns the domain: `AuthSession` (model.ts) is a five-state union, and `AuthPort` (port.ts) is the only seam. The wiring adds one real implementation and one server read. No new client state.

Server truth for one caller:

```ts
type AccountStatus = {
  email: string;
  emailConfirmed: boolean;
  type: "ngo" | "volunteer" | null;   // accounts row, else user_metadata.account_type, else null
  finished: boolean;                   // an accounts row exists (complete_signup ran)
  name: string | null;                 // signer name, or the GitHub name/handle
  organizationName: string | null;
  github: GithubProfile | null;        // from the linked identity and volunteer profile
};
```

`session()` is a pure function of (Supabase session, recovery flag, AccountStatus):
no session -> signed-out; recovery event -> recovering; unconfirmed email -> awaiting-confirmation;
not finished -> unfinished; finished -> signed-in. The fixture world in design/astra/src/auth-fixture-world.ts is the behavioural specification of every port method.

## Pieces

1. supabase/config.toml: minimum_password_length = 8 (GoTrue counts characters; the screen counts code points, check one emoji case), email max_frequency = "60s" to match RESEND_WAIT_SECONDS, site_url and additional_redirect_urls for the app's dev origin.
2. complete-signup: a volunteer finishes with the linked GitHub identity and the ToS + Platform-Promise acceptance only. No signer title, no authority statement for volunteers. NGO path unchanged.
3. New edge function `account-status`: GET with the caller's token, returns AccountStatus. Read only.
4. src/lib/auth-port.ts: the real AuthPort on supabase-js auth (signUp with options.data.account_type and emailRedirectTo, resend, signInWithPassword, signInWithOAuth, linkIdentity, resetPasswordForEmail, updateUser, signOut, onAuthStateChange) plus complete-signup and account-status. GoTrue errors map to AuthRefusal by error code (invalid_credentials, email_not_confirmed, same_password, identity_already_exists, over_email_send_rate_limit with its seconds).
5. A TanStack route that mounts AuthScreen on the real port, and the app's Sign in links point to it.

Secrets: none in UI. Google and GitHub client ids and secrets stay in the env that supabase/config.toml reads.
