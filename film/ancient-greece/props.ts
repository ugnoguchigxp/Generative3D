/** 手に持つ物と、置いてある物。どれもメートルで、置く物は足もとの真ん中、持つ物は真ん中が原点。 */
import * as T from "three";
import { drawHand } from "./hand";
import {
	agedTimber,
	beam,
	cloth,
	discard,
	mesh,
	paintedWood,
	randomFrom,
	seeded,
} from "./look";
import { joined } from "./masonry";

const { PI, sin, cos, min } = Math;
const V = T.Vector3;
const plain = (color: string, roughness = 0.85, metalness = 0) =>
	new T.MeshStandardMaterial({
		color,
		roughness,
		metalness,
		side: T.DoubleSide,
	});
function drawn(
	wide: number,
	high: number,
	paint: (c: CanvasRenderingContext2D) => void,
) {
	const canvas = document.createElement("canvas");
	canvas.width = wide;
	canvas.height = high;
	paint(canvas.getContext("2d")!);
	const map = new T.CanvasTexture(canvas);
	map.colorSpace = T.SRGBColorSpace;
	map.anisotropy = 8;
	return map;
}
const thing = (name: string, ...parts: T.Object3D[]) => {
	const root = new T.Group();
	root.name = name;
	root.add(...parts);
	return { root, dispose: () => discard(root) };
};
const along = (
	points: readonly T.Vector3[],
	radius: number,
	steps: number,
	sides = 6,
) =>
	new T.TubeGeometry(new T.CatmullRomCurve3([...points]), steps, radius, sides);

/** 巻物の書き出し。語の間をあけずに書く。 */
export const writings = {
	/** プルタルコス『テセウス伝』23章。 */
	theseus:
		"ΤΟΔΕΠΛΟΙΟΝΕΝΩΙΜΕΤΑΤΩΝΗΙΘΕΩΝΕΠΛΕΥΣΕΚΑΙΠΑΛΙΝΕΣΩΘΗΤΗΝΤΡΙΑΚΟΝΤΟΡΟΝΑΧΡΙΤΩΝΔΗΜΗΤΡΙΟΥΤΟΥΦΑΛΗΡΕΩΣΧΡΟΝΩΝΔΙΕΦΥΛΑΤΤΟΝΟΙΑΘΗΝΑΙΟΙ",
	/** プラトン『パイドン』57a。 */
	phaedo:
		"ΑΥΤΟΣΩΦΑΙΔΩΝΠΑΡΕΓΕΝΟΥΣΩΚΡΑΤΕΙΕΚΕΙΝΗΙΤΗΙΗΜΕΡΑΙΗΙΤΟΦΑΡΜΑΚΟΝΕΠΙΕΝΕΝΤΩΙΔΕΣΜΩΤΗΡΙΩΙΗΑΛΛΟΥΤΟΥΗΚΟΥΣΑΣΑΥΤΟΣΩΕΧΕΚΡΑΤΕΣ",
} as const;
/** 開いた巻物。左右の巻きを両手で持つ。+z が文字の面で、上が +y。 */
export const scroll = { wide: 0.3, high: 0.235, round: 0.021 };
export function openScroll(of: keyof typeof writings = "theseus") {
	const { wide, high, round } = scroll;
	const map = drawn(1024, 802, (c) => {
		c.fillStyle = "#cdb78a";
		c.fillRect(0, 0, 1024, 802);
		const rnd = randomFrom(88);
		// パピルスの、たてよこの繊維。
		for (let i = 0; i < 900; i++) {
			c.globalAlpha = 0.05 + 0.08 * rnd();
			c.fillStyle = rnd() < 0.5 ? "#8f7447" : "#efdcae";
			if (i % 2) c.fillRect(0, rnd() * 802, 1024, 1 + 2 * rnd());
			else c.fillRect(rnd() * 1024, 0, 1 + 2 * rnd(), 802);
		}
		c.globalAlpha = 0.88;
		c.fillStyle = "#33271d";
		const text = writings[of];
		c.font = "31px 'Gill Sans', 'Helvetica Neue', sans-serif";
		let n = 0;
		for (const left of [70, 385, 700])
			for (let row = 0; row < 15; row++)
				for (let k = 0; k < 10; k++) {
					const glyph = text[n++ % text.length]!;
					c.fillText(
						glyph,
						left + k * 25.5 + rnd() * 1.4,
						88 + row * 45 + rnd() * 2,
					);
				}
	});
	const sheet = new T.PlaneGeometry(wide, high, 30, 1);
	const at = sheet.getAttribute("position");
	for (let i = 0; i < at.count; i++) {
		const u = (at.getX(i) / wide) * 2;
		at.setZ(i, -0.016 * (1 - u * u) + round * 0.9);
	}
	sheet.computeVertexNormals();
	const paper = plain("#c3ab7c");
	const parts: T.Object3D[] = [
		mesh(
			sheet,
			new T.MeshStandardMaterial({ map, side: T.DoubleSide, roughness: 0.94 }),
		),
	];
	const wood = paintedWood("#5d3d28", 0.1);
	for (const side of [-1, 1]) {
		const x = side * (wide / 2 + round * 0.72);
		const roll = mesh(new T.CylinderGeometry(round, round, high, 20), paper);
		roll.position.set(x, 0, 0);
		const stick = mesh(
			seeded(new T.CylinderGeometry(0.006, 0.006, high + 0.05, 9), 0.4),
			wood,
		);
		stick.position.copy(roll.position);
		parts.push(roll, stick);
	}
	return thing("scroll", ...parts);
}

