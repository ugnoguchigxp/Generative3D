/**
 * Curiosity's wheel for close looks. Its form is that of the rover's (../../src/algorithms/rocket/rover-wheel.ts); on top
 * of that it can be torn, dented, scratched and have broken ribs. The holes are holes: light and shadows go through.
 * An angle is as there: 0 is up while the wheel stands as it was made, and it grows toward +z.
 */
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { randomFrom } from "../ancient-greece/look";
import { pipe } from "../../src/algorithms/rocket/exterior";
import { Kit, paints, tau, type Paint } from "../../src/algorithms/rocket/kit";
import {
	marks,
	onWheel,
	putHub,
	putRib,
	ribAngle,
	ribLine,
	wheelForm,
} from "../../src/algorithms/rocket/rover-wheel";
import { meshOf, solid, type Flat } from "../../src/algorithms/solid";
import type { Mesh } from "../../src/algorithms/mesh";

/** A hole that a stone has made. Metres; `turn` is the way it runs, 0 round the wheel; `curl`: how many flaps stand up. */
export type Tear = {
	x: number;
	angle: number;
	long: number;
	wide: number;
	turn?: number;
	curl?: number;
	seed?: number;
};
/** A crack from place to place, each metres along the axle and an angle. */
export type Crack = readonly Flat[];
export type WheelState = {
	tears?: readonly Tear[];
	cracks?: readonly Crack[];
	/** How dented the skin is between its ribs, and how scratched, 0 to 1. */
	dents?: number;
	scratches?: number;
	/** Single dents, just where something has pressed: metres across and deep. */
	pressed?: readonly { x: number; angle: number; wide: number; deep: number }[];
	/** Ribs that have broken, and where along the axle. */
	broken?: readonly { rib: number; x: number }[];
	seed?: number;
};
const { skin, wide, ribs } = wheelForm;
const half = wide / 2;

/** The outline of a tear on the skin laid flat: metres along the axle and round the wheel, from its middle. */
function outline({ long, wide: across, turn = 0, seed = 1 }: Tear): Flat[] {
	const random = randomFrom(seed * 97 + 5);
	const many = Math.max(9, Math.round(long / 0.006));
	return Array.from({ length: many }, (_, i) => {
		const a = (tau * i) / many;
		// Pointed at both ends, and jagged all along.
		const jag = 0.66 + 0.62 * random();
		const round = (across / 2) * Math.sin(a) * jag;
		const along =
			(long / 2) * Math.cos(a) * (0.86 + 0.2 * random()) +
			0.12 * across * (random() - 0.5);
		return [
			along * Math.sin(turn) + round * Math.cos(turn),
			along * Math.cos(turn) - round * Math.sin(turn),
		];
	});
}

/** How far it is to the nearest rib, in radians. */
function fromRib(x: number, angle: number) {
	let near = Infinity;
	for (let i = 0; i < ribs; i++) {
		const line = lines[i]!;
		let at = line[0]![1];
		for (let k = 1; k < line.length; k++) {
			const [[x0, a0], [x1, a1]] = [line[k - 1]!, line[k]!];
			if (x >= x0) at = a0 + (a1 - a0) * Math.min(1, (x - x0) / (x1 - x0));
		}
		const off = Math.abs(((((angle - at) % tau) + tau * 1.5) % tau) - tau / 2);
		near = Math.min(near, off);
	}
	return near;
}
const lines = Array.from({ length: ribs }, (_, i) => ribLine(i));

