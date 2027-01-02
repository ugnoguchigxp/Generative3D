/**
 * Bands of woven wool wound round the shins from the shoe up to under the knee, over the trousers. Each turn laps
 * over the one below it, so that its lower edge stands out.
 */
import { Vector3 } from "three";
import {
	bounds,
	type Builder,
	hull,
	lerp,
	mixed,
	type Point,
	reach,
} from "./extras-mesh";
import type { Outfit } from "./outfit";
import type { Art } from "./piece";
import type { Foot } from "./shoes-foot";
import type { BottomCut, Choice } from "./wear-kind";
import { KNEE } from "./wear-mesh";

export const legWraps: Choice[] = [
	{ name: "none", label: "なし" },
	{ name: "wound", label: "巻いた脚絆" },
	{ name: "shinGuards", label: "捕手のすね当て" },
	{ name: "suneate", label: "篠臑当" },
];
const share = (n: number) => Math.min(1, Math.max(0, n));
/** How much of the way from the ankle to the knee is wound: nothing on bare feet, and nothing within a tall boot. */
export const woundTo = (wear: Pick<Outfit, "wraps" | "wrapsHigh" | "shoes">) =>
	(wear.wraps === "wound" || wear.wraps === "suneate") &&
	!/^(none|tallBoots)$/.test(wear.shoes)
		? lerp(0.42, 0.88, share(wear.wrapsHigh))
		: 0;
/** How high the ankle is of the middling body. */
export const ANKLE = 0.08;
/** How high on the middling body the bands end that go round these legs, or 0: shorts and skirts are not held by them. */
export function heldAt(cut: BottomCut | undefined, wear: Outfit) {
	const winds = woundTo(wear);
	const held = lerp(ANKLE, KNEE, winds);
	return winds && cut?.shape === "trousers" && cut.hem < held - 0.06 ? held : 0;
}
/** Metres across a band. No find of the time tells it: README.md says what is known. */
const broad = ({ wrapsWide }: Pick<Outfit, "wrapsWide">) =>
	lerp(0.045, 0.095, share(wrapsWide));

const [AROUND, STEP] = [18, 0.012];
/** How far a band stands off the skin: there are trousers under it. */
const OFF = 0.0075;
const THICK = 0.0032;
/** What is drawn of a band: its width is the upper part of the picture, the cord that ties it the rest. */
const CLOTH = 0.82;

/** The leg at heights near each other, once, so that any place on it is quickly told. */
function shin(foot: Foot, from: number, to: number) {
	const least = foot.ankle + 0.016;
	const count = Math.max(2, Math.ceil((to - from) / STEP) + 1);
	const rows = Array.from({ length: count }, (_, i) => {
		// Under the ankle there is the foot, which no band goes round here.
		const outline = hull(foot.level(Math.max(least, from + i * STEP)));
		const b = bounds(outline);
		const middle: Point = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2];
		const far = Array.from({ length: AROUND }, (_, k) => {
			const a = (k / AROUND) * Math.PI * 2;
			return reach(outline, middle, [Math.cos(a), Math.sin(a)]);
		});
		return { middle, far };
	});
	return (k: number, y: number, off: number) => {
		const at = Math.min(count - 1.001, Math.max(0, (y - from) / STEP));
		const [a, b, f] = [
			rows[Math.floor(at)]!,
			rows[Math.floor(at) + 1]!,
			at % 1,
		];
		const turn = (k / AROUND) * Math.PI * 2;
		const i = ((k % AROUND) + AROUND) % AROUND;
		const [p, q] = [Math.floor(i), Math.floor(i + 1) % AROUND];
		const r =
			off +
			lerp(
				lerp(a.far[p]!, a.far[q]!, i % 1),
				lerp(b.far[p]!, b.far[q]!, i % 1),
				f,
			);
		return foot.world(
			lerp(a.middle[0], b.middle[0], f) + Math.cos(turn) * r,
			lerp(a.middle[1], b.middle[1], f) + Math.sin(turn) * r,
			y,
		);
	};
}

