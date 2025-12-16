import Anthropic from '@anthropic-ai/sdk';

interface RubricCriterion {
  id: string;
  category: string;
  description: string;
  maxPoints: number;
}

interface TestResult {
  testCaseName: string;
  passed: boolean;
  actualOutput: string;
  error?: string;
}

interface GradingResult {
  rubricScores: Array<{
    rubricItemId: string;
    pointsEarned: number;
    maxPoints: number;
    aiReasoning: string;
  }>;
  totalScore: number;
  aiComments: string;
  aiSuggestions: string;
}

interface SubmissionFile {
  filename: string;
  content: string;
  language: string;
}

/**
 * Grade a submission using Claude AI (supports multiple files)
 */
export async function gradeWithAI(
  files: SubmissionFile[],
  language: string,
  rubric: RubricCriterion[],
  testResults: TestResult[],
  assignmentDescription: string
): Promise<GradingResult> {
  // Check if API key is configured
  if (!process.env.ANTHROPIC_API_KEY) {
    console.warn('Anthropic API key not configured. Returning simulated grading.');
    return simulateAIGrading(rubric, testResults);
  }

  const anthropic = new Anthropic({
    apiKey: process.env.ANTHROPIC_API_KEY,
  });

  // Filter and prepare files for grading
  const relevantFiles = filterRelevantFiles(files, language);

  // Build the grading prompt with multiple files
  const prompt = buildGradingPrompt(
    relevantFiles,
    language,
    rubric,
    testResults,
    assignmentDescription
  );

  try {
    // Use prompt caching to reduce costs
    // The system prompt (rubric, assignment) stays the same across submissions
    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-5-20250929',
      max_tokens: 1500, // Reduced from 4000 - concise feedback only
      temperature: 0.3,
      system: [
        {
          type: 'text',
          text: buildSystemPrompt(assignmentDescription, rubric, testResults),
          cache_control: { type: 'ephemeral' } // Cache this part!
        }
      ],
      messages: [
        {
          role: 'user',
          content: prompt, // Only the student code (changes each time)
        },
      ],
    });

    // Extract the response text
    const responseText = message.content[0].type === 'text'
      ? message.content[0].text
      : '';

    console.log('Claude API Response:', responseText);

    // Parse the JSON response
    const result = parseAIResponse(responseText, rubric);

    console.log('Parsed grading result:', JSON.stringify(result, null, 2));

    return result;
  } catch (error) {
    console.error('AI grading error:', error);
    // Fallback to simulation on error
    return simulateAIGrading(rubric, testResults);
  }
}

/**
 * Filter files to only relevant code files
 */
function filterRelevantFiles(files: SubmissionFile[], primaryLanguage: string): SubmissionFile[] {
  const irrelevantExtensions = ['.md', '.txt', '.json', '.xml', '.yml', '.yaml', '.gitignore'];

  return files
    .filter(file => {
      const ext = file.filename.split('.').pop()?.toLowerCase();
      return ext && !irrelevantExtensions.includes(`.${ext}`);
    })
    .sort((a, b) => {
      // Prioritize files matching the primary language
      if (a.language === primaryLanguage && b.language !== primaryLanguage) return -1;
      if (b.language === primaryLanguage && a.language !== primaryLanguage) return 1;
      return a.filename.localeCompare(b.filename);
    })
    .slice(0, 10); // Limit to 10 files max to control token usage
}

/**
 * Build system prompt (cached across submissions)
 */
