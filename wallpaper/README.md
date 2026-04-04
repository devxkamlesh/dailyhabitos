# DailyHabit OS - Passing Days Wallpaper

**A calm, minimal live wallpaper that visualizes time as passing days.**

---

## What Is This?

"Passing Days" is the signature view of DailyHabit OS — a living background that shows your year as a line of dots. Each dot represents one day. Past days glow softly. Today pulses gently. Future days wait quietly.

This is not a productivity tool. This is not a tracker. This is a witness to time.

---

## Philosophy

- **Calm** - No pressure, no urgency
- **Minimal** - Just dots and a date
- **Emotional** - Feel time, don't measure it
- **Silent** - Updates automatically, never interrupts
- **Timeless** - Designed to be seen every day for years

---

## Features

✅ **365 dots** representing each day of the year  
✅ **Auto-updates** at midnight using system date  
✅ **Leap year aware** (366 dots in leap years)  
✅ **Responsive** to all screen sizes (16:9, ultrawide, 4K)  
✅ **Offline only** - no backend, no tracking  
✅ **Zero interaction** - just observe  
✅ **Subtle animation** - today's dot pulses gently  

---

## Installation (Lively Wallpaper)

### Prerequisites
- Windows 10/11
- [Lively Wallpaper](https://www.rocksdanister.com/lively/) installed

### Steps

1. **Download Lively Wallpaper**
   - Visit: https://www.rocksdanister.com/lively/
   - Or install from Microsoft Store
   - Or download from GitHub releases

2. **Open Lively Wallpaper**
   - Launch the Lively app
   - Click the "+" button to add a new wallpaper

3. **Add HTML Wallpaper**
   - Select "Web" or "HTML" option
   - Browse to `passing-days.html`
   - Click "OK"

4. **Apply Wallpaper**
   - Right-click the wallpaper in Lively
   - Select "Set as wallpaper"
   - Choose your display(s)

5. **Done**
   - The wallpaper is now live
   - It will update automatically at midnight
   - No further action needed

---

## Alternative: Direct Browser Testing

You can test the wallpaper in any browser:

1. Open `passing-days.html` in Chrome/Edge/Firefox
2. Press F11 for fullscreen
3. Observe the timeline

**Note:** For actual wallpaper use, Lively Wallpaper is required.

---

## How It Works

### Visual Design

- **Background:** Dark charcoal (#1a1a1a)
- **Past days:** Soft white glow (15% opacity)
- **Today:** Warm amber with gentle pulse
- **Future days:** Thin gray outlines (8% opacity)
- **Date:** Light gray text below timeline

### Daily Behavior

- At midnight, yesterday's dot fades to white (2.5 second transition)
- Today's dot shifts one position right and begins glowing
- Date text updates silently
- At year boundary (Jan 1), all dots reset to empty

### Technical Details

- Pure HTML/CSS/JavaScript
- No external dependencies
- No network requests
- Uses system date only
- Updates checked every 60 seconds
- Responsive to window resize
- Optimized for 1920x1080, 2560x1440, 3840x2160

---

## Screen Size Support

| Resolution | Dot Size | Gap | Status |
|------------|----------|-----|--------|
| 1920x1080  | 10px     | 0.7vw | ✅ Optimized |
| 2560x1440  | 14px     | 0.9vw | ✅ Optimized |
| 3840x2160  | 16px     | 1.0vw | ✅ Optimized |
| Ultrawide  | Auto     | Auto | ✅ Responsive |

---

## What This Is NOT

❌ A habit tracker  
❌ A productivity tool  
❌ A goal tracker  
❌ A streak counter  
❌ A motivational app  
❌ A gamification system  

This is simply time, made visible.

---

## Emotional Experience

**Morning:** You see today glowing. You're here. That's enough.

**Evening:** The same dot still glows. The day continues.

**After 30 days:** A month of dots stretches behind you. You didn't count them. They simply accumulated.

**After 1 year:** 365 dots. Some days were good. Some were hard. The wallpaper doesn't judge. It only knows you were here.

---

## Design Principles

### What We Include
- Dots (the language of time)
- Today's gentle glow
- Current date
- Silence

### What We Refuse
- Numbers (they turn days into scores)
- Streaks (they create pressure)
- Percentages (they imply failure)
- Motivational text (it assumes you need pushing)
- Alerts (they interrupt calm)
- Progress bars (they suggest you're behind)
- Gamification (life is not a game)
- Customization (restraint is the design)

---

## Troubleshooting

### Wallpaper not updating at midnight?
- Lively Wallpaper must be running
- Check Windows date/time settings
- Restart Lively Wallpaper

### Dots look too small/large?
- The design auto-scales to your resolution
- For manual adjustment, edit the CSS in `passing-days.html`

### Wallpaper not showing?
- Ensure Lively Wallpaper is installed
- Try setting a different wallpaper first, then switch back
- Check Windows wallpaper settings aren't overriding

### Performance issues?
- This wallpaper is extremely lightweight
- Uses minimal CPU/RAM
- If issues persist, check Lively Wallpaper settings

---

## Customization (Optional)

While the design is intentionally minimal, you can adjust:

### Background Color
```css
body {
    background: #1a1a1a; /* Change this hex value */
}
```

### Dot Size
```css
.dot {
    width: 12px;  /* Adjust size */
    height: 12px; /* Adjust size */
}
```

### Today's Color
```css
.dot.today {
    background: rgba(255, 200, 120, 0.4); /* Change RGB values */
}
```

**Note:** Customization is discouraged. The default design is intentional.

---

## Philosophy Behind "Passing Days"

This wallpaper exists because most productivity tools create anxiety. They count streaks, track percentages, send reminders, and make you feel behind.

"Passing Days" does the opposite. It simply shows time passing. No judgment. No pressure. No gamification.

You can't fail at this. You can't fall behind. You can only exist, day by day.

This is silent accountability. This is calm awareness. This is witnessing your life without measuring it.

---

## Technical Specifications

- **File Size:** ~4KB
- **Dependencies:** None
- **Network:** Offline only
- **CPU Usage:** <0.1%
- **RAM Usage:** <10MB
- **Update Frequency:** Every 60 seconds (check only)
- **Animation:** CSS-based, GPU accelerated
- **Compatibility:** Windows 10/11 with Lively Wallpaper

---

## Credits

**Design Philosophy:** Calm-first UX, minimal design, emotional over analytical  
**Concept:** "Passing Days" - time as quiet witness  
**Built for:** DailyHabit OS  
**Platform:** Lively Wallpaper (Windows)  

---

## License

This wallpaper is part of DailyHabit OS.  
Use freely. Modify carefully. Share thoughtfully.

---

## Support

For issues or questions:
- Check Lively Wallpaper documentation
- Verify Windows date/time settings
- Restart Lively Wallpaper application

---

**This is DailyHabit OS.**

*Designed to be seen every day for months or years, without ever feeling overwhelming.*
