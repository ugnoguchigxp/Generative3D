/** Glass for close shots. Profiles below are in mm at the nominal capacity. */
import { within } from "../../algorithms/limits";
import {
	bent,
	meshOf,
	rounds,
	solid,
	spun,
	type Flat,
	type Row,
} from "../../algorithms/solid";
import { capacity } from "../../algorithms/solid/capacity";
import { gently, smooth } from "../../algorithms/vector";

import { understood, type Asked } from "../../algorithms/values";
import { tubeSection, tubeValues } from "./test-tube";

// At 128 sides the area lost to the polygon is below 0.041%, even at the wide foot.
export const glassSides = 128;
type FlatBottom = "beaker" | "flask" | "bottle" | "vial";
export type GlassKind = FlatBottom | "testTube";
export type TubeSize = Partial<Asked<typeof tubeValues>>;
export const nominalMl = (kind: GlassKind) =>
	kind === "testTube" ? 20 : kind === "vial" ? 50 : 250;
type Point = readonly [radius: number, height: number, round?: number];
type Vessel = {
	radius: number;
	base: number;
	outside: Point[];
	inside: Point[];
	plug?: number;
};

function bottle(vial: boolean): Vessel {
	const [radius, shoulder, neck, opening, high] = vial
		? [22.5, 46, 58, 9, 75]
		: [32.5, 96, 111, 17, 132];
	const wall = vial ? 1.7 : 2.3;
	const band = opening + wall;
	return {
		radius,
		base: vial ? 3.2 : 4.5,
		outside: [
			[radius, shoulder, 9],
			[band, neck, 6],
			[band, high - 9, 1],
			[band + 2.7, high - 8, 1.2],
			[band + 2.7, high, 1.5],
			[opening, high, 1.2],
		],
		inside: [
			[radius - wall, shoulder - 1.1, 7],
			[opening, neck - 1, 8],
			[opening, high - 3],
		],
		plug: opening,
	};
}

function design(kind: FlatBottom): Vessel {
	switch (kind) {
		case "beaker":
			return {
				radius: 34.5,
				base: 3.2,
				outside: [
					[34.5, 81],
					[34.5, 85],
					[34.5, 89, 4],
					[35.5, 91.8, 1],
					[37, 92.5, 1.3],
					[37, 95, 1.2],
					[34.7, 95, 1.1],
				],
				inside: [
					[32.7, 81],
					[32.7, 85],
					[32.7, 89, 5],
					[34, 93],
				],
			};
		case "flask":
			return {
				radius: 44,
				base: 3.8,
				outside: [
					[44, 13, 9],
					[15, 102, 16],
					[15, 137, 3],
					[17.3, 139, 1.7],
					[17.3, 142, 1.5],
					[13.1, 142, 1.5],
				],
				inside: [
					[41.8, 12.6, 7],
					[13.1, 101.5, 17],
					[13.1, 138],
				],
			};
		case "vial":
		case "bottle":
			return bottle(kind === "vial");
	}
}

/** A closed glass wall. Only a circle touches the bench, never a coplanar disk. */
function flatBottom(kind: FlatBottom, capacityMl: number) {
	const mm = 0.001 * Math.cbrt(capacityMl / nominalMl(kind));
	const { radius, base, outside, inside, plug } = design(kind);
	const scale = ([r, y, x, n]: Row): Row => [r * mm, y * mm, x, n];
	const heel = radius * 0.14;
	const out = rounds(
		[[0, 0], [radius, 0, heel], ...outside, inside.at(-1)!],
		6,
	).slice(1);
	// Ease the underside into the foot with horizontal tangents at both ends.
	const foot = out[0]![0];
	const lower: Row[] = [[0, 1, 0, -1]];
	for (let i = 0; i < 8; i++) {
		const t = i / 8;
		const slope = (-6 * t * (1 - t)) / (foot * 0.42);
		lower.push([foot * (0.58 + 0.42 * t), 1 - gently(t), slope, -1]);
	}
	const wall = rounds(
		[[0, base], [inside[0]![0], base, heel * 0.72], ...inside],
		6,
	);
	const inner = wall.slice(1).map(scale);
	const profile = [
		...lower,
		...out,
		...wall
			.slice(0, -1)
			.reverse()
			.map(([r, y, x, n]): Row => [r, y, -x, -n]),
	];
	const high = outside.at(-1)![1];
	function cork(radius: number) {
		const part = solid();
		spun(
			part,
			rounds(
				[
					[0, high - 11],
					[radius - 0.85, high - 11, 0.7],
					[radius - 0.04, high, 0.4],
					[radius + 1.2, high + 1.6, 1],
					[radius + 1.7, high + 12, 1.1],
					[0, high + 12],
				],
				4,
			).map(scale),
			64,
		);
		return meshOf(part);
	}

	return {
		profile: profile.map(scale),
		inner,
		mm,
		radius: radius * mm,
		height: high * mm,
		flowBase: inside[0]![1] * mm,
		cork: plug ? cork(plug) : undefined,
		cap: undefined,
	};
}

