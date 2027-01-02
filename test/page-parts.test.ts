import { expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { carried } from "../scripts/play/worker";

test("同じ名前の部品が二つあれば、ページが読んだコードの隣にある方を持たせる", async () => {
	const root = await mkdtemp(join(tmpdir(), "page-parts-"));
	try {
		const file = (part: string, name: string) =>
			join(root, "src/parts", part, name);
		await Bun.write(file("town", "assets/basket.glb"), "of the town");
		await Bun.write(file("market", "assets/basket.glb"), "of the market");
		await Bun.write(file("town", "assets/jar.glb"), "a jar");
		const code = 'new URL("./assets/basket.glb?no-inline");';
		const read = (...parts: string[]) =>
			new Set(parts.map((part) => file(part, "three.ts")));
		const own = await carried(root, code, [], "", read("town"));
		expect(own).toContain(btoa("of the town"));
		expect(own).not.toContain(btoa("of the market"));
		// どちらとも決められなければ、黙って片方を選ばない。
		expect(carried(root, code)).rejects.toThrow("basket.glb");
		expect(carried(root, code, [], "", read("town", "market"))).rejects.toThrow(
			"basket.glb",
		);
		// 一つしかない部品は、だれが読んだか分からなくてもよい。
		expect(await carried(root, 'new URL("./assets/jar.glb")')).toContain(
			btoa("a jar"),
		);
	} finally {
		await rm(root, { recursive: true, force: true });
	}
});
