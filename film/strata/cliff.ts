/**
 * 太行の崖。x は東、-z は北、メートル。崖は東を向き、すそに道、その先に平野がある。
 * 高さ 15.4〜16.7 メートルの所を、貝と丸い石の灰色の帯が横切る。
 */
import * as T from "three";
import {
	mesh,
	noise,
	rolls,
	rough,
	skinned,
	soft,
	type V3,
	woven,
} from "./kit";
import { courts } from "./courts";
import { airs, setOf } from "./set";
import { egg, fossilStuff, shard, shellShape, stony } from "./shell";
import { mix } from "../ease";

/** 帯の下と上。 */
export const BAND = [15.35, 16.75] as const;
const SHELF = 14.55;

/** 帯の前の段。北へは平ら、南は道まで下りる。 */
export const shelfAt = (z: number) => {
	const down = soft(6, 40, z);
	return mix(SHELF, 0.4, down) + 0.12 * (rough(z * 0.6, 3) - 0.5);
};
const bed = (y: number) => {
	// 地層ごとの出入り。固い層は張り出し、やわらかい層は引っこむ。
	const k = y / 2.9;
	const i = Math.floor(k);
	const f = k - i;
	const a = noise(i * 3.7, 1.3);
	const b = noise(i * 3.7 + 3.7, 1.3);
	return mix(a, b, soft(0.86, 1, f)) * 2.5 + 0.5 * f;
};
/** 段より上の崖の面の x。 */
function faceAt(y: number, z: number) {
	const over = Math.max(0, y - SHELF);
	const inBand = y > BAND[0] - 0.05 && y < BAND[1] + 0.05;
	const far = Math.hypot(z, 1);
	const calm = 1 - soft(4, 22, far) * 0.75;
	const back = -5.5 - over * 0.13 - Math.max(0, over - 40) * 0.3;
	const beds = inBand ? 0.18 : bed(y) - 1.2;
	const rise = soft(1, 9, over);
	const fold = 1 - Math.abs(2 * noise(z * 0.034 + 4, 0.5) - 1);
	const wide =
		(11 * (fold - 0.55) + 4 * (noise(z * 0.09, 7) - 0.5)) *
		(1 - calm * 0.93 * (1 - rise * 0.75));
	const mid = 2.2 * (rough(z * 0.2, y * 0.07) - 0.5) * (1 - calm * 0.72);
	const small = 0.34 * (rough(z * 0.9, y * 0.9 + 5) - 0.5);
	return (
		back + beds * (1 - 0.45 * calm) + wide + mid + small * (inBand ? 0.4 : 1)
	);
}
/** 指をさす貝と丸石。撮影位置も、実際に岩から出ている位置を基準にする。 */
export const HERO: V3 = [faceAt(15.98, 0) + 0.005, 15.98, 0];
export const PEBBLE: V3 = [faceAt(15.958, 0.113) + 0.006, 15.958, 0.113];

