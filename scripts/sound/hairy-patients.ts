/** How they are heard who went to ask those who had it hardest (../play/tales/hairy-patients.json). */
import { barkSoundAt } from "../../src/props/modelled/sheepdog";
import tale from "../play/tales/hairy-patients.json" with { type: "json" };
import { modern } from "./common";
import { around, music, once } from "./kinds";
import { band, inOffice } from "./lessons";
import { taleScore } from "./tale";

export const hairyPatients = taleScore("hairy-patients", tale, {
	walks: ["carpet-floor", "checked-floor", "oak-floor"],
	sounds: {
		...inOffice.sounds,
		clinic: around(
			"病院の部屋",
			"A quiet hospital room with a slow ceiling fan and birds outside",
			-37,
		),
		workshop: around(
			"研究会の部屋",
			"A quiet wooden room with a few birds outside the window",
			-38,
		),
		paper: once("紙を広げる", "A sheet of paper being unfolded", 1.2, -23, {
			above: 200,
		}),
		plane: once(
			"飛行機で出かける",
			"A passenger aeroplane flying past overhead",
			3.6,
			-27,
		),
		dog: once("犬がほえる", "A friendly dog barking twice", 1.3, -21, {
			above: 100,
			alone: true,
		}),
		// The same desk bell as in who-remembers-the-speed, recorded with Csound.
		phone: {
			...once(
				"会社の電話",
				"A modern office desk phone ringing twice with an electronic trill",
				2.2,
				-26,
				{ above: 200 },
			),
			takes: 1,
		},
		glad: modern.glad,
		"music-stuck": music(
			"BGM（行き詰まった仕事）",
			`${band}, stuck and a little weary, the same few notes going round in a circle`,
			64,
			92,
		),
		"music-hospital": music(
			"BGM（布を買えない病院）",
			`${band}, on a journey, hopeful, then thoughtful`,
			56,
			100,
		),
		"music-workshop": music(
			"BGM（別の世界の人）",
			`${band}, curious and bright, ideas come from an unexpected side`,
			90,
			108,
		),
	},
	scenes: {
		line: { around: ["office-1"], music: ["music-ask-1"] },
		ask: inOffice.scenes.ask,
		drape: { around: ["office-2"], music: ["music-stuck-1"] },
		stuck: { around: ["office-2"], music: ["music-stuck-1"] },
		lecture: { around: ["office-2"], music: ["music-lesson-1"] },
		hospital: { around: ["clinic-1"], music: ["music-hospital-1"] },
		price: { around: ["office-1"], music: ["music-hospital-1"] },
		goal: { around: ["office-2"], music: ["music-hospital-1"] },
		without: { around: ["office-1"], music: ["music-hospital-1"] },
		animals: { around: ["workshop-1"], music: ["music-workshop-1"] },
		patient: { around: ["workshop-1"], music: ["music-workshop-1"] },
		insurance: { around: ["workshop-1"], music: ["music-workshop-1"] },
		guess: { around: ["office-1"], music: ["music-workshop-1"] },
		film: { around: ["workshop-2"], music: ["music-workshop-1"] },
		ideas: { around: ["office-2"], music: ["music-workshop-1"] },
		roll: { around: ["office-1"], music: ["music-why-1"] },
		why: { around: ["office-1"], music: ["music-why-1"] },
		reception: { around: ["workshop-2"], music: ["music-workshop-1"] },
		peel: { around: ["workshop-2"], music: ["music-workshop-1"] },
		rewrite: { around: ["office-1"], music: ["music-why-1"] },
	},
	deeds: [
		["say-how", "lose-1", 1.8],
		["open-sheet", "paper-1", 1.45],
		["say-asia", "plane-1"],
		["open-pad", "chalk-1", 1.7],
		["bark", "dog-1", barkSoundAt],
		["open-one", "paper-2", 0.88],
		["open-one", "phone-1", 1.78],
		["open-slip-back", "paper-2", 1.1],
		["say-reply", "glad-1", 0.9],
		["open-job", "chalk-1", 1.7],
	],
});
