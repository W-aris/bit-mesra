import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { format } from "date-fns";
import { Clock, Users, ArrowUpRight, ArrowDownLeft, Receipt } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { motion, AnimatePresence } from "framer-motion";

const categoryColors: Record<string, string> = {
  food: "bg-orange-100 text-orange-800 border-orange-200",
  transport: "bg-blue-100 text-blue-800 border-blue-200",
  entertainment: "bg-purple-100 text-purple-800 border-purple-200",
  shopping: "bg-pink-100 text-pink-800 border-pink-200",
  utilities: "bg-green-100 text-green-800 border-green-200",
  travel: "bg-cyan-100 text-cyan-800 border-cyan-200",
  healthcare: "bg-red-100 text-red-800 border-red-200",
  education: "bg-indigo-100 text-indigo-800 border-indigo-200",
  other: "bg-gray-100 text-gray-800 border-gray-200"
};

const statusColors: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800 border-yellow-200",
  partial: "bg-orange-100 text-orange-800 border-orange-200",
  paid: "bg-green-100 text-green-800 border-green-200"
};

interface Participant {
  email: string;
  share: number;
  paid: boolean;
}

interface Transaction {
  id: string;
  description: string;
  amount: number;
  payer: string;
  participants?: Participant[];
  category: string;
  group_id?: string;
  created_date: string;
  status: string;
}

interface Group {
  id: string;
  name: string;
}

interface User {
  email: string;
}

interface RecentActivityProps {
  transactions: Transaction[];
  currentUser: User | null;
  groups: Group[];
  isLoading: boolean;
}

export default function RecentActivity({ transactions, currentUser, groups, isLoading }: RecentActivityProps) {
  const [showAll, setShowAll] = useState(false);

  const getGroupName = (groupId?: string) => {
    const group = groupId ? groups.find(g => g.id === groupId) : null;
    return group?.name || "Personal";
  };

  const getTransactionType = (transaction: Transaction) => {
    if (transaction.payer === currentUser?.email) {
      return { type: "paid", icon: ArrowUpRight, text: "You paid" };
    } else {
      const userParticipant = transaction.participants?.find(p => p.email === currentUser?.email);
      if (userParticipant) {
        return { type: "owe", icon: ArrowDownLeft, text: "You owe" };
      }
    }
    return { type: "neutral", icon: Clock, text: "Involved" };
  };

  const displayedTransactions = showAll ? transactions : transactions.slice(0, 5); // default 5

  return (
    <Card className="shadow-lg border-0 bg-white/80 backdrop-blur-sm">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Clock className="w-5 h-5 text-blue-500" />
            Recent Activity
          </CardTitle>
          <Badge variant="outline" className="text-slate-500">
            Last 30 days
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading ? (
          Array(5)
            .fill(0)
            .map((_, i) => (
              <div key={i} className="flex items-center gap-4 p-4 rounded-xl bg-slate-50">
                <Skeleton className="w-12 h-12 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
                <Skeleton className="h-6 w-16" />
              </div>
            ))
        ) : (
          <>
            <AnimatePresence>
              {displayedTransactions.map((transaction, index) => {
                const transactionType = getTransactionType(transaction);
                const userShare =
                  transaction.participants?.find(p => p.email === currentUser?.email)?.share || 0;

                return (
                  <motion.div
                    key={transaction.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="flex items-center gap-4 p-4 rounded-xl bg-slate-50/50 hover:bg-slate-50 transition-colors duration-200"
                  >
                    <div className="relative">
                      <Avatar className="w-12 h-12">
                        <AvatarFallback className="bg-gradient-to-r from-blue-500 to-purple-500 text-white font-semibold">
                          {transaction.description?.charAt(0)?.toUpperCase() || "E"}
                        </AvatarFallback>
                      </Avatar>
                      <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-white rounded-full flex items-center justify-center shadow-sm">
                        <transactionType.icon className="w-3 h-3 text-slate-600" />
                      </div>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-slate-900 truncate">
                          {transaction.description}
                        </h3>
                        <Badge className={categoryColors[transaction.category]} variant="outline">
                          {transaction.category}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-slate-500">
                        <Users className="w-3 h-3" />
                        <span>{getGroupName(transaction.group_id)}</span>
                        <span>•</span>
                        <span>{format(new Date(transaction.created_date), "MMM d")}</span>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="font-bold text-slate-900">${transaction.amount?.toFixed(2)}</div>
                      {transactionType.type === "owe" && (
                        <div className="text-sm text-red-600 font-medium">
                          You owe ${userShare?.toFixed(2)}
                        </div>
                      )}
                      <Badge className={statusColors[transaction.status]} variant="outline">
                        {transaction.status}
                      </Badge>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>

            {/* Show More / Show Less button */}
            {transactions.length > 5 && (
              <div className="flex justify-center mt-2">
                <button
                  className="text-blue-600 text-sm font-medium hover:underline"
                  onClick={() => setShowAll(!showAll)}
                >
                  {showAll ? "Show Less" : "Show More"}
                </button>
              </div>
            )}
          </>
        )}

        {!isLoading && transactions.length === 0 && (
          <div className="text-center py-12">
            <Receipt className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-slate-600 mb-2">No expenses yet</h3>
            <p className="text-slate-500">Start by adding your first expense!</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
