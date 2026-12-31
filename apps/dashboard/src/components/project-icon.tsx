import { Cloud, CloudOff } from "lucide-react";

interface ProjectIconProps {
	cloud: boolean;
	className?: string;
}

export function ProjectIcon({ cloud, className }: ProjectIconProps) {
	const Icon = cloud ? Cloud : CloudOff;
	return (
		<Icon
			className={className}
			role="img"
			aria-label={cloud ? "In the cloud" : "Local only"}
		/>
	);
}