/** 道と、崖のすそと、平野の高さ。 */
export function floorAt(x: number, z: number) {
	const talus =
		5.2 * (1 - soft(-2, 6.2, x)) * (0.75 + 0.5 * noise(z * 0.11, 8));
	const road = soft(4.6, 6.4, x) * (1 - soft(9, 12, x));
	const down = -9 * soft(10, 70, x) - 5 * soft(70, 260, x);
	return talus + down + (1 - road) * (0.5 * (rough(x * 0.24, z * 0.24) - 0.5));
}
const rockStuff = () =>
	skinned({
		color: "#8f7d68",
		roughness: 0.95,
		bump: 0.11,
		paint: /* glsl */ `
float w=length(fwidth(p));float near=1.-smoothstep(.02,.16,w);float mid=1.-smoothstep(.2,1.1,w);
float y=p.y+.5*(f3(p*vec3(.05,.1,.05))-.5);
float bedY=floor(y*.52);
float tone=h3(vec3(bedY,3.,7.));
vec3 a=vec3(.40,.31,.235),d=vec3(.55,.46,.36),r=vec3(.42,.285,.225);
c=mix(mix(a,d,tone),r,.55*step(.62,h3(vec3(bedY,9.,1.))));
float lam=n3(vec3(p.x*.12,y*4.6,p.z*.12))*.6+n3(vec3(p.x*.3,y*15.,p.z*.3))*.4;
c*=.74+.46*mix(.5,lam,mid);
float big=f3(p*.33);float fine=f3(p*3.1);float dust=f3(p*17.);
c*=.7+.6*big;c*=mix(1.,.72+.52*fine,mid);c*=mix(1.,.86+.28*dust,near);
float ju=(p.z+p.x*.4)*.62+7.*h3(vec3(bedY,5.,2.))+.5*(f3(p*vec3(.9,.45,.9))-.5);
float joint=smoothstep(.07,.0,abs(fract(ju)-.5))*step(.38,h3(vec3(floor(ju),bedY,4.)));
float seam=smoothstep(.09,.0,abs(fract(y*.52)-.02));
c*=1.-.5*joint*mid-.42*seam*mid;
float band=smoothstep(${(BAND[0] - 0.06).toFixed(2)},${(BAND[0] + 0.06).toFixed(2)},p.y+.1*(fine-.5))*(1.-smoothstep(${(BAND[1] - 0.05).toFixed(2)},${(BAND[1] + 0.07).toFixed(2)},p.y+.1*(fine-.5)));
vec3 grey=vec3(.375,.385,.38)*(.72+.38*big+.24*(fine-.5)+.3*(dust-.5)*near);
c=mix(c,grey,band*.94);
float sand=band*(1.-smoothstep(.0007,.005,w))*(f3(p*290.)-.5);
c*=1.+.32*sand;
float green=smoothstep(.6,.76,f3(p*vec3(.5,.35,.5)+7.))*(1.-band);
c=mix(c,vec3(.27,.29,.17)*(.7+.6*fine),green*.5);
b=(.5*lam*mid+.8*big+.45*fine*mid+.12*dust*near+.0015*sand-.5*joint*mid-.35*seam*mid);`,
	});

/** 草と、木のしげみ。いくつも置いて、遠くの緑にする。 */
function bushes(
	spots: readonly { at: V3; size: number }[],
	colour = "#6f7850",
) {
	const lumps = new T.IcosahedronGeometry(1, 2);
	const p = lumps.getAttribute("position");
	for (let i = 0; i < p.count; i++) {
		const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
		const k = 0.72 + 0.5 * rough(x * 2.6 + 4, y * 2.6 + z * 2.2 + 9);
		p.setXYZ(i, x * k, Math.max(-0.35, y * k), z * k);
	}
	lumps.computeVertexNormals();
	const it = new T.InstancedMesh(
		lumps,
		skinned({
			color: "#ffffff",
			bump: 0.05,
			paint: `float g=f3(p*3.);c*=.6+.75*g;b=g;`,
		}),
		spots.length,
	);
	const m = new T.Matrix4();
	const tint = new T.Color();
	for (const [i, { at, size }] of spots.entries()) {
		m.makeRotationY(i * 2.4)
			.scale(new T.Vector3(size, size * 0.86, size))
			.setPosition(...at);
		it.setMatrixAt(i, m);
		it.setColorAt(
			i,
			tint
				.set(colour)
				.offsetHSL(
					((i * 0.37) % 1) * 0.05 - 0.025,
					0,
					((i * 0.61) % 1) * 0.1 - 0.05,
				),
		);
	}
	it.castShadow = it.receiveShadow = true;
	return it;
}
export const bushSet = bushes;
/** 畑のもよう。まっすぐな畝と、あぜ。 */
export const fields = (gone?: T.IUniform<number>) =>
	skinned({
		color: "#8f8a5c",
		bump: 0,
		...(gone && { uniforms: { gone } }),
		paint: /* glsl */ `
vec3 q=p;${gone ? "q.x+=gone;" : ""}
float w=length(fwidth(p.xz));
vec2 g=q.xz*vec2(.016,.03)+.35*vec2(n3(vec3(q.xz*.01,1.)),n3(vec3(q.xz*.013,5.)));
vec2 cell=floor(g),f=fract(g);float k=h3(vec3(cell,2.));float turn=h3(vec3(cell,8.));
vec3 one=vec3(.31,.33,.17),two=vec3(.44,.40,.23),three=vec3(.38,.29,.18),four=vec3(.25,.31,.17);
vec3 a=k<.3?one:k<.55?two:k<.78?three:four;
float line=turn<.5?q.x:q.z;
a*=1.+.16*sin(line*3.1)*(1.-smoothstep(.12,.7,w));
float rim=min(min(f.x,1.-f.x)/.016,min(f.y,1.-f.y)/.03);
a=mix(vec3(.40,.36,.22),a,smoothstep(.6,1.6,rim));
a*=.82+.36*f3(vec3(q.xz*.05,3.));
c=a;b=0.;`,
	});

