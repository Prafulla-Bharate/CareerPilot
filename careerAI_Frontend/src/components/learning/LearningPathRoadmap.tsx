import React from 'react';
import { motion } from 'framer-motion';
import { 
  CheckCircle, 
  Lock, 
  PlayCircle, 
  AlertCircle,
  Clock,
  BookOpen,
  ChevronRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { LearningPhase } from '@/hooks/useLearningPath';

interface LearningPathRoadmapProps {
  phases: LearningPhase[];
  onStartPhase: (phaseId: string) => void;
  onOpenPhase: (phase: LearningPhase) => void;
}

const statusConfig = {
  locked: { icon: Lock, color: 'text-muted-foreground', bg: 'bg-muted', label: 'Locked' },
  available: { icon: PlayCircle, color: 'text-primary', bg: 'bg-primary/10', label: 'Ready to Start' },
  in_progress: { icon: Clock, color: 'text-warning', bg: 'bg-warning/10', label: 'In Progress' },
  completed: { icon: CheckCircle, color: 'text-success', bg: 'bg-success/10', label: 'Completed' },
  needs_review: { icon: AlertCircle, color: 'text-destructive', bg: 'bg-destructive/10', label: 'Needs Review' },
};

export function LearningPathRoadmap({ phases, onStartPhase, onOpenPhase }: LearningPathRoadmapProps) {
  return (
    <div className="relative">
      {/* Vertical line connecting phases */}
      <div className="absolute left-6 top-12 bottom-12 w-0.5 bg-border" />
      
      <div className="space-y-6">
        {phases.map((phase, index) => {
          const status = statusConfig[phase.status as keyof typeof statusConfig] || statusConfig.locked;
          const StatusIcon = status.icon;
          const completedResources = phase.resources?.filter(r => r.is_completed).length || 0;
          const totalResources = phase.resources?.length || 0;
          const resourceProgress = totalResources > 0 ? (completedResources / totalResources) * 100 : 0;

          return (
            <motion.div
              key={phase.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              className="relative"
            >
              {/* Phase node */}
              <div className="flex gap-4">
                {/* Status indicator */}
                <div className={`relative z-10 w-12 h-12 rounded-full ${status.bg} flex items-center justify-center border-2 border-background shadow-sm`}>
                  <StatusIcon className={`w-6 h-6 ${status.color}`} />
                </div>

                {/* Phase card */}
                <div 
                  className={`flex-1 bg-card rounded-xl border border-border p-5 transition-all ${
                    phase.status !== 'locked' ? 'hover:shadow-md cursor-pointer' : 'opacity-60'
                  }`}
                  onClick={() => phase.status !== 'locked' && onOpenPhase(phase)}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-xs font-medium text-muted-foreground">
                          Phase {phase.order}
                        </span>
                        <Badge variant="outline" className={status.color}>
                          {status.label}
                        </Badge>
                      </div>
                      
                      <h3 className="text-lg font-semibold text-foreground mb-1">
                        {phase.title}
                      </h3>
                      
                      <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                        {phase.description}
                      </p>

                      {/* Skills covered */}
                      <div className="flex flex-wrap gap-1.5 mb-3">
                        {phase.skills_covered?.slice(0, 4).map((skill) => (
                          <span
                            key={skill}
                            className="px-2 py-0.5 bg-muted rounded text-xs font-medium text-muted-foreground"
                          >
                            {skill}
                          </span>
                        ))}
                        {(phase.skills_covered?.length || 0) > 4 && (
                          <span className="px-2 py-0.5 text-xs text-muted-foreground">
                            +{phase.skills_covered!.length - 4} more
                          </span>
                        )}
                      </div>

                      {/* Progress and meta */}
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <BookOpen className="w-4 h-4" />
                          {completedResources}/{totalResources} resources
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          {phase.estimated_hours}h
                        </div>
                      </div>

                      {/* Progress bar for in-progress phases */}
                      {phase.status === 'in_progress' && totalResources > 0 && (
                        <div className="mt-3">
                          <div className="flex items-center justify-between text-xs mb-1">
                            <span className="text-muted-foreground">Progress</span>
                            <span className="font-medium">{Math.round(resourceProgress)}%</span>
                          </div>
                          <Progress value={resourceProgress} className="h-2" />
                        </div>
                      )}
                    </div>

                    {/* Action button */}
                    <div className="flex-shrink-0">
                      {phase.status === 'available' && (
                        <Button 
                          size="sm" 
                          onClick={(e) => {
                            e.stopPropagation();
                            onStartPhase(phase.id);
                          }}
                        >
                          Start
                          <ChevronRight className="w-4 h-4 ml-1" />
                        </Button>
                      )}
                      {phase.status === 'in_progress' && (
                        <Button size="sm" variant="outline">
                          Continue
                          <ChevronRight className="w-4 h-4 ml-1" />
                        </Button>
                      )}
                      {phase.status === 'completed' && (
                        <Button size="sm" variant="ghost">
                          Review
                          <ChevronRight className="w-4 h-4 ml-1" />
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
