export type Tokens = {
  access_token: string;
  refresh_token: string;
  token_type?: string;
};

const KEY = "utp_tokens";

export function getTokens(): Tokens | null {
  const raw = localStorage.getItem(KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Tokens;
  } catch {
    return null;
  }
}

export function setTokens(tokens: Tokens) {
  localStorage.setItem(KEY, JSON.stringify(tokens));
}

export function clearTokens() {
  localStorage.removeItem(KEY);

  // 🔥 Nettoyage ancien projet (pour éviter conflits)
  localStorage.removeItem("ep_user");
  localStorage.removeItem("ep_tokens");
}

export function getAccessToken() {
  return getTokens()?.access_token ?? null;
}

export function getRefreshToken() {
  return getTokens()?.refresh_token ?? null;
}

// alias (compat)
export const clearToken = clearTokens;
