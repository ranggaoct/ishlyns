"use client";

import Image from "@tiptap/extension-image";
import {
  EditorContent,
  useEditor,
  useEditorState,
  type Editor,
  type JSONContent,
} from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { TiptapDoc } from "@/lib/db/schema";
import { imagesMissingAlt } from "@/lib/validation/admin";
import { controlClasses } from "./fields";
import { uploadImage } from "./upload";

/**
 * Tiptap editor limited to what the public renderer supports: H2/H3,
 * paragraphs, bold, italic, inline code, links, lists, quotes, code blocks,
 * rules and images. Images need alt text; the selected image's alt is
 * editable below the toolbar and missing alts are counted.
 */
export function RichTextEditor({
  value,
  onChange,
  label,
  invalid,
  describedBy,
  placeholder = "Start writing…",
}: {
  value: TiptapDoc | null;
  onChange: (doc: TiptapDoc) => void;
  label: string;
  invalid?: boolean;
  describedBy?: string;
  placeholder?: string;
}) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        strike: false,
        underline: false,
        link: {
          openOnClick: false,
          autolink: true,
          defaultProtocol: "https",
          protocols: ["https", "mailto"],
          HTMLAttributes: { rel: "noopener", target: null },
        },
      }),
      Image.configure({ inline: false, allowBase64: false }),
    ],
    content: (value ?? {
      type: "doc",
      content: [{ type: "paragraph" }],
    }) as JSONContent,
    editorProps: {
      attributes: {
        class: "prose-rk min-h-72 max-w-none px-4 py-3 focus:outline-none",
        "aria-label": label,
        "aria-multiline": "true",
        role: "textbox",
        ...(describedBy ? { "aria-describedby": describedBy } : {}),
        "data-placeholder": placeholder,
      },
    },
    // Plain JSON: ProseMirror attrs can be null-prototype objects, which
    // cannot be sent to a server action.
    onUpdate: ({ editor }) =>
      onChange(JSON.parse(JSON.stringify(editor.getJSON())) as TiptapDoc),
  });

  const missing = imagesMissingAlt(value);

  return (
    <div
      className={cn(
        "overflow-hidden rounded-2xl border bg-bg focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-prt",
        invalid ? "border-er" : "border-bd",
      )}
    >
      {editor ? (
        <Toolbar editor={editor} />
      ) : (
        <div className="h-[52px] border-b border-bd bg-sf" />
      )}
      {editor && <ImageAltBar editor={editor} />}
      <EditorContent editor={editor} />
      {missing > 0 && (
        <p className="border-t border-wa/30 bg-wab px-4 py-2 text-sm font-medium text-wa">
          {missing} image{missing > 1 ? "s" : ""} without alt text. Click an
          image to describe it; publishing is blocked until every image has alt
          text.
        </p>
      )}
    </div>
  );
}

