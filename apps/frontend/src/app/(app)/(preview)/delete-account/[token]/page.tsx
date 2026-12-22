export const dynamic = 'force-dynamic';
import { Metadata } from 'next';
import { cookies } from 'next/headers';
import { isGeneralServerSide } from '@gitroom/helpers/utils/is.general.server.side';
import { sessionCookieName } from '@gitroom/helpers/subdomain/subdomain.management';
import { DeleteAccountLink } from '@gitroom/frontend/components/tidlly/settings/delete.account.link';

export const metadata: Metadata = {
  title: `${isGeneralServerSide() ? 'Tidlly' : 'Gitroom'} - Delete your account`,
  description: '',
};

// The link of the account deletion email (AuthService.sendDeletionLink)
export default async function Page(props: {
  params: Promise<{
    token: string;
  }>;
}) {
  const { token } = await props.params;
  const get = (await cookies()).get(sessionCookieName('auth'));
  return (
    <div className="flex flex-1 min-h-screen w-screen">
      <DeleteAccountLink token={token} logged={!!get?.name} />
    </div>
  );
}
