/** A leather patch fitted to the left eye using the same measurements as spectacles. */
import { Vector3 } from "three";
import { swatch } from "../extras-art";
import { type Bind, builder } from "../extras-mesh";

export function eyePatch(
	hold: Bind,
	place: (angle: number, scale: number) => Vector3,
	ear: Vector3,
	bridge: Vector3,
) {
	const { art, at } = swatch(["#29242a", "#17151a", "#af8b51"]);
	const mesh = builder();
	const skin = (index: number) => ({
		bind: () => hold,
		uv: () => at(index),
		line: 0.25,
	});
	const rows = [0, 0.55, 0.98].map((scale) =>
		Array.from({ length: 24 }, (_, i) => {
			const p = place((Math.PI * i) / 12, scale);
			p.z += 0.005 * (1 - scale * scale);
			return p;
		}),
	);
	mesh.loft(rows, { closed: true, toward: new Vector3(0, 0, 1), ...skin(0) });
	mesh.tube(rows[2]!, 0.002, 6, { loop: true, ...skin(1) });
	const outer = place(0.2, 1);
	const inner = place(2.55, 1);
	mesh.tube(
		[
			outer,
			outer.clone().add(new Vector3(0.012, 0.005, -0.01)),
			ear.clone().add(new Vector3(0.003, 0.023, 0.023)),
			ear.clone().add(new Vector3(0, 0.019, -0.012)),
		],
		0.0034,
		6,
		skin(1),
	);
	mesh.tube(
		[
			inner,
			bridge.clone().add(new Vector3(0, 0.023, 0.005)),
			bridge.clone().add(new Vector3(-0.033, 0.051, -0.003)),
			bridge.clone().add(new Vector3(-0.063, 0.068, -0.046)),
		],
		0.0034,
		6,
		skin(1),
	);
	for (const p of [inner, outer])
		mesh.ball(
			p,
			[
				new Vector3(0.003, 0, 0),
				new Vector3(0, 0.003, 0),
				new Vector3(0, 0, 0.003),
			],
			5,
			8,
			skin(2),
		);
	return mesh.piece("eyePatch", art);
}
