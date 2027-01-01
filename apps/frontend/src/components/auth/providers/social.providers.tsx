'use client';

import { useVariables } from '@gitroom/react/helpers/variable.context';
import { GithubProvider } from '@gitroom/frontend/components/auth/providers/github.provider';
import { GoogleProvider } from '@gitroom/frontend/components/auth/providers/google.provider';
import { OauthProvider } from '@gitroom/frontend/components/auth/providers/oauth.provider';
import { AppleProvider } from '@gitroom/frontend/components/auth/providers/apple.provider';
import { ClaudeProvider } from '@gitroom/frontend/components/auth/providers/claude.provider';
import { ChatGptProvider } from '@gitroom/frontend/components/auth/providers/chatgpt.provider';
import { FarcasterProvider } from '@gitroom/frontend/components/auth/providers/farcaster.provider';
import {
  AuthDivider,
  AuthProviders,
} from '@gitroom/frontend/components/tidlly/auth/auth.parts';
import { useLoginProviders } from '@gitroom/frontend/components/tidlly/instance/instance.settings';

// The social sign-in buttons above the email form, shared by sign-in and
// sign-up. The generic OIDC button shows when TIDLLY_GENERIC_OAUTH is on and,
// as in upstream, replaces Google (an SSO-only instance stays SSO-only);
// otherwise Google shows when the backend has its credentials (public
// /instance/settings, switched on or off in /admin → Features), and Claude,
// ChatGPT and Apple the same way. The rest keep their own env switches. The
// auth layout reads those settings on the server, so the buttons are in the
// first render. Without any button, no divider either. Upstream's
// Solana wallet sign-in (shown on its own cloud whenever billing is on) is
// left out: it signs up an account with no email address, so receipts,
// invites and password resets can't reach it.
export const SocialProviders = () => {
  const { isGeneral, genericOauth, neynarClientId, appleClientId } =
    useVariables();
  const isConfigured = useLoginProviders();
  const generic = isGeneral && genericOauth;
  const google = isGeneral && !generic && isConfigured('google');
  const claude = isGeneral && isConfigured('claude');
  const chatgpt = isGeneral && isConfigured('chatgpt');
  // the web Services ID here, and on in /admin (the backend's apple switch)
  const apple = !!appleClientId && isConfigured('apple');

  if (
    isGeneral &&
    !google &&
    !generic &&
    !claude &&
    !chatgpt &&
    !apple &&
    !neynarClientId
  ) {
    return null;
  }

  // More than three buttons: each a little smaller, so the stack stays
  // lighter than the form. Never logos only: Google, Apple and OpenAI want
  // their button as prominent as the others, and Claude's keeps its words.
  const compact =
    isGeneral &&
    [google, claude, chatgpt, generic, apple, !!neynarClientId].filter(Boolean)
      .length > 3;

  return (
    <>
      <AuthProviders compact={compact}>
        {!isGeneral ? (
          <GithubProvider />
        ) : (
          <>
            {google && <GoogleProvider />}
            {claude && <ClaudeProvider />}
            {chatgpt && <ChatGptProvider />}
            {generic && <OauthProvider />}
            {apple && <AppleProvider />}
            {!!neynarClientId && <FarcasterProvider />}
          </>
        )}
      </AuthProviders>
      <AuthDivider />
    </>
  );
};
