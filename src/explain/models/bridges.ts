import { operations, check } from "../core/protocol";
import type { Domain } from "../core/session";
export const place = { A: "左島", B: "南岸", C: "北岸", D: "右島" };
export type Place = keyof typeof place;
export const places = Object.keys(place) as Place[];
export type Link = { id: string; between: string; name: string };
export const original: readonly Link[] = [
	{ id: "a", between: "AC", name: "左上の西側" },
	{ id: "b", between: "AC", name: "左上の東側" },
	{ id: "c", between: "AB", name: "左下の西側" },
	{ id: "d", between: "AB", name: "左下の東側" },
	{ id: "e", between: "AD", name: "中央" },
	{ id: "f", between: "CD", name: "右上" },
	{ id: "g", between: "BD", name: "右下" },
];
export type Town = {
	topic: "town";
	links: readonly Link[];
	start: Place | null;
	progress: number;
	selected: string;
};

for (const edge of original) Object.freeze(edge);
Object.freeze(original);
function incident(links: readonly Link[], v: Place) {
	return links.filter((link) => link.between.includes(v));
}
export function across(edge: Link, v: Place) {
	return edge.between.replace(v, "") as Place;
}
/** Only vertices with incident edges count. Parallel edges have distinct IDs. */
export function paths({
	links,
	start,
}: Pick<Town, "links" | "start" | "topic">) {
	const ids = new Set<string>();
	for (const edge of links) {
		const registered = original.find((x) => x.id === edge.id);
		check(
			!ids.has(edge.id) &&
				(registered
					? registered.between === edge.between
					: edge.id.length > 0 && pairs.some((p) => p === edge.between)),
			"橋のIDと両岸を確認してください。",
		);
		ids.add(edge.id);
	}
	const degree = (v: Place) => incident(links, v).length;
	const active = places.filter((v) => degree(v) > 0);
	const odd = active.filter((v) => degree(v) % 2 === 1);
	const connected = new Set<Place>();
	function visit(v: Place) {
		if (connected.has(v)) return;
		connected.add(v);
		for (const edge of incident(links, v)) visit(across(edge, v));
	}
	if (active[0]) visit(active[0]);
	const together = connected.size > 0 && connected.size === active.length;
	const starts = !together || odd.length > 2 ? [] : odd.length ? odd : active;
	const from = start ?? starts[0];
	// Hierholzer's algorithm in deterministic edge order.
	const used = new Set<string>(),
		route: Link[] = [];
	function walk(v: Place) {
		for (const edge of incident(links, v)) {
			if (used.has(edge.id)) continue;
			used.add(edge.id);
			walk(across(edge, v));
			route.push(edge);
		}
	}
	if (from && starts.includes(from)) walk(from);
	return { degree, together, odd, starts, from, route: route.reverse() };
}

export function routeName(m: Town) {
	const { from, route } = paths(m);
	if (!from || !route.length) return "";
	let at = from;
	return [
		place[at],
		...route.map((e) => {
			at = across(e, at);
			return `${e.id.toUpperCase()} → ${place[at]}`;
		}),
	].join(" → ");
}

export const pairs = ["AB", "AC", "AD", "BC", "BD", "CD"] as const;
export const pairName = (p: string) =>
	p
		.split("")
		.map((x) => place[x as Place])
		.join("〜");
const op = operations<Town>();
const ids = original.map((e) => e.id);
function reason(m: Town) {
	const p = paths(m);
	if (!p.together) return "橋が分断されているため、続けて全部を渡れません。";
	if (!p.starts.length)
		return "奇数本の橋が集まる地点が四つあります。出発と到着に使えるのは二地点までなので、一筆書きできません。";
	const names = p.starts.map((v) => place[v]).join("・");
	if (!p.route.length)
		return `指定した地点からは出発できません。${names}のいずれかを選んでください。`;
	return `奇数本の橋が集まる地点は${names}です。片方から出発して、もう片方で終わります。\n${routeName(m)}`;
}

export const town: Domain<Town> = {
	initial: () => ({
		topic: "town",
		links: original,
		start: null,
		progress: 0,
		selected: "",
	}),
	commands: {
		select: op.choice(
			"選ぶ橋。none は選択解除",
			[...ids, "h", "none"],
			(m, id) => {
				check(
					id === "none" || m.links.some((e) => e.id === id),
					"対象の橋を選んでください。",
				);
				return { ...m, selected: id === "none" ? "" : id };
			},
			true,
		),
		remove: op.choice("外す橋（選択した橋ならそのID）", ids, (m, id) => {
			check(
				m.links.length === 7 && m.links.some((e) => e.id === id),
				"別の橋を試すときは元の七本に戻してください。",
			);
			return {
				...m,
				links: Object.freeze(m.links.filter((e) => e.id !== id)),
				selected: "",
				progress: 0,
			};
		}),
		add: op.choice("二地点間に一本追加。地点IDは昇順", pairs, (m, between) => {
			check(m.links.length === 7, "追加する前に元の七本に戻してください。");
			return {
				...m,
				links: Object.freeze([
					...original,
					Object.freeze({ id: "h", name: "仮の橋", between }),
				]),
				selected: "h",
				progress: 0,
			};
		}),
		start: op.choice(
			"出発地点。autoは自動",
			[...places, "auto"] as const,
			(m, v) => {
				const start = v === "auto" ? null : v;
				return m.start === start ? m : { ...m, start, progress: 0 };
			},
		),
	},
	at: (m, progress) => ({ ...m, progress }),
	timeline: (m) => ({
		position: m.progress,
		end: paths(m).route.length,
		step: 0.05,
		loop: false,
		rate: 0.85,
		format: (v) => Math.floor(v) + " 本",
	}),
	context: (m) => {
		const added = m.links.find((x) => x.id === "h");
		const removed = original.find((x) => !m.links.some((e) => e.id === x.id));
		const delta = added
			? "・" + pairName(added.between) + "を追加"
			: removed
				? "・" + removed.name + "を削除"
				: "";
		return `橋${m.links.length}本${delta}・${m.start ? place[m.start] + "から" : "出発点は自動"}${m.selected ? "・選択 " + m.selected.toUpperCase() : ""}${m.progress ? "・" + Math.floor(m.progress) + "本通過" : ""}`;
	},
	summary: (m) => {
		const p = paths(m);
		return `${m.links.length}本　奇数の地点 ${p.odd.length}　${p.route.length ? "一筆書きできます" : p.starts.length ? "出発点を変更してください" : "一筆書きできません"}`;
	},
	describe(m, focus) {
		const rule = "途中の地点では、入る橋と出る橋が二本で一組になります。";
		if (focus === "hint") return rule + "奇数本の橋がある地点を数えましょう。";
		const prefix = m.selected
			? "橋 " + m.selected.toUpperCase() + " を選択中です。\n"
			: "";
		return prefix + (focus === "result" ? "" : rule + "\n") + reason(m);
	},
	playText: (m) => "通過した橋に順番が付きます。\n" + routeName(m),
	unavailable: "橋を一本変えて、出発できる地点を選んでください。",
	clarify:
		"どの橋でしょうか。英字を選ぶか「左上の西側を外す」のように指定してください。追加する場合は両端の地名が必要です。",
	unsupported:
		"この模型では七つの橋の一筆書きを調べます。橋の追加・削除や出発地点の変更を試せます。",
};
