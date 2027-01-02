/** Draws what a model says is there (./forms.ts). It knows nothing of the program: only this makes meshes. */
import {
	Box3,
	BoxGeometry,
	BufferGeometry,
	CatmullRomCurve3,
	Color,
	ConeGeometry,
	CylinderGeometry,
	DirectionalLight,
	DoubleSide,
	ExtrudeGeometry,
	Float32BufferAttribute,
	Group,
	HemisphereLight,
	InstancedMesh,
	LatheGeometry,
	Matrix4,
	Mesh,
	MeshBasicMaterial,
	MeshStandardMaterial,
	type Object3D,
	Path,
	PerspectiveCamera,
	Quaternion,
	Scene,
	Shape,
	SphereGeometry,
	TorusGeometry,
	TubeGeometry,
	Vector2,
	Vector3,
} from "three";
import type { Described, Moment, Per, Thing } from "./forms";

type Point = [number, number, number];
type Of<K extends Thing["is"]> = Extract<Thing, { is: K }>;
const up = new Vector3(0, 1, 0);
const vector = (it: Point) => new Vector3(...it);
const flat = ([x, y]: readonly [number, number]) => new Vector2(x, y);
const degrees = Math.PI / 180;
/** Points of all that is drawn by points at one moment, beyond which it is not drawn. */
const MOST = 40_000;
/** Names at one moment, beyond which it is not drawn. */
const LABELS = 40;
/** Pieces of a tube along its way. */
const rings = (points: readonly unknown[]) => Math.min(200, points.length * 8);

function geometryOf(it: Thing): BufferGeometry | undefined {
	switch (it.is) {
		case "box":
			return new BoxGeometry(...it.size);
		case "ball":
			return new SphereGeometry(it.r, 32, 24);
		case "cylinder":
			return new CylinderGeometry(it.top ?? it.r, it.r, it.h, 40, 1, !!it.open);
		case "cone":
			return new ConeGeometry(it.r, it.h, 32);
		case "ring":
			return new TorusGeometry(it.r, it.thick ?? 0.05, 14, 60);
		case "tube":
			return new TubeGeometry(
				new CatmullRomCurve3(it.points.map(vector), !!it.closed),
				rings(it.points),
				it.r,
				14,
				!!it.closed,
			);
		case "turned":
			return new LatheGeometry(
				it.profile.map(([x, y]) => new Vector2(Math.max(0, x), y)),
				48,
				0,
				(it.sweep ?? 360) * degrees,
			);
		case "plate": {
			const shape = new Shape(it.outline.map(flat));
			for (const hole of it.holes ?? [])
				shape.holes.push(new Path(hole.map(flat)));
			return new ExtrudeGeometry(shape, {
				depth: it.depth ?? 0.1,
				bevelEnabled: false,
			});
		}
		case "sheet": {
			const wide = Math.min(...it.rows.map((row) => row.length));
			const found = new BufferGeometry();
			found.setAttribute(
				"position",
				new Float32BufferAttribute(
					it.rows.flatMap((row) => row.slice(0, wide).flat()),
					3,
				),
			);
			const index: number[] = [];
			for (let r = 0; r + 1 < it.rows.length; r++)
				for (let c = 0; c + 1 < wide; c++) {
					const a = r * wide + c;
					index.push(a, a + wide, a + 1, a + 1, a + wide, a + wide + 1);
				}
			found.setIndex(index);
			found.computeVertexNormals();
			return found;
		}
	}
	return undefined;
}

function place(object: Object3D, it: Thing) {
	const { at, turn = [0, 0, 0], dir = it.toward } = it;
	object.position.set(...at);
	if (dir) object.quaternion.setFromUnitVectors(up, vector(dir).normalize());
	else
		object.rotation.set(
			turn[0] * degrees,
			turn[1] * degrees,
			turn[2] * degrees,
		);
}

type Stuff = { color?: string; opacity?: number; glow?: boolean };
const stuff = ({ color = "#888888", opacity = 1, glow }: Stuff) =>
	new MeshStandardMaterial({
		color,
		roughness: 0.6,
		side: DoubleSide,
		transparent: opacity < 1,
		opacity,
		depthWrite: opacity >= 1,
		...(glow && { emissive: color, emissiveIntensity: 0.6 }),
	});

/** A line as thick as a thing is none: whoever writes 2 means a line of two dots, as they are drawn on paper. */
const thin = (thick: number) =>
	thick > 0.3 ? Math.min(0.1, thick / 80) : thick;
