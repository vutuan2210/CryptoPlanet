import mongoose from 'mongoose';
import crypto from 'crypto';

const transactionSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    type: {
        type: String,
        enum: ['buy', 'sell', 'deposit', 'withdraw'],
        required: true
    },
    cryptocurrency: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Cryptocurrency',
        required: function () {
            return this.type === 'buy' || this.type === 'sell';
        }
    },
    amount: {
        type: Number,
        required: true,
        min: 0
    },
    price: {
        type: Number,
        required: function () {
            return this.type === 'buy' || this.type === 'sell';
        }
    },
    total: {
        type: Number,
        required: true,
        min: 0
    },
    fee: {
        type: Number,
        default: 0
    },
    status: {
        type: String,
        enum: ['pending', 'completed', 'failed', 'cancelled'],
        default: 'pending'
    },
    paymentMethod: {
        type: String,
        enum: ['wallet', 'bank_transfer', 'credit_card', 'crypto', 'admin'],
        default: 'wallet'
    },
    transactionHash: {
        type: String,
        unique: true,
        sparse: true
    },
    externalTxId: {
        type: String,
        default: ''
    },
    notes: {
        type: String,
        default: ''
    },
    executedAt: {
        type: Date,
        default: null
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

// Index for faster queries
transactionSchema.index({ user: 1, createdAt: -1 });
transactionSchema.index({ type: 1, status: 1 });
transactionSchema.index({ cryptocurrency: 1, createdAt: -1 });

// Pre-save middleware to calculate total if not provided
transactionSchema.pre('save', async function () {
    if (this.type === 'buy' || this.type === 'sell') {
        if (!this.total && this.amount && this.price) {
            this.total = this.amount * this.price;
        }
    }
});

// Method to execute transaction
transactionSchema.methods.execute = function () {
    this.status = 'completed';
    this.executedAt = new Date();
    return this.save();
};

// Method to cancel transaction
transactionSchema.methods.cancel = function (reason = '') {
    this.status = 'cancelled';
    this.notes = reason || 'Transaction cancelled';
    return this.save();
};

// Generate unique transaction hash
transactionSchema.methods.generateHash = function () {
    const timestamp = Date.now().toString();
    const random = Math.random().toString(36).substring(2);
    const data = `${this.user}_${this.type}_${this.amount}_${timestamp}_${random}`;
    this.transactionHash = crypto.createHash('sha256').update(data).digest('hex').substring(0, 64);
    return this.transactionHash;
};

export default mongoose.model('Transaction', transactionSchema);
