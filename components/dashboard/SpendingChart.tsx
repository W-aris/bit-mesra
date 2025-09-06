import { Card, CardContent } from "@/components/ui/card";
import { motion } from "framer-motion"; // ✅ import motion
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";

interface Transaction {
  id: string;
  category: string;
  amount: number;
  created_date: string;
}

interface SpendingChartsProps {
  transactions: Transaction[];
  isLoading: boolean;
}

export default function SpendingCharts({ transactions, isLoading }: SpendingChartsProps) {
  if (isLoading) return <p>Loading charts...</p>;

  // Category-wise spend
  const categoryData = Object.values(
    transactions.reduce((acc: any, tx) => {
      if (!acc[tx.category]) acc[tx.category] = { name: tx.category, value: 0 };
      acc[tx.category].value += tx.amount;
      return acc;
    }, {})
  );

  // Weekly spend (group by week number)
  const weeklyData = Object.values(
    transactions.reduce((acc: any, tx) => {
      const week = new Date(tx.created_date).toLocaleDateString("en-US", {
        // week is not standard → fallback to month+week grouping if needed
        month: "short",
        day: "numeric",
      });
      if (!acc[week]) acc[week] = { week, value: 0 };
      acc[week].value += tx.amount;
      return acc;
    }, {})
  );

  const COLORS = ["#FF3B30", "#34C759", "#007AFF", "#AF52DE", "#FF9500"];

  return (
    <div className="grid md:grid-cols-2 gap-6">
      {/* Spend by Category */}
      <motion.div
        whileHover={{ 
          scale: 1.03, 
          y: -5,
          boxShadow: "0 15px 35px rgba(0, 0, 0, 0.3)"
        }}
        transition={{ type: "spring", stiffness: 300, damping: 15 }}
      >
        <Card className="shadow-lg hover:shadow-2xl border-0 bg-gray-800/80 backdrop-blur-lg border border-gray-700/50 hover:border-gray-600/70 transition-all duration-300">
          <CardContent className="p-6">
            <h2 className="text-lg font-semibold mb-4 text-white">Spend by Category</h2>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  outerRadius={100}
                  dataKey="value"
                >
                  {categoryData.map((_, index) => (
                    <Cell key={index} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#374151',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#ffffff',
                    boxShadow: '0 8px 25px rgba(0, 0, 0, 0.3)'
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </motion.div>

      {/* Weekly Spend */}
      <motion.div
        whileHover={{ 
          scale: 1.03, 
          y: -5,
          boxShadow: "0 15px 35px rgba(0, 0, 0, 0.3)"
        }}
        transition={{ type: "spring", stiffness: 300, damping: 15 }}
      >
        <Card className="shadow-lg hover:shadow-2xl border-0 bg-gray-800/80 backdrop-blur-lg border border-gray-700/50 hover:border-gray-600/70 transition-all duration-300">
          <CardContent className="p-6">
            <h2 className="text-lg font-semibold mb-4 text-white">Weekly Spend</h2>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#4B5563" />
                <XAxis dataKey="week" tick={{ fill: '#9CA3AF' }} />
                <YAxis tick={{ fill: '#9CA3AF' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#374151',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#ffffff',
                    boxShadow: '0 8px 25px rgba(0, 0, 0, 0.3)'
                  }}
                />
                <Bar dataKey="value" fill="#8B5CF6" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
