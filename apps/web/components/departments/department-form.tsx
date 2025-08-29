import type { Department } from "@gloo-work-portal/api-types";
import { Input } from "@gloo-work-portal/ui/components/input";
import { Label } from "@gloo-work-portal/ui/components/label";
import { Textarea } from "@gloo-work-portal/ui/components/textarea";
import { useFormContext } from "react-hook-form";

export function DepartmentForm({ defaultData }: { defaultData?: Department }) {
    const {
        register,
        formState: { errors },
    } = useFormContext();

    return (
        <div className="flex w-full flex-col gap-6">
            {/* name */}
            <div className="flex w-full flex-col gap-2">
                <Label htmlFor="name">Name *</Label>
                <Input
                    id="name"
                    {...register("name")}
                    placeholder="Enter department name"
                    defaultValue={defaultData?.name}
                />

                {errors.name && (
                    <p className="text-sm text-red-500">
                        {errors.name.message as string}
                    </p>
                )}
            </div>

            {/*  rate per hour */}
            <div className="flex w-full gap-8">
                {/* base rate per hour */}
                <div className="flex w-full flex-col gap-2">
                    <Label htmlFor="baseRatePerHour">Base rate per hour</Label>
                    <Input
                        id="baseRatePerHour"
                        {...register("baseRatePerHour", {
                            valueAsNumber: true,
                        })}
                        type="number"
                        placeholder="Please enter base rate per hour"
                        min={0}
                        defaultValue={defaultData?.baseRatePerHour ?? 0}
                    />

                    {errors.baseRatePerHour && (
                        <p className="text-sm text-red-500">
                            {errors.baseRatePerHour.message as string}
                        </p>
                    )}
                </div>

                {/* agency  cost per hour */}
                <div className="flex w-full flex-col gap-2">
                    <Label htmlFor="agencyRatePerHour">
                        Agency rate per hour
                    </Label>
                    <Input
                        id="agencyRatePerHour"
                        {...register("agencyRatePerHour", {
                            valueAsNumber: true,
                        })}
                        type="number"
                        placeholder="Please enter agency rate per hour"
                        min={0}
                        defaultValue={defaultData?.agencyRatePerHour ?? 0}
                    />

                    {errors.agencyRatePerHour && (
                        <p className="text-sm text-red-500">
                            {errors.agencyRatePerHour.message as string}
                        </p>
                    )}
                </div>
            </div>

            {/* description */}
            <div className="flex flex-col gap-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                    id="description"
                    {...register("description")}
                    className="max-h-40"
                    placeholder="Add a short description"
                    defaultValue={defaultData?.description ?? ""}
                />

                {errors.description && (
                    <p className="text-sm text-red-500">
                        {errors.description.message as string}
                    </p>
                )}
            </div>
        </div>
    );
}
