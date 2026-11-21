import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Card } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { useToast } from '../components/ui/ToastContext'
import { createSurvey } from '../api/surveys'
import { Plus, Trash2, ArrowLeft, Layers } from 'lucide-react'

interface QuestionDraft {
  title: string
  options: string[]
}

export default function CreateSurvey() {
  const navigate = useNavigate()
  const { toast } = useToast()

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [questions, setQuestions] = useState<QuestionDraft[]>([
    { title: '', options: ['', ''] },
  ])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const handleAddQuestion = () => {
    if (questions.length >= 20) {
      toast('Maximum 20 questions in a survey.', 'error')
      return
    }
    setQuestions([...questions, { title: '', options: ['', ''] }])
  }

  const handleRemoveQuestion = (qIndex: number) => {
    if (questions.length <= 1) {
      toast('A survey requires at least 1 question.', 'error')
      return
    }
    setQuestions(questions.filter((_, i) => i !== qIndex))
  }

  const handleQuestionTitleChange = (qIndex: number, text: string) => {
    const updated = [...questions]
    updated[qIndex].title = text
    setQuestions(updated)
  }

  const handleOptionChange = (qIndex: number, optIndex: number, text: string) => {
    const updated = [...questions]
    updated[qIndex].options[optIndex] = text
    setQuestions(updated)
  }

  const handleAddOption = (qIndex: number) => {
    const updated = [...questions]
    if (updated[qIndex].options.length >= 10) return
    updated[qIndex].options.push('')
    setQuestions(updated)
  }

  const handleRemoveOption = (qIndex: number, optIndex: number) => {
    const updated = [...questions]
    if (updated[qIndex].options.length <= 2) return
    updated[qIndex].options = updated[qIndex].options.filter((_, i) => i !== optIndex)
    setQuestions(updated)
  }

  const validate = () => {
    const errs: Record<string, string> = {}
    if (!title.trim()) {
      errs.title = 'Survey title is required'
    }
    questions.forEach((q, i) => {
      if (!q.title.trim()) {
        errs[`q_${i}_title`] = 'Question title is required'
      }
      const validOpts = q.options.filter(o => o.trim().length > 0)
      if (validOpts.length < 2) {
        errs[`q_${i}_opts`] = 'At least 2 options required'
      }
    })
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return

    setIsSubmitting(true)
    try {
      const payload = {
        title: title.trim(),
        description: description.trim() || undefined,
        polls: questions.map(q => ({
          title: q.title.trim(),
          options: q.options.filter(o => o.trim().length > 0).map(o => ({ text: o.trim() })),
        })),
      }
      const survey = await createSurvey(payload)
      toast('Survey created successfully!', 'success')
      navigate(`/surveys/${survey.id}`)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to create survey'
      toast(message, 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-20">
      <button
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-xs font-medium mb-6 hover:opacity-80 transition-opacity"
        style={{ color: 'var(--text-secondary)' }}
      >
        <ArrowLeft size={14} />
        Back
      </button>

      <Card notched className="p-6 sm:p-8 flex flex-col gap-8">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--accent-text, var(--accent-primary))' }}>
            Sequential Survey Builder
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-1" style={{ color: 'var(--text-primary)' }}>
            Build Multi-Question Survey
          </h1>
          <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Assemble sequential polls into an interlocking puzzle flow with aggregate result synthesis.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-8">
          <div className="flex flex-col gap-4">
            <Input
              autoFocus
              label="Survey Title *"
              placeholder="e.g. 2026 Developer Tooling & Productivity Survey"
              value={title}
              onChange={e => setTitle(e.target.value)}
              error={errors.title}
            />

            <div className="flex flex-col gap-1.5">
              <label
                className="text-xs font-semibold tracking-wide uppercase"
                style={{ color: 'var(--text-secondary)' }}
              >
                Description (Optional)
              </label>
              <textarea
                rows={2}
                placeholder="Give respondents context before they begin..."
                value={description}
                onChange={e => setDescription(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg outline-none border focus:ring-2 focus:ring-amber-500/20"
                style={{
                  background: 'var(--surface-elevated)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>
          </div>

          {/* Questions array */}
          <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between border-b pb-2" style={{ borderColor: 'var(--border-hairline)' }}>
              <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                Questions ({questions.length})
              </span>
              <Button type="button" variant="secondary" size="sm" onClick={handleAddQuestion}>
                <Plus size={14} />
                Add Question
              </Button>
            </div>

            {questions.map((q, qIndex) => (
              <div
                key={qIndex}
                className="p-5 rounded-xl border flex flex-col gap-4 relative"
                style={{
                  background: 'var(--surface-elevated)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold flex items-center gap-1.5" style={{ color: 'var(--accent-text, var(--accent-primary))' }}>
                    <Layers size={13} />
                    Question {qIndex + 1}
                  </span>
                  {questions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveQuestion(qIndex)}
                      className="text-red-500 hover:text-red-600 text-xs flex items-center gap-1"
                    >
                      <Trash2 size={13} />
                      Remove
                    </button>
                  )}
                </div>

                <Input
                  placeholder="e.g. What is your primary frontend framework?"
                  value={q.title}
                  onChange={e => handleQuestionTitleChange(qIndex, e.target.value)}
                  error={errors[`q_${qIndex}_title`]}
                />

                <div className="flex flex-col gap-2 pt-2">
                  <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                    Options
                  </span>
                  {errors[`q_${qIndex}_opts`] && (
                    <span className="text-xs text-red-500">{errors[`q_${qIndex}_opts`]}</span>
                  )}
                  {q.options.map((opt, optIndex) => (
                    <div key={optIndex} className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder={`Option ${optIndex + 1}`}
                        value={opt}
                        onChange={e => handleOptionChange(qIndex, optIndex, e.target.value)}
                        className="flex-1 px-3 py-1.5 text-xs rounded-lg outline-none border focus:ring-2 focus:ring-amber-500/20"
                        style={{
                          background: 'var(--surface-card)',
                          borderColor: 'var(--border-hairline)',
                          color: 'var(--text-primary)',
                        }}
                      />
                      {q.options.length > 2 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveOption(qIndex, optIndex)}
                          className="text-stone-400 hover:text-red-500 p-1"
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                  ))}

                  {q.options.length < 10 && (
                    <button
                      type="button"
                      onClick={() => handleAddOption(qIndex)}
                      className="text-xs font-semibold text-amber-500 hover:underline w-fit mt-1 flex items-center gap-1"
                    >
                      <Plus size={12} />
                      Add Choice
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
            <Button type="button" variant="ghost" onClick={() => navigate('/')}>
              Cancel
            </Button>
            <Button type="submit" size="lg" isLoading={isSubmitting}>
              Publish Survey
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
