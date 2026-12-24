"use client";
import * as React from "react";
import { useState } from "react";

export interface PricingTableProps {
  products: Product[];
  selectedPriceId?: string;
  onPriceSelect?: (priceId: string, productId: string) => void;
  className?: string;
  showPricingToggle?: boolean;
  defaultInterval?: "month" | "year";
}

import type { Price, Product } from "@omnibase/sdk";
import Button from "../base/button";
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

function PricingTable(props: PricingTableProps) {
  const [selectedInterval, setSelectedInterval] = useState(
    () => props.defaultInterval || "month"
  );

  const [carouselIndex, setCarouselIndex] = useState(() => 0);

  function sortedProducts() {
    return [...(props.products || [])].sort(
      (a, b) => (a.ui?.sortOrder ?? 999) - (b.ui?.sortOrder ?? 999)
    );
  }

  function hasMultipleIntervals() {
    return (props.products || []).some(
      (product) =>
        new Set((product.prices ?? []).map((price) => price.interval)).size > 1
    );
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
    props.onPriceSelect?.(priceId, productId);
  }

  function selectInterval(interval: "month" | "year") {
    setSelectedInterval(interval);
    setCarouselIndex(0);
  }

  function previousSlide() {
    setCarouselIndex(Math.max(0, carouselIndex - 1));
  }

  function nextSlide(maxIndex: number) {
    setCarouselIndex(Math.min(maxIndex, carouselIndex + 1));
  }

  function goToSlide(index: number) {
    setCarouselIndex(index);
  }

  return (
    <div data-omnibase="" className={`w-full ${props.className || ""}`}>
      {props.showPricingToggle && hasMultipleIntervals() ? (
        <div className="mb-4 flex justify-center" data-omnibase="">
          <div className="flex rounded-lg bg-muted p-1" data-omnibase="">
            <Button
              size="sm"
              className="rounded-md"
              variant={selectedInterval === "month" ? "primary" : "ghost"}
              onClick={(event) => selectInterval("month")}
            >
              Monthly
            </Button>
            <Button
              size="sm"
              className="rounded-md"
              variant={selectedInterval === "year" ? "primary" : "ghost"}
              onClick={(event) => selectInterval("year")}
            >
              Yearly
            </Button>
          </div>
        </div>
      ) : null}
      <div className="relative mx-auto max-w-7xl" data-omnibase="">
        <div
          data-omnibase=""
          className={`mx-auto w-80 overflow-hidden ${
            sortedProducts().length > 3
              ? "lg:w-[1008px]"
              : "lg:w-auto lg:overflow-visible"
          }`}
        >
          <div
            data-omnibase=""
            className={`flex items-stretch translate-x-[calc(var(--index)*-320px)] transition-transform duration-300 ease-in-out lg:gap-6 ${
              sortedProducts().length > 3
                ? "lg:translate-x-[calc(var(--index)*-344px)]"
                : "lg:translate-x-0 lg:justify-center"
            }`}
            style={
              {
                "--index": carouselIndex,
              } as any
            }
          >
            {sortedProducts()?.map((product) => (
              <div className="w-80 shrink-0" data-omnibase="" key={product.id}>
                {!!getDisplayedPrice(product) ? (
                  <div className="flex h-full flex-col pb-6" data-omnibase="">
                    <div className="relative h-4 shrink-0" data-omnibase="">
                      {!!product.ui?.badge ? (
                        <div
                          className="absolute top-0 left-1/2 z-10 -translate-x-1/2"
                          data-omnibase=""
                        >
                          <div
                            className="flex items-center gap-1 whitespace-nowrap rounded-full bg-primary px-3 py-1 text-sm font-medium text-primary-foreground shadow-md"
                            data-omnibase=""
                          >
                            {product.ui?.badge === "Most Popular" ? (
                              <svg
                                className="h-3 w-3"
                                viewBox="0 0 24 24"
                                fill="currentColor"
                                data-omnibase=""
                              >
                                <title data-omnibase="">star icon</title>
                                <path
                                  d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 21 12 17.77 5.82 21 7 14.14 2 9.27l6.91-1.01L12 2z"
                                  data-omnibase=""
                                />
                              </svg>
                            ) : null}
                            {product.ui?.badge}
                          </div>
                        </div>
                      ) : null}
                    </div>
                    <Card
                      className={`flex w-full flex-1 flex-col transition-all duration-200 hover:shadow-lg ${
                        product.ui?.highlighted
                          ? "border-primary shadow-lg"
                          : ""
                      } ${
                        props.selectedPriceId === getDisplayedPrice(product).id
                          ? "ring-2 ring-primary"
                          : ""
                      }`}
                    >
                      <CardHeader className="text-center">
                        <CardTitle className="text-xl font-bold">
                          {product.ui?.displayName || product.name}
                        </CardTitle>
                        {!!product.ui?.tagline ? (
                          <CardDescription className="text-base">
                            {product.ui?.tagline}
                          </CardDescription>
                        ) : null}
                      </CardHeader>
                      <CardContent className="flex-1 space-y-6">
                        <div className="text-center" data-omnibase="">
                          <div className="text-3xl font-bold" data-omnibase="">
                            {formatPrice(getDisplayedPrice(product))}
                          </div>
                          {!!getDisplayedPrice(product)?.ui?.priceDisplay
                            ?.suffix ? (
                            <div
                              className="text-xs text-muted-foreground"
                              data-omnibase=""
                            >
                              {
                                getDisplayedPrice(product)?.ui?.priceDisplay
                                  ?.suffix
                              }
                            </div>
                          ) : null}
                          <div
                            className="text-sm text-muted-foreground"
                            data-omnibase=""
                          >
                            {formatBillingPeriod(getDisplayedPrice(product))}
                          </div>
                        </div>
                        {(product.ui?.features?.length ?? 0) > 0 ||
                        (getDisplayedPrice(product).ui?.features?.length ?? 0) >
                          0 ||
                        (getDisplayedPrice(product).ui?.limits?.length ?? 0) >
                          0 ? (
                          <div className="space-y-4" data-omnibase="">
                            {(product.ui?.features?.length ?? 0) > 0 ? (
                              <div className="space-y-2" data-omnibase="">
                                <h4
                                  className="text-sm font-medium uppercase tracking-wide text-muted-foreground"
                                  data-omnibase=""
                                >
                                  Features
                                </h4>
                                <ul className="space-y-2" data-omnibase="">
                                  {getProductFeatures(product)?.map(
                                    (feature) => (
                                      <li
                                        className="flex items-start gap-2"
                                        data-omnibase=""
                                        key={feature}
                                      >
                                        <svg
                                          className="mt-0.5 h-4 w-4 shrink-0 text-green-500"
                                          viewBox="0 0 24 24"
                                          fill="none"
                                          stroke="currentColor"
                                          stroke-width="2"
                                          stroke-linecap="round"
                                          stroke-linejoin="round"
                                          data-omnibase=""
                                        >
                                          <title data-omnibase="">
                                            checkmark
                                          </title>
                                          <path
                                            d="M20 6 9 17l-5-5"
                                            data-omnibase=""
                                          />
                                        </svg>
                                        <span
                                          className="text-sm"
                                          data-omnibase=""
                                        >
                                          {feature}
                                        </span>
                                      </li>
                                    )
                                  )}
                                </ul>
                              </div>
                            ) : null}
                            {(getDisplayedPrice(product).ui?.features?.length ??
                              0) > 0 ? (
                              <div className="space-y-2" data-omnibase="">
                                <h4
                                  className="text-sm font-medium uppercase tracking-wide text-muted-foreground"
                                  data-omnibase=""
                                >
                                  This Plan
                                </h4>
                                <ul className="space-y-2" data-omnibase="">
                                  {getPriceFeatures(product)?.map((feature) => (
                                    <li
                                      className="flex items-start gap-2"
                                      data-omnibase=""
                                      key={feature}
                                    >
                                      <svg
                                        className="mt-0.5 h-4 w-4 shrink-0 text-blue-500"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        stroke-width="2"
                                        stroke-linecap="round"
                                        stroke-linejoin="round"
                                        data-omnibase=""
                                      >
                                        <title data-omnibase="">
                                          checkmark
                                        </title>
                                        <path
                                          d="M20 6 9 17l-5-5"
                                          data-omnibase=""
                                        />
                                      </svg>
                                      <span
                                        className="text-sm"
                                        data-omnibase=""
                                      >
                                        {feature}
                                      </span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            ) : null}
                            {(getDisplayedPrice(product).ui?.limits?.length ??
                              0) > 0 ? (
                              <div className="space-y-2" data-omnibase="">
                                <h4
                                  className="text-sm font-medium uppercase tracking-wide text-muted-foreground"
                                  data-omnibase=""
                                >
                                  Usage Limits
                                </h4>
                                <ul className="space-y-1" data-omnibase="">
                                  {getPriceLimits(product)?.map((limit) => (
                                    <li
                                      className="text-sm text-muted-foreground"
                                      data-omnibase=""
                                      key={limit.text}
                                    >
                                      {limit.text || ""}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            ) : null}
                          </div>
                        ) : null}
                      </CardContent>
                      <CardFooter>
                        <Button
                          className="w-full"
                          size="lg"
                          variant={
                            product.ui?.highlighted ? "primary" : "outline"
                          }
                          onClick={(event) =>
                            selectPrice(
                              getDisplayedPrice(product).id,
                              product.id
                            )
                          }
                        >
                          {product.ui?.ctaText || "Choose Plan"}
                        </Button>
                      </CardFooter>
                    </Card>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </div>
        {sortedProducts().length > 1 ? (
          <>
            <Button
              variant="ghost"
              size="icon"
              className={`absolute top-1/2 left-0 z-10 -translate-x-2 -translate-y-1/2 border bg-background shadow-lg disabled:opacity-50 lg:-translate-x-4 ${
                sortedProducts().length > 3 ? "" : "lg:hidden"
              }`}
              onClick={(event) => previousSlide()}
              disabled={carouselIndex === 0}
            >
              <svg
                className="h-5 w-5 lg:h-4 lg:w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                data-omnibase=""
              >
                <title data-omnibase="">previous icon</title>
                <path d="m15 18-6-6 6-6" data-omnibase="" />
              </svg>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden absolute top-1/2 right-0 z-10 -translate-y-1/2 border bg-background shadow-lg disabled:opacity-50 translate-x-2"
              onClick={(event) => nextSlide(sortedProducts().length - 1)}
              disabled={carouselIndex >= sortedProducts().length - 1}
            >
              <svg
                className="h-5 w-5 lg:h-4 lg:w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                data-omnibase=""
              >
                <title data-omnibase="">next icon</title>
                <path d="m9 18 6-6-6-6" data-omnibase="" />
              </svg>
            </Button>
            {sortedProducts().length > 3 ? (
              <Button
                variant="ghost"
                size="icon"
                className="hidden lg:inline-flex absolute top-1/2 right-0 z-10 -translate-y-1/2 border bg-background shadow-lg disabled:opacity-50 translate-x-4"
                onClick={(event) => nextSlide(sortedProducts().length - 3)}
                disabled={carouselIndex >= sortedProducts().length - 3}
              >
                <svg
                  className="h-5 w-5 lg:h-4 lg:w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  data-omnibase=""
                >
                  <title data-omnibase="">next icon</title>
                  <path d="m9 18 6-6-6-6" data-omnibase="" />
                </svg>
              </Button>
            ) : null}
            <div
              data-omnibase=""
              className={`mt-6 flex justify-center space-x-2 ${
                sortedProducts().length > 3 ? "" : "lg:hidden"
              }`}
            >
              {sortedProducts()?.map((product, index) => (
                <button
                  type="button"
                  data-omnibase=""
                  key={product.id}
                  className={`h-2 w-2 rounded-full transition-colors ${
                    index === carouselIndex
                      ? "bg-primary"
                      : "bg-muted-foreground/30"
                  } ${index > sortedProducts().length - 3 ? "lg:hidden" : ""}`}
                  onClick={(event) => goToSlide(index)}
                  aria-label={`Go to slide ${index + 1}`}
                />
              ))}
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}

export default PricingTable;
