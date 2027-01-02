import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Host } from "../stage/host";
import { ChatArtifact } from "./artifact";
import { Autoplay } from "./autoplay";

const subscribeNothing = () => () => {};
const noPlayback = () => undefined;
const poster = new URL("../../../assets/chat-stargazing.webp", import.meta.url)
	.href;

export function ChatExample() {
	const place = useRef<HTMLDivElement>(null);
	const [attempt, start] = useState(0);
	const [host, setHost] = useState<Host>();
	const [failed, fail] = useState(false);
	const now = useSyncExternalStore(
		host?.subscribe ?? subscribeNothing,
		host?.now ?? noPlayback,
	);
	const ready = now?.state === "ready";
	const unavailable =
		failed || now?.state === "failed" || now?.state === "lost";
	const loading = attempt > 0 && !ready && !unavailable;

	useEffect(() => {
		if (!attempt) return;
		const picture = place.current!;
		let here = true;
		let close: (() => void) | undefined;
		void import("../stage/drawn/chat-example")
			.then(({ openChatExample }) => {
				if (!here) return;
				const opened = openChatExample();
				const unmount = opened.mount(picture);
				close = () => {
					unmount();
					opened.close();
				};
				setHost(opened);
				opened.play();
			})
			.catch(() => {
				if (here) fail(true);
			});
		return () => {
			here = false;
			close?.();
		};
	}, [attempt]);

	return (
		<ChatArtifact title="見本 · 海辺の星見台">
			<div className="room chat-example">
				<div
					className="picture-place"
					data-state={now?.state ?? "empty"}
					ref={place}
				>
					{!ready && (
						<img
							className="chat-illustration"
							src={poster}
							alt="夕暮れの海辺に置いた望遠鏡"
						/>
					)}
				</div>
			</div>
			<div className="chat-playback">
				<div className="transport chat-example-controls">
					<button
						type="button"
						className="play primary"
						disabled={loading}
						onClick={() => {
							if (!host || unavailable) {
								fail(false);
								setHost(undefined);
								start(attempt + 1);
							} else if (now?.playing) host.stop();
							else host.play();
						}}
					>
						{now?.playing ? (
							<Pause className="icon" aria-hidden="true" />
						) : (
							<Play className="icon" aria-hidden="true" />
						)}
						{now?.playing ? "見本を止める" : "見本を再生"}
					</button>
					<input
						type="range"
						aria-label="見本の再生位置（秒）"
						min={0}
						max={now?.seconds || 1}
						step={0.1}
						value={now?.second ?? 0}
						disabled={!ready}
						onChange={(event) => host?.to(event.target.valueAsNumber)}
					/>
					{now && ready && (
						<span className="clock">
							{now.second.toFixed(1)} / {now.seconds.toFixed(1)} 秒
						</span>
					)}
					{(loading || unavailable) && (
						<span className="hint" role="status">
							{unavailable
								? "見本を再生できません。"
								: "見本を読み込んでいます…"}
						</span>
					)}
				</div>
				<div className="chat-playback-settings">
					<Autoplay />
				</div>
			</div>
		</ChatArtifact>
	);
}
