import "dotenv/config";
import { syncLatestGmailMetadata } from '../lib/email/fetch-threads';

async function main() {
  const userId = 'cmqgnfcnd0000pkskl5927szf';
  console.log(`Starting sync for user: ${userId}`);
  try {
    const result = await syncLatestGmailMetadata(userId);
    console.log("Sync completed successfully:", result);
  } catch (err) {
    console.error("Sync failed with error:", err);
  }
}

main();
