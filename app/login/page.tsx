import { ssoEnabled, ssoPortalUrl } from '@/lib/cpw-sso';
import LoginForm from './form';

// Read SSO settings at request time (from the container env), not at build time.
export const dynamic = 'force-dynamic';

const SSO_ERRORS: Record<string, string> = {
  notlinked: 'Your CPW account is not linked to a user in this app. Ask an admin to add your work email.',
  failed: 'CPW sign-in failed. Please try again or use your username and password.',
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ ssoError?: string }> }) {
  const { ssoError } = await searchParams;
  const portalUrl = ssoPortalUrl();
  return (
    <LoginForm
      ssoUrl={portalUrl}
      ssoUnavailable={ssoEnabled() && !portalUrl}
      ssoError={ssoError ? SSO_ERRORS[ssoError] ?? SSO_ERRORS.failed : undefined}
    />
  );
}
