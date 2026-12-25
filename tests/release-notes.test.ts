import assert from "node:assert/strict";
import test from "node:test";
import { createElement, useState, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ReleaseNotes } from "../src/components/release-notes";

test("release notes render GitHub Markdown without executing embedded HTML or unsafe URLs", () => {
  const text =
    "# Changes\n\n- **Fixed** `apiVersion`\n\n[Details](https://github.com/turboism/Turboism)\n\n| Format | Included |\n| --- | --- |\n| ZIP | GraalJS |\n\n```js\nconst ready = true;\n```\n\n<script>alert(1)</script>\n\n[unsafe](javascript:alert)";
  const html = renderToStaticMarkup(createElement(ReleaseNotes, { text, language: "en" }));
  assert.match(html, /data-notes-language="en"/);
  assert.match(html, /<h3>Changes<\/h3>/);
  assert.match(html, /<li><strong>Fixed<\/strong> <code>apiVersion<\/code><\/li>/);
  assert.match(html, /<a href="https:\/\/github.com\/turboism\/Turboism">Details<\/a>/);
  assert.match(html, /<table>/);
  assert.match(html, /<td>GraalJS<\/td>/);
  assert.match(html, /<pre><code class="language-js">const ready = true;/);
  assert.doesNotMatch(html, /<h1>|<script>|javascript:/);
});

test("ReleaseNotes is wrapped in React.memo and hoists static remarkPlugins and components references", () => {
  const memoComponent = ReleaseNotes as unknown as {
    $$typeof?: symbol;
    type?: (props: { text: string; language: string; className?: string }) => ReactElement<{
      children: ReactElement<{ remarkPlugins: unknown; components: unknown }>;
    }>;
  };
  assert.equal(memoComponent.$$typeof, Symbol.for("react.memo"));
  assert.equal(typeof memoComponent.type, "function");

  const first = memoComponent.type!({ text: "### One", language: "en", className: "md" });
  const second = memoComponent.type!({ text: "### Two", language: "ja", className: "md" });

  assert.strictEqual(
    first.props.children.props.remarkPlugins,
    second.props.children.props.remarkPlugins,
    "remarkPlugins should be a hoisted module-level constant",
  );
  assert.strictEqual(
    first.props.children.props.components,
    second.props.children.props.components,
    "components map should be a hoisted module-level constant",
  );
});

