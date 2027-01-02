import { drive, example } from "./car";

// Compact snapshots for the offline lesson. The full GLB keeps 3D wheel and camera poses.
export async function trials() {
	const results = [];
	for (const steer of [0.25, 0, -0.25]) {
		for (const friction of [0.8, 0.35]) {
			const run = await drive(example(steer, friction));
			const track = run.frames
				.filter((_, i) => i % 5 === 0)
				.map(({ poses, angles }) => {
					const p = poses[0]!;
					const [x, y, z, w] = [p[3]!, p[4]!, p[5]!, p[6]!];
					const heading = Math.atan2(
						2 * (w * y - x * z),
						1 - 2 * (y * y + z * z),
					);
					return [p[0]!, -p[2]!, heading, ...angles].map((v) =>
						Math.round(v * 1000),
					);
				});
			results.push({ steer, friction, track });
		}
	}
	return results;
}
