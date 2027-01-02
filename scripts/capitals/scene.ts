import { Group, Mesh, MeshBasicMaterial, RingGeometry } from "three";
import {
	restoreCapital,
	type Capital,
} from "../../src/algorithms/grounds/capitals";
import {
	choices,
	type Choice,
} from "../../src/algorithms/grounds/capitals/promenade";
import {
	blockAt,
	streetFloor,
} from "../../src/algorithms/grounds/capitals/street";
import { capitalSetting } from "../../src/stages/capitals";

export type Selection =
	| { mode: "fixed" }
	| {
			mode: "stage";
			setting: string | number;
			shot: string;
			x?: number;
			yaw?: number;
			via?: Choice;
	  }
	| { mode: "path"; distance: number; x?: number; yaw?: number; via?: Choice };
export function sceneFrom(data: unknown): { town: Capital; select: Selection } {
	if (
		!data ||
		typeof data !== "object" ||
		!("version" in data) ||
		data.version !== 2
	)
		return { town: restoreCapital(data), select: { mode: "fixed" } };
	const town = restoreCapital({ ...data, version: 1 });
	const location: { x?: number; yaw?: number; via?: Choice } = {};
	if ("via" in data) {
		const via = choices.find((v) => v === data.via);
		if (!via) throw new RangeError("分岐の選び方を確認してください");
		location.via = via;
	}
	if ("x" in data) {
		if (typeof data.x !== "number" || !Number.isFinite(data.x))
			throw new RangeError("通りの位置を確認してください");
		location.x = data.x;
	}
	if ("yaw" in data) {
		if (typeof data.yaw !== "number" || !Number.isFinite(data.yaw))
			throw new RangeError("視線の向きを確認してください");
		location.yaw = data.yaw;
	}
	if ("mode" in data) {
		if (
			data.mode === "path" &&
			"distance" in data &&
			typeof data.distance === "number"
		) {
			blockAt(-data.distance);
			if (streetFloor(town, location.x ?? 0, -data.distance) === undefined)
				throw new RangeError("通りの位置を確認してください");
			return {
				town,
				select: { mode: "path", distance: data.distance, ...location },
			};
		}
		if (
			data.mode === "stage" &&
			"setting" in data &&
			(typeof data.setting === "number" || typeof data.setting === "string") &&
			"shot" in data &&
			typeof data.shot === "string"
		) {
			if (
				location.x !== undefined &&
				(typeof data.setting !== "number" ||
					streetFloor(town, location.x, -data.setting) === undefined)
			)
				throw new RangeError("通りの位置を確認してください");
			const { plan } = capitalSetting(town, data.setting, location.x);
			if (Object.hasOwn(plan.shots, data.shot))
				return {
					town,
					select: {
						mode: "stage",
						setting: data.setting,
						shot: data.shot,
						...location,
					},
				};
		}
	}
	throw new RangeError("舞台または散歩道の設定と版を確認してください");
}

export function markers() {
	const group = new Group();
	const ring = new RingGeometry(0.17, 0.207, 36);
	const paint = new MeshBasicMaterial({ color: 0xffdf94, depthWrite: false });
	for (let j = 0; j < 5; j++) {
		const mesh = new Mesh(ring, paint);
		mesh.rotation.x = -Math.PI / 2;
		group.add(mesh);
	}
	return group;
}
