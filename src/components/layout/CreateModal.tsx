import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/ui/modal'
import { MONEY_CATEGORIES } from '@/lib/validation'
import { useSanctuary } from '@/store/SanctuaryContext'
import type { HabitIcon, LifeCategory } from '@/types'

type CreateTab = 'habit' | 'goal' | 'journal' | 'book' | 'finance'

const tabs: { id: CreateTab; label: string }[] = [
  { id: 'habit', label: 'Habit' },
  { id: 'goal', label: 'Goal' },
  { id: 'journal', label: 'Journal' },
  { id: 'book', label: 'Book' },
  { id: 'finance', label: 'Finance' },
]

const categories: LifeCategory[] = ['Body', 'Mind', 'Relationships', 'Growth', 'Finance']
const habitIcons: { id: HabitIcon; label: string }[] = [
  { id: 'sun', label: 'Sun' },
  { id: 'droplets', label: 'Water' },
  { id: 'dumbbell', label: 'Workout' },
  { id: 'flower-2', label: 'Calm' },
  { id: 'book-open', label: 'Read' },
  { id: 'sparkles', label: 'Care' },
  { id: 'footprints', label: 'Walk' },
  { id: 'heart', label: 'Heart' },
  { id: 'pen-tool', label: 'Write' },
  { id: 'music', label: 'Music' },
  { id: 'piggy-bank', label: 'Save' },
  { id: 'phone', label: 'Call' },
]
const coverSwatches = ['#9caf88', '#eda276', '#b8a9d9', '#edadb8', '#d9c7b8', '#8a6a4e']

const inputClass =
  'mt-1 w-full rounded-2xl border border-cream-300 bg-cream-100/70 px-3.5 py-2.5 text-sm text-brown-700 placeholder:text-brown-400/70'

interface CreateModalProps {
  open: boolean
  onClose: () => void
}

