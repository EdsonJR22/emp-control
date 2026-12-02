CREATE TABLE IF NOT EXISTS `commitment_classifications` (
	`commitment_id` text PRIMARY KEY NOT NULL,
	`category` text NOT NULL,
	`updated_at` text NOT NULL,
	`updated_by` text DEFAULT '' NOT NULL,
	FOREIGN KEY (`commitment_id`) REFERENCES `commitments`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "commitment_classifications_category_check" CHECK("commitment_classifications"."category" IN ('qr', 'hortifruti'))
);
