import { beforeAll, expect, test } from "bun:test";
import {
	copyFileSync,
	mkdirSync,
	mkdtempSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { repositoryRoot } from "../scripts/root";
import { auditProps } from "../scripts/stage-props/unused";
import { models } from "../src/props/modelled/plans";

const script = "scripts/play/tales/fixture.json";
const publication = "verification-reports/theater/sample/fixture.js";
const episode = "works/demo/episode.json";
const scene = "works/demo/scene.json";
const example = "examples/film/one/scene.json";
const assets = "src/props/modelled/assets";
const stock = "models/tabletop/chopsticks.glb";
let report: Awaited<ReturnType<typeof auditProps>>;

beforeAll(async () => {
	const root = mkdtempSync(join(tmpdir(), "props-"));
	const at = (path: string) => {
		mkdirSync(join(root, dirname(path)), { recursive: true });
		return join(root, path);
	};
	const put = (path: string, value: unknown) =>
		writeFileSync(at(path), JSON.stringify(value));
	try {
		symlinkSync(join(repositoryRoot(), assets), at(assets));
		copyFileSync(join(repositoryRoot(), stock), at(stock));
		put(script, {
			props: [
				{ id: "scroll", prop: "serpent", values: { does: "sleeps" } },
				{ prop: "serpent", values: { does: "sleeps" } },
				{ prop: "chopsticks" },
			],
			stages: {
				hall: {
					set: {
						things: [
							{ prop: "stonetower" },
							{ prop: "moonreach", values: { does: "thirty" } },
						],
					},
				},
			},
		});
		put("scripts/write/places.json", {
			room: { set: { things: [{ prop: "skytower" }] } },
		});
		put(episode, {
			do: [{ let: { episode: { props: ["podium-ring", "bareisle"] } } }],
		});
		put(scene, {
			note: 'drawnModel("scroll")',
			book: { $: ['drawnModel("bookcase")', {}] },
			stone: { $asset: "../../src/props/modelled/assets/fieldstone.glb" },
			somethingElse: { $asset: "../../models/other/scroll.glb" },
			maker: { $: ["drawnModel(what)", {}] },
		});
		put(example, {
			read: { $: ['fetched("oldbook").then', {}] },
			dynamic: { $: ["fetched(file).then", {}] },
		});
		put("test/example.json", { props: [{ prop: "scroll" }] });
		const data = { work: { props: [{ prop: "serpent" }] } };
		writeFileSync(
			at(publication),
			`window.episodeInfo={};\nwindow.episodeData=${JSON.stringify(data)};\nthrow Error();`,
		);
		report = await auditProps(root, [
			{ source: "Studio #1", work: { props: [{ prop: "jetliner" }] } },
		]);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("resolves default and selected files, shared variants and attachments like the player", () => {
	const { partial, used } = report;
	const files = partial.find((row) => row.name === "serpent")!.assets;
	expect(files.map((file) => file.usedBy)).toEqual([
		[publication],
		[script],
		[],
	]);
	expect(used.find((row) => row.name === "moonreach")!.assets).toHaveLength(1);
	expect(
		used
			.find((row) => row.name === "stonetower")!
			.assets.map((file) => file.usedBy),
	).toEqual([[script], [script]]);
	expect(used.find((row) => row.name === "skytower")!.usedBy).toEqual([
		"scripts/write/places.json",
	]);
	expect(partial.find((row) => row.name === "jetliner")!.usedBy).toEqual([
		"Studio #1",
	]);
	expect(report.published).toBe(1);
});

test("retains a registration even if the player draws a different model", () => {
	const sticks = report.partial.find((row) => row.name === "chopsticks")!;
	expect(sticks.usedBy).toEqual([script]);
	expect(sticks.stock).toBe(stock);
	expect(sticks.assets[0]!.usedBy).toEqual([]);
	expect(sticks.assets[0]!.triangles).toBeGreaterThan(0);
	expect(sticks.sameName[0]!.path).toBe(stock);
});

test("protects explicit film and chat references, and flags dynamic calls without a file list", () => {
	const { used, partial } = report;
	expect(used.find((row) => row.name === "bareisle")!.usedBy).toEqual([
		episode,
	]);
	expect(partial.find((row) => row.name === "podium")!.usedBy).toEqual([
		episode,
	]);
	for (const prop of ["bookcase", "fieldstone"])
		expect(used.find((row) => row.name === prop)!.usedBy).toEqual([scene]);
	expect(used.find((row) => row.name === "oldbook")!.usedBy).toEqual([example]);
	expect(used.find((row) => row.name === "airliner")!.usedBy).toContain(
		"scripts/explain/files.ts",
	);
	expect(report.unresolved).toEqual([example]);
});

test("an id, note, test, or unrelated GLB does not protect an unused prop", () => {
	const { unused, partial, used } = report;
	expect(unused.map((row) => row.name)).toContain("scroll");
	expect(Object.keys(models).sort()).toEqual(
		[...unused, ...partial, ...used].map((row) => row.name).sort(),
	);
});