function roundBottom({ diameter, high, wall, rim, cap }: TubeSize, ml: number) {
	const size = understood(tubeValues, { diameter, high, wall, rim, cap });
	const { profile, inner, high: lip, cap: lid } = tubeSection(size, 24);
	// An explicit dimension fixes the size. With only a capacity, scale like the other vessels.
	const k =
		diameter === undefined && high === undefined && wall === undefined
			? Math.cbrt(ml / nominalMl("testTube"))
			: 1;
	const scale = ([r, y, n, m]: Row): Row => [r * k, y * k, n, m];
	const radius = (size.diameter * k) / 2;
	if (lid && k !== 1)
		for (let i = 0; i < lid.position.length; i++)
			lid.position[i] = lid.position[i]! * k;
	return {
		profile: profile.map(scale),
		inner: inner.map(scale),
		mm: k * 0.001,
		radius,
		height: lip * k,
		flowBase: radius,
		cork: undefined,
		cap: lid,
	};
}

export function glassShape({
	kind,
	capacityMl: requested,
	...size
}: TubeSize & { kind: GlassKind; capacityMl?: number }) {
	const nominal = requested ?? nominalMl(kind);
	within("nominal capacity in mL", nominal, 1, 10000);
	if (
		kind !== "testTube" &&
		Object.values(size).some((value) => value !== undefined)
	)
		throw new RangeError(
			"diameter, high, wall, rim and cap are for a test tube",
		);
	const { profile, inner, mm, radius, height, flowBase, cork, cap } =
		kind === "testTube"
			? roundBottom(size, nominal)
			: flatBottom(kind, nominal);
	const cavity = inner.map(([r, y]): Flat => [r, y]);
	const measure = capacity(cavity);
	const capacityMl =
		kind === "testTube" && requested === undefined
			? Math.floor(measure.fullMl * 0.91)
			: nominal;
	within("last graduation in mL", capacityMl, 1, measure.fullMl);
	const glass = solid();
	spun(glass, profile, glassSides);
	const outsideCount =
		profile.findIndex(([, y]) => y >= height - 1e-6 * mm) + 1;
	if (kind === "beaker") {
		bent(glass, ([x, y, z]) => {
			if (x >= 0 || y <= 81 * mm) return [x, y, z];
			const amount =
				smooth(81, 95, y / mm) * smooth(0.88, 1, -x / Math.hypot(x, z));
			return [x - 8 * mm * amount, y - 1.2 * mm * amount, z];
		});
	}
	const marks = Array.from({ length: 10 }, (_, i) => {
		const ml = ((i + 1) * capacityMl) / 10;
		return { ml, y: measure.heightAt(ml), major: i % 2 === 1 };
	});
	return {
		kind,
		capacityMl,
		mm,
		measure,
		inner,
		marks,
		radius,
		height,
		flowBase,
		outerVertices: outsideCount * glassSides,
		glass: meshOf(glass),
		cork,
		cap,
	};
}
export type GlassShape = ReturnType<typeof glassShape>;
