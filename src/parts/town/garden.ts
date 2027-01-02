/** The standalone page carries just these two props. The complete street catalogue
 * also names models that share their filenames with props in other districts. */
import { fetchProps } from "../models/read";

export function gardenProps(lamps: boolean) {
	const planter = new URL("./assets/planter.glb?no-inline", import.meta.url);
	return lamps
		? fetchProps({
				planter,
				lamp: new URL("./assets/lamp.glb?no-inline", import.meta.url),
			})
		: fetchProps({ planter });
}
