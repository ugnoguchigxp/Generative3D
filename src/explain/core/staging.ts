import { check } from "./protocol";

// A cue refers to the stable order of actions, never to the list of shots.
// 0 is the opening. The show cue marks the raised page, not the arm's onset.
export const actors = [
	"counsel",
	"witness",
	"prosecutor",
	"judge",
	"defendant",
] as const;
export type Actor = (typeof actors)[number];
export type Cast = Partial<Record<Actor, Actor>>;
export const lengths = {
	show: 108,
	look: 12,
	back: 36,
	flinch: 27,
	surprised: 6,
	troubled: 6,
	grave: 6,
	shake: 44,
	cover: 43,
} as const;
export type Act = [
	Actor | "extras",
	keyof typeof lengths,
	number,
	number,
	(Actor | "paper")?,
];
export type Cut = [
	Actor | "room",
	"wide" | "medium" | "close" | "push",
	number,
	number,
];
export type Staging = {
	version: 1;
	stage: "court" | "frontier";
	cast: Cast;
	events: Act[];
	shots: Cut[];
};
export const fps = 24;
// The registered show movement lifts the page over 1.1 seconds.
export const raiseSeconds = 1.1;
export const startFrame = (act: Act[1], cue: number) =>
	act === "show" ? cue - raiseSeconds * fps : cue;
const actor = (x: unknown): x is Actor => actors.some((r) => r === x);
function frame(ref: number, lag: number, times: number[]) {
	check(
		Number.isInteger(ref) &&
			ref >= 0 &&
			ref < times.length &&
			Number.isInteger(lag) &&
			Math.abs(lag) <= 480,
		"動作番号か時刻を確認してください。",
	);
	return times[ref]! + lag;
}
export function schedule(p: Staging) {
	const times = [0],
		occupied = new Map<string, number>();
	let end = 0;
	for (const e of p.events) {
		check(Array.isArray(e));
		const [who, act, ref, lag, target] = e;
		check(
			typeof act === "string" &&
				Object.hasOwn(lengths, act) &&
				(actor(who) || (who === "extras" && act === "flinch")),
			"未登録の役または動作です。",
		);
		check(
			act === "look"
				? e.length === 5 &&
						(actor(target) || target === "paper") &&
						target !== who
				: e.length === 4,
		);
		const cue = frame(ref, lag, times);
		check(lag >= 0, "原因より先に反応することはできません。");
		const start = startFrame(act, cue);
		if (act === "show")
			check(
				who === "counsel" && start >= times[ref]!,
				"書類の提示は弁護人が27コマ目以降に行えます。",
			);
		const until = Math.ceil(start + lengths[act]) + (who === "extras" ? 18 : 0);
		const track =
			who +
			(act === "look"
				? "eyes"
				: ["grave", "troubled", "surprised"].includes(act)
					? "face"
					: "body");
		check(
			start >= (occupied.get(track) ?? 0),
			"同じ部位の演技が重なっています。",
		);
		occupied.set(track, until);
		end = Math.max(end, until);
		times.push(cue);
	}
	const cuts: number[] = [];
	for (const s of p.shots) {
		check(Array.isArray(s) && s.length === 4);
		const [who, size, ref, lag] = s;
		check(
			who === "room"
				? size === "wide"
				: actor(who) && ["medium", "close", "push"].includes(size),
		);
		const t = frame(ref, lag, times);
		check(
			cuts.length ? t >= cuts.at(-1)! + 29 : t === 0,
			"最初のカットは0、次は29コマ以上空けてください。",
		);
		cuts.push(t);
	}
	// Changing only the edit must never retime a gesture.
	const frames = end ? Math.max(168, end + 16) : cuts.length ? 168 : 0;
	check(
		frames <= 480 && (!cuts.length || cuts.at(-1)! + 29 <= frames),
		"最後のカットを29コマ確保し、20秒以内にしてください。",
	);
	return { times, cuts, frames };
}
export function validateStaging(p: Staging) {
	check(
		p &&
			p.version === 1 &&
			Object.keys(p).length === 5 &&
			["court", "frontier"].includes(p.stage),
	);
	check(
		p.cast &&
			typeof p.cast === "object" &&
			!Array.isArray(p.cast) &&
			Object.entries(p.cast).every(([r, a]) => actor(r) && actor(a)) &&
			new Set(actors.map((r) => p.cast[r] ?? r)).size === actors.length,
		"登録済みの演者を重複なく配役してください。",
	);
	check(
		Array.isArray(p.events) &&
			p.events.length <= 12 &&
			Array.isArray(p.shots) &&
			p.shots.length <= 4 &&
			(!p.events.length || p.shots.length),
	);
	check(p.events.filter((e) => e?.[0] === "extras").length <= 1);
	return schedule(p);
}
export function shotAt(p: Staging, progress: number) {
	const { cuts, frames } = schedule(p);
	const pos = frames * progress;
	const i = cuts.findLastIndex((t) => t <= pos);
	const start = cuts[i]!;
	return {
		shot: p.shots[i]!,
		fraction: (pos - start) / ((cuts[i + 1] ?? frames) - start),
	};
}
