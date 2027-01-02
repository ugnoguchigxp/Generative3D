/** 歯車の計算機と、手のひらの電卓。物の関数が作る形に、キーの字、回る数の輪、画面の字を足す。 */
import * as T from "three";
import { calculator } from "../../src/things/calculator";
import {
	cornersOf,
	geared as places,
	KEY,
	type Place,
	pocket as small,
} from "../../src/things/kit/sums";
import { built, clamp, drawn, mix, paintOf, put, released } from "./kit";
import { wheels } from "./reckoning";

/** 場所の向きに合わせる行列。x は見る人の右、y は字の上、z は手前。 */
function facing(place: Place, off = 0) {
	const [low, right, , left] = cornersOf(place, off).map(
		(v) => new T.Vector3(...v),
	) as [T.Vector3, T.Vector3, T.Vector3, T.Vector3];
	const x = right.clone().sub(low).normalize();
	const y = left.clone().sub(low).normalize();
	const middle = right.clone().add(left).multiplyScalar(0.5);
	return new T.Matrix4()
		.makeBasis(x, y, x.clone().cross(y))
		.setPosition(middle);
}
/** 字の一覧を並べた一枚の絵と、その中の場所。 */
function sheetOf(signs: readonly string[], ink: (sign: string) => string) {
	const [across, cell] = [8, 128];
	const down = Math.ceil(signs.length / across);
	const { map } = drawn(across * cell, down * cell, (pen) => {
		for (const [i, sign] of signs.entries())
			put(
				pen,
				sign,
				[((i % across) + 0.5) * cell, (Math.floor(i / across) + 0.5) * cell],
				[...sign].length > 1 ? 50 : 82,
				{ colour: ink(sign), heavy: 700, most: cell * 0.9 },
			);
	});
	return {
		map,
		at: (sign: string) => {
			const i = signs.indexOf(sign);
			return [
				(i % across) / across,
				1 - (Math.floor(i / across) + 1) / down,
				1 / across,
				1 / down,
			] as const;
		},
	};
}
/** キーの上に載る字。`signs` は、場所ごとの字。 */
function labels(
	all: readonly { place: Place; sign: string; ink: string; size: number }[],
) {
	const inks = new Map(all.map(({ sign, ink }) => [`${sign}|${ink}`, ink]));
	const names = [...inks.keys()];
	const sheet = sheetOf(
		names.map((name) => name.split("|")[0]!),
		() => "#ffffff",
	);
	const plain = names.map((name) => name.split("|")[0]!);
	const mesh = new T.InstancedMesh(
		new T.PlaneGeometry(1, 1),
		new T.MeshStandardMaterial({
			map: sheet.map,
			transparent: true,
			depthWrite: false,
			roughness: 0.6,
			polygonOffset: true,
			polygonOffsetFactor: -2,
		}),
		all.length,
	);
	const uv = new Float32Array(all.length * 4);
	for (const [i, { sign, ink }] of all.entries()) {
		uv.set(sheet.at(plain[names.indexOf(`${sign}|${ink}`)]!), i * 4);
		mesh.setColorAt(i, new T.Color(ink));
	}
	mesh.geometry.setAttribute("spot", new T.InstancedBufferAttribute(uv, 4));
	mesh.material.onBeforeCompile = (shader) => {
		shader.vertexShader = shader.vertexShader
			.replace("#include <common>", "#include <common>\nattribute vec4 spot;")
			.replace(
				"#include <uv_vertex>",
				"#include <uv_vertex>\nvMapUv=spot.xy+uv*spot.zw;",
			);
	};
	mesh.name = "labels";
	const own = all.map(({ place, size }) => {
		const at = facing(place, 0.0003);
		return at.multiply(new T.Matrix4().makeScale(size, size, 1));
	});
	const set = (nth: number, by: T.Matrix4) =>
		mesh.setMatrixAt(nth, by.multiply(own[nth]!));
	return { mesh, set };
}

