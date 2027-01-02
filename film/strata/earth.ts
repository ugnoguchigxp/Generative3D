/**
 * 切って見せる大地。x は西（-12）から東（12）、z は北（-9）から切り口（0）。高さは誇張してある。
 * 岩の層は、海の底だった灰色の層と、その上に積もった陸の層。左は持ち上がって削られ、右は沈んで、湖の土と川の泥にうまる。
 */
import * as T from "three";
import {
	mesh,
	noise,
	rolls,
	rough,
	skinned,
	soft,
	tones,
	type V3,
} from "./kit";
import { dab } from "./shell";
import { clamp, mix } from "../ease";

export type State = {
	/** 左の大地が、どれだけ持ち上がったか。 */
	up: number;
	/** 雨が、どれだけ削ったか。 */
	worn: number;
	/** 右の土地が、どれだけ沈んだか。 */
	sunk: number;
	/** 沈んだ所の、湖の土。 */
	lake: number;
	/** その上の、川の泥。 */
	mud: number;
	/** 陸の層が、どれだけ積もっているか。 */
	land: number;
	/** 今の海岸の x。平野が無い時は使わない。 */
	shore?: number;
	/** 大昔の海の面の高さ。 */
	flood?: number;
	/** 沼や川の水。 */
	pond: number;
	green: number;
	/** 泥が、西からどこまで来たか。無ければ、全体。 */
	front?: number;
	/** 村と畑。 */
	home: number;
};
export const NOW: State = {
	up: 1,
	worn: 1,
	sunk: 1,
	lake: 1,
	mud: 1,
	land: 1,
	shore: 9.4,
	pond: 0,
	green: 1,
	home: 1,
};
/** 7000年前ごろ。海が、平野の右のほうまで来ている。 */
export const SEVEN: State = {
	...NOW,
	mud: 0.94,
	shore: 5.6,
	home: 0,
	green: 1,
};
/** 川の泥が来る前。 */
export const EARLY: State = {
	up: 0.62,
	worn: 0.72,
	sunk: 0.62,
	lake: 0.34,
	mud: 0,
	land: 1,
	pond: 1,
	green: 1,
	home: 0,
};
/** 恐竜のいたころ。 */
export const DINO: State = {
	up: 0,
	worn: 0,
	sunk: 0,
	lake: 0,
	mud: 0,
	land: 1,
	pond: 0.55,
	green: 1,
	home: 0,
};
export const SEA: State = { ...DINO, land: 0, flood: -0.28, pond: 0, green: 0 };
export const between = (a: State, b: State, u: number): State => {
	const k = clamp(u);
	const one = (p?: number, q?: number) =>
		p === undefined || q === undefined ? undefined : mix(p, q, k);
	const shore = one(a.shore, b.shore);
	const flood = one(a.flood, b.flood);
	const front = one(a.front, b.front);
	return {
		up: mix(a.up, b.up, k),
		worn: mix(a.worn, b.worn, k),
		sunk: mix(a.sunk, b.sunk, k),
		lake: mix(a.lake, b.lake, k),
		mud: mix(a.mud, b.mud, k),
		land: mix(a.land, b.land, k),
		pond: mix(a.pond, b.pond, k),
		green: mix(a.green, b.green, k),
		home: mix(a.home, b.home, k),
		...(shore !== undefined && { shore }),
		...(flood !== undefined && { flood }),
		...(front !== undefined && { front }),
	};
};

const [WEST, EAST, NORTH] = [-12, 12, -9];
const DEEPEST = -5;
/** 岩だった時の高さ。下の岩、海の底の灰色、陸の層。 */
const [B1, B2, LAND] = [-2.35, -1.3, 1.95];
const FAULT = -2.3;
const faultAt = (z: number) =>
	FAULT + 0.55 * (noise(z * 0.3, 2.2) - 0.5) - 0.02 * z;
/** 平野の面。東へ、ゆるく下る。 */
const plainAt = (x: number, z: number) =>
	0.62 -
	0.048 * (x - FAULT) -
	0.35 * soft(9, 12.5, x) +
	0.05 * (rough(x * 0.7, z * 0.7) - 0.5);
