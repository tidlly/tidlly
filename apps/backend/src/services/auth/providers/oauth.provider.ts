import {
  AuthProvider,
  AuthProviderAbstract,
} from '@gitroom/backend/services/auth/providers.interface';

@AuthProvider({ provider: 'GENERIC' })
export class OauthProvider extends AuthProviderAbstract {
  // the name on the sign-in button (frontend oauth.provider.tsx)
  displayName = process.env.NEXT_PUBLIC_TIDLLY_OAUTH_DISPLAY_NAME || 'OAuth';

  override isConfigured() {
    try {
      return !!this.getConfig();
    } catch (e) {
      return false;
    }
  }

  private getConfig() {
    const {
      TIDLLY_OAUTH_AUTH_URL,
      TIDLLY_OAUTH_CLIENT_ID,
      TIDLLY_OAUTH_CLIENT_SECRET,
      TIDLLY_OAUTH_TOKEN_URL,
      TIDLLY_OAUTH_USERINFO_URL,
      FRONTEND_URL,
    } = process.env;

    if (
      !TIDLLY_OAUTH_USERINFO_URL ||
      !TIDLLY_OAUTH_TOKEN_URL ||
      !TIDLLY_OAUTH_CLIENT_ID ||
      !TIDLLY_OAUTH_CLIENT_SECRET ||
      !TIDLLY_OAUTH_AUTH_URL ||
      !FRONTEND_URL
    ) {
      throw new Error('TIDLLY_OAUTH environment variables are not set');
    }

    return {
      authUrl: TIDLLY_OAUTH_AUTH_URL,
      clientId: TIDLLY_OAUTH_CLIENT_ID,
      clientSecret: TIDLLY_OAUTH_CLIENT_SECRET,
      tokenUrl: TIDLLY_OAUTH_TOKEN_URL,
      userInfoUrl: TIDLLY_OAUTH_USERINFO_URL,
      frontendUrl: FRONTEND_URL,
    };
  }

  generateLink(query?: { state?: string }): string {
    const { authUrl, clientId, frontendUrl } = this.getConfig();
    const params = new URLSearchParams({
      client_id: clientId,
      scope: 'openid profile email',
      response_type: 'code',
      state: query?.state || 'login',
      redirect_uri: `${frontendUrl}/settings`,
    });

    return `${authUrl}?${params.toString()}`;
  }

  async getToken(code: string, _redirectUri?: string): Promise<string> {
    const { tokenUrl, clientId, clientSecret, frontendUrl } = this.getConfig();
    const response = await fetch(`${tokenUrl}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: `${frontendUrl}/settings`,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Token request failed: ${error}`);
    }

    const { access_token } = await response.json();
    return access_token;
  }

  async getUser(
    access_token: string
  ): Promise<{ email: string; id: string; emailVerified?: boolean }> {
    const { userInfoUrl } = this.getConfig();
    const response = await fetch(`${userInfoUrl}`, {
      headers: {
        Authorization: `Bearer ${access_token}`,
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`User info request failed: ${error}`);
    }

    const { email, sub: id, email_verified } = await response.json();
    // OIDC's email_verified claim, a boolean (some servers send "true"),
    // when the server sends it
    return {
      email,
      id,
      emailVerified:
        email_verified === undefined
          ? undefined
          : String(email_verified) === 'true',
    };
  }
}