function skinShape({ dents = 0.25, pressed = [], seed = 1 }: WheelState) {
	const random = randomFrom(seed * 31 + 7);
	const bumps = Array.from({ length: Math.round(dents * 90) }, () => ({
		x: (random() - 0.5) * wide * 0.92,
		a: random() * tau,
		r: 0.012 + 0.02 * random(),
		deep: (0.0015 + 0.0055 * random() ** 2) * (random() < 0.8 ? 1 : -0.4),
	}));
	bumps.push(
		...pressed.map(({ x, angle, wide: across, deep }) => ({
			x,
			a: angle,
			r: across / 2,
			deep,
		})),
	);
	const [across, round] = [40, ribs * 12];
	const [position, uv, index]: [number[], number[], number[]] = [[], [], []];
	for (let i = 0; i <= round; i++)
		for (let j = 0; j <= across; j++) {
			const a = (tau * i) / round;
			const x = ((j / across) * 2 - 1) * half;
			let deep = 0;
			for (const it of bumps) {
				const da = ((((a - it.a) % tau) + tau * 1.5) % tau) - tau / 2;
				const far = ((x - it.x) ** 2 + (da * skin) ** 2) / it.r ** 2;
				if (far < 6) deep += it.deep * Math.exp(-far);
			}
			if (deep) deep *= Math.min(1, fromRib(x, a) / 0.06);
			// The drum is a little fuller in the middle.
			const r = skin - deep - 0.0015 * (x / half) ** 4;
			position.push(...onWheel(x, a, r));
			uv.push(i / round, j / across);
			if (i < round && j < across) {
				const k = i * (across + 1) + j;
				index.push(k, k + across + 1, k + across + 2, k, k + across + 2, k + 1);
			}
		}
	const shape = new T.BufferGeometry();
	shape.setAttribute("position", new T.Float32BufferAttribute(position, 3));
	shape.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
	shape.setIndex(index);
	shape.computeVertexNormals();
	// The seam looks the same way from both sides.
	const normal = shape.getAttribute("normal");
	const last = round * (across + 1);
	for (let j = 0; j <= across; j++) {
		const n = new T.Vector3()
			.fromBufferAttribute(normal, j)
			.add(new T.Vector3().fromBufferAttribute(normal, last + j))
			.normalize();
		normal.setXYZ(j, n.x, n.y, n.z);
		normal.setXYZ(last + j, n.x, n.y, n.z);
	}
	return shape;
}

