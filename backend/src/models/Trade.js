import mongoose from 'mongoose';

const tradeSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    cryptocurrency: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Cryptocurrency',
        required: true
    },
    type: {
        type: String,
        enum: ['buy', 'sell'],
        required: true
    },
    amount: {
        type: Number,
        required: true,
        min: 0
    },
    price: {
        type: Number,
        required: true,
        min: 0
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
        enum: ['pending', 'completed', 'failed'],
        default: 'pending'
    },
    executedAt: {
        type: Date,
        default: null
    }
}, {
    timestamps: true
});

// Calculate total before saving
tradeSchema.pre('save', function () {
    if (this.amount && this.price) {
        this.total = this.amount * this.price;
    }
});

// Method to execute trade
tradeSchema.methods.execute = function () {
    this.status = 'completed';
    this.executedAt = new Date();
    return this.save();
};

// Method to fail trade
tradeSchema.methods.fail = function (reason = '') {
    this.status = 'failed';
    this.notes = reason;
    return this.save();
};

// Index for faster queries
tradeSchema.index({ user: 1, createdAt: -1 });
tradeSchema.index({ cryptocurrency: 1, createdAt: -1 });
tradeSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model('Trade', tradeSchema);
