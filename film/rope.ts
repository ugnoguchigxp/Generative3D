/**
 * よったロープ。通る点を渡すたびに、その形になる。`run` は、ロープが先へ進んだ長さ（m）で、よりの目が一緒に動く。
 */
import * as T from "three";

type V3 = readonly [number, number, number];
export function rope({
	round = 0.03,
	colour = "#8a7a5e",
	sides = 9,
	most = 160,
	lay = 9,
}: {
	round?: number;
	colour?: T.ColorRepresentation;
	sides?: number;
	/** 渡せる点の数。 */
	most?: number;
	/** よりの目の細かさ。1周りごとの長さは、太さのこの倍。 */
	lay?: number;
} = {}) {
	const row = sides + 1;
	const place = new T.BufferAttribute(new Float32Array(most * row * 3), 3);
	const normal = new T.BufferAttribute(new Float32Array(most * row * 3), 3);
	const uv = new T.BufferAttribute(new Float32Array(most * row * 2), 2);
	const index: number[] = [];
	for (let j = 0; j < most - 1; j++)
		for (let i = 0; i < sides; i++) {
			const k = j * row + i;
			index.push(k, k + row, k + 1, k + 1, k + row, k + row + 1);
		}
	const shape = new T.BufferGeometry();
	shape.setAttribute("position", place);
	shape.setAttribute("normal", normal);
	shape.setAttribute("uv", uv);
	shape.setIndex(index);
	const ran = { value: 0 };
	const material = new T.MeshStandardMaterial({
		color: colour,
		roughness: 0.92,
		side: T.DoubleSide,
	});
	material.onBeforeCompile = (shader) => {
		shader.uniforms.ran = ran;
		shader.vertexShader = shader.vertexShader
			.replace("#include <common>", "#include <common>\nvarying vec2 vLies;")
			.replace("#include <begin_vertex>", "#include <begin_vertex>\nvLies=uv;");
		shader.fragmentShader = shader.fragmentShader
			.replace(
				"#include <common>",
				"#include <common>\nvarying vec2 vLies;uniform float ran;",
			)
			.replace(
				"#include <color_fragment>",
				`#include <color_fragment>
{float l=(vLies.y-ran)*${(1 / (round * lay)).toFixed(4)}+vLies.x;float s=abs(fract(l*3.)*2.-1.);
float seen=1.-smoothstep(.25,.9,fwidth(l*3.));diffuseColor.rgb*=mix(.8,.45+.62*smoothstep(0.,.5,s),seen);}`,
			);
	};
	material.customProgramCacheKey = () => `film-rope-${round}-${lay}`;
	const object = new T.Mesh(shape, material);
	object.castShadow = object.receiveShadow = true;
	object.frustumCulled = false;
	const [way, side, up, at] = [0, 0, 0, 0].map(() => new T.Vector3()) as [
		T.Vector3,
		T.Vector3,
		T.Vector3,
		T.Vector3,
	];
	const points = Array.from({ length: most }, () => new T.Vector3());
	return {
		object,
		/** ロープを、その点の並びに通す。 */
		lay(line: readonly V3[], run = 0) {
			if (line.length < 2 || line.length > most)
				throw new Error(`ロープの点は2〜${most}個です（${line.length}）`);
			ran.value = run;
			line.forEach((p, i) => points[i]!.set(...p));
			let long = 0;
			side.set(0, 0, 1);
			for (let j = 0; j < line.length; j++) {
				const p = points[j]!;
				if (j) long += p.distanceTo(points[j - 1]!);
				way
					.copy(points[Math.min(line.length - 1, j + 1)]!)
					.sub(points[Math.max(0, j - 1)]!)
					.normalize();
				up.crossVectors(side, way);
				if (up.lengthSq() < 1e-6) up.set(0, 1, 0);
				up.normalize();
				side.crossVectors(way, up).normalize();
				for (let i = 0; i <= sides; i++) {
					const a = (i / sides) * 2 * Math.PI;
					at.copy(side)
						.multiplyScalar(Math.cos(a))
						.addScaledVector(up, Math.sin(a));
					const k = j * row + i;
					normal.setXYZ(k, at.x, at.y, at.z);
					at.multiplyScalar(round).add(p);
					place.setXYZ(k, at.x, at.y, at.z);
					uv.setXY(k, i / sides, long);
				}
			}
			place.needsUpdate = normal.needsUpdate = uv.needsUpdate = true;
			shape.setDrawRange(0, (line.length - 1) * sides * 6);
		},
	};
}
/** 両はしのあいだで、まんなかが `sag` だけたれる線。 */
export function hung(a: V3, b: V3, sag: number, many = 24): V3[] {
	return Array.from({ length: many + 1 }, (_, i) => {
		const u = i / many;
		return [
			a[0] + (b[0] - a[0]) * u,
			a[1] + (b[1] - a[1]) * u - sag * 4 * u * (1 - u),
			a[2] + (b[2] - a[2]) * u,
		];
	});
}