/** The skin laid out flat: how it is worn, and where there is none left. */
function skinPicture(state: WheelState, pixels: number, inside: boolean) {
	const { tears = [], cracks = [], scratches = 0.4, seed = 1 } = state;
	const canvas = document.createElement("canvas");
	canvas.width = pixels;
	canvas.height = Math.round((pixels * wide) / (tau * skin));
	const c = canvas.getContext("2d")!;
	const { width: w, height: h } = canvas;
	const scale = w / (tau * skin);
	const random = randomFrom(seed * 13 + 3);
	const spot = (x: number, a: number) =>
		[(a / tau) * w, h - ((x + half) / wide) * h] as const;
	c.fillStyle = inside ? "#c3c6c8" : "#9b9d9e";
	c.fillRect(0, 0, w, h);
	/** Draws it once more on the other side of the seam. */
	const round = (draw: () => void) => {
		for (const by of [-w, 0, w]) {
			c.save();
			c.translate(by, 0);
			draw();
			c.restore();
		}
	};
	for (let i = 0; i < 170; i++) {
		const [x, y, r] = [
			random() * w,
			random() * h,
			(0.015 + 0.06 * random()) * scale,
		];
		const dark = random() < 0.55;
		round(() => {
			const shade = c.createRadialGradient(x, y, 0, x, y, r);
			shade.addColorStop(
				0,
				dark
					? "rgba(88,82,78,.2)"
					: inside
						? "rgba(240,243,246,.24)"
						: "rgba(186,190,193,.24)",
			);
			shade.addColorStop(1, "rgba(120,110,100,0)");
			c.fillStyle = shade;
			c.fillRect(x - r, y - r, 2 * r, 2 * r);
		});
	}
	// Dust gathers along the ribs.
	c.lineJoin = "round";
	if (!inside)
		for (const [size, alpha] of [
			[0.03, 0.1],
			[0.018, 0.16],
		] as const)
			for (const line of lines)
				round(() => {
					c.beginPath();
					line.forEach(([x, a], i) => {
						const p = spot(x, ((a % tau) + tau) % tau);
						if (i) c.lineTo(...p);
						else c.moveTo(...p);
					});
					c.strokeStyle = `rgba(118,84,62,${alpha})`;
					c.lineWidth = size * scale;
					c.stroke();
				});
	for (let i = 0; i < scratches * (inside ? 90 : 620); i++) {
		const [x, y] = [random() * w, random() * h];
		const [way, long] = [
			(random() - 0.5) * 1.4,
			(0.004 + 0.036 * random() ** 3) * scale,
		];
		round(() => {
			c.strokeStyle =
				random() < 0.75
					? `rgba(226,229,231,${0.25 + 0.5 * random()})`
					: `rgba(52,48,46,${0.2 + 0.3 * random()})`;
			c.lineWidth = Math.max(0.7, (0.0004 + 0.0009 * random()) * scale);
			c.beginPath();
			c.moveTo(x, y);
			c.lineTo(x + Math.cos(way) * long, y + Math.sin(way) * long);
			c.stroke();
		});
	}
	const shapes = tears.map((tear) => {
		const [u, v] = spot(tear.x, ((tear.angle % tau) + tau) % tau);
		return outline(tear).map(
			([x, a]) => [u + a * scale, v - x * scale] as const,
		);
	});
	const trace = (points: readonly (readonly [number, number])[]) => {
		c.beginPath();
		points.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
		c.closePath();
	};
	// Bare metal shows at the edge of a tear.
	for (const points of shapes)
		round(() => {
			trace(points);
			c.strokeStyle = "rgba(60,54,50,.55)";
			c.lineWidth = 0.011 * scale;
			c.stroke();
			c.strokeStyle = "#e4e6e7";
			c.lineWidth = 0.0036 * scale;
			c.stroke();
		});
	const crackLines = cracks.map((crack) => {
		const points: (readonly [number, number])[] = [];
		for (let i = 1; i < crack.length; i++) {
			const [[x0, a0], [x1, a1]] = [crack[i - 1]!, crack[i]!];
			const steps = Math.ceil(Math.hypot(x1 - x0, (a1 - a0) * skin) / 0.008);
			for (let k = i === 1 ? 0 : 1; k <= steps; k++) {
				const u = k / steps;
				const off = k === 0 || k === steps ? 0 : (random() - 0.5) * 0.005;
				const [, v] = spot(x0 + (x1 - x0) * u + off, 0);
				points.push([
					((a0 + (a1 - a0) * u) / tau) * w + (random() - 0.5) * 0.004 * scale,
					v,
				]);
			}
		}
		return points;
	});
	const draw = (points: readonly (readonly [number, number])[], from = 0) => {
		c.beginPath();
		points.forEach((p, i) =>
			i > from ? c.lineTo(...p) : i === from && c.moveTo(...p),
		);
	};
	for (const points of crackLines)
		round(() => {
			draw(points);
			c.strokeStyle = "rgba(226,229,231,.7)";
			c.lineWidth = 0.0052 * scale;
			c.stroke();
		});
	c.globalCompositeOperation = "destination-out";
	c.fillStyle = "#000";
	for (const { x, angle } of marks) {
		const [u, v] = spot(x[1], ((angle[0] % tau) + tau) % tau);
		const [wideAt, highAt] = [
			(angle[1] - angle[0]) * skin * scale,
			(x[1] - x[0]) * scale,
		];
		round(() => {
			c.beginPath();
			c.roundRect(u, v, wideAt, highAt, 0.0045 * scale);
			c.fill();
		});
	}
	for (const points of shapes)
		round(() => {
			trace(points);
			c.fill();
		});
	for (const points of crackLines)
		round(() => {
			c.strokeStyle = "#000";
			for (let i = 1; i < points.length; i++) {
				// It gapes in the middle and closes toward its ends.
				const u = i / points.length;
				c.lineWidth = Math.max(
					1.4,
					(0.0012 + 0.0036 * Math.sin(Math.PI * u)) * scale,
				);
				c.lineCap = "round";
				c.beginPath();
				c.moveTo(...points[i - 1]!);
				c.lineTo(...points[i]!);
				c.stroke();
			}
		});
	const map = new T.CanvasTexture(canvas);
	map.colorSpace = T.SRGBColorSpace;
	map.wrapS = T.RepeatWrapping;
	map.anisotropy = 8;
	return map;
}

