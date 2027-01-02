/** An entrance into a room. Furniture and paths were laid out with the leaf fully open. */
import { wallAt } from "../../algorithms/rooms";
import type { Way } from "../../play";
import { waysOf } from "../ways";
import type { RoomStage } from "./plan";

export function withEntrance(
	{ planned, placed, stage }: RoomStage,
	open: boolean,
): RoomStage | undefined {
	const index = planned.walls.findIndex((wall) =>
		wall.openings.some((it) => it.is === "door"),
	);
	const door = planned.walls[index]?.openings.find((it) => it.is === "door");
	if (!door || door.open !== 1 || door.head !== "flat") return;
	const { wide, high, kind, at, stuff = planned.finish.trim } = door;
	if (
		!["panelled", "flush", "plank"].includes(kind) ||
		wide < 0.8 ||
		wide > 1.2 ||
		high < 1.95
	)
		return;
	const wall = wallAt(planned, index);
	const pulls = placed.pull;
	// Stay just off centre, away from the open leaf. Turn only after clearing the jambs.
	const floor = (z: number) => wall.on(at + 0.05, z);
	const threshold = floor(0.44);
	if (placed.free(threshold) < 0.27) return;
	const ways: Way[] = [];
	for (const name of ["inside-door", "floor-middle"]) {
		const path = waysOf(
			{ start: { at: threshold }, end: stage.marks[name]! },
			planned.outline,
			placed.free,
		)?.[0];
		if (!path) return;
		ways.push({
			between: ["outside-door", name],
			by: [floor(0), threshold, ...(path.by ?? [])],
			through: "door",
		});
	}
	return {
		placed,
		planned: {
			...planned,
			// Keep the threshold and the hall. The fixture supplies the frame and the moving leaf.
			walls: planned.walls.map((side, i) =>
				i !== index
					? side
					: {
							...side,
							openings: side.openings.map((it) =>
								it === door ? { ...it, kind: "none" as const, open: 0 } : it,
							),
						},
			),
		},
		stage: {
			...stage,
			marks: {
				...stage.marks,
				"outside-door": {
					means: "In the hall, facing the door to push it open and walk in",
					at: floor(-0.48),
					spot: floor(0),
					tight: true,
				},
			},
			fixtures: {
				...stage.fixtures,
				door: {
					means: pulls
						? "Push from outside-door or pull from inside-door, then walk through"
						: "Push this door open from outside-door before walking into the room",
					prop: "room-door",
					values: { wide, high, kind, stuff },
					by: pulls ? ["outside-door", "inside-door"] : ["outside-door"],
					...(pulls && { pullFrom: "inside-door" }),
					at: wall.on(at),
					yaw: wall.turn,
					closed: true,
					high: 0,
					...(open && { on: ["morning", "day", "evening", "night"] }),
				},
			},
			ways: [...stage.ways, ...ways],
			shots: {
				...stage.shots,
				"at-the-handle": {
					means: "From the hinge side, close to the hand pulling the door open",
					eye: wall.at(at - 1.35, 1.38, 2.28),
					to: wall.at(at + 0.28, 1.12, 0.28),
					fov: 34,
				},
				"at-the-door": {
					means: "From inside the room, looking towards the hall",
					eye: wall.at(at + 0.95, 1.32, 4.3),
					to: wall.at(at, 0.96, 0.6),
					fov: 45,
				},
			},
		},
	};
}
