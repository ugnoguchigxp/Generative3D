/** People on file: found by name, made from what was seen in a picture. See .agents/skills/film-people/SKILL.md. */
import { join, relative } from "node:path";
import { parseArgs, type ParseArgsOptionsConfig } from "node:util";
import { sifted, twins } from "./cast/enter";
import { type Facts, factsOf, forgotten, picturesOf } from "./cast/facts";
import type { Card } from "./cast/make";
import { askFor, type OnFile, person } from "./cast/form";
import { everybody, keep, named, tidy } from "./cast/store";
import type { Asked } from "../src/people/asked";
import { turn } from "./workshop";

const usage = `bun scripts/cast.ts find "名前" ["名前" …]      名前か別名が一致する人だけを返す
bun scripts/cast.ts fetch 名簿.tsv              1行に「id<Tab>ja:記事名」。事実と手がかりの絵を downloads/people/ に取る
bun scripts/cast.ts refs 名簿.tsv 組の名前        取った事実を1人1行で出し、手がかりの絵を10人ずつ1枚に並べる
bun scripts/cast.ts make カード.json … [--draw 名前]  カードから登録を作り、手がかりの絵と並べた一覧を出す。--again で変わりのない人も作り直す
bun scripts/cast.ts add 役の人.json              作品の役を登録する。姿は作品から写す
bun scripts/cast.ts draw 名前 id …              登録済みの人の一覧を描く
bun scripts/cast.ts who "独学で学者になった人" …   生涯や特徴から候補を5人出す。--limit=10 で人数
bun scripts/cast.ts text "着物 作家"            空白で区切った言葉が全部ある人を出す。通信しない。--limit=20 で人数
bun scripts/cast.ts index                      全員の全文索引と埋め込みをまとめて作る・新しくする。--text-only で全文だけ
bun scripts/cast.ts swap 作品 役の人 替える人       作品の写しを作り、役の姿だけを替える。--age=43 で年齢、--keep-clothes で役の衣装のまま
bun scripts/cast.ts choices                    カードに書ける髪型・服・出自・衣装の名前。--draw で髪型の絵も
bun scripts/cast.ts check [--fix]              名前の重なりと、作品との違いを調べる。--fix で登録を作品に合わせる`;
const flags: Record<string, ParseArgsOptionsConfig> = {
	who: { limit: { type: "string" } },
	text: { limit: { type: "string" } },
	index: { "text-only": { type: "boolean" } },
	swap: { age: { type: "string" }, "keep-clothes": { type: "boolean" } },
	make: {
		draw: { type: "string" },
		again: { type: "boolean" },
		force: { type: "boolean" },
	},
	choices: { draw: { type: "boolean" } },
	check: { fix: { type: "boolean" } },
};
type Flags = Record<string, unknown>;
const downloads = join(import.meta.dir, "../downloads/people");
const factsFile = (id: string) => Bun.file(join(downloads, id + ".json"));
const factsBy = async (ids: Iterable<string>) => {
	const all = new Map<string, Facts>();
	for (const id of ids)
		if (await factsFile(id).exists())
			all.set(id, (await factsFile(id).json()) as Facts);
	return all;
};

async function rowsOf(list: string) {
	const rows = (await Bun.file(list).text())
		.split("\n")
		.filter((it) => it.trim())
		.map((it) => it.split("\t").map((cell) => cell.trim()));
	for (const [id = ""] of rows)
		if (!person.shape.id.safeParse(id).success)
			throw new Error(
				`${list}: 「${id}」は id になりません（小文字の英数字と - だけ）`,
			);
	return rows;
}

/** Whoever bears the name, or has the id. One of them has to be meant. */
function theOne(all: readonly OnFile[], name: string) {
	const found = all.filter(({ id }) => id === name);
	if (!found.length) found.push(...named(all, name));
	if (found.length !== 1)
		throw new Error(
			found.length
				? `${name} は ${found.map(({ id }) => id).join("、")} のどれですか`
				: `${name} は登録がありません。film-people の手順で作れます`,
		);
	return found[0]!;
}

