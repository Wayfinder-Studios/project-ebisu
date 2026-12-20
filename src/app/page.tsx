import { signOut } from "@/features/account/actions/sign-out";
import { requireUser } from "@/server/auth";

export default async function HomePage() {
  const user = await requireUser();

  return (
    <main className="m-auto w-full max-w-sm p-6 text-center">
      <h1 className="text-2xl font-semibold">Hi, {user.name}</h1>
      <p className="mt-2">You&apos;re signed in as {user.email}.</p>
      <form action={signOut} className="mt-6">
        <button className="cursor-pointer rounded-lg border px-4 py-2">Sign out</button>
      </form>
    </main>
  );
}
