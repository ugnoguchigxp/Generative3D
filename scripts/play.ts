/** Preview a script in the common theater, with whatever is on the sound shelf. */
import { basename, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { form } from "../src/play";
import { publishTale } from "./play/theater";
import { trackFor } from "./sound/kept";

const root = join(import.meta.dir, "..");
const { positionals } = parseArgs({ allowPositionals: true });
const [from = join(import.meta.dir, "play/morning-coffee.json"), output] =
	positionals;
if (output !== undefined)
	throw new Error(
		"再生画面は全作品で一つです。出力先を省き、表示されたリンクを開いてください。",
	);
const work = await Bun.file(from).json();
// (One with faults has a page as well, which lists them.)
const { data } = form.safeParse(work);
const heard = data && (await trackFor(data, root));
// (Whose voices are only named, and not made yet, is shown as a silent work: feet alone are nothing to wait for.)
const track =
	heard &&
	(heard.voices.length ||
		heard.deeds.length ||
		Object.keys(heard.scenes).length)
		? heard
		: undefined;
const label = basename(from, ".json").replace(/[^\p{L}\p{N}_-]/gu, "-");
const id = label + "-" + Bun.hash(resolve(from)).toString(36);
console.log((await publishTale(root, id, work, track, true)).url);
