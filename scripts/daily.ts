/** bun scripts/daily.ts [list | find <words> | show <id> | json <scene-id>] */
import { check, form, type Work } from "../src/play";
import { collections, separate } from "./play/daily";
import data from "./play/daily-remix.json";
import { registered } from "./play/registered";
import { publishTale } from "./play/theater";
import { repositoryRoot } from "./root";
import { situations } from "./write/situations";

const [action = "list", ...words] = process.argv.slice(2);
const query = words.join(" ").trim();
const all = collections.flatMap(({ work }) =>
	work.scenes.map((scene) => separate(work, scene)),
);

async function preview(id: string, work: Work) {
	const { faults } = check(work, registered);
	if (faults.length) throw new Error(faults.map((f) => f.why).join("\n"));
	const { url } = await publishTale(
		repositoryRoot(),
		"daily-" + id,
		work,
		undefined,
		true,
	);
	console.log(work.title, url);
}
if (action === "list" || (action === "find" && query)) {
	const matches = action === "find" ? situations(query, registered) : all;
	for (const work of matches) console.log(work.scenes[0]!.id, work.title);
	if (!matches.length) console.log("該当する作例はありません。");
} else if (action === "show" && !query) {
	for (const { id, work } of collections) await preview(id, work);
} else if ((action === "json" || action === "show") && query) {
	// Keep the finished films out of the source examples used by the writer.
	const remix = form.parse(data);
	const film = remix.scenes.find((s) => query === "remix-" + s.id);
	const work =
		all.find((w) => w.scenes[0]!.id === query) ??
		collections.find((c) => c.id === query)?.work ??
		(query === "remix" ? remix : film && separate(remix, film));
	if (!work) throw new Error(`場面または台本が見つかりません。 ${query}`);
	if (action === "json") console.log(JSON.stringify(work, null, "\t"));
	else await preview(query, work);
} else
	throw new Error(
		"bun scripts/daily.ts list | find 検索語 | show [ID] | json ID",
	);
