import { useEffect, useState } from 'react';

import {
  type CreateListingInput,
  type CreatePropertyInput,
  type CreateUnitInput,
  type DuplicatePropertyMatch,
  type InternalListingDto,
  type PartnerDto,
  type PropertyCategory,
  type PropertyDto,
  type PropertyUnitDto,
  type ProvinceDto,
  type DistrictDto,
  type WardDto,
  checkPropertyDuplicate,
  createListing,
  createPartner,
  createProperty,
  createPropertyUnit,
  getDistricts,
  getPartners,
  getProvinces,
  getWards,
  submitListing,
  uploadMediaFile,
} from '../lib/api';

const CATEGORY_LABELS: Record<PropertyCategory, string> = {
  BOARDING_ROOM: 'Phòng trọ / KTX / Sleepbox',
  APARTMENT_HOUSE: 'Căn hộ / Nhà nguyên căn',
  COMMERCIAL_SPACE: 'Mặt bằng kinh doanh',
  SALE_TRANSFER: 'Bán / Sang nhượng BĐS',
};

const QUICK_AMENITY_CHIPS = [
  'Máy lạnh',
  'Tủ lạnh',
  'Máy giặt riêng',
  'Gác lửng đúc',
  'Thang máy',
  'Wifi tốc độ cao',
  'Giờ giấc tự do',
  'Khóa cổng vân tay',
  'Bãi giữ xe rộng',
  'PCCC chuẩn & Chuông báo cháy',
  'Không chung chủ',
  'Đồng hồ điện nước riêng',
];