/** 数の輪。窓から見える 0〜9 の帯を、`roll` だけ送る。 */
function drums(all: readonly Place[]) {
	const [cell, many] = [96, 12];
	// 9 0 1 … 9 0 と並べ、途中の向きでも上下の数が見える。
	const { map } = drawn(cell, cell * many * 1.25, (pen) => {
		const high = cell * 1.25;
		pen.fillStyle = "#efeade";
		pen.fillRect(0, 0, cell, high * many);
		for (let k = 0; k < many; k++)
			put(pen, `${(k + 9) % 10}`, [cell / 2, (k + 0.5) * high], 92, {
				colour: "#1f1c19",
				heavy: 600,
				face: '"Helvetica Neue",Arial,sans-serif',
			});
	});
	map.colorSpace = T.NoColorSpace;
	const roll = new T.InstancedBufferAttribute(new Float32Array(all.length), 1);
	const glow = { value: 0 };
	const mesh = new T.InstancedMesh(
		new T.PlaneGeometry(1, 1),
		new T.MeshStandardMaterial({ roughness: 0.5 }),
		all.length,
	);
	mesh.geometry.setAttribute("roll", roll);
	mesh.material.onBeforeCompile = (shader) => {
		Object.assign(shader.uniforms, { strip: { value: map }, glow });
		shader.vertexShader = shader.vertexShader
			.replace(
				"#include <common>",
				"#include <common>\nattribute float roll;varying vec2 vAt;varying float vRoll;",
			)
			.replace(
				"#include <begin_vertex>",
				"#include <begin_vertex>\nvAt=uv;vRoll=roll;",
			);
		shader.fragmentShader = shader.fragmentShader
			.replace(
				"#include <common>",
				"#include <common>\nuniform sampler2D strip;uniform float glow;varying vec2 vAt;varying float vRoll;",
			)
			.replace(
				"#include <color_fragment>",
				`float bend=asin(clamp((vAt.y-.5)*1.7,-1.,1.))/1.7;
float row=mod(vRoll,10.)+1.5-bend;
vec3 ink=texture2D(strip,vec2(vAt.x,1.-row/${many.toFixed(1)})).rgb;
diffuseColor.rgb=ink*ink*(1.-1.5*pow(abs(vAt.y-.5),2.));`,
			)
			.replace(
				"#include <emissivemap_fragment>",
				"totalEmissiveRadiance+=diffuseColor.rgb*glow;",
			);
	};
	mesh.name = "drums";
	for (const [i, place] of all.entries())
		mesh.setMatrixAt(
			i,
			facing(place, -0.0006).multiply(
				new T.Matrix4().makeScale(place.wide, place.high, 1),
			),
		);
	mesh.userData.strip = map;
	return { mesh, roll, glow, map };
}

/** 丸いキーと四角いキーの、寄りで見る形。上の面のまんなかが原点、上が z。 */
function round() {
	const r = KEY.wide / 2;
	const side = [
		[r * 0.86, -KEY.up * 0.95],
		[r * 0.99, -0.0042],
		[r, -0.0016],
		[r * 0.97, -0.0005],
		[r * 0.9, 0],
		[r * 0.8, -0.0001],
		[r * 0.45, -0.0007],
		[0, -0.0009],
	] as const;
	return new T.LatheGeometry(
		side.map(([x, y]) => new T.Vector2(x, y)),
		32,
	).rotateX(Math.PI / 2);
}
function square({ wide, high }: Place, deep: number, corner = 0.0028) {
	const [x, y] = [wide / 2 - 0.0008, high / 2 - 0.0008];
	const outline = new T.Shape();
	outline.moveTo(-x + corner, -y);
	outline.lineTo(x - corner, -y).quadraticCurveTo(x, -y, x, -y + corner);
	outline.lineTo(x, y - corner).quadraticCurveTo(x, y, x - corner, y);
	outline.lineTo(-x + corner, y).quadraticCurveTo(-x, y, -x, y - corner);
	outline.lineTo(-x, -y + corner).quadraticCurveTo(-x, -y, -x + corner, -y);
	return new T.ExtrudeGeometry(outline, {
		depth: deep - 0.0008,
		bevelThickness: 0.0008,
		bevelSize: 0.0008,
		bevelSegments: 3,
		curveSegments: 6,
	}).translate(0, 0, -deep);
}

