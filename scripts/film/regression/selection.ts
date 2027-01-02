import { dirname, join, relative, resolve, isAbsolute } from "node:path";
import {
	existsSync,
	mkdirSync,
	readFileSync,
	writeFileSync,
	rmSync,
} from "node:fs";
import type { buildWithNeighbours } from "../neighbours";
import { extraFiles } from "./clocks";
import type { Work } from "./cases";

export type Inputs = Record<string, string[]>;
export async function collect(root: string, dir: string, works: Work[]) {
	const {
		buildWithNeighbours: build,
	}: { buildWithNeighbours: typeof buildWithNeighbours } = await import(
		join(root, "scripts/film/neighbours.ts")
	);
	const inputs: Inputs = {};
	for (const work of works) {
		const source = join(root, work.entry),
			data = JSON.parse(readFileSync(source, "utf8"));
		if (data.format !== "film" || !data.film || data.film.cuts)
			throw Error("単独の Film のみ " + work.entry);
		const folder = join(dir, work.clock),
			entry = join(folder, "regression-entry.ts");
		mkdirSync(folder, { recursive: true });
		try {
			const ref = (path: string) =>
				JSON.stringify("./" + relative(dirname(entry), path));
			writeFileSync(
				entry,
				"import {page} from " +
					ref(join(root, "scripts/film/page.ts")) +
					"\nimport * as entry from " +
					ref(source) +
					"\nwindow.film=page(entry)",
			);
			const records = new Set<string>();
			await build(
				{
					target: "browser",
					entrypoints: [entry],
					outdir: join(folder, "built"),
					minify: true,
				},
				undefined,
				records,
			);
			const found = new Set<string>();
			for (const item of records) {
				const file = isAbsolute(item) ? item : resolve(root, item);
				if (file === entry) continue;
				const p = relative(root, file);
				if (p.startsWith("../") || !existsSync(file))
					throw Error("依存の取得範囲外 " + p);
				if (!p.startsWith("node_modules/")) found.add(p);
			}
			if (!found.has(work.entry) || !found.has("scripts/film/page.ts"))
				throw Error("ビルドの依存が不完全 " + work.clock);
			for (const p of extraFiles(work)) {
				if (!existsSync(join(root, p))) throw Error("別読み素材の欠落 " + p);
				found.add(p);
			}
			inputs[work.clock] = [...found].sort();
		} finally {
			rmSync(folder, { recursive: true, force: true });
		}
	}
	return inputs;
}

export function selection(
	clocks: string[],
	changed: string[],
	before?: Inputs,
	after?: Inputs,
) {
	const all = (reason: string) => ({ chosen: clocks, reason });
	if (!clocks.length) throw Error("登録なし");
	if (
		!before ||
		!after ||
		clocks.some((c) => !before[c]?.length || !after[c]?.length)
	)
		return all("依存が不完全");
	const matches = new Set<string>();
	for (const file of changed) {
		if (
			/^(scripts\/film\/|browser\/film-regression|test\/fixtures\/film-regression\/|bun\.|package\.json)/.test(
				file,
			)
		)
			return all("共通の撮影・検査処理");
		const used = clocks.filter(
			(c) => before[c]!.includes(file) || after[c]!.includes(file),
		);
		if (!used.length && !file.endsWith(".md")) return all("影響不明 " + file);
		for (const c of used) matches.add(c);
	}
	if (!changed.length) return all("変更なし。基準との再現性を確認");
	return {
		chosen: clocks.filter((c) => matches.has(c)),
		reason: matches.size ? "両版の依存に一致" : "no-target",
	};
}
