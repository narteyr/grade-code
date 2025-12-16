import { Router, Request, Response } from 'express';
import { gradeSubmission, saveManualGrade } from '../services/gradingWorkflow';

const router = Router();

// Auto-grade a submission with AI
router.post('/auto/:submissionId', async (req: Request, res: Response) => {
  try {
    const { submissionId } = req.params;

    console.log(`Starting auto-grading for submission ${submissionId}...`);

    const grade = await gradeSubmission(submissionId);

    res.json({
      success: true,
      message: 'Grading completed successfully',
      grade,
    });
  } catch (error) {
    console.error('Auto-grading error:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to grade submission',
    });
  }
});

// Save manual grade
router.post('/manual/:submissionId', async (req: Request, res: Response) => {
  try {
    const { submissionId } = req.params;
    const { rubricScores, taComments } = req.body;

    console.log(`Saving manual grade for submission ${submissionId}...`);

    const grade = await saveManualGrade(submissionId, rubricScores, taComments);

    res.json({
      success: true,
      message: 'Grade saved successfully',
      grade,
    });
  } catch (error) {
    console.error('Manual grading error:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to save grade',
    });
  }
});

export default router;
