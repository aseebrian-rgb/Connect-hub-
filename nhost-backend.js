import { createClient } from "https://esm.sh/@nhost/nhost-js@4.9.0";

const SUBDOMAIN = "nnbjevwiokgzihjeeibp";
const REGION = "eu-central-1";
const nhost = createClient({ subdomain: SUBDOMAIN, region: REGION });

function normalizeUser(user) {
  if (!user) return null;
  return {
    ...user,
    $id: user.id || user.$id,
    name: user.displayName || user.metadata?.name || user.name || user.email?.split("@")[0] || "ConnectHub user"
  };
}

function getSessionUser() {
  const session = nhost.getUserSession();
  return normalizeUser(session?.user || null);
}

export const ConnectHubBackend = {
  provider: "Nhost",
  subdomain: SUBDOMAIN,
  region: REGION,
  endpoint: `https://${SUBDOMAIN}.auth.${REGION}.nhost.run/v1`,

  async register({ name, email, password }) {
    const response = await nhost.auth.signUpEmailPassword({
      email,
      password,
      options: { displayName: name }
    });
    const user = normalizeUser(response?.body?.user || getSessionUser());
    if (!user) {
      throw new Error("Your account request was received. Check your email to verify the account, then sign in.");
    }
    return user;
  },

  async login({ email, password }) {
    await nhost.auth.signInEmailPassword({ email, password });
    const user = getSessionUser();
    if (!user) throw new Error("Nhost sign-in completed but no user session was returned. Please try again.");
    return user;
  },

  async currentUser() {
    const session = getSessionUser();
    if (session) return session;
    const refreshed = await nhost.refreshSession(0);
    const user = normalizeUser(refreshed?.user || null);
    if (!user) throw new Error("No active session.");
    return user;
  },

  async logout() {
    const session = nhost.getUserSession();
    try {
      if (session?.refreshTokenId) {
        await nhost.auth.signOut({ refreshToken: session.refreshTokenId });
      }
    } finally {
      nhost.clearSession();
    }
    return true;
  },

  // Academic content, profile photos and attachments intentionally remain
  // device-only. Do not enable GraphQL writes until university-level
  // membership and Hasura row permissions have been configured and tested.
  async checkConnection() {
    try {
      const response = await fetch(`https://${SUBDOMAIN}.auth.${REGION}.nhost.run/v1/healthz`, {
        method: "GET",
        headers: { "Accept": "application/json" }
      });
      return {
        connected: response.ok,
        authenticated: !!getSessionUser(),
        databaseVerified: false,
        provider: "Nhost",
        region: REGION,
        message: response.ok
          ? "Nhost Auth is reachable. Academic cloud data remains disabled; device-only storage is unchanged."
          : `Nhost Auth health check returned HTTP ${response.status}.`
      };
    } catch (error) {
      return {
        connected: false,
        authenticated: !!getSessionUser(),
        databaseVerified: false,
        provider: "Nhost",
        region: REGION,
        message: error?.message || "Could not reach Nhost Auth."
      };
    }
  },

  async list() {
    throw new Error("Academic cloud reads are disabled until university-scoped Hasura permissions are implemented and verified. Your workspace remains on this device.");
  },
  async create() {
    throw new Error("Academic cloud writes are disabled until university-scoped Hasura permissions are implemented and verified. Your workspace remains on this device.");
  },
  async listFeature() {
    return this.list();
  },
  async saveFeature() {
    return this.create();
  }
};

window.ConnectHubBackend = ConnectHubBackend;
window.dispatchEvent(new CustomEvent("connecthub-backend-ready"));
ConnectHubBackend.checkConnection()
  .then(status => window.dispatchEvent(new CustomEvent("connecthub-backend-status", { detail: status })))
  .catch(error => window.dispatchEvent(new CustomEvent("connecthub-backend-status", {
    detail: { connected: false, authenticated: false, databaseVerified: false, provider: "Nhost", message: error?.message || "Nhost connection failed." }
  })));