function Toolbar({ editor }: { editor: Editor }) {
  const file = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      h2: e.isActive("heading", { level: 2 }),
      h3: e.isActive("heading", { level: 3 }),
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      code: e.isActive("code"),
      link: e.isActive("link"),
      ul: e.isActive("bulletList"),
      ol: e.isActive("orderedList"),
      quote: e.isActive("blockquote"),
      codeBlock: e.isActive("codeBlock"),
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  });

  const chain = () => editor.chain().focus();

  function setLink() {
    const prev = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt(
      "Link URL (https://, /path or mailto:)",
      prev ?? "https://",
    );
    if (url === null) return;
    if (!url.trim())
      return void chain().extendMarkRange("link").unsetLink().run();
    if (!/^(https:\/\/|\/|#|mailto:)/i.test(url.trim())) {
      setError("Links must start with https://, / or mailto:");
      return;
    }
    setError(null);
    chain().extendMarkRange("link").setLink({ href: url.trim() }).run();
  }

  async function insertImage(files: FileList | null) {
    const f = files?.[0];
    if (!f) return;
    setUploading(true);
    setError(null);
    try {
      const img = await uploadImage(f, "articles");
      chain().setImage({ src: img.url, alt: "" }).run();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setUploading(false);
      if (file.current) file.current.value = "";
    }
  }

  return (
    <div className="border-b border-bd bg-sf">
      <div
        role="toolbar"
        aria-label="Formatting"
        className="flex flex-wrap gap-1 p-1.5"
      >
        <Tool
          label="Heading 2"
          active={s.h2}
          onClick={() => chain().toggleHeading({ level: 2 }).run()}
        >
          H2
        </Tool>
        <Tool
          label="Heading 3"
          active={s.h3}
          onClick={() => chain().toggleHeading({ level: 3 }).run()}
        >
          H3
        </Tool>
        <Sep />
        <Tool
          label="Bold"
          active={s.bold}
          onClick={() => chain().toggleBold().run()}
        >
          <b>B</b>
        </Tool>
        <Tool
          label="Italic"
          active={s.italic}
          onClick={() => chain().toggleItalic().run()}
        >
          <i>I</i>
        </Tool>
        <Tool
          label="Inline code"
          active={s.code}
          onClick={() => chain().toggleCode().run()}
        >
          <span className="font-mono text-xs">{"</>"}</span>
        </Tool>
        <Tool label="Link" active={s.link} onClick={setLink}>
          Link
        </Tool>
        <Sep />
        <Tool
          label="Bulleted list"
          active={s.ul}
          onClick={() => chain().toggleBulletList().run()}
        >
          • List
        </Tool>
        <Tool
          label="Numbered list"
          active={s.ol}
          onClick={() => chain().toggleOrderedList().run()}
        >
          1. List
        </Tool>
        <Tool
          label="Quote"
          active={s.quote}
          onClick={() => chain().toggleBlockquote().run()}
        >
          “ ”
        </Tool>
        <Tool
          label="Code block"
          active={s.codeBlock}
          onClick={() => chain().toggleCodeBlock().run()}
        >
          {"{ }"}
        </Tool>
        <Tool label="Divider" onClick={() => chain().setHorizontalRule().run()}>
          —
        </Tool>
        <Tool
          label={uploading ? "Uploading image" : "Insert image"}
          onClick={() => file.current?.click()}
          disabled={uploading}
        >
          {uploading ? "Uploading…" : "Image"}
        </Tool>
        <input
          ref={file}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => void insertImage(e.target.files)}
        />
        <Sep />
        <Tool
          label="Undo"
          onClick={() => chain().undo().run()}
          disabled={!s.canUndo}
        >
          ↶
        </Tool>
        <Tool
          label="Redo"
          onClick={() => chain().redo().run()}
          disabled={!s.canRedo}
        >
          ↷
        </Tool>
      </div>
      {error && (
        <p role="alert" className="px-3 pb-2 text-sm font-medium text-er">
          {error}
        </p>
      )}
    </div>
  );
}

/** Alt-text field for the selected image. */
function ImageAltBar({ editor }: { editor: Editor }) {
  const image = useEditorState({
    editor,
    selector: ({ editor: e }) =>
      e.isActive("image")
        ? {
            alt: (e.getAttributes("image").alt as string) ?? "",
            src: e.getAttributes("image").src as string,
          }
        : null,
  });
  if (!image) return null;
  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-bd bg-soft px-3 py-2">
      <label htmlFor="image-alt" className="text-sm font-medium text-prt">
        Alt text for the selected image
      </label>
      <input
        id="image-alt"
        key={image.src}
        defaultValue={image.alt}
        placeholder="Describe what the image shows"
        onChange={(e) =>
          editor.commands.updateAttributes("image", { alt: e.target.value })
        }
        className={controlClasses(!image.alt.trim(), "min-h-11 flex-1 py-2")}
      />
    </div>
  );
}

function Tool({
  label,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active === undefined ? undefined : active}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg px-2.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-prt disabled:opacity-40",
        active ? "bg-soft font-semibold text-prt" : "text-tx hover:bg-bg",
      )}
    >
      {children}
    </button>
  );
}

function Sep() {
  return <span aria-hidden="true" className="mx-0.5 my-2 w-px bg-bd" />;
}
