import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import {
  createModelFromHtml,
  Editor,
  exportContent,
  redo,
  undo,
} from "roosterjs-content-model-core";
import {
  clearFormat,
  editTable,
  getFormatState,
  insertLink,
  insertTable,
  removeLink,
  setHeadingLevel,
  setImageAltText,
  setIndentation,
  toggleBlockQuote,
  toggleBold,
  toggleBullet,
  toggleCode,
  toggleItalic,
  toggleNumbering,
  toggleStrikethrough,
  toggleUnderline,
} from "roosterjs-content-model-api";
import {
  addSegment,
  createBr,
  createContentModelDocument,
  createFormatContainer,
  createImage,
  createParagraph,
  getOperationalBlocks,
  mergeModel,
  mutateBlock,
  unwrapBlock,
} from "roosterjs-content-model-dom";
import {
  AutoFormatPlugin,
  EditPlugin,
  HyperlinkPlugin,
  PastePlugin,
  ShortcutPlugin,
  TableEditPlugin,
} from "roosterjs-content-model-plugins";
import type {
  ContentModelFormatState,
  EditorPlugin,
  IEditor,
  TableOperation,
} from "roosterjs-content-model-types";
import { AstNode, isSafeHref } from "@/content/ast";
import {
  astToHtml,
  htmlToAst,
  outline,
  parseUntrustedHtml,
} from "@/content/editor-html";
import { uploadImage } from "./admin-api";
import styles from "./admin.module.scss";

export interface RichTextHandle {
  /** The post's text, or undefined when it was not edited. */
  getChanges: () => AstNode[] | undefined;
  markSaved: () => void;
}
interface RichTextProps {
  /** Read once. Give the component a new `key` to load another post. */
  content: AstNode[];
  label: string;
  onEdit: () => void;
  onError: (message: string) => void;
  /** Called when the editor can't hold everything this post contains. */
  onLoss: () => void;
}

const COLOURS = [
  ["yellow", "Yellow"],
  ["green", "Green"],
  ["lightgreen", "Light green"],
  ["darkgreen", "Dark green"],
  ["lightblue", "Light blue"],
  ["lightsalmon", "Salmon"],
  ["red", "Red"],
];
const boxOf = (block: any) => /^box-([a-z]+)-/i.exec(block?.format?.id)?.[1];
const isContainer = (block: any) => block?.blockGroupType === "FormatContainer";
const isCodeBlock = (block: any) =>
  isContainer(block) && block.tagName === "pre";

/**
 * Puts the selected blocks in a container, or takes them out again. RoosterJS
 * only has this built in for quotes.
 */
const toggleContainer = (
  editor: IEditor,
  isMatch: (block: any) => boolean,
  tagName: "pre" | "div",
  format: Record<string, string>,
  /** Already inside a match: unwrap it, or change its format instead. */
  shouldUnwrap: (block: any) => boolean
) => {
  editor.focus();
  editor.formatContentModel((model) => {
    const found = getOperationalBlocks(
      model,
      tagName === "pre" ? ["FormatContainer"] : ["FormatContainer", "ListItem"],
      ["TableCell"],
      true,
      (group) => !isContainer(group) || isMatch(group)
    );
    if (!found.length) return false;
    if (found.every(({ block }) => isMatch(block))) {
      found.forEach(({ block, parent }) => {
        if (shouldUnwrap(block)) unwrapBlock(parent, block as any);
        else Object.assign((mutateBlock(block as any) as any).format, format);
      });
      return true;
    }
    const runs: { parent: any; blocks: any[] }[] = [];
    found.forEach(({ block, parent }) => {
      if (isMatch(block)) return;
      const run = runs[runs.length - 1];
      const before = run?.blocks[run.blocks.length - 1];
      const isNext =
        run?.parent === parent &&
        parent.blocks.indexOf(before) ===
          parent.blocks.indexOf(block as any) - 1;
      if (isNext) run.blocks.push(block);
      else runs.push({ parent, blocks: [block] });
    });
    runs.forEach(({ parent, blocks }) => {
      const container = createFormatContainer(tagName, format);
      container.blocks.push(...blocks);
      const group: any = mutateBlock(parent);
      const index = group.blocks.indexOf(blocks[0]);
      group.blocks.splice(index, blocks.length, container);
      // Leaves a line below to carry on writing outside the container.
      if (index === group.blocks.length - 1) {
        const line = createParagraph();
        line.segments.push(createBr());
        group.blocks.push(line);
      }
    });
    return true;
  });
};

const toggleCodeBlock = (editor: IEditor) =>
  toggleContainer(
    editor,
    isCodeBlock,
    "pre",
    { whiteSpace: "pre" },
    () => true
  );

