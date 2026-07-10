import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
  useSidebar,
} from '@/components/ui/sidebar';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  User,
  BookOpen,
  Mic,
  Briefcase,
  TrendingUp,
  BarChart3,
  Settings,
  LogOut,
  Compass,
  ChevronLeft,
  ChevronRight,
  Flame,
  Home,
} from 'lucide-react';

const menuItems = [
  { title: 'Home', icon: Home, url: '/home', color: 'text-primary', description: 'Your career hub' },
  { title: 'Career Prediction', icon: TrendingUp, url: '/predictions', color: 'text-pink-400', description: 'Career predictions' },
  { title: 'Learning', icon: BookOpen, url: '/learning', color: 'text-accent', description: 'Your learning path' },
  { title: 'Progress', icon: Flame, url: '/progress', color: 'text-orange-400', description: 'Track & validate' },
  { title: 'Jobs', icon: Briefcase, url: '/jobs', color: 'text-cyan-400', description: 'Readiness-based' },
  { title: 'Interviews', icon: Mic, url: '/interview', color: 'text-orange-400', description: 'Practice prep' },
  { title: 'Analytics', icon: BarChart3, url: '/analytics', color: 'text-indigo-400', description: 'Streaks & badges' },
  { title: 'Profile', icon: User, url: '/profile', color: 'text-blue-400', description: 'Your info' },
];

const secondaryItems = [
  { title: 'Settings', icon: Settings, url: '/settings' },
];

export function AppSidebar() {
  const location = useLocation();
  const { user, logout } = useAuth();
  const { state, toggleSidebar } = useSidebar();
  const collapsed = state === 'collapsed';

  const isActive = (url: string) => location.pathname === url;

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border bg-sidebar">
      <SidebarHeader className="p-4 border-b border-sidebar-border">
        <Link to="/home" className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center flex-shrink-0 shadow-glow-sm">
            <Compass className="w-5 h-5 text-white" />
          </div>
          {!collapsed && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <span className="text-lg font-semibold text-sidebar-foreground font-display">
                Career<span className="gradient-text-primary">Pilot</span>
              </span>
            </motion.div>
          )}
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-3 py-4">
        <SidebarGroup>
          <SidebarGroupLabel className="text-sidebar-foreground/40 text-xs font-semibold uppercase tracking-wider px-3 mb-2">
            {!collapsed && 'Menu'}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="space-y-1">
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive(item.url)}
                    tooltip={item.title}
                    className={`transition-all duration-200 rounded-xl h-11 ${
                      isActive(item.url)
                        ? 'bg-sidebar-primary text-sidebar-primary-foreground shadow-lg shadow-sidebar-primary/30'
                        : 'text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground'
                    }`}
                  >
                    <Link to={item.url} className="flex items-center gap-3 px-3">
                      <item.icon className={`w-5 h-5 flex-shrink-0 ${isActive(item.url) ? '' : item.color}`} />
                      <span className="font-medium">{item.title}</span>
                      {isActive(item.url) && (
                        <motion.div
                          layoutId="activeIndicator"
                          className="ml-auto w-1.5 h-1.5 rounded-full bg-white"
                        />
                      )}
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup className="mt-6">
          <SidebarGroupLabel className="text-sidebar-foreground/40 text-xs font-semibold uppercase tracking-wider px-3 mb-2">
            {!collapsed && 'Settings'}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="space-y-1">
              {secondaryItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive(item.url)}
                    tooltip={item.title}
                    className={`transition-all duration-200 rounded-xl h-10 ${
                      isActive(item.url)
                        ? 'bg-sidebar-primary text-sidebar-primary-foreground'
                        : 'text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground'
                    }`}
                  >
                    <Link to={item.url} className="flex items-center gap-3 px-3">
                      <item.icon className="w-5 h-5 flex-shrink-0" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-4 border-t border-sidebar-border">
        {!collapsed ? (
          <div className="flex items-center gap-3 p-2 rounded-xl bg-sidebar-accent/50">
            <Avatar className="h-10 w-10 border-2 border-sidebar-primary/50 shadow-lg">
              <AvatarImage src={user?.profile_picture} />
              <AvatarFallback className="bg-gradient-to-br from-primary to-secondary text-white font-semibold">
                {user?.first_name?.[0]}{user?.last_name?.[0]}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-sidebar-foreground truncate">
                {user?.first_name} {user?.last_name}
              </p>
              <p className="text-xs text-sidebar-foreground/50 truncate">{user?.email}</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={logout}
              className="text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent rounded-lg"
            >
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        ) : (
          <Button
            variant="ghost"
            size="icon"
            onClick={logout}
            className="w-full text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent rounded-lg"
          >
            <LogOut className="w-5 h-5" />
          </Button>
        )}
      </SidebarFooter>

      {/* Toggle Button */}
      <button
        onClick={toggleSidebar}
        className="absolute -right-3 top-20 w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-glow-sm hover:scale-110 transition-transform z-50"
      >
        {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
      </button>
    </Sidebar>
  );
}