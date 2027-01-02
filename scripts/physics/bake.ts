import { join } from "node:path";
import { z } from "zod";
import { repositoryRoot } from "../root";

const size = z.number().min(0.005).max(100);
const point = z.tuple([z.number(), z.number(), z.number()]);
const common = {
	id: z.string().regex(/^[a-zA-Z][a-zA-Z0-9_-]{0,47}$/),
	position: point,
	velocity: point.default([0, 0, 0]),
	mass: z.number().min(0.001).max(1e5).default(1),
	fixed: z.boolean().default(false),
	friction: z.number().min(0).max(2).default(0.5),
	bounce: z.number().min(0).max(1).default(0),
};
const body = z.discriminatedUnion("shape", [
	z.strictObject({
		...common,
		shape: z.literal("box"),
		size: z.tuple([size, size, size]),
		pieces: z.int().min(2).max(128).optional(),
	}),
	z.strictObject({ ...common, shape: z.literal("sphere"), radius: size }),
]);
export const scene = z
	.strictObject({
		fps: z.int().min(12).max(120),
		frames: z.int().min(2).max(1201),
		bodies: z.array(body).min(2).max(128),
	})
	.refine(
		({ bodies }) => new Set(bodies.map((b) => b.id)).size === bodies.length,
		"物の id が重複しています。",
	)
	.refine(
		({ bodies }) =>
			bodies.some((b) => !b.fixed) &&
			bodies.every(
				(b) =>
					b.position.every((x) => Math.abs(x) <= 100) &&
					b.velocity.every((x) => Math.abs(x) <= 100 && (!b.fixed || !x)) &&
					!(b.fixed && "pieces" in b),
			),
		"位置・速度と固定した物の設定を確認してください。",
	)
	.refine(
		({ bodies }) =>
			bodies.reduce((n, b) => n + ("pieces" in b ? (b.pieces ?? 1) : 1), 0) <=
			512,
		"破片を含めて512個までです。",
	);

export const python = join(repositoryRoot(), "downloads/physika/bin/python");
export async function bake(input: unknown, folder: string) {
	const config = scene.parse(input);
	if (!(await Bun.file(python).exists()))
		throw Error(
			"Physika の専用環境がありません。docs/physics.md の準備を行ってください。",
		);
	const proc = Bun.spawn([python, join(import.meta.dir, "bake.py"), folder], {
		stdin: new TextEncoder().encode(JSON.stringify(config)),
		stdout: "inherit",
		stderr: "inherit",
	});
	if ((await proc.exited) !== 0) throw Error("Physika の計算に失敗しました。");
}
