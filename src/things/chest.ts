import { boxValues, makeBox } from "./kit/box";
import { thing } from "./kit/thing";

export const chest = thing({
	means:
		"A hinged box for storage, treasure, jewellery, cards or goods, with an optional lock and cloth lining",
	values: boxValues,
	make: (ask) => makeBox(ask),
});
