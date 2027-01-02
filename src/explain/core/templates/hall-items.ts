export const hallItems = {
	wreathscale: {
		still: "level",
		asset: "wreathscale",
		close: "天びんに寄る",
		about:
			"天びんの左に金の塊、右に金の葉の冠がつられています。さおは水平です。",
	},
	chessrows: {
		still: "seats-empty",
		asset: "chessrows",
		close: "対局席に寄る",
		about:
			"中央の通路の両側に長机が5台ずつ並びます。30面の盤と対局時計を近くで見られます。",
	},
	tierseats: {
		still: "nobody",
		asset: "tierseats-nobody",
		close: "階段席に寄る",
		about:
			"講堂に弓なりの木の階段席が4段並びます。前方には演者が話す空間があります。",
	},
	stoa: {
		still: "nobody",
		asset: "stoa",
		close: "柱廊に寄る",
		about:
			"土の中庭を四方から白い柱と瓦屋根の回廊が囲みます。奥には岩山と神殿が見えます。",
	},
	wardrows: {
		still: "clean",
		asset: "wardrows",
		close: "寝台に寄る",
		about:
			"青い掛け物を載せた木の寝台が6台ずつ、中央通路をはさんで向き合っています。",
	},
	fieldmotor: {
		still: "small",
		asset: "fieldmotor-small",
		close: "モーターに寄る",
		about:
			"れんが壁の工房に、青い筒と円板付きの小型モーターが載った作業台を置いています。",
	},
};

export const isHallItem = (item: string): item is keyof typeof hallItems =>
	Object.hasOwn(hallItems, item);
