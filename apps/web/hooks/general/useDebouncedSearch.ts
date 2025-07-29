// import { debounce, throttle } from "lodash";
// import { useEffect, useState } from "react";

// // Custom hook for debounced and throttled search
// export function useDebouncedSearch(
//     callback: (query: string) => void, // API call or action to trigger
//     delay: number = 500, // Delay for debouncing (default 500ms)
//     throttleDelay: number = 1000 // Delay for throttling (default 1000ms)
// ) {
//     const [searchQuery, setSearchQuery] = useState<string>("");

//     // Create debounced and throttled functions only once
//     const debouncedSearch = debounce((query: string) => {
//         if (query.trim().length >= 2) {
//             callback(query); // Call the API or action
//         }
//     }, delay);

//     const throttledSearch = throttle((query: string) => {
//         if (query.trim().length >= 2) {
//             callback(query); // Call the API or action
//         }
//     }, throttleDelay);

//     // Handle input change and apply debouncing and throttling
//     const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
//         const value = e.target.value;
//         setSearchQuery(value);
//         debouncedSearch(value); // Apply debouncing
//         throttledSearch(value); // Apply throttling
//     };

//     // Clean up debounced and throttled functions when the component unmounts
//     useEffect(() => {
//         return () => {
//             debouncedSearch.cancel(); // Cancel debounced function on unmount
//             throttledSearch.cancel(); // Cancel throttled function on unmount
//         };
//     }, [debouncedSearch, throttledSearch]);

//     return {
//         searchQuery,
//         handleSearchChange,
//     };
// }
