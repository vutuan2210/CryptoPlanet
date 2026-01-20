import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeContext';
import { AuthProvider } from './contexts/AuthContext';
import Layout from './components/Layout/Layout';
import Home from './pages/Home/Home';
import Markets from './pages/Markets/Markets';
import Portfolio from './pages/Portfolio/Portfolio';
import TradingDashboard from './pages/Trading/TradingDashboard';
import Profile from './pages/Profile/Profile';
import Login from './pages/Auth/Login';
import Register from './pages/Auth/Register';
import AdminPanel from './pages/Admin/AdminPanel';

function App() {
    return (
        <ThemeProvider>
            <AuthProvider>
                <Router>
                    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
                        <Routes>
                            <Route path="/login" element={<Login />} />
                            <Route path="/register" element={<Register />} />
                            <Route path="/" element={<Layout />}>
                                <Route index element={<Home />} />
                                <Route path="markets" element={<Markets />} />
                                <Route path="portfolio" element={<Portfolio />} />
                                <Route path="trading" element={<TradingDashboard />} />
                                <Route path="profile" element={<Profile />} />
                                <Route path="admin" element={<AdminPanel />} />
                            </Route>
                        </Routes>
                    </div>
                </Router>
            </AuthProvider>
        </ThemeProvider>
    );
}

export default App;
