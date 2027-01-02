import { expect, test } from "bun:test";
import { Box3 } from "three";
import { built } from "../src/algorithms/house/pieces";
import {
	approach,
	houseModels,
	type HouseFile,
} from "../src/places/edo/precinct";
import { shrubShape } from "../src/algorithms/japanese-house/planting";
import { japaneseHouse } from "../src/algorithms/japanese-house";
import {
	gardenParts,
	householdParts,
	groundAt,
	doorLine,
	dais,
	walkingEye,
	guestWidth,
	houses,
	layout,
	passable,
	quay,
	quayY,
	stair,
	type Kind,
	type Site,
} from "../src/algorithms/japanese-house/plan";

const kinds = Object.keys(houses) as Kind[];
type XZ = readonly [number, number];
/** Test the entire route with a body width, not just the stops. */
function traverse(site: Site, route: XZ[]) {
	let last = 0;
	for (let k = 1; k < route.length; k++) {
		const [x, z] = route[k - 1]!,
			[a, b] = route[k]!;
		const n = Math.ceil(Math.hypot(a - x, b - z) / 0.04);
		for (let i = 0; i <= n; i++) {
			const u = x + ((a - x) * i) / n,
				v = z + ((b - z) * i) / n;
			const h = groundAt(site, u, v);
			if (!passable(site, u, v, 1) || Math.abs(h - last) > 0.251)
				throw Error(
					`${site.p.kind} ${site.p.u}m ${u},${v} height ${last}→${h}`,
				);
			last = h;
		}
	}
}

