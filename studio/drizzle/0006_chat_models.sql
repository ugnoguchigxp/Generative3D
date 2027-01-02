CREATE TABLE `views` (
	`work_id` text PRIMARY KEY NOT NULL,
	`version_id` integer NOT NULL,
	`view` text NOT NULL,
	FOREIGN KEY (`work_id`) REFERENCES `works`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
ALTER TABLE `versions` ADD `model` text;