/**
 * ホッブズ『物体論』第2部11章7節の、開いた本。英語版の文のまま、二つのページに分かれる。
 * +y が紙の面で、文字の上は -z。`lines` は、船とソクラテスの名前がある行の、紙の上の場所。
 */
export const codex = { wide: 0.2, high: 0.3, thick: 0.034 };
const leaves = [
	{
		side: -1,
		head: "PART II.   PHILOSOPHY.   136",
		text: "For if, for example, that ship of Theseus, concerning the difference whereof made by continual reparation in taking out the old planks and putting in new, the sophisters of Athens were wont to dispute, were, after all the planks were changed, the same numerical ship it was at the beginning; and if some man had kept the old planks as they were taken out, and by putting them afterwards together in the same order, had again made a ship of them, this, without doubt, had also been the same numerical ship with that which was at the beginning; and so there would have been two ships numerically the same, which is absurd.",
		of: "ship of Theseus,",
	},
	{
		side: 1,
		head: "OF IDENTITY AND DIFFERENCE.   137",
		text: "But we must consider by what name anything is called, when we inquire concerning the identity of it. For it is one thing to ask concerning Socrates, whether he be the same man, and another to ask whether he be the same body; for his body, when he is old, cannot be the same it was when he was an infant, by reason of the difference of magnitude; for one body has always one and the same magnitude; yet, nevertheless, he may be the same man.",
		of: "Socrates,",
	},
] as const;
export function openBook() {
	const { wide, high, thick } = codex;
	const parts: T.Object3D[] = [];
	const spots: T.Vector3[] = [];
	const leather = plain("#4c3225", 0.7);
	for (const { side, head, text, of } of leaves) {
		let spot: [number, number] = [512, 700];
		const map = drawn(1024, 1536, (c) => {
			c.fillStyle = "#d6c7a2";
			c.fillRect(0, 0, 1024, 1536);
			const rnd = randomFrom(61 + side);
			for (let i = 0; i < 700; i++) {
				c.globalAlpha = 0.03 + 0.05 * rnd();
				c.fillStyle = rnd() < 0.5 ? "#8a744a" : "#efe3c2";
				c.fillRect(rnd() * 1024, rnd() * 1536, 2 + 26 * rnd(), 1 + 2 * rnd());
			}
			c.globalAlpha = 0.9;
			c.fillStyle = "#2f271f";
			c.font = "34px 'Hoefler Text', Garamond, serif";
			c.textAlign = "center";
			c.fillText(head, 512, 150);
			c.fillRect(110, 176, 804, 3);
			c.textAlign = "left";
			c.font = "52px 'Hoefler Text', Garamond, serif";
			let [x, y] = [112, 262];
			for (const word of text.split(" ")) {
				const long = c.measureText(word).width;
				if (x + long > 916) [x, y] = [112, y + 72];
				if (of.endsWith(word)) spot = [x + long / 2, y - 16];
				c.fillText(word, x, y);
				x += long + 15;
			}
		});
		const page = new T.PlaneGeometry(wide, high, 24, 1).rotateX(-PI / 2);
		const at = page.getAttribute("position");
		/** とじ目から外へ 0〜1 の所の、紙の高さ。 */
		const rise = (u: number) => thick * (0.55 + 0.45 * sin(PI * u ** 0.55));
		for (let i = 0; i < at.count; i++) {
			const x = at.getX(i) + (side * wide) / 2;
			at.setXYZ(i, x, rise(Math.abs(x) / wide), at.getZ(i));
		}
		page.computeVertexNormals();
		parts.push(
			mesh(page, new T.MeshStandardMaterial({ map, roughness: 0.95 })),
			mesh(
				new T.BoxGeometry(wide - 0.004, thick * 0.55, high - 0.004).translate(
					(side * wide) / 2,
					thick * 0.27,
					0,
				),
				plain("#c3b48f"),
			),
			mesh(
				new T.BoxGeometry(wide + 0.012, 0.005, high + 0.016).translate(
					(side * wide) / 2,
					-0.0025,
					0,
				),
				leather,
			),
		);
		const u = side < 0 ? 1 - spot[0] / 1024 : spot[0] / 1024;
		spots.push(new V(side * u * wide, rise(u), (spot[1] / 1536 - 0.5) * high));
	}
	return { ...thing("codex", ...parts), lines: spots };
}

