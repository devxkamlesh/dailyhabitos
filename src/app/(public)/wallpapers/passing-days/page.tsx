'use client';

import { useEffect, useState } from 'react';
import './styles.css';

export default function PassingDaysWallpaper() {
  const [dateInfo, setDateInfo] = useState({
    dayName: '',
    monthName: '',
    date: 0,
    year: 0,
    currentDay: 0,
    totalDays: 365,
    remaining: 0,
    progress: 0,
  });

  useEffect(() => {
    function updateDate() {
      const now = new Date();
      const year = now.getFullYear();
      const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
      const totalDays = isLeap ? 366 : 365;
      
      const start = new Date(year, 0, 0);
      const diff = now.getTime() - start.getTime();
      const currentDay = Math.floor(diff / (1000 * 60 * 60 * 24));
      const remaining = totalDays - currentDay;
      const progress = Math.round((currentDay / totalDays) * 100);

      const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

      setDateInfo({
        dayName: days[now.getDay()],
        monthName: months[now.getMonth()],
        date: now.getDate(),
        year,
        currentDay,
        totalDays,
        remaining,
        progress,
      });
    }

    // Initial update
    updateDate();

    // Calculate milliseconds until next midnight
    function msUntilMidnight() {
      const now = new Date();
      const tomorrow = new Date(now);
      tomorrow.setHours(24, 0, 0, 0);
      return tomorrow.getTime() - now.getTime();
    }

    // Schedule update at midnight
    const timeout = setTimeout(() => {
      updateDate();
      // Then update every 24 hours
      const interval = setInterval(updateDate, 24 * 60 * 60 * 1000);
      return () => clearInterval(interval);
    }, msUntilMidnight());

    // Disable right click
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };
    document.addEventListener('contextmenu', handleContextMenu);

    return () => {
      clearTimeout(timeout);
      document.removeEventListener('contextmenu', handleContextMenu);
    };
  }, []);

  // Generate dots array
  const dots = Array.from({ length: dateInfo.totalDays }, (_, i) => {
    let status: 'past' | 'today' | 'future' = 'future';
    if (i < dateInfo.currentDay) status = 'past';
    else if (i === dateInfo.currentDay) status = 'today';
    return { id: i, status };
  });

  return (
    <div className="wallpaper-container">
      {/* Date Display */}
      <div className="date-display">
        {dateInfo.dayName}, {dateInfo.monthName} {dateInfo.date}, {dateInfo.year}
      </div>

      {/* Progress Bar */}
      <div className="progress-container">
        <div className="progress-track">
          <div 
            className="progress-fill" 
            style={{ width: `${dateInfo.progress}%` }}
          >
            <div className="progress-dot"></div>
          </div>
          {/* Milestone markers at 25%, 50%, 75% */}
          <div className="milestone" style={{ left: '25%' }} data-passed={dateInfo.progress >= 25}></div>
          <div className="milestone" style={{ left: '50%' }} data-passed={dateInfo.progress >= 50}></div>
          <div className="milestone" style={{ left: '75%' }} data-passed={dateInfo.progress >= 75}></div>
        </div>
        <div className="progress-text">{dateInfo.progress}%</div>
      </div>

      {/* Dots Grid */}
      <div className="dots-grid">
        {dots.map((dot) => (
          <div 
            key={dot.id} 
            className={`dot dot-${dot.status}`}
          ></div>
        ))}
      </div>

      {/* Bottom Stats */}
      <div className="stats-container">
        <div className="stat-main">
          Day {dateInfo.currentDay} of {dateInfo.totalDays}
        </div>
        <div className="stat-sub">
          {dateInfo.remaining} days remaining
        </div>
      </div>
    </div>
  );
}
