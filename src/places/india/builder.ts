import {
	BoxGeometry,
	Shape,
	ExtrudeGeometry,
	TorusGeometry,
	CanvasTexture,
	Color,
	CylinderGeometry,
	DodecahedronGeometry,
	Euler,
	Group,
	InstancedMesh,
	Matrix4,
	Mesh,
	MeshBasicMaterial,
	InstancedBufferAttribute,
	MeshLambertMaterial,
	PlaneGeometry,
	Quaternion,
	SphereGeometry,
	SRGBColorSpace,
	Vector3,
	BufferGeometry,
	BufferAttribute,
	type Texture,
} from "three";
import { finish, skins } from "./finish";
import { streetPath } from "../../parts/paths/street";
import { streetTrees, type Planting } from "../../parts/trees/street";
import { rock, rockForms } from "../../algorithms/rock";
import { randomOf } from "../../algorithms/random";

export type XYZ = readonly [number, number, number];
type Colour = number | string;
const up = new Vector3(0, 1, 0);
const unit: XYZ = [0, 0, 0];

const boxes = () => new BoxGeometry();
function curve(open: boolean) {
	const shape = new Shape();
	shape.absellipse(0, 0, 0.5, 1, 0, Math.PI, false, 0);
	if (open) {
		shape.lineTo(-0.435, 0);
		shape.absellipse(0, 0, 0.435, 0.849, Math.PI, 0, true, 0);
	}
	shape.closePath();
	return new ExtrudeGeometry(shape, {
		depth: 1,
		bevelEnabled: false,
		curveSegments: 18,
	}).translate(0, 0, -0.5);
}
function fabric() {
	const g = new BoxGeometry(1, 1, 0.012, 19, 8, 1);
	const p = g.getAttribute("position");
	for (let i = 0; i < p.count; i++) {
		const [x, y] = [p.getX(i), p.getY(i)];
		const hang = 0.5 - y;
		p.setZ(
			i,
			p.getZ(i) +
				hang * 0.079 +
				(0.015 + 0.051 * hang) * Math.sin(23 * x + y * 1.52),
		);
		p.setY(i, y - 0.021 * (1 - 4 * x * x) + 0.015 * hang * Math.cos(8 * x));
	}
	g.computeVertexNormals();
	return g;
}
function bed(seed: number) {
	const shape = rock(rockForms.sandstone, seed),
		g = new BufferGeometry();
	g.setAttribute("position", new BufferAttribute(shape.position, 3));
	g.setAttribute("normal", new BufferAttribute(shape.normal, 3));
	g.setIndex(new BufferAttribute(shape.index, 1));
	g.center();
	const size = g.boundingBox!.getSize(new Vector3());
	return g.scale(1 / size.x, 1 / size.y, 1 / size.z);
}
const geometries = {
	outcrop: () => bed(20),
	ledge: () => bed(31),
	fabric,
	arch: () => curve(true),
	fan: () => curve(false),
	link: () => new TorusGeometry(0.45, 0.047, 4, 14),
	box: boxes,
	rod: () => new CylinderGeometry(0.5, 0.5, 1, 10),
	column: () => new CylinderGeometry(0.46, 0.5, 1, 28),
	disc: () => new CylinderGeometry(0.5, 0.5, 1, 32),
	rock: () => new DodecahedronGeometry(0.5, 0),
	ball: () => new SphereGeometry(0.5, 10, 7),
};
type Primitive = keyof typeof geometries;
type Batch = {
	matrix: Matrix4[];
	colours: Color[];
	skin: number[];
	lamps: number[];
};

type Goods =
	"fruit" | "wicker" | "flowers" | "box" | "seat" | "cask" | "folded";
