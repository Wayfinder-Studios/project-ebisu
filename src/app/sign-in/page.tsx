import { redirect } from "next/navigation";
import { devSignIn } from "@/features/account/actions/dev-sign-in";
import { signIn } from "@/features/account/actions/sign-in";
import { devSignInEnabled } from "@/features/account/dev-sign-in";
import { getUser } from "@/server/auth";

export default async function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  if (await getUser()) redirect("/");
  const { error } = await searchParams;

  return (
    <main className="m-auto w-full max-w-sm p-6 text-center">
      <h1 className="text-3xl font-semibold">Ebisu</h1>
      <p className="mt-2">Merch from student organizations at VSU.</p>
      {error && (
        <p role="alert" className="mt-6 text-red-700 dark:text-red-400">
          Sign-in didn&apos;t work. Please try again.
        </p>
      )}
      <form action={signIn} className="mt-6">
        <button className="w-full cursor-pointer rounded-lg bg-foreground px-4 py-3 font-medium text-background">
          Continue with Google
        </button>
      </form>
      {devSignInEnabled() && (
        <form action={devSignIn} className="mt-8 grid gap-2 border-t pt-6 text-left">
          <p className="text-sm">Test accounts (development only)</p>
          <label className="grid gap-1 text-sm">
            Email
            <input name="email" type="email" required autoComplete="username" className="rounded-lg border px-3 py-2 text-base" />
          </label>
          <label className="grid gap-1 text-sm">
            Password
            <input name="password" type="password" required autoComplete="current-password" className="rounded-lg border px-3 py-2 text-base" />
          </label>
          <button className="mt-2 cursor-pointer rounded-lg border px-4 py-3 font-medium">Sign in with password</button>
        </form>
      )}
    </main>
  );
}
