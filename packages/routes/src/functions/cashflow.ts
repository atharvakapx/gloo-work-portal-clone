export async function getCashflowStats() {
    // 1 month | 3 months | 6 months | 1 year -- net cashflow amount
    // monthly revenue | monthly costs | net cashflow amount
    // // Total expenses costs
    // const [{ totalExpenseCosts }] = await db
    //     .select({
    //         totalAmount: sql<string>`COALESCE(SUM(${expenseTable.totalAmount}), 0)`,
    //     })
    //     .from(expenseTable)
    //     .where(between(expenseTable.paidOn, startOfMonth(), endOfMonth()));
    // // total costs
    // const [{ totalCosts }] = await db
    //     .select({
    //         totalAmount: sql<string>`COALESCE(SUM(${costTable.cost}), 0)`,
    //     })
    //     .from(costTable)
    //     .where(between(costTable.renewalDate, startOfMonth(), endOfMonth()));
    // const totalRevenue = await db
    //     .select()
    //     .from(campaignTable)
    //     .where(
    //         and(
    //             eq(campaignTable.billingStatus, BILLING_STATUS.PAID),
    //             between(campaignTable.endDate, startOfMonth(), endOfMonth())
    //         )
    //     );
}
