import { expect, test } from "bun:test";
import * as T from "three";
import { norse } from "../src/algorithms/boat/norse";
import { readPart } from "../scripts/film/json/source";
import type {
	Coast,
	Crew,
	Homestead,
	Stranded,
} from "../scripts/film/vinland/parts";

const { fjords, littoral } = await readPart<Coast>("works/vinland/coast.json");
const { stations } = await readPart<Crew>("works/vinland/crew.json");
const { leaders, waiting, shipward } = await readPart<Stranded>(
	"works/vinland/stranded.json",
);
const { HARBOUR, homesteads } = await readPart<Homestead>(
	"works/vinland/homestead.json",
);

// Sample the rendered relief itself, in the coordinates of its set. All
// layers, including ice, enter the horizon as seen from the approaching ship.
function height(g: T.Group, x: number, z: number) {
	let h = -Infinity;
	for (const layer of g.children) {
		if (!(layer instanceof T.Mesh && layer.geometry instanceof T.PlaneGeometry))
			continue;
		const {
			width,
			height,
			widthSegments: n,
			heightSegments: m,
		} = layer.geometry.parameters;
		const u = Math.round((x / width + 0.5) * n),
			v = Math.round((z / height + 0.5) * m);
		if (u >= 0 && u <= n && v >= 0 && v <= m)
			h = Math.max(
				h,
				layer.geometry.getAttribute("position").getY(u + (n + 1) * v),
			);
	}
	return h;
}
test("出航地と氷の島は氷壁の位置が異なり、二つの峰の間から海に氷が下りる", () => {
	const port = new T.Group(),
		island = new T.Group();
	fjords(port, island, new T.Group(), new T.Group());
	expect(height(port, 0, 6)).toBeGreaterThan(2);
	expect(height(port, 0, 12)).toBeLessThan(0);
	expect(height(island, 0, 12)).toBeGreaterThan(1);
	expect(height(island, 0, 18)).toBeLessThan(0);
	const valley = height(island, 0, 0);
	expect(
		Math.min(height(island, -15, 0), height(island, 14, 0)),
	).toBeGreaterThan(valley + 5);
	// Follow the centre of the tongue from the snowfield down to the
	// terminus. A dense field of spikes gives many sharp reversals here.
	const section = Array.from({ length: 81 }, (_, i) =>
		height(island, 0, -9 + 0.25 * i),
	);
	expect(section[0]! - section.at(-1)!).toBeGreaterThan(4);
	const bends = section
		.slice(1, -1)
		.map((y, i) => Math.abs(y - (section[i]! + section[i + 2]!) / 2));
	expect(bends.filter((d) => d > 0.22).length).toBeLessThan(8);
}, 20000);
test("小島の両側を通る二そうは岸に触れず、救助を待つ十五人は同じ岩棚に場所がある", () => {
	const reef = new T.Group();
	littoral(reef, new T.Group(), new T.Group());
	const { isle: port } = homesteads(new T.Group());
	const inside = 9 - (norse("knarr").wide * 0.57) / 2;
	for (const sign of [-1, 1])
		for (let z = -7; z <= 7; z += 0.2) {
			expect(height(port, (sign * inside) / HARBOUR, z / HARBOUR)).toBeLessThan(
				0,
			);
		}
	expect(height(port, 0, 3 / HARBOUR)).toBeGreaterThan(0.9);
	expect(height(port, 0, 9 / HARBOUR)).toBeLessThan(0);
	const places = [
		...Object.values(leaders),
		...waiting.map(([, x, z]) => [x, z] as const),
	];
	expect(places.length).toBe(15);
	for (const [i, [x, z]] of places.entries()) {
		// Level under both feet, and dry for a metre all round.
		expect(Math.abs(height(reef, x, z) - 0.9)).toBeLessThan(0.1);
		for (const [dx, dz] of [
			[1, 0],
			[-1, 0],
			[0, 1],
			[0, -1],
		] as const)
			expect(height(reef, x + dx, z + dz)).toBeGreaterThan(0.3);
		for (const [a, b] of places.slice(i + 1))
			expect(Math.hypot(x - a, z - b)).toBeGreaterThan(0.7);
	}
	// They are seen from the moment the ship makes them out, and not on the bare rock after.
	for (const cut of [145, 148, 165]) expect(shipward(cut)).toBeUndefined();
	for (const cut of [150, 153, 155, 156, 157, 158, 161])
		expect(shipward(cut)).toBeNumber();
}, 20000);
test("島へ向かう船の甲板に三十五人の持ち場があり、舷の内側に収まる", () => {
	const { aft, waist, fore, captain, elder, lookout } = stations;
	const crew = [...aft, ...waist, ...fore];
	const all = [
		captain,
		elder,
		lookout,
		...crew.map(([, x, z]) => [x, z] as const),
	];
	const ship = norse("knarr");
	expect(all).toHaveLength(35);
	expect(new Set(crew.map(([id]) => id)).size).toBe(32);
	for (const [x, z] of all)
		expect(Math.abs(x)).toBeLessThan(ship.station(z / ship.station(1).z).half);
});