const PRESS = 0.0045;
/** 操作のキーの字。会社の印や名前は付けない。 */
const words: Record<string, string> = {
	divide: "÷",
	stop: "STOP",
	plus: "+",
	minus: "−",
	left: "←",
	right: "→",
	clear: "C",
	"clear-upper": "C",
	return: "RETURN",
};
export type Shown = {
	/** キーで入れた数、引いた回数、残りの数。輪が途中なら小数。 */
	entry: number;
	count: number;
	main: number;
	/** キーの名前（`key-0-5`・`stop` など）ごとに、どれだけ押しているか。0〜1。 */
	pressed?: Readonly<Record<string, number>>;
	/** 一回のうちの、どこまで来たか。体と台が、わずかにふるえる。 */
	beat?: number;
	/** 引かれる数の台が、右の端から、いくつ分、左へ出ているか。 */
	carriage?: number;
	/** 数の窓だけを、少し明るく見せる。 */
	glow?: number;
};
/** 数の窓は、右端が一の位。`root` の原点は机の面のまんなか、手前が +z。 */
export function geared() {
	const root = new T.Group();
	const shaken = new T.Group();
	const moving = new T.Group();
	const all = built(calculator(), [
		"green",
		"white",
		"grey",
		"stop",
		"dial",
		"carriage-dial",
	]);
	// （移すと `children` が減るので、写しを回る。）
	for (const part of all.children.slice())
		(part.name.startsWith("carriage") ? moving : shaken).add(part);
	root.add(shaken);
	shaken.add(moving);

	const { digits, times, controls, dials } = places;
	const isWhite = (column: number) => Math.floor(column / 3) % 2 === 1;
	const groups = [
		{
			stuff: "green-plastic",
			own: digits.filter(({ column }) => !isWhite(column)),
		},
		{
			stuff: "white-plastic",
			own: digits.filter(({ column }) => isWhite(column)),
		},
	] as const;
	const caps: { place: Place; set(m: T.Matrix4): void; mark: () => void }[] =
		[];
	for (const { stuff, own } of groups) {
		const mesh = new T.InstancedMesh(round(), paintOf(stuff), own.length);
		mesh.castShadow = mesh.receiveShadow = true;
		shaken.add(mesh);
		for (const [i, place] of own.entries())
			caps.push({
				place,
				set: (m) => mesh.setMatrixAt(i, m),
				mark: () => (mesh.instanceMatrix.needsUpdate = true),
			});
	}
	for (const place of [...times, ...controls]) {
		const mesh = new T.Mesh(
			square(
				place,
				KEY.up * 0.95,
				place.name.startsWith("times") ? 0.0055 : 0.0028,
			),
			paintOf(place.name === "stop" ? "clay-red" : "grey-body"),
		);
		mesh.name = place.name;
		mesh.castShadow = mesh.receiveShadow = true;
		mesh.matrixAutoUpdate = false;
		shaken.add(mesh);
		caps.push({
			place,
			set: (m) => mesh.matrix.copy(m),
			mark: () => (mesh.matrixWorldNeedsUpdate = true),
		});
	}
	const text = labels(
		caps.map(({ place }) => {
			const own = place as Place & { digit?: number; column?: number };
			const sign =
				own.digit !== undefined ? `${own.digit}` : words[place.name]!;
			const dark =
				own.column === undefined ? place.name !== "stop" : isWhite(own.column);
			return {
				place,
				sign,
				ink: dark ? "#2c2a28" : "#f0ece0",
				size:
					[...sign].length > 1
						? 0.0215
						: own.digit === undefined
							? 0.0165
							: 0.0128,
			};
		}),
	);
	shaken.add(text.mesh);

	const still = drums(dials.entry);
	const rows = drums([...dials.main, ...dials.count]);
	shaken.add(still.mesh);
	moving.add(rows.mesh);
	const [main, count] = [dials.main.length, dials.count.length];
	const down = new T.Matrix4();
	const set = ({
		entry,
		count: often,
		main: left,
		pressed = {},
		beat = 0,
		carriage = 0,
		glow = 0,
	}: Shown) => {
		for (const [i, v] of wheels(entry, dials.entry.length).entries())
			still.roll.setX(i, v);
		for (const [i, v] of wheels(left, main).entries()) rows.roll.setX(i, v);
		for (const [i, v] of wheels(often, count).entries())
			rows.roll.setX(main + i, v);
		still.roll.needsUpdate = rows.roll.needsUpdate = true;
		still.glow.value = rows.glow.value = glow;
		for (const [i, { place, set: move, mark }] of caps.entries()) {
			const by = -PRESS * clamp(pressed[place.name] ?? 0);
			move(facing(place, by));
			const [x, y, z] = place.out.map((v) => v * by) as [
				number,
				number,
				number,
			];
			text.set(i, down.makeTranslation(x, y, z).clone());
			mark();
		}
		text.mesh.instanceMatrix.needsUpdate = true;
		moving.position.x = -carriage * 0.0186;
		// 回り始めに小さく、止まる所で一度、はっきり揺れる。
		const hum = beat > 0 ? Math.sin(beat * 70) * 0.00016 : 0;
		const clank = beat > 0.62 ? Math.exp(-(beat - 0.62) * 22) : 0;
		shaken.position.set(
			Math.sin(beat * 160) * 0.0005 * clank,
			hum + 0.0007 * clank * Math.abs(Math.cos(beat * 90)),
			0,
		);
		moving.position.y = -0.0012 * clank;
	};
	set({ entry: 0, count: 0, main: 0 });
	return {
		root,
		set,
		/** 手を伸ばす所と、カメラが寄る所。 */
		spot: (name: string) => {
			const own = [
				...digits,
				...times,
				...controls,
				...dials.entry,
				...dials.main,
				...dials.count,
			].find((it) => it.name === name);
			if (!own) throw new Error(`計算機に、その所がありません ${name}`);
			// 台の上の窓は、台と一緒に動く。
			return /^(main|count)-/.test(name)
				? {
						...own,
						at: [own.at[0] + moving.position.x, own.at[1], own.at[2]] as const,
					}
				: own;
		},
		dispose() {
			released(root);
			for (const { map } of [still, rows]) map.dispose();
		},
	};
}

