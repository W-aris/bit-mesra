'use client';
import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { GroupCard } from "@/components/groups/GroupCard";
import { CreateGroupDialog } from "@/components/groups/CreateGroupDialog";
import { motion } from "framer-motion";
import { Plus, Users } from "lucide-react";
import { useRouter } from 'next/navigation';

interface GroupMember {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  user_id: string;
  user_name: string;
}

interface Group {
  id: string;
  name: string;
  created_by: string;
  created_at: string;
  members: GroupMember[];
  totalExpenses: number;
  memberCount: number;
}

export default function GroupsPage() {
  const router = useRouter();
  const [groups, setGroups] = useState<Group[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [userId, setUserId] = useState<string>('');
  const [currentUser, setCurrentUser] = useState<{ email: string; name: string } | null>(null);
  
  useEffect(() => {
    // Get the actual logged-in user data from localStorage
    if (typeof window !== 'undefined') {
      const userData = localStorage.getItem('user');
      if (userData) {
        const user = JSON.parse(userData);
        setUserId(user.id);
        setCurrentUser({
          email: user.email,
          name: user.name
        });
        loadGroups(user.id);
      }
    }
  }, []);

  const loadGroups = async (currentUserId: string) => {
    try {
      setIsLoading(true);
      const response = await fetch(`/api/groups?userId=${currentUserId}`);
      const data = await response.json();
      
      if (data.success) {
        console.log('Loaded groups:', data.groups);
        console.log('Groups member details:', data.groups.map((g: Group) => ({ 
          name: g.name, 
          memberCount: g.memberCount, 
          membersLength: g.members.length,
          members: g.members
        })));
        setGroups(data.groups || []);
      } else {
        console.error('Failed to load groups:', data.error);
      }
    } catch (error) {
      console.error("Error loading groups:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateGroup = async (name: string, memberIds: string[]) => {
    try {
      console.log('Creating group with data:', { name, memberIds, userId });
      
      const response = await fetch('/api/groups', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name,
          createdBy: userId,
          memberIds: [...memberIds, userId] // Include current user
        }),
      });

      console.log('Response status:', response.status);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('Response error:', errorText);
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }

      const data = await response.json();
      console.log('Response data:', data);
      
      if (data.success) {
        // Refresh groups list
        loadGroups(userId);
      } else {
        throw new Error(data.error || 'Failed to create group');
      }
    } catch (error) {
      console.error("Error creating group:", error);
      throw error;
    }
  };

  const handleGroupClick = (groupId: string) => {
    router.push(`/groups/${groupId}`);
  };

  const handleDeleteGroup = async (groupId: string) => {
    try {
      const response = await fetch(`/api/groups?groupId=${groupId}&userId=${userId}`, {
        method: 'DELETE',
      });

      const data = await response.json();
      
      if (data.success) {
        // Refresh groups list
        loadGroups(userId);
      } else {
        alert(data.error || 'Failed to delete group');
      }
    } catch (error) {
      console.error("Error deleting group:", error);
      alert('Failed to delete group');
    }
  };

  // Animations for staggered list items
  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };
  
  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <h1 className="text-2xl md:text-3xl font-bold flex items-center gap-2 text-slate-900">
              <Users className="text-blue-500" />
              Your Groups
            </h1>
            <p className="text-slate-500 mt-1">Manage shared expenses with friends</p>
          </motion.div>
          
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <Button 
              onClick={() => setIsCreateDialogOpen(true)}
              className="bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600"
            >
              <Plus className="mr-1 h-4 w-4" />
              New Group
            </Button>
          </motion.div>
        </div>
        
        {isLoading ? (
          <div className="grid gap-4 grid-cols-1 md:grid-cols-2">
            {[1, 2].map((i) => (
              <div key={i} className="h-40 bg-white/40 rounded-lg animate-pulse"></div>
            ))}
          </div>
        ) : groups.length > 0 ? (
          <motion.div 
            className="grid gap-4 grid-cols-1 md:grid-cols-2"
            variants={container}
            initial="hidden"
            animate="show"
          >
            {groups.map((group) => (
              <motion.div key={group.id} variants={item}>
                <GroupCard
                  id={group.id}
                  name={group.name}
                  members={group.members}
                  memberCount={group.memberCount}
                  totalExpenses={group.totalExpenses}
                  onClick={() => handleGroupClick(group.id)}
                  onDelete={handleDeleteGroup}
                  currentUserId={userId}
                  createdBy={group.created_by}
                />
              </motion.div>
            ))}
          </motion.div>
        ) : (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-12"
          >
            <div className="bg-white/80 backdrop-blur-sm rounded-lg shadow p-6 max-w-md mx-auto">
              <Users className="h-12 w-12 mx-auto text-blue-300 mb-3" />
              <h3 className="text-lg font-semibold text-slate-800 mb-2">No Groups Yet</h3>
              <p className="text-slate-500 mb-4">Create your first group to start splitting expenses with friends</p>
              <Button 
                onClick={() => setIsCreateDialogOpen(true)}
                className="bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600"
              >
                <Plus className="mr-1 h-4 w-4" />
                Create Group
              </Button>
            </div>
          </motion.div>
        )}
      </div>
      
      <CreateGroupDialog
        isOpen={isCreateDialogOpen}
        onClose={() => setIsCreateDialogOpen(false)}
        onCreateGroup={handleCreateGroup}
      />
    </div>
  );
}
