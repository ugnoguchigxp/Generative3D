/** A Western scene using the shared street, cast, feet, fall poses and arm solver. */
import { Vector2 } from "three";
import { smooth } from "../../src/algorithms/vector";
import type { Hour, Spot } from "../../src/play";
import type { Seen } from "../../src/player/drawn";
import { createGround } from "../../src/stages/grounds";
import { cast } from "../cast";
import { companyOf } from "../company";
import { people } from "../people";
import type { Context, Shot } from "../types";
import { kneeBeat, shoulderBeat, westernBody } from "./body";
import { stageFlash } from "./flash";
import { checkCues, westernMotion, type WesternCues } from "./motion";
import { westernHandProp } from "./prop";

type Role = "gunman" | "opponent";
type Study = {
	duration: number;
	cues: WesternCues;
	roles: Record<Role, Record<string, unknown>>;
	at: Record<Role, Spot>;
	cuts: readonly (Seen & { at: number; name: string })[];
};
const hour: Hour = { time: "evening", weather: "clear" };

export async function western(ctx: Context, study: Study): Promise<Shot> {
	checkCues(study.cues, study.duration);
	const { renderer, seed } = ctx;
	const [model, hire] = await Promise.all([people(), cast()]);
	const dressed = (role: Role) => {
		const base = study.roles[role];
		const wear = base.wear && typeof base.wear === "object" ? base.wear : {};
		return { ...base, wear: { ...wear, waist: "holster" } };
	};
	const gunmanWear = dressed("gunman");
	const opponentWear = dressed("opponent");
	const crew = await companyOf({
		roles: { gunman: gunmanWear, opponent: opponentWear },
		names: {},
		beats: [],
		hire,
		cap: () => undefined,
	});
	const { actor: gunman } = crew.person("gunman");
	const { actor: opponent } = crew.person("opponent");
	const lead = westernBody(hire.actors.built(gunmanWear), gunman.object);
	const rival = westernBody(hire.actors.built(opponentWear), opponent.object);
	const prop = westernHandProp(model, gunmanWear, gunman.object);
	const duel = study.cues.duel;
	const fallAt = duel ? (duel.fall ?? duel.flash) : Infinity;
	const reserve = duel && westernHandProp(model, opponentWear, opponent.object);
	const effect = duel && stageFlash();
	const stage = createGround("frontier-street")(renderer, {
		seed,
		name: "大通り",
	});
	const dispose = () => {
		stage.dispose();
		prop.dispose();
		reserve?.dispose();
		effect?.dispose();
		crew.dispose();
	};
	try {
		const size = renderer.getSize(new Vector2());
		stage.resize(size.x, size.y, renderer.getPixelRatio());
		await stage.prepare(undefined, [hour]);
		await prop.ready;
		stage.actors.add(gunman.object, opponent.object, prop.object);
		if (reserve && effect) {
			await reserve.ready;
			stage.actors.add(reserve.object);
			stage.air.add(effect.smoke, effect.flash, ...effect.dust);
		}

		const pose = (role: Role, time: number) => {
			const at = study.at[role];
			const other = role === "gunman" ? "opponent" : "gunman";
			const [x, z] = study.at[other];
			const eyes = crew.person(other).actor.eyes + stage.groundAt(x, z);
			const down = duel ? time - duel.flash : -1;
			const hurt = role === "opponent" && down >= 0;
			const look: [number, number, number] =
				role === "gunman" && time > fallAt
					? crew.bone("opponent", "head").toArray()
					: [x, eyes, z];
			crew.pose(
				role,
				{
					at,
					yaw: Math.atan2(x - at[0], z - at[1]),
					look,
					feel: hurt ? "pained" : "grave",
					before: "grave",
					react: hurt && duel ? duel.flash - 0.42 : 0,
					ground: ([a, b]) => stage.groundAt(a, b),
				},
				time,
				time,
			);
			if (!duel) return;
			if (role === "opponent") {
				if (hurt && time < fallAt + kneeBeat) rival.reel(down);
				rival.fall(time - fallAt);
				return;
			}
			lead.brace(time, study.cues);
		};
		const flashOrigin =
			duel &&
			(() => {
				pose("gunman", duel.flash);
				return prop.set(westernMotion(duel.flash, study.cues)).light;
			})();
		const contacts =
			duel &&
			(
				[
					[kneeBeat, ["left_knee", "right_knee"]],
					[shoulderBeat, ["left_shoulder", "right_shoulder"]],
				] as const
			).map(([after, names]) => {
				const contactAt = fallAt + after;
				pose("opponent", contactAt);
				const [left, right] = names.map((name) => crew.bone("opponent", name));
				const { x, z } = left!.y < right!.y ? left! : right!;
				return {
					after: contactAt - duel.flash,
					at: [x, stage.groundAt(x, z), z] as const,
				};
			});
		let frame: Record<string, unknown> = {};
		return {
			draw({ time }) {
				const camera =
					study.cuts.findLast(({ at }) => time >= at) ?? study.cuts[0]!;
				pose("opponent", time);
				pose("gunman", time);
				const action = prop.set(westernMotion(time, study.cues));
				if (duel && reserve && effect && flashOrigin && contacts) {
					const reach =
						0.86 * smooth(duel.flash - 0.97, duel.flash - 0.21, time);
					const release = smooth(duel.flash, duel.flash + 0.19, time);
					reserve.set({
						reach,
						release,
						contact: reach * (1 - release),
						lifted: 0,
						stowing: 0,
						align: 0,
						flight: null,
						lettingGo: 0,
						arc: 0,
						show: 0,
						roll: 0,
						rollGrip: 0,
						wrist: 0,
						drawPose: 0,
						accent: 0,
					});
					effect.set(time - duel.flash, action.light, flashOrigin, contacts);
				}
				const { x, y, z } = crew.bone("opponent", "hips");
				frame = {
					cut: camera.name,
					prop: action,
					flash: effect?.flash.visible ?? false,
					opponent: {
						hips: y - stage.groundAt(x, z),
						knee: crew.bone("opponent", "right_knee").y - stage.groundAt(x, z),
						shoulder:
							Math.min(
								crew.bone("opponent", "right_shoulder").y,
								crew.bone("opponent", "left_shoulder").y,
							) - stage.groundAt(x, z),
					},
				};
				const actors = [gunman, opponent].map((who) => ({
					object: who.object,
					bulks: who.bulks(),
					head: who.head(),
				}));
				const props = reserve ? [prop, reserve] : [prop];
				stage.draw(
					camera,
					time,
					hour,
					[...actors, ...props.map(({ object }) => ({ object, bulks: [] }))],
					undefined,
					effect?.flash.visible
						? [{ at: action.light, colour: [0.77, 0.46, 0.23], dark: 0 }]
						: [],
				);
			},
			inspect: () => frame,
			dispose,
		};
	} catch (error) {
		dispose();
		throw error;
	}
}
