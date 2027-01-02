import { Model, list, print, type V } from "./shape";

const pages = ["paper", 0xe5d5b5, 0, 0.84] as const;
const shadow = ["edges", 0xb89668, 0, 0.76] as const;
const ribbon = ["ribbon", 0xa54237, 0, 0.55] as const;
const binding = ["binding", 0x23565a, 0, 0.47] as const;
const compass = `<g fill="none" stroke="currentColor" stroke-width="2"><circle r="77"/><circle r="69"/>
${list(8, (i) => `<g transform="rotate(${45 * i}) scale(${i % 2 ? 0.59 : 1})"><path d="M-11 -11L0 -97 11 -11"/><path d="M0 0V-97L11 -11Z" fill="currentColor"/></g>`).join("")}
<circle r="11" fill="currentColor"/></g>`;

function closed(dictionary: boolean) {
	const model = new Model();
	const width = dictionary ? 156 : 144,
		depth = dictionary ? 218 : 204,
		height = dictionary ? 58 : 26;
	const p = model.part("volume");
	const leather = p.use(dictionary ? ["binding", 0x733038, 0, 0.45] : binding);
	const paper = p.use(pages);
	const lines = p.use(shadow);
	const stamp = p.use(["gilt", 0xd3aa61, 0.58, 0.39]);
	const left = -width / 2;
	for (const y of [1.6, height - 1.6])
		leather.board(0, y, 0, width, 3.2, depth, 3, 1);
	paper.board(1, height / 2, 0, width - 8, height - 6, depth - 7, 2, 0.74);
	for (let i = 1; i < 6; i++) {
		const y = 3 + ((height - 6) * i) / 6;
		lines.board(1, y, 0, width - 7.75, 0.27 + (i % 3) * 0.12, depth - 6.66, 2);
	}
	// The binding rounds over the head and tail. Gilt bands wrap around it.
	const back = (z: number, rise: number) =>
		list<V>(12, (i) => {
			const a = (2 * Math.PI * i) / 12;
			return [
				left + 2 + (6 + rise) * Math.cos(a),
				height / 2 + (height / 2 + Math.min(0, rise)) * Math.sin(a),
				z,
			];
		});
	leather.solid(
		[-depth / 2, -depth / 2 + 1, depth / 2 - 1, depth / 2].map((z) =>
			back(z, Math.abs(z) === depth / 2 ? -1 : 0).reverse(),
		),
	);
	for (const z of [-88, -81, -40, 40, 81, 88]) {
		const radius = dictionary ? 1.05 : 0.77;
		stamp.grid(
			[
				back(z - 1.42, -0.2),
				back(z - 0.98, radius),
				back(z + 0.98, radius),
				back(z + 1.42, -0.2),
			].map((r) => r.slice(2, 11).reverse()),
		);
	}
	const art = dictionary
		? `<text x="180" y="240" text-anchor="middle" font-family="serif" font-weight="bold" font-size="92">A–Z</text><text x="180" y="296" text-anchor="middle" font-family="serif" font-size="33">DICTIONARY</text>
<path d="M48 265H312M93 318H267M130 132H230" stroke-width="3" stroke="currentColor"/>
${[1, -1].map((k) => `<g transform="translate(180 386) scale(${k} 1)">${list(6, (i) => `<path d="M${14 * i} ${-i * i}q0 -15 19 -21q0 18 -19 21q14 -8 27 1q-17 11 -27 -1"/>`).join("")}</g>`).join("")}`
		: `<g transform="translate(180 236)" color="#e6c17d">${compass}</g>
<path fill="none" stroke="currentColor" stroke-width="3" d="M116 377q16 -16 32 0t32 0t32 0t32 0M116 389q16 -16 32 0t32 0t32 0t32 0"/>`;
	const panel = p.use(
		print(
			"cover",
			360,
			512,
			dictionary ? "#733038" : "#23565a",
			`<g fill="#e6c17d" color="#e6c17d"><path d="M12 12H348V500H12ZM29 44Q44 44 44 29H316Q316 44 331 44V468Q316 468 316 483H44Q44 468 29 468Z" fill="none" stroke="#e6c17d" stroke-width="2"/>${art}</g>`,
		),
	);
	panel.grid(
		[-1, 1].map((z) => [
			[left + 9, height + 0.12, z * (depth / 2 - 4)],
			[-left - 4, height + 0.12, z * (depth / 2 - 4)],
		]),
	);
	if (dictionary) {
		const tabs = p.use(["index", 0x744238]);
		for (let i = 0; i < 8; i++)
			tabs.board(
				-left - 0.4,
				height - 7 - i * 6,
				-84 + 24 * i,
				14,
				1.48,
				19,
				2,
			);
	} else {
		const silk = p.use(ribbon);
		silk.board(-28, 12, depth / 2 + 9, 10, 0.65, 30, 0.8);
	}
	model.mark("spine", [left, height / 2, 0]);
	return model;
}