export const clewRound = 0.052;
/** 糸玉。 */
export function clew(color = "#a5493a") {
	const wool = plain(color, 1);
	const rnd = randomFrom(9);
	const loops: T.BufferGeometry[] = [];
	for (let k = 0; k < 26; k++) {
		const turn = new T.Euler(rnd() * PI, rnd() * PI, rnd() * PI);
		const off = (rnd() - 0.5) * 1.3;
		const r = clewRound;
		loops.push(
			new T.TorusGeometry(r * cos(off), 0.0032, 5, 44)
				.translate(0, 0, r * sin(off))
				.applyMatrix4(new T.Matrix4().makeRotationFromEuler(turn)),
		);
	}
	return thing(
		"clew",
		mesh(joined(loops), wool),
		mesh(new T.SphereGeometry(clewRound * 0.985, 20, 14), plain("#7c3228", 1)),
	);
}
/** 糸。点を通り、`slack` メートルだけ、間でたるむ。`set` で、毎秒引き直せる。 */
export function thread(color = "#c25a45", radius = 0.0035) {
	const own = new T.Mesh(
		new T.BufferGeometry(),
		new T.MeshStandardMaterial({
			color,
			roughness: 0.9,
			emissive: color,
			emissiveIntensity: 0.12,
		}),
	);
	own.name = "thread";
	return {
		root: own,
		set(points: readonly T.Vector3[], slack = 0, tremble = 0, second = 0) {
			const line: T.Vector3[] = [];
			for (let i = 1; i < points.length; i++)
				for (let k = i === 1 ? 0 : 1; k <= 8; k++) {
					const u = k / 8;
					const p = points[i - 1]!.clone().lerp(points[i]!, u);
					p.y -= slack * 4 * u * (1 - u);
					p.y += tremble * sin(PI * u) * sin(second * 71 + i);
					line.push(p);
				}
			own.geometry.dispose();
			own.geometry = along(line, radius, min(900, line.length * 4), 5);
		},
		dispose: () => discard(own),
	};
}

