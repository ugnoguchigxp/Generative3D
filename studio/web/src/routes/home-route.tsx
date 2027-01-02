import {
	createRoute,
	lazyRouteComponent,
	redirect,
} from "@tanstack/react-router";
import { HomeView } from "../views/home-view";
import { rootRoute } from "./root-route";

export const homeRoute = createRoute({
	getParentRoute: () => rootRoute,
	path: "/",
	beforeLoad: ({ location: { hash } }) => {
		if (["main-list", "revisions", "excluded"].includes(hash))
			throw redirect({ to: "/theater", hash, replace: true });
	},
	component: HomeView,
});

export const theaterRoute = createRoute({
	getParentRoute: () => rootRoute,
	path: "/theater",
	component: lazyRouteComponent(() => import("../views/menu-view"), "MenuView"),
});

export const backdropsRoute = createRoute({
	getParentRoute: () => rootRoute,
	path: "/backdrops",
	component: lazyRouteComponent(
		() => import("../views/backdrops-view"),
		"BackdropsView",
	),
});

export const peopleRoute = createRoute({
	getParentRoute: () => rootRoute,
	path: "/people",
	component: lazyRouteComponent(
		() => import("../views/people-view"),
		"PeopleView",
	),
});

export const partsRoute = createRoute({
	getParentRoute: () => rootRoute,
	path: "/parts",
	component: lazyRouteComponent(
		() => import("../views/parts-view"),
		"PartsView",
	),
});

export const propReviewRoute = createRoute({
	getParentRoute: () => rootRoute,
	path: "/parts/review",
	component: lazyRouteComponent(
		() => import("../views/prop-review-view"),
		"PropReviewView",
	),
});
