/** Independent everyday scenes. Each collection is also a regular format-2 script. */
import { form } from "../../src/play";
export { separate } from "./separate";
import greetings from "./daily/greetings.json";
import kitchen from "./daily/kitchen.json";
import belongings from "./daily/belongings.json";
import workplace from "./daily/workplace.json";
import weekend from "./daily/weekend.json";

export const collections = Object.entries({
	greetings,
	kitchen,
	belongings,
	workplace,
	weekend,
}).map(([id, data]) => ({ id, work: form.parse(data) }));
