import { Injectable } from '@nestjs/common';

export abstract class AuthProviderAbstract {
  // The name people know the sign-in by, for a message that sends them to
  // its button ("Sign in with Google")
  abstract displayName: string;
  abstract generateLink(query?: any): Promise<string> | string;
  // state is the one generateLink got, for a provider that keeps something
  // for the code exchange under it (a PKCE verifier, a nonce)
  abstract getToken(
    code: string,
    redirectUri?: string,
    state?: string
  ): Promise<string>;
  // The issuer a provider names in the `iss` parameter of its redirect (RFC
  // 9207), for one that sends it: the redirect refuses a code naming another
  issuer?: string;
  // name and picture (a public image URL) are optional: a provider that
  // shares them fills in the profile of the account it signs in.
  // emailVerified is true when the provider says the person owns the email
  // (only then can the sign-in open an account that already has it), false
  // when it says they don't (no account is made with it), and left out when
  // the provider doesn't say.
  abstract getUser(providerToken: string):
    | Promise<{
        email: string;
        id: string;
        name?: string;
        picture?: string;
        emailVerified?: boolean;
      }>
    | false;
  async postRegistration(
    providerToken: string,
    orgId: string
  ): Promise<void> {}
  // Whether the instance has what this provider needs to sign people in (its
  // env vars). Read by the public /instance/settings so the sign-in page only
  // shows buttons that work. Providers without configuration stay true.
  isConfigured(): boolean {
    return true;
  }
}

export interface AuthProviderParams {
  provider: string;
}

export function AuthProvider(params: AuthProviderParams) {
  return function (target: any) {
    Injectable()(target);

    const existingMetadata =
      Reflect.getMetadata('auth-provider', AuthProviderAbstract) || [];

    existingMetadata.push({ target, provider: params.provider });

    Reflect.defineMetadata(
      'auth-provider',
      existingMetadata,
      AuthProviderAbstract
    );
  };
}
