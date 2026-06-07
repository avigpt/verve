import { TelemetryInstance } from "./model";

export async function createRecord(sessionId: string, eventType: string): Promise<void> {
    await TelemetryInstance.create({
        sessionId,
        eventType
    });
}
