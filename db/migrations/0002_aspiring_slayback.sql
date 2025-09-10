ALTER TABLE "sensor_readings" ALTER COLUMN "value" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "sensor_readings" DROP COLUMN "smoke_detected";