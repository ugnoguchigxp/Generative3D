/** The pictures that ./athens.py puts on a pot, black on clay as they were painted there, and on the ground: what is good in somebody, in four. */
import { join } from "node:path";
import sharp from "sharp";

/** As wide and as high as the picture on the pot is. */
const [WIDE, HIGH] = [640, 372];
const CLAY = "#b37354";
const BLACK = "#2b2322";
const LINE = "#c98f6e";
const WINE = "#7a3b33";
const PALE = "#dccbb0";

/** A band with a wave that rolls in on itself, along the foot of the picture. */
const band = (y: number) =>
	Array.from(
		{ length: 22 },
		(_, i) =>
			`<path d="M${i * 30 - 8} ${y + 16}h30M${i * 30} ${y + 14}c0 -14 18 -16 18 -5c0 7 -9 6 -9 1" fill="none" stroke="${BLACK}" stroke-width="3.4"/>`,
	).join("");
/** Somebody's head from beside, looking to the right (or the left): a beard, a band round the hair. */
const headAt = (x: number, y: number, size = 1, left = false, beard = true) =>
	`<g transform="translate(${x} ${y}) scale(${left ? -size : size} ${size})"><path d="M-15 -8c0 -16 28 -20 30 0l1 5l6 7l-6 2l1 6l-3 ${beard ? "14c-8 5 -14 0 -16 -8" : "5h-12"}l-2 8h-12c2 -8 -1 -10 -1 -14c-3 -5 -2 -14 2 -20z" fill="${BLACK}"/><path d="M-14 -7c10 -4 18 -4 28 -1" fill="none" stroke="${WINE}" stroke-width="4"/><circle cx="7" cy="-1" r="2.6" fill="${LINE}"/></g>`;
/** Somebody's head as they lie on their back, their eyes shut. */
const lying = (x: number, y: number, size: number) =>
	`<g transform="translate(${x} ${y}) scale(${size})"><path d="M-19 4c-2 -14 4 -20 13 -21l4 0l3 -8l5 9l3 0l2 -3l3 3l2 -2l3 3l5 1l3 5l-2 6l16 6v13h-36c-14 0 -22 -3 -24 -12z" fill="${BLACK}"/><path d="M-10 -16l-3 28" stroke="${WINE}" stroke-width="4"/><path d="M-4 -10l6 1" stroke="${LINE}" stroke-width="2.4"/></g>`;
const limb = (d: string, wide: number, of = BLACK) =>
	`<path d="${d}" fill="none" stroke="${of}" stroke-width="${wide}" stroke-linecap="round" stroke-linejoin="round"/>`;
const fold = (d: string) =>
	`<path d="${d}" fill="none" stroke="${LINE}" stroke-width="2.4" stroke-linecap="round"/>`;

/** A ship under a torn sail in a high sea: whoever is on it holds on. */
const sea = `
<g transform="rotate(-13 320 220)">
<path d="M96 196c-20 -18 -24 -42 -8 -58c10 26 30 44 62 48l330 8c40 -2 66 -12 84 -34c8 30 -8 60 -44 78l-350 4c-40 -4 -62 -20 -74 -46z" fill="${BLACK}"/>
<path d="M120 208l390 6" stroke="${LINE}" stroke-width="3"/><circle cx="520" cy="196" r="9" fill="${PALE}"/><circle cx="520" cy="196" r="4" fill="${BLACK}"/>
${limb("M318 190L318 30", 9)}${limb("M212 52L432 40", 7)}
<path d="M222 56c-14 40 -8 70 10 96l42 -18l28 22l34 -24l30 20l40 -34c20 -26 20 -52 10 -76z" fill="${PALE}" stroke="${BLACK}" stroke-width="4"/>
<path d="M262 56c-6 30 -4 54 6 80M352 50c8 28 6 56 -4 82" stroke="${BLACK}" stroke-width="2.4" fill="none"/>
${limb("M318 34L120 180", 2.6)}${limb("M318 34L520 180", 2.6)}
${headAt(196, 146, 0.86)}${limb("M192 166L186 196", 22)}${limb("M196 170L226 160L244 178", 8)}
${headAt(430, 146, 0.86, true)}${limb("M434 166L440 196", 22)}${limb("M430 170L398 160L380 180", 8)}
</g>
<path d="M0 372V262c36 -46 84 -40 92 -8c-14 -12 -34 -8 -34 10c0 26 46 24 78 -8c34 -36 86 -34 96 2c-14 -14 -36 -10 -36 8c0 24 52 24 88 -4c36 -32 86 -30 94 4c-14 -12 -36 -8 -34 10c2 22 52 20 86 -10c34 -32 84 -30 94 4c-14 -12 -36 -8 -34 8c2 18 32 16 58 -8c30 -30 84 -34 122 -2V372z" fill="${BLACK}"/>
<path d="M0 300c60 34 120 6 160 -6c50 26 90 20 150 -2c60 26 110 12 150 -6c60 22 120 14 180 -4" fill="none" stroke="${LINE}" stroke-width="3"/>
<path d="M0 330c70 22 130 4 180 -4c60 18 110 10 160 -2c70 18 180 10 300 -4" fill="none" stroke="${LINE}" stroke-width="2.4"/>`;

