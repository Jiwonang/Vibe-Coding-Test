export type CouponStatus = "active" | "used" | "expired";

export type Coupon = {
  id: string;
  brandName: string;
  productName: string;
  barcodeNumber: string;
  imageUrl: string;
  expiresAt: string;
  status: CouponStatus;
  createdAt: string;
  aiConfidence?: {
    barcode?: number;
    expiresAt?: number;
    productName?: number;
  };
};

export type AnalyzeResult = {
  brandName: string;
  productName: string;
  barcodeNumber: string;
  expiresAt: string;
  confidence: {
    barcode: number;
    expiresAt: number;
    productName: number;
  };
};

export type CouponFilter = "all" | "active" | "soon" | "used";
