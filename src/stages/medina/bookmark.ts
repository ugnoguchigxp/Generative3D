import {
	directions,
	district,
	integer,
	size,
	world,
	type World,
} from "../../algorithms/medina/district";
import { clearWay, walkable, type Walk } from "../../algorithms/medina/walk";
import { far, type At } from "../../algorithms/medina/ground";
import { medinaSetting } from "./plan";
import { evidence, type Site } from "./ground";
export type Visit = {
	w: World;
	walk: Walk;
	time: string;
	yaw: number;
	pitch: number;
	auto: boolean;
	stage?: { site: Site; shot: string; door?: number };
};
export function bookmark({ w, walk, time, yaw, pitch, auto, stage }: Visit) {
	const { at, point, via, toward, seed } = walk;
	return {
		version: 2,
		world: {
			profile: w.profile,
			profileVersion: 1,
			seed: String(w.seed),
			values: w.values,
		},
		site: {
			ix: String(at.ix),
			iz: String(at.iz),
			plot: stage?.site.plot,
			part: stage?.site.part,
			...(stage ? { reference: evidence(w, stage.site) } : {}),
		},
		view: { x: point[0], z: point[1], yaw, pitch, time, weather: "clear" },
		walk: { seed, toward, auto, via },
		stage: stage
			? { version: 1, shot: stage.shot, door: stage.door }
			: undefined,
	};
}
export function restore(value: unknown): Visit {
	const data = value as ReturnType<typeof bookmark>;
	if (
		data?.version !== 2 ||
		data.world?.profileVersion !== 1 ||
		typeof data.world.profile !== "string" ||
		(data.stage && data.stage.version !== 1)
	)
		throw new RangeError("未対応の町または舞台の版です");
	const { site, view, walk, stage } = data;
	const at = { ix: integer(site.ix), iz: integer(site.iz) };
	const { profile, seed, values } = data.world;
	const w = world(profile, integer(seed), values),
		b = district(w, at);
	const { time, yaw, pitch, x, z } = view;
	const point: At = [x, z];
	if (
		![x, z, yaw, pitch].every(Number.isFinite) ||
		x >= size ||
		z >= size ||
		!walkable(b, point) ||
		Math.abs(pitch) > Math.PI / 2 ||
		!["day", "dusk", "night"].includes(time) ||
		view.weather !== "clear"
	)
		throw new RangeError("立てる位置と時刻を確認してください");
	if (
		!Number.isSafeInteger(walk.seed) ||
		!Object.hasOwn(directions, walk.toward) ||
		typeof walk.auto !== "boolean" ||
		!Array.isArray(walk.via)
	)
		throw new RangeError("散歩の設定を確認してください");
	let previous = point;
	for (const p of walk.via) {
		if (
			!Array.isArray(p) ||
			p.length !== 2 ||
			!p.every(Number.isFinite) ||
			!walkable(b, p) ||
			!clearWay(b, previous, p)
		)
			throw new RangeError("保存された道を歩けません");
		previous = p;
	}
	if (walk.via.length && far(previous, b.ports[walk.toward]) > 1e-7)
		throw new RangeError("出口が一致しません");
	const visit: Visit = {
		w,
		walk: { at, point, toward: walk.toward, seed: walk.seed, via: walk.via },
		yaw,
		pitch,
		time,
		auto: walk.auto,
	};
	if (stage) {
		if (!site.part || !site.plot || walk.auto)
			throw new RangeError("舞台の指定が不正です");
		const id = { at, plot: site.plot, part: site.part };
		const { plan } = medinaSetting(w, id);
		if (!Object.hasOwn(plan.shots, stage.shot))
			throw new RangeError("画角がありません");
		const door = stage.door;
		if (
			door !== undefined &&
			(!plan.shots.door || !Number.isFinite(door) || door < 0 || door > 1)
		)
			throw new RangeError("書斎の扉の位置が不正です");
		visit.stage = {
			site: id,
			shot: stage.shot,
			...(door !== undefined ? { door } : {}),
		};
	}
	return visit;
}
