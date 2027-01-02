/**
 * How long people speak as on the stage of a theatre: side by side, and turned to whoever looks on instead of to those
 * they speak to. A tale with a shot for every beat of it was called a play still, for this alone (2026-12-26).
 */
import { PerspectiveCamera, Vector3 } from "three";
import {
	type Judgement,
	type PersonNow,
	type Registered,
	sceneAt,
	type Spot,
	type Timetable,
} from "../../src/play";
import { known } from "../../src/play/registered";
import { createView } from "../../src/player/view";
import { groundOf } from "./ground";
import type { Acting } from "./rules";

/** Seconds between two looks. */
const STEP = 0.25;
/** How far from straight to the camera a body is still turned to it, and from straight to somebody, to them. */
const [VIEWER, PARTNER] = [(40 * Math.PI) / 180, Math.PI / 4];
/** Metres within which one speaks to somebody, and within which two stand in a row. */
const [HEARD, ROW] = [7, 4];
const WIDE = 16 / 9;

/** How far somebody would have to turn to be turned to a place. */
function turn({ at, yaw }: PersonNow, [x, z]: Spot) {
	const off = Math.abs(
		(yaw - Math.atan2(x - at[0], z - at[1])) % (2 * Math.PI),
	);
	return Math.min(off, 2 * Math.PI - off);
}
const apart = (a: PersonNow, b: PersonNow) =>
	Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]);

/**
 * Whether whoever speaks is turned to the camera and to nobody, with somebody next to them who is turned so too. Those
 * who walk look where they go. `seen`: whether they are in the picture.
 */
export function inRow(
	who: string,
	people: ReadonlyMap<string, PersonNow>,
	eye: Spot,
	seen: (who: string) => boolean,
): boolean {
	const speaks = people.get(who);
	if (!speaks || speaks.gone || speaks.walk || !seen(who)) return false;
	if (turn(speaks, eye) > VIEWER) return false;
	const others = [...people].filter(([id, it]) => id !== who && !it.gone);
	const spokenTo = others.some(
		([, it]) => apart(speaks, it) < HEARD && turn(speaks, it.at) < PARTNER,
	);
	return (
		!spokenTo &&
		others.some(
			([id, it]) =>
				apart(speaks, it) < ROW && turn(it, eye) < VIEWER && seen(id),
		)
	);
}

/** Seconds of a scene in which people speak, and in which they do so in a row. */
export type Rows = { spoken: number; rows: number };
export function rowsIn(
	table: Timetable,
	work: Judgement["work"],
	{ stages }: Registered,
	{ eyes, groundAt }: Pick<Acting, "eyes" | "groundAt">,
): Rows {
	const ground = groundOf(work, table.stage, stages, groundAt);
	const heights = { groundAt: ground, eyes: (who: string) => eyes[who]! };
	const plan = known(stages, table.stage, "stage");
	const view = createView();
	const camera = new PerspectiveCamera();
	camera.aspect = WIDE;
	const all = { spoken: 0, rows: 0 };
	for (let t = table.from + STEP / 2; t < table.to; t += STEP) {
		const said = table.words.find(
			({ who, from, to }) => who !== undefined && from <= t && t < to,
		);
		// (Seen all the same, for the view goes along with what has been before.)
		const scene = sceneAt(table, t);
		const { eye, to, fov } = view.seen(scene, plan, heights);
		if (!said) continue;
		all.spoken += STEP;
		camera.fov = fov;
		camera.position.set(...eye);
		camera.lookAt(...to);
		camera.updateProjectionMatrix();
		camera.updateMatrixWorld();
		const seen = (who: string) => {
			const [x, z] = scene.people.get(who)!.at;
			const at = new Vector3(x, ground(x, z) + eyes[who]!, z).project(camera);
			return Math.max(...at.toArray().map(Math.abs)) <= 1;
		};
		if (inRow(said.who!, scene.people, [eye[0], eye[2]], seen))
			all.rows += STEP;
	}
	return all;
}
