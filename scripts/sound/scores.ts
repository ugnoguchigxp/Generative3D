/**
 * The works that are heard, by the names that ../sound.ts goes by. What is heard of a new tale is told in JSON, beside
 * its script (scripts/play/tales/<tale>/score.json), and is here by itself: nothing is added to this file.
 */
import { join } from "node:path";
import { repositoryRoot } from "../root";
import { archimedes } from "./archimedes";
import { beeMap } from "./bee-map";
import { circleAndCross } from "./circle-and-cross";
import { cleverHans } from "./clever-hans";
import { ether } from "./ether";
import { eightBarrels } from "./eight-barrels";
import { faraday } from "./faraday";
import { fiveFeebleBlasts } from "./five-feeble-blasts";
import { fourthLaunch } from "./fourth-launch";
import { gameBoyAndProteins } from "./game-boy-and-proteins";
import { hairyPatients } from "./hairy-patients";
import { hisashige } from "./hisashige";
import { mendeleev } from "./mendeleev";
import { pretendingToBeHuman } from "./pretending-to-be-human";
import type { Score } from "./score";
import { sevenBridges } from "./seven-bridges";
import { showMeItMoves } from "./show-me-it-moves";
import { socrates } from "./socrates";
import { teslaAtSunset } from "./tesla-at-sunset";
import { theBedThatCannotMove } from "./the-bed-that-cannot-move";
import { theFluffRobot } from "./the-fluff-robot";
import { thorTheBride } from "./thor-the-bride";
import { scoresIn } from "./tale";
import { withTitle } from "./title-music";
import { fallingTogether } from "./falling-together";
import { twoOunces } from "./two-ounces";
import { twoWards } from "./two-wards";
import { unreadLetters } from "./unread-letters";
import { waterForOne } from "./water-for-one";
import { whichLight } from "./which-light";
import { whoRemembersTheSpeed } from "./who-remembers-the-speed";
import { withoutGoingThere } from "./without-going-there";

const inTypeScript: Readonly<Record<string, Score>> = {
	archimedes,
	"bee-map": beeMap,
	"circle-and-cross": circleAndCross,
	"clever-hans": cleverHans,
	ether,
	"eight-barrels": eightBarrels,
	faraday,
	"five-feeble-blasts": fiveFeebleBlasts,
	"fourth-launch": fourthLaunch,
	"game-boy-and-proteins": gameBoyAndProteins,
	"hairy-patients": hairyPatients,
	hisashige,
	mendeleev,
	"pretending-to-be-human": pretendingToBeHuman,
	"seven-bridges": sevenBridges,
	"show-me-it-moves": showMeItMoves,
	socrates,
	"tesla-at-sunset": teslaAtSunset,
	"the-bed-that-cannot-move": theBedThatCannotMove,
	"the-fluff-robot": theFluffRobot,
	"thor-the-bride": thorTheBride,
	"two-ounces": twoOunces,
	"falling-together": fallingTogether,
	"two-wards": twoWards,
	"unread-letters": unreadLetters,
	"water-for-one": waterForOne,
	"which-light": whichLight,
	"who-remembers-the-speed": whoRemembersTheSpeed,
	"without-going-there": withoutGoingThere,
};
const inJson = await scoresIn(join(repositoryRoot(), "scripts/play/tales"));
for (const name of Object.keys(inJson))
	if (Object.hasOwn(inTypeScript, name))
		throw new Error(
			`${name} の音の台帳が2つあります。scripts/sound/${name}.ts を直し、scripts/play/tales/${name}/score.json は置かないでください。`,
		);
/** With what is heard of their titles and their ends. */
export const scores: Readonly<Record<string, Score>> = Object.fromEntries(
	Object.entries({ ...inTypeScript, ...inJson }).map(([name, score]) => [
		name,
		withTitle(name, score),
	]),
);
