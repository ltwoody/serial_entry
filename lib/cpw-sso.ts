// CPW SSO (authorization code), ported from opt_delivery / rolebased_memo. CPW authenticates the person;
// this app only links the verified CPW profile email to one existing local user. Roles stay local.
// CPW is portal-initiated: the login button links to the CPW portal, which returns to ssoCallbackPath.
export const ssoCallbackPath = '/api/auth/cpw/callback';
export const defaultSsoLoginUrl = 'https://id-sso-cpw-prod.istudio.store/';
export const ssoEnabled = () => process.env.CPW_SSO_ENABLED === 'true';

export type SsoConfig = { apiUrl: string; clientId: string; clientSecret: string; redirectUri: string; organization?: string };

export function appOrigin() {
  const origin = process.env.APP_ORIGIN;
  if (!origin) throw new Error('APP_ORIGIN is not configured');
  return new URL(origin).origin;
}

function secureUrl(value: string) {
  const url = new URL(value);
  const local = url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (url.username || url.password || url.hash || (url.protocol !== 'https:' && !local)) throw new Error('Invalid SSO URL');
  return url;
}

/** CPW portal address for the login button, or undefined when SSO is off or misconfigured. */
export function ssoPortalUrl() {
  if (!ssoEnabled()) return undefined;
  try { return secureUrl(process.env.CPW_SSO_LOGIN_URL?.trim() || defaultSsoLoginUrl).href; } catch { return undefined; }
}

export function ssoConfiguration(): SsoConfig {
  if (!ssoEnabled()) throw new Error('SSO disabled');
  const required = (key: string) => { const v = process.env[key]?.trim(); if (!v) throw new Error('SSO configuration incomplete'); return v; };
  const redirectUri = new URL(ssoCallbackPath, appOrigin()).href;
  // The code must return to this app's own handler.
  if (secureUrl(process.env.CPW_SSO_REDIRECT_URI?.trim() || redirectUri).href !== redirectUri) throw new Error('SSO callback must belong to this app');
  const api = secureUrl(required('CPW_SSO_API_URL'));
  if (api.search) throw new Error('Invalid SSO API URL');
  return {
    apiUrl: api.href.replace(/\/+$/, ''),
    clientId: required('CPW_SSO_CLIENT_ID'),
    clientSecret: required('CPW_SSO_CLIENT_SECRET'),
    redirectUri,
    organization: process.env.CPW_SSO_ORGANIZATION?.trim() || undefined,
  };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Exchanges the code and returns the verified, lowercased CPW profile email. */
export async function ssoEmail(config: SsoConfig, code: string, state: string | undefined) {
  // Codes are single-use: never retry an exchange after an uncertain response.
  const tokenResponse = await fetch(`${config.apiUrl}/v1/auth/token`, {
    method: 'POST', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(10_000),
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      grant_type: 'authorization_code', client_id: config.clientId, client_secret: config.clientSecret,
      redirect_uri: config.redirectUri, code, ...(state ? { state } : {}),
    }),
  });
  if (!tokenResponse.ok) throw new Error(`SSO exchange failed (${tokenResponse.status})`);
  const token = await tokenResponse.json() as { access_token?: unknown; token_type?: unknown; state?: unknown };
  if (typeof token.access_token !== 'string' || !token.access_token) throw new Error('SSO token missing');
  if (typeof token.token_type !== 'string' || !/^bearer$/i.test(token.token_type)) throw new Error('SSO token type invalid');
  if (token.state !== undefined && token.state !== state) throw new Error('SSO state mismatch');

  const response = await fetch(`${config.apiUrl}/v1/profile`, {
    redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(10_000),
    headers: { Accept: 'application/json', Authorization: `Bearer ${token.access_token}`, ...(config.organization ? { organization: config.organization } : {}) },
  });
  if (!response.ok) throw new Error(`SSO profile failed (${response.status})`);
  const profile = await response.json() as { email?: unknown; email_verified?: unknown; emailVerified?: unknown };
  const email = typeof profile.email === 'string' ? profile.email.trim().toLowerCase() : '';
  if (!EMAIL_RE.test(email)) throw new Error('SSO profile email invalid');
  if (profile.email_verified === false || profile.emailVerified === false) throw new Error('SSO email unverified');
  return email;
}