/** くじのつぼ。口の広い、黒い絵の土器。中に、名を書いた土器のかけら。 */
export const jarHigh = 0.46;
export function lotJar() {
	const line = [
		[0, 0],
		[0.085, 0],
		[0.09, 0.018],
		[0.07, 0.034],
		[0.115, 0.09],
		[0.163, 0.18],
		[0.172, 0.25],
		[0.15, 0.32],
		[0.118, 0.365],
		[0.112, 0.4],
		[0.128, 0.44],
		[0.146, 0.456],
		[0.143, 0.462],
		[0.118, 0.444],
		[0.1, 0.4],
		[0.105, 0.36],
		[0.13, 0.31],
		[0.13, 0.2],
		[0, 0.16],
	].map(([x, y]) => new T.Vector2(x, y));
	const map = drawn(2048, 1024, (c) => {
		const clay = "#a9653f",
			black = "#1d1816";
		c.fillStyle = clay;
		c.fillRect(0, 0, 2048, 1024);
		c.fillStyle = black;
		// LatheGeometry の v は点の番号で進む。
		const y = (k: number) => 1024 * (1 - k / 18);
		c.fillRect(0, y(5), 2048, y(0) - y(5));
		c.fillRect(0, 0, 2048, y(8.9));
		for (const k of [5.25, 7.75, 8.6]) c.fillRect(0, y(k), 2048, 7);
		// 波がしらの帯と、船。
		c.lineWidth = 9;
		c.strokeStyle = black;
		for (let i = 0; i < 32; i++) {
			c.beginPath();
			c.arc(i * 64 + 32, y(8.18), 17, PI, PI * 2.6);
			c.stroke();
		}
		for (let i = 0; i < 4; i++) {
			c.save();
			c.translate(i * 512 + 256, y(6.32));
			c.beginPath();
			c.moveTo(-165, -14);
			c.quadraticCurveTo(-120, 34, 0, 34);
			c.quadraticCurveTo(110, 34, 150, 4);
			c.quadraticCurveTo(196, -30, 168, -62);
			c.quadraticCurveTo(176, -24, 120, -10);
			c.lineTo(-150, -10);
			c.fill();
			c.fillRect(-4, -96, 8, 90);
			c.fillRect(-72, -98, 148, 44);
			for (let k = -5; k < 6; k++) c.fillRect(k * 22, 28, 5, 34);
			c.restore();
		}
	});
	const body = mesh(
		new T.LatheGeometry(line, 48),
		new T.MeshStandardMaterial({ map, roughness: 0.48, side: T.DoubleSide }),
	);
	const glaze = plain("#1d1816", 0.45);
	const handles = [-1, 1].map((s) =>
		mesh(
			along(
				[
					[0.112, 0.385],
					[0.19, 0.4],
					[0.215, 0.34],
					[0.165, 0.28],
				].map(([x, y]) => new V(s * x!, y!, 0)),
				0.013,
				18,
				8,
			),
			glaze,
		),
	);
	const rnd = randomFrom(31);
	const lots = Array.from({ length: 15 }, () => {
		const p = mesh(
			new T.CylinderGeometry(
				0.022 + 0.008 * rnd(),
				0.024,
				0.007,
				5 + Math.floor(rnd() * 3),
			),
			plain(rnd() < 0.5 ? "#9c6547" : "#7f5440", 0.9),
		);
		p.position.set(
			(rnd() - 0.5) * 0.13,
			0.335 + 0.03 * rnd(),
			(rnd() - 0.5) * 0.13,
		);
		p.rotation.set(rnd() - 0.5, rnd() * 6, rnd() - 0.5);
		return p;
	});
	const fill = mesh(
		new T.CylinderGeometry(0.13, 0.1, 0.13, 20).translate(0, 0.27, 0),
		plain("#4d3529"),
	);
	return thing("lot-jar", body, fill, ...handles, ...lots);
}

