/** 宋の時代の机、椅子、筆、硯、灯り、本。足もとを y=0 とする。 */
import * as T from "three";
import {
	ball,
	bar,
	box,
	joined,
	mesh,
	painted,
	type Pen,
	plain,
	rod,
	serif,
	skinned,
	tones,
	turned,
	type V3,
	wooden,
	woven,
} from "../strata/kit";
import { halo } from "../strata/set";

export const TOP = 0.78;
export function table(wide = 1.5, deep = 0.72, colour = "#5d3d2a") {
	const root = new T.Group();
	const [x, z] = [wide / 2 - 0.09, deep / 2 - 0.07];
	root.add(
		mesh(box(wide, 0.035, deep).translate(0, TOP - 0.0175, 0), wooden(colour)),
		mesh(
			joined([
				...[-1, 1].flatMap((a) =>
					[-1, 1].map((b) =>
						bar([a * x, 0, b * z], [a * x, TOP - 0.035, b * z], 0.026, 0.024),
					),
				),
				...[-1, 1].flatMap((b) => [
					box(wide - 0.2, 0.05, 0.018).translate(0, TOP - 0.07, b * z),
					bar([-x, TOP - 0.17, b * z], [x, TOP - 0.17, b * z], 0.012),
				]),
				...[-1, 1].flatMap((a) => [
					bar([a * x, TOP - 0.2, -z], [a * x, TOP - 0.2, z], 0.012),
					bar([a * x, 0.16, -z], [a * x, 0.16, z], 0.013),
				]),
			]),
			wooden(colour, "y"),
		),
	);
	return root;
}
export const SEAT = 0.46;
/** 背の横木が左右へ張り出す椅子。前は +z。 */
export function chair(colour = "#56382a") {
	const root = new T.Group();
	const [x, z] = [0.24, 0.2];
	root.add(
		mesh(box(0.53, 0.03, 0.46).translate(0, SEAT - 0.015, 0), wooden(colour)),
		mesh(
			joined([
				...[-1, 1].flatMap((a) => [
					bar([a * x, 0, z], [a * x, SEAT - 0.03, z], 0.018),
					bar([a * x, 0, -z], [a * (x - 0.015), 1.06, -z - 0.05], 0.018),
					bar([a * x, 0.14, -z], [a * x, 0.14, z], 0.011),
					bar([a * x, SEAT - 0.09, -z], [a * x, SEAT - 0.09, z], 0.011),
				]),
				bar([-x, 0.1, z], [x, 0.1, z], 0.014),
				bar([-x, 0.18, -z], [x, 0.18, -z], 0.011),
				bar([-x, SEAT - 0.09, z], [x, SEAT - 0.09, z], 0.011),
				bar([-0.32, 1.075, -z - 0.03], [0, 1.09, -z - 0.07], 0.015, 0.019),
				bar([0.32, 1.075, -z - 0.03], [0, 1.09, -z - 0.07], 0.015, 0.019),
				box(0.15, 0.62, 0.012)
					.rotateX(-0.07)
					.translate(0, SEAT + 0.3, -z - 0.035),
			]),
			wooden(colour, "y"),
		),
	);
	return root;
}
/** 油の灯り。 */
export function lamp(power = 2.4) {
	const root = new T.Group();
	const flame = new T.Mesh(
		ball(0.011, 14).scale(1, 2.3, 1),
		new T.MeshBasicMaterial({ color: "#ffdf9c" }),
	);
	const glow = halo("#ffb765", 0.36);
	const light = new T.PointLight("#ffbd84", power, 9, 1.5);
	light.castShadow = true;
	light.shadow.mapSize.set(1024, 1024);
	light.shadow.normalBias = 0.02;
	light.shadow.camera.near = 0.04;
	root.add(
		mesh(
			turned([
				[0, 0],
				[0.062, 0],
				[0.066, 0.012],
				[0.02, 0.026],
				[0.013, 0.05],
				[0.012, 0.12],
				[0.02, 0.138],
				[0.056, 0.152],
				[0.06, 0.168],
				[0.053, 0.166],
				[0.04, 0.158],
				[0, 0.155],
			]),
			plain("#7c8d83", 0.4),
		),
		flame.translateX(0.04).translateY(0.19),
		glow.translateX(0.04).translateY(0.195),
		light.translateX(0.03).translateY(0.3),
	);
	return {
		root,
		light,
		burn(second: number, much = 1) {
			light.intensity =
				power *
				much *
				(0.96 + 0.03 * Math.sin(second * 8.3) + 0.02 * Math.sin(second * 13.1));
			glow.material.opacity = 0.72 * much;
			glow.visible = flame.visible = much > 0.02;
			flame.scale.set(1, 1 + 0.12 * Math.sin(second * 9), 1);
		},
	};
}
/** 墨をする石。くぼみに墨がたまる。 */
export function inkstone() {
	const root = new T.Group();
	root.add(
		mesh(
			joined([
				box(0.1, 0.014, 0.16).translate(0, 0.007, 0),
				box(0.1, 0.012, 0.008).translate(0, 0.019, 0.076),
				box(0.1, 0.012, 0.008).translate(0, 0.019, -0.076),
				box(0.008, 0.012, 0.16).translate(0.046, 0.019, 0),
				box(0.008, 0.012, 0.16).translate(-0.046, 0.019, 0),
			]),
			skinned({
				color: "#4a4a50",
				own: true,
				roughness: 0.6,
				paint: `c*=.8+.4*f3(p*90.);`,
			}),
		),
	);
	const pool = mesh(
		box(0.082, 0.004, 0.07).translate(0, 0.016, 0.034),
		plain("#111114", 0.12),
	);
	const stick = mesh(box(0.02, 0.07, 0.01), plain("#1b1b1f", 0.4));
	root.add(pool);
	return { root, stick };
}
/** 筆。毛の先が原点で、軸は +y。 */
export function brush() {
	const root = new T.Group();
	root.add(
		mesh(
			turned(
				[
					[0, 0],
					[0.0026, 0.007],
					[0.0052, 0.016],
					[0.0056, 0.027],
					[0.004, 0.032],
				],
				18,
			),
			plain("#29262a", 0.5),
		),
		mesh(
			rod(0.0044, 0.19, 14, 0.0048).translate(0, 0.126, 0),
			wooden("#a97f4c", "y"),
		),
	);
	return root;
}
/** 『夢渓筆談』の、この話の所。右の列から、上から下へ。 */
const TEXT =
	"予奉使河北遵太行而北山崖之間往往銜螺蚌殼及石子如鳥卵者橫亙石壁如帶此乃昔之海濱今東距海已近千里所謂大陸者皆濁泥所湮耳";
