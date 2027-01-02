/** 引っ越しの朝の小物。二つに割ったパン、パン屋の紙袋、引っ越し車、ねじ回し。大きさはメートル。 */
import * as T from "three";
import {
	carMaterials,
	disposeCarMaterials,
	sceneCar,
} from "../src/parts/cars/three";
import { type Craft, group, type XYZ } from "./workshop";

/** 文字を書いた紙。 */
function label(
	k: Craft,
	parent: T.Object3D,
	at: XYZ,
	[w, h]: readonly [number, number],
	text: string,
	[paper, ink]: readonly [string, string],
) {
	const canvas = document.createElement("canvas");
	canvas.width = 1024;
	canvas.height = 256;
	const c = canvas.getContext("2d")!;
	c.fillStyle = paper;
	c.fillRect(0, 0, 1024, 256);
	c.fillStyle = ink;
	c.textAlign = "center";
	c.textBaseline = "middle";
	c.font = '600 120px "Hiragino Maru Gothic ProN","Yu Gothic",sans-serif';
	c.fillText(text, 512, 137, 958);
	const map = new T.CanvasTexture(canvas);
	map.colorSpace = T.SRGBColorSpace;
	map.anisotropy = 8;
	const print = new T.MeshBasicMaterial({ map, side: T.DoubleSide });
	return k.mesh(parent, new T.PlaneGeometry(w, h), print, ...at);
}

/** 丸パンの半分。`side` の 1 と -1 を同じ所に置くと、一つのパンになる。割れた面には中身が見える。 */
export function halfRoll(k: Craft, parent: T.Object3D, side: 1 | -1) {
	const loaf = group(parent);
	const crust = new T.SphereGeometry(
		0.087,
		44,
		24,
		side > 0 ? 0 : Math.PI,
		Math.PI,
	);
	const p = crust.attributes.position!;
	for (let i = 0; i < p.count; i++) {
		const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
		const a = 1 + 0.019 * Math.cos(x * 267 + y * 138) * Math.cos(z * 146);
		p.setXYZ(i, x * a, Math.max(-0.041, y * 0.71 * a), z * a);
	}
	crust.computeVertexNormals();
	k.mesh(loaf, crust, 0xd88835, 0, 0, 0);
	const crumb = k.disc(loaf, 0xffd992, 0, 0.006, 0, 0.083, 0.005);
	crumb.rotation.x = Math.PI / 2;
	crumb.scale.z = 0.051;
	for (let i = 0; i < 22; i++) {
		const a = i * 2.4,
			r = 0.072 * Math.sqrt(i / 22);
		k.orb(
			loaf,
			0xb67439,
			r * Math.sin(a),
			0.008 + r * 0.53 * Math.cos(a),
			-0.0023 * side,
			0.0024,
		);
	}
	for (let j = -1; j <= 1; j++) {
		const cut = k.orb(
			loaf,
			0xf7bc75,
			0.032 * j,
			0.054 - 0.005 * Math.abs(j),
			side * 0.027,
			0.008,
		);
		cut.scale.set(0.006, 0.004, 0.02);
		cut.rotation.set(-side * 0.31, 0.38, 0);
	}
	return loaf;
}

/** 口を折ったパン屋の紙袋。高さ 0.2。 */
export function breadBag(k: Craft, parent: T.Object3D, shop = "麦 の 日") {
	const bag = group(parent);
	k.box(bag, 0xb6834f, 0, 0.003, 0, 0.156, 0.006, 0.13);
	for (const a of [-1, 1]) {
		k.box(bag, 0xcca26c, 0.082 * a, 0.104, 0, 0.005, 0.203, 0.132).rotation.z =
			-a * 0.042;
		k.box(bag, 0xd9ac73, 0, 0.103, 0.065 * a, 0.172, 0.205, 0.004);
		k.box(
			bag,
			0xb68656,
			0.049 * a,
			0.209,
			-0.063,
			0.063,
			0.034,
			0.005,
		).rotation.z = a * 0.19;
	}
	label(k, bag, [0, 0.112, 0.068], [0.125, 0.05], shop, ["#fcdfaa", "#7d4625"]);
	for (let i = -1; i <= 1; i++)
		k.box(
			bag,
			0xd8b17f,
			0,
			0.206,
			0.064 + i * 0.003,
			0.17,
			0.005,
			0.006,
		).rotation.x = 0.36 * i;
	return bag;
}

/** 箱の両側に屋号を入れた引っ越し車。正面は +z。片付けるときは車と工房の両方を dispose する。 */
export function movingTruck(k: Craft, parent: T.Object3D, name = "引っ越し便") {
	const materials = carMaterials("cream");
	materials.paint.color.setHex(0x467776);
	materials.load.color.setHex(0xe2dfcc);
	materials.alu.metalness = 0.5;
	materials.glass.color.setHex(0x344952);
	const truck = sceneCar("truck", materials);
	parent.add(truck.group);
	const load = new T.Box3().setFromObject(truck.group.getObjectByName("load")!);
	const centre = load.getCenter(new T.Vector3());
	const length = load.max.z - load.min.z - 0.14;
	for (const side of [-1, 1]) {
		const x = side * (load.max.x + 0.004);
		k.box(
			truck.group,
			0x416e6d,
			x,
			centre.y - 0.39,
			centre.z,
			0.008,
			0.31,
			length,
		);
		k.box(
			truck.group,
			0xc59a57,
			x,
			centre.y - 0.17,
			centre.z,
			0.008,
			0.055,
			length,
		);
		label(
			k,
			truck.group,
			[side * (load.max.x + 0.012), centre.y + 0.27, centre.z],
			[2.16, 0.54],
			name,
			["#eae5d4", "#315858"],
		).rotation.y = (side * Math.PI) / 2;
	}
	return {
		group: truck.group,
		roll: truck.roll,
		dispose() {
			truck.group.removeFromParent();
			truck.dispose();
			disposeCarMaterials(materials);
		},
	};
}

/** ねじ回し。先は +y、長さ 0.22。 */
export function screwdriver(k: Craft, parent: T.Object3D) {
	const driver = group(parent);
	k.disc(driver, 0x668586, 0, -0.041, 0, 0.02, 0.084);
	k.orb(driver, 0x486565, 0, -0.086, 0, 0.019);
	k.disc(driver, k.brass, 0, 0.005, 0, 0.017, 0.016);
	k.disc(driver, 0xa6a8a4, 0, 0.063, 0, 0.004, 0.11);
	k.box(driver, 0x666b6e, 0, 0.12, 0, 0.008, 0.01, 0.003);
	return driver;
}