/** 持ち上がりと沈み。 */
function moved(x: number, z: number, { up, sunk }: State) {
	const f = faultAt(z);
	const left =
		up * (2.55 + 1.35 * soft(f, -9, x) + 0.35 * Math.sin(x * 0.55 + z * 0.18));
	const right = -sunk * (2.5 - 1.35 * soft(f, 11, x));
	return mix(left, right, soft(f - 0.14, f + 0.14, x));
}
/** 谷と峰。1 で、今の山の形。 */
function cut(x: number, z: number) {
	const ridge = 1 - Math.abs(2 * noise(x * 0.33 + 3, z * 0.38 + 1) - 1);
	const small = 1 - Math.abs(2 * noise(x * 0.85, z * 0.9 + 6) - 1);
	const front = soft(-6.4, FAULT + 0.2, x);
	const valley =
		Math.exp(-(((z + 4.4 + 0.9 * Math.sin(x * 0.8)) / 0.55) ** 2)) *
		soft(-12.5, -9, x);
	return (
		0.35 +
		2.5 * (1 - ridge) +
		0.8 * (1 - small) +
		2.25 * front ** 1.6 +
		2.6 * valley
	);
}
type Column = {
	rock: number;
	lake: number;
	mud: number;
	by: number;
	top: number;
	bare: boolean;
};
function column(x: number, z: number, now: State, carved = cut(x, z)): Column {
	const by = moved(x, z, now);
	const f = faultAt(z);
	const flat =
		0.1 * (rough(x * 0.5 + 9, z * 0.5) - 0.5) * (1 - now.land) -
		0.012 * x * (1 - now.land);
	let rock =
		B2 + LAND * now.land + by + flat + 0.05 * (rough(x, z) - 0.5) * now.land;
	const left = 1 - soft(f + 0.12, f + 0.2, x);
	rock -= now.worn * now.up * carved * left;
	const level = plainAt(x, z);
	const come =
		now.front === undefined
			? 1
			: 1 - soft(now.front - 2.2, now.front + 0.5, x + 0.5 * Math.sin(z * 1.3));
	// 山のすそも、平野の高さまでは、削れ残る。
	const foot = now.mud * come;
	if (left > 0.5 && now.up * now.worn > 0.01)
		rock = Math.max(rock, level * foot + (B2 + 0.2) * (1 - foot));
	const right = 1 - left;
	const room = Math.max(0, level - rock) * right;
	const lake = rock + room * 0.46 * now.lake;
	const mud =
		lake + Math.max(0, level - lake) * now.mud * come * (right > 0.02 ? 1 : 0);
	return {
		rock,
		lake,
		mud,
		by,
		top: Math.max(rock, mud),
		bare: mud <= rock + 0.02,
	};
}
/** 印を付ける貝の、岩の中の場所。 */
const MARK = { x: 0, z: -0.3, h: -1.42 };
// 今の崖の面に、ちょうど顔を出す所。
MARK.x = (() => {
	for (let x = FAULT - 0.4; x > -8; x -= 0.01)
		if (column(x, MARK.z, NOW).top > MARK.h + moved(x, MARK.z, NOW) + 0.04)
			return x;
	throw new Error("印を置く崖がありません");
})();

const [NX, NZ] = [190, 62];
const xs = Array.from({ length: NX + 1 }, (_, i) => {
	// 断層のまわりだけ、細かく。
	const u = i / NX;
	return u < 0.3
		? mix(WEST, -4.6, u / 0.3)
		: u < 0.62
			? mix(-4.6, -1.2, (u - 0.3) / 0.32)
			: mix(-1.2, EAST, (u - 0.62) / 0.38);
});
const zs = Array.from(
	{ length: NZ + 1 },
	(_, j) => NORTH * (1 - j / NZ) ** 1.15,
);