export function CreateModal({ open, onClose }: CreateModalProps) {
  const { actions, state } = useSanctuary()
  const [tab, setTab] = useState<CreateTab>('habit')

  // Habit fields
  const [habitLabel, setHabitLabel] = useState('')
  const [habitCategory, setHabitCategory] = useState<LifeCategory>('Body')
  const [habitIcon, setHabitIcon] = useState<HabitIcon>('sun')

  // Goal fields
  const [goalTitle, setGoalTitle] = useState('')
  const [goalCategory, setGoalCategory] = useState<LifeCategory>('Growth')
  const [goalDate, setGoalDate] = useState('')

  // Journal fields
  const [journalTitle, setJournalTitle] = useState('')
  const [journalContent, setJournalContent] = useState('')
  const [gratitudeLine, setGratitudeLine] = useState('')

  // Book fields
  const [bookTitle, setBookTitle] = useState('')
  const [bookAuthor, setBookAuthor] = useState('')
  const [bookPages, setBookPages] = useState('250')
  const [bookColor, setBookColor] = useState(coverSwatches[0] ?? '#9caf88')

  // Finance fields
  const [finLabel, setFinLabel] = useState('')
  const [finAmount, setFinAmount] = useState('')
  const [finKind, setFinKind] = useState<'saving' | 'expense'>('saving')
  const [finCategory, setFinCategory] = useState('Travel')

  function handleSubmit(e: FormEvent) {
    e.preventDefault()

    if (tab === 'habit') {
      if (!habitLabel.trim()) return
      actions.addHabit({ label: habitLabel, category: habitCategory, icon: habitIcon })
      setHabitLabel('')
    } else if (tab === 'goal') {
      if (!goalTitle.trim()) return
      actions.addGoal({ title: goalTitle, category: goalCategory, targetDate: goalDate })
      setGoalTitle('')
      setGoalDate('')
    } else if (tab === 'journal') {
      if (!journalContent.trim()) return
      actions.addJournalEntry({
        title: journalTitle,
        content: journalContent,
        mood: state.mood,
        gratitude: gratitudeLine
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      })
      setJournalTitle('')
      setJournalContent('')
      setGratitudeLine('')
    } else if (tab === 'book') {
      if (!bookTitle.trim()) return
      actions.addBook({
        title: bookTitle,
        author: bookAuthor,
        totalPages: Number(bookPages) || 200,
        coverColor: bookColor,
      })
      setBookTitle('')
      setBookAuthor('')
      setBookPages('250')
    } else if (tab === 'finance') {
      const amount = Number(finAmount)
      if (!finLabel.trim() || !Number.isFinite(amount) || amount <= 0) return
      actions.addFinanceEntry({
        label: finLabel,
        amount,
        kind: finKind,
        category: finCategory,
      })
      setFinLabel('')
      setFinAmount('')
    }

    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add to Sthir"
      subtitle="Capture a gentle rhythm, goal, or note."
    >
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Entry type">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={
              tab === t.id
                ? 'rounded-xl bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-medium text-[var(--accent-deep)] cursor-pointer'
                : 'rounded-xl bg-cream-200/70 px-3 py-1.5 text-xs text-brown-500 hover:bg-cream-200 cursor-pointer'
            }
          >
            {t.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        {tab === 'habit' ? (
          <>
            <label className="block text-xs font-medium text-brown-600">
              Habit name
              <input
                required
                value={habitLabel}
                onChange={(e) => setHabitLabel(e.target.value)}
                placeholder="Morning walk"
                maxLength={60}
                className={inputClass}
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs font-medium text-brown-600">
                Area
                <select
                  value={habitCategory}
                  onChange={(e) => setHabitCategory(e.target.value as LifeCategory)}
                  className={inputClass}
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-xs font-medium text-brown-600">
                Icon
                <select
                  value={habitIcon}
                  onChange={(e) => setHabitIcon(e.target.value as HabitIcon)}
                  className={inputClass}
                >
                  {habitIcons.map((ic) => (
                    <option key={ic.id} value={ic.id}>
                      {ic.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </>
        ) : null}

        {tab === 'goal' ? (
          <>
            <label className="block text-xs font-medium text-brown-600">
              Goal title
              <input
                required
                value={goalTitle}
                onChange={(e) => setGoalTitle(e.target.value)}
                placeholder="Learn watercolor painting"
                maxLength={120}
                className={inputClass}
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs font-medium text-brown-600">
                Category
                <select
                  value={goalCategory}
                  onChange={(e) => setGoalCategory(e.target.value as LifeCategory)}
                  className={inputClass}
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-xs font-medium text-brown-600">
                Target date
                <input
                  type="date"
                  value={goalDate}
                  onChange={(e) => setGoalDate(e.target.value)}
                  className={inputClass}
                />
              </label>
            </div>
          </>
        ) : null}

        {tab === 'journal' ? (
          <>
            <label className="block text-xs font-medium text-brown-600">
              Title
              <input
                value={journalTitle}
                onChange={(e) => setJournalTitle(e.target.value)}
                placeholder="A quiet note on today"
                maxLength={140}
                className={inputClass}
              />
            </label>
            <label className="block text-xs font-medium text-brown-600">
              Reflection
              <textarea
                required
                rows={4}
                value={journalContent}
                onChange={(e) => setJournalContent(e.target.value)}
                placeholder="Write whatever feels light or heavy today..."
                maxLength={10000}
                className={inputClass}
              />
            </label>
            <label className="block text-xs font-medium text-brown-600">
              Gratitude (comma-separated)
              <input
                value={gratitudeLine}
                onChange={(e) => setGratitudeLine(e.target.value)}
                placeholder="Warm tea, sunny walk, a kind message"
                className={inputClass}
              />
            </label>
          </>
        ) : null}

        {tab === 'book' ? (
          <>
            <label className="block text-xs font-medium text-brown-600">
              Book title
              <input
                required
                value={bookTitle}
                onChange={(e) => setBookTitle(e.target.value)}
                placeholder="Klara and the Sun"
                maxLength={120}
                className={inputClass}
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs font-medium text-brown-600">
                Author
                <input
                  value={bookAuthor}
                  onChange={(e) => setBookAuthor(e.target.value)}
                  placeholder="Kazuo Ishiguro"
                  maxLength={100}
                  className={inputClass}
                />
              </label>
              <label className="block text-xs font-medium text-brown-600">
                Total pages
                <input
                  type="number"
                  min={10}
                  max={5000}
                  value={bookPages}
                  onChange={(e) => setBookPages(e.target.value)}
                  className={inputClass}
                />
              </label>
            </div>
            <div>
              <p className="text-xs font-medium text-brown-600">Cover tone</p>
              <div className="mt-2 flex gap-2">
                {coverSwatches.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Choose cover color ${hex}`}
                    onClick={() => setBookColor(hex)}
                    className={`h-8 w-8 rounded-xl cursor-pointer transition-transform ${
                      bookColor === hex ? 'scale-110 ring-2 ring-brown-600 ring-offset-2' : ''
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>
          </>
        ) : null}

        {tab === 'finance' ? (
          <>
            <label className="block text-xs font-medium text-brown-600">
              Description
              <input
                required
                value={finLabel}
                onChange={(e) => setFinLabel(e.target.value)}
                placeholder="e.g. Emergency fund"
                maxLength={100}
                className={inputClass}
              />
            </label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="block text-xs font-medium text-brown-600">
                Type
                <select
                  value={finKind}
                  onChange={(e) => setFinKind(e.target.value as 'saving' | 'expense')}
                  className={inputClass}
                >
                  <option value="saving">Saving</option>
                  <option value="expense">Expense</option>
                </select>
              </label>
              <label className="block text-xs font-medium text-brown-600">
                Amount (₹)
                <input
                  required
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={finAmount}
                  onChange={(e) => setFinAmount(e.target.value)}
                  placeholder="500"
                  className={inputClass}
                />
              </label>
              <label className="block text-xs font-medium text-brown-600">
                Category
                <select
                  value={
                    MONEY_CATEGORIES.includes(finCategory as (typeof MONEY_CATEGORIES)[number])
                      ? finCategory
                      : 'Other'
                  }
                  onChange={(e) => setFinCategory(e.target.value)}
                  className={inputClass}
                >
                  {MONEY_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </>
        ) : null}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">Save entry</Button>
        </div>
      </form>
    </Modal>
  )
}
