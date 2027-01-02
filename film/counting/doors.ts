/** 同じ札の戸の列。札は裏返り、戸は手前へ開き、中の物に押された戸は、ふくらむ。 */
import * as T from "three";
import { TessellateModifier } from "three/examples/jsm/modifiers/TessellateModifier.js";
import { door } from "../../src/things/door";
import { built, clamp, drawn, put, released } from "./kit";

const [WIDE, HIGH] = [0.92, 2.02];
/** 戸の中の広さ。`deep` は戸の面から奥の壁まで。 */
export const room = { wide: 0.92, high: 2.02, deep: 1.25 } as const;
/** 札の大きさと、床からの高さ。 */
const [TAG_WIDE, TAG_HIGH, TAG_UP] = [0.68, 0.445, 1.4];
/** 開けきった時の角度。 */
const MOST = 1.75;
const HINGE = -WIDE / 2 + 0.05;
const LONG = WIDE - 0.1;
/** 開けきった戸の板。上から見た、蝶番の側と先の側の [x, z] と、板の高さ。戸口のまんなかが原点。 */
export const leaf = {
	from: [HINGE, 0],
	to: [HINGE + LONG * Math.cos(MOST), LONG * Math.sin(MOST)],
	high: HIGH,
} as const;

export type DoorNow = {
	/** 0 は閉まり、1 は開けきり。 */
	open?: number;
	/** 札の向き。0 は表、1 は裏。 */
	turned?: number;
	/** 中から押されて、ふくらむ分。0〜1。 */
	bulge?: number;
};
export type DoorsLook = {
	many?: number;
	/** 隣の戸までの間。 */
	apart?: number;
	/** 札の表と裏に書く、二行ずつ。 */
	says?: readonly [readonly string[], readonly string[]];
};
const tagOf = (lines: readonly string[]) =>
	drawn(832, 544, (pen) => {
		pen.fillStyle = "#ebe5d6";
		pen.fillRect(0, 0, 832, 544);
		pen.strokeStyle = "#7d6a52";
		pen.lineWidth = 12;
		pen.strokeRect(20, 20, 792, 504);
		for (const [i, line] of lines.entries())
			put(pen, line, [416, 544 * ((i + 0.62) / (lines.length + 0.24))], 118, {
				most: 720,
				heavy: 700,
			});
	}).map;

