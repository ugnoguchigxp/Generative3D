/** 紙を積んだ柱と、となりの十階建て。柱のてっぺんに、沈括の机。x は右、こちらが +z。 */
import * as T from "three";
import { chair, inkstone, lamp, sheet, table, TOP } from "./desk";
import {
	box,
	joined,
	mesh,
	painted,
	plain,
	rolls,
	sans,
	skinned,
	woven,
} from "../strata/kit";
import { airs, setOf } from "../strata/set";
import { relic } from "../strata/shell";
import { mix } from "../ease";

/** 1枚 0.1 ミリ、950年で1枚。三億年なら、およそ 31.6 メートル。 */
export const HIGH = 31.8;
export const FLOOR = 3.2;
export const FLOORS = 10;
const [WIDE, DEEP] = [2.5, 2.5];
/** 十階建て。どの階にも、左の壁に札がある。 */
function block() {
	const root = new T.Group();
	const lit = new T.MeshStandardMaterial({
		color: "#d9c79c",
		emissive: "#d8b878",
		emissiveIntensity: 0.75,
	});
	const dark = new T.MeshStandardMaterial({
		color: "#39465a",
		roughness: 0.25,
	});
	const [BW, BD] = [7.4, 6];
	const body: T.BufferGeometry[] = [
		box(BW, FLOOR * FLOORS + 0.9, BD).translate(
			0,
			(FLOOR * FLOORS + 0.9) / 2,
			0,
		),
	];
	const frames: T.BufferGeometry[] = [];
	for (let f = 0; f < FLOORS; f++) {
		const y = f * FLOOR;
		frames.push(
			box(BW + 0.24, 0.16, BD + 0.24).translate(0, y + FLOOR - 0.02, 0),
		);
		for (let k = 0; k < 3; k++) {
			const x = -BW / 2 + 1.35 + k * 2.35;
			const it = new T.Mesh(
				new T.PlaneGeometry(1.6, 1.55),
				(f * 3 + k * 5) % 7 < 4 || f === FLOORS - 1 ? lit : dark,
			);
			it.position.set(x, y + 1.72, BD / 2 + 0.012);
			root.add(it);
			frames.push(
				box(1.74, 0.09, 0.12).translate(x, y + 0.9, BD / 2 + 0.04),
				box(1.74, 0.07, 0.1).translate(x, y + 2.53, BD / 2 + 0.04),
				box(0.05, 1.6, 0.08).translate(x, y + 1.72, BD / 2 + 0.03),
				box(0.07, 1.62, 0.1).translate(x - 0.84, y + 1.72, BD / 2 + 0.04),
				box(0.07, 1.62, 0.1).translate(x + 0.84, y + 1.72, BD / 2 + 0.04),
			);
		}
		const plate = new T.Mesh(
			new T.PlaneGeometry(1.5, 0.75),
			new T.MeshBasicMaterial({
				map: painted(300, 150, (c, w, h) => {
					c.clearRect(0, 0, w, h);
					c.font = `700 118px ${sans}`;
					c.textAlign = "center";
					c.textBaseline = "middle";
					c.fillStyle = "#f3e8cd";
					c.fillText(`${f + 1}階`, w / 2, h / 2 + 6);
				}),
				transparent: true,
			}),
		);
		// 紙の柱の側の壁に、階の札。
		plate.position.set(-BW / 2 - 0.02, y + 1.75, 1.5);
		plate.rotation.y = -Math.PI / 2;
		root.add(plate);
	}
	const wall = skinned({
		color: "#8a8d8c",
		bump: 0.006,
		paint: `float g=f3(p*1.2);float d=f3(p*12.);c*=.72+.3*g+.14*d;float s=smoothstep(.02,.0,abs(fract(p.y/1.6)-.5)*1.6);c*=1.-.25*s;b=d;`,
	});
	root.add(
		mesh(joined(body), wall),
		mesh(joined(frames), plain("#5d6264", 0.7)),
	);
	return root;
}
export function tower() {
	const place = setOf({
		...airs.night,
		low: "#2c3850",
		high: "#111a2b",
		from: [0.35, 0.62, 0.75],
		power: 1.25,
		soft: 0.95,
		below: "#54483c",
	});
	const { scene } = place;
	// 紙の柱。
	const paper = skinned({
		color: "#e6d8b4",
		emissive: "#8f774b",
		emissiveIntensity: 0.42,
		own: true,
		bump: 0.003,
		paint: `float w=length(fwidth(p.y));float a=n3(vec3(p.x*.7,p.y*90.,p.z*.7));float b2=n3(vec3(p.x*.4,p.y*11.,p.z*.4));float d=n3(vec3(p.x*.3,p.y*2.3,p.z*.3));c*=.66+.3*b2+.12*d+.16*(a-.5)*(1.-smoothstep(.004,.03,w));b=a*(1.-smoothstep(.002,.02,w));`,
	});
	const pile = mesh(box(WIDE, 1, DEEP).translate(0, 0.5, 0), paper);
	// 積み重ねの、わずかなずれ。
	const rnd = rolls(31);
	const slips = Array.from({ length: 108 }, (_, i) => {
		const it = mesh(
			box(WIDE + 0.03 + 0.05 * rnd(), 0.012, DEEP + 0.03 + 0.05 * rnd()),
			paper,
		);
		it.position.set(
			(rnd() - 0.5) * 0.05,
			(i + rnd()) * (HIGH / 108),
			(rnd() - 0.5) * 0.05,
		);
		it.rotation.y = (rnd() - 0.5) * 0.03;
		scene.add(it);
		return it;
	});
	scene.add(pile);
	const next = block();
	next.position.set(6.6, 0, -0.6);
	scene.add(next);
	scene.add(
		mesh(
			woven(2, 2, (u, v) => [mix(-60, 60, u), 0, mix(40, -90, v)]),
			skinned({
				color: "#5d605f",
				side: T.DoubleSide,
				paint: `float g=f3(p*.8);float d=f3(p*9.);c*=.62+.34*g+.2*d;`,
			}),
		),
	);
	// 遠くの町。
	const far = new T.InstancedMesh(
		new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
		skinned({
			color: "#2f394b",
			paint: `vec2 q=vec2((p.x+p.z)*.8,p.y*.62);float k=h3(vec3(floor(q),3.));vec2 f=fract(q);float w=step(.25,f.x)*step(f.x,.75)*step(.3,f.y)*step(f.y,.75)*step(.6,k);c=mix(c,vec3(.75,.62,.38),w*.7);`,
		}),
		90,
	);
	const m = new T.Matrix4();
	for (let i = 0; i < 90; i++) {
		const a = -0.15 - 2.85 * rnd();
		const r = 46 + 90 * rnd();
		m.makeScale(7 + 9 * rnd(), 6 + 22 * rnd() ** 2, 7 + 7 * rnd()).setPosition(
			Math.cos(a) * r,
			0,
			Math.sin(a) * r,
		);
		far.setMatrixAt(i, m);
	}
	scene.add(far);
	// てっぺんの机。
	const top = new T.Group();
	const desk = table();
	const own = chair();
	own.position.z = -0.72;
	const light = lamp();
	light.root.position.set(0.52, TOP, -0.12);
	const stone = inkstone();
	stone.root.position.set(-0.4, TOP, -0.04);
	const page = sheet();
	page.write(999);
	page.root.position.set(-0.03, TOP + 0.002, -0.14);
	page.root.rotation.y = Math.PI;
	const shell = relic(true);
	shell.position.set(0.16, TOP + 0.05, 0.16);
	top.add(desk, own, light.root, stone.root, page.root, shell);
	scene.add(top);
	// いちばん底の、青い水。
	const tank = mesh(
		box(3.6, 1.15, 1.9).translate(0, 0.6, 2.2),
		new T.MeshStandardMaterial({
			color: "#4d8494",
			transparent: true,
			opacity: 0.4,
			roughness: 0.12,
			depthWrite: false,
			emissive: "#1d4550",
			emissiveIntensity: 0.7,
		}),
	);
	tank.castShadow = false;
	tank.renderOrder = 3;
	scene.add(tank);
	return {
		...place,
		light,
		shell,
		/** 紙の高さ。机も、いっしょに上がる。 */
		rise(high: number, now: number) {
			pile.scale.y = Math.max(0.001, high);
			for (const it of slips) it.visible = it.position.y < high - 0.05;
			top.position.y = high;
			light.burn(now);
			tank.visible = high > 9;
		},
	};
}
