# Changelog

Gorani Apps 웹사이트의 주요 변경 사항을 기록합니다.

형식은 [Keep a Changelog](https://keepachangelog.com/ko/1.1.0/)를 따르며, 버전은 [Semantic Versioning](https://semver.org/lang/ko/)을 사용합니다.

## [Unreleased]

### Fixed

- 영상의 탐색 시작점이 0초보다 최대 1ms 늦어도 홈과 앱 상세에서 스크롤 연동이 작동하며, 되감을 때 실제 탐색 가능한 첫 위치를 사용합니다.

- 작은 화면에서 앱 상세의 이미지 광원과 긴 FAQ 질문 때문에 가로 스크롤이 생기던 문제를 수정했습니다.

- 외부 영상 선택이나 포스터 제거 등 유효한 CMS 변경이 초기 업로드 설정에 의존한 테스트로 차단되는 문제를 수정했습니다.

### Changed

#### For contributors

- CI의 Check와 Build 환경을 공식 `pnpm/setup` 단계로 통합해 Node.js 24, `package.json`의 pnpm 버전, 캐시와 잠금 파일 기반 의존성 설치를 동일한 방식으로 재현하고 각 작업에 10분 실행 제한과 PR별 최신 실행 우선 정책 적용
- GitHub Pages 배포도 `package.json`의 pnpm 버전을 사용하도록 중복된 워크플로 버전 지정을 제거하고, 진행 중인 프로덕션 배포는 취소하지 않으면서 빌드·배포 작업별 10분 실행 제한 적용
- `main`의 CI Build에서 검증한 단일 산출물을 그대로 GitHub Pages에 배포해 중복 빌드를 제거하고, 기존 배포 워크플로는 동일한 검증을 수행하는 수동 복구 경로로 분리하며 자동·수동 배포의 검증 순서와 실패 차단 조건, 외부 Action SHA 고정을 회귀 테스트로 보호

#### Site behavior

- 지원 언어, 기본 언어, 날짜·Open Graph·RSS 로케일 메타데이터를 하나의 설정으로 통합하고 기본 언어 변경 시 라우팅·검증·404 문구가 함께 변경되도록 개선
- 앱 업데이트 날짜가 실제 달력에 존재하는 `YYYY-MM-DD` 형식인지 데이터 로딩과 회귀 테스트에서 검증
- 개인정보처리방침의 최종 업데이트 날짜도 공통 ISO 달력 날짜 검증을 거치도록 개선
- 앱 콘텐츠를 앱별 JSON으로 분리하고 스키마 기반 빌드 검증을 적용
- 출시 상태와 App Store URL의 양방향 정합성 및 Hero·스크린샷·공유 이미지의 존재 여부·실제 크기 검증을 모든 배포 빌드에 적용

### Added

- Pages CMS에서 메인과 앱 상세 영상을 각각 스크롤에 연동하고 고정 거리를 설정할 수 있습니다.

- 새 앱에도 첫 화면부터 기능·갤러리까지 스크롤 연출을 적용하고, CMS에서 스크린샷 기반 기본 장면 또는 전용 장면을 선택할 수 있습니다.

- Pages CMS에서 새 앱을 등록하고 홈 순서를 지정하면 상세·지원 페이지가 자동으로 생성됩니다.

- 홈에서 스크롤에 따라 브랜드 영상이 확대되거나 고라니가 있는 산 풍경과 앱 아이콘이 움직이고, 각 앱의 소개와 다운로드 링크를 차례로 볼 수 있습니다. Pages CMS에서 슬로건과 확대 효과, 앱별 배경·연출·영상을 설정할 수 있습니다.
- 앱 상세 페이지에서 스크롤하면 배율별 이미지 분리, 은하와 시계, 타이핑 점수, 책장 넘김을 볼 수 있습니다. 동작 줄이기 환경에서는 완성된 장면을 표시합니다.
- Pages CMS에서 기존 앱의 다국어 문구, 상태, App Store URL과 이미지를 웹 폼으로 편집할 수 있는 설정
- Pages CMS 설정과 앱 JSON 필드 대응을 확인하는 회귀 테스트
- Pages CMS에서 메인 MP4를 업로드하거나 외부 HTTPS 주소로 연결하고 포스터·재생 옵션을 관리할 수 있는 사이트 설정
- 잘못된 동영상 경로와 예약 문자 파일명, 비어 있는 선택 소스, 안전하지 않은 외부 URL·포스터 경로, 음소거하지 않은 자동 재생과 재생 수단 없는 활성 동영상을 배포 전에 차단하는 회귀 테스트
- 동작 줄이기 환경의 초기 자동 재생을 방지하고 실행 중 설정 변경과 자동 재생 거부 시 컨트롤을 복구하는 접근성 처리
- 활성 동영상의 초기 HTML 속성, 포스터 이미지 형식과 외부 동영상 페이지 URL을 검증하는 회귀 테스트

## [1.0.0] - 2026-08-02

### Added

- Gorani Apps 브랜드와 Apple 플랫폼 앱을 소개하는 정적 마케팅 사이트
- AssetScaler, Andromeda 17K, Word Rush, AnswerByChance의 앱별 상세·지원·개인정보처리방침 페이지
- 한국어, 영어, 일본어 정적 라우팅과 언어 전환
- 앱 업데이트, 다국어 블로그, RSS 피드
- canonical, hreflang, Open Graph, JSON-LD, sitemap, robots.txt 등 검색 엔진 메타데이터
- GitHub Pages 배포 및 CI 워크플로
- 빌드 결과의 canonical, hreflang, sitemap, RSS, robots.txt, CNAME 자동 검증
- hreflang 누락·언어 교환과 잘못된 robots sitemap을 재현하는 검증기 회귀 테스트
- 추후 홈 화면 동영상을 교체할 수 있는 설정과 미디어 영역

### Fixed

- 영어와 일본어 RSS 채널 링크가 각 언어 홈페이지를 가리키도록 수정

[Unreleased]: https://github.com/swift-man/apps.gorani.me/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/swift-man/apps.gorani.me/releases/tag/v1.0.0