/** Somebody ill on a couch, and one who sits by them. */
const sick = `
${band(338)}
<path d="M120 236h400v22h-400z" fill="${BLACK}"/><path d="M132 258l-8 76h20l6 -76zM488 258l4 76h20l-4 -76z" fill="${BLACK}"/>
<path d="M112 176h22v82h-22zM508 206h18v52h-18z" fill="${BLACK}"/><path d="M134 240h370" stroke="${PALE}" stroke-width="4" stroke-dasharray="14 9"/>
<path d="M136 236c-4 -30 8 -44 30 -44s40 14 44 44z" fill="${PALE}" stroke="${BLACK}" stroke-width="4"/>
<path d="M190 236c10 -32 50 -46 96 -44c70 2 130 14 200 22c14 4 18 14 16 22z" fill="${WINE}" stroke="${BLACK}" stroke-width="4"/>
${fold("M250 200c-8 12 -10 22 -8 34M316 200c-8 12 -10 22 -8 34M386 208c-6 8 -8 16 -6 26M448 214c-4 6 -6 12 -4 20")}
${lying(176, 204, 1.2)}
${limb("M232 204L262 236L250 272", 13)}
<path d="M300 334v-52h74v52M292 282h90" stroke="${BLACK}" stroke-width="9" fill="none"/>
<path d="M322 284c-6 -40 -2 -74 14 -100c22 -8 40 4 44 26l6 74c26 -4 26 14 12 22l-2 28h-26l-2 -34z" fill="${BLACK}"/>
${fold("M344 192c-6 30 -4 60 4 86M362 200c0 30 4 50 10 74")}
${headAt(344, 152, 1.18, true)}${limb("M338 200L286 206L242 180", 12)}`;

/** Somebody who sits by an empty jar, and turns a purse out in which nothing is. */
const poor = `
${band(338)}<g transform="translate(-60 -40) scale(1.12)">
<path d="M196 334v-62h92v62z" fill="${BLACK}"/><path d="M196 288h92M196 304h92" stroke="${LINE}" stroke-width="2.6"/>
<path d="M206 274c-10 -48 -6 -86 16 -112c26 -10 46 2 52 26l8 66c48 -2 66 10 62 28l-6 52h-28l-2 -46l-54 -2z" fill="${BLACK}"/>
${fold("M232 172c-8 34 -6 66 4 96M254 180c0 34 6 58 16 78M290 262c14 0 26 2 36 8")}
<path d="M306 334h50v-12h-50z" fill="${BLACK}"/>
<g transform="rotate(16 246 130)">${headAt(246, 128, 1.25)}</g>
${limb("M256 180L318 206L356 178", 14)}${limb("M244 186L306 226L366 204", 13)}
<path d="M352 164c-10 24 -10 40 -2 52l30 4c12 -14 10 -34 -2 -52l-8 -12h-10z" fill="${WINE}" stroke="${BLACK}" stroke-width="4"/>
<path d="M352 216l4 14l8 -10l6 12l8 -10" fill="none" stroke="${BLACK}" stroke-width="4"/>
<g transform="rotate(84 500 300)"><path d="M468 250c-16 -20 -14 -34 -2 -44h68c12 10 14 24 -2 44c22 34 12 76 -18 96h-28c-30 -20 -40 -62 -18 -96z" fill="${BLACK}"/><path d="M462 280h76M460 296h80" stroke="${LINE}" stroke-width="3"/><path d="M466 206h68" stroke="${PALE}" stroke-width="5"/></g>
<path d="M96 334c-2 -20 6 -34 22 -34s26 14 24 34z" fill="${BLACK}"/><path d="M98 304h40" stroke="${PALE}" stroke-width="4"/></g>`;

