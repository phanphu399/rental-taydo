/** DTO công khai cho địa giới hành chính — không chứa trường nội bộ. */
export interface ProvinceDto {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly slug: string;
  readonly type: string;
  readonly region: string;
}

export interface DistrictDto {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly slug: string;
}

export interface WardDto {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly slug: string;
}

export interface LandmarkRef {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly slug: string;
}

export interface LandmarkDto {
  readonly id: string;
  readonly name: string;
  readonly slug: string;
  readonly category: string;
  readonly aliases: string[];
  readonly address: string | null;
  readonly description: string | null;
  readonly isFeatured: boolean;
  readonly isActive: boolean;
  readonly lat: number;
  readonly lng: number;
  readonly province: LandmarkRef;
  readonly district: LandmarkRef;
  readonly ward: LandmarkRef | null;
  readonly distanceM: number | null;
}

export interface LandmarkListFilters {
  readonly province?: string;
  readonly district?: string;
  readonly category?: string;
  readonly search?: string;
  readonly nearLat?: number;
  readonly nearLng?: number;
  readonly radiusM: number;
  readonly featuredOnly: boolean;
  readonly includeInactive: boolean;
  readonly limit: number;
}

export interface LandmarkCreateInput {
  readonly provinceId: string;
  readonly districtId: string;
  readonly wardId: string | null;
  readonly name: string;
  readonly slug: string | null;
  readonly category: string;
  readonly aliases: string[];
  readonly lng: number;
  readonly lat: number;
  readonly address: string | null;
  readonly description: string | null;
  readonly isFeatured: boolean;
  readonly sortOrder: number;
}

export interface LandmarkUpdateInput {
  readonly name?: string;
  readonly slug?: string;
  readonly category?: string;
  readonly aliases?: string[];
  readonly lng?: number;
  readonly lat?: number;
  readonly address?: string | null;
  readonly description?: string | null;
  readonly isFeatured?: boolean;
  readonly sortOrder?: number;
}
