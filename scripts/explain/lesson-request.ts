import { gears } from "../../src/explain/models/gears";
import { sky } from "../../src/explain/models/seasons";
import { town } from "../../src/explain/models/bridges";
import type { Op } from "../../src/explain/core/protocol";
import { calculation } from "./calculation";
import { local, normalize, parseDrive } from "./requests";

/** Route only complete questions that an offline experiment can interpret. */
export function lessonRequest(
	question: string,
):
	| { topic: "data" }
	| { topic: "sky" | "town" | "gears" | "drive"; ops: Op[] }
	| undefined {
	if (question.length > 400) return;
	const q = normalize(question);
	if (/^(?:4輪|四輪)?ラジコン/.test(q)) {
		const ops = parseDrive(q);
		if (ops.length) return { topic: "drive", ops };
	}
	const calc = calculation(question);
	if (
		calc?.kind === "graph" ||
		calc?.kind === "table" ||
		(calc?.kind === "ratio" && /回転比|歯数比/.test(q))
	)
		return { topic: "data" };

	const bridges =
		/^(?:(?:ケーニヒスベルクの)?(?:七つ|7つ)の橋(?:で|は|の|を)?)?(?:(中央|真ん中|右上|右下)の橋を(?:外すと|外したら|外して))?一筆書き(?:は)?(?:できる|できますか|可能ですか|を調べて)$/.exec(
			q,
		);
	if (
		bridges &&
		(bridges[1] || /^(?:ケーニヒスベルクの)?(?:七つ|7つ)の橋/.test(q))
	)
		return {
			topic: "town",
			ops: local(
				bridges[1] ? `${bridges[1]}の橋を外して` : "一筆書きできる",
				town.initial(),
			),
		};

	const condition = q.replace(
		/(?:にすると|にしたら|では|にして)(?:(?:昼の長さ|太陽の高さ|季節|昼と夜)は)?どうな(?:る|りますか)$/,
		"",
	);
	if (/^(?:地軸|北緯|南緯|緯度|春分|夏至|秋分|冬至)/.test(condition)) {
		const ops = local(condition, sky.initial());
		if (ops.some(({ op }) => Object.hasOwn(sky.commands, op)))
			return { topic: "sky", ops };
	}

	const number =
		/^(?:(?:計算機で|十進の歯車で))?(\d+)に1を足すと(?:どうなる|どうなりますか|いくつになる|いくつになりますか)?$/.exec(
			q,
		);
	const pawl = /^繰り上げの爪を(?:外すと|外したら)どうな(?:る|りますか)$/.test(
		q,
	);
	if (number || pawl)
		return {
			topic: "gears",
			ops: local(
				number ? `${number[1]}に1を足すと` : "繰り上げの爪を外す",
				gears.initial(),
			),
		};
}
