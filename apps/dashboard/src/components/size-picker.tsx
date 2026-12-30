import formatPrice from "@/lib/currency";
import { type PlanSize, sizeSummary } from "@/lib/plans";
import { RadioChoiceCard } from "./ui/radio-choice-card";
import { RadioGroup } from "./ui/radio-group";

interface SizePickerProps {
	idPrefix: string;
	sizes: PlanSize[];
	value: string;
	onChange: (id: string) => void;
	showPrices: boolean;
	currentId?: string;
}

export function SizePicker({
	idPrefix,
	sizes,
	value,
	onChange,
	showPrices,
	currentId,
}: SizePickerProps) {
	return (
		<RadioGroup
			value={value}
			onValueChange={onChange}
			className="flex flex-col gap-2"
		>
			{sizes.map((size) => (
				<RadioChoiceCard
					key={size.id}
					id={`${idPrefix}-${size.id}`}
					value={size.id}
					title={
						<div className="flex justify-between w-full">
							<span className="text-sm">
								{size.name}
								{size.id === currentId && (
									<span className="text-muted-foreground"> (current)</span>
								)}
							</span>
							{showPrices && size.rate ? (
								<span className="text-sm">
									{formatPrice(size.rate.monthly_cents)} / month
								</span>
							) : (
								size.included && <span className="text-sm">Included</span>
							)}
						</div>
					}
				>
					<span className="text-xs text-muted-foreground">
						{sizeSummary(size)}
					</span>
				</RadioChoiceCard>
			))}
		</RadioGroup>
	);
}
