// A platform that sends every connect back to one fixed URL without our state
// (statelessCallback): the auth-URL endpoint returns the connect it started,
// which the browser keeps until the callback page reads it. localStorage,
// not sessionStorage: on a phone the platform's consent may come back in a
// new tab. Only the last connect is kept, and a connect without a callback
// clears it, so an older one never answers another provider's callback.
export type ConnectCallback = {
  identifier: string;
  state: string;
  codeParam: string;
  // any of them marks a callback as the platform's (a failure may carry no code)
  markerParams?: string[];
};

const KEY = 'connect-callback';
// the state lives an hour on the server
const MAX_AGE = 60 * 60 * 1000;

export const rememberConnectCallback = (callback?: ConnectCallback) => {
  try {
    if (!callback?.state) {
      localStorage.removeItem(KEY);
      return;
    }
    localStorage.setItem(
      KEY,
      JSON.stringify({ ...callback, startedAt: Date.now() })
    );
  } catch {
    // site storage blocked: the callback can't be matched to the connect
  }
};

// The connect a callback answers: only when the callback carries one of the
// params that connect's platform marks its callbacks with
export const readConnectCallback = (
  searchParams: Record<string, any>
): ConnectCallback | undefined => {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) || 'null');
    const markers: string[] = stored?.markerParams?.length
      ? stored.markerParams
      : [stored?.codeParam];
    return stored?.state &&
      Date.now() - stored.startedAt < MAX_AGE &&
      markers.some((param) => !!param && param in (searchParams || {}))
      ? stored
      : undefined;
  } catch {
    return undefined;
  }
};

export const forgetConnectCallback = () => {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // site storage blocked: nothing was kept
  }
};
