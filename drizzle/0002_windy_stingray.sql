CREATE TABLE `sellerAdvices` (
	`id` int AUTO_INCREMENT NOT NULL,
	`postId` int NOT NULL,
	`sellerId` int NOT NULL,
	`advice` text NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `sellerAdvices_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `posts` ADD `needsAdvice` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `posts` ADD `sellerAdvice` text;--> statement-breakpoint
ALTER TABLE `posts` ADD `sellerAdviceAt` timestamp;