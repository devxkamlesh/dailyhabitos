/** Draws the tracker as a PDF. The library for it is large, so the page fetches this file only when somebody asks for one. */

import { Document, Page, View, Text, StyleSheet, Svg, Circle as SvgCircle, Rect, Line, pdf } from '@react-pdf/renderer'
import { DAYS, getDaysInMonth, getQuoteForMonth, MONTHS, THEMES, type TrackerConfig } from './tracker'

const createPDFStyles = (theme: typeof THEMES.minimal) => StyleSheet.create({
  page: { padding: 30, backgroundColor: theme.bg, fontFamily: 'Helvetica' },
  title: { fontSize: 24, fontWeight: 'bold', color: theme.accent, textAlign: 'center', marginBottom: 4 },
  subtitle: { fontSize: 9, color: theme.text, opacity: 0.5, textAlign: 'center', marginBottom: 16 },
  table: { width: '100%', marginBottom: 12 },
  headerRow: { flexDirection: 'row', backgroundColor: theme.light, borderBottomWidth: 1, borderBottomColor: theme.border },
  row: { flexDirection: 'row', borderBottomWidth: 0.5, borderBottomColor: theme.border, minHeight: 22 },
  habitCell: { width: 80, padding: 4, fontSize: 8, fontWeight: 'bold' },
  dayCell: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 2 },
  dayHeader: { fontSize: 7, textAlign: 'center' },
  dayNum: { fontSize: 8, textAlign: 'center' },
  totalCell: { width: 24, alignItems: 'center', justifyContent: 'center' },
  footer: { flexDirection: 'row', gap: 8, marginTop: 12 },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 4, padding: '4 8', backgroundColor: theme.light, borderWidth: 0.5, borderColor: theme.border, borderRadius: 4 },
  legendText: { fontSize: 7 },
  notes: { marginTop: 10, padding: 8, backgroundColor: theme.light, borderWidth: 0.5, borderColor: theme.border, borderRadius: 4 },
  notesTitle: { fontSize: 8, fontWeight: 'bold', marginBottom: 4 },
  notesLine: { height: 12, borderBottomWidth: 0.5, borderBottomColor: theme.border },
  branding: { marginTop: 10, fontSize: 6, color: theme.text, opacity: 0.3, textAlign: 'center' },
  graphRow: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: theme.accent, minHeight: 70 },
  graphLabel: { width: 80, padding: 4 },
  graphLabelTitle: { fontSize: 8, fontWeight: 'bold', marginBottom: 4 },
  graphLabelNum: { fontSize: 6, color: theme.text, opacity: 0.5 },
  graphCell: { flex: 1, borderLeftWidth: 0.5, borderLeftColor: theme.border },
})

const PDFCell = ({ style, theme }: { style: 'box' | 'circle' | 'dot'; theme: typeof THEMES.minimal }) => {
  if (style === 'circle') return <Svg width={12} height={12}><SvgCircle cx={6} cy={6} r={5} stroke={theme.border} strokeWidth={1} fill="none" /></Svg>
  if (style === 'dot') return <Svg width={12} height={12}><SvgCircle cx={6} cy={6} r={2} fill={theme.border} /></Svg>
  return <Svg width={12} height={12}><Rect x={1} y={1} width={10} height={10} stroke={theme.border} strokeWidth={1} fill="none" rx={1} /></Svg>
}


