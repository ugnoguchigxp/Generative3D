/** 木・石・布の塗り。画像を読まず、部品ごとの種と、メートルで書いた uv から木目や石の肌を描く。 */
import * as T from "three";

const noise = `
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float soft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float cloud(vec2 p){return .55*soft(p)+.28*soft(p*2.1+7.3)+.17*soft(p*4.3+1.7);}`;

/** `paint` は `vec3 c`（元の色）、`vec2 g`（uv）、`float s`（種）を読み、c を書き換える GLSL。 */
function painted(
	how: T.MeshStandardMaterialParameters,
	paint: string,
	uniforms: Record<string, T.IUniform> = {},
) {
	const material = new T.MeshStandardMaterial({ roughness: 0.86, ...how });
	const names = Object.keys(uniforms);
	material.onBeforeCompile = (shader) => {
		Object.assign(shader.uniforms, uniforms);
		shader.vertexShader = shader.vertexShader
			.replace(
				"#include <common>",
				"#include <common>\nattribute float aSeed;varying vec2 vG;varying float vS;",
			)
			.replace("#include <uv_vertex>", "#include <uv_vertex>\nvG=uv;vS=aSeed;");
		shader.fragmentShader = shader.fragmentShader
			.replace(
				"#include <common>",
				`#include <common>\nvarying vec2 vG;varying float vS;${names.map((n) => `uniform float ${n};`).join("")}${noise}`,
			)
			.replace(
				"#include <color_fragment>",
				`#include <color_fragment>\n{vec3 c=diffuseColor.rgb;vec2 g=vG;float s=vS;${paint}\ndiffuseColor.rgb=c;}`,
			);
	};
	material.customProgramCacheKey = () => paint + names.join();
	return material;
}

/** 木目。g.x が木の長さの向き。節と、板ごとの色の差が付く。 */
const wood = `
vec2 q=g+vec2(s*17.3,s*5.1);
float bend=.05*soft(vec2(q.x*.9,s*9.))+.018*soft(q*vec2(3.,9.));
float vein=soft(vec2(q.x*1.1,(q.y+bend)*46.))*.6+soft(vec2(q.x*2.6,(q.y+bend)*120.))*.4;
vec2 k=vec2(fract(q.x*.41)-.5,fract(q.y*2.6)-.5)*vec2(2.44,.385);
float knot=step(.72,hash(floor(vec2(q.x*.41,q.y*2.6))))*(1.-smoothstep(.012,.034,length(k*vec2(.62,1.))));
c*=.9+.2*hash(vec2(s,3.7));
c*=.82+.3*vein;
c=mix(c,c*vec3(.42,.34,.29),knot*.8);`;

/** 船の外板では、g.y が竜骨から船べりまでの 0〜girth。外を向く面だけ outside を足してある。 */
export const outside = 100;
export const girth = 1.9;
/** 船と小屋の木。`uAge` 0 は使いこんだ茶色、1 は日と潮にさらされた、割れのある灰茶色。 */
export function agedTimber() {
	const [age, paint] = [{ value: 0 }, { value: 0 }];
	const material = painted(
		{ color: "#8b5a36" },
		`${wood}
vec3 grey=vec3(.225,.172,.135)*(.72+.62*vein);
float worn=clamp(uAge*(.72+.5*cloud(q*vec2(.8,5.))),0.,1.);
c=mix(c,grey,worn*.86);
float crack=smoothstep(.79,.86,soft(vec2(q.x*1.7,(q.y+bend)*31.)))*smoothstep(.45,.8,soft(q*vec2(.7,3.)+4.));
c*=1.-.72*crack*uAge;
float up=(g.y-${outside.toFixed(1)})/${girth.toFixed(2)};
if(uPaint>0.&&up>=0.){
 float edge=up+.012*(soft(q*vec2(3.,1.))-.5);
 float rub=smoothstep(.62,.8,cloud(q*vec2(1.7,17.)+3.));
 c=mix(c,vec3(.017,.0135,.0115)*(.7+.8*vein),uPaint*(1.-smoothstep(.555,.56,edge)));
 c=mix(c,vec3(.17,.045,.027)*(.7+.5*vein),uPaint*(1.-.6*rub)*smoothstep(.79,.793,up)*(1.-smoothstep(.862,.865,up)));
}`,
		{ uAge: age, uPaint: paint },
	);
	return { material, age, paint };
}
/** 替えたばかりの板。明るい、削りたての木。 */
export const freshTimber = () => painted({ color: "#e0b67c" }, wood);
/** 帯に塗った色。`rub` だけ、木の地が出る。 */
export const paintedWood = (color: string, rub = 0.25) =>
	painted(
		{ color },
		`vec3 own=c;c=vec3(.36,.22,.13);${wood}
c=mix(own*(.86+.24*vein),c,smoothstep(1.-${rub.toFixed(3)},1.,cloud(q*vec2(2.,14.))+.12));`,
	);
export const tarred = () =>
	painted(
		{ color: "#211b18", roughness: 0.42 },
		`c*=.75+.7*cloud(g*vec2(2.,9.)+s);`,
	);
/** 石灰岩。一つずつ色が違い、しみと小さな穴がある。`damp` は床に近い所の湿り。 */
export const stone = (color = "#b9a88a", damp = 0) =>
	painted(
		{ color, roughness: 0.94 },
		`vec2 q=g+s*vec2(13.7,7.9);
c*=.84+.26*hash(vec2(s,1.3));
c*=.8+.36*cloud(q*2.3);
c*=1.-.16*smoothstep(.55,.95,cloud(q*17.))*smoothstep(.35,.8,soft(q*2.7));
c*=.965+.07*soft(q*63.);
c=mix(c,c*vec3(.55,.58,.5),${damp.toFixed(3)}*smoothstep(.35,.75,cloud(q*.9+3.)));`,
	);
