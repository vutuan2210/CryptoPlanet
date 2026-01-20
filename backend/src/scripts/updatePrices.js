import mongoose from 'mongoose';
import dotenv from 'dotenv';
import https from 'https';
import Cryptocurrency from '../models/Cryptocurrency.js';

// Load environment variables
dotenv.config({ path: '.env' });

console.log('MONGODB_URI:', process.env.MONGODB_URI);
console.log('Current directory:', process.cwd());

const updateCryptocurrencyPrices = async () => {
    try {
        console.log('Starting cryptocurrency price update...');

        // Connect to database if not connected
        if (mongoose.connection.readyState === 0) {
            await mongoose.connect(process.env.MONGO_URI);
            console.log('Connected to MongoDB');
        }

        // Fetch latest prices from CoinGecko
        const cryptoData = await new Promise((resolve, reject) => {
            const options = {
                hostname: 'api.coingecko.com',
                path: '/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=50&page=1&sparkline=false&price_change_percentage=24h',
                method: 'GET',
                headers: {
                    'User-Agent': 'Crypto-Planet-App/1.0'
                }
            };

            const req = https.request(options, (res) => {
                let data = '';
                res.on('data', (chunk) => data += chunk);
                res.on('end', () => {
                    try {
                        const jsonData = JSON.parse(data);
                        resolve(jsonData);
                    } catch (error) {
                        reject(error);
                    }
                });
            });

            req.on('error', reject);
            req.end();
        });

        // Update prices in database
        let updatedCount = 0;

        // Check if cryptoData is an array
        if (!Array.isArray(cryptoData)) {
            console.error('cryptoData is not an array:', typeof cryptoData);
            return;
        }

        console.log(`Processing ${cryptoData.length} cryptocurrencies`);

        for (const coin of cryptoData) {
            const crypto = await Cryptocurrency.findOne({ symbol: coin.symbol.toUpperCase() });
            if (crypto) {
                const oldPrice = crypto.currentPrice;
                const newPrice = coin.current_price;

                // Update price and calculate changes
                crypto.currentPrice = newPrice;
                crypto.priceChange24h = newPrice - oldPrice;
                crypto.priceChangePercentage24h = ((newPrice - oldPrice) / oldPrice) * 100;
                crypto.volume24h = coin.total_volume || 0;
                crypto.marketCap = coin.market_cap || 0;
                crypto.lastUpdated = new Date();

                await crypto.save();
                updatedCount++;

                // Emit price update via socket if available
                if (global.io) {
                    global.io.emit('cryptocurrencyUpdate', {
                        symbol: crypto.symbol,
                        currentPrice: newPrice,
                        priceChange24h: crypto.priceChange24h,
                        priceChangePercentage24h: crypto.priceChangePercentage24h
                    });
                }

                console.log(`Updated ${crypto.name} (${crypto.symbol}): $${newPrice.toFixed(2)} (${crypto.priceChangePercentage24h.toFixed(2)}%)`);
            }
        }

        console.log(`Successfully updated ${updatedCount} cryptocurrency prices`);

    } catch (error) {
        console.error('Error updating cryptocurrency prices:', error);
    } finally {
        // Close connection if we opened it
        if (mongoose.connection.readyState === 1) {
            await mongoose.disconnect();
        }
    }
};

// Run the update
updateCryptocurrencyPrices();

// Export for use in server.js
export { updateCryptocurrencyPrices };
