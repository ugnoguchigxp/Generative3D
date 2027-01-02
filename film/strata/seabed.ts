/** 大昔の、浅い海の底。貝は +x へ進む。貝の殻の長さが、およそ 1。 */
import * as T from "three";
import {
	bar,
	joined,
	mesh,
	plain,
	rolls,
	rough,
	skinned,
	tinted,
	tube,
	woven,
} from "./kit";
import { setOf } from "./set";
import {
	creeper,
	egg as pebble,
	fossilStuff,
	seat,
	shellShape,
	stony,
} from "./shell";
import { mix } from "../ease";

export function seabed() {
	const place = setOf({
		low: "#5f8b94",
		high: "#8fb4b4",
		from: [0.4, 0.8, 0.75],
		sun: "#eef4e2",
		power: 2.4,
		above: "#a9ccd0",
		below: "#8d9484",
		soft: 1.9,
		fog: 0.05,
	});
	const { scene } = place;
	const second = { value: 0 };
	const hard = { value: 0 };
	const heightAt = (x: number, z: number) =>
		0.05 * Math.sin(x * 3.1 + 1.6 * rough(x * 0.3, z * 0.3) * 6 + z * 0.7) +
		0.35 * (rough(x * 0.16, z * 0.16) - 0.5);
	const floor = mesh(
		woven(170, 170, (u, v) => {
			const [x, z] = [mix(-20, 20, u), mix(10, -34, v)];
			return [x, heightAt(x, z), z];
		}),
		skinned({
			color: "#ffffff",
			bump: 0.05,
			side: T.DoubleSide,
			uniforms: { second, hard },
			paint: `float g=f3(p*1.3);float d=f3(p*9.);vec3 mud=mix(vec3(.30,.315,.29),vec3(.46,.455,.385),g)*(.78+.42*d);
vec3 rock=vec3(.35,.36,.35)*(.62+.5*f3(p*vec3(3.,1.,.8))+.3*d);float crack=smoothstep(.03,.0,abs(n3(p*vec3(1.1,1.,1.4))-.5))*hard;
c=mix(mud,rock*(1.-.5*crack),hard);
vec2 q=p.xz*1.5+.4*vec2(sin(p.z*1.3+second*.8),cos(p.x*1.1+second*.7));float k=abs(sin(q.x*1.7+sin(q.y*1.9+second*.9)))*abs(sin(q.y*1.6+sin(q.x*1.5-second*.7)));
c+=vec3(.16,.19,.15)*pow(1.-k,9.)*(1.-hard);b=g+.4*d-crack;`,
		}),
	);
	scene.add(floor);
	const rnd = rolls(9);
	// 割れた貝と、丸い石。
	const litter: T.BufferGeometry[] = [];
	for (let i = 0; i < 46; i++) {
		const [x, z] = [mix(-9, 9, rnd()), 2.4 - 13 * rnd()];
		if (Math.hypot(x, z) < 1.7) continue;
		const s = 0.12 + 0.3 * rnd() ** 2;
		litter.push(
			pebble(["#9b9684", "#7f8174", "#aba48c"][i % 3]!, i)
				.scale(s, s * 0.7, s)
				.rotateY(rnd() * 6)
				.translate(x, heightAt(x, z) + s * 0.1, z),
		);
	}
	scene.add(
		mesh(
			joined(litter),
			skinned({
				vertexColors: true,
				own: true,
				bump: 0.02,
				paint: `float g=f3(p*6.);c*=.74+.46*g;b=g;`,
			}),
		),
	);
	// 茎のある海の生き物が、流れにゆれる。
	const lilies = Array.from({ length: 13 }, (_, i) => {
		const root = new T.Group();
		const high = 1.7 + 1.9 * rnd();
		const arms = Array.from({ length: 9 }, (_, k) => {
			const a = (k / 9) * Math.PI * 2;
			const [dx, dz] = [Math.cos(a), Math.sin(a)];
			return tinted(
				tube(
					[
						[0, high, 0],
						[dx * 0.2, high + 0.3, dz * 0.2],
						[dx * 0.36, high + 0.72, dz * 0.36],
						[dx * 0.27, high + 1.02, dz * 0.27],
					],
					(u) => 0.036 * (1 - 0.8 * u),
				),
				["#a88f78", "#9b8574", "#b09c80"][i % 3]!,
			);
		});
		root.add(
			mesh(
				joined([
					tinted(bar([0, 0, 0], [0, high, 0], 0.045, 0.03), "#8f8571"),
					...arms,
				]),
				plain("#ffffff", 0.8, { vertexColors: true }),
			),
		);
		const [x, z] = [
			[-4.6, -3.2, 3.6, 5.2, 6.8, -6.4, 1.6, -1.8, 8.2, -8, 4.4, -5.4, 0.2][i]!,
			[-4.6, -6.6, -5.2, -7.4, -4.4, -8.2, -9, -9.6, -9, -6, -10.4, -11, -7][
				i
			]!,
		];
		root.position.set(x, heightAt(x, z), z);
		scene.add(root);
		return root;
	});
	const shell = creeper();
	const fossil = mesh(shellShape(stony, 1.2), fossilStuff());
	seat(fossil);
	const ringStuff = new T.MeshStandardMaterial({
		color: "#f3efe4",
		roughness: 0.8,
		transparent: true,
	});
	const ring = mesh(
		new T.TorusGeometry(0.98, 0.055, 10, 60)
			.rotateX(-Math.PI / 2)
			.scale(1, 0.4, 1),
		ringStuff,
	);
	// 上から積もる、新しい泥の面。
	const cover = mesh(
		floor.geometry,
		skinned({
			color: "#ffffff",
			bump: 0.05,
			side: T.DoubleSide,
			own: true,
			paint: `float g=f3(p*1.6+7.);float d=f3(p*10.);c=mix(vec3(.31,.315,.28),vec3(.45,.44,.375),g)*(.74+.46*d);b=g+.4*d;`,
		}),
	);
	// 紙の柱の、いちばん底。
	const paper = mesh(
		new T.BoxGeometry(9, 12, 4).translate(0, 5.6, 0),
		skinned({
			color: "#d9ceb2",
			bump: 0.03,
			paint: `float y=p.y+.02*n3(p*2.);float a=n3(vec3(p.x*.5,y*34.,p.z));float w=fwidth(y*13.);float k=smoothstep(.16+w,.0,abs(fract(y*13.)-.5))*(1.-smoothstep(.12,.45,w));c*=.74+.3*mix(a,.5,smoothstep(.1,.5,w));c*=1.-.22*k;b=(a-k)*(1.-smoothstep(.1,.4,w));`,
		}),
	);
	paper.position.set(-0.6, 0, -4.9);
	paper.rotation.y = 0.12;
	paper.visible = false;
	// ただよう細かい泥。
	const dust = new T.Points(
		new T.BufferGeometry().setAttribute(
			"position",
			new T.Float32BufferAttribute(
				Array.from({ length: 900 }, () => [
					mix(-7, 7, rnd()),
					4 * rnd(),
					3 - 9 * rnd(),
				]).flat(),
				3,
			),
		),
		new T.PointsMaterial({
			color: "#d6dccb",
			size: 0.022,
			transparent: true,
			opacity: 0.42,
			depthWrite: false,
		}),
	);
	scene.add(shell.root, fossil, ring, cover, dust, paper);
	return {
		...place,
		shell,
		heightAt,
		/** ウミユリの、花のような所。 */
		lilies: lilies.map(({ position: { x, y, z } }) => [x, y + 2.4, z] as const),
		/**
		 * `stone` 1 で石の中、0 で生きている。`out` は体の出ぐあい、`gone` は進んだ長さ、`under` は泥にもぐった深さ 0〜1。
		 */
		set(
			now: number,
			{
				stone = 0,
				out = 1,
				gone = 0,
				under = 0,
				mark = 0,
				papers = false,
			} = {},
		) {
			second.value = now;
			hard.value = stone;
			paper.visible = papers;
			for (const it of lilies) it.visible = !papers;
			const x = gone;
			const y = heightAt(x, 0);
			shell.set(out, gone, now);
			shell.root.visible = stone < 0.5;
			shell.root.position.set(x, y - 0.02 - 0.16 * Math.min(1, under * 3), 0);
			fossil.visible = !shell.root.visible;
			fossil.position.set(-0.12, y + 0.46, 0);
			ring.position.set(0, heightAt(0, 0) + 0.09, 0.05);
			ringStuff.opacity = mark;
			ring.visible = mark > 0.01;
			cover.visible = under > 0.001;
			cover.position.set(0.7, mix(-0.12, 1.2, under), 0.4);
			dust.position.set(
				0.25 * Math.sin(now * 0.3),
				0.12 * Math.sin(now * 0.4),
				0,
			);
			for (const [i, it] of lilies.entries())
				it.rotation.set(
					0.05 * Math.sin(now * 0.8 + i),
					0,
					0.1 * Math.sin(now * 0.6 + i * 0.4),
				);
		},
	};
}
