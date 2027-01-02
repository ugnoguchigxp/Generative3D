/** 崖から海まで、東へひと息に飛ぶ。地面のもようが後ろへ流れ、さいごに海岸が来る。 */
import * as T from "three";
import { bushSet, fields } from "./cliff";
import { courts } from "./courts";
import { mesh, rolls, skinned, soft, type View, woven } from "./kit";
import { airs, setOf } from "./set";
import { mix } from "../ease";

const FAR = 5200;
export function flight() {
	const place = setOf({ ...airs.day, fog: 0.0009 });
	const { scene } = place;
	const land = new T.Group();
	const plain = (x: number, z: number) =>
		1.2 * Math.sin(x * 0.011) * Math.sin(z * 0.017);
	const shape = woven(200, 60, (u, v) => {
		const [x, z] = [mix(-1200, FAR, u), mix(1100, -1100, v)];
		return [x, plain(x, z) - 6 * soft(FAR - 260, FAR, x), z];
	});
	land.add(mesh(shape, fields()));
	// 平野を横切る、黄土色の川。
	const river = (at: number, wide: number) => {
		const it = mesh(
			woven(6, 90, (u, v) => {
				const z = mix(1100, -1100, v);
				return [at + 90 * Math.sin(z * 0.006 + at) + (u - 0.5) * wide, 1.7, z];
			}),
			skinned({
				color: "#a98a57",
				roughness: 0.4,
				paint: `float g=f3(p*vec3(.06,1.,.02));c*=.86+.3*g;`,
			}),
		);
		it.castShadow = false;
		return it;
	};
	land.add(river(1500, 54), river(3400, 70));
	// 二本目の川が蛇行する場所では集落を西岸へ寄せる。
	const settlements = Array.from(
		{ length: 13 },
		(_, i) =>
			[i === 9 ? 3340 : 240 + i * 355, ((i * 0.618) % 1) * 460 - 260] as const,
	);
	const rnd = rolls(300);
	land.add(
		bushSet(
			Array.from({ length: 900 }, () => ({
				at: [mix(-300, FAR - 330, rnd()), 2, (rnd() - 0.5) * 900] as const,
				size: 2 + 3 * rnd(),
			})).filter(
				({ at: [x, , z] }) =>
					!settlements.some(
						([a, b]) => Math.abs(x - a) < 42 && Math.abs(z - b) < 33,
					),
			),
		),
	);
	land.add(courts(settlements, plain, 4, 3));
	// 砂浜と海。
	const beach = mesh(
		woven(20, 60, (u, v) => {
			const z = mix(1100, -1100, v);
			const edge =
				FAR - 270 + 24 * Math.sin(z * 0.009) + 12 * Math.sin(z * 0.023);
			return [edge + u * 190, 1.6 - 9 * u * u, z];
		}),
		skinned({ color: "#c0ad84", paint: `float g=f3(p*.12);c*=.86+.26*g;` }),
	);
	const second = { value: 0 };
	const sea = new T.Mesh(
		new T.PlaneGeometry(5000, 5000, 1, 1)
			.rotateX(-Math.PI / 2)
			.translate(FAR + 2360, -1, 0),
		skinned({
			color: "#47788c",
			roughness: 0.28,
			bump: 1.1,
			uniforms: { second },
			paint: `float w=length(fwidth(p));float k=1.-smoothstep(.6,8.,w);float a=n3(vec3(p.x*.12-second*.5,p.z*.03,second*.3));float g=f3(vec3(p.x*.035-second*.12,p.z*.02,second*.1));
float edge=${(FAR - 270).toFixed(1)}+24.*sin(p.z*.009)+12.*sin(p.z*.023);float near=smoothstep(330.,60.,p.x-edge);
c=mix(c,vec3(.33,.52,.52),near*.6);c*=.8+.36*g;
float foam=smoothstep(.72,.9,sin((p.x-edge)*.09+second*.9+2.*n3(vec3(p.z*.02,1.,1.))))*near;c=mix(c,vec3(.82,.86,.84),foam*.75);b=a*k*.5;`,
		}),
	);
	land.add(beach, sea);
	scene.add(land);
	return {
		...place,
		/** 0 で崖の近く、1 で海の上。 */
		view(u: number, now: number): View {
			second.value = now;
			const x = mix(-900, FAR - 560, u);
			const y = 62 + 34 * Math.sin(Math.PI * Math.min(1, u * 1.1));
			const down = soft(0.55, 1, u);
			return {
				eye: [x, y, 60],
				to: [x + 420, y - mix(95, 74, down), 40],
				fov: 46,
			};
		},
	};
}
