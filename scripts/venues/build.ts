/** The page on which venues are tried out, in one file that opens without a server. */
import { join } from "node:path";

export async function venuePage() {
	const [built, text, style] = await Promise.all([
		Bun.build({
			entrypoints: [join(import.meta.dir, "page.ts")],
			target: "browser",
			minify: true,
		}),
		Bun.file(join(import.meta.dir, "page.html")).text(),
		Bun.file(join(import.meta.dir, "../trying/page.css")).text(),
	]);
	const all: Record<string, string> = {
		"/*style*/": style,
		"/*code*/": (await built.outputs[0]!.text()).replaceAll(
			"</script",
			"<\\/script",
		),
	};
	return text.replace(/\/\*\w+\*\//g, (sign) => all[sign] ?? sign);
}
