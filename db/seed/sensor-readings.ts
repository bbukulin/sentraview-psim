import { db } from "../index"
import { sensorReadings, sensors, SensorValues } from "../../db/schema/sensors-schema"
import { eq } from "drizzle-orm"

export async function seedSensorReadings() {
  console.log("🌱 Seeding sensor readings...")

  try {
    // Get all sensors first
    const allSensors = await db.select().from(sensors)
    
    if (allSensors.length === 0) {
      console.log("⚠️ No sensors found. Please seed sensors first.")
      return
    }

    const readings: typeof sensorReadings.$inferInsert[] = []

    // Generate readings for each sensor
    for (const sensor of allSensors) {
      // Generate 24 hours of readings (one per hour)
      for (let i = 0; i < 24; i++) {
        const timestamp = new Date()
        timestamp.setHours(timestamp.getHours() - i) // Go back i hours

        // Generate sensor values JSON object
        const sensorValues: SensorValues = {
          gas: 200 + (Math.random() * 300), // Gas level between 200-500 ppm
          temperature: 25 + (Math.random() * 10 - 5), // Temperature between 20-30°C
          humidity: 30 + (Math.random() * 40), // Humidity between 30-70%
          pressure: 1000 + (Math.random() * 20 - 10) // Pressure between 990-1010 hPa
        }

        readings.push({
          sensor_id: sensor.id,
          timestamp,
          value: JSON.stringify(sensorValues),
          metadata: JSON.stringify({
            battery_level: Math.floor(Math.random() * 100),
            signal_strength: Math.floor(Math.random() * 5) + 1
          })
        })
      }
    }

    // Insert all readings
    await db.insert(sensorReadings).values(readings)
    
    console.log(`✅ Successfully seeded ${readings.length} sensor readings`)
  } catch (error) {
    console.error("❌ Error seeding sensor readings:", error)
    throw error
  }
} 