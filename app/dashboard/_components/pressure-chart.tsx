"use client"

import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, } from "recharts"
import { useEffect, useState } from "react"
import { getPressureReadingsAction } from "../_actions/sensor-actions"
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"

type PressureReading = {
  time: string
  value: number
  sensorName: string
  location: string | null
  timestamp: Date
}

function getSensorLabel(reading: PressureReading) {
  return reading.location && reading.location.trim().length > 0 ? reading.location : reading.sensorName
}

export default function PressureChart() {
  const [readings, setReadings] = useState<PressureReading[]>([])
  const [error, setError] = useState<string | null>(null)
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchReadings = async () => {
      try {
        const result = await getPressureReadingsAction()
        if (result.isSuccess && result.data) {
          setReadings(result.data)
          if (!selectedLocation && result.data.length > 0) {
            // Default to first location label
            setSelectedLocation(getSensorLabel(result.data[0]))
          }
        } else {
          setError(result.message || 'Failed to fetch pressure readings')
        }
      } finally {
        setLoading(false)
      }
    }
    fetchReadings()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (error) {
    return <div className="text-red-500">Error: {error}</div>
  }

  // Get unique location labels
  const locationLabels = Array.from(new Set(readings.map(getSensorLabel)))

  // Filter readings for the selected location label
  const filteredReadings = readings.filter(r => getSensorLabel(r) === selectedLocation)
  // Show only the latest 20 readings
  const displayedReadings = filteredReadings.slice(0, 20)

  return (
    <div className="w-full h-72 flex flex-col gap-2">
      <div className="flex items-center justify-between mb-2 w-full">
        <h2 className="text-lg font-medium">Pressure Trend</h2>
        {loading ? (
          <Skeleton className="h-10 w-32" />
        ) : (
          <Select value={selectedLocation ?? undefined} onValueChange={setSelectedLocation}>
            <SelectTrigger className="min-w-[8rem] w-auto cursor-pointer">
              <SelectValue placeholder="Select location" />
            </SelectTrigger>
            <SelectContent>
              {locationLabels.map(label => (
                <SelectItem key={label} value={label}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>
      <div className="w-full h-64">
        {loading ? (
          <Skeleton className="w-full h-full" />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={displayedReadings} margin={{ top: 16, right: 24, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="pressureGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f97316" stopOpacity={1} />
                  <stop offset="100%" stopColor="#ea580c" stopOpacity={0.8} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis 
                dataKey="time" 
                stroke="#888" 
                fontSize={12}
                tickFormatter={(time) => time.split(":").slice(0, 2).join(":")}
                tickCount={6}
                interval="preserveStartEnd"
              />
              <YAxis 
                stroke="#888" 
                fontSize={12} 
                domain={['dataMin - 10', 'dataMax + 10']}
                tickFormatter={(value) => `${Math.round(value)} hPa`}
                tickCount={5}
              />
              <Tooltip 
                formatter={(value: number) => [`${Math.round(value)} hPa`, "Pressure"]}
                labelFormatter={(time) => `Time: ${time}`}
                contentStyle={{
                  backgroundColor: 'white',
                  border: '1px solid #ccc',
                  borderRadius: '6px',
                  color: '#000000'
                }}
                labelStyle={{
                  color: '#000000'
                }}
              />
              <Bar 
                dataKey="value" 
                fill="url(#pressureGradient)" 
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  )
}
