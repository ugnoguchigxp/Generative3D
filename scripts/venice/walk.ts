import type { PerspectiveCamera } from "three";
import { paving } from "../../src/algorithms/venice";
import {
	type Itinerary,
	advance,
	alongSection,
	nearest,
	shifted,
	sectionLength,
	length,
	floorIn,
} from "../../src/algorithms/venice/sections";
import type { canals } from "../../src/places/venice/scene";
import { venicePlan } from "../../src/stages/venice/plan";

export const viewsAlong = ["全景", "二人", "上から", "町並み", "鳥瞰"];
export function walkIn(
	town: ReturnType<typeof canals>,
	route: Itinerary,
	number: number,
	camera: PerspectiveCamera,
) {
	const p = camera.position;
	let t = town.at(number);
	let distance: number | undefined;
	function view(i: number) {
		distance = undefined;
		const {
			at: [x, z],
			turn,
		} = t.stage;
		const c = Math.cos(turn),
			s = Math.sin(turn);
		const here = ([u, y, v]: readonly [number, number, number]): [
			number,
			number,
			number,
		] => [x + c * u + s * v, paving + y, z - s * u + c * v];
		const shots = venicePlan.as!({
			layout: t.kind,
			canal: t.values.canal,
		}).shots;
		const shot = [shots.wide, shots.medium, shots.above, shots["venice-view"]][
			i
		];
		camera.fov = shot?.fov ?? 58;
		camera.updateProjectionMatrix();
		if (shot) {
			p.set(...here(shot.eye));
			camera.lookAt(...here(shot.to));
		} else {
			p.set(4, 74, 36);
			camera.lookAt(1, 0, 0);
		}
	}
	function move(dx: number, dz: number) {
		distance = undefined;
		// A camera can be over the canal. Start walking from its nearest path.
		if (floorIn(t, p.x, p.z) === undefined) {
			const [x, z] = alongSection(t, nearest(t, p.x, p.z)).at;
			p.x = x;
			p.z = z;
		}
		if (floorIn(t, p.x + dx, p.z) !== undefined) p.x += dx;
		const next = shifted(t.number, p.z + dz);
		const land = town.at(next.number);
		if (floorIn(land, p.x, next.z) !== undefined) {
			p.z = next.z;
			t = land;
		}
		const ground = floorIn(t, p.x, p.z);
		if (ground !== undefined) p.y = ground + 1.6;
	}
	function step(seconds: number, first = false) {
		const a = advance(t, (distance ?? 0) + seconds * 1.58, town.at);
		t = a.t;
		distance = a.distance;
		const b = advance(t, distance + 1.78, town.at);
		const y = floorIn(t, ...a.at)! + 1.6;
		p.set(
			a.at[0],
			first ? y : p.y + (y - p.y) * (1 - Math.exp(-seconds * 13)),
			a.at[1],
		);
		const before = camera.quaternion.clone();
		const delta = floorIn(b.t, ...b.at)! + 1.6 - p.y;
		camera.lookAt(
			b.at[0],
			p.y + 0.42 * delta - 0.03,
			b.at[1] - (b.t.number - t.number) * length,
		);
		if (!first) camera.quaternion.slerp(before, Math.exp(-seconds * 5));
	}
	function start(where: "begin" | "resume" | "end") {
		camera.fov = 58;
		camera.updateProjectionMatrix();
		distance =
			where === "end"
				? sectionLength(t) - 6
				: where === "begin"
					? 0
					: (distance ?? nearest(t, p.x, p.z));
		step(0, true);
	}
	return {
		get block() {
			return t;
		},
		view,
		move,
		step,
		start,
		keep: () => town.keep(t.number, p.z),
		count: town.count,
	};
}
