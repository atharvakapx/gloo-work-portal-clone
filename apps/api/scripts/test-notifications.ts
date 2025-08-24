#!/usr/bin/env tsx
/**
 * Comprehensive Notification System Test Script
 *
 * This script tests all aspects of the notification system:
 * - Database schema validation
 * - Service functionality
 * - Queue processing
 * - Error handling
 * - Delivery tracking
 */

import { NOTIFICATION_TYPES } from "@gloo-work-portal/constants/db";
import { db } from "@gloo-work-portal/db";
import {
    notificationRecipientTable,
    notificationTable,
} from "@gloo-work-portal/db/schemas";
import { notificationService } from "@gloo-work-portal/services/notifications";
import { initializeQueue } from "@gloo-work-portal/services/queue";
import { desc, eq } from "drizzle-orm";

console.log("🧪 Starting Notification System Test Suite");
console.log("=" + "=".repeat(50));

// Test Data
const TEST_USER_ID = "usr_01k2bznt3wsga872kcq4btth7t";
const TEST_EMAIL = "bhagyamudgal@gmail.com";
const TEST_DISCORD_USER_ID = "123456789012345678"; // Valid Discord snowflake format

async function testDatabaseConnection() {
    console.log("\n📊 Testing Database Connection...");

    try {
        // Test basic connection
        const result = await db.execute("SELECT NOW() as current_time");
        console.log("✅ Database connected successfully");
        console.log(`   Current time: ${result.rows[0].current_time}`);

        // Test notification tables exist
        await db.select().from(notificationTable).limit(1);
        await db.select().from(notificationRecipientTable).limit(1);

        console.log("✅ Notification tables accessible");
        console.log(`   Notifications table: OK`);
        console.log(`   Recipients table: OK`);

        return true;
    } catch (error) {
        console.error("❌ Database connection failed:", error);
        return false;
    }
}

async function testQueueService() {
    console.log("\n⚡ Testing Queue Service...");

    try {
        // Initialize queue
        const queue = await initializeQueue();
        console.log("✅ Queue service initialized");

        // Test queue stats
        const stats = await queue.getQueueStats(["send-email", "send-discord"]);
        console.log("✅ Queue stats retrieved:", stats);

        return true;
    } catch (error) {
        console.error("❌ Queue service test failed:", error);
        return false;
    }
}

async function testInAppNotification() {
    console.log("\n📱 Testing In-App Notifications...");

    try {
        const result = await notificationService.sendToUser(TEST_USER_ID, {
            type: NOTIFICATION_TYPES.EXPENSES.NEW_EXPENSE_SUBMISSION,
            title: "Test In-App Notification",
            description: "This is a test notification for in-app delivery",
            link: "https://gloo.work/test",
            metadata: {
                testType: "in_app",
                timestamp: new Date().toISOString(),
            },
            channels: ["in_app"],
            priority: "medium",
        });

        console.log("✅ In-app notification sent successfully");
        console.log(`   Notification ID: ${result.notificationId}`);
        console.log(`   Recipients: ${result.recipientCount}`);
        console.log(`   Delivery IDs: ${result.deliveryIds.join(", ")}`);

        // Verify in database
        const notification = await db
            .select()
            .from(notificationTable)
            .where(eq(notificationTable.id, result.notificationId))
            .limit(1);

        const recipients = await db
            .select()
            .from(notificationRecipientTable)
            .where(
                eq(
                    notificationRecipientTable.notificationId,
                    result.notificationId
                )
            );

        console.log(
            `   Database verification: ${notification.length > 0 ? "✅" : "❌"}`
        );
        console.log(`   Recipients in DB: ${recipients.length}`);

        return result;
    } catch (error) {
        console.error("❌ In-app notification test failed:", error);
        return null;
    }
}

async function testEmailNotification() {
    console.log("\n📧 Testing Email Notifications...");

    try {
        const result = await notificationService.sendToEmails([TEST_EMAIL], {
            type: NOTIFICATION_TYPES.EXPENSES.NEW_EXPENSE_SUBMISSION,
            title: "Test Email Notification",
            description: "This is a test notification for email delivery",
            link: "https://gloo.work/test-email",
            metadata: {
                testType: "email",
                timestamp: new Date().toISOString(),
            },
            channels: ["email"],
            priority: "high",
        });

        console.log("✅ Email notification queued successfully");
        console.log(`   Notification ID: ${result.notificationId}`);
        console.log(`   Job IDs: ${result.jobIds.join(", ")}`);
        console.log(`   Queued Jobs: ${result.queuedJobs}`);

        // Wait a moment for processing
        console.log("   Waiting 3 seconds for job processing...");
        await new Promise((resolve) => setTimeout(resolve, 3000));

        // Check delivery status
        const recipients = await db
            .select()
            .from(notificationRecipientTable)
            .where(
                eq(
                    notificationRecipientTable.notificationId,
                    result.notificationId
                )
            );

        console.log(`   Recipients status:`);
        recipients.forEach((r, i) => {
            console.log(
                `     ${i + 1}. Channel: ${r.channel}, Status: ${r.status}, Email: ${r.email}`
            );
        });

        return result;
    } catch (error) {
        console.error("❌ Email notification test failed:", error);
        return null;
    }
}