/** 道の砂と、草と、がれ。 */
function ground() {
	const shape = woven(150, 190, (u, v) => {
		const x =
			u < 0.62 ? mix(-7, 26, u / 0.62) : mix(26, 420, ((u - 0.62) / 0.38) ** 2);
		const z = mix(-330, 90, v);
		return [x, floorAt(x, z), z];
	}).rotateX(0);
	const index = shape.getIndex()!;
	for (let i = 0; i < index.count; i += 3) {
		const a = index.getX(i + 1);
		index.setX(i + 1, index.getX(i + 2));
		index.setX(i + 2, a);
	}
	shape.computeVertexNormals();
	return mesh(
		shape,
		skinned({
			color: "#8b8158",
			bump: 0.05,
			paint: /* glsl */ `
float w=length(fwidth(p));float near=1.-smoothstep(.03,.2,w);
float g=f3(p*.7);float d=f3(p*6.);
vec3 grass=mix(vec3(.24,.265,.135),vec3(.40,.375,.21),g)*(.75+.5*d);
float mid=7.6+.7*sin(p.z*.05)+.3*sin(p.z*.13);
float road=1.-smoothstep(.95,1.6,abs(p.x-mid)+.6*(g-.5));
vec3 dust=vec3(.50,.41,.29)*(.82+.3*d);
dust*=1.-.22*smoothstep(.3,.0,abs(abs(p.x-mid)-.55));
float talus=1.-smoothstep(1.5,5.4,p.x+2.*(g-.5));
vec3 stone=vec3(.41,.35,.28)*(.65+.7*d);
c=mix(grass,stone,talus);c=mix(c,dust,road);
vec2 q=p.xz*vec2(.016,.03);float k=h3(vec3(floor(q+.3*n3(vec3(p.xz*.01,1.))),2.));
vec3 farm=k<.35?vec3(.31,.33,.17):k<.6?vec3(.44,.40,.23):vec3(.36,.29,.18);
c=mix(c,farm*(.8+.4*g),smoothstep(34.,60.,p.x));
b=d*near+.6*g;`,
		}),
	);
}