const buffer = ({ position, normal, index }: Mesh) => {
	const shape = new T.BufferGeometry();
	shape.setAttribute("position", new T.BufferAttribute(position, 3));
	shape.setAttribute("normal", new T.BufferAttribute(normal, 3));
	shape.setIndex(new T.BufferAttribute(index, 1));
	return shape;
};

/** Skin that the stone has bent out of its way still hangs at the edges of the tears. */
function flaps(tears: readonly Tear[]) {
	const position: number[] = [];
	for (const tear of tears) {
		const { curl = 3, seed = 1 } = tear;
		const random = randomFrom(seed * 53 + 11);
		const edge = outline(tear);
		const many = edge.length;
		for (let k = 0; k < curl; k++) {
			const from = Math.floor(((k + 0.25 + 0.5 * random()) / curl) * many);
			const span = Math.max(2, Math.round(many * (0.1 + 0.08 * random())));
			const [p, q] = [edge[from % many]!, edge[(from + span) % many]!];
			const middle = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2] as const;
			const size = Math.min(
				0.75 * Math.hypot(...middle),
				0.7 * Math.hypot(p[0] - q[0], p[1] - q[1]),
			);
			const far = Math.hypot(...middle) || 1;
			// Most are pushed in, the way the stone went; some have been turned out again.
			const way = random() < 0.62 ? -1 : 1;
			const bend = 0.7 + 0.75 * random();
			const lean = (random() - 0.5) * 0.6;
			const steps = 4;
			const row = (i: number) => {
				const u = i / steps;
				const angle = bend * u * 1.25;
				const reach = size * u;
				const [inward, up] = [
					reach * Math.cos(angle),
					way * reach * Math.sin(angle),
				];
				const narrow = (1 - u) ** 0.8;
				return [p, q].map((it) => {
					const x = middle[0] + (it[0] - middle[0]) * narrow;
					const a = middle[1] + (it[1] - middle[1]) * narrow;
					return onWheel(
						tear.x + x - (middle[0] / far) * inward + lean * reach * 0.5,
						tear.angle + (a - (middle[1] / far) * inward) / skin,
						skin + up,
					);
				});
			};
			for (let i = 0; i < steps; i++) {
				const [[a, b], [d, e]] = [row(i), row(i + 1)] as [
					[Flat3, Flat3],
					[Flat3, Flat3],
				];
				position.push(...a, ...b, ...e, ...a, ...e, ...d);
			}
		}
	}
	const shape = new T.BufferGeometry();
	shape.setAttribute("position", new T.Float32BufferAttribute(position, 3));
	shape.computeVertexNormals();
	return shape;
}
type Flat3 = readonly [number, number, number];

/**
 * `pixels` round the wheel: 4096 for one that fills the picture, 1024 for one of six on a rover. `apart`: every rib is a
 * mesh of its own in `ribs`, to be lit or taken away.
 */
