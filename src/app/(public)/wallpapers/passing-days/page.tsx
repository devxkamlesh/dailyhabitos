'use client';

import { useEffect, useRef, useState } from 'react';

interface SunData {
  sunrise: string;
  sunset: string;
  country: string;
}

interface WeatherData {
  temp: number;
  condition: string;
  icon: string;
}

interface Settings {
  showBinaryClock: boolean;
  showHexDate: boolean;
  showWeather: boolean;
  showSunTimes: boolean;
  showSeason: boolean;
  showQuarter: boolean;
  showTimezone: boolean;
  showUnixTime: boolean;
  showStreak: boolean;
  showScanlines: boolean;
  showGlitch: boolean;
  enableClickToToggle: boolean;
}

export default function PassingDaysCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [sunData, setSunData] = useState<SunData | null>(() => {
    // Initialize with cached data immediately
    if (typeof window !== 'undefined') {
      const cached = localStorage.getItem('wallpaper_sun_data');
      if (cached) {
        try {
          return JSON.parse(cached);
        } catch {}
      }
    }
    return { sunrise: '06:45', sunset: '17:30', country: '--' };
  });
  
  const [weatherData, setWeatherData] = useState<WeatherData | null>(() => {
    // Initialize with cached data immediately
    if (typeof window !== 'undefined') {
      const cached = localStorage.getItem('wallpaper_weather_data');
      if (cached) {
        try {
          return JSON.parse(cached);
        } catch {}
      }
    }
    return null;
  });
  const [showInfo, setShowInfo] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [settings, setSettings] = useState<Settings>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('wallpaper_settings');
      if (stored) return JSON.parse(stored);
    }
    return {
      showBinaryClock: true,
      showHexDate: true,
      showWeather: true,
      showSunTimes: true,
      showSeason: true,
      showQuarter: true,
      showTimezone: true,
      showUnixTime: true,
      showStreak: true,
      showScanlines: true,
      showGlitch: true,
      enableClickToToggle: true,
    };
  });
  
  const [installDate] = useState(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('wallpaper_install_date');
      if (stored) return new Date(stored);
      const now = new Date();
      localStorage.setItem('wallpaper_install_date', now.toISOString());
      return now;
    }
    return new Date();
  });

  // Save settings to localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('wallpaper_settings', JSON.stringify(settings));
    }
  }, [settings]);

  // Register Service Worker for offline support
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js')
        .then((registration) => {
          console.log('Service Worker registered:', registration);
        })
        .catch((error) => {
          console.log('Service Worker registration failed:', error);
        });
    }
  }, []);

  // Fetch location and sunrise/sunset data
  useEffect(() => {
    async function fetchSunData() {
      // Check cache first
      const cached = localStorage.getItem('wallpaper_sun_data');
      const cacheTimestamp = localStorage.getItem('wallpaper_sun_data_timestamp');
      
      if (cached && cacheTimestamp) {
        const weekInMs = 7 * 24 * 60 * 60 * 1000; // 7 days
        const cacheAge = Date.now() - parseInt(cacheTimestamp);
        
        if (cacheAge < weekInMs) {
          // Use cached data if less than a week old
          try {
            setSunData(JSON.parse(cached));
          } catch {}
          return;
        }
      }

      // Check if online before attempting fetch
      if (!navigator.onLine) {
        console.log('Offline: Using cached or fallback sun data');
        return;
      }

      const ipApis = [
        {
          name: 'freeipapi',
          url: 'https://freeipapi.com/api/json',
          parse: (data: any) => ({
            lat: data.latitude,
            lon: data.longitude,
            country: data.countryCode,
          }),
        },
        {
          name: 'ipapi.co',
          url: 'https://ipapi.co/json/',
          parse: (data: any) => ({
            lat: data.latitude,
            lon: data.longitude,
            country: data.country_code,
          }),
        },
      ];

      for (const api of ipApis) {
        try {
          const url = api.url;
          const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
          if (!response.ok) continue;
          
          const data = await response.json();
          const location = api.parse(data);
          
          if (location.lat && location.lon) {
            try {
              const sunResponse = await fetch(
                `https://api.sunrise-sunset.org/json?lat=${location.lat}&lng=${location.lon}&formatted=0`,
                { signal: AbortSignal.timeout(5000) }
              );
              const sunResult = await sunResponse.json();

              if (sunResult.status === 'OK') {
                const sunrise = new Date(sunResult.results.sunrise);
                const sunset = new Date(sunResult.results.sunset);

                const sunDataObj = {
                  sunrise: `${sunrise.getHours().toString().padStart(2, '0')}:${sunrise.getMinutes().toString().padStart(2, '0')}`,
                  sunset: `${sunset.getHours().toString().padStart(2, '0')}:${sunset.getMinutes().toString().padStart(2, '0')}`,
                  country: location.country || '--',
                };
                
                // Cache the data
                localStorage.setItem('wallpaper_sun_data', JSON.stringify(sunDataObj));
                localStorage.setItem('wallpaper_sun_data_timestamp', Date.now().toString());
                
                setSunData(sunDataObj);
                return;
              }
            } catch (error) {
              console.log('Sun API error:', error);
            }
          }
        } catch (error) {
          console.log('IP API error:', error);
          continue;
        }
      }
      
      // Only set fallback if no cached data exists
      if (!cached) {
        const fallbackData = { sunrise: '06:45', sunset: '17:30', country: '--' };
        setSunData(fallbackData);
        localStorage.setItem('wallpaper_sun_data', JSON.stringify(fallbackData));
        localStorage.setItem('wallpaper_sun_data_timestamp', Date.now().toString());
      }
    }

    fetchSunData();
  }, []);

  // Fetch weather data
  useEffect(() => {
    async function fetchWeather() {
      // Check cache first
      const cached = localStorage.getItem('wallpaper_weather_data');
      const cacheTimestamp = localStorage.getItem('wallpaper_weather_data_timestamp');
      
      if (cached && cacheTimestamp) {
        const weekInMs = 7 * 24 * 60 * 60 * 1000; // 7 days
        const cacheAge = Date.now() - parseInt(cacheTimestamp);
        
        if (cacheAge < weekInMs) {
          // Use cached data if less than a week old
          try {
            setWeatherData(JSON.parse(cached));
          } catch {}
          return;
        }
      }

      // Check if online before attempting fetch
      if (!navigator.onLine) {
        console.log('Offline: Using cached weather data');
        return;
      }

      try {
        const ipResponse = await fetch('https://freeipapi.com/api/json', {
          signal: AbortSignal.timeout(5000)
        });
        const ipData = await ipResponse.json();
        
        if (ipData.latitude && ipData.longitude) {
          const weatherResponse = await fetch(
            `https://api.open-meteo.com/v1/forecast?latitude=${ipData.latitude}&longitude=${ipData.longitude}&current=temperature_2m,weather_code&temperature_unit=celsius`,
            { signal: AbortSignal.timeout(5000) }
          );
          const weatherResult = await weatherResponse.json();
          
          if (weatherResult.current) {
            const { temperature_2m, weather_code } = weatherResult.current;
            
            const getWeatherIcon = (code: number) => {
              if (code === 0) return '☀';
              if (code <= 3) return '⛅';
              if (code <= 48) return '☁';
              if (code <= 67) return '🌧';
              if (code <= 77) return '🌨';
              if (code <= 82) return '🌧';
              if (code <= 86) return '🌨';
              if (code <= 99) return '⛈';
              return '☁';
            };
            
            const weatherDataObj = {
              temp: Math.round(temperature_2m),
              condition: weather_code === 0 ? 'Clear' : weather_code <= 3 ? 'Cloudy' : 'Rain',
              icon: getWeatherIcon(weather_code),
            };
            
            // Cache the data
            localStorage.setItem('wallpaper_weather_data', JSON.stringify(weatherDataObj));
            localStorage.setItem('wallpaper_weather_data_timestamp', Date.now().toString());
            
            setWeatherData(weatherDataObj);
          }
        }
      } catch (error) {
        console.log('Weather fetch error (offline or API issue):', error);
        // Keep using cached data if available
      }
    }

    fetchWeather();
    // Refresh weather every week (instead of 30 minutes)
    const weatherInterval = setInterval(fetchWeather, 7 * 24 * 60 * 60 * 1000);
    return () => clearInterval(weatherInterval);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    function renderDay() {
      if (!canvas || !ctx) return;
      
      const dpr = window.devicePixelRatio || 1;
      const width = window.innerWidth;
      const height = window.innerHeight;
      
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.scale(dpr, dpr);

      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, width, height);

      if (settings.showScanlines) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.02)';
        ctx.lineWidth = 1;
        for (let y = 0; y < height; y += 4) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
          ctx.stroke();
        }
      }

      const now = new Date();
      const year = now.getFullYear();
      const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
      const totalDays = isLeap ? 366 : 365;
      
      const start = new Date(year, 0, 0);
      const diff = now.getTime() - start.getTime();
      const currentDay = Math.floor(diff / (1000 * 60 * 60 * 24));

      const currentMonth = now.getMonth();
      const currentQuarter = Math.floor(currentMonth / 3) + 1;
      const quarterStartMonth = (currentQuarter - 1) * 3;
      const quarterEndMonth = quarterStartMonth + 2;
      const quarterStart = new Date(year, quarterStartMonth, 1);
      const quarterEnd = new Date(year, quarterEndMonth + 1, 0);
      const quarterTotalDays = Math.floor((quarterEnd.getTime() - quarterStart.getTime()) / (1000 * 60 * 60 * 24)) + 1;
      const quarterCurrentDay = Math.floor((now.getTime() - quarterStart.getTime()) / (1000 * 60 * 60 * 24)) + 1;
      const quarterProgress = Math.round((quarterCurrentDay / quarterTotalDays) * 100);

      const getSeason = (month: number) => {
        if (month >= 2 && month <= 4) return { name: 'Spring', symbol: '◉' };
        if (month >= 5 && month <= 7) return { name: 'Summer', symbol: '☼' };
        if (month >= 8 && month <= 10) return { name: 'Fall', symbol: '◐' };
        return { name: 'Winter', symbol: '❅' };
      };
      const season = getSeason(currentMonth);

      let displaySunrise = '06:45';
      let displaySunset = '17:30';
      let displayCountry = '--';

      if (sunData) {
        displaySunrise = sunData.sunrise;
        displaySunset = sunData.sunset;
        displayCountry = sunData.country;
      }

      const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      
      if (showInfo) {
        ctx.font = '400 16px "Courier New", monospace';
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.fillText(`${days[now.getDay()]}, ${months[now.getMonth()]} ${now.getDate()}, ${year}`, width / 2, 35);

        if (settings.showHexDate) {
          const hexYear = year.toString(16).toUpperCase();
          const hexMonth = (now.getMonth() + 1).toString(16).toUpperCase().padStart(2, '0');
          const hexDay = now.getDate().toString(16).toUpperCase().padStart(2, '0');
          ctx.font = '400 11px "Courier New", monospace';
          ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
          ctx.fillText(`0x${hexYear}.${hexMonth}.${hexDay}`, width / 2, 52);
        }

        if (settings.showBinaryClock) {
          const hours = now.getHours();
          const minutes = now.getMinutes();
          const hoursBinary = hours.toString(2).padStart(5, '0');
          const minutesBinary = minutes.toString(2).padStart(6, '0');
          
          const binaryX = 40;
          const binaryY = 55;
          const binaryDotSize = 4;
          const dotGap = 6;
          
          for (let i = 0; i < 5; i++) {
            const bit = hoursBinary[i];
            ctx.fillStyle = bit === '1' ? '#FF3B30' : 'rgba(255, 255, 255, 0.2)';
            ctx.beginPath();
            ctx.arc(binaryX + i * dotGap, binaryY, binaryDotSize / 2, 0, Math.PI * 2);
            ctx.fill();
          }
          
          ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
          ctx.fillRect(binaryX + 5 * dotGap + 2, binaryY - 1, 2, 2);
          
          for (let i = 0; i < 6; i++) {
            const bit = minutesBinary[i];
            ctx.fillStyle = bit === '1' ? '#FF3B30' : 'rgba(255, 255, 255, 0.2)';
            ctx.beginPath();
            ctx.arc(binaryX + (5 * dotGap) + 8 + i * dotGap, binaryY, binaryDotSize / 2, 0, Math.PI * 2);
            ctx.fill();
          }
          
          ctx.font = '400 10px "Courier New", monospace';
          ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
          ctx.textAlign = 'left';
          ctx.fillText(`${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`, binaryX, binaryY + 15);

          if (settings.showTimezone) {
            const offset = -now.getTimezoneOffset() / 60;
            const offsetStr = `UTC${offset >= 0 ? '+' : ''}${offset}`;
            ctx.fillText(offsetStr, binaryX, binaryY + 30);
          }
        }

        if (settings.showSeason) {
          ctx.font = '400 14px "Courier New", monospace';
          ctx.fillStyle = '#FFFFFF';
          ctx.textAlign = 'right';
          ctx.fillText(`${season.symbol} ${season.name}`, width - 40, 35);
        }

        if (settings.showSunTimes) {
          ctx.font = '400 10px "Courier New", monospace';
          ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
          ctx.textAlign = 'right';
          ctx.fillText(`${displayCountry} • ↑ ${displaySunrise}  ↓ ${displaySunset}`, width - 40, 50);
        }

        if (settings.showWeather && weatherData) {
          ctx.font = '400 10px "Courier New", monospace';
          ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
          ctx.textAlign = 'right';
          ctx.fillText(`${weatherData.icon} ${weatherData.temp}°C`, width - 40, 65);
        }
      }

      if (settings.showQuarter) {
        ctx.font = '400 12px "Courier New", monospace';
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'left';
        ctx.fillText(`Q${currentQuarter} • ${quarterProgress}%`, 40, 35);
      }

      const progressPercent = currentDay / totalDays;
      const progressValue = Math.round(progressPercent * 100);
      
      if (showInfo) {
        const barWidth = 400;
        const barHeight = 2;
        const barY = 60;
        const barX = (width - barWidth) / 2;
        
        ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.fillRect(barX, barY - barHeight/2, barWidth, barHeight);
        
        const progressWidth = barWidth * progressPercent;
        if (progressWidth > 0) {
          ctx.fillStyle = '#FF3B30';
          ctx.fillRect(barX, barY - barHeight/2, progressWidth, barHeight);
          
          const dotX = barX + progressWidth;
          ctx.beginPath();
          ctx.arc(dotX, barY, 4, 0, Math.PI * 2);
          ctx.fill();
        }
        
        for (let i = 0.25; i <= 0.75; i += 0.25) {
          const markerX = barX + barWidth * i;
          const isPassed = progressPercent >= i;
          
          ctx.fillStyle = isPassed ? '#FF3B30' : 'rgba(255, 255, 255, 0.3)';
          ctx.beginPath();
          ctx.arc(markerX, barY, 2, 0, Math.PI * 2);
          ctx.fill();
        }
        
        ctx.font = '700 14px "Courier New", monospace';
        ctx.fillStyle = '#FF3B30';
        ctx.textAlign = 'center';
        ctx.fillText(`${progressValue}%`, width / 2, 85);
      }

      const dotSize = 13;
      const gapX = 14;
      const gapY = 14;
      const totalRows = 9;
      const dotsPerRow = Math.ceil(totalDays / totalRows);
      
      const gridWidth = dotsPerRow * (dotSize + gapX) - gapX;
      const gridHeight = totalRows * (dotSize + gapY) - gapY;
      const startX = (width - gridWidth) / 2;
      const startY = (height - gridHeight) / 2;

      for (let i = 0; i < totalDays; i++) {
        const row = Math.floor(i / dotsPerRow);
        const col = i % dotsPerRow;
        
        const x = startX + col * (dotSize + gapX) + dotSize/2;
        const y = startY + row * (dotSize + gapY) + dotSize/2;

        const date = new Date(year, 0, i + 1);
        const dayOfWeek = date.getDay();
        const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

        if (i < currentDay) {
          ctx.fillStyle = isWeekend ? 'rgba(255, 255, 255, 0.5)' : 'rgba(255, 255, 255, 0.4)';
        } else if (i === currentDay) {
          let finalX = x;
          let finalY = y;
          
          if (settings.showGlitch) {
            const glitchOffsetX = (Math.random() - 0.5) * 2;
            const glitchOffsetY = (Math.random() - 0.5) * 2;
            finalX = x + glitchOffsetX;
            finalY = y + glitchOffsetY;
            
            ctx.fillStyle = 'rgba(255, 59, 48, 0.15)';
            ctx.beginPath();
            ctx.arc(x - 1, y, dotSize/2, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(x + 1, y, dotSize/2, 0, Math.PI * 2);
            ctx.fill();
          }
          
          ctx.fillStyle = '#FF3B30';
          ctx.strokeStyle = 'rgba(255, 59, 48, 0.3)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(finalX, finalY, dotSize/2 + 4, 0, Math.PI * 2);
          ctx.stroke();
          
          ctx.beginPath();
          ctx.arc(finalX, finalY, dotSize/2, 0, Math.PI * 2);
          ctx.fill();
          continue;
        } else {
          ctx.fillStyle = isWeekend ? 'rgba(255, 255, 255, 0.15)' : 'rgba(255, 255, 255, 0.1)';
        }

        ctx.beginPath();
        ctx.arc(x, y, dotSize/2, 0, Math.PI * 2);
        ctx.fill();
      }

      const remaining = totalDays - currentDay;
      
      if (showInfo) {
        ctx.font = '400 16px "Courier New", monospace';
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.fillText(`Day ${currentDay} of ${totalDays}`, width / 2, height - 50);
        
        ctx.font = '400 13px "Courier New", monospace';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.fillText(`${remaining} days remaining`, width / 2, height - 32);

        if (settings.showUnixTime) {
          const unixTimestamp = Math.floor(now.getTime() / 1000);
          ctx.font = '400 10px "Courier New", monospace';
          ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
          ctx.textAlign = 'right';
          ctx.fillText(`${unixTimestamp}`, width - 40, height - 20);
        }

        if (settings.showStreak) {
          const daysSinceInstall = Math.floor((now.getTime() - installDate.getTime()) / (1000 * 60 * 60 * 24));
          ctx.font = '400 10px "Courier New", monospace';
          ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
          ctx.textAlign = 'right';
          ctx.fillText(`${daysSinceInstall} day${daysSinceInstall !== 1 ? 's' : ''} streak`, width - 40, height - 35);
        }
      }
      
      ctx.font = '400 10px "Courier New", monospace';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      if (settings.enableClickToToggle) {
        // Icon is at bottom: 20px, height: 24px, so center is at height - 20 - 12 = height - 32
        ctx.fillText(`Click to ${showInfo ? 'hide' : 'show'} info`, 60, height - 32);
      }
      ctx.textBaseline = 'alphabetic'; // Reset to default
    }

    function msUntilMidnight() {
      const now = new Date();
      const tomorrow = new Date(now);
      tomorrow.setHours(24, 0, 0, 0);
      return tomorrow.getTime() - now.getTime();
    }

    function msUntilNextMinute() {
      const now = new Date();
      const nextMinute = new Date(now);
      nextMinute.setSeconds(60, 0);
      return nextMinute.getTime() - now.getTime();
    }

    renderDay();

    const scheduleClockUpdate = () => {
      const timeout = setTimeout(() => {
        renderDay();
        scheduleClockUpdate();
      }, msUntilNextMinute());
      return timeout;
    };

    const clockTimeout = scheduleClockUpdate();

    const scheduleNextRender = () => {
      const timeout = setTimeout(() => {
        renderDay();
        scheduleNextRender();
      }, msUntilMidnight());
      return timeout;
    };

    const midnightTimeout = scheduleNextRender();

    let resizeTimeout: NodeJS.Timeout;
    const handleResize = () => {
      clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(renderDay, 500);
    };
    window.addEventListener('resize', handleResize);

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };
    document.addEventListener('contextmenu', handleContextMenu);

    const handleClick = () => {
      if (settings.enableClickToToggle) {
        setShowInfo(prev => !prev);
      }
    };
    canvas.addEventListener('click', handleClick);

    return () => {
      clearTimeout(clockTimeout);
      clearTimeout(midnightTimeout);
      clearTimeout(resizeTimeout);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('contextmenu', handleContextMenu);
      if (canvas) {
        canvas.removeEventListener('click', handleClick);
      }
    };
  }, [sunData, showInfo, installDate, weatherData, settings]);

  const toggleSetting = (key: keyof Settings) => {
    setSettings(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleAll = () => {
    const allEnabled = Object.values(settings).every(val => val === true);
    
    if (allEnabled) {
      // Unselect all
      setSettings({
        showBinaryClock: false,
        showHexDate: false,
        showWeather: false,
        showSunTimes: false,
        showSeason: false,
        showQuarter: false,
        showTimezone: false,
        showUnixTime: false,
        showStreak: false,
        showScanlines: false,
        showGlitch: false,
        enableClickToToggle: false,
      });
    } else {
      // Select all
      setSettings({
        showBinaryClock: true,
        showHexDate: true,
        showWeather: true,
        showSunTimes: true,
        showSeason: true,
        showQuarter: true,
        showTimezone: true,
        showUnixTime: true,
        showStreak: true,
        showScanlines: true,
        showGlitch: true,
        enableClickToToggle: true,
      });
    }
  };

  // Close settings panel when clicking outside
  useEffect(() => {
    if (!showSettings) return;

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const settingsPanel = document.getElementById('settings-panel');
      const settingsIcon = document.getElementById('settings-icon');
      
      if (settingsPanel && settingsIcon && 
          !settingsPanel.contains(target) && 
          !settingsIcon.contains(target)) {
        setShowSettings(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showSettings]);

  return (
    <>
      <canvas
        ref={canvasRef}
        style={{
          width: '100vw',
          height: '100vh',
          display: 'block',
          background: '#000000',
        }}
      />
      
      <div
        id="settings-icon"
        onClick={() => setShowSettings(!showSettings)}
        style={{
          position: 'fixed',
          bottom: '20px',
          left: '20px',
          width: '24px',
          height: '24px',
          cursor: 'pointer',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: showSettings ? 'rgba(255, 59, 48, 0.2)' : 'rgba(255, 255, 255, 0.1)',
          borderRadius: '50%',
          transition: 'all 0.3s ease',
        }}
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke={showSettings ? '#FF3B30' : '#FFFFFF'}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="3" />
          <path d="M12 1v6m0 6v6m-9-9h6m6 0h6" />
          <path d="M4.22 4.22l4.24 4.24m7.08 0l4.24-4.24M4.22 19.78l4.24-4.24m7.08 0l4.24 4.24" />
        </svg>
      </div>

      {showSettings && (
        <div
          id="settings-panel"
          style={{
            position: 'fixed',
            bottom: '60px',
            left: '20px',
            width: '280px',
            maxHeight: '80vh',
            overflowY: 'auto',
            background: 'rgba(0, 0, 0, 0.95)',
            border: '1px solid rgba(255, 255, 255, 0.2)',
            borderRadius: '8px',
            padding: '20px',
            zIndex: 999,
            fontFamily: '"Courier New", monospace',
            color: '#FFFFFF',
          }}
        >
          <h3 style={{ margin: '0 0 20px 0', fontSize: '14px', fontWeight: 700, color: '#FF3B30' }}>
            WALLPAPER SETTINGS
          </h3>
          
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
              fontSize: '12px',
              padding: '10px',
              marginBottom: '16px',
              background: 'rgba(255, 59, 48, 0.1)',
              border: '1px solid rgba(255, 59, 48, 0.3)',
              borderRadius: '4px',
              transition: 'background 0.2s ease',
              fontWeight: 600,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(255, 59, 48, 0.15)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(255, 59, 48, 0.1)';
            }}
          >
            <span>Click to Toggle Info</span>
            <input
              type="checkbox"
              checked={!!settings.enableClickToToggle}
              onChange={() => toggleSetting('enableClickToToggle')}
              style={{
                width: '18px',
                height: '18px',
                cursor: 'pointer',
                accentColor: '#FF3B30',
              }}
            />
          </label>
          
          <button
            onClick={toggleAll}
            style={{
              width: '100%',
              padding: '10px',
              marginBottom: '16px',
              background: Object.values(settings).every(val => val === true) 
                ? 'rgba(255, 255, 255, 0.05)' 
                : 'rgba(255, 59, 48, 0.2)',
              border: Object.values(settings).every(val => val === true)
                ? '1px solid rgba(255, 255, 255, 0.2)'
                : '1px solid rgba(255, 59, 48, 0.4)',
              borderRadius: '4px',
              color: Object.values(settings).every(val => val === true)
                ? 'rgba(255, 255, 255, 0.7)'
                : '#FF3B30',
              fontSize: '10px',
              fontWeight: 600,
              cursor: 'pointer',
              fontFamily: '"Courier New", monospace',
              transition: 'all 0.2s ease',
            }}
            onMouseEnter={(e) => {
              const allEnabled = Object.values(settings).every(val => val === true);
              e.currentTarget.style.background = allEnabled 
                ? 'rgba(255, 255, 255, 0.1)' 
                : 'rgba(255, 59, 48, 0.3)';
            }}
            onMouseLeave={(e) => {
              const allEnabled = Object.values(settings).every(val => val === true);
              e.currentTarget.style.background = allEnabled 
                ? 'rgba(255, 255, 255, 0.05)' 
                : 'rgba(255, 59, 48, 0.2)';
            }}
          >
            {Object.values(settings).every(val => val === true) ? 'UNSELECT ALL' : 'SELECT ALL'}
          </button>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {[
              { key: 'showBinaryClock', label: 'Binary Clock' },
              { key: 'showHexDate', label: 'Hexadecimal Date' },
              { key: 'showWeather', label: 'Weather Info' },
              { key: 'showSunTimes', label: 'Sunrise/Sunset' },
              { key: 'showSeason', label: 'Season Indicator' },
              { key: 'showQuarter', label: 'Quarter Progress' },
              { key: 'showTimezone', label: 'Timezone Display' },
              { key: 'showUnixTime', label: 'Unix Timestamp' },
              { key: 'showStreak', label: 'Streak Counter' },
              { key: 'showScanlines', label: 'Scanline Effect' },
              { key: 'showGlitch', label: 'Glitch Effect' },
            ].map(({ key, label }) => (
              <label
                key={key}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  cursor: 'pointer',
                  fontSize: '11px',
                  padding: '8px',
                  background: 'rgba(255, 255, 255, 0.05)',
                  borderRadius: '4px',
                  transition: 'background 0.2s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
                }}
              >
                <span>{label}</span>
                <input
                  type="checkbox"
                  checked={!!settings[key as keyof Settings]}
                  onChange={() => toggleSetting(key as keyof Settings)}
                  style={{
                    width: '16px',
                    height: '16px',
                    cursor: 'pointer',
                    accentColor: '#FF3B30',
                  }}
                />
              </label>
            ))}
          </div>

          <div
            style={{
              marginTop: '20px',
              padding: '12px',
              background: 'rgba(255, 59, 48, 0.1)',
              borderRadius: '4px',
              fontSize: '9px',
              color: 'rgba(255, 255, 255, 0.6)',
              lineHeight: '1.4',
            }}
          >
            {settings.enableClickToToggle 
              ? 'Click anywhere on wallpaper to hide/show all info. Settings are saved automatically.'
              : 'Click-to-toggle is disabled. Use settings to control visibility. Settings are saved automatically.'}
          </div>
        </div>
      )}
    </>
  );
}
