"use server"

import { db } from "../../../db"
import { sensors, sensorReadings } from "@/db/schema/sensors-schema"
import { cameras } from "@/db/schema/cameras-schema"
import { users } from "@/db/schema/users-schema"
import { eq, desc, count } from "drizzle-orm"
import { ActionState } from "../../../types"

type SensorWithLatestReading = {
  id: number
  name: string
  type: string
  location: string | null
  value: string
  timestamp: Date
}

export async function getLatestSensorReadingsAction(): Promise<
  ActionState<SensorWithLatestReading[]>
> {
  try {
    // Get all active sensors
    const activeSensors = await db
      .select()
      .from(sensors)
      .where(eq(sensors.active, true))

    // For each sensor, get its latest reading
    const sensorsWithReadings = await Promise.all(
      activeSensors.map(async (sensor) => {
        const [latestReading] = await db
          .select()
          .from(sensorReadings)
          .where(eq(sensorReadings.sensor_id, sensor.id))
          .orderBy(desc(sensorReadings.timestamp))
          .limit(1)

        return {
          ...sensor,
          value: latestReading?.value.toString() ?? "0",
          timestamp: latestReading?.timestamp ?? new Date()
        }
      })
    )

    return {
      isSuccess: true,
      message: "Successfully fetched latest sensor readings",
      data: sensorsWithReadings
    }
  } catch {
    return {
      isSuccess: false,
      message: "Failed to fetch sensor readings"
    }
  }
}

export async function getTemperatureReadingsAction() {
  try {
    const readings = await db
      .select({
        timestamp: sensorReadings.timestamp,
        value: sensorReadings.value,
        sensorId: sensorReadings.sensor_id,
        sensorName: sensors.name,
        location: sensors.location,
      })
      .from(sensorReadings)
      .innerJoin(sensors, eq(sensorReadings.sensor_id, sensors.id))
      .where(eq(sensors.type, 'temperature'))
      .orderBy(desc(sensorReadings.timestamp))

    // Format the data for the chart
    const formattedData = readings.map(reading => {
      // Parse the JSON value to extract temperature
      let temperatureValue = 0
      try {
        const sensorValues = JSON.parse(reading.value)
        temperatureValue = sensorValues.temperature || 0
      } catch {
        // Fallback to parsing as number if JSON parsing fails
        temperatureValue = Number(reading.value) || 0
      }

      return {
        time: new Date(reading.timestamp).toLocaleTimeString(),
        value: temperatureValue,
        sensorName: reading.sensorName,
        location: reading.location,
        timestamp: reading.timestamp, // Keep original timestamp for sorting
      }
    }).sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())

    return {
      isSuccess: true,
      data: formattedData,
    }
  } catch {
    return {
      isSuccess: false,
      message: 'Failed to fetch temperature readings',
    }
  }
}

export async function getSmokeReadingsAction() {
  try {
    const readings = await db
      .select({
        timestamp: sensorReadings.timestamp,
        value: sensorReadings.value,
        sensorId: sensorReadings.sensor_id,
        sensorName: sensors.name,
        location: sensors.location,
      })
      .from(sensorReadings)
      .innerJoin(sensors, eq(sensorReadings.sensor_id, sensors.id))
      .where(eq(sensors.type, 'smoke'))
      .orderBy(desc(sensorReadings.timestamp))

    // Format the data for the chart
    const formattedData = readings.map(reading => {
      // Parse the JSON value to extract smoke detection status
      // For now, we'll simulate smoke detection based on gas levels
      let smokeDetected = false
      try {
        const sensorValues = JSON.parse(reading.value)
        // If gas level is above 400 ppm, consider it smoke detected
        smokeDetected = sensorValues.gas > 400
      } catch {
        // Fallback to parsing as number if JSON parsing fails
        smokeDetected = Number(reading.value) > 400
      }

      return {
        time: new Date(reading.timestamp).toLocaleTimeString(),
        value: smokeDetected ? 1 : 0,
        smoke_detected: smokeDetected,
        sensorName: reading.sensorName,
        location: reading.location,
      }
    })

    return {
      isSuccess: true,
      data: formattedData,
    }
  } catch {
    return {
      isSuccess: false,
      message: 'Failed to fetch smoke readings',
    }
  }
}

