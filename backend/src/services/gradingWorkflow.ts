import prisma from '../lib/prisma';
import { executeTestCases } from './codeExecution';
import { gradeWithAI } from './aiGrading';

/**
 * Complete grading workflow for a submission
 */
export async function gradeSubmission(submissionId: string) {
  try {
    // 1. Load submission with all related data
    const submission = await prisma.submission.findUnique({
      where: { id: submissionId },
      include: {
        files: true,
        assignment: {
          include: {
            rubric: {
              include: {
                criteria: {
                  orderBy: {
                    order: 'asc',
                  },
                },
              },
            },
            testCases: {
              orderBy: {
                order: 'asc',
              },
            },
          },
        },
        student: true,
      },
    });

    if (!submission) {
      throw new Error('Submission not found');
    }

    if (!submission.assignment) {
      throw new Error('Assignment not found');
    }

    // 2. Update status to grading
    await prisma.submission.update({
      where: { id: submissionId },
      data: { status: 'grading' },
    });

    // 3. Get all code files
    if (!submission.files || submission.files.length === 0) {
      throw new Error('No code files found in submission');
    }

    // Get the main code file for test execution (first file matching assignment language)
    const mainCodeFile = submission.files.find(
      f => f.language === submission.assignment!.language
    ) || submission.files[0];

    console.log(`Grading submission with ${submission.files.length} file(s)`);

    // 4. Run automated tests (using main file)
    let testResults: any[] = [];

    if (submission.assignment.testCases && submission.assignment.testCases.length > 0) {
      console.log(`Running ${submission.assignment.testCases.length} test cases...`);

      const executionResults = await executeTestCases(
        mainCodeFile.content,
        mainCodeFile.language,
        submission.assignment.testCases.map(tc => ({
          name: tc.name,
          input: tc.input,
          expectedOutput: tc.expectedOutput,
          points: tc.points,
          timeout: tc.timeout,
        }))
      );

      testResults = executionResults;
    }

    // 5. Run AI grading (using ALL files)
    let aiGradingResult;

    if (submission.assignment.rubric && submission.assignment.rubric.criteria.length > 0) {
      console.log('Running AI grading with all files...');

      aiGradingResult = await gradeWithAI(
        submission.files.map(f => ({
          filename: f.filename,
          content: f.content,
          language: f.language,
        })),
        submission.assignment.language,
        submission.assignment.rubric.criteria.map(c => ({
          id: c.id,
          category: c.category,
          description: c.description,
          maxPoints: c.maxPoints,
        })),
        testResults.map(tr => ({
          testCaseName: tr.testCaseName,
          passed: tr.passed,
          actualOutput: tr.actualOutput,
          error: tr.error,
        })),
        submission.assignment.description
      );
    } else {
      // No rubric defined, create default based on test results
      const passedTests = testResults.filter(t => t.passed).length;
      const totalTests = testResults.length || 1;
      const percentage = passedTests / totalTests;

      aiGradingResult = {
        rubricScores: [],
        totalScore: Math.round(submission.assignment.totalPoints * percentage),
        aiComments: `Automated grading based on test results: ${passedTests}/${totalTests} tests passed.`,
        aiSuggestions: 'Define a rubric for more detailed AI analysis.',
      };
    }

    // 6. Calculate final score
    const maxScore = submission.assignment.rubric
      ? submission.assignment.rubric.criteria.reduce((sum, c) => sum + c.maxPoints, 0)
      : submission.assignment.totalPoints;

    const totalScore = aiGradingResult.totalScore;
    const percentage = (totalScore / maxScore) * 100;

    // 7. Save grade to database
    const grade = await prisma.grade.upsert({
      where: { submissionId },
      create: {
        submissionId,
        totalScore,
        maxScore,
        percentage,
        aiComments: aiGradingResult.aiComments,
        aiSuggestions: aiGradingResult.aiSuggestions,
        testResults: {
          create: testResults.map(tr => ({
            testCaseName: tr.testCaseName,
            passed: tr.passed,
            actualOutput: tr.actualOutput,
            executionTime: tr.executionTime,
            error: tr.error,
          })),
        },
        rubricScores: {
          create: aiGradingResult.rubricScores.map(rs => ({
            rubricItemId: rs.rubricItemId,
            pointsEarned: rs.pointsEarned,
            maxPoints: rs.maxPoints,
            aiReasoning: rs.aiReasoning,
          })),
        },
      },
      update: {
        totalScore,
        maxScore,
        percentage,
        aiComments: aiGradingResult.aiComments,
        aiSuggestions: aiGradingResult.aiSuggestions,
        manualOverride: false,
        testResults: {
          deleteMany: {},
          create: testResults.map(tr => ({
            testCaseName: tr.testCaseName,
            passed: tr.passed,
            actualOutput: tr.actualOutput,
            executionTime: tr.executionTime,
            error: tr.error,
          })),
        },
        rubricScores: {
          deleteMany: {},
          create: aiGradingResult.rubricScores.map(rs => ({
            rubricItemId: rs.rubricItemId,
            pointsEarned: rs.pointsEarned,
            maxPoints: rs.maxPoints,
            aiReasoning: rs.aiReasoning,
          })),
        },
      },
      include: {
        testResults: true,
        rubricScores: true,
      },
    });

    // 8. Update submission status
    await prisma.submission.update({
      where: { id: submissionId },
      data: {
        status: 'completed',
        gradedAt: new Date(),
      },
    });

    console.log(`Grading completed for submission ${submissionId}. Score: ${totalScore}/${maxScore}`);

    return grade;
  } catch (error) {
    console.error('Grading workflow error:', error);

    // Update submission to error status
    await prisma.submission.update({
      where: { id: submissionId },
      data: { status: 'error' },
    });

    throw error;
  }
}

