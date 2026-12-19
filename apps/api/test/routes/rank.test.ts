import { beforeEach, describe, expect, it } from "vitest";
import { createRankHandler } from "../../src/routes/rank.js";
import { clearAll, db, seedContext, seedTask, seedUser } from "../helpers/db.js";
import { mockReq, mockRes } from "../helpers/http.js";

beforeEach(async () => {
  await clearAll();
});

async function rank(
  handler: ReturnType<typeof createRankHandler>,
  body: Record<string, unknown>
) {
  const req = mockReq(JSON.stringify(body));
  const res = mockRes();
  await handler(req, res, "/api/rank", "POST");
  return res;
}

describe("POST /api/rank", () => {
  it("ranks tasks and returns recommendations", async () => {
    const user = await seedUser();
    // priority 2 = more urgent (scores higher) than priority 8 in this engine
    await seedTask(user.id, { title: "Urgent task", priority: 2, duration: 20, energyRequired: "medium" });
    await seedTask(user.id, { title: "Low urgency task", priority: 8, duration: 20, energyRequired: "medium" });

    const handler = createRankHandler(db, user.id);
    const res = await rank(handler, { availableTime: 30, energyLevel: "medium", limit: 3 });

    expect(res.statusCode).toBe(200);
    const body = res.body() as { mode: string; top: { task: { title: string } }[] };
    expect(body.mode).toBe("recommendations");
    expect(body.top[0]!.task.title).toBe("Urgent task");
  });

  it("filters tasks by context", async () => {
    const user = await seedUser();
    const ctx = await seedContext(user.id, "Work");
    await seedTask(user.id, { title: "Work task", contextId: ctx.id, priority: 5, duration: 20, energyRequired: "medium" });
    await seedTask(user.id, { title: "No context task", priority: 8, duration: 20, energyRequired: "medium" });

    const handler = createRankHandler(db, user.id);
    const res = await rank(handler, { availableTime: 60, energyLevel: "medium", context: "work", limit: 5 });

    expect(res.statusCode).toBe(200);
    const body = res.body() as { top: { task: { title: string } }[] };
    expect(body.top).toHaveLength(1);
    expect(body.top[0]!.task.title).toBe("Work task");
  });

  it("returns in_progress_block when a task is in progress", async () => {
    const user = await seedUser();
    await seedTask(user.id, { title: "Active task", status: "in_progress", priority: 5, duration: 30, energyRequired: "medium" });
    await seedTask(user.id, { title: "Pending task", priority: 8, duration: 20, energyRequired: "medium" });

    const handler = createRankHandler(db, user.id);
    const res = await rank(handler, { availableTime: 60, energyLevel: "medium", limit: 3 });

    expect(res.statusCode).toBe(200);
    const body = res.body() as { mode: string; inProgressTask: { title: string; hasChildren: boolean } };
    expect(body.mode).toBe("in_progress_block");
    expect(body.inProgressTask.title).toBe("Active task");
    expect(body.inProgressTask.hasChildren).toBe(false);
  });

  it("reconstructs hierarchy from parentId: excludes the in_progress parent and ranks the child with populated ancestors", async () => {
    const user = await seedUser();
    const parent = await seedTask(user.id, {
      title: "Parent project",
      priority: 3,
      duration: 60,
      energyRequired: "medium",
      status: "in_progress",
    });
    await seedTask(user.id, {
      title: "Child task",
      parentId: parent.id,
      priority: 2,
      duration: 20,
      energyRequired: "medium",
    });

    const handler = createRankHandler(db, user.id);
    const res = await rank(handler, { availableTime: 60, energyLevel: "medium", limit: 5 });

    expect(res.statusCode).toBe(200);
    const body = res.body() as {
      mode: string;
      top: {
        task: { title: string; ancestors?: { id: string; title: string }[] };
      }[];
    };
    // The parent has a child, so normalizer.ts's leaf filter must drop it —
    // without the fix, the flat parentId-only rows never form a tree, the
    // parent looks like a leaf, and its in_progress status blocks ranking
    // entirely instead of surfacing the child.
    expect(body.mode).toBe("recommendations");
    expect(body.top).toHaveLength(1);
    const child = body.top[0]!.task;
    expect(child.title).toBe("Child task");
    expect(child.ancestors).toEqual([{ id: parent.id, title: "Parent project" }]);
  });

  it("ranks a subtask with its parent's context and due date when it has neither of its own", async () => {
    const user = await seedUser();
    const ctx = await seedContext(user.id, "Garden");
    const parentDueDate = new Date("2030-06-01T00:00:00.000Z");
    const parent = await seedTask(user.id, {
      title: "Garden project",
      contextId: ctx.id,
      dueDate: parentDueDate,
    });
    await seedTask(user.id, { title: "Plant tomatoes", parentId: parent.id, duration: 20 });

    const handler = createRankHandler(db, user.id);
    const res = await rank(handler, { availableTime: 60, energyLevel: "medium", context: "garden", limit: 5 });

    expect(res.statusCode).toBe(200);
    const body = res.body() as {
      top: { task: { title: string; contexts: string[]; dueDate: string | null } }[];
    };
    expect(body.top).toHaveLength(1);
    const child = body.top[0]!.task;
    expect(child.title).toBe("Plant tomatoes");
    expect(child.contexts).toEqual(["garden"]);
    expect(child).toMatchObject({
      dueDate: null,
      inheritedDueDate: parentDueDate.toISOString(),
      contextId: null,
      inheritedContextId: ctx.id,
    });
  });

  it("keeps a subtask's own context and due date over its parent's", async () => {
    const user = await seedUser();
    const parentCtx = await seedContext(user.id, "Garden");
    const childCtx = await seedContext(user.id, "Errands");
    const childDueDate = new Date("2030-03-01T00:00:00.000Z");
    const parent = await seedTask(user.id, {
      title: "Garden project",
      contextId: parentCtx.id,
      dueDate: new Date("2030-06-01T00:00:00.000Z"),
    });
    await seedTask(user.id, {
      title: "Buy seeds",
      parentId: parent.id,
      contextId: childCtx.id,
      dueDate: childDueDate,
    });

    const handler = createRankHandler(db, user.id);
    const res = await rank(handler, { availableTime: 60, energyLevel: "medium", context: "errands", limit: 5 });

    expect(res.statusCode).toBe(200);
    const body = res.body() as {
      top: { task: { title: string; contexts: string[]; dueDate: string | null } }[];
    };
    expect(body.top).toHaveLength(1);
    const child = body.top[0]!.task;
    expect(child.title).toBe("Buy seeds");
    expect(child.contexts).toEqual(["errands"]);
    expect(child.dueDate).toBe(childDueDate.toISOString());
  });

  it("inherits each field separately, past an ancestor that sets neither", async () => {
    const user = await seedUser();
    const rootCtx = await seedContext(user.id, "Garden");
    const leafCtx = await seedContext(user.id, "Errands");
    const rootDueDate = new Date("2030-06-01T00:00:00.000Z");
    const root = await seedTask(user.id, { title: "Garden project", contextId: rootCtx.id, dueDate: rootDueDate });
    const middle = await seedTask(user.id, { title: "Vegetable bed", parentId: root.id });
    await seedTask(user.id, { title: "Buy compost", parentId: middle.id, contextId: leafCtx.id });

    const handler = createRankHandler(db, user.id);
    const res = await rank(handler, { availableTime: 60, energyLevel: "medium", context: "errands", limit: 5 });

    expect(res.statusCode).toBe(200);
    const body = res.body() as {
      top: { task: { title: string; contexts: string[]; dueDate: string | null } }[];
    };
    expect(body.top).toHaveLength(1);
    const leaf = body.top[0]!.task;
    expect(leaf.title).toBe("Buy compost");
    expect(leaf.contexts).toEqual(["errands"]);
    expect(leaf).toMatchObject({ dueDate: null, inheritedDueDate: rootDueDate.toISOString() });
  });

  it("ranks a priority-1 subtask with no due date of its own under its project's due date", async () => {
    const user = await seedUser();
    const projectDueDate = new Date("2030-06-01T00:00:00.000Z");
    const project = await seedTask(user.id, { title: "Tax return", priority: 1, dueDate: projectDueDate });
    await seedTask(user.id, { title: "Collect receipts", parentId: project.id, priority: 1, duration: 20 });

    const handler = createRankHandler(db, user.id);
    const res = await rank(handler, { availableTime: 60, energyLevel: "medium", limit: 5 });

    expect(res.statusCode).toBe(200);
    const body = res.body() as {
      top: { task: { title: string; dueDate: string | null } }[];
    };
    expect(body.top).toHaveLength(1);
    expect(body.top[0]!.task.title).toBe("Collect receipts");
    expect(body.top[0]!.task).toMatchObject({ dueDate: null, inheritedDueDate: projectDueDate.toISOString() });
  });

  it("resolves context name from DB for engine context matching", async () => {
    const user = await seedUser();
    const ctx = await seedContext(user.id, "Physical");
    await seedTask(user.id, { title: "Physical task", contextId: ctx.id, priority: 5, duration: 20, energyRequired: "low" });

    const handler = createRankHandler(db, user.id);
    // Engine normalizes context names to lowercase — "Physical" → "physical"
    const res = await rank(handler, { availableTime: 60, energyLevel: "low", context: "physical", limit: 3 });

    expect(res.statusCode).toBe(200);
    const body = res.body() as { top: { task: { title: string } }[] };
    expect(body.top).toHaveLength(1);
    expect(body.top[0]!.task.title).toBe("Physical task");
  });

  describe("validates its parameters", () => {
    const validParams = { availableTime: 30, energyLevel: "medium" };

    it.each<[string, Record<string, unknown>, string]>([
      ["a non-numeric available time", { availableTime: "abc" }, "availableTime"],
      ["a numeric string as available time", { availableTime: "30" }, "availableTime"],
      ["a zero available time", { availableTime: 0 }, "availableTime"],
      ["a negative available time", { availableTime: -10 }, "availableTime"],
      ["a null available time", { availableTime: null }, "availableTime"],
      ["a non-numeric limit", { limit: "abc" }, "limit"],
      ["a fractional limit", { limit: 1.5 }, "limit"],
      ["a zero limit", { limit: 0 }, "limit"],
      ["an unknown energy level", { energyLevel: "extreme" }, "energyLevel"],
      ["an unknown location", { location: "moon" }, "location"],
      ["a non-string context", { context: 7 }, "context"],
      ["a non-boolean explain", { explain: "yes" }, "explain"],
    ])("returns 400 for %s", async (_, overrides, invalidField) => {
      const user = await seedUser();
      const res = await rank(createRankHandler(db, user.id), { ...validParams, ...overrides });
      expect(res.statusCode).toBe(400);
      expect(res.body()).toMatchObject({ code: "invalid_rank_param", field: invalidField });
    });

    it.each([
      ["availableTime", "30", "availableTime must be a number above 0."],
      ["limit", "3", "limit must be a whole number above 0."],
    ])("explains that %s can't be a string containing a number", async (name, numericString, requirement) => {
      const user = await seedUser();
      const res = await rank(createRankHandler(db, user.id), { ...validParams, [name]: numericString });
      expect(res.statusCode).toBe(400);
      expect(res.body()).toMatchObject({
        error: `${requirement} Only numeric values are accepted; strings containing numbers are rejected.`,
      });
    });

    it("applies the defaults to omitted parameters", async () => {
      const user = await seedUser();
      await seedTask(user.id, { title: "Half an hour", duration: 30 });
      const res = await rank(createRankHandler(db, user.id), {});
      expect(res.statusCode).toBe(200);
      expect(res.body()).toMatchObject({ top: [{ breakdown: { durationMatch: "exact" } }] });
    });

    it("returns 400 for a body that isn't a JSON object", async () => {
      const user = await seedUser();
      const res = mockRes();
      await createRankHandler(db, user.id)(mockReq("[]"), res, "/api/rank", "POST");
      expect(res.statusCode).toBe(400);
    });
  });
});