export async function getGasReadingsAction() {
  try {
    const readings = await db
      .select({
        timestamp: sensorReadings.timestamp,
        value: sensorReadings.value,
        sensorId: sensorReadings.sensor_id,
        sensorName: sensors.name,
        location: sensors.location,
      })
      .from(sensorReadings)
      .innerJoin(sensors, eq(sensorReadings.sensor_id, sensors.id))
      .where(eq(sensors.type, 'gas'))
      .orderBy(desc(sensorReadings.timestamp))

    // Format the data for the chart
    const formattedData = readings.map(reading => {
      // Parse the JSON value to extract gas level
      let gasValue = 0
      try {
        const sensorValues = JSON.parse(reading.value)
        gasValue = sensorValues.gas || 0
      } catch {
        // Fallback to parsing as number if JSON parsing fails
        gasValue = Number(reading.value) || 0
      }

      return {
        time: new Date(reading.timestamp).toLocaleTimeString(),
        value: gasValue,
        sensorName: reading.sensorName,
        location: reading.location,
        timestamp: reading.timestamp, // Keep original timestamp for sorting
      }
    }).sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())

    return {
      isSuccess: true,
      data: formattedData,
    }
  } catch {
    return {
      isSuccess: false,
      message: 'Failed to fetch gas readings',
    }
  }
}

export async function getHumidityReadingsAction() {
  try {
    const readings = await db
      .select({
        timestamp: sensorReadings.timestamp,
        value: sensorReadings.value,
        sensorId: sensorReadings.sensor_id,
        sensorName: sensors.name,
        location: sensors.location,
      })
      .from(sensorReadings)
      .innerJoin(sensors, eq(sensorReadings.sensor_id, sensors.id))
      .where(eq(sensors.type, 'humidity'))
      .orderBy(desc(sensorReadings.timestamp))

    // Format the data for the chart
    const formattedData = readings.map(reading => {
      // Parse the JSON value to extract humidity level
      let humidityValue = 0
      try {
        const sensorValues = JSON.parse(reading.value)
        humidityValue = sensorValues.humidity || 0
      } catch {
        // Fallback to parsing as number if JSON parsing fails
        humidityValue = Number(reading.value) || 0
      }

      return {
        time: new Date(reading.timestamp).toLocaleTimeString(),
        value: humidityValue,
        sensorName: reading.sensorName,
        location: reading.location,
        timestamp: reading.timestamp, // Keep original timestamp for sorting
      }
    }).sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())

    return {
      isSuccess: true,
      data: formattedData,
    }
  } catch {
    return {
      isSuccess: false,
      message: 'Failed to fetch humidity readings',
    }
  }
}

export async function getPressureReadingsAction() {
  try {
    const readings = await db
      .select({
        timestamp: sensorReadings.timestamp,
        value: sensorReadings.value,
        sensorId: sensorReadings.sensor_id,
        sensorName: sensors.name,
        location: sensors.location,
      })
      .from(sensorReadings)
      .innerJoin(sensors, eq(sensorReadings.sensor_id, sensors.id))
      .where(eq(sensors.type, 'pressure'))
      .orderBy(desc(sensorReadings.timestamp))

    // Format the data for the chart
    const formattedData = readings.map(reading => {
      // Parse the JSON value to extract pressure level
      let pressureValue = 0
      try {
        const sensorValues = JSON.parse(reading.value)
        pressureValue = sensorValues.pressure || 0
      } catch {
        // Fallback to parsing as number if JSON parsing fails
        pressureValue = Number(reading.value) || 0
      }

      return {
        time: new Date(reading.timestamp).toLocaleTimeString(),
        value: pressureValue,
        sensorName: reading.sensorName,
        location: reading.location,
        timestamp: reading.timestamp, // Keep original timestamp for sorting
      }
    }).sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())

    return {
      isSuccess: true,
      data: formattedData,
    }
  } catch {
    return {
      isSuccess: false,
      message: 'Failed to fetch pressure readings',
    }
  }
}

type SystemStats = {
  activeCameras: number
  activeOperators: number
}

export async function getSystemStatsAction(): Promise<ActionState<SystemStats>> {
  try {
    // Get count of active cameras
    const [cameraCount] = await db
      .select({ count: count() })
      .from(cameras)
      .where(eq(cameras.active, true))

    // Get count of active operators (users with role 'operator')
    const [operatorCount] = await db
      .select({ count: count() })
      .from(users)
      .where(eq(users.role, 'operator'))

    return {
      isSuccess: true,
      message: "Successfully fetched system stats",
      data: {
        activeCameras: cameraCount.count,
        activeOperators: operatorCount.count
      }
    }
  } catch {
    return {
      isSuccess: false,
      message: "Failed to fetch system stats"
    }
  }
} 