/** A boar that runs at whoever is before it. */
const boar = `
${band(338)}
<path d="M112 214c10 -52 60 -84 124 -84c60 -6 120 6 160 34c30 4 62 22 84 50l44 26c10 8 8 22 -4 26l-52 6c-24 14 -56 20 -84 16c-60 14 -140 14 -190 0c-50 -6 -84 -34 -82 -74z" fill="${BLACK}"/>
<path d="M150 158l-6 -26l20 14l2 -30l22 20l6 -32l20 24l10 -32l18 26l14 -30l16 28l18 -26l14 28l20 -20l12 26l22 -14l8 26l22 -6l2 24z" fill="${BLACK}"/>
${limb("M396 268L450 300L438 332", 24)}${limb("M372 280L404 318L386 334", 20)}${limb("M170 270L128 304L98 330", 24)}${limb("M206 282L180 318L150 334", 20)}
${limb("M116 204c-20 -10 -30 -26 -20 -40c8 -8 18 0 12 10", 7)}
<path d="M396 190l22 -40l18 44z" fill="${BLACK}" stroke="${LINE}" stroke-width="3"/>
<circle cx="452" cy="214" r="7" fill="${PALE}"/><circle cx="453" cy="214" r="3" fill="${BLACK}"/>
<path d="M488 268c2 -22 10 -36 28 -44c-2 18 -4 32 -12 44z" fill="${PALE}"/><path d="M462 272c0 -16 6 -28 18 -36c2 14 0 26 -4 36z" fill="${PALE}"/>
<path d="M388 172c-14 30 -14 66 4 98" stroke="${WINE}" stroke-width="9" fill="none"/>${fold("M180 176c-14 26 -12 56 6 80M232 160c40 -8 90 -4 126 14")}`;

/** A lion that goes with its mouth open. */
const lion = `
${band(338)}
<path d="M118 206c14 -34 56 -44 104 -36c50 8 104 4 150 -20l40 90c-30 26 -80 34 -132 26c-40 10 -84 12 -118 2c-34 -6 -52 -32 -44 -62z" fill="${BLACK}"/>
${limb("M126 196C70 190 58 130 92 96", 10)}<path d="M84 104c-6 -26 12 -42 30 -40c0 18 -8 34 -30 40z" fill="${BLACK}"/>
${limb("M150 250L112 286L122 330L98 332", 24)}${limb("M196 262L206 300L186 332L166 334", 20)}${limb("M376 240L420 284L412 330L438 332", 24)}${limb("M336 262L326 300L334 332L358 334", 20)}
<path d="M356 116l24 -26l12 16l22 -24l12 20l24 -16l4 24l26 -4l-6 24l18 10l-16 18l10 18l-22 10l2 24l-24 2l-6 22l-22 -8l-16 18l-16 -16l-22 8l-6 -22l-22 -4l4 -24l-18 -14l14 -18l-10 -20l20 -8z" fill="${WINE}" stroke="${BLACK}" stroke-width="5"/>
<path d="M398 130c20 -24 62 -24 80 0l36 16c8 6 8 18 0 24l-16 2l-22 12l24 10l-4 18c-26 14 -70 8 -92 -18c-18 -18 -20 -44 -6 -64z" fill="${BLACK}"/>
<path d="M474 184l26 -10l-4 12l8 8l-6 6z" fill="${PALE}"/><path d="M500 170l-3 14l-8 -10zM492 204l-2 -14l-8 10z" fill="${PALE}"/><circle cx="458" cy="150" r="7" fill="${PALE}"/><circle cx="459" cy="150" r="3" fill="${BLACK}"/>
<path d="M404 128l-8 -26l24 12z" fill="${BLACK}"/>${fold("M168 184c-10 22 -8 44 6 64M240 188c30 8 70 4 98 -8")}`;

