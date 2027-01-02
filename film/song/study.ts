/** 晩年の沈括の部屋。沈括は -z の側で、こちら（+z）を向く。向かいの椅子は、見る人の席。 */
import * as T from "three";
import { writer } from "../writing";
import {
	book,
	brush,
	chair,
	inkstone,
	lamp,
	NEXT,
	PAPER,
	sheet,
	table,
	TOP,
} from "./desk";
import {
	bar,
	box,
	joined,
	mesh,
	painted,
	serif,
	skinned,
	type V3,
	wooden,
} from "../strata/kit";
import { airs, setOf } from "../strata/set";
import { relic } from "../strata/shell";

const plaster = () =>
	skinned({
		color: "#a59880",
		bump: 0.004,
		paint: `float g=f3(p*2.);float d=f3(p*19.);c*=.8+.28*g+.12*d;c*=1.-.3*smoothstep(1.,.0,p.y);b=d;`,
	});
/** 木の格子の窓。まん中が原点。 */
export function lattice(wide: number, high: number, cell = 0.13) {
	const bars: T.BufferGeometry[] = [
		box(wide + 0.1, 0.07, 0.07).translate(0, high / 2, 0),
		box(wide + 0.1, 0.07, 0.07).translate(0, -high / 2, 0),
		box(0.07, high, 0.07).translate(wide / 2, 0, 0),
		box(0.07, high, 0.07).translate(-wide / 2, 0, 0),
		box(0.05, high, 0.05),
	];
	for (let x = -wide / 2 + cell; x < wide / 2; x += cell)
		bars.push(box(0.014, high, 0.02).translate(x, 0, 0));
	for (let y = -high / 2 + cell; y < high / 2; y += cell * 1.7)
		bars.push(box(wide, 0.014, 0.022).translate(0, y, 0));
	return joined(bars);
}
/** 三方の壁、床、梁。手前（+z）は開いている。 */
export function chamber(
	wide = 5.4,
	deep = 4.6,
	high = 2.9,
	window: { x: number; y: number; wide: number; high: number } = {
		x: 1.05,
		y: 1.55,
		wide: 1.5,
		high: 1.15,
	},
) {
	const root = new T.Group();
	const wood = wooden("#4a3125", "x");
	const post = wooden("#4a3125", "y");
	const back = -deep / 2;
	const [l, r] = [window.x - window.wide / 2, window.x + window.wide / 2];
	const [b, t] = [window.y - window.high / 2, window.y + window.high / 2];
	root.add(
		mesh(
			joined([
				box(l + wide / 2, high, 0.12).translate(
					(l - wide / 2) / 2,
					high / 2,
					back,
				),
				box(wide / 2 - r, high, 0.12).translate(
					(r + wide / 2) / 2,
					high / 2,
					back,
				),
				box(window.wide, b, 0.12).translate(window.x, b / 2, back),
				box(window.wide, high - t, 0.12).translate(
					window.x,
					(high + t) / 2,
					back,
				),
				box(0.12, high, deep + 2).translate(-wide / 2, high / 2, 1),
				box(0.12, high, deep + 2).translate(wide / 2, high / 2, 1),
			]),
			plaster(),
		),
		mesh(
			lattice(window.wide, window.high).translate(
				window.x,
				window.y,
				back + 0.02,
			),
			wood,
		),
		mesh(
			joined(
				[-wide / 2 + 0.08, l - 0.3, r + 0.3, wide / 2 - 0.08].map((x) =>
					bar([x, 0, back + 0.08], [x, high, back + 0.08], 0.085),
				),
			),
			post,
		),
		mesh(
			joined([
				bar(
					[-wide / 2, high - 0.12, back + 0.1],
					[wide / 2, high - 0.12, back + 0.1],
					0.1,
				),
				bar([-wide / 2, high - 0.06, 0.3], [wide / 2, high - 0.06, 0.3], 0.12),
			]),
			wood,
		),
		mesh(
			box(wide, 0.1, deep + 2).translate(0, high + 0.05, 1),
			wooden("#3a2a21", "z"),
		),
		mesh(
			box(wide, 0.1, deep + 3).translate(0, -0.05, 1),
			skinned({
				color: "#6f6a62",
				bump: 0.004,
				roughness: 0.8,
				paint: `vec2 g=p.xz/.42;vec2 f=fract(g);float k=h3(vec3(floor(g),1.));c*=.76+.3*k+.2*(f3(p*11.)-.5);float s=min(min(f.x,1.-f.x),min(f.y,1.-f.y));c*=.62+.38*smoothstep(.0,.035,s);b=smoothstep(.0,.035,s);`,
			}),
		),
	);
	return root;
}
/** 本の棚。 */
function shelf() {
	const root = new T.Group();
	root.add(
		mesh(
			joined([
				...[-0.6, 0.6].map((x) =>
					box(0.035, 1.75, 0.34).translate(x, 0.875, 0),
				),
				...[0.1, 0.52, 0.94, 1.36, 1.72].map((y) =>
					box(1.2, 0.025, 0.34).translate(0, y, 0),
				),
			]),
			wooden("#4d3326"),
		),
	);
	for (let k = 0; k < 11; k++) {
		const it = book(
			"　",
			0.03 + 0.04 * ((k * 0.37) % 1),
			["#6f7466", "#7b6750", "#55616a", "#75604f"][k % 4],
		);
		it.position.set(
			-0.42 + (k % 4) * 0.27,
			0.113 + 0.42 * Math.floor(k / 4),
			0.02,
		);
		it.rotation.y = Math.PI / 2 + 0.1 * Math.sin(k * 5);
		root.add(it);
	}
	return root;
}
export function study() {
	const place = setOf(airs.night);
	const { scene } = place;
	const room = chamber();
	const desk = table();
	const own = chair();
	own.position.z = -0.72;
	const other = chair();
	other.position.z = 0.86;
	other.rotation.y = Math.PI;
	const light = lamp();
	light.root.position.set(0.52, TOP, -0.12);
	const stone = inkstone();
	stone.root.position.set(-0.4, TOP, -0.04);
	stone.root.rotation.y = 0.12;
	const page = sheet();
	const more = sheet(NEXT);
	const pen = brush();
	// 書く人が持つ筆。先が z = 0.1。
	const shaft = new T.Group();
	const turned = brush();
	turned.rotation.x = -Math.PI / 2;
	turned.position.z = 0.1;
	shaft.add(turned);
	const quill = writer(shaft, { wide: PAPER.wide, deep: PAPER.high });
	shaft.visible = false;
	const own2 = book();
	const gift = relic(true);
	gift.visible = false;
	// 見る人の側の、あわい明かり。
	const near = new T.PointLight("#ffdcae", 0, 5, 1.5);
	near.position.set(-0.35, 1.55, 1.25);
	const books = shelf();
	books.position.set(-1.65, 0, -2.02);
	scene.add(
		room,
		desk,
		own,
		other,
		light.root,
		stone.root,
		stone.stick,
		page.root,
		more.root,
		pen,
		shaft,
		own2,
		books,
		gift,
		near,
	);
	return {
		...place,
		room,
		desk,
		own,
		other,
		light,
		stone,
		page,
		/** 川と泥のことを書いた紙。 */
		more,
		pen,
		/** 書く人の手の中の筆。 */
		quill,
		book: own2,
		/** 見る人が置く、白い印の石。 */
		gift,
		near,
		books,
		/** 筆の毛の先を置き、手の方へ傾ける。 */
		hold([x, y, z]: V3, lean = 0.28, turn = 0) {
			pen.position.set(x, y, z);
			pen.rotation.set(-lean, turn, 0.2);
		},
	};
}

