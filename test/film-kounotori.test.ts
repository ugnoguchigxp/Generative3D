import { expect, test } from "bun:test";
import { CylinderGeometry, Group, Mesh, SphereGeometry, Vector3 } from "three";
import { readPart } from "../scripts/film/json/source";
import shots from "../works/kounotori/shots.json" with { type: "json" };
import script from "../works/kounotori/script.json" with { type: "json" };

test("こうのとりの各場で、読み物の語りと収録用の文が同じ順に並ぶ", async () => {
	const text = await Bun.file(
		new URL("../works/kounotori/screenplay.md", import.meta.url),
	).text();
	expect(text.startsWith(`# ${script.title}\n`)).toBe(true);
	expect(text.trimEnd().endsWith(script.credit)).toBe(true);
	const parts = text.split(/^## /m).slice(1);
	expect(parts).toHaveLength(script.scenes.length);
	let start = 0;
	for (const [i, { name, lines, seconds }] of script.scenes.entries()) {
		const part = parts[i]!;
		const stamp = [Math.floor(start / 60), start % 60]
			.map((n) => String(n).padStart(2, "0"))
			.join(":");
		expect(part.split("\n")[0]).toBe(`${i + 1}　${name}　${stamp}`);
		expect([...part.matchAll(/^「(.+)」$/gm)].map((m) => m[1])).toEqual(
			lines.map((line) => line.text),
		);
		let previous = -1;
		for (const line of lines) {
			expect(line.at).toBeGreaterThan(previous);
			expect(line.at).toBeLessThan(seconds);
			expect(line.text).not.toContain(script.credit);
			previous = line.at;
		}
		start += seconds;
	}
});

type Beat = { id: string; from: number; to: number; text: string };
type Timing = {
	opening: number;
	frozen: number;
	duration: number;
	beats: Beat[];
	when(scene: number, second: number): number;
	locate(time: number): { n: number; u: number; words: string; t: number };
};
const timing = () => readPart<Timing>("works/kounotori/timing.json");

test("こうのとりの81カットは収録後も順に続き、飛び越しても同じ場面を引ける", async () => {
	const { duration, when, locate } = await timing();
	let next = 1;
	for (const [i, rows] of shots.entries()) {
		let start = 0;
		for (const row of rows) {
			const [n, , at, seconds] = row as [
				number,
				string,
				number,
				number,
				number,
			];
			expect(n).toBe(next++);
			expect(at).toBe(start);
			start += seconds;
			const cut = when(i + 1, at);
			const end = when(i + 1, start);
			expect(locate(end - 1 / 24).n).toBe(n);
			expect(locate(cut).n).toBe(n);
			expect(locate(cut).u).toBeCloseTo(0, 5);
		}
		expect(start).toBe(script.scenes[i]!.seconds);
	}
	expect(next).toBe(82);
	expect(duration * 24).toBeCloseTo(Math.round(duration * 24), 5);
	expect(locate(duration - 6).words).toBe(script.credit);
	expect(locate(duration - 1 / 24).words).toBe("");
});

test("題の５秒は一覧の写真にも使え、最後の語りの後は絵が12秒止まる", async () => {
	const { opening, frozen, duration, locate, beats, when } = await timing();
	const { episode } = await readPart<{
		episode: { titleAt: number; scenes: { from: number; to: number }[] };
	}>("works/kounotori/episode.json");
	expect(episode.scenes[0]?.from).toBe(0);
	expect(episode.scenes.at(-1)?.to).toBe(duration);
	expect(episode.titleAt).toBe(2.6);
	expect(opening).toBe(5);
	for (const at of [0, episode.titleAt, opening - 1 / 24]) {
		expect(locate(at).n).toBe(0);
		expect(locate(at).words).toBe("");
	}
	expect(when(1, 0)).toBe(opening);
	expect(locate(opening).n).toBe(1);
	expect(beats[0]!.from).toBeGreaterThanOrEqual(opening);
	expect(frozen).toBeGreaterThanOrEqual(beats.at(-1)!.to);
	expect(duration - frozen).toBe(12);
	expect(locate(duration - 0.1).t).toBe(locate(frozen).t);
});

test("両ロケット共通のタンクと白帯に同じ半径の面が重ならない", async () => {
	const { kit } = await readPart<{ kit: () => object }>(
		"works/kounotori/metal.json",
	);
	const { stack } = await readPart<{
		stack: (w: object, soy: boolean) => { core: Group; boost: Group[] };
	}>("works/kounotori/stack.json");
	const { core, boost } = stack(
		{ ...kit(), p: new Group(), badge: () => new Group() },
		true,
	);
	const bands = core.children
		.flatMap((part) => {
			if (
				!(part instanceof Mesh) ||
				!(part.geometry instanceof CylinderGeometry)
			)
				return [];
			const { radiusTop, radiusBottom, height } = part.geometry.parameters;
			if (radiusTop !== 1.5 || radiusBottom !== radiusTop) return [];
			return [
				{ lo: part.position.y - height / 2, hi: part.position.y + height / 2 },
			];
		})
		.sort((a, b) => a.lo - b.lo);
	expect(bands.length).toBeGreaterThanOrEqual(5);
	for (let i = 1; i < bands.length; i++)
		expect(bands[i]!.lo).toBeCloseTo(bands[i - 1]!.hi, 6);
	expect(bands[0]?.lo).toBeCloseTo(1.545);
	expect(bands.at(-1)?.hi).toBeCloseTo(36.94);
	for (const side of boost) {
		const top = side.children.find(
			(p): p is Mesh<CylinderGeometry> =>
				p instanceof Mesh &&
				p.geometry instanceof CylinderGeometry &&
				p.geometry.parameters.height === 11,
		)!;
		const points = top.geometry.getAttribute("position");
		let low = Infinity;
		let high = -Infinity;
		for (let i = 0; i < points.count; i++) {
			if (points.getY(i) > 0) continue;
			low = Math.min(low, points.getX(i) + top.position.x);
			high = Math.max(high, points.getX(i) + top.position.x);
		}
		expect(low + high).toBeCloseTo(0, 5);
	}
});

test("追走、気密の確認、見送りは先に絵を見せ、受信と歓声は傘が開いてから", async () => {
	const { beats, when, locate, duration } = await timing();
	expect(beats).toHaveLength(85);
	const line = (id: string) => beats.find((b) => b.id === id)!;
	for (const b of beats) {
		expect(locate(b.from + 0.05).words).toBe(b.text);
	}
	for (const [a, b, pause] of [
		["4-1", "4-2", 3.2],
		["8-7", "8-8", 4],
		["9-4", "9-5", 6],
	] as const) {
		expect(line(b).from - line(a).to).toBeGreaterThanOrEqual(pause - 0.001);
	}
	const { sounds } = await readPart<{
		sounds: { file: URL; at: number; long?: number; music?: boolean }[];
	}>("works/kounotori/sound.json");
	const cheer = sounds.find((s) => s.file.pathname.endsWith("/cheer.mp3"))!;
	expect(
		sounds.find((s) => s.file.pathname.endsWith("/music/title.mp3")),
	).toMatchObject({ at: 0, long: 5 });
	expect(
		sounds.find((s) => s.file.pathname.endsWith("/music/end.mp3")),
	).toMatchObject({ at: duration - 12, long: 12 });
	expect(cheer.at).toBeGreaterThan(when(12, 7));
	expect(cheer.at).toBeLessThan(line("12-1").from);
	expect(locate(cheer.at).n).toBe(73);
	for (const sound of sounds) {
		expect(await Bun.file(sound.file).exists()).toBe(true);
		if (sound.music)
			expect(sound.at + sound.long!).toBeLessThanOrEqual(duration + 0.001);
	}
	expect(beats.at(-1)?.text).toBe("おかえり。");
	expect(duration - line("13-6").to).toBeGreaterThanOrEqual(5.99);
});

test("ソユーズは四つの主ノズルを持ち、横から映す間に補助機の先端が一度だけ接する", async () => {
	const { kit } = await readPart<{ kit(): object }>(
		"works/kounotori/metal.json",
	);
	const { stack } = await readPart<{
		stack(
			w: object,
			soy: boolean,
		): { boost: Group[]; jets: { tag: number; vernier: boolean }[] };
	}>("works/kounotori/stack.json");
	const { strike } = await readPart<{ strike(b: Group, q: number): void }>(
		"works/kounotori/flight.json",
	);
	const { boost, jets } = stack(
		{ ...kit(), p: new Group(), badge: () => new Group() },
		true,
	);
	const count = (tag: number, vernier: boolean) =>
		jets.filter((j) => j.tag === tag && j.vernier === vernier).length;
	expect([count(0, false), count(0, true)]).toEqual([4, 4]);
	expect([count(1, false), count(1, true)]).toEqual([16, 8]);
	const side = boost[0]!;
	const tip = side.children.find(
		(m): m is Mesh<SphereGeometry> =>
			m instanceof Mesh &&
			m.geometry instanceof SphereGeometry &&
			m.position.y > 19,
	)!;
	const points = tip.geometry.getAttribute("position");
	const contact: number[] = [];
	const position = new Vector3();
	const gaps = Array.from({ length: 120 }, (_, i) => {
		strike(side, 25 + i / 24);
		side.updateMatrixWorld(true);
		let gap = Infinity;
		for (let j = 0; j < points.count; j++) {
			position.fromBufferAttribute(points, j).applyMatrix4(tip.matrixWorld);
			gap = Math.min(gap, Math.hypot(position.x, position.z) - 1.5);
		}
		if (gap < 0.001) contact.push(i);
		return gap;
	});
	expect(Math.min(...gaps)).toBeGreaterThanOrEqual(-0.00001);
	expect(contact).toEqual([42]);
	expect(gaps[0]).toBeGreaterThan(1);
	expect(gaps[54]).toBeGreaterThan(0.5);
});

test("陸と海の傘の24本の索は縁につながり、着地後も伸びない", async () => {
	const { kit } = await readPart<{ kit(): object }>(
		"works/kounotori/metal.json",
	);
	const { canopy } = await readPart<{
		canopy(
			root: Group,
			w: object,
		): (
			visible: boolean,
			open: number,
			inflate: number,
			taut: number,
			drift: number,
			apex: number,
			ground: boolean,
			u: number,
		) => void;
	}>("works/kounotori/canopy.json");
	const root = new Group();
	const fly = canopy(root, kit());
	const [dome, ...ropes] = root.children;
	expect(ropes).toHaveLength(24);
	const lengths: number[] = [];
	for (const ground of [false, true]) {
		for (const u of ground ? [0.79, 0.84, 0.92, 0.99] : [0.85]) {
			fly(true, ground ? 8 : 4.5, 1, 1, ground ? 0 : 0.07, 3.96, ground, u);
			const local = dome!.matrix.clone().invert();
			for (const [i, rope] of ropes.entries()) {
				const geometry = (rope as Mesh<CylinderGeometry>).geometry;
				const { radialSegments, heightSegments } = geometry.parameters;
				const vertices = geometry.getAttribute("position");
				const center = new Vector3();
				const previous = new Vector3();
				const vertex = new Vector3();
				let length = 0;
				for (let row = 0; row <= heightSegments; row++) {
					previous.copy(center);
					center.set(0, 0, 0);
					// 円周の最後の点は最初の点と重なる。
					const first = row * (radialSegments + 1);
					for (let j = 0; j < radialSegments; j++) {
						center.add(vertex.fromBufferAttribute(vertices, first + j));
					}
					center.divideScalar(radialSegments);
					if (row) length += previous.distanceTo(center);
				}
				const { x, y, z } = center.applyMatrix4(local);
				const angle = (i * Math.PI) / 12;
				const radius = 0.96 * (1 - 0.33 * 0.036 + (0.016 * y) / 0.024) * 0.92;
				expect(x).toBeCloseTo(radius * Math.cos(angle), 5);
				expect(z).toBeCloseTo(radius * Math.sin(angle), 5);
				expect(Math.abs(y)).toBeLessThan(0.037);
				if (ground) {
					lengths[i] ??= length;
					expect(length).toBeCloseTo(lengths[i]!, 5);
				}
			}
		}
	}
});

test("シャインマスカットはどの２粒の間にも分離面がある", async () => {
	const { kit } = await readPart<{ kit(): object }>(
		"works/kounotori/metal.json",
	);
	const { produce } = await readPart<{
		produce(parent: Group, w: object): { grapes: Group };
	}>("works/kounotori/produce.json");
	const { grapes } = produce(new Group(), kit());
	const fruits = grapes.children.filter(
		(o): o is Mesh<SphereGeometry> =>
			o instanceof Mesh && o.geometry instanceof SphereGeometry,
	);
	expect(fruits.length).toBe(27);
	for (const [i, a] of fruits.entries()) {
		for (const b of fruits.slice(i + 1)) {
			const normal = b.position.clone().sub(a.position).normalize();
			const extent = (o: Mesh<SphereGeometry>) => {
				const axis = normal
					.clone()
					.applyQuaternion(o.quaternion.clone().invert())
					.multiply(o.scale);
				return axis.length() * o.geometry.parameters.radius;
			};
			expect(a.position.distanceTo(b.position)).toBeGreaterThan(
				extent(a) + extent(b),
			);
		}
	}
});