const layers = (ways: string) => /* glsl */ `
vec3 seaRock(float h,vec3 p){vec3 a=vec3(.33,.345,.34)*(.82+.3*f3(p*3.));a*=.9+.14*sin(h*46.+2.*n3(p*2.));
 vec2 q=vec2(p.x*7.,h*9.);vec2 k=floor(q);float s=h3(vec3(k,4.));vec2 o=fract(q)-.5-.25*vec2(h3(vec3(k,1.))-.5,h3(vec3(k,2.))-.5);
 float d=length(o*vec2(1.,1.4));float dot1=(1.-smoothstep(.15,.2,d))*step(.68,s);a=mix(a,vec3(.60,.57,.48),dot1*.8);return a;}
vec3 landRock(float h,vec3 p){float t=n3(vec3(1.,h*5.,2.));vec3 a=mix(vec3(.38,.225,.165),vec3(.52,.37,.255),t);a=mix(a,vec3(.44,.42,.31),smoothstep(.62,.7,n3(vec3(4.,h*3.3,9.))));
 return a*(.85+.26*f3(p*3.))*(.92+.1*sin(h*62.));}
vec3 oldRock(vec3 p){return vec3(.225,.2,.195)*(.8+.3*f3(p*vec3(.7,1.6,.7))+.2*(n3(p*22.)-.5));}
vec3 rockAt(float h,vec3 p){float w=.05*(n3(p*1.3)-.5);h+=w;return h<${B1.toFixed(2)}?oldRock(p):h<${B2.toFixed(2)}?seaRock(h,p):landRock(h,p);}
${ways}`;
const face = (uniforms: Record<string, T.IUniform>) =>
	skinned({
		color: "#ffffff",
		own: true,
		roughness: 0.95,
		bump: 0.015,
		uniforms,
		carry: "aBy,aRock,aLake,aMud",
		side: T.DoubleSide,
		paint: `float h=p.y-v_aBy;
if(wax>.5){c=mix(vec3(.66,.60,.46),vec3(.30,.215,.13)*(.7+.7*n3(p*16.)),chip);if(p.y>v_aRock)c=p.y>v_aLake?vec3(.50,.355,.17)*(.86+.2*sin(p.y*40.)):vec3(.30,.31,.25);b=0.;}
else if(p.y>v_aLake+.004){float l=n3(vec3(p.x*.4,p.y*13.,1.));c=mix(vec3(.47,.335,.155),vec3(.60,.46,.25),l);c*=.88+.2*f3(p*4.);c*=.9+.12*sin(p.y*58.+1.5*n3(p));b=l;
 float under=smoothstep(.22,.0,p.y-v_aLake);c+=vec3(.42,.30,.10)*glow*under;}
else if(p.y>v_aRock+.004){float l=n3(vec3(p.x*.5,p.y*17.,3.));c=mix(vec3(.205,.22,.175),vec3(.30,.31,.235),l);c*=.88+.24*f3(p*4.);b=l;c+=vec3(.12,.2,.17)*glow2;}
else{c=rockAt(h,p);b=f3(p*4.);}
`,
	});