/** 船尾にかける花輪。輪の面は xy。`dry` で、かわいて茶色くなる。 */
export function wreath(dry = false, round = 0.4) {
	const rnd = randomFrom(dry ? 12 : 11);
	const leaf = new T.Shape();
	leaf.moveTo(0, 0);
	leaf.quadraticCurveTo(0.021, 0.045, 0, 0.105);
	leaf.quadraticCurveTo(-0.021, 0.045, 0, 0);
	const leaves: T.BufferGeometry[] = [];
	const m = new T.Matrix4();
	for (let k = 0; k < 330; k++) {
		const a = (k / 330) * PI * 2 * 3;
		const about = rnd() * PI * 2;
		const [ox, oz] = [0.045 * cos(about), 0.045 * sin(about)];
		const r = round + ox;
		const size = 0.75 + 0.6 * rnd();
		m.compose(
			new V(cos(a) * r, sin(a) * r, oz),
			new T.Quaternion().setFromEuler(
				new T.Euler(
					(dry ? 1.5 : 0.8) * (rnd() - 0.5) + oz * 12,
					(rnd() - 0.5) * 2.2,
					a + (dry ? 0.2 : -0.25) - ox * 13,
				),
			),
			new V(size, size, size),
		);
		const own = new T.ShapeGeometry(leaf, 4);
		const at = own.getAttribute("position");
		for (let i = 0; i < at.count; i++)
			at.setZ(
				i,
				(dry ? 3.4 : 1.1) * at.getX(i) ** 2 * 20 * (dry ? 1.6 : 1) +
					(dry ? 2.4 : 0.7) * at.getY(i) ** 2,
			);
		own.computeVertexNormals();
		const tint = new T.Color(dry ? "#6d5030" : "#4e6238").offsetHSL(
			0.02 * (rnd() - 0.5),
			0.1 * (rnd() - 0.5),
			0.09 * (rnd() - 0.5),
		);
		own.setAttribute(
			"color",
			new T.Float32BufferAttribute(
				Array.from({ length: at.count }, () => [tint.r, tint.g, tint.b]).flat(),
				3,
			),
		);
		leaves.push(own.applyMatrix4(m));
	}
	const parts: T.Object3D[] = [
		mesh(
			joined(leaves),
			new T.MeshStandardMaterial({
				vertexColors: true,
				side: T.DoubleSide,
				roughness: 0.8,
			}),
		),
		mesh(new T.TorusGeometry(round, 0.018, 6, 60), plain("#5b452f", 1)),
	];
	const petals: T.BufferGeometry[] = [];
	for (let k = 0; k < 26; k++) {
		const a = (k / 26) * PI * 2 + 0.1 * rnd();
		const at = new V(
			cos(a) * (round + 0.05 * (rnd() - 0.4)),
			sin(a) * (round + 0.05 * (rnd() - 0.4)),
			0.058 + 0.02 * rnd(),
		);
		for (let p = 0; p < 6; p++) {
			const b = (p / 6) * PI * 2;
			petals.push(
				new T.SphereGeometry(dry ? 0.011 : 0.017, 7, 5)
					.scale(1, 1, 0.4)
					.translate(at.x + 0.019 * cos(b), at.y + 0.019 * sin(b), at.z),
			);
		}
	}
	parts.push(mesh(joined(petals), plain(dry ? "#7a5a41" : "#cfc4b0", 0.9)));
	return thing("wreath", ...parts);
}

const iron = () => plain("#3a3733", 0.55, 0.65);
/** 足かせと鎖。環と環を、点から点へつなぐ。垂れて、床についた所は床をはう。 */
export function chain(links = 34) {
	const metal = iron();
	const one = new T.TorusGeometry(0.0165, 0.0042, 6, 14).scale(1, 1.45, 1);
	const all = new T.InstancedMesh(one, metal, links);
	all.castShadow = all.receiveShadow = true;
	all.frustumCulled = false;
	const cuffs = [0, 1].map(() => {
		const cuff = new T.Group();
		cuff.add(
			mesh(new T.CylinderGeometry(0.052, 0.052, 0.034, 26, 1, true), metal),
			mesh(
				new T.TorusGeometry(0.052, 0.0045, 6, 26)
					.rotateX(PI / 2)
					.translate(0, 0.017, 0),
				metal,
			),
			mesh(
				new T.TorusGeometry(0.052, 0.0045, 6, 26)
					.rotateX(PI / 2)
					.translate(0, -0.017, 0),
				metal,
			),
			mesh(beam([0.022, 0.046, 0.024], 0.5).translate(0.06, 0, 0), metal),
		);
		return cuff;
	});
	const parts = thing("chain", all, ...cuffs);
	const m = new T.Matrix4();
	return {
		...parts,
		cuffs,
		/** from から to へ。ground は床の高さ。 */
		set(from: T.Vector3, to: T.Vector3, ground = 0) {
			const long = links * 0.038;
			const span = from.distanceTo(to);
			const extra = Math.max(0, long - span);
			const point = (u: number) => {
				const p = from.clone().lerp(to, u);
				p.y = Math.max(
					ground + 0.006,
					p.y - 4 * u * (1 - u) * (0.5 * extra + 0.12),
				);
				const side = new V(to.z - from.z, 0, from.x - to.x).normalize();
				return p.addScaledVector(
					side,
					0.32 * extra * sin(u * PI * 3) * sin(u * PI),
				);
			};
			for (let i = 0; i < links; i++) {
				const [a, b] = [point(i / links), point((i + 1) / links)];
				const q = new T.Quaternion().setFromUnitVectors(
					new V(0, 1, 0),
					b.clone().sub(a).normalize(),
				);
				q.multiply(
					new T.Quaternion().setFromAxisAngle(
						new V(0, 1, 0),
						i % 2 ? PI / 2 + 0.2 : 0.2,
					),
				);
				m.compose(a.lerp(b, 0.5), q, new V(1, 1, 1));
				all.setMatrixAt(i, m);
			}
			all.instanceMatrix.needsUpdate = true;
		},
	};
}

