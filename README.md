# Gorani Apps

AstroWind를 기반으로 만든 Apple 플랫폼 앱용 다국어 정적 마케팅 사이트입니다. AssetScaler, Andromeda 17K, Word Rush, AnswerByChance를 앱별 JSON에서 관리하고 한국어·영어·일본어 페이지를 정적으로 생성합니다. Pages CMS를 연결하면 코드를 직접 수정하지 않고 웹 폼으로 기존 앱 콘텐츠와 이미지를 관리할 수 있습니다.

## 요구 환경

- Node.js 22.12 이상
- pnpm 권장 (`package-lock.json`은 AstroWind 원본 호환을 위해 남아 있지만 이 프로젝트의 현재 작업 잠금 파일은 `pnpm-lock.yaml`입니다.)

## 앱 상세 페이지 회귀 검사

의존성 설치 후 아래 명령으로 로컬 빌드 결과를 검사합니다. 별도 개발 서버는 필요하지 않습니다.

```bash
pnpm exec playwright install chromium webkit
pnpm build
pnpm test:browser
```

기본 경로와 기본 콘텐츠에서 Chromium·WebKit으로 한국어·영어·일본어 상세 탐색 바의 너비 960/961px, 높이 480/481px 경계를 확인합니다. 책·타이핑·갤러리 장면의 자동 스크롤 전환 전후로 화면과 낭독용 텍스트도 비교합니다. 갤러리는 Word Rush의 스크린샷 3장과 실제 AppScene 컴포넌트로 `test-results/gallery`에 별도 빌드하며 배포되지 않습니다. 예시 앱이나 장면이 바뀌면 `scripts/test-product-browser.mjs`와 `tests/fixtures/gallery`도 갱신하세요.

검사 대상 HTML이 없거나 주요 장면 소스, `src/data/site.json`, 검사 대상 앱의 JSON이 결과물보다 최신이면 검사를 중단합니다. 그 밖의 콘텐츠나 설정을 바꾼 뒤에도 `pnpm build`를 다시 실행하세요. GitHub에서는 기본 브랜치에 반영된 후 **Actions → Browser regression → Run workflow**에서 대상 브랜치를 선택합니다. 새 빌드로 검사만 실행하며 GitHub Pages에 배포하지 않습니다.

Safari 실기기에서는 VoiceOver를 켜고 AnswerByChance의 ‘책장 넘기기’를 확인합니다. 장식용 책 본문이 별도 탐색 항목으로 읽히지 않고, 슬라이더에서 97%까지는 진행률만, 98%부터는 답변까지 한 번 읽혀야 합니다. 창 크기를 바꾸면 수동 선택을 유지하고 ‘동작 줄이기’를 켜면 마지막 장면(100%)으로 전환되어야 합니다. 이후에도 수동 조절이 가능해야 합니다. 자동 검사는 실제 음성 낭독을 대체하지 않습니다.

## 개발 서버

```bash
pnpm install
pnpm dev
```

이 저장소의 Astro 에이전트 환경에서는 백그라운드 서버도 사용할 수 있습니다.

```bash
pnpm astro dev --background
pnpm astro dev status
pnpm astro dev stop
```

## 검사와 빌드

```bash
pnpm check:astro
pnpm test:apps
pnpm test:site
pnpm test:components
pnpm test:cms
pnpm test:workflows
pnpm build
pnpm check:static
pnpm test:static
```

GitHub Actions의 Check와 Build 작업은 공식 `pnpm/setup`으로 Node.js 24, `package.json`에 고정된 pnpm 11.9.0, pnpm 저장소 캐시와 잠금 파일 기반 의존성 설치를 준비합니다. 그 뒤 Check는 `pnpm check`를, Build는 `pnpm build`를 실행합니다.

CI 환경을 로컬에서 재현할 때는 Node.js 24를 사용하고 다음 명령을 실행합니다. Corepack은 `packageManager`에 고정된 pnpm 11.9.0을 사용하며, 잠금 파일과 의존성 선언이 일치하지 않으면 설치가 실패합니다.

```bash
corepack enable
pnpm --version # 11.9.0
pnpm install --frozen-lockfile
pnpm check
pnpm build
```

의존성을 변경할 때는 `pnpm-lock.yaml`도 함께 갱신하세요.

