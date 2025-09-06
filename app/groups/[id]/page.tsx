'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  ArrowLeft, 
  Users, 
  Plus, 
  MessageCircle, 
  Receipt,
  DollarSign,
  Calendar,
  Eye
} from 'lucide-react';
import { motion } from 'framer-motion';
import GroupExpenseDialog from '@/components/groups/GroupExpenseDialog';
import GroupChatSection from '@/components/groups/GroupChatSection';

interface GroupMember {
  id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  joined_at: string;
}

interface GroupExpense {
  id: string;
  description: string;
  amount: number;
  category: string;
  created_by: string;
  created_by_name: string;
  created_at: string;
  splits: {
    user_id: string;
    user_name: string;
    amount: number;
    paid: boolean;
  }[];
}

interface Group {
  id: string;
  name: string;
  created_by: string;
  created_at: string;
  members: GroupMember[];
  memberCount: number;
  totalExpenses: number;
}

export default function GroupDetailPage() {
  const params = useParams();
  const router = useRouter();
  const groupId = params.id as string;
  
  const [group, setGroup] = useState<Group | null>(null);
  const [expenses, setExpenses] = useState<GroupExpense[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [userId, setUserId] = useState<string>('');
  const [isExpenseDialogOpen, setIsExpenseDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('expenses');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const userData = localStorage.getItem('user');
      if (userData) {
        const user = JSON.parse(userData);
        setUserId(user.id);
        loadGroupData(groupId, user.id);
      }
    }
  }, [groupId]);

  const loadGroupData = async (groupId: string, currentUserId: string) => {
    try {
      setIsLoading(true);
      
      // Load group details
      const groupResponse = await fetch(`/api/groups/${groupId}?userId=${currentUserId}`);
      const groupData = await groupResponse.json();
      
      if (groupData.success) {
        setGroup(groupData.group);
      }

      // Load group expenses
      const expensesResponse = await fetch(`/api/groups/${groupId}/expenses?userId=${currentUserId}`);
      const expensesData = await expensesResponse.json();
      
      if (expensesData.success) {
        setExpenses(expensesData.expenses || []);
      }
      
    } catch (error) {
      console.error('Error loading group data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateExpense = async (expenseData: any) => {
    try {
      const response = await fetch(`/api/groups/${groupId}/expenses`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...expenseData,
          createdBy: userId,
          groupId
        }),
      });

      const data = await response.json();
      
      if (data.success) {
        // Refresh expenses
        const expensesResponse = await fetch(`/api/groups/${groupId}/expenses?userId=${userId}`);
        const expensesData = await expensesResponse.json();
        
        if (expensesData.success) {
          setExpenses(expensesData.expenses || []);
        }
      } else {
        throw new Error(data.error || 'Failed to create expense');
      }
    } catch (error) {
      console.error('Error creating expense:', error);
      throw error;
    }
  };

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

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading group...</p>
        </div>
      </div>
    );
  }

  if (!group) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-slate-800 mb-2">Group not found</h2>
          <Button onClick={() => router.push('/groups')} variant="outline">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Groups
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-4 md:p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col md:flex-row md:items-center justify-between mb-8"
        >
          <div className="flex items-center gap-4 mb-4 md:mb-0">
            <Button
              variant="outline"
              onClick={() => router.push('/groups')}
              className="rounded-full"
            >
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-2">
                <Users className="text-blue-500" />
                {group.name}
              </h1>
              <p className="text-slate-600">
                {group.memberCount} members • Created {new Date(group.created_at).toLocaleDateString()}
              </p>
            </div>
          </div>
          
          <div className="flex gap-3">
            <Button
              onClick={() => setIsExpenseDialogOpen(true)}
              className="bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600"
            >
              <Plus className="w-4 h-4 mr-2" />
              Split Expense
            </Button>
          </div>
        </motion.div>

        {/* Group Overview */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8"
        >
          <Card className="bg-white/80 backdrop-blur-sm shadow-lg border-0">
            <CardContent className="p-6 text-center">
              <Users className="w-8 h-8 text-blue-500 mx-auto mb-2" />
              <h3 className="text-2xl font-bold text-slate-900">{group.memberCount}</h3>
              <p className="text-slate-600">Members</p>
            </CardContent>
          </Card>
          
          <Card className="bg-white/80 backdrop-blur-sm shadow-lg border-0">
            <CardContent className="p-6 text-center">
              <Receipt className="w-8 h-8 text-green-500 mx-auto mb-2" />
              <h3 className="text-2xl font-bold text-slate-900">{expenses.length}</h3>
              <p className="text-slate-600">Expenses</p>
            </CardContent>
          </Card>
          
          <Card className="bg-white/80 backdrop-blur-sm shadow-lg border-0">
            <CardContent className="p-6 text-center">
              <DollarSign className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
              <h3 className="text-2xl font-bold text-slate-900">${group.totalExpenses.toFixed(2)}</h3>
              <p className="text-slate-600">Total Spent</p>
            </CardContent>
          </Card>
        </motion.div>

        {/* Main Content */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList className="grid w-full grid-cols-3 bg-white/80 backdrop-blur-sm">
              <TabsTrigger value="expenses" className="flex items-center gap-2">
                <Receipt className="w-4 h-4" />
                Expenses
              </TabsTrigger>
              <TabsTrigger value="members" className="flex items-center gap-2">
                <Users className="w-4 h-4" />
                Members
              </TabsTrigger>
              <TabsTrigger value="chat" className="flex items-center gap-2">
                <MessageCircle className="w-4 h-4" />
                Chat
              </TabsTrigger>
            </TabsList>

            <TabsContent value="expenses" className="space-y-4">
              {expenses.length === 0 ? (
                <Card className="bg-white/80 backdrop-blur-sm shadow-lg border-0">
                  <CardContent className="p-12 text-center">
                    <Receipt className="w-16 h-16 text-slate-400 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-slate-700 mb-2">No expenses yet</h3>
                    <p className="text-slate-500 mb-6">Start by splitting your first expense with the group</p>
                    <Button 
                      onClick={() => setIsExpenseDialogOpen(true)}
                      className="bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Split First Expense
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                expenses.map((expense, index) => (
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
                                <span className="flex items-center gap-1">
                                  <Calendar className="w-4 h-4" />
                                  {new Date(expense.created_at).toLocaleDateString()}
                                </span>
                                <span>by {expense.created_by_name}</span>
                              </div>
                            </div>
                          </div>

                          <div className="text-right">
                            <p className="text-2xl font-bold text-slate-900">
                              ${expense.amount.toFixed(2)}
                            </p>
                            <p className="text-sm text-slate-500">
                              Split {expense.splits.length} ways
                            </p>
                          </div>

                          <div className="ml-4">
                            <Button variant="outline" size="icon" className="rounded-full">
                              <Eye className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>

                        {/* Splits Preview */}
                        <div className="mt-4 pt-4 border-t border-slate-200">
                          <div className="space-y-2">
                            {expense.splits.slice(0, 3).map((split, idx) => (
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
                                
                                <Badge className={split.paid ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}>
                                  {split.paid ? "✓ Paid" : "Pending"}
                                </Badge>
                              </div>
                            ))}
                            {expense.splits.length > 3 && (
                              <p className="text-xs text-slate-500">
                                +{expense.splits.length - 3} more people
                              </p>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))
              )}
            </TabsContent>

            <TabsContent value="members" className="space-y-4">
              <Card className="bg-white/80 backdrop-blur-sm shadow-lg border-0">
                <CardHeader>
                  <CardTitle>Group Members</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {group.members.map((member) => (
                    <div key={member.user_id} className="flex items-center justify-between p-3 rounded-lg bg-slate-50">
                      <div className="flex items-center gap-3">
                        <Avatar>
                          <AvatarFallback className="bg-gradient-to-r from-blue-400 to-purple-400 text-white">
                            {member.user_name.split(' ').map(n => n[0]).join('')}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">{member.user_name}</p>
                          <p className="text-sm text-slate-500">{member.user_email}</p>
                        </div>
                      </div>
                      
                      <Badge variant="outline">
                        {member.user_id === group.created_by ? 'Admin' : 'Member'}
                      </Badge>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="chat">
              <GroupChatSection groupId={groupId} currentUserId={userId} />
            </TabsContent>
          </Tabs>
        </motion.div>
      </div>

      {/* Group Expense Dialog */}
      <GroupExpenseDialog
        isOpen={isExpenseDialogOpen}
        onClose={() => setIsExpenseDialogOpen(false)}
        onCreateExpense={handleCreateExpense}
        groupMembers={group.members}
        currentUserId={userId}
      />
    </div>
  );
}
