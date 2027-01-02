import { expect, it } from "bun:test";
import {
	assignChatVoices,
	chatLines,
	chatVoiceChoices,
	chatVoiceLabel,
	defaultChatVoices,
	type VoiceAssignment,
} from "./chat-speech";
import { profileOf, profiles } from "./chat-voices";
import { sample, type Work } from "./play";

const id = (i: number) => "part" + i;
const voice = (name: string) => "ja-JP-Chirp3-HD-" + name;
function script(
	people: { sex?: number; age?: number }[],
	...turns: number[][]
): Work {
	return {
		...sample,
		cast: people.map((person, i) => ({ id: id(i), name: "役" + i, person })),
		scenes: turns.map((order, s) => ({
			...sample.scenes[0]!,
			id: "scene" + s,
			beats: order.map((i, b) => ({
				id: "beat" + s + "-" + b,
				events: [
					{
						id: "line" + s + "-" + b,
						do: "say" as const,
						who: id(i),
						text: "はい。",
					},
				],
			})),
		})),
	};
}
const roles = (cast: VoiceAssignment[]) =>
	new Map(cast.map(({ role, voice }) => [role, voice]));

it("uses the documented Japanese voice groups for all orders of one to eight roles", () => {
	expect(profiles.filter((v) => v.sex === 1)).toHaveLength(16);
	expect(profiles.filter((v) => v.sex === -1)).toHaveLength(14);
	expect(new Set(defaultChatVoices).size).toBe(30);
	for (let n = 1; n <= 8; n++)
		for (let order = 0; order < 2 ** n; order++) {
			const people = Array.from({ length: n }, (_, i) => ({
				sex: (order >> i) & 1 ? 0.8 : -1,
			}));
			const work = script(
				people,
				people.map((_, i) => i),
			);
			const cast = assignChatVoices(work);
			expect(new Set(cast.map((it) => it.voice)).size).toBe(n + 1);
			expect(cast.slice(1).map((it) => profileOf(it.voice)?.sex)).toEqual(
				people.map((it) => (it.sex > 0 ? 1 : -1)),
			);
		}
});

it("separates peers in dialogue, uses age as a preference and ignores cast array order", () => {
	const work = script(
		[
			{ sex: 1, age: 12 },
			{ sex: 1, age: 70 },
			{ sex: -1, age: 42 },
			{ sex: -1, age: 42 },
		],
		[0, 1, 2, 3, 2, 3, 2],
	);
	const cast = roles(assignChatVoices(work));
	const hz = (i: number) => profileOf(cast.get(id(i))!)!.hz;
	expect(hz(0)).toBeGreaterThan(hz(1));
	expect(Math.abs(hz(2) - hz(3))).toBeGreaterThan(15);
	expect(
		roles(assignChatVoices({ ...work, cast: [...work.cast].reverse() })),
	).toEqual(cast);
});

it("weighs who answers whom, including narration in a role, without linking adjacent scenes", () => {
	const people = Array.from({ length: 3 }, () => ({ sex: 1, age: 46 }));
	const fixed = [
		{ role: id(0), voice: voice("Charon") },
		{ role: id(1), voice: voice("Orus") },
	];
	const reply = (first: number) => {
		const work = script(people, [first, 2, first, 2, first, 2], [1 - first]);
		const events = work.scenes[0]!.beats[1]!.events;
		events[0] = { do: "narrate", as: id(2), text: "答えた。", id: "as" };
		expect(chatLines(work)[1]!.who).toBe(id(2));
		const cast = assignChatVoices(work, fixed);
		for (const saved of fixed) expect(cast).toContainEqual(saved);
		return roles(cast).get(id(2));
	};
	expect(reply(0)).not.toBe(reply(1));
});

it("suggests a replacement for a saved mismatch but keeps every explicit choice", () => {
	const work = script(
		[
			{ sex: 1, age: 58 },
			{ sex: 1, age: 64 },
			{ sex: 1, age: 70 },
		],
		[0, 1, 0, 1, 0, 1, 2, 1],
	);
	const held = [
		{ role: null, voice: voice("Kore") },
		{ role: id(0), voice: voice("Charon") },
		{ role: id(1), voice: voice("Aoede") },
		{ role: id(2), voice: voice("Orus") },
	];
	expect(assignChatVoices(work, held)).toEqual(held);
	const choices = chatVoiceChoices(work, held, defaultChatVoices);
	const part = choices.find((r) => r.role === id(1))!;
	const next = roles(
		assignChatVoices(
			work,
			held.filter((r) => r.role !== id(1)),
		),
	).get(id(1))!;
	expect(part.suggested).toBe(next);
	expect(part.options[0]).toBe(next);
	expect(profileOf(next)?.sex).toBe(1);
	expect([voice("Charon"), voice("Orus")]).not.toContain(next);
	expect(choices[0]!.suggested).toBeUndefined();
	expect(chatVoiceLabel(voice("Future"))).toBe("Future");
});

it("reserves voices for speakers before silent and unspecified parts and never crosses groups on exhaustion", () => {
	const men = Array.from({ length: 17 }, () => ({ sex: 1 }));
	const work = script([{}, ...men], [17, 17, 17, 1]);
	const cast = assignChatVoices(work);
	const byRole = roles(cast);
	expect(byRole.has(id(17))).toBe(true);
	expect(byRole.has(id(0))).toBe(true);
	expect(cast).toHaveLength(18);
	for (const { role, voice } of cast)
		if (role !== null && role !== id(0)) expect(profileOf(voice)?.sex).toBe(1);
	const missing = chatVoiceChoices(work, cast, defaultChatVoices).find(
		(r) => !r.voice,
	)!;
	expect(missing.suggested).toBeUndefined();
	expect(
		roles(
			assignChatVoices(work, [
				...cast,
				{ role: missing.role, voice: voice("Leda") },
			]),
		).get(missing.role),
	).toBe(voice("Leda"));
	const women = Array.from({ length: 14 }, () => ({ sex: -1 }));
	const full = assignChatVoices(
		script(
			women,
			women.map((_, i) => i),
		),
	);
	expect(full).toHaveLength(15);
	expect(profileOf(full[0]!.voice)?.sex).toBe(1);
	expect(full.slice(1).every(({ voice }) => profileOf(voice)?.sex === -1)).toBe(
		true,
	);
});
