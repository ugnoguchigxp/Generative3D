/**
 * 底の上がっていく川を、横から切って見せる。切り口は z=0、川は奥（-z）へつづく。水路は x=0、右の外側に家がある。
 * 高さはメートルのまま。
 */
import * as T from "three";
import { bushSet } from "../strata/cliff";
import { riverside } from "./houses";
import { cargo } from "./cargo";
import {
	bar,
	box,
	joined,
	mesh,
	rolls,
	rough,
	skinned,
	soft,
	type V3,
	wooden,
	woven,
} from "../strata/kit";
import { muddy } from "./kaifeng";
import { airs, setOf } from "../strata/set";
import { mix } from "../ease";

const [HALF, CREST, BROAD] = [5, 7, 2.2];
/** 昔の川の底。 */
const OLD = -0.9;
const crestOf = (bed: number) => Math.max(1.3, bed + 2);
export const waterOf = (bed: number) => bed + 1.45;
/** 窓から見通す、家と家の間の z（北へ）。 */
export const GAP = 28.8;
export const STANDS: V3 = [13.6, 0, -0.9];
function surface(x: number, z: number, bed: number) {
	const a = Math.abs(x);
	const crest = crestOf(bed);
	const wavy = 0.08 * (rough(x * 0.8, z * 0.8) - 0.5);
	if (a < HALF) return bed + wavy * 0.6 + 0.12 * (a / HALF) ** 4;
	if (a < CREST) return mix(bed + 0.12, crest, soft(HALF, CREST, a));
	if (a < CREST + BROAD) return crest + wavy;
	// 人の立つ所と家を、うめない急な土手。
	const run = 3.4;
	return mix(crest, 0, soft(CREST + BROAD, CREST + BROAD + run, a)) + wavy;
}
const oldBed = (x: number) =>
	mix(OLD, 0.6, soft(HALF - 1.6, CREST, Math.abs(x)));
