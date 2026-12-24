import { For, Show, useMetadata, useStore } from "@builder.io/mitosis";
import type { Price, Product } from "@omnibase/sdk";
import Button from "../base/button.lite";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "../base/card";

useMetadata({ isAttachedToShadowDom: false });

export interface PricingTableProps {
	products: Product[];
	selectedPriceId?: string;
	onPriceSelect?: (priceId: string, productId: string) => void;
	className?: string;
	showPricingToggle?: boolean;
	defaultInterval?: "month" | "year";
}

const getCurrencySymbol = (currency: string): string => {
	const symbols: Record<string, string> = {
		USD: "$",
		EUR: "€",
		GBP: "£",
		JPY: "¥",
		CAD: "C$",
		AUD: "A$",
	};

	return symbols[currency] || currency;
};

const formatPrice = (price: Price): string => {
	const priceUI = price.ui || {};

	if (priceUI.priceDisplay?.customText) {
		return priceUI.priceDisplay.customText;
	}

	if (!price.amount) return "Free";

	const amount = price.amount / 100;
	const currency = (price.currency || "USD").toUpperCase();

	const formattedPrice =
		priceUI.priceDisplay?.showCurrency !== false
			? `${getCurrencySymbol(currency)}${amount.toFixed(2)}`
			: amount.toFixed(2);

	return formattedPrice;
};

const formatBillingPeriod = (price: Price): string => {
	const priceUI = price.ui || {};

	if (priceUI.billingPeriod) return priceUI.billingPeriod;

	if (price.interval) {
		const count = price.intervalCount || 1;

		return `per ${
			count === 1 ? price.interval : `${count} ${price.interval}s`
		}`;
	}

	return "one-time";
};

