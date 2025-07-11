import { HouseRulesButtons } from "@/components/house-rules/HouseRulesButtons";
import { HouseRulesDetails } from "@/components/house-rules/HouseRulesDetails";

export default function Page() {
    return (
        <div className="flex max-h-[calc(100dvh-90px)] w-full flex-col gap-8 overflow-auto scroll-smooth rounded-lg">
            {/* buttons */}
            <HouseRulesButtons />

            {/* details */}
            <HouseRulesDetails />
        </div>
    );
}
