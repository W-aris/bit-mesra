import React from "react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { Card, CardContent } from "@/components/ui/card";
import { motion } from "framer-motion"; // ✅ import motion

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
        whileHover={{ scale: 1.03 }}
        transition={{ type: "spring", stiffness: 300, damping: 15 }}
      >
        <Card className="shadow-md border-0">
          <CardContent className="p-6">
            <h2 className="text-lg font-semibold mb-4">Spend by Category</h2>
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
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </motion.div>

      {/* Weekly Spend */}
      <motion.div
        whileHover={{ scale: 1.03 }}
        transition={{ type: "spring", stiffness: 300, damping: 15 }}
      >
        <Card className="shadow-md border-0">
          <CardContent className="p-6">
            <h2 className="text-lg font-semibold mb-4">Weekly Spend</h2>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="week" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="value" fill="#36A2EB" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
