/**
 * CLI entry point for inverse face fitting (./fit.ts).
 *   bun scripts/people/fit-cli.ts --input=<landmarks-or-ratios.json> [--sex=1] [--caricature=1.3] [--out=<person.json>] [--preview=<webp>]
 *   bun scripts/people/fit-cli.ts --photo=<front.webp> [--profile=<side.webp>] [--sex=1] [--caricature=1.3] [--out=<person.json>] [--preview=<webp>]
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { FACE_KEYS, fitFace, type Point3D, zScoresFromLandmarks } from "./fit";
import { readModel } from "../../src/people/model";

if (import.meta.main) {
	const args = process.argv.slice(2);
	const flags = new Map<string, string>();
	for (const a of args) {
		if (!a.startsWith("--")) continue;
		const [k, v = "true"] = a.slice(2).split("=");
		flags.set(k!, v);
	}
	const inputPath = flags.get("input");
	const photoPath = flags.get("photo");
	if (!inputPath && !photoPath) {
		console.error(
			"Usage: bun scripts/people/fit-cli.ts --input=<landmarks-or-ratios.json> [--sex=1] [--caricature=1.3] [--out=<person.json>] [--preview=<webp>]\n   or: bun scripts/people/fit-cli.ts --photo=<front.webp> [--profile=<side.webp>] [--sex=1] [--caricature=1.3] [--out=<person.json>] [--preview=<webp>]",
		);
		process.exit(1);
	}
	const sex = Number(flags.get("sex") ?? 1);
	const caricature = Number(flags.get("caricature") ?? 1.3);
	const seed = Number(flags.get("seed") ?? 1);
	const model = readModel(
		new Uint8Array(
			readFileSync(join(import.meta.dir, "../../src/people/assets/people.bin")),
		),
	);

	let zScores: Record<string, number>;
	if (inputPath) {
		const raw = JSON.parse(readFileSync(inputPath, "utf8")) as unknown;
		if (Array.isArray(raw)) {
			zScores = zScoresFromLandmarks(model, raw as Point3D[]);
		} else if (raw && typeof raw === "object") {
			const obj = raw as Record<string, unknown>;
			zScores = Array.isArray(obj.landmarks)
				? zScoresFromLandmarks(model, obj.landmarks as Point3D[])
				: (obj as Record<string, number>);
		} else {
			throw new Error("Unsupported input JSON format");
		}
	} else {
		const base = process.env.LARM_BASE_URL;
		const token = process.env.LARM_API_TOKEN;
		if (!base || !token)
			throw new Error(
				"LARM_BASE_URL and LARM_API_TOKEN are required for --photo mode",
			);
		const home = new URL(base);
		let chosen = process.env.LARM_VLM_MODEL;
		if (!chosen) {
			const mRes = await fetch(new URL("/v1/models", home), {
				headers: { Authorization: `Bearer ${token}` },
			});
			const mJson = (await mRes.json()) as { data?: { id?: string }[] };
			chosen = mJson.data?.[0]?.id;
		}
		if (!chosen) throw new Error("No LARM VLM model available");
		const imgPart = (p: string) => {
			const bytes = readFileSync(p);
			const ext = p.toLowerCase().endsWith(".png")
				? "image/png"
				: p.toLowerCase().endsWith(".jpg") || p.toLowerCase().endsWith(".jpeg")
					? "image/jpeg"
					: "image/webp";
			return {
				type: "image_url",
				image_url: { url: `data:${ext};base64,${bytes.toString("base64")}` },
			};
		};
		const content: unknown[] = [imgPart(photoPath!)];
		const profilePath = flags.get("profile");
		if (profilePath) content.push(imgPart(profilePath));
		content.push({
			type: "text",
			text: `個人特定は一切せず、画像に写る顔の平均的な成人からの幾何偏差（z-score, -3.0〜+3.0）を次のキーで JSON オブジェクトのみ返してください: ${FACE_KEYS.join(", ")}`,
		});
		const res = await fetch(new URL("/v1/chat/completions", home), {
			method: "POST",
			headers: {
				Authorization: `Bearer ${token}`,
				"Content-Type": "application/json",
			},
			body: JSON.stringify({
				model: chosen,
				messages: [{ role: "user", content }],
				response_format: { type: "json_object" },
				temperature: 0.1,
			}),
		});
		if (!res.ok) throw new Error(`LARM VLM failed: ${res.status}`);
		const json = (await res.json()) as {
			choices?: { message?: { content?: string } }[];
		};
		zScores = JSON.parse(json.choices?.[0]?.message?.content ?? "{}") as Record<
			string,
			number
		>;
	}

	const result = fitFace(model, zScores, { sex, caricature, seed });
	const outPath = flags.get("out");
	if (outPath) {
		await Bun.write(outPath, `${JSON.stringify(result.asked, null, 2)}\n`);
		console.log(`Saved ${outPath} (rmse=${result.explainedError.toFixed(3)})`);
	} else {
		console.log(JSON.stringify(result, null, 2));
	}
	const previewPath = flags.get("preview");
	if (previewPath) {
		const { openStudio } = await import("./studio");
		const { shootFour } = await import("./likeness-sheet");
		const studio = await openStudio();
		try {
			await shootFour(studio, result.asked, previewPath);
			console.log(`Saved preview ${previewPath}`);
		} finally {
			await studio.close();
		}
	}
}
