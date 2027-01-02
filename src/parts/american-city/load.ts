/** Only the props that stand on this corner. */
import { townFiles } from "../town/load";
import { fetchProps } from "../models/read";
import type { Furniture } from "../../algorithms/american-city";
const files = {
	signal: new URL("./assets/signal.glb?no-inline", import.meta.url),
	"crossing-go": new URL("./assets/crossing-go.glb?no-inline", import.meta.url),
	walk: new URL("./assets/walk.glb?no-inline", import.meta.url),
	fireplug: new URL("./assets/fireplug.glb?no-inline", import.meta.url),
	lamp: townFiles.lamp,
	planter: townFiles.planter,
	potted: townFiles.potted,
	table: townFiles.table,
	stool: townFiles.stool,
	cabinet: townFiles.cabinet,
	bin: townFiles.bin,
	produce: townFiles.produce,
	crate: townFiles.crate,
	cooler: townFiles.cooler,
} satisfies Record<Furniture["name"], URL>;
export const cityProps = () => fetchProps(files);
