'use client';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { motion } from "framer-motion";
import { Trash2, Users } from "lucide-react";
import React, { useState } from "react";

interface GroupMember {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  user_id: string;
  user_name: string;
}

interface GroupCardProps {
  id: string;
  name: string;
  members: GroupMember[];
  totalExpenses: number;
  memberCount?: number;
  onClick?: () => void;
  onDelete?: (groupId: string) => void;
  currentUserId?: string;
  createdBy?: string;
}

export function GroupCard({ 
  id, 
  name, 
  members, 
  totalExpenses, 
  memberCount, 
  onClick, 
  onDelete, 
  currentUserId, 
  createdBy 
}: GroupCardProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  
  // Display up to 3 avatars, with a +X indicator for remaining members
  const displayedMembers = members.slice(0, 3);
  const actualMemberCount = members.length; // Always use actual array length
  const remainingCount = actualMemberCount - displayedMembers.length;
  const canDelete = currentUserId === createdBy; // Only group creator can delete

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent card click
    
    if (!onDelete || !window.confirm(`Are you sure you want to delete "${name}"? This action cannot be undone.`)) {
      return;
    }

    setIsDeleting(true);
    try {
      await onDelete(id);
    } catch (error) {
      console.error('Error deleting group:', error);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ type: "spring", stiffness: 300 }}
    >
      <Card 
        onClick={onClick}
        className="cursor-pointer border-0 shadow-lg hover:shadow-xl bg-white/80 backdrop-blur-sm transition-all duration-300"
      >
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="bg-blue-100 text-blue-600 p-2 rounded-lg">
                <Users size={18} />
              </div>
              <h3 className="font-semibold text-lg text-slate-900">{name}</h3>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                {actualMemberCount} {actualMemberCount === 1 ? 'member' : 'members'}
              </Badge>
              {canDelete && (
                <Button
                  onClick={handleDelete}
                  disabled={isDeleting}
                  variant="ghost"
                  size="sm"
                  className="text-red-500 hover:text-red-700 hover:bg-red-50 p-1 h-8 w-8"
                >
                  <Trash2 size={14} />
                </Button>
              )}
            </div>
          </div>
          
          <div className="flex justify-between items-center">
            <div className="flex -space-x-2">
              {displayedMembers.map((member, index) => (
                <Avatar key={member.user_id || member.id || index} className="border-2 border-white">
                  <AvatarImage src={member.avatar} />
                  <AvatarFallback className="bg-gradient-to-br from-blue-400 to-indigo-500 text-white">
                    {(member.user_name || member.name).charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
              ))}
              
              {remainingCount > 0 && (
                <Avatar className="bg-slate-200 border-2 border-white">
                  <AvatarFallback className="bg-slate-200 text-slate-600">
                    +{remainingCount}
                  </AvatarFallback>
                </Avatar>
              )}
            </div>
            
            <div className="text-right">
              <p className="text-sm text-slate-500">Total Expenses</p>
              <p className="font-semibold text-lg text-emerald-600">${totalExpenses.toFixed(2)}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
