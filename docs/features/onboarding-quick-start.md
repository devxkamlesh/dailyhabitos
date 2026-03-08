# Onboarding Flow - Quick Start Guide

## 🚀 For Developers

### Testing the Onboarding Flow

#### Method 1: Browser Console (Fastest)
```javascript
// Clear onboarding state
localStorage.removeItem('dailyhabitos_onboarding_completed')
localStorage.removeItem('dailyhabitos_tutorial_completed')

// Refresh the page
location.reload()
```

#### Method 2: Debug Component (Recommended)
```tsx
// Add to any page during development
import { OnboardingDebug } from '@/components/features/onboarding/OnboardingDebug'

export default function Page() {
  return (
    <>
      <YourContent />
      <OnboardingDebug /> {/* Shows reset button in dev mode */}
    </>
  )
}
```

#### Method 3: Programmatically
```tsx
import { useOnboarding } from '@/lib/hooks/use-onboarding'

function TestButton() {
  const { resetOnboarding } = useOnboarding()
  
  return (
    <button onClick={resetOnboarding}>
      Reset Onboarding
    </button>
  )
}
```

### Test Scenarios

#### ✅ Scenario 1: New User Experience
1. Clear localStorage (Method 1 or 2)
2. Refresh page
3. **Expected**: Welcome modal appears
4. Click "Start Interactive Tutorial"
5. **Expected**: Tutorial opens with Step 1/3
6. Click "Next" twice
7. **Expected**: Reaches Step 3/3
8. Click "Get Started"
9. **Expected**: Modal closes, onboarding marked complete

#### ✅ Scenario 2: Template Import
1. Clear localStorage
2. Refresh page
3. Click "Import Popular Habits"
4. **Expected**: Template selection screen
5. Select 2-3 habits
6. Click "Import (X)"
7. **Expected**: Habits created, page refreshes, modal closes

#### ✅ Scenario 3: Empty State
1. Ensure user has no habits (delete all or use test account)
2. Navigate to `/habits`
3. **Expected**: Empty state with CTA and tips
4. Click "Start Tutorial"
5. **Expected**: Tutorial opens

#### ✅ Scenario 4: Skip Onboarding
1. Clear localStorage
2. Refresh page
3. Click "Skip for now"
4. **Expected**: Modal closes, state saved
5. Refresh page
6. **Expected**: Modal doesn't appear again

### Common Issues & Solutions

#### Issue: Modal doesn't appear
**Solution**: Check localStorage
```javascript
console.log(localStorage.getItem('dailyhabitos_onboarding_completed'))
// Should be null for new users
```

#### Issue: Tutorial doesn't progress
**Solution**: Check step state
```javascript
// In OnboardingTutorial component
console.log('Current step:', currentStep)
```

#### Issue: Templates don't import
**Solution**: Check API response
```javascript
// In OnboardingProvider
console.log('Import result:', result)
```

#### Issue: Empty state doesn't show
**Solution**: Check habits count
```javascript
// In HabitsPageClient
console.log('Habits count:', habits.length)
```

## 📝 For Product/QA

### Manual Testing Checklist

#### Welcome Modal
- [ ] Appears on first login
- [ ] Shows 3 feature highlights
- [ ] All 4 buttons are clickable
- [ ] Skip button works
- [ ] Close (X) button works
- [ ] Doesn't appear after completion
- [ ] Mobile responsive
- [ ] Backdrop blur works

#### Interactive Tutorial
- [ ] Opens from welcome modal
- [ ] Shows Step 1/3 initially
- [ ] Progress bar updates
- [ ] Next button advances steps
- [ ] Back button goes back
- [ ] Skip button closes tutorial
- [ ] Get Started button (Step 3) completes
- [ ] Links go to correct pages
- [ ] Mobile responsive

#### Template Import
- [ ] Opens from welcome modal
- [ ] Shows 6 habit templates
- [ ] Habits can be selected/deselected
- [ ] Selection count updates
- [ ] Import button disabled when none selected
- [ ] Import creates habits
- [ ] Page refreshes after import
- [ ] Modal closes after import
- [ ] Back button returns to welcome