/** `root` は床のまんなか、壁の手前の面が z = 0。戸は手前（+z）へ開く。 */
export function doorRow({
	many = 7,
	apart = 1.5,
	says = [
		["1かごに　2本", "ぜんぶで　6本"],
		["1かごに　0本", "ぜんぶで　0本"],
	],
}: DoorsLook = {}) {
	const root = new T.Group();
	const xOf = (nth: number) => (nth - (many - 1) / 2) * apart;
	const plaster = new T.MeshStandardMaterial({
		color: "#8f8a80",
		roughness: 0.95,
	});
	const inside = new T.MeshStandardMaterial({
		color: "#6d6459",
		roughness: 0.95,
		side: T.BackSide,
	});
	const block = (
		[x0, y0, z0]: readonly [number, number, number],
		[x1, y1, z1]: readonly [number, number, number],
	) => {
		const mesh = new T.Mesh(
			new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate(
				(x0 + x1) / 2,
				(y0 + y1) / 2,
				(z0 + z1) / 2,
			),
			plaster,
		);
		mesh.castShadow = mesh.receiveShadow = true;
		root.add(mesh);
	};
	const half = room.wide / 2;
	const end = (many * apart) / 2 + 3;
	const [top, thick] = [3.1, 0.16];
	for (let nth = 0; nth <= many; nth++)
		block(
			[nth ? xOf(nth - 1) + half : -end, 0, -thick],
			[nth < many ? xOf(nth) - half : end, top, 0],
		);
	block([-end, HIGH, -thick], [end, top, -0.0005]);

	const tags = says.map(tagOf);
	const paint = {
		faces: tags.map(
			(map) => new T.MeshStandardMaterial({ map, roughness: 0.85 }),
		) as [T.MeshStandardMaterial, T.MeshStandardMaterial],
		edge: new T.MeshStandardMaterial({ color: "#a08c6e", roughness: 0.8 }),
	};
	const finer = new TessellateModifier(0.13, 5);
	const all = Array.from({ length: many }, (_, nth) => {
		const own = built(
			door({ kind: "plank", wide: WIDE, high: HIGH, stuff: "oak" }),
		);
		const at = new T.Group();
		at.position.x = xOf(nth);
		const hinge = new T.Group();
		hinge.position.x = HINGE;
		const leaves: {
			shape: T.BufferGeometry;
			rest: Float32Array;
			out: Float32Array;
		}[] = [];
		for (const part of [...own.children] as T.Mesh[]) {
			if (part.name === "frame") {
				at.add(part);
				continue;
			}
			// （ふくらんで見えるように、面を細かく分ける。）
			const rough = part.geometry;
			part.geometry = finer.modify(rough);
			rough.dispose();
			part.geometry.translate(-hinge.position.x, 0, 0);
			const { array } = part.geometry.getAttribute("position");
			leaves.push({
				shape: part.geometry,
				rest: Float32Array.from(array),
				out: Float32Array.from(part.geometry.getAttribute("normal").array),
			});
			hinge.add(part);
		}
		const tag = new T.Mesh(new T.BoxGeometry(TAG_WIDE, TAG_HIGH, 0.012), [
			...Array.from({ length: 4 }, () => paint.edge),
			paint.faces[0],
			paint.faces[1],
		]);
		tag.castShadow = true;
		hinge.add(tag);
		at.add(hinge);
		const box = new T.Mesh(
			new T.BoxGeometry(room.wide, room.high, room.deep).translate(
				0,
				room.high / 2,
				-thick - room.deep / 2,
			),
			// 手前の面は、戸口なので作らない。
			Array.from({ length: 6 }, (_, side) =>
				side === 4 ? new T.MeshBasicMaterial({ visible: false }) : inside,
			),
		);
		box.receiveShadow = true;
		at.add(box);
		root.add(at);
		let last = 0;
		return {
			set({ open = 0, turned = 0, bulge = 0 }: DoorNow) {
				hinge.rotation.y = -MOST * clamp(open);
				const by = clamp(bulge) * 0.13;
				tag.position.set(-hinge.position.x, TAG_UP, 0.024 + by * 0.8);
				// 裏返る途中、札は戸から少し離れる。
				const half = clamp(turned);
				tag.rotation.y = Math.PI * half;
				tag.position.z += Math.sin(Math.PI * half) * (TAG_WIDE / 2);
				if (by === last) return;
				last = by;
				for (const { shape, rest, out } of leaves) {
					const position = shape.getAttribute("position") as T.BufferAttribute;
					const normal = shape.getAttribute("normal") as T.BufferAttribute;
					for (let j = 0; j < rest.length; j += 3) {
						const u = clamp(rest[j]! / (WIDE - 0.1)) * 2 - 1;
						const v = clamp(rest[j + 1]! / HIGH) * 2 - 1;
						position.setZ(
							j / 3,
							rest[j + 2]! + by * (1 - u * u) * (1 - v ** 4),
						);
						// 面の向きは、ふくらみの傾きから直接出す（細かく分けた面の継ぎ目が見えない）。
						const x = (4 * by * u * (1 - v ** 4)) / (WIDE - 0.1);
						const y = (8 * by * v ** 3 * (1 - u * u)) / HIGH;
						const z = out[j + 2]!;
						const [nx, ny] = [out[j]! + z * x, out[j + 1]! + z * y];
						const long = Math.hypot(nx, ny, z) || 1;
						normal.setXYZ(j / 3, nx / long, ny / long, z / long);
					}
					position.needsUpdate = normal.needsUpdate = true;
				}
			},
		};
	});
	const set = (now: (nth: number) => DoorNow) => {
		for (const [nth, own] of all.entries()) own.set(now(nth));
	};
	set(() => ({}));
	return {
		root,
		set,
		xOf,
		dispose: () => released(root),
	};
}
