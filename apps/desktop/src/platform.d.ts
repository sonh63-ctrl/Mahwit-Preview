import type { LocalOperationalRecord } from "@mahwit/domain";

export {};

declare global {
  interface Window {
    mahwitPlatform?: {
      platform: string;
      runtime: "electron";
      getGeographyCounts: () => Promise<{ districts: number; subdistricts: number; villages: number }>;
      listDistricts: () => Promise<Array<{
        code: string;
        nameAr: string;
        nameEn: string;
        referenceOrder: number;
        referenceStatus: string;
      }>>;
      listAssociations: () => Promise<Array<{ id: string; districtId: string; districtCode: string; districtName: string; officialName: string }>>;
      listGroups: () => Promise<Array<{ id: string; associationId: string; districtId: string; name: string; groupType: string; formationDate: string; status: string; createdAt: string }>>;
      saveGroup: (input: { id: string; name: string; districtId: string; groupType?: string; formationDate?: string; createdAt?: string }) => Promise<{ saved: boolean; group: unknown }>;
      listFarmers: () => Promise<Array<{ id: string; associationId: string; districtId: string; fullName: string; phone: string; groupId: string; status: string; createdAt: string }>>;
      saveFarmer: (input: { id: string; associationId: string; fullName: string; phone?: string; groupId?: string; createdAt?: string }) => Promise<{ saved: boolean; farmer: unknown }>;
      listMemberships: () => Promise<Array<{ id: string; farmerId: string; farmerName: string; associationId: string; districtId: string; membershipNumber: string; startDate: string; endDate: string; status: string; createdAt: string }>>;
      saveMembership: (input: { id: string; farmerId: string; associationId: string; membershipNumber?: string; startDate?: string; endDate?: string; membershipStatus: string; createdAt?: string }) => Promise<{ saved: boolean; membership: unknown }>;
      listRecords: () => Promise<LocalOperationalRecord[]>;
      saveRecord: (record: unknown) => Promise<{ saved: boolean }>;
      exportData: () => Promise<{ canceled: boolean; count?: number }>;
      importData: () => Promise<{ canceled: boolean; inserted: number; skipped: number }>;
    };
  }
}