const setColour = (editor: IEditor, colour: string) => {
  const id = `box-${colour}-${Date.now().toString(36)}`;
  toggleContainer(
    editor,
    (block) => isContainer(block) && !!boxOf(block),
    "div",
    { id },
    (block) => !colour || boxOf(block) === colour
  );
};

type Command = {
  label: string;
  text: React.ReactNode;
  run: (editor: IEditor) => void;
  isOn?: (state: ContentModelFormatState) => boolean | undefined;
};
const MARKS: Command[] = [
  { label: "Bold", text: <b>B</b>, run: toggleBold, isOn: (s) => s.isBold },
  {
    label: "Italic",
    text: <i>I</i>,
    run: toggleItalic,
    isOn: (s) => s.isItalic,
  },
  {
    label: "Underline",
    text: <u>U</u>,
    run: toggleUnderline,
    isOn: (s) => s.isUnderline,
  },
  {
    label: "Strikethrough",
    text: <s>S</s>,
    run: toggleStrikethrough,
    isOn: (s) => s.isStrikeThrough,
  },
  {
    label: "Code in a sentence",
    text: "</>",
    run: toggleCode,
    isOn: (s) => s.isCodeInline,
  },
];
const LISTS: Command[] = [
  {
    label: "Bullet list",
    text: "• List",
    run: toggleBullet,
    isOn: (s) => s.isBullet,
  },
  {
    label: "Numbered list",
    text: "1. List",
    run: toggleNumbering,
    isOn: (s) => s.isNumbering,
  },
  { label: "Move out", text: "←", run: (e) => setIndentation(e, "outdent") },
  { label: "Move in", text: "→", run: (e) => setIndentation(e, "indent") },
];
const TABLE_COMMANDS: [TableOperation, string][] = [
  ["insertBelow", "Add row"],
  ["insertRight", "Add column"],
  ["deleteRow", "Delete row"],
  ["deleteColumn", "Delete column"],
  ["deleteTable", "Delete table"],
];

