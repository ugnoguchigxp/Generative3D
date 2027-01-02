const paths: Record<string, string> = {
	write:
		"M12 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-7M16 5l3 3M10 11l8-8a2.12 2.12 0 0 1 3 3l-8 8-4 1z",
	plus: "M12 4V20M4 12H20",
	insert: "M19 19 5 5M5 16V5h11",
	gear: "M9 2H15L16 5L19 6L22 10L20 13L21 17L17 21L13 20L10 22L6 20L5 17L2 15V9L5 8L6 5L9 5ZM16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12",
	orbit:
		"M19 12a7 7 0 1 1-7-7 7 7 0 0 1 7 7M5 11C-6 27 21 14 22 6Q23 3 17 5M5 16L4 17M18 3V1M17 2H19",
	world:
		"M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0M2 12H22M12 2Q3 12 12 22Q21 12 12 2",
	bridge:
		"M2 17H22M6 21V4M18 21V4M2 13Q5 10 6 5Q12 19 18 5Q19 10 22 13M10 12V17M14 12V17",
	chat: "M5 3H19Q22 3 22 6V15Q22 18 19 18H9L4 22V18Q2 18 2 15V6Q2 3 5 3ZM6 8H18M6 13H13",
	split: "M4 3H20Q22 3 22 5V19Q22 21 20 21H4Q2 21 2 19V5Q2 3 4 3ZM10 3V21",
	cube: "M12 2L21 7V17L12 22L3 17V7L12 2ZM3 7L12 12L21 7M12 12V22",
	send: "M12 20V4M5 11L12 4L19 11",
	reset: "M3 10a9 9 0 1 1 2 8M3 4V10H9",
	undo: "M4 10H15A6 6 0 0 1 15 22M10 4L4 10L10 16",
	compare: "M10 4H3V20H10ZM14 4H21V20H14Z",
	play: "M5 3L20 12L5 21Z",
	pause: "M5 4H9V20H5ZM15 4H19V20H15Z",
	code: "M7 6L1 12L7 18M17 6L23 12L17 18M14 3L10 21",
	close: "M5 5L19 19M19 5L5 19",
	stop: "M6 6H18V18H6Z",
	arrow: "M5 19L19 5H7M19 5V17",
	spark: "M10 3Q11 12 19 13Q11 14 10 22Q9 14 1 13Q9 12 10 3ZM19 2V8M16 5H22",
};
export function icon(name: string) {
	const i = document.createElement("i");
	const ns = "http://www.w3.org/2000/svg";
	const svg = document.createElementNS(ns, "svg"),
		p = document.createElementNS(ns, "path");
	svg.setAttribute("viewBox", "0 0 24 24");
	svg.setAttribute("aria-hidden", "true");
	p.setAttribute("d", paths[name]!);
	svg.append(p);
	i.append(svg);
	return i;
}
