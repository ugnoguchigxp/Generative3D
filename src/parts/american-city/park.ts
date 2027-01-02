/** Keep just the street fittings present at the park gates in the portable page. */
import { marketFiles } from "../town/park";
import { fetchProps } from "../models/read";

export const parkProps = () =>
	fetchProps({
		...marketFiles,
		signal: new URL("./assets/signal.glb?no-inline", import.meta.url),
		walk: new URL("./assets/walk.glb?no-inline", import.meta.url),
		fireplug: new URL("./assets/fireplug.glb?no-inline", import.meta.url),
	});
