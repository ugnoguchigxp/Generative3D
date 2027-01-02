/** What Wikidata and Wikipedia say of people, and pictures to draw them after. The pictures stay out of git (docs/rules/files.md). */
import { mkdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";

const folder = join(import.meta.dir, "../../downloads/people");
const headers = { "User-Agent": "portrait-reference/1.0" };
/** Seconds. Whoever is told to wait longer leaves the rest for the next run: what is there already is not fetched again. */
const PATIENCE = 60;
/** Milliseconds between two questions. Whoever gives no address may ask ten times a minute (mediawiki.org, Wikimedia APIs/Rate limits). */
const PACE = 6500;

const renamed = z.array(z.object({ from: z.string(), to: z.string() }));
const pages = z.object({
	query: z.object({
		normalized: renamed.default([]),
		redirects: renamed.default([]),
		pages: z.array(
			z.object({
				title: z.string(),
				extract: z.string().default(""),
				pageprops: z.record(z.string(), z.string()).default({}),
			}),
		),
	}),
});
const text = z.object({ value: z.string() });
const entity = z.object({
	labels: z.record(z.string(), text).default({}),
	aliases: z.record(z.string(), z.array(text)).default({}),
	claims: z.record(
		z.string(),
		z.array(
			z.object({
				rank: z.string(),
				mainsnak: z.object({
					datavalue: z.object({ value: z.unknown() }).optional(),
				}),
			}),
		),
	),
});
export interface Facts {
	/** The title it was asked for by. */
	asked: string;
	qid: string;
	names: string[];
	born?: number;
	died?: number;
	/** Dead, even where nobody knows the year. */
	dead: boolean;
	human: boolean;
	intro: string;
	sources: string[];
	picture?: string;
}

const chunks = <T>(all: readonly T[], size: number) =>
	Array.from({ length: Math.ceil(all.length / size) }, (_, i) =>
		all.slice(i * size, (i + 1) * size),
	);

async function fetched(url: string | URL) {
	for (let tries = 0; ; tries++) {
		const answer = await fetch(url, {
			headers,
			signal: AbortSignal.timeout(20_000),
		});
		if (answer.ok) return answer;
		const wait = Number(answer.headers.get("Retry-After")) || 2 ** (tries + 1);
		if (![429, 503].includes(answer.status) || wait > PATIENCE || tries > 2)
			throw new Error(
				`${answer.status}${wait > PATIENCE ? `（${wait}秒待ち）` : ""}`,
			);
		await Bun.sleep(1000 * wait);
	}
}
let asked = -PACE;
async function ask(host: string, query: Record<string, string>) {
	await Bun.sleep(Math.max(0, asked + PACE - performance.now()));
	asked = performance.now();
	const url = new URL(`https://${host}/w/api.php`);
	url.search = new URLSearchParams({
		format: "json",
		formatversion: "2",
		...query,
	}).toString();
	return (await fetched(url)).json();
}
/** Where a title leads to, however it was written. */
const follow = (title: string, { query }: z.infer<typeof pages>) => {
	const to = (list: z.infer<typeof renamed>, from: string) =>
		list.find((it) => it.from === from)?.to ?? from;
	const last = to(query.redirects, to(query.normalized, title));
	return query.pages.find((it) => it.title === last);
};

const said = (it: z.infer<typeof entity>, property: string) => {
	const all = it.claims[property] ?? [];
	const best =
		all.find((c) => c.rank === "preferred") ??
		all.find((c) => c.rank === "normal");
	return best?.mainsnak.datavalue?.value;
};
const moment = z.object({ time: z.string(), precision: z.number() });
const yearOf = (value: unknown) => {
	const { data } = moment.safeParse(value);
	// (A decade or a century is no year.)
	return data && data.precision >= 9
		? Number(/^([+-]\d+)-/.exec(data.time)?.[1])
		: undefined;
};

/** By titles of articles, "ja:湯川秀樹" or "en:Demis Hassabis". For whom there is no such article, the reason. */
export async function factsOf(titles: readonly string[]) {
	const out = new Map<string, Facts | string>();
	const found = new Map<
		string,
		{ qid: string; intro: string; article: string }
	>();
	for (const lang of ["ja", "en"]) {
		const own = titles.filter((it) => it.startsWith(lang + ":"));
		const host = `${lang}.wikipedia.org`;
		for (const some of chunks(own, 20)) {
			const answer = pages.parse(
				await ask(host, {
					action: "query",
					prop: "extracts|pageprops",
					exintro: "1",
					explaintext: "1",
					exlimit: "20",
					redirects: "1",
					titles: some.map((it) => it.slice(3)).join("|"),
				}),
			);
			for (const title of some) {
				const page = follow(title.slice(3), answer);
				const qid = page?.pageprops.wikibase_item;
				if (!page || !qid || "disambiguation" in page.pageprops)
					out.set(title, "1人の記事に決まりません");
				else
					found.set(title, {
						qid,
						intro: page.extract.slice(0, 1500),
						article: `https://${host}/wiki/${encodeURIComponent(page.title.replaceAll(" ", "_"))}`,
					});
			}
		}
	}
	for (const title of titles)
		if (!found.has(title) && !out.has(title))
			out.set(title, "ja: か en: を付けた記事の名前が要ります");
	const entities = z.object({ entities: z.record(z.string(), z.unknown()) });
	for (const some of chunks([...found], 50)) {
		const answer = entities.parse(
			await ask("www.wikidata.org", {
				action: "wbgetentities",
				ids: [...new Set(some.map(([, { qid }]) => qid))].join("|"),
				props: "labels|aliases|claims",
				languages: "ja|en",
			}),
		);
		for (const [title, { qid, intro, article }] of some) {
			const it = entity.parse(answer.entities[qid]);
			const { ja = [], en = [] } = it.aliases;
			const names = [
				it.labels.ja,
				it.labels.en,
				...ja,
				...en.slice(0, 4),
			].flatMap((n) => n?.value ?? []);
			out.set(title, {
				asked: title,
				qid,
				names: [...new Set(names)],
				born: yearOf(said(it, "P569")),
				died: yearOf(said(it, "P570")),
				dead: !!it.claims.P570,
				human: z.object({ id: z.literal("Q5") }).safeParse(said(it, "P31"))
					.success,
				intro,
				sources: [`https://www.wikidata.org/wiki/${qid}`, article],
				picture: z.string().safeParse(said(it, "P18")).data,
			});
		}
	}
	return out;
}

/** Where Commons keeps a file, so that nobody has to be asked: by the hash of its name. Whole only if it is small itself. */
function placeOf(file: string, whole: boolean) {
	const name = file.replaceAll(" ", "_");
	const own = name[0]!.toUpperCase() + name.slice(1);
	const hash = new Bun.CryptoHasher("md5").update(own).digest("hex");
	const at = `${hash[0]}/${hash.slice(0, 2)}/${encodeURIComponent(own)}`;
	const base = "https://upload.wikimedia.org/wikipedia/commons";
	if (whole) return `${base}/${at}`;
	const [before, after] = /\.tiff?$/i.test(own)
		? ["lossy-page1-", ".jpg"]
		: ["", /\.svg$/i.test(own) ? ".png" : ""];
	return `${base}/thumb/${at}/${before}500px-${encodeURIComponent(own)}${after}`;
}

/**
 * Bring pictures from Commons for whoever has none here yet, and tell of whom there is none.
 * By curl, for its HTTP/2: of whoever comes by HTTP/1.1, as fetch does, Commons refuses nearly all
 * that is not ready. One after another, and after a refusal it waits as long as it is told.
 */
export async function picturesOf(wanted: ReadonlyMap<string, string>) {
	await mkdir(folder, { recursive: true });
	const here = () =>
		new Set(
			[...new Bun.Glob("*.{jpg,png}").scanSync({ cwd: folder })].map((file) =>
				file.replace(/\.\w+$/, ""),
			),
		);
	const had = here();
	let left = [...wanted].filter(([id]) => !had.has(id));
	for (const whole of [false, true]) {
		if (!left.length) break;
		const asked = left.map(([id, file]) => {
			const to = join(
				folder,
				id + (/\.(png|svg)$/i.test(file) ? ".png" : ".jpg"),
			);
			return `url = ${JSON.stringify(placeOf(file, whole))}\noutput = ${JSON.stringify(to)}`;
		});
		const curl = Bun.spawn(
			[
				..."curl --http2 --silent --fail --remove-on-error --rate 3/s".split(
					" ",
				),
				..."--connect-timeout 10 --max-time 60 --retry 3 --config -".split(" "),
				"--user-agent",
				headers["User-Agent"],
			],
			{ stdin: new Blob([asked.join("\n")]), stdout: "ignore" },
		);
		await curl.exited;
		const now = here();
		left = left.filter(([id]) => !now.has(id));
	}
	return { missing: left.map(([id]) => id) };
}

/** What was fetched for somebody under a page that was not theirs. */
export async function forgotten(id: string) {
	for (const kind of ["json", "jpg", "png"])
		await rm(join(folder, `${id}.${kind}`), { force: true });
}

/** Of the names on Wikidata those that somebody would say. The first two are its own titles; among the others are single letters, lists and what was typed carelessly. */
export const called = (names: readonly string[]) =>
	names.filter(
		(name, i) =>
			i < 2 ||
			([...name].length > 1 &&
				!/[,;()（）]/.test(name) &&
				!(/[a-z]/.test(name) && name === name.toLowerCase())),
	);
