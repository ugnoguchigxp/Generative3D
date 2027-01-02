import { CanvasTexture } from "three";
import { randomOf } from "../../algorithms/random";

// Three 2:1 paintings share a canvas, each spanning the full set of panels.
export function screenArt(seed: number, tea: boolean) {
	const canvas = document.createElement("canvas");
	canvas.width = tea ? 512 : 2048;
	canvas.height = tea ? 1536 : 3072;
	const c = canvas.getContext("2d")!,
		pick = randomOf(seed, 361);
	c.lineCap = "round";
	if (tea) inkBamboo(c, pick);
	else giltScreens(c, pick);
	const map = new CanvasTexture(canvas);
	map.anisotropy = 8;
	return map;
}
export function brushes(c: CanvasRenderingContext2D) {
	function oval(
		x: number,
		y: number,
		w: number,
		h: number,
		a: number,
		colour: string,
	) {
		c.fillStyle = colour;
		c.beginPath();
		c.ellipse(x, y, w, h, a, 0, Math.PI * 2);
		c.fill();
	}
	function line(path: string, color: string, width: number) {
		c.strokeStyle = color;
		c.lineWidth = width;
		c.stroke(new Path2D(path));
	}
	function fill(path: string, color: string) {
		c.fillStyle = color;
		c.fill(new Path2D(path));
	}
	return { oval, line, fill };
}

function inkBamboo(c: CanvasRenderingContext2D, pick: () => number) {
	const { oval, line, fill } = brushes(c);
	c.fillStyle = "#d8caad";
	c.fillRect(0, 0, 512, 1536);
	for (let j = 0; j < 6; j++) {
		const a = 124 + j * 88;
		for (let i = 0; i < 7; i++) {
			const x = a - i * (22 + j * 4),
				y = 1351 - i * 158;
			c.fillStyle = "rgba(49,50,40," + (0.07 + j * 0.086) + ")";
			c.beginPath();
			c.moveTo(x, y);
			c.lineTo(x - 21 - j * 4, y - 151);
			c.lineTo(x - 8 - j * 4, y - 151);
			c.lineTo(x + 17, y);
			c.fill();
			oval(x + 6, y - 2, 13, 3, 0.03, "#292c2366");
		}
	}
	for (let i = 0; i < 21; i++) {
		const x = pick() * 416,
			y = pick() * 1056 + 216;
		c.save();
		c.translate(x, y);
		c.rotate(pick() * 4 - 2);
		line("M-89 26Q0 -21 98 30", "#37362da1", 3);
		for (let j = 0; j < 8; j++) {
			c.save();
			c.translate(j * 19 - 66, 0);
			c.rotate((j % 2 ? 0.37 : -0.31) + j * 0.135);
			fill(
				"M0 0 Q-23 43 31 143 Q15 110 12 64 Q13 22 0 0",
				j % 3 ? "#232922b5" : "#33362960",
			);
			c.restore();
		}
		c.restore();
	}
	c.fillStyle = "#8b3526";
	c.fillRect(369, 1344, 44, 62);
	for (let j = 0; j < 14; j++)
		c.fillRect(373 + pick() * 31, 1352 + pick() * 42, 4, 8);
}

