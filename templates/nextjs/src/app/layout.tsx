import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
	title: "SaaS Starter",
	description: "B2B SaaS starter built on OmniBase",
};

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html lang="en" suppressHydrationWarning>
			<body className="min-h-screen font-sans antialiased">{children}</body>
		</html>
	);
}
