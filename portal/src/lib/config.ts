/** Settings read from the environment. See .env.example. */
export const config = {
  get coopName() {
    return process.env.COOP_NAME || "Neighborhood Services Co-Op";
  },
  get portalUrl() {
    return (process.env.PORTAL_URL || "http://localhost:3000").replace(/\/$/, "");
  },
  /**
   * True when the portal itself runs on this machine over plain http (development and tests).
   * Only then are http:// service addresses and callbacks on localhost accepted.
   */
  get isLocal() {
    const url = new URL(config.portalUrl);
    return url.protocol === "http:" && isLocalHost(url.hostname);
  },
  /** The OpenID Connect issuer services sign in against. */
  get issuer() {
    return `${config.portalUrl}/api/auth`;
  },
};

export function isLocalHost(hostname: string) {
  return hostname === "localhost" || hostname.endsWith(".localhost") || hostname === "127.0.0.1";
}