#### Empty State
- [ ] Shows when no habits exist
- [ ] Hides when habits exist
- [ ] Create button navigates correctly
- [ ] Tutorial button opens tutorial
- [ ] Demo video link works
- [ ] Tips are readable
- [ ] Mobile responsive

### Browser Testing

#### Desktop
- [ ] Chrome (latest)
- [ ] Firefox (latest)
- [ ] Safari (latest)
- [ ] Edge (latest)

#### Mobile
- [ ] iOS Safari
- [ ] Android Chrome
- [ ] Responsive breakpoints

### Accessibility Testing
- [ ] Keyboard navigation works
- [ ] Tab order is logical
- [ ] Escape key closes modals
- [ ] Focus management correct
- [ ] Screen reader compatible (basic)
- [ ] Color contrast sufficient

## 🎯 User Acceptance Criteria

### Must Have ✅
- [x] Welcome modal on first visit
- [x] 3-step tutorial
- [x] Template import (6 habits)
- [x] Empty state with CTA
- [x] Skip option available
- [x] State persists across sessions
- [x] Mobile responsive

### Nice to Have 🎨
- [ ] Video tutorial embedded
- [ ] Tooltips on first visit
- [ ] Analytics tracking
- [ ] A/B testing setup
- [ ] Personalized recommendations

### Future Enhancements 🔮
- [ ] AI-powered habit suggestions
- [ ] Gamified onboarding (earn XP)
- [ ] Multi-language support
- [ ] Onboarding progress tracking
- [ ] Custom template creation

## 📊 Success Metrics

### Engagement
- **Target**: >70% complete onboarding
- **Measure**: `completed / total_new_users`

### Template Usage
- **Target**: >40% import templates
- **Measure**: `imported / total_new_users`

### Tutorial Completion
- **Target**: >50% complete tutorial
- **Measure**: `completed_tutorial / started_tutorial`

### Time to First Habit
- **Target**: <5 minutes
- **Measure**: `signup_time - first_habit_time`

### Day 1 Retention
- **Target**: >60%
- **Measure**: `returned_day1 / total_new_users`

## 🐛 Known Limitations

1. **Video Link**: Placeholder URL (needs real video)
2. **Analytics**: Not integrated yet
3. **Tooltips**: Not implemented
4. **Server Tracking**: Client-side only (localStorage)
5. **Multi-language**: English only

## 📞 Support

### For Bugs
- Check browser console for errors
- Verify localStorage state
- Test in incognito mode
- Clear cache and retry

### For Questions
- See full documentation: `onboarding-flow-implementation.md`
- See visual guide: `onboarding-visual-guide.md`
- Check UX evaluation: `ux-evaluation.md`

## 🎓 Learning Resources

### Code Structure
```
src/components/features/onboarding/
├── OnboardingProvider.tsx    # Main logic
├── OnboardingTutorial.tsx    # Tutorial UI
├── WelcomeModal.tsx          # Welcome + templates
└── OnboardingDebug.tsx       # Dev tools

src/lib/hooks/
└── use-onboarding.ts         # State hook
```

### Key Functions
```typescript
// Check if user is new
const { isNewUser } = useOnboarding()

// Show welcome modal
const { showWelcome } = useOnboarding()

// Complete onboarding
const { completeOnboarding } = useOnboarding()

// Reset for testing
const { resetOnboarding } = useOnboarding()
```

### State Flow
```
New User → showWelcome = true
Complete → localStorage set
Refresh → showWelcome = false
```

## ✨ Tips & Tricks

### Quick Reset (Dev)
```javascript
// One-liner to reset everything
localStorage.clear(); location.reload()
```

### Test Different States
```javascript
// New user
localStorage.removeItem('dailyhabitos_onboarding_completed')

// Completed onboarding
localStorage.setItem('dailyhabitos_onboarding_completed', 'true')

// Completed tutorial
localStorage.setItem('dailyhabitos_tutorial_completed', 'true')
```

### Debug Mode
```javascript
// Enable verbose logging
localStorage.setItem('debug_onboarding', 'true')
```

---

**Ready to test?** Clear localStorage and refresh! 🚀
