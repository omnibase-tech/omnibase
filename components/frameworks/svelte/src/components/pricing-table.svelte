<script context="module" lang="ts">
  export interface PricingTableProps {
    products: Product[];
    selectedPriceId?: string;
    onPriceSelect?: (priceId: string, productId: string) => void;
    className?: string;
    showPricingToggle?: boolean;
    defaultInterval?: "month" | "year";
  }
</script>

<script lang="ts">
  import type { Price, Product } from "@omnibase/sdk";
  import Button from "../base/button.svelte";
  import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
  } from "../base/card";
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

  export let defaultInterval: PricingTableProps["defaultInterval"] = undefined;
  export let products: PricingTableProps["products"];
  export let onPriceSelect: PricingTableProps["onPriceSelect"] = undefined;
  export let className: PricingTableProps["className"] = undefined;
  export let showPricingToggle: PricingTableProps["showPricingToggle"] =
    undefined;
  export let selectedPriceId: PricingTableProps["selectedPriceId"] = undefined;
  function stringifyStyles(stylesObj) {
    let styles = "";
    for (let key in stylesObj) {
      const dashedKey = key.replace(/[A-Z]/g, function (match) {
        return "-" + match.toLowerCase();
      });
      styles += dashedKey + ":" + stylesObj[key] + ";";
    }
    return styles;
  }

  function getDisplayedPrice(product: Product) {
    return (
      (product.prices ?? []).find(
        (price) => price.interval === selectedInterval
      ) || (product.prices ?? [])[0]
    );
  }
  function getProductFeatures(product: Product) {
    return product.ui?.features ?? [];
  }
  function getPriceFeatures(product: Product) {
    return getDisplayedPrice(product)?.ui?.features ?? [];
  }
  function getPriceLimits(product: Product) {
    return getDisplayedPrice(product)?.ui?.limits ?? [];
  }
  function selectPrice(priceId: string, productId: string) {
    onPriceSelect?.(priceId, productId);
  }
  function selectInterval(interval: "month" | "year") {
    selectedInterval = interval;
    carouselIndex = 0;
  }
  function previousSlide() {
    carouselIndex = Math.max(0, carouselIndex - 1);
  }
  function nextSlide(maxIndex: number) {
    carouselIndex = Math.min(maxIndex, carouselIndex + 1);
  }
  function goToSlide(index: number) {
    carouselIndex = index;
  }
  $: sortedProducts = () => {
    return [...(products || [])].sort(
      (a, b) => (a.ui?.sortOrder ?? 999) - (b.ui?.sortOrder ?? 999)
    );
  };
  $: hasMultipleIntervals = () => {
    return (products || []).some(
      (product) =>
        new Set((product.prices ?? []).map((price) => price.interval)).size > 1
    );
  };

  let selectedInterval = defaultInterval || "month";
  let carouselIndex = 0;
</script>

