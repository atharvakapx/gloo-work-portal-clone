import { Input } from "@gloo-work-portal/ui/components/input";
import { Label } from "@gloo-work-portal/ui/components/label";
import { useFormContext } from "react-hook-form";

export function PasswordCategoryForm() {
    const {
        register,
        formState: { errors },
    } = useFormContext();

    return (
        <div className="flex w-full flex-col gap-2">
            <Label htmlFor="name">Name *</Label>
            <Input
                id="name"
                {...register("name")}
                placeholder="Enter category name"
            />

            {errors.name && (
                <p className="text-sm text-red-500">
                    {errors.name.message as string}
                </p>
            )}
        </div>
    );
}
