import * as T from "three";
import type { roles } from "../../../src/explain/core/templates/court";
import { evidence } from "../../../src/explain/views/court";
import type { Staging } from "../../../src/explain/core/staging";
import { acting } from "./perform";
import { smooth } from "../../../src/algorithms/vector";
import { headOf } from "../../../src/play/seats";
import type { PersonNow } from "../../../src/play/scene";
import type { Around, PersonDrawn, PropDrawn } from "../../../src/player/drawn";
import { readModel } from "../../../src/people/model";
import { createActors } from "../../../src/acting";
import { makeCrowd, type Extra } from "../../../src/crowd";
import leads from "./court-cast.json";
import { onFree } from "./shapes";
import { seatHeight, benchHeight, daisEdge, type Place } from "./court-room";
import { resources } from "./resources";

type Lead = keyof typeof leads;
type Supporting = Exclude<keyof typeof roles, Lead> | "guard" | "audience";

export type Occupant = Place & { id: string; index: number };

const data = resources(async (_, signal) => {
	const embedded = document.getElementById("court-people")?.textContent;
	if (embedded) return Uint8Array.fromBase64(embedded).buffer;
	if (location.protocol === "file:")
		throw Error("人物データが単体版にありません。");
	const response = await fetch("./models/court-people.bin.gz", { signal });
	if (!response.ok) throw Error("法廷の人物を取得できませんでした。");
	return response.arrayBuffer();
});
function studio(bytes: Uint8Array) {
	const model = readModel(bytes);
	return {
		model,
		actors: createActors(model),
		pending: new Set(Object.values(leads)),
	};
}
let company: ReturnType<typeof studio> | undefined;
export async function courtPeople(signal: AbortSignal) {
	signal.throwIfAborted();
	const cast =
		company ??
		(await data("court-people", signal, async (bytes) => {
			const stream = new Response(bytes).body!.pipeThrough(
				new DecompressionStream("gzip"),
			);
			const raw = await new Response(stream).arrayBuffer();
			signal.throwIfAborted();
			return (company ??= studio(new Uint8Array(raw)));
		}));
	// Give the browser a turn between roles, including when switching away during a cold load.
	for (const person of cast.pending) {
		cast.actors.prepareFace(person);
		cast.pending.delete(person);
		await new Promise((resolve) => setTimeout(resolve, 0));
		signal.throwIfAborted();
	}
	return cast;
}