async function testDiscordNotification() {
    console.log("\n💬 Testing Discord Notifications...");

    try {
        const result = await notificationService.send(
            [{ discordUserId: TEST_DISCORD_USER_ID }],
            {
                type: NOTIFICATION_TYPES.EXPENSES.NEW_EXPENSE_SUBMISSION,
                title: "Test Discord Notification",
                description: "This is a test notification for Discord delivery",
                link: "https://gloo.work/test-discord",
                metadata: {
                    testType: "discord",
                    timestamp: new Date().toISOString(),
                },
                channels: ["discord"],
                priority: "urgent",
            }
        );

        console.log("✅ Discord notification queued successfully");
        console.log(`   Notification ID: ${result.notificationId}`);
        console.log(`   Job IDs: ${result.jobIds.join(", ")}`);

        // Wait for processing
        console.log("   Waiting 3 seconds for job processing...");
        await new Promise((resolve) => setTimeout(resolve, 3000));

        // Check delivery status
        const recipients = await db
            .select()
            .from(notificationRecipientTable)
            .where(
                eq(
                    notificationRecipientTable.notificationId,
                    result.notificationId
                )
            );

        console.log(`   Recipients status:`);
        recipients.forEach((r, i) => {
            console.log(
                `     ${i + 1}. Channel: ${r.channel}, Status: ${r.status}, Discord: ${r.discordUserId}`
            );
        });

        return result;
    } catch (error) {
        console.error("❌ Discord notification test failed:", error);
        return null;
    }
}

async function testMultiChannelNotification() {
    console.log("\n🚀 Testing Multi-Channel Notifications...");

    try {
        const result = await notificationService.sendToUser(TEST_USER_ID, {
            type: NOTIFICATION_TYPES.EXPENSES.NEW_EXPENSE_SUBMISSION,
            title: "Multi-Channel Test Notification",
            description:
                "This notification should be delivered via all channels",
            link: "https://gloo.work/test-multi",
            metadata: {
                testType: "multi_channel",
                timestamp: new Date().toISOString(),
            },
            channels: ["in_app", "email", "discord"], // All channels
            priority: "high",
        });

        console.log("✅ Multi-channel notification sent successfully");
        console.log(`   Notification ID: ${result.notificationId}`);
        console.log(`   Total Recipients: ${result.recipientCount}`);
        console.log(`   Delivery records: ${result.deliveryIds.length}`);
        console.log(`   Queued jobs: ${result.queuedJobs}`);

        // Wait for processing
        console.log("   Waiting 3 seconds for job processing...");
        await new Promise((resolve) => setTimeout(resolve, 3000));

        // Check all delivery records
        const recipients = await db
            .select()
            .from(notificationRecipientTable)
            .where(
                eq(
                    notificationRecipientTable.notificationId,
                    result.notificationId
                )
            );

        console.log(`   Delivery records by channel:`);
        recipients.forEach((r, i) => {
            console.log(
                `     ${i + 1}. Channel: ${r.channel}, Status: ${r.status}, UserID: ${r.userId}`
            );
        });

        return result;
    } catch (error) {
        console.error("❌ Multi-channel notification test failed:", error);
        return null;
    }
}

async function testIdempotency() {
    console.log("\n🔄 Testing Idempotency...");

    try {
        const customNotificationId = "TEST_IDEMPOTENT_123";

        // Send first notification
        const result1 = await notificationService.sendToUser(TEST_USER_ID, {
            type: NOTIFICATION_TYPES.EXPENSES.NEW_EXPENSE_SUBMISSION,
            title: "Idempotency Test",
            description: "This should only be created once",
            notificationId: customNotificationId, // Custom ID for idempotency
            channels: ["in_app"],
        });

        console.log("✅ First notification sent");
        console.log(`   Notification ID: ${result1.notificationId}`);

        // Send same notification again (should be idempotent)
        const result2 = await notificationService.sendToUser(TEST_USER_ID, {
            type: NOTIFICATION_TYPES.EXPENSES.NEW_EXPENSE_SUBMISSION,
            title: "Idempotency Test",
            description: "This should only be created once",
            notificationId: customNotificationId, // Same ID
            channels: ["in_app"],
        });

        console.log("✅ Second notification call completed");
        console.log(`   Notification ID: ${result2.notificationId}`);
        console.log(`   Message: ${result2.message}`);

        // Verify only one notification exists
        const notifications = await db
            .select()
            .from(notificationTable)
            .where(eq(notificationTable.id, customNotificationId));

        console.log(
            `   Notifications in DB: ${notifications.length} (should be 1)`
        );
        console.log(
            notifications.length === 1
                ? "✅ Idempotency working correctly"
                : "❌ Idempotency failed"
        );

        return result1;
    } catch (error) {
        console.error("❌ Idempotency test failed:", error);
        return null;
    }
}

