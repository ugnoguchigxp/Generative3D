/**
 * Two of the five games that Lee Sedol and AlphaGo played in Seoul in March 2016, stone by stone: two letters for each, its
 * column from the left and its row from above, black first. (Of the public records, only where the stones went.)
 */
const SECOND =
	"pddpcdqpopoqnqpqcnfqmpqnicdjpoqocpcqbqcobpbodobndqepdrcmjpcgedqfqepfndpiojoinjmhgpgqdndmfohphoeoenfnemelfmgnflgoekdkdlclehdipjqirfrgkdhnomrerdsffigkhminhlkokpgcdfidjcgedgcfchbhdhbihdhegdfdhcfeecghfcgiiihkikilimijjljjifkmklljlklolikjcicjmjnrmrlqlpmqnplrlmkhhgqcqdrcpcsdggcebdqbhijghjobpbpanbdeeegjhhejnfmfmerkfhelnhnglglhmgogkgnijhnakimijincmbodmcockrmsioipjojnirhrqlrlqmrmaobmlnknmobeaeafadmalaoaddbglbpnonercrfpiqhqqjrjks";
const FOURTH =
	"pddpcdqpopoqnqpqcnfqmppoiqechdcgedcjdcbpncqiepeodkfpckdjejeifiehfhbjfkfgggffgfmcmdlcnbidhcjgpjpiojoininhmhngmgminjmflinendmjlfmkmenflhqjkkikjighhjgehefdfckijjljkhjhmlnkolokpkplqknlkjiirkompgqlcpcooerlskrjhgijkmgifjjlklglflgmcheeebbgdgegenfodfdhimhkbnifgdfehfihbhcihogoorrgdncqprqrrfqgqfjcgrsfsesgrdblbkakclhninhpfreresdsahaikdiekckbgkibqhrhqsrsohslofsjninjoojp";

const LINES = 19;
/** Where each stone went: its column from the left, and on with the rows below. */
const read = (letters: string) =>
	Array.from({ length: letters.length / 2 }, (_, i) => {
		const [x, y] = [0, 1].map((k) => letters.charCodeAt(2 * i + k) - 97);
		return y! * LINES + x!;
	});
export const second = read(SECOND);
export const fourth = read(FOURTH);

const neighbours = Array.from({ length: LINES * LINES }, (_, at) => {
	const [x, y] = [at % LINES, Math.floor(at / LINES)];
	return [
		...(x ? [at - 1] : []),
		...(x < LINES - 1 ? [at + 1] : []),
		...(y ? [at - LINES] : []),
		...(y < LINES - 1 ? [at + LINES] : []),
	];
});
/** All that is joined to a stone, if there is no free place left beside any of it. */
function taken(board: Uint8Array, at: number): number[] | undefined {
	const colour = board[at];
	const group = [at];
	const seen = new Set(group);
	for (const one of group)
		for (const next of neighbours[one]!) {
			if (!board[next]) return undefined;
			if (board[next] !== colour || seen.has(next)) continue;
			seen.add(next);
			group.push(next);
		}
	return group;
}
/** What lies on each place after so many stones: nothing (0), a black one (1) or a white one (2). */
export function playedTo(game: readonly number[], many: number) {
	const board = new Uint8Array(LINES * LINES);
	for (const [i, at] of game.slice(0, many).entries()) {
		board[at] = 1 + (i % 2);
		for (const next of neighbours[at]!)
			if (board[next] && board[next] !== board[at])
				for (const gone of taken(board, next) ?? []) board[gone] = 0;
	}
	return board;
}
/** The same game, turned and mirrored: one of the eight ways round a board. */
export const mirrored = (game: readonly number[], way: number) =>
	game.map((at) => {
		let [x, y] = [at % LINES, Math.floor(at / LINES)];
		if (way & 1) x = LINES - 1 - x;
		if (way & 2) y = LINES - 1 - y;
		return way & 4 ? x * LINES + y : y * LINES + x;
	});
