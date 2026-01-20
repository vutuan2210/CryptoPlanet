import express from 'express';
import Cryptocurrency from '../models/Cryptocurrency.js';
import Transaction from '../models/Transaction.js';

const router = express.Router();

// Get all cryptocurrencies
router.get('/', async (req, res) => {
    try {
        const { page = 1, limit = 50, sortBy = 'rank', sortOrder = 'asc' } = req.query;

        const sort = {};
        sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

        const cryptocurrencies = await Cryptocurrency.find({ isActive: true })
            .sort(sort)
            .limit(limit * 1)
            .skip((page - 1) * limit);

        const total = await Cryptocurrency.countDocuments({ isActive: true });

        res.json({
            success: true,
            data: {
                cryptocurrencies,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total,
                    pages: Math.ceil(total / limit)
                }
            }
        });
    } catch (error) {
        console.error('Get cryptocurrencies error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch cryptocurrencies',
            error: error.message
        });
    }
});

// Get cryptocurrency by symbol
router.get('/:symbol', async (req, res) => {
    try {
        const { symbol } = req.params;

        const cryptocurrency = await Cryptocurrency.findOne({
            symbol: symbol.toUpperCase(),
            isActive: true
        });

        if (!cryptocurrency) {
            return res.status(404).json({
                success: false,
                message: 'Cryptocurrency not found'
            });
        }

        res.json({
            success: true,
            data: { cryptocurrency }
        });
    } catch (error) {
        console.error('Get cryptocurrency error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch cryptocurrency',
            error: error.message
        });
    }
});

// Get cryptocurrency price history
router.get('/:symbol/history', async (req, res) => {
    try {
        const { symbol } = req.params;
        const { period = '24h' } = req.query;

        const cryptocurrency = await Cryptocurrency.findOne({
            symbol: symbol.toUpperCase(),
            isActive: true
        });

        if (!cryptocurrency) {
            return res.status(404).json({
                success: false,
                message: 'Cryptocurrency not found'
            });
        }

        let startDate = new Date();
        switch (period) {
            case '1h':
                startDate.setHours(startDate.getHours() - 1);
                break;
            case '24h':
                startDate.setDate(startDate.getDate() - 1);
                break;
            case '7d':
                startDate.setDate(startDate.getDate() - 7);
                break;
            case '30d':
                startDate.setDate(startDate.getDate() - 30);
                break;
            default:
                startDate.setDate(startDate.getDate() - 1);
        }

        const priceHistory = cryptocurrency.priceHistory
            .filter(entry => entry.timestamp >= startDate)
            .sort((a, b) => a.timestamp - b.timestamp);

        res.json({
            success: true,
            data: {
                symbol: cryptocurrency.symbol,
                period,
                priceHistory
            }
        });
    } catch (error) {
        console.error('Get price history error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch price history',
            error: error.message
        });
    }
});

// Get market statistics
router.get('/market/stats', async (req, res) => {
    try {
        const stats = await Cryptocurrency.aggregate([
            { $match: { isActive: true } },
            {
                $group: {
                    _id: null,
                    totalMarketCap: { $sum: '$marketCap' },
                    totalVolume24h: { $sum: '$volume24h' },
                    totalCryptocurrencies: { $sum: 1 },
                    avgPriceChange24h: { $avg: '$priceChangePercentage24h' }
                }
            }
        ]);

        const topGainers = await Cryptocurrency.find({ isActive: true })
            .sort({ priceChangePercentage24h: -1 })
            .limit(5)
            .select('symbol name currentPrice priceChangePercentage24h');

        const topLosers = await Cryptocurrency.find({ isActive: true })
            .sort({ priceChangePercentage24h: 1 })
            .limit(5)
            .select('symbol name currentPrice priceChangePercentage24h');

        res.json({
            success: true,
            data: {
                marketStats: stats[0] || {
                    totalMarketCap: 0,
                    totalVolume24h: 0,
                    totalCryptocurrencies: 0,
                    avgPriceChange24h: 0
                },
                topGainers,
                topLosers
            }
        });
    } catch (error) {
        console.error('Get market stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch market statistics',
            error: error.message
        });
    }
});

export default router;
