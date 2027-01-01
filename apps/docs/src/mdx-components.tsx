import { Step, Steps } from "fumadocs-ui/components/steps";
import { Tab, Tabs } from "fumadocs-ui/components/tabs";
import defaultMdxComponents from "fumadocs-ui/mdx";
import type { MDXComponents } from "mdx/types";
import { OpenAPIPage } from "@/components/api-page";
import { ChangelogEntry, ChangelogFilter } from "@/components/changelog-filter";
import { Video } from "@/components/video";

export function getMDXComponents(components?: MDXComponents): MDXComponents {
	return {
		...defaultMdxComponents,
		OpenAPIPage,
		Tab,
		Tabs,
		Step,
		Steps,
		ChangelogFilter,
		ChangelogEntry,
		Video,
		...components,
	};
}
