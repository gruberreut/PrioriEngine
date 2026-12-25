import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { createTasksHandler } from "../../src/routes/tasks.js";
import { tasks as tasksTable } from "../../src/db/schema.js";
import { clearAll, db, seedContext, seedTask, seedUser } from "../helpers/db.js";
import { mockReq, mockRes } from "../helpers/http.js";

beforeEach(async () => {
  await clearAll();
});

async function handle(
  handler: ReturnType<typeof createTasksHandler>,
  method: string,
  pathname: string,
  body = "",
  url = pathname
) {
  const req = mockReq(body, url);
  const res = mockRes();
  await handler(req, res, pathname, method);
  return res;
}

describe("GET /api/tasks", () => {
  it("returns all tasks for the user", async () => {
    const user = await seedUser();
    await seedTask(user.id, { title: "Task A" });
    await seedTask(user.id, { title: "Task B" });

    const handler = createTasksHandler(db, user.id);
    const res = await handle(handler, "GET", "/api/tasks");

    expect(res.statusCode).toBe(200);
    const body = res.body() as { title: string }[];
    expect(body).toHaveLength(2);
    expect(body.map((t) => t.title).sort()).toEqual(["Task A", "Task B"]);
  });

  it("does not return tasks belonging to another user", async () => {
    const user = await seedUser();
    const other = await seedUser();
    await seedTask(other.id, { title: "Other user task" });

    const handler = createTasksHandler(db, user.id);
    const res = await handle(handler, "GET", "/api/tasks");

    expect(res.statusCode).toBe(200);
    expect(res.body()).toHaveLength(0);
  });

  it("filters by status when a status query param is given", async () => {
    const user = await seedUser();
    await seedTask(user.id, { title: "Pending task", status: "pending" });
    const active = await seedTask(user.id, { title: "Active task", status: "in_progress" });

    const handler = createTasksHandler(db, user.id);
    const res = await handle(handler, "GET", "/api/tasks", "", "/api/tasks?status=in_progress");

    expect(res.statusCode).toBe(200);
    const body = res.body() as { id: string }[];
    expect(body).toHaveLength(1);
    expect(body[0]!.id).toBe(active.id);
  });

  it("rejects an unrecognized status value", async () => {
    const user = await seedUser();
    const handler = createTasksHandler(db, user.id);
    const res = await handle(handler, "GET", "/api/tasks", "", "/api/tasks?status=bogus");

    expect(res.statusCode).toBe(400);
  });
});

describe("inherited values in task responses", () => {
  const projectDueDate = new Date("2027-03-01");

  // project (due date, context) > subproject (neither) > step (neither)
  async function seedProject() {
    const user = await seedUser();
    const garden = await seedContext(user.id, "Garden");
    const project = await seedTask(user.id, { title: "Project", dueDate: projectDueDate, contextId: garden.id });
    const subproject = await seedTask(user.id, { title: "Subproject", parentId: project.id });
    const step = await seedTask(user.id, { title: "Step", parentId: subproject.id, status: "in_progress" });
    return { user, garden, project, subproject, step, handler: createTasksHandler(db, user.id) };
  }

  it("come from the nearest ancestor that has one, apart from the task's own", async () => {
    const { garden, project, step, handler } = await seedProject();

    const res = await handle(handler, "GET", "/api/tasks");

    const tasksById = new Map((res.body() as { id: string }[]).map((t) => [t.id, t]));
    expect(tasksById.get(step.id)).toMatchObject({
      dueDate: null,
      inheritedDueDate: projectDueDate.toISOString(),
      contextId: null,
      inheritedContextId: garden.id,
    });
    expect(tasksById.get(project.id)).toMatchObject({
      dueDate: projectDueDate.toISOString(),
      inheritedDueDate: null,
      contextId: garden.id,
      inheritedContextId: null,
    });
  });

  it("are sent even when the task has its own", async () => {
    const { user, project, handler } = await seedProject();
    const ownDueDate = new Date("2027-02-01");
    const child = await seedTask(user.id, { parentId: project.id, dueDate: ownDueDate });

    const res = await handle(handler, "GET", `/api/tasks/${child.id}`);

    expect(res.body()).toMatchObject({
      dueDate: ownDueDate.toISOString(),
      inheritedDueDate: projectDueDate.toISOString(),
    });
  });

  it("are sent when the status filter leaves the ancestors out", async () => {
    const { garden, step, handler } = await seedProject();

    const res = await handle(handler, "GET", "/api/tasks", "", "/api/tasks?status=in_progress");

    expect(res.body()).toMatchObject([
      { id: step.id, inheritedDueDate: projectDueDate.toISOString(), inheritedContextId: garden.id, hasChildren: false },
    ]);
  });

  it("count children the status filter leaves out", async () => {
    const { user, handler } = await seedProject();
    const parent = await seedTask(user.id, { status: "completed" });
    await seedTask(user.id, { parentId: parent.id, status: "pending" });

    const res = await handle(handler, "GET", "/api/tasks", "", "/api/tasks?status=completed");

    expect(res.body()).toMatchObject([{ id: parent.id, hasChildren: true }]);
  });

  it("are in the responses that create or change a task", async () => {
    const { project, step, handler } = await seedProject();
    const inherited = { inheritedDueDate: projectDueDate.toISOString() };

    const createBody = { id: randomUUID(), parentId: project.id, title: "New", priority: 3, duration: 20, energyRequired: "low" };
    const created = await handle(handler, "POST", "/api/tasks", JSON.stringify(createBody));
    expect(created.body()).toMatchObject({ ...inherited, hasChildren: false });

    const snoozed = await handle(handler, "POST", `/api/tasks/${step.id}/snooze`);
    expect(snoozed.body()).toMatchObject(inherited);

    const updated = await handle(handler, "PUT", `/api/tasks/${step.id}`, JSON.stringify({ status: "completed" }));
    expect(updated.body()).toMatchObject({ task: inherited, autoCompletedAncestors: [{ ...inherited, hasChildren: true }] });

    const split = await handle(handler, "POST", `/api/tasks/${step.id}/split`, JSON.stringify({ title: "Group" }));
    expect(split.body()).toMatchObject({ parent: { ...inherited, hasChildren: true }, original: inherited, sibling: inherited });
  });
});

