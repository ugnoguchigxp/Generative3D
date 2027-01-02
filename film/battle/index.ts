/** Film component. The score owns casting, blocking, cuts and the independently timed attacks. */
import * as T from "three";
import { smooth } from "../../src/algorithms/vector";
import { volley } from "./volley";
import { createPlainRoad } from "../../src/stages/sand-road";
import type { Hour } from "../../src/play";
import { cast } from "../cast";
import { people } from "../people";
import type { Context, Shot } from "../types";
import { fighter, site, bashGap } from "./fighter";
import { missile, release } from "./armour";
import {
	arrowAt,
	drill,
	impact,
	validateBattle,
	type Field,
	type Score,
	type Point,
} from "./drill";
import { dust } from "./dust";
import { melee } from "./melee";
import { line } from "./line";

export { board, missile } from "./armour";
export { arrowAt } from "./drill";

const v = (p: Point) => new T.Vector3(...p);
const front = new T.Vector3(0, 0, 1);
type Roles = Record<string, Record<string, unknown>>;
export async function battle(
	ctx: Context,
	score: Score,
	roles: Roles,
	hour: Hour = { time: "morning", weather: "clear" },
): Promise<Shot> {
	validateBattle(score, roles);
	const { renderer, seed } = ctx;
	const stage = createPlainRoad(renderer, { seed, name: "plain-road" });
	const size = renderer.getSize(new T.Vector2());
	stage.resize(size.x, size.y, renderer.getPixelRatio());
	await stage.prepare(undefined, [hour]);
	const make = await cast(),
		model = await people();
	async function company(field: Field, until: number) {
		const root = new T.Group();
		const troop = line(
			model,
			field.formations,
			seed + Math.floor(field.start * 13),
			field.duels,
		);
		if (troop) root.add(troop.object);
		const fights = melee(
			model,
			field.duels ?? [],
			seed + 523,
			troop,
			field.flank,
			{ make, roles },
		);
		if (fights) root.add(fights.root);
		const all = await Promise.all(
			field.orders.map(async (o) => {
				const body = await fighter(make, roles[o.role]!, o);
				root.add(body.root);
				body.prepareFall(field);
				return { o, body };
			}),
		);
		const players = new Map(all.map((p) => [p.o.role, p]));
		const player = (role: string) => players.get(role)!;
		const pins = new Map(
			field.attacks
				.filter((a) => a.how !== "bash" && a.how !== "pursue")
				.map((a) => [a, site(player(a.to).body.shield!, a.mark)]),
		);
		// Bake only release and impact poses. In flight there is no mutable simulation to warm up on seek.
		const tips = new Map<Field["cuts"][number], T.Vector3>();
		const arrows = field.attacks
			.filter((a) => a.how === "loose")
			.map((a) => {
				const shooter = player(a.by),
					target = player(a.to);
				const struck = target.body.shield!;
				const pin = pins.get(a)!;
				const time = impact(a);
				target.body.pose(time, drill(field, target.o, time));
				const to = struck.localToWorld(pin.clone());
				shooter.body.pose(a.at, drill(field, shooter.o, a.at), to);
				const from = shooter.body.muzzle.clone();
				const inverse = struck.getWorldQuaternion(new T.Quaternion()).invert();
				const dart = missile();
				root.add(dart);
				for (const cut of field.cuts)
					if (cut.arrow === a.by && a.at <= cut.at && cut.at < time)
						tips.set(cut, dart.position);
				return (t: number) => {
					// At release the nocked arrow is still visible. Start the flight
					// mesh only once it has moved clear of the bow.
					dart.visible = t > a.at;
					if (t < a.at) return;
					const { point, axis } = arrowAt(from, to, t - a.at, a.flight!);
					if (t >= time) {
						point.copy(struck.localToWorld(pin.clone()));
						axis
							.applyQuaternion(inverse)
							.applyQuaternion(struck.getWorldQuaternion(new T.Quaternion()));
						const dt = t - time;
						axis.y += 0.055 * Math.sin(dt * 73) * Math.exp(-dt * 7);
						axis.normalize();
					}
					dart.position.copy(point);
					dart.quaternion.setFromUnitVectors(front, axis);
				};
			});
		const files = field.rain
			? await volley(
					model,
					field.rain,
					seed + 915,
					troop!,
					field.formations[field.rain.into]!,
				)
			: undefined;
		if (files) root.add(files.root);
		const trail = dust(
			field,
			until - field.start,
			(role) => player(role).body.mountHeight!,
			seed,
		);
		if (trail) stage.air.add(trail.object);
		stage.actors.add(root);
		root.visible = false;
		const standing = { object: root, bulks: [] };
		return {
			root,
			trail,
			standing,
			draw(t: number) {
				trail?.draw(t);
				troop?.draw(t);
				fights?.draw(t);
				files?.draw(t);
				const ready = all.map(({ o, body }) => {
					const state = drill(field, o, t);
					body.pose(t, state);
					return { o, body, state };
				});
				const errors: Record<string, number> = {};
				for (const { o, body, state } of ready) {
					const a = state.attack;
					const enemy = a && player(a.to);
					const target =
						a && enemy
							? a.how === "pursue"
								? enemy.body.back()
								: enemy.body.shield!.localToWorld(pins.get(a)!.clone())
							: undefined;
					body.strike(state, target);
					if (target && Math.abs(state.d) < 0.001)
						errors[o.role] = body.muzzle.distanceTo(target);
					if (state.bash > 0.9999) {
						const a = field.attacks.find(
							(e) =>
								e.how === "bash" &&
								e.by === o.role &&
								Math.abs(t - e.at) < 0.02,
						)!;
						const enemy = player(a.to);
						errors[o.role] = bashGap(body.shield!, enemy.body.shield!);
					}
				}
				for (const fly of arrows) fly(t);
				const n = field.cuts.findLastIndex((c) => t >= c.at),
					c = field.cuts[n]!;
				const progress = smooth(
					c.travel?.[0] ?? c.at,
					c.travel?.[1] ?? field.cuts[n + 1]?.at ?? until - field.start,
					t,
				);
				const follow = c.arrow
					? tips.get(c)!
					: c.follow
						? player(c.follow).body.focus
						: new T.Vector3();
				const eye = v(c.eye)
					.lerp(v(c.end ?? c.eye), progress)
					.add(follow);
				const to = v(c.to)
					.lerp(v(c.aim ?? c.to), progress)
					.add(follow);
				for (const hit of field.attacks) {
					const dt = t - impact(hit);
					if (dt < 0 || dt > 0.39) continue;
					const shake =
						(hit.how === "loose" ? 0.021 : 0.056) * Math.exp(-dt * 9);
					to.y += shake * Math.sin(55 * dt);
					to.x += shake * Math.sin(72 * dt);
				}
				const view = {
					eye: eye.toArray(),
					to: to.toArray(),
					fov: c.fov,
					near: 0.07,
				};
				return {
					view,
					info: {
						name: field.name,
						cut: c.note,
						localTime: t,
						errors,
						actors: all.length,
						extras: field.formations.reduce(
							(sum, f) => sum + f.count,
							(field.rain?.count ?? 0) + (fights?.players.length ?? 0),
						),
						arrows: arrows.length + (field.rain?.count ?? 0),
					},
				};
			},
			dispose() {
				for (const { body } of all) body.dispose();
				troop?.object.removeFromParent();
				troop?.dispose();
				fights?.dispose();
				files?.dispose();
				trail?.dispose();
				release(root);
			},
		};
	}
	const companies: Awaited<ReturnType<typeof company>>[] = [];
	for (const [i, f] of score.fields.entries())
		companies.push(
			await company(f, score.fields[i + 1]?.start ?? score.duration),
		);
	let info: Record<string, unknown> = {};
	return {
		draw({ time }) {
			const index = score.fields.findLastIndex((f) => time >= f.start);
			for (const [i, c] of companies.entries()) {
				c.root.visible = i === index;
				if (c.trail) c.trail.object.visible = c.root.visible;
			}
			const current = companies[index]!;
			const shot = current.draw(time - score.fields[index]!.start);
			info = shot.info;
			const now = renderer.getSize(new T.Vector2());
			if (!now.equals(size)) {
				size.copy(now);
				stage.resize(now.x, now.y, renderer.getPixelRatio());
			}
			stage.draw(shot.view, time, hour, [current.standing]);
		},
		inspect: () => info,
		dispose() {
			for (const c of companies) c.dispose();
			stage.dispose();
		},
	};
}
