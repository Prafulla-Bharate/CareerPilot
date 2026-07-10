import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, Twitter, Linkedin, Github, Mail } from 'lucide-react';

const Footer = () => {
  const socialLinks = [
    { icon: Twitter, href: 'https://twitter.com', label: 'Twitter' },
    { icon: Linkedin, href: 'https://linkedin.com', label: 'LinkedIn' },
    { icon: Github, href: 'https://github.com', label: 'GitHub' },
    { icon: Mail, href: 'mailto:hello@careerpilot.com', label: 'Email' },
  ];

  return (
    <footer className="bg-primary text-white">
      <div className="container mx-auto px-4 py-16">
          <div className="mb-12">
          {/* Brand */}
          <div className="max-w-sm">
            <Link to="/" className="flex items-center gap-2 mb-4">
              <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-accent to-emerald-400 flex items-center justify-center">
                <Compass className="w-5 h-5 text-white" />
              </div>
              <span className="text-lg font-semibold">Career<span className="text-accent">Pilot</span></span>
            </Link>
            <p className="text-white/60 text-sm mb-6 max-w-xs">
              Your smart career companion for personalized guidance and skill development.
            </p>
            <div className="flex gap-4">
              {socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
                  aria-label={social.label}
                >
                  <social.icon className="w-5 h-5" />
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom */}
        <div className="pt-8 border-t border-white/10 flex items-center justify-center">
          <p className="text-sm text-white/60">
            © {new Date().getFullYear()} CareerPilot. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
