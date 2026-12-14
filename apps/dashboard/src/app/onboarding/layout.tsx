export default function OnboardingLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	return (
		<div className="mx-auto flex min-h-screen w-full max-w-3xl items-center justify-center p-6">
			{children}
		</div>
	);
}
