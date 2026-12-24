# Components

Component library built once with [Mitosis](https://mitosis.builder.io), styled with [Basecoat](https://basecoatui.com) + Tailwind, and compiled to React, Vue and Svelte. Storybook shows the React output.

```
components/
├─ mitosis/               source of truth: *.lite.tsx + styles.css
│  ├─ src/
│  │  ├─ base/            primitives (button.lite.tsx, select.lite.tsx, ...)
│  │  └─ components/      composed components
│  ├─ scripts/            clean.mjs, copy-barrels.mjs
│  └─ dist/styles.css     compiled Basecoat + Tailwind (generated)
├─ frameworks/
│  ├─ react/              generated src/ (never edit by hand)
│  ├─ vue/
│  └─ svelte/
└─ storybook/             stories for the React output
```

Grouped components live in their own folder with an `index.ts` barrel next to them (for example `base/card/`).

Everything in `frameworks/*/src` is generated. All changes go into `mitosis/src`.

## Adding a component

Six steps. The example is a `Select`, but the steps are the same for every component.

1. Find the Basecoat markup
2. Write the Mitosis source
3. Expose it in the framework packages
4. Build
5. Add a story
6. Use it in an app

---

## Step 1: Find the Basecoat markup

Basecoat installs into the Mitosis package, not the root `node_modules`:

```
components/mitosis/node_modules/basecoat-css/
├─ dist/components/<name>.css     class names for the component
├─ dist/styles/vega.css           theme: sizes, variants, colors
├─ dist/js/<name>.js              exists only if the component needs JavaScript
└─ templates/nunjucks/<name>.njk  example HTML markup
```

List every component Basecoat offers:

```bash
ls components/mitosis/node_modules/basecoat-css/dist/components
```

What to look for:

- **`dist/components/<name>.css`**: the selectors are the classes you put on your element. In `select.css`, `select.select` means `<select class="select">`.
- **`dist/styles/vega.css`**: search for the component. Selectors like `.btn[data-variant='outline']` and `.btn[data-size='sm']` show which attributes change the look. These become your `variant` and `size` props.
- **`dist/js/<name>.js`**: if this file exists, the component is driven by Basecoat's JavaScript, which rewires the DOM. That conflicts with React/Vue/Svelte re-rendering. Prefer a pure CSS variant if there is one, and ask before building the JavaScript-driven kind.
- **`templates/nunjucks/<name>.njk`**: the full HTML structure Basecoat expects (wrappers, roles, attributes). Copy the structure from here.

Basecoat's documentation website also shows copyable example HTML for each component.

Example: Basecoat has two selects.

- `<select class="select">`: native, CSS only. Use this one.
- `<div class="select">` with a button, popover and listbox: JavaScript-driven. Avoid in Mitosis.

---

## Step 2: Write the Mitosis source

Decide where the component goes:

- `mitosis/src/base/`: primitives.
- `mitosis/src/components/`: composed components.

A single-file component sits directly in that folder. A grouped component (like `alert/`, `card/` or `collapsible/`) gets its own folder with an `index.ts` barrel. `scripts/copy-barrels.mjs` copies each `mitosis/src/.../index.ts` to every framework, rewriting the extension for that framework.

Create `mitosis/src/base/select.lite.tsx`:

```tsx
import { For, Show } from "@builder.io/mitosis";

export interface SelectOption {
	value: string;
	label: string;
	disabled?: boolean;
}

export interface SelectProps {
	options: SelectOption[];
	value?: string;
	name?: string;
	id?: string;
	placeholder?: string;
	disabled?: boolean;
	onChange?: (value: string) => void;
}

export default function Select(props: SelectProps) {
	return (
		<select
			class="select"
			id={props.id}
			name={props.name}
			disabled={props.disabled}
			value={props.value ?? ""}
			onChange={(event) => props.onChange?.(event.target.value)}
		>
			<Show when={props.placeholder}>
				<option value="" disabled>
					{props.placeholder}
				</option>
			</Show>
			<For each={props.options}>
				{(option) => (
					<option
						key={option.value}
						value={option.value}
						disabled={option.disabled}
					>
						{option.label}
					</option>
				)}
			</For>
		</select>
	);
}
```

Rules for `.lite.tsx` files:

- Use `class`, not `className`.
- Use Mitosis's `<For>` and `<Show>` instead of `.map()` and `&&`.
- Props arrive as `props.x`, children as `props.children`.
- One default-exported component per file.
- Variants and sizes follow Basecoat's attributes (`data-variant`, `data-size`), as in `base/button.lite.tsx`.
- For internal state (for example an open dialog) use `useStore` from `@builder.io/mitosis`.

---

## Step 3: Expose it in the framework packages

Each `frameworks/*/package.json` exports the wildcards `./base/*` and `./components/*`, so **a new file under `base/` or `components/` needs no `package.json` change**.

A new folder with an `index.ts` barrel needs two explicit entries in `exports`, for the folder and for its contents:

- `./base/<name>`
- `./base/<name>/*`

Add them to the React, Vue and Svelte `package.json` files, following the existing `./base/alert` entries.

---

## Step 4: Build

```bash
bun run --cwd components/mitosis build
```

The build first runs `scripts/clean.mjs`, which deletes each `frameworks/*/src` so that renamed or removed components do not linger. It then generates `frameworks/{react,vue,svelte}/src/base/select.*`, compiles `mitosis/dist/styles.css`, scopes it so it cannot override the app (see [Theming](#theming)) and copies it into each framework folder.

To run only the cleanup:

```bash
bun run --cwd components/mitosis clean
```

After the first build of a new component, skim the generated Vue and Svelte versions. Mitosis sometimes handles unusual patterns differently there.

While developing, rebuild automatically on every change:

```bash
bun run --cwd components/mitosis dev
```

---

## Step 5: Add a story

A story is one saved state of a component ("default", "disabled", "with a value"). Stories are built from the component's props.

### 5.1 Read the props

Open the `.lite.tsx` file and look at its props interface. For `Select`: `options` (required), `value`, `name`, `id`, `placeholder`, `disabled`, `onChange`.

### 5.2 Map props onto the story file

| Prop kind                      | Where it goes                                |
| ------------------------------ | -------------------------------------------- |
| Required props (`options`)     | `args` in `meta`, so every story has them    |
| Props worth tweaking in the UI | `argTypes` with a control                    |
| A specific state               | its own story with only the args that differ |

### 5.3 The file

Create `storybook/stories/select.stories.tsx`:

```tsx
import Select from "@components/react/base/select";
import type { Meta, StoryObj } from "@storybook/react-vite";

const options = [
	{ value: "apple", label: "Apple" },
	{ value: "banana", label: "Banana" },
	{ value: "cherry", label: "Cherry", disabled: true },
];

const meta = {
	title: "Base/Select",
	component: Select,
	args: {
		options,
		placeholder: "Pick a fruit",
	},
	argTypes: {
		disabled: { control: "boolean" },
		placeholder: { control: "text" },
	},
} satisfies Meta<typeof Select>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithValue: Story = { args: { value: "banana" } };
export const Disabled: Story = { args: { disabled: true } };
```

Each `export const` becomes one entry in the Storybook sidebar. `Default: Story = {}` means "just the meta args".

### 5.4 Run it

```bash
bun run --cwd components/storybook dev
```

Storybook runs on <http://localhost:6006>. Rebuild with step 4 first if you changed the component.

### 5.5 How to make a good story

**Cover every prop and state.** Add one story per interesting state: default, each variant, each size, disabled, with a value, empty, error, long content. If you can set it with a prop, it deserves a story.

**Put shared props in `meta.args`.** Required props and sample data go there once. A story then only contains what makes it different from the default, which makes the differences easy to see.

**Choose the right control for each prop in `argTypes`.**

```ts
argTypes: {
	disabled: { control: "boolean" },
	placeholder: { control: "text" },
	variant: { control: "select", options: ["primary", "secondary", "outline"] },
	size: { control: "radio", options: ["sm", "default", "lg"] },
},
```

Use `select` or `radio` for union types (you must repeat the allowed values in `options`), `boolean` for flags, `text` for strings.

**Match the story names to the states.** Use clear names such as `Disabled`, `WithValue` and `LongLabel`, not `Story1`. The name appears in the sidebar and in the URL.

**Add a "show everything" story for components with variants.** One story that renders all variants side by side makes visual regressions obvious:

```tsx
const variants = [
	"primary",
	"secondary",
	"outline",
	"ghost",
	"link",
	"destructive",
] as const;

export const AllVariants: Story = {
	render: (args) => (
		<div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
			{variants.map((variant) => (
				<Button key={variant} {...args} variant={variant}>
					{variant}
				</Button>
			))}
		</div>
	),
};
```

**Show the controlled state for form components.** Inputs and selects are usually controlled by the parent. A story with real state proves that `onChange` and `value` work together:

```tsx
import { useState } from "react";

export const Controlled: Story = {
	render: (args) => {
		const [value, setValue] = useState("apple");
		return (
			<div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
				<Select {...args} value={value} onChange={setValue} />
				<span>Selected: {value}</span>
			</div>
		);
	},
};
```

**Keep stories realistic.** Use plausible labels and data, not "test" or "asdf". Stories double as documentation.

**Remember the Tailwind scope.** The Tailwind build only generates classes it finds in the files listed with `@source` in `mitosis/src/styles.css`, which is `*.lite.tsx`. A Tailwind class used only inside a story will not exist in the CSS. Use inline `style={{ ... }}` for story layout, or add the stories folder to `@source`.

**Stories only show the React build.** If a Vue or Svelte component looks wrong, check the generated file from step 4, because Storybook will not reveal it.

---

## Step 6: Use it in an app

Add the framework package as a dependency of the app (for example in `apps/<name>/package.json`):

```json
"dependencies": {
	"@components/react": "workspace:*"
}
```

Run `bun install` in the repository root, then:

```tsx
import Select from "@components/react/base/select";
import "@components/react/styles.css";

export function FruitPicker() {
	const [fruit, setFruit] = useState("");

	return (
		<Select
			options={[
				{ value: "apple", label: "Apple" },
				{ value: "banana", label: "Banana" },
			]}
			value={fruit}
			onChange={setFruit}
		/>
	);
}
```

Import `styles.css` once, at the root of the app (for example in `main.tsx`), **before the app's own CSS**. The app does not need Tailwind.

### Theming

The components use the shadcn variable names. Anything the app defines wins; anything it leaves out falls back to the Basecoat default:

```css
:root {
	--primary: oklch(58.7% 0.178 24.4);
	--primary-foreground: white;
	--radius: 10px;
}

.dark {
	--primary: oklch(59.1% 0.233 28.4);
}
```

- Tokens are overridden regardless of import order. Importing `styles.css` first also lets the app's Tailwind utilities win over ours.
- A variable set only in `:root` also applies in dark mode. Dark mode is active when `<html>` has the class `dark`.
- The font is inherited from the app, there is no variable to set.

This works because `scripts/scope-styles.mjs` rewrites the compiled CSS: tokens become zero-specificity defaults in `@layer theme`, `html` and `body` rules are removed, and the CSS reset is limited to elements with `data-omnibase`. A plugin in `mitosis.config.cjs` adds that attribute to every generated element.

Known limit: utility classes (`flex`, `hidden`, ...) are not prefixed, so they can still clash with utilities of the same name in the app.

Vue and Svelte work the same way with `@components/vue` and `@components/svelte`:

```vue
<script setup lang="ts">
import Select from "@components/vue/base/select";
import "@components/vue/styles.css";
</script>
```

```svelte
<script lang="ts">
	import Select from "@components/svelte/base/select";
	import "@components/svelte/styles.css";
</script>
```

Grouped components are imported through their barrel, for example `@components/react/base/alert`.
