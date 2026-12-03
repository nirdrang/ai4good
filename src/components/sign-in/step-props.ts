import type { Dispatch } from "react";
import type { Draft, DraftEvent } from "./draft";
import type { Account, AuthSession, Provider } from "./model";

export type Actions = {
  signUp(): void;
  signUpWith(provider: Provider): void;
  resendConfirmation(): void;
  changeEmail(): void;
  toSignIn(): void;
  toSignUp(): void;
  toForgot(): void;
  signIn(): void;
  signInWith(provider: Provider): void;
  resendFromSignIn(): void;
  linkGithub(): void;
  finishNgo(): void;
  finishVolunteer(): void;
  finishLater(): void;
  requestReset(): void;
  resendReset(): void;
  saveNewPassword(): void;
};

export type StepProps = {
  draft: Draft;
  dispatch: Dispatch<DraftEvent>;
  act: Actions;
  phone: boolean;
  session: AuthSession;
};

export type FinishProps = StepProps & { account: Account };
