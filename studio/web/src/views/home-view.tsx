import { Link } from "@tanstack/react-router";
import {
	ArrowRight,
	Box,
	Boxes,
	Clapperboard,
	ContactRound,
	Forklift,
	Library,
	Layers,
	Mountain,
} from "lucide-react";
import { backdrops, mug } from "@shared/stage/gallery";

export const simulationPictures = {
	forklift: new URL("../../assets/simulation-forklift.webp", import.meta.url)
		.href,
	car: new URL("../../assets/simulation-car.webp", import.meta.url).href,
};

export const features = [
	{
		to: "/theater",
		name: "シアター",
		text: "エピソードを選んで、再生・編集する",
		icon: Clapperboard,
		images: [new URL("../../assets/episode-stage.webp", import.meta.url).href],
	},
	{
		to: "/generative3d",
		name: "chat",
		text: "見たい場面を言葉で頼み、続けて直す",
		icon: Box,
		images: [new URL("../../assets/chat-preview.webp", import.meta.url).href],
	},
	{
		to: "/simulations",
		name: "3Dシミュレーション",
		text: "フォークリフトと4輪ラジコンを試す",
		icon: Forklift,
		images: [simulationPictures.forklift, simulationPictures.car],
	},
	{
		to: "/backdrops",
		name: "Eumenes の背景",
		text: "5つの背景で、景色や画風を調整する",
		icon: Mountain,
		images: [backdrops.find(({ id }) => id === "walk")!.image],
	},
	{
		to: "/people",
		name: "著名人プロフィール",
		text: "人物の表情や動きを試し、経歴を読む",
		icon: ContactRound,
		images: [
			new URL("../../assets/episodes/archimedes.jpg", import.meta.url).href,
			new URL("../../assets/episodes/dna.jpg", import.meta.url).href,
			new URL("../../assets/episodes/hisashige.jpg", import.meta.url).href,
			new URL("../../assets/episodes/helen-on-stage.jpg", import.meta.url).href,
		],
	},
	{
		to: "/parts",
		name: "部品図鑑",
		text: "3D部品を名前や用途で探す",
		icon: Library,
		images: [mug],
	},
	{
		to: "/scenes",
		name: "シーン図鑑",
		text: "エピソードの配役と、再利用できる舞台を見比べる",
		icon: Layers,
		images: [
			new URL("../../assets/episodes/archimedes.jpg", import.meta.url).href,
		],
	},
] as const;

export function HomeView() {
	return (
		<main className="studio-home">
			<h1>
				<Boxes aria-hidden="true" />
				Generative3D
			</h1>
			<nav aria-label="機能一覧">
				{features.map(({ to, name, text, images, icon: Icon }) => (
					<Link key={to} to={to} aria-label={name}>
						<div className="feature-art">
							{images.map((src) => (
								<img key={src} src={src} alt="" />
							))}
						</div>
						<div className="feature-info">
							<h2>
								<Icon aria-hidden="true" />
								{name}
							</h2>
							<p>{text}</p>
							<ArrowRight aria-hidden="true" />
						</div>
					</Link>
				))}
			</nav>
		</main>
	);
}
