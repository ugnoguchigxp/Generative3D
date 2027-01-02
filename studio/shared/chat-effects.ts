import { z } from "zod";
import { name, type Work } from "./play";

export const actionPresets = {
	"steam-valve": "short hiss from a valve",
	"gear-tick": "a gear advancing by one tooth",
	"desk-bell": "a single tabletop bell",
	drips: "water dripping onto a surface",
	"relay-clicks": "a relay clicking shut",
} as const;
export const ambientPresets = {
	rain: "steady rain",
	stream: "a small stream over stones",
	"sea-waves": "waves washing up on a shore",
} as const;
export const musicPresets = {
	question: "gentle curiosity",
	thinking: "gradual discovery, building step by step",
	settled: "quiet confidence and resolution",
} as const;

const action = z.strictObject({
	kind: z.literal("action"),
	target: name,
	preset: z.enum(Object.keys(actionPresets) as (keyof typeof actionPresets)[]),
	after: z.number().min(-3).max(10).optional(),
	loud: z.number().min(-30).max(0).optional(),
});
const ambient = z.strictObject({
	kind: z.literal("ambient"),
	target: name,
	preset: z.enum(
		Object.keys(ambientPresets) as (keyof typeof ambientPresets)[],
	),
	loud: z.number().min(-30).max(0).optional(),
});
// A work has one score. Its key cannot be a scene or event name.
const score = z.literal("@music");
const music = z.strictObject({
	kind: z.literal("music"),
	target: score,
	preset: z.enum(Object.keys(musicPresets) as (keyof typeof musicPresets)[]),
});
const effect = z.discriminatedUnion("kind", [action, ambient, music]);
export const chatEffects = z.array(effect).max(80);
export type ChatEffect = z.infer<typeof effect>;
const clear = z.strictObject({
	kind: z.literal("clear"),
	target: z.union([name, score]),
});
const change = z.discriminatedUnion("kind", [action, ambient, music, clear]);
export const effectChanges = z.array(change).max(80);
export type EffectChange = z.infer<typeof change>;

export function readEffectChanges(value: unknown): EffectChange[] {
	if (!Array.isArray(value)) return [];
	return value.slice(0, 80).flatMap((item: unknown) => {
		const checked = change.safeParse(item);
		return checked.success ? [checked.data] : [];
	});
}

function effectTargets(work: Work) {
	const scenes = new Map(work.scenes.map(({ id, stage }) => [id, stage]));
	const actions = new Map(
		work.scenes.flatMap(({ beats }) =>
			beats.flatMap(({ events }) =>
				events.map(
					(event) =>
						[
							event.id,
							JSON.stringify([
								event.do,
								"who" in event && event.who,
								"what" in event && event.what,
							]),
						] as const,
				),
			),
		),
	);
	const music = new Map<string, boolean>();
	if (scenes.size) music.set(score.value, true);
	return { ambient: scenes, action: actions, music };
}

/** Revalidate inherited targets, then apply the sound choices for the new version. */
export function applyEffectChanges(
	before: Work,
	after: Work,
	current: readonly ChatEffect[],
	changes: readonly EffectChange[],
) {
	const old = effectTargets(before);
	const next = effectTargets(after);
	const result = new Map(
		current
			.filter(
				({ kind, target }) =>
					next[kind].has(target) &&
					next[kind].get(target) === old[kind].get(target),
			)
			.map((cue) => [cue.target, cue]),
	);
	for (const cue of changes) {
		if (cue.kind === "clear") result.delete(cue.target);
		else if (next[cue.kind].has(cue.target)) result.set(cue.target, cue);
	}
	return [...result.values()].slice(0, 80);
}
