import PricingTable from "@components/react/components/pricing-table";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { mockProducts } from "../mock/mock-products";

const meta = {
	title: "Components/PricingTable",
	component: PricingTable,
	args: {
		products: mockProducts,
		showPricingToggle: true,
		defaultInterval: "month",
	},
	parameters: {
		layout: "centered",
		docs: {
			description: {
				component:
					"A comprehensive pricing table component that displays products with their pricing options, features, and UI customizations. Supports highlighting, badges, custom pricing text, and flexible billing intervals.",
			},
		},
	},
	argTypes: {
		products: {
			description: "Array of products from Stripe configuration",
			control: false,
		},
		selectedPriceId: {
			description: "Currently selected price ID for highlighting",
			control: "text",
		},
		onPriceSelect: {
			description: "Callback fired when a price is selected",
			action: "price selected",
		},
		showPricingToggle: {
			description: "Show monthly/yearly toggle",
			control: "boolean",
		},
		defaultInterval: {
			description: "Default billing interval to display",
			control: "select",
			options: ["month", "year"],
		},
	},
} satisfies Meta<typeof PricingTable>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithSelectedPrice: Story = {
	args: { selectedPriceId: "pro_monthly" },
};

export const YearlyDefault: Story = { args: { defaultInterval: "year" } };

export const WithoutToggle: Story = { args: { showPricingToggle: false } };

export const SingleProduct: Story = {
	args: { products: mockProducts.slice(0, 1) },
};

// Three or fewer products render as a row instead of a carousel on desktop
export const ThreeProducts: Story = {
	args: { products: mockProducts.slice(0, 3) },
};

export const CustomStyling: Story = {
	args: { className: "max-w-6xl mx-auto" },
	decorators: [
		(Story) => (
			<div style={{ background: "#f9fafb", padding: 32 }}>
				<div style={{ textAlign: "center", marginBottom: 32 }}>
					<h1 style={{ fontSize: 30, fontWeight: 700, marginBottom: 8 }}>
						Choose Your Plan
					</h1>
					<p style={{ color: "#4b5563" }}>
						Select the perfect plan for your business needs
					</p>
				</div>
				<Story />
			</div>
		),
	],
};

export const CarouselExample: Story = {
	decorators: [
		(Story) => (
			<div style={{ background: "#f9fafb", padding: 32 }}>
				<div style={{ textAlign: "center", marginBottom: 32 }}>
					<h1 style={{ fontSize: 30, fontWeight: 700, marginBottom: 8 }}>
						Carousel Example
					</h1>
					<p style={{ color: "#4b5563" }}>
						6 products with carousel navigation (shows 3 at a time)
					</p>
				</div>
				<Story />
			</div>
		),
	],
};