/** A hunter and his dog, who go after the tracks of what is no longer to be seen. */
const track = (x: number, y: number) =>
	`<path d="M${x} ${y}c-2 -13 2 -21 9 -21c4 7 4 15 0 22zM${x + 14} ${y}c-4 -8 -3 -16 2 -22c7 1 10 10 7 21z" fill="${BLACK}"/>`;
const hunter = `
${band(338)}
${limb("M74 236L352 128", 6)}<path d="M346 118l40 -6l-30 26z" fill="${BLACK}"/>
${limb("M168 232L122 280L70 296L58 316", 22)}${limb("M196 236L236 282L222 330L246 334", 23)}
<path d="M142 236c0 -46 12 -82 36 -102c24 -8 44 4 48 28l2 76c-26 14 -62 14 -86 -2z" fill="${WINE}" stroke="${BLACK}" stroke-width="5"/>${fold("M178 146c-10 30 -14 60 -12 92M204 146c0 30 0 60 4 94")}
<g transform="rotate(14 212 104)">${headAt(214, 102, 1.2, false, false)}</g>
${limb("M182 154L166 194L194 192", 13)}${limb("M212 156L252 176L276 160", 13)}
<path d="M316 246c-16 -8 -26 -24 -22 -40c8 12 18 20 34 20c34 -8 76 -8 112 2l40 26c14 8 32 26 40 40c-2 10 -12 12 -20 6l-30 -14l-22 -8c-28 6 -62 8 -92 6c-20 -4 -36 -20 -40 -38z" fill="${BLACK}"/>
<path d="M456 244l-6 -24l28 20z" fill="${BLACK}"/><circle cx="484" cy="272" r="4" fill="${PALE}"/><path d="M438 236c-6 16 -6 26 -2 40" stroke="${WINE}" stroke-width="8" fill="none"/>
${limb("M328 272L300 304L276 330", 14)}${limb("M344 280L352 308L332 334", 14)}${limb("M420 278L450 306L444 334", 14)}${limb("M404 282L400 312L418 334", 13)}
${[508, 546, 584, 618].map((x, i) => track(x, 332 - (i % 2) * 12)).join("")}`;

/** The same man three times: he lies ill, he sits up, he walks; between them who heals him, with one hand to each side. */
const standing = (x: number, left: boolean, arms: string) =>
	`<path d="M${x - 26} 334c-6 -60 -6 -118 6 -154c14 -10 30 -10 42 0c12 40 12 94 4 154z" fill="${BLACK}"/>${fold(`M${x - 6} 190c-8 44 -8 90 -2 136M${x + 10} 190c6 40 4 88 0 136`)}${headAt(x, 146, 1.15, left)}${arms}`;
