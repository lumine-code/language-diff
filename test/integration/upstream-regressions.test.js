const { describe, beforeEach, afterEach, it } = require("node:test");
const assert = require("node:assert/strict");
describe("Diff upstream parser regressions", () => {
  let editor;

  beforeEach(async () => {
    await lumine.packages.activatePackage("language-diff");
    editor = await lumine.workspace.open();
    editor.setGrammar(lumine.grammars.grammarForScopeName("source.diff"));
  });

  afterEach(() => editor?.destroy());

  it("parses and highlights both sides of a Git binary patch", async () => {
    editor.setText(
      "diff --git a/test.bin b/test.bin\n" +
        "index 6a635bd..524932a 100644\n" +
        "GIT binary patch\nliteral 4\nLcmZQzU|;|M00aO5\n\n" +
        "literal 0\nHcmV?d00001\n\n",
    );
    assert.equal(await editor.whenGrammarSettled(), true);
    const root = editor.getSyntaxNodeAtBufferPosition([0, 0], (node) => !node.parent);
    assert.equal(root.hasError, false);
    assert.equal(root.descendantsOfType("binary_patch").length, 1);
    assert.ok(
      editor
        .scopeDescriptorForBufferPosition([4, 0])
        .getScopesArray()
        .includes("markup.inserted.diff"),
    );
    assert.ok(
      editor
        .scopeDescriptorForBufferPosition([7, 0])
        .getScopesArray()
        .includes("markup.deleted.diff"),
    );
  });

  it("parses normal diff change markers and directional lines", async () => {
    editor.setText("1c1\n< old\n---\n> new\n");
    assert.equal(await editor.whenGrammarSettled(), true);
    const root = editor.getSyntaxNodeAtBufferPosition([0, 0], (node) => !node.parent);
    assert.equal(root.hasError, false);
    assert.ok(
      editor
        .scopeDescriptorForBufferPosition([1, 2])
        .getScopesArray()
        .includes("markup.deleted.diff"),
    );
    assert.ok(
      editor
        .scopeDescriptorForBufferPosition([3, 2])
        .getScopesArray()
        .includes("markup.inserted.diff"),
    );
  });
});
