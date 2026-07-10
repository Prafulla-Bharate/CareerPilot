import React from 'react';
import { SidebarProvider, SidebarInset, SidebarTrigger } from '@/components/ui/sidebar';
import { AppSidebar } from './AppSidebar';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import FloatingChatbot from '@/components/chatbot/FloatingChatbot';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children }) => {
  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <AppSidebar />
        <SidebarInset className="flex-1">
          {/* Top Header – frosted glass */}
          <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-2xl border-b border-white/5 px-6 py-3">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="lg:hidden text-muted-foreground hover:text-foreground" />
              <div className="relative hidden md:block">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search anything..."
                  className="pl-10 w-72 bg-white/5 border-white/10 focus-visible:border-primary/50 focus-visible:ring-1 focus-visible:ring-primary/30 rounded-xl h-10 text-foreground placeholder:text-muted-foreground"
                />
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main className="flex-1 p-6">
            <div className="max-w-7xl mx-auto">
              {children}
            </div>
          </main>
        </SidebarInset>
      </div>
      <FloatingChatbot />
    </SidebarProvider>
  );
};

export default DashboardLayout;