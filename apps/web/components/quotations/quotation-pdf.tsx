import type { Client, Project, Service } from "@gloo-work-portal/api-types";
import { QUOTATION_PRICING_TYPES } from "@gloo-work-portal/constants/db";
import type { QuotationPricingTypeValue } from "@gloo-work-portal/types/db";
import { formatNumber } from "@gloo-work-portal/utils/general";
import { Capitalize } from "@gloo-work-portal/utils/string";
import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";

type QuotationPDFProps = {
    client: Pick<
        Client,
        "organizationName" | "address" | "phone" | "website" | "clientContacts"
    >;
    project: Pick<
        Project,
        "title" | "description" | "startDate" | "endDate" | "status"
    >;
    services: Service[];
    pricingType: QuotationPricingTypeValue;
    totalPrice: number;
    totalExternalCosts: number;
};

// Create styles
const styles = StyleSheet.create({
    page: {
        flexDirection: "column",
        backgroundColor: "#FFFFFF",
        padding: 40,
        fontFamily: "Helvetica",
    },
    header: {
        marginBottom: 30,
        borderBottom: "2 solid #000000",
        paddingBottom: 20,
    },
    title: {
        fontSize: 28,
        fontWeight: "bold",
        marginBottom: 10,
        color: "#000000",
    },
    date: {
        fontSize: 12,
        color: "#666666",
        marginTop: 5,
    },
    section: {
        marginBottom: 20,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: "bold",
        marginBottom: 10,
        color: "#000000",
        borderBottom: "1 solid #CCCCCC",
        paddingBottom: 5,
    },
    row: {
        flexDirection: "row",
        marginBottom: 8,
    },
    label: {
        fontSize: 11,
        fontWeight: "bold",
        width: 120,
        color: "#333333",
    },
    value: {
        fontSize: 11,
        flex: 1,
        color: "#000000",
    },
    servicesTable: {
        marginTop: 10,
    },
    tableHeader: {
        flexDirection: "row",
        backgroundColor: "#F5F5F5",
        padding: 8,
        borderBottom: "1 solid #CCCCCC",
    },
    tableRow: {
        flexDirection: "row",
        padding: 8,
        borderBottom: "1 solid #EEEEEE",
    },
    tableCell: {
        fontSize: 10,
        color: "#000000",
    },
    tableCellName: {
        flex: 2,
        fontSize: 10,
        color: "#000000",
    },
    tableCellCost: {
        flex: 1,
        fontSize: 10,
        textAlign: "right",
        color: "#000000",
    },
    summary: {
        marginTop: 20,
        padding: 15,
        backgroundColor: "#F9F9F9",
        border: "1 solid #CCCCCC",
    },
    summaryRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        marginBottom: 8,
    },
    summaryLabel: {
        fontSize: 12,
        color: "#333333",
    },
    summaryValue: {
        fontSize: 12,
        fontWeight: "bold",
        color: "#000000",
    },
    totalRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        marginTop: 10,
        paddingTop: 10,
        borderTop: "2 solid #000000",
    },
    totalLabel: {
        fontSize: 16,
        fontWeight: "bold",
        color: "#000000",
    },
    totalValue: {
        fontSize: 16,
        fontWeight: "bold",
        color: "#000000",
    },
});

