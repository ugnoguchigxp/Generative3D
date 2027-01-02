/** 餌入れと、穴が2つあいた仕切りのある水槽。同じ水と石と水草で、川の中にも変わる。 */
import * as T from "three";
const { PI, sin, cos } = Math;
const ink = (color: string) =>
	new T.MeshStandardMaterial({ color, roughness: 0.52 });
/** 穴の中心は x = ±gate、高さ0。仕切りは z = 0、水の底は y = -1.36。 */
export const gate = 2.48;
export type TankLook = {
	seed?: number;
	/** 左と右の穴のふちの色。 */
	rims?: readonly [string, string];
};
/** 水面から落ちる影。(x, z) が中心で、depth は0〜1。大きな魚が近づくときに使う。 */
export type Shade = { x: number; z: number; depth: number };
export function tank({
	seed = 714,
	rims: hues = ["#318bd2", "#df604b"],
}: TankLook = {}) {
	const scene = new T.Scene();
	scene.background = new T.Color("#266678");
	const haze = new T.FogExp2("#3a8f96", 0.042);
	scene.fog = haze;
	const sun = new T.DirectionalLight(0xfff5dc, 2.43);
	sun.position.set(4, 6, 2);
	const rim = new T.DirectionalLight(0x9bf0ff, 2.9);
	rim.position.set(-3, 4, -3);
	scene.add(sun, rim, new T.HemisphereLight(0xc2edff, 0x788883, 1.54));
	let roll = seed;
	const rnd = () =>
		(roll = (Math.imul(1664525, roll) + 1013904223) >>> 0) / 4294967296;
	const shadow = new T.Vector3();
	const water = new T.ShaderMaterial({
		side: T.DoubleSide,
		uniforms: {
			t: { value: 0 },
			river: { value: 0 },
			shadow: { value: shadow },
		},
		vertexShader: `varying vec3 p;
 void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
		fragmentShader: `varying vec3 p;
 uniform float t,river;
 uniform vec3 shadow;
 void main(){
 vec2 st=p.xz+p.y*vec2(.1,.82);
 vec2 a=st*2.+.35*sin(st.yx*4.+t*.72)+.21*cos(st*3.2+t*.53);
 float line=abs(sin(a.x+.55*t)+cos(a.y-.31*t)+sin(a.x+a.y+.7*t)*.49);
 float light=pow(1.-min(1.,line*.92),6.)*.56+.45+.15*sin(st.y+st.x+t*.4);
 float sun=exp(-.048*dot(st-vec2(-2.,-2.),st-vec2(-2.,-2.)));
 float depth=clamp(.7*sun+.06*p.y+.25+.06*sin(p.x*3.+p.y+t*.26),.03,1.);
 vec3 low=mix(vec3(.004,.035,.06),vec3(.012,.051,.046),river);
 vec3 high=mix(vec3(.10,.53,.56),vec3(.29,.48,.26),river);
 vec3 col=mix(low,high,depth*(light+.24));
 if(shadow.z>0. && abs(p.y+1.36)<.01){
 vec2 d=(p.xz-shadow.xy)+.06*sin(st*2.+t);
 float shade=1.-smoothstep(.36,1.65,length(d*vec2(.43,1.42)));
 col*=1.-.83*shadow.z*shade;
 }
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`,
	});
	for (const [x, y, z, rx, ry] of [
		[0, -1.36, 0, -PI / 2, 0],
		[0, 0, -8, 0, 0],
		[0, 0, 15, 0, PI],
		[11, 0, 0, 0, -PI / 2],
		[-11, 0, 0, 0, PI / 2],
	] as const) {
		const plane = new T.Mesh(new T.PlaneGeometry(45, 45), water);
		plane.position.set(x, y, z);
		plane.rotation.set(rx, ry, 0);
		scene.add(plane);
	}
	const river = new T.Group();
	scene.add(river);
	const stone = new T.IcosahedronGeometry(1, 1);
	const gravel = ["#54736a", "#7d8677", "#455b57", "#949073", "#627373"].map(
		ink,
	);
	const blades = ["#478a64", "#91ac6c", "#346a59", "#539882"].map(ink);
	for (let j = 0; j < 125; j++) {
		const rock = new T.Mesh(stone, gravel[j % 5]);
		const x = rnd() * 18 - 9,
			z = rnd() * 13 - 7;
		const r = 0.03 + rnd() ** 3 * 0.49;
		rock.position.set(x, -1.35, z);
		rock.scale.set(r * 1.7, r * 0.87, r);
		rock.rotation.y = rnd() * 6.28;
		(Math.abs(x) < 5 && Math.abs(z) < 3.5 ? river : scene).add(rock);
	}
	const boulder = new T.Mesh(stone, gravel[2]);
	boulder.scale.set(1.45, 1.27, 1.1);
	boulder.position.set(-1.55, -0.51, 0.6);
	river.add(boulder);
	const plants: T.Group[] = [];
	for (let j = 0; j < 38; j++) {
		const plant = new T.Group();
		plants.push(plant);
		const x = (j % 2 ? 1 : -1) * (j < 24 ? 5.1 + rnd() * 2 : rnd() * 6),
			z = j >= 24 ? -4.5 - rnd() * 2 : 7 * rnd() - 3;
		// 左の穴の手前は、張り出した葉が魚を隠さないように空ける。
		plant.position.set(x < -4.6 && z > 0 ? x - 1.74 : x, -1.37, z);
		for (let k = 0; k < 5; k++) {
			const blade = new T.Mesh(
				new T.SphereGeometry(1, 7, 8),
				blades[(j + k) % 4],
			);
			const h = 0.26 + rnd() ** 2 * 1.37;
			blade.scale.set(0.055 + h * 0.09, h, 0.045);
			blade.rotation.set(0.38 - rnd() * 0.76, rnd() * 1.9, (k - 2) * 0.32);
			blade.position.set(-h * sin(blade.rotation.z), h * 0.74, rnd() * 0.37);
			plant.add(blade);
		}
		scene.add(plant);
	}
	const panel = new T.Group();
	scene.add(panel);
	const outline = new T.Shape();
	outline.moveTo(-5, -1.36);
	outline.lineTo(5, -1.36);
	outline.lineTo(5, 1.24);
	outline.lineTo(-5, 1.24);
	outline.closePath();
	for (const x of [-gate, gate]) {
		const hole = new T.Path();
		hole.absarc(x, 0, 0.72, 0, 2 * PI, true);
		outline.holes.push(hole);
	}
	const glass = new T.MeshStandardMaterial({
		color: "#c6edee",
		side: T.DoubleSide,
		transparent: true,
		opacity: 0.25,
		roughness: 0.14,
		depthWrite: false,
	});
	const screen = new T.Mesh(
		new T.ExtrudeGeometry(outline, {
			depth: 0.073,
			bevelEnabled: false,
			curveSegments: 40,
		}),
		glass,
	);
	panel.add(screen);
	for (const y of [-1.34, 1.22]) {
		const edge = new T.Mesh(new T.BoxGeometry(10, 0.047, 0.12), ink("#afdfdd"));
		edge.position.y = y;
		panel.add(edge);
	}
	const rims = [-gate, gate].map((x, i) => {
		const ring = new T.Mesh(
			new T.TorusGeometry(0.736, 0.085, 16, 64),
			ink(hues[i]!),
		);
		ring.position.set(x, 0, 0.036);
		panel.add(ring);
		return ring;
	});
	const door = new T.Mesh(
		new T.CylinderGeometry(0.709, 0.709, 0.049, 48),
		ink("#d2ddd6"),
	);
	door.rotation.x = PI / 2;
	door.position.set(-gate, 0, -0.056);
	panel.add(door);
	const dish = new T.Group();
	scene.add(dish);
	const lip = new T.Mesh(
		new T.TorusGeometry(0.48, 0.066, 12, 40),
		ink("#f5d092"),
	);
	lip.rotation.x = PI / 2;
	dish.add(lip);
	const tray = new T.Mesh(
		new T.CylinderGeometry(0.48, 0.355, 0.19, 36),
		ink("#f4eaca"),
	);
	tray.position.y = -0.101;
	dish.add(tray);
	const food = ink("#b45a21");
	for (let k = 0; k < 18; k++) {
		const crumb = new T.Mesh(stone, food);
		crumb.scale.setScalar(0.051 + rnd() * 0.037);
		const r = rnd() * 0.375;
		crumb.position.set(r * cos(k * 4), 0.04 + rnd() * 0.066, r * sin(k * 4));
		dish.add(crumb);
	}
	const specks = new T.BufferGeometry(),
		initial = Array.from(
			{ length: 580 },
			() => [rnd() * 16 - 8, rnd() * 5, rnd() * 12 - 6] as const,
		);
	const coords = new T.Float32BufferAttribute(
		new Float32Array(initial.length * 3),
		3,
	);
	specks.setAttribute("position", coords);
	const motes = new T.Points(
		specks,
		new T.PointsMaterial({
			color: "#f3ffd8",
			size: 0.022,
			transparent: true,
			opacity: 0.5,
			depthWrite: false,
		}),
	);
	scene.add(motes);
	/** その秒の水、水草、漂う粒にする。`river` では仕切りと餌入れを隠し、石を増やす。 */
	function set(t: number, place: "tank" | "river" = "tank", shade?: Shade) {
		const wild = place === "river",
			depth = shade?.depth ?? 0;
		for (const [i, p] of plants.entries())
			p.rotation.z = 0.06 * sin(t * 1.34 + i * 4.4);
		for (const [i, [x, y, z]] of initial.entries())
			coords.setXYZ(
				i,
				x + 0.18 * sin(i + t * 0.77),
				((y + t * (0.041 + 0.023 * (i % 4))) % 5) - 1.4,
				z,
			);
		coords.needsUpdate = true;
		panel.visible = dish.visible = !wild;
		river.visible = wild;
		water.uniforms.t!.value = t;
		water.uniforms.river!.value = Number(wild);
		shadow.set(shade?.x ?? 0, shade?.z ?? 0, depth);
		sun.intensity = 2.43 - 1.45 * depth;
		rim.intensity = 2.9 + 1.7 * depth;
		haze.density = wild ? 0.078 : 0.029;
		haze.color
			.set(wild ? "#60897a" : "#428f98")
			.lerp(new T.Color("#164044"), depth * 0.9);
	}
	/** 場面に足した魚も、一緒に片づける。 */
	function dispose() {
		const materials = new Set<T.Material>(),
			geometries = new Set<T.BufferGeometry>();
		scene.traverse((o) => {
			if (o instanceof T.Mesh || o instanceof T.Points) {
				geometries.add(o.geometry);
				materials.add(o.material);
			}
		});
		for (const g of geometries) g.dispose();
		for (const m of materials) {
			if (m instanceof T.MeshStandardMaterial) m.map?.dispose();
			m.dispose();
		}
	}
	return { scene, boulder, panel, glass, rims, door, dish, set, dispose };
}

/** 群れの `k` 匹目（0〜7）が、手前から穴 `via` を抜けて餌 `to` へ泳ぐ道の、`u`（0〜1）の所。
 * 穴の前後は仕切りと直角に進む。`back` は、向こう側から手前へ戻る道。 */
export function passage(
	from: number,
	via: number,
	to: number,
	k: number,
	u: number,
	back = false,
) {
	const off = [0, -0.83, 0.81, -1.61, 1.66, 2.36, -2.31, 3.2][k]!;
	const a = from + off,
		b = to + off * 0.58,
		end = Math.max(0, Math.min(1, u));
	const path = new T.CatmullRomCurve3([
		new T.Vector3(a, 0, 1.53 + 0.52 * (k % 2) + 0.14 * Math.abs(off)),
		new T.Vector3(via * 0.57 + a * 0.43, 0, 1.17),
		new T.Vector3(via, 0, 0.67),
		new T.Vector3(via, 0, 0),
		new T.Vector3(via, 0, -0.67),
		new T.Vector3(via * 0.59 + b * 0.41, 0, -1.05),
		new T.Vector3(b, 0, -1.36 - 0.39 * (k % 2)),
	]);
	const at = path.getPoint(end),
		going = path.getTangent(end);
	if (back) {
		at.z *= -1;
		going.z *= -1;
	}
	return { at, angle: Math.atan2(-going.z, going.x) };
}