/**
 * Save manual grade adjustments
 */
export async function saveManualGrade(
  submissionId: string,
  rubricScores: Record<string, number>,
  taComments: string
) {
  const submission = await prisma.submission.findUnique({
    where: { id: submissionId },
    include: {
      assignment: {
        include: {
          rubric: {
            include: {
              criteria: true,
            },
          },
        },
      },
      grade: {
        include: {
          rubricScores: true,
        },
      },
    },
  });

  if (!submission) {
    throw new Error('Submission not found');
  }

  // Calculate new total
  const totalScore = Object.values(rubricScores).reduce((sum, score) => sum + score, 0);
  const maxScore = submission.assignment?.rubric?.criteria.reduce(
    (sum, c) => sum + c.maxPoints,
    0
  ) || submission.assignment?.totalPoints || 0;
  const percentage = (totalScore / maxScore) * 100;

  // Update or create grade
  const grade = await prisma.grade.upsert({
    where: { submissionId },
    create: {
      submissionId,
      totalScore,
      maxScore,
      percentage,
      aiComments: '',
      aiSuggestions: '',
      taComments,
      manualOverride: true,
      rubricScores: {
        create: Object.entries(rubricScores).map(([itemId, points]) => ({
          rubricItemId: itemId,
          pointsEarned: points,
          maxPoints: submission.assignment?.rubric?.criteria.find(c => c.id === itemId)?.maxPoints || 0,
          aiReasoning: 'Manual grading by TA',
          manualOverride: true,
        })),
      },
    },
    update: {
      totalScore,
      maxScore,
      percentage,
      taComments,
      manualOverride: true,
      rubricScores: {
        deleteMany: {},
        create: Object.entries(rubricScores).map(([itemId, points]) => ({
          rubricItemId: itemId,
          pointsEarned: points,
          maxPoints: submission.assignment?.rubric?.criteria.find(c => c.id === itemId)?.maxPoints || 0,
          aiReasoning: 'Manual grading by TA',
          manualOverride: true,
        })),
      },
    },
    include: {
      rubricScores: true,
      testResults: true,
    },
  });

  // Update submission status
  await prisma.submission.update({
    where: { id: submissionId },
    data: {
      status: 'completed',
      gradedAt: new Date(),
    },
  });

  return grade;
}
