/** bun scripts/robot.ts — a single offline page with the ten AI actors. */
import { join } from "node:path";
const dir = join(import.meta.dir, "robots");
const bundle = await Bun.build({
	entrypoints: [join(dir, "page.ts")],
	target: "browser",
	minify: true,
});
const html = await Bun.file(join(dir, "page.html")).text();
const css = await Bun.file(join(dir, "../trying/page.css")).text();
const code = (await bundle.outputs[0]!.text()).replaceAll(
	"</script",
	"<\\/script",
);
const file = join(
	import.meta.dir,
	"../verification-reports/stage-robots-2026-12-27/robots.html",
);
await Bun.write(
	file,
	html.replace("/*style*/", () => css).replace("/*code*/", () => code),
);
console.log(file);
