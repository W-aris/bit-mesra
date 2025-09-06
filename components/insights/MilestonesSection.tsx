'use client';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { motion } from 'framer-motion';
import {
    Calendar,
    CheckCircle,
    Circle,
    DollarSign,
    Star,
    Target,
    Trophy,
    Users
} from 'lucide-react';

interface Milestone {
  title: string;
  description: string;
  achieved: boolean;
  type: 'spending' | 'activity' | 'social';
  progress?: number;
  target?: number;
}

interface MilestonesSectionProps {
  milestones: Milestone[];
  isLoading: boolean;
}

const milestoneIcons = {
  spending: DollarSign,
  activity: Calendar,
  social: Users
};

const milestoneColors = {
  spending: 'bg-gradient-to-r from-green-500 to-emerald-600',
  activity: 'bg-gradient-to-r from-blue-500 to-cyan-600',
  social: 'bg-gradient-to-r from-purple-500 to-pink-600'
};

const defaultMilestones: Milestone[] = [
  {
    title: 'First Steps',
    description: 'Welcome to ExpenseAI! Start tracking your expenses.',
    achieved: true,
    type: 'activity'
  },
  {
    title: '₹1,000 Club',
    description: 'Log ₹1,000 worth of shared expenses',
    achieved: false,
    type: 'spending',
    progress: 0,
    target: 1000
  },
  {
    title: 'Social Spender',
    description: 'Add expenses with 3 different friends',
    achieved: false,
    type: 'social',
    progress: 0,
    target: 3
  },
  {
    title: '10 Expense Streak',
    description: 'Log 10 expenses in the app',
    achieved: false,
    type: 'activity',
    progress: 0,
    target: 10
  }
];

const MilestoneCard = ({ milestone, index }: { milestone: Milestone; index: number }) => {
  const Icon = milestoneIcons[milestone.type];
  const StatusIcon = milestone.achieved ? CheckCircle : Circle;
  
  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.1 }}
      className="group"
    >
      <Card className={`overflow-hidden border transition-all duration-300 hover:shadow-lg ${
        milestone.achieved 
          ? 'bg-gradient-to-r from-green-50 to-emerald-50 border-green-200' 
          : 'bg-white border-slate-200 hover:border-slate-300'
      }`}>
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            {/* Status Icon */}
            <div className={`p-2 rounded-full ${
              milestone.achieved 
                ? 'bg-green-100' 
                : 'bg-slate-100 group-hover:bg-slate-200'
            } transition-colors`}>
              <StatusIcon className={`w-4 h-4 ${
                milestone.achieved ? 'text-green-600' : 'text-slate-400'
              }`} />
            </div>
            
            {/* Content */}
            <div className="flex-1 space-y-2">
              <div className="flex items-center gap-2">
                <h3 className={`font-semibold ${
                  milestone.achieved ? 'text-green-900' : 'text-slate-900'
                }`}>
                  {milestone.title}
                </h3>
                <Badge 
                  variant="secondary" 
                  className={`text-xs ${
                    milestone.achieved 
                      ? 'bg-green-100 text-green-700' 
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {milestone.type}
                </Badge>
              </div>
              
              <p className={`text-sm ${
                milestone.achieved ? 'text-green-700' : 'text-slate-600'
              }`}>
                {milestone.description}
              </p>
              
              {/* Progress Bar (if not achieved and has progress) */}
              {!milestone.achieved && milestone.progress !== undefined && milestone.target && (
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-slate-500">
                    <span>{milestone.progress}</span>
                    <span>{milestone.target}</span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-2">
                    <div 
                      className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${Math.min((milestone.progress / milestone.target) * 100, 100)}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
            
            {/* Type Icon */}
            <div className={`p-2 rounded-lg ${milestoneColors[milestone.type]}`}>
              <Icon className="w-4 h-4 text-white" />
            </div>
          </div>
          
          {milestone.achieved && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
              className="mt-3 flex items-center gap-1 text-green-600"
            >
              <Trophy className="w-3 h-3" />
              <span className="text-xs font-medium">Completed!</span>
            </motion.div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default function MilestonesSection({ milestones, isLoading }: MilestonesSectionProps) {
  // Use default milestones if none provided or combine with actual milestones
  const displayMilestones = milestones.length > 0 ? milestones : defaultMilestones;
  const achievedCount = displayMilestones.filter(m => m.achieved).length;
  
  if (isLoading) {
    return (
      <Card className="shadow-lg border-0 bg-white/80 backdrop-blur-sm">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Target className="w-5 h-5 text-amber-600" />
            <CardTitle className="text-slate-900">Milestones</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-start gap-3">
                <Skeleton className="w-8 h-8 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-full" />
                </div>
                <Skeleton className="w-8 h-8 rounded-lg" />
              </div>
            ))}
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
              <Target className="w-5 h-5 text-amber-600" />
              <CardTitle className="text-slate-900">Milestones</CardTitle>
            </div>
            <Badge variant="secondary" className="bg-amber-100 text-amber-700">
              {achievedCount}/{displayMilestones.length} completed
            </Badge>
          </div>
          
          {/* Progress Summary */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="flex items-center gap-2 p-3 bg-gradient-to-r from-amber-50 to-yellow-50 rounded-lg border border-amber-100"
          >
            <Star className="w-4 h-4 text-amber-600" />
            <p className="text-sm text-amber-700">
              {achievedCount === displayMilestones.length 
                ? "🎉 All milestones completed! You're amazing!"
                : `${displayMilestones.length - achievedCount} more to go - keep it up!`
              }
            </p>
          </motion.div>
        </CardHeader>
        
        <CardContent>
          <div className="space-y-3">
            {displayMilestones.map((milestone, index) => (
              <MilestoneCard 
                key={milestone.title} 
                milestone={milestone} 
                index={index}
              />
            ))}
          </div>
          
          {/* Achievement Encouragement */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
            className="mt-6 text-center"
          >
            <p className="text-xs text-slate-500">
              Milestones celebrate your progress and encourage healthy spending habits. 
              Keep using ExpenseAI to unlock more achievements!
            </p>
          </motion.div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
