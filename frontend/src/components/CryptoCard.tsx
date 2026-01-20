import React from 'react';

interface CryptoCardProps {
  name: string;
  price: string;
  symbol?: string;
  change?: number;
  icon?: string;
  onClick?: () => void;
}

const CryptoCard: React.FC<CryptoCardProps> = ({
  name,
  price,
  symbol,
  change,
  icon = "₿",
  onClick
}) => {
  const isPositive = change && change >= 0;

  return (
    <div
      onClick={onClick}
      className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 hover:shadow-lg dark:hover:shadow-xl transition-all duration-300 cursor-pointer hover:border-blue-300 dark:hover:border-blue-600 group"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center">
          <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg flex items-center justify-center mr-3 shadow-sm">
            <span className="text-white font-bold">{icon}</span>
          </div>
          <div>
            <div className="font-semibold text-gray-900 dark:text-white">{name}</div>
            <div className="text-sm text-gray-500 dark:text-gray-400">{symbol}</div>
          </div>
        </div>
        {change !== undefined && (
          <div className={`text-sm font-medium px-2 py-1 rounded ${isPositive
              ? 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400'
              : 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400'
            }`}>
            {isPositive ? '+' : ''}{change.toFixed(2)}%
          </div>
        )}
      </div>
      <div className="flex items-center justify-between">
        <div className="text-2xl font-bold text-gray-900 dark:text-white">{price}</div>
        <svg
          className="w-5 h-5 text-gray-400 group-hover:text-blue-500 transition-colors"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
        </svg>
      </div>
    </div>
  );
};

export default CryptoCard;
