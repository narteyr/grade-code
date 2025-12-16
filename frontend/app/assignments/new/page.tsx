"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Plus, Trash2, Save, Upload, Download } from "lucide-react"
import { assignmentsAPI, coursesAPI } from "@/lib/api"
import { Course } from "@/lib/types"

interface RubricCriteria {
  category: string
  description: string
  maxPoints: number
  weight: number
}

interface TestCase {
  name: string
  input: string
  expectedOutput: string
  points: number
  timeout: number
}

export default function NewAssignmentPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [courses, setCourses] = useState<Course[]>([])

  // Basic info
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [courseId, setCourseId] = useState("")
  const [language, setLanguage] = useState("python")
  const [dueDate, setDueDate] = useState("")
  const [totalPoints, setTotalPoints] = useState(100)

  // Rubric
  const [rubricCriteria, setRubricCriteria] = useState<RubricCriteria[]>([
    {
      category: "Correctness",
      description: "Code produces correct output for all test cases",
      maxPoints: 50,
      weight: 1.0,
    },
    {
      category: "Code Style",
      description: "Code follows best practices and style guidelines",
      maxPoints: 25,
      weight: 1.0,
    },
    {
      category: "Efficiency",
      description: "Algorithm efficiency and performance",
      maxPoints: 25,
      weight: 1.0,
    },
  ])

  // Test cases
  const [testCases, setTestCases] = useState<TestCase[]>([
    {
      name: "Test 1: Basic input",
      input: "",
      expectedOutput: "",
      points: 10,
      timeout: 5000,
    },
  ])

  useEffect(() => {
    loadCourses()
  }, [])

  const loadCourses = async () => {
    try {
      const data = await coursesAPI.getAll()
      setCourses(data)
      if (data.length > 0) {
        setCourseId(data[0].id)
      }
    } catch (err) {
      console.error('Failed to load courses:', err)
    }
  }

  const addRubricCriteria = () => {
    setRubricCriteria([
      ...rubricCriteria,
      {
        category: "New Criteria",
        description: "",
        maxPoints: 10,
        weight: 1.0,
      },
    ])
  }

  const removeRubricCriteria = (index: number) => {
    setRubricCriteria(rubricCriteria.filter((_, i) => i !== index))
  }

  const updateRubricCriteria = (index: number, field: keyof RubricCriteria, value: string | number) => {
    const updated = [...rubricCriteria]
    updated[index] = { ...updated[index], [field]: value }
    setRubricCriteria(updated)
  }

  const handleRubricFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    try {
      const text = await file.text()
      const lines = text.split('\n').map(line => line.trim()).filter(line => line)

      // Skip header line if present
      const startIndex = lines[0].toLowerCase().includes('category') ? 1 : 0

      const parsedCriteria: RubricCriteria[] = []

      for (let i = startIndex; i < lines.length; i++) {
        const line = lines[i]
        const parts = line.split('|').map(p => p.trim())

        if (parts.length >= 3) {
          const category = parts[0]
          const points = parseInt(parts[1])
          const description = parts[2]

          if (category && !isNaN(points) && description) {
            parsedCriteria.push({
              category,
              description,
              maxPoints: points,
              weight: 1.0,
            })
          }
        }
      }

      if (parsedCriteria.length > 0) {
        setRubricCriteria(parsedCriteria)
        alert(`Successfully imported ${parsedCriteria.length} rubric criteria!`)
      } else {
        alert('No valid rubric criteria found in file. Please check the format.')
      }
    } catch (err) {
      console.error('Error parsing rubric file:', err)
      alert('Failed to parse rubric file. Please check the format.')
    }

    // Reset input
    e.target.value = ''
  }

  const downloadRubricTemplate = () => {
    const template = `Category | Points | Description
Correctness | 50 | Code produces correct output for all test cases
Code Style | 25 | Follows naming conventions and proper indentation
Efficiency | 25 | Uses appropriate data structures and algorithms
Late Penalty | -10 | Deduction for late submissions`

    const blob = new Blob([template], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'rubric-template.txt'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const addTestCase = () => {
    setTestCases([
      ...testCases,
      {
        name: `Test ${testCases.length + 1}`,
        input: "",
        expectedOutput: "",
        points: 10,
        timeout: 5000,
      },
    ])
  }

  const removeTestCase = (index: number) => {
    setTestCases(testCases.filter((_, i) => i !== index))
  }

  const updateTestCase = (index: number, field: keyof TestCase, value: string | number) => {
    const updated = [...testCases]
    updated[index] = { ...updated[index], [field]: value }
    setTestCases(updated)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      setLoading(true)

      await assignmentsAPI.create({
        title,
        description,
        courseId,
        language,
        dueDate,
        totalPoints,
        rubric: {
          criteria: rubricCriteria,
        },
        testCases,
      })

      router.push('/assignments')
    } catch (err) {
      console.error('Failed to create assignment:', err)
      alert(err instanceof Error ? err.message : 'Failed to create assignment')
    } finally {
      setLoading(false)
    }
  }

  return (
    <DashboardLayout>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">New Assignment</h1>
            <p className="text-muted-foreground">
              Create a new coding assignment with rubric and test cases
            </p>
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => router.back()}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              <Save className="mr-2 h-4 w-4" />
              {loading ? 'Creating...' : 'Create Assignment'}
            </Button>
          </div>
        </div>

        <Tabs defaultValue="basic" className="w-full">
          <TabsList>
            <TabsTrigger value="basic">Basic Info</TabsTrigger>
            <TabsTrigger value="rubric">Rubric</TabsTrigger>
            <TabsTrigger value="tests">Test Cases</TabsTrigger>
          </TabsList>

          <TabsContent value="basic" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Assignment Details</CardTitle>
                <CardDescription>Basic information about the assignment</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="title">Title *</Label>
                    <Input
                      id="title"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g., Fibonacci Calculator"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="course">Course *</Label>
                    <Select value={courseId} onValueChange={setCourseId} required>
                      <SelectTrigger>
                        <SelectValue placeholder="Select course" />
                      </SelectTrigger>
                      <SelectContent>
                        {courses.map((course) => (
                          <SelectItem key={course.id} value={course.id}>
                            {course.code} - {course.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="language">Language *</Label>
                    <Select value={language} onValueChange={setLanguage}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="python">Python</SelectItem>
                        <SelectItem value="java">Java</SelectItem>
                        <SelectItem value="javascript">JavaScript</SelectItem>
                        <SelectItem value="cpp">C++</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="dueDate">Due Date *</Label>
                    <Input
                      id="dueDate"
                      type="datetime-local"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="totalPoints">Total Points *</Label>
                    <Input
                      id="totalPoints"
                      type="number"
                      value={totalPoints}
                      onChange={(e) => setTotalPoints(parseInt(e.target.value))}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description *</Label>
                  <Textarea
                    id="description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="min-h-[120px]"
                    placeholder="Describe the assignment requirements..."
                    required
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="rubric" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Grading Rubric</CardTitle>
                    <CardDescription>Define criteria for AI-assisted grading</CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={downloadRubricTemplate}>
                      <Download className="mr-2 h-4 w-4" />
                      Template
                    </Button>
                    <Button type="button" variant="outline" size="sm" onClick={() => document.getElementById('rubric-file')?.click()}>
                      <Upload className="mr-2 h-4 w-4" />
                      Import Rubric
                    </Button>
                    <input
                      id="rubric-file"
                      type="file"
                      accept=".txt,.csv"
                      onChange={handleRubricFileUpload}
                      className="hidden"
                    />
                    <Button type="button" variant="outline" size="sm" onClick={addRubricCriteria}>
                      <Plus className="mr-2 h-4 w-4" />
                      Add Criteria
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {rubricCriteria.map((criteria, index) => (
                  <div key={index} className="border rounded-lg p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 grid gap-4 md:grid-cols-2">
                        <div className="space-y-2">
                          <Label>Category</Label>
                          <Input
                            value={criteria.category}
                            onChange={(e) => updateRubricCriteria(index, 'category', e.target.value)}
                            placeholder="e.g., Correctness"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Max Points</Label>
                          <Input
                            type="number"
                            value={criteria.maxPoints}
                            onChange={(e) => updateRubricCriteria(index, 'maxPoints', parseInt(e.target.value))}
                          />
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeRubricCriteria(index)}
                        disabled={rubricCriteria.length === 1}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="space-y-2">
                      <Label>Description</Label>
                      <Textarea
                        value={criteria.description}
                        onChange={(e) => updateRubricCriteria(index, 'description', e.target.value)}
                        className="min-h-[60px]"
                        placeholder="What should be evaluated?"
                      />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="tests" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Test Cases</CardTitle>
                    <CardDescription>Automated tests to validate student code</CardDescription>
                  </div>
                  <Button type="button" variant="outline" size="sm" onClick={addTestCase}>
                    <Plus className="mr-2 h-4 w-4" />
                    Add Test
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {testCases.map((test, index) => (
                  <div key={index} className="border rounded-lg p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 space-y-3">
                        <div className="grid gap-4 md:grid-cols-3">
                          <div className="space-y-2">
                            <Label>Test Name</Label>
                            <Input
                              value={test.name}
                              onChange={(e) => updateTestCase(index, 'name', e.target.value)}
                              placeholder="Test 1"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>Points</Label>
                            <Input
                              type="number"
                              value={test.points}
                              onChange={(e) => updateTestCase(index, 'points', parseInt(e.target.value))}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>Timeout (ms)</Label>
                            <Input
                              type="number"
                              value={test.timeout}
                              onChange={(e) => updateTestCase(index, 'timeout', parseInt(e.target.value))}
                            />
                          </div>
                        </div>
                        <div className="grid gap-4 md:grid-cols-2">
                          <div className="space-y-2">
                            <Label>Input</Label>
                            <Textarea
                              value={test.input}
                              onChange={(e) => updateTestCase(index, 'input', e.target.value)}
                              className="min-h-[80px] font-mono"
                              placeholder="Test input (stdin)"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>Expected Output</Label>
                            <Textarea
                              value={test.expectedOutput}
                              onChange={(e) => updateTestCase(index, 'expectedOutput', e.target.value)}
                              className="min-h-[80px] font-mono"
                              placeholder="Expected output (stdout)"
                            />
                          </div>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeTestCase(index)}
                        disabled={testCases.length === 1}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </form>
    </DashboardLayout>
  )
}
