import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase";
import type { Coupon } from "@/lib/types";

export async function GET() {
  const supabase = createSupabaseServerClient();

  if (!supabase) {
    return NextResponse.json({ items: [], mode: "local-demo" });
  }

  const { data, error } = await supabase
    .from("coupons")
    .select("*")
    .order("expires_at", { ascending: true });

  if (error) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }

  return NextResponse.json({
    items: data.map((item) => ({
      id: item.id,
      brandName: item.brand_name,
      productName: item.product_name,
      barcodeNumber: item.barcode_number,
      imageUrl: item.image_url,
      expiresAt: item.expires_at,
      status: item.status,
      createdAt: item.created_at,
      aiConfidence: item.ai_confidence
    }))
  });
}

export async function POST(request: Request) {
  const coupon = (await request.json()) as Coupon;
  const supabase = createSupabaseServerClient();

  if (!supabase) {
    return NextResponse.json({ id: coupon.id, status: coupon.status, mode: "local-demo" });
  }

  const { data, error } = await supabase
    .from("coupons")
    .insert({
      id: coupon.id,
      user_id: null,
      brand_name: coupon.brandName,
      product_name: coupon.productName,
      barcode_number: coupon.barcodeNumber,
      image_url: coupon.imageUrl,
      expires_at: coupon.expiresAt,
      status: coupon.status,
      ai_confidence: coupon.aiConfidence ?? null
    })
    .select("id,status")
    .single();

  if (error) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}
