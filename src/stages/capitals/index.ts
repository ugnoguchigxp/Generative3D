import { Group } from "three";
import { createCapitalPlace } from "../../places/capitals/scene";
import type { capitalSetting } from "./plan";
export { settingsFor } from "./ground";
export { capitalSetting } from "./plan";
/** Scene and actors share stage coordinates. Lighting, lens and time belong to the host shot. */
export async function createCapitalStage(
	cut: ReturnType<typeof capitalSetting>,
	stock?: Parameters<typeof createCapitalPlace>[1],
) {
	const town = await createCapitalPlace(cut.site, stock);
	const group = new Group(),
		actors = new Group();
	group.add(town.group, actors);
	return {
		group,
		actors,
		plan: cut.plan,
		groundAt: town.groundAt,
		view: town.view,
		dispose() {
			group.removeFromParent();
			actors.clear();
			town.dispose();
		},
	};
}
