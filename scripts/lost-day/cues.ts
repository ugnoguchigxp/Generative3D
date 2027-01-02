/** bun scripts/lost-day/cues.ts 録音の長さ・大きさ・言葉の切れ目を1度だけ測り、works/lost-day/takes.json に書く。 */
import { join } from "node:path";
import { voiceMotion } from "../../src/play/speech";
import { heardIn } from "../sound/cut";
import { secondsOfMp3 } from "../sound/mp3";
import { lines } from "./voices";
import { keepPart } from "../film/json/keep";

const rate = 24_000,
	step = 0.01;
const dest = join(import.meta.dir, "../../works/lost-day/takes.json");

/** 声の中の、息をつく所 [始まり, 終わり]。 */
function pauses(all: Float32Array, from: number, to: number) {
	const long = rate * step;
	const loud = Array.from(
		{ length: Math.floor((to - from) / step) },
		(_, i) => {
			const a = Math.round((from + i * step) * rate);
			return Math.sqrt(
				all.subarray(a, a + long).reduce((sum, x) => sum + x * x, 0) / long,
			);
		},
	);
	const least = Math.max(...loud) * 10 ** (-34 / 20);
	const found: [number, number][] = [];
	let start = -1;
	for (const [i, x] of [...loud, 1].entries()) {
		if (x < least && start < 0) start = i;
		else if (x >= least && start >= 0) {
			if ((i - start) * step >= 0.09) found.push([start * step, i * step]);
			start = -1;
		}
	}
	return found;
}
/** 読みの切れ目（、。！？……）ごとの、言い始めの秒。文字の長さで見当を付け、近くの息つぎに合わせる。 */
function phrases(read: string, seconds: number, rests: [number, number][]) {
	const parts = read.split(/[、。！？…　]+/).filter(Boolean);
	// 漢字は、かなのおよそ2倍の長さで読む。
	const size = parts.map(
		(p) => p.length + (p.match(/\p{Script=Han}/gu)?.length ?? 0),
	);
	const total = size.reduce((a, b) => a + b, 0);
	const talk = seconds - rests.reduce((sum, [a, b]) => sum + b - a, 0);
	/** 声だけを数えた秒。 */
	const spoken = (t: number) =>
		t - rests.reduce((sum, [a, b]) => sum + Math.max(0, Math.min(t, b) - a), 0);
	const goal = parts
		.slice(1)
		.map(
			(_, i) =>
				(talk * size.slice(0, i + 1).reduce((a, b) => a + b, 0)) / total,
		);
	// 切れ目と息つぎを、順番を変えずに、ずれの合計が最小になるように組む。
	type Way = { cost: number; at: (number | undefined)[] };
	let ways: Way[] = Array.from({ length: rests.length + 1 }, () => ({
		cost: 0,
		at: [],
	}));
	for (const g of goal) {
		const next: Way[] = [];
		for (let r = 0; r <= rests.length; r++) {
			const skip = {
				cost: ways[r]!.cost + 0.9,
				at: [...ways[r]!.at, undefined],
			};
			const rest = rests[r - 1];
			const take = rest && {
				cost:
					ways[r - 1]!.cost +
					Math.abs(spoken(rest[0]) - g) -
					0.6 * (rest[1] - rest[0]),
				at: [...ways[r - 1]!.at, rest[1]],
			};
			const before = next[r - 1];
			next[r] = [skip, take, before]
				.filter((w) => w !== undefined)
				.reduce((a, b) => (b.cost < a.cost ? b : a));
		}
		ways = next;
	}
	const found = [0, ...ways.at(-1)!.at];
	const missed = parts.filter((_, i) => found[i] === undefined);
	// 息をつがずに続く所は、両隣の間を、文字の長さで分ける。
	const starts = parts.map((_, i) => {
		if (found[i] !== undefined) return found[i];
		const a = found.findLastIndex((t, k) => k < i && t !== undefined);
		const b = found.findIndex((t, k) => k > i && t !== undefined);
		const [from, to] = [found[a]!, b < 0 ? seconds : found[b]!];
		const sum = (x: number, y: number) =>
			size.slice(x, y).reduce((p, q) => p + q, 0);
		return from + ((to - from) * sum(a, i)) / sum(a, b < 0 ? parts.length : b);
	});
	return { parts, starts, missed };
}

async function measure({ id, key, file, read }: (typeof lines)[number]) {
	const full = secondsOfMp3(await Bun.file(file).bytes());
	const p = Bun.spawn(
		[
			..."ffmpeg -nostdin -hide_banner -i".split(" "),
			file,
			..."-af ebur128=peak=true:framelog=verbose -ar 24000 -ac 1 -f f32le -".split(
				" ",
			),
		],
		{ stdout: "pipe", stderr: "pipe" },
	);
	const [out, err, code] = await Promise.all([
		new Response(p.stdout).arrayBuffer(),
		new Response(p.stderr).text(),
		p.exited,
	]);
	const all = new Float32Array(out);
	const loud = Number(/I:\s+(-?[\d.]+) LUFS/.exec(err)?.[1]);
	const peak = Number(/Peak:\s+(-?[\d.]+) dBFS/.exec(err)?.[1]);
	const { from, to } = heardIn(all, 46);
	if (
		code ||
		!full ||
		!Number.isFinite(peak + loud) ||
		from < 0 ||
		to <= from ||
		loud < -60
	)
		throw new Error(`録音 ${id}`);
	const offset = Math.max(0, from - 0.05);
	const seconds = Math.min(full, to + 0.09) - offset;
	const rests = pauses(all, offset, offset + seconds);
	const cut = phrases(
		read,
		seconds,
		rests.filter(([a, b]) => a > 0 && b < seconds - step),
	);
	const motion = voiceMotion(
		[
			all.subarray(
				Math.round(offset * rate),
				Math.round((offset + seconds) * rate),
			),
		],
		rate,
	);
	console.log(
		id,
		seconds.toFixed(2),
		cut.parts
			.map((t, i) => `${i}:${cut.starts[i]!.toFixed(2)} ${t}`)
			.join("｜"),
		cut.missed.length ? `　息つぎなし：${cut.missed.join("・")}` : "",
	);
	return {
		id,
		key,
		offset: Number(offset.toFixed(3)),
		seconds: Number(seconds.toFixed(4)),
		gain: Number((10 ** (Math.min(-19.5 - loud, -3.8 - peak) / 20)).toFixed(4)),
		...motion,
		phrases: cut.starts.map((t) => Number(t.toFixed(2))),
	};
}
const rows = [];
for (const line of lines) rows.push(await measure(line));
await keepPart(
	dest,
	"scripts/lost-day/cues.ts が測って書く。声のある行ごとに1つ。",
	{
		takes: rows.map(({ key, ...it }) => ({
			url: { $asset: `./voices/${key}.mp3` },
			...it,
		})),
	},
);
