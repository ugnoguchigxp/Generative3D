/** Keep the recessed windows of the NYC buildings in the four central blocks. */
import { frame, type Built } from "../house/pieces";
import {
	highOf,
	levelOf,
	meshOf,
	stuffs,
	type Building,
	type Mesh,
} from "../nyc";
import { landmark } from "./landmark";
import { skins } from "../nyc/kinds";
import type { City } from "./index";
import { roofPlant } from "./roof";

const shop = stuffs.indexOf("shop");
const roof = stuffs.indexOf("roof");
const steel = stuffs.indexOf("steel");
const alloy = stuffs.indexOf("aluminium");

/** The flat, distant walls already count windows. Give the real panes the same coordinates,
 * including panes split in two by the NYC sky exposure calculation. */
function detail(mesh: Mesh, b: Building, castIron = false) {
	const { position, normal, uv, extra } = mesh;
	const look = extra.look!.data,
		panes = extra.window!.data;
	const { pier, band, blind } = skins[b.skin];
	const blank = stuffs.indexOf(blind);
	const tiers = b.tiers.map((t) => {
		const pitch = (w: number) => w / Math.max(1, Math.round(w / b.bay));
		return {
			top: levelOf(b, t.to),
			x: pitch(t.x1 - t.x0),
			z: pitch(t.z1 - t.z0),
		};
	});
	const top = highOf(b) + b.crown.high;
	const fansAt = b.crown.kind === "house" ? top : highOf(b);
	const coolers = b.crown.kind === "house" || b.crown.kind === "screen";
	const house = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity };
	for (let i = 0; i < position.length / 3; i++) {
		const k = i * 4;
		const y = position[i * 3 + 1]!;
		const material = look[k]!;
		const up = normal[i * 3 + 1]!;
		if (castIron && material === stuffs.indexOf("brick")) {
			look[k] = stuffs.indexOf("limestone");
			look[k + 1] = 1.08;
		}
		// Positive widths denote windows. Negative ones mark the other surfaces
		// that need local coordinates: party walls, fan caps and metal housings.
		if (material === blank && !up && !panes[k + 1]) {
			const nx = normal[i * 3]!,
				nz = normal[i * 3 + 2]!;
			const side = nx ? (nx > 0 ? "right" : "left") : nz > 0 ? "front" : "back";
			const distance = nx
				? b.width / 2 - nx * position[i * 3]!
				: b.depth / 2 - nz * position[i * 3 + 2]!;
			if (!b.streets[side] && distance < 0.05) {
				panes[k + 1] = -1;
				panes[k + 2] = b.ground;
				panes[k + 3] = b.storey;
			}
		}
		if (
			coolers &&
			material === alloy &&
			Math.abs(look[k + 1]! - 0.85) < 0.001 &&
			!up
		) {
			panes[k + 1] = -3;
			panes[k + 2] = fansAt;
		}
		if (
			coolers &&
			material === steel &&
			up > 0.99 &&
			Math.abs(y - fansAt - 2.8) < 0.001
		) {
			// Each circular cap is a contiguous polygon in the NYC mesh.
			const start = i;
			let x = 0,
				z = 0;
			while (look[i * 4] === steel && normal[i * 3 + 1]! > 0.99) {
				x += position[i * 3]!;
				z += position[i * 3 + 2]!;
				i++;
			}
			for (let j = start; j < i; j++) {
				panes[j * 4 + 1] = -2;
				uv![j * 2] = position[j * 3]! - x / (i - start);
				uv![j * 2 + 1] = position[j * 3 + 2]! - z / (i - start);
			}
			i--;
			continue;
		}
		if (material < shop) {
			const tier = tiers.find((t) => t.top > y)!;
			const pitch = Math.abs(normal[i * 3]!) > 0.5 ? tier.z : tier.x;
			uv![i * 2] = uv![i * 2]! / pitch;
			uv![i * 2 + 1] = 1 + (y - b.ground) / b.storey;
			panes[k] = material;
			panes[k + 1] = 1 - pier[0] / pitch;
			panes[k + 2] = band[1] / b.storey;
			panes[k + 3] = 1 - band[0] / b.storey;
		}
		// The plant room can be off centre. Find its actual coping before routing ducts.
		if (b.crown.kind === "house" && Math.abs(y - top) < 0.001 && up > 0.99) {
			const x = position[i * 3]!,
				z = position[i * 3 + 2]!;
			house.x0 = Math.min(house.x0, x);
			house.z0 = Math.min(house.z0, z);
			house.x1 = Math.max(house.x1, x);
			house.z1 = Math.max(house.z1, z);
			look[k] = roof;
		}
	}
	return house;
}

export function cityBlocks(city: City, out: Built) {
	const sites: City["lots"] = [
		...city.lots,
		...city.shops.slice(3).map((it) => ({ ...it, near: true })),
	];
	return sites.map(({ building: b, x, z, quarter, near, castIron, tower }) => {
		if (tower) return { mesh: landmark(b, tower), x, z, quarter, near };
		const mesh = meshOf(b, near ? "near" : "far");
		const house = detail(mesh, b, castIron);
		if (near && Number.isFinite(house.x0))
			roofPlant(
				out,
				frame([x, highOf(b), z], (quarter * Math.PI) / 2),
				b,
				house,
			);
		return { mesh, x, z, quarter, near };
	});
}