/** 織った布。`weave` は糸の見える細かさ。 */
export const cloth = (color: string, weave = 150) =>
	painted(
		{ color, side: T.DoubleSide, roughness: 0.96 },
		`vec2 w=sin(g*${weave.toFixed(1)});c*=.9+.09*w.x*w.y+.16*(cloud(g*1.6+s)-.5);`,
	);

/** 形に、部品の種と uv を持たせる。uv が無ければ、面の向きからメートルで決める。 */
export function seeded(shape: T.BufferGeometry, seed: number) {
	const at = shape.getAttribute("position");
	const look = shape.getAttribute("normal");
	if (!shape.hasAttribute("uv")) {
		const uv = new Float32Array(at.count * 2);
		for (let i = 0; i < at.count; i++) {
			const [nx, ny, nz] = [look.getX(i), look.getY(i), look.getZ(i)].map(
				Math.abs,
			) as [number, number, number];
			const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
			uv.set(nx > ny && nx > nz ? [z, y] : ny > nz ? [x, z] : [x, y], i * 2);
		}
		shape.setAttribute("uv", new T.BufferAttribute(uv, 2));
	}
	shape.setAttribute(
		"aSeed",
		new T.BufferAttribute(new Float32Array(at.count).fill(seed), 1),
	);
	return shape;
}
/** 種から決まる乱数。 */
export function randomFrom(seed: number) {
	let roll = seed >>> 0;
	return () => {
		roll = (Math.imul(1664525, roll) + 1013904223) >>> 0;
		return roll / 4294967296;
	};
}
export const smooth = (from: number, to: number, t: number) => {
	const x = Math.max(0, Math.min(1, (t - from) / (to - from)));
	return x * x * (3 - 2 * x);
};
/** 影を落とし、影を受けるメッシュ。 */
export function mesh(shape: T.BufferGeometry, material: T.Material) {
	const own = new T.Mesh(shape, material);
	own.castShadow = own.receiveShadow = true;
	return own;
}
/** 角を落とした箱。メートル。uv の x がいちばん長い向きになるので、木目が通る。 */
export function beam(
	[w, h, d]: readonly [number, number, number],
	seed: number,
	bevel = Math.min(w, h, d) * 0.12,
) {
	const [a, b, c] = [w / 2 - bevel, h / 2 - bevel, d / 2 - bevel];
	const position: number[] = [];
	const uv: number[] = [];
	const long = w >= h && w >= d ? 0 : h >= d ? 1 : 2;
	const put = (...ps: T.Vector3Tuple[]) => {
		const [p, q, r] = ps.map((v) => new T.Vector3(...v)) as [
			T.Vector3,
			T.Vector3,
			T.Vector3,
		];
		const n = q.clone().sub(p).cross(r.clone().sub(p));
		const out = p.clone().add(q).add(r);
		if (n.dot(out) < 0) ps.reverse();
		const main = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)];
		for (const v of ps) {
			position.push(...v);
			const rest = [0, 1, 2].filter((k) => k !== long);
			const side = main[rest[0]!]! > main[rest[1]!]! ? rest[1]! : rest[0]!;
			uv.push(v[long]!, v[side]! + (main[rest[0]!]! > main[rest[1]!]! ? 3 : 0));
		}
	};
	const four = (
		p: T.Vector3Tuple,
		q: T.Vector3Tuple,
		r: T.Vector3Tuple,
		s: T.Vector3Tuple,
	) => {
		put(p, q, r);
		put(p, r, s);
	};
	for (const s of [-1, 1]) {
		four(
			[(s * w) / 2, -b, -c],
			[(s * w) / 2, b, -c],
			[(s * w) / 2, b, c],
			[(s * w) / 2, -b, c],
		);
		four(
			[-a, (s * h) / 2, -c],
			[a, (s * h) / 2, -c],
			[a, (s * h) / 2, c],
			[-a, (s * h) / 2, c],
		);
		four(
			[-a, -b, (s * d) / 2],
			[a, -b, (s * d) / 2],
			[a, b, (s * d) / 2],
			[-a, b, (s * d) / 2],
		);
		for (const u of [-1, 1]) {
			four(
				[(s * w) / 2, u * b, -c],
				[(s * w) / 2, u * b, c],
				[s * a, (u * h) / 2, c],
				[s * a, (u * h) / 2, -c],
			);
			four(
				[(s * w) / 2, -b, u * c],
				[(s * w) / 2, b, u * c],
				[s * a, b, (u * d) / 2],
				[s * a, -b, (u * d) / 2],
			);
			four(
				[-a, (s * h) / 2, u * c],
				[a, (s * h) / 2, u * c],
				[a, s * b, (u * d) / 2],
				[-a, s * b, (u * d) / 2],
			);
			for (const v of [-1, 1])
				put(
					[(s * w) / 2, u * b, v * c],
					[s * a, (u * h) / 2, v * c],
					[s * a, u * b, (v * d) / 2],
				);
		}
	}
	const shape = new T.BufferGeometry();
	shape.setAttribute("position", new T.Float32BufferAttribute(position, 3));
	shape.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
	shape.computeVertexNormals();
	return seeded(shape, seed);
}
/** 形と材質を、まとめて片づける。 */
export function discard(root: T.Object3D) {
	root.traverse((o) => {
		if (!(o instanceof T.Mesh)) return;
		o.geometry.dispose();
		for (const m of [o.material].flat() as T.MeshStandardMaterial[]) {
			m.map?.dispose();
			m.dispose();
		}
	});
}
