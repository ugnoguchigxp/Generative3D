/** Fixed observer tables (receive time UT, apparent place). See docs/solar.md. */
import { direction } from "../../../src/algorithms/solar/bodies";
import {
	add,
	cross,
	dot,
	length,
	scale,
	sub,
	unit,
	type V,
} from "../../../src/algorithms/vector";
async function request(name: string, query: Record<string, string>) {
	const url =
		"https://ssd.jpl.nasa.gov/api/horizons.api?format=text&" +
		new URLSearchParams(
			Object.entries({ ...query, CSV_FORMAT: "YES", OBJ_DATA: "NO" }).map(
				([k, x]) => [k, "'" + x + "'"],
			),
		);
	const cache = Bun.file("downloads/solar/" + name + ".txt");
	if (!(await cache.exists())) {
		const result = await fetch(url, { signal: AbortSignal.timeout(45000) });
		const text = await result.text();
		if (!result.ok || !text.includes("$$EOE")) throw Error(text.slice(-300));
		await Bun.write(cache, text);
	}
	const data = await cache.text();
	const lines = data.split("$$SOE")[1]!.split("$$EOE")[0]!.trim().split("\n");
	return { data, lines };
}
// ICRF directions **as seen from Io** at the instant it sends the light
// received on Earth. Use both the Sun and the Earth to fix the local axes.
async function vectors(id: string) {
	const { data, lines } = await request("io-" + id, {
		COMMAND: id,
		CENTER: "500@501",
		EPHEM_TYPE: "VECTORS",
		VEC_TABLE: "1",
		REF_PLANE: "FRAME",
		VEC_CORR: "LT+S",
		OUT_UNITS: "KM-S",
		TIME_TYPE: "UT",
		START_TIME: "2026-01-01 14:54",
		STOP_TIME: "2026-01-01 17:55",
		STEP_SIZE: "1 m",
	});
	if (
		!data.includes("LT+S CORRECTED") ||
		!data.includes("Reference frame : ICRF") ||
		lines.length !== 182
	)
		throw Error("vector frame");
	const rows = lines.map((line): V => {
		const [x, y, z] = line.split(",").slice(2, 5).map(Number);
		if (!Number.isFinite(x! + y! + z!)) throw Error(line);
		return [x!, y!, z!];
	});
	return (minute: number) => {
		const k = Math.floor(minute),
			a = rows[k]!;
		return add(a, sub(rows[k + 1]!, a), minute - k);
	};
}
async function shadows(table: number[][]) {
	const jupiter = await vectors("599"),
		sun = await vectors("10"),
		earth = await vectors("399");
	for (const [i, row] of table.entries()) {
		const t = 36 + i - row[6]!,
			j = jupiter(t),
			s = unit(sun(t)),
			e = unit(earth(t));
		const z = direction(row[2]!, row[3]!),
			x = unit(cross(direction(row[0]!, row[1]!), z));
		const u = unit(cross(e, s));
		const at = add(
			add(scale(z, dot(j, s)), x, dot(j, u)),
			cross(z, x),
			dot(j, cross(s, u)),
		);
		row.push(...at.map((v) => +v.toFixed(3)), Math.round(length(sun(t))));
	}
}
export async function horizons() {
	const rows = [];
	for (const [id, observer, start, end, step] of [
		["399", "301", "2026-01-01", "2026-01-02", "15 m"],
		["501", "399", "2026-01-01 15:30", "2026-01-01 18:30", "1 m"],
	] as const) {
		const { data, lines } = await request("observer-" + id, {
			COMMAND: id,
			CENTER: "500@" + observer,
			QUANTITIES: "10,12,13,14,15,17,21,24",
			START_TIME: start,
			STOP_TIME: end,
			STEP_SIZE: step,
		});
		const dir = id === "399" ? 1 : -1;
		if (
			!data
				.match(/Target pole\/equ.*\{(\w+)-longitude positive/)?.[1]
				?.startsWith(dir === 1 ? "East" : "West")
		)
			throw Error("target coordinate convention");
		const table = lines.map((line) => {
			const p = line.split(",").map((x) => x.trim());
			const n = (i: number) => {
				if (!p[i] || !Number.isFinite(Number(p[i]))) throw Error(line);
				return Number(p[i]);
			};
			const code = "*tOpuPU".indexOf(p[5]!);
			if (!p[5] || code < 0) throw Error(line);
			return [
				dir * n(7),
				n(8),
				dir * n(9),
				n(10),
				-n(11),
				n(6),
				n(13),
				n(14),
				code,
			];
		});
		if (table.length !== (dir === 1 ? 97 : 181)) throw Error("time span");
		if (id === "501") await shadows(table);
		rows.push(table);
	}
	const path = "film/solar/positions.json";
	await Bun.write(path, JSON.stringify(rows));
	const fmt = Bun.spawnSync([process.execPath, "fmt", path]);
	if (!fmt.success) throw Error(fmt.stderr.toString());
}