describe("GET /api/tasks/:id", () => {
  it("returns the task", async () => {
    const user = await seedUser();
    const task = await seedTask(user.id, { title: "Project" });

    const res = await handle(createTasksHandler(db, user.id), "GET", `/api/tasks/${task.id}`);

    expect(res.statusCode).toBe(200);
    expect(res.body()).toMatchObject({ id: task.id, title: "Project", hasChildren: false });
  });

  it("returns 404 for an unknown id, a value that isn't a UUID, and another user's task", async () => {
    const user = await seedUser();
    const otherUsersTask = await seedTask((await seedUser()).id);

    for (const id of [randomUUID(), "not-a-uuid", otherUsersTask.id]) {
      const res = await handle(createTasksHandler(db, user.id), "GET", `/api/tasks/${id}`);
      expect(res.statusCode).toBe(404);
      expect(res.body()).toMatchObject({ code: "task_not_found" });
    }
  });
});

describe("POST /api/tasks", () => {
  it("creates a task and returns it with 201", async () => {
    const user = await seedUser();
    const garden = await seedContext(user.id, "Garden");
    const id = randomUUID();
    const payload = JSON.stringify({
      id,
      contextId: garden.id,
      title: "New task",
      priority: 3,
      duration: 20,
      energyRequired: "low",
      location: "home",
    });

    const handler = createTasksHandler(db, user.id);
    const res = await handle(handler, "POST", "/api/tasks", payload);

    expect(res.statusCode).toBe(201);
    const body = res.body() as { id: string; title: string };
    expect(body.id).toBe(id);
    expect(body.title).toBe("New task");

    const [row] = await db.select().from(tasksTable).where(eq(tasksTable.id, id));
    expect(row).toBeDefined();
    expect(row!.userId).toBe(user.id);
  });

  it("returns 400 on invalid JSON body", async () => {
    const user = await seedUser();
    const handler = createTasksHandler(db, user.id);
    const res = await handle(handler, "POST", "/api/tasks", "not-json");
    expect(res.statusCode).toBe(400);
  });

  it("returns 400 when title is missing", async () => {
    const user = await seedUser();
    const handler = createTasksHandler(db, user.id);
    const res = await handle(handler, "POST", "/api/tasks", JSON.stringify({ id: randomUUID(), priority: 3, duration: 20, energyRequired: "low" }));
    expect(res.statusCode).toBe(400);
    expect((res.body() as { error: string }).error).toBe("Title is required");
  });

  it("returns 400 when title is empty", async () => {
    const user = await seedUser();
    const handler = createTasksHandler(db, user.id);
    const res = await handle(handler, "POST", "/api/tasks", JSON.stringify({ id: randomUUID(), title: "", priority: 3, duration: 20, energyRequired: "low" }));
    expect(res.statusCode).toBe(400);
    expect((res.body() as { error: string }).error).toBe("Title is required");
  });

  it("returns 400 when title is whitespace only", async () => {
    const user = await seedUser();
    const handler = createTasksHandler(db, user.id);
    const res = await handle(handler, "POST", "/api/tasks", JSON.stringify({ id: randomUUID(), title: "   ", priority: 3, duration: 20, energyRequired: "low" }));
    expect(res.statusCode).toBe(400);
    expect((res.body() as { error: string }).error).toBe("Title is required");
  });

  describe("priority 1 needs a due date", () => {
    const urgentTask = { title: "File the tax return", priority: 1, duration: 20, energyRequired: "low" };

    async function createUrgentTask(userId: string, fields: Record<string, unknown> = {}) {
      const id = randomUUID();
      const { id: contextId } = await seedContext(userId, `Context ${id}`);
      const handler = createTasksHandler(db, userId);
      const res = await handle(handler, "POST", "/api/tasks", JSON.stringify({ id, contextId, ...urgentTask, ...fields }));
      const storedRows = await db.select().from(tasksTable).where(eq(tasksTable.id, id));
      return { res, storedRows };
    }

    it("rejects a task with no due date and no parent, and stores nothing", async () => {
      const user = await seedUser();
      const { res, storedRows } = await createUrgentTask(user.id, { dueDate: null });
      expect(res.statusCode).toBe(400);
      expect(res.body()).toMatchObject({ code: "due_date_required" });
      expect(storedRows).toHaveLength(0);
    });

    it("accepts a task with its own due date", async () => {
      const user = await seedUser();
      const { res, storedRows } = await createUrgentTask(user.id, { dueDate: "2027-01-15" });
      expect(res.statusCode).toBe(201);
      expect(storedRows[0]!.dueDate).toEqual(new Date("2027-01-15"));
    });

    it("accepts a subtask whose parent has a due date, leaving its own unset", async () => {
      const user = await seedUser();
      const parent = await seedTask(user.id, { dueDate: new Date("2027-01-15") });
      const { res, storedRows } = await createUrgentTask(user.id, { parentId: parent.id });
      expect(res.statusCode).toBe(201);
      expect(storedRows[0]!.dueDate).toBeNull();
    });

    it("accepts a subtask when only a higher ancestor has a due date", async () => {
      const user = await seedUser();
      const project = await seedTask(user.id, { dueDate: new Date("2027-01-15") });
      const subproject = await seedTask(user.id, { parentId: project.id });
      const { res } = await createUrgentTask(user.id, { parentId: subproject.id });
      expect(res.statusCode).toBe(201);
    });

    it("rejects a subtask when no ancestor has a due date", async () => {
      const user = await seedUser();
      const project = await seedTask(user.id);
      const subproject = await seedTask(user.id, { parentId: project.id });
      const { res, storedRows } = await createUrgentTask(user.id, { parentId: subproject.id });
      expect(res.statusCode).toBe(400);
      expect(res.body()).toMatchObject({ code: "due_date_required" });
      expect(storedRows).toHaveLength(0);
    });

    it("rejects a subtask whose ancestors form a cycle with no due date", async () => {
      const user = await seedUser();
      const [firstId, secondId] = [randomUUID(), randomUUID()];
      await seedTask(user.id, { id: firstId, parentId: secondId });
      await seedTask(user.id, { id: secondId, parentId: firstId });
      const { res } = await createUrgentTask(user.id, { parentId: firstId });
      expect(res.statusCode).toBe(400);
      expect(res.body()).toMatchObject({ code: "due_date_required" });
    }, 2000);

  });

  describe("a task needs a context, its own or inherited", () => {
    async function createTask(userId: string, fields: Record<string, unknown> = {}) {
      const id = randomUUID();
      const handler = createTasksHandler(db, userId);
      const body = { id, title: "Water the plants", priority: 3, duration: 20, energyRequired: "low", ...fields };
      const res = await handle(handler, "POST", "/api/tasks", JSON.stringify(body));
      const storedRows = await db.select().from(tasksTable).where(eq(tasksTable.id, id));
      return { res, storedRows };
    }

    it.each([
      ["no contextId", {}],
      ["a null contextId", { contextId: null }],
    ])("rejects a top-level task with %s, and stores nothing", async (_, fields) => {
      const user = await seedUser();
      const { res, storedRows } = await createTask(user.id, fields);
      expect(res.statusCode).toBe(400);
      expect(res.body()).toMatchObject({ code: "context_required" });
      expect(storedRows).toHaveLength(0);
    });

    it("accepts a task with its own context", async () => {
      const user = await seedUser();
      const garden = await seedContext(user.id, "Garden");
      const { res, storedRows } = await createTask(user.id, { contextId: garden.id });
      expect(res.statusCode).toBe(201);
      expect(storedRows[0]!.contextId).toBe(garden.id);
    });

    it("accepts a subtask whose parent has a context, leaving its own unset", async () => {
      const user = await seedUser();
      const garden = await seedContext(user.id, "Garden");
      const parent = await seedTask(user.id, { contextId: garden.id });
      const { res, storedRows } = await createTask(user.id, { parentId: parent.id });
      expect(res.statusCode).toBe(201);
      expect(storedRows[0]!.contextId).toBeNull();
    });

    it("accepts a subtask when only a higher ancestor has a context", async () => {
      const user = await seedUser();
      const garden = await seedContext(user.id, "Garden");
      const project = await seedTask(user.id, { contextId: garden.id });
      const subproject = await seedTask(user.id, { parentId: project.id });
      const { res } = await createTask(user.id, { parentId: subproject.id });
      expect(res.statusCode).toBe(201);
    });

    it("rejects a subtask when no ancestor has a context", async () => {
      const user = await seedUser();
      const project = await seedTask(user.id);
      const subproject = await seedTask(user.id, { parentId: project.id });
      const { res, storedRows } = await createTask(user.id, { parentId: subproject.id });
      expect(res.statusCode).toBe(400);
      expect(res.body()).toMatchObject({ code: "context_required" });
      expect(storedRows).toHaveLength(0);
    });

    it("rejects a subtask whose ancestors form a cycle with no context", async () => {
      const user = await seedUser();
      const [firstId, secondId] = [randomUUID(), randomUUID()];
      await seedTask(user.id, { id: firstId, parentId: secondId });
      await seedTask(user.id, { id: secondId, parentId: firstId });
      const { res } = await createTask(user.id, { parentId: firstId });
      expect(res.statusCode).toBe(400);
      expect(res.body()).toMatchObject({ code: "context_required" });
    }, 2000);
  });

  describe("the context must be one of the user's contexts", () => {
    async function createTask(userId: string, contextId: unknown) {
      const id = randomUUID();
      const handler = createTasksHandler(db, userId);
      const body = { id, contextId, title: "Water the plants", priority: 3, duration: 20, energyRequired: "low" };
      const res = await handle(handler, "POST", "/api/tasks", JSON.stringify(body));
      const storedRows = await db.select().from(tasksTable).where(eq(tasksTable.id, id));
      return { res, storedRows };
    }

    it.each([
      ["an unknown id", randomUUID()],
      ["a value that isn't a UUID", "not-a-uuid"],
      ["an empty string", ""],
      ["a number", 123],
    ])("rejects %s, and stores nothing", async (_, contextId) => {
      const user = await seedUser();
      const { res, storedRows } = await createTask(user.id, contextId);
      expect(res.statusCode).toBe(400);
      expect(res.body()).toMatchObject({ code: "invalid_context" });
      expect(storedRows).toHaveLength(0);
    });

    it("rejects another user's context", async () => {
      const user = await seedUser();
      const otherUser = await seedUser();
      const otherUsersContext = await seedContext(otherUser.id, "Garden");
      const { res, storedRows } = await createTask(user.id, otherUsersContext.id);
      expect(res.statusCode).toBe(400);
      expect(res.body()).toMatchObject({ code: "invalid_context" });
      expect(storedRows).toHaveLength(0);
    });
  });

  describe("the parent must be one of the user's tasks", () => {
    async function createSubtask(userId: string, fields: { id: string; parentId: unknown }) {
      const handler = createTasksHandler(db, userId);
      const body = { title: "Measure the walls", priority: 3, duration: 20, energyRequired: "low", ...fields };
      const res = await handle(handler, "POST", "/api/tasks", JSON.stringify(body));
      const storedRows = await db.select().from(tasksTable).where(eq(tasksTable.id, fields.id));
      return { res, storedRows };
    }

    it("accepts the user's own task", async () => {
      const user = await seedUser();
      const garden = await seedContext(user.id, "Garden");
      const parent = await seedTask(user.id, { contextId: garden.id });
      const { res, storedRows } = await createSubtask(user.id, { id: randomUUID(), parentId: parent.id });
      expect(res.statusCode).toBe(201);
      expect(storedRows[0]!.parentId).toBe(parent.id);
    });

    it("rejects the task's own id", async () => {
      const user = await seedUser();
      const id = randomUUID();
      const { res, storedRows } = await createSubtask(user.id, { id, parentId: id });
      expect(res.statusCode).toBe(400);
      expect(res.body()).toMatchObject({ code: "invalid_parent" });
      expect(storedRows).toHaveLength(0);
    });

    it.each([
      ["an unknown id", randomUUID()],
      ["a value that isn't a UUID", "not-a-uuid"],
      ["an empty string", ""],
    ])("rejects %s", async (_, parentId) => {
      const user = await seedUser();
      const { res, storedRows } = await createSubtask(user.id, { id: randomUUID(), parentId });
      expect(res.statusCode).toBe(400);
      expect(res.body()).toMatchObject({ code: "invalid_parent" });
      expect(storedRows).toHaveLength(0);
    });

    it("rejects another user's task", async () => {
      const user = await seedUser();
      const otherUser = await seedUser();
      const otherUsersTask = await seedTask(otherUser.id, { dueDate: new Date("2027-01-15") });
      const { res, storedRows } = await createSubtask(user.id, { id: randomUUID(), parentId: otherUsersTask.id });
      expect(res.statusCode).toBe(400);
      expect(res.body()).toMatchObject({ code: "invalid_parent" });
      expect(storedRows).toHaveLength(0);
    });
  });
});

