/** Lotus pond on the back of the shrine. The left two cells of the same sheet hold the plaques. */
export function lotusPond(c: CanvasRenderingContext2D, roll: () => number) {
	c.save();
	c.translate(1152, 0);
	c.beginPath();
	c.rect(0, 0, 1408, 1152);
	c.clip();
	const night = c.createLinearGradient(0, 0, 0, 1152);
	night.addColorStop(0, "#151621");
	night.addColorStop(0.51, "#202930");
	night.addColorStop(0.84, "#203733");
	night.addColorStop(1, "#182122");
	c.fillStyle = night;
	c.fillRect(0, 0, 1408, 1152);
	c.lineWidth = 1.34;
	// Fine linked circles in the lacquer, interrupted by bands of mist.
	c.strokeStyle = "#b99f6630";
	for (let y = 0; y <= 1180; y += 42)
		for (let x = 0; x <= 1440; x += 42) {
			c.beginPath();
			c.arc(x, y, 29.7, 0, Math.PI * 2);
			c.stroke();
		}
	for (let i = 0; i < 90; i++) {
		c.fillStyle = roll() < 0.25 ? "#99805650" : "#c4974729";
		c.fillRect(
			roll() * 1590 - 260,
			104 + roll() * 790,
			56 + roll() * 270,
			1 + roll() * 5,
		);
	}
	for (let i = 0; i < 77; i++) {
		c.strokeStyle = i % 3 === 0 ? "#dfb96e9a" : "#8694807a";
		c.beginPath();
		c.ellipse(
			roll() * 1544 - 78,
			857 + roll() * 310,
			26 + roll() * 144,
			4 + roll() * 17,
			0,
			0,
			Math.PI * 2,
		);
		c.stroke();
	}
	function stem(x: number, y: number, bend: number) {
		c.beginPath();
		c.moveTo(x, y);
		c.bezierCurveTo(
			x - 61 * bend,
			y + (1070 - y) * 0.35,
			x + bend * 102,
			945,
			x + bend * 92,
			1070,
		);
		c.strokeStyle = "#6e683d";
		c.lineWidth = 6;
		c.stroke();
		c.strokeStyle = "#eccb88";
		c.lineWidth = 1.75;
		c.stroke();
	}
	function leaf(x: number, y: number, r: number, angle: number) {
		stem(x, y, Math.cos(angle * 4));
		c.save();
		c.translate(x, y);
		c.rotate(angle);
		c.scale(r, r * 0.49);
		const leaf = c.createLinearGradient(0, -1, 0, 1);
		leaf.addColorStop(0, "#8e9969");
		leaf.addColorStop(0.4, "#426454");
		leaf.addColorStop(1, "#1c3f3f");
		c.fillStyle = leaf;
		c.lineWidth = 2.9 / r;
		c.strokeStyle = "#dcbe7e";
		c.beginPath();
		for (let i = 0; i <= 108; i++) {
			const a = (2 * Math.PI * i) / 108;
			const f =
				1 +
				0.055 * Math.cos(a * 11) +
				0.045 * Math.cos(a * 5) -
				0.23 * Math.pow(Math.max(0, Math.sin(a + 0.45)), 45);
			c.lineTo(f * Math.cos(a), f * Math.sin(a));
		}
		c.closePath();
		c.fill();
		c.stroke();
		c.lineWidth = 1.5 / r;
		c.strokeStyle = "#d6c689ba";
		for (let i = 0; i < 22; i++) {
			const a = (2 * Math.PI * i) / 22;
			c.beginPath();
			c.moveTo(0.11, -0.13);
			c.quadraticCurveTo(
				0.59 * Math.cos(a - 0.14),
				0.62 * Math.sin(a - 0.14),
				0.86 * Math.cos(a),
				0.86 * Math.sin(a),
			);
			c.stroke();
		}
		c.restore();
	}
	function flower(
		x: number,
		y: number,
		r: number,
		angle: number,
		bud: boolean,
	) {
		stem(x, y, Math.sin(x));
		c.save();
		c.translate(x, y);
		c.rotate(angle);
		c.scale(r, r * 1.28);
		for (const tier of [0, 1, 2]) {
			const n = bud ? 1 : 4 - tier;
			for (let i = -n; i <= n; i++) {
				c.save();
				c.rotate((i / n) * (bud ? 0.34 : 1.15 + tier * 0.39));
				const h = 1.1 - 0.193 * tier - 0.18 * Math.abs(i / n);
				const petals = c.createLinearGradient(0, 0, 0, -h);
				petals.addColorStop(0, "#803720");
				petals.addColorStop(0.4, tier === 1 ? "#bf6a50" : "#da965d");
				petals.addColorStop(0.89, "#f9d99a");
				petals.addColorStop(1, "#f2cf83");
				c.lineWidth = 1.74 / r;
				c.strokeStyle = "#ffe2a2";
				c.fillStyle = petals;
				c.beginPath();
				c.moveTo(0, 0.017);
				c.bezierCurveTo(-0.25, -0.21 * h, -0.19, -0.65 * h, 0, -h);
				c.bezierCurveTo(0.22, -0.59 * h, 0.209, -0.25 * h, 0, 0.017);
				c.fill();
				c.stroke();
				c.strokeStyle = "#fff1ca9f";
				c.lineWidth = 1 / r;
				for (const a of [-0.071, 0, 0.071]) {
					c.beginPath();
					c.moveTo(0, 0);
					c.quadraticCurveTo(a * 1.33, -0.44 * h, 0.25 * a, -0.81 * h);
					c.stroke();
				}
				c.restore();
			}
		}
		c.restore();
	}
	for (const [x, y, r, a] of [
		[64, 422, 68, -0.17],
		[317, 264, 75, 0.19],
		[1232, 377, 86, 0.35],
		[1056, 512, 72, -0.33],
		[218, 652, 95, -0.27],
		[1377, 687, 81, 0.34],
	] as const)
		flower(x, y, r, a, r < 73);
	for (const [x, y, r, a] of [
		[53, 623, 113, -0.23],
		[351, 581, 105, 0.446],
		[1136, 692, 124, -0.24],
		[1339, 535, 103, -0.64],
		[187, 803, 173, 0.04],
		[448, 766, 126, -0.31],
		[1037, 848, 127, 0.29],
		[1318, 910, 164, -0.12],
		[78, 991, 147, 0.22],
		[317, 1008, 156, -0.13],
		[1223, 1045, 147, 0.22],
	] as const)
		leaf(x, y, r, a);
	flower(357, 934, 87, 0.064, false);
	flower(1201, 801, 79, -0.18, false);
	for (let i = 0; i < 22000; i++) {
		c.fillStyle = i % 2 ? "#ffebbf23" : "#13080336";
		c.fillRect(roll() * 1408, roll() * 1152, 1 + roll() * 2, roll() * 2);
	}
	c.restore();
}