async function swap(work: string, was: string, by: string, flags: Flags) {
	const { placeOf, swapped } = await import("./cast/swap");
	const all = await everybody();
	const roles = all
		.filter((it) => it.id === was || named([it], was).length)
		.flatMap((it) => it.roles ?? [])
		.filter((role) => placeOf(role).work === work);
	if (!roles.length) throw new Error(`${work} に ${was} の役がありません`);
	const next = theOne(all, by);
	const age = flags.age === undefined ? undefined : Number(flags.age);
	if (age !== undefined && !(age >= 5 && age <= 85))
		throw new Error("--age は 5〜85 の年齢です");
	const { files, before, kept } = await swapped(roles, next, {
		...(age && { age }),
		clothes: flags["keep-clothes"] ? "part" : "own",
	});
	if (kept.length)
		console.log(
			`△ ${next.names[0]} には子どもの姿の登録がないので、子どもの役は元のまま: ${kept.join("、")}`,
		);
	if (!before.length) throw new Error("替えられる役がありません");
	console.log(
		`${was}（${roles.filter((it) => !kept.includes(it)).join("、")}）→ ${next.names[0]}`,
	);
	const [part] = before;
	const own = askFor(next).age;
	if (
		age === undefined &&
		roles.length === 1 &&
		part?.age &&
		own &&
		Math.abs(part.age - own) >= 15
	)
		console.log(
			`△ 役は${part.age}歳、替えた人は${own}歳の姿です。役の年齢にするなら --age=${part.age}`,
		);
	const sex = Math.sign((askFor(next).sex as number | undefined) ?? 0);
	if (
		before.some((it) => Math.sign((it.sex as number | undefined) ?? 0) !== sex)
	)
		console.log("△ 声は役のままです。合わなければ選び直してください");
	for (const [file, json] of files) {
		const to = `verification-reports/people/swap/${work}-${next.id}${file.startsWith("works/") ? "/" + file.split("/").pop()!.replace(".json", "") : ""}.json`;
		await Bun.write(to, JSON.stringify(json, null, "\t") + "\n");
		console.log("写し:", to);
		if (file.startsWith("scripts/"))
			console.log(`見る: bun scripts/play.ts ${to}`);
	}
}

async function refer(list: string, name: string) {
	const ids = (await rowsOf(list)).map(([id = ""]) => id);
	for (const id of ids) {
		const file = factsFile(id);
		if (!(await file.exists())) {
			console.log("✗", id, "先に fetch で事実を取ってください");
			continue;
		}
		const { names, born, died, dead, intro } = (await file.json()) as Facts;
		console.log(
			`${id}｜${names.slice(0, 4).join("、")}｜${born ?? "?"}〜${died ?? (dead ? "?" : "存命")}｜${intro.replace(/\s+/g, " ").slice(0, 420)}`,
		);
	}
	const { references } = await import("./cast/sheet");
	for (const file of await references(ids, name))
		console.log("手がかりの絵:", relative(process.cwd(), file));
}

/** One program at a time asks Wikimedia, and one takes pictures from it: several at once are all told to wait. */
async function inTurn<T>(
	place: "wikimedia" | "commons",
	work: () => Promise<T>,
) {
	const leave = await turn(place, 1);
	try {
		return await work();
	} finally {
		leave();
	}
}

