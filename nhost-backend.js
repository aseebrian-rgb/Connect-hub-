import { createClient } from "https://esm.sh/@nhost/nhost-js@4.10.0?bundle";

const NHOST_SUBDOMAIN = "nnbjevwiokgzihjeeibp";
const NHOST_REGION = "eu-central-1";

const nhost = createClient({
  subdomain: NHOST_SUBDOMAIN,
  region: NHOST_REGION
});

function unwrapUser(response) {
  const body = response?.body || response || {};
  const session = body.session || nhost.getUserSession?.();
  const user = session?.user || body.user;
  if (!session || !user?.id) {
    throw new Error("Your account was created. Check your email for the Nhost verification link, then sign in.");
  }
  return {
    $id: user.id,
    name: user.displayName || user.email?.split("@")[0] || "ConnectHub user",
    email: user.email || "",
    emailVerified: !!user.emailVerified,
    prefs: user.metadata || {}
  };
}

function currentSessionUser() {
  const session = nhost.getUserSession?.();
  if (!session?.user?.id) throw new Error("No active Nhost session. Please sign in.");
  const user = session.user;
  return {
    $id: user.id,
    name: user.displayName || user.email?.split("@")[0] || "ConnectHub user",
    email: user.email || "",
    emailVerified: !!user.emailVerified,
    prefs: user.metadata || {}
  };
}

export const ConnectHubBackend = {
  provider: "Nhost",
  subdomain: NHOST_SUBDOMAIN,
  region: NHOST_REGION,

  async register({ name, email, password }) {
    const response = await nhost.auth.signUpEmailPassword({
      email,
      password,
      options: {
        displayName: String(name || "").trim().slice(0, 32),
        redirectTo: window.location.origin
      }
    });
    return unwrapUser(response);
  },

  async login({ email, password }) {
    const response = await nhost.auth.signInEmailPassword({ email, password });
    return unwrapUser(response);
  },

  async currentUser() {
    return currentSessionUser();
  },

  async askAssistant({ message }) {
    const prompt = String(message || "").trim();
    if (!prompt) throw new Error("Enter a question for the learning assistant.");
    if (prompt.length > 8000) throw new Error("Your question is too long. Maximum length is 8,000 characters.");
    if (!nhost.getUserSession?.()?.user?.id) throw new Error("Sign in to use the ConnectHub learning assistant.");
    const response = await nhost.functions.post("/connecthub-ai", { message: prompt });
    const body = response?.body || response || {};
    if (body.error) throw new Error(body.error);
    if (typeof body.answer !== "string" || !body.answer.trim()) {
      throw new Error("The learning assistant did not return an answer. Please try again.");
    }
    return body.answer;
  },

  async logout() {
    const session = nhost.getUserSession?.();
    try {
      if (session?.refreshToken) {
        await nhost.auth.signOut({ refreshToken: session.refreshToken });
      }
      return true;
    } finally {
      nhost.clearSession();
    }
  },

  async checkConnection() {
    try {
      const response = await nhost.graphql.request({
        query: "query ConnectHubBackendHealth { __typename }"
      });
      const body = response?.body || response || {};
      if (body.errors?.length) {
        throw new Error(body.errors.map(item => item.message).join("; "));
      }
      const authenticated = !!nhost.getUserSession?.()?.user?.id;
      return {
        connected: true,
        authenticated,
        databaseVerified: false,
        provider: "Nhost",
        region: NHOST_REGION,
        message: authenticated
          ? "Nhost authentication and GraphQL endpoint are reachable. Academic records remain saved on this device only."
          : "Nhost services are reachable. Sign in to verify your account. Academic records remain saved on this device only."
      };
    } catch (error) {
      return {
        connected: false,
        authenticated: !!nhost.getUserSession?.()?.user?.id,
        databaseVerified: false,
        provider: "Nhost",
        region: NHOST_REGION,
        message: error?.message || "Could not reach Nhost. Check the project and region settings."
      };
    }
  }
};

window.ConnectHubBackend = ConnectHubBackend;
window.dispatchEvent(new CustomEvent("connecthub-backend-ready"));
ConnectHubBackend.checkConnection()
  .then(detail => window.dispatchEvent(new CustomEvent("connecthub-backend-status", { detail })))
  .catch(error => window.dispatchEvent(new CustomEvent("connecthub-backend-status", {
    detail: { connected: false, authenticated: false, provider: "Nhost", message: error?.message || "Nhost connection failed." }
  })));