test("柱間と床高の両端で、全戸の入口から各室に入れて、建具の開閉に通行判定が従う", () => {
	for (const kind of kinds)
		for (const dim of [
			{ bay: 1.7, extra: 0, rise: 0.36 },
			{ bay: 1.98, extra: 2, rise: 0.5 },
		]) {
			const { house, grounds, site, panels, views } = japaneseHouse(
				{ kind, ...dim },
				23,
			);
			const { p } = site;
			const { w, d, f, zStep, walk } = p;
			if (p.office || p.temple) {
				const z = doorLine(p),
					u = p.u;
				expect(panels.map((t) => t.travel)).toEqual([-u / 2, u / 2]);
				expect(passable(site, p.door, z, 0)).toBe(false);
				expect(passable(site, p.door, z, 1)).toBe(true);
				expect(passable(site, p.door + 0.411 * u, z, 0.5)).toBe(false);
				expect(passable(site, p.door + 0.69 * u, z, 1)).toBe(false);
				expect(views).toHaveLength(10);
				expect(site.path?.x).toBe(p.temple ? 0 : 5.5 * u);
				if (p.temple) {
					expect(site.statue).toEqual([
						0,
						p.y + 0.156 + 1.084,
						-f - 2.322 + 0.017,
					]);
					expect(
						site.ornaments.filter((o) => o.name === "lantern-tall"),
					).toHaveLength(6);
					expect(
						site.ornaments.filter((o) => o.name === "lantern-hanging"),
					).toHaveLength(2);
					traverse(site, [
						[0, 17.48],
						[0, -f - 0.24],
					]);
					expect(passable(site, 0, -f - 0.88, 1)).toBe(false);
					expect(groundAt(site, 0, -f - 0.2) - p.y).toBeCloseTo(0.156);
				} else {
					const x = 5.5 * u;
					traverse(site, [
						[x, 6.5 * u + 3.7],
						[x, -d + 0.811],
					]);
					traverse(site, [
						[x, 6.5 * u + 3.7],
						[x, -0.29 * u],
						[2.618 * u, -0.29 * u],
						[2.618 * u, 0.288 * u],
						[0, 0.288 * u],
						[0, 4.684 * u],
					]);
					traverse(site, [
						[0, 4 * u],
						[0, 0],
						[0.805 * u, 0],
						[0.805 * u, -1.095 * u],
						[0, -1.095 * u],
						[0, -d + 0.781],
					]);
					expect(groundAt(site, 0, 0.25 * u)).toBe(p.y);
					expect(groundAt(site, 0, 0.7 * u)).toBe(p.y / 2);
					expect(groundAt(site, 0, 1.2 * u)).toBe(0);
					expect(passable(site, 0, 0, 0)).toBe(true);
					expect(passable(site, 0, -0.574 * u, 1)).toBe(false);
				}
			} else if (p.tea) {
				expect(f).toBe(p.u);
				const x = p.door;
				traverse(site, [
					[x, 5],
					[x, 0.48],
					[x, -0.41],
					[x, -p.u + 0.553],
				]);
				traverse(site, [
					[x, 1],
					[x, -0.41],
					[-w - 0.363, -0.41],
					[-w - 0.363, -d + 0.351],
				]);
				expect(panels).toHaveLength(1);
				expect(panels[0]!.travel).toBe(-guestWidth);
				expect(passable(site, x, 0, 0)).toBe(false);
				expect(passable(site, x, 0, 0.5)).toBe(false);
				expect(passable(site, x, 0, 1)).toBe(true);
				expect(passable(site, p.fireX, -p.u + 0.319, 1)).toBe(false);
				expect(walkingEye(site, x, 0)).toBeLessThan(p.y + 0.77);
				expect(walkingEye(site, x, -0.77)).toBeGreaterThan(
					walkingEye(site, x, 0),
				);
			} else if (p.audience) {
				traverse(site, [
					[0, 5],
					[0, 1],
					[0, -f],
					[0, -d + 0.41],
				]);
				expect(passable(site, 0, -f, 0)).toBe(false);
				expect(passable(site, 0, -f, 1)).toBe(true);
				expect(passable(site, w * 0.76, -f, 1)).toBe(false);
				expect(
					groundAt(site, 0, -f - 0.25) - groundAt(site, 0, -f + 0.25),
				).toBeCloseTo(dais);
				expect(panels.map((a) => a.travel)).toEqual([-w / 2, w / 2]);
				expect(p.front * 7).toBe(24.5 + 7 * dim.extra);
				expect(p.back * 6).toBe(15);
			} else {
				const enter = w + 0.755;
				const route: XZ[] = [
					[p.door, p.warrior ? 8 : 4],
					[p.door, 2],
					[enter, 0.85],
					[enter, zStep],
					[w - 0.393, zStep],
				];
				if (p.farm || p.port) route.push([w - 0.393, -f + 0.46]);
				route.push([p.exit, -f + 0.46], [p.exit, -d - walk - 0.79]);
				traverse(site, route);
				if (p.store)
					traverse(site, [
						[enter, 1],
						[enter, -d],
						[w + 0.45, -d - walk - 2.8],
					]);
				if (p.headman) {
					traverse(site, [
						[p.guest, 22],
						[p.guest, -d + 1.83],
					]);
					expect(passable(site, p.guest + 2 * p.u, 14.81, 1)).toBe(false);
					expect(groundAt(site, p.guest, 0.53)).toBe(p.y / 2);
					for (const x of [-w, -p.u / 2]) {
						for (const [lo, hi] of [
							[0, -f],
							[-f, -d],
						] as const) {
							expect(passable(site, x, (lo + hi) / 2, 1)).toBe(true);
							expect(passable(site, x, lo - 0.42, 1)).toBe(false);
						}
					}
				}
				if (p.port) {
					traverse(site, [
						[p.door, 0],
						[p.door, quay + 1.21],
						[p.door, 0.47],
						[enter, 0.47],
						[enter, -d],
						[w + 0.45, -d - walk - 6.2],
					]);
					expect(groundAt(site, p.door, quay + 0.2)).toBe(quayY);
					expect(passable(site, p.door + stair.half, quay - 1, 1)).toBe(false);
					expect(passable(site, p.l + 0.8, -d - walk - 2, 1)).toBe(false);
				}
				expect(groundAt(site, p.exit, -d)).toBe(p.y);
				expect(passable(site, p.exit, -d, 0)).toBe(false);
				expect(passable(site, p.exit, -d, 1)).toBe(true);
			}
			for (const view of views.slice(0, -1))
				expect(
					passable(site, view.eye[0], view.eye[2], 1),
					kind + " " + view.name,
				).toBe(true);
			for (const g of [house, grounds, ...panels.map((p) => p.mesh)]) {
				expect(g.index.length % 3).toBe(0);
				expect(g.position.length).toBe(g.normal.length);
				expect(
					g.position.every(Number.isFinite) && g.normal.every(Number.isFinite),
				).toBe(true);
				expect(g.index.every((i) => i >= 0 && 3 * i < g.position.length)).toBe(
					true,
				);
			}
			if (!p.audience)
				expect(
					site.items.length + site.ornaments.length,
				).toBeGreaterThanOrEqual(3);
		}
}, 30000);

test("町奉行所とお白洲は同じ棟で、操作する建具と視点が異なる", () => {
	const office = japaneseHouse({ kind: "bugyo" }, 7);
	const court = japaneseHouse({ kind: "shirasu" }, 7);
	expect(office.site.floors).toEqual(court.site.floors);
	expect(office.site.blocks).toEqual(court.site.blocks);
	expect(office.site.items).toEqual(court.site.items);
	expect(office.site.ornaments).toEqual(court.site.ornaments);
	expect(office.site.bushes).toEqual(court.site.bushes);
	expect(office.site.path).toEqual(court.site.path);
	expect(office.views[0]!.name).toBe("玄関と式台");
	expect(court.views[0]!.name).toBe("お白洲");
	const u = office.site.p.u;
	for (const [x, z, open] of [
		[5.5 * u, 0, false],
		[0, -1.5 * u, true],
	] as const) {
		expect(passable(office.site, x, z, 0)).toBe(open);
		expect(passable(court.site, x, z, 0)).toBe(!open);
	}
});

