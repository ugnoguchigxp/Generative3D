/** Wind carries dust away from fixed hoof prints. Absolute time keeps it aligned on a cut or a seek. */
import * as T from "three";
import { motion } from "../../src/algorithms/horse";
import { randomOf } from "../../src/algorithms/random";
import { escapeDistance, fallTime, plantLead, type Field } from "./drill";
import { flanking } from "./flank";
import { exchange } from "./exchange";
import { rankFile } from "./files";

export function dust(
	field: Field,
	seconds: number,
	height: (role: string) => number,
	seed: number,
) {
	const rand = randomOf(seed, 18);
	const prints: number[] = [];
	function scatter(at: number, x: number, z: number, size: number) {
		prints.push(
			x,
			0.032,
			z,
			at,
			size * (0.73 + rand() * 0.55),
			0.6 + rand() * 0.63,
			rand() - 0.5,
			rand() - 0.5,
		);
	}
	for (const o of field.orders) {
		if (o.ride) {
			const { metres, seconds } = o.ride;
			for (const { foot, gone } of motion.landings(
				{ gait: "canter", total: metres },
				height(o.role),
			)) {
				const x =
					o.at[0] + o.facing * (gone + (foot[1] === "F" ? 0.79 : -0.58));
				for (let i = 0; i < 3; i++)
					scatter(
						(seconds * gone) / metres + i * 0.025,
						x - i * 0.11 * o.facing,
						o.at[1] + (foot[0] === "L" ? -0.18 : 0.18),
						0.94,
					);
			}
		}
		if (!o.ride && o.weapon !== "bow") {
			for (const a of field.attacks) {
				const defending = a.to === o.role;
				if ((a.by !== o.role && !defending) || a.how === "loose") continue;
				if (defending && o.fall !== undefined && Math.abs(o.fall - a.at) < 0.04)
					continue;
				const land = a.at + (defending ? 0.24 : -plantLead);
				const centre = (o.steps ?? []).reduce(
					(x, [start, d]) => (start < land ? x + d * o.facing : x),
					o.at[0] + (o.charge?.[1] ?? 0) * o.facing,
				);
				for (let i = 0; i < 8; i++) {
					scatter(
						land + rand() * 0.066,
						centre +
							((defending ? -0.44 : 0.42) + rand() * 0.14 - 0.07) * o.facing,
						o.at[1] +
							(defending ? 0.18 : -0.18) * o.facing +
							(rand() - 0.5) * 0.16,
						0.55 + rand() * 0.35,
					);
				}
			}
		}
		if (o.fall !== undefined) {
			const end = (o.steps ?? []).reduce(
				(x, [at, d]) => (at < o.fall! ? x + d * o.facing : x),
				o.at[0] + ((o.charge?.[1] ?? 0) + escapeDistance(o, o.fall)) * o.facing,
			);
			if (!o.collapse || o.collapse === "knees")
				for (let i = 0; i < 7; i++)
					scatter(
						o.fall + 0.47 + rand() * 0.04,
						end - 0.14 * o.facing,
						o.at[1] + 0.18 * o.facing,
						0.55,
					);
			for (let i = 0; i < 14; i++)
				scatter(
					o.fall + fallTime(o) - 0.038 + rand() * 0.084,
					end + (o.collapse === "forward" ? 1 : -1) * rand() * 1.14 * o.facing,
					o.at[1] +
						(o.flee ? 0.05 : o.collapse === "forward" ? 0.94 : 0.52) *
							o.facing +
						(rand() - 0.5) * 0.65,
					1,
				);
		}
	}
	if (field.flank) {
		for (const soldier of flanking(field.flank)) {
			for (const t of soldier.strikes) {
				if (t >= seconds) continue;
				const { x, z, yaw } = soldier.place(t - plantLead);
				scatter(
					t - plantLead,
					x + 0.38 * Math.sin(yaw),
					z + 0.38 * Math.cos(yaw),
					soldier.id ? 0.67 : 0.38,
				);
			}
			if (soldier.fall === undefined) continue;
			const t = soldier.fall + (soldier.collapse === "twist" ? 0.66 : 0.83);
			if (t > seconds) continue;
			const { x, z, yaw } = soldier.place(t);
			for (let i = 0; i < 8; i++)
				scatter(
					t + rand() * 0.057,
					x - 0.54 * Math.sin(yaw) + rand() * 0.34 - 0.17,
					z - 0.54 * Math.cos(yaw) + rand() * 0.55 - 0.275,
					0.81,
				);
		}
	}
	for (const d of field.duels ?? []) {
		const pair = exchange(d);
		for (const [time, side] of d.blows) {
			const { x, z, yaw } = pair.at(side, time);
			for (let i = 0; i < 3; i++)
				scatter(
					time - plantLead + i * 0.019,
					x + 0.39 * Math.sin(yaw),
					z + 0.39 * Math.cos(yaw),
					0.54,
				);
		}
		if (d.defeat) {
			const fallen = pair.at(
				pair.winner === "roman" ? "greek" : "roman",
				pair.last + 0.9,
			);
			for (let i = 0; i < 10; i++)
				scatter(
					pair.last + (d.defeat === "twist" ? 0.65 : 0.78) + rand() * 0.065,
					fallen.x - Math.sin(fallen.yaw) * rand(),
					fallen.z - 0.44 * Math.cos(fallen.yaw) + rand() * 0.51 - 0.25,
					0.87,
				);
		}
		if (d.pass !== undefined)
			for (let i = -4; i <= 2; i++) {
				const time = d.pass + i * 0.237;
				const p = pair.at(pair.winner, time, true);
				scatter(time, p.x, p.z, 0.69);
			}
	}
	for (const g of field.formations) {
		if (!g.move) continue;
		for (let i = 0; i < g.count; i += g.mount ? 1 : 5) {
			const path = rankFile(g, i, seed + Math.floor(field.start * 13));
			for (
				let t = 0.1 + rand() * 0.41;
				t < seconds;
				t += g.mount ? 0.24 : 0.41
			) {
				const { x, z, velocity, lean } = path.at(t);
				if (Math.abs(velocity) < 1.25 && Math.abs(lean) < 0.34) continue;
				scatter(t, x - Math.sign(velocity) * 0.28, z, g.mount ? 2.14 : 1.47);
			}
		}
	}
	if (!prints.length) return;
	const g = new T.InstancedBufferGeometry(),
		plane = new T.PlaneGeometry();
	g.index = plane.index;
	g.setAttribute("position", plane.attributes.position!);
	g.setAttribute("uv", plane.attributes.uv!);
	const data = new T.InstancedInterleavedBuffer(new Float32Array(prints), 8);
	g.setAttribute("printAt", new T.InterleavedBufferAttribute(data, 4, 0));
	g.setAttribute("drift", new T.InterleavedBufferAttribute(data, 4, 4));
	g.instanceCount = prints.length / 8;
	const clock = { value: 0 };
	const material = new T.ShaderMaterial({
		uniforms: { clock },
		depthWrite: false,
		transparent: true,
		vertexShader: `uniform float clock;
		attribute vec4 printAt,drift;
		varying float strength;
		varying vec2 p;
		void main(){
			float age=(clock-printAt.w)/drift.y;
			if(age<0. || age>=1.){gl_Position=vec4(3.,3.,3.,1.);return;}
			strength=.39*smoothstep(0.,.09,age)*(1.-smoothstep(.11,1.,age));
			vec3 pos=printAt.xyz+vec3(drift.z+.24,.26,drift.w)*age;
			vec4 v=modelViewMatrix*vec4(pos,1.);
			v.xy+=position.xy*vec2(1.4,.85)*drift.x*(.17+sqrt(age));
			gl_Position=projectionMatrix*v;
			p=uv*2.-1.;
		}`,
		fragmentShader: `varying float strength;
		varying vec2 p;
		void main(){
			float k=max(0.,1.-dot(p,p));
			gl_FragColor=vec4(.79,.61,.4,strength*k*k);
			#include <tonemapping_fragment>
			#include <colorspace_fragment>
		}`,
	});
	const object = new T.Mesh(g, material);
	object.frustumCulled = false;
	return {
		object,
		draw(t: number) {
			clock.value = t;
		},
		dispose() {
			object.removeFromParent();
			material.dispose();
			g.dispose();
		},
	};
}
