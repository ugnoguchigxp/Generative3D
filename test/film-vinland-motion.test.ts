import { expect, test } from "bun:test";
import { SkinnedMesh, Vector3 } from "three";
import { performer, contactError } from "./riding.fixture";
import roles from "../works/vinland/cast.json";
import { readPart } from "../scripts/film/json/source";
import type { Mount, Rigging } from "../scripts/film/vinland/parts";

const { drip } = await readPart<Rigging>("works/vinland/rigging.json");
const { gallop } = await readPart<Mount>("works/vinland/mount.json");

test("綱に次の一滴がたまり、朝日が差してから離れて落ちる", () => {
	const morning = drip(3.45);
	expect(drip(0).night).toBe(0);
	expect(drip(1.5).night).toBe(1);
	expect(drip(1.5).dawn).toBe(0);
	expect(drip(1.5).size).toBeLessThan(morning.size * 0.4);
	expect(morning.dawn).toBe(1);
	expect(morning.held).toBeTrue();
	expect(morning.fall).toBe(0);
	expect(drip(3.75).stretch).toBeGreaterThan(0.94);
	expect(drip(3.83).held).toBeFalse();
	expect(drip(3.83).stretch).toBeLessThan(0.01);
	expect(drip(3.92).fall).toBeGreaterThan(0.09);
	expect(drip(3.45)).toEqual(morning);
});

test("エイリークの馬の四つの蹄が地面を蹴り、接地中は道を滑らず、左前脚は石を踏む", async () => {
	const eirik = await performer(roles.eirik);
	const horse = gallop(eirik);
	try {
		const mesh = horse.body.children.find((m) => m instanceof SkinnedMesh);
		if (!(mesh instanceof SkinnedMesh)) throw Error("馬のメッシュがない");
		const skin = mesh.geometry.getAttribute("skinIndex");
		const hooves = ["hoofL", "hoofR", "heelL", "heelR"].map((name) => {
			const bone = mesh.skeleton.getBoneByName(name);
			if (!bone) throw Error(`馬の蹄の骨がない ${name}`);
			const index = mesh.skeleton.bones.indexOf(bone);
			const tips: number[] = [];
			for (let i = 0; i < skin.count; i++)
				if (skin.getX(i) === index) tips.push(i);
			expect(tips.length).toBeGreaterThan(5);
			return { bone, tips, contacts: 0, lift: 0, slip: 0, last: NaN };
		});
		const point = new Vector3();
		const last = horse.ride(4.9);
		let suspended = 0;
		for (let k = 0; k < 120; k++) {
			horse.ride(k / 24);
			expect(
				contactError({ object: horse.scene, links: horse.links }, eirik),
			).toBeLessThan(0.0001);
			let flying = true;
			for (const h of hooves) {
				let bottom = Infinity;
				for (const tip of h.tips)
					bottom = Math.min(
						bottom,
						mesh.getVertexPosition(tip, point).applyMatrix4(mesh.matrixWorld).y,
					);
				expect(bottom).toBeGreaterThan(-0.001);
				h.lift = Math.max(h.lift, bottom);
				if (bottom < 0.001) {
					flying = false;
					const x = h.bone.getWorldPosition(point).x;
					if (Number.isFinite(h.last))
						h.slip = Math.max(h.slip, Math.abs(x - h.last));
					else h.contacts++;
					h.last = x;
				} else h.last = NaN;
			}
			if (flying) suspended++;
		}
		expect(suspended).toBeGreaterThan(20);
		for (const h of hooves) {
			expect(h.contacts).toBeGreaterThanOrEqual(3);
			expect(h.lift).toBeGreaterThan(0.18);
			expect(h.slip).toBeLessThan(0.0004);
		}
		for (const t of [5.96, 6.5, 7.2]) {
			horse.ride(t);
			expect(
				contactError({ object: horse.scene, links: horse.links }, eirik),
			).toBeLessThan(0.0001);
			const p = hooves[0]!.bone.getWorldPosition(point);
			expect(Math.abs(p.x - 10.6)).toBeLessThan(0.03);
			expect(Math.abs(p.z + 0.13)).toBeLessThan(0.01);
			expect(Math.abs(p.y - 0.19)).toBeLessThan(0.012);
		}
		expect(horse.ride(4.9)).toEqual(last);
	} finally {
		horse.dispose();
		eirik.actor.dispose();
	}
}, 15000);
