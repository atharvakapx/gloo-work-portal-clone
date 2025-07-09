import { HouseRulesButtons } from "@/components/house-rules/HouseRulesButtons";
import { HouseRulesDetails } from "@/components/house-rules/HouseRulesDetails";

export default function Home() {
    return (
        <div className="bg-accent flex min-h-screen w-full flex-col gap-8">
            {/* buttons */}
            <HouseRulesButtons />

            {/* details */}
            <HouseRulesDetails />
        </div>
    );
}
