'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Home,
  LayoutDashboard,
  Map,
  FileText,
  Briefcase,
  User,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const navItems = [
  { label: 'Home', href: '/', icon: Home },
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Roadmap', href: '/roadmap', icon: Map },
  { label: 'Resume', href: '/resume-builder', icon: FileText },
  { label: 'Agent', href: '/career-agent', icon: Briefcase },
  { label: 'Profile', href: '/profile', icon: User },
];

const MOBILE_LABEL_WIDTH = 72;

export type BottomNavBarProps = {
  className?: string;
  stickyBottom?: boolean;
};

export function BottomNavBar({
  className,
  stickyBottom = true,
}: BottomNavBarProps) {
  const pathname = usePathname();

  return (
    <motion.nav
      initial={{ scale: 0.94, opacity: 0, y: 16 }}
      animate={{ scale: 1, opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 320, damping: 28 }}
      role="navigation"
      aria-label="Mobile Bottom Navigation"
      className={cn(
        'lg:hidden bg-white/95 backdrop-blur-md border border-[var(--border)] rounded-full flex items-center justify-between p-1.5 shadow-xl space-x-0.5 w-fit min-w-[300px] max-w-[95vw] h-[56px]',
        stickyBottom && 'fixed inset-x-0 bottom-3 mx-auto z-[9980]',
        className
      )}
    >
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive =
          item.href === '/'
            ? pathname === '/'
            : pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-label={item.label}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'flex items-center justify-center px-2.5 py-2 rounded-full transition-colors duration-200 relative h-11 min-w-[44px] active:scale-[0.96]',
              isActive
                ? 'bg-blue-50 text-blue-600'
                : 'bg-transparent text-stone-500 hover:bg-stone-100 hover:text-stone-900',
              'focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500'
            )}
          >
            <Icon size={20} strokeWidth={2} aria-hidden className="shrink-0" />
            <motion.div
              initial={false}
              animate={{
                width: isActive ? `${MOBILE_LABEL_WIDTH}px` : '0px',
                opacity: isActive ? 1 : 0,
                marginLeft: isActive ? '6px' : '0px',
              }}
              transition={{
                width: { type: 'spring', stiffness: 350, damping: 32 },
                opacity: { duration: 0.18 },
                marginLeft: { duration: 0.18 },
              }}
              className="overflow-hidden flex items-center max-w-[72px]"
            >
              <span
                className={cn(
                  'font-bold text-xs whitespace-nowrap select-none overflow-hidden text-ellipsis',
                  isActive ? 'text-blue-600' : 'opacity-0'
                )}
              >
                {item.label}
              </span>
            </motion.div>
          </Link>
        );
      })}
    </motion.nav>
  );
}

export default BottomNavBar;