export function FieldCollectionPage() {
  const [step, setStep] = useState<number>(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Geo state
  const [provinces, setProvinces] = useState<ProvinceDto[]>([]);
  const [districts, setDistricts] = useState<DistrictDto[]>([]);
  const [wards, setWards] = useState<WardDto[]>([]);

  // Step 1: Partner state
  const [partners, setPartners] = useState<PartnerDto[]>([]);
  const [selectedPartnerId, setSelectedPartnerId] = useState<string>('');
  const [showNewPartnerForm, setShowNewPartnerForm] = useState(false);
  const [newPartnerName, setNewPartnerName] = useState('');
  const [newPartnerPhone, setNewPartnerPhone] = useState('');
  const [newPartnerType, setNewPartnerType] = useState<'OWNER' | 'BROKER' | 'BOTH'>('OWNER');

  // Step 2: Property state
  const [selectedProvinceId, setSelectedProvinceId] = useState('');
  const [selectedDistrictId, setSelectedDistrictId] = useState('');
  const [selectedWardId, setSelectedWardId] = useState('');
  const [propCategory, setPropCategory] = useState<PropertyCategory>('BOARDING_ROOM');
  const [propName, setPropName] = useState('');
  const [propExactAddress, setPropExactAddress] = useState('');
  const [propLat, setPropLat] = useState<number>(10.0301);
  const [propLng, setPropLng] = useState<number>(105.7703);
  const [gettingGps, setGettingGps] = useState(false);
  const [duplicateMatches, setDuplicateMatches] = useState<DuplicatePropertyMatch[]>([]);
  const [createdProperty, setCreatedProperty] = useState<PropertyDto | null>(null);

  // Step 3: Unit state
  const [units, setUnits] = useState<PropertyUnitDto[]>([]);
  const [unitCode, setUnitCode] = useState('P.101');
  const [unitName, setUnitName] = useState('Phòng 101');
  const [unitCategory, setUnitCategory] = useState('SINGLE_ROOM');
  const [unitArea, setUnitArea] = useState<number>(20);
  const [unitRentPrice, setUnitRentPrice] = useState<number>(2500000);
  const [unitDeposit, setUnitDeposit] = useState<number>(2500000);
  const [unitAvailableCount, setUnitAvailableCount] = useState<number>(1);

  // Step 4: Listing state
  const [listingTitle, setListingTitle] = useState('');
  const [listingDescription, setListingDescription] = useState('');
  const [listingPrice, setListingPrice] = useState<number>(2500000);
  const [listingDeposit, setListingDeposit] = useState<number>(2500000);
  const [listingArea, setListingArea] = useState<number>(20);
  const [createdListing, setCreatedListing] = useState<InternalListingDto | null>(null);

  // Step 5: Photos state
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploadProgress, setUploadProgress] = useState<string>('');
  const [uploadedCount, setUploadedCount] = useState<number>(0);

  // Step 6: Result
  const [submittedListing, setSubmittedListing] = useState<InternalListingDto | null>(null);

  // Initial load
  useEffect(() => {
    void getPartners({ pageSize: 50 })
      .then((res) => {
        setPartners(res.data);
        if (res.data.length > 0 && res.data[0]) {
          setSelectedPartnerId(res.data[0].id);
        }
      })
      .catch(() => {});

    void getProvinces()
      .then((provs) => {
        setProvinces(provs);
        if (provs.length > 0 && provs[0]) {
          setSelectedProvinceId(provs[0].id);
          void loadDistricts(provs[0].code);
        }
      })
      .catch(() => {});
  }, []);

  const loadDistricts = async (provCode: string) => {
    try {
      const dists = await getDistricts(provCode);
      setDistricts(dists);
      if (dists.length > 0 && dists[0]) {
        setSelectedDistrictId(dists[0].id);
        void loadWards(dists[0].code);
      }
    } catch {
      setDistricts([]);
    }
  };

  const loadWards = async (distCode: string) => {
    try {
      const wds = await getWards(distCode);
      setWards(wds);
      if (wds.length > 0 && wds[0]) {
        setSelectedWardId(wds[0].id);
      }
    } catch {
      setWards([]);
    }
  };

  // GPS Current Location
  const handleGetGps = () => {
    if (!navigator.geolocation) {
      setError('Trình duyệt không hỗ trợ Geolocation');
      return;
    }
    setGettingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        let lat = Number(pos.coords.latitude.toFixed(6));
        let lng = Number(pos.coords.longitude.toFixed(6));

        // Kiểm tra xem GPS có nằm trong địa giới Cần Thơ (Lat 9.8 - 10.25, Lng 105.5 - 106.0) không
        const isInsideCanTho = lat >= 9.8 && lat <= 10.25 && lng >= 105.5 && lng <= 106.0;
        if (!isInsideCanTho) {
          setError(
            `⚠️ Tọa độ GPS của thiết bị (${lat}, ${lng}) đang ở ngoài địa phận Cần Thơ (ví dụ: đang test ở tỉnh khác). Hệ thống tự động ghim về trung tâm Ninh Kiều Cần Thơ (10.0301, 105.7703) để bảo đảm dữ liệu chuẩn xác.`
          );
          lat = 10.0301;
          lng = 105.7703;
        } else {
          setError(null);
        }

        setPropLat(lat);
        setPropLng(lng);
        setGettingGps(false);
        void checkDuplicates(lat, lng);
      },
      (err) => {
        setGettingGps(false);
        setError(`Không thể lấy tọa độ GPS: ${err.message}`);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  // Check duplicate 50m
  const checkDuplicates = async (lat: number, lng: number) => {
    if (!selectedPartnerId) return;
    try {
      const res = await checkPropertyDuplicate({
        partnerId: selectedPartnerId,
        propertyCategory: propCategory,
        exactLocation: { lat, lng },
        radiusM: 50,
      });
      setDuplicateMatches(res.matches);
    } catch {
      // ignore
    }
  };

  // Step 1: Submit Partner or Select Partner
  const handleNextStep1 = async () => {
    if (showNewPartnerForm) {
      if (!newPartnerName.trim() || !newPartnerPhone.trim() || !selectedProvinceId) {
        setError('Vui lòng điền đủ tên, số điện thoại và tỉnh thành');
        return;
      }
      try {
        setLoading(true);
        const p = await createPartner({
          type: newPartnerType,
          fullName: newPartnerName.trim(),
          displayName: newPartnerName.trim(),
          phone: newPartnerPhone.trim(),
          provinceId: selectedProvinceId,
          source: 'FIELD_VISIT',
        });
        setPartners([p, ...partners]);
        setSelectedPartnerId(p.id);
        setShowNewPartnerForm(false);
        setStep(2);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Lỗi tạo đối tác');
      } finally {
        setLoading(false);
      }
    } else {
      if (!selectedPartnerId) {
        setError('Vui lòng chọn một đối tác');
        return;
      }
      setError(null);
      setStep(2);
    }
  };

  // Step 2: Create Property
  const handleNextStep2 = async () => {
    if (!propName.trim() || !propExactAddress.trim() || !selectedProvinceId || !selectedDistrictId || !selectedWardId) {
      setError('Vui lòng điền đầy đủ tên tài sản, địa chỉ chính xác và địa giới');
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const payload: CreatePropertyInput = {
        partnerId: selectedPartnerId,
        provinceId: selectedProvinceId,
        districtId: selectedDistrictId,
        wardId: selectedWardId,
        propertyCategory: propCategory,
        name: propName.trim(),
        exactAddress: propExactAddress.trim(),
        exactLocation: { lat: propLat, lng: propLng },
      };
      const p = await createProperty(payload);
      setCreatedProperty(p);

      // Pre-populate listing defaults
      const titleDefault = `${CATEGORY_LABELS[propCategory]} - ${p.name}`;
      setListingTitle(titleDefault);
      setListingDescription(`Cho thuê ${CATEGORY_LABELS[propCategory]} tại ${p.exactAddress}. Đầy đủ tiện ích, an ninh tốt, gần các trục đường chính và tiện ích xung quanh.`);
      setStep(3);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi khi tạo bất động sản');
    } finally {
      setLoading(false);
    }
  };

  // Step 3: Add Unit
  const handleAddUnit = async () => {
    if (!createdProperty) return;
    try {
      setLoading(true);
      setError(null);
      const payload: CreateUnitInput = {
        code: unitCode.trim(),
        name: unitName.trim(),
        unitCategory,
        areaM2: unitArea,
        standardRentPrice: unitRentPrice,
        depositAmount: unitDeposit,
        availableRoomCount: unitAvailableCount,
        electricityBillingMode: 'METER',
        electricityPricePerKwh: 3800,
        waterBillingMode: 'METER',
        waterPricePerM3: 20000,
      };
      const u = await createPropertyUnit(createdProperty.id, payload);
      setUnits([...units, u]);
      // Prepare next unit code
      setUnitCode(`P.10${units.length + 2}`);
      setUnitName(`Phòng 10${units.length + 2}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi thêm hạng phòng');
    } finally {
      setLoading(false);
    }
  };

  // Step 4: Create Listing
  const handleNextStep4 = async () => {
    if (!createdProperty) return;
    if (listingTitle.trim().length < 10) {
      setError('Tiêu đề tin đăng phải từ 10 ký tự trở lên');
      return;
    }
    if (listingDescription.trim().length < 50) {
      setError('Mô tả tin đăng phải từ 50 ký tự trở lên');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const isSale = propCategory === 'SALE_TRANSFER';
      const slug = `${listingTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}-${Date.now().toString().slice(-4)}`;
      const payload: CreateListingInput = {
        propertyId: createdProperty.id,
        unitId: units.length > 0 ? units[0]?.id : undefined,
        listingType: isSale ? 'SALE' : 'RENT',
        propertyCategory: propCategory,
        title: listingTitle.trim(),
        slug,
        description: listingDescription.trim(),
        priceAmount: listingPrice,
        priceUnit: isSale ? 'TOTAL' : 'PER_MONTH',
        depositAmount: listingDeposit,
        areaM2: listingArea,
        ...(isSale
          ? {
              saleDetails: {
                legalStatus: 'SO_HONG',
                planningStatus: 'CLEAR',
                handoverStatus: 'READY',
              },
            }
          : {
              rentalDetails: {
                electricityBillingMode: 'METER',
                electricityPrice: 3800,
                waterBillingMode: 'PER_PERSON',
                waterPricePerPerson: 100000,
                minLeaseMonths: 6,
                maxOccupants: 2,
                hasPrivateWc: true,
              },
            }),
      };

      const l = await createListing(payload);
      setCreatedListing(l);
      setStep(5);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi tạo tin đăng');
    } finally {
      setLoading(false);
    }
  };

  // Step 5: Upload Photos
  const handleUploadFiles = async () => {
    if (!createdListing) return;
    if (selectedFiles.length === 0) {
      // Can skip upload if user wishes
      setStep(6);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      let count = 0;
      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];
        if (!file) continue;
        setUploadProgress(`Đang tải ảnh ${i + 1}/${selectedFiles.length}: ${file.name}…`);
        const role = i === 0 ? 'COVER' : 'GALLERY';
        await uploadMediaFile(file, role, 'LISTING', createdListing.id);
        count++;
        setUploadedCount(count);
      }
      setUploadProgress('Tải ảnh hoàn tất!');
      setStep(6);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi khi tải ảnh lên');
    } finally {
      setLoading(false);
    }
  };

  // Step 6: Submit Listing for Review
  const handleSubmitForReview = async () => {
    if (!createdListing) return;
    try {
      setLoading(true);
      setError(null);
      const res = await submitListing(createdListing.id);
      setSubmittedListing(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi khi gửi duyệt tin');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-ink-900">Wizard Nhập Nguồn Thực Địa</h1>
        <p className="text-sm text-ink-600">
          Quy trình chuẩn hóa dành cho Supply Collector: Đối tác → Tài sản (GPS 50m) → Hạng phòng → Tin đăng → Ảnh → Gửi duyệt.
        </p>
      </div>

      {/* Step Indicators */}
      <div className="flex items-center justify-between overflow-x-auto rounded-card border border-ink-100 bg-white p-3 shadow-card text-xs">
        {[
          { num: 1, label: 'Đối tác' },
          { num: 2, label: 'Tài sản' },
          { num: 3, label: 'Hạng phòng' },
          { num: 4, label: 'Tin đăng' },
          { num: 5, label: 'Ảnh' },
          { num: 6, label: 'Gửi duyệt' },
        ].map((s) => (
          <div
            key={s.num}
            className={`flex items-center gap-1.5 px-2 py-1 font-medium ${
              step === s.num
                ? 'text-brand-700'
                : step > s.num
                ? 'text-green-600'
                : 'text-ink-400'
            }`}
          >
            <span
              className={`grid h-5 w-5 place-items-center rounded-full text-xs ${
                step === s.num
                  ? 'bg-brand-600 text-white'
                  : step > s.num
                  ? 'bg-green-100 text-green-700'
                  : 'bg-ink-100 text-ink-500'
              }`}
            >
              {step > s.num ? '✓' : s.num}
            </span>
            <span className="whitespace-nowrap">{s.label}</span>
          </div>
        ))}
      </div>

      {error && (
        <div className="rounded-card bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* STEP 1: Đối tác */}
      {step === 1 && (
        <div className="rounded-card border border-ink-100 bg-white p-6 shadow-card space-y-4">
          <h2 className="text-base font-bold text-ink-900">Bước 1: Chọn hoặc Tạo Đối tác nguồn cung</h2>

          {!showNewPartnerForm ? (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-ink-700">Chọn đối tác đã có</label>
                <select
                  value={selectedPartnerId}
                  onChange={(e) => { setSelectedPartnerId(e.target.value); }}
                  className="mt-1 w-full rounded-card border border-ink-200 px-3 py-2 text-sm"
                >
                  {partners.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} - {p.displayName} ({p.phoneMasked})
                    </option>
                  ))}
                </select>
              </div>

              <div className="text-center">
                <span className="text-xs text-ink-400">hoặc</span>
              </div>

              <button
                type="button"
                onClick={() => { setShowNewPartnerForm(true); }}
                className="w-full rounded-card border border-dashed border-brand-300 bg-brand-50/50 py-2.5 text-xs font-semibold text-brand-700 hover:bg-brand-50"
              >
                + Tạo đối tác mới ngay tại thực địa
              </button>
            </div>
          ) : (
            <div className="space-y-3 rounded-card border border-ink-200 bg-ink-50/50 p-4">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-ink-800">Thông tin đối tác mới</span>
                <button
                  type="button"
                  onClick={() => { setShowNewPartnerForm(false); }}
                  className="text-xs text-ink-500 hover:text-ink-700"
                >
                  Quay lại chọn danh sách
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-ink-700">Họ tên đối tác *</label>
                  <input
                    type="text"
                    value={newPartnerName}
                    onChange={(e) => { setNewPartnerName(e.target.value); }}
                    placeholder="Anh Nam (Chủ nhà)"
                    className="mt-1 w-full rounded-card border border-ink-200 px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink-700">Số điện thoại *</label>
                  <input
                    type="tel"
                    value={newPartnerPhone}
                    onChange={(e) => { setNewPartnerPhone(e.target.value); }}
                    placeholder="0912345678"
                    className="mt-1 w-full rounded-card border border-ink-200 px-3 py-1.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-700">Phân loại</label>
                <div className="mt-1 flex gap-2">
                  {(['OWNER', 'BROKER', 'BOTH'] as const).map((t) => (
                    <button
                      type="button"
                      key={t}
                      onClick={() => { setNewPartnerType(t); }}
                      className={`flex-1 rounded-card py-1 text-xs font-medium ${
                        newPartnerType === t
                          ? 'bg-brand-600 text-white'
                          : 'border border-ink-200 bg-white text-ink-700'
                      }`}
                    >
                      {t === 'OWNER' ? 'Chủ nhà' : t === 'BROKER' ? 'Môi giới' : 'Cả hai'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end pt-4 border-t border-ink-100">
            <button
              type="button"
              disabled={loading}
              onClick={() => { void handleNextStep1(); }}
              className="rounded-card bg-brand-600 px-5 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
            >
              {loading ? 'Đang xử lý…' : 'Tiếp tục: Nhập Tài sản →'}
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: Tài sản & Check trùng 50m */}
      {step === 2 && (
        <div className="rounded-card border border-ink-100 bg-white p-6 shadow-card space-y-4">
          <h2 className="text-base font-bold text-ink-900">Bước 2: Thông tin Bất động sản & Vị trí GPS</h2>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-ink-700">Loại hình sản phẩm *</label>
              <select
                value={propCategory}
                onChange={(e) => {
                  const val = e.target.value as PropertyCategory;
                  setPropCategory(val);
                  void checkDuplicates(propLat, propLng);
                }}
                className="mt-1 w-full rounded-card border border-ink-200 px-3 py-2 text-sm"
              >
                {(['BOARDING_ROOM', 'APARTMENT_HOUSE', 'COMMERCIAL_SPACE', 'SALE_TRANSFER'] as const).map((c) => (
                  <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-700">Tên định danh tài sản *</label>
              <input
                type="text"
                value={propName}
                onChange={(e) => { setPropName(e.target.value); }}
                placeholder="Nhà trọ Hồng Mai 2"
                className="mt-1 w-full rounded-card border border-ink-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-ink-700">Địa chỉ thực tế chi tiết (số nhà, hẻm, đường) *</label>
            <input
              type="text"
              value={propExactAddress}
              onChange={(e) => { setPropExactAddress(e.target.value); }}
              placeholder="123/45 Đường 3 Tháng 2, Phường Xuân Khánh..."
              className="mt-1 w-full rounded-card border border-ink-200 px-3 py-2 text-sm"
            />
          </div>

          {/* Địa giới hành chính */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-ink-700">Tỉnh / Thành phố *</label>
              <select
                value={selectedProvinceId}
                onChange={(e) => {
                  setSelectedProvinceId(e.target.value);
                  const prov = provinces.find((p) => p.id === e.target.value);
                  if (prov) void loadDistricts(prov.code);
                }}
                className="mt-1 w-full rounded-card border border-ink-200 px-2 py-1.5 text-xs"
              >
                {provinces.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-700">Quận / Huyện *</label>
              <select
                value={selectedDistrictId}
                onChange={(e) => {
                  setSelectedDistrictId(e.target.value);
                  const dist = districts.find((d) => d.id === e.target.value);
                  if (dist) void loadWards(dist.code);
                }}
                className="mt-1 w-full rounded-card border border-ink-200 px-2 py-1.5 text-xs"
              >
                {districts.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-700">Phường / Xã *</label>
              <select
                value={selectedWardId}
                onChange={(e) => { setSelectedWardId(e.target.value); }}
                className="mt-1 w-full rounded-card border border-ink-200 px-2 py-1.5 text-xs"
              >
                {wards.map((w) => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* GPS Coordinates & Duplicate Check */}
          <div className="rounded-card border border-ink-200 bg-ink-50/60 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-ink-800">Tọa độ thực tế (PostGIS Point)</span>
              <button
                type="button"
                onClick={handleGetGps}
                disabled={gettingGps}
                className="inline-flex items-center gap-1 rounded-card bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700 border border-brand-200 hover:bg-brand-100"
              >
                {gettingGps ? 'Đang định vị…' : '📍 Lấy GPS hiện tại'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-ink-600">Vĩ độ (Lat)</label>
                <input
                  type="number"
                  step="0.000001"
                  value={propLat}
                  onChange={(e) => {
                    const lat = parseFloat(e.target.value);
                    setPropLat(lat);
                    void checkDuplicates(lat, propLng);
                  }}
                  className="mt-1 w-full rounded-card border border-ink-200 px-3 py-1.5 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs text-ink-600">Kinh độ (Lng)</label>
                <input
                  type="number"
                  step="0.000001"
                  value={propLng}
                  onChange={(e) => {
                    const lng = parseFloat(e.target.value);
                    setPropLng(lng);
                    void checkDuplicates(propLat, lng);
                  }}
                  className="mt-1 w-full rounded-card border border-ink-200 px-3 py-1.5 text-sm font-mono"
                />
              </div>
            </div>

            {/* Cần Thơ Fast Location Presets */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[11px] font-medium text-ink-500">Ghim nhanh Cần Thơ:</span>
              {[
                { label: 'ĐH Cần Thơ (Khu II)', lat: 10.0301, lng: 105.7703 },
                { label: 'ĐH Y Dược', lat: 10.0339, lng: 105.7539 },
                { label: 'Hưng Lợi', lat: 10.0200, lng: 105.7718 },
                { label: 'Bến Ninh Kiều', lat: 10.0345, lng: 105.7875 },
              ].map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setPropLat(p.lat);
                    setPropLng(p.lng);
                    setError(null);
                    void checkDuplicates(p.lat, p.lng);
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-800 transition"
                >
                  {p.label}
                </button>
              ))}
            </div>

            {/* Warning if duplicates found in 50m */}
            {duplicateMatches.length > 0 && (
              <div className="rounded-card border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 space-y-1">
                <div className="font-bold flex items-center gap-1">
                  <span>⚠️ Cảnh báo: Phát hiện {duplicateMatches.length} tài sản trùng trong bán kính 50m!</span>
                </div>
                {duplicateMatches.map((m) => (
                  <div key={m.id} className="pl-4">
                    • <strong>{m.name}</strong> ({m.exactAddress}) — cách <strong>{m.distanceMeters.toFixed(1)}m</strong>
                  </div>
                ))}
                <p className="text-[11px] text-amber-700 italic pt-1">
                  Vui lòng kiểm tra kỹ tránh tạo trùng lặp nguồn hàng từ cùng một chủ nhà.
                </p>
              </div>
            )}
          </div>

          <div className="flex justify-between pt-4 border-t border-ink-100">
            <button
              type="button"
              onClick={() => { setStep(1); }}
              className="rounded-card border border-ink-200 px-4 py-2 text-xs font-medium text-ink-700 hover:bg-ink-50"
            >
              ← Quay lại
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => { void handleNextStep2(); }}
              className="rounded-card bg-brand-600 px-5 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
            >
              {loading ? 'Đang tạo…' : 'Tiếp tục: Hạng phòng →'}
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: Hạng phòng (Units) */}
      {step === 3 && (
        <div className="rounded-card border border-ink-100 bg-white p-6 shadow-card space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-base font-bold text-ink-900">Bước 3: Hạng phòng & Đơn vị cho thuê</h2>
              <p className="text-xs text-ink-500">Tài sản: {createdProperty?.name} ({CATEGORY_LABELS[propCategory]})</p>
            </div>
            <span className="rounded-full bg-ink-100 px-2.5 py-0.5 text-xs font-medium text-ink-700">
              Đã thêm {units.length} phòng
            </span>
          </div>

          {/* Form thêm nhanh phòng */}
          <div className="rounded-card border border-ink-200 bg-ink-50/50 p-4 space-y-3">
            <div className="text-xs font-bold text-ink-800">+ Thêm phòng / hạng phòng</div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-ink-700">Mã phòng</label>
                <input
                  type="text"
                  value={unitCode}
                  onChange={(e) => { setUnitCode(e.target.value); }}
                  placeholder="P.101"
                  className="mt-1 w-full rounded-card border border-ink-200 px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-700">Tên hiển thị</label>
                <input
                  type="text"
                  value={unitName}
                  onChange={(e) => { setUnitName(e.target.value); }}
                  placeholder="Phòng 101 (Ban công)"
                  className="mt-1 w-full rounded-card border border-ink-200 px-3 py-1.5 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-ink-700">Loại phòng</label>
                <select
                  value={unitCategory}
                  onChange={(e) => { setUnitCategory(e.target.value); }}
                  className="mt-1 w-full rounded-card border border-ink-200 px-3 py-1.5 text-sm"
                >
                  <option value="SINGLE_ROOM">Phòng đơn (Single Room)</option>
                  <option value="STUDIO">Studio</option>
                  <option value="ONE_BEDROOM">1 Phòng ngủ (1BR)</option>
                  <option value="TWO_BEDROOM">2 Phòng ngủ (2BR)</option>
                  <option value="DORM_BED">Giường KTX (Dorm)</option>
                  <option value="SLEEPBOX">Sleepbox</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-700">Tiền cọc (₫)</label>
                <input
                  type="number"
                  step="100000"
                  value={unitDeposit}
                  onChange={(e) => { setUnitDeposit(Number(e.target.value)); }}
                  className="mt-1 w-full rounded-card border border-ink-200 px-3 py-1.5 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-ink-700">Diện tích (m²)</label>
                <input
                  type="number"
                  min="5"
                  value={unitArea}
                  onChange={(e) => { setUnitArea(Number(e.target.value)); }}
                  className="mt-1 w-full rounded-card border border-ink-200 px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-700">Giá thuê chuẩn (₫)</label>
                <input
                  type="number"
                  step="100000"
                  value={unitRentPrice}
                  onChange={(e) => {
                    setUnitRentPrice(Number(e.target.value));
                    setListingPrice(Number(e.target.value));
                  }}
                  className="mt-1 w-full rounded-card border border-ink-200 px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-700">Số phòng trống</label>
                <input
                  type="number"
                  min="0"
                  value={unitAvailableCount}
                  onChange={(e) => { setUnitAvailableCount(Number(e.target.value)); }}
                  className="mt-1 w-full rounded-card border border-ink-200 px-3 py-1.5 text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => { void handleAddUnit(); }}
                className="rounded-card bg-brand-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-brand-700 disabled:opacity-50"
              >
                {loading ? 'Đang thêm…' : '+ Lưu phòng vào danh sách'}
              </button>
            </div>
          </div>

          {/* Danh sách phòng đã thêm */}
          {units.length > 0 && (
            <div className="overflow-x-auto rounded-card border border-ink-200">
              <table className="min-w-full divide-y divide-ink-200 text-xs">
                <thead className="bg-ink-50 font-semibold text-ink-700">
                  <tr>
                    <th className="px-3 py-2 text-left">Mã</th>
                    <th className="px-3 py-2 text-left">Tên phòng</th>
                    <th className="px-3 py-2 text-right">Diện tích</th>
                    <th className="px-3 py-2 text-right">Giá thuê</th>
                    <th className="px-3 py-2 text-center">Trống</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-100">
                  {units.map((u) => (
                    <tr key={u.id}>
                      <td className="px-3 py-2 font-mono font-bold text-brand-700">{u.code}</td>
                      <td className="px-3 py-2">{u.name}</td>
                      <td className="px-3 py-2 text-right">{u.areaM2} m²</td>
                      <td className="px-3 py-2 text-right font-medium">
                        {u.standardRentPrice ? `${u.standardRentPrice.toLocaleString('vi-VN')} ₫` : 'Thương lượng'}
                      </td>
                      <td className="px-3 py-2 text-center">{u.availableRoomCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex justify-between pt-4 border-t border-ink-100">
            <button
              type="button"
              onClick={() => { setStep(2); }}
              className="rounded-card border border-ink-200 px-4 py-2 text-xs font-medium text-ink-700 hover:bg-ink-50"
            >
              ← Quay lại
            </button>
            <button
              type="button"
              onClick={() => { setStep(4); }}
              className="rounded-card bg-brand-600 px-5 py-2 text-sm font-medium text-white hover:bg-brand-700"
            >
              Tiếp tục: Tạo Tin đăng →
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: Tin đăng (Listing) */}
      {step === 4 && (
        <div className="rounded-card border border-ink-100 bg-white p-6 shadow-card space-y-4">
          <h2 className="text-base font-bold text-ink-900">Bước 4: Soạn thảo Tin đăng</h2>

          <div>
            <label className="block text-xs font-medium text-ink-700">Tiêu đề tin đăng (≥ 10 ký tự) *</label>
            <input
              type="text"
              value={listingTitle}
              onChange={(e) => { setListingTitle(e.target.value); }}
              placeholder="Cho thuê phòng trọ cao cấp gần Đại học Cần Thơ..."
              className="mt-1 w-full rounded-card border border-ink-200 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-ink-700">Giá niêm yết (₫) *</label>
              <input
                type="number"
                step="100000"
                value={listingPrice}
                onChange={(e) => { setListingPrice(Number(e.target.value)); }}
                className="mt-1 w-full rounded-card border border-ink-200 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-700">Tiền cọc (₫)</label>
              <input
                type="number"
                step="100000"
                value={listingDeposit}
                onChange={(e) => { setListingDeposit(Number(e.target.value)); }}
                className="mt-1 w-full rounded-card border border-ink-200 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-700">Diện tích (m²) *</label>
              <input
                type="number"
                min="5"
                value={listingArea}
                onChange={(e) => { setListingArea(Number(e.target.value)); }}
                className="mt-1 w-full rounded-card border border-ink-200 px-3 py-1.5 text-sm"
              />
            </div>
          </div>

          {/* Chọn nhanh tiện ích dạng chip/tag */}
          <div>
            <label className="block text-xs font-medium text-ink-700 mb-1.5">
              Chọn nhanh tiện ích thực địa (Bấm để tự động đưa vào mô tả)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_AMENITY_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => {
                    setListingDescription((prev) => {
                      if (prev.includes(chip)) return prev;
                      const suffix = prev.trim() ? `\n• ${chip}` : `• ${chip}`;
                      return prev + suffix;
                    });
                  }}
                  className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-emerald-600 hover:bg-emerald-50 hover:text-emerald-800 transition"
                >
                  + {chip}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-ink-700">Mô tả chi tiết (≥ 50 ký tự) *</label>
            <textarea
              rows={4}
              value={listingDescription}
              onChange={(e) => { setListingDescription(e.target.value); }}
              placeholder="Mô tả tiện ích, an ninh, bãi giữ xe, giờ giấc, đồng hồ điện nước riêng..."
              className="mt-1 w-full rounded-card border border-ink-200 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-between pt-4 border-t border-ink-100">
            <button
              type="button"
              onClick={() => { setStep(3); }}
              className="rounded-card border border-ink-200 px-4 py-2 text-xs font-medium text-ink-700 hover:bg-ink-50"
            >
              ← Quay lại
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => { void handleNextStep4(); }}
              className="rounded-card bg-brand-600 px-5 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
            >
              {loading ? 'Đang tạo tin…' : 'Tiếp tục: Tải ảnh →'}
            </button>
          </div>
        </div>
      )}

      {/* STEP 5: Tải ảnh (Media Upload) */}
      {step === 5 && (
        <div className="rounded-card border border-ink-100 bg-white p-6 shadow-card space-y-4">
          <div>
            <h2 className="text-base font-bold text-ink-900">Bước 5: Tải ảnh thực địa</h2>
            <p className="text-xs text-ink-500">
              Ảnh sẽ được tự động xóa EXIF/GPS, sinh các biến thể WebP và đóng dấu watermark &quot;TayDo Rental&quot;.
            </p>
          </div>

          <div className="rounded-card border-2 border-dashed border-ink-300 p-6 text-center space-y-3">
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,video/mp4"
              onChange={(e) => {
                if (e.target.files) {
                  setSelectedFiles(Array.from(e.target.files));
                }
              }}
              className="block w-full text-xs text-ink-500 file:mr-4 file:rounded-card file:border-0 file:bg-brand-50 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-brand-700 hover:file:bg-brand-100"
            />
            {selectedFiles.length > 0 && (
              <p className="text-xs font-medium text-ink-800">
                Đã chọn {selectedFiles.length} tệp (Ảnh đầu tiên sẽ là Ảnh bìa COVER)
              </p>
            )}
          </div>

          {uploadProgress && (
            <div className="rounded-card bg-brand-50 p-3 text-xs text-brand-800 font-medium">
              {uploadProgress}
            </div>
          )}

          <div className="flex justify-between pt-4 border-t border-ink-100">
            <button
              type="button"
              onClick={() => { setStep(4); }}
              className="rounded-card border border-ink-200 px-4 py-2 text-xs font-medium text-ink-700 hover:bg-ink-50"
            >
              ← Quay lại
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => { void handleUploadFiles(); }}
              className="rounded-card bg-brand-600 px-5 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
            >
              {loading ? 'Đang tải lên…' : selectedFiles.length > 0 ? 'Tải ảnh & Tiếp tục →' : 'Bỏ qua tải ảnh →'}
            </button>
          </div>
        </div>
      )}

      {/* STEP 6: Gửi duyệt (Submit for Review) */}
      {step === 6 && (
        <div className="rounded-card border border-ink-100 bg-white p-6 shadow-card space-y-4">
          <h2 className="text-base font-bold text-ink-900">Bước 6: Xác nhận & Gửi kiểm duyệt</h2>

          {!submittedListing ? (
            <div className="space-y-4">
              <div className="rounded-card border border-ink-200 bg-ink-50/50 p-4 text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-ink-600">Mã tin đăng:</span>
                  <span className="font-mono font-bold text-brand-700">{createdListing?.code}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-600">Tiêu đề:</span>
                  <span className="font-medium text-ink-900">{createdListing?.title}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-600">Loại hình:</span>
                  <span>{CATEGORY_LABELS[propCategory]}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-600">Giá:</span>
                  <span className="font-bold text-brand-700">
                    {createdListing?.priceAmount ? `${createdListing.priceAmount.toLocaleString('vi-VN')} ₫` : 'Thương lượng'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-600">Tài sản:</span>
                  <span>{createdProperty?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-600">Số ảnh đã tải:</span>
                  <span className="font-bold text-green-700">{uploadedCount} ảnh</span>
                </div>
              </div>

              <div className="rounded-card bg-blue-50 p-4 text-xs text-blue-900 space-y-1">
                <p className="font-semibold">Quy tắc duyệt chéo (Luật 4 - AGENTS.md):</p>
                <p>
                  Tin đăng sau khi bấm <strong>&quot;Gửi duyệt tin&quot;</strong> sẽ chuyển sang trạng thái <code>PENDING_REVIEW</code> và được đưa vào Hàng đợi kiểm duyệt. Theo quy định, người thu thập không được tự duyệt tin của chính mình.
                </p>
              </div>

              <div className="flex justify-between pt-4 border-t border-ink-100">
                <button
                  type="button"
                  onClick={() => { setStep(5); }}
                  className="rounded-card border border-ink-200 px-4 py-2 text-xs font-medium text-ink-700 hover:bg-ink-50"
                >
                  ← Quay lại
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => { void handleSubmitForReview(); }}
                  className="rounded-card bg-green-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-green-700 disabled:opacity-50 shadow-sm"
                >
                  {loading ? 'Đang gửi duyệt…' : '🚀 Gửi duyệt tin ngay (Submit)'}
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 space-y-4">
              <div className="inline-grid h-16 w-16 place-items-center rounded-full bg-green-100 text-green-700 text-3xl">
                ✓
              </div>
              <h3 className="text-lg font-bold text-ink-900">Gửi duyệt tin thành công!</h3>
              <p className="text-xs text-ink-600 max-w-md mx-auto">
                Tin đăng mã <strong>{submittedListing.code}</strong> đã được chuyển tới hàng đợi kiểm duyệt ở trạng thái <code>PENDING_REVIEW</code>.
              </p>

              <div className="pt-4 flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    // Reset to start a new collection
                    setStep(1);
                    setSubmittedListing(null);
                    setCreatedProperty(null);
                    setCreatedListing(null);
                    setUnits([]);
                    setSelectedFiles([]);
                    setPropName('');
                    setPropExactAddress('');
                    setDuplicateMatches([]);
                  }}
                  className="rounded-card border border-ink-200 bg-ink-50 px-4 py-2 text-xs font-medium text-ink-700 hover:bg-ink-100"
                >
                  + Nhập nguồn tiếp theo
                </button>
                <a
                  href="/moderation"
                  className="rounded-card bg-brand-600 px-4 py-2 text-xs font-medium text-white hover:bg-brand-700"
                >
                  Tới hàng đợi kiểm duyệt →
                </a>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
