/**
 * What stands in the street of a frontier town and is too much for a few values: builds it in Blender, packs it and
 * checks the files (../props.ts).
 *   bun scripts/frontier/make.ts [name...] [--work <directory>]
 * ../look.ts takes their pictures.
 */
import { makeProps, type Spec } from "../props";

const specs = {
	wagon: { size: [1.95, 2.62, 5.25], loose: 0.12, share: 0.3 },
	stagecoach: { size: [2.0, 2.6, 5.0], loose: 0.12, share: 0.3 },
	// (Its vane is behind its tower and its wheel before it.)
	windpump: { size: [2.5, 10.2, 3.0], loose: 0.8, share: 0.3 },
	saddle: { size: [0.62, 1.0, 0.78], loose: 0.06, share: 0.3 },
} satisfies Record<string, Spec>;

await makeProps("frontier", specs, 32_000);
