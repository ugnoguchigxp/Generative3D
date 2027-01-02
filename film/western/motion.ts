/** The timing of a theatrical prop reveal, flourish and return. Every channel can be sampled directly. */
import { smooth } from "../../src/algorithms/vector";
import { trajectory } from "../animation";

type Span = readonly [from: number, to: number];
export type WesternCues = {
	ready: Span;
	reveal: Span;
	duel?: { flash: number; lower: Span; fall?: number };
	flourish?: Span;
	turns?: number;
	stow: Span;
	toss?: number;
	release: Span;
};

const fastTurn = trajectory([
	[0, 0, 0],
	[0.14, 0.09, 1.14],
	[0.87, 0.91, 1.16],
	[1, 1, 0],
]);

export function checkCues(cues: WesternCues, duration: number) {
	const spans = [
		cues.ready,
		cues.reveal,
		...(cues.duel === undefined ? [] : [cues.duel.lower]),
		...(cues.flourish === undefined ? [] : [cues.flourish]),
		cues.stow,
		cues.release,
	];
	let end = 0;
	for (const span of spans) {
		const [from, to] = span ?? [];
		if (
			from === undefined ||
			to === undefined ||
			!Number.isFinite(duration) ||
			!Number.isFinite(from) ||
			!Number.isFinite(to) ||
			from < end ||
			to <= from ||
			to > duration
		)
			throw new RangeError(
				"腰への手、提示、回転、収納、手を離す順に秒を指定します",
			);
		end = to;
	}
	if (cues.duel) {
		const { flash, lower, fall = flash } = cues.duel;
		if (!Number.isFinite(flash) || flash < cues.reveal[1] || flash > lower[0])
			throw new RangeError(
				"閃光は抜いた直後、小道具を下ろし始める前に置きます",
			);
		if (!Number.isFinite(fall) || fall < flash || fall >= duration)
			throw new RangeError("倒れ始めは閃光以降に置きます");
	}
	if (
		cues.turns !== undefined &&
		(!Number.isSafeInteger(cues.turns) || cues.turns < 1)
	)
		throw new RangeError("回転数は正の整数で指定します");
	if (
		cues.toss !== undefined &&
		!(cues.stow[0] < cues.toss && cues.toss < cues.stow[1])
	)
		throw new RangeError("小道具が手を離れる時刻は収納区間の中に置きます");
}

export function westernMotion(second: number, cues: WesternCues) {
	const reach = smooth(...cues.ready, second);
	const release = smooth(...cues.release, second);
	const { stow, toss, turns = 1 } = cues;
	const stowing = smooth(...stow, second);
	const lifted = smooth(...cues.reveal, second) - stowing;
	const spinning = cues.flourish
		? turns === 1
			? smooth(...cues.flourish, second)
			: fastTurn(
					(second - cues.flourish[0]) / (cues.flourish[1] - cues.flourish[0]),
				)
		: 0;
	const roll = spinning * turns;
	const show = cues.flourish
		? smooth(cues.flourish[0] - 0.3, cues.flourish[0], second)
		: 0;
	const rollGrip = smooth(0, 0.16, roll) - smooth(turns - 0.21, turns, roll);
	const catches = cues.flourish ? second - cues.flourish[1] : 0;
	const give =
		toss === undefined
			? smooth(0, 0.065, catches) - smooth(0.065, 0.185, catches)
			: 0;
	const align =
		toss === undefined
			? smooth(0, 0.53, stowing)
			: smooth(stow[0] - 0.035, toss, second);
	const flight =
		toss === undefined
			? null
			: Math.max(0, Math.min(1, (second - toss) / (stow[1] - toss)));
	const lettingGo = flight === null ? 0 : smooth(0, 0.22, flight);
	const lower = cues.duel ? smooth(...cues.duel.lower, second) : 1;
	const after = cues.duel ? second - cues.duel.flash : -1;
	const accent = after < 0 ? 0 : 1 - smooth(0, 0.095, after);
	return {
		reach,
		release,
		lifted,
		stowing,
		align,
		flight,
		lettingGo,
		show,
		arc: Math.sin(Math.PI * spinning) * rollGrip,
		roll,
		rollGrip,
		drawPose: lifted * (1 - lower),
		accent,
		wrist:
			(Math.sin(2 * Math.PI * spinning) * (turns === 1 ? 1 : 0.48) -
				(turns === 1 ? 0 : 0.16 * Math.sin(2 * Math.PI * roll))) *
				rollGrip -
			0.42 * give,
		contact: reach * (1 - release) * (1 - lettingGo),
	};
}
