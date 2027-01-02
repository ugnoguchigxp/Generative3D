import { counted, within } from "../limits";
import { randomOf } from "../random";

type RiceForm = {
	leafHeight?: number;
	leafWidth?: number;
	spread?: number;
	tillers?: number;
};
type CaneForm = {
	stalkHeight?: number;
	stalkDiameter?: number;
	stalks?: number;
	nodes?: number;
	leafLength?: number;
	leafWidth?: number;
};
type SweetPotatoForm = {
	vines?: number;
	vineLength?: number;
	leafHeight?: number;
	leafLength?: number;
	leafWidth?: number;
	leavesPerVine?: number;
};

/** Dimensions in metres at full growth, before the field's overall scale. */
export type Planting =
	| { kind: "rice"; form?: RiceForm }
	| { kind: "cane"; form?: CaneForm }
	| { kind: "sweet-potato"; form?: SweetPotatoForm };

type Position = [number, number, number];
export type Blade = {
	point: (u: number, across: number) => Position;
	base: string;
	tip: string;
	sections: number;
	folded?: boolean;
};
type Stalk = {
	at: Position;
	high: number;
	bottom: number;
	top: number;
	colour: string;
	sides: number;
};

const turn = 2.399963229728653;

function rice(
	{ leafHeight = 0.36, leafWidth, spread = 1, tillers = 1 }: RiceForm,
	close: boolean,
): Blade[] {
	within("rice leaf height", leafHeight, 0.06, 1.4);
	within("rice leaf width", leafWidth ?? 0.018, 0.002, 0.06);
	within("rice leaf spread", spread, 0.25, 2);
	counted("rice tillers", tillers, 1, 14);
	const seed = randomOf(1855, 16);
	const count = (close ? 7 : 4) + (tillers - 1) * (close ? 2 : 1);
	const width = (leafWidth ?? (close ? 0.018 : 0.034)) / 2;
	const height = leafHeight / 0.36;
	return Array.from({ length: count }, (_, i) => {
		const a = (6.283 * i) / count;
		const h = 0.25 + seed() * 0.134;
		const bend = (0.042 + 0.122 * seed()) * spread;
		const group = i % tillers;
		const base = tillers === 1 ? 0 : 0.012 + group * 0.0014;
		const rootX = base * Math.cos(group * turn);
		const rootZ = base * Math.sin(group * turn);
		const x = Math.cos(a);
		const z = Math.sin(a);
		return {
			base: "#507125",
			tip: i % 3 ? "#839e37" : "#b9c649",
			sections: close ? 6 : 2,
			point: (u, side) => [
				rootX + x * (bend * u * u + 0.009) + side * z * width * (1.1 - u),
				(u * h - 0.029 * u * u * u) * height,
				rootZ - side * x * width * (1.1 - u) + z * (bend * u * u + 0.009),
			],
		};
	});
}

function cane(
	{
		stalkHeight = 1.3,
		stalkDiameter = 0.044,
		stalks = 1,
		nodes = 7,
		leafLength = 0.72,
		leafWidth = 0.054,
	}: CaneForm,
	close: boolean,
) {
	within("cane stalk height", stalkHeight, 0.25, 6);
	within("cane stalk diameter", stalkDiameter, 0.012, 0.14);
	within("cane leaf length", leafLength, 0.15, 2);
	within("cane leaf width", leafWidth, 0.012, 0.12);
	counted("stalks in a cane clump", stalks, 1, 5);
	counted("nodes on a cane stalk", nodes, 2, 26);
	const radius = stalkDiameter / 2;
	const sides = close ? 8 : 5;
	const stems: Stalk[] = [];
	const blades: Blade[] = [];
	for (let s = 0; s < stalks; s++) {
		const root = s === 0 ? 0 : stalkDiameter * (1.3 + s * 0.2);
		const rootX = root * Math.cos(s * turn);
		const rootZ = root * Math.sin(s * turn);
		const high = stalkHeight * (1 - 0.075 * s);
		stems.push({
			at: [rootX, high / 2, rootZ],
			high,
			bottom: radius,
			top: radius * 0.74,
			colour: s % 2 ? "#899755" : "#938e52",
			sides,
		});
		const rings = close ? nodes : Math.min(nodes, 4);
		for (let i = 0; i < rings; i++) {
			const fraction = (i + 0.65) / (rings + 0.52);
			const ring = radius * (1.075 - 0.26 * fraction);
			stems.push({
				at: [rootX, fraction * high, rootZ],
				high: Math.min(0.015, high / (rings * 4)),
				bottom: ring,
				top: ring,
				colour: "#b3ab75",
				sides,
			});
		}
		const count = (close ? 7 : 4) - Math.min(s, 2);
		for (let i = 0; i < count; i++) {
			const a = (i + s) * turn;
			const x = Math.cos(a);
			const z = Math.sin(a);
			const emerging = i === count - 1;
			const y = high * (0.43 + (0.54 * i) / (count - 1));
			const length =
				leafLength * (0.72 + (0.28 * i) / (count - 1)) * (1 - 0.065 * s);
			blades.push({
				base: i === 0 ? "#7d7745" : "#5e7539",
				tip: i === 0 ? "#998247" : i % 2 ? "#718b4a" : "#94a655",
				sections: close ? 7 : 3,
				folded: close,
				point: (u, across) => {
					const w = (across * leafWidth * Math.sin(Math.PI * u)) / 2;
					const reach = (emerging ? 0.52 : 0.85) * length * u + radius * 0.7;
					return [
						rootX + x * reach + z * w,
						y +
							length * (1.56 * u - (emerging ? 1.1 : 1.82) * u * u) -
							Math.abs(w) * 0.27,
						rootZ + z * reach - x * w,
					];
				},
			});
		}
	}
	return { blades, stems };
}

