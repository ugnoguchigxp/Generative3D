import * as T from "three";
import { planned, shaped } from "../../../src/algorithms/station";
import { mesh, box, type Build } from "./shapes";
export const build: Build = async ([n]) => {
	const body = new T.Group();
	const plan = planned({ ...n!.values, exit: "level" }, 17);
	const built = shaped(plan);
	body.add(mesh(built.shape));
	box(body, [0, -0.33, 0], [200, 0.36, 200], 0x82917f);
	const glass = mesh(built.panes);
	glass.material.transparent = true;
	glass.material.opacity = 0.2;
	body.add(glass);
	const [x, y, z] = plan.houses[0]!.at;
	const deck = plan.platforms[0]!.high;
	return {
		body,
		shot: (view) =>
			view === "at-the-gates"
				? {
						inside: true,
						eye: [x + 1.5, y + 1.58, z - 4.6],
						to: [x, y + 1.2, z],
						fov: 60,
					}
				: view === "above"
					? { eye: [1, 34, 8], to: [0, 0, 4], fov: 58 }
					: n!.key === "station-hall"
						? { eye: [x + 6, 4, z - 19], to: [x, y + 2, z - 4] }
						: {
								inside: true,
								eye: [-12, deck + 1.7, -0.97],
								to: [2, deck + 1.6, -1.9],
								fov: 64,
							},
	};
};
