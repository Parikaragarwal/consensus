import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getSurvey } from '../api/surveys'
import { castVote } from '../api/polls'
import { useToast } from '../components/ui/ToastContext'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { OptionCard } from '../components/polls/OptionCard'
import { ArrowLeft, ArrowRight, Award } from 'lucide-react'
import type { Survey, Poll } from '../types'

export default function SurveyView() {
  const { id } = useParams<{ id: string }>()
  const { toast } = useToast()

  const [survey, setSurvey] = useState<Survey | null>(null)
  const [loading, setLoading] = useState(true)
  const [currentStep, setCurrentStep] = useState(0)
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, string[]>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isCompleted, setIsCompleted] = useState(false)

  useEffect(() => {
    if (!id) return
    let isMounted = true
    getSurvey(id)
      .then(s => {
        if (!isMounted) return
        setSurvey(s)
      })
      .catch(err => {
        if (!isMounted) return
        toast(err.message || 'Failed to load survey', 'error')
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })
    return () => {
      isMounted = false
    }
  }, [id, toast])

  const handleSelectOption = (poll: Poll, optionId: string) => {
    const current = selectedAnswers[currentStep] || []
    if (poll.allow_multiple) {
      const next = current.includes(optionId)
        ? current.filter(o => o !== optionId)
        : [...current, optionId]
      setSelectedAnswers({ ...selectedAnswers, [currentStep]: next })
    } else {
      setSelectedAnswers({ ...selectedAnswers, [currentStep]: [optionId] })
    }
  }

  const handleNextStep = async () => {
    if (!survey) return
    const poll = survey.polls[currentStep]
    const chosen = selectedAnswers[currentStep] || []

    if (chosen.length === 0) {
      toast('Please select an option to continue.', 'info')
      return
    }

    setIsSubmitting(true)
    try {
      await castVote(poll.id, chosen)

      if (currentStep < survey.polls.length - 1) {
        setCurrentStep(prev => prev + 1)
      } else {
        setIsCompleted(true)
        toast('Survey completed! Your responses are recorded.', 'success')
      }
    } catch (err: any) {
      toast(err.message || 'Failed to submit response', 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!survey || survey.polls.length === 0) {
    return (
      <div className="max-w-md mx-auto pt-32 px-4 text-center">
        <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
          Survey Not Found
        </h2>
        <Link to="/" className="inline-block mt-6">
          <Button variant="secondary" size="sm">
            Back to Home
          </Button>
        </Link>
      </div>
    )
  }

  const totalQuestions = survey.polls.length
  const currentPoll = survey.polls[currentStep]
  const currentSelection = selectedAnswers[currentStep] || []

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-20 flex flex-col gap-8">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs font-medium hover:opacity-80 transition-opacity"
        style={{ color: 'var(--text-secondary)' }}
      >
        <ArrowLeft size={14} />
        Consensus Home
      </Link>

      {/* Survey Title & Header */}
      <div>
        <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--accent-text, var(--accent-primary))' }}>
          Multi-Question Survey
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold mt-1" style={{ color: 'var(--text-primary)' }}>
          {survey.title}
        </h1>
        {survey.description && (
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            {survey.description}
          </p>
        )}
      </div>

      {/* Puzzle-Piece Progress Strip */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
          <span>
            Question {currentStep + 1} of {totalQuestions}
          </span>
          <span>{Math.round(((currentStep + (isCompleted ? 1 : 0)) / totalQuestions) * 100)}% Complete</span>
        </div>

        {/* Puzzle strip with interlocking pieces */}
        <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${totalQuestions}, 1fr)` }}>
          {survey.polls.map((_, i) => {
            const isDone = i < currentStep || isCompleted
            const isCurrent = i === currentStep && !isCompleted

            return (
              <div
                key={i}
                className="h-2.5 rounded-full transition-all duration-300"
                style={{
                  background: isDone
                    ? 'var(--accent-primary)'
                    : isCurrent
                    ? 'var(--accent-gold)'
                    : 'var(--border-hairline)',
                  boxShadow: isCurrent ? '0 0 8px rgba(212, 154, 42, 0.4)' : 'none',
                }}
              />
            )
          })}
        </div>
      </div>

      {!isCompleted ? (
        <Card notched className="p-6 sm:p-8 flex flex-col gap-6">
          <div className="flex items-center gap-2">
            <span
              className="text-xs font-bold px-2.5 py-1 rounded-md"
              style={{ background: 'var(--accent-soft)', color: 'var(--accent-primary)' }}
            >
              Step {currentStep + 1}
            </span>
            <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {currentPoll.allow_multiple ? 'Multiple Choice' : 'Single Choice'}
            </span>
          </div>

          <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
            {currentPoll.title}
          </h2>

          <div className="flex flex-col gap-3">
            {(currentPoll.options || []).map(option => {
              const count = (currentPoll.tallies && currentPoll.tallies[option.id]) ?? option.vote_count ?? 0
              const total = currentPoll.total_votes ?? 0
              const pct = total > 0 ? (count / total) * 100 : 0
              const isSelected = currentSelection.includes(option.id)

              return (
                <OptionCard
                  key={option.id}
                  option={option}
                  isSelected={isSelected}
                  onSelect={() => handleSelectOption(currentPoll, option.id)}
                  percentage={pct}
                  voteCount={count}
                  totalVotes={total}
                  isMultiple={currentPoll.allow_multiple}
                />
              )
            })}
          </div>

          <div className="flex items-center justify-between pt-4 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
            <button
              type="button"
              disabled={currentStep === 0}
              onClick={() => setCurrentStep(s => Math.max(0, s - 1))}
              className="text-xs font-medium hover:underline disabled:opacity-30"
              style={{ color: 'var(--text-secondary)' }}
            >
              Previous Question
            </button>

            <Button
              size="md"
              onClick={handleNextStep}
              isLoading={isSubmitting}
              disabled={currentSelection.length === 0}
              className="gap-2"
            >
              <span>{currentStep === totalQuestions - 1 ? 'Complete Survey' : 'Next Question'}</span>
              <ArrowRight size={14} />
            </Button>
          </div>
        </Card>
      ) : (
        /* Completion Synthesis Card */
        <Card notched elevated className="p-8 text-center flex flex-col items-center gap-6">
          <div
            className="w-16 h-16 rounded-full flex items-center justify-center shadow-lg"
            style={{ background: 'rgba(30, 142, 110, 0.15)', color: 'var(--status-live)' }}
          >
            <Award size={32} />
          </div>

          <div className="flex flex-col gap-2">
            <h2 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
              Thank You! Survey Completed
            </h2>
            <p className="text-xs max-w-md mx-auto" style={{ color: 'var(--text-secondary)' }}>
              Your responses have been atomically synchronized with the survey tallies.
            </p>
          </div>

          <Link to="/">
            <Button size="md">Return to Explore</Button>
          </Link>
        </Card>
      )}
    </div>
  )
}
