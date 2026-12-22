import { Client } from "pg";

const tenantId = process.env.SEED_TENANT_ID;
if (!tenantId) {
	console.error("SEED_TENANT_ID is required");
	process.exit(1);
}

const connectionString =
	process.env.DATABASE_URL ??
	"postgresql://postgres:postgres@localhost:5432/db";

const client = new Client({ connectionString });

await client.connect();

try {
	const samples = [
		{
			name: "Website Redesign",
			description: "Marketing site refresh and new pricing page",
		},
		{
			name: "Mobile App",
			description: "React Native companion app for iOS and Android",
		},
	];

	for (const sample of samples) {
		await client.query(
			`INSERT INTO public.projects (tenant_id, name, description)
			 SELECT $1::uuid, $2, $3
			 WHERE NOT EXISTS (
				SELECT 1 FROM public.projects WHERE tenant_id = $1::uuid AND name = $2
			 )`,
			[tenantId, sample.name, sample.description],
		);
	}

	console.log(`Seeded ${samples.length} project(s) for tenant ${tenantId}`);
} finally {
	await client.end();
}