const MonthlyPDF = ({ config }: { config: TrackerConfig }) => {
  const theme = THEMES[config.theme]
  const styles = createPDFStyles(theme)
  const daysInMonth = getDaysInMonth(config.month, config.year)
  
  return (
    <Document>
      <Page size="A4" orientation="landscape" style={styles.page}>
        <Text style={styles.title}>{config.customTitle || `${MONTHS[config.month]} ${config.year}`}</Text>
        <Text style={styles.subtitle}>Habit Tracker</Text>
        
        {/* Instagram ID - Top Right */}
        {config.instagramId && (
          <View style={{ position: 'absolute', top: 30, right: 30 }}>
            <Text style={{ fontSize: 7, color: theme.accent, opacity: 0.7 }}>@{config.instagramId.replace('@', '')}</Text>
          </View>
        )}
        
        {/* Motivational Quote */}
        {config.showQuote && (
          <View style={{ marginBottom: 10, padding: 6, backgroundColor: theme.light, borderRadius: 4, borderLeftWidth: 3, borderLeftColor: theme.accent }}>
            <Text style={{ fontSize: 8, fontStyle: 'italic', color: theme.text, opacity: 0.7 }}>"{getQuoteForMonth(config.month)}"</Text>
          </View>
        )}
        
        {/* Monthly Goal */}
        {config.showGoal && (
          <View style={{ marginBottom: 10, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={{ fontSize: 8, fontWeight: 'bold', color: theme.accent }}>Monthly Goal:</Text>
            <View style={{ flex: 1, borderBottomWidth: 1, borderBottomColor: theme.border, height: 12 }} />
          </View>
        )}
        
        <View style={styles.table}>
          <View style={styles.headerRow}>
            <View style={styles.habitCell}><Text>Habit</Text></View>
            {Array.from({ length: daysInMonth }, (_, i) => {
              const d = new Date(config.year, config.month, i + 1)
              const isWknd = d.getDay() === 0 || d.getDay() === 6
              return (
                <View key={i} style={[styles.dayCell, isWknd && config.showWeekends ? { backgroundColor: theme.light } : {}]}>
                  <Text style={[styles.dayHeader, { opacity: 0.4 }]}>{DAYS[d.getDay()]}</Text>
                  <Text style={styles.dayNum}>{i + 1}</Text>
                </View>
              )
            })}
            <View style={styles.totalCell}><Text style={{ fontSize: 8 }}>✓</Text></View>
          </View>
          
          {config.habits.map((habit, idx) => (
            <View key={habit.id} style={styles.row}>
              <View style={styles.habitCell}>
                <Text style={{ fontSize: 8 }}>{habit.name || `Habit ${idx + 1}`}</Text>
              </View>
              {Array.from({ length: daysInMonth }, (_, i) => {
                const d = new Date(config.year, config.month, i + 1)
                const isWknd = d.getDay() === 0 || d.getDay() === 6
                return (
                  <View key={i} style={[styles.dayCell, isWknd && config.showWeekends ? { backgroundColor: theme.light } : {}]}>
                    <PDFCell style={config.gridStyle} theme={theme} />
                  </View>
                )
              })}
              <View style={styles.totalCell}>
                <Svg width={16} height={10}><Rect x={0} y={0} width={16} height={10} stroke={theme.border} strokeWidth={1} fill="none" rx={2} /></Svg>
              </View>
            </View>
          ))}
          
          {config.showGraph && (
            <View style={[styles.graphRow, { borderWidth: 0.5, borderColor: theme.border, borderTopWidth: 1, borderTopColor: theme.accent, minHeight: (config.habits.length + 1) * 8 + 10 }]}>
              <View style={{ width: 50, borderRightWidth: 0.5, borderRightColor: theme.border }}>
                {Array.from({ length: config.habits.length + 1 }, (_, i) => (
                  <View key={i} style={{ height: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', paddingRight: 4 }}>
                    <Text style={{ fontSize: 5, opacity: 0.6 }}>{config.habits.length - i}</Text>
                  </View>
                ))}
              </View>
              {Array.from({ length: daysInMonth }, (_, i) => (
                <View key={i} style={{ flex: 1, borderRightWidth: 0.5, borderRightColor: theme.border }}>
                  {Array.from({ length: config.habits.length + 1 }, (_, j) => (
                    <View key={j} style={{ height: 8, alignItems: 'center', justifyContent: 'center' }}>
                      <Svg width={4} height={4}>
                        <SvgCircle cx={2} cy={2} r={1.5} fill={theme.text} opacity={0.5} />
                      </Svg>
                    </View>
                  ))}
                </View>
              ))}
              <View style={{ width: 20, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 4 }}>
                <Text style={{ fontSize: 5, opacity: 0.5 }}>Peak</Text>
              </View>
            </View>
          )}
          
          {config.showGraph && (
            <View style={{ alignItems: 'center', marginTop: 6, marginBottom: 4 }}>
              <Text style={{ fontSize: 6, opacity: 0.5 }}>Daily Progress Graph</Text>
            </View>
          )}
        </View>
        
        <View style={styles.footer}>
          <View style={styles.legend}>
            <Text style={styles.legendText}>Legend:</Text>
            <Svg width={8} height={8}><Rect x={0} y={0} width={8} height={8} fill={theme.accent} rx={1} /></Svg>
            <Text style={styles.legendText}>Done</Text>
            <Svg width={8} height={8}><Rect x={0} y={0} width={8} height={8} stroke={theme.border} strokeWidth={1} fill="none" rx={1} /></Svg>
            <Text style={styles.legendText}>Not Done</Text>
          </View>
        </View>
        
        {/* Mini Calendar for Next Month */}
        {config.showMiniCalendar && (
          <View style={{ position: 'absolute', top: 50, right: 30, width: 70, borderWidth: 0.5, borderColor: theme.border, borderRadius: 3 }}>
            <View style={{ backgroundColor: theme.accent, padding: 2 }}>
              <Text style={{ fontSize: 5, fontWeight: 'bold', color: theme.bg, textAlign: 'center' }}>{MONTHS[(config.month + 1) % 12]}</Text>
            </View>
            <View style={{ flexDirection: 'row', backgroundColor: theme.light }}>
              {DAYS.map((d, i) => <View key={i} style={{ flex: 1 }}><Text style={{ fontSize: 3, textAlign: 'center' }}>{d}</Text></View>)}
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', padding: 1 }}>
              {Array.from({ length: new Date(config.year, (config.month + 1) % 12, 1).getDay() }, (_, i) => <View key={`e${i}`} style={{ width: '14.28%' }} />)}
              {Array.from({ length: getDaysInMonth((config.month + 1) % 12, config.year) }, (_, i) => (
                <View key={i} style={{ width: '14.28%', alignItems: 'center', padding: 0.5 }}>
                  <Text style={{ fontSize: 3 }}>{i + 1}</Text>
                </View>
              ))}
            </View>
          </View>
        )}
        
        {config.showNotes && (
          <View style={styles.notes}>
            <Text style={styles.notesTitle}>Notes</Text>
            <View style={styles.notesLine} />
          </View>
        )}
        
        {/* Reflection Section */}
        {config.showReflection && (
          <View style={{ marginTop: 8, padding: 8, backgroundColor: theme.light, borderWidth: 1, borderColor: theme.border, borderRadius: 4 }}>
            <Text style={{ fontSize: 8, fontWeight: 'bold', marginBottom: 6, color: theme.accent }}>Monthly Reflection</Text>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 6, marginBottom: 2 }}>What went well?</Text>
                <View style={{ height: 10, borderBottomWidth: 1, borderBottomColor: theme.border }} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 6, marginBottom: 2 }}>What to improve?</Text>
                <View style={{ height: 10, borderBottomWidth: 1, borderBottomColor: theme.border }} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 6, marginBottom: 2 }}>Next month focus?</Text>
                <View style={{ height: 10, borderBottomWidth: 1, borderBottomColor: theme.border }} />
              </View>
            </View>
          </View>
        )}
        
        <View style={{ marginTop: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
          <Svg width={10} height={10} viewBox="0 0 24 24">
            <Rect x={3} y={5} width={18} height={14} rx={2} stroke={theme.accent} strokeWidth={2} fill="none" />
            <Line x1={9} y1={12} x2={11} y2={14} stroke={theme.accent} strokeWidth={2} />
            <Line x1={11} y1={14} x2={15} y2={10} stroke={theme.accent} strokeWidth={2} />
          </Svg>
          <Text style={{ fontSize: 7, color: theme.text, opacity: 0.4 }}>dailyhabitos.online</Text>
        </View>
      </Page>
    </Document>
  )
}