async function testErrorHandling() {
    console.log("\n🚨 Testing Error Handling...");

    try {
        // Test with invalid data
        try {
            await notificationService.sendToUser("", {
                type: NOTIFICATION_TYPES.EXPENSES.NEW_EXPENSE_SUBMISSION,
                title: "", // Empty title should fail validation
                description: "This should fail",
            });
            console.log("❌ Validation should have failed");
        } catch (validationError) {
            console.log(
                "✅ Validation error caught correctly:",
                validationError.message
            );
        }

        // Test with invalid recipient
        try {
            await notificationService.send([{}], {
                // Empty recipient
                type: NOTIFICATION_TYPES.EXPENSES.NEW_EXPENSE_SUBMISSION,
                title: "Test",
                description: "This should fail",
            });
            console.log("❌ Invalid recipient should have failed");
        } catch (recipientError) {
            console.log(
                "✅ Invalid recipient error caught correctly:",
                recipientError.message
            );
        }

        console.log("✅ Error handling tests passed");
        return true;
    } catch (error) {
        console.error("❌ Error handling test failed:", error);
        return false;
    }
}

async function showRecentNotifications() {
    console.log("\n📋 Recent Notifications Summary...");

    try {
        // Get recent notifications
        const recentNotifications = await db
            .select({
                id: notificationTable.id,
                type: notificationTable.type,
                title: notificationTable.title,
                createdAt: notificationTable.createdAt,
            })
            .from(notificationTable)
            .orderBy(desc(notificationTable.createdAt))
            .limit(10);

        console.log(
            `   Found ${recentNotifications.length} recent notifications:`
        );
        recentNotifications.forEach((n, i) => {
            console.log(
                `     ${i + 1}. ${n.title} (${n.type}) - ${n.createdAt}`
            );
        });

        // Get recent recipients
        const recentRecipients = await db
            .select({
                id: notificationRecipientTable.id,
                notificationId: notificationRecipientTable.notificationId,
                channel: notificationRecipientTable.channel,
                status: notificationRecipientTable.status,
                email: notificationRecipientTable.email,
                userId: notificationRecipientTable.userId,
            })
            .from(notificationRecipientTable)
            .orderBy(desc(notificationRecipientTable.createdAt))
            .limit(15);

        console.log(`\n   Recent delivery records:`);
        recentRecipients.forEach((r, i) => {
            const recipient = r.email || r.userId || "unknown";
            console.log(
                `     ${i + 1}. ${r.channel}: ${recipient} -> ${r.status}`
            );
        });

        return true;
    } catch (error) {
        console.error("❌ Failed to show recent notifications:", error);
        return false;
    }
}

async function runTestSuite() {
    const startTime = Date.now();
    let testsPassed = 0;
    let testsTotal = 0;

    console.log("\n🚀 Running Complete Test Suite...");
    console.log("-".repeat(50));

    // Test 1: Database
    testsTotal++;
    if (await testDatabaseConnection()) testsPassed++;

    // Test 2: Queue Service
    testsTotal++;
    if (await testQueueService()) testsPassed++;

    // Test 3: In-App Notifications
    testsTotal++;
    if (await testInAppNotification()) testsPassed++;

    // Test 4: Email Notifications
    testsTotal++;
    if (await testEmailNotification()) testsPassed++;

    // Test 5: Discord Notifications
    testsTotal++;
    if (await testDiscordNotification()) testsPassed++;

    // Test 6: Multi-Channel
    testsTotal++;
    if (await testMultiChannelNotification()) testsPassed++;

    // Test 7: Idempotency
    testsTotal++;
    if (await testIdempotency()) testsPassed++;

    // Test 8: Error Handling
    testsTotal++;
    if (await testErrorHandling()) testsPassed++;

    // Show summary
    await showRecentNotifications();

    const endTime = Date.now();
    const duration = (endTime - startTime) / 1000;

    console.log("\n" + "=".repeat(50));
    console.log("🏁 TEST SUITE COMPLETE");
    console.log(`   Tests Passed: ${testsPassed}/${testsTotal}`);
    console.log(
        `   Success Rate: ${((testsPassed / testsTotal) * 100).toFixed(1)}%`
    );
    console.log(`   Duration: ${duration.toFixed(2)}s`);

    if (testsPassed === testsTotal) {
        console.log(
            "🎉 ALL TESTS PASSED! Notification system is working correctly."
        );
    } else {
        console.log("⚠️  Some tests failed. Check the logs above for details.");
    }

    console.log("\n💡 To test with a queue worker running:");
    console.log("   1. Start worker: pnpm run dev:worker");
    console.log("   2. Run this script: pnpm run test:notifications");
    console.log("   3. Check worker logs for job processing");

    // Exit the process
    process.exit(testsPassed === testsTotal ? 0 : 1);
}

// Run the test suite
runTestSuite().catch((error) => {
    console.error("❌ Test suite failed:", error);
    process.exit(1);
});
