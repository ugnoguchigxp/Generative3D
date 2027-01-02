import { vi } from "bun:test";
import { cast } from "../film/cast";
import { Vector3 } from "three";
import type { riding } from "../film/riding";

// Use the live skeleton, clothes and IK. jsdom has no brush for the painted
// textures, which are covered by the Chromium renders.
export function textureBrush() {
	return vi
		.spyOn(HTMLCanvasElement.prototype, "getContext")
		.mockImplementation(
			(() =>
				new Proxy({}, { get: () => () => ({}), set: () => true })) as never,
		);
}
export async function performer(
	role: Parameters<Awaited<ReturnType<typeof cast>>>[0],
) {
	const painter = textureBrush();
	try {
		return (await cast())(role);
	} finally {
		painter.mockRestore();
	}
}

/** Compare the actual ribbon vertices to each hand and bit, in the saddle frame. */
export function contactError(
	pair: Pick<ReturnType<typeof riding>, "links" | "object">,
	player: Awaited<ReturnType<typeof performer>>,
) {
	let error = 0;
	for (const [i, side] of (["left", "right"] as const).entries()) {
		const { rein, iron, bit } = pair.links[i]!;
		const p = rein.geometry.getAttribute("position");
		const mid = (n: number) =>
			new Vector3()
				.fromBufferAttribute(p, n)
				.lerp(new Vector3().fromBufferAttribute(p, n + 1), 0.5);
		const grip = player.bearings[side];
		const at = (bone: string, v: Vector3) =>
			pair.object.worldToLocal(
				player.actor.object
					.getObjectByName(side + "_" + bone)!
					.localToWorld(v.clone()),
			);
		error = Math.max(
			error,
			mid(0).distanceTo(bit),
			mid(p.count - 2).distanceTo(at("hand", grip.palm)),
			iron.position
				.clone()
				.add(new Vector3(0, 0.006, 0))
				.distanceTo(at("foot", grip.sole)),
		);
	}
	return error;
}