describe("POST /api/tasks/:id/split", () => {
  it("creates parent and sibling, updates original parentId, returns all three", async () => {
    const user = await seedUser();
    const original = await seedTask(user.id, { title: "Original" });

    const handler = createTasksHandler(db, user.id);
    const res = await handle(
      handler,
      "POST",
      `/api/tasks/${original.id}/split`,
      JSON.stringify({ title: "Parent group" })
    );

    expect(res.statusCode).toBe(200);
    const body = res.body() as {
      parent: { id: string; title: string };
      original: { id: string; parentId: string };
      sibling: { id: string; parentId: string };
    };

    expect(body.parent.title).toBe("Parent group");
    expect(body.original.id).toBe(original.id);
    expect(body.original.parentId).toBe(body.parent.id);
    expect(body.sibling.parentId).toBe(body.parent.id);

    const allRows = await db.select().from(tasksTable).where(eq(tasksTable.userId, user.id));
    expect(allRows).toHaveLength(3);
  });

  it("returns 404 for an unknown task id", async () => {
    const user = await seedUser();
    const handler = createTasksHandler(db, user.id);
    const res = await handle(
      handler,
      "POST",
      `/api/tasks/${randomUUID()}/split`,
      JSON.stringify({ title: "Irrelevant" })
    );
    expect(res.statusCode).toBe(404);
  });

  it("returns 400 when split title is empty", async () => {
    const user = await seedUser();
    const original = await seedTask(user.id, { title: "Original" });
    const handler = createTasksHandler(db, user.id);
    const res = await handle(handler, "POST", `/api/tasks/${original.id}/split`, JSON.stringify({ title: "" }));
    expect(res.statusCode).toBe(400);
    expect((res.body() as { error: string }).error).toBe("Title is required");
  });

  it("returns 400 when split title is whitespace only", async () => {
    const user = await seedUser();
    const original = await seedTask(user.id, { title: "Original" });
    const handler = createTasksHandler(db, user.id);
    const res = await handle(handler, "POST", `/api/tasks/${original.id}/split`, JSON.stringify({ title: "   " }));
    expect(res.statusCode).toBe(400);
    expect((res.body() as { error: string }).error).toBe("Title is required");
  });
});