test("re-rendering a parent with unchanged ReleaseNotes props does not re-execute markdown parsing", async () => {
  // Minimal DOM implementation sufficient for React 19 createRoot reconciliation in Node.
  class MiniNode {
    nodeType: number;
    nodeName: string;
    tagName?: string;
    ownerDocument: MiniDocument | null = null;
    parentNode: MiniNode | null = null;
    childNodes: MiniNode[] = [];
    attributes = new Map<string, string>();
    style: Record<string, string> = {};
    namespaceURI = "http://www.w3.org/1999/xhtml";
    private _text = "";

    constructor(nodeType: number, nodeName: string, doc: MiniDocument | null) {
      this.nodeType = nodeType;
      this.nodeName = nodeName;
      if (nodeType === 1) this.tagName = nodeName;
      this.ownerDocument = doc;
    }

    get firstChild() {
      return this.childNodes[0] ?? null;
    }
    get lastChild() {
      return this.childNodes[this.childNodes.length - 1] ?? null;
    }
    get nextSibling(): MiniNode | null {
      if (!this.parentNode) return null;
      const idx = this.parentNode.childNodes.indexOf(this);
      return idx >= 0 ? (this.parentNode.childNodes[idx + 1] ?? null) : null;
    }
    get nodeValue() {
      return this._text;
    }
    set nodeValue(val: string) {
      this._text = String(val ?? "");
    }
    get textContent(): string {
      if (this.nodeType === 3) return this._text;
      return this.childNodes.map((child) => child.textContent).join("");
    }
    set textContent(val: string) {
      this.childNodes = [];
      if (val) {
        this.appendChild(new MiniNode(3, "#text", this.ownerDocument));
        this.childNodes[0].nodeValue = String(val);
      }
    }
    appendChild(child: MiniNode) {
      if (child.parentNode) child.parentNode.removeChild(child);
      child.parentNode = this;
      this.childNodes.push(child);
      return child;
    }
    insertBefore(child: MiniNode, ref: MiniNode | null) {
      if (!ref) return this.appendChild(child);
      if (child.parentNode) child.parentNode.removeChild(child);
      const idx = this.childNodes.indexOf(ref);
      child.parentNode = this;
      if (idx >= 0) this.childNodes.splice(idx, 0, child);
      else this.childNodes.push(child);
      return child;
    }
    removeChild(child: MiniNode) {
      const idx = this.childNodes.indexOf(child);
      if (idx >= 0) {
        this.childNodes.splice(idx, 1);
        child.parentNode = null;
      }
      return child;
    }
    setAttribute(name: string, value: string) {
      this.attributes.set(name, String(value));
    }
    removeAttribute(name: string) {
      this.attributes.delete(name);
    }
    addEventListener() {}
    removeEventListener() {}
  }

  class MiniDocument extends MiniNode {
    documentElement: MiniNode;
    body: MiniNode;
    activeElement: MiniNode | null = null;
    defaultView: unknown = null;
    constructor() {
      super(9, "#document", null);
      this.documentElement = new MiniNode(1, "HTML", this);
      this.body = new MiniNode(1, "BODY", this);
      this.documentElement.appendChild(this.body);
      this.appendChild(this.documentElement);
    }
    createElement(tag: string) {
      return new MiniNode(1, tag.toUpperCase(), this);
    }
    createElementNS(_ns: string, tag: string) {
      return new MiniNode(1, tag.toUpperCase(), this);
    }
    createTextNode(text: string) {
      const node = new MiniNode(3, "#text", this);
      node.nodeValue = text;
      return node;
    }
    createComment(text: string) {
      const node = new MiniNode(8, "#comment", this);
      node.nodeValue = text;
      return node;
    }
  }

  const prevWindow = (globalThis as Record<string, unknown>).window;
  const prevDocument = (globalThis as Record<string, unknown>).document;
  const prevActEnv = (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT;
  const prevIframe = (globalThis as Record<string, unknown>).HTMLIFrameElement;

  const doc = new MiniDocument();
  const HTMLIFrameElementCtor = class HTMLIFrameElement {};
  const win = {
    document: doc,
    HTMLIFrameElement: HTMLIFrameElementCtor,
    addEventListener() {},
    removeEventListener() {},
  };
  doc.defaultView = win;
  (globalThis as Record<string, unknown>).window = win;
  (globalThis as Record<string, unknown>).document = doc;
  (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
  (globalThis as Record<string, unknown>).HTMLIFrameElement = HTMLIFrameElementCtor;

  const memoReleaseNotes = ReleaseNotes as unknown as {
    type: (props: { text: string; language: string; className?: string }) => ReactElement;
  };
  const originalRender = memoReleaseNotes.type;

  try {
    const { act } = await import("react");
    const { createRoot } = await import("react-dom/client");

    let parentRenders = 0;
    let notesExecutions = 0;
    let triggerUnrelatedUpdate!: () => void;
    let updateNotesText!: (next: string) => void;

    memoReleaseNotes.type = function SpyReleaseNotes(props) {
      notesExecutions += 1;
      return originalRender(props);
    };

    function ParentHarness() {
      parentRenders += 1;
      const [unrelatedTick, setUnrelatedTick] = useState(0);
      const [notesText, setNotesText] = useState("# Release\n\n- **Fast** markdown");

      triggerUnrelatedUpdate = () => setUnrelatedTick((n) => n + 1);
      updateNotesText = (next: string) => setNotesText(next);

      return createElement(
        "section",
        { "data-tick": String(unrelatedTick) },
        createElement(ReleaseNotes, { text: notesText, language: "en", className: "md" }),
      );
    }

    const container = doc.createElement("div");
    doc.body.appendChild(container);
    const root = createRoot(container as unknown as Element);

    await act(async () => {
      root.render(createElement(ParentHarness));
    });
    assert.equal(parentRenders, 1);
    assert.equal(notesExecutions, 1);
    assert.match(container.textContent, /Release/);

    // Simulate unrelated state updates (ResizeObserver, mirror probe, expand/collapse, count polling)
    await act(async () => {
      triggerUnrelatedUpdate();
    });
    await act(async () => {
      triggerUnrelatedUpdate();
    });
    await act(async () => {
      triggerUnrelatedUpdate();
    });

    assert.equal(parentRenders, 4, "Parent should re-render on unrelated state updates");
    assert.equal(
      notesExecutions,
      1,
      "Memoized ReleaseNotes must not re-render or reparse markdown when props are unchanged",
    );

    // Changing notes text must still re-render ReleaseNotes
    await act(async () => {
      updateNotesText("# Release 2\n\n- Updated");
    });
    assert.equal(notesExecutions, 2, "ReleaseNotes should re-render when text prop changes");
    assert.match(container.textContent, /Release 2/);

    await act(async () => {
      root.unmount();
    });
  } finally {
    memoReleaseNotes.type = originalRender;
    if (prevWindow === undefined) delete (globalThis as Record<string, unknown>).window;
    else (globalThis as Record<string, unknown>).window = prevWindow;
    if (prevDocument === undefined) delete (globalThis as Record<string, unknown>).document;
    else (globalThis as Record<string, unknown>).document = prevDocument;
    if (prevActEnv === undefined)
      delete (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT;
    else (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = prevActEnv;
    if (prevIframe === undefined) delete (globalThis as Record<string, unknown>).HTMLIFrameElement;
    else (globalThis as Record<string, unknown>).HTMLIFrameElement = prevIframe;
  }
});