export default function PricingTable(props: PricingTableProps) {
	const state = useStore({
		selectedInterval: (props.defaultInterval || "month") as "month" | "year",
		carouselIndex: 0,

		get sortedProducts() {
			return [...(props.products || [])].sort(
				(a, b) => (a.ui?.sortOrder ?? 999) - (b.ui?.sortOrder ?? 999),
			);
		},

		get hasMultipleIntervals() {
			return (props.products || []).some(
				(product) =>
					new Set((product.prices ?? []).map((price) => price.interval)).size >
					1,
			);
		},

		getDisplayedPrice(product: Product): Price | undefined {
			return (
				(product.prices ?? []).find(
					(price) => price.interval === state.selectedInterval,
				) || (product.prices ?? [])[0]
			);
		},

		getProductFeatures(product: Product) {
			return product.ui?.features ?? [];
		},

		getPriceFeatures(product: Product) {
			return state.getDisplayedPrice(product)?.ui?.features ?? [];
		},

		getPriceLimits(product: Product) {
			return state.getDisplayedPrice(product)?.ui?.limits ?? [];
		},

		selectPrice(priceId: string, productId: string) {
			props.onPriceSelect?.(priceId, productId);
		},

		selectInterval(interval: "month" | "year") {
			state.selectedInterval = interval;
			state.carouselIndex = 0;
		},

		previousSlide() {
			state.carouselIndex = Math.max(0, state.carouselIndex - 1);
		},

		nextSlide(maxIndex: number) {
			state.carouselIndex = Math.min(maxIndex, state.carouselIndex + 1);
		},

		goToSlide(index: number) {
			state.carouselIndex = index;
		},
	});

	return (
		<div class={`w-full ${props.className || ""}`}>
			{/* Pricing interval toggle */}
			<Show when={props.showPricingToggle && state.hasMultipleIntervals}>
				<div class="mb-4 flex justify-center">
					<div class="flex rounded-lg bg-muted p-1">
						<Button
							variant={state.selectedInterval === "month" ? "primary" : "ghost"}
							size="sm"
							className="rounded-md"
							onClick={() => state.selectInterval("month")}
						>
							Monthly
						</Button>
						<Button
							variant={state.selectedInterval === "year" ? "primary" : "ghost"}
							size="sm"
							className="rounded-md"
							onClick={() => state.selectInterval("year")}
						>
							Yearly
						</Button>
					</div>
				</div>
			</Show>

			{/* One list for all screen sizes: a carousel below lg, and on lg only for more than three products */}
			<div class="relative mx-auto max-w-7xl">
				<div
					class={`mx-auto w-80 overflow-hidden ${
						state.sortedProducts.length > 3
							? "lg:w-[1008px]"
							: "lg:w-auto lg:overflow-visible"
					}`}
				>
					<div
						class={`flex items-stretch translate-x-[calc(var(--index)*-320px)] transition-transform duration-300 ease-in-out lg:gap-6 ${
							state.sortedProducts.length > 3
								? "lg:translate-x-[calc(var(--index)*-344px)]"
								: "lg:translate-x-0 lg:justify-center"
						}`}
						style={{ "--index": state.carouselIndex } as any}
					>
						<For each={state.sortedProducts}>
							{(product) => (
								<div key={product.id} class="w-80 shrink-0">
									<Show when={!!state.getDisplayedPrice(product)}>
										<div class="flex h-full flex-col pb-6">
											<div class="relative h-4 shrink-0">
												<Show when={!!product.ui?.badge}>
													<div class="absolute top-0 left-1/2 z-10 -translate-x-1/2">
														<div class="flex items-center gap-1 whitespace-nowrap rounded-full bg-primary px-3 py-1 text-sm font-medium text-primary-foreground shadow-md">
															<Show when={product.ui?.badge === "Most Popular"}>
																<svg
																	class="h-3 w-3"
																	viewBox="0 0 24 24"
																	fill="currentColor"
																>
																	<title>star icon</title>
																	<path d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 21 12 17.77 5.82 21 7 14.14 2 9.27l6.91-1.01L12 2z" />
																</svg>
															</Show>
															{product.ui?.badge}
														</div>
													</div>
												</Show>
											</div>

											<Card
												className={`flex w-full flex-1 flex-col transition-all duration-200 hover:shadow-lg ${
													product.ui?.highlighted
														? "border-primary shadow-lg"
														: ""
												} ${
													props.selectedPriceId ===
													state.getDisplayedPrice(product).id
														? "ring-2 ring-primary"
														: ""
												}`}
											>
												<CardHeader className="text-center">
													<CardTitle className="text-xl font-bold">
														{product.ui?.displayName || product.name}
													</CardTitle>
													<Show when={!!product.ui?.tagline}>
														<CardDescription className="text-base">
															{product.ui?.tagline}
														</CardDescription>
													</Show>
												</CardHeader>

												<CardContent className="flex-1 space-y-6">
													<div class="text-center">
														<div class="text-3xl font-bold">
															{formatPrice(state.getDisplayedPrice(product))}
														</div>
														<Show
															when={
																!!state.getDisplayedPrice(product)?.ui
																	?.priceDisplay?.suffix
															}
														>
															<div class="text-xs text-muted-foreground">
																{
																	state.getDisplayedPrice(product)?.ui
																		?.priceDisplay?.suffix
																}
															</div>
														</Show>
														<div class="text-sm text-muted-foreground">
															{formatBillingPeriod(
																state.getDisplayedPrice(product),
															)}
														</div>
													</div>

													<Show
														when={
															(product.ui?.features?.length ?? 0) > 0 ||
															(state.getDisplayedPrice(product).ui?.features
																?.length ?? 0) > 0 ||
															(state.getDisplayedPrice(product).ui?.limits
																?.length ?? 0) > 0
														}
													>
														<div class="space-y-4">
															<Show
																when={(product.ui?.features?.length ?? 0) > 0}
															>
																<div class="space-y-2">
																	<h4 class="text-sm font-medium uppercase tracking-wide text-muted-foreground">
																		Features
																	</h4>
																	<ul class="space-y-2">
																		<For
																			each={state.getProductFeatures(product)}
																		>
																			{(feature) => (
																				<li
																					key={feature}
																					class="flex items-start gap-2"
																				>
																					<svg
																						class="mt-0.5 h-4 w-4 shrink-0 text-green-500"
																						viewBox="0 0 24 24"
																						fill="none"
																						stroke="currentColor"
																						stroke-width="2"
																						stroke-linecap="round"
																						stroke-linejoin="round"
																					>
																						<title>checkmark</title>
																						<path d="M20 6 9 17l-5-5" />
																					</svg>
																					<span class="text-sm">{feature}</span>
																				</li>
																			)}
																		</For>
																	</ul>
																</div>
															</Show>

															<Show
																when={
																	(state.getDisplayedPrice(product).ui?.features
																		?.length ?? 0) > 0
																}
															>
																<div class="space-y-2">
																	<h4 class="text-sm font-medium uppercase tracking-wide text-muted-foreground">
																		This Plan
																	</h4>
																	<ul class="space-y-2">
																		<For each={state.getPriceFeatures(product)}>
																			{(feature) => (
																				<li
																					key={feature}
																					class="flex items-start gap-2"
																				>
																					<svg
																						class="mt-0.5 h-4 w-4 shrink-0 text-blue-500"
																						viewBox="0 0 24 24"
																						fill="none"
																						stroke="currentColor"
																						stroke-width="2"
																						stroke-linecap="round"
																						stroke-linejoin="round"
																					>
																						<title>checkmark</title>
																						<path d="M20 6 9 17l-5-5" />
																					</svg>
																					<span class="text-sm">{feature}</span>
																				</li>
																			)}
																		</For>
																	</ul>
																</div>
															</Show>

															<Show
																when={
																	(state.getDisplayedPrice(product).ui?.limits
																		?.length ?? 0) > 0
																}
															>
																<div class="space-y-2">
																	<h4 class="text-sm font-medium uppercase tracking-wide text-muted-foreground">
																		Usage Limits
																	</h4>
																	<ul class="space-y-1">
																		<For each={state.getPriceLimits(product)}>
																			{(limit) => (
																				<li
																					key={limit.text}
																					class="text-sm text-muted-foreground"
																				>
																					{limit.text || ""}
																				</li>
																			)}
																		</For>
																	</ul>
																</div>
															</Show>
														</div>
													</Show>
												</CardContent>

												<CardFooter>
													<Button
														className="w-full"
														variant={
															product.ui?.highlighted ? "primary" : "outline"
														}
														size="lg"
														onClick={() =>
															state.selectPrice(
																state.getDisplayedPrice(product).id,
																product.id,
															)
														}
													>
														{product.ui?.ctaText || "Choose Plan"}
													</Button>
												</CardFooter>
											</Card>
										</div>
									</Show>
								</div>
							)}
						</For>
					</div>
				</div>

				<Show when={state.sortedProducts.length > 1}>
					<Button
						variant="ghost"
						size="icon"
						className={`absolute top-1/2 left-0 z-10 -translate-x-2 -translate-y-1/2 border bg-background shadow-lg disabled:opacity-50 lg:-translate-x-4 ${
							state.sortedProducts.length > 3 ? "" : "lg:hidden"
						}`}
						onClick={() => state.previousSlide()}
						disabled={state.carouselIndex === 0}
					>
						<svg
							class="h-5 w-5 lg:h-4 lg:w-4"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							stroke-linecap="round"
							stroke-linejoin="round"
						>
							<title>previous icon</title>
							<path d="m15 18-6-6 6-6" />
						</svg>
					</Button>

					<Button
						variant="ghost"
						size="icon"
						className="lg:hidden absolute top-1/2 right-0 z-10 -translate-y-1/2 border bg-background shadow-lg disabled:opacity-50 translate-x-2"
						onClick={() => state.nextSlide(state.sortedProducts.length - 1)}
						disabled={state.carouselIndex >= state.sortedProducts.length - 1}
					>
						<svg
							class="h-5 w-5 lg:h-4 lg:w-4"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							stroke-linecap="round"
							stroke-linejoin="round"
						>
							<title>next icon</title>
							<path d="m9 18 6-6-6-6" />
						</svg>
					</Button>

					<Show when={state.sortedProducts.length > 3}>
						<Button
							variant="ghost"
							size="icon"
							className="hidden lg:inline-flex absolute top-1/2 right-0 z-10 -translate-y-1/2 border bg-background shadow-lg disabled:opacity-50 translate-x-4"
							onClick={() => state.nextSlide(state.sortedProducts.length - 3)}
							disabled={state.carouselIndex >= state.sortedProducts.length - 3}
						>
							<svg
								class="h-5 w-5 lg:h-4 lg:w-4"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								stroke-width="2"
								stroke-linecap="round"
								stroke-linejoin="round"
							>
								<title>next icon</title>
								<path d="m9 18 6-6-6-6" />
							</svg>
						</Button>
					</Show>

					<div
						class={`mt-6 flex justify-center space-x-2 ${
							state.sortedProducts.length > 3 ? "" : "lg:hidden"
						}`}
					>
						<For each={state.sortedProducts}>
							{(product, index) => (
								<button
									key={product.id}
									type="button"
									class={`h-2 w-2 rounded-full transition-colors ${
										index === state.carouselIndex
											? "bg-primary"
											: "bg-muted-foreground/30"
									} ${index > state.sortedProducts.length - 3 ? "lg:hidden" : ""}`}
									onClick={() => state.goToSlide(index)}
									aria-label={`Go to slide ${index + 1}`}
								/>
							)}
						</For>
					</div>
				</Show>
			</div>
		</div>
	);
}
