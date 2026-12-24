import { createHash, createPublicKey, randomBytes } from 'crypto';
import { decode, verify, VerifyOptions } from 'jsonwebtoken';
import {
  AuthProvider,
  AuthProviderAbstract,
} from '@gitroom/backend/services/auth/providers.interface';
import { ioRedis } from '@gitroom/nestjs-libraries/redis/redis.service';
import { makeSecureId } from '@gitroom/nestjs-libraries/services/make.secure.id';

// Sign in with ChatGPT: an OAuth app on platform.openai.com/oauth-apps (a
// limited trial OpenAI turns on per organization). Endpoints from
// https://auth.openai.com/.well-known/openid-configuration
// (OPENAI_OAUTH_CLIENT_ID is something else: the ChatGPT connector's client)
const ISSUER = 'https://auth.openai.com';
const AUTHORIZE_URL = 'https://auth.openai.com/api/accounts/authorize';
const TOKEN_URL = 'https://auth.openai.com/api/accounts/oauth/token';
const JWKS_URL = 'https://auth.openai.com/.well-known/jwks.json';

const getConfig = () => {
  const { CHATGPT_OAUTH_CLIENT_ID, CHATGPT_OAUTH_CLIENT_SECRET } = process.env;

  if (!CHATGPT_OAUTH_CLIENT_ID || !CHATGPT_OAUTH_CLIENT_SECRET) {
    throw new Error('CHATGPT_OAUTH environment variables are not set');
  }

  return {
    clientId: CHATGPT_OAUTH_CLIENT_ID,
    clientSecret: CHATGPT_OAUTH_CLIENT_SECRET,
  };
};

// OpenAI only sends people back to a callback registered on the app, matched
// exactly, so it is always this one
const redirectUri = () =>
  `${process.env.NEXT_PUBLIC_BACKEND_URL}/auth/oauth/chatgpt/redirect`;

// the PKCE verifier and nonce of a sign-in, until its code comes back
const loginKey = (state: string) => `login:chatgpt:${state}`;

type ChatGptIdToken = {
  sub: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
  nonce?: string;
};

// Signed by OpenAI (RS256), for this app (aud can be a list holding it), by
// OpenAI's issuer, with the 5 seconds of clock skew OpenAI allows
const verifyIdToken = async (idToken: string, options: VerifyOptions = {}) => {
  const kid = decode(idToken, { complete: true })?.header?.kid;
  if (!kid) {
    throw new Error('Invalid provider token');
  }
  const { keys } = await (await fetch(JWKS_URL)).json();

  const key = keys.find((k: { kid: string }) => k.kid === kid);
  if (!key) {
    throw new Error('Invalid provider token');
  }

  return verify(idToken, createPublicKey({ key, format: 'jwk' }), {
    ...options,
    algorithms: ['RS256'],
    audience: getConfig().clientId,
    issuer: ISSUER,
    clockTolerance: 5,
  }) as unknown as ChatGptIdToken;
};

@AuthProvider({ provider: 'CHATGPT' })
export class ChatGptProvider extends AuthProviderAbstract {
  displayName = 'ChatGPT';
  override issuer = ISSUER;

  override isConfigured() {
    return (
      !!process.env.CHATGPT_OAUTH_CLIENT_ID &&
      !!process.env.CHATGPT_OAUTH_CLIENT_SECRET
    );
  }

  async generateLink(query?: { state?: string }) {
    const { clientId } = getConfig();
    const state = query?.state || 'login';
    const verifier = randomBytes(32).toString('base64url');
    const nonce = makeSecureId(32);
    await ioRedis.set(
      loginKey(state),
      JSON.stringify({ verifier, nonce }),
      'EX',
      600
    );

    const url = new URL(AUTHORIZE_URL);
    url.searchParams.set('client_id', clientId);
    url.searchParams.set('redirect_uri', redirectUri());
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('scope', 'openid profile email');
    url.searchParams.set('state', state);
    url.searchParams.set('nonce', nonce);
    url.searchParams.set(
      'code_challenge',
      createHash('sha256').update(verifier).digest('base64url')
    );
    url.searchParams.set('code_challenge_method', 'S256');
    return url.toString();
  }

  async getToken(
    code: string,
    _redirectUri?: string,
    state?: string
  ): Promise<string> {
    const saved = state ? await ioRedis.get(loginKey(state)) : null;
    if (!state || !saved) {
      throw new Error('Invalid state');
    }
    await ioRedis.del(loginKey(state));
    const { verifier, nonce } = JSON.parse(saved);

    const { clientId, clientSecret } = getConfig();
    const response = await fetch(TOKEN_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
        // OpenAI takes the secret only as Basic auth (client_secret_basic),
        // never in the body
        Authorization: `Basic ${Buffer.from(
          `${encodeURIComponent(clientId)}:${encodeURIComponent(clientSecret)}`
        ).toString('base64')}`,
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri(),
        client_id: clientId,
        code_verifier: verifier,
      }).toString(),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Token request failed: ${error}`);
    }

    const { id_token } = await response.json();
    if (!id_token) {
      throw new Error('Invalid provider token');
    }

    // the full check, once, while the ID token is fresh
    const payload = await verifyIdToken(id_token);
    if (!payload.nonce || payload.nonce !== nonce) {
      throw new Error('Invalid provider token');
    }

    return id_token;
  }

  async getUser(providerToken: string) {
    // getToken checked the expiry and the nonce. A new account reads the token
    // again at sign-up, from the server's own store (AuthService
    // storeProviderToken, an hour from the exchange), so here it only has to
    // be OpenAI's, for this app, and issued within that hour and the minutes
    // before the exchange
    const payload = await verifyIdToken(providerToken, {
      ignoreExpiration: true,
      maxAge: '65m',
    });
    if (!payload.sub || !payload.email) {
      throw new Error('Invalid provider token');
    }

    return {
      id: payload.sub,
      email: payload.email,
      name: payload.name || undefined,
      picture: payload.picture || undefined,
      // OpenAI: the email counts as verified only when email_verified is the
      // boolean true
      emailVerified: payload.email_verified === true,
    };
  }
}
