/** Reads a motion that was recorded, as BVH: where every joint is, and how it is turned, in each of its frames. */
import { Quaternion, Vector3 } from "three";

/** Metres of a unit in which the recordings of Carnegie Mellon are told. */
const UNIT = 0.0564444;
const AXES = {
	X: new Vector3(1, 0, 0),
	Y: new Vector3(0, 1, 0),
	Z: new Vector3(0, 0, 1),
};
type Joint = { name: string; up: number; off: Vector3; channels: string[] };
export type Recorded = {
	frames: number;
	/** Seconds of one. */
	every: number;
	at(name: string, frame: number): Vector3;
	turn(name: string, frame: number): Quaternion;
	/** How long it is from a joint to the one that it hangs on. */
	long(name: string): number;
};

export function recorded(text: string): Recorded {
	const [head, body] = text.split(/^MOTION\s*$/m) as [string, string];
	const joints: Joint[] = [];
	const open: number[] = [];
	for (const line of head.split("\n")) {
		const [word, ...rest] = line.trim().split(/\s+/);
		const last = joints.at(-1)!;
		if (word === "ROOT" || word === "JOINT" || word === "End")
			joints.push({
				name: word === "End" ? `${last.name}_end` : rest[0]!,
				up: open.at(-1) ?? -1,
				off: new Vector3(),
				channels: [],
			});
		else if (word === "{") open.push(joints.length - 1);
		else if (word === "}") open.pop();
		else if (word === "OFFSET")
			last.off.set(...(rest.map(Number) as [number, number, number]));
		else if (word === "CHANNELS") last.channels = rest.slice(1);
	}
	const lines = body.trim().split("\n");
	const every = Number(lines[1]!.split(":")[1]);
	const rows = lines.slice(2).map((it) => it.trim().split(/\s+/).map(Number));
	const index = new Map(joints.map(({ name }, i) => [name, i]));
	const solved = rows.map((row) => {
		let n = 0;
		const ats: Vector3[] = [];
		const turns: Quaternion[] = [];
		for (const { up, off, channels } of joints) {
			const at = off.clone();
			const turn = new Quaternion();
			for (const channel of channels) {
				const much = row[n++]!;
				const axis = channel[0] as "X" | "Y" | "Z";
				if (channel.endsWith("position"))
					at.setComponent("XYZ".indexOf(axis), much);
				else
					turn.multiply(
						new Quaternion().setFromAxisAngle(
							AXES[axis],
							(much * Math.PI) / 180,
						),
					);
			}
			if (up >= 0) {
				at.applyQuaternion(turns[up]!).add(ats[up]!);
				turn.premultiply(turns[up]!);
			}
			ats.push(at);
			turns.push(turn);
		}
		return { ats: ats.map((it) => it.multiplyScalar(1)), turns };
	});
	const of = (name: string) => {
		const i = index.get(name);
		if (i === undefined) throw new Error(`no joint ${name}`);
		return i;
	};
	return {
		frames: rows.length,
		every,
		at: (name, frame) =>
			solved[frame]!.ats[of(name)]!.clone().multiplyScalar(UNIT),
		turn: (name, frame) => solved[frame]!.turns[of(name)]!.clone(),
		long: (name) => joints[of(name)]!.off.length() * UNIT,
	};
}
