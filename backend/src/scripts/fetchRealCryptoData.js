import mongoose from 'mongoose';
import dotenv from 'dotenv';
import https from 'https';
import Cryptocurrency from '../models/Cryptocurrency.js';

dotenv.config();

const fetchCryptocurrencies = () => {
    return new Promise((resolve, reject) => {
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

            res.on('data', (chunk) => {
                data += chunk;
            });

            res.on('end', () => {
                try {
                    const jsonData = JSON.parse(data);
                    console.log(`Fetched ${jsonData.length} cryptocurrencies from CoinGecko`);
                    resolve(jsonData);
                } catch (error) {
                    reject(error);
                }
            });
        });

        req.on('error', (error) => {
            reject(error);
        });

        req.end();
    });
};

const updateCryptocurrencies = async () => {
    try {
        console.log('Starting cryptocurrency data fetch...');

        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected to MongoDB');

        // Fetch real data
        const data = await fetchCryptocurrencies();

        const cryptoData = data.map(coin => ({
            symbol: coin.symbol.toUpperCase(),
            name: coin.name,
            description: coin.description ? coin.description.substring(0, 500) : `${coin.name} cryptocurrency`,
            currentPrice: coin.current_price,
            marketCap: coin.market_cap || 0,
            volume24h: coin.total_volume || 0,
            priceChange24h: coin.price_change_24h || 0,
            priceChangePercentage24h: coin.price_change_percentage_24h || 0,
            rank: coin.market_cap_rank || 999,
            isActive: true,
            // Add some price history for demo
            priceHistory: [
                {
                    price: coin.current_price * (1 - (Math.random() * 0.05)),
                    timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000) // 24 hours ago
                },
                {
                    price: coin.current_price * (1 - (Math.random() * 0.03)),
                    timestamp: new Date(Date.now() - 12 * 60 * 60 * 1000) // 12 hours ago
                },
                {
                    price: coin.current_price * (1 - (Math.random() * 0.01)),
                    timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000) // 6 hours ago
                },
                {
                    price: coin.current_price,
                    timestamp: new Date()
                }
            ]
        }));

        // Clear existing data
        await Cryptocurrency.deleteMany({});
        console.log('Cleared existing cryptocurrencies');

        // Insert new data
        await Cryptocurrency.insertMany(cryptoData);
        console.log(`Inserted ${cryptoData.length} real cryptocurrencies`);

        // Display some sample data
        console.log('\nSample data:');
        cryptoData.slice(0, 5).forEach((crypto, index) => {
            console.log(`${index + 1}. ${crypto.name} (${crypto.symbol}) - $${crypto.currentPrice.toFixed(2)} - Rank: ${crypto.rank}`);
        });

        console.log('\nReal cryptocurrency data seeding completed successfully!');
        process.exit(0);
    } catch (error) {
        console.error('Seeding error:', error);
        process.exit(1);
    }
};

updateCryptocurrencies();