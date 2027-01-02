import { expect, test } from "bun:test";
import { Group, Vector3 } from "three";
import { pointed } from "../film/tabletop";
import { stockFor } from "../scripts/play/stock";
import { carried } from "../scripts/play/worker";
import { made } from "../scripts/play/made";
import { heldOf } from "../src/props/made";
import { handling } from "../src/props/modelled";
import { models } from "../src/props/modelled/plans";
import { join } from "node:path";

const root = join(import.meta.dir, "..");
const bytes = (name: string) =>
	Bun.file(join(root, "models/tabletop", name + ".glb")).bytes();

test("紙の役割から使うモデルを決め、地図や砂に描く棒はその形を保つ", () => {
	expect(stockFor("letter", {})).toBe("loose-sheet");
	for (const binding of ["stack", "grid"])
		expect(stockFor("letter", { binding })).toBe("loose-sheet");
	for (const binding of ["journal", "ledger", "article", "notebook"])
		expect(stockFor("letter", { binding })).toBe("open-book");
	expect(stockFor("letter", { binding: "pad" })).toBe("memo");
	expect(stockFor("letter", { says: "map" })).toBeUndefined();
	expect(stockFor("pen", { like: "stick" })).toBeUndefined();
	expect(stockFor("chopsticks", {})).toBe("chopsticks");
});

test("GLB の芯先が元の筆記点に一致し、握りが手元へ向く", async () => {
	for (const [like, span] of [
		["quill", 0.217],
		["pen", 0.139],
		["pencil", 0.178],
		["brush", 0.24],
	] as const) {
		const file = stockFor("pen", { like })!;
		const data = Buffer.from(await bytes(file));
		const { scenes } = JSON.parse(
			data.toString("utf8", 20, 20 + data.readUInt32LE(12)),
		);
		const source = new Group();
		source.userData = scenes[0].extras;
		for (const long of [0.14, 0.24]) {
			const held = heldOf(made.pen!.make, { like, long });
			const target = new Vector3(...held.uses!.write!.at);
			const tool = pointed(source, long, span);
			tool.position.copy(target);
			const tip = source.localToWorld(
				new Vector3().fromArray(source.userData.tip),
			);
			const grip = source.localToWorld(
				new Vector3().fromArray(source.userData.grip),
			);
			expect(tip.distanceTo(target)).toBeLessThan(1e-7);
			expect(grip.x).toBeCloseTo(tip.x, 6);
			expect(grip.y).toBeCloseTo(tip.y, 6);
			expect(grip.z).toBeLessThan(tip.z);
		}
	}
});

test("川を流れる箸は元の浮き方と左右の握り位置を保つ", () => {
	const pair = handling(models.chopsticks);
	expect(pair.floats).toBe(0);
	expect(pair.lies).toBeCloseTo(0.01);
	expect(pair.grips.left!.palm[0]).toBeCloseTo(0.118);
	expect(pair.grips.right!.palm[0]).toBeCloseTo(-0.118);
});

test("再生ページには指定した机上の小物だけを同梱し、同名の舞台小物と区別する", async () => {
	const page = await carried(
		root,
		'new URL("./assets/chopsticks.glb",import.meta.url)',
		[],
		"",
		new Set(),
		["chopsticks"],
	);
	expect(page).toContain(
		'"tabletop/chopsticks.glb":"' +
			(await bytes("chopsticks")).toBase64() +
			'"',
	);
	expect(page).toContain('"chopsticks.glb":');
	expect(page).not.toContain("tabletop/brush.glb");
});
