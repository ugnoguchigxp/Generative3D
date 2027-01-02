/** What is like a model by what is said of it: whoever writes what else there is has these to choose from, and not only what comes to mind. */
import { propNameOf } from "../play/japanese";
import { registered } from "../play/registered";

const COMMON = new Set(
	"with from that this they them their then than what which when where while into onto over under each either both upon once only have been such same some more most after before through there here about beside between against small large long that's hold held holds lies stands itself".split(
		" ",
	),
);
/** The words of what the code says in English, without their endings, and each two letters of its name in Japanese. */
const wordsOf = (own: string) => {
	const name = propNameOf(own).replace(/[、。（）\s]/g, "");
	return new Set([
		...(registered.props[own]!.means.toLowerCase().match(/[a-z]{3,}/g) ?? [])
			.filter((it) => !COMMON.has(it))
			.map((it) => it.replace(/(?:es|s|ed|ing)$/, "")),
		...[...name].slice(1).map((it, i) => name[i]! + it),
	]);
};
let index: Map<string, Set<string>> | undefined;
let times: Map<string, number> | undefined;

/** The props that share most of the rarer words with it. */
export function nearTo(own: string, most = 8) {
	index ??= new Map(
		Object.keys(registered.props).map((it) => [it, wordsOf(it)]),
	);
	if (!times) {
		times = new Map();
		for (const words of index.values())
			for (const it of words) times.set(it, (times.get(it) ?? 0) + 1);
	}
	const rare = (it: string) => Math.log(index!.size / times!.get(it)!);
	const mine = index.get(own)!;
	const named = (it: string) => registered.props[own]!.means.includes(it);
	return [...index]
		.filter(([it]) => it !== own)
		.map(([it, words]) => {
			const shared = [...words].filter((word) => mine.has(word));
			const much = shared.reduce((sum, word) => sum + rare(word), 0);
			return {
				own: it,
				much:
					it.length > 3 && named(it)
						? Infinity
						: much / Math.sqrt(words.size + 6),
			};
		})
		.sort((a, b) => b.much - a.much)
		.slice(0, most)
		.map((it) => it.own);
}
