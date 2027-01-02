import {
	fps,
	lengths,
	schedule,
	startFrame,
	type Staging,
} from "../../../src/explain/core/staging";
import { smooth } from "../../../src/algorithms/vector";
import type { PersonNow } from "../../../src/play/scene";

// Evaluate from absolute time. Rewinding must not keep a future expression or gaze.
export function acting(p: Staging) {
	const { times, frames } = schedule(p);
	const entries = p.events
		.map(([who, what, , , target], i) => ({
			who,
			what,
			target,
			at: startFrame(what, times[i + 1]!) / fps,
			long: lengths[what] / fps,
		}))
		.sort((a, b) => a.at - b.at);
	function poseAt(pose: PersonNow, role: string, time: number) {
		for (const { who, what, target, at, long } of entries) {
			if (who !== role || time < at) continue;
			const since = time - at;
			switch (what) {
				case "look":
					pose.looks = {
						at: target!,
						before: pose.looks?.at,
						how: smooth(0, long, since),
					};
					break;
				case "surprised":
				case "troubled":
				case "grave":
					pose.feels = {
						mood: what,
						before: pose.feels?.mood ?? "calm",
						how: smooth(0, long, since),
						since,
						cue: at,
					};
					break;
				case "show":
					if (since < long)
						pose.use = {
							how: "show",
							what: "paper",
							on: "witness",
							since,
							long,
						};
					break;
				case "back":
				case "flinch":
					if (since < long) pose.startle = { how: what, since, long };
					break;
				case "shake":
				case "cover":
					if (since < long)
						pose.gesture = {
							how: what === "shake" ? "shake-head" : "face-palm",
							since,
							long,
						};
					break;
			}
		}
	}
	return {
		duration: frames / fps,
		poseAt,
		extras: entries.find((e) => e.who === "extras"),
	};
}
