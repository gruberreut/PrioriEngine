import { existsSync, readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { basename, join } from "node:path";
import { describe, expect, it } from "vitest";

// Checks the Storybook rules in apps/web/AGENTS.md § Storybook that can be read
// from the files.

const srcDir = fileURLToPath(new URL(".", import.meta.url));
const COMPONENT_DIRS = ["components", "entity", "features"];

const componentFiles = COMPONENT_DIRS.flatMap((dir) =>
  readdirSync(join(srcDir, dir), { recursive: true, encoding: "utf-8" })
    .filter((file) => /(^|\/)[A-Z][^/.]*\.tsx$/.test(file))
    .map((file) => join(dir, file))
);

const storyFileOf = (componentFile: string) => componentFile.replace(/\.tsx$/, ".stories.tsx");
const hasStories = (componentFile: string) => existsSync(join(srcDir, storyFileOf(componentFile)));
const read = (file: string) => readFileSync(join(srcDir, file), "utf-8");

function allowedTitle(componentFile: string): RegExp {
  const name = basename(componentFile, ".tsx");
  const [topDir, feature] = componentFile.split("/");
  if (topDir === "components") return new RegExp(`^Atomic/([A-Z]\\w*/)?${name}$`);
  if (topDir === "entity") return new RegExp(`^Entity/${name}$`);
  return new RegExp(`^Features/${feature}/${name}$`, "i");
}

function callbackProps(componentSource: string): string[] {
  return [...new Set([...componentSource.matchAll(/^ {2}(on[A-Z]\w*)\??:/gm)].map((match) => match[1]))];
}

describe("Storybook rules (apps/web/AGENTS.md § Storybook)", () => {
  it("finds the components", () => {
    expect(componentFiles.length).toBeGreaterThan(0);
  });

  it.each(componentFiles.filter((file) => !/(Page|Container)\.tsx$/.test(file)))("%s has stories", (file) => {
    expect(hasStories(file), `Add ${storyFileOf(file)}. Only Pages and Containers may go without stories.`).toBe(true);
  });

  describe.each(componentFiles.filter(hasStories))("stories of %s", (file) => {
    const stories = read(storyFileOf(file));

    it("have a title in the right group", () => {
      const title = /const meta\b[\s\S]*?title: "([^"]*)"/.exec(stories)?.[1];
      expect(title, "Title it Atomic/<Component>, Entity/<Component> or Features/<Feature>/<Component>.").toMatch(
        allowedTitle(file)
      );
    });

    const hasProps = new RegExp(`function ${basename(file, ".tsx")}(<[^(]*>)?\\(\\s*[^)\\s]`).test(read(file));
    it.runIf(hasProps && !/(Page|Container)\.tsx$/.test(file))("start with a story that uses defaultArgs", () => {
      expect(stories, "Declare defaultArgs near the top of the file.").toMatch(/^const defaultArgs\b/m);
      const firstStory = /^export const [A-Z][\s\S]*?^\};?/m.exec(stories)?.[0];
      expect(firstStory, "Give the first story `args: defaultArgs`.").toMatch(/\bargs: defaultArgs\b/);
    });

    it("show every callback in the actions panel", () => {
      const unwired = callbackProps(read(file)).filter(
        (callback) => !new RegExp(`\\b${callback}: (\\{ action:|fn\\()`).test(stories)
      );
      expect(unwired, 'Add each to argTypes in meta: onChange: { action: "onChange" }.').toEqual([]);
    });

    it("don't copy a control into useState", () => {
      expect(stories, "The control would stop updating the component: use useArgs instead.").not.toMatch(
        /useState(<[^>]*>)?\(\s*args\b/
      );
    });
  });
});
