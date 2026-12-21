import { cookies } from 'next/headers';
import { customFetch } from '@gitroom/helpers/utils/custom.fetch.func';
import { sessionCookieName } from '@gitroom/helpers/subdomain/subdomain.management';

export const internalFetch = async (url: string, options: RequestInit = {}) => {
  const cookieStore = await cookies();
  return customFetch(
    { baseUrl: process.env.BACKEND_INTERNAL_URL! },
    cookieStore?.get(sessionCookieName('auth'))?.value!,
    cookieStore?.get(sessionCookieName('showorg'))?.value!
  )(url, options);
};
