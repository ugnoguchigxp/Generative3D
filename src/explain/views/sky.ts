import { circle, label, line } from "./drawing";
import { observe, rad, type Sky } from "../models/seasons";
type Pen = CanvasRenderingContext2D;
const { PI, sin, cos, sqrt, atan2, asin, abs, min, max } = Math;
const turn = 2 * PI;
const hash = (x: number, y: number) => {
	let v = Math.imul(x + 757 * y, 0x9e3779b1);
	v = Math.imul(v ^ (v >>> 16), 0x7feb352d);
	return ((v ^ (v >>> 15)) >>> 0) / 4294967296;
};
function noise(x: number, y: number) {
	const i = Math.floor(x),
		j = Math.floor(y),
		a = x - i,
		b = y - j;
	return (
		(1 - b) * ((1 - a) * hash(i, j) + a * hash(i + 1, j)) +
		b * ((1 - a) * hash(i, j + 1) + a * hash(i + 1, j + 1))
	);
}
function gradient(c: Pen, x: number, y: number, r: number, colors: string[]) {
	const g = c.createRadialGradient(x, y, 0, x, y, r);
	colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
	circle(c, x, y, r, g);
}
const W = 2048,
	H = W / 2;
let pixels: Uint8ClampedArray | undefined;
/** The film model's first row is the south pole. This projection starts in the north. */
export function setEarthSurface(source: HTMLImageElement) {
	const c = document.createElement("canvas").getContext("2d")!;
	c.canvas.width = W;
	c.canvas.height = H;
	c.setTransform(1, 0, 0, -1, 0, H);
	c.drawImage(source, 0, 0, W, H);
	pixels = c.getImageData(0, 0, W, H).data;
	projections.clear();
}
type V = [number, number, number];
const dot = (x: number, y: number, z: number, v: V) =>
	x * v[0] + y * v[1] + z * v[2];
const cross = (a: V, b: V): V => [
	a[1] * b[2] - a[2] * b[1],
	a[2] * b[0] - a[0] * b[2],
	a[0] * b[1] - a[1] * b[0],
];
const sun: V = [-0.8, 0, 0.6];