/** What is here already is not asked for again, so that the same command goes on where it was stopped. */
async function fetchAll(list: string) {
	const rows = await rowsOf(list);
	const known = await factsBy(rows.map(([id = ""]) => id));
	for (const [id = "", title = ""] of rows) {
		const was = known.get(id);
		if (!was || was.asked === title) continue;
		// Another page may be of another person, whose picture and years are not to be taken for this one's.
		await forgotten(id);
		known.delete(id);
	}
	const left = rows.filter(([id = ""]) => !known.has(id));
	for (let first = 0; first < left.length; first += 40) {
		const some = left.slice(first, first + 40);
		let facts: Awaited<ReturnType<typeof factsOf>>;
		try {
			facts = await inTurn("wikimedia", () =>
				factsOf(some.map(([, title]) => title ?? "")),
			);
		} catch (error) {
			console.log(
				`△ 事実の残り ${left.length - first} 人（${error instanceof Error ? error.message : error}）。少し後で同じ命令を`,
			);
			break;
		}
		for (const [id = "", title = ""] of some) {
			const own = facts.get(title);
			if (!own || typeof own === "string") console.log("✗", id, title, own);
			else if (!own.human)
				console.log("✗", id, title, "1人の人物ではありません");
			else {
				await Bun.write(factsFile(id), JSON.stringify(own, null, "\t") + "\n");
				known.set(id, own);
			}
		}
	}
	const wanted = new Map<string, string>();
	for (const [id, { picture }] of known)
		if (picture) wanted.set(id, picture);
		else console.log("△", id, "絵がありません");
	const { missing } = await inTurn("commons", () => picturesOf(wanted));
	if (missing.length) console.log("△ 絵が取れない人:", missing.join(" "));
	console.log(
		`${rows.length} 人のうち、事実 ${known.size} 人、絵 ${wanted.size - missing.length} 人`,
	);
}

/** Three at a time, for two programs at most: the machine is not ours alone. */
async function madeOf(cards: Card[], facts: ReadonlyMap<string, Facts>) {
	if (!cards.length) return [];
	const leave = await turn("cast", 2, undefined, () =>
		console.log("ほかの人物の作成が終わるのを待っています"),
	);
	try {
		return await makeAll(cards, facts);
	} finally {
		leave();
	}
}
async function makeAll(cards: Card[], facts: ReadonlyMap<string, Facts>) {
	const left = [...cards];
	const made: OnFile[] = [];
	await Promise.all(
		Array.from({ length: Math.min(3, cards.length) }, async () => {
			const worker = new Worker(new URL("./cast/worker.ts", import.meta.url));
			try {
				for (let next = left.shift(); next; next = left.shift()) {
					const { id } = next;
					const answer = new Promise<{ made?: OnFile; wrong?: string }>(
						(resolve) => {
							worker.onmessage = ({ data }) => resolve(data);
							worker.onerror = ({ message }) => resolve({ wrong: message });
						},
					);
					worker.postMessage({ card: next, facts: facts.get(id) });
					const { made: one, wrong } = await answer;
					if (!one) {
						console.log("✗", id, wrong);
						continue;
					}
					await keep(one);
					made.push(one);
				}
			} finally {
				worker.terminate();
			}
		}),
	);
	return made.sort((a, b) => a.id.localeCompare(b.id));
}

async function show(all: readonly OnFile[], name: string) {
	const { sheets, out } = await import("./cast/sheet");
	// (A second round has a name of its own: the sheets of the first are still to be looked at.)
	const free = [
		name,
		...[..."bcdefghijklmnopqrstuvwxyz"].map((it) => `${name}-${it}`),
	];
	let own = name;
	for (const it of free) {
		own = it;
		if (!(await Bun.file(join(out, `${it}-1.webp`)).exists())) break;
	}
	for (const file of await sheets(all, own))
		console.log("一覧:", relative(process.cwd(), file));
}

async function make(files: string[], flags: Flags) {
	// (A file holds one card, or a list of them.)
	const written = (
		await Promise.all(files.map((file) => Bun.file(file).json()))
	).flat() as { id?: string }[];
	const facts = await factsBy(
		written.flatMap(({ id }) =>
			person.shape.id.safeParse(id).success ? [id!] : [],
		),
	);
	const { same, retold, fresh, wrong } = sifted(
		written,
		await everybody(),
		facts,
		{ again: !!flags.again, force: !!flags.force },
	);
	for (const { id, why } of wrong) console.log("✗", id, why);
	for (const it of retold) await keep(it);
	const start = performance.now();
	const made = await madeOf(fresh, facts);
	if (made.length || retold.length) {
		await tidy();
		await enter();
	}
	console.log(
		`${made.length} 人を登録、${retold.length} 人は名前や紹介だけを直した、${same.length} 人は変わりなし、${written.length - made.length - retold.length - same.length} 人は失敗。${((performance.now() - start) / 1000).toFixed(1)} 秒`,
	);
	if (flags.draw && made.length)
		await show(
			fresh.flatMap(({ id }) => made.find((it) => it.id === id) ?? []),
			String(flags.draw),
		);
}

