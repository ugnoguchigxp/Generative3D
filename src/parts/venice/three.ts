import {
	BackSide,
	CanvasTexture,
	Color,
	DoubleSide,
	Group,
	InstancedMesh,
	LOD,
	Matrix4,
	Mesh,
	MeshStandardMaterial,
	PlaneGeometry,
	ShaderMaterial,
	SphereGeometry,
	SRGBColorSpace,
	Vector3,
	Vector4,
	type Texture,
} from "three";
import {
	batches,
	type Venice,
	type DistrictPlan,
	type Span,
	type Place,
	type Model,
} from "../../algorithms/venice";
import { touringGondola } from "../../algorithms/venice/waterfront";
import { stuffs } from "../../algorithms/house/stuffs";
import { groundNoise } from "../climate/glsl";
import { builtGeometry } from "../grounds/shape";
import { landmarkMaterial } from "../landmarks/three";
import { fetchProps, distances, type PropShapes } from "../models/read";
const files = {
	well: new URL("./assets/venice_well.glb?no-inline", import.meta.url),
	pot: new URL("./assets/venice_pot.glb?no-inline", import.meta.url),
	lemon: new URL("./assets/venice_lemon.glb?no-inline", import.meta.url),
	orange: new URL("./assets/venice_orange.glb?no-inline", import.meta.url),
	apple: new URL("./assets/venice_apple.glb?no-inline", import.meta.url),
	bottle: new URL("./assets/venice_bottle.glb?no-inline", import.meta.url),
	goblet: new URL("./assets/venice_goblet.glb?no-inline", import.meta.url),
	lantern: new URL("./assets/venice_lantern.glb?no-inline", import.meta.url),
	capital: new URL("./assets/venice_capital.glb?no-inline", import.meta.url),
	ring: new URL("./assets/venice_ring.glb?no-inline", import.meta.url),
	basket: new URL("./assets/venice_basket.glb?no-inline", import.meta.url),
	jug: new URL("./assets/venice_jug.glb?no-inline", import.meta.url),
	rosette: new URL("./assets/venice_rosette.glb?no-inline", import.meta.url),
};
export const loadVeniceModels = () => fetchProps(files);

const noise =
	"float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}\n" +
	groundNoise;

