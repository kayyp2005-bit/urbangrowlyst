import { redirect } from "next/navigation";
import SignupForm from "./signup-form";

// Public self sign-up is closed: the agency creates client logins from
// the Agency Console (with a temporary password). The sign-up form is
// reachable only through a team invite link (/signup?invite=<token>),
// which is how an invited teammate creates their own login.
export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const rawInvite = params.invite;
  const invite = Array.isArray(rawInvite) ? rawInvite[0] : rawInvite;
  if (!invite?.trim()) {
    redirect("/login");
  }
  return <SignupForm />;
}
