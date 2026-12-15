import { test, expect } from "../fixtures/test.js";
import { uniqueTitle } from "../fixtures/testData.js";

test.describe("POST /api/tasks validation", () => {
  test("rejects a bug task without severity", async ({ request }) => {
    const response = await request.post("/api/tasks", {
      data: { title: uniqueTitle("Checkout crashes on save"), taskType: "bug" }
    });

    expect(response.status()).toBe(400);
    const body = await response.json();
    expect(body.error).toBe("Validation failed");
    expect(body.details).toContainEqual({ field: "severity", message: "bug tasks require a severity" });
  });
});
