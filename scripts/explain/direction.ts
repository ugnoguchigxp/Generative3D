import { check } from "../../src/explain/core/protocol";
import {
	validateScene,
	type DocumentState,
} from "../../src/explain/core/scenario";
import { courtVersion, roles } from "../../src/explain/core/templates/court";
import { actors, type Staging } from "../../src/explain/core/staging";

export type Direction = Partial<Omit<Staging, "version">>;

// Describe edits from the validated result. A new performance gets the full scene summary.
function directionReply(
	before: Staging | undefined,
	p: Staging,
	patch: Direction,
) {
	if (patch.events) return;
	const notes: string[] = [];
	if (patch.stage)
		notes.push(
			p.stage === "frontier"
				? "舞台を西部の町に移しました。"
				: "舞台を法廷に戻しました。",
		);
	if (patch.cast) {
		const changed = actors.filter(
			(id) => (before?.cast[id] ?? id) !== (p.cast[id] ?? id),
		);
		if (changed.length)
			notes.push(
				changed.map((id) => roles[id]).join("と") + "の配役を変更しました。",
			);
	}
	if (patch.shots) {
		const [who, size] = p.shots[0]!;
		if (p.shots.length > 1)
			notes.push(p.shots.length + "カットに組み直しました。");
		else if (who === "room") notes.push("全景のワンカットにしました。");
		else
			notes.push(
				roles[who] +
					(size === "push"
						? "にゆっくり寄る"
						: size === "close"
							? "の顔を映す"
							: "の上半身を映す") +
					"ワンカットにしました。",
			);
	}
	return notes.join("");
}

export function directScene(current: DocumentState, patch: Direction) {
	const scene = structuredClone(current.scene);
	check(scene.template === courtVersion);
	const p: Staging = scene.staging ?? {
		version: 1,
		stage: "court",
		cast: {},
		events: [],
		shots: [],
	};
	const change = Object.keys(patch);
	check(
		change.length &&
			change.every((k) => ["stage", "cast", "events", "shots"].includes(k)),
	);
	Object.assign(p, structuredClone(patch));
	scene.staging = p;
	const animate = !!patch.events;
	if (animate) {
		check(p.events.length);
		scene.progress = 0;
		delete scene.motion;
	}
	const shooting = !!patch.shots || animate;
	if (shooting) {
		check(p.shots.length);
		scene.nodes[0]!.view = "follow";
	}
	validateScene(scene);
	const doc: DocumentState = {
		scene,
		previous: current.scene,
		overview: current.overview,
		camera: shooting ? undefined : current.camera,
	};
	return {
		doc,
		animate,
		presentation: !animate,
		reply: directionReply(current.scene.staging, p, patch),
	};
}

// Offline example, using the same validated channels as free-form AI requests.
export const demonstration: Direction = {
	events: [
		["counsel", "grave", 0, 0],
		["counsel", "show", 0, 41],
		["witness", "look", 2, 0, "paper"],
		["witness", "back", 2, 24],
		["witness", "surprised", 4, 0],
		["prosecutor", "flinch", 4, 8],
		["judge", "back", 4, 23],
		["extras", "flinch", 4, 13],
		["defendant", "surprised", 4, 6],
		["witness", "troubled", 4, 36],
		["witness", "shake", 4, 36],
		["witness", "cover", 11, 44],
	],
	shots: [
		["counsel", "medium", 0, 0],
		["witness", "push", 4, -12],
		["room", "wide", 7, -4],
		["witness", "medium", 11, 22],
	],
};
