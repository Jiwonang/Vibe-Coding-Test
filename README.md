# 바코드 보관함

이미지 속 바코드와 만료일을 AI로 인식해 저장하고, 만료일 기준으로 정렬해 보여주는 Next.js MVP입니다.

## 실행

```bash
npm install
npm run dev
```

브라우저에서 `http://localhost:3000`으로 접속합니다.

## 환경변수

`.env.example`을 `.env.local`로 복사한 뒤 값을 입력합니다.

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
OPENAI_API_KEY=
```

환경변수가 없어도 화면, 이미지 미리보기, AI 분석 목업, 로컬 저장소 저장은 동작합니다.

## 주요 기능

- 이미지 업로드 및 미리보기
- AI 기반 바코드/만료일 분석 API Route
- 분석 결과 수정 후 저장
- 만료일 기준 쿠폰 리스트 정렬
- 전체, 내 쿠폰, 임박, 사용완료 필터
- 상세 보기, 바코드 복사, 사용완료, 삭제
- Supabase Storage/Database 연동 골격

## Supabase 설정

1. `coupon-images` Storage bucket을 생성합니다.
2. `supabase/schema.sql`을 SQL Editor에서 실행합니다.
3. `.env.local`에 Supabase URL과 Service Role Key를 입력합니다.

운영 단계에서는 `user_id`를 Supabase Auth 사용자 ID와 연결하고 RLS 정책을 사용자별 조회/수정만 가능하게 강화해야 합니다.