function lineOf(points: readonly Point[], color: string, thick: number) {
	const count = Math.max(0, points.length - 1);
	const line = new InstancedMesh(
		new CylinderGeometry(thick, thick, 1, 8),
		new MeshBasicMaterial({ color }),
		Math.max(1, count),
	);
	line.count = count;
	line.frustumCulled = false;
	const [matrix, turn] = [new Matrix4(), new Quaternion()];
	for (let i = 0; i < count; i++) {
		const [a, b] = [vector(points[i]!), vector(points[i + 1]!)];
		const way = b.clone().sub(a);
		const long = way.length() || 1e-5;
		turn.setFromUnitVectors(up, way.divideScalar(long));
		line.setMatrixAt(
			i,
			matrix.compose(
				a.add(b).multiplyScalar(0.5),
				turn,
				new Vector3(1, long, 1),
			),
		);
	}
	return line;
}

function ballsOf(it: Of<"balls">, was?: InstancedMesh) {
	const count = it.points.length;
	const room = was && was.instanceMatrix.count >= count ? was : undefined;
	const balls =
		room ??
		new InstancedMesh(
			new SphereGeometry(1, count > 400 ? 8 : 14, count > 400 ? 6 : 10),
			new MeshStandardMaterial({ color: "#ffffff", roughness: 0.6 }),
			Math.max(1, count),
		);
	balls.frustumCulled = false;
	balls.count = count;
	const [matrix, color] = [new Matrix4(), new Color()];
	for (const [i, point] of it.points.entries()) {
		const r = Math.max(0, typeof it.r === "number" ? it.r : (it.r[i] ?? 0));
		balls.setMatrixAt(i, matrix.makeScale(r, r, r).setPosition(...point));
		const of = typeof it.color === "string" ? it.color : it.color?.[i];
		balls.setColorAt(i, color.set(of ?? "#3366cc"));
	}
	balls.instanceMatrix.needsUpdate = true;
	if (balls.instanceColor) balls.instanceColor.needsUpdate = true;
	return balls;
}

function arrowOf(it: Of<"arrow">, long: number) {
	const arrow = new Group();
	if (long > 0.01) {
		const wide = it.thick ?? 0.09;
		const head = Math.min(long * 0.5, wide * 4.5);
		const material = stuff(it);
		const shaft = new Mesh(
			new CylinderGeometry(wide, wide, long - head, 16),
			material,
		);
		const tip = new Mesh(new ConeGeometry(wide * 2.4, head, 20), material);
		shaft.position.y = (long - head) / 2;
		tip.position.y = long - head / 2;
		arrow.add(shaft, tip);
	}
	return arrow;
}

function graphOf({ size: [w, h], x, y, lines = [], dots = [] }: Of<"graph">) {
	const graph = new Group();
	const within = ([a, b]: readonly [number, number]) =>
		a >= Math.min(...x) &&
		a <= Math.max(...x) &&
		b >= Math.min(...y) &&
		b <= Math.max(...y);
	const at = ([a, b]: readonly [number, number], z = 0.05): Point => [
		((a - x[0]) / (x[1] - x[0] || 1) - 0.5) * w,
		((b - y[0]) / (y[1] - y[0] || 1) - 0.5) * h,
		z,
	];
	graph.add(
		new Mesh(
			new BoxGeometry(w + 0.3, h + 0.3, 0.05),
			new MeshStandardMaterial({ color: "#ffffff" }),
		),
		lineOf(
			[at([x[0], y[1]]), at([x[0], y[0]]), at([x[1], y[0]])],
			"#555555",
			0.015,
		),
	);
	for (const { color, points } of lines)
		graph.add(
			lineOf(
				points.filter(within).map((it) => at(it)),
				color,
				0.03,
			),
		);
	for (const { color, at: point } of dots.filter(({ at }) => within(at))) {
		const dot = new Mesh(
			new SphereGeometry(0.11, 16, 12),
			new MeshStandardMaterial({ color }),
		);
		dot.position.set(...at(point));
		graph.add(dot);
	}
	return graph;
}

function drop(object: Object3D) {
	object.removeFromParent();
	object.traverse((it) => {
		if (!(it instanceof Mesh)) return;
		(it.geometry as BufferGeometry).dispose();
		(it.material as MeshStandardMaterial).dispose();
		if (it instanceof InstancedMesh) it.dispose();
	});
}

