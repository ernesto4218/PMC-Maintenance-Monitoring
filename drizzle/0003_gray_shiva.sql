CREATE TABLE `farm_tasks` (
	`id` varchar(36) NOT NULL,
	`date` date NOT NULL,
	`farm` varchar(100) NOT NULL,
	`task` varchar(255) NOT NULL,
	`mnl_jo_no` varchar(50),
	`jo_no` varchar(50),
	`start_time` time,
	`end_time` time,
	`status` varchar(30) NOT NULL DEFAULT 'Pending',
	`notes` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `farm_tasks_id` PRIMARY KEY(`id`)
);