export function aged(tide: number) {
	const mat = landmarkMaterial(),
		compile = mat.onBeforeCompile;
	mat.shadowSide = DoubleSide;
	mat.customProgramCacheKey = () => "venetian-wall";
	mat.onBeforeCompile = (s, r) => {
		compile.call(mat, s, r);
		s.uniforms.uTide = { value: tide };
		s.fragmentShader =
			"uniform float uTide;\n" +
			s.fragmentShader.replace(
				"float foot_",
				`
 // Restoring a block under the eye must not move the stains on its walls.
 vec3 stone_=vec3(vPlace.xy,mod(vPlace.z+44.,88.)-44.);
 vec2 face_=abs(vOut.y)>.66?stone_.xz:vec2(stone_.x+stone_.z,stone_.y);
 float dust_=fbm2(face_*2.64);
 float grain_=(noise2(face_*73.)-.5)*distinct(.041,px_);
 if(int(vStuff.x)==${stuffs.indexOf("cloth")}){
 float thread_=noise2(vGrain*vec2(197.,86.))-.5;
 skin_.colour=vTint*(.94+.14*dust_+.26*thread_*distinct(.021,px_));
 skin_.relief+=.0014*thread_;
 }else if(int(vStuff.x)==${stuffs.indexOf("lamp")}){
 skin_.own+=vec3(.74,.52,.27)*(1.-uNight);
 }else if(int(vStuff.x)==${stuffs.indexOf("plaster")}){
 float run_=noise2(face_*vec2(9.7,.81));
 float coarse_=fbm2(face_*.63);
 float worn_=.55*coarse_+.32*dust_+.13*run_+.082*grain_;
 float low_=1.-smoothstep(1.,3.7,vPlace.y);
 float loss_=smoothstep(.694,.736,worn_+.118*low_)*step(.078,vTint.r-vTint.b-.075);
 Block b_=coursed(face_,vec2(.252,.084),.011,px_);
 vec3 clay_=mix(vec3(.62,.342,.249)*(.81+.36*b_.own),vec3(.68,.605,.49),.72*b_.joint);
 skin_.colour=mix(skin_.colour,clay_,loss_)*(.835+.33*coarse_+.25*grain_-.19*low_*dust_);
 skin_.relief+=.008*dust_+.002*grain_-.014*loss_+.004*b_.inside*loss_;
 }else if(int(vStuff.x)==${stuffs.indexOf("paving")}){
 skin_.colour*=.8+.4*dust_+.128*grain_;
 skin_.relief+=.005*dust_+.001*grain_;
 }
 if(vPlace.y<1.3){
 float wet_=1.-smoothstep(.17,.73,vPlace.y-uTide+.32*(dust_-.5)+.095*grain_);
 skin_.colour*=mix(vec3(1.),vec3(.36,.59,.451),wet_);
 skin_.gloss+=.42*wet_;
 }
 float foot_`,
			);
	};
	return mat;
}
export function canal(
	t: Pick<Venice, "values" | "bridges">,
	reflection: { value: Texture | null },
) {
	const bridges = Array.from({ length: 8 }, () => new Vector4(999, 999, 1, 1));
	function shade(list: Span[]) {
		bridges.forEach((v, i) => {
			const b = list[i];
			if (!b) {
				v.set(999, 999, 1, 1);
				return;
			}
			const short = 2 / b.width,
				long = 1 / (b.half + 1);
			v.set(b.x, b.z, b.across ? long : short, b.across ? short : long);
		});
	}
	shade(t.bridges);
	const clock = { value: 0 },
		night = { value: 0 };
	const mat = new ShaderMaterial({
		uniforms: { clock, night, mirror: reflection, bridges: { value: bridges } },
		vertexShader: `varying vec3 p; varying vec4 clip;
 void main(){p=(modelMatrix*vec4(position,1.)).xyz;
 gl_Position=clip=projectionMatrix*viewMatrix*vec4(p,1.);}`,
		fragmentShader: `varying vec3 p;varying vec4 clip;
 uniform sampler2D mirror; uniform float clock,night; uniform vec4 bridges[8];
 ${noise}
 vec4 waves(vec2 at,vec3 eye){
 vec2 across=normalize(vec2(eye.z+.0001,-eye.x));
 vec2 q=vec2(dot(at,across),dot(at,eye.xz));
 float a=noise2(at*1.84+clock*vec2(.28,-.54));
 float b=noise2(q*vec2(2.8,14.)+1.42*a+clock*vec2(.44,1.3));
 float c=noise2(q*vec2(7.,42.)+clock*vec2(-.52,2.2));
 return vec4(a,b,c,fbm2(at*.67));
 }
 void main(){
 vec2 uv=clip.xy/clip.w*.5+.5;
 vec3 eye=normalize(cameraPosition-p);
 vec2 at=vec2(p.x,mod(p.z+44.,88.)-44.);
 vec4 ripple=waves(at,eye);
 if(abs(at.y)>38.)ripple=mix(ripple,waves(at-vec2(0.,sign(at.y)*88.),eye),.5*smoothstep(38.,44.,abs(at.y)));
 float a=ripple.x,b=ripple.y,c=ripple.z;
 float slope=(b-.5)+.52*(a-.5)+.39*(c-.5);
 vec2 shift=vec2(.009*(a+c-1.),.064*slope)*(1.2-.73*eye.y);
 vec2 sampleAt=clamp(vec2(uv.x,1.-uv.y)+shift,.002,.998);
 vec3 reflected=texture2D(mirror,sampleAt).rgb;
 float shade=1.;
 for(int i=0;i<8;i++){
 vec2 d=abs((p.xz-bridges[i].xy)*bridges[i].zw);
 shade=min(shade,smoothstep(.67,1.86,max(d.x,d.y)));
 }
 vec3 lagoon=mix(vec3(.024,.105,.096),vec3(.11,.289,.254),ripple.w);
 lagoon*=mix(.14,1.,shade)*(1.-.91*night)*(.85+.36*a+.21*slope);
 float fresnel=.225+.56*pow(1.-clamp(eye.y,0.,1.),2.);
 vec3 colour=mix(lagoon,reflected,clamp(fresnel+.26*slope,.12,.94));
 colour+=vec3(.39,.52,.56)*smoothstep(.52,.78,slope)*shade*(1.-.91*night);
 gl_FragColor=vec4(colour,1.);
 #include <colorspace_fragment>
 }`,
	});
	const water = new Mesh(new PlaneGeometry(470, 470), mat);
	water.rotation.x = -Math.PI / 2;
	water.position.y = t.values.tide;
	return { water, clock, night, shade };
}
export function veniceSky(sun: Vector3) {
	const low = new Color(),
		high = new Color(),
		glow = new Color();
	const sky = new Mesh(
		new SphereGeometry(390, 32, 18),
		new ShaderMaterial({
			side: BackSide,
			depthWrite: false,
			uniforms: {
				sun: { value: sun },
				low: { value: low },
				high: { value: high },
				glow: { value: glow },
			},
			vertexShader:
				"varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
			fragmentShader: `varying vec3 ray; uniform vec3 sun,low,high,glow;
 ${noise}
 void main(){
 vec3 d=normalize(ray);
 float facing=max(0.,dot(d,normalize(sun)));
 vec3 c=mix(low,high,smoothstep(.02,.78,d.y));
 vec2 q=d.xz/max(.07,d.y);
 float cloud=smoothstep(.49,.78,fbm2(q*vec2(1.5,3.2)))*smoothstep(.0,.12,d.y);
 c=mix(c,low*1.35,cloud*.81)+glow*(.46*pow(facing,7.)+.63*pow(facing,65.)+1.5*smoothstep(.99965,.99996,facing));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
		}),
	);
	return { sky, high, low, glow };
}
export function goods(items: Place[], stock: PropShapes<Model>) {
	const props = new Group();
	const glaze = new MeshStandardMaterial({
		roughness: 0.22,
		metalness: 0.22,
		side: DoubleSide,
	});
	const plain = new MeshStandardMaterial({ roughness: 0.84, side: DoubleSide });
	glaze.customProgramCacheKey = () => "venice-glaze";
	plain.customProgramCacheKey = () => "venice-ware";
	for (const mat of [glaze, plain])
		mat.onBeforeCompile = (s) => {
			const attrs = "varying vec3 paint;\n";
			s.vertexShader =
				attrs +
				"attribute vec4 aPaint;\n" +
				s.vertexShader.replace(
					"#include <begin_vertex>",
					"#include <begin_vertex>\npaint=aPaint.rgb;",
				);
			s.fragmentShader =
				attrs +
				s.fragmentShader.replace(
					"#include <color_fragment>",
					`vec3 pigment=paint;
 ${
		mat === glaze
			? `float tone=fract(sin(dot(floor(paint*12.),vec3(54.,2.,17.)))*127.);
 float glassLight=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),2.);
 pigment+=vec3(.21,.244,.25)*glassLight*(.72+.28*tone);`
			: ""
 }
 diffuseColor.rgb=sRGBTransferEOTF(vec4(pigment,1.)).rgb;
 #include <color_fragment>`,
				);
		};
	for (const group of Map.groupBy(
		items,
		(o) => o.name + Math.floor(o.at[0] / 16) + "/" + Math.floor(o.at[2] / 16),
	).values()) {
		const a = group[0]!,
			lod = new LOD();
		lod.position.set(...a.at);
		const mat = ["goblet", "bottle", "jug", "ring"].includes(a.name)
			? glaze
			: plain;
		for (const [j, d] of distances.entries()) {
			const mesh = new InstancedMesh(stock[a.name][d], mat, group.length);
			mesh.castShadow = mesh.receiveShadow = true;
			group.forEach(({ turn, scale, at }, i) =>
				mesh.setMatrixAt(
					i,
					new Matrix4()
						.makeRotationY(turn)
						.scale(new Vector3(scale, scale, scale))
						.setPosition(new Vector3(...at).sub(lod.position)),
				),
			);
			group.forEach(({ at }, i) => {
				const n = Math.abs(Math.floor(at[0] * 35 + at[1] * 87 + at[2] * 27));
				if (a.name === "bottle" || a.name === "goblet")
					mesh.setColorAt(
						i,
						new Color().fromArray(
							(
								[
									[1, 1, 1],
									[1.53, 0.64, 1.25],
									[0.88, 1.27, 0.57],
									[0.55, 0.75, 1.47],
								] as const
							)[n % 4]!,
						),
					);
				else if (a.name === "jug")
					mesh.setColorAt(
						i,
						new Color().fromArray(
							(
								[
									[1, 1, 1],
									[0.69, 1.35, 2.15],
									[1.12, 1.6, 1.14],
								] as const
							)[n % 3]!,
						),
					);
				else if (a.name === "orange" || a.name === "apple")
					mesh.setColorAt(
						i,
						new Color().setRGB(
							0.9 + (n % 5) * 0.065,
							0.72 + (n % 8) * 0.109,
							0.91,
						),
					);
			});
			lod.addLevel(mesh, [0, 14, 33][j]!, 0.05);
		}
		props.add(lod);
	}
	return {
		props,
		dispose() {
			props.traverse((m) => {
				if (m instanceof InstancedMesh) m.dispose();
			});
			glaze.dispose();
			plain.dispose();
		},
	};
}
function sign(
	title: string,
	x: number,
	y: number,
	z: number,
	turn: number,
	w: number,
	shop: boolean,
	card = false,
) {
	const canvas = document.createElement("canvas");
	canvas.width = 768;
	canvas.height = card ? 289 : 96;
	const c = canvas.getContext("2d")!;
	c.fillStyle = shop ? "#40332a" : "#ebe1bf";
	c.fillRect(0, 0, canvas.width, canvas.height);
	c.strokeStyle = c.fillStyle = shop ? "#e5c58b" : "#302c23";
	c.lineWidth = 4;
	c.strokeRect(7, 6, 754, canvas.height - 12);
	c.font = card ? "italic bold 153px Georgia,serif" : "bold 58px Georgia,serif";
	c.textAlign = "center";
	c.fillText(title, 384, card ? 198 : 68, 720);
	const map = new CanvasTexture(canvas);
	map.colorSpace = SRGBColorSpace;
	const m = new Mesh(
		new PlaneGeometry(w, (w * canvas.height) / 768),
		new MeshStandardMaterial({
			map,
			emissiveMap: map,
			emissive: card ? 0x95846a : 0x373027,
		}),
	);
	m.position.set(x, y, z);
	m.rotation.y = turn;
	m.receiveShadow = true;
	return m;
}
export function shopSigns(t: DistrictPlan) {
	const signs: ReturnType<typeof sign>[] = [];
	for (const a of t.lots) {
		if (a.use !== "fruit" && a.use !== "glass") continue;
		const fruit = a.use === "fruit";
		const h = Math.cos(a.turn),
			s = Math.sin(a.turn);
		const [x, z] =
			a.turn === Math.PI
				? [(a.x0 + a.x1) / 2, a.z0]
				: [a.x0, (a.z0 + a.z1) / 2];
		function put(
			text: string,
			u: number,
			y: number,
			v: number,
			w: number,
			card: boolean,
		) {
			signs.push(
				sign(
					text,
					x + h * u + s * v,
					y,
					z - s * u + h * v,
					a.turn,
					w,
					!card,
					card,
				),
			);
		}
		put(fruit ? "F R U T T A" : "V E T R I", -0.69, 4.32, 0.06, 3.28, false);
		const labels = fruit
			? ["Arance", "Mele", "Limoni", "Mele", "Arance"]
			: ["Coppe", "Fiale", "Calici", "Vetri", "Coppe"];
		labels.forEach((label, i) =>
			put(label, -2.3 + i * 0.8, 1.72, 0.549, 0.34, true),
		);
	}
	return signs;
}
export function createVenice(
	t: Venice,
	stock: PropShapes<Model>,
	reflection: { value: Texture | null },
) {
	const group = new Group(),
		wall = aged(t.values.tide),
		{ water, clock, night } = canal(t, reflection);
	const items: Place[] = [],
		lights: Vector3[] = [];
	for (const b of batches(t)) {
		const geometry = builtGeometry([
			{ shape: b.shape, x: 0, y: 0, z: 0, turn: 0 },
		]);
		const m = new Mesh(geometry, wall);
		m.castShadow = m.receiveShadow = true;
		group.add(m);
		items.push(...b.props);
		for (const at of b.lights) lights.push(new Vector3(...at));
	}
	const boat = new Mesh(
		builtGeometry([{ shape: touringGondola(), x: 0, y: 0, z: 0, turn: 0 }]),
		wall,
	);
	boat.receiveShadow = true;
	boat.visible = false;
	group.add(boat);
	const ware = goods(items, stock);
	const signs = [
		...shopSigns(t),
		sign("CALLE DEL POZZO", -t.r - 12.04, 4.45, 0, -Math.PI / 2, 2.47, false),
	];
	group.add(ware.props, water, ...signs);
	return {
		group,
		water,
		lights,
		boat,
		props: ware.props,
		clock,
		night(share: number) {
			wall.night(share);
			night.value = share;
		},
		dispose() {
			ware.dispose();
			ware.props.removeFromParent();
			for (const s of signs) {
				s.material.map?.dispose();
				s.material.dispose();
			}
			group.traverse((m) => {
				if (m instanceof Mesh) m.geometry.dispose();
			});
			wall.dispose();
			water.material.dispose();
		},
	};
}
