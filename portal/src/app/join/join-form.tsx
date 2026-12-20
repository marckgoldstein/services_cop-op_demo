"use client";

import { useActionState } from "react";
import { submitJoinRequest, type JoinState } from "./actions";

export function JoinForm() {
  const [state, action, pending] = useActionState<JoinState, FormData>(submitJoinRequest, {});
  const err = state.errors ?? {};
  return (
    <form action={action} className="form" noValidate={false}>
      <div className="field">
        <label htmlFor="name">Your name</label>
        <input id="name" name="name" type="text" autoComplete="name" required maxLength={80} defaultValue={state.values?.name} aria-describedby={err.name ? "name-error" : undefined} />
        {err.name && <p id="name-error" className="field-error">{err.name}</p>}
      </div>
      <div className="field">
        <label htmlFor="email">Email address</label>
        <input id="email" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} aria-describedby={err.email ? "email-error" : undefined} />
        {err.email && <p id="email-error" className="field-error">{err.email}</p>}
      </div>
      <div className="field">
        <label htmlFor="note">Anything you&apos;d like us to know (optional)</label>
        <p id="note-hint" className="hint">For example, which block you live on or which services you&apos;re interested in.</p>
        <textarea id="note" name="note" maxLength={1000} defaultValue={state.values?.note} aria-describedby="note-hint" />
        {err.note && <p className="field-error">{err.note}</p>}
      </div>
      <div className="actions">
        <button type="submit" className="button" disabled={pending}>
          {pending ? "Sending…" : "Send my request"}
        </button>
      </div>
    </form>
  );
}
