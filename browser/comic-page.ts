import { comicTrack, type Cue } from "../film/comic";
import * as sample from "../examples/film/comic/main.json";
import * as motion from "../examples/film/comic/motion.json";
import * as marks from "../examples/film/comic/marks.json";
import type { Context, Shot } from "../film/types";

/** (The sample draws on a canvas of its own, and asks for no renderer.) */
type Page = Shot & {
	canvas: HTMLCanvasElement;
	inspect(): Record<string, unknown>;
};
const { takes } = sample as unknown as {
	takes: Record<
		"off" | "strong",
		{ create(on: Omit<Context, "renderer">): Page }
	>;
};

function replay(width: number) {
	const height = (width * 9) / 16;
	const shot = takes.strong.create({ width, height, seed: 73 });
	const plain = takes.off.create({ width, height, seed: 73 });
	const read = (s: typeof shot) =>
		s.canvas.getContext("2d")!.getImageData(0, 0, width, height).data;
	const at = (frame: number) => ({ frame, time: frame / 24 });
	const snapshots = new Map<number, Uint8ClampedArray>();
	let issues = 0,
		caption = 0,
		active = 0,
		changed = 0,
		mismatch = 0;
	for (let f = 0; f < 144; f++) {
		shot.draw(at(f));
		const { visible, issues: errors } = shot.inspect();
		if ((errors as unknown[]).length) issues++;
		if (visible) active++;
		if (
			![
				19, 20, 24, 27, 28, 69, 70, 72, 75, 76, 115, 116, 120, 127, 128, 143,
			].includes(f)
		)
			continue;
		const data = read(shot);
		snapshots.set(f, data);
		plain.draw(at(f));
		const ref = read(plain);
		if (!data.every((v, i) => v === ref[i])) changed++;
		for (let y = Math.ceil((height * 793) / 900); y < (height * 868) / 900; y++)
			for (
				let x = Math.ceil((width * 580) / 1600);
				x < (width * 1020) / 1600;
				x++
			) {
				const i = (y * width + x) * 4;
				for (let k = i; k < i + 4; k++) if (data[k] !== ref[k]) caption++;
			}
	}
	for (const [frame, data] of Array.from(snapshots).reverse()) {
		shot.draw(at(frame));
		if (!read(shot).every((v, i) => v === data[i])) mismatch++;
	}
	shot.dispose();
	plain.dispose();
	return { issues, caption, active, changed, mismatch };
}

function measure(count: 0 | 72 | 512 | 778) {
	const begin = performance.now();
	const opts = { width: 1920, height: 1080, seed: 73 };
	const shot = takes.off.create(opts);
	const c = shot.canvas.getContext("2d")!;
	const cues: Cue[] = count
		? [
				{
					id: "burst",
					recipe: "focus",
					target: "star",
					hole: [0.145, 0.14],
					from: 0,
					until: 300,
					set: count === 72 ? {} : { groups: 128, perGroup: 4 },
				},
			]
		: [];
	if (count === 778)
		cues.push(
			{
				id: "speed",
				recipe: "speed",
				target: "band",
				from: 0,
				until: 300,
				size: 0.55,
				band: 0.76,
				set: { groups: 128, perGroup: 2, aim: 0.17 },
			},
			{
				id: "noticed",
				recipe: "notice",
				target: "temple",
				from: 0,
				until: 300,
				size: 0.1,
			},
			{
				id: "tap",
				recipe: "impact",
				target: "contact",
				from: 0,
				until: 300,
				size: 0.12,
			},
		);
	const track = comicTrack({ version: 1, seed: 73, cues });
	const ready = performance.now() - begin;
	const draw = (f: number) => {
		shot.draw({ frame: 120, time: 5 });
		const plan = track.draw(
			c,
			f,
			{
				star: { at: [0.31, 0.166] },
				band: { at: [0.52, 0] },
				temple: { at: [-0.59, 0.22], face: [-0.28, 0.065] },
				contact: { at: [0.22, -0.08] },
			},
			[
				{
					id: "caption",
					kind: "rect",
					at: [0, -0.381],
					wide: 0.46,
					high: 0.084,
				},
				{
					id: "eyes",
					kind: "ellipse",
					at: [-0.28, 0.065],
					radii: [0.208, 0.151],
				},
				...(count === 778
					? ([
							{
								id: "captionB",
								kind: "rect",
								at: [0.53, -0.31],
								wide: 0.35,
								high: 0.07,
							},
							{
								id: "faceB",
								kind: "ellipse",
								at: [0.69, 0.18],
								radii: [0.07, 0.1],
							},
							{
								id: "handA",
								kind: "ellipse",
								at: [-0.38, -0.22],
								radii: [0.06, 0.05],
							},
							{
								id: "handB",
								kind: "ellipse",
								at: [0.24, -0.22],
								radii: [0.08, 0.05],
							},
							{
								id: "numberA",
								kind: "rect",
								at: [0.48, 0.27],
								wide: 0.08,
								high: 0.055,
							},
							{
								id: "numberB",
								kind: "rect",
								at: [-0.18, 0.32],
								wide: 0.07,
								high: 0.055,
							},
						] as const)
					: []),
			],
		);
		c.getImageData(0, 0, 1, 1);
		return plan;
	};
	const timed: number[] = [];
	for (let f = 0; f < 288; f++) {
		const start = performance.now();
		draw(f);
		if (f >= 48) timed.push(performance.now() - start);
	}
	timed.sort((a, b) => a - b);
	const stats = (f: number) => {
		const p = draw(f);
		return {
			calls: p.fills.length,
			visible: p.visible,
			paths: p.paths.length,
			issues: p.issues,
			vertices: p.fills.reduce(
				(n, v) => n + v.outer.length + v.holes.flat().length,
				0,
			),
		};
	};
	const first = stats(120);
	draw(0);
	const again = stats(120);
	shot.dispose();
	return {
		count,
		ready,
		median: (timed[119]! + timed[120]!) / 2,
		p95: timed[227],
		first,
		again,
	};
}

