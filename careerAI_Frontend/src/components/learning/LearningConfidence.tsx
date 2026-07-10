import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import {
  Rocket,
  Trophy,
  Target,
  Flame,
  Star,
  Zap,
  Brain,
  TrendingUp,
  Award,
  Heart,
  MessageSquare,
} from 'lucide-react';

interface LearningConfidenceProps {
  overallMastery: number;
  completedPhases: number;
  totalPhases: number;
  currentStreak: number;
  skillsMastered: number;
  totalSkills: number;
  careerGoal?: string;
  estimatedTimeToGoal?: string;
}

// Motivational messages based on progress
const getMotivationalMessage = (mastery: number, completed: number, total: number): { message: string; icon: React.ReactNode } => {
  const progress = (completed / total) * 100;
  
  if (mastery >= 80 && progress >= 80) {
    return { 
      message: "You're a rockstar! 🌟 Almost at the finish line!", 
      icon: <Trophy className="w-5 h-5 text-yellow-500" /> 
    };
  }
  if (mastery >= 60 && progress >= 50) {
    return { 
      message: "Incredible progress! You're truly dedicated. Keep pushing! 💪", 
      icon: <Flame className="w-5 h-5 text-orange-500" /> 
    };
  }
  if (progress >= 25) {
    return { 
      message: "Great momentum! Each step brings you closer to your goal.", 
      icon: <Rocket className="w-5 h-5 text-blue-500" /> 
    };
  }
  if (completed > 0) {
    return { 
      message: "Awesome start! The journey of a thousand miles begins with one step.", 
      icon: <Star className="w-5 h-5 text-purple-500" /> 
    };
  }
  return { 
    message: "Your learning adventure awaits! Let's make it happen! 🎯", 
    icon: <Target className="w-5 h-5 text-primary" /> 
  };
};

// Milestone achievements
const MILESTONES = [
  { threshold: 10, title: 'First Steps', description: '10% complete!', icon: '🌱' },
  { threshold: 25, title: 'Quarter Way', description: '25% done!', icon: '🌿' },
  { threshold: 50, title: 'Halfway Hero', description: 'Halfway there!', icon: '🌳' },
  { threshold: 75, title: 'Final Stretch', description: '75% achieved!', icon: '🌲' },
  { threshold: 90, title: 'Almost There', description: '90% mastered!', icon: '🏔️' },
  { threshold: 100, title: 'Champion', description: 'Complete mastery!', icon: '🏆' },
];

