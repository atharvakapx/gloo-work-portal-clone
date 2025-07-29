// import { useDebouncedSearch } from "@/hooks/general/useDebouncedSearch";
// import { getAllUsers } from "@/hooks/users/useUsers";
// import type { User } from "@gloo-work-portal/api-types";
// import { Label } from "@gloo-work-portal/ui/components/label";
// import { MultiSelectDropdown } from "@gloo-work-portal/ui/components/multi-select-dropdown";
// import { useEffect, useState } from "react";
// import { useFormContext } from "react-hook-form";

// export function SelectUsers() {
//     const {
//         register,
//         control,
//         setValue,
//         watch,
//         formState: { errors },
//     } = useFormContext();
//     const [users, setUsers] = useState<User[]>([]);
//     const [loading, setLoading] = useState<boolean>(false);

//     // Debounced search functionality using the custom hook
//     const { searchQuery, handleSearchChange } = useDebouncedSearch(
//         (query: string) => {
//             // Perform the search query to fetch users from the server
//             if (query.trim().length >= 2) {
//                 setLoading(true);
//                 getAllUsers()
//                     .then((data) => {
//                         setUsers(data.users);
//                     })
//                     .finally(() => {
//                         setLoading(false);
//                     });
//             }
//         },
//         500, // Debounce delay 500ms
//         1000 // Throttle delay 1000ms
//     );

//     const [selectedUsers, setSelectedUsers] = useState<string[]>([]);

//     const formSelectedUsers = watch("sharedWithUsers");

//     useEffect(() => {
//         if (formSelectedUsers) {
//             setSelectedUsers(formSelectedUsers);
//         }
//     }, [formSelectedUsers]);

//     const handleCheckboxChange = (userId: string) => {
//         setSelectedUsers((prev) =>
//             prev.includes(userId)
//                 ? prev.filter((id) => id !== userId)
//                 : [...prev, userId]
//         );
//     };

//     const handleRemoveUser = (userId: string) => {
//         setSelectedUsers((prev) => prev.filter((id) => id !== userId));
//     };

//     return (
//         <div className="flex w-full flex-col gap-2">
//             <Label htmlFor="sharedWithUsers">Select Users</Label>
//             <MultiSelectDropdown
//                 getLabel={() => ""}
//                 getSelectedValue={() => ""}
//                 onChange={() => ""}
//                 onSearchChange={() => ""}
//             />

//             {errors.sharedWithUsers && (
//                 <p className="text-sm text-red-500">
//                     {errors.sharedWithUsers.message as string}
//                 </p>
//             )}
//         </div>
//     );
// }

export function SelectUsers() {
    return <div>select-users</div>;
}