// Index within the role is stable even when visitors change seats.
const extras: Record<Supporting, Extra[]> = {
	associates: [
		{
			seed: 73814,
			age: "middle",
			sex: -1,
			hair: "bun",
			outfit: "suit",
			coat: "#242532",
			bottom: "#22222e",
		},
		{
			seed: 81761,
			age: "middle",
			sex: 1,
			hair: "part",
			outfit: "suit",
			coat: "#1d1f2a",
			bottom: "#20212d",
		},
	],
	lay: [
		{
			seed: 4715,
			age: "elder",
			sex: 1,
			hair: "receding",
			outfit: "jumper",
			coat: "#446363",
		},
		{
			seed: 6441,
			age: "young",
			sex: -1,
			hair: "bob",
			outfit: "shirt",
			coat: "#b17f66",
		},
		{
			seed: 3589,
			age: "middle",
			sex: 1,
			hair: "part",
			outfit: "suit",
			coat: "#58627b",
		},
		{
			seed: 8243,
			age: "middle",
			sex: -1,
			hair: "bun",
			outfit: "jumper",
			coat: "#796482",
		},
		{
			seed: 3671,
			age: "elder",
			sex: -1,
			hair: "crop",
			outfit: "shirt",
			coat: "#ad9982",
		},
		{
			seed: 9931,
			age: "young",
			sex: 1,
			hair: "crop",
			outfit: "shirt",
			coat: "#4e716e",
		},
	],
	clerk: [
		{
			seed: 471603,
			age: "middle",
			sex: -1,
			hair: "bob",
			outfit: "suit",
			coat: "#705d58",
		},
	],
	guard: [
		{
			seed: 18423,
			age: "middle",
			sex: 1,
			hair: "crop",
			outfit: "uniform",
			coat: "#3766a1",
			bottom: "#232e47",
		},
	],
	audience: [
		{
			seed: 51603,
			age: "middle",
			sex: -1,
			hair: "part",
			outfit: "shirt",
			coat: "#937c6b",
		},
		{
			seed: 66385,
			age: "young",
			sex: 1,
			hair: "crop",
			outfit: "jumper",
			coat: "#564f72",
		},
		{
			seed: 87124,
			age: "elder",
			sex: -1,
			hair: "bun",
			outfit: "shirt",
			coat: "#7a4959",
		},
		{
			seed: 13561,
			age: "middle",
			sex: 1,
			hair: "receding",
			outfit: "suit",
			coat: "#485667",
		},
		{
			seed: 71802,
			age: "young",
			sex: -1,
			hair: "bob",
			outfit: "jumper",
			coat: "#588277",
		},
		{
			seed: 95616,
			age: "elder",
			sex: 1,
			hair: "part",
			outfit: "suit",
			coat: "#64635a",
		},
		{
			seed: 37170,
			age: "young",
			sex: -1,
			hair: "long",
			outfit: "shirt",
			coat: "#a27855",
		},
		{
			seed: 82613,
			age: "middle",
			sex: 1,
			hair: "crop",
			outfit: "jumper",
			coat: "#4f6c81",
		},
	],
	guest1: [
		{
			seed: 41507,
			age: "middle",
			sex: 1,
			hair: "part",
			outfit: "jumper",
			coat: "#365858",
		},
	],
	guest2: [
		{
			seed: 33042,
			age: "young",
			sex: -1,
			hair: "long",
			outfit: "shirt",
			coat: "#925766",
		},
	],
};

