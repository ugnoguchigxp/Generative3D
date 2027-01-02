/** One page with an old town in it: bun scripts/medina.ts --style=sanaa --seed=7 --high=6 */
import { profiles, type Profile } from "../src/algorithms/medina/district";
import { join } from "node:path";
import { medina, type MedinaOptions } from "../src/algorithms/medina";

export const folder = join(
	import.meta.dir,
	"../verification-reports/middle-east-2026-12-29",
);
/** The page as one file, with its models in it. */
export async function paged({
	seed = 7,
	region,
	...options
}: MedinaOptions & { seed?: number; region?: Profile } = {}) {
	if (region !== undefined && !Object.hasOwn(profiles, region))
		throw new RangeError("地域・年代を確認してください");
	if (region)
		options.style = region === "sanaa" || region === "jeddah" ? region : "yazd";
	const { values } = medina(options, seed);
	const built = await Bun.build({
		entrypoints: [join(import.meta.dir, "medina/page.ts")],
		target: "browser",
		minify: true,
		plugins: [
			{
				name: "models in the page",
				setup(build) {
					build.onLoad({ filter: /medina\/three\.ts$/ }, async ({ path }) => {
						let contents = await Bun.file(path).text();
						for (const [, file] of contents.matchAll(
							/"(\.\/assets\/\w+\.glb)\?no-inline"/g,
						)) {
							const bytes = await Bun.file(join(path, "..", file!)).bytes();
							contents = contents.replace(
								`${file}?no-inline`,
								`data:model/gltf-binary;base64,${bytes.toBase64()}`,
							);
						}
						return { contents, loader: "ts" };
					});
				},
			},
		],
	});
	if (!built.success) throw new AggregateError(built.logs);
	const worker = await Bun.build({
		entrypoints: [join(import.meta.dir, "medina/worker.ts")],
		target: "browser",
		minify: true,
	});
	if (!worker.success) throw new AggregateError(worker.logs);
	const source = await worker.outputs[0]!.text();
	const code = await built.outputs[0]!.text();
	const html = (
		await Bun.file(join(import.meta.dir, "medina/page.html")).text()
	)
		.replace("/*settings*/", () => JSON.stringify({ seed, region, ...values }))
		.replace("/*worker*/", () => source.replaceAll("</script", "<\\/script"))
		.replace("/*code*/", () => code.replaceAll("</script", "<\\/script"));
	const path = join(
		region
			? join(import.meta.dir, "../verification-reports/medina-walks-2026-12-29")
			: folder,
		"index.html",
	);
	await Bun.write(path, html);
	return path;
}
if (import.meta.main) {
	const options = Object.fromEntries(
		process.argv.slice(2).map((arg) => {
			const [, name, value] = /^--(\w+)=(.+)$/.exec(arg) ?? [];
			if (!name || !value) throw new Error("use --name=value");
			return [name, Number.isFinite(Number(value)) ? Number(value) : value];
		}),
	);
	console.log(await paged(options));
}