export const benchHigh = { stool: 0.3, seat: 0.44, bed: 0.46 };
/** 四本足の腰かけ。 */
export function stool(high = benchHigh.stool, wide = 0.4) {
	const { material, age } = agedTimber();
	age.value = 0.35;
	const parts: T.BufferGeometry[] = [];
	const rnd = randomFrom(high * 1000);
	for (const z of [-1, 0, 1])
		parts.push(
			beam([wide, 0.032, 0.098], rnd(), 0.006).translate(
				0,
				high - 0.016,
				z * 0.104,
			),
		);
	for (const x of [-1, 1]) {
		parts.push(
			beam([0.034, 0.05, 0.27], rnd()).translate(
				x * (wide / 2 - 0.05),
				high - 0.056,
				0,
			),
		);
		for (const z of [-1, 1])
			parts.push(
				beam([0.036, high - 0.04, 0.036], rnd())
					.rotateZ(x * 0.1)
					.rotateX(-z * 0.1)
					.translate(x * (wide / 2 - 0.035), (high - 0.04) / 2, z * 0.128),
			);
	}
	return thing("stool", mesh(joined(parts), material));
}
/** 木のわくに、うすい敷物をのせた寝台。長い向きが x。 */
export function couch(long = 1.95, deep = 0.82) {
	const { material, age } = agedTimber();
	age.value = 0.4;
	const high = benchHigh.bed;
	const rnd = randomFrom(77);
	const parts: T.BufferGeometry[] = [];
	for (const x of [-1, 1]) {
		for (const z of [-1, 1])
			parts.push(
				beam([0.08, x < 0 ? high + 0.24 : high - 0.03, 0.08], rnd()).translate(
					(x * (long - 0.08)) / 2,
					(x < 0 ? high + 0.24 : high - 0.03) / 2,
					(z * (deep - 0.08)) / 2,
				),
			);
		parts.push(
			beam([0.05, 0.09, deep - 0.1], rnd()).translate(
				(x * (long - 0.08)) / 2,
				high - 0.12,
				0,
			),
		);
	}
	parts.push(
		beam([0.045, 0.2, deep - 0.1], rnd()).translate(
			-(long - 0.08) / 2,
			high + 0.12,
			0,
		),
	);
	for (const z of [-1, 1])
		parts.push(
			beam([long - 0.1, 0.09, 0.05], rnd()).translate(
				0,
				high - 0.12,
				(z * (deep - 0.08)) / 2,
			),
		);
	const soft = (
		w: number,
		h: number,
		d: number,
		seed: number,
		wool: T.Material,
	) => {
		const g = new T.BoxGeometry(w, h, d, 40, 4, 18);
		const at = g.getAttribute("position");
		const p = new V();
		for (let i = 0; i < at.count; i++) {
			p.fromBufferAttribute(at, i);
			const edge = min(
				1,
				(w / 2 - Math.abs(p.x)) / 0.06 + 0.35,
				(d / 2 - Math.abs(p.z)) / 0.06 + 0.35,
			);
			at.setY(
				i,
				p.y * Math.sqrt(edge) +
					0.007 * sin(p.x * 9 + seed) * sin(p.z * 13 + seed),
			);
		}
		g.deleteAttribute("uv");
		g.computeVertexNormals();
		return mesh(seeded(g, seed), wool);
	};
	const pad = soft(long - 0.12, 0.085, deep - 0.05, 1.3, cloth("#8b7a5d", 260));
	pad.position.y = high - 0.043;
	const pillow = soft(0.3, 0.13, deep - 0.2, 4.1, cloth("#a3937a", 260));
	pillow.position.set(-long / 2 + 0.24, high + 0.045, 0);
	return thing("couch", mesh(joined(parts), material), pad, pillow);
}