export function LearningConfidence({
  overallMastery,
  completedPhases,
  totalPhases,
  currentStreak,
  skillsMastered,
  totalSkills,
  careerGoal,
  estimatedTimeToGoal,
}: LearningConfidenceProps) {
  const progress = totalPhases > 0 ? (completedPhases / totalPhases) * 100 : 0;
  const { message, icon } = getMotivationalMessage(overallMastery, completedPhases, totalPhases);
  
  // Find achieved and next milestones
  const achievedMilestones = MILESTONES.filter(m => progress >= m.threshold);
  const nextMilestone = MILESTONES.find(m => progress < m.threshold);
  
  // Calculate confidence level
  const confidenceLevel = Math.round((overallMastery * 0.6) + (progress * 0.4));
  
  const getConfidenceLabel = (level: number) => {
    if (level >= 80) return { label: 'Very Confident', color: 'text-green-500 bg-green-500/10' };
    if (level >= 60) return { label: 'Confident', color: 'text-blue-500 bg-blue-500/10' };
    if (level >= 40) return { label: 'Building Confidence', color: 'text-yellow-500 bg-yellow-500/10' };
    if (level >= 20) return { label: 'Learning', color: 'text-orange-500 bg-orange-500/10' };
    return { label: 'Just Starting', color: 'text-muted-foreground bg-muted' };
  };
  
  const confidence = getConfidenceLabel(confidenceLevel);

  return (
    <div className="space-y-4">
      {/* Motivational Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-3 p-4 rounded-xl bg-gradient-to-r from-primary/10 via-accent/10 to-primary/5 border border-primary/20"
      >
        <div className="p-2 rounded-full bg-background">
          {icon}
        </div>
        <div className="flex-1">
          <p className="font-medium text-foreground">{message}</p>
          {careerGoal && (
            <p className="text-sm text-muted-foreground mt-0.5">
              Goal: <span className="text-primary font-medium">{careerGoal}</span>
              {estimatedTimeToGoal && ` • ${estimatedTimeToGoal} to mastery`}
            </p>
          )}
        </div>
      </motion.div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {/* Confidence Meter */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="h-full">
            <CardContent className="p-4 text-center">
              <div className="relative w-16 h-16 mx-auto mb-2">
                <svg className="w-full h-full -rotate-90">
                  <circle
                    cx="32" cy="32" r="28"
                    stroke="currentColor" strokeWidth="6" fill="none"
                    className="text-muted"
                  />
                  <circle
                    cx="32" cy="32" r="28"
                    stroke="currentColor" strokeWidth="6" fill="none"
                    strokeDasharray={`${confidenceLevel * 1.76} 176`}
                    className="text-primary"
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <Brain className="w-6 h-6 text-primary" />
                </div>
              </div>
              <Badge className={`text-xs ${confidence.color}`}>{confidence.label}</Badge>
              <p className="text-xs text-muted-foreground mt-1">{confidenceLevel}% Ready</p>
            </CardContent>
          </Card>
        </motion.div>

        {/* Streak */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.15 }}
        >
          <Card className="h-full bg-gradient-to-br from-orange-500/10 to-red-500/5">
            <CardContent className="p-4 text-center">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center mx-auto mb-2">
                <Flame className="w-6 h-6 text-white" />
              </div>
              <p className="text-2xl font-bold text-foreground">{currentStreak}</p>
              <p className="text-xs text-muted-foreground">Day Streak</p>
            </CardContent>
          </Card>
        </motion.div>

        {/* Skills Mastered */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="h-full bg-gradient-to-br from-green-500/10 to-emerald-500/5">
            <CardContent className="p-4 text-center">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center mx-auto mb-2">
                <Star className="w-6 h-6 text-white" />
              </div>
              <p className="text-2xl font-bold text-foreground">{skillsMastered}/{totalSkills}</p>
              <p className="text-xs text-muted-foreground">Skills Mastered</p>
            </CardContent>
          </Card>
        </motion.div>

        {/* Phases Complete */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.25 }}
        >
          <Card className="h-full bg-gradient-to-br from-blue-500/10 to-indigo-500/5">
            <CardContent className="p-4 text-center">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center mx-auto mb-2">
                <Award className="w-6 h-6 text-white" />
              </div>
              <p className="text-2xl font-bold text-foreground">{completedPhases}/{totalPhases}</p>
              <p className="text-xs text-muted-foreground">Phases Complete</p>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Milestone Progress */}
      {nextMilestone && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="p-4 rounded-xl bg-card border border-border"
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <span className="text-xl">{nextMilestone.icon}</span>
              <span className="font-medium">Next Milestone: {nextMilestone.title}</span>
            </div>
            <span className="text-sm text-muted-foreground">{nextMilestone.description}</span>
          </div>
          <Progress value={(progress / nextMilestone.threshold) * 100} className="h-2" />
          <p className="text-xs text-muted-foreground mt-2">
            {(nextMilestone.threshold - progress).toFixed(0)}% more to unlock
          </p>
        </motion.div>
      )}

      {/* Achieved Milestones */}
      {achievedMilestones.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="flex flex-wrap gap-2"
        >
          {achievedMilestones.map((milestone) => (
            <Badge
              key={milestone.threshold}
              variant="secondary"
              className="gap-1 bg-gradient-to-r from-primary/10 to-accent/10"
            >
              <span>{milestone.icon}</span>
              {milestone.title}
            </Badge>
          ))}
        </motion.div>
      )}
    </div>
  );
}
