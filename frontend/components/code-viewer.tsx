"use client"

import { Editor } from "@monaco-editor/react"
import { useTheme } from "next-themes"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { FileText } from "lucide-react"

interface CodeViewerProps {
  filename: string
  code: string
  language: string
  readOnly?: boolean
}

export function CodeViewer({ filename, code, language, readOnly = true }: CodeViewerProps) {
  const { theme } = useTheme()

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-muted-foreground" />
            <CardTitle className="text-base">{filename}</CardTitle>
          </div>
          <Badge variant="outline">{language}</Badge>
        </div>
      </CardHeader>
      <CardContent className="flex-1 p-0">
        <Editor
          height="100%"
          language={language}
          value={code}
          theme={theme === 'dark' ? 'vs-dark' : 'vs-light'}
          options={{
            readOnly,
            minimap: { enabled: true },
            fontSize: 14,
            lineNumbers: 'on',
            scrollBeyondLastLine: false,
            automaticLayout: true,
            wordWrap: 'on',
            fontFamily: 'var(--font-jetbrains-mono), monospace',
          }}
        />
      </CardContent>
    </Card>
  )
}
