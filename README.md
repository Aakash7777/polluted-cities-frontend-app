# Polluted Cities Frontend

A modern React TypeScript application for displaying and managing polluted cities data. Built with React, TypeScript, Tailwind CSS, and Recharts for data visualization.

## Features

### 🏙️ Cities List Page
- **Interactive Table**: Display cities with pollution levels, country information, and Wikipedia descriptions
- **Search & Filter**: Real-time search functionality for city names
- **Country Filtering**: Filter cities by country (Poland, Germany, Spain, France)
- **Pagination**: Navigate through large datasets with server-side pagination
- **Map Integration**: Placeholder for map components (ready for Google Maps/Mapbox integration)
- **Responsive Design**: Works seamlessly on desktop, tablet, and mobile devices

### 📊 City Details Page
- **Pollution History**: Interactive charts showing 7-day pollution trends using Recharts
- **Current Pollution Data**: Real-time AQI values with color-coded health indicators
- **Wikipedia Integration**: Rich city descriptions from Wikipedia API
- **Invalid City Reporting**: Mark cities as invalid with reason tracking
- **Health Impact Information**: Detailed explanations of pollution levels and health effects
- **Map Placeholder**: Ready for map integration to show city location

### 🎨 Modern UI/UX
- **Beautiful Design**: Clean, modern interface with Tailwind CSS
- **Color-Coded Pollution Levels**: Visual indicators for different AQI ranges
- **Loading States**: Smooth loading animations and error handling
- **Responsive Layout**: Mobile-first design approach
- **Accessibility**: Proper ARIA labels and keyboard navigation

## Technology Stack

- **React 19.1.1** - Modern React with hooks and functional components
- **TypeScript 4.9.5** - Type-safe development
- **Tailwind CSS 3.3.6** - Utility-first CSS framework
- **React Router DOM 6.20.1** - Client-side routing
- **Axios 1.6.2** - HTTP client for API communication
- **Recharts 2.8.0** - Beautiful charts and data visualization
- **Lucide React 0.294.0** - Modern icon library

## Prerequisites

- Node.js >= 18.0.0
- npm >= 8.0.0
- Backend server running (see backend README for setup)

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd polluted-cities-frontend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   Create a `.env` file in the root directory:
   ```env
   REACT_APP_API_URL=http://localhost:3000
   ```

4. **Start the development server**
   ```bash
   npm start
   ```

5. **Open your browser**
   Navigate to `http://localhost:3000` to view the application

## Available Scripts

- `npm start` - Start development server
- `npm run build` - Build for production
- `npm test` - Run tests
- `npm run eject` - Eject from Create React App (one-way operation)

## Project Structure

```
src/
├── components/          # React components
│   ├── CitiesList.tsx   # Main cities list page
│   └── CityDetails.tsx  # Individual city details page
├── services/            # API services
│   └── api.ts          # API client and types
├── App.tsx             # Main application component
├── index.tsx           # Application entry point
└── index.css           # Global styles and Tailwind imports
```

## API Integration

The frontend communicates with the backend through the following endpoints:

- `GET /api/cities` - Fetch cities with pagination and filtering
- `GET /api/cities/history/:cityName` - Get pollution history for a city
- `POST /api/cities/:cityName/invalidate` - Mark city as invalid
- `GET /api/cities/invalid` - Get list of invalid cities
- `GET /api/stats` - Get application statistics

## Features in Detail

### Pollution Level Indicators

The application uses color-coded indicators for different AQI levels:

- 🟢 **Good (0-50)**: Green - Air quality is satisfactory
- 🟡 **Moderate (51-100)**: Yellow - Air quality is acceptable
- 🟠 **Unhealthy for Sensitive Groups (101-150)**: Orange - Some health effects
- 🔴 **Unhealthy (151-200)**: Red - Health effects for everyone
- 🟣 **Very Unhealthy (201-300)**: Purple - Health alert
- ⚫ **Hazardous (301+)**: Black - Emergency conditions

### Search and Filtering

- **Real-time Search**: Type to instantly filter cities by name
- **Country Filtering**: Select from supported countries (PL, DE, ES, FR)
- **Debounced Search**: Optimized performance with search debouncing
- **Pagination**: Navigate through results with server-side pagination

### Data Visualization

- **Line Charts**: Interactive pollution history charts
- **Responsive Design**: Charts adapt to different screen sizes
- **Tooltips**: Hover for detailed information
- **Color Coding**: Consistent with pollution level indicators

### Invalid City Management

- **Report System**: Mark cities as invalid with reasons
- **Threshold Tracking**: Cities blocked after 3 reports
- **Modal Interface**: Clean modal for reporting invalid cities
- **Automatic Redirect**: Redirect to cities list when city is blocked

## Customization

### Adding New Countries

To add support for new countries:

1. Update the `countries` array in `CitiesList.tsx`
2. Ensure the backend supports the new country code
3. Update any country-specific styling or logic

### Map Integration

The application includes placeholders for map integration. To add maps:

1. Choose a map provider (Google Maps, Mapbox, etc.)
2. Replace the map placeholder components
3. Add map provider API keys to environment variables
4. Implement map markers and interactions

### Styling Customization

The application uses Tailwind CSS for styling. To customize:

1. Modify `tailwind.config.js` for theme changes
2. Update `src/index.css` for custom component styles
3. Use Tailwind utility classes for component-specific styling

## Development

### Code Style

- **TypeScript**: Strict type checking enabled
- **ESLint**: Code linting with React and TypeScript rules
- **Prettier**: Code formatting (if configured)
- **Functional Components**: Use React hooks and functional components
- **Custom Hooks**: Extract reusable logic into custom hooks

### Testing

```bash
# Run tests
npm test

# Run tests in watch mode
npm test -- --watch

# Run tests with coverage
npm test -- --coverage
```

### Building for Production

```bash
# Create production build
npm run build

# The build folder contains optimized files ready for deployment
```

## Deployment

### Static Hosting

The application can be deployed to any static hosting service:

1. **Netlify**: Connect repository and set build command to `npm run build`
2. **Vercel**: Connect repository and deploy automatically
3. **GitHub Pages**: Use `gh-pages` package for deployment
4. **AWS S3**: Upload build folder to S3 bucket

### Environment Variables

For production deployment, set the following environment variables:

```env
REACT_APP_API_URL=https://your-backend-api.com
```

## Troubleshooting

### Common Issues

1. **API Connection Errors**
   - Ensure backend server is running
   - Check `REACT_APP_API_URL` environment variable
   - Verify CORS configuration on backend

2. **Build Errors**
   - Clear `node_modules` and reinstall dependencies
   - Check TypeScript compilation errors
   - Verify all required dependencies are installed

3. **Styling Issues**
   - Ensure Tailwind CSS is properly configured
   - Check for CSS conflicts
   - Verify PostCSS configuration

### Performance Optimization

- **Code Splitting**: React Router provides automatic code splitting
- **Lazy Loading**: Components are loaded on demand
- **Caching**: API responses are cached where appropriate
- **Optimized Builds**: Production builds are minified and optimized

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Ensure all tests pass
6. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

For issues and questions:
1. Check the troubleshooting section
2. Review the backend API documentation
3. Open an issue in the repository

---

**Built with React, TypeScript, and modern web technologies for a seamless user experience.**
