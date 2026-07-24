import type { Database } from "firebase-admin/database";
import {
    FirebaseAccountBusinessTimezoneProvider
} from "../timezone/FirebaseAccountBusinessTimezoneProvider.js";
import {
    FirebaseAccountBusinessTimezoneRepository
} from "../timezone/FirebaseAccountBusinessTimezoneRepository.js";
import {
    CanonicalDocumentNumberAllocationService
} from "./CanonicalDocumentNumberAllocationService.js";
import {
    FirebaseDocumentNumberAllocationRepository
} from "./FirebaseDocumentNumberAllocationRepository.js";

export function createCanonicalDocumentNumberAllocationService(
    database: Database,
    now: () => number = () => Date.now()
): CanonicalDocumentNumberAllocationService {
    const timezoneRepository =
        new FirebaseAccountBusinessTimezoneRepository(database);
    return new CanonicalDocumentNumberAllocationService(
        new FirebaseDocumentNumberAllocationRepository(database),
        new FirebaseAccountBusinessTimezoneProvider(timezoneRepository),
        now
    );
}