describe("POST /api/tasks/:id/snooze", () => {
  it("sets lastSuggestedAt and returns the updated task", async () => {
    const user = await seedUser();
    const task = await seedTask(user.id, { title: "Water plants" });

    const handler = createTasksHandler(db, user.id);
    const res = await handle(handler, "POST", `/api/tasks/${task.id}/snooze`);

    expect(res.statusCode).toBe(200);
    const body = res.body() as { id: string; lastSuggestedAt: string; priority: number };
    expect(body.id).toBe(task.id);
    expect(body.lastSuggestedAt).not.toBeNull();
    expect(body.priority).toBe(task.priority);
  });

  it("reverts an in-progress task's status to pending", async () => {
    const user = await seedUser();
    const task = await seedTask(user.id, { title: "Ring the bike shop", status: "in_progress" });

    const handler = createTasksHandler(db, user.id);
    const res = await handle(handler, "POST", `/api/tasks/${task.id}/snooze`);

    expect(res.statusCode).toBe(200);
    const body = res.body() as { status: string };
    expect(body.status).toBe("pending");
  });

  it("leaves a pending task's status untouched", async () => {
    const user = await seedUser();
    const task = await seedTask(user.id, { title: "Water plants", status: "pending" });

    const handler = createTasksHandler(db, user.id);
    const res = await handle(handler, "POST", `/api/tasks/${task.id}/snooze`);

    expect(res.statusCode).toBe(200);
    const body = res.body() as { status: string };
    expect(body.status).toBe("pending");
  });

  it("returns 404 for an unknown task id", async () => {
    const user = await seedUser();
    const handler = createTasksHandler(db, user.id);
    const res = await handle(handler, "POST", `/api/tasks/${randomUUID()}/snooze`);
    expect(res.statusCode).toBe(404);
  });
});

