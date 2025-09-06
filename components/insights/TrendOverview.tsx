'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { motion } from 'framer-motion';
import { Calendar, Sparkles, TrendingUp } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

interface TrendOverviewProps {
  trends: Array<{
    week: string;
    amount: number;
  }>;
  isLoading: boolean;
}

const TrendTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white/95 backdrop-blur-sm p-3 rounded-lg shadow-lg border border-slate-200">
        <p className="text-sm font-medium text-slate-700">{`Week of ${label}`}</p>
        <p className="text-sm text-blue-600">
          <span className="font-semibold">₹{payload[0].value.toLocaleString('en-IN')}</span>
        </p>
      </div>
    );
  }
  return null;
};

const getSpendingInsight = (trends: Array<{ week: string; amount: number }>) => {
  if (trends.length < 2) return "Start logging expenses to see trends!";
  
  const latest = trends[trends.length - 1]?.amount || 0;
  const previous = trends[trends.length - 2]?.amount || 0;
  
  if (latest > previous * 1.2) {
    return "📈 Spending increased significantly this week";
  } else if (latest < previous * 0.8) {
    return "📉 Great job reducing expenses this week!";
  } else {
    return "📊 Steady spending pattern - you're consistent!";
  }
};

const findPeakWeek = (trends: Array<{ week: string; amount: number }>) => {
  if (trends.length === 0) return null;
  
  const peak = trends.reduce((max, current) => 
    current.amount > max.amount ? current : max
  );
  
  return {
    week: peak.week,
    amount: peak.amount,
    isHigh: peak.amount > (trends.reduce((sum, t) => sum + t.amount, 0) / trends.length) * 1.5
  };
};

export default function TrendOverview({ trends, isLoading }: TrendOverviewProps) {
  const insight = getSpendingInsight(trends);
  const peak = findPeakWeek(trends);

  if (isLoading) {
    return (
      <Card className="shadow-lg border-0 bg-white/80 backdrop-blur-sm">
        <CardHeader>
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-blue-600" />
            <CardTitle className="text-slate-900">Spending Trends</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-64 w-full" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <Card className="shadow-lg border-0 bg-white/80 backdrop-blur-sm">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-blue-600" />
              <CardTitle className="text-slate-900">Spending Trends</CardTitle>
            </div>
            <div className="flex items-center gap-1 text-sm text-slate-500">
              <Calendar className="w-4 h-4" />
              <span>Last 4 weeks</span>
            </div>
          </div>
          
          {/* AI Insight */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="flex items-center gap-2 p-3 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-lg border border-blue-100"
          >
            <Sparkles className="w-4 h-4 text-blue-600" />
            <p className="text-sm text-blue-700 font-medium">{insight}</p>
          </motion.div>
        </CardHeader>
        
        <CardContent>
          {trends.length > 0 ? (
            <div className="space-y-6">
              {/* Chart */}
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={trends} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis 
                      dataKey="week" 
                      stroke="#64748b"
                      fontSize={12}
                    />
                    <YAxis 
                      stroke="#64748b"
                      fontSize={12}
                      tickFormatter={(value) => `₹${value}`}
                    />
                    <Tooltip content={<TrendTooltip />} />
                    <Bar 
                      dataKey="amount" 
                      fill="url(#colorGradient)"
                      radius={[4, 4, 0, 0]}
                    />
                    <defs>
                      <linearGradient id="colorGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.9}/>
                        <stop offset="95%" stopColor="#1e40af" stopOpacity={0.6}/>
                      </linearGradient>
                    </defs>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Peak Highlight */}
              {peak && peak.isHigh && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                  className="p-3 bg-gradient-to-r from-amber-50 to-orange-50 rounded-lg border border-amber-100"
                >
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-amber-500 rounded-full"></div>
                    <p className="text-sm text-amber-700">
                      <span className="font-medium">Peak spending:</span> ₹{peak.amount.toLocaleString('en-IN')} 
                      during week of {peak.week} 🎯
                    </p>
                  </div>
                </motion.div>
              )}

              {/* Summary Stats */}
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center p-3 bg-slate-50 rounded-lg">
                  <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Average</p>
                  <p className="text-lg font-semibold text-slate-900">
                    ₹{trends.length > 0 ? Math.round(trends.reduce((sum, t) => sum + t.amount, 0) / trends.length).toLocaleString('en-IN') : '0'}
                  </p>
                </div>
                <div className="text-center p-3 bg-slate-50 rounded-lg">
                  <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Highest</p>
                  <p className="text-lg font-semibold text-slate-900">
                    ₹{trends.length > 0 ? Math.max(...trends.map(t => t.amount)).toLocaleString('en-IN') : '0'}
                  </p>
                </div>
                <div className="text-center p-3 bg-slate-50 rounded-lg">
                  <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Total</p>
                  <p className="text-lg font-semibold text-slate-900">
                    ₹{trends.reduce((sum, t) => sum + t.amount, 0).toLocaleString('en-IN')}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="h-64 flex items-center justify-center text-slate-500"
            >
              <div className="text-center space-y-3">
                <TrendingUp className="w-12 h-12 mx-auto text-slate-300" />
                <div>
                  <p className="font-medium">No trend data yet</p>
                  <p className="text-sm">Start adding expenses to see your spending patterns</p>
                </div>
              </div>
            </motion.div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
