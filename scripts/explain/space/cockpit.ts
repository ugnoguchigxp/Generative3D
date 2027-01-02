import * as T from "three";
import { buildCockpit } from "../../../src/rooms/cockpit";
import { mesh, type Build } from "./shapes";
export const build: Build = async () => {
	const body = new T.Group();
	for (const p of buildCockpit().pieces) {
		if (p.role === "unseen" || p.role === "clear") continue;
		const light = /lamp|dials|white|trim|led|light/.test(p.stuff);
		body.add(
			mesh(
				p.shape,
				light
					? 0xc9dcd9
					: p.role === "wall"
						? 0x788993
						: /screen|black/.test(p.stuff)
							? 0x274757
							: 0x435060,
			),
		);
	}
	return {
		body,
		shot: (view) =>
			view === "panel"
				? {
						inside: true,
						eye: [0.12, 1.32, 0.13],
						to: [0, 0.88, 2.11],
						fov: 68,
					}
				: { inside: true, eye: [0, 1.52, -1.44], to: [0, 0.93, 1.5], fov: 63 },
	};
};
