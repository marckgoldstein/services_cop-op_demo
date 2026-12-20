"use client";

import { useActionState } from "react";
import { saveService, type FormState } from "./actions";

type Values = {
  name: string;
  slug: string;
  description: string;
  url: string;
  icon: string;
  status: string;
  audience: string;
  showOnSplash: boolean;
  sortOrder: string;
};

const EMPTY: Values = {
  name: "",
  slug: "",
  description: "",
  url: "",
  icon: "",
  status: "draft",
  audience: "members",
  showOnSplash: true,
  sortOrder: "100",
};

const STATUSES = [
  { value: "draft", label: "Draft", hint: "Only admins see it." },
  { value: "coming_soon", label: "Coming soon", hint: "Members see a tile but can't open it yet. Admins can, to test." },
  { value: "live", label: "Live", hint: "Open to its audience." },
  { value: "paused", label: "Paused", hint: "Shown as paused. Only admins can open it." },
];

export function ServiceForm({ serviceId, initial, icons }: { serviceId: string | null; initial?: Values; icons: readonly string[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveService.bind(null, serviceId), {});
  const v = state.values
    ? { ...EMPTY, ...state.values, showOnSplash: state.values.showOnSplash === "on" }
    : (initial ?? EMPTY);
  const err = state.errors ?? {};
  const describe = (name: string, hint?: boolean) =>
    [hint ? `${name}-hint` : null, err[name] ? `${name}-error` : null].filter(Boolean).join(" ") || undefined;
  const error = (name: string) =>
    err[name] ? (
      <p id={`${name}-error`} className="field-error">
        {err[name]}
      </p>
    ) : null;

  return (
    <form action={action} className="form card" key={state.saved ? "saved" : "editing"}>
      {state.saved && (
        <p className="notice" role="status">
          Saved.
        </p>
      )}
      <div className="field">
        <label htmlFor="name">Name</label>
        <input id="name" name="name" type="text" required maxLength={60} defaultValue={v.name} aria-describedby={describe("name")} />
        {error("name")}
      </div>
      <div className="field">
        <label htmlFor="slug">Short name</label>
        <p id="slug-hint" className="hint">
          Lowercase, usually the subdomain. For tools.example.coop, use <code>tools</code>.
        </p>
        <input id="slug" name="slug" type="text" required pattern="[a-z0-9](?:[a-z0-9\-]{0,30}[a-z0-9])?" defaultValue={v.slug} aria-describedby={describe("slug", true)} />
        {error("slug")}
      </div>
      <div className="field">
        <label htmlFor="url">Web address</label>
        <p id="url-hint" className="hint">
          Where members go when they open the service, like https://tools.example.coop
        </p>
        <input id="url" name="url" type="url" required defaultValue={v.url} aria-describedby={describe("url", true)} />
        {error("url")}
      </div>
      <div className="field">
        <label htmlFor="description">Short description</label>
        <textarea id="description" name="description" maxLength={280} defaultValue={v.description} aria-describedby={describe("description")} />
        {error("description")}
      </div>
      <div className="field">
        <label htmlFor="icon">Icon</label>
        <select id="icon" name="icon" defaultValue={v.icon}>
          <option value="">First letter of the name</option>
          {icons.map((i) => (
            <option key={i} value={i}>
              {i.replace(/\.png$/, "").replace(/-/g, " ")}
            </option>
          ))}
        </select>
      </div>
      <fieldset className="field">
        <legend>Status</legend>
        {STATUSES.map((s) => (
          <label key={s.value} className="choice">
            <input type="radio" name="status" value={s.value} defaultChecked={v.status === s.value} required />
            <span>
              {s.label}
              <span className="hint"> · {s.hint}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <fieldset className="field">
        <legend>Who can open it</legend>
        <label className="choice">
          <input type="radio" name="audience" value="members" defaultChecked={v.audience === "members"} />
          <span>All members</span>
        </label>
        <label className="choice">
          <input type="radio" name="audience" value="admins" defaultChecked={v.audience === "admins"} />
          <span>Admins only (for internal tools)</span>
        </label>
      </fieldset>
      <label className="choice">
        <input type="checkbox" name="showOnSplash" defaultChecked={v.showOnSplash} />
        <span>List it on the public home page once it&apos;s coming soon or live</span>
      </label>
      <div className="field">
        <label htmlFor="sortOrder">Order</label>
        <p id="sortOrder-hint" className="hint">Lower numbers come first.</p>
        <input id="sortOrder" name="sortOrder" type="number" min={0} max={999} defaultValue={v.sortOrder} aria-describedby={describe("sortOrder", true)} style={{ maxWidth: "8rem" }} />
        {error("sortOrder")}
      </div>
      <div className="actions">
        <button type="submit" className="button" disabled={pending}>
          {serviceId ? "Save changes" : "Add service"}
        </button>
      </div>
    </form>
  );
}
