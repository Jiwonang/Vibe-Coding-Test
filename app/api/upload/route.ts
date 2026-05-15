import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase";

export async function POST(request: Request) {
  const formData = await request.formData();
  const file = formData.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ message: "file is required" }, { status: 400 });
  }

  const supabase = createSupabaseServerClient();

  if (!supabase) {
    return NextResponse.json({
      imageUrl: "",
      mode: "local-demo",
      message: "Supabase 환경변수가 없어 클라이언트 미리보기 URL을 사용합니다."
    });
  }

  const extension = file.name.split(".").pop() || "png";
  const path = `coupons/${crypto.randomUUID()}.${extension}`;
  const buffer = await file.arrayBuffer();

  const { error } = await supabase.storage.from("coupon-images").upload(path, buffer, {
    contentType: file.type,
    upsert: false
  });

  if (error) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }

  const { data } = supabase.storage.from("coupon-images").getPublicUrl(path);

  return NextResponse.json({ imageUrl: data.publicUrl });
}
