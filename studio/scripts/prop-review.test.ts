import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { partsPreview } from "../shared/making/parts-browser";
import { reviewFile } from "../shared/making/prop-review";
import { reviewItem } from "../shared/schemas/prop-review";
import { publishReview } from "./prop-review";

test("matches the picture and description to the unused variant without offering its used sibling", async () => {
	const root = await mkdtemp(join(tmpdir(), "review-pictures-"));
	const path = "src/props/modelled/assets/chessgame-opening.glb";
	const picture = "data:image/webp;base64,AAAA";
	const list = () =>
		reviewItem
			.array()
			.parse(JSON.parse(readFileSync(reviewFile(root), "utf8")));
	try {
		await Bun.write(join(root, path), "opening");
		const episode = "scripts/play/tales/chess.json";
		await Bun.write(
			join(root, episode),
			JSON.stringify({ title: "チェスの試合" }),
		);
		await Bun.write(
			join(root, dirname(partsPreview), "data.json"),
			JSON.stringify({
				data: [
					{
						id: "props/chessgame",
						about: "盤",
						terms: "| ending | 終盤 | | opening（初め） | 初期配置 |",
						files: [{ src: path, bytes: 7 }],
					},
				],
				thumbs: { [path]: picture },
			}),
		);
		const report: Parameters<typeof publishReview>[1] = {
			unused: [],
			partial: [
				{
					name: "chessgame",
					label: "チェスの対局",
					usedBy: [episode],
					assets: [
						{ path, triangles: 15, usedBy: [] },
						{
							path: "src/props/modelled/assets/chessgame-ending.glb",
							triangles: 20,
							usedBy: ["work"],
						},
					],
					stock: undefined,
					sameName: [],
				},
			],
		};
		expect(publishReview(root, report)).toBe(1);
		expect(list()[0]).toMatchObject({
			description: "初期配置",
			file: "chessgame-opening.glb",
			image: picture,
			partial: true,
			episodes: ["チェスの試合"],
		});
		await Bun.write(join(root, path), "new model");
		publishReview(root, report);
		expect(list()[0]!.image).toBeUndefined();
	} finally {
		await rm(root, { recursive: true, force: true });
	}
});