/** そのつづき。川と泥のこと。 */
export const NEXT =
	"凡大河漳水滹沱涿水桑乾之類悉是濁流今關陝以西水行地中不減百餘尺其泥歲東流皆為大陸之土此理必然";
const PER = 13;
/** 文字を、何文字目まで書いたか。紙は縦長で、上が画の上。 */
export function written(
	c: Pen,
	wide: number,
	high: number,
	many: number,
	text = TEXT,
) {
	c.fillStyle = tones.paper;
	c.fillRect(0, 0, wide, high);
	for (let i = 0; i < 240; i++) {
		c.fillStyle = `rgba(${i % 2 ? "120,96,58" : "255,250,235"},.05)`;
		const [x, y] = [(i * 197.3) % wide, (i * 331.7) % high];
		c.fillRect(x, y, 40 + ((i * 13) % 90), 1.5);
	}
	const [left, step] = [wide * 0.1, (wide * 0.82) / 7];
	c.strokeStyle = "rgba(140,92,70,.34)";
	c.lineWidth = wide * 0.003;
	for (let k = 0; k <= 7; k++) {
		c.beginPath();
		c.moveTo(left + k * step, high * 0.07);
		c.lineTo(left + k * step, high * 0.95);
		c.stroke();
	}
	c.font = `600 ${step * 0.62}px "Kaiti SC","STKaiti",${serif}`;
	c.textAlign = "center";
	c.textBaseline = "middle";
	c.fillStyle = tones.ink;
	for (let i = 0; i < Math.min(text.length, Math.ceil(many)); i++) {
		const [x, y] = letterAt(i, wide, high);
		c.save();
		if (i === Math.ceil(many) - 1 && many % 1) {
			c.beginPath();
			c.rect(x - step / 2, y - step / 2, step, step * (many % 1));
			c.clip();
		}
		c.fillText(text[i]!, x, y);
		c.restore();
	}
}
/** その文字のある所。 */
export function letterAt(
	i: number,
	wide: number,
	high: number,
): readonly [number, number] {
	const step = (wide * 0.82) / 7;
	const [col, row] = [Math.floor(i / PER), i % PER];
	return [
		wide * 0.92 - (col + 0.5) * step,
		high * (0.115 + (row * 0.82) / PER),
	];
}
export const LETTERS = TEXT.length;
const [W, H] = [840, 1080];
export const PAPER = { wide: 0.31, high: 0.4 };
/** 書いた所までの字が乗る紙。上は -z。 */
export function sheet(text = TEXT) {
	const map = painted(W, H, (c) => written(c, W, H, 0, text));
	const stuff = new T.MeshStandardMaterial({
		map,
		emissiveMap: map,
		roughness: 0.95,
		side: T.DoubleSide,
	});
	const it = mesh(
		new T.PlaneGeometry(PAPER.wide, PAPER.high).rotateX(-Math.PI / 2),
		stuff,
	);
	let now = 0;
	return {
		root: it,
		/** 灯りにすかした時の、紙の明るさ。 */
		glow(k: number) {
			stuff.emissive.set("#e0a45c");
			stuff.emissiveIntensity = k;
		},
		write(many: number) {
			const next = Math.round(many * 5) / 5;
			if (next === now) return;
			now = next;
			written(
				(map.image as HTMLCanvasElement).getContext("2d")!,
				W,
				H,
				next,
				text,
			);
			map.needsUpdate = true;
		},
		/** 紙のまん中から、その文字まで。 */
		spot(i: number): V3 {
			const [x, y] = letterAt(i, W, H);
			return [(x / W - 0.5) * PAPER.wide, 0.001, (y / H - 0.5) * PAPER.high];
		},
	};
}
/** とじた本。表に、題を書いた紙が張ってある。上は -z。 */
export function book(name = "筆談", thick = 0.026, colour = "#6f7466") {
	const root = new T.Group();
	const face = painted(560, 760, (c, w, h) => {
		c.fillStyle = colour;
		c.fillRect(0, 0, w, h);
		for (let i = 0; i < 500; i++) {
			c.fillStyle = i % 2 ? "rgba(255,255,240,.05)" : "rgba(20,20,10,.05)";
			c.fillRect((i * 87.1) % w, (i * 53.9) % h, 60, 2);
		}
		c.fillStyle = "#e7dcbf";
		c.fillRect(w * 0.08, h * 0.06, w * 0.24, h * 0.62);
		c.strokeStyle = "rgba(60,40,30,.55)";
		c.lineWidth = 5;
		c.strokeRect(w * 0.095, h * 0.071, w * 0.21, h * 0.598);
		c.fillStyle = tones.ink;
		c.font = `700 ${w * 0.16}px "Kaiti SC","STKaiti",${serif}`;
		c.textAlign = "center";
		c.textBaseline = "middle";
		[...name].forEach((it, i) => c.fillText(it, w * 0.2, h * (0.2 + i * 0.19)));
		c.strokeStyle = "rgba(235,225,200,.8)";
		c.lineWidth = 3;
		c.beginPath();
		c.moveTo(w * 0.94, 0);
		c.lineTo(w * 0.94, h);
		for (let k = 1; k < 6; k++) {
			c.moveTo(w * 0.94, (h * k) / 6);
			c.lineTo(w, (h * k) / 6);
		}
		c.stroke();
	});
	const pages = mesh(
		box(0.186, thick, 0.256).translate(0, thick / 2, 0),
		skinned({
			color: "#ddd0b0",
			own: true,
			paint: `c*=.86+.2*n3(vec3(p.x*8.,p.y*1600.,p.z*8.));`,
		}),
	);
	const cover = mesh(
		new T.PlaneGeometry(0.19, 0.26)
			.rotateX(-Math.PI / 2)
			.translate(0, thick + 0.0012, 0),
		new T.MeshStandardMaterial({ map: face, roughness: 0.9 }),
	);
	const under = mesh(
		box(0.19, 0.0016, 0.26).translate(0, 0.0008, 0),
		plain(colour),
	);
	root.add(pages, cover, under);
	return root;
}