export function roverWheel(
	state: WheelState = {},
	{ pixels = 2048, apart = false } = {},
) {
	const object = new T.Group();
	const { tears = [], broken = [] } = state;
	const shape = skinShape(state);
	const outside = new T.MeshStandardMaterial({
		map: skinPicture(state, pixels, false),
		alphaTest: 0.5,
		metalness: 0.62,
		roughness: 0.46,
	});
	const inside = new T.MeshStandardMaterial({
		map: skinPicture(state, pixels / 2, true),
		alphaTest: 0.5,
		metalness: 0.72,
		roughness: 0.34,
		side: T.BackSide,
	});
	const ribbed = new T.MeshStandardMaterial({
		color: "#7f8182",
		metalness: 0.62,
		roughness: 0.42,
	});
	const bare = new T.MeshStandardMaterial({
		color: "#d3d6d8",
		metalness: 0.7,
		roughness: 0.32,
		side: T.DoubleSide,
	});
	const add = (geometry: T.BufferGeometry, material: T.Material) => {
		const mesh = new T.Mesh(geometry, material);
		mesh.castShadow = mesh.receiveShadow = true;
		object.add(mesh);
		return mesh;
	};
	add(shape, outside);
	add(shape, inside);
	if (tears.length) add(flaps(tears), bare);
	const ribShapes = lines.map((line, rib) => {
		const cut = broken.find((it) => it.rib === rib);
		const box = solid();
		if (!cut) putRib(box, line);
		else {
			const at = (x: number): Flat => {
				const k = Math.max(
					1,
					line.findIndex(([to]) => to >= x),
				);
				const [[x0, a0], [x1, a1]] = [line[k - 1]!, line[k]!];
				return [x, a0 + ((a1 - a0) * (x - x0)) / (x1 - x0)];
			};
			const [left, right] = [at(cut.x - 0.005), at(cut.x + 0.005)];
			putRib(box, [...line.filter(([x]) => x < left[0]), left]);
			// The other half has sunk, and does not meet it any more.
			const off = ([x, a]: Flat): Flat => [
				x,
				a + 0.05 * Math.max(0, 1 - (x - cut.x) / 0.16),
			];
			putRib(
				box,
				[off(right), ...line.filter(([x]) => x > right[0]).map(off)],
				{
					low: 0.004,
				},
			);
		}
		return buffer(meshOf(box));
	});
	const ribMeshes: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>[] = [];
	if (apart)
		for (const it of ribShapes)
			ribMeshes.push(add(it, ribbed.clone()) as (typeof ribMeshes)[number]);
	else {
		add(mergeGeometries(ribShapes), ribbed);
		for (const it of ribShapes) it.dispose();
	}
	const kit = new Kit(2);
	putHub(kit, (own, points, width) => pipe(own, "satin", points, width));
	for (const x of [-half, half])
		add(
			new T.LatheGeometry(
				[
					new T.Vector2(skin - 0.012, -0.003),
					new T.Vector2(skin + 0.004, -0.003),
					new T.Vector2(skin + 0.004, 0.003),
					new T.Vector2(skin - 0.012, 0.003),
					new T.Vector2(skin - 0.012, -0.003),
				],
				96,
			)
				.rotateZ(Math.PI / 2)
				.translate(x, 0, 0),
			ribbed,
		);
	for (const { paint, shape: own } of kit.surfaces()) {
		const [r, g, b, metalness, roughness] = paints[paint as Paint];
		add(
			buffer(own),
			new T.MeshStandardMaterial({
				color: new T.Color(r, g, b),
				metalness: metalness * 0.8,
				roughness,
			}),
		);
	}
	return {
		object,
		ribs: ribMeshes,
		/** As if a lamp burned inside: its light is seen through every hole. */
		glow(much: number, colour = "#ffdcae") {
			inside.emissive.set(colour);
			inside.emissiveIntensity = much;
		},
		/** All of it shines in a colour, to point it out; 0 leaves it as it is. */
		shine(colour: string, much: number) {
			for (const it of [outside, ribbed]) {
				it.emissive.set(colour);
				it.emissiveIntensity = much;
			}
		},
		/** Its skin and ribs in another colour; none gives it its own again. */
		tint(colour = "#ffffff") {
			outside.color.set(colour);
			ribbed.color.set("#7f8182").multiply(new T.Color(colour));
		},
		dispose() {
			for (const mesh of object.children as T.Mesh<
				T.BufferGeometry,
				T.MeshStandardMaterial
			>[]) {
				mesh.geometry.dispose();
				mesh.material.map?.dispose();
				mesh.material.dispose();
			}
			object.removeFromParent();
		},
	};
}
export { ribAngle, onWheel, wheelForm };
