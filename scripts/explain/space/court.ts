import * as T from "three";
import { letter } from "../../../src/things/letter";
import { findNode } from "../../../src/explain/core/scenario";
import { evidenceAt } from "../../../src/explain/views/court";
import { shotAt } from "../../../src/explain/core/staging";
import { held } from "../../../src/props/made";
import { courtPeople, populate, type Occupant } from "./court-people";
import {
	room,
	seatOf,
	group,
	furnish,
	galleryRows,
	judgePlace,
	type Place,
} from "./court-room";
import { free, type Build, type Shot } from "./shapes";
const pi = Math.PI;
export const build: Build = async (_, s, signal) => {
	const company = await courtPeople(signal);
	signal.throwIfAborted();
	const body = new T.Group();
	const speaker = String(s.nodes[0]!.values.speaker);
	const western = s.staging?.stage === "frontier";
	const front = room(body, speaker, western);
	if (western) (await import("./frontier")).town(body, front);
	const places = new Map<string, Place>();
	const occupants: Occupant[] = [];
	const visitor = (seat: string) =>
		s.nodes.find((n) => n.values.seat === seat)?.id;
	function place(
		id: string | undefined,
		x: number,
		z: number,
		angle: number,
		y = 0,
		seat?: string,
	) {
		const spot = { x, z, y, angle };
		if (seat) places.set(seat, spot);
		if (!id) return;
		const chair = seatOf(id);
		if (chair) furnish(group(body, [x, y, z], angle, id + "-chair"), chair);
		if (!places.has(id)) places.set(id, spot);
		occupants.push({
			...spot,
			id,
			index: occupants.filter((o) => o.id === id).length,
		});
	}
	for (let i = -4; i <= 4; i++) {
		const { x, y, z, angle } = judgePlace(i);
		place(
			i === 0 ? "judge" : Math.abs(i) === 1 ? "associates" : "lay",
			x,
			z,
			angle,
			y,
			i === 0 ? "judgeSeat" : undefined,
		);
	}
	places.set("laySeat", places.get("lay")!);
	place("clerk", 0, -2.14, 0);
	place("prosecutor", -3.38, 0.15, pi / 2, 0, "prosecutorSeat");
	place("counsel", 3.38, -0.34, -pi / 2, 0, "counselSeat");
	place("defendant", 3.38, 0.64, -pi / 2);
	place("witness", 0, 1.41, pi, 0, "witnessSeat");
	const [first, back] = galleryRows;
	place("guard", -3.48, back.z, pi, 0, "guardSeat");
	for (const row of galleryRows)
		for (const x of row.fixed) place("audience", x, row.z, pi);
	for (const [seat, x, z] of [
		["A", -1.32, first.z],
		["B", 1.32, first.z],
		["C", 1.32, back.z],
	] as const)
		place(visitor(seat), x, z, pi, 0, seat);
	const paper = group(body, [0, 0, 0]);
	paper.name = "court-paper";
	paper.matrixAutoUpdate = false;
	const sheet = letter({ wide: 0.19, deep: 0.26 });
	const { grips, middle, uses } = held(sheet)!;
	furnish(group(paper, [0, -middle, 0], pi), sheet);
	// Actors set shadow flags for individual layers of skin, hair, glasses and outlines.
	body.traverse((o) => {
		if (o instanceof T.Mesh) {
			o.castShadow = o.parent !== front;
			o.receiveShadow = true;
		}
	});
	const standing = findNode(s, "witness").values.pose === "standing";
	const sent = findNode(s, "paper").values.owner === "defendant";
	const draw = () => {
		const cast = populate(
			company,
			body,
			occupants,
			{
				object: paper,
				grips,
				uses,
				lies: middle,
				floats: 0,
				bulks: () => [],
				dispose: () => free(paper),
			},
			speaker,
			s.motion ?? [],
			standing,
			sent,
			s.staging,
		);
		cast.tick(s.progress);
		return cast;
	};
	let cast: ReturnType<typeof draw>;
	try {
		cast = draw();
	} catch (error) {
		free(body);
		throw error;
	}
	const { eyePoints } = cast;
	let progress = s.progress;
	function tick(p: number) {
		progress = p;
		cast.tick(p);
	}
	function shot(view: string): Shot {
		const cut =
			view === "follow" && s.staging?.shots.length
				? shotAt(s.staging, progress)
				: undefined;
		if (cut?.shot[0] === "room") view = "wide";
		front.visible = view !== "wide" && view !== "above";
		if (view === "follow") {
			// Keep the camera on the seat as the actor recoils, so the movement reads in frame.
			const role = cut?.shot[0] ?? evidenceAt(progress).role;
			const { x, y, z, angle } = places.get(role)!;
			const dx = Math.sin(angle),
				dz = Math.cos(angle);
			const paper = role === "counsel";
			const side = role === "witness" ? 0.69 : paper ? -0.7 : 0.24;
			const height =
				cut && cut.shot[1] === "close"
					? (eyePoints.get(role)?.y ?? y + 1.21)
					: y + 1.21;
			const zoom =
				cut?.shot[1] === "push"
					? 1 - 0.28 * cut.fraction ** 2 * (3 - 2 * cut.fraction)
					: cut?.shot[1] === "close"
						? 0.78
						: 1;
			const hands = paper && cut?.shot[1] !== "close";
			return {
				eye: [
					x + dx * 1.42 - dz * side,
					height + 0.08,
					z + dz * 1.42 + dx * side,
				],
				to: [x + dx * 0.15, height - (hands ? 0.17 : 0.11), z + dz * 0.15],
				frame: hands
					? [1.14 * zoom, (cut ? 1.07 : 0.96) * zoom]
					: [0.92 * zoom, 0.8 * zoom],
			};
		}
		if (view === "above")
			return { eye: [0, 13, 0.02], to: [0, 0, 0], frame: [11.8, 10.8] };
		if (view === "gallery")
			return { eye: [0, 3.28, -2.4], to: [0, 0.94, 3.8], frame: [10.05, 3.65] };
		if (view === "wide" && western)
			return { eye: [0, 7.5, 17.4], to: [0, 2.42, -1.2], frame: [17, 14.1] };
		if (view === "wide")
			return {
				eye: [0, 9.8, 15.8],
				to: [0, 0.56, -0.16],
				frame: [15.1, 10.75],
			};
		const [kind, id] = view.split("-") as [string, string];
		const { x, y, z, angle } = places.get(id)!;
		const dx = Math.sin(angle),
			dz = Math.cos(angle);
		const eyes = eyePoints.get(id);
		const eyeY = eyes?.y ?? y + 1.21;
		const cx = eyes?.x ?? x + dx * 0.078,
			cz = eyes?.z ?? z + dz * 0.078;
		if (kind === "from") {
			// Beside the witness's shoulder, clear of the head even midway through standing.
			if (id === "witnessSeat")
				return {
					eye: [x + 0.34, eyeY, z - 0.27],
					to: [0, 0.1, -3.9],
					inside: true,
					fov: 74,
				};
			return {
				eye: [cx + dx * 0.14, eyeY, cz + dz * 0.14],
				to: id === "witness" ? [0, 1.54, -3.9] : [0, 1, 0.6],
				inside: true,
				fov: 72,
			};
		}
		if (id === "witnessSeat")
			return { eye: [1.85, 1.68, -0.8], to: [0, 0.77, 0.66], fov: 46 };
		const close = eyes ? 1.12 : 1.62;
		return {
			eye: [
				cx + dx * close + dz * 0.28,
				eyeY + 0.115,
				cz + dz * close - dx * 0.28,
			],
			// Leave room above the speaker's head for the marker.
			to: [cx, eyeY - (speaker === id ? 0.064 : 0.126), cz],
			fov: 39,
		};
	}
	return { body, shadows: true, tick, shot };
};
