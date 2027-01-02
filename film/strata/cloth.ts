/** 机に重ねた布。両はしから押すと、まん中がしわになって盛り上がる。布の長さは、変わらない。 */
import * as T from "three";
import { TOP } from "../song/desk";
import { ball, mesh, plain, skinned, type V3 } from "./kit";
import { dab, seat, shellShape } from "./shell";
import { mix } from "../ease";

const [LONG, DEEP, THICK, MANY] = [0.92, 0.4, 0.013, 180];
/** しわになる所の、半分の幅。 */
const FOLD = 0.25;
/** 下から。灰は海の底の石、その上に陸の層。 */
const layers = ["#8b908e", "#a0705a", "#8a835c", "#b99a72"] as const;
const bump = (x: number) =>
	Math.abs(x) < FOLD ? Math.cos((Math.PI * x) / FOLD / 2) ** 2 : 0;
/** `press` 0 で平ら、1 で押しきった形。布の上の場所 s から、机の上の点と、面の向き。 */
function curve(press: number) {
	const span = LONG * (1 - 0.17 * press);
	const walk = (high: number) => {
		const line: { s: number; x: number; y: number }[] = [];
		let s = 0;
		for (let i = 0; i <= MANY * 2; i++) {
			const x = mix(-span / 2, span / 2, i / MANY / 2);
			const y = high * bump(x);
			const before = line.at(-1);
			if (before) s += Math.hypot(x - before.x, y - before.y);
			line.push({ s, x, y });
		}
		return { line, long: s };
	};
	let [low, high] = [0, 0.6];
	for (let i = 0; i < 26; i++) {
		const m = (low + high) / 2;
		if (walk(m).long < LONG) low = m;
		else high = m;
	}
	const { line } = walk((low + high) / 2);
	return (u: number) => {
		const s = u * LONG;
		const i = Math.min(
			line.length - 2,
			Math.max(
				0,
				line.findLastIndex((it) => it.s <= s),
			),
		);
		const [a, b] = [line[i]!, line[i + 1]!];
		const k = Math.min(1, Math.max(0, (s - a.s) / (b.s - a.s)));
		const [dx, dy] = [b.x - a.x, b.y - a.y];
		const long = Math.hypot(dx, dy);
		return {
			x: mix(a.x, b.x, k),
			y: mix(a.y, b.y, k),
			up: [-dy / long, dx / long] as const,
		};
	};
}
/** `pebble` は、貝のかわりに、上へ小石を一つのせる。`limp` は、布のへりのゆれ。`trim` は、色の足し書き。 */
export function cloth({
	colours = layers as readonly string[],
	pebble = false,
	limp = 0,
	trim = "",
} = {}) {
	const root = new T.Group();
	const index: number[] = [];
	// 一枚は、手前の切り口と、上の面と、両はし。
	for (let i = 0; i < MANY; i++) {
		const k = i * 4;
		index.push(k, k + 4, k + 1, k + 1, k + 4, k + 5);
		index.push(k + 2, k + 6, k + 3, k + 3, k + 6, k + 7);
	}
	const sheets = colours.map((color) => {
		const shape = new T.BufferGeometry();
		shape.setAttribute(
			"position",
			new T.BufferAttribute(new Float32Array((MANY + 1) * 12), 3),
		);
		shape.setIndex(index);
		const it = mesh(
			shape,
			skinned({
				color,
				own: true,
				roughness: 1,
				bump: 0.0012,
				side: T.DoubleSide,
				paint: `float a=sin(p.x*1700.)*sin(p.z*1700.+p.y*1700.);float g=f3(p*26.);float w=1.-smoothstep(.0004,.0016,length(fwidth(p)));c*=.86+.24*g;c*=1.+.1*a*w;${trim}b=a*w;`,
			}),
		);
		it.frustumCulled = false;
		root.add(it);
		return it;
	});
	const spiral = mesh(
		shellShape(["#d8cdb2", "#9c8f77", "#4d463b"]),
		plain("#ffffff", 0.75, { vertexColors: true, side: T.DoubleSide }),
	);
	seat(spiral);
	const shell = new T.Group();
	shell.add(spiral);
	shell.rotation.y = 0.6;
	shell.scale.setScalar(0.034);
	const ring = dab(0.027, 0.1);
	const stone = mesh(ball(0.021), plain("#e4e0d4", 0.6));
	stone.scale.set(1.2, 0.72, 1);
	shell.visible = ring.visible = !pebble;
	stone.visible = pebble;
	root.add(shell, ring, stone);
	root.position.set(0, TOP + 0.001, -0.3);
	let last = -1;
	return {
		root,
		/** 押した分だけ、布をたわめる。両はしの x と、貝の場所を返す。 */
		press(u: number): { half: number; shell: V3 } {
			const at = curve(u);
			if (u !== last)
				for (const [k, it] of sheets.entries()) {
					const spots = it.geometry.getAttribute("position");
					for (let i = 0; i <= MANY; i++) {
						const { x, y, up } = at(i / MANY);
						const [a, b] = [k * THICK, (k + 1) * THICK];
						const [low, top] = [a, b].map((d) => [
							x + up[0] * d,
							y + up[1] * d,
						]) as [number[], number[]];
						const z = DEEP / 2 + limp * Math.sin(i * 0.19 + k * 2.1);
						const sag = limp * 0.45 * Math.sin(i * 0.12 + k);
						spots.setXYZ(i * 4, low[0]!, low[1]! + sag * Math.min(1, k), z);
						spots.setXYZ(i * 4 + 1, top[0]!, top[1]! + sag, z);
						spots.setXYZ(i * 4 + 2, top[0]!, top[1]! + sag, z);
						spots.setXYZ(i * 4 + 3, top[0]!, top[1]! + sag, -z);
					}
					spots.needsUpdate = true;
					it.geometry.computeVertexNormals();
				}
			last = u;
			const mid = at(0.5);
			const [x, y] = [mid.x, mid.y + 0.012];
			shell.position.set(x, y + 0.004, DEEP / 2 + 0.006);
			ring.position.set(x, y + 0.004, DEEP / 2 + 0.014);
			stone.position.set(
				x,
				mid.y + colours.length * THICK + 0.013,
				DEEP * 0.22,
			);
			return {
				half: -at(0).x,
				shell: [x, root.position.y + y, root.position.z + DEEP / 2],
			};
		},
	};
}