`pnpm test:workflows`는 자동 배포가 Check → Build 검증 → Pages 산출물 업로드 → Deploy 순서를 지키는지 검사합니다. 또한 Pull Request에서는 배포 단계가 실행되지 않는지, 수동 복구 경로가 동일한 빌드 명령과 `pages` 동시성 그룹을 사용하는지, 외부 GitHub Action이 전체 커밋 SHA에 고정되어 있는지를 회귀 테스트합니다.

정적 결과물은 `dist/`에 생성됩니다. `pnpm build`는 빌드 직후 정적 출력 검증을 자동 실행하며, `pnpm check:static`으로 기존 `dist/`만 다시 검사할 수 있습니다.

정적 출력 검증은 다음 회귀를 빌드 오류로 처리합니다.

- canonical URL과 실제 생성 경로 불일치
- 존재하지 않거나 상호 연결되지 않은 hreflang 대상
- sitemap의 누락·중복·비정규 URL
- 한국어·영어·일본어 RSS의 언어, 링크, 게시물 누락
- 잘못된 robots.txt sitemap 주소와 CNAME

`pnpm test:static`은 hreflang 전체 누락, 언어 대상 교환, 추가 robots.txt sitemap 지시문을 재현하여 검증기가 해당 회귀를 실제로 차단하는지 확인합니다. 이 테스트는 `pnpm build`에 포함됩니다.

## 프로젝트 구조

```text
src/
├─ config/site.ts              # 사이트 URL, 이메일, 언어, 개인정보 날짜
├─ data/site.json              # Pages CMS에서 편집하는 메인 동영상 설정
├─ data/site-schema.ts         # 사이트 설정 타입과 런타임 검증
├─ data/app-slugs.ts           # JSON 파일명에서 앱 URL 자동 추출
├─ data/app-schema.ts          # 앱 JSON 타입과 런타임 검증
├─ data/apps.ts                # 앱별 JSON 로더
├─ data/apps/*.json            # 앱 정보와 세 언어 콘텐츠
├─ data/updates.ts             # 앱별 업데이트
├─ data/post/                  # 세 언어 Markdown 블로그 글
├─ components/apps/            # 앱 카드, CTA, 갤러리, FAQ
├─ components/site/            # 헤더, 언어 선택, SEO, JSON-LD
├─ views/                      # 실제 페이지 템플릿
└─ pages/                      # 정적 다국어 라우팅과 RSS

public/images/apps/
├─ assetscaler/
├─ andromeda-17k/
├─ word-rush/
└─ answer-by-chance/
```

한국어가 기본 언어이며 앱의 정식 URL은 짧은 slug를 사용합니다.

```text
https://apps.gorani.me/assetscaler
https://apps.gorani.me/andromeda-17k
https://apps.gorani.me/word-rush
https://apps.gorani.me/answer-by-chance
```

영어와 일본어도 같은 slug를 유지합니다: `/en/assetscaler`, `/ja/assetscaler`. `/ko` 경로도 정적으로 생성되지만 canonical과 사이트 내부 한국어 링크는 locale 없는 기본 URL을 사용합니다.

## 새 앱 추가

1. 영문 소문자·숫자·하이픈으로 slug를 정합니다. `blog`, `apps`, `privacy`, `support`, `updates`, 언어 코드 등 기존 경로는 사용할 수 없습니다.
2. `public/images/apps/<slug>/`에 이미지를 준비하고 Pages CMS → **앱 콘텐츠 → 새 항목**에서 앱 정보와 번역을 입력합니다. 또는 `src/data/apps/<slug>.json`을 직접 추가합니다.
3. 홈 쇼케이스에서 순서를 설정합니다(작은 숫자 먼저, 기본 999). 출시 전에는 Coming Soon을 선택하고 App Store URL을 비워 둡니다.
4. 개인정보처리방침은 검토 중으로 두고, 검증한 문서를 `src/data/privacy.ts`에 추가한 뒤에만 공개로 전환합니다. 업데이트는 `src/data/updates.ts`에 추가합니다.

생성 시 입력한 slug로 파일명이 결정됩니다. 이후 URL과 이미지 폴더 기준은 JSON 파일명이며, CMS의 slug 값만 수정해도 주소는 바뀌지 않습니다. 이름 변경과 삭제는 CMS에서 차단됩니다. 별도 목록 수정 없이 홈, 상세, 지원 경로가 생성됩니다.

## Pages CMS로 사이트와 앱 콘텐츠 수정

