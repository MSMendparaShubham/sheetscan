import React from 'react';
import { NavLink } from 'react-router-dom';
import { Scan, History, Settings, Database } from 'lucide-react';
import { cn } from '../utils/utils';

export function Navbar() {
    const navItems = [
        { to: '/', icon: Scan, label: 'Scanner' },
        { to: '/history', icon: History, label: 'History' },
        { to: '/settings', icon: Settings, label: 'Settings' },
    ];

    return (
        <nav className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-xl border-t border-slate-200/60 shadow-[0_-8px_32px_0_rgba(0,0,0,0.05)] px-8 py-4 z-50 md:top-4 md:bottom-auto md:left-1/2 md:-translate-x-1/2 md:w-fit md:rounded-2xl md:border md:h-14 flex items-center justify-center gap-10">
            <div className="hidden md:flex items-center gap-3 font-extrabold text-xl text-primary-600 mr-4">
                <Database className="w-6 h-6" />
                <span className="font-display">SheetScan</span>
            </div>

            <div className="flex justify-around w-full md:w-auto md:gap-8">
                {navItems.map(({ to, icon: Icon, label }) => (
                    <NavLink
                        key={to}
                        to={to}
                        className={({ isActive }) =>
                            cn(
                                "flex flex-col md:flex-row items-center gap-1 md:gap-2 text-xs md:text-sm font-medium transition-colors",
                                isActive ? "text-primary-600" : "text-slate-500 hover:text-slate-900"
                            )
                        }
                    >
                        <Icon className="w-5 h-5" />
                        <span>{label}</span>
                    </NavLink>
                ))}
            </div>

            <div className="hidden md:block w-32"></div> {/* Spacer for symmetry */}
        </nav>
    );
}
