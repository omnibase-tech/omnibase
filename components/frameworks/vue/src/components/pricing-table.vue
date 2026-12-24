<template>
  <div data-omnibase="" :class="`w-full ${className || ''}`">
    <template v-if="showPricingToggle && hasMultipleIntervals">
      <div class="mb-4 flex justify-center" data-omnibase="">
        <div class="flex rounded-lg bg-muted p-1" data-omnibase="">
          <Button
            size="sm"
            :variant="selectedInterval === 'month' ? 'primary' : 'ghost'"
            :onClick="(event) => selectInterval('month')"
          >
            Monthly </Button
          ><Button
            size="sm"
            :variant="selectedInterval === 'year' ? 'primary' : 'ghost'"
            :onClick="(event) => selectInterval('year')"
          >
            Yearly
          </Button>
        </div>
      </div>
    </template>

    <div class="relative mx-auto max-w-7xl" data-omnibase="">
      <div
        data-omnibase=""
        :class="`mx-auto w-80 overflow-hidden ${
          sortedProducts.length > 3
            ? 'lg:w-[1008px]'
            : 'lg:w-auto lg:overflow-visible'
        }`"
      >
        <div
          data-omnibase=""
          :class="`flex items-stretch translate-x-[calc(var(--index)*-320px)] transition-transform duration-300 ease-in-out lg:gap-6 ${
            sortedProducts.length > 3
              ? 'lg:translate-x-[calc(var(--index)*-344px)]'
              : 'lg:translate-x-0 lg:justify-center'
          }`"
          :style="{
            '--index': carouselIndex,
          }"
        >
          <template
            :key="product.id"
            v-for="(product, index) in sortedProducts"
          >
            <div class="w-80 shrink-0" data-omnibase="">
              <template v-if="!!getDisplayedPrice(product)">
                <div class="flex h-full flex-col pb-6" data-omnibase="">
                  <div class="relative h-4 shrink-0" data-omnibase="">
                    <template v-if="!!product.ui?.badge">
                      <div
                        class="absolute top-0 left-1/2 z-10 -translate-x-1/2"
                        data-omnibase=""
                      >
                        <div
                          class="flex items-center gap-1 whitespace-nowrap rounded-full bg-primary px-3 py-1 text-sm font-medium text-primary-foreground shadow-md"
                          data-omnibase=""
                        >
                          <template v-if="product.ui?.badge === 'Most Popular'">
                            <svg
                              class="h-3 w-3"
                              viewBox="0 0 24 24"
                              fill="currentColor"
                              data-omnibase=""
                            >
                              <title data-omnibase="">star icon</title>
                              <path
                                d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 21 12 17.77 5.82 21 7 14.14 2 9.27l6.91-1.01L12 2z"
                                data-omnibase=""
                              ></path>
                            </svg>
                          </template>

                          {{ product.ui?.badge }}
                        </div>
                      </div>
                    </template>
                  </div>
                  <Card
                    :className="`flex w-full flex-1 flex-col transition-all duration-200 hover:shadow-lg ${
                      product.ui?.highlighted ? 'border-primary shadow-lg' : ''
                    } ${
                      selectedPriceId === getDisplayedPrice(product).id
                        ? 'ring-2 ring-primary'
                        : ''
                    }`"
                    ><CardHeader
                      ><CardTitle>{{
                        product.ui?.displayName || product.name
                      }}</CardTitle>
                      <template v-if="!!product.ui?.tagline">
                        <CardDescription>{{
                          product.ui?.tagline
                        }}</CardDescription>
                      </template> </CardHeader
                    ><CardContent
                      ><div class="text-center" data-omnibase="">
                        <div class="text-3xl font-bold" data-omnibase="">
                          {{ formatPrice(getDisplayedPrice(product)) }}
                        </div>
                        <template
                          v-if="
                            !!getDisplayedPrice(product)?.ui?.priceDisplay
                              ?.suffix
                          "
                        >
                          <div
                            class="text-xs text-muted-foreground"
                            data-omnibase=""
                          >
                            {{
                              getDisplayedPrice(product)?.ui?.priceDisplay
                                ?.suffix
                            }}
                          </div>
                        </template>

                        <div
                          class="text-sm text-muted-foreground"
                          data-omnibase=""
                        >
                          {{ formatBillingPeriod(getDisplayedPrice(product)) }}
                        </div>
                      </div>
                      <template
                        v-if="
                          (product.ui?.features?.length ?? 0) > 0 ||
                          (getDisplayedPrice(product).ui?.features?.length ??
                            0) > 0 ||
                          (getDisplayedPrice(product).ui?.limits?.length ?? 0) >
                            0
                        "
                      >
                        <div class="space-y-4" data-omnibase="">
                          <template
                            v-if="(product.ui?.features?.length ?? 0) > 0"
                          >
                            <div class="space-y-2" data-omnibase="">
                              <h4
                                class="text-sm font-medium uppercase tracking-wide text-muted-foreground"
                                data-omnibase=""
                              >
                                Features
                              </h4>
                              <ul class="space-y-2" data-omnibase="">
                                <template
                                  :key="feature"
                                  v-for="(feature, index) in getProductFeatures(
                                    product
                                  )"
                                >
                                  <li
                                    class="flex items-start gap-2"
                                    data-omnibase=""
                                  >
                                    <svg
                                      class="mt-0.5 h-4 w-4 shrink-0 text-green-500"
                                      viewBox="0 0 24 24"
                                      fill="none"
                                      stroke="currentColor"
                                      stroke-width="2"
                                      stroke-linecap="round"
                                      stroke-linejoin="round"
                                      data-omnibase=""
                                    >
                                      <title data-omnibase="">checkmark</title>
                                      <path
                                        d="M20 6 9 17l-5-5"
                                        data-omnibase=""
                                      ></path></svg
                                    ><span class="text-sm" data-omnibase="">{{
                                      feature
                                    }}</span>
                                  </li>
                                </template>
                              </ul>
                            </div>
                          </template>

                          <template
                            v-if="
                              (getDisplayedPrice(product).ui?.features
                                ?.length ?? 0) > 0
                            "
                          >
                            <div class="space-y-2" data-omnibase="">
                              <h4
                                class="text-sm font-medium uppercase tracking-wide text-muted-foreground"
                                data-omnibase=""
                              >
                                This Plan
                              </h4>
                              <ul class="space-y-2" data-omnibase="">
                                <template
                                  :key="feature"
                                  v-for="(feature, index) in getPriceFeatures(
                                    product
                                  )"
                                >
                                  <li
                                    class="flex items-start gap-2"
                                    data-omnibase=""
                                  >
                                    <svg
                                      class="mt-0.5 h-4 w-4 shrink-0 text-blue-500"
                                      viewBox="0 0 24 24"
                                      fill="none"
                                      stroke="currentColor"
                                      stroke-width="2"
                                      stroke-linecap="round"
                                      stroke-linejoin="round"
                                      data-omnibase=""
                                    >
                                      <title data-omnibase="">checkmark</title>
                                      <path
                                        d="M20 6 9 17l-5-5"
                                        data-omnibase=""
                                      ></path></svg
                                    ><span class="text-sm" data-omnibase="">{{
                                      feature
                                    }}</span>
                                  </li>
                                </template>
                              </ul>
                            </div>
                          </template>

                          <template
                            v-if="
                              (getDisplayedPrice(product).ui?.limits?.length ??
                                0) > 0
                            "
                          >
                            <div class="space-y-2" data-omnibase="">
                              <h4
                                class="text-sm font-medium uppercase tracking-wide text-muted-foreground"
                                data-omnibase=""
                              >
                                Usage Limits
                              </h4>
                              <ul class="space-y-1" data-omnibase="">
                                <template
                                  :key="limit.text"
                                  v-for="(limit, index) in getPriceLimits(
                                    product
                                  )"
                                >
                                  <li
                                    class="text-sm text-muted-foreground"
                                    data-omnibase=""
                                  >
                                    {{ limit.text || "" }}
                                  </li>
                                </template>
                              </ul>
                            </div>
                          </template>
                        </div>
                      </template> </CardContent
                    ><CardFooter
                      ><Button
                        size="lg"
                        :variant="
                          product.ui?.highlighted ? 'primary' : 'outline'
                        "
                        :onClick="
                          (event) =>
                            selectPrice(
                              getDisplayedPrice(product).id,
                              product.id
                            )
                        "
                        >{{ product.ui?.ctaText || "Choose Plan" }}</Button
                      ></CardFooter
                    ></Card
                  >
                </div>
              </template>
            </div>
          </template>
        </div>
      </div>
      <template v-if="sortedProducts.length > 1">
        <Button
          variant="ghost"
          size="icon"
          :className="`absolute top-1/2 left-0 z-10 -translate-x-2 -translate-y-1/2 border bg-background shadow-lg disabled:opacity-50 lg:-translate-x-4 ${
            sortedProducts.length > 3 ? '' : 'lg:hidden'
          }`"
          :onClick="(event) => previousSlide()"
          :disabled="carouselIndex === 0"
          ><svg
            class="h-5 w-5 lg:h-4 lg:w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            data-omnibase=""
          >
            <title data-omnibase="">previous icon</title>
            <path d="m15 18-6-6 6-6" data-omnibase=""></path></svg
        ></Button>
        <Button
          variant="ghost"
          size="icon"
          :onClick="(event) => nextSlide(sortedProducts.length - 1)"
          :disabled="carouselIndex >= sortedProducts.length - 1"
          ><svg
            class="h-5 w-5 lg:h-4 lg:w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            data-omnibase=""
          >
            <title data-omnibase="">next icon</title>
            <path d="m9 18 6-6-6-6" data-omnibase=""></path></svg
        ></Button>

        <template v-if="sortedProducts.length > 3">
          <Button
            variant="ghost"
            size="icon"
            :onClick="(event) => nextSlide(sortedProducts.length - 3)"
            :disabled="carouselIndex >= sortedProducts.length - 3"
            ><svg
              class="h-5 w-5 lg:h-4 lg:w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              data-omnibase=""
            >
              <title data-omnibase="">next icon</title>
              <path d="m9 18 6-6-6-6" data-omnibase=""></path></svg
          ></Button>
        </template>

        <div
          data-omnibase=""
          :class="`mt-6 flex justify-center space-x-2 ${
            sortedProducts.length > 3 ? '' : 'lg:hidden'
          }`"
        >
          <template
            :key="product.id"
            v-for="(product, index) in sortedProducts"
          >
            <button
              type="button"
              data-omnibase=""
              :class="`h-2 w-2 rounded-full transition-colors ${
                index === carouselIndex
                  ? 'bg-primary'
                  : 'bg-muted-foreground/30'
              } ${index > sortedProducts.length - 3 ? 'lg:hidden' : ''}`"
              @click="async (event) => goToSlide(index)"
              :aria-label="`Go to slide ${index + 1}`"
            ></button>
          </template>
        </div>
      </template>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";

import type { Price, Product } from "@omnibase/sdk";
import Button from "../base/button.vue";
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

export interface PricingTableProps {
  products: Product[];
  selectedPriceId?: string;
  onPriceSelect?: (priceId: string, productId: string) => void;
  className?: string;
  showPricingToggle?: boolean;
  defaultInterval?: "month" | "year";
}

export default defineComponent({
  name: "pricing-table",
  components: {
    Button: Button,
    Card: Card,
    CardHeader: CardHeader,
    CardTitle: CardTitle,
    CardDescription: CardDescription,
    CardContent: CardContent,
    CardFooter: CardFooter,
  },
  props: [
    "defaultInterval",
    "products",
    "onPriceSelect",
    "className",
    "showPricingToggle",
    "selectedPriceId",
  ],

  data() {
    return {
      selectedInterval: this.defaultInterval || "month",
      carouselIndex: 0,
    };
  },

  computed: {
    sortedProducts() {
      return [...(this.products || [])].sort(
        (a, b) => (a.ui?.sortOrder ?? 999) - (b.ui?.sortOrder ?? 999)
      );
    },
    hasMultipleIntervals() {
      return (this.products || []).some(
        (product) =>
          new Set((product.prices ?? []).map((price) => price.interval)).size >
          1
      );
    },
  },

  methods: {
    getDisplayedPrice(product: Product) {
      return (
        (product.prices ?? []).find(
          (price) => price.interval === this.selectedInterval
        ) || (product.prices ?? [])[0]
      );
    },
    getProductFeatures(product: Product) {
      return product.ui?.features ?? [];
    },
    getPriceFeatures(product: Product) {
      return this.getDisplayedPrice(product)?.ui?.features ?? [];
    },
    getPriceLimits(product: Product) {
      return this.getDisplayedPrice(product)?.ui?.limits ?? [];
    },
    selectPrice(priceId: string, productId: string) {
      this.onPriceSelect?.(priceId, productId);
    },
    selectInterval(interval: "month" | "year") {
      this.selectedInterval = interval;
      this.carouselIndex = 0;
    },
    previousSlide() {
      this.carouselIndex = Math.max(0, this.carouselIndex - 1);
    },
    nextSlide(maxIndex: number) {
      this.carouselIndex = Math.min(maxIndex, this.carouselIndex + 1);
    },
    goToSlide(index: number) {
      this.carouselIndex = index;
    },
    formatPrice,
    formatBillingPeriod,
  },
});
</script>