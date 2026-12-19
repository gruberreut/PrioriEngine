import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { groupTasksByParent, queryTasks, toTaskResponses } from "../../src/db/queries.js";
import { clearAll, db, seedTask, seedUser } from "../helpers/db.js";

beforeEach(async () => {
  await clearAll();
});

describe("queryTasks", () => {
  it("returns only tasks belonging to the given user", async () => {
    const user = await seedUser();
    const other = await seedUser();
    const t1 = await seedTask(user.id, { title: "My task" });
    await seedTask(other.id, { title: "Other user task" });

    const rows = await queryTasks(db, user.id);
    expect(rows).toHaveLength(1);
    expect(rows[0]!.id).toBe(t1.id);
  });

  it("returns empty array when user has no tasks", async () => {
    const user = await seedUser();
    const rows = await queryTasks(db, user.id);
    expect(rows).toHaveLength(0);
  });

  it("filters by status when given", async () => {
    const user = await seedUser();
    await seedTask(user.id, { title: "Pending task", status: "pending" });
    const active = await seedTask(user.id, { title: "Active task", status: "in_progress" });

    const rows = await queryTasks(db, user.id, { status: "in_progress" });
    expect(rows).toHaveLength(1);
    expect(rows[0]!.id).toBe(active.id);
  });

  it("marks hasChildren true for a task with children and false for a leaf", async () => {
    const user = await seedUser();
    const parent = await seedTask(user.id, { title: "Parent" });
    await seedTask(user.id, { title: "Child", parentId: parent.id });

    const rows = await queryTasks(db, user.id);
    const parentRow = rows.find((r) => r.id === parent.id)!;
    const childRow = rows.find((r) => r.title === "Child")!;
    expect(parentRow.hasChildren).toBe(true);
    expect(childRow.hasChildren).toBe(false);
  });
});

describe("groupTasksByParent", () => {
  it("groups rows by parentId, keyed by null for roots", () => {
    const rows = [
      { id: "a", parentId: null },
      { id: "b", parentId: "a" },
      { id: "c", parentId: "a" },
      { id: "d", parentId: null },
    ];

    const grouped = groupTasksByParent(rows);

    expect(grouped.get(null)).toEqual([
      { id: "a", parentId: null },
      { id: "d", parentId: null },
    ]);
    expect(grouped.get("a")).toEqual([
      { id: "b", parentId: "a" },
      { id: "c", parentId: "a" },
    ]);
  });

  it("returns an empty map for an empty input", () => {
    expect(groupTasksByParent([]).size).toBe(0);
  });
});

describe("toTaskResponses", () => {
  const dueDate = new Date("2027-03-01");

  it("skips ancestors without a value", async () => {
    const user = await seedUser();
    const project = await seedTask(user.id, { dueDate });
    const subproject = await seedTask(user.id, { parentId: project.id });
    const child = await seedTask(user.id, { parentId: subproject.id });
    expect(toTaskResponses([child], [project, subproject, child])[0]!.inheritedDueDate).toEqual(dueDate);
  });

  it("inherits nothing with no parent, or a parent that isn't in the list", async () => {
    const user = await seedUser();
    const project = await seedTask(user.id, { dueDate });
    const orphan = await seedTask(user.id, { parentId: randomUUID() });
    const responses = toTaskResponses([project, orphan], [project, orphan]);
    expect(responses.map((response) => response.inheritedDueDate)).toEqual([null, null]);
  });

  it("inherits nothing from a parent cycle with no value", async () => {
    const user = await seedUser();
    const firstId = randomUUID();
    const second = await seedTask(user.id, { parentId: firstId });
    const first = await seedTask(user.id, { id: firstId, parentId: second.id });
    expect(toTaskResponses([first], [first, second])[0]!.inheritedDueDate).toBeNull();
  });
});
