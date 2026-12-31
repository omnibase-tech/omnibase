import { CodeBlock } from "../code-block";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";

const useCases = [
	{
		key: "React",
		logo: "/icons/react.svg",
		language: "js",
		code: `import {
  Configuration,
  createClient,
} from '@omnibase/sdk'
import { useEffect, useState } from 'react'

const omnibase = createClient(
  new Configuration({
    basePath: import.meta.env.VITE_OMNIBASE_API_URL,
  })
)

export default function Pricing() {
  const [plans, setPlans] = useState([])

  useEffect(() => {
    omnibase.stripe.getStripeConfig()
      .then(({ config }) => setPlans(config.products))
  }, [])

  return <PlanList items={plans} />
}`,
	},
	{
		key: "Next",
		logo: "/icons/next.svg",
		language: "js",
		code: `import {
  Configuration,
  createClient,
} from '@omnibase/sdk'

const omnibase = createClient(
  new Configuration({
    basePath: process.env.OMNIBASE_API_URL,
  })
)

export default async function Page() {
  const { config } = await omnibase.stripe.getStripeConfig()

  return <PlanList items={config.products} />
}`,
	},
	{
		key: "Svelte",
		logo: "/icons/svelte.svg",
		language: "js",
		code: `<script>
  import {
    Configuration,
    createClient,
  } from '@omnibase/sdk'
  import { env } from '$env/dynamic/public'

  const omnibase = createClient(
    new Configuration({
      basePath: env.PUBLIC_OMNIBASE_API_URL,
    })
  )

  const plans = omnibase.stripe.getStripeConfig()
    .then(({ config }) => config.products)
</script>

{#await plans then items}
  <PlanList {items} />
{/await}`,
	},
	{
		key: "Vanilla",
		logo: "/icons/javascript.svg",
		language: "js",
		code: `import {
  Configuration,
  createClient,
} from '@omnibase/sdk'

const omnibase = createClient(
  new Configuration({
    basePath: import.meta.env.VITE_OMNIBASE_API_URL,
  })
)

const { config } = await omnibase.stripe.getStripeConfig()

for (const product of config.products) {
  const item = document.createElement('li')
  item.textContent = product.name
  document.querySelector('#plans').append(item)
}`,
	},
	{
		key: "Vue",
		logo: "/icons/vue.svg",
		language: "js",
		code: `<script setup>
import {
  Configuration,
  createClient,
} from '@omnibase/sdk'
import { ref, onMounted } from 'vue'

const omnibase = createClient(
  new Configuration({
    basePath: import.meta.env.VITE_OMNIBASE_API_URL,
  })
)

const plans = ref([])

onMounted(async () => {
  const { config } = await omnibase.stripe.getStripeConfig()
  plans.value = config.products
})
</script>

<template>
  <PlanList :items="plans" />
</template>`,
	},
	{
		key: "Nuxt",
		logo: "/icons/nuxt.svg",
		language: "js",
		code: `<script setup>
import {
  Configuration,
  createClient,
} from '@omnibase/sdk'

const omnibase = createClient(
  new Configuration({
    basePath: useRuntimeConfig().public.omnibaseApiUrl,
  })
)

const { data: plans } = await useAsyncData(
  'plans',
  async () => {
    const { config } = await omnibase.stripe.getStripeConfig()
    return config.products
  }
)
</script>

<template>
  <PlanList :items="plans" />
</template>`,
	},
];

export function UseCaseSection() {
	return (
		<section className="py-20 bg-muted/30">
			<div className="container mx-auto max-w-6xl px-4">
				<div className="grid grid-cols-1 gap-10 rounded-xl p-8 md:grid-cols-2 md:p-12">
					<div>
						<h2 className="text-3xl font-bold tracking-tight text-center sm:text-left sm:text-4xl">
							Use Omnibase with <br />
							<span className="text-muted-foreground">your framework</span>
						</h2>
						<p className="mt-4 text-lg text-muted-foreground text-center sm:text-left">
							The same SDK works everywhere. Here it shows the plans from your
							Stripe config on a pricing page.
						</p>
					</div>

					<div className="flex flex-col items-center gap-8">
						<Tabs defaultValue="React" className="w-full">
							<TabsList className="grid w-full grid-cols-6 min-h-16">
								{useCases.map((item) => (
									<TabsTrigger
										value={item.key}
										key={item.key}
										aria-label={item.key}
										className="group cursor-pointer p-4"
									>
										<span
											aria-hidden
											className="block h-6 w-6 bg-current text-[#aaaaaa] dark:text-[#888888] transition-colors duration-200 group-data-[state=active]:text-primary dark:group-data-[state=active]:text-primary"
											style={{
												maskImage: `url(${item.logo})`,
												WebkitMaskImage: `url(${item.logo})`,
												maskRepeat: "no-repeat",
												WebkitMaskRepeat: "no-repeat",
												maskPosition: "center",
												WebkitMaskPosition: "center",
												maskSize: "contain",
												WebkitMaskSize: "contain",
											}}
										/>
									</TabsTrigger>
								))}
							</TabsList>
							{Object.values(useCases).map(({ key, code, language }) => (
								<TabsContent key={key} value={key} className="mt-4">
									<CodeBlock code={code} language={language} />
								</TabsContent>
							))}
						</Tabs>
					</div>
				</div>
			</div>
		</section>
	);
}
