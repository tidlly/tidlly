import { createHash, createPublicKey, randomBytes } from 'crypto';
import { decode, verify, VerifyOptions } from 'jsonwebtoken';
import {
  AuthProvider,
  AuthProviderAbstract,
} from '@gitroom/backend/services/auth/providers.interface';
import { ioRedis } from '@gitroom/nestjs-libraries/redis/redis.service';
import { makeSecureId } from '@gitroom/nestjs-libraries/services/make.secure.id';

// Sign in with Claude: an OAuth app in the Claude Console (Customers > OAuth
// apps). Endpoints from
// https://identity.anthropic.com/users/.well-known/openid-configuration
const ISSUER = 'https://identity.anthropic.com/users';
const AUTHORIZE_URL = 'https://auth.claude.com/oauth/authorize';
const TOKEN_URL = 'https://auth.claude.com/v1/oauth/token';
const JWKS_URL = 'https://identity.anthropic.com/users/jwks.json';

const getConfig = () => {
  const { CLAUDE_OAUTH_CLIENT_ID, CLAUDE_OAUTH_CLIENT_SECRET } = process.env;

  if (!CLAUDE_OAUTH_CLIENT_ID || !CLAUDE_OAUTH_CLIENT_SECRET) {
    throw new Error('CLAUDE_OAUTH environment variables are not set');
  }

  return {
    clientId: CLAUDE_OAUTH_CLIENT_ID,
    clientSecret: CLAUDE_OAUTH_CLIENT_SECRET,
  };
};

// Claude only sends people back to a redirect URI listed on the app, matched
// exactly, so it is always this one (the app lists it, and the localhost one)
const redirectUri = () =>
  `${process.env.NEXT_PUBLIC_BACKEND_URL}/auth/oauth/claude/redirect`;

// the PKCE verifier and nonce of a sign-in, until its code comes back
const loginKey = (state: string) => `login:claude:${state}`;

type ClaudeIdToken = {
  sub: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  nonce?: string;
};

// Signed by Claude (ES256 by default, RS256 if the app picks it), for this
// app, by Claude's issuer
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
    algorithms: ['ES256', 'RS256'],
    audience: getConfig().clientId,
    issuer: ISSUER,
  }) as unknown as ClaudeIdToken;
};

@AuthProvider({ provider: 'CLAUDE' })
export class ClaudeProvider extends AuthProviderAbstract {
  displayName = 'Claude';
  override issuer = ISSUER;

  override isConfigured() {
    return (
      !!process.env.CLAUDE_OAUTH_CLIENT_ID &&
      !!process.env.CLAUDE_OAUTH_CLIENT_SECRET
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
    url.searchParams.set('scope', 'openid email profile');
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
      },
      // Claude takes the secret in the body (client_secret_post), not as
      // Basic auth
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri(),
        client_id: clientId,
        client_secret: clientSecret,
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

    // the full check, once, while the ID token is fresh: it lasts 10 minutes
    const payload = await verifyIdToken(id_token);
    if (!payload.nonce || payload.nonce !== nonce) {
      throw new Error('Invalid provider token');
    }

    return id_token;
  }

  async getUser(providerToken: string) {
    // getToken checked the expiry and the nonce. A new account reads the token
    // again at sign-up, from the server's own store (AuthService
    // storeProviderToken, an hour from the exchange), often after its 10
    // minutes, so here it only has to be Claude's, for this app, and issued
    // within that hour and the minutes before the exchange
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
      // Claude sends email_verified only when it is true. Without it the
      // address opens no account that has it and makes none.
      emailVerified: payload.email_verified === true,
    };
  }
}
