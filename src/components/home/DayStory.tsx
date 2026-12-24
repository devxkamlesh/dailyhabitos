'use client'

import { useEffect, useRef, useState } from 'react'
import NumberFlow from '@number-flow/react'

/** Minutes since midnight for each stop. The clock runs between them as you scroll. */
const STOPS = [6 * 60 + 40, 9 * 60 + 15, 18 * 60 + 5, 21 * 60 + 45]
const SUNSET = 19 * 60 + 15

const clock = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(Math.floor(minutes % 60)).padStart(2, '0')}`

const WATER_TARGET = 8
const FOCUS_CHOICES = [15, 25, 45, 60]
const MOODS = ['Terrible', 'Bad', 'Okay', 'Good', 'Great']

export function DayStory() {
  const sectionRef = useRef<HTMLElement>(null)
  const clockRef = useRef<HTMLSpanElement>(null)

  const [stretch, setStretch] = useState(true)
  const [read, setRead] = useState(false)
  const [water, setWater] = useState(5)
  const [coins, setCoins] = useState(0)

  const habitsDone = Number(stretch) + Number(read) + Number(water >= WATER_TARGET)

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return
    const stops = Array.from(section.querySelectorAll<HTMLElement>('[data-stop]'))
    let frame = 0

    const update = () => {
      frame = 0
      const middle = window.innerHeight / 2
      const centres = stops.map((el) => {
        const box = el.getBoundingClientRect()
        return box.top + box.height / 2
      })
      let time = STOPS[STOPS.length - 1]
      if (centres[0] >= middle) time = STOPS[0]
      else {
        for (let i = 0; i < centres.length - 1; i++) {
          if (centres[i + 1] >= middle) {
            const t = (middle - centres[i]) / (centres[i + 1] - centres[i])
            time = STOPS[i] + t * (STOPS[i + 1] - STOPS[i])
            break
          }
        }
      }
      if (clockRef.current) clockRef.current.textContent = clock(time)
      section.dataset.night = String(time >= SUNSET)
    }
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', queue, { passive: true })
    window.addEventListener('resize', queue)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', queue)
      window.removeEventListener('resize', queue)
    }
  }, [])

  return (
    <section ref={sectionRef} className="hm-day" id="day" data-night="false" aria-labelledby="day-title">
      <div className="hm-wrap hm-day-inner">
        <div className="hm-clock" aria-hidden>
          <span ref={clockRef}>{clock(STOPS[0])}</span>
        </div>

        <div className="hm-stops">
          <h2 id="day-title">What a day with it looks like</h2>

          <article className="hm-stop" data-stop>
            <time>{clock(STOPS[0])}</time>
            <h3>Check in before the kettle boils</h3>
            <p>
              Some habits are a yes or a no. Others need a number, like eight glasses of water. Run them every day,
              on weekdays, at weekends, or on the days you pick.
            </p>
            <div className="hm-demo hm-habits">
              <label>
                <input type="checkbox" checked={stretch} onChange={(e) => setStretch(e.target.checked)} />
                <span>Stretch</span>
                <small>Every day</small>
              </label>
              <label>
                <input type="checkbox" checked={read} onChange={(e) => setRead(e.target.checked)} />
                <span>Read ten pages</span>
                <small>Weekdays</small>
              </label>
              <div className="hm-count">
                <span>Drink water</span>
                <div className="hm-count-control">
                  <button type="button" aria-label="One glass less" disabled={water === 0} onClick={() => setWater(water - 1)}>
                    &minus;
                  </button>
                  <output aria-live="polite">
                    {water} of {WATER_TARGET}
                  </output>
                  <button
                    type="button"
                    aria-label="One glass more"
                    disabled={water === WATER_TARGET}
                    onClick={() => setWater(water + 1)}
                  >
                    +
                  </button>
                </div>
                <i className="hm-count-bar" style={{ transform: `scaleX(${water / WATER_TARGET})` }} aria-hidden />
              </div>
            </div>
          </article>

          <article className="hm-stop" data-stop>
            <time>{clock(STOPS[1])}</time>
            <h3>Give one thing your whole attention</h3>
            <p>Pick a length and press start. A session can stand alone or belong to one of your habits.</p>
            <FocusDemo onFinish={(minutes) => setCoins((n) => n + (minutes >= 60 ? 2 : 1))} />
          </article>

          <article className="hm-stop" data-stop>
            <time>{clock(STOPS[2])}</time>
            <h3>Collect something for it, if you like</h3>
            <p>
              Check-ins earn XP and focus sessions earn coins. There are badges, a shop and a leaderboard you can share
              with friends. Ignore all of it and the tracker works just the same.
            </p>
            <div className="hm-demo hm-earned">
              <div>
                <strong>
                  <NumberFlow value={habitsDone * 10} />
                </strong>
                <span>XP from {habitsDone === 1 ? '1 habit' : `${habitsDone} habits`} you checked above</span>
              </div>
              <div>
                <strong>
                  <NumberFlow value={coins} />
                </strong>
                <span>{coins === 1 ? 'coin' : 'coins'}. Finish the timer above to earn {coins ? 'more' : 'one'}</span>
              </div>
            </div>
          </article>

          <article className="hm-stop" data-stop>
            <time>{clock(STOPS[3])}</time>
            <h3>Write down how it really went</h3>
            <p>A mood, a few lines, one thing you were grateful for. It takes two minutes, and entries are never shown on your profile or the leaderboard.</p>
            <JournalDemo />
          </article>
        </div>
      </div>
    </section>
  )
}

function FocusDemo({ onFinish }: { onFinish: (minutes: number) => void }) {
  const [minutes, setMinutes] = useState(25)
  const [left, setLeft] = useState(25 * 60)
  const [running, setRunning] = useState(false)
  const finish = useRef(onFinish)
  finish.current = onFinish

  useEffect(() => {
    if (!running) return
    // Measured against the clock, because background tabs slow timers down.
    const end = Date.now() + left * 1000
    const id = setInterval(() => {
      const remaining = Math.max(0, Math.round((end - Date.now()) / 1000))
      setLeft(remaining)
      if (remaining === 0) {
        setRunning(false)
        finish.current(minutes)
      }
    }, 250)
    return () => clearInterval(id)
    // `left` is only the starting point; the interval owns it from then on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running])

  const choose = (m: number) => {
    setRunning(false)
    setMinutes(m)
    setLeft(m * 60)
  }

  const start = () => {
    if (left === 0) setLeft(minutes * 60)
    setRunning((r) => !r)
  }

  const lit = Math.ceil(left / 60)

  return (
    <div className="hm-demo hm-focus">
      <div className="hm-dial">
        <svg viewBox="-100 -100 200 200" aria-hidden>
          {Array.from({ length: 60 }, (_, i) => (
            <line
              key={i}
              x1="0"
              x2="0"
              y1="-96"
              y2={i % 5 === 0 ? -70 : -78}
              transform={`rotate(${i * 6})`}
              data-lit={i < lit}
            />
          ))}
        </svg>
        <span role="timer">
          {String(Math.floor(left / 60)).padStart(2, '0')}:{String(left % 60).padStart(2, '0')}
        </span>
      </div>
      <div className="hm-focus-controls">
        <div role="group" aria-label="Session length" className="hm-choices">
          {FOCUS_CHOICES.map((m) => (
            <button key={m} type="button" aria-pressed={minutes === m} onClick={() => choose(m)}>
              {m} min
            </button>
          ))}
        </div>
        <button type="button" className="hm-btn" onClick={start}>
          {running ? 'Pause' : left < minutes * 60 && left > 0 ? 'Carry on' : 'Start focusing'}
        </button>
      </div>
    </div>
  )
}

function JournalDemo() {
  const [mood, setMood] = useState(2)
  return (
    <div className="hm-demo hm-journal">
      <fieldset>
        <legend>Today was</legend>
        <div className="hm-moods">
          {MOODS.map((m, i) => (
            <label key={m}>
              <input type="radio" name="hm-mood" checked={mood === i} onChange={() => setMood(i)} />
              <span>{m}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <dl>
        <dt>How was your day?</dt>
        <dd>Skipped the run. Walked to the shop instead. Counting it.</dd>
        <dt>What are you grateful for today?</dt>
        <dd>Rain on the way back, and no umbrella.</dd>
      </dl>
    </div>
  )
}
