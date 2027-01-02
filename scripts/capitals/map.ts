import type { Capital } from "../../src/algorithms/grounds/capitals";
import {
	blockAt,
	blockLength,
	streetPlan,
} from "../../src/algorithms/grounds/capitals/street";
import {
	promenade,
	type Choice,
} from "../../src/algorithms/grounds/capitals/promenade";

type Walk = ReturnType<typeof promenade>;
const trace = (walk: Walk, dz: number) =>
	"M" + walk.line.map(([u, v]) => u + " " + (v + dz)).join("L");

/** A north-up map using the same clearances as the collision checks. */
export function streetMap() {
	const panel = document.querySelector<HTMLElement>("#map")!;
	const chart = panel.querySelector("svg")!,
		ink = chart.querySelector("#roads")!,
		arrow = chart.querySelector("#you")!;
	let town: Capital | undefined,
		centre: number | undefined,
		via: Choice | undefined,
		current: Walk | undefined,
		onward = "";
	function update(
		p: Capital,
		x: number,
		z: number,
		yaw: number,
		choice: Choice,
		active?: Walk,
	) {
		const n = blockAt(z);
		if (p !== town || n !== centre || choice !== via) {
			town = p;
			centre = n;
			via = choice;
			const streets = [];
			for (let j = n - 1; j <= n + 1; j++) {
				const dz = (n - j) * blockLength;
				const { routes } = streetPlan(p, j);
				for (const [a, b, c, d] of routes)
					streets.push(
						"M" + a + " " + (b + dz) + "H" + c + "V" + (d + dz) + "H" + a + "Z",
					);
			}
			ink.setAttribute("d", streets.join(""));
			onward = trace(
				promenade(p, [0, -(n + 0.5) * blockLength], choice),
				-blockLength,
			);
			current = undefined;
		}
		// From a side lane the walker must finish that lane before the next choice takes effect.
		if (!active || current !== active) {
			current = active ?? promenade(p, [x, z], choice);
			chart
				.querySelector("#course")!
				.setAttribute("d", trace(current, 0) + onward);
		}
		const local = z + n * blockLength;
		chart.setAttribute("viewBox", [-55, local - 58, 110, 94].join(" "));
		arrow.setAttribute(
			"transform",
			"translate(" +
				x +
				" " +
				local +
				") rotate(" +
				(yaw * 180) / Math.PI +
				")",
		);
	}
	return { panel, update };
}