export function QuotationPDF({
    client,
    project,
    services,
    pricingType,
    totalPrice,
    totalExternalCosts,
}: QuotationPDFProps) {
    const currentDate = new Date().toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
    });

    const getServiceCost = (
        service: Service,
        type: QuotationPricingTypeValue
    ): number => {
        switch (type) {
            case QUOTATION_PRICING_TYPES.MINIMUM:
                return Number(service.baseCost || 0);
            case QUOTATION_PRICING_TYPES.AGENCY:
                return Number(service.agencyCost || 0);
            case QUOTATION_PRICING_TYPES.SUGGESTED:
                return Number(service.suggestedCost || 0);
            default:
                return 0;
        }
    };

    const servicesTotal = services.reduce(
        (acc, service) => acc + getServiceCost(service, pricingType),
        0
    );

    return (
        <Document>
            <Page size="A4" style={styles.page}>
                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.title}>QUOTATION</Text>
                    <Text style={styles.date}>Date: {currentDate}</Text>
                </View>

                {/* Client Information */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Client Information</Text>
                    <View style={styles.row}>
                        <Text style={styles.label}>Organization:</Text>
                        <Text style={styles.value}>
                            {client.organizationName || "N/A"}
                        </Text>
                    </View>
                    {client.address && (
                        <View style={styles.row}>
                            <Text style={styles.label}>Address:</Text>
                            <Text style={styles.value}>{client.address}</Text>
                        </View>
                    )}
                    {client.phone && (
                        <View style={styles.row}>
                            <Text style={styles.label}>Phone:</Text>
                            <Text style={styles.value}>{client.phone}</Text>
                        </View>
                    )}
                    {client.website && (
                        <View style={styles.row}>
                            <Text style={styles.label}>Website:</Text>
                            <Text style={styles.value}>{client.website}</Text>
                        </View>
                    )}
                    {client.clientContacts &&
                        client.clientContacts.length > 0 && (
                            <View style={styles.row}>
                                <Text style={styles.label}>
                                    Primary Contact:
                                </Text>
                                <Text style={styles.value}>
                                    {client.clientContacts.find(
                                        (c) => c.isPrimary
                                    )?.name ||
                                        client.clientContacts[0]?.name ||
                                        "N/A"}
                                </Text>
                            </View>
                        )}
                </View>

                {/* Project Information */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Project Information</Text>
                    <View style={styles.row}>
                        <Text style={styles.label}>Project Title:</Text>
                        <Text style={styles.value}>{project.title}</Text>
                    </View>
                    {project.description && (
                        <View style={styles.row}>
                            <Text style={styles.label}>Description:</Text>
                            <Text style={styles.value}>
                                {project.description}
                            </Text>
                        </View>
                    )}
                    <View style={styles.row}>
                        <Text style={styles.label}>Start Date:</Text>
                        <Text style={styles.value}>
                            {new Date(project.startDate).toLocaleDateString(
                                "en-US",
                                {
                                    year: "numeric",
                                    month: "long",
                                    day: "numeric",
                                }
                            )}
                        </Text>
                    </View>
                    {project.endDate && (
                        <View style={styles.row}>
                            <Text style={styles.label}>End Date:</Text>
                            <Text style={styles.value}>
                                {new Date(project.endDate).toLocaleDateString(
                                    "en-US",
                                    {
                                        year: "numeric",
                                        month: "long",
                                        day: "numeric",
                                    }
                                )}
                            </Text>
                        </View>
                    )}
                    <View style={styles.row}>
                        <Text style={styles.label}>Status:</Text>
                        <Text style={styles.value}>
                            {Capitalize(project.status)}
                        </Text>
                    </View>
                </View>

                {/* Services */}
                {services.length > 0 && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Services</Text>
                        <View style={styles.servicesTable}>
                            <View style={styles.tableHeader}>
                                <Text
                                    style={[
                                        styles.tableCell,
                                        styles.tableCellName,
                                    ]}
                                >
                                    Service Name
                                </Text>
                                <Text
                                    style={[
                                        styles.tableCell,
                                        styles.tableCellCost,
                                    ]}
                                >
                                    Cost (S$)
                                </Text>
                            </View>
                            {services.map((service) => (
                                <View key={service.id} style={styles.tableRow}>
                                    <Text
                                        style={[
                                            styles.tableCell,
                                            styles.tableCellName,
                                        ]}
                                    >
                                        {service.name}
                                    </Text>
                                    <Text
                                        style={[
                                            styles.tableCell,
                                            styles.tableCellCost,
                                        ]}
                                    >
                                        {formatNumber(
                                            getServiceCost(
                                                service,
                                                pricingType
                                            ),
                                            true
                                        )}
                                    </Text>
                                </View>
                            ))}
                        </View>
                    </View>
                )}

                {/* Pricing Summary */}
                <View style={styles.summary}>
                    <Text style={styles.sectionTitle}>Pricing Summary</Text>

                    {services.length > 0 && (
                        <View style={styles.summaryRow}>
                            <Text style={styles.summaryLabel}>
                                Service Total:
                            </Text>
                            <Text style={styles.summaryValue}>
                                S$ {formatNumber(servicesTotal, true)}
                            </Text>
                        </View>
                    )}

                    {totalExternalCosts > 0 && (
                        <View style={styles.summaryRow}>
                            <Text style={styles.summaryLabel}>
                                Total External Costs:
                            </Text>
                            <Text style={styles.summaryValue}>
                                S$ {formatNumber(totalExternalCosts, true)}
                            </Text>
                        </View>
                    )}

                    <View style={styles.totalRow}>
                        <Text style={styles.totalLabel}>Grand Total:</Text>
                        <Text style={styles.totalValue}>
                            S$ {formatNumber(totalPrice, true)}
                        </Text>
                    </View>
                </View>
            </Page>
        </Document>
    );
}
