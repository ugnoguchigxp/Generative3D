import { z } from "zod";
import { name, readOut, voicedBy, type Work } from "./play";
import { profileOf, profiles, type ChatVoice } from "./chat-voices";
export {
	chatVoiceLabel,
	defaultChatVoice,
	defaultChatVoices,
} from "./chat-voices";

export const googleVoice = z
	.string()
	.regex(/^ja-JP-Chirp3-HD-[A-Za-z0-9]{1,40}$/);
export const chatRole = name.nullable();
export const voiceAssignment = z.strictObject({
	role: chatRole,
	voice: googleVoice,
});
export const chatVoiceCast = z.array(voiceAssignment).max(25);
export type VoiceAssignment = z.infer<typeof voiceAssignment>;

type Role = VoiceAssignment["role"];
type Speaker = {
	role: string;
	sex: number;
	age: number | undefined;
	lines: number;
	// Every shared scene counts once. Each handover in that scene counts again.
	together: Map<Role, number>;
};

function roleSex(person: Work["cast"][number]["person"]) {
	return typeof person.sex === "number" ? Math.sign(person.sex) : 0;
}

function speakers(work: Work) {
	const parts = new Map<string, Speaker>();
	for (const { id, person } of work.cast)
		parts.set(id, {
			role: id,
			sex: roleSex(person),
			age: typeof person.age === "number" ? person.age : undefined,
			lines: 0,
			together: new Map(),
		});
	const link = (a: Role, b: Role) => {
		if (a === null || a === b) return;
		const pairs = parts.get(a)?.together;
		if (pairs) pairs.set(b, (pairs.get(b) ?? 0) + 1);
	};
	for (const { beats } of work.scenes) {
		const present = new Set<Role>();
		let last: Role | undefined;
		for (const { events } of beats)
			for (const event of events) {
				if (event.do !== "say" && event.do !== "narrate") continue;
				const who = voicedBy(event) ?? null;
				const part = who === null ? undefined : parts.get(who);
				if (who !== null && !part) continue;
				if (part) part.lines++;
				if (last !== undefined) {
					link(who, last);
					link(last, who);
				}
				present.add(who);
				last = who;
			}
		for (const a of present) for (const b of present) link(a, b);
	}
	const all = [...parts.values()];
	const counts = new Map<number, number>();
	for (const { sex, lines } of all)
		if (lines) counts.set(sex, (counts.get(sex) ?? 0) + 1);
	return all.map((it) => ({ ...it, crowd: counts.get(it.sex) ?? 0 }));
}

// A casting preference, not an estimate of the speaker's age from their voice.
function targetPitch({ age, sex }: Speaker) {
	const youth = Math.max(0, Math.min(1, (70 - (age ?? 42)) / 55));
	return sex > 0 ? 130 + 48 * youth : 191 + 85 * youth;
}
const interval = (a: number, b: number) => 12 * Math.log2(a / b);

/** Penalize similar voices most strongly for frequent exchanges. Differences in range and
 * brightness also help when several characters of the same age need similar pitches. */
function cost(
	part: Speaker & { crowd: number },
	candidate: ChatVoice,
	cast: Map<Role, string>,
) {
	let penalty = 0.35 * interval(candidate.hz, targetPitch(part)) ** 2;
	// Spread a small group further apart. In a crowd reserve room for other speakers.
	const separation = part.crowd <= 3 ? 4 : part.crowd <= 6 ? 3 : 2;
	for (const [role, weight] of part.together) {
		const voice = cast.get(role);
		const other = voice && profileOf(voice);
		if (!other || other.sex !== candidate.sex) continue;
		const distance = Math.hypot(
			interval(other.hz, candidate.hz),
			0.6 * (other.span - candidate.span),
			0.45 * (other.brightness - candidate.brightness),
		);
		penalty += Math.log2(1 + weight) * Math.max(0, separation - distance) ** 2;
	}
	return penalty;
}

