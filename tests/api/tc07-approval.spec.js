import { test, expect } from '@playwright/test';
import { createTask, uniqueSuffix } from '../support/data.js';

const comment = 'Scope agreed with the team';

// Main scenario (Approve) and the "Reject" variant of TC-07 share the same API steps.
const decisions = [
  { name: 'approval decision approved is saved', decision: 'approved' },
  { name: 'approval decision rejected is saved', decision: 'rejected' },
];

for (const d of decisions) {
  test(`TC-07: ${d.name}`, async ({ request }) => {
    let task;

    await test.step('precondition: task with requiresApproval starts as pending', async () => {
      task = await createTask(request, {
        title: `Approval flow ${uniqueSuffix()}`,
        requiresApproval: true,
        approver: 'manager-a',
      });

      expect(task.approvalStatus).toBe('pending');
    });

    await test.step(`step 3: PUT /api/tasks/:id/approval with decision ${d.decision} returns 200`, async () => {
      const response = await request.put(`/api/tasks/${task.id}/approval`, {
        data: { decision: d.decision, comment },
      });

      expect(response.status()).toBe(200);

      const body = await response.json();
      expect(body.id).toBe(task.id);
      expect(body.approvalStatus).toBe(d.decision);
    });

    await test.step('step 5: GET /api/tasks/:id shows the saved decision', async () => {
      const response = await request.get(`/api/tasks/${task.id}`);
      expect(response.status()).toBe(200);

      const saved = await response.json();
      expect(saved.approvalStatus).toBe(d.decision);
      expect(saved.approvalComment).toBe(comment);
      expect(typeof saved.approvalDecidedAt).toBe('string');
      expect(Number.isNaN(Date.parse(saved.approvalDecidedAt))).toBe(false);
    });
  });
}
