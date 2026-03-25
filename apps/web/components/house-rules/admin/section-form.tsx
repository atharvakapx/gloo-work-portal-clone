"use client";

import { TeamRulesEditor } from "@/components/house-rules/admin/team-rules-editor";
import { useAdminTeamRuleSections } from "@/hooks/team-rules/useAdminTeamRuleSections";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Input } from "@gloo-work-portal/ui/components/input";
import { Label } from "@gloo-work-portal/ui/components/label";
import { Switch } from "@gloo-work-portal/ui/components/switch";
import {
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from "@gloo-work-portal/ui/components/tabs";
import DOMPurify from "dompurify";
import { Eye, Save } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";

type SectionFormData = {
    title: string;
    tabTitle: string;
    slug: string;
    content: string;
    isPublished: boolean;
};

type SectionFormProps = {
    defaultValues?: SectionFormData;
    editId?: string;
    onSubmit: (data: SectionFormData) => void;
    isSubmitting: boolean;
    submitLabel: string;
};

function slugify(str: string): string {
    return str
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, "")
        .replace(/[\s_]+/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "");
}

export function SectionForm({
    defaultValues,
    editId,
    onSubmit,
    isSubmitting,
    submitLabel,
}: SectionFormProps) {
    const [activeTab, setActiveTab] = useState("edit");

    const {
        register,
        handleSubmit,
        control,
        watch,
        setValue,
        formState: { errors, isDirty },
    } = useForm<SectionFormData>({
        defaultValues: defaultValues ?? {
            title: "",
            tabTitle: "",
            slug: "",
            content: "",
            isPublished: true,
        },
    });

    const { data: existingSections } = useAdminTeamRuleSections();

    const tabTitle = watch("tabTitle");
    const title = watch("title");
    const content = watch("content");
    const slug = watch("slug");

    // Auto-generate slug from tabTitle
    const [slugManuallyEdited, setSlugManuallyEdited] = useState(
        !!defaultValues?.slug
    );

    useEffect(() => {
        if (!slugManuallyEdited && tabTitle) {
            setValue("slug", slugify(tabTitle));
        }
    }, [tabTitle, slugManuallyEdited, setValue]);

    // Slug uniqueness check
    const slugExists = useMemo(() => {
        if (!slug || !existingSections?.sections) return false;
        return existingSections.sections.some(
            (s) => s.slug === slug && s.id !== editId
        );
    }, [slug, existingSections, editId]);

    // Unsaved changes warning
    useEffect(() => {
        const handler = (e: BeforeUnloadEvent) => {
            if (isDirty) {
                e.preventDefault();
            }
        };

        window.addEventListener("beforeunload", handler);
        return () => window.removeEventListener("beforeunload", handler);
    }, [isDirty]);

    const onFormSubmit = useCallback(
        (data: SectionFormData) => {
            if (slugExists) return;
            onSubmit(data);
        },
        [slugExists, onSubmit]
    );

    return (
        <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-6">
            <Tabs value={activeTab} onValueChange={setActiveTab}>
                <div className="flex items-center justify-between">
                    <TabsList>
                        <TabsTrigger value="edit">Edit</TabsTrigger>
                        <TabsTrigger value="preview">
                            <Eye className="mr-1 h-4 w-4" />
                            Preview
                        </TabsTrigger>
                    </TabsList>

                    <Button type="submit" disabled={isSubmitting || slugExists}>
                        <Save className="mr-2 h-4 w-4" />
                        {isSubmitting ? "Saving..." : submitLabel}
                    </Button>
                </div>

                <TabsContent value="edit" className="mt-6 space-y-6">
                    <div className="grid gap-6 md:grid-cols-2">
                        <div className="flex flex-col gap-2">
                            <Label htmlFor="title">Title (Page Heading)</Label>
                            <Input
                                id="title"
                                placeholder="e.g. Office Hours & Everyday Work Things"
                                {...register("title", {
                                    maxLength: {
                                        value: 200,
                                        message: "Title too long",
                                    },
                                })}
                            />
                            {errors.title && (
                                <p className="text-sm text-red-500">
                                    {errors.title.message}
                                </p>
                            )}
                        </div>

                        <div className="flex flex-col gap-2">
                            <Label htmlFor="tabTitle">
                                Tab Title (Sidebar Name){" "}
                                <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                id="tabTitle"
                                placeholder="e.g. Basic Guidelines"
                                {...register("tabTitle", {
                                    required: "Tab title is required",
                                    maxLength: {
                                        value: 50,
                                        message: "Tab title too long",
                                    },
                                })}
                            />
                            {errors.tabTitle && (
                                <p className="text-sm text-red-500">
                                    {errors.tabTitle.message}
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="grid gap-6 md:grid-cols-2">
                        <div className="flex flex-col gap-2">
                            <Label htmlFor="slug">
                                Slug <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                id="slug"
                                placeholder="e.g. basic-guidelines"
                                {...register("slug", {
                                    required: "Slug is required",
                                    pattern: {
                                        value: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
                                        message:
                                            "Slug must be lowercase with hyphens only",
                                    },
                                    onChange: () => setSlugManuallyEdited(true),
                                })}
                            />
                            {errors.slug && (
                                <p className="text-sm text-red-500">
                                    {errors.slug.message}
                                </p>
                            )}
                            {slugExists && (
                                <p className="text-sm text-red-500">
                                    A section with this slug already exists
                                </p>
                            )}
                        </div>

                        <div className="flex flex-col gap-2">
                            <Label>Published</Label>
                            <Controller
                                name="isPublished"
                                control={control}
                                render={({ field }) => (
                                    <div className="flex items-center gap-3 pt-1">
                                        <Switch
                                            checked={field.value}
                                            onCheckedChange={field.onChange}
                                        />
                                        <span className="text-muted-foreground text-sm">
                                            {field.value
                                                ? "Published"
                                                : "Draft"}
                                        </span>
                                    </div>
                                )}
                            />
                        </div>
                    </div>

                    <div className="flex flex-col gap-2">
                        <Label>Content</Label>
                        <Controller
                            name="content"
                            control={control}
                            render={({ field }) => (
                                <TeamRulesEditor
                                    value={field.value}
                                    onChange={field.onChange}
                                />
                            )}
                        />
                    </div>
                </TabsContent>

                <TabsContent value="preview" className="mt-6">
                    <div className="rounded-2xl border p-8">
                        {title && (
                            <div className="mb-5 flex">
                                <h2 className="text-primary border-chart-3 border-b-2 pb-3 text-3xl font-bold tracking-tight">
                                    {title}
                                </h2>
                            </div>
                        )}
                        {/* Content is sanitized with DOMPurify before rendering */}
                        <div
                            className="team-rules-content"
                            dangerouslySetInnerHTML={{
                                __html: DOMPurify.sanitize(content || ""),
                            }}
                        />
                        {!content && (
                            <p className="text-muted-foreground text-center italic">
                                No content yet. Switch to the Edit tab to add
                                content.
                            </p>
                        )}
                    </div>
                </TabsContent>
            </Tabs>
        </form>
    );
}
