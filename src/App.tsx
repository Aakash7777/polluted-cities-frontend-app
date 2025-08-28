import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { MapPin, AlertTriangle } from 'lucide-react';
import CitiesList from './components/CitiesList';
import CityDetails from './components/CityDetails';
import InvalidCities from './components/InvalidCities';
import './App.css';

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <header className="bg-white shadow-sm border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <div className="flex items-center">
                <MapPin className="h-8 w-8 text-primary-600" />
                <h1 className="ml-3 text-xl font-semibold text-gray-900">
                  Polluted Cities Dashboard
                </h1>
              </div>
              <Navigation />
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
          <Routes>
            <Route path="/" element={<CitiesList />} />
            <Route path="/city/:cityName" element={<CityDetails />} />
            <Route path="/invalid" element={<InvalidCities />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>

        {/* Footer */}
        <footer className="bg-white border-t border-gray-200 mt-12">
          <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
            <div className="text-center text-sm text-gray-500">
              <p>&copy; 2025 Polluted Cities Dashboard</p>
              <p>By: Aakash Sinha</p>
            </div>
          </div>
        </footer>
      </div>
    </Router>
  );
}

// Navigation component with active state
const Navigation: React.FC = () => {
  const location = useLocation();
  
  const isActive = (path: string) => {
    if (path === '/') {
      return location.pathname === '/';
    }
    return location.pathname.startsWith(path);
  };

  return (
    <nav className="flex space-x-8">
      <Link
        to="/"
        className={`flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors ${
          isActive('/') 
            ? 'text-primary-600 bg-primary-50' 
            : 'text-gray-500 hover:text-gray-700'
        }`}
      >
        <MapPin className="h-4 w-4 mr-2" />
        Cities
      </Link>
      <Link
        to="/invalid"
        className={`flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors ${
          isActive('/invalid') 
            ? 'text-primary-600 bg-primary-50' 
            : 'text-gray-500 hover:text-gray-700'
        }`}
      >
        <AlertTriangle className="h-4 w-4 mr-2" />
        Invalid Cities
      </Link>
    </nav>
  );
};

// Placeholder components for additional routes
// (Removed Statistics component as it's no longer needed)

export default App;
