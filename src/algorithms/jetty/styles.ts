/** The kinds of jetty: metres from row to row and from pile to pile, and how broad (least, most) and thick its boards are. */
export const jettyStyles = {
	/** Round piles under hewn beams, thin poles laid close along them, broad split boards pegged down: the North about 900. */
	norse: { bay: 1.7, gap: 1.45, board: [0.18, 0.4, 0.07] },
	/** Sawn wood, as at a lake now. */
	plain: { bay: 2.2, gap: 1.5, board: [0.13, 0.145, 0.045] },
	/** Two piles to a row and boards along it: for one person at a time. */
	plank: { bay: 1.9, gap: 9, board: [0.24, 0.34, 0.055] },
	/** Boxes of logs filled with stones, where no pile goes into the rock. */
	crib: { bay: 3.4, gap: 9, board: [0.16, 0.3, 0.07] },
} as const;
export type JettyStyle = keyof typeof jettyStyles;
