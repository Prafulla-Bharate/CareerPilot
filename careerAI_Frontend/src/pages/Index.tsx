import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { Button } from '@/components/ui/button';
import heroBg from '@/assets/hero-bg.jpg';
import { 
  FileText, 
  Brain, 
  Target, 
  Briefcase, 
  Code, 
  Mic, 
  TrendingUp,
  Award,
  Star
} from 'lucide-react';

const Index = () => {
  const features = [
    {
      icon: FileText,
      title: 'ATS Resume Analysis',
      description: 'Get instant feedback on your resume with smart ATS scoring and optimization suggestions.',
      color: 'from-blue-500 to-indigo-600',
    },
    {
      icon: Brain,
      title: 'Smart Career Predictions',
      description: 'Discover your ideal career path based on your skills, experience, and market trends.',
      color: 'from-accent to-teal-400',
    },
    {
      icon: Target,
      title: 'Personalized Learning',
      description: 'Custom learning paths with curated courses to bridge your skill gaps effectively.',
      color: 'from-purple-500 to-pink-500',
    },
    {
      icon: Mic,
      title: 'Mock Interviews',
      description: 'Practice with realistic interviews and get detailed feedback on your responses.',
      color: 'from-coral to-orange-400',
    },
    {
      icon: Code,
      title: 'Coding Practice',
      description: 'Sharpen your technical skills with DSA problems categorized by difficulty.',
      color: 'from-green-500 to-emerald-500',
    },
    {
      icon: Briefcase,
      title: 'Job Matching',
      description: 'Find perfectly matched jobs with AI recommendations based on your profile.',
      color: 'from-amber-500 to-yellow-500',
    },
  ];

  const testimonials = [
    {
      name: 'Neha Sharma',
      role: 'Software Engineer at Google',
      initials: 'NS',
      color: 'from-violet-500 to-indigo-500',
      content: 'CareerPilot helped me land my dream job! The mock interviews were incredibly realistic and the resume analysis was spot-on.',
    },
    {
      name: 'Amit Joshi',
      role: 'Product Manager at Meta',
      initials: 'AJ',
      color: 'from-emerald-500 to-teal-500',
      content: 'The personalized learning path helped me transition from engineering to product management seamlessly.',
    },
    {
      name: 'Rohan Mehta',
      role: 'Data Scientist at Netflix',
      initials: 'RM',
      color: 'from-pink-500 to-rose-500',
      content: 'Amazing platform! The career predictions were accurate and the skill gap analysis helped me focus on what matters.',
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      {/* Hero Section */}
      <section 
        className="relative min-h-screen flex items-center justify-center overflow-hidden"
        style={{
          backgroundImage: `url(${heroBg})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900/95 via-slate-800/90 to-primary/50" />
        <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-5" />
        
        {/* Subtle background elements */}
        <div className="absolute top-1/3 left-1/4 w-64 h-64 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/3 right-1/4 w-80 h-80 bg-accent/10 rounded-full blur-3xl" />
        
        <div className="container mx-auto px-4 relative z-10 pt-20">
          <div className="max-w-3xl mx-auto text-center text-white">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold leading-tight mb-6 tracking-tight">
                Build Your{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-accent to-emerald-400">
                  Dream Career
                </span>
              </h1>
              
              <p className="text-lg md:text-xl text-white/70 max-w-2xl mx-auto mb-10 leading-relaxed">
                Get personalized career guidance, practice interviews, and follow a clear learning path to land the right job.
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-24 bg-background">
        <div className="container mx-auto px-4">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <span className="inline-block px-4 py-1.5 bg-accent/10 text-accent rounded-full text-sm font-medium mb-4">
              Features
            </span>
            <h2 className="text-3xl md:text-5xl font-display font-bold text-foreground mb-4">
              Everything You Need to{' '}
              <span className="gradient-text">Succeed</span>
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Comprehensive tools and smart insights to accelerate your career growth
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, i) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="group bg-card rounded-2xl p-8 border border-border hover:border-accent/50 hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
              >
                <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${feature.color} flex items-center justify-center mb-6 group-hover:scale-110 transition-transform`}>
                  <feature.icon className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-xl font-semibold text-foreground mb-3">{feature.title}</h3>
                <p className="text-muted-foreground">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-24 bg-muted/30">
        <div className="container mx-auto px-4">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <span className="inline-block px-4 py-1.5 bg-primary/10 text-primary rounded-full text-sm font-medium mb-4">
              How It Works
            </span>
            <h2 className="text-3xl md:text-5xl font-display font-bold text-foreground mb-4">
              Your Path to{' '}
              <span className="gradient-text">Success</span>
            </h2>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {[
              { step: '01', title: 'Create Your Profile', description: 'Tell us about your skills, experience, and career goals to get personalized recommendations.' },
              { step: '02', title: 'Get Your Insights', description: 'Receive tailored career predictions, skill gap analysis, and learning path recommendations.' },
              { step: '03', title: 'Land Your Dream Job', description: 'Practice interviews, optimize your resume, and get matched with perfect opportunities.' },
            ].map((item, i) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.2 }}
                className="relative"
              >
                <div className="text-7xl font-display font-bold text-accent/10 mb-4">{item.step}</div>
                <h3 className="text-xl font-semibold text-foreground mb-2">{item.title}</h3>
                <p className="text-muted-foreground">{item.description}</p>
                {i < 2 && (
                  <div className="hidden md:block absolute top-12 -right-4 w-8 h-0.5 bg-gradient-to-r from-accent to-transparent" />
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-24 bg-background">
        <div className="container mx-auto px-4">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <span className="inline-block px-4 py-1.5 bg-coral/10 text-coral rounded-full text-sm font-medium mb-4">
              Testimonials
            </span>
            <h2 className="text-3xl md:text-5xl font-display font-bold text-foreground mb-4">
              Loved by{' '}
              <span className="gradient-text">Professionals</span>
            </h2>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {testimonials.map((testimonial, i) => (
              <motion.div
                key={testimonial.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="bg-card rounded-2xl p-8 border border-border hover:shadow-lg transition-shadow"
              >
                <div className="flex items-center gap-1 mb-4">
                  {[...Array(5)].map((_, j) => (
                    <Star key={j} className="w-4 h-4 fill-warning text-warning" />
                  ))}
                </div>
                <p className="text-foreground mb-6">"{testimonial.content}"</p>
                <div className="flex items-center gap-3">
                  <div className={`w-12 h-12 rounded-full bg-gradient-to-br ${testimonial.color} flex items-center justify-center flex-shrink-0`}>
                    <span className="text-sm font-bold text-white">{testimonial.initials}</span>
                  </div>
                  <div>
                    <div className="font-semibold text-foreground">{testimonial.name}</div>
                    <div className="text-sm text-muted-foreground">{testimonial.role}</div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Index;
