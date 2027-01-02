/** Where the files are of what of the hangar stands in other places too: in a workshop, and where something is built. (A bundler finds them by these very lines.) */
export const hangarStock = {
	toolbox: new URL("./assets/toolbox.glb?no-inline", import.meta.url),
	workbench: new URL("./assets/workbench.glb?no-inline", import.meta.url),
	trolley: new URL("./assets/trolley.glb?no-inline", import.meta.url),
	scaffold: new URL("./assets/scaffold.glb?no-inline", import.meta.url),
	trestle: new URL("./assets/trestle.glb?no-inline", import.meta.url),
	hoses: new URL("./assets/hoses.glb?no-inline", import.meta.url),
};
