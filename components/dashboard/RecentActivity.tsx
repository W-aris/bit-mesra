import React, { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { motion } from "framer-motion";
import { Clock } from "lucide-react"; // Importing an icon

interface Transaction {
  id: string;
  description: string;
  amount: number;
  payer: string;
  category: string;
  created_date: string;
  status: string;
  group_name?: string;
}

interface RecentActivityProps {
  transactions: Transaction[];
  isLoading: boolean;
}

export default function RecentActivity({ transactions, isLoading }: RecentActivityProps) {
  const [showAll, setShowAll] = useState(false);

  const displayedTransactions = showAll ? transactions : transactions.slice(0, 4);

  return (
    <motion.div
      whileHover={{ scale: 1.05 }}
      transition={{ type: "spring", stiffness: 300, damping: 15 }}
    >
      <Card className="shadow-md border-0">
        <CardContent className="p-6">
          {/* Title with icon */}
          <div className="flex items-center gap-2 mb-4">
  <Clock className="w-5 h-5 text-blue-600" /> 
  <h2 className="text-2xl font-bold text-slate-900">Recent Activity</h2>
</div>


          {isLoading ? (
            <p>Loading...</p>
          ) : displayedTransactions.length > 0 ? (
            <div className="space-y-4">
              {displayedTransactions.map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between border-b pb-2 last:border-b-0"
                >
                  <div>
                    <p className="text-sm font-medium">{tx.description}</p>
                    <p className="text-xs text-slate-500">
                      {tx.category} • {new Date(tx.created_date).toLocaleDateString()}
                    </p>
                  </div>
                  <span className="text-sm font-semibold">
                    ${tx.amount.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">No transactions yet</p>
          )}

          {transactions.length > 4 && (
            <button
              className="mt-4 text-blue-600 text-sm font-medium hover:underline"
              onClick={() => setShowAll(!showAll)}
            >
              {showAll ? "Show Less" : "Show More"}
            </button>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
