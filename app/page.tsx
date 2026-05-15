"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bell,
  CalendarDays,
  Check,
  ChevronLeft,
  Copy,
  ImagePlus,
  Loader2,
  Menu,
  Plus,
  Sparkles,
  Ticket,
  Trash2,
  Upload,
  X
} from "lucide-react";
import { filterCoupons, formatDday, maskBarcode, resolveStatus, seedCoupons } from "@/lib/coupons";
import type { AnalyzeResult, Coupon, CouponFilter } from "@/lib/types";

const storageKey = "barcode-vault-coupons";

const filters: Array<{ key: CouponFilter; label: string }> = [
  { key: "all", label: "전체" },
  { key: "active", label: "내 쿠폰" },
  { key: "soon", label: "임박" },
  { key: "used", label: "사용완료" }
];

const initialForm = {
  brandName: "",
  productName: "",
  barcodeNumber: "",
  expiresAt: ""
};

export default function Home() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [filter, setFilter] = useState<CouponFilter>("all");
  const [selectedCoupon, setSelectedCoupon] = useState<Coupon | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [uploadedFileName, setUploadedFileName] = useState("");
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [confidence, setConfidence] = useState<AnalyzeResult["confidence"] | undefined>();

  useEffect(() => {
    const stored = window.localStorage.getItem(storageKey);
    setCoupons(stored ? JSON.parse(stored) : seedCoupons());
  }, []);

  useEffect(() => {
    if (coupons.length) {
      window.localStorage.setItem(storageKey, JSON.stringify(coupons));
    }
  }, [coupons]);

  const visibleCoupons = useMemo(() => filterCoupons(coupons, filter), [coupons, filter]);
  const urgentCount = useMemo(() => filterCoupons(coupons, "soon").length, [coupons]);

  function resetUpload() {
    setIsUploadOpen(false);
    setPreviewUrl("");
    setUploadedFileName("");
    setForm(initialForm);
    setConfidence(undefined);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function handleFileChange(file?: File) {
    if (!file) return;

    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    setUploadedFileName(file.name);
    setIsUploadOpen(true);
    setForm(initialForm);
    setConfidence(undefined);
  }

  async function analyzeImage() {
    if (!previewUrl) return;

    setIsAnalyzing(true);

    try {
      const response = await fetch("/api/ai/analyze-barcode-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileName: uploadedFileName })
      });

      const result = (await response.json()) as AnalyzeResult;
      setForm({
        brandName: result.brandName,
        productName: result.productName,
        barcodeNumber: result.barcodeNumber,
        expiresAt: result.expiresAt
      });
      setConfidence(result.confidence);
    } finally {
      setIsAnalyzing(false);
    }
  }

  async function saveCoupon() {
    if (!form.brandName || !form.productName || !form.barcodeNumber || !form.expiresAt) return;

    const coupon: Coupon = {
      id: crypto.randomUUID(),
      ...form,
      imageUrl: previewUrl,
      status: "active",
      createdAt: new Date().toISOString(),
      aiConfidence: confidence
    };

    setCoupons((current) => [coupon, ...current]);
    resetUpload();

    await fetch("/api/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(coupon)
    }).catch(() => undefined);
  }

  function markAsUsed(couponId: string) {
    setCoupons((current) =>
      current.map((coupon) => (coupon.id === couponId ? { ...coupon, status: "used" } : coupon))
    );
    setSelectedCoupon(null);
  }

  function deleteCoupon(couponId: string) {
    setCoupons((current) => current.filter((coupon) => coupon.id !== couponId));
    setSelectedCoupon(null);
  }

  return (
    <main className="app-shell">
      <section className="phone-frame" aria-label="바코드 보관함 애플리케이션">
        <header className="top-bar">
          <button className="icon-button" aria-label="메뉴">
            <Menu size={20} />
          </button>
          <h1>바코드 보관함</h1>
          <button className="icon-button notification" aria-label="알림">
            <Bell size={19} />
            {urgentCount > 0 ? <span>{urgentCount}</span> : null}
          </button>
        </header>

        <nav className="tabs" aria-label="쿠폰 필터">
          {filters.map((item) => (
            <button
              key={item.key}
              className={filter === item.key ? "active" : ""}
              onClick={() => setFilter(item.key)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <section className="summary-band">
          <div>
            <span>만료 임박</span>
            <strong>{urgentCount}개</strong>
          </div>
          <div>
            <span>보관 중</span>
            <strong>{filterCoupons(coupons, "active").length}개</strong>
          </div>
        </section>

        <section className="coupon-list" aria-label="쿠폰 목록">
          {visibleCoupons.length ? (
            visibleCoupons.map((coupon) => (
              <button className="coupon-card" key={coupon.id} onClick={() => setSelectedCoupon(coupon)}>
                <CouponThumb coupon={coupon} />
                <span className="coupon-main">
                  <span className="coupon-title">{coupon.productName}</span>
                  <span className="coupon-brand">{coupon.brandName}</span>
                  <span className="coupon-code">{maskBarcode(coupon.barcodeNumber)}</span>
                </span>
                <span className="coupon-meta">
                  <span className={`badge ${badgeClass(coupon)}`}>{formatDday(coupon.expiresAt)}</span>
                  <span>{coupon.expiresAt}</span>
                </span>
              </button>
            ))
          ) : (
            <div className="empty-state">
              <Ticket size={28} />
              <strong>표시할 쿠폰이 없어요</strong>
              <p>이미지 업로드로 새 바코드를 등록해보세요.</p>
            </div>
          )}
        </section>

        <footer className="quick-compose">
          <button className="upload-inline" onClick={() => fileRef.current?.click()}>
            <ImagePlus size={18} />
            이미지 업로드
          </button>
          <button className="primary-fab" onClick={() => fileRef.current?.click()} aria-label="등록">
            <Plus size={21} />
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(event) => handleFileChange(event.target.files?.[0])}
          />
        </footer>
      </section>

      {isUploadOpen ? (
        <UploadPanel
          previewUrl={previewUrl}
          uploadedFileName={uploadedFileName}
          form={form}
          confidence={confidence}
          isAnalyzing={isAnalyzing}
          setForm={setForm}
          onClose={resetUpload}
          onAnalyze={analyzeImage}
          onSave={saveCoupon}
        />
      ) : null}

      {selectedCoupon ? (
        <DetailPanel
          coupon={selectedCoupon}
          onClose={() => setSelectedCoupon(null)}
          onUsed={() => markAsUsed(selectedCoupon.id)}
          onDelete={() => deleteCoupon(selectedCoupon.id)}
        />
      ) : null}
    </main>
  );
}

function CouponThumb({ coupon }: { coupon: Coupon }) {
  if (coupon.imageUrl) {
    return <img className="coupon-thumb" src={coupon.imageUrl} alt="" />;
  }

  return (
    <span className="coupon-thumb fallback">
      <Ticket size={22} />
    </span>
  );
}

function badgeClass(coupon: Coupon) {
  const status = resolveStatus(coupon);
  const dday = new Date(`${coupon.expiresAt}T00:00:00`).getTime() - new Date().setHours(0, 0, 0, 0);

  if (status === "used") return "used";
  if (status === "expired") return "expired";
  if (dday <= 7 * 86400000) return "soon";
  return "default";
}

type UploadPanelProps = {
  previewUrl: string;
  uploadedFileName: string;
  form: typeof initialForm;
  confidence?: AnalyzeResult["confidence"];
  isAnalyzing: boolean;
  setForm: React.Dispatch<React.SetStateAction<typeof initialForm>>;
  onClose: () => void;
  onAnalyze: () => void;
  onSave: () => void;
};

function UploadPanel({
  previewUrl,
  uploadedFileName,
  form,
  confidence,
  isAnalyzing,
  setForm,
  onClose,
  onAnalyze,
  onSave
}: UploadPanelProps) {
  const isReady = form.brandName && form.productName && form.barcodeNumber && form.expiresAt;

  return (
    <div className="sheet-backdrop">
      <section className="bottom-sheet" aria-label="이미지 업로드와 AI 분석">
        <div className="sheet-header">
          <button className="icon-button" onClick={onClose} aria-label="닫기">
            <X size={20} />
          </button>
          <h2>새 바코드 등록</h2>
          <span />
        </div>

        <div className="preview-box">
          <img src={previewUrl} alt="업로드한 바코드 이미지 미리보기" />
          <div>
            <strong>{uploadedFileName}</strong>
            <span>AI가 바코드와 만료일을 추출합니다.</span>
          </div>
        </div>

        <button className="analyze-button" onClick={onAnalyze} disabled={isAnalyzing}>
          {isAnalyzing ? <Loader2 className="spin" size={18} /> : <Sparkles size={18} />}
          {isAnalyzing ? "분석 중" : "AI로 인식하기"}
        </button>

        <div className="form-grid">
          <label>
            브랜드명
            <input
              value={form.brandName}
              onChange={(event) => setForm((prev) => ({ ...prev, brandName: event.target.value }))}
              placeholder="예: 스타벅스"
            />
          </label>
          <label>
            상품명
            <input
              value={form.productName}
              onChange={(event) => setForm((prev) => ({ ...prev, productName: event.target.value }))}
              placeholder="예: 아이스 아메리카노"
            />
          </label>
          <label>
            바코드 번호
            <input
              value={form.barcodeNumber}
              onChange={(event) => setForm((prev) => ({ ...prev, barcodeNumber: event.target.value }))}
              inputMode="numeric"
              placeholder="숫자만 입력"
            />
          </label>
          <label>
            만료일
            <input
              type="date"
              value={form.expiresAt}
              onChange={(event) => setForm((prev) => ({ ...prev, expiresAt: event.target.value }))}
            />
          </label>
        </div>

        {confidence ? (
          <div className="confidence-row">
            <span>바코드 {Math.round(confidence.barcode * 100)}%</span>
            <span>만료일 {Math.round(confidence.expiresAt * 100)}%</span>
            <span>상품명 {Math.round(confidence.productName * 100)}%</span>
          </div>
        ) : null}

        <button className="save-button" onClick={onSave} disabled={!isReady}>
          <Upload size={18} />
          저장하기
        </button>
      </section>
    </div>
  );
}

function DetailPanel({
  coupon,
  onClose,
  onUsed,
  onDelete
}: {
  coupon: Coupon;
  onClose: () => void;
  onUsed: () => void;
  onDelete: () => void;
}) {
  async function copyBarcode() {
    await navigator.clipboard.writeText(coupon.barcodeNumber);
  }

  return (
    <div className="detail-view">
      <section className="detail-card">
        <header className="detail-header">
          <button className="icon-button" onClick={onClose} aria-label="뒤로">
            <ChevronLeft size={22} />
          </button>
          <h2>{coupon.brandName}</h2>
          <button className="icon-button danger" onClick={onDelete} aria-label="삭제">
            <Trash2 size={18} />
          </button>
        </header>

        <div className="barcode-stage">
          <CouponThumb coupon={coupon} />
          <strong>{coupon.productName}</strong>
          <span className="barcode-number">{coupon.barcodeNumber}</span>
        </div>

        <div className="detail-metrics">
          <div>
            <CalendarDays size={18} />
            <span>만료일</span>
            <strong>{coupon.expiresAt}</strong>
          </div>
          <div>
            <Ticket size={18} />
            <span>남은 기간</span>
            <strong>{formatDday(coupon.expiresAt)}</strong>
          </div>
        </div>

        <div className="detail-actions">
          <button onClick={copyBarcode}>
            <Copy size={18} />
            번호 복사
          </button>
          <button className="complete" onClick={onUsed} disabled={coupon.status === "used"}>
            <Check size={18} />
            사용완료
          </button>
        </div>
      </section>
    </div>
  );
}
