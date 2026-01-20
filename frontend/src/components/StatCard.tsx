import React from 'react';

interface StatCardProps {
  title: string;
  value: string;
  icon?: string;
  color?: 'blue' | 'green' | 'red' | 'purple';
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon, color = 'blue' }) => {
  const colorClasses = {
    blue: 'from-blue-500 to-blue-600',
    green: 'from-green-500 to-green-600',
    red: 'from-red-500 to-red-600',
    purple: 'from-purple-500 to-purple-600'
  };

  const gradientClass = colorClasses[color];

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

export default StatCard;
