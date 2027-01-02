/** 平野の、小さな村。左の遠くに、山なみ。煙も人も、秒が減れば、後ろ向きに動く。 */
import * as T from "three";
import { bushSet } from "../strata/cliff";
import {
	mesh,
	painted,
	rolls,
	rough,
	skinned,
	soft,
	woven,
} from "../strata/kit";
import { airs, setOf } from "../strata/set";
import { cottage } from "./houses";
import { mix } from "../ease";

const HOMES = [
	[-7.5, -13, 0.12],
	[4.6, -15.5, -0.1],
	[15, -11, 0.3],
	[-18.5, -20, 0.2],
	[11.6, -25, 0.1],
	[-5, -28, -0.2],
	[26, -22, 0.2],
] as const;
export function village() {
	const place = setOf({ ...airs.day, fog: 0.0022 });
	const { scene } = place;
	const pathAt = (x: number) => -5.2 + 1.3 * Math.sin(x * 0.11);
	const heightAt = (x: number, z: number) =>
		0.22 *
		(rough(x * 0.2, z * 0.2) - 0.5) *
		soft(1, 3, Math.abs(z - pathAt(x)));
	scene.add(
		mesh(
			woven(180, 130, (u, v) => {
				const [x, z] = [mix(-130, 150, u), 16 - 260 * v ** 1.7];
				return [x, heightAt(x, z), z];
			}),
			skinned({
				color: "#ffffff",
				bump: 0.04,
				side: T.DoubleSide,
				paint: `float w=length(fwidth(p.xz));float g=f3(p*.5);float d=f3(p*5.);vec3 grass=mix(vec3(.27,.29,.15),vec3(.42,.39,.22),g)*(.72+.52*d);
float path=1.-smoothstep(.9,1.5,abs(p.z+5.2-1.3*sin(p.x*.11))+.5*(g-.5));c=mix(grass,vec3(.50,.41,.285)*(.8+.35*d),path);
float yard=smoothstep(-8.5,-10.5,p.z)*smoothstep(-31.,-27.,p.z)*smoothstep(24.,17.,abs(p.x));c=mix(c,vec3(.47,.385,.265)*(.8+.35*d),yard*.6);
float farm=smoothstep(-32.,-36.,p.z)+smoothstep(-1.5,-.4,p.z);float row=sin(p.x*3.2)*(1.-smoothstep(.3,1.4,w));vec2 q=vec2(p.x*.05,p.z*.07);float k=h3(vec3(floor(q),2.));vec3 crop=(k<.4?vec3(.33,.36,.18):k<.7?vec3(.45,.40,.22):vec3(.36,.285,.18))*(.86+.2*row+.2*d);c=mix(c,crop,clamp(farm,0.,1.)*(1.-path));b=d+.7*row*farm;`,
			}),
		),
	);
	for (const [far, high, tone] of [
		[-105, 34, "#84806f"],
		[-150, 52, "#8a8c89"],
	] as const) {
		const it = woven(130, 12, (u, v) => {
			const z = mix(30, -420, u);
			return [
				far - 40 * v,
				high * Math.min(1, v * 1.2) * (0.5 + 0.7 * rough(z * 0.02 + far, 2)) -
					2,
				z,
			];
		});
		scene.add(
			new T.Mesh(
				it,
				skinned({
					color: tone,
					side: T.DoubleSide,
					paint: `float g=f3(p*vec3(.06,.16,.06));c*=.66+.66*g;`,
				}),
			),
		);
	}
	const neighborhood = {
		all: HOMES.map((lot, i) => cottage(lot, i % 3)),
		trees: [
			{ x: -13.2, z: -10.7, height: 5.8 },
			{ x: -1.95, z: -14.6, height: 5.65 },
			{ x: 9.78, z: -17.4, height: 6.78 },
			{ x: -23.8, z: -16.7, height: 6.7 },
			{ x: 0.6, z: -24.6, height: 7.18 },
			{ x: 16.76, z: -22.9, height: 6.25 },
		],
	};
	const rnd = rolls(44);
	const greens = Array.from({ length: 80 }, () => ({
		at: [mix(-60, 80, rnd()), 0.4, -9 - 90 * rnd()] as const,
		size: 0.8 + 1.4 * rnd(),
	})).filter(
		({ at: [x, , z] }) =>
			!HOMES.some(([a, b]) => Math.abs(a - x) < 5.2 && Math.abs(b - z) < 4.4),
	);
	scene.add(bushSet(greens));
	// かまどの煙。
	const soft1 = painted(64, 64, (c) => {
		const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
		g.addColorStop(0, "rgba(255,255,255,.7)");
		g.addColorStop(0.5, "rgba(255,255,255,.28)");
		g.addColorStop(1, "rgba(255,255,255,0)");
		c.fillStyle = g;
		c.fillRect(0, 0, 64, 64);
	});
	const puffs = [0, 1, 4].flatMap((home) =>
		Array.from({ length: 22 }, (_, k) => {
			const it = new T.Sprite(
				new T.SpriteMaterial({
					map: soft1,
					color: "#a7a49b",
					transparent: true,
					depthWrite: false,
				}),
			);
			scene.add(it);
			return { it, home: HOMES[home]!, late: k / 22, k };
		}),
	);
	return {
		...place,
		neighborhood,
		heightAt,
		pathAt,
		/** 煙。`clock` が減れば、空から屋根へもどる。 */
		smoke(clock: number) {
			for (const { it, home, late, k } of puffs) {
				const u = (((clock * 0.11 + late) % 1) + 1) % 1;
				it.position.set(
					home[0] + 1.4 + 3.4 * u ** 1.4 + 0.3 * Math.sin(k + u * 7),
					3.7 + 7.5 * u,
					home[1] - 0.3,
				);
				it.scale.setScalar(0.5 + 2.7 * u);
				it.material.opacity = 0.8 * Math.min(1, u * 9) * (1 - u) ** 1.2;
			}
		},
	};
}
