"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "@/components/ui/resizable"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CodeViewer } from "@/components/code-viewer"
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  XCircle,
  Sparkles,
  Save,
  ChevronLeft,
  User
} from "lucide-react"
import Link from "next/link"
import { Submission, RubricItem } from "@/lib/types"
import { submissionsAPI, gradingAPI } from "@/lib/api"
import { cn } from "@/lib/utils"
import { useToast } from "@/hooks/use-toast"

export default function GradingPage() {
  const params = useParams()
  const router = useRouter()
  const submissionId = params.id as string
  const { toast } = useToast()

  const [submission, setSubmission] = useState<Submission | null>(null)
  const [allSubmissions, setAllSubmissions] = useState<Submission[]>([])
  const [currentFileIndex, setCurrentFileIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [grading, setGrading] = useState(false)
  const [saving, setSaving] = useState(false)

  // Rubric scoring state
  const [rubricScores, setRubricScores] = useState<Record<string, number>>({})
  const [taComments, setTaComments] = useState("")

  useEffect(() => {
    loadSubmission(true)
  }, [submissionId])

  const loadSubmission = async (initialLoad = false) => {
    try {
      if (initialLoad) {
        setLoading(true)
      }
      const data = await submissionsAPI.getById(submissionId)
      setSubmission(data)

      // Load all submissions for this assignment for navigation
      if (data.assignmentId) {
        const allSubs = await submissionsAPI.getByAssignment(data.assignmentId)
        setAllSubmissions(allSubs)
      }

      // Initialize rubric scores from existing grade or defaults
      if (data.grade?.rubricScores) {
        const scores: Record<string, number> = {}
        console.log('Loading rubric scores from grade:', data.grade.rubricScores)
        data.grade.rubricScores.forEach((score: any) => {
          scores[score.rubricItemId] = score.pointsEarned
          console.log(`Setting score for ${score.rubricItemId}: ${score.pointsEarned}`)
        })
        console.log('Final scores object:', scores)
        setRubricScores(scores)
        setTaComments(data.grade.taComments || "")
      } else if (data.assignment?.rubric?.criteria) {
        console.log('No grade found, initializing with zeros')
        const scores: Record<string, number> = {}
        data.assignment.rubric.criteria.forEach(item => {
          scores[item.id] = 0
        })
        setRubricScores(scores)
      }
    } catch (err) {
      console.error('Error loading submission:', err)
    } finally {
      if (initialLoad) {
        setLoading(false)
      }
    }
  }

  const handleAutoGrade = async () => {
    setGrading(true)
    try {
      const result = await gradingAPI.autoGrade(submissionId)

      toast({
        title: "Success",
        description: result.message || "Submission graded successfully",
      })

      // Reload submission to get updated grade (without showing loading screen)
      await loadSubmission(false)
    } catch (err) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : 'Failed to grade submission',
        variant: "destructive",
      })
    } finally {
      setGrading(false)
    }
  }

  const handleSaveGrade = async () => {
    setSaving(true)
    try {
      const result = await gradingAPI.saveManualGrade(submissionId, {
        rubricScores,
        taComments,
      })

      toast({
        title: "Success",
        description: result.message || "Grade saved successfully",
      })

      // Reload submission to get updated grade (without showing loading screen)
      await loadSubmission(false)
    } catch (err) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : 'Failed to save grade',
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const navigateToSubmission = (targetId: string) => {
    router.push(`/grading/${targetId}`)
  }

  const getCurrentIndex = () => {
    return allSubmissions.findIndex(s => s.id === submissionId)
  }

  const getPreviousSubmission = () => {
    const currentIdx = getCurrentIndex()
    if (currentIdx > 0) {
      return allSubmissions[currentIdx - 1]
    }
    return null
  }

  const getNextSubmission = () => {
    const currentIdx = getCurrentIndex()
    if (currentIdx < allSubmissions.length - 1) {
      return allSubmissions[currentIdx + 1]
    }
    return null
  }

  const calculateTotalScore = () => {
    return Object.values(rubricScores).reduce((sum, score) => sum + score, 0)
  }

  const getMaxScore = () => {
    if (!submission?.assignment?.rubric?.criteria) return 0
    return submission.assignment.rubric.criteria.reduce((sum, item) => sum + item.maxPoints, 0)
  }

  if (loading || !submission) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-muted-foreground">Loading submission...</div>
      </div>
    )
  }

  const currentFile = submission.files?.[currentFileIndex]

  return (
    <div className="flex h-screen flex-col">
      {/* Header */}
      <div className="border-b bg-background px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href={`/assignments/${submission.assignmentId}`}>
              <Button variant="ghost" size="sm">
                <ChevronLeft className="mr-1 h-4 w-4" />
                Back
              </Button>
            </Link>
            <div>
              <h1 className="text-lg font-semibold">
                {submission.assignment?.title}
              </h1>
              <p className="text-sm text-muted-foreground">
                Grading: {submission.student?.name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const prev = getPreviousSubmission()
                if (prev) navigateToSubmission(prev.id)
              }}
              disabled={!getPreviousSubmission()}
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm text-muted-foreground">
              {getCurrentIndex() + 1} / {allSubmissions.length}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const next = getNextSubmission()
                if (next) navigateToSubmission(next.id)
              }}
              disabled={!getNextSubmission()}
            >
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <ResizablePanelGroup direction="horizontal" className="flex-1">
        {/* Left Panel: Student List */}
        <ResizablePanel defaultSize={20} minSize={15} maxSize={30}>
          <div className="h-full overflow-auto border-r bg-secondary/10">
            <div className="p-4">
              <h3 className="mb-3 font-semibold">Students</h3>
              <div className="space-y-1">
                {allSubmissions.map((sub) => (
                  <button
                    key={sub.id}
                    onClick={() => navigateToSubmission(sub.id)}
                    className={cn(
                      "w-full rounded-lg px-3 py-2 text-left text-sm transition-colors",
                      sub.id === submissionId
                        ? "bg-primary text-primary-foreground"
                        : "hover:bg-secondary"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4" />
                        <span className="font-medium">{sub.student?.name}</span>
                      </div>
                      {sub.status === 'completed' && (
                        <CheckCircle className="h-4 w-4 text-green-500" />
                      )}
                    </div>
                    {sub.grade && (
                      <div className="mt-1 text-xs opacity-80">
                        {sub.grade.totalScore.toFixed(1)}/{sub.grade.maxScore}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </ResizablePanel>

        <ResizableHandle />

        {/* Center Panel: Code Viewer */}
        <ResizablePanel defaultSize={50} minSize={30}>
          <div className="flex h-full flex-col">
            {/* File Tabs */}
            {submission.files && submission.files.length > 1 && (
              <div className="border-b bg-muted/30 px-2">
                <div className="flex gap-1 overflow-x-auto">
                  {submission.files.map((file, idx) => (
                    <button
                      key={file.id}
                      onClick={() => setCurrentFileIndex(idx)}
                      className={cn(
                        "px-3 py-2 text-sm font-medium transition-colors",
                        idx === currentFileIndex
                          ? "border-b-2 border-primary"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {file.filename}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Code Editor */}
            <div className="flex-1 p-4">
              {currentFile ? (
                <CodeViewer
                  filename={currentFile.filename}
                  code={currentFile.content}
                  language={currentFile.language}
                  readOnly={true}
                />
              ) : (
                <Card className="flex h-full items-center justify-center">
                  <CardContent>
                    <p className="text-muted-foreground">No files uploaded</p>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </ResizablePanel>

        <ResizableHandle />

        {/* Right Panel: Rubric & Grading */}
        <ResizablePanel defaultSize={30} minSize={25} maxSize={40}>
          <div className="h-full overflow-auto p-4">
            <div className="space-y-4">
              {/* Auto Grade Button */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">AI Grading</CardTitle>
                  <CardDescription>Let AI analyze and grade this submission</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button
                    onClick={handleAutoGrade}
                    disabled={grading}
                    className="w-full"
                  >
                    <Sparkles className="mr-2 h-4 w-4" />
                    {grading ? 'Grading...' : 'Auto Grade with AI'}
                  </Button>
                </CardContent>
              </Card>

              {/* Score Summary */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Score</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-center">
                    <div className="text-3xl font-bold">
                      {calculateTotalScore().toFixed(1)} / {getMaxScore()}
                    </div>
                    <div className="mt-1 text-sm text-muted-foreground">
                      {((calculateTotalScore() / getMaxScore()) * 100).toFixed(1)}%
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Rubric Scoring */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Rubric</CardTitle>
                  <CardDescription>Adjust scores for each criterion</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {submission.assignment?.rubric?.criteria.map((item) => {
                    const aiScore = submission.grade?.rubricScores?.find(
                      (s: any) => s.rubricItemId === item.id
                    )
                    return (
                      <div key={item.id} className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-sm font-medium">{item.category}</Label>
                          <Badge variant="outline">{item.maxPoints} pts</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">{item.description}</p>
                        <Input
                          type="number"
                          min={0}
                          max={item.maxPoints}
                          value={rubricScores[item.id] || 0}
                          onChange={(e) => setRubricScores({
                            ...rubricScores,
                            [item.id]: parseFloat(e.target.value) || 0
                          })}
                          className="w-24"
                        />
                        {aiScore?.aiReasoning && (
                          <div className="rounded-md bg-muted/50 p-2 mt-2">
                            <p className="text-xs text-muted-foreground">
                              <span className="font-medium">AI Reasoning: </span>
                              {aiScore.aiReasoning}
                            </p>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </CardContent>
              </Card>

              {/* TA Comments */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Comments</CardTitle>
                  <CardDescription>Add feedback for the student</CardDescription>
                </CardHeader>
                <CardContent>
                  <Textarea
                    value={taComments}
                    onChange={(e) => setTaComments(e.target.value)}
                    placeholder="Write feedback for the student..."
                    className="min-h-[120px]"
                  />
                </CardContent>
              </Card>

              {/* AI Feedback */}
              {submission.grade?.aiComments && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">AI Feedback</CardTitle>
                    <CardDescription>Analysis from AI grading</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <p className="text-sm font-medium mb-1">Comments:</p>
                      <p className="text-sm text-muted-foreground">{submission.grade.aiComments}</p>
                    </div>
                    {submission.grade.aiSuggestions && (
                      <div>
                        <p className="text-sm font-medium mb-1">Suggestions:</p>
                        <p className="text-sm text-muted-foreground">{submission.grade.aiSuggestions}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Test Results */}
              {submission.grade?.testResults && submission.grade.testResults.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Test Results</CardTitle>
                    <CardDescription>
                      {submission.grade.testResults.filter((t: any) => t.passed).length} / {submission.grade.testResults.length} passed
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {submission.grade.testResults.map((test: any, idx: number) => (
                        <div
                          key={idx}
                          className="flex items-start gap-2 rounded-lg border p-2"
                        >
                          {test.passed ? (
                            <CheckCircle className="h-4 w-4 text-green-500 mt-0.5" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-500 mt-0.5" />
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-sm font-medium truncate">{test.testCaseName}</p>
                              <Badge variant={test.passed ? "default" : "destructive"} className="shrink-0">
                                {test.passed ? "Passed" : "Failed"}
                              </Badge>
                            </div>
                            {test.executionTime && (
                              <p className="text-xs text-muted-foreground mt-0.5">
                                {test.executionTime.toFixed(2)}ms
                              </p>
                            )}
                            {test.error && (
                              <p className="text-xs text-red-500 mt-1">{test.error}</p>
                            )}
                            {!test.passed && test.actualOutput && (
                              <p className="text-xs text-muted-foreground mt-1">
                                Output: {test.actualOutput}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Save Button */}
              <Button onClick={handleSaveGrade} disabled={saving} className="w-full">
                <Save className="mr-2 h-4 w-4" />
                {saving ? 'Saving...' : 'Save Grade'}
              </Button>
            </div>
          </div>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  )
}
