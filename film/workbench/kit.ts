/** 机の上の模型が共通に使う、材質・光・形。長さは模型の都合で、1がおよそ手のひら一つ。 */
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export const serif = '"Hiragino Mincho ProN","Yu Mincho",serif';
export const sans = '"Hiragino Sans","Yu Gothic",sans-serif';

export type Draw = (c: CanvasRenderingContext2D, w: number, h: number) => void;
/** 1辺 `w`×`h` の絵。文字がぼけないよう、長い辺を `px` 画素で描く。 */
export function picture(w: number, h: number, px: number, draw: Draw) {
	const canvas = document.createElement("canvas");
	const scale = px / Math.max(w, h);
	canvas.width = Math.round(w * scale);
	canvas.height = Math.round(h * scale);
	draw(canvas.getContext("2d")!, canvas.width, canvas.height);
	const map = new T.CanvasTexture(canvas);
	map.colorSpace = T.SRGBColorSpace;
	map.anisotropy = 8;
	return map;
}
/** 同じ数からは、いつも同じ並びが出る。 */
export function chance(seed: number) {
	let s = seed >>> 0;
	return () => {
		s = (s + 0x6d2b79f5) >>> 0;
		let t = Math.imul(s ^ (s >>> 15), 1 | s);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}
function grain(dark: string, light: string, seed: number) {
	const map = picture(2, 1, 1024, (c, w, h) => {
		const next = chance(seed);
		c.fillStyle = light;
		c.fillRect(0, 0, w, h);
		for (let i = 0; i < 260; i++) {
			const y = next() * h;
			const lean = (next() - 0.5) * 14;
			c.strokeStyle = dark;
			c.globalAlpha = 0.04 + next() * 0.13;
			c.lineWidth = 0.6 + next() * 3.2;
			c.beginPath();
			c.moveTo(0, y);
			c.bezierCurveTo(w * 0.3, y + lean, w * 0.7, y - lean, w, y);
			c.stroke();
		}
	});
	map.wrapS = map.wrapT = T.RepeatWrapping;
	return map;
}
/** 作品で一度だけ作り、全部の模型で分け合う材質。 */
export function materials(tools: {
	quill: T.Group;
	pencil: T.Group;
	sheet: T.Group;
}) {
	const metal = (color: number, roughness: number) =>
		new T.MeshStandardMaterial({ color, roughness, metalness: 0.86 });
	const matte = (color: number, roughness = 0.72) =>
		new T.MeshStandardMaterial({ color, roughness });
	return {
		tools,
		brass: metal(0xb6935c, 0.34),
		oldBrass: metal(0x927448, 0.5),
		steel: metal(0x9a9da0, 0.36),
		lead: metal(0x6b6d70, 0.62),
		walnut: new T.MeshStandardMaterial({
			map: grain("#2a1a10", "#6d4c35", 7),
			roughness: 0.62,
		}),
		oak: new T.MeshStandardMaterial({
			map: grain("#5d4327", "#a5835c", 19),
			roughness: 0.68,
		}),
		/** 布を掛けた机。 */
		cloth: matte(0x4c5b56, 0.95),
		/** 緑の、敷き物を貼った事務机。 */
		lino: matte(0x5a6a5f, 0.82),
		/** 実験室の、灰色の机。 */
		slate: matte(0x515c63, 0.68),
		/** いまの、明るい机。 */
		pale: matte(0x95a0a1, 0.74),
		paper: matte(0xe6dcc6, 0.92),
		ivory: matte(0xddd0b6, 0.55),
		ink: matte(0x2b2a2e, 0.7),
		red: matte(0x9c4f45, 0.8),
	};
}
export type Stuff = ReturnType<typeof materials>;

export function add<G extends T.BufferGeometry>(
	to: T.Object3D,
	shape: G,
	stuff: T.Material,
	at: readonly [number, number, number] = [0, 0, 0],
) {
	const mesh = new T.Mesh(shape, stuff);
	mesh.position.set(...at);
	mesh.castShadow = mesh.receiveShadow = true;
	to.add(mesh);
	return mesh;
}
export const box = (w: number, h: number, d: number, round = 0.012) =>
	new RoundedBoxGeometry(
		w,
		h,
		d,
		3,
		Math.min(round, w / 2.1, h / 2.1, d / 2.1),
	);
/** 軸が手前を向いた円柱。 */
export const pin = (r: number, long: number, sides = 40) =>
	new T.CylinderGeometry(r, r, long, sides).rotateX(Math.PI / 2);
/** 平らな輪郭を、角を落とした板にする。裏が z=0。 */
export const plate = (shape: T.Shape, thick: number, bevel = 0.008) =>
	new T.ExtrudeGeometry(shape, {
		depth: thick - 2 * bevel,
		bevelSize: bevel,
		bevelThickness: bevel,
		bevelSegments: 2,
		curveSegments: 40,
	}).translate(0, 0, bevel);

/** 金属に映る部屋。明かりそのものは場面ごとに置く。 */
export function mirrored(renderer: T.WebGLRenderer) {
	const maker = new T.PMREMGenerator(renderer);
	const room = new RoomEnvironment();
	const made = maker.fromScene(room, 0.04);
	room.dispose();
	maker.dispose();
	return made;
}
/** 左上の窓からの光と、部屋の明るさ。`warm` は 0 が昼、1 がろうそく。 */
export function lit(scene: T.Scene, env: T.Texture, warm: number, reach = 4) {
	scene.environment = env;
	scene.environmentIntensity = 0.34 - 0.12 * warm;
	const key = new T.DirectionalLight(
		new T.Color(0xfff1dc).lerp(new T.Color(0xffc98d), warm),
		2.5 - 0.3 * warm,
	);
	key.position.set(-3.2, 5.4, 5.2);
	key.castShadow = true;
	key.shadow.mapSize.set(2048, 2048);
	key.shadow.radius = 5;
	key.shadow.normalBias = 0.012;
	key.shadow.bias = -0.0004;
	Object.assign(key.shadow.camera, {
		left: -reach,
		right: reach,
		top: reach,
		bottom: -reach,
		near: 0.5,
		far: 18,
	});
	const fill = new T.HemisphereLight(0xdfe4ea, 0x6d5a48, 0.62 - 0.25 * warm);
	scene.add(key, key.target, fill);
	return { key, fill };
}
export function forget(scene: T.Object3D) {
	scene.traverse((o) => {
		if (o instanceof T.DirectionalLight) o.shadow.dispose();
		if (!(o instanceof T.Mesh)) return;
		if (o instanceof T.InstancedMesh) o.dispose();
		o.geometry.dispose();
		for (const m of [o.material].flat()) {
			m.map?.dispose();
			m.emissiveMap?.dispose();
			m.dispose();
		}
	});
}

const clamp = (x: number) => Math.min(1, Math.max(0, x));
/** `from` から `long` 秒で 0 から 1 へ、なめらかに。 */
export const over = (t: number, from: number, long: number) => {
	const k = clamp((t - from) / long);
	return k * k * (3 - 2 * k);
};
/** 文字の付いた札。表だけに書き、角は丸い。 */
export function tag(
	text: string,
	w: number,
	h: number,
	look: { ink?: string; back?: string; size?: number; font?: string } = {},
) {
	const { ink = "#2f2a28", back = "#e2d7bf", size = 0.52, font = sans } = look;
	const map = picture(w, h, 768, (c, width, height) => {
		c.fillStyle = back;
		c.fillRect(0, 0, width, height);
		c.fillStyle = ink;
		c.textAlign = "center";
		c.textBaseline = "middle";
		const rows = text.split("\n");
		const tall = (height * size) / rows.length;
		c.font = `600 ${tall}px ${font}`;
		const widest = Math.max(...rows.map((row) => c.measureText(row).width));
		const fits = Math.min(1, (width * 0.9) / widest);
		c.font = `600 ${tall * fits}px ${font}`;
		for (const [i, row] of rows.entries())
			c.fillText(
				row,
				width / 2,
				height / 2 + (i - (rows.length - 1) / 2) * tall * fits * 1.3,
			);
	});
	const group = new T.Group();
	const side = new T.MeshStandardMaterial({ color: back, roughness: 0.8 });
	add(group, box(w, h, 0.03, 0.01), side);
	const front = add(
		group,
		new T.PlaneGeometry(w * 0.985, h * 0.96),
		new T.MeshStandardMaterial({ map, roughness: 0.8 }),
		[0, 0, 0.0165],
	);
	front.castShadow = false;
	return group;
}
/** 明かり。`set(0..1)` で、そのものが光る。 */
export function lamp(r: number, hot = 0xffc46b, cold = 0x5b4a3c) {
	const stuff = new T.MeshStandardMaterial({
		color: cold,
		emissive: hot,
		emissiveIntensity: 0,
		roughness: 0.35,
	});
	const mesh = new T.Mesh(new T.SphereGeometry(r, 28, 20), stuff);
	mesh.castShadow = true;
	return {
		mesh,
		set(on: number) {
			stuff.emissiveIntensity = 1.9 * on;
		},
	};
}
/** 折れ線の角を丸めた道。線や溝や、その上を走る光に使う。 */
export function route(
	points: readonly (readonly [number, number])[],
	z = 0,
	bend = 0.12,
) {
	const path = new T.CurvePath<T.Vector3>();
	const at = points.map(([x, y]) => new T.Vector3(x, y, z));
	let from = at[0]!;
	for (let i = 1; i < at.length; i++) {
		const corner = at[i]!;
		const next = at[i + 1];
		if (!next) {
			path.add(new T.LineCurve3(from, corner));
			break;
		}
		const near = corner.clone().add(
			from
				.clone()
				.sub(corner)
				.setLength(Math.min(bend, from.distanceTo(corner) / 2)),
		);
		const far = corner.clone().add(
			next
				.clone()
				.sub(corner)
				.setLength(Math.min(bend, next.distanceTo(corner) / 2)),
		);
		path.add(new T.LineCurve3(from, near));
		path.add(new T.QuadraticBezierCurve3(near, corner, far));
		from = far;
	}
	return path;
}