/** Parts of works that nobody on file plays yet. Who they are is written by hand; how they look the works say. */
async function add(file: string) {
	const { gathered } = await import("./cast/gather");
	const { kept } = await import("./cast/keep");
	const parts = new Map((await gathered()).map((it) => [it.role, it]));
	const all = await everybody();
	const owners = new Map(
		all.flatMap((it) => (it.roles ?? []).map((role) => [role, it.id])),
	);
	const news: OnFile[] = [];
	for (const it of [await Bun.file(file).json()].flat() as Partial<OnFile>[]) {
		const looks = (it.roles ?? []).map((role) => {
			const part = parts.get(role);
			if (!part) throw new Error(`${it.id}: 作品に無い役です ${role}`);
			if (owners.has(role))
				throw new Error(`${role} は ${owners.get(role)} の役です`);
			const asked = part.person as Asked;
			return { age: Math.round(asked.age ?? 40), asked };
		});
		if (!looks.length) throw new Error(`${it.id}: roles が要ります`);
		if ([...all, ...news].some(({ id }) => id === it.id))
			throw new Error(`${it.id} は登録済みです。roles に足してください`);
		const { base, variants, keys } = kept(looks);
		const one = person.parse({ usual: keys[0], ...it, base, variants });
		for (const role of one.roles ?? []) owners.set(role, one.id);
		news.push(one);
	}
	// All of them or none: whoever is here already is told of before anything is written.
	once([...all, ...news]);
	for (const one of news) {
		await keep(one);
		console.log("登録:", one.id, one.names[0], one.roles?.join("、"));
	}
	await tidy();
	await enter();
}

async function check(fix: boolean) {
	const all = await everybody();
	for (const { why, ids } of twins(all))
		console.log("△ 2度登録されている人:", ids.join("、"), `（${why}）`);
	const { gathered } = await import("./cast/gather");
	const { assigned, followed } = await import("./cast/keep");
	const parts = await gathered();
	const { roles, moved, gone, strangers, played } = assigned(all, parts);
	for (const { role, from } of gone) console.log("△ 作品に無い役:", from, role);
	for (const { role, from, to } of moved)
		console.log(
			fix ? "役を移した:" : "△ 登録と違う人の役:",
			role,
			from ? `${from} → ${to}` : `→ ${to}`,
		);
	for (const { role, from } of strangers)
		console.log(
			from ? `△ ${from} でない人が演じている役:` : "△ 登録の無い役:",
			role,
			parts.find((it) => it.role === role)?.name ?? "",
		);
	const missing = new Set([...gone, ...strangers].map(({ role }) => role));
	for (const it of all) {
		const own = roles.get(it.id) ?? [];
		const now = followed(
			it,
			own.map((role) => played.get(role)!),
		);
		// (What is only told of above stays on file, for somebody to decide.)
		const listed = [
			...own,
			...(it.roles ?? []).filter((role) => missing.has(role)),
		];
		const shifted = !Bun.deepEquals(new Set(listed), new Set(it.roles ?? []));
		if (fix && (now || shifted)) {
			const { roles: _, ...rest } = now ?? it;
			await keep({ ...rest, ...(listed.length && { roles: listed }) });
		}
		if (now) console.log(fix ? "作品に合わせた:" : "△ 作品と違う:", it.id);
	}
	if (fix) {
		await tidy();
		await enter();
	}
	console.log(all.length, "人");
}

async function find(names: string[]) {
	const all = await everybody();
	for (const name of names) {
		const found = named(all, name);
		if (!found.length) console.log(name, "→ 登録なし");
		for (const it of found)
			console.log(
				name,
				"→",
				it.id,
				it.names[0],
				it.line,
				`年代 ${[...new Set(Object.keys(it.variants).map((key) => parseInt(key)))].join("・")}`,
				...(it.card?.outfits?.map((o) => o.label) ?? []),
			);
	}
}

