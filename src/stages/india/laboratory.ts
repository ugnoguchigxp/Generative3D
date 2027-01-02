import { indiaPlace } from "../../places/india";
import { ready } from "./plan";
import { BufferAttribute, BufferGeometry } from "three";
import { buildRoom, planRoom } from "../../rooms";
import { Build } from "../../places/india/builder";

const brass = 0xbb9051,
	dark = 0x313738,
	wood = 0x633e2a;
const palette: Record<string, number> = {
	"dark-floor": 0x7c6249,
	"white-ceiling": 0xe3dccd,
	"cream-wall": 0xd9cca9,
	"sage-wall": 0x88a093,
	walnut: 0x4c3427,
	pane: 0xaac5c5,
	brass,
	"lit-glass": 0xffe1aa,
};
/** Freestanding model of a light bench, independent of the speculative street layout. */
function laboratory(b: Build) {
	const plan = planRoom(
		{
			style: "western",
			wide: 6,
			deep: 5,
			high: 3.25,
			windows: 3,
			window: "grid",
			windowStuff: "walnut",
			trimStuff: "walnut",
			floorStuff: "dark-floor",
			dado: "sage-wall",
			doors: 1,
			door: "none",
		},
		3,
	);
	for (const { role, shape, stuff } of buildRoom(plan).pieces) {
		if (role === "unseen") continue;
		const g = new BufferGeometry();
		g.setAttribute("position", new BufferAttribute(shape.position, 3));
		g.setAttribute("normal", new BufferAttribute(shape.normal, 3));
		g.setIndex(new BufferAttribute(shape.index, 1));
		b.add(g, palette[stuff] ?? dark);
	}
	b.box(0x372c27, -3.35, 1.3, 0, 0.15, 2.8, 2.5);
	b.box(wood, 0, 0.78, 0, 2.52, 0.104, 1.17);
	for (const s of [-1, 1])
		for (const end of [-1, 1])
			b.box(wood, 1.12 * s, 0.371, 0.45 * end, 0.126, 0.742, 0.126);
	for (const z of [-0.491, 0.491])
		b.box(0x523925, 0, 0.637, z, 2.32, 0.215, 0.076);
	for (const x of [-1, -0.55, 0]) {
		b.pole(dark, x, 0.851, 0, 0.122, 0.043, true);
		b.pole(brass, x, 1.037, 0, 0.023, 0.345);
	}
	b.between(dark, [-1.114, 1.21, 0], [-0.776, 1.21, 0], 0.112);
	b.between(0xa6c8c5, [-0.777, 1.21, 0], [-0.762, 1.21, 0], 0.081);
	b.box(0x332f27, 0.462, 1.098, 0, 0.041, 0.531, 0.376);
	b.box(0x524a3b, 0.462, 0.863, 0, 0.224, 0.062, 0.39);
	for (const x of [-1.09, -0.84, -0.785])
		b.between(brass, [x, 1.21, 0], [x + 0.014, 1.21, 0], 0.116);
	b.box(dark, -0.55, 1.206, 0, 0.03, 0.206, 0.191);
	b.box(0x484d8e, -0.55, 1.21, 0, 0.04, 0.168, 0.151);
	b.pole(dark, 0, 1.128, 0, 0.117, 0.03, true);
	b.pole(0x739e99, 0, 1.21, 0, 0.052, 0.14, true);
	b.pole(brass, 0, 1.29, 0, 0.056, 0.029, true);
	b.pole(dark, 0, 1.04, 0.297, 0.057, 0.381);
	b.box(dark, 0, 1.205, 0.317, 0.3, 0.209, 0.282);
	for (const z of [0.166, 0.449])
		b.box(brass, 0, 1.205, z, 0.312, 0.218, 0.011);
	b.between(dark, [0, 1.206, 0.45], [0, 1.206, 0.674], 0.057);
	b.between(brass, [0, 1.206, 0.645], [0, 1.206, 0.661], 0.066);
	b.box(0x453931, 0.786, 0.861, 0.218, 0.503, 0.063, 0.344, [0, -0.18, 0]);
	b.box(0xd8caa8, 0.786, 0.9, 0.218, 0.488, 0.036, 0.329, [0, -0.18, 0]);
	for (let i = 0; i < 8; i++)
		b.box(
			0x756e55,
			0.785,
			0.92,
			0.115 + i * 0.026,
			0.381,
			0.002,
			0.004,
			[0, -0.18, 0],
		);
	for (const s of [-1, 1]) {
		b.box(wood, 2.683, 0.64, 1.86 * s, 0.55, 1.23, 1.18);
		b.box(0x493629, 2.68, 1.286, 1.86 * s, 0.61, 0.073, 1.22);
		for (let i = 0; i < 5; i++) {
			const z = s * (1.45 + i * 0.196),
				h = 0.19 + 0.104 * b.random();
			b.pole(i % 2 ? 0x79512c : 0x446861, 2.65, 1.32 + h / 2, z, 0.067, h);
			b.pole(brass, 2.65, 1.36 + h, z, 0.044, 0.08);
			b.pole(0xdecdb0, 2.65, 1.411, z, 0.069, 0.073);
		}
	}
}

export function createLaboratory(seed = 41) {
	const b = new Build(seed);
	laboratory(b);
	return ready("laboratory", indiaPlace("laboratory", b));
}
