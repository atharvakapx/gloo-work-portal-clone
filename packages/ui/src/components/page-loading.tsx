import { Spinner } from "./spinner";

export function PageLoading() {
    return (
        <div className="flex w-full flex-1 items-center justify-center py-12">
            <Spinner />
        </div>
    );
}