const heals = `
${band(338)}
<path d="M24 270h150v16h-150zM32 286v48M164 286v48" fill="${BLACK}" stroke="${BLACK}" stroke-width="10"/>
<path d="M66 268c10 -26 40 -34 100 -14v14z" fill="${WINE}" stroke="${BLACK}" stroke-width="4"/>${lying(50, 248, 1.05)}
${standing(230, true, limb("M222 196L186 212L142 236", 11))}
<path d="M326 334v-50h64v50M318 284h80" stroke="${BLACK}" stroke-width="9" fill="none"/>
<path d="M340 286c-8 -44 -2 -74 14 -92c18 -6 32 4 36 24l4 66h26v50h-20v-34l-50 -4z" fill="${WINE}" stroke="${BLACK}" stroke-width="4"/>${headAt(356, 168, 1.08)}
${limb("M240 196L290 208L332 218", 11)}
${limb("M538 262L506 298L486 334", 17)}${limb("M546 262L574 296L582 334", 17)}
<path d="M516 270c-4 -40 0 -70 12 -92c14 -8 28 -4 36 6c8 30 8 60 6 88z" fill="${WINE}" stroke="${BLACK}" stroke-width="4"/>${headAt(546, 146, 1.12)}${limb("M556 196L592 210L616 188", 10)}${limb("M534 196L504 218L490 244", 10)}
${limb("M432 250L468 250M457 241L468 250L457 259", 5)}
${["昔", "今", "これから"].map((it, i) => `<text x="${[96, 372, 542][i]}" y="82" font-family="sans-serif" font-weight="bold" font-size="42" text-anchor="middle" fill="${PALE}">${it}</text>`).join("")}`;

const drawn: Readonly<Record<string, string>> = {
	sea,
	sick,
	poor,
	boar,
	lion,
	heals,
	hunter,
};
export const potPictures = Object.fromEntries(
	Object.entries(drawn).map(([what, picture]) => [
		`paintedpot-${what}`,
		async (work: string) => {
			const frame = `<path d="M0 6h${WIDE}M0 ${HIGH - 6}h${WIDE}" stroke="${BLACK}" stroke-width="7"/>`;
			await sharp(
				Buffer.from(
					`<svg xmlns="http://www.w3.org/2000/svg" width="${WIDE}" height="${HIGH}"><rect width="100%" height="100%" fill="${CLAY}"/>${picture}${frame}</svg>`,
				),
			)
				.png()
				.toFile(join(work, `paintedpot-${what}.png`));
		},
	]),
);

/** The four parts of the ring: on the left as they are drawn in the sand, on the right with their colours. */
export async function goodRing(work: string) {
	const size = 640;
	const [c, r] = [size / 2, size * 0.49];
	const quarter = (from: number, fill: string) => {
		const at = (a: number) =>
			`${c + r * Math.cos((a * Math.PI) / 180)} ${c + r * Math.sin((a * Math.PI) / 180)}`;
		return `<path d="M${c} ${c}L${at(from)}A${r} ${r} 0 0 1 ${at(from + 90)}Z" fill="${fill}"/>`;
	};
	const word = (text: string, x: number, y: number, high: number, of: string) =>
		`<text x="${x}" y="${y}" font-family="sans-serif" font-weight="bold" font-size="${high}" text-anchor="middle" fill="${of}">${text}</text>`;
	const words = (of: string) =>
		word("正しさ", c, c - 158, 66, of) +
		word("勇気", c, c + 206, 84, of) +
		word("欲ばら", c + 184, c - 6, 56, of) +
		word("ない心", c + 184, c + 56, 56, of) +
		word("ほかの", c - 184, c - 6, 56, of) +
		word("よい所", c - 184, c + 56, 56, of);
	const lines = (of: string) => {
		const d = r * Math.SQRT1_2;
		return `<path d="M${c - d} ${c - d}L${c + d} ${c + d}M${c + d} ${c - d}L${c - d} ${c + d}" stroke="${of}" stroke-width="9"/><circle cx="${c}" cy="${c}" r="${r - 5}" fill="none" stroke="${of}" stroke-width="10"/>`;
	};
	const dim = `<rect width="${size}" height="${size}" fill="#b5a284"/>${words("#6b5744")}${lines("#6b5744")}`;
	const lit = `<rect width="${size}" height="${size}" fill="#b5a284"/>${quarter(45, "#9b5a47")}${quarter(135, "#786c80")}${quarter(225, "#5b7281")}${quarter(-45, "#727d5e")}${words("#f3e8d2")}${lines("#4a3a2e")}`;
	await sharp(
		Buffer.from(
			`<svg xmlns="http://www.w3.org/2000/svg" width="${2 * size}" height="${size}">${dim}<g transform="translate(${size} 0)">${lit}</g></svg>`,
		),
	)
		.resize(1024, 512)
		.png()
		.toFile(join(work, "goodring.png"));
}
