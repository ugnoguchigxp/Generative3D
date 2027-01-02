import { Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";

/** `children`: what else can be done on this page. */
export function StudioHeader({
	title,
	children,
}: {
	title: string;
	children?: ReactNode;
}) {
	return (
		<header className="studio-nav">
			<Link to="/">
				<ChevronLeft className="icon" aria-hidden="true" />
				ホーム
			</Link>
			<h1>{title}</h1>
			{children}
		</header>
	);
}
