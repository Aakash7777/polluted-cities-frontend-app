import React, { useState, useEffect } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { apiService } from '../services/api';

interface InvalidCity {
  cityName: string;
  countryCode: string;
  invalidCount: number;
  isBlocked: boolean;
  lastMarkedAt: string;
}

interface InvalidCitiesResponse {
  success: boolean;
  data: {
    cities: InvalidCity[];
    total: number;
    blockedCount: number;
  };
  metadata: {
    timestamp: string;
    filters: {
      blockedOnly: boolean;
      country?: string;
    };
  };
}

const InvalidCities: React.FC = () => {
  const [invalidCities, setInvalidCities] = useState<InvalidCity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCountry, setSelectedCountry] = useState<string>('');
  const [countries, setCountries] = useState<Array<{ code: string; name: string }>>([]);

  // Fetch invalid cities
  const fetchInvalidCities = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response: InvalidCitiesResponse = await apiService.getInvalidCities({
        blocked: true,
        country: selectedCountry || undefined,
      });
      
      setInvalidCities(response.data.cities);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to fetch invalid cities');
    } finally {
      setLoading(false);
    }
  };

  // Fetch countries for filter
  const fetchCountries = async () => {
    try {
      const response = await apiService.getCountries();
      setCountries(response.data.countries);
    } catch (err) {
      // Handle error silently
    }
  };



  // Load data on component mount
  useEffect(() => {
    fetchCountries();
  }, []);

  useEffect(() => {
    fetchInvalidCities();
  }, [selectedCountry]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusBadge = (isBlocked: boolean, invalidCount: number) => {
    if (isBlocked) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
          <AlertTriangle className="h-3 w-3 mr-1" />
          Blocked
        </span>
      );
    } else {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
          Invalid ({invalidCount})
        </span>
      );
    }
  };

  if (loading && invalidCities.length === 0) {
    return (
      <div className="card">
        <div className="flex items-center justify-center py-12">
          <RefreshCw className="h-8 w-8 animate-spin text-primary-600" />
          <span className="ml-3 text-gray-600">Loading invalid cities...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="card">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Invalid Cities</h1>
            <p className="mt-1 text-sm text-gray-500">
              Manage cities that have been marked as invalid or blocked
            </p>
          </div>
          <button
            onClick={fetchInvalidCities}
            disabled={loading}
            className="btn-secondary flex items-center"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="flex flex-wrap gap-4 items-center">
          <div className="flex items-center">
            <label htmlFor="countryFilter" className="text-sm text-gray-700 mr-2">
              Country:
            </label>
            <select
              id="countryFilter"
              value={selectedCountry}
              onChange={(e) => setSelectedCountry(e.target.value)}
              className="border border-gray-300 rounded-md px-3 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            >
              <option value="">All Countries</option>
              {countries.map((country) => (
                <option key={country.code} value={country.code}>
                  {country.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="card bg-red-50 border-red-200">
          <div className="flex items-center">
            <AlertTriangle className="h-5 w-5 text-red-400 mr-2" />
            <span className="text-red-800">{error}</span>
          </div>
        </div>
      )}

      {/* Cities Table */}
      <div className="card">
        {invalidCities.length === 0 ? (
          <div className="text-center py-12">
            <AlertTriangle className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No invalid cities found</h3>
            <p className="mt-1 text-sm text-gray-500">
              No cities are currently blocked.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="table-header">City</th>
                  <th className="table-header">Country</th>
                  <th className="table-header">Status</th>
                  <th className="table-header">Invalid Reports</th>
                  <th className="table-header">Last Marked</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {invalidCities.map((city, index) => (
                  <tr key={`${city.cityName}-${city.countryCode}-${index}`} className="hover:bg-gray-50">
                    <td className="table-cell">
                      <div className="font-medium text-gray-900">{city.cityName}</div>
                    </td>
                    <td className="table-cell">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                        {city.countryCode}
                      </span>
                    </td>
                    <td className="table-cell">
                      {getStatusBadge(city.isBlocked, city.invalidCount)}
                    </td>
                    <td className="table-cell">
                      <span className="text-sm text-gray-900">{city.invalidCount}</span>
                    </td>
                    <td className="table-cell">
                      <span className="text-sm text-gray-500">
                        {formatDate(city.lastMarkedAt)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Summary */}
      {invalidCities.length > 0 && (
        <div className="card bg-gray-50">
          <div className="text-sm text-gray-600">
            <p>Total invalid cities: <span className="font-medium">{invalidCities.length}</span></p>
            <p>Blocked cities: <span className="font-medium">
              {invalidCities.filter(city => city.isBlocked).length}
            </span></p>
          </div>
        </div>
      )}
    </div>
  );
};

export default InvalidCities;
