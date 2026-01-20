import React, { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Link } from 'react-router-dom';
import { io } from 'socket.io-client';

/* ===================== TYPES ===================== */

interface HomeStats {
    totalBalance: number;
    totalValue: number;
    totalProfit: number;
    profitPercentage: number;
    activeTrades: number;
    totalTrades: number;
    topPerformer: {
        symbol: string;
        name: string;
        profit: number;
        percentage: number;
    } | null;
    recentActivity: {
        type: string;
        description: string;
        amount: number;
        timestamp: string;
    }[];
}

interface CryptoNews {
    id: string;
    title: string;
    description: string;
    url: string;
    source: string;
    publishedAt: string;
}

/* ===================== COMPONENT ===================== */

const Home: React.FC = () => {
    const { user } = useAuth();

    const [stats, setStats] = useState<HomeStats | null>(null);
    const [loading, setLoading] = useState(true);
    const [lastUpdate, setLastUpdate] = useState(new Date());

    const [news, setNews] = useState<CryptoNews[]>([]);
    const [newsLoading, setNewsLoading] = useState(true);

    /* ===================== EFFECT ===================== */

    useEffect(() => {
        fetchHomeData();
        fetchCryptoNews();

        const socket = io('http://localhost:5000');

        socket.on('tradeUpdate', (data) => {
            if (data.userId === user?.id) {
                fetchHomeData();
            }
        });

        socket.on('cryptocurrencyUpdate', fetchHomeData);

        const newsInterval = setInterval(fetchCryptoNews, 5 * 60 * 1000);

        return () => {
            socket.disconnect();
            clearInterval(newsInterval);
        };
    }, [user?.id]);

    /* ===================== API ===================== */

    const fetchHomeData = async () => {
        try {
            const token = localStorage.getItem('token');

            const [userRes, portfolioRes, tradesRes] = await Promise.all([
                fetch('http://localhost:5000/api/auth/user', {
                    headers: { Authorization: `Bearer ${token}` },
                }),
                fetch('http://localhost:5000/api/trading/portfolio', {
                    headers: { Authorization: `Bearer ${token}` },
                }),
                fetch('http://localhost:5000/api/trading/history?limit=10', {
                    headers: { Authorization: `Bearer ${token}` },
                }),
            ]);

            const userData = await userRes.json();
            const portfolioData = await portfolioRes.json();
            const tradesData = await tradesRes.json();

            if (!userData.success || !portfolioData.success || !tradesData.success) return;

            const totalBalance = userData.data.wallet.balance;
            const totalValue = portfolioData.data.totalValue;

            const totalInvested = portfolioData.data.portfolio.reduce(
                (sum: number, item: any) => sum + item.totalInvested,
                0
            );

            const totalProfit = totalValue - totalInvested;
            const profitPercentage = totalInvested
                ? (totalProfit / totalInvested) * 100
                : 0;

            let topPerformer = null;
            if (portfolioData.data.portfolio.length > 0) {
                const best = portfolioData.data.portfolio.reduce((a: any, b: any) =>
                    b.profitLossPercentage > a.profitLossPercentage ? b : a
                );

                topPerformer = {
                    symbol: best.symbol,
                    name: best.name,
                    profit: best.profitLoss,
                    percentage: best.profitLossPercentage,
                };
            }

            const recentActivity = tradesData.data.trades.map((trade: any) => ({
                type: trade.type,
                description: `${trade.type} ${trade.amount} ${trade.cryptocurrency.symbol}`,
                amount: trade.total,
                timestamp: new Date(trade.createdAt).toLocaleString(),
            }));

            setStats({
                totalBalance,
                totalValue,
                totalProfit,
                profitPercentage,
                activeTrades: tradesData.data.trades.filter((t: any) => t.status === 'pending').length,
                totalTrades: tradesData.data.pagination.total,
                topPerformer,
                recentActivity,
            });

            setLastUpdate(new Date());
        } catch (err) {
            console.error('Fetch home data error:', err);
        } finally {
            setLoading(false);
        }
    };

    const fetchCryptoNews = async () => {
        setNewsLoading(true);
        try {
            const apiKey = 'be578f9f864f48b9873b432152f91816';
            const res = await fetch(
                `https://newsapi.org/v2/everything?q=crypto OR bitcoin OR ethereum&language=en&sortBy=publishedAt&pageSize=10&apiKey=${apiKey}`
            );

            if (!res.ok) throw new Error('News API error');

            const data = await res.json();

            setNews(
                data.articles.map((a: any, i: number) => ({
                    id: a.url || String(i),
                    title: a.title,
                    description: a.description || a.content || '',
                    url: a.url,
                    source: a.source?.name || 'Crypto News',
                    publishedAt: a.publishedAt,
                }))
            );
        } catch {
            setNews([
                {
                    id: '1',
                    title: 'Bitcoin Market Update',
                    description: 'Latest Bitcoin market movements and analysis.',
                    url: 'https://www.coindesk.com',
                    source: 'CoinDesk',
                    publishedAt: new Date().toISOString(),
                },
            ]);
        } finally {
            setNewsLoading(false);
        }
    };

    /* ===================== UTILS ===================== */

    const formatPrice = (v: number) =>
        new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(v);

    const formatPercent = (v: number) => `${v >= 0 ? '+' : ''}${v.toFixed(2)}%`;

    /* ===================== RENDER ===================== */

    if (loading) {
        return (
            <div className="flex justify-center items-center h-64">
                <div className="animate-spin h-12 w-12 border-b-2 border-blue-600 rounded-full" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 via-gray-100 to-gray-200 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 transition-all duration-300">
            {/* Header */}
            <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-xl border-b border-gray-200/60 dark:border-gray-700/60 sticky top-0 z-10 shadow-sm dark:shadow-black/10">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between items-center h-16">
                        <div className="flex items-center space-x-4">
                            <div className="flex items-center">
                                <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg flex items-center justify-center shadow-lg dark:shadow-purple-500/25">
                                    <span className="text-white font-bold text-sm">CP</span>
                                </div>
                                <h1 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent dark:from-blue-400 dark:to-purple-400">
                                    Crypto Planet
                                </h1>
                            </div>
                            <div className="flex items-center space-x-2">
                                <div className="h-2 w-2 bg-green-500 rounded-full animate-pulse shadow-green-500/50 dark:shadow-green-500/75"></div>
                                <span className="text-sm text-gray-600 dark:text-gray-300 font-medium">Live</span>
                            </div>
                        </div>
                        <div className="flex items-center space-x-4">
                            <span className="text-sm text-gray-700 dark:text-gray-200">
                                Welcome back, <span className="font-semibold text-gray-900 dark:text-white">{user?.username}</span>
                            </span>
                            <span className="text-sm text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded-full">{lastUpdate.toLocaleTimeString()}</span>
                        </div>
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Hero Section */}
                <div className="text-center mb-12">
                    <h2 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent dark:from-blue-400 dark:to-purple-400 mb-4">
                        Welcome to Your Dashboard
                    </h2>
                    <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
                        Track your portfolio, monitor market trends, and manage your cryptocurrency investments all in one place.
                    </p>
                </div>

                {/* Stats Cards Section */}
                <div className="py-16">
                    <div className="text-center mb-12">
                        <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
                            Portfolio Overview
                        </h2>
                        <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
                            Monitor your portfolio performance and track your investment metrics
                        </p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
                        <StatCard
                            title="Total Balance"
                            value={formatPrice(stats?.totalBalance ?? 0)}
                            icon="💰"
                            color="blue"
                        />
                        <StatCard
                            title="Portfolio Value"
                            value={formatPrice(stats?.totalValue ?? 0)}
                            icon="📈"
                            color="green"
                        />
                        <StatCard
                            title="Profit/Loss"
                            value={`${formatPrice(stats?.totalProfit ?? 0)} (${formatPercent(stats?.profitPercentage ?? 0)})`}
                            icon="🎯"
                            color={(stats?.totalProfit ?? 0) >= 0 ? "green" : "red"}
                        />
                    </div>
                </div>

                {/* News Section */}
                <div className="py-16 mt-32">
                    <div className="text-center mb-12">
                        <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
                            Latest Crypto News
                        </h2>
                        <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
                            Stay updated with the latest cryptocurrency news and market trends
                        </p>
                    </div>
                    <div className="max-w-6xl mx-auto">
                        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl dark:shadow-2xl dark:shadow-black/20 p-8 border border-gray-100 dark:border-gray-700">
                            <div className="flex justify-between items-center mb-8">
                                <h3 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center">
                                    <span className="mr-3">📰</span>
                                    Crypto News
                                </h3>
                                <button
                                    onClick={fetchCryptoNews}
                                    className="px-4 py-2 bg-blue-50 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/70 transition-all duration-200 border border-blue-200 dark:border-blue-800"
                                >
                                    Refresh ↻
                                </button>
                            </div>

                            {newsLoading ? (
                                <div className="flex justify-center items-center h-32">
                                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 dark:border-blue-400"></div>
                                </div>
                            ) : (
                                <div className="grid md:grid-cols-2 gap-6">
                                    {news.slice(0, 4).map((n) => (
                                        <a
                                            key={n.id}
                                            href={n.url}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="group block p-6 bg-gray-50 dark:bg-gray-700/50 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700/70 transition-all duration-300 hover:shadow-lg dark:hover:shadow-xl border border-gray-200 dark:border-gray-600"
                                        >
                                            <div className="flex items-start justify-between mb-3">
                                                <span className="text-xs font-medium text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/50 px-2 py-1 rounded border border-blue-200 dark:border-blue-800">
                                                    {n.source}
                                                </span>
                                                <span className="text-xs text-gray-500 dark:text-gray-400">
                                                    {new Date(n.publishedAt).toLocaleDateString()}
                                                </span>
                                            </div>
                                            <h4 className="font-semibold text-gray-900 dark:text-white mb-2 line-clamp-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                                                {n.title}
                                            </h4>
                                            <p className="text-sm text-gray-600 dark:text-gray-300 line-clamp-3 mb-3">
                                                {n.description}
                                            </p>
                                            <div className="flex items-center text-blue-600 dark:text-blue-400 text-sm font-medium group-hover:translate-x-1 transition-transform">
                                                Read more →
                                            </div>
                                        </a>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

/* ===================== SMALL COMPONENT ===================== */

const StatCard = ({
    title,
    value,
    icon,
    color
}: {
    title: string;
    value: string;
    icon?: string;
    color?: string;
}) => {
    const colorClasses = {
        blue: 'from-blue-500 to-blue-600',
        green: 'from-green-500 to-green-600',
        red: 'from-red-500 to-red-600',
        purple: 'from-purple-500 to-purple-600'
    };

    const gradientClass = color ? colorClasses[color as keyof typeof colorClasses] : colorClasses.blue;

    return (
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg hover:shadow-xl dark:hover:shadow-2xl dark:shadow-black/20 transition-all duration-300 overflow-hidden border border-gray-100 dark:border-gray-700">
            <div className={`h-1 bg-gradient-to-r ${gradientClass}`}></div>
            <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{title}</p>
                    {icon && <span className="text-2xl filter drop-shadow-sm dark:drop-shadow-none">{icon}</span>}
                </div>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
            </div>
        </div>
    );
};

export default Home;