/** 川べりの役所。「川の係」の椅子が、空いている。 */
export function office() {
	const place = setOf({ ...airs.day, fog: 0 });
	const { scene } = place;
	const desk = table(1.5, 0.7, "#6b4a33");
	desk.position.z = 0.1;
	const seat = chair("#643f2d");
	seat.position.set(0, 0, -0.72);
	const sign = painted(900, 300, (c, w, h) => {
		c.fillStyle = "#3c2a21";
		c.fillRect(0, 0, w, h);
		c.strokeStyle = "#a88a55";
		c.lineWidth = 14;
		c.strokeRect(18, 18, w - 36, h - 36);
		c.fillStyle = "#e6d6ac";
		c.font = `700 168px ${serif}`;
		c.textAlign = "center";
		c.textBaseline = "middle";
		c.fillText("川の係", w / 2, h / 2 + 8);
	});
	const plaque = mesh(
		new T.PlaneGeometry(1.2, 0.4),
		new T.MeshStandardMaterial({ map: sign, roughness: 0.6 }),
	);
	plaque.position.set(-0.62, 2.1, -2.2);
	const pile = [0, 1, 2].map((k) => {
		const it = book("　", 0.03, ["#6f7466", "#7b6750", "#55616a"][k]);
		it.position.set(0.5, TOP + 0.032 * k, 0.02);
		it.rotation.y = 0.2 * k;
		return it;
	});
	const stone = inkstone();
	stone.root.position.set(-0.42, TOP, 0.1);
	// 使われないまま、机と椅子に積もるほこり。
	const dust = [
		mesh(
			box(1.48, 0.004, 0.68).translate(0, TOP + 0.002, 0.1),
			new T.MeshStandardMaterial({
				color: "#b8ab92",
				roughness: 1,
				transparent: true,
				opacity: 0,
			}),
		),
		mesh(
			box(0.52, 0.004, 0.45).translate(0, 0.463, -0.72),
			new T.MeshStandardMaterial({
				color: "#b8ab92",
				roughness: 1,
				transparent: true,
				opacity: 0,
			}),
		),
	];
	// くもの巣。
	const threads: number[] = [];
	const web = (a: number, r: number) =>
		[0.27 + r * Math.cos(a), 1.05 - r * Math.sin(a), -0.92] as const;
	for (let k = 0; k <= 6; k++)
		threads.push(...web((k / 6) * 1.5, 0), ...web((k / 6) * 1.5, 0.42));
	for (let ring = 1; ring < 7; ring++)
		for (let k = 0; k < 6; k++)
			threads.push(
				...web((k / 6) * 1.5, ring * 0.062),
				...web(((k + 1) / 6) * 1.5, ring * 0.062),
			);
	const net = new T.LineSegments(
		new T.BufferGeometry().setAttribute(
			"position",
			new T.Float32BufferAttribute(threads, 3),
		),
		new T.LineBasicMaterial({
			color: "#e8e4d8",
			transparent: true,
			opacity: 0,
		}),
	);
	scene.add(
		chamber(5.4, 4.6, 2.9, { x: 1.55, y: 1.45, wide: 1.4, high: 1.2 }),
		desk,
		seat,
		plaque,
		...pile,
		stone.root,
		...dust,
		net,
	);
	return {
		...place,
		/** 0 で係を置いたばかり、1 で二十年。日が何度も通りすぎる。 */
		years(u: number) {
			const day = u * 20;
			const sun = Math.sin(day * Math.PI * 2) * 0.5 + 0.5;
			const quick = Math.min(1, u * 8) * Math.min(1, (1 - u) * 8);
			const k = 1 - quick * (1 - sun) * 0.72;
			place.air({
				...airs.day,
				fog: 0,
				from: [0.55 - 0.9 * ((day % 1) * quick), 0.55, 1.1],
				power: 3.4 * k,
				soft: 2.5 * (0.5 + 0.5 * k),
				below: "#a8967c",
			});
			for (const it of dust)
				(it.material as T.MeshStandardMaterial).opacity = 0.82 * u;
			net.material.opacity = 0.75 * Math.max(0, u * 1.6 - 0.6);
		},
	};
}
