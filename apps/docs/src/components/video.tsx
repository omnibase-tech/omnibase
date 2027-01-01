"use client";

import { Play } from "lucide-react";
import { useState } from "react";

type VideoProps = {
	id: string;
	title: string;
	thumbnail: string;
	length: string;
};

export function Video({ id, title, thumbnail, length }: VideoProps) {
	const [playing, setPlaying] = useState(false);

	return (
		<div className="not-prose relative my-6 aspect-video w-full overflow-hidden rounded-xl border bg-black">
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
					<img
						src={thumbnail}
						alt=""
						className="absolute inset-0 h-full w-full object-cover"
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
