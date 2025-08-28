// Default coordinates for major cities (shared between map components)
export const defaultCoordinates: { [key: string]: [number, number] } = {
  'Warsaw': [52.2297, 21.0122],
  'Kraków': [50.0647, 19.9450],
  'Berlin': [52.5200, 13.4050],
  'Munich': [48.1351, 11.5820],
  'Madrid': [40.4168, -3.7038],
  'Barcelona': [41.3851, 2.1734],
  'Valencia': [39.4699, -0.3763],
  'Paris': [48.8566, 2.3522],
  'Lyon': [45.7640, 4.8357],
  'Marseille': [43.2965, 5.3698],
  'Gdańsk': [54.3520, 18.6466],
  'Wrocław': [51.1079, 17.0385],
  'Poznań': [52.4064, 16.9252],
  'Szczecin': [53.4285, 14.5528],
  'Hamburg': [53.5511, 9.9937],
  'Cologne': [50.9375, 6.9603],
  'Frankfurt': [50.1109, 8.6821],
  'Stuttgart': [48.7758, 9.1829],
  'Düsseldorf': [51.2277, 6.7735],
  'Seville': [37.3891, -5.9845],
  'Zaragoza': [41.6488, -0.8891],
  'Málaga': [36.7213, -4.4217],
  'Bilbao': [43.2627, -2.9253],
  'Nice': [43.7102, 7.2620],
  'Toulouse': [43.6047, 1.4442],
  'Nantes': [47.2184, -1.5536],
  'Strasbourg': [48.5734, 7.7521],
};

/**
 * Fetch coordinates for a city using OpenStreetMap Nominatim
 */
export const fetchCityCoordinates = async (cityName: string, countryName: string): Promise<[number, number] | null> => {
  try {
    const searchQuery = `${cityName}, ${countryName}`;
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&limit=1`
    );

    if (!response.ok) {
      throw new Error('Failed to fetch coordinates');
    }

    const data = await response.json();
    
    if (data && data.length > 0) {
      const [lat, lon] = [parseFloat(data[0].lat), parseFloat(data[0].lon)];
      return [lat, lon];
    }
    
    return null;
      } catch (err) {
      return null;
    }
};