test("家の用途、間取り、庭の種が独立し、同じ指定から復元できる", () => {
	const plans = kinds
		.filter((kind) => kind !== "shirasu")
		.map((kind) => layout({ kind }, 42));
	expect(
		new Set(
			plans.map((p) =>
				[p.bays, p.front, p.back, p.wing, p.r, p.family].join(","),
			),
		).size,
	).toBe(plans.length);
	const a = japaneseHouse({ kind: "nagasaki" }, 13);
	const b = japaneseHouse({ kind: "nagasaki" }, 13);
	expect(a.site).toEqual(b.site);
	const digest = (numbers: number[]) => Bun.hash(new Float64Array(numbers));
	expect(digest(a.house.position)).toBe(digest(b.house.position));
	expect(digest(a.grounds.position)).toBe(digest(b.grounds.position));
	expect(digest(a.grounds.position)).not.toBe(
		digest(japaneseHouse({ kind: "nagasaki" }, 14).grounds.position),
	);
	expect(new Set(a.site.items.map((it) => it.name)).size).toBe(5);
	expect(() => layout({ bay: 1.6 }, 1)).toThrow(RangeError);
	expect(() => layout({ extra: 0.5 }, 1)).toThrow(RangeError);
	expect(() => layout({}, NaN)).toThrow(RangeError);
});

test("塀際の植え込みは地面から生え、葉に主脈と表裏がある", () => {
	const { site } = japaneseHouse({ kind: "bugyo" }, 23);
	const forms = new Set(site.bushes.map((b) => b.variety));
	expect(forms.size).toBe(6);
	for (const variety of forms) {
		const b = shrubShape(variety);
		expect(b.index.every((i) => i >= 0 && i < b.position.length / 3)).toBe(
			true,
		);
		expect(b.normal.every(Number.isFinite)).toBe(true);
		expect(b.tint.every((c) => c >= 0 && c <= 1)).toBe(true);
		const leaves = b.look.filter((tag, i) => tag === 233 && i % 3 === 1);
		expect(leaves.length).toBeGreaterThan(1000);
		expect(b.grain.length * 3).toBe(b.position.length * 2);
		expect(Math.min(...b.position.filter((_, i) => i % 3 === 1))).toBeLessThan(
			0,
		);
	}
});
test("本尊は75,000バイト以内の単体GLB", async () => {
	const load = (part: string, name: string) =>
		Bun.file(
			new URL(
				"../src/parts/" + part + "/assets/" + name + ".glb",
				import.meta.url,
			),
		).arrayBuffer();
	const files = {} as Record<HouseFile, ArrayBuffer>;
	for (const key of [...householdParts, "amida"] as const)
		files[key] = await load("edo", key);
	for (const key of gardenParts) files[key] = await load("garden", key);
	const data = files.amida;
	const header = new DataView(data);
	expect(header.getUint32(0, true)).toBe(0x46546c67);
	expect(header.getUint32(8, true)).toBe(data.byteLength);
	expect(data.byteLength).toBeLessThanOrEqual(75000);
	const { statue, garden } = await houseModels(files);
	const box = new Box3().setFromObject(statue);
	expect(Math.abs(box.min.y)).toBeLessThan(0.004);
	expect(box.max.y).toBeCloseTo(1.616, 2);
	expect(box.max.x).toBeLessThan(0.814);
	// Check the instanced coils after decoding, including their contribution to the crown.
	const curls = statue.getObjectByName("Curls");
	expect(curls).toBeDefined();
	if (!curls) throw Error("螺髪がない");
	const cap = new Box3().setFromObject(curls);
	expect(cap.max.y).toBeCloseTo(box.max.y, 3);
	expect(cap.min.y).toBeGreaterThan(1.1);
	expect(cap.max.x - cap.min.x).toBeGreaterThan(0.38);
	for (const key of gardenParts) {
		const shape = garden[key];
		shape.computeBoundingBox();
		expect(Math.abs(shape.boundingBox!.min.y)).toBeLessThan(0.005);
		expect(shape.getAttribute("aLook").count).toEqual(
			shape.getAttribute("position").count,
		);
	}
});

test("切石と縁石は歩行面から3 mm以内で、寺の参道の両側には乱張りを施す", () => {
	const size = { x: 3.32, start: 1.898, end: 17.94, half: 1.112 };
	for (const temple of [false, true]) {
		const path = built();
		approach(path, size, 7, temple);
		expect(path.position.length).toEqual(path.look.length);
		const edges = path.position
			.filter((_, i) => i % 3 === 0)
			.map((x) => Math.abs(x - size.x));
		expect(Math.max(...edges)).toBeCloseTo(size.half + (temple ? 0.496 : 0), 1);
		const surface = path.position.filter(
			(_, i) => i % 3 === 1 && path.normal[i] === 1,
		);
		expect(surface.length).toBeGreaterThan(200);
		expect(surface.every((y) => Math.abs(y - 0.014) <= 0.00301)).toBe(true);
	}
});
