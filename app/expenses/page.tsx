'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from '@/components/ui/dialog';
import { 
  Plus, 
  Search, 
  Filter, 
  Calendar, 
  DollarSign, 
  Users, 
  TrendingUp,
  TrendingDown,
  Eye,
  Receipt,
  ArrowUpDown,
  X
} from 'lucide-react';
import { motion } from 'framer-motion';
import Link from 'next/link';

// Dollar Animation Component
const DollarAnimation: React.FC<{ x: number; y: number; id: string }> = ({ x, y, id }) => (
  <motion.div
    key={id}
    initial={{ 
      opacity: 1, 
      scale: 1, 
      x: 0, 
      y: 0,
      rotate: 0 
    }}
    animate={{ 
      opacity: 0, 
      scale: 1.5, 
      x: x, 
      y: y,
      rotate: 720 
    }}
    transition={{ 
      duration: 2, 
      ease: "easeOut",
      delay: Math.random() * 0.3 
    }}
    className="absolute pointer-events-none text-3xl font-bold text-green-500 z-50"
    style={{ 
      left: '50%', 
      top: '50%',
      transform: 'translate(-50%, -50%)'
    }}
  >
    �
  </motion.div>
);

// Detailed Expense Modal Component
const ExpenseDetailModal: React.FC<{
  expense: Expense | null;
  isOpen: boolean;
  onClose: () => void;
  currentUserId: string;
  onPayExpense: (expenseId: string, splitUserId?: string) => void;
  payingExpenseId: string | null;
  getCategoryIcon: (category: string) => string;
  getCategoryColor: (category: string) => string;
}> = ({ 
  expense, 
  isOpen, 
  onClose, 
  currentUserId, 
  onPayExpense, 
  payingExpenseId,
  getCategoryIcon,
  getCategoryColor 
}) => {
  if (!expense) return null;

  const totalPaid = expense.splits.filter(split => split.paid).reduce((sum, split) => sum + split.amount, 0);
  const totalUnpaid = expense.total_amount - totalPaid;
  const userSplit = expense.splits.find(split => split.user_id === currentUserId);

  return (
    
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3 text-xl">
            <div className="bg-slate-100 p-2 rounded-full">
              <span className="text-2xl">{getCategoryIcon(expense.category)}</span>
            </div>
            {expense.description}
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Expense Overview */}
          <div className="grid grid-cols-2 gap-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-slate-600">Total Amount</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-slate-900">${expense.total_amount.toFixed(2)}</p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-slate-600">Your Share</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-slate-900">${(userSplit?.amount || 0).toFixed(2)}</p>
                {userSplit && (
                  <Badge className={userSplit.paid ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}>
                    {userSplit.paid ? "✓ Paid" : "Pending"}
                  </Badge>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Expense Details */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Expense Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Category</span>
                <div className="flex gap-2">
                  <Badge className={getCategoryColor(expense.category)}>
                    {expense.category}
                  </Badge>
                  {expense.subcategory && (
                    <Badge variant="outline" className="bg-slate-50 text-slate-700 border-slate-200">
                      {expense.subcategory}
                    </Badge>
                  )}
                </div>
              </div>
              {expense.group_name && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Group</span>
                  <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                    📱 {expense.group_name}
                  </Badge>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Date</span>
                <span className="font-medium">{new Date(expense.created_at).toLocaleDateString('en-US', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Created by</span>
                <span className="font-medium">{expense.created_by === currentUserId ? 'You' : expense.created_by}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Split between</span>
                <span className="font-medium">{expense.splits.length} people</span>
              </div>
            </CardContent>
          </Card>

          {/* Payment Status Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Payment Status</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 mb-4">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Total Paid</span>
                  <span className="font-medium text-green-600">${totalPaid.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Remaining</span>
                  <span className="font-medium text-amber-600">${totalUnpaid.toFixed(2)}</span>
                </div>
              </div>
              
              <div className="w-full bg-slate-200 rounded-full h-2">
                <div 
                  className="bg-green-500 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${(totalPaid / expense.total_amount) * 100}%` }}
                ></div>
              </div>
            </CardContent>
          </Card>

          {/* Split Details */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Split Details</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {expense.splits.map((split, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 rounded-lg border">
                    <div className="flex items-center gap-3">
                      <Avatar className="w-10 h-10">
                        <AvatarFallback className="bg-gradient-to-r from-blue-400 to-purple-400 text-white font-medium">
                          {split.user_name.split(' ').map(n => n[0]).join('')}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{split.user_id === currentUserId ? 'You' : split.user_name}</p>
                        <p className="text-sm text-slate-500">${split.amount.toFixed(2)}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      {split.paid ? (
                        <Badge className="bg-green-100 text-green-800 border-green-200">
                          ✓ Paid
                        </Badge>
                      ) : split.user_id === currentUserId ? (
                        <Button
                          onClick={() => onPayExpense(expense.id, split.user_id)}
                          disabled={payingExpenseId === expense.id}
                          size="sm"
                          className="bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600"
                        >
                          {payingExpenseId === expense.id ? "Paying..." : "Pay Now"}
                        </Button>
                      ) : (
                        <Badge variant="outline" className="text-amber-600 border-amber-200">
                          Pending
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  );
};

interface Expense {
  id: string;
  description: string;
  amount: number;
  total_amount: number; // Add total amount
  category: string;
  subcategory?: string; // Add subcategory
  created_at: string;
  user_amount: number;
  created_by: string;
  group_id?: string; // Add group ID
  group_name?: string; // Add group name
  paid: boolean; // Add payment status
  splits: {
    user_id: string;
    user_name: string;
    amount: number;
    paid: boolean; // Add payment status for each split
  }[];
}

interface Balance {
  userId: string;
  userName: string;
  owesYou: number;
  youOwe: number;
  netBalance: number;
}

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [balances, setBalances] = useState<Balance[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [timeFilter, setTimeFilter] = useState('recent');
  const [sortBy, setSortBy] = useState('date');
  const [payingExpenseId, setPayingExpenseId] = useState<string | null>(null);
  const [dollarAnimations, setDollarAnimations] = useState<{ id: string; x: number; y: number }[]>([]);
  const [userId, setUserId] = useState<string>('');
  const [currentUser, setCurrentUser] = useState<{ email: string; name: string } | null>(null);
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null);
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);

  useEffect(() => {
    // Get the actual logged-in user data from localStorage
    if (typeof window !== 'undefined') {
      const userData = localStorage.getItem('user');
      console.log('Raw user data from localStorage:', userData);
      if (userData) {
        const user = JSON.parse(userData);
        console.log('Parsed user data:', user);
        console.log('Setting userId to:', user.id);
        setUserId(user.id);
        setCurrentUser({
          email: user.email,
          name: user.name
        });
      } else {
        console.log('No user data found in localStorage');
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (userId) {
      loadExpenses();
      loadBalances();
    }
  }, [userId, timeFilter, categoryFilter]);

  const loadExpenses = async () => {
    try {
      console.log('Loading expenses for userId:', userId);
      const params = new URLSearchParams({
        userId,
        timeframe: timeFilter,
        limit: '50'
      });
      
      if (categoryFilter !== 'all') {
        params.append('category', categoryFilter);
      }

      const url = `/api/expenses/history?${params}`;
      console.log('Fetching expenses from:', url);
      const response = await fetch(url);
      const data = await response.json();
      
      console.log('Expenses API response:', data);
      
      if (data.success) {
        console.log('Setting expenses:', data.expenses);
        setExpenses(data.expenses);
      } else {
        console.error('Failed to load expenses:', data.error);
      }
    } catch (error) {
      console.error('Error loading expenses:', error);
    }
  };

  const loadBalances = async () => {
    try {
      const response = await fetch(`/api/balances?userId=${userId}`);
      const data = await response.json();
      
      if (data.success) {
        setBalances(data.balances);
      }
    } catch (error) {
      console.error('Error loading balances:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePayExpense = async (expenseId: string, splitUserId?: string) => {
    setPayingExpenseId(expenseId);
    
    try {
      // Trigger dollar animation with better positioning
      const randomDollars = Array.from({ length: 8 }, (_, i) => ({
        id: `${expenseId}-${i}-${Date.now()}`,
        x: (Math.random() - 0.5) * 400, // Wider spread
        y: (Math.random() - 0.5) * 300  // Taller spread
      }));
      setDollarAnimations(randomDollars);

      // Make API call to update payment status in database
      const response = await fetch(`/api/expenses/${expenseId}/pay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, splitUserId })
      });

      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.error || 'Failed to update payment status');
      }

      console.log('Payment successful, refreshing expenses and balances...');

      // Reload both expenses and balances to reflect the payment
      await Promise.all([
        loadExpenses(),
        loadBalances()
      ]);

      // Clear animations after 3 seconds
      setTimeout(() => {
        setDollarAnimations([]);
        setPayingExpenseId(null);
      }, 3000);

    } catch (error) {
      console.error('Error paying expense:', error);
      setPayingExpenseId(null);
      setDollarAnimations([]);
      
      // Show error message to user
      alert('Failed to process payment. Please try again.');
    }
  };

  const handleViewExpense = (expense: Expense) => {
    setSelectedExpense(expense);
    setIsExpenseModalOpen(true);
  };

  const handleCloseExpenseModal = () => {
    setIsExpenseModalOpen(false);
    setSelectedExpense(null);
  };

  const filteredExpenses = expenses.filter(expense =>
    expense.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const sortedExpenses = [...filteredExpenses].sort((a, b) => {
    switch (sortBy) {
      case 'amount':
        return b.amount - a.amount;
      case 'category':
        return a.category.localeCompare(b.category);
      default:
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    }
  });

  const totalSpent = expenses.reduce((sum, expense) => sum + expense.user_amount, 0);
  const totalOwed = balances.reduce((sum, balance) => sum + balance.owesYou, 0);
  const totalOwe = balances.reduce((sum, balance) => sum + balance.youOwe, 0);

  const getCategoryIcon = (category: string) => {
    const icons: { [key: string]: string } = {
      food: '🍽️',
      transport: '🚗',
      entertainment: '🎬',
      shopping: '🛒',
      utilities: '⚡',
      travel: '✈️',
      healthcare: '🏥',
      education: '📚',
      default: '📋'
    };
    return icons[category] || icons.default;
  };

  const getCategoryColor = (category: string) => {
    const colors: { [key: string]: string } = {
      food: 'bg-orange-100 text-orange-800',
      transport: 'bg-blue-100 text-blue-800',
      entertainment: 'bg-purple-100 text-purple-800',
      shopping: 'bg-pink-100 text-pink-800',
      utilities: 'bg-yellow-100 text-yellow-800',
      travel: 'bg-green-100 text-green-800',
      healthcare: 'bg-red-100 text-red-800',
      education: 'bg-indigo-100 text-indigo-800',
      default: 'bg-gray-100 text-gray-800'
    };
    return colors[category] || colors.default;
  };

  // Check if user is logged in
  if (!userId && !isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-slate-900 mb-4">Please Log In</h2>
          <p className="text-slate-600 mb-6">You need to be logged in to view your expenses.</p>
          <Link href="/signin">
            <Button className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600">
              Go to Sign In
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading your expenses...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-4 md:p-6 relative">
      {/* Global Dollar Animation Container */}
      {dollarAnimations.length > 0 && (
        <div className="fixed inset-0 pointer-events-none z-50 flex items-center justify-center">
          {dollarAnimations.map((dollar) => (
            <DollarAnimation
              key={dollar.id}
              x={dollar.x}
              y={dollar.y}
              id={dollar.id}
            />
          ))}
        </div>
      )}
      
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col md:flex-row md:items-center justify-between mb-8"
        >
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-slate-900 mb-2">
              Your Expenses
            </h1>
            <p className="text-slate-600">
              Track, split, and manage your expenses with friends
            </p>
          </div>
          <div className="flex gap-3 mt-4 md:mt-0">
            <Link href="/expenses/add">
              <Button className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white shadow-lg">
                <Plus className="w-4 h-4 mr-2" />
                Add Expense
              </Button>
            </Link>
          </div>
        </motion.div>

        {/* Summary Cards */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8"
        >
          <Card className="bg-white/80 backdrop-blur-sm shadow-lg border-0">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-600 mb-1">Total Spent</p>
                  <p className="text-2xl font-bold text-slate-900">${totalSpent.toFixed(2)}</p>
                </div>
                <div className="bg-blue-100 p-3 rounded-full">
                  <DollarSign className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/80 backdrop-blur-sm shadow-lg border-0">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-600 mb-1">Owed to You</p>
                  <p className="text-2xl font-bold text-green-600">${totalOwed.toFixed(2)}</p>
                </div>
                <div className="bg-green-100 p-3 rounded-full">
                  <TrendingUp className="w-6 h-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/80 backdrop-blur-sm shadow-lg border-0">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-600 mb-1">You Owe</p>
                  <p className="text-2xl font-bold text-red-600">${totalOwe.toFixed(2)}</p>
                </div>
                <div className="bg-red-100 p-3 rounded-full">
                  <TrendingDown className="w-6 h-6 text-red-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/80 backdrop-blur-sm shadow-lg border-0">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-600 mb-1">Net Balance</p>
                  <p className={`text-2xl font-bold ${(totalOwed - totalOwe) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    ${(totalOwed - totalOwe).toFixed(2)}
                  </p>
                </div>
                <div className="bg-purple-100 p-3 rounded-full">
                  <Users className="w-6 h-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Filters and Search */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white/80 backdrop-blur-sm rounded-xl shadow-lg border-0 p-6 mb-8"
        >
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label htmlFor="search">Search Expenses</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  id="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search descriptions..."
                  className="pl-10"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="food">🍽️ Food & Dining</SelectItem>
                  <SelectItem value="transport">🚗 Transport</SelectItem>
                  <SelectItem value="entertainment">🎬 Entertainment</SelectItem>
                  <SelectItem value="shopping">🛒 Shopping</SelectItem>
                  <SelectItem value="utilities">⚡ Utilities</SelectItem>
                  <SelectItem value="travel">✈️ Travel</SelectItem>
                  <SelectItem value="healthcare">🏥 Healthcare</SelectItem>
                  <SelectItem value="education">📚 Education</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Time Period</Label>
              <Select value={timeFilter} onValueChange={setTimeFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="recent">All Time</SelectItem>
                  <SelectItem value="today">Today</SelectItem>
                  <SelectItem value="this_week">This Week</SelectItem>
                  <SelectItem value="this_month">This Month</SelectItem>
                  <SelectItem value="last_month">Last Month</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Sort By</Label>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="date">Date</SelectItem>
                  <SelectItem value="amount">Amount</SelectItem>
                  <SelectItem value="category">Category</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </motion.div>

        {/* Expenses List */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="space-y-4"
        >
          {sortedExpenses.length === 0 ? (
            <Card className="bg-white/80 backdrop-blur-sm shadow-lg border-0">
              <CardContent className="p-12 text-center">
                <Receipt className="w-16 h-16 text-slate-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-slate-700 mb-2">No expenses found</h3>
                <p className="text-slate-500 mb-6">
                  {searchTerm || categoryFilter !== 'all' 
                    ? 'Try adjusting your filters or search terms'
                    : 'Start by adding your first expense'
                  }
                </p>
                <Link href="/expenses/add">
                  <Button className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600">
                    <Plus className="w-4 h-4 mr-2" />
                    Add First Expense
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            sortedExpenses.map((expense, index) => (
              <motion.div
                key={expense.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 * index }}
              >
                <Card className="bg-white/80 backdrop-blur-sm shadow-lg border-0 hover:shadow-xl transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 flex-1">
                        <div className="bg-slate-100 p-3 rounded-full">
                          <span className="text-2xl">{getCategoryIcon(expense.category)}</span>
                        </div>
                        
                        <div className="flex-1">
                          <h3 className="font-semibold text-slate-900 mb-1">
                            {expense.description}
                          </h3>
                          <div className="flex items-center gap-3 text-sm text-slate-600">
                            <Badge className={getCategoryColor(expense.category)}>
                              {expense.category}
                            </Badge>
                            {expense.subcategory && (
                              <Badge variant="outline" className="bg-slate-50 text-slate-700 border-slate-200">
                                {expense.subcategory}
                              </Badge>
                            )}
                            {expense.group_name && (
                              <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                                📱 {expense.group_name}
                              </Badge>
                            )}
                            <span className="flex items-center gap-1">
                              <Calendar className="w-4 h-4" />
                              {new Date(expense.created_at).toLocaleDateString()}
                            </span>
                            <span className="flex items-center gap-1">
                              <Users className="w-4 h-4" />
                              {expense.splits.length} people
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="text-right">
                        {expense.user_amount > 0 ? (
                          <>
                            <p className="text-sm text-slate-600 mb-1">Your share</p>
                            <p className="text-2xl font-bold text-slate-900">
                              ${expense.user_amount.toFixed(2)}
                            </p>
                            <p className="text-sm text-slate-500">
                              of ${expense.total_amount.toFixed(2)}
                            </p>
                          </>
                        ) : (
                          <>
                            <p className="text-sm text-slate-600 mb-1">You created</p>
                            <p className="text-2xl font-bold text-slate-900">
                              ${expense.total_amount.toFixed(2)}
                            </p>
                            <p className="text-sm text-slate-500">
                              Total expense
                            </p>
                          </>
                        )}
                      </div>

                      <div className="ml-4 flex items-center gap-2">
                        {/* Payment Status - only show if user has an amount to pay */}
                        {expense.user_amount > 0 && (
                          expense.paid ? (
                            <Badge className="bg-green-100 text-green-800 border-green-200">
                              ✓ Paid
                            </Badge>
                          ) : (
                            <div className="relative">
                              <Button
                                onClick={() => handlePayExpense(expense.id)}
                                disabled={payingExpenseId === expense.id}
                                className="bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white shadow-lg"
                                size="sm"
                              >
                                {payingExpenseId === expense.id ? (
                                  <div className="flex items-center gap-2">
                                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                                    Paying...
                                  </div>
                                ) : (
                                  <>
                                    <DollarSign className="w-4 h-4 mr-1" />
                                    Pay
                                  </>
                                )}
                              </Button>
                            </div>
                          )
                        )}
                        
                        {expense.user_amount === 0 && (
                          <Badge className="bg-blue-100 text-blue-800 border-blue-200">
                            Creator
                          </Badge>
                        )}
                        
                        <Button 
                          variant="outline" 
                          size="icon" 
                          className="rounded-full"
                          onClick={() => handleViewExpense(expense)}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>

                    {/* Participants Preview */}
                    <div className="mt-4 pt-4 border-t border-slate-200">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-slate-600">Split with:</span>
                          <div className="flex -space-x-2">
                            {expense.splits.slice(0, 4).map((split, idx) => (
                              <Avatar key={idx} className="w-8 h-8 border-2 border-white">
                                <AvatarFallback className="text-xs bg-gradient-to-r from-blue-400 to-purple-400 text-white">
                                  {split.user_name.split(' ').map(n => n[0]).join('')}
                                </AvatarFallback>
                              </Avatar>
                            ))}
                            {expense.splits.length > 4 && (
                              <div className="w-8 h-8 rounded-full bg-slate-200 border-2 border-white flex items-center justify-center text-xs text-slate-600">
                                +{expense.splits.length - 4}
                              </div>
                            )}
                          </div>
                        </div>
                        
                        <Badge variant="outline" className="text-xs">
                          {expense.created_by === userId ? 'You paid' : 'Split expense'}
                        </Badge>
                      </div>

                      {/* Individual Split Status */}
                      <div className="space-y-2">
                        {expense.splits.map((split, idx) => (
                          <div key={idx} className="flex items-center justify-between text-sm">
                            <div className="flex items-center gap-2">
                              <Avatar className="w-6 h-6">
                                <AvatarFallback className="text-xs bg-gradient-to-r from-blue-400 to-purple-400 text-white">
                                  {split.user_name.split(' ').map(n => n[0]).join('')}
                                </AvatarFallback>
                              </Avatar>
                              <span className="text-slate-700">{split.user_name}</span>
                              <span className="text-slate-500">${split.amount.toFixed(2)}</span>
                            </div>
                            
                            <div className="flex items-center gap-2">
                              {split.paid ? (
                                <Badge className="bg-green-100 text-green-800 border-green-200 text-xs">
                                  ✓ Paid
                                </Badge>
                              ) : split.user_id === userId ? (
                                <Button
                                  onClick={() => handlePayExpense(expense.id, split.user_id)}
                                  disabled={payingExpenseId === expense.id}
                                  size="sm"
                                  className="bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white text-xs px-2 py-1 h-6"
                                >
                                  Pay
                                </Button>
                              ) : (
                                <Badge variant="outline" className="text-xs text-amber-600 border-amber-200">
                                  Pending
                                </Badge>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))
          )}
        </motion.div>

        {/* Global Dollar Animation Container */}
        {dollarAnimations.length > 0 && (
          <div className="fixed inset-0 pointer-events-none z-50">
            {dollarAnimations.map((dollar) => (
              <DollarAnimation
                key={dollar.id}
                x={dollar.x}
                y={dollar.y}
                id={dollar.id}
              />
            ))}
          </div>
        )}

        {/* Expense Detail Modal */}
        <ExpenseDetailModal
          expense={selectedExpense}
          isOpen={isExpenseModalOpen}
          onClose={handleCloseExpenseModal}
          currentUserId={userId}
          onPayExpense={handlePayExpense}
          payingExpenseId={payingExpenseId}
          getCategoryIcon={getCategoryIcon}
          getCategoryColor={getCategoryColor}
        />
      </div>
    </div>
  );
}
