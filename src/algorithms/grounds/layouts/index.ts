import { court, tent } from "./court";
import type { Layout } from "./kind";
import { mainStreet } from "./main-street";
import { park } from "./park";
import { pond } from "./pond";
import { quay } from "./quay";
import { river } from "./river";
import { square } from "./square";
import { steps } from "./steps";
import { street } from "./street";

export type * from "./kind";
export const layouts = {
	square,
	street,
	"main-street": mainStreet,
	steps,
	quay,
	park,
	river,
	pond,
	court,
	tent,
} satisfies Record<string, Layout>;
export type LayoutName = keyof typeof layouts;
