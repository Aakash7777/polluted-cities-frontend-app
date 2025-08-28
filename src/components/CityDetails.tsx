import React, { useState, useEffect } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, AlertTriangle, BarChart3, MapPin, Calendar, Thermometer } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { apiService, City, PollutionHistory, CityHistoryData, Sensor } from '../services/api';
import { calculateCityAQI } from '../utils/aqiCalculator';
import CityMap from './CityMap';

const CityDetails: React.FC = () => {
  const { cityName } = useParams<{ cityName: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  
  const [city, setCity] = useState<City | null>(null);
  const [historyData, setHistoryData] = useState<CityHistoryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [invalidating, setInvalidating] = useState(false);
  const [showInvalidateModal, setShowInvalidateModal] = useState(false);
  const [invalidateReason, setInvalidateReason] = useState('');
  const [invalidateMessage, setInvalidateMessage] = useState<string | null>(null);
  const [invalidateMessageType, setInvalidateMessageType] = useState<'success' | 'error' | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Get city data from navigation state or fetch it
  useEffect(() => {
    if (location.state?.city) {
      setCity(location.state.city);
      setLoading(false); // Set loading to false since we have the city data
      // Don't call fetchCityHistory here - it will be called when city state is set
    } else if (cityName) {
      // If no state, we need to fetch city data first
      fetchCityData();
    } else {
      setError('No city specified');
      setLoading(false);
    }
  }, [cityName, location.state]);

  // Separate useEffect to fetch history when city is available
  useEffect(() => {
    if (city && !loadingHistory) {
      fetchCityHistory(city.name);
    }
  }, [city]); // Only depend on city, not loadingHistory to avoid infinite loops

  const fetchCityData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Try to fetch city data by searching across all countries
      const countries = ['PL', 'DE', 'ES', 'FR', 'US'];
      let foundCity = null;
      
      for (const country of countries) {
        try {
          const response = await apiService.getCities({
            country: country,
            search: decodeURIComponent(cityName || ''),
            includeBlocked: false,
          });
          
          foundCity = response.data.cities.find(
            (c: any) => c.name.toLowerCase() === decodeURIComponent(cityName || '').toLowerCase()
          );
          
          if (foundCity) {
            break;
          }
        } catch (err) {
          continue;
        }
      }
      
      if (foundCity) {
        setCity(foundCity);
        // fetchCityHistory(foundCity.name); // This is now handled by the separate useEffect
      } else {
        setError('City not found. Please check the city name and try again.');
      }
    } catch (err) {
      setError('Failed to load city data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const fetchCityHistory = async (name: string) => {
    // Prevent duplicate calls
    if (loadingHistory) {
      return;
    }

    try {
      setLoadingHistory(true);
      const response = await apiService.getCityHistory(name);
      
      // Check if we have actual data
      if (response.data && response.data.sensors && response.data.sensors.length > 0) {
        setHistoryData(response.data);
      } else {
        setHistoryData(null); // Explicitly set to null to show no data state
      }
    } catch (err) {
      setHistoryData(null); // Set to null on error to show no data state
      // Don't set error here as the main city data is still available
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleInvalidateCity = async () => {
    if (!city || !invalidateReason.trim()) return;

    try {
      setInvalidating(true);
      setInvalidateMessage(null);
      setInvalidateMessageType(null);

      // Ensure we send ISO country code, not country name
      let codeToSend = city.countryCode as any;
      const isTwoLetterCode = typeof codeToSend === 'string' && /^[A-Z]{2}$/i.test(codeToSend);
      if (!isTwoLetterCode) {
        try {
          const countriesResp = await apiService.getCountries();
          const byName = countriesResp.data.countries.find(
            (c: any) => c.name.toLowerCase() === (city.countryCode || city.country || '').toLowerCase()
          ) || countriesResp.data.countries.find(
            (c: any) => c.name.toLowerCase() === (city.country || '').toLowerCase()
          );
          if (byName) {
            codeToSend = byName.code;
          }
        } catch (e) {
          // Handle error silently
        }
      }

      const response = await apiService.invalidateCity(city.name, String(codeToSend || ''), invalidateReason);
      
      if (response.success) {
        setInvalidateMessage(response.data.message);
        setInvalidateMessageType('success');
        // If city is now blocked, you may choose to redirect after a short delay
        // or keep the modal for user acknowledgment. We'll keep it visible here.
        if (response.data.isBlocked) {
          // Optionally, we could add extra context
          setInvalidateMessage('City has been blocked due to multiple invalid reports');
        }
      }
    } catch (err) {
      setInvalidateMessage('Failed to mark city as invalid. Please try again.');
      setInvalidateMessageType('error');
    } finally {
      setInvalidating(false);
    }
  };

  const getPollutionLevelClass = (level: string) => {
    return `pollution-${level.replace('-', '-')}`;
  };

  const getPollutionLevelDescription = (level: string) => {
    const descriptions = {
      'good': 'Good',
      'moderate': 'Moderate',
      'unhealthy-sensitive': 'Unhealthy for Sensitive Groups',
      'unhealthy': 'Unhealthy',
      'very-unhealthy': 'Very Unhealthy',
      'hazardous': 'Hazardous',
    };
    return descriptions[level as keyof typeof descriptions] || level;
  };

  const getSensorColor = (sensorName: string) => {
    const colors: { [key: string]: string } = {
      'PM2.5': '#ef4444',
      'PM10': '#f97316', 
      'NO₂': '#eab308',
      'O₃': '#22c55e',
      'CO': '#8b5cf6',
      'BC': '#06b6d4',
      'NOx': '#84cc16',
      'NO': '#f59e0b'
    };
    return colors[sensorName] || '#3b82f6';
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading city details...</p>
          <p className="text-sm text-gray-500 mt-2">City: {cityName}</p>
          <button 
            onClick={() => {
              setLoading(false);
              setError('Loading timeout - please check if backend is running');
            }}
            className="mt-4 btn-secondary"
          >
            Stop Loading
          </button>
        </div>
      </div>
    );
  }

  if (error || !city) {
    return (
      <div className="card">
        <div className="text-center">
          <div className="text-red-600 text-lg font-medium mb-2">Error</div>
          <div className="text-gray-600 mb-4">{error || 'City not found'}</div>
          <button
            onClick={() => navigate('/')}
            className="btn-primary"
          >
            Back to Cities
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center">
          <button
            onClick={() => navigate('/')}
            className="mr-4 p-2 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <ArrowLeft className="h-6 w-6" />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{city.name}</h1>
            <p className="text-gray-600">{city.country}</p>
          </div>
        </div>
        
        <button
          onClick={() => setShowInvalidateModal(true)}
          className="btn-danger flex items-center"
        >
          <AlertTriangle className="h-4 w-4 mr-2" />
          Mark as Invalid
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pollution Information */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
            <Thermometer className="h-5 w-5 mr-2" />
            Current Pollution Level
          </h2>
          
          <div className="space-y-4">
            {(() => {
              const aqiData = calculateCityAQI(city);
              return (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-lg font-medium text-gray-700">Air Quality Index (AQI)</span>
                    <span className="text-2xl font-bold text-gray-900">{aqiData.aqi}</span>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-lg font-medium text-gray-700">Level</span>
                    <span
                      className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getPollutionLevelClass(aqiData.level)}`}
                    >
                      {aqiData.description}
                    </span>
                  </div>
                  
                  <div className="bg-gray-50 rounded-lg p-4">
                    <h3 className="font-medium text-gray-900 mb-2">Health Impact</h3>
                    <p className="text-sm text-gray-600">
                      {aqiData.level === 'good' && 'Air quality is considered satisfactory, and air pollution poses little or no risk.'}
                      {aqiData.level === 'moderate' && 'Air quality is acceptable; however, some pollutants may be a concern for a small number of people.'}
                      {aqiData.level === 'unhealthy-sensitive' && 'Members of sensitive groups may experience health effects. The general public is not likely to be affected.'}
                      {aqiData.level === 'unhealthy' && 'Some members of the general public may experience health effects; members of sensitive groups may experience more serious effects.'}
                      {aqiData.level === 'very-unhealthy' && 'Health alert: everyone may experience more serious health effects.'}
                      {aqiData.level === 'hazardous' && 'Health warning of emergency conditions: everyone is more likely to be affected.'}
                    </p>
                  </div>
                </>
              );
            })()}
          </div>
        </div>

        {/* Map Placeholder */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
            <MapPin className="h-5 w-5 mr-2" />
            Location
          </h2>
          
          <CityMap cityName={city.name} countryName={city.country} />
        </div>
      </div>

      {/* Pollution History Chart */}
      <div className="card">
        <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
          <BarChart3 className="h-5 w-5 mr-2" />
          Pollution History (Last 7 Days)
        </h2>
        
        {loadingHistory ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading pollution history...</p>
          </div>
        ) : historyData ? (
          <div className="space-y-6">
            {/* Sensor Charts */}
            {historyData.sensors.map((sensor, sensorIndex) => (
              <div key={sensor.id} className="border border-gray-200 rounded-lg p-4">
                <h3 className="text-lg font-medium text-gray-900 mb-3">
                  {sensor.displayName} ({sensor.units})
                </h3>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={sensor.measurements}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="date" 
                      tickFormatter={formatDate}
                      tick={{ fontSize: 12 }}
                    />
                    <YAxis 
                      label={{ value: sensor.units, angle: -90, position: 'insideLeft' }}
                      tick={{ fontSize: 12 }}
                    />
                    <Tooltip 
                      labelFormatter={formatDate}
                      formatter={(value: any) => [`${value} ${sensor.units}`, sensor.displayName]}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="value" 
                      stroke={getSensorColor(sensor.displayName)}
                      strokeWidth={3}
                      dot={{ fill: getSensorColor(sensor.displayName), strokeWidth: 2, r: 4 }}
                      activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
                
                {/* Sensor Statistics */}
                <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <div className="text-sm text-gray-600">Average</div>
                    <div className="text-lg font-semibold">
                      {sensor.measurements[0]?.summary?.avg?.toFixed(3) || 'N/A'} {sensor.units}
                    </div>
                  </div>
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <div className="text-sm text-gray-600">Max</div>
                    <div className="text-lg font-semibold">
                      {sensor.measurements[0]?.summary?.max?.toFixed(3) || 'N/A'} {sensor.units}
                    </div>
                  </div>
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <div className="text-sm text-gray-600">Min</div>
                    <div className="text-lg font-semibold">
                      {sensor.measurements[0]?.summary?.min?.toFixed(3) || 'N/A'} {sensor.units}
                    </div>
                  </div>
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <div className="text-sm text-gray-600">Coverage</div>
                    <div className="text-lg font-semibold">
                      {sensor.measurements[0]?.coverage?.percentComplete || 'N/A'}%
                    </div>
                  </div>
                </div>
              </div>
            ))}
            
            {/* Enhanced History Table */}
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-3">Daily Measurements</h3>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="table-header">Date</th>
                      {historyData.sensors.map((sensor) => (
                        <th key={sensor.id} className="table-header">
                          {sensor.displayName} ({sensor.units})
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {historyData.sensors[0]?.measurements.map((_, dayIndex) => (
                      <tr key={dayIndex}>
                        <td className="table-cell">
                          <div className="flex items-center">
                            <Calendar className="h-4 w-4 text-gray-400 mr-2" />
                            {formatDate(historyData.sensors[0].measurements[dayIndex].date)}
                          </div>
                        </td>
                        {historyData.sensors.map((sensor) => (
                          <td key={sensor.id} className="table-cell font-medium">
                            {sensor.measurements[dayIndex]?.value?.toFixed(3) || 'N/A'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Data Source Info */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-blue-800">
                    Data Source: OpenAQ API (Last 7 Days)
                  </h3>
                  <div className="mt-2 text-sm text-blue-700">
                    <p className="mt-1">Date range: {historyData.dateRange.from} to {historyData.dateRange.to}</p>
                    <p className="mt-1">Total data points: {historyData.dataPoints}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-12">
            <BarChart3 className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No history data available</h3>
            <p className="mt-1 text-sm text-gray-500">
              Pollution history data is not available for this city.
            </p>
            {city && (
              <button
                onClick={() => fetchCityHistory(city.name)}
                disabled={loadingHistory}
                className="mt-4 btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loadingHistory ? 'Loading...' : 'Refresh History Data'}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Wikipedia Description */}
      <div className="card">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">About {city.name}</h2>
        <div className="prose max-w-none">
          <p className="text-gray-700 leading-relaxed">
            {city.description}
          </p>
        </div>
      </div>

      {/* Invalidate City Modal */}
      {showInvalidateModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-[2000]">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white z-[2100]">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Mark {city.name} as Invalid
              </h3>
              <p className="text-sm text-gray-600 mb-4">
                Please provide a reason for marking this city as invalid. After 3 reports, the city will be blocked from search results.
              </p>

              {invalidateMessage && (
                <div className={`${invalidateMessageType === 'success' ? 'bg-green-50 text-green-800 border-green-200' : 'bg-red-50 text-red-800 border-red-200'} border rounded-md px-3 py-2 mb-3 text-sm`}>
                  {invalidateMessage}
                </div>
              )}
              
              <textarea
                value={invalidateReason}
                onChange={(e) => setInvalidateReason(e.target.value)}
                placeholder="Enter reason for marking as invalid..."
                className="input-field h-24 resize-none"
                rows={3}
              />
              
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => {
                    setShowInvalidateModal(false);
                    setInvalidateReason('');
                    setInvalidateMessage(null);
                    setInvalidateMessageType(null);
                  }}
                  className="btn-secondary"
                  disabled={invalidating}
                >
                  Cancel
                </button>
                <button
                  onClick={handleInvalidateCity}
                  disabled={invalidating || !invalidateReason.trim()}
                  className="btn-danger"
                >
                  {invalidating ? 'Marking...' : 'Mark as Invalid'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CityDetails;
