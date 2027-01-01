import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { SubmitButton } from "@/components/ui/submit-button";
import { signOut } from "@/features/account/actions/sign-out";
import { requireUser } from "@/server/auth";

export default async function AccountPage() {
  const user = await requireUser();

  return (
    <PageContainer size="narrow">
      <PageHeader
        title="Account and profile"
        description="Your Google email identifies your orders and shop memberships across Ebisu."
      />
      <Card>
        <CardHeader>
          <CardTitle>{user.name}</CardTitle>
          <CardDescription>{user.email}</CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="divide-y text-sm">
            <div className="flex items-center justify-between gap-4 py-2.5">
              <dt className="text-muted-foreground">Mobile number</dt>
              <dd className="font-mono tabular-nums">{user.mobile ?? "Not set"}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-2.5">
              <dt className="text-muted-foreground">Google email</dt>
              <dd className="truncate">{user.email}</dd>
            </div>
          </dl>
        </CardContent>
        <CardFooter className="justify-end">
          <form action={signOut}>
            <SubmitButton variant="outline" size="lg" pendingLabel="Signing out...">
              Sign out
            </SubmitButton>
          </form>
        </CardFooter>
      </Card>
    </PageContainer>
  );
}
