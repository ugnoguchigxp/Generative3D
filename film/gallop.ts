/** One turn of the gallop. Units on this clock are the intervals between photographs. */
export const seconds = 0.44;
export const stride = 11 * 0.6858;
export const beats = [
	{ foot: "RH", down: 2.85, up: 4.94 },
	{ foot: "LH", down: 4.7, up: 6.84 },
	{ foot: "RF", down: 5.99, up: 8.49 },
	{ foot: "LF", down: 8.46, up: 11.04 },
] as const;
export const wrap = (f: number) => {
	// Subtracting a strike from a wrapped phase can leave a tiny negative
	// number. Its positive remainder rounds to 11, the next strike.
	const u = f - 11 * Math.floor(f / 11);
	return u === 11 ? 0 : u;
};
export const reach = (foot: (typeof beats)[number]["foot"]) =>
	foot === "RF" ? 1.32 : foot === "LF" ? 1.373 : 0.185;
