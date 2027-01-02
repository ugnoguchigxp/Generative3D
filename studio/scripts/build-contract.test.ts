import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, it } from "bun:test";

it("builds identical production assets regardless of the runtime NODE_ENV", () => {
	const root = mkdtempSync(path.join(tmpdir(), "studio-build-contract-"));
	try {
		const built = (nodeEnv: string): Record<string, string> => {
			const out = path.join(root, nodeEnv);
			const result = spawnSync("bun", ["run", "build:web", "--outDir", out], {
				env: { ...process.env, NODE_ENV: nodeEnv },
				encoding: "utf8",
			});
			expect(result.status, result.stderr).toBe(0);
			const assets = path.join(out, "assets");
			const files = Object.fromEntries(
				readdirSync(assets, { recursive: true, withFileTypes: true })
					.filter((entry) => entry.isFile())
					.map((entry) =>
						path.relative(assets, path.join(entry.parentPath, entry.name)),
					)
					.sort()
					.map((name) => [name, readFileSync(path.join(assets, name), "utf8")]),
			);
			const index = readFileSync(path.join(out, "index.html"), "utf8");
			const assetLinks = [
				...index.matchAll(/(?:src|href)="\/assets\/([^"]+)"/g),
			];
			expect(assetLinks.some(([, file]) => file!.endsWith(".js"))).toBe(true);
			expect(assetLinks.some(([, file]) => file!.endsWith(".css"))).toBe(true);
			for (const [, file] of assetLinks) expect(files[file!]).toBeDefined();
			return { ...files, "index.html": index };
		};
		const made = built("development");
		expect(made["index.html"]).toContain("<title>Generative3D</title>");
		expect(made["explain/index.html"]).toContain("<title>chat</title>");
		const parts = made["parts/index.html"]!;
		expect(parts).toContain("<title>部品図鑑 · Generative3D</title>");
		if (parts.includes('class="brand"'))
			expect(parts).toContain("<small>Generative3D</small>");
		expect(made["explain/index.html"]).toContain('src="./page.js"');
		expect(made["explain/page.js"]).toBeTruthy();
		expect(made["explain/models/court-people.bin.gz"]).toBeTruthy();
		const profiles = JSON.parse(made["profiles.json"]!);
		const profileOf = (id: string) =>
			profiles.find((person: { id: string }) => person.id === id);
		expect(profileOf("sei-shonagon").portrait.costume).toBe(
			"japanPeriods.shonagon",
		);
		expect(profileOf("hikaru-genji")).toMatchObject({
			portrait: { costume: "japanPeriods.genji" },
			outfits: [
				{ portrait: { costume: "japanPeriods.genjiSokutai" } },
				{ portrait: { costume: "japanPeriods.genjiKariginu" } },
			],
		});
		for (const id of ["odin", "thor", "sigurd", "brynhild", "gudrun"])
			expect(profileOf(id).keywords).toContain("北欧神話");
		expect(profileOf("odin")).toMatchObject({
			portrait: { costume: "asgard.wanderer" },
			outfits: [
				{ portrait: { costume: "asgard.highSeat" } },
				{ portrait: { costume: "asgard.warLord" } },
			],
		});
		expect(profileOf("thor")).toMatchObject({
			portrait: { costume: "medieval.northman" },
			outfits: [
				{ portrait: { costume: "asgard.warrior" } },
				{ portrait: { costume: "medieval.noblewoman" } },
			],
		});
		expect(profileOf("bee-map-haru")).toBeUndefined();
		expect(profileOf("athena")).toMatchObject({
			face: "imagined",
			keywords: expect.arrayContaining(["ギリシャ神話"]),
			portrait: { costume: "greekMyth.athena" },
		});
		expect(profileOf("apollo")).toMatchObject({
			portrait: { costume: "greekMyth.apollo" },
			outfits: [{ portrait: { costume: "greekMyth.apolloLyrist" } }],
		});
		expect(profileOf("persephone")).toMatchObject({
			portrait: { costume: "greekMyth.persephone" },
			outfits: [{ portrait: { costume: "greekMyth.persephoneQueen" } }],
		});
		expect(profiles).toContainEqual(
			expect.objectContaining({
				id: "archimedes",
				born: -287,
				portrait: expect.any(Object),
			}),
		);
		expect(
			profiles.every(
				(p: object) => !("card" in p || "roles" in p || "variants" in p),
			),
		).toBe(true);
		expect(
			Object.entries(made).some(
				([file, source]) =>
					file.endsWith(".js") && source.includes("react.transitional.element"),
			),
		).toBe(true);
		expect(built("production")).toEqual(made);
		// The river's bank has its trees made by a worker, which nothing but its address in a script leads to.
		const worker = Object.keys(made).find((name) =>
			name.startsWith("tree-worker-"),
		);
		expect(worker).toBeDefined();
		expect(
			Object.values(made).filter((text) =>
				text.includes(`new URL("/assets/${worker}"`),
			),
		).toHaveLength(1);
		const styles = Object.entries(made).find(([file]) =>
			file.endsWith(".css"),
		)?.[1];
		expect(styles).toContain(".transport");
		expect(styles).toMatch(/min-height:\s*100vh/);
		expect(styles).not.toContain("@apply");
		expect(Object.values(made).join("\n")).not.toContain(
			"react.dev/link/invalid-hook-call",
		);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
}, 120_000);