function sweetPotato(
	{
		vines = 3,
		vineLength = 0.37,
		leafHeight = 0.14,
		leafLength = 0.13,
		leafWidth = 0.12,
		leavesPerVine = 3,
	}: SweetPotatoForm,
	close: boolean,
): Blade[] {
	counted("sweet potato vines", vines, 1, 8);
	counted("leaves on a sweet potato vine", leavesPerVine, 1, 8);
	within("sweet potato vine length", vineLength, 0.08, 3);
	within("sweet potato leaf height", leafHeight, 0.025, 0.5);
	within("sweet potato leaf length", leafLength, 0.025, 0.34);
	within("sweet potato leaf width", leafWidth, 0.02, 0.32);
	const blades: Blade[] = [];
	for (let i = 0; i < vines; i++) {
		const a = i * turn;
		const x = Math.cos(a);
		const z = Math.sin(a);
		const length = vineLength * (0.79 + (i % 3) * 0.105);
		const stem = (u: number, side = 0): Position => {
			const offset = length * 0.12 * Math.sin(u * 5) + side * 0.003;
			return [
				x * length * u + z * offset,
				leafHeight * 0.2 * Math.sin(Math.PI * u),
				z * length * u - x * offset,
			];
		};
		blades.push({
			point: stem,
			base: "#686d42",
			tip: "#779050",
			sections: close ? 7 : 3,
		});
		const count = close ? leavesPerVine : Math.ceil(leavesPerVine / 2);
		for (let j = 0; j < count; j++) {
			const [px, y, pz] = stem((j + 1) / (count + 0.45));
			const angle = a + (j % 2 ? -1 : 1) * 0.83;
			const dx = Math.cos(angle);
			const dz = Math.sin(angle);
			const petiole = leafHeight * (0.68 + (j % 3) * 0.12);
			const bladeX = px + dx * petiole * 0.36;
			const bladeZ = pz + dz * petiole * 0.36;
			if (close)
				blades.push({
					base: "#6d814c",
					tip: "#809956",
					sections: 1,
					point: (u, side) => [
						px + (bladeX - px) * u + side * dz * 0.0018,
						y + petiole * u,
						pz + (bladeZ - pz) * u - side * dx * 0.0018,
					],
				});
			blades.push({
				base: "#63854c",
				tip: j % 2 ? "#739451" : "#4f7542",
				sections: close ? 8 : 4,
				folded: close,
				point: (u, side) => {
					const lobe = Math.sin(Math.PI * u) ** 0.68;
					const notch = (u - 0.62) / 0.11;
					const cut = 1 - 0.33 * Math.exp(-(notch * notch));
					const across = (side * leafWidth * lobe * cut * (1 - 0.36 * u)) / 2;
					const forward = u * leafLength - Math.abs(across) * (1 - u) * 0.36;
					return [
						bladeX + dx * forward + dz * across,
						y +
							petiole +
							leafLength * (0.27 * Math.sin(Math.PI * u) - 0.19 * u) -
							Math.abs(across) * 0.42,
						bladeZ + dz * forward - dx * across,
					];
				},
			});
		}
	}
	return blades;
}

export function cropPlant(
	plant: Planting,
	close: boolean,
): { blades: Blade[]; stems: Stalk[] } {
	if (plant.kind === "cane") return cane(plant.form ?? {}, close);
	return {
		blades:
			plant.kind === "rice"
				? rice(plant.form ?? {}, close)
				: sweetPotato(plant.form ?? {}, close),
		stems: [],
	};
}