describe("PUT /api/tasks/:id", () => {
  it("updates status and returns no auto-completed ancestors for a plain change", async () => {
    const user = await seedUser();
    const task = await seedTask(user.id, { title: "Solo task" });

    const handler = createTasksHandler(db, user.id);
    const res = await handle(
      handler,
      "PUT",
      `/api/tasks/${task.id}`,
      JSON.stringify({ status: "in_progress" })
    );

    expect(res.statusCode).toBe(200);
    const body = res.body() as { task: { id: string; status: string }; autoCompletedAncestors: unknown[] };
    expect(body.task.id).toBe(task.id);
    expect(body.task.status).toBe("in_progress");
    expect(body.autoCompletedAncestors).toEqual([]);
  });

  it("returns 404 for an unknown task id", async () => {
    const user = await seedUser();
    const handler = createTasksHandler(db, user.id);
    const res = await handle(handler, "PUT", `/api/tasks/${randomUUID()}`, JSON.stringify({ status: "completed" }));
    expect(res.statusCode).toBe(404);
  });

  it("returns 400 for an invalid status", async () => {
    const user = await seedUser();
    const task = await seedTask(user.id, { title: "Task" });
    const handler = createTasksHandler(db, user.id);
    const res = await handle(handler, "PUT", `/api/tasks/${task.id}`, JSON.stringify({ status: "bogus" }));
    expect(res.statusCode).toBe(400);
  });

  it("completing the last incomplete child auto-completes the parent", async () => {
    const user = await seedUser();
    const parent = await seedTask(user.id, { title: "Home Renovation" });
    const doneSibling = await seedTask(user.id, { title: "Paint fence", parentId: parent.id, status: "completed" });
    const lastChild = await seedTask(user.id, { title: "Fix gate", parentId: parent.id });

    const handler = createTasksHandler(db, user.id);
    const res = await handle(
      handler,
      "PUT",
      `/api/tasks/${lastChild.id}`,
      JSON.stringify({ status: "completed" })
    );

    expect(res.statusCode).toBe(200);
    const body = res.body() as { task: { id: string }; autoCompletedAncestors: { id: string; status: string }[] };
    expect(body.autoCompletedAncestors).toHaveLength(1);
    expect(body.autoCompletedAncestors[0]!.id).toBe(parent.id);
    expect(body.autoCompletedAncestors[0]!.status).toBe("completed");

    const [parentRow] = await db.select().from(tasksTable).where(eq(tasksTable.id, parent.id));
    expect(parentRow!.status).toBe("completed");
    const [doneSiblingRow] = await db.select().from(tasksTable).where(eq(tasksTable.id, doneSibling.id));
    expect(doneSiblingRow!.status).toBe("completed");
  });

  it("completing the last remaining subproject under a project cascades two levels", async () => {
    const user = await seedUser();
    const project = await seedTask(user.id, { title: "Home Renovation" });
    await seedTask(user.id, { title: "Kitchen", parentId: project.id, status: "completed" });
    const subproject = await seedTask(user.id, { title: "Garden", parentId: project.id });
    const lastLeaf = await seedTask(user.id, { title: "Plant tulips", parentId: subproject.id });

    const handler = createTasksHandler(db, user.id);
    const res = await handle(
      handler,
      "PUT",
      `/api/tasks/${lastLeaf.id}`,
      JSON.stringify({ status: "completed" })
    );

    expect(res.statusCode).toBe(200);
    const body = res.body() as { autoCompletedAncestors: { id: string }[] };
    expect(body.autoCompletedAncestors.map((a) => a.id).sort()).toEqual([project.id, subproject.id].sort());

    const [subprojectRow] = await db.select().from(tasksTable).where(eq(tasksTable.id, subproject.id));
    expect(subprojectRow!.status).toBe("completed");
    const [projectRow] = await db.select().from(tasksTable).where(eq(tasksTable.id, project.id));
    expect(projectRow!.status).toBe("completed");
  });

  it("does not cascade when the parent has an incomplete sibling task", async () => {
    const user = await seedUser();
    const parent = await seedTask(user.id, { title: "Home Renovation" });
    const completingChild = await seedTask(user.id, { title: "Fix gate", parentId: parent.id });
    await seedTask(user.id, { title: "Paint fence", parentId: parent.id, status: "pending" });

    const handler = createTasksHandler(db, user.id);
    const res = await handle(
      handler,
      "PUT",
      `/api/tasks/${completingChild.id}`,
      JSON.stringify({ status: "completed" })
    );

    expect(res.statusCode).toBe(200);
    const body = res.body() as { autoCompletedAncestors: unknown[] };
    expect(body.autoCompletedAncestors).toEqual([]);

    const [parentRow] = await db.select().from(tasksTable).where(eq(tasksTable.id, parent.id));
    expect(parentRow!.status).not.toBe("completed");
  });

  it("auto-completes a priority-10 (ongoing/recurring) parent uniformly, same as any other", async () => {
    const user = await seedUser();
    const parent = await seedTask(user.id, { title: "Ongoing garden upkeep", priority: 10 });
    const lastChild = await seedTask(user.id, { title: "Water plants", parentId: parent.id });

    const handler = createTasksHandler(db, user.id);
    const res = await handle(
      handler,
      "PUT",
      `/api/tasks/${lastChild.id}`,
      JSON.stringify({ status: "completed" })
    );

    expect(res.statusCode).toBe(200);
    const body = res.body() as { autoCompletedAncestors: { id: string }[] };
    expect(body.autoCompletedAncestors).toHaveLength(1);
    expect(body.autoCompletedAncestors[0]!.id).toBe(parent.id);

    const [parentRow] = await db.select().from(tasksTable).where(eq(tasksTable.id, parent.id));
    expect(parentRow!.status).toBe("completed");
  });
});

