import { createRoute, lazyRouteComponent } from "@tanstack/react-router";
import { rootRoute } from "./root-route";

export const simulationsRoute = createRoute({
	getParentRoute: () => rootRoute,
	path: "/simulations",
	component: lazyRouteComponent(
		() => import("../views/simulations-view"),
		"SimulationsView",
	),
});

export const forkliftRoute = createRoute({
	getParentRoute: () => rootRoute,
	path: "/simulations/forklift",
	component: lazyRouteComponent(
		() => import("../views/vehicle-view"),
		"ForkliftView",
	),
});

export const carRoute = createRoute({
	getParentRoute: () => rootRoute,
	path: "/simulations/rc-car",
	component: lazyRouteComponent(
		() => import("../views/vehicle-view"),
		"CarView",
	),
});