export function earth({ wax = false } = {}) {
	const root = new T.Group();
	const FLOOR = wax ? -3.1 : DEEPEST;
	const shared = {
		wax: { value: wax ? 1 : 0 },
		glow: { value: 0 },
		glow2: { value: 0 },
		/** 1 で、木のくずと糊。0 で、ろう。 */
		chip: { value: 0 },
	};
	const material = face(shared);
	const before = material.onBeforeCompile;
	material.onBeforeCompile = (shader, renderer) => {
		before.call(material, shader, renderer);
		shader.fragmentShader = shader.fragmentShader.replace(
			"float bumped=0.;",
			`float bumped=0.;${layers("")}`,
		);
	};
	// 上の面。
	const count = (NX + 1) * (NZ + 1);
	const at = new Float32Array(count * 3);
	const rgb = new Float32Array(count * 3);
	const by = new Float32Array(count);
	const carved = new Float32Array(count);
	const kind = new Float32Array(count);
	const index: number[] = [];
	for (let j = 0; j <= NZ; j++)
		for (let i = 0; i <= NX; i++) {
			const k = j * (NX + 1) + i;
			carved[k] = cut(xs[i]!, zs[j]!);
			if (i < NX && j < NZ)
				index.push(k, k + NX + 1, k + 1, k + 1, k + NX + 1, k + NX + 2);
		}
	const topShape = new T.BufferGeometry();
	topShape.setAttribute("position", new T.BufferAttribute(at, 3));
	topShape.setAttribute("color", new T.BufferAttribute(rgb, 3));
	topShape.setAttribute("aBy", new T.BufferAttribute(by, 1));
	topShape.setAttribute("aKind", new T.BufferAttribute(kind, 1));
	topShape.setIndex(index);
	const topStuff = skinned({
		vertexColors: true,
		own: true,
		roughness: wax ? 0.42 : 0.95,
		bump: wax ? 0.0009 : 0.05,
		uniforms: shared,
		carry: "aBy,aKind",
		paint: wax
			? `float g=f3(p*1.6);float k=n3(p*vec3(16.,16.,9.));c*=.9+.16*g;c=mix(c,vec3(.36,.26,.155)*(.6+.8*k),chip);b=g+chip*k*2.2;`
			: `float h=p.y-v_aBy;float g=f3(p*2.4);float d=f3(p*9.);
vec3 r=rockAt(h,p)*(.82+.4*d);
vec3 v=c*(.72+.42*g+.22*d);
c=mix(r,v,smoothstep(.25,.75,v_aKind+.3*(g-.5)));b=g+.5*d;`,
	});
	const beforeTop = topStuff.onBeforeCompile;
	topStuff.onBeforeCompile = (shader, renderer) => {
		beforeTop.call(topStuff, shader, renderer);
		shader.fragmentShader = shader.fragmentShader.replace(
			"float bumped=0.;",
			`float bumped=0.;${layers("")}`,
		);
	};
	const top = mesh(topShape, topStuff);
	top.frustumCulled = false;
	root.add(top);
	// 切り口。手前の面と、左右の面。
	type Side = {
		spots: readonly (readonly [number, number])[];
		shape: T.BufferGeometry;
	};
	const sideOf = (spots: Side["spots"]): Side => {
		const shape = new T.BufferGeometry();
		const n = spots.length;
		for (const [name, size] of [
			["position", 3],
			["normal", 3],
			["aBy", 1],
			["aRock", 1],
			["aLake", 1],
			["aMud", 1],
		] as const)
			shape.setAttribute(
				name,
				new T.BufferAttribute(new Float32Array(n * 2 * size), size),
			);
		const order: number[] = [];
		for (let i = 0; i < n - 1; i++)
			order.push(i, i + 1, n + i, n + i, i + 1, n + i + 1);
		shape.setIndex(order);
		return { spots, shape };
	};
	const front = sideOf(xs.map((x) => [x, 0] as const));
	const sides = [
		front,
		sideOf(zs.map((z) => [WEST, z] as const)),
		sideOf([...zs].reverse().map((z) => [EAST, z] as const)),
	];
	for (const { shape } of sides) {
		const it = mesh(shape, material);
		it.frustumCulled = false;
		it.castShadow = false;
		root.add(it);
	}
	// 水。面と、切り口の側。
	const waterStuff = skinned({
		color: wax ? "#4f8596" : "#47788c",
		own: true,
		roughness: 0.18,
		transparent: true,
		opacity: wax ? 0.86 : 0.8,
		bump: wax ? 0.0012 : 0.03,
		side: T.DoubleSide,
		depthWrite: false,
		uniforms: { second: { value: 0 } },
		carry: "aDeep",
		paint: `float g=f3(vec3(p.x*1.3-second*.25,p.z*1.1,second*.2));c*=.82+.36*g;c=mix(vec3(.45,.62,.60),c,smoothstep(.0,.2,v_aDeep));float foam=1.-smoothstep(.003,.013+.005*sin(second*1.4+p.z*3.),v_aDeep);c=mix(c,vec3(.80,.84,.82),foam*step(.0005,v_aDeep));if(v_aDeep<=.0005)discard;b=g;`,
	});
	const seconds = { value: 0 };
	const old = waterStuff.onBeforeCompile;
	waterStuff.onBeforeCompile = (shader, renderer) => {
		old.call(waterStuff, shader, renderer);
		shader.uniforms.second = seconds;
	};
	const [WX, WZ] = [150, 26];
	const waterShape = new T.BufferGeometry();
	const surfaceCount = (WX + 1) * (WZ + 1);
	const water = new Float32Array((surfaceCount + 2 * (WX + 1)) * 3);
	const deep = new Float32Array(surfaceCount + 2 * (WX + 1));
	const wetIndex: number[] = [];
	for (let j = 0; j < WZ; j++)
		for (let i = 0; i < WX; i++) {
			const k = j * (WX + 1) + i;
			wetIndex.push(k, k + WX + 1, k + 1, k + 1, k + WX + 1, k + WX + 2);
		}
	for (let i = 0; i < WX; i++) {
		const k = surfaceCount + i;
		wetIndex.push(k, k + 1, k + WX + 1, k + WX + 1, k + 1, k + WX + 2);
	}
	waterShape.setAttribute("position", new T.BufferAttribute(water, 3));
	waterShape.setAttribute("aDeep", new T.BufferAttribute(deep, 1));
	waterShape.setIndex(wetIndex);
	const sea = new T.Mesh(waterShape, waterStuff);
	sea.receiveShadow = true;
	sea.frustumCulled = false;
	sea.renderOrder = 2;
	root.add(sea);
	const mark = dab(0.24);
	mark.renderOrder = 5;
	const markStuff = mark.material as T.MeshStandardMaterial;
	markStuff.transparent = true;
	markStuff.depthTest = false;
	root.add(mark);
	// 木と家。
	const rnd = rolls(71);
	const lump = new T.IcosahedronGeometry(1, 1);
	const place = (n: number) =>
		Array.from({ length: n }, () => ({
			x: mix(WEST + 0.2, EAST - 0.2, rnd()),
			z: NORTH * rnd() * 0.97 - 0.12,
			s: 0.6 + 0.7 * rnd(),
			t: rnd(),
		}));
	const woods = place(wax ? 260 : 620);
	const trees = new T.InstancedMesh(
		lump,
		skinned({
			color: "#ffffff",
			own: true,
			bump: 0.02,
			paint: `float g=f3(p*9.);c*=.62+.7*g;b=g;`,
		}),
		woods.length,
	);
	const tint = new T.Color();
	for (const [i, { t }] of woods.entries())
		trees.setColorAt(
			i,
			tint
				.set(["#66724a", "#737a4e", "#5a6844"][i % 3]!)
				.offsetHSL(0, 0, 0.06 * (t - 0.5)),
		);
	trees.castShadow = trees.receiveShadow = true;
	trees.frustumCulled = false;
	const cabin = (() => {
		const body = new T.BoxGeometry(0.2, 0.11, 0.14)
			.translate(0, 0.055, 0)
			.toNonIndexed();
		const roof = new T.ConeGeometry(0.165, 0.1, 4, 1)
			.rotateY(Math.PI / 4)
			.scale(1.1, 1, 0.82)
			.translate(0, 0.155, 0)
			.toNonIndexed();
		return [body, roof] as const;
	})();
	const towns = Array.from({ length: 46 }, (_, i) => {
		const [cx, cz] = [
			[0.2, -1.3],
			[3.4, -3.2],
			[5.6, -1.1],
			[2.2, -6.2],
			[7.2, -5.2],
		][i % 5]!;
		return {
			x: cx! + (rnd() - 0.5) * 1.5,
			z: cz! + (rnd() - 0.5) * 1.1,
			turn: Math.floor(rnd() * 2) * (Math.PI / 2),
		};
	});
	const huts = cabin.map((shape, k) => {
		const it = new T.InstancedMesh(
			shape,
			skinned({ color: k ? "#5f5d5b" : "#b7a17c", own: true, paint: "" }),
			towns.length,
		);
		it.castShadow = it.receiveShadow = true;
		it.frustumCulled = false;
		root.add(it);
		return it;
	});
	root.add(trees);
	const m = new T.Matrix4();
	// 西の谷から来る、にごった川。
	const RIVER = 130;
	const bend = (x: number) => -4.4 - 0.9 * Math.sin(x * 0.8);
	const riverShape = new T.BufferGeometry();
	riverShape.setAttribute(
		"position",
		new T.BufferAttribute(new Float32Array((RIVER + 1) * 6), 3),
	);
	riverShape.setAttribute(
		"aEdge",
		new T.BufferAttribute(
			Float32Array.from({ length: (RIVER + 1) * 2 }, (_, i) =>
				i % 2 ? 1 : -1,
			),
			1,
		),
	);
	riverShape.setIndex(
		Array.from({ length: RIVER }, (_, i) => [
			2 * i,
			2 * i + 1,
			2 * i + 2,
			2 * i + 2,
			2 * i + 1,
			2 * i + 3,
		]).flat(),
	);
	const river = new T.Mesh(
		riverShape,
		skinned({
			color: "#b08d4e",
			own: true,
			roughness: 0.3,
			side: T.DoubleSide,
			transparent: true,
			carry: "aEdge",
			uniforms: { second: seconds },
			polygonOffset: true,
			polygonOffsetFactor: -4,
			polygonOffsetUnits: -4,
			paint: `float g=n3(vec3(p.x*3.4-second*1.7,p.z*9.,1.));c*=.74+.5*g;if(abs(v_aEdge)>.86+.12*g)discard;`,
		}),
	);
	river.frustumCulled = false;
	river.receiveShadow = true;
	root.add(river);
	// 雨がけずった石。もどす時は、空から山へ帰る。
	const chips = Array.from({ length: 420 }, () => ({
		x: mix(-11.5, -2.9, rnd()),
		z: NORTH * rnd() * 0.96,
		s: 0.04 + 0.11 * rnd() ** 2,
		t: rnd(),
		h: rnd(),
	}));
	const bits = new T.InstancedMesh(
		new T.DodecahedronGeometry(1, 0),
		skinned({
			color: "#9a7159",
			own: true,
			flatShading: true,
			paint: `c*=.7+.6*n3(p*7.);`,
		}),
		chips.length,
	);
	bits.castShadow = true;
	bits.frustumCulled = false;
	bits.visible = false;
	root.add(bits);
	const colours = {
		grass: new T.Color("#7c8156"),
		farm: new T.Color("#94895a"),
		mud: new T.Color(tones.mud),
		wet: new T.Color("#77785a"),
		bed: new T.Color(tones.bed),
		sand: new T.Color("#b9a681"),
		wax: new T.Color("#ddd0ae"),
	};
	const one = new T.Color();
	let last = "";
	function set(
		now: State,
		more: {
			hidden?: number;
			glow?: number;
			glowLake?: number;
			mark?: number;
			second?: number;
			flow?: number;
			bits?: number;
			chip?: number;
		} = {},
	) {
		const { second = 0 } = more;
		seconds.value = second;
		shared.glow.value = more.glow ?? 0;
		shared.glow2.value = more.glowLake ?? 0;
		shared.chip.value = more.chip ?? 0;
		river.visible = (more.flow ?? now.mud) > 0.01;
		if (river.visible) {
			const spots = riverShape.getAttribute("position") as T.BufferAttribute;
			const flow = more.flow ?? 1;
			const end = Math.min(
				now.front === undefined ? (now.shore ?? 9) + 0.1 : now.front,
				mix(WEST, EAST, flow),
			);
			for (let i = 0; i <= RIVER; i++) {
				const x = mix(WEST, end, i / RIVER);
				const slope = -0.72 * Math.cos(x * 0.8);
				const w = (0.16 + 0.07 * soft(FAULT, 6, x)) / Math.hypot(1, slope);
				for (const k of [0, 1]) {
					const side = k ? 1 : -1;
					const [px, pz] = [x - slope * w * side, bend(x) + w * side];
					spots.setXYZ(2 * i + k, px, column(x, bend(x), now).top + 0.035, pz);
				}
			}
			spots.needsUpdate = true;
			riverShape.computeVertexNormals();
		}
		bits.visible = more.bits !== undefined && more.bits > 0 && more.bits < 1;
		if (bits.visible) {
			for (const [i, { x, z, s, t, h }] of chips.entries()) {
				const u = clamp((more.bits! - t * 0.72) / 0.28);
				const land = column(x, z, now).top;
				const from: V3 = [x + 3.2 + 2.2 * h, land + 2.6 + 2.4 * h, z + 0.6];
				const k = u * u;
				const y = mix(from[1], land, k) + 0.7 * Math.sin(Math.PI * u);
				const size = u <= 0 || u >= 1 ? 1e-4 : s * soft(0, 0.12, u);
				m.makeRotationFromEuler(new T.Euler(u * 5 + i, u * 4, i))
					.scale(new T.Vector3(size, size, size))
					.setPosition(mix(from[0], x, u), y, mix(from[2], z, u));
				bits.setMatrixAt(i, m);
			}
			bits.instanceMatrix.needsUpdate = true;
		}
		const my = MARK.h + moved(MARK.x, MARK.z, now);
		const cover = column(MARK.x, MARK.z, now).top - my;
		mark.position.set(MARK.x + 0.05, my, MARK.z + 0.1);
		mark.visible = (more.mark ?? 1) > 0.01;
		markStuff.opacity = (more.mark ?? 1) * mix(1, 0.62, soft(0.1, 0.7, cover));
		const key = JSON.stringify(now);
		if (key === last) return;
		last = key;
		const plainNow = now.shore !== undefined;
		const level =
			now.flood ?? (plainNow ? plainAt(now.shore!, -3) - 0.012 : -9);
		for (let j = 0; j <= NZ; j++)
			for (let i = 0; i <= NX; i++) {
				const k = j * (NX + 1) + i;
				const [x, z] = [xs[i]!, zs[j]!];
				const it = column(x, z, now, carved[k]);
				at[k * 3] = x;
				at[k * 3 + 1] = it.top;
				at[k * 3 + 2] = z;
				by[k] = it.by;
				if (wax) {
					one.copy(colours.wax);
					if (it.mud > it.lake + 0.012 && x > faultAt(z))
						one.lerp(colours.mud, 0.92).lerp(colours.grass, 0.55 * now.green);
					kind[k] = 1;
				} else {
					const left = x < faultAt(z) + 0.05;
					const worn = left ? clamp(now.worn * now.up * 1.6) : 0;
					// 削れた斜面では、岩の層が出る。
					const slope = left
						? soft(
								0.25,
								1.1,
								Math.abs(it.top - column(x + 0.12, z, now).top) / 0.12,
							)
						: 0;
					kind[k] = 1 - worn * mix(0.35, 1, slope);
					one.copy(colours.bed);
					if (now.land > 0.02)
						one
							.lerp(colours.sand, clamp(now.land * 4))
							.lerp(colours.grass, now.green * clamp(now.land * 3 - 0.4));
					if (!left && it.mud > it.lake + 0.01)
						one.copy(colours.mud).lerp(colours.grass, 0.72 * now.green);
					else if (!left && it.lake > it.rock + 0.01)
						one.copy(colours.wet).lerp(colours.grass, 0.5 * now.green);
					if (now.home > 0 && !left) {
						const f = noise(
							Math.floor(x * 2.6) * 7.7,
							Math.floor(z * 3.4) * 3.1,
						);
						one.lerp(
							f > 0.6 ? colours.mud : colours.farm,
							now.home * 0.62 * soft(0.3, 0.6, f),
						);
					}
					if (level > -5)
						one.lerp(
							colours.sand,
							(1 - soft(0.0, 0.07, it.top - level)) *
								(it.top > level - 0.1 ? 0.85 : 0.4) *
								(now.flood === undefined ? 1 : 0.2),
						);
				}
				rgb[k * 3] = one.r;
				rgb[k * 3 + 1] = one.g;
				rgb[k * 3 + 2] = one.b;
			}
		for (const name of ["position", "color", "aBy", "aKind"])
			topShape.getAttribute(name).needsUpdate = true;
		topShape.computeVertexNormals();
		for (const [s, { spots, shape }] of sides.entries()) {
			const get = (name: string) =>
				shape.getAttribute(name) as T.BufferAttribute;
			const n = spots.length;
			const look: V3 = s === 0 ? [0, 0, 1] : s === 1 ? [-1, 0, 0] : [1, 0, 0];
			for (const [i, [x, z]] of spots.entries()) {
				const it = column(x, z, now);
				for (const [k, y] of [
					[i, FLOOR],
					[n + i, it.top],
				] as const) {
					get("position").setXYZ(k, x, y, z);
					get("normal").setXYZ(k, ...look);
					get("aBy").setX(k, it.by);
					get("aRock").setX(k, it.rock);
					get("aLake").setX(k, it.lake);
					get("aMud").setX(k, it.mud);
				}
			}
			for (const name of [
				"position",
				"normal",
				"aBy",
				"aRock",
				"aLake",
				"aMud",
			])
				get(name).needsUpdate = true;
		}
		// 水。沼は、泥の無い低い所にだけ、浅く。消える時は、浅くならずに、せばまる。
		const brim = 0.56 + 0.42 * (1 - clamp(now.pond * 2));
		const full = 0.05 * Math.max(0.5, now.pond);
		const pondAt = (x: number, z: number) => {
			if (now.pond <= 0) return -9;
			const n = noise(x * 0.42 + 11, z * 0.55 + 5);
			return x > faultAt(z) + 0.5 && n > brim ? full : -9;
		};
		for (let j = 0; j <= WZ; j++)
			for (let i = 0; i <= WX; i++) {
				const k = j * (WX + 1) + i;
				const [x, z] = [mix(WEST, EAST, i / WX), NORTH * (1 - j / WZ)];
				const ground = column(x, z, now).top;
				const pond = level < -5 ? pondAt(x, z) : -9;
				const y =
					pond > -5
						? ground +
							pond * clamp((noise(x * 0.42 + 11, z * 0.55 + 5) - brim) * 14)
						: level;
				water[k * 3] = x;
				water[k * 3 + 1] =
					Math.max(y, ground - 0.02) +
					(y > ground ? 0.006 * Math.sin(x * 5 + z * 3) : 0);
				water[k * 3 + 2] = z;
				deep[k] = Math.max(0, pond > -5 ? (y - ground) * 5 : y - ground);
			}
		for (let i = 0; i <= WX; i++) {
			const x = mix(WEST, EAST, i / WX);
			const ground = column(x, 0, now).top;
			const k = surfaceCount + i;
			water.set([x, Math.min(ground, Math.max(level, ground)), 0.004], k * 3);
			water.set([x, Math.max(level, ground), 0.004], (k + WX + 1) * 3);
			deep[k] = deep[k + WX + 1] = Math.max(0, level - ground);
		}
		waterShape.getAttribute("position").needsUpdate = true;
		waterShape.getAttribute("aDeep").needsUpdate = true;
		waterShape.computeVertexNormals();
		for (const [i, { x, z, s, t }] of woods.entries()) {
			const it = column(x, z, now);
			const steep = Math.abs(it.top - column(x + 0.15, z, now).top) / 0.15;
			const dry = it.top > level + 0.05 && !(level < -5 && pondAt(x, z) > -5);
			const farm = now.home > 0.4 && x > faultAt(z) && t < 0.72;
			const big =
				0.11 *
				s *
				now.green *
				(dry && steep < 1.3 && !farm ? 1 : 0) *
				(now.land > 0.5 ? 1 : 0);
			m.makeScale(big, big * 1.15, big).setPosition(x, it.top + big * 0.6, z);
			trees.setMatrixAt(i, m);
		}
		trees.instanceMatrix.needsUpdate = true;
		for (const [i, { x, z, turn }] of towns.entries()) {
			const y = column(x, z, now).top;
			m.makeRotationY(turn)
				.scale(new T.Vector3().setScalar(Math.max(1e-4, now.home)))
				.setPosition(x, y, z);
			for (const it of huts) it.setMatrixAt(i, m);
		}
		for (const it of huts) it.instanceMatrix.needsUpdate = true;
	}
	set(NOW);
	return {
		root,
		mark,
		set,
		heightAt: (x: number, z: number, now: State) => column(x, z, now).top,
		markAt: (now: State): V3 => [
			MARK.x,
			MARK.h + moved(MARK.x, MARK.z, now),
			MARK.z,
		],
		/** 岩の中の高さが、今どこにあるか。 */
		inRock: (x: number, z: number, h: number, now: State): V3 => [
			x,
			h + moved(x, z, now),
			z,
		],
		faultAt,
	};
}
