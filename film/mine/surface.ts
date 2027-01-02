import * as T from "three";
import { hash, noise } from "./section";
import { clamp } from "../ease";

function surface(wood: boolean) {
	const w = 512,
		data = new Uint8Array(w * w * 4);
	for (let j = 0, i = 0; j < w; j++)
		for (let k = 0; k < w; k++, i += 4) {
			const u = k / w,
				v = j / w;
			const n = (scale: number, a = u, b = v) =>
				noise(107 + scale, scale * a, scale * b, scale);
			const grain = hash(145, j, k);
			const a = n(4),
				b = n(16),
				c = n(64);
			let shade;
			if (wood) {
				const x = u + 0.016 * a + 0.004 * b;
				const ring = noise(513, x * 128, v * 4, 128, 4);
				const crack = noise(715, x * 256, v * 16, 256, 16);
				shade =
					0.34 +
					0.39 * ring +
					0.16 * crack +
					0.11 * grain +
					0.07 * c -
					0.26 * (crack < 0.15 ? 1 : 0);
			} else {
				const y = v + 0.035 * a + 0.014 * b + 0.005 * c;
				const seam = noise(917, u * 16, y * 128, 16, 128);
				const band =
					n(8, u, y) * 0.38 + n(32, u, y) * 0.28 + 0.21 * c + 0.13 * n(128);
				const split = Math.max(0, 1 - Math.abs(band - 0.46) * 54);
				shade =
					0.18 +
					band * 0.68 +
					0.21 * grain +
					0.18 * seam -
					0.24 * split -
					0.17 * (grain < 0.055 ? 1 : 0);
			}
			const tone = 255 * clamp(shade);
			data.set([tone, tone, tone, 255], i);
		}
	const tex = new T.DataTexture(data, w, w);
	tex.wrapS = tex.wrapT = T.RepeatWrapping;
	tex.minFilter = T.LinearMipmapLinearFilter;
	tex.magFilter = T.LinearFilter;
	tex.generateMipmaps = true;
	tex.needsUpdate = true;
	return tex;
}
export function rockMaterial() {
	const map = surface(false);
	return new T.MeshStandardMaterial({
		vertexColors: true,
		map,
		bumpMap: map,
		bumpScale: 0.009,
		roughness: 0.82,
	});
}
export function finishes() {
	return {
		rock: rockMaterial(),
		wood: new T.MeshStandardMaterial({
			vertexColors: true,
			map: surface(true),
			roughness: 0.9,
		}),
		metal: new T.MeshStandardMaterial({
			vertexColors: true,
			roughness: 0.48,
			metalness: 0.35,
		}),
		flame: new T.MeshBasicMaterial({ color: 0xffdc95 }),
	};
}
export type Finishes = ReturnType<typeof finishes>;

export class Surface {
	private points: number[] = [];
	private rgb: number[] = [];
	private uv: number[] = [];
	private faces: number[] = [];
	vertex(
		x: number,
		y: number,
		z: number,
		u: number,
		v: number,
		tint: T.Color,
		light: number,
	) {
		const i = this.points.length / 3;
		this.points.push(x, y, z);
		this.rgb.push(tint.r * light, tint.g * light, tint.b * light);
		this.uv.push(u, v);
		return i;
	}
	triangle(a: number, b: number, c: number) {
		this.faces.push(a, b, c);
	}
	quad(a: number, b: number, c: number, d: number) {
		this.faces.push(a, b, c, c, d, a);
	}
	geometry() {
		const g = new T.BufferGeometry();
		g.setAttribute("position", new T.Float32BufferAttribute(this.points, 3));
		g.setAttribute("color", new T.Float32BufferAttribute(this.rgb, 3));
		g.setAttribute("uv", new T.Float32BufferAttribute(this.uv, 2));
		g.setIndex(this.faces);
		g.computeVertexNormals();
		return g;
	}
}
