import type { Element3D } from "../../src/explain/core/scenario";
import { hallItems } from "../../src/explain/core/templates/hall-items";
export const files = [
	...Object.values(hallItems).map(({ asset }) => asset),
	"airliner",
	"bridges-walk",
	"bridges-town",
	"bridges-lines",
];
export const fileFor = (n: Element3D) =>
	n.key === "airliner"
		? "airliner"
		: n.values.scene === "old-town"
			? "bridges-walk"
			: n.values.scene === "to-lines"
				? "bridges-town"
				: "bridges-lines";
