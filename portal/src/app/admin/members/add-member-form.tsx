"use client";

import { useActionState } from "react";
import { addMemberAction, type AddState } from "./actions";

export function AddMemberForm() {
  const [state, action, pending] = useActionState<AddState, FormData>(addMemberAction, {});
  const err = state.errors ?? {};
  return (
    <form action={action} className="form card" key={state.added ?? "form"}>
      <h2>Add a member</h2>
      {state.added && (
        <p className="notice" role="status">
          {state.added} is a member now. We emailed them how to sign in.
        </p>
      )}
      <div className="field">
        <label htmlFor="member-name">Name</label>
        <input id="member-name" name="name" type="text" required maxLength={80} defaultValue={state.values?.name} aria-describedby={err.name ? "member-name-error" : undefined} />
        {err.name && <p id="member-name-error" className="field-error">{err.name}</p>}
      </div>
      <div className="field">
        <label htmlFor="member-email">Email address</label>
        <input id="member-email" name="email" type="email" required defaultValue={state.values?.email} aria-describedby={err.email ? "member-email-error" : undefined} />
        {err.email && <p id="member-email-error" className="field-error">{err.email}</p>}
      </div>
      <label className="choice">
        <input type="checkbox" name="role" value="admin" />
        <span>Make them an admin</span>
      </label>
      <div className="actions">
        <button type="submit" className="button" disabled={pending}>
          Add member
        </button>
      </div>
    </form>
  );
}
