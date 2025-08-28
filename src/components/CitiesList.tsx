import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, MapPin, ChevronLeft, ChevronRight, Globe, Filter } from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { apiService, City, Country } from '../services/api';
import { defaultCoordinates, fetchCityCoordinates } from '../utils/coordinates';
import { calculateCityAQI } from '../utils/aqiCalculator';

// Fix for default markers in Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

// Country center coordinates for map centering
const countryCenters: { [key: string]: [number, number] } = {
  'US': [39.8283, -98.5795], // United States
  'PL': [51.9194, 19.1451],  // Poland
  'DE': [51.1657, 10.4515],  // Germany
  'ES': [40.4637, -3.7492],  // Spain
  'FR': [46.2276, 2.2137],   // France
  'IT': [41.8719, 12.5674],  // Italy
  'GB': [55.3781, -3.4360],  // United Kingdom
  'NL': [52.1326, 5.2913],   // Netherlands
  'BE': [50.8503, 4.3517],   // Belgium
  'CH': [46.8182, 8.2275],   // Switzerland
  'AT': [47.5162, 14.5501],  // Austria
  'CZ': [49.8175, 15.4730],  // Czech Republic
  'HU': [47.1625, 19.5033],  // Hungary
  'SK': [48.6690, 19.6990],  // Slovakia
  'SI': [46.1512, 14.9955],  // Slovenia
  'HR': [45.1000, 15.2000],  // Croatia
  'RO': [45.9432, 24.9668],  // Romania
  'BG': [42.7339, 25.4858],  // Bulgaria
  'GR': [39.0742, 21.8243],  // Greece
  'PT': [39.3999, -8.2245],  // Portugal
  'IE': [53.1424, -7.6921],  // Ireland
  'DK': [56.2639, 9.5018],   // Denmark
  'SE': [60.1282, 18.6435],  // Sweden
  'NO': [60.4720, 8.4689],   // Norway
  'FI': [61.9241, 25.7482],  // Finland
  'EE': [58.5953, 25.0136],  // Estonia
  'LV': [56.8796, 24.6032],  // Latvia
  'LT': [55.1694, 23.8813],  // Lithuania
};