/** 今の電卓。`shows` に渡した式と答えが、画面に出る。寝かせて置いた時の底が原点、画面の側が -z。 */
export function pocket() {
	const root = built(calculator({ kind: "pocket" }));
	const text = labels(
		small.keys.map((place) => ({
			place,
			sign: place.name,
			ink: /^[\d.]+$/.test(place.name) ? "#2c2a28" : "#f0ece0",
			size: place.name === "AC" ? 0.0135 : 0.0125,
		})),
	);
	for (const i of small.keys.keys()) text.set(i, new T.Matrix4());
	const { screen } = small;
	const size = [640, Math.round((640 * screen.high) / screen.wide)] as const;
	const face = drawn(...size, () => {});
	const pane = new T.Mesh(
		new T.PlaneGeometry(screen.wide * 0.96, screen.high * 0.94),
		new T.MeshStandardMaterial({
			map: face.map,
			transparent: true,
			roughness: 0.4,
			depthWrite: false,
			polygonOffset: true,
			polygonOffsetFactor: -2,
		}),
	);
	pane.applyMatrix4(facing(screen, 0.0003));
	root.add(text.mesh, pane);
	let last = "";
	return {
		root,
		screen,
		/** 左上に式、右下に答え。 */
		shows(sum: string, answer = "") {
			const now = `${sum}|${answer}`;
			if (now === last) return;
			last = now;
			const [w, h] = size;
			face.again((pen) => {
				const own = `500 ${h * 0.34}px "Helvetica Neue","Hiragino Sans",sans-serif`;
				pen.fillStyle = "#1d231c";
				pen.textBaseline = "middle";
				pen.font = own;
				pen.textAlign = "left";
				pen.fillText(sum, w * 0.03, h * 0.27);
				pen.font = own
					.replace("500", "600")
					.replace(`${h * 0.34}`, `${h * 0.42}`);
				pen.textAlign = "right";
				pen.fillText(answer, w * 0.97, h * 0.73);
			});
		},
		dispose: () => released(root),
	};
}
/** 押して離す手の動きに合わせた、キーの沈み。 */
export const pressing = (t: number, down: number, up: number) =>
	t < down ? clamp(1 - (down - t) / 0.07) : mix(1, 0, clamp((t - up) / 0.12));