/** 開いた本。`turn` 0〜1 で、右のページが左へめくれる。開く向きは +z から読む向き。 */
export function openBook() {
	const root = new T.Group();
	const [w, h] = [0.2, 0.27];
	const page = (from: number) =>
		painted(620, 838, (c, wide, high) =>
			written(c, wide, high, 120, (TEXT + NEXT).slice(from) + TEXT),
		);
	const sides = [-1, 1].map((s) => {
		const it = mesh(
			woven(16, 2, (a, v) => {
				const u = s > 0 ? a : 1 - a;
				return [
					s * w * u,
					0.018 +
						0.012 * Math.sin(Math.min(1, u * 3) * Math.PI * 0.5) -
						0.01 * u,
					(0.5 - v) * h,
				];
			}),
			new T.MeshStandardMaterial({
				map: page(s > 0 ? 0 : 40),
				roughness: 0.95,
				side: T.DoubleSide,
			}),
		);
		const uv = it.geometry.getAttribute("position");
		it.geometry.setAttribute(
			"uv",
			new T.Float32BufferAttribute(
				Array.from({ length: uv.count }, (_, i) => [
					s > 0 ? uv.getX(i) / w : 1 + uv.getX(i) / w,
					0.5 - uv.getZ(i) / h,
				]).flat(),
				2,
			),
		);
		return it;
	});
	const block = mesh(
		box(w * 2 + 0.006, 0.016, h + 0.004).translate(0, 0.008, 0),
		plain("#cdbf9d"),
	);
	const cover = mesh(
		box(w * 2 + 0.02, 0.004, h + 0.016).translate(0, 0.0, 0),
		plain("#6f7466"),
	);
	const leafShape = woven(20, 2, (u, v) => [w * u, 0, (0.5 - v) * h]);
	const uv = leafShape.getAttribute("position").clone();
	leafShape.setAttribute(
		"uv",
		new T.Float32BufferAttribute(
			Array.from({ length: uv.count }, (_, i) => [
				uv.getX(i) / w,
				0.5 - uv.getZ(i) / h,
			]).flat(),
			2,
		),
	);
	const leaf = mesh(
		leafShape,
		new T.MeshStandardMaterial({
			map: page(20),
			roughness: 0.95,
			side: T.DoubleSide,
		}),
	);
	root.add(...sides, block, cover, leaf);
	return {
		root,
		turn(u: number) {
			leaf.visible = u > 0.001 && u < 0.999;
			const at = leafShape.getAttribute("position");
			for (let i = 0; i < at.count; i++) {
				const k = uv.getX(i) / w;
				const a = Math.PI * u + 0.9 * Math.sin(Math.PI * u) * (0.5 - k);
				at.setXYZ(
					i,
					Math.cos(a) * w * k,
					0.03 + Math.sin(a) * w * k,
					uv.getZ(i),
				);
			}
			at.needsUpdate = true;
			leafShape.computeVertexNormals();
		},
	};
}
