import { NextResponse } from "next/server";
import type { AnalyzeResult } from "@/lib/types";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    imageUrl?: string;
    fileName?: string;
  };

  if (process.env.OPENAI_API_KEY && body.imageUrl) {
    const analyzed = await analyzeWithVisionApi(body.imageUrl);
    return NextResponse.json(analyzed);
  }

  return NextResponse.json(createMockAnalysis(body.fileName));
}

async function analyzeWithVisionApi(imageUrl: string): Promise<AnalyzeResult> {
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      model: "gpt-4.1-mini",
      input: [
        {
          role: "user",
          content: [
            {
              type: "input_text",
              text:
                "이미지에서 브랜드명, 상품명, 바코드 번호, 만료일을 추출해 JSON만 반환해줘. " +
                "스키마: { brandName, productName, barcodeNumber, expiresAt, confidence: { barcode, expiresAt, productName } }. " +
                "expiresAt은 YYYY-MM-DD 형식이어야 해."
            },
            {
              type: "input_image",
              image_url: imageUrl
            }
          ]
        }
      ],
      text: {
        format: {
          type: "json_schema",
          name: "barcode_coupon",
          schema: {
            type: "object",
            additionalProperties: false,
            required: ["brandName", "productName", "barcodeNumber", "expiresAt", "confidence"],
            properties: {
              brandName: { type: "string" },
              productName: { type: "string" },
              barcodeNumber: { type: "string" },
              expiresAt: { type: "string" },
              confidence: {
                type: "object",
                additionalProperties: false,
                required: ["barcode", "expiresAt", "productName"],
                properties: {
                  barcode: { type: "number" },
                  expiresAt: { type: "number" },
                  productName: { type: "number" }
                }
              }
            }
          }
        }
      }
    })
  });

  if (!response.ok) {
    throw new Error("AI image analysis failed");
  }

  const data = await response.json();
  const text = data.output_text ?? "{}";
  return JSON.parse(text) as AnalyzeResult;
}

function createMockAnalysis(fileName = ""): AnalyzeResult {
  const lowered = fileName.toLowerCase();
  const brandName = lowered.includes("star") || fileName.includes("스타")
    ? "스타벅스"
    : lowered.includes("olive") || fileName.includes("올리브")
      ? "올리브영"
      : "GS25";

  const productName =
    brandName === "스타벅스"
      ? "아이스 카페 아메리카노 T"
      : brandName === "올리브영"
        ? "온라인 전용 할인 쿠폰"
        : "모바일 금액권 5,000원";

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 5);

  return {
    brandName,
    productName,
    barcodeNumber: String(Math.floor(8800000000000 + Math.random() * 99999999999)),
    expiresAt: expiresAt.toISOString().slice(0, 10),
    confidence: {
      barcode: 0.96,
      expiresAt: 0.9,
      productName: 0.82
    }
  };
}