const CitiesList: React.FC = () => {
  const navigate = useNavigate();
  const [cities, setCities] = useState<City[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCountry, setSelectedCountry] = useState('US');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCities, setTotalCities] = useState(0);
  const [countries, setCountries] = useState<Country[]>([]);
  const [loadingCountries, setLoadingCountries] = useState(true);
  const [cityCoordinates, setCityCoordinates] = useState<{ [key: string]: [number, number] }>({});
  const [mapCenter, setMapCenter] = useState<[number, number]>([40.7128, -74.0060]); // Default to NYC
  const [mapZoom, setMapZoom] = useState(4);
  const [isLoadingCities, setIsLoadingCities] = useState(false);
  const [isLoadingCoordinates, setIsLoadingCoordinates] = useState(false);
  
  // Refs to prevent double requests and manage coordinate fetching
  const coordinateCache = useRef<{ [key: string]: [number, number] }>({});
  const pendingRequests = useRef<{ [key: string]: Promise<[number, number] | null> }>({});
  const abortController = useRef<AbortController | null>(null);

  // Fetch cities data
  const fetchCities = useCallback(async () => {
    try {
      setIsLoadingCities(true);
      setError(null);
      
      const response = await apiService.getCities({
        country: selectedCountry,
        page: currentPage,
        limit: 10,
        search: searchTerm || undefined,
        includeBlocked: false,
      });

      setCities(response.data.cities);
      setTotalPages(response.data.pagination.totalPages);
      setTotalCities(response.data.pagination.total);
    } catch (err) {
      setError('Failed to load cities. Please try again.');
    } finally {
      setIsLoadingCities(false);
      setLoading(false);
    }
  }, [selectedCountry, currentPage, searchTerm]);

  // Fetch coordinates for a single city with caching and deduplication
  const fetchCityCoordinate = useCallback(async (cityName: string, countryName: string): Promise<[number, number] | null> => {
    const cacheKey = `${cityName}-${countryName}`;
    
    // Check cache first
    if (coordinateCache.current[cacheKey]) {
      return coordinateCache.current[cacheKey];
    }
    
    // Check if request is already pending
    if (pendingRequests.current[cacheKey] !== undefined) {
      return pendingRequests.current[cacheKey];
    }
    
    // Check default coordinates
    const defaultCoords = defaultCoordinates[cityName];
    if (defaultCoords) {
      coordinateCache.current[cacheKey] = defaultCoords;
      return defaultCoords;
    }
    
    // Create new request
    const request = fetchCityCoordinates(cityName, countryName).then(coords => {
      if (coords) {
        coordinateCache.current[cacheKey] = coords;
      }
      delete pendingRequests.current[cacheKey];
      return coords;
    }).catch(err => {
      delete pendingRequests.current[cacheKey];
      return null;
    });
    
    pendingRequests.current[cacheKey] = request;
    return request;
  }, []);

  // Fetch coordinates for cities with progressive updates
  const fetchCityCoordinatesForList = useCallback(async (citiesList: City[]) => {
    // Cancel any ongoing requests
    if (abortController.current) {
      abortController.current.abort();
    }
    abortController.current = new AbortController();
    
    setIsLoadingCoordinates(true);
    
    // Don't set any coordinates initially - wait for all requests to complete
    const citiesNeedingCoordinates: City[] = [];
    
    for (const city of citiesList) {
      const cacheKey = `${city.name}-${city.country}`;
      
      // Check cache first
      if (coordinateCache.current[cacheKey]) {
        continue; // Skip cities that are already cached
      }
      
      // Check default coordinates
      const defaultCoords = defaultCoordinates[city.name];
      if (defaultCoords) {
        coordinateCache.current[cacheKey] = defaultCoords;
        continue; // Skip cities with default coordinates
      }
      
      // Add to list for async fetching
      citiesNeedingCoordinates.push(city);
    }
    
    // Fetch coordinates for cities not in cache
    if (citiesNeedingCoordinates.length > 0) {
      const coordinatePromises = citiesNeedingCoordinates.map(async (city) => {
        try {
          const coords = await fetchCityCoordinate(city.name, city.country);
          return { cityName: city.name, coords };
        } catch (err) {
          return { cityName: city.name, coords: null };
        }
      });
      
      // Wait for all requests to complete
      const results = await Promise.all(coordinatePromises);
      
      // Build final coordinates object with all cities
      const finalCoordinates: { [key: string]: [number, number] } = {};
      
      // Add cached and default coordinates
      for (const city of citiesList) {
        const cacheKey = `${city.name}-${city.country}`;
        if (coordinateCache.current[cacheKey]) {
          finalCoordinates[city.name] = coordinateCache.current[cacheKey];
        }
      }
      
      // Add newly fetched coordinates
      for (const result of results) {
        if (result.coords) {
          finalCoordinates[result.cityName] = result.coords;
        }
      }
      
      // Set all coordinates at once
      setCityCoordinates(finalCoordinates);
      
      // Update map center and zoom based on all available coordinates
      const allValidCoordinates = Object.values(finalCoordinates).filter(coord => coord !== null);
      if (allValidCoordinates.length > 0) {
        const avgLat = allValidCoordinates.reduce((sum, coord) => sum + coord[0], 0) / allValidCoordinates.length;
        const avgLng = allValidCoordinates.reduce((sum, coord) => sum + coord[1], 0) / allValidCoordinates.length;
        setMapCenter([avgLat, avgLng]);
        setMapZoom(allValidCoordinates.length > 1 ? 6 : 10);
      }
    } else {
      // All cities have cached/default coordinates
      const finalCoordinates: { [key: string]: [number, number] } = {};
      for (const city of citiesList) {
        const cacheKey = `${city.name}-${city.country}`;
        if (coordinateCache.current[cacheKey]) {
          finalCoordinates[city.name] = coordinateCache.current[cacheKey];
        }
      }
      setCityCoordinates(finalCoordinates);
      
      // Update map center and zoom
      const allValidCoordinates = Object.values(finalCoordinates).filter(coord => coord !== null);
      if (allValidCoordinates.length > 0) {
        const avgLat = allValidCoordinates.reduce((sum, coord) => sum + coord[0], 0) / allValidCoordinates.length;
        const avgLng = allValidCoordinates.reduce((sum, coord) => sum + coord[1], 0) / allValidCoordinates.length;
        setMapCenter([avgLat, avgLng]);
        setMapZoom(allValidCoordinates.length > 1 ? 6 : 10);
      }
    }
    
    setIsLoadingCoordinates(false);
  }, [fetchCityCoordinate, selectedCountry]);

  // Center map to selected country
  const centerMapToCountry = useCallback((countryCode: string) => {
    const countryCenter = countryCenters[countryCode];
    if (countryCenter) {
      setMapCenter(countryCenter);
      setMapZoom(5); // Zoom level appropriate for country view
    }
  }, []);

  // Get pollution level color class
  const getPollutionLevelClass = (level: string) => {
    return `pollution-${level.replace('-', '-')}`;
  };

  // Fetch countries on component mount
  useEffect(() => {
    const fetchCountries = async () => {
      try {
        setLoadingCountries(true);
        const response = await apiService.getCountries();
        setCountries(response.data.countries);
      } catch (err) {
        // Fallback to default countries if API fails
        setCountries([
          { code: 'US', name: 'United States' },
          { code: 'PL', name: 'Poland' },
          { code: 'DE', name: 'Germany' },
          { code: 'ES', name: 'Spain' },
          { code: 'FR', name: 'France' },
        ]);
      } finally {
        setLoadingCountries(false);
      }
    };

    fetchCountries();
  }, []);

  // Fetch cities when dependencies change
  useEffect(() => {
    fetchCities();
  }, [fetchCities]);

  // Fetch coordinates when cities change
  useEffect(() => {
    if (cities.length > 0) {
      fetchCityCoordinatesForList(cities);
    }
  }, [cities, fetchCityCoordinatesForList]);

  // Handle search with debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrentPage(1); // Reset to first page when searching
    }, 500);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Handle country change
  const handleCountryChange = (countryCode: string) => {
    setSelectedCountry(countryCode);
    setCurrentPage(1);
    centerMapToCountry(countryCode);
  };

  // Handle page change
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  // Navigate to city details
  const handleCityClick = (city: City) => {
    navigate(`/city/${encodeURIComponent(city.name)}`, {
      state: { city, countryCode: city.countryCode }
    });
  };

  // Handle map marker click
  const handleMapMarkerClick = (city: City) => {
    handleCityClick(city);
  };

  if (loading && cities.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card">
        <div className="text-center">
          <div className="text-red-600 text-lg font-medium mb-2">Error</div>
          <div className="text-gray-600 mb-4">{error}</div>
          <button
            onClick={fetchCities}
            className="btn-primary"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Polluted Cities</h1>
          <p className="mt-2 text-gray-600">
            Showing {cities.length} of {totalCities} cities in {countries.find(c => c.code === selectedCountry)?.name}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="flex flex-col sm:flex-row gap-4">
          {/* Country Filter */}
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Globe className="inline h-4 w-4 mr-1" />
              Country
            </label>
            <select
              value={selectedCountry}
              onChange={(e) => handleCountryChange(e.target.value)}
              className="input-field"
              disabled={loadingCountries}
            >
              {loadingCountries ? (
                <option>Loading countries...</option>
              ) : (
                countries.map((country) => (
                  <option key={country.code} value={country.code}>
                    {country.name}
                  </option>
                ))
              )}
            </select>
          </div>

          {/* Search */}
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Search className="inline h-4 w-4 mr-1" />
              Search Cities
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by city name..."
                className="input-field pl-10"
                disabled={isLoadingCities}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Main Content - Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 relative">
        {/* Left Side - Cities Table */}
        <div className="card relative">
          {/* Loading overlay for cities - positioned absolutely with highest z-index */}
          {isLoadingCities && (
            <div className="absolute inset-0 bg-white bg-opacity-90 flex items-center justify-center z-[9999] rounded-lg">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto mb-2"></div>
                <p className="text-sm text-gray-600">Loading cities...</p>
              </div>
            </div>
          )}
          
          <div className="overflow-x-auto relative">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="table-header">City</th>
                  <th className="table-header">AQI</th>
                  <th className="table-header">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {cities.map((city, index) => {
                  const aqiData = calculateCityAQI(city);
                  return (
                    <tr
                      key={`${city.name}-${city.countryCode}-${index}`}
                      className="hover:bg-gray-50 transition-colors"
                    >
                      <td className="table-cell">
                        <div className="font-medium text-gray-900">{city.name}</div>
                        <div className="text-sm text-gray-500">{city.country}</div>
                      </td>
                      <td className="table-cell">
                        <div className="flex items-center">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getPollutionLevelClass(aqiData.level)}`}
                          >
                            {aqiData.aqi} AQI
                          </span>
                          <span className="ml-2 text-xs text-gray-500">
                            {aqiData.description}
                          </span>
                        </div>
                      </td>
                      <td className="table-cell">
                        <button
                          onClick={() => handleCityClick(city)}
                          className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 transition-colors"
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Empty State */}
          {cities.length === 0 && !loading && !isLoadingCities && (
            <div className="text-center py-12">
              <MapPin className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No cities found</h3>
              <p className="mt-1 text-sm text-gray-500">
                {searchTerm ? 'Try adjusting your search terms.' : 'No cities available for the selected country.'}
              </p>
            </div>
          )}
        </div>

        {/* Right Side - Map */}
        <div className="card p-0 overflow-hidden relative">
          <div className="h-96 lg:h-full min-h-[400px]">
            {!isLoadingCoordinates && Object.keys(cityCoordinates).length > 0 ? (
              <MapContainer
                center={mapCenter}
                zoom={mapZoom}
                style={{ height: '100%', width: '100%' }}
                zoomControl={true}
                scrollWheelZoom={true}
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                {cities.map((city, index) => {
                  const coordinates = cityCoordinates[city.name];
                  if (!coordinates) return null;
                  
                  const aqiData = calculateCityAQI(city);
                  
                  return (
                    <Marker 
                      key={`${city.name}-${index}`} 
                      position={coordinates}
                      eventHandlers={{
                        click: () => handleMapMarkerClick(city)
                      }}
                    >
                      <Popup>
                        <div className="text-center">
                          <strong className="text-lg">{city.name}</strong>
                          <br />
                          <span className="text-gray-600">{city.country}</span>
                          <br />
                          <div className="mt-1">
                            <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getPollutionLevelClass(aqiData.level)}`}>
                              {aqiData.aqi} AQI
                            </span>
                          </div>
                          <button
                            onClick={() => handleCityClick(city)}
                            className="mt-2 inline-flex items-center px-2 py-1 border border-transparent text-xs font-medium rounded text-white bg-primary-600 hover:bg-primary-700"
                          >
                            View Details
                          </button>
                        </div>
                      </Popup>
                    </Marker>
                  );
                })}
              </MapContainer>
            ) : (
              <div className="h-full flex items-center justify-center bg-gray-50">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto mb-2"></div>
                  <p className="text-gray-600">
                    {isLoadingCoordinates ? 'Loading map markers...' : 'No map data available'}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <div className="flex-1 flex justify-between sm:hidden">
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1 || isLoadingCities}
              className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages || isLoadingCities}
              className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
          <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
            <div>
              <p className="text-sm text-gray-700">
                Showing page <span className="font-medium">{currentPage}</span> of{' '}
                <span className="font-medium">{totalPages}</span>
              </p>
            </div>
            <div>
              <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
                <button
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1 || isLoadingCities}
                  className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                
                {/* Page numbers */}
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  const page = Math.max(1, Math.min(totalPages - 4, currentPage - 2)) + i;
                  return (
                    <button
                      key={page}
                      onClick={() => handlePageChange(page)}
                      disabled={isLoadingCities}
                      className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                        page === currentPage
                          ? 'z-10 bg-primary-50 border-primary-500 text-primary-600'
                          : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                      } disabled:opacity-50 disabled:cursor-not-allowed`}
                    >
                      {page}
                    </button>
                  );
                })}
                
                <button
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages || isLoadingCities}
                  className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </nav>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CitiesList;
