CREATE TABLE `records` (
	`owner` text NOT NULL,
	`id` text NOT NULL,
	`updated` integer NOT NULL,
	`body` text NOT NULL,
	PRIMARY KEY(`owner`, `id`)
);
