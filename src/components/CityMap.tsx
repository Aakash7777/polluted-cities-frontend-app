import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { defaultCoordinates, fetchCityCoordinates } from '../utils/coordinates';

// Fix for default markers in Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

interface CityMapProps {
  cityName: string;
  countryName: string;
  className?: string;
}

const CityMap: React.FC<CityMapProps> = ({ cityName, countryName, className = "h-64" }) => {
  const [coordinates, setCoordinates] = useState<[number, number] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCoordinates = async () => {
      try {
        setLoading(true);
        setError(null);

        // First try to get coordinates from the default list
        const defaultCoords = defaultCoordinates[cityName];
        if (defaultCoords) {
          setCoordinates(defaultCoords);
          setLoading(false);
          return;
        }

        // If not in default list, try to geocode using Nominatim (OpenStreetMap)
        const coords = await fetchCityCoordinates(cityName, countryName);
        if (coords) {
          setCoordinates(coords);
        } else {
          throw new Error('City not found');
        }
          } catch (err) {
      setError('Unable to load map for this city');
    } finally {
      setLoading(false);
    }
    };

    fetchCoordinates();
  }, [cityName, countryName]);

  if (loading) {
    return (
      <div className={`${className} bg-gray-200 rounded-lg flex items-center justify-center`}>
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto mb-2"></div>
          <p className="text-sm text-gray-600">Loading map...</p>
        </div>
      </div>
    );
  }

  if (error || !coordinates) {
    return (
      <div className={`${className} bg-gray-200 rounded-lg flex items-center justify-center`}>
        <div className="text-center">
          <div className="text-gray-500 mb-2">Map</div>
          <p className="text-gray-600">Map of {cityName}</p>
          <p className="text-sm text-gray-400">{error || 'Map not available'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`${className} rounded-lg overflow-hidden border border-gray-200`}>
      <MapContainer
        center={coordinates}
        zoom={12}
        style={{ height: '100%', width: '100%' }}
        zoomControl={true}
        scrollWheelZoom={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Marker position={coordinates}>
          <Popup>
            <div className="text-center">
              <strong>{cityName}</strong>
              <br />
              {countryName}
            </div>
          </Popup>
        </Marker>
      </MapContainer>
    </div>
  );
};

export default CityMap;