describe("DELETE /api/tasks/:id", () => {
  it("deletes a leaf task with no children", async () => {
    const user = await seedUser();
    const task = await seedTask(user.id, { title: "Solo task" });

    const handler = createTasksHandler(db, user.id);
    const res = await handle(handler, "DELETE", `/api/tasks/${task.id}`);

    expect(res.statusCode).toBe(204);
    const rows = await db.select().from(tasksTable).where(eq(tasksTable.id, task.id));
    expect(rows).toHaveLength(0);
  });

  it("returns 404 for an unknown task id", async () => {
    const user = await seedUser();
    const handler = createTasksHandler(db, user.id);
    const res = await handle(handler, "DELETE", `/api/tasks/${randomUUID()}`);
    expect(res.statusCode).toBe(404);
  });

  it("returns 404 for another user's task, and leaves it alone", async () => {
    const user = await seedUser();
    const otherUser = await seedUser();
    const otherUsersTask = await seedTask(otherUser.id);

    const res = await handle(createTasksHandler(db, user.id), "DELETE", `/api/tasks/${otherUsersTask.id}`);

    expect(res.statusCode).toBe(404);
    expect(await db.select().from(tasksTable).where(eq(tasksTable.id, otherUsersTask.id))).toHaveLength(1);
  });

  it("reparents direct children to null when childAction is reparent", async () => {
    const user = await seedUser();
    const parent = await seedTask(user.id, { title: "Parent" });
    const child = await seedTask(user.id, { title: "Child", parentId: parent.id });
    const grandchild = await seedTask(user.id, { title: "Grandchild", parentId: child.id });

    const handler = createTasksHandler(db, user.id);
    const res = await handle(
      handler,
      "DELETE",
      `/api/tasks/${parent.id}`,
      JSON.stringify({ childAction: "reparent" })
    );

    expect(res.statusCode).toBe(204);
    const [parentRow] = await db.select().from(tasksTable).where(eq(tasksTable.id, parent.id));
    expect(parentRow).toBeUndefined();

    const [childRow] = await db.select().from(tasksTable).where(eq(tasksTable.id, child.id));
    expect(childRow!.parentId).toBeNull();

    const [grandchildRow] = await db.select().from(tasksTable).where(eq(tasksTable.id, grandchild.id));
    expect(grandchildRow!.parentId).toBe(child.id);
  });

  describe("keeping subtasks that inherited values", () => {
    const projectDueDate = new Date("2027-03-01");

    async function deleteKeepingSubtasks(userId: string, taskId: string) {
      const handler = createTasksHandler(db, userId);
      const res = await handle(handler, "DELETE", `/api/tasks/${taskId}`, JSON.stringify({ childAction: "reparent" }));
      expect(res.statusCode).toBe(204);
    }

    async function storedTask(taskId: string) {
      const [row] = await db.select().from(tasksTable).where(eq(tasksTable.id, taskId));
      return row!;
    }

    async function storedDueDate(taskId: string) {
      return (await storedTask(taskId)).dueDate;
    }

    it("gives them the deleted task's due date as their own", async () => {
      const user = await seedUser();
      const project = await seedTask(user.id, { dueDate: projectDueDate });
      const child = await seedTask(user.id, { parentId: project.id, priority: 1 });

      await deleteKeepingSubtasks(user.id, project.id);

      expect(await storedDueDate(child.id)).toEqual(projectDueDate);
    });

    it("gives them a due date the deleted task itself inherited", async () => {
      const user = await seedUser();
      const project = await seedTask(user.id, { dueDate: projectDueDate });
      const subproject = await seedTask(user.id, { parentId: project.id });
      const section = await seedTask(user.id, { parentId: subproject.id });
      const child = await seedTask(user.id, { parentId: section.id });

      await deleteKeepingSubtasks(user.id, section.id);

      expect(await storedDueDate(child.id)).toEqual(projectDueDate);
    });

    it("leaves a subtask's own due date alone", async () => {
      const user = await seedUser();
      const ownDueDate = new Date("2027-02-01");
      const project = await seedTask(user.id, { dueDate: projectDueDate });
      const child = await seedTask(user.id, { parentId: project.id, dueDate: ownDueDate });

      await deleteKeepingSubtasks(user.id, project.id);

      expect(await storedDueDate(child.id)).toEqual(ownDueDate);
    });

    it("leaves deeper subtasks to inherit it from the kept ones", async () => {
      const user = await seedUser();
      const project = await seedTask(user.id, { dueDate: projectDueDate });
      const child = await seedTask(user.id, { parentId: project.id });
      const grandchild = await seedTask(user.id, { parentId: child.id, priority: 1 });

      await deleteKeepingSubtasks(user.id, project.id);

      expect(await storedDueDate(child.id)).toEqual(projectDueDate);
      expect(await storedDueDate(grandchild.id)).toBeNull();
    });

    it("sets no due date when there was none to inherit", async () => {
      const user = await seedUser();
      const project = await seedTask(user.id);
      const child = await seedTask(user.id, { parentId: project.id });

      await deleteKeepingSubtasks(user.id, project.id);

      expect(await storedDueDate(child.id)).toBeNull();
    });

    it("gives them the deleted task's context as their own", async () => {
      const user = await seedUser();
      const garden = await seedContext(user.id, "Garden");
      const project = await seedTask(user.id, { contextId: garden.id });
      const child = await seedTask(user.id, { parentId: project.id });

      await deleteKeepingSubtasks(user.id, project.id);

      expect(await storedTask(child.id)).toMatchObject({ parentId: null, contextId: garden.id });
    });

    it("finds each inherited value at its own level", async () => {
      const user = await seedUser();
      const garden = await seedContext(user.id, "Garden");
      const project = await seedTask(user.id, { contextId: garden.id });
      const section = await seedTask(user.id, { parentId: project.id, dueDate: projectDueDate });
      const child = await seedTask(user.id, { parentId: section.id });

      await deleteKeepingSubtasks(user.id, section.id);

      expect(await storedTask(child.id)).toMatchObject({ contextId: garden.id, dueDate: projectDueDate });
    });

    it("leaves a subtask's own context alone, while it still gets the due date", async () => {
      const user = await seedUser();
      const garden = await seedContext(user.id, "Garden");
      const kitchen = await seedContext(user.id, "Kitchen");
      const project = await seedTask(user.id, { contextId: garden.id, dueDate: projectDueDate });
      const child = await seedTask(user.id, { parentId: project.id, contextId: kitchen.id });
      const sibling = await seedTask(user.id, { parentId: project.id });

      await deleteKeepingSubtasks(user.id, project.id);

      expect(await storedTask(child.id)).toMatchObject({ contextId: kitchen.id, dueDate: projectDueDate });
      expect(await storedTask(sibling.id)).toMatchObject({ contextId: garden.id, dueDate: projectDueDate });
    });
  });

  it("defaults to reparent when the task has children and no childAction is supplied", async () => {
    const user = await seedUser();
    const parent = await seedTask(user.id, { title: "Parent" });
    const child = await seedTask(user.id, { title: "Child", parentId: parent.id });

    const handler = createTasksHandler(db, user.id);
    const res = await handle(handler, "DELETE", `/api/tasks/${parent.id}`);

    expect(res.statusCode).toBe(204);
    const [childRow] = await db.select().from(tasksTable).where(eq(tasksTable.id, child.id));
    expect(childRow!.parentId).toBeNull();
  });

  it("recursively deletes all descendants when childAction is delete", async () => {
    const user = await seedUser();
    const parent = await seedTask(user.id, { title: "Parent" });
    const child = await seedTask(user.id, { title: "Child", parentId: parent.id });
    const grandchild = await seedTask(user.id, { title: "Grandchild", parentId: child.id });

    const handler = createTasksHandler(db, user.id);
    const res = await handle(
      handler,
      "DELETE",
      `/api/tasks/${parent.id}`,
      JSON.stringify({ childAction: "delete" })
    );

    expect(res.statusCode).toBe(204);
    const remaining = await db.select().from(tasksTable).where(eq(tasksTable.userId, user.id));
    expect(remaining).toHaveLength(0);
    expect(remaining.map((r) => r.id)).not.toContain(child.id);
    expect(remaining.map((r) => r.id)).not.toContain(grandchild.id);
  });

  it("returns 400 for an invalid childAction", async () => {
    const user = await seedUser();
    const task = await seedTask(user.id, { title: "Task" });
    const handler = createTasksHandler(db, user.id);
    const res = await handle(handler, "DELETE", `/api/tasks/${task.id}`, JSON.stringify({ childAction: "bogus" }));
    expect(res.statusCode).toBe(400);
  });
});
