/**
 * Tests parametric accessories (glasses, sunglasses, ring, bracelet, pendant) fitted to
 * diverse bodies via wardrobe() and validated through theater check/timetables/sceneAt.
 */
import { expect, test } from "bun:test";
import { Mesh, Vector3 } from "three";
import { settled } from "../src/people/asked";
import { dresser } from "../src/people/dress";
import { moved } from "../src/people/rig";
import { understood } from "../src/people/understood";
import { bracelets } from "../src/people/worn-wrist";
import { spectacles } from "../src/people/worn-eyes";
import { rings } from "../src/people/worn-finger";
import { collars } from "../src/people/worn-neck";
import { wardrobe } from "../src/acting/wearing";
import { made } from "../scripts/play/made";
import { registered } from "../scripts/play/registered";
import { check, sceneAt, timetables } from "../src/play";
import { drawnBy } from "../src/props/made-drawn";
import { body as fixtureBody } from "./play.fixture";
import { model } from "./people.fixture";

const d = dresser(model);
const archetypes = [
	{
		label: "slim-woman-tee",
		asked: {
			seed: 4,
			sex: -0.8,
			age: 28,
			wear: { top: "tee", over: "none", bottom: "straight", slung: "none" },
		},
	},
	{
		label: "avg-man-blazer",
		asked: {
			seed: 3,
			sex: 1,
			age: 40,
			wear: { top: "shirt", over: "blazer", bottom: "straight", slung: "none" },
		},
	},
	{
		label: "heavy-man-shirt",
		asked: {
			seed: 9,
			sex: 1,
			age: 46,
			body: { weight: 1.8 },
			wear: { top: "shirt", over: "none", bottom: "straight", slung: "none" },
		},
	},
] as const;

const propNames = [
	"glasses",
	"sunglasses",
	"ring",
	"bracelet",
	"pendant",
] as const;

