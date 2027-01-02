import { createLaboratory } from "../../src/stages/india/laboratory";
import { viewer } from "./viewer";

await viewer(
	"laboratory",
	{
		laboratory: [
			"CALCUTTA   ·   IACS",
			"カルカッタの実験室",
			"室内は配置の一案。台の左に光源、中央に試料、手前に観察者の接眼部を置いています。",
		],
	},
	() => createLaboratory(),
);
