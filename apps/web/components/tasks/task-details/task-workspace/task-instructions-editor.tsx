"use client";

import type { Task } from "@gloo-work-portal/api-types";
import { Button } from "@gloo-work-portal/ui/components/button";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import DOMPurify from "dompurify";
import { Bold, Italic, List, ListOrdered } from "lucide-react";
import { useState } from "react";

type TaskInstructionsEditorProps = {
    task: Task;
};

export function TaskInstructionsEditor({ task }: TaskInstructionsEditorProps) {
    const [isEditing, setIsEditing] = useState(false);
    const initialHTML = task.description || "";

    const editor = useEditor({
        extensions: [StarterKit],
        content: initialHTML,
        immediatelyRender: false,
    });

    const handleSave = async () => {
        const html = editor?.getHTML() || "";

        console.log(html);

        // TODO: SEND API CALL HERE
        // await api.tasks.update({ id: task.id, description: html });

        setIsEditing(false);
    };

    if (!editor) return null;

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">Task Instructions</h2>

                {!isEditing && (
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setIsEditing(true)}
                    >
                        Edit
                    </Button>
                )}
            </div>

            <div className="rounded-lg border">
                {isEditing && (
                    <div className="flex gap-1 border-b p-2">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                                editor.chain().focus().toggleBold().run()
                            }
                        >
                            <Bold size={16} />
                        </Button>

                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                                editor.chain().focus().toggleItalic().run()
                            }
                        >
                            <Italic size={16} />
                        </Button>

                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                                editor.chain().focus().toggleBulletList().run()
                            }
                        >
                            <List size={16} />
                        </Button>

                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                                editor.chain().focus().toggleOrderedList().run()
                            }
                        >
                            <ListOrdered size={16} />
                        </Button>
                    </div>
                )}

                <div className="p-4">
                    {isEditing ? (
                        <>
                            <EditorContent
                                editor={editor}
                                className="min-h-[200px]"
                            />

                            <div className="mt-4 flex justify-end gap-2">
                                <Button
                                    variant="outline"
                                    onClick={() => {
                                        editor.commands.setContent(initialHTML);
                                        setIsEditing(false);
                                    }}
                                >
                                    Cancel
                                </Button>

                                <Button onClick={handleSave}>Save</Button>
                            </div>
                        </>
                    ) : (
                        <div
                            className="prose prose-sm min-h-[100px] max-w-none"
                            dangerouslySetInnerHTML={{
                                __html: DOMPurify.sanitize(initialHTML),
                            }}
                        />
                    )}
                </div>
            </div>

            <p className="text-muted-foreground text-xs">
                💡 You can format text, add bullet points, and more.
            </p>
        </div>
    );
}
