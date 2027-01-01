"use client";

import { Play } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";

type VideoProps = {
	id: string;
	title: string;
	thumbnail: string;
	length: string;
	priority?: boolean;
	className?: string;
};

export function Video({
	id,
	title,
	thumbnail,
	length,
	priority,
	className,
}: VideoProps) {
	const [playing, setPlaying] = useState(false);

	return (
		<div
			className={cn(
				"relative aspect-video w-full overflow-hidden rounded-xl border bg-black shadow-2xl",
				className,
			)}
		>
			{playing ? (
				<iframe
					src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
					title={title}
					allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
					referrerPolicy="strict-origin-when-cross-origin"
					allowFullScreen
					className="absolute inset-0 h-full w-full"
				/>
			) : (
				<button
					type="button"
					onClick={() => setPlaying(true)}
					aria-label={`Play video: ${title} (${length})`}
					className="group absolute inset-0 h-full w-full cursor-pointer"
				>
					<Image
						src={thumbnail}
						alt=""
						fill
						unoptimized
						priority={priority}
						className="object-cover"
					/>
					<span className="absolute bottom-[8%] left-[5%] flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-medium text-black shadow-lg transition-transform group-hover:scale-105 md:px-5 md:py-2.5 md:text-base">
						<Play className="h-4 w-4 fill-current" />
						Watch
						<span className="text-neutral-500">{length}</span>
					</span>
				</button>
			)}
		</div>
	);
}
