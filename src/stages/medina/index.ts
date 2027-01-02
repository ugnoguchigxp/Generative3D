import { Group } from "three";
import { createMedinaPlace } from "../../places/medina/scene";
import type { MedinaModels } from "../../parts/medina/three";
import { study, studyValues } from "./study";
import { medinaSetting } from "./plan";
export { medinaSetting, studyValues };

/** A theatre shot owns one fixed cut. The actor group's origin is that used by every mark and shot. */
export async function createMedinaStage(
	cut: ReturnType<typeof medinaSetting>,
	stock?: MedinaModels,
) {
	const { world, centre, site, plan } = cut;
	const place = await createMedinaPlace(world, study(world.profile), stock);
	place.view(site.at, centre, true);
	place.settle();
	const group = new Group(),
		actors = new Group();
	place.group.position.set(-centre[0], 0, -centre[1]);
	group.add(place.group, actors);
	let opening = 1;
	const inside = site.part === "study" || site.part === "darkroom";
	function setDoor(amount: number) {
		if (!inside || !place.setDoor(site.at, site.plot, amount))
			throw new RangeError("この舞台に書斎の扉がありません");
		opening = amount;
	}
	if (site.part === "darkroom") setDoor(0);
	return {
		group,
		actors,
		plan,
		night: place.night,
		setDoor,
		get room() {
			return inside ? studyValues(world.profile, opening) : undefined;
		},
		groundAt: (x: number, z: number) =>
			inside && opening < 1 && x >= -4.18 && x <= -2.27 && Math.abs(z) < 0.95
				? undefined
				: place.groundAt(x + centre[0], z + centre[1]),
		get lamps() {
			return place.lamps.map(
				([x, y, z]) => [x - centre[0], y, z - centre[1]] as const,
			);
		},
		dispose() {
			group.removeFromParent();
			actors.clear();
			place.dispose();
		},
	};
}
