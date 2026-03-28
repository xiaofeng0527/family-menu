'use client';

import { useState, useEffect, useCallback } from 'react';

interface CountdownTimerProps {
  deadline: string | Date | null;
  onDeadlinePassed?: () => void;
  className?: string;
}

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  total: number;
}

function calculateTimeLeft(deadline: Date): TimeLeft {
  const now = new Date().getTime();
  const target = deadline.getTime();
  const total = target - now;

  if (total <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, total: 0 };
  }

  return {
    days: Math.floor(total / (1000 * 60 * 60 * 24)),
    hours: Math.floor((total % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
    minutes: Math.floor((total % (1000 * 60 * 60)) / (1000 * 60)),
    seconds: Math.floor((total % (1000 * 60)) / 1000),
    total,
  };
}

export function CountdownTimer({
  deadline,
  onDeadlinePassed,
  className = '',
}: CountdownTimerProps) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft | null>(null);
  const [hasPassed, setHasPassed] = useState(false);

  const updateTimer = useCallback(() => {
    if (!deadline) {
      setTimeLeft(null);
      return;
    }

    const deadlineDate = typeof deadline === 'string' ? new Date(deadline) : deadline;
    const newTimeLeft = calculateTimeLeft(deadlineDate);

    setTimeLeft(newTimeLeft);

    if (newTimeLeft.total <= 0 && !hasPassed) {
      setHasPassed(true);
      onDeadlinePassed?.();
    }
  }, [deadline, hasPassed, onDeadlinePassed]);

  useEffect(() => {
    updateTimer();
    const timer = setInterval(updateTimer, 1000);
    return () => clearInterval(timer);
  }, [updateTimer]);

  if (!deadline) {
    return null;
  }

  if (hasPassed || (timeLeft && timeLeft.total <= 0)) {
    return (
      <div className={`text-red-600 font-bold ${className}`}>
        <span className="inline-flex items-center gap-2">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          已截止
        </span>
      </div>
    );
  }

  const isUrgent = timeLeft && timeLeft.total < 30 * 60 * 1000; // Less than 30 minutes

  return (
    <div className={`font-mono ${isUrgent ? 'text-red-500' : 'text-gray-700'} ${className}`}>
      <div className="flex items-center gap-1">
        {timeLeft && timeLeft.days > 0 && (
          <>
            <span className="text-lg font-bold">{timeLeft.days}</span>
            <span className="text-sm">天</span>
          </>
        )}
        <span className="text-lg font-bold">
          {String(timeLeft?.hours ?? 0).padStart(2, '0')}
        </span>
        <span className="text-sm">:</span>
        <span className="text-lg font-bold">
          {String(timeLeft?.minutes ?? 0).padStart(2, '0')}
        </span>
        <span className="text-sm">:</span>
        <span className="text-lg font-bold">
          {String(timeLeft?.seconds ?? 0).padStart(2, '0')}
        </span>
        {timeLeft && timeLeft.days === 0 && (
          <span className="text-sm ml-1">后截止</span>
        )}
      </div>
    </div>
  );
}