<div class={`w-full ${className || ""}`}>
  {#if showPricingToggle && hasMultipleIntervals()}
    <div class="mb-4 flex justify-center">
      <div class="flex rounded-lg bg-muted p-1">
        <Button
          size="sm"
          className="rounded-md"
          variant={selectedInterval === "month" ? "primary" : "ghost"}
          onClick={(event) => selectInterval("month")}
        >
          Monthly
        </Button><Button
          size="sm"
          className="rounded-md"
          variant={selectedInterval === "year" ? "primary" : "ghost"}
          onClick={(event) => selectInterval("year")}
        >
          Yearly
        </Button>
      </div>
    </div>
  {/if}
  <div class="relative mx-auto max-w-7xl">
    <div
      class={`mx-auto w-80 overflow-hidden ${
        sortedProducts().length > 3
          ? "lg:w-[1008px]"
          : "lg:w-auto lg:overflow-visible"
      }`}
    >
      <div
        style={stringifyStyles({
          "--index": carouselIndex,
        })}
        class={`flex items-stretch translate-x-[calc(var(--index)*-320px)] transition-transform duration-300 ease-in-out lg:gap-6 ${
          sortedProducts().length > 3
            ? "lg:translate-x-[calc(var(--index)*-344px)]"
            : "lg:translate-x-0 lg:justify-center"
        }`}
      >
        {#each sortedProducts() as product (product.id)}
          <div class="w-80 shrink-0">
            {#if !!getDisplayedPrice(product)}
              <div class="flex h-full flex-col pb-6">
                <div class="relative h-4 shrink-0">
                  {#if !!product.ui?.badge}
                    <div class="absolute top-0 left-1/2 z-10 -translate-x-1/2">
                      <div
                        class="flex items-center gap-1 whitespace-nowrap rounded-full bg-primary px-3 py-1 text-sm font-medium text-primary-foreground shadow-md"
                      >
                        {#if product.ui?.badge === "Most Popular"}
                          <svg
                            class="h-3 w-3"
                            viewBox="0 0 24 24"
                            fill="currentColor"
                            ><title>star icon</title><path
                              d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 21 12 17.77 5.82 21 7 14.14 2 9.27l6.91-1.01L12 2z"
                            /></svg
                          >
                        {/if}{product.ui?.badge}
                      </div>
                    </div>
                  {/if}
                </div>
                <Card
                  className={`flex w-full flex-1 flex-col transition-all duration-200 hover:shadow-lg ${
                    product.ui?.highlighted ? "border-primary shadow-lg" : ""
                  } ${
                    selectedPriceId === getDisplayedPrice(product).id
                      ? "ring-2 ring-primary"
                      : ""
                  }`}
                  ><CardHeader className="text-center"
                    ><CardTitle className="text-xl font-bold"
                      >{product.ui?.displayName || product.name}</CardTitle
                    >
                    {#if !!product.ui?.tagline}
                      <CardDescription className="text-base"
                        >{product.ui?.tagline}</CardDescription
                      >
                    {/if}</CardHeader
                  ><CardContent className="flex-1 space-y-6"
                    ><div class="text-center">
                      <div class="text-3xl font-bold">
                        {formatPrice(getDisplayedPrice(product))}
                      </div>
                      {#if !!getDisplayedPrice(product)?.ui?.priceDisplay?.suffix}
                        <div class="text-xs text-muted-foreground">
                          {getDisplayedPrice(product)?.ui?.priceDisplay?.suffix}
                        </div>
                      {/if}
                      <div class="text-sm text-muted-foreground">
                        {formatBillingPeriod(getDisplayedPrice(product))}
                      </div>
                    </div>
                    {#if (product.ui?.features?.length ?? 0) > 0 || (getDisplayedPrice(product).ui?.features?.length ?? 0) > 0 || (getDisplayedPrice(product).ui?.limits?.length ?? 0) > 0}
                      <div class="space-y-4">
                        {#if (product.ui?.features?.length ?? 0) > 0}
                          <div class="space-y-2">
                            <h4
                              class="text-sm font-medium uppercase tracking-wide text-muted-foreground"
                            >
                              Features
                            </h4>
                            <ul class="space-y-2">
                              {#each getProductFeatures(product) as feature (feature)}
                                <li class="flex items-start gap-2">
                                  <svg
                                    class="mt-0.5 h-4 w-4 shrink-0 text-green-500"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    stroke-width="2"
                                    stroke-linecap="round"
                                    stroke-linejoin="round"
                                    ><title>checkmark</title><path
                                      d="M20 6 9 17l-5-5"
                                    /></svg
                                  ><span class="text-sm">{feature}</span>
                                </li>
                              {/each}
                            </ul>
                          </div>
                        {/if}
                        {#if (getDisplayedPrice(product).ui?.features?.length ?? 0) > 0}
                          <div class="space-y-2">
                            <h4
                              class="text-sm font-medium uppercase tracking-wide text-muted-foreground"
                            >
                              This Plan
                            </h4>
                            <ul class="space-y-2">
                              {#each getPriceFeatures(product) as feature (feature)}
                                <li class="flex items-start gap-2">
                                  <svg
                                    class="mt-0.5 h-4 w-4 shrink-0 text-blue-500"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    stroke-width="2"
                                    stroke-linecap="round"
                                    stroke-linejoin="round"
                                    ><title>checkmark</title><path
                                      d="M20 6 9 17l-5-5"
                                    /></svg
                                  ><span class="text-sm">{feature}</span>
                                </li>
                              {/each}
                            </ul>
                          </div>
                        {/if}
                        {#if (getDisplayedPrice(product).ui?.limits?.length ?? 0) > 0}
                          <div class="space-y-2">
                            <h4
                              class="text-sm font-medium uppercase tracking-wide text-muted-foreground"
                            >
                              Usage Limits
                            </h4>
                            <ul class="space-y-1">
                              {#each getPriceLimits(product) as limit (limit.text)}
                                <li class="text-sm text-muted-foreground">
                                  {limit.text || ""}
                                </li>
                              {/each}
                            </ul>
                          </div>
                        {/if}
                      </div>
                    {/if}</CardContent
                  ><CardFooter
                    ><Button
                      className="w-full"
                      size="lg"
                      variant={product.ui?.highlighted ? "primary" : "outline"}
                      onClick={(event) =>
                        selectPrice(getDisplayedPrice(product).id, product.id)}
                      >{product.ui?.ctaText || "Choose Plan"}</Button
                    ></CardFooter
                  ></Card
                >
              </div>
            {/if}
          </div>
        {/each}
      </div>
    </div>
    {#if sortedProducts().length > 1}
      <Button
        variant="ghost"
        size="icon"
        className={`absolute top-1/2 left-0 z-10 -translate-x-2 -translate-y-1/2 border bg-background shadow-lg disabled:opacity-50 lg:-translate-x-4 ${
          sortedProducts().length > 3 ? "" : "lg:hidden"
        }`}
        onClick={(event) => previousSlide()}
        disabled={carouselIndex === 0}
        ><svg
          class="h-5 w-5 lg:h-4 lg:w-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          ><title>previous icon</title><path d="m15 18-6-6 6-6" /></svg
        ></Button
      >
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden absolute top-1/2 right-0 z-10 -translate-y-1/2 border bg-background shadow-lg disabled:opacity-50 translate-x-2"
        onClick={(event) => nextSlide(sortedProducts().length - 1)}
        disabled={carouselIndex >= sortedProducts().length - 1}
        ><svg
          class="h-5 w-5 lg:h-4 lg:w-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          ><title>next icon</title><path d="m9 18 6-6-6-6" /></svg
        ></Button
      >

      {#if sortedProducts().length > 3}
        <Button
          variant="ghost"
          size="icon"
          className="hidden lg:inline-flex absolute top-1/2 right-0 z-10 -translate-y-1/2 border bg-background shadow-lg disabled:opacity-50 translate-x-4"
          onClick={(event) => nextSlide(sortedProducts().length - 3)}
          disabled={carouselIndex >= sortedProducts().length - 3}
          ><svg
            class="h-5 w-5 lg:h-4 lg:w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            ><title>next icon</title><path d="m9 18 6-6-6-6" /></svg
          ></Button
        >
      {/if}
      <div
        class={`mt-6 flex justify-center space-x-2 ${
          sortedProducts().length > 3 ? "" : "lg:hidden"
        }`}
      >
        {#each sortedProducts() as product, index (product.id)}
          <button
            type="button"
            class={`h-2 w-2 rounded-full transition-colors ${
              index === carouselIndex ? "bg-primary" : "bg-muted-foreground/30"
            } ${index > sortedProducts().length - 3 ? "lg:hidden" : ""}`}
            on:click={(event) => {
              goToSlide(index);
            }}
            aria-label={`Go to slide ${index + 1}`}
          />
        {/each}
      </div>
    {/if}
  </div>
</div>