export function cliff() {
	const place = setOf(airs.day);
	const { scene } = place;
	const rnd = rolls(15);
	const rows: number[] = [];
	for (let y = 0; y < 13; y += 0.9) rows.push(y);
	const lower = rows.length;
	// 段の上の面。
	const upper: number[] = [];
	for (let y = 0; y < 3.2; y += 0.075) upper.push(y);
	for (let y = 3.2; y < 12; y += 0.42) upper.push(y);
	for (let y = 12; y <= 74; y += 1.5) upper.push(y);
	const many = lower + 6 + upper.length;
	const zs: number[] = [];
	for (let z = -330; z < -34; z += 4) zs.push(z);
	for (let z = -34; z < -7; z += 0.5) zs.push(z);
	for (let z = -7; z < 8; z += 0.075) zs.push(z);
	for (let z = 8; z < 34; z += 0.16) zs.push(z);
	for (let z = 34; z <= 90; z += 3) zs.push(z);
	const point = (i: number, j: number): V3 => {
		const z = zs[i]!;
		const top = shelfAt(z);
		if (j < lower) {
			const u = j / (lower - 1);
			const y = mix(-1, top, u);
			const lean = mix(1.4, -0.6, u);
			return [
				lean +
					1.3 * (rough(z * 0.23, y * 0.3 + 2) - 0.5) +
					0.7 * (bed(y) - 0.7) * (1 - u * 0.7) +
					0.3 * (rough(z * 1.3, y * 1.3) - 0.5),
				y,
				z,
			];
		}
		const wall = faceAt(top + 0.02, z);
		if (j < lower + 6) {
			const u = (j - lower) / 5;
			return [
				mix(-0.7, Math.min(wall, -4), u) + 0.12 * (rough(z, u * 4) - 0.5),
				top + 0.06 * (rough(z * 1.7, u * 5) - 0.5) + 0.12 * u,
				z,
			];
		}
		const h = upper[j - lower - 6]!;
		const real =
			h < 12
				? top + h
				: mix(top + 12, 86 + 16 * noise(z * 0.013, 4), (h - 12) / 62);
		return [faceAt(real, z), real, z];
	};
	const p: number[] = [];
	const index: number[] = [];
	for (let j = 0; j < many; j++)
		for (let i = 0; i < zs.length; i++) {
			p.push(...point(i, j));
			if (j < many - 1 && i < zs.length - 1) {
				const k = j * zs.length + i;
				index.push(
					k,
					k + zs.length,
					k + 1,
					k + 1,
					k + zs.length,
					k + zs.length + 1,
				);
			}
		}
	const wallShape = new T.BufferGeometry();
	wallShape.setAttribute("position", new T.Float32BufferAttribute(p, 3));
	wallShape.setIndex(index);
	wallShape.computeVertexNormals();
	const stuff = rockStuff();
	stuff.side = T.DoubleSide;
	const wall = mesh(wallShape, stuff);
	scene.add(wall, ground());
	// 遠くの、北へつづく山なみ。
	for (const [k, [far, high, tone]] of (
		[
			[-60, 74, "#7c7468"],
			[-150, 120, "#7e7c78"],
			[-300, 170, "#878b90"],
		] as const
	).entries()) {
		const range = woven(150, 14, (u, v) => {
			const z = mix(-1300, 60, u);
			const y = high * v * (0.55 + 0.75 * rough(z * 0.007 + k * 5, 2.2)) - 4;
			return [
				far -
					40 * v +
					26 * (rough(z * 0.02, v * 3 + k) - 0.5) -
					Math.max(0, -z - 300) * 0.05,
				y,
				z,
			];
		});
		scene.add(
			new T.Mesh(
				range,
				skinned({
					color: tone,
					side: T.DoubleSide,
					paint: `float g=f3(p*vec3(.03,.09,.03));c*=.7+.6*g;`,
				}),
			),
		);
	}
	// 帯の、貝と丸い石。
	const stones = new T.Group();
	const onBand = (y: number, z: number) => faceAt(y, z);
	const put = (
		shape: T.BufferGeometry,
		material: T.Material,
		all: readonly {
			y: number;
			z: number;
			size: number;
			out: number;
			turn: V3;
		}[],
	) => {
		const it = new T.InstancedMesh(shape, material, all.length);
		const m = new T.Matrix4();
		const q = new T.Quaternion();
		for (const [i, { y, z, size, out, turn }] of all.entries()) {
			q.setFromEuler(new T.Euler(...turn));
			m.compose(
				new T.Vector3(onBand(y, z) + out * size, y, z),
				q,
				new T.Vector3().setScalar(size),
			);
			it.setMatrixAt(i, m);
		}
		it.castShadow = it.receiveShadow = true;
		stones.add(it);
		return it;
	};
	const taken: { y: number; z: number; r: number }[] = [
		{ y: HERO[1], z: HERO[2], r: 0.06 },
		{ y: PEBBLE[1], z: PEBBLE[2], r: 0.047 },
	];
	const free = (y: number, z: number, r: number) => {
		if (taken.some((it) => Math.hypot(it.y - y, it.z - z) < it.r + r))
			return false;
		taken.push({ y, z, r });
		return true;
	};
	const spread = (
		n: number,
		reach: number,
		size: readonly [number, number],
		out: number,
	) => {
		const all: { y: number; z: number; size: number; out: number; turn: V3 }[] =
			[];
		for (let tries = 0; all.length < n && tries < n * 14; tries++) {
			const z = (rnd() * 2 - 1) * reach * (0.25 + 0.75 * rnd());
			const y = mix(
				BAND[0] + 0.14,
				BAND[1] - 0.14,
				0.5 + 0.5 * (rnd() - rnd()),
			);
			const s = mix(size[0], size[1], rnd() ** 2);
			if (!free(y, z, s * 0.62)) continue;
			all.push({ y, z, size: s, out, turn: [rnd() * 6, rnd() * 6, rnd() * 6] });
		}
		return all;
	};
	// 引きで見える帯と、手元に寄ったときに見える密集部。
	const shells = [
		...spread(185, 30, [0.027, 0.046], 0.12),
		...spread(65, 3, [0.02, 0.038], 0.12),
	];
	const shellMesh = shellShape(stony, 0.55);
	const old = fossilStuff(0.0004);
	put(shellMesh, old, shells);
	const eggStuff = skinned({
		vertexColors: true,
		roughness: 0.6,
		own: true,
		bump: 0.002,
		paint: `float g=f3(p*9.);c*=.8+.36*g;b=g;`,
	});
	for (const [k, tone] of [
		"#b3a894",
		"#8f8b83",
		"#a08c74",
		"#c0b8a8",
	].entries())
		put(egg(tone, k * 1.7), eggStuff, [
			...spread(460, 34, [0.028, 0.066], 0.16),
			...spread(110, 3, [0.014, 0.043], 0.14),
		]);
	// 主役の貝と、となりの丸い石。
	const hero = mesh(shellShape(stony, 1.5), old);
	hero.scale.setScalar(0.046); // 横幅約7cm。
	hero.rotation.set(0.25, 0.3, 1.25);
	hero.position.set(...HERO);
	const mate = mesh(egg("#b9ad97", 2.2), eggStuff);
	mate.scale.setScalar(0.055);
	mate.position.set(...PEBBLE);
	mate.rotation.y = Math.PI / 2;
	stones.add(hero, mate);
	scene.add(stones);
	// 道ばたに落ちた、割れた石。
	const broken = new T.Group();
	const jagged = skinned({
		vertexColors: true,
		own: true,
		bump: 0.02,
		flatShading: true,
		paint: `float g=f3(p*6.);c*=.75+.45*g;b=g;`,
	});
	for (let i = 0; i < 90; i++) {
		const it = mesh(
			shard(["#8d7a63", "#7b6a57", "#9a8a72"][i % 3]!, i),
			jagged,
		);
		const near = i < 16;
		const x = near ? 4.6 + 1.1 * rnd() : 0.5 + 4.6 * rnd();
		const z = near ? 9 + 3.2 * rnd() : -60 + 110 * rnd();
		const s = near ? 0.16 + 0.3 * rnd() : 0.2 + 1.1 * rnd() ** 3;
		it.scale.setScalar(s);
		it.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6);
		it.position.set(x, floorAt(x, z) + s * 0.26, z);
		broken.add(it);
	}
	scene.add(broken);
	// 草むら、木、村。
	const greens: { at: V3; size: number }[] = [];
	for (let i = 0; i < 90; i++) {
		const z = -170 + 230 * rnd();
		const x = rnd() < 0.55 ? 10.5 + 16 * rnd() : 0.4 + 3 * rnd();
		greens.push({ at: [x, floorAt(x, z) + 0.1, z], size: 0.3 + 0.8 * rnd() });
	}
	for (let i = 0; i < 150; i++) {
		const [x, z] = [60 + 330 * rnd() ** 1.3, -320 + 380 * rnd()];
		greens.push({ at: [x, floorAt(x, z) + 1.2, z], size: 1.6 + 2 * rnd() });
	}
	scene.add(bushes(greens));
	scene.add(
		courts(
			[
				[102, -40],
				[170, -150],
				[250, 10],
				[150, 60],
			],
			floorAt,
			3,
			2,
		),
	);
	return {
		...place,
		focus(at: V3, half: number) {
			// 崖の全景用の影の補正幅（3cm）では、小石の影まで消えてしまう。
			const size = mix(0.06, 1, soft(3, 15, half));
			place.key.shadow.normalBias = 0.03 * size;
			place.key.shadow.bias = -0.0003 * size;
			place.focus(at, half);
		},
		hero,
		mate,
		stones,
		/** 帯の面の x。 */
		faceAt,
		groundAt: (x: number, z: number) =>
			x < 0.4 ? shelfAt(z) + 0.1 : floorAt(x, z),
	};
}