function posture(o: Place, seated = 1, rising = false): PersonNow {
	const back = 0.36;
	return {
		at: [o.x + Math.sin(o.angle) * back, o.z + Math.cos(o.angle) * back],
		yaw: o.angle,
		sits: seated
			? {
					kind: "chair",
					on: "chair",
					high: seatHeight,
					how: seated,
					back,
					drawn: 0,
					draws: 0,
					...(rising && { rises: true }),
				}
			: undefined,
	};
}
function react(pose: PersonNow, id: string, t: number) {
	if (id === "counsel") {
		if (t < 4.5)
			pose.use = {
				how: "show",
				what: "paper",
				on: "witness",
				since: t,
				long: 4.5,
			};
		pose.feels = { mood: "grave", before: "calm", how: 1 };
		const since = t - 0.35;
		if (since > 0 && since < 1.1)
			pose.says = {
				since,
				long: 1.1,
				strength: 0.85 * Math.sin((since / 1.1) * 4 * Math.PI) ** 2,
			};
		return;
	}
	const witness = id === "witness";
	const onset = witness
		? evidence.witness
		: id === "judge"
			? evidence.judge
			: evidence.prosecutor;
	const since = t - onset;
	if (witness) {
		pose.looks = {
			at: "paper",
			before: "judge",
			how: smooth(0.5, evidence.reveal, t),
		};
	} else {
		pose.looks = {
			at: "witness",
			before: "counsel",
			how: smooth(0, 0.32, since),
		};
	}
	if (since <= 0) return;
	const long = witness ? 1.55 : 1.25;
	if (since < long)
		pose.startle = {
			how: witness || id === "judge" ? "back" : "flinch",
			since,
			long,
		};
	pose.feels = {
		mood: "surprised",
		before: "calm",
		how: smooth(0, 0.16, since),
		since,
		cue: onset,
	};
	if (!witness || since < long) return;
	const panic = since - long;
	pose.feels = {
		mood: "troubled",
		before: "surprised",
		how: smooth(0, 0.35, panic),
		since: panic,
		was: since,
		cue: onset + long,
	};
	pose.looks = { at: "judge", before: "paper", how: smooth(0, 0.48, panic) };
	if (panic < 2) {
		pose.gesture = { how: "shake-head", since: panic, long: 2 };
		pose.says = {
			since: panic,
			long: 2,
			strength: 0.9 * Math.sin(3 * Math.PI * panic) ** 2,
		};
	} else pose.gesture = { how: "face-palm", since: panic - 2, long: 3 };
}
function highlight(parent: T.Group) {
	const ring = new T.Mesh(
		new T.TorusGeometry(0.18, 0.011, 8, 40),
		new T.MeshBasicMaterial({ color: 0xffbd45 }),
	);
	ring.rotation.x = Math.PI / 2;
	parent.add(ring);
	return ring;
}
export function populate(
	{ model, actors }: Awaited<ReturnType<typeof courtPeople>>,
	body: T.Group,
	occupants: Occupant[],
	paper: PropDrawn,
	speaker: string,
	animate: readonly string[],
	standing: boolean,
	sent: boolean,
	staging?: Staging,
) {
	const group = new T.Group();
	body.add(group);
	const people = new Map<string, PersonDrawn>();
	// Only the explicit supporting cast can enter the shared skin. The camera never changes casting.
	const rest = occupants.filter((o): o is Occupant & { id: Supporting } =>
		Object.hasOwn(extras, o.id),
	);
	const crowd = makeCrowd(
		model,
		rest.map(({ id, index }) => extras[id]![index]!),
	);
	crowd.object.name = "court-crowd";
	crowd.object.castShadow = crowd.object.receiveShadow = true;
	crowd.object.userData.roles = rest.map((o) => o.id);
	group.add(crowd.object);
	onFree(group, () => {
		for (const actor of people.values()) actor.dispose();
		crowd.dispose();
		group.clear();
	});
	rest.forEach((o, i) => {
		crowd.pose(i, posture(o), 0, { groundAt: () => o.y, still: true });
		if (o.id === speaker) highlight(body).position.set(o.x, o.y + 1.53, o.z);
	});
	const seats = new Map<string, Place>();
	for (const o of occupants) {
		if (Object.hasOwn(extras, o.id)) continue;
		if (!Object.hasOwn(leads, o.id))
			throw Error("法廷の配役がありません " + o.id);
		const role = o.id as Lead;
		const player = staging?.cast[role] ?? role;
		const actor = actors.person(leads[player]);
		actor.object.userData.player = player;
		actor.object.name = "court-" + o.id;
		seats.set(o.id, o);
		people.set(o.id, actor);
		group.add(actor.object);
	}
	const ring = people.has(speaker) ? highlight(body) : undefined;
	const eyePoints = new Map<string, T.Vector3>();
	const poses = new Map<string, PersonNow>();
	const secondEye = new T.Vector3();
	const absent = (name: string): never => {
		throw Error("法廷にない対象です " + name);
	};
	const around: Around = {
		still: true,
		groundAt: (x, z) => (z <= daisEdge(x) ? benchHeight : 0),
		seen: (id) => {
			// Before the hands are solved, the other person looks toward the holder's chest.
			if (id === "paper") {
				const who = poses.get("counsel")!.holds ? "counsel" : "defendant";
				const {
					at: [x, z],
					yaw,
				} = poses.get(who)!;
				return new T.Vector3(
					x + 0.35 * Math.sin(yaw),
					0.65 * people.get(who)!.eyes,
					z + 0.35 * Math.cos(yaw),
				);
			}
			const pose = poses.get(id)!;
			const {
				at: [x, z],
				eyes,
			} = headOf(pose, people.get(id)!.eyes);
			return new T.Vector3(x, eyes + seats.get(id)!.y, z);
		},
		prop: (id) => (id === "paper" ? paper : absent(id)),
		lying: absent,
		worn: absent,
		stature: (id) => people.get(id)!.stature!,
		reach: (id) => people.get(id)!.reach!,
		facing: (id) => poses.get(id)!.yaw,
		sits: (id) => !!poses.get(id)?.sits,
		feels: () => undefined,
	};
	let last = -1;
	const presenting = animate.includes("evidence");
	const directed = staging?.events.length ? acting(staging) : undefined;
	function tick(p: number) {
		if (last === p) return;
		const duration = directed?.duration ?? (presenting ? evidence.duration : 2);
		const t = p * duration;
		if (presenting || directed?.extras) {
			rest.forEach((o, i) => {
				const at =
					(directed?.extras?.at ?? evidence.prosecutor) +
					(directed ? 0.125 : 0.14) * (i % 7);
				const long = directed?.extras?.long ?? 1.7;
				const since = t - at;
				const previous = last * duration - at;
				if (
					(since <= 0 && previous <= 0) ||
					(since >= long && previous >= long)
				)
					return;
				const pose = posture(o);
				if (since > 0 && since < long)
					pose.startle = {
						how: directed || i % 3 ? "flinch" : "back",
						since,
						long,
					};
				crowd.pose(i, pose, 0, { groundAt: () => o.y, still: true });
			});
		}
		const up = animate.includes("pose")
			? standing
				? p
				: 1 - p
			: Number(standing);
		const giving = animate.includes("give");
		const owner = sent ? "defendant" : "counsel";
		const other = sent ? "counsel" : "defendant";
		const holder = giving && p < 0.5 ? other : owner;
		for (const [id, seat] of seats) {
			const pose = posture(
				seat,
				id === "witness" ? 1 - up : 1,
				id === "witness" && standing,
			);
			pose.looks = { at: id === "witness" ? "judge" : "witness", how: 1 };
			if (id === "witness" && animate.includes("testify") && p > 0 && p < 1)
				pose.says = {
					since: 2 * p,
					long: 2,
					strength: 0.84 * Math.sin(5 * Math.PI * p) ** 2,
				};
			if (id === holder) pose.holds = "paper";
			if (id === "defendant" && id === holder) pose.turned = true;
			if (giving && (id === owner || id === other))
				pose.hands = {
					act: id === owner ? "take" : "give",
					with: id === owner ? other : owner,
					what: "paper",
					how: p,
					grasp: 0.5,
					before: [-0.28, 0],
					...(id === "defendant" && { turned: true }),
				};
			if (presenting) react(pose, id, t);
			directed?.poseAt(pose, id, t);
			poses.set(id, pose);
		}
		for (const [id, actor] of people) {
			const moving =
				!!directed ||
				presenting ||
				animate.includes("pose") ||
				(id === "witness" && animate.includes("testify")) ||
				(giving && (id === owner || id === other));
			if (last >= 0 && !moving) continue;
			// Hold the witness's idle pose for the silent beat. The gaze still follows the paper.
			const second =
				presenting && id === "witness"
					? Math.max(t, evidence.witness)
					: moving
						? t
						: 0;
			actor.stand(poses.get(id)!, second, around);
			actor.object.updateMatrixWorld(true);
			const eye = eyePoints.get(id) ?? new T.Vector3();
			actor.object.getObjectByName("left_eye")!.getWorldPosition(eye);
			actor.object.getObjectByName("right_eye")!.getWorldPosition(secondEye);
			eye.lerp(secondEye, 0.5);
			eyePoints.set(id, eye);
			if (id === speaker && ring) ring.position.copy(eye).setY(eye.y + 0.25);
		}
		people.get(holder)!.hands(paper.object.matrix);
		paper.object.matrixWorldNeedsUpdate = true;
		last = p;
	}
	return { tick, eyePoints };
}
