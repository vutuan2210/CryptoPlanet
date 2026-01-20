import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { io, Socket } from 'socket.io-client';

interface PortfolioItem {
    symbol: string;
    name: string;
    amount: number;
    totalInvested: number;
    currentValue: number;
    currentPrice: number;
    profitLoss: number;
    profitLossPercentage: number;
}

interface PortfolioData {
    portfolio: PortfolioItem[];
    totalValue: number;
    cashBalance: number;
    totalNetWorth: number;
}

const Portfolio: React.FC = () => {
    const { user } = useAuth();
    const [portfolioData, setPortfolioData] = useState<PortfolioData | null>(null);
    const [loading, setLoading] = useState(true);
    const [socket, setSocket] = useState<Socket | null>(null);
    const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

    useEffect(() => {
        fetchPortfolio();

        // Auto-refresh every 30 seconds
        const interval = setInterval(fetchPortfolio, 30000);

        // Initialize Socket.IO for real-time updates
        const newSocket = io('http://localhost:5000');
        setSocket(newSocket);

        // Listen for cryptocurrency price updates
        newSocket.on('cryptocurrencyUpdate', (data) => {
            console.log('Price update received:', data);
            fetchPortfolio(); // Refresh portfolio when prices update
        });

        // Listen for trade updates
        newSocket.on('tradeUpdate', (data) => {
            console.log('Trade update received:', data);
            if (data.userId === user?.id) {
                fetchPortfolio(); // Refresh portfolio when user trades
            }
        });

        return () => {
            clearInterval(interval);
            newSocket.disconnect();
        };
    }, [user?.id]);

    const fetchPortfolio = async () => {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch('http://localhost:5000/api/trading/portfolio', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });
            const data = await response.json();
            if (data.success) {
                setPortfolioData(data.data);
                setLastUpdate(new Date());
            }
        } catch (error) {
            console.error('Error fetching portfolio:', error);
        } finally {
            setLoading(false);
        }
    };

    const formatPrice = (price: number) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        }).format(price);
    };

    const formatPercentage = (percentage: number) => {
        return `${percentage >= 0 ? '+' : ''}${percentage.toFixed(2)}%`;
    };

    if (loading) {
        return (
            <div className="p-6">
                <div className="flex justify-center items-center h-64">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
                </div>
            </div>
        );
    }

    if (!portfolioData) {
        return (
            <div className="p-6">
                <div className="text-center text-gray-500 dark:text-gray-400">
                    Unable to load portfolio data
                </div>
            </div>
        );
    }

    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                    Portfolio
                </h1>
                <div className="flex items-center space-x-4">
                    <div className="flex items-center">
                        <div className="h-2 w-2 bg-green-500 rounded-full animate-pulse mr-2"></div>
                        <span className="text-sm text-gray-500 dark:text-gray-400">
                            Real-time
                        </span>
                    </div>
                    <div className="text-sm text-gray-500 dark:text-gray-400">
                        Last updated: {lastUpdate.toLocaleTimeString()}
                    </div>
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
                    <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">
                        Total Net Worth
                    </h3>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                        {formatPrice(portfolioData.totalNetWorth)}
                    </p>
                </div>
                <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
                    <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">
                        Portfolio Value
                    </h3>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                        {formatPrice(portfolioData.totalValue)}
                    </p>
                </div>
                <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
                    <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">
                        Cash Balance
                    </h3>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                        {formatPrice(portfolioData.cashBalance)}
                    </p>
                </div>
            </div>

            {/* Portfolio Holdings */}
            <div className="bg-white dark:bg-gray-800 shadow-sm rounded-lg overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                    <h2 className="text-lg font-medium text-gray-900 dark:text-white">
                        Your Holdings
                    </h2>
                </div>

                {portfolioData.portfolio.length === 0 ? (
                    <div className="p-8 text-center">
                        <p className="text-gray-500 dark:text-gray-400">
                            You don't have any cryptocurrency holdings yet.
                        </p>
                        <p className="text-gray-500 dark:text-gray-400 mt-2">
                            Start trading to build your portfolio!
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                            <thead className="bg-gray-50 dark:bg-gray-900">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                        Asset
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                        Amount
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                        Current Price
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                        Total Value
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                        Profit/Loss
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                        % Change
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                {portfolioData.portfolio.map((item, index) => (
                                    <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center">
                                                <div>
                                                    <div className="text-sm font-medium text-gray-900 dark:text-white">
                                                        {item.name}
                                                    </div>
                                                    <div className="text-sm text-gray-500 dark:text-gray-400">
                                                        {item.symbol}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                                            {item.amount.toFixed(6)}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                                            {formatPrice(item.currentPrice)}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                                            {formatPrice(item.currentValue)}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className={`text-sm font-medium ${item.profitLoss >= 0
                                                ? 'text-green-600 dark:text-green-400'
                                                : 'text-red-600 dark:text-red-400'
                                                }`}>
                                                {formatPrice(item.profitLoss)}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${item.profitLossPercentage >= 0
                                                ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                                                : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                                                }`}>
                                                {formatPercentage(item.profitLossPercentage)}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Portfolio;
