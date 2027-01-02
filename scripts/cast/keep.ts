/** The registry follows the works: a face that was put right in a work is put right here too. */
import type { Asked } from "../../src/people/asked";
import type { Part } from "./gather";
import { apart, merged, type OnFile } from "./form";

type Variants = OnFile["variants"];
type Look = { key?: string; age: number; asked: Asked };

/** All looks of one person as one base and what each age changes. A second look of the same age is "42b". */
export function kept(looks: readonly Look[]): {
	base: OnFile["base"];
	variants: Variants;
	keys: string[];
} {
	const { base, over } = apart(looks.map((it) => it.asked));
	const variants: Variants = {};
	const keys = looks.map(({ key, age }, i) => {
		const own = over[i]!;
		const free = [key ?? `${age}`, ..."bcdefghijklmnopqrstuvwxyz"].find(
			(name, n) => {
				const taken = variants[n ? age + name : name];
				return !taken || Bun.deepEquals(taken, own);
			},
		);
		if (!free) throw new Error(`${age} 歳の姿が多すぎます`);
		const name = /^[a-z]$/.test(free) ? age + free : free;
		variants[name] = own;
		return name;
	});
	return { base, variants, keys };
}

/** Whoever looks otherwise in a work than on file, as the works have them; nothing if all is the same. */
export function followed(it: OnFile, played: readonly Asked[]) {
	const looks: Look[] = Object.entries(it.variants).map(([key, over]) => ({
		key,
		age: parseInt(key),
		asked: merged(it.base, over) as Asked,
	}));
	const same = (a: Asked, b: Asked) => Bun.deepEquals(a, b);
	const news = played.filter(
		(asked) => !looks.some((look) => same(look.asked, asked)),
	);
	if (!news.length) return;
	// The look that no work has any longer gives way to the new one of its age. (What a picture was looked at for stays.)
	const usual = looks.findIndex(({ key }) => key === it.usual);
	for (const asked of news) {
		const age = Math.round((asked.age as number | undefined) ?? 40);
		const old = looks.find(
			(look) =>
				look.age === age &&
				!(it.card && look.key === it.usual) &&
				!it.card?.outfits?.some(
					(other) => other.age === age && other.costume === look.asked.costume,
				) &&
				!played.some((own) => same(own, look.asked)),
		);
		if (old) old.asked = asked;
		else looks.push({ age, asked });
	}
	const { base, variants, keys } = kept(looks);
	return { ...it, base, variants, usual: keys[usual] ?? keys[0]! };
}

const looksOf = (it: OnFile) =>
	Object.values(it.variants).map((over) => merged(it.base, over) as Asked);

/**
 * Who plays which part now. Somebody else in a part (./swap.ts) has a number and a face of their own;
 * the number alone tells nothing, for some of the works' people share one.
 */
export function assigned(all: readonly OnFile[], parts: readonly Part[]) {
	const looks = new Map(all.map((it) => [it.id, looksOf(it)]));
	const played = new Map(parts.map((it) => [it.role, it.person as Asked]));
	const roles = new Map<string, string[]>();
	const moved: { role: string; from?: string; to: string }[] = [];
	const gone: { role: string; from: string }[] = [];
	const strangers: { role: string; from?: string }[] = [];
	const give = (id: string, role: string) =>
		roles.set(id, [...(roles.get(id) ?? []), role]);
	const known = (role: string, from?: string) => {
		const asked = played.get(role)!;
		const to = all.filter(({ id }) =>
			looks
				.get(id)!
				.some(
					(own) =>
						own.seed === asked.seed && Bun.deepEquals(own.face, asked.face),
				),
		);
		if (to.length !== 1) strangers.push({ role, ...(from && { from }) });
		else {
			moved.push({ role, ...(from && { from }), to: to[0]!.id });
			give(to[0]!.id, role);
		}
	};
	const left = new Set(played.keys());
	for (const it of all)
		for (const role of it.roles ?? []) {
			left.delete(role);
			const asked = played.get(role);
			if (!asked) gone.push({ role, from: it.id });
			else if (looks.get(it.id)!.some(({ seed }) => seed === asked.seed))
				give(it.id, role);
			else known(role, it.id);
		}
	for (const role of left) known(role);
	return { roles, moved, gone, strangers, played };
}