function buildSystemPrompt(
  assignmentDescription: string,
  rubric: RubricCriterion[],
  testResults: TestResult[]
): string {
  const passedTests = testResults.filter(t => t.passed).length;
  const totalTests = testResults.length;

  const testSummary = testResults.map(t =>
    `- ${t.testCaseName}: ${t.passed ? '✅ PASSED' : '❌ FAILED'}${
      t.error ? ` (${t.error})` : ''
    }${!t.passed ? `\n  Expected output not matched. Got: ${t.actualOutput}` : ''}`
  ).join('\n');

  return `You are a CS teaching assistant grading student code. Be fair, constructive, and thorough.

**Assignment Description:**
${assignmentDescription}

**Automated Test Results:**
${testSummary}

Tests Passed: ${passedTests}/${totalTests}

**Grading Rubric:**
${rubric.map((r, i) => `${i + 1}. **${r.category}** (ID: ${r.id}, max ${r.maxPoints} points)
   ${r.description}
   ${r.maxPoints < 0 ? '⚠️ This is a DEDUCTION - subtract points for violations' : ''}
   IMPORTANT: Use rubricItemId "${r.id}" in your response for this criterion`).join('\n\n')}

**Instructions:**
1. Analyze ALL submitted files as a complete project
2. Evaluate code quality, correctness, style, efficiency, and organization
3. Consider the test results in your assessment
4. For each rubric criterion, assign points (0 to max) and explain your reasoning in MAX 20 WORDS
5. For DEDUCTION criteria (negative points), subtract points for violations found
6. Keep all feedback concise and actionable

**Output Format (JSON):**
Return a valid JSON object with this structure:
{
  "rubricScores": [
    {
      "rubricItemId": "<USE THE EXACT ID PROVIDED ABOVE>",
      "pointsEarned": <number (can be negative for deductions)>,
      "maxPoints": <number>,
      "aiReasoning": "<MAX 20 words - be concise>"
    }
  ],
  "totalScore": <sum of all points>,
  "aiComments": "<MAX 40 words - key strengths and weaknesses only>",
  "aiSuggestions": "<MAX 3 specific actionable suggestions, brief>"
}

LENGTH LIMITS - CRITICAL:
- aiReasoning: MAX 20 words each
- aiComments: MAX 40 words total
- aiSuggestions: MAX 3 bullet points, brief

CRITICAL: You MUST use the EXACT rubricItemId values (the long ID strings like "cmj85xppp0002mp12lxs7wimi") provided in the rubric above. DO NOT make up your own IDs or use category names as IDs.

IMPORTANT: Respond ONLY with the JSON object, no additional text or markdown formatting.`;
}

/**
 * Build the user prompt with student code (not cached)
 */
function buildGradingPrompt(
  files: SubmissionFile[],
  language: string,
  rubric: RubricCriterion[],
  testResults: TestResult[],
  assignmentDescription: string
): string {
  // Format all files clearly
  const filesContent = files.map(file =>
    `File: ${file.filename}
\`\`\`${file.language}
${file.content}
\`\`\`
`).join('\n');

  return `**Student Submission (${files.length} file${files.length > 1 ? 's' : ''}):**

${filesContent}

Please grade this submission according to the rubric provided in the system instructions.`;
}

/**
 * Parse AI response and extract grading data
 */
function parseAIResponse(responseText: string, rubric: RubricCriterion[]): GradingResult {
  try {
    // Remove markdown code blocks if present
    let cleanedText = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();

    // Try to extract JSON from the response
    const jsonMatch = cleanedText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      console.error('No JSON found in AI response');
      throw new Error('No JSON found in response');
    }

    console.log('Extracted JSON:', jsonMatch[0]);
    const parsed = JSON.parse(jsonMatch[0]);
    console.log('Parsed JSON:', parsed);

    // Ensure all rubric items have scores
    const rubricScores = rubric.map(item => {
      const score = parsed.rubricScores?.find((s: any) => s.rubricItemId === item.id);
      return {
        rubricItemId: item.id,
        pointsEarned: score?.pointsEarned || 0,
        maxPoints: item.maxPoints,
        aiReasoning: score?.aiReasoning || 'No reasoning provided',
      };
    });

    const totalScore = rubricScores.reduce((sum, s) => sum + s.pointsEarned, 0);

    return {
      rubricScores,
      totalScore,
      aiComments: parsed.aiComments || 'No comments provided',
      aiSuggestions: parsed.aiSuggestions || 'No suggestions provided',
    };
  } catch (error) {
    console.error('Error parsing AI response:', error);
    // Return default scores
    return simulateAIGrading(rubric, []);
  }
}

/**
 * Simulate AI grading when API is not available
 */
function simulateAIGrading(rubric: RubricCriterion[], testResults: TestResult[]): GradingResult {
  const passRate = testResults.length > 0
    ? testResults.filter(t => t.passed).length / testResults.length
    : 0.5;

  const rubricScores = rubric.map(item => ({
    rubricItemId: item.id,
    pointsEarned: Math.round(item.maxPoints * passRate),
    maxPoints: item.maxPoints,
    aiReasoning: `Simulated grading (${Math.round(passRate * 100)}% of tests passed). Configure Anthropic API key for AI analysis.`,
  }));

  const totalScore = rubricScores.reduce((sum, s) => sum + s.pointsEarned, 0);

  return {
    rubricScores,
    totalScore,
    aiComments: 'This is simulated AI grading. Configure your Anthropic API key in the .env file to enable real AI analysis.',
    aiSuggestions: 'Set up the Anthropic API key to receive personalized suggestions.',
  };
}