const RichText = forwardRef<RichTextHandle, RichTextProps>(function RichText(
  { content, label, onEdit, onError, onLoss },
  ref
) {
  const area = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const editor = useRef<Editor | null>(null);
  const savedText = useRef("");
  const handlers = useRef({ onEdit, onLoss });
  handlers.current = { onEdit, onLoss };
  const [state, setState] = useState<ContentModelFormatState>({});
  const [colour, setColourState] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  const read = () =>
    editor.current ? htmlToAst(exportContent(editor.current, "HTML")) : [];

  useImperativeHandle(ref, () => ({
    getChanges: () => {
      const now = read();
      return JSON.stringify(now) === savedText.current ? undefined : now;
    },
    markSaved: () => {
      savedText.current = JSON.stringify(read());
    },
  }));

  useEffect(() => {
    if (!area.current) return;
    let isReady = false;
    const refresh = () => {
      const ed = editor.current;
      if (!ed || !ed.hasFocus()) return;
      setState(getFormatState(ed));
      const start = window.getSelection()?.anchorNode;
      const element = start instanceof Element ? start : start?.parentElement;
      const box = element?.closest<HTMLElement>('[id^="box-"]');
      setColourState(boxOf({ format: { id: box?.id } }) ?? "");
    };
    const watcher: EditorPlugin = {
      getName: () => "Watcher",
      initialize: () => {},
      dispose: () => {},
      onPluginEvent: ({ eventType }) => {
        if (!isReady) return;
        if (eventType === "input" || eventType === "contentChanged") {
          handlers.current.onEdit();
          refresh();
        }
      },
    };
    const ed = new Editor(area.current, {
      // The empty line at the end is a place to click; it is not saved.
      initialModel: createModelFromHtml(`${astToHtml(content)}<p><br></p>`),
      // Keeps the site's own light and dark colours.
      doNotAdjustEditorColor: true,
      trustedHTMLHandler: { htmlToDOM: parseUntrustedHtml },
      plugins: [
        new AutoFormatPlugin({
          autoBullet: true,
          autoNumbering: true,
          autoLink: true,
        }),
        new EditPlugin(),
        new PastePlugin(),
        new ShortcutPlugin(),
        new TableEditPlugin(),
        new HyperlinkPlugin("Ctrl or ⌘ + click to open", "_blank"),
        watcher,
      ],
    });
    editor.current = ed;
    const loaded = htmlToAst(exportContent(ed, "HTML"));
    savedText.current = JSON.stringify(loaded);
    if (outline(loaded) !== outline(content)) handlers.current.onLoss();
    isReady = true;
    document.addEventListener("selectionchange", refresh);
    return () => {
      document.removeEventListener("selectionchange", refresh);
      ed.dispose();
      editor.current = null;
    };
    // The content is only the starting point; a new `key` loads another post.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const run = (command: (editor: IEditor) => void) => {
    const ed = editor.current;
    if (!ed) return;
    ed.focus();
    command(ed);
    setState(getFormatState(ed));
  };

  const button = ({ label, text, run: command, isOn }: Command) => (
    <button
      key={label}
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={isOn ? !!isOn(state) : undefined}
      // Keeps the selection in the text when the button is clicked.
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => run(command)}
    >
      {text}
    </button>
  );

  const addLink = (ed: IEditor) => {
    const link = window.prompt("Link address", "https://")?.trim();
    if (!link || link === "https://") return;
    if (!isSafeHref(link)) onError("A link must start with https://");
    else insertLink(ed, link, undefined, undefined, "_blank");
  };

  const describe = (ed: IEditor) => {
    const alt = window.prompt(
      "Describe the picture for people who can't see it"
    );
    if (alt !== null) setImageAltText(ed, alt.trim());
  };

  const addPicture = async (picked: File) => {
    setIsUploading(true);
    try {
      const image = await uploadImage(picked);
      const alt =
        window.prompt("Describe the picture for people who can't see it") ?? "";
      run((ed) =>
        ed.formatContentModel((model, context) => {
          const segment = createImage(image.url);
          segment.alt = alt.trim();
          Object.assign(segment.dataset, {
            title: image.fileName,
            width: String(image.width),
            height: String(image.height),
            handle: image.handle,
            mime: image.mimeType,
          });
          const addition = createContentModelDocument();
          addSegment(addition, segment);
          mergeModel(model, addition, context);
          return true;
        })
      );
    } catch (error: any) {
      onError(error.message);
    }
    setIsUploading(false);
  };

  const style = state.isCodeBlock
    ? "code"
    : state.isBlockQuote
      ? "quote"
      : String(state.headingLevel ?? 0);
  const setStyle = (next: string) =>
    run((ed) => {
      if (style === "code") toggleCodeBlock(ed);
      if (style === "quote") toggleBlockQuote(ed);
      if (next === "code") {
        setHeadingLevel(ed, 0);
        toggleCodeBlock(ed);
      } else if (next === "quote") toggleBlockQuote(ed);
      else setHeadingLevel(ed, Number(next) as 0 | 1 | 2 | 3 | 4);
    });

  return (
    <div className={styles.editor}>
      <div
        className={styles.toolbar}
        role="toolbar"
        aria-label="Text formatting"
      >
        <select
          aria-label="Text style"
          value={style}
          onChange={(e) => setStyle(e.target.value)}
        >
          <option value="0">Normal text</option>
          <option value="1">Heading 1</option>
          <option value="2">Heading 2</option>
          <option value="3">Heading 3</option>
          <option value="4">Heading 4</option>
          <option value="5">Heading 5</option>
          <option value="6">Heading 6</option>
          <option value="quote">Quote</option>
          <option value="code">Code block</option>
        </select>
        <select
          aria-label="Text colour"
          value={colour}
          onChange={(e) => run((ed) => setColour(ed, e.target.value))}
        >
          <option value="">No colour</option>
          {COLOURS.map(([value, name]) => (
            <option key={value} value={value}>
              {name}
            </option>
          ))}
          {colour && !COLOURS.some(([value]) => value === colour) && (
            <option value={colour}>{colour}</option>
          )}
        </select>
        <span className={styles.group}>{MARKS.map(button)}</span>
        <span className={styles.group}>{LISTS.map(button)}</span>
        <span className={styles.group}>
          {button({ label: "Add a link", text: "Link", run: addLink })}
          {state.canUnlink &&
            button({
              label: "Remove the link",
              text: "Unlink",
              run: removeLink,
            })}
          <button
            type="button"
            disabled={isUploading}
            onClick={() => file.current?.click()}
          >
            {isUploading ? "Uploading…" : "Picture"}
          </button>
          {state.canAddImageAltText &&
            button({
              label: "Describe this picture",
              text: "Describe",
              run: describe,
            })}
          {button({
            label: "Add a table",
            text: "Table",
            run: (ed) => insertTable(ed, 3, 3, { hasHeaderRow: true }),
          })}
        </span>
        <span className={styles.group}>
          {button({
            label: "Clear formatting",
            text: "Clear",
            run: clearFormat,
          })}
          {button({ label: "Undo", text: "Undo", run: undo })}
          {button({ label: "Redo", text: "Redo", run: redo })}
        </span>
        {state.isInTable && (
          <span className={styles.group}>
            {TABLE_COMMANDS.map(([operation, name]) =>
              button({
                label: name,
                text: name,
                run: (ed) => editTable(ed, operation),
              })
            )}
          </span>
        )}
      </div>
      <input
        ref={file}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        hidden
        onChange={(e) => {
          const picked = e.target.files?.[0];
          e.target.value = "";
          if (picked) addPicture(picked);
        }}
      />
      <div
        ref={area}
        className={styles.writing}
        role="textbox"
        aria-multiline="true"
        aria-label={label}
      />
    </div>
  );
});

export default RichText;
