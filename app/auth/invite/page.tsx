//auth/invite/page.tsx

import { redirect } from "next/navigation";

export default async function InviteSignupRedirect({ 
  searchParams 
}: { 
  searchParams: Promise<{ ref?: string }> 
}) {
  const params = await searchParams;
  const ref = params?.ref;

  if (ref) {
    redirect(`/auth/signup?ref=${ref}`);
  }

  redirect('/auth/signup');
}