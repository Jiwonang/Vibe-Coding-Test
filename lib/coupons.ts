import type { Coupon, CouponFilter } from "@/lib/types";

export function daysUntil(dateString: string) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const target = new Date(`${dateString}T00:00:00`);
  return Math.ceil((target.getTime() - today.getTime()) / 86400000);
}

export function resolveStatus(coupon: Coupon) {
  if (coupon.status === "used") return "used";
  return daysUntil(coupon.expiresAt) < 0 ? "expired" : "active";
}

export function filterCoupons(coupons: Coupon[], filter: CouponFilter) {
  return coupons
    .filter((coupon) => {
      const status = resolveStatus(coupon);

      if (filter === "all") return status !== "used";
      if (filter === "active") return status === "active";
      if (filter === "soon") {
        const dday = daysUntil(coupon.expiresAt);
        return status === "active" && dday >= 0 && dday <= 7;
      }
      return status === "used";
    })
    .sort((a, b) => {
      if (filter === "used") {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }

      return new Date(a.expiresAt).getTime() - new Date(b.expiresAt).getTime();
    });
}

export function maskBarcode(value: string) {
  if (value.length <= 4) return value;
  return `•••• ${value.slice(-4)}`;
}

export function formatDday(dateString: string) {
  const dday = daysUntil(dateString);
  if (dday < 0) return "만료";
  if (dday === 0) return "오늘";
  return `D-${dday}`;
}

export function seedCoupons(): Coupon[] {
  return [
    {
      id: "demo-1",
      brandName: "스타벅스",
      productName: "아이스 카페 아메리카노 T",
      barcodeNumber: "8801234567890",
      imageUrl: "",
      expiresAt: "2026-05-20",
      status: "active",
      createdAt: new Date().toISOString(),
      aiConfidence: { barcode: 0.98, expiresAt: 0.91, productName: 0.84 }
    },
    {
      id: "demo-2",
      brandName: "GS25",
      productName: "모바일 금액권 5,000원",
      barcodeNumber: "9812345670123",
      imageUrl: "",
      expiresAt: "2026-05-18",
      status: "active",
      createdAt: new Date().toISOString(),
      aiConfidence: { barcode: 0.96, expiresAt: 0.88, productName: 0.8 }
    },
    {
      id: "demo-3",
      brandName: "올리브영",
      productName: "온라인 전용 할인 쿠폰",
      barcodeNumber: "7623094512841",
      imageUrl: "",
      expiresAt: "2026-05-31",
      status: "active",
      createdAt: new Date().toISOString(),
      aiConfidence: { barcode: 0.94, expiresAt: 0.89, productName: 0.78 }
    }
  ];
}
