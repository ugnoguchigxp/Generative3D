import * as T from "three";
import { type Craft, group, plain, texture } from "../workshop";

// The light on the plaster and floor is baked separately from the unmodified reproductions.
function surface(size: number, paint: (c: CanvasRenderingContext2D) => void) {
	const canvas = document.createElement("canvas");
	canvas.width = canvas.height = size;
	paint(canvas.getContext("2d")!);
	const map = new T.CanvasTexture(canvas);
	map.colorSpace = T.SRGBColorSpace;
	return map;
}
function parquet() {
	const map = surface(1024, (c) => {
		let seed = 1874;
		function noise() {
			seed = (Math.imul(1664525, seed) + 1013904223) | 0;
			return (seed >>> 0) / 4294967296;
		}
		c.fillStyle = "#261913";
		c.fillRect(0, 0, 1024, 1024);
		for (let i = 0; i < 32; i++) {
			for (let j = -1; j < 4; j++) {
				const x = j * 256 + (i % 3) * 85,
					y = i * 32;
				c.fillStyle = "hsl(28,31%," + (27 + noise() * 10) + "%)";
				c.fillRect(x, y, 255, 31);
				for (let g = 0; g < 84; g++) {
					c.fillStyle = noise() > 0.5 ? "#ffdb9e15" : "#2e13091a";
					c.fillRect(
						x + noise() * 105,
						y + noise() * 30,
						110 + noise() * 39,
						1,
					);
				}
			}
		}
	});
	map.wrapS = map.wrapT = T.RepeatWrapping;
	map.repeat.set(5, 6);
	map.anisotropy = 8;
	return map;
}
export function finishes() {
	const shade = surface(512, (c) => {
		c.shadowBlur = 13;
		c.shadowColor = "black";
		c.fillStyle = "#000";
		c.fillRect(20, 22, 472, 472);
	});
	const wall = surface(768, (c) => {
		c.fillStyle = "#3d3c3f";
		c.fillRect(0, 0, 768, 768);
		c.save();
		c.translate(384, 279);
		c.scale(0.75, 1.25);
		const g = c.createRadialGradient(0, 0, 1, 0, 0, 410);
		g.addColorStop(0, "#fff9ee");
		g.addColorStop(0.47, "#dad6cd");
		g.addColorStop(1, "#383536");
		c.fillStyle = g;
		c.fillRect(-520, -300, 1040, 750);
		c.restore();
		const pixels = c.getImageData(0, 0, 768, 768);
		for (let i = 0; i < pixels.data.length; i += 4) {
			const grain = ((Math.imul(i, 134775813) >>> 22) / 1024 - 0.5) * 9;
			for (let j = i; j < i + 3; j++) pixels.data[j] = pixels.data[j]! + grain;
		}
		c.putImageData(pixels, 0, 0);
	});
	return {
		wall,
		floor: new T.MeshStandardMaterial({ map: parquet(), roughness: 0.57 }),
		wood: new T.MeshStandardMaterial({
			map: texture(35, true),
			color: 0x684332,
		}),
		matte: new T.MeshStandardMaterial({
			map: texture(1857, false),
			color: 0xe6d5b4,
		}),
		shadow: new T.MeshBasicMaterial({
			map: shade,
			transparent: true,
			depthWrite: false,
			opacity: 0.73,
		}),
		gilding: new T.MeshStandardMaterial({
			color: 0xb58549,
			roughness: 0.47,
			metalness: 0.32,
		}),
		light: plain(0xffe8c6),
	};
}
export type Finishes = ReturnType<typeof finishes>;
const palette = [0x776456, 0x7d4235, 0x315352, 0x354252, 0x61513f, 0x345261];
/** Museum gallery with a lit end wall, an entrance passage or a refectory. */
export function hall(k: Craft, f: Finishes, room: number, n: number) {
	const scene = new T.Scene();
	scene.background = new T.Color(0x211811);
	const supper = n === 6,
		passage = n === 0;
	const h = supper ? 8 : n === 26 ? 5.75 : 4.5;
	const w = supper ? 10 : n === 26 ? 14 : 10;
	const plaster = supper ? 0xdfc49d : n === 26 ? 0x979088 : palette[room]!;

	const ambient = new T.HemisphereLight(0xfff5e3, 0xac8770, 1.45);
	const lamp = new T.DirectionalLight(0xffefd8, 2.08);
	lamp.position.set(-3, 7, 4);
	scene.add(ambient, lamp);
	const pool = new T.PointLight(0xffdfac, 11, 12, 2);
	pool.position.set(0, 3, 1.2);
	scene.add(pool);
	if (n === 3 || n === 4) return scene;
	const back = new T.MeshBasicMaterial({ map: f.wall, color: plaster });
	k.mesh(scene, new T.PlaneGeometry(w, h), back, 0, h / 2, -0.15);
	k.mesh(scene, new T.PlaneGeometry(24, 30), f.floor, 0, 0, 14.84).rotation.x =
		-Math.PI / 2;
	k.box(scene, 0x786750, 0, h + 0.04, 14, w, 0.08, 29);
	const oak = 0x3d2b21;
	for (const side of [-1, 1]) {
		const wing = group(scene, (side * w) / 2, h / 2, -0.14);
		wing.rotation.y = (-side * Math.PI) / 2;
		k.box(wing, plaster, 14, 0, -0.1, 28, h, 0.2);
		k.box(wing, oak, 14, 0.19 - h / 2, 0.05, 28, 0.38, 0.1);
		for (let i = 0; i < (supper ? 7 : 4); i++) {
			const x = i * 3.1 + 0.22;
			k.box(wing, 0x534235, x, 0, 0.08, 0.3, h, 0.17);
			k.box(wing, 0x977952, x, h / 2 - 0.55, 0.15, 0.53, 0.16, 0.27);
			k.box(wing, 0x39281f, x, 0.37 - h / 2, 0.15, 0.52, 0.74, 0.28);
			k.box(
				wing,
				supper ? 0x7c5740 : 0x4a3930,
				x + 1.53,
				0,
				0.05,
				1.68,
				h * 0.57,
				0.15,
			);
			k.box(wing, back, x + 1.53, 0, 0.14, 1.57, h * 0.55, 0.05);
			k.box(wing, f.light, x + 1.53, h * 0.32, 0.13, 1.61, 0.06, 0.1);
		}
		if (supper) {
			for (const z of [2, 6, 10, 14]) {
				k.box(scene, f.wood, 3.68 * side, 0.87, z, 1, 0.106, 3.94);
				k.box(scene, f.wood, 2.8 * side, 0.48, z, 0.41, 0.08, 3.89);
				for (const p of [-1.55, 1.55]) {
					k.box(scene, f.wood, 3.68 * side, 0.41, z + p, 0.81, 0.82, 0.14);
					k.box(scene, f.wood, 2.8 * side, 0.22, z + p, 0.34, 0.44, 0.11);
				}
			}
		}
	}
	for (const [height, d, thick, material] of [
		[0.13, 0.26, 0.12, oak],
		[0.29, 0.05, 0.16, f.gilding],
		[h - 0.12, 0.24, 0.31, oak],
		[h - 0.29, 0.09, 0.39, 0xa89272],
		[h - 0.36, 0.04, 0.43, oak],
	] as const)
		k.box(scene, material, 0, height, -0.15 + thick / 2, w, d, thick);
	for (let i = 0; i < (supper ? 8 : 5); i++) {
		const z = 0.3 + i * 2.55;
		k.box(scene, oak, 0, h - 0.17, z, w, 0.34, 0.19);
		k.box(scene, f.light, 0, h - 0.04, z + 1.2, w * 0.64, 0.07, 1.47);
		for (const s of [-1, 1])
			k.box(scene, oak, s * w * 0.335, h - 0.117, z + 1.2, 0.15, 0.24, 2.55);
	}
	if (passage) {
		for (const z of [2.9, 6.5, 10.1]) {
			for (const s of [-1, 1]) {
				k.box(scene, plaster, 3.38 * s, 2.25, z, 3.24, 4.5, 0.48);
				k.box(scene, oak, s * 1.78, 2.25, z + 0.21, 0.28, 4.5, 0.3);
				k.box(scene, f.gilding, s * 1.74, 2.25, z + 0.37, 0.025, 4.5, 0.02);
				k.box(scene, oak, s * 3.4, 0.22, z + 0.29, 3.2, 0.44, 0.24);
				k.box(scene, 0xa18868, s * 1.78, 3.56, z + 0.21, 0.55, 0.17, 0.42);
			}
			k.box(scene, oak, 0, 4.08, z, 3.8, 0.84, 0.58);
			k.box(scene, f.light, 0, 3.65, z, 3.2, 0.034, 0.21);
		}
	}
	return scene;
}
