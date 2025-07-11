import { HouseRulesButtons } from "@/components/house-rules/house-rules-buttons";
import { HouseRulesDetails } from "@/components/house-rules/house-rules-details";

export default function HouseRulesPage() {
    return (
        <div className="flex max-h-[calc(100dvh-90px)] w-full flex-col gap-8 overflow-auto scroll-smooth rounded-lg pt-2">
            {/* buttons */}
            <HouseRulesButtons />

            {/* details */}
            <HouseRulesDetails />
        </div>
    );
}
