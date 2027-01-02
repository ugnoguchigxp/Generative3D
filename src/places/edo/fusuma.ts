import type { Plan } from "../../algorithms/japanese-house/plan";
import { randomOf } from "../../algorithms/random";
import { brushes } from "./screens";

// A pair of wide panels. Coordinates span the painted width, independent
// of the narrow vertical kakemono packed to the right in the same atlas.
export function landscapePair(
	c: CanvasRenderingContext2D,
	{ seed, grand, headman, w }: Plan,
) {
	const pick = randomOf(seed, grand ? 236 : headman ? 237 : 238);
	const { oval, line, fill } = brushes(c);
	const tone = grand
		? ["#b48a49", "#edcf88", "#cbad70"]
		: headman
			? ["#aeb4a4", "#ece2be", "#afb198"]
			: ["#beaf92", "#e7dcbf", "#ada88a"];
	const bg = c.createLinearGradient(0, 0, 0, 1024);
	tone.forEach((v, i) => bg.addColorStop(i / 2, v));
	c.save();
	c.beginPath();
	c.rect(0, 0, 2048, 1024);
	c.clip();
	c.fillStyle = bg;
	c.fillRect(0, 0, 2048, 1024);
	const aspect = 3.84 / w;
	oval(
		grand ? 547 : 1510,
		grand ? 269 : 239,
		aspect * 89,
		89,
		0,
		headman ? "#f8e9c9" : grand ? "#f8e2a8" : "#b35a3e",
	);
	for (let j = 0; j < 4; j++) {
		const base = 392 + 96 * j,
			ink = c.createLinearGradient(0, base - 130, 0, base + 97);
		ink.addColorStop(0, ["#a49a7f", "#757f78", "#4e645f", "#3b5351"][j]!);
		ink.addColorStop(1, grand ? "#dabb79" : "#d6ccb0");
		c.fillStyle = ink;
		c.beginPath();
		c.moveTo(0, base + 100);
		let drift = 0;
		for (let x = 0; x <= 2048; x += 2) {
			drift = 0.93 * drift + pick() * 9 - 4.5;
			c.lineTo(
				x,
				base -
					47 +
					Math.sin(x * 0.006 + 2 * j) * 73 +
					Math.cos(x * 0.012 - j) * 26 +
					drift,
			);
		}
		c.lineTo(2048, base + 100);
		c.fill();
	}
	for (let i = 0; i < 357; i++) {
		const x = pick() * 2048,
			y = 742 + pick() * 293;
		oval(
			x,
			y,
			8 + pick() * 122,
			1 + pick() * 2,
			0,
			pick() > 0.42 ? "#eee3c37f" : "#5d6e5f4f",
		);
	}
	for (let j = 0; j < 9; j++) {
		const x = 97 + pick() * 1841,
			y = 716 + j * 31;
		line(`M${x - 102} ${y} q78 5 205 -3`, "#4c5247", 3);
		for (let k = 0; k < 3; k++)
			oval(x + 26 * k - 26, y - 1, 57, 3.6, -0.031, "#f7eac476");
	}
	if (headman) {
		for (let i = 0; i < 155; i++) {
			const x = i % 3 ? pick() * 429 : 1575 + pick() * 509,
				h = 119 + pick() * 314;
			const d = pick() * 206 - 116;
			c.save();
			c.translate(x, 1023);
			fill(
				`M0 0 Q${-d * 0.4} ${-h * 0.6} ${d} ${-h} Q${-d * 0.4 + 14} ${-h * 0.57} 10 0`,
				pick() < 0.34 ? "#364c42" : "#596344",
			);
			if (i % 5 === 0) {
				for (let j = 0; j < 15; j++)
					oval(
						d + j * d * 0.047,
						-h - j * 5,
						3,
						16,
						j % 2 ? 0.46 : -0.46,
						"#a88552",
					);
			}
			c.restore();
		}
	} else {
		// The branches break out of the frame. A narrow highlight traces the bark.
		c.save();
		if (grand) {
			c.translate(2048, 0);
			c.scale(-1, 1);
		}
		function branch(
			x: number,
			y: number,
			angle: number,
			length: number,
			rank: number,
		) {
			const dx = length * Math.cos(angle),
				dy = length * Math.sin(angle);
			const width = rank ** 2 * 2.45;
			const trail = `M${x} ${y} q${dx * 0.62} ${dy * 0.82 + length * 0.18} ${dx} ${dy}`;
			line(trail, "#342f25", width);
			if (rank > 1) {
				line(trail, "#584937", width * 0.76);
				line(trail, "#82724f90", width * 0.122);
				for (let j = 0; j < 2; j++)
					branch(
						x + dx,
						y + dy,
						angle + (j ? 1 : -1) * (0.19 + 0.74 * pick()),
						length * (0.55 + 0.34 * pick()),
						rank - 1,
					);
			} else
				for (let j = 0; j < 13; j++) {
					const a = x + dx + (pick() - 0.5) * 163,
						b = y + dy + (pick() - 0.5) * 89;
					if (grand) {
						const tint = pick() > 0.32 ? "#fff0ce" : "#d58460";
						const r = 8 + pick() * 14;
						for (let k = 0; k < 5; k++)
							oval(
								a + r * Math.cos(k * 1.257),
								b + r * Math.sin(k * 1.257),
								r,
								r * 0.8,
								k * 1.257,
								tint,
							);
						oval(a, b, r * 0.46, r * 0.46, 0, "#aa632a");
					} else {
						oval(a, b, 52, 17, -0.075, "#203e36");
						oval(
							a,
							b - 7,
							48,
							14,
							-0.075,
							pick() > 0.49 ? "#426052" : "#325444",
						);
						for (let k = -4; k <= 4; k++)
							oval(a + k * 8, b - 13, 10, 1.65, k * 0.32 + 1.57, "#998e56");
					}
				}
		}
		c.lineCap = "round";
		branch(-91, 1080, -0.981, 356, 6);
		branch(2120, 1003, -2.063, 251, 5);
		if (grand) branch(1787, -81, 2.32, 267, 4);
		c.restore();
	}
	for (const [x, y, size] of [
		[1432, 416, 1],
		[1687, 354, 0.63],
		[1825, 419, 0.36],
	] as const) {
		c.save();
		c.translate(grand ? 2056 - x : x, y + (headman ? -116 : 0));
		c.scale(size * aspect * (grand ? -1 : 1), size);
		if (headman) {
			line("M18 6 L155 27 M26 13 L127 36", "#494434", 3);
			fill("M-23 6 Q-83 -92 -131 -82 Q-92 -76 -72 -18 L-11 22Z", "#d9d8c7");
			fill(
				"M-63 1 Q-54 -38 2 -12 L77 12 Q24 26 -33 17 Q-68 11 -90 -4 L-126 -1 L-94 -12 Q-81 -17 -63 1",
				"#faf0d7",
			);
			fill("M-25 8 Q12 -114 123 -127 Q113 -82 37 0Z", "#fcf4de");
			for (let k = 0; k < 8; k++)
				line(`M${119 - 7 * k} ${-123 + 12 * k}l-47 29`, "#a39a83", 1.5);
			oval(-90, -9, 2.6, 2.6, 0, "#27231d");
		} else
			fill(
				"M-94 -29 Q-26 -17 -6 12 Q20 -16 77 -7 Q20 -5 -6 24 Q-42 -8 -94 -29",
				"#383b31",
			);
		c.restore();
	}
	for (let j = 0; j < 520; j++) {
		c.fillStyle = pick() > 0.47 ? "#fcf3d311" : "#75562e0a";
		c.fillRect(
			pick() * 2140 - 200,
			pick() * 1024,
			84 + pick() * 251,
			1 + pick() * 7,
		);
	}
	c.restore();
}