function protection() {
	const canvas = document.createElement("canvas");
	canvas.width = 1920;
	canvas.height = 1080;
	const c = canvas.getContext("2d")!;
	c.translate(30, 15);
	c.fillStyle = "#a34578";
	c.globalAlpha = 0.75;
	const track = comicTrack({
		version: 1,
		seed: 73,
		cues: [
			{
				id: "r",
				recipe: "focus",
				target: "p",
				hole: [0.12, 0.08],
				from: 0,
				until: 1,
				set: { reach: 1, vary: 0, width: 0.012, rim: 0.003, holeAngle: 0.6 },
			},
		],
	});
	const plan = track.draw(c, 0, { p: { at: [0, 0] } }, [
		{ id: "words", kind: "rect", at: [0, -0.35], wide: 0.8, high: 0.1 },
		{ id: "face", kind: "ellipse", at: [0.45, 0], radii: [0.15, 0.2] },
	]);
	const rgba = c.getImageData(0, 0, 1920, 1080).data;
	let blocked = 0,
		marked = 0;
	for (let y = 0; y < 1080; y++)
		for (let x = 0; x < 1920; x++) {
			if (!rgba[(y * 1920 + x) * 4 + 3]) continue;
			marked++;
			const u = (x + 0.5 - 960) / 1200,
				v = (540 - y - 0.5) / 1200;
			const a = u * Math.cos(0.6) + v * Math.sin(0.6),
				b = v * Math.cos(0.6) - u * Math.sin(0.6);
			if (
				(Math.abs(u) < 0.4 && Math.abs(v + 0.35) < 0.05) ||
				((u - 0.45) / 0.15) ** 2 + (v / 0.2) ** 2 < 1 ||
				(a / 0.119) ** 2 + (b / 0.079) ** 2 < 1
			)
				blocked++;
		}
	return {
		blocked,
		marked,
		issues: plan.issues,
		x: c.getTransform().e,
		y: c.getTransform().f,
		style: c.fillStyle,
		alpha: c.globalAlpha,
	};
}
function motionReplay(view: string, width: number) {
	const { takes } = motion as unknown as {
		takes: Record<string, { create(on: Omit<Context, "renderer">): Page }>;
	};
	const height = (width * 9) / 16;
	const context = { width, height, seed: 73 };
	const shot = takes[view]!.create(context);
	const plain =
		takes[{ follow: "followOff", orbit: "orbitOff" }[view] ?? "off"]!.create(
			context,
		);
	const read = (page: Page) =>
		page.canvas.getContext("2d")!.getImageData(0, 0, width, height).data;
	const frames = [
		7, 8, 13, 35, 36, 37, 38, 39, 49, 50, 55, 67, 68, 74, 75, 76, 78, 88, 93,
		94, 95, 119,
	];
	const images = new Map<number, Uint8ClampedArray>();
	let caption = 0,
		mismatch = 0,
		defects = 0;
	const state = [];
	for (const frame of frames) {
		shot.draw({ frame, time: frame / 24 });
		const { visibleBall, trail, opacity, issues } = shot.inspect();
		state.push({ frame, visibleBall, trail, opacity });
		defects += (issues as { code: string }[]).filter(
			({ code }) => code !== "hidden",
		).length;
		const rgba = read(shot);
		images.set(frame, rgba);
		plain.draw({ frame, time: frame / 24 });
		const reference = read(plain);
		const first = Math.ceil(height * 0.88) * width * 4;
		if (!rgba.subarray(first).every((v, i) => v === reference[first + i]))
			caption++;
	}
	for (const [frame, before] of Array.from(images).reverse()) {
		shot.draw({ frame, time: frame / 24 });
		if (!read(shot).every((v, i) => v === before[i])) mismatch++;
	}
	shot.dispose();
	plain.dispose();
	return { caption, mismatch, defects, state };
}

function marksReplay(width: number) {
	const { takes } = marks as unknown as {
		takes: Record<string, { create(on: Omit<Context, "renderer">): Page }>;
	};
	return ["fine", "standard", "bold", "stars"].map((style) => {
		const shot = takes[style]!.create({
			width,
			height: (width * 9) / 16,
			seed: 73,
		});
		const frame = 36;
		shot.draw({ frame, time: frame / 24 });
		const result = shot.inspect();
		shot.draw({ frame: 0, time: 0 });
		shot.draw({ frame, time: frame / 24 });
		const after = shot.inspect();
		shot.dispose();
		return { result, after };
	});
}
const comicChecks = { replay, protection, measure, motionReplay, marksReplay };
declare global {
	interface Window {
		comicChecks: typeof comicChecks;
	}
}
window.comicChecks = comicChecks;