/** 赤んぼうを寝かせる、あみかご。中の布がふくらみ、頭は -x の側に来る。 */
export function basket(long = 0.74, wide = 0.42, high = 0.24) {
	const reed = plain("#8d7049", 0.9);
	const parts: T.BufferGeometry[] = [];
	const rows = 11;
	for (let k = 0; k < rows; k++) {
		const u = k / (rows - 1);
		const out = 0.86 + 0.14 * sin(u * 1.5);
		const ring = new T.CatmullRomCurve3(
			Array.from({ length: 72 }, (_, i) => {
				const a = (i / 72) * PI * 2;
				const weave = 0.006 * (i % 2 ? 1 : -1) * (k % 2 ? 1 : -1);
				return new V(
					((long / 2) * out + weave) * cos(a),
					0.014 + u * (high - 0.02) + 0.05 * u * cos(a) ** 2,
					((wide / 2) * out + weave) * sin(a),
				);
			}),
			true,
		);
		parts.push(
			new T.TubeGeometry(ring, 144, k === rows - 1 ? 0.017 : 0.0125, 7, true),
		);
	}
	const bottom = new T.CylinderGeometry(1, 1, 0.02, 40)
		.scale((long / 2) * 0.88, 1, (wide / 2) * 0.88)
		.translate(0, 0.012, 0);
	const wrap = new T.SphereGeometry(1, 48, 24, 0, PI * 2, 0, PI / 2);
	const at = wrap.getAttribute("position");
	for (let i = 0; i < at.count; i++) {
		const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
		const fold = 1 + 0.045 * sin(x * 13 + z * 4) * y + 0.03 * sin(z * 17);
		at.setXYZ(
			i,
			x * long * 0.33 + long * 0.13,
			high * 0.45 + y * 0.17 * fold,
			z * wide * 0.43,
		);
	}
	wrap.computeVertexNormals();
	return thing(
		"basket",
		mesh(joined([...parts, bottom]), reed),
		mesh(wrap, cloth("#b9ad95", 240)),
	);
}

/** 油のともしび。炎の強さは 0〜1。 */
export function lamp() {
	const clay = plain("#7d5038", 0.8);
	const dish = mesh(
		new T.LatheGeometry(
			[
				[0, 0],
				[0.034, 0],
				[0.052, 0.018],
				[0.047, 0.036],
				[0.021, 0.04],
				[0.018, 0.034],
				[0, 0.033],
			].map(([x, y]) => new T.Vector2(x, y)),
			26,
		),
		clay,
	);
	const nose = mesh(
		new T.CapsuleGeometry(0.013, 0.03, 4, 10)
			.rotateZ(PI / 2)
			.translate(0.062, 0.025, 0),
		clay,
	);
	const flame = new T.Mesh(
		new T.SphereGeometry(0.011, 12, 12).scale(1, 2.1, 1).translate(0, 0.02, 0),
		new T.MeshBasicMaterial({ color: "#ffd28a" }),
	);
	flame.position.set(0.082, 0.03, 0);
	const light = new T.PointLight("#ff9d4e", 0, 7, 1.8);
	light.position.set(0.08, 0.11, 0);
	const own = thing("lamp", dish, nose, flame, light);
	return {
		...own,
		burn(second: number, power = 1) {
			const flicker =
				1 + 0.07 * sin(second * 11.3) + 0.05 * sin(second * 23.7 + 1);
			flame.visible = power > 0.01;
			flame.scale.set(1, flicker * (0.6 + 0.4 * power), 1);
			light.intensity = 1.6 * power * flicker;
		},
	};
}

