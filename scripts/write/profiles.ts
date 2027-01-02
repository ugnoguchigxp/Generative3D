/** A model can ask for a profile, but the saved work gets the registered actor's actual appearance. */
import { z } from "zod";
import type { Edit, Fault, Work } from "../../src/play";
import { name } from "../../src/play/script";
import { said } from "../../src/play/wrong";
import type { OnFile } from "../cast/form";
import { everybody, named } from "../cast/store";
import { aged, recast } from "../cast/swap";
import type { Asked } from "../../src/people/asked";
import { mentions } from "./catalog";

const reference = {
	profile: z
		.string()
		.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
		.max(120),
	age: z.int().min(0).max(120).optional(),
};
const displayName = z.string().min(1).max(60).optional();
export const addProfile = z.strictObject({
	op: z.literal("addProfile"),
	...reference,
	id: name.optional(),
	name: displayName,
});
export const castProfile = z.strictObject({
	op: z.literal("castProfile"),
	...reference,
	id: name,
	name: displayName,
});
type ProfileEdit = z.infer<typeof addProfile> | z.infer<typeof castProfile>;

export async function namedProfiles(text: string, work: Work) {
	const mentioned = mentions(text);
	const castNames = new Set(work.cast.map(({ name }) => name));
	const all = await everybody();
	return new Map(
		all
			.filter(
				({ id, names }) =>
					mentioned(id) ||
					names.some((name) => mentioned(name) || castNames.has(name)),
			)
			.map((profile) => [profile.id, profile]),
	);
}

export function described({ id, names, line, usual, variants }: OnFile) {
	return { id, names, line, usual, ages: Object.keys(variants) };
}

export function resolveProfiles(
	wanted: readonly (Edit | ProfileEdit)[],
	work: Work,
	profiles: ReadonlyMap<string, OnFile>,
) {
	const edits: Edit[] = [];
	const faults: Fault[] = [];
	const cast = new Map(
		work.cast.map(({ id, person }) => [id, person as Asked]),
	);
	for (const edit of wanted) {
		if (edit.op !== "addProfile" && edit.op !== "castProfile") {
			if (edit.op === "addCast") {
				const found = named([...profiles.values()], edit.person.name).filter(
					({ kind }) => kind !== "role",
				);
				if (found.length) {
					faults.push({
						step: 1,
						...said(
							"form",
							[
								edit.person.name,
								"use addProfile for the registered person, or report an ambiguous name in without",
							],
							found.map(({ id }) => id),
						),
					});
					continue;
				}
				if (edit.person.id)
					cast.set(edit.person.id, edit.person.person as Asked);
			}
			if (
				edit.op === "change" &&
				edit.id &&
				cast.has(edit.id) &&
				edit.set.person &&
				typeof edit.set.person === "object"
			)
				cast.set(edit.id, edit.set.person as Asked);
			if (edit.op === "remove") cast.delete(edit.id);
			edits.push(edit);
			continue;
		}
		const profile = profiles.get(edit.profile);
		const own = profile && aged(profile, edit.age);
		const part = edit.id && cast.get(edit.id);
		if (!own || (edit.op === "castProfile" && !part)) {
			faults.push({
				step: 1,
				...said("form", [
					edit.id ?? edit.profile,
					!profile
						? `unknown profile ${edit.profile}; use a listed ID or report it in without`
						: !own
							? `${edit.profile} has no registered appearance at that age; report it in without`
							: "a profile can only replace a cast member",
				]),
			});
			continue;
		}
		const person = recast(part || {}, own, "own");
		if (edit.id) cast.set(edit.id, person);
		if (edit.op === "addProfile") {
			edits.push({
				op: "addCast",
				person: {
					id: edit.id,
					name: edit.name ?? profile!.names[0]!,
					person,
				},
			});
		} else {
			edits.push({
				op: "change",
				id: edit.id,
				set: { person, ...(edit.name && { name: edit.name }) },
			});
		}
	}
	return { edits, faults };
}
