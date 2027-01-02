/** Whether what the AI has made is played at once. It is heard as well, so somebody has to want it: then it is kept. */
import { useSyncExternalStore } from "react";

const KEY = "chat-autoplay";
const listeners = new Set<() => void>();

export const autoplays = () => localStorage.getItem(KEY) === "on";
function choose(on: boolean) {
	localStorage.setItem(KEY, on ? "on" : "off");
	for (const listener of listeners) listener();
}
export function watchAutoplay(listener: () => void) {
	const changed = ({ key }: StorageEvent) => {
		if (key === KEY || key === null) listener();
	};
	listeners.add(listener);
	window.addEventListener("storage", changed);
	return () => {
		listeners.delete(listener);
		window.removeEventListener("storage", changed);
	};
}

export function Autoplay() {
	const on = useSyncExternalStore(watchAutoplay, autoplays);
	return (
		<label
			className="autoplay"
			title="場面ができたら、すぐに音付きで再生します"
		>
			<input
				type="checkbox"
				checked={on}
				onChange={(event) => choose(event.target.checked)}
			/>
			自動再生
		</label>
	);
}