const sea = list(
	5,
	(i) =>
		`<path d="M22 ${248 + i * 9}${"q12 -6 24 0t24 0".repeat(6)}" stroke="#647c78" stroke-width="1.8" fill="none"/>`,
).join("");
const ship = `<g fill="#34494d">
<path d="M58 207 Q158 220 252 202 L221 235 H92Z M152 50H157V221H152Z M213 115H216V213H213Z"/>
<path d="M151 86 Q77 139 76 188 Q118 178 151 193Z M161 76 Q193 139 202 193 Q180 182 161 193Z M220 136L251 188 L220 194Z" fill="#b15b3f"/>
<path d="M155 51l55 9 -55 13Z"/>
<path d="M154 78L49 209M154 65L253 202" fill="none" stroke="#34494d" stroke-width="2"/>
${list(6, (i) => `<circle cx="${110 + i * 18}" cy="222" r="4" fill="#f6eacf"/>`).join("")}</g>${sea}`;

function openBook() {
	const model = new Model();
	const p = model.part("book");
	const cover = p.use(binding);
	const paper = p.use(pages);
	const edge = p.use(shadow);
	cover.board(-74, 1.6, 0, 145, 3.2, 204, 3, 1);
	cover.board(74, 1.6, 0, 145, 3.2, 204, 3, 1);
	cover.shaft(
		[
			[-5, 101, 3, 2],
			[5, 101, 3, 2],
		],
		8,
	);
	const heights: [number, number][] = [
		[0, 13],
		[3, 15.7],
		[9, 18.8],
		[18, 21],
		[31, 22.1],
		[45, 21.7],
		[66, 20],
		[108, 16.2],
		[134, 14.9],
		[141, 15.2],
	];
	for (const s of [-1, 1]) {
		const profile = s === 1 ? heights : [...heights].reverse();
		const at = (ratio: number, offset: number) =>
			profile.map<V[]>(([u, h]) => {
				const x = s * u;
				const z = 98.3 + offset;
				const y = 3 + (h - 3) * ratio;
				return [
					[x, y, z],
					[x, y, -z],
					[x, 3, -z],
					[x, 3, z],
				];
			});
		paper.solid(at(1, 0));
		for (const ratio of [0.32, 0.67]) {
			const rows = at(ratio, 0.12).filter(
				(_, i) => i === 0 || i === profile.length - 1 || i % 2 === 0,
			);
			for (const row of rows) {
				row[2]![1] = row[1]![1] - 0.28;
				row[3]![1] = row[0]![1] - 0.28;
				if (Math.abs(row[0]![0]) === 141) for (const v of row) v[0] += s * 0.18;
				if (row[0]![0] === 0) for (const v of row) v[0] += s * 0.1;
			}
			for (const side of [1, 3])
				edge.grid(rows.map((row) => [row[side]!, row[(side + 1) % 4]!]));
			const end = rows[s === 1 ? rows.length - 1 : 0]!;
			edge.grid(
				[
					[end[3]!, end[2]!],
					[end[0]!, end[1]!],
				],
				false,
				s === 1,
			);
		}
		const illustration =
			s === -1
				? ship
				: `<g color="#995340" transform="translate(166 128) scale(.6)">${compass}</g>`;
		const text =
			s === -1
				? `<text x="166" y="352" font-family="serif" font-size="30" letter-spacing="5">VOYAGES</text>`
				: `<text x="166" y="238" font-size="24" font-family="serif" letter-spacing="4">THE ISLAND</text>
${["We sailed until the last light", "left our little boat. Then,", "across the darkening bay,", "a single star began to blink."].map((line, i) => `<text x="166" y="${286 + 26 * i}" font-size="18" font-family="serif">${line}</text>`).join("")}`;
		const page = p.use(
			print(
				s === -1 ? "left-page" : "right-page",
				332,
				468,
				"#f5e8ce",
				`${illustration}<g text-anchor="middle" fill="#514239">${text}<path d="M70 413H262" stroke="#aa8063"/><text x="166" y="440" font-family="serif" font-size="14">${s === -1 ? 12 : 13}</text></g>`,
			),
		);
		page.grid(
			[-98.25, 98.25].map((z) =>
				profile.map<V>(([x, y]) => [x * s, y + 0.12, z]),
			),
			false,
			false,
			profile.map(([x]) => (s === 1 ? x / 141 : 1 - x / 141)),
		);
	}
	const silk = p.use(ribbon);
	silk.solid(
		[
			[96, 12.9],
			[100, 12.9],
			[104, 11.25],
			[110, 7.3],
			[123, 3.8],
		].map(([z, y]) => [
			[-4, y! + 0.3, z!],
			[4, y! + 0.3, z!],
			[4, y! - 0.3, z!],
			[-4, y! - 0.3, z!],
		]),
	);
	model.mark("gutter", [0, 13, 0]);
	return model;
}

export const books = {
	book: () => closed(false),
	dictionary: () => closed(true),
	"open-book": openBook,
};
