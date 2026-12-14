import { protectedRoute } from "@omnibase/nextjs/auth";
import { TenantCreator } from "@omnibase/shadcn";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/server";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

function AuthErrorBanner({ error }: { error?: string }) {
  if (!error) return null;

  return (
    <div className="mb-4 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
      Unable to complete the request. Please try again.
    </div>
  );
}

export default async function AuthPage({
  params,
  searchParams,
}: {
  params: Promise<{ flow: string[] }>;
  searchParams: SearchParams;
}) {
  const { flow: segments } = await params;
  const search = await searchParams;
  const flowType = segments?.[0];
  const authError =
    typeof search.auth_error === "string" ? search.auth_error : undefined;

  // TODO: Move onboarding to /onboarding
  if (flowType === "onboarding") {
    const session = await protectedRoute("/auth/login");
    const token = typeof search.token === "string" ? search.token : undefined;

    return (
      <div>
        <AuthErrorBanner error={authError} />
        <TenantCreator
          config={{
            createForm: {
              billingEmail: {
                defaultValue: session.identity?.traits.email,
              },
              organizationName: {
                defaultValue:
                  session.identity?.traits.name.first +
                  " " +
                  session.identity?.traits.name.last,
              },
            },
            joinForm: {
              token: {
                defaultValue: token,
              },
            },
          }}
          formActions={{
            createOrganizationAction: async (formData: FormData) => {
              "use server";

              const organizationName = formData
                .get("organizationName")
                ?.toString();
              const billingEmail = formData.get("billingEmail")?.toString();
              if (!organizationName || !billingEmail) return;

              const omnibase = await createClient();
              await omnibase.tenants.createTenant({
                name: organizationName,
                billingEmail: billingEmail,
                type: "organization",
              });

              redirect("/");
            },
            async joinOrganizationAction(formData) {
              "use server";
              const token = formData.get("token")?.toString();
              if (!token) return;

              const omnibase = await createClient();
              await omnibase.tenants.invites.acceptInvite({ token });

              redirect("/");
            },
          }}
        />
      </div>
    );
  }

  redirect("/auth/login");
}
