"use client";

import { useActionState } from "react";
import { newSecret, turnOnSignIn, type ClientState } from "../actions";

type Props = {
  serviceId: string;
  serviceUrl: string;
  issuer: string;
  client: { clientId: string; redirectUris: string[] } | null;
};

function Credentials({ issuer, clientId, clientSecret }: { issuer: string; clientId: string; clientSecret?: string | null }) {
  return (
    <dl className="facts">
      <dt>Issuer</dt>
      <dd>
        <code>{issuer}</code>
      </dd>
      <dt>Discovery</dt>
      <dd>
        <code>{issuer}/.well-known/openid-configuration</code>
      </dd>
      <dt>Client ID</dt>
      <dd>
        <code>{clientId}</code>
      </dd>
      {clientSecret && (
        <>
          <dt>Client secret</dt>
          <dd>
            <code className="secret">{clientSecret}</code>
          </dd>
        </>
      )}
    </dl>
  );
}

const SECRET_NOTICE = (
  <p className="notice warn" role="status">
    Copy the client secret into the service&apos;s settings now. It won&apos;t be shown again; if it&apos;s lost, issue a new one.
  </p>
);

export function SignInSection({ serviceId, serviceUrl, issuer, client }: Props) {
  const [turnOnState, turnOnAction, turningOn] = useActionState<ClientState, FormData>(turnOnSignIn.bind(null, serviceId), {});
  const [secretState, secretAction, rotating] = useActionState<ClientState>(newSecret.bind(null, serviceId), {});

  if (client || turnOnState.clientId) {
    const clientId = client?.clientId ?? turnOnState.clientId!;
    const secret = secretState.clientSecret ?? turnOnState.clientSecret;
    return (
      <section className="card" aria-labelledby="sign-in-heading">
        <h2 id="sign-in-heading">Portal sign-in is on</h2>
        <p>Members sign in to this service with their co-op sign-in. Give the service these settings:</p>
        {secret && SECRET_NOTICE}
        <Credentials issuer={issuer} clientId={clientId} clientSecret={secret} />
        {client && (
          <>
            <h3>Callback addresses</h3>
            <ul>
              {client.redirectUris.map((u) => (
                <li key={u}>
                  <code>{u}</code>
                </li>
              ))}
            </ul>
          </>
        )}
        {secretState.errors?.form && <p className="field-error">{secretState.errors.form}</p>}
        <form action={secretAction} className="actions" style={{ marginTop: "1rem" }}>
          <button type="submit" className="button secondary small" disabled={rotating}>
            Issue a new client secret
          </button>
          <span className="hint">The current secret stops working straight away.</span>
        </form>
      </section>
    );
  }

  const example = `${serviceUrl.replace(/\/$/, "")}/api/auth/callback/coop`;
  return (
    <section className="card" aria-labelledby="sign-in-heading">
      <h2 id="sign-in-heading">Portal sign-in</h2>
      <p>
        Turn this on when the service is ready to sign members in through the portal (OpenID Connect). You&apos;ll get a
        client ID and secret to put in the service&apos;s settings.
      </p>
      <form action={turnOnAction} className="form">
        <div className="field">
          <label htmlFor="callbackUrls">Callback address</label>
          <p id="callbackUrls-hint" className="hint">
            Where the portal sends members back after they sign in. For the tool library: <code>{example}</code>. One per
            line if there&apos;s more than one.
          </p>
          <textarea
            id="callbackUrls"
            name="callbackUrls"
            required
            defaultValue={turnOnState.callbackUrls ?? example}
            aria-describedby={turnOnState.errors?.callbackUrls ? "callbackUrls-hint callbackUrls-error" : "callbackUrls-hint"}
          />
          {turnOnState.errors?.callbackUrls && (
            <p id="callbackUrls-error" className="field-error">
              {turnOnState.errors.callbackUrls}
            </p>
          )}
        </div>
        <div className="actions">
          <button type="submit" className="button" disabled={turningOn}>
            Turn on portal sign-in
          </button>
        </div>
      </form>
    </section>
  );
}
