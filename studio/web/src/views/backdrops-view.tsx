import { useEffect, useRef, useState } from "react";
import { initial } from "@shared/stage/backdrops";
import { backdrops, type Backdrop } from "@shared/stage/gallery";
import { StudioHeader } from "../components/studio-header";
import { openBackdrop } from "../domains/stage/drawn/backdrop";
import { Playback } from "../domains/stage/preview-controls";
import { SceneryControls } from "../domains/stage/scenery-controls";

export function BackdropsView() {
	const [theme, select] = useState<Backdrop>(backdrops[0]);
	const [settings, change] = useState(initial);
	const [trip, restart] = useState(0);
	const host = useRef<HTMLDivElement>(null);
	const [failed, fail] = useState(false);
	const [paused, pause] = useState(
		() => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
	);
	const view = useRef<ReturnType<typeof openBackdrop> | null>(null);
	// The submarine normally defers a new destination until the next dive.
	const sight = settings.submarine.sight;
	useEffect(() => {
		fail(false);
		const layer = openBackdrop(host.current!, theme.id, () => fail(true));
		view.current = layer;
		return () => layer.close();
	}, [theme, trip, sight]);
	useEffect(() => view.current?.adjust(settings), [settings, theme, trip]);
	useEffect(() => view.current?.pause(paused), [paused, theme, trip, sight]);
	return (
		<main className="studio-menu">
			<StudioHeader title="Eumenes の背景" />
			<div className="sceneries">
				<div className="theme-list" role="group" aria-label="テーマ">
					{backdrops.map((item) => (
						<button
							key={item.id}
							type="button"
							aria-pressed={item === theme}
							onClick={() => select(item)}
						>
							<img src={item.image} alt="" />
							{item.name}
						</button>
					))}
				</div>
				<section aria-label="背景プレビュー" className="preview">
					<div className="landscape">
						<img src={theme.image} alt={theme.name + "の見本"} />
						<div ref={host} />
					</div>
					<div className="preview-caption">
						<div>
							<h2>{theme.name}</h2>
							<p>{theme.description}</p>
							{failed && (
								<p role="status">
									3D を表示できないため、静止画を表示しています。
								</p>
							)}
						</div>
						{!failed && <Playback paused={paused} onChange={pause} />}
					</div>
				</section>
				{failed ? (
					<button
						type="button"
						className="tool"
						onClick={() => restart(trip + 1)}
					>
						再試行
					</button>
				) : (
					<SceneryControls
						theme={theme}
						settings={settings}
						change={change}
						restart={() => restart(trip + 1)}
					/>
				)}
			</div>
		</main>
	);
}
