ALTER TABLE `farm_tasks` ADD `sender_id` varchar(36);--> statement-breakpoint
ALTER TABLE `farm_tasks` ADD `sender_name` varchar(255);--> statement-breakpoint
ALTER TABLE `farm_tasks` ADD `submitted_by` varchar(36);--> statement-breakpoint
ALTER TABLE `farm_tasks` ADD `submitted_date` date;--> statement-breakpoint
ALTER TABLE `farm_tasks` ADD `farm_id` varchar(36);--> statement-breakpoint
ALTER TABLE `farm_tasks` ADD `farm_code` varchar(50);--> statement-breakpoint
ALTER TABLE `farm_tasks` ADD `description` text;--> statement-breakpoint
ALTER TABLE `farm_tasks` ADD `remarks` text;--> statement-breakpoint
ALTER TABLE `farm_tasks` ADD `payload` json;