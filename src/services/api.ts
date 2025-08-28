import axios from 'axios';

// API base URL - adjust this to match your backend URL
const API_BASE_URL = process.env.REACT_APP_API_URL || 'https://polluted-cities-app.onrender.com';

// Create axios instance with default configuration
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000, // Increased to 30 seconds to account for external API calls
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor for logging
api.interceptors.request.use(
  (config) => {
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for logging
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Types for API responses
export interface City {
  name: string;
  country: string;
  countryCode: string;
  pollution: number;
  description: string;
  aqiLevel: string;
}

export interface PollutionHistory {
  date: string;
  aqi_value: number;
  level: string;
  created_at?: string;
  parameters?: {
    pm10: number;
    pm2_5: number;
    no2: number;
    o3: number;
  };
  record_count?: number;
}

export interface SensorMeasurement {
  date: string;
  value: number;
  parameter: string;
  units: string;
  summary: {
    min: number;
    max: number;
    avg: number;
    median: number;
  };
  coverage: {
    percentComplete: number;
    percentCoverage: number;
  };
}

export interface Sensor {
  id: number;
  name: string;
  units: string;
  displayName: string;
  dataPoints: number;
  measurements: SensorMeasurement[];
}

export interface CityHistoryData {
  city: string;
  country: string;
  countryCode: string;
  coordinates: {
    latitude: number;
    longitude: number;
  };
  sensors: Sensor[];
  dataPoints: number;
  dateRange: {
    from: string;
    to: string;
  };
}

export interface CitiesResponse {
  success: boolean;
  data: {
    cities: City[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
    filters: {
      country: string;
      search?: string;
    };
  };
  metadata: {
    timestamp: string;
    version: string;
  };
}

export interface CityHistoryResponse {
  success: boolean;
  data: CityHistoryData;
  metadata: {
    timestamp: string;
    days: number;
    recordsCount: number;
  };
}

export interface Country {
  code: string;
  name: string;
  datetimeFirst?: string;
  datetimeLast?: string;
}

export interface CountriesResponse {
  success: boolean;
  data: {
    countries: Country[];
    total: number;
  };
  metadata: {
    timestamp: string;
    version: string;
  };
}

export interface InvalidateCityResponse {
  success: boolean;
  data: {
    cityName: string;
    countryCode: string;
    invalidCount: number;
    isBlocked: boolean;
    message: string;
  };
  metadata: {
    timestamp: string;
  };
}

// API service class
class ApiService {
  /**
   * Fetch cities data with optional filters
   */
  async getCities(params: {
    country?: string;
    page?: number;
    limit?: number;
    search?: string;
    includeBlocked?: boolean;
  } = {}): Promise<CitiesResponse> {
    try {
      const queryParams = new URLSearchParams();
      
      if (params.country) queryParams.append('country', params.country);
      if (params.page) queryParams.append('page', params.page.toString());
      if (params.limit) queryParams.append('limit', params.limit.toString());
      if (params.search) queryParams.append('search', params.search);
      if (params.includeBlocked) queryParams.append('includeBlocked', 'true');
      
      const response = await api.get(`/api/cities?${queryParams.toString()}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Fetch pollution history for a specific city (last 7 days)
   */
  async getCityHistory(cityName: string): Promise<CityHistoryResponse> {
    const encodedCityName = encodeURIComponent(cityName);
    const response = await api.get(`/api/cities/history/${encodedCityName}`);
    return response.data;
  }

  /**
   * Mark a city as invalid
   */
  async invalidateCity(cityName: string, countryCode: string, reason?: string): Promise<InvalidateCityResponse> {
    const encodedCityName = encodeURIComponent(cityName);
    const response = await api.post(`/api/cities/${encodedCityName}/invalidate`, {
      countryCode,
      reason,
    });
    return response.data;
  }

  /**
   * Get list of invalid/blocked cities
   */
  async getInvalidCities(params: {
    blocked?: boolean;
    country?: string;
  } = {}): Promise<any> {
    const queryParams = new URLSearchParams();
    
    if (params.blocked !== undefined) queryParams.append('blocked', params.blocked.toString());
    if (params.country) queryParams.append('country', params.country);
    
    const response = await api.get(`/api/cities/invalid?${queryParams.toString()}`);
    return response.data;
  }

  /**
   * Remove city from invalid list
   */
  async removeInvalidCity(cityName: string, countryCode: string): Promise<any> {
    const encodedCityName = encodeURIComponent(cityName);
    const response = await api.delete(`/api/cities/${encodedCityName}/invalidate`, {
      data: { countryCode }
    });
    return response.data;
  }

  /**
   * Get application statistics
   */
  async getStats(): Promise<any> {
    const response = await api.get('/api/stats');
    return response.data;
  }

  /**
   * Get all available countries
   */
  async getCountries(): Promise<CountriesResponse> {
    try {
      const response = await api.get('/api/countries');
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Health check
   */
  async healthCheck(): Promise<any> {
    const response = await api.get('/health');
    return response.data;
  }
}

// Export singleton instance
export const apiService = new ApiService();
export default apiService;
