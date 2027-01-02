/** 小さな手形。船べりにつくタールの手と、額に入った赤んぼうの手は、同じ指の開きかたにする。 */
import * as T from "three";

/** 右の手のひらの跡。付け根、向き、長さ、太さ。1 が手の長さ。 */
const fingers = [
	[-0.17, 0.02, -0.98, 0.3, 0.115],
	[-0.13, 0.22, -0.3, 0.38, 0.1],
	[-0.02, 0.26, -0.06, 0.43, 0.102],
	[0.1, 0.23, 0.17, 0.4, 0.096],
	[0.19, 0.13, 0.46, 0.3, 0.084],
] as const;

/** 紙や板の絵に、手の跡を描く。(x, y) が手のひらの中心、size が手首から中指の先まで。 */
export function drawHand(
	c: CanvasRenderingContext2D,
	[x, y]: readonly [number, number],
	size: number,
	ink: string,
	seed = 5,
) {
	c.save();
	c.translate(x, y);
	c.scale(size, -size);
	c.fillStyle = c.strokeStyle = ink;
	c.lineCap = "round";
	// 押した所だけにつく。手のひらのまん中と、指の節の間は、うすい。
	const pad = (px: number, py: number, w: number, h: number, turn = 0) => {
		c.beginPath();
		c.ellipse(px, py, w, h, turn, 0, Math.PI * 2);
		c.fill();
	};
	pad(0.01, 0.13, 0.215, 0.095, -0.12);
	pad(-0.12, -0.08, 0.1, 0.2, 0.36);
	pad(0.13, -0.08, 0.088, 0.19, -0.1);
	pad(0, -0.21, 0.14, 0.07);
	c.globalAlpha = 0.72;
	pad(0.01, -0.01, 0.13, 0.16);
	c.globalAlpha = 1;
	for (const [fx, fy, turn, long, wide] of fingers) {
		c.save();
		c.translate(fx, fy);
		c.rotate(-turn);
		const parts = [0.2, 0.55, 0.9];
		for (const [k, at] of parts.entries())
			pad(0, long * at, wide * (k === 2 ? 0.56 : 0.49), long * 0.155);
		c.lineWidth = wide * 0.62;
		c.globalAlpha = 0.6;
		c.beginPath();
		c.moveTo(0, long * 0.14);
		c.lineTo(0, long * 0.9);
		c.stroke();
		c.restore();
	}
	// かすれ。
	let roll = seed;
	const rnd = () => (roll = (roll * 16807) % 2147483647) / 2147483647;
	c.globalCompositeOperation = "destination-out";
	for (let i = 0; i < 150; i++) {
		c.globalAlpha = 0.25 + 0.5 * rnd();
		pad(
			rnd() * 0.8 - 0.4,
			rnd() * 1.05 - 0.35,
			0.004 + 0.009 * rnd(),
			0.004 + 0.007 * rnd(),
		);
	}
	c.restore();
}
/** 何かの面に重ねる手形。幅も高さも `size`×1.5 の、透けた1枚。+z が表。 */
export function handprint(size: number, ink = "#16110f") {
	const canvas = document.createElement("canvas");
	canvas.width = canvas.height = 512;
	drawHand(canvas.getContext("2d")!, [256, 300], 512 / 1.5, ink);
	const map = new T.CanvasTexture(canvas);
	map.colorSpace = T.SRGBColorSpace;
	map.anisotropy = 8;
	const print = new T.Mesh(
		new T.PlaneGeometry(size * 1.5, size * 1.5, 14, 14),
		new T.MeshStandardMaterial({
			map,
			transparent: true,
			roughness: 0.5,
			depthWrite: false,
			polygonOffset: true,
			polygonOffsetFactor: -2,
		}),
	);
	print.name = "handprint";
	print.receiveShadow = true;
	return print;
}
