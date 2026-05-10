"use client";

import { BulletList } from "@tiptap/extension-list";
import { Table } from "@tiptap/extension-table";
import { ResizableImage } from "./resizable-image";
import { TableCell } from "@tiptap/extension-table-cell";
import { TableHeader } from "@tiptap/extension-table-header";
import { TableRow } from "@tiptap/extension-table-row";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Markdown } from "tiptap-markdown";
import { MenuBar } from "./menu-bar";

type TextEditorProps = {
    value?: string;
    defaultValue?: string;
    onChange?: (value: string) => void;
    onImageUpload?: (file: File) => Promise<string>;
};

export function TextEditor({
    value,
    defaultValue,
    onChange,
    onImageUpload,
}: TextEditorProps) {
    const editor = useEditor({
        extensions: [
            StarterKit,
            BulletList.configure({
                HTMLAttributes: { class: "list-disc ml-3" },
            }),
            Markdown.configure({
                transformPastedText: true,
            }),
            ResizableImage.configure({
                inline: false,
                allowBase64: false,
            }),
            Table.configure({
                resizable: false,
                HTMLAttributes: {
                    class: "editor-table",
                },
            }),
            TableRow,
            TableHeader,
            TableCell,
        ],
        immediatelyRender: false,
        content: value ?? defaultValue ?? "",
        editorProps: {
            attributes: {
                class: "min-h-[150px] max-h-60 w-full overflow-auto outline-none rounded-md border bg-transparent px-3 py-2",
            },
            handlePaste: (view, event) => {
                // Handle image paste from clipboard
                const items = event.clipboardData?.items;
                if (items && onImageUpload) {
                    for (const item of items) {
                        if (item.type.startsWith("image/")) {
                            event.preventDefault();
                            const file = item.getAsFile();
                            if (file) {
                                onImageUpload(file).then((url) => {
                                    view.dispatch(
                                        view.state.tr.replaceSelectionWith(
                                            view.state.schema.nodes.image.create(
                                                {
                                                    src: url,
                                                    alt: file.name,
                                                }
                                            )
                                        )
                                    );
                                });
                            }
                            return true;
                        }
                    }
                }

                // When external apps (e.g. Discord) paste text/html, ProseMirror
                // uses it directly and skips tiptap-markdown. Re-dispatch as
                // plain-text-only so tiptap-markdown's clipboardTextParser runs —
                // unless the HTML carries structured content like a table, which
                // we want TipTap to consume natively (Excel/Word/Numbers).
                const html = event.clipboardData?.getData("text/html");
                const text = event.clipboardData?.getData("text/plain");
                const hasStructuredHtml = !!html && /<table[\s>]/i.test(html);
                if (html && text && !hasStructuredHtml) {
                    event.preventDefault();
                    const dt = new DataTransfer();
                    dt.setData("text/plain", text);
                    view.dom.dispatchEvent(
                        new ClipboardEvent("paste", { clipboardData: dt })
                    );
                    return true;
                }
                return false;
            },
        },
        onUpdate: ({ editor }) => {
            onChange?.(editor.getHTML());
        },
    });

    return (
        <>
            <MenuBar editor={editor} onImageUpload={onImageUpload} />

            <EditorContent editor={editor} className="tiptap" />
        </>
    );
}