export type Label = { text: string; at: Point };
/** One picture of a model: what is in it goes from moment to moment. */
export function openScene(
	{ quantities }: Pick<Described, "quantities">,
	per: Per,
) {
	const scene = new Scene();
	scene.background = new Color("#eef0f2");
	const sun = new DirectionalLight("#ffffff", 2.2);
	sun.position.set(-6, 12, 9);
	const root = new Group();
	scene.add(new HemisphereLight("#ffffff", "#c8ccd0", 2), sun, root);
	const there = new Map<string, { said: string; object: Object3D }>();

	/** Throws, in words for whoever wrote the model, if something cannot be drawn. */
	function make(it: Thing, was?: Object3D): Object3D {
		if (it.is === "balls")
			return ballsOf(it, was instanceof InstancedMesh ? was : undefined);
		if (it.is === "line")
			return lineOf(it.points, it.color ?? "#333333", thin(it.thick ?? 0.03));
		if (it.is === "graph") {
			const graph = graphOf(it);
			place(graph, it);
			return graph;
		}
		if (it.is === "arrow") {
			const by = per[quantities[it.of]?.scale ?? ""];
			if (by === undefined)
				throw new Error(`an arrow of ${it.of}, which has no scale`);
			const arrow = arrowOf(it, Math.abs(it.value) * by);
			const dir = (it.dir ?? it.toward)!.map((x) =>
				it.value < 0 ? -x : x,
			) as Point;
			place(arrow, { ...it, dir });
			return arrow;
		}
		const mesh = new Mesh(geometryOf(it), stuff(it));
		place(mesh, it);
		return mesh;
	}

	return {
		scene,
		/** Shows a moment, and gives the names that are to be written beside it. */
		show({ things }: Moment): Label[] {
			const labels: Label[] = [];
			const seen = new Set<string>();
			let points = 0;
			for (const [i, it] of things.entries()) {
				if (it.is === "label") {
					// (Each is kept out of the way of all others.)
					if (labels.length >= LABELS) throw new Error("too many labels");
					labels.push({ text: it.text, at: it.at });
					continue;
				}
				if (it.is === "balls" || it.is === "line") points += it.points.length;
				if (it.is === "sheet") points += it.rows.length * it.rows[0]!.length;
				if (it.is === "tube") points += rings(it.points);
				if (it.is === "turned") points += it.profile.length;
				if (it.is === "plate")
					points += [it.outline, ...(it.holes ?? [])].flat().length;
				if (it.is === "graph")
					points += (it.lines ?? []).flatMap((line) => line.points).length;
				if (points > MOST) throw new Error("too many points to be drawn");
				const id = it.id ?? `#${i}`;
				if (seen.has(id)) throw new Error(`there are two things ${id}`);
				seen.add(id);
				const { at: _, turn: __, dir: ___, toward: ____, ...shape } = it;
				const moves = !["balls", "line", "arrow", "graph"].includes(it.is);
				const said = JSON.stringify(moves ? shape : it);
				const was = there.get(id);
				if (was?.said === said) {
					if (moves) place(was.object, it);
					continue;
				}
				const object = make(it, was?.object);
				if (was && was.object !== object) drop(was.object);
				if (object.parent !== root) root.add(object);
				there.set(id, { said, object });
			}
			for (const [id, { object }] of there)
				if (!seen.has(id)) {
					drop(object);
					there.delete(id);
				}
			return labels;
		},
		/** The box around all that is shown. */
		box: () => new Box3().setFromObject(root),
		close() {
			for (const { object } of there.values()) drop(object);
			there.clear();
		},
	};
}
export type Shown = ReturnType<typeof openScene>;

/** The camera of a model, moved back until all of `box` is in the picture: a model tells it for a wide one. */
export function cameraFor(
	{ camera: { eye, to, fov } }: Pick<Described, "camera">,
	aspect: number,
	box?: Box3,
) {
	const camera = new PerspectiveCamera(fov, aspect, 0.05, 2000);
	const target = vector(to);
	const back = vector(eye).sub(target);
	const corners =
		box && !box.isEmpty()
			? [0, 1, 2, 3, 4, 5, 6, 7].map(
					(i) =>
						new Vector3(
							i & 1 ? box.max.x : box.min.x,
							i & 2 ? box.max.y : box.min.y,
							i & 4 ? box.max.z : box.min.z,
						),
				)
			: [];
	for (let i = 0; i < 24; i++) {
		camera.position.copy(target).add(back);
		camera.lookAt(target);
		camera.updateMatrixWorld();
		const all = corners.every((it) => {
			const { x, y, z } = it.clone().project(camera);
			return Math.abs(x) <= 1.02 && Math.abs(y) <= 1.02 && z < 1;
		});
		if (all) break;
		back.multiplyScalar(1.05);
	}
	return { camera, target };
}
