/** 今の平野と、深く掘る細い管。切り口は z=0。下のはしに、湖や沼の土。 */
import * as T from "three";
import { bushSet, fields } from "./cliff";
import {
	bar,
	box,
	joined,
	mesh,
	plain,
	rolls,
	rough,
	skinned,
	soft,
	tinted,
	type V3,
	wooden,
	woven,
} from "./kit";
import { airs, setOf } from "./set";
import { mix } from "../ease";

/** 川の泥と砂が、湖や沼の土に変わる深さ。画では縮めてある。 */
export const LAKE = -30;
export const END = -34;
const layers = /* glsl */ `
vec3 mudAt(float y,vec3 q){float l=n3(vec3(q.x*.05,y*.9,1.))*.55+n3(vec3(q.x*.1,y*3.1,4.))*.45;
 vec3 a=mix(vec3(.44,.315,.145),vec3(.64,.51,.30),l);a=mix(a,vec3(.68,.60,.43),smoothstep(.6,.68,n3(vec3(q.x*.03,y*1.7,9.))));return a;}
vec3 lakeAt(float y,vec3 q){float l=n3(vec3(q.x*.05,y*2.6,2.));return mix(vec3(.15,.17,.135),vec3(.265,.28,.205),l);}`;
const layered = (from: string, more = "") => {
	const it = skinned({
		color: "#ffffff",
		bump: 0.01,
		side: T.DoubleSide,
		own: true,
		paint: `float y=${from};vec3 q=p;float g=f3(p*5.);c=mix(lakeAt(y,q),mudAt(y,q),smoothstep(${(LAKE - 0.12).toFixed(2)},${(LAKE + 0.12).toFixed(2)},y+.3*(n3(p*.6)-.5)))*(.86+.24*g);${more}b=g;`,
	});
	const before = it.onBeforeCompile;
	it.onBeforeCompile = (shader, renderer) => {
		before.call(it, shader, renderer);
		shader.fragmentShader = shader.fragmentShader.replace(
			"float bumped=0.;",
			`float bumped=0.;${layers}`,
		);
	};
	it.customProgramCacheKey = () => `drill${from}${more}`;
	return it;
};
export function drill() {
	const place = setOf({ ...airs.day, fog: 0.0016 });
	const { scene } = place;
	const land = mesh(
		woven(120, 60, (u, v) => [
			mix(-420, 420, u),
			0.05 * (rough(u * 80, v * 60) - 0.5),
			-900 * v ** 1.6,
		]),
		fields(),
	);
	const cut = mesh(
		new T.PlaneGeometry(120, 60).translate(0, -30, 0),
		layered("p.y"),
	);
	cut.castShadow = false;
	scene.add(land, cut);
	// 遠い西の山なみ。
	const far = woven(120, 10, (u, v) => {
		const z = mix(-60, -900, u);
		return [
			-330 - 26 * rough(z * 0.02, v * 3),
			62 * v * (0.6 + 0.7 * rough(z * 0.012, 2)),
			z,
		];
	});
	scene.add(
		new T.Mesh(
			far,
			skinned({
				color: "#7d8586",
				side: T.DoubleSide,
				paint: `c*=.8+.3*f3(p*.05);`,
			}),
		),
	);
	const rnd = rolls(5);
	scene.add(
		bushSet(
			Array.from({ length: 70 }, () => ({
				at: [(rnd() - 0.5) * 340, 1.6, -26 - 260 * rnd()] as const,
				size: 2 + 1.6 * rnd(),
			})),
		),
	);
	const iron = plain("#7b858a", 0.4, { metalness: 0.55 });
	const paint = plain("#a9894a", 0.6);
	const at: V3 = [0, 0, -0.5];
	scene.add(
		mesh(
			joined([
				bar([-1.7, 0, -2.2], [0, 6.4, -0.5], 0.055),
				bar([1.7, 0, -2.2], [0, 6.4, -0.5], 0.055),
				bar([0, 0, 0.9 - 1], [0, 6.4, -0.5], 0.05),
				bar([-0.85, 3.2, -1.35], [0.85, 3.2, -1.35], 0.035),
			]),
			paint,
		),
		mesh(
			joined([
				box(1.5, 0.75, 0.9).translate(1.55, 0.55, -1.3),
				box(0.5, 0.35, 0.5).translate(1.35, 1.08, -1.3),
			]),
			plain("#66757c", 0.6),
		),
	);
	const pipe = mesh(bar([0, -60, 0], [0, 5.2, 0], 0.045), iron);
	const head = mesh(joined([box(0.34, 0.4, 0.34)]), paint);
	const tip = mesh(new T.CylinderGeometry(0.075, 0.05, 0.4, 16), iron);
	scene.add(pipe, head, tip);
	// 抜き取った土。左が浅く、右のはしがいちばん深い。
	const core = new T.Group();
	const LONG = 2.3;
	const soil = mesh(
		new T.CylinderGeometry(0.052, 0.052, LONG, 32, 60).rotateZ(Math.PI / 2),
		layered(
			`mix(-.5,${END.toFixed(1)},(p.x+${(LONG / 2).toFixed(2)})/${LONG.toFixed(2)})`,
		),
	);
	const tray = mesh(
		joined([
			tinted(
				new T.CylinderGeometry(0.06, 0.06, LONG + 0.06, 32, 1, true, 0, Math.PI)
					.rotateZ(Math.PI / 2)
					.rotateX(Math.PI / 2 + Math.PI),
				"#8c9599",
			),
			tinted(
				new T.CylinderGeometry(
					0.064,
					0.064,
					LONG + 0.06,
					32,
					1,
					true,
					0,
					Math.PI,
				)
					.rotateZ(Math.PI / 2)
					.rotateX(Math.PI / 2 + Math.PI),
				"#7b858a",
			),
		]),
		plain("#ffffff", 0.45, { vertexColors: true, side: T.DoubleSide }),
	);
	core.add(
		soil,
		tray,
		mesh(box(2.9, 0.05, 0.8).translate(0, -0.09, 0), wooden("#9a7d58")),
		mesh(
			joined(
				[-1.2, 1.2].flatMap((x) =>
					[-0.3, 0.3].map((z) => bar([x, -0.95, z], [x, -0.1, z], 0.03)),
				),
			),
			plain("#6c6f70"),
		),
	);
	core.position.set(-3.4, 0.98, -1.6);
	scene.add(core);
	return {
		...place,
		core,
		/** いちばん深い土のはし。 */
		deepest: [-3.4 + LONG / 2, 1.0, -1.6] as V3,
		/** 管の先の深さ。 */
		sink(y: number, second: number) {
			pipe.position.set(at[0], y + 60, y < -0.2 ? 0.0 : at[2]);
			pipe.position.z = 0.03;
			tip.position.set(at[0], y, 0.03);
			head.position.set(
				0,
				2.2 +
					1.5 *
						((second * 0.45) % 1 > 0.5
							? 1 - ((second * 0.45) % 1)
							: (second * 0.45) % 1) *
						2,
				0.03,
			);
			head.rotation.y = second * 6;
		},
	};
}
void soft;