export class Build {
	readonly goods = new Map<Goods, { matrix: Matrix4; tint: Color }[]>();
	put(
		kind: Goods,
		x: number,
		y: number,
		z: number,
		turn = 0,
		colour = 0xffffff,
	) {
		const matrix = this.transform
			.clone()
			.multiply(new Matrix4().makeRotationY(turn).setPosition(x, y, z));
		const entries = this.goods.get(kind) ?? [];
		entries.push({ matrix, tint: new Color(colour) });
		this.goods.set(kind, entries);
	}
	readonly group = new Group();
	readonly random: () => number;
	readonly sun = new Vector3();
	readonly reflection = { value: null as Texture | null };
	private trees: Planting[] = [];
	plant(kind: Planting["kind"], x: number, z: number, height: number, y = 0) {
		this.trees.push({
			kind,
			x,
			z,
			height,
			y,
			turn: this.random() * Math.PI * 2,
		});
	}
	path(
		[x, z]: readonly [number, number],
		[a, c]: readonly [number, number],
		options: Parameters<typeof streetPath>[1],
	) {
		const heading = Math.atan2(c - z, a - x);
		const mesh = streetPath(
			[
				{ x, y: 0, z, s: 0, heading },
				{ x: a, y: 0, z: c, s: Math.hypot(a - x, c - z), heading },
			],
			options,
			this.sun,
			this.reflection,
		);
		this.group.add(mesh);
	}
	private type: keyof typeof skins = "plaster";
	private lamps: Vector3[] = [];
	use(kind: keyof typeof skins, draw: () => void) {
		const last = this.type;
		this.type = kind;
		draw();
		this.type = last;
	}
	lit(at: XYZ[], draw: () => void) {
		const previous = this.lamps;
		this.lamps = at.map((p) => new Vector3(...p).applyMatrix4(this.transform));
		draw();
		this.lamps = previous;
	}
	private transform = new Matrix4();
	private batches = new Map<Primitive, Batch>();
	private mat = finish();
	constructor(seed: number) {
		this.random = randomOf(seed);
	}
	pick<T>(items: readonly T[]) {
		return items[Math.floor(this.random() * items.length)]!;
	}
	at(x: number, y: number, z: number, yaw: number, draw: () => void) {
		const saved = this.transform;
		this.transform = saved
			.clone()
			.multiply(new Matrix4().makeRotationY(yaw).setPosition(x, y, z));
		draw();
		this.transform = saved;
	}
	piece(
		kind: Primitive,
		colour: Colour,
		pos: XYZ,
		size: XYZ,
		tilt: XYZ | Quaternion = unit,
	) {
		let batch = this.batches.get(kind);
		if (!batch) {
			batch = { matrix: [], colours: [], skin: [], lamps: [] };
			this.batches.set(kind, batch);
		}
		const rot =
			tilt instanceof Quaternion
				? tilt
				: new Quaternion().setFromEuler(new Euler(...tilt, "YXZ"));
		batch.matrix.push(
			new Matrix4()
				.compose(new Vector3(...pos), rot, new Vector3(...size))
				.premultiply(this.transform),
		);
		const location = new Vector3().setFromMatrixPosition(batch.matrix.at(-1)!);
		batch.skin.push(
			skins[this.type],
			location.x * 3.46 + location.z * 0.67 + location.y * 1.3,
		);
		const bulb = this.lamps.reduce(
			(best, lamp) =>
				lamp.distanceToSquared(location) < best.distanceToSquared(location)
					? lamp
					: best,
			new Vector3(0, -800, 0),
		);
		batch.lamps.push(...bulb.toArray());
		batch.colours.push(
			new Color(colour).multiplyScalar(0.93 + this.random() * 0.14),
		);
	}
	box(
		c: Colour,
		x: number,
		y: number,
		z: number,
		w: number,
		h: number,
		d: number,
		tilt?: XYZ,
	) {
		this.piece("box", c, [x, y, z], [w, h, d], tilt);
	}
	pole(
		c: Colour,
		x: number,
		y: number,
		z: number,
		r: number,
		h: number,
		fine = false,
	) {
		this.piece(fine ? "disc" : "rod", c, [x, y, z], [2 * r, h, 2 * r]);
	}
	between(c: Colour, start: XYZ, end: XYZ, r: number, flat?: number) {
		const p = new Vector3(...start),
			v = new Vector3(...end).sub(p);
		const length = v.length();
		this.piece(
			flat ? "box" : "rod",
			c,
			p.addScaledVector(v, 0.5).toArray(),
			[2 * r, length, flat ?? 2 * r],
			new Quaternion().setFromUnitVectors(up, v.normalize()),
		);
	}
	add(geometry: BufferGeometry, colour: Colour) {
		geometry.applyMatrix4(this.transform);
		const mesh = new Mesh(geometry, new MeshLambertMaterial({ color: colour }));
		mesh.castShadow = mesh.receiveShadow = true;
		this.group.add(mesh);
	}
	sign(
		c: Colour,
		ink: string,
		text: string,
		x: number,
		y: number,
		z: number,
		w: number,
		h: number,
	) {
		this.box(c, x, y, z, w, h, 0.065);
		if (typeof CanvasRenderingContext2D === "undefined") return;
		const canvas = document.createElement("canvas");
		canvas.height = 128;
		canvas.width = Math.min(2048, Math.round((w / h) * 128));
		const ctx = canvas.getContext("2d")!;
		ctx.fillStyle = ink;
		ctx.strokeStyle = ink;
		ctx.lineWidth = 2;
		ctx.strokeRect(5, 6, canvas.width - 10, 116);
		ctx.lineWidth = 1;
		ctx.strokeRect(12, 12, canvas.width - 24, 104);
		ctx.font = "bold 75px Georgia, Kohinoor Bangla, serif";
		ctx.textAlign = "center";
		ctx.textBaseline = "middle";
		ctx.fillText(text, canvas.width / 2, 68, canvas.width - 56);
		if (w / h > 5)
			for (const side of [1, -1]) {
				const gap = (canvas.width - ctx.measureText(text).width) / 2;
				if (gap < 115) continue;
				ctx.save();
				ctx.translate(side === 1 ? gap * 0.47 : canvas.width - gap * 0.47, 64);
				for (let j = 0; j < 8; j++) {
					ctx.rotate(Math.PI / 4);
					ctx.beginPath();
					ctx.ellipse(0, -19, 5, 15, 0, 0, Math.PI * 2);
					ctx.fill();
				}
				ctx.restore();
			}
		const map = new CanvasTexture(canvas);
		map.colorSpace = SRGBColorSpace;
		const sign = new Mesh(
			new PlaneGeometry(w, h),
			new MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
		);
		sign.position.set(x, y, z + 0.035);
		sign.applyMatrix4(this.transform);
		this.group.add(sign);
	}
	finish() {
		for (const [kind, b] of this.batches) {
			const mesh = new InstancedMesh(
				geometries[kind](),
				this.mat,
				b.matrix.length,
			);
			mesh.geometry.setAttribute(
				"aFinish",
				new InstancedBufferAttribute(new Float32Array(b.skin), 2),
			);
			mesh.geometry.setAttribute(
				"aLight",
				new InstancedBufferAttribute(new Float32Array(b.lamps), 3),
			);
			for (const [i, m] of b.matrix.entries()) {
				mesh.setMatrixAt(i, m);
				mesh.setColorAt(i, b.colours[i]!);
			}
			mesh.castShadow = mesh.receiveShadow = true;
			this.group.add(mesh);
		}
		this.batches.clear();
		if (this.trees.length) this.group.add(streetTrees(this.trees));
		this.trees = [];
		return this.group;
	}
}
