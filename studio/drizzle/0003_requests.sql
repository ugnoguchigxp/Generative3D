CREATE TABLE `requests` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`work_id` text,
	`version_id` integer NOT NULL,
	`request` text NOT NULL,
	`says` text NOT NULL,
	`without` text NOT NULL,
	`asked_at` text NOT NULL,
	FOREIGN KEY (`work_id`) REFERENCES `works`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `requests_work_id` ON `requests` (`work_id`);