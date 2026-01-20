import mongoose from 'mongoose';

const cryptocurrencySchema = new mongoose.Schema({
    symbol: {
        type: String,
        required: true,
        unique: true,
        uppercase: true,
        trim: true
    },
    name: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        trim: true
    },
    currentPrice: {
        type: Number,
        required: true,
        min: 0
    },
    marketCap: {
        type: Number,
        default: 0
    },
    volume24h: {
        type: Number,
        default: 0
    },
    circulatingSupply: {
        type: Number,
        default: 0
    },
    totalSupply: {
        type: Number,
        default: 0
    },
    maxSupply: {
        type: Number,
        default: null
    },
    priceChange24h: {
        type: Number,
        default: 0
    },
    priceChangePercentage24h: {
        type: Number,
        default: 0
    },
    priceChange7d: {
        type: Number,
        default: 0
    },
    priceChangePercentage7d: {
        type: Number,
        default: 0
    },
    allTimeHigh: {
        type: Number,
        default: 0
    },
    allTimeLow: {
        type: Number,
        default: 0
    },
    rank: {
        type: Number,
        default: 0
    },
    isActive: {
        type: Boolean,
        default: true
    },
    icon: {
        type: String,
        default: ''
    },
    website: {
        type: String,
        default: ''
    },
    whitepaper: {
        type: String,
        default: ''
    },
    priceHistory: [{
        timestamp: {
            type: Date,
            default: Date.now
        },
        price: {
            type: Number,
            required: true
        },
        volume: {
            type: Number,
            default: 0
        }
    }],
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
cryptocurrencySchema.index({ symbol: 1 });
cryptocurrencySchema.index({ rank: 1 });
cryptocurrencySchema.index({ isActive: 1 });

// Method to update price
cryptocurrencySchema.methods.updatePrice = function (newPrice, volume = 0) {
    const oldPrice = this.currentPrice;
    this.currentPrice = newPrice;
    this.priceChange24h = newPrice - oldPrice;
    this.priceChangePercentage24h = ((newPrice - oldPrice) / oldPrice) * 100;

    // Add to price history
    this.priceHistory.push({
        timestamp: new Date(),
        price: newPrice,
        volume: volume
    });

    // Keep only last 1000 price history entries
    if (this.priceHistory.length > 1000) {
        this.priceHistory = this.priceHistory.slice(-1000);
    }

    return this.save();
};

export default mongoose.model('Cryptocurrency', cryptocurrencySchema);
