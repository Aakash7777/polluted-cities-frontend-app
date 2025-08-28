# Polluted Cities Frontend

A React-based frontend application for the Polluted Cities Dashboard, providing an interactive interface to view air quality data for cities around the world.

## Features

- **Interactive Map**: View cities on a map with pollution markers
- **City List**: Browse cities with pagination and search functionality
- **City Details**: Detailed view with pollution history graphs
- **Invalid Cities Management**: View and manage blocked cities
- **Real-time Data**: Live air quality data from OpenAQ API
- **Responsive Design**: Works on desktop and mobile devices

## Technology Stack

- **React 18** with TypeScript
- **React Router** for navigation
- **Axios** for API communication
- **Leaflet** for interactive maps
- **Recharts** for data visualization
- **Tailwind CSS** for styling
- **Lucide React** for icons

## API Integration

The frontend connects to the backend API at `https://polluted-cities-app.onrender.com` for:
- City data retrieval
- Country information
- Pollution history
- Invalid cities management

## Development

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm start

# Build for production
npm run build

# Run tests
npm test
```

### Environment Variables

Create a `.env` file in the root directory:

```env
REACT_APP_API_URL=https://polluted-cities-app.onrender.com
```

## Deployment

### Render Deployment

This application is configured for deployment on Render:

1. **Static Site**: Deployed as a static site service
2. **Build Command**: `npm install && npm run build`
3. **Publish Directory**: `./build`
4. **Environment Variables**: Configured via `render.yaml`

### Manual Deployment

1. Build the application:
   ```bash
   npm run build
   ```

2. Deploy the `build` folder to your static hosting service

## Project Structure

```
src/
├── components/          # React components
│   ├── CitiesList.tsx   # Main cities list and map
│   ├── CityDetails.tsx  # City detail view
│   ├── CityMap.tsx      # Interactive map component
│   └── InvalidCities.tsx # Invalid cities management
├── services/            # API services
│   └── api.ts          # API client and types
├── utils/              # Utility functions
│   ├── aqiCalculator.ts # AQI calculation logic
│   └── coordinates.ts   # Geocoding utilities
└── App.tsx             # Main application component
```

## API Endpoints

The frontend consumes the following backend endpoints:

- `GET /api/cities` - Get cities with pagination and filtering
- `GET /api/countries` - Get available countries
- `GET /api/cities/history/:cityName` - Get city pollution history
- `GET /api/cities/invalid` - Get invalid/blocked cities
- `POST /api/cities/:cityName/invalidate` - Mark city as invalid

## Features

### Cities List
- Split layout with list and map view
- Pagination (10 items per page)
- Country filtering
- Search functionality
- AQI calculation and display

### Interactive Map
- City markers with pollution data
- Popup information
- Country-based centering
- Coordinate caching for performance

### City Details
- Pollution history graphs
- Sensor data visualization
- "Mark as Invalid" functionality
- Loading states

### Invalid Cities
- Read-only view of blocked cities
- Country-based filtering
- Tab-based navigation

## Performance Optimizations

- **Coordinate Caching**: Prevents duplicate geocoding requests
- **Request Deduplication**: Avoids duplicate API calls
- **Lazy Loading**: Components load on demand
- **Caching**: Browser caching for static assets

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Author

Aakash Sinha

---

**Deployed at**: [https://polluted-cities-frontend.onrender.com](https://polluted-cities-frontend.onrender.com)
**Backend API**: [https://polluted-cities-app.onrender.com](https://polluted-cities-app.onrender.com)