export function dike() {
	const place = setOf({ ...airs.day, fog: 0.003 });
	const { scene } = place;
	const [NX, NZ] = [180, 60];
	const [WEST, EAST] = [-34, 46];
	const xs = Array.from({ length: NX + 1 }, (_, i) => {
		const u = i / NX;
		return u < 0.14
			? mix(WEST, -14, u / 0.14)
			: u < 0.8
				? mix(-14, 15, (u - 0.14) / 0.66)
				: mix(15, EAST, (u - 0.8) / 0.2);
	});
	const zs = Array.from({ length: NZ + 1 }, (_, j) => -150 * (j / NZ) ** 1.8);
	const top = woven(NX, NZ, (u, v) => [
		xs[Math.round(u * NX)]!,
		0,
		zs[Math.round(v * NZ)]!,
	]);
	const bedNow = { value: 0.5 };
	const line = { value: 0 };
	const land = mesh(
		top,
		skinned({
			color: "#8a8356",
			bump: 0.05,
			uniforms: { bedNow },
			side: T.DoubleSide,
			paint: `float g=f3(p*.8);float d=f3(p*5.);float a=abs(p.x);
vec3 grass=mix(vec3(.25,.275,.14),vec3(.42,.39,.22),g)*(.78+.44*d);vec3 mud=vec3(.46,.345,.18)*(.8+.3*g+.2*d);vec3 dirt=vec3(.40,.33,.225)*(.76+.5*d);
float crest=smoothstep(6.6,7.1,a)*(1.-smoothstep(9.,9.5,a));
c=grass;c=mix(c,dirt,crest);c=mix(mud,c,smoothstep(5.4,6.7,a));b=g+d*.6;`,
		}),
	);
	land.frustumCulled = false;
	// 切り口。
	const front = new T.BufferGeometry();
	const LOW = -14;
	const position = new Float32Array((NX + 1) * 6);
	const below = new Float32Array((NX + 1) * 2);
	const normal = new Float32Array((NX + 1) * 6);
	const index: number[] = [];
	for (let i = 0; i <= NX; i++) {
		normal.set([0, 0, 1, 0, 0, 1], i * 6);
		const x = xs[i]!;
		below[2 * i] = below[2 * i + 1] = Math.abs(x) < CREST ? oldBed(x) : 99;
		if (i < NX)
			index.push(2 * i, 2 * i + 2, 2 * i + 1, 2 * i + 1, 2 * i + 2, 2 * i + 3);
	}
	front.setAttribute("position", new T.BufferAttribute(position, 3));
	front.setAttribute("normal", new T.BufferAttribute(normal, 3));
	front.setAttribute("aOld", new T.BufferAttribute(below, 1));
	front.setIndex(index);
	const cut = mesh(
		front,
		skinned({
			color: "#6a5542",
			carry: "aOld",
			uniforms: { bedNow, line },
			bump: 0.02,
			side: T.DoubleSide,
			paint: `float g=f3(p*1.2);float d=f3(p*7.);c=mix(vec3(.21,.165,.125),vec3(.29,.225,.16),smoothstep(-2.4,.2,p.y))*(.8+.3*g+.16*d);
if(p.y>v_aOld){float l=n3(vec3(p.x*.12,p.y*5.4,1.));c=mix(vec3(.47,.34,.16),vec3(.63,.485,.265),l)*(.88+.2*d);c*=.88+.13*sin(p.y*34.+1.4*n3(p*.7));
 float near=smoothstep(.16,.0,abs(p.y-bedNow));c+=vec3(.36,.27,.12)*near*line;b=l;}else b=g;`,
		}),
	);
	cut.castShadow = false;
	cut.frustumCulled = false;
	const second = { value: 0 };
	const water = muddy(13, 150, second);
	const wet = new T.Mesh(
		new T.BufferGeometry(),
		new T.MeshStandardMaterial({
			color: "#8f7446",
			roughness: 0.3,
			side: T.DoubleSide,
		}),
	);
	wet.geometry.setAttribute(
		"position",
		new T.BufferAttribute(new Float32Array(41 * 6), 3),
	);
	wet.geometry.setAttribute(
		"normal",
		new T.BufferAttribute(
			Float32Array.from({ length: 41 * 6 }, (_, i) => (i % 3 === 2 ? 1 : 0)),
			3,
		),
	);
	wet.geometry.setIndex(
		Array.from({ length: 40 }, (_, i) => [
			2 * i,
			2 * i + 2,
			2 * i + 1,
			2 * i + 1,
			2 * i + 2,
			2 * i + 3,
		]).flat(),
	);
	wet.frustumCulled = false;
	scene.add(land, cut, water, wet);
	const rnd = rolls(17);
	const spots = Array.from({ length: 30 }, (_, i) => {
		const [col, row] = [i % 3, Math.floor(i / 3)];
		// 窓から土手を見る所だけ、家の間をあける。
		return [
			18.4 + col * 9.6 + (rnd() - 0.5) * 0.85,
			-12 - row * 10.25 - (row > 1 ? 3.7 : 0) - (rnd() - 0.5) * 0.76,
			(rnd() - 0.5) * 0.09,
		] as const;
	});
	const neighborhood = {
		all: spots.map(riverside),
		trees: [
			{ x: 23.2, z: -8.4, height: 5.04 },
			{ x: 13.67, z: -17.2, height: 4.8 },
			{ x: 32.88, z: -25.58, height: 5.7 },
			{ x: 13.95, z: -40.8, height: 6.2 },
			{ x: 32.87, z: -44.5, height: 6.6 },
			{ x: 23.3, z: -58, height: 6.3 },
			{ x: 13.9, z: -69, height: 5.7 },
			{ x: 32.8, z: -79.2, height: 5.9 },
		],
	};
	const greens = Array.from({ length: 34 }, () => ({
		at: [
			rnd() < 0.3 ? -16 - 15 * rnd() : 14.6 + 30 * rnd(),
			1.1,
			-8 - 110 * rnd(),
		] as const,
		size: 1 + 1.1 * rnd(),
	})).filter(
		({ at: [x, , z] }) =>
			Math.abs(z + GAP) > 5 &&
			!spots.some(([a, b]) => Math.abs(a - x) < 5.4 && Math.abs(b - z) < 4),
	);
	scene.add(bushSet(greens));
	// 家の中から見る時の、窓と壁。
	const frame = new T.Group();
	const dark = skinned({
		color: "#4d4034",
		bump: 0.004,
		paint: `c*=.7+.4*f3(p*3.);b=f3(p*20.);`,
	});
	frame.add(
		mesh(
			joined([
				box(0.12, 3, 6).translate(0, -1.75, 0),
				box(0.12, 2, 6).translate(0, 1.75, 0),
				box(0.12, 3, 3).translate(0, 0, 2.6),
				box(0.12, 3, 3).translate(0, 0, -2.6),
			]),
			dark,
		),
		mesh(
			joined([
				box(0.2, 0.07, 2.4).translate(0, -0.27, 0),
				box(0.2, 0.07, 2.4).translate(0, 0.77, 0),
				box(0.16, 1, 0.07).translate(0, 0.25, 1.1),
				box(0.16, 1, 0.07).translate(0, 0.25, -1.1),
				...[-0.62, 0.62].map((z) => box(0.05, 1, 0.03).translate(0, 0.25, z)),
			]),
			wooden("#4a3125", "z"),
		),
	);
	frame.position.set(42.4, 1.55, -GAP);
	frame.visible = false;
	scene.add(frame);
	const boat = cargo("#7d6446");
	// 屋根の向こう、窓からも帆の幅が見えるよう、斜めに風を受ける。
	boat.mast.rotation.y = 0.86;
	scene.add(boat.root);
	const hoes = Array.from({ length: 5 }, () => {
		const it = new T.Group();
		it.add(
			mesh(
				joined([bar([0, -0.55, 0], [0, 0.62, 0], 0.017)]),
				wooden("#8c6b45", "y"),
			),
			mesh(
				box(0.2, 0.016, 0.24).translate(0, -0.55, 0.1),
				new T.MeshStandardMaterial({
					color: "#5b5d60",
					roughness: 0.5,
					metalness: 0.4,
				}),
			),
		);
		it.visible = false;
		scene.add(it);
		return it;
	});
	let last = Number.NaN;
	return {
		...place,
		boat,
		groundAt: (x: number, z: number, bed: number) => surface(x, z, bed),
		crestOf,
		neighborhood,
		frame,
		/** 泥をかく道具を、手もとから先へ渡す。-1 で、みな片づける。 */
		hoe(i: number, from?: T.Vector3, to?: T.Vector3) {
			if (i < 0) for (const it of hoes) it.visible = false;
			const it = hoes[i];
			if (!it || !from || !to) return;
			it.visible = true;
			const way = from.clone().sub(to).normalize();
			it.position.copy(from).addScaledVector(way, -0.36);
			it.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), way);
			it.updateMatrixWorld(true);
		},
		/** 底の高さ。`dry` なら水が無い。`mark` で、底の面が光る。 */
		set(bed: number, now: number, { dry = false, mark = 0 } = {}) {
			second.value = now;
			line.value = mark;
			bedNow.value = bed;
			water.visible = wet.visible = !dry;
			const level = waterOf(bed);
			water.position.set(0, level, -75);
			if (bed === last) return;
			last = bed;
			const at = top.getAttribute("position");
			for (let j = 0; j <= NZ; j++)
				for (let i = 0; i <= NX; i++)
					at.setY(j * (NX + 1) + i, surface(xs[i]!, zs[j]!, bed));
			at.needsUpdate = true;
			top.computeVertexNormals();
			for (let i = 0; i <= NX; i++)
				position.set(
					[xs[i]!, LOW, 0, xs[i]!, surface(xs[i]!, 0, bed), 0],
					i * 6,
				);
			front.getAttribute("position").needsUpdate = true;
			const edge = wet.geometry.getAttribute("position") as T.BufferAttribute;
			for (let i = 0; i <= 40; i++) {
				const x = mix(-CREST + 0.2, CREST - 0.2, i / 40);
				const ground = Math.min(level, surface(x, 0, bed));
				edge.setXYZ(2 * i, x, ground, 0.01);
				edge.setXYZ(2 * i + 1, x, level, 0.01);
			}
			edge.needsUpdate = true;
		},
	};
}
