"use client"

import { useEffect, useState } from "react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Plus, Calendar, Code, Users } from "lucide-react"
import Link from "next/link"
import { Assignment } from "@/lib/types"
import { assignmentsAPI } from "@/lib/api"

export default function AssignmentsPage() {
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadAssignments()
  }, [])

  const loadAssignments = async () => {
    try {
      setLoading(true)
      const data = await assignmentsAPI.getAll()
      setAssignments(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load assignments')
    } finally {
      setLoading(false)
    }
  }

  const getLanguageBadgeColor = (language: string) => {
    const colors: Record<string, string> = {
      python: "bg-blue-500/10 text-blue-500 hover:bg-blue-500/20",
      java: "bg-orange-500/10 text-orange-500 hover:bg-orange-500/20",
      javascript: "bg-yellow-500/10 text-yellow-500 hover:bg-yellow-500/20",
      cpp: "bg-purple-500/10 text-purple-500 hover:bg-purple-500/20",
    }
    return colors[language.toLowerCase()] || "bg-gray-500/10 text-gray-500"
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Assignments</h1>
            <p className="text-muted-foreground">
              Create and manage coding assignments
            </p>
          </div>
          <Link href="/assignments/new">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              New Assignment
            </Button>
          </Link>
        </div>

        {loading && (
          <div className="flex items-center justify-center py-12">
            <div className="text-muted-foreground">Loading assignments...</div>
          </div>
        )}

        {error && (
          <Card className="border-destructive">
            <CardContent className="pt-6">
              <p className="text-destructive">{error}</p>
            </CardContent>
          </Card>
        )}

        {!loading && !error && assignments.length === 0 && (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <div className="rounded-full bg-muted p-3 mb-4">
                <Code className="h-6 w-6 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold mb-2">No assignments yet</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Get started by creating your first assignment
              </p>
              <Link href="/assignments/new">
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Create Assignment
                </Button>
              </Link>
            </CardContent>
          </Card>
        )}

        {!loading && !error && assignments.length > 0 && (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {assignments.map((assignment) => (
              <Link key={assignment.id} href={`/assignments/${assignment.id}`}>
                <Card className="h-full transition-shadow hover:shadow-lg">
                  <CardHeader>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1">
                        <CardTitle className="line-clamp-1">{assignment.title}</CardTitle>
                        <CardDescription className="line-clamp-2 mt-1">
                          {assignment.description}
                        </CardDescription>
                      </div>
                      <Badge className={getLanguageBadgeColor(assignment.language)}>
                        {assignment.language}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Calendar className="h-4 w-4" />
                        <span>Due {formatDate(assignment.dueDate)}</span>
                      </div>
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Users className="h-4 w-4" />
                        <span>
                          {assignment._count?.submissions || 0} submission
                          {assignment._count?.submissions !== 1 ? 's' : ''}
                        </span>
                      </div>
                      <div className="pt-2 border-t">
                        <div className="flex justify-between items-center">
                          <span className="text-muted-foreground">Total Points:</span>
                          <span className="font-semibold">{assignment.totalPoints}</span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
