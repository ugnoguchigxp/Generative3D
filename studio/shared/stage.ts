/** What only the pages read from outside the studio: it draws with three.js. */
export { createMakers } from "../../scripts/play/makers";
export { people, readModel } from "./stage/people";
export { createCaptions } from "../../scripts/play/captions";
export { createFeet, watched } from "../../scripts/play/hearing";
export {
	createShow,
	createSound,
	type Marked,
	type Show,
	type Shown,
	type Sound,
} from "../../src/player";
