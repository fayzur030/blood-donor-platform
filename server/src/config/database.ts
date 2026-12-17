import { MongoClient } from "mongodb";
import mongoose from "mongoose";

import { env } from "./env.js";

const authMongoClient = new MongoClient(env.mongodbUri);

export const authDatabase = authMongoClient.db();

let connectionPromise: Promise<void> | undefined;

export function connectDatabase(): Promise<void> {
  if (!connectionPromise) {
    connectionPromise = (async () => {
      try {
        const connectionResults = await Promise.allSettled([
          authMongoClient.connect(),
          mongoose.connect(env.mongodbUri),
        ]);

        const failedConnection = connectionResults.find(
          (result) => result.status === "rejected",
        );

        if (failedConnection?.status === "rejected") {
          throw failedConnection.reason;
        }
      } catch (error) {
        await Promise.allSettled([
          authMongoClient.close(),
          mongoose.disconnect(),
        ]);
        connectionPromise = undefined;
        throw error;
      }
    })();
  }

  return connectionPromise;
}
