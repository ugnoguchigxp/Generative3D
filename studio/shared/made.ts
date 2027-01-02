/** What the pages know of models that an AI makes: they are run in a cage, and drawn by the page. */
export {
	askedFor,
	between,
	captioned,
	fewDoubts,
	firstValues,
	written,
	type Described,
	type Model,
	type Moment,
	type Param,
	type Per,
	type Plan,
	type Values,
	type View,
} from "../../scripts/made/forms";
export { redrawnWith } from "../../scripts/made/cage";
export { cameraFor, openScene, type Shown } from "../../scripts/made/player";
export { placed, sheetOf } from "../../scripts/made/picture";
export {
	numbersOf,
	openProgram,
	ProgramError,
	tried,
	type Program,
} from "../../scripts/made/program";