/** A fitted cloth backing, vertical iron splints across the shin, and two ties round the calf. */
function suneate(mesh: Builder, foot: Foot, from: number, to: number) {
	const on = shin(foot, from, to);
	const bind = (p: Vector3) => foot.bind(0, p.y);
	const levels = [0, 0.14, 0.32, 0.5, 0.65, 0.8, 0.94, 1];
	const sectors = 2 * AROUND;
	mesh.loft(
		levels.map((t) =>
			Array.from({ length: sectors + 1 }, (_, i) => {
				const k = (i - AROUND) / 2;
				const splint = Math.abs(k) < 4.5 && !(i % 2);
				return on(k, lerp(from, to, t), OFF + (splint ? 0.009 : 0.003));
			}),
		),
		{
			bind,
			uv: (i, k) => [k / sectors, 0.02 + levels[i]! * 0.77],
		},
	);
	for (const t of [0.14, 0.8]) {
		const y = lerp(from, to, t);
		mesh.tube(
			Array.from({ length: AROUND }, (_, k) => on(k, y, OFF + 0.011)),
			0.006,
			6,
			{
				loop: true,
				bind,
				uv: () => [0.5, 0.93],
				line: 0.5,
			},
		);
	}
}

/** Winds one leg from `from` up to `to`, both above the floor. */
export function windLeg(
	mesh: Builder,
	foot: Foot,
	from: number,
	to: number,
	wear: Outfit,
) {
	if (wear.wraps === "suneate") return suneate(mesh, foot, from, to);
	const wide = Math.min(
		broad(wear) * lerp(1, foot.scale, 0.5),
		(to - from) * 0.8,
	);
	const pitch = wide * 0.66;
	const on = shin(foot, from - wide, to + wide);
	// The first turn and the last go level, so that nothing is left bare under the one or over the other.
	const rise = Math.max(1, Math.round(((to - wide - from) / pitch) * AROUND));
	const steps = rise + 2 * AROUND;
	const bind = (p: Vector3) => foot.bind(0, p.y);
	mesh.loft(
		Array.from({ length: steps + 1 }, (_, k) => {
			const y = lerp(from, to - wide, share((k - AROUND) / rise));
			return [
				on(k, y + 0.001, OFF - 0.004),
				on(k, y, OFF + THICK),
				on(k, y + wide * 0.5, OFF + THICK * 0.72),
				on(k, y + wide * 0.96, OFF),
				on(k, y + wide, OFF - 0.005),
			];
		}),
		{
			uv: (i, k) => [i / steps, CLOTH * [0.99, 0.95, 0.5, 0.03, 0.01][k]!],
			bind,
		},
	);
	// Its end is tucked in under a cord, whose own ends hang on the outer side.
	const high = to - 0.014;
	const cord = { uv: (): Point => [0.5, 0.93], bind, line: 0.7 };
	mesh.tube(
		Array.from({ length: AROUND }, (_, k) => on(k, high, OFF + THICK + 0.001)),
		0.0036,
		5,
		{ ...cord, loop: true },
	);
	// A quarter of the way round from ahead is outward.
	const side = AROUND / 6;
	const knot = on(side, high, OFF + THICK + 0.004);
	mesh.ball(
		knot,
		[
			new Vector3(0.0075, 0, 0),
			new Vector3(0, 0.007, 0),
			new Vector3(0, 0, 0.0075),
		],
		5,
		8,
		cord,
	);
	for (const g of [1, -1])
		mesh.tube(
			[0, 0.35, 0.7, 1].map((t) =>
				on(
					side + g * 0.35 * t,
					high - (0.05 + 0.012 * g) * t,
					OFF + THICK + 0.005,
				),
			),
			0.0028,
			5,
			cord,
		);
}