function giltScreens(c: CanvasRenderingContext2D, pick: () => number) {
	const { oval, line, fill } = brushes(c);
	function ground() {
		const grad = c.createLinearGradient(0, 0, 0, 1024);
		grad.addColorStop(0, "#c28b39");
		grad.addColorStop(0.43, "#f2ca6a");
		grad.addColorStop(0.81, "#eaba55");
		grad.addColorStop(1, "#b68a3a");
		c.fillStyle = grad;
		c.fillRect(0, 0, 2048, 1024);
		for (let j = 0; j < 16; j++)
			for (let i = 0; i < 24; i++) {
				c.fillStyle = pick() > 0.5 ? "#ffedac11" : "#7736180e";
				c.fillRect(86 * i, 65 * j, 86, 65);
				c.strokeStyle = "#a268271a";
				c.lineWidth = 0.96;
				c.strokeRect(86 * i, 65 * j, 86, 65);
			}
		for (let j = 0; j < 34; j++)
			oval(
				pick() * 2056,
				pick() * 788 + 124,
				149 + pick() * 521,
				3 + pick() * 16,
				0,
				"#fff1b417",
			);
		fill(
			"M0 911Q136 864 376 893 T897 904 Q1383 891 1563 856 T2048 847 V1024H0Z",
			"#315857",
		);
		for (let j = 0; j < 47; j++)
			oval(
				pick() * 2048,
				937 + pick() * 85,
				pick() * 184,
				1 + pick() * 2,
				0,
				"#abb6977f",
			);
		for (let i = 0; i < 23; i++) {
			const x = pick() * 2128;
			const h = x < 603 || x > 1447 ? pick() * 176 : pick() * 72;
			oval(x, 1046 - h * 0.42, 152, h, -0.11, "#48512e");
			oval(x, 1024 - h * 0.42, 141, h * 0.76, -0.11, "#61703e");
			for (let j = 0; j < 42; j++)
				oval(
					x - 106 + pick() * 191,
					997 - h * 0.82 + pick() * 35,
					12,
					3,
					pick() - 0.5,
					"#87944a90",
				);
		}
	}
	function bough(path: string, width: number) {
		line(path, "#241e18", width + 5);
		line(path, "#573c2b", width);
		c.save();
		c.translate(0, -width * 0.168);
		line(path, "#856044", width * 0.324);
		c.restore();
		for (let i = 0; i < 5; i++) {
			c.save();
			c.translate(0, (pick() - 0.5) * width * 0.796);
			line(path, "#291b1987", 1 + width * 0.023);
			c.restore();
		}
	}
	ground();
	fill(
		"M1758 976 Q1589 897 1547 761 Q1517 603 1265 572 Q995 582 882 444 Q812 374 875 245 L919 278 Q878 413 976 436 Q1092 495 1281 481 Q1591 512 1662 685 Q1701 801 1920 853 L1887 949Z",
		"#362522",
	);
	bough(
		"M1751 911 Q1646 872 1594 722 Q1536 526 1266 531 Q1003 539 909 418 Q867 332 904 246",
		72,
	);
	bough("M1523 611 Q1361 542 1209 639 T843 689 T495 659", 42);
	bough("M1322 535 Q1205 473 1278 380 Q1322 322 1186 291", 32);
	bough("M1612 749 Q1581 669 1717 636 T1818 504", 27);
	bough("M1643 819 Q1572 760 1489 794 T1290 856", 22);
	bough("M1036 499 Q931 472 789 515 Q626 519 643 457", 19);
	for (let j = 0; j < 91; j++) {
		const u = pick(),
			x = 1573 + 201 * u + (pick() - 0.5) * 60,
			y = 674 + 251 * u;
		oval(x, y, 5 + pick() * 23, 5, 1.049, "#27241bac");
	}
	function spray(x: number, y: number, r: number) {
		for (let j = 0; j < 9; j++) {
			const dx = (j - 4) * r * 0.215,
				dy = Math.abs(dx) * 0.358;
			c.beginPath();
			c.moveTo(x, y + 59);
			c.quadraticCurveTo(x + dx * 0.75, y + 63, x + dx, y + dy);
			c.strokeStyle = "#302718";
			c.lineWidth = 5;
			c.stroke();
		}
		for (let i = 0; i < 54; i++) {
			const a = pick() * 2 - 1,
				x0 = x + r * a,
				y0 = y + r * (Math.abs(a) * 0.279 - 0.183 * pick());
			const s = r * (0.068 + 0.156 * pick());
			oval(x0, y0, s, s * 0.526, 0, "#123433");
			oval(
				x0,
				y0 - s * 0.124,
				s * 0.964,
				s * 0.483,
				0,
				pick() < 0.51 ? "#195044" : "#1e5846",
			);
			for (let j = 0; j < 15; j++) {
				const d = Math.PI * (1 + j / 14);
				oval(
					x0 + Math.cos(d) * s * 0.676,
					y0 - s * 0.117 + Math.sin(d) * s * 0.331,
					s * 0.248,
					1.42,
					d,
					pick() > 0.35 ? "#63814b" : "#346848",
				);
			}
		}
	}
	for (const [x, y, r] of [
		[914, 193, 189],
		[758, 305, 158],
		[1076, 316, 133],
		[625, 434, 121],
		[1152, 411, 144],
		[1368, 336, 127],
		[453, 586, 189],
		[762, 572, 168],
		[1004, 603, 156],
		[1243, 560, 134],
		[1763, 493, 142],
		[1846, 555, 94],
		[1291, 796, 132],
		[1493, 739, 101],
	] as const)
		spray(x, y, r);
	c.translate(0, 1024);
	ground();
	for (const s of [-1, 1]) {
		c.save();
		if (s < 0) {
			c.translate(2048, 0);
			c.scale(-1, 1);
		}
		bough("M-60 1034 Q107 915 181 696 Q316 491 243 343 Q193 221 303 62", 84);
		bough("M197 694 Q324 592 411 589 Q558 566 627 387 T856 222", 41);
		bough("M263 451 Q386 379 371 252 T678 89", 29);
		bough("M384 606 Q546 616 603 732", 18);
		for (const [x, y] of [
			[212, 381],
			[273, 141],
			[417, 237],
			[544, 163],
			[726, 287],
			[521, 539],
			[328, 508],
			[616, 404],
			[169, 668],
			[638, 745],
			[835, 197],
		] as const) {
			for (let i = 0; i < 8; i++) {
				const dx = (pick() - 0.5) * 262,
					dy = pick() * 193 - 148;
				c.beginPath();
				c.moveTo(x, y);
				c.quadraticCurveTo(x + 0.67 * dx, y, x + dx, y + dy);
				c.strokeStyle = "#433021";
				c.lineWidth = 2 + pick() * 5;
				c.stroke();
				for (let j = 0; j < 12; j++) {
					const a = x + dx + pick() * 89 - 48,
						b = y + dy + pick() * 63 - 34;
					oval(a + 14, b, 19, 6, pick() * 3, "#4a653c");
					const r = 6 + pick() * 9;
					for (let k = 0; k < 5; k++) {
						const t = k * Math.PI * 0.4;
						oval(
							a + Math.cos(t) * r * 0.61,
							b + Math.sin(t) * r * 0.61,
							r * 0.69,
							r * 0.5,
							t,
							k % 2 ? "#fff2d6" : "#ebc9ad",
						);
					}
					oval(a, b, 3, 3, 0, "#ab6343");
				}
			}
		}
		c.restore();
	}
	for (const s of [-1, 1]) {
		c.save();
		c.translate(s < 0 ? 778 : 1390, 799);
		c.scale(s < 0 ? 1 : -0.748, s < 0 ? 1 : 0.77);
		line(
			"M-23 24L-36 59L-24 90L-2 94M-25 90L-41 95M18 26L12 56L39 81L57 82M39 81L23 86",
			"#5c4229",
			4,
		);
		for (let j = 0; j < 5; j++) {
			c.save();
			c.rotate(-0.14 - j * 0.039);
			fill(
				"M-32 1 Q-215 3 -368 25 Q-254 31 -43 21Z",
				j % 2 ? "#4d4034" : "#755334",
			);
			line("M-42 15 L-352 25", "#ae8650", 2);
			for (let k = 0; k < 12; k++) {
				const x = -69 - 22 * k;
				line(
					"M" + x + " " + (6 + k * 1.27) + " l-9 6 12 " + (12 - k * 0.7),
					"#382f26",
					3,
				);
			}
			c.restore();
		}
		fill(
			"M-101 -4Q-6 -58 37 -48 Q59 -49 62 -93L89 -91Q77 -64 87 -36 Q94 13 30 35Q-12 54 -101 -4",
			"#193a37",
		);
		for (let k = 0; k < 6; k++)
			for (let j = 0; j < 5; j++)
				oval(45 + k * 5 - j * 2, -36 + j * 11, 5, 2, -0.45, "#3b6750");
		oval(-13, -3, 75, 37, -0.11, "#834a30");
		for (let k = 0; k < 5; k++)
			for (let j = 0; j < 6 - k; j++) {
				const x = 16 - j * 14 - k * 7,
					y = -29 + k * 10 + j * 2;
				oval(x, y, 16, 6, -0.25, "#dcac6d");
				oval(x + 3, y - 1, 13, 5, -0.25, "#5e3726");
				oval(x + 6, y - 1, 9, 4, -0.25, "#a46034");
			}
		for (let k = 0; k < 6; k++)
			oval(-65 - k * 4, 2 + k * 4, 42, 2, -0.11, k % 2 ? "#312b22" : "#cfa76d");
		fill("M54 -99L38 -122L71 -110Q96 -123 105 -102Q105 -76 66 -73Z", "#193a37");
		fill("M75 -107Q88 -115 100 -104L99 -88L71 -84L77 -94L58 -95Z", "#b84129");
		oval(89, -101, 5, 5, 0, "#e6bd72");
		oval(90, -101, 3, 3, 0, "#191914");
		fill("M102 -104L125 -97L102 -93Z", "#765223");
		c.restore();
	}
	c.translate(0, 1024);
	ground();
	// Riverbank and pampas grass behind the tassels. Keep the centre open.
	fill("M0 775 Q580 712 912 791 T2048 634 V932H0Z", "#476661");
	for (let j = 0; j < 140; j++) {
		const x = pick() * 2048;
		oval(
			x,
			802 + pick() * 123,
			15 + pick() * 126,
			1 + pick() * 2,
			0,
			j % 3 ? "#8ea372" : "#d7b969",
		);
	}
	fill("M-2 802 Q323 793 575 890 L777 1024 H0Z", "#596238");
	fill("M2048 714 Q1672 701 1488 817 L2048 880Z", "#5a683b");
	for (const [x, y, h] of [
		[137, 813, 552],
		[332, 859, 447],
		[504, 930, 336],
		[678, 993, 203],
		[1895, 721, 581],
		[1674, 782, 376],
		[1424, 932, 284],
	] as const) {
		c.save();
		c.translate(x, y);
		for (let i = 0; i < 56; i++) {
			const dx = (pick() - 0.5) * 349,
				dy = h * (0.21 + pick() * 0.73);
			const from = pick() * 97 - 52;
			const curve = dx * 0.432;
			const tip = dy * (0.87 - Math.abs(dx) / 400);
			fill(
				`M${from} 0 Q${curve} ${-dy} ${dx} ${-tip} Q${curve + 8} ${-dy + 14} ${from + 6} 0`,
				["#283f39", "#4c6a3b", "#455631", "#97a154"][i % 4]!,
			);
		}
		for (let i = 0; i < 9; i++) {
			const t = (pick() - 0.5) * 253,
				rise = h * (0.67 + 0.37 * pick());
			line(`M0 0 Q22 ${-0.7 * rise} ${t} ${-rise}`, "#455525", 3);
			for (let j = 0; j < 22; j++) {
				const a = j * 0.046;
				oval(
					t + t * 0.62 * a,
					-rise - 77 * a + 34 * a * a,
					14 - a * 7,
					3.3,
					-1.58 + t * 0.011 + (j % 2 ? 0.38 : -0.33),
					j % 2 ? "#f5e6bd" : "#daca96",
				);
			}
		}
		for (let i = 0; i < 17; i++) {
			const xx = pick() * 217 - 106,
				yy = -pick() * 154;
			for (let j = 0; j < 12; j++)
				oval(
					xx + Math.cos(j * 0.524) * 8,
					yy + Math.sin(j * 0.524) * 8,
					8,
					3,
					j * 0.524,
					i % 4 ? "#ece3c6" : "#db9f55",
				);
			oval(xx, yy, 4, 4, 0, "#9b6422");
		}
		c.restore();
	}
	for (const [x, y, size] of [
		[748, 440, 1],
		[1208, 275, 0.79],
		[1503, 349, 0.51],
	] as const) {
		c.save();
		c.translate(x, y);
		c.scale(size, size);
		line("M41 9L193 30M43 20L164 42", "#44382b", 4);
		for (const s of [-1, 1]) {
			c.save();
			c.scale(s, 1);
			c.rotate(s < 0 ? -0.12 : 0.49);
			fill("M-5 0 Q76 -147 205 -114 Q131 -83 56 -9 L17 18Z", "#f2ebce");
			for (let i = 0; i < 11; i++) {
				oval(
					170 - i * 9,
					-98 + i * 8,
					56 - i * 2,
					9,
					-0.3 + 0.04 * i,
					"#b4ad95",
				);
				oval(
					169 - i * 9,
					-100 + i * 8,
					56 - i * 2,
					8,
					-0.3 + 0.04 * i,
					"#fff4d8",
				);
			}
			c.restore();
		}
		fill(
			"M-94 -12Q-77 -38 -38 -14Q34 -25 98 26 Q-16 42 -38 1L-94 0Z",
			"#fff5da",
		);
		fill("M-89 -15 L-151 1 L-87 -5Z", "#51432d");
		oval(-75, -15, 3.1, 3.1, 0, "#433522");
		c.restore();
	}
}