저장소 루트의 `.pages.yml`이 사이트 설정과 앱 편집 화면을 정의합니다. Pages CMS는 별도 콘텐츠 데이터베이스 없이 `src/data/site.json`, `src/data/apps/*.json`, `public/videos/`와 `public/images/`를 GitHub에 저장하며, 저장된 브랜치가 `main`이면 기존 GitHub Actions가 사이트를 자동으로 다시 배포합니다.

1. [Pages CMS](https://app.pagescms.org)에 GitHub 계정으로 로그인합니다.
2. GitHub App 설치 범위를 `swift-man/apps.gorani.me` 저장소로만 제한합니다.
3. 저장소와 편집할 브랜치를 선택합니다.
4. 메인 동영상은 **사이트 설정**, 앱 정보는 **앱 콘텐츠**에서 수정합니다.
5. 저장 후 GitHub Actions의 Check와 Build 결과를 확인합니다.

바로 배포하려면 `main`에서 저장합니다. 코드리뷰를 거치려면 먼저 GitHub에서 콘텐츠용 브랜치를 만들고 Pages CMS에서 그 브랜치를 선택해 저장한 뒤 PR을 생성합니다.

편집 화면에서 지원하는 항목:

- 메인 동영상 사용 여부, MP4 업로드 또는 외부 HTTPS 링크 선택
- 포스터 이미지, 자동 재생, 음소거, 반복 재생, 컨트롤 표시
- 앱 이름, 플랫폼, 카테고리, 출시 및 개인정보처리방침 상태
- App Store URL, 테마, 사용하는 Apple 서비스
- 앱 아이콘, Hero, 스크린샷, 공유 이미지 선택과 업로드
- 한국어·영어·일본어 제목, 설명, 기능, 사용 방법, FAQ, SEO 문구
- 이미지의 실제 너비와 높이

앱 이미지 경로는 반드시 `/images/apps/<slug>/` 안에 있어야 합니다. JSON 형식, 필수 번역, 출시 상태와 App Store URL의 조합, 이미지 파일 존재 여부와 실제 크기는 `pnpm test:apps`와 정적 빌드에서 검증됩니다. 동영상 입력 방식, 경로, HTTPS URL과 자동 재생·음소거 조합은 `pnpm test:site`에서 검사하며, `.pages.yml`과 JSON의 중첩 필드 대응은 `pnpm test:cms`에서 검증됩니다.

## 앱 이미지 교체

각 앱 폴더에서 다음 파일을 같은 이름으로 교체합니다.

```text
icon.webp          512×512 권장
hero.webp          상세 첫 화면
screenshot-1.webp
screenshot-2.webp
screenshot-3.webp
og.webp            1200×630
```

현재 파일은 깨진 링크가 생기지 않도록 만든 완성형 placeholder입니다. 이미지 교체 시 데이터의 `heroSize`와 각 screenshot의 `width`, `height`도 실제 크기에 맞춰 수정해야 CLS를 방지할 수 있습니다.

플랫폼별 스크린샷 권장 비율:

- macOS: 16:10
- iPhone 및 iPad: 세로 9:16
- Apple TV: 16:9

`scripts/generate-placeholders.mjs`를 실행하면 현재 placeholder가 다시 생성됩니다. 실제 이미지를 넣은 뒤에는 이 스크립트를 실행하지 마세요.

## 스크롤 브랜딩

- **사이트 설정** → 언어별 브랜드 슬로건, 스크롤 애니메이션, 메인 영상 확대 효과를 설정합니다. 메인 영상이 꺼져 있으면 산과 고라니가 등장하는 풍경 위에 앱 아이콘을 표시합니다. 앱별 영상이 없으면 Hero 이미지와 처음 두 스크린샷을 겹쳐 보여줍니다.
- **앱 콘텐츠** → 앱 선택 → **홈 쇼케이스**에서 배경(theme/paper/night), 효과(zoom/rise/tilt/still), MP4 업로드 또는 외부 직접 링크를 설정합니다. 외부 링크 → 업로드 파일 → Hero 이미지 순으로 사용합니다. 영상은 직접 재생하며 Hero 이미지를 포스터로 사용합니다.
- 앱별 강조 문구는 **다국어 콘텐츠 → 제목**, 대표 이미지는 **Hero 이미지**에서 바꿉니다. 홈 노출 순서는 앱별 `showcase.order`의 오름차순입니다. 0 이상 소수도 허용하므로 1과 2 사이에 넣으려면 1.5를 입력하세요.
- 작은 화면에서는 기본 CSS 장면의 고정을 해제하지만 영상은 선택한 고정 거리를 유지하고, 동작 줄이기 설정에서는 스크롤 연출을 끕니다. JavaScript가 없어도 앱 링크와 영상 컨트롤을 사용할 수 있습니다.

**앱 콘텐츠 → 상세 페이지 스크롤 연출**에서 장면을 선택합니다. 새 앱은 별도 코드 없이 기본 색상과 앱 화면 시퀀스를 사용합니다. `detailScene`을 생략하면 `gallery`가 적용되어 아이콘과 등록한 스크린샷 1~8장이 순서대로 전환됩니다. 다른 선택지는 배율 분리(scale), 은하와 시계(cosmos), 타이핑(typing), 책장 넘김(book)입니다. 색상 테마와 독립적으로 선택할 수 있습니다.

상세 첫 화면, 앱 장면, 기능, 스크린샷, 사용 방법과 마지막 버튼까지 스크롤에 반응합니다. **사이트 설정 → 스크롤 애니메이션**으로 홈과 상세 연출을 함께 끌 수 있습니다. 홈 쇼케이스의 개별 효과는 상세 연출과 별개입니다.

## 영상 스크롤 연동

1. Pages CMS → **사이트 설정 → 스크롤 애니메이션**을 켭니다.
2. 홈은 **사이트 설정 → 메인 동영상**, 앱 상세는 **앱 콘텐츠 → 앱 선택 → 상세 페이지 동영상**에서 각각 지정합니다. 앱의 홈 쇼케이스 MP4와는 별도입니다.
3. **동영상 사용**을 켜고 **동영상 입력 방식**에서 파일 업로드 또는 HTTPS 직접 링크를 선택한 뒤 해당 MP4와 선택 사항인 포스터를 지정합니다.
4. **스크롤 연동**을 켜고 **스크롤 고정 거리**를 선택합니다. 짧게·보통·길게는 각각 화면 높이의 1·2·3배 동안 영상을 고정합니다. 고정 안 함은 화면을 통과하는 동안 연동합니다. 짧고 탐색이 빠른 MP4를 권장합니다.
5. 저장 후 스크롤을 내리거나 올리면 영상이 앞뒤로 움직이고 멈추면 해당 장면을 유지합니다. 연동 중에는 음소거되며 일반 재생 옵션과 메인 영상 확대 효과는 적용되지 않습니다. 시스템 동작 줄이기, 사이트 스크롤 끄기 또는 JS 비활성 상태에서는 직접 재생할 수 있습니다.

**스크롤 연동**만 끄면 일반 영상으로 전환됩니다. **동영상 사용**을 끄면 홈 아이콘 또는 기존 앱별 연출로 돌아갑니다. 기존 앱에는 설정을 추가할 필요가 없습니다. 직접 편집 시 앱 JSON의 `detailVideo`에 아래 `homeVideo`와 같은 형식을 사용합니다. 활성화한 영상에는 선택한 소스가 필요합니다. 영상 길이가 확인되고 처음부터 끝까지 끊김 없이 탐색할 수 있기 전에는 화면을 고정하지 않고 직접 재생 컨트롤을 표시합니다. 이때 직접 재생을 시작하면 페이지를 다시 열 때까지 직접 재생을 유지합니다.

## 메인 동영상 설정

Pages CMS의 **사이트 설정 → 메인 동영상**에서 파일 업로드와 외부 링크 중 하나를 선택할 수 있습니다.

### MP4 파일 업로드

1. **동영상 입력 방식**을 `MP4 파일 업로드`로 선택합니다.
2. **업로드한 MP4 파일**에서 기존 파일을 선택하거나 새 파일을 업로드합니다.
3. **동영상 사용**을 켜고 저장합니다.

업로드 파일은 `public/videos/`에 저장되고 `/videos/<파일명>.mp4` 주소로 제공됩니다. Git 기록에 파일이 계속 남으므로 짧고 용량이 작은 메인 영상에 적합합니다.

### 외부 MP4 링크

1. **동영상 입력 방식**을 `외부 MP4 링크`로 선택합니다.
2. **외부 MP4 URL**에 `https://`로 시작하는 직접 재생 주소를 입력합니다.
3. **동영상 사용**을 켜고 저장합니다.

YouTube나 Vimeo의 영상 페이지 주소는 HTML5 `<video>`에서 직접 재생되지 않습니다. 외부 링크는 브라우저가 MP4 파일을 바로 받을 수 있는 HTTPS 주소를 사용해야 합니다. 큰 영상은 저장소 크기에 영향을 주지 않는 외부 미디어 저장소나 CDN 링크를 권장합니다.

코드에서 직접 수정할 때는 `src/data/site.json`의 `homeVideo` 값만 변경합니다. 아래 예시는 전체 파일이 아닙니다.

```json
{
  "homeVideo": {
    "enabled": true,
    "scrub": true,
    "hold": "medium",
    "sourceMode": "upload",
    "uploadedFile": "/videos/home-hero.mp4",
    "externalUrl": "",
    "poster": "/og-gorani.webp",
    "autoplay": true,
    "muted": true,
    "loop": true,
    "controls": true
  }
}
```

- 자동 재생은 브라우저 정책상 `muted: true`가 필요합니다.
- iPhone 인라인 재생을 위해 `playsinline`이 이미 적용되어 있습니다.
- 일반 재생 모드에서는 자동 재생 또는 컨트롤 중 하나를 제공해야 합니다.
- 자동 재생이 브라우저 정책으로 거부되면 컨트롤을 자동으로 표시합니다.
- `prefers-reduced-motion` 사용자는 초기 자동 재생 없이 컨트롤을 표시하며, 실행 중 설정 변경도 즉시 반영됩니다.
- CMS 업로드 파일명은 URL에서 안전한 형태로 자동 정리되며, 수동 설정도 안전한 `/videos/*.mp4` 이름만 허용합니다.
- 포스터는 지원되는 이미지 확장자와 실제 이미지 메타데이터를 모두 검증합니다.
- 첫 화면 용량을 줄이기 위해 H.264 MP4, 짧은 길이, 적절한 비트레이트와 별도 poster 이미지를 권장합니다.
- 업로드 방식에서 파일이 없거나 외부 방식에서 URL이 비어 있으면 검사가 실패합니다. 동영상 준비 전에는 `enabled: false`를 유지하세요.

## App Store URL과 출시 상태 변경

`src/data/apps/<slug>.json` 또는 Pages CMS에서 앱의 `appStoreUrl`을 수정합니다.

Coming Soon 앱을 출시 상태로 전환하려면:

```json
{
  "appStoreUrl": "https://apps.apple.com/app/id...",
  "status": "released",
  "privacyStatus": "published"
}
```

`appStoreUrl`이 `null`이면 다운로드 링크 대신 Coming Soon 배지가 보이고 SoftwareApplication JSON-LD에도 설치 URL이 포함되지 않습니다.

## 번역 추가 및 수정

- 공통 UI: `src/data/i18n.ts`
- 앱 설명, 기능, 사용 방법, FAQ, SEO: `src/data/apps/<slug>.json` 또는 Pages CMS
- 업데이트: `src/data/updates.ts`
- 블로그: `src/data/post/<locale>-<permalink>.md`

앱 업데이트 날짜는 실제 달력에 존재하는 `YYYY-MM-DD` 형식으로 작성해야 하며, 잘못된 날짜는 빌드 단계에서 해당 앱과 버전을 포함한 오류로 보고됩니다.

블로그 경로는 공개 게시물의 `locale`과 `permalink`에서 자동 생성됩니다. `draft: true`인 글은 홈, 목록, 상세 페이지와 RSS에서 제외됩니다.

언어를 새로 추가하려면 `src/config/locales.mjs`에 언어별 날짜·Open Graph·RSS 메타데이터를 추가한 뒤 UI 문자열, 앱 콘텐츠, Markdown 글, `site.json`의 `slogan`과 `site-schema.ts`, `.pages.yml`의 번역 필드, `AppScene.astro`의 예시 문구를 함께 확장해야 합니다. `SUPPORTED_LOCALES`, 정적 라우팅, RSS 및 빌드 검증기는 이 설정에서 지원 언어를 자동으로 가져옵니다.

## 개인정보처리방침 수정

- 공통 최종 업데이트 날짜: `src/config/site.ts`의 `privacyLastUpdated`
- 앱별 최종 업데이트 날짜: `src/data/privacy.ts`의 `lastUpdated`(없으면 공통 날짜)
- 앱별 공개 상태: `src/data/apps/<slug>.json`의 `privacyStatus` 또는 Pages CMS
- 검증 출처와 언어별 문구: `src/data/privacy.ts`
- 문서 섹션 렌더링: `src/views/PrivacyPage.astro`

공통 최종 업데이트 날짜도 실제 달력에 존재하는 `YYYY-MM-DD` 형식이어야 하며, 잘못된 값은 설정 이름을 포함한 오류와 함께 검사 및 빌드를 중단합니다.

개인정보 페이지는 출시 빌드, 게시된 개발자 방침, App Store 개인정보 응답을 대조한 앱만 공개합니다. 미확정 앱은 `privacyStatus: 'pending'`으로 유지하고 정책 경로와 링크를 생성하지 않습니다. App Store 심사에는 처리방침 주소가 먼저 필요하므로, 출시 전 앱은 심사에 낼 빌드의 구성과 대조한 뒤 `disclosureUrl` 없이 공개하고 출시하면 주소를 채웁니다.

## 지원 이메일 변경

`src/config/site.ts`의 `supportEmail`을 실제 주소로 변경합니다. 앱별 지원 페이지의 mailto 제목에는 앱 이름이 자동으로 들어갑니다.

현재 값은 저장소 소유자의 공개 GitHub 연락처인 `jiniopening@gmail.com`입니다.

## 사이트 URL 변경

기본 URL은 `https://apps.gorani.me`입니다. 다른 도메인을 사용할 때는 다음 위치를 함께 변경하세요.

1. 빌드 환경 변수 `PUBLIC_SITE_URL`
2. `src/config/site.ts`의 기본값
3. `src/config.yaml`의 `site.site`
4. `public/robots.txt`의 Sitemap URL
5. `public/CNAME`의 GitHub Pages 커스텀 도메인

예:

```bash
PUBLIC_SITE_URL=https://apps.gorani.me pnpm build
```

GitHub Pages의 프로젝트 하위 경로에 배포할 때는 `PUBLIC_BASE_PATH`도 설정할 수 있습니다. 다만 현재 내부 링크는 루트 기준 URL을 사용하므로 저장소 하위 경로 배포 전 `localizedPath()`와 public 이미지 경로를 base-aware 방식으로 조정해야 합니다. 커스텀 도메인을 연결하면 별도 base 경로 없이 사용할 수 있습니다.

## GitHub Pages 배포

`main` 브랜치에 병합되면 `.github/workflows/actions.yaml`이 Check를 통과한 뒤 사이트를 한 번만 빌드하고, 그때 검증한 `dist` 산출물을 그대로 GitHub Pages에 배포합니다. Pull Request에서는 Check와 Build까지만 실행하며 Pages 산출물을 업로드하거나 배포하지 않습니다.

긴급 재배포가 필요하면 Actions 탭에서 `.github/workflows/deploy.yml`의 **Manually deploy to GitHub Pages** 워크플로를 직접 실행할 수 있습니다. 수동 배포도 동일한 빌드 검증을 거치며, 자동 배포와 동시에 실행되지 않도록 `pages` 동시성 그룹을 공유합니다.

- Repository: `swift-man/apps.gorani.me`
- Production branch: `main`
- Build command: `pnpm run build`
- Build output directory: `dist`
- Custom domain: `apps.gorani.me`
- Node.js: 24
- pnpm: `package.json`의 `packageManager` 버전

최초 배포 전에 저장소의 **Settings → Pages → Build and deployment → Source**를 **GitHub Actions**로 선택합니다. DNS에는 `apps.gorani.me`이 `swift-man.github.io`를 가리키는 CNAME 레코드를 설정하고, Pages 설정의 Custom domain에도 `apps.gorani.me`을 입력한 뒤 HTTPS를 활성화합니다.

`public/CNAME`과 빌드 환경 변수에 도메인이 이미 설정되어 있으므로 저장소 하위 경로용 `base`는 사용하지 않습니다.

## 콘텐츠와 SEO

- 다국어 canonical·hreflang·Open Graph·Twitter Card
- SoftwareApplication, FAQPage, BreadcrumbList, BlogPosting JSON-LD
- sitemap과 언어별 RSS (`/rss.xml`, `/en/rss.xml`, `/ja/rss.xml`)
- 정적 robots.txt, favicon, web manifest

공통 소셜 카드는 `public/og-gorani.webp`, 앱별 카드는 각 앱 폴더의 `og.webp`입니다.

## 배포 전 체크리스트

- `apps.gorani.me` DNS와 GitHub Pages 커스텀 도메인 연결 확인
- placeholder 앱 이미지 교체
- 실제 출시 빌드와 개인정보처리방침 대조
- App Store URL과 출시 상태 확인
- Pages CMS에서 수정한 앱 JSON의 Check와 Build 통과 확인
- `pnpm check && pnpm build` 실행
