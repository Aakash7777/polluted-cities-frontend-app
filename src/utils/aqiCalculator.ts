// AQI Breakpoints (US EPA, µg/m³ equivalents for SO2, O3, NO2 simplified)
interface Breakpoint {
  cLow: number;
  cHigh: number;
  iLow: number;
  iHigh: number;
}

const breakpoints: Record<string, Breakpoint[]> = {
  so2: [
    { cLow: 0, cHigh: 40, iLow: 0, iHigh: 50 },
    { cLow: 41, cHigh: 80, iLow: 51, iHigh: 100 },
    { cLow: 81, cHigh: 380, iLow: 101, iHigh: 200 },
  ],
  no2: [
    { cLow: 0, cHigh: 40, iLow: 0, iHigh: 50 },
    { cLow: 41, cHigh: 90, iLow: 51, iHigh: 100 },
    { cLow: 91, cHigh: 200, iLow: 101, iHigh: 200 },
  ],
  o3: [
    { cLow: 0, cHigh: 100, iLow: 0, iHigh: 50 },
    { cLow: 101, cHigh: 160, iLow: 51, iHigh: 100 },
    { cLow: 161, cHigh: 215, iLow: 101, iHigh: 150 },
    { cLow: 216, cHigh: 265, iLow: 151, iHigh: 200 },
  ],
  pm10: [
    { cLow: 0, cHigh: 54, iLow: 0, iHigh: 50 },
    { cLow: 55, cHigh: 154, iLow: 51, iHigh: 100 },
    { cLow: 155, cHigh: 254, iLow: 101, iHigh: 150 },
    { cLow: 255, cHigh: 354, iLow: 151, iHigh: 200 },
  ],
  pm2_5: [
    { cLow: 0, cHigh: 12.0, iLow: 0, iHigh: 50 },
    { cLow: 12.1, cHigh: 35.4, iLow: 51, iHigh: 100 },
    { cLow: 35.5, cHigh: 55.4, iLow: 101, iHigh: 150 },
    { cLow: 55.5, cHigh: 150.4, iLow: 151, iHigh: 200 },
  ],
};

/**
 * Compute AQI for a given pollutant
 */
export function computeAQI(parameter: string, concentration: number): number {
  const bps = breakpoints[parameter];
  if (!bps) return -1;

  for (const bp of bps) {
    if (concentration >= bp.cLow && concentration <= bp.cHigh) {
      return Math.round(
        ((bp.iHigh - bp.iLow) / (bp.cHigh - bp.cLow)) *
          (concentration - bp.cLow) +
        bp.iLow
      );
    }
  }
  return -1; // Out of range
}

/**
 * Get AQI level description based on AQI value
 */
export function getAQILevel(aqi: number): string {
  if (aqi <= 50) return 'good';
  if (aqi <= 100) return 'moderate';
  if (aqi <= 150) return 'unhealthy-sensitive';
  if (aqi <= 200) return 'unhealthy';
  if (aqi <= 300) return 'very-unhealthy';
  return 'hazardous';
}

/**
 * Get AQI level description text
 */
export function getAQILevelDescription(aqi: number): string {
  const level = getAQILevel(aqi);
  const descriptions = {
    'good': 'Good',
    'moderate': 'Moderate',
    'unhealthy-sensitive': 'Unhealthy for Sensitive Groups',
    'unhealthy': 'Unhealthy',
    'very-unhealthy': 'Very Unhealthy',
    'hazardous': 'Hazardous',
  };
  return descriptions[level as keyof typeof descriptions] || 'Unknown';
}

/**
 * Aggregate AQI over 7 days (max per day = AQI, then average across days)
 */
export function aggregateAQI(data: any): { daily: any[]; avgAQI: number } {
  const sensors = data.data.sensors;
  const days: Record<string, { [key: string]: number }> = {};

  // Collect daily concentrations
  for (const sensor of sensors) {
    for (const m of sensor.measurements) {
      if (!days[m.date]) days[m.date] = {};
      days[m.date][m.parameter] = m.value;
    }
  }

  // Compute daily AQI
  const daily: any[] = [];
  let total = 0;
  let count = 0;

  for (const [date, params] of Object.entries(days)) {
    const aqis: number[] = [];
    for (const [p, v] of Object.entries(params)) {
      const aqi = computeAQI(p, v as number);
      if (aqi >= 0) aqis.push(aqi);
    }

    const dayAQI = aqis.length > 0 ? Math.max(...aqis) : -1;
    if (dayAQI >= 0) {
      total += dayAQI;
      count++;
    }

    daily.push({ date, ...params, dayAQI });
  }

  return {
    daily,
    avgAQI: count > 0 ? Number((total / count).toFixed(2)) : -1,
  };
}

/**
 * Calculate AQI for a single city with pollution data
 */
export function calculateCityAQI(city: any): { aqi: number; level: string; description: string } {
  // If city has pollution data, use it directly
  if (city.pollution && city.pollution > 0) {
    const aqi = Math.round(city.pollution);
    const level = getAQILevel(aqi);
    const description = getAQILevelDescription(aqi);
    return { aqi, level, description };
  }

  // If city has sensors data, calculate from that
  if (city.sensors && Array.isArray(city.sensors)) {
    const result = aggregateAQI({ data: { sensors: city.sensors } });
    if (result.avgAQI >= 0) {
      const aqi = Math.round(result.avgAQI);
      const level = getAQILevel(aqi);
      const description = getAQILevelDescription(aqi);
      return { aqi, level, description };
    }
  }

  // Default fallback
  return { aqi: 0, level: 'unknown', description: 'No data' };
}
