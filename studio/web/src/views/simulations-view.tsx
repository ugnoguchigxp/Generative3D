import { Link } from "@tanstack/react-router";
import { ArrowRight, Forklift, CarFront } from "lucide-react";
import { StudioHeader } from "../components/studio-header";
import { simulationPictures } from "./home-view";

const vehicles = [
	{
		to: "/simulations/forklift",
		name: "フォークリフト",
		icon: Forklift,
		image: simulationPictures.forklift,
		description: "荷物の有無と高さを変えて、棚の角を曲がるときの動きを見る。",
	},
	{
		to: "/simulations/rc-car",
		name: "4輪ラジコン",
		icon: CarFront,
		image: simulationPictures.car,
		description: "進路と摩擦係数を変えて、走行軌跡や車載カメラの映像を見る。",
	},
] as const;

export function SimulationsView() {
	return (
		<main className="studio-menu">
			<StudioHeader title="3Dシミュレーション" />
			<nav
				aria-label="車両を選ぶ"
				className="mx-auto grid max-w-5xl gap-5 py-6 sm:grid-cols-2 sm:py-10"
			>
				{vehicles.map(({ to, name, icon: Icon, image, description }) => (
					<Link
						to={to}
						key={to}
						aria-label={name}
						className="overflow-hidden rounded-xl border border-border bg-surface hover:border-chosen hover:bg-raised"
					>
						<img
							src={image}
							alt=""
							className="aspect-video w-full object-cover"
						/>
						<div className="feature-info">
							<h2>
								<Icon aria-hidden="true" />
								{name}
							</h2>
							<p>{description}</p>
							<ArrowRight aria-hidden="true" />
						</div>
					</Link>
				))}
			</nav>
		</main>
	);
}
