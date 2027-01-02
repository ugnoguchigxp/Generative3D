/** Which cards become people on file, and what is only told anew of somebody whose looks stay. */
import type { Facts } from "./facts";
import { merged, type OnFile, person } from "./form";
import { type Card, card, told } from "./make";
import { plain } from "./store";

const page = (sources: readonly string[] = []) =>
	sources.find((it) => it.includes("wikidata.org"));

/** Who is on file twice: by the page they are on, by the face, or by the name of somebody known. (A student is in many
 * works, and so is a Haru: their names tell nothing.) */
export function twins(all: readonly OnFile[]) {
	const by = (why: string, of: (it: OnFile) => string | undefined) =>
		[...Map.groupBy(all, of)].flatMap(([key, who]) =>
			key !== undefined && who.length > 1 ? [{ why, who }] : [],
		);
	const known = ({ kind }: OnFile) => kind === "real" || kind === "legend";
	return [
		...by("同じ Wikidata", ({ sources }) => page(sources)),
		...by("同じ顔", (it) => {
			const { seed, sex, blend, origin, kinds, face } = merged(
				it.base,
				it.variants[it.usual]!,
			);
			return seed === undefined
				? undefined
				: JSON.stringify([seed, sex, blend, origin, kinds, face]);
		}),
		...by("同じ名前", ({ names }) => plain(names[0]!)).filter(({ who }) =>
			who.some(known),
		),
	].map(({ why, who }) => ({ why, ids: who.map(({ id }) => id) }));
}

export function sifted(
	written: readonly unknown[],
	all: readonly OnFile[],
	facts: ReadonlyMap<string, Facts>,
	{ again = false, force = false } = {},
) {
	const same: OnFile[] = [];
	const retold: OnFile[] = [];
	const fresh: Card[] = [];
	const wrong: { id: string; why: string }[] = [];
	const before = new Map(all.map((it) => [it.id, it]));
	// One page is one person, whatever they are called here.
	const owners = new Map(all.map((it) => [page(it.sources), it.id]));
	owners.delete(undefined);
	const seen = new Set<string>();
	for (const raw of written) {
		const read = card.safeParse(raw);
		const id = String((raw as { id?: unknown } | null)?.id ?? "?");
		const refuse = (why: string) => wrong.push({ id, why });
		if (!read.success) {
			refuse(
				read.error.issues
					.map((i) => `${i.path.join(".")} ${i.message}`)
					.join("; "),
			);
			continue;
		}
		const it = read.data;
		const was = before.get(id);
		const known = facts.get(id);
		const now = told(it, known);
		const owner = owners.get(page(known?.sources)) ?? id;
		if (seen.has(id)) refuse("同じ id のカードが2枚あります");
		// Of whoever is in a work, the work says how they look.
		else if (was?.roles?.length)
			refuse(
				"作品に出ている人です。作品の顔を直し、check --fix で合わせてください",
			);
		else if (was && !was.card && !force)
			refuse(
				"カードから作った人ではありません。今の姿を捨ててよければ --force を付けてください",
			);
		else if (it.kind === "real" && !known)
			refuse("先に fetch で事実を取ってください");
		else if (!now.names.length) refuse("names が要ります");
		else if (owner !== id) refuse(`${owner} と同じ人です`);
		else {
			if (again || !was || !Bun.deepEquals(was.card, now.card)) fresh.push(it);
			else {
				const { base, variants, usual, ...own } = was;
				if (Bun.deepEquals(own, now)) same.push(was);
				else retold.push(person.parse({ ...now, base, variants, usual }));
			}
			if (known) owners.set(page(known.sources), id);
		}
		seen.add(id);
	}
	return { same, retold, fresh, wrong };
}