/** 岸から船へわたす板。原点が岸の端で、+x へ `long`。横木がすべり止め。 */
export function gangplank(long = 4.4, wide = 0.56) {
	const { material, age } = agedTimber();
	age.value = 0.45;
	const rnd = randomFrom(6);
	const parts = [-1, 1].map((s) =>
		beam([long, 0.05, wide / 2 - 0.006], rnd()).translate(
			long / 2,
			0,
			(s * wide) / 4,
		),
	);
	for (let x = 0.3; x < long - 0.1; x += 0.36)
		parts.push(beam([0.045, 0.03, wide * 0.94], rnd()).translate(x, 0.036, 0));
	const own = thing("gangplank", mesh(joined(parts), material));
	return {
		...own,
		/** 岸の a から、船べりの b へ。 */
		set(a: T.Vector3, b: T.Vector3) {
			const d = b.clone().sub(a).normalize();
			const side = new V(d.z, 0, -d.x).normalize().negate();
			own.root.quaternion.setFromRotationMatrix(
				new T.Matrix4().makeBasis(d, side.clone().cross(d), side),
			);
			own.root.position.copy(a);
		},
	};
}
/** 船大工の木づち。原点は柄の握る所、+y が頭。 */
export function mallet() {
	const wood = paintedWood("#7b5838", 0.5);
	return thing(
		"mallet",
		mesh(
			seeded(
				new T.CylinderGeometry(0.014, 0.016, 0.34, 10).translate(0, 0.09, 0),
				0.2,
			),
			wood,
		),
		mesh(
			seeded(
				new T.CylinderGeometry(0.047, 0.047, 0.16, 16)
					.rotateZ(PI / 2)
					.translate(0, 0.27, 0),
				0.6,
			),
			wood,
		),
	);
}

/** 赤んぼうの手形を入れた額。+z が表、真ん中が原点。船べりの手形と、同じ指の開きかた。 */
export const framed = {
	wide: 0.25,
	high: 0.29,
	hand: 0.082,
	at: [0, 0.008] as const,
};
export function printFrame(ink = "#58707e") {
	const { wide, high, hand, at } = framed;
	const px = 4096 / 1;
	const [w, h] = [Math.round(wide * px), Math.round(high * px)];
	const map = drawn(w, h, (c) => {
		c.fillStyle = "#ded6c5";
		c.fillRect(0, 0, w, h);
		const rnd = randomFrom(3);
		for (let i = 0; i < 2600; i++) {
			c.globalAlpha = 0.05;
			c.fillStyle = rnd() < 0.5 ? "#a39a86" : "#ffffff";
			c.fillRect(rnd() * w, rnd() * h, 2 + 5 * rnd(), 2);
		}
		c.globalAlpha = 1;
		const layer = document.createElement("canvas");
		layer.width = w;
		layer.height = h;
		// 船べりの手形と同じ向きに、少しかたむける。
		const own = layer.getContext("2d")!;
		own.translate(w / 2 + at[0] * px, h / 2 - at[1] * px);
		own.rotate(0.22);
		drawHand(own, [0, 0], hand * px, ink);
		c.drawImage(layer, 0, 0);
		c.strokeStyle = "#b9ae98";
		c.lineWidth = 3;
		c.strokeRect(w * 0.12, h * 0.11, w * 0.76, h * 0.78);
	});
	const wood = paintedWood("#7d6047", 0.05);
	const parts: T.Object3D[] = [
		mesh(
			new T.PlaneGeometry(wide, high),
			new T.MeshStandardMaterial({ map, roughness: 0.93 }),
		),
	];
	const bar = 0.021;
	const back = mesh(
		new T.BoxGeometry(wide, high, 0.008).translate(0, 0, -0.006),
		plain("#6b5644"),
	);
	parts.push(back);
	for (const s of [-1, 1])
		parts.push(
			mesh(
				beam([bar, high + bar * 2, 0.022], 0.3 + s * 0.1, 0.0035).translate(
					s * (wide / 2 + bar / 2 - 0.003),
					0,
					0.004,
				),
				wood,
			),
			mesh(
				beam([wide, bar, 0.0215], 0.7 + s * 0.1, 0.0035).translate(
					0,
					s * (high / 2 + bar / 2 - 0.003),
					0.004,
				),
				wood,
			),
		);
	return thing("print-frame", ...parts);
}