const YearlyPDF = ({ config }: { config: TrackerConfig }) => {
  const theme = THEMES[config.theme]
  const styles = createPDFStyles(theme)
  const habit = config.habits[config.selectedHabitIndex] || config.habits[0]
  const isMinimal = config.theme === 'minimal'
  
  // Grid cell based on style
  const GridCell = ({ day }: { day: number }) => {
    if (config.gridStyle === 'circle') {
      return (
        <View style={{ width: 12, height: 12, alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={12} height={12}><SvgCircle cx={6} cy={6} r={5} stroke={theme.border} strokeWidth={0.5} fill="none" /></Svg>
          <Text style={{ fontSize: 4, position: 'absolute' }}>{day}</Text>
        </View>
      )
    }
    if (config.gridStyle === 'dot') {
      return (
        <View style={{ width: 12, height: 12, alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={12} height={12}><SvgCircle cx={6} cy={6} r={2} fill={theme.border} /></Svg>
          <Text style={{ fontSize: 4, position: 'absolute', marginTop: -8 }}>{day}</Text>
        </View>
      )
    }
    return (
      <View style={{ width: 12, height: 12, borderWidth: 0.5, borderColor: theme.border, borderRadius: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: 5 }}>{day}</Text>
      </View>
    )
  }
  
  return (
    <Document>
      <Page size="A4" orientation="portrait" style={styles.page}>
        <Text style={[styles.title, { fontSize: 28 }]}>{config.customTitle || config.year}</Text>
        <Text style={[styles.subtitle, { marginBottom: 12 }]}>{habit?.name || 'Yearly Habit Tracker'}</Text>
        
        {/* Instagram ID - Top Right */}
        {config.instagramId && (
          <View style={{ position: 'absolute', top: 30, right: 30 }}>
            <Text style={{ fontSize: 7, color: theme.accent, opacity: 0.7 }}>@{config.instagramId.replace('@', '')}</Text>
          </View>
        )}
        
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {MONTHS.map((monthName, monthIdx) => {
            const days = getDaysInMonth(monthIdx, config.year)
            const firstDay = new Date(config.year, monthIdx, 1).getDay()
            return (
              <View key={monthName} style={{ width: '31%', borderWidth: 0.5, borderColor: theme.border, borderRadius: 4, marginBottom: 8 }}>
                <View style={{ backgroundColor: isMinimal ? theme.light : theme.accent, padding: 4 }}>
                  <Text style={{ fontSize: 9, fontWeight: 'bold', color: isMinimal ? theme.text : theme.bg, textAlign: 'center' }}>{monthName}</Text>
                </View>
                <View style={{ flexDirection: 'row', backgroundColor: theme.light }}>
                  {DAYS.map((d, i) => (
                    <View key={i} style={{ flex: 1, padding: 2 }}>
                      <Text style={{ fontSize: 5, textAlign: 'center', color: i === 0 || i === 6 ? theme.accent : theme.text, opacity: 0.6 }}>{d}</Text>
                    </View>
                  ))}
                </View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', padding: 2 }}>
                  {Array.from({ length: firstDay }, (_, i) => <View key={`e${i}`} style={{ width: '14.28%', aspectRatio: 1 }} />)}
                  {Array.from({ length: days }, (_, i) => {
                    const d = new Date(config.year, monthIdx, i + 1)
                    const isWknd = d.getDay() === 0 || d.getDay() === 6
                    return (
                      <View key={i} style={{ width: '14.28%', aspectRatio: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: isWknd && config.showWeekends ? theme.light : 'transparent' }}>
                        <GridCell day={i + 1} />
                      </View>
                    )
                  })}
                </View>
              </View>
            )
          })}
        </View>
        
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 12, marginTop: 8 }}>
          <View style={[styles.legend, { padding: '4 10' }]}><Text style={{ fontSize: 8 }}>Total: ____ / 365</Text></View>
          <View style={[styles.legend, { padding: '4 10' }]}><Text style={{ fontSize: 8 }}>Best Streak: ____</Text></View>
          <View style={[styles.legend, { padding: '4 10' }]}><Text style={{ fontSize: 8 }}>Rate: ____%</Text></View>
        </View>
        
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 10, marginTop: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Svg width={10} height={10}><Rect x={0} y={0} width={10} height={10} stroke={theme.border} strokeWidth={1} fill="none" rx={1} /></Svg>
            <Text style={{ fontSize: 7 }}>Not Done</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Svg width={10} height={10}><Rect x={0} y={0} width={10} height={10} fill={theme.accent} rx={1} /></Svg>
            <Text style={{ fontSize: 7 }}>Done</Text>
          </View>
        </View>
        
        <View style={{ marginTop: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
          <Svg width={10} height={10} viewBox="0 0 24 24">
            <Rect x={3} y={5} width={18} height={14} rx={2} stroke={theme.accent} strokeWidth={2} fill="none" />
            <Line x1={9} y1={12} x2={11} y2={14} stroke={theme.accent} strokeWidth={2} />
            <Line x1={11} y1={14} x2={15} y2={10} stroke={theme.accent} strokeWidth={2} />
          </Svg>
          <Text style={{ fontSize: 7, color: theme.text, opacity: 0.4 }}>dailyhabitos.online</Text>
        </View>
      </Page>
    </Document>
  )
}

export const makePdf = (config: TrackerConfig) => pdf(config.template === 'monthly' ? <MonthlyPDF config={config} /> : <YearlyPDF config={config} />).toBlob()
