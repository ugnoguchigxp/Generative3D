/**
 * What a page that is one file cannot fetch: the scripts of the threads that trees and mountains are made on, and the
 * models that stand on a stage. This is a script to run before the page's own: from then on both are made of what the
 * page has with it.
 */
import { dirname, join } from "node:path";
import {
	packLetters,
	readLetters,
	signsIn,
} from "../../src/algorithms/writing";

/**
 * All that `code`, a page's own script, asks for by name, but for models that it has no use for: `without` has their
 * names. Of the letters that boards are written with it has those that are in `words`. `root` is the folder of this
 * repository. Two parts may have a file of one name: `sources`, the files that `code` was made of, tell whose it is.
 */
export async function carried(
	root: string,
	code: string,
	without: readonly string[] = [],
	words = "",
	sources: ReadonlySet<string> = new Set(),
	stock: readonly string[] = [],
	keep?: (base64: string) => Promise<string>,
): Promise<string> {
	const src = join(root, "src");
	const named = (sign: RegExp) => [
		...new Set([...code.matchAll(sign)].map(([, name]) => name!)),
	];
	const beside = new Set([...sources].map((path) => dirname(path)));
	/** Those that a script beside them asks for: that another one is in the page does not count. */
	const asking = async (name: string, all: readonly string[]) => {
		const ask = async (path: string) => {
			const folder = dirname(dirname(join(src, path)));
			const own = [...sources].filter((it) => dirname(it) === folder);
			const files = own.map((it) => Bun.file(it));
			const codes = await Promise.all(
				files.map(async (it) => ((await it.exists()) ? it.text() : "")),
			);
			return codes.some((code) => code.includes(`/${name}`));
		};
		const asked = await Promise.all(all.map(ask));
		return all.filter((_, i) => asked[i]);
	};
	/** The one file of that name among the parts and the props that the page is made of. */
	const find = async (name: string) => {
		const all = await Array.fromAsync(
			new Bun.Glob(`{parts,props}/**/${name}`).scan(src),
		);
		const near =
			all.length > 1
				? all.filter((path) => beside.has(dirname(dirname(join(src, path)))))
				: all;
		const found = near.length > 1 ? await asking(name, near) : near;
		if (found.length !== 1)
			throw new Error(
				`${name}: of ${all.length} files, ${found.length} are of this page`,
			);
		return join(src, found[0]!);
	};
	const threads = named(/"\.\/([\w-]+-worker)\.ts"/g).map(async (name) => {
		const built = await Bun.build({
			entrypoints: [await find(`${name}.ts`)],
			target: "browser",
			format: "iife",
			minify: true,
		});
		return [name, await built.outputs[0]!.text()] as const;
	});
	const models = named(/"\.\/assets\/([\w-]+\.glb)[?"]/g)
		.filter((name) => !without.includes(name))
		.map(
			async (name) =>
				[name, (await Bun.file(await find(name)).bytes()).toBase64()] as const,
		);
	const letters = (words ? named(/"\.\/assets\/([\w-]+\.bin)[?"]/g) : []).map(
		async (name) => {
			const all = readLetters(await Bun.file(await find(name)).bytes());
			const signs = new Set(signsIn(words));
			const own = new Map([...all].filter(([sign]) => signs.has(sign)));
			return [name, packLetters(own).toBase64()] as const;
		},
	);
	const library = stock.map(async (name) => {
		const path = (name.includes("/") ? name : `tabletop/${name}`) + ".glb";
		return [
			path,
			(await Bun.file(join(root, "models", path)).bytes()).toBase64(),
		] as const;
	});
	const [threadsMade, items] = await Promise.all([
		Promise.all(threads),
		Promise.all([...models, ...letters, ...library]),
	]);
	const scripts = JSON.stringify(Object.fromEntries(threadsMade)).replaceAll(
		"<",
		"\\u003c",
	);
	const files = keep
		? "{" +
			(
				await Promise.all(
					items.map(
						async ([name, data]) =>
							`${JSON.stringify(name)}:window.theaterAssets["${await keep(data)}"]`,
					),
				)
			).join(",") +
			"}"
		: JSON.stringify(Object.fromEntries(items));
	return `(() => {
	const nameOf = (from) => String(from).split(/[?#]/)[0].split("/").pop();
	const threads = Object.entries(${scripts}).map(([name, code]) => [
		name + ".ts",
		URL.createObjectURL(new Blob([code], { type: "text/javascript" })),
	]);
	const scripts = new Map(threads);
	const models = new Map(Object.entries(${files}));
	const Own = Worker;
	window.Worker = class extends Own {
		constructor(from, how) {
			const own = scripts.get(nameOf(from));
			// (A module of its own may not be read from there in a page without a server.)
			if (own) super(own);
			else super(from, how);
		}
	};
	const fetched = fetch;
	window.fetch = async (from, how) => {
		const url = from?.url ?? from;
		const stock = /\\/models\\/((?:tabletop|commons|solar|town|steamtown|ringtown)\\/[\\w-]+\\.glb)(?:[?#]|$)/.exec(String(url));
		const key = stock?.[1] ?? nameOf(url);
		const own = models.get(key);
		if (own === undefined) return fetched(from, how);
		const bytes = Uint8Array.from(atob(own), (sign) => sign.charCodeAt(0));
		return new Response(bytes, { headers: { "content-type": "model/gltf-binary" } });
	};
})();`;
}
