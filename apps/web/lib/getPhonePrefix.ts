import { getCountryCallingCode, type CountryCode } from "libphonenumber-js";

export function getPhonePrefix(isoCode: string) {
    if (!isoCode) return "";
    try {
        return (
            "+" + getCountryCallingCode(isoCode.toUpperCase() as CountryCode)
        );
    } catch {
        return "";
    }
}
