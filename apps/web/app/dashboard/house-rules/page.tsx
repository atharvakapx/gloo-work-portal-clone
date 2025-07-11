import { HouseRulesDetails } from "@/components/house-rules/house-rules-details";

export default function HouseRulesPage() {
    return (
        <div className="flex max-h-[calc(100dvh-90px)] w-full flex-col gap-8 overflow-auto scroll-smooth rounded-lg">
            {/* details */}
            <HouseRulesDetails />
        </div>
    );
}
