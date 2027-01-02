/** Every world and role that may be asked for by name: "gaslight.inventor", or "gaslight" for anybody of that time. */
import type { Outfit } from "./outfit";
import { ancient } from "./worlds/ancient";
import { asgard } from "./worlds/asgard";
import { baroque } from "./worlds/baroque";
import { future } from "./worlds/future";
import { gaslight } from "./worlds/gaslight";
import { greekMyth } from "./worlds/greek-myth";
import { impressionism } from "./worlds/impressionism";
import { japanPeriods } from "./worlds/japan-periods";
import { jidaigeki } from "./worlds/jidaigeki";
import { lands } from "./worlds/lands";
import { medieval } from "./worlds/medieval";
import { midcentury } from "./worlds/midcentury";
import { norse } from "./worlds/norse";
import { occasion } from "./worlds/occasion";
import { oldJapan } from "./worlds/old-japan";
import { renaissance } from "./worlds/renaissance";
import { players } from "./worlds/sport";
import { stage } from "./worlds/stage";
import { taisho } from "./worlds/taisho";
import { threeKingdoms } from "./worlds/three-kingdoms";
import { today } from "./worlds/today";
import { work } from "./worlds/work";
import { western } from "./worlds/western";
import type { Role, World } from "./worlds/world";

export const worlds: World[] = [
	today,
	work,
	occasion,
	oldJapan,
	taisho,
	ancient,
	medieval,
	gaslight,
	midcentury,
	lands,
	future,
	stage,
	norse,
	western,
	players,
	threeKingdoms,
	renaissance,
	baroque,
	impressionism,
	japanPeriods,
	greekMyth,
	jidaigeki,
	asgard,
];
/** Every costume by its name, and every world by its own. */
export const costumes: { name: string; label: string }[] = worlds.flatMap(
	({ name, label, roles }) => [
		{ name, label },
		...roles.map((role) => ({
			name: `${name}.${role.name}`,
			label: role.label,
		})),
	],
);

const slots = ["top", "over", "bottom"] as const;
export const wears = (role: Role, name: string) =>
	[role.women, role.men].some((set) =>
		slots.some((slot) =>
			(slot === "over" ? set?.over?.[1] : set?.[slot])?.includes(name),
		),
	);
export interface Belonging {
	world: World;
	roles: readonly Role[];
}
/**
 * Where somebody belongs: by the costume asked for, or else by what they were given to wear that is
 * worn in one world only. Everybody else is of today.
 */
export function belonging(
	costume: string | undefined,
	wear: Partial<Outfit> = {},
): Belonging {
	const [place, part] = (costume ?? "").split(".");
	const named = worlds.find(({ name }) => name === place);
	if (named) {
		const role = named.roles.find(({ name }) => name === part);
		return { world: named, roles: role ? [role] : named.roles };
	}
	for (const world of worlds)
		// (What goes with one garment of old Japan is told by ./folk.ts.)
		for (const slot of world === oldJapan ? [] : slots) {
			const name = wear[slot];
			if (!name || !world.garments?.[slot]?.some((it) => it.name === name))
				continue;
			const some = world.roles.filter((role) => wears(role, name));
			return { world, roles: some.length ? some : world.roles };
		}
	return { world: today, roles: today.roles };
}
/** Whom a costume is for, when that is not everybody. */
export function wearersOf({ roles }: Belonging) {
	const [only] = roles;
	if (roles.length !== 1 || !only) return {};
	const { women, men, ages } = only;
	return { ages, sex: women && men ? undefined : men ? 1 : -1 };
}