function axes(m: Sky) {
	const a = m.tilt * rad,
		l = m.phase * rad,
		d = observe(m).declination;
	const n: V = [
		sin(a) * (-0.8 * sin(l) + 0.6 * cos(l)),
		cos(a),
		sin(a) * (0.6 * sin(l) + 0.8 * cos(l)),
	];
	const z = sun.map((x, i) => (x - n[i]! * sin(d)) / cos(d)) as V;
	const x = cross(n, z);
	return { x, n, z };
}
// With a fixed tilt, season and camera, rotation changes only longitude.
// Keep at most the two projections needed for the comparison panes.
function project(m: Sky, size: number) {
	const { x, n, z } = axes(m);
	const tex = pixels;
	if (!tex) throw Error("Earth surface not ready");
	const off = document.createElement("canvas");
	off.width = off.height = size;
	const c = off.getContext("2d")!,
		image = c.createImageData(size, size),
		b = image.data;
	const length = size * size;
	const longitude = new Float64Array(length);
	const row = new Uint32Array(length);
	const light = new Float32Array(length);
	const haze = new Float32Array(length);
	const lines = new Int8Array(length);
	const meridian = asin(0.014) / PI;
	for (let j = 0; j < size; j++)
		for (let i = 0; i < size; i++) {
			const u = ((i + 0.5) * 2) / size - 1,
				v = 1 - ((j + 0.5) * 2) / size,
				r2 = u * u + v * v;
			if (r2 >= 1) continue;
			const k = j * size + i;
			const w = sqrt(1 - r2);
			const lat = asin(max(-1, min(1, dot(u, v, w, n))));
			longitude[k] =
				atan2(dot(u, v, w, x), dot(u, v, w, z)) / turn + 0.5 + 103 / 360;
			row[k] = min(H - 1, Math.floor((0.5 - lat / PI) * H)) * W;
			const f = 0.12 + 1.04 * sqrt(max(0, dot(u, v, w, sun)));
			light[k] = f;
			haze[k] = (1 - w) ** 3 * (0.6 + 0.4 * f);
			lines[k] = w <= 0.14 ? -1 : abs(sin(lat * 6)) < 0.014 ? 1 : 0;
			b[4 * k + 3] = min(255, w * 2700);
		}
	let last: number | undefined;
	return (hour: number) => {
		if (hour === last) return off;
		const shift = (hour - 12) / 24;
		for (let i = 0; i < length; i++) {
			const k = 4 * i;
			if (!b[k + 3]) continue;
			const lon = longitude[i]! - shift;
			const at = 4 * (row[i]! + (Math.floor(lon * W) & (W - 1)));
			const f = light[i]!,
				air = haze[i]!,
				line = lines[i]!;
			const grid =
				line === 1 ||
				(line === 0 && abs(lon * 12 - Math.round(lon * 12)) < meridian)
					? 20
					: 0;
			b[k] = tex[at]! * f + air * 80 + grid + 3;
			b[k + 1] = tex[at + 1]! * f + air * 174 + grid + 10;
			b[k + 2] = tex[at + 2]! * f + air * 250 + grid + 22;
		}
		c.putImageData(image, 0, 0);
		last = hour;
		return off;
	};
}
const projections = new Map<string, ReturnType<typeof project>>();
function globe(m: Sky, size: number) {
	const key = [size, m.phase, m.tilt].join("/");
	let draw = projections.get(key);
	if (!draw) {
		if (projections.size >= 2)
			projections.delete(projections.keys().next().value!);
		draw = project(m, size);
		projections.set(key, draw);
	}
	return draw(m.hour);
}
function stars(c: Pen, w: number, h: number) {
	const g = c.createLinearGradient(0, 0, w, h);
	g.addColorStop(0, "#151c30");
	g.addColorStop(0.5, "#0d2038");
	g.addColorStop(1, "#081324");
	c.fillStyle = g;
	c.fillRect(0, 0, w, h);
	gradient(c, w * 0.55, h * 0.45, w * 0.65, [
		"#295e8755",
		"#21395944",
		"#14233600",
	]);
	for (let i = 0; i < (w * h) / 510; i++)
		circle(
			c,
			w * hash(i, 5),
			h * hash(i, 29),
			hash(i, 12) ** 3 * 0.95 + 0.24,
			`rgba(224,245,255,${0.15 + 0.75 * hash(i, 6)})`,
		);
}
function backdrop(c: Pen, w: number, h: number) {
	stars(c, w, h);
	const tight = w < 410;
	const R = min(w * 0.214, h * 0.355),
		cx = w * 0.593,
		cy = h * 0.5;
	const sx = -R * 0.35,
		sy = cy;
	gradient(c, sx, sy, R * 2.65, [
		"#ffca7fdb",
		"#f4a85b52",
		"#f49b4820",
		"#c0864700",
	]);
	gradient(c, sx, sy, R * 1.19, ["#fff8ce", "#ffc558", "#ffad4500"]);
	gradient(c, sx, sy, R * 0.82, ["#ffdc7d", "#ffcf6d", "#fff7b8"]);
	const gx = w * 0.17;
	for (let i = -2; i <= 2; i++) {
		const y = cy + R * i * 0.36,
			dx = (abs(i) === 2 ? 0.81 : 1.02) * R;
		const grad = c.createLinearGradient(gx, y, cx - dx, y);
		grad.addColorStop(0, "#ffdb7f3b");
		grad.addColorStop(1, "#ffeabda6");
		c.fillStyle = grad;
		c.fillRect(gx, y, cx - dx - gx, 1.2);
		const end = cx - dx - 8;
		line(c, end - 5, y - 3, end, y, "#ffe6baab");
		line(c, end - 5, y + 3, end, y, "#ffe6baab");
	}
	label(c, "太陽光", w * 0.22, cy - R * 0.92, "#ffdc9c", tight ? 10 : 12);
	gradient(c, cx, cy, R * 1.29, ["#3570a5", "#388ab7b0", "#0d85ff00"]);
	c.save();
	c.shadowColor = "#64cdff";
	c.shadowBlur = 18;
	circle(c, cx, cy, R + 0.6, "#87d2f9");
	c.restore();
}
let space: { key: string; canvas: HTMLCanvasElement } | undefined;
function skyBackground(c: Pen, w: number, h: number) {
	const scale = min(2, Math.hypot(c.getTransform().a, c.getTransform().b));
	const key = [w, h, scale].join("/");
	if (!scale || w * h * scale * scale > 4_194_304) return backdrop(c, w, h);
	if (space?.key !== key) {
		const canvas = document.createElement("canvas");
		canvas.width = Math.ceil(w * scale);
		canvas.height = Math.ceil(h * scale);
		const g = canvas.getContext("2d")!;
		g.scale(scale, scale);
		backdrop(g, w, h);
		space = { key, canvas };
	}
	c.drawImage(
		space.canvas,
		0,
		0,
		space.canvas.width / scale,
		space.canvas.height / scale,
	);
}
export function skyPicture(c: Pen, m: Sky, w: number, h: number) {
	const { altitude } = observe(m);
	if (m.ground) {
		horizon(c, w, h, altitude);
		return;
	}
	skyBackground(c, w, h);
	if (!pixels) return;
	const tight = w < 410;
	const R = min(w * 0.214, h * 0.355),
		cx = w * 0.593,
		cy = h * 0.5;
	c.drawImage(
		globe(m, Math.ceil(min(650, R * 3.6))),
		cx - R,
		cy - R,
		R * 2,
		R * 2,
	);
	const { x, n, z } = axes(m);
	const point = (lat: number, angle: number) => {
		const p = lat * rad,
			a = angle * rad;
		const xyz = n.map(
			(v, i) => v * sin(p) + cos(p) * (x[i]! * sin(a) + z[i]! * cos(a)),
		);
		return [cx + R * xyz[0]!, cy - R * xyz[1]!, xyz[2]!] as V;
	};
	const axis = (scale: number) =>
		[cx + R * n[0] * scale, cy - R * n[1] * scale] as const;
	c.setLineDash([3, 4]);
	line(c, cx, cy - 1.22 * R, cx, cy + 1.22 * R, "#d0eaff78");
	c.setLineDash([]);
	line(c, ...axis(-1.18), ...axis(1.18), "#e5f7ffac", 1.25);
	for (const dir of [-1, 1]) {
		circle(c, ...axis(1.18 * dir), 2.8, "#ffdfa0");
		label(c, dir === 1 ? "N" : "S", ...axis(1.29 * dir), "#fef8e3", 11);
	}
	for (const lat of [0, m.lat]) {
		c.beginPath();
		let visible = false;
		for (let angle = -180; angle <= 180; angle += 2) {
			const [u, v, depth] = point(lat, angle);
			if (depth > 0) {
				if (visible) c.lineTo(u, v);
				else c.moveTo(u, v);
			}
			visible = depth > 0;
		}
		c.setLineDash(lat === m.lat ? [] : [4, 3]);
		c.lineWidth = lat === m.lat ? 1.7 : 1.1;
		c.strokeStyle = lat === m.lat ? "#ffe49c" : "#ffffffaf";
		c.stroke();
		c.setLineDash([]);
	}
	const [u, v, depth] = point(m.lat, (m.hour - 12) * 15);
	if (depth >= 0) {
		circle(c, u, v, 8, "#ffe1a16b");
		circle(c, u, v, 4.5, "#fff");
		circle(c, u, v, 2.9, "#f3a83e");
	}
	const tx = cx + R * 1.05,
		ty = cy - R * 0.79;
	if (!tight) {
		line(c, ...axis(1.09), tx - 10, ty, "#bad9e97a");
		label(c, `地軸 ${m.tilt}°`, tx, ty, "#ecf5ff", 12, "left");
	}
	const latLabel = `${m.lat < 0 ? "南緯" : m.lat > 0 ? "北緯" : "赤道"}${m.lat ? Math.abs(m.lat) + "°" : ""}`;
	label(c, latLabel, w - 14, cy + R * 0.8, "#ffe29c", tight ? 10 : 12, "right");
}
function horizon(c: Pen, w: number, h: number, alt: number) {
	const y = h * 0.76,
		x = w / 2,
		r = min(h * 0.57, w * 0.38);
	const bg = c.createLinearGradient(0, 0, 0, h);
	bg.addColorStop(0, alt < 0 ? "#101932" : "#266491");
	bg.addColorStop(0.76, alt < 0 ? "#334a66" : "#ffe6bd");
	bg.addColorStop(1, "#183747");
	c.fillStyle = bg;
	c.fillRect(0, 0, w, h);
	const a = alt * rad,
		dx = cos(a) * r,
		dy = sin(a) * r;
	if (alt >= 0) {
		gradient(c, x - dx, y - dy, r * 0.58, [
			"#ffe89c",
			"#ffdf8073",
			"#ffef9700",
		]);
		circle(c, x - dx, y - dy, 14, "#fff9d2");
		line(c, x - dx, y - dy, x, y, "#fff2bb", 2);
		c.strokeStyle = "#fff4b3";
		c.beginPath();
		c.arc(x, y, r * 0.47, PI, PI + a);
		c.stroke();
	}
	for (let i = 0; i < 2; i++) {
		c.beginPath();
		c.moveTo(0, h);
		for (let j = 0; j <= w; j += 3)
			c.lineTo(
				j,
				y -
					(0.6 + sin(j / 32) * 0.13 + noise(j / 33, 10 + i) * 0.3) *
						(i ? 10 : 30) *
						(1 - 0.88 * sin((PI * j) / w)),
			);
		c.lineTo(w, h);
		c.fillStyle = i ? "#214c53" : "#37607366";
		c.fill();
	}
	line(c, 0, y, w, y, "#dbf4f6aa");
	circle(c, x, y, 4, "#fff");
	c.setLineDash([4, 4]);
	line(c, x, y, x, h * 0.12, "#ecfbffcc");
	c.setLineDash([]);
	label(c, "天頂", x, h * 0.078, "#fbfcff", 12);
	label(
		c,
		alt < 0 ? "地平線の下" : `太陽高度 ${Math.round(alt * 100) / 100}°`,
		x,
		h * 0.88,
		"#fff",
		16,
	);
}