function verticesOf(prop: {
	object: { traverse: (fn: (o: unknown) => void) => void };
}) {
	const out: Vector3[] = [];
	prop.object.traverse((it) => {
		if (!(it instanceof Mesh)) return;
		it.updateMatrixWorld(true);
		const pos = it.geometry.getAttribute("position");
		for (let i = 0; i < pos.count; i++) {
			out.push(
				new Vector3(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(
					it.matrixWorld,
				),
			);
		}
	});
	return out;
}

function checkLaid(laid: {
	at: Float32Array;
	of: Uint8Array;
	hold: Uint8Array;
}) {
	expect(laid.at.length).toBeGreaterThan(0);
	for (let i = 0; i < laid.at.length; i++)
		expect(Number.isFinite(laid.at[i]!)).toBe(true);
	for (let v = 0; v < laid.hold.length; v += 4) {
		const sum =
			laid.hold[v]! + laid.hold[v + 1]! + laid.hold[v + 2]! + laid.hold[v + 3]!;
		expect(sum).toBe(255);
	}
}

test("all 5 parametric accessories fit diverse bodies cleanly with valid weights and clearance", () => {
	const fitEyes = spectacles(model, d.rig);
	const fitRing = rings(model, d.rig);
	const fitWrist = bracelets(model, d.rig);
	const fitNeck = collars(model, d.rig);
	const wardrobes = wardrobe(model, d.rig);

	for (const { label, asked } of archetypes) {
		const dr = d.dress(settled(understood(asked)));
		const w = wardrobes(dr);
		const props = propNames.map((name) => drawnBy(made[name]!.make)());
		w.fits(props);

		const irisL = new Vector3().fromArray(dr.made.at, model.marks.iris_l! * 3);
		const irisR = new Vector3().fromArray(dr.made.at, model.marks.iris_r! * 3);
		const ringJ = new Vector3().fromArray(
			dr.made.joints,
			d.rig.names.indexOf("left_hand_ring_1") * 3,
		);
		const handJ = new Vector3().fromArray(
			dr.made.joints,
			d.rig.names.indexOf("left_hand") * 3,
		);
		const elbowJ = new Vector3().fromArray(
			dr.made.joints,
			d.rig.names.indexOf("left_elbow") * 3,
		);
		const wristAxis = elbowJ.clone().sub(handJ).normalize();
		const neckJ = new Vector3().fromArray(
			dr.made.joints,
			d.rig.names.indexOf("neck") * 3,
		);

		for (const [idx, name] of propNames.entries()) {
			const drawn = props[idx]!;
			const raw = verticesOf(drawn);
			const flat = new Float32Array(raw.length * 3);
			raw.forEach((p, i) => p.toArray(flat, i * 3));

			if (name === "glasses" || name === "sunglasses") {
				const laid = fitEyes(dr, flat, [flat]);
				checkLaid(laid);
				let maxZ = -Infinity;
				let minX = Infinity;
				let maxX = -Infinity;
				for (let i = 0; i < laid.at.length; i += 3) {
					maxZ = Math.max(maxZ, laid.at[i + 2]!);
					minX = Math.min(minX, laid.at[i]!);
					maxX = Math.max(maxX, laid.at[i]!);
				}
				expect([label, name, maxZ > Math.max(irisL.z, irisR.z)]).toEqual([
					label,
					name,
					true,
				]);
				// As near the eyes as a face lets them, or whoever is seen aslant has one lens beside their cheek; and no rim is in the brow.
				const face: Vector3[] = [];
				for (let v = 0; v < model.head; v++) {
					const p = new Vector3().fromArray(dr.made.at, v * 3);
					if (p.z > irisL.z - 0.02) face.push(p);
				}
				let [lens, sunk] = [-Infinity, 0];
				for (let i = 0; i < laid.at.length; i += 3) {
					const p = new Vector3().fromArray(laid.at, i);
					if (p.distanceTo(irisL) < 0.05 && Math.abs(p.x - irisL.x) < 0.008)
						lens = Math.max(lens, p.z - irisL.z);
					// (The pads of the bar lie on the nose.)
					if (p.z < irisL.z || Math.abs(p.x - (irisL.x + irisR.x) / 2) < 0.02)
						continue;
					for (const it of face)
						if (Math.hypot(it.x - p.x, it.y - p.y) < 0.002)
							sunk = Math.max(sunk, it.z - p.z);
				}
				expect([label, name, lens < 0.032, lens]).toEqual([
					label,
					name,
					true,
					lens,
				]);
				expect([label, name, sunk < 0.001, sunk]).toEqual([
					label,
					name,
					true,
					sunk,
				]);
				expect([
					label,
					name,
					minX < irisR.x - 0.015 && maxX > irisL.x + 0.015,
				]).toEqual([label, name, true]);
			} else if (name === "ring") {
				const laid = fitRing(dr, flat, [flat]);
				checkLaid(laid);
				let avgDist = 0;
				const count = laid.at.length / 3;
				for (let i = 0; i < laid.at.length; i += 3) {
					avgDist += Math.hypot(
						laid.at[i]! - ringJ.x,
						laid.at[i + 1]! - ringJ.y,
						laid.at[i + 2]! - ringJ.z,
					);
				}
				avgDist /= count;
				expect([label, name, avgDist > 0.004 && avgDist < 0.045]).toEqual([
					label,
					name,
					true,
				]);
			} else if (name === "bracelet") {
				const laid = fitWrist(dr, flat, [flat]);
				checkLaid(laid);
				let minR = Infinity;
				const rel = new Vector3();
				for (let i = 0; i < laid.at.length; i += 3) {
					rel.set(laid.at[i]!, laid.at[i + 1]!, laid.at[i + 2]!).sub(handJ);
					const s = rel.dot(wristAxis);
					minR = Math.min(minR, rel.addScaledVector(wristAxis, -s).length());
				}
				expect([label, name, minR > 0.018 && minR < 0.075]).toEqual([
					label,
					name,
					true,
				]);
			} else {
				const laid = fitNeck(dr, flat, [flat]);
				checkLaid(laid);
				let avgY = 0;
				const count = laid.at.length / 3;
				for (let i = 1; i < laid.at.length; i += 3) avgY += laid.at[i]!;
				avgY /= count;
				expect([
					label,
					name,
					avgY > neckJ.y - 0.16 && avgY < neckJ.y + 0.08,
				]).toEqual([label, name, true]);
			}
		}

		// Verify worn glasses do not cast shadows onto the eyes.
		const wornGlassesObj = w.object.children[0]!;
		let anyShadow = false;
		wornGlassesObj.traverse((it) => {
			if (it instanceof Mesh && it.castShadow) anyShadow = true;
		});
		expect([label, anyShadow]).toEqual([label, false]);

		w.dispose();
		for (const p of props) p.dispose();
	}
	void moved;
}, 60_000);

test("theater check, timetables, and sceneAt accept put-on and take-off for all 5 accessories", () => {
	const raw = {
		format: 2,
		title: "Accessories Test",
		seed: 1,
		cast: [
			{
				id: "hero",
				name: "Hero",
				person: {
					seed: 3,
					wear: { top: "shirt", over: "blazer", bottom: "straight" },
				},
			},
		],
		props: propNames.map((name) => ({ id: name, name, prop: name })),
		scenes: propNames.map((name) => ({
			id: `s-${name}`,
			title: "",
			stage: "river-bank",
			time: "day",
			begins: {
				at: {
					hero: "bank",
					[name]: "bank",
				},
			},
			beats: [
				{
					id: `on-${name}`,
					events: [
						{ id: `pick-${name}`, do: "pickUp", who: "hero", what: name },
					],
				},
				{
					id: `wear-${name}`,
					events: [
						{
							id: `put-${name}`,
							do: "use",
							who: "hero",
							what: name,
							how: "put-on",
						},
					],
				},
				{
					id: `off-${name}`,
					events: [
						{
							id: `take-${name}`,
							do: "use",
							who: "hero",
							what: name,
							how: "take-off",
						},
					],
				},
				{
					id: `drop-${name}`,
					events: [
						{ id: `putdown-${name}`, do: "putDown", who: "hero", what: name },
					],
				},
			],
		})),
	};

	const judged = check(raw, registered);
	expect(judged.faults).toEqual([]);
	if (!judged.work) throw new Error("expected valid work");
	const tables = timetables(judged, registered, {
		bodies: { hero: fixtureBody },
	});
	expect(tables.length).toBe(propNames.length);
	const wornSeen = new Set<string>();
	for (const table of tables) {
		for (let t = table.from; t < table.to; t += 0.25) {
			const hero = sceneAt(table, t).people.get("hero")!;
			for (const item of hero.wears ?? []) wornSeen.add(item.what);
		}
	}
	expect([...wornSeen].sort()).toEqual([...propNames].sort());
});
