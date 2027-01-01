import { redirect } from "next/navigation";
import { EbisuMark } from "@/components/layout/ebisu-mark";
import { Alert } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { SubmitButton } from "@/components/ui/submit-button";
import { devSignIn } from "@/features/account/actions/dev-sign-in";
import { signIn } from "@/features/account/actions/sign-in";
import { devSignInEnabled } from "@/features/account/dev-sign-in";
import { getUser } from "@/server/auth";

export default async function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  if (await getUser()) redirect("/");
  const { error } = await searchParams;

  return (
    <main className="flex min-h-dvh flex-col justify-center px-page-x py-10 sm:px-6">
      <div className="mx-auto w-full max-w-narrow space-y-section">
        <div className="flex flex-col items-center text-center">
          <EbisuMark className="size-10" />
          <h1 className="mt-3 text-3xl font-semibold tracking-tight">Ebisu</h1>
          <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-muted-foreground">
            Campus merch from student organizations at Visayas State University.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Sign in to browse and order</CardTitle>
            <CardDescription>
              Use your Google account to view organization shops, place orders, and open pickup passes.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {error && (
              <Alert variant="destructive" title="Sign-in did not go through">
                Please try again with your Google account.
              </Alert>
            )}

            <form action={signIn}>
              <SubmitButton size="touch" pendingLabel="Opening Google sign-in..." className="w-full">
                Continue with Google
              </SubmitButton>
            </form>

            {devSignInEnabled() && (
              <>
                <Separator />
                <form action={devSignIn} className="grid gap-3">
                  <p className="text-xs font-medium text-muted-foreground">
                    Test accounts (development only)
                  </p>
                  <div className="grid gap-1.5">
                    <Label htmlFor="dev-email">Email</Label>
                    <Input id="dev-email" name="email" type="email" required autoComplete="username" />
                  </div>
                  <div className="grid gap-1.5">
                    <Label htmlFor="dev-password">Password</Label>
                    <Input
                      id="dev-password"
                      name="password"
                      type="password"
                      required
                      autoComplete="current-password"
                    />
                  </div>
                  <SubmitButton
                    variant="outline"
                    size="touch"
                    pendingLabel="Signing in..."
                    className="mt-1 w-full"
                  >
                    Sign in with password
                  </SubmitButton>
                </form>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
