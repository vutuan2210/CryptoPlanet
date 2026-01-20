import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';

interface Cryptocurrency {
    _id: string;
    symbol: string;
    name: string;
    currentPrice: number;
    marketCap: number;
    volume24h: number;
    priceChange24h: number;
    priceChangePercentage24h: number;
    rank: number;
}

interface Trade {
    _id: string;
    user: string;
    cryptocurrency: string;
    type: 'buy' | 'sell';
    amount: number;
    price: number;
    total: number;
    status: 'pending' | 'completed' | 'failed';
    createdAt: string;
}

const TradingDashboard: React.FC = () => {
    const { user } = useAuth();
    const [cryptocurrencies, setCryptocurrencies] = useState<Cryptocurrency[]>([]);
    const [userTrades, setUserTrades] = useState<Trade[]>([]);
    const [selectedCrypto, setSelectedCrypto] = useState<Cryptocurrency | null>(null);
    const [tradeForm, setTradeForm] = useState({
        type: 'buy' as 'buy' | 'sell',
        amount: '',
        price: ''
    });
    const [loading, setLoading] = useState(false);

    // Fetch cryptocurrencies
    useEffect(() => {
        fetchCryptocurrencies();
        fetchUserTrades();
    }, []);

    const fetchCryptocurrencies = async () => {
        try {
            const response = await fetch('/api/cryptocurrencies');
            const data = await response.json();
            if (data.success) {
                setCryptocurrencies(data.data.cryptocurrencies);
                // Select first crypto by default
                if (data.data.cryptocurrencies.length > 0) {
                    setSelectedCrypto(data.data.cryptocurrencies[0]);
                }
            }
        } catch (error) {
            console.error('Failed to fetch cryptocurrencies:', error);
        }
    };

    const fetchUserTrades = async () => {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch('/api/trading/history', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            const data = await response.json();
            if (data.success) {
                setUserTrades(data.data.trades || []);
            }
        } catch (error) {
            console.error('Failed to fetch trades:', error);
        }
    };

    const handleTrade = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedCrypto) return;

        setLoading(true);
        try {
            const token = localStorage.getItem('token');
            const response = await fetch('/api/trading/execute', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    cryptocurrency: selectedCrypto._id,
                    type: tradeForm.type,
                    amount: parseFloat(tradeForm.amount),
                    price: parseFloat(tradeForm.price) || selectedCrypto.currentPrice
                })
            });

            const data = await response.json();
            if (data.success) {
                alert(`${tradeForm.type === 'buy' ? 'Buy' : 'Sell'} order placed successfully!`);
                setTradeForm({ type: 'buy', amount: '', price: '' });
                fetchUserTrades();
            } else {
                alert(`Failed: ${data.message}`);
            }
        } catch (error) {
            alert('Error placing trade');
            console.error('Trade error:', error);
        } finally {
            setLoading(false);
        }
    };

    const formatPrice = (price: number) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
            minimumFractionDigits: 2,
            maximumFractionDigits: 6,
        }).format(price);
    };

    const formatMarketCap = (marketCap: number) => {
        if (marketCap >= 1e12) return `$${(marketCap / 1e12).toFixed(2)}T`;
        if (marketCap >= 1e9) return `$${(marketCap / 1e9).toFixed(2)}B`;
        if (marketCap >= 1e6) return `$${(marketCap / 1e6).toFixed(2)}M`;
        return `$${marketCap.toFixed(2)}`;
    };

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-8">
                    Trading Dashboard
                </h1>

                {/* Trading Form */}
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 mb-8">
                    <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                        Place Order
                    </h2>
                    <form onSubmit={handleTrade} className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Cryptocurrency
                                </label>
                                <select
                                    value={selectedCrypto?._id || ''}
                                    onChange={(e) => {
                                        const crypto = cryptocurrencies.find(c => c._id === e.target.value);
                                        setSelectedCrypto(crypto || null);
                                    }}
                                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white"
                                    required
                                >
                                    {cryptocurrencies.map((crypto) => (
                                        <option key={crypto._id} value={crypto._id}>
                                            {crypto.name} ({crypto.symbol})
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Order Type
                                </label>
                                <select
                                    value={tradeForm.type}
                                    onChange={(e) => setTradeForm({ ...tradeForm, type: e.target.value as 'buy' | 'sell' })}
                                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white"
                                >
                                    <option value="buy">Buy</option>
                                    <option value="sell">Sell</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Amount
                                </label>
                                <input
                                    type="number"
                                    step="0.00000001"
                                    value={tradeForm.amount}
                                    onChange={(e) => setTradeForm({ ...tradeForm, amount: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white"
                                    placeholder="0.00"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Price (USD)
                                </label>
                                <input
                                    type="number"
                                    step="0.01"
                                    value={tradeForm.price}
                                    onChange={(e) => setTradeForm({ ...tradeForm, price: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white"
                                    placeholder={selectedCrypto ? formatPrice(selectedCrypto.currentPrice) : '0.00'}
                                />
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                    Market Price: {selectedCrypto ? formatPrice(selectedCrypto.currentPrice) : 'N/A'}
                                </p>
                            </div>
                        </div>
                        {selectedCrypto && (
                            <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                                    <div>
                                        <span className="text-gray-500 dark:text-gray-400">Total:</span>
                                        <span className="font-medium text-gray-900 dark:text-white">
                                            ${((parseFloat(tradeForm.amount) || 0) * (parseFloat(tradeForm.price) || selectedCrypto.currentPrice)).toFixed(2)}
                                        </span>
                                    </div>
                                    <div>
                                        <span className="text-gray-500 dark:text-gray-400">Current Price:</span>
                                        <span className="font-medium text-gray-900 dark:text-white">
                                            {formatPrice(selectedCrypto.currentPrice)}
                                        </span>
                                    </div>
                                    <div>
                                        <span className="text-gray-500 dark:text-gray-400">24h Change:</span>
                                        <span className={`font-medium ${selectedCrypto.priceChangePercentage24h >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                            {selectedCrypto.priceChangePercentage24h >= 0 ? '+' : ''}{selectedCrypto.priceChangePercentage24h.toFixed(2)}%
                                        </span>
                                    </div>
                                    <div>
                                        <span className="text-gray-500 dark:text-gray-400">Volume:</span>
                                        <span className="font-medium text-gray-900 dark:text-white">
                                            {formatMarketCap(selectedCrypto.volume24h)}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        )}
                        <button
                            type="submit"
                            disabled={loading || !selectedCrypto}
                            className="mt-4 w-full md:w-auto px-6 py-2 bg-primary-600 hover:bg-primary-700 text-white font-medium rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50"
                        >
                            {loading ? 'Processing...' : `Place ${tradeForm.type === 'buy' ? 'Buy' : 'Sell'} Order`}
                        </button>
                    </form>
                </div>

                {/* Market Overview */}
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 mb-8">
                    <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                        Market Overview
                    </h2>
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                            <thead className="bg-gray-50 dark:bg-gray-700">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                        Rank
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                        Name
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                        Price
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                        24h Change
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                        Market Cap
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                        Volume (24h)
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                        Action
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                {cryptocurrencies.map((crypto) => (
                                    <tr key={crypto._id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                                            #{crypto.rank}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center">
                                                <div>
                                                    <div className="text-sm font-medium text-gray-900 dark:text-white">
                                                        {crypto.name}
                                                    </div>
                                                    <div className="text-sm text-gray-500 dark:text-gray-400">
                                                        {crypto.symbol}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                                            {formatPrice(crypto.currentPrice)}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${crypto.priceChangePercentage24h >= 0
                                                ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                                                : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                                                }`}>
                                                {crypto.priceChangePercentage24h >= 0 ? '+' : ''}
                                                {crypto.priceChangePercentage24h.toFixed(2)}%
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                                            {formatMarketCap(crypto.marketCap)}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                                            {formatMarketCap(crypto.volume24h)}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                                            <button
                                                onClick={() => setSelectedCrypto(crypto)}
                                                className="text-primary-600 hover:text-primary-800 font-medium"
                                            >
                                                Trade
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Recent Trades */}
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
                    <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                        Your Recent Trades
                    </h2>
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                            <thead className="bg-gray-50 dark:bg-gray-700">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                        Type
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                        Cryptocurrency
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                        Amount
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                        Price
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                        Total
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                        Status
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                        Date
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                {userTrades.length === 0 ? (
                                    <tr>
                                        <td colSpan={8} className="px-6 py-12 text-center text-gray-500 dark:text-gray-400">
                                            <div className="flex flex-col items-center">
                                                <svg className="w-12 h-12 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002-2h2a2 2 0 012 2v2a2 2 0 01-2 2H9a2 2 0 01-2-2V5z" />
                                                </svg>
                                                <p className="text-lg font-medium">No trades yet</p>
                                                <p className="text-sm mt-1">Start trading to see your history</p>
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    userTrades.map((trade) => (
                                        <tr key={trade._id}>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${trade.type === 'buy'
                                                    ? 'bg-green-100 text-green-800'
                                                    : 'bg-red-100 text-red-800'
                                                    }`}>
                                                    {trade.type.toUpperCase()}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                                                {cryptocurrencies.find(c => c._id === trade.cryptocurrency)?.name || 'Unknown'}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                                                {trade.amount}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                                                {formatPrice(trade.price)}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                                                {formatPrice(trade.total)}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${trade.status === 'completed'
                                                    ? 'bg-green-100 text-green-800'
                                                    : trade.status === 'pending'
                                                        ? 'bg-yellow-100 text-yellow-800'
                                                        : 'bg-red-100 text-red-800'
                                                    }`}>
                                                    {trade.status}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                                                {new Date(trade.createdAt).toLocaleString()}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TradingDashboard;
