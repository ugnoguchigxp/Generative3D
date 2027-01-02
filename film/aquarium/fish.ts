/** グッピーと、それを追う大きな魚。模様は作るときに描くので、画像もモデルのファイルも要らない。 */
import * as T from "three";
const tau = Math.PI * 2;
export type FishLook = {
	/** 色味、斑点の位置、尾を振る拍のずれ。0以上の整数。 */
	seed: number;
	/** 省くとグッピー。hunter は口先が長く、しま模様の大きな魚。 */
	kind?: "guppy" | "hunter";
	/** グッピーを見分ける印。尾のつけ根の黒い2点か、細い帯。 */
	mark?: "dots" | "band";
};
const skin = ({ seed, kind, mark }: FishLook) => {
	const hunter = kind === "hunter";
	const pad = document.createElement("canvas");
	pad.width = 1024;
	pad.height = 512;
	const c = pad.getContext("2d")!;
	const g = c.createLinearGradient(0, 0, 0, 512);
	const colors = hunter
		? ["#b3b57c", "#83906b", "#40584c", "#172f33"]
		: [
				"#fff5cb",
				"#eadab3",
				["#7eb7b1", "#98aea9", "#92abb7", "#c1b899"][seed % 4]!,
				"#455e63",
			];
	for (const [i, col] of colors.entries()) {
		g.addColorStop(i / 6, col);
		if (i < 3) g.addColorStop(1 - i / 6, col);
	}
	c.fillStyle = g;
	c.fillRect(0, 0, 1024, 512);
	for (const side of [1, -1]) {
		c.save();
		c.translate(0, 256);
		c.scale(1, side);
		const dot = (x: number, y: number, rx: number, ry: number, col: string) => {
			c.beginPath();
			c.ellipse(x, y, rx, ry, 0, 0, tau);
			c.fillStyle = col;
			c.fill();
		};
		for (let row = 0; row < 12; row++)
			for (let col = 0; col < 24; col++) {
				const x = col * 32 + (row % 2) * 16,
					y = 12 + row * 17;
				const shine = 0.12 + 0.11 * Math.sin(57 * row + col * 1.39 + seed);
				dot(x, y, 18, 11, "rgba(10,50,58,.12)");
				dot(x + 4, y + 1, 17, 10, "rgba(255,248,202," + shine + ")");
			}
		dot(372, 126, 367, 9, "#fff3bb50");
		dot(375, 138, 365, 5, "#213e434d");
		dot(413, 187, 86, 32, "#7b553f70");
		c.beginPath();
		c.moveTo(775, 82);
		c.bezierCurveTo(659, 149, 761, 191, 822, 195);
		c.strokeStyle = "#29464b99";
		c.lineWidth = 9;
		c.stroke();
		c.strokeStyle = "#fff5c3a0";
		c.lineWidth = 5;
		c.stroke();
		dot(786, 157, 43, 28, "#cc866578");
		if (mark === "dots" && !hunter) {
			for (const x of [76, 191]) {
				dot(x, 119, 53, 60, "#f9cf81");
				dot(x, 119, 43, 48, "#102332");
			}
		} else if (mark === "band" && !hunter) {
			c.fillStyle = "#202a37";
			c.fillRect(110, 0, 38, 256);
		} else if (hunter) {
			for (let x = 48; x < 700; x += 107) dot(x, 65, 34, 96, "#162c2b8a");
			dot(419, 114, 445, 19, "#142522c0");
			dot(448, 94, 410, 4, "#daa85a89");
			dot(730, 156, 22, 28, "#253e338f");
			c.beginPath();
			c.moveTo(835, 164);
			c.quadraticCurveTo(935, 167, 1024, 122);
			c.lineTo(1024, 154);
			c.quadraticCurveTo(945, 180, 835, 164);
			c.fillStyle = "#18221e";
			c.fill();
			c.beginPath();
			c.moveTo(863, 175);
			c.quadraticCurveTo(960, 178, 1024, 156);
			c.lineWidth = 5;
			c.strokeStyle = "#adac78";
			c.stroke();
		} else dot(310 + (seed % 11) * 36, 108, 41, 21, "#e8b86b9c");
		c.restore();
	}
	const texture = new T.CanvasTexture(pad);
	texture.colorSpace = T.SRGBColorSpace;
	return texture;
};
function body(hunter: boolean) {
	const geo = new T.BufferGeometry(),
		v: number[] = [],
		uv: number[] = [],
		indices: number[] = [];
	const rings = [
		// (Its end is closed: from behind one would look through it.)
		[-0.566, 0.002, 0.002, 0],
		[-0.558, 0.046, 0.019, 0],
		[-0.54, 0.083, 0.035, 0],
		[-0.43, 0.092, 0.046, 0.002],
		[-0.29, 0.126, 0.064, 0.002],
		[-0.16, 0.165, 0.089, -0.01],
		[0.02, 0.208, 0.126, -0.027],
		[0.16, 0.217, 0.138, -0.028],
		[0.29, 0.201, 0.131, -0.017],
		[0.39, 0.173, 0.117, -0.003],
		[0.47, 0.141, 0.104, 0.009],
		[0.55, 0.098, 0.078, 0.024],
		[0.606, 0.044, 0.045, 0.036],
		[0.63, 0.006, 0.008, 0.047],
	] as const;
	for (const [j, [x, h, w, y]] of rings.entries())
		for (let k = 0; k <= 32; k++) {
			const a = (tau * k) / 32;
			const jaw = hunter ? Math.max(0, (x - 0.39) / 0.24) : 0;
			v.push(
				x + 0.054 * jaw * jaw,
				y - h * Math.cos(a) * (hunter ? 0.83 : 1) + jaw * 0.013,
				w * (hunter ? 1.23 : 1) * Math.sin(a),
			);
			uv.push((x + 0.54) / 1.17, k / 32);
			if (j && k) {
				const i = v.length / 3 - 1;
				indices.push(i - 34, i - 1, i, i - 34, i, i - 33);
			}
		}
	geo.setIndex(indices);
	geo.setAttribute("position", new T.Float32BufferAttribute(v, 3));
	geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
	geo.computeVertexNormals();
	return geo;
}
function veil(length: number, angle: number, shade: string) {
	const geo = new T.BufferGeometry(),
		v: number[] = [],
		colors: number[] = [],
		indices: number[] = [];
	const base = new T.Color(shade);
	for (let j = 0; j <= 10; j++)
		for (let k = 0; k <= 32; k++) {
			const t = j / 10,
				a = angle * (k / 16 - 1),
				r = length * t * (1 - 0.09 * Math.cos(a * 5));
			v.push(
				-r * Math.cos(a),
				Math.sin(a) * (r + 0.058),
				0.035 * t * Math.sin(k * 0.59),
			);
			const color = base
				.clone()
				.lerp(new T.Color("#334955"), t > 0.85 ? 0.64 : 0.02);
			colors.push(...color.multiplyScalar(k % 2 === 1 ? 0.69 : 1.13).toArray());
			if (k && j) {
				const i = v.length / 3 - 1;
				indices.push(i - 34, i - 1, i, i - 34, i, i - 33);
			}
		}
	geo.setIndex(indices);
	geo.setAttribute("position", new T.Float32BufferAttribute(v, 3));
	geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
	geo.computeVertexNormals();
	return new T.Mesh(
		geo,
		new T.MeshStandardMaterial({
			vertexColors: true,
			transparent: true,
			opacity: 0.82,
			side: T.DoubleSide,
			depthWrite: false,
		}),
	);
}
/** 体長は約1.2。頭は +x を向く。`beat` に秒と泳ぐ速さ（0〜1）を渡すと、その秒の体の曲がりになる。 */
export function fish(look: FishLook) {
	const { seed, mark } = look;
	const guppy = look.kind !== "hunter";
	const root = new T.Group();
	const flesh = new T.Mesh(
		body(!guppy),
		new T.MeshStandardMaterial({
			map: skin(look),
			roughness: guppy ? 0.34 : 0.58,
			metalness: 0.14,
		}),
	);
	root.add(flesh);
	function oval(
		x: number,
		y: number,
		z: number,
		a: number,
		b: number,
		d: number,
		color: string,
	) {
		const mesh = new T.Mesh(
			new T.SphereGeometry(1, 16, 12),
			new T.MeshStandardMaterial({ color, roughness: 0.22 }),
		);
		mesh.scale.set(a, b, d);
		mesh.position.set(x, y, z);
		root.add(mesh);
		return mesh;
	}
	const shade = !guppy
		? "#7e8164"
		: mark === "dots"
			? "#e4a351"
			: mark === "band"
				? "#aec4df"
				: "#97bab2";
	const tail = veil(guppy ? 0.409 : 0.335, guppy ? 0.65 : 0.48, shade);
	tail.position.x = -0.51;
	root.add(tail);
	const back = veil(guppy ? 0.29 : 0.49, guppy ? 0.37 : 0.19, shade);
	back.position.set(guppy ? 0.025 : 0.206, guppy ? 0.138 : 0.128, 0);
	back.rotation.z = guppy ? -0.52 : -0.215;
	root.add(back);
	const belly = veil(0.196, 0.38, shade);
	belly.position.set(-0.04, -0.196, 0);
	belly.rotation.z = 0.43;
	root.add(belly);
	const fins: T.Mesh[] = [];
	for (const d of [-1, 1]) {
		if (!guppy) {
			oval(0.406, 0.076, d * 0.123, 0.049, 0.048, 0.024, "#243535");
			oval(0.41, 0.078, d * 0.137, 0.042, 0.041, 0.019, "#a69052");
			oval(0.414, 0.079, d * 0.147, 0.03, 0.03, 0.014, "#030e14");
			oval(0.428, 0.09, d * 0.16, 0.006, 0.006, 0.003, "#e6eadb");
		} else {
			oval(0.445, 0.059, d * 0.1, 0.086, 0.086, 0.045, "#27343b");
			oval(0.447, 0.059, d * 0.128, 0.072, 0.072, 0.029, "#eabd66");
			oval(0.456, 0.064, d * 0.147, 0.054, 0.056, 0.019, "#071620");
			oval(0.48, 0.087, d * 0.164, 0.016, 0.016, 0.008, "#ffffee");
		}
		const fin = veil(0.236, 0.25, "#d7d8ac");
		// (The big one is broader there.)
		fin.position.set(0.268, -0.059, (guppy ? 0.115 : 0.156) * d);
		fin.rotation.z = 0.39;
		root.add(fin);
		fins.push(fin);
	}
	if (guppy) oval(0.588, 0.025, 0, 0.041, 0.008, 0.061, "#76504a");
	const lip = guppy
		? oval(0.586, 0.009, 0, 0.037, 0.011, 0.062, "#d29a79")
		: undefined;
	const pos = flesh.geometry.getAttribute("position");
	const beat = (t: number, speed: number) => {
		const phase = t * 10.7 + seed * 2.49 + 1.1 * Math.sin(3 * t + seed);
		const amp = 0.4 + 0.55 * speed;
		for (let k = 0; k < pos.count; k++) {
			const x = pos.getX(k),
				wave = Math.min(0, x - 0.14);
			const z =
				original[k]! + amp * wave * wave * 0.34 * Math.sin(phase + 3 * x);
			pos.setZ(k, z);
		}
		pos.needsUpdate = true;
		tail.position.z = 0.144 * amp * Math.sin(phase - 1.57);
		tail.rotation.y = amp * 0.69 * Math.sin(phase - 2.34);
		back.rotation.x = 0.19 * Math.sin(phase);
		belly.rotation.x = -back.rotation.x;
		for (const [j, fin] of fins.entries())
			fin.rotation.y =
				(j ? 1 : -1) * (0.5 + 0.42 * Math.sin(phase * 1.61 + 0.36 * j));
		if (lip) lip.position.y = 0.012 - 0.009 * (1 + Math.sin(phase * 0.54));
	};
	const original = Array.from({ length: pos.count }, (_, i) => pos.getZ(i));
	return { root, beat };
}
