import express from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Transaction from '../models/Transaction.js';
import { emitToAdmins } from '../socket/socket.js';

const router = express.Router();

// Middleware to check if user is admin
const isAdmin = async (req, res, next) => {
    try {
        const token = req.header('Authorization')?.replace('Bearer ', '');
        console.log('🔍 Admin middleware - Token received:', token ? 'Yes' : 'No');

        if (!token) {
            return res.status(401).json({ success: false, message: 'Access denied - No token' });
        }

        console.log('🔐 JWT_SECRET:', process.env.JWT_SECRET);

        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
        console.log('✅ Token decoded - User ID:', decoded.userId);

        const user = await User.findById(decoded.userId);
        console.log('👤 User found:', user ? 'Yes' : 'No');
        console.log('🔑 User role:', user?.role);

        if (!user || user.role !== 'admin') {
            return res.status(403).json({ success: false, message: 'Admin access required' });
        }

        req.user = user;
        console.log('✅ Admin access granted');
        next();
    } catch (error) {
        console.error('❌ Admin middleware error:', error.message);
        res.status(401).json({ success: false, message: 'Invalid token - ' + error.message });
    }
};

// Get all users with balances
router.get('/users', isAdmin, async (req, res) => {
    try {
        const users = await User.find({})
            .select('id username email role wallet.balance createdAt')
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            data: users
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch users',
            error: error.message
        });
    }
});

// Add balance to user
router.post('/add-balance', isAdmin, async (req, res) => {
    try {
        const { userId, amount, reason } = req.body;

        if (!userId || !amount || amount <= 0) {
            return res.status(400).json({
                success: false,
                message: 'User ID and positive amount are required'
            });
        }

        // Find user
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Prevent admin from adding balance to other admins
        if (user.role === 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Cannot add balance to admin users'
            });
        }

        // Update user balance
        const oldBalance = user.wallet.balance;
        user.wallet.balance += amount;
        await user.save();

        // Create transaction record
        const transaction = new Transaction({
            user: userId,
            type: 'deposit',
            amount,
            total: amount,
            fee: 0,
            status: 'completed',
            paymentMethod: 'admin',
            notes: reason || 'Admin balance adjustment',
            executedAt: new Date()
        });
        await transaction.save();

        // Emit real-time update to all admin clients
        const io = req.app.get('io');
        emitToAdmins(io, 'balance-updated', {
            type: 'deposit',
            userId: user._id,
            username: user.username,
            amount,
            oldBalance,
            newBalance: user.wallet.balance,
            reason: reason || 'Admin balance adjustment',
            timestamp: new Date()
        });

        // Emit updated users list
        const updatedUsers = await User.find({}).select('username email role wallet.balance createdAt').sort({ createdAt: -1 });
        emitToAdmins(io, 'users-updated', updatedUsers);

        // Emit updated transactions
        const updatedTransactions = await Transaction.find({}).populate('user', 'username email').sort({ createdAt: -1 }).limit(20);
        emitToAdmins(io, 'transactions-updated', updatedTransactions);

        res.json({
            success: true,
            message: 'Balance added successfully',
            data: {
                userId: user._id,
                username: user.username,
                oldBalance,
                newBalance: user.wallet.balance,
                amount,
                reason: reason || 'Admin balance adjustment'
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to add balance',
            error: error.message
        });
    }
});

// Subtract balance from user
router.post('/subtract-balance', isAdmin, async (req, res) => {
    try {
        const { userId, amount, reason } = req.body;

        if (!userId || !amount || amount <= 0) {
            return res.status(400).json({
                success: false,
                message: 'User ID and valid amount are required'
            });
        }

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Prevent admin from subtracting balance from other admins
        if (user.role === 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Cannot subtract balance from admin users'
            });
        }

        if (user.wallet.balance < amount) {
            return res.status(400).json({
                success: false,
                message: 'Insufficient balance'
            });
        }

        // Update user balance
        const oldBalance = user.wallet.balance;
        user.wallet.balance -= amount;
        await user.save();

        // Create transaction record
        const transaction = new Transaction({
            user: userId,
            type: 'withdraw',
            amount,
            total: amount,
            fee: 0,
            status: 'completed',
            paymentMethod: 'admin',
            notes: reason || 'Admin balance deduction',
            executedAt: new Date()
        });
        await transaction.save();

        // Emit real-time update to all admin clients
        const io = req.app.get('io');
        emitToAdmins(io, 'balance-updated', {
            type: 'withdraw',
            userId: user._id,
            username: user.username,
            amount,
            oldBalance,
            newBalance: user.wallet.balance,
            reason: reason || 'Admin balance deduction',
            timestamp: new Date()
        });

        // Emit updated users list
        const updatedUsers = await User.find({}).select('username email role wallet.balance createdAt').sort({ createdAt: -1 });
        emitToAdmins(io, 'users-updated', updatedUsers);

        // Emit updated transactions
        const updatedTransactions = await Transaction.find({}).populate('user', 'username email').sort({ createdAt: -1 }).limit(20);
        emitToAdmins(io, 'transactions-updated', updatedTransactions);

        res.json({
            success: true,
            message: 'Balance subtracted successfully',
            data: {
                userId: user._id,
                username: user.username,
                oldBalance,
                newBalance: user.wallet.balance,
                amount,
                reason: reason || 'Admin balance deduction'
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to subtract balance',
            error: error.message
        });
    }
});

// Get transaction history
router.get('/transactions', isAdmin, async (req, res) => {
    try {
        const { page = 1, limit = 20, userId } = req.query;

        let query = {};
        if (userId) {
            query.user = userId;
        }

        const transactions = await Transaction.find(query)
            .populate('user', 'username email')
            .sort({ createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit);

        const total = await Transaction.countDocuments(query);

        res.json({
            success: true,
            data: {
                transactions: transactions.map(tx => ({
                    ...tx.toObject(),
                    id: tx._id
                })),
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total,
                    pages: Math.ceil(total / limit)
                }
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch transactions',
            error: error.message
        });
    }
});

export default router;