/** Sort the manual choices by the same criteria, holding all of the other voices fixed. */
export function chatVoiceChoices(
	work: Work,
	cast: readonly VoiceAssignment[],
	voices: readonly string[],
) {
	const chosen = new Map(cast.map(({ role, voice }) => [role, voice]));
	const used = new Set(chosen.values());
	return [null, ...speakers(work)].map((part) => {
		const role = part?.role ?? null;
		const voice = chosen.get(role);
		const ranked = voices
			.map((choice) => {
				const profile = profileOf(choice);
				const matches = part?.sex && profile?.sex === part.sex;
				const free = choice === voice || !used.has(choice);
				return {
					choice,
					score: !free
						? Infinity
						: matches
							? cost(part, profile, chosen)
							: Number.MAX_VALUE,
				};
			})
			.sort((a, b) => a.score - b.score);
		const best = ranked[0];
		return {
			role,
			voice,
			options: ranked.map((it) => it.choice),
			suggested:
				best && best.score < Number.MAX_VALUE ? best.choice : undefined,
		};
	});
}

/** Keep saved choices fixed. Optimize the speaking roles together before filling the silent parts.
 * An exhausted group leaves a role unvoiced until the user makes a choice. */
export function assignChatVoices(
	work: Work,
	inherited: readonly VoiceAssignment[] = [],
): VoiceAssignment[] {
	const roles = [null, ...work.cast.map(({ id }) => id)];
	const used = new Set<string>();
	const saved = new Map<Role, string>();
	const take = (role: Role, voice: string) => {
		const previous = saved.get(role);
		if (previous) used.delete(previous);
		saved.set(role, voice);
		used.add(voice);
	};
	for (const { role, voice } of inherited) {
		if (!roles.includes(role) || saved.has(role) || used.has(voice)) continue;
		take(role, voice);
	}
	if (saved.size < roles.length) {
		const parts = speakers(work);
		if (!saved.has(null)) {
			// Leave all female voices available if the scene needs every one of them.
			const free = profiles.filter((it) => !used.has(it.voice));
			const spare =
				free.filter((it) => it.sex === -1).length >
				parts.filter((it) => it.sex === -1 && !saved.has(it.role)).length;
			const narrator = spare ? free[0] : free.find((it) => it.sex === 1);
			take(null, (narrator ?? free[0]!).voice);
		}
		const open = parts
			.filter((part) => !saved.has(part.role))
			.sort((a, b) => b.lines - a.lines || a.role.localeCompare(b.role, "en"));
		for (const sex of [1, -1]) {
			const group = open.filter((it) => it.sex === sex);
			const pool = profiles.filter((it) => it.sex === sex);
			const choose = (part: (typeof group)[number]) => {
				let best: ChatVoice | undefined;
				let score = Infinity;
				for (const option of pool) {
					if (used.has(option.voice) && option.voice !== saved.get(part.role))
						continue;
					const next = cost(part, option, saved);
					if (next < score) {
						best = option;
						score = next;
					}
				}
				if (best) take(part.role, best.voice);
			};
			const speaking = group.filter((it) => it.lines > 0);
			for (const part of speaking) choose(part);
			// The first speaker can now take their partners into account, too.
			for (const part of speaking) choose(part);
			for (const part of group) if (!part.lines) choose(part);
		}
		for (const part of open)
			if (!part.sex)
				take(part.role, profiles.find((it) => !used.has(it.voice))!.voice);
	}
	return roles.flatMap((role) => {
		const voice = saved.get(role);
		return voice ? [{ role, voice }] : [];
	});
}

/** The reading can differ from the subtitle. A narrator can speak in somebody's voice. */
export function chatLines({ scenes, sound }: Work) {
	return scenes.flatMap(({ beats }) =>
		beats.flatMap(({ events }) =>
			events.flatMap((event) => {
				if (event.do !== "say" && event.do !== "narrate") return [];
				const { id, text, voice } = event;
				const read = readOut(text, sound?.dictionary, voice?.read).trim();
				return read
					? [{ id, text, read, who: voicedBy(event), loud: voice?.loud }]
					: [];
			}),
		),
	);
}
