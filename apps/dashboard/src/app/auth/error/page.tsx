import { ErrorForm } from "@omnibase/shadcn";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/server";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default async function ErrorPage({
	searchParams,
}: {
	searchParams: SearchParams;
}) {
	const params = await searchParams;
	const id = typeof params.id === "string" ? params.id : params.id?.[0];
	if (!id) redirect("/auth/login");

	const omnibase = await createClient();
	const error = await omnibase.auth.getAuthError({ id });
	if (!error) redirect("/auth/login");

	return (
		<div>
			<ErrorForm error={error} login_url="/auth/login" />
		</div>
	);
}
