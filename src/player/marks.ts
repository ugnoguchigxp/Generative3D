/** Where the marks of a stage are on the picture that is taken of it. */
import { PerspectiveCamera, Vector3 } from "three";
import type { StagePlan } from "../play";
import type { Seen } from "./drawn";
import type { Heights } from "./near";

/** Where a mark is on the picture: 0 to 1 from its left and from its top. */
export type Marked = { mark: string; x: number; y: number };

/** Where the marks are within the camera's picture. */
export function marksIn(
	marks: StagePlan["marks"],
	{ eye, to, fov }: Seen,
	aspect: number,
	groundAt: Heights["groundAt"],
): Marked[] {
	const camera = new PerspectiveCamera(fov, aspect);
	camera.position.set(...eye);
	camera.lookAt(...to);
	camera.updateMatrixWorld();
	return Object.entries(marks).flatMap(
		([
			mark,
			{
				at: [x, z],
			},
		]) => {
			const at = new Vector3(x, groundAt(x, z), z).project(camera);
			return Math.max(Math.abs(at.x), Math.abs(at.y), Math.abs(at.z)) < 1
				? [{ mark, x: (at.x + 1) / 2, y: (1 - at.y) / 2 }]
				: [];
		},
	);
}
