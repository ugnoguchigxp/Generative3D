import { createRoute, lazyRouteComponent } from "@tanstack/react-router";
import { rootRoute } from "./root-route";

type SceneSearch = {
	template?: string | undefined;
	source?: string | undefined;
	view?: "template" | undefined;
	mode?: "episodes" | undefined;
	episode?: string | undefined;
};

export const scenesRoute = createRoute({
	getParentRoute: () => rootRoute,
	path: "/scenes",
	validateSearch: (search: Record<string, unknown>): SceneSearch => ({
		template: typeof search.template === "string" ? search.template : undefined,
		source: typeof search.source === "string" ? search.source : undefined,
		view: search.view === "template" ? "template" : undefined,
		mode: search.mode === "episodes" ? "episodes" : undefined,
		episode: typeof search.episode === "string" ? search.episode : undefined,
	}),
	component: lazyRouteComponent(
		() => import("../views/scenes-view"),
		"ScenesView",
	),
});
