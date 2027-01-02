import { expect, test } from "bun:test";
import { Box3, Matrix4, Vector3 } from "three";
import { dike, GAP } from "../film/song/dike";
import { FLOOR, FLOORS, HIGH } from "../film/song/tower";
import { letGo } from "../film/strata/kit";

test("開封の家は土手や隣の軒と重ならず、窓の正面に舟の通る方角が開く", () => {
	const { neighborhood, scene } = dike();
	try {
		const houses = neighborhood.all;
		expect(houses).toHaveLength(30);
		expect(new Set(houses.map((h) => h.key.split("/")[0]))).toEqual(
			new Set(["home", "shop", "lane"]),
		);
		const bounds: Box3[] = [];
		const point = new Vector3();
		for (const { x, z, turn, build } of houses) {
			const { position } = build().shape;
			const m = new Matrix4().makeRotationY(turn).setPosition(x, 0, z);
			const box = new Box3();
			for (let i = 0; i < position.length; i += 3)
				box.expandByPoint(point.fromArray(position, i).applyMatrix4(m));
			expect(box.min.x).toBeGreaterThan(12.6);
			expect(box.min.z > -GAP + 2 || box.max.z < -GAP - 2).toBe(true);
			for (const earlier of bounds)
				expect(box.intersectsBox(earlier)).toBe(false);
			bounds.push(box);
		}
	} finally {
		letGo(scene);
	}
});

test("950年を0.1ミリの紙一枚とすると、三億年の柱は十階の窓を越える", () => {
	const paper = ((300_000_000 / 950) * 0.1) / 1000;
	expect(HIGH).toBeGreaterThan(paper);
	expect(HIGH - paper).toBeLessThan(0.5);
	// 十階の窓の上の枠。
	expect(HIGH).toBeGreaterThan(FLOOR * (FLOORS - 1) + 2.6);
});
