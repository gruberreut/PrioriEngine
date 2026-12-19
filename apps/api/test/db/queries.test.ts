import { beforeEach, describe, expect, it } from "vitest";
import { findInheritedDueDate, groupTasksByParent, queryTasks } from "../../src/db/queries.js";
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

describe("findInheritedDueDate", () => {
  const dueDate = new Date("2027-03-01");

  it("skips ancestors without a due date", () => {
    const project = { id: "project", parentId: null, dueDate };
    const subproject = { id: "subproject", parentId: "project", dueDate: null };
    expect(findInheritedDueDate({ parentId: "subproject" }, [project, subproject])).toEqual(dueDate);
  });

  it("returns null for a task with no parent, or a parent that isn't in the list", () => {
    expect(findInheritedDueDate({ parentId: null }, [])).toBeNull();
    expect(findInheritedDueDate({ parentId: "missing" }, [])).toBeNull();
  });

  it("returns null for a parent cycle with no due date", () => {
    const first = { id: "first", parentId: "second", dueDate: null };
    const second = { id: "second", parentId: "first", dueDate: null };
    expect(findInheritedDueDate({ parentId: "first" }, [first, second])).toBeNull();
  });
});