/** How far the plates of a catcher's shin guard stand off the leg: there are trousers under them. */
const PLATE = 0.041;
/** Plates before one shin, from the instep up over the knee; they go with the shin alone. */
export function guard(mesh: Builder, foot: Foot) {
	const { ankle, knee, scale } = foot;
	const from = ankle + 0.02;
	const to = knee + 0.055 * scale;
	const rows = 11;
	const outline = (y: number) => {
		const own = hull(foot.level(y));
		const b = bounds(own);
		const middle: Point = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2];
		return { own, middle };
	};
	const sides = 11;
	const row = (y: number, half: number, off: number) => {
		const { own, middle } = outline(y);
		return Array.from({ length: sides }, (_, k) => {
			const a = ((k / (sides - 1)) * 2 - 1) * half;
			const way: Point = [Math.cos(a), Math.sin(a)];
			const far = reach(own, middle, way) + off;
			return foot.world(middle[0] + way[0] * far, middle[1] + way[1] * far, y);
		});
	};
	const shape = Array.from({ length: rows }, (_, i) => {
		const t = i / (rows - 1);
		const y = lerp(from, to, t);
		// Broad over the knee, and round at its upper end.
		const half = 1.05 + 0.25 * Math.exp(-(((t - 0.84) / 0.14) ** 2));
		const end = Math.sqrt(
			Math.max(0.05, 1 - Math.max(0, (t - 0.84) / 0.16) ** 2),
		);
		// Each plate stands out over the one below it.
		const step = 0.004 * (1 - ((t * 5) % 1));
		const cup = 0.014 * Math.exp(-(((t - 0.84) / 0.1) ** 2));
		return { y, half: half * end, off: PLATE + step + cup };
	});
	const bind = (p: Vector3) => foot.bind(0, Math.max(p.y, ankle + 0.05));
	const sheet = (off: number, line: number) =>
		mesh.loft(
			shape.map((it) => row(it.y, it.half, it.off - off)),
			{
				uv: (i, k) => [k / (sides - 1), 1 - i / (rows - 1)],
				bind,
				line,
				toward: foot
					.world(1, 0, 0)
					.sub(foot.world(0, 0, 0))
					.multiplyScalar(off ? -1 : 1),
			},
		);
	sheet(0, 1);
	sheet(0.007, 0);
	// Two straps behind the calf.
	for (const y of [lerp(from, to, 0.28), lerp(from, to, 0.6)]) {
		const { own, middle } = outline(y);
		mesh.tube(
			Array.from({ length: 13 }, (_, k) => {
				const a = 1 + (k / 12) * (Math.PI * 2 - 2);
				const far = reach(own, middle, [Math.cos(a), Math.sin(a)]) + PLATE;
				return foot.world(
					middle[0] + Math.cos(a) * far,
					middle[1] + Math.sin(a) * far,
					y,
				);
			}),
			0.0045,
			5,
			{ uv: () => [0.02, 0.5], bind, line: 0.6 },
		);
	}
}
export function guardArt(colour: string): Art {
	return {
		key: `guard:${colour}`,
		width: 64,
		height: 128,
		draw: (on) => {
			on.fillStyle = colour;
			on.fillRect(0, 0, 64, 128);
			on.fillStyle = mixed(colour, "#14100f", 0.55);
			on.fillRect(0, 0, 4, 128);
			on.fillRect(60, 0, 4, 128);
			for (let k = 1; k < 5; k++) on.fillRect(0, (k / 5) * 128, 64, 4);
			on.fillStyle = mixed(colour, "#ffffff", 0.35);
			for (let k = 0; k < 5; k++) on.fillRect(20, (k / 5) * 128 + 8, 3, 13);
		},
	};
}

export function wrapsArt(colour: string, splints = false): Art {
	if (splints)
		return {
			key: `suneate:${colour}`,
			width: 256,
			height: 128,
			draw(on) {
				on.fillStyle = "#474957";
				on.fillRect(0, 0, 256, 128);
				for (let i = -4; i <= 4; i++) {
					const x = 128 + (i * 256) / AROUND;
					on.fillStyle = colour;
					on.fillRect(x - 6, 6, 12, 90);
					on.fillStyle = mixed(colour, "#ffffff", 0.24);
					on.fillRect(x - 3, 7, 2, 88);
				}
				on.fillStyle = "#ab9e83";
				on.fillRect(0, 105, 256, 23);
			},
		};
	const [width, height] = [1024, 80];
	return {
		key: `wraps:${colour}`,
		width,
		height,
		draw: (on) => {
			const deep = height * CLOTH;
			const dark = mixed(colour, "#1d1412", 0.42);
			on.fillStyle = colour;
			on.fillRect(0, 0, width, height);
			// Woven slantwise, turning back on itself: herringbone.
			on.strokeStyle = mixed(colour, "#1d1412", 0.13);
			on.lineWidth = 2.2;
			for (let x = 0; x < width; x += 9)
				for (let row = 0; row < 4; row++) {
					const [a, b] = [(deep * row) / 4, (deep * (row + 1)) / 4];
					on.beginPath();
					on.moveTo(x + (row % 2 ? 8 : 0), a);
					on.lineTo(x + (row % 2 ? 0 : 8), b);
					on.stroke();
				}
			// Under the next turn it lies in its shade; its own lower edge is drawn.
			on.fillStyle = mixed(colour, "#1d1412", 0.22);
			on.fillRect(0, deep * 0.26, width, deep * 0.13);
			on.fillStyle = dark;
			on.fillRect(0, deep * 0.9, width, deep * 0.1);
			on.fillStyle = mixed(colour, "#1d1412", 0.3);
			on.fillRect(0, deep, width, height - deep);
		},
	};
}
