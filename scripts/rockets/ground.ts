import {
	CanvasTexture,
	Group,
	Mesh,
	MeshBasicMaterial,
	PlaneGeometry,
	SRGBColorSpace,
	Vector3,
	type Object3D,
} from "three";

// Viewer-only marks on the wheel contact plane. A fixed grid makes motion
// legible when there is no terrain or horizon to show the travel distance.
function groundPlane(
	width: number,
	height: number,
	paint: (c: CanvasRenderingContext2D) => void,
) {
	const canvas = document.createElement("canvas");
	canvas.width = width * 192;
	canvas.height = height * 192;
	const c = canvas.getContext("2d")!;
	c.translate(canvas.width / 2, canvas.height / 2);
	c.scale(192, 192);
	paint(c);
	const map = new CanvasTexture(canvas);
	map.colorSpace = SRGBColorSpace;
	const plane = new Mesh(
		new PlaneGeometry(width, height),
		new MeshBasicMaterial({
			map,
			transparent: true,
			depthWrite: false,
			toneMapped: false,
		}),
	);
	plane.rotation.x = -Math.PI / 2;
	return plane;
}

export function roverGround() {
	const root = new Group();
	const grid = groundPlane(6, 9, (c) => {
		c.lineWidth = 0.011;
		c.strokeStyle = "rgba(170,203,218,0.24)";
		for (let n = -4.5; n <= 4.5; n += 0.5) {
			c.moveTo(-3, n);
			c.lineTo(3, n);
			c.moveTo(n, -4.5);
			c.lineTo(n, 4.5);
		}
		c.stroke();
		c.scale(3, 4.5);
		const edge = c.createRadialGradient(0, 0, 0.54, 0, 0, 1);
		edge.addColorStop(0, "white");
		edge.addColorStop(1, "transparent");
		c.globalCompositeOperation = "destination-in";
		c.fillStyle = edge;
		c.fillRect(-1, -1, 2, 2);
	});
	grid.position.set(0, -0.004, 1.5);
	root.add(grid);
	const target = groundPlane(1, 1, (c) => {
		c.strokeStyle = "#8fd5c7";
		c.lineWidth = 0.012;
		c.beginPath();
		c.arc(0, 0, 0.18, 0, Math.PI * 2);
		c.stroke();
	});
	root.add(target);
	const shade = groundPlane(1, 1, (c) => {
		c.scale(0.43, 0.32);
		const gradient = c.createRadialGradient(0, 0, 0, 0, 0, 1);
		gradient.addColorStop(0, "rgba(3,10,17,0.78)");
		gradient.addColorStop(1, "transparent");
		c.fillStyle = gradient;
		c.fillRect(-1, -1, 2, 2);
	});
	const shadows = Array.from({ length: 6 }, () => shade.clone());
	root.add(...shadows);
	root.visible = false;
	function align(model: Object3D) {
		const camera = model.getObjectByName("curiosity-turret")!;
		const axis = camera.getWorldDirection(new Vector3());
		camera.getWorldPosition(target.position);
		target.position.addScaledVector(axis, -target.position.y / axis.y);
	}
	function place(model: Object3D) {
		let i = 0;
		for (const side of ["left", "right"])
			for (const wheel of ["front", "middle", "rear"]) {
				const mark = shadows[i++]!;
				model
					.getObjectByName("curiosity-wheel-" + side + "-" + wheel)!
					.getWorldPosition(mark.position);
				mark.position.y = -0.002;
			}
	}
	return { root, align, place };
}