const row = (it: OnFile) => `  ${it.id}　${it.names[0]}　${it.line}`;
const said = (error: unknown) =>
	error instanceof Error ? error.message : String(error);

/** Nobody goes in twice. */
function once(all: readonly OnFile[]) {
	const twice = twins(all).map(({ why, ids }) => `${ids.join("、")}（${why}）`);
	if (twice.length)
		throw new Error(
			`同じ人が2度登録されています。1人にまとめてください: ${twice.join(" / ")}`,
		);
	return all;
}

/** Of the progress only what keeps somebody waiting. */
const waits = (it: string) => {
	if (/待|残り/.test(it)) console.error(it);
};

/** Words and vectors of everybody, in one go. Whoever was just written is on file even if LARM is away. */
async function enter() {
	const { updateIndex } = await import("./cast/seek");
	await updateIndex(once(await everybody()), { tell: waits }).then(
		() => console.log("全文索引と埋め込みを新しくしました"),
		(error: unknown) =>
			console.error(
				`埋め込みは済んでいません: ${said(error)}\n後で bun scripts/cast.ts index を流してください`,
			),
	);
}

async function who(queries: string[], limit: number) {
	const { sought } = await import("./cast/seek");
	const all = await everybody();
	const found = await sought(all, queries, limit, waits).catch(
		(error: unknown) => {
			throw new Error(
				`${said(error)}\n埋め込みを使えないときは、bun scripts/cast.ts text "着物 作家" のように言葉だけで探せます`,
			);
		},
	);
	for (const { query, known, parts } of found) {
		console.log(`「${query}」に近い人（名前の一致ではなく候補）`);
		for (const it of known) console.log(row(it));
		if (parts.length) console.log(" 作品の役");
		for (const it of parts) console.log(row(it));
	}
}

async function text(query: string, limit: number) {
	const { worded } = await import("./cast/seek");
	const found = await worded(await everybody(), query, limit, waits);
	for (const it of found) console.log(row(it));
	if (!found.length) console.log("見つかりません");
}

async function offer(draw: boolean) {
	const { choices } = await import("./cast/choices");
	for (const [what, list] of Object.entries(choices))
		console.log(
			`${what}: ${list.map(({ name, label }) => `${name}=${label}`).join(" ")}\n`,
		);
	if (!draw) return;
	const { cuts } = await import("./cast/sheet");
	console.log("髪型の絵:", relative(process.cwd(), await cuts()));
}

async function main([action = "", ...rest]: string[]) {
	const { values, positionals: args } = parseArgs({
		args: rest,
		options: flags[action] ?? {},
		allowPositionals: true,
	});
	const [first = "", second = "", third = ""] = args;
	const enough = (least: number, most = least) =>
		args.length >= least && args.length <= most;
	if (action === "find" && enough(1, Infinity)) await find(args);
	else if ((action === "who" || action === "text") && enough(1, Infinity)) {
		const limit = Number(values.limit ?? (action === "who" ? 5 : 20));
		if (!Number.isSafeInteger(limit) || limit < 1)
			throw new Error("--limit は人数です");
		await (action === "who" ? who(args, limit) : text(args.join(" "), limit));
	} else if (action === "index" && enough(0)) {
		const { updateIndex } = await import("./cast/seek");
		await updateIndex(once(await everybody()), {
			tell: console.log,
			textOnly: !!values["text-only"],
		});
	} else if (action === "swap" && enough(3))
		await swap(first, second, third, values);
	else if (action === "fetch" && enough(1)) await fetchAll(first);
	else if (action === "refs" && enough(2)) await refer(first, second);
	else if (action === "make" && enough(1, Infinity)) await make(args, values);
	else if (action === "add" && enough(1)) await add(first);
	else if (action === "draw" && enough(2, Infinity)) {
		const all = await everybody();
		await show(
			args.slice(1).map((id) => theOne(all, id)),
			first,
		);
	} else if (action === "choices" && enough(0)) await offer(!!values.draw);
	else if (action === "check" && enough(0)) await check(!!values.fix);
	else throw new Error(usage);
}
if (import.meta.main) await main(Bun.argv.slice(2));
