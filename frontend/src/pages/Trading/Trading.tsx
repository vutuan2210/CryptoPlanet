import React, { useState, useEffect } from 'react';

interface Cryptocurrency {
    _id: string;
    symbol: string;
    name: string;
    currentPrice: number;
}

const Trading: React.FC = () => {
    const [cryptocurrencies, setCryptocurrencies] = useState<Cryptocurrency[]>([]);
    const [selectedCrypto, setSelectedCrypto] = useState<Cryptocurrency | null>(null);
    const [orderType, setOrderType] = useState<'buy' | 'sell'>('buy');
    const [amount, setAmount] = useState('');
    const [price, setPrice] = useState('');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [messageType, setMessageType] = useState<'success' | 'error'>('success');

    useEffect(() => {
        fetchCryptocurrencies();
    }, []);

    const fetchCryptocurrencies = async () => {
        try {
            const response = await fetch('http://localhost:5000/api/cryptocurrencies');
            const data = await response.json();
            if (data.success) {
                setCryptocurrencies(data.data.cryptocurrencies);
                if (data.data.cryptocurrencies.length > 0) {
                    setSelectedCrypto(data.data.cryptocurrencies[0]);
                    setPrice(data.data.cryptocurrencies[0].currentPrice.toString());
                }
            }
        } catch (error) {
            console.error('Error fetching cryptocurrencies:', error);
        }
    };

    const handleCryptoChange = (cryptoId: string) => {
        const crypto = cryptocurrencies.find(c => c._id === cryptoId);
        if (crypto) {
            setSelectedCrypto(crypto);
            setPrice(crypto.currentPrice.toString());
        }
    };

    const calculateTotal = () => {
        if (!amount || !price) return 0;
        return parseFloat(amount) * parseFloat(price);
    };

    const calculateFee = () => {
        const total = calculateTotal();
        return total * 0.001; // 0.1% fee
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!selectedCrypto || !amount || !price) {
            showMessage('Please fill in all fields', 'error');
            return;
        }

        setLoading(true);
        setMessage('');

        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`http://localhost:5000/api/trading/${orderType}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                },
                body: JSON.stringify({
                    symbol: selectedCrypto.symbol,
                    amount: parseFloat(amount),
                    price: parseFloat(price),
                }),
            });

            const data = await response.json();

            if (data.success) {
                showMessage(`${orderType.charAt(0).toUpperCase() + orderType.slice(1)} order executed successfully!`, 'success');
                setAmount('');
            } else {
                showMessage(data.message || 'Order failed', 'error');
            }
        } catch (error) {
            console.error('Trading error:', error);
            showMessage('Trading failed. Please try again.', 'error');
        } finally {
            setLoading(false);
        }
    };

    const showMessage = (msg: string, type: 'success' | 'error') => {
        setMessage(msg);
        setMessageType(type);
        setTimeout(() => setMessage(''), 5000);
    };

    return (
        <div className="p-6">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
                Trading
            </h1>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Trading Form */}
                <div className="lg:col-span-2">
                    <div className="bg-white dark:bg-gray-800 shadow-sm rounded-lg p-6">
                        <h2 className="text-lg font-medium text-gray-900 dark:text-white mb-6">
                            Place Order
                        </h2>

                        {message && (
                            <div className={`mb-4 p-4 rounded-md ${messageType === 'success'
                                    ? 'bg-green-50 border border-green-200 text-green-600 dark:bg-green-900 dark:border-green-700 dark:text-green-200'
                                    : 'bg-red-50 border border-red-200 text-red-600 dark:bg-red-900 dark:border-red-700 dark:text-red-200'
                                }`}>
                                {message}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-6">
                            {/* Order Type */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    Order Type
                                </label>
                                <div className="grid grid-cols-2 gap-4">
                                    <button
                                        type="button"
                                        onClick={() => setOrderType('buy')}
                                        className={`py-2 px-4 rounded-md font-medium ${orderType === 'buy'
                                                ? 'bg-green-600 text-white'
                                                : 'bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                                            }`}
                                    >
                                        Buy
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setOrderType('sell')}
                                        className={`py-2 px-4 rounded-md font-medium ${orderType === 'sell'
                                                ? 'bg-red-600 text-white'
                                                : 'bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                                            }`}
                                    >
                                        Sell
                                    </button>
                                </div>
                            </div>

                            {/* Cryptocurrency Selection */}
                            <div>
                                <label htmlFor="crypto" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    Cryptocurrency
                                </label>
                                <select
                                    id="crypto"
                                    value={selectedCrypto?._id || ''}
                                    onChange={(e) => handleCryptoChange(e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                                >
                                    {cryptocurrencies.map((crypto) => (
                                        <option key={crypto._id} value={crypto._id}>
                                            {crypto.name} ({crypto.symbol})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Amount */}
                            <div>
                                <label htmlFor="amount" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    Amount
                                </label>
                                <input
                                    type="number"
                                    id="amount"
                                    value={amount}
                                    onChange={(e) => setAmount(e.target.value)}
                                    step="0.000001"
                                    min="0"
                                    required
                                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                                    placeholder="0.00"
                                />
                            </div>

                            {/* Price */}
                            <div>
                                <label htmlFor="price" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    Price (USD)
                                </label>
                                <input
                                    type="number"
                                    id="price"
                                    value={price}
                                    onChange={(e) => setPrice(e.target.value)}
                                    step="0.01"
                                    min="0"
                                    required
                                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                                    placeholder="0.00"
                                />
                            </div>

                            {/* Order Summary */}
                            <div className="bg-gray-50 dark:bg-gray-900 p-4 rounded-md">
                                <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                                    Order Summary
                                </h3>
                                <div className="space-y-2">
                                    <div className="flex justify-between text-sm">
                                        <span className="text-gray-600 dark:text-gray-400">Total:</span>
                                        <span className="font-medium text-gray-900 dark:text-white">
                                            ${calculateTotal().toFixed(2)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-gray-600 dark:text-gray-400">Fee (0.1%):</span>
                                        <span className="font-medium text-gray-900 dark:text-white">
                                            ${calculateFee().toFixed(2)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between text-sm font-medium border-t border-gray-200 dark:border-gray-700 pt-2">
                                        <span className="text-gray-900 dark:text-white">
                                            {orderType === 'buy' ? 'Total Cost:' : 'Total Receive:'}
                                        </span>
                                        <span className="text-gray-900 dark:text-white">
                                            ${(calculateTotal() + calculateFee()).toFixed(2)}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Submit Button */}
                            <button
                                type="submit"
                                disabled={loading}
                                className={`w-full py-3 px-4 rounded-md text-white font-medium ${orderType === 'buy'
                                        ? 'bg-green-600 hover:bg-green-700'
                                        : 'bg-red-600 hover:bg-red-700'
                                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                            >
                                {loading ? 'Processing...' : `${orderType.charAt(0).toUpperCase() + orderType.slice(1)} ${selectedCrypto?.symbol || ''}`}
                            </button>
                        </form>
                    </div>
                </div>

                {/* Market Info */}
                <div className="lg:col-span-1">
                    <div className="bg-white dark:bg-gray-800 shadow-sm rounded-lg p-6">
                        <h2 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
                            Market Info
                        </h2>
                        {selectedCrypto ? (
                            <div className="space-y-4">
                                <div>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">Current Price</p>
                                    <p className="text-xl font-bold text-gray-900 dark:text-white">
                                        ${selectedCrypto.currentPrice.toFixed(2)}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">24h Volume</p>
                                    <p className="text-lg font-medium text-gray-900 dark:text-white">
                                        $1.2B
                                    </p>
                                </div>
                                <div>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">Market Cap</p>
                                    <p className="text-lg font-medium text-gray-900 dark:text-white">
                                        $878.0B
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <p className="text-gray-500 dark:text-gray-400">
                                Select a cryptocurrency to view market information
                            </p>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Trading;
