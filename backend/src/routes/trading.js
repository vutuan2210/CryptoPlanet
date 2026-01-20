import express from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Cryptocurrency from '../models/Cryptocurrency.js';
import Transaction from '../models/Transaction.js';
import Trade from '../models/Trade.js';
import { emitTradeUpdate } from '../socket/socket.js';

const router = express.Router();

// Middleware to authenticate user
const authenticateUser = async (req, res, next) => {
    try {
        const token = req.header('Authorization')?.replace('Bearer ', '');

        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'Access denied. No token provided.'
            });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
        const user = await User.findById(decoded.userId);

        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Invalid token.'
            });
        }

        req.user = user;
        next();
    } catch (error) {
        console.error('Auth middleware error:', error);
        res.status(401).json({
            success: false,
            message: 'Invalid token.',
            error: error.message
        });
    }
};

// Execute trade order
router.post('/execute', authenticateUser, async (req, res) => {
    try {
        const { cryptocurrency, type, amount, price } = req.body;

        if (!cryptocurrency || !type || !amount || !price) {
            return res.status(400).json({
                success: false,
                message: 'Cryptocurrency, type, amount, and price are required'
            });
        }

        // Prevent admin users from trading
        if (req.user.role === 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Admin users are not allowed to trade'
            });
        }

        // Find cryptocurrency
        const crypto = await Cryptocurrency.findById(cryptocurrency);
        if (!crypto) {
            return res.status(404).json({
                success: false,
                message: 'Cryptocurrency not found'
            });
        }

        const total = amount * price;
        const fee = total * 0.001; // 0.1% fee
        const totalWithFee = total + fee;

        // Check if user has enough balance for buy orders
        if (type === 'buy' && req.user.wallet.balance < totalWithFee) {
            return res.status(400).json({
                success: false,
                message: 'Insufficient balance'
            });
        }

        // Create trade record
        const trade = new Trade({
            user: req.user._id,
            cryptocurrency,
            type,
            amount,
            price,
            total,
            fee,
            status: 'pending'
        });

        await trade.save();

        // Execute trade
        await trade.execute();

        // Update user balance
        if (type === 'buy') {
            req.user.wallet.balance -= totalWithFee;
        } else {
            req.user.wallet.balance += (total - fee);
        }
        await req.user.save();

        // Create transaction record
        const transaction = new Transaction({
            user: req.user._id,
            type,
            cryptocurrency,
            amount,
            price,
            total,
            fee,
            status: 'completed',
            paymentMethod: 'wallet',
            notes: `${type.charAt(0).toUpperCase() + type.slice(1)} ${amount} ${crypto.symbol} at ${formatPrice(price)}`,
            executedAt: new Date()
        });

        transaction.generateHash();
        await transaction.save();

        // Emit real-time trade update
        const io = req.app.get('io');
        if (io) {
            emitTradeUpdate(io, {
                userId: req.user._id,
                type,
                cryptocurrency: crypto.symbol,
                amount,
                price,
                total,
                timestamp: new Date()
            });
        }

        res.json({
            success: true,
            message: `${type.charAt(0).toUpperCase() + type.slice(1)} order executed successfully`,
            data: { trade, transaction }
        });
    } catch (error) {
        console.error('Execute trade error:', error);
        res.status(500).json({
            success: false,
            message: 'Trade execution failed',
            error: error.message
        });
    }
});

// Get user trades
router.get('/history', authenticateUser, async (req, res) => {
    try {
        const { page = 1, limit = 20, type, status } = req.query;

        const filter = { user: req.user._id };
        if (type) filter.type = type;
        if (status) filter.status = status;

        const trades = await Trade.find(filter)
            .populate('cryptocurrency', 'symbol name currentPrice')
            .sort({ createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit);

        const total = await Trade.countDocuments(filter);

        res.json({
            success: true,
            data: {
                trades,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total,
                    pages: Math.ceil(total / limit)
                }
            }
        });
    } catch (error) {
        console.error('Get trades error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch trades',
            error: error.message
        });
    }
});

// Get user portfolio
router.get('/portfolio', authenticateUser, async (req, res) => {
    try {
        // Get user's buy and sell transactions
        const transactions = await Transaction.find({
            user: req.user._id,
            status: 'completed',
            type: { $in: ['buy', 'sell'] }
        }).populate('cryptocurrency', 'symbol name currentPrice');

        // Calculate portfolio (simplified)
        const portfolio = {};
        let totalValue = 0;

        transactions.forEach(tx => {
            const symbol = tx.cryptocurrency.symbol;
            const currentPrice = tx.cryptocurrency.currentPrice;

            if (!portfolio[symbol]) {
                portfolio[symbol] = {
                    symbol,
                    name: tx.cryptocurrency.name,
                    amount: 0,
                    totalInvested: 0,
                    currentValue: 0,
                    currentPrice,
                    profitLoss: 0,
                    profitLossPercentage: 0
                };
            }

            if (tx.type === 'buy') {
                portfolio[symbol].amount += tx.amount;
                portfolio[symbol].totalInvested += tx.total;
            } else {
                portfolio[symbol].amount -= tx.amount;
                portfolio[symbol].totalInvested -= tx.total;
            }
        });

        // Calculate current values and profit/loss
        Object.values(portfolio).forEach(item => {
            item.currentValue = item.amount * item.currentPrice;
            item.profitLoss = item.currentValue - item.totalInvested;
            item.profitLossPercentage = item.totalInvested > 0
                ? (item.profitLoss / item.totalInvested) * 100
                : 0;
            totalValue += item.currentValue;
        });

        // Filter out zero balances
        const activePortfolio = Object.values(portfolio).filter(item => item.amount > 0);

        res.json({
            success: true,
            data: {
                portfolio: activePortfolio,
                totalValue,
                cashBalance: req.user.wallet.balance,
                totalNetWorth: totalValue + req.user.wallet.balance
            }
        });
    } catch (error) {
        console.error('Get portfolio error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch portfolio',
            error: error.message
        });
    }
});

// Helper function to format price
function formatPrice(price) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 2,
        maximumFractionDigits: 6,
    }).format(price);
}
export